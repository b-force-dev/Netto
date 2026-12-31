/* Een baai aan een bebost eiland, heel vroeg in de ochtend. Meters; het water ligt op y = 0, de kijker staat op het strand en kijkt naar -z.
   Verder de spullen op het strand: kisten, vaten, ketels en balen stof. */
import * as THREE from 'three';
import { join, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { HEX, dome, grit } from './optics.js';
import { tree } from './farmstead.js';

export const SUN=V(-.86,.33,.16).normalize();
const mix=(a,b,k)=>a+(b-a)*k;
export const HEAVEN=`uniform sampler2D uGrit; uniform vec3 uSun; uniform float uTime; ${HEX}
  vec3 heaven(vec3 d){ float h=max(d.y,0.), west=smoothstep(.75,-.85,d.x);
    vec3 c=mix(hex(236.,206.,186.),hex(255.,222.,160.),west); c=mix(c,mix(hex(176.,194.,214.),hex(238.,206.,170.),west),smoothstep(.02,.15,h)); c=mix(c,mix(hex(104.,160.,212.),hex(140.,176.,208.),west),smoothstep(.10,.36,h)); c=mix(c,hex(58.,118.,186.),smoothstep(.30,.80,h));
    vec2 u=d.xz/(d.y+.22)+vec2(uTime*.0012,0.); float a=texture2D(uGrit,u*vec2(.070,.115)).r*.62+texture2D(uGrit,u*vec2(.19,.30)+.4).g*.38, b=texture2D(uGrit,(u+vec2(-.16,.05))*vec2(.070,.115)).r*.62+texture2D(uGrit,(u+vec2(-.16,.05))*vec2(.19,.30)+.4).g*.38; float w=smoothstep(.50,.70,a)*smoothstep(.015,.10,h);
    c=mix(c,mix(hex(196.,176.,190.),hex(255.,238.,212.),clamp(.62+(a-b)*5.5,0.,1.)),w*.85); c+=hex(255.,200.,120.)*pow(max(0.,dot(d,uSun)),5.)*.22; return c; }\n`;

/* ---------- land ---------- */
// Hoe ver landinwaarts: voor de voeten het strand, rechts loopt de kust naar achteren, en achter de baai ligt het beboste eiland.
export const inland=(x,z)=>{ const wob=2.2*(noise(x*.11+3,1,z*.11)-.5)+.7*(noise(x*.5,4,z*.5)-.5), front=z+7.4+.25*x*(x<0?1:0)*.6+wob*.6, side=(x-(9.5+(-z-8)*.17))*.95+wob*2, back=(-z-96-.10*Math.max(0,-x)*1.2)*.9+wob*5; return Math.max(z>-12?front:-1e3,side,x>-190?back:-1e3); };
export const ground=(x,z)=>{ const f=inland(x,z); if (f<0) return Math.max(-1.6,f*.16); const beach=1.15*(1-Math.exp(-f*.105)), hill=smooth(9,90,f)*(13+16*noise(x*.017+5,2,z*.017)+5*noise(x*.05,6,z*.05)); return beach+hill*smooth(-2,-26,z)+.05*noise(x*1.1,3,z*1.1); };
function land() {
  const zs=[7], xs=[]; for (let z=7,s=.16; z>-420; s*=1.034) { z-=s; zs.push(z); } for (let i=0; i<=150; i++) { const t=i/150*2-1; xs.push(t); }
  const pos=[], tint=[], idx=[], c=new THREE.Color(), d=new THREE.Color(), n=xs.length; zs.forEach((z,j)=>{ const half=9+.95*(7-z); xs.forEach((t,i)=>{ const x=half*(.45*t+.55*t*t*t), y=ground(x,z), f=inland(x,z), k=noise(x*.6,2,z*.6);
    c.set('#cfae7a').lerp(d.set('#e6cc9a'),smooth(.3,3,f)*(.4+.6*k)).lerp(d.set('#8d7048'),smooth(1.1,-.3,f)*.75).lerp(d.set('#7d8f45'),smooth(8,13,f+5*(k-.5))*smooth(-3,-8,z)).lerp(d.set('#33492a'),smooth(14,26,f)*smooth(-3,-8,z)); pos.push(x,y,z); tint.push(c.r,c.g,c.b); if (i<n-1&&j<zs.length-1) { const a=j*n+i, b=a+n; idx.push(a,a+1,b,a+1,b+1,b); } }); });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const clump=(s)=>{ const g=new THREE.SphereGeometry(1,10,7), list=[]; for (let k=0; k<4; k++) { const q=g.clone(), P=q.attributes.position, tint=[], a=k*2.2+s, r=k?1.12:0, big=k?.78+.22*rnd(k+s):1.0; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), b=big*(1+.9*(noise(x*2.6+k*5,y*2.6+s,z*2.6)-.5)+.6*(noise(x*6,y*6+k,z*6)-.5)); P.setXYZ(i,Math.sin(a)*r+x*b*1.1,2.5+(k?-.35-.8*(k%2):1.0)+y*b*1.0,Math.cos(a)*r+z*b*1.1); const l=(.16+.84*clamp(y*.7+.45)**1.4)*(.7+.6*(b-.5)); tint.push(.088*l,.215*l,.050*l); } q.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); const N=q.attributes.normal, own=N.array.slice(); q.computeVertexNormals(); for (let i=0; i<own.length; i++) N.array[i]=N.array[i]*.35+own[i]*.65; list.push([q,null]); } return join(list); };

