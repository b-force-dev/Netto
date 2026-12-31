// Een Rüppells gier zweeft steeds hoger: eerst boven de savanne, dan boven de wolken, en rond de elf kilometer vliegt er een vliegtuig mee.
import * as THREE from 'three';
import { Clay, join, orb, noise, mirror } from '../clay.js';
import { matte, blotTexture } from '../studio.js';
import { makeGlobe } from '../globe.js';
import { rnd, V, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { follow, smooth } from './diorama.js';
import { plume, lay } from './hen.js';
import { airliner } from './airliner.js';

const DARK='#5a3f2c', EDGE='#e8cfa4', QUILL='#2e211c', RUFF='#fbf3e4';

// Kop naar +z, rug naar +y. De rechtervleugel ligt langs +x en krijgt zijn draaipunt in de schouder.
function bird() {
  const c=new Clay(DARK,.12);
  c.ball([0,0,-.05],[.36,.3,.72]).ball([0,.02,.42],[.33,.29,.36]).ball([0,.03,-.72],[.2,.14,.36],{k:.16});
  c.ball([0,.05,.76],[.29,.25,.2],{c:RUFF,k:.07,edge:.06}).limb([0,.06,.8],[0,-.0,1.16],.135,.1,{c:'#d9c3ab',k:.06,edge:.05}).ball([0,.02,1.28],[.115,.115,.16],{c:'#cdb7a4',k:.05,edge:.05});
  c.limb([0,.0,1.4],[0,-.02,1.52],.07,.05,{c:'#e8b04a',k:.03,edge:.02}).limb([0,-.02,1.52],[0,-.1,1.585],.045,.014,{c:'#7a6a60',k:.02,edge:.02});
  c.rough((x,y,z)=>z>1?0:(noise(x*14,y*14,z*8)-.5)*.02);
  const L=[[c.build({cell:.05,box:[-.6,-.5,-1.2,.6,.6,1.7],shade:.5})]];
  for (const s of [-1,1]) L.push([orb(s*.098,.055,1.32,.02,.024,.024,[0,0,0],10),'#1a1210',{gloss:1}]);
  // Rug en flanken met geschubde veren, een donzige witte kraag.
  const scale=plume(.17,.24,DARK,{edge:EDGE,point:.85});
  for (let r=0; r<13; r++) for (let i=0; i<11; i++) { const a=((i+(r%2)*.5)/10-.5)*3.3, z=-.72+r*.105, k=Math.sqrt(Math.max(.05,1-((z+.02)/.98)**2)); L.push([lay(scale,V(Math.sin(a)*.37*k,.015+Math.cos(a)*.31*k,z),V(Math.sin(a),Math.cos(a),0),V(0,0,-1),.06,.9+.2*rnd(r*11+i))]); }
  const fluff=plume(.08,.2,RUFF,{point:.35});
  for (let r=0; r<4; r++) for (let i=0; i<18; i++) { const a=(i+r*.5)/18*tau, d=V(Math.sin(a),Math.cos(a),0), q=.2-.025*r; L.push([lay(fluff,V(d.x*q*1.1,.06+d.y*q,.86-.055*r+.02*rnd(i)),V(d.x,d.y,.5),V(d.x*.9,d.y*.9,-1),.1,1+.3*rnd(i+r*7))]); }
  // Korte waaierstaart.
  const tail=plume(.2,.62,QUILL,{point:.9,shaft:'#6b5140'}); for (let i=-4; i<=4; i++) L.push([lay(tail,V(i*.045,.05-.008*Math.abs(i),-.86),V(i*.03,1,0),V(i*.16,.0,-1),0,1-.02*Math.abs(i))]);
  return join(L);
}
function wing() {
  // Middellijn van de arm: schouder, pols en vingertop. dir = kant waar de veer heen wijst, van recht naar achteren tot bijna opzij.
  const path=new THREE.CatmullRomCurve3([V(.1,.05,.36),V(.75,.13,.5),V(1.5,.2,.62),V(2.1,.2,.52),V(2.42,.18,.36)]), L=[], arm=new Clay(DARK,.08);
  for (let i=0; i<9; i++) { const a=path.getPoint(i/9), b=path.getPoint((i+1)/9), r=.125-.085*i/9; arm.limb([a.x,a.y-.03,a.z],[b.x,b.y-.03,b.z],r,r-.009); }
  L.push([arm.build({cell:.045,box:[-.1,-.2,-.1,2.7,.45,.9],shade:.35})]);
  const row=(n,from,to,geo,long,back,lift,turn)=>{ for (let i=0; i<n; i++) { const k=i/(n-1), t=from+(to-from)*k, p=path.getPoint(t), a=turn(t); p.y+=lift-.0015*i; p.z-=back; L.push([lay(geo,p,V(-.04,1,.04),V(Math.sin(a),-.02,-Math.cos(a)),.0,long(k,i))]); } };
  const lean=t=>.08+.32*t;
  // Handpennen: tien losse vingers die aan de top iets omhoog buigen.
  for (let i=0; i<10; i++) { const k=i/9, t=.66+.34*k, p=path.getPoint(t), a=.34+1.12*k**.9; p.y-=.01+.004*i; L.push([lay(plume(.24-.04*k,1.38-.12*Math.abs(k-.55),QUILL,{point:.55,shaft:'#755a46',bend:.05+.1*k,rows:9}),p,V(-.05,1,.05),V(Math.sin(a),.02+.05*k,-Math.cos(a)),0,1)]); }
  row(17,.0,.68,plume(.23,1.12,QUILL,{point:.9,shaft:'#6b5140',rows:8}),(k)=>.92+.14*Math.sin(k*3),.02,-.01,lean);
  row(19,.0,.86,plume(.2,.66,'#4b3527',{edge:EDGE,point:.85}),k=>1-.12*k,.0,.022,lean);
  row(21,.0,.9,plume(.17,.42,DARK,{edge:EDGE,point:.85}),k=>1-.1*k,-.02,.045,lean);
  row(23,.0,.93,plume(.15,.27,'#6a4c36',{edge:EDGE,point:.85}),k=>1-.1*k,-.05,.065,lean);
  row(24,.0,.95,plume(.13,.17,'#7a5a42',{edge:EDGE,point:.85}),k=>1-.1*k,-.09,.07,lean);
  return join(L);
}
const acacia = () => {
  const c=new Clay('#5f8a3a',.12); c.ball([0,1.0,0],[.75,.14,.7]).ball([-.45,.9,.2],[.42,.11,.4]).ball([.5,.93,-.1],[.45,.12,.42]);
  c.tube([[0,0,0],[.04,.4,0],[-.02,.62,0]],[.07,.05,.045],{c:'#6b4a30',k:.02,edge:.02}).limb([0,.55,0],[-.42,.86,.12],.035,.025,{c:'#6b4a30',k:.02}).limb([0,.55,0],[.42,.88,-.06],.035,.025,{c:'#6b4a30',k:.02});
  return join([[c.build({cell:.07,box:[-1.3,-.1,-.9,1.3,1.3,.9],shade:.6})]]);
};

let shapes;
export function highFlyer(root,kit) {
  shapes ??= { body:bird(),right:wing(),tree:acacia(),jet:airliner() }; shapes.left??=mirror(shapes.right);
  const { group,mesh,batch }=kit, lamps=root.parent.children.filter(o=>o.isLight);
  mood(root,{sky:1.5,key:3.2,rim:2.2,skyColor:'#f0f7ff',groundColor:'#8a7a55',keyColor:'#ffeccb',rimColor:'#a8d8ff',from:[-5,9,7]});
  const feathers=matte({side:THREE.DoubleSide,roughness:.85}), gier=group(root), body=group(gier); mesh(body,shapes.body,feathers);
  const wings=[[1,shapes.right],[-1,shapes.left]].map(([s,g])=>{ const w=group(body,s*.2,.08,0); mesh(w,g,feathers); return [s,w]; });
  // Ruimtehelm: boven de negentien kilometer kan niemand zonder.
  const helmet=mesh(body,new THREE.SphereGeometry(.42,32,20),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{},vertexShader:'varying vec3 n,e; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); e=-p.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*p; }',fragmentShader:'varying vec3 n,e; void main(){ vec3 N=normalize(n),E=normalize(e); float f=pow(1.-max(dot(N,E),0.),2.4); vec3 r=reflect(-E,N); vec2 b=abs(r.xy-vec2(-.45,.5))-vec2(.12,.16); gl_FragColor=vec4(vec3(.7,.9,1.)*(f*.95+.05)+vec3(1.)*(1.-smoothstep(-.03,.06,max(b.x,b.y)))*.75,1.); }'}),0,.03,1.2);
  const collar=mesh(body,new THREE.TorusGeometry(.3,.05,10,36),'#e9eef6',0,.05,.9);

  // Het land onder hem. Hoe hoger, hoe fijner het patroon; twee lagen lopen in elkaar over zodat het altijd klopt.
  const u={ zoom:{value:1},haze:{value:0},drift:{value:0},fade:{value:1} };
  const land=mesh(root,new THREE.PlaneGeometry(70,44,1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:u,
    vertexShader:'varying vec2 p; varying float far; void main(){ p=position.xz; vec4 q=modelViewMatrix*vec4(position,1.); far=-q.z; gl_Position=projectionMatrix*q; }',
    fragmentShader:`varying vec2 p; varying float far; uniform float zoom,haze,drift,fade;
      float h(vec2 q){ q=fract(q*vec2(123.34,456.21)); q+=dot(q,q+45.32); return fract(q.x*q.y); }
      float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      vec3 patch_(vec2 q){ float a=n(q*.42)*.6+n(q*1.1+7.)*.28+n(q*2.9)*.12, river=abs(n(q*.23+31.)-.5+.06*(n(q*1.3)-.5)); vec3 c=mix(vec3(.62,.47,.2),vec3(.36,.44,.14),smoothstep(.36,.62,a)); c=mix(c,vec3(.76,.6,.3),smoothstep(.62,.78,n(q*.7+50.))*.6); c=mix(c,vec3(.2,.34,.13),smoothstep(.05,.02,river)*.7); return mix(c,vec3(.13,.36,.5),smoothstep(.017,.008,river)); }
      void main(){ float L=log2(zoom)*.5, i=floor(L), f=L-i; vec2 q=p+vec2(0.,-drift); vec3 c=mix(patch_(q*exp2(2.*f)+i*17.),patch_(q*exp2(2.*f-2.)+(i+1.)*17.),smoothstep(.0,1.,f));
        c=mix(c,vec3(.33,.58,.86),haze); float a=(1.-smoothstep(.3,1.,length(p/vec2(33.,20.))));
        gl_FragColor=vec4(c,a*fade); #include <colorspace_fragment>
      }`.replace('; #include',';\n#include') }));
  land.renderOrder=-6;
  const trees=batch(root,shapes.tree,matte(),26);
  // Wolken: zachte vlokken die als een dek voorbijkomen.
  const cloudM=new THREE.MeshBasicMaterial({map:blotTexture(),color:'#ffffff',transparent:true,depthWrite:false,opacity:.8}), puffs=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),cloudM,240); puffs.frustumCulled=false; puffs.renderOrder=-4; root.add(puffs);
  const spots=Array.from({length:240},(_,i)=>{ const b=i%20, a=rnd(b*7+3)*tau, r=6+11*rnd(b+31), s=1.0+1.4*rnd(b+60), k=rnd(i+500)*2-1; const h=rnd(i+900)*(1-k*k*.75); return { cx:Math.sin(a)*r*1.25,cz:-9+Math.cos(a)*r*.8,x:k*1.7*s,z:(rnd(i+800)-.5)*1.4,y:(h-.3)*1.05*s,s:s*(.75+.75*rnd(i+70))*(1-.45*k*k),lit:.7+.3*Math.min(1,h*1.5) }; });
  const night=new THREE.Sprite(new THREE.SpriteMaterial({map:blotTexture(),color:'#02061c',transparent:true,depthWrite:false,opacity:0})); night.position.set(0,-6,-44); night.scale.set(150,120,1); night.renderOrder=-9; root.add(night);
  const stars=batch(root,new THREE.SphereGeometry(1,5,4),new THREE.MeshBasicMaterial({color:'#eef3ff',transparent:true,opacity:0}),130); stars.mesh.renderOrder=-8;
  stars.update(130,(o,i)=>{ o.position.set((rnd(i)-.5)*76,(rnd(i+200)-.62)*48,-41); o.scale.setScalar(.04+.13*rnd(i+3)**3); });
  const earth=makeGlobe(1); root.add(earth.group); earth.group.visible=false;
  const jet=group(root), plane=mesh(jet,shapes.jet,matte({roughness:.45})); plane.rotation.y=-2.62; plane.scale.setScalar(.92);
  const walk=follow(5), o=new THREE.Object3D(), tone=new THREE.Color();
  let drift=0, shown=false;
  return {
    height:6.6,width:7.4,dir:[0,2.5,10],look:[0,-.25,0],halo:'#7fc0ff',
    set(n,real) { walk.set(n); shown=!!(n&&real); },
    update(t,dt) {
      const real=walk.step(dt), n=real||900, k=clamp(Math.log10(1+n/20)/3.2);
      const dark=smooth(4000,70000,n), space=smooth(80000,190000,n), far=smooth(300,26000,n);
      drift=(drift+dt*(.9-.6*far))%1e4;
      // Land.
      const low=-2.1-1.4*smooth(0,60,n)-2.6*far; u.zoom.value=1+n/14; u.haze.value=.6*smooth(500,16000,n); u.drift.value=drift; u.fade.value=1-space; land.position.set(0,low,-7); land.visible=space<1;
      const small=1/(1+n/26); trees.update(small>.03?26:0,(o,i)=>{ const x=(rnd(i+5)*2-1)*(5+7/small*.35), z=(((rnd(i+50)*34+drift)%34)-28); o.position.set(x+(x<0?-1:1)*1.6*small,low,z); o.rotation.y=i*1.7; o.scale.setScalar(small*(1.25+.7*rnd(i+8))*Math.min(1,(6-z)/3)*Math.min(1,(z+28)/6)); });
      // Het wolkendek hangt rond de drie kilometer.
      const deck=n<3000?3.6*(1-smooth(250,3000,n))-1.2*smooth(250,3000,n):-1.2-2.2*smooth(3000,14000,n), size=n<3000?1:1-.45*smooth(3000,30000,n), see=real||n?(.0+.92*smooth(200,900,n))*(1-smooth(30000,120000,n)):0;
      cloudM.opacity=.5*see; puffs.visible=see>.01;
      if (puffs.visible) { spots.forEach((p,i)=>{ let z=p.cz*size+((drift*.35)%30); z=((z+24)%30+30)%30-24; const edge=clamp((z+24)/5)*clamp((4.5-z)/4), m=size*edge; o.position.set(p.cx*size*(1+.5*(1-size))+p.x*m,deck+p.y*m,z+p.z*m); o.scale.set(p.s*size*2.3,p.s*size*1.5,1); o.scale.multiplyScalar(Math.max(.001,edge)); o.updateMatrix(); puffs.setMatrixAt(i,o.matrix); puffs.setColorAt(i,tone.setRGB(p.lit*.93,p.lit*.97,Math.min(1,p.lit*1.12))); }); puffs.instanceMatrix.needsUpdate=true; puffs.instanceColor.needsUpdate=true; }
      // Lucht, sterren en uiteindelijk de hele aardbol.
      night.material.opacity=.97*dark; stars.mesh.material.opacity=smooth(20000,90000,n); stars.mesh.visible=stars.mesh.material.opacity>0;
      earth.group.visible=space>0; if (space>0) { const r=17*(1e5/Math.max(1e5,n))**.36, away=clamp(Math.log10(Math.max(n,1e5)/1e5)/3); earth.group.scale.setScalar(r*(.9+.1*space)); earth.group.position.set(5.2*away,-(r+6.2)*(1-away)-6.6*away-5*(1-space),-7-r); earth.turn.rotation.y=t*.03+1.2; }
      lamps[0].intensity=1.5-.75*dark; 
      // Pas bij de onthulling komt er een vliegtuig langs, op zijn eigen hoogte.
      const y=(11300-n)*.0011; jet.visible=shown&&Math.abs(y)<9; jet.position.set(2.3+.1*Math.sin(t*.4),1.55+y+.05*Math.sin(t*.7),-9.5); jet.rotation.z=.02*Math.sin(t*.5);
      // Zweven: vleugels iets omhoog, af en toe een trage slag.
      const beat=Math.max(0,Math.sin(t*.42))**14, flap=Math.sin(t*4.4)*beat*.34;
      gier.position.set(-.42+.12*Math.sin(t*.35),.12*Math.sin(t*.6)-.25+.05*flap,1.0); gier.rotation.set(.3+.03*Math.sin(t*.5),-.72+.07*Math.sin(t*.27),.2+.07*Math.sin(t*.31),'YXZ'); gier.scale.setScalar(1.06);
      for (const [s,w] of wings) w.rotation.set(0,0,s*(.1+.03*Math.sin(t*.9+s)+flap));
      const cap=smooth(27000,38000,n); helmet.visible=collar.visible=cap>0; helmet.scale.setScalar(Math.max(.001,cap)); collar.scale.setScalar(Math.max(.001,cap));
    },
  };
}
