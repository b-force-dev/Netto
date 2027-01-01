/* Een kip die voor haar leven rent: nek vooruit, snavel open, vleugels wijd. Ongeveer 0,62 hoog, neus naar +z. Poten en vleugels zijn los. */
import * as THREE from 'three';
import { Clay, join, mirror, noise, orb } from '../clay.js';
import { V, rnd } from '../worlds.js';
import { lay, plume } from './hen.js';
import { slow } from '../slow.js';

const RUST='#b9562c', DARK='#3c2630', GOLD='#e9a044', RED='#d8282c', BEAK='#f4b13c';
const trunk=slow(function*() {
  const c=new Clay(RUST,.06); c.ball([0,.33,-.02],[.145,.145,.20]).ball([0,.34,.09],[.120,.130,.110]).ball([0,.40,-.18],[.075,.085,.10]).limb([0,.38,.14],[0,.555,.255],.090,.050,{ c:GOLD,edge:.05 }).ball([0,.585,.275],[.056,.058,.066],{ c:GOLD,edge:.03 }).ball([.072,.245,-.01],[.060,.075,.070],{ both:true });
  c.rough((x,y,z)=>.010*Math.sin(z*46+4*noise(x*12,y*12,z*9))*(.4+.6*noise(x*30,y*20,z*16))); const L=[[yield* c.sculpt({ cell:.0186,box:[-.20,.12,-.34,.20,.68,.40],shade:.7 })]]; yield;
  const tail=plume(.085,.30,DARK,{ point:.85,edge:'#1f3a3a',bend:-.05 }), cape=plume(.045,.13,GOLD,{ point:.45,edge:'#8a4a1c' }); for (const s of [-1,1]) for (let i=0; i<6; i++) { const a=1.15-i*.17; L.push([lay(tail,V(s*(.008+.010*i),.43-.012*i,-.22),V(s,.24,.1),V(s*.06*i,Math.sin(a),-Math.cos(a)),0,1-.04*i)]); }
  for (let r=0; r<5; r++) for (let i=0; i<11; i++) { const a=(i+(r%2)*.5)/11*Math.PI*2, k=r/4, R=.092-.030*k, d=V(Math.sin(a),0,Math.cos(a)); L.push([lay(cape,V(d.x*R,.395+k*.135,.150+k*.085+d.z*R),d,V(d.x*.4,-1,-.55),.05,.92+.16*rnd(r*13+i))]); } yield;
  const q=new Clay(RED,.012); q.ball([.040,.580,.310],[.018,.030,.026],{ both:true }).ball([.020,.520,.322],[.012,.032,.018],{ both:true }); [[.345,.640,.018],[.318,.672,.021],[.282,.690,.023],[.244,.682,.021],[.212,.655,.018]].forEach(([z,y,r])=>q.limb([0,.625,.28],[0,y,z-.008],.016,r*.62)); const comb=yield* q.sculpt({ cell:.0114,box:[-.07,.46,.17,.07,.73,.39],shade:.5 }); L.push([comb,null,{ gloss:.2 }]);
  const b=new Clay(BEAK,.008); b.limb([0,.590,.325],[0,.580,.405],.020,.005).limb([0,.566,.322],[0,.528,.385],.014,.005); L.push([b.build({ cell:.0070,box:[-.04,.50,.29,.04,.63,.43],shade:.3 }),null,{ gloss:.4 }]);
  for (const s of [-1,1]) L.push([orb(s*.052,.606,.302,.011,.021,.021,[0,s*.3,0],12),'#fffbef',{ gloss:.8 }],[orb(s*.0615,.607,.308,.0045,.0085,.0085,[0,s*.3,0],8),'#150c0e',{ gloss:1 }]); return join(L);
});
const wing=slow(function*() { // schouder op (0,0,0), wijd naar +x
  const far=plume(.085,.27,DARK,{ point:.8,edge:'#7a3a22' }), near=plume(.085,.17,RUST,{ point:.9,edge:'#7a3218' }), L=[]; for (let i=0; i<8; i++) { const a=.05+i*.21; L.push([lay(far,V(.05+.155*Math.cos(a*.5),-.004*i,.03-.022*i),V(0,1,0),V(Math.cos(a),.10,-Math.sin(a)),.02,1-.02*i)]); } for (let i=0; i<6; i++) { const a=.15+i*.25; L.push([lay(near,V(.02+.10*Math.cos(a*.6),.012,.05-.022*i),V(0,1,0),V(Math.cos(a),.10,-Math.sin(a)),.03,1)]); }
  const c=new Clay(RUST,.02); c.limb([-.02,0,.02],[.19,.004,.045],.036,.020); L.push([c.build({ cell:.014,box:[-.08,-.05,-.05,.24,.05,.10],shade:.5 })]); return join(L);
});
const leg=slow(function*() { // heup op (0,0,0), voet op y = -.24
  const c=new Clay(BEAK,.010); c.limb([0,.01,0],[0,-.10,-.035],.030,.015,{ c:RUST,edge:.02 }).limb([0,-.10,-.035],[0,-.222,.012],.013,.011); for (const a of [-.5,0,.5]) c.limb([0,-.228,.014],[Math.sin(a)*.085,-.232,.014+Math.cos(a)*.085],.011,.006); c.limb([0,-.228,.014],[0,-.230,-.035],.010,.006); return yield* c.sculpt({ cell:.0114,box:[-.07,-.25,-.09,.07,.05,.12],shade:.4 });
});
export const HEN_PARTS=[trunk,wing,leg];
export function roadHen(skin) {
  const all=new THREE.Group(), body=new THREE.Group(), put=(p,g)=>{ const m=new THREE.Mesh(g,skin); p.add(m); return m; }; all.add(body); put(body,trunk());
  const wings=[1,-1].map(s=>{ const m=put(body,s>0?wing():mirror(wing())); m.position.set(s*.115,.40,.05); return m; }), legs=[1,-1].map(s=>{ const m=put(all,leg()); m.position.set(s*.065,.24,-.01); return m; });
  // run: 0 = zit, 1 = rent. step loopt door.
  return { all,pose(step,run,t) {
    const s=Math.sin(step), bounce=Math.abs(Math.cos(step)); body.position.y=run*(.030*bounce+.015)-(1-run)*.055; body.rotation.set(run*(.10+.05*Math.sin(step*2)),(1-run)*.25*Math.sin(t*.8),run*.09*s);
    wings.forEach((w,i)=>{ const q=i?-1:1; w.rotation.set(-.10*run,(1-run)*q*1.25,q*(run*(.55+.55*Math.sin(step*2+.4))-(1-run)*.95)); w.position.x=q*(.115-.01*(1-run)); });
    legs.forEach((l,i)=>{ const a=step+i*Math.PI; l.position.y=.24+run*.035*Math.max(0,Math.sin(a))-(1-run)*.05; l.rotation.x=run*(.85*Math.cos(a))+(1-run)*-.1; });
  } };
}