export function shore(parent,u) {
  dome(parent,HEAVEN,u); const o=new THREE.Object3D(), c=new THREE.Color();
  const soil=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.96 }); soil.onBeforeCompile=s=>{ s.uniforms.uGrit={ value:grit() }; s.uniforms.uHill=u.uHill; s.vertexShader='varying vec3 vW; uniform vec3 uHill;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position; transformed.y=mix(transformed.y,min(transformed.y,.6),smoothstep(uHill.z+.01,uHill.z*.86,distance(position.xz,uHill.xy)));');
    s.fragmentShader='uniform sampler2D uGrit; varying vec3 vW;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\nfloat close=smoothstep(26.,4.,-vW.z); vec4 a=texture2D(uGrit,vW.xz*.23), b=texture2D(uGrit,vW.xz*1.3), d=texture2D(uGrit,vW.xz*.05); diffuseColor.rgb*=.80+.28*d.r+.30*(a.g-.5)+close*(.30*(b.r-.5)+.24*(b.a-.5)); float wet=smoothstep(.34,.02,vW.y+.10*(a.r-.5)); diffuseColor.rgb*=1.-.42*wet;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.96,.42,wet);'); };
  const beach=new THREE.Mesh(land(),soil); beach.receiveShadow=true; beach.frustumCulled=false; parent.add(beach);
  const leaf=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95 }); leaf.onBeforeCompile=s=>{ s.uniforms.uGrit={ value:grit() }; s.uniforms.uHill=u.uHill; s.vertexShader='varying vec3 vL; uniform vec3 uHill;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=(instanceMatrix*vec4(position,1.)).xyz; if (distance(instanceMatrix[3].xz,uHill.xy)<uHill.z) transformed*=0.;'); s.fragmentShader='uniform sampler2D uGrit; varying vec3 vL;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec4 a=texture2D(uGrit,vL.xy*.21+vL.z*.07), b=texture2D(uGrit,vL.zy*.33+vL.x*.11); diffuseColor.rgb*=mix(1.,.30+1.55*smoothstep(.36,.66,a.g*.5+b.r*.5)+.45*(a.a-.5),smoothstep(330.,60.,-vL.z));')
    // Bladrand: rafelig aan de omtrek, bobbelig in het licht.
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nvec2 lp=vec2(vL.x+vL.z*.6,vL.y+vL.z*.15); vec4 e=texture2D(uGrit,lp*.17), f=texture2D(uGrit,lp*.43+.3); float ragged=e.g*.55+f.r*.45, face=abs(dot(normal,normalize(vViewPosition))); if (face<.80*smoothstep(.40,.60,ragged)) discard; normal=normalize(normal+(viewMatrix*vec4(f.r-.5,e.g-.5,f.g-.5,0.)).xyz*2.6);'); };
  const many=(g,list,mat=leaf,cast=false)=>{ const m=new THREE.InstancedMesh(g,mat,list.length); list.forEach(([x,y,z,s,r,hue],i)=>{ o.position.set(x,y,z); o.rotation.set(0,r*tau,0); o.scale.set(s,s*(.85+.35*((r*7.3)%1)),s); o.updateMatrix(); m.setMatrixAt(i,o.matrix); m.setColorAt(i,hue?c.set(hue):c.setRGB(...(k=>[k*(.85+.55*((r*5.1)%1)),k,k*(.7+.4*((r*3.3)%1))])(.8+.5*((r*13.7)%1)))); }); m.frustumCulled=false; m.castShadow=m.receiveShadow=cast; parent.add(m); return m; };
  // Bos: groot en los langs de kust, dicht op de heuvel.
  const near=[], far=[]; for (let i=0; i<9000&&far.length<1000; i++) { const z=-14-172*rnd(i*1.7)**1.15, x=(rnd(i*2.9)-.42)*(30+-z*1.5), f=inland(x,z); if (f<8.5+3*rnd(i)) continue; const y=ground(x,z)-.2, r=rnd(i*4.3); if (z>-62&&near.length<34) { if (near.some(q=>(q[0]-x)**2+(q[2]-z)**2<9)) continue; near.push([x,y,z,1.7+1.0*rnd(i*6),r]); } else if (z<-40) far.push([x,y,z,(1.15+1.25*rnd(i*6)**2)*(1+Math.min(.6,-z/500)),r]); }
  many(tree(4,1.15,13),near,leaf,true); many(clump(2),far.filter((_,i)=>i%2)); many(clump(7),far.filter((_,i)=>!(i%2)));
  // Helmgras en riet langs de rand, keien en een aangespoelde stam.
  const blade=(()=>{ const pos=[], tint=[], idx=[]; for (let k=0; k<14; k++) { const a=k*2.4, h=.55+.45*rnd(k), lean=.25+.35*rnd(k+3), q=pos.length/3; for (const [s,v] of [[-1,0],[1,0],[-1,.55],[1,.55],[0,1]]) { const w=.016*(1-v*.6); pos.push(Math.sin(a)*(.05+lean*v*v*h)+Math.cos(a)*s*w,h*v,Math.cos(a)*(.05+lean*v*v*h)-Math.sin(a)*s*w); const l=.55+.6*v; tint.push(.30*l,.36*l,.12*l); } idx.push(q,q+1,q+2,q+1,q+3,q+2,q+2,q+3,q+4); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const reed=[]; for (let i=0; i<7000&&reed.length<620; i++) { const z=3-46*rnd(i*1.3)**1.5, x=-7+34*rnd(i*2.7), f=inland(x,z); if (Math.abs(x)<4.4&&z>-9) continue; if (!(f>6.5+3*noise(x*.4,1,z*.4)&&f<17)&&!(f>1.2&&f<3&&rnd(i*3.9)<.03)) continue; reed.push([x,ground(x,z)-.03,z,.75+.8*rnd(i*5),rnd(i*7)]); }
  const grass=new THREE.MeshStandardMaterial({ vertexColors:true,side:THREE.DoubleSide,roughness:1 }), g1=many(blade,reed,grass); g1.receiveShadow=true;
  const stone=new THREE.IcosahedronGeometry(1,2), S=stone.attributes.position; for (let i=0; i<S.count; i++) { const b=1+.35*(noise(S.getX(i)*1.7+2,S.getY(i)*1.7,S.getZ(i)*1.7)-.5); S.setXYZ(i,S.getX(i)*b,S.getY(i)*b*.62,S.getZ(i)*b); } stone.computeVertexNormals(); const rocks=[]; for (let i=0; i<400&&rocks.length<46; i++) { const x=(rnd(i*1.9)-.5)*20, z=4-13*rnd(i*3.1), f=inland(x,z); if (f<-1.5||f>9||(Math.abs(x)<3.4&&z>-3.2)) continue; rocks.push([x,ground(x,z)+.01,z,.04+.20*rnd(i*7)**3,rnd(i),['#9a8f86','#b7a794','#7f7a7c'][i%3]]); } for (let i=0; i<60; i++) { const x=(rnd(i*2.3)-.5)*8.4, z=2.6-4.6*rnd(i*4.7); rocks.push([x,ground(x,z)+.004,z,.012+.020*rnd(i*3),rnd(i),['#efe4d2','#d9b8a0','#a89a8e'][i%3]]); } many(stone,rocks,new THREE.MeshStandardMaterial({ roughness:.85 }),true);
  const log=new THREE.Mesh(bake((g,{ curve })=>{ curve(g,'#a18a72',[[-1.6,.10,0],[-.6,.17,.10],[.5,.16,-.05],[1.5,.26,.05]],.12); curve(g,'#a18a72',[[.5,.18,0],[.85,.42,.2],[1.0,.78,.28]],.05); curve(g,'#8f7962',[[-.7,.20,0],[-.9,.45,-.2]],.045); }),new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95 })); log.position.set(-4.6,ground(-4.6,-3.4),-3.4); log.rotation.y=.5; log.castShadow=log.receiveShadow=true; parent.add(log);
  return { beach };
}

