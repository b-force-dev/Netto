/* Een Maya-piramide in het oerwoud met precies zoveel treden als je gokt. Elke trede is even hoog, dus de piramide groeit mee:
   eerst niet hoger dan een varen, dan boven de boomtoppen uit, door de wolken en ten slotte als een feesthoedje op de aarde.
   Zonder gok is hij nog overwoekerd. De piramide is in beeld altijd TOP hoog; unit vertelt hoe groot een meter is. */
import * as THREE from 'three';
import { baking } from '../craft.js';
import { Clay } from '../clay.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { lens, shadows } from './optics.js';
import { portions } from './portions.js';
import { air, clouds, earthPieces, planet, shared } from './earthview.js';
import { oak, tuft } from './valley.js';
import { birds } from './tuscany.js';
import { broad, clump, palm } from './rainforest.js';

const mix=(a,b,k)=>a+(b-a)*k, R=6371000, STEP=.263, TOP=10, BASE=11.5, HEAD=4.3, FOOT=12.9, EDGE=4.9, WIDE=3.5, RUN=FOOT-EDGE, MOST=600, TIERS=40, IDLE=5;
const SUN=V(-.60,.44,.52).normalize(), TURN=.52, AIR=air(SUN,{ low:[206,216,210],warm:[255,226,176],mid:[120,178,214],top:[40,104,178] });
const SOIL=`uniform float uClear; vec3 soil(vec2 p,float px){ vec4 a=texture2D(grain,p/2300.), b=mix(vec4(.5),texture2D(grain,p/340.+.2),smoothstep(120.,30.,px)), c=mix(vec4(.5),texture2D(grain,p/61.+.4),smoothstep(22.,6.,px)), d=mix(vec4(.5),texture2D(grain,p/13.),smoothstep(5.,1.,px)), e=mix(vec4(.5),texture2D(grain,p/2.3),smoothstep(.9,.1,px)), f=mix(vec4(.5),texture2D(grain,p/.37),smoothstep(.14,.02,px));
    vec3 wood=mix(hex(36.,72.,36.),hex(92.,124.,54.),b.r*.5+c.g*.5); wood=mix(wood,hex(58.,98.,62.),smoothstep(.45,.6,a.g)); wood*=mix(.55,1.35,clamp((c.r-.5)*2.2+.5+(d.r-.5)*.9,0.,1.));
    vec3 lawn=mix(hex(112.,132.,58.),hex(166.,162.,88.),b.g*.4+d.g*.6)*(.74+.52*mix(e.r,f.r,.45)); lawn=mix(lawn,hex(190.,164.,118.)*(.8+.4*f.r),smoothstep(.56,.70,d.r*.55+e.g*.45)*.75);
    float r=max(abs(p.x),abs(p.y))/uClear+(b.r-.5)*.5+(d.g-.5)*.10; return mix(lawn,wood,smoothstep(1.5,1.75,r)*smoothstep(1.,9.,uClear)); }`;

/* ---------- steen ---------- : vlakken in lagen, met voegen die in de verte verdwijnen, en strepen van de regen.
   Alle stenen delen één shader: overal een plaatje (meestal wit), kleur per punt en kleur per exemplaar. Dat scheelt ruim een halve seconde wachten. */
