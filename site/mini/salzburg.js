// Salzburg in de sneeuw bij nacht: huizen, torens, de vesting op haar rots en de Alpen eromheen. In het midden is plaats voor een taart.
// g loopt van 0 tot 1: de stad en de bergen worden kleiner naast de taart, en ten slotte branden er ook op elke berg kaarsjes.
import * as THREE from 'three';
import { bake } from '../craft.js';
import { noise } from '../clay.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { HEX, dome } from './optics.js';

const mix=(a,b,k)=>a+(b-a)*k, HOMES=1100, AWAY=5200;
const SKY=`uniform float uTime, uFire; uniform sampler2D uGrit; ${HEX} vec3 heaven(vec3 d){ float h=max(d.y,0.); vec3 c=mix(hex(118.,96.,170.),hex(44.,54.,132.),smoothstep(0.,.22,h)); c=mix(c,hex(16.,20.,66.),smoothstep(.12,.62,h)); c+=hex(255.,140.,70.)*.55*exp(-h*7.)*pow(max(0.,-d.z),3.);
  vec2 m=vec2(atan(d.x,-d.z)*.6,h); float cl=texture2D(uGrit,m*vec2(.8,2.6)+uTime*.0006).r*.6+texture2D(uGrit,m*vec2(2.1,6.)).g*.4; c=mix(c,hex(150.,120.,176.),smoothstep(.55,.78,cl)*.35*smoothstep(.5,.05,h)); vec3 M=normalize(vec3(-.42,.50,-.80)); float k=dot(d,M); c+=hex(255.,246.,220.)*smoothstep(.99925,.99945,k)*1.1+hex(140.,160.,255.)*(.5*pow(max(k,0.),260.)+.16*pow(max(k,0.),24.));
  vec2 g=vec2(atan(d.x,-d.z)*24.,d.y*30.), id=floor(g); float b=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5), e=fract(b*91.7); c+=vec3(1.,.95,.88)*smoothstep(.10,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.4+b*b))*step(.66,b)*smoothstep(.10,.3,h)*(.7+.3*sin(uTime*1.3+b*60.)); return c; }\n`;
// Hoogte van de bergen op afstand r (0 binnenrand, 1 buitenrand) en hoek a.
const ridge=(x,y,z)=>1-Math.abs(2*noise(x,y,z)-1), peak=(r,a)=>{ const x=Math.sin(a)*(3+r*3.4), z=Math.cos(a)*(3+r*3.4), n=ridge(x*.9,2,z*.9)*.52+ridge(x*2.1,5,z*2.1)*.30+ridge(x*4.7,8,z*4.7)*.13+noise(x*11,3,z*11)*.05; return Math.sin(Math.min(1,r*1.3)*Math.PI*.58)**1.2*(.12+1.5*n*n*n); };

