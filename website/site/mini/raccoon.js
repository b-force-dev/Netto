/* Een wasbeer die aan tafel zit: kop, romp, twee armen met de handen op het blad en een geringde staart die achter hem omhoog staat.
   Eén eenheid is een halve kop breed; het tafelblad ligt op y = 0, hij kijkt naar +z. Kop, ogen en staart draaien los. */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { slow } from '../slow.js';
import { smooth } from './diorama.js';
import { coat, pelt } from './fur.js';
import { tau } from './kit.js';
import { shadows } from './optics.js';

const both=true, sides=[-1,1], GREY='#8d8a88', DARK='#3d393d', PALE='#d8d2c6', WHITE='#fbf6ec', MASK='#211d22', INK='#0c0a0e', EYE=[.345,.060,.600], R=.172;
export const NECK=[0,1.62,-.05];

const body=slow(function*() {
  const b=new Clay(GREY,.16);
  b.ball([0,-.55,-.10],[1.00,1.25,.86]).ball([0,.42,-.02],[.74,.78,.62]).limb([0,.70,0],[0,1.45,-.02],.62,.52)
    // Armen: schouder, elleboog op tafel, onderarm naar voren.
    .limb([.62,.72,.08],[1.06,.22,.42],.34,.25,{ both,k:.18 }).limb([1.06,.22,.42],[.74,.165,1.24],.235,.150,{ both,k:.10,c:'#6f6a6a',edge:.3 })
    .ball([.70,.120,1.40],[.165,.095,.190],{ both,k:.06,c:DARK,edge:.10 });
  for (let i=0; i<4; i++) { const a=-.50+i*.30, x=.70+.10*(i-1.5)*.85, l=.30-.03*Math.abs(i-1.4); b.limb([x,.120,1.50],[x+Math.sin(a)*l*.55,.095,1.53+l*.62],.052,.046,{ both,k:.022,c:DARK }).limb([x+Math.sin(a)*l*.55,.095,1.53+l*.62],[x+Math.sin(a)*l,.045,1.53+l],.045,.034,{ both,k:.015,c:DARK }); }
  b.limb([.57,.11,1.36],[.44,.06,1.55],.050,.036,{ both,k:.025,c:DARK });
  b.paint([0,.45,.60],[.50,.95,.40],PALE,{ soft:.7,power:.9 }).paint([0,1.05,.45],[.42,.40,.40],WHITE,{ soft:.7,power:.6 }).paint([0,.6,-.6],[.5,1.3,.4],'#5d5958',{ soft:.9,power:.7 });
  b.rough((x,y,z)=>(noise(x*3.4,y*2,z*3.4)-.5)*.09*smooth(1.25,.7,z));
  return join([[yield* b.sculpt({ cell:.088,box:[-1.45,-1.3,-1.1,1.45,1.9,2.0],shade:.7 })]]);
});
const skull=slow(function*() {
  const h=new Clay(GREY,.14);
  h.ball([0,.10,-.06],[.86,.72,.72]).ball([0,.34,.12],[.62,.44,.52]).ball([.60,-.12,.06],[.42,.40,.40],{ both,k:.16 }).ball([.86,-.26,-.06],[.20,.24,.24],{ both,k:.16,c:WHITE,edge:.2 })
    .limb([0,-.06,.50],[0,-.205,.985],.335,.165,{ k:.14,c:WHITE,edge:.16 }).ball([.115,-.255,.90],[.155,.130,.170],{ both,k:.07,c:WHITE }).ball([0,-.36,.76],[.17,.11,.24],{ k:.08,c:WHITE })
    .ball([EYE[0],EYE[1],EYE[2]+.10],[.190,.170,.13],{ both,cut:true,k:.06 }).ball([.35,.285,.54],[.20,.070,.12],{ both,k:.08,rot:[.2,.3,-.30],c:WHITE,edge:.06 }).limb([0,-.27,1.10],[0,-.36,1.03],.010,.016,{ cut:true,k:.03 });
  // Ronde oren met een wit randje.
  h.ball([.63,.745,-.08],[.255,.300,.110],{ both,k:.09,rot:[-.12,.35,-.42],c:GREY }).ball([.655,.780,.045],[.165,.205,.075],{ both,cut:true,k:.05,rot:[-.12,.35,-.42] });
  h.paint([.63,.745,.04],[.15,.19,.13],'#4a4144',{ both,soft:.4,power:.95 }).paint([.74,1.02,-.06],[.20,.075,.15],WHITE,{ both,soft:.6,power:.95 }).paint([.50,.96,-.06],[.09,.12,.14],WHITE,{ both,soft:.6,power:.8 })
    // Het boevenmasker, schuin langs de wangen omlaag.
    .paint([.36,.040,.60],[.270,.185,.34],MASK,{ both,soft:.20 }).paint([.64,-.155,.40],[.260,.190,.34],MASK,{ both,soft:.25 }).paint([0,.185,.68],[.085,.34,.24],MASK,{ soft:.35,power:.92 }).paint([0,-.02,.95],[.085,.13,.16],'#4d4547',{ soft:.5,power:.9 })
    .paint([0,.62,.20],[.20,.26,.45],'#5f5a5b',{ soft:.7,power:.7 }).paint([.28,.318,.56],[.15,.065,.26],WHITE,{ both,soft:.3 }).paint([.50,.280,.50],[.16,.065,.26],WHITE,{ both,soft:.3 }).paint([.88,-.02,.02],[.14,.18,.3],PALE,{ both,soft:.6,power:.9 });
  h.rough((x,y,z)=>(noise(x*6,y*5,z*6)-.5)*.045*smooth(.75,.35,z));
  return join([[yield* h.sculpt({ cell:.055,box:[-1.15,-.72,-.90,1.15,1.16,1.24],shade:.55 })]]);
});
const face=slow(function*() {
  const L=[[orb(0,-.150,1.115,.105,.080,.070,[-.3,0,0],18),INK,{ gloss:.9 }],[orb(-.025,-.108,1.155,.030,.014,.016,[-.5,0,0],9),'#8f8b95',{ gloss:.9 }]];
  L.push([wire([[-.235,-.285,.90],[-.17,-.345,.985],[-.07,-.345,1.055],[0,-.305,1.080],[.07,-.345,1.055],[.17,-.345,.985],[.235,-.285,.90]],.0115,6,26),INK]);
  for (const s of sides) for (let i=0; i<5; i++) L.push([wire([[s*.16,-.215-i*.026,1.00-.02*i],[s*.52,-.19-i*.05,1.06],[s*(.94-.04*i),-.28-i*.11,.90]],.0052,3,9),'#fffaf0',{ gloss:.4 }]);
  return join(L);
});
const ball=slow(function*() { return join([[orb(0,0,0,R,R,R,undefined,22),'#3a1f12',{ gloss:1 }],[orb(0,0,R*.30,R*.80,R*.80,R*.74,undefined,20),'#6b3a1c',{ gloss:1 }],[orb(0,0,R*.44,R*.60,R*.60,R*.645,undefined,18),'#050406',{ gloss:1 }]]); });
const spark=slow(function*() { return join([[orb(-.046,.058,R*.97,.032,.032,.014,undefined,9),[4.5,4.5,4.5]],[orb(.045,-.035,R*1.02,.012,.012,.008,undefined,7),[2.6,2.7,3]]]); });
const lid=slow(function*() { const r=R*1.08; return join([[new THREE.SphereGeometry(r,20,8,0,tau,0,Math.PI/2),'#2b262b'],[wire(Array.from({ length:13 },(_,i)=>{ const a=-1.5+i*.25; return [Math.sin(a)*r*1.02,0,Math.cos(a)*r*1.02]; }),.013,5,24),INK]]); });
const tail=slow(function*() { // vanaf de grond omhoog met een krul, zeven ringen
  const P=[[0,0,0],[.50,.25,-.10],[1.00,.85,-.10],[1.18,1.60,-.02],[1.02,2.35,.05],[.72,2.90,.10]], c=new Clay(PALE,.05); c.tube(P,[.20,.30,.36,.37,.32,.15]); const k=new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(...p))); for (let i=0; i<6; i++) { const p=k.getPointAt(.16+i*.155), t=k.getTangentAt(.16+i*.155); c.paint([p.x,p.y,p.z],[.52,.115+.03*Math.abs(t.x),.52],DARK,{ soft:.28 }); } c.paint([.70,2.95,.1],[.35,.20,.35],DARK,{ soft:.3 });
  c.rough((x,y,z)=>(noise(x*5,y*5,z*5)-.5)*.07); return join([[yield* c.sculpt({ cell:.080,box:[-.35,-.35,-.6,1.75,3.25,.6],shade:.5 })]]);
});
export const RACCOON_PARTS=[body,skull,face,ball,spark,lid,tail];

