// Een specht hamert op één pianotoets, zo vaak per minuut als de gok. Op het blad staan evenveel noten.
// Eerst luistert er een slak mee, dan geeft de metronoom het op, gaat de toets gloeien, trilt de piano uit elkaar en ten slotte de aarde.
// Maat: één witte toets is één breed.
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { matte } from '../studio.js';
import { mist } from '../daybreak.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { snail } from './kickoff.js';
import { earthSkin } from './grand.js';
import { HEX, dome, grit, lens } from './optics.js';

const mix=(a,b,k)=>a+(b-a)*k, LONG=6.4, BACK=-6.75, SHELF=4.0, HIT=-1.25, SPACE=5.35, HIP=2.18, FOOT=-3.86, SIDE=20;
const sharp=i=>{ const k=((i%7)+7)%7; return k!==1&&k!==5; }; // toets 0 is een D; staat er een zwarte rechts naast?
const paper=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'), t=new THREE.CanvasTexture(c); draw?.(x,w,h); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; t.pen=x; return t; };
const plus=(m,key,f)=>{ const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old?.call(m,s,r); f(s); }; m.customProgramCacheKey=()=>key; return m; };

// Een donkere concertzaal met zachte lampjes in de verte; in de ruimte worden het sterren.
const SKY=`uniform float uTime, uStars; uniform sampler2D uGrit; ${HEX}
  vec3 heaven(vec3 d){ vec3 c=mix(hex(13.,8.,26.),hex(24.,11.,44.),smoothstep(-.55,-.02,d.y)); c=mix(c,hex(10.,9.,30.),smoothstep(0.,.7,d.y)); c+=hex(170.,44.,110.)*pow(max(dot(d,normalize(vec3(.75,.05,-1.))),0.),5.)*.35*smoothstep(-.5,0.,d.y)+hex(92.,34.,104.)*pow(max(dot(d,normalize(vec3(-1.,.12,-.9))),0.),5.)*.42*smoothstep(-.5,0.,d.y);
    #ifndef STIL
    for (int i=0; i<34; i++) { float f=float(i), r=fract(sin(f*12.98)*43758.5), q=fract(r*57.3), a=-1.9+f*.098+.10*r, e=-.19+.40*q; float o=acos(clamp(dot(d,vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e))),-1.,1.)), R=.007+.015*r*r+.004*q; c+=mix(hex(255.,176.,92.),hex(240.,96.,150.),step(.80,q))*smoothstep(R,R*.84,o)*(.30+.55*r)*(.75+.35*smoothstep(R*.5,R,o))*(1.-uStars); }
    #endif
    vec3 s=mix(hex(24.,14.,52.),hex(8.,8.,28.),smoothstep(-.8,.5,d.y))+hex(110.,50.,120.)*pow(texture2D(uGrit,d.xy*.7+.3).r,3.)*.9; vec3 A=abs(d); vec2 g=(A.y>max(A.x,A.z)?d.xz/A.y:A.x>A.z?d.yz/A.x:d.xy/A.z)*30., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), e2=fract(b*91.7); s+=vec3(1.,.93,.86)*smoothstep(.09,0.,length(fract(g)-.3-.4*vec2(e2,fract(e2*37.)))/(.35+b*b*b))*step(.74,b)*(.8+.2*sin(uTime+b*60.));
    return mix(c,s,uStars); }\n`;
// Zwarte lak die de zaal spiegelt.
const lacquer=(u,o={})=>plus(new THREE.MeshStandardMaterial({ color:'#07050a',roughness:.30,...o }),'spechtlak',s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vW=(modelMatrix*q).xyz; }'); s.fragmentShader=`#define STIL\nvarying vec3 vW; ${SKY}\n`+s.fragmentShader.replace('#include <opaque_fragment>','{ vec3 N=inverseTransformDirection(normal,viewMatrix), I=normalize(vW-cameraPosition); float f=pow(1.-clamp(dot(-I,N),0.,1.),4.); outgoingLight+=heaven(reflect(I,N))*(.16+1.1*f); }\n#include <opaque_fragment>'); });
// Ivoor dat rond de snavel heet wordt: eerst een schroeiplek, dan gloed.
const HEAT=s=>{ s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vW=(modelMatrix*q).xyz; }');
  s.fragmentShader=`varying vec3 vW; uniform float uHeat, uTime; uniform sampler2D uGrit; ${HEX}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float nK=texture2D(uGrit,vW.xz*.11).r, dK=length((vW-vec3(0.,0.,${HIT.toFixed(2)}))*vec3(1.15,1.,.62))+(nK-.5)*1.1, tK=clamp(1.-dK/(.25+5.2*uHeat),0.,1.)*smoothstep(0.,.25,uHeat); diffuseColor.rgb*=1.-.82*smoothstep(.0,.35,tK)*smoothstep(.02,.2,uHeat); `).replace('#include <emissivemap_fragment>','{ float h=tK*tK*(.94+.06*sin(uTime*1.3+nK*9.)); totalEmissiveRadiance+=hex(255.,46.,8.)*smoothstep(.10,.5,h)*1.1+hex(255.,170.,40.)*smoothstep(.35,.85,h)+hex(255.,240.,190.)*smoothstep(.75,1.,h)*.8; }'); };

