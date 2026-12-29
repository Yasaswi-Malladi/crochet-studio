// ---- 1. smooth sculpture: blended shapes in mm. x is mirrored, y is up, z is forward ----
const mn=Math.min,mx=Math.max,hyp=Math.hypot;
const smin=(a,b,k)=>{const h=mx(k-Math.abs(a-b),0)/k;return mn(a,b)-h*h*k*.25};
const ell=(p,c,r)=>{const x=p[0]-c[0],y=p[1]-c[1],z=p[2]-c[2],a=hyp(x/r[0],y/r[1],z/r[2]),b=hyp(x/r[0]**2,y/r[1]**2,z/r[2]**2);return b<1e-6?-mn(...r):a*(a-1)/b};
const cone=(p,a,b,ra,rb)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],q=[p[0]-a[0],p[1]-a[1],p[2]-a[2]],t=mx(0,mn(1,(q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/(d[0]**2+d[1]**2+d[2]**2)));return hyp(q[0]-d[0]*t,q[1]-d[1]*t,q[2]-d[2]*t)-(ra+(rb-ra)*t)};
const LEG=[[28,40],[28,-60]],LX=28; // [x,z] front and back leg centres
const TRK=[[0,150,122,27],[0,133,143,22],[0,108,155,18.6],[0,82,159,16.6],[0,60,164,15.4],[0,47,177,14.6],[0,46,193,14],[0,55,206,13.4]];
const legS=(p,x,z)=>smin(cone(p,[x,92,z],[x+1,30,z+1],28,18),cone(p,[x+1,30,z+1],[x+2.5,8,z+4],18,27),7); // column, slim ankle, wide foot
const bodyS=p=>{let d=smin(ell(p,[0,106,-11],[51,46,80]),ell(p,[0,92,-10],[45,46,58]),18);for(const[x,z]of LEG)d=smin(d,legS(p,x,z),15);return mx(d,-p[1])};
const headS=p=>{let d=smin(ell(p,[0,160,82],[52,50,49]),ell(p,[0,176,88],[40,33,38]),16),t=1e9;for(let i=0;i<TRK.length-1;i++){const a=TRK[i],b=TRK[i+1];t=smin(t,cone(p,a,b,a[3],b[3]),4)}return smin(d,t,20)};
const allS=p=>{const q=[Math.abs(p[0]),p[1],p[2]];return smin(bodyS(q),headS(q),26)};
const sym=f=>p=>f([Math.abs(p[0]),p[1],p[2]]),bS=sym(bodyS),hS=sym(headS);
const grad=(f,p,e=.4)=>{const g=[0,1,2].map(i=>{const a=p.slice(),b=p.slice();a[i]+=e;b[i]-=e;return f(a)-f(b)}),l=hyp(...g)||1;return g.map(v=>v/l)};
// ray from c along e; first way out, or outermost surface when far is set
const hit=(f,c,e,far,max=150)=>{const P=t=>[c[0]+e[0]*t,c[1]+e[1]*t,c[2]+e[2]*t];if(far){let t=far;for(let i=0;i<60;i++){const d=f(P(t));if(d<.05)break;t-=mx(d*.8,.05);if(t<0)return 0}return t}let t=0;for(let i=0;i<70;i++){const d=f(P(t));if(d>-.05)break;t+=mx(-d*.8,.05);if(t>max)return max}return t};
// slice: ring of M surface points round c, in the plane of U and W
const M=96,ringPts=(f,c,U,W,far,max)=>Array.from({length:M},(_,i)=>{const a=i/M*2*Math.PI,e=[0,1,2].map(k=>U[k]*Math.cos(a)+W[k]*Math.sin(a)),t=hit(f,c,e,far,max);return[0,1,2].map(k=>c[k]+e[k]*t)});
const dst=(a,b)=>hyp(a[0]-b[0],a[1]-b[1],a[2]-b[2]),arc=R=>R.reduce((s,p,i)=>s+dst(p,R[(i+1)%R.length]),0),gap=(A,B)=>A.reduce((s,p,i)=>s+dst(p,B[i]),0)/A.length;
// centre line of head and trunk, tip first
const CL=(()=>{const t=TRK.slice().reverse().map(v=>v.slice(0,3)),a=t[0],b=t[1],L=dst(a,b),tip=a.map((v,i)=>v+(v-b[i])/L*13.6);const P=[tip,...t,[0,157,96],[0,160,78],[0,160,55],[0,160,32.6]],o=[];
 const cr=(p0,p1,p2,p3,t)=>[0,1,2].map(i=>.5*(2*p1[i]+(p2[i]-p0[i])*t+(2*p0[i]-5*p1[i]+4*p2[i]-p3[i])*t*t+(3*p1[i]-p0[i]-3*p2[i]+p3[i])*t**3));
 for(let i=0;i<P.length-1;i++)for(let k=0;k<20;k++)o.push(cr(P[i-1]||P[i],P[i],P[i+1],P[i+2]||P[i+1],k/20));o.push(P[P.length-1]);let s=0;const S=[0];for(let i=1;i<o.length;i++){s+=dst(o[i],o[i-1]);S.push(s)}
 return{len:s,at:q=>{let i=1;while(i<S.length-1&&S[i]<q)i++;const f=mx(0,mn(1,(q-S[i-1])/(S[i]-S[i-1]))),A=o[mx(0,i-4)],B=o[mn(o.length-1,i+4)],d=dst(A,B);return{c:o[i-1].map((v,k)=>v+(o[i][k]-v)*f),T:A.map((v,k)=>(B[k]-v)/d)}}}})();
const headRing=s=>{const{c,T}=CL.at(s),R=ringPts(hS,c,[1,0,0],[0,T[2],-T[1]]),t=R.map(p=>dst(p,c));return R.map((p,i)=>{const w=[];for(let k=-9;k<=9;k++)w.push(t[(i+k+M)%M]);w.sort((a,b)=>a-b);const q=mn(t[i],w[9]*1.12)/t[i];return p.map((v,k)=>c[k]+(v-c[k])*q)})};
const bodyRing=y=>ringPts(bS,[0,y,-10],[0,0,-1],[-1,0,0],150);
const footIn=y=>mx(0,mn(1,(30-y)/22)),legC=(i,m,y)=>[m*(LX+1+footIn(y)*1.5),y,LEG[i][1]+1+footIn(y)*3],legRing=(i,m,y)=>ringPts(p=>mx(bS(p),1-p[0]*m),legC(i,m,y),[0,0,1],[m,0,0],0,34);
// belly: the opening between the four legs, seen from below, sagging in the middle
const BC=[0,-10],bellyFar=(L,y)=>Array.from({length:M},(_,k)=>{const a=k/M*6.28319,ex=Math.cos(a),ez=Math.sin(a);let t=2;for(;t<70;t+=.5){const x=BC[0]+ex*t,z=BC[1]+ez*t;if(L.some(l=>{let b=1e9;for(const v of l){const d=hyp(v[0]-x,v[2]-z);if(d<b)b=d}return b<3})||bS([x,y,z])>-1)break}return t}),
 bellyUp=(x,z)=>{let y=25;for(let i=0;i<70;i++){const d=bS([x,y,z]);if(d<.08)break;y+=mx(.08,d*.7)}return y},bellyRing=(far,f)=>far.map((t,k)=>{const a=k/M*6.28319,x=BC[0]+Math.cos(a)*t*f,z=BC[1]+Math.sin(a)*t*f;return[x,bellyUp(x,z),z]});
