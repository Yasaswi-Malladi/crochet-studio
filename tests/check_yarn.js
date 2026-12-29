// checks the yarn estimator: node tests/check_yarn.js
const fs=require('fs'),path=require('path'),src=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
const proj=src('projects.js').replace('/*FLOPPY*/',()=>src('p_floppy.js')).replace('/*STANDING*/',()=>src('p_standing.js')).replace('/*MANTA*/',()=>src('p_manta.js')),PROJECTS=new Function('Yarn',proj+';return PROJECTS')(null),Yardage=new Function(src('yardage.js')+';return Yardage')();
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FAIL',m)}},sum=(P,cm)=>[...Yardage.need(P,cm).values()].reduce((a,b)=>a+b,0),combos=P=>P.opts.reduce((A,[k,,v])=>A.flatMap(o=>v.map(([x])=>({...o,[k]:x}))),[{}]);
for(const P of PROJECTS){const L=[];for(const o of combos(P)){Object.assign(P.OPT,o);P.variant();const t=sum(P);ok(isFinite(t)&&t>0,P.id+' '+JSON.stringify(o));for(const k of Yardage.need(P).keys())ok(typeof k=='number'?P.sw[k]:/worsted/i.test(k),P.id+' colour '+k);L.push(t)}console.log(P.id,Math.round(Math.min(...L))+'-'+Math.round(Math.max(...L)),'m')}
// 1.4 times the width is about twice the area
const M=PROJECTS.find(p=>p.id=='manta'),at=(size,y)=>{Object.assign(M.OPT,{size,y,edge:'plain'});M.variant();return sum(M)};for(const y of['w','c']){const r=at('l',y)/at('m',y);ok(r>1.7&&r<2.1,'manta size ratio '+r)}
// a longer measured stitch needs proportionally more yarn
at('l','w');const w=Yardage.width(M,''),std=20*w*Yardage.K/10,a=sum(M,std),b=sum(M,std*1.2);ok(Math.abs(a-sum(M))<.01,'measured standard length');ok(b/a>1.17&&b/a<1.2,'scaling '+b/a);
console.log(bad?bad+' problems':'no problems');process.exit(bad?1:0);
