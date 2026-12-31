// Gebogen vlakken met een kleur per punt, voor veren, vinnen en landschappen.
import * as THREE from 'three';
import { glowTexture } from '../models.js';
import { tau } from './kit.js';

export function surface(cols,rows,point,tint) {
  const pos=[],rgb=[],idx=[],c=new THREE.Color();
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
    const u=i/cols,v=j/rows,p=point(u,v);
    pos.push(...p);
    if(tint) rgb.push(...c.set(tint(u,v,...p)).toArray());
    if(i<cols&&j<rows) {
      const k=j*(cols+1)+i;
      idx.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  if(tint) geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export const paint=(options={})=>new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.72,...options});
export const mix=(a,b,t)=>new THREE.Color(a).lerp(new THREE.Color(b),t);

// Doorsneden loodrecht op de lengteas. De onderkant ligt bij een halve omwenteling.
export function hull(profile,tint,rows=80,sides=48) {
  const line=new THREE.CatmullRomCurve3(profile.map(([x,y,r])=>new THREE.Vector3(x,y,r)));
  const width=new THREE.CatmullRomCurve3(profile.map(([x,y,r,w])=>new THREE.Vector3(x,y,w??r)));
  return surface(sides,rows,(u,v)=>{
    const {x,y,z}=line.getPoint(v);
    return [x,y+z*Math.cos(tau*u),width.getPoint(v).z*Math.sin(tau*u)];
  },tint);
}

export function light(parent,color,x,y,z,size,opacity=.65) {
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));
  sprite.position.set(x,y,z);
  sprite.scale.setScalar(size);
  parent.add(sprite);
  return sprite;
}