/* ---------- specht ---------- : romp, kop, staart en poten los; ze draaien om heup en nek. */
const INK='#17151d', CREAM='#f1e6d2', RED='#d2302a';
function trunk() {
  const c=new Clay(CREAM,.35).ball([0,.03,.9],[.93,.96,1.55]).ball([0,-.04,1.6],[.80,.84,.86]).ball([0,.10,2.32],[.66,.66,.62]).ball([0,.02,-.45],[.60,.56,.72]);
  c.ball([.76,.30,.45],[.25,.62,1.72],{ both:true,c:INK,k:.06,edge:.03,rot:[.05,.10,-.12] }).ball([.42,.30,-1.15],[.17,.26,.95],{ both:true,c:INK,k:.08,rot:[.10,-.16,0] });
  c.paint([0,1.02,.75],[.62,.62,2.5],INK,{ soft:.12 }).paint([0,.62,2.42],[.72,.36,.62],INK,{ soft:.15 }).paint([.74,.66,1.12],[.26,.30,.62],'#fbf5e8',{ both:true,soft:.12 }).paint([0,-.62,-.62],[.62,.52,.75],RED,{ soft:.22 });
  for (let i=0; i<4; i++) for (let j=0; j<3; j++) c.paint([1.0-.04*i,.40-.24*j,.35-.44*i-.12*j],[.24,.060,.095],'#f6efe0',{ both:true,soft:.2 });
  c.rough((x,y,z)=>.020*Math.abs(Math.sin(z*7.5+Math.sin(x*6)*.8))*Math.abs(Math.sin(Math.atan2(x,y)*9+Math.floor(z*2.4)))+.012*(noise(x*9,y*9,z*4)-.5)); return c.build({ cell:.078,box:[-1.2,-1.15,-2.3,1.2,1.25,3.05],shade:.38 });
}
function skull() {
  const c=new Clay(INK,.25).ball([0,0,0],[.62,.62,.62]).ball([0,.27,.80],[.69,.66,.80]).ball([0,.20,1.32],[.36,.33,.36]);
  c.paint([0,-.55,.40],[.62,.58,1.25],CREAM,{ soft:.12 }).paint([.66,.20,.62],[.34,.27,.52],'#fbf5e8',{ both:true,soft:.10 }).paint([.52,-.22,.92],[.34,.10,.72],INK,{ both:true,soft:.16 }).paint([0,.40,1.52],[.34,.20,.16],'#e6cfa6',{ soft:.25 }).paint([0,.88,.42],[.50,.34,.62],RED,{ soft:.14 }).paint([.60,.50,1.05],[.20,.15,.20],'#e9dcc4',{ both:true,soft:.25 });
  c.rough((x,y,z)=>.014*Math.abs(Math.sin(z*11+x*4))+.010*(noise(x*10,y*10,z*5)-.5)); const L=[[c.build({ cell:.062,box:[-.85,-.85,-.75,.85,1.1,1.85],shade:.35 })]];
  const b=new Clay('#4a4a55',.05).limb([0,.20,1.45],[0,.12,2.72],.205,.040).ball([0,.20,1.60],[.23,.20,.26],{ k:.1 }); b.rough((x,y,z)=>-.012*Math.exp(-(((y-.155)/.012)**2))*(z<2.6?1:0)); L.push([b.build({ cell:.036,box:[-.3,-.1,1.25,.3,.5,2.8],shade:.4 }),null,{ gloss:.55 }]);
  for (const s of [-1,1]) L.push([orb(s*.585,.43,1.08,.125,.135,.135),'#5a1f14',{ gloss:1 }],[orb(s*.655,.43,1.09,.075,.085,.085),'#0d0a0c',{ gloss:1 }],[orb(s*.715,.475,1.125,.024,.024,.024,undefined,8),'#ffffff',{ gloss:1 }]); return join(L);
}
function perch() {
  const L=[], t=new Clay(INK,.05); for (let i=-2; i<=2; i++) t.ball([i*.17,-.95-.04*Math.abs(i),-1.18+.05*Math.abs(i)],[.15,.055,1.28-.10*Math.abs(i)],{ rot:[-.86,i*.05,0],k:.03 }); t.ball([0,-.25,-.45],[.45,.35,.50],{ k:.2 }).paint([.5,-1.0,-1.1],[.16,.8,.9],'#f1e8d8',{ both:true,soft:.2 }).paint([0,-.50,-.35],[.7,.42,.5],RED,{ soft:.2 }); L.push([t.build({ cell:.07,box:[-.85,-2.15,-2.2,.85,.3,.3],shade:.5 })]);
  const g=new Clay(CREAM,.12).ball([.42,-.55,.10],[.33,.55,.42],{ both:true }).limb([.45,-.8,.16],[.62,-1.35,.02],.24,.10,{ both:true }); L.push([g.build({ cell:.075,box:[-.95,-1.55,-.5,.95,.2,.7],shade:.6 })]);
  for (const s of [-1,1]) { const x=s*.70, y=-2.03; L.push([wire([[s*.60,-1.2,.05],[s*.67,-1.6,-.06],[x,y+.10,0]],.075,7),'#6d6a72',{ gloss:.3 }]); for (const [a,l] of [[.28,.62],[-.22,.66],[2.7,.52],[-2.75,.56]]) L.push([wire([[x,y+.09,0],[x+Math.sin(a)*l*.5,y+.12,Math.cos(a)*l*.5],[x+Math.sin(a)*l,y+.05,Math.cos(a)*l],[x+Math.sin(a)*(l+.13),y-.02,Math.cos(a)*(l+.13)]],.052,6,9),'#6d6a72',{ gloss:.3 }]); } return join(L);
}

