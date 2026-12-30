// yardage.js: how much yarn a project needs, counted stitch by stitch.
// An invisible decrease, used in the round, takes about the same yarn as one single crochet: it is still one pull up and one pull through.
// Yarn in one single crochet is taken as 6.5 times the stitch's width. Other stitches are multiples of a single crochet.
const Yardage=(()=>{
const K=6.5,SC={sl:.57,sc:1,hdc:1.48,dc:2.02,tr:2.6,fp:2.1,bobble:7,puff:6,loop:2.2,picot:2.2},SY={s:1,h:1.48,t:2.02,T:2.6,l:.57,c:.57,b:7,p:6,o:2.2,f:2.1,k:0},ENDS=.5,SPARE=1.15;
const width=(P,k)=>{const w=(P.yarn||{}).w;return typeof w=='function'?w(k):w||6.2};
// one line of a piece, in single crochets
const line=(P,k,i)=>{if(P.own){return P.PT[k].P.R[i-1].ops.reduce((a,o)=>a+(o.make==0?0:/[sl]/.test(o.c)&&0||(o.take>1?SC[o.k]*(1+(P.PT[k].rows?.45:.05)*(o.take-1)):(o.c=='c'?.57:SC[o.k]||1)*o.make)),0)}
 const o=P.rops(k,i),y=P.yarn||{},b=y.base||(o.includes('t')?2.02:o.includes('h')?1.48:1);return o.reduce((a,c)=>a+(c=='i'?2*b:c=='d'?(P.PT[k].rows?1.45:1.05)*b:SY[c]??1),0)*(y.times?y.times(k,i):1)};
const slot=(P,k,i)=>{const y=P.yarn||{};if(y.slot)return y.slot(k,i);if(P.own){const c=P.PT[k].P.R[i-1].col,n=P.sw.findIndex(s=>s[0].toLowerCase()==c);return Math.max(0,n)}const l=P.yarnOf(k,i).toLowerCase(),n=P.sw.findIndex(s=>l.startsWith(s[0].toLowerCase().replace(/s$/,'').split(' ')[0]));return n<0?P.yarnOf(k,i).replace(/\.$/,''):n};
// metres per colour slot; cm20 is the person's own measurement of 20 single crochet
const need=(P,cm20)=>{const T=new Map(),add=(s,m)=>T.set(s,(T.get(s)||0)+m),w0=width(P,''),f=cm20?cm20*10/20/(w0*K):1;for(const p of P.pieces()){const k=p.replace(/\d$/,''),n=P.PT[k].n.length,m=width(P,k)*K/1000*f;for(let i=1;i<=n;i++)add(slot(P,k,i),(line(P,k,i)+(P.PT[k].rows&&i>1?.57:0))*m);add(slot(P,k,n),ENDS)}
 for(const[s,q]of((P.yarn||{}).extra||(()=>[]))())add(s,q*w0*K/1000*f);return T};
return{need,width,K,SPARE,line}})();