/* ---------- op het strand ---------- */
const OAK='#7c4f2c', IRON='#2e2a2b';
// Grote zeekist met een plat deksel, ijzerbeslag en een slot. Dicht.
export const CHEST={ w:1.62,h:.74,d:.86 };
export const seaChest=()=>bake((g,{ box,disc,ring,ball })=>{ const { w,h,d }=CHEST; for (let i=0; i<4; i++) box(g,i%2?OAK:'#865733',0,.09+i*.145,0,w-.06,.143,d-.06,.012); for (let i=0; i<5; i++) box(g,i%2?'#8a5c36':OAK,0,h-.055,(i-2)*d/5,w+.02,.09,d/5-.004,.012); box(g,'#5c3a22',0,.02,0,w+.03,.07,d+.03,.015);
  for (const x of [-w*.36,w*.36]) { shine(box(g,IRON,x,.33,d/2-.022,.085,.60,.025,.006),.45); shine(box(g,IRON,x,h-.007,0,.085,.020,d+.03,.006),.45); shine(box(g,IRON,x,h-.055,d/2+.012,.085,.10,.02,.006),.45); for (let i=0; i<4; i++) shine(ball(g,'#4a4445',x,.12+i*.14,d/2-.004,.014),.6); } for (const x of [-w/2+.02,w/2-.02]) for (const z of [-1,1]) shine(box(g,IRON,x,.32,z*(d/2-.028),.06,.62,.035,.008),.45);
  shine(box(g,IRON,0,.52,d/2-.012,.22,.24,.03,.02),.5); shine(box(g,'#b98f45',0,.62,d/2+.012,.075,.17,.03,.012),.7); shine(disc(g,'#15110f',0,.47,d/2+.006,.020,.012,.020,12),.2).rotation.x=Math.PI/2; for (const s of [-1,1]) { const r=ring(g,IRON,s*(w/2+.02),.40,0,.085,.016); r.rotation.y=Math.PI/2; } });