/* ---------- toetsen ---------- */
function whiteKey(kit) {
  const box=(...a)=>kit.box(new THREE.Group(),'#000',0,0,0,...a).geometry.clone(), top=box(.955,.17,LONG,.05).translate(0,-.085,-LONG/2), low=new THREE.BoxGeometry(.90,.95,LONG-.1).translate(0,-.62,-LONG/2-.05), c=[], N=low.attributes.normal; for (let i=0; i<N.count; i++) c.push(...(Math.abs(N.getX(i))>.5?[.52,.33,.17]:[.86,.80,.68])); low.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return join([[top,'#f7eedb'],[low]]);
}
function blackKey(kit) { const g=kit.box(new THREE.Group(),'#000',0,0,0,.58,.75,4.2,.07).geometry.clone(), p=g.attributes.position; for (let i=0; i<p.count; i++) if (p.getY(i)>0) { p.setX(i,p.getX(i)*.80); if (p.getZ(i)>0) p.setZ(i,p.getZ(i)-.28); } g.translate(0,.125,-LONG+2.1); g.computeVertexNormals(); return g; }

/* ---------- metronoom, blad, losse onderdelen ---------- */
function metronome(parent,kit) {
  const { group,mesh,box,ball,solid }=kit, all=group(parent), g=group(all), wood='#7d4220', brass='#d9a24e', frus=(a,b,h,y,c)=>{ const m=mesh(g,new THREE.CylinderGeometry(a*Math.SQRT1_2*2,b*Math.SQRT1_2*2,h,4,1).rotateY(Math.PI/4).toNonIndexed(),c,0,y,0); m.geometry.computeVertexNormals(); return m; };
  frus(.42,1.12,4.1,2.35,wood); box(g,'#5b2c15',0,.16,0,2.5,.32,2.5,.08); for (const x of [-1,1]) for (const z of [-1,1]) ball(g,brass,x*.95,-.02,z*.95,.14); frus(.10,.46,.30,4.55,wood); ball(g,brass,0,4.76,0,.11); ball(g,brass,1.12,.95,0,.09,.22,.22);
  const face=group(g,0,2.3,.80); face.rotation.x=-.17; box(face,'#2b1710',0,.05,-.02,.62,3.5,.04); box(face,'#e9d6a8',-.0,.05,.012,.30,3.3,.02); for (let i=0; i<15; i++) box(face,'#4a2a1a',i%2?-.07:.05,-1.4+i*.2,.026,i%2?.10:.16,.022,.01); solid(g); g.children[0].castShadow=true;
  const arm=group(all,0,.95,1.12), geo=new THREE.CylinderGeometry(.034,.040,3.7,6,14).translate(0,1.85,0), rest=geo.attributes.position.array.slice(), steel=new THREE.MeshStandardMaterial({ color:'#d8d4dc',roughness:.35 }), rod=mesh(arm,geo,steel), bob=mesh(arm,new THREE.CylinderGeometry(.20,.30,.42,4).rotateY(Math.PI/4),new THREE.MeshStandardMaterial({ color:brass,roughness:.35 })); arm.rotation.x=-.17; rod.castShadow=true; let seen=-1;
  // Slap: de staaf buigt door als een verwelkte bloem.
  return { all,arm,bend(b) { b=Math.max(.001,b); if (Math.abs(b-seen)<.002) return; seen=b; const p=geo.attributes.position, L=3.7; for (let i=0; i<p.count; i++) { const y=rest[i*3+1], a=b*y/L, x=rest[i*3]; p.setXYZ(i,L/b*(1-Math.cos(a))+x*Math.cos(a),L/b*Math.sin(a)-x*Math.sin(a),rest[i*3+2]); } p.needsUpdate=true; geo.computeVertexNormals(); const a=b*.68; bob.position.set(L/b*(1-Math.cos(a)),L/b*Math.sin(a),0); bob.rotation.z=-a; } };
}
// Het blad: precies n noten, tot het zwart ziet. Dezelfde noot, steeds weer.
function writeNotes(tex,n) {
  const x=tex.pen, W=512, H=640; x.fillStyle='#f6ecd4'; x.fillRect(0,0,W,H); const rows=7, top=74, step=78; x.strokeStyle='rgba(70,52,60,.72)'; x.lineWidth=1.5; for (let r=0; r<rows; r++) { for (let k=0; k<5; k++) { x.beginPath(); x.moveTo(34,top+r*step+k*9); x.lineTo(W-34,top+r*step+k*9); x.stroke(); } x.beginPath(); x.moveTo(34,top+r*step); x.lineTo(34,top+r*step+36); x.stroke(); }
  if (!n) { tex.needsUpdate=true; return; } const many=Math.min(n,1700), per=n<=rows?1:Math.ceil(many/rows), ink='#2c2029'; x.fillStyle=x.strokeStyle=ink;
  for (let i=0; i<many; i++) { const r=n<=rows?[3,4,2,5,6,1,0][i]:Math.floor(i/per), q=n<=rows?.5:(i%per+.5)/per, X=62+q*(W-110), Y=top+r*step+40.5, s=clamp(330/per,.42,1); x.save(); x.translate(X,Y); x.scale(s*1.12,s*1.12); x.rotate(-.35); x.beginPath(); x.ellipse(0,0,7.6,5.4,0,0,tau); if (n<=rows) { x.lineWidth=3; x.stroke(); } else x.fill(); x.rotate(.35); x.fillRect(5.6,-32,1.9,31); if (per>9&&i%2===0&&i%per<per-1) { const w=(W-110)/per/s/1.12; x.fillRect(5.6,-33,w+1.9,per>18?8:5); } x.restore(); }
  if (n>1700) { x.fillStyle=`rgba(44,32,41,${.55*smooth(3.23,4.3,Math.log10(n))})`; for (let r=0; r<rows; r++) x.fillRect(36,top+r*step-6,W-72,56); } tex.needsUpdate=true;
}
const hammer=()=>{ const c=new Clay('#efe6d2',.05).ball([0,2.0,.0],[.30,.42,.52]).ball([0,2.0,-.35],[.24,.2,.4]); return join([[c.build({ cell:.10,box:[-.45,1.4,-.9,.45,2.6,.7],shade:.5 })],[new THREE.CylinderGeometry(.07,.07,2.0,6).translate(0,.95,-.1),'#b98550'],[new THREE.BoxGeometry(.26,.42,.42).translate(0,.0,-.1),'#a4713f'],[new THREE.CylinderGeometry(.31,.31,.05,12).rotateX(Math.PI/2).translate(0,1.72,-.1),'#b3202f']]); };
const spring=()=>{ const L=[]; for (let i=0; i<=46; i++) { const a=i/46*tau*6; L.push([Math.cos(a)*.26,i*.032,Math.sin(a)*.26]); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L.map(p=>V(...p))),70,.030,4).translate(0,-.7,0); };

