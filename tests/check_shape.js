// checks 3D files end to end: node tests/check_shape.js
// Builds small meshes, saves some of them as real files, turns them into patterns, and measures the crochet version against the original.
const fs=require('fs'),path=require('path'),src=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
const A=new Function('module',['pattern.js','graph.js','fabric.js','former.js','writer.js','solid.js','mesh.js','unravel.js','convert.js'].map(src).join('\n')+';return{Graph,Mesh,Unravel,Convert}')();
console.warn=()=>{};
let bad=0;const say=(ok,name,got)=>{if(!ok)bad++;console.log((ok?'ok    ':'FAIL  ')+name+': '+got)};
const ball=(c,r,N=28,M=18)=>{const P=(i,j)=>[Math.sin(j/M*Math.PI)*Math.cos(i/N*2*Math.PI),Math.sin(j/M*Math.PI)*Math.sin(i/N*2*Math.PI),Math.cos(j/M*Math.PI)].map((v,k)=>c[k]+v*r[k]),t=[];for(let i=0;i<N;i++)for(let j=0;j<M;j++)t.push(...P(i,j),...P(i,j+1),...P(i+1,j),...P(i+1,j),...P(i,j+1),...P(i+1,j+1));return t};
const box=(x,y,z)=>{const v=i=>[i&1?x:0,i&2?y:0,i&4?z:0];return[[0,2,3],[0,3,1],[4,5,7],[4,7,6],[0,1,5],[0,5,4],[2,6,7],[2,7,3],[0,4,6],[0,6,2],[1,3,7],[1,7,5]].flatMap(f=>f.flatMap(v))};
const stl=t=>{const n=t.length/9,b=new ArrayBuffer(84+n*50),d=new DataView(b);d.setUint32(80,n,true);for(let i=0;i<n;i++)for(let k=0;k<9;k++)d.setFloat32(84+i*50+12+k*4,t[i*9+k],true);return b};
const obj=(name,t)=>{let s='o '+name+'\n';for(let i=0;i<t.length;i+=3)s+=`v ${t[i]} ${t[i+1]} ${t[i+2]}\n`;for(let i=0;i<t.length/9;i++)s+=`f ${i*3+1} ${i*3+2} ${i*3+3}\n`;return new TextEncoder().encode(s).buffer};
const go=(name,m,o,test)=>{const r=A.Convert.work(m.objs,{up:m.up=='z'?'z':'y',cm:20,sw:6.2,fine:.5,title:name,...o}),D=A.Graph.fromText(r.text||'').read,l=r.list||[],s=r.score||{mid:99,cover:0};
 say(!!r.text&&D.flags==0&&l.reduce((a,p)=>a+p.n,0)==D.pieces.reduce((a,p)=>a+p.count,0)&&test(l,s,r),name,l.map(p=>p.t+(p.n>1?' x'+p.n:'')).join(', ')+`; usual gap ${s.mid.toFixed(1)} mm, ${Math.round(s.cover*100)}% covered, ${D.flags} lines to check`)};