// Open kist: vier wanden met een bodem, het deksel achterover.
export const BOX={ w:1.06,h:.52,d:.66 };
export const openChest=()=>bake((g,{ box,group })=>{ const { w,h,d }=BOX, t=.045; box(g,'#5b3a22',0,.03,0,w,.06,d); for (let i=0; i<3; i++) for (const s of [-1,1]) { const c=i%2?'#8a5c36':'#79502f', y=.06+(i+.5)*(h-.06)/3; box(g,c,0,y,s*(d/2-t/2),w,(h-.06)/3-.004,t,.006); box(g,c,s*(w/2-t/2),y,0,t,(h-.06)/3-.004,d-t*2,.006); } for (const x of [-w*.34,w*.34]) shine(box(g,IRON,x,h/2,d/2+.006,.06,h,.02,.004),.45); for (const x of [-1,1]) for (const z of [-1,1]) shine(box(g,IRON,x*(w/2-.02),h/2,z*(d/2-.02),.055,h+.01,.055,.006),.45);
  const lid=group(g,0,h,-d/2); lid.rotation.x=-1.92; for (let i=0; i<7; i++) { const a=(i-3)/7*1.7, r=d*.60; box(lid,i%2?'#8a5c36':'#79502f',0,Math.cos(a)*r-r*.62,d/2+Math.sin(a)*r,w,.045,r*1.7/7+.012,.006).rotation.x=a; } for (const x of [-w*.34,w*.34]) for (let i=0; i<7; i++) { const a=(i-3)/7*1.7, r=d*.60+.025; shine(box(lid,IRON,x,Math.cos(a)*r-r*.62-.004,d/2+Math.sin(a)*r,.06,.02,r*1.7/7+.02),.45).rotation.x=a; } });
