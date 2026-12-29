// yarn3d: every crochet stitch is one instanced pair of yarn lobes
const Yarn=window.THREE&&(()=>{const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z);let R3;
 try{R3=new T.WebGLRenderer({antialias:true,alpha:true});}catch(e){return null}
 R3.outputEncoding=T.sRGBEncoding;R3.setClearColor(0,0);
 // ---- stitch library. hh = height in single crochet rows; strands are [from, to, radius] in stitch widths ----
 const vee=(y,k=1)=>[[[.02,y-.55*k,.05],[.44,y+.5*k,.05],.31],[[-.02,y-.55*k,0],[-.44,y+.5*k,0],.31]];
 const top=y=>[[[.03,y-.42,.1],[.46,y+.12,.06],.28],[[-.03,y-.42,.06],[-.46,y+.12,.02],.28]];
 const post=(a,b,z=0,q=.27)=>[[[-.15,a,z],[.12,b,z+.05],q],[[.15,a,z],[-.12,b,z],q]];
 const wrap=(y,z=.2)=>[[[-.27,y-.13,z],[.27,y+.13,z+.04],.13]];
 const arc=(P,q)=>P.slice(1).map((v,i)=>[P[i],v,q]);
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
 const geo=t=>{const D=ST[t],P=[],N=[],U=[],C=[],I=[];let o=0;const push=(g,k)=>{const q=g.attributes,n=q.position.count;for(let i=0;i<n;i++){const y=q.position.getY(i);P.push(q.position.getX(i),y/D.hh,q.position.getZ(i));const v=V(q.normal.getX(i),q.normal.getY(i)*D.hh,q.normal.getZ(i)).normalize();N.push(v.x,v.y,v.z);U.push(...(k?[q.uv.getX(i),q.uv.getY(i)*k]:[-1,-1]));const c=k?Math.min(1,.66+.36*(y/D.hh+.5)):.52;C.push(c,c*(k?1:.94),c)}I.push(...[...g.index.array].map(v=>v+o));o+=n};
  D.s.forEach(([a,b,q])=>{const A=V(...a),B=V(...b),d=B.clone().sub(A),L=d.length(),g=new T.SphereGeometry(1,8,7);g.scale(q,L/2+q*.55,q);g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize())));A.add(B).multiplyScalar(.5);g.translate(A.x,A.y,A.z);push(g,L/1.1)});
  if(D.back){const g=new T.PlaneGeometry(1.2,D.hh*1.2);g.translate(0,0,-.16);push(g,0)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv2',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g};
 const GC={},G=t=>GC[t]=GC[t]||geo(t);
 const wool=(ply,rim)=>{const m=new T.MeshStandardMaterial({roughness:1,vertexColors:true,side:T.DoubleSide});
  m.onBeforeCompile=s=>{s.vertexShader='attribute vec2 uv2;varying vec2 vS;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS=uv2;');
   s.fragmentShader='varying vec2 vS;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(vS.x>=0.){float p=sin(6.2832*(vS.x*2.+vS.y*2.6));diffuseColor.rgb*=1.-${ply.toFixed(2)}*smoothstep(.1,1.,p);}`)
    .replace('#include <dithering_fragment>',`float rm=1.-abs(dot(normalize(normal),normalize(vViewPosition)));gl_FragColor.rgb+=mix(gl_FragColor.rgb,vec3(.8),.12)*${rim.toFixed(2)}*pow(rm,2.);`)};return m};
 const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(7);
 // st:[{p,t,u,n,w,h}] ends: stitch count after each round
 const part=(name,st,ends,cols,o)=>{o={...o,len:o.len*.5,fuzz:o.fuzz*.55};const g=new T.Group(),M=new T.Matrix4(),K=o.hairs,hp=new Float32Array(st.length*K*6),hc=new Float32Array(st.length*K*6),by={};
  st.forEach((s,i)=>(by[s.k||'sc']=by[s.k||'sc']||[]).push(i));
  const ms=Object.keys(by).map(k=>{const m=new T.InstancedMesh(G(k),o.mat,by[k].length);m.frustumCulled=false;by[k].forEach((i,j)=>{const s=st[i],d=o.fat*(s.d||(s.w0+s.h0)/2);M.makeBasis(s.t.clone().multiplyScalar(s.w*1.08),s.u.clone().multiplyScalar(s.h*1.08),s.n.clone().multiplyScalar(d));M.setPosition(s.p);m.setMatrixAt(j,M)});g.add(m);return[m,by[k]]});
  st.forEach((s,i)=>{const d=s.w0*.2;for(let k=0;k<K;k++){const a=(rnd()-.5)*s.w*.8,b=(rnd()-.5)*s.h,v=s.p.clone().addScaledVector(s.t,a).addScaledVector(s.u,b).addScaledVector(s.n,d),e=v.clone().addScaledVector(s.n,o.len*(.5+rnd())).addScaledVector(s.t,(rnd()-.5)*o.len*1.6).addScaledVector(s.u,(rnd()-.5)*o.len*1.6);hp.set([v.x,v.y,v.z,e.x,e.y,e.z],(i*K+k)*6)}});
  const hg=new T.BufferGeometry();hg.setAttribute('position',new T.BufferAttribute(hp,3));hg.setAttribute('color',new T.BufferAttribute(hc,3));
  const h=new T.LineSegments(hg,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:o.fuzz}));h.frustumCulled=false;g.add(h);g.userData.base=g.children.length;
  const P={name,g,st,ends,ao:st.map(()=>1),jit:st.map(()=>.94+rnd()*.12)};
  P.paint=(pal,hot=-1,tint)=>{const c=new T.Color(),cs=[];let r=0;for(let i=0;i<st.length;i++){while(i>=ends[r])r++;c.set(hot==r?'#ff6a55':tint||pal[st[i].c!=null?st[i].c:typeof cols=='function'?cols(r):cols]).convertSRGBToLinear().multiplyScalar(P.jit[i]*P.ao[i]);cs.push(c.clone());const a=[c.r*1.25,c.g*1.25,c.b*1.25];for(let k=0;k<K;k++){hc.set(a,(i*K+k)*6);hc.set(a,(i*K+k)*6+3)}}ms.forEach(([m,l])=>{l.forEach((i,j)=>m.setColorAt(j,cs[i]));m.instanceColor.needsUpdate=true});hg.attributes.color.needsUpdate=true};
  P.upto=r=>{const n=r==null?st.length:r<0?0:ends[Math.min(r,ends.length-1)];ms.forEach(([m,l])=>{let c=l.findIndex(i=>i>=n);m.count=c<0?l.length:c});hg.setDrawRange(0,n*K*2)};
  P.count=n=>{ms.forEach(([m,l])=>{let c=l.findIndex(i=>i>=n);m.count=c<0?l.length:c});hg.setDrawRange(0,n*K*2)};
  P.free=()=>{hg.dispose();h.material.dispose();ms.forEach(([m])=>m.dispose&&m.dispose())};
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
 const ball=(p,r,c,ro=.18)=>{const m=new T.Mesh(new T.SphereGeometry(r,20,14),new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:ro}));m.position.copy(p);return m};
 const strand=(pts,r)=>{const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,r,7),new T.MeshStandardMaterial({roughness:1}));return m};
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,10,6000),root=new T.Group();scene.add(root,new T.HemisphereLight(0xffffff,0xd0b4bc,.86));
 const k1=new T.DirectionalLight(0xfff4e6,.62);k1.position.set(-.55,.9,.9);const k2=new T.DirectionalLight(0xdfe6ff,.28);k2.position.set(.9,.1,.5);scene.add(k1,k2);
 const shot=(grp,cv,o)=>{const D=Math.min(2,window.devicePixelRatio||1),w=Math.round(cv.clientWidth*D)||o.w||600,h=Math.round(w*(o.ratio||1));if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}
  const sz=R3.getSize(new T.Vector2());const q=Math.min(2,2600/Math.max(w,h)),W2=Math.round(w*Math.max(1,q)),H2=Math.round(h*Math.max(1,q));if(sz.x!=W2||sz.y!=H2)R3.setSize(W2,H2,false);while(root.children.length)root.remove(root.children[0]);root.add(grp);
  const b=o.box,c=b.getCenter(V(0,0,0)),r=o.r||b.getSize(V(0,0,0)).length()/2;grp.position.copy(c).negate();root.rotation.set(o.pitch||0,o.yaw||0,0,'XYZ');
  const f=Math.tan(12*Math.PI/180)*Math.min(1,w/h);cam.aspect=w/h;cam.position.set(o.px||0,o.py||0,r/f/(o.zoom||1)*(o.fit||.92)+r*.3);cam.updateProjectionMatrix();R3.render(scene,cam);
  const x=cv.getContext('2d');x.clearRect(0,0,w,h);x.imageSmoothingQuality='high';x.drawImage(R3.domElement,0,0,w,h)};
 // drag to turn; vertical swipes still scroll the page on touch
 const spin=(cv,st,draw)=>{let d=null,q=0;const go=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;draw()})};cv.style.touchAction='pan-y';cv.style.cursor='grab';cv.tabIndex=0;
  cv.addEventListener('pointerdown',e=>{d=[e.clientX,e.clientY];try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{if(!d)return;st.yaw+=(e.clientX-d[0])*.011;if(e.pointerType=='mouse')st.pitch=Math.max(-1.3,Math.min(1.3,st.pitch+(e.clientY-d[1])*.008));d=[e.clientX,e.clientY];go()});
  for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>d=null);
  cv.addEventListener('keydown',e=>{const k={ArrowLeft:[-.25,0],ArrowRight:[.25,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]}[e.key];if(k){st.yaw+=k[0];st.pitch=Math.max(-1.3,Math.min(1.3,st.pitch+k[1]));e.preventDefault();go()}});return go};
 return{V,ST,part,rev,loft,ruffle,shells,ringBase,loopLen,occlude,ball,strand,shot,spin,wool,T}})();