/* ---------- de aarde in stukken ---------- */
function shards(u) {
  const K=13, ico=new THREE.IcosahedronGeometry(1,21), p=ico.attributes.position, seeds=[], out=[]; for (let i=0; i<K; i++) { const y=1-2*(i+.5)/K, a=i*2.39996, r=Math.sqrt(1-y*y); seeds.push(V(Math.sin(a)*r,y,Math.cos(a)*r)); } const parts=seeds.map(()=>({ pos:[],edges:new Map() })), v=V(), q=V(), key=a=>a.map(x=>x.toFixed(4)).join();
  const all=[], rim=new Map();
  for (let i=0; i<p.count; i+=3) { v.set(0,0,0); const T=[0,1,2].map(k=>{ q.fromBufferAttribute(p,i+k); v.add(q); return q.toArray(); }); v.normalize(); const w=V(noise(v.x*3+3,v.y*3,v.z*3)-.5,noise(v.x*3,v.y*3+9,v.z*3)-.5,noise(v.x*3,v.y*3,v.z*3+5)-.5).multiplyScalar(.75).add(v); let best=0, far=9; seeds.forEach((s,k)=>{ const d=s.distanceToSquared(w); if (d<far) { far=d; best=k; } }); all.push([best,T,T.map(key)]); }
  // De breuklijn glad trekken: randpunten schuiven naar het midden van hun buren op de rand.
  const side=new Map(), spot=new Map(); for (const [b,T,k] of all) for (let j=0; j<3; j++) { const n=(j+1)%3, e=k[j]<k[n]?k[j]+'|'+k[n]:k[n]+'|'+k[j]; if (side.has(e)) { if (side.get(e)!==b) for (const [x,y] of [[j,n],[n,j]]) { if (!rim.has(k[x])) rim.set(k[x],new Set()); rim.get(k[x]).add(k[y]); spot.set(k[x],T[x]); } } else side.set(e,b); }
  for (let r=0; r<4; r++) { const next=new Map(); for (const [k,near] of rim) { const c=[0,0,0], P=spot.get(k); for (const m of near) spot.get(m).forEach((x,a)=>{ c[a]+=x/near.size; }); const o=P.map((x,a)=>x*.4+c[a]*.6), L=Math.hypot(...o); next.set(k,o.map(x=>x/L)); } for (const [k,o] of next) spot.set(k,o); }
  for (const [best,T0,ks] of all) { const T=T0.map((t,j)=>spot.get(ks[j])??t); const S=parts[best]; for (const t of T) S.pos.push(...t); for (const [a,b] of [[0,1],[1,2],[2,0]]) { const A=key(T[a]), B=key(T[b]); if (!S.edges.delete(B+'|'+A)) S.edges.set(A+'|'+B,[T[a],T[b]]); } }
  parts.forEach((S,k)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(S.pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(S.pos,3)); const ip=[], ic=[], R=[1,.93,.72,.45], C=['#3a231d','#7a3a20','#f0641e','#ffd36a'].map(c=>new THREE.Color(c)); for (const [a,b] of S.edges.values()) for (let j=0; j<3; j++) { const pt=(e,r,c)=>{ const f=j||r<1?1+.05*(noise(e[0]*9+r*7,e[1]*9,e[2]*9)-.5):1; ip.push(e[0]*r*f,e[1]*r*f,e[2]*r*f); ic.push(c.r,c.g,c.b); }; pt(b,R[j],C[j]); pt(a,R[j],C[j]); pt(a,R[j+1],C[j+1]); pt(b,R[j],C[j]); pt(a,R[j+1],C[j+1]); pt(b,R[j+1],C[j+1]); }
    const w=new THREE.BufferGeometry(); w.setAttribute('position',new THREE.Float32BufferAttribute(ip,3)); w.setAttribute('color',new THREE.Float32BufferAttribute(ic,3)); out.push([g,w,seeds[k]]); }); return out;
}