const blank=()=>{ const t=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1); t.colorSpace=THREE.SRGBColorSpace; t.needsUpdate=true; return t; };
const white=g=>{ if (!g.attributes.color) g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3)); return g; };
function stone(u,own,extra={}) {
  const { seams=1,map=blank() }=extra, m=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.92,vertexColors:true,map });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u,own,{ uSeams:{ value:seams } });
    s.vertexShader='varying vec3 vW, vQ;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      { vec4 w=vec4(transformed,1.); vec3 q=objectNormal;
      #ifdef USE_INSTANCING
        w=instanceMatrix*w; q=mat3(instanceMatrix)*(q/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
      #endif
      w=modelMatrix*w; vW=w.xyz; vQ=normalize(mat3(modelMatrix)*q); }`);
    s.fragmentShader=`varying vec3 vW, vQ; uniform float uCourse, uMoss, uSeams; ${AIR}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { vec3 a=abs(vQ); vec2 p=a.y>.72?vW.xz:a.x>a.z?vec2(vW.z,vW.y):vec2(vW.x,vW.y); vec4 g1=texture2D(grain,p*.055), g2=texture2D(grain,p*.27+.3), g3=texture2D(grain,p*1.3);
        vec2 c=vec2(uCourse*1.9,uCourse), q=p/c; float row=floor(q.y); q.x+=row*.5+.37*fract(sin(row*12.98)*437.5); vec2 id=floor(q), f=abs(fract(q)-.5), w=fwidth(p)/c; float seam=max(smoothstep(.5-.045-w.x,.5,f.x),smoothstep(.5-.085-w.y,.5,f.y)), near=uSeams*smoothstep(.55,.16,max(w.x,w.y)), tone=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5);
        vec3 k=mix(hex(188.,172.,142.),hex(236.,224.,198.),g1.r*.45+g2.r*.55); k*=mix(1.,.86+.26*tone,near*step(a.y,.72)); k*=1.-.42*seam*near*step(a.y,.72); k*=.86+.28*g3.r;
        float rain=a.y>.72?0.:smoothstep(.50,.68,texture2D(grain,vec2(p.x*.21,p.y*.018)).r*.6+g2.g*.4); k=mix(k,hex(120.,112.,98.)*(.8+.5*g3.g),rain*.55);
        float green=smoothstep(.54,.72,g1.g*.5+g2.r*.35+.15*(a.y>.72?1.:0.)+uMoss*.2); k=mix(k,hex(104.,118.,62.)*(.7+.6*g3.r),green*.45); diffuseColor.rgb*=k; }`).replace('#include <colorspace_fragment>',`{ float h=max(0.,(cameraPosition.y-origin.y)/unit); gl_FragColor.rgb=mix(gl_FragColor.rgb,misty(gl_FragColor.rgb,(vW-cameraPosition)/unit,h),.36*(1.-smoothstep(3e3,3e4,h))); }
      #include <colorspace_fragment>`); };
  m.customProgramCacheKey=()=>'maya-steen'; return m;
}
// Groen dat in het licht staat: kleur per punt, gaatjes aan de rand, en dezelfde nevel als de lucht.
function green(u,holes) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.85,side:THREE.DoubleSide });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u,{ uHoles:{ value:+holes } }); s.vertexShader='varying vec3 vW, vO;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vO=position*3.+vec3(float(gl_InstanceID%17)*.37); vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader=`varying vec3 vW, vO; uniform float uHoles; ${AIR}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if (uHoles>.5) { vec4 a=texture2D(grain,vO.xy*.60+vO.zy*vec2(.21,.13)), b=texture2D(grain,vO.zy*1.1+vO.xx*vec2(.31,.0)); float m=clamp((a.a*.45+b.r*.55-.5)*3.2+.5,0.,1.), e=abs(dot(normalize(cross(dFdx(vW),dFdy(vW))),normalize(cameraPosition-vW))); if (e<(m-.32)*1.1) discard; diffuseColor.rgb*=.45+1.15*m; }`)
      .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal), nonPerturbedNormal=normal;').replace('#include <opaque_fragment>',`{ float back=pow(max(0.,dot(normalize(vW-cameraPosition),SUN)*.5+.5),2.); outgoingLight+=diffuseColor.rgb*hex(190.,200.,90.)*back*.35; }
      #include <opaque_fragment>`).replace('#include <colorspace_fragment>',`{ float h=max(0.,(cameraPosition.y-origin.y)/unit); gl_FragColor.rgb=misty(gl_FragColor.rgb,(vW-cameraPosition)/unit,h); }
      #include <colorspace_fragment>`); };
  m.customProgramCacheKey=()=>'maya-groen'; return m;
}

