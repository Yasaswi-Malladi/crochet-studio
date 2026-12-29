// manta_sim.js: where the manta ray's puffed-up shape comes from. Two flat panels are joined at the edge and
// stuffed; every stitch is a spring to its neighbours. Prints the PUFF table used in p_manta.js.
// Run: node tools/manta_sim.js   (takes about 20 seconds)
const fs=require('fs');const src=fs.readFileSync(require('path').join(__dirname,fs.existsSync(__dirname+'/../p_manta.js')?'../p_manta.js':'../src/p_manta.js'),'utf8');
const M=new Function('Yarn','V',src.split('const buildManta')[0]+';return{get:(k,s)=>{OPT.size=s;OPT.y=k;variant();return{R,W,H,F,B,N,P,Q,X}}}')({},0);
const run=(k,sz,press)=>{const{R,W,H,F,N,X,Q}=M.get(k,sz);const id={},pos=[],E=[];const node=(x,y,z)=>(pos.push([x,y,z]),pos.length-1);
 for(const m of[1,-1])for(let i=1;i<=R;i++)for(let j=0;j<N[i];j++){const edge=i==1||i==R||j==0||j==N[i]-1;const key=(edge?0:m)+'_'+i+'_'+j;if(id[key]==null)id[key]=node(X(i),(F[i]-j-.5)*H,edge?0:m*4)}
 const at=(m,i,j)=>{if(i<1||i>R||j<0||j>=N[i])return null;const edge=i==1||i==R||j==0||j==N[i]-1;return id[(edge?0:m)+'_'+i+'_'+j]};
 // neighbours by position: next in row, and the stitch in the next row at the same height
 const T=[];for(const m of[1,-1])for(let i=1;i<=R;i++)for(let j=0;j<N[i];j++){const a=at(m,i,j);const b=at(m,i,j+1);if(b!=null)E.push([a,b]);const f=(F[i]-j-.5);if(i<R){const jj=Math.round(F[i+1]-f-.5),c=at(m,i+1,jj);if(c!=null)E.push([a,c]);const d=at(m,i+1,jj+1);if(b!=null&&c!=null&&d!=null)T.push(m>0?[a,b,d,c]:[a,c,d,b])}}
 const rest=E.map(([a,b])=>Math.hypot(pos[a][0]-pos[b][0],pos[a][1]-pos[b][1])),V=pos.map(()=>[0,0,0]);
 // same fabric law as former.js, per millimetre of yarn width
 const pull=e=>e>0?e*1+1.6*e*Math.min(e,.35)*2:e*.25;const Kk=W;
 let prev=0;for(let it=0;it<6000;it++){const Fo=pos.map(()=>[0,0,0]);E.forEach(([a,b],q)=>{const A=pos[a],B=pos[b],x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2],L=Math.hypot(x,y,z)||.01,f=Kk*pull((L-rest[q])/rest[q])/L;Fo[a][0]+=f*x;Fo[a][1]+=f*y;Fo[a][2]+=f*z;Fo[b][0]-=f*x;Fo[b][1]-=f*y;Fo[b][2]-=f*z});
  for(const[a,b,c,d]of T){const A=pos[a],B=pos[b],C=pos[c],D=pos[d],u=[C[0]-A[0],C[1]-A[1],C[2]-A[2]],v=[D[0]-B[0],D[1]-B[1],D[2]-B[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]].map(q=>q*press/2/4);for(const i of[a,b,c,d])for(let k=0;k<3;k++)Fo[i][k]+=n[k]}
  for(let i=0;i<pos.length;i++)for(let k=0;k<3;k++){V[i][k]=(V[i][k]+Fo[i][k]*.03)*.97;pos[i][k]+=V[i][k]}
 }
 return{pos,E,rest,at,R,N,F,X,H,W,Q}};
const r=run('w','l',.00022);const{pos,R,N,F,X,H,W}=r,xm=X(R);const rows=[];
// per row: list of [v, dx, dy, z] for top and bottom layers
for(const m of[1,-1]){const A=[];for(let i=1;i<=R;i++){const o=[];for(let j=0;j<N[i];j++){const p=pos[r.at(m,i,j)],y=(F[i]-j-.5)*H;o.push([N[i]>1?j/(N[i]-1):.5,p[0]-X(i),p[1]-y,p[2]])}A.push([X(i)/xm,o])}rows.push(A)}
const NU=19,NV=15,lin=(o,v)=>{let k=1;while(k<o.length-1&&o[k][0]<v)k++;const a=o[k-1],b=o[k]||a,f=b[0]>a[0]?(v-a[0])/(b[0]-a[0]):0;return[1,2,3].map(q=>a[q]+(b[q]-a[q])*f)};
const at=(m,u,v)=>{const A=rows[m];let k=1;while(k<A.length-1&&A[k][0]<u)k++;const a=lin(A[k-1][1],v),b=lin(A[k][1],v),f=(u-A[k-1][0])/(A[k][0]-A[k-1][0]);return a.map((q,i)=>q+(b[i]-q)*f)};
const out={x:[],y:[],t:[],b:[]};for(let a=0;a<NU;a++)for(let b=0;b<NV;b++){const u=a/(NU-1),v=b/(NV-1);let s=[0,0,0,0];for(const g of[1,-1])for(const du of[-.02,0,.02]){const uu=Math.max(-1,Math.min(1,g*u+du)),p=at(0,uu,v),q=at(1,uu,v);s[0]+=g*(p[1-1]+q[0])/2;s[1]+=(p[1]+q[1])/2;s[2]+=p[2];s[3]+=q[2]}s=s.map(q=>q/6);const h=(s[2]-s[3])/2;out.x.push(Math.round(s[0]*2)/2);out.y.push(Math.round(s[1]*2)/2);out.t.push(Math.round(h));}
const xs=pos.map(p=>p[0]),ys=pos.map(p=>p[1]);console.log('span',Math.max(...xs)*2,'len',Math.max(...ys)-Math.min(...ys),'centre',Math.max(...out.t)*2,'mm');
for(let a=0;a<NU;a+=2)console.log((a/18).toFixed(2),out.t.slice(a*NV,a*NV+NV).join(' '),'| dx',out.x.slice(a*NV,a*NV+NV).filter((_,i)=>i%5==0).join(' '),'| dy',out.y.slice(a*NV,a*NV+NV).filter((_,i)=>i%7==0).join(' '));
console.log('\nconst PUFF='+JSON.stringify(out));
