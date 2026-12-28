import * as THREE from 'three';
import { compare } from './compare.js';

// Leonardo da Vinci, Mona Lisa (rechtenvrij), foto C2RMF via Wikimedia Commons. Laden vóór het model, zodat de lijst nooit leeg is.
const photo = await new THREE.TextureLoader().loadAsync(new URL('../pics/mona-lisa.webp', import.meta.url).href).catch(() => null);
if (photo) { photo.colorSpace = THREE.SRGBColorSpace; photo.anisotropy = 8; }
const W = 2.45, H = W * 77 / 53;

function painting(art,{box,ball,mesh}) {
  const gold='#d9982f',bright='#ffd982',umber='#5d3420';
  box(art,umber,0,0,-.09,W+.62,H+.62,.2,.05);
  // Een trapvormig profiel van buiten naar binnen, zodat het licht er langs valt.
  for (const [out,wide,z,deep,color] of [[.31,.13,.06,.26,gold],[.2,.16,.03,.2,'#b87420'],[.075,.09,.05,.22,bright]]) {
    for (const s of [-1,1]) {
      box(art,color,s*(W/2+out-wide/2),0,z,wide,H+out*2,deep,.035);
      box(art,color,0,s*(H/2+out-wide/2),z,W+out*2-wide,wide,deep,.035);
    }
  }
  for (const s of [-1,1]) for (const r of [-1,1]) {
    const corner=box(art,bright,s*(W/2+.17),r*(H/2+.17),.15,.25,.25,.13,.04);
    corner.rotation.z=Math.PI/4;
    ball(art,gold,s*(W/2+.17),r*(H/2+.17),.22,.07);
  }
  const canvas=mesh(art,new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial(photo ? { map:photo } : { color:'#6b5a35' }),0,0,.03);
  canvas.castShadow=canvas.receiveShadow=false;
}

// De maat in de vraag is die van het schilderij zelf, zonder de lijst.
const panel = (root,kit,axis) => compare(root,kit,art=>{
  painting(art,kit);
  art.rotation.y=-.12;
},{axis,halo:'#ffc096',tilt:.9,unit:axis === 'y' ? H : W});

export const panelHeight = (root,kit) => panel(root,kit,'y');
export const gallery = (root,kit) => panel(root,kit,'x');
