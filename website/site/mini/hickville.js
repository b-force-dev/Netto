// Na honderden jaren hik: eerst hupt het huis, dan de straat, dan het dorp, en ten slotte de hele planeet.
import * as THREE from 'three';
import { noise, wire } from '../clay.js';
import { bake, baking, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { HEX, dome, grit, shadows } from './optics.js';
import { portions } from './portions.js';

// De planeet heeft straal R en ligt met de top op y = 0; het huis staat op die top. Eén eenheid is een meter.
const R=46, MID=V(0,-R,0), ROAD=8.2, tau=Math.PI*2, mix=(a,b,k)=>a+(b-a)*k;
const dirAt=(u,v)=>V(Math.sin(u/R)*Math.cos(v/R),Math.cos(u/R)*Math.cos(v/R),Math.sin(v/R));
const PEAK=dirAt(-54,-34), SEA=dirAt(30,62), PATCH=[[V(.55,-.25,.8),.5,6.3],[V(-.62,-.48,.62),-.4,7.0],[V(.1,-.78,.62),.2,7.8]].map(([d,...o])=>[d.normalize(),...o]), bare=d=>PATCH.every(p=>p[0].dot(d)<Math.cos(.55));
const land=d=>{ const n=noise(d.x*2.2+7,d.y*2.2,d.z*2.2)+.5*noise(d.x*5+3,d.y*5,d.z*5+9), top=smooth(.45,.80,d.y); return clamp((n/1.5-.47)*7+top*2.2-3.2*smooth(.84,.95,d.dot(SEA))+2.5*smooth(.80,.95,d.dot(PEAK))); };
function height(d) {
  const l=land(d), p=smooth(.80,.985,d.dot(PEAK)), hill=smooth(.985,.93,d.y)*noise(d.x*7,d.y*7+4,d.z*7)*2.4;
  return -1.1+1.1*smooth(.25,.6,l)+l*hill*.8+p*p*(9+9*Math.abs(noise(d.x*13,d.y*13,d.z*13)-.5)*2+3*noise(d.x*30,d.y*30,d.z*30))*l;
}
const onRoad=(d,w)=>{ const v=Math.asin(d.z)*R, u=Math.atan2(d.x,d.y)*R, x=Math.asin(d.x)*R; return Math.abs(v-ROAD)<w||(Math.abs(x+21)<w&&(d.y>-.2))&&u<0; };

const lit=(c,k)=>new THREE.MeshBasicMaterial({ color:new THREE.Color(c).multiplyScalar(k) });
/* Een huis met vakwerk, pannen en een schoorsteen. rich: het huis van de hik, met alles erop en eraan. */
function cottage({ w=7,d=5.6,h=4.6,roof=3.0,rich=false,tiles=5,style=0 }) {
  return baking((g,{ box:B,rod,disc,ball })=>{
    const box=(...a)=>B(...(rich?a:a.slice(0,8)));   // de buren hebben geen ronde kantjes nodig
    const wall='#f0dfc0', beam='#6a4028', glow=lit('#ffb45a',2.1), W=w/2, D=d/2, H=h, base=.55, slope=Math.atan2(roof,D+.45), len=Math.hypot(roof,D+.45), at=Math.PI/2;
    box(g,'#8d8580',0,base/2,0,w+.25,base,d+.25,.08); box(g,wall,0,base+(H-base)/2,0,w,H-base,d);
    if (rich) for (let i=0; i<22; i++) for (const s of [0,1]) box(g,['#9d948c','#7f7771','#aba096'][i*7%3],-W+.16+i*(w/22),.14+s*.27,D+.13,w/22-.03,.24,.07,.03);
    // Gevels links en rechts.
    const tri=new THREE.Shape([new THREE.Vector2(-D,0),new THREE.Vector2(D,0),new THREE.Vector2(0,roof*D/(D+.45))]); const gable=new THREE.ExtrudeGeometry(tri,{ depth:w,bevelEnabled:false }).rotateY(at).translate(-W,H,0); g.add(new THREE.Mesh(gable,new THREE.MeshStandardMaterial({ color:wall })));
    for (const s of [-1,1]) { box(g,beam,s*W,H,0,.12,.20,d+.12); box(g,beam,s*W,(H+base)/2,D,.20,H-base,.12); box(g,beam,s*W,H+roof*.42,0,.10,roof*.84,.18); if (rich) for (const q of [-1,1]) rod(g,beam,[s*W,H+.1,q*D*.8],[s*W,H+roof*.6,0],.07); }
    box(g,beam,0,H-.05,D,w+.1,.2,.12); box(g,beam,0,2.62,D,w+.1,.18,.12); if (rich) for (const x of [-2.2,-.75,.75,2.2]) box(g,beam,x,3.65,D,.15,1.9,.10);
    // Pannen, rij voor rij.
    const colors=[['#a94a2e','#b9583a','#9a4028','#c26a45'],['#5c6b7c','#6a7a8b','#526070','#74869a'],['#8d4a3a','#9c5844','#7c3f32','#a9684e']][style%3], cols=rich?17:1;
    for (const s of [-1,1]) for (let j=0; j<tiles; j++) for (let i=0; i<cols; i++) { const u=(j+.5)/tiles*len, tw=(w+.9)/cols, m=box(g,colors[Math.floor(rnd(i*13+j*7+s+style)*4)],-(w+.9)/2+(i+.5)*tw,H+roof-Math.sin(slope)*u+.10+(rich?.035*rnd(i+j*5):0),s*Math.cos(slope)*u,tw*(rich?.94:1),.11,len/tiles*1.14,rich?.03:0); m.rotation.x=s*(slope-.055)+(rich?(rnd(i*3+j)-.5)*.05:0); }
    rod(g,colors[2],[-(w+.9)/2,H+roof+.12,0],[(w+.9)/2,H+roof+.12,0],.14);
    box(g,'#a35a40',W*.55,H+roof+.35,-.55,.85,2.1,.80,.04); box(g,'#8a4a36',W*.55,H+roof+1.38,-.55,1.0,.18,.95,.04); disc(g,'#c46f42',W*.55,H+roof+1.66,-.55,.24,.45,.20,14);
    const pane=(x,y,a,b)=>{ box(g,'#f7ecd4',x,y,D+.05,a+.22,b+.22,.10,.02); box(g,glow,x,y,D+.09,a,b,.04); box(g,'#f7ecd4',x,y,D+.12,.06,b,.04); box(g,'#f7ecd4',x,y,D+.12,a,.06,.04); box(g,'#f7ecd4',x,y-b/2-.16,D+.17,a+.40,.09,.26,.02); };
    for (const x of rich?[-1.48,0,1.48]:[-1.7,1.7]) { pane(x,3.62,.80,1.05); if (rich) for (const s of [-1,1]) { box(g,'#3f7a72',x+s*.66,3.62,D+.06,.30,1.22,.06,.015); } }
    const dx=rich?1.95:0; box(g,'#f7ecd4',dx,1.55,D+.05,1.20,2.15,.12,.03); shine(box(g,['#2f6d6a','#a8433a','#d59a3f'][style%3],dx,1.52,D+.09,.96,1.98,.10,.03),.3); shine(ball(g,'#e0aa55',dx+.34,1.5,D+.17,.055),.9); box(g,'#8d8580',dx,.36,D+.45,1.5,.24,.9,.04); box(g,glow,dx,2.18,D+.145,.50,.34,.02);
    if (!rich) { pane(-2.1,1.7,1.1,1.1); pane(2.1,1.7,1.1,1.1); for (const s of [-1,1]) for (const [y,z] of [[3.3,-1],[3.3,1],[1.6,.2]]) { box(g,'#f7ecd4',s*(W+.03),y,z,.10,1.1,.95); box(g,glow,s*(W+.07),y,z,.06,.9,.75); box(g,'#f7ecd4',s*(W+.09),y,z,.06,.06,.75); box(g,'#f7ecd4',s*(W+.09),y,z,.06,.9,.06); } }
    else { // bloembak onder het grote raam, lantaarn, klimroos en al die jaren reparaties
      box(g,'#7a4a2c',-1.30,.98,D+.30,2.7,.26,.34,.03); for (let i=0; i<64; i++) { const x=-2.55+2.5*rnd(i+3), f=i%3===0; ball(g,f?['#e8643f','#f3b340','#f2ddd0'][i%9/3|0]:i%2?'#5a7f42':'#48703c',x,1.12+(f?.16:.09)+.12*rnd(i),D+.24+.20*rnd(i+8),f?.062:.10+.04*rnd(i+4)); }
      box(g,'#3a2c2a',2.86,2.42,D+.20,.05,.05,.35); box(g,lit('#ffc46a',2.4),2.86,2.20,D+.34,.17,.26,.17,.02); disc(g,'#3a2c2a',2.86,2.37,D+.34,.15,.10,.03,8);
      const X=(x,y,z,s,a,side)=>{ for (const q of [0,1]) { const m=box(g,'#f1e2bd',x+(side?q*.006:0),y,z+(side?0:q*.006),side?.02:s,s*.30,side?s:.02,.008); if (side) m.rotation.x=a+q*1.45; else m.rotation.z=a+q*1.45; } };
      X(-3.0,2.05,D+.02,.85,.5); X(.85,2.20,D+.02,.7,.2); X(W+.02,2.3,.9,1.2,.6,true); X(W+.02,3.6,-1.2,1.0,.2,true); X(.9,3.0,D+.09,.6,.8);
      const crack=(...p)=>g.add(new THREE.Mesh(wire(p,.022,4,p.length*3),new THREE.MeshStandardMaterial({ color:'#3a2620' }))); crack([-3.35,2.55,D+.01],[-3.15,2.30,D+.01],[-3.22,1.95,D+.01],[-2.95,1.60,D+.01],[-3.1,1.2,D+.01]); crack([.62,.6,D+.01],[.80,1.0,D+.01],[.66,1.4,D+.01],[.95,1.9,D+.01],[.85,2.5,D+.01]); crack([W+.01,1.0,2.2],[W+.01,1.7,1.7],[W+.01,2.1,1.9],[W+.01,2.9,1.2],[W+.01,3.4,1.3]); crack([W+.01,4.4,-1.6],[W+.01,3.7,-1.1],[W+.01,3.2,-1.5],[W+.01,2.6,-1.1]);
      for (const [x,y,z,a,l] of [[W+.04,1.55,-.7,.25,2.2],[W+.04,2.95,.5,-.3,1.9]]) { box(g,'#c0915a',x,y,z,.07,.26,l,.02).rotation.x=a; for (const s of [-1,1]) shine(ball(g,'#c3cad0',x+.05,y-s*Math.sin(a)*(l/2-.15),z+s*Math.cos(a)*(l/2-.15),.055),.9); }
      // Spanbanden om de schoorsteen en het dak.
      for (const y of [H+roof+.55,H+roof+1.0]) box(g,'#d0a53a',W*.55,y,-.55,.90,.10,.85,.01);
    }
  });
}
const wood=['#5b7d45','#6d8f4c','#4c6e41','#86964a','#b07a3c'];
const pine=()=>baking((g,{ disc,rod })=>{ rod(g,'#6a4430',[0,0,0],[0,.9,0],.16); for (const [y,r,h] of [[1.35,1.25,1.7],[2.35,.98,1.5],[3.25,.66,1.4]]) disc(g,'#ffffff',0,y,0,r,h,.03,9); });
const bush=()=>baking((g,{ ball,rod })=>{ rod(g,'#6a4430',[0,0,0],[.05,1.5,0],.17); for (const [x,y,z,r] of [[0,2.5,0,1.15],[.75,2.1,.25,.75],[-.7,2.15,.1,.8],[.1,2.0,.75,.7],[0,2.1,-.7,.75]]) { const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),new THREE.MeshStandardMaterial({ color:'#ffffff' })); m.position.set(x,y,z); g.add(m); } });
const lantern=()=>baking((g,{ rod,box,disc })=>{ rod(g,'#33343e',[0,0,0],[0,3.1,0],.055); disc(g,'#33343e',0,.12,0,.16,.24,.10,8); box(g,lit('#ffc979',3),0,3.32,0,.30,.42,.30); disc(g,'#33343e',0,3.62,0,.30,.20,.04,8); });
const fence=()=>baking((g,{ box })=>{ for (const y of [.35,.75]) box(g,'#f3e8d2',0,y,0,2.2,.09,.05); for (let i=0; i<6; i++) box(g,'#f7eedc',-.92+i*.367,.53,.03,.13,1.02,.045,.01); });

