// De mobiele telefoon uit 1983: zo groot als een baksteen, met een dikke antenne, in zijn oplader. De wekker ernaast telt de uren van de gok.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { glowTexture } from '../models.js';
import { framing } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { tau } from './kit.js';

// Maten in centimeters.
const SHELL='#efe5d0', EDGE='#d8cbb2', DARK='#2b2a33', GREY='#4a4954';
const SIDE=[[-3.9,.4],[-3.5,0],[3.3,0],[4.2,.7],[4.35,2.9],[3.7,4.3],[2.75,5.4],[2.6,7],[2.6,16.4],[3.0,17.8],[3.35,19],[3.3,21.1],[2.7,22],[-2.9,22],[-3.7,21.4],[-3.9,20.4]];
const phone=()=>bake((g,{ plate,box,disc,rod,ball,lathe,ring })=>{
  const s=(m,k=.35)=>shine(m,k);
  s(plate(g,SHELL,SIDE,4.3,.28)).rotation.y=-Math.PI/2;
  // Donkere naad en achterkant met accu.
  const back=s(plate(g,GREY,[[-4.6,1.4],[-4.2,1],[-1.6,1],[-1.6,20.4],[-4.2,20.4],[-4.6,20]],4.45,.26)); back.rotation.y=-Math.PI/2;
  box(g,DARK,0,10.6,-1.55,4.98,19.8,.16,.05);
  for (let i=0;i<9;i++) for (const x of [-1,1]) box(g,DARK,x*2.5,8.2+i*.62,-3.1,.06,.24,1.7,.02);
  // Luisterdeel, scherm en toetsen.
  s(box(g,EDGE,0,20,3.42,3.4,2.3,.3,.14)); for (let i=0;i<5;i++) box(g,DARK,0,19.25+i*.38,3.58,2.2-.36*Math.abs(i-2),.15,.05,.03);
  s(box(g,'#1c1118',0,16.2,2.98,3.7,1.5,.3,.12),1);
  box(g,DARK,0,10.4,2.86,3.95,10.3,.16,.12);
  for (let r=0;r<7;r++) for (let c=0;c<3;c++) {
    const low=r<3, m=s(box(g,low?'#8b8792':'#f7f0e2',(c-1)*1.26,6.1+r*1.44,3.02,1.02,low?.78:1.02,.34,.14),.5);
    m.position.z+=.02; box(g,low?SHELL:DARK,(c-1)*1.26,6.1+r*1.44,3.22,.34,.1,.03,.01);
  }
  for (let i=0;i<4;i++) box(g,DARK,0,1.7+i*.42,4.62-.03*i,1.5,.15,.05,.03);
  // Dikke rubberen antenne.
  lathe(g,GREY,[[0,22.1],[1.02,22.1],[1.06,22.9],[.94,23.1],[.92,23.7],[0,23.7]],28).position.set(1.15,0,-1.7);
  s(lathe(g,DARK,[[.84,23.6],[.82,25],[.7,33.4],[.62,34.1],[.36,34.6],[0,34.7]],28),.3).position.set(1.15,0,-1.7);
  for (let i=0;i<4;i++) ring(g,GREY,1.15,24+i*.42,-1.7,.83,.07).rotation.x=Math.PI/2;
});
const dock=()=>bake((g,{ plate,box,ball,curve,disc })=>{
  const s=(m,k=.3)=>shine(m,k);
  s(plate(g,'#393743',[[-7.2,.2],[7.6,.2],[7.6,1.5],[6.2,3.1],[5.5,3.2],[5.5,1.2],[-5.4,1.2],[-5.4,7.4],[-6.2,7.6],[-7.2,6.6]],9.6,.3)).rotation.y=-Math.PI/2;
  for (const x of [-1,1]) s(plate(g,'#454350',[[-7,.4],[7,.4],[6.2,2.7],[-1.8,4.6],[-6.6,6.6]],2.0,.24)).rotation.y=-Math.PI/2, g.children.at(-1).position.x=x*3.95;
  box(g,'#23222a',0,.1,0,9.2,.3,14,.1);
  s(box(g,'#23222a',0,1.45,6.95,4.6,.9,.2,.08)).rotation.x=-.86;
  curve(g,'#23222a',[[0,1,-7.3],[.4,.45,-9.4],[-3.2,.32,-11.2],[-7.4,.32,-9.2],[-11.5,.32,-10.4],[-16.5,.32,-7.6]],.32);
});
// Een wekker op een voet met een lichtbalkje: de wijzers en het balkje tellen de uren van de gok.
const ROUND=15.2, FACE=4.1;
const alarm=()=>bake((g,{ disc,ring,ball,box,rod,group })=>{
  const s=(m,k=.6)=>shine(m,k), flat=m=>{ m.rotation.x=Math.PI/2; return m; };
  s(box(g,'#2f7f7b',0,3.1,0,18.5,6.2,8.6,1)); box(g,'#1c1822',0,3.1,4.32,16.4,4.5,.2,.3); for (const x of [-7,7]) box(g,'#23222a',x,.1,0,2.4,.4,7,.1);
  s(flat(disc(g,'#3f9a94',0,ROUND,0,7.9,6.4,7.9,56))); s(ring(g,'#e9c46a',0,ROUND,3.3,7.5,.55),.8); flat(disc(g,'#fff6e2',0,ROUND,3.35,7.2,.3,7.2,56));
  for (let i=0;i<12;i++) { const a=i/12*tau, m=box(g,DARK,Math.sin(a)*6.1,ROUND+Math.cos(a)*6.1,3.56,i%3?.3:.6,i%3?.9:1.5,.12); m.rotation.z=-a; }
  for (const q of [-1,1]) { s(rod(g,'#e9c46a',[q*3.6,ROUND+6.6,0],[q*4.9,ROUND+9,0],.4),.8); const b=group(g,q*4.9,ROUND+8.8,0); b.rotation.z=-q*.5; s(ball(b,'#e9c46a',0,.4,0,3,1.9,3),.85); s(ball(b,'#c99b3f',0,2.4,0,.5),.8); s(rod(g,'#e9c46a',[q*4,ROUND-6.4,0],[q*5,6,0],.55),.8); }
  s(rod(g,'#c99b3f',[0,ROUND+7.4,0],[0,ROUND+10,0],.35),.8); s(ball(g,'#c99b3f',0,ROUND+10.2,0,1.1,.8,.8),.8);
});
function readout() {
  const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=768; c.height=200;
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8; let shown;
  return { map,show(n) {
    const text=n?n.toLocaleString('en-US',{ useGrouping:'always' }):'?', word=n===1?'HOUR':'HOURS', key=text+word; if (key===shown) return; shown=key;
    x.fillStyle='#1c1822'; x.fillRect(0,0,768,200); x.textBaseline='middle'; x.textAlign='left'; let size=170, a, b;
    do { size-=6; x.font=size+'px "Archivo Black",sans-serif'; a=x.measureText(text).width; x.font=size*.52+'px "Archivo Black",sans-serif'; b=x.measureText(word).width; } while (a+b+34>720);
    const from=(768-a-b-34)/2; x.fillStyle='#ffb648'; x.fillText(word,from+a+34,104+size*.13); x.font=size+'px "Archivo Black",sans-serif'; x.fillText(text,from,104); map.needsUpdate=true;
  } };
}
export function brick(root,kit) {
  mood(root,{ sky:1.45,key:2.9,rim:2.6,keyColor:'#fff0d6' });
  const dir=[-2.7,2.9,10], all=kit.group(root), frame=framing(all,dir,7.3,7.2), skin=matte();
  const set=kit.group(all), handset=kit.group(set,0,1.35,-.6);
  set.rotation.y=-.06; handset.rotation.x=-.1; kit.mesh(handset,phone(),skin); kit.mesh(set,dock(),skin);
  // Rode cijferstreepjes en een laadlampje dat rustig ademt.
  const red=new THREE.MeshBasicMaterial({ color:'#ff5a3c' }), lamp=new THREE.MeshBasicMaterial({ color:'#ff6a3d' });
  const screen=kit.group(handset,0,16.2,3.15);
  for (let i=0;i<7;i++) kit.mesh(screen,new THREE.BoxGeometry(.3,.12,.02),red,(i-3)*.46,0,0);
  kit.mesh(set,new THREE.SphereGeometry(.3,14,10),lamp,3.5,2.25,6.75);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#ff6a3d',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false })); glow.position.set(3.5,2.4,7.3); set.add(glow);
  blot(all,10.5,12.5,'#3a0716',.75,.02);
  const clock=kit.group(all,18.6,0,-1.2), hours=readout(); clock.rotation.y=-.3; kit.mesh(clock,alarm(),matte({ roughness:.5 })); blot(clock,11,7,'#3a0716',.7,.02);
  kit.mesh(clock,new THREE.PlaneGeometry(15.8,FACE),new THREE.MeshBasicMaterial({ map:hours.map,toneMapped:false }),0,3.1,4.45);
  const hands=[[3.6,.75,3.62],[5.5,.5,3.78]].map(([l,w,z])=>{ const h=kit.group(clock,0,ROUND,z); kit.box(h,DARK,0,l/2-.5,0,w,l+1,.12,.05); return h; }); kit.ball(clock,'#e9c46a',0,ROUND,3.85,.6,.6,.25);
  frame([[-8,28.5,0,36,-8,8]]);
  let want=0, now=0;
  return {
    height:7.8,width:7,dir,look:[0,0,0],halo:'#ffa37a',
    // Hooguit een halve dag draaien om bij het nieuwe uur te komen.
    set(n) { hours.show(n); want=n; now=Math.max(n-12,Math.min(n+12,now)); },
    update(t,dt) {
      const beat=.5+.5*Math.sin(t*1.9);
      lamp.color.setRGB(1,.28+.3*beat,.12+.14*beat); glow.scale.setScalar(3+2.6*beat); red.color.setRGB(1,.2+.16*beat,.12);
      now+=(want-now)*glide(dt,5); if (Math.abs(want-now)<.004) now=want;
      hands[0].rotation.z=-(now%12)/12*tau; hands[1].rotation.z=-(now%1)*tau;
    },
  };
}