/* ---------- vormen ---------- */
const tier=()=>baking((g,{ mesh })=>{ for (const [y0,y1,a,b] of [[0,.84,1,.985],[.84,1,1.0,1.0]]) { const q=new THREE.CylinderGeometry(b*Math.SQRT2,a*Math.SQRT2,y1-y0,4,1).rotateY(Math.PI/4).toNonIndexed(); q.computeVertexNormals(); mesh(g,q,'#ffffff',0,(y0+y1)/2,0); } });
const step=()=>{ const g=new THREE.BufferGeometry(), P=[], N=[], C=[], I=[]; [[[-.5,1,0],[.5,1,0],[.5,1,-1],[-.5,1,-1],[0,1,0],[1.08,1.08,.92,.92]],[[-.5,0,0],[.5,0,0],[.5,1,0],[-.5,1,0],[0,0,1],[.62,.62,.90,.90]],[[-.5,0,-1],[-.5,0,0],[-.5,1,0],[-.5,1,-1],[-1,0,0],[.8,.8,.95,.95]],[[.5,0,0],[.5,0,-1],[.5,1,-1],[.5,1,0],[1,0,0],[.8,.8,.95,.95]]].forEach(([a,b,c,d,n,l])=>{ const k=P.length/3; [a,b,c,d].forEach((p,i)=>{ P.push(...p); N.push(...n); C.push(l[i],l[i],l[i]); }); I.push(k,k+1,k+2,k,k+2,k+3); }); for (const [k,a] of [['position',P],['normal',N],['color',C]]) g.setAttribute(k,new THREE.Float32BufferAttribute(a,3)); g.setIndex(I); return g; };
const rails=()=>baking((g,{ plate,box })=>{ for (const s of [-1,1]) { const m=plate(g,'#fffaf0',[[FOOT+.35,0],[FOOT+.35,.75],[EDGE,TOP+.62],[EDGE-1.1,TOP+.62],[EDGE-1.1,0]],.52,.03); m.rotation.y=-Math.PI/2; m.position.x=s*(WIDE/2+.26); } box(g,'#ffffff',0,TOP-.25,EDGE-.6,WIDE,.5,1.25); });
// Een gebeeldhouwde slangenkop, kijkt naar +z.
function* serpent() {
  const c=new Clay([.93,.88,.77],.06); c.slab([0,.42,-.1],[.62,.62,1.1],.14); c.slab([0,.66,.55],[.56,.34,.95],.13,{ rot:[-.16,0,0] }); c.slab([0,.14,.50],[.50,.20,.90],.08,{ rot:[.10,0,0] }); c.ball([0,.86,.98],[.20,.12,.14]); c.ball([.25,.80,.28],[.13,.17,.20],{ both:true }); c.ball([.33,.80,.33],[.06,.08,.09],{ both:true,cut:true,k:.02 }); c.limb([.12,.88,0],[.20,1.12,-.35],.11,.06,{ both:true }); c.limb([0,.18,.7],[0,.10,1.18],.07,.05); for (const z of [.55,.72,.89]) c.limb([.19,.52,z],[.19,.36,z+.02],.05,.02,{ both:true,k:.02 }); c.paint([0,.35,.6],[.23,.12,.55],'#7a4334',{ soft:.3 });
  return yield* c.sculpt({ cell:.045,box:[-.55,-.05,-.8,.55,1.3,1.35],floor:0 });
}
const shrine=()=>baking((g,{ box,disc })=>{ const W='#fff8ea', D='#1d1712'; box(g,W,0,.12,0,6.3,.24,6.3); box(g,W,0,1.30,-.45,5.3,2.2,4.1); // kern, met een open galerij ervoor
  for (const x of [-2.25,2.25]) box(g,W,x,1.30,2.05,.8,2.2,1.0); for (const x of [-.78,.78]) { box(g,W,x,1.20,2.10,.42,2.0,.42); box(g,W,x,2.24,2.10,.62,.18,.62); box(g,W,x,.34,2.12,.56,.2,.6); } box(g,D,0,1.1,1.62,1.25,1.72,.04); for (const x of [-1.45,1.45]) box(g,'#6d5c48',x,1.2,1.61,.72,1.9,.02); box(g,D,2.66,1.0,-.45,.04,1.5,.95);
  box(g,W,0,2.50,0,5.55,.34,5.35); box(g,'#efe3cc',0,2.92,0,5.25,.62,5.05); box(g,W,0,3.30,0,5.6,.20,5.4); for (const s of [-1,1]) { box(g,'#f6ecd8',s*1.55,2.93,2.56,1.25,.40,.10); box(g,'#f6ecd8',2.66,2.93,s*1.45,.10,.40,1.25); } box(g,'#f6ecd8',0,2.93,2.56,.9,.50,.16); for (let i=-3; i<=3; i++) { box(g,W,i*.82,3.52,2.45,.34,.30,.28); box(g,W,2.55,3.52,i*.79,.28,.30,.34); } });

