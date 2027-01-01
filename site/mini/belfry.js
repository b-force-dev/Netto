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
    time.value=t; m.count=count; const size=1.35-.25*clamp(count/60);
    for (let i=0; i<count; i++) {
      // De eerste duiven vliegen in het zicht; bij meer wordt de kring breder en voller. Wie voorlangs komt, zwiert over de schouder van de klok: het brons en de hamer blijven vrij.
      const q=t*(.34+.16*rnd(i+9))+i*2.39996+2.2, full=clamp(i/90), r=2.95+(.5+1.7*full)*rnd(i+3), x=Math.sin(q)*r*1.12, front=Math.cos(q), over=clamp((3.9-Math.abs(x))/1.5)*clamp(front*2.5), y=1.1+6.3*rnd(i*1.37+17), high=Math.max(y,5.1+1.6*rnd(i*1.37+17)), z=.2+Math.cos(q)*(Math.cos(q)>0?r*.95:2.75);
      o.position.set(x,y+(high-y)*over*over*(3-2*over)+.25*Math.sin(q*1.7+i),z); o.rotation.set(-.12*Math.cos(q*1.7+i),Math.atan2(Math.cos(q)*1.12,-Math.sin(q)*.95),-.35,'YXZ'); o.scale.setScalar(size*(.85+.3*rnd(i+5))); o.updateMatrix(); m.setMatrixAt(i,o.matrix);
    }
    m.instanceMatrix.needsUpdate=true;
  };
}

/* De duiven die zitten: eerst op de stoel van de klok, in de ramen, op de richel en de balken, en ondertussen steeds meer op de vloer.
   Is de vloer vol, dan gaan ze op elkaar zitten: de hopen klimmen tegen de zijmuren en de ramen omhoog. Rond de klok en de hamer blijft het laag. */
