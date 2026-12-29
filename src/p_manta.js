const OPT={size:'l',y:'w',edge:'plain'};
// two sizes of stitch, same finished size. Rows after the middle undo the first half in reverse.
const Y={
w:{R:90,W:5.556,H:6.25,full:17,half:36,dec:[5,9,13,17],te:[18,26],tr:27,len:30,hook:'4.5 mm hook',wt:'Worsted weight (4).',g:'16 single crochet and 18 rows should measure 10 × 10 cm.',
 fin:[7,14,14],tail:[41,11,13,16],sp:[37,26,14],eye:[35,56],ei:4,f:['37–44','47–54'],tl:'45–46',gap:[62,87],gapt:'rows 62–87, or rows 4–29 on the other side',edge:186,xt:3,key:'mantaW'},
c:{R:70,W:7.14,H:8.33,full:13,half:28,dec:[5,9,13],te:[14,20],tr:22,len:31,hook:'5.5 mm hook',wt:'Chunky weight (5).',g:'12 single crochet and 14 rows should measure 10 × 10 cm.',
 fin:[5,10,11],tail:[31,8,10,12],sp:[46,32,18],eye:[27,44],ei:3,f:['29–34','37–42'],tl:'35–36',gap:[48,68],gapt:'rows 48–68, or rows 3–23 on the other side',edge:144,xt:2,key:'manta'},
// large: the same outline, 1.4 times the rows and stitches
wL:{R:126,W:5.556,H:6.25,full:24,half:50,dec:[5,9,13,17,21],te:[24,36],tr:37,hook:'4.5 mm hook',wt:'Worsted weight (4).',g:'16 single crochet and 18 rows should measure 10 × 10 cm.',
 fin:[10,20,20],tail:[57,16,18,22],sp:[49,37,26],eye:[49,78],ei:6,f:['52–62','65–75'],tl:'62–65',gap:[88,113],gapt:'rows 88–113, or rows 14–39 on the other side',edge:258,xt:3},
cL:{R:98,W:7.14,H:8.33,full:18,half:40,dec:[5,9,13,17],te:[20,28],tr:29,hook:'5.5 mm hook',wt:'Chunky weight (5).',g:'12 single crochet and 14 rows should measure 10 × 10 cm.',
 fin:[7,14,15],tail:[43,12,14,16],sp:[62,46,32],eye:[38,61],ei:4,f:['41–48','51–58'],tl:'48–51',gap:[69,89],gapt:'rows 69–89, or rows 10–30 on the other side',edge:204,xt:4}};
let y='w',P,R,W,H,hd,tl,F,B,N;
let Q=1;const big=()=>OPT.size=='l',Z=()=>big()?4:3;const counts=()=>{P=Y[y+(big()?'L':'')];Q=P.R*P.W/500;({R,W,H}=P);hd={};tl={};const h=R/2;
 for(let i=2;i<=R;i++){hd[i]=0;tl[i]=0}
 for(let i=2;i<=P.full;i++)hd[i]=1;for(let i=P.full+1;i<=P.half;i+=2)hd[i]=1;
 for(const i of P.dec)tl[i]=-1;for(let i=P.te[0];i<=P.te[1];i+=2)tl[i]=1;for(let i=P.tr;i<=h;i++)tl[i]=1;
 for(let j=h+2;j<=R;j++){hd[j]=-hd[R+2-j];tl[j]=-tl[R+2-j]}
 F=[0,1];B=[0,1];for(let i=2;i<=R;i++){F[i]=F[i-1]+hd[i];B[i]=B[i-1]+tl[i]}
 N=F.map((f,i)=>f+B[i])};
counts();
const ops=i=>{if(i==1)return['s','s'];const e=i%2==0,a=e?hd[i]:tl[i],z=e?tl[i]:hd[i];
 const k=v=>v>0?1:v<0?2:0,m=N[i-1]-k(a)-k(z),o=[];if(a)o.push(a>0?'i':'d');for(let q=0;q<m;q++)o.push('s');if(z)o.push(z>0?'i':'d');return o};
