// checks every written line of every variation, and the manta panel counts: node tests/check_patterns.js
global.window={};const fs=require('fs');const src=fs.readFileSync(__dirname+'/../src/projects.js','utf8').replace('/*FLOPPY*/',()=>fs.readFileSync(__dirname+'/../src/p_floppy.js','utf8')).replace('/*STANDING*/',()=>fs.readFileSync(__dirname+'/../src/p_standing.js','utf8')).replace('/*MANTA*/',()=>fs.readFileSync(__dirname+'/../src/p_manta.js','utf8'));
const PROJECTS=new Function('Yarn',src+';return PROJECTS')(null);let bad=0,lines=0;
const uses={i:1,d:2},makes={i:2,d:1};
const combos=P=>P.opts.reduce((A,[k,,v])=>A.flatMap(o=>v.map(([x])=>({...o,[k]:x}))),[{}]);
for(const P of PROJECTS)for(const o of combos(P)){Object.assign(P.OPT,o);P.variant();for(const p of new Set(P.pieces().map(q=>q.replace(/\d$/,'')))){const T=P.PT[p];T.n.forEach((n,i)=>{lines++;const ops=P.rops(p,i+1),txt=P.rtext(p,i+1),m=ops.reduce((a,x)=>a+(makes[x]||1),0),u=ops.reduce((a,x)=>a+(uses[x]||1),0);
 if(!txt||/undefined|NaN/.test(txt)){bad++;console.log('text',P.id,p,i+1,txt)}
 if(P.id=='manta'){if(m!=n){bad++;console.log('makes',p,i+1,m,n)}if(i&&p!='tail'&&u!=T.n[i-1]){bad++;console.log('uses',p,i+1,u,T.n[i-1])}}})}P.steps().forEach(s=>{if(/undefined|NaN/.test(s[1])){bad++;console.log('step',P.id,s[0])}})}
console.log(lines+' lines checked, '+bad+' problems');process.exit(bad?1:0);
