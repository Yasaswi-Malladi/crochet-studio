"""Reviewer's own solver: springs + shear diagonals + pressure on a triangulated skin, L-BFGS. Nothing shared with fabric.js.
Usage: python3 tools/check_bend.py            (prints the bend table)"""
import numpy as np, sys
from scipy.optimize import minimize
class Net:
    def __init__(s): s.rows=[];s.E=[];s.L=[];s.K=[];s.F=[];s.N=0
    def node(s): s.N+=1; return s.N-1
    def edge(s,a,b,l,k=1.): s.E.append((a,b));s.L.append(l);s.K.append(k)
    def quad(s,a,b,c,d,w,h,ks):          # a,b lower  c,d upper (d over a, c over b)
        s.F.append([a,b,c,d]); D=(w*w+h*h)**.5
        s.edge(a,c,D,ks); s.edge(b,d,D,ks)
def tube(n,m,p,gap=4,end=4,h=.955,w=1.,ks=.15,off=0,style='step'):
    """end plain rounds, then p pairs of short rows (each pair = 2 rows over the SAME m columns) with gap plain rounds between, end plain rounds.
    gap=0: pairs stacked on each other."""
    g=Net(); X=[]; rings=[]
    r=n*w/2/np.pi
    def ring(z,cols=range(n),bulge=None):
        ids=[]
        for c in cols:
            ids.append(g.node()); a=2*np.pi*c/n; X.append((r*np.cos(a),r*np.sin(a),z))
        return ids
    top=ring(0.); rings.append(top[:])
    for i in range(n): g.edge(top[i],top[(i+1)%n],w)
    # height of each column so the start shape already has the wedge flattened out (straight tube)
    z=np.zeros(n)
    def full(top,polys=None):
        nonlocal z
        z=z+h; new=ring(z.mean())
        for i in range(n):
            j=(i+1)%n
            g.edge(new[i],new[j],w); g.edge(top[i],new[i],h)
        for i in range(n):
            j=(i+1)%n
            if polys and i in polys:
                g.F.append(polys[i][:]+[new[j],new[i]] if polys[i][2] is None else polys[i][0](new[i],new[j]))
            else: g.quad(top[i],top[j],new[j],new[i],w,h,ks)
        rings.append(new[:]); return new
    for _ in range(end): top=full(top)
    k=0
    while k<p:
        stack=1 if gap else p
        cols=[(off+c)%n for c in range(m)]
        base=top[:]; cur=top[:]; left=[]; right=[]
        for q in range(2*stack):
            z2=z.mean()+ (q+1)*h/2
            ids=ring(z2,cols); 
            for a in range(m):
                c=cols[a]; g.edge(cur[c],ids[a],h)
                if a+1<m:
                    c2=cols[a+1]; g.edge(ids[a],ids[a+1],w); g.quad(cur[c],cur[c2],ids[a+1],ids[a],w,h,ks)
            for a in range(m): cur[cols[a]]=ids[a]
            left.append(ids[0]); right.append(ids[-1])
        c0,c1=cols[0],cols[-1]; b0=(c0-1)%n; b1=(c1+1)%n
        polys={}
        # gap polygons at the two ends of the stack
        polys[c1]=(lambda B1=base[c1],B2=base[b1],R=right[:]:(lambda ni,nj:[B1,B2,nj,ni]+R[::-1]),)  
        polys[b0]=(lambda B1=base[b0],B2=base[c0],Lf=left[:]:(lambda ni,nj:[B1,B2]+Lf+[nj,ni]),)
        pl={c1:polys[c1][0](),b0:polys[b0][0]()}
        z=z+0; new_top=cur
        z=z+h*stack; new=ring(z.mean()+h)
        for i in range(n):
            j=(i+1)%n; g.edge(new[i],new[j],w); g.edge(new_top[i],new[i],h)
            if i in pl: g.F.append(pl[i](new[i],new[j]))
            else: g.quad(new_top[i],new_top[j],new[j],new[i],w,h,ks)
        rings.append(new[:]); top=new; z=z+h
        k+=stack
        if k<p:
            for _ in range(gap-1): top=full(top)
    for _ in range(end-1 if p else end): top=full(top)
    # caps: flat circle built as a fan to a centre node, spokes as long as the radius
    for R,sgn in ((rings[0],-1),(rings[-1],1)):
        c=g.node(); X.append(tuple(np.mean([X[i] for i in R],0)+np.array([0,0,sgn*.3])))
        for i in range(n):
            g.edge(c,R[i],r,.5); a,b=R[i],R[(i+1)%n]
            g.F.append([a,b,c] if sgn>0 else [b,a,c])
    g.X=np.array(X); g.rings=rings; return g