const SKY=HEX+`uniform float uUp,uLow; float h2(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
  vec3 heaven(vec3 d){ float y=d.y+uLow; vec3 a=mix(hex(255.,196.,142.),hex(238.,132.,118.),smoothstep(-.08,.12,y)); a=mix(a,hex(132.,92.,158.),smoothstep(.08,.34,y)); a=mix(a,hex(40.,44.,104.),smoothstep(.28,.75,y));
    vec3 s=mix(hex(16.,16.,44.),hex(44.,34.,86.),smoothstep(.9,-.6,abs(d.y+.25*d.x))); vec3 c=mix(mix(a,mix(hex(150.,84.,130.),hex(58.,46.,112.),smoothstep(-.1,.6,y)),min(1.,uUp*2.)),s,max(0.,uUp*2.-1.)); vec2 q=vec2(atan(d.x,d.z)*26.,asin(clamp(d.y,-1.,1.))*26.); vec2 f=floor(q); float r=h2(f); vec2 o=fract(q)-vec2(.3+.4*h2(f+7.),.3+.4*h2(f+3.)); float st=step(.72,r)*smoothstep(.055+.05*h2(f+1.),.01,length(o));
    return c+st*vec3(1.,.93,.8)*mix(smoothstep(.2,.6,y)*.7,.9,uUp); }`;
