/* Dezelfde bouwstenen als kit.js, maar met minder vlakken: een doos met ronde randen kost er 108 in plaats van 300, en kleine onderdelen krijgen een gewone doos.
   Gebruik: const bake=lean({ round:.1 }), en dan bouwen zoals altijd. */
import * as THREE from 'three';
import { V } from '../worlds.js';
import { bake } from '../craft.js';

const cache=new Map(), once=(key,make)=>{ if (!cache.has(key)) cache.set(key,make()); return cache.get(key); };
function soft(w,h,d,radius) {
  const g=new THREE.BoxGeometry(1,1,1,3,3,3), P=g.attributes.position, N=g.attributes.normal, r=Math.min(radius,w/2,h/2,d/2), n=V(), edge=c=>Math.abs(c)>.4?Math.sign(c):0;
  for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i); n.set(edge(x),edge(y),edge(z)).normalize(); P.setXYZ(i,Math.sign(x)*(w/2-r)+n.x*r,Math.sign(y)*(h/2-r)+n.y*r,Math.sign(z)*(d/2-r)+n.z*r); N.setXYZ(i,n.x,n.y,n.z); }
  return g;
}
/* Eén vorm met twee stukken: a punten om te zien, de n punten daarna alleen voor de schaduw. */
export const size=g=>(g.index??g.attributes.position).count;
export const casting=(m,a,from=a,n=size(m.geometry)-from)=>{ const g=m.geometry; g.setDrawRange(0,a); m.onBeforeShadow=()=>g.setDrawRange(from,n); m.onAfterShadow=()=>g.setDrawRange(0,a); return m; };
/* round: dozen waarvan de kleinste maat kleiner is dan dit krijgen scherpe randen. */
export const lean=({ round=.1,ball=[18,12,10,7],rod=7,ring=[6,26],tube=5 }={})=>(build,extra)=>bake((g,T)=>build(g,{ ...T,
  box:(p,c,x,y,z,w,h,d,r=0)=>T.mesh(p,once(['b',w,h,d,r&&Math.min(w,h,d)>=round?r:0].join('/'),()=>r&&Math.min(w,h,d)>=round?soft(w,h,d,r):new THREE.BoxGeometry(w,h,d)),c,x,y,z),
  ball:(p,c,x,y,z,a,b=a,e=a)=>{ const k=Math.max(a,b,e)<.22?2:0, m=T.mesh(p,once('s'+ball[k]+'/'+ball[k+1],()=>new THREE.SphereGeometry(1,ball[k],ball[k+1])),c,x,y,z); m.scale.set(a,b,e); return m; },
  ring:(p,c,x,y,z,r,t)=>T.mesh(p,once(['r',r,t,...ring].join('/'),()=>new THREE.TorusGeometry(r,t,...ring)),c,x,y,z),
  rod:(p,c,a,b,r=.04)=>{ const m=T.rod(p,c,a,b,r); m.geometry=once('k'+rod,()=>new THREE.CylinderGeometry(1,1,1,rod)); return m; },
  curve:(p,c,pts,r=.04,loop=false)=>T.mesh(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q=>V(...q)),loop),Math.max(8,pts.length*3),r,tube,loop),c) }),extra);
