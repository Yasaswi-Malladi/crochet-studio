// fabric.js: from a crochet GRAPH (see BRIEF.md) to the 3D shape of the fabric.
//
// Idea. Every stitch is one point: the TOP of the stitch, where later stitches go in. Around it lies a cell of
// rest width w (along the row) and rest height h (down to the stitch it was worked into). The shape is the one
// with the least energy:  stretch of cells + a little shear + a little bending - work done by the stuffing.
// Nothing here knows about "a ball" or "a trunk": bends, cones, ruffles all come from the cell sizes.
// Solver: L-BFGS whose first guess of the step comes from a sparse Cholesky factor of the real stiffness matrix.
// Plain JS, no libraries. Node: require('./fabric.js').  Browser: global Fabric.
(function(root,make){const m=make();if(typeof module!=='undefined'&&module.exports)module.exports=m;else root.Fabric=m})
(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const TAU=Math.PI*2,PI=Math.PI;

// Fallback stitch sizes (brief). Pass your own table to override.
const TABLE={ch:{h:.30,w:1},sl:{h:.25,w:1},sc:{h:.955,w:1},hdc:{h:1.4,w:1},dc:{h:1.91,w:1},tr:{h:2.8,w:1}};

// The few material numbers. Force unit: row stiffness of sc fabric (force per unit length at 100 % strain) = 1.
const DEFAULT={
  kRow:1,        // stretch along the row (sets the force unit)
  kCol:1,        // stretch up the column. Kept equal: no measurement found (the old app guessed 2)
  jay:.15,       // strain at which stiffness has clearly grown (J-shaped curve): T = k e (1+(e/jay)^2)
  squash:.5,     // stiffness in compression / in tension: yarn buckles and slides together. GUESS
  jam:.35,       // squeezed this much, stitches touch and stiffen again. GUESS
  shear:.1,      // resistance to leaning columns. GUESS
  bend:.04,      // bending stiffness. A solid sheet .8 stitch thick would have t^2/12 = .053; yarns slide, so less. GUESS
  fill:.058,     // fabric tension from firm stuffing. Set once so a firm sc ball is about 8 % over gauge (see NOTES)
  thick:.85      // fabric thickness in stitch widths (Storck 2023: 2.1-2.6 mm thick at 2.8-2.9 mm per stitch)
};

const RISE=.66;   // length of one chain standing on end (ch 1, 2, 3, 4 are used as tall as sc, hdc, dc, tr: .955, 1.4, 1.91, 2.8)

const sizeOf=(table,type)=>{const T=table||TABLE;let s=T[type]||TABLE[type];
  if(!s){const k=String(type||'').toLowerCase().match(/hdc|dc|tr|sc|sl|ch/);s=k&&(T[k[0]]||TABLE[k[0]])||T.sc||TABLE.sc}
  const h=+s.h,w=+s.w;return{h:h>0&&isFinite(h)?h:.955,w:w>0&&isFinite(w)?w:1}};

// ---------------------------------------------------------------------------------------------------------------
// 1. MESH. Walk the yarn once, keeping the "live edge": the ring or line of loops you could work into right now.
//    Each new stitch covers part of it; the patch between is a face. Short rows, turning, skipped stitches,
//    increases, decreases and chain spaces all follow from this one rule.
// ---------------------------------------------------------------------------------------------------------------
function mesh(graph,table,opts){
  const MAT=opts.mat||DEFAULT;
  const src=graph&&graph.st||[],M=src.length,ix=new Map();src.forEach((s,i)=>ix.set(s.id,i));
  const nodes=[];        // {st:index or -1, h,w, row}
  const edges=[];        // {a,b,l,k}
  const shear=[];        // {i,p,n,A,s}
  const polys=[];        // {v:[...], hole}
  const rowOf=new Array(M).fill(-1),rows=(graph&&graph.rows||[]).map((r,k)=>{const st=(r.st||[]).map(id=>ix.get(id)).filter(i=>i!=null);st.forEach(i=>rowOf[i]=k);return{kind:r.kind||'round',dir:r.dir===-1?-1:1,joined:!!r.joined,st}}).filter(r=>r.st.length||0);
  // stitches the rows forgot
  const lost=[];for(let i=0;i<M;i++)if(rowOf[i]<0)lost.push(i);if(lost.length)rows.push({kind:graph.closed?'round':'row',dir:1,st:lost});
  rows.forEach((r,k)=>r.st.forEach(i=>rowOf[i]=k));
  for(let i=0;i<M;i++){const z=sizeOf(table,src[i].type);nodes.push({st:i,h:z.h,w:z.w,row:rowOf[i],type:src[i].type})}
  const closed=!!(graph&&graph.closed),kind=graph&&graph.start&&graph.start.kind||'none';
  const anc=src.map((s,i)=>{const seen=new Set(),o=[];for(const a of s.anchors||[]){const j=ix.get(a);if(j!=null&&j!==i&&!seen.has(j)){seen.add(j);o.push(j)}}return o});
  const kids0=new Map();anc.forEach((A,i)=>{if(A.length){if(!kids0.has(A[0]))kids0.set(A[0],[]);kids0.get(A[0]).push(i)}});  // who shares a stitch
  // a round closed with a slip stitch is a ring of its own, so the next one doesn't climb on from it
  const prevOf=new Array(M).fill(-1);{let last=-1,shut=0;for(const r of rows){for(const i of r.st){const p=src[i].prev!=null?ix.get(src[i].prev):undefined;prevOf[i]=shut?-1:p!=null&&p!==i?p:src[i].prev===null||last<0?-1:last;last=i;shut=0}shut=r.joined&&r.kind==='round'&&r.st.length>2}}
  const lastUse=new Int32Array(nodes.length+M).fill(-1);let clock=0;for(const r of rows)for(const i of r.st){for(const a of anc[i])lastUse[a]=clock;clock++}clock=0;
  const nextOf=new Array(M).fill(-1);for(let i=0;i<M;i++)if(prevOf[i]>=0)nextOf[prevOf[i]]=i;
  // ---- live edge as a doubly linked list
  let cur=null;const live=new Map();                       // node -> entries on the live edge
  const put=id=>{const e={id,nx:null,pv:null};if(!live.has(id))live.set(id,[]);live.get(id).push(e);return e};
  const drop=e=>{if(e.pv)e.pv.nx=e.nx;if(e.nx)e.nx.pv=e.pv;const l=live.get(e.id);l.splice(l.indexOf(e),1);e.dead=true};
  const link=(a,b)=>{if(a)a.nx=b;if(b)b.pv=a};
  const ahead=(e,s)=>s>0?e.nx:e.pv,back=(e,s)=>s>0?e.pv:e.nx;
  const insBack=(e,n,s)=>{const b=back(e,s);if(s>0){link(b,n);link(n,e)}else{link(n,b);link(e,n)}};
  const insAhead=(e,n,s)=>insBack(e,n,-s);
  const face=(v,s,hole)=>{const o=[];for(const q of v)if(o[o.length-1]!==q)o.push(q);if(o.length>1&&o[0]===o[o.length-1])o.pop();if(new Set(o).size!==o.length||o.length<3)return;polys.push({v:s>0?o:o.reverse(),hole:!!hole})};
  const edge=(a,b,l,k,t)=>{if(a!==b)edges.push({a,b,l:Math.max(.05,l),k,t})};
  const lineUp=(ids,cyc)=>{const E=ids.map(i=>put(i));for(let i=1;i<E.length;i++)link(E[i-1],E[i]);if(cyc&&E.length>2)link(E[E.length-1],E[0]);return E};
  // ---- the beginning
  let first=0,centre=-1,oval=0,base=[];const R0=rows[0];
  const allBare=r=>r.st.every(i=>!anc[i].length);
  if(R0){
    if(kind==='ring'||kind!=='chain'&&closed&&allBare(R0)&&R0.st.length<=12&&kind!=='none'){
      centre=nodes.length;nodes.push({st:-1,h:0,w:0,row:-1,ring:1});
      const s=R0.st;s.forEach((i,j)=>{const isCh=nodes[i].type==='ch';if(!isCh)edge(centre,i,nodes[i].h,MAT.kCol*nodes[i].w,'c');if(j&&prevOf[i]===s[j-1])edge(s[j-1],i,(nodes[i].w+nodes[s[j-1]].w)/2,MAT.kRow*nodes[i].h,'r')});
      for(let j=0;j<s.length;j++)if(s.length>2||j<s.length-1)face([centre,s[(j+1)%s.length],s[j]],1);
      cur=lineUp(s,1);first=1}
    else{
      let ids=R0.st;const chainRow=allBare(R0)&&(R0.st.every(i=>nodes[i].type==='ch')||kind!=='chain');
      if(!chainRow){ // starting chain is not in the list: make one, a chain per stitch
        const n0=R0.st.filter(i=>nodes[i].type!=='ch'||1);ids=n0.map((i,j)=>{const c=nodes.length;nodes.push({st:-1,h:0,w:nodes[i].w,row:-1,chain:1});if(!anc[i].length)anc[i]=[c];return c});
        for(let j=1;j<ids.length;j++)edge(ids[j-1],ids[j],1,MAT.kRow*.5,'r');if(closed&&ids.length>2)edge(ids[ids.length-1],ids[0],1,MAT.kRow*.5,'r')}
      else{for(let j=1;j<ids.length;j++)if(prevOf[ids[j]]===ids[j-1])edge(ids[j-1],ids[j],(nodes[ids[j]].w+nodes[ids[j-1]].w)/2,MAT.kRow*.5,'r');first=1}
      base=ids;
      // a chain worked along both sides (oval start) shows as anchors that go up and come back
      let loop=ids;if(closed&&chainRow&&rows[1]){const pos=new Map(ids.map((v,j)=>[v,j])),q=[];for(const i of rows[1].st)for(const a of anc[i])if(pos.has(a))q.push(pos.get(a));let up=0,dn=0;for(let j=1;j<q.length;j++){if(q[j]>q[j-1])up++;if(q[j]<q[j-1])dn++}
        if(up>1&&dn>1||up&&dn&&ids.length<4){oval=ids.length;loop=ids.concat(ids.slice(1,-1).reverse());if(q[1]<q[0])loop=[ids[ids.length-1],...ids.slice(0,-1).reverse(),...ids.slice(1)];else loop=[...ids,...ids.slice(0,-1).reverse()]}} // the starting end is met twice
      if(closed&&!oval&&chainRow&&ids.length>2){const a=ids[ids.length-1],b=ids[0];edge(a,b,(nodes[a].w+nodes[b].w)/2,MAT.kRow*.5,'r')}
      cur=lineUp(loop,closed)}}
  // ---- every later stitch
  let head=null,trav=1,rs=0,run=[],rising=false;           // head: last anchored stitch; run: chains made since, still in the air
  if(first&&R0){const l=live.get(R0.st[R0.st.length-1]);head=l&&l[0]||null}
  // when work stops or turns, the last stitch used still pokes out beside the last stitch made: tuck it in
  const tuck=s=>{if(!head||head.dead)return null;const a=ahead(head,s);if(!a||a===head)return null;if(anc[head.id]&&anc[head.id].includes(a.id)){const b=ahead(a,s),ok=b&&b!==head;if(ok)face([head.id,a.id,b.id],s);if(live.size>2)drop(a);return ok?b.id:null}return null};
  // chains that turn out to be an extension, or are never worked over: they lengthen the edge
  const flush=s=>{let e=head&&!head.dead?head:null;for(const i of run){const n=put(i);if(e)insAhead(e,n,s);e=n}if(e)head=e;run=[]};
  const order=()=>{const m=new Map();let e=null;for(const l of live.values())if(l.length){e=l[0];break}if(!e)return m;let s=e,c=0;while(s.pv&&s.pv!==e&&c++<1e5)s=s.pv;let q=s;c=0;do{if(!m.has(q.id))m.set(q.id,c);c++;q=q.nx}while(q&&q!==s&&c<1e5);m.n=c;m.cyc=!!q;return m};
  for(let k=first;k<rows.length;k++){const r=rows[k];
    if(run.length&&r.st.some(i=>anc[i].some(a=>run.includes(a))))flush(trav);
    // which way along the live edge does this row really go? (look at its anchors, not at the label)
    const O=order();let vote=0,lp=null;for(const i of r.st)for(const a of anc[i])if(O.has(a)){const q=O.get(a);if(lp!=null){let d=q-lp;if(O.cyc){if(d>O.n/2)d-=O.n;if(d<-O.n/2)d+=O.n}vote+=Math.sign(d)}lp=q}
    let s=vote?Math.sign(vote):0;if(!s)s=k>first&&rows[k-1].dir!==r.dir?-trav:trav;
    if(oval&&k===1)s=1;if(k===first&&first===1)for(let j=0;j<rows[0].st.length;j++)clock++;
    const turned=s!==trav&&(k>first||first===1&&!closed);
    const joined=closed&&!turned&&head&&k>0&&!run.length&&!(prevOf[r.st[0]]===head.id); // round closed with a join, not a spiral
    if(joined){const z=head.id,b=tuck(trav);if(b!=null)edge(z,b,(nodes[z].w+nodes[b].w)/2,MAT.kRow*Math.min(nodes[z].h,nodes[b].h),'r')}
    if(turned)tuck(trav);trav=s;r.trav=s;rs+=s*r.dir*r.st.length;
    let started=false;if(!run.length)rising=true;
    // chains at the start stand on end, as many as match the height of the first real stitch
    const f0=r.st.find(i=>anc[i].length),stand=f0==null?0:Math.max(1,Math.round(nodes[f0].h/RISE));
    for(const i of r.st){const now=clock++,nd=nodes[i],A=anc[i];let p=prevOf[i];const he=head&&!head.dead&&(run.length?run[run.length-1]===p:head.id===p)?head:null;
      if(!he&&run.length)flush(s);
      let E=[];for(const a of A){const l=live.get(a);if(!l||!l.length)continue;let e=l[0];if(l.length>1&&he){let q=he,c=0;while(q&&c++<400){if(l.includes(q)){e=q;break}q=ahead(q,s)}}E.push(e)}
      if(!E.length)run.push(i);                            // a chain, or a stitch into something no longer on the edge
      else{const me=put(i);
        let last=E[0];                                     // the farthest anchor in the direction of travel
        if(E.length>1)for(const e of E){let q=ahead(e,s),c=0,beyond=false;while(q&&q!==e&&c++<40){if(E.includes(q)){beyond=true;break}q=ahead(q,s)}if(!beyond){last=e;break}}
        const path=[last];let q=last,c=0,hit=he===last;while(!hit&&c++<80){q=back(q,s);if(!q||q===last)break;if(q!==he&&lastUse[q.id]>now&&!E.includes(q))break; // jumped over stitches that are worked later: no patch there yet
          path.push(q);if(q===he)hit=true}
        const jump=!hit&&he;if(jump)tuck(s);
        const up=run.slice().reverse(),stood=rising&&!started;
        if(hit&&(he!==last||up.length)){
          face([...up,...path.map(e=>e.id).reverse(),i],s,(q=>q>1||q>0&&path.length>2)(up.length-(stood?stand:0))||path.length>4&&E.length<2);
          insBack(last,me,s);
          if(up.length&&stood){ // turning chain: its top becomes the new corner
            const keep=run.slice(Math.min(stand,run.length)-1),b=back(he,s);if(b&&!path.includes(b)&&b!==me)face([b.id,he.id,...run.slice(0,Math.min(stand,run.length))],-s);
            for(const id of keep)insBack(me,put(id),s);for(const e of path.slice(1))if(!e.dead)drop(e)}
          else{for(const e of path.slice(1,-1))if(!e.dead)drop(e);for(const id of run)insBack(me,put(id),s)}}
        else{ // first stitch after a turn (its anchor is the last stitch made), or new yarn
          const f=[last];if(E.length>1){let z=back(last,s),g=0;const tmp=[];while(z&&z!==last&&g++<20){tmp.push(z);if(E.includes(z))f.push(...tmp.splice(0));z=back(z,s)}}
          const b=back(f[f.length-1],s);if(b&&!f.includes(b))face([b.id,...f.map(e=>e.id).reverse(),i],s);
          for(const e of f.slice(1))if(!e.dead)drop(e);insBack(last,me,s);if(up.length){run.forEach(id=>insBack(me,put(id),s))}}
        if(jump&&!run.length)p=-1;                          // the yarn just travels: it doesn't pull the fabric together
        run=[];head=me;rising=false}
      // rest lengths. A post stitch hangs on the middle of the post below, so it adds less height.
      const part=src[i].part||'',m=A.length;let h=nd.h;if(/^post/.test(part)&&m)h=Math.max(.3,h-nodes[A[0]].h*.5);nd.up=h;
      if(m){const sibs=A.length?kids0.get(A[0])||[i]:[i],J=Math.max(0,sibs.indexOf(i)),off=J-(sibs.length-1)/2;
        A.forEach((a,q)=>{const lat=Math.min(.5,Math.abs(off*nd.w-(q-(m-1)/2)*(nodes[a].w||1))/2);edge(i,a,Math.hypot(h,lat*nd.w),MAT.kCol*nd.w*Math.min(1,m>1?1.5/m:1),'c')});
        nd.lean=m===1?Math.max(-.5,Math.min(.5,off*nd.w/2)):0}
      if(p>=0&&!A.includes(p)){const w=(nd.w+nodes[p].w)/2,turnHere=!started&&turned;edge(p,i,turnHere?Math.hypot(w,nd.h):w,MAT.kRow*Math.max(.3,Math.min(nd.h,nodes[p].h)),turnHere?'t':'r');nd.turn=turnHere}
      else if(p>=0)nd.turn=true;
      if(m)started=true}}
  if(run.length)flush(trav);tuck(trav);
  // ---- gather or leave the last edge
  const rim=[];{let e=head;if(e&&!e.dead){let q=e,c=0;do{rim.push(q.id);q=q.nx}while(q&&q!==e&&c++<1e5);if(!q)rim.length=0}}
  const lastFull=rows.length;let end=opts.end||'auto';if(end==='auto'&&graph.shut!=null)end=graph.shut?'gather':'open'; // graph.js knows whether the end is closed
  if(!closed||rim.length<3)end='open';
  if(end==='auto')end=rim.length<=12&&rows.length>2&&lastFull?'maybe':'open';
  for(let i=0;i<M;i++){const nd=nodes[i],n=nextOf[i],p=prevOf[i],A=anc[i];if(!A.length||nd.type==='ch')continue;const P=p>=0&&!nd.turn&&!A.includes(p)?p:i,N=n>=0&&!nodes[n].turn&&!(anc[n]||[]).includes(i)?n:i;if(P===N)continue;shear.push({i,p:P,n:N,A,s:(nd.lean||0)/Math.hypot(nd.up||nd.h,nd.lean||0)})}
  return{src,M,nodes,edges,shear,polys,rows,anc,prevOf,nextOf,closed,kind,centre,oval,base,rim,end,rs:rs<0?-1:1,rowOf};
}

// ---------------------------------------------------------------------------------------------------------------
// 2. FIRST GUESS. Rounds become circles stacked along a centre line; the tilt between two rounds is read from how
//    much taller one side is than the other (first Fourier term), so a trunk starts out already bent.
// ---------------------------------------------------------------------------------------------------------------
const excess=lam=>{ // slope a of a wave whose length is lam times its base: mean of sqrt(1+a^2 cos^2) = lam
  if(!(lam>1))return 0;let lo=0,hi=1;const f=a=>{let s=0;for(let i=0;i<32;i++){const c=Math.cos((i+.5)/32*PI/2);s+=Math.sqrt(1+a*a*c*c)}return s/32};while(f(hi)<lam&&hi<1e3)hi*=2;for(let i=0;i<40;i++){const m=(lo+hi)/2;f(m)<lam?lo=m:hi=m}return(lo+hi)/2};
function guess(g,o){
  const N=g.nodes.length,x=new Float64Array(3*N),rand=(s=>()=>{s=(s*16807)%2147483647;return s/2147483647-.5})(((o.seed||1)*7919)%2147483646+1);
  const th=new Float64Array(N),lift=new Float64Array(N),done=new Uint8Array(N),{nodes,rows,anc}=g,full=o.stuffed;
  const set=(i,a,b,c)=>{x[3*i]=a;x[3*i+1]=b;x[3*i+2]=c;done[i]=1};
  let ruffle=1,maxC=0;
  if(g.closed){
    // frame: O origin, X,Y,Z axes, Y up the piece
    let O=[0,0,0],X=[1,0,0],Y=[0,1,0],Z=[0,0,1],R=0,L=g.oval?(g.oval-1)/2:0;
    const at=(t,r,up,z=0)=>{let a,b;if(L>0){const per=4*L+TAU*r;let s=((t/TAU)%1+1)%1*per;
        if(s<L){a=s;b=r}else if((s-=L)<PI*r){const q=r?s/r:0;a=L+r*Math.sin(q);b=r*Math.cos(q)}else if((s-=PI*r)<2*L){a=L-s;b=-r}else if((s-=2*L)<PI*r){const q=r?s/r:0;a=-L-r*Math.sin(q);b=-r*Math.cos(q)}else{a=s-PI*r-L;b=r}}
      else{a=r*Math.sin(t);b=r*Math.cos(t)}
      return[0,1,2].map(k=>O[k]+X[k]*a+Z[k]*b+Y[k]*(up+z))};
    if(g.centre>=0)set(g.centre,0,0,0);
    if(g.base.length){const n=g.base.length;if(g.oval)g.base.forEach((i,j)=>{th[i]=0;set(i,j-(n-1)/2,0,0);th[i]=Math.PI/2*(j/(n-1)*2-1)*.98});else{let W=0;g.base.forEach(i=>W+=nodes[i].w||1);R=W/TAU;let c=0;g.base.forEach(i=>{th[i]=-(c+.5)/W*TAU;c+=nodes[i].w||1;set(i,...at(th[i],R,0))})}}
    let lastFull=-1;const fullRow=new Uint8Array(rows.length+1);
    rows.forEach((r,k)=>{
      if(g.base.length&&r.st[0]===g.base[0])return void(lastFull=k);
      const tv=r.trav||1,sg=-tv;                       // worked right to left seen from outside
      const S=r.st;let H=S.map(i=>{const A=anc[i];let u=0,m=0;for(const a of A){u+=lift[a];m++}return(m?u/m:0)+(nodes[i].up||nodes[i].h)});
      if(r.kind==='short'){let c=0;S.forEach((i,j)=>{const A=anc[i];let a=0,b=0;for(const q of A){a+=Math.sin(th[q]);b+=Math.cos(th[q])}th[i]=A.length?Math.atan2(a,b)+sg*(nodes[i].lean||0)/Math.max(1,R):(j?th[S[j-1]]:0);lift[i]=H[j];set(i,...at(th[i],Math.max(.5,R),H[j]))});return}
      let W=0;for(const i of S)W+=nodes[i].w;let c=0;const t0=S.map(i=>{const t=(c+nodes[i].w/2)/W*TAU*sg;c+=nodes[i].w;return t});
      let a=0,b=0;S.forEach((i,j)=>{for(const q of anc[i])if(done[q]&&q!==g.centre){a+=Math.sin(th[q]-t0[j]);b+=Math.cos(th[q]-t0[j])}});const of=Math.hypot(a,b)>1e-9?Math.atan2(a,b):0;
      let hm=0,hs=0,hc=0;S.forEach((i,j)=>{th[i]=t0[j]+of;hm+=H[j]/S.length;hs+=2*H[j]*Math.sin(th[i])/S.length;hc+=2*H[j]*Math.cos(th[i])/S.length});
      if(L>0&&W<4*L+2)L=Math.max(0,(W-2)/4);
      let need=(W-4*L)/TAU,rn=need,geo=R+hm,wav=0;
      if(!full&&need>geo*1.0001){rn=geo;if(need>geo*1.03){const lam=need/geo;ruffle=Math.max(ruffle,lam);wav=1;const m=o.waves||3,al=excess(lam);wav=al*rn/m;const sl=Math.min(.95,wav/Math.max(hm,geo*.8));rn=R+hm*Math.sqrt(1-sl*sl)*.9+.05*hm}}
      if(g.end==='gather'&&k===rows.length-1&&full)rn=Math.min(rn,.6);
      const dr=rn-R,dz=full?Math.sqrt(Math.max(hm*hm*.04,hm*hm-dr*dr)):Math.sqrt(Math.max(0,hm*hm-dr*dr));
      let f=Math.hypot(hs,hc)/Math.max(1,(R+rn)/2)*(dz/hm);f=Math.min(1.5,f);
      const turn=q=>{if(!q)return;const n=Math.hypot(hs,hc),u=[0,1,2].map(i=>(X[i]*hs+Z[i]*hc)/n),c=Math.cos(q),s=Math.sin(q),Y1=Y.map((v,i)=>v*c-u[i]*s),rot=v=>{const d=v[0]*u[0]+v[1]*u[1]+v[2]*u[2];return v.map((w,i)=>w-d*u[i]+d*(u[i]*c+Y[i]*s))};X=rot(X);Z=rot(Z);Y=Y1};
      if(f>1e-6)turn(f/2);O=O.map((v,i)=>v+Y[i]*dz);if(f>1e-6)turn(f/2);
      R=rn;S.forEach(i=>{lift[i]=0;set(i,...at(th[i],R,0,wav?wav*Math.sin((o.waves||3)*th[i]):0))});lastFull=k;maxC=Math.max(maxC,W)});
    for(let i=0;i<N;i++)if(!done[i])set(i,O[0]+Y[0]*.2,O[1]+Y[1]*.2,O[2]+Y[2]*.2);
    g.axis=[O,Y];g.th=th}
  else{ // rows: a flat sheet; a wedge of short rows turns the frame in the plane
    let O=[0,0],a=0;const px=new Float64Array(N);const at=(u,v)=>[O[0]+u*Math.cos(a)-v*Math.sin(a),O[1]+u*Math.sin(a)+v*Math.cos(a),0];
    if(g.base.length){let c=0;const W=g.base.reduce((s,i)=>s+(nodes[i].w||1),0),d=-(rows[1]&&rows[0].st[0]===g.base[0]?1:rows[0].trav||1);g.base.forEach(i=>{px[i]=d*(c+(nodes[i].w||1)/2-W/2);c+=nodes[i].w||1;set(i,...at(px[i],0))})}
    rows.forEach((r,k)=>{if(g.base.length&&r.st[0]===g.base[0])return;const S=r.st,sg=-(r.trav||1);let W=0;for(const i of S)W+=nodes[i].w;let c=0,m=0,mean=0;const u0=S.map(i=>{const t=sg*(c+nodes[i].w/2-W/2);c+=nodes[i].w;return t});S.forEach((i,j)=>{for(const q of anc[i])if(done[q]){mean+=px[q]-u0[j];m++}});mean=m?mean/m:0;
      const H=S.map(i=>{const A=anc[i];let u=0,n=0;for(const q of A){u+=lift[q];n++}return(n?u/n:0)+(nodes[i].up||nodes[i].h)});S.forEach((i,j)=>{px[i]=u0[j]+mean});
      if(r.kind==='short'){S.forEach((i,j)=>{lift[i]=H[j];set(i,...at(px[i],H[j]))});return}
      const hm=H.reduce((p,q)=>p+q,0)/S.length;let xy=0,xx=1e-9;S.forEach((i,j)=>{const u=px[i]-mean;xy+=u*(H[j]-hm);xx+=u*u});const f=S.length>2?Math.max(-1.2,Math.min(1.2,xy/xx)):0;
      O=at(mean*0,hm).slice(0,2);a+=f;S.forEach(i=>{lift[i]=0;set(i,...at(px[i],0))})});
    for(let i=0;i<N;i++)if(!done[i])set(i,0,0,0)}
  g.ruffle=ruffle;
  const j=o.jitter==null?.02:o.jitter;for(let i=0;i<3*N;i++)x[i]+=rand()*j;
  return x}

// ---------------------------------------------------------------------------------------------------------------
// 3. ENERGY and its slope
// ---------------------------------------------------------------------------------------------------------------
// tension curve: J-shaped in stretch, soft in squeeze, stiff again when the stitches touch
const CAP=.4; // past 40 % stretch the curve goes on as a straight line, so a wild first guess can't blow up
const law=(e,m)=>{if(e>CAP){const q=(CAP/m.jay)**2,k=1+3*q,d=e-CAP,t=CAP*(1+q);return[.5*CAP*CAP*(1+q/2)+t*d+.5*k*d*d,t+k*d,k]}if(e>0){const q=(e/m.jay)**2;return[.5*e*e*(1+q/2),e*(1+q),1+3*q]}const q=(e/m.jam)**2;return[m.squash*.5*e*e*(1+q/2),m.squash*e*(1+q),m.squash*(1+3*q)]};

function system(g,o){
  const N=g.nodes.length,m=o.mat,tris=[],E=g.edges,ne=E.length;
  const ends=new Set();for(const p of g.polys){const v=p.v;if(p.end)ends.add(tris.length);
    if(v.length===3)tris.push([v[0],v[1],v[2]]);
    else if(v.length===4)tris.push([v[0],v[1],v[2]],[v[0],v[2],v[3]]);
    else{ // zip the two sides of the patch together so triangles stay plump
      let i=0,j=v.length-1;while(j-i>1){if((i+j)&1){tris.push([v[i],v[i+1],v[j]]);i++}else{tris.push([v[i],v[j-1],v[j]]);j--}}}}
  // half edges: hinges for bending, and loops of border
  const he=new Map(),K=N+1,hinges=[],loose=new Set();for(const q of ends){const t=tris[q];for(let k=0;k<3;k++){loose.add(t[k]*K+t[(k+1)%3]);loose.add(t[(k+1)%3]*K+t[k])}}tris.forEach((t,q)=>{for(let k=0;k<3;k++)he.set(t[k]*K+t[(k+1)%3],t[(k+2)%3])});
  const area=i=>{const n=g.nodes[i];return Math.max(.12,.5*(n.up||n.h||.5)*(n.w||1))},rest=new Map();E.forEach(e=>{rest.set(Math.min(e.a,e.b)*K+Math.max(e.a,e.b),e.l)});
  for(const[k,c]of he){const a=Math.floor(k/K),b=k%K;if(a>b)continue;const d=he.get(b*K+a);if(d==null||d===c||loose.has(k))continue; // a gathered end folds freely
    const l=rest.get(a*K+b)||1.2,A=(area(a)+area(b)+area(c)+area(d))/2;hinges.push(a,b,c,d,m.bend*Math.min(3,l*l/A))}
  const nxt=new Map();for(const k of he.keys()){const a=Math.floor(k/K),b=k%K;if(!he.has(b*K+a)){if(!nxt.has(b))nxt.set(b,[]);nxt.get(b).push(a)}} // reversed, so the cap closes the surface
  const loops=[];for(const s of[...nxt.keys()])while(nxt.get(s)&&nxt.get(s).length){const l=[];let q=s,c=0;while(c++<=nxt.size*2){const z=nxt.get(q);if(!z||!z.length)break;l.push(q);q=z.pop();if(q===s)break}if(l.length>2)loops.push(l)}
  // which side is out: tris are wound for the right side; volume sign fixed at the start
  const T=Int32Array.from(tris.flat()),H=Float64Array.from(hinges),ea=Int32Array.from(E.map(e=>e.a)),eb=Int32Array.from(E.map(e=>e.b)),el=Float64Array.from(E.map(e=>e.l)),ek=Float64Array.from(E.map(e=>e.k));
  let A0=0;for(const n of g.nodes)A0+=(n.up||n.h)*n.w;
  const sh=g.shear.map(s=>({...s,k:m.shear*(g.nodes[s.i].up||g.nodes[s.i].h)*g.nodes[s.i].w}));
  const S={N,g,T,H,loops,A0,sign:1,G:o.G,ea,eb,el,ek,ne,sh,V:0,press:o.press,pull:o.pull,evals:0};
  const vol=(x,gv)=>{let V=0;for(let t=0;t<T.length;t+=3){const a=3*T[t],b=3*T[t+1],c=3*T[t+2],ax=x[a],ay=x[a+1],az=x[a+2],bx=x[b],by=x[b+1],bz=x[b+2],cx=x[c],cy=x[c+1],cz=x[c+2];
      const u=by*cz-bz*cy,v=bz*cx-bx*cz,w=bx*cy-by*cx;V+=ax*u+ay*v+az*w;
      if(gv){gv[a]+=u;gv[a+1]+=v;gv[a+2]+=w;gv[b]+=cy*az-cz*ay;gv[b+1]+=cz*ax-cx*az;gv[b+2]+=cx*ay-cy*ax;gv[c]+=ay*bz-az*by;gv[c+1]+=az*bx-ax*bz;gv[c+2]+=ax*by-ay*bx}}
    for(const l of loops){const n=l.length;let cx=0,cy=0,cz=0,sx=0,sy=0,sz=0;for(const i of l){cx+=x[3*i]/n;cy+=x[3*i+1]/n;cz+=x[3*i+2]/n}
      for(let k=0;k<n;k++){const a=3*l[k],b=3*l[(k+1)%n];sx+=x[a+1]*x[b+2]-x[a+2]*x[b+1];sy+=x[a+2]*x[b]-x[a]*x[b+2];sz+=x[a]*x[b+1]-x[a+1]*x[b]}
      V+=cx*sx+cy*sy+cz*sz;
      if(gv)for(let k=0;k<n;k++){const a=3*l[k],p=3*l[(k+n-1)%n],q=3*l[(k+1)%n],dx=x[q]-x[p],dy=x[q+1]-x[p+1],dz=x[q+2]-x[p+2];gv[a]+=dy*cz-dz*cy+sx/n;gv[a+1]+=dz*cx-dx*cz+sy/n;gv[a+2]+=dx*cy-dy*cx+sz/n}}
    return V/6};
  const gv=new Float64Array(3*N);S.vol=vol;
  S.energy=(x,gr)=>{S.evals++;gr.fill(0);let U=0;S.Uel=0;const{jay,jam,squash}=m,j2=1/(jay*jay),i2=1/(jam*jam),[uC,tC,kC]=law(CAP,m);
    for(let k=0;k<ne;k++){const a=3*ea[k],b=3*eb[k],dx=x[a]-x[b],dy=x[a+1]-x[b+1],dz=x[a+2]-x[b+2],L=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9,l=el[k],e=(L-l)/l;let u,t;if(e>CAP){const d=e-CAP;u=uC+tC*d+.5*kC*d*d;t=tC+kC*d}else if(e>0){const q=e*e*j2;u=.5*e*e*(1+q/2);t=e*(1+q)}else{const q=e*e*i2;u=squash*.5*e*e*(1+q/2);t=squash*e*(1+q)}
      U+=ek[k]*l*u;const f=ek[k]*t/L;gr[a]+=f*dx;gr[a+1]+=f*dy;gr[a+2]+=f*dz;gr[b]-=f*dx;gr[b+1]-=f*dy;gr[b+2]-=f*dz}
    // shear: a column leaning along its row
    for(const s of sh){const p=3*s.p,n=3*s.n,i=3*s.i,A=s.A,w=1/A.length;let cx=x[i],cy=x[i+1],cz=x[i+2];for(const a of A){cx-=w*x[3*a];cy-=w*x[3*a+1];cz-=w*x[3*a+2]}const tx=x[n]-x[p],ty=x[n+1]-x[p+1],tz=x[n+2]-x[p+2],lt=Math.sqrt(tx*tx+ty*ty+tz*tz)+.05,lc=Math.sqrt(cx*cx+cy*cy+cz*cz)+.05,d=(tx*cx+ty*cy+tz*cz)/(lt*lc),r=d-s.s;U+=.5*s.k*r*r;const f=s.k*r;
      const gx=f*(tx/(lt*lc)-d*cx/(lc*(lc-.05+1e-9))),gy=f*(ty/(lt*lc)-d*cy/(lc*(lc-.05+1e-9))),gz=f*(tz/(lt*lc)-d*cz/(lc*(lc-.05+1e-9))),q=lt*(lt-.05+1e-9),hx=f*(cx/(lt*lc)-d*tx/q),hy=f*(cy/(lt*lc)-d*ty/q),hz=f*(cz/(lt*lc)-d*tz/q);
      gr[i]+=gx;gr[i+1]+=gy;gr[i+2]+=gz;for(const a of A){gr[3*a]-=w*gx;gr[3*a+1]-=w*gy;gr[3*a+2]-=w*gz}gr[n]+=hx;gr[n+1]+=hy;gr[n+2]+=hz;gr[p]-=hx;gr[p+1]-=hy;gr[p+2]-=hz}
    // bending: B w (1 - cos fold angle)
    for(let k=0;k<H.length;k+=5){const a=3*H[k],b=3*H[k+1],c=3*H[k+2],d=3*H[k+3],kk=H[k+4],ex=x[b]-x[a],ey=x[b+1]-x[a+1],ez=x[b+2]-x[a+2],px=x[c]-x[a],py=x[c+1]-x[a+1],pz=x[c+2]-x[a+2],qx=x[d]-x[a],qy=x[d+1]-x[a+1],qz=x[d+2]-x[a+2];
      const nx=ey*pz-ez*py,ny=ez*px-ex*pz,nz=ex*py-ey*px,mx=qy*ez-qz*ey,my=qz*ex-qx*ez,mz=qx*ey-qy*ex,ln=Math.sqrt(nx*nx+ny*ny+nz*nz+.04),lm=Math.sqrt(mx*mx+my*my+mz*mz+.04),c0=(nx*mx+ny*my+nz*mz+.04)/(ln*lm);U+=kk*(1-c0);
      // slope through the two normals
      const f=-kk/(ln*lm),rn=c0*lm/ln,rm=c0*ln/lm,ux=f*(mx-rn*nx),uy=f*(my-rn*ny),uz=f*(mz-rn*nz),vx=f*(nx-rm*mx),vy=f*(ny-rm*my),vz=f*(nz-rm*mz);
      // n = e x p : dE/de = p x u, dE/dp = u x e ;  m = q x e : dE/dq = e x v, dE/de += v x q
      const gex=py*uz-pz*uy+vy*qz-vz*qy,gey=pz*ux-px*uz+vz*qx-vx*qz,gez=px*uy-py*ux+vx*qy-vy*qx,gpx=uy*ez-uz*ey,gpy=uz*ex-ux*ez,gpz=ux*ey-uy*ex,gqx=ey*vz-ez*vy,gqy=ez*vx-ex*vz,gqz=ex*vy-ey*vx;
      gr[b]+=gex;gr[b+1]+=gey;gr[b+2]+=gez;gr[c]+=gpx;gr[c+1]+=gpy;gr[c+2]+=gpz;gr[d]+=gqx;gr[d+1]+=gqy;gr[d+2]+=gqz;gr[a]-=gex+gpx+gqx;gr[a+1]-=gey+gpy+gqy;gr[a+2]-=gez+gpz+gqz}
    // stuffing: -G A0 ln V. Pressure G A0 / V falls as the piece fills, and is higher in a thin limb than in a fat body,
    // so "firm" means the same tightness of fabric at any size. ln V also makes an inside-out result impossible.
    if(S.G){gv.fill(0);const V=vol(x,gv)*S.sign;S.V=V;if(!(V>1e-6))return Infinity;S.Uel=U;U-=S.G*A0*Math.log(V);const f=-S.G*A0/V*S.sign/6;for(let i=0;i<gr.length;i++)gr[i]+=f*gv[i]}
    if(S.press){const{n,c,t,k}=S.press;for(let i=0;i<N;i++){const d=(x[3*i]-c[0])*n[0]+(x[3*i+1]-c[1])*n[1]+(x[3*i+2]-c[2])*n[2],e=Math.abs(d)-t/2;if(e>0){U+=.5*k*e*e;const f=k*e*Math.sign(d);gr[3*i]+=f*n[0];gr[3*i+1]+=f*n[1];gr[3*i+2]+=f*n[2]}}}
    // pull-thread: a strand that slides through the listed stitches and only resists being longer than L
    if(S.pull)for(const q of S.pull){let L=0;const v=q.v;for(let k=1;k<v.length;k++)L+=Math.hypot(x[3*v[k]]-x[3*v[k-1]],x[3*v[k]+1]-x[3*v[k-1]+1],x[3*v[k]+2]-x[3*v[k-1]+2]);q.now=L;const e=L-q.L;if(e>0){U+=.5*q.k*e*e;for(let k=1;k<v.length;k++){const a=3*v[k],b=3*v[k-1],dx=x[a]-x[b],dy=x[a+1]-x[b+1],dz=x[a+2]-x[b+2],f=q.k*e/(Math.hypot(dx,dy,dz)+1e-9);gr[a]+=f*dx;gr[a+1]+=f*dy;gr[a+2]+=f*dz;gr[b]-=f*dx;gr[b+1]-=f*dy;gr[b+2]-=f*dz}}}
    if(!S.G)S.Uel=U;return U};
  return S}

// ---------------------------------------------------------------------------------------------------------------
// 4. SPARSE STIFFNESS FACTOR used to precondition the search. Cholesky on 3x3 blocks, stitches ordered by nested
//    dissection: cut the fabric in two along a line of stitches, order each half, put the cut last. Little fill-in:
//    about 55 blocks per stitch, against 180 or more for stitches in the order worked.
// ---------------------------------------------------------------------------------------------------------------
function dissect(adj,N){ // returns new place of each node
  const out=[],mark=new Int32Array(N).fill(-1),lev=new Int32Array(N);
  const bfs=(s,set)=>{const Q=[s];lev[s]=0;const me=++stamp;seen[s]=me;for(let k=0;k<Q.length;k++)for(const j of adj[Q[k]])if(mark[j]===set&&seen[j]!==me){seen[j]=me;lev[j]=lev[Q[k]]+1;Q.push(j)}return Q};
  const seen=new Int32Array(N);let stamp=0,names=0;
  const UNEVEN=.4,LEAF=8;              // a cut may not leave one side with more than 70 %
  const go=(nodes,depth)=>{if(!nodes.length)return;if(nodes.length<=LEAF||depth>40){out.push(...nodes);return}
    const set=names++;for(const i of nodes)mark[i]=set;let Q=bfs(nodes[0],set);
    if(Q.length<nodes.length){const got=new Set(Q),rest=nodes.filter(i=>!got.has(i));go(Q,depth+1);go(rest,depth+1);return}
    Q=bfs(Q[Q.length-1],set);Q=bfs(Q[Q.length-1],set);const top=lev[Q[Q.length-1]];if(top<2){out.push(...nodes);return}
    // choose the thinnest level near the middle
    const c=new Int32Array(top+1);for(const i of Q)c[lev[i]]++;let sum=0,best=-1,cost=1e18;for(let l=0;l<=top;l++){const lo=sum,hi=Q.length-sum-c[l];if(l&&l<top){const u=Math.abs(lo-hi)/Q.length,w=c[l]*(1+u)+(u>UNEVEN?1e9*u:0);if(w<cost){cost=w;best=l}}sum+=c[l]}
    const A=[],B=[],C=[];for(const i of Q){const l=lev[i];if(l<best)A.push(i);else if(l>best)B.push(i);else{let t=false;for(const j of adj[i])if(mark[j]===set&&lev[j]>best){t=true;break}(t?C:A).push(i)}}
    go(A,depth+1);go(B,depth+1);out.push(...C)};
  go([...Array(N).keys()],0);const p=new Int32Array(N);out.forEach((v,k)=>p[v]=k);return p}

function factor(S,m){
  const N=S.N,adj=Array.from({length:N},()=>new Set()),join=v=>{for(const a of v)for(const b of v)if(a!==b)adj[a].add(b)};
  for(let k=0;k<S.ne;k++)join([S.ea[k],S.eb[k]]);for(const s of S.sh)join([s.i,s.p,s.n,...s.A]);
  for(let k=0;k<S.H.length;k+=5)join([S.H[k],S.H[k+1],S.H[k+2],S.H[k+3]]);
  const p=dissect(adj,N),inv=new Int32Array(N);p.forEach((v,i)=>inv[v]=i);
  // which blocks of the factor are not zero: each column passes its rows on to its parent
  const col=[],kids=Array.from({length:N},()=>[]);let nb=0;const at=new Int32Array(N+1),tag=new Int32Array(N).fill(-1);
  for(let j=0;j<N;j++){const r=[];tag[j]=j;for(const q of adj[inv[j]]){const i=p[q];if(i>j&&tag[i]!==j){tag[i]=j;r.push(i)}}for(const k of kids[j])for(const i of col[k])if(i>j&&tag[i]!==j){tag[i]=j;r.push(i)}r.sort((a,b)=>a-b);col.push(r);if(r.length)kids[r[0]].push(j);at[j]=nb;nb+=1+r.length}at[N]=nb;
  const ri=new Int32Array(nb);for(let j=0;j<N;j++){ri[at[j]]=j;const c=col[j];for(let k=0;k<c.length;k++)ri[at[j]+1+k]=c[k]}
  const L=new Float64Array(9*nb),y=new Float64Array(3*N);
  // place of block (row of a, column of b); negative when it has to be stored turned over
  const find=(a,b)=>{let i=p[a],j=p[b],t=0;if(i<j){const q=i;i=j;j=q;t=1}let lo=at[j],hi=at[j+1]-1;while(lo<hi){const q=(lo+hi)>>1;if(ri[q]<i)lo=q+1;else hi=q}return t?-9*lo-1:9*lo};
  let seq=null,rec=[],sp=0;const where=(a,b)=>{if(seq)return seq[sp++];const q=find(a,b);rec.push(q);return q}; // the order of adding never changes, so remember the places
  const outer=(a,b,u,v,k)=>{const o=where(a,b);if(o>=0){for(let r=0;r<3;r++)for(let q=0;q<3;q++)L[o+3*r+q]+=k*u[r]*v[q]}else{const O=-o-1;for(let r=0;r<3;r++)for(let q=0;q<3;q++)L[O+3*q+r]+=k*u[r]*v[q]}};
  const block=(a,b,B,k)=>{const o=where(a,b),O=o>=0?o:-o-1;for(let q=0;q<9;q++)L[O+q]+=k*B[q]};
  const B=new Float64Array(9);
  const refill=(x,reg)=>{L.fill(0);sp=0;
    for(let k=0;k<S.ne;k++){const a=S.ea[k],b=S.eb[k];let dx=x[3*a]-x[3*b],dy=x[3*a+1]-x[3*b+1],dz=x[3*a+2]-x[3*b+2];const D=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-6,l=S.el[k],[,t,kt]=law((D-l)/l,m);dx/=D;dy/=D;dz/=D;const K=S.ek[k],g=Math.max(K*t/Math.max(D,.2*l),0)+.004*K,s=K*kt/l-g;
      B[0]=g+s*dx*dx;B[1]=B[3]=s*dx*dy;B[2]=B[6]=s*dx*dz;B[4]=g+s*dy*dy;B[5]=B[7]=s*dy*dz;B[8]=g+s*dz*dz;block(a,a,B,1);block(b,b,B,1);block(a,b,B,-1)}
    for(const s of S.sh){const A=s.A,w=1/A.length;const c=[0,1,2].map(k=>{let v=x[3*s.i+k];for(const a of A)v-=w*x[3*a+k];return v}),t=[0,1,2].map(k=>x[3*s.n+k]-x[3*s.p+k]);const lc=Math.hypot(...c)+.05,lt=Math.hypot(...t)+.05,d=(c[0]*t[0]+c[1]*t[1]+c[2]*t[2])/(lc*lt),gc=t.map((v,k)=>(v/lt-d*c[k]/lc)/lc),gt=c.map((v,k)=>(v/lc-d*t[k]/lt)/lt),W=new Map(),acc=(i,v,z)=>{const q=W.get(i)||[0,0,0];for(let k=0;k<3;k++)q[k]+=z*v[k];W.set(i,q)};acc(s.i,gc,1);for(const a of A)acc(a,gc,-w);acc(s.n,gt,1);acc(s.p,gt,-1);
      const V=[...W];for(let i=0;i<V.length;i++)for(let j=0;j<=i;j++)outer(V[i][0],V[j][0],V[i][1],V[j][1],s.k)}
    // bending: slope of the fold angle at the four corners
    const e=[0,0,0],P=[0,0,0],Q=[0,0,0],G4=[[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
    for(let k=0;k<S.H.length;k+=5){const a=3*S.H[k],b=3*S.H[k+1],c=3*S.H[k+2],d=3*S.H[k+3];for(let q=0;q<3;q++){e[q]=x[b+q]-x[a+q];P[q]=x[c+q]-x[a+q];Q[q]=x[d+q]-x[a+q]}
      const n0=e[1]*P[2]-e[2]*P[1],n1=e[2]*P[0]-e[0]*P[2],n2=e[0]*P[1]-e[1]*P[0],m0=Q[1]*e[2]-Q[2]*e[1],m1=Q[2]*e[0]-Q[0]*e[2],m2=Q[0]*e[1]-Q[1]*e[0],nn=n0*n0+n1*n1+n2*n2+.04,mm=m0*m0+m1*m1+m2*m2+.04,l2=e[0]*e[0]+e[1]*e[1]+e[2]*e[2]+1e-9,le=Math.sqrt(l2),pe=(P[0]*e[0]+P[1]*e[1]+P[2]*e[2])/l2,qe=(Q[0]*e[0]+Q[1]*e[1]+Q[2]*e[2])/l2,gn=G4[2],gm=G4[3];
      gn[0]=n0*le/nn;gn[1]=n1*le/nn;gn[2]=n2*le/nn;gm[0]=m0*le/mm;gm[1]=m1*le/mm;gm[2]=m2*le/mm;for(let q=0;q<3;q++){G4[0][q]=-(1-pe)*gn[q]-(1-qe)*gm[q];G4[1][q]=-pe*gn[q]-qe*gm[q]}
      const kk=S.H[k+4]*Math.max(.15,(n0*m0+n1*m1+n2*m2+.04)/Math.sqrt(nn*mm));for(let i=0;i<4;i++)for(let j=0;j<=i;j++)outer(S.H[k+i],S.H[k+j],G4[i],G4[j],kk)}
    if(!seq){seq=Int32Array.from(rec);rec=null}
    if(S.press){const{n,c,t,k}=S.press;for(let i=0;i<N;i++){const d=(x[3*i]-c[0])*n[0]+(x[3*i+1]-c[1])*n[1]+(x[3*i+2]-c[2])*n[2];if(Math.abs(d)>t/2){const o=9*at[p[i]];for(let r=0;r<3;r++)for(let q=0;q<3;q++)L[o+3*r+q]+=k*n[r]*n[q]}}}
    for(let j=0;j<N;j++){const o=9*at[j];L[o]+=reg+.002;L[o+4]+=reg+.002;L[o+8]+=reg+.002}
    chol()};
  // left-looking: before a column is finished, take away what every earlier column that reaches it has to say
  const pos=new Int32Array(N),head=new Int32Array(N),next=new Int32Array(N),ptr=new Int32Array(N),g=v=>Math.sqrt(v>1e-6?v:1e-6);
  const chol=()=>{head.fill(-1);for(let j=0;j<N;j++){const c0=at[j],c1=at[j+1];for(let q=c0;q<c1;q++)pos[ri[q]]=9*q;
    for(let k=head[j];k>=0;){const nk=next[k],s=ptr[k],e=at[k+1],J=9*s,a=L[J],b=L[J+1],c=L[J+2],d=L[J+3],f=L[J+4],h=L[J+5],u=L[J+6],v=L[J+7],w=L[J+8];
      for(let q=s;q<e;q++){const I=9*q,O=pos[ri[q]],r0=L[I],r1=L[I+1],r2=L[I+2],r3=L[I+3],r4=L[I+4],r5=L[I+5],r6=L[I+6],r7=L[I+7],r8=L[I+8];
        L[O]-=r0*a+r1*b+r2*c;L[O+1]-=r0*d+r1*f+r2*h;L[O+2]-=r0*u+r1*v+r2*w;L[O+3]-=r3*a+r4*b+r5*c;L[O+4]-=r3*d+r4*f+r5*h;L[O+5]-=r3*u+r4*v+r5*w;L[O+6]-=r6*a+r7*b+r8*c;L[O+7]-=r6*d+r7*f+r8*h;L[O+8]-=r6*u+r7*v+r8*w}
      if(s+1<e){ptr[k]=s+1;const r=ri[s+1];next[k]=head[r];head[r]=k}k=nk}
    const D=9*c0,l0=g(L[D]),i0=1/l0,l3=L[D+3]*i0,l6=L[D+6]*i0,l4=g(L[D+4]-l3*l3),i1=1/l4,l7=(L[D+7]-l6*l3)*i1,l8=g(L[D+8]-l6*l6-l7*l7),i2=1/l8;L[D]=l0;L[D+3]=l3;L[D+4]=l4;L[D+6]=l6;L[D+7]=l7;L[D+8]=l8;y[3*j]=i0;y[3*j+1]=i1;y[3*j+2]=i2;
    for(let q=c0+1;q<c1;q++)for(let I=9*q;I<9*q+9;I+=3){const a=L[I]*i0,b=(L[I+1]-a*l3)*i1;L[I]=a;L[I+1]=b;L[I+2]=(L[I+2]-a*l6-b*l7)*i2}
    if(c0+1<c1){ptr[j]=c0+1;const r=ri[c0+1];next[j]=head[r];head[r]=j}}};
  const z=new Float64Array(3*N),solve=(b,out)=>{for(let i=0;i<N;i++){const P=3*p[i];z[P]=b[3*i];z[P+1]=b[3*i+1];z[P+2]=b[3*i+2]}
    for(let j=0;j<N;j++){const D=9*at[j],J=3*j,a=z[J]*=y[J],c=z[J+1]=(z[J+1]-L[D+3]*a)*y[J+1],d=z[J+2]=(z[J+2]-L[D+6]*a-L[D+7]*c)*y[J+2];for(let q=at[j]+1;q<at[j+1];q++){const I=9*q,R=3*ri[q];z[R]-=L[I]*a+L[I+1]*c+L[I+2]*d;z[R+1]-=L[I+3]*a+L[I+4]*c+L[I+5]*d;z[R+2]-=L[I+6]*a+L[I+7]*c+L[I+8]*d}}
    for(let j=N-1;j>=0;j--){const D=9*at[j],J=3*j;let a=z[J],c=z[J+1],d=z[J+2];for(let q=at[j]+1;q<at[j+1];q++){const I=9*q,R=3*ri[q],u=z[R],v=z[R+1],w=z[R+2];a-=L[I]*u+L[I+3]*v+L[I+6]*w;c-=L[I+1]*u+L[I+4]*v+L[I+7]*w;d-=L[I+2]*u+L[I+5]*v+L[I+8]*w}
      d*=y[J+2];c=(c-L[D+7]*d)*y[J+1];a=(a-L[D+3]*c-L[D+6]*d)*y[J];z[J]=a;z[J+1]=c;z[J+2]=d}
    for(let i=0;i<N;i++){const P=3*p[i];out[3*i]=z[P];out[3*i+1]=z[P+1];out[3*i+2]=z[P+2]}};
  return{refill,solve,blocks:nb,flops:col.reduce((a,c)=>a+c.length*c.length/2*27,0)}}

function minimise(S,F,x,o){
  const n=x.length,mem=9,g=new Float64Array(n),gn=new Float64Array(n),xn=new Float64Array(n),d=new Float64Array(n),al=[];let hist=[],U=S.energy(x,g),it=0,since=0,small=0,reg=.02,poor=0,slow=0,Uw=U;
  if(!isFinite(U))return{U,it,ok:false};
    if(!o.keep)F.refill(x,reg);const dot=(a,b)=>{let s=0;for(let i=0;i<n;i++)s+=a[i]*b[i];return s};
  while(it<o.max){it++;
    if(since>=10&&poor>=4||since>=25){F.refill(x,reg);hist=[];since=poor=0}since++;
    d.set(g);for(let k=hist.length-1;k>=0;k--){const h=hist[k],a=al[k]=dot(h.s,d)*h.r;for(let i=0;i<n;i++)d[i]-=a*h.y[i]}
    F.solve(d,d);for(let k=0;k<hist.length;k++){const h=hist[k],b=al[k]-dot(h.y,d)*h.r;for(let i=0;i<n;i++)d[i]+=b*h.s[i]}
    let sl=-dot(g,d);if(!(sl<0)){hist=[];F.solve(g,d);sl=-dot(g,d);if(!(sl<0))break}
    let big=0;for(let i=0;i<n;i++){const a=Math.abs(d[i]);if(a>big)big=a}let t=Math.min(1,1.2/big),Un=Infinity,ok=false;
    for(let q=0;q<22;q++){for(let i=0;i<n;i++)xn[i]=x[i]-t*d[i];Un=S.energy(xn,gn);if(Un<=U+1e-4*t*sl){ok=true;break}t*=isFinite(Un)?Math.max(.15,Math.min(.6,-sl*t/(2*(Un-U-sl*t)||1))):.4}
    if(t<.5)poor++;if(!ok){if(hist.length||since>1){hist=[];since=60;reg*=2;if(reg>50)break;continue}break}
    const s=new Float64Array(n),y=new Float64Array(n);let sy=0,yy=0;for(let i=0;i<n;i++){s[i]=xn[i]-x[i];y[i]=gn[i]-g[i];sy+=s[i]*y[i];yy+=y[i]*y[i]}
    if(sy>1e-10*yy&&sy>0){hist.push({s,y,r:1/sy});if(hist.length>mem)hist.shift()}
    const dU=U-Un;x.set(xn);g.set(gn);U=Un;
    if(big*t<o.tol&&dU<o.tolU*Math.max(1e-3,S.A0)){if(++small>=4)break}else small=0;
    if(it>20&&it-slow>=15){if(Uw-U<o.tolS*(Math.abs(S.Uel)+1e-3*S.A0))break;Uw=U;slow=it}
    if(o.ms&&now()-o.t0>o.ms)break}
  return{U,it,ok:true}}
const now=()=>typeof performance!=='undefined'?performance.now():Date.now();

// ---------------------------------------------------------------------------------------------------------------
// 5. relax()
// opts: stuff 0..1 (default: 1 if the piece is closed at both ends, else 0) | end 'auto'|'gather'|'open'|'sew'
//       press: true or thickness (a tube or bag pressed flat, two layers) | flat: true (one layer blocked flat on a table) | pull:[{ids:[...], length} or {ids, ratio}] | mat:{...}
//       seed, jitter, waves (starting guess only) | maxIter, maxMs
// ---------------------------------------------------------------------------------------------------------------
function relax(graph,table,opts){
  const o0=opts||{},t0=now(),mat={...DEFAULT,...o0.mat},o={...o0,mat};
  const g=mesh(graph,table,o),M=g.M;if(!M)return{pos:new Float64Array(0),t:[],u:[],n:[],faces:[],info:{n:0,ms:0,iterations:0,energy:0,volume:0}};
  // is it a bag that can hold stuffing?
  let want=o.stuff;if(want===true)want=1;if(want===false)want=0;if(want!=null&&!isFinite(+want))want=0;
  if(g.end==='maybe'){let mx=0,c=0;for(const r of g.rows){const n=r.st.length;mx=Math.max(mx,r.kind==='short'?0:n)}g.end=mx>=g.rim.length*1.4?'gather':'open'}
  if(want==null)want=g.end==='gather'||g.end==='sew'?1:0;if(!g.closed)want=0;want=Math.max(0,Math.min(2,+want));
  if(g.end==='gather'){const c=g.nodes.length,n=g.rim.length,r=.3;g.nodes.push({st:-1,h:0,w:0,row:-1,gather:1});const on=new Set(g.rim);
    for(const e of g.edges)if(e.t==='r'&&on.has(e.a)&&on.has(e.b))e.l=Math.max(.15,TAU*r/n);
    for(let j=0;j<n;j++){g.edges.push({a:c,b:g.rim[j],l:r,k:mat.kCol,t:'g'});const v=[g.rim[(j+1)%n],c,g.rim[j]];g.polys.push({v,hole:false,end:1})}}
  if(g.end==='sew'){const n=g.rim.length;for(let j=0;j<n>>1;j++){const a=g.rim[j],b=g.rim[n-1-j];if(a!==b)g.edges.push({a,b,l:.4,k:mat.kCol,t:'x'})}}
  for(const s of o.seam||[]){const f=id=>g.src.findIndex(q=>q.id===id),a=f(s[0]),b=f(s[1]);if(a>=0&&b>=0&&a!==b)g.edges.push({a,b,l:.1,k:1,t:'x'})}
  const bag=g.closed&&(want>0||g.end==='gather'||g.end==='sew'),G=bag?mat.fill*Math.max(want,.04):0;
  const base={mat,G,stuffed:bag};
  const go=(waves,max,tol,x0,old)=>{if(old){const r=minimise(old.S,old.F,x0,{max,tol,tolU:1e-6,tolS:o.tight?1e-6:1e-3,t0,ms:o.maxMs||0,keep:1});return{...old,x:x0,...r,it:r.it+old.it}}const x=x0||guess(g,{...o,waves,stuffed:bag,big:0});if(o.start0&&!x0)o.start0(x,g);
    const S=system(g,base);if(G){let V=S.vol(x);if(V<0){S.sign=-1;V=-V}if(!(V>.05)){// no room at all: puff the guess a little
        let k=0;while(!(Math.abs(S.vol(x))>.05)&&k++<8){for(let i=0;i<x.length;i++)x[i]+=Math.sin(i*12.9898+k)*.3}S.sign=S.vol(x)<0?-1:1;if(!(Math.abs(S.vol(x))>.02))S.G=0}}
    if(o.flat&&!G){const q=g.closed?1:2;S.press={n:[0,1,2].map(k=>k===q?1:0),c:[0,0,0],t:.3,k:1};if(!x0)for(let i=0;i<g.nodes.length;i++)x[3*i+q]*=.05}
    else if(o.press&&g.closed)flatten(g,x,S,o.press===true?2*mat.thick:+o.press||1.7);
    const F=factor(S,mat),r=minimise(S,F,x,{max,tol,tolU:1e-6,tolS:o.tight?1e-6:1e-3,t0,ms:o.maxMs||0});return{x,S,F,...r}};
  const flatten=(g,x,S,t)=>{const a=g.th?g.th[g.rows[0].st[0]]||0:0,n=[Math.cos(a),0,-Math.sin(a)],c=[0,0,0];S.press={n,c,t,k:1};if(o._flat)return;
    // squash the circles so the seam ends up at a side
    for(let i=0;i<g.nodes.length;i++){const p=[x[3*i],x[3*i+1],x[3*i+2]],d=p[0]*n[0]+p[2]*n[2],s=[p[0]-d*n[0],p[2]-d*n[2]],k=Math.abs(d)>t/2?t/2/Math.abs(d):1,r=Math.hypot(p[0],p[2]);const q=k<1?1+.35*(1-k):1.3;x[3*i]=s[0]*q+d*k*n[0];x[3*i+2]=s[1]*q+d*k*n[2]}};
  const N=g.nodes.length,MAX=o.maxIter||600;let best=null,tries=[];
  guess(g,{...o,waves:3,stuffed:bag});
  if(!bag&&g.closed&&g.ruffle>1.03&&!o.waves&&!o.flat&&!o.press){ // a ruffle can settle with many wave counts: try a few, keep the lowest energy
    const m0=waveCount(g);const c=[...new Set([2,.5*m0,.75*m0,m0,1.4*m0].map(v=>Math.max(2,Math.round(v))))].filter(m=>m<=g.rim.length/4+2);
    let R=c.map(m=>({...go(m,20,3e-3),m})).sort((a,b)=>a.U-b.U);R=R.slice(0,2).map(q=>({...go(q.m,50,3e-3,q.x,q),m:q.m})).sort((a,b)=>a.U-b.U).concat(R.slice(2));tries=R.map(q=>[q.m,q.U]);
    const m=R[0].m;best=go(m,MAX,1.5e-3,R[0].x,R[0]);best.m=m}
  else best=go(o.waves,MAX,1.5e-3);
  if(o.pull&&o.pull.length){const f=new Map(g.src.map((s,i)=>[s.id,i]));best.S.pull=o.pull.map(p=>{const v=(p.ids||[]).map(i=>f.get(i)).filter(i=>i!=null);let L=0;for(let k=1;k<v.length;k++)L+=Math.hypot(...[0,1,2].map(c=>best.x[3*v[k]+c]-best.x[3*v[k-1]+c]));return{v,L0:L,goal:p.length>0?p.length:L*(p.ratio>0?p.ratio:1),k:p.k||.5}}).filter(p=>p.v.length>1);
    let it=best.it;for(const s of[.33,.67,1]){best.S.pull.forEach(p=>p.L=p.L0+(p.goal-p.L0)*s);const r=minimise(best.S,best.F,best.x,{max:s<1?80:MAX,tol:1.5e-3,tolU:1e-6,tolS:o.tight?1e-6:1e-3,t0,ms:o.maxMs||0});it+=r.it;best.U=r.U}best.it=it}
  return finish(g,best,tries,want,best.S.G,t0)}
const waveCount=g=>{let R=0,m=2;for(const r of g.rows){if(r.kind==='short')continue;let W=0,h=0;for(const i of r.st){W+=g.nodes[i].w;h+=(g.nodes[i].up||g.nodes[i].h)/r.st.length}const geo=R+h,lam=W/TAU/geo;if(lam>1.03)m=Math.max(m,excess(lam)*geo/(.7*Math.max(h,geo-(g.flatTo||0))));else g.flatTo=geo;R=geo}g.flatTo=0;return m};

// ---- directions at every stitch, and a tidy pose
function finish(g,r,tries,stuff,G,t0){
  const{x,S}=r,M=g.M,N=g.nodes.length,T=S.T,nr=new Float64Array(3*N);let bad=0;for(let i=0;i<3*N;i++)if(!isFinite(x[i])){x[i]=0;bad++}
  for(let t=0;t<T.length;t+=3){const[a,b,c]=[3*T[t],3*T[t+1],3*T[t+2]],ux=x[b]-x[a],uy=x[b+1]-x[a+1],uz=x[b+2]-x[a+2],vx=x[c]-x[a],vy=x[c+1]-x[a+1],vz=x[c+2]-x[a+2],n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];for(const q of[a,b,c])for(let k=0;k<3;k++)nr[q+k]+=n[k]}
  // outward: away from the stuffing if there is any, else the right side of the work
  const sg=G?S.sign:-g.rs;for(let i=0;i<3*N;i++)nr[i]*=sg;
  const kid=Array.from({length:N},()=>[]);g.anc.forEach((A,i)=>A.forEach(a=>kid[a].push(i)));
  const P=i=>[x[3*i],x[3*i+1],x[3*i+2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],un=(a,d)=>{const l=Math.hypot(...a);return l>1e-6?a.map(v=>v/l):d},mean=l=>{const s=[0,0,0];for(const i of l)for(let k=0;k<3;k++)s[k]+=x[3*i+k]/l.length;return s};
  // pose: start at the origin, axis of the first rounds up +y; sheets: first row along x, right side to +z
  let c0,Y,X;if(g.closed){const S0=g.rows[0].st;c0=g.centre>=0?P(g.centre):mean(g.base.length?g.base:S0);const R=g.rows.filter((r,k)=>r.kind!=='short'&&!(g.oval&&!k)).slice(0,3).map(q=>q.st);let a=[0,0,0];for(const l of R){for(let j=0;j<l.length;j++){const q=cr(sub(P(l[j]),mean(l)),sub(P(l[(j+1)%l.length]),mean(l)));for(let k=0;k<3;k++)a[k]-=q[k]}if(l.length>5&&Math.hypot(...a)>3)break}Y=un(a,[0,1,0]);const s=sub(P(S0[0]),c0);X=un(sub(s,Y.map(v=>v*dt(s,Y))),un(cr(Y,[.3,.1,1]),[1,0,0]));X=un(cr(Y,X),[1,0,0])}
  else{const l=g.base.length?g.base:g.rows[0].st,n=[0,0,0];for(let i=0;i<M;i++)for(let k=0;k<3;k++)n[k]+=nr[3*i+k];const Zc=un(n,[0,0,1]);c0=mean(l);const e=sub(P(l[0]),P(l[l.length-1]));X=un(sub(e,Zc.map(v=>v*dt(e,Zc))),[1,0,0]);Y=cr(Zc,X);const up=sub(mean(g.rows[g.rows.length-1].st),c0);if(dt(up,Y)<0){Y=Y.map(v=>-v);X=X.map(v=>-v)}}
  const Z=cr(X,Y),turn=v=>[dt(v,X),dt(v,Y),dt(v,Z)];
  const pos=new Float64Array(3*M),t=new Float64Array(3*M),u=new Float64Array(3*M),n=new Float64Array(3*M),all=new Float64Array(3*N);
  for(let i=0;i<N;i++)all.set(turn(sub(P(i),c0)),3*i);pos.set(all.subarray(0,3*M));
  for(let i=0;i<M;i++){const p=g.prevOf[i],q=g.nextOf[i],nd=g.nodes[i],A=g.anc[i],a=p>=0&&!nd.turn?P(p):P(i),b=q>=0&&!g.nodes[q].turn?P(q):P(i);
    let tt=sub(b,a);const lo=A.length?mean(A):P(i),hi=!A.length&&kid[i].length?mean(kid[i]):P(i);let uu=sub(hi,lo);let nn=un([nr[3*i],nr[3*i+1],nr[3*i+2]],null);
    if(!nn)nn=un(cr(uu,tt),[0,0,1]);tt=un(sub(tt,nn.map(v=>v*dt(tt,nn))),null)||un(cr(nn,uu),un(cr(nn,[.3,.9,.1]),[1,0,0]));uu=un(sub(uu,nn.map(v=>v*dt(uu,nn))),null)||cr(tt,nn);uu=un(sub(uu,tt.map(v=>v*dt(uu,tt))),cr(tt,nn));
    t.set(turn(tt),3*i);u.set(turn(uu),3*i);n.set(turn(nn),3*i)}
  // how stretched is it
  const W=[],onRim=new Set(g.rim);let sr=0,wr=0,sc=0,wc=0,mx=0;for(const e of g.edges){const L=Math.hypot(...sub(P(e.a),P(e.b))),q=(L-e.l)/e.l;if(e.t==='r'){sr+=q*e.k;wr+=e.k}if(e.t==='c'){sc+=q*e.k;wc+=e.k}if((e.t==='r'||e.t==='c')&&!(g.end==='gather'&&onRim.has(e.a)&&(e.t==='c'||onRim.has(e.b)))){mx=Math.max(mx,Math.abs(q));if(e.a<M&&e.b<M)W.push([Math.abs(q),q,e])}}
  const worst=W.sort((a,b)=>b[0]-a[0]).slice(0,5).map(([,q,e])=>({a:g.src[e.a].id,b:g.src[e.b].id,strain:q,along:e.t==='r'?'row':'column'}));
  const f=i=>i<M?g.src[i].id:null;
  return{pos,t,u,n,faces:g.polys.map(p=>({v:p.v,hole:p.hole})),all,ids:g.src.map(s=>s.id),rowsOf:g.rowOf,rim:g.rim.slice(),
    info:{n:M,iterations:r.it,evals:S.evals,energy:r.U,volume:S.T.length?Math.abs(S.vol(x)):0,area:S.A0,stuff,tension:G,strainRow:wr?sr/wr:0,strainCol:wc?sc/wc:0,strainMax:mx,worst,waves:r.m||0,tries,end:g.end,oval:g.oval,open:S.loops.map(l=>l.length),bad,ms:now()-t0}}}

// ---------------------------------------------------------------------------------------------------------------
// 6. FORMULAS you can use without the solver (derived in NOTES.md). Angles in degrees, lengths in stitch widths.
// `type` is a stitch name or {h,w}.
// ---------------------------------------------------------------------------------------------------------------
const DEG=180/PI,sz=(t,table)=>t&&typeof t==='object'?{h:t.h,w:t.w||1}:sizeOf(table,t||'sc');
// stretch e that carries a tension t:  k e (1+(e/jay)^2) (1+e) = t
const stretch=(t,m=DEFAULT)=>{let a=0,b=1;for(let i=0;i<50;i++){const e=(a+b)/2;e*(1+(e/m.jay)**2)*(1+e)*m.kRow<t?a=e:b=e}return(a+b)/2};
const SETTLE=.88;         // short rows lose about an eighth of their ideal bend: the tall patch also bulges. Read off the solver.
const flatIncrease=(type,table)=>{const s=sz(type,table);return TAU*s.h/s.w};
const coneAngle=(inc,type,table)=>{const q=inc/flatIncrease(type,table);return q>=1?180:2*Math.asin(Math.max(0,q))*DEG}; // full angle at the tip
const increaseFor=(angle,type,table)=>flatIncrease(type,table)*Math.sin(Math.max(0,Math.min(180,angle))/2/DEG);
const tipDeficit=(inc,type,table)=>{const s=sz(type,table);return(TAU-inc*s.w/s.h)*DEG};       // Gauss-Bonnet: 0 flat, + cone, - ruffle
const tubeRadius=(n,stuff=0,type)=>n*sz(type).w/TAU*(1+(stuff?stretch(2*DEFAULT.fill*stuff):0));
// {n, extra}: extra = added length on the tall side, over `on` of the n stitches (default half)
const bendRaw=(n,extra,on=n/2,w=1)=>4*extra*Math.sin(PI*Math.max(0,Math.min(n,on))/n)/(n*w)*DEG;
// stacked: no plain round between the pairs. They crowd one spot and squash each other, more so on a thin tube (fitted to the solver for 12 to 24 stitches, 1 to 5 pairs)
const bendAngle=o=>{const s=sz(o.type||'sc'),on=o.on||o.n/2;let a=0;if(o.pairs)a+=SETTLE*bendRaw(o.n,2*o.pairs*s.h,on,s.w)/(o.stacked?1+2.6*(o.pairs-1)/o.n:1);if(o.tallRounds){const t=sz(o.tall||'hdc');a+=.96*bendRaw(o.n,o.tallRounds*(t.h-s.h),on,s.w)}return a};
const shortRowsFor=(angle,n,type)=>{const one=bendAngle({n,pairs:1,type}),p=Math.max(1,Math.round(angle/one));return{pairs:p,over:Math.round(n/2),gives:p*one,exact:angle/one}};
const tallRoundsFor=(angle,n,tall='hdc',low='sc')=>{const one=bendAngle({n,tallRounds:1,tall,type:low}),r=Math.max(1,Math.round(angle/one));return{rounds:r,over:Math.round(n/2),gives:r*one,exact:angle/one}};
// Balls. size(n): how wide a firmly stuffed ball with n stitches at its widest comes out.
const ballSize=(n,stuff=1)=>n/PI*(1+stretch(1.5*DEFAULT.fill*stuff));
const ballFor=(diameter,o={})=>{const s=sz(o.type||'sc'),st=o.stuff==null?1:o.stuff,k=o.step||6,want=diameter*PI/(1+stretch(1.5*DEFAULT.fill*st))/s.w,m=Math.max(1,Math.round(want/k)),n=m*k;
  // usual pattern: +k each round, plain rounds, -k each round. Plain rounds so that pole to pole is half a turn.
  const plain=Math.max(0,Math.round((n*s.w/2-.3)/s.h-(2*m-1)));const usual=[];for(let i=1;i<=m;i++)usual.push(i*k);for(let i=0;i<plain;i++)usual.push(n);for(let i=m-1;i>=1;i--)usual.push(i*k);
  // rounder: stitches follow the circles of latitude, n sin(angle)
  const N=Math.max(3,Math.round((n*s.w/2-.3)/s.h)),round=[];for(let i=1;i<=N;i++)round.push(Math.max(k<6?k:5,Math.round(n*Math.sin(PI*Math.min(1,(i*s.h)/(n*s.w/2))))));
  for(let i=1;i<N;i++)round[i]=Math.max(Math.ceil(round[i-1]/2),Math.min(2*round[i-1],round[i]));
  return{max:n,plain,usual,round,diameter:n*s.w/PI*(1+stretch(1.5*DEFAULT.fill*st))}};
// A ruffle: n1 stitches of height h on an edge of n0 stitches. How many waves, how deep (crest to trough)?
// A flap of height h swings +-p about the edge; its top must be n1 long; least bending energy picks the number of waves.
const ruffle=(n0,n1,type='dc',o={})=>{const s=sz(type),R=o.R||n0*s.w/TAU,h=s.h,he=(h+(o.below||.955))/2,len=(m,p)=>{let S=0;for(let i=0;i<64;i++){const a=(i+.5)/64*TAU,q=p*Math.sin(a),d=p*m*Math.cos(a);S+=Math.hypot(R+h*Math.cos(q),h*d)}return S*TAU/64};let best=null;
  for(let m=2;m<=Math.max(3,n1/4);m++){let a=0,b=2.2;if(len(m,b)<n1*s.w)continue;if(len(m,0)>=n1*s.w)return{waves:0,depth:0,swing:0};for(let i=0;i<40;i++){const p=(a+b)/2;len(m,p)<n1*s.w?a=p:b=p}const E=a*a*(h**3*m**4/(3*R**4)+2*h*m*m/(R*R)+1/he);if(!best||E<best.E)best={waves:m,depth:2*h*Math.sin(Math.min(a,PI/2)),swing:a*DEG,E}}
  return best||{waves:Math.round(n1/4),depth:2*h,swing:120}};
// Flat work W stitches wide, with short rows (out and back) over the first `runs` stitches, e.g. wedgeAngle(12,[4,8]).
// Best straight-line fit through the added heights, times the same settling as in a tube.
const wedgeAngle=(W,runs,type)=>{const s=sz(type||'sc');let xy=0,xx=0;for(let i=0;i<W;i++){const u=(W-1)/2-i;xx+=u*u;for(const r of runs)if(i<r)xy+=u*2*s.h}return SETTLE*xy/xx/s.w*DEG};

const API={relax,MAT:DEFAULT,TABLE,sizeOf,flatIncrease,coneAngle,increaseFor,tipDeficit,tubeRadius,bendRaw,bendAngle,shortRowsFor,tallRoundsFor,ballSize,ballFor,ruffle,wedgeAngle,stretch,SETTLE,
  _:{mesh,system,guess,factor,minimise,law,excess}};
return API;
});