def tris(g):
    T=[]
    for f in g.F:
        for i in range(1,len(f)-1): T.append((f[0],f[i],f[i+1]))
        if len(f)==4: # average both diagonals so there is no left/right bias
            pass
    T2=[]
    for f in g.F:
        k=len(f)
        for i in range(1,k-1): T2.append((f[1%k],f[(1+i)%k],f[(2+i)%k]))
    return np.array(T+T2)
def solve(g,P=.05,kc=1.,kb=.0,X0=None,seed=0,noise=.02,gtol=1e-5,maxit=20000):
    E=np.array(g.E);L=np.array(g.L);K=np.array(g.K);T=tris(g);N=g.N
    rng=np.random.default_rng(seed); X=(g.X if X0 is None else X0)+noise*rng.standard_normal((N,3))
    a,b=E.T; i,j,k=T.T
    B=getattr(g,'bend',None)
    def f(x):
        x=x.reshape(N,3); d=x[a]-x[b]; l=np.sqrt((d*d).sum(1)+1e-12); e=l-L
        kk=np.where(e<0,K*kc,K); en=.5*(kk*e*e).sum(); fo=(kk*e/l)[:,None]*d
        G=np.zeros((N,3)); np.add.at(G,a,fo); np.add.at(G,b,-fo)
        A,Bb,C=x[i],x[j],x[k]; cr=np.cross(Bb,C); V=(A*cr).sum()/12.
        np.add.at(G,i,-P/12*cr); np.add.at(G,j,-P/12*np.cross(C,A)); np.add.at(G,k,-P/12*np.cross(A,Bb))
        if kb and B is not None:
            q=x[B[:,0]]-2*x[B[:,1]]+x[B[:,2]]; en+=.5*kb*(q*q).sum()
            np.add.at(G,B[:,0],kb*q);np.add.at(G,B[:,1],-2*kb*q);np.add.at(G,B[:,2],kb*q)
        return en-P*V,G.ravel()
    r=minimize(f,X.ravel(),jac=True,method='L-BFGS-B',options=dict(maxiter=maxit,maxfun=maxit*2,maxcor=30,ftol=1e-13,gtol=gtol))
    return r.x.reshape(N,3),r
def nrm(X,R):
    q=X[R]; c=q.mean(0); v=np.cross(q-c,np.roll(q,-1,0)-c).sum(0); return v/np.linalg.norm(v)
def angle(g,X,skip=1):
    A,B=g.rings[skip],g.rings[-1-skip]
    t=np.degrees(np.arccos(np.clip(nrm(X,A)@nrm(X,B),-1,1)))
    # unwrap past 180 by summing ring to ring turning about the mean bend axis
    N=[nrm(X,r) for r in g.rings[skip:len(g.rings)-skip]]
    ax=sum(np.cross(N[i],N[i+1]) for i in range(len(N)-1)); ax/=np.linalg.norm(ax)+1e-12
    s=sum(np.degrees(np.arctan2(np.cross(N[i],N[i+1])@ax,N[i]@N[i+1])) for i in range(len(N)-1))
    return t,s
def closed(n,m,p,h=.955): return np.degrees(8*p*h*np.sin(np.pi*m/n)/n)
def hinge(n,p,h=.955): return np.degrees(2*np.pi*p*h/n)
if __name__=='__main__':
    print('n  m  p gap |  P    ks   kc | angle (seed0, seed1)  strain max | closed  hinge')
    for n,m,ps in ((12,6,(1,2,3,4)),(18,9,(1,2,3))):
        for p in ps:
            for gap in (4,0):
                for P,ks,kc in ((.05,.15,1),(.02,.15,1),(.15,.15,1),(.05,.02,1),(.05,.6,1),(.05,.15,.2)):
                    g=tube(n,m,p,gap=gap,end=6,ks=ks); o=[]
                    for sd in (0,1):
                        X,r=solve(g,P=P,kc=kc,seed=sd,noise=.02 if sd==0 else .15); o.append(angle(g,X)[1])
                    E=np.array(g.E);l=np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1)/np.array(g.L); K=np.array(g.K)==1
                    print(f'{n:2d} {m:2d} {p} {gap}  | {P:.2f} {ks:.2f} {kc:.1f} | {o[0]:6.1f} {o[1]:6.1f}  it{r.nit:5d} max{l[K].max():.2f} mean{l[K].mean():.2f} | {closed(n,m,p):.0f} {hinge(n,p):.0f}',flush=True)
