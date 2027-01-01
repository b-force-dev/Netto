/* Het pad van een bordspel: gekleurde straatjes op dik karton, met op elk straatje een huisje. Eén eenheid is één straatje.
   Tot LOOP straatjes is het een ring die steeds golvender wordt, tot een bloem. Wat er dan nog bij komt, vliegt als een lint de tafel af. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { slow } from '../slow.js';
import { lean } from './leanparts.js';
import { smooth } from './diorama.js';
import { tau } from './kit.js';

export const LOOP=200, AIR=2500, PITCH=1.06, WIDE=1.56, THICK=.13, BACK=-4.7;
const mix=(a,b,k)=>a+(b-a)*k, PETALS=7;
/* De ring met n straatjes (ook een half straatje mag). at(u) geeft plek en richting; u loopt van 0 tot 1 over de lengte. */
const TABLE=720, tx=new Float32Array(TABLE+1), tz=new Float32Array(TABLE+1), tl=new Float32Array(TABLE+1);
export function ringOf(n) {
  const wave=.40*smooth(84,188,n), bend=a=>1+wave*Math.cos(PETALS*a+Math.PI); let len=0; for (let i=0; i<=TABLE; i++) { const a=i/TABLE*tau, r=bend(a); tx[i]=Math.sin(a)*r; tz[i]=Math.cos(a)*r; if (i) len+=Math.hypot(tx[i]-tx[i-1],tz[i]-tz[i-1]); tl[i]=len; }
  const R=n*PITCH/len, outer=Math.max(.94,R+WIDE/2), far=wave?R*(1+wave)+WIDE/2:outer, mid=BACK+far; let c=0;
  return { R,outer,far,mid,wave,length:len*R,
    // side: -1 binnenrand, 1 buitenrand
    at(u,side,out) { const want=u*len; if (want<tl[c]) c=0; while (c<TABLE-1&&tl[c+1]<want) c++; const k=(want-tl[c])/Math.max(1e-6,tl[c+1]-tl[c]), x=mix(tx[c],tx[c+1],k), z=mix(tz[c],tz[c+1],k); let dx=tx[c+1]-tx[c], dz=tz[c+1]-tz[c]; const d=Math.hypot(dx,dz); dx/=d; dz/=d; const o=side>0?outer-R:-Math.min(R,WIDE/2), e=mix(-Math.min(R,WIDE/2),outer-R,(side+1)/2); out.x=x*R-dz*e; out.z=z*R+dx*e+mid; out.dx=dx; out.dz=dz; return out; } };
}
/* ---------- het lint door de lucht ---------- */
const FLIGHT=[[-13.4,.15,15.3],[-20,.7,14.6],[-29,3.0,8],[-35,6,-12],[-20,5,-34],[6,2,-42],[34,5,-44],[52,9,-58],[36,7,-76],[0,2,-74],[-38,4,-78],[-66,10,-94],[-44,9,-114],[0,3,-110],[48,5,-114],[86,12,-134],[56,10,-158],[0,4,-152],[-62,6,-158],[-108,14,-182],[-70,12,-210],[0,5,-204],[80,8,-212],[136,18,-240],[90,15,-274],[0,6,-268],[-100,10,-278],[-168,22,-310],[-110,18,-350],[0,8,-344],[124,12,-356],[206,26,-394],[130,22,-440],[0,10,-434],[-160,14,-446],[-250,30,-490],[-150,26,-540],[0,12,-534],[190,16,-548],[300,34,-600]];
export const flight=slow(function*() {
  const c=new THREE.CatmullRomCurve3(FLIGHT.map(p=>V(...p)),false,'centripetal'); c.arcLengthDivisions=1400; c.getLengths(); yield; const P=[], D=[]; for (let i=0; i<=AIR; i++) { const k=Math.min(1,i*PITCH/c.getLength()); P.push(c.getPointAt(k)); D.push(c.getTangentAt(k)); if (i%300===299) yield; }
  // Opzij, en een beetje hellend in de bocht, zoals een achtbaan.
  const S=D.map((d,i)=>{ const a=D[Math.max(0,i-3)], b=D[Math.min(AIR,i+3)], bank=(a.x*b.z-a.z*b.x)*2.0*smooth(0,20,i); return V(-d.z,0,d.x).normalize().multiplyScalar(Math.cos(Math.max(-.6,Math.min(.6,bank)))).add(V(0,Math.sin(Math.max(-.6,Math.min(.6,bank))),0)); }); return { P,D,S,length:c.getLength() }; });
