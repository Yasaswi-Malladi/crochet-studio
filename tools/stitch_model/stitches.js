// stitches.js: a crochet stitch as a sequence of hook moves on ONE strand of yarn.
// Works with require() in node and as the global `Stitches` in a browser. No dependencies.
//
// The idea. Every yarn over makes one new loop from the ball side of the strand, so loops are numbered in the order they
// lie along the yarn. A loop is a bight: it can be pulled back out unless another bight passes through it.
//   - pull k : the newest loop passes through the k loops nearest the tip. Those k loops leave the hook and are LOCKED by it.
//   - up     : the newest loop passes through a place in the fabric. The stitch is now ANCHORED there.
//   - A stitch is finished when a pull leaves exactly one loop on the hook. Nothing else marks its end.
// Everything else (loop counts, front and back loop, hdc's third loop, unravelling, height, yarn) is worked out from that.
(function(root,make){const m=make();if(typeof module=='object'&&module.exports)module.exports=m;else root.Stitches=m})(typeof self!='undefined'?self:this,function(){
'use strict';
class CrochetError extends Error{}
const no=t=>{throw new CrochetError(t)};

// ---------------------------------------------------------------- the language
// Moves are separated by ';'. '3*( ... )' repeats. A stitch name on its own is replaced by its program.
//   yo                 yarn over
//   in [part] [+k]     insert. part: both (default) front back third bump foot postF postB space ring layer; or `last` = the top of the
//                      stitch the last chains grew from, `first-n` = the top of the n-th last stitch. +k = k stitches further on
//   scoop front +k     like in, but the strand is picked up onto the hook and counted there (invisible decrease)
//   up [tall]          pull up a loop with the caught yarn
//   pull k / draw k    pull the caught yarn / the loop just pulled up through k loops
//   drop, pick         take the hook out of the live loop / catch it again and bring it through the place the hook is in
//   next [k], same     move on k stitches / work the next stitch in the same place
//   turn, hold, colour, ring, lay, tail, snug
const DEF={
 ch:'yo; pull 1', sl:'in; yo; up; draw 1', sc:'in; yo; up; yo; pull 2', hdc:'yo; in; yo; up; yo; pull 3',
 dc:'yo; in; yo; up; 2*(yo; pull 2)', tr:'2*(yo); in; yo; up; 3*(yo; pull 2)', dtr:'3*(yo); in; yo; up; 4*(yo; pull 2)',
 flo:'in front; yo; up; yo; pull 2', blo:'in back; yo; up; yo; pull 2',
 fpdc:'yo; in postF; yo; up; 2*(yo; pull 2)', bpdc:'yo; in postB; yo; up; 2*(yo; pull 2)',
 sc2tog:'in; yo; up; in +1; yo; up; yo; pull 3', invdec:'scoop front; scoop front +1; yo; up; yo; pull 2',
 dc2tog:'yo; in; yo; up; yo; pull 2; yo; in +1; yo; up; yo; pull 2; yo; pull 3',
 cluster:'3*(yo; in; yo; up; yo; pull 2); yo; pull 4', bobble:'5*(yo; in; yo; up; yo; pull 2); yo; pull 6',
 puff:'4*(yo; in; yo; up tall); yo; pull 9',
 popcorn:'4*(dc; same); dc; drop; in first-5; pick', shell:'4*(dc; same); dc', vst:'dc; ch; same; dc',
 picot:'3*(ch); in last; yo; up; draw 1',
 loop:'in; hold; yo; up; yo; pull 2',                 // the finger loop is slack before the caught strand
 loop2:'in; hold; yo; yo; up; yo; pull 3',            // both strands of the finger loop are drawn in: more secure
 rsc:'in; yo; up; yo; pull 2',                        // reverse sc: same moves, but `next` runs the other way (REV)
 fsc:'in foot; yo; up; yo; pull 1; yo; pull 2',       // foundation sc: the `pull 1` makes the chain under the stitch
 slip:'ring; in ring; yo; up; snug',
 magic:'ring; in ring; yo; up; ch; lay; 6*(in ring; yo; up; yo; pull 2; same); tail',
 dec3:'in; yo; up; in +1; yo; up; in +2; yo; up; yo; pull 4'};
const REV={rsc:1};
const NAME={ch:'chain',sl:'slip stitch',sc:'single crochet',hdc:'half double crochet',dc:'double crochet',tr:'treble crochet',dtr:'double treble crochet',flo:'front loop only sc',blo:'back loop only sc',fpdc:'front post dc',bpdc:'back post dc',sc2tog:'single crochet 2 together',invdec:'invisible decrease',dc2tog:'double crochet 2 together',cluster:'3 dc cluster',bobble:'5 dc bobble',puff:'puff (4 pulls)',popcorn:'5 dc popcorn',shell:'5 dc shell',vst:'V-stitch',picot:'chain 3 picot',loop:'loop stitch, one strand',loop2:'loop stitch, both strands',rsc:'reverse single crochet',fsc:'foundation single crochet',slip:'slip knot',magic:'magic ring with 6 sc',dec3:'single crochet 3 together'};
const OPS='yo in scoop up pull draw drop pick next same turn hold colour ring lay tail snug'.split(' ');
const parse=(src,depth=0)=>{if(Array.isArray(src))return src;if(depth>6)no('program nests too deeply');
 const out=[],split=[];let d=0,cur='';for(const ch of src){if(ch=='(')d++;if(ch==')')d--;if(ch==';'&&!d){split.push(cur);cur=''}else cur+=ch}split.push(cur);if(d)no('brackets do not match');
 for(let t of split.map(s=>s.trim()).filter(Boolean)){const r=t.match(/^(\d+)\s*\*\s*\(([\s\S]*)\)$/);if(r){for(let i=0;i<+r[1];i++)out.push(...parse(r[2],depth+1));continue}
  const w=t.split(/\s+/);if(DEF[t]){out.push(...parse(DEF[t],depth+1));continue}if(!OPS.includes(w[0]))no(`unknown move "${t}"`);
  const m={op:w[0]};for(const a of w.slice(1)){if(/^[+-]?\d+$/.test(a)){if(m.op=='in'||m.op=='scoop')m.off=+a;else m.k=+a}else if(a=='tall')m.tall=true;else m.part=a}
  if((m.op=='pull'||m.op=='draw')&&!(m.k>0))no(`${m.op} needs a number of loops`);out.push(m)}
 return out};

// ---------------------------------------------------------------- the machine
class Machine{
 constructor(o={}){Object.assign(this,{L:[],hook:[],caught:[],hole:[],lone:null,st:[],row:[],base:[],cur:0,used:false,face:0,rev:o.rev?-1:1,col:0,ring:null,lay:false,fur:0,leg:0,open:null,layer:null,tailPulled:false,done:false})}
 // one new loop, always taken from the ball side
 loop(kind,x={}){const l={id:this.L.length,kind,through:[],lockedBy:null,threadedBy:[],col:this.col,face:this.face,st:this.st.length,leg:this.leg,...x};this.L.push(l);return l}
 get n(){return this.hook.length+(this.wrap||0)+this.hole.filter(h=>h.scoop).length}      // loops on the hook as a crocheter counts them
 thread(by,what){what.threadedBy.push(by.id);if(by.id<=what.id)no('a loop can only pass through an older one')}
 // which stitch, and which strand of it
 place(m){const part=m.part||'both';if(part=='ring'){if(!this.ring)no('there is no ring to work into');return{part,loops:[this.ring]}}
  if(part=='layer'){if(!this.layer)no('there is no second piece to work into');return{part,loops:[],layer:1}}
  let s;if(part=='last'){s=[...this.st].reverse().find(q=>!q.chain)}else if(/^first-\d+$/.test(part)){s=this.st[this.st.length-+part.slice(6)]}else if(part=='foot'){s=this.st[this.st.length-1];/* the first one goes into the 2nd chain from the hook */if(s&&s.chain)s=this.st[this.st.length-2];if(s&&!s.foot.length&&!s.chain)no('the last stitch has no chain at its foot')}
  else{const i=this.cur+(m.off||0)*this.rev;s=this.st[this.base[i]]}
  if(!s)no('there is no stitch there to work into');
  const P=this.offers(s.id),V=this.L[s.V];
  if(part=='foot')return{part,s,loops:[this.L[s.foot[0]??s.V]]};
  if(part=='postF'||part=='postB'){if(!P.post)no(`a ${s.sig} has no post to work around`);return{part,s,loops:[],around:s.post}}
  if(part=='space'){if(!s.chain)no('that is a stitch, not a chain space');return{part,s,loops:[],around:[s.V]}}
  if(part=='third'){if(!P.third.length)no(`a ${s.sig} has no third loop`);return{part,s,loops:[this.L[P.third[0]]]}}
  if(part=='bump'){if(!P.bump)no('only a chain has a free back bump');return{part,s,loops:[V],strand:'head'}}
  if(!['both','front','back','last'].includes(part)&&!/^first/.test(part))no(`unknown place "${part}"`);
  return{part,s,loops:[V],strand:part=='front'?P.front:part=='back'?P.back:'both'}}
 // what a finished stitch offers the next row, seen from the side now facing you
 offers(id){const s=this.st[id],same=s.face==this.face;
  // The yarn is held behind the work, so the ball-side leg of a loop is its back leg. Turning the work swaps the two.
  return{top:s.V,front:same?'old leg':'ball leg',back:same?'ball leg':'old leg',third:s.third,thirdSide:s.third.length?(same?'back':'front'):null,post:s.post.length>0,space:s.chain,bump:s.chain,foot:s.foot}}
 do(m){const f=this['_'+m.op];if(!f)no(`unknown move "${m.op}"`);if(this.done&&m.op!='turn')no('the yarn is already fastened off');f.call(this,m);return this}
 _yo(m){if(this.lone!=null)no('the live loop is off the hook: pick it up first');if(!this.hook.length&&!this.hole.length)no('there is nothing on the hook to yarn over from');
  if(this.caught.length&&!this.hole.length)this.settle();if(this.caught.length&&this.hole.length&&!this.fur)no('the yarn is already caught: pull up a loop first');if(this.caught.length>1)no('only two strands of the long loop can be caught');
  this.caught.push(this.loop('yo').id)}
 settle(){for(const i of this.caught){this.L[i].kind='wrap';this.L[i].leg=this.leg;this.hook.push(i)}this.caught=[]}
 _in(m){if(this.hole.length&&!(m.op=='scoop'||m.part=='layer'))no('the hook is already in the fabric');if(this.hole.length&&this.caught.length)no('pull up the caught yarn before inserting again');
  const p=this.place(m),atCursor=p.s&&this.base[this.cur]===p.s.id&&!/^(last|first|foot)/.test(p.part);if(this.used&&atCursor&&!this.mid())no('that stitch is already worked: say `next` or `same`');
  if(this.lone==null){this.settle()}else if(this.caught.length)no('drop the loop before yarning over');
  this.hole.push({...p,scoop:m.op=='scoop'});if(!m.scoop)this.leg=this.legs()}
 _scoop(m){this._in(m)}
 legs(){return this.L.filter(l=>l.st==this.st.length&&l.kind=='up').length}
 mid(){return this.hook.length>1}      // part-way through a stitch
 _up(m){if(!this.hole.length)no('insert the hook in the fabric before pulling up a loop');if(!this.caught.length)no('yarn over before pulling up a loop');
  const start=!this.hook.length;/* the very first loop on the hook belongs to no stitch */this.leg++;for(const i of this.caught){const l=this.L[i];l.kind='up';l.tall=!!m.tall;l.leg=this.leg;for(const h of this.hole){for(const q of h.loops)this.thread(l,q);l.through.push({fabric:h.part,st:h.s?h.s.id:null,loops:h.loops.map(q=>q.id),strand:h.strand,around:h.around})}this.hook.push(i)}
  if(start){for(const i of this.caught){this.L[i].st=-1;this.L[i].kind='start'}this.hole=[];this.caught=[];this.leg=0;return}
  // wraps made just before this insert belong to the same leg
  for(const l of this.L)if(l.st==this.st.length&&l.kind=='wrap'&&l.lockedBy==null&&!l.legged){l.leg=this.leg;l.legged=1}
  (this.open=this.open||[]).push(...this.hole.map(h=>({part:h.part,st:h.s?h.s.id:null})));if(this.hole.some(h=>h.s&&this.base.includes(h.s.id)&&!/^(last|first|foot)/.test(h.part)))this.touched=true;this.hole=[];this.caught=[]}
 lock(l,k){if(this.hook.length<k)no(`cannot pull through ${k} loops: only ${this.hook.length} on the hook`);const got=this.hook.splice(this.hook.length-k,k);
  for(const i of got){const q=this.L[i];if(q.lockedBy!=null)no('that loop is already locked');q.lockedBy=l.id;this.thread(l,q);l.through.push({loop:i})}this.hook.push(l.id);if(this.hook.length==1)this.finish(got,l)}
 _pull(m){if(this.hole.length)no('the hook is still in the fabric: pull up a loop first');if(!this.caught.length)no('yarn over before pulling through');const l=this.L[this.caught.pop()];l.kind='pull';l.leg=this.leg;this.lock(l,m.k)}
 _draw(m){if(this.hole.length||this.caught.length)no('bring the loop up through the fabric first');const l=this.L[this.hook[this.hook.length-1]];if(!l||l.kind!='up')no('only a loop just pulled up can be drawn on through another');if(this.hook.length-1<m.k)no(`cannot pull through ${m.k} loops: only ${this.hook.length-1} behind it`);this.hook.pop();this.lock(l,m.k)}
 // a pull left one loop on the hook: the stitch is complete. Read its parts off the locks.
 finish(got,l){const id=this.st.length,own=this.L.filter(q=>q.st==id&&q.kind!='ring'&&q.id<=l.id),V=got[0],anch=this.open||[],ups=own.filter(q=>q.kind=='up'),wraps=own.filter(q=>q.kind=='wrap');
  if(!anch.length&&(got.length>1||wraps.length))no('this stitch is attached to nothing');
  const foot=ups.filter(q=>q.lockedBy!=null&&q.lockedBy!=l.id&&this.L[q.lockedBy].through.length==1).map(q=>q.id),
   // loops stacked in the tallest leg: strands pulled up side by side count once, the chain at a foot lies flat
   per=Math.max(0,...[...new Set(ups.map(q=>q.leg))].map(g=>own.filter(q=>q!==l&&q.leg==g&&q.kind!='up').length+2))-foot.length,chain=!anch.length;
  const s={id,V,close:l.id,anchors:anch,chain,third:got.slice(1).filter(i=>this.L[i].kind=='wrap'),
   foot,
   post:own.filter(q=>q!==l).map(q=>q.id),yo:own.length,perLeg:chain?1:l.kind=='up'?1:per,legs:ups.length,wraps:wraps.length,tall:own.filter(q=>q.tall).length,fur:this.fur,rev:this.rev<0,face:this.face,sig:''};
  s.sig=chain?'chain':!s.post.length?'slip stitch':`stitch of ${s.yo} loops`;this.st.push(s);this.row.push(id);this.open=null;this.leg=0;this.fur=0;if(this.touched)this.used=true;this.touched=false}
 _drop(){if(this.hook.length!=1||this.caught.length||this.hole.length)no('finish the stitch before taking the hook out');this.lone=this.hook.pop()}
 _pick(){if(this.lone==null)no('no loop was dropped');const l=this.L[this.lone];for(const h of this.hole)for(const q of h.loops){this.thread(l,q);l.through.push({fabric:h.part,st:h.s?h.s.id:null,loops:[q.id],strand:h.strand})}
  const g=this.hole[0];if(g&&g.s)this.st.slice(g.s.id).forEach(s=>s.gather=g.s.id);this.hole=[];this.hook=[l.id];this.lone=null}
 idle(w){if(this.hook.length!=1||this.caught.length||this.hole.length)no(`finish the stitch before you ${w}`)}
 _next(m){this.idle('move on');this.cur+=(m.k||1)*this.rev;this.used=false}
 _same(){this.idle('move on');this.used=false}
 _turn(m){this.idle('turn');const all=this.row.every(i=>this.st[i].chain);let r=[...this.row];if(all)r=r.slice(0,r.length-(m.k||1));else while(r.length&&this.st[r[r.length-1]].chain)r.pop();
  if(!r.length)no('there is no row to work back along');this.base=r.reverse();this.row=[];this.cur=0;this.used=false;this.face^=1}
 _hold(){if(!this.hole.length)no('insert the hook, then hold the loop down');this.fur=1}
 _colour(){this.col++}
 _ring(){if(this.L.length)no('a ring can only be the start of the yarn');this.ring=this.loop('ring');this.ring.lockedBy='tail'}
 _lay(){if(!this.ring)no('there is no ring');this.lay=true}
 _tail(){if(!this.ring)no('there is no ring to close');if(!this.st.some(s=>s.anchors.some(a=>a.part=='ring')))no('nothing holds the ring yet');this.tailPulled=true}
 _snug(){this.idle('tighten the knot')}
 end(){if(this.lone!=null)no('the live loop was left off the hook');if(this.hole.length)no('the hook is still in the fabric');if(this.caught.length)no('a caught strand was never pulled through');if(this.hook.length!=1)no(`${this.hook.length} loops left on the hook: the stitch is not finished`);this.verify();return this}
 // each loop but the live one is locked by exactly one later loop
 verify(){for(const l of this.L){if(l.kind=='ring'||l.id==this.hook[0])continue;if(l.lockedBy==null)no(`loop ${l.id} is attached to nothing`);if(l.lockedBy<=l.id)no('locked by an older loop')}return true}
 links(){return this.L.map(l=>({id:l.id,kind:l.kind,stitch:l.st,passes:l.through,lockedBy:l.lockedBy,threadedBy:l.threadedBy}))}
 fasten(){this.idle('fasten off');this.done=true;return this}
 // Pull on an end. A loop comes out only if no surviving bight passes through it.
 // No cut: pull the ball end. cut = id: snip that loop, then pull both new ends.
 unravel(cut){const N=this.L.length,gone=new Set(),held=i=>this.L[i].threadedBy.some(j=>!gone.has(j)),back=[],fwd=[];let i=N-1;if(cut!=null){gone.add(cut);i=cut-1}else if(this.done)return{back,fwd,all:false};
  for(;i>=0&&!held(i);i--){gone.add(i);back.push(i)}
  if(cut!=null)for(let j=cut+1;j<N-1&&!held(j);j++){gone.add(j);fwd.push(j)}
  return{back,fwd,all:back.length==N-(cut!=null?N-cut:0)}}
 addLayer(){this.layer=true;return this}}

// a piece of fabric to work into, made by the same machine. kind: none (chain only), row, posts (dc below), mesh (dc, ch 1), ring
const bed=(kind='row',o={})=>{const M=new Machine();if(kind=='blank')return M;const go=s=>parse(s).forEach(m=>M.do(m));go('ring; in ring; yo; up; snug');if(kind=='none')return M;const N=o.n||14;
 go(`${N+(kind=='row'?1:3)}*(ch); turn ${kind=='row'?1:3}`);go(kind=='mesh'?`${N/2-1}*(dc; next; ch; next); dc`:`${N-1}*(${kind=='posts'?'dc':'sc'}; next); ${kind=='posts'?'dc':'sc'}`);go('ch; turn');
 M.rev=o.rev?-1:1;M.cur=kind=='mesh'?1:o.at||6;return M};
const bedFor=p=>{const s=JSON.stringify(p);return p[0]&&p[0].op=='ring'?'blank':/post[FB]/.test(s)?'posts':/space/.test(s)?'mesh':'row'};
// what a move means, in words
const PART={both:'under both top loops',front:'under the front loop only',back:'under the back loop only',third:'under the third loop, the bar below the V',bump:'under the bump at the back of the chain',foot:'under the chain at the foot of the last stitch',postF:'from the front, round behind the post below and out to the front',postB:'from the back, round in front of the post below and out to the back',space:'into the open space, picking up no loops',ring:'into the ring',layer:'under both top loops of the second piece too',last:'back into the top of the stitch the chains grew from'};
const cnt=n=>n==1?'1 loop':n+' loops';
const say=(m,M,before,made)=>{const n=M.n,done=made?' The stitch is finished.':'';switch(m.op){
 case'yo':return M.wrap?`Yarn over and leave the wrap on the hook. ${cnt(n)} on the hook.`:M.fur&&M.hole.length?(M.caught.length==2?'Catch the other strand of the long loop too.':'Catch the yarn past your finger.'):'Yarn over and catch it with the hook.';
 case'in':case'scoop':{const p=m.part||'both',w=/^first/.test(p)?'under the top of the first stitch of the group':PART[p],off=m.off?` of the stitch ${m.off==1?'after':m.off+' further on'}`:/both|front|back|third|bump/.test(p)&&!/post/.test(p)?' of the stitch':'';return m.op=='scoop'?`Scoop up the front loop${off}, with no yarn over. ${cnt(n)} on the hook.`:`Insert the hook ${w}${off}.`}
 case'up':return`Pull up a ${m.tall?'tall ':''}loop. ${cnt(n)} on the hook.`;
 case'pull':return`Pull through ${m.k==1?(before==1?'the loop':'1 loop'):before==m.k?(m.k==2?'both':'all '+m.k)+' loops':m.k+' loops'}. ${cnt(n)} on the hook.${done}`;
 case'draw':return`Pull that same loop on through the ${m.k==1?'loop':m.k+' loops'} behind it. ${cnt(n)} on the hook.${done}`;
 case'drop':return'Take the hook out and leave the loop standing.';case'pick':return'Catch the loop you left and pull it through.';
 case'next':return m.k>1?`Skip ${m.k-1} and move to the stitch after.`:'Move to the next stitch.';case'same':return'Work again in the same place.';case'turn':return'Turn the work over. Front and back loops swap.';
 case'hold':return'Hold a long loop of yarn down behind the work.';case'colour':return'Drop the old yarn and pick up the new colour.';case'ring':return'Lay a loop with the ball end over the tail, then take the ball end behind it.';
 case'lay':return'Lay the tail along the ring, to be covered by the stitches.';case'tail':return'Pull the tail to close the ring.';case'snug':return'Pull both ends to tighten the knot.'}};
// run a program (a stitch name, program text or list of moves). Never throws on a bad program: look at .ok and .error
const run=(program,o={})=>{let p,M;const trace=[];try{const name=typeof program=='string'&&DEF[program]?program:null;p=parse(name?DEF[name]:program);M=o.machine||bed(o.base||bedFor(p),{rev:o.rev||name&&REV[name],at:o.at,n:o.n});if(o.layer||/"layer"/.test(JSON.stringify(p)))M.addLayer();
  if(name=='fsc'&&!o.machine){M=bed('none');parse('2*(ch)').forEach(m=>M.do(m))}
  const a=M.st.length,b=M.L.length;for(let i=0;i<p.length;i++){const m=p[i],before=M.hook.length,k=M.st.length;M.do(m);
   // a yarn over made before inserting stays on the hook as a wrap, so it counts at once. One that is about to be pulled through does not
   M.wrap=m.op=='yo'&&!M.hole.length&&p[i+1]&&!/pull/.test(p[i+1].op)?1:0;trace.push({move:m,n:M.n,own:M.hook.length,made:M.st.length>k,caption:say(m,M,before,M.st.length>k)})}
  if(!o.part)M.end();if(!o.part&&M.L.length==b&&!p.some(m=>/turn|next|same/.test(m.op)))no('nothing was made');
  return{ok:true,trace,counts:trace.map(t=>t.n),stitches:M.st.slice(a),links:M.links().slice(b),machine:M,first:{st:a,loop:b}}}
 catch(e){if(!(e instanceof CrochetError))throw e;return{ok:false,error:e.message,at:trace.length,trace,machine:M}}};
const steps=t=>{const r=run(t);if(!r.ok)no(r.error);return r.trace.map(q=>({move:q.move,loops:q.n,caption:q.caption}))};
// Slip knot and ring: lay a loop, take one end behind it and draw a bight of it up through the middle to the front.
// It holds only if the end you catch is the one that crosses OVER. Reason: read the 3 crossings along the yarn. If over and under
// alternate the closed-up knot is a trefoil (a real knot). If not, the strand lies wholly behind and slides out.
const knotHolds=(over='ball',caught='ball')=>{const x=over==caught;/* crossing X as met by the far end, then Y, Z on the loop, then X, Y, Z on the caught end */const seq=[!x,true,false,x,false,true];return seq.every((v,i)=>i==0||v!=seq[i-1])};

// ---------------------------------------------------------------- yarn and size, in mm
// Physical inputs: D hook diameter, d yarn diameter as squeezed in a stitch, tight (1 = loops fit the shaft exactly).
//   l = pi (D+d)     yarn in one loop: once round the shaft, measured along the yarn's middle
//   w = pi D / 2     stitch width: the hole of that loop, pi D round, pressed flat into a V
//   yarn = w * (chains laid flat: the top V, and the foot of a foundation stitch) + l * (yarn overs)
//   height = S * w * (loops in one leg)/2   a post is an even rope: two loops of yarn build one storey
//   With no post (chain, slip stitch) the height is one yarn thickness, d.
const S=.955,SC_MM=42,BOOTH_D=4;                          // the two calibrations: 6 sc per flat round, and Booth's sc of 4.2 cm
const DK=(SC_MM-Math.PI*BOOTH_D/2)/(2*Math.PI)-BOOTH_D;   // 1.68 mm
const geo=(o={})=>{const D=o.D||BOOTH_D,d=o.d==null?DK:o.d,t=o.tight||1,l=t*Math.PI*(D+d),w=t*Math.PI*D/2;
 // a chain hanging free: three strands side by side along each link, and two half turns round a neighbour, pi d each
 return{D,d,l,w,storey:S*w,link:(w+l-2*Math.PI*d)/3,fur:o.fur==null?4*w:o.fur}};
const cache={},shape=t=>cache[t]=cache[t]||(()=>{const r=run(t);if(!r.ok)no(t+": "+r.error+" at "+r.at);const q=r.stitches,g=q.filter(s=>s.gather!=null).length;
 return{st:q,yo:q.reduce((a,s)=>a+s.yo,0),flat:q.reduce((a,s)=>a+1+s.foot.length,0),legs:q.reduce((a,s)=>a+s.legs,0),tall:q.reduce((a,s)=>a+s.tall,0),fur:q.reduce((a,s)=>a+s.fur,0),per:Math.max(...q.map(s=>s.perLeg)),
  takes:new Set(q.flatMap(s=>s.anchors.filter(a=>a.st!=null&&/both|front|back|post/.test(a.part)).map(a=>a.st))).size,makes:g?1:t=='picot'?0:q.length,post:q.some(s=>s.anchors.some(a=>/post/.test(a.part)))}})();
const sizeMM=(t,o)=>{const g=geo(o),s=shape(t),k=s.per/2;let h=s.per<2?g.d:k*g.storey+(s.flat-s.st.length?g.d:0);if(t=='picot')h=1.5*g.link;/* guess: a 3-chain ring stands 1.5 links tall */if(s.post)h-=g.storey/2;/* guess: anchored half a storey down the post */return{h,w:t=='picot'?0:s.makes*g.w}};
const yarnMM=(t,o)=>{const g=geo(o),s=shape(t);// a loop pulled up tall needs two more legs of the extra height; a post stitch goes round a post about 2 yarns thick
 return s.flat*g.w+s.yo*g.l+(s.tall?s.tall*2*(s.per/2-1)*g.storey:0)+s.fur*2*g.fur+(s.post?4*g.d:0)};
const r3=x=>Math.round(x*1000)/1000;
// yarn(type): mm, and rel = in single crochets.  size(type): in sc widths, plus mm
const yarn=(t,o)=>{const a=yarnMM(t,o),b=yarnMM('sc',o);return{mm:a,rel:a/b}};
const size=(t,o)=>{const a=sizeMM(t,o),w=geo(o).w;return{h:a.h/w,w:a.w/w,mm:a}};
const turningChain=(t,o)=>{const x=sizeMM(t,o).h/geo(o).link;return{exact:x,chains:t=='sl'?0:Math.round(x)}};
const perRound=t=>{const s=size(t);return 2*Math.PI*s.h/s.w};   // stitches a flat circle gains each round
const types=Object.keys(DEF).filter(t=>!['slip','magic'].includes(t));
const STITCH=Object.fromEntries(types.map(t=>{const s=size(t),q=shape(t);return[t,{h:r3(s.h),w:r3(s.w),yarn:r3(yarn(t).rel),yo:q.yo,takes:q.takes,makes:q.makes,third:q.st.some(x=>x.third.length>0)}]}));

// ---------------------------------------------------------------- the app's short codes
// mode: where I goes. The codes and their meaning are listed at the top of the app's stitchanim.js.
const fromCodes=(seq,L={},lead)=>{const M=lead?null:L.mode,out=[];let k=0;for(const c of seq.trim().split(/\s+/).filter(Boolean)){const o=c[0],n=+c.slice(1)||0;const push=(op,x)=>out.push({op,...x,code:k++||0});
  const ins=()=>{if(L.base=='ring')return push('in',{part:'ring'});if(n==9)return push('in',{part:L.id=='picot'?'last':'first-5'});if(M=='two')return push('in',{off:n});if(M=='front2')return push('scoop',{part:'front',off:n});if(M=='layers'){push('in',{});k--;return push('in',{part:'layer'})}
   push('in',{part:L.gaps?'space':{back:'back',front:'front',post:'postF',bpost:'postB'}[L.mode]||'both'})};
  ({W:()=>push('yo'),Y:()=>push('yo'),I:ins,U:()=>push('up',{tall:L.id=='puff'}),T:()=>push('pull',{k:n}),V:()=>push('draw',{k:1}),N:()=>L.base=='none'||L.base=='ring'?push('same'):push('next',{k:L.gaps?n-1||1:M=='two'||M=='front2'?2:n||1}),L:()=>push('same'),O:()=>push('drop'),J:()=>push('pick'),C:()=>push('colour'),D:()=>push('hold'),X:()=>push('turn'),R:()=>push('ring'),B:()=>k++,K:()=>push('lay'),P:()=>push(n?'tail':'snug'),Q:()=>k++,E:()=>k++})[o]?.()??0;
  if(!'WYIUTVNLOJCDXRBKPQE'.includes(o))no(`unknown code ${c}`)}
 return out};
return{Machine,CrochetError,DEF,NAME,STITCH,run,steps,yarn,size,geo,turningChain,perRound,parse,bed,fromCodes,knotHolds,shape,DK,S}});
