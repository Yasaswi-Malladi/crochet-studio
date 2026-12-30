// checks the maths: node tests/check_model.js
// Reads written lines, follows them stitch by stitch, relaxes the fabric and compares it with the formulas.
const fs=require('fs'),path=require('path'),src=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
const {Graph,Fabric,Calc}=new Function('module',src('pattern.js')+src('graph.js')+src('fabric.js')+src('writer.js')+src('calc.js')+';return{Graph,Fabric,Calc}')();
let bad=0;const say=(ok,name,got,want)=>{if(!ok)bad++;console.log((ok?'ok    ':'FAIL  ')+name+': '+got+(want!=null?'   expected '+want:''))};
const read=(t,uk)=>Graph.fromText(t,uk).read,counts=t=>read(t).pieces.map(p=>p.R.map(r=>r.n+(r.why?'!':'')).join(' ')).join(' | ');
// 1. lines that were once misread
const T='HEAD\nRnd 1: 6 sc in magic ring\nRnd 2: inc around\nRnd 3: sc around (12)\n';
for(const[t,want]of[
 ['HEAD\nRnd 1: 12 dc in magic ring (12 dc)\nRnd 2: 2 dc in each st around (24 dc)','12 24'],
 ['HEAD\nRnd 1: 8 hdc in magic ring (8 hdc)\nRnd 2: 2 hdc in each st around = 16 hdc','8 16'],
 ['HEAD\nRnd 1: Make a magic ring, ch 1, and work 6 sc into the ring','6'],
 ['HEAD\nRnd 1: magic ring, ch 3 (counts as dc), 11 dc in ring, join','12'],
 ['HEAD\nRnd 1: magic ring, ch 3 (does not count as a st), 12 dc in ring, join (12)','12'],
 ['HEAD\nRnd 1: ch 2, 6 sc in 2nd ch from hook (6)\nRnd 2: inc around (12)','6 12'],
 [T+'Rnd 4: sc 6, turn\nRnd 5: ch 1, sc 6, turn\nRepeat rounds 4 and 5 twice more\nRnd 10: sc around','6 12 12 6 6 6 6 6 6 12'],
 [T+'Repeat round 3 two more times (12)','6 12 12 12 12'],
 [T+'Rnd 4: sc 6, turn (6)\nRnd 5: sc 6, turn (6)\nRnd 6: sc around (14)','6 12 12 6 6 12!']]){const g=counts(t);say(g==want,t.split('\n').slice(-1)[0].slice(0,70),g,want)}
