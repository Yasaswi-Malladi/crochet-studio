// graph.js: follows a written pattern the way a person with a hook would, and returns which stitch every stitch is worked into.
//
// The idea. The fabric has one live edge: a loop of places a hook could go next. The yarn sits at one point of that loop
// (the cursor) and faces one way (dir). Every stitch takes places from in front of the cursor and leaves its own top behind it.
//   top    an open stitch top (or a chain)            under  the free edge of a flat piece: never passed
//   side   the end of a short row: passed over,       dead   the slip stitch that ends a short row: passed over, never counted
//          unless the text says to work into it       tch    a turning chain that isn't a stitch
// The loop is stored cut open at the cursor, so "next" is its first place when dir is 1 and its last when dir is -1.
// Turning only flips dir. That alone gives short rows: work part of the loop, turn, and the untouched tops are still there.
const Graph=(()=>{
const P=typeof Pattern!='undefined'?Pattern:require('./pattern.js');
const TYPE={sc:'sc',hdc:'hdc',dc:'dc',tr:'tr',sl:'sl',fp:'dc',bobble:'bobble',puff:'puff',loop:'loop',picot:'picot'};
const TALL={ch:.3,sl:.25,sc:.955,hdc:1.4,dc:1.91,tr:2.8,bobble:1.2,puff:1.4,loop:.955,picot:.955},TAU=2*Math.PI; // heights: the brief's table; bobble and puff are guesses
const made=o=>o.reduce((a,z)=>a+z.make,0),used=o=>o.reduce((a,z)=>a+z.take,0),pl=n=>n+(n==1?' stitch':' stitches');

// ---- 1. the hook: live edge, cursor, direction ----
class Hook{
 constructor(flat){this.st=[];this.rows=[];this.loop=[];this.dir=1;this.last=null;this.flat=flat;this.cur=null;this.start={kind:'none',n:0};this.unworked=[];this.steps=[];this.runs=0;this.bridges=[]}
 get tops(){return this.loop.filter(s=>s.kind=='top')}
 put(type,anchors,part,x){const id=this.st.length,s={id,row:this.rows.length-1,type,anchors,part:part||'both',prev:this.last,next:null,...x};if(this.last!=null)this.st[this.last].next=id;this.last=id;this.st.push(s);this.rows[s.row].st.push(id);return s}
 row(num,line,kind){this.end(false);this.cur={num,kind:kind||(this.flat?'row':'round'),dir:this.dir,st:[],line,turned:!!this.turnedNow};this.turnedNow=0;this.rows.push(this.cur)}
 // places in front of the cursor, nearest first, up to this row's own stitches or the free edge
 ahead(){const L=this.loop,o=[],n=L.length;for(let i=0;i<n;i++){const s=this.dir>0?L[i]:L[n-1-i];if(s.kind=='under'||this.cur&&this.open&&s.row===this.rows.length-1)break;o.push(s)}return o}
 // tops up to the first step (near) and all the way round (all)
 reach(){const a=this.ahead();let near=0,all=0,gap=0;for(const s of a){if(s.kind=='side'&&all)gap=1;if(s.kind=='top'){all++;if(!gap)near++}}return{near,all}}
 // the yarn passes everything up to and including slot s
 pass(s,why){const L=this.loop,over=[];for(;;){const q=this.dir>0?L.shift():L.pop();if(!q||q===s)break;over.push(q)}for(const q of over)if(q.kind=='top')this.unworked.push({id:q.id,why:why||'skipped',row:this.rows.length-1});return over.filter(q=>q.kind=='side').map(q=>q.id)}
 lay(plan,part,closing){this.open=1;let lastA=null;for(const q of plan){const o=q.op;let ends=[];for(const s of q.slots)if(s.kind!='side'||s.used==null||s.used===1)ends=ends.concat(this.pass(s));
   const before=this.cur.st.length?this.last:null,ids=q.same?lastA&&lastA.ids||[]:q.slots.map(s=>s.id),x={};if(q.same?lastA&&lastA.under:q.slots.some(s=>s.un))x.under=true;if(q.slots.some(s=>s.kind=='side')||q.same&&lastA&&lastA.end)x.end=true;
   if(o.c=='k'){this.unworked.push(...ids.map(id=>({id,why:'skipped',row:this.rows.length-1})));if(ends.length)this.steps.push({row:this.rows.length-1,before,after:null,ends,closed:!!closing});continue}
   const ch=o.c=='c',pt=ch?'both':o.t=='fpdc'?'postF':o.t=='bpdc'?'postB':(q.same?lastA&&lastA.sp:o.to=='sp')?'space':x.end?'both':part||'both';if(!ch&&!q.same)lastA={ids,sp:o.to=='sp',under:x.under,end:x.end};
   const run=ch?(this.st[this.last]&&this.st[this.last].type=='ch'&&this.st[this.last].row==this.rows.length-1?this.runs:++this.runs):0;
   for(let i=0;i<o.make;i++){const s=this.put(ch?'ch':TYPE[o.t]||TYPE[o.k]||'sc',ch?[]:ids,pt,ch?0:o.dead?{...x,dead:true}:x);if(!i&&ends.length)this.steps.push({row:s.row,before,after:s.id,ends,closed:!!closing});
    const t={id:s.id,kind:o.dead?'dead':'top',row:s.row,ch,run};if(this.dir>0)this.loop.push(t);else this.loop.unshift(t)}}}
 // leave a row: the two ends of a part row stay as steps in the edge
 end(turn){const c=this.cur;if(c&&this.open){const part=this.flat||this.ahead().some(s=>s.kind=='top');if(!this.flat&&part)c.kind='short';
   if(part&&(turn||c.turned)&&c.st.length){const L=this.loop,r=this.rows.length-1,far={id:c.st[c.st.length-1],kind:'side',row:r},i=L.findIndex(s=>s.id===c.st[0]&&s.kind!='side'),near={id:c.st[0],kind:'side',row:r};if(i>=0)L.splice(this.dir>0?i:i+1,0,near);if(this.dir>0)L.unshift(far);else L.push(far)}
   this.open=0;this.cur=null}
  if(turn){this.dir=-this.dir;this.turnedNow=1}}
 drop(){const n=[];this.loop=this.loop.filter(s=>{if(s.kind=='top'&&s.row!==this.rows.length-1){n.push(s.id);return false}return true});for(const id of n)this.unworked.push({id,why:'left',row:this.rows.length-1});return n.length}
 chain(n,{joined,both,skip=0}){this.start={kind:'chain',n,joined:!!joined,both:!!both};this.rows.push({num:0,kind:joined?'round':'row',dir:joined?1:-1,st:[],line:-1});const id=Array.from({length:n},()=>this.put('ch',[],'both').id),sl=(i,k,un)=>({id:id[i],kind:k,row:0,ch:false,un});
  if(joined){this.loop=id.map((_,i)=>sl(i,'top'));return}
  for(let i=n-skip;i<n;i++)this.st[id[i]].turning=true;
  for(let i=n-1;i>=0;i--)this.loop.push(sl(i,i>=n-skip?'tch':'top'));for(let i=0;i<n-skip;i++)this.loop.push(sl(i,both?'top':'under',true))}
 // two finished tubes joined by a chain: round one leg, along the chain, round the other leg, back along the other side of the chain
 join(A,B,c){const copy=g=>{const o=this.st.length,r=this.rows.length;for(const w of g.rows)this.rows.push({...w,st:w.st.map(i=>i+o),part:1});for(const s of g.st)this.st.push({...s,id:s.id+o,row:s.row+r,anchors:s.anchors.map(i=>i+o),prev:s.prev==null?null:s.prev+o,next:s.next==null?null:s.next+o});return g.live.map(i=>i+o)};const a=copy(A),b=copy(B);this.last=this.st.length-1;
  const top=(id,un)=>({id,kind:'top',row:this.st[id].row,ch:false,un});let C=[];if(c){this.rows.push({num:0,kind:'row',dir:1,st:[],line:-1});C=Array.from({length:c},()=>this.put('ch',[],'both').id)}
  this.start={kind:'join',n:c,of:[{first:a[0],start:A.start},{first:b[0],start:B.start}],chain:C};this.loop=[...a.map(i=>top(i)),...C.map(i=>top(i)),...b.map(i=>top(i)),...C.slice().reverse().map(i=>top(i,true))]}
}

// ---- 2. ops onto places ----
// words like "around" are resolved by walking: repeat the unit while there are places left and what follows still fits
const planner=(slots,cap)=>{let left=0;const S=[];for(const s of slots){if(s.kind=='top'){if(cap!=null&&left>=cap)break;left++}S.push(s)}
 const st={j:0,out:[],uneven:0},eligible=(s,to)=>to=='end'?s.kind=='side':s.kind=='top'&&(to=='sp'?s.ch:to=='st'?!s.ch:true),
 room=()=>{let n=0;for(let i=st.j;i<S.length;i++)if(S[i].kind=='top')n++;return n},snap=()=>[st.j,st.out.length],back=([j,n])=>{st.j=j;st.out.length=n},
 one=(z)=>{const same=!z.take&&z.c!='c';if(!z.take){st.out.push({op:z,slots:[],same});return true}const got=[];for(let q=0;q<z.take;q++){while(st.j<S.length&&!eligible(S[st.j],z.to))st.j++;if(st.j>=S.length)return false;const s=S[st.j++];got.push(s);if(z.to=='sp')while(st.j<S.length&&S[st.j].ch&&S[st.j].run==s.run)got.push(S[st.j++])}st.out.push({op:z,slots:got});return true},
 unit=i=>{if(i.g)return run(i.g);if(i.fan){let first=1;for(const f of i.fan)for(let q=0;q<(typeof f.n=='number'?f.n:1);q++){const z=P.op({...f,zero:0});if(z.c!='c'&&!first){z.take=0;z.to='same'}if(z.c!='c')first=0;if(!one(z))return false}return true}const z=P.op(i);if(i.zero)z.take=0;return one(z)},
 ends=i=>{const E=[];while(st.j<S.length&&S[st.j].kind!='top'){if(S[st.j].kind=='side')E.push(S[st.j]);st.j++}if(!E.length)return false;const n=typeof i.n=='number'?i.n:E.length,z=P.op(i);let was=-1;for(let q=0;q<n;q++){const k=Math.min(E.length-1,Math.floor(q*E.length/n)),sl=[];for(let a=was+1;a<=k;a++)sl.push(E[a]);st.out.push(sl.length?{op:z,slots:n<E.length?sl:[E[k]]}:{op:z,slots:[],same:1});was=k}return true},
 run=I=>{for(let a=0;a<I.length;a++){const i=I[a];if(/^e/.test(i.c||'')&&i.c[1]!='n'){if(!ends(i))return false;continue}
   if(typeof i.n=='number'||i.n==null){for(let q=0;q<(i.n==null?1:i.n);q++)if(!unit(i))return false;continue}
   const rest=I.slice(a+1),keep=i.n.minus||0;let went=0;for(let g=0;g<900;g++){const s=snap();if(!room()||!unit(i)||st.j===s[0]||room()<keep||rest.length&&!keep&&!(()=>{const t=snap(),k=run(rest);back(t);return k})()){back(s);break}went++}
   if(!went)return false;if(!rest.length&&room()>keep&&i.g){st.uneven=1;for(const z of i.g){if(z.g||z.fan||room()<=keep)break;for(let q=0;q<(typeof z.n=='number'?z.n:1)&&room()>keep;q++){const s=snap();if(!unit(z)||room()<keep){back(s);break}}}}}
  return true};
 return{run,st,room,one}};

// ---- 3. reading a line: turns, what is left, what "across" and "around" reach ----
const KT='(sc|hdc|dc|tr|sl)',SP='(?:corner )?(?:ch ?-? ?\\d* ?-? ?(?:sps?|spaces?|loops?)\\b|sps?\\b|spaces?\\b|corners?\\b(?: sps?\\b| spaces?\\b)?)',NX='(?:the |next |following |first |last |that |center |middle )*';
const spaces=t=>{const R=(s,f)=>{t=t.replace(new RegExp(s,'g'),f)},z=(b,f)=>b.replace(/\b(sc|hdc|dc|tr|sl)\b/g,f+'$1');
 R('\\bsk (?:the |next )*(\\d+) (?:sc|hdc|dc|tr|sts?|ch)\\b','sk $1 sts');R('\\bin (?:the )?(?:each|every) (?:sc|hdc|dc|tr|st) and (?:in )?(?:each |every |the )*'+SP,'in each st');
 // "sc in same st" straight after turning is the first stitch, the one the turning chain grows from
 t=t.replace(/^(\W*)(\d+ )?(sc|hdc|dc|tr|inc) (?:in|into) (?:the )?same (?:st|ch)\b/,'$1$2$3 in next st');
 // a starting chain that counts is the first tall stitch
 t=t.replace(/^(\W*(?:sl\b[^,;.]*[,;.]\s*)?)ch ([234])\b(\s*\(?\s*(?:this |which )?counts? as[^),;.]*?(?:\+|and|,)?\s*(ch \d)?[^),;.]*\)?)[\s,;.:]*(?:and )?/,(m,a,n,c,x,o)=>{const k={2:'hdc',3:'dc',4:/\bdc\b/.test(c)?'dc':'tr'}[n],r=t.slice(o+m.length),sp=new RegExp('^[^*]*?\\b(?:in|into) (?:the )?same '+SP).test(r)||new RegExp('^\\W*sl\\b[^,;.]*'+SP).test(a);return' '+(sp?'z':'')+k+' in next st, '+(x?x+', ':'')});
 R('\\(([^()]*)\\) (?:in|into) (?:the )?same (?:st|'+SP+')',(m,b)=>'('+z(b,'w')+')');
 R('\\(([^()]*)\\) (?:in|into) (?:the )?(?:each|every) '+NX+SP+'(?: around| across)?',(m,b)=>'(('+z(b,'z')+') in next st) around');
 R('\\(([^()]*)\\) (?:in|into) '+NX+SP,(m,b)=>'('+z(b,'z')+') in next st');
 R('\\b(sc|hdc|dc|tr|sl) (?:in|into) (?:the )?(?:each|every) '+NX+SP,'z$1 in each st');R('\\bsk '+NX+SP,'zsk 1 st');R('\\b(sc|hdc|dc|tr|sl) (?:in|into) (?:the )?same (?:st\\b|'+SP+')','w$1 1');
 R('\\b(sc|hdc|dc|tr|sl) (?:in|into) '+NX+SP,'z$1 in next st');R('\\b(sc|hdc|dc|tr|sl) (?:in|into) (?:the )?(?:each|every) (?:of the )?(?:next )?(?:sc|hdc|dc|tr)\\b','y$1 in each st');R('\\b(sc|hdc|dc|tr|sl) (?:in|into) (?:the |next |each |of )*(\\d+) (?:sc|hdc|dc|tr)\\b','y$1 in next $2 sts');R('\\b(sc|hdc|dc|tr|sl) (?:in|into) (?:the )?(?:next|first|last) (?:sc|hdc|dc|tr)\\b','y$1 in next st');return t};
