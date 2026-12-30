// De mobiele telefoon uit 1983: zo groot als een baksteen, met een dikke antenne, in zijn oplader. Elk uur wachten kost een kop koffie.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { glowTexture } from '../models.js';
import { rnd } from '../worlds.js';
import { follow, framing } from './diorama.js';
import { tamed } from './flow.js';
import { mood } from './growth.js';
import { tau } from './kit.js';

// Maten in centimeters.
const SHELL='#efe5d0', EDGE='#d8cbb2', DARK='#2b2a33', GREY='#4a4954', MOST=560;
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
const mug=()=>bake((g,{ lathe,mesh })=>{
  const s=m=>shine(m,.5);
  s(lathe(g,'#ffffff',[[0,.12],[2.5,.0],[2.9,.35],[3.55,1.3],[3.75,3],[3.75,7.1],[3.62,7.25],[3.45,7.1],[3.4,5.6]],18));
  s(lathe(g,'#6a4630',[[3.42,5.9],[0,5.9]],18));
  s(mesh(g,new THREE.TorusGeometry(1.75,.42,6,16,Math.PI*1.3).rotateZ(-Math.PI*.65),'#ffffff',4.15,3.9,0)).scale.set(.95,1.05,1);
});
const TINTS=['#e8a63a','#3f9a94','#f4e6cd','#c9683a','#8a4b3a'];
// Kopjes staan in torens rond de telefoon; voor het toestel blijft het vrij.
const spots=[];
{
  const towers=[];
  for (let i=0;i<900&&towers.length<150;i++) {
    const a=i*2.399963+2.2, r=5.2*Math.sqrt(i+.5), x=12.4+Math.sin(a)*r, z=-1.5+Math.cos(a)*r*.95;
    if (x<9.8&&z>-12.5||z>12) continue; // rond en voor het toestel blijft het vrij
    if (towers.some(q=>Math.hypot(q[0]-x,q[1]-z)<9.1)) continue;
    towers.push([x,z,i]);
  }
  towers.forEach(([x,z,s],k)=>{ for (let l=0;l<24;l++) spots.push([Math.hypot(x-12.4,z+1.5)*.95+l*5.2+rnd(s)*3,x,z,l,s]); });
  spots.sort((a,b)=>a[0]-b[0]); spots.length=Math.min(spots.length,MOST);
}
export function brick(root,kit) {
  mood(root,{ sky:1.45,key:2.9,rim:2.6,keyColor:'#fff0d6' });
  const dir=[-2.7,2.9,10], all=kit.group(root), frame=framing(all,dir,7.3,7.2), walk=follow(8), skin=matte();
  const set=kit.group(all), handset=kit.group(set,0,1.35,-.6);
  set.rotation.y=-.06; handset.rotation.x=-.1; kit.mesh(handset,phone(),skin); kit.mesh(set,dock(),skin);
  // Rode cijferstreepjes en een laadlampje dat rustig ademt.
  const red=new THREE.MeshBasicMaterial({ color:'#ff5a3c' }), lamp=new THREE.MeshBasicMaterial({ color:'#ff6a3d' });
  const screen=kit.group(handset,0,16.2,3.15);
  for (let i=0;i<7;i++) kit.mesh(screen,new THREE.BoxGeometry(.3,.12,.02),red,(i-3)*.46,0,0);
  kit.mesh(set,new THREE.SphereGeometry(.3,14,10),lamp,3.5,2.25,6.75);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#ff6a3d',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false })); glow.position.set(3.5,2.4,7.3); set.add(glow);
  blot(all,10.5,12.5,'#3a0716',.75,.02);
  const cups=kit.batch(all,mug(),matte({ roughness:.55 }),MOST), dark=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:glowTexture(),color:'#3a0716',transparent:true,opacity:.75,depthWrite:false }),160);
  dark.count=0; dark.frustumCulled=false; dark.renderOrder=1; all.add(dark);
  const o=new THREE.Object3D(); let drawn=-1;
  return {
    height:7.8,width:6.6,dir,look:[0,0,0],halo:'#ffa37a',
    set(n) { walk.set(n?tamed(n,150,MOST):0); },
    update(t,dt) {
      const now=walk.step(dt), count=Math.ceil(now-1e-6), beat=.5+.5*Math.sin(t*1.9);
      lamp.color.setRGB(1,.28+.3*beat,.12+.14*beat); glow.scale.setScalar(3+2.6*beat); red.color.setRGB(1,.2+.16*beat,.12);
      if (now===drawn) return;
      drawn=now;
      let l=-9, r=9, back=-9, front=9, top=36, floor=0;
      cups.update(count,(o,i)=>{
        const [,x,z,k,s]=spots[i], pop=i===count-1?Math.max(.05,Math.min(1,now-i)):1;
        o.position.set(x+Math.sin(k*.9+s)*.12*k**.7,k*6.05+(1-pop)*5,z+Math.cos(k*1.1+s)*.12*k**.7); o.rotation.y=s*1.7+k*2.1; o.scale.setScalar(pop);
        l=Math.min(l,x-4); r=Math.max(r,x+4); back=Math.min(back,z-4); front=Math.max(front,z+4); top=Math.max(top,k*6.05+8);
        if (!k) { const q=floor++; if (q<160) { const p=dark; o.updateMatrix(); const m=new THREE.Matrix4().makeScale(6.4,1,6.4).setPosition(x,.05,z); p.setMatrixAt(q,m); } }
        return TINTS[(s*3+k*2)%5];
      });
      dark.count=Math.min(160,floor); dark.instanceMatrix.needsUpdate=true;
      frame(count?[[-6,8,0,36,-7,7],[l*.9,r*.9,0,top,back*.8,front]]:[[-8,8,0,36,-8,8]]);
    },
  };
}
