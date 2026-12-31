/* Een tuin met een klein houten huis op een gouden zomermiddag. Alles in meters om de voet van de zonnebloem; de voorkant ligt op +z.
   unit = hoeveel eenheden in beeld één meter is. Zo klopt dezelfde tuin van een mier tot voorbij de wolken. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { join, noise, orb, wire } from '../clay.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { air } from './earthview.js';
import { shadows } from './optics.js';

export const SUN=V(-.66,.36,.62).normalize(), AIR=air(SUN,{ low:[236,212,176],warm:[255,208,132],mid:[150,190,210],top:[58,118,190] });
const mix=(a,b,k)=>a+(b-a)*k;

/* Kleur van de grond op plek p (meters); px = hoeveel meter één beeldpunt is. */
export const SOIL=`float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  vec3 soil(vec2 p,float px){ vec4 a=texture2D(grain,p/520.), b=texture2D(grain,p/60.), c=mix(vec4(.5),texture2D(grain,p/5.3),smoothstep(1.2,.1,px)), d=mix(vec4(.5),texture2D(grain,p/.61),smoothstep(.12,.01,px)), e=mix(vec4(.5),texture2D(grain,p/.083),smoothstep(.016,.001,px)), z=mix(vec4(.5),texture2D(grain,p/.0137),smoothstep(.0008,.0001,px));
    // Akkers: rijp graan, zonnebloemen, gras, met heggen ertussen.
    vec2 w=mat2(.95,.31,-.31,.95)*p/vec2(260.,190.)+(a.rg-.5)*.22; w.x+=.37*floor(w.y); vec2 id=floor(w), f=fract(w); float k=hash(id), edge=min(min(f.x,1.-f.x)*260.,min(f.y,1.-f.y)*190.), rows=mix(.5,.5+.5*sin((k>.5?p.x:p.y)*1.3),smoothstep(3.,.5,px));
    vec3 land=k<.34?hex(226.,186.,92.):k<.5?mix(hex(120.,146.,52.),hex(242.,190.,38.),.45+.4*rows):k<.72?hex(150.,172.,78.):k<.86?hex(204.,180.,104.):hex(104.,138.,62.); land*=.82+.2*b.r+.16*rows; land=mix(hex(66.,98.,46.)*(.6+.7*b.g),land,smoothstep(3.,8.+px,edge+b.g*4.)); land=mix(land,hex(58.,88.,42.)*(.6+.8*b.r),smoothstep(.62,.66,a.g+.14*(b.r-.5)));
    float rv=abs(p.y+880.-190.*sin(p.x*.0016+.4)); land=mix(land,hex(150.,184.,190.),smoothstep(30.+px,28.,rv));
    // Gazon met maaibanen, een grindpad en een bed met zwarte aarde.
    float r=length(p*vec2(1.,.92)+vec2(3.,4.)), mow=smoothstep(-.12,.12,sin(p.x*3.6+p.y*.9)); vec3 lawn=mix(hex(74.,118.,40.),hex(140.,172.,66.),clamp(.26+.18*mow+.45*(c.r-.5)+.5*(b.r-.5)+.5*(d.a-.5)+.35,0.,1.)); land=mix(lawn,land,smoothstep(33.,36.,r));
    float path=abs(p.x+4.9-.28*p.y+.3*sin(p.y*.35))-.62+(c.r-.5)*.3; if (p.y>-11.2) land=mix(land,mix(hex(196.,176.,140.),hex(150.,130.,104.),d.r*.8+e.r*.3),smoothstep(.10,-.04,path)*smoothstep(34.,28.,r));
    float bed=length(p*vec2(.62,1.))-.92+.16*(c.g-.5)+.10*(d.r-.5); vec3 dirt=mix(hex(66.,42.,28.),hex(142.,98.,64.),clamp(.15+.45*d.r+.30*(d.a-.5)+.55*(e.r-.3)+.8*(z.r-.5)+.4*(z.a-.5),0.,1.)); dirt*=1.-.35*smoothstep(.12,.0,z.b)*smoothstep(.0008,.0001,px); land=mix(land,dirt,smoothstep(.05,-.05,bed)); land*=1.-.4*smoothstep(.12,.0,abs(bed-.04)); return land; }`;

