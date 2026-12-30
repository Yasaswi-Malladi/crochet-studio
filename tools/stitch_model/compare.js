// Runs every lesson of the app through the stitch machine and compares move by move.
// app_counts.json holds the loop count the app itself shows after each move (dumped from its real animation engine, stitchanim.js).
const fs=require('fs'),path=require('path'),S=require('./stitches.js');
const src=fs.readFileSync(path.join(__dirname,'../../src/lessons.js'),'utf8');
const {LESSONS,caption}=new Function(src+';return{LESSONS,caption}')();
const APP=JSON.parse(fs.readFileSync(path.join(__dirname,'app_counts.json'),'utf8'));
const W={one:1,two:2,both:2,three:3,four:4,five:5,six:6};
// numbers a caption states: loops now on the hook, and loops pulled through
const claims=t=>{const q=[],num=x=>W[x.toLowerCase()]||+x;let m;const R=(re,k)=>{const g=new RegExp(re,'gi');while(m=g.exec(t))q.push([k,num(m[1])])};
 R('(?:you have|there are) (\\d+) loops?\\b(?! back)','have');R('(\\d+) left on the hook','have');R('pull through (?:all )?(\\d+|both) loops','pull');return q};
// one lesson. seq can be overridden to test that a wrong lesson is caught
const check=(L,seq=L.seq,app=APP[L.id])=>{const issues=[],add=(kind,i,text)=>issues.push({kind,i,text});
 const M=L.base=='ring'?S.bed('blank'):S.bed(L.base=='none'?'none':L.mode=='post'||L.mode=='bpost'?'posts':L.gaps?'mesh':'row',{rev:L.rev,n:30,at:L.rev?20:6});
 // the stitch (or stitches) the picture already shows
 if(L.base=='row'){const lead=S.fromCodes(L.lead||(/^(pop|shell)$/.test(L.id)?'':L.seq).split(' ').filter(o=>!/^[CE]/.test(o)).join(' '),L,!!L.lead&&!/^(granny)$/.test(L.id));if(L.lead||lead.length){const r=S.run(lead,{machine:M,part:1,layer:L.mode=='layers'});if(!r.ok)add('lead',-1,r.error)}
  M.used=false}
 const ops=seq.trim().split(/\s+/),mv=S.fromCodes(seq,L),r=S.run(mv,{machine:M,layer:L.mode=='layers'});
 if(!r.ok){add('impossible',mv[r.at]?mv[r.at].code:ops.length-1,r.error)}
 const n=[];let last=L.base=='ring'?0:1;ops.forEach((o,i)=>{r.trace.forEach(t=>{if(t.move.code==i)last=t.n});n.push(last)});
 const F=ops.map((op,i)=>({op,n:app&&app.split(' ')[i]?+app.split(' ')[i].split(':')[1]:n[i]})),caps=ops.map((o,i)=>caption(L,F,i));
 if(r.ok||r.at)ops.forEach((o,i)=>{if(!r.ok&&i>=mv[r.at]?.code)return;if(F[i].n!=n[i])add('count',i,`${o}: app shows ${F[i].n}, machine has ${n[i]}`);
  for(const[k,v]of claims(caps[i])){const want=k=='have'?n[i]:+o.slice(1);if(v!=want)add('caption number',i,`"${caps[i]}" but it is ${want}`)}});
 // two captions in a row that both tell you to move on
 ops.forEach((o,i)=>{if(o[0]!='N')return;let j=i+1;while(j<ops.length&&!/^I/.test(ops[j]))j++;if(j<ops.length&&/next|leave/i.test(caps[i])&&/skip|next/i.test(caps[j]))add(/skip/i.test(caps[j])?'moves on twice':'says next twice',i,`"${caps[i]}" then "${caps[j]}"`)});
 // "the whole stitch" said before the named stitch is complete
 const done=ops.map((o,i)=>r.trace.some(t=>t.move.code==i&&t.made)?i:-1).filter(i=>i>=0),lastDone=done[done.length-1];
 const early=ops.map((o,i)=>i).filter(i=>/whole stitch/.test(caps[i])&&(i<lastDone||ops.slice(i+1).includes('J'))&&!ops.slice(0,i+1).includes('N')&&!ops.slice(i+1).includes('N')||/whole stitch/.test(caps[i])&&ops.slice(i+1).some(o=>o[0]=='L'||o[0]=='J'));
 if(early.length)add('finished too early',early[0],`${early.length}× "${caps[early[0]]}" before the ${L.name.toLowerCase()} is done`);
 return{id:L.id,moves:ops.length,counts:n,caps,issues,run:r,machine:M}};
module.exports={LESSONS,check,claims,APP};
if(require.main===module){let k=0;for(const L of LESSONS){const c=check(L);k+=c.moves;console.log(c.id.padEnd(8),String(c.moves).padStart(3),'moves',c.issues.length?'':'agrees');c.issues.forEach(i=>console.log('     ',i.kind+':',i.text))}console.log(LESSONS.length,'lessons,',k,'moves')}
