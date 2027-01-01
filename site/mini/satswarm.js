/* Zwarte ruimte met hard zonlicht, hoog boven India. Zonder gok vliegt er een raket met een dichte neus. Bij een gok staat de neus open
   en waaieren er precies zoveel satellietjes uit. Bij tienduizenden is het een glinsterende zwerm, daarna een schil om de hele aarde.
   Eén eenheid is een meter; de satellietjes zijn groter dan echt, anders zie je ze niet. */
import * as THREE from 'three';
import { bake } from '../craft.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { HEX, dome, grit, lens } from './optics.js';
import { air, planet as below, shared } from './earthview.js';
import { STARS, planet, veil } from './planetball.js';

const mix=(a,b,k)=>a+(b-a)*k, FINE=900, PLAIN=4500, MOST=60000, EDGE=Math.log10(MOST), FAN=1.36, ROOM=5.4, FIRST=3.4, MOUTH=4.7, HINGE=2.1, NOSE=6.2, GOLD=.6180339887;
const SUN=V(-.74,.42,.52).normalize(), HIGH=505000;

/* ---------- raket ---------- : romp langs y, de neus begint op HINGE */
const skin=(list,seg=40,from=0,turn=tau)=>new THREE.LatheGeometry(list.map(p=>new THREE.Vector2(...p)),seg,from,turn);
const half=inside=>{ const k=inside?.93:1, L=[[1.5,0],[1.62,.35],[1.62,2.9]]; for (let i=1; i<=12; i++) { const a=i/12*Math.PI/2; L.push([1.62*Math.cos(a)**.82,2.9+(NOSE-2.9)*Math.sin(a)]); } return skin(L.map(([x,y])=>[Math.max(.001,x*k),y*(inside?.985:1)]),28,0,Math.PI); };
function body() {
  return bake((g,{ rod,ball })=>{ const m=(geo,c)=>{ const q=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({ color:c })); g.add(q); return q; };
    m(skin([[1.4,-6.6],[1.4,-1.1],[1.5,-.2],[1.5,2.1]]),'#f2f0ec'); m(skin([[1.43,-6.3],[1.43,-5.5]]),'#2b2f3c'); m(skin([[1.43,-2.0],[1.43,-1.7]]),'#2b2f3c'); m(skin([[1.53,1.66],[1.53,1.96]]),'#d8702c'); m(skin([[1.425,-4.3],[1.425,-3.9]]),'#d8702c');
    m(skin([[.3,-6.5],[1.4,-6.6],[1.4,-6.3]]),'#555a68'); m(skin([[.34,-6.5],[.42,-7.0],[.74,-7.7],[1.02,-8.6],[.98,-8.6],[.70,-7.7],[.36,-7.0]]),'#6a5a52'); for (let i=0; i<6; i++) { const a=i/6*tau; rod(g,'#8a8f9c',[1.1*Math.cos(a),-6.5,1.1*Math.sin(a)],[.5*Math.cos(a),-7.2,.5*Math.sin(a)],.045); ball(g,'#c9a04a',.85*Math.cos(a+.5),-6.72,.85*Math.sin(a+.5),.25,.25,.25); }
    for (const a of [.6,3.74]) rod(g,'#c8ccd4',[1.47*Math.sin(a),-6.2,1.47*Math.cos(a)],[1.47*Math.sin(a),-1.2,1.47*Math.cos(a)],.07); });
}
const rack=()=>bake((g,{ rod })=>{ const m=(geo,c)=>g.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({ color:c }))); m(skin([[0,2.12],[1.48,2.1]]),'#4a4e5c'); m(skin([[1.15,2.1],[.72,2.75],[.72,4.35],[.5,4.42],[0,4.42]],12),'#d9a441'); for (let k=0; k<3; k++) for (let i=0; i<6; i++) { const a=(i+k*.5)/6*tau, y=2.98+k*.52; const b=new THREE.Mesh(new THREE.BoxGeometry(.42,.38,.30),new THREE.MeshStandardMaterial({ color:k%2?'#9aa2b4':'#e6e2d8' })); b.position.set(.80*Math.sin(a),y,.80*Math.cos(a)); b.rotation.y=a; g.add(b); } });
/* ---------- satelliet ---------- : doosje met twee blauwe vleugels, 1,7 breed */
function craft(fine) {
  return bake((g,{ rod })=>{ const m=(w,h,d,c,x=0,y=0,z=0)=>{ const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({ color:c })); q.position.set(x,y,z); g.add(q); return q; };
    m(.44,.58,.40,'#f0ece2'); for (const s of [-1,1]) m(.56,.46,.03,'#2456c8',s*.57,0,0); if (!fine) return;
    for (const s of [-1,1]) { m(.60,.03,.04,'#dfe3ea',s*.57,.245); m(.60,.03,.04,'#dfe3ea',s*.57,-.245); m(.03,.50,.04,'#dfe3ea',s*.865); m(.10,.06,.06,'#8b90a0',s*.25); }
    m(.48,.06,.44,'#3a3f50',0,.28); m(.48,.06,.44,'#3a3f50',0,-.28); const eye=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.10,12).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({ color:'#171a26' })); eye.position.set(0,-.05,.23); g.add(eye); rod(g,'#e8e8ee',[.12,.3,0],[.20,.62,.04],.012); rod(g,'#e8e8ee',[-.12,.3,0],[-.20,.62,.04],.012); });
}

