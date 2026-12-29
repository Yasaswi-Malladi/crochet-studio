// smooth sculpture to crochet plan. Taller stitches take taller slices: sc = 1 row, hdc = 1.5
const fs=require('fs'),path=require('path');
eval(fs.readFileSync(path.join(__dirname,'sculpt-floppy.js'),'utf8')+';Object.assign(global,{mainRing,limbRing,CL,LC,LIMB,arc,gap,dst,hyp,M,mainS})');
const w=8.3,h=8.3;
const march=(ring,s0,s1,hh)=>{const S=[s0];let A=ring(s0);for(;;){const lo=S[S.length-1],H=h*hh(lo);let x=0,y=H*1.05;for(let i=0;i<14;i++){const m=(x+y)/2;gap(A,ring(Math.min(lo+m,s1)))<H?x=m:y=m}const n=lo+x;if(n>s1-1)break;S.push(n);A=ring(n)}return S};
const legal=(p,n)=>{const d=n-p,a=Math.abs(d);if(!d)return true;if(![3,6,9,12].includes(a))return false;return p%a==0&&(d>0||p/a>=2)};
const quant=(T,step,first,last)=>{let F={[first]:[0,[first]]};for(let k=1;k<T.length;k++){const G={};for(let n=step;n<=66;n+=step)for(const p in F){if(!legal(+p,n))continue;const e=F[p][0]+((n-T[k])/T[k])**2+(n!=+p?.0004:0);if(!G[n]||e<G[n][0])G[n]=[e,[...F[p][1],n]]}F=G}const v=last?[F[last]]:Object.values(F);return v.sort((a,b)=>a[0]-b[0])[0][1]};
const ideal=(S,ring)=>S.map(s=>arc(ring(s))/w),find=(s,ok)=>{while(!ok(s))s+=.1;return s};
const report=(name,S,n,ring)=>{const t=ideal(S,ring);console.log(name,'\n slices',JSON.stringify(S.map(v=>+v.toFixed(1))),'\n ideal ',t.map(v=>v.toFixed(1)).join(' '),'\n counts',JSON.stringify(n),'\n fit % ',n.map((v,i)=>Math.round((v/t[i]-1)*100)).join(' '))};
const face=+process.argv[2]||110;
const HS=march(mainRing,find(.2,s=>arc(mainRing(s))/w>=3.2),CL.len-.4,s=>s<face?1:1.5);report('main',HS,quant(ideal(HS,mainRing),3,6),mainRing);
for(const i of[0,1]){const r=limbRing(i),L=march(r,7,LC[i].len-2,s=>s<14?1:1.5);report('limb'+i,L,quant(ideal(L,r),3,18),r);console.log(' len',LC[i].len.toFixed(0))}
console.log('z of slices',HS.map(s=>CL.at(s).c[2].toFixed(0)).join(' '));
