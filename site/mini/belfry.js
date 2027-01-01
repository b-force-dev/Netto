/* De klokkenzolder om de grote klok heen: zijmuren, een plankenvloer, zware balken, lichtbanen door de bogen, en de duiven die er wonen. */
import * as THREE from 'three';
import { bake } from '../craft.js';
import { join, orb } from '../clay.js';
import { clamp, rnd } from '../worlds.js';
import { merge } from '../models.js';

const FRONT=72; // zo ver loopt de zolder naar voren: ook op een smal scherm blijft de kijker binnen
export function belfry({ WIDE,TALL,BACK,T }) {
  const D=FRONT-BACK+T, z=(FRONT+BACK-T)/2;
  const stone=merge([-1,1].flatMap(s=>[
    new THREE.BoxGeometry(T,TALL,D).translate(s*(WIDE+T/2),TALL/2,z),
    ...Array.from({ length:18 },(_,i)=>new THREE.BoxGeometry(.5,TALL,.8).translate(s*(WIDE-.2),TALL/2,BACK+.9+i*4)),
  ]).map(g=>[g,'#ffffff']));
  const wood=bake((g,{ box,disc })=>{
    for (let i=0; i<22; i++) { const x=-WIDE+(i+.5)*2*WIDE/22; box(g,['#7d5b46','#8a6650','#75543f','#84604a'][i*7%4],x,-.13,z,2*WIDE/22-.03,.26,D,.02); }
    box(g,'#3a2620',0,-.3,z,2*WIDE,.1,D,.02);
    // Een ijzeren luik met ring in de vloer, en een opgerold touw.
    box(g,'#4a4f5c',-3.1,.03,2.3,1.5,.07,1.1,.02); box(g,'#363a46',-3.1,.08,2.3,1.3,.04,.9,.02);
    for (let i=0; i<4; i++) { const r=disc(g,i%2?'#c9a678':'#b8946a',5.5,.09+i*.14,-.9,.62-.05*i,.15,.60-.05*i,28); r.rotation.y=i; }
  });
  // Balken onder het dak, met schoren naar de zijmuren.
  const timber=bake((g,{ box })=>{
    for (const [i,Z] of [-2.3,.2,2.7].entries()) { box(g,['#5d4238','#66493c','#573d34'][i],0,8.7,Z,2*WIDE,.62,.56,.05); for (const s of [-1,1]) { const b=box(g,'#6d4f40',s*(WIDE-1.15),7.55,Z,.34,3.1,.34,.04); b.rotation.z=s*-.78; } }
    for (let i=0; i<7; i++) box(g,'#4c362f',-6.3+i*2.1,12.0,z,.34,.4,D,.04);
    box(g,'#4a3430',0,12.4,z,2*WIDE,.2,D,.02);
  });
  const glow=new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:2,
    vertexShader:'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec2 q; void main(){ float a=smoothstep(0.,.28,q.x)*smoothstep(1.,.72,q.x)*smoothstep(0.,.25,q.y)*q.y; gl_FragColor=vec4(vec3(1.,.62,.30)*a*.20,1.); }' });
  const ray=new THREE.BufferGeometry(); { const p=[], uv=[], ix=[]; for (const [i,x] of [-5.5,-2.75,0,2.75,5.5].entries()) for (const k of [-.45,.45]) { const n=p.length/3; p.push(x+k-.55,4.7,BACK+.05, x+k+.55,4.7,BACK+.05, x+k-2.5,.05,BACK+4.6, x+k-.9,.05,BACK+4.6); uv.push(0,1,1,1,0,0,1,0); ix.push(n,n+2,n+1,n+1,n+2,n+3); } ray.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); ray.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); ray.setIndex(ix); }
  return { stone,wood,beams(all) { all.add(new THREE.Mesh(timber,all.userData.paint??=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.9 }))); const r=new THREE.Mesh(ray,glow); r.renderOrder=3; all.add(r); } };
}

/* Een vlucht duiven, om de klok heen. Elke duif heeft één vaste baan; meer duiven verandert niets aan de eerste. */
function bird() {
  const e=(x,y,z,a,b,c,s=6)=>orb(x,y,z,a,b,c,[0,0,0],s), body=join([[e(0,0,0,.14,.13,.36),'#ffffff'],[e(0,.06,.32,.1,.1,.12,5),'#dfe6f7'],[e(0,.05,.45,.03,.025,.06,3),'#ffb84d'],[e(0,.02,-.42,.15,.025,.2,4),'#cdd7ee']]);
  const P=[], N=[], C=[], g=body.toNonIndexed?.()??body;
  for (const s of [-1,1]) for (const t of [[[0,.17],[0,-.17],[.42,.24]],[[.42,.24],[0,-.17],[.42,-.16]],[[.42,.24],[.42,-.16],[.95,-.10]]]) for (const [x,z] of t) { P.push(s*(x+.07),.04,z); N.push(0,1,0); C.push(.86,.90,.97); }
  const put=(k,a)=>new THREE.Float32BufferAttribute([...g.attributes[k].array,...a],3), out=new THREE.BufferGeometry(); out.setAttribute('position',put('position',P)); out.setAttribute('normal',put('normal',N)); out.setAttribute('color',put('color',C)); return out;
}
let shape;
export function flock(parent,most) {
  const time={ value:0 }, mat=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.8,side:2,emissive:'#6a5560',emissiveIntensity:.35 });
  // De vleugels klappen in de shader: alles naast het lijf draait om de schouder.
  mat.onBeforeCompile=s=>{ s.uniforms.uTime=time; s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    { float n=float(gl_InstanceID), r=abs(position.x)-.155, f=.25+.85*sin(uTime*(12.+mod(n*1.7,4.))+n*2.4); if (r>0.) { float k=r*mix(1.,.9,abs(f)); transformed.x=sign(position.x)*(.155+k*cos(f)); transformed.y+=k*sin(f); } }`); };
  mat.customProgramCacheKey=()=>'klokduif';
  const m=new THREE.InstancedMesh(shape??=bird(),mat,most), o=new THREE.Object3D(), c=new THREE.Color(); m.frustumCulled=false; m.count=0; parent.add(m);
  for (let i=0; i<most; i++) m.setColorAt(i,c.set(['#ffffff','#e3e8f8','#ffeedd','#b9c3da'][i%4]));
  return (count,t)=>{
    time.value=t; m.count=count; const size=clamp(1.3*(Math.max(4,count)/4)**-.19,.42,1.3);
    for (let i=0; i<count; i++) {
      // De eerste duiven vliegen in het zicht; bij meer wordt de kring breder en voller.
      const q=t*(.34+.16*rnd(i+9))+i*2.39996+2.2, full=clamp(i/260), r=2.95+(.5+1.9*full)*rnd(i+3), y=1.1+6.5*rnd(i*1.37+17), x=Math.sin(q)*r*1.12, z=.2+Math.cos(q)*(Math.cos(q)>0?r*.95:2.75);
      o.position.set(x,y+.25*Math.sin(q*1.7+i),z); o.rotation.set(-.12*Math.cos(q*1.7+i),Math.atan2(Math.cos(q)*1.12,-Math.sin(q)*.95),-.35,'YXZ'); o.scale.setScalar(size*(.85+.3*rnd(i+5))); o.updateMatrix(); m.setMatrixAt(i,o.matrix);
    }
    m.instanceMatrix.needsUpdate=true;
  };
}