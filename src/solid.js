// solid.js: triangles into a solid you can ask questions of. Used by unravel.js.
// A solid is a grid of cells: inside or not, how deep each one is, and a smooth field for finding the surface between cells.
const Solid=(()=>{
const mn=Math.min,mx=Math.max;
const bounds=t=>{const a=[1e30,1e30,1e30],b=[-1e30,-1e30,-1e30];for(let i=0;i<t.length;i++){const k=i%3;if(t[i]<a[k])a[k]=t[i];if(t[i]>b[k])b[k]=t[i]}return[a,b]};
// loose objects in one mesh: triangles that share a corner belong together
const loose=t=>{const[a,b]=bounds(t),q=1e5/mx(b[0]-a[0],b[1]-a[1],b[2]-a[2],1e-9),id=new Map(),n=t.length/3,v=new Int32Array(n),P=[],f=i=>{while(P[i]!=i)i=P[i]=P[P[i]];return i};
 for(let i=0;i<n;i++){const k=Math.round((t[i*3]-a[0])*q)+','+Math.round((t[i*3+1]-a[1])*q)+','+Math.round((t[i*3+2]-a[2])*q);let j=id.get(k);if(j==null){j=P.length;id.set(k,j);P.push(j)}v[i]=j}
 for(let i=0;i<n;i+=3){const x=f(v[i]);P[f(v[i+1])]=x;P[f(v[i+2])]=x}
 const G=new Map();for(let i=0;i<n;i+=3){const r=f(v[i]);let g=G.get(r);if(!g)G.set(r,g=[]);g.push(i/3)}
 if(G.size==1)return[t];return[...G.values()].map(l=>{const o=new Float32Array(l.length*9);l.forEach((k,i)=>o.set(t.subarray(k*9,k*9+9),i*9));return o})};
// exact distance to the nearest cell outside, one axis at a time (Felzenszwalb and Huttenlocher)
const edt=(on,nx,ny,nz)=>{const D=new Float32Array(nx*ny*nz),L=mx(nx,ny,nz),f=new Float64Array(L),d=new Float64Array(L),v=new Int32Array(L),z=new Float64Array(L+1);for(let i=0;i<D.length;i++)D[i]=on[i]?1e12:0;
 const run=(o,st,n)=>{for(let q=0;q<n;q++)f[q]=D[o+q*st];let k=0;v[0]=0;z[0]=-1e20;z[1]=1e20;for(let q=1;q<n;q++){let s;for(;;){s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);if(s<=z[k]&&k>0)k--;else break}if(s<=z[k])s=z[k];k++;v[k]=q;z[k]=s;z[k+1]=1e20}k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;D[o+q*st]=(q-v[k])**2+f[v[k]]}};
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)run(x+nx*y,nx*ny,nz);for(let k=0;k<nz;k++)for(let x=0;x<nx;x++)run(x+nx*ny*k,nx,ny);for(let k=0;k<nz;k++)for(let y=0;y<ny;y++)run(nx*(y+ny*k),1,nx);
 for(let i=0;i<D.length;i++)D[i]=Math.sqrt(D[i]);return D};
