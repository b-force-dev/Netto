/* Een spiegelglad bergmeer bij zonsondergang: lucht, bergen, dennen, riet, steiger en water. Alles in meters.
   Het water ligt op y=0, de steiger steekt vanaf het strandje naar -z het meer in, de overkant ligt bij z=-100. */
import * as THREE from 'three';
import { join, noise } from '../clay.js';
import { bake } from '../craft.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { HEX, dome, grit, ripples } from './optics.js';
import { mirror, GLASS } from './mirror.js';

const mix=(a,b,k)=>a+(b-a)*k;
export const SUN=V(-.40,.088,-1).normalize(), KEY=V(-.80,.36,-.30).normalize(); // de zon aan de hemel, en het licht dat de hellingen kleurt
export const shared=()=>({ uSun:{ value:SUN },uTime:{ value:0 },uHigh:{ value:0 },uGrit:{ value:grit() },uWave:{ value:ripples() } });
export const SKY=`uniform vec3 uSun; uniform float uTime, uHigh; uniform sampler2D uGrit; ${HEX}
  float toward(vec3 d){ return pow(max(dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5,0.),7.); }
  vec3 haze(vec3 d){ return mix(hex(214.,172.,178.),hex(255.,206.,138.),toward(d)); }
  vec3 stars(vec3 d){ vec3 a=abs(d); vec2 g=(a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z)*46., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), e=fract(b*91.7);
    return vec3(.86,.90,1.)*smoothstep(.09,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.35+b*b*b))*step(.70,b)*(.75+.25*sin(uTime*1.1+b*60.)); }
  vec3 heaven(vec3 d){
    if (uHigh>.5) { float n=texture2D(uGrit,vec2(atan(d.x,-d.z)*.22,d.y*.5)).r; return mix(hex(6.,10.,34.),hex(16.,34.,76.),smoothstep(.35,.75,n+.25*d.y))+stars(d); }
    float h=max(d.y,0.), near=toward(d); vec3 c=haze(d);
    c=mix(c,mix(hex(226.,150.,166.),hex(255.,170.,106.),near),smoothstep(.02,.13,h)); c=mix(c,mix(hex(118.,142.,184.),hex(214.,160.,160.),near),smoothstep(.10,.27,h));
    c=mix(c,mix(hex(52.,118.,160.),hex(104.,140.,170.),near),smoothstep(.20,.42,h)); c=mix(c,hex(16.,74.,116.),smoothstep(.44,.95,h));
    vec2 q=vec2(atan(d.x,-d.z)*.50,h*2.3); float n=texture2D(uGrit,q+vec2(uTime*.0005,0.)).r*.62+texture2D(uGrit,q*vec2(2.3,3.1)+.3).g*.38, s=smoothstep(.49,.70,n)*smoothstep(.06,.18,h)*smoothstep(.62,.30,h);
    c=mix(c,mix(hex(206.,150.,172.),hex(255.,196.,150.),near*.8+.3*smoothstep(.30,.14,h)),s*.80);
    float o=acos(clamp(dot(d,uSun),-1.,1.)); c+=hex(255.,186.,104.)*(.46*exp(-o*9.)+.14*exp(-o*2.6)); return mix(c,vec3(1.,.95,.78)*1.15,smoothstep(.036,.031,o));
  }
  vec3 mist(vec3 d){ float s=toward(d); return mix(hex(128.,146.,190.),hex(246.,184.,134.),s*s*s*.80); }
  vec3 misty(vec3 c,vec3 v,float k){ float t=length(v); return mix(c,mist(v/t),1.-exp(-max(0.,t-18.)*k)); }\n`;