const sitter=()=>{ const e=(x,y,z,a,b,c,rx,c0,s=6)=>[orb(x,y,z,a,b,c,[rx,0,0],s),c0]; return join([e(0,.34,-.05,.26,.25,.37,-.35,'#e6ebf7',6),e(0,.60,.17,.13,.20,.13,.25,'#64a396',5),e(0,.80,.22,.135,.13,.14,0,'#8f9fc6'),e(0,.78,.39,.035,.03,.08,0,'#ffb84d',4),e(0,.22,-.46,.14,.045,.22,-.42,'#7f8fb6',4),...[-1,1].flatMap(s=>[e(s*.22,.37,-.11,.08,.18,.32,-.4,'#9aa9cd',5),e(s*.115,.83,.28,.03,.033,.03,0,'#241a22',4)])]); };
function feathers() { const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d'); x.fillStyle='#4f5570'; x.fillRect(0,0,256,256); for (let i=0; i<150; i++) for (const [p,q] of [[0,0],[256,0],[0,256],[-256,0],[0,-256]]) { x.fillStyle=['#8b96b8','#a9b3cf','#c3cadd','#707a9c'][i%4]; x.beginPath(); x.ellipse(rnd(i)*256+p,rnd(i+200)*256+q,17,11,i*1.3,0,7); x.fill(); } const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(5,5); return t; }
let sitting;
export function roost(parent,{ WIDE,BACK,SILL,ledge,frame,keep }) {
  const S=[], put=(key,x,y,z,a,floor=0)=>S.push({ key,x,y,z,a,floor });
  for (let i=0; i<14; i++) put(1.15*((i*5)%14),-4.1+i*.63,frame,.22+.1*(rnd(i)-.5),.8*(rnd(i+3)-.5));
  [-5.5,-2.75,0,2.75,5.5].forEach((x,i)=>{ for (const k of [-1,0,1]) put(9+2.2*((i*3+k*4+20)%15),x+k*.66,SILL,BACK+.24,.9*(rnd(i*3+k)-.5)); });
  for (let i=0; i<23; i++) put(24+3.3*((i*7)%23),-WIDE+.5+i*.63,ledge,BACK+.16,.8*(rnd(i+5)-.5));
  [-2.3,.2,2.7].forEach((z,j)=>{ for (let i=0; i<22; i++) put(34+2.5*((i*9+j*7)%22*3+j),-WIDE+.55+i*.66,9.02,z,1.2*(rnd(i+j*9)-.5)+(i%5?0:3.1)); });
  const near=[]; for (let i=0; i<24; i++) for (let j=0; j<22; j++) { const x=-WIDE+.42+i*.615+.16*(rnd(i*31+j)-.5)+(j%2?.15:-.15), z=BACK+.55+j*.63+.18*(rnd(i*17+j*3)-.5); near.push({ x,z,d:Math.hypot(x*.9,z-.9)+1.6*rnd(i*7+j*11) }); } near.sort((a,b)=>a.d-b.d); let free=0; near.forEach((q,k)=>put(keep(q.x,q.z,0)?7+1.18*free++:900,q.x,0,q.z,(rnd(k*3)-.5)*2.6+(k%4?0:2.4),1));
  S.sort((a,b)=>a.key-b.key);
  // Op de steile kant van de hopen passen er meer: tussenplekken die pas meedoen als het daar hoog genoeg is.
  const seats=S.filter(q=>!q.floor||keep(q.x,q.z,0)), steep=Array.from({ length:40 },(_,i)=>{ const back=i%3>0, s=i&1?1:-1, x=back?(rnd(i*3+1)*2-1)*5.6:s*(3.1+2.7*rnd(i*3+1)), z=back?-1.2-1.35*rnd(i*5+2):-1+5.4*rnd(i*5+2); return { x,z,y:0,a:back?(rnd(i*7)-.5)*1.6:-s*(.5+rnd(i*7)),floor:1,tall:1 }; }), all=[...seats,...steep];
  const mat=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.85,emissive:'#6a5560',emissiveIntensity:.18 }), m=new THREE.InstancedMesh(sitting??=sitter(),mat,all.length), o=new THREE.Object3D(), c=new THREE.Color(); m.frustumCulled=false; m.count=0; parent.add(m); all.forEach((_,i)=>m.setColorAt(i,c.set(['#ffffff','#d5dcf0','#ffe9d8','#aab4d0','#f2f4ff','#c9a994'][i*7%13%6])));
  const bed=new THREE.PlaneGeometry(2*WIDE,13.5,20,22).rotateX(-Math.PI/2).translate(0,0,BACK+6.75), base=bed.attributes.position, veer=bed.attributes.uv, under=new THREE.Mesh(bed,new THREE.MeshStandardMaterial({ map:feathers(),roughness:1 })); under.frustumCulled=false; parent.add(under);
  const soft=(a,b,x)=>{ const k=clamp((x-a)/(b-a)); return k*k*(3-2*k); }, slope=(x,z)=>Math.max(soft(2.8+.45*clamp(z,0,3),5.5+.4*clamp(z,0,3),Math.abs(x)),.9*soft(-1.1,-2.5,z)); // een kom: hoog langs de muren, laag bij de klok en voor de hamer
  const hill=(x,z,h)=>h*slope(x,z)*(1+.10*Math.sin(x*.9+2)*Math.cos(z*.8)), swell=(x,z,h)=>hill(x,z,h)+Math.min(.5,h*slope(x,z))*.35*(rnd(Math.round(x*3)+Math.round(z*5)*7)-.5);
  let was='';
  const f=(count,h)=>{ const key=count+'/'+h.toFixed(3); if (key===was) return; was=key; under.visible=h>.05; if (under.visible) { for (let i=0; i<base.count; i++) { const x=base.getX(i), z=base.getZ(i), y=hill(x,z,h); base.setY(i,y-.03); veer.setXY(i,(x+Math.sign(x)*y)/15,(z-y)/13.5); } base.needsUpdate=veer.needsUpdate=true; bed.computeVertexNormals(); }
    let k=0; const list=h>.05?all:seats, most=h>.05?all.length:Math.min(count,seats.length); for (let i=0; i<most; i++) { const q=list[i], y=q.floor?swell(q.x,q.z,h):q.y; if (q.tall&&y<.9) continue; if (q.floor?!keep(q.x,q.z,Math.max(0,y)):y<swell(q.x,q.z,h)+.1) continue; o.position.set(q.x,y,q.z); o.rotation.set(0,q.a,0); o.scale.setScalar(.80+.16*rnd(i*3)); o.updateMatrix(); m.setMatrixAt(k++,o.matrix); } m.count=k; m.instanceMatrix.needsUpdate=true; };
  f.places=seats.length; return f;
}