let shapes;
export function woodpeckerKey(root,kit,item) {
  const { group,mesh,box }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o);
  const S=shapes??={ trunk:trunk(),skull:skull(),perch:perch(),snail:snail(),hammer:hammer(),spring:spring() }, u={ uTime:{ value:0 },uStars:{ value:0 },uHeat:{ value:0 },uGrit:{ value:grit() } }; dome(root,SKY,u);
  const spot=new THREE.SpotLight('#ffeed2',0,60,.36,.55,0), hemi=new THREE.HemisphereLight('#8a80c8','#5a3a4a',.95), rim=new THREE.DirectionalLight('#b48cff',1.7), fill=new THREE.DirectionalLight('#ff9ab4',.35), fire=new THREE.PointLight('#ff6a1e',0,14,1.4); scene.add(spot,spot.target,hemi,rim,fill,fire); spot.position.set(-9.5,14.5,13); spot.target.position.set(0,1.2,-2.6); spot.castShadow=true; spot.shadow.mapSize.set(1024,1024); spot.shadow.radius=5; spot.shadow.bias=-.0006; spot.shadow.normalBias=.03; spot.shadow.camera.near=8; spot.shadow.camera.far=45; rim.position.set(9,7,-9); fill.position.set(9,3,8); fire.position.set(0,1.0,HIT+.6);
  // Bundel van de volgspot.
  const beam=mesh(root,new THREE.CylinderGeometry(.4,5.6,24,40,1,true).translate(0,-12,0),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,uniforms:u,vertexShader:'varying vec3 n, v; varying float h; void main(){ h=-position.y/24.; n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(p.xyz); gl_Position=projectionMatrix*p; }',fragmentShader:'varying vec3 n, v; varying float h; void main(){ float k=pow(abs(dot(n,v)),2.2); gl_FragColor=vec4(vec3(1.,.86,.66)*k*.085*smoothstep(0.,.25,h)*(1.-smoothstep(.45,.98,h)),1.); }' })); beam.position.copy(spot.position); beam.quaternion.setFromUnitVectors(V(0,-1,0),spot.target.position.clone().sub(spot.position).normalize()); beam.renderOrder=4;

  /* ---- klavier ---- */
  const board=group(root), glass=group(root), lack=lacquer(u), ivory=plus(matte({ roughness:.34 }),'spechtivoor',s=>{ Object.assign(s.uniforms,u); HEAT(s); }), ebony=lacquer(u,{ color:'#0c0a10',roughness:.36 }), WK=whiteKey(kit), BK=blackKey(kit), whites=[], blacks=[]; for (let i=-SIDE; i<=SIDE; i++) { if (i) whites.push(i); if (sharp(i)) blacks.push(i+.5); }
  const W=new THREE.InstancedMesh(WK,ivory,whites.length), B=new THREE.InstancedMesh(BK,ebony,blacks.length), D=mesh(board,WK,ivory), plain=new THREE.BoxGeometry(.955,.9,LONG).translate(0,-.45,-LONG/2), W2=new THREE.InstancedMesh(plain,new THREE.MeshBasicMaterial({ color:'#6b5f66' }),whites.length), B2=new THREE.InstancedMesh(BK,new THREE.MeshBasicMaterial({ color:'#0b0910' }),blacks.length), D2=mesh(glass,plain,W2.material); W2.instanceMatrix=W.instanceMatrix; B2.instanceMatrix=B.instanceMatrix; board.add(W,B); glass.add(W2,B2); for (const m of [W,B,D,W2,B2]) { m.frustumCulled=false; m.receiveShadow=true; } for (const m of [W,B,D]) m.castShadow=true;
  const pose=new THREE.Object3D(), set=(m,i,x,y=0,z=0,a=0,b=0,c=0)=>{ pose.position.set(x,y,z); pose.rotation.set(a,b,c); pose.scale.setScalar(1); pose.updateMatrix(); m.setMatrixAt(i,pose.matrix); };
  // Kast: lijst ervoor, glanzend deksel erachter en het blad waar de muziek op staat.
  const chest=group(root), slip=mesh(chest,box(new THREE.Group(),'#000',0,0,0,60,1.3,1.75,.12).geometry,lack,0,-1.05,1.08), wall=group(chest), front=mesh(wall,new THREE.BoxGeometry(60,SHELF+1,.3),lacquer(u,{ transparent:true,opacity:.80 }),0,(SHELF-1)/2,BACK-.15), shelf=mesh(wall,box(new THREE.Group(),'#000',0,0,0,60,.32,10,.1).geometry,lack,0,SHELF,BACK-4.75), felt=mesh(wall,new THREE.BoxGeometry(60,.16,.16),new THREE.MeshStandardMaterial({ color:'#b3202f',roughness:1 }),0,.16,BACK+.02); front.renderOrder=2; for (const m of [slip,shelf]) m.receiveShadow=true; slip.castShadow=shelf.castShadow=true; mesh(wall,new THREE.PlaneGeometry(60,5.8),new THREE.MeshBasicMaterial({ color:'#09070d' }),0,1,BACK-9.4);
  const desk=group(wall,2.6,SHELF+.16,BACK-1.9); desk.scale.setScalar(.74); { const m=mesh(desk,box(new THREE.Group(),'#000',0,0,0,12.5,6.2,.22,.08).geometry,lack,0,3.0,-.2); desk.rotation.x=-.22; m.castShadow=true; mesh(desk,box(new THREE.Group(),'#000',0,0,0,12.7,.25,.8,.08).geometry,lack,0,.08,.15); }
  const notes=[paper(512,640),paper(512,640)], sheets=[-1,1].map((s,i)=>{ const g=new THREE.PlaneGeometry(5.3,6.6,12,8), m=mesh(desk,g,new THREE.MeshStandardMaterial({ map:notes[i],roughness:.95,side:2 }),s*2.7,3.5,.12); m.castShadow=true; m.userData.rest=g.attributes.position.array.slice(); return m; }); 
  const met=metronome(wall,kit); met.all.scale.setScalar(.74); met.all.position.set(-4.3,SHELF+.28,BACK-1.6); met.all.rotation.y=.42;
  const slow=mesh(root,S.snail,matte({ roughness:.55 })); slow.castShadow=true; slow.scale.setScalar(2.7);

  /* ---- vogel ---- */
  const feather=matte({ roughness:.72 }), bird=(parent,cast)=>{ const all=group(parent,0,HIP,FOOT); all.scale.setScalar(.8); const legs=mesh(all,S.perch,feather), body=mesh(all,S.trunk,feather), head=mesh(all,S.skull,feather); for (const m of [legs,body,head]) { m.castShadow=cast; m.receiveShadow=cast; } return { all,body,head }; }, real=bird(root,true), twin=bird(glass,false), haze=matte({ roughness:.72,transparent:true,opacity:.3,depthWrite:false }), ghosts=Array.from({ length:5 },()=>{ const m=mesh(real.all,S.skull,haze); m.renderOrder=3; return m; });
  // Romphoek a, kophoek h (beide boven de horizon); de kop zit vast aan de nek.
  const place=(b,a,h,roll=0,yaw=0)=>{ b.body.rotation.x=-a; b.head.position.set(0,.10*Math.cos(a)+2.32*Math.sin(a),2.32*Math.cos(a)-.10*Math.sin(a)); b.head.rotation.set(-h,yaw,roll,'YXZ'); };
  const strike=(a,y)=>Math.asin(clamp((y-HIP)/.8/2.735-(.10*Math.cos(a)+2.32*Math.sin(a))/2.735,-1,1))-.046;

  /* ---- stof, rook en losse onderdelen ---- */
  const dust=mist(root,Array.from({ length:12 },(_,i)=>({ from:[.5*(rnd(i)-.5),.05,HIT+.5*(rnd(i+5)-.5)],go:[2.4*(rnd(i*3)-.5),.5+.9*rnd(i*5),2.0*(rnd(i*7)-.35)],size:[.12,.75],pace:.35+.2*rnd(i),soft:.30 })),{ color:'#fff0dc',shade:'#a08fb4',rise:.5 }), smoke=mist(root,Array.from({ length:14 },(_,i)=>({ from:[.6*(rnd(i)-.5),.1,HIT+.8*(rnd(i+5)-.5)],go:[1.6+1.2*(rnd(i*3)-.5),5.5+3*rnd(i*5),-1.5*rnd(i*7)],size:[.25,1.9],pace:.13+.05*rnd(i),soft:.42 })),{ color:'#e9d8e2',shade:'#4c3c62',rise:.8 });
  const loose=group(root), ham=new THREE.InstancedMesh(S.hammer,feather,16), coil=new THREE.InstancedMesh(S.spring,new THREE.MeshStandardMaterial({ color:'#d8b070',roughness:.35 }),14); for (const m of [ham,coil]) { m.frustumCulled=false; m.castShadow=true; loose.add(m); }

  /* ---- ruimte ---- */
  const space=group(root,0,-7,-2.6), R=5.5; let pieces=null; const planet=()=>{ if (pieces) return; const land=earthSkin(u), core=new THREE.MeshBasicMaterial({ vertexColors:true }); S.shards??=shards(u); pieces=S.shards.map(([g,w,dir])=>{ const p=group(space), a=mesh(p,g,land); a.receiveShadow=true; mesh(p,w,core); p.scale.setScalar(R); return [p,dir]; }); space.rotation.set(1.25,.3,.35); const m=mesh(root,new THREE.SphereGeometry(1.2,32,20),new THREE.MeshStandardMaterial({ color:'#d8cfd8',roughness:1 }),-14.5,1.5,-1.4); moon=m; const heart=mesh(space,new THREE.SphereGeometry(R*.46,24,16),new THREE.MeshBasicMaterial({ color:'#ffc45a' })); heart.renderOrder=0; };
  let moon=null;
  // Elke tik laat een gouden nootje opstijgen.
  const NOTE=join([[orb(0,0,0,.20,.145,.13,[0,0,.4]),'#fff'],[new THREE.CylinderGeometry(.026,.026,.95,8).translate(.17,.50,0),'#fff'],[wire([[.17,.96,0],[.30,.78,0],[.46,.66,0],[.44,.42,0]],.032,5,10),'#fff']]), song=new THREE.InstancedMesh(NOTE,new THREE.MeshStandardMaterial({ color:'#ffc65a',emissive:'#e07a1a',emissiveIntensity:.75,roughness:.3 }),16); song.frustumCulled=false; root.add(song);

  const see=lens(scene,item,{ near:.5,far:220,room:.97 }), s={ l:0,idle:1 }; let n=0, first=true, was=-1, at='', drawn=-1;
  return { width:4,height:3,dir:[0,.3,1],look:[0,1,0],halo:'#c79bff',
    set(v) { n=v; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)); if (n) s.l+=(lg-s.l)*(first?1:glide(dt,4.5)); if (Math.abs(lg-s.l)<.0015) s.l=lg; s.idle+=((n?0:1)-s.idle)*(first?1:glide(dt,5)); if (s.idle<.002) s.idle=0; if (s.idle>.998) s.idle=1; first=false;
      const l=s.l, on=1-s.idle, now=n?(l===lg?n:Math.max(1,Math.round(10**l))):0, out=l>SPACE, apart=out?0:smooth(3.65,5.3,l)*on, shake=smooth(2.3,4.4,l)*on; u.uTime.value=t; u.uHeat.value=out?.75:smooth(1.7,4.9,l)*on;
      if (drawn!==now) { drawn=now; const a=now<8?now:Math.ceil(now/2); writeNotes(notes[0],a); writeNotes(notes[1],now-a); }
      if (at!==out) { at=out; if (out) planet(); space.visible=out; if (moon) moon.visible=out; chest.visible=glass.visible=beam.visible=slow.visible=!out; loose.visible=!out; u.uStars.value=out?1:0; hemi.intensity=out?.6:.95; spot.intensity=out?2.9:4.1; was=-1; }

      // Toetsen: in de zaal gaan ze steeds losser zitten; in de ruimte zijn er nog een paar over.
      const buzz=(i,k)=>k*Math.sin(t*(9+3*rnd(i))+i*2.1), key=apart+(out?9:0); if (key!==was||apart>0) { was=key; const lift=(i,x,up=0)=>{ const w=smooth(.7,2.6,Math.abs(x)), e=apart*w, q=apart*e*((x>0?mix(.05,.7,smooth(3,9,x)):.55)+.38*Math.sin(x*.8+.6)); return [x+x*(x>0?.30:.22)*apart*w+buzz(i,.03*apart*w),up*1.15*e+3.2*q-(x>0?1.1*e*(1-smooth(4,8,x)):0)+buzz(i+3,.05*apart*w),1.0*e*Math.sin(x*.7+2),.42*e*Math.sin(x*.62+1+.8*t*apart),.20*e*Math.sin(x*.5),.50*e*Math.sin(x*.7+.5)]; };
        whites.forEach((x,i)=>out?set(W,i,x,Math.abs(x)>2?-99:-.02*x*x,0,0,0,-.05*x):set(W,i,...(apart?lift(i,x):[x]))); blacks.forEach((x,i)=>out?set(B,i,x,Math.abs(x)>2?-99:-.02*x*x,0,0,0,-.05*x):set(B,i,...(apart?lift(i+40,x,1):[x]))); W.instanceMatrix.needsUpdate=B.instanceMatrix.needsUpdate=true; }
      wall.position.set(0,1.1*apart+buzz(2,.05*apart),-3.2*apart); wall.rotation.set(-.18*apart,0,.05*apart+buzz(5,.004*apart)); slip.position.set(0,-1.05-2.2*apart,1.08+1.2*apart); slip.rotation.x=.3*apart;
      glass.visible=!out&&apart<.05; glass.position.z=2*BACK; glass.scale.z=-1; front.material.opacity=apart<.05?.80:1;
      loose.visible=apart>.01; if (loose.visible) for (const [m,c,o] of [[ham,16,0],[coil,14,50]]) { for (let i=0; i<c; i++) { const a=i*2.39996+o, r=(3.4+6*rnd(i+o))*(.35+.65*apart), x=Math.sin(a)*r*1.15, z=-4.6+Math.cos(a)*r*.42; pose.position.set(x,mix(-2.5,2.2+6.5*rnd(i*3+o),apart)+.18*Math.sin(t*.8+i),Math.abs(x)<2.4?Math.min(z,-6.2):z); pose.rotation.set(rnd(i)*6+t*.12,rnd(i*5)*6+t*.09,rnd(i*7)*6); pose.scale.setScalar(o?1:.8); pose.updateMatrix(); m.setMatrixAt(i,pose.matrix); } m.instanceMatrix.needsUpdate=true; }

      /* Hameren. Tot drie slagen per seconde zie je elke tik op het juiste moment, daarboven wordt de kop een veeg. */
      const rate=Math.max(1,now)/60, blur=smooth(1.95,2.55,l)*on, beat=Math.min(rate,3.1), P=Math.max(1/beat,0)>5.5?5.5:1/beat, ph=((t+P*.36)%P)/P, fast=Math.min(.42,P*.36)/P, tap=blur>=1?.5+.5*Math.sin(t*15):Math.max(0,1-Math.abs(ph-.36)/fast), hit=on*(t?tap*tap*(3-2*tap):blur>.5?.6:now?1:0), work=smooth(.7,2.1,l)*on;
      const dip=-.36, up=mix(.92,.12,work), a=mix(up,-.04,hit), touch=strike(a,out?dip:dip), free=mix(mix(.10,-.55,work),-1.12,work*blur*.75), h=mix(free,touch,hit); const listen=(1-hit)*(1-work); place(real,a+.02*Math.sin(t*1.1)*(1-work),h+.03*Math.sin(t*.7)*listen,listen*(.34*smooth(-.2,.6,Math.sin(t*.55+.8))),listen*.55*Math.sin(t*.37+.6)-.0); place(twin,a,h);
      real.head.visible=blur<.98; ghosts.forEach((g,i)=>{ g.visible=blur>.02; const q=i/4, A=mix(up,-.04,q*.5+.25), H=mix(free+.10,strike(A,dip),q); g.position.set(0,.10*Math.cos(A)+2.32*Math.sin(A),2.32*Math.cos(A)-.10*Math.sin(A)); g.rotation.set(-H+.03*Math.sin(t*17+i*1.7),.02*Math.sin(t*13+i),0,'YXZ'); }); haze.opacity=.40*blur; if (blur>.02) { const A=mix(up,-.04,.5); real.body.rotation.x=mix(real.body.rotation.x,-A+.015*Math.sin(t*19),blur); }
      const press=hit*mix(1,.75,blur)*.042; D.rotation.x=press; D.position.y=-press*2.2; D2.rotation.x=press; D2.position.y=-press*2.2; const jig=shake*.03*Math.sin(t*21); real.all.position.set(jig,HIP+(out?0:0),FOOT); D.position.x=jig*.6;

      { const life=5.4, thin=on*(1-smooth(1.55,2.1,l)); let c=0; if (thin>.01) for (let k=0; k<16; k++) { const age=(t?(t%P):1.7)+k*P; if (age>life||(t&&t<age-P*.01)) break; const q=age/life, id=Math.round((t-(t?t%P:0))/P)-k; pose.position.set(.35*Math.sin(age*1.5+id*2)+-.55-(.5+1.9*rnd(id+3))*q,.35+6.2*q,HIT-.4-2.6*q+.6*rnd(id)); pose.rotation.set(0,.6,.22*Math.sin(age*1.9+id)); pose.scale.setScalar(1.05*thin*smooth(0,.10,q)*(1-smooth(.72,1,q))+.0001); pose.updateMatrix(); song.setMatrixAt(c++,pose.matrix); } song.count=c; song.visible=c>0; song.instanceMatrix.needsUpdate=true; }
      dust.uniforms.time.value=smoke.uniforms.time.value=t; dust.uniforms.power.value=on*smooth(1.5,3.7,l)*(out?0:1); smoke.uniforms.power.value=on*smooth(1.8,4.0,l)*(out?.5:1); dust.mesh.visible=dust.uniforms.power.value>.01; smoke.mesh.visible=smoke.uniforms.power.value>.01; fire.intensity=26*smooth(.12,1,u.uHeat.value)*(out?.6:1);
      // Metronoom tikt mee tot het hem te gek wordt.
      const tired=smooth(1.6,2.3,l)*on, pace=Math.min(rate,3.4); met.bend(tired*2.75); met.arm.rotation.z=(1-tired)*.42*(now?Math.sin(t*Math.PI*Math.max(.4,pace)):.0)+(now?0:.38)+tired*.12*Math.sin(t*.9); met.all.position.y=SHELF+.28+shake*.05*Math.abs(Math.sin(t*11)); met.all.rotation.z=-.10*tired;
      // Het blad trilt en krult bij elke slag, en waait ten slotte weg.
      sheets.forEach((m,i)=>{ const p=m.geometry.attributes.position, r=m.userData.rest, f=.02+.10*smooth(1.2,3.9,l)*on+.22*apart, spd=2+6*smooth(1.5,3.7,l)*on; for (let k=0; k<p.count; k++) { const x=r[k*3], y=r[k*3+1], e=(y+3.3)/6.6; p.setZ(k,.16*Math.sin((x/5.3+.5)*Math.PI)+f*(.25+e)*Math.sin(x*1.1+y*.9+t*spd+i)*(t?1:.6)+.6*apart*e*e); } p.needsUpdate=true; m.geometry.computeVertexNormals(); m.position.set((i?1:-1)*(2.7+1.6*apart),3.5+1.2*apart*(1+i),.12+2.2*apart); m.rotation.set(.3*apart,.4*apart*(i?-1:1),(i?-.35:.5)*apart); });
      // Slak: kruipt nieuwsgierig dichterbij en verdwijnt later uit beeld.
      const gone=smooth(1.4,2.4,l)*on; slow.position.set(mix(2.0,9.5,gone)+.10*Math.sin(t*.25)*(1-gone),-.40-1.6*apart,1.12); slow.rotation.set(0,mix(Math.PI+.42,.25,smooth(.0,.35,gone)),0); slow.visible=!out&&apart<.6;

      if (out) { const q=smooth(SPACE,8.5,l), g=.10+.55*q; pieces.forEach(([p,d],i)=>{ const k=R*g*(.55+.6*rnd(i*3))*(1+.04*Math.sin(t*.6+i)); p.position.copy(d).multiplyScalar(k); p.rotation.set(.35*q*(rnd(i)-.5),.35*q*(rnd(i+3)-.5),.35*q*(rnd(i+7)-.5)); }); space.position.y=-1.0-R*(1+g*.55); moon.rotation.y=t*.02; }
      see.used=0; see.turn=.62+.012*Math.sin(t*.13); see.tilt=out?.16:.25;
      if (out) { const e=R*(1.25+.55*smooth(SPACE,8.5,l)), c=space.position; for (let i=0; i<8; i++) see.put(Math.sin(i*tau/8)*e*.8,c.y+Math.cos(i*tau/8)*e,-2.6-Math.sin(i*tau/8)*e*.6); see.put(0,5.2,FOOT); }
      else { const k=smooth(.9,3.9,l)*on*.6+1.5*apart, slim=smooth(.8,.5,see.wide)*(1-.5*apart); see.put(mix(-3.2,-1.7,slim)-k*(1-slim),-.6,.6); see.put(mix(3.1,1.5,slim)+k*(1-slim),-.9,1.4); see.put(mix(-5.0,-3.6,slim)-k*(1-slim),SHELF+3.7+k,BACK-1.6); see.put(mix(4.6,.4,slim)+k*(1-slim),SHELF+3.4+k*1.2,BACK-2); }
    } };
}