export function raccoon(parent,skin) {
  const all=new THREE.Group(), neck=new THREE.Group(), wag=new THREE.Group(); parent.add(all); all.add(neck,wag); neck.position.set(...NECK); wag.position.set(.55,-.75,-.75);
  const bare=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false });
  const put=(p,g,cast=true)=>{ const m=new THREE.Mesh(g,skin); m.castShadow=cast; m.receiveShadow=true; p.add(m); return m; };
  const furry=(p,g,o)=>{ const m=pelt(o); shadows(m); const c=coat(p,g,m); c.receiveShadow=true; const ghost=new THREE.Mesh(g,bare); ghost.castShadow=true; p.add(ghost); return c; };
  const trunk=furry(all,body(),{ fluff:.085,grain:[30,10,30],comb:[0,-.9,.15],layers:7,bare:'(1.-.93*smoothstep(1.05,1.30,position.z))' });
  furry(neck,skull(),{ fluff:.070,grain:[40,34,20],comb:[0,-.12,-.75],layers:7,bare:`smoothstep(.13,.26,length(vec3(abs(position.x)-${EYE[0]},position.y-${EYE[1]},(position.z-.66)*.6)))*(1.-.75*smoothstep(.70,1.0,position.z))` }); furry(wag,tail(),{ fluff:.12,grain:[26,26,26],comb:[0,.75,0],layers:6 });
  put(neck,face(),false); const eyes=sides.map(s=>{ const g=new THREE.Group(); g.position.set(s*EYE[0],EYE[1],EYE[2]); g.rotation.y=s*.20; neck.add(g); const b=put(g,ball(),false), q=put(g,spark(),false), up=put(g,lid(),false), low=put(g,lid(),false); low.rotation.z=Math.PI; return { b,q,up,low,s }; });
  return { all,neck,pose({ turn=0,nod=0,roll=0,gaze=[0,0],shut=.1,breath=0,sway=0 }) {
    neck.rotation.set(nod,turn,roll,'YXZ'); trunk.scale.set(1+.008*breath,1+.004*breath,1); wag.rotation.set(0,sway*.5,sway);
    for (const { b,q,up,low,s } of eyes) { q.visible=shut<.6; b.rotation.set(-gaze[1],gaze[0]-s*.2,0,'YXZ'); up.rotation.set(-1.30+1.42*shut-gaze[1]*.4,0,-s*.12); low.rotation.set(1.06-.62*shut-gaze[1]*.25,0,Math.PI+s*.12); }
  } };
}