// 2. flat circles
const pos=(r)=>{const p=[];for(let i=0;i<r.pos.length;i+=3)p.push([r.pos[i],r.pos[i+1],r.pos[i+2]]);return p},ext=(r,g)=>{const p=pos(r),e=g.rows[g.rows.length-1].st.map(i=>p[i]),c=[0,1,2].map(k=>e.reduce((a,v)=>a+v[k],0)/e.length),n=[0,0,0];e.forEach((v,j)=>{const w=e[(j+1)%e.length],a=v.map((x,k)=>x-c[k]),b=w.map((x,k)=>x-c[k]);for(let k=0;k<3;k++)n[k]+=a[(k+1)%3]*b[(k+2)%3]-a[(k+2)%3]*b[(k+1)%3]});const l=Math.hypot(...n),z=p.map(v=>v.reduce((a,x,k)=>a+x*n[k]/l,0));return(Math.max(...z)-Math.min(...z))/2/Math.max(...e.map(v=>Math.hypot(...v.map((x,k)=>x-c[k]))))};
const graph=t=>Graph.fromText(t).pieces[0].graph;
for(const[k,a]of[['sc',6],['hdc',9],['dc',12]]){let t=`CIRCLE\nRnd 1: ${a} ${k} in magic ring, join with sl st (${a})\n`;for(let i=2;i<8;i++)t+=`Rnd ${i}: *${i>2?`${k} ${i-2}, `:''}2 ${k} in next st* ${a} times, join with sl st (${a*i})\n`;const g=graph(t),d=ext(Fabric.relax(g),g);say(d<.04,`${k}, ${a} more each joined round, lies flat`,'depth/width '+d.toFixed(3),'under .04')}
// 3. bends: angle of the centre line, solver against formula
const tube=(n,pairs,gap)=>{const m=n/2;let t='TUBE\n',k=0;const L=s=>t+=`Round ${++k}: ${s}\n`;L('6 sc in magic ring (6)');for(let q=12;q<=n;q+=6)L(`(${q>12?`sc ${q/6-2}, `:''}inc) x 6 (${q})`);for(let i=0;i<8;i++)L(`sc around (${n})`);for(let i=0;i<pairs;i++){L(`sc in next ${m}, turn, leave the other ${m} sts unworked (${m})`);L(`sc back over those ${m}, turn (${m})`);if(gap||i==pairs-1)L(`sc around (${n})`)}for(let i=0;i<7;i++)L(`sc around (${n})`);return t+'Stuff firmly.'};
const angle=(g,n)=>{const r=Fabric.relax(g,null,{stuff:1,end:'gather'}),p=pos(r),R=g.rows.filter(x=>x.st.length==n),c=i=>R[i].st.reduce((a,s)=>a.map((v,k)=>v+p[s][k]/n),[0,0,0]),d=(a,b)=>c(b).map((v,k)=>v-c(a)[k]),u=d(1,4),v=d(R.length-5,R.length-2),l=x=>Math.hypot(...x);return Math.acos(u.reduce((a,x,k)=>a+x*v[k],0)/l(u)/l(v))*180/Math.PI};
for(const[n,p,gap]of[[12,1,1],[12,2,1],[12,3,1],[12,4,1],[18,2,1],[18,3,1],[12,3,0],[12,4,0],[18,4,0]]){const a=angle(graph(tube(n,p,gap)),n),f=Fabric.bendAngle({n,pairs:p,stacked:!gap});say(Math.abs(a-f)<=Math.max(6,f*.15),`${n} around, ${p} pair${p>1?'s':''} of short rows${gap?'':' stacked'}`,a.toFixed(0)+'°',f.toFixed(0)+'°')}
// cones: tip angle from the centres and radii of the first and last rounds
for(const[k,a]of[['sc',3],['sc',4],['hdc',6],['dc',6],['tr',12]]){const g=Graph.fromText(Calc.circle(k,a).text,0).pieces[0].graph,r=Fabric.relax(g),p=pos(r),q=l=>{const c=[0,1,2].map(k=>l.st.reduce((x,i)=>x+p[i][k],0)/l.st.length);return[c,l.st.reduce((x,i)=>x+Math.hypot(...p[i].map((v,k)=>v-c[k])),0)/l.st.length]},A=q(g.rows[0]),B=q(g.rows[g.rows.length-1]),t=2*Math.atan2(B[1]-A[1],Math.hypot(...A[0].map((v,k)=>v-B[0][k])))*180/Math.PI,f=Fabric.coneAngle(a,k);say(Math.abs(t-f)<8,`${k}, ${a} more each round, tip angle`,t.toFixed(0)+'°',f.toFixed(0)+'°')}
// 4. everything the "Work it out" calculators write must read back cleanly
let n=0,wrong=0;const go=t=>{if(!t)return;n++;if(read(t,0).flags)wrong++};for(const t of['sc','hdc','dc','tr'])for(let a=3;a<=24;a++)go(Calc.circle(t,a).text);for(let m=6;m<=36;m+=2)for(const g of[15,60,90,150])go(Calc.bend(m,g).text);for(let c=3;c<=20;c+=.5)for(const w of[2.5,5.5,12]){go(Calc.ball(c,w).text);go(Calc.ball(c,w,1).text)};
say(!wrong,'calculator patterns read back',`${n-wrong} of ${n}`);
console.log(bad?bad+' problems':'no problems');process.exit(bad?1:0);
