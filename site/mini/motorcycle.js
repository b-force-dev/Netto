/* Een klassieke motor en zijn berijders, in meters. De motor rijdt naar +z, de wielen staan op y=0; berijders staan of zitten met hun voorkant naar +z.
   Iedereen draagt hetzelfde: rode jas, crème rijbroek, bruine laarzen, helm met stofbril en een sjaal. */
import * as THREE from 'three';
import { join, orb, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { tau } from './kit.js';
import { Body, frame, noise } from './anatomy.js';

const LACK='#1d5647', GOLD='#d9b060', STEEL='#c9ced2', DARK='#2b2a2c', LEATHER='#5e3722';
export const WHEEL=.335, AXLES=[.735,-.665], HUB=[0,.95,-.60]; // HUB: het draaipunt van de waaier, op het frame achter het zadel
const both=[-1,1];

/* ---------- motor ---------- */
export const wheel=()=>bake((g,{ mesh,rod,disc })=>{
  mesh(g,new THREE.TorusGeometry(WHEEL-.052,.052,12,56).rotateY(Math.PI/2),'#302d2c'); shine(mesh(g,new THREE.TorusGeometry(WHEEL-.103,.016,8,56).rotateY(Math.PI/2),STEEL),.9);
  const h=shine(disc(g,STEEL,0,0,0,.040,.13,.040,16),.8); h.rotation.z=Math.PI/2; const d=disc(g,'#6d7377',.045,0,0,.095,.03,.095,28); d.rotation.z=Math.PI/2;
  for (let i=0; i<28; i++) { const a=i/28*tau, b=a+(i%2?.42:-.42), s=i%4<2?.045:-.045; const q=mesh(g,wire([[s,Math.sin(a)*.035,Math.cos(a)*.035],[0,Math.sin(b)*(WHEEL-.10),Math.cos(b)*(WHEEL-.10)]],.0028,3,1),'#dfe3e6'); shine(q,.7); }
});
export function machine() {
  const c=new Body(LACK,.03); c.bin=.12;
  // Tank als een druppel, zadel van leer, gereedschapskist en koplamphuis.
  c.ball([0,.905,.20],[.128,.108,.225],{ k:.05 }).ball([0,.885,.02],[.092,.075,.20],{ k:.06 }).slab([0,.62,-.23],[.23,.20,.26],.05,{ k:.012 });
  const L=[[c.build({ cell:.021,box:[-.20,.44,-.45,.20,1.06,.50],shade:.6 }),null,{ gloss:.75 }]];
  const s=new Body(LEATHER,.04); s.bin=.12; s.ball([0,.835,-.22],[.135,.050,.17]).ball([0,.850,-.42],[.150,.058,.17]).ball([0,.80,-.05],[.075,.040,.12]); L.push([s.build({ cell:.024,box:[-.22,.70,-.66,.22,.96,.14],shade:.7 }),null,{ gloss:.18 }]);
  const hard=bake((g,{ mesh,rod,disc,curve,box,ball,lathe,group,ring })=>{
    const [F,R]=AXLES, tube=(p,c,r=.017,k=5,o=.7)=>shine(mesh(g,wire(p,r,8,p.length*k),c),o);
    // Spatborden: een gebogen schaal om elk wiel.
    for (const [z,a0,a1] of [[F,.10,2.35],[R,.62,3.05]]) { const r=WHEEL+.045, n=26, pos=[], idx=[]; for (let i=0; i<=n; i++) for (let j=0; j<=6; j++) { const a=a0+(a1-a0)*i/n, w=(j/6*2-1), q=r-.052*w*w; pos.push(w*.072,WHEEL+Math.sin(a)*q,z+Math.cos(a)*q); if (i<n&&j<6) { const p=i*7+j; idx.push(p,p+1,p+7,p+1,p+8,p+7); } } const m=new THREE.BufferGeometry(); m.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); m.setIndex(idx); m.computeVertexNormals(); shine(mesh(g,m,LACK),.75); }
    // Frame, voorvork met veer, stuur en spiegelende koplamp.
    tube([[0,.90,.40],[0,.62,.36],[0,.30,.24],[0,.24,-.05],[0,.27,-.22]],DARK,.020); tube([[0,.90,.40],[0,.80,.05],[0,.72,-.28]],DARK,.018); for (const s of both) { tube([[s*.05,.72,-.25],[s*.085,.52,-.44],[s*.085,WHEEL,R]],DARK,.014,3); tube([[s*.05,.27,-.18],[s*.085,WHEEL,R]],DARK,.014,2); shine(rod(g,STEEL,[s*.088,.70,-.40],[s*.088,.40,-.62],.024),.8);
      shine(rod(g,STEEL,[s*.082,WHEEL,F],[s*.082,.98,.44],.021),.9); shine(rod(g,LACK,[s*.082,.62,.612],[s*.082,.94,.455],.031),.7);
      tube([[0,1.03,.42],[s*.12,1.06,.41],[s*.24,1.12,.36],[s*.36,1.11,.24]],STEEL,.012,6,.9); shine(rod(g,DARK,[s*.33,1.112,.272],[s*.41,1.105,.185],.019),.2); tube([[s*.31,1.10,.30],[s*.37,1.10,.27],[s*.42,1.09,.22]],STEEL,.006,3,.9);
      rod(g,DARK,[s*.06,.33,.02],[s*.20,.33,.02],.017); rod(g,DARK,[s*.07,.42,-.40],[s*.20,.42,-.40],.015); }
    for (const y of [.98,.76]) shine(box(g,STEEL,0,y,y>.9?.445:.55,.20,.03,.07,.01),.8);
    const lamp=group(g,0,.905,.60); lamp.rotation.x=Math.PI/2; shine(lathe(lamp,LACK,[[.0,-.13],[.05,-.12],[.090,-.06],[.098,.0]],28),.8); shine(lathe(lamp,STEEL,[[.098,-.005],[.106,.004],[.104,.018],[.094,.022]],32),.95); shine(lathe(lamp,'#fff3cf',[[.094,.016],[.06,.032],[0,.038]],28),1);
    // Motorblok: carter, schuine cilinder met koelribben, uitlaat en ketting.
    shine(mesh(g,new THREE.SphereGeometry(1,24,16).scale(.105,.15,.175).translate(0,.36,.05),'#a9afb2'),.55); const cv=shine(disc(g,'#c3c8cb',.105,.35,.07,.095,.03,.085,28),.8); cv.rotation.z=-Math.PI/2; const cw=shine(disc(g,'#c3c8cb',-.105,.35,.02,.11,.03,.10,28),.8); cw.rotation.z=Math.PI/2;
    const cyl=group(g,0,.44,.11); cyl.rotation.x=.20; for (let i=0; i<9; i++) shine(disc(cyl,i>6?'#b9bfc3':'#8f9699',0,.06+i*.031,0,i>6?.098:.092,.012,i>6?.098:.092,22),.5); disc(cyl,'#63696c',0,.18,0,.068,.28,.068,18); shine(disc(cyl,'#c9ced1',0,.345,0,.075,.05,.045,18),.7);
    tube([[.045,.70,.25],[.10,.66,.36],[.125,.46,.39],[.13,.29,.22],[.135,.27,-.08],[.14,.29,-.30]],STEEL,.024,6,.95); const pipe=group(g,.145,.305,-.62); pipe.rotation.x=Math.PI/2-.05; shine(lathe(pipe,STEEL,[[.0,-.36],[.022,-.355],[.030,-.33],[.052,-.24],[.054,.26],[.034,.33],[.030,.36],[.0,.355]],20),.95);
    shine(mesh(g,new THREE.SphereGeometry(1,18,12).scale(.05,.055,.085).translate(-.10,.60,.05),STEEL),.8); const ch=box(g,'#4a4744',-.098,.36,-.33,.022,.10,.60,.01); ch.rotation.x=.02;
    // Rijwielplaat, achterlicht en sierlijnen op de tank.
    shine(ball(g,'#b3261e',0,.60,R-.33,.034,.034,.03),.9); for (const s of both) tube([[s*.060,.985,.35],[s*.108,.945,.27],[s*.122,.90,.10],[s*.088,.875,-.06]],GOLD,.0045,5,.8); shine(disc(g,STEEL,0,1.013,.20,.035,.018,.032,20),.9);
    // Drager achter het zadel, waar de waaier op staat.
    for (const s of both) tube([[s*.075,.70,-.38],[s*.085,.78,-.56],[s*.085,.80,-.78]],DARK,.013,4); box(g,DARK,0,.80,-.66,.22,.022,.24,.008); });
  L.push([hard]); return join(L);
}
export const stand=()=>bake((g,{ rod })=>{ rod(g,DARK,[-.06,.30,-.04],[-.27,.015,.03],.016); rod(g,DARK,[-.30,.012,.045],[-.24,.012,.015],.018); });

