// ---- 1. smooth sculpture: blended shapes in mm. x is mirrored, y is up, z is forward ----
const mn=Math.min,mx=Math.max,hyp=Math.hypot;
const smin=(a,b,k)=>{const h=mx(k-Math.abs(a-b),0)/k;return mn(a,b)-h*h*k*.25};
const ell=(p,c,r)=>{const x=p[0]-c[0],y=p[1]-c[1],z=p[2]-c[2],a=hyp(x/r[0],y/r[1],z/r[2]),b=hyp(x/r[0]**2,y/r[1]**2,z/r[2]**2);return b<1e-6?-mn(...r):a*(a-1)/b};
const cone=(p,a,b,ra,rb)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],q=[p[0]-a[0],p[1]-a[1],p[2]-a[2]],t=mx(0,mn(1,(q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/(d[0]**2+d[1]**2+d[2]**2)));return hyp(q[0]-d[0]*t,q[1]-d[1]*t,q[2]-d[2]*t)-(ra+(rb-ra)*t)};
const FL=4; // floor: everything rests on it and flattens a little
const TRK=[[0,48,88,27],[1,33,112,21.5],[5,24,134,18.5],[16,20.5,153,16.6],[33,19.5,164,15.6],[50,19.5,162,14.8]];
const bodyS=p=>{const q=[Math.abs(p[0]),p[1],p[2]];return smin(ell(q,[0,43,-48],[57,42,62]),ell(q,[0,45,-74],[55,44,45]),18)};
const headS=p=>{const q=[Math.abs(p[0]),p[1],p[2]];let d=smin(ell(q,[0,57,48],[54,53,47]),ell(q,[0,74,52],[41,34,36]),16),t=1e9;for(let i=0;i<TRK.length-1;i++){const a=TRK[i],b=TRK[i+1];t=smin(t,cone(p,a,b,a[3],b[3]),4)}return smin(d,t,20)};
const mainS=p=>mx(smin(bodyS(p),headS(p),30),FL-p[1]);
// limbs: soft tubes, wide foot to flat hinge. centre lines run from the sole to the body
const LIMB=[[[119,26,-4],[106,25,-5],[86,21,-7],[66,26,-8],[46,34,-8]],[[116,26,-112],[103,25,-108],[84,21,-100],[64,26,-93],[44,34,-88]]],LR=[24.5,23.5,17.5,17,16.5];
const limbS=i=>p=>{let t=1e9;for(let k=1;k<4;k++)t=smin(t,cone(p,LIMB[i][k],LIMB[i][k+1],LR[k],LR[k+1]),6);return mx(t,FL-p[1])};
const allS=mainS,bS=mainS,hS=mainS;
const grad=(f,p,e=.4)=>{const g=[0,1,2].map(i=>{const a=p.slice(),b=p.slice();a[i]+=e;b[i]-=e;return f(a)-f(b)}),l=hyp(...g)||1;return g.map(v=>v/l)};
// ray from c along e; first way out, or outermost surface when far is set
const hit=(f,c,e,far,max=150)=>{const P=t=>[c[0]+e[0]*t,c[1]+e[1]*t,c[2]+e[2]*t];if(far){let t=far;for(let i=0;i<60;i++){const d=f(P(t));if(d<.05)break;t-=mx(d*.8,.05);if(t<0)return 0}return t}let t=0;for(let i=0;i<70;i++){const d=f(P(t));if(d>-.05)break;t+=mx(-d*.8,.05);if(t>max)return max}return t};
// slice: ring of M surface points round c, in the plane of U and W
const M=96,ringPts=(f,c,U,W,far,max)=>Array.from({length:M},(_,i)=>{const a=i/M*2*Math.PI,e=[0,1,2].map(k=>U[k]*Math.cos(a)+W[k]*Math.sin(a)),t=hit(f,c,e,far,max);return[0,1,2].map(k=>c[k]+e[k]*t)});
const dst=(a,b)=>hyp(a[0]-b[0],a[1]-b[1],a[2]-b[2]),arc=R=>R.reduce((s,p,i)=>s+dst(p,R[(i+1)%R.length]),0),gap=(A,B)=>A.reduce((s,p,i)=>s+dst(p,B[i]),0)/A.length;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const l=hyp(...v)||1;return v.map(x=>x/l)};
const spline=P=>{const o=[],cr=(p0,p1,p2,p3,t)=>[0,1,2].map(i=>.5*(2*p1[i]+(p2[i]-p0[i])*t+(2*p0[i]-5*p1[i]+4*p2[i]-p3[i])*t*t+(3*p1[i]-p0[i]-3*p2[i]+p3[i])*t**3));for(let i=0;i<P.length-1;i++)for(let k=0;k<20;k++)o.push(cr(P[i-1]||P[i],P[i],P[i+1],P[i+2]||P[i+1],k/20));o.push(P[P.length-1]);let s=0;const S=[0];for(let i=1;i<o.length;i++){s+=dst(o[i],o[i-1]);S.push(s)}
 return{len:s,at:q=>{let i=1;while(i<S.length-1&&S[i]<q)i++;const f=mx(0,mn(1,(q-S[i-1])/(S[i]-S[i-1]))),A=o[mx(0,i-4)],B=o[mn(o.length-1,i+4)],d=dst(A,B);return{c:o[i-1].map((v,k)=>v+(o[i][k]-v)*f),T:A.map((v,k)=>(B[k]-v)/d)}}}};
// one centre line: trunk tip, head, neck, body, rump
const CL=(()=>{const t=TRK.slice().reverse().map(v=>v.slice(0,3)),a=t[0],b=t[1],L=dst(a,b);return spline([a.map((v,i)=>v+(v-b[i])/L*14.6),...t,[0,54,68],[0,55,44],[0,48,6],[0,44,-40],[0,45,-84],[0,45,-118.6]])})();
const frame=T=>{const U=unit(cross([0,1,0],T));return[U,cross(T,U)]};
const calm=(R,c)=>{const t=R.map(p=>dst(p,c));return R.map((p,i)=>{const w=[];for(let k=-9;k<=9;k++)w.push(t[(i+k+M)%M]);w.sort((a,b)=>a-b);const q=mn(t[i],w[9]*1.15)/t[i];return p.map((v,k)=>c[k]+(v-c[k])*q)})};
const mainRing=s=>{const{c,T}=CL.at(s),[U,W]=frame(T);return calm(ringPts(mainS,c,U,W),c)};
// limb ring; the last stretch is pressed flat so it can be crocheted into the body and swing like a hinge
const LC=LIMB.map(spline),limbRing=i=>s=>{const{c,T}=LC[i].at(s),[U,W]=frame(T),R=calm(ringPts(limbS(i),c,U,W,0,40),c),L=LC[i].len,f=mx(0,mn(1,(s-L+44)/40)),k=f*f*(3-2*f);return R.map(p=>{const d=p.map((v,j)=>v-c[j]),u=d[0]*U[0]+d[1]*U[1]+d[2]*U[2],w=d[0]*W[0]+d[1]*W[1]+d[2]*W[2];return c.map((v,j)=>v+U[j]*u*(1-.74*k)+W[j]*w*(1+.42*k))})};
