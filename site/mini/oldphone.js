// Een mobieltje uit de tijd van de sms: behuizing, toetsen en opdruk. De voorkant kijkt naar +z, het schermpje zit op LCD.
import * as THREE from 'three';
import { Clay, join } from '../clay.js';

export const LCD=[2.18,1.62,1.16];
const KEYX=.82, KEYY=i=>-.98-.505*i;
export function* shell() {
  const f=new Clay('#24406b',.10); f.slab([0,0,0],[3.10,6.55,.92],.40).ball([0,3.05,0],[1.35,.62,.40],{k:.25}).ball([0,-3.0,0],[1.32,.62,.40],{k:.25}).ball([-1.98,-.35,0],[.50,1.7,.9],{both:true,cut:true,k:.30});
  f.limb([1.05,3.2,-.10],[1.05,4.02,-.10],.215,.19,{k:.06,c:'#1b2338'});
  const g=yield* f.sculpt({cell:.075,box:[-1.75,-3.75,-.62,1.75,4.35,.62],shade:.6});
  const p=new Clay('#b9c6d6',.06); p.slab([0,.10,.42],[2.66,6.05,.30],.14).ball([0,2.98,.42],[1.12,.42,.14],{k:.2}).ball([0,-2.80,.42],[1.10,.42,.14],{k:.2}).ball([-1.72,-.42,.42],[.46,1.5,.5],{both:true,cut:true,k:.22});
  p.slab([0,LCD[2]-.02,.62],[LCD[0]+.40,LCD[1]+.42,.30],.13,{cut:true,k:.04}); p.ball([0,-3.02,.60],[.05,.05,.09],{cut:true,k:.02});
  return join([[g,null,{gloss:.55}],[yield* p.sculpt({cell:.055,box:[-1.45,-3.35,.2,1.45,3.5,.66],shade:.7}),null,{gloss:.5}],...[0,1,2].map(i=>[new THREE.CapsuleGeometry(.026,.62-.12*i,3,8).rotateZ(Math.PI/2).translate(0,2.78-.105*i,.572),'#1b2338']),[new THREE.BoxGeometry(LCD[0]+.32,LCD[1]+.34,.05).translate(0,LCD[2]-.02,.475),'#10141f',{gloss:.8}]]);
}
export function* keys() {
  const f=new Clay('#f1efe6',.012); for (let r=0; r<4; r++) for (const c of [-1,0,1]) f.slab([c*KEYX,KEYY(r)-(c?0:.045),.585],[.66,.345,.20],.10);
  const g=yield* f.sculpt({cell:.045,box:[-1.3,-2.85,.44,1.3,-.72,.74],shade:.75});
  const s=new Clay('#24406b',.02); s.slab([-.86,-.33,.585],[.70,.30,.20],.10,{rot:[0,0,.16]}).slab([.86,-.33,.585],[.70,.30,.20],.10,{rot:[0,0,-.16]}).ball([0,-.33,.58],[.43,.26,.125]).ball([0,-.33,.74],[.27,.15,.07],{cut:true,k:.03});
  return join([[g,null,{gloss:.45}],[yield* s.sculpt({cell:.042,box:[-1.35,-.68,.44,1.35,.02,.76],shade:.6}),null,{gloss:.55}]]);
}
// Opdruk van alle toetsen op één doorzichtig vel.
export function labels(signs) {
  const c=document.createElement('canvas'), k=230; c.width=2.6*k; c.height=2.2*k; const x=c.getContext('2d'); x.fillStyle='#1c2742'; x.textAlign='center'; x.textBaseline='middle';
  const small=['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','','','']; [...(signs?'123456789×0÷':'123456789*0#')].forEach((m,i)=>{ const X=(1.3+(i%3-1)*KEYX)*k, Y=(-.70-(KEYY(Math.floor(i/3))-(i%3===1?.045:0)))*k, t=small[i]; x.font=`700 ${signs&&(i===9||i===11)?62:50}px Arial, Helvetica, sans-serif`; x.fillText(m,X-(t?34:0),Y+3); if (t) { x.font='600 24px Arial, Helvetica, sans-serif'; x.fillText(t,X+26,Y+5); } });
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4; return map;
}