const text=i=>{if(i==1)return'Chain 3. Sc in the 2nd chain from the hook and in the next chain. Clip a marker on the last stitch: that side is the head edge.';
 const o=ops(i),p=[],nm={i:'increase',d:'decrease'};const s=o.filter(x=>x=='s').length;
 if(o[0]!='s')p.push(nm[o[0]]);p.push(s==o.length?'sc in all '+s+' stitches':s==1?'1 sc':'sc in next '+s);if(o.length>1&&o.at(-1)!='s')p.push(nm[o.at(-1)]);
 const t=p.join(', ');return t[0].toUpperCase()+t.slice(1)+'.'};
const SP=[[0,0,-55],[0,62,-88],[1,30,-125],[1,112,-78],[1,158,-45],[1,70,-28],[1,0,15],[2,0,-108],[2,95,-118],[2,196,-34],[2,118,-28],[2,28,50],[2,0,82]];
const X=i=>(i-(R+1)/2)*W;
const PT={},rp=(o,n)=>Array(n).fill(o);
const variant=()=>{y=OPT.y;counts();const n=N.slice(1),[a,b,k]=P.fin,note={1:'Chain 1 and turn at the start of every row after this one. That chain doesn’t count as a stitch.',2:'Even rows run head to tail, odd rows run tail to head.',[R/2+1]:'You’re at the middle. The second half mirrors the first.'};
 PT.top={t:'Top panel',n,blo:[],rows:1,note};PT.belly={t:'Belly panel',n,blo:[],rows:1,note};const z=Z(),stop={};stop[z-2]='For a small spot, stop here. Make 10.';stop[z-1]='For a medium spot, stop here. Make 9.';stop[z]='This is a large spot. Make 3. Leave a 25 cm end on every spot for sewing.';PT.spots={t:'Spots',n:[6,12,18,24].slice(0,z),blo:[],note:stop};
 PT.fin={t:'Head fin',n:[a,...rp(b,k-1)],blo:[],note:{[k]:'Fasten off, press flat and leave unstuffed. To curl it, run a strand up the inner side, pull gently and knot it.'}};PT.tail={t:'Tail',n:[P.tail[0]-1,P.tail[0]-1],blo:[],rows:1,note:{2:'The slip stitch end is the thin tip.'}}};
