// Kleine 3D-modellen in meters van het eigen lokale assenstelsel, met de voorkant naar +z.
import * as THREE from 'three';
import { V } from '../worlds.js';
import { merge } from '../models.js';

export const tau = 2 * Math.PI;
export const compact = (value, scale) => value / (value + scale);

// De zes zijden hebben extra randen. Rond alleen de hoeken af, ook bij heel platte dozen.
function rounded(w, h, d, radius) {
  const shape = new THREE.BoxGeometry(1,1,1,5,5,5);
  const position = shape.attributes.position, normal = shape.attributes.normal;
  const r = Math.min(radius, w/2, h/2, d/2);
  const bevel = c => Math.sign(c)*Math.max(0, Math.abs(c)*5-.51);
  const size = V(w/2-r,h/2-r,d/2-r), p = V(), n = V();
  for (let i=0; i<position.count; i++) {
    p.fromBufferAttribute(position,i);
    n.set(bevel(p.x),bevel(p.y),bevel(p.z)).normalize();
    p.set(Math.sign(p.x),Math.sign(p.y),Math.sign(p.z)).multiply(size).addScaledVector(n,r);
    position.setXYZ(i,p.x,p.y,p.z);
    normal.setXYZ(i,n.x,n.y,n.z);
  }
  return shape;
}

export function tools() {
  const cache = new Map(), paints = new Map();
  function geometry(id, build) {
    if (!cache.has(id)) cache.set(id, build());
    return cache.get(id);
  }
  function paint(value) {
    if (value?.isMaterial) return value;
    if (!paints.has(value)) paints.set(value,new THREE.MeshStandardMaterial({ color:value, roughness:.74 }));
    return paints.get(value);
  }
  const flat = color => new THREE.MeshBasicMaterial({ color });
  const gloss = (color, shine = 64) => new THREE.MeshPhongMaterial({ color, shininess:shine, specular:'#9daabd' });
  function place(parent, obj, x=0, y=0, z=0) {
    obj.position.set(x,y,z);
    parent.add(obj);
    return obj;
  }
  const group = (parent,...p) => place(parent,new THREE.Group(),...p);
  const mesh = (parent, geo, color, ...p) => place(parent,new THREE.Mesh(geo,paint(color)),...p);
  function box(parent,color,x,y,z,w,h,d,r=0) {
    const geo = geometry([w,h,d,r].join('/'), () => r ? rounded(w,h,d,r) : new THREE.BoxGeometry(w,h,d));
    return mesh(parent,geo,color,x,y,z);
  }
  function ball(parent,color,x,y,z,rx,ry=rx,rz=rx) {
    const segments = Math.max(rx,ry,rz) < .22 ? 12 : 24;
    const m = mesh(parent,geometry('sphere'+segments,()=>new THREE.SphereGeometry(1,segments,segments*2/3)),color,x,y,z);
    m.scale.set(rx,ry,rz);
    return m;
  }
  function disc(parent,color,x,y,z,r,h,top=r,sides=32) {
    const geo = geometry(['disc',r,h,top,sides].join('/'),()=>new THREE.CylinderGeometry(top,r,h,sides));
    return mesh(parent,geo,color,x,y,z);
  }
  function ring(parent,color,x,y,z,r,t) {
    return mesh(parent,geometry(['ring',r,t].join('/'),()=>new THREE.TorusGeometry(r,t,8,48)),color,x,y,z);
  }
  function rod(parent,color,a,b,r=.04) {
    const delta=V(...b).sub(V(...a));
    const m=mesh(parent,geometry('rod',()=>new THREE.CylinderGeometry(1,1,1,10)),color);
    m.position.set(...a).addScaledVector(delta,.5);
    m.scale.set(r,delta.length(),r);
    m.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());
    return m;
  }
  function curve(parent,color,points,r=.04,loop=false) {
    const line=new THREE.CatmullRomCurve3(points.map(p=>V(...p)),loop);
    return mesh(parent,new THREE.TubeGeometry(line,Math.max(12,points.length*5),r,7,loop),color);
  }
  function plate(parent,color,points,thick=.09,edge=.025) {
    const shape=new THREE.Shape(points.map(p=>new THREE.Vector2(...p)));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:edge>0,bevelSize:edge,bevelThickness:edge,bevelSegments:2});
    geo.translate(0,0,-thick/2);
    return mesh(parent,geo,color);
  }

  // Voeg vaste, matte onderdelen samen vóór de eerste render.
  const matte = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.74});
  function solid(parent) {
    const list = [];
    function collect(node,frame) {
      node.updateMatrix();
      const local = new THREE.Matrix4().multiplyMatrices(frame,node.matrix);
      if (node.isMesh) list.push([node.geometry.clone().applyMatrix4(local), node.material.color]);
      for (const child of node.children) collect(child,local);
    }
    const origin = new THREE.Matrix4();
    for (const child of parent.children) collect(child,origin);
    parent.clear();
    if (list.length) mesh(parent,merge(list),matte);
    return parent;
  }
  function lathe(parent,color,profile,sides=48) {
    const points = profile.map(([x,y])=>new THREE.Vector2(x,y));
    return mesh(parent,new THREE.LatheGeometry(points,sides),color);
  }

  // Gelijke voorwerpen delen één tekenopdracht, ook als het er honderden zijn.
  function batch(parent,geo,color,capacity) {
    const m=place(parent,new THREE.InstancedMesh(geo,paint(color),capacity));
    m.count=0;
    m.frustumCulled=false;
    const o=new THREE.Object3D(), tint=new THREE.Color();
    return {
      mesh:m,
      update(count, pose) {
        m.count=Math.min(capacity,count);
        for(let i=0;i<m.count;i++) {
          o.position.set(0,0,0);
          o.rotation.set(0,0,0);
          o.scale.setScalar(1);
          const shade=pose(o,i);
          if(shade) m.setColorAt(i,tint.set(shade));
          o.updateMatrix();
          m.setMatrixAt(i,o.matrix);
        }
        m.instanceMatrix.needsUpdate=true;
        if(m.instanceColor) m.instanceColor.needsUpdate=true;
      },
    };
  }
  function clouds(parent, color, positions) {
    const life=positions.map(([x,y,z,s],i)=>{
      const cloud=group(parent,x,y,z);
      cloud.scale.setScalar(s);
      for(const [x,y,r] of [[-.66,-.05,.44],[-.18,.08,.67],[.42,.03,.48],[.75,-.09,.27]]) {
        ball(cloud,color,x,y,0,r,r*.75,r*.8);
      }
      solid(cloud);
      return t=>{cloud.position.x=x+Math.sin(t*.25+i)*.26;};
    });
    return t=>life.forEach(fn=>fn(t));
  }
  // Een klein rekenteken als reliëf, met de voorkant naar +z. Alleen voor het startscherm.
  function sign(parent,color,mark,x,y,z,size,deep=size*.2) {
    const g=group(parent,x,y,z), w=size*.22;
    const bar=(dy,turn)=>{ box(g,color,0,dy,0,size,w,deep,w*.2).rotation.z=turn; };
    if (mark==='=') { bar(size*.21,0); bar(-size*.21,0); }
    else if (mark==='×') { bar(0,Math.PI/4); bar(0,-Math.PI/4); }
    else {
      bar(0,0);
      if (mark==='+') bar(0,Math.PI/2);
      if (mark==='÷') for (const s of [-1,1]) ball(g,color,0,s*size*.33,0,w*.62,w*.62,deep/2);
    }
    return g;
  }
  return { sign,group,mesh,ball,box,disc,ring,rod,curve,plate,flat,gloss,batch,clouds,solid,lathe };
}