/* ---------- berijders ---------- */
const COAT='#b8382c', CREAM='#efe2c6', SKIN='#c98d63', BOOT='#5a3521', SHELL='#f3ead6', SCARF='#e0a53c';
/* arms en legs: per kant [schouder, elleboog, hand] en [heup, knie, enkel, teen]. */
const S=1.44, stand0=s=>[[s*.085,.93,0],[s*.105,.50,.022],[s*.115,.09,-.015],[s*.150,.045,.115]];
const POSES={
  hold:{ arms:s=>[[s*.185,S-.01,-.005],[s*.330,1.20,-.005],[s*.420,.955,.035]],legs:stand0 },              // hand in hand met de buren
  cheer:{ arms:s=>[[s*.180,S+.01,-.005],[s*.355,1.64,.01],[s*.455,1.895,.03]],legs:stand0 },                // armen omhoog
  edge:{ arms:s=>s>0?[[.180,S+.01,-.005],[.41,1.575,.0],[.645,1.675,.02]]:[[-.185,S-.01,-.005],[-.330,1.20,-.005],[-.420,.955,.035]],legs:stand0 }, // buitenste: vrije arm wijd
  drive:{ hip:[0,.905,-.17],chest:[0,1.20,-.10],head:[0,1.545,-.035],arms:s=>[[s*.175,1.335,-.085],[s*.315,1.165,.075],[s*.370,1.125,.235]],legs:s=>[[s*.085,.90,-.14],[s*.205,.665,.155],[s*.165,.385,-.01],[s*.180,.335,.125]] },
  pillion:{ hip:[0,.920,-.44],chest:[0,1.215,-.43],head:[0,1.565,-.40],arms:s=>[[s*.180,1.355,-.42],[s*.420,1.470,-.40],[s*.660,1.560,-.38]],legs:s=>[[s*.085,.915,-.42],[s*.235,.720,-.13],[s*.175,.480,-.40],[s*.190,.425,-.27]] },
};
function clothe(P) {
  const c=new Body(COAT,.03), hip=P.hip||[0,.955,0], chest=P.chest||[0,1.275,-.004], head=P.head||[0,1.655,.008]; c.bin=.12;
  const T=frame(chest,chest.map((v,i)=>v-hip[i]),[0,0,1]), H=frame(head,[0,1,0],[0,0,1]);
  c.ball(T.p(0,.055,0),[.168,.150,.112],{ rot:T.rot() }).ball(T.p(0,-.08,.002),[.142,.150,.104],{ rot:T.rot(),k:.05 }).limb(T.p(-.13,.165,-.004),T.p(.13,.165,-.004),.052,.052,{ k:.05 });
  c.ball(hip,[.156,.105,.122],{ c:CREAM,k:.03 }).ball(T.p(0,-.275,.0),[.176,.095,.134],{ k:.018,edge:.012 });
  c.ball(T.p(0,-.175,.0),[.158,.021,.120],{ rot:T.rot(),c:LEATHER,k:.006,edge:.006 }).ball(T.p(0,-.175,.116),[.026,.021,.012],{ c:GOLD,k:.004,edge:.004 });
  for (const s of both) { const [a,e,h]=P.arms(s), [u,k,f,t]=P.legs(s), d=(p,q,m)=>p.map((v,i)=>v+(q[i]-v)*m);
    c.limb(a,e,.058,.044,{ k:.035 }).limb(e,d(e,h,.74),.043,.037,{ k:.02 }).limb(d(e,h,.62),d(e,h,.90),.045,.036,{ c:CREAM,k:.008,edge:.008 }).ball(h,[.040,.044,.036],{ c:CREAM,k:.02,edge:.012 });
    c.limb(u,k,.093,.060,{ c:CREAM,k:.035,edge:.03 }).ball(d(u,k,.42),[.098,.125,.098],{ c:CREAM,k:.04 }).limb(d(k,f,.06),d(k,f,.45),.063,.060,{ c:BOOT,k:.010,edge:.008 }).limb(d(k,f,.45),f,.060,.043,{ c:BOOT,k:.02 }).limb(f,t,.044,.038,{ c:BOOT,k:.02 }); }
  // Hoofd: sjaal, gezicht, helm met rand en een stofbril.
  c.limb(T.p(0,.17,.0),H.p(0,-.085,.0),.060,.054,{ c:SKIN,k:.02,edge:.012 }).ball(T.p(0,.215,.004),[.088,.034,.080],{ c:SCARF,k:.012,edge:.008,rot:T.rot([.12,0,0]) }).limb(T.p(.035,.20,.078),T.p(.055,.105,.118),.026,.018,{ c:SCARF,k:.012,edge:.008 });
  c.ball(H.p(0,-.004,.006),[.079,.092,.092],{ c:SKIN,k:.02,edge:.012 }).ball(H.p(0,-.070,.036),[.050,.040,.052],{ c:SKIN,k:.03 }).ball(H.p(0,-.030,.102),[.0135,.018,.017],{ c:SKIN,k:.018 }).limb(H.p(-.020,-.066,.085),H.p(.020,-.066,.085),.006,.006,{ c:'#a8644a',k:.006,edge:.005 });
  c.ball(H.p(0,.058,-.012),[.118,.104,.132],{ c:SHELL,k:.006,edge:.006 }).limb(H.p(-.066,.036,.094),H.p(.066,.036,.094),.016,.016,{ c:SHELL,k:.018,edge:.008 }).ball(H.p(0,-.015,-.052),[.106,.078,.088],{ c:SHELL,k:.02,edge:.006 });
  return { c,H };
}
const box=[-.76,-.02,-.72,.76,2.04,.36], up=[-.80,-.02,-.22,.80,2.04,.30];
/* rang 0 is van dichtbij, 4 van heel ver. */
export function rider(name,rang) {
  const P=POSES[name], { c,H }=clothe(P), sit=!!P.hip; if (rang>2) return doll(P,rang===3);
  if (rang<2) c.rough((x,y,z)=>y>1.5||y<.42?0:.0045*Math.sin(y*52+5*noise(x*7,y*5,z*7)*3+x*16)*noise(x*6+3,y*6,z*6)); // plooien in de stof
  const L=[[c.build({ cell:[.0165,.031,.050][rang],box:sit?box:up,shade:.75,floor:sit?null:0 })]];
  if (rang<2) for (const s of both) { L.push([orb(...H.p(s*.040,.004,.088),.036,.029,.020,H.rot([0,s*.32,0]),rang?8:18),'#3a4a50',{ gloss:1 }]); if (!rang) L.push([new THREE.TorusGeometry(1,.17,8,26).scale(.036,.029,.03).applyMatrix4(new THREE.Matrix4().makeRotationY(s*.32)).translate(...H.p(s*.040,.004,.096)),LEATHER],[wire([H.p(s*.070,.006,.078),H.p(s*.106,.02,.03),H.p(s*.116,.03,-.04)],.0075,5,8),LEATHER],[wire([H.p(s*.100,-.012,.02),H.p(s*.086,-.07,.045),H.p(s*.03,-.098,.088)],.0055,5,8),LEATHER]); }
  if (!rang) { const T=P.chest||[0,1.275,0]; for (let i=0; i<4; i++) L.push([orb(T[0]+.002,T[1]+.13-i*.068,T[2]+.112-.004*Math.abs(i-1.2),.0095,.0095,.006,[0,0,0],8),GOLD,{ gloss:.9 }]); }
  return join(L);
}
// Van ver: dezelfde houding uit kegeltjes en bolletjes.
function doll(P,fine) {
  const hip=P.hip||[0,.955,0], chest=P.chest||[0,1.275,0], head=P.head||[0,1.655,.01], L=[], bar=(a,b,r,q,c)=>{ const A=new THREE.Vector3(...a), d=new THREE.Vector3(...b).sub(A), g=new THREE.CylinderGeometry(q,r,d.length(),fine?6:5,1,true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize())).translate(A.x+d.x/2,A.y+d.y/2,A.z+d.z/2); L.push([g,c]); };
  const knob=(p,r,c,n=5)=>L.push([orb(...p,...(Array.isArray(r)?r:[r]),...(Array.isArray(r)?[[0,0,0],n]:[r,r,[0,0,0],n])),c]);
  if (fine) { knob([chest[0],chest[1]+.05,chest[2]],[.178,.165,.122],COAT,9); knob([(chest[0]+hip[0])/2,(chest[1]+hip[1])/2-.02,(chest[2]+hip[2])/2],[.158,.15,.118],COAT,8); knob([hip[0],hip[1]-.02,hip[2]],[.165,.10,.128],CREAM,8); bar([chest[0],chest[1]+.15,chest[2]],head,.06,.06,SKIN); knob([chest[0],chest[1]+.205,chest[2]+.01],[.09,.036,.085],SCARF,8);
    L.push([orb(head[0],head[1]+.045,head[2]-.012,.120,.108,.134,[0,0,0],10),SHELL],[orb(head[0],head[1]-.035,head[2]+.014,.078,.090,.090,[0,0,0],7),SKIN],[orb(head[0],head[1]+.004,head[2]+.078,.076,.026,.030,[0,0,0],7),'#3a3230',{ gloss:.6 }]);
    for (const s of both) { const [a,e,h]=P.arms(s), [u,k,f,t]=P.legs(s); knob(a,.062,COAT); knob(e,.046,COAT); knob(h,.050,CREAM); knob(k,.064,CREAM); bar(f,t,.045,.038,BOOT); knob(t,.040,BOOT); } }
  else bar([hip[0],hip[1]-.07,hip[2]],[chest[0],chest[1]+.17,chest[2]],.155,.165,COAT);
  if (!fine) L.push([orb(...head.map((v,i)=>v+(i===1?.03:0)),.115,.125,.125,[0,0,0],6),SHELL],[orb(head[0],head[1]-.06,head[2]+.045,.07,.07,.075,[0,0,0],5),SKIN]);
  for (const s of both) { const [a,e,h]=P.arms(s), [u,k,f,t]=P.legs(s); bar(a,e,.062,.045,COAT); bar(e,h,.045,.045,CREAM); bar(u,k,.105,.062,CREAM); bar(k,[t[0],t[1]-.02,(f[2]+t[2])/2],.062,.055,BOOT); } return join(L);
}

/* Lak, chroom en leer: glans spiegelt de lucht. sky en low zijn GLSL-kleuren. */
export function polish(options={},{ sky='vec3(.42,.52,.66)',low='vec3(.30,.20,.11)',glow='vec3(1.,.78,.48)' }={}) {
  const m=matte({ roughness:.72,...options }), old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old.call(m,s,r); s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`if (vGloss>.12) { vec3 e=normalize(vViewPosition), q=inverseTransformDirection(reflect(-e,normal),viewMatrix); float f=pow(1.-clamp(dot(e,normal),0.,1.),4.); vec3 env=mix(${low},mix(${glow},${sky},smoothstep(.05,.7,q.y)),smoothstep(-.10,.06,q.y)); outgoingLight=mix(outgoingLight,env*mix(diffuseColor.rgb,vec3(1.),.25+.75*f)*1.25,vGloss*(.30+.6*f)); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'glans'; return m;
}