/* ---------- land ---------- : piramidevormige toppen met graten, uitlopers, een weitje langs de oever. */
const PEAKS=[[40,-232,98,122,.3],[-20,-292,64,112,1.1],[112,-222,70,104,2.0],[-168,-236,82,118,.7],[176,-170,66,96,.2],[-206,-120,60,100,1.6],[86,-300,78,120,.5]];
const outside=(x,z)=>(Math.hypot(x/72,(z+46)/54)-1)*56+7*(noise(x*.055+4,1,z*.055+9)-.5)+2.2*(noise(x*.23,6,z*.23)-.5);
const ridge=(x,z,s)=>1-Math.abs(noise(x,s,z)*2-1);
export function land(x,z) {
  const s=outside(x,z); if (s<0) return Math.max(-3,s*.10);
  let h=.075*s+.55*(1-Math.exp(-s/3.5)); const back=smooth(26,-18,z);
  h+=back*(smooth(4,44,s)*(3+15*noise(x*.022+2,3,z*.022)+5*noise(x*.07,5,z*.07)));
  let top=0; const wx=x+13*(noise(x*.03,7,z*.03)-.5), wz=z+13*(noise(x*.03+40,7,z*.03)-.5);
  for (const [a,b,H,R,turn] of PEAKS) { // afstand gemeten met een vierkant dat aan de hoeken doorloopt: dat geeft graten
    const X=wx-a, Z=wz-b, u=Math.cos(turn)*X-Math.sin(turn)*Z, v=Math.sin(turn)*X+Math.cos(turn)*Z, d=(.62*(Math.abs(u)+Math.abs(v))+.38*Math.hypot(u,v))/R; if (d<1) top=Math.max(top,H*(1-d)**1.22);
  }
  if (top>0) { const rough=ridge(x*.034,z*.034,2)*.55+ridge(x*.081,z*.081,4)*.28+ridge(x*.19,z*.19,8)*.17; top*=.74+.36*rough; h=Math.max(h,top*smooth(4,60,s))+.25*Math.min(h,top); }
  return h;
}
function polar(a0,a1,A,r0,r1,B,pow) {
  const pos=[], keep=[], idx=[]; for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const a=mix(a0,a1,i/A), r=mix(r0,r1,(j/B)**pow), x=Math.sin(a)*r, z=-Math.cos(a)*r, y=land(x,z); pos.push(x,y,z); keep.push(y>-.5); }
  for (let j=0; j<B; j++) for (let i=0; i<A; i++) { const p=j*(A+1)+i, q=p+A+1; if (keep[p]||keep[p+1]||keep[q]||keep[q+1]) idx.push(p,p+1,q,p+1,q+1,q); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function terrain(parent,u) {
  const far=polar(-1.75,1.75,330,46,420,104,1.35), near=polar(1.75,tau-1.75,150,2,92,60,1.5), front=polar(-1.75,1.75,40,2,12,4,1);
  const m=new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 w, n; void main(){ w=position; n=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec3 w, n; ${SKY} void main(){
      vec3 v=w-cameraPosition, N=normalize(n); float t=length(v), slope=N.y, a=texture2D(uGrit,w.xz*.021).r, b=texture2D(uGrit,w.xz*.11).g, c1=texture2D(uGrit,vec2(w.x*.05+w.z*.05,w.y*.06)).r, fine=texture2D(uGrit,w.xz*.62).r, close=smoothstep(60.,8.,t); fine=mix(.5,fine,close);
      N=normalize(N+vec3(texture2D(uGrit,w.xz*.043+w.y*.02).r-.5,0.,texture2D(uGrit,w.xz*.043+.5-w.y*.02).g-.5)*smoothstep(8.,30.,w.y)*1.15);
      vec3 rock=mix(hex(74.,74.,98.),hex(150.,134.,138.),c1*.75+b*.4-.1), snow=hex(232.,230.,244.), grass=mix(hex(66.,88.,50.),hex(142.,146.,72.),b*.55+fine*.45)*(.72+.5*texture2D(uGrit,w.xz*1.7).a*close+.14), pines=mix(hex(10.,42.,48.),hex(32.,78.,68.),b)*(.75+.5*texture2D(uGrit,vec2(w.x*.35,w.y*.5+w.z*.3)).g), sand=mix(hex(104.,96.,88.),hex(150.,136.,116.),fine);
      vec3 c=mix(grass,pines,smoothstep(1.6,5.,w.y+3.*(a-.5))*smoothstep(4.,-14.,w.z)); c=mix(c,rock,smoothstep(15.,27.,w.y+20.*(a-.5)-16.*(slope-.75))); c=mix(c,snow,smoothstep(30.,46.,w.y+34.*(c1-.5)+30.*(slope-.80)));
      c=mix(sand,c,smoothstep(.10,.46,w.y+.4*(b-.5)+.2*(fine-.5))); c*=mix(.55,1.,smoothstep(-.02,.10,w.y));
      float key=max(dot(N,vec3(${KEY.toArray().map(q=>q.toFixed(3))})),0.), up=N.y*.5+.5, face=max(dot(N,normalize(vec3(.3,.45,1.))),0.);
      c*=hex(255.,168.,112.)*key*3.2+mix(hex(70.,72.,112.),hex(158.,164.,206.),up)*.86+hex(214.,176.,196.)*face*.42;
      c=misty(c,v,.0011*mix(.45,1.,smoothstep(8.,34.,w.y))); vec3 d=v/t; c=mix(c,mist(d),.46*smoothstep(7.,0.,w.y)*smoothstep(60.,120.,t)*smoothstep(.36,.62,texture2D(uGrit,vec2(w.x*.007+uTime*.0008,.4)).r));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` });
  const all=new THREE.Group(); for (const g of [far,near,front]) { const o=new THREE.Mesh(g,m); o.frustumCulled=false; all.add(o); } parent.add(all); return all;
}

/* ---------- dennen ---------- */
// Een den in lagen afhangende takken; `n` takken per laag. Hoogte 1.
function pine(layers,n) {
  const pos=[], col=[], idx=[], tri=(a,b,c,ca,cb,cc)=>{ const p=pos.length/3; pos.push(...a,...b,...c); col.push(...ca,...cb,...cc); idx.push(p,p+1,p+2); };
  for (let q=0; q<layers; q++) { const k=q/(layers-1||1), y=mix(.16,.90,k**.92), r=mix(.235,.035,k**.85)*(1+.10*(q%2)), rise=mix(.17,.12,k), drop=mix(.060,.02,k); for (let i=0; i<n; i++) { const a=(i+.5*(q%2)+.3*rnd(q*7+i))/n*tau, w=tau/n*.62, R=r*(.82+.36*rnd(q*13+i*3)), l=.7+.45*rnd(q*5+i), dark=[.30*l,.36*l,.40*l], tip=[l,l,l]; const T=[0,y+rise,0], E=[Math.sin(a)*R,y-drop,Math.cos(a)*R]; for (const s of [-1,1]) { const M=[Math.sin(a+s*w)*R*.60,y+.012,Math.cos(a+s*w)*R*.60]; s<0?tri(T,M,E,dark,tip,tip):tri(T,E,M,dark,tip,tip); } } }
  const b=.013; for (let i=0; i<4; i++) { const a=i/4*tau, c=(i+1)/4*tau, B=[.5,.34,.26]; tri([Math.sin(a)*b,0,Math.cos(a)*b],[Math.sin(c)*b,0,Math.cos(c)*b],[0,.95,0],B,B,B); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Drie geschilderde dennen naast elkaar, tak voor tak, met de zon van links.
function painted() {
  const c=document.createElement('canvas'), S=192, H=512; c.width=S*3; c.height=H; const x=c.getContext('2d'); x.lineCap='round';
  for (let t=0; t<3; t++) { const X=S*(t+.5), wide=[78,62,88][t]; x.strokeStyle='#3a2c2a'; x.lineWidth=5; x.beginPath(); x.moveTo(X,H); x.lineTo(X+2,30); x.stroke();
    for (let q=0; q<620; q++) { const k=q/620, y=H-34-(H-52)*k, r=wide*(1-k)**.82*(.62+.42*rnd(q*3+t))*(.80+.20*Math.sin(k*46+t*2)), s=q%2?1:-1, depth=rnd(q*7+t), a=(rnd(q*5+t)*.9+.1)*r*s, drop=(8+20*(1-k))*(.6+.6*rnd(q*11)), lit=clamp(.30-.34*a/wide+.42*depth-.16*(1-k)); x.strokeStyle=`rgb(${[mix(12,150,lit**1.5),mix(34,142,lit**1.25),mix(40,96,lit)].map(Math.round)})`; x.lineWidth=1.6+2.4*(1-k)*rnd(q*13); x.beginPath(); x.moveTo(X+a*.18,y-drop*.35); x.quadraticCurveTo(X+a*.65,y-drop*.10,X+a,y+drop*.55); x.stroke();
      if (depth>.3) { x.lineWidth=1.2; for (let e=1; e<4; e++) { const px=X+a*(.35+.2*e), py=y+drop*(.05*e); x.beginPath(); x.moveTo(px,py); x.lineTo(px+s*3,py+5+5*rnd(q+e)); x.stroke(); } } } }
  const m=new THREE.CanvasTexture(c); m.colorSpace=THREE.SRGBColorSpace; m.anisotropy=4; return m;
}
export function forest(parent,u) {
  const LIT=`vec3(${KEY.toArray().map(q=>q.toFixed(3))})`, all=new THREE.Group(), far=[], near=[];
  // Verre dennen zijn plaatjes die naar je toe draaien; de grote op de oever vooraan zijn echt gemaakt.
  for (let i=0; far.length<2600&&i<16000; i++) { const a=-1.72+3.44*rnd(i*3+1), r=66+126*rnd(i*7+2)**1.4, x=Math.sin(a)*r, z=-Math.cos(a)*r, s=outside(x,z); if (s<1.6) continue; const y=land(x,z); if (y>27+9*rnd(i)||noise(x*.05+3,2,z*.05)<.36-.12*smooth(24,3,s)+.013*Math.max(0,y-12)) continue; far.push([x,y-.25,z,mix(4.2,9.2,rnd(i*5)**1.3)*mix(1,.60,smooth(12,30,y)),Math.floor(3*rnd(i*13)),.80+.4*rnd(i*11)]); }
  far.sort((a,b)=>b[2]-a[2]); const card=new THREE.PlaneGeometry(.40,1).translate(0,.5,0), b=new THREE.InstancedBufferGeometry(); b.index=card.index; for (const k of ['position','uv']) b.setAttribute(k,card.attributes[k]); b.setAttribute('at',new THREE.InstancedBufferAttribute(new Float32Array(far.flatMap(q=>q.slice(0,4))),4)); b.setAttribute('kind',new THREE.InstancedBufferAttribute(new Float32Array(far.flatMap(q=>q.slice(4))),2)); b.instanceCount=far.length;
  const cards=new THREE.Mesh(b,new THREE.ShaderMaterial({ side:2,alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,uniforms:{ ...u,map:{ value:painted() } },
    vertexShader:'attribute vec4 at; attribute vec2 kind; varying vec2 q; varying vec3 w; varying float lit; void main(){ q=vec2((uv.x+kind.x)/3.,uv.y); lit=kind.y; vec2 f=normalize(cameraPosition.xz-at.xz); w=at.xyz+vec3(f.y*position.x,position.y,-f.x*position.x)*at.w; gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.); }',
    fragmentShader:`varying vec2 q; varying vec3 w; varying float lit; uniform sampler2D map; ${SKY} void main(){ vec4 c=texture2D(map,q,-.6); float a=smoothstep(.10,.55,c.a); if (a<.05) discard; vec3 v=w-cameraPosition; float t=length(v); vec3 d=v/t, k=c.rgb*lit*vec3(.60,.76,.84)*(.45+.55*smoothstep(0.,.5,q.y)); k+=hex(255.,176.,96.)*.10*pow(max(dot(d,uSun),0.),5.); k=misty(k,v,.00045); k=mix(k,mist(d),.28*smoothstep(5.,0.,w.y)*smoothstep(60.,120.,t)); gl_FragColor=vec4(k,a);
      #include <colorspace_fragment>
    }` })); cards.frustumCulled=false; all.add(cards);
  const m=new THREE.ShaderMaterial({ side:2,uniforms:u,vertexShader:`attribute vec4 at; attribute float lit; attribute vec3 color; varying vec3 w, c, n; varying float l; void main(){ float k=sin(at.x*7.3), s=cos(at.x*7.3); vec3 p=position*at.w; p.xz*=1.15; p.xz=mat2(s,-k,k,s)*p.xz; n=normal; n.xz=mat2(s,-k,k,s)*n.xz; w=p+at.xyz; c=color; l=lit; gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.); }`,
    fragmentShader:`varying vec3 w, c, n; varying float l; ${SKY} void main(){ vec3 v=w-cameraPosition, N=normalize(n); N.y=abs(N.y); vec3 k=mix(hex(16.,46.,48.),hex(50.,84.,58.),l)*c; float key=max(dot(N,${LIT}),0.); k*=hex(255.,176.,110.)*key*1.9+mix(hex(80.,96.,136.),hex(150.,166.,196.),N.y)*.95; k=misty(k,v,.0020); gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
    }` });
  for (let i=0; near.length<16&&i<900; i++) { const s=i%2?1:-1, x=s*mix(13,44,rnd(i*3+2)), z=mix(1,17,rnd(i*7+5)), d=outside(x,z); if (d<2.2||d>13||near.some(q=>Math.hypot(q[0]-x,q[2]-z)<4.2)) continue; near.push([x,land(x,z)-.25,z,mix(7.5,12.5,rnd(i*5)),.25+.5*rnd(i*11)]); }
  const g=pine(17,11), e=new THREE.InstancedBufferGeometry(); e.index=g.index; for (const k of ['position','normal','color']) e.setAttribute(k,g.attributes[k]); e.setAttribute('at',new THREE.InstancedBufferAttribute(new Float32Array(near.flatMap(q=>q.slice(0,4))),4)); e.setAttribute('lit',new THREE.InstancedBufferAttribute(new Float32Array(near.map(q=>q[4])),1)); e.instanceCount=near.length; const o=new THREE.Mesh(e,m); o.frustumCulled=false; all.add(o);
  parent.add(all); return all;
}
/* ---------- riet ---------- : lange bladeren die overhangen, met lisdodden ertussen. */
function reed(blades,tails,N=6) {
  const pos=[], col=[], idx=[], c=new THREE.Color();
  for (let i=0; i<blades; i++) { const a=i*2.4, r=.20*Math.sqrt(i/blades), x=Math.sin(a)*r, z=Math.cos(a)*r, h=1.0+.75*rnd(i*3), lean=.10+.42*rnd(i*5)**2, b=a+rnd(i)*1.4, w=(.013+.007*rnd(i*7))*(N<5?1.5:1), p=pos.length/3; c.set(['#5f7a34','#7f9440','#a5a350','#4c6a34'][i%4]);
    for (let k=0; k<=N; k++) { const q=k/N, o=lean*q**2.1*h, y=h*q-.32*lean*q**4*h, W=w*(1-q**2.4)+.0012; for (const s of [-1,1]) { pos.push(x+Math.sin(b)*o+Math.cos(b)*W*s,y-.12,z+Math.cos(b)*o-Math.sin(b)*W*s); const l=.42+.72*q; col.push(c.r*l,c.g*l,c.b*l); } if (k<N) { const e=p+k*2; idx.push(e,e+1,e+2,e+1,e+3,e+2); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals();
  const n=g.attributes.normal; for (let i=0; i<n.count; i++) { const x=n.getX(i), z=n.getZ(i), y=.55, l=Math.hypot(x,y,z); n.setXYZ(i,x/l,y/l,z/l); }
  const list=[[g]]; for (let i=0; i<tails; i++) { const a=i*2.1+.6, r=.10, x=Math.sin(a)*r, z=Math.cos(a)*r, h=1.45+.30*rnd(i*9), X=x+.10*Math.sin(a), Z=z+.10*Math.cos(a), at=k=>[mix(x,X,k),h*k,mix(z,Z,k)], rod=(k0,k1,ra,rb,color,seg)=>{ const A=V(...at(k0)), B=V(...at(k1)), d=B.clone().sub(A), q=new THREE.CylinderGeometry(rb,ra,d.length(),seg,1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize())).translate(...A.add(B).multiplyScalar(.5).toArray()); list.push([q,color]); }; rod(-.08,.98,.007,.005,'#8a9048',5); rod(.80,.93,.024,.024,'#6a3d22',9); rod(.93,.945,.024,.006,'#5a3019',9); rod(.785,.80,.008,.024,'#5a3019',9); }
  return join(list);
}
export function reeds(parent,u,spots,cast=0) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,side:2,roughness:.75 }); m.onBeforeCompile=s=>{ s.uniforms.uTime=u.uTime; s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n { float q=max(position.y,0.); transformed.xz+=q*q*.022*vec2(sin(uTime*.9+instanceMatrix[3].x*1.7),cos(uTime*.7+instanceMatrix[3].z*2.1)); }'); s.fragmentShader=s.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vec3(.30,.22,.10);'); };
  const all=new THREE.Group(), o=new THREE.Object3D(); (cast?[reed(26,3),reed(20,1)]:[reed(13,1,3),reed(11,0,3)]).forEach((g,k)=>{ const own=spots.filter((_,i)=>i%2===k), b=new THREE.InstancedMesh(g,m,own.length); own.forEach(([x,z,s],i)=>{ o.position.set(x,Math.max(-.12,land(x,z)-.05),z); o.rotation.set(0,rnd(i*3+k)*tau,0); o.scale.set(s,s*(.9+.25*rnd(i*7)),s); o.updateMatrix(); b.setMatrixAt(i,o.matrix); }); b.frustumCulled=false; b.castShadow=cast>0; all.add(b); }); parent.add(all); return all;
}
// Riet langs de hele oever vooraan, met een opening bij de steiger.
export function rim() {
  const L=[]; for (let i=0; L.length<230&&i<4000; i++) { const x=(rnd(i*3+5)*2-1)*46, z=mix(-14,12,rnd(i*7+1)), s=outside(x,z); if (s<-2.6||s>.9||x>-3.0&&x<6.0||noise(x*.22+8,3,z*.22)<.40) continue; L.push([x,z,1.0+.5*rnd(i*5)]); } return L;
}

/* ---------- steiger ---------- : bovenkant op y=.5, van het strandje tot z=-2.2. */
export const DECK={ x0:.95,x1:2.35,y:.50,end:-2.2 }, POST=[2.47,1.0,-1.95];
const wood=()=>{ const c=document.createElement('canvas'); c.width=512; c.height=256; const x=c.getContext('2d'); x.fillStyle='#a08a78'; x.fillRect(0,0,512,256); for (let i=0; i<520; i++) { const y=256*rnd(i*3), a=rnd(i*5)*512, l=80+360*rnd(i*7), k=rnd(i*11); x.strokeStyle=k>.55?'#c8b49c':k>.25?'#7d6857':'#5b493e'; x.globalAlpha=.14+.26*rnd(i*13); x.lineWidth=.6+1.5*rnd(i*17)**2; for (const s of [0,-512]) { x.beginPath(); x.moveTo(a+s,y); x.bezierCurveTo(a+s+l*.3,y+3*Math.sin(i),a+s+l*.7,y-3*Math.sin(i*2),a+s+l,y+1.5*Math.cos(i)); x.stroke(); } }
  for (let i=0; i<5; i++) { const a=60+90*i+30*rnd(i), y=30+200*rnd(i*9+2); for (let k=7; k>0; k--) { x.globalAlpha=.30; x.strokeStyle=k%2?'#4a382e':'#8b7462'; x.lineWidth=1.3; x.beginPath(); x.ellipse(a,y,k*2.8,k*1.25,.05,0,tau); x.stroke(); } x.globalAlpha=.8; x.fillStyle='#46342b'; x.beginPath(); x.ellipse(a,y,3.6,2,0,0,tau); x.fill(); } const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t; };
export function jetty(parent) {
  const pos=[], uv=[], nor=[], col=[], idx=[], W=.172, face=(P,N,T,shade)=>{ const p=pos.length/3; P.forEach((q,i)=>{ pos.push(...q); nor.push(...N); uv.push(...T[i]); col.push(...shade); }); idx.push(p,p+1,p+2,p,p+2,p+3); };
  for (let z=DECK.end,i=0; z<13.5; z+=W+.014,i++) { // elke plank ligt net iets anders
    const a=DECK.x0-.03+.05*(rnd(i*3)-.5), b=DECK.x1+.03+.05*(rnd(i*5)-.5), y=DECK.y+.007*(rnd(i*7)-.5), h=.042, t=.010*(rnd(i*11)-.5), v=rnd(i*13), s=.78+.34*rnd(i*17), S=[s,s*(.98+.03*rnd(i)),s*(.95+.05*rnd(i*2))], D=S.map(q=>q*.62), z1=z+W, r=.006, u=(x)=>x*.62+rnd(i*19), V0=v, V1=v+.27;
    face([[a,y+t,z1-r],[b,y-t,z1-r],[b,y-t,z+r],[a,y+t,z+r]],[0,1,0],[[u(a),V0],[u(b),V0],[u(b),V1],[u(a),V1]],S);
    for (const [zz,n,o] of [[z1,1,-1],[z,-1,1]]) { const A=[a,y+t,zz+o*r],B=[b,y-t,zz+o*r],C=[b,y-t-r,zz],E=[a,y+t-r,zz],F=[b,y-t-h,zz],G=[a,y+t-h,zz], T=[[u(a),0],[u(b),0],[u(b),.05],[u(a),.05]]; n>0?(face([E,C,B,A],[0,.7,.7],T,S),face([G,F,C,E],[0,0,1],T,D)):(face([A,B,C,E],[0,.7,-.7],T,S),face([E,C,F,G],[0,0,-1],T,D)); }
    for (const [x,n,q] of [[a,-1,t],[b,1,-t]]) { const P=[[x,y+q-h,z],[x,y+q-h,z1],[x,y+q,z1],[x,y+q,z]]; face(n>0?P.reverse():P,[n,0,0],[[0,0],[.1,0],[.1,.05],[0,.05]],D); }
  }
  const g=new THREE.BufferGeometry(); for (const [n,l,k] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]]) g.setAttribute(n,new THREE.Float32BufferAttribute(l,k)); g.setIndex(idx);
  const all=new THREE.Group(), deck=new THREE.Mesh(g,new THREE.MeshStandardMaterial({ map:wood(),vertexColors:true,roughness:.78 })); all.add(deck);
  const under=new THREE.Mesh(bake((q,{ rod,disc,box,curve,ball })=>{
    for (const x of [DECK.x0+.12,DECK.x1-.12]) { box(q,'#5d4b40',x,DECK.y-.11,5.6,.09,.13,15.4,.01); for (const z of [-1.9,1.2,4.3,7.4,10.5]) disc(q,'#5a483d',x,-.45,z,.066,1.75,.062,14); }
    for (const z of [-1.9,1.2,4.3]) box(q,'#544338',1.65,DECK.y-.20,z,1.5,.10,.07,.01);
    // Meerpaal op de hoek, met een lus touw.
    disc(q,'#9a8470',POST[0],POST[1]-.014,POST[2],.118,.028,.098,28);
  }),new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.85 })); all.add(under);
  // De kop van de paal: jaarringen en een barst.
  const end=document.createElement('canvas'); end.width=end.height=256; { const x=end.getContext('2d'); x.fillStyle='#a58c74'; x.fillRect(0,0,256,256); for (let k=30; k>0; k--) { x.strokeStyle=k%2?'#7a6250':'#b9a088'; x.globalAlpha=.55; x.lineWidth=1.5+1.6*rnd(k); x.beginPath(); x.ellipse(122+3*Math.sin(k),131,k*4.4,k*4.2*(1+.02*Math.sin(k)),k*.05,0,tau); x.stroke(); } x.globalAlpha=.85; x.strokeStyle='#4a392f'; for (const [a,l] of [[.5,104],[2.4,86],[4.1,112],[5.3,60]]) { x.lineWidth=2.6; x.beginPath(); x.moveTo(122,131); x.quadraticCurveTo(122+Math.cos(a)*l*.5+5,131+Math.sin(a)*l*.5-4,122+Math.cos(a)*l,131+Math.sin(a)*l); x.stroke(); } }
  const face0=new THREE.CanvasTexture(end); face0.colorSpace=THREE.SRGBColorSpace; const top=new THREE.Mesh(new THREE.CircleGeometry(.099,36).rotateX(-Math.PI/2).translate(POST[0],POST[1]+.0008,POST[2]),new THREE.MeshStandardMaterial({ map:face0,roughness:.9 })); all.add(top);
  const trunk=new THREE.CylinderGeometry(.118,.128,1.9,36,1,true); { const t=trunk.attributes.uv; for (let i=0; i<t.count; i++) t.setXY(i,t.getY(i)*1.5,t.getX(i)*1.0); } const stem=new THREE.Mesh(trunk.translate(POST[0],.02,POST[2]),new THREE.MeshStandardMaterial({ map:deck.material.map,color:'#c9ad97',roughness:.86 })); stem.castShadow=stem.receiveShadow=true; all.add(stem);
  // Touw: schuine strengen, geschilderd en licht verdikt.
  const twist=document.createElement('canvas'); twist.width=128; twist.height=64; { const x=twist.getContext('2d'); x.fillStyle='#6f5a3e'; x.fillRect(0,0,128,64); for (let i=-3; i<8; i++) for (let k=0; k<7; k++) { x.strokeStyle=['#8f7650','#b59a6c','#d0b685','#e2cb9b','#d3b989','#b39867','#8a704a'][k]; x.lineWidth=3.6; x.beginPath(); x.moveTo(i*32+k*3.6-8,66); x.lineTo(i*32+k*3.6+24,-2); x.stroke(); } }
  const strand=new THREE.CanvasTexture(twist); strand.colorSpace=THREE.SRGBColorSpace; strand.wrapS=strand.wrapT=THREE.RepeatWrapping; strand.anisotropy=8; const rope=new THREE.MeshStandardMaterial({ map:strand,bumpMap:strand,bumpScale:2.2,roughness:.92 });
  const lace=(pts,loop,turns)=>{ const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),loop),pts.length*5,.0195,10,loop), t=g.attributes.uv; for (let i=0; i<t.count; i++) t.setXY(i,t.getX(i)*turns,t.getY(i)*2); const m=new THREE.Mesh(g,rope); m.castShadow=m.receiveShadow=true; all.add(m); };
  for (let i=0; i<4; i++) lace(Array.from({ length:14 },(_,k)=>{ const a=k/14*tau; return [POST[0]+Math.sin(a)*.140,.665+i*.0385+.010*Math.sin(a+i*1.3),POST[2]+Math.cos(a)*.140]; }),true,12);
  lace([[2.44,.69,-1.81],[2.36,.60,-1.80],[2.24,.528,-1.70],[2.05,.522,-1.62],[1.99,.522,-1.40],[2.19,.522,-1.26],[2.30,.522,-1.42],[2.15,.524,-1.56],[2.01,.545,-1.50],[2.05,.548,-1.33],[2.21,.54,-1.35]],false,28);
  for (const o of [deck,under,top]) { o.castShadow=o.receiveShadow=true; } parent.add(all); return all;
}

/* ---------- water en kringen ---------- */
export function water(parent,u) {
  const pos=[], idx=[], N=30, S=72; for (let i=0; i<=N; i++) for (let j=0; j<=S; j++) { const a=j/S*tau, r=.02+230*(i/N)**2.2; pos.push(Math.sin(a)*r,0,Math.cos(a)*r-40); if (i<N&&j<S) { const p=i*(S+1)+j, q=p+S+1; idx.push(p,q,p+1,p+1,q,q+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx);
  const lake=mirror(parent,{ geometry:g,uniforms:u,head:`uniform sampler2D uWave; ${SKY}`,shade:`
      // Bijna glad: heel lichte deining, met hier en daar een strook waar een zuchtje wind staat.
      vec2 p=w.xz; float l=log2(max(1.,far*.14)), f=fract(l), z=exp2(-floor(l)); vec2 A=texture2D(uWave,p*z*vec2(.10,.15)+uTime*vec2(.004,.006)*z).rg, B=texture2D(uWave,p*z*vec2(.05,.075)-uTime*vec2(.003,.002)*z).rg, n=(mix(A,B,f)-.5)*2.;
      float wind=smoothstep(.50,.66,texture2D(uGrit,p*vec2(.006,.021)+uTime*vec2(.0011,0.)).r)*smoothstep(20.,60.,far); n*=.30+.95*wind; float down=clamp(-d.y,0.,1.);
      vec2 o=vec2(n.x*.012,n.y*.030)*(.35+.65*smoothstep(0.,.5,down)+.5*wind); vec3 r=mirrored(g,o); float fres=.055+.945*pow(1.-down,3.4);
      vec3 deep=mix(hex(6.,58.,78.),hex(20.,112.,122.),pow(down,.7)); c=mix(deep,r*vec3(.93,.95,.97),clamp(fres*1.05+.16,0.,1.));
      vec3 e=normalize(vec3(d.x+n.x*.10,abs(d.y)+n.y*.05,d.z)); c+=hex(255.,186.,96.)*pow(max(dot(e,uSun),0.),260.)*.9*(.4+wind); c=mix(c,haze(d),.30*wind*smoothstep(30.,110.,far)+.20*smoothstep(60.,170.,far));` });
  return lake;
}
/* Eén kring per stuiter: het spiegelbeeld golft er echt in, met een lichte rand aan de zonkant. */
export function ringlets(parent,lake,u,most) {
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,-1,-1,0,1,1,0,1,1,0,-1],3)); g.setIndex([0,1,2,0,2,3]); const at=new THREE.InstancedBufferAttribute(new Float32Array(most*4),4), more=new THREE.InstancedBufferAttribute(new Float32Array(most),1); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('at',at); g.setAttribute('num',more); for (let i=0; i<most; i++) more.setX(i,i); g.instanceCount=0;
  const run={ value:0 }, m=new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ ...lake.uniforms,run },
    vertexShader:'attribute vec4 at; attribute float num; uniform mat4 place; uniform float run; varying vec3 w; varying vec4 g; varying vec2 q; varying float fresh, size; void main(){ q=position.xz*1.3; float age=run-num; fresh=age>=0.?exp(-age*.55):0.; size=at.w; vec4 p=modelMatrix*vec4(vec3(at.x,0.,at.z)+vec3(q.x,0.,q.y)*at.w,1.); w=p.xyz; g=place*p; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`varying vec3 w; varying vec4 g; varying vec2 q; varying float fresh, size; uniform float run; ${GLASS} ${SKY} void main(){
      float r=length(q); if (r>1.28) discard; vec3 v=w-cameraPosition; float far=length(v); vec3 d=v/far; vec2 e=q/max(r,1e-4); float px=clamp(fwidth(r)*2.2,0.,.6);
      // Drie golfringen, de buitenste het hoogst. s is de helling, b de kam.
      float s=0., b=0.; for (int i=0; i<3; i++) { float c0=1.-.32*float(i), wide=.085+px*.35, a=(r-c0)/wide, k=exp(-a*a)*(1.-.26*float(i)); s-=a*k; b+=k; }
      float down=clamp(-d.y,0.,1.); vec2 o=vec2(e.x,-e.y)*s*vec2(.018,.040)*(.45+.9*fresh)*smoothstep(150.,20.,far+30.*0.); vec3 c=mirrored(g,o)*vec3(.93,.95,.97); float fres=.055+.945*pow(1.-down,3.4); c=mix(mix(hex(6.,58.,78.),hex(20.,112.,122.),pow(down,.7)),c,clamp(fres*1.05+.16,0.,1.));
      float sun=dot(e,normalize(uSun.xz)); c*=1.-.38*clamp(s*dot(e,normalize(d.xz)),0.,1.); c+=hex(255.,216.,168.)*clamp(-s*sun,0.,1.)*.75; float thin=smoothstep(.05,.42,px); c=mix(c,hex(255.,244.,226.),clamp(b*mix(.10+.30*fresh,.88,thin),0.,.9)); c+=hex(255.,226.,190.)*pow(max(b-.35,0.),3.)*.35*(1.-thin);
      gl_FragColor=vec4(c,smoothstep(1.27,1.10,r)*clamp(.16+b*1.3+abs(s)*1.6,0.,1.));
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; m.renderOrder=2; parent.add(m); lake.hide.push(m);
  return { mesh:m,run,put(i,x,z,r) { at.setXYZW(i,x,0,z,r); },done(n) { g.instanceCount=n; m.visible=n>0; at.needsUpdate=true; } };
}
export { dome };
