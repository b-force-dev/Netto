/* Cijfers van dikke inkt, met zes pootjes. Een vakje van de sudoku is één eenheid; een cijfer ligt plat in het xz-vlak met zijn kop naar -z.
   In de puzzel slapen ze, daarbuiten lopen ze weg. figures() maakt de negen vormen, fijn en daarna nog eens grof voor ver weg, legs() de pootjes, sheet() dezelfde cijfers op één plaatje. */
import * as THREE from 'three';
import { slow } from '../slow.js';
import { V, rnd } from '../worlds.js';

const six=[[.20,.44],[-.02,.40],[-.21,.10],[-.25,-.20],[-.14,-.44],[.06,-.49],[.24,-.34],[.23,-.11],[.06,.03],[-.12,-.01],[-.24,-.20]];
// Per cijfer een paar halen: [x,y] met y omhoog.
export const STROKES=[null,[[[-.17,.29],[.03,.48]],[[.03,.48],[.03,-.48]],[[-.17,-.48],[.22,-.48]]],[[[-.25,.26],[-.15,.44],[.05,.49],[.24,.36],[.21,.10],[-.04,-.20],[-.26,-.47]],[[-.26,-.47],[.27,-.47]]],[[[-.24,.38],[-.02,.49],[.21,.37],[.17,.13],[-.05,.03]],[[-.05,.03],[.20,-.05],[.26,-.28],[.08,-.48],[-.14,-.47],[-.27,-.35]]],[[[.11,.49],[-.30,-.17]],[[-.30,-.17],[.31,-.17]],[[.11,.49],[.11,-.49]]],[[[.23,.47],[-.17,.47]],[[-.17,.47],[-.22,.05]],[[-.22,.05],[-.02,.13],[.22,.01],[.25,-.24],[.09,-.45],[-.12,-.48],[-.27,-.36]]],[six],[[[-.26,.47],[.27,.47]],[[.27,.47],[.06,.08],[-.07,-.48]]],[[[.0,.03],[-.20,.17],[-.18,.40],[.0,.49],[.18,.40],[.20,.17],[.0,.03],[-.25,-.18],[-.19,-.41],[.0,-.49],[.19,-.41],[.25,-.18],[.0,.03]]],[six.map(([x,y])=>[-x,-y])]];
const line=s=>s.length<3?new THREE.LineCurve3(...s.map(([x,y])=>V(x,0,-y))):new THREE.CatmullRomCurve3(s.map(([x,y])=>V(x,0,-y)),false,'centripetal');

// Een inktlijn: vanboven bol, aan de uiteinden rond. Halen en krullen zijn dik waar de pen naar beneden gaat.
function stroke(s,pos,nor,idx,rough) {
  const c=line(s), n=s.length<3?(rough?1:3):Math.max(rough?4:8,Math.round(c.getLength()/(rough?.21:.105))), at=pos.length/3, K=rough?3:5, t=V(), b=V(), p=V(); for (let i=0; i<=n+2; i++) { const q=i===0||i===n+2?1:0, v=Math.max(0,Math.min(1,(i-1)/n)); c.getPointAt(v,p); c.getTangentAt(v,t); b.set(-t.z,0,t.x); const w=(.060+.030*Math.abs(t.z))*(q?.30:1); if (q) p.addScaledVector(t,(i?1:-1)*w*2.6);
    for (let j=0; j<K; j++) { const a=j/(K-1)*Math.PI, x=Math.cos(a), y=Math.sin(a); pos.push(p.x+b.x*x*w,y*.085*(q?.5:1),p.z+b.z*x*w); nor.push(b.x*x*.8,.35+y,b.z*x*.8); } if (i) for (let j=0; j<K-1; j++) { const a=at+(i-1)*K+j, d=a+K; idx.push(a,a+1,d,a+1,d+1,d); } }
}
export const figures=slow(function*() { const list=[]; for (const rough of [false,true]) for (let k=1; k<10; k++) { const pos=[], nor=[], idx=[]; for (const s of STROKES[k]) stroke(s,pos,nor,idx,rough); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setIndex(idx); list.push(g); yield; } return list; });
// Zes geknikte pootjes. Het attribuut poot: fase, en hoe ver naar buiten.
export function legs() {
  const pos=[], nor=[], foot=[], idx=[]; for (const s of [-1,1]) for (let i=0; i<3; i++) { const z=(i-1)*.27, a=(i-1)*.45, hip=[s*.10,.02,z*.8], knee=[s*.31,.10,z+.05*(i-1)], toe=[s*.43,-.22,z+.13*(i-1)], phase=(i%2?Math.PI:0)+(s>0?Math.PI:0), W=.027; for (const [p,q,u,v] of [[hip,knee,.2,.7],[knee,toe,.7,1]]) { const o=pos.length/3; for (const [e,f] of [[p,u],[q,v]]) for (const w of [-W,W]) { pos.push(e[0]-Math.sin(a)*w,e[1],e[2]+Math.cos(a)*w); nor.push(0,1,0); foot.push(phase,f); } idx.push(o,o+1,o+2,o+1,o+3,o+2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('poot',new THREE.Float32BufferAttribute(foot,2)); g.setIndex(idx); return g;
}
export function write(x,k,X,Y,size,turn=0) { x.save(); x.translate(X,Y); x.rotate(turn); x.scale(size,size); x.lineCap=x.lineJoin='round'; x.lineWidth=.155; for (const s of STROKES[k]) { x.beginPath(); const c=line(s); for (let i=0; i<=18; i++) { const p=c.getPoint(i/18); i?x.lineTo(p.x,p.z):x.moveTo(p.x,p.z); } x.stroke(); } x.restore(); }
// Een dikke laag cijfers door elkaar, voor als het er echt te veel worden.
export function carpet() {
  const n=1024, c=document.createElement('canvas'), x=c.getContext('2d'); c.width=c.height=n; x.fillStyle='#0d0c16'; x.fillRect(0,0,n,n); const tones=['#1c1a2a','#2b2840','#3c3853','#565070'];
  for (let i=0; i<1500; i++) { const k=Math.min(3,Math.floor(i/1500*4)), X=rnd(i*3+1)*n, Y=rnd(i*5+2)*n, a=rnd(i*7)*6.283, d=1+Math.floor(rnd(i*11)*9), s=46; for (const u of [0,-n]) for (const v of [0,-n]) { const A=X+u+30, B=Y+v+30; if (A<-40||B<-40||A>n+40||B>n+40) continue; x.strokeStyle='#07060c'; write(x,d,A+3,B+4,s,a); x.strokeStyle=tones[k]; write(x,d,A,B,s,a); } }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; return t;
}