/* Ver weg is een satelliet een plaatje van een paar beeldpunten: wit hart, blauwe vleugels en af en toe een flits. */
const DOTS=`varying float vI, vL, vS; uniform float time; ${HEX} void main(){ vec2 p=(gl_PointCoord-.5)*2.; float a=(fract(vI*.377)-.5)*2.2, c=cos(a), s=sin(a); p=mat2(c,s,-s,c)*p; float blink=pow(max(0.,sin(time*(.35+.5*fract(vI*.713))+vI*2.4)),40.), tiny=smoothstep(7.,3.,vS);
  float body=step(abs(p.x),.27)*step(abs(p.y),.36), wing=step(abs(p.x),.95)*step(abs(p.y),.29); if (body+wing+tiny*step(length(p),.8)<.5) discard; vec3 k=mix(mix(hex(30.,76.,190.),hex(66.,124.,232.),fract(vI*.219)),mix(hex(255.,250.,240.),hex(244.,196.,104.),step(.6,fract(vI*.531))),body); k=mix(k,mix(hex(110.,150.,230.),hex(255.,244.,222.),step(.45,fract(vI*.531))),tiny);
  gl_FragColor=vec4(k*vL+vec3(1.,.96,.86)*blink*1.6*max(.3,vL),1.);
  #include <colorspace_fragment>
}`;

