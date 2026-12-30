// node test.js : prints predicted and known values, exits 1 if any check fails.
const S=require('./stitches.js'),{LESSONS,check}=require('./compare.js'),fs=require('fs'),vm=require('vm');
let bad=0,count=0;const ok=(name,pass,info='')=>{count++;if(!pass)bad++;console.log(`${pass?'  ok  ':' FAIL '} ${name}${info?'   '+info:''}`)};
const eq=(name,got,want)=>ok(name,JSON.stringify(got)==JSON.stringify(want),`got ${JSON.stringify(got)}${JSON.stringify(got)==JSON.stringify(want)?'':', want '+JSON.stringify(want)}`);
const near=(name,got,want,tol,note='')=>{const e=got/want-1;ok(name,Math.abs(e)<=tol,`predicted ${got.toFixed(2)}, known ${want}, error ${(e*100).toFixed(1)} % (limit ${Math.round(tol*100)})${note}`)};
const head=t=>console.log('\n'+t),run=S.run,rejects=(name,p,re,o)=>{const r=run(p,o);ok('rejects '+name,!r.ok&&re.test(r.error),r.ok?'accepted!':r.error)};
const text=(M,s)=>{for(const m of S.parse(s))M.do(m);return M};

head('1. Loops on the hook after each move (known: published stitch instructions)');
eq('single crochet',run('sc').counts,[1,1,2,2,1]);eq('half double',run('hdc').counts,[2,2,2,3,3,1]);eq('double: 3, 2, 1 after each pull',run('dc').counts,[2,2,2,3,3,2,2,1]);
eq('treble starts its pulls from 4',Math.max(...run('tr').counts),4);eq('double treble from 5',Math.max(...run('dtr').counts),5);
eq('invisible decrease (PlanetJune: 2, 3, then 2, then 1)',run('invdec').counts,[2,3,3,2,2,1]);eq('sc2tog',run('sc2tog').counts,[1,1,2,2,2,3,3,1]);
eq('loop stitch with both strands reaches 3 (Crochetspot, amigurumi.com)',Math.max(...run('loop2').counts),3);eq('loop stitch with one strand reaches 2 (Dummies)',Math.max(...run('loop').counts),2);
eq('puff closes from 9',Math.max(...run('puff').counts),9);eq('bobble closes from 6',run('bobble').trace.slice(-1)[0].move.k,6);
for(const t in S.DEF)ok(`${t} is a legal program`,run(t).ok,run(t).error||`${run(t).stitches.length} finished`);

head('2. Impossible programs must be refused');
rejects('pull through more loops than exist','in; yo; up; yo; pull 3',/only 2/);rejects('finishing with 2 loops','yo; in; yo; up; yo; pull 2',/2 loops left/);
rejects('a stitch attached to nothing','yo; yo; pull 2',/attached to nothing/);rejects('pulling up with no yarn','in; up; yo; pull 2',/yarn over before/);
rejects('pulling through with no yarn','in; yo; up; pull 2',/yarn over before/);rejects('pulling up without inserting','yo; up; yo; pull 2',/insert the hook/);
rejects('pulling through with the hook still in the fabric','in; yo; pull 1',/still in the fabric/);rejects('turning in mid stitch','in; yo; up; turn; yo; pull 2',/finish the stitch/);
rejects('leaving the live loop off','sc; drop',/left off/);rejects('dropping with 2 loops on','in; yo; up; drop',/finish the stitch/);rejects('a post stitch round a slip stitch','sl; next; sl; ch; turn; fpdc',/no post/);
rejects('the third loop of a single crochet','in third; yo; up; yo; pull 2',/no third loop/);rejects('a chain space where there is a stitch','in space; yo; up; yo; pull 2',/not a chain space/,{base:'row'});
rejects('two stitches in one place without saying so','sc; sc',/already worked/);rejects('a double catch','in; yo; yo; up; yo; pull 3',/already caught/);rejects('closing a ring that holds nothing','ring; in ring; yo; up; ch; tail',/nothing holds/);
rejects('working past the end of the row','next 40; sc',/no stitch there/);rejects('drawing on after a second yarn over','in; yo; up; yo; draw 1',/fabric first/);rejects('an unknown move','wiggle',/unknown move/);