/* Gewoon licht en echte schaduw, met de nevel van de middag erover. glsl mag de kleur veranderen; vM is de plek in meters. */
export function sunlit(u,{ options={},glsl='',vert='',head='',key='',lit='',extra={} }={}) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.82,...options }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u,extra);
    s.vertexShader=`uniform float unit, time; uniform vec3 origin; varying vec3 vM, vL; ${head}\n`+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vL=position;\n'+vert).replace('#include <project_vertex>','#include <project_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vM=((modelMatrix*q).xyz-origin)/unit; }');
    s.fragmentShader=`varying vec3 vM, vL;\n${AIR}\n${SOIL}\nuniform float thin;\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${glsl} }`).replace('#include <opaque_fragment>',`${lit}\n{ vec3 cam=(cameraPosition-origin)/unit; outgoingLight=mix(misty(outgoingLight,vM-cam,max(cam.y,0.)),outgoingLight,thin); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'erf'+key; return m;
}
const O=new THREE.Object3D(), C=new THREE.Color();
export function many(parent,geo,mat,spots,cast=false) { // [x,y,z,draai,schaal,hoogte,kleur]
  const m=new THREE.InstancedMesh(geo,mat,spots.length); m.frustumCulled=false; m.castShadow=cast; m.receiveShadow=true;
  spots.forEach(([x,y,z,a,s,h,c],i)=>{ O.position.set(x,y,z); O.rotation.set(0,a,0); O.scale.set(s,h??s,s); O.updateMatrix(); m.setMatrixAt(i,O.matrix); m.setColorAt(i,C.set(c||'#fff')); }); parent.add(m); return m;
}
const flat=(pos,nor,col)=>{ const g=new THREE.BufferGeometry(); for (const [k,v] of [['position',pos],['normal',nor],['color',col]]) g.setAttribute(k,new THREE.Float32BufferAttribute(v,3)); return g; };
const leafy=m=>{ const now=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ now(s,r); s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','normal=normalize(vNormal);'); }; return m; };

/* ---------- grond ---------- */
function floor(parent,u) { // een schijf die aan de rand overgaat in het land van de achtergrond
  const g=new THREE.RingGeometry(.0001,1,96,60), P=g.attributes.position, K=[]; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), r=Math.hypot(x,y), q=62*r**4.2; P.setXYZ(i,x/r*q,y/r*q,0); K.push(1,1,1,1-smooth(38,60,q)); } g.rotateX(-Math.PI/2); g.setAttribute('color',new THREE.Float32BufferAttribute(K,4)); g.deleteAttribute('uv');
  const m=new THREE.Mesh(g,sunlit(u,{ key:'grond',options:{ roughness:1,transparent:true },glsl:'vec2 p=vM.xz; diffuseColor.rgb=soil(p,length(fwidth(p))*.7)*.92;' })); m.receiveShadow=true; m.frustumCulled=false; m.renderOrder=-5; parent.add(m); return m;
}
const bedAt=(x,z)=>Math.hypot(x*.62,z)-.92, pathAt=(x,z)=>Math.abs(x+4.9-.28*z+.3*Math.sin(z*.35))-.62;
export const HOME=[-9.6,-15,.34]; // plek en draaiing van het huis
const inHouse=(x,z,m)=>{ const dx=x-HOME[0], dz=z-HOME[1], c=Math.cos(HOME[2]), s=Math.sin(HOME[2]), a=dx*c-dz*s, b=dx*s+dz*c; return Math.abs(a)<3.4+m&&b>-2.6-m&&b<4.1+m; };
function grass(parent,u) {
  const pos=[], nor=[], rgb=[]; for (let i=0; i<9; i++) { const a=i*2.4, r=.060*Math.sqrt((i+.5)/9), x=Math.sin(a)*r, z=Math.cos(a)*r, h=.045+.045*rnd(i+2), b=a+1.2+rnd(i), lx=x+Math.sin(b)*h*.55, lz=z+Math.cos(b)*h*.55, w=.0048, wx=Math.cos(b)*w, wz=-Math.sin(b)*w, my=h*.6, mx=x+(lx-x)*.35, mz=z+(lz-z)*.35, P=[[x-wx,0,z-wz],[x+wx,0,z+wz],[mx+wx*.8,my,mz+wz*.8],[mx-wx*.8,my,mz-wz*.8],[lx,h,lz]], T=[.5,.5,.95,.95,1.45]; for (const q of [0,1,2,0,2,3,3,2,4]) { pos.push(...P[q]); nor.push(Math.sin(b)*.25,.95,Math.cos(b)*.25); rgb.push(.225*T[q],.36*T[q],.055*T[q]); } }
  const spots=[]; for (let i=0; i<9000&&spots.length<2100; i++) { const q=rnd(i*3+1), r=.9+9.5*q**1.5, a=rnd(i*5+2)*tau, x=Math.sin(a)*r*1.3, z=Math.cos(a)*r; if (bedAt(x,z)<.02||pathAt(x,z)<.05||inHouse(x,z,.1)) continue; const s=(.75+.5*rnd(i+7))*(1+r*.06); spots.push([x,0,z,rnd(i+9)*tau,s,s*(.8+.6*rnd(i+4)),['#ffffff','#f2f6c4','#dcecac','#fff0b4'][i%4]]); }
  return many(parent,flat(pos,nor,rgb),leafy(sunlit(u,{ key:'gras',options:{ side:2 },vert:'{ vec4 f=instanceMatrix*vec4(0.,0.,0.,1.); transformed.xz+=position.y*position.y*2.2*vec2(sin(time*1.7+f.x*1.3+f.z),.5*cos(time*1.3+f.z*1.6)); }' })),spots);
}
function clods(parent,u) { // kluitjes en steentjes in het bed
  const g=new THREE.IcosahedronGeometry(1,1), P=g.attributes.position, col=[]; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), k=.78+.5*noise(x*1.7+4,y*1.7+4,z*1.7+4), t=.5+.35*(y+1)*.5+.3*noise(x*4+9,y*4,z*4); P.setXYZ(i,x*k,y*k*.72,z*k); col.push(.23*t,.125*t,.066*t); } g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.deleteAttribute('uv'); { const N=g.attributes.normal; g.computeVertexNormals(); for (let i=0; i<P.count; i++) { const v=V().fromBufferAttribute(P,i).normalize(); N.setXYZ(i,N.getX(i)*.35+v.x*.65,N.getY(i)*.35+v.y*.65,N.getZ(i)*.35+v.z*.65); } }
  const spots=[]; for (let i=0; i<1500&&spots.length<560; i++) { const near=i%5>0, r=near?.012+.16*rnd(i*3)**1.4:.15+1.2*rnd(i*3), a=rnd(i*7+1)*tau, x=Math.sin(a)*r*(near?1:1.35), z=Math.cos(a)*r; if (bedAt(x,z)>-.03) continue; const s=near?.0007+.0045*rnd(i+5)**2.4*Math.min(1,r*16):.004+.020*rnd(i+5)**3; spots.push([x,s*.10,z,rnd(i+2)*tau,s,s,['#ffffff','#e8d4c0','#ffe9cf','#c9b6a6'][i%4]]); }
  return many(parent,g,sunlit(u,{ key:'kluit',options:{ roughness:1 } }),spots,true);
}

/* ---------- huis ---------- : houten planken, veranda en pannendak; de nok ligt op zes en een halve meter */
export const cottage=()=>bake((g,{ box,plate,rod,disc,ball,group })=>{ const wall='#f1e4c8', line='#d5c4a2', roof='#9c4a3a', trim='#fffaf0', glass='#2c4560', shut='#3f7a78', stone='#94897c';
  box(g,stone,0,.16,0,6.3,.32,5); box(g,wall,0,2.35,0,6,4.1,4.7); for (let i=0; i<21; i++) box(g,line,0,.45+i*.19,0,6.05,.022,4.75);
  for (const s of [-1,1]) { const e=plate(g,wall,[[-2.35,0],[2.35,0],[0,2.0]],.10,0); e.rotation.y=Math.PI/2; e.position.set(s*2.94,4.4,0); }
  for (const s of [-1,1]) { const f=group(g,0,5.42,s*1.27); f.rotation.x=s*.705; box(f,roof,0,.10,0,6.8,.12,3.55); for (let r=0; r<11; r++) { box(f,r%2?'#a8513f':'#8f4234',0,.185,s*(-1.62+r*.32),6.8,.05,.30).rotation.x=s*.10; for (let q=0; q<9; q++) box(f,['#b35c46','#86392e','#a34e3c'][(q*7+r*3)%3],-3.0+q*.75+(r%2)*.2,.20,s*(-1.62+r*.32),.34,.05,.29).rotation.x=s*.10; } }
  box(g,'#7d352b',0,6.50,0,6.9,.12,.24); box(g,'#a65b46',1.7,6.25,-.7,.62,1.15,.62); box(g,stone,1.7,6.86,-.7,.74,.12,.74);
  for (const x of [-3,3]) for (const z of [-2.35,2.35]) box(g,trim,x,2.4,z,.18,4.1,.18); box(g,trim,0,4.36,2.42,6.3,.16,.12);
  const window=(x,y,w,h)=>{ box(g,trim,x,y,2.37,w+.22,h+.22,.10); shine(box(g,glass,x,y,2.42,w,h,.05),.95); for (const s of [-1,1]) for (let i=0; i<3; i++) box(g,i%2?'#e3d3b4':'#f3e7cd',x+s*(w*.47-i*.055),y,2.43,.055,h*.98,.045-.006*(i%2)); box(g,'#f3e7cd',x,y+h*.44,2.43,w*.96,h*.12,.046); box(g,trim,x,y,2.455,.05,h,.03); box(g,trim,x,y+h*.1,2.455,w,.05,.03); box(g,trim,x,y-h/2-.13,2.46,w+.34,.07,.18); for (const s of [-1,1]) { box(g,shut,x+s*(w/2+.32),y,2.40,.36,h+.12,.07); for (let i=0; i<7; i++) box(g,'#326664',x+s*(w/2+.32),y-h*.42+i*h*.14,2.44,.28,.03,.02); } };
  for (const x of [-1.95,0,1.95]) window(x,3.45,.72,1.02); for (const x of [-1.95,1.95]) window(x,1.55,.82,1.20); box(g,trim,0,1.32,2.38,1.16,2.12,.10); shine(box(g,'#a83f36',0,1.28,2.43,.94,1.96,.07),.35); for (const y of [.85,1.72]) box(g,'#8f332c',0,y,2.47,.66,.62,.03); shine(ball(g,'#e8b84a',.36,1.2,2.51,.045),1);
  // Veranda.
  box(g,'#c3ae8a',0,.30,3.15,5.4,.12,1.6); box(g,'#ab9674',0,.12,4.08,1.7,.14,.34); const cap=box(g,roof,0,2.78,3.15,5.8,.11,1.95); cap.rotation.x=.20; box(g,trim,0,2.50,3.92,5.6,.15,.12);
  for (const x of [-2.6,-.95,.95,2.6]) { box(g,trim,x,1.42,3.88,.13,2.15,.13); box(g,trim,x,2.40,3.88,.24,.10,.22); } for (const s of [-1,1]) { box(g,trim,s*1.78,1.08,3.88,1.6,.07,.08); box(g,trim,s*1.78,.50,3.88,1.6,.06,.07); for (let i=0; i<9; i++) box(g,trim,s*(1.05+i*.18),.78,3.88,.045,.58,.045); }
  for (const x of [-2.1,2.1]) { box(g,'#b5653f',x,.52,4.28,.9,.26,.28); }
});
const boxes=()=>{ const L=[]; for (const x of [-2.1,2.1]) for (let i=0; i<84; i++) { const g=i<34, s=g?.055:.036; L.push([orb(x+(rnd(i)-.5)*.92,(g?.66:.72)+.16*rnd(i+4),4.28+(rnd(i+8)-.5)*.34,s,s*(g?.6:.8),s,[rnd(i)-.5,0,rnd(i+1)-.5],5),g?['#5d8a3a','#6f9c44','#4d7a34'][i%3]:['#e2483a','#ee6a5c','#d63a3a'][i%3]]); } return join(L); }; // geraniums aan de veranda

/* ---------- hek, bloemen, gieter ---------- */
const fence=()=>bake((g,{ box,plate })=>{ for (let i=0; i<9; i++) { const p=plate(g,'#f7efe0',[[-.045,.08],[.045,.08],[.045,.86],[0,.96],[-.045,.86]],.025,.004); p.position.set(-1.2+i*.15*2,0,.03); } for (const y of [.30,.70]) box(g,'#eadfca',0,y,0,2.72,.07,.035); box(g,'#f2e8d6',-1.36,.52,-.01,.10,1.06,.10); });
function posy(kind) { // een pluk bloemen van ongeveer een halve meter
  const L=[], G=['#4f7d33','#6b9a42','#3f6a2c'], blade=(a,l,w,up)=>{ const s=Math.sin(a), c=Math.cos(a), pos=[], nor=[], col=[], t=C.set(G[Math.floor(rnd(a*9)*3)]).toArray(), p=(k,q)=>{ const o=Math.sin(Math.PI*(.1+.9*k)**.8)*w*q, r=l*k*.6, y=l*up*k*(1.5-k); return [s*r+c*o,y,c*r-s*o]; }; for (let i=0; i<3; i++) for (const [k,q] of [[i,-1],[i,1],[i+1,1],[i,-1],[i+1,1],[i+1,-1]]) { pos.push(...p(k/3,q)); nor.push(s*.3,.9,c*.3); col.push(...t.map(v=>v*(.6+.6*k/3))); } return flat(pos,nor,col); };
  for (let i=0; i<11; i++) L.push([blade(i*2.4,.42+.16*rnd(i),kind===1?.05:.026,.9)]);
  if (kind===0) for (let i=0; i<9; i++) { const a=i*2.4, r=.05+.15*Math.sqrt(i/9), h=.42+.2*rnd(i), x=Math.sin(a)*r, z=Math.cos(a)*r; L.push([wire([[x*.3,0,z*.3],[x*.7,h*.5,z*.7],[x,h,z]],.005,3,3),G[i%3]]); for (let k=0; k<6; k++) L.push([orb(x,h-.10+k*.034,z,.021-.0018*k,.022,.021-.0018*k,undefined,5),['#7a5cc4','#9a80e0','#6748b0'][(i+k)%3]]); }
  else for (let i=0; i<7; i++) { const a=i*2.4+.4, r=.18*Math.sqrt((i+.3)/7), h=.44+.26*rnd(i+3), x=Math.sin(a)*r, z=Math.cos(a)*r, q=new THREE.Quaternion().setFromEuler(new THREE.Euler(.5+.4*rnd(i),a*.3,0,'YXZ')); L.push([wire([[x*.4,0,z*.4],[x*.6,h*.5,z*.6],[x,h,z]],.006,3,3),G[i%3]]); const g=new THREE.CircleGeometry(.075,16), P=g.attributes.position; for (let k=1; k<P.count; k++) { const s=k%2?1:.62; P.setXYZ(k,P.getX(k)*s,P.getY(k)*s,.014); } g.rotateX(-Math.PI/2).applyQuaternion(q).translate(x,h,z); L.push([g,'#ffffff'],[orb(...V(0,.012,0).applyQuaternion(q).add(V(x,h,z)).toArray(),.021,.014,.021,undefined,6),'#eeb02c']); }
  return join(L);
}
export const can=()=>bake((g,{ lathe,rod,curve,disc })=>{ const Z='#a9b6ba', R='#cdd6d6'; shine(lathe(g,Z,[[0,0],[.105,0],[.108,.012],[.100,.02],[.098,.10],[.101,.105],[.098,.11],[.094,.20],[.098,.208],[.092,.214],[.05,.222],[.0,.222]],40),.6); shine(rod(g,Z,[.08,.06,0],[.31,.25,0],.017),.6); shine(disc(g,R,.322,.262,0,.045,.03,.020,24),.6); g.children.at(-1).rotation.z=-.88; shine(curve(g,R,[[-.095,.05,0],[-.175,.09,0],[-.18,.17,0],[-.092,.20,0]],.009),.6); shine(curve(g,R,[[-.07,.215,0],[-.05,.30,0],[.03,.315,0],[.075,.22,0]],.009),.6); });

/* ---------- bomen ---------- */
function tree(seed,leaves) { // hoogte ongeveer 1
  const L=[[wire([[0,-.03,0],[.01,.2,.01],[-.01,.5,0]],.032,leaves?7:4,leaves?6:2),'#6e523c']], blobs=[[0,.70,0,.27]]; for (let i=0; i<(leaves?9:4); i++) { const a=i*2.4+seed, y=.44+.40*rnd(i+seed), r=.24*(1-Math.abs(y-.62)/.7); blobs.push([Math.sin(a)*r,y,Math.cos(a)*r,.14+.08*rnd(i+seed+4)]); }
  const tone=(y,k)=>C.setRGB(.165,.285,.052).multiplyScalar(.50+.62*smooth(-.8,.8,y)+k); for (const [x,y,z,r] of blobs) { const g=new THREE.SphereGeometry(1,leaves?10:8,leaves?7:5), P=g.attributes.position, col=[]; for (let i=0; i<P.count; i++) { const a=P.getX(i), b=P.getY(i), c=P.getZ(i), k=.78+.42*noise(a*2.6+x*9+9,b*2.6+y*9,c*2.6+z*9+9); P.setXYZ(i,x+a*r*k,y+b*r*.92*k,z+c*r*k); tone(b,k-1.18); col.push(C.r,C.g,C.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.deleteAttribute('uv'); g.computeVertexNormals(); L.push([g]); }
  if (leaves) { const pos=[], nor=[], col=[], v=V(), a=V(), b=V(); for (let i=0; i<leaves; i++) { const [x,y,z,r]=blobs[Math.floor(rnd(i*7+seed)*blobs.length)], h=1-1.8*rnd(i*3+seed), e=rnd(i*5+seed)*tau, s=Math.sqrt(1-h*h), l=.021*(.7+.6*rnd(i+8)); v.set(Math.sin(e)*s,h,Math.cos(e)*s); a.set(rnd(i+1)-.5,rnd(i+2)-.5,rnd(i+4)-.5).cross(v).normalize(); b.copy(v).cross(a).addScaledVector(v,.5*rnd(i+5)).normalize(); const k=.95+.16*rnd(i+3), q=V(x+v.x*r*k,y+v.y*r*.92*k,z+v.z*r*k), w=[q.clone().addScaledVector(a,-l),q.clone().addScaledVector(b,-l*.6),q.clone().addScaledVector(a,l),q.clone().addScaledVector(b,l*.6)]; tone(v.y,.46*(rnd(i+6)-.35)); for (const t of [0,1,2,0,2,3]) { pos.push(...w[t]); nor.push(v.x*.8,v.y*.8+.35,v.z*.8); col.push(C.r*1.3,C.g*1.3,C.b*1.3); } } L.push([flat(pos,nor,col)]); }
  return join(L);
}

let made;
export const pieces=[()=>{ made??={}; made.home??=cottage(); },()=>{ made.trees??=[tree(3,1250),tree(5,0)]; },()=>{ made.posy??=[posy(0),posy(1)]; made.fence??=fence(); made.can??=can(); made.boxes??=boxes(); }];
export function homestead(root,u) {
  for (const f of pieces) f(); const all=new THREE.Group(), near=new THREE.Group(), wide=new THREE.Group(); all.add(near,wide); root.add(all); floor(all,u); grass(near,u); const crumbs=clods(near,u);
  const paint=sunlit(u,{ key:'huis',options:{ roughness:.8 },glsl:'vec4 a=texture2D(grain,vL.xy*.37+vL.z*.21), b=texture2D(grain,vL.zy*1.3+vL.x*.7); diffuseColor.rgb*=.84+.20*a.r+.16*b.a;' }), home=new THREE.Mesh(made.home,paint), pots=new THREE.Mesh(made.boxes,paint); home.castShadow=home.receiveShadow=true; home.add(pots); home.position.set(HOME[0],0,HOME[1]); home.rotation.y=HOME[2]; wide.add(home);
  const leaf=leafy(sunlit(u,{ key:'loof',options:{ roughness:1,side:2 },glsl:'if (vColor.g>vColor.r*1.2) { float g=texture2D(grain,vL.xz*3.1+vL.y*vec2(2.7,1.5)).a*.6+texture2D(grain,vL.xy*7.+vL.z).a*.4; diffuseColor.rgb*=.50+1.9*g*g; }' }));
  many(wide,made.trees[0],leaf,[[8.6,-15,6.4],[14.8,-10.5,5.4],[-20,-12,7.4],[2.2,-27,7.2],[-2.4,-19,7.0],[21,-10,6.2],[-22,-7,6.6],[-11,-22,8.0]].map(([x,z,s],i)=>[x,0,z,i*1.7,s,s*(.92+.16*rnd(i))]),true);
  const far=[]; for (let i=0; i<2600&&far.length<100; i++) { const a=rnd(i*3+2)*tau, r=72+870*rnd(i*5+3)**1.6, x=Math.sin(a)*r, z=Math.cos(a)*r; if (noise(x*.013+40,3,z*.013+40)<.52) continue; const s=6+4*rnd(i+4); far.push([x,-.2,z,rnd(i)*tau,s*1.1,s,['#ffffff','#e6f0c0','#fff2c8'][i%3]]); } many(wide,made.trees[1],leaf,far);
  const rails=[]; for (let i=0; i<15; i++) rails.push([-1.1+i*2.72,0,-4.6-.0*i,0,1]); many(wide,made.fence,paint,rails,true);
  const beds=[[],[]]; for (let i=0; i<34; i++) { const x=-1.6+11*rnd(i*3+1), z=-4.05+.75*(rnd(i*5+2)-.5), k=rnd(i+3)<.45?0:1, s=.85+.5*rnd(i+6); beds[k].push([x,0,z,rnd(i+2)*tau,s,s*(.9+.3*rnd(i+8)),k?['#ffffff','#ffd2de','#f59ab8','#fff3c4','#f0785a'][i%5]:'#ffffff']); }
  beds.forEach((spots,k)=>{ const m=leafy(sunlit(u,{ key:'bloem'+k,options:{ side:2,roughness:.7 },vert:'transformed.x+=position.y*position.y*.10*sin(time*1.5+instanceMatrix[3].x*2.);' })); if (k) { const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n if (min(color.r,min(color.g,color.b))<.9) vColor.rgb=color.rgb;'); }; } many(near,made.posy[k],m,spots); });
  const zinc=new THREE.Mesh(made.can,sunlit(u,{ key:'zink',options:{ roughness:.42 },glsl:'diffuseColor.rgb*=.78+.4*texture2D(grain,vL.xy*4.+vL.z*3.).r;',lit:'{ vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix); outgoingLight+=mix(hex(116.,120.,72.),heaven(r,max(r.y,0.))*1.1,smoothstep(-.1,.1,r.y))*.34; }' })); zinc.position.set(.52,.0,-.12); zinc.rotation.y=2.5; zinc.castShadow=zinc.receiveShadow=true; near.add(zinc);
  return { all,near,wide,crumbs,leaf };
}