// De grond: gras, akkers, strand, zee, sneeuw en een weg die helemaal rond loopt.
function soil() {
  const m=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.92 });
  m.onBeforeCompile=s=>{ s.uniforms.uGrit={ value:grit() }; s.vertexShader='attribute float aLand,aHigh; varying float vLand,vHigh; varying vec3 vBall;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLand=aLand; vHigh=aHigh; vBall=normalize(position);');
    s.fragmentShader='varying float vLand,vHigh; varying vec3 vBall; uniform sampler2D uGrit; float wet=0.;\n'+HEX+s.fragmentShader.replace('#include <color_fragment>',`
      vec3 b=normalize(vBall); vec3 w3=pow(abs(b),vec3(4.)); w3/=w3.x+w3.y+w3.z; vec3 P=b*${R.toFixed(1)};
      vec4 big=texture2D(uGrit,P.zy*.028)*w3.x+texture2D(uGrit,P.xz*.028)*w3.y+texture2D(uGrit,P.xy*.028)*w3.z, fin=texture2D(uGrit,P.zy*.21)*w3.x+texture2D(uGrit,P.xz*.21)*w3.y+texture2D(uGrit,P.xy*.21)*w3.z;
      vec3 c=mix(hex(98.,134.,70.),hex(150.,166.,84.),smoothstep(.35,.65,big.r)); c=mix(c,hex(192.,160.,86.),smoothstep(.56,.66,big.g)*.65); c*=.82+.36*fin.g;
      float shore=vLand+(fin.r-.5)*.12; c=mix(hex(232.,204.,150.),c,smoothstep(.62,.80,shore)); wet=smoothstep(.52,.44,shore); vec3 sea=mix(hex(30.,92.,130.),hex(92.,178.,176.),smoothstep(.05,.5,shore)); c=mix(c,sea,wet); c=mix(c,vec3(.9),smoothstep(.055,.0,abs(shore-.50))*.6);
      float hi=vHigh+(fin.r-.5)*2.2; c=mix(c,hex(128.,112.,112.)*(.75+.5*fin.g),smoothstep(3.2,5.,hi)); c=mix(c,vec3(.93,.95,1.),smoothstep(7.6,9.,hi)); c=mix(c,vec3(.93,.95,1.),smoothstep(.80,.86,-b.y*.94-b.x*.34+(big.r-.5)*.3));
      float u=atan(b.x,b.y)*${R.toFixed(1)}, v=asin(b.z)*${R.toFixed(1)}, x=asin(b.x)*${R.toFixed(1)}; float e1=abs(v-${ROAD.toFixed(1)}), e2=abs(x+21.); if (b.y<-.2) e2=9.; float e=min(e1,e2)+(fin.r-.5)*.35; vec3 path=hex(196.,164.,128.)*(.80+.4*fin.a); path*=1.-.13*smoothstep(.45,.0,abs(e-.95));
      c=mix(c,path,smoothstep(2.05,1.8,e)*(1.-wet)); c=mix(c,hex(232.,214.,180.),smoothstep(.16,.06,abs(e-2.05))*.7*(1.-wet)); float up=length(vec2(u-1.95,0.)); c=mix(c,hex(208.,186.,154.)*(.8+.4*fin.g),smoothstep(.75,.6,up)*step(3.2,v)*step(v,${(ROAD-1.8).toFixed(1)})*step(.8,b.y));
      diffuseColor.rgb=c;`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.95,.28,wet);'); };
  shadows(m); m.customProgramCacheKey=()=>'hikgrond'; return m;
}
function* globe() { const g=new THREE.SphereGeometry(1,220,150), p=g.attributes.position, a=new Float32Array(p.count), b=new Float32Array(p.count), d=V(); for (let i=0; i<p.count; i++) { if (i%700===699) yield; d.fromBufferAttribute(p,i).normalize(); const h=height(d); a[i]=land(d); b[i]=h; d.multiplyScalar(R+h); p.setXYZ(i,d.x,d.y,d.z); } g.setAttribute('aLand',new THREE.BufferAttribute(a,1)); g.setAttribute('aHigh',new THREE.BufferAttribute(b,1)); yield; g.computeVertexNormals(); const n=g.attributes.normal; for (let j=0; j<=150; j++) { const s=j*221, e=s+220; n.setXYZ(e,n.getX(s),n.getY(s),n.getZ(s)); } return g; }