const HASP=new RegExp('\\b(?:in|into|sk|skip) (?:the |next |same |each |every |first |last |corner |st and |sc and |dc and |hdc and )*'+SP);
const LEFT=/\b(?:and )?(?:leav(?:e|ing)\b.*|(?:do not|don't|without) (?:finish|complet|work)\w*.*|stop(?:ping)? (?:there|here)\b.*|sk (?:all )?(?:the )?(?:rest|remaining|other)\b.*)/;
const TIMES='(?:x ?(\\d+)|(\\d+) ?(?:x|times)|(twice)|(three times))';
// "*turn, sc 6* twice" and "back and forth over the next 8 for 4 rows" written out in full, and "half the round" as a number
const unroll=(t,n)=>{const w=(m,b,a,c,d,e)=>Array(Math.min(60,+a||+c||(d?2:3))).fill(b).join(', ');t=t.replace(new RegExp('\\*([^*]*\\bturn\\b[^*]*)\\*\\s*,? ?(?:repeat |rep )?'+TIMES,'g'),w).replace(new RegExp('[(\\[]([^()\\[\\]]*\\bturn\\b[^()\\[\\]]*)[)\\]]\\s*,? ?(?:repeat |rep )?'+TIMES,'g'),w);
 t=t.replace(/\b(?:work |crochet )?(sc|hdc|dc)?\s*(?:in rows )?back and forth (?:over|on|across|in|along) (?:the )?(?:next |first |same |last )?(\d+) (?:sts?|stitch(?:es)?|sc)?,? ?(?:for )?(\d+) (?:short )?rows?/g,(m,k,a,q)=>Array.from({length:Math.min(60,+q)},()=>(k||'sc')+' in next '+a+' sts').join(', turn, ')+(q%2?'':', turn'));
 return n?t.replace(/\b(?:over|across|in|along|on) (?:the )?(?:first |next |second |other )?half(?: of)?(?: the)?(?: round| rnd| row| sts?| stitches| circle)?\b/g,'in next '+Math.floor(n/2)+' sts'):t};
const line=(low,n,turned)=>{let t=unroll(low,n).replace(/\((?:ws|rs)\)/g,' ').replace(/\b(?:do not|don't|without|never|not) turn(?:ing)?\b/g,' noturn ').replace(/\bturning (ch|point)\b/g,'tch').replace(/\b(?:previous|prev|last) turn\b/g,'prevturn').replace(/\bturn (?:the |your )?(?:work|piece)? ?(?:inside out|right side out)\b/g,' ')
  .replace(/\b(?:rotate|turn)\b[^.;:]*\b(?:other|opposite) side\b/g,' other side').replace(/\([^()]*\bsk(?:ip)?\b[^()]*\bsl\b[^()]*\)/g,' ').replace(/\bsk (?:the |first |last |over |past )*(?:sl\b(?: st)?|(?:st )?(?:at|on) (?:the )?base of)[^,.;]*/g,' ');
 const F={sl:/\bsk\b[^.;]*\bsl\b/.test(low),short:/\bshort[- ]?(?:rows?|rnds?|rounds?)\b/.test(t),left:0,all:0,near:0,closing:0,move:0,noturn:/noturn/.test(t),hasEnd:0,leftN:null};
 t=t.replace(/\(?\s*\bshort[- ]?(?:rows?|rnds?|rounds?)\b\s*#?\d*\s*\)?\s*[:.\-]?/g,' ');
 F.turns=(t.match(/\bturn(?:ed)?\b/g)||[]).length;const raw=t.split(/\bturn(?:ed)?\b(?: (?:your|the) work)?/),segs=[];
 raw.forEach((s,k)=>{const g={all:0,near:0,past:0,left:0,leftN:null,dead:0,text:'',extra:null};
  if(k<raw.length-1)s=s.replace(/[\s,;.]*\b(?:ch [1-4]|[1-4] ch)\b(?! ?sp)[\s,;.]*(?:and )?(?:then )?\s*$/,' ');s=s.replace(/^[\s,;.]*(?:and )?(?:do not ch\b|(?:ch [1-4]|[1-4] ch)\b(?! ?sp)(?!\s*\(?\s*counts)(?:\s*\([^)]*\))?)[\s,;.]*(?:and )?(?=.)/,' ');
  if(k||turned)s=s.replace(/^\W*sl (?:in|into) (?:the )?first st\b/,' sl in next st'); // the easing slip stitch at the start of a row back
  // clause by clause, brackets kept whole
  const cl=[];let d=0,b='';for(const c of s){if('([{'.includes(c))d++;if(')]}'.includes(c))d--;if(d<=0&&/[.;,]/.test(c)){cl.push(b);b=''}else b+=c}cl.push(b);
  const keep=[];for(let c of cl){
   const incl=/\b(?:incl\w*|continu\w*|over|into|onto|on|along|across|through|past)\b[^.]*\b(?:un-?worked|left|untouched|remaining|skipped)\b/.test(c)&&!/\bleav/.test(c);
   if(incl){g.all=1;c=c.replace(/\b(?:incl\w*|continu\w*)\b[^.]*\b(?:un-?worked|untouched|remaining|skipped|left)\b(?: st\w*)?(?: from [^.]*)?/,' ').replace(/\bfrom (?:the )?(?:previous|last|\d+|two|three|four) \w+(?: back| ago)?/,' ')}
   else{const m=c.match(LEFT);if(m){g.left=1;const n=m[0].match(/\b(\d+|one|two|three|four|five|six|seven|eight)\b/);if(n)g.leftN=+n[1]||['one','two','three','four','five','six','seven','eight'].indexOf(n[1])+1;c=c.slice(0,m.index)}else if(/^\W*(?:the )?(?:other|remaining|rest|last)\b[^.]*\b(?:un-?worked|alone|untouched)\b/.test(c)){g.left=1;const n=c.match(/\d+/);if(n)g.leftN=+n[0];continue}}
   if(/\bmark(?:er)?\b/.test(c)&&!/\bto \d+ st\w* (?:before|past|from)/.test(c))c=c.replace(/\b(?:and )?(?:place|move|put|add|pm|use|mark)\b.*$/,' ').replace(/.*\bmarker\b$/,' ');
   const mv=c.match(/\bto (?:move|shift|bring|get|reach)\b.*|\b(?:move|shift)\b.*/);if(mv){g.move=1;c=c.slice(0,mv.index)}
   if(/\b(?:row ends?|ends? of (?:the |each |every )*(?:short )?(?:rows?|rnds?|rounds?)|side edges?|(?:along|down|up|into|in|across|on) (?:the |one |other |each |a )*(?:sides?|edges?)\b|sides? of (?:the |each )*(?:short )?(?:rows?|rnds?|heel|flap))/.test(c)&&!/\bch\b/.test(c)){const m=c.match(/\b(\d+)? ?(sc|hdc|dc)\b(?:[^\d]*?\b(\d+)\b)?/),every=/\beach\b|\bevery\b|\bevenly\b/.test(c);if(m&&(m[1]||m[3]||every)){g.hasEnd=1;keep.push(` ${m[1]||m[3]?`e${m[2]} ${m[1]||m[3]}`:`e${m[2]} around`} `)}else g.closing=1;continue}
   {const m=c.match(/\b(\d+)? ?(sc|hdc|dc|sl)\b(?: st)? (?:in|into) (?:the |each )?(?:gaps?|holes?|steps?)\b/);if(m){g.hasEnd=1;keep.push(` e${m[2]} ${m[1]||1} `);continue}}
   if(/\b(?:gaps?|holes?|steps?)\b/.test(c)&&!/\b(?:sc|hdc|dc|tr|inc|dec|sl)\b/.test(c)){if(/clos|catch|avoid|hole|gap/.test(c))g.closing=1;continue}
   keep.push(c)}
  let x=keep.join(', ');
  if(/\b(?:around|all (?:the )?(?:way|st)|whole (?:round|rnd)|in the round)\b/.test(x))g.all=1;if(/\bback\b(?! (?:loop|post))|\bthose\b|\bsame \d|\bthese\b|\bjust (?:worked|made)\b|\bagain\b/.test(x))g.near=1;
  x=x.replace(/\bback (?:along|across|over|on|down)\b/g,'over').replace(/\bback\b(?! (?:loop|post))/g,' ').replace(/\b(?:again|just (?:worked|made)|once more|those|these|loosely|only|now|then)\b/g,' ').replace(/\bthe (?=\d+ (?:st|sc))/g,' ').replace(/\bsame (?=\d|sts\b|stitches\b)/g,' ').replace(/\b(?:along|on|across) (?=(?:the )?(?:last |next |first )*\d)/g,'over ')
   .replace(/\b(?:of|from|on) (?:the )?(?:last |previous )?(?:short )?(?:round|rnd|row|r)\b ?\d*/g,' ').replace(/\b(in|into) (?:the )?(?:round|rnd|row|r) ?\d+\b/g,' ').replace(/\b(?:un-?worked|open|free|untouched|skipped|more)\b/g,' ').replace(/\b(\d+) (?=(?:sc|hdc|dc|tr) (?:over|in) (?:the )?(?:last|next) \1\b)/g,' ')
   .replace(/\b(?:crochet|work|stitch)\b(?= (?:to|across|back|until|over)\b)/g,'sc').replace(/\b(?:until|to|til|till) (?:there (?:are|is) |you have )?(?:only )?(\d+) (?:sts?|stitch(?:es)?) (?:remain\w*|left|are left|is left)(?: and)?\b/g,'to last $1 st').replace(/\b(?:until|to|within|stopping|ending|stop)(?: within)? (\d+) (?:sts?|stitch(?:es)?) (?:before|from|short of|shy of) [^,.;]*/g,'to last $1 st').replace(/\b(?:in |into )?(?:each st in )?all (?:sts? )?but (?:the )?last (\d+)?/g,(m,n)=>'to last '+(n||1))
   .replace(/\b(?:to|until) (\d+) (?:sts?|stitch(?:es)?) (?:past|beyond|after) [^,.;]*/g,(m,n)=>{g.past=+n;g.near=1;return'around'}).replace(/\b(?:to|until|up to) (?:the )?(?:gap|step|prevturn|beginning|start|marker)[^,.;]*/g,()=>{g.near=1;return'around'}).replace(/\bto last (\d+) sts?\W*,? ?(?=over|stopping)/g,'to last $1 st ');
  g.other=/\b(?:other|opposite|both) sides?\b/.test(x);g.sp=HASP.test(x);x=spaces(x.replace(/\s+/g,' '));g.text=x;
  if(k<raw.length-1&&/\bsl\b(?: (?:in|into) (?:the )?(?:next|following|first)(?: \w+)?)?\W*(?:and)?\W*$/.test(x)&&/\b(?:sc|hdc|dc|tr|inc|dec)\b/.test(x.replace(/\bsl\b.*$/,'')))g.dead=1;
  const U=[];g.I=P.parse(P.strip(P.targets(x)),U);g.turn=k<raw.length-1;segs.push(g)});
 // empty pieces of text around a turn just mean "turn first" or "and turn"
 F.lead=segs.length>1&&!segs[0].I.length;F.segs=segs.filter(s=>s.I.length);F.trail=segs.length>1&&!segs[segs.length-1].I.length&&F.segs.length>0;
 for(const s of segs){if(!s.I.length&&F.segs.length){const h=F.segs[F.segs.length-1];if(s.left){h.left=1;if(s.leftN!=null)h.leftN=s.leftN}if(s.closing)h.closing=1;if(s.move)h.move=1;if(s.all&&!h.near)h.all=1}}
 F.segs.forEach((s,i)=>s.turn=i<F.segs.length-1||F.trail);return F};

// ---- 4. one piece ----
const follower=(p,pcs)=>{const all=[...p.pre,...p.R.map(r=>r.text+' '+r.after.join(' '))].join(' ').toLowerCase(),turns=p.R.filter(r=>/\bturn\b/i.test(r.text)&&!/do not turn|don't turn/i.test(r.text)).length,first=(p.pre.join(' ')+' '+p.R[0].text).toLowerCase();
 const both=/\b(?:other|opposite|both) sides?\b/.test(first),ringish=/\b(?:magic|adjustable|sliding)\b|\bmr\b|\bmc\b|\bin(?:to)? (?:a |the )?ring\b/.test(first),joins=/\b(?:join|sl st|slip stitch|sl)\b[^.]*\b(?:ring|circle|first|1st|join|round)/.test(first)||/\bto join\b/.test(first);
 // flat only when the piece itself goes back and forth. A turn inside a tube is a short row or a turned round
 const flat=!both&&!joins&&(ringish?p.rows&&turns>=Math.max(1,(p.R.length-1)*.6):!!(p.rows||turns&&/\bch(?:ain)? ?\d/.test(first)&&turns>=p.R.length*.5)&&!/\bjoin (?:to|with|in) [^.]*round\b/.test(all))&&!p.R.some(r=>/\b(?:short|unworked)\b/i.test(r.text)&&/\baround\b/i.test(all)&&!/\brows? 1\b/i.test(all)&&ringish);
 const H=new Hook(flat),issues=[],lines=[];let auto=0,prevLeft=0;const say=(r,level,text)=>{issues.push({line:p.R.indexOf(r),num:r.num,level,text});return text};
 const partOf=r=>r.blo?'back':r.flo?'front':'both',begin=(lead)=>{const already=H.turnedNow;if(!already&&(lead||flat&&H.rows.length&&auto))H.end(true);auto=0},finish=(r,trail,noturn)=>{if(trail)H.end(true);else H.end(false);auto=flat&&!noturn&&!trail?1:0};
 const rec=(r,i,x)=>lines[i]={num:r.num,text:r.text,stated:x.stated||0,made:x.made,live:H.tops.length,kind:H.rows.length?H.rows[H.rows.length-1].kind:'round',rows:x.rows,ok:!x.why,why:x.why||''};
 const W={flat,H,say,issues,lines,
  // returns null when the ordinary reader should handle the line
  line(r,i,low,st,raw){const t0=P.uncount(low).replace(/[\[(]\s*\d+\s*\+\s*\d+\s*[\])]\s*$/,' '),F=line(t0,H.reach().all,H.turnedNow&&!flat),plus=raw.match(/[\[(]\s*(\d+)\s*\+\s*(\d+)\s*[\])]\s*$/);if(plus)st=+plus[1];
   const re=H.reach(),stepped=re.near!=re.all,chs=H.loop.some(s=>s.ch&&s.kind=='top'),W2=F.segs.some(s=>s.left||s.past||s.hasEnd||s.move);
   const mine=(!flat&&F.turns>0||F.segs.length>1||F.short||W2||F.sl||stepped||HASP.test(t0)&&chs||F.segs.some(s=>s.sp)&&chs);if(!i||!mine||!F.segs.length)return null;
   begin(F.lead);const ops=[],why=[],row0=H.rows.length,seg=[];let shortUsed=0;
   F.segs.forEach((g,k)=>{if(k&&!H.turnedNow)H.end(true);const{near,all}=(()=>{const a=H.ahead();let n=0,q=0,gap=0;for(const s of a){if(s.kind=='side'&&q)gap=1;if(s.kind=='top'){q++;if(!gap)n++}}return{near:n,all:q}})();
    let I=g.I;const one=I.length==1&&!I[0].g&&I[0].n===1&&I[0].c!='ch'&&!/\b(?:1|next|first|last|same)\b/.test(g.text)&&!/^[we]/.test(I[0].c);if(one)I=[{...I[0],n:{all:1,minus:0}}];
    {const a=I.findIndex(x=>x.n&&typeof x.n!='number'&&!x.g),b=I.findIndex((x,q)=>q!=a&&!x.g&&a>=0&&x.c==I[a].c&&typeof x.n=='number'&&x.n>=near);if(I.length==2&&b>=0&&!g.move)I=[I[b]]}
    const last=k==F.segs.length-1,want=last?st:0,open=JSON.stringify(I).includes('"all"'),ahead=H.ahead(),trail=g.dead?1:0;
    const go=cap=>{const q=planner(ahead,cap);const ok=q.run(I);return{q,ok,cap,ops:q.st.out,made:made(q.st.out.map(o=>o.op)),left:rem(q),uneven:q.st.uneven}},rem=q=>ahead.slice(q.st.j).filter(s=>s.kind=='top').length;
    let caps=g.past?[Math.min(all,near+g.past)]:g.all&&!g.near?[all]:g.near?[near,all]:F.short||g.left||g.turn&&!flat?[near,all]:flat?[all,near]:H.turnedNow&&!/\bround\b/.test(g.text)?[near,all]:[all,near];if(!open&&!g.past)caps=[all];
    let R=caps.map(go),c=R.find(x=>x.ok&&(!want||x.made-trail==want||x.made==want))||R.find(x=>x.ok)||null;
    // "sc in the next stitch, increase" with no number of repeats: repeat it if that lands on the written total
    if(want&&c&&!open&&c.made-trail!=want&&want%c.made==0){const n=want/c.made,q=planner(ahead,all);if(q.run([{g:I,n}]))c={q,ok:true,cap:all,ops:q.st.out,made:want,left:rem(q)}}
    if(!c){ // not enough places: work what there is, then say so
     const need=(()=>{const q=planner(Array.from({length:900},()=>({kind:'top',ch:chs})));q.run(I);return used(q.st.out.map(o=>o.op))})();
     if(g.move&&!open){c=go(all);c.over=1}else{const q=planner(ahead,all);q.run(I);c={q,ops:q.st.out,made:made(q.st.out.map(o=>o.op)),left:rem(q),bad:1};why.push(g.sp?`This line asks for more chain spaces than there are.`:open?`I couldn’t fit this line onto the ${pl(all)} waiting here.`:need>all?`This needs ${need-all} more ${need-all==1?'stitch':'stitches'} than the ${all} waiting here.`:'I couldn’t find a place for every stitch in this line.')}}
    if(g.move){ // "sc around, then 7 sc to move the start": the extra ones begin the next round
     const q=planner(ahead,all),J=I.slice();if(q.run(J))c={q,ok:true,ops:q.st.out,made:made(q.st.out.map(o=>o.op)),left:rem(q)};else{const fit=J.filter((x,a)=>a<J.length-1),q1=planner(ahead,all);if(fit.length&&q1.run(fit)){why.length=0;c={q:q1,ok:true,ops:q1.st.out,made:made(q1.st.out.map(o=>o.op)),left:rem(q1),extra:J.slice(-1)}}}}
    if(g.dead&&c.ops.length&&c.ops[c.ops.length-1].op.c=='l')c.ops[c.ops.length-1].op.dead=1;
    const sidesPassed=ahead.filter(s=>s.kind=='side').length;
    const wasTurned=H.turnedNow;H.row(r.num,i);const kindNear=c.left>0&&c.left==all-near;H.lay(c.ops,partOf(r),g.closing);ops.push(...c.ops.map(o=>o.op));
    // extra stitches in the ends of the short rows, only if the line talks about them
    let m=c.made-(g.dead?1:0);if(want&&want>m&&g.closing&&want-m<=sidesPassed){const x=insertEnds(H,want-m);ops.push(...x);m=want}
    if(c.extra){const n=c.made;H.row(r.num,i);const q=planner(H.ahead());if(q.run(c.extra)){H.lay(q.st.out,partOf(r));ops.push(...q.st.out.map(o=>o.op))}else H.rows.pop();m=n}
    const ch=c.ops.filter(o=>o.op.c=='c').length,sl=c.ops.filter(o=>o.op.k=='sl'&&o.op.c=='l'&&!o.op.dead).length;seg.push({made:m,dead:trail,ch,sl,cover:all-c.left,all,near,left:c.left});if(c.left>0)shortUsed=1;
    if(c.uneven&&last&&!st)say(r,'note','The repeat doesn’t come out even, so the last one is cut short.');
    // stitches left over with no reason given
    if(c.left>0&&!g.turn&&!g.left&&!kindNear&&!c.bad&&!F.short&&!flat){const t=`This leaves ${c.left} of the ${pl(all)} unworked.`;if(F.noturn&&wasTurned&&(!want||m==want))say(r,'note',t+' I’ll keep them open for the next round.');else why.push(t+' If that’s on purpose, add “turn” or “leave the rest unworked”.')}
    if(g.left&&g.leftN!=null&&!c.bad&&g.leftN!=c.left&&g.leftN!=near-(all-c.left))why.push(`The line says to leave ${g.leftN}, but ${c.left} ${c.left==1?'is':'are'} left.`);
    if(g.turn)H.end(true)});
   const s=seg[seg.length-1],tot=seg.reduce((a,x)=>a+x.made,0),deadN=seg.reduce((a,x)=>a+x.dead,0),liveN=H.tops.length;
   if(st&&!why.length){const okay=[s.made,s.made+s.dead,s.made-s.ch,s.made-s.sl,...(seg.length>1?[tot,tot+deadN,liveN]:[]),...(s.left||deadN?[liveN]:[])];if(!okay.includes(st))why.push(stepped&&s.cover==s.all?`${pl(s.all)} are waiting here: ${s.near} up to the step and ${s.all-s.near} past it. Working all of them gives ${s.made}, but the line says ${st}.`:`I count ${pl(s.made)} here, but the line says ${st}.`)}
   if(!F.segs[F.segs.length-1].turn)H.end(false);auto=flat&&!F.noturn&&!H.turnedNow?1:0;const n=ops.reduce((a,o)=>a+(o.dead?0:o.make),0);if(why.length)say(r,'error',why.join(' '));rec(r,i,{stated:st,made:n,why:why.join(' '),rows:[row0,H.rows.length]});r.stated=st;r.short=lines[i].kind=='short'?1:0;return{ops,n,live:liveN,why:why.join(' ')}},
  // legs and body numbered as one piece: the leg so far is used twice. Returns how many places there are now
  before(r,i){const t=P.words(r.text);
   // "Chain 57." on its own line, then "starting in the 2nd chain from the hook"
   {const m=i&&flat&&H.rows.length==1&&H.start.kind=='chain'&&t.match(/\b(2nd|second|3rd|third|4th|fourth) ch/);if(m){const k={2:1,s:1,3:2,t:2,4:3,f:3}[m[1][0]];H.loop.slice(0,k).forEach(q=>{q.kind='tch';H.st[q.id].turning=true});return H.tops.length}}
   if(!i||H.start.kind=='join'||!/\b(?:first|second|other|1st|2nd|both|each) legs?\b|\bjoin (?:the )?(?:two )?legs\b/.test(t))return 0;const g=W.graph(),m=t.match(/\bch (\d+)/),N=new Hook(false);N.join(g,g,m?+m[1]:0);Object.assign(H,N,{cur:null,open:0});return H.tops.length},
  // a line the ordinary reader has already turned into stitches
  done(r,i,o,why){const low=P.words(P.uncount(r.text)),F=line(low);let w='',ops;
   {const m=!i&&low.match(/\bch ([234])\b\s*\(?\s*counts? as/),k=m&&{2:'hdc',3:'dc',4:'tr'}[m[1]],f=o.find(z=>z.c!='c');if(m&&!why&&(!r.stated||r.stated==made(o)+1)&&f){o=ops=[{c:{hdc:'h',dc:'t',tr:'T'}[k],k,take:1,make:1},...o]}}const row0=H.rows.length,isCh=o.length&&o.every(z=>z.c=='c');
   if(!H.rows.length){const S=p.start||{};const u=used(o);
    if(p.onLegs){const j=legs(p,pcs,H,r,u);if(j)w=j}
    else if(S.ch&&!(u<=1&&made(o)>2&&!isCh)&&!ringish){let loop=S.loop||joins&&!both,round=both;if(!flat&&!loop&&!both&&!isCh){if(u<=S.ch)loop=true;else round=true}let sk=0;if(!loop&&!isCh&&!round&&S.ch>=u&&S.ch-u<=4)sk=S.ch-u;else if(!loop&&!isCh){const m=r.text.match(/\b(2nd|second|3rd|third|4th|fourth)\s+(?:ch|st|loop)/i);sk=m?{2:1,s:1,3:2,t:2,4:3,f:3}[m[1][0].toLowerCase()]:Math.max(0,Math.min(3,round?S.ch-Math.ceil(u/2):S.ch-u))}
     H.chain(S.ch,{joined:loop,both:round,skip:sk});if(round){const m=S.ch-sk,un=H.loop.filter(s=>s.un);if(u<2*m)un[0].kind='tch';if(u<2*m-1)un[m-1].kind='tch'}
     if(isCh){rec(r,i,{stated:r.stated,made:made(o),rows:[0,1],why});H.cur=null;return{live:H.tops.length}}}
    else H.start={kind:u&&!S.ring&&flat?'none':'ring',n:0}}
   else begin(F.lead);
   H.row(r.num,i);const free=H.start.kind=='ring'&&H.rows.length==1||H.start.kind=='none'&&H.rows.length==1;
   if(free){for(let k=0;k<o.length;k++)H.lay([{op:o[k],slots:[]}],partOf(r));H.start.n=made(o);if(flat)H.loop.unshift({id:null,kind:'under',row:-1})}
   else{const q=planner(H.ahead()),plan=[];let over=0;for(const z of o){const n=q.st.out.length,j=q.st.j;if(!q.one(z)){q.st.out.length=n;q.st.j=j;const y={...z,take:1};if(z.take>1&&q.one(y))continue;q.st.out.length=n;over+=z.take;q.st.out.push({op:{...z,take:0},slots:[],same:1})}}H.lay(q.st.out,partOf(r));
    const left=q.room();if(left&&(!flat||why)){H.drop();if(!why&&i==0&&!w&&!flat)w=`This leaves ${left} of the starting chains unworked.`}
    if(left&&flat&&!why){const said=F.segs.some(s=>s.left)||F.short;if(!said){if(r.stated&&r.stated==made(o))say(r,'note',`${pl(left)} left unworked at the end of this row. I’ll keep them open, as for a short row.`);else w=`This leaves ${left} of the ${pl(left+used(o))} unworked.`}}
    if(over&&!why&&!w)w=`This needs ${over} more than the ${pl(used(o)-over)} waiting here.`}
   if(why)say(r,/spaced the changes evenly/.test(why)?'note':'error',why);if(w)say(r,'error',w);
   finish(r,F.turns>0&&(F.trail||F.segs.length&&F.segs[F.segs.length-1].turn),F.noturn||/fasten off|\bf\.?o\b/.test(low));rec(r,i,{stated:r.stated,made:made(o),why:why||w,rows:[row0,H.rows.length]});return{live:H.tops.length,why:w,ops}},
  graph(){H.end(false);const live=H.tops.map(s=>s.id),n=live.length,txt=[...p.tail,...p.R.flatMap(r=>r.after)].join(' ').toLowerCase();
   // later notes such as "work into the ends of the short rows as you pass them" close the steps
   p.R.forEach((r,i)=>{if(/\b(?:ends? of (?:the )?short r|close (?:the |any )?(?:gap|hole)|no holes)/i.test(r.after.join(' ')+' '+r.text)&&lines[i])for(const s of H.steps)if(s.row>=lines[i].rows[0]&&(s.row<lines[i].rows[1]||s.row==lines[i].rows[1]&&s.before==null))s.closed=true});
   p.R.forEach((r,i)=>{const L=lines[i];if(!flat&&L&&/\b(?:join|sl(?:ip)?[. ]*st(?:itch)?|ss)\b[^.;]*\b(?:first|1st|top|beg\w*|join|ch\w*)\b|\bjoin(?:ed)?\b(?! as| in the|ing)/i.test(r.text)&&!/\b(?:do not|don't|without|no) join/i.test(r.text)){const w=H.rows[L.rows[1]-1];if(w&&w.kind=='round')w.joined=true}});
   return{closed:!flat,shut:!flat&&n>0&&n<=8&&!/leave (?:the )?(?:top|end) open|do not close/.test(txt),start:H.start,rows:H.rows,st:H.st,live,flat,unworked:H.unworked,steps:H.steps}}};
 p.W=W;return W};
const insertEnds=(H,k)=>{const S=H.steps.filter(s=>s.row==H.rows.length-1&&s.after!=null).slice(0,k),o=[];let left=k;for(const s of S){if(!left)break;const n=Math.ceil(left/(S.length-S.indexOf(s)));for(let q=0;q<n;q++){const a=H.st[s.after],id=H.st.length,e={id,row:a.row,type:'sc',anchors:[s.ends[Math.min(q,s.ends.length-1)]],part:'both',prev:a.prev,next:a.id,end:true};if(a.prev!=null)H.st[a.prev].next=id;a.prev=id;H.st.push(e);const R=H.rows[a.row].st;R.splice(R.indexOf(a.id),0,id);const i=H.loop.findIndex(z=>z.id==a.id);H.loop.splice(H.dir>0?i:i+1,0,{id,kind:'top',row:a.row});left--;o.push({c:'s',k:'sc',take:0,make:1})}s.closed=true}return o};
// legs into a body: needs both legs made first, and a count that fits "leg, chain, leg, other side of the chain"
const legs=(p,pcs,H,r,u)=>{const L=pcs.filter(q=>q!=p&&q.role=='leg'&&q.W);if(!L.length)return'';const A=L[0].W.graph(),B=(L[1]||L[0]).W.graph(),n=A.live.length+B.live.length,m=((p.pre.join(' ')+' '+r.text).match(/\bch(?:ain)? ?(\d+)/i)||[])[1],c=m?+m:Math.max(0,(u-n)/2);if(!m&&c>0&&c%1==0)p.W.say(r,'note',`The line uses ${u} places and the two legs have ${n}, so I put a chain of ${c} between them.`);
 if(c%1||u!=n+2*c){H.join(A,B,Math.max(0,Math.floor(c)));return`Around both legs${c>=1?' and the chain between them':''} there are ${n+2*Math.floor(c)} places, but this line uses ${u}.`}H.join(A,B,c);return''};

// ---- 5. in ----
const fromText=(text,uk)=>{const D=P.read(text,uk,follower);return{title:D.title,warn:D.warn,uk:D.uk,flags:D.flags,read:D,pieces:D.pieces.map(p=>{const g=p.W.graph();return{name:p.t,count:p.count,role:p.role,graph:g,lines:p.W.lines.filter(Boolean),issues:p.W.issues,piece:p}})}};
const fromPiece=(p,raw)=>{const t=raw||`${p.name||p.t||'Piece 1'}\n`+p.R.map(r=>(r.sub?'':(p.rows&&!/short/i.test(r.text)?'Row ':'Round ')+r.num+': ')+r.text+(r.after&&r.after.length?'\n'+r.after.join('\n'):'')).join('\n'),R=fromText(t);return R.pieces.find(q=>q.name==p.t)||R.pieces[0]};

// ---- 6. the checker: knows nothing about how the graph was made ----
// Sew the fabric together as a surface. Each stitch is a four-sided patch: bottom on its anchor's top, sides on its neighbours in the row.
// Corners and edges that meet are merged, then vertices - edges + faces and the number of open rims must agree with a sphere with holes.
// A wrong anchor, a missed turn or a stitch used twice makes an edge with three patches on it, or a rim that doesn't exist.
const check=(g,opt={})=>{const err=[],S=g.st,N=S.length,row=g.rows,bad=t=>{if(err.length<40)err.push(t)};
 // the yarn is one strand, and nothing is worked into a stitch that doesn't exist yet
 {const heads=S.filter(s=>s.prev==null),seen=new Set(),want=g.start.kind=='join'?2:1;for(const h of heads){let i=h.id,k=0;while(i!=null&&k++<=N){if(seen.has(i)){bad(`The yarn passes stitch ${i} twice.`);break}seen.add(i);const n=S[i].next;if(n!=null&&(!S[n]||S[n].prev!==i))bad(`The yarn breaks after stitch ${i}.`);i=n}}
  if(N&&heads.length!=want)bad(`There are ${heads.length} yarn starts, not ${want}.`);if(seen.size!=N)bad(`${N-seen.size} stitches aren't on the yarn.`);
  S.forEach((s,i)=>{if(s.id!==i)bad(`Stitch ${i} has id ${s.id}.`);if(!row[s.row]||!row[s.row].st.includes(i))bad(`Stitch ${i} isn't in its row.`);for(const a of s.anchors)if(!S[a]||a>=i&&!s.end)bad(`Stitch ${i} is worked into ${a}, which isn't there yet.`)})}
 if(err.length)return{ok:false,errors:err};
 const vp=[],find=v=>{while(vp[v]!==v)v=vp[v]=vp[vp[v]];return v},nv=()=>vp.push(vp.length)-1,join=(a,b)=>{a=find(a);b=find(b);if(a!=b)vp[a]=b};
 const ed=[],edge=(a,b,x)=>ed.push({a,b,n:0,...x})-1;let F=0;const holes=[],gaps=[];
 // corners: start and end of the top, in the direction the row was worked
 const C=S.map(()=>({ts:nv(),te:nv()})),T=S.map((s,i)=>edge(C[i].ts,C[i].te,{top:i,row:s.row})),X=S.map(()=>({}));
 const ch=s=>s.type=='ch';S.forEach((s,i)=>{const c=C[i];if(s.turning){ed[T[i]].dead=1;return}if(ch(s)){X[i].un=edge(c.ts,c.te,{un:i,row:s.row});ed[T[i]].n++;ed[X[i].un].n++;F++;return}c.bs=nv();c.be=nv();X[i].l=edge(c.bs,c.ts,{side:i,row:s.row});X[i].r=edge(c.be,c.te,{side:i,row:s.row});ed[X[i].l].n++;ed[X[i].r].n++;ed[T[i]].n++;F++});
 const same=(a,b)=>find(a)==find(b);
 // shortest walk along the open rim, not counting the row being worked
 const walk=(from,to,cur,skip)=>{const adj=new Map(),add=(v,e)=>{v=find(v);adj.has(v)?adj.get(v).push(e):adj.set(v,[e])};ed.forEach((e,i)=>{if(e.n==1&&!e.hole&&!e.dead&&(e.row!==cur)){add(e.a,i);add(e.b,i)}});const q=[find(from)],came=new Map([[q[0],null]]);while(q.length){const v=q.shift();if(v==find(to)){const p=[];let w=v;while(came.get(w)){const[e,u]=came.get(w);p.push(e);w=u}return p.reverse()}for(const e of adj.get(v)||[]){const w=find(ed[e].a)==v?find(ed[e].b):find(ed[e].a);if(!came.has(w)){came.set(w,[e,v]);q.push(w)}}}return null};
 // where an anchor starts and ends for someone travelling the way of row r
 const place=(a,s,r,at)=>{if(s.end){const pick=[[X[a].r,C[a].te,C[a].be],[X[a].l,C[a].bs,C[a].ts]],rel=row[S[a].row].dir*r.dir,o=pick.filter(p=>p[0]!=null&&ed[p[0]].n==1).map(([e,x,y])=>rel>0?{e,s:x,t:y}:{e,s:y,t:x});return o.find(p=>at!=null&&same(p.s,at))||o[0]}
  const rel=row[S[a].row].dir*r.dir*(s.under?-1:1),e=s.under?X[a].un:T[a];return e==null?null:rel>0?{e,s:C[a].ts,t:C[a].te}:{e,s:C[a].te,t:C[a].ts}};
 const gap=(from,to,cur,after,before,extra)=>{const p=walk(from,to,cur);if(!p){bad(`From stitch ${after} to stitch ${before} the hook would have to leave the edge.`);return null}for(const e of p)ed[e].n++;for(const e of extra)ed[e].n++;F++;gaps.push({after,before,tops:p.filter(e=>ed[e].top!=null).map(e=>ed[e].top),sides:p.filter(e=>ed[e].side!=null).map(e=>ed[e].side),row:cur});return p};
 const meet=(a,cs,b,cur)=>{ // two neighbours in a row, with any chains between them
  let v=C[a].te;for(const c of cs){join(v,C[c].ts);v=C[c].te}join(v,C[b].ts);const flush=same(C[a].be,C[b].bs);
  if(!cs.length){if(flush){const r=X[a].r,l=X[b].l;ed[r].n++;ed[l].dead=1;X[b].l=r;join(ed[r].b,ed[l].b)}else gap(C[a].be,C[b].bs,cur,a,b,[X[a].r,X[b].l]);return}
  const p=flush?[]:walk(C[a].be,C[b].bs,cur);if(!p){bad(`The chain after stitch ${a} doesn't come back to the edge.`);return}for(const e of[...p,X[a].r,X[b].l,...cs.map(c=>X[c].un)])ed[e].hole=1;holes.push({after:a,before:b,chains:cs.length,over:p.filter(e=>ed[e].top!=null).map(e=>ed[e].top),row:cur})};
 row.forEach((r,ri)=>{const st=r.st.filter(i=>!S[i].turning),work=st.filter(i=>!ch(S[i]));if(!st.length)return;
  if(!work.length){for(let k=1;k<st.length;k++)join(C[st[k-1]].te,C[st[k]].ts);if(g.start.kind=='chain'&&ri==0&&g.start.joined)join(C[st[st.length-1]].te,C[st[0]].ts);
   if(g.start.kind=='join'&&g.start.chain[0]===st[0]){const c0=i=>row[S[i].row].dir>0?C[i].ts:C[i].te;join(C[st[0]].ts,c0(g.start.of[0].first));join(C[st[st.length-1]].te,c0(g.start.of[1].first))}return}
  if(g.start.kind=='join'&&!g.start.n&&!r.part&&!row.slice(0,ri).some(q=>!q.part)){const c0=i=>row[S[i].row].dir>0?C[i].ts:C[i].te;join(c0(g.start.of[0].first),c0(g.start.of[1].first))}
  // a ring to start in: one many-sided patch in the middle
  const base=work.filter(i=>!S[i].anchors.length);
  if(base.length){if(S[st[0]].prev!=null||base.length!=work.length){bad(`Row ${r.num}: ${base.length} stitches aren't worked into anything.`);return}F++;work.forEach((i,k)=>{const e=edge(C[i].bs,C[i].be,{row:-1});ed[e].n=2;if(k)join(C[work[k-1]].be,C[i].bs)});const a=work[0],z=work[work.length-1];if(g.flat){const e=edge(C[z].be,C[a].bs,{row:-1,un:-1});ed[e].n=1}else join(C[z].be,C[a].bs)}
  else{ // stitches that share a place are one increase; the same place again later is a mistake
   const G=[];for(const i of work){const s=S[i],k=s.anchors.join()+(s.under?'u':'')+(s.end?'e':''),l=G[G.length-1];if(l&&l.k==k)l.m.push(i);else G.push({k,m:[i]})}let at=null;
   for(const q of G){const s0=S[q.m[0]],pl=[];for(const a of s0.anchors){const p=place(a,s0,r,at);if(!p||ed[p.e].n!=1||ed[p.e].hole){bad(`Row ${r.num}: stitch ${s0.id} is worked into ${a}, which ${p?'has been worked already':'has no place there'}.`);return}pl.push(p);at=p.t}
    if(q.m.length==1&&pl.length==1){join(C[s0.id].bs,pl[0].s);join(C[s0.id].be,pl[0].t);ed[pl[0].e].n++;continue}
    for(let k=1;k<pl.length;k++)if(!same(pl[k-1].t,pl[k].s)){const p=walk(pl[k-1].t,pl[k].s,ri);if(!p){bad(`Row ${r.num}: stitch ${s0.id} joins places that aren't side by side.`);return}for(const e of p)ed[e].n++;gaps.push({after:s0.id,before:s0.id,tops:p.filter(e=>ed[e].top!=null).map(e=>ed[e].top),sides:p.filter(e=>ed[e].side!=null).map(e=>ed[e].side),row:ri})}
    F++;for(const p of pl)ed[p.e].n++;q.m.forEach((i,k)=>{const e=edge(C[i].bs,C[i].be,{row:-1});ed[e].n=2;if(k)join(C[q.m[k-1]].be,C[i].bs)});join(C[q.m[0]].bs,pl[0].s);join(C[q.m[q.m.length-1]].be,pl[pl.length-1].t)}}
  let a=null,cs=[],lead=[];for(const i of st){if(ch(S[i])){(a==null?lead:cs).push(i);continue}if(a!=null)meet(a,cs,i,ri);a=i;cs=[]}
  const tail=cs,f=work[0];if(r.kind=='round')meet(a,[...tail,...lead],f,ri);else{let v=C[a].te;for(const c of tail){join(v,C[c].ts);v=C[c].te}lead.forEach((c,k)=>{if(k)join(C[lead[k-1]].te,C[c].ts)});if(lead.length)join(C[lead[lead.length-1]].te,C[f].ts)}});
 // count
 const E=ed.filter(e=>!e.dead);for(const e of E)if(e.n>2)bad(`An edge by stitch ${e.top??e.side??e.un} has ${e.n} patches on it.`);
 const V=new Set(E.flatMap(e=>[find(e.a),find(e.b)])).size,rim=E.filter(e=>e.n==1&&!e.hole),cp=new Map(),cf=v=>{while(cp.get(v)!==v)v=cp.get(v);return v};for(const e of rim)for(const v of[find(e.a),find(e.b)])if(!cp.has(v))cp.set(v,v);for(const e of rim)cp.set(cf(find(e.a)),cf(find(e.b)));
 let rims=new Set([...cp.keys()].map(cf)).size;const open=rim.filter(e=>e.top!=null&&!S[e.top].dead).map(e=>e.top).filter(i=>S[i].row>0||S[i].type!='ch'||g.live.includes(i));if(g.shut&&rims){F++;rims--}
 const chi=V-E.length+F,b=rims+holes.length;if(!err.length&&chi!=2-b)bad(`The pieces don't sew up into one surface: V-E+F is ${chi}, but ${b} open rims need ${2-b}.`);
 // stitches nobody works into are either on the open edge or passed over
 const passed=new Set([...gaps.flatMap(q=>q.tops),...holes.flatMap(q=>q.over)].filter(i=>!S[i].dead&&!(S[i].row==0&&ch(S[i])))),told=new Set(g.unworked.map(u=>u.id));if(!err.length){for(const i of passed)if(!told.has(i))bad(`Stitch ${i} is passed over but isn't listed as unworked.`);const L=new Set(g.live);for(const i of open)if(!L.has(i))bad(`Stitch ${i} is open but isn't on the live edge.`);for(const i of g.live)if(!open.includes(i))bad(`Stitch ${i} is on the live edge but isn't open.`)}
 const full=chi+holes.length,name=full==2?'closed ball':full==1?'disc or cup':full==0?'open tube':'other';if(opt.chi!=null&&full!=opt.chi)bad(`This should be Euler ${opt.chi}, but it is ${full}.`);
 const counts=row.map(r=>r.st.filter(i=>!S[i].dead).length);if(opt.counts)opt.counts.forEach((c,i)=>{if(c&&counts[i]!=c)bad(`Row ${row[i]?row[i].num:i}: ${counts[i]} stitches, not ${c}.`)});
 return{ok:!err.length,errors:err,V,E:E.length,F,chi,surface:full,name,rims:b,holes,gaps,steps:gaps.filter(q=>q.sides.length>1),unworked:[...passed],live:open,counts,...shape(g)}};

// ---- 7. flat, cupped or ruffled ----
// Going out one round of height h, a flat circle grows by 2*pi*h. slope = how much it really grows per unit height, so
// enclosed = 2*pi - slope is the angle missing from the disc so far (positive cups, negative ruffles) and add is what this round contributed.
const shape=g=>{const H=r=>{const s=r.st.filter(i=>!g.st[i].dead);return s.reduce((a,i)=>a+(TALL[g.st[i].type]||1),0)/(s.length||1)},rounds=[],bends=[];if(g.flat)return{rounds,bends,deficit:null};
 let c=g.start.kind=='ring'?0:g.start.kind=='chain'?g.start.n*(g.start.both?2:1):g.live.length,was=g.start.kind=='ring'||g.start.both?TAU:null,sum=0,sh=null,nr=0;
 g.rows.forEach((r,i)=>{if(r.part||!r.st.length||r.line<0)return;const h=H(r),n=r.st.filter(q=>!g.st[q].dead).length;
  if(r.kind=='short'){if(!sh)sh={row:r.num,rows:0,h:0,n:0,of:c};sh.rows++;sh.h+=h;sh.n+=n;return}
  if(sh){const f=sh.n/sh.rows/sh.of;if(sh.rows>1&&f<1)bends.push({row:sh.row,rows:sh.rows,over:sh.n/sh.rows,of:sh.of,angle:.88*4*sh.h*Math.sin(Math.PI*f)/sh.of/(1+2.6*Math.max(0,sh.rows/2-1)/sh.of)/* same rule as bendAngle in fabric.js */});sh=null}
  const s=(n-c)/h,add=was==null?0:was-s;sum+=add;rounds.push({num:r.num,n,slope:s,add,enclosed:TAU-s});was=s;c=n;nr++});
 if(g.shut&&was!=null){const add=TAU+was;sum+=add;rounds.push({num:'end',n:0,add,enclosed:2*TAU})}
 return{rounds,bends,deficit:g.start.kind=='ring'||g.start.both?sum:null}};
return{fromText,fromPiece,Hook,planner,check,shape,TALL}})();
if(typeof module!='undefined')module.exports=Graph;
