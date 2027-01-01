/* Buiten in Toscane bij het eerste zonlicht, in meters: glooiende heuvels met wijngaarden en cipressen, boerderijen, en de werkplaats
   waar het schilderij door het dak komt. De voordeur kijkt naar +z. */
import * as THREE from 'three';
import { bake } from '../craft.js';
import { join, noise } from '../clay.js';
import { V, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { air } from './earthview.js';
import { tau } from './kit.js';
import { house } from './tuscany.js';

export const SUN=V(-.66,.40,.62).normalize(), AIR=air(SUN,{ low:[206,196,206],warm:[255,216,166],mid:[132,178,212],top:[48,100,172] }), RIDGE=-1.2;
const mix=(a,b,k)=>a+(b-a)*k;
// Hoogte van het land. Vlak bij de werkplaats, dan steeds hogere golven; vooraan blijft het laag.
export function heightOf(x,z) { const r=Math.hypot(x,z), f=mix(1,.30,smooth(-.1,.75,z/(r+1))); return f*(smooth(34,300,r)*62*(noise(x/210+3,1,z/170+7)-.34)+smooth(500,2600,r)*330*(noise(x/1500+5,2,z/1100+2)-.36)+smooth(5e3,2.4e4,r)*2100*Math.max(0,noise(x/6500+1,3,z/6000+4)-.30)**1.2); }
export const SOIL=`float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  vec3 soil(vec2 p,float px){ vec4 a=texture2D(grain,p/900.), b=texture2D(grain,p/96.), c=mix(vec4(.5),texture2D(grain,p/6.),smoothstep(1.2,.1,px)); vec2 w=mat2(.86,.51,-.51,.86)*p/vec2(150.,105.)+(a.rg-.5)*1.6, id=floor(w), f=fract(w); float k=hash(id), edge=min(min(f.x,1.-f.x)*150.,min(f.y,1.-f.y)*105.), rows=smoothstep(3.,.7,px)*(sin((k<.5?p.x*.9+p.y*.35:p.x*.3-p.y*.95)*2.1)*.5+.5);
    vec3 g=k<.26?hex(222.,186.,98.):k<.52?mix(hex(158.,138.,84.),hex(96.,122.,52.),rows):k<.74?hex(158.,172.,82.):hex(196.,160.,104.); g*=.84+.32*b.r; g=mix(hex(74.,96.,46.)*(.7+.6*b.g),g,smoothstep(1.5,5.+px,edge+b.g*6.));
    float r=length(p); vec3 yard=mix(hex(196.,166.,122.),hex(150.,150.,84.),smoothstep(.40,.62,b.g*.6+c.r*.4)); g=mix(yard,g,smoothstep(22.,44.,r+(b.r-.5)*22.)); float road=abs(p.x-9.*sin(p.y*.03)-.0009*p.y*p.y*sin(p.y*.006)); g=mix(g,hex(226.,200.,156.)*(.9+.2*c.r),(1.-smoothstep(1.7,2.6+px,road))*step(4.,p.y)*smoothstep(1600.,700.,p.y)); return g*(.9+.2*c.g); }\n`;
export const hills=()=>{ const A=170, B=64, pos=[], idx=[]; for (let j=0; j<=B; j++) { const r=32*1300**(j/B); for (let i=0; i<A; i++) { const a=(i+.5*(j%2))/A*tau, x=Math.sin(a)*r, z=Math.cos(a)*r; pos.push(x,heightOf(x,z)-(j<2?.6:0),z); if (j<B) { const p=j*A+i, q=j*A+(i+1)%A; idx.push(p,p+A,q,q,p+A,q+A); } } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(5)<0) { for (let k=0; k<idx.length; k+=3) [idx[k],idx[k+1]]=[idx[k+1],idx[k]]; g.setIndex(idx); g.computeVertexNormals(); } return g; };
// Verf voor alles wat ver weg staat: zon, lucht en nevel. land = de akkers eroverheen, inst = veel exemplaren in meters.
export const far=(u,{ land=false,inst=false }={})=>new THREE.ShaderMaterial({ uniforms:u,vertexColors:!land,defines:inst?{ INST:1 }:{},vertexShader:`varying vec3 vM, vN, vC, vQ, vL; ${AIR} void main(){ vec3 p=position, n=normal; vC=vec3(1.); vQ=position; vL=normal;
    #ifdef INST
      vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vQ=(position+vec3(.5,0.,.5))*s; p=(instanceMatrix*vec4(p,1.)).xyz; n=mat3(instanceMatrix)*(n/(s*s)); vC=instanceColor;
    #endif
    #ifdef USE_COLOR
      vC*=color;
    #endif
    vM=p; vN=n; gl_Position=projectionMatrix*viewMatrix*vec4(p*unit+origin,1.); }`,
  fragmentShader:`varying vec3 vM, vN, vC, vQ, vL; ${AIR} ${SOIL} void main(){ vec3 cam=(cameraPosition-origin)/unit, v=vM-cam, n=normalize(vN), c=vC; ${land?`vec4 w=texture2D(grain,vM.xz/420.); c=soil(vM.xz,length(fwidth(vM.xz))); c=mix(c,hex(66.,86.,48.)*(.7+.6*w.r),smoothstep(.30,.62,(1.-n.y)*2.6+w.g-.40)); n=normalize(n*vec3(1.6,1.,1.6)+vec3(w.r-.5,0.,w.g-.5)*.35);`:inst?`if (vC.r>vC.g*1.05&&abs(n.y)<.35&&vL.y>-.1) { vec2 q=fract(vec2(abs(vL.x)>.7?vQ.z:vQ.x,vQ.y)/vec2(3.,3.2))-.5; float win=step(abs(q.x),.17)*step(abs(q.y),.24)*step(1.,vQ.y)*smoothstep(500.,120.,length(v)); c=mix(c,vec3(.10,.08,.07),win); }`:''} float s=max(dot(n,SUN),0.); c*=hex(176.,190.,226.)*(.40+.22*n.y)+hex(255.,214.,154.)*s*1.45+hex(214.,170.,130.)*.12; gl_FragColor=vec4(misty(c,v,max(cam.y,0.)),1.);
    #include <colorspace_fragment>
  }` });
const cypress=()=>{ const L=[]; const g=new THREE.LatheGeometry([[.0,.02],[.10,.10],[.145,.30],[.12,.62],[.06,.88],[0,1]].map(p=>new THREE.Vector2(...p)),9), P=g.attributes.position; for (let i=0; i<P.count; i++) { const k=.8+.45*noise(P.getX(i)*14,P.getY(i)*9,P.getZ(i)*14); P.setX(i,P.getX(i)*k); P.setZ(i,P.getZ(i)*k); } g.computeVertexNormals(); L.push([g,'#5f7c42'],[new THREE.CylinderGeometry(.025,.03,.12,5).translate(0,.05,0),'#6a4c34']); return join(L); };
const olive=()=>{ const L=[]; for (const [x,y,z,r] of [[0,.62,0,.36],[.24,.52,.10,.24],[-.22,.54,-.06,.26]]) { const g=new THREE.SphereGeometry(r,10,7), P=g.attributes.position; for (let i=0; i<P.count; i++) { const k=.86+.3*noise(P.getX(i)*9+x*7,P.getY(i)*9,P.getZ(i)*9); P.setXYZ(i,P.getX(i)*k,P.getY(i)*k*.85,P.getZ(i)*k); } g.computeVertexNormals(); L.push([g.translate(x,y,z),'#a3ae74']); } L.push([new THREE.CylinderGeometry(.04,.07,.42,6).translate(0,.2,0),'#7a5c40']); return join(L); };
const road=z=>9*Math.sin(z*.03)+.0009*z*z*Math.sin(z*.006);
/* Alles wat op het land staat, elk in één tekenopdracht. */
export function country(root,u) {
  const g=new THREE.Group(), o=new THREE.Object3D(), c=new THREE.Color(); root.add(g); const T=[], O=[], H=[];
  for (let i=1; i<26; i++) for (const s of [-1,1]) { const z=6+i*11, x=road(z)+s*5.2; if (z<70&&Math.abs(x)<11) continue; T.push([x,z,(7+4*rnd(i*3+s))*smooth(300,120,z)+.1]); } // de laan naar de deur
  for (let i=0; i<90; i++) { const a=rnd(i*3+1)*tau, r=42*22**rnd(i*7+2), x=Math.sin(a)*r, z=Math.cos(a)*r; if (z>0&&Math.abs(x)<z*.42) continue; const q=rnd(i*5)*tau; for (let k=0; k<4; k++) T.push([x+Math.cos(q)*k*5.5,z+Math.sin(q)*k*5.5,8+7*rnd(i*11+k)]); }
  for (let i=0; i<190; i++) { const a=rnd(i*5+9)*tau, r=30*20**rnd(i*3+4), x=Math.sin(a)*r, z=Math.cos(a)*r; if (z>0&&Math.abs(x)<z*.40+10) continue; O.push([x,z,4.5+3.5*rnd(i*13)]); }
  for (const [a,r] of [[-1.9,74],[1.75,88],[-2.5,150],[2.35,190],[-1.35,260],[2.9,330],[1.2,420],[-2.1,520],[-2.75,800],[2.1,900],[1.6,1300],[-1.6,1500],[2.7,1900]]) { const x=Math.sin(a)*r, z=Math.cos(a)*r, n=2+Math.floor(3*rnd(r)); for (let k=0; k<n; k++) H.push([x+(k-1)*11,z+7*(rnd(r+k)-.5)-(k%2)*6,9+4*rnd(r*3+k),7+2*rnd(k+r),4.5+3.5*rnd(r*7+k),.5*(rnd(r)-.5)]); H.push([x-15,z-4,4.6,4.6,11+4*rnd(r*5),.2]); }
  const fill=(geo,L,pose)=>{ const m=new THREE.InstancedMesh(geo,far(u,{ inst:true }),L.length); L.forEach((q,i)=>{ o.rotation.set(0,0,0); m.setColorAt(i,c.set(pose(q,i))); o.updateMatrix(); m.setMatrixAt(i,o.matrix); }); m.frustumCulled=false; g.add(m); };
  const tree=([x,z,s],i)=>{ o.position.set(x,heightOf(x,z)-.4,z); o.rotation.y=i; o.scale.set(s*(.85+.3*rnd(i)),s,s*(.85+.3*rnd(i))); return i%3?'#ffffff':'#e6e2b4'; }; fill(cypress(),T,tree); fill(olive(),O,tree); fill(house(),H,([x,z,w,d,h,a],i)=>{ o.position.set(x,heightOf(x,z)-1,z); o.rotation.y=a; o.scale.set(w,h+1,d); return ['#f0d3a0','#e6bd88','#f4e2c0','#dfab78'][i%4]; }); return g;
}
/* ---------- de werkplaats van buiten ---------- */
export const HOUSE=9.2;
export const workshop=()=>{ // muren van zandsteen, een golvend pannendak met de nok op RIDGE
  const L=[], tile=(s,far)=>{ const NX=230, NZ=22, pos=[], col=[], idx=[], c=new THREE.Color(), A=new THREE.Color('#b4532f'), B=new THREE.Color('#d98a57'); for (let j=0; j<=NZ; j++) for (let i=0; i<=NX; i++) { const x=mix(-HOUSE-.55,HOUSE+.55,i/NX), k=j/NZ, z=RIDGE+s*k*far, row=(j%2?.0:.07), y=7.3-k*3.25+.11*Math.abs(Math.sin(i/NX*tau*23))+row; pos.push(x,y,z); c.copy(A).lerp(B,noise(Math.floor(i/5)*1.7,Math.floor(j/2)*2.3,s+4)); if (noise(x*.6,z*.8,3)>.62) c.multiplyScalar(.82); col.push(c.r,c.g,c.b); if (i<NX&&j<NZ) { const q=j*(NX+1)+i; s>0?idx.push(q,q+NX+1,q+1,q+1,q+NX+1,q+NX+2):idx.push(q,q+1,q+NX+1,q+1,q+NX+2,q+NX+1); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return [g,null]; };
  L.push(tile(1,6.6),tile(-1,6.6)); L.push([bake((g,{ box,plate,group,lathe })=>{ const W='#dcb783', S='#b99466', D='#4a2f1c'; box(g,W,0,2.1,4.6,HOUSE*2,4.4,.5); box(g,W,0,2.1,-7,HOUSE*2,4.4,.5); for (const s of [-1,1]) { const m=plate(g,W,[[-7.2,0],[-7.2,-5],[4.8,-5],[4.8,0],[-1.2,2.9]].map(([a,b])=>[a,b+3.9]),.5,0); m.rotation.y=-Math.PI/2; m.position.set(s*(HOUSE-.25),0,0); for (let i=0; i<7; i++) box(g,S,s*(HOUSE-.05),.32+i*.62,4.72,i%2?.95:.6,.5,.42,.05); }
    box(g,S,0,.25,4.72,HOUSE*2+.2,.5,.5,.05); box(g,D,0,4.02,5.0,HOUSE*2+.9,.18,.22); for (let i=0; i<20; i++) box(g,'#6d4526',(i-9.5)*.96,3.98,5.05,.16,.2,.75);
    const arch=(x,y,w,h,c)=>{ const P=[[-w/2,0],[w/2,0]]; for (let i=0; i<=10; i++) { const a=i/10*Math.PI; P.push([w/2*Math.cos(a),h-w/2+w/2*Math.sin(a)]); } plate(g,S,P.map(([a,b])=>[a*1.22,b*1.06]),.12,.02).position.set(x,y-.02,4.87); plate(g,c,P,.12,0).position.set(x,y,4.92); }; arch(0,.05,2.0,3.0,'#5b3a22'); for (const x of [-6.4,-3.5,3.5,6.4]) { arch(x,1.0,1.25,2.35,'#2b2a30'); box(g,'#8a6138',x,2.0,5.0,.07,2.0,.05); box(g,'#8a6138',x,2.0,5.0,1.2,.07,.05); } for (let i=-2; i<=2; i++) box(g,'#472c19',i*.38,1.3,5.0,.05,2.5,.06);
    for (const [x,z,s] of [[1.9,5.9,1],[-1.9,5.9,1],[8.0,6.1,1.25]]) { const p=group(g,x,0,z); p.scale.setScalar(s); lathe(p,'#b5623c',[[0,0],[.3,0],[.42,.55],[.46,.6],[.38,.6],[0,.5]],16); lathe(p,'#5c7a3c',[[0,.5],[.42,.75],[.46,1.1],[.28,1.45],[0,1.55]],10); } box(g,'#8d5a30',-7.4,.45,6.3,2.4,.12,.7,.03); for (const s of [-1,1]) box(g,'#6a4022',-7.4+s*.95,.2,6.3,.14,.42,.6,.03); }),null]); return join(L); };
// Losse pannen en balken langs de scheur in het dak. x van -1 tot 1, de scène zet de breedte.
export const RUBBLE=56;
export const shard=()=>{ const g=new THREE.CylinderGeometry(.24,.29,.85,7,1,true,0,Math.PI).rotateX(-Math.PI/2).rotateZ(Math.PI/2), G=join([[g,'#ffffff']]); return G; };