export const barrel=()=>bake((g,{ lathe,disc })=>{ const out=[]; for (let i=0; i<=10; i++) { const v=i/10; out.push([.235+.055*Math.sin(v*Math.PI),v*.82]); } lathe(g,'#93643a',[[0,.02],...out],28); disc(g,'#a97a4a',0,.80,0,.222,.02,.222,28); for (let i=0; i<5; i++) disc(g,'#6d4728',(i-2)*.085,.812,0,.003,.004,.003,4); for (const v of [.09,.26,.74,.91]) shine(disc(g,IRON,0,v*.82,0,.240+.055*Math.sin(v*Math.PI),.045,.240+.055*Math.sin(v*Math.PI),28),.45); });
// Koperen ketels, eentje op zijn kant.
export const kettles=()=>bake((g,{ lathe,curve,group })=>{
  const kettle=(x,z,s,tip,turn)=>{ const k=group(g,x,ground(x,z),z); k.scale.setScalar(s); k.rotation.set(tip,turn,0); if (tip) k.position.y+=.17*s; shine(lathe(k,'#b9714a',[[0,0],[.15,.01],[.215,.07],[.235,.16],[.215,.25],[.19,.30],[.225,.33],[.21,.325],[.18,.29],[.205,.16],[.12,.05],[0,.045]],32),.85); shine(curve(k,'#4a3a33',tip?[[-.215,.30,0],[-.24,.33,.16],[0,.32,.30],[.24,.33,.16],[.215,.30,0]]:[[-.215,.30,0],[-.17,.47,0],[0,.54,0],[.17,.47,0],[.215,.30,0]],.011),.5); }; kettle(-1.42,.62,1.10,0,.4); kettle(-1.86,.30,.92,0,-.5); kettle(-1.06,1.02,.80,1.35,.7);
});
// Rood koper: weinig eigen kleur, vooral lucht, zand en zon.
export function copper() {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.5 }); m.onBeforeCompile=s=>{ s.uniforms.uSun={ value:SUN }; s.uniforms.uGrit={ value:grit() }; s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    s.fragmentShader=`uniform vec3 uSun; uniform sampler2D uGrit; varying vec3 vP; ${HEX}\n`+s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      { vec4 a=texture2D(uGrit,vP.xy*1.7+vP.z), b=texture2D(uGrit,vP.zy*3.1); vec3 N=normalize(normal+(vec3(a.r,a.g,b.r)-.5)*.35), q=inverseTransformDirection(reflect(-normalize(vViewPosition),N),viewMatrix); vec3 c=mix(hex(255.,222.,170.),hex(150.,178.,206.),smoothstep(.02,.6,q.y)); c=mix(hex(120.,84.,52.),c,smoothstep(-.10,.05,q.y)); c=mix(c,hex(34.,40.,26.),smoothstep(.30,.0,abs(q.y-.10))*smoothstep(.2,-.5,q.z)*.7); c+=hex(255.,220.,160.)*(pow(max(0.,dot(q,uSun)),9.)*1.2+pow(max(0.,dot(q,uSun)),70.)*4.);
        reflectedLight.directDiffuse*=.32; reflectedLight.indirectDiffuse*=.45; totalEmissiveRadiance+=c*vColor*(.68+.45*a.b*b.g); }`); }; return m;
}
export const goods=()=>bake((g,{ box,ball,disc,lathe,curve,group,ring,rod })=>{
  // Balen laken en een open rol op een krat.
  const cx=-2.10, cz=-.55, cy=ground(cx,cz), cr=group(g,cx,cy,cz); cr.rotation.y=.62; for (let i=0; i<3; i++) for (const s of [-1,1]) box(cr,i%2?'#a27a4c':'#94693f',0,.09+i*.165,s*.33,.98,.15,.03,.005); for (const s of [-1,1]) { box(cr,'#94693f',s*.475,.26,0,.03,.50,.64); for (const z of [-1,1]) box(cr,'#7c5634',s*.44,.26,z*.345,.07,.52,.03); } box(cr,'#a27a4c',0,.515,0,1.02,.035,.72);
  const roll=(x,y,z,r,c,d)=>{ const m=disc(cr,c,x,y,z,r,.84,r,26); m.rotation.z=Math.PI/2; for (const s of [-1,1]) for (let k=1; k<4; k++) { const q=ring(cr,d,x+s*.421,y,z,r*k/4,.006); q.rotation.y=Math.PI/2; } }; roll(0,.655,.17,.120,'#a8322c','#7d211e'); roll(0,.655,-.10,.120,'#2f5a86','#1f3d5e'); roll(.02,.865,.03,.112,'#d9c69a','#a8946a');
  for (let i=0; i<12; i++) { const v=i/11, m=box(cr,'#a8322c',0,.60-.50*v+.0,.292+.075*Math.sin(v*2.2),.42,.055,.012); m.position.x=-.12; m.rotation.x=-.12+.3*Math.sin(v*5); }
  // Vaatjes, bijlen in een hakblok en een opgerold touw.
  for (let i=0; i<5; i++) ring(g,'#c2a878',2.42,ground(2.42,.62)+.03+i*.045,.62,.22-.006*i,.026).rotation.x=Math.PI/2;
  const b=group(g,2.62,ground(2.62,-.45),-.45); disc(b,'#8d6a48',0,.18,0,.24,.36,.22,18); disc(b,'#c9a877',0,.365,0,.21,.01,.21,18); for (const [a,x] of [[.5,-.06],[-.4,.08]]) { rod(b,'#b98f5c',[x,.40,0],[x+a*.75,.84,.10],.017); const h=shine(box(b,'#8b9098',x,.40,.0,.045,.075,.17,.006),.7); h.rotation.z=-a*.8; }
});
