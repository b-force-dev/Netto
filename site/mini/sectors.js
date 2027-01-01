/* Grote vlakken en zwermen in vakken knippen, zodat three vakken buiten beeld overslaat. Het beeld blijft precies gelijk.
   where(x,z) zegt in welk vak een plek valt, in de maten van de vorm zelf; room is speling voor wat in de shader nog beweegt. */
import * as THREE from 'three';

export const squares=size=>(x,z)=>Math.floor(x/size)+','+Math.floor(z/size);
// Taartpunten om het midden, in ringen die naar buiten toe breder worden.
export const slicesOf=(n,grow=2)=>(x,z)=>Math.floor((Math.atan2(x,z)/Math.PI+1)*.5*n)+','+Math.floor(Math.log(Math.hypot(x,z)+1)/Math.log(grow));

const known=new WeakMap(), box=new THREE.Box3(), v=new THREE.Vector3();
function cut(geo,where,room) { // dezelfde vorm hoeft maar één keer geknipt
  if (known.has(geo)) return known.get(geo);
  const P=geo.attributes.position, I=geo.index?.array, n=I?I.length:P.count, bins=new Map(), X=P.array;
  for (let i=0; i<n; i+=3) { const a=I?I[i]:i, b=I?I[i+1]:i+1, c=I?I[i+2]:i+2, key=where((X[a*3]+X[b*3]+X[c*3])/3,(X[a*3+2]+X[b*3+2]+X[c*3+2])/3); let L=bins.get(key); if (!L) bins.set(key,L=[]); L.push(a,b,c); }
  const made=[...bins.values()].map(L=>{ const g=new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k,geo.attributes[k]); g.setIndex(L); box.makeEmpty(); for (const i of L) box.expandByPoint(v.fromBufferAttribute(P,i)); g.boundingBox=box.clone(); g.boundingSphere=box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius+=room; return g; });
  known.set(geo,made); return made;
}
const swap=(mesh,parts)=>{ const all=new THREE.Group(); all.position.copy(mesh.position); all.quaternion.copy(mesh.quaternion); all.scale.copy(mesh.scale); all.visible=mesh.visible;
  for (const m of parts) { m.castShadow=mesh.castShadow; m.receiveShadow=mesh.receiveShadow; m.renderOrder=mesh.renderOrder; m.customDepthMaterial=mesh.customDepthMaterial; m.frustumCulled=true; all.add(m); } mesh.parent?.add(all); mesh.removeFromParent(); return all; };

// Een stil vlak: geeft een groep terug die op de plek van mesh komt.
export const sectors=(mesh,where,room=0,make=(g,m)=>new THREE.Mesh(g,m))=>swap(mesh,cut(mesh.geometry,where,room).map(g=>make(g,mesh.material)));
// Een zwerm die niet meer verandert. Eigen gegevens per exemplaar gaan mee.
export function herds(mesh,where,room=0) {
  const M=mesh.instanceMatrix.array, bins=new Map(); for (let i=0; i<mesh.count; i++) { const key=where(M[i*16+12],M[i*16+14]); let L=bins.get(key); if (!L) bins.set(key,L=[]); L.push(i); }
  const some=(a,L)=>{ const s=a.itemSize, out=new a.array.constructor(L.length*s); L.forEach((i,k)=>out.set(a.array.subarray(i*s,i*s+s),k*s)); return new THREE.InstancedBufferAttribute(out,s,a.normalized); };
  const own=Object.values(mesh.geometry.attributes).some(a=>a.isInstancedBufferAttribute);
  return swap(mesh,[...bins.values()].map(L=>{ let g=mesh.geometry; if (own) { g=new THREE.BufferGeometry(); g.setIndex(mesh.geometry.index); for (const [k,a] of Object.entries(mesh.geometry.attributes)) g.setAttribute(k,a.isInstancedBufferAttribute?some(a,L):a); }
    const m=new THREE.InstancedMesh(g,mesh.material,L.length); m.instanceMatrix=some(mesh.instanceMatrix,L); if (mesh.instanceColor) m.instanceColor=some(mesh.instanceColor,L); m.computeBoundingSphere(); m.boundingSphere.radius+=room; return m; }));
}
/* Voor vormen in echte meters, die hun shader zelf op schaal zet (positie*unit+origin): de groep doet dezelfde maten na, alleen om te kunnen knippen.
   only: welke assen van origin meetellen, bijvoorbeeld (0,1,0). */
export function real(group,u,only=null) { group.updateMatrixWorld=function(force) { this.scale.setScalar(u.unit.value); this.position.copy(u.origin.value); if (only) this.position.multiply(only); THREE.Group.prototype.updateMatrixWorld.call(this,force); }; return group; }