const stripes=()=>{ const c=document.createElement('canvas'); c.width=32; c.height=512; const x=c.getContext('2d'); for (let i=0; i<32; i++) { const y=i*16, t=Math.round(212+26*rnd(i)); x.fillStyle=`rgb(${t},${t},${t})`; x.fillRect(0,y,32,16); x.fillStyle=`rgb(${t-92},${t-96},${t-98})`; x.fillRect(0,y+9,32,7); } const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=16; return t; };

const stock=portions({ tier,step,rails,shrine,serpent,oak:()=>oak(),palm:()=>palm(),broad:()=>broad(),clump:()=>clump(),tuft:()=>tuft(7,1,.35,.035) });
export function* mayaSteps(root,kit,item) {
  const { group }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o); scene.fog=null;
  const made=stock();
  const u={ ...shared(),uClear:{ value:30 } }, own={ uCourse:{ value:.3 },uMoss:{ value:0 } };
  const hemi=new THREE.HemisphereLight('#cfe2f2','#8a8a5c',1.25), sun=new THREE.DirectionalLight('#ffe2b0',3.7); sun.position.copy(SUN).multiplyScalar(60); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0006; sun.shadow.normalBias=.035; sun.shadow.radius=2.5; Object.assign(sun.shadow.camera,{ near:10,far:120,left:-24,right:24,top:22,bottom:-20 }); scene.add(hemi,sun,sun.target);
  yield; planet(root,u,{ glsl:AIR,soil:SOIL,at:[20.7,-88.6] });
  const lawn=new THREE.Mesh(new THREE.PlaneGeometry(90,90).rotateX(-Math.PI/2),new THREE.ShadowMaterial({ color:'#1c2410',opacity:.55 })); lawn.receiveShadow=true; lawn.position.y=.01; lawn.renderOrder=1; root.add(lawn);

  yield;
  /* ---------- de piramide ---------- */
  const all=group(root), rock=stone(u,own); shadows(rock); const o=new THREE.Object3D(), put=(geo,mat,n=1,parent=all)=>{ const m=new THREE.InstancedMesh(white(geo),mat,n); m.setMatrixAt(0,o.matrix); m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3); m.castShadow=m.receiveShadow=true; m.frustumCulled=false; parent.add(m); return m; };
  const tiers=put(made.tier,rock,TIERS+1), panels=put(new THREE.BoxGeometry(1,1,1),rock,TIERS*16), chapel=put(made.shrine,rock); chapel.position.y=TOP; chapel.scale.set(1,.88,1);
  const borders=[], flight=[0,Math.PI/2].map(a=>{ const g=group(all); g.rotation.y=a; borders.push(put(made.rails,rock,1,g)); return g; }), treads=flight.map(g=>put(made.step,rock,MOST,g)); treads[1].instanceMatrix=treads[0].instanceMatrix; treads[1].instanceColor=treads[0].instanceColor; for (const m of treads) m.castShadow=false;
  const long=Math.hypot(RUN,TOP), map=stripes(), ramp=stone(u,own,{ map,seams:0 }), ramps=flight.map(g=>{ const m=put(new THREE.PlaneGeometry(WIDE,long),ramp,1,g); m.castShadow=false; m.position.set(0,TOP/2,(FOOT+EDGE)/2); m.rotation.x=-Math.atan2(RUN,TOP); return m; });
  const heads=[-1,1].map(s=>{ const m=put(made.serpent,rock); m.position.set(s*(WIDE/2+.26),0,FOOT+.55); m.scale.setScalar(.95); return m; });
  const tint=new THREE.Color(); for (let i=0; i<MOST; i++) treads[0].setColorAt(i,tint.setScalar(.90+.16*rnd(i*7))); treads[1].instanceColor=treads[0].instanceColor;
  if (item.signs) [['+',-7.6,3.2],['×',7.4,3.2],['−',-5.6,6.6]].forEach(([m,x,y])=>{ const w=mix(BASE,HEAD,y/TOP), q=kit.sign(all,'#e9dcc0',m,x*w/BASE*1.05,y,w+.25,1.5); q.traverse(k=>{ if (k.isMesh) k.castShadow=true; }); });

  yield;
  /* ---------- het oerwoud ---------- : elke soort op ware grootte, in een kring om de piramide */
  const leafy=green(u,true), smoothy=green(u,false), KINDS=[['oak',leafy,210,17,.5,7,['#ffffff','#e6f0c8','#d4e6b8','#f4f0c0']],['clump',leafy,1000,15,.45,1.5,['#ffffff','#e6f0c8','#d4e6b8','#f4f0c0']],['palm',smoothy,46,9.5,.35,5,['#ffffff','#f0f4d0']],['broad',smoothy,90,1.5,.5,10,['#ffffff','#e0f0c0','#f4ffd0']],['broad',smoothy,120,.46,.6,12,['#e8ffb8','#ffffff','#d0f0b0']],['tuft',smoothy,420,.16,.6,14,['#ffffff','#f4f0b0']]].map(([k,mat,n,size,vary,reach,tints],j)=>{ const m=new THREE.InstancedMesh(made[k],mat,n); m.frustumCulled=false; m.receiveShadow=false; root.add(m); for (let i=0; i<n; i++) m.setColorAt(i,tint.set(tints[i%tints.length])); return { m,n,size,vary,reach,j }; });
  const plant=s=>{ for (const q of KINDS) { const S0=q.size*s, tops=q.size===15; let c=0; if (S0>.10&&(!tops||S0<2.6)) for (let i=0; i<q.n; i++) { const a=(i*.618034+q.j*.21)%1*tau, S=S0*(1-q.vary+2*q.vary*rnd(i*3+q.j)), sx=Math.sin(a), cz=Math.cos(a), sq=1/Math.max(Math.abs(sx),Math.abs(cz)), edge=BASE*sq+(cz>.9?3.2:1.2)*(1+.2*S0)*(q.size>5?1.6:.35), r=edge+S*.5+Math.min(S0,26)*q.reach*rnd(i*5+q.j)**1.7+(tops?34*rnd(i*11)**1.2:S0<3&&q.size>5?rnd(i*11)*26:0);
        const see=Math.cos(a-TURN); if (!tops&&see>.30&&S>Math.max(1.1,(r-9)*.10)*(q.size<1?.8:1)) continue; if (S>60&&see>-.2) continue;
        o.position.set(sx*r,-.02*S,cz*r); if (tops) { const q=74*rnd(i*5+1)**1.3-4, x=(rnd(i*11)-.5)*2*(24+q*.8); o.position.set(x*Math.cos(TURN)-q*Math.sin(TURN),S*.34,-x*Math.sin(TURN)-q*Math.cos(TURN)); if (Math.max(Math.abs(o.position.x),Math.abs(o.position.z))<BASE*1.45) continue; } o.rotation.set((rnd(i+3)-.5)*.16,rnd(i*9)*tau,(rnd(i+5)-.5)*.16); o.scale.set(S*(q.size>12?.95:1),S,S*(q.size>12?.95:1)); o.updateMatrix(); q.m.setMatrixAt(c,o.matrix); if (q.m.instanceColor) q.m.setColorAt(c,tint.set(['#ffffff','#e2f0c4','#f4ffd4','#d8eab4'][i%4])); c++; } q.m.count=c; q.m.visible=c>0; q.m.instanceMatrix.needsUpdate=true; if (q.m.instanceColor) q.m.instanceColor.needsUpdate=true; } };
  yield;
  // Zonder gok ligt alles onder het groen.
  const COVER=[]; for (let i=0; i<640; i++) { const y=TOP*.88*rnd(i*3+2)**1.1, lane=i%4===0, w=lane?FOOT-RUN*y/TOP+.1:FOOT-RUN*(Math.ceil(y/TOP*IDLE-.02)||1)/IDLE-.1-.5*rnd(i*17), k=(rnd(i*7+1)-.5)*2, x=lane?k*2.3:k*(w+.3); COVER.push(i%2?[w,y,-x]:[x,y,w]); }
  const over=(geo,mat,list,tints)=>{ const m=new THREE.InstancedMesh(geo,mat,list.length); m.frustumCulled=false; root.add(m); list.forEach((_,i)=>m.setColorAt(i,tint.set(tints[i%tints.length]))); return m; };
  const vines=over(made.clump,leafy,COVER,['#ffffff','#e8f4c8','#cfe2b4','#f6f0b8','#ffffff']), shoots=COVER.filter((_,i)=>i%7<2), sprouts=over(made.broad,smoothy,shoots,['#f4ffb0','#ffffc8','#d8f49c'].map(c=>new THREE.Color(c).multiplyScalar(.62))); vines.receiveShadow=true; 
  const drape=k=>{ vines.visible=sprouts.visible=k>.01; if (!vines.visible) return; for (const [m,list,size] of [[vines,COVER,1],[sprouts,shoots,0]]) { list.forEach(([x,y,z],i)=>{ const q=smooth(0,.55,k*1.55-rnd(i*13)*.55-.45*(y/TOP)*.5); o.position.set(x*(size?1:1.03),y-(1-q)*1.5,z*(size?1:1.03)); o.rotation.set(size?rnd(i)*3:(z>x?.5:0),rnd(i+1)*6,size?rnd(i+2)*3:(z>x?0:-.5)); const e=Math.max(.001,(size?.85+.95*rnd(i*5)**2:1.3+1.1*rnd(i*5))*q); o.scale.set(e*1.25,e*(size?.85:1),e*1.25); o.updateMatrix(); m.setMatrixAt(i,o.matrix); }); m.instanceMatrix.needsUpdate=true; } };

  yield; const belt={ ...u,unit:{ value:1 },origin:{ value:V() } }, ring=clouds(root,belt,AIR,Array.from({ length:54 },(_,i)=>{ const a=i*2.39996, r=14.5+34*rnd(i*7+1)**1.3, q=3.2+4.6*rnd(i*11); return [Math.sin(a)*r,(rnd(i*5)-.5)*2.6,Math.cos(a)*r,q*(r<20?.8:1.15),i%4]; })); ring.soft.value=1.2;
  yield; const puffs=clouds(root,u,AIR,Array.from({ length:70 },(_,i)=>{ const a=rnd(i*3+2)*tau, h=420*Math.exp(rnd(i*5+1)*1.9), r=(i<34?.9+2.0*rnd(i*7+1):3+9*rnd(i*7+1))*h*(i<34?1.25:1.6); return [Math.sin(a)*r,h,Math.cos(a)*r,h*(.75+.7*rnd(i*11)),i%4]; })); puffs.soft.value=.6;
  yield; const flock=birds(root,u,16,'#f4f2e6'); flock.at.value.set(-3,11,-4); flock.span.value.set(13,2.4,13); flock.size.value=.34;
  // De echte aarde verbergt wat eronder zit; zij schrijft alleen diepte.
  const ball=new THREE.Mesh(new THREE.SphereGeometry(1,128,96),new THREE.MeshBasicMaterial({ colorWrite:false })); ball.renderOrder=-8; ball.frustumCulled=false; root.add(ball); const cellar=put(new THREE.BoxGeometry(2*BASE,1,2*BASE).translate(0,-.5,0),rock); cellar.castShadow=false;

  const view=lens(scene,item,{ near:.2,far:9000,room:.95 }); let want=0, now=0, idle=true, begin=true, bare=0, glow, was='', wood=0;
  // Hoogte in meters: echt tot een miljoen treden, daarna in grote sprongen tot voorbij de straal van de aarde.
  const high=l=>l<6?STEP*10**l:STEP*1e6*27**((l-6)/3);
  return { width:7,height:6,dir:[.4,.2,1],look:[0,0,0],halo:'#ffe0a8',
    set(n) { idle=!n; want=n?Math.log10(n):1.4; if (begin) now=want; },
    update(t,dt) {
      glow??=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; u.time.value=t;
      now+=(want-now)*(begin||!dt?1:glide(dt,4)); if (Math.abs(want-now)<.0008) now=want; const goal=idle?1:0; bare+=(goal-bare)*(begin||!dt?1:glide(dt,4.5)); if (Math.abs(goal-bare)<.004) bare=goal;
      const l=now, n=Math.max(1,Math.round(10**l)), H=high(l), s=TOP/H, slim=smooth(6.1,8.2,l), w0=1.15*H, kx=mix(1,1/(1+w0/(.52*R)),slim>0?smooth(5.6,6.6,l):0), half=BASE*kx;
      u.unit.value=s; u.uClear.value=BASE/s; own.uMoss.value=bare;
      const T=Math.min(TIERS,Math.max(1,Math.round(1.2*n**.45))), key=[T,n].join(); if (key!==was) { was=key;
        const h=TOP/T; own.uCourse.value=h/(T<3?7:4); let c=0; for (let i=0; i<T; i++) { const w=FOOT-RUN*(i+1)/T-.32; o.rotation.set(0,0,0); o.position.set(0,i*h,0); o.scale.set(w,h,w); o.updateMatrix(); tiers.setMatrixAt(i,o.matrix);
          if (T<=24) for (let side=0; side<2; side++) for (const e of [-1,1]) { const from=WIDE/2+.75, len=w-from-.35, m=Math.max(1,Math.min(4,Math.round(len/(h*1.5)))); for (let k=0; k<m; k++) { const x=e*(from+len*(k+.5)/m); const out=w*.992+.02; o.position.set(side?out:x,(i+.43)*h,side?x:out); o.scale.set(side?.42:len/m*.74,h*.54,side?len/m*.74:.42); o.updateMatrix(); panels.setMatrixAt(c++,o.matrix); } } }
        tiers.count=T; panels.count=c; panels.visible=c>0; tiers.instanceMatrix.needsUpdate=panels.instanceMatrix.needsUpdate=true;
        const fine=n>MOST; for (const m of borders) m.visible=n>3; for (const m of treads) { m.visible=!fine; m.count=Math.min(n,MOST); } for (const m of ramps) m.visible=fine; if (fine) { const r=Math.min(n,420)/32; map.repeat.set(1,r); } else { const a=TOP/n, d=RUN/n; for (let i=0; i<n; i++) { o.rotation.set(0,0,0); o.position.set(0,i*a,FOOT-i*d); o.scale.set(n<4?WIDE+1.04:WIDE,a,d); o.updateMatrix(); treads[0].setMatrixAt(i,o.matrix); } treads[0].instanceMatrix.needsUpdate=true; } }
      all.scale.set(kx,1,kx); chapel.scale.x=chapel.scale.z=1;
      if (Math.abs(s/wood-1)>.004) { wood=s; if (l<4.4) plant(s); for (const q of KINDS) if (l>=4.4) q.m.visible=false; } drape(bare);
      const globe=H>1.2e5; ball.visible=globe; cellar.visible=globe; if (globe) { const r=R*s; ball.scale.setScalar(r*.9995); ball.position.y=-r; const e=half*1.42; cellar.scale.y=Math.max(.01,r-Math.sqrt(Math.max(0,r*r-e*e))+.02*r); }
      lawn.visible=!globe; flock.see(1-smooth(3.2,3.8,l)); puffs.see(1-smooth(3.0,3.5,l)); ring.see(smooth(2.75,3.15,l)*(1-smooth(4.9,5.4,l))); belt.origin.value.set(0,Math.min(40,1700*s*(1+.5*smooth(3.6,5,l))),0); u.cloudy.value=.03*smooth(3,5,l);

      // Camera: laag bij een kleine piramide met lucht eromheen, steeds strakker bij een grote, en ten slotte de hele aarde erbij.
      const air0=mix(1.22,1,smooth(0,2.4,l)), far=smooth(6.3,8.4,l), thin=clamp((view.wide-.30)/.75), W=mix(4.4,BASE*.98,thin)*air0, Y=TOP+3.1;
      view.turn=TURN+.015*Math.sin(t*.14)*(t?1:0); view.tilt=mix(mix(.115,.085,smooth(0,2.5,l)),.27,far); view.used=0;
      for (const x of [-W,W]) { view.put(x*mix(1,kx,far),0,BASE*.6); view.put(x*.5,Y*mix(1.10,1.02,smooth(0,2.4,l)),0); } view.put(0,-.5,FOOT+1.2); if (far>0) { const r=R*s; for (const x of [-1,1]) view.put(x*r*far*mix(.55,1.04,thin),-r*far,0); view.put(0,-2.02*r*far,0); }
      begin=false;
    } };
}
mayaSteps.pieces=[...earthPieces,...stock.pieces];
