/* Een boxer die netjes zit: brede borst, platte snuit, witte bef en witte sokken. In meters, neus naar +z, poten op y = 0, 86 cm hoog.
   Kop, onderkaak, ogen en staart draaien los. De plek waar zijn tong over de lip komt heet LIP, in de maten van de kop. */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { slow } from '../slow.js';
import { smooth } from './diorama.js';
import { coat, pelt } from './fur.js';
import { tau } from './kit.js';
import { shadows } from './optics.js';

const both=true, sides=[-1,1], FAWN='#c98544', DEEP='#a4622e', PALE='#e2b079', WHITE='#fff6ea', MASK='#2c2124', INK='#151013';
const EYE=[.0480,.0250,.0680], R=.0228, HINGE=[0,-.040,.020];
export const NECK=[0,.735,.085], LIP=[0,-.0700,.1480], SIZE=1.14;

const body=slow(function*() {
  const b=new Clay(FAWN,.05);
  // Billen, rug, ribben en de diepe borst; dan de gespierde schouders en de nek.
  b.ball([0,.165,-.215],[.130,.150,.155]).limb([0,.22,-.20],[0,.52,-.03],.122,.112).ball([0,.395,.020],[.118,.185,.130]).ball([0,.455,.085],[.092,.125,.082]).ball([.034,.440,.135],[.050,.070,.034],{ both,k:.03 })
    .limb([0,.52,-.005],[0,.745,.075],.098,.074,{ k:.06 }).ball([.088,.455,.055],[.052,.110,.078],{ both,k:.035,rot:[-.2,0,0] })
    // Voorpoten met elleboog, pols en tenen.
    .limb([.104,.400,.065],[.098,.255,.095],.042,.0305,{ both,k:.022 }).limb([.098,.255,.095],[.092,.075,.118],.0290,.0245,{ both,k:.014 }).ball([.090,.118,.116],[.030,.026,.030],{ both,k:.02 })
    .ball([.089,.034,.146],[.041,.034,.054],{ both,k:.018,c:WHITE,edge:.02 }).ball([.071,.026,.184],[.0155,.022,.022],{ both,k:.008,c:WHITE }).ball([.089,.027,.191],[.0155,.023,.022],{ both,k:.008,c:WHITE }).ball([.107,.026,.184],[.0155,.022,.022],{ both,k:.008,c:WHITE })
    // Dijen en achtervoeten, naar voren geschoven.
    .ball([.122,.155,-.105],[.064,.118,.135],{ both,k:.045,rot:[.35,0,-.05] }).limb([.150,.060,-.080],[.158,.040,.045],.034,.029,{ both,k:.03 }).ball([.160,.032,.085],[.040,.032,.056],{ both,k:.018,c:WHITE,edge:.02 })
    .ball([.143,.025,.124],[.0150,.021,.020],{ both,k:.008,c:WHITE }).ball([.160,.026,.130],[.0150,.022,.020],{ both,k:.008,c:WHITE }).ball([.177,.025,.124],[.0150,.021,.020],{ both,k:.008,c:WHITE });
  // Losse huid bij de keel en een plooi bij de schouder.
  for (const [y,z,w] of [[.600,.116,.050],[.650,.130,.046]]) b.tube([[-w*1.3,y+.035,z-.040],[0,y-.012,z],[w*1.3,y+.035,z-.040]],[.010,.017,.010],{ k:.03 });
  b.limb([0,.50,.158],[0,.36,.150],.006,.010,{ cut:true,k:.03 });
  b.paint([0,.505,.150],[.070,.165,.090],WHITE,{ soft:.26 }).paint([0,.34,.13],[.050,.12,.08],WHITE,{ soft:.4,power:.85 }).paint([.089,.03,.15],[.07,.135,.09],WHITE,{ both,soft:.16 }).paint([.16,.02,.09],[.06,.07,.08],WHITE,{ both,soft:.25 })
    .paint([0,.56,-.13],[.10,.17,.08],DEEP,{ soft:.8,power:.45 }).paint([.13,.13,-.20],[.06,.13,.10],PALE,{ both,soft:.9,power:.35 });
  b.rough((x,y,z)=>(noise(x*16,y*9,z*16)-.5)*.0075*smooth(.05,.14,y));
  return join([[yield* b.sculpt({ cell:.0165,box:[-.24,-.012,-.40,.24,.83,.24],floor:0,shade:.72 })]]);
});
const skull=slow(function*() {
  const h=new Clay(FAWN,.024);
  // Hoekige schedel, bolle wangen, en een korte brede snuit met hangende lippen.
  h.ball([0,.040,-.018],[.084,.070,.090],{ k:.03 }).ball([0,.070,.020],[.064,.040,.060],{ k:.03 }).ball([.058,-.012,.022],[.042,.052,.062],{ both,k:.03 }).limb([0,-.01,-.03],[0,-.11,-.04],.070,.074,{ k:.04 })
    .ball([0,-.006,.098],[.052,.033,.046],{ k:.022,c:MASK,edge:.03 }).ball([.0335,-.034,.098],[.0385,.0370,.0480],{ both,k:.016,c:MASK,edge:.03 }).ball([.050,-.058,.066],[.0270,.0330,.0430],{ both,k:.018,c:MASK,edge:.03 }).ball([.018,-.018,.134],[.020,.019,.016],{ both,k:.012,c:MASK })
    // Wenkbrauwen, en de rimpels die een boxer zo bezorgd maken.
    .ball([.045,.0625,.062],[.029,.0110,.018],{ both,k:.014,rot:[.25,.35,-.34] }).limb([.012,.070,.074],[.018,.100,.050],.0070,.0060,{ both,k:.012 }).limb([0,.026,.096],[0,.084,.070],.004,.005,{ cut:true,k:.012 })
    .limb([.020,-.002,.116],[.044,.006,.078],.0060,.0070,{ both,k:.010,c:MASK }).ball([EYE[0],EYE[1],EYE[2]+.014],[.0250,.0215,.020],{ both,cut:true,k:.007 })
    .ball([0,-.085,.070],[.032,.024,.062],{ cut:true,k:.012 }).limb([0,-.020,.158],[0,-.062,.142],.0018,.0030,{ cut:true,k:.007 });
  // Zachte oren: hoog aangezet, met een knik naar voren langs de wang.
  h.limb([.066,.090,-.020],[.096,.083,.004],.0180,.0165,{ both,k:.016,c:DEEP,edge:.03 }).ball([.1060,.040,.016],[.0115,.053,.034],{ both,k:.010,c:'#7f4a26',edge:.018,rot:[-.16,.30,.14] });
  h.paint([0,-.03,.11],[.085,.060,.062],MASK,{ soft:.28,power:.96 }).paint([EYE[0],EYE[1],.075],[.030,.027,.03],MASK,{ both,soft:.5,power:.85 })
    .paint([0,.086,.055],[.0135,.066,.060],WHITE,{ soft:.35 }).paint([0,.030,.105],[.0095,.040,.045],WHITE,{ soft:.4,power:.95 }).paint([.046,.082,.055],[.026,.014,.03],PALE,{ both,soft:.7,power:.6 }).paint([0,-.115,.03],[.045,.05,.05],WHITE,{ soft:.5,power:.9 });
  h.rough((x,y,z)=>(noise(x*40,y*40,z*40)-.5)*.0024*smooth(.13,.05,z));
  return join([[yield* h.sculpt({ cell:.0092,box:[-.132,-.165,-.125,.132,.128,.168],shade:.62 })]]);
});
const jaw=slow(function*() { // om de scharnier heen
  const j=new Clay(MASK,.016); j.ball([0,-.034,.060],[.036,.0165,.056]).ball([0,-.032,.104],[.032,.0155,.022]).ball([0,-.016,.060],[.022,.012,.052],{ cut:true,k:.008 }).paint([0,-.055,.09],[.034,.022,.05],WHITE,{ soft:.5,power:.8 });
  const g=yield* j.sculpt({ cell:.0070,box:[-.050,-.062,-.010,.050,.004,.136],shade:.5 }), L=[[g],[orb(0,-.020,.058,.0235,.006,.050,undefined,12),'#8c3040',{ gloss:.5 }]];
  for (const s of sides) L.push([new THREE.ConeGeometry(.0042,.015,7).translate(s*.0225,-.0165,.109),'#fff8e8',{ gloss:.5 }]); for (let i=-2; i<3; i++) L.push([orb(i*.0072,-.0215,.1165-.0006*i*i,.0034,.0042,.0026,undefined,7),'#fff8e8',{ gloss:.5 }]);
  return join(L);
});
const face=slow(function*() {
  const L=[[orb(0,.0000,.1500,.0285,.0200,.0165,[-.30,0,0],20),INK,{ gloss:.62 }],[orb(0,.0110,.1510,.0190,.0060,.0080,[-.5,0,0],12),'#4b4348',{ gloss:.7 }],[orb(0,-.058,.070,.030,.016,.058,undefined,14),'#3a1018']];
  for (const s of sides) { L.push([orb(s*.0125,-.0015,.1640,.0068,.0052,.0040,[0,s*.5,s*.5],9),'#000000']);
    for (let i=0; i<4; i++) { const y=-.030-.011*i, z=.126-.008*i; L.push([wire([[s*.052,y,z],[s*.085,y-.004,z+.012],[s*.118,y-.022-.006*i,z+.006]],.00085,3,8),'#1b1416']); } for (let i=0; i<7; i++) L.push([orb(s*(.040+.007*(i%3)),-.026-.0085*Math.floor(i/3)-.003*(i%2),.1375-.0045*(i%3)-.002*Math.floor(i/3),.0016,.0016,.0014,undefined,5),'#0c080a']); }
  return join(L);
});
// Oogbal: veel bruin, een randje wit, en een grote glimlach van licht.
const ball=slow(function*() { return join([[orb(0,0,0,R,R,R,undefined,22),'#f4ebdd',{ gloss:.9 }],[orb(0,0,R*.24,R*.865,R*.865,R*.80,undefined,22),'#7d4418',{ gloss:1 }],[orb(0,0,R*.44,R*.56,R*.56,R*.645,undefined,18),'#0b0707',{ gloss:1 }]]); });
const spark=slow(function*() { return join([[orb(-.0068,.0085,R*.99,.0046,.0046,.0022,undefined,8),[4,4,4]],[orb(.0062,-.0048,R*1.03,.0016,.0016,.0010,undefined,6),[2.4,2.5,2.7]]]); });
const lid=slow(function*() { const r=R*1.09, rim=Array.from({ length:17 },(_,i)=>{ const a=-1.55+i*3.1/16; return [Math.sin(a)*r*1.02,0,Math.cos(a)*r*1.02]; }); return join([[new THREE.SphereGeometry(r,22,9,0,tau,0,Math.PI/2),'#4a3128'],[wire(rim,.0019,5,30),INK,{ gloss:.4 }]]); });
const tail=slow(function*() { const c=new Clay(FAWN,.02); c.tube([[0,0,0],[0,.005,-.07],[0,.05,-.15],[0,.12,-.19]],[.030,.024,.018,.010]); return join([[yield* c.sculpt({ cell:.011,box:[-.05,-.05,-.23,.05,.16,.05],shade:.4 })]]); });
const collar=slow(function*() { const P=[], n=40; for (let i=0; i<=n; i++) { const a=i/n*tau; P.push([Math.sin(a)*.0900,.632-.030*Math.cos(a),.048+Math.cos(a)*.0960]); } const band=[]; for (const d of [-.010,-.005,0,.005,.010]) band.push([wire(P.slice(0,n).concat([P[0]]).map(([x,y,z])=>[x,y+d,z+d*.3]),.0062,6,70),'#1f8f93',{ gloss:.35 }]); for (let i=0; i<14; i++) { const a=(i+.5)/14*tau; band.push([orb(Math.sin(a)*.0965,.632-.030*Math.cos(a),.048+Math.cos(a)*.1025,.0042,.0042,.0042,undefined,7),'#e9c46a',{ gloss:1 }]); } return join(band); });
export const DOG_PARTS=[body,skull,jaw,face,ball,spark,lid,tail,collar];