(async()=>{
 const duck=A.Convert.sample();go('Duckling',duck,{},(l,s,r)=>s.mid<4&&s.cover>.88&&['Body','Head','Beak'].every(t=>l.some(p=>p.t==t))&&['Wing','Foot'].every(t=>l.some(p=>p.t==t&&p.n==2))&&/safety eyes/.test(r.text)&&/Beak in orange/.test(r.text));
 // one merged STL, z up, the way Blender saves it
 const bear=[[[0,0,3],[2.2,2,2.6]],[[0,-.3,6.6],[2,1.9,1.8]],[[1.5,-.2,8.2],[.75,.4,.75]],[[-1.5,-.2,8.2],[.75,.4,.75]],[[0,-2.1,6.2],[.9,.6,.7]],[[2.5,-.4,4],[1.5,.7,.7]],[[-2.5,-.4,4],[1.5,.7,.7]],[[1.3,-1.6,.9],[.85,1.8,.9]],[[-1.3,-1.6,.9],[.85,1.8,.9]]].flatMap(([c,r])=>ball(c,r));
 go('Bear, STL',await A.Mesh.read('bear.stl',stl(bear)),{up:'z'},(l,s)=>s.mid<4&&s.cover>.88&&['Head','Body'].every(t=>l.some(p=>p.t==t))&&['Arms','Legs','Ears'].every(t=>l.some(p=>p.t==t&&p.n==2)));
 go('Bear, twice the size',await A.Mesh.read('bear.stl',stl(bear)),{up:'z',cm:35},(l,s)=>s.mid<5&&s.cover>.85);
 go('Bear, tiny',await A.Mesh.read('bear.stl',stl(bear)),{up:'z',cm:8},l=>l.length>=1);
 go('Box, OBJ',await A.Mesh.read('box.obj',obj('Crate',box(4,3,2))),{},(l,s,r)=>l.length==3&&l.every(p=>p.rows&&p.n==2)&&s.mid<4&&/foam/.test(r.text));
 go('Cube',{objs:[{name:'',tri:Float32Array.from(box(1,1,1))}]},{cm:10},l=>l.length==1&&l[0].n==6);
 go('Flat plate',{objs:[{name:'',tri:Float32Array.from(box(4,.05,3))}]},{},l=>l.length==1&&l[0].n==1&&l[0].rows);
 // a body with an arm that turns a corner. It should come out as one bent piece with short rows
 const tube=(at,r,n=40,m=18)=>{const t=[],P=(i,j)=>{const a=j/m*2*Math.PI,[c,d]=at(i/n),k=r*Math.sqrt(Math.max(0,1-Math.max(0,Math.abs(i/n-.5)*2-.8)**2/.04)),u=[-d[1],d[0],0];return[c[0]+u[0]*Math.cos(a)*k,c[1]+u[1]*Math.cos(a)*k,Math.sin(a)*k]};for(let i=0;i<n;i++)for(let j=0;j<m;j++)t.push(...P(i,j),...P(i+1,j),...P(i,j+1),...P(i+1,j),...P(i+1,j+1),...P(i,j+1));return t},Q=Math.PI/2,L=[4,2*Q,4],len=L[0]+L[1]+L[2];
 const bent=tube(f=>{let s=f*len;if(s<4)return[[1.5+s,3,0],[1,0]];if(s<4+L[1]){const a=(s-4)/2;return[[5.5+2*Math.sin(a),5-2*Math.cos(a),0],[Math.cos(a),Math.sin(a)]]}return[[7.5,5+s-4-L[1],0],[0,1]]},1.05);
 go('Bent arm',{objs:[{name:'',tri:Float32Array.from([...ball([0,3,0],[3,3.6,3]),...bent])}]},{turn:0,cm:26},(l,s,r)=>l.length==2&&s.mid<5&&/sts unworked/.test(r.text));
 say(1,'Files that aren’t shapes','');for(const[n,b]of[['a.blend',new Uint8Array([66,76]).buffer],['a.txt',new ArrayBuffer(3)],['a.stl',new ArrayBuffer(0)],['a.obj',new TextEncoder().encode('v 1 2\nf 1 2 9').buffer],['a.ply',new ArrayBuffer(40)],['a.glb',new ArrayBuffer(64)]]){let m='';try{const r=await A.Mesh.read(n,b);m=r.objs.length?'':'empty'}catch(e){m=e.plain?e.message:'NOT PLAIN '+e.message}say(m&&!/^NOT/.test(m),'  '+n,m)}
 const none=A.Convert.work([{name:'',tri:new Float32Array(9)}],{up:'y',turn:0,cm:20,sw:6.2,title:'x'});say(!none.text&&none.warn.length,'  a shape with no size',none.warn[0]);
 console.log(bad?bad+' failed':'All good');process.exit(bad?1:0)})();