head('3. What locks what: pulling the ball end undoes everything in reverse, a cut elsewhere does not');
const piece=(rows,n=8,t='dc')=>{const M=S.bed('none');text(M,`${n+3}*(ch); turn 3`);for(let r=0;r<rows;r++)text(M,`${n-1}*(${t}; next); ${t}${r<rows-1?'; 3*(ch); turn':''}`);return M};
for(const t of['sc','dc','puff','bobble','popcorn','loop2']){const M=piece(3,8,t),u=M.unravel();ok(`3 rows of ${t}: ${M.L.length} loops come out newest first`,u.all&&u.back.every((v,i)=>v==M.L.length-1-i))}
{const M=piece(3),s=M.st[M.st.length-20],c=s.close,u=M.unravel(c),n=u.back.length+u.fwd.length;ok('cut in the middle row: the damage stops at once',n<8&&!u.all,`${n} of ${M.L.length} loops come out`);
 const v=M.unravel(M.st[M.st.length-2].close);const stop=Math.min(...v.back)-1;
 // the last stitch survives the cut and still sits in the first stitch of the row below, so everything back to there comes out and no more
 ok('cut before the last stitch: runs back until it meets the stitch the surviving piece sits in',v.back.length>28&&M.L[stop].threadedBy.some(i=>i>M.st[M.st.length-2].close),`${v.back.length} of ${M.L.length} out, stopped at loop ${stop}`);
 const w=M.unravel(1);ok('the starting tail does not unravel it',w.fwd.length==0);const f=piece(2).fasten();ok('fastened off: nothing comes out',f.unravel().back.length==0);}
{const M=piece(2),live=M.hook[0];ok('every loop except the live one is locked by exactly one later loop',M.L.every(l=>l.kind=='ring'||l.id==live||l.lockedBy>l.id));
 // each stitch's closing loop is held by the next stitch's closing loop only
 ok('each finished stitch is held by the next one only',M.st.slice(0,-1).every((s,i)=>M.L[s.close].lockedBy==M.st[i+1].close));
 M.L[20].lockedBy=null;let threw=0;try{M.verify()}catch(e){threw=1}ok('WRONG ON PURPOSE: an unlocked loop is noticed',threw==1);
 const N=piece(2);N.L[10].threadedBy=N.L[10].threadedBy.concat(5);N.L[5].threadedBy=[10];ok('WRONG ON PURPOSE: two loops through each other stop the unravelling',!N.unravel().all)}
{const r=run('dc'),b=r.first.loop,L=r.links;eq('dc: 1st pull locks the wrap and the pulled-up loop, 2nd locks the middle loop',L.slice(0,3).map(l=>l.lockedBy-b),[2,2,3])}
// random legal programs, and the same programs with one move removed
{let seed=5,R=()=>(seed=seed*16807%2147483647)/2147483647,good=0,broke=0,N=300,T=['sc','hdc','dc','tr','sl','flo','blo','puff','cluster','sc2tog; next','fpdc','picot','popcorn'];for(let i=0;i<N;i++){const M=S.bed('posts',{n:40,at:0}),p=[];for(let j=0;j<6;j++){const t=T[Math.floor(R()*T.length)];p.push(t,'next')}p.pop();if(/^picot/.test(p[0]))p[0]='dc';const mv=S.parse(p.join(';')),r=run(mv,{machine:M});if(r.ok&&r.machine.unravel().all)good++;
  const k=mv.findIndex(m=>m.op=='up'),q=mv.filter((_,j)=>j!=k);if(!run(q,{machine:S.bed('posts',{n:40,at:0})}).ok)broke++}ok('300 random rows of mixed stitches are legal and unravel in order',good==N,good+'/'+N);ok('the same rows with one pull-up missing are refused',broke==N,broke+'/'+N)}

