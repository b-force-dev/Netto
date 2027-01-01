/* Schemering boven een stad vol lichtjes. Op de heuvel ervoor staan precies zoveel reuzenletters als je gokt: één eenzame H, een onzinwoord,
   een hele helling vol, en bij een gekke gok een sliert om de aarde. Zonder gok is de heuvel kaal. Eén eenheid is vijf meter.
   Alleen bij de onthulling van het echte getal staat er wat er vroeger stond. */
import * as THREE from 'three';
import { bake } from '../craft.js';
import { noise } from '../clay.js';
import { blotTexture } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { HEX, dome, grit, lens } from './optics.js';
import { clump, palm } from './rainforest.js';
import { tuft } from './valley.js';
import { STARS, planet } from './planetball.js';

const mix=(a,b,k)=>a+(b-a)*k, HIGH=2.8, PITCH=3.05, DOWN=6.6, DEEP=200, FULL=10000, SOLID=900, KINDS='HOLYWDAN';
const FIRST='HWOLDNYAOLWHDOYNLAWODHLNOYWADL', letterAt=i=>i<FIRST.length?FIRST[i]:KINDS[Math.floor(rnd(i*3.7)*8)];

/* ---------- de heuvel ---------- : een kam langs x, met de helling naar de kijker toe */
const wave=(a,q)=>noise(a+50,q,7.3)-.5, FLAT=wave(0,1)*64+wave(0,2)*15+wave(0,3)*2;
const crest=x=>wave(x/330,1)*64+wave(x/74,2)*15+wave(x/15,3)*2-FLAT-Math.max(0,Math.abs(x)-430)*.16;
export const height=(x,z)=>{ const c=crest(x); if (z<0) return c+.25*z-Math.max(0,-z-3)*.55; const far=Math.min(1,z/60); return c-.20*Math.min(z,2.4)-.60*Math.max(0,z-2.4)+far*11*(noise(x/60+9,z/110,3)-.5)+Math.min(1,z/8)*2.2*(noise(x/9,z/12,5)-.5); };
function land() {
  const X=230, Z=92, pos=new Float32Array((X+1)*(Z+1)*3), idx=new Uint32Array(X*Z*6); let p=0, q=0;
  for (let j=0; j<=Z; j++) { const v=j/Z, z=v<.16?-70*((.16-v)/.16)**1.7:430*((v-.16)/.84)**2.1; for (let i=0; i<=X; i++) { const u=i/X*2-1, x=Math.sign(u)*(60*Math.abs(u)+1100*Math.abs(u)**3.6); pos[p++]=x; pos[p++]=height(x,z); pos[p++]=z; if (i<X&&j<Z) { const a=j*(X+1)+i; idx.set([a,a+X+1,a+1,a+1,a+X+1,a+X+2],q); q+=6; } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setIndex(new THREE.BufferAttribute(idx,1)); g.computeVertexNormals(); return g;
}

/* ---------- de stad ---------- : straten met lantaarns en ramen van boven, naadloos */
function streets() {
  const S=1024, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d'); x.fillStyle='#05060f'; x.fillRect(0,0,S,S);
  const dot=(a,b,r,col,k)=>{ for (const ox of a<12?[0,S]:a>S-12?[0,-S]:[0]) for (const oy of b<12?[0,S]:b>S-12?[0,-S]:[0]) { const g=x.createRadialGradient(a+ox,b+oy,0,a+ox,b+oy,r); g.addColorStop(0,col); g.addColorStop(1,'rgba(0,0,0,0)'); x.globalAlpha=k; x.fillStyle=g; x.fillRect(a+ox-r,b+oy-r,2*r,2*r); } };
  x.globalCompositeOperation='lighter';
  for (let i=0; i<16; i++) for (const dir of [0,1]) { const at=i*64+(rnd(i*3+dir)-.5)*16, big=i%4===dir; x.globalAlpha=big?.30:.10; x.fillStyle='#ff9a4a'; dir?x.fillRect(0,at-(big?3:1.5),S,big?6:3):x.fillRect(at-(big?3:1.5),0,big?6:3,S); for (let k=0; k<(big?64:40); k++) { const t=(k+.5)/(big?64:40)*S; dot(dir?t:at+(k%2?4:-4),dir?at+(k%2?4:-4):t,big?9:6,big?'#ffc070':'#ff9c50',.95); } }
  for (let i=0; i<2600; i++) dot(rnd(i*3)*S,rnd(i*5+1)*S,2.2+3.4*rnd(i*7)**3,['#ffe2ac','#ffcf88','#fff4dc','#bcd4ff','#ff8a5a','#ffd9a0'][i%6],.35+.6*rnd(i*11));
  for (let i=0; i<46; i++) dot(rnd(i*13)*S,rnd(i*17+2)*S,12+10*rnd(i),['#ffe9c0','#9fc4ff','#ff6a5a','#7af0c8'][i%4],.8);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=16; return t;
}
const HAZE='vec3 low(vec3 d){ float s=pow(clamp(dot(normalize(d.xz+1e-5),normalize(vec2(-.55,-.83)))*.5+.5,0.,1.),3.); return mix(hex(92.,62.,124.),hex(246.,126.,84.),s); }';
const SKY=`uniform sampler2D grain, city; uniform float time; ${HEX} ${HAZE}
  vec3 heaven(vec3 d){ float e=d.y; if (e<-.0006) { float t=(cameraPosition.y+${DEEP.toFixed(1)})/-e; vec2 p=cameraPosition.xz+d.xz*t; vec2 q=mat2(.94,.34,-.34,.94)*p; vec2 a=q/310.; float px=length(fwidth(a)); vec3 c=texture2D(city,a).rgb*.8; vec3 c2=texture2D(city,q.yx/1270.+.3).rgb; vec4 g=texture2D(grain,p/5200.), g2=texture2D(grain,p/1500.+.4);
      float park=smoothstep(.38,.56,g.r*.6+g2.g*.4); c=mix(c,c*.35+c2*1.6,smoothstep(.06,.6,px)*.6); c*=.22+1.35*park; c*=1.+.25*sin(time*2.3+p.x*.9+p.y*1.7); c+=hex(30.,24.,58.)*.5+hex(255.,150.,80.)*.02*park; float f=1.-exp(-t/9000.); c=mix(c,low(d)*.50,f*f*.80); return mix(c,low(d)*.86,smoothstep(-.035,-.001,e)*.8); }
    vec3 c=mix(low(d),hex(146.,72.,134.),smoothstep(.0,.085,e)); c=mix(c,hex(62.,50.,130.),smoothstep(.04,.20,e)); c=mix(c,hex(16.,20.,68.),smoothstep(.13,.50,e)); vec2 p=vec2(atan(d.x,-d.z),e*3.4); float n=texture2D(grain,p*vec2(.33,1.)+vec2(time*.0006,.2)).r*.62+texture2D(grain,p*vec2(1.0,3.)+.4).g*.38, m=texture2D(grain,p*vec2(.33,1.)+vec2(time*.0006,.17)).r*.62+.19;
    float k=smoothstep(.50,.66,n)*smoothstep(.01,.08,e)*smoothstep(.62,.28,e); c=mix(c,mix(hex(96.,54.,120.),hex(255.,150.,112.),clamp(.5+(n-m)*5.,0.,1.)*smoothstep(.45,.0,e)),k*.72);
    vec3 g=d*150., id=floor(g); float r=fract(sin(dot(id,vec3(12.98,78.23,37.72)))*43758.5); c+=vec3(.9,.93,1.)*step(.985,r)*smoothstep(.34,.04,length(fract(g)-.5))*smoothstep(.10,.4,e)*(.3+.7*fract(r*77.))*(1.-k);
    float b=texture2D(grain,vec2(p.x*.42,.37)).r*.7+texture2D(grain,vec2(p.x*1.7,.71)).g*.3; for (int i=0; i<2; i++) { float q=i==0?(b-.34)*.16:(texture2D(grain,vec2(p.x*.8+.5,.13)).r-.38)*.085; c=mix(c,mix(low(d),hex(74.,48.,108.),i==0?.55:.8),smoothstep(-.0012,.0012,q-e)); } return c; }`;

/* ---------- letters ---------- : 1 hoog, in rechte stroken, zoals platen op een raamwerk */
const OUT={ H:[[[-.36,0],[-.14,0],[-.14,.39],[.14,.39],[.14,0],[.36,0],[.36,1],[.14,1],[.14,.60],[-.14,.60],[-.14,1],[-.36,1]]],L:[[[-.30,0],[.30,0],[.30,.20],[-.08,.20],[-.08,1],[-.30,1]]],Y:[[[-.11,0],[.11,0],[.11,.42],[.40,1],[.15,1],[0,.64],[-.15,1],[-.40,1],[-.11,.42]]],
  W:[[[-.30,0],[-.09,0],[0,.46],[.09,0],[.30,0],[.48,1],[.26,1],[.185,.42],[.09,.86],[-.09,.86],[-.185,.42],[-.26,1],[-.48,1]]],N:[[[-.36,0],[-.15,0],[-.15,.60],[.13,0],[.36,0],[.36,1],[.15,1],[.15,.42],[-.13,1],[-.36,1]]],A:[[[-.42,0],[-.19,0],[-.14,.18],[.14,.18],[.19,0],[.42,0],[.13,1],[-.13,1]],[[-.085,.36],[0,.70],[.085,.36]]],
  O:[[[-.20,0],[.20,0],[.40,.20],[.40,.80],[.20,1],[-.20,1],[-.40,.80],[-.40,.20]],[[-.11,.20],[-.19,.28],[-.19,.72],[-.11,.80],[.11,.80],[.19,.72],[.19,.28],[.11,.20]]],D:[[[-.36,0],[.14,0],[.37,.20],[.37,.80],[.14,1],[-.36,1]],[[-.14,.19],[-.14,.81],[.06,.81],[.155,.72],[.155,.28],[.06,.19]]] };
const shape=k=>{ const [a,b]=OUT[k].map(l=>l.map(p=>new THREE.Vector2(...p))), s=new THREE.Shape(a); if (b) s.holes.push(new THREE.Path(b)); return s; };
const solid=k=>new THREE.ExtrudeGeometry(shape(k),{ depth:.055,bevelEnabled:false }).translate(0,0,-.0275), thin=k=>new THREE.ShapeGeometry(shape(k));
const frame=()=>bake((g,{ rod })=>{ for (const x of [-.24,.24]) { rod(g,'#5a4a44',[x,-.42,-.06],[x,.92,-.06],.012); rod(g,'#4c3e3c',[x,-.55,-.52],[x,.66,-.07],.011); rod(g,'#4c3e3c',[x,-.34,-.34],[x,.30,-.07],.008); } for (const y of [.14,.5,.84]) rod(g,'#5a4a44',[-.32,y,-.05],[.32,y,-.05],.010); });
const lamp=()=>bake((g,{ box,rod,ball })=>{ rod(g,'#3a3440',[0,-.3,0],[0,.12,0],.03); const b=box(g,'#2e2a36',0,.20,-.02,.34,.24,.18,.03); b.rotation.x=-.7; ball(g,'#fff0c4',0,.235,-.115,.13,.09,.05); });
// Platen staal: aangelicht van onderen, met naden en een beetje weer.
function sheet(u) {
  const m=new THREE.MeshStandardMaterial({ color:'#f6f1ea',roughness:.75,side:THREE.DoubleSide });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vL; varying float vI;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=vec3(position.xy,normal.z); vI=float(gl_InstanceID);');
    s.fragmentShader=`varying vec3 vL; varying float vI; uniform sampler2D grain; uniform float lit; ${HEX}\n`+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      { float w=fwidth(vL.x)*14., a=abs(fract(vL.x*14.)-.5), seam=smoothstep(.5-.09-w,.5,a)*smoothstep(.9,.25,w); vec4 g=texture2D(grain,vL.xy*.5+vI*.17); float face=smoothstep(.3,.9,abs(vL.z)), up=exp(-vL.y*1.15); float rust=smoothstep(.56,.74,g.r*.6+.4*texture2D(grain,vec2(vL.x*2.3,vL.y*.16)+vI*.31).g); vec3 c=mix(vec3(1.),hex(196.,150.,118.),rust*.5)*(1.-.22*seam); diffuseColor.rgb*=c; totalEmissiveRadiance+=c*mix(hex(255.,196.,128.),hex(255.,232.,204.),clamp(vL.y,0.,1.))*(.30+1.05*up)*mix(.34,1.,face)*lit; }`); };
  return m;
}

let made;
export function hillSign(root,kit,item) {
  const { group }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o); scene.fog=null;
  made??={ land:land(),solid:[...KINDS].map(solid),thin:[...KINDS].map(thin),frame:frame(),lamp:lamp(),bush:clump(),grass:tuft(7,1,.35,.035),palm:palm() };
  const u={ grain:{ value:grit() },city:{ value:streets() },time:{ value:0 },lit:{ value:.9 } }, hill=group(root), o=new THREE.Object3D(), tint=new THREE.Color();
  const hemi=new THREE.HemisphereLight('#8a86d8','#3a2438',1.15), key=new THREE.DirectionalLight('#b0b4ff',.75), dusk=new THREE.DirectionalLight('#ff9460',2.1); key.position.set(.5,.8,.7); dusk.position.set(-.75,.34,-.55); scene.add(hemi,key,dusk); dome(hill,SKY,u);

  const N0=9000, P=new Float32Array(N0*3), C=new Float32Array(N0*3), K=new Float32Array(N0); for (let i=0; i<N0; i++) { const d=230*Math.exp(rnd(i*3+1)**.8*3.9), a=(rnd(i*5+2)-.5)*2.5-.25, grid=d<700?26:d<2400?84:260, k=rnd(i*7)<.72; let x=Math.sin(a)*d, z=-Math.cos(a)*d, c=Math.cos(.35), q=Math.sin(.35), v=x*c+z*q, w=-x*q+z*c; if (k) { if (i%2) v=Math.round(v/grid)*grid; else w=Math.round(w/grid)*grid; } x=v*c-w*q; z=v*q+w*c; P.set([x,-DEEP+1+5*rnd(i*11)**3,z],i*3); tint.set(k?['#ffb25e','#ffa04a','#ffc888'][i%3]:['#fff0cc','#ffe0a4','#cfe0ff','#ff6e58','#8ff0d4','#fff6e6'][Math.floor(rnd(i*13)*6)]); C.set(tint.toArray(),i*3); K[i]=(k?.55:.45)+1.1*rnd(i*17)**5; }
  const pg=new THREE.BufferGeometry(); for (const [k,a,n] of [['position',P,3],['color',C,3],['power',K,1]]) pg.setAttribute(k,new THREE.BufferAttribute(a,n)); const lights=new THREE.Points(pg,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ ...u,uPx:{ value:900 } },vertexColors:true,vertexShader:`attribute float power; uniform float uPx, time; varying vec3 k; void main(){ vec4 e=modelViewMatrix*vec4(position,1.); float d=-e.z; gl_PointSize=clamp(uPx*(.0026+.0030*power)+uPx*1.2/d,2.,14.); k=color*power*(.85+.15*sin(time*2.+position.x))*mix(1.,.45,smoothstep(1500.,9000.,d)); gl_Position=projectionMatrix*e; }`,fragmentShader:`varying vec3 k; void main(){ float r=max(0.,1.-2.*length(gl_PointCoord-.5)); gl_FragColor=vec4(k*(r*r*.7+pow(r,5.)*1.1),1.);
      #include <colorspace_fragment>
    }` })); lights.frustumCulled=false; lights.renderOrder=-1; hill.add(lights);
  // Het centrum: een kluitje torens met ramen die aan zijn.
  const tower=new THREE.BoxGeometry(1,1,1).translate(0,.5,0), block=new THREE.ShaderMaterial({ uniforms:u,vertexShader:`varying vec3 vP, vN, vW; varying float vI; void main(){ vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vP=position*s; vN=normal; vI=float(gl_InstanceID); vec4 w=instanceMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,fragmentShader:`varying vec3 vP, vN, vW; varying float vI; uniform float time; ${HEX} ${HAZE}
    void main(){ vec3 d=normalize(vW-cameraPosition); vec2 p=vec2(abs(vN.x)>.5?vP.z:vP.x,vP.y)/vec2(4.6,5.4); vec2 id=floor(p), f=fract(p); float h=fract(sin(dot(id,vec2(12.98,78.23))+vI*3.7+vN.x*5.)*43758.5), w=step(.2,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.75)*step(.60,h)*step(abs(vN.y),.5); vec3 c=mix(hex(17.,15.,42.),hex(66.,38.,78.),step(.5,-vN.x))*(.75+.5*fract(vI*.618))+hex(255.,140.,80.)*.09*exp(-vP.y/26.); c=mix(c,mix(hex(255.,190.,110.),hex(255.,236.,200.),fract(h*17.))*(.55+.6*fract(h*31.)),w*.9); c=mix(c,low(d)*.55,.14); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` }), centre=new THREE.InstancedMesh(tower,block,74); centre.frustumCulled=false; hill.add(centre); for (let i=0; i<74; i++) { const q=Math.sqrt(rnd(i*3+5)), a=rnd(i*7+1)*tau, x=q*Math.cos(a), z=q*Math.sin(a), h=12+205*(1-q)**1.5*(.3+.7*rnd(i*11))+16*rnd(i*13), w=17+13*rnd(i*17); o.position.set(-620+x*330,-DEEP,-1400+z*300); o.rotation.set(0,.35,0); o.scale.set(w,h,w*(.8+.5*rnd(i*19))); o.updateMatrix(); centre.setMatrixAt(i,o.matrix); }
  // Droge struiken, zand en een pad: van dichtbij korrelig, van ver een fluwelen berg.
  const earth=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:1 }); earth.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;'); s.fragmentShader=`varying vec3 vW; uniform sampler2D grain; ${HEX} ${HAZE}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { vec2 p=vW.xz; vec4 a=texture2D(grain,p/190.), b=texture2D(grain,p/37.+.3), c=texture2D(grain,p/7.1+.6), d=texture2D(grain,p/1.3); vec3 sand=mix(hex(138.,110.,98.),hex(184.,152.,124.),b.r*.5+d.r*.5); vec3 scrub=mix(hex(54.,62.,46.),hex(104.,100.,62.),c.g*.6+d.g*.4)*(.6+.8*d.r); float k=smoothstep(.40,.56,a.r*.30+b.g*.35+c.r*.35); vec3 q=mix(sand,scrub,k); q*=.70+.6*b.a*(.6+.8*c.r); float way=abs(vW.z-4.6-1.5*sin(p.x*.05)); q=mix(q,sand*1.15,smoothstep(1.,.5,way+(c.g-.5)*.5)*.8); diffuseColor.rgb*=q; }`).replace('#include <opaque_fragment>',`{ vec3 v=vW-cameraPosition; float f=1.-exp(-max(0.,length(v)-20.)/2600.); outgoingLight=mix(outgoingLight,low(normalize(v))*.55,f*.9); }
      #include <opaque_fragment>`); };
  const ground=new THREE.Mesh(made.land,earth); ground.frustumCulled=false; hill.add(ground);
  const leaves=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:1,side:THREE.DoubleSide }); leaves.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vO, vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position*2.2+float(gl_InstanceID%13)*.37; vW=(modelViewMatrix*instanceMatrix*vec4(position,1.)).xyz;'); s.fragmentShader='varying vec3 vO, vW; uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { float m=clamp((texture2D(grain,vO.xy*.7+vO.zz*.3).a*.5+texture2D(grain,vO.zy*1.2+vO.xx*.3).r*.5-.5)*3.4+.5,0.,1.), e=abs(dot(normalize(cross(dFdx(vW),dFdy(vW))),normalize(vW))); if (e<(m-.22)*1.2) discard; diffuseColor.rgb*=.35+1.5*m; }`).replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal), nonPerturbedNormal=normal;'); };
  const plain=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:1,side:THREE.DoubleSide }), sow=(geo,mat,n,put,tints)=>{ const m=new THREE.InstancedMesh(geo,mat,n); m.frustumCulled=false; hill.add(m); for (let i=0; i<n; i++) { o.rotation.set(0,rnd(i)*6,0); put(i); o.updateMatrix(); m.setMatrixAt(i,o.matrix); m.setColorAt(i,tint.set(tints[i%tints.length]).multiplyScalar(1.35)); } return m; };
  sow(made.bush,leaves,1000,i=>{ const r=3.4*Math.exp(rnd(i*3)*4.5), a=rnd(i*5+1)*tau, x=Math.sin(a)*r*1.6, z=Math.abs(Math.cos(a))*r*.8-1.4+(i%9?0:-1.5), s=(.30+.60*rnd(i*7)**2)*(1+r/130); o.position.set(x,height(x,z)+s*.16,z); o.scale.set(s*1.35,s*.85,s*1.35); },['#d8d0a0','#a8b88a','#f0d8a0','#8aa078']);
  sow(made.grass,plain,900,i=>{ const r=1.2*Math.exp(rnd(i*3+2)*3.4), a=rnd(i*5+4)*tau, x=Math.sin(a)*r*1.5, z=Math.abs(Math.cos(a))*r-1.2, s=.16+.22*rnd(i*7); o.position.set(x,height(x,z)-.02,z); o.scale.set(s*1.5,s,s*1.5); },['#ffdc9a','#f0c080','#d8c890']);
  const PALMS=[[-6.4,-3,5.2],[-8.2,-2.2,4.2],[-10.4,-3.6,5.9],[13,-3,5],[25,-3.4,5.6],[27,-2.4,4.6],[-28,-3,5.4],[-42,-2.6,5.8],[-44.5,-3.2,4.8],[60,-3,5.6],[78,-3,5.2],[-88,-3,5.8],[-121,-3,5.3],[140,-3,5.6]]; sow(made.palm,plain,PALMS.length,i=>{ const [x,z,s]=PALMS[i]; o.position.set(x,height(x,z)-.1,z); o.scale.set(s*.72,s,s*.72); },['#9a8a90','#8c7c8c']);
  // Een zendmast op de buurtop, met een rood lampje.
  const mast=new THREE.Mesh(bake((g,{ rod })=>{ for (const a of [0,1,2]) { const x=Math.sin(a*tau/3), z=Math.cos(a*tau/3), x1=Math.sin((a+1)*tau/3), z1=Math.cos((a+1)*tau/3); rod(g,'#6a4650',[x*.9,-3,z*.9],[x*.16,15,z*.16],.06); for (let k=0; k<9; k++) { const q=1-k/10.5, r=1-(k+1)/10.5; rod(g,'#6a4650',[x*.85*q,k*1.6,z*.85*q],[x1*.85*r,(k+1)*1.6,z1*.85*r],.03); } } rod(g,'#6a4650',[0,14,0],[0,20,0],.05); }),new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.8 })); mast.position.set(46,height(46,-4),-4); hill.add(mast);
  const beacon=new THREE.Sprite(new THREE.SpriteMaterial({ map:kit.glow??=blotTexture(),color:'#ff3a2c',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false })); beacon.position.copy(mast.position).add(V(0,20,0)); beacon.scale.setScalar(2.6); hill.add(beacon);

  const steel=sheet(u), many=(geo,mat,n,parent=hill)=>{ const m=new THREE.InstancedMesh(geo,mat,n); m.frustumCulled=false; m.count=0; parent.add(m); return m; };
  const near=made.solid.map(g=>many(g,steel,SOLID)), far=made.thin.map(g=>many(g,steel,2600)), frames=many(made.frame,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.9 }),240), lamps=many(made.lamp,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.6,emissive:'#6a4a20',emissiveIntensity:.5 }),120);
  const pool=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#ffb468',transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false }),SOLID); pool.frustumCulled=false; pool.renderOrder=2; hill.add(pool);

  /* ---------- plaatsen ---------- */
  const rowsOf=n=>Math.max(1,Math.round((n/20)**.62)), spot=V(), tilt=new THREE.Euler();
  const seat=(i,n,R)=>{ const r=Math.floor(i*R/n), from=Math.ceil(r*n/R), to=Math.ceil((r+1)*n/R), x=(i-from-(to-from-1)/2)*PITCH, z=1.2+r*DOWN+1.3*Math.sin(x*.045+r*.9); return spot.set(x,height(x,z)+.42,z); };
  const write=(n,word)=>{ const flat=n>SOLID, set=flat?far:near, R=rowsOf(n), c=Array(8).fill(0); for (const m of near) m.visible=!flat; for (const m of far) m.visible=flat;
    for (let i=0; i<n; i++) { seat(i,n,R); const k=KINDS.indexOf(word?word[i]:letterAt(i)); o.position.copy(spot); o.rotation.set(-.03,.10*(rnd(i*5)-.5),.05*(rnd(i*9)-.5)); const s=HIGH*(1+.05*(rnd(i*3)-.5)); o.scale.set(s*1.08,s,s); o.updateMatrix(); const m=set[k]; if (c[k]<m.instanceMatrix.count) m.setMatrixAt(c[k]++,o.matrix); if (i<240) { const [dx,w]=KINDS[k]==='L'?[-.12,.55]:KINDS[k]==='Y'?[0,.4]:[0,1]; o.position.x+=dx*s; o.scale.x*=w; o.updateMatrix(); frames.setMatrixAt(i,o.matrix); }
      if (i<SOLID&&!flat) { const z=spot.z+1.5, x=spot.x, e=.5; o.position.set(x,height(x,z)+.16,z); const dy=(height(x,z+e)-height(x,z-e))/(2*e), dx=(height(x+e,z)-height(x-e,z))/(2*e); o.up.set(0,0,-1); o.lookAt(x-dx,o.position.y+1,z-dy); o.scale.set(4.6,4.4,1); o.updateMatrix(); pool.setMatrixAt(i,o.matrix); o.up.set(0,1,0); if (i<120) { o.position.set(x+.9*(rnd(i)-.5),height(x,z+.9)+.12,z+.9); o.rotation.set(0,0,0); o.scale.setScalar(1); o.updateMatrix(); lamps.setMatrixAt(i,o.matrix); } } }
    set.forEach((m,k)=>{ m.count=c[k]; m.instanceMatrix.needsUpdate=true; }); frames.count=n<=240?n:0; lamps.count=n<=120?n:0; pool.count=flat?0:n; for (const m of [frames,lamps,pool]) m.instanceMatrix.needsUpdate=true; };

  /* ---------- om de aarde ---------- */
  const space=group(root), stars=dome(root,`uniform sampler2D uGrit; uniform float uTime; ${HEX} ${STARS} vec3 heaven(vec3 d){ return stars(d); }`,{ uGrit:u.grain,uTime:u.time }), TURNS=13, LAPS=1040; let globe=null, belt=null; const around=()=>{ globe=planet(space,{ sun:V(-.62,.34,.70).normalize() }); belt=made.solid.map(g=>many(g,new THREE.MeshStandardMaterial({ color:'#fff6ea',roughness:.7,emissive:'#ffdcb0',emissiveIntensity:.55,side:2 }),260,space)); };
  const B=new THREE.Matrix4(), N=V(), E=V(), U=V(); let wrapped=-1; const wrap=n=>{ if (n===wrapped) return; wrapped=n; const c=Array(8).fill(0); for (let i=0; i<n; i++) { const q=i/LAPS, y=.80-1.60*q, r=Math.sqrt(1-y*y), a=-.9+q*TURNS*tau; N.set(Math.sin(a)*r,y,Math.cos(a)*r); E.set(Math.cos(a),-.02,-Math.sin(a)).normalize(); U.crossVectors(N,E).normalize(); const k=KINDS.indexOf(letterAt(i)), s=.088; B.makeBasis(E.clone().multiplyScalar(s*.84*r),U.clone().multiplyScalar(s),N.clone().multiplyScalar(s)).setPosition(N.clone().multiplyScalar(1.022).addScaledVector(U,-s/2)); if (c[k]<260) belt[k].setMatrixAt(c[k]++,B); } belt.forEach((m,k)=>{ m.count=c[k]; m.instanceMatrix.needsUpdate=true; }); };
  const veil=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:{ k:{ value:0 } },vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'uniform float k; void main(){ gl_FragColor=vec4(.17,.11,.30,k); }' })); veil.frustumCulled=false; veil.renderOrder=20; root.add(veil);

  const view=lens(scene,item,{ near:.3,far:4000,room:.94 }); let want=0, now=0, idle=true, begin=true, word=null, was='', glow, half=0;
  return { width:7,height:6,dir:[.3,.15,1],look:[0,0,0],halo:'#ff9a70',
    set(n,real) { idle=!n; want=n?Math.log10(n):1.1; word=real&&n===13?'HOLLYWOODLAND':null; if (begin) now=want; },
    update(t,dt) {
      glow??=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; u.time.value=t;
      now+=(want-now)*(begin||!dt?1:glide(dt,5)); if (Math.abs(want-now)<.0008) now=want; const l=now, out=l>Math.log10(FULL*1.2), n=idle?0:Math.max(1,Math.round(10**Math.min(l,4.08)));
      veil.material.uniforms.k.value=Math.max(0,1-Math.abs(l-4.08)/.3)*Math.min(1,Math.abs(want-now)*6); veil.visible=veil.material.uniforms.k.value>.01; hill.visible=!out; if (out&&!globe) around(); space.visible=stars.visible=out; const thin=clamp((view.wide-.30)/.8); view.used=0;
      if (out) { hemi.intensity=.5; key.intensity=1.5; dusk.intensity=.9; key.position.set(-.62,.34,.70); dusk.position.set(.8,.2,-.6); space.rotation.set(.24,t*.03,.10); globe.update?.(t); wrap(Math.round(mix(60,LAPS,clamp((l-4.08)/4.92)**1.15))); view.turn=0; view.tilt=.05; for (const a of [0,1,2,3]) view.put(1.17*Math.sin(a*tau/4),1.17*Math.cos(a*tau/4),0); begin=false; return; }
      hemi.intensity=1.15; key.intensity=.75; dusk.intensity=2.1; key.position.set(.5,.8,.7); dusk.position.set(-.75,.34,-.55);
      const k=n+(word||''); if (k!==was) { was=k; write(n,word); }
      beacon.material.opacity=.45+.55*Math.max(0,Math.sin(t*1.9))**2;
      // Camera: net boven de kam uit, zodat de stad achter de letters ligt. In een smal beeld loopt de rij schuin weg.
      const m=Math.max(1,10**l), R=Math.max(1,(m/20)**.62), aim=Math.max(1.6,m/rowsOf(m)/2)*PITCH+1.6, W=half=half&&dt?half+(aim-half)*glide(dt,6):aim, Z=(R-1)*DOWN, low=height(0,Z+2);
      view.turn=mix(.92,.24,thin)*(1-.5*smooth(2,4,l))+.02*Math.sin(t*.13)*(t?1:0); view.tilt=.115+.10*smooth(1.8,3.6,l); const top=crest(0)+HIGH+mix(1.9,.5,smooth(0,1.5,l))+W*mix(.16,.05,smooth(1,3,l));
      for (const s of [-1,1]) { const x=s*W*mix(.80,1,thin); view.put(x*1.03,crest(x)+1.5,2); const e=x*mix(.94,1.05,smooth(1,3,l)); view.put(e,height(e,Z)+.5,Z+1); } view.put(0,top+W*mix(.75,.42,thin)*(1-.6*smooth(2,4,l)),0); view.put(0,low-.4,Z+2); begin=false;
    } };
}
