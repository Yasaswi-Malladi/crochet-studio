// Turns the smooth sculpture in sculpt.js into a crochet plan. Run: node solve.js
// 1 march: slices one row height apart, measured along the surface. 2 perimeter / stitch width = ideal count. 3 quant: nearest legal counts.
const fs=require('fs'),path=require('path');
eval(fs.readFileSync(path.join(__dirname,'sculpt-standing.js'),'utf8')+';Object.assign(global,{headRing,bodyRing,legRing,CL,bellyFar,bellyRing,bellyUp,arc,gap,dst,hyp,M,bS})');
const w=8.3,h=8.3; // stitch width and row height in mm: 10 cm / 12 stitches, 10 cm / 12 rows
const march=(ring,s0,s1,dir)=>{const S=[s0];let A=ring(s0);for(;;){const lo=S[S.length-1];if((s1-lo)*dir<1)break;let x=0,y=h*1.05;for(let i=0;i<14;i++){const m=(x+y)/2;gap(A,ring(lo+dir*m))<h?x=m:y=m}const n=lo+dir*x;if((s1-n)*dir<0)break;S.push(n);A=ring(n)}return S};
// a round may stay the same, change by 3 or 6 if that divides evenly, or halve. oval: only +6 (3 at each end)
const legal=(p,n,oval)=>{const d=n-p,a=Math.abs(d);if(!d)return true;if(oval)return a==6;if(a!=3&&a!=6&&!(d<0&&a*2==p))return false;return p%a==0&&(d>0||p/a>=2)};
const quant=(T,step,first,oval,cap=66)=>{let F={[first]:[0,[first]]};for(let k=1;k<T.length;k++){const G={};for(let n=step;n<=cap;n+=step)for(const p in F){if(!legal(+p,n,oval))continue;const e=F[p][0]+((n-T[k])/T[k])**2+(n!=+p?.0004:0);if(!G[n]||e<G[n][0])G[n]=[e,[...F[p][1],n]]}F=G}return Object.values(F).sort((a,b)=>a[0]-b[0])[0][1]};
const ideal=(S,ring)=>S.map(s=>arc(ring(s))/w),find=(s,step,ok)=>{while(!ok(s))s+=step;return s},r1=S=>S.map(v=>+v.toFixed(1));
const report=(name,S,n,ring)=>{const t=ideal(S,ring);console.log(name,'\n slices',JSON.stringify(r1(S)),'\n ideal ',t.map(v=>v.toFixed(1)).join(' '),'\n counts',JSON.stringify(n),'\n fit % ',n.map((v,i)=>Math.round((v/t[i]-1)*100)).join(' '))};
// ---- this elephant ----
const HS=march(headRing,find(.2,.1,s=>arc(headRing(s))/w>=3.2),CL.len-.3,1);report('head',HS,[...quant(ideal(HS,headRing).slice(0,-1),3,6),6],headRing);
const BS=march(bodyRing,find(151.9,-.1,y=>arc(bodyRing(y))/w>=17.5),58,-1);report('body',BS,quant(ideal(BS,bodyRing),6,18,1),bodyRing);
const J=BS[BS.length-1],lr=y=>legRing(0,1,y),LS=march(lr,J,3,-1).slice(1);report('leg',LS,quant([21,...ideal(LS,lr).slice(1)],3,21),lr);
// how many of the last body stitches belong to each leg
const R=bodyRing(J),L=[[0,1],[0,-1],[1,1],[1,-1]].map(([i,m])=>legRing(i,m,LS[0])),c=[0,0,0,0,0];R.forEach((p,k)=>{let b=4,bd=9;L.forEach((l,q)=>l.forEach(v=>{const d=hyp(v[0]-p[0],v[2]-p[2]);if(d<bd){bd=d;b=q}}));c[b]+=dst(p,R[(k+1)%M])/w});console.log('split: stitches per leg',c.slice(0,4).map(v=>v.toFixed(1)).join(' '),'left between legs',c[4].toFixed(1));
// belly rounds, from the opening inwards
const far=bellyFar(L,J-2),fm=far.reduce((a,b)=>a+b)/M,fr=s=>bellyRing(far,1-s/fm),BF=march(fr,h*.35,fm-1,1),bt=ideal(BF,fr);console.log('belly\n slices',JSON.stringify(BF.map(s=>+(1-s/fm).toFixed(3))),'\n ideal ',bt.map(v=>v.toFixed(1)).join(' '),'low point',bellyUp(0,-10).toFixed(0),'mean radius',fm.toFixed(0));