let made;
export function satSwarm(root,kit,item) {
  const { group }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o); scene.fog=null;
  made??={ body:body(),half:half(false),lining:half(true),rack:rack(),fine:craft(true),plain:craft(false) };
  const sun=new THREE.DirectionalLight('#fff6e6',4.3), blue=new THREE.HemisphereLight('#1c2450','#5c96e6',1.25); sun.position.copy(SUN); scene.add(sun,blue);
  const u=shared(); u.origin.value.set(0,-HIGH,0); const near=group(root), sky=below(near,u,{ glsl:air(SUN),soil:'vec3 soil(vec2 p,float px){ return vec3(.10,.16,.07); }',at:[4,77] });

  const ship=group(near), paint=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.52,metalness:.08,side:THREE.DoubleSide }); paint.onBeforeCompile=s=>{ s.uniforms.grain=u.grain; s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;'); s.fragmentShader='varying vec3 vP; uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { float a=atan(vP.x,vP.z)*1.5, w=fwidth(vP.y); float seam=smoothstep(.02+w,.0,abs(fract(vP.y*.72+.1)-.5)/.72)+smoothstep(.02+w,0.,abs(fract(a*.85)-.5)/.85); diffuseColor.rgb*=(1.-.20*min(1.,seam)*smoothstep(.12,.02,w))*(.90+.18*texture2D(grain,vec2(a*.3,vP.y*.11)).r); }`); };
  const part=(geo,mat,parent=ship)=>{ const m=new THREE.Mesh(geo,mat); m.frustumCulled=false; parent.add(m); return m; }; part(made.body,paint); const load=part(made.rack,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.38,metalness:.25,side:2 }));
  const white=new THREE.MeshStandardMaterial({ color:'#f6f4ef',roughness:.5,side:THREE.FrontSide }), dark=new THREE.MeshStandardMaterial({ color:'#a8926a',roughness:.8,side:THREE.BackSide }), petals=[1,-1].map(s=>{ const p=group(ship); p.position.set(s*1.5,HINGE,0); const q=group(p); q.position.x=-s*1.5; if (s<0) q.rotation.y=Math.PI; part(made.half,white,q); part(made.lining,dark,q); return p; });
  // De motor brandt zolang de neus dicht is.
  const fire=new THREE.Mesh(new THREE.CylinderGeometry(.90,3.4,16,48,1,true).translate(0,-16.5,0),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ time:u.time,grain:u.grain,k:{ value:1 } },vertexShader:'varying vec3 vP, vN, vV; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',fragmentShader:`varying vec3 vP, vN, vV; uniform float time, k; uniform sampler2D grain; ${HEX} void main(){ float d=clamp((-8.5-vP.y)/16.,0.,1.), f=abs(dot(normalize(vN),normalize(vV))), n=texture2D(grain,vec2(atan(vP.x,vP.z)*.32,vP.y*.05+time*.55)).r; vec3 c=mix(hex(255.,206.,150.),hex(120.,150.,255.),smoothstep(0.,.28,d)); gl_FragColor=vec4(c*pow(f,2.2)*(exp(-d*14.)*.50+.085*exp(-d*3.))*(1.-d)*(.5+.8*n)*k,1.);
    #include <colorspace_fragment>
  }` })); fire.frustumCulled=false; ship.add(fire);

  /* ---------- zwerm ---------- : een waaier vanuit de open neus, overal even dicht, dus los te tellen */
  const metal=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.36,metalness:.12 }); metal.onBeforeCompile=s=>{ s.uniforms.time=u.time; const spin='float id=float(gl_InstanceID), w=.5*sin(time*.22+id*1.7)+.06*time*(fract(id*.37)-.5), cw=cos(w), sw=sin(w); mat3 turn=mat3(cw,0.,-sw,0.,1.,0.,sw,0.,cw);';
    s.vertexShader='uniform float time; varying vec3 vO; varying float vI;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>\n${spin} objectNormal=turn*objectNormal;`).replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position; vI=id; transformed=turn*transformed;');
    s.fragmentShader=`uniform float time; varying vec3 vO; varying float vI; ${HEX}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float panel=step(.292,abs(vO.x))*step(abs(vO.y),.229); { float w=fwidth(vO.x)*9.; vec2 f=abs(fract(vec2((abs(vO.x)-.29)*9.,vO.y*8.7+.5))-.5); float line=max(smoothstep(.40,.47,f.x),smoothstep(.40,.47,f.y))*smoothstep(.7,.2,w); diffuseColor.rgb=mix(diffuseColor.rgb,hex(150.,180.,236.),panel*line*.55); float h=fract(vI*.531), core=step(abs(vO.x),.221)*step(abs(vO.y),.249); diffuseColor.rgb=mix(diffuseColor.rgb,h<.45?hex(232.,172.,70.):h<.7?hex(176.,186.,204.):diffuseColor.rgb,core*step(.3,diffuseColor.r)); }`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=panel*hex(40.,90.,220.)*.28+vec3(1.,.95,.84)*pow(max(0.,sin(time*(.35+.5*fract(vI*.713))+vI*2.4)),70.)*(.18+.5*panel);'); };
  const swarm=group(ship), many=(geo,n)=>{ const m=new THREE.InstancedMesh(geo,metal,n); m.frustumCulled=false; m.count=0; swarm.add(m); return m; }, big=many(made.fine,FINE), small=many(made.plain,PLAIN);
  const reach=n=>Math.sqrt(FIRST*FIRST+2*ROOM*n/FAN), spot=(i,out)=>{ const loose=smooth(300,9000,i), r=reach(i+.35)*(1+.34*loose*(rnd(i*3.3+1)-.55)), b=((i+.5)*GOLD)%1-.5, a=(b*(1-.16*loose*rnd(i*4.7)**2)+.07*loose*(rnd(i*2.9)+rnd(i*6.1)-1)+loose*.035*Math.sin(r*.055+b*5))*FAN; return out.set(r*Math.sin(a),MOUTH-1.2+r*Math.cos(a),(rnd(i*7.1)-.5)*Math.min(.34*r,60)); };
  const o=new THREE.Object3D(), p=V(); for (let i=0; i<PLAIN; i++) { spot(i,o.position); o.rotation.set(.5*(rnd(i*3)-.5)+.15,.9*(rnd(i*5)-.5),2.4*(rnd(i*11)-.5)); o.scale.setScalar(i%9===4?1.22:.98); o.updateMatrix(); if (i<FINE) big.setMatrixAt(i,o.matrix); small.setMatrixAt(i,o.matrix); }
  const px={ value:900 }, dots=(parent,at,vertex,more={})=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(at,3)); const m=new THREE.Points(g,new THREE.ShaderMaterial({ uniforms:{ time:u.time,px,...more },vertexShader:`uniform float time, px; varying float vI, vL, vS; ${vertex}`,fragmentShader:DOTS })); m.frustumCulled=false; m.onBeforeRender=(r,s,c)=>{ px.value=r.getDrawingBufferSize(new THREE.Vector2()).y/(2*Math.tan(c.fov*Math.PI/360)); }; parent.add(m); return m; };
  let cloud=null, far=null; const gather=()=>{ const at=new Float32Array(MOST*3); for (let i=0; i<MOST; i++) spot(i,p).toArray(at,i*3); cloud=dots(swarm,at,'void main(){ vI=float(gl_VertexID); vec4 e=modelViewMatrix*vec4(position,1.); vL=.75+.5*fract(vI*.417); vS=max(px*.0030,px*1.9/-e.z); gl_PointSize=vS; gl_Position=projectionMatrix*e; }'); };
  /* ---------- schil om de aarde ---------- */
  const wrap=()=>{ const all=group(root), stars=dome(all,`uniform sampler2D uGrit; uniform float uTime; ${HEX} ${STARS} vec3 heaven(vec3 d){ return stars(d)*vec3(.55,.6,.7); }`,{ uGrit:u.grain,uTime:u.time }), ball=planet(all,{ sun:SUN }); ball.all.rotation.set(.35,-1.15,0); const at=new Float32Array(MOST*3); for (let i=0; i<MOST; i++) { const y=1-2*rnd(i*3+1), a=rnd(i*7+2)*tau, q=Math.sqrt(1-y*y), r=1.10+.10*rnd(i*5)**1.5; at.set([r*q*Math.cos(a),r*y,r*q*Math.sin(a)],i*3); }
    const size={ value:.02 }, m=dots(all,at,`uniform float size; void main(){ vI=float(gl_VertexID); float a=time*(.02+.012*fract(vI*.617)), c=cos(a), s=sin(a); vec3 q=vec3(c*position.x+s*position.z,position.y,c*position.z-s*position.x); vec4 w=modelMatrix*vec4(q,1.), e=viewMatrix*w; vL=.10+1.15*smoothstep(-.15,.75,dot(normalize(w.xyz),vec3(${SUN.toArray().map(v=>v.toFixed(4))})))*(.7+.5*fract(vI*.417)); vS=max(2.,px*size/-e.z); gl_PointSize=vS; gl_Position=projectionMatrix*e; }`,{ size }); return { all,ball,stars,m,size }; };

  const view=lens(scene,item,{ near:.5,far:4000,room:.92 }), cover=veil(root,[.01,.02,.07]); let want=0, now=0, idle=true, begin=true, open=0, glow;
  return { width:7,height:6,dir:[.2,.2,1],look:[0,0,0],halo:'#7fb0ff',
    set(n) { idle=!n; want=n?Math.log10(n):0; if (begin) { now=want; open=idle?0:1; } },
    update(t,dt) {
      glow??=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; u.time.value=t; const g=begin||!dt?1:glide(dt,4.5); now+=(want-now)*g; if (Math.abs(want-now)<.0008) now=want; open+=((idle?0:1)-open)*g; if (Math.abs((idle?0:1)-open)<.002) open=idle?0:1;
      const l=now, out=cover(l>EDGE+.001,begin?0:dt); if (out&&!far) far=wrap(); if (far) far.all.visible=out; near.visible=!out; const thin=clamp((view.wide-.35)/.8); view.used=0; begin=false;
      if (out) { const k=clamp((l-EDGE)/(9-EDGE)); far.ball.u.uTime.value=t; far.ball.all.rotation.y=-1.15+t*.02; far.m.geometry.setDrawRange(0,Math.round(1600*(MOST/1600)**k)); far.size.value=mix(.030,.052,k); view.turn=0; view.tilt=.12; for (let i=0; i<8; i++) view.put(1.24*Math.cos(i*tau/8),1.24*Math.sin(i*tau/8),0); return; }
      const n=idle&&open===0?0:Math.max(idle?0:1,Math.round(10**Math.min(l,EDGE))), lean=mix(.30,.98,thin); ship.rotation.set(-.10+.012*Math.sin(t*.31),0,-lean); ship.rotation.order='ZXY'; ship.position.y=.12*Math.sin(t*.4);
      petals.forEach((q,i)=>{ q.rotation.z=(i?1:-1)*1.42*smooth(0,1,open); }); load.visible=open>.01; fire.material.uniforms.k.value=1-open; fire.visible=open<.99; swarm.visible=n>0&&open>.3;
      if (n>PLAIN&&!cloud) gather(); big.count=n<=FINE?n:0; small.count=n>FINE&&n<=PLAIN?n:0; big.visible=big.count>0; small.visible=small.count>0; if (cloud) { cloud.visible=n>PLAIN; cloud.geometry.setDrawRange(0,n); }
      // Alles wat in beeld moet: de raket en de hele waaier.
      const R=reach(Math.max(.5,10**Math.min(l,EDGE)))*(1+.13*smooth(2.6,4,l)), c=Math.cos(lean), s=Math.sin(lean), at=(x,y)=>view.put(x*c+y*s,y*c-x*s,0), q=smooth(0,1,open); view.turn=.10+.02*Math.sin(t*.11); view.tilt=.30;
      at(0,mix(-10.5,-8.8,q)); at(-2,-6); at(2,-6); at(0,mix(HINGE+NOSE+.6,MOUTH,q)); if (q>.01) { for (const a of [-.5,-.25,0,.25,.5]) at(q*(R+1)*Math.sin(a*FAN),MOUTH-1.2+q*(R+1.2)*Math.cos(a*FAN)); for (const e of [-1,1]) at(e*(1.6+6.3*q),HINGE+1.4*q); }
    } };
}