// Hoe breed en hoe hoog het beeld is bij elke gok, en waar het midden ligt (nullen in de gok: half breed, half hoog, midden).
const VIEW=[[2.8,6.3,5.9,5.0],[3.3,10,7.2,5.2],[4,20,11,4.5],[4.8,38,20,-3],[5.6,62,40,-26],[6.4,66,66,-R+2],[7.2,88,92,-R+13],[8.1,106,100,-R+6],[9,128,112,-R]];
const read=(l,k)=>{ let i=1; while (i<VIEW.length-1&&VIEW[i][0]<l) i++; const a=VIEW[i-1], b=VIEW[i], t=clamp((l-a[0])/(b[0]-a[0])); return k<3?Math.exp(mix(Math.log(a[k]),Math.log(b[k]),t)):mix(a[k],b[k],t); };
const simple=portions({ ...Object.fromEntries([0,1,2].map(i=>['kind'+i,()=>cottage({ w:[6.6,7.4,6][i],h:[4.5,4.7,5.2][i],roof:[2.8,2.5,3.5][i],style:i })])),pine,bush });
const stock=portions({ hero:()=>cottage({ rich:true,h:4.7,roof:3.1,tiles:9 }),globe,lamp:lantern,fence });
export const grovePieces=simple.pieces, townPieces=[...simple.pieces,...stock.pieces];
const plain=()=>{ const s=simple(); return { ...s,homes:[s.kind0,s.kind1,s.kind2] }; };
export function* hickville(root,kit) {
  const { group,mesh,batch }=kit, all=group(root), ball=group(all), town=group(ball), up=V(0,1,0), O=new THREE.Object3D(), Q=V(), P=V(), q1=new THREE.Quaternion(), q2=new THREE.Quaternion(), uUp={ value:0 }, uLow={ value:0 };
  const made={ ...stock(),...plain() };
  all.visible=false; const air=dome(all,SKY,{ uUp,uLow }); ball.position.copy(MID);
  yield; const skin=matte({ roughness:.85 }); const earth=mesh(ball,made.globe,soil()); earth.receiveShadow=true;
  const steel=new THREE.MeshStandardMaterial({ color:'#c9d0d6',roughness:.35,metalness:.3 }), rope=new THREE.MeshStandardMaterial({ color:'#e2c68e',roughness:.8 });
  const hero=group(town), body=mesh(hero,made.hero,skin); body.castShadow=body.receiveShadow=true;
  // Achter het grote raam: dezelfde stoel, dezelfde lamp, dezelfde pluk haar.
  const inside=(()=>{ const c=document.createElement('canvas'); c.width=512; c.height=300; const x=c.getContext('2d'), g=x.createRadialGradient(390,110,10,330,150,360); g.addColorStop(0,'#fff0bd'); g.addColorStop(.35,'#ffbf62'); g.addColorStop(1,'#c4602c'); x.fillStyle=g; x.fillRect(0,0,512,300); x.fillStyle='#8e4a2a'; x.fillRect(0,210,512,90); x.fillStyle='#a7633a'; x.fillRect(60,50,76,58); x.fillStyle='#ffd99a'; x.fillRect(67,57,62,44); x.fillStyle='#fff6d6'; x.beginPath(); x.moveTo(372,40); x.lineTo(420,40); x.lineTo(442,100); x.lineTo(350,100); x.fill(); x.fillStyle='#5a2f1c'; x.fillRect(393,100,6,150);
    x.fillStyle='#6a2414'; x.beginPath(); x.moveTo(178,290); x.lineTo(170,170); x.quadraticCurveTo(168,96,232,92); x.quadraticCurveTo(300,94,300,170); x.lineTo(296,290); x.fill(); x.beginPath(); x.ellipse(170,205,26,24,0,0,tau); x.ellipse(306,205,26,24,0,0,tau); x.fill(); x.fillRect(148,205,180,95); x.strokeStyle='#efe6da'; x.lineWidth=4; for (let i=0; i<26; i++) { const a=-1.25+2.5*i/25; x.beginPath(); x.moveTo(234+a*26,98); x.quadraticCurveTo(234+a*42,60-14*rnd(i),234+a*(50+26*rnd(i+4)),72-30*rnd(i+2)); x.stroke(); }
    x.fillStyle='#9a3a22'; for (const s of [0,1]) { x.beginPath(); const X=s*512, k=s?-1:1; x.moveTo(X,0); x.lineTo(X+k*92,0); x.quadraticCurveTo(X+k*84,150,X+k*26,190); x.lineTo(X+k*56,300); x.lineTo(X,300); x.fill(); } const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; })();
  const big=group(hero,-1.30,1.82,2.8); mesh(big,new THREE.PlaneGeometry(2.45,1.44),new THREE.MeshBasicMaterial({ map:inside }),0,0,.10); const frame=mesh(big,bake((g,{ box })=>{ for (const s of [-1,1]) { box(g,'#f7ecd4',s*1.28,0,.10,.14,1.62,.16,.02); box(g,'#f7ecd4',0,s*.77,.10,2.7,.14,.16,.02); box(g,'#f7ecd4',s*.42,0,.11,.05,1.44,.06); } }),skin); frame.castShadow=true;

  // Kavels: een straat, een rij erachter en de rest verspreid over de bol.
  yield; const lots=[], free=(d,r)=>lots.every(o=>o.d.dot(d)<Math.cos(r/R)), put=(d,yaw,s=1,kind=lots.length)=>lots.push({ d,yaw,s,kind:kind%3,far:Math.acos(clamp(d.y,-1,1))*R,seed:lots.length+1 });
  for (const [u,v] of [[13.2,.3],[-12.9,-.4],[25.6,0],[-30,.3],[38,.2],[6.5,-15],[-7.5,-15.6],[20,-14.5],[-32,-15],[33,-15.5],[-14,20],[13,21],[26,18.5],[-31,19]]) put(dirAt(u,v),v>10?Math.PI:0);
  const green=dirAt(0,24); for (let i=0; i<420&&lots.length<100; i++) { if (i%60===59) yield; const y=1-2*(i+.5)/420, a=i*2.39996, r=Math.sqrt(1-y*y), d=V(Math.sin(a)*r,y,Math.cos(a)*r); if (d.y>Math.cos(24/R)||d.dot(green)>Math.cos(14/R)||land(d)<.85||!bare(d)||height(d)>2.2||onRoad(d,6)||!free(d,9.5)) continue; const v=Math.asin(d.z)*R; put(d,v>ROAD?Math.PI:0,.95+.25*rnd(i)); }
  const homes=made.homes.map((g,k)=>batch(town,g,skin,lots.filter(o=>o.kind===k).length)); for (const b of homes) b.mesh.castShadow=b.mesh.receiveShadow=true;
  const trees=[]; for (let i=0; i<900&&trees.length<300; i++) { if (i%100===99) yield; const y=1-2*(i+.5)/900, a=i*2.39996+.7, r=Math.sqrt(1-y*y), d=V(Math.sin(a)*r,y,Math.cos(a)*r), h=height(d); if (land(d)<.85||!bare(d)||h>5.5||onRoad(d,3.4)||d.y>Math.cos(9/R)||!free(d,6.2)) continue; const v=Math.asin(d.z)*R, u=Math.atan2(d.x,d.y)*R; if (v>ROAD&&v<30&&Math.abs(u)<9&&d.y>.5) continue; trees.push({ d,h,k:h>1.4||rnd(i)<.45?0:1,s:.7+.55*rnd(i+5),c:wood[Math.floor(rnd(i+9)*5)] }); }
  for (const [u,v,k,s] of [[-6.4,-3.6,1,1.05],[6.3,-5.2,0,1.15],[8.6,.4,1,.60],[-8.7,.6,0,.55]]) trees.push({ d:dirAt(u,v),h:0,k,s,c:wood[k?1:2] });
  yield; const stand=(o,d,h,yaw=0)=>{ o.position.copy(d).multiplyScalar(R+h); q1.setFromUnitVectors(up,d); q2.setFromAxisAngle(up,yaw); o.quaternion.copy(q1).multiply(q2); };
  for (const [k,g] of [[0,made.pine],[1,made.bush]]) { const L=trees.filter(t=>t.k===k), b=batch(town,g,skin,L.length); b.mesh.castShadow=true; b.update(L.length,(o,i)=>{ stand(o,L[i].d,L[i].h-.08,i*1.7); o.scale.setScalar(L[i].s); return k?L[i].c:(i%3?'#4c7258':'#5f8357'); }); }
  yield; const posts=[]; for (let i=0; i<20; i++) { const u=(i-9.5)*14.4; const d=dirAt(0,ROAD+2.6), D=d.clone().applyAxisAngle(V(0,0,1),-u/R); if (land(D)>.7&&height(D)<3) posts.push([D,height(D)]); } { const b=batch(town,made.lamp,skin,posts.length); b.mesh.castShadow=true; b.update(posts.length,(o,i)=>stand(o,posts[i][0],posts[i][1])); }
  const rails=[]; for (const u of [-5.6,-3.4,-1.2,.9-1e-3,4.6]) if (u!==.9-1e-3) rails.push([dirAt(u,5.2),0]); for (const v of [4.1,1.9,-.3,-2.5]) for (const u of [-6.7,5.7]) rails.push([dirAt(u,v),Math.PI/2]); { const b=batch(town,made.fence,skin,rails.length); b.mesh.castShadow=true; b.update(rails.length,(o,i)=>stand(o,rails[i][0],-.02,rails[i][1])); }

  // Zeilbootjes op zee.
  const boats=[]; for (let i=0; i<260&&boats.length<9; i++) { const y=1-2*(i+.5)/260, a=i*2.39996+2, r=Math.sqrt(1-y*y), d=V(Math.sin(a)*r,y,Math.cos(a)*r); if (land(d)>.02||!bare(d)||d.z<-.2||boats.some(o=>o.dot(d)>Math.cos(13/R))) continue; boats.push(d); }
  yield; const fleet=batch(town,bake((g,{ box,rod })=>{ const hull=new THREE.SphereGeometry(1,14,6,0,tau,Math.PI/2,Math.PI/2).scale(1.7,.7,.62); g.add(new THREE.Mesh(hull,new THREE.MeshStandardMaterial({ color:'#a8433a' }))); box(g,'#d9b483',0,0,0,2.7,.10,.85); rod(g,'#6a4430',[0,0,0],[0,3.6,0],.05); const sail=(pts,c)=>{ const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))); g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s,{ depth:.05,bevelEnabled:false }),new THREE.MeshStandardMaterial({ color:c }))); }; sail([[.12,.5],[1.5,.5],[.12,3.4]],'#fff6e2'); sail([[-.12,.5],[-1.2,.5],[-.12,2.9]],'#f3d9b0'); }),skin,Math.max(1,boats.length)); fleet.mesh.castShadow=true;
  const coil=spring(), springs=batch(town,coil.g,steel,4+lots.length*2); springs.mesh.castShadow=true; steel.onBeforeCompile=coil.fix;
  const ties=batch(town,new THREE.CylinderGeometry(1,1,1,6),rope,4), pegs=batch(town,new THREE.CylinderGeometry(.10,.07,.7,7),new THREE.MeshStandardMaterial({ color:'#8a5a38' }),4); ties.mesh.castShadow=pegs.mesh.castShadow=true;
  const PEG=[[-7.7,3.9],[7.4,3.9],[-7.5,-4.4],[7.5,-4.4]], EAVE=[[-3.55,4.75,2.9],[3.55,4.75,2.9],[-3.55,4.75,-2.9],[3.55,4.75,-2.9]]; pegs.update(4,(o,i)=>{ stand(o,dirAt(...PEG[i]),.2); });
  const puffs=batch(town,new THREE.IcosahedronGeometry(1,2),new THREE.MeshStandardMaterial({ color:'#fff1e4',roughness:1 }),32);

  // In de ruimte: een veer onder de planeet, pleisters, een maan aan een touw en buren die het ook te pakken krijgen.
  const deep=group(all), jack=mesh(deep,coil.g,steel.clone()); jack.material.onBeforeCompile=coil.big; jack.material.customProgramCacheKey=()=>'hikveer'; const plate=mesh(ball,new THREE.CylinderGeometry(15,17,3,48),steel,0,-R-1,0), foot=mesh(deep,new THREE.CylinderGeometry(21,23,4,56),steel); for (const m of [plate,foot]) m.material=new THREE.MeshStandardMaterial({ color:'#8d98a6',roughness:.45,metalness:.2 });
  const stick=(at,turn,k)=>{ const g=group(ball); const strip=new THREE.SphereGeometry(R+.9,28,8,-.46,.92,Math.PI/2-.115,.23), pad=new THREE.SphereGeometry(R+1.1,14,8,-.13,.26,Math.PI/2-.112,.224), m=new THREE.MeshStandardMaterial({ color:'#eebf95',roughness:.8,side:THREE.DoubleSide }), w=new THREE.MeshStandardMaterial({ color:'#fff3e2',roughness:.9 }); for (const s of [0,1]) { const h=group(g); mesh(h,strip,m); if (!s) mesh(h,pad,w); h.rotation.z=s*1.5; h.scale.setScalar(1+s*.006); } g.quaternion.setFromUnitVectors(V(-1,0,0),at); g.rotateX(turn); g.userData.k=k; return g; };
  // SphereGeometry begint op -x; de strook ligt dus rond -x.
  const patches=PATCH.map(p=>stick(...p));
  const moon=group(deep), rock=mesh(moon,(()=>{ const g=new THREE.IcosahedronGeometry(1,24), p=g.attributes.position, d=V(), pits=Array.from({ length:26 },(_,i)=>{ const y=1-2*(i+.5)/26, a=i*2.4; const r=Math.sqrt(1-y*y); return [V(Math.sin(a)*r,y,Math.cos(a)*r),.10+.22*rnd(i)**2]; }); for (let i=0; i<p.count; i++) { d.fromBufferAttribute(p,i).normalize(); let h=1+.02*noise(d.x*6,d.y*6,d.z*6); for (const [c,r] of pits) { const e=d.distanceTo(c)/r; if (e<1.4) h+=r*(e<1?-.16*(1-e*e)+.05*e**4:.05*Math.max(0,1-(e-1)/.4)); } d.multiplyScalar(h); p.setXYZ(i,d.x,d.y,d.z); } g.computeVertexNormals(); return g; })(),'#d9d2c6'); rock.scale.setScalar(12);
  const line=batch(deep,new THREE.CylinderGeometry(1,1,1,6),rope,2); const hoop=mesh(moon,new THREE.TorusGeometry(12.25,.35,8,60),rope); hoop.rotation.y=.5; hoop.rotation.x=.3;
  const banded=(a,b,c)=>{ const m=new THREE.MeshStandardMaterial({ roughness:.8 }); const k=document.createElement('canvas'); k.width=8; k.height=256; const x=k.getContext('2d'); for (let i=0; i<256; i++) { const t=noise(3,i*.05,1)*.6+noise(8,i*.17,4)*.4; x.fillStyle='#'+new THREE.Color(a).lerp(new THREE.Color(t>.5?b:c),Math.abs(t-.5)*2.6).getHexString(); x.fillRect(0,i,8,1); } m.map=new THREE.CanvasTexture(k); m.map.colorSpace=THREE.SRGBColorSpace; return m; };
  const saturn=group(deep), sat=mesh(saturn,new THREE.SphereGeometry(17,48,32),banded('#e9c58f','#f6e2b8','#c98f5c')), ring=mesh(saturn,(()=>{ const g=new THREE.RingGeometry(22,35,90,8), c=[], p=g.attributes.position; for (let i=0; i<p.count; i++) { const r=Math.hypot(p.getX(i),p.getY(i)), k=.55+.45*Math.sin(r*2.7)*Math.sin(r*1.1+1); c.push(.95*k,.78*k,.55*k); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g.rotateX(-Math.PI/2); })(),new THREE.MeshStandardMaterial({ vertexColors:true,side:THREE.DoubleSide,roughness:.9 })); saturn.rotation.set(.28,0,-.34); const mars=mesh(deep,new THREE.SphereGeometry(10,40,28),banded('#c9623e','#e08a5a','#8f4030'));

  const hopping=(x,a,T)=>x<=0||a<=0?0:x<T?a*4*x/T*(1-x/T):a*.24*Math.exp(-(x-T)*1.9)*Math.abs(Math.sin((x-T)*4.2))*(x-T>0?1:0);
  let lights, span=0;
  return { group:all,
    light(hemi,sun,rim) { lights=[hemi,sun,rim]; span=0; mood(root,{ sky:1.25,skyColor:'#c6b4ea',groundColor:'#7d5668',key:2.7,keyColor:'#ffc08a',rim:1.5,rimColor:'#8ba6ff' }); sun.shadow.bias=-.0008; },
    update(l,x,t,see) {
      const w=read(l,1), h=read(l,2), cy=read(l,3), globeHop=smooth(6.2,7.2,l)*(6+7*smooth(7,9,l)), space=smooth(4.9,6.3,l), reach=mix(4,150,smooth(3.05,5.9,l)), jump=mix(.75,2.3,smooth(2.8,4.6,l)); uUp.value=space;
      // Licht en schaduw lopen mee met wat er in beeld is.
      if (lights&&Math.abs(w/span-1)>.02) { span=w; const [,sun,rim]=lights, r=Math.min(w*1.25,64), y=Math.max(cy,-R*.6); sun.target.position.set(0,y,0); sun.position.set(-1.5*r,y+1.35*r,1.75*r); rim.position.set(1,.6,-1.1); Object.assign(sun.shadow.camera,{ left:-r,right:r,top:r,bottom:-r,near:.1,far:r*5.5 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias=.0035*r; }
      const T=mix(.85,1.05,smooth(2.8,4.6,l)), y=hopping(x,jump,T), lift=.95, wob=x>0?Math.sin(x*6.2)*Math.exp(-x*1.3):0;
      hero.position.set(0,R+lift+y,0); hero.rotation.set(.018*wob,0,.045*wob+.022); hero.scale.set(1-.02*wob,1+.035*wob,1-.02*wob); hero.updateMatrix();
      springs.update(4+lots.length*2,(o,i)=>{ if (i<4) { P.set(i%2?2.9:-2.9,.05,i>1?2.2:-2.2); Q.copy(P).applyMatrix4(hero.matrix); const g=R-.05; o.position.set(Q.x,g,Q.z); o.scale.set(.42,Math.max(.1,Q.y-g),.42); o.rotation.set(0,i*1.3,0); return; }
        const k=(i-4)>>1, L=lots[k]; if (!(L.y>.04)) { o.scale.setScalar(1e-4); return; } stand(o,L.d,L.h-.1,L.yaw); P.set((i%2?1:-1)*1.9*L.s,0,0).applyQuaternion(o.quaternion); o.position.add(P); o.scale.set(.5*L.s,L.y+.15,.5*L.s); });
      ties.update(4,(o,i)=>{ Q.set(...EAVE[i]).applyMatrix4(hero.matrix); P.copy(dirAt(...PEG[i])).multiplyScalar(R+.45); const d=Q.distanceTo(P); o.position.copy(Q).lerp(P,.5); o.quaternion.setFromUnitVectors(up,Q.sub(P).normalize()); o.scale.set(.032,d,.032); });
      // De sprong loopt als een golf de straat uit.
      const seen=homes.map(()=>0); for (const L of lots) { const on=smooth(reach,reach*.72,L.far); L.h??=height(L.d); L.y=(.55*on+hopping(x-.10-L.far*.011,jump*(.7+.5*rnd(L.seed))*on,T)); L.lean=wob*.05*on*(L.seed%2?1:-1); }
      homes.forEach((b,k)=>{ const mine=lots.filter(o=>o.kind===k); b.update(mine.length,(o,i)=>{ const L=mine[i]; stand(o,L.d,L.h-.12+L.y,L.yaw); q2.setFromAxisAngle(V(0,0,1),L.lean); o.quaternion.multiply(q2); o.scale.setScalar(L.s); return ['#ffffff','#ffe9d6','#e8eef6','#fff3cf'][L.seed%4]; }); });
      puffs.update(32,(o,i)=>{ const k=i>>3, a=x+k*3.6-.1, q=i%8; if (a<=0||a>11||l>6.2) { o.scale.setScalar(1e-4); return; } const b=q/8*tau, r=(.16+.20*a**.75), s=(.24+.17*a**.7)*smooth(0,.15,a)*smooth(11,7,a); o.position.set(1.93+.26*a+.10*a*Math.sin(a+k)*.4+Math.cos(b)*r,R+lift+9.9+1.05*a-.02*a*a+Math.sin(b)*r*.25,-.55-.12*a+Math.sin(b)*r); o.scale.setScalar(s*(.8+.4*rnd(i))); });
      fleet.update(boats.length,(o,i)=>{ stand(o,boats[i],-1.0+.12*Math.sin(t*.9+i),i*1.1); q2.setFromAxisAngle(V(1,0,0),.10*Math.sin(t*.8+i*2)+.35*wob*space); o.quaternion.multiply(q2); o.scale.setScalar(1.5); });
      // De planeet zelf.
      const TT=1.5, gy=hopping(x,globeHop,TT), g=globeHop?x<.0?0:x<TT?0:Math.exp(-(x-TT)*2.4)*Math.cos((x-TT)*7):0, far=smooth(6.3,7.0,l); ball.position.set(0,-R+gy,0); ball.scale.set(1+.022*g*far,1-.03*g*far,1+.022*g*far); ball.rotation.z=globeHop*.0035*(x>0?Math.sin(x*3)*Math.exp(-x*.8):0);
      deep.visible=l>5.8; if (deep.visible) {
        const from=-2*R-1, foothold=from-mix(6,40,smooth(6.4,9,l)), show=smooth(6.2,6.8,l); jack.visible=foot.visible=plate.visible=show>.01; plate.scale.setScalar(Math.max(.01,show)); jack.position.set(0,foothold+2,0); jack.scale.set(11*show+.01,Math.max(1,from+gy-foothold-2),11*show+.01); foot.position.y=foothold; foot.scale.setScalar(Math.max(.01,show));
        for (const p of patches) { const k=smooth(p.userData.k,p.userData.k+.35,l); p.visible=k>.01; p.scale.setScalar(.96+.04*k); }
        const out=smooth(6.0,6.9,l), my=hopping(x-.28,globeHop*1.5,1.5); moon.visible=line.mesh.visible=out>.01; moon.position.set(mix(30,57,out),mix(-20,24,out)+my,mix(-40,8,out)); moon.rotation.set(0,.4+t*.03,.12*Math.sin(t*.4)); line.update(1,(o)=>{ Q.set(-.62,-.64,.35).normalize().multiplyScalar(12.2).add(moon.position); P.copy(dirAt(33,20)).multiplyScalar(R-.3).add(ball.position); const d=Q.distanceTo(P); o.position.copy(Q).lerp(P,.5); o.quaternion.setFromUnitVectors(up,Q.sub(P).normalize()); o.scale.set(.32,d,.32); });
        const a=smooth(7.3,8.2,l), b=smooth(8.0,8.9,l); saturn.visible=a>.01; saturn.position.set(-96,42+hopping(x-.5,15*a,1.4),-60); saturn.scale.setScalar(Math.max(.01,a)); sat.position.y=hopping(x-.8,9*a,1.1); mars.visible=b>.01; mars.position.set(96,-78+hopping(x-.75,20*b,1.3),-10); mars.scale.setScalar(Math.max(.01,b));
      } else plate.visible=false; if (!deep.visible) for (const p of patches) p.visible=false;
      see.turn=mix(.42,.18,smooth(3.2,6,l)); see.tilt=mix(mix(.10,.50,smooth(2.9,4.9,l)),.16,smooth(5.0,6.8,l)); const front=l<4?3:0; see.far=1400; see.near=.5;
      uLow.value=Math.max(0,Math.sin(see.tilt)*1.05-.10); const rock2=.02*Math.sin(t*.12); see.turn+=rock2; const C=Math.cos(see.turn), S=Math.sin(see.turn); for (const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]) see.put(a*w*C+front*S,cy+b*h,-a*w*S+front*C);
    }};
}
// Een veer waarvan de draad rond blijft als hij uitrekt.
function spring() {
  const T=5, K=8, N=90, pos=[], idx=[], nor=[], up=[]; for (let i=0; i<=N; i++) { const u=i/N, a=u*T*tau, c=Math.cos(a), s=Math.sin(a); for (let j=0; j<K; j++) { const q=j/K*tau, r=1+.15*Math.cos(q); pos.push(c*r,u,s*r); nor.push(c*Math.cos(q),Math.sin(q),s*Math.cos(q)); up.push(Math.sin(q)); if (i<N) { const p=i*K+j, o=i*K+(j+1)%K; idx.push(p,p+K,o,o,p+K,o+K); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('aUp',new THREE.Float32BufferAttribute(up,1)); g.setIndex(idx);
  const put=m=>s=>{ s.vertexShader='attribute float aUp;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\ntransformed.y+=aUp*.15*length(${m}[0].xyz)/max(.001,length(${m}[1].xyz));`); };
  return { g,fix:put('instanceMatrix'),big:put('modelMatrix') };
}
// Bomen, huisjes en lantaarns op de achterkant van een andere kleine planeet (de magnetron).
export function grove(root,kit,{ R:r,z }) {
  const few=plain();
  const g=kit.group(root,0,-r,z), skin=matte({ roughness:.85 }), up=V(0,1,0), q=new THREE.Quaternion(), spots=[]; for (let i=0; i<700; i++) { const y=1-2*(i+.5)/700, a=i*2.39996, k=Math.sqrt(1-y*y), d=V(Math.sin(a)*k,y,Math.cos(a)*k); if (d.z>-.10||d.z<-.62||(y>.97&&d.z>-.3)||y<-.75) continue; spots.push(d); }
  const homes=spots.filter((d,i)=>i%11===3&&d.y>-.2), rest=spots.filter(d=>homes.every(h=>h.dot(d)<Math.cos(3.0/r))), size=.55;
  const put=(geo,L,f,s,color)=>{ const b=kit.batch(g,geo,skin,Math.max(1,L.length)); b.mesh.castShadow=true; b.update(L.length,(o,i)=>{ q.setFromUnitVectors(up,L[i]); o.position.copy(L[i]).multiplyScalar(r-.05); o.quaternion.copy(q); o.scale.setScalar(s*f(i)); return color(i); }); };
  few.homes.forEach((h,k)=>put(h,homes.filter((_,i)=>i%3===k),()=>1,size,()=>'#ffffff')); put(few.pine,rest.filter((_,i)=>i%3),i=>.75+.5*rnd(i),.62,i=>i%2?'#3f6a58':'#4f7d5e'); put(few.bush,rest.filter((_,i)=>i%3===0),i=>.75+.5*rnd(i),.62,i=>i%4?'#5b7d45':'#86964a');
  return g;
}
