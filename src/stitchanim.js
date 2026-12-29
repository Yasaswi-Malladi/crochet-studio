// stitchanim: illustrated hook-and-yarn animation.
// The yarn is one continuous strand. Its control points live in 3D (x right, y up, z towards you) and are smoothed with a B-spline,
// so every bend is a curve. It is then drawn flat, in short lengths sorted by depth, so each crossing shows what is really on top.
// Moves: W yarn over before inserting, I insert, Y yarn over and catch, U pull up a loop, Tn pull through n loops, X pull through stitch
// and loop, N next stitch, L go back into the same stitch, C change colour, D long loop at the back, R lay a ring, P pull it closed.
// Units: 1 = one stitch width. The work grows to the left.
const Lab=(()=>{
 const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ez=(t,a=0,b=1)=>{const x=cl((t-a)/(b-a));return x*x*x*(x*(x*6-15)+10)},mx=(a,b,t)=>a+(b-a)*t;
 const A=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],K=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],mix=(a,b,t)=>[mx(a[0],b[0],t),mx(a[1],b[1],t),mx(a[2],b[2],t)],nz=a=>K(a,1/(Math.hypot(...a)||1)),dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mixA=(p,q,t)=>p.map((v,j)=>mix(v,q[j],t));
 const PITCH=.54,CP=Math.cos(PITCH),SP=Math.sin(PITCH),YAW=.1,YR=.1,HR=.13,S0=.5,GAP=.33,DEEP=1.75;
 const HT={ch:0,sl:.22,sc:.95,hdc:1.4,dc:1.9,tr:2.8,bobble:1.5,puff:1.55},LV={dc:[.95],tr:[.95,1.85],bobble:[.8]};
 // ---- where the hook is. p = throat, d = towards the handle, sh = distance from the throat to the fabric, on = how far it is in the fabric ----
 const DW=nz([.97,.05,.16]),work=(x,y)=>({p:[x-S0,y+.46,.04],d:DW,s:S0,sh:0,on:0});
 const DI={front2:nz([.93,-.2,.3]),two:nz([.6,-.1,.79]),back:nz([.66,.2,.72]),post:nz([.96,.02,.28])},dirOf=h=>DI[h.m]||DI.two;
 const into=(h,sh=DEEP)=>{const d=dirOf(h);return{p:A([h.x,h.y,h.z||0],K(d,-sh)),d,s:Math.max(S0,sh+.55),sh,on:1,m:h.m}};
 const mixP=(a,b,t)=>({p:mix(a.p,b.p,t),d:nz(mix(a.d,b.d,t)),s:mx(a.s,b.s,t),sh:mx(a.sh,b.sh,t),on:mx(a.on,b.on,t),m:t<.5&&a.on?a.m:b.m||a.m});
 // how far a point on the shaft is pushed in front of, or behind, the fabric
 const bias=(P,s)=>{const q=s-P.sh;return P.on*(P.m=='post'?.5*(1-2*ez(1-Math.abs(q)/.62)):P.m=='front2'?0:.3*cl(q/.3,-1,1))};
 const frame=P=>{const u=nz(A([0,1,0],K(P.d,-P.d[1])));return[u,cr(P.d,u)]};
 const onShaft=(P,s,r,a)=>{const[u,f]=frame(P),c=A(P.p,K(P.d,s)),q=A(A(c,K(f,Math.cos(a)*r)),K(u,Math.sin(a)*r));q[2]+=bias(P,s);return q};
 // ---- shapes, always 11 control points, so any one can turn smoothly into any other ----
 const RAD=Math.PI/180,HEAD=[128,64,0,-64,-128];
 const loopP=(ft,P,s,pass=1,r=.29)=>{const[u,f]=frame(P),c=A(P.p,K(P.d,s)),g=A(c,K(mix(ft[1],ft[2],.5),-1)),dir=Math.atan2(dt(g,u),dt(g,f)),H=HEAD.map((a,j)=>onShaft(P,s+(.1-.05*j),r,dir+a*RAD));
  const leg=(f0,f1,h,g,z)=>{const a=mix(mix(f0,h,.33),f1,pass),b=mix(mix(f0,h,.66),g||mix(f1,h,.5),pass);b[2]+=z*pass;return[f0,a,b]},R=leg(ft[0],ft[1],H[0],ft.m&&ft.m[0],-.09),L=leg(ft[3],ft[2],H[4],ft.m&&ft.m[1],.09);return[...R,...H,L[2],L[1],L[0]]};
 const wrapP=(P,s,e=1,r=.28,turn=360,w=.16)=>Array.from({length:11},(_,j)=>onShaft(P,s+w*(.5-j/10)*e,r,(232-turn*j/10*e)*RAD));
 const catchP=(P,e=1)=>wrapP(P,.02,e,.235,292,.12);
 const linkP=(F,G,ft,t=.07,bow=0)=>{const e=A(G,K(F,-1)),l=Math.hypot(...e)||1,x=K(e,1/l),q=(k,b,y,z)=>{const o=y+bow*4*k*(1-k);return A(A(F,K(x,l*k+b)),[x[1]*o,-x[0]*o,z])};return[ft[0],ft[1],q(.14,0,.16+t*.5,-.13),q(.55,0,.13+t,-.4),q(1,0,.03+t,-.32),q(1,.27,-.02,0),q(1,0,.01-t,.32),q(.55,0,.1-t,.4),q(.14,0,.13-t*.5,.13),ft[2],ft[3]]};
 const postP=(ft,x,y,b=0,z=0,w=.25)=>{const m=(a,k,o,zz)=>[mx(a[0],x,k)+o+b,mx(a[1],y,k),zz+z],R=ft[1],L=ft[2],zz=mx(R[2],.28,.5);return[ft[0],R,ft.m?ft.m[0]:m(R,.4,Math.min(.08,w),zz),[x+w+b*.6,y-.27,.27+z*.8],[x+w*.85,y-.03,.08+z*.4],[x,y+.06,-.06+z*.3],[x-w*.85,y-.03,.08+z*.4],[x-w+b*.6,y-.27,.27+z*.8],ft.m?ft.m[1]:m(L,.4,-Math.min(.08,w),zz+(w<.1?.05:0)),L,ft[3]]};
 const bandP=(x,y,b=0)=>[[.2,-.1,-.42],[.34,-.12,-.28],[.42,-.12,0],[.36,-.09,.3],[.18,-.03,.5],[0,.02,.54],[-.18,.07,.5],[-.36,.12,.3],[-.42,.13,0],[-.34,.1,-.28],[-.2,.05,-.42]].map(p=>[p[0]+x+b,p[1]+y,p[2]]);
 // feet: where a loop starts and ends. Older end first
 const topFt=(x,y)=>[[x+.05,y-.36,-.2],[x+.05,y-.05,-.07],[x-.02,y-.05,.09],[x-.04,y-.36,-.12]],midFt=(x,y)=>[[x+.1,y-.2,-.24],[x+.09,y-.02,.12],[x-.09,y-.02,.12],[x-.1,y-.2,-.24]];
 const holeFt=h=>h.m=='post'?Object.assign([[h.x-.6,h.y+.24,-.5],[h.x-.02,h.y+.13,-.5],[h.x-.02,h.y-.11,-.5],[h.x-.6,h.y+.02,-.55]],{m:[[h.x+.52,h.y+.22,.95],[h.x+.5,h.y-.02,.98]]}):h.m=='front2'?[[h.x-1.1,h.y+.34,-.42],[h.x+.46,h.y-.04,.62],[h.x+.4,h.y-.22,.64],[h.x-1.15,h.y+.14,-.42]]:h.m=='back'?[[h.x+.1,h.y-.12,-.55],[h.x+.1,h.y+.02,.03],[h.x-.1,h.y+.02,.03],[h.x-.1,h.y-.12,-.55]]:[[h.x+.12,h.y+.02,-.55],[h.x+.11,h.y-.12,h.f||.62],[h.x-.11,h.y-.12,h.f||.62],[h.x-.12,h.y+.02,-.55]];
 const RC=.8,ringEl=R=>Array.from({length:19},(_,j)=>{const a=(58-372*j/18)*RAD;return[Math.cos(a)*R*1.06,-R+Math.sin(a)*R*1.06,.15-.3*j/18]}),endEl=R=>[[2.2,-4.6,.55],[1.45,-2.3,.55],[1.12,-1.35,.5],mix([.98,-.85,.42],ringEl(R)[0],cl(1-R/RC)*.5),mix([.78,-.45,.32],ringEl(R)[0],.35)];
 // ---- a lesson as snapshots ----
 const kindOf=L=>L.k||(L.id in HT?L.id:{chain:'ch',fp:'dc',shell:'dc',ruffle:'dc'}[L.id]||'sc');
 const compile=L=>{const k=kindOf(L),H=HT[k],lv=[...(LV[k]||[]),H],ringy=L.base=='ring',M=L.mode,ops=L.seq.trim().split(/\s+/),LEAN=.35;
  const hs=M=='two'?[{x:0,y:-.24},{x:-1,y:-.24}]:M=='front2'?[{x:0,y:-.1,z:.1,m:M,sh:1},{x:0,y:-.1,z:.1,m:M,sh:2.1}]:M=='back'?[{x:0,y:0,m:M}]:M=='post'?[{x:-.15,y:-.6,m:M,sh:.72}]:M=='layers'?[{x:0,y:-.3,f:1.5,z:.4}]:[{x:0,y:-.24}];
  let id=0,S={els:[],hook:[],pose:work(.65,H),hole:hs[0],col:0,cat:null,lv:0,tx:0,R:RC,old:null,leg:0,off:0};
  const el=(s,k,o)=>({id:id++,k,c:s.col,...o}),get=(s,i)=>s.els.find(e=>e.id==i),put=(s,e)=>({...s,els:s.els.map(x=>x.id==e.id?e:x)}),first=(x,y)=>({k:'loop',ft:topFt(x,y),F:[x,y,0]});
  const shift=(s,f,keep)=>({...s,els:s.els.map(e=>e.k=='ring'?e:{...e,p:e.p&&e.p.map(f),ft:e.ft&&e.ft.map(f),F:e.F&&f(e.F)}).filter(e=>keep||!e.p||e.p[5][0]<5.2),old:s.old&&s.old.map(f)});
  if(ringy)S.pose={p:[.1,1.35,1.2],d:nz([.7,.35,.75]),s:S0,sh:0,on:0};else{const e=el(S,'loop',first(.65,L.bare?0:H));S.els.push(e);S.hook=[e.id];if(L.bare){S.tx=1.5;const f=v=>v;e.ft=topFt(2.1,.27);e.F=[2.1,.27,0];S.pose=work(2.1,.27);S.els=[3,2,1].map(i=>el(S,'fix',{p:linkP([2.1+i,.27,0],[1.1+i,.27,0],topFt(2.1+i,.27))})).concat(S.els)}}
  const topAt=(x)=>[x-LEAN,L.bare?H-.13*x*x:H,0];
  const step=op=>{const s0=S,c=op[0],n=+op.slice(1)||0;let s={...S};
   if(c=='R')s.els=[el(s,'ring',{}),...s.els];
   if(c=='I'){s.hole=s.lead&&M=='front2'?{x:0,y:-.24}:hs[n]||hs[0];s.pose=into(s.hole,s.hole.sh)}
   if(c=='W'){const e=el(s,'wrap',{});s={...s,els:[...s.els,e],hook:[...s.hook,e.id]}}
   if(c=='Y'){const e=el(s,'catch',{});s={...s,els:[...s.els,e],cat:e.id}}
   if(c=='U'){const e=get(s,s.cat),h=s.hole;s=put(s,{...e,k:'loop',ft:holeFt(h),h});const tp=topAt(s.tx);s={...s,hook:[...s.hook,e.id],cat:null,pose:work(mx(h.x,tp[0]+.2,.6),Math.max(tp[1],L.bare?1:0))}}
   if(c=='X'){const e=get(s,s.cat),l=get(s,s.hook[0]),G=topAt(0),h=s.hole;s=put(s,{id:l.id,c:l.c,k:'fix',p:linkP(l.F,G,l.ft)});const a=holeFt(h);s=put(s,{...e,k:'loop',F:G,ft:[a[0],[G[0]+.12,G[1]-.12,.02],[G[0]-.02,G[1]-.1,.16],a[3]]});s={...s,hook:[e.id],cat:null,pose:work(G[0],G[1])}}
   if(c=='T'){const e=get(s,s.cat),rm=s.hook.slice(-n),keep=s.hook.slice(0,-n),fin=!keep.length,ch=L.base=='none'||(ringy&&s.els.filter(q=>q.k!='ring').length==2),dx=s.lead?0:M=='two'?-.5:M=='front2'?-.25:0,G=ch?(ringy?[0,.42,0]:[-.35,0,0]):fin?topAt(s.tx+dx):null,y=fin?G[1]:lv[s.lv],xt=fin?G[0]+.2:mx(s.hole.x,s.tx,y/H),many=n>5;
    rm.forEach((i,j)=>{const q=get(s,i),part=L.spread&&!fin?s.leg-2:0;let p;if(q.F&&!(ringy&&ch))p=linkP(q.F,G,q.ft,.07,ringy?.2:0);else if(q.k=='wrap'&&!many)p=bandP(mx(s.hole.x,xt,.75),y-.42,part*.15);else{const tw=M=='two'&&!s.lead&&q.ft?(q.ft[1][0]>-.5?.15:-.15):0,u=j-(n-1)/2,b=many?u*(n>6?.115:.09):part*.07,z=many?.34-u*u*.022-j*.006:part||L.spread&&!fin?.22-Math.abs(part)*.05:0;p=q.k=='wrap'?postP(holeFt(s.hole),xt+b*.3,y,b*1.5,z,.05):postP(q.ft,xt+tw+(many?b*.4:part*.16),y,many?b*1.5:b||q.b||0,many||b?z:q.z||0,many?(n>6?.05:.12):tw?.14:ringy&&ch?.2:.25)}s=put(s,{id:q.id,c:q.c,k:'fix',p})});
    const j=s.leg,b=L.spread&&!fin?(j-2)*.16:0;s=put(s,fin?{...e,k:'loop',F:G,ft:topFt(G[0],G[1])}:{...e,k:'loop',ft:midFt(xt+b,y),b,z:L.spread?.2:0});
    const N_=fin?G:[mx(s.hole.x,topAt(s.tx)[0]+.2,.6),topAt(s.tx)[1]];s={...s,hook:[...keep,e.id],cat:null,lv:fin||L.spread?0:s.lv+1,leg:L.spread&&!fin?j+1:0,pose:work(N_[0],Math.max(N_[1],0)),rm}}
   if(c=='T'&&s.old&&s.old[1][2]>0){const x=s.hole.x;s.old=[[x-.3,-.5,-.62],[x+.02,-1.2,-.7],[x+.25,-2,-.7],[x+.3,-2.8,-.7]]}
   if(c=='N'){if(ringy){const a=-60*RAD,f=p=>{const y=p[1]+s.R;return[p[0]*Math.cos(a)-y*Math.sin(a),p[0]*Math.sin(a)+y*Math.cos(a)-s.R,p[2]]};s=shift(s,f,1);s.pose=work(.55,H-.1);s.rot=1}else{s=shift(s,p=>A(p,[1,0,0]));s.pose={...s.pose,p:A(s.pose.p,[1,0,0])};s.mv=1;if(M=='two'||M=='front2')s.pose=S.pose}s.tx=0;s.lv=0}
   if(c=='L'){if(L.bare)s.tx-=.75;else{s=shift(s,p=>[p[0]+.5*cl(p[1]/H,0,1.1),p[1],p[2]]);s.tx=-.5;s.pose={...s.pose,p:A(s.pose.p,[.5,0,0])}}s.lv=0}
   if(c=='C'){s.col=1;s.cut=s.els[s.els.length-1].id;const x=s.hole.x;s.old=[[x-.5,.42,-.1],[x-.95,.1,.6],[x-1.12,-1,.75],[x-1.1,-2.8,.75]]}
   if(c=='D'){const x=s.hole.x,e=el(s,'fix',{long:1,p:[[.15,-.3,-.6],[.26,-.7,-.7],[.34,-1.1,-.8],[.36,-1.5,-.85],[.24,-1.8,-.9],[0,-1.92,-.9],[-.24,-1.8,-.9],[-.36,-1.5,-.85],[-.34,-1.1,-.8],[-.26,-.7,-.7],[-.15,-.3,-.6]].map(p=>[p[0]+x,p[1],p[2]])});s.els=[...s.els,e]}
   if(c=='P'){const R=n/100,d=s.R-R,f=p=>{const y=p[1]+s.R,r=Math.hypot(p[0],y)||1,k=(r-d*cl(r/s.R))/r;return[p[0]*k,y*k-s.R,p[2]]};s=shift(s,f,1);s.Rc=s.R;s.R=R;s.pose={...s.pose,p:A(s.pose.p,[0,-d,0])}}
   S={...s,mv:0,rot:0,rm:null};return{op,s0,s1:s,n:s.hook.length}};
  S.lead=ringy?0:1;if(!ringy)for(let i=0;i<(L.bare?0:4);i++)(L.lead||L.seq).trim().split(/\s+/).filter(o=>o[0]!='C').forEach(step);
  S={...S,lead:0};return{F:ops.map(step),k,H,ringy}};
 // ---- the control points at one moment of one move ----
 const DUR={W:1.4,Y:1.35,I:1.25,U:1.7,T:2.2,X:2.3,N:.8,L:.8,C:1.3,D:1.4,R:1.7,P:1.5};
 const slot=(s,i)=>{const N=s.hook.length;return Math.min(GAP,2/Math.max(1,N-1))*(N-1-s.hook.indexOf(i))};
 const still=(e,s,P)=>e.k=='fix'?e.p:e.k=='ring'?[...endEl(s.R),...ringEl(s.R).map(p=>[p[0],p[1]-((s.Rc||s.R)-s.R),p[2]])]:e.k=='wrap'?wrapP(P,P.s+slot(s,e.id)):e.k=='catch'?catchP(P):loopP(e.ft,P,P.s+slot(s,e.id));
 const moment=(L,f,t)=>{const{op,s0,s1}=f,c=op[0],n=+op.slice(1)||1,a=s0.pose,b=s1.pose,h=s1.hole;let P=mixP(a,b,ez(t)),D=0;
  if(c=='I'&&!(a.on&&a.m=='front2')){const m={...into(h,-.55),s:S0+.05};if(t<.5){P=mixP(a,m,ez(t,0,.5));P.m=h.m}else{const q=ez(t,.5,1);P={...into(h,mx(-.55,b.sh,q)),s:mx(-.55,b.sh,q)+mx(1.1,b.s-b.sh,q)}}}
  if(c=='U'){const m={...into(h,-.75),s:S0};if(t<.52){const q=ez(t,0,.52),z=mx(a.sh,-.75,q);P={...into(h,z),s:z+mx(a.s-a.sh,S0+.75,q)}}else P=mixP(m,b,ez(t,.5,1))}
  if(c=='T'||c=='X'){if(c=='X'){D=2.6;const q=ez(t,0,.55);P=t<.55?{...a,p:A(a.p,K(a.d,D*q)),sh:a.sh-D*q}:mixP({...a,p:A(a.p,K(a.d,D)),sh:a.sh-D},b,ez(t,.55,1))}else{D=a.s+Math.min(GAP,2/Math.max(1,s0.hook.length-1))*(n-1)+.5;P=t<.52?{...a,p:A(a.p,K(a.d,D*ez(t,0,.52)))}:mixP({...a,p:A(a.p,K(a.d,D))},b,ez(t,.5,1))}}
  if(c=='W'||c=='Y')P={...P,p:A(P.p,[0,.05*Math.sin(t*Math.PI),0])};
  const old={};s0.els.forEach(e=>old[e.id]=e);const E=[],set=ez(t,.46,.96);
  for(const e of s1.els){const o=old[e.id];let p,live=0;
   if(!o){if(e.k=='catch'){p=catchP(P,ez(t,.04,.94));live=ez(t,0,.32)}else if(e.k=='wrap'){const q=ez(t,.04,.75);p=wrapP(P,mx(.05,P.s,ez(t,.55,1)),q,mx(.23,.28,q));live=ez(t,0,.32)}else if(e.k=='ring'){const q=t;p=still(e,s1,P).map((v,j)=>mix([1.9-3.9*j/23,-.95+.12*Math.sin(j*.8),.1],v,ez(q,j/40,.45+j/44)))}else{const st=[h.x-.1,-.25,-.55];p=e.p.map(v=>mix(st,v,ez(t,.05,.95)))}}
   else if(o.k=='ring')p=still({k:'ring'},{R:mx(s0.R,s1.R,ez(t)),Rc:s1.Rc},P);
   else if(o.k=='fix')p=mixA(o.p,e.p,c=='N'&&s1.rot?0:ez(t)),p=s1.rot?rotA(o.p,s0.R,ez(t)):p;
   else if(e.k=='fix')p=mixA(still(o,s0,a),e.p,set);
   else if(o.k=='catch'&&e.k=='loop'){live=1-ez(t,.6,1);
     if(c=='U'){const out=ez((.15-P.sh)/.6),q=ez(t,.02,.3),s=mx(.03,P.s+slot(s1,e.id),ez(t,.55,1));p=mixA(catchP(P),loopP(e.ft,P,s,out,mx(.235,.29,ez(t,.5,1))),q);if(t>=.52)p=loopP(e.ft,P,s,1,mx(.235,.29,ez(t,.5,1)))}
     else{const w=onShaft(a,.1,0,0),q=ez(t,.02,.25),s=mx(.03,P.s+slot(s1,e.id),set),r=mx(.235,.29,set),fa=c=='X'?holeFt(s0.hole):[A(w,[0,.02,-.16]),w,w,A(w,[-.05,-.12,.1])],ps=c=='X'?ez((.15-P.sh)/.6)*(1-set):0,ft=fa.map((v,j)=>mix(v,e.ft[j],set));p=mixA(catchP(P),loopP(ft,P,s,Math.max(ps,set),r),q)}}
   else if(c=='T'){const k=ez(t,.5,1);p=o.k=='wrap'?wrapP(P,mx(a.s+slot(s0,e.id)-(t<.52?D*ez(t,0,.52):D),b.s+slot(s1,e.id),k)):loopP(o.ft,P,mx(a.s+slot(s0,e.id)-(t<.52?D*ez(t,0,.52):D),b.s+slot(s1,e.id),k))}
   else{const s=mx(slot(s0,e.id),slot(s1,e.id),c=='W'?ez(t,.45,.9):ez(t))+P.s,rt=s1.rot;p=e.k=='wrap'?wrapP(P,s):loopP(rt?rotA(o.ft,s0.R,ez(t)):o.ft===e.ft?e.ft:mixA(o.ft,e.ft,ez(t)),P,s)}
   E.push({p,c:e.c,live,e})}
  // the strand to the ball, held behind the work by the left hand
  const top=Math.max(P.p[1],-.1),sw=c=='W'||c=='Y'?t:0,arc=Math.sin(Math.PI*ez(sw,.04,.94)),G0=[P.p[0]-1.75,top-.02,-.55],G=A(G0,[.35*arc,.75*arc,1.45*arc]);
  const tailOf=(end,e,G)=>{const q=[mix(end,G,.34),mix(end,G,.7),G,A(G,[-1.4,-.1,-.05]),A(G,[-3,-.05,-.05]),A(G,[-4.4,0,-.05])];q[0][1]-=.05;if(e&&e.k=='wrap'&&P.on)q[0]=mix(q[0],[P.p[0]+.95,.42,.12],P.on);return q};
  const N=E.length,lastE=E[N-1],prev=E[N-2],via=[],pe=prev?prev.p[prev.p.length-1]:null;
  // new yarn is taken from the resting strand, so it lifts off it instead of jumping to the hook
  if(lastE&&!old[lastE.e.id]&&pe&&c!='R'){const q=ez(t,0,.42),T=tailOf(pe,prev.e,G0),path=[pe,T[0],T[1]],on=u=>u<.5?mix(path[0],path[1],u*2):mix(path[1],path[2],u*2-1),wr=prev.e.k=='wrap'&&P.on;lastE.p=lastE.p.map((v,j)=>mix(on(.3+.07*j),v,q));
   if(P.on&&lastE.e.k=='catch')via.push(mix(on(.2),wr?mix(mix(pe,lastE.p[0],.5),[P.p[0]+.95,.42,.12],P.on):A(mix(pe,lastE.p[0],.55),[0,.1,-.42]),q))}
  else if(P.on&&lastE&&lastE.e.k=='loop'&&s0.cat==lastE.e.id&&pe){const wr=prev.e.k=='wrap',q=P.on*(1-ez(t,.3,.6));via.push(mix(mix(pe,lastE.p[0],.5),wr?[P.p[0]+.95,.42,.12]:A(mix(pe,lastE.p[0],.55),[0,.1,-.42]),q))}
  const end=lastE?lastE.p[lastE.p.length-1]:[0,0,0];let tail=tailOf(end,lastE&&lastE.e,G);
  if(c=='R'){const lay=ez(t,.45,1);tail=tail.map((v,j)=>mix([end[0]-.5*j-.4,end[1]+.03*j,.1],v,lay))}
  return{P,E,tail,via,G,end,f,t,h}};
 const rotA=(ps,R,q)=>{const a=-60*RAD*q;return ps.map(p=>{const y=p[1]+R;return[p[0]*Math.cos(a)-y*Math.sin(a),p[0]*Math.sin(a)+y*Math.cos(a)-R,p[2]]})};
 // ---- drawing ----
 const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),rgb=a=>'rgb('+a.map(v=>Math.round(v)).join()+')',INK=[38,30,74],WHITE=[255,255,255],tones={};
 const tone=(c,l)=>{const k=c+Math.round(l*14);if(tones[k])return tones[k];const q=Math.round(l*14)/14,b=mix(hex(c),mix(hex(c),WHITE,.34),q);return tones[k]={o:rgb(mix(b,INK,.68)),d:rgb(mix(b,INK,.2)),f:rgb(mix(b,WHITE,.06)),l:rgb(mix(b,WHITE,.5)),t:rgb(mix(b,INK,.3))}};
 const fogs=new Map(),fog=(T,q)=>{const k=T.f+Math.round(q*20);if(!fogs.has(k)){const m=v=>rgb(mix(v.match(/\d+/g).map(Number),[96,72,132],Math.round(q*20)/20));fogs.set(k,{o:m(T.o),d:m(T.d),f:m(T.f),l:m(T.l),t:m(T.t)})}return fogs.get(k)};
 const proj=p=>[p[0]+p[2]*YAW,-(p[1]*CP-p[2]*SP),p[2]*CP+p[1]*SP,p[2]];
 // one smooth strand -> short lengths, each with its own depth. cs = tone for each control point
 const strand=(out,ps,cs,m,o={})=>{const N=ps.length,q=ps.map(proj),pt=[],SUB=m?4:6,get=i=>q[cl(i,0,N-1)];for(let i=0;i<N-1;i++)for(let k=0;k<SUB;k++){const t=k/SUB,u=1-t,a=u*u*u/6,b=(3*t*t*t-6*t*t+4)/6,c=(-3*t*t*t+3*t*t+3*t+1)/6,d=t*t*t/6,A0=get(i-1),B=get(i),C=get(i+1),E=get(i+2);pt.push([a*A0[0]+b*B[0]+c*C[0]+d*E[0],a*A0[1]+b*B[1]+c*C[1]+d*E[1],a*A0[2]+b*B[2]+c*C[2]+d*E[2],a*A0[3]+b*B[3]+c*C[3]+d*E[3]])}
  // light falls from the top left: the lit side of the strand follows its bends
  const w=2*YR,hi=[[],[]];pt.forEach((p,i)=>{const A0=pt[Math.max(0,i-1)],B=pt[Math.min(pt.length-1,i+1)],x=B[0]-A0[0],y=B[1]-A0[1],L=Math.hypot(x,y)||1,nx=-y/L,ny=x/L,k=nx*-.45+ny*-.89;hi[0].push([p[0]+nx*k*w*.07,p[1]+ny*k*w*.07]);hi[1].push([p[0]+nx*k*w*.25,p[1]+ny*k*w*.25])});
  const st=m?4:3;for(let i=0;i<pt.length-1;i+=st){const e=Math.min(pt.length-1,i+st);let x=0;for(let j=i;j<=e;j++)x+=pt[j][3];const xs=pt[i][0];if(xs<-6||xs>6)continue;out.push({z:x/(e-i+1)+(o.dz||0),pt,hi,i,e,T:cs[Math.floor(i/SUB)],m,fog:m?cl((-.3-pt[i][3])*1.3,0,.42):0})}};
 const path=(c,p,a,b)=>{c.beginPath();c.moveTo(p[a][0],p[a][1]);for(let i=a+1;i<b;i++){const n=p[i+1];c.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+n[0])/2,(p[i][1]+n[1])/2)}c.lineTo(p[b][0],p[b][1])};
 const paint=(c,s,w,line)=>{const{pt,i,e}=s,T=s.fog>.04?fog(s.T,s.fog):s.T,n=pt.length-1,a=Math.max(0,i-2),b=Math.min(n,e+2),hi=s.hi;c.lineCap='butt';c.lineJoin='round';
  // a soft shadow, only on what is already underneath
  c.globalCompositeOperation='source-atop';c.strokeStyle='rgba(38,28,82,.15)';c.lineWidth=w+line*6;path(c,pt,i,e);c.stroke();c.globalCompositeOperation='source-over';
  c.strokeStyle=T.o;c.lineWidth=w+line*2;path(c,pt,Math.max(0,i-1),Math.min(n,e+1));c.stroke();
  c.strokeStyle=T.d;c.lineWidth=w;path(c,pt,a,b);c.stroke();
  c.strokeStyle=T.f;c.lineWidth=w*.76;path(c,hi[0],a,b);c.stroke();
  // the twist of the yarn
  c.strokeStyle=T.t;c.globalAlpha=.34;c.lineWidth=line*.7;c.beginPath();for(let k=Math.ceil((a+.5)/2)*2;k<b;k+=2){const p=pt[k],q=pt[k+1]||p,L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(!L)continue;const x=(q[0]-p[0])/L,y=(q[1]-p[1])/L,r=w*.36;c.moveTo(p[0]-y*r-x*r*.5,p[1]+x*r-y*r*.5);c.quadraticCurveTo(p[0]+x*r*.12,p[1]+y*r*.12,p[0]+y*r+x*r*.5,p[1]-x*r+y*r*.5)}c.stroke();c.globalAlpha=1;
  c.strokeStyle=T.l;c.lineWidth=w*.16;path(c,hi[1],a,b);c.stroke()};
 // hook, tip to the left, throat at 0,0, in stitch widths
 const hookArt=(c,l)=>{const g=c.createLinearGradient(0,-HR,0,HR);g.addColorStop(0,'#c9cbdc');g.addColorStop(.25,'#ffffff');g.addColorStop(.6,'#d5d7e5');g.addColorStop(1,'#9698b4');c.lineJoin='round';c.beginPath();c.moveTo(-.44,.01);c.bezierCurveTo(-.44,-.12,-.28,-.17,-.12,-.165);c.bezierCurveTo(.05,-.16,.2,-HR,.4,-HR);c.lineTo(3.1,-HR);c.lineTo(3.1,HR);c.lineTo(.52,HR);c.bezierCurveTo(.36,HR,.3,.03,.16,0);c.bezierCurveTo(.04,-.02,.0,.06,-.06,.13);c.bezierCurveTo(-.13,.2,-.44,.17,-.44,.01);c.closePath();c.fillStyle=g;c.fill();c.strokeStyle='#4f4c6e';c.lineWidth=l;c.stroke();
  const h=c.createLinearGradient(0,-.25,0,.25);h.addColorStop(0,'#f2688f');h.addColorStop(.35,'#ff8fb0');h.addColorStop(.7,'#dc3d6d');h.addColorStop(1,'#a8234f');c.beginPath();c.moveTo(3,-.16);c.bezierCurveTo(3.15,-.24,3.3,-.25,3.5,-.25);c.lineTo(9,-.25);c.lineTo(9,.25);c.lineTo(3.5,.25);c.bezierCurveTo(3.3,.25,3.15,.24,3,.16);c.closePath();c.fillStyle=h;c.fill();c.strokeStyle='#6d1a3e';c.stroke()};
 const make=(L,cols=['#f2a0b4','#4a8fe0','#ffbf3d'])=>{const Q=compile(L),F=Q.F,rowC=cols[0],Cc=[cols[1],cols[2]],EXTRA='#86cfa6';
  // the row underneath: the same stitches, already finished
  const row=(y,x0,z,tilt)=>{const e=[];for(let i=5;i>=-5;i--){const F0=[i+.5+x0,y-.04,0],G=[i-.5+x0,y-.04,0],h={x:i-.3+x0,y:y-1.14},T=holeFt(h);e.push(...postP([T[0],T[1],T[2],T[3]],i-.3+x0,y-.1,0,-.03));e.push(...linkP(G,[i-1.5+x0,y-.04,0],topFt(G[0],G[1]),tilt))}return e.map(p=>[p[0],p[1],p[2]+z])};
  const tilt=L.mode=='back'?.13:.07,base=L.base=='row'?(L.mode=='layers'?[[row(0,0,-.12,tilt),rowC],[row(-.06,.0,.66,tilt),EXTRA]]:[[row(0,0,0,tilt),rowC],[row(-.98,-.3,-.02,tilt),rowC]]):[];
  const UN=Math.min(L.base=='none'?160:132,470/(Q.H+(Q.ringy?3.1:1.75))),X0=Q.ringy?.46:.44,Y0=Q.ringy?.42:L.base=='none'?.56:null;
  const draw=(i,t,cv,view={})=>{const D=Math.min(2,window.devicePixelRatio||1),w=Math.round(cv.clientWidth*D)||760,h=Math.round(w*(view.ratio||.72));if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}
   const c=cv.getContext('2d'),f=F[i],m=moment(L,f,t),P=m.P,sc=Math.min(h/547,w/760*1.3),U=UN*sc,ox=w*X0,topY=Q.H+1.02,oy=Y0?h*Y0:h/2+(topY*CP-1.15)*U/2+U*.1;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
   const G=(view.left?-1:1),items=[],Y=2*YR,line=.024,move=f.s1.mv?ez(t)-0:0;
   const see=L.id=='loop';
   if(base.length){const o=[];base.forEach(([p,col],b)=>{if(L.mode=='front2'&&!b){const k0=i?1:ez(t,.45,.85),k1=i>1?1:i?ez(t,.3,.9):0;p=p.map((v,j)=>{const c=5-Math.floor(j/22),n=j%22-11,k=(c==1?k0*.12:c==0?k1*.4:0)*({7:.8,8:1,9:.35}[n]||0);return k?[v[0],v[1]+k,v[2]+.05]:v})}const T=tone(col,b==1&&L.mode!='layers'?.35:0);strand(o,p.map(v=>[v[0]+move,v[1],v[2]]),p.map(()=>T),1)});if(see)items.base=o;else items.push(...o)}
   // yarn, split where the colour changes
   {let ps=[],cs=[];const E=m.E,OL=f.s1.old&&(f.s0.old&&f.op[0]!='C'?mixA(f.s0.old,f.s1.old,ez(t)):f.s1.old),flush=()=>{if(ps.length>1)strand(items,ps,cs);ps=[];cs=[]};
    E.forEach((e,j)=>{if(j==E.length-1&&m.via.length){m.via.forEach(v=>{ps.push(v);cs.push(tone(Cc[e.c],1))})}
     if(j&&e.c!=E[j-1].c){const z=OL||[],a=ps[ps.length-1];z.forEach(v=>{ps.push(v);cs.push(cs[cs.length-1])});flush();[[.25,-1.1,-.75],[.12,-.6,-.7]].forEach(v=>{ps.push(A(a,v));cs.push(tone(Cc[e.c],0))})}
     e.p.forEach(v=>{ps.push(v);cs.push(tone(Cc[e.c],e.live))})});
    const col=f.s1.col,last=E.length?E[E.length-1]:null;if(last&&last.c!=col&&OL){const q=f.op[0]=='C'?ez(t,0,.6):1;m.tail.slice(0,4).forEach((v,j)=>{ps.push(mix(v,OL[j],q));cs.push(tone(Cc[last.c],0))});flush();const k=f.op[0]=='C'?ez(t,.35,1):1,s=[-.95,.1,-.55];if(k>0)[[s[0]+.55,-.9,-.75],[s[0]+.35,-.35,-.7],...m.tail].forEach((v,j)=>{ps.push(A(v,[-3*(1-k),.8*(1-k),0]));cs.push(tone(Cc[col],1))});flush()}
    else{const l0=last?last.live:1;m.tail.forEach((v,j)=>{ps.push(v);cs.push(tone(Cc[col],Math.max(l0,cl(j/3.2))))});flush()}}
   // hook, cut into short lengths
   const hk=(p=>{const a=proj(P.p),b=proj(A(P.p,P.d));return{a,x:b[0]-a[0],y:b[1]-a[1]}})(),kl=Math.hypot(hk.x,hk.y)||1,ux=hk.x/kl,uy=hk.y/kl;
   for(let s=-.5;s<8;s+=s<3?.13:1){const n=s<3?.13:1,q=A(P.p,K(P.d,s+n/2));q[2]+=bias(P,s+n/2);items.push({z:q[2],hook:[s,n]})}
   const view0=k=>c.setTransform(G*U,0,0,U,view.left?w-ox:ox,oy),one=s=>{if(!s.hook){paint(c,s,Y,line);return}c.save();c.transform(ux*kl,uy*kl,-uy,ux,hk.a[0],hk.a[1]);c.beginPath();c.rect(s.hook[0]-.012,-1,s.hook[1]+.024,2);c.clip();if(s.hook[0]<3.2){c.globalCompositeOperation='source-atop';c.fillStyle='rgba(38,28,82,.16)';c.fillRect(s.hook[0],HR,s.hook[1],.09);c.globalCompositeOperation='source-over'}hookArt(c,line*1.1);c.restore()};
   view0();items.sort((a,b)=>a.z-b.z);
   if(see){items.filter(s=>s.z<-.05).forEach(one);const o=draw.o=draw.o||document.createElement('canvas');o.width=w;o.height=h;const q=o.getContext('2d');q.setTransform(c.getTransform());items.base.sort((a,b)=>a.z-b.z).forEach(s=>paint(q,s,Y,line));c.setTransform(1,0,0,1,0,0);c.globalAlpha=.42;c.drawImage(o,0,0);c.globalAlpha=1;view0();items.filter(s=>s.z>=-.05).forEach(one)}else items.forEach(one);
   c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='destination-in';let g=c.createLinearGradient(0,0,w,0);[[0,0],[.1,1],[.9,1],[1,0]].forEach(([a,b])=>g.addColorStop(a,`rgba(0,0,0,${b})`));c.fillStyle=g;c.fillRect(0,0,w,h);g=c.createLinearGradient(0,0,0,h);[[0,1],[Q.ringy?.94:.86,1],[1,0]].forEach(([a,b])=>g.addColorStop(a,`rgba(0,0,0,${b})`));c.fillStyle=g;c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'};
  return{F,L,moment:(i,t)=>moment(L,F[i],t),dur:F.map(f=>DUR[f.op[0]]),draw,free(){}}};
 // ---- the small 3D hook used in build mode ----
 const hookMesh=()=>{const T=THREE,g=new T.Group(),m=(c,r)=>new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:r}),mt=m('#d9dbe6',.35),hd=m('#e0416f',.6),cyl=(r1,r2,a,b,k)=>{const c=new T.Mesh(new T.CylinderGeometry(r2,r1,b-a,20),k);c.rotation.z=-Math.PI/2;c.position.x=(a+b)/2;g.add(c)};cyl(.09,.09,-.16,.2,mt);cyl(.09,.16,.18,.45,mt);cyl(.16,.16,.45,3.4,mt);cyl(.16,.27,3.4,3.7,hd);cyl(.27,.27,3.7,8,hd);const h=new T.Mesh(new T.SphereGeometry(1,20,14),mt);h.scale.set(.28,.165,.165);h.position.x=-.3;g.add(h);const e=new T.Mesh(new T.SphereGeometry(.27,16,12),hd);e.position.x=8;g.add(e);return g};
 const place=(m,P)=>{const T=THREE,d=nz(P.d),k=d[1],u=nz([-d[0]*k,1-d[1]*k,-d[2]*k]),f=cr(d,u),M=new T.Matrix4().makeBasis(new T.Vector3(...d),new T.Vector3(...u),new T.Vector3(...f));M.setPosition(...P.p);m.matrixAutoUpdate=false;m.matrix.copy(M);m.matrixWorldNeedsUpdate=true};
 return{make,hookMesh,place}})();

