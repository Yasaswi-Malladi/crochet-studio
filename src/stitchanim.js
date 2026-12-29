// stitchanim: illustrated hook-and-yarn animation, drawn in 2D. Same moves as before, so a new stitch is still just a list of moves.
// W yarn over before inserting, I insert, Y yarn over and catch, U pull up a loop, Tn pull through n loops, X pull through stitch and loop,
// N next stitch, L go back into the same stitch, C change colour, D long loop at the back, R lay a ring, P pull the ring closed.
const Lab=(()=>{const W=760,HH=547,U=84,YW=15,X0=322,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ez=(t,a=0,b=1)=>{const x=cl((t-a)/(b-a));return x*x*(3-2*x)},mx=(a,b,t)=>a+(b-a)*t,mp=(a,b,t)=>[mx(a[0],b[0],t),mx(a[1],b[1],t)],pop=t=>{const x=cl(t);return 1+2.2*Math.pow(x-1,3)+1.2*Math.pow(x-1,2)};
 const HT={sl:10,ch:0,sc:78,hdc:112,dc:152,tr:216,bobble:112,puff:122,dec:78},LVL={sc:[1],hdc:[1],dc:[.5,1],tr:[.36,.68,1],dec:[1],bobble:[.62,1],puff:[1],sl:[1],ch:[1]};
 const TOP={sl:300,ch:290,sc:318,hdc:338,dc:366,tr:420,bobble:342,puff:350,dec:318};
 // ---- colour helpers ----
 const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mixc=(a,b,t)=>{const x=hex(a),y=hex(b);return'rgb('+x.map((v,i)=>Math.round(v+(y[i]-v)*t)).join()+')'},tone=h=>({f:h,o:mixc(h,'#2a2144',.52),l:mixc(h,'#ffffff',.42),t:mixc(h,'#2a2144',.2)});
 // ---- strokes ----
 const trace=(c,P)=>{c.beginPath();c.moveTo(P[0][0],P[0][1]);if(P.length==2){c.lineTo(P[1][0],P[1][1]);return}for(let i=0;i<P.length-1;i++){const a=P[i-1]||P[i],b=P[i],d=P[i+1],e=P[i+2]||d;c.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}};
 const at=(P,i,t)=>{const a=P[i-1]||P[i],b=P[i],d=P[i+1],e=P[i+2]||d,u=1-t,c1=[b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6],c2=[d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6];return[0,1].map(k=>u*u*u*b[k]+3*u*u*t*c1[k]+3*u*t*t*c2[k]+t*t*t*d[k])};
 const yarn=(c,P,T,w=YW,al=1,flow=0)=>{if(al<=0)return;c.save();c.globalAlpha*=al;c.lineCap='round';c.lineJoin='round';trace(c,P);c.strokeStyle=T.o;c.lineWidth=w+5;c.stroke();c.strokeStyle=T.f;c.lineWidth=w;c.stroke();
  // soft light along one side, and the twist of the yarn
  const S=[];for(let i=0;i<P.length-1;i++)for(let k=0;k<8;k++)S.push(at(P,i,k/8));S.push(P[P.length-1]);let d=-flow%15;if(d>0)d-=15;c.lineWidth=2.2;c.strokeStyle=T.t;for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!L)continue;const tx=(b[0]-a[0])/L,ty=(b[1]-a[1])/L;while(d+15<=L){d+=15;if(d<0)continue;const x=a[0]+tx*d,y=a[1]+ty*d,q=w*.36;c.beginPath();c.moveTo(x-ty*q-tx*4,y+tx*q-ty*4);c.quadraticCurveTo(x+tx*1.5,y+ty*1.5,x+ty*q+tx*4,y-tx*q+ty*4);c.stroke()}d-=L}
  c.translate(-w*.13,-w*.2);trace(c,P);c.globalAlpha*=.6;c.strokeStyle=T.l;c.lineWidth=w*.2;c.stroke();c.restore()};
 // ---- hook, drawn lying flat with the tip to the left and the throat at 0,0 ----
 const hookArt=c=>{c.save();c.lineJoin='round';const g=c.createLinearGradient(0,-10,0,10);g.addColorStop(0,'#fbfbfe');g.addColorStop(.45,'#d9dbe8');g.addColorStop(1,'#a9abc2');c.beginPath();c.moveTo(-36,0);c.bezierCurveTo(-36,-8,-24,-10.5,-12,-10.5);c.lineTo(320,-10.5);c.lineTo(320,10.5);c.lineTo(40,10.5);c.bezierCurveTo(24,10.5,20,1.5,8,1);c.bezierCurveTo(0,1,-2,4,-6,10);c.bezierCurveTo(-10,15,-36,11,-36,0);c.closePath();c.fillStyle=g;c.fill();c.strokeStyle='#5d5a7c';c.lineWidth=2.6;c.stroke();c.beginPath();c.moveTo(-24,-5);c.lineTo(300,-5);c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=2.6;c.lineCap='round';c.stroke();
  c.beginPath();c.roundRect(300,-17,420,34,17);c.fillStyle='#e0416f';c.fill();c.strokeStyle='#7c1c44';c.lineWidth=2.6;c.stroke();c.beginPath();c.moveTo(320,-8);c.lineTo(690,-8);c.strokeStyle='#ff9ab8';c.lineWidth=5;c.stroke();c.beginPath();c.roundRect(348,-10,58,20,10);c.fillStyle='#ffd05c';c.fill();c.restore()};
 const loc=(P,s,q)=>{const a=Math.cos(P.a),b=Math.sin(P.a);return[P.x+s*a-q*b,P.y+s*b+q*a]},S1=40,GAP=23;
 const ringF=(P,s)=>[loc(P,s+6,16),loc(P,s+9,2),loc(P,s+1,-15)],ringB=(P,s)=>[loc(P,s+1,-15),loc(P,s-9,-4),loc(P,s-8,15)];
 // ---- finished stitches ----
 const link=(c,x,y,T,al=1,part=3,k=1)=>{const a=U*.5;if(part&1)yarn(c,[[x+a+6,y-1],[x+a*.2,y-15*k],[x-a+2,y-2]],T,YW,al);if(part&2)yarn(c,[[x+a+6,y+2],[x+a*.15,y+15*k],[x-a+2,y+1]],T,YW,al)};
 const art=(c,k,s,T,al=1,g=1)=>{const{xb,yb,xt,yt}=s,X=(u,o=0)=>mx(xb,xt,u)+o,Y=u=>mx(yb,yt,u);if(al<=0)return;const wd=k=='sc'||k=='blo'?[5,19,20]:[7,13,15];
  if(k=='ch'){link(c,xt,yt,T,al);return}if(k=='sl'){yarn(c,[[xb+3,yb],[xt+6,yt+6]],T,YW,al);link(c,xt,yt,T,al);return}
  if(k=='bobble'||k=='puff'){const n=k=='puff'?6:5,w=k=='puff'?30:34;for(const j of n==5?[-2,2,-1,1,0]:[-2.5,2.5,-1.5,1.5,-.5,.5]){const o=j/(n/2)*w*pop(g);yarn(c,[[xb+j*2,yb],[X(.42)+o,Y(.4)],[X(.75)+o*.8,Y(.74)],[xt+j*2,yt+14]],T,YW,al)}link(c,xt,yt,T,al);return}
  if(k=='dec'){for(const b of[s.xb2,xb])for(const o of[-1,1])yarn(c,[[b+o*5,yb],[mx(b,xt,.4)+o*13,Y(.45)],[xt+(b==xb?-6:6)*0+o*13+(b-xt)*.12,yt+10]],T,YW,al);link(c,xt,yt,T,al);return}
  const u=s.p==null?1:s.p;for(const o of[1,-1])yarn(c,[[xb+o*wd[0],yb],[X(u*.5,o*wd[1]),Y(u*.5)],[X(u,o*wd[2]),Y(u)+10]],T,YW,al);
  const wr=k=='dc'||k=='fp'?[.45]:k=='tr'?[.3,.62]:[];wr.forEach((v,i)=>{if(s.lv==null||s.lv>i)yarn(c,[[X(v,-19),Y(v)+9],[X(v,2),Y(v)+1],[X(v,20),Y(v)-10]],T,YW-1,al)});if(k=='hdc'&&u>.9)yarn(c,[[X(.8,-21),Y(.76)],[X(.8,0),Y(.76)+5],[X(.8,21),Y(.76)-1]],T,YW-2,al);
  if(u>=1)link(c,xt,yt,T,al)};
 // ---- a lesson as snapshots ----
 const kindOf=L=>L.k||(L.id in HT?L.id:{ring:'sc',slip:'sc',chain:'ch',inc:'sc',invdec:'sc',blo:'sc',fp:'dc',loop:'sc',shell:'dc',ruffle:'dc',colour:'sc',join:'sc'}[L.id]||'sc');
 const workP=(y,x=0)=>({x:X0-6+x,y:y-38,a:.045}),inP=(h,s=h.a==null?80:46)=>{const a=h.a==null?.76:h.a;return{x:h.x-Math.cos(a)*s,y:h.y-Math.sin(a)*s,a}};
 const compile=L=>{const K=kindOf(L),ringy=L.base=='ring',y0=ringy?250:TOP[K],lead=L.lead?(/T3/.test(L.lead)&&!/T2/.test(L.lead)?'hdc':/T2 Y T2/.test(L.lead)?'dc':'sc'):K,h=HT[K],yt=y0-h,py=y0-HT[lead],lv=LVL[K],ops=L.seq.trim().split(/\s+/);
  const holes=L.mode=='two'?[{x:X0,y:y0+24},{x:X0-U,y:y0+24}]:L.mode=='front2'?[{x:X0+6,y:y0+30,a:.5,cover:[0]},{x:X0-U+14,y:y0+27,a:.34,cover:[0,-1],w:46}]:L.mode=='back'?[{x:X0,y:y0+1,blo:1}]:L.mode=='post'?[{x:X0+2,y:y0+50,a:.1,post:1,w:20}]:L.mode=='layers'?[{x:X0,y:y0+46}]:[{x:X0,y:y0+24}];
  let S={st:[],cur:[],loops:[],cat:0,col:0,hole:holes[0],ins:0,ring:null,tx:0,pose:ringy?{x:X0+70,y:90,a:.5}:workP(py),dang:[],old:0,E:[X0+U*.45,py+4],fr:0};
  if(!ringy){const n=L.base=='none'?4:6;for(let i=n;i>=1;i--)S.st.push({k:lead,xb:X0+i*U,yb:y0+24,xt:X0+i*U,yt:py,c:0,ref:L.mode=='back'?1:L.mode=='post'?2:0});if(L.id=='loop')S.st.forEach(s=>S.dang.push(s.xb));S.loops=[{k:'prev',o:[X0+U*.5,L.bare?y0:py],c:0}];if(L.bare){S.st=[{k:'ch',xb:X0+U,yb:y0,xt:X0+U,yt:y0,c:0},{k:'ch',xb:X0+U*2,yb:y0,xt:X0+U*2,yt:y0,c:0},{k:'ch',xb:X0+U*3,yb:y0,xt:X0+U*3,yt:y0,c:0}];S.pose=workP(y0);S.E=[X0+U*.45,y0+4]}}
  const yb=L.mode=='back'?y0+3:L.mode=='post'?y0+56:L.mode=='layers'?y0+46:y0+24;S.st.forEach(s=>s.yb=yb);
  const F=ops.map(op=>{const s0=S,c=op[0],n=+op.slice(1)||0;let s={...S};
   if(c=='R'){s.ring={r:62,x:X0,y:y0+62};s.E=[X0+20,y0+6]}
   if(c=='I'){s.hole=holes[n]||holes[0];s.pose=inP(s.hole);s.ins=1}
   if(c=='W')s={...s,loops:[...s.loops,{k:'wrap',c:s.col}],E:null};
   if(c=='Y')s={...s,cat:1};
   if(c=='U')s={...s,loops:[...s.loops,{k:'hole',o:[s.hole.x,s.hole.y],w:s.hole.w||7,c:s.col}],cat:0,ins:0,pose:workP(Math.min(py,yt+20),0),E:[s.hole.x-6,s.hole.y]};
   if(c=='X'){s={...s,st:[...s.st,{k:'sl',xb:X0,yb,xt:X0,yt,c:0}],loops:[{k:'prev',o:[X0-U*.5,yt],c:0}],cat:0,ins:0,pose:workP(yt,-U),E:[X0-U*.55,yt+4]}}
   if(c=='T'){const keep=s.loops.slice(0,-n),fin=!keep.length,first=s.loops.length==1&&L.base!='none'&&!s.st.length&&ringy;const xt=X0+s.tx+(L.mode=='two'||L.mode=='front2'?-U*.5:0);
    if(fin){const a={k:first?'ch':K=='sc'&&L.mode=='two'?'dec':K,xb:X0,yb,xt,yt:first?y0-34:yt,c:s.loops[s.loops.length-1].c,g:0,ref:L.mode=='back'?1:L.mode=='post'?2:0};if(L.mode=='two')a.xb2=X0-U;if(L.mode=='front2'){a.xb=X0-U*.42}if(L.base=='none')a.yt=y0;if(first)a.up=1;s={...s,st:[...s.st,a],cur:[],loops:[{k:'prev',o:[xt-(first?0:U*.5),a.yt],c:s.col}],pose:workP(a.yt,s.tx-(first?0:U)+(L.mode=='two'||L.mode=='front2'?-U*.5:0)),E:[xt-U*.5-4,a.yt+4],leg:0}}
    else{const sp=L.spread,j=s.leg||0,lvN=sp?1:(s.cur.length?s.cur[0].lv:0)+1,p=lv[lvN-1],xx=sp?xt+(j-2)*13:xt,q={k:K=='bobble'?'dc':K,xb:X0+(sp?(j-2)*2:0),yb,xt:mx(X0,xx,1),yt,p,lv:lvN,c:s.col},o=[mx(q.xb,xx,p),mx(yb,yt,p)+6];s={...s,cur:sp?[...s.cur,q]:[q],loops:[...keep,{k:'post',o,c:s.col}],pose:workP(Math.min(py,yt+20),0),E:[o[0]-6,o[1]],leg:j+1}}
    s.cat=0}
   if(c=='N'){if(ringy){s.st=s.st.map(q=>({...q,ang:(q.ang||0)+60}));s.pose=workP(yt);s.loops=[{...s.loops[0],o:[X0+38,yt+22]}];s.E=[X0+30,yt+26]}else{const m=v=>v+U;s={...s,st:s.st.map(q=>({...q,xb:m(q.xb),xt:m(q.xt),xb2:q.xb2&&m(q.xb2)})).filter(q=>q.xb<W+U*2),loops:s.loops.map(l=>({...l,o:[m(l.o[0]),l.o[1]]})),pose:{...s.pose,x:s.pose.x+U},E:[s.E[0]+U,s.E[1]],dang:s.dang.map(m),mv:1}}s.tx=0}
   if(c=='L'){const v=U*.5,g=q=>({...q,xt:q.xt+v});s={...s,st:s.st.map(q=>q.k=='ch'&&L.bare?q:g(q)),loops:s.loops.map(l=>({...l,o:[l.o[0]+v,l.o[1]]})),tx:-U*.5,pose:workP(yt,-U*.35),E:[s.E[0]+v,s.E[1]]}}
   if(c=='C')s={...s,col:1,old:1};if(c=='D')s={...s,dang:[...s.dang,X0]};if(c=='P')s={...s,ring:{...s.ring,r:n?Math.max(13,n*.62):18}};
   S={...s,mv:0};return{op,s0,s1:s,n:S.loops.length}});
  return{F,K,y0,yt,yb,ringy}};
 const DUR={W:.95,Y:.95,I:1.05,U:1.15,T:1.45,X:1.55,N:.6,L:.7,C:1.2,D:1.2,R:1.5,P:1.3};
 const make=(L,cols=['#f4a3b5','#6fa9e6','#ffc94d'])=>{const Q=compile(L),F=Q.F,B=tone(cols[0]),C=[tone(cols[1]),tone(cols[2])],G2=tone('#8fd0a5');let flow=0;
  const row=(c,y,off,T,part)=>{for(let i=-5;i<=8;i++){const x=X0+i*U+off;for(const o of[1,-1])yarn(c,[[x+o*5,y+HT.sc+18],[x+o*18,y+HT.sc*.5+8],[x+o*17,y+10]],T)}for(let i=-5;i<=8;i++)link(c,X0+i*U+off,y,T)};
  const draw=(i,t,cv,view={})=>{const f=F[i],{op,s0,s1}=f,c0=op[0],n=+op.slice(1)||0,e=ez(t),D=Math.min(2.5,window.devicePixelRatio||1),w=Math.round(cv.clientWidth*D)||W,h=Math.round(w*(view.ratio||.72));if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}
   const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);const k=Math.max(w/W,Math.min(h/HH,w/W*1.35)),K=Math.min(w/W*1.3,h/HH>w/W?Math.min(h/HH,w/W*1.25):w/W);c.save();const sc=h<w*.72?Math.min(w/W,h/(HH*.92)):K;c.translate(w/2,h/2);c.scale(view.left?-sc:sc,sc);c.translate(-W/2+(view.left?0:0)-(sc>w/W?-(W/2-X0)*.4:0),-HH/2);
   const a=s0.pose,b=s1.pose,lp=(A,Bp,q)=>({x:mx(A.x,Bp.x,q),y:mx(A.y,Bp.y,q),a:mx(A.a,Bp.a,q)});let P=lp(a,b,e),ins=null,H=s1.hole;
   if(c0=='I'){if(s0.ins){P=lp(a,b,e);ins=H}else{const m=inP(H,H.post?-90:-46);if(t<.5)P=lp(a,m,ez(t,0,.5));else{P=lp(m,b,ez(t,.5,1));ins=H}}}
   if(c0=='Y'&&s1.ins)ins=H;
   if(c0=='U'){const m=inP(H,H.post?-70:-44);if(t<.5){P=lp(a,m,ez(t,0,.5));ins=H}else P=lp(m,b,ez(t,.5,1))}
   const rmN=c0=='T'?n:c0=='X'?1:0;
   if(c0=='T'){const dd=S1+Math.min(GAP,170/Math.max(1,s0.loops.length-1))*(n-1)+44,m={x:loc(a,dd,0)[0],y:loc(a,dd,0)[1],a:a.a};P=t<.5?lp(a,m,ez(t,0,.5)):lp(m,b,ez(t,.55,1))}
   if(c0=='X'){const m=inP(H,-150);if(t<.55){P=lp(a,m,ez(t,0,.55));ins=H}else P=lp(m,b,ez(t,.58,1))}
   if(c0=='W'||c0=='Y'){P={...P,y:P.y-5*Math.sin(t*Math.PI)}}
   flow+=.0;
   const swing=(c0=='W'||c0=='Y'||c0=='D')?Math.sin(t*Math.PI):0,Gp=[X0-196,Math.min(P.y+26,Q.y0-54)-swing*26],TC=C[s1.col],late=ez(t,.52,.86);
   // what is on the hook
   const loops=[],gone=[];const R0=s0.loops,R1=s1.loops,sIn=ins||c0=='I'||s0.ins?1:0,S=(j,N,pz)=>S1+Math.min(GAP,170/Math.max(1,N-1))*(N-1-j)+pz;
   const pad=(s,q)=>s.ins?64:0,pz=mx(pad(s0),pad(s1),c0=='I'?ez(t,.2,.6):c0=='U'?ez(t,.45,.8):e);
   if(rmN){R0.forEach((l,j)=>{const N=R0.length;if(j<N-rmN)loops.push({...l,s:mx(S(j,N,pz),S(j,R1.length,pz),late),o:l.o});else gone.push({...l,s:S(j,N,0)})})}else R0.forEach((l,j)=>{const m=R1[j];if(m)loops.push({...m,s:mx(S(j,R0.length,pz),S(j,R1.length,pz),c0=='U'?ez(t,.5,.95):c0=='W'?ez(t,.55,1):e),o:l.o&&m.o?mp(l.o,m.o,e):m.o})});
   const made=(c0=='U'||c0=='T'||c0=='X')?R1[R1.length-1]:null,catE=c0=='Y'?t:c0=='W'?t:s0.cat?1:0;
   if(made&&t>=.5&&c0!='X'||made&&t>=.6)loops.push({...made,s:mx(2,S1,ez(t,.55,.95)),fresh:1});
   // strand from the last fixed point to the hook, the yarn over, and the working yarn to the ball
   const last=R0[R0.length-1],E0=c0=='N'||c0=='L'?mp(s0.E||[0,0],s1.E||[0,0],e):s0.E||(last?loc(P,(c0=='W'?S(R0.length-1,R0.length+1,pz)*1:S(R0.length-1,R0.length,pz))-8,16):[X0,Q.y0]);
   const far=g=>[[mx(g[0],-70,.45),g[1]-6],[-70,g[1]+16]],tailB=[],tailF=[],catB=[],catF=[];
   const over=(q,s)=>{const L_=(x,y)=>loc(P,s+x,y);if(q<.45){const k=ez(q,0,.45),m=mp(L_(-6,26),L_(-8,-34),k);tailB.push([E0,m,Gp,...far(Gp)])}else{const k=ez(q,.45,1),en=mp(L_(-22,-26),L_(-3,15),k),md=mp(L_(-6,-24),L_(7,1),k);catB.push([E0,L_(8,3),L_(1,-15)]);catF.push([L_(1,-15),md,en]);const v=[en,mp(en,Gp,.45),Gp,...far(Gp)];(q<.8?catF:tailB).push(v)}};
   if(c0=='W')over(t,mx(4,S1,ez(t,.6,1)));else if(c0=='Y')over(t,2);
   else if(made&&(t<.5||c0=='X'&&t<.6)){over(1,2);if(c0=='U'||c0=='X'){const z=loc(P,0,0),hh=[H.x,H.y],pass=(z[0]-hh[0])*Math.cos(P.a)+(z[1]-hh[1])*Math.sin(P.a)>4;if(pass){catB.length=0;tailB.length=0;catB.push([[hh[0]+7,hh[1]],loc(P,8,5),loc(P,1,-15)]);catF.length=0;catF.push([loc(P,1,-15),loc(P,7,1),loc(P,-3,15),[hh[0]-6,hh[1]]]);tailB.push([hh,[hh[0]-34,Q.y0-34],Gp,...far(Gp)])}}}
   else{const E=made?s1.E:c0=='C'?s0.E||E0:c0=='I'&&!s0.ins&&last&&last.k=='wrap'?E0:(c0=='N'||c0=='L')?E0:s1.E||E0;if(!(c0=='R'))tailB.push([E,[mx(E[0],Gp[0],.45),mx(E[1],Gp[1],.45)+(E[1]>Gp[1]+60?-10:12)],Gp,...far(Gp)])}
   // ---- paint, back to front ----
   const clip=(H,side)=>{const x=Math.cos(P.a),y=Math.sin(P.a),B=1500,o=side*1;c.beginPath();const p=(u,v)=>[H.x+x*u-y*v,H.y+y*u+x*v];const q=[p(0,-B),p(o*B,-B),p(o*B,B),p(0,B)];q.forEach((r,i)=>i?c.lineTo(r[0],r[1]):c.moveTo(r[0],r[1]));c.closePath();c.clip()};
   const hook=()=>{c.save();c.translate(P.x,P.y);c.rotate(P.a);hookArt(c);c.restore()};
   const mv=c0=='N'&&!Q.ringy?e*U:0,see=L.id=='loop'?.4:1;
   const dang=(x,q)=>{const y=Q.y0+26,k=ez(q),l=150*k;yarn(c,[[x+10,y-16],[x+24,y+l*.35],[x+20,y+l*.85],[x,y+l],[x-20,y+l*.85],[x-22,y+l*.35],[x-10,y-16]],C[0])};
   s1.dang.forEach((x,j)=>{const nw=j>=s0.dang.length;dang(c0=='N'?mx(s0.dang[j],x,e):x,nw?t:1)});
   if(s1.old){const q=c0=='C'?ez(t,.1,.75):1,E=s0.E||s1.E,x0=(c0=='N'?0:0);const O=s1.oldE||(s1.oldE=c0=='C'?E:s0.oldE)||E;if(c0=='N'){s1.oldE=[ (s0.oldE||E)[0]+U,(s0.oldE||E)[1]]}else if(!s1.oldE)s1.oldE=s0.oldE;const z=c0=='N'?mp(s0.oldE||E,s1.oldE,e):s1.oldE||E;const A=[z,mp([mx(z[0],Gp[0],.45),mx(z[1],Gp[1],.45)],[z[0]+4,z[1]+70],q),mp(Gp,[z[0]+30,z[1]+150],q),mp([-70,Gp[1]],[z[0]+70,HH+60],q)];yarn(c,A,C[0])}
   const tq=c0=='C'?ez(t,.45,1):1;tailB.forEach(p=>{if(c0=='C'){const d=(1-tq)*340;p=p.map((v,j)=>[v[0]-(j?d*.6:0),v[1]-(j?d*.5:0)])}if(c0!='C'||t>.42)yarn(c,p,TC,YW,c0=='C'?ez(t,.42,.55):1)});
   if(ins){c.save();clip(ins,-1);catB.forEach(p=>yarn(c,p,TC));hook();catF.forEach(p=>yarn(c,p,TC));c.restore()}
   if(L.base=='row'){const paint=c=>{row(c,Q.y0+HT.sc+6,((U/2+mv)%U),B);row(c,Q.y0,mv%U,B);if(L.mode=='layers')row(c,Q.y0+22,mv%U,G2)};if(see<1){const o=draw.o=draw.o||document.createElement('canvas');o.width=w;o.height=h;const q=o.getContext('2d');q.setTransform(c.getTransform());paint(q);c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=see;c.drawImage(o,0,0);c.restore()}else paint(c)}
   // ring
   if(s1.ring){const r=mx(s0.ring?s0.ring.r:62,s1.ring.r,e),x=X0,y=Q.y0+r,q=c0=='R'?ez(t,.05,.95):1,A=[],N=30;for(let j=0;j<=N;j++){const an=(-52-388*(j/N))*Math.PI/180;A.push([x+Math.cos(an)*r,y+Math.sin(an)*r])}const tl=[[x+150,HH+30],[x+118,y+150],[x+Math.max(r+22,46),y+40]];let A2=[...tl,...A];if(c0=='R'){const ln=A2.map((_,j)=>[x+230-j*17,y+58+Math.sin(j*.45)*9]);A2=A2.map((v,j)=>mp(ln[j],v,ez(q,j/A2.length*.5,.5+j/A2.length*.5)));const en=A2[A2.length-1];yarn(c,[en,mp([en[0]-90,en[1]+8],[en[0]-70,en[1]-44],q),mp([-70,en[1]+6],[Gp[0]-40,Gp[1]],q),[-80,mx(en[1]+20,Gp[1]+10,q)]],TC)}yarn(c,A2,TC)}
   // stitches already made
   const put=(q,al,g)=>{if(q.up){c.save();if(q.ang){const r=s1.ring.r;c.translate(X0,Q.y0+(s1.ring?mx(s0.ring.r,s1.ring.r,e):62));c.rotate(q.ang*Math.PI/180);c.translate(-X0,-(Q.y0+62))}yarn(c,[[X0+5,Q.y0+20],[X0+12,Q.y0-12],[X0,Q.y0-32],[X0-12,Q.y0-12],[X0-5,Q.y0+20]],C[q.c],YW,al);c.restore();return}
    if(Q.ringy&&q.ang!=null){const r0=s0.ring.r,r=mx(r0,s1.ring.r,e);c.save();c.translate(X0,Q.y0+r);c.rotate(q.ang*Math.PI/180);c.translate(-X0,-(Q.y0+r)+(0));const z={...q,yb:Q.y0+Math.min(24,r*.4),yt:q.yt};art(c,q.k,z,C[q.c],al,g);c.restore()}else art(c,q.k,q,C[q.c],al,g)};
   const N0=s0.st.length,keepN=s1.st.length-(c0=='T'||c0=='X'?s1.st.length-N0:0);
   s1.st.forEach((q,j)=>{if(j>=N0&&(c0=='T'||c0=='X'))return;let o=s0.st[s0.st.length-s1.st.length+j]||q;if(c0!='N')o=s0.st[j]||q;const z={...q};if(c0=='N'||c0=='L'){z.xb=mx(o.xb,q.xb,e);z.xt=mx(o.xt,q.xt,e);if(q.xb2)z.xb2=mx(o.xb2,q.xb2,e);if(Q.ringy)z.ang=mx(o.ang||0,q.ang||0,e)}put(z,1,1)});
   const fin=s1.st.length>N0;s0.cur.forEach(q=>{if(fin||L.spread)art(c,q.k,q,C[q.c],fin?1-ez(t,.52,.7):1);else if(!s1.cur.length||c0!='T')art(c,q.k,q,C[q.c],1)});
   if(!fin)s1.cur.slice(L.spread?s0.cur.length:0).forEach(q=>{const o=!L.spread&&s0.cur[0];art(c,q.k,{...q,p:mx(o?o.p:0,q.p,late),lv:late>.6?q.lv:q.lv-1},C[q.c],o?1:ez(t,.56,.66))});
   if(fin&&t>.5)s1.st.slice(N0).forEach(q=>{const g=ez(t,.52,.9);put({...q,p:q.k=='sc'||q.k=='dc'||q.k=='tr'||q.k=='hdc'?mx(.55,1,ez(t,.5,.72)):null},ez(t,.5,.68),g)});
   // loops on the hook: back halves, hook, front halves
   const org=l=>l.k=='wrap'?null:l.k=='hole'?[[l.o[0]+l.w,l.o[1]],[l.o[0]-l.w,l.o[1]]]:l.k=='post'?[[l.o[0]+9,l.o[1]],[l.o[0]-9,l.o[1]]]:[[l.o[0]+7,l.o[1]+3],[l.o[0]-3,l.o[1]+1]],
    side=(l,PP,q=0)=>{const o=org(l),f=ringF(PP,l.s),b=ringB(PP,l.s);let A=o?[o[0],mp(o[0],f[0],.6),...f]:[...f],Z=o?[...b,mp(b[2],o[1],.4),o[1]]:[...b];if(q){const m=l.o?[mx(X0+s0.tx,l.o[0],.3),Q.yt+20]:[X0,Q.yt+34],u=p=>mp(p,m,q*.8);A=A.map(u);Z=Z.map(u)}return[A,Z]};
   const col=l=>C[l.c],gq=ez(t,.5,.78),live=loops.map(l=>[l,...side(l,P)]),dead=gone.map(l=>[l,...side(l,a,gq)]);
   dead.forEach(([l,,z])=>yarn(c,z,col(l),YW,1-ez(t,.58,.78)));live.forEach(([l,,z])=>yarn(c,z,col(l)));
   if(ins){c.save();clip(ins,1);const past=catB.length&&!s1.ins;if(past)catB.forEach(p=>yarn(c,p,TC));hook();if(past)catF.forEach(p=>yarn(c,p,TC));c.restore()}else{catB.forEach(p=>yarn(c,p,TC));hook()}
   live.forEach(([l,z])=>yarn(c,z,col(l)));if(!ins)catF.forEach(p=>yarn(c,p,TC));dead.forEach(([l,z])=>yarn(c,z,col(l),YW,1-ez(t,.58,.78)));
   // strands that lie over the hook
   if(ins&&H.cover)H.cover.forEach(j=>link(c,X0+j*U,Q.y0,B,1,2));if(ins&&H.post)for(const o of[1,-1])yarn(c,[[X0+o*5,Q.y0+HT.sc+18],[X0+o*18,Q.y0+HT.sc*.5+8],[X0+o*17,Q.y0+10]],B);
   c.restore();
   // soft fade at the sides and bottom, so nothing is cut off
   c.globalCompositeOperation='destination-in';let g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.13,'#000');g.addColorStop(.87,'#000');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h);g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.05,'#000');g.addColorStop(.86,'#000');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'};
  return{F,L,dur:F.map(f=>DUR[f.op[0]]),draw,free(){}}};
 // ---- the small 3D hook used in build mode ----
 const nz=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const hookMesh=()=>{const T=THREE,g=new T.Group(),m=(c,r)=>new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:r}),mt=m('#d9dbe6',.35),hd=m('#e0416f',.6),cyl=(r1,r2,a,b,k)=>{const c=new T.Mesh(new T.CylinderGeometry(r2,r1,b-a,20),k);c.rotation.z=-Math.PI/2;c.position.x=(a+b)/2;g.add(c)};cyl(.09,.09,-.16,.2,mt);cyl(.09,.16,.18,.45,mt);cyl(.16,.16,.45,3.4,mt);cyl(.16,.27,3.4,3.7,hd);cyl(.27,.27,3.7,8,hd);const h=new T.Mesh(new T.SphereGeometry(1,20,14),mt);h.scale.set(.28,.165,.165);h.position.x=-.3;g.add(h);const e=new T.Mesh(new T.SphereGeometry(.27,16,12),hd);e.position.x=8;g.add(e);return g};
 const place=(m,P)=>{const T=THREE,d=nz(P.d),k=d[1],u=nz([-d[0]*k,1-d[1]*k,-d[2]*k]),f=cr(d,u),M=new T.Matrix4().makeBasis(new T.Vector3(...d),new T.Vector3(...u),new T.Vector3(...f));M.setPosition(...P.p);m.matrixAutoUpdate=false;m.matrix.copy(M);m.matrixWorldNeedsUpdate=true};
 return{make,hookMesh,place}})();
