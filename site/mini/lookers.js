// Een kluitje museumbezoekers dat zich vooroverbuigt om iets heel kleins te bekijken, op de rug gezien. Maten in decimeters: de nek ligt op nul, ze kijken naar -z.
import * as THREE from 'three';
import { Clay, noise } from '../clay.js';
import { slow } from '../slow.js';

const strands=(f,k)=>(x,y,z)=>Math.sin(x*f+4*noise(x*1.3,y*.7,z*1.3)+y*2)*.022*k+(noise(x*3,y*1.2,z*3)-.5)*.05*k;
/* hair: [soort, kleur]. Alles boven de kraag is hoofd; de jas loopt schuin naar beneden de kijker tegemoet. */
function bust({ coat,collar,skin,hair,style,seed }) {
  const b=new Clay(coat,.55); b.limb([-1.35,-.72,.42],[1.35,-.72,.42],.72,.72,{ k:.7 }).limb([0,-.7,.45],[0,-3.4,1.7],1.12,1.42,{ k:.8 }).limb([-.6,-3.2,1.6],[-.5,-6.4,3.4],1.30,1.34,{ both:true,k:.6 })
    .limb([1.72,-.86,.38],[2.42,-3.3,.55],.60,.50,{ both:true,k:.32 }).limb([2.42,-3.3,.55],[1.75,-5.4,-.8],.50,.42,{ both:true,k:.2 })
    .tube([[-.74,.02,-.06],[-.55,.22,.42],[0,.28,.62],[.55,.22,.42],[.74,.02,-.06]],[.24,.27,.29,.27,.24],{ c:collar,k:.10,edge:.05 }).limb([0,-.75,1.45],[0,-3.4,2.98],.05,.05,{ c:collar,k:.22,edge:.03 })
    .rough((x,y,z)=>(noise(x*.8+seed,y*.55,z*.8)-.5)*.26*(y<-.4?1:0)+.05*Math.sin(y*5+3*noise(x*1.1,y*.4,seed))*(Math.abs(x)>1.8?1:0));
  const h=new Clay(skin,.16), H={ c:hair,k:.10,edge:.05 }; h.limb([0,-.25,.12],[0,.95,-.42],.50,.47).ball([0,1.72,-.72],[.74,.94,.92]).ball([0,1.18,-1.12],[.52,.48,.52],{ k:.3 }).ball([.76,1.56,-.70],[.11,.27,.19],{ both:true,k:.07,rot:[.2,.35,0] }).ball([.78,1.55,-.66],[.05,.15,.10],{ both:true,cut:true,k:.05 });
  if (style==='kort') h.ball([0,1.98,-.66],[.82,.80,.94],H).ball([0,1.42,-.16],[.60,.62,.42],{ ...H,k:.2 });
  if (style==='kaal') h.ball([0,1.42,-.40],[.80,.42,.66],H).ball([.62,1.60,-.42],[.22,.42,.42],{ ...H,both:true });
  if (style==='knot') h.ball([0,1.90,-.66],[.83,.86,.96],H).ball([0,1.42,-.20],[.64,.60,.50],{ ...H,k:.2 }).ball([0,2.36,.18],[.50,.46,.46],{ ...H,k:.05 }).tube([[-.42,2.10,0],[0,1.98,.06],[.42,2.10,0]],[.10,.10,.10],{ c:collar,k:.05,edge:.03 }).rough((x,y,z)=>z>-1&&y>1?strands(7,1.4)(x,y+Math.hypot(x,z)*2,z):0);
  if (style==='lang') h.ball([0,1.90,-.62],[.86,.88,.98],H).limb([0,1.7,-.12],[0,-1.3,1.05],.80,.86,{ ...H,k:.35 }).limb([.5,1.3,-.2],[.62,-1.5,1.0],.42,.46,{ ...H,both:true,k:.3 }).rough((x,y,z)=>z>-1?strands(6,2.2)(x,y*.25,z):0);
  if (style==='krul') { h.ball([0,1.92,-.58],[1.02,1.0,1.08],H).rough((x,y,z)=>y>1.0&&z>-1.15?(noise(x*5.2,y*5.2,z*5.2)-.45)*.30:0); }
  if (style==='baret') h.ball([0,1.62,-.42],[.80,.62,.72],H).ball([.12,2.34,-.62],[1.12,.36,1.10],{ c:collar,k:.06,edge:.03,rot:[-.24,0,-.16] }).ball([.10,2.74,-.52],[.08,.12,.08],{ c:collar,k:.04 });
  // Haar en stof krijgen in het materiaal hun eigen draad: 2 is haar, 4 is stof.
  const mark=(g,test,v)=>{ const c=g.attributes.color, a=g.attributes.aGloss?.array||new Float32Array(c.count); for (let i=0; i<c.count; i++) if (test(c.getX(i),c.getY(i),c.getZ(i))) a[i]=v; g.setAttribute('aGloss',new THREE.BufferAttribute(a,1)); return g; }, tone=new THREE.Color(hair), like=(r,g,b)=>{ const k=(r+g+b)/Math.max(1e-4,tone.r+tone.g+tone.b); return Math.abs(r-tone.r*k)+Math.abs(g-tone.g*k)+Math.abs(b-tone.b*k)<.10*(r+g+b); };
  return [mark(b.build({ cell:.17,box:[-3.4,-7.2,-1.6,3.4,.75,5],shade:.75 }),()=>true,4),mark(h.build({ cell:.075,box:[-1.3,-1.6,-2.0,1.3,3.1,1.6],shade:.75 }),like,2.3)];
}
const CAST=[ { coat:'#c9584a',collar:'#f0d9b8',skin:'#d9a07a',hair:'#3a241c',style:'knot',seed:1 },{ coat:'#3f5f86',collar:'#e7ddc8',skin:'#e6b892',hair:'#a9a29a',style:'kaal',seed:4 },{ coat:'#d9a441',collar:'#38506b',skin:'#8a5a3e',hair:'#1d1513',style:'krul',seed:8 },
  { coat:'#5f8267',collar:'#b23c34',skin:'#e2ae88',hair:'#7a4a28',style:'baret',seed:12 },{ coat:'#8a6fa8',collar:'#efe4d2',skin:'#e9bd9a',hair:'#c98f45',style:'lang',seed:17 },{ coat:'#4a4f63',collar:'#cfd6df',skin:'#b97f58',hair:'#2a1a14',style:'kort',seed:21 } ];
