/* Een kinderkamer bij het eerste licht, met precies zoveel slapende baby's in de wieg als de gok. De wieg groeit mee: eerst een rij, dan een veld;
   de muur moet eruit, en ten slotte liggen ze tot aan de horizon en komt de zon op tussen de spijlen. Zonder gok is het bedje nog leeg.
   Eén eenheid is ongeveer 35 centimeter; de bovenkant van het matras ligt op nul. */
import * as THREE from 'three';
import { bake } from '../craft.js';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { blotTexture, matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { tau } from './kit.js';
import { HEX, dome, grit, lens } from './optics.js';
import { drape, pane, planks } from './interior.js';

const mix=(a,b,k)=>a+(b-a)*k, FLOOR=-1.95, STEP=.94, DEEP=2.02, FRONT=5.2, NEAR=12, MID=52, LOW=620, SUN=V(-.62,.56,.55).normalize();
const PASTEL=['#f6b3a6','#f7d79a','#a9d9c4','#c9b8ec','#a9cdee','#f4c3d2','#f3ead6'], TONES=['#f6c8a8','#d29a70','#a87048','#ecb48c','#8f5c3e','#f8d5ba'];

/* ---------- de baby's ---------- : op hun rug, kruin naar -z, ingepakt in een doek, met een gebreid mutsje */
const LIE=g=>g.scale(1.20,1.20,1.20).rotateX(-Math.PI/2+.42).translate(0,.43,-.62);
function face(cell,fine) {
  const line=[.20,.085,.075], skin=[1,1,1], blush=[1,.70,.64], c=new Clay(skin,.06);
  c.ball([0,.07,-.01],[.300,.285,.280]).ball([0,-.07,.04],[.262,.205,.215]).ball([.135,-.100,.120],[.135,.112,.125],{ both:true,k:.07 }).ball([0,-.200,.130],[.080,.050,.070],{ k:.06 });
  if (fine) c.ball([0,-.062,.272],[.036,.030,.032],{ k:.035 }).ball([.112,-.030,.218],[.068,.050,.050],{ both:true,k:.03 }).ball([0,-.142,.250],[.046,.019,.024],{ k:.018,c:[.86,.42,.40],edge:.012 }).ball([0,-.168,.243],[.034,.017,.022],{ k:.016,c:[.86,.42,.40],edge:.012 });
  c.paint([.165,-.105,.21],[.105,.085,.13],blush,{ both:true,soft:.6,power:.95 }).paint([0,-.062,.31],[.045,.035,.03],blush,{ soft:.6,power:.55 });
  const list=[[c.build({ cell,box:[-.36,-.36,-.34,.36,.40,.36],shade:.35 })]];
  for (const s of [-1,1]) { list.push([wire([[s*.054,-.036,.262],[s*.090,-.066,.268],[s*.128,-.068,.255],[s*.172,-.036,.222]],fine?.0088:.013,fine?5:3,fine?10:4),line]); if (fine) { for (let i=0; i<4; i++) { const x=.082+i*.024; list.push([wire([[s*x,-.064+.005*i*i*.5,.264-.006*i*i*.5],[s*(x+.009*i),-.090+.005*i*i*.5,.276-.006*i*i]],.0036,3,2),line]); } list.push([wire([[s*.065,.058,.268],[s*.112,.076,.252],[s*.160,.060,.218]],.0065,4,6),[.62,.42,.34]]); } }
  if (fine) list.push([wire([[-.044,-.152,.262],[0,-.157,.271],[.044,-.152,.262]],.0044,4,6),[.52,.22,.21]]);
  return list;
}
function fist() { const c=new Clay([1,1,1],.03); c.ball([0,0,0],[.075,.062,.070]); for (let i=0; i<4; i++) c.ball([-.048+i*.032,.03,.045],[.020,.026,.026],{ k:.010 }); c.ball([.066,.0,.03],[.022,.024,.038],{ k:.014 }); return c.build({ cell:.018,box:[-.13,-.11,-.12,.13,.11,.12],shade:.6 }).rotateX(-.5).translate(.21,.50,-.20); }
function cloth(cell,fine) {
  const b=new Clay([1,1,1],.10);
  b.limb([0,.24,-.30],[0,.17,.56],.315,.185).ball([0,.20,-.12],[.375,.27,.40]).ball([0,.13,.66],[.20,.15,.16]);
  // De omslag van de doek: twee lagen over elkaar, van de schouder naar de heup.
  if (fine) b.rough((x,y,z)=>{ const top=smooth(.10,.26,y), one=x*.86+z*.50+.02, two=-x*.80+z*.60+.36; return .042*smooth(-.012,.012,one)*top*smooth(.62,.30,z)+.034*smooth(-.012,.012,two)*top*smooth(.05,-.2,z)+(noise(x*7+3,y*6,z*4+x*3)-.5)*.034+.010*Math.sin((x*.5-z)*26+noise(x*5,1,z*5)*5)*smooth(.1,.7,z); });
  const body=b.build({ cell,box:[-.50,-.10,-.66,.50,.62,.92],floor:0,shade:.75 });
  const h=new Clay([1.12,1.12,1.12],.03); h.ball([0,.075,-.045],[.332,.322,.305]).ball([0,-.055,.215],[.236,.232,.25],{ cut:true,k:.025 }).ball([0,-.36,.0],[.5,.14,.5],{ cut:true,k:.03 });
  if (fine) { const n=22; for (let i=0; i<n; i++) { const a=-.95+i/(n-1)*(Math.PI+1.9), x=.232*Math.cos(a), y=-.05+.228*Math.sin(a), z=.165-.32*Math.max(0,x*x+(y-.07)**2-.03); if (y>-.23) h.ball([x,y,z],[.030,.030,.034],{ k:.02,c:[1.35,1.32,1.26],edge:.01 }); } h.ball([0,.40,-.10],[.072,.066,.072],{ k:.012,c:[1.35,1.32,1.26],edge:.01 }); }
  return [[body],[LIE(h.build({ cell:cell*.82,box:[-.42,-.40,-.42,.42,.52,.34],shade:.55 }))]];
}
const egg=(x,y,z,a,b,c,s=6)=>new THREE.SphereGeometry(1,s,Math.max(4,s-2)).applyMatrix4(new THREE.Matrix4().makeScale(a,b,c).setPosition(x,y,z));
let made;
function babies() {
  const near=LIE(join(face(.031,true)));
  return { skin:[near,join([[near],[fist()]]),LIE(join(face(.078,false))),join([[LIE(egg(0,-.03,.06,.25,.25,.23,6)),[1,.95,.93]]])],
    cloth:[join(cloth(.054,true)),join(cloth(.112,false)),join([[egg(0,.19,.12,.36,.27,.72),[.92,.92,.92]],[LIE(egg(0,.09,-.06,.33,.31,.30)),[1.1,1.1,1.1]]])] };
}
// Tricot: fijne steken op het mutsje, en per doek stippen, strepen of effen.
function knit(u) {
  const m=matte({ roughness:.94 }), old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vL; varying float vKind; attribute float aKind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position; vKind=aKind;');
    s.fragmentShader='varying vec3 vL; varying float vKind;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { float cap=smoothstep(-.30,-.36,vL.z)*smoothstep(.20,.34,vL.y-(vL.z+.4)*.6); float w=fwidth(vL.x)*2.+1e-4, fine=clamp(1.3-w*55.,0.,1.); vec2 q=vL.xz+vec2(vL.y*.55*sign(vL.x)*smoothstep(.0,.2,abs(vL.x)),.14*abs(vL.x));
        float rib=.5+.5*sin((vL.x+.25*abs(fract(vL.z*26.)-.5)*.12)*190.); diffuseColor.rgb*=mix(1.,.86+.22*rib,cap*fine); vec3 ink=vec3(1.,.97,.90); float body=1.-smoothstep(-.40,-.44,vL.z);
        if (vKind<.33) { vec2 g=q*9.; g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-.5; diffuseColor.rgb=mix(diffuseColor.rgb,ink*max(max(vColor.r,vColor.g),vColor.b),body*.72*smoothstep(.20+w*4.,.20-w*4.,length(f))); }
        else if (vKind<.66) diffuseColor.rgb=mix(diffuseColor.rgb,ink*max(max(vColor.r,vColor.g),vColor.b),body*.55*smoothstep(.62,.80,abs(sin(q.y*24.)))); 
        diffuseColor.rgb*=.95+.10*fine*sin(vL.x*230.)*sin(vL.z*230.); }`); };
  m.customProgramCacheKey=()=>'tricot'; return m;
}

/* ---------- de kamer ---------- */
const BAR='#fbf3e4', WOOD='#d2a273';
const post=()=>bake((g,{ lathe })=>{ lathe(g,BAR,[[0,0],[.085,0],[.105,.06],[.075,.16],[.09,.55],[.11,.70],[.085,.78],[.085,.94],[0,.94]],20); lathe(g,WOOD,[[0,.93],[.075,.94],[.12,1.0],[.115,1.07],[.06,1.13],[0,1.14]],20); });
function chest() { // kastje met een lampje en een knuffel
  const r=new Clay('#efe0c8',.05); r.ball([0,.34,0],[.30,.34,.26]).ball([0,.86,.04],[.26,.24,.23]).ball([.13,.12,.26],[.12,.10,.20],{ both:true }).limb([.24,.52,.08],[.34,.24,.20],.085,.075,{ both:true }).tube([[.10,1.02,.0],[.13,1.30,-.02],[.20,1.50,.03]],[.055,.085,.05],{ both:true,k:.03 }).tube([[.10,1.10,.05],[.13,1.30,.05],[.19,1.45,.08]],[.02,.045,.02],{ both:true,k:.03,c:'#eeb7a8',edge:.02 }).ball([0,.80,.24],[.10,.075,.06],{ c:'#fff6e8',k:.04 }).rough((x,y,z)=>(noise(x*30,y*30,z*30)-.5)*.022);
  const plush=r.build({ cell:.045,box:[-.5,0,-.4,.5,1.6,.55],floor:0,shade:.7 }).rotateY(-.35).translate(-.55,2.0,.15), bits=[[-.105,.90,.215],[.105,.90,.215]].map(([x,y,z])=>[orb(x,y,z,.030,.034,.02,undefined,8).rotateY(-.35).translate(-.55,2.0,.15),'#3a2620',{ gloss:.8 }]); bits.push([orb(0,.83,.295,.030,.022,.02,undefined,8).rotateY(-.35).translate(-.55,2.0,.15),'#c98478']);
  const box=bake((g,{ box,ball,lathe,disc })=>{ box(g,'#f7eedf',0,1.02,0,2.5,1.72,1.2,.06); box(g,'#c89a6c',0,1.94,.02,2.7,.12,1.34,.04); for (const y of [.50,1.02,1.54]) { box(g,'#fffaf0',0,y,.60,2.24,.44,.07,.03); for (const s of [-1,1]) ball(g,'#c08a58',s*.62,y,.68,.055); } for (const x of [-1.05,1.05]) for (const z of [-.42,.42]) disc(g,'#c08a58',x,.09,z,.06,.18,.08,12); lathe(g,'#a9d0c0',[[0,2.0],[.24,2.0],[.26,2.05],[.10,2.14],[.20,2.36],[.17,2.55],[.05,2.66],[.04,2.8],[0,2.8]],28).position.set(.62,0,0); });
  return join([[box],[plush],...bits]);
}
const mobile=()=>bake((g,{ group,rod,ring,ball,plate })=>{
  const star=(r,q)=>Array.from({ length:10 },(_,j)=>{ const a=j%2?r*q:r; return [a*Math.sin(j/10*tau),a*Math.cos(j/10*tau)]; }), c='#c79560'; ring(g,c,0,0,0,1.15,.045).rotation.x=Math.PI/2; for (let i=0; i<3; i++) { const a=i*tau/3; rod(g,'#f7ead2',[1.15*Math.sin(a),0,1.15*Math.cos(a)],[0,.9,0],.012); } rod(g,'#f7ead2',[0,.9,0],[0,30,0],.014); ball(g,c,0,.9,0,.07);
  const things=[['star','#f4c95f',.85],['cloud','#fffaf0',.60],['moon','#f7dc93',.98],['cloud','#d8e6f4',.72],['star','#f1a99a',.66],['cloud','#fffaf0',.92]];
  things.forEach(([k,col,l],i)=>{ const a=i*tau/6+.3, x=1.15*Math.sin(a), z=1.15*Math.cos(a); rod(g,'#f7ead2',[x,0,z],[x,-l,z],.010); const h=group(g,x,-l-.25,z); h.rotation.y=.5*Math.sin(i*2.4)-.1; if (k==='star') plate(h,col,star(.27,.50),.10,.05); else if (k==='moon') { const p=[]; for (let j=0; j<=12; j++) { const b=.5+j/12*(tau-1.7); p.push([.27*Math.sin(b),.27*Math.cos(b)]); } for (let j=12; j>=0; j--) { const b=.5+j/12*(tau-1.7), q=.10; p.push([q+.22*Math.sin(b)*.86,.02+.22*Math.cos(b)*.86]); } plate(h,col,p,.09,.035); } else for (const [u,v,r] of [[-.20,-.03,.14],[.0,.05,.19],[.20,-.03,.13]]) ball(h,col,u,v,0,r,r*.9,r*.62); });
});
function paper() { // behang met kleine wolkjes en sterretjes
  const c=document.createElement('canvas'); c.width=c.height=512; const x=c.getContext('2d'); x.fillStyle='#fbe9de'; x.fillRect(0,0,512,512); for (let i=0; i<16; i++) { x.fillStyle=i%2?'rgba(255,244,228,.16)':'rgba(226,170,150,.05)'; x.fillRect(i*32,0,32,512); }
  const puff=(a,b,s)=>{ x.fillStyle='rgba(255,250,240,.72)'; x.beginPath(); for (const [u,v,r] of [[-17,3,11],[0,-4,16],[17,3,12]]) { x.moveTo(a+u*s+r*s,b+v*s); x.arc(a+u*s,b+v*s,r*s,0,tau); } x.fill(); x.fillRect(a-24*s,b+3*s,48*s,11*s); }, dot=(a,b,r)=>{ x.fillStyle='rgba(232,170,140,.6)'; x.beginPath(); for (let j=0; j<10; j++) { const q=j%2?r*.42:r, w=j*tau/10; x.lineTo(a+q*Math.sin(w),b-q*Math.cos(w)); } x.fill(); };
  for (let j=0; j<4; j++) for (let i=0; i<2; i++) { const a=i*256+64+(j%2)*128, b=j*128+64; puff(a,b,1.05); dot((a+128)%512,b-6,11); } const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(9,4.65); t.anisotropy=4; return t;
}
/* ---------- buiten ---------- : de lucht bij zonsopgang, met heuvels in lagen */
const AIR=`${HEX} uniform float uTime, uHaze, uOut; uniform sampler2D uGrit; const vec3 RISE=vec3(.16,.075,-.984);
  vec3 dawn(vec3 d){ float h=max(d.y,0.), s=pow(clamp(dot(normalize(vec3(d.x,.0,d.z)+1e-5),normalize(vec3(RISE.x,0.,RISE.z)))*.5+.5,0.,1.),6.); vec3 c=mix(mix(hex(244.,190.,176.),hex(255.,206.,140.),s),mix(hex(226.,172.,190.),hex(255.,186.,160.),s),smoothstep(0.,.10,h)); c=mix(c,hex(176.,170.,214.),smoothstep(.08,.30,h)); c=mix(c,hex(120.,150.,212.),smoothstep(.26,.75,h)); return c; }\n`;
const SKY=`${AIR} vec3 heaven(vec3 d){ vec3 c=dawn(d); float a=atan(d.x,-d.z); vec2 q=vec2(a*.5,d.y*2.2); float n=texture2D(uGrit,q+uTime*.0006).r*.6+texture2D(uGrit,q*vec2(2.2,2.8)+.3).g*.4; c=mix(c,hex(255.,232.,214.),smoothstep(.47,.70,n)*smoothstep(.02,.10,d.y)*smoothstep(.75,.2,d.y)*.70);
  float sun=dot(d,normalize(RISE)); c+=hex(255.,220.,150.)*(1.6*smoothstep(.9993,.9996,sun)+.55*pow(max(sun,0.),260.)+.25*pow(max(sun,0.),24.));
  for (int i=0; i<3; i++) { float k=float(i), w=texture2D(uGrit,vec2(a*(.16+.07*k)+k*.31,.2+k*.27)).r, top=.052-.020*k+(w-.5)*(.13-.02*k); vec3 hill=mix(dawn(vec3(d.x,.01,d.z))*vec3(.90,.88,.98),hex(136.,152.,128.),.22+.24*k); c=mix(c,hill*(.94+.10*smoothstep(-.02,.06,d.y)),smoothstep(top+.0018,top-.0018,d.y)); } return c; }`;
const FAR=`${AIR} varying vec3 p; float h2(vec2 q){ q=fract(q*vec2(123.34,456.21)); q+=dot(q,q+45.32); return fract(q.x*q.y); }
  vec3 tint(float k){ return k<.15?hex(246.,179.,166.):k<.3?hex(247.,215.,154.):k<.45?hex(169.,217.,196.):k<.6?hex(201.,184.,236.):k<.75?hex(169.,205.,238.):k<.88?hex(244.,195.,210.):hex(243.,234.,214.); }`;

export function dawnCrib(root,kit,item) {
  made??={ ...babies(),post:post(),bar:bake((g,{ disc })=>{ disc(g,BAR,0,.5,0,.045,1,.045,10); }),plank:bake((g,{ box })=>{ box(g,'#ffffff',0,0,0,1,1,1,.10); }),pane:pane(0,0,3.5,3.7),gobo:pane(0,0,4.6,5.2),left:drape(-1),right:drape(1),chest:chest(),mobile:mobile(),paper:paper(),
    tree:bake((g,{ disc,ball })=>{ disc(g,'#7a5a44',0,.8,0,.22,1.7,.14,6); for (const [c,x,y,z,a,b] of [['#8fa57e',0,2.6,0,1.25,1.35],['#a3b68e',.55,3.4,.2,.9,.85],['#98ad85',-.6,3.1,.1,.8,.8]]) { const m=ball(g,c,0,0,0,1); m.geometry=egg(x,y,z,a,b,a,9); m.scale.setScalar(1); } }) };
  const scene=root.parent, { group }=kit, u={ uTime:{ value:0 },uGrit:{ value:grit() },uHaze:{ value:400 },uOut:{ value:0 },uLift:{ value:0 } };
  dome(root,SKY,u); scene.fog=new THREE.Fog('#f0c4b4',60,2000);
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight); hemi.color.set('#fff0ea'); hemi.groundColor.set('#e8bfae'); hemi.intensity=1.75; sun.color.set('#ffe2c4'); sun.intensity=2.7; rim.color.set('#c8d4ff'); rim.intensity=.8; rim.position.set(6,5,-5);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.035; sun.shadow.radius=6; scene.add(sun.target);
  const add=(parent,g,m,...p)=>{ const o=new THREE.Mesh(g,m); if (p.length) o.position.set(...p); parent.add(o); return o; }, both=o=>{ o.castShadow=o.receiveShadow=true; return o; }, soft=matte({ roughness:.92 }), wood=matte({ roughness:.62 });

  /* de kamer */
  const room=group(root), wall=group(room), oak=planks('#dcb893',u,.55);
  const boards=add(room,new THREE.PlaneGeometry(46,26).rotateX(-Math.PI/2),oak,0,FLOOR,2); boards.receiveShadow=true;
  const rug=add(room,new THREE.CircleGeometry(1,64).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ color:'#f3e6d2',roughness:1 }),0,FLOOR+.02,0); rug.receiveShadow=true;
  const HIGH=17, plaster=new THREE.MeshStandardMaterial({ map:made.paper,roughness:.95 }), WX=-3.3, WY=FLOOR+4.7; { const s=new THREE.Shape(); s.moveTo(-23,0); s.lineTo(23,0); s.lineTo(23,HIGH); s.lineTo(-23,HIGH); const h=new THREE.Path(); h.moveTo(WX-1.75,WY-FLOOR-1.85); h.lineTo(WX-1.75,WY-FLOOR+1.85); h.lineTo(WX+1.75,WY-FLOOR+1.85); h.lineTo(WX+1.75,WY-FLOOR-1.85); s.holes.push(h); const g=new THREE.ShapeGeometry(s), q=g.attributes.uv; for (let i=0; i<q.count; i++) q.setXY(i,q.getX(i)/46,q.getY(i)/HIGH); const w=add(wall,g,plaster); w.receiveShadow=true; }
  const lambri=add(wall,bake((g,{ box })=>{ box(g,'#fdf4e6',0,1.0,.05,46,2.0,.10); box(g,'#fffaf0',0,2.04,.10,46,.14,.22,.03); box(g,'#fffaf0',0,.20,.09,46,.40,.16,.03); for (let i=-22; i<=22; i++) box(g,'#e9dac6',i,1.18,.103,.03,1.5,.02); }),wood); lambri.receiveShadow=true;
  both(add(wall,made.pane,wood,WX,WY-FLOOR,0)); const sheer=new THREE.MeshStandardMaterial({ color:'#fff3e4',roughness:1,side:2,transparent:true,opacity:.86,emissive:'#ffcfae',emissiveIntensity:.22 }), drapes=[add(wall,made.left,sheer,WX-1.2,WY-FLOOR+2.2,.32),add(wall,made.right,sheer,WX+1.2,WY-FLOOR+2.2,.32)]; for (const d of drapes) d.receiveShadow=true;
  const cabinet=both(add(room,made.chest,soft)), shade=add(room,new THREE.CylinderGeometry(.24,.42,.52,28,1,true),new THREE.MeshStandardMaterial({ color:'#ffd2a0',emissive:'#ff9f4e',emissiveIntensity:.55,side:2,roughness:.9 })), glow=add(room,new THREE.PlaneGeometry(3.6,3.6),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#ffb56a',transparent:true,opacity:.34,depthWrite:false,blending:THREE.AdditiveBlending })); shade.castShadow=false;
  const gobo=new THREE.Mesh(made.gobo,new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false })); gobo.castShadow=true; root.add(gobo); const screen=new THREE.Mesh((()=>{ const s=new THREE.Shape(); s.moveTo(-30,-30); s.lineTo(30,-30); s.lineTo(30,30); s.lineTo(-30,30); const h=new THREE.Path(); h.moveTo(-2.3,-2.6); h.lineTo(-2.3,2.6); h.lineTo(2.3,2.6); h.lineTo(2.3,-2.6); s.holes.push(h); return new THREE.ShapeGeometry(s); })(),new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false,side:2 }));
  const hang=both(add(root,made.mobile,soft));

  /* buiten */
  const yard=group(root), meadow=add(yard,new THREE.CircleGeometry(7000,64).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',fragmentShader:`${FAR} void main(){ vec3 e=p-cameraPosition; float t=length(e); vec4 a=texture2D(uGrit,p.xz*.004), b=texture2D(uGrit,p.xz*.05), c=texture2D(uGrit,p.xz*.7); float near=exp(-t*.01); vec3 g=mix(hex(140.,158.,104.),hex(196.,186.,122.),smoothstep(.35,.65,a.r*.7+b.g*.3))*(.80+.35*mix(.5,c.r,near)); gl_FragColor=vec4(mix(g,dawn(normalize(vec3(e.x,.02*t,e.z))),1.-exp(-t/uHaze)),1.);
    #include <colorspace_fragment>
  }` }),0,FLOOR-.03,0); 
  const TREES=40, trees=new THREE.InstancedMesh(made.tree,soft,TREES); trees.frustumCulled=false; yard.add(trees);
  const CLOUDS=34, mist=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#fff0e6',transparent:true,opacity:.62,depthWrite:false,fog:false }),CLOUDS); mist.frustumCulled=false; mist.renderOrder=4; root.add(mist);

  /* de wieg */
  const crib=group(root), slab=(c,m=wood)=>{ const o=both(add(crib,made.plank,Object.assign(m.clone(),{ onBeforeCompile:m.onBeforeCompile,customProgramCacheKey:m.customProgramCacheKey }))); o.material.color.set(c); return (x,y,z,w,h,d)=>{ o.position.set(x,y,z); o.scale.set(w,h,d); }; };
  const base=slab(BAR), bed=slab('#fff6e8',soft), hems=[slab(BAR),slab(BAR),slab(BAR),slab(BAR)], low=[slab(BAR),slab(BAR),slab(BAR),slab(BAR)];
  const BARS=170, posts=new THREE.InstancedMesh(made.post,wood,4), bars=new THREE.InstancedMesh(made.bar,wood,BARS); for (const m of [posts,bars]) { both(m); m.frustumCulled=false; crib.add(m); }
  const blanket=both(add(crib,(()=>{ const c=new Clay('#a9d9c4',.05); for (let i=0; i<3; i++) c.slab([.02*i,.07+.115*i,.01*i],[1.25-.03*i,.13,.86-.02*i],.06,{ k:.012,c:['#a9d9c4','#b8e2cf','#a9d9c4'][i] }); c.ball([0,.36,0],[.40,.05,.30],{ k:.08 }); return join([[c.build({ cell:.045,box:[-.75,-.05,-.55,.75,.5,.55],floor:0,shade:.8 })]]); })(),soft,0,.02,.35)), pillow=both(add(crib,(()=>{ const c=new Clay('#fffaf0',.1); c.slab([0,.13,0],[1.5,.22,.62],.11).ball([0,.16,0],[.62,.16,.26]); return join([[c.build({ cell:.06,box:[-.9,-.05,-.45,.9,.45,.45],floor:0,shade:.6 })]]); })(),soft));
  const wool=knit(u), flesh=matte({ roughness:.62 }), kinds=n=>{ const a=new Float32Array(n); for (let i=0; i<n; i++) a[i]=rnd(i*7+2); return new THREE.InstancedBufferAttribute(a,1); };
  const herd=(g,m,n,cast)=>{ const geo=g.clone(); if (m===wool) geo.setAttribute('aKind',kinds(n)); const o=new THREE.InstancedMesh(geo,m,n); o.count=0; o.frustumCulled=false; o.castShadow=cast; o.receiveShadow=true; o.setColorAt(0,new THREE.Color()); crib.add(o); return o; };
  const sets=[{ skin:[herd(made.skin[0],flesh,NEAR,false),herd(made.skin[1],flesh,NEAR,false)],cloth:herd(made.cloth[0],wool,NEAR,false) },{ skin:[herd(made.skin[2],flesh,MID,false)],cloth:herd(made.cloth[1],wool,MID,false) },{ skin:[herd(made.skin[3],flesh,LOW,false)],cloth:herd(made.cloth[2],wool,LOW,false) }];
  const caster=herd(made.cloth[2],new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false }),NEAR+MID,true); caster.instanceColor=null; caster.receiveShadow=false;
  const field=add(crib,new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',fragmentShader:`${FAR} void main(){ vec3 e=p-cameraPosition; float t=length(e); vec2 q=vec2(p.x/${STEP},(${FRONT.toFixed(2)}-p.z)/${DEEP}), id=floor(q), f=fract(q)-.5, w=fwidth(q); float fine=clamp(1.5-max(w.x,w.y)*2.2,0.,1.); float k=h2(id), body=smoothstep(.10,-.10,length(vec2(f.x*2.45,(f.y+.10)*2.5))-1.), head=smoothstep(.10,-.10,length(vec2(f.x*3.0,(f.y-.32)*6.2))-1.);
    vec3 one=mix(hex(214.,176.,150.),tint(k),body); one=mix(one,mix(hex(226.,170.,134.),hex(140.,92.,66.),step(.6,fract(k*7.))),head); vec4 a=texture2D(uGrit,p.xz*.035), b=texture2D(uGrit,p.xz*.0045); vec3 many=mix(hex(214.,164.,142.),mix(hex(206.,176.,186.),hex(226.,190.,150.),smoothstep(.4,.62,b.r)),smoothstep(.38,.64,a.r*.6+b.g*.4))*(.80+.34*a.a); vec3 c=mix(many,one,fine)*vec3(1.02,.96,.92); c+=hex(255.,196.,130.)*.22*pow(clamp(dot(normalize(e),normalize(RISE)),0.,1.),18.);
    gl_FragColor=vec4(mix(c,dawn(normalize(vec3(e.x,.02*t,e.z))),1.-exp(-t/uHaze)),1.);
    #include <colorspace_fragment>
  }` })); field.visible=false;

  const see=lens(scene,item,{ near:.3,far:14000,room:.95 }), O=new THREE.Object3D(), C=new THREE.Color(), px=new Float32Array(80), pz=new Float32Array(80), grow=new Float32Array(80);
  const plan=n=>{ const rows=Math.max(1,Math.round(Math.sqrt(n/mix(mix(.36,1.05,smooth(.35,.7,see.wide)),2,smooth(.75,1.25,see.wide))))), per=Math.floor(n/rows), extra=n-per*rows; return { rows,per,extra,cols:per+(extra?1:0) }; };
  let n=0, first=true, drawn='', range=0; const s={ l:0,W:2.75,D:2.75,on:0 };
  const head=(i,o)=>{ o.rotation.set(.12,(rnd(i*5+1)-.5)*.30,(rnd(i*9+4)-.5)*.10); };
  function lay(set,k,i,x,z,size,t) { O.position.set(x,.02,z); head(i,O); O.scale.set(size*1.06,size*1.06*(1+.022*Math.sin(t*1.7+i*1.3)),size*1.06); O.updateMatrix(); set.cloth.setMatrixAt(k,O.matrix); set.cloth.setColorAt(k,C.set(PASTEL[(i*5+Math.floor(i/7))%7])); return O.matrix; }
  function fill(t) {
    // Eerst alle plekken, van voor naar achter; dichtbij fijn, verder weg eenvoudiger.
    const { rows,per,extra }=plan(n), whole=n<=700, front=s.front, counts=[0,0,0], hands=[0,0], put=(i,x,z,size)=>{ const L=counts[0]<NEAR&&(n<=NEAR||z>front-DEEP*2.2&&Math.abs(x)<5.4&&n<=700||z>front-DEEP*1.2&&Math.abs(x)<7)?0:counts[1]<MID&&(z>front-DEEP*9)?1:2; if (counts[L]>=[NEAR,MID,LOW][L]) return; const q=sets[L], m=lay(q,counts[L],i,x,z,size,t); if (L<2) caster.setMatrixAt(counts[0]+counts[1],m); const v=L?0:+(rnd(i*3+5)>.55), sk=q.skin[v], j=L?counts[L]:hands[v]++; sk.setMatrixAt(j,m); sk.setColorAt(j,C.set(TONES[(i*7+Math.floor(i/3))%6])); counts[L]++; };
    if (whole) { let i=0; for (let r=0; r<rows; r++) { const c=per+(r<extra?1:0); for (let j=0; j<c; j++,i++) { let x=(j-(c-1)/2)*STEP, z=front-1.42-r*DEEP, g=1; if (i<80) { const k=s.k; if (grow[i]===0) { px[i]=x; pz[i]=z; } px[i]+=(x-px[i])*k; pz[i]+=(z-pz[i])*k; grow[i]+=(1-grow[i])*k; if (grow[i]>.997) grow[i]=1; x=px[i]; z=pz[i]; g=grow[i]; } put(i,x,z,Math.max(.02,g)); } } for (; i<80; i++) grow[i]=0; s.till=-1e9; }
    else { let i=0; for (let r=0; r<rows; r++) { const z=front-1.42-r*DEEP, half=Math.min(per/2,(r*DEEP+13)*.62*clamp(see.wide/1.4,.45,1.35)+1); if (counts[2]+half*2+2>LOW) break; for (let j=-Math.ceil(half); j<=half; j++,i++) put(Math.abs(j*131+r*977)%4099,(j+.5)*STEP,z,1); s.till=z-DEEP*.5; } }
    caster.count=counts[0]+counts[1]; caster.instanceMatrix.needsUpdate=true; sets.forEach((q,L)=>{ q.cloth.count=counts[L]; q.skin.forEach((m,v)=>{ m.count=L?counts[L]:hands[v]; }); for (const m of [q.cloth,...q.skin]) { m.instanceMatrix.needsUpdate=true; m.instanceColor.needsUpdate=true; m.visible=m.count>0; } });
  }
  return { width:9,height:6,dir:[.2,.6,1],look:[0,0,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const k=glide(dt,5), lg=n?Math.log10(n):0, { rows,cols }=plan(Math.max(1,n)), far=v=>v<320?v:320*(v/320)**.46, W1=Math.max(2.75,far(cols*STEP+.95)), D1=Math.max(2.75,far(rows*DEEP+.75)); s.k=glide(dt,7); u.uTime.value=t;
      s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0008) s.l=lg; s.W*=(W1/s.W)**k; s.D*=(D1/s.D)**k; if (Math.abs(W1/s.W-1)<.0006) s.W=W1; if (Math.abs(D1/s.D-1)<.0006) s.D=D1; s.on+=((n?1:0)-s.on)*k; if (s.on<.004) s.on=0; if (s.on>.996) s.on=1;
      const { W,D,l }=s, front=s.front=Math.min(D/2,FRONT), back=front-D, mid=(front+back)/2, open=smooth(1.72,2.12,l), vast=smooth(2.0,2.9,l), big=Math.max(1,D*.10/1.55), sky=smooth(4.6,7.5,l);
      const now=[n,W.toFixed(3),D.toFixed(3),see.wide.toFixed(2)].join();
      if (now!==drawn||n<=NEAR||n<=80&&grow[Math.min(79,n-1)]<1) { fill(t); }
      if (now!==drawn) { drawn=now;
        base(0,-.42,mid,W+.06,.26,D+.06); bed(0,-.15,mid,W-.06,.34,D-.08); const hb=1.55*big, hf=.22, tb=.11*Math.max(1,big*.8);
        hems[0](0,hf+.03,front,W+.1,.11,.13); hems[1](0,hb,back,W+.1*big,.12*big,.14*big); low[0](0,-.52,front,W+.05,.14,.12); low[1](0,-.52,back,W+.05,.14,.12);
        for (const [i,q] of [[2,-1],[3,1]]) { const len=Math.hypot(D,hb-hf), o=crib.children[2+i]; hems[i](q*(W/2+.02),(hb+hf)/2+.03,mid,.13,.11,len); o.rotation.x=Math.atan2(hb-hf,D); low[i](q*(W/2+.02),-.52,mid,.12,.14,D); }
        [[-1,0],[1,0],[-1,1],[1,1]].forEach(([q,b],i)=>{ O.position.set(q*(W/2+.02),FLOOR+.02,b?back:front); O.rotation.set(0,0,0); const h=(b?hb+.28*big:hf+.30)-FLOOR; O.scale.set(b?big:1,h/1.14,b?big:1); O.updateMatrix(); posts.setMatrixAt(i,O.matrix); });
        let c=0; const row=(x0,z0,x1,z1,h0,h1,th,gap,most)=>{ const L=Math.hypot(x1-x0,z1-z0), m=Math.min(most,Math.max(2,Math.round(L/gap))); for (let i=0; i<m&&c<BARS; i++) { const f=(i+.5)/m, h=mix(h0,h1,f); O.position.set(mix(x0,x1,f),-.52,mix(z0,z1,f)); O.scale.set(th,h+.52,th); O.updateMatrix(); bars.setMatrixAt(c++,O.matrix); } }; row(-W/2,back,W/2,back,hb,hb,big,.36*big,60); row(-W/2,front,W/2,front,hf,hf,1,.36,50); for (const q of [-1,1]) row(q*(W/2+.02),front,q*(W/2+.02),back,hf,hb,1,.40,30); bars.count=c; bars.instanceMatrix.needsUpdate=posts.instanceMatrix.needsUpdate=true;
        field.visible=n>700; if (field.visible) { const z0=s.till, d=Math.max(1,z0-back); field.position.set(0,.16,z0-d/2); field.scale.set(W-.1,1,d); }
        for (let i=0; i<TREES; i++) { const a=(rnd(i*3)-.5), z=back-22-6*big-rnd(i*7)*34*big, size=(1.2+1.0*rnd(i))*(1+.03*(big-1)); O.position.set(a*Math.max(90,W*2.6),FLOOR,z); O.scale.setScalar(size); O.updateMatrix(); trees.setMatrixAt(i,O.matrix); } trees.instanceMatrix.needsUpdate=true;
        pillow.position.set(0,.02,back+.62);
      }
      hang.visible=see.wide>.5; const empty=1-s.on; blanket.visible=pillow.visible=empty>.01; blanket.scale.setScalar(Math.max(.001,empty)); pillow.scale.setScalar(Math.max(.001,empty));
      /* de muur valt achterover zodra de wieg te groot wordt */
      const wz=back-1.9; wall.position.set(0,FLOOR,wz); wall.rotation.x=-Math.PI/2*open*open; wall.visible=l<2.6; yard.visible=l>1.6||!0; rug.scale.set(W/2+1.5,1,D/2+1.3); rug.position.z=mid; rug.visible=open<.9; boards.visible=l<2.7;
      cabinet.position.set(W/2+2.2,FLOOR,wz+1.0); shade.position.set(W/2+2.82,FLOOR+2.98,wz+1.0); glow.position.set(W/2+2.82,FLOOR+3.0,wz+.45); glow.visible=shade.visible=cabinet.visible=l<2.05; glow.material.opacity=.34*(1-open); drapes.forEach((d,i)=>{ d.rotation.z=(i?1:-1)*.012*Math.sin(t*.7+i); });
      hang.position.set(mix(.55,W*.16,vast),mix(3.75,1.55*big*1.75,smooth(1,2.4,l))+.6*smooth(.6,1.5,l)*(1-vast),mix(mid-.5,back*.93,vast)); hang.scale.setScalar(mix(1,big*.62,vast)); hang.rotation.y=.4+t*.16;
      u.uHaze.value=Math.max(260,D*1.15); scene.fog.near=D*.25; scene.fog.far=Math.max(400,D*3.4); scene.fog.color.set('#f3c9b2');
      mist.visible=sky>.01; if (mist.visible) for (let i=0; i<CLOUDS; i++) { const a=rnd(i*5+2), e=rnd(i*3), z=back*(.10+.98*e*e), w=-z*(.10+.16*rnd(i*7)); O.position.set((((a+t*.0016*(1+rnd(i)))%1)-.5)*-z*1.7,-z*(.010+.070*rnd(i*11)**1.6),z); O.rotation.set(0,0,0); O.scale.set(w*sky,w*.34*sky,1); O.updateMatrix(); mist.setMatrixAt(i,O.matrix); } mist.instanceMatrix.needsUpdate=true;
      /* licht: de zon door een raam links achter de kijker */
      const r=Math.min(24,Math.max(7.5,W*.62+3)); sun.target.position.set(0,0,front-Math.min(D/2,9)); sun.position.copy(sun.target.position).addScaledVector(SUN,30); if (Math.abs(range-r)>.05) { range=r; const c=sun.shadow.camera; Object.assign(c,{ left:-r,right:r,top:r,bottom:-r,near:5,far:75 }); c.updateProjectionMatrix(); }
      gobo.visible=open<.02; gobo.position.copy(sun.target.position).addScaledVector(SUN,14); gobo.lookAt(sun.position); gobo.scale.setScalar(Math.max(1,W/4.2)*1.25);
      /* camera */
      see.used=0; const wide=clamp(see.wide,.25,1.8), slim=smooth(1.05,.6,wide); see.turn=mix(-.20,.05,vast)+.02*Math.sin(t*.15); see.tilt=mix(mix(.40,.54,smooth(.9,1.7,l))+.20*slim+.14*smooth(.6,.35,wide),.15+.065*sky,vast); see.near=.3;
      const half=mix(W/2+.15,Math.min(W/2,mix(4.7,2.9,slim)),vast), zb=mix(back,front-9,vast); for (const q of [-1,1]) { see.put(q*half,-.55,front); see.put(q*half*mix(1,.9,vast),mix(1.75,.8,vast),Math.max(zb,back)); }
      const roof=(1-vast)*(1-slim*.4); see.put(hang.position.x*(1-vast),mix(1.9,mix(3.5,2.5,smooth(1.0,1.8,l)),roof),mix(mid,front-9,vast)); if (vast) see.put(0,mix(1,7.6,vast),front-14*vast);
    }};
}