export function* alps(parent,U) { // in hapjes, zie slow.js
  const all=new THREE.Group(), town=new THREE.Group(), range=new THREE.Group(); all.visible=false; parent.add(all); all.add(town,range); dome(all,SKY,U);
  const glow='vec3 warm=vec3(1.,.50,.20)*uFire;', own=(o,vary,glsl)=>{ const m=new THREE.MeshStandardMaterial({ roughness:.95,...o }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U); s.vertexShader='varying vec3 vN, vP, vW; varying float vI;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvN=normal; vP=position; vI=0.; { vec4 q=vec4(position,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q; vI=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9,78.2)))*43758.5);\n#endif\n vW=(modelMatrix*q).xyz; } ${vary}`); s.fragmentShader=`varying vec3 vN, vP, vW; varying float vI; uniform float uFire, uTime; uniform sampler2D uGrit; ${HEX}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\nvec3 c=diffuseColor.rgb, lit=vec3(0.); ${glow} ${glsl} diffuseColor.rgb=c;`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=lit;'); }; m.customProgramCacheKey=()=>glsl; return m; };
  const land=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000).rotateX(-Math.PI/2),own({},'',`float r=length(vW.xz), a=texture2D(uGrit,vW.xz*.02).r, b=texture2D(uGrit,vW.xz*.11).g; c=mix(hex(120.,136.,206.),hex(178.,190.,240.),a*.7+b*.3); lit+=warm*c*.75*exp(-max(0.,r-11.)*.085); vec3 D=normalize(vW-cameraPosition); float far=smoothstep(90.,420.,r); c*=1.-far; lit=mix(lit,hex(118.,96.,170.)+hex(255.,140.,70.)*.55*pow(max(0.,-D.z),3.),far);`)); all.add(land);
  // Huizen met een besneeuwd dak en verlichte ramen.
  const house=bake((g,{ box,plate })=>{ box(g,'#ffffff',0,.5,0,1,1,1); }), P=[], N=[], roof=new THREE.BufferGeometry(); for (const s of [-1,1]) P.push(s*.56,.96,.56,s*.56,.96,-.56,0,1.56,.56, 0,1.56,.56,s*.56,.96,-.56,0,1.56,-.56); for (const z of [-.5,.5]) P.push(-.5,.98,z,.5,.98,z,0,1.52,z); void N; roof.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); roof.computeVertexNormals();
  const homes=new THREE.InstancedMesh(house,own({ vertexColors:true },'',`vec2 q=vec2((abs(vP.x)>.499?vP.z:vP.x)*4.+.5,vP.y*4.), f=abs(fract(q)-.5), id=floor(q); float on=step(.42,fract(sin(dot(id,vec2(7.1,31.7))+vI*91.+(abs(vP.x)>.499?3.:0.))*437.5)); float win=step(f.x,.20)*step(f.y,.27)*step(.5,q.y)*step(q.y,3.9); vec3 wall=vI<.25?hex(214.,178.,150.):vI<.5?hex(196.,160.,170.):vI<.75?hex(222.,204.,176.):hex(170.,176.,196.); c=wall*.55; c=mix(c,hex(40.,38.,70.),win); lit+=hex(255.,176.,86.)*1.05*win*on; float r=length(vW.xz); lit+=wall*warm*.9*exp(-max(0.,r-11.)*.10); `),HOMES);
  const roofs=new THREE.InstancedMesh(roof,own({ color:'#dfe6ff',side:2 },'','lit+=c*warm*1.0*exp(-max(0.,length(vW.xz)-11.)*.10);'),HOMES); for (const m of [homes,roofs]) { m.frustumCulled=false; town.add(m); }
  yield;
  // Dom met twee torens, kerktorens, en de vesting op haar rots.
  const stone='#d9c6bb', copper='#6fa7a4', snow='#e6ebff', sights=bake((g,{ box,lathe,disc,ball,rod })=>{
    const onion=(x,y,z,s)=>{ lathe(g,copper,[[.62,0],[.66,.12],[.50,.3],[.62,.62],[.52,.95],[.20,1.2],[.10,1.5],[.18,1.62],[.04,1.8],[.02,2.4],[0,2.4]],16).position.set(x,y,z); g.children.at(-1).scale.setScalar(s); };
    const dom=(x,z)=>{ box(g,stone,x,1.3,z,2.6,2.6,5); for (const s of [-1,1]) { box(g,stone,x+s*1.5,2.4,z+2.4,1.15,4.8,1.15); onion(x+s*1.5,4.8,z+2.4,.95); } box(g,snow,x,2.72,z,2.7,.3,5.1); disc(g,stone,x,3.2,z-1.4,1.25,1.4,1.25,20); lathe(g,copper,[[1.4,0],[1.35,.5],[1.0,1.2],[.4,1.6],[.3,1.7],[.3,2.2],[.1,2.5],[0,2.5]],22).position.set(x,3.9,z-1.4); }; dom(0,0);
    for (const [x,z,h] of [[-7,3,5.2],[-14,-5,6.4]]) { box(g,stone,x,h/2,z,1.05,h,1.05); onion(x,h,z,.9); box(g,stone,x,1,z-2,2,2,3.6); box(g,snow,x,2.1,z-2,2.1,.25,3.7); } void ball; void rod;
  }), skin=matte({ roughness:.8 }), dom=new THREE.Mesh(sights,skin); town.add(dom);
  yield; const rock=new THREE.ConeGeometry(9,8.5,36,10).translate(0,4.25,0), R=rock.attributes.position; for (let i=0; i<R.count; i++) { const x=R.getX(i), y=R.getY(i), z=R.getZ(i), k=(.75+.6*noise(x*.4+3,y*.4,z*.4)); R.setXYZ(i,x*k*1.5+(y>7?Math.sign(x)*2.2:0),Math.min(6.2,y*1.05),z*k); } rock.computeVertexNormals(); const hill=new THREE.Group(), stoneHill=new THREE.Mesh(rock,own({},'','float up=smoothstep(.45,.8,normalize(cross(dFdx(vW),dFdy(vW))).y); c=mix(hex(74.,70.,112.),hex(196.,206.,246.),up*.8+.15*texture2D(uGrit,vW.xy*.08).r);')); hill.add(stoneHill);
  hill.add(new THREE.Mesh(bake((g,{ box,plate })=>{ const roofed=(x,y,z,w,h,d,r)=>{ box(g,'#e4d6cc',x,y+h/2,z,w,h,d); const q=new THREE.CylinderGeometry(.42,1,1,4,1).rotateY(Math.PI/4); const m=new THREE.Mesh(q,new THREE.MeshStandardMaterial({ color:'#8d96c9' })); m.scale.set(w*.74,r,d*.74); m.position.set(x,y+h+r/2,z); g.add(m); for (let i=0; i<w*1.5; i++) for (let j=0; j<h/1.1; j++) if (rnd(i*5+j*3+x*7)<.6) box(g,'#ffd58a',x-w/2+(i+.6)/1.5,y+.6+j*1.05,z+d/2+.02,.16,.30,.05); }; roofed(0,5.6,0,9.6,1.5,3.4,.05); roofed(-2.6,6.6,0,2.6,2.3,2.4,.9); roofed(.5,6.6,-.2,3.6,3.2,2.6,1.1); roofed(-.6,9.4,-.2,1.5,1.7,1.5,1.0); roofed(3.6,6.2,.3,1.7,3.3,1.8,1.2); roofed(5.0,5.4,.2,1.4,1.7,1.6,.7); roofed(-4.6,5.6,.3,1.3,2.0,1.6,.8); }),skin)); town.add(hill);
  yield;
  // De Alpen: een ring van kammen met sneeuw en blauwe schaduw.
  const A=230, B=34, pos=[], idx=[]; for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const r=j/B, a=Math.PI+(i/A-.5)*3.7, q=120+r*200; pos.push(Math.sin(a)*q,peak(r,a)*52-1.5,Math.cos(a)*q); if (i<A&&j<B) { const p=j*(A+1)+i; idx.push(p,p+A+1,p+1,p+1,p+A+1,p+A+2); } } const mount=new THREE.BufferGeometry(); mount.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); mount.setIndex(idx); mount.computeVertexNormals();
  range.add(new THREE.Mesh(mount,own({ side:2 },'',`float up=abs(vN.y), g=texture2D(uGrit,vP.xz*.013).r, s=smoothstep(.50,.80,up+.5*(g-.5)+.25*(texture2D(uGrit,vP.xy*.06).g-.5)); c=mix(hex(66.,70.,132.),hex(196.,208.,250.),s); float d=length(vW.xz); lit+=c*warm*.50*exp(-max(0.,d-14.)*.02); lit+=mix(hex(118.,96.,170.),hex(70.,76.,150.),smoothstep(0.,30.,vP.y))*.42*smoothstep(40.,260.,d);`)));

  yield;
  /* Kaarsjes in de verte: lichtpuntjes op de randen van de taart en op de bergen. */
  const pts=(n,size,color)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3)); g.setDrawRange(0,0); const m=new THREE.Points(g,new THREE.PointsMaterial({ map:glowTexture(),color,size,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false })); m.frustumCulled=false; m.renderOrder=7; return m; }, far=pts(AWAY,3.2,'#ffae52'), spots=[]; range.add(far);
  for (let i=0; spots.length<AWAY&&i<AWAY*4; i++) { const a=Math.PI+(rnd(i*3+1)-.5)*3.4, r=.10+.55*rnd(i*5+2), h=peak(r,a); if (h<.2) continue; const q=120+r*200; spots.push([Math.sin(a)*q,h*52-.8,Math.cos(a)*q]); } spots.forEach((p,i)=>far.geometry.attributes.position.setXYZ(i,...p));
  const mist=Array.from({ length:12 },(_,i)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#8f93d8',transparent:true,opacity:0,depthWrite:false })); s.renderOrder=6; all.add(s); return s; });
  const O=new THREE.Object3D(); let was=-1;
  return { all, fit(g,H,Rc,t) {
    const s=mix(1.25,.10,g**.8), sm=mix(1.3,.24,g**.85), ground=-H; land.position.y=ground; town.position.y=range.position.y=ground; range.scale.setScalar(sm); far.material.size=mix(1.1,1.5,g); far.geometry.setDrawRange(0,Math.floor(AWAY*smooth(.45,1,g)));
    if (Math.abs(s-was)>.002) { was=s; for (let i=0; i<HOMES; i++) { const a=(i*2.39996+.5*(rnd(i*5)-.5))%tau, q=Rc+1.0+1.4*s+s*92*(i/HOMES)**.62*(.95+.1*rnd(i)), front=Math.cos(a)>.2&&Math.abs(Math.sin(a)*q)<Rc*.62+2*s?0:1, w=front*s*(1.25+.9*rnd(i+3)), h=s*(1.3+1.5*rnd(i*3+7)); O.position.set(Math.sin(a)*q,0,Math.cos(a)*q); O.rotation.y=a+(rnd(i+9)<.5?0:Math.PI/2)+.3*(rnd(i)-.5); O.scale.set(w,h*front,front*s*(1.4+1.1*rnd(i*7))); O.updateMatrix(); homes.setMatrixAt(i,O.matrix); roofs.setMatrixAt(i,O.matrix); } homes.instanceMatrix.needsUpdate=roofs.instanceMatrix.needsUpdate=true; }
    dom.scale.setScalar(s*1.15); dom.position.set(-(Rc+9*s+1),0,(Rc+7*s)*.30); hill.scale.setScalar(s*1.25); hill.position.set(Rc+17*s+2,0,-16*s-2);
    mist.forEach((m,i)=>{ const a=i/12*tau+t*.012, q=Rc*.86+2; m.position.set(Math.sin(a)*q,ground+H*(.30+.06*Math.sin(i*2.1)),Math.cos(a)*q); m.scale.set(13,3.4,1); m.material.opacity=.55*smooth(.62,.95,g); });
  } };
}