export function boxer(parent,skin) {
  const all=new THREE.Group(), neck=new THREE.Group(), head=new THREE.Group(), chin=new THREE.Group(), wag=new THREE.Group(); parent.add(all); all.add(neck,wag); neck.position.set(...NECK); neck.add(head); head.position.set(0,.030,.030); head.scale.setScalar(SIZE); head.add(chin); chin.position.set(...HINGE); wag.position.set(0,.085,-.335);
  const bare=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false });
  const put=(p,g,cast=true)=>{ const m=new THREE.Mesh(g,skin); m.castShadow=cast; m.receiveShadow=true; p.add(m); return m; };
  const furry=(p,g,o)=>{ const m=pelt(o); shadows(m); const c=coat(p,g,m); c.receiveShadow=true; const ghost=new THREE.Mesh(g,bare); ghost.castShadow=true; p.add(ghost); return c; };
  const TONE='diffuseColor.rgb*=1.06;';
  const coats=[furry(all,body(),{ fluff:.0062,grain:[380,120,380],comb:[0,-.95,-.15],layers:4,bare:'smoothstep(.02,.10,position.y)',tint:TONE }),furry(head,skull(),{ fluff:.0042,grain:[420,380,200],comb:[0,-.10,-.80],layers:4,tint:TONE,bare:`smoothstep(.014,.026,length(vec3(abs(position.x)-${EYE[0]},position.y-${EYE[1]},(position.z-.075)*.6)))` }),furry(wag,tail(),{ fluff:.009,grain:[300,300,100],comb:[0,-.1,-.9],layers:4,tint:TONE })];
  put(head,face()); put(chin,jaw()); put(all,collar());
  const eyes=sides.map(s=>{ const g=new THREE.Group(); g.position.set(s*EYE[0],EYE[1],EYE[2]-.001); g.rotation.y=s*.16; head.add(g); const b=put(g,ball(),false), q=put(g,spark(),false), up=put(g,lid(),false), low=put(g,lid(),false); low.rotation.z=Math.PI; return { g,b,q,up,low,s }; });
  return { all,neck,head,coats,
    /* open: kaak open. gaze: [opzij, omhoog] in radialen. shut: 0 grote ogen, 1 dicht. */
    pose({ turn=0,nod=0,roll=0,open=0,gaze=[0,0],shut=.3,breath=0,wagging=0 }) {
      neck.rotation.set(nod,turn,roll,'YXZ'); chin.rotation.x=-.17+.53*open; coats[0].scale.set(1+.010*breath,1+.003*breath,1+.014*breath); wag.rotation.set(-.35,wagging,0,'YXZ');
      for (const { b,q,up,low,s } of eyes) { q.visible=shut<.55; b.rotation.set(-gaze[1],gaze[0]-s*.16,0,'YXZ'); up.rotation.set(-1.02+1.16*shut-gaze[1]*.45,0,-s*.10); low.rotation.set(.98-.62*shut-gaze[1]*.25,0,Math.PI+s*.10); }
      all.updateMatrixWorld(true);
    } };
}