// soft edges for the inside/outside field, so surfaces land between cells instead of on them
const blur=(A,nx,ny,nz)=>{let B=A;const K=[.25,.5,.25];for(const[st,n,lim]of[[1,nx,0],[nx,ny,1],[nx*ny,nz,2]]){const O=new Float32Array(B.length);for(let z=0,i=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,i++){const c=lim==0?x:lim==1?y:z;O[i]=K[1]*B[i]+K[0]*(c>0?B[i-st]:0)+K[2]*(c<n-1?B[i+st]:0)}B=O}return B};
const make=(t,res=72)=>{const[a,b]=bounds(t),S=mx(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1,h=S/res,pad=3,o=a.map(v=>v-pad*h),[nx,ny,nz]=[0,1,2].map(k=>Math.ceil((b[k]-a[k])/h)+2*pad+1),N=nx*ny*nz,vote=new Uint8Array(N),dim=[nx,ny,nz],st=[1,nx,nx*ny];
 // look through the shape along each axis and count surfaces going in and out. Two of the three have to agree
 for(let ax=0;ax<3;ax++){const u=(ax+1)%3,w=(ax+2)%3,H=Array.from({length:dim[u]*dim[w]},()=>null),eu=h*1.37e-4,ew=h*2.11e-4;
  for(let i=0;i<t.length;i+=9){const A=[t[i+u],t[i+w],t[i+ax]],B=[t[i+3+u],t[i+3+w],t[i+3+ax]],C=[t[i+6+u],t[i+6+w],t[i+6+ax]],ar=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);if(Math.abs(ar)<1e-20)continue;
   const u0=mx(0,Math.ceil((mn(A[0],B[0],C[0])-o[u]-eu)/h)),u1=mn(dim[u]-1,Math.floor((mx(A[0],B[0],C[0])-o[u]-eu)/h)),w0=mx(0,Math.ceil((mn(A[1],B[1],C[1])-o[w]-ew)/h)),w1=mn(dim[w]-1,Math.floor((mx(A[1],B[1],C[1])-o[w]-ew)/h));
   for(let p=u0;p<=u1;p++)for(let q=w0;q<=w1;q++){const x=o[u]+p*h+eu,y=o[w]+q*h+ew,c1=((B[0]-x)*(C[1]-y)-(C[0]-x)*(B[1]-y))/ar,c2=((C[0]-x)*(A[1]-y)-(A[0]-x)*(C[1]-y))/ar,c3=1-c1-c2;if(c1<0||c2<0||c3<0)continue;const k=p*dim[w]+q;(H[k]=H[k]||[]).push([(c1*A[2]+c2*B[2]+c3*C[2]-o[ax])/h,ar>0?1:-1])}}
  for(let p=0;p<dim[u];p++)for(let q=0;q<dim[w];q++){const l=H[p*dim[w]+q];if(!l)continue;l.sort((x,y)=>x[0]-y[0]);let win=0,k=0;const base=p*st[u]+q*st[w];for(let i=0;i<l.length;i++){win+=l[i][1];if(win!=0&&i+1<l.length){const z0=mx(0,Math.ceil(l[i][0])),z1=mn(dim[ax]-1,Math.floor(l[i+1][0]));for(let z=z0;z<=z1;z++)vote[base+z*st[ax]]++}}}}
 let on=new Uint8Array(N),cnt=0;for(let i=0;i<N;i++)if(vote[i]>1){on[i]=1;cnt++}
 // a surface with no thickness, or an open shell: mark the cells it passes through instead
 const skin=new Uint8Array(N);let sk=0;for(let i=0;i<t.length;i+=9){const e=mx(Math.hypot(t[i]-t[i+3],t[i+1]-t[i+4],t[i+2]-t[i+5]),Math.hypot(t[i]-t[i+6],t[i+1]-t[i+7],t[i+2]-t[i+8]),Math.hypot(t[i+3]-t[i+6],t[i+4]-t[i+7],t[i+5]-t[i+8])),m=mn(400,Math.ceil(e/h*1.5)+1);for(let p=0;p<=m;p++)for(let q=0;q<=m-p;q++){const a1=p/m,b1=q/m,c1=1-a1-b1;let id=0;for(let k=0;k<3;k++)id+=mx(0,mn(dim[k]-1,Math.round((t[i+k]*a1+t[i+3+k]*b1+t[i+6+k]*c1-o[k])/h)))*st[k];if(!skin[id]){skin[id]=1;sk++}}}
 let open=0;if(cnt<sk*.45){open=1;for(let i=0;i<N;i++)if(skin[i])on[i]=1}
 // anything that can't be reached from outside counts as filled
 const out=new Uint8Array(N),Q=new Int32Array(N);let qh=0,qt=0;out[0]=1;Q[qt++]=0;while(qh<qt){const i=Q[qh++],x=i%nx,y=((i/nx)|0)%ny,z=(i/(nx*ny))|0;if(x>0&&!on[i-1]&&!out[i-1]){out[i-1]=1;Q[qt++]=i-1}if(x<nx-1&&!on[i+1]&&!out[i+1]){out[i+1]=1;Q[qt++]=i+1}if(y>0&&!on[i-nx]&&!out[i-nx]){out[i-nx]=1;Q[qt++]=i-nx}if(y<ny-1&&!on[i+nx]&&!out[i+nx]){out[i+nx]=1;Q[qt++]=i+nx}if(z>0&&!on[i-nx*ny]&&!out[i-nx*ny]){out[i-nx*ny]=1;Q[qt++]=i-nx*ny}if(z<nz-1&&!on[i+nx*ny]&&!out[i+nx*ny]){out[i+nx*ny]=1;Q[qt++]=i+nx*ny}}
 cnt=0;for(let i=0;i<N;i++){on[i]=out[i]?0:1;cnt+=on[i]}
 return wrap(on,{nx,ny,nz,o,h,open})};
const wrap=(on,g)=>{let n=0;for(let i=0;i<on.length;i++)n+=on[i];const S={...g,on,n,D:edt(on,g.nx,g.ny,g.nz)};S.F=null;return S};
// value of a grid at any point in space
const at=(S,A,x,y,z)=>{const{nx,ny,nz,o,h}=S;x=(x-o[0])/h;y=(y-o[1])/h;z=(z-o[2])/h;const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);if(i<0||j<0||k<0||i>=nx-1||j>=ny-1||k>=nz-1)return 0;const a=x-i,b=y-j,c=z-k,p=i+nx*(j+ny*k),q=nx*ny;return(1-c)*((1-b)*((1-a)*A[p]+a*A[p+1])+b*((1-a)*A[p+nx]+a*A[p+nx+1]))+c*((1-b)*((1-a)*A[p+q]+a*A[p+q+1])+b*((1-a)*A[p+q+nx]+a*A[p+q+nx+1]))};
const pos=(S,i)=>[S.o[0]+(i%S.nx)*S.h,S.o[1]+(((i/S.nx)|0)%S.ny)*S.h,S.o[2]+((i/(S.nx*S.ny))|0)*S.h];
const cell=(S,p)=>{const x=Math.round((p[0]-S.o[0])/S.h),y=Math.round((p[1]-S.o[1])/S.h),z=Math.round((p[2]-S.o[2])/S.h);return x<0||y<0||z<0||x>=S.nx||y>=S.ny||z>=S.nz?-1:x+S.nx*(y+S.ny*z)};
return{bounds,loose,make,wrap,edt,blur,at,pos,cell}})();
if(typeof module!='undefined')module.exports=Solid;
