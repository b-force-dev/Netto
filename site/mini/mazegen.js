/* Een doolhof met precies zoveel stippen als gevraagd. Op elk kruispunt en halverwege elke gang ligt er één; het doolhof zelf krijgt de maat die daarbij past.
   Coördinaten tellen in halve gangen: kruispunten liggen op even plekken, gangen op oneven. */
import { rnd } from '../worlds.js';

export function maze(n,seed=1) {
  let K=Math.max(1,Math.min(Math.floor((n+1)/2),Math.round((n+1)/2.28))); const C=Math.max(1,Math.round(Math.sqrt(K*.92))), R=Math.ceil(K/C), last=K-(R-1)*C, shift=Math.floor((C-last)/2), id=(c,r)=>c<0||r<0||c>=C||r>=R?-1:r<R-1?r*C+c:c>=shift&&c<shift+last?(R-1)*C+c-shift:-1, at=i=>i<(R-1)*C?[i%C,Math.floor(i/C)]:[shift+i-(R-1)*C,R-1];
  // Overal even breed: de laatste rij mag korter zijn en staat in het midden. Alle gangen die zouden kunnen:
  const E=[]; for (let i=0; i<K; i++) { const [c,r]=at(i); for (const [a,b] of [[1,0],[0,1]]) { const j=id(c+a,r+b); if (j>=0) E.push([i,j,c*2+a,r*2+b]); } }
  const order=E.map((e,i)=>[rnd(i*3.7+seed*17.3+K)+(e[3]%2?.10:0),e]).sort((a,b)=>a[0]-b[0]), boss=Array.from({ length:K },(_,i)=>i), root=i=>{ while (boss[i]!==i) i=boss[i]=boss[boss[i]]; return i; }, deg=new Uint8Array(K), halls=[], rest=[];
  for (const [,e] of order) { const a=root(e[0]), b=root(e[1]); if (a!==b) { boss[a]=b; halls.push(e); deg[e[0]]++; deg[e[1]]++; } else rest.push(e); }
  // De rest van de stippen komt in rondjes: eerst waar een gang doodloopt.
  let left=n-K-halls.length; for (const limit of [1,2,9]) for (let i=0; i<rest.length&&left>0; i++) { const e=rest[i]; if (e&&(deg[e[0]]<=limit||deg[e[1]]<=limit)) { halls.push(e); deg[e[0]]++; deg[e[1]]++; rest[i]=null; left--; } }
  const dots=[]; for (let i=0; i<K; i++) { const [c,r]=at(i); dots.push([c*2,r*2]); } for (const e of halls) dots.push([e[2],e[3]]);
  // Past het dan nog niet, dan steekt er een doodlopend gangetje uit de bovenkant.
  const stubs=[]; for (let c=0; left>0; c++,left--) { stubs.push([c*2,-1]); dots.push([c*2,-1]); }
  const door=at(Math.max(0,Math.min(K-1,(R-1)*C+Math.floor(last/2)))); return { dots,halls:halls.map(e=>[...at(e[0]),...at(e[1])].map(v=>v*2)),stubs,door:[door[0]*2,(R-1)*2],W:(C-1)*2,H:(R-1)*2,top:stubs.length?1:0,K };
}

/* Tekent het doolhof als neonbuizen. Geeft terug waar de happer hoort: midden en halve gang, in delen van het doek. */
export function drawMaze(x,w,h,M,hue) {
  const pad=.95, wide=M.W+2*pad, high=M.H+M.top+2*pad+1.9, s=Math.min(w/wide,h/high)*.965, X=(w-M.W*s)/2, Y=(h-(M.H+1.9-M.top)*s)/2, line=(k,c)=>{ x.strokeStyle=c; x.lineWidth=k*s; x.stroke(path); }, path=new Path2D(), px=v=>X+v*s, py=v=>Y+v*s, T=Math.max(2.2,s*.10);
  const back=x.createRadialGradient(w/2,h/2,0,w/2,h/2,h*.72); back.addColorStop(0,`hsl(${hue+60},70%,9%)`); back.addColorStop(1,`hsl(${hue+70},80%,4%)`); x.fillStyle=back; x.fillRect(0,0,w,h); x.lineCap=x.lineJoin='round';
  path.moveTo(px(0),py(0)); path.lineTo(px(0)+.01,py(0)); for (const [a,b,c,d] of M.halls) { path.moveTo(px(a),py(b)); path.lineTo(px(c),py(d)); } for (const [a,b] of M.stubs) { path.moveTo(px(a),py(0)); path.lineTo(px(a),py(b)); } const [dx,dy]=M.door; path.moveTo(px(dx),py(dy)); path.lineTo(px(dx),py(dy+1.9));
  // Van breed en flets naar smal en fel, daarna de gang zelf weer donker.
  const halo=(k,a)=>{ x.globalCompositeOperation='lighter'; x.strokeStyle=`hsla(${hue},95%,55%,${a})`; x.lineWidth=1.30*s+T*k; x.stroke(path); x.globalCompositeOperation='source-over'; }; halo(7,.10); halo(4.2,.16); halo(2.4,.22); x.strokeStyle=`hsl(${hue},92%,62%)`; x.lineWidth=1.30*s+T*.9; x.stroke(path); x.strokeStyle=`hsl(${hue},100%,88%)`; x.lineWidth=1.30*s+T*.15; x.stroke(path); x.strokeStyle=`hsl(${hue+50},75%,7%)`; x.lineWidth=1.30*s-T*1.1; x.stroke(path);
  const r=Math.max(2.1,s*.145); for (const [k,c] of [[2.5,'rgba(255,196,110,.16)'],[1.65,'rgba(255,206,130,.30)'],[1,'#fff0cf']]) { x.fillStyle=c; x.beginPath(); for (const [a,b] of M.dots) { x.moveTo(px(a)+r*k,py(b)); x.arc(px(a),py(b),r*k,0,7); } x.fill(); }
  return { x:px(dx)/w,y:py(dy+1.45)/h,r:.56*s/w };
}
