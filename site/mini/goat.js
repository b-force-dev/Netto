/* Een trotse berggeit: kop hoog, borst vooruit. Kijkt naar +z, hoeven op y=0, schoft op ongeveer 0,8 meter. */
import * as THREE from 'three';
import { Clay, join, orb } from '../clay.js';

// Een gebogen buis die dunner wordt.
const wire=(points,r,sides,steps,thin=()=>1)=>{ const c=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))), g=new THREE.TubeGeometry(c,steps,r,sides), p=g.attributes.position, q=new THREE.Vector3(), o=new THREE.Vector3(); for (let i=0; i<=steps; i++) { c.getPointAt(i/steps,o); for (let j=0; j<=sides; j++) { const k=i*(sides+1)+j; q.fromBufferAttribute(p,k).sub(o).multiplyScalar(thin(i/steps)).add(o); p.setXYZ(k,q.x,q.y,q.z); } } return g; };

const COAT='#f1e6d2', TAN='#b98a5c', DARK='#4b382f', HORN='#8d7a62';
export function goat(cell=.022) {
  const c=new Clay(COAT,.06);
  // Romp, borst en hals.
  c.ball([0,.60,-.04],[.155,.175,.36]).ball([0,.63,.20],[.145,.19,.20]).ball([0,.63,-.30],[.145,.165,.17]).ball([0,.55,.0],[.15,.15,.28])
    .limb([0,.72,.26],[0,1.02,.40],.125,.078,{k:.08}).ball([0,.60,.36],[.075,.13,.08],{k:.07})
    // Poten: slank, met knie en hak.
    .ball([.10,.56,.22],[.055,.14,.10],{both:true}).limb([.10,.48,.22],[.10,.29,.235],.050,.034,{both:true,k:.04}).ball([.10,.28,.238],[.036,.042,.036],{both:true,k:.02}).limb([.10,.27,.235],[.10,.07,.228],.027,.025,{both:true,k:.02,c:DARK})
    .ball([.10,.56,-.32],[.070,.16,.13],{both:true}).limb([.105,.46,-.32],[.105,.31,-.41],.062,.034,{both:true,k:.04}).ball([.105,.30,-.415],[.032,.042,.038],{both:true,k:.02}).limb([.105,.29,-.41],[.105,.07,-.37],.027,.025,{both:true,k:.02,c:DARK})
    // Staartje omhoog.
    .limb([0,.73,-.44],[0,.84,-.51],.040,.022,{k:.04})
    // Kop, schuin omhoog gehouden.
    .ball([0,1.10,.43],[.073,.082,.095],{k:.05}).limb([0,1.095,.47],[0,1.045,.64],.066,.040,{k:.04}).ball([0,1.035,.645],[.040,.034,.036],{k:.025,c:'#d8b9a0',edge:.02})
    .paint([0,1.13,.50],[.030,.08,.18],TAN,{soft:.35}).paint([0,.80,-.02],[.07,.09,.55],TAN,{soft:.5}).paint([0,.42,.0],[.2,.09,.34],'#fffaf0',{soft:.5});
  const L=[[c.build({ cell,box:[-.24,.03,-.60,.24,1.24,.74],shade:.75 })]];
  for (const s of [-1,1]) {
    for (const z of [.236,-.362]) L.push([orb(s*(z>0?.10:.105),.035,z,.031,.038,.042,[0,0,0],12),'#2b2422']);
    // Horens: een grote boog naar achteren.
    L.push([wire([[s*.032,1.165,.45],[s*.048,1.30,.42],[s*.070,1.40,.33],[s*.092,1.43,.21],[s*.110,1.385,.10]],.021,8,26,t=>1.15-.95*t),HORN,{ gloss:.3 }]);
    for (let i=0; i<6; i++) { const t=i/7, p=[s*(.036+.045*t),1.20+.22*Math.sin(t*1.7),.445-.20*t*t-.03*t]; if (i<5) L.push([orb(...p,.024-.007*t,.007,.024-.007*t,[-.3-t,0,0],10),'#6f5e4a']); }
    // Oren opzij, oog en neusgat.
    L.push([orb(s*.115,1.115,.405,.062,.017,.030,[0,s*.35,s*-.28],14),'#e2d2ba'],[orb(s*.062,1.118,.495,.015,.019,.020,[0,0,0],14),'#20160f',{ gloss:1 }],[orb(s*.073,1.126,.505,.004,.005,.005,[0,0,0],8),[2.4,2.4,2.4]],[orb(s*.017,1.043,.678,.007,.006,.006,[0,0,0],8),'#5b3a33']);
  }
  // Sik.
  L.push([wire([[0,1.015,.60],[0,.955,.602],[0,.875,.585]],.026,8,12,t=>1-.9*t),'#e8dac2'],[wire([[-.028,1.012,.655],[0,1.003,.672],[.028,1.012,.655]],.004,5,10),'#7a5044']);
  return join(L);
}
