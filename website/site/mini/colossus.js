/* Buiten, voor wie het heel lang laat duren: een smiley zo groot als een berg, en daarna de maan boven hetzelfde dal.
   De beitel gaat steeds dieper; steigers en lampjes laten zien hoe groot het is. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { noise } from '../clay.js';
import { bake } from '../craft.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { smooth } from './diorama.js';
import { HEX, dome, grit } from './optics.js';

const NIGHT=6.95, mix=(a,b,k)=>a+(b-a)*k, FX=.2, FY=5.0, FR=2.75;
const SKY=`uniform float uNight, uTime; uniform sampler2D uGrit; ${HEX}
  vec3 heaven(vec3 d){ float h=max(d.y,0.), s=clamp(.5-.75*d.x,0.,1.); vec3 c=mix(hex(246.,150.,120.),hex(255.,196.,120.),s); c=mix(c,mix(hex(150.,92.,150.),hex(232.,128.,120.),s),smoothstep(.02,.20,h)); c=mix(c,hex(66.,72.,150.),smoothstep(.14,.48,h)); c=mix(c,hex(28.,40.,104.),smoothstep(.4,.95,h));
    vec2 q=vec2(atan(d.x,-d.z)*.35,h*1.5); float w=texture2D(uGrit,q+uTime*.0006).r*.6+texture2D(uGrit,q*vec2(2.2,3.)).g*.4; c=mix(c,mix(hex(255.,176.,140.),hex(255.,220.,170.),s),smoothstep(.48,.70,w)*smoothstep(.02,.10,h)*smoothstep(.62,.2,h)*.6*(1.-uNight));
    vec3 n=mix(hex(44.,58.,128.),hex(14.,20.,66.),smoothstep(0.,.42,h)); n=mix(n,hex(6.,8.,34.),smoothstep(.35,.9,h)); vec2 g=vec2(atan(d.x,-d.z),d.y)*42., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), e=fract(b*91.7);
    n+=vec3(.95,.95,1.)*smoothstep(.09,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.4+b*b))*step(.72,b)*smoothstep(.05,.3,h)*(.7+.3*sin(uTime*1.3+b*60.)); n+=hex(120.,130.,190.)*smoothstep(.5,.8,w)*.10; return mix(c,n,uNight); }\n`;

// Hoe diep ogen en mond liggen: 0 = glad, 1 = bodem. x en y in stralen van het gezicht.
function groove(x,y) {
  const eye=s=>1-smooth(.62,1.12,Math.hypot((x-s*.33)/.105,(y-.24)/.20)), a=Math.atan2(x,-(y-.08)), r=Math.hypot(x,y-.08), wide=.062*(1-.45*Math.abs(a)/1.1);
  return Math.max(eye(-1),eye(1),(1-smooth(wide*.55,wide*1.45,Math.abs(r-.62)))*(1-smooth(1.02,1.12,Math.abs(a))));
}
const ridge=(x,y,s,n0=4)=>{ let v=0, a=1, f=1; for (let i=0; i<n0; i++) { const n=noise(x*f+s,y*f+s*1.7,s+i*5); v+=a*(1-Math.abs(n*2-1)); a*=.5; f*=2.1; } return v/1.9; };

/* ---------- de berg ---------- */
function massif() {
  const A=210, B=150, n=(A+1)*(B+1), rock=new Float32Array(n), face=new Float32Array(n), mask=new Float32Array(n), cut=new Float32Array(n), pos=new Float32Array(n*3), rgb=new Float32Array(n*3), idx=[];
  const top=x=>3.1+4.9*Math.exp(-(((x-FX)/4.1)**2))+1.5*Math.exp(-(((x+7.6)/2.4)**2))+1.1*Math.exp(-(((x-8.2)/2.8)**2))+.9*(ridge(x*.35,2,4)-.6)+.35*(ridge(x*1.4,7,2)-.5);
  for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const p=j*(A+1)+i, x=(i/A*2-1)*13, v=j/B, y=-.4+(top(x)+.4)*v, d=Math.hypot(x-FX,y-FY)/FR, q=ridge(x*.42+.3*y,y*.26,3,3), z=-3.4-2.6*v**1.4-.10*Math.abs(x)+2.0*(q-.55)+.5*(ridge(x*1.3,y*1.0,8,2)-.5)-1.6*smooth(.86,1,v);
    pos.set([x,y,z],p*3); rock[p]=z; const near=1-smooth(.93,1.05,d); mask[p]=near; face[p]=-3.9+Math.sqrt(Math.max(0,1-d*d))*2.0-(d>.9?.5*smooth(.9,1.05,d):0); cut[p]=d<1?groove((x-FX)/FR,(y-FY)/FR):0; if (i<A&&j<B) idx.push(p,p+1,p+A+1,p+1,p+A+2,p+A+1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('color',new THREE.BufferAttribute(rgb,3)); g.setIndex(idx); const N=[]; for (let p=0; p<n; p++) N.push(noise(pos[p*3]*3,pos[p*3+1]*3,5)); const c=new THREE.Color(), stone=new THREE.Color('#a8979a'), dark=new THREE.Color('#6c647c'), fresh=new THREE.Color('#f2dcbc'), gold=new THREE.Color('#ffc21e'), pit=new THREE.Color('#2a2130'), snow=new THREE.Color('#fbf4f4');
  return { geo:g,carve(k,gild) { for (let p=0; p<n; p++) { const m=mask[p], y=pos[p*3+1]; if (m) { const z=mix(rock[p],face[p]+(1-k)*.55*(N[p]-.5),m*smooth(-.05,.55,k)); pos[p*3+2]=z-cut[p]*(.25+.60*k); } } g.computeVertexNormals(); const Q=g.attributes.normal;
    for (let p=0; p<n; p++) { const m=mask[p], y=pos[p*3+1]; c.copy(dark).lerp(stone,.25+.75*N[p]); c.lerp(snow,(1-m)*smooth(.30,.62,Q.getY(p)+.05*(y-3.5)+.25*(N[p]-.5))); if (m) { c.lerp(fresh,m*k*.85); c.lerp(gold,m*gild); c.lerp(pit,smooth(.35,.9,cut[p])*(.55+.4*k)); } rgb.set([c.r,c.g,c.b],p*3); } for (const a of ['position','color']) g.attributes[a].needsUpdate=true; } };
}
const granite=()=>{ const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.93 }); m.onBeforeCompile=s=>{ s.uniforms.grit={ value:grit() }; s.vertexShader='varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;'); s.fragmentShader='varying vec3 vAt; uniform sampler2D grit; float bump;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n { vec2 p=vAt.xy+vAt.z*vec2(.6,.3); bump=texture2D(grit,p*vec2(.11,.06)).r*.6+texture2D(grit,p*vec2(.42,.27)).g*.4; diffuseColor.rgb*=.62+.76*bump; }').replace('#include <normal_fragment_maps>','{ vec3 a=dFdx(vViewPosition),b=dFdy(vViewPosition),r1=cross(b,normal),r2=cross(normal,a); float d=dot(a,r1); vec3 g=sign(d)*(dFdx(bump)*r1+dFdy(bump)*r2); normal=normalize(abs(d)*normal+g*.55); }'); }; return m; };
// Steigers langs het gezicht, met planken en lampjes.
const LAMPS=[]; const scaffold=()=>bake((g,{ rod,box })=>{ const tower=(x,y0,z,w,h)=>{ const n=Math.round(h/.42); for (const a of [-w/2,w/2]) for (const b of [0,-.3]) rod(g,'#8a6a4a',[x+a,y0,z+b],[x+a,y0+n*.42,z+b],.018); for (let i=1; i<=n; i++) { box(g,'#c89a62',x,y0+i*.42,z-.15,w+.08,.03,.34); rod(g,'#8a6a4a',[x-w/2,y0+(i-1)*.42,z],[x+w/2,y0+i*.42,z],.012); if (i%2) LAMPS.push(x+(i%4===1?-w/2:w/2),y0+i*.42+.14,z+.06); } };
  tower(FX+2.05,1.9,-1.75,.9,3.4); tower(FX-2.25,1.6,-1.9,.7,2.2); for (const [x,y,z,s] of [[FX+.9,7.55,-5.6,1],[FX-1.6,6.75,-5.4,-1]]) { rod(g,'#d9823a',[x,y-.6,z],[x,y+1.0,z],.035); rod(g,'#d9823a',[x-s*.5,y+.9,z],[x+s*1.7,y+1.05,z+.9],.026); rod(g,'#d9823a',[x,y+1.3,z],[x+s*1.6,y+1.05,z+.85],.010); rod(g,'#6a5a5a',[x+s*1.55,y+1.03,z+.82],[x+s*1.55,y+.35,z+.82],.008); box(g,'#c89a62',x+s*1.55,y+.28,z+.82,.22,.14,.18); LAMPS.push(x,y+1.42,z); } });