head('4. What a finished stitch offers the next row');
{const third=t=>S.STITCH[t].third;eq('stitches with a third loop, among sl sc hdc dc tr',['sl','sc','hdc','dc','tr'].filter(third),['hdc']);
 const M=S.bed('row');text(M,'hdc; next; hdc');const id=M.st.length-2,a=M.offers(id);text(M,'ch; turn');const b=M.offers(id);eq('hdc third loop: at the back as made, at the front after turning',[a.thirdSide,b.thirdSide],['back','front']);ok('turning swaps front and back loop',a.front==b.back&&a.back==b.front);
 ok('hdc can be worked into the third loop',run('hdc in third',{machine:M}).ok===false&&run('yo; in third; yo; up; yo; pull 3',{machine:M}).ok);
 const free=t=>{const r=run(t),p=r.links.find(l=>l.passes.some(q=>q.fabric)).passes.find(q=>q.fabric);return p.strand};ok('front loop only and back loop only use different strands of the V',free('flo')!=free('blo')&&free('sc')=='both',`${free('flo')} / ${free('blo')}`);
 const c=run('in; yo; up; colour; yo; pull 2; next; in; yo; up; yo; pull 2'),V=c.stitches.map(s=>c.machine.L[s.V].col);eq('colour changed on the last pull: the V of this stitch stays old, the next V is new',V,[0,1]);
 const d=run('in; yo; up; yo; pull 2; next; colour; in; yo; up; yo; pull 2');eq('WRONG ON PURPOSE: changed one step late, the next V is still the old colour',d.stitches.map(s=>d.machine.L[s.V].col),[0,0]);
 eq('increase, decrease and shell: stitches used and made',['sc2tog','invdec','dc2tog','shell','bobble','popcorn'].map(t=>[S.STITCH[t].takes,S.STITCH[t].makes]),[[2,1],[2,1],[2,1],[1,5],[1,1],[1,1]]);
 ok('slip knot: ball end over, ball end caught: holds',S.knotHolds('ball','ball'));ok('catching the tail instead: falls apart',!S.knotHolds('ball','tail'));ok('laying the ball end under: falls apart',!S.knotHolds('tail','ball'))}

head('5. Yarn per stitch. ONE number is fitted: d, from Booth sc = 42 mm. D = 4 mm is given');
const mm=(t,o)=>S.yarn(t,o).mm;console.log(`       d = ${S.DK.toFixed(2)} mm, one loop = ${S.geo().l.toFixed(1)} mm, stitch width = ${S.geo().w.toFixed(2)} mm`);
near('chain (Booth)',mm('ch'),24,.05);near('slip stitch (Booth)',mm('sl'),24,.05);near('hdc (Booth)',mm('hdc'),62,.05);near('dc (Booth)',mm('dc'),85,.1);
{const fit=y=>(y-Math.PI*2)/(2*Math.PI)-4,d=fit(40);near("chain, Booth's thinner yarn (sc 40)",mm('ch',{d}),23,.05);near('hdc, thinner yarn',mm('hdc',{d}),60,.1);near('dc, thinner yarn',mm('dc',{d}),82,.11);
 near('sc, DK, 4.5 mm hook, another person (FayDH)',mm('sc',{D:4.5}),50,.1);near('hdc, same',mm('hdc',{D:4.5}),70,.1);near('dc, same',mm('dc',{D:4.5}),90,.1)}
const Y=t=>S.STITCH[t].yarn,mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
near('hdc / sc, mean of 4 data sets (Booth, Interweave by weight, FayDH twice)',Y('hdc'),+mean([62/42,28/19,45/35,70/50]).toFixed(3),.07);near('dc / sc, same data',Y('dc'),+mean([85/42,38/19,65/35,90/50]).toFixed(3),.07);
{const l=S.geo().l;ok('WRONG ON PURPOSE: leaving out the sideways run (yarn = loops only) misses the chain',Math.abs(1/2/(24/42)-1)>.1,`gives ${(.5*42).toFixed(0)} mm, known 24`)}

head('6. Height. ONE number is fitted: 6 sc per flat round');
for(const[t,lo,hi]of[['hdc',8,10],['dc',12,12],['tr',16,18],['dtr',null,null]]){const v=S.perRound(t);if(lo)ok(`${t}: stitches added per flat round`,v>=lo-.5&&v<=hi+.5,`predicted ${v.toFixed(1)}, practice ${lo==hi?lo:lo+' to '+hi}`);else console.log(`       ${t}: predicted ${v.toFixed(1)}, no source checked`)}
// row height / stitch width from three measured swatches: Interweave (20 x 20, 6 mm), Crochetville (4 in, 5.5 mm), Crafty With Ashy (4 in, 5.5 mm)
{const asp={sc:[5.75/6.25,(4/15)/(4/13),(4/13)/(4/12)],hdc:[9.25/6.75,(4/10)/(4/13),(4/8)/(4/12)],dc:[13/7,(4/6)/(4/12),(4/6)/(4/12)],tr:[(4/4)/(4/12)]};for(const t in asp)near(`${t}: height / width in measured swatches`,S.size(t).h,+mean(asp[t]).toFixed(3),.08)}
for(const[n,D,w]of[['Interweave',6,6.25*25.4/20],['Crochetville',5.5,4*25.4/13],['Crafty With Ashy',5.5,4*25.4/12]])near(`sc width in mm, ${n} (nothing fitted)`,S.geo({D}).w,+w.toFixed(2),.2);
near('slip stitch height, against the brief',S.size('sl').h,.25,.15);

