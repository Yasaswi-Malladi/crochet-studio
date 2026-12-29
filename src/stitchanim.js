// stitchanim: illustrated hook-and-yarn animation.
// The yarn is one continuous strand. Its control points live in 3D (x right, y up, z towards you) and are smoothed with a B-spline,
// so every bend is a curve. It is then drawn flat, in short lengths sorted by depth, so each crossing shows what is really on top.
// Moves: W yarn over before inserting, I insert, Y yarn over and catch, U pull up a loop, Tn pull through n loops, V pull the new
// loop through the one behind it, N next stitch, L go back into the same stitch, C change colour, D long loop at the back, R lay a loop with the ball end crossing over the tail,
// B take the ball end behind it, K lay the tail along the ring, P pull the tail or tighten the knot, Q pull the ball end.
// Units: 1 = one stitch width. The work grows to the left.
const Lab=(()=>{
 const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ez=(t,a=0,b=1)=>{const x=cl((t-a)/(b-a));return x*x*x*(x*(x*6-15)+10)},mx=(a,b,t)=>a+(b-a)*t;
 const A=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],K=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],mix=(a,b,t)=>[mx(a[0],b[0],t),mx(a[1],b[1],t),mx(a[2],b[2],t)],nz=a=>K(a,1/(Math.hypot(...a)||1)),dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mixA=(p,q,t)=>p.map((v,j)=>mix(v,q[j],t));
 const PITCH=.54,CP=Math.cos(PITCH),SP=Math.sin(PITCH),YAW=.1,YR=.074,HR=.115,S0=.5,GAP=.33,DEEP=1.75;
 const HT={ch:0,sl:.3,sc:.95,hdc:1.4,dc:1.9,tr:2.8,bobble:1.5,puff:1.55},LV={dc:[.95],tr:[.95,1.85],bobble:[.8]};
 // ---- where the hook is. p = throat, d = towards the handle, sh = distance from the throat to the fabric, on = how far it is in the fabric ----
 const DW=nz([.97,.05,.16]),work=(x,y)=>({p:[x-S0,y+.46,.04],d:DW,s:S0,sh:0,on:0});
 const DI={layers:nz([.34,-.1,.93]),front2:nz([.87,-.26,.4]),two:nz([.6,-.1,.79]),back:nz([.62,.14,.77]),post:nz([.78,-.02,.62])},dirOf=h=>DI[h.m]||DI.two;
 const into=(h,sh=DEEP)=>{const d=dirOf(h);return{p:A([h.x,h.y,h.z||0],K(d,-sh)),d,s:Math.max(S0,sh+({front2:1,back:.75,post:.8}[h.m]||.55)),sh,on:1,m:h.m}};
 const mixP=(a,b,t)=>({p:mix(a.p,b.p,t),d:nz(mix(a.d,b.d,t)),s:mx(a.s,b.s,t),sh:mx(a.sh,b.sh,t),on:mx(a.on,b.on,t),m:t<.5&&a.on?a.m:b.m||a.m});
 // how far a point on the shaft is pushed in front of, or behind, the fabric
 const bias=(P,s)=>{const q=s-P.sh;return P.on*(P.m=='post'?.5*ez((q+.1)/.5)*2-.5:P.m=='front2'?0:.3*cl(q/.3,-1,1))};
 const frame=P=>{const u=nz(A([0,1,0],K(P.d,-P.d[1])));return[u,cr(P.d,u)]};
 const onShaft=(P,s,r,a)=>{const[u,f]=frame(P),c=A(P.p,K(P.d,s)),q=A(A(c,K(f,Math.cos(a)*r)),K(u,Math.sin(a)*r));q[2]+=bias(P,s);return q};
 // ---- shapes, always 11 control points, so any one can turn smoothly into any other ----
 const RAD=Math.PI/180,HEAD=[128,64,0,-64,-128];
 const loopP=(ft,P,s,pass=1,r=.25,dq=1)=>{const[u,f]=frame(P),c=A(P.p,K(P.d,s)),g=A(c,K(mix(ft[1],ft[2],.5),-1)),dir=mx(1.5,Math.atan2(dt(g,u),dt(g,f)),dq),H=HEAD.map((a,j)=>onShaft(P,s+(.1-.05*j),r,dir+a*RAD));
  const low=ft.top?ez((c[2]-.3)/.3):0,leg=(f0,f1,h,g,z)=>{const a=mix(mix(f0,h,.33),f1,pass);let b=mix(mix(f0,h,.66),g?mix(mix(f1,h,.5),g,ft.mq==null?1:ft.mq):mix(f1,h,.5),pass);b[2]+=z*pass;if(low){const w=g||f1;const n=ft.n||[0,1];b=mix(b,[w[0]+z*.6+.3*n[0],w[1]+.3*n[1],w[2]*.3+.62],low)};return[f0,a,b]},R=leg(ft[0],ft[1],H[0],ft.m&&ft.m[0],-.09),L=leg(ft[3],ft[2],H[4],ft.m&&ft.m[1],.09);return[...R,...H,L[2],L[1],L[0]]};
 const wrapP=(P,s,e=1,r=.24,turn=360,w=.16)=>Array.from({length:11},(_,j)=>onShaft(P,s+w*(.5-j/10)*e,r,(232-turn*j/10*e)*RAD));
 const catchP=(P,e=1)=>wrapP(P,.02,e,.21,292,.12);
 const linkP=(F,G,ft,t=.07,bow=0)=>{const e=A(G,K(F,-1)),l=Math.hypot(...e)||1,x=K(e,1/l),q=(k,b,y,z)=>{const o=y+bow*4*k*(1-k);return A(A(F,K(x,l*k+b)),[x[1]*o,-x[0]*o,z])};return[ft[0],ft[1],ft.m?ft.m[0]:q(.14,0,.16+t*.5,-.13),q(.55,0,.13+t,-.4),q(1,0,.03+t,-.32),q(1,.27,-.02,0),q(1,0,.01-t,.32),q(.55,0,.1-t,.4),ft.m?ft.m[1]:q(.14,0,.13-t*.5,.13),ft[2],ft[3]]};
 // a post: two legs up the front, and a head that lies flat around the strand locking it, at x = cx
 const postP=(ft,x,y,b=0,z=0,w=.22,cx=x)=>{const R=ft[1],L=ft[2],zz=mx(R[2],.28,.5),xr=Math.max(x+w,cx+.17),xl=Math.min(x-w,cx-.2),k=Math.min(.08,w),m=(a,o,d)=>[mx(a[0],x,.4)+o+b,mx(a[1],y,.4),zz+z+d];
  return[ft[0],R,ft.m?ft.m[0]:m(R,k,0),[Math.max(xr+b*.6,cx+.17),y-.3,.25+z*.8],[cx+.1,y-.1,-.34],[xl-.04,y-.05,-.08],[xl+.05,y-.08,.27],[Math.min(xl+.03+b*.6,cx-.1),y-.34,.3+z*.8],ft.m?ft.m[1]:m(L,-k,w<.1?.05:0),L,ft[3]]};
 // a yarn over that has come off the hook: a ring around the strand that locks it
 const bandP=(x,y,k=1)=>[[.26,-.1,-.42],[.16,-.05,-.42],[-.06,0,-.38],[-.28,.05,-.24],[-.36,.08,.02],[-.27,.07,.27],[-.08,.03,.38],[.13,-.02,.38],[.31,-.07,.24],[.37,-.12,-.05],[.3,-.2,-.36]].map(p=>[p[0]*k+x,p[1]+y,p[2]*k]);
 // feet: where a loop starts and ends. Older end first
 const topFt=(x,y)=>Object.assign([[x+.05,y-.36,-.2],[x+.05,y-.05,-.07],[x-.02,y-.05,.09],[x-.04,y-.36,-.12]],{top:1}),midFt=(x,y)=>Object.assign([[x-.02,y-.4,-.2],[x+.05,y-.03,.02],[x-.07,y-.03,.08],[x-.16,y-.42,-.24]],{top:0,mid:1});
 const holeFt=h=>h.m=='post'?Object.assign([[h.x-.42,h.y+.24,-.6],[h.x-.02,h.y+.13,-.5],[h.x-.02,h.y-.11,-.5],[h.x-.44,h.y+.02,-.65]],{m:[[h.x+.52,h.y+.22,.95],[h.x+.5,h.y-.02,.98]]}):h.m=='front2'?[[h.x-1.1,h.y+.34,-.42],[h.x+.46,h.y-.04,.62],[h.x+.4,h.y-.22,.64],[h.x-1.15,h.y+.14,-.42]]:h.m=='back'?[[h.x+.1,h.y-.12,-.55],[h.x+.1,h.y+.02,.03],[h.x-.1,h.y+.02,.03],[h.x-.1,h.y-.12,-.55]]:[[h.x+.12,h.y+.02,h.f?-.85:-.55],[h.x+.11,h.y-.12,h.f||.62],[h.x-.11,h.y-.12,h.f||.62],[h.x-.12,h.y+.02,h.f?-.85:-.55]];
 const RC=.8,TH=75;
 // o: R radius, rot turns, back = ball end taken behind, lay = tail laid along the ring, k = tightened into a knot
 const ringP=o=>{const R=o.R,C=-(o.Rc||R),th=TH-60*o.rot,at=(a,r,z)=>[Math.cos(a*RAD)*r,C+Math.sin(a*RAD)*r,z],turn=p=>{const a=-60*o.rot*RAD,y=p[1]-C;return[p[0]*Math.cos(a)-y*Math.sin(a),C+p[0]*Math.sin(a)+y*Math.cos(a),p[2]]},lerp=(p,q,t)=>mix(p,q,t);
  // the tail, hanging to the left, or laid along the ring to the left and hanging from its lowest point
  const off=[[-.02,1.2],[-.2,1.29],[-.42,1.3],[-.64,1.24],[-.85,1.1],[-1.02,.92],[-1.15,.7],[-1.23,.45],[-1.27,.2],[-1.29,-.1],[-1.3,-.4],[-1.3,-.7]].map(p=>[p[0]*R/RC,C+p[1]*R,-.05]),end=Math.max(th+22,Math.min(th+330,o.rot<3.01?270:270-60*(o.rot-3))),lay=off.map((_,j)=>at(th+16+(end-th-16)*j/11,R+.17,-.05));
  const laid=off.map((p,j)=>lerp(p,lay[j],o.lay)),e=laid[11],fr=off.map(()=>0).slice(0,5).map((_,j)=>lerp([-1.3,e[1]-.5*(j+1),0],mix([e[0],e[1]-.35-.6*j,.12-1*cl(o.rot-2.2)],[e[0]-.75*(j+1),e[1]-.5*(j+1),-.9],o.pull||0),o.lay));
  let ring=Array.from({length:17},(_,j)=>{const a=th+12-384*j/16;return at(a,R*(j==0?1.13:j==1?1.04:j==16?1.16:j==15?1.05:1),j<3?-.05:j>13?.13:j>12?.06:0)});
  let con=[lerp([.62,C+R*1.28,.12],[.95*R/RC,C+R*.95,-.03],o.back),lerp([1.05,C+R*1.33,.1],[1.08*R/RC,C+R*.3,-.34],o.back),lerp([1.5,C+R*1.3,.1],[.35*R/RC,C-R*.06,-.5],o.back)].map((p,j)=>lerp(p,[[.72,C+R*.98,-.12],[.62,C+R*.72,-.34],[.2,C+R*.56,-.46]][j],o.lay)).map(turn);
  let tail=[...fr.reverse(),...laid.reverse()];
  if(o.k){const k=o.k,cy=mx(C,-.45,k),r=mx(R,.2,k),T=k*1.45,kn=ring.map((p,j)=>{const a=(th+12-384*j/16)*RAD,rr=r*(1+(j==0||j==16?.12:0));return[Math.cos(a)*rr,cy+Math.sin(a)*rr*Math.cos(T)+(j>13?.09*k:j<3?-.03*k:0),-Math.sin(a)*rr*Math.sin(T)+p[2]*(1-k*.6)]});ring=kn;
   con=con.map((p,j)=>lerp(p,[[.27,cy+.05,-.14],[.27,cy-.22,-.04],[.12,cy-.3,0]][j],k));
   const tg=Array.from({length:17},(_,j)=>{const u=16-j;return u<4?[[-.12,cy-.02,-.27],[-.34,cy-.06,-.27],[-.5,cy-.28,-.2],[-.56,cy-.6,-.1]][u]:[-.58,cy-.6-.32*(u-3),0]});tail=tail.map((p,j)=>lerp(p,tg[j],k))}
  return[...tail,...ring,...con]};
 // ---- a lesson as snapshots ----
 const kindOf=L=>L.k||(L.id in HT?L.id:{chain:'ch',fp:'dc',shell:'dc',ruffle:'dc'}[L.id]||'sc');
 const compile=L=>{const k=kindOf(L),H=HT[k],lv=[...(LV[k]||[]),H],ringy=L.base=='ring',M=L.mode,ops=L.seq.trim().split(/\s+/),LEAN=.35;
  const hs=M=='two'?[{x:0,y:-.24},{x:-1,y:-.24}]:M=='front2'?[{x:0,y:-.1,z:.1,m:M,sh:1},{x:0,y:-.1,z:.1,m:M,sh:2.1}]:M=='back'?[{x:0,y:0,m:M}]:M=='post'?[{x:-.42,y:-.6,m:M,sh:.72}]:M=='layers'?[{x:.02,y:-.3,f:1.5,z:.5,m:M}]:[{x:0,y:ringy?-.34:-.24}];
  let id=0,S={els:[],hook:[],pose:work(.65,H),hole:hs[0],col:0,cat:null,lv:0,tx:0,R:RC,rot:0,back:0,lay:0,k:0,old:null,leg:0};
  const el=(s,k,o)=>({id:id++,k,c:s.col,...o}),get=(s,i)=>s.els.find(e=>e.id==i),put=(s,e)=>({...s,els:s.els.map(x=>x.id==e.id?e:x)}),first=(x,y)=>({k:'loop',ft:topFt(x,y),F:[x,y,0]});
  const shift=(s,f,keep)=>({...s,els:s.els.map(e=>e.k=='ring'?e:{...e,p:e.p&&e.p.map(f),ft:e.ft&&Object.assign(e.ft.map(f),{top:e.ft.top,mid:e.ft.mid,hole:e.ft.hole,n:e.ft.n}),F:e.F&&f(e.F)}).filter(e=>keep||!e.p||e.p[0][0]<5.6),old:s.old&&s.old.map(f)});
  if(ringy)S.pose={p:[1.9,1.1,1.4],d:nz([.7,.1,.7]),s:S0,sh:0,on:0};else{const e=el(S,'loop',first(.65,L.bare?0:H));S.els.push(e);S.hook=[e.id];if(L.bare){S.tx=1.5;S.same=1e-9;const f=v=>v;e.ft=topFt(2.1,.27);e.F=[2.1,.27,0];S.pose=work(2.1,.27);S.els=[3,2,1].map(i=>el(S,'fix',{p:linkP([2.1+i,.27,0],[1.1+i,.27,0],topFt(2.1+i,.27))})).concat(S.els)}}
  const topAt=(x)=>[x-LEAN,L.bare?H-.13*x*x:H,0];
  const step=op=>{const s0=S,c=op[0],n=+op.slice(1)||0;let s={...S};
   if(c=='R')s.els=[el(s,'ring',{}),...s.els];
   if(c=='B')s.back=1;if(c=='K')s.lay=1;
   if(c=='I'){s.hole=ringy&&!s.hook.length?{x:0,y:-1.18}:s.same?{...hs[0],x:L.bare?.3-.15*s.same:-.24*s.same}:s.lead&&M=='front2'?{x:0,y:-.24}:L.spread||k=='puff'?{...hs[0],x:.2-.1*s.els.filter(e=>e.k=='loop'&&!e.F).length}:hs[n]||hs[0];s.pose=into(s.hole,s.hole.sh)}
   if(c=='W'){const e=el(s,'wrap',{});s={...s,els:[...s.els,e],hook:[...s.hook,e.id],pose:{...s.pose,p:A(s.pose.p,K(s.pose.d,-GAP))}}}
   if(c=='Y'){const e=el(s,'catch',{});s={...s,els:[...s.els,e],cat:e.id}}
   if(c=='U'){const e=get(s,s.cat),h=s.hole;s=put(s,{...e,k:'loop',ft:holeFt(ringy&&!s.hook.length?{x:0,y:-.42}:h),h});const tp=topAt(s.tx);s={...s,hook:[...s.hook,e.id],cat:null,pose:work(mx(h.x,tp[0]+.2,.6),Math.max(tp[1],L.bare?1:0))}}
   if(c=='V'){const e=get(s,s.hook[s.hook.length-1]),l=get(s,s.hook[0]),G=topAt(0),h=s.hole;s=put(s,{id:l.id,c:l.c,k:'fix',p:linkP(l.F,G,l.ft)});s=put(s,{...e,F:G,ft:Object.assign(holeFt(h),{top:1,hole:1,mq:1,m:[[G[0]+.08,G[1]-.1,-.1],[G[0]+.03,G[1]-.12,-.02]]})});s={...s,hook:[e.id],pose:work(G[0],G[1]),through:e.id}}
   if(c=='T'){const e=get(s,s.cat),rm=s.hook.slice(-n),keep=s.hook.slice(0,-n),fin=!keep.length,ch=L.base=='none'||(ringy&&s.els.filter(q=>q.k!='ring').length==2),dx=s.lead?0:M=='two'?-.5:M=='front2'?-.25:0,G=ch?(ringy?[0,.42,0]:[-.35,0,0]):fin?topAt(s.tx+dx):null,y=fin?G[1]:lv[s.lv],xt=fin?G[0]+.2:mx(s.hole.x,s.tx,y/H),many=n>5,jx=L.spread&&!fin?(2-s.leg)*.16:0,cx=fin?G[0]:xt+jx,drop=fin&&n==3&&M!='two'?.1:0;
    rm.forEach((i,j)=>{const q=get(s,i),part=L.spread&&!fin?2-s.leg:0;let p;if(q.F&&!(ringy&&ch))p=linkP(q.F,G,q.ft,.07,ringy?.2:0);else if(q.k=='wrap'&&!many)p=bandP(cx,fin?y-.14:y+.1);else{const tw=M=='two'&&!s.lead&&q.ft?(q.ft[1][0]>-.5?.15:-.15):0,u=(n-1)/2-j,b=many?u*(n>6?.115:.09):part*.07,z=many?.34-u*u*.022-j*.006:part||L.spread&&!fin?.22-Math.abs(part)*.05:0;p=q.k=='wrap'?postP(holeFt(s.hole),xt+b*.3,y,b*1.5,z,.05,cx):postP(q.ft,xt+tw+(many?b*.4:part*.16),y-drop,many?b*1.5:b||q.b||0,many||b?z:q.z||0,many?(n>6?.05:.12):tw?.14:.2,cx)}s=put(s,{id:q.id,c:q.c,k:'fix',p})});
    const j=s.leg,b=L.spread&&!fin?(2-j)*.16:0;s=put(s,fin?{...e,k:'loop',F:G,ft:topFt(G[0],G[1])}:{...e,k:'loop',ft:midFt(xt+b,y),b,z:L.spread?.2:0});
    const N_=fin?G:[mx(s.hole.x,topAt(s.tx)[0]+.2,.6),topAt(s.tx)[1]];s={...s,hook:[...keep,e.id],cat:null,lv:fin||L.spread?0:s.lv+1,leg:L.spread&&!fin?j+1:0,pose:work(N_[0],Math.max(N_[1],0)),rm}}
   if(c=='T'&&s.old&&s.old[1][2]>0){const x=s.hole.x;s.old=[[x-.3,-.5,-.62],[x+.02,-1.2,-.7],[x+.25,-2,-.7],[x+.3,-2.8,-.7]]}
   if(c=='N'){const h=s.hook[0],l=h!=null&&get(s,h);if(l&&l.ft.hole){const f=l.ft,G=l.F,i=s.els.indexOf(l),up=el(s,'fix',{p:[f[0],f[1],[G[0]+.08,G[1]-.3,.12]]}),dn=el(s,'fix',{p:[[G[0]-.03,G[1]-.3,.16],f[2],f[3]]});s={...s,els:[...s.els.slice(0,i),up,{...l,ft:topFt(G[0],G[1])},dn,...s.els.slice(i+1)]}}}
   if(c=='N'){if(ringy){const a=-60*RAD,f=p=>{const y=p[1]+s.R;return[p[0]*Math.cos(a)-y*Math.sin(a),p[0]*Math.sin(a)+y*Math.cos(a)-s.R,p[2]]};s=shift(s,f,1);s.pose=work(.55,H-.1);s.els.forEach(e=>{if(e.k=='loop'&&e.ft)e.ft.n=[.866,.5]});s.rot++;s.turn=1}else{s=shift(s,p=>A(p,[1,0,0]));s.pose={...s.pose,p:A(s.pose.p,[1,0,0])};s.mv=1;if(M=='two'||M=='front2')s.pose=S.pose}s.tx=0;s.lv=0}
   if(c=='L')s.same=(s.same||0)+1;if(c=='N')s.same=0;
   if(c=='L'){if(L.bare)s.tx-=.75;else{s=shift(s,p=>[p[0]+.5*cl(p[1]/H,0,1.1),p[1],p[2]]);s.tx=-.5;s.pose={...s.pose,p:A(s.pose.p,[.5,0,0])}}s.lv=0}
   if(c=='C'){s.col=1;s.cut=s.els[s.els.length-1].id;const x=s.hole.x;s.old=[[x-.5,.42,-.1],[x-.95,.1,.6],[x-1.12,-1,.75],[x-1.1,-2.8,.75]]}
   if(c=='D'){const x=s.hole.x,e=el(s,'fix',{long:1,p:[[.15,-.3,-.6],[.26,-.7,-.7],[.34,-1.1,-.8],[.36,-1.5,-.85],[.24,-1.8,-.9],[0,-1.92,-.9],[-.24,-1.8,-.9],[-.36,-1.5,-.85],[-.34,-1.1,-.8],[-.26,-.7,-.7],[-.15,-.3,-.6]].map(p=>[p[0]+x,p[1],p[2]])});s.els=[...s.els,e]}
   if(c=='P'&&n){const R=n/100,d=s.R-R,f=p=>{const y=p[1]+s.R,r=Math.hypot(p[0],y)||1,k=(r-d*cl(r/s.R))/r;return[p[0]*k,y*k-s.R,p[2]]};s=shift(s,f,1);s.Rc=s.R;s.R=R;s.pull=1;s.pose={...s.pose,p:A(s.pose.p,[0,-d,0])}}
   if(c=='P'&&!n){s.k=1;const cy=-.45,e=get(s,s.hook[0]);s=put(s,{...e,ft:[[.07,cy-.16,.01],[.055,cy+.14,-.02],[-.055,cy+.14,.03],[-.07,cy-.16,.02]]});s.pose=work(.05,.55)}
   if(c=='Q')s.pose=work(.05,-.12);
   S={...s,mv:0,turn:0,rm:null,through:null};return{op,s0,s1:s,n:s.hook.length+(M=='front2'&&!s.lead?(op=='I0'?1:op=='I1'||op=='Y'&&s0.pose.on?2:0):0)}};
  S.lead=ringy?0:1;if(!ringy)for(let i=0;i<(L.bare?0:4);i++)(L.lead||L.seq).trim().split(/\s+/).filter(o=>o[0]!='C').forEach(step);
  S={...S,lead:0};return{F:ops.map(step),k,H,ringy}};
 // ---- the control points at one moment of one move ----
 const DUR={B:2.6,K:1.5,Q:1.3,W:1.4,Y:1.35,I:1.25,U:1.7,T:2.2,V:1.9,N:.8,L:.8,C:1.3,D:1.4,R:1.7,P:1.5};
 const slot=(s,i)=>{const N=s.hook.length;return Math.min(GAP,2/Math.max(1,N-1))*(N-1-s.hook.indexOf(i))};
 const ringOf=(a,b,q)=>ringP({R:mx(a.R,b.R,q),Rc:b.Rc,rot:mx(a.rot,b.rot,q),back:mx(a.back,b.back,q),lay:mx(a.lay,b.lay,q),k:mx(a.k,b.k,q),pull:mx(a.pull||0,b.pull||0,q)});
 const still=(e,s,P)=>e.k=='fix'?e.p:e.k=='ring'?ringOf(s,s,1):e.k=='wrap'?wrapP(P,P.s+slot(s,e.id)):e.k=='catch'?catchP(P):loopP(e.ft,P,P.s+slot(s,e.id));
 // when the hook is in the fabric, yarn wrapped on it sits in front of the work, so the strand to the ball climbs over the top edge
 const exit=e=>{const f=e&&e.e.k=='loop'&&e.e.ft,q=e&&e.p[10];return f&&(f.top||f.mid)&&!f.hole?[[q[0]-.38,q[1]+.1,q[2]-.48]]:[]};
 const bridge=(e,P)=>{if(!e||e.e.k!='wrap'||!P.on)return exit(e);const q=e.p[10],top=P.m=='post'?.62:.5,to=[P.p[0]+.5,top,-.75],ln=u=>mix(q,to,u);return[mix(ln(.2),[q[0]-.2,mx(q[1],top,.55),.85],P.on),mix(ln(.45),[q[0]-.42,top+.08,.55],P.on),mix(ln(.75),[q[0]-.6,top+.06,-.35],P.on)]};
 const moment=(L,f,t)=>{const{op,s0,s1}=f,c=op[0],n=+op.slice(1)||1,a=s0.pose,b=s1.pose,h=s1.hole;let P=mixP(a,b,ez(t)),D=0,half=0;
  if(c=='I'&&!(a.on&&a.m=='front2')){const O=h.f?-1.7:-.6,m={...into(h,O),s:S0+.05};if(t<.5){const q=ez(t,0,.5);P=mixP(a,m,q);P.m=h.m;P.p=A(P.p,[0,.1*Math.sin(Math.PI*q),.5*Math.sin(Math.PI*q)])}else{const q=ez(t,.5,1);P={...into(h,mx(O,b.sh,q)),s:mx(O,b.sh,q)+mx(S0+.05-O,b.s-b.sh,q)}}}
  if(c=='U'){const O=h.f?-1.8:-.8,m={...into(h,O),s:S0};if(t<.52){const q=ez(t,0,.52),z=mx(a.sh,O,q);P={...into(h,z),s:z+mx(a.s-a.sh,S0-O,q)}}else{const q=ez(t,.52,1);P=mixP(m,b,q);P.p=A(P.p,[0,.1*Math.sin(Math.PI*q),.5*Math.sin(Math.PI*q)])}}
  if(c=='T'||c=='V'){D=a.s+Math.min(GAP,2/Math.max(1,s0.hook.length-1))*((c=='V'?2:n)-1)+.46;const m={...a,p:A(a.p,K(a.d,D)),sh:a.sh-D};P=t<.5?{...a,p:A(a.p,K(a.d,D*ez(t,0,.5))),sh:a.sh-D*ez(t,0,.5)}:mixP(m,b,ez(t,.62,1))}
  if(c=='W'||c=='Y')P={...P,p:A(P.p,[0,.05*Math.sin(t*Math.PI),0])};
  const old={};s0.els.forEach(e=>old[e.id]=e);const E=[],set=ez(t,.5,.88);
  for(const e of s1.els){const o=old[e.id];let p,live=0,done=0;
   if(e.k=='fix')done=!o||o.k=='fix'?1:set;
   if(!o){if(e.k=='catch'){p=catchP(P,mx(ez(t,.04,.94),1,P.on));live=ez(t,0,.25)}else if(e.k=='wrap'){const q=ez(t,.04,.75);p=wrapP(P,mx(.05,P.s,ez(t,.6,1)),q,mx(.21,.24,q));live=ez(t,0,.25)}else if(e.k=='ring')p=still(e,s1,P).map((v,j)=>mix([-2.6+5.2*j/31,-1.2+.1*Math.sin(j*.5),j*.003],v,ez(t,.05,.95)));else if(c=='N')p=e.p.map(v=>A(v,[ez(t)-1,0,0]));else{const st=[h.x-.1,-.25,-.55];p=e.p.map(v=>mix(st,v,ez(t,.05,.95)))}}
   else if(o.k=='ring')p=ringOf(s0,s1,ez(t));
   else if(o.k=='fix')p=s1.turn?rotA(o.p,s0.R,ez(t)):mixA(o.p,e.p,ez(t));
   else if(e.k=='fix')p=mixA(still(o,s0,a),e.p,set);
   else if(c=='V'&&e.id==s1.through){live=ez(t,0,.15)*(1-ez(t,.65,1));const w=onShaft(a,.12,0,0),q=ez(t,0,.16),fm=[A(w,[0,.02,-.11]),A(w,[0,-.02,.11])];
     const ft=Object.assign([...e.ft],{top:1,hole:1,mq:mx(q,1,set),m:fm.map((v,j)=>mix(v,e.ft.m[j],set))});p=loopP(ft,P,mx(mx(a.s,.03,q),b.s,ez(t,.62,1)),1,mx(mx(.25,.17,q),.25,set))}
   else if(o.k=='catch'&&e.k=='loop'){live=1-ez(t,.65,1);
     // the ends of the caught strand stay where they were while the hook draws the middle through
     const hf=c=='U'?holeFt(h):null,W0=catchP(a),W=catchP(P),s=mx(.02,P.s+slot(s1,e.id),c=='U'?ez(t,.4,1):ez(t,.62,1)),drawn=W.map((v,j)=>{const u=[1,.55,.12][Math.min(j,10-j)]||0;return u?mix(v,c=='U'?mix(W0[j],hf[j<5?0:3],ez(t,h.f?.02:.06,h.f?.3:.34)):W0[j],u):v});
     const ft=hf?Object.assign(mixA(hf,e.ft,ez(t,.6,1)),{m:e.ft.m}):e.ft,lp=loopP(ft,P,s,1,mx(.21,.25,set),hf?ez(t,.56,.95):1);p=mixA(drawn,lp,c=='U'?(h.f?ez(t,.52,.66):ez(t,.36,.58)):set)}
   else{const q=c=='T'?ez(t,.62,1):c=='W'?ez(t,.5,.95):ez(t),ps=c=='T'?a.s+slot(s0,e.id)-(D-.42)*ez(t,0,.5):0,s=c=='T'?mx(ps,b.s+slot(s1,e.id),q):mx(slot(s0,e.id),slot(s1,e.id),q)+P.s;p=e.k=='wrap'?wrapP(P,s):loopP(s1.turn?Object.assign(rotA(o.ft,s0.R,ez(t)),{top:o.ft.top,mid:o.ft.mid,hole:o.ft.hole,n:o.ft.n}):o.ft===e.ft||o.ft.hole!=e.ft.hole?(o.ft===e.ft?e.ft:Object.assign(e.ft.map(v=>A(v,[ez(t)-1,0,0])),{top:1})):Object.assign(mixA(o.ft,e.ft,ez(t)),{top:e.ft.top,mid:e.ft.mid,hole:e.ft.hole,n:e.ft.n}),P,s)}
   const before=E[E.length-1];if(before&&(e.k=='wrap'||o&&o.k=='wrap')&&before.p.length==11){const zc=p.reduce((a,v)=>a+v[2],0)/11,lo=e.k=='fix'?0:ez((zc-.35)/.4),q=before.p[10],F=before.e.F||[q[0],q[1]+.36];const x0=exit(before)[0]||mix(q,p[0],.33);p.lead=[x0,[F[0]-.56,F[1]+.18+.2*lo,mx(-.42,mx(-.1,zc-.55,.5),lo)],mix(mix(x0,p[0],.8),[mx(F[0]-.5,p[0][0],.35),mx(F[1]+.3,p[0][1],.3),zc-.42],lo)]}
   E.push({p,c:e.c,live,done,e})}
  // the strand to the ball, held behind the work by the left hand
  const top=Math.max(P.p[1],-.1),sw=c=='W'||c=='Y'?t:0,arc=Math.sin(Math.PI*ez(sw,.04,.94))*(1-P.on),deep=-.55-.75*P.on,open=L.base=='ring'&&!s1.hook.length,G0=[open?-2.1:P.p[0]-1.75,open?mx(-.35,.1,cl(P.on)):top-.02+P.on*.5,deep],G=A(G0,[.35*arc,.75*arc,1.45*arc]);
  const tailOf=(end,G)=>{const q=[mix(end,G,.34),mix(end,G,.7),G,A(G,[-1.4,-.1,-.05]),A(G,[-3,-.05,-.05]),A(G,[-4.4,0,-.05])];q[0][1]-=.05;return q};
  const N=E.length,lastE=E[N-1],prev=E[N-2];let via=[],pre=[];
  if(lastE&&prev&&(!old[lastE.e.id]&&lastE.e.k!='fix'||s0.cat==lastE.e.id)){via=bridge(prev,P);
   if(!old[lastE.e.id]){// new yarn is taken from the resting strand, so it lifts off it instead of jumping to the hook
    const pe=via.length?via[via.length-1]:prev.p[prev.p.length-1],q=ez(t,0,.42),T=tailOf(pe,G0),on=u=>u<.5?mix(pe,T[0],u*2):mix(T[0],T[1],u*2-1);lastE.p=lastE.p.map((v,j)=>mix(on(.25+.075*j),v,q))}}
  else if(lastE)pre=bridge(lastE,P);
  const end=pre.length?pre[pre.length-1]:lastE?lastE.p[lastE.p.length-1]:[0,0,0];let tail=[...pre,...tailOf(end,G)];
  // slip knot and magic circle: the ball end starts on the right, then swings down and behind the loop to the left hand
  if(c=='R'||c=='B'){const q=c=='B'?ez(t):0,an=(-2-190*q)*RAD,d=1.5+.9*Math.sin(Math.PI*q);const g=mix([end[0]+Math.cos(an)*d,end[1]+Math.sin(an)*d*.9,mx(.05,-.6,ez(q,0,.35))],G0,ez(q,.75,1));tail=[mix(end,g,.34),mix(end,g,.7),g,mix(end,g,1.8),mix(end,g,2.6),mix(end,g,3.4)]}
  if(s1.k){const q=mx(s0.k,s1.k,ez(t)),g=[-1.9,-.75,-.1];tail=tail.map((v,j)=>mix(v,j<2?mix(end,g,.34+.36*j):A(g,[-1.4*(j-2),.1*(j-2),0]),q))}
  return{P,E,tail,via,G,end,f,t,h}};
 const rotA=(ps,R,q)=>{const a=-60*RAD*q;return ps.map(p=>{const y=p[1]+R;return[p[0]*Math.cos(a)-y*Math.sin(a),p[0]*Math.sin(a)+y*Math.cos(a)-R,p[2]]})};
 // ---- drawing: flat colour, with a clear gap wherever one strand passes over another ----
 const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),rgb=a=>'rgb('+a.map(v=>Math.round(v)).join()+')',INK=[46,38,84],mixH=(a,b,t)=>t<=0?a:t>=1?b:mix(a,b,Math.round(t*16)/16);
 const proj=p=>[p[0]+p[2]*YAW,-(p[1]*CP-p[2]*SP),p[2]*CP+p[1]*SP,p[2]];
 // one smooth strand -> short lengths, each with its own depth. cs = colour for each control point
 const strand=(out,ps,cs)=>{const N=ps.length,q=ps.map(proj),pt=[],SUB=5,get=i=>q[cl(i,0,N-1)];for(let i=0;i<N-1;i++)for(let k=0;k<SUB;k++){const t=k/SUB,u=1-t,w=[u*u*u/6,(3*t*t*t-6*t*t+4)/6,(-3*t*t*t+3*t*t+3*t+1)/6,t*t*t/6],g=[get(i-1),get(i),get(i+1),get(i+2)];pt.push([0,1,3].map(z=>w[0]*g[0][z]+w[1]*g[1][z]+w[2]*g[2][z]+w[3]*g[3][z]))}
  const len=[0];for(let i=1;i<pt.length;i++)len.push(len[i-1]+Math.hypot(pt[i][0]-pt[i-1][0],pt[i][1]-pt[i-1][1]));
  for(let i=0,e;i<pt.length-1;i=e){e=i+1;while(e<pt.length-1&&len[e]-len[i]<.09&&e-i<4)e++;let z=0;for(let j=i;j<=e;j++)z+=pt[j][2];if(pt[i][0]<-6||pt[i][0]>6)continue;const f=i/SUB,a=Math.floor(f),n=Math.min(N-1,a+1);out.push({z:z/(e-i+1),pt,len,i,e,T:mix(cs[a],cs[n],f-a)})}};
 const path=(c,p,a,b)=>{c.beginPath();c.moveTo(p[a][0],p[a][1]);for(let i=a+1;i<b;i++){const n=p[i+1];c.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+n[0])/2,(p[i][1]+n[1])/2)}c.lineTo(p[b][0],p[b][1])};
 const paint=(c,s,w)=>{const{pt,len,i,e,T}=s,n=pt.length-1;let a=Math.max(0,i-1),b=Math.min(n,e+1);while(a>0&&len[i]-len[a]<.12)a--;while(b<n&&len[b]-len[e]<.12)b++;c.lineCap='butt';c.lineJoin='round';
  c.globalCompositeOperation='destination-out';c.strokeStyle='#000';c.lineWidth=w+.085;path(c,pt,i,e);c.stroke();c.globalCompositeOperation='source-over';
  c.strokeStyle=rgb(mix(T,INK,.42));c.lineWidth=w+.022;path(c,pt,Math.min(i,a+1),Math.max(e,b-1));c.stroke();c.strokeStyle=rgb(T);c.lineWidth=w-.012;path(c,pt,a,b);c.stroke()};
 // hook, tip to the left, throat at 0,0, in stitch widths
 const shaft=c=>{c.beginPath();c.moveTo(-.4,.01);c.bezierCurveTo(-.4,-.1,-.26,-.145,-.12,-.14);c.bezierCurveTo(.05,-.135,.2,-HR,.4,-HR);c.lineTo(3.1,-HR);c.lineTo(3.1,HR);c.lineTo(.5,HR);c.bezierCurveTo(.34,HR,.28,.02,.15,0);c.bezierCurveTo(.04,-.02,.0,.05,-.06,.11);c.bezierCurveTo(-.13,.17,-.4,.15,-.4,.01);c.closePath()};
 const hookArt=c=>{c.lineJoin='round';shaft(c);c.fillStyle='#fbfbff';c.fill();c.strokeStyle='#5a5577';c.lineWidth=.03;c.stroke();c.beginPath();c.moveTo(3,-.14);c.bezierCurveTo(3.15,-.2,3.3,-.21,3.5,-.21);c.lineTo(9,-.21);c.lineTo(9,.21);c.lineTo(3.5,.21);c.bezierCurveTo(3.3,.21,3.15,.2,3,.14);c.closePath();c.fillStyle='#8d86b3';c.fill();c.stroke()};
 const make=(L,opt={})=>{const Q=compile(L),F=Q.F,two=L.id=='colour',ROW=hex('#e59bb2'),SIDE=hex('#7fc79d'),YC=[hex('#2f74d0'),hex('#d99a00')],DONE=[hex('#8fb1e2'),hex('#e6c36a')],LIVE=two?[hex('#4f9bff'),hex('#ffb300')]:[hex('#f0692a'),hex('#f0692a')];
  const tint=(c,live,done)=>mixH(mixH(YC[c],DONE[c],done*.9),LIVE[c],live);
  // the row underneath: the same stitches, already finished
  const row=(y,x0,z,tilt)=>{const e=[];for(let i=5;i>=-5;i--){const F0=[i+.5+x0,y-.04,0],G=[i-.5+x0,y-.04,0],h={x:i-.42+x0,y:y-1.14},T=holeFt(h);e.push(...postP([T[0],T[1],T[2],T[3]],i-.42+x0,y-.1,0,-.03));e.push(...linkP(G,[i-1.5+x0,y-.04,0],topFt(G[0],G[1]),tilt))}return e.map(p=>[p[0],p[1],p[2]+z])};
  const tilt=L.mode=='back'?.13:.07,base=L.base=='row'?(L.mode=='layers'?[[row(0,0,-.12,tilt),ROW],[row(-.06,.0,.66,tilt),SIDE]]:[[row(0,0,0,tilt),ROW]]):[];
  const UN=Math.min(L.base=='none'?160:132,470/(Q.H+(Q.ringy?3.1:1.75))),X0=Q.ringy?.46:.44,Y0=Q.ringy?.42:L.base=='none'?.56:null;
  const draw=(i,t,cv,view={})=>{const D=Math.min(2,window.devicePixelRatio||1),w=Math.round(cv.clientWidth*D)||view.w||760,h=Math.round(w*(view.ratio||.72));if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}
   const c=cv.getContext('2d'),f=F[i],m=moment(L,f,t),P=m.P,sc=Math.min(h/547,w/760*1.3),U=UN*sc,ox=w*X0,topY=Q.H+1.02,oy=Y0?h*Y0:h/2+(topY*CP-1.15)*U/2+U*.1;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
   const G=(view.left?-1:1),items=[],Y=2*YR,move=f.s1.mv?ez(t):0,see=L.id=='loop',op=f.op[0],back=[];
   base.forEach(([p,col],b)=>{if(L.mode=='front2'&&!b){const k0=i?1:ez(t,.45,.85),k1=i>1?1:i?ez(t,.3,.9):0;p=p.map((v,j)=>{const c=5-Math.floor(j/22),n=j%22-11,k=(c==1?k0*.12:c==0?k1*.4:0)*({7:.8,8:1,9:.35}[n]||0);return k?[v[0],v[1]+k,v[2]+.05]:v})}strand(see?back:items,p.map(v=>[v[0]+move,v[1],v[2]]),p.map(()=>col))});
   // yarn, split where the colour changes
   {let ps=[],cs=[];const E=m.E,OL=f.s1.old&&(f.s0.old&&op!='C'?mixA(f.s0.old,f.s1.old,ez(t)):f.s1.old),put=(v,c)=>{ps.push(v);cs.push(c)},flush=()=>{if(ps.length>1)strand(items,ps,cs);ps=[];cs=[]};
    E.forEach((e,j)=>{const T=tint(e.c,e.live,e.done);if(j==E.length-1)m.via.forEach(v=>put(v,T));
     if(j&&e.c!=E[j-1].c){const a=ps[ps.length-1],C=cs[cs.length-1];(OL||[]).forEach(v=>put(v,C));flush();[[.25,-1.1,-.75],[.12,-.6,-.7]].forEach(v=>put(A(a,v),T))}
     (e.p.lead||[]).forEach(v=>put(v,T));e.p.forEach(v=>put(v,T))});
    const col=f.s1.col,last=E[E.length-1],T0=last?tint(last.c,last.live,last.done):YC[col],T1=tint(col,last&&last.live||0,0);if(last&&last.c!=col&&OL){const q=op=='C'?ez(t,0,.6):1;m.tail.slice(0,4).forEach((v,j)=>put(mix(v,OL[j],q),T0));flush();const k=op=='C'?ez(t,.35,1):1,s=[-.95,.1,-.55];if(k>0)[[s[0]+.55,-.9,-.75],[s[0]+.35,-.35,-.7],...m.tail].forEach(v=>put(A(v,[-3*(1-k),.8*(1-k),0]),YC[col]));flush()}
    else{m.tail.forEach((v,j)=>put(v,j?T1:mix(T0,T1,.5)));flush()}}
   // hook, cut into short lengths
   const ha=proj(P.p),hb=proj(A(P.p,P.d)),hx=hb[0]-ha[0],hy=hb[1]-ha[1],kl=Math.hypot(hx,hy)||1,ux=hx/kl,uy=hy/kl;
   for(let s=-.45;s<8;s+=s<3?.12:1){const n=s<3?.12:1;items.push({z:P.p[2]+P.d[2]*(s+n/2)+bias(P,s+n/2),hook:[s,n]})}
   const view0=()=>c.setTransform(G*U,0,0,U,view.left?w-ox:ox,oy),one=s=>{if(!s.hook){paint(c,s,Y);return}c.save();c.transform(ux*kl,uy*kl,-uy,ux,ha[0],ha[1]);const cut=(o,f)=>{c.save();c.beginPath();c.rect(s.hook[0]-o,-1,s.hook[1]+2*o,2);c.clip();f();c.restore()};cut(0,()=>{c.globalCompositeOperation='destination-out';c.lineWidth=.11;c.strokeStyle='#000';shaft(c);c.stroke()});cut(.045,()=>hookArt(c));c.restore()};
   view0();items.sort((a,b)=>a.z-b.z);
   if(see){items.filter(s=>s.z<-.05).forEach(one);const o=draw.o=draw.o||document.createElement('canvas');o.width=w;o.height=h;const q=o.getContext('2d');q.setTransform(c.getTransform());back.sort((a,b)=>a.z-b.z).forEach(s=>paint(q,s,Y));c.setTransform(1,0,0,1,0,0);c.globalAlpha=.4;c.drawImage(o,0,0);c.globalAlpha=1;view0();items.filter(s=>s.z>=-.05).forEach(one)}else items.forEach(one);
   c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='destination-in';let g=c.createLinearGradient(0,0,w,0);[[0,0],[.08,1],[.92,1],[1,0]].forEach(([a,b])=>g.addColorStop(a,`rgba(0,0,0,${b})`));c.fillStyle=g;c.fillRect(0,0,w,h);g=c.createLinearGradient(0,0,0,h);[[0,1],[.92,1],[1,0]].forEach(([a,b])=>g.addColorStop(a,`rgba(0,0,0,${b})`));c.fillStyle=g;c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over';
   // labels for the two ends of the yarn
   if(Q.ringy&&!view.plain){const ink=getComputedStyle(cv).color,at=p=>{const q=proj(p),x=(view.left?w-ox:ox)+G*q[0]*U;return[x,oy+q[1]*U]},say=(txt,p,al,dx,dy)=>{let[x,y]=at(p);c.font=`700 ${Math.round(U*.19)}px "Nunito Sans",system-ui,sans-serif`;c.textAlign='center';const W=c.measureText(txt).width/2+w*.02;x=cl(x+G*dx*U,W,w-W);y=cl(y+dy*U,U*.3,h-U*.12);c.globalAlpha=al;c.fillStyle=ink;c.fillText(txt,x,y);c.globalAlpha=1};
    const R0=m.E.find(e=>e.e.k=='ring');if(R0&&(op!='R'||t>.6)){const al=op=='R'?ez(t,.6,1):1,bl=op=='B'?1-ez(t,0,.12)+ez(t,.85,1):al;if(!Q.F[i].s1.rot||f.op=='P30')say('tail',R0.p[3],al,-.36,0);say('to the ball',m.tail[2],bl,op=='R'||op=='B'&&t<.5?-.2:.35,-.2)}}};
  return{F,L,moment:(i,t)=>moment(L,F[i],t),bias,view:proj,fabric:(i,t)=>base.map(([p])=>p.map(v=>[v[0]+(F[i].s1.mv?ez(t):0),v[1],v[2]])),dur:F.map(f=>DUR[f.op[0]]),draw,free(){}}};
 // ---- the small 3D hook used in build mode ----
 const hookMesh=()=>{const T=THREE,g=new T.Group(),m=(c,r)=>new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:r}),mt=m('#d9dbe6',.35),hd=m('#e0416f',.6),cyl=(r1,r2,a,b,k)=>{const c=new T.Mesh(new T.CylinderGeometry(r2,r1,b-a,20),k);c.rotation.z=-Math.PI/2;c.position.x=(a+b)/2;g.add(c)};cyl(.09,.09,-.16,.2,mt);cyl(.09,.16,.18,.45,mt);cyl(.16,.16,.45,3.4,mt);cyl(.16,.27,3.4,3.7,hd);cyl(.27,.27,3.7,8,hd);const h=new T.Mesh(new T.SphereGeometry(1,20,14),mt);h.scale.set(.28,.165,.165);h.position.x=-.3;g.add(h);const e=new T.Mesh(new T.SphereGeometry(.27,16,12),hd);e.position.x=8;g.add(e);return g};
 const place=(m,P)=>{const T=THREE,d=nz(P.d),k=d[1],u=nz([-d[0]*k,1-d[1]*k,-d[2]*k]),f=cr(d,u),M=new T.Matrix4().makeBasis(new T.Vector3(...d),new T.Vector3(...u),new T.Vector3(...f));M.setPosition(...P.p);m.matrixAutoUpdate=false;m.matrix.copy(M);m.matrixWorldNeedsUpdate=true};
 return{make,hookMesh,place}})();

