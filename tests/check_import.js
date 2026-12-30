// checks the pattern importer: node tests/check_import.js [file.txt]   (with a file: prints how it was read)
const fs=require('fs'),path=require('path'),src=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
const {Graph,Fabric,Former}=new Function('module',src('pattern.js')+src('graph.js')+src('fabric.js')+src('former.js')+';return{Graph,Fabric,Former}')(),Pattern={read:(t,uk)=>Graph.fromText(t,uk).read};
const counts=p=>p.R.map(r=>r.n).join(' ');let bad=0;const fail=(...a)=>{bad++;console.log('FAIL',...a)};
const finite=(D,name)=>{const R=Former.assemble(D,{});if(R.ps.some(q=>q.w.some(v=>v.some(x=>!isFinite(x)))))fail(name,'has invalid positions')};
if(process.argv[2]){const D=Pattern.read(fs.readFileSync(process.argv[2],'utf8'));console.log(D.title||'(no title)',D.uk?'UK terms':'US terms',D.warn.join(' '));D.pieces.forEach(p=>{console.log(`${p.t} x${p.count} [${p.role||'?'}]: ${counts(p)}`);p.R.filter(r=>r.why).forEach(r=>console.log(`  ${r.num}: ${r.text}\n     ${r.why}`))});process.exit()}
// 1. different ways of writing a pattern: expected stitch counts, number of flagged lines
const EXPECT={
 'bear.txt':[0,{Arm:'6 12 12 12 12 12 9 9 9 9',Body:'6 12 18 24 30 30 30 30 30 30 30 24 24 24 18',Head:'6 12 18 24 30 36 36 36 36 36 36 36 36 30 24 18 12 6',Ear:'6 12 12 12'}],
 'fox.txt':[0,{Head:'6 12 18 24 30 30 30 30 30 30 30 24 18 17','Ears of fox':'4 5 6 7 9'}],
 'uk.txt':[0,{'Piece 1':'6 12 18 24 24 18 12',Strap:'7 5 3'}],
 'ladybird-xva.txt':[0,{Foot:'13 14 14 14 14 12',Body:'6 12 18 18 18 27 26'}],
 'mouse-brackets.txt':[0,{Head:'8 8 12 16 16 16 16 16 12 10',Ear:'6 12'}],
 'mixed.txt':[1,{'Cushion front':'12 24 24 36 36 54 60 62 62'}],
 'whale.txt':[0,{Body:'6 12 18 24 30 36 42 42 42 42 42 42 42 42 42 36 36 36 30 30 30 24 24 18 12 6',Fin:'6 9 12 12 12 12','Tail fin':'6 9 9 9 9'}],
 'octopus.txt':[0,{Head:'8 16 24 32 40 40 40 40 40 40 40 40 40 32 24 16 8',Tentacle:'5 10 10 10 10 10 10 10 10 10 10 10 10 10'}],
 'bent.txt':[0,{Arm:'6 12 12 12 12 12 12 12 6 6 12 6 6 12 12 12 12 12 12 12',Tail:'8 8 8 8 8 8 4 4 8 4 4 8 4 4 8 8 8 8 8 8 8 8 8 8 8 8 8 8'}],
 'dog.txt':[0,{Snout:'6 12 18 18 18',Leg:'6 12 12 12 12 12 12 12 12'}]};
for(const f in EXPECT){const D=Pattern.read(fs.readFileSync(path.join(__dirname,'patterns',f),'utf8')),[fl,E]=EXPECT[f];if(D.flags!=fl)fail(f,'flags',D.flags,'expected',fl,D.pieces.flatMap(p=>p.R.filter(r=>r.why).map(r=>r.text+' => '+r.why)));for(const k in E){const p=D.pieces.find(p=>p.t==k);if(!p||counts(p)!=E[k])fail(f,k,p?counts(p):'not found: '+D.pieces.map(p=>p.t),'expected',E[k])}finite(D,f)}
console.log(Object.keys(EXPECT).length,'written styles read');
// 2. round trip: the app's own instructions, read back, give the same stitch counts
const proj=src('projects.js').replace('/*FLOPPY*/',()=>src('p_floppy.js')).replace('/*STANDING*/',()=>src('p_standing.js')).replace('/*MANTA*/',()=>src('p_manta.js')),PROJECTS=new Function('Yarn',proj+';return PROJECTS')(null);
for(const totals of[1,0]){let n=0,ok=0;for(const P of PROJECTS){P.variant();for(const k of new Set(P.pieces().map(q=>q.replace(/\d$/,'')))){const T=P.PT[k],D=Pattern.read(k.toUpperCase()+' PIECE:\n'+T.n.map((c,i)=>`${T.rows?'Row':'Round'} ${i+1}: ${P.rtext(k,i+1).replace(/\n/g,' ')}${totals?` (${c})`:''}`).join('\n')),q=D.pieces[0];T.n.forEach((c,i)=>{n++;const r=q&&q.R[i];if(r&&r.n==c&&!r.why)ok++})}}console.log(`round trip ${totals?'with':'without'} stitch totals: ${ok} of ${n}`);if(ok/n<(totals?.99:.95))fail('round trip')}
// 3. nonsense must not crash it
const junk=['','hello','Round 1:','Round 1: sc (999999)','R1: (((','R1: *','R1: * sc rep','Rnd 1-999: sc around','<script>alert(1)</script>\nHEAD\nR1: 6 sc in MR\nR2: inc','R1: 6 sc\nR2: dec x 90','Row 1: ch 5\nRow 2: turn','Buy 2 get 1 free 50% off\n10. best yarn\n11. dc comics','x'.repeat(50000),'R1: 6 sc in MR (6)\n'.repeat(300),'R1: 5000 sc in MR'];
for(const j of junk)try{const D=Pattern.read(j);if(D.pieces.length)finite(D,JSON.stringify(j.slice(0,40)))}catch(e){fail(JSON.stringify(j.slice(0,40)),e.message)}
console.log(junk.length,'junk inputs tried');console.log(bad?bad+' problems':'no problems');process.exit(bad?1:0);
