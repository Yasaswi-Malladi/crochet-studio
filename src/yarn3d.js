// yarn3d: every crochet stitch is one instanced pair of yarn lobes
const Yarn=window.THREE&&(()=>{const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z);let R3;
 try{R3=new T.WebGLRenderer({antialias:false,alpha:true});}catch(e){return null}
 R3.outputEncoding=T.sRGBEncoding;R3.setClearColor(0,0);
 // ---- stitch library. hh = height in single crochet rows; strands are [from, to, radius] in stitch widths ----
 // each leg of the V dives in at the bottom, bows out over the surface and tucks away at the top, the way a loop does
 const vee=(y,k=1)=>[1,-1].map(m=>[[[m*.03,y-.68*k,-.20],[m*.10,y-.40*k,.02],[m*.27,y+.04*k,.085],[m*.44,y+.42*k,.03],[m*.48,y+.66*k,-.18]],.325]);
 const top=y=>[[[.03,y-.42,.1],[.46,y+.12,.06],.28],[[-.03,y-.42,.06],[-.46,y+.12,.02],.28]];
 const post=(a,b,z=0,q=.27)=>[[[-.15,a,z],[.12,b,z+.05],q],[[.15,a,z],[-.12,b,z],q]];
 const wrap=(y,z=.2)=>[[[-.27,y-.13,z],[.27,y+.13,z+.04],.13]];
 const arc=(P,q)=>[[P,q]]; // one length of yarn through these points
 const ST={
  sl:{hh:.4,s:vee(0,.42),back:1},
  sc:{hh:1,s:vee(0),back:1},
  hdc:{hh:1.5,s:[...top(.62),...post(-.8,.35),[[-.42,.05,.16],[.42,.12,.16],.15]],back:1},
  dc:{hh:2,s:[...top(.86),...post(-1.05,.6),...wrap(-.1)]},
  tr:{hh:3,s:[...top(1.36),...post(-1.55,1.1),...wrap(.25),...wrap(-.5)]},
  blo:{hh:1,s:[...vee(.06,.9),[[-.55,-.5,.3],[.55,-.5,.3],.14]],back:1},
  fp:{hh:2,s:[...top(.86),...post(-1.05,.6,.42,.25),...wrap(-.1,.72)],back:1},
  bobble:{hh:1,s:[-2,-1,0,1,2].flatMap(k=>arc([[k*.1,-.62,.05],[k*.23,-.25,.62-k*k*.1],[k*.23,.25,.62-k*k*.1],[k*.1,.62,.05]],.21)),back:1},
  puff:{hh:1.5,s:[...top(.62),...[-1.5,-.5,.5,1.5].flatMap(k=>arc([[k*.1,-.8,0],[k*.25,-.2,.42],[k*.08,.4,.08]],.25))],back:1},
  loop:{hh:1,s:[...vee(0),...arc([[-.25,.1,.2],[-.38,-.6,.62],[-.2,-1.25,.75],[.2,-1.25,.75],[.38,-.6,.62],[.25,.1,.2]],.13)],back:1},
  picot:{hh:.8,s:arc([[-.1,-.4,0],[-.36,.05,.05],[0,.38,.08],[.36,.05,.05],[.1,-.4,0]],.2)}};
 // a strand is [from, to, radius] (given a slight bow) or [points, radius]
 const line=e=>{if(Array.isArray(e[0][0]))return[e[0],e[1]];const[a,b,q]=e,at=(t,z)=>a.map((v,i)=>v+(b[i]-v)*t+(i==2?z:0));return[[at(-.06,-.13),at(.22,.0),at(.5,.035),at(.78,.0),at(1.06,-.13)],q]};
 const rod=(P,q,lo)=>{const C=new T.CatmullRomCurve3(P.map(p=>V(...p)),false,'centripetal'),L=C.getLength(),n=Math.max(lo?5:8,Math.round(L/q*(lo?1.6:2.6))),K=lo?7:10,pos=[],nor=[],uv=[],ix=[],full=L+2*q*.8;let u=null;
  for(let i=0;i<=n;i++){const t=i/n,c=C.getPointAt(t),d=C.getTangentAt(t);if(!u)u=Math.abs(d.z)>.9?V(1,0,0):V(0,0,1);u=u.clone().addScaledVector(d,-u.dot(d)).normalize();const w=d.clone().cross(u);
   // rounded ends
   const e=Math.min(t,1-t)*L/q,r=q*(e<1?Math.sqrt(1-(1-e)*(1-e)*.96):1),sl=e<1?(1-e)*(t<.5?-1:1):0;
   for(let j=0;j<=K;j++){const a=j/K*2*Math.PI,x=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w,Math.sin(a)),v=c.clone().addScaledVector(x,r),m=x.multiplyScalar(Math.sqrt(1-sl*sl*.9)).addScaledVector(d,sl).normalize();pos.push(v.x,v.y,v.z);nor.push(m.x,m.y,m.z);uv.push(j/K,t);if(i<n&&j<K){const p=i*(K+1)+j;ix.push(p,p+1,p+K+1,p+1,p+K+2,p+K+1)}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.L=L;return g};
 const geo=(t,lo)=>{const D=ST[t],P=[],N=[],U=[],I=[];let o=0;const push=(g,k)=>{const q=g.attributes,n=q.position.count;for(let i=0;i<n;i++){const y=q.position.getY(i);P.push(q.position.getX(i),y/D.hh,q.position.getZ(i));const v=V(q.normal.getX(i),q.normal.getY(i)*D.hh,q.normal.getZ(i)).normalize();N.push(v.x,v.y,v.z);U.push(...(k?[q.uv.getX(i),q.uv.getY(i)*k]:[-1,-1]),y/D.hh+.5)}const ix=[...g.index.array].map(v=>v+o);I.push(...ix);if(!k)I.push(...ix.slice().reverse());o+=n};
  D.s.forEach(e=>{const[P0,q]=line(e),g=rod(P0,q,lo);push(g,g.L/q/6.28)});
  if(D.back){const g=new T.PlaneGeometry(1.2,D.hh*1.2);g.translate(0,0,-.16);push(g,0)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv2',new T.Float32BufferAttribute(U,3));g.setIndex(I);return g};
 const GC={},G=(t,lo)=>GC[t+(lo?1:0)]=GC[t+(lo?1:0)]||geo(t,lo);
 // ---- the look: wool in a soft studio, close to what Blender's Eevee gives. No hard lights, no shine, no cast shadows on the yarn. ----
 // Big soft light from the upper left, cool fill from above, warm bounce from the floor. Shaded sides get richer in colour, not greyer.
 const INK=`varying vec3 vN,vF,vViewP;varying vec3 vS;varying float vSz;
  float hash(vec2 v){return fract(sin(dot(v,vec2(41.3,289.1)))*4375.5);}
  float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  vec3 studio(vec3 c,vec3 n,vec3 F,float soft){
   vec3 m=normalize(mix(n,F,soft));float up=.5+.5*m.y;
   vec3 L=mix(vec3(.63,.56,.66),vec3(.80,.82,.88),smoothstep(.05,1.,up));
   float k=smoothstep(-.55,1.,dot(m,normalize(vec3(-.48,.62,.62))));
   L+=vec3(.56,.52,.46)*k;
   vec3 r=pow(max(c,vec3(.0008)),vec3(1.+.26*(1.-k)))*L;
   float e=pow(1.-clamp(F.z,0.,1.),2.6);                         // the pale edge that light gives wool
   return r+(c*.55+.035)*vec3(.95,.97,1.08)*e*(.25+.6*up);}
  vec3 film(vec3 x){vec3 a=vec3(.62),h=max(x-a,0.);x=min(x,a)+(1.-a)*(1.-exp(-h/(1.-a)));float l=dot(x,vec3(.25,.6,.15));return clamp(mix(vec3(l),x,1.13-.18*smoothstep(.7,1.,l)),0.,1.);}`;
 const VERT=(y)=>`#include <begin_vertex>
  vec3 n0=normal;vS=${y?'uv2':'vec3(0)'};
  #ifdef USE_INSTANCING
  mat3 im=mat3(instanceMatrix);n0/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));n0=im*n0;vF=normalize(normalMatrix*im[2]);vSz=length(im[0]);
  #else
  vF=normalize(normalMatrix*normal);vSz=1.;
  #endif
  vN=normalize(normalMatrix*n0);`;
 const paintMat=(o,y,body)=>{const m=new T.MeshBasicMaterial(o);m.onBeforeCompile=s=>{s.vertexShader=(y?'attribute vec3 uv2;':'')+'varying vec3 vN,vF,vViewP;varying vec3 vS;varying float vSz;\n'+s.vertexShader.replace('#include <begin_vertex>',VERT(y)).replace('#include <project_vertex>','#include <project_vertex>\nvViewP=-mvPosition.xyz;');
  s.fragmentShader=INK+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+body)};m.extensions={derivatives:true};m.customProgramCacheKey=()=>(y?'y':'n')+body.length;return m};
 const wool=()=>paintMat({side:T.FrontSide},1,`vec3 c=diffuseColor.rgb,n=normalize(vN),F=normalize(vF);
  if(vS.x<0.)c=studio(c*(.70+.22*c),F,F,1.);else{
   float px=fwidth(vS.y),far=1.-smoothstep(.02,.085,px),w=vS.x*4.+vS.y*3.6,a=abs(sin(3.14159*w)),ply=pow(a,.55);
   // the plies as gentle relief, and loose fibres lying along them
   float fib=nz(vec2(w*6.,vS.y*7.-vS.x*5.))-.5+.7*(nz(vec2(w*15.,vS.y*10.-vS.x*8.))-.5),fine=1.-smoothstep(.008,.04,px);
   float hgt=ply*.040+fib*.005*fine;vec3 q=vViewP;vec3 dx=dFdx(q),dy=dFdy(q),r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);vec3 g=sign(det)*(dFdx(hgt)*r1+dFdy(hgt)*r2)*vSz;n=normalize(mix(n,normalize(abs(det)*n-g),.85*far));
   c*=1.+.08*fib*fine;c*=mix(vec3(1),mix(c*.35+.58,vec3(1),smoothstep(0.,.7,ply)),.62*far);
   c*=mix(vec3(1),c*.3+.62,1.-smoothstep(.0,.55,abs(n.z)));        // where one strand turns under the next
   c=studio(c,n,F,.55);}
  diffuseColor.rgb=film(c);`);
 // eyes, noses, embroidery and hooks. Dark beads get one wide, dim window reflection
 const plain=o=>paintMat(o,0,`vec3 c=diffuseColor.rgb,n=normalize(vN);if(n.z<0.)n=-n;float dk=1.-smoothstep(.01,.06,dot(c,vec3(.33)));c=studio(c,n,n,0.)+dk*vec3(.03,.03,.045)*smoothstep(.5,.95,dot(n,normalize(vec3(-.42,.58,.70))))+dk*vec3(.055,.042,.085)*smoothstep(.1,.95,-n.y);diffuseColor.rgb=film(c);`);
 const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(7);
 // st:[{p,t,u,n,w,h}] ends: stitch count after each round
 const part=(name,st,ends,cols,o)=>{const g=new T.Group(),M=new T.Matrix4(),by={};
  st.forEach((s,i)=>(by[s.k||'sc']=by[s.k||'sc']||[]).push(i));
  const ms=Object.keys(by).map(k=>{const m=new T.InstancedMesh(G(k,st.length>1500),o.mat,by[k].length);m.frustumCulled=false;by[k].forEach((i,j)=>{const s=st[i],d=o.fat*(s.d||(s.w0+s.h0)/2);const hand=s.t.clone().cross(s.u).dot(s.n)<0?-1:1;M.makeBasis(s.t.clone().multiplyScalar(s.w*1.08*hand),s.u.clone().multiplyScalar(s.h*1.08),s.n.clone().multiplyScalar(d));M.setPosition(s.p);m.setMatrixAt(j,M)});g.add(m);return[m,by[k]]});
  g.userData.base=g.children.length;
  const P={name,g,st,ends,ao:st.map(()=>1),jit:st.map(()=>.965+rnd()*.07)};
  P.paint=(pal,hot=-1,tint)=>{const c=new T.Color(),cs=[],dim=(v,a)=>v*(1-.16*a);let r=0;for(let i=0;i<st.length;i++){while(i>=ends[r])r++;c.set(hot==r?'#ff6a55':tint||pal[st[i].c!=null?st[i].c:typeof cols=='function'?cols(r):cols]).convertSRGBToLinear().multiplyScalar(P.jit[i]);const a=1-P.ao[i];c.setRGB(dim(c.r,a),dim(c.g,a),dim(c.b,a));cs.push(c.clone())}ms.forEach(([m,l])=>{l.forEach((i,j)=>m.setColorAt(j,cs[i]));m.instanceColor.needsUpdate=true})};
  P.upto=r=>{const n=r==null?st.length:r<0?0:ends[Math.min(r,ends.length-1)];ms.forEach(([m,l])=>{let c=l.findIndex(i=>i>=n);m.count=c<0?l.length:c})};
  P.count=n=>{ms.forEach(([m,l])=>{let c=l.findIndex(i=>i>=n);m.count=c<0?l.length:c})};
  P.free=()=>{ms.forEach(([m])=>m.dispose&&m.dispose())};
  P.box=new T.Box3().setFromPoints(st.map(s=>s.p)).expandByScalar(5);return P};
 // surface of revolution from stitch counts; at(s)->{c,T,U}; s in mm from round 1
 const rev=(NN,w,h0,at,o={})=>{const N=NN.map(v=>v[0]||v),K=NN.map(v=>v[1]||'sc');let r=[0,...N.map(n=>n*w/(2*Math.PI))];const sm=r.slice();if(o.smooth)for(let i=2;i<r.length-1;i++)sm[i]=(r[i-1]+2*r[i]+r[i+1])/4;r=sm;
  const st=[],ends=[];let s=0,tot=0;N.forEach((n,k)=>{const h=h0*ST[K[k]].hh,dr=r[k+1]-r[k],flat=o.flat?0:Math.max(Math.abs(dr)>h*.7?h*(o.dome||.45):0,Math.sqrt(Math.max(0,h*h-dr*dr))),rm=(r[k]+r[k+1])/2,F=at(s+flat/2),W=F.T.clone().cross(F.U);
   for(let j=0;j<n;j++){const a=(j+(k%2)*.5)/n*2*Math.PI,ca=Math.cos(a),sa=Math.sin(a),e=F.U.clone().multiplyScalar(ca*(o.su||1)).addScaledVector(W,sa),t=F.U.clone().multiplyScalar(-sa*(o.su||1)).addScaledVector(W,ca),L=Math.hypot(dr,flat)||1;
    const p=F.c.clone().addScaledVector(e,rm);if(o.bowl)p.addScaledVector(F.T,o.bowl*rm*rm/2500);const tl=t.length();t.normalize();const u=e.clone().multiplyScalar(dr/L).addScaledVector(F.T,flat/L).normalize();const nn=t.clone().cross(u).normalize();
    st.push({p,t,u,n:nn,w:Math.max(2*Math.PI*rm/n*tl,w*.55),h:Math.max(L,h*.8),w0:w,h0,k:o.type&&o.type(k,j,n)||K[k]});{const z=st[st.length-1];if(z.k=='bobble')z.d=w*1.55;if(z.k=='bobble'&&o.bc!=null)z.c=o.bc}}
   s+=flat;tot+=n;ends.push(tot)});return{st,ends,len:s}};
 // ruffle: base is a closed loop of {p,o,z}; the wave height is solved so each round is exactly as long as its stitches
 const loopLen=b=>b.reduce((a,q,i)=>a+q.p.distanceTo(b[(i+1)%b.length].p),0);
 const ruffle=(b,NN,w,h0,waves,o={})=>{const st=[],ends=[],Q=b.length;let s=o.gap||0;const ph=b.map((_,i)=>{const f=i/Q;return Math.sin(6.28318*(waves*f+.12*Math.sin(6.28318*3*f)))});
  NN.forEach(([n,k])=>{const h=h0*ST[k].hh,m=s+h/2,L=n*w,cv=A=>b.map((q,i)=>q.p.clone().addScaledVector(q.o,m).addScaledVector(q.z,A*ph[i])),len=c=>c.reduce((a,q,i)=>a+q.distanceTo(c[(i+1)%Q]),0);let lo=0,hi=h0*9;for(let i=0;i<22;i++){const A=(lo+hi)/2;len(cv(A))<L?lo=A:hi=A}
   const A=lo,c=cv(A),tot=len(c);let i=0,acc=0;for(let j=0;j<n;j++){const q=(j+.5)/n*tot;let d=c[i].distanceTo(c[(i+1)%Q]);while(acc+d<q){acc+=d;i++;d=c[i].distanceTo(c[(i+1)%Q])}
     const p=c[i].clone().lerp(c[(i+1)%Q],(q-acc)/d),t=c[(i+1)%Q].clone().sub(c[i]).normalize(),u=b[i].o.clone().addScaledVector(b[i].z,A*ph[i]/Math.max(m,1)*.8).normalize(),nn=t.clone().cross(u).normalize();st.push({p,t,u:nn.clone().cross(t),n:nn,w:tot/n,h,w0:w,h0,k})}
   s+=h*.93;ends.push(st.length)});return{st,ends}};
 // shells: fans of tall stitches worked into one stitch
 const shells=(b,count,w,h0,o={})=>{const st=[],Q=b.length,per=o.per||5,k=o.k||'dc',h=h0*ST[k].hh,sp=o.spread||1.08;for(let c=0;c<count;c++){const i=Math.floor((c+.5)/count*Q)%Q,q=b[i],t0=b[(i+2)%Q].p.clone().sub(b[(i-2+Q)%Q].p).normalize();for(let j=0;j<per;j++){const a=(j/(per-1)-.5)*2*sp,u=q.o.clone().multiplyScalar(Math.cos(a)).addScaledVector(t0,Math.sin(a)),p=q.p.clone().addScaledVector(t0,Math.sin(a)*w*.9).addScaledVector(u,h*.5),nn=q.z.clone().normalize();st.push({p,t:u.clone().cross(nn),u,n:nn,w:w*1.25,h:h*1.04,w0:w,h0,k})}}return{st,ends:[st.length]}};
 const ringBase=(c,r,ax,out,Q=240,sg=1)=>{const U=(Math.abs(ax.y)>.9?V(1,0,0):V(0,1,0)).cross(ax).normalize(),W=ax.clone().cross(U);return Array.from({length:Q},(_,i)=>{const a=i/Q*2*Math.PI*sg,e=U.clone().multiplyScalar(Math.cos(a)).addScaledVector(W,Math.sin(a));return{p:c.clone().addScaledVector(e,r),o:e.clone().addScaledVector(ax,out).normalize(),z:ax.clone().addScaledVector(e,-out).normalize()}})};
 // loft: rows of stitches laid on slices of a sculpted surface. rings: arrays of [x,y,z] sharing one start and direction
 const loft=(rings,NN,w,h0,normal,o={})=>{const vv=a=>V(a[0],a[1],a[2]),st=[],ends=[],fit=[],mid=R=>[0,1,2].map(k=>R.reduce((a,p)=>a+p[k],0)/R.length);
  NN.forEach((q,k)=>{const n=q[0]||q,ty=q[1]||'sc',R=rings[k],M=R.length,A=rings[k-1]||(o.open?null:Array(M).fill(mid(R))),B=rings[k+1]||(o.openEnd?null:Array(M).fill(mid(R))),L=R.map((p,i)=>vv(p).distanceTo(vv(R[(i+1)%M]))),tot=L.reduce((a,b)=>a+b);fit.push(n*w/tot);let i=0,acc=0;const ph=o.phase?o.phase(k):(k%2)*.5;
   for(let j=0;j<n;j++){const d=(j+ph)/n*tot;while(acc+L[i]<d&&i<M-1){acc+=L[i];i++}const f=Math.min(1,(d-acc)/L[i]),i2=(i+1)%M,at=Q=>vv(Q[i]).lerp(vv(Q[i2]),f),p=at(R),a=A?at(A):p.clone(),b=B?at(B):p.clone(),N=vv(normal([p.x,p.y,p.z])),u=b.clone().sub(a);let h=u.length()*(A&&B&&rings[k-1]&&rings[k+1]?.5:.75);if(A===null||B===null)h=u.length();u.addScaledVector(N,-u.dot(N)).normalize();
    const z={p,t:u.clone().cross(N).normalize(),u,n:N,w:tot/n,h:Math.max(h0*.7,Math.min(h0*1.7,h)),w0:w,h0,k:o.type&&o.type(k,j,n)||ty};if(z.k=='bobble'){z.d=w*1.35;z.w=w*1.1;z.h=h0*.95;if(o.bc!=null)z.c=o.bc}st.push(z)}ends.push(st.length)});return{st,ends,fit}};
 const occlude=(ps,d)=>{const H={},k=v=>Math.floor(v/d);ps.forEach((P,a)=>P.st.forEach(s=>{const q=[k(s.p.x),k(s.p.y),k(s.p.z)].join();(H[q]=H[q]||[]).push([a,s.p])}));
  ps.forEach((P,a)=>P.st.forEach((s,i)=>{let c=0;for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)(H[[k(s.p.x)+x,k(s.p.y)+y,k(s.p.z)+z].join()]||[]).forEach(([b,q])=>{if(b!=a){const v=q.distanceTo(s.p);if(v<d)c+=1-v/d}});P.ao[i]=Math.max(.5,1-c*.09)}))};
 const ball=(p,r,c)=>{const m=new T.Mesh(new T.SphereGeometry(r,20,14),plain({color:new T.Color(c).convertSRGBToLinear()}));m.position.copy(p);return m};
 const strand=(pts,r)=>{const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,r,7),plain({}));return m};
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,10,6000),root=new T.Group();scene.add(root);
 // ---- after the picture: soft occlusion where parts and strands meet, a soft contact shadow on the floor, and edges that melt a little ----
 const gl2=R3.capabilities.isWebGL2,near={minFilter:T.NearestFilter,magFilter:T.NearestFilter},lin={minFilter:T.LinearFilter,magFilter:T.LinearFilter},mkRT=(o,ms)=>{const t=new (ms&&gl2?T.WebGLMultisampleRenderTarget:T.WebGLRenderTarget)(4,4,o);t.texture.generateMipmaps=false;return t};
 const RT=mkRT(lin,1),RD=mkRT(near),RA=mkRT(lin),RB=mkRT(lin),FA=mkRT(near),FB=mkRT(lin),FC=mkRT(lin);RT.texture.encoding=T.sRGBEncoding;RA.depthBuffer=RB.depthBuffer=FB.depthBuffer=FC.depthBuffer=false;FA.setSize(256,256);FB.setSize(128,128);FC.setSize(128,128);
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,blending:T.NoBlending});depth.side=T.DoubleSide;
 const pass=(u,f)=>new T.ShaderMaterial({uniforms:u,extensions:{derivatives:true},depthTest:false,depthWrite:false,blending:T.NoBlending,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;\n#include <packing>\n'+f});
 const NF={value:new T.Vector2()},PJ={value:new T.Vector2()};
 const aoM=pass({d:{value:RD.texture},nf:NF,pj:PJ,r:{value:new T.Vector2()},px:{value:new T.Vector2()}},`uniform sampler2D d;uniform vec2 nf,pj,r,px;
  float raw(vec2 u){return unpackRGBAToDepth(texture2D(d,u));}
  vec3 at(vec2 u,float z){float q=-perspectiveDepthToViewZ(z,nf.x,nf.y);return vec3((u*2.-1.)*pj*q,-q);}
  void main(){float z=raw(v);if(z>=.9999||z<=0.){gl_FragColor=vec4(1);return;}vec3 p=at(v,z);
   vec3 a=at(v+vec2(px.x,0),raw(v+vec2(px.x,0)))-p,b=p-at(v-vec2(px.x,0),raw(v-vec2(px.x,0))),c=at(v+vec2(0,px.y),raw(v+vec2(0,px.y)))-p,e=p-at(v-vec2(0,px.y),raw(v-vec2(0,px.y)));
   vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
   float s0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;vec2 o=vec2(0);
   for(int k=0;k<2;k++){float R=k==0?r.x:r.y;vec2 S=R/(-p.z)/pj*.5;for(int i=0;i<12;i++){float t=(float(i)+.5)/12.,g=s0+float(i)*2.39996;vec2 u=v+S*sqrt(t)*vec2(cos(g),sin(g));float zz=raw(u);if(zz>=.9999||zz<=0.)continue;vec3 q=at(u,zz)-p;float l=length(q);float h=max(0.,dot(q,n)/(l+.001)-.12)*(1.-smoothstep(R*.6,R*1.7,l));if(k==0)o.x+=h;else o.y+=h;}}
   o/=12.;gl_FragColor=vec4(clamp(1.-1.0*o.x,0.,1.),clamp(1.-1.6*o.y,0.,1.),0.,1.);}`);
 const aoB=pass({t:{value:RA.texture},d:{value:RD.texture},nf:NF,px:{value:new T.Vector2()},w:{value:6}},`uniform sampler2D t,d;uniform vec2 nf,px;uniform float w;float Z(vec2 u){return -perspectiveDepthToViewZ(unpackRGBAToDepth(texture2D(d,u)),nf.x,nf.y);}
  void main(){float z=Z(v),W=0.;vec2 s=vec2(0);for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){vec2 u=v+vec2(x,y)*px;float k=exp(-abs(Z(u)-z)/w);s+=texture2D(t,u).rg*k;W+=k;}gl_FragColor=vec4(s/max(W,.001),0.,1.);}`);
 const melt=pass({t:{value:RT.texture},ao:{value:RB.texture},r:{value:new T.Vector2()}},`uniform sampler2D t,ao;uniform vec2 r;
  void main(){vec4 s=texture2D(t,v),b=s;float W=1.;for(int i=1;i<14;i++){float k=float(i),q=sqrt(k/13.),a=k*2.39996,w=exp(-1.4*q*q);b+=texture2D(t,v+r*q*vec2(cos(a),sin(a)))*w;W+=w;}b/=W;
   s=mix(s,b,.16+.42*smoothstep(.03,.30,length(s-b)));if(s.a>.004){vec3 c=pow(s.rgb/s.a,vec3(2.2));vec2 o=texture2D(ao,v).rg;
    // occlusion with bounced colour: pale and bright wool glows in the creases instead of going grey
    vec3 k=pow(vec3(o.x),1.05-.55*c)*pow(vec3(o.y),1.25-.62*c);c*=k;s.rgb=pow(c,vec3(1./2.2))*s.a;}gl_FragColor=s;}`);
 // floor: how close the toy is above each spot, seen from below, then blurred
 const flM=pass({d:{value:FA.texture},s:{value:.05}},`uniform sampler2D d;uniform float s;void main(){float o=0.;for(int i=0;i<40;i++){float k=(float(i)+.5)/40.,a=float(i)*2.39996,q=sqrt(k);float z=unpackRGBAToDepth(texture2D(d,v+s*q*vec2(cos(a),sin(a))));o+=z<.999&&z>0.?pow(1.-z,2.2):0.;}gl_FragColor=vec4(o/40.);}`),
  flB=pass({d:{value:FB.texture},s:{value:.05}},`uniform sampler2D d;uniform float s;void main(){float o=0.,W=0.;for(int i=0;i<32;i++){float k=(float(i)+.5)/32.,a=float(i)*2.39996,q=sqrt(k),w=exp(-1.8*k);o+=texture2D(d,v+s*q*vec2(cos(a),sin(a))).r*w;W+=w;}gl_FragColor=vec4(o/W);}`);
 const under=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const floor=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms:{d:{value:FC.texture},k:{value:1}},transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform sampler2D d;uniform float k;void main(){vec2 f=vec2(1.-v.x,1.-v.y);vec2 e=smoothstep(vec2(0),vec2(.12),v)*smoothstep(vec2(0),vec2(.12),1.-v);gl_FragColor=vec4(.105,.06,.23,k*e.x*e.y*(1.-exp(-1.9*texture2D(d,f).r)));}`}));floor.renderOrder=-1;floor.frustumCulled=false;
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),melt),put=(m,t)=>{quad.material=m;R3.setRenderTarget(t);R3.render(flat,cam)},flat=new T.Scene();quad.frustumCulled=false;flat.add(quad);
 let moving=null; // the canvas being dragged: drawn at half size until it settles
 const shot=(grp,cv,o)=>{const D=Math.min(2,window.devicePixelRatio||1),w=Math.round(cv.clientWidth*D)||o.w||600,h=Math.round(w*(o.ratio||1));if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}
  const sz=R3.getSize(new T.Vector2());const q=moving==cv?.5:Math.min(D>1.4?1.15:1.6,2200/Math.max(w,h)),W2=Math.round(w*q),H2=Math.round(h*q);const A2=Math.max(4,W2>>1),B2=Math.max(4,H2>>1);if(sz.x!=W2||sz.y!=H2){R3.setSize(W2,H2,false);RT.setSize(W2,H2);for(const t of[RD,RA,RB])t.setSize(A2,B2)}while(root.children.length)root.remove(root.children[0]);root.add(grp);
  const b=o.box,c=b.getCenter(V(0,0,0)),r=o.r||b.getSize(V(0,0,0)).length()/2;grp.position.copy(c).negate();root.rotation.set(o.pitch||0,o.yaw||0,0,'XYZ');
  const f=Math.tan(12*Math.PI/180)*Math.min(1,w/h);cam.aspect=w/h;cam.position.set(o.px||0,o.py||0,r/f/(o.zoom||1)*(o.fit||.92)+r*.3);const ty=Math.tan(12*Math.PI/180),dist=cam.position.z;cam.near=Math.max(5,dist-r*1.9);cam.far=dist+r*2.2;cam.updateProjectionMatrix();
  // floor shadow: only when seen from level or above. It's drawn in the toy's own space, so turning doesn't change it
  const S=b.getSize(V(0,0,0)),side=Math.max(S.x,S.z)*1.7+12,see=o.floor!==0&&(o.pitch||0)>=0,hgt=Math.max(16,S.y*.34);floor.visible=false;
  if(see){if(!(moving==cv&&floor.userData.g===grp)){floor.userData.g=grp;under.left=under.bottom=-side/2;under.right=under.top=side/2;under.near=0;under.far=hgt;under.position.set(c.x,b.min.y-.5,c.z);under.up.set(0,0,1);under.lookAt(c.x,b.min.y+10,c.z);under.updateProjectionMatrix();under.updateMatrixWorld();
    const par=new T.Scene(),was=grp.position.clone();grp.position.set(0,0,0);par.add(grp);par.overrideMaterial=depth;R3.setRenderTarget(FA);R3.setClearColor(0xffffff,1);R3.clear();R3.render(par,under);R3.setClearColor(0,0);grp.position.copy(was);root.add(grp);
    flM.uniforms.s.value=.022;put(flM,FB);flB.uniforms.d.value=FB.texture;flB.uniforms.s.value=.045;put(flB,FC);flB.uniforms.d.value=FC.texture;flB.uniforms.s.value=.075;put(flB,FB);floor.material.uniforms.d.value=FB.texture}
   floor.scale.set(side,side,1);floor.rotation.set(-Math.PI/2,0,0);floor.position.set(0,b.min.y-c.y-.4,0);floor.material.uniforms.k.value=.62}
  R3.setRenderTarget(RD);R3.setClearColor(0xffffff,1);R3.clear();scene.overrideMaterial=depth;R3.render(scene,cam);scene.overrideMaterial=null;R3.setClearColor(0,0);
  if(see){root.add(floor);floor.visible=true}R3.setRenderTarget(RT);R3.clear();R3.render(scene,cam);root.remove(floor);
  NF.value.set(cam.near,cam.far);PJ.value.set(ty*w/h,ty);aoM.uniforms.r.value.set(o.st||5,Math.max(14,r*.26));aoM.uniforms.px.value.set(1/A2,1/B2);aoB.uniforms.px.value.set(1/A2,1/B2);put(aoM,RA);put(aoB,RB);
  const mm=H2/(2*ty*dist),R=Math.min(7,Math.max(.9,mm*(o.soft||.42)));melt.uniforms.r.value.set(R/W2,R/H2);put(melt,null);
  const x=cv.getContext('2d');x.clearRect(0,0,w,h);x.imageSmoothingQuality='high';x.drawImage(R3.domElement,0,0,w,h)};
 // drag to turn; vertical swipes still scroll the page on touch
 const spin=(cv,st,draw)=>{let d=null,q=0;let end=0;const go=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;moving=cv;draw();moving=null});clearTimeout(end);end=setTimeout(draw,160)};cv.style.touchAction='pan-y';cv.style.cursor='grab';cv.tabIndex=0;
  cv.addEventListener('pointerdown',e=>{d=[e.clientX,e.clientY];try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{if(!d)return;st.yaw+=(e.clientX-d[0])*.011;if(e.pointerType=='mouse')st.pitch=Math.max(-1.3,Math.min(1.3,st.pitch+(e.clientY-d[1])*.008));d=[e.clientX,e.clientY];go()});
  for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>d=null);
  cv.addEventListener('keydown',e=>{const k={ArrowLeft:[-.25,0],ArrowRight:[.25,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]}[e.key];if(k){st.yaw+=k[0];st.pitch=Math.max(-1.3,Math.min(1.3,st.pitch+k[1]));e.preventDefault();go()}});return go};
 return{V,ST,part,rev,loft,ruffle,shells,ringBase,loopLen,occlude,ball,strand,shot,spin,wool,plain,T}})();
