// De eerste magnetron, zo hoog als een koelkast, in de keuken van een nachtelijk eethuisje. Je voelt het gewicht aan de plek zelf:
// een paar kilo zweeft als een ballon aan een touwtje, honderden kilo's buigen de planken, duizenden zakken door de vloer en daarna steeds dieper de aarde in.
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { HEX, dome, lens, shadows } from './optics.js';
import { grove } from './hickville.js';
import { refit } from './narrow.js';
import { BACK, CELLAR, CUT, R, WIDE, X0, diner, halfWidth, plaatje, sag, tau } from './diner.js';

const SIZE=.4, OUT=3.62;      // de kast is getekend met 1 eenheid = 40 centimeter; bij OUT (nullen in de gok) breekt de vloer
const mix=(a,b,k)=>a+(b-a)*k;
let shapes;

// Glad metaal weerkaatst een warme keuken. Weegt hij bijna niets, dan staat hij bol als een ballon.
function metal(u) {
  const m=matte({ roughness:.5 },{ uniforms:u,head:'uniform float uPuff;\n',body:'float puffy=uPuff*sin(clamp((position.y-.1)/4.6,0.,1.)*3.1416); transformed.xz*=1.+puffy*.30; transformed.y+=uPuff*.10*(position.y-2.3);',key:'oven' }), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base(sh);
    sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec3 rv=reflect(-normalize(vViewPosition),normalize(vNormal)); float lamp=smoothstep(.12,.3,rv.y)*smoothstep(.75,.5,rv.y)*smoothstep(-.9,-.2,rv.x+rv.y*.4)*(1.-.8*smoothstep(.02,.0,abs(rv.x-.05)));
      vec3 room=mix(vec3(.13,.07,.04),vec3(.34,.30,.26),smoothstep(-.5,.7,rv.y))+vec3(1.,.82,.58)*lamp*.75; totalEmissiveRadiance+=room*diffuseColor.rgb*smoothstep(.35,1.,vGloss)*.85;`); };
  shadows(m); m.customProgramCacheKey=()=>'ovenstaal'; return m;
}
const machine=()=>bake((g,{ box,disc,ball,rod,ring,curve,group })=>{
  const steel='#b9c5cd', light='#dfe7ea', dark='#39434e', ink='#161c24', copper='#c9743c', S=(m,k=.72)=>shine(m,k), W=1.62, D=1.5;
  for (const s of [-1,1]) for (const z of [-.5,.5]) S(disc(g,dark,s*.6,.07,z,.1,.14),.4);
  box(g,ink,0,.24,0,W-.1,.24,D-.1,.03);
  S(box(g,steel,0,1.36,0,W,2.02,D,.09)); S(box(g,steel,0,4.14,0,W,.98,D,.13));
  // Rond de oven: zijwanden en achterwand, met een donkere holte ertussen.
  for (const s of [-1,1]) S(box(g,steel,s*.7,3.02,0,.22,1.38,D,.05)); S(box(g,steel,0,3.02,-.62,W-.1,1.38,.26,.03));
  box(g,'#6d5230',0,3.02,-.44,1.3,1.32,.06,.01); for (const y of [2.4,3.64]) box(g,'#8a6a3c',0,y,.0,1.3,.05,1.2,.01);
  for (const s of [-1,1]) box(g,'#d99a3e',s*.575,3.02,-.02,.03,1.3,1.4,.01);
  // Ovendeur: chromen lijst om een ruit, met een stevige hendel.
  const door=(y,w,h,r,z,color,k)=>S(box(g,color,0,y,z,w,h,.07,r),k);
  for (const s of [-1,1]) { S(box(g,light,s*.62,3.02,.77,.2,1.36,.12,.05),.95); S(box(g,light,0,3.02+s*.6,.77,1.42,.2,.12,.05),.95); }
  for (const s of [-1,1]) { box(g,ink,s*.515,3.02,.8,.03,1.03,.09,.01); box(g,ink,0,3.02+s*.505,.8,1.05,.03,.09,.01); }
  S(rod(g,light,[.64,2.62,.98],[.64,3.42,.98],.045),1); for (const y of [2.68,3.36]) S(rod(g,steel,[.64,y,.8],[.64,y,.98],.035),.9);
  for (const y of [2.6,3.44]) S(box(g,steel,-.74,y,.8,.1,.2,.1,.03),.8);
  // Bedieningspaneel: twee grote draaiknoppen, een schakelaar en een lampje.
  S(box(g,dark,0,4.12,.75,1.34,.6,.05,.05),.35);
  for (const x of [-.4,.14]) { const k=group(g,x,4.12,.8); k.rotation.x=Math.PI/2; S(disc(k,light,0,0,0,.2,.05),1); disc(k,ink,0,.05,0,.145,.12); S(box(k,light,0,.115,-.05,.03,.02,.16,.006),.8); for (let i=0; i<9; i++) { const a=(i/8-.5)*4.4; box(g,'#e8e2d0',x+Math.sin(a)*.245,4.12+Math.cos(a)*.245,.785,.018,.018,.01,.003); } }
  S(ball(g,'#ff4a36',.5,4.24,.8,.055,.055,.04),.9); S(rod(g,light,[.5,4.02,.78],[.5,3.94,.92],.022),1); S(disc(g,light,.5,4.02,.78,.055,.04),.9).rotation.x=Math.PI/2;
  // Rooster onderin, klinknagels, dakje.
  S(box(g,dark,0,1.32,.745,1.3,1.5,.03,.05),.3); for (let i=0; i<11; i++) { const l=S(box(g,light,0,.7+i*.125,.775,1.16,.075,.05,.015),.7); l.rotation.x=.5; }
  for (const s of [-1,1]) for (const y of [.5,2.22,3.78,4.46]) S(ball(g,light,s*.72,y,.755,.03,.03,.02),1);
  S(box(g,light,0,4.66,0,W-.3,.08,D-.3,.03),.6); for (let i=0; i<7; i++) box(g,ink,-.48+i*.16,4.71,0,.07,.02,.9,.005);
  // Waterleidingen: dit apparaat moest met water gekoeld worden.
  for (const [z,y] of [[-.3,3.9],[.08,3.55]]) { S(curve(g,copper,[[.8,y,z],[.94,y,z],[.98,y-.08,z],[.98,2,z],[.98,.55,z],[.96,.45,z],[.8,.45,z]],.05),.9); for (const h of [1.2,2.7]) S(box(g,steel,.93,h,z,.14,.07,.2,.02),.7); }
  const v=group(g,1.07,2.05,.08); v.rotation.z=Math.PI/2; S(ring(v,'#c8332b',0,0,0,.14,.025),.6).rotation.x=Math.PI/2; for (const a of [0,Math.PI/2]) S(box(v,'#c8332b',0,0,0,.26,.02,.03,.005),.5).rotation.y=a;
  for (let i=0; i<6; i++) box(g,ink,.815,3.9+i*.09,-.35+.0*i,.01,.04,.5,.004);
});
// Klinknagels langs alle naden, zoals bij een schip.
const rivets=()=>bake((g,{ ball })=>{ const p=(x,y,z,q=1)=>shine(ball(g,'#e3eaec',x,y,z,.024,.024,.024),.9); for (const s of [-1,1]) { for (let i=0; i<17; i++) p(s*.765,.45+i*.118,.752); for (let i=0; i<6; i++) p(s*.765,3.76+i*.15,.752); for (const z of [-.66,.66]) for (let i=0; i<33; i++) p(s*.812,.45+i*.127,z); for (let i=0; i<9; i++) { p(s*.812,2.28,-.55+i*.138); p(s*.812,3.73,-.55+i*.138); } } for (let i=0; i<12; i++) { p(-.66+i*.12,2.30,.752); p(-.66+i*.12,3.74,.758); p(-.66+i*.12,4.55,.752); p(-.66+i*.12,.42,.752); } });
// Een gepofte korrel: een paar witte wolkjes met een bruin velletje.
const popped=()=>join([[orb(0,0,0,.05,.045,.05,undefined,8),'#fff6dd'],[orb(.045,.02,.01,.04,.036,.038,undefined,8),'#fffbef'],[orb(-.035,.03,.02,.042,.038,.036,undefined,8),'#fff3cf'],[orb(0,.04,-.035,.038,.035,.036,undefined,8),'#ffe9b4'],[orb(.0,-.035,.025,.022,.016,.02,undefined,6),'#c98a34']]);
/* Wat op de vloer staat en mee zakt: een kruk, een emmer met zwabber, een kist aardappels, een hond die op popcorn wacht. */
const stool=()=>bake((g,{ disc,rod,ring })=>{ const S=shine; S(disc(g,'#c23c2e',0,.735,0,.185,.075,.175,36),.6); S(disc(g,'#e9eef0',0,.700,0,.190,.030,.190,36),1); S(rod(g,'#d5dde0',[0,.06,0],[0,.70,0],.030),1); S(disc(g,'#cfd8dc',0,.03,0,.19,.05,.10,32),.95); S(ring(g,'#d5dde0',0,.27,0,.135,.012),1).rotation.x=Math.PI/2; for (let i=0; i<4; i++) S(rod(g,'#d5dde0',[0,.27,0],[Math.sin(i*tau/4)*.135,.27,Math.cos(i*tau/4)*.135],.009),.9); });
const pail=()=>bake((g,{ lathe,rod,ball })=>{ const S=shine; S(lathe(g,'#8fa3ad',[[0,0],[.125,0],[.165,.27],[.172,.275],[.158,.27],[.12,.03],[0,.03]],30),.75); lathe(g,'#7fb8c4',[[0,.20],[.148,.20]],26); rod(g,'#c99a62',[.05,.12,0],[-.34,1.42,-.10],.015); for (let i=0; i<16; i++) { const a=i/16*tau; g.add(new THREE.Mesh(wire([[.045,.30,0],[.05+.07*Math.sin(a),.26,.07*Math.cos(a)],[.05+.12*Math.sin(a),.10,.12*Math.cos(a)]],.016,5,8),new THREE.MeshStandardMaterial({ color:i%2?'#eee4cc':'#dccfb2' }))); } });
const crate=()=>bake((g,{ box,ball })=>{ for (const q of [0,1,2]) for (const s of [-1,1]) { box(g,'#bd8d57',0,.055+q*.10,s*.21,.60,.078,.02); box(g,'#ab7c4a',s*.295,.055+q*.10,0,.02,.078,.42); } for (const s of [-1,1]) for (const z of [-1,1]) box(g,'#8f6438',s*.275,.16,z*.19,.04,.31,.035); box(g,'#8a6238',0,.02,0,.56,.02,.38); for (let i=0; i<26; i++) ball(g,['#b08a58','#a27c4c','#bf9a68'][i%3],-.22+(i%6)*.088+.03*rnd(i),.25+.06*rnd(i+3)+(i>17?.05:0),-.14+Math.floor(i/6)%4*.09,.058,.046,.05).rotation.set(rnd(i)*3,rnd(i+1)*3,0); });
const dog=()=>{ const c=new Clay('#a9693c',.035), W='#f4ead8';
  c.ball([0,.13,-.12],[.125,.12,.15]).limb([0,.17,-.10],[0,.345,.055],.115,.088).ball([.075,.085,-.05],[.055,.075,.105],{ both:true }).ball([.085,.025,.045],[.030,.022,.060],{ both:true,k:.02 }).limb([.052,.26,.09],[.052,.045,.115],.038,.026,{ both:true,k:.03 }).ball([.052,.024,.135],[.032,.024,.045],{ both:true,k:.018,c:W,edge:.02 }).ball([0,.25,.115],[.062,.105,.045],{ c:W,edge:.03 }).tube([[0,.07,-.24],[.05,.06,-.33],[.13,.10,-.37],[.18,.17,-.35]],[.030,.028,.022,.013],{ k:.03 });
  c.limb([0,.34,.05],[0,.43,.085],.072,.066).ball([0,.475,.085],[.092,.083,.095]).limb([0,.462,.13],[0,.447,.225],.052,.040,{ k:.035,c:W,edge:.025 }).ball([.078,.455,.045],[.022,.080,.048],{ both:true,k:.02,c:'#7d4526',edge:.015,rot:[0,0,.22] }).paint([0,.53,.14],[.018,.07,.08],W,{ soft:.4,power:.95 }).rough((x,y,z)=>(noise(x*60,y*26,z*60)-.5)*.010);
  return join([[c.build({ cell:.0092,box:[-.18,-.02,-.45,.24,.60,.32],floor:0,shade:.75 })],[orb(0,.468,.262,.020,.015,.014),'#1c1512',{ gloss:.9 }],...[-1,1].flatMap(s=>[[orb(s*.038,.497,.163,.0165,.0185,.012,undefined,12),'#1a1210',{ gloss:1 }],[orb(s*.038-.005,.504,.173,.0045,.0045,.003,undefined,6),[4,4,4]]]),[new THREE.TorusGeometry(.080,.012,8,28).rotateX(Math.PI/2-.35).translate(0,.372,.066),'#2c7276',{ gloss:.3 }],[orb(0,.335,.148,.016,.018,.008),'#e6b24e',{ gloss:.9 }]]); };

const SKY=HEX+`uniform float uUp; float h2(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
  vec3 heaven(vec3 d){ float y=d.y+.10; vec3 a=mix(hex(118.,150.,168.),hex(44.,92.,128.),smoothstep(-.12,.16,y)); a=mix(a,hex(16.,44.,82.),smoothstep(.12,.55,y)); vec3 s=mix(hex(8.,14.,34.),hex(14.,38.,66.),smoothstep(1.,-.4,abs(d.y-.3*d.x))); vec2 q=vec2(atan(d.x,d.z)*30.,asin(clamp(d.y,-1.,1.))*30.), f=floor(q); float r=h2(f), st=step(.76,r)*smoothstep(.05+.05*h2(f+1.),.01,length(fract(q)-vec2(.3+.4*h2(f+7.),.3+.4*h2(f+3.)))); return mix(a,s,uUp)+st*vec3(1.,.94,.82)*mix(smoothstep(.05,.4,y)*.8,.9,uUp); }`;
// Hoe diep de onderkant ligt en wat er in beeld moet (nullen in de gok).
const DEEP=[[OUT,CELLAR],[4.0,CELLAR],[4.3,-3.5],[5,-7.2],[6,-12.2],[7,-16.8],[8,-21.6],[9,-R-1.0]];
const VIEW=[[0,3.02,2.46,.93],[3.4,3.02,2.46,.93],[4.0,3.5,3.15,.55],[4.4,4.9,4.6,-.1],[5,7.9,7.3,-2.2],[6,12.5,10.8,-5.8],[7,21,19.5,-14.5],[7.8,30.5,30,-23.3],[9,30.5,30,-23.3]];
const read=(L,l,k)=>{ let i=1; while (i<L.length-1&&L[i][0]<l) i++; const a=L[i-1], b=L[i], t=clamp((l-a[0])/(b[0]-a[0])); return mix(a[k],b[k],t); };

export function oven(root,kit,item) {
  const scene=root.parent, u={ uPuff:{ value:0 } }, { group,mesh,batch }=kit;
  shapes??={ machine:machine(),rivets:rivets(),popped:popped(),stool:stool(),pail:pail(),crate:crate(),dog:dog(),pole:(()=>{ const g=new THREE.CylinderGeometry(.055,.062,1,12,14).translate(0,.5,0), n=g.attributes.position.count; g.setAttribute('color',new THREE.Float32BufferAttribute(Array.from({ length:n*3 },(_,i)=>[.42,.22,.10][i%3]*(.85+.3*rnd(i/3|0))),3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(new Float32Array(n),1)); return g; })() };
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight); mood(root,{ sky:.95,skyColor:'#bcd2e0',groundColor:'#6b4a34',key:1.75,keyColor:'#ffdcae',rim:.7,rimColor:'#8fb8e8' });
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.radius=5; sun.shadow.bias=-.0006; scene.add(sun.target); rim.position.set(-2,3,-1);
  const uUp={ value:0 }; dome(root,SKY,{ uUp }); const place=diner(root,kit), { all,skin }=place, far=grove(all,kit,{ R,z:CUT }), steel=metal(u);
  const cab=group(all); cab.scale.setScalar(SIZE); for (const g of [shapes.machine,shapes.rivets]) { const m=mesh(cab,g,steel); m.castShadow=m.receiveShadow=true; }
  // In de oven: warm licht, een schaal en ploppende popcorn.
  const heart=mesh(cab,new THREE.PlaneGeometry(1.24,1.22),new THREE.MeshBasicMaterial({ color:'#ffb545' }),0,3.02,-.4); mesh(cab,new THREE.CylinderGeometry(.42,.27,.3,28,1,true),new THREE.MeshPhongMaterial({ color:'#e8f7ff',transparent:true,opacity:.4,side:THREE.DoubleSide,shininess:120,depthWrite:false }),0,2.6,.2);
  const corn=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.7,emissive:'#7a4a10',emissiveIntensity:.5 }), pops=batch(cab,shapes.popped,corn,70), pane=mesh(cab,new THREE.PlaneGeometry(1.03,1.0),new THREE.MeshPhongMaterial({ color:'#fff0cf',transparent:true,opacity:.12,shininess:160,specular:'#ffffff',depthWrite:false }),0,3.02,.8); pane.renderOrder=3;
  const spot=plaatje(128,128,x=>{ const g=x.createRadialGradient(64,64,0,64,64,64); for (let i=0; i<=8; i++) { const v=Math.round(255*(1-i/8)**2.2); g.addColorStop(i/8,`rgb(${v},${v},${v})`); } x.fillStyle=g; x.fillRect(0,0,128,128); }), glow=(p,w,h,c)=>{ const m=mesh(p,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({ map:spot,color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false })); m.renderOrder=4; return m; };
  const shine1=glow(cab,4.4,4.4,'#6a3a10'); shine1.position.set(0,3.02,.95); const hearth=new THREE.PointLight('#ffa040',3.2,4.5,1.6); all.add(hearth);
  // Hanglampen boven het werk.
  const lamps=[[-1.25,2.42,.0],[1.72,2.42,.0]].map(p=>{ const g=group(all,p[0],3.3,p[2]), m=mesh(g,bake((q,{ lathe,rod,ball })=>{ rod(q,'#2c2e34',[0,0,0],[0,-.70,0],.010); shine(lathe(q,'#2c7276',[[.05,.0],[.055,-.06],[.10,-.10],[.24,-.20],[.245,-.215],[.225,-.205],[.09,-.115],[0,-.10]],36),.7).position.y=-.68; const b=ball(q,'#fff',0,-.86,0,.055); b.material=new THREE.MeshBasicMaterial({ color:new THREE.Color('#ffd48a').multiplyScalar(2.2) }); }),skin); m.castShadow=false; const h=glow(g,1.1,1.1,'#7a5220'); h.position.set(0,-.88,.06); const l=new THREE.PointLight('#ffc27a',5.5,5.5,1.7); l.position.set(0,-1.12,.05); g.add(l); return g; });
  const bulb=group(all,-.95,-.30,-.2); { mesh(bulb,bake((q,{ rod,ball,disc })=>{ rod(q,'#2c2420',[0,0,0],[0,-.42,0],.008); disc(q,'#3a3430',0,-.44,0,.025,.06); const b=ball(q,'#fff',0,-.51,0,.045,.055,.045); b.material=new THREE.MeshBasicMaterial({ color:new THREE.Color('#ffd48a').multiplyScalar(2) }); }),skin); glow(bulb,.9,.9,'#6a4218').position.set(0,-.51,.05); const l=new THREE.PointLight('#ffb868',4.2,5,1.6); l.position.y=-.55; bulb.add(l); }
  // Stutten in de kelder die krom gaan staan.
  const uBow={ value:0 }, bowed=matte({ roughness:.8 },{ uniforms:{ uBow },head:'uniform float uBow;\n',body:'transformed.x+=uBow*sin(position.y*3.1416);',key:'stut' }); const poles=[[X0-.60,.55],[X0+.60,.55],[X0-.60,-.75],[X0+.60,-.75]].map(([x,z],i)=>{ const m=mesh(all,shapes.pole,bowed,x,CELLAR,z); m.castShadow=true; return m; });
  // Losse spullen op de vloer: ze staan scheef als de vloer dat staat.
  const loose=[[shapes.stool,-1.12,.42],[shapes.stool,-1.78,.28],[shapes.pail,2.40,.05],[shapes.crate,1.58,.40],[shapes.dog,-.52,.78]].map(([g,x,z],i)=>{ const o=mesh(all,g,skin); o.castShadow=o.receiveShadow=true; o.userData={ x,z }; return o; }); const hound=loose[4];
  const bits=batch(all,shapes.popped,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.8 }),16); bits.mesh.castShadow=true;
  // Het touwtje: van een oog in de vloer naar de poot van de kast, met een strik.
  const cord=mesh(all,new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({ color:'#d8453a',roughness:.7 })), eye=mesh(all,bake((g,{ ring,disc,ball })=>{ shine(disc(g,'#c9d0d6',0,.008,0,.05,.016),.9); shine(ring(g,'#c9d0d6',0,.05,0,.032,.008),.9); for (const s of [-1,1]) { const m=ring(g,'#d8453a',s*.050,.075,.01,.034,.009); m.rotation.y=.5*s; m.scale.y=.7; } ball(g,'#d8453a',0,.075,.01,.016); }),skin,X0,0,.36); cord.castShadow=true;
  const steam=batch(all,new THREE.IcosahedronGeometry(1,2),new THREE.MeshBasicMaterial({ color:'#fff4e4',transparent:true,opacity:.10,depthWrite:false }),12);

  let aim=()=>{}; const see=lens(scene,item,{ near:.1,far:500,room:.96 }), Q=V(), s={ l:0,on:0,y:0 }; let n=0, first=true, span=0, corded=-1; refit(scene,see,()=>aim());
  return { width:4,height:4,dir:[0,.2,1],look:[0,1,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), k=glide(dt,5); if (!s.on&&n) s.l=dt?Math.max(1.2,Math.min(lg,1.6)):lg; if (n||s.on>.02) s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0015) s.l=lg; const want=n?1:0; s.on+=(want-s.on)*glide(dt,6); if (Math.abs(want-s.on)<.004) s.on=want;
      const l=mix(1.2,s.l,s.on), w=10**Math.min(l,4), hole=l>OUT, kg=smooth(1.25,2.0,l), D=kg*.56*(w/4000)**.55, snap=smooth(2.0,3.5,l), U=place.u;
      U.uSag.value=D; U.uSnap.value=snap; U.uHole.value=hole?1:0; U.uTear.value=clamp((l-1.75)/1.75); place.rubble.visible=hole&&l<4.15; place.shaft.visible=l>4.02;
      // Omhoog als een ballon, omlaag door vloer en kelder.
      const light=(1-smooth(0,1.02,l))*s.on, up=.62*light+(light?.030*Math.sin(t*1.1)*light:0), deep=hole?read(DEEP,l,1):-D; s.y+=(deep-s.y)*(dt?glide(dt,hole?7:12):1); if (Math.abs(deep-s.y)<.001) s.y=deep; const y=hole?Math.min(s.y,-D):-D, sc=halfWidth(y); U.uDeep.value=l>4.02?Math.min(CELLAR-.06,y+.01):CELLAR+.02;
      u.uPuff.value=light*(1+.05*Math.sin(t*1.6)); cab.scale.setScalar(SIZE*sc); cab.position.set(X0+.05*Math.sin(t*.8)*light,y+up,mix(-.05,CUT-1.15*sc,smooth(4,4.6,l))); cab.rotation.z=(.075*Math.sin(t*.9)+.035)*light+(hole?mix(-.05,.07,smooth(3.7,5,l)):.006*D*0); cab.rotation.x=0;
      const heat=.92+.08*Math.sin(t*3.1); heart.material.color.setRGB(1,.56+.05*Math.sin(t*3.1),.14); shine1.material.color.setRGB(.17*heat,.085*heat,.02*heat); hearth.position.set(cab.position.x,cab.position.y+1.2*sc,cab.position.z+.75*sc); hearth.intensity=3.4*sc*sc*heat; hearth.distance=4.5*sc;
      pops.update(62,(o,i)=>{ if (i<46) { const r=.36*Math.sqrt((i%23+.5)/23), g=i*2.4; o.position.set(Math.sin(g)*r,2.62+(i<23?0:.1)+.08*rnd(i),.2+Math.cos(g)*r); } else { const q=(t*(.55+.3*rnd(i))+rnd(i+9))%1, a=(rnd(i+30)-.5)*.75; o.position.set(a*(.4+q),2.75+3.0*q*(1-q)*(.6+.5*rnd(i+4)),.2+(rnd(i+60)-.5)*.4); } o.rotation.set(i+t*(i<46?0:2),i*2,i*3); o.scale.setScalar(1.15); return '#ffffff'; });
      const dip=(x,z)=>hole?-(z>-.85?.42*Math.max(0,1.35-Math.abs(x-X0))**2:0):-D*sag(x,z,snap);
      loose.forEach((o,i)=>{ let { x,z }=o.userData; if (hole&&i===4) x=-1.42, z=.86; else if (hole&&i===0) x=-1.50, z=-.35; else if (hole&&i===3) x=1.78; const a=dip(x-.16,z), b=dip(x+.16,z); o.position.set(x,(a+b)/2,z); o.rotation.set(0,[.3,1,.2,-.25,.72][i],Math.atan2(b-a,.32),'ZYX'); });
      hound.rotation.y=hole?1.25:mix(.80,.62,light); hound.position.y+=.004*Math.sin(t*2.2);
      bits.update(14,(o,i)=>{ let x=X0+(rnd(i+3)<.5?-1:1)*(.50+1.5*rnd(i)), z=.40+.60*rnd(i+7); if (Math.abs(x+.52)<.24&&z>.55) x-=.5; if (Math.abs(x-1.58)<.36) x-=.62; x=X0+(x-X0)*(1-.35*smooth(.05,.5,D)); if (hole&&Math.abs(x-X0)<.85) x=X0+Math.sign(x-X0)*(1.0+.5*rnd(i)); o.position.set(x,dip(x,z)+.022,z); o.rotation.set(i,i*2,i*3); o.scale.setScalar(.50); });
      for (const [i,m] of poles.entries()) { const Y=dip(m.position.x,m.position.z)-.335; m.visible=!hole; m.scale.set(1,Y-CELLAR,1); } uBow.value=.30*D**.8;
      bulb.position.y=-.33+dip(-.95,-.2); lamps.forEach((g,i)=>{ g.rotation.z=.02*Math.sin(t*.7+i*2); });
      // Touw, alleen zolang hij wil opstijgen.
      const tie=light>.02; cord.visible=eye.visible=tie; if (tie&&Math.abs(corded-t)>1e-4) { corded=t; Q.set(0,.07,.46*SIZE).applyEuler(cab.rotation).add(cab.position); cord.geometry.dispose(); const a=[X0,.075,.36], b=[Q.x,Q.y,Q.z], q=.05*Math.sin(t*.8); cord.geometry=wire([a,[mix(a[0],b[0],.35)+.006+q*.10,mix(a[1],b[1],.35),mix(a[2],b[2],.35)],[mix(a[0],b[0],.7)-.004+q*.12,mix(a[1],b[1],.7),mix(a[2],b[2],.7)],b],.0085,6,18); } eye.scale.setScalar(tie?smooth(0,.12,light):1);
      steam.update(12,(o,i)=>{ const q=(t*.16+i/12)%1; o.position.set(-2.80+.10*Math.sin(q*7+i)-.10*q,1.16+q*.85,BACK+.38+.05*Math.sin(i)); o.scale.setScalar(.03+.10*q*(1-q*.6)); });
      uUp.value=smooth(5.2,7.0,l); far.visible=l>3.7;
      aim=()=>{ see.used=0;
      const slim=smooth(1.05,.70,see.wide), W=read(VIEW,l,1)*(1-.36*slim*smooth(4.4,3.8,l)), H=read(VIEW,l,2), C=read(VIEW,l,3); see.turn=mix(-.085,-.03,slim)*smooth(6.5,3.8,l)+.012*Math.sin(t*.13); see.tilt=mix(.085,.05,smooth(4,6,l)); const mid=mix(0,X0,slim*smooth(4.4,3.8,l));
      if (Math.abs(W/span-1)>.02) { span=W; const r=Math.min(W*1.25,34); sun.target.position.set(0,C,-.5); sun.position.set(-1.3*r,C+1.5*r,2.3*r); Object.assign(sun.shadow.camera,{ left:-r,right:r,top:r,bottom:-r,near:.1,far:r*6 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias=.006*r; sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); }
      for (const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]) see.put(mid+a*W,C+b*H,b<0?CUT:mix(BACK,CUT,.4)); }; aim();
    }};
}
