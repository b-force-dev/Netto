/* Een klein station in een dal, vlak na zonsopgang: natte tegels, een perronkap van gietijzer, twee sporen en mist boven de velden.
   Eén eenheid is een kwart meter. Het perron ligt op y = 0 en loopt van de kijker af (naar -z); links het gebouw, rechts het spoor. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { join, noise } from '../clay.js';
import { blotTexture, matte } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { HEX, dome, grit, shadows } from './optics.js';
import { paint } from './viewpoint.js';
import { herds, slicesOf } from './sectors.js';

export const MIST='#b9b2da', BED=-3.6, SUN=[.13,.085,-1];
const EDGE=6.2, WALL=-9.4, POSTS=[-7,-15.5,-24,-32.5,-41,-49.5], PANES=[[28.5,0],[22,1],[15.5,0],[9,0],[2.5,0],[-4,0],[-10.5,0],[-17,1],[-23.5,0],[-30,0],[-36.5,1],[-43,0],[-50,0]], IRON='#2f4a55', CREAM='#cfc3b0';

const SKY=HEX+`uniform float uT,uUp; uniform sampler2D uGrit;
  vec3 heaven(vec3 d){ float y=d.y, az=atan(d.x,-d.z); vec3 c=mix(hex(236.,196.,196.),hex(176.,170.,222.),smoothstep(.0,.20,y)); c=mix(c,hex(98.,122.,204.),smoothstep(.14,.60,y)); c=mix(c,hex(52.,72.,160.),smoothstep(.5,1.,y));
    vec2 s=vec2(az-${SUN[0].toFixed(3)},y-${SUN[1].toFixed(3)}); float r=length(s); float k=texture2D(uGrit,vec2(az*.16+uT*.0012,y*1.5)).r*.62+texture2D(uGrit,vec2(az*.5+uT*.002,y*3.6+.3)).g*.38, cloud=smoothstep(.47,.66,k)*smoothstep(.03,.16,y)*smoothstep(.95,.35,y);
    c=mix(c,mix(hex(255.,206.,186.),hex(150.,140.,208.),smoothstep(.1,.5,y+r*.25)),cloud*.75); c+=hex(255.,196.,150.)*(.62*exp(-r*5.)+.30*exp(-r*1.8)); c=mix(c,hex(255.,244.,226.)*1.15,smoothstep(.046,.036,r)); return mix(hex(214.,190.,214.),c,smoothstep(-.03,.07,y+.02*k)); }\n`;

// Natte tegels: het vocht spiegelt de lucht, in plassen het meest.
function paving() {
  const m=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.8 });
  m.onBeforeCompile=s=>{ s.uniforms.uGrit={ value:grit() }; s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    s.fragmentShader=`varying vec3 vP; uniform sampler2D uGrit; float wet;\n${HEX}`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=vP.xz, g=p/vec2(2.6,1.9); g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g), f=abs(fract(g)-.5); float h=fract(sin(dot(id,vec2(12.9,78.2)))*4375.5), aa=fwidth(g.y)*1.2; vec4 q=texture2D(uGrit,p*.021), w=texture2D(uGrit,p*.17);
      vec3 c=mix(hex(104.,102.,128.),hex(142.,134.,150.),h*.55+w.r*.45); float seam=smoothstep(.470-aa,.492,max(f.x,f.y*1.0))*smoothstep(.6,.1,aa); c*=1.-.55*seam; c*=.86+.24*w.a;
      float rim=smoothstep(${(EDGE-1.75).toFixed(2)},${(EDGE-1.7).toFixed(2)},p.x); vec3 cope=mix(hex(176.,168.,170.),hex(206.,196.,188.),w.g)*(1.-.5*smoothstep(.485,.5,abs(fract(p.y/3.4)-.5))); c=mix(c,cope,rim); c=mix(c,hex(238.,226.,206.),smoothstep(.10,.06,abs(p.x-${(EDGE-2.35).toFixed(2)})-.16)*smoothstep(.25,.45,w.r+.1));
      wet=smoothstep(.47,.60,q.r*.75+q.g*.25+.05*w.r)*(1.-rim*.6); c*=1.-.45*wet; diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.78,.42,wet);')
      .replace('#include <emissivemap_fragment>',`{ vec3 v=normalize(vViewPosition), n=normalize(normal); float k=pow(1.-clamp(dot(v,n),0.,1.),3.); totalEmissiveRadiance+=mix(hex(150.,146.,204.),hex(236.,196.,200.),k)*k*(.10+.62*wet); }`); };
  shadows(m); m.customProgramCacheKey=()=>'perrontegels'; return m;
}
const bricks=()=>paint(256,256,(c,w,h)=>{ c.fillStyle='#6d5a66'; c.fillRect(0,0,w,h); for (let j=0; j<16; j++) for (let i=-1; i<8; i++) { const q=rnd(i*7+j*13+60); c.fillStyle=`hsl(${350+q*18} ${20+q*14}% ${34+q*12}%)`; c.fillRect(i*32+(j%2)*16+1.5,j*16+1.5,29,13); } },{ repeat:[55,3.6] });

const building=()=>bake((g,{ box,rod,disc,lathe,curve,ball,group })=>{ const S=shine, long=52, mid=-6-long/2, full=220, half=162-full/2, x=WALL; // het gebouw loopt door tot achter de kijker, de kap niet
  // Plint, hoekstenen, kroonlijst en een leien dak met schoorstenen.
  box(g,CREAM,x+.12,.75,half,.3,1.5,full+.3); box(g,CREAM,x+.16,13.3,half,.5,.5,full+.6);
  const roof=group(g,x-4.6,16.6,half); roof.rotation.z=.60; box(roof,'#4a4a68',0,0,0,12.6,.3,full+1.6); for (const z of [18,-13,-34]) { box(g,'#7d5a5e',x-5.6,20.2,z,2.0,5.6,2.4); box(g,CREAM,x-5.6,23.0,z,2.4,.4,2.8); for (const d of [-.6,.6]) disc(g,'#8d6a5c',x-5.6,23.8,z+d,.36,1.3,.30,10); }
  
  // Ramen en deuren in natuursteen.
  for (const [z,door] of PANES) { const lo=door?.1:2.6, hi=8.6, w=door?3.0:2.7; for (const s of [-1,1]) box(g,CREAM,x+.10,(lo+hi)/2,z+s*(w/2+.2),.34,hi-lo+.2,.42); box(g,CREAM,x+.14,hi+.3,z,.44,.7,w+1.2); if (!door) box(g,CREAM,x+.22,lo-.15,z,.6,.32,w+1.0);
    if (door) { S(box(g,'#2c5048',x+.10,2.2,z,.12,4.2,w-.1),.3); for (const s of [-1,1]) box(g,'#3a655a',x+.18,2.0,z+s*.70,.06,3.0,1.0); } for (const s of [-1,0,1]) box(g,CREAM,x+.12,door?6.5:5.6,z+s*w*.33,.14,door?3.9:5.8,.12); for (const y of door?[4.4,6.5]:[4.6,6.6]) box(g,CREAM,x+.12,y,z,.14,.14,w); }
  // De kap: hellend blad, houten schortje met punten, gietijzeren zuilen met krullen.
  const roofY=12.0, out=-4.4, hood=group(g,(x+out)/2,roofY+.35,mid); hood.rotation.z=-.12; box(hood,'#56607e',0,.10,0,out-x+.5,.16,long+1.2); box(hood,'#a99a92',0,-.02,0,out-x+.3,.08,long+1); for (let i=0; i<=14; i++) box(g,'#6f7a80',(x+out)/2,roofY+.12,-6-i*long/14,out-x,.26,.18).rotation.z=-.12;
  box(g,CREAM,out,roofY+.10,mid,.14,.34,long+1); for (let i=0; i<104; i++) { const z=-5.6-i*.5; box(g,i%2?CREAM:'#7f9a98',out,roofY-.42,z,.09,.78+(i%2)*.12,.44); box(g,i%2?CREAM:'#7f9a98',out,roofY-.84-(i%2)*.06,z,.088,.30,.30).rotation.x=Math.PI/4; }
  for (let i=0; i<11; i++) { const X=out-.2-i*.5; box(g,i%2?CREAM:'#7f9a98',X,roofY-.40+.06*i,-5.45,.44,.86+(i%2)*.12,.09); box(g,i%2?CREAM:'#7f9a98',X,roofY-.86-(i%2)*.06+.06*i,-5.45,.30,.30,.088).rotation.z=Math.PI/4; } box(g,CREAM,(x+out)/2,roofY+.4,-5.45,out-x,.34,.14).rotation.z=-.12;
  for (const z of POSTS) { const X=out-.55; S(lathe(g,IRON,[[0,0],[.52,0],[.52,.5],[.38,.62],[.40,1.5],[.26,1.75],[.21,3.2],[.27,3.35],[.21,3.5],[.19,9.0],[.30,9.2],[.24,9.5],[.40,9.95],[.40,10.15],[.2,10.2],[.2,11.7]],14),.4).position.set(X,0,z); for (const s of [-1,1]) { S(curve(g,IRON,[[X,9.4,z],[X,10.7,z+s*.5],[X,11.5,z+s*1.7],[X,11.85,z+s*2.9]],.10),.4); S(curve(g,IRON,[[X,10.5,z+s*.45],[X,11.1,z+s*.95],[X,10.75,z+s*1.35],[X,10.55,z+s*.95],[X,10.8,z+s*.8]],.06),.4); } S(curve(g,IRON,[[X,9.4,z],[X-.5,10.7,z],[X-1.7,11.7,z],[X-2.9,12.1,z]],.10),.4); }
  // Banken langs de muur en een bagagekar.
  for (const z of [-13.9,-27]) { for (let i=0; i<3; i++) S(box(g,'#7b5842',x+1.0+i*.42,1.72,z,.34,.10,4.6),.2); for (let i=0; i<3; i++) S(box(g,'#7b5842',x+.72-.05*i,2.2+i*.42,z,.10,.32,4.6),.2); for (const s of [-1,1]) { box(g,IRON,x+1.4,.85,z+s*2.0,1.3,.14,.14); for (const X of [.8,1.95]) box(g,IRON,x+X,.85,z+s*2.0,.14,1.7,.14); box(g,IRON,x+.68,2.4,z+s*2.0,.14,1.7,.14); } }
});
const lantern=()=>bake((g,{ lathe,box,rod,disc,ball })=>{ const S=shine; S(lathe(g,IRON,[[0,0],[.62,0],[.62,.35],[.45,.5],[.46,1.5],[.28,1.8],[.20,3.0],[.27,3.15],[.18,3.35],[.14,8.6],[.26,8.8],[.14,9.0],[.14,9.6],[.34,9.8],[.34,9.92],[0,9.92]],14),.4); S(rod(g,IRON,[-.7,8.7,0],[.7,8.7,0],.05),.4);
  for (const a of [-1,1]) for (const b of [-1,1]) S(rod(g,IRON,[a*.30,9.9,b*.30],[a*.50,11.3,b*.50],.045),.4); S(lathe(g,IRON,[[.78,11.28],[.74,11.40],[.30,11.95],[.24,12.2],[.10,12.3],[.07,12.65],[0,12.7]],4),.4).rotation.y=Math.PI/4; });
// Spoor: bielzen, grind en vier staven; de kop van de rail is blank gereden.
const tracks=()=>bake((g,{ box })=>{ const L=420, z=-60; box(g,'#6d6678',EDGE-.3,BED/2-.2,z,.6,-BED-.4,L); box(g,'#8f8794',EDGE-.02,-.45,z,.5,.5,L); for (const X of [9.6,18.4]) for (const s of [-1,1]) { box(g,'#5b4a50',X+s*2.7,BED+.62,z,.22,.42,L); shine(box(g,'#ded6e4',X+s*2.7,BED+.86,z,.26,.07,L),.9); } });
const signal=()=>bake((g,{ box,rod,disc })=>{ const y0=BED; box(g,'#e9e2ea',0,y0+8.5,0,.42,17,.42); box(g,'#3a3a50',0,y0+1.3,0,.5,2.6,.5); box(g,'#b8323a',1.55,y0+16.0,.32,3.5,.80,.10); box(g,'#f4ece6',2.65,y0+16.0,.38,.34,.80,.04); box(g,'#3a3a50',-.35,y0+15.9,.3,.9,1.1,.14); disc(g,'#3a3a50',0,y0+17.3,0,.34,.5,.05,8); for (let i=0; i<13; i++) box(g,'#3a3a50',0,y0+3+i,.4,.5,.05,.4); });
const pole=()=>bake((g,{ box,rod })=>{ rod(g,'#5d5168',[0,BED,0],[0,BED+21,0],.22); for (const y of [19.6,18.2]) { box(g,'#5d5168',0,BED+y,.1,3.6,.22,.2); for (const x of [-1.6,-.8,.8,1.6]) box(g,'#c9d3e2',x,BED+y+.28,.1,.16,.34,.16); } });
const bridge=()=>bake((g,{ box,rod })=>{ const y=9.5, c='#4f5672'; box(g,c,14,y,0,19,.4,3); for (const s of [-1,1]) { box(g,c,14,y+2.4,s*1.5,19,.16,.12); for (let i=0; i<=12; i++) rod(g,c,[4.5+i*1.58,y,s*1.5],[4.5+(i+1)%13*1.58,y+2.4,s*1.5],.07); } for (const x of [4.6,23.4]) for (const s of [-1,1]) box(g,c,x,y/2-1.8,s*1.4,.4,y+3.6,.4); for (const s of [-1,1]) for (let i=0; i<14; i++) box(g,c,s>0?24+i*.7:4-i*.7+.0,y-i*.72,0,.74,.16,3); });
// Een boom met een wolkige kroon; in de mist blijft vooral de vorm over.
function tree(tall) {
  const list=[[new THREE.CylinderGeometry(.18,.42,5,6).translate(0,2.5,0),'#5a4c5c']], n=tall?5:7; for (let i=0; i<n; i++) { const a=i*2.4, k=i/n, r=tall?.9*(1-k)*.6:2.6*Math.sqrt(rnd(i+3)), y=tall?3.2+k*11.5:5.2+4.2*rnd(i*3+1), s=tall?2.0*(1-.58*k):2.3+1.0*rnd(i*5), g=new THREE.IcosahedronGeometry(1,1), P=g.attributes.position; for (let q=0; q<P.count; q++) { const e=1+.34*(noise(P.getX(q)*2.3+i*4,P.getY(q)*2.3,P.getZ(q)*2.3)-.5); P.setXYZ(q,P.getX(q)*e,P.getY(q)*e,P.getZ(q)*e); } g.computeVertexNormals(); list.push([g.scale(s,s*(tall?1.6:.85),s).translate(Math.sin(a)*r,y,Math.cos(a)*r),['#5f7a68','#6d8a70','#54705f'][i%3]]); } return join(list);
}

/* Zet alles neer. vapour beweegt de mist; wide: 0 = op het perron, 1 = van ver boven het dal. */
let made;
export const STEPS=[]; const step=(k,f)=>{ STEPS.push(()=>{ made??={}; made[k]??=f(); }); }; for (const [k,f] of [['building',building],['lantern',lantern],['tracks',tracks],['signal',signal],['pole',pole],['bridge',bridge],['round',()=>tree(false)],['tall',()=>tree(true)]]) step(k,f);
export function station(root,kit,uT) {
  STEPS.forEach(f=>f()); const all=kit.group(root), { mesh,batch,group }=kit, skin=matte({ roughness:.8 }); shadows(skin); const put=(g,x=0,y=0,z=0,cast=true)=>{ const m=mesh(all,g,skin,x,y,z); m.castShadow=cast; m.receiveShadow=true; return m; };
  dome(root,SKY,{ uT,uUp:{ value:0 },uGrit:{ value:grit() } });
  mesh(all,new THREE.PlaneGeometry(26+EDGE,420).rotateX(-Math.PI/2).translate((EDGE-26)/2,0,-60),paving()).receiveShadow=true;
  put(made.building); mesh(all,new THREE.PlaneGeometry(220,13).rotateY(Math.PI/2).translate(WALL,6.5,52),new THREE.MeshStandardMaterial({ map:bricks(),roughness:.9 }));
  put(made.lantern,5.0,0,-13); put(made.tracks); put(made.bridge,0,0,-92,false); const arm=put(made.signal,14,0,-36);
  // Licht achter de ruiten en in de lantaarns.
  const lit=[]; for (const [z,door] of PANES) lit.push([new THREE.PlaneGeometry(2.7,door?4.1:5.9).rotateY(Math.PI/2).translate(WALL+.05,door?6.5:5.6,z),'#ffcf8a']); lit.push([new THREE.CylinderGeometry(.46,.29,1.36,4).rotateY(Math.PI/4).translate(5.0,10.6,-13),'#ffe3b0']); for (const z of [-11,-19.7,-28.2,-36.7]) lit.push([new THREE.SphereGeometry(.36,12,9).translate(-6.6,10.5,z),'#ffe3b0']); mesh(all,join(lit),new THREE.MeshBasicMaterial({ vertexColors:true }));
  mesh(all,join([-11,-19.7,-28.2,-36.7].map(z=>[new THREE.CylinderGeometry(.05,.05,1.4,5).translate(-6.6,11.4,z),IRON])),skin);
  // Velden, heuvels, bomen, telegraafpalen.
  const land=new THREE.PlaneGeometry(1500,1300,60,52).rotateX(-Math.PI/2), P=land.attributes.position, C=[], q=new THREE.Color(); for (let i=0; i<P.count; i++) { const x=P.getX(i), z=P.getZ(i)-260, far=Math.max(0,Math.hypot(x*.8,z+60)-120)/260, near=Math.abs(x-8)<34?0:1; P.setZ(i,z); P.setY(i,BED-.02+near*(noise(x*.02+9,1,z*.02)*3-1)*Math.min(1,(Math.abs(x-8)-34)/30)+Math.min(1.6,far*far)*(12+44*noise(x*.007+4,2,z*.006)+15*noise(x*.024+1,7,z*.012))); q.set('#7d8f86').lerp(new THREE.Color('#a8a98c'),noise(x*.03,5,z*.05)); C.push(q.r,q.g,q.b); } land.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); land.computeVertexNormals(); const level=(x,z)=>{ const far=Math.max(0,Math.hypot(x*.8,z+60)-120)/260, near=Math.abs(x-8)<34?0:1; return BED+near*(noise(x*.02+9,1,z*.02)*3-1)*Math.min(1,(Math.abs(x-8)-34)/30)+Math.min(1.6,far*far)*(12+44*noise(x*.007+4,2,z*.006)+15*noise(x*.024+1,7,z*.012)); };
  mesh(all,land,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:1 }));
  const gravel=mesh(all,new THREE.PlaneGeometry(22,420).rotateX(-Math.PI/2).translate(EDGE+11,BED+.25,-60),(()=>{ const t=paint(256,256,(c,w)=>{ c.fillStyle='#6f6880'; c.fillRect(0,0,w,w); for (let i=0; i<900; i++) { c.fillStyle=`hsl(${255+30*rnd(i)} 9% ${36+30*rnd(i*3)}%)`; c.beginPath(); c.arc(rnd(i*5)*w,rnd(i*7)*w,2+3.4*rnd(i*9),0,7); c.fill(); } },{ repeat:[4,76] }); return new THREE.MeshStandardMaterial({ map:t,roughness:.95 }); })()); gravel.receiveShadow=true;
  const sleepers=batch(all,new THREE.BoxGeometry(8.2,.34,.9),skinless('#5f505a'),220); sleepers.update(220,(o,i)=>{ o.position.set(i%2?9.6:18.4,BED+.32,148-(i>>1)*2.3); });
  const T=[]; for (let i=0; i<150&&T.length<92; i++) { const s=rnd(i*3+1)<.42?-1:1, z=-24-rnd(i*7+2)*190, x=s>0?31+rnd(i*5)*(30-z*.42):-38-rnd(i*5)*(20-z*.42); T.push([x,z,.8+.7*rnd(i+9),i]); } for (let i=0; i<9; i++) T.push([34+i*5.6,-70-i*3,1.05+.2*rnd(i),-1]); for (let i=0; i<34; i++) T.push([(rnd(i*3)-.5)*230+10,-150-rnd(i)*60,1.0+.6*rnd(i+4),i*3]);
  for (const [g,own] of [[made.tall,t=>t[3]<0||t[3]%4===0],[made.round,t=>!(t[3]<0||t[3]%4===0)]]) { const list=T.filter(own), b=batch(all,g,skin,list.length); b.update(list.length,(o,i)=>{ const [x,z,s,k]=list[i]; o.position.set(x,level(x,z)-.3,z); o.rotation.y=k*1.7; o.scale.set(s,s*(.9+.25*rnd(k+30)),s); }); herds(b.mesh,slicesOf(20)); }
  const line=batch(all,made.pole,skin,7), wires=[]; line.update(7,(o,i)=>{ o.position.set(25.5,0,20-i*24); }); for (let i=0; i<6; i++) for (const x of [-1.6,.8]) for (const y of [20.1,18.7]) wires.push([new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(25.5+x,BED+y,20-i*24),new THREE.Vector3(25.5+x,BED+y-1.7,8-i*24),new THREE.Vector3(25.5+x,BED+y,-4-i*24)),8,.035,3),'#4c4560']); mesh(all,join(wires),skin);
  // Mist: brede zachte flarden die langzaam langs schuiven, en een gloed om elke lantaarn.
  const veil=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#dccfe6',transparent:true,opacity:.30,depthWrite:false,fog:false }),26); veil.frustumCulled=false; veil.renderOrder=3; all.add(veil); const O=new THREE.Object3D();
  const glow=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#ffb466',transparent:true,opacity:.55,depthWrite:false,fog:false,blending:THREE.AdditiveBlending }),6); [[5.0,10.6,-12.6,2.6],[-6.6,10.5,-10.7,1.8],[-6.6,10.5,-19.4,1.8],[-6.6,10.5,-27.9,1.8],[-6.6,10.5,-36.4,1.8],[14-.35,BED+16.1,-35.5,.9]].forEach(([x,y,z,s],i)=>{ O.position.set(x,y,z); O.scale.setScalar(s); O.updateMatrix(); glow.setMatrixAt(i,O.matrix); }); glow.renderOrder=3; glow.frustumCulled=false; all.add(glow); O.rotation.set(0,0,0);
  void arm; void group; void tau;
  return { all,update(t) { for (let i=0; i<26; i++) { const z=-22-i*7.2, w=(14+16*rnd(i*3)), x=((rnd(i*5)*140+t*(.25+.3*rnd(i))*(i%2?1:-1)+700)%140)-60; O.position.set(x+8,BED+1.2+1.8*rnd(i*7)+i*.10,z); O.scale.set(w,1.8+1.6*rnd(i+2)+i*.10,1); O.updateMatrix(); veil.setMatrixAt(i,O.matrix); } veil.instanceMatrix.needsUpdate=true; } };
}
const skinless=c=>new THREE.MeshStandardMaterial({ color:c,roughness:.95 });