/* ---------- de maan ---------- */
function moon() {
  const g=new THREE.SphereGeometry(1,280,190).rotateY(-Math.PI/2), P=g.attributes.position, n=P.count, base=P.array.slice(), rough=new Float32Array(n), sea=new Float32Array(n), rgb=new Float32Array(n*3), v=V(), pits=Array.from({ length:70 },(_,i)=>{ const h=1-2*rnd(i*3+1), a=rnd(i*5+2)*6.283, q=Math.sqrt(1-h*h); return [V(Math.sin(a)*q,h,Math.cos(a)*q),.05+.15*rnd(i*7+3)**2.6]; });
  for (let i=0; i<n; i++) { v.fromBufferAttribute(P,i); let r=.010*(noise(v.x*7+9,v.y*7+9,v.z*7+9)-.5), glow=0; for (const [c,s] of pits) { const d=Math.acos(clamp(v.dot(c),-1,1))/s; if (d<1.5) { r+=s*(d<1?-.16*(1-d*d)+.05*d**6:.05*(1-smooth(1,1.5,d))); glow+=d>.8?.25*(1-smooth(.8,1.5,d)):0; } } rough[i]=r; sea[i]=smooth(.50,.66,noise(v.x*2.2+4,v.y*2.2+7,v.z*2.2+2))-glow; }
  g.setAttribute('color',new THREE.BufferAttribute(rgb,3)); const c=new THREE.Color(), pale=new THREE.Color('#e9e2d2'), mare=new THREE.Color('#a29da6'), gold=new THREE.Color('#ffcf3c');
  const carved={ value:0 }; return { geo:g,carved,carve(k,gild) { carved.value=k; for (let i=0; i<n; i++) { const m=1+rough[i]*(1-.75*k*(base[i*3+2]>0?1:0)); for (let a=0; a<3; a++) P.array[i*3+a]=base[i*3+a]*m; c.copy(pale).lerp(mare,clamp(sea[i])*(1-.6*k)*.8).lerp(gold,gild); rgb.set([c.r,c.g,c.b],i*3); } P.needsUpdate=g.attributes.color.needsUpdate=true; g.computeVertexNormals(); } };
}