/* Karton met vier banen: bovenkant, twee zijkanten. per: hoeveel stukjes per straatje. */
export function strip(count,per) {
  const rows=count*(per+1), g=new THREE.BufferGeometry(), idx=[]; for (const [n,s] of [['position',3],['normal',3],['vak',3]]) g.setAttribute(n,new THREE.BufferAttribute(new Float32Array(rows*6*s),s));
  for (let i=0; i<count; i++) for (let j=0; j<per; j++) { const a=(i*(per+1)+j)*6, b=a+6; for (const q of [0,2,4]) idx.push(a+q,a+q+1,b+q,a+q+1,b+q+1,b+q); } g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx),1)); g.userData={ per,rows }; return g;
}
const up=V(), a=V(), b=V();
/* Eén dwarsdoorsnede: l binnen, r buiten. tile: nummer van het straatje, u: 0..1 erin. */
export function rib(g,row,l,r,along,tile,u) {
  const P=g.attributes.position.array, N=g.attributes.normal.array, K=g.attributes.vak.array; up.set(r.x-l.x,r.y-l.y,r.z-l.z); const d=up.length()||1; up.multiplyScalar(1/d); a.copy(up); b.copy(along).cross(a); if (b.y<0) b.negate(); b.normalize();
  let o=row*18; const put=(p,y,n,v,i)=>{ const q=o+i*3; P[q]=p.x; P[q+1]=p.y+y; P[q+2]=p.z; N[q]=n.x; N[q+1]=n.y; N[q+2]=n.z; K[q]=tile; K[q+1]=u; K[q+2]=v; };
  put(l,0,b,0,0); put(r,0,b,1,1); up.copy(a); put(r,0,up,2,2); put(r,-THICK,up,2,3); up.negate(); put(l,-THICK,up,2,4); put(l,0,up,2,5);
}

/* ---------- huisjes ---------- : witte muren met een gekleurd dak; het dak krijgt de kleur van de straat. Eerst drie met alles erop, dan drie eenvoudige voor ver weg */
const WALL='#fff6e6', ROOF='#ffffff', DARK='#4b5b78';
const roof=(w,d,y,h)=>{ const a=w/2, b=d/2, P=[[-a,y,b],[a,y,b],[0,y+h,b*.98],[a,y,-b],[-a,y,-b],[0,y+h,-b*.98]], f=[[0,1,2],[3,4,5],[1,3,5],[1,5,2],[4,0,2],[4,2,5]], p=[]; for (const t of f) for (const i of t) p.push(...P[i]); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2)); return g; };
const make=lean({ round:.5 });
export const HOUSES=slow(function*() {
  const out=[]; for (const plain of [false,true]) for (const [w,d,h,r] of [[.54,.50,.40,.34],[.40,.44,.66,.30],[.62,.46,.32,.26]]) { out.push(make((g,{ box,mesh })=>{ box(g,WALL,0,h/2,0,w,h,d); const t=mesh(g,roof(w+.14,d+.12,h-.02,r),ROOF,0,0,0); if (plain) return; box(g,'#e9d6c2',w*.24,h+r*.70,-.06,.09,r*.9,.09); box(g,DARK,-w*.17,.13,d/2,.13,.26,.03); box(g,DARK,w*.20,h*.58,d/2,.14,.14,.03); box(g,DARK,w/2,h*.56,0,.03,.15,.15); box(g,DARK,-w/2,h*.56,0,.03,.15,.15); })); yield; } return out; });
// Een houten pion.
export const PAWN=slow(function*() { return new THREE.LatheGeometry([[0,0],[.25,0],[.27,.05],[.24,.11],[.13,.22],[.095,.40],[.15,.45],[.13,.49],[.09,.51],[.15,.58],[.175,.67],[.15,.77],[.08,.83],[0,.845]].map(([x,y])=>new THREE.Vector2(x,y)),22); });
export const seed=i=>rnd(i*5.13+2);