const rtext=(k,i)=>{const[a,b]=P.fin,[ch,sl,sc,hc]=P.tail;if(k=='top'||k=='belly')return text(i);if(k=='spots')return['6 sc in a magic ring.','2 sc in each stitch around.','*1 sc in the next stitch, 2 sc in the next* 6 times.','*Sc in next 2, 2 sc in the next* 6 times.'][i-1];if(k=='fin')return i==1?a+' sc in a magic ring.':i==2?'2 sc in each stitch around.':'Sc in each stitch around.';return i==1?'Chain '+ch+'.':'Starting in the 2nd chain from the hook: slip stitch in '+sl+', sc in '+sc+', hdc in '+hc+'.'};
const rops=(k,i)=>{const[a,b]=P.fin,[ch,sl,sc,hc]=P.tail;if(k=='top'||k=='belly')return ops(i);if(k=='spots')return i==1?rp('s',6):i==2?rp('i',6):rp([...rp('s',i-2),'i'],6).flat();if(k=='fin')return i==1?rp('s',a):i==2?rp('i',a):rp('s',b);return i==1?rp('l',ch-1):[...rp('l',sl),...rp('s',sc),...rp('h',hc)]};
// where each spot goes: rows, then stitches in from the head edge
const spots=()=>[0,1,2].map(q=>['Large: ','Medium: ','Small: '][q]+SP.filter(s=>s[0]==q).map(([z,x,v])=>{const c=R/2,i=x?Math.round((R+1)/2-x*Q/W):c,s=Math.max(1,Math.round(v*Q/H+F[i]+.5));return(x?'rows '+i+' and '+(R+1-i):'middle, rows '+c+'–'+(c+1))+', '+s+' in'}).join('; ')+'.').join('\n');
const buildManta=()=>{const flat=0;const{V,part,rev,occlude,ball,strand,wool,T}=Yarn,big=y=='c',o={mat:wool(.34,.3),hairs:Q>1.2?2:big?4:3,len:big?4.4:3.4,fuzz:.42,fat:1},ps=[];
 const top=[],bot=[];for(let i=1;i<=R;i++){top.push(V(X(i),F[i]*H,0));bot.push(V(X(i),-B[i]*H,0))}
 const sm=a=>a.map((p,i)=>{let s=0,n=0;for(let k=-2;k<=2;k++){const q=a[i+k];if(q){s+=q.y;n++}}return V(p.x,s/n,0)});
 const ring=[...sm(top),V(253*Q,2*Q,0),...sm(bot).reverse(),V(-253*Q,2*Q,0)];
 const dist=(x,y)=>{let m=1e9;for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy))),q=(x-a.x-t*dx)**2+(y-a.y-t*dy)**2;if(q<m)m=q}return Math.sqrt(m)};
 const lift=x=>flat?0:Q*(46*(x/250/Q)**2-6);
 const zf=(x,y,m)=>{if(flat)return 0;const k=1-Math.min(dist(x,y)/80/Q,1);return lift(x)+m*((m>0?5:8)+34*Q*(1-.6*Math.pow(Math.min(1,Math.abs(x)/250/Q),1.4))*Math.sqrt(Math.max(0,1-k*k)))};
 const fr=(x,y,m)=>{const e=3,z=zf(x,y,m),a=Math.max(-1.6,Math.min(1.6,(zf(x+e,y,m)-zf(x-e,y,m))/(2*e))),b=Math.max(-1.6,Math.min(1.6,(zf(x,y+e,m)-zf(x,y-e,m))/(2*e)));return{p:V(x,y,z),dx:V(1,0,a),dy:V(0,1,b),n:V(-a,-b,1).normalize().multiplyScalar(m)}};
 const panel=(m,name,c)=>{const st=[],ends=[];for(let i=1;i<=R;i++){for(let k=0;k<N[i];k++){const f=fr(X(i),(F[i]-k-.5)*H,m),s=i%2?1:-1;st.push({p:f.p,t:f.dy.clone().normalize().multiplyScalar(-s*m),u:f.dx.clone().normalize().multiplyScalar(s),n:f.n,w:H*Math.min(1.7,f.dy.length()),h:W*Math.min(1.7,f.dx.length()),w0:H,h0:W})}ends.push(st.length)}
  const p=part(name,st,ends,c,o);ps.push(p);return p};
 panel(1,'top',0);
 panel(-1,'belly',1);
 // edging: one stitch per row end
 {const L=[],pts=ring.concat(ring[0]);let need=0;for(let i=0;i<ring.length;i++){const a=pts[i],b=pts[i+1],d=a.distanceTo(b);let q=need;while(q<d){L.push([a.clone().lerp(b,q/d),b.clone().sub(a).normalize()]);q+=W*1.12}need=q-d}
  const st=L.concat(L.map(([p,t])=>[p,t,1])).map(([p,t,q])=>{const n=V(-t.y,t.x,0);return{p:V(p.x,p.y,lift(p.x)+(q?1.5:0)).addScaledVector(n,q?-2.5:4.5),t:V(0,0,1),u:t.clone(),n:n.clone(),w:W*2.4,h:W*1.25,w0:W*1.6,h0:W*1.6}});ps.push(part('edge',st,[st.length],0,o));
  // edge variations, worked into the P.edge stitches of the joining round
  if(OPT.edge!='plain'){const n=240*2,per=Yarn.loopLen(ring.map(p=>({p}))),b=[];let i=0,acc=0;for(let k=0;k<n;k++){const q=k/n*per;let a=ring[i],c=ring[(i+1)%ring.length];while(acc+a.distanceTo(c)<q){acc+=a.distanceTo(c);i++;a=ring[i%ring.length];c=ring[(i+1)%ring.length]}const p=a.clone().lerp(c,(q-acc)/a.distanceTo(c)),t=c.clone().sub(a).normalize(),nn=V(-t.y,t.x,0);b.push({p:V(p.x,p.y,lift(p.x)).addScaledVector(nn,8),o:nn,z:V(0,0,1)})}
   for(let q=0;q<2;q++){const O=b.map((e,k)=>{const v=V(0,0,0);for(let d=-7;d<=7;d++)v.add(b[(k+d+n)%n].o);return v.normalize()});b.forEach((e,k)=>e.o=O[k])}
   const f=OPT.edge=='ruffle'?Yarn.ruffle(b,[[P.edge*2,'dc']],W,W,Math.round((big?26:32)*Q)):Yarn.shells(b,P.edge/6,W*1.15,W,{spread:1.2});ps.push(part('trim',f.st,[f.st.length],3,o))}}
 // spots follow the surface. All 22 grow together, one round at a time
 {const st=[],ends=[];for(let q=1;q<=Z();q++){for(const[z,x0,v0]of SP)if(q<=Z()-z)for(const u of x0?[x0*Q,-x0*Q]:[0]){const v=v0*Q;const n=6*q,k=P.sp[z]/2/(Z()-z),r=(q-.5)*k;for(let j=0;j<n;j++){const a=(j+q%2*.5)/n*6.2832,f=fr(u+Math.cos(a)*r,-v+Math.sin(a)*r,1),e=f.dx.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.dy,Math.sin(a)).normalize();st.push({p:f.p.addScaledVector(f.n,W*.62),t:e.clone().cross(f.n).normalize(),u:e,n:f.n,w:6.2832*Math.max(r,k*.6)/n,h:k*1.05,w0:k*.9,h0:k*.9})}}ends.push(st.length)}ps.push(part('spots',st,ends,2,o))}
 // head fins curl inwards, tail trails behind
 const curve=(pts)=>{const c=new T.CatmullRomCurve3(pts),L=c.getLength();return[s=>{const u=Math.max(0,Math.min(1,s/L));return{c:c.getPointAt(u),T:c.getTangentAt(u),U:V(0,0,1)}},L]};
 for(const m of[1,-1]){const[at,L]=curve([V(m*12,238,-14),V(m*26,243,-4),V(m*38,226,2),V(m*35,200,2),V(m*29,168,0)].map(v=>v.multiplyScalar(Q))),n=[P.fin[0],P.fin[1],...Array(P.fin[2]-2).fill(P.fin[1])];const q=rev(n,H,L/n.length*1.02,at,{su:.62,dome:.6});ps.push(part(m>0?'fin1':'fin2',q.st,q.ends,0,o))}
 // tail: a foundation chain, then one row back along it, from the thin tip to the body
 {const by=-B[R/2]*H,[at,L]=curve([[0,8,-4],[6,-60,-14],[46,-112,-18],[98,-150,-10],[118,-212,4]].map(v=>V(v[0]*Q,by+v[1]*Q,v[2]*Q))),[ch,sl,sc]=P.tail,n=ch-1,w=L/n,st=[],put=(j,k,up)=>{const f=at((j+.5)*w),t=f.T.clone().multiplyScalar(up?-1:1),s=V(-f.T.y,f.T.x,0).normalize(),h=Yarn.ST[k].hh*W,d=up?h/2:-W*.2;st.push({p:f.c.clone().addScaledVector(s,d),t,u:up?s:s.clone().negate(),n:V(0,0,1),w,h:up?h:W*.45,w0:W,h0:W,k})};
  for(let j=0;j<n;j++)put(j,'sl',0);for(let j=0;j<n;j++)put(n-1-j,j<sl?'sl':j<sl+sc?'sc':'hdc',1);ps.push(part('tail',st,[n,2*n],0,o))}
 occlude(ps.filter(p=>p.name!='spots'),13);
 const g=new T.Group();ps.forEach(p=>g.add(p.g));
 for(const m of[1,-1]){const f=fr(m*60*Q,146*Q,1),p=f.p.clone().addScaledVector(f.n,4.5);ps[0].g.add(ball(p,7*Q,'#0b0f14'),ball(p.clone().addScaledVector(f.n,5.2*Q).add(V(-1.8,1.8,.6)),1.9*Q,'#ffffff',.4))}
 const ln=[];const sew=pts=>{const m=strand(pts.map(([x,v])=>{const f=fr(x*Q,v*Q,-1);return f.p.addScaledVector(f.n,3.4)}),2.6);ps[1].g.add(m);ln.push(m)};
 for(const m of[1,-1])for(let k=0;k<5;k++)sew([[m*82,112-k*17],[m*64,105-k*17],[m*46,107-k*17]]);sew([[-46,152],[-24,143],[0,140],[24,143],[46,152]]);
 const box=new T.Box3();ps.forEach(p=>box.union(p.box));return{ps,g,box,by:n=>ps.find(p=>p.name==n),tint:c=>ln.forEach(l=>l.material.color.set(c[0]).convertSRGBToLinear())}};