// Hetzelfde avondstadion als bij de sprint, gezien vanaf het middenterrein en op ware grootte in meters.
// Licht gehouden: het licht zit in de kleuren en in kleine plaatjes, zodat elke telefoon het aankan.
import { portions } from './portions.js';
import * as THREE from 'three';
import { join } from '../clay.js';
import { rnd } from '../worlds.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { smooth } from './diorama.js';
import { paint } from './viewpoint.js';

const MID=[6,-34], IN=[52,56], N=96, tau=Math.PI*2;
// Rand van de tribune: een ovaal met rechte lange zijden. r is de afstand naar buiten.
const oval=(a,r)=>{ const c=Math.cos(a), s=Math.sin(a), k=(Math.abs(c)**3.2+Math.abs(s)**3.2)**(-1/3.2); return [MID[0]+s*k*(IN[0]+r),MID[1]-c*k*(IN[1]+r)]; };
export const TOWERS=[-.62,-.17,.30,.80].map(a=>[...oval(a,33),27.5]);

// De kant achter de camera blijft open: in een smalle strook staat de camera zo ver naar achteren dat hij anders in het publiek zit.
const BEHIND=-.35;
const band=(rows,u,tint,open=true)=>{ // een lint rond het veld; rows: [afstand, hoogte, v, helderheid]
  const pos=[], uv=[], col=[], idx=[], w=rows.length, c=new THREE.Color();
  for (let i=0;i<=N;i++) { const a=i/N*tau; rows.forEach(([r,y,v,k])=>{ const [x,z]=oval(a,r); pos.push(x,y,z); uv.push(i/N*u,v); c.set(tint).multiplyScalar(k*(.72+.28*Math.cos(a))); col.push(c.r,c.g,c.b); }); }
  for (let i=0;i<N;i++) if (!open||Math.cos((i+.5)/N*tau)>BEHIND) for (let j=0;j<w-1;j++) { const a=i*w+j, b=a+w; idx.push(a,a+1,b,a+1,b+1,b); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const crowd=()=>paint(512,512,(c,w)=>{ c.fillStyle='#141a3e'; c.fillRect(0,0,w,w); const n=20, s=w/n; for (let j=0;j<n;j++) { c.fillStyle='#1c2450'; c.fillRect(0,j*s+s*.72,w,s*.28); for (let i=0;i<34;i++) { const q=rnd(i*3+j*41), x=(i+(j%2)*.5+.2)*w/34, y=j*s; if (q<.08) continue; c.fillStyle=['#3a4476','#59628f','#8a4452','#b49a5c','#31507e','#6a5a86','#4d5c96','#a9b2cc'][Math.floor(rnd(i*7+j*13)*8)]; c.beginPath(); c.roundRect(x-5.5,y+s*.38,11,s*.55,4); c.fill(); c.fillStyle=['#d9a27e','#8c5a40','#f0c3a0','#5c3a2c'][Math.floor(rnd(i*11+j*5)*4)]; c.beginPath(); c.arc(x,y+s*.27,4.1,0,7); c.fill(); } }
  c.fillStyle='#2b3464'; c.fillRect(0,0,20,w); });
const lanes=()=>paint(256,256,(c,w)=>{ c.fillStyle='#1a49ac'; c.fillRect(0,0,w,w); for (let i=0;i<2600;i++) { c.fillStyle=rnd(i)>.5?'rgba(255,255,255,.05)':'rgba(0,0,40,.09)'; c.fillRect(rnd(i*3)*w,rnd(i*7)*w,2,2); } c.fillStyle='#dfe8ff'; for (let i=0;i<=8;i++) c.fillRect(0,Math.min(w-3,i*w/8),w,3); });
const grass=()=>paint(512,512,(c,w)=>{ for (let j=0;j<4;j++) { c.fillStyle=j%2?'#175a34':'#1f6d3e'; c.fillRect(0,j*w/4,w,w/4); } for (let i=0;i<9000;i++) { c.fillStyle=rnd(i)>.5?'rgba(150,230,130,.10)':'rgba(0,30,20,.13)'; c.fillRect(rnd(i*3)*w,rnd(i*7)*w,1.6,5); } },{repeat:[9,9]});
export const rubber=()=>paint(256,256,(c,w)=>{ c.fillStyle='#1c4bb0'; c.fillRect(0,0,w,w); for (let i=0;i<5200;i++) { c.fillStyle=rnd(i)>.5?'rgba(190,215,255,.13)':'rgba(0,0,50,.16)'; c.fillRect(rnd(i*3)*w,rnd(i*7)*w,1.7,1.7); } },{repeat:[14,14]});
const dusk=()=>paint(512,512,(c,w,h)=>{ // rechthoekige hemelkaart; de zon ging onder boven de verre bocht (midden)
  const g=c.createLinearGradient(0,0,0,h/2); for (const [k,v] of [[0,'#0a1240'],[.45,'#18206a'],[.70,'#42328c'],[.84,'#94468a'],[.94,'#e2705e'],[1,'#f79a58']]) g.addColorStop(k,v); c.fillStyle=g; c.fillRect(0,0,w,h/2); const u=c.createLinearGradient(0,h/2,0,h); for (const [k,v] of [[0,'#f79a58'],[.05,'#d9707a'],[.16,'#7a4590'],[.36,'#2c2a6c'],[1,'#141a4c']]) u.addColorStop(k,v); c.fillStyle=u; c.fillRect(0,h/2,w,h/2);
  c.filter='blur(3px)'; for (let i=0;i<46;i++) { const y=h*(.30+.17*rnd(i*3)), x=rnd(i)*w, l=40+90*rnd(i*7); c.fillStyle=y>h*.4?`rgba(255,${130+60*rnd(i)|0},120,.20)`:'rgba(150,90,170,.20)'; for (const q of [-w,0,w]) { c.beginPath(); c.ellipse(x+q,y,l,2+4*rnd(i*5),0,0,7); c.fill(); } }
  c.filter='none'; const e=c.createLinearGradient(0,0,w,0); e.addColorStop(0,'rgba(12,16,64,.86)'); e.addColorStop(.30,'rgba(12,16,64,.30)'); e.addColorStop(.5,'rgba(12,16,64,0)'); e.addColorStop(.7,'rgba(12,16,64,.30)'); e.addColorStop(1,'rgba(12,16,64,.86)'); c.fillStyle=e; c.fillRect(0,0,w,h); });

function* towers() {
  const L=[], steel='#39436b', up=new THREE.Vector3(0,1,0), bar=(a,b,w)=>{ const p=new THREE.Vector3(...a), d=new THREE.Vector3(...b).sub(p), l=d.length(); L.push([new THREE.CylinderGeometry(w,w,l,4,1,true).applyMatrix4(new THREE.Matrix4().compose(p.addScaledVector(d,.5),new THREE.Quaternion().setFromUnitVectors(up,d.normalize()),new THREE.Vector3(1,1,1))),steel]); };
  for (const [x,z,h] of TOWERS) { yield;
    const half=y=>1.4-.8*y/h, n=9; for (let k=0;k<n;k++) { const y0=k/n*(h-3), y1=(k+1)/n*(h-3), a=half(y0), b=half(y1); for (const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { bar([x+i*a,y0,z+j*a],[x+i*b,y1,z+j*b],.16); bar([x+i*a,y0,z+j*a],[x-j*b,y1,z+i*b],.08); } }
    const M=new THREE.Matrix4().makeTranslation(x,h,z).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(-x,-z))).multiply(new THREE.Matrix4().makeRotationX(.24)), put=(g,c)=>L.push([g.applyMatrix4(M),c]);
    put(new THREE.BoxGeometry(9.4,6.4,.3).translate(0,0,-.3),'#1a2147'); for (let r=0;r<4;r++) for (let c=0;c<6;c++) { put(new THREE.CylinderGeometry(.66,.5,.4,10,1,true).rotateX(Math.PI/2).translate((c-2.5)*1.5,(r-1.5)*1.5,0),'#59648f'); put(new THREE.CircleGeometry(.6,12).translate((c-2.5)*1.5,(r-1.5)*1.5,.15),[5,5.4,6]); }
  }
  return join(L);
}

const stock=portions({ towers,crowd,lanes,grass,dusk });
export const arenaPieces=stock.pieces;
export function* arena(parent) {
  const made=stock();
  const g=new THREE.Group(); parent.add(g); const add=(geo,m)=>{ const o=new THREE.Mesh(geo,m); o.matrixAutoUpdate=false; g.add(o); return o; };
  const sky=new THREE.MeshBasicMaterial({ map:made.dusk,side:THREE.BackSide,fog:false,depthWrite:false }), dome=add(new THREE.SphereGeometry(270,40,28).rotateY(Math.PI/2),sky); dome.matrixAutoUpdate=true; dome.renderOrder=-9;
  // Veld, baan en tribunes.
  const field=add(new THREE.PlaneGeometry(130,130).rotateX(-Math.PI/2).translate(MID[0],0,MID[1]),new THREE.MeshStandardMaterial({ map:made.grass,roughness:.9 })); field.receiveShadow=true;
  made.lanes.wrapS=THREE.RepeatWrapping; add(band([[-12,.02,0,1],[-1.6,.02,1,1]],40,'#ffffff',false),new THREE.MeshStandardMaterial({ map:made.lanes,vertexColors:true,roughness:.5 }));
  yield; const wall=add(band([[-.4,0,0,1.0],[-.4,1.5,0,1.3],[0,1.5,0,1.7],[.2,1.5,0,.5]],1,'#2b3c86'),new THREE.MeshBasicMaterial({ vertexColors:true,side:THREE.DoubleSide }));
  made.crowd.wrapS=made.crowd.wrapT=THREE.RepeatWrapping; const seats=new THREE.MeshBasicMaterial({ map:made.crowd,vertexColors:true,side:THREE.DoubleSide });
  add(band([[.2,1.4,0,.95],[14,8.2,1.6,.62]],30,'#c9cfee'),seats); add(band([[15,10.4,0,.72],[31,20,2,.40]],32,'#c9cfee'),seats);
  yield; add(band([[14,8.2,0,.9],[14,8.4,0,2.1],[14,10.0,0,2.4],[14,10.3,0,1],[15,10.4,0,.7]],1,'#2f6cf0'),wall.material); add(band([[31,20,0,.7],[31.2,21.6,0,1.1],[32,21.6,0,.8],[34,0,0,.3]],1,'#26306a'),wall.material);
  add(made.towers,matte({ roughness:.6 }));
  const glows=TOWERS.map(([x,z,h])=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#9dbdff',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.9,fog:false })); s.position.set(x*.985,h,z*.985); s.scale.setScalar(34); s.renderOrder=3; g.add(s); return s; });
  // Telefoonlampjes in het publiek, in drie groepen die om de beurt oplichten.
  yield; const lights=[0,1,2].map(k=>{ const p=[]; for (let i=0;i<620;i++) { const a=rnd(i*1.3+k*50)*tau; if (Math.cos(a)<BEHIND) continue; const up=rnd(i*2.7+k)>.45, q=rnd(i*3.9+k*9), r=up?15.3+15.5*q:.6+13*q; const [x,z]=oval(a,r); p.push(x,(up?10.4+9.4*q:1.5+6.6*q)+.9,z); } const b=new THREE.BufferGeometry(); b.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); const o=new THREE.Points(b,new THREE.PointsMaterial({ map:glowTexture(),color:['#ffd9a0','#cfe0ff','#ffffff'][k],size:1.5,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false })); o.frustumCulled=false; o.renderOrder=2; g.add(o); return o.material; });
  yield; const s=[]; for (let i=0;i<700;i++) { const q=rnd(i)*tau, y=.03+.95*rnd(i*3+1), r=Math.sqrt(1-y*y); s.push(Math.cos(q)*r*255,y*255,Math.sin(q)*r*255); } const sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.Float32BufferAttribute(s,3)); const stars=new THREE.Points(sg,new THREE.PointsMaterial({ color:'#e6edff',size:2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false })); stars.frustumCulled=false; g.add(stars);
  const day=new THREE.Color('#ffffff'), night=new THREE.Color('#3a3a9c');
  return { group:g,
    // high: 0 = in het stadion, 1 = tussen de sterren. eye: hoogte van de camera.
    step(t,high,eye) { lights.forEach((m,i)=>m.opacity=.55+.45*Math.sin(t*(.9+i*.23)+i*2.1)); glows.forEach((o,i)=>o.material.opacity=.85+.05*Math.sin(t*.7+i)); sky.color.copy(day).lerp(night,.72*smooth(.2,1,high)); stars.material.opacity=.25+.75*smooth(0,.5,high); dome.position.y=stars.position.y=eye-2-10*high; } };
}