export const bend=CAST.map(c=>slow(function*(){ const out=bust(c); yield; return out; }));
/* Waar ze staan: [soort, x, y, z van de nek in dm, draai om z, om y, schaal]. Het midden blijft vrij. */
const SPOTS=[[1,-2.55,-1.35,4.0,-.50,-.35,1.0],[4,2.9,-1.55,3.9,.52,.34,1],[0,-1.25,-3.6,4.9,-.16,-.10,.98],[5,1.35,-3.75,4.8,.18,.12,1.02],[2,-4.35,.10,5.3,-.62,-.30,1.0],[3,4.5,.05,5.2,.60,.32,1]];
export function lookers(skin) {
  const all=new THREE.Group(), list=SPOTS.map(([k,x,y,z,r,w,s])=>{ const g=new THREE.Group(); for (const q of bend[k]()) { const m=new THREE.Mesh(q,skin); m.receiveShadow=true; m.castShadow=k!==2&&k!==3; g.add(m); } g.scale.setScalar(s); all.add(g); return { g,x,y,z,r,w,k }; });
  return { all,move(t,away,tight=0) { list.forEach(({ g,x,y,z,r,w,k })=>{ const f=(1+away*1.6)*(1-.14*tight); g.position.set(x*f+Math.sign(x)*away*2.4,y*(1-.16*tight)+.05*Math.sin(t*.9+k*1.7)-away*1.2,z*(1-.40*tight)+away*1.5); g.rotation.set(.05*Math.sin(t*.43+k),w,r+.035*Math.sin(t*.55+k*2.1)); }); } };
}
