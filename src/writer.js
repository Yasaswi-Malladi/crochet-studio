// writer.js: turns stitch counts into written rounds. Everything that writes a pattern uses this, so a better wording or a better spread of increases shows up everywhere.
const Writer=(()=>{
// one round that grows or shrinks from p to n stitches, with the changes spread out evenly
const line=(p,n,t,odd)=>{const d=n-p,a=Math.abs(d),U=d>0?p:n;if(!d)return`${t} in each st around`;if(d>0&&a>p)return`${Math.round(n/p)} ${t} in each st`;
 const inc=d>0?(t=='sc'?'inc':`2 ${t} in next st`):'dec',off=odd&&a<U?Math.floor(U/a/2):0,out=[];let was=0;for(let i=1;i<=a;i++){const at=Math.round(i*U/a)-off,k=at-was-1;was=at;out.push((k>0?`${t} ${k}, `:'')+inc)}
 if(a>1&&off){const run=out[1],even=out.slice(1).every(o=>o==run),q=+(run.match(/ (\d+), /)||[0,0])[1],lead=+(out[0].match(/^\w+ (\d+), /)||[0,0])[1],tail=U-was;if(even&&q&&lead+tail==q)return(lead?`${t} ${lead}, `:'')+(lead?`${inc}, (${run}) x ${a-1}, ${t} ${tail}`:`(${inc}, ${t} ${q}) x ${a}`).replace(/ x 1,/,',').replace(/\((.*?)\),/,(m,x)=>a==2?x+',':m)}
 if(a>1&&!off&&out.every(o=>o==out[0]))return/[, ]/.test(out[0])?`(${out[0]}) x ${a}`:`${out[0]} x ${a}`;if(U>was)out.push(`${t} ${U-was}`);for(let q=2;q<=out.length/2;q++)if(out.length%q==0&&out.every((v,i)=>v==out[i%q]))return`(${out.slice(0,q).join(', ')}) x ${out.length/q}`;return out.join(', ')};
const text=(N,t='sc',name='Sample',odd)=>{const J=t=='sc'?'':', join with sl st';return name.toUpperCase()+'\n'+N.map((n,i)=>`Round ${i+1}: ${typeof n=='string'?n:i?line(N.slice(0,i).reverse().find(v=>typeof v=='number'),n,t,odd&&i%2)+J+` (${n})`:`${n} ${t} in magic ring${J} (${n})`}`).join('\n')};
// a whole piece. N holds a count for each round, or {t:text, n:count} for a line written out in full
// o: name, make, col, first (a full first line), blo (rounds worked in back loops), ends (keep increases at the two ends of an oval), notes ({round: text}), after (closing lines)
const oval=(p,n,odd)=>{const d=n-p,a=Math.abs(d),e=Math.round(a/2);if(!d||a%2||p<10||a>p*.6)return null;const half=p/2;if(half%1)return null;const k=d>0?e:e*2,run=half-k;if(run<1)return null;const w=d>0?'inc':'dec',m=Math.floor(run),sh=Math.floor(e/2);
 // each half: some of the changes, the straight side, the rest
 const x=q=>q>1?`${w} ${q} times`:q==1?w:'',one=[x(e-sh),`sc ${m}`,x(sh)].filter(Boolean).join(', ');return`(${one}) x 2`};
const piece=o=>{const N=o.N.map(v=>typeof v=='object'?v:{n:v}),num=v=>v.n,out=[],blo=new Set(o.blo||[]),head=[o.name,o.make>1?`(make ${o.make})`:'',o.col?`in ${o.col}`:''].filter(Boolean).join(' ');out.push(head);if(o.before)out.push(...o.before);
 for(let i=0;i<N.length;){const v=N[i],pv=i?num(N.slice(0,i).reverse().find(q=>!q.part)):0,r=i+1,nt=o.notes&&o.notes[r];let e=i;const plain=k=>!N[k].t&&k&&!N[k-1].t&&num(N[k])==num(N[k-1])&&!blo.has(k+1);if(plain(i)&&!nt)while(e+1<N.length&&plain(e+1)&&!(o.notes&&o.notes[e+2]))e++;
  const body=v.t?v.t:!i?(o.first||`${v.n} sc in magic ring`):(blo.has(r)?'BLO: ':'')+((o.ends&&oval(pv,v.n,r%2))||line(pv,v.n,'sc',r%2&&o.stagger!==0));
  out.push(`${e>i?`Rounds ${r}-${e+1}`:`Round ${r}`}: ${body} (${v.n})`+(nt?`. ${nt}`:''));i=e+1}
 if(o.after)out.push(...o.after);return out.join('\n')};
return{line,text,piece,oval}})();
if(typeof module!='undefined')module.exports=Writer;