/* ---------- het dal ---------- */
const floorAt=(x,z)=>{ const far=Math.max(0,-z-1); return -.6+.75*(noise(x*.35,1,z*.4)-.5)+.012*x*x*(z<4?1:.3)-.10*Math.max(0,z-3)+.02*far*far; };
const pine=()=>{ const g=bake((g,{ disc })=>{ disc(g,'#4a3226',0,.10,0,.035,.22,.03,6); for (let i=0; i<4; i++) disc(g,['#1f4038','#28503f','#326048','#3c6c50'][i],0,.28+i*.20,0,.27-i*.055,.30,.02,8); }); return g; };
const house=()=>bake((g,{ box,plate })=>{ box(g,'#d8b894',0,.10,0,.34,.24,.26); const r=plate(g,'#5d3438',[[-.21,.20],[0,.40],[.21,.20]],.30,.006); r.position.z=0; box(g,'#7a4a40',.09,.40,.04,.05,.14,.05); });

export function colossus(root,kit) {
  const all=kit.group(root); all.visible=false; let made;
  function build() {
    const u={ uNight:{ value:0 },uTime:{ value:0 },uGrit:{ value:grit() } }, skin=matte({ roughness:.85 }), sky=dome(all,SKY,u), peak=massif(), hill=kit.mesh(all,peak.geo,granite()); hill.castShadow=hill.receiveShadow=true;
    const pos=[], rgb=[], idx=[], c=new THREE.Color(), A=70, B=46; for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const x=(i/A*2-1)*15, z=9-15*j/B; pos.push(x,floorAt(x,z),z); c.set('#4a5a3e').lerp(new THREE.Color('#8a7a4e'),smooth(.35,.7,noise(x*.6,3,z*.7))); rgb.push(c.r,c.g,c.b); if (i<A&&j<B) { const p=j*(A+1)+i; idx.push(p,p+1,p+A+1,p+1,p+A+2,p+A+1); } } const land=new THREE.BufferGeometry(); land.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); land.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3)); land.setIndex(idx); land.computeVertexNormals(); const soil=kit.mesh(all,land,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95 })); soil.receiveShadow=true;
    const homes=[]; for (let i=0; i<60&&homes.length<17; i++) { const x=-.6+(rnd(i*3+1)*2-1)*2.9, z=2.2+(rnd(i*5+2)*2-1)*1.6; if (homes.some(([a,b])=>Math.hypot(a-x,b-z)<.48)) continue; homes.push([x,z,rnd(i*7)*1.2-.6]); }
    const trees=[]; for (let i=0; i<6000&&trees.length<1250; i++) { const x=(rnd(i*3+7)*2-1)*13, z=7.4-10.4*rnd(i*5+9); if (homes.some(([a,b])=>Math.hypot(a-x,b-z)<.42)||Math.abs(x+.6)<2.6&&Math.abs(z-2.2)<1.6&&rnd(i)<.8||noise(x*.5,8,z*.5)<.36) continue; trees.push([x,z,.36+.42*rnd(i*9)]); }
    const wood=kit.batch(all,pine(),skin,trees.length); wood.update(trees.length,(o,i)=>{ const [x,z,s]=trees[i]; o.position.set(x,floorAt(x,z)-.04,z); o.scale.set(s*.9,s*1.15,s*.9); o.rotation.y=i; return ['#ffffff','#d8e8d8','#f4ecd0'][i%3]; }); const town=kit.batch(all,house(),skin,homes.length); town.update(homes.length,(o,i)=>{ const [x,z,a]=homes[i]; o.position.set(x,floorAt(x,z),z); o.rotation.y=a; o.scale.setScalar(.85); return ['#ffffff','#ffe6d0','#f0f0ff'][i%3]; }); wood.mesh.castShadow=town.mesh.castShadow=true;
    const w=new THREE.BufferGeometry(), wp=[]; homes.forEach(([x,z,a],i)=>{ for (const [dx,dy,dz,q] of [[-.09,.13,.17,0],[.09,.13,.17,0],[.215,.13,.02,1]]) { if (rnd(i*3+dx*50)<.18) continue; const C=Math.cos(a), S=Math.sin(a), y=floorAt(x,z)+dy*.85, p=(s,t)=>{ const lx=q?dx:dx+s*.038, lz=q?dz+s*.038:dz; return [x+(lx*C+lz*S)*.85,y+t*.036,z+(-lx*S+lz*C)*.85]; }; const [e,f,g,h]=[p(-1,-1),p(1,-1),p(1,1),p(-1,1)]; wp.push(...e,...f,...g,...e,...g,...h); } }); w.setAttribute('position',new THREE.Float32BufferAttribute(wp,3)); const panes=kit.mesh(all,w,new THREE.MeshBasicMaterial({ color:'#ffc870',side:2 }));
    const work=kit.mesh(all,scaffold(),skin); work.castShadow=true; const glow=glowTexture(), pts=new THREE.BufferGeometry(); pts.setAttribute('position',new THREE.Float32BufferAttribute(LAMPS,3)); const lamps=new THREE.Points(pts,new THREE.PointsMaterial({ map:glow,color:'#ffb45a',size:.55,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending })); all.add(lamps);
    // Nevel in het dal, tussen berg en dorp.
    const haze=new THREE.MeshBasicMaterial({ map:glow,color:'#f0a890',transparent:true,opacity:.34,depthWrite:false }), mist=[[-6,.9,-1.6,13,2.6],[4.5,.7,-1.2,14,2.3],[0,.4,-.6,16,1.7]].map(([x,y,z,a,b])=>{ const m=kit.mesh(all,new THREE.PlaneGeometry(a,b),haze,x,y,z); m.renderOrder=3; return m; });
    // Nacht: een lage kam, met de maan erachter.
    const crest=[], ci=[]; for (const [k,z,h,f] of [[0,-11,2.6,.23],[1,-8,1.6,.34]]) for (let i=0; i<=120; i++) { const x=(i/120*2-1)*26, p=crest.length/3, y=h*(.35+.9*ridge(x*f,3+k*4,6)); crest.push(x,-2,z,x,y,z); if (i<120) ci.push(p,p+2,p+1,p+2,p+3,p+1); } const cg=new THREE.BufferGeometry(); cg.setAttribute('position',new THREE.Float32BufferAttribute(crest,3)); cg.setAttribute('color',new THREE.Float32BufferAttribute(crest.map((_,i)=>(Math.floor(i/3)<242?[.075,.10,.27]:[.035,.05,.14])[i%3]),3)); cg.setIndex(ci); const range=kit.mesh(all,cg,new THREE.MeshBasicMaterial({ vertexColors:true }));
    const orb=moon(), ball=kit.mesh(all,orb.geo,new THREE.ShaderMaterial({ vertexColors:true,uniforms:{ carved:orb.carved },vertexShader:'varying vec3 c, n, v, o; void main(){ c=color; o=position; n=normal; vec4 p=modelViewMatrix*vec4(position,1.); v=-normalize(p.xyz); gl_Position=projectionMatrix*p; }',fragmentShader:`varying vec3 c, n, v, o; uniform float carved; uniform mat3 normalMatrix;
      // Dezelfde ogen en mond als bij de berg, maar per beeldpunt, zodat de randen strak blijven.
      float groove(vec2 p){ float e=1.-smoothstep(.55,1.15,length((vec2(abs(p.x),p.y)-vec2(.33,.24))/vec2(.105,.20))); vec2 m=p-vec2(0.,.08); float a=abs(atan(m.x,-m.y)), w=.066*(1.-.45*a/1.1); return max(e,(1.-smoothstep(w*.35,w*1.6,abs(length(m)-.62)))*(1.-smoothstep(1.0,1.14,a))); }
      void main(){ float d=.006, on=step(0.,o.z), h=groove(o.xy)*on; vec2 s=vec2(groove(o.xy+vec2(d,0.))-groove(o.xy-vec2(d,0.)),groove(o.xy+vec2(0.,d))-groove(o.xy-vec2(0.,d)))/(2.*d)*on; vec3 q=normalize(normalMatrix*normalize(normalize(n)+vec3(s,0.)*(.030+.085*carved))); float l=dot(q,normalize(vec3(-.52,.50,.70))), k=smoothstep(-.35,.95,l); vec3 r=mix(c,c*vec3(.34,.24,.20),h*(.30+.55*carved))*mix(vec3(.34,.27,.40),vec3(1.12,1.06,.92),k)+vec3(1.,.72,.36)*pow(1.-max(0.,dot(q,v)),3.)*.35; gl_FragColor=vec4(r,1.);
#include <colorspace_fragment>
}` }),.3,6.0,-13); ball.scale.setScalar(4.6); const aura=new THREE.Sprite(new THREE.SpriteMaterial({ map:glow,color:'#ffdf9a',transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending })); aura.position.set(.3,6.0,-14.5); aura.scale.setScalar(21); all.add(aura);
    return made={ u,peak,hill,work,lamps,mist,haze,range,orb,ball,aura,panes,wood,town,was:'' };
  }
  return { group:all,update(L,t,dt,{ hemi,sun,rim },see) {
    const m=made??build(), night=L>NIGHT; m.u.uTime.value=t; m.u.uNight.value=night?1:0; const k=night?smooth(NIGHT-1.1,8.5,L):smooth(4.1,6.4,L), key=(night?'n':'d')+k.toFixed(3);
    if (key!==m.was) { m.was=key; for (const q of [m.hill,m.work,m.lamps]) q.visible=!night; for (const q of [m.range,m.ball,m.aura]) q.visible=night; if (night) m.orb.carve(k,.85*smooth(7.4,8.9,L)); else m.peak.carve(k,.9*smooth(5.5,6.8,L)); m.work.visible=m.lamps.visible=!night&&L<6.75; m.haze.color.set(night?'#5a6ab8':'#f0a890'); m.haze.opacity=night?.30:.34; }
    // Laag avondlicht van links, of maanlicht van achter.
    hemi.color.set(night?'#8296e8':'#b9b4f0'); hemi.groundColor.set(night?'#141a3c':'#7a5a58'); hemi.intensity=night?.62:1.05; sun.color.set(night?'#8fa2f0':'#ffbe80'); sun.intensity=night?.55:4.6; sun.position.set(...(night?[-5,9,7]:[-9,7.5,12])); rim.color.set(night?'#ffe4a8':'#8fa0ff'); rim.intensity=night?1.5:.7; rim.position.set(night?1:7,night?6:4,night?-9:-3); sun.castShadow=!night;
    if (!night) { sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.001; sun.shadow.normalBias=.14; Object.assign(sun.shadow.camera,{ left:-12,right:12,top:11,bottom:-9,near:1,far:40 }); sun.shadow.camera.updateProjectionMatrix(); }
    m.panes.material.color.setScalar(1).multiply(new THREE.Color(night?'#ffc870':'#ffb45c')); m.ball.rotation.y=.05*Math.sin(t*.12); m.ball.rotation.z=.03*Math.sin(t*.17); m.mist.forEach((q,i)=>{ q.position.x=[-6,4.5,0][i]+.6*Math.sin(t*.07+i*2); });
    see.turn=.05+.03*Math.sin(t*.09); see.tilt=night?.0:.05; if (night) { see.put(-4.6,1,-13); see.put(5.2,1,-13); see.put(0,11.2,-13); see.put(0,-1.0,4.5); } else { see.put(-3.6,1,-2); see.put(4.0,1,-2); see.put(0,9.0,-4); see.put(0,-.8,4.5); }
  } };
}
