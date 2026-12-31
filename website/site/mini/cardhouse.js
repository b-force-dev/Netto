/* Een kaartenhuis. Elke kaart telt voor één, in de volgorde waarin je echt zou bouwen: steeds een nieuwe schuine rij
   van de tafel naar de top. Een kaart zonder tegenhanger ligt nog plat te wachten. Maten in centimeters. */
import * as THREE from 'three';
import { blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';
import { framing } from './diorama.js';
import { ground, mood } from './growth.js';
import { farGlow } from './backdrop.js';

const W=6.3, H=8.8, LEAN=.36, STEP=2*H*Math.sin(LEAN)+.12, RISE=H*Math.cos(LEAN)+.05, EXACT=2500, MOST=5000, IDLE=2;

// [soort, x, laag] van elke kaart. L en R leunen tegen elkaar, H ligt erbovenop.
const plan=(()=>{
  const out=[]; let from=0;
  for (let k=0; out.length<MOST; k++) {
    const right=k%2===0; if (!right) from--;
    for (let j=0; j<=k; j++) {
      const x=from+j/2+(right?k-j:0);
      if (j) out.push(['H',x,j]);
      out.push(['L',x,j],['R',x,j]);
    }
  }
  return out.slice(0,MOST);
})();
const edges=(()=>{ let a=0,b=0,c=0; return plan.map(([,x,j])=>[a=Math.min(a,x),b=Math.max(b,x),c=Math.max(c,j)]); })();

/* ---------- eigen speelkaarten, getekend op één vel ---------- */
const COLS=9, ROWS=6, CW=226, CH=316; // 52 kaarten, de achterkant en een leeg vak
const RED='#c3202f', INK='#1d2238', GOLD='#e0a83a';
function suit(c,kind,x,y,s,flip=false) {
  c.save(); c.translate(x,y); c.scale(s,flip?-s:s); c.fillStyle=kind%2?RED:INK; c.beginPath();
  if (kind===1) { c.moveTo(0,.95); c.bezierCurveTo(-1.25,.05,-1,-.85,-.48,-.85); c.bezierCurveTo(-.15,-.85,0,-.6,0,-.42); c.bezierCurveTo(0,-.6,.15,-.85,.48,-.85); c.bezierCurveTo(1,-.85,1.25,.05,0,.95); }
  else if (kind===3) { c.moveTo(0,-1); c.quadraticCurveTo(.3,-.4,.74,0); c.quadraticCurveTo(.3,.4,0,1); c.quadraticCurveTo(-.3,.4,-.74,0); c.quadraticCurveTo(-.3,-.4,0,-1); }
  else {
    if (kind===0) { c.moveTo(0,-1); c.bezierCurveTo(1.25,-.05,1,.62,.5,.62); c.bezierCurveTo(.2,.62,.05,.4,0,.25); c.bezierCurveTo(-.05,.4,-.2,.62,-.5,.62); c.bezierCurveTo(-1,.62,-1.25,-.05,0,-1); }
    else for (const [u,v] of [[0,-.5],[-.48,.18],[.48,.18],[0,0]]) { c.moveTo(u+.43,v); c.arc(u,v,u||v?.43:.2,0,tau); }
    c.moveTo(0,.1); c.quadraticCurveTo(.06,.75,.34,.95); c.lineTo(-.34,.95); c.quadraticCurveTo(-.06,.75,0,.1);
  }
  c.fill(); c.restore();
}
// Boer, vrouw en heer: een halve figuur die omgekeerd nog eens op de kaart staat.
function court(c,rank,kind) {
  const main=kind%2?RED:'#24508f', second=kind%2?'#24508f':'#27324f', w=CW-88, h=CH-64;
  c.save(); c.translate(CW/2,CH/2); c.fillStyle='#fdf3da'; c.fillRect(-w/2,-h/2,w,h);
  for (const turn of [0,Math.PI]) {
    c.save(); c.rotate(turn); c.beginPath(); c.rect(-w/2,-h/2,w,h/2); c.clip();
    c.fillStyle=main; c.beginPath(); c.moveTo(-w/2,0); c.lineTo(-w/2,-20); c.quadraticCurveTo(-w*.36,-48,-15,-54); c.lineTo(15,-54); c.quadraticCurveTo(w*.36,-48,w/2,-20); c.lineTo(w/2,0); c.fill();
    c.fillStyle=GOLD; c.beginPath(); c.moveTo(-17,-55); c.lineTo(17,-55); c.lineTo(9,0); c.lineTo(-9,0); c.fill();
    c.strokeStyle=GOLD; c.lineWidth=4; for (const s of [-1,1]) for (const q of [.22,.36]) { c.beginPath(); c.moveTo(s*w*q,-44+q*30); c.lineTo(s*w*(q-.08),0); c.stroke(); }
    c.fillStyle=second; for (let i=0; i<4; i++) { c.beginPath(); c.arc(0,-8-i*13,3.6,0,tau); c.fill(); }
    c.fillStyle=rank===11?'#b9793a':rank===12?'#7a3e22':'#e9e4da'; c.beginPath(); c.ellipse(0,-76,rank===12?27:23,rank===12?31:26,0,0,tau); c.fill();
    c.fillStyle='#f3cfae'; c.fillRect(-7,-62,14,12); c.beginPath(); c.ellipse(0,-79,15,19,0,0,tau); c.fill();
    if (rank===13) { c.fillStyle='#e9e4da'; c.beginPath(); c.moveTo(-15,-76); c.quadraticCurveTo(0,-68,15,-76); c.quadraticCurveTo(13,-49,0,-44); c.quadraticCurveTo(-13,-49,-15,-76); c.fill(); }
    c.fillStyle=INK; for (const s of [-1,1]) { c.beginPath(); c.arc(s*6,-82,2.1,0,tau); c.fill(); } c.fillStyle=RED; c.fillRect(-4,-71,8,2.4);
    c.fillStyle=GOLD; c.beginPath();
    if (rank===11) { c.fillStyle=main; c.ellipse(0,-99,25,8,-.12,0,tau); c.fill(); c.fillStyle=GOLD; c.beginPath(); c.ellipse(17,-110,4,13,.5,0,tau); }
    else { const n=rank===13?3:5, t=rank===13?19:13; c.moveTo(-21,-93); for (let i=0; i<n; i++) { c.lineTo(-23+46*i/(n-1)*1,-101-t); if (i<n-1) c.lineTo(-23+46*(i+.5)/(n-1),-101); } c.lineTo(21,-93); }
    c.fill(); c.restore();
  }
  c.strokeStyle='#24508f'; c.lineWidth=2.5; c.strokeRect(-w/2,-h/2,w,h); c.restore();
  suit(c,kind,CW/2-w/2+18,CH/2-h/2+20,12); suit(c,kind,CW/2+w/2-18,CH/2+h/2-20,12,true);
}
const PIPS={ 1:[[0,0]],2:[[0,-1],[0,1]],3:[[0,-1],[0,0],[0,1]] }; for (let n=4; n<=10; n++) {
  const rows=n<6?[-1,1]:n<9?[-1,0,1]:[-1,-1/3,1/3,1], p=rows.flatMap(y=>[[-1,y],[1,y]]);
  if (n===5||n===9) p.push([0,0]); if (n===7) p.push([0,-.5]); if (n===8) p.push([0,-.5],[0,.5]); if (n===10) p.push([0,-2/3],[0,2/3]); PIPS[n]=p;
}
function sheet() {
  const canvas=document.createElement('canvas'), c=canvas.getContext('2d'); canvas.width=COLS*CW; canvas.height=ROWS*CH;
  for (let i=0; i<54; i++) {
    c.save(); c.translate(i%COLS*CW,Math.floor(i/COLS)*CH); c.beginPath(); c.rect(0,0,CW,CH); c.clip(); c.fillStyle='#fffdf6'; c.fillRect(0,0,CW,CH);
    if (i<52) {
      const kind=i%4, rank=Math.floor(i/4)+1, name=['A','2','3','4','5','6','7','8','9','10','J','Q','K'][rank-1];
      if (rank>10) court(c,rank,kind); else for (const [x,y] of PIPS[rank]) suit(c,kind,CW/2+x*44,CH/2+y*98,rank===1?50:20,y>0);
      for (const turn of [0,Math.PI]) { c.save(); c.translate(CW/2,CH/2); c.rotate(turn); c.fillStyle=kind%2?RED:INK; c.font="700 40px 'Space Grotesk',Arial,sans-serif"; c.textAlign='center'; c.fillText(name,-CW/2+23,-CH/2+42,36); suit(c,kind,-CW/2+23,-CH/2+63,12); c.restore(); }
    } else {
      // De achterkant: ruiten in een lijst, met een roos in het midden.
      const m=15; c.fillStyle='#a81f33'; c.fillRect(m,m,CW-2*m,CH-2*m); c.save(); c.beginPath(); c.rect(m+9,m+9,CW-2*m-18,CH-2*m-18); c.clip(); c.strokeStyle='#f6d9c8'; c.lineWidth=2.4;
      for (let k=-20; k<34; k++) for (const s of [-1,1]) { c.beginPath(); c.moveTo(k*20-s*CH/2,0); c.lineTo(k*20+s*CH/2,CH); c.stroke(); } c.restore();
      c.strokeStyle='#f6d9c8'; c.lineWidth=3; c.strokeRect(m+9,m+9,CW-2*m-18,CH-2*m-18);
      c.fillStyle='#a81f33'; c.beginPath(); c.arc(CW/2,CH/2,52,0,tau); c.fill(); c.lineWidth=3; c.stroke(); c.fillStyle='#f6d9c8';
      for (let k=0; k<8; k++) { c.save(); c.translate(CW/2,CH/2); c.rotate(k*tau/8); c.beginPath(); c.ellipse(0,-25,8,18,0,0,tau); c.fill(); c.restore(); } c.beginPath(); c.arc(CW/2,CH/2,7,0,tau); c.fill();
    }
    c.restore();
  }
  const t=new THREE.CanvasTexture(canvas); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}
// Eén kaart met ronde hoeken: twee kanten, plat in het vlak x (breed) en y (hoog).
function card() {
  const r=.42, line=[]; for (const [x,y,a] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]]) for (let i=0; i<=3; i++) { const b=(a+i/3)*tau/4; line.push([x*(W/2-r)+Math.cos(b)*r,y*(H/2-r)+Math.sin(b)*r]); }
  const pos=[], nor=[], uv=[], side=[], idx=[], n=line.length;
  for (const s of [1,-1]) { const o=pos.length/3; for (const [x,y] of line) { pos.push(x,y,s*.012); nor.push(0,0,s); uv.push(.5+s*x/W,.5+y/H); side.push(s); } for (let i=1; i<n-1; i++) s>0?idx.push(o,o+i,o+i+1):idx.push(o,o+i+1,o+i); }
  const g=new THREE.BufferGeometry(); for (const [k,v,z] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['side',side,1]]) g.setAttribute(k,new THREE.Float32BufferAttribute(v,z)); g.setIndex(idx); return g;
}
function paper(map) {
  const m=new THREE.MeshStandardMaterial({ map,roughness:.55 });
  m.onBeforeCompile=sh=>{ sh.vertexShader='attribute float side,face;\n'+sh.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      { float f=side>0.?face:52.; vMapUv=vec2((mod(f,${COLS}.)+uv.x)/${COLS}.,1.-(floor(f/${COLS}.)+1.-uv.y)/${ROWS}.); }`); };
  return m;
}

export { card, sheet, paper, plan, H, LEAN, STEP, RISE };

let shapes;
export function cardhouse(root,kit) {
  shapes??={ card:card(),map:sheet() };
  const { group }=kit, dir=[4.9,2.5,8.6], frame=framing(group(root),dir,6.9,6.9), all=root.children[0], glow=farGlow(root);
  mood(root,{ sky:1.35,key:2.9,rim:1.2,skyColor:'#fff8ea',groundColor:'#3f8d84',keyColor:'#fff1d4',rimColor:'#b9fff0',from:[7,7,6] });
  const felt=ground(root,{ rx:17,rz:13,color:()=>'#0a6a62',fade:.85,rings:14,sides:48,material:{ roughness:1 } });
  const cards=new THREE.InstancedMesh(shapes.card.clone(),paper(shapes.map),MOST), face=new Float32Array(MOST).map((_,i)=>i*23%52);
  cards.geometry.setAttribute('face',new THREE.InstancedBufferAttribute(face,1)); cards.frustumCulled=false; all.add(cards);
  const shade=blot(all,1,1,'#02201f',.62,0), o=new THREE.Object3D();
  function put(i,now) {
    const [kind,x,j]=plan[i], y=j*RISE, wob=(rnd(i*3+1)-.5)*.05, pop=Math.min(1,Math.max(0,now-i));
    if (kind==='H') { o.rotation.set(-tau/4,0,wob,'YXZ'); o.position.set(x*STEP,y+(1-pop)**2*6,0); o.scale.setScalar(pop>0?1:0); }
    else {
      // m: hoe ver de twee kaarten al tegen elkaar staan.
      const s=kind==='R'?1:-1, first=kind==='L'?i:i-1, m=Math.min(1,Math.max(0,now-first-1)), a=kind==='L'?tau/4+(LEAN-tau/4)*m:LEAN;
      o.position.set(x*STEP+s*H/2*Math.sin(a)+(kind==='L'?(1-m)*H*.5:0),y+H/2*Math.cos(a)+.06+(1-pop)**2*6,0);
      o.quaternion.setFromAxisAngle(Z,s*a).multiply(q.setFromAxisAngle(Y,s*tau/4+wob*m)); o.scale.setScalar(pop>0?1:0);
    }
    o.updateMatrix(); cards.setMatrixAt(i,o.matrix);
  }
  const Z=new THREE.Vector3(0,0,1), Y=new THREE.Vector3(0,1,0), q=new THREE.Quaternion();
  let want=IDLE, now=IDLE, drawn=0, first=true; const size=[0,0,0], outline=[0,0,0,0,0,0];
  return {
    width:6.9,height:6.9,dir,look:[0,0,0],halo:'#5fe0c8',
    set(n) { want=tamed(n||IDLE,EXACT,MOST-1); if (!n) now=IDLE; },
    update(t,dt) {
      glow();
      const k=first?1:glide(dt,6), goal=edges[Math.max(0,Math.ceil(want)-1)]; let moving=first;
      now=want>30&&now>12?now*(want/now)**k:now+(want-now)*k; if (Math.abs(want-now)<Math.max(.02,want*.0015)) now=want;
      goal.forEach((v,i)=>{ const d=v-size[i]; if (Math.abs(d)>.002) { size[i]+=d*k; moving=true; } else size[i]=v; });
      if (now!==drawn) {
        // Alleen de laatst gelegde kaarten bewegen; de rest staat al.
        for (let i=Math.max(0,Math.floor(Math.min(drawn,now))-3); i<Math.ceil(now); i++) put(i,now);
        cards.count=Math.ceil(now); cards.instanceMatrix.needsUpdate=true; drawn=now; moving=true;
      }
      first=false; if (!moving) return;
      const a=(size[0]-.5)*STEP-.6, b=(size[1]+.5)*STEP+.6, w=b-a; shade.position.set((a+b)/2+.4,-.02*w,0); shade.scale.set(w*.62+2,1,H*.75);
      outline.splice(0,6,a,b,0,(size[2]+1)*RISE,-H/2,H/2); frame([outline]); felt.position.y=all.position.y-.01;
    },
  };
}