head('7. Turning chains: stitch height / length of a free chain link');
{const T={sl:0,sc:1,hdc:2,dc:3,tr:4,dtr:5};for(const t in T){const c=S.turningChain(t);ok(t,c.chains==T[t],`height is ${c.exact.toFixed(2)} links, so chain ${c.chains}; usual ${T[t]}`)}
 const g=S.geo(),L=(g.w+g.l-Math.PI*g.d)/3;ok('WRONG ON PURPOSE: a link with one bend instead of two gives the wrong chains',['sc','hdc','dc','tr'].some(t=>Math.round(S.size(t).mm.h/L)!=T[t]),['sc','hdc','dc','tr'].map(t=>Math.round(S.size(t).mm.h/L)).join(', '))}

head('8. Yarn per area');
{const A=t=>Y(t)/S.STITCH[t].h/S.STITCH[t].w,o=['sc','hdc','dc','tr','dtr'];ok('ranking sc > hdc > dc > tr',o.every((t,i)=>!i||A(t)<A(o[i-1])),o.map(t=>t+' '+A(t).toFixed(3)).join(', '));near('sc / dc per area',A('sc')/A('dc'),+(2.39/1.89).toFixed(3),.15,' Interweave');ok('tr about the same as dc',Math.abs(A('tr')/A('dc')-1)<.05,(A('tr')/A('dc')).toFixed(3));
 // whole swatches: the length for sc sets the scale, the others are predicted. Counts foundation and turning chains.
 const units=(t,st,rows,tc)=>st*rows*Y(t)+(st+rows*tc)*Y('ch');const sw=(n,u,data)=>{const k=data[0][4]/units(...data[0].slice(0,4));for(const q of data.slice(1))near(`${n}: ${q[0]} swatch, ${q[1]} x ${q[2]}`,k*units(...q.slice(0,4)),q[4],.1,u)};
 sw('Crafty With Ashy',' in',[['sc',12,13,1,479],['hdc',12,8,2,421],['dc',12,6,3,395],['tr',12,4,4,395]]);sw('Crochetville',' in',[['sc',13,15,1,484],['hdc',13,10,2,432],['dc',12,6,3,364]]);sw('Interweave',' g',[['sc',20,20,1,19],['hdc',20,20,2,28],['dc',20,20,3,38]])}

head("9. The app's 30 lessons");
{let moves=0,cnt=0;const other=[];for(const L of LESSONS){const c=check(L);moves+=c.moves;cnt+=c.issues.filter(i=>/count|number|impossible|lead/.test(i.kind)).length;c.issues.forEach(i=>other.push(L.id+' ('+i.kind+')'))}ok('loop counts and numbers in captions agree everywhere',cnt==0,`${LESSONS.length} lessons, ${moves} moves`);
 eq('wording problems',other,[]);
 const by=id=>LESSONS.find(l=>l.id==id),w=(n,id,seq)=>ok('WRONG ON PURPOSE: '+n,check(by(id),seq).issues.some(i=>/impossible|count/.test(i.kind)),check(by(id),seq).issues[0]?.text);
 w('dc with a pull through 3 is caught','dc','W I Y U Y T3 Y T2 N E');w('dc without its wrap is caught','dc','I Y U Y T2 Y T2 N E');w('bobble with 4 legs and T6 is caught','bobble','W I Y U Y T2 '.repeat(4)+'Y T6 N E');w('popcorn that forgets to pick up its loop is caught','pop',by('pop').seq.replace(' J',''))}
{const g={};const c=vm.createContext(g);vm.runInContext(fs.readFileSync(__dirname+'/stitches.js','utf8'),c);ok('loads as a browser global',vm.runInContext('typeof Stitches.run',c)=='function')}
eq('steps() gives a caption and a loop count for every move',Object.keys(S.DEF).every(t=>S.steps(t).every(s=>s.caption&&s.loops>=0)),true);

console.log(`\n${count-bad} of ${count} checks pass`);process.exit(bad?1:0);
