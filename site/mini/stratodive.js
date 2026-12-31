// Een vrije val vanaf de rand van de ruimte. Langzaam hangt hij plat op zijn buik; hoe sneller, hoe steiler hij duikt en hoe langer de strepen. Heel hoge gokken gloeien als een vallende ster.
import * as THREE from 'three';
import { Clay, join, noise, orb } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';

const WHITE='#e9ecf2', GREY='#8d97ad', DARK='#2a3047', TRIM='#e2703a', V3=(...p)=>new THREE.Vector3(...p);
/* Kreukels rond een gewricht: ringen dwars op het bot, sterker vlak bij het gewricht. */
const creases=(at,axis,room=.13)=>(x,y,z)=>{ const p=[x,y,z], d=p.reduce((s,v,i)=>s+(v-at[i])*axis[i],0), near=Math.exp(-((d/room)**2)); return .006*near*Math.sin(d*150+6*noise(x*9,y*9,z*9))+.007*(noise(x*16,y*11,z*16)-.5); };
// Elk deel hangt aan zijn eigen gewricht op 0, het bot wijst naar -y.
const upperArm=()=>{ const c=new Clay(WHITE,.04).ball([0,-.01,0],[.098,.1,.1]).limb([0,-.02,0],[0,-.3,0],.082,.068).limb([0,-.115,0],[0,-.135,0],.079,.078,{ c:TRIM,k:.004,edge:.003 }).ball([0,-.3,0],.069); c.rough(creases([0,-.3,0],[0,1,0])); return c.build({ cell:.0125,box:[-.13,-.4,-.13,.13,.12,.13],shade:.6 }); };
const foreArm=()=>{
  const c=new Clay(WHITE,.035).ball([0,0,0],.068).limb([0,0,0],[0,-.24,0],.07,.055).limb([0,-.225,0],[0,-.255,0],.06,.06,{ c:'#b9c1d1',k:.006,edge:.003 }).limb([0,-.262,0],[0,-.275,0],.056,.054,{ c:TRIM,k:.004,edge:.003 });
  c.ball([0,-.325,0],[.052,.062,.034],{ c:DARK,k:.02,edge:.006 });
  for (let i=0; i<4; i++) { const x=-.036+i*.024; c.limb([x,-.36,.002],[x*1.25,-.4,.014],.0155,.0145,{ c:DARK,k:.008,edge:.005 }).limb([x*1.25,-.4,.014],[x*1.3,-.428,.036],.0145,.013,{ c:DARK,k:.008,edge:.005 }); }
  c.limb([.042,-.31,.008],[.072,-.352,.026],.017,.0145,{ c:DARK,k:.012,edge:.005 });
  c.rough((x,y,z)=>y>-.21?creases([0,0,0],[0,1,0],.11)(x,y,z):0); return c.build({ cell:.0095,box:[-.1,-.46,-.09,.11,.09,.09],shade:.6 });
};
const thigh=()=>{ const c=new Clay(WHITE,.05).ball([0,0,0],[.112,.115,.118]).limb([0,0,0],[0,-.42,0],.112,.082).ball([0,-.42,0],.083).slab([.095,-.2,.01],[.05,.17,.12],.02,{ c:'#cfd5e1',k:.012,edge:.005 }); c.rough(creases([0,-.42,0],[0,1,0],.12)); return c.build({ cell:.0145,box:[-.16,-.54,-.16,.16,.16,.16],shade:.6 }); };
const shin=()=>{ const c=new Clay(WHITE,.04).ball([0,0,0],.082).limb([0,0,0],[0,-.32,0],.083,.066).limb([0,-.27,0],[0,-.4,0],.076,.07,{ c:'#c3cad8',k:.008,edge:.004 }).limb([0,-.262,0],[0,-.276,0],.08,.08,{ c:TRIM,k:.004,edge:.003 }).ball([0,-.425,.05],[.062,.062,.14],{ c:'#c3cad8',k:.04,edge:.004 }).slab([0,-.478,.05],[.112,.034,.285],.014,{ c:DARK,k:.008,edge:.004 }); c.rough((x,y,z)=>y>-.24?creases([0,0,0],[0,1,0],.12)(x,y,z):0); return c.build({ cell:.013,box:[-.12,-.52,-.14,.12,.12,.24],shade:.6 }); };
const trunk=()=>{
  const c=new Clay(WHITE,.07).ball([0,.98,0],[.17,.13,.135]).ball([0,1.14,0],[.165,.17,.13]).ball([0,1.32,.005],[.205,.17,.15]).ball([.17,1.41,0],[.1,.085,.095],{ both:true }).limb([0,1.42,0],[0,1.5,0],.115,.115);
  c.rough((x,y,z)=>.006*Math.sin(y*95+5*noise(x*7,y*7,z*7))*Math.exp(-(((y-1.1)/.07)**2))+.008*(noise(x*13,y*9,z*13)-.5));
  const body=c.build({ cell:.0155,box:[-.32,.8,-.2,.32,1.56,.2],shade:.65 });
  // Rugzak met de parachute, borstpaneel, banden en slangen.
  const pack=new Clay('#59627c',.02).slab([0,1.26,-.2],[.33,.46,.15],.05).slab([0,1.3,-.272],[.24,.3,.03],.014,{ c:'#6b7591',k:.008,edge:.004 }).slab([0,1.0,-.19],[.29,.13,.12],.04,{ c:TRIM,k:.012,edge:.004 }).build({ cell:.0155,box:[-.2,.9,-.32,.2,1.54,-.08],shade:.6 });
  const kitted=bake((g,{ box,rod,curve,ring,disc,ball })=>{
    for (const s of [-1,1]) { curve(g,DARK,[[s*.12,1.5,-.12],[s*.135,1.52,.0],[s*.135,1.42,.135],[s*.12,1.28,.165],[s*.1,1.1,.146],[s*.13,.98,.135],[s*.17,.93,.03]],.0135); curve(g,'#aab3c6',[[s*.07,1.19,.18],[s*.17,1.2,.17],[s*.215,1.29,.08],[s*.2,1.34,-.12]],.014); shine(ball(g,TRIM,s*.123,1.34,.166,.016,.022,.01),.5); }
    rod(g,DARK,[-.13,1.33,.158],[.13,1.33,.158],.011);
    const p=box(g,'#b9c1d1',0,1.19,.168,.19,.15,.07,.018); shine(p,.3); box(g,DARK,-.035,1.21,.206,.075,.05,.008,.004); for (let i=0; i<3; i++) shine(disc(g,i?'#5d6884':TRIM,.03+i*.024,1.17,.208,.0085,.012),.5).rotation.x=Math.PI/2;
    const n=ring(g,'#b9c1d1',0,1.51,0,.118,.018); n.rotation.x=Math.PI/2; shine(n,.8); const m=ring(g,TRIM,0,1.49,0,.12,.008); m.rotation.x=Math.PI/2;
  });
  return join([[body],[pack],[kitted]]);
};
// Helm: oor aan oor een gesloten, donker vizier. Nul zit in de nek.
const helmet=()=>{
  const c=new Clay(WHITE,.03).ball([0,.14,-.005],[.15,.165,.165]).limb([0,.0,0],[0,.04,0],.125,.128,{ c:'#b9c1d1',k:.02,edge:.004 }).ball([.15,.13,-.005],[.022,.046,.046],{ both:true,c:'#b9c1d1',k:.008,edge:.003 }).slab([0,.26,-.03],[.05,.09,.2],.02,{ c:TRIM,k:.01,edge:.003 });
  c.ball([0,.14,.075],[.122,.104,.12],{ cut:true,k:.012 });
  const shell=c.build({ cell:.0105,box:[-.19,-.14,-.2,.19,.34,.2],shade:.5 });
  return join([[shell]]);
};
const visorGeo=()=>new THREE.SphereGeometry(1,40,28).scale(.128,.12,.146).translate(0,.14,.012);
const visorSkin=()=>new THREE.ShaderMaterial({ uniforms:{ heat:{ value:0 } },
  vertexShader:'varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*p; }',
  fragmentShader:`varying vec3 n,v; uniform float heat; void main(){ vec3 r=reflect(-v,normalize(n)); float up=r.y+.18*r.x;
    vec3 c=mix(vec3(.10,.30,.62),vec3(.55,.8,1.),smoothstep(-.75,-.12,up)); c=mix(c,vec3(.012,.012,.03),smoothstep(-.1,.02,up)); c+=vec3(1.,.55,.18)*exp(-abs(up+.09)*16.)*.55;
    c=mix(c*vec3(1.05,.8,.5),c,.45); float f=pow(1.-max(dot(n,v),0.),3.); c+=vec3(.35,.45,.8)*f*.6; c+=vec3(1.)*smoothstep(.965,.985,dot(r,normalize(vec3(-.45,.6,.65)))); c+=vec3(1.,.35,.06)*heat*(.3+f);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }` });
const NOISE=`float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n3(p); p=p*2.03+1.7; a*=.5; } return s; }\n`;
const R=46;
function earth(parent,night) {
  const u={ night:{ value:night },time:{ value:0 } };
  const m=new THREE.Mesh(new THREE.SphereGeometry(R,128,96),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:u,
    vertexShader:'varying vec3 o,n,w; void main(){ o=position; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:NOISE+`varying vec3 o,n,w; uniform vec3 night; uniform float time;
      void main(){ vec3 N=normalize(n), V=normalize(cameraPosition-w), q=o*.115; float mu=max(dot(N,V),0.);
        float land=smoothstep(.49,.56,fbm(q*.8+vec3(3.,1.,7.))), dry=fbm(q*2.6+9.);
        vec3 c=mix(vec3(.012,.085,.24),vec3(.03,.2,.38),fbm(q*1.6)); c=mix(c,mix(vec3(.36,.22,.12),vec3(.2,.22,.1),smoothstep(.35,.65,dry)),land*.85);
        vec3 s=q*2.1+vec3(time*.004,0.,0.); float warp=fbm(s+3.), cl=fbm(s*vec3(1.,1.6,1.)+warp*2.1), cloud=smoothstep(.5,.78,cl), sh=smoothstep(.5,.78,fbm((s+vec3(.03,.03,0.))*vec3(1.,1.6,1.)+warp*2.1));
        c*=1.-.4*sh; c=mix(c,vec3(.93,.96,1.),cloud*.92); float sun=.35+.75*clamp(dot(N,normalize(vec3(-.5,.75,.45))),0.,1.); c*=sun;
        float haze=pow(1.-mu,3.2); c=mix(c,vec3(.32,.62,1.),haze*.85); c+=vec3(.5,.8,1.)*pow(1.-mu,14.)*.9;
        float edge=smoothstep(.0,.05,mu), f=smoothstep(26.,7.,length((w.xy-vec2(1.,-6.))*vec2(.8,1.15))); gl_FragColor=vec4(mix(night,c,f),edge);
        #include <colorspace_fragment>
      }` })); m.renderOrder=-5; parent.add(m);
  // De dunne blauwe luchtlaag erboven.
  const air=new THREE.Mesh(new THREE.SphereGeometry(R*1.05,128,96),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,
    vertexShader:'varying vec3 n,w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`varying vec3 n,w; void main(){ float k=clamp(-dot(normalize(n),normalize(cameraPosition-w))/.31,0.,1.), f=smoothstep(26.,7.,length((w.xy-vec2(1.,-4.))*vec2(.8,1.))); vec3 c=mix(vec3(.03,.12,.55),vec3(.35,.72,1.),pow(k,2.5)); gl_FragColor=vec4(c*pow(k,2.2)*f*1.1,1.); }` })); air.renderOrder=-6; parent.add(air);
  return { u,mesh:m,air };
}
/* Alles wat langs hem heen schiet: ijskristallen en flarden nevel, langs +y omhoog. */
function rush(parent,count) {
  const g=new THREE.InstancedBufferGeometry(), q=new THREE.PlaneGeometry(1,1,1,8); g.index=q.index; g.setAttribute('position',q.attributes.position); g.setAttribute('uv',q.attributes.uv);
  const seed=[], kind=[]; for (let i=0; i<count; i++) { const mist=i%9===0, a=rnd(i*3+1)*tau, r=mist?2.2+3.6*rnd(i*5):.95+4.2*rnd(i*5)**.8; seed.push(Math.sin(a)*r*1.15,rnd(i*7),Math.cos(a)*r*.75-(mist?1.6:.4)); kind.push(mist?1:0,rnd(i*11),i/count); }
  g.setAttribute('seed',new THREE.InstancedBufferAttribute(new Float32Array(seed),3)); g.setAttribute('kind',new THREE.InstancedBufferAttribute(new Float32Array(kind),3)); g.instanceCount=count;
  const u={ run:{ value:0 },len:{ value:.1 },amount:{ value:0 },heat:{ value:0 } };
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:u,
    vertexShader:`attribute vec3 seed,kind; uniform float run,len,amount; varying vec2 q; varying float a,mist; void main(){ q=uv; mist=kind.x; float L=len*(.55+.9*kind.y)*mix(1.,1.5,mist), H=17.; float y=mod(seed.y*H+run*(.75+.5*kind.y),H)-H*.5; vec3 p=vec3(seed.x,y+position.y*L,seed.z);
      vec3 side=normalize(cross(normalize((inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-p),vec3(0.,1.,0.))); float w=mix(max(.018+.016*kind.y,.0021*length((modelViewMatrix*vec4(p,1.)).xyz)),.5+.5*kind.y,mist); p+=side*position.x*min(w,mix(L,9.,mist)); a=step(kind.z,amount)*(1.-smoothstep(5.,8.4,abs(y))); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader:`uniform float heat,len; varying vec2 q; varying float a,mist; void main(){ float x=1.-abs(q.x*2.-1.), y=q.y; float k=smoothstep(0.,mix(1.,.9,mist),x)*smoothstep(0.,.55,y)*smoothstep(1.,.72,y); vec3 c=mix(vec3(.75,.88,1.),vec3(1.,.5,.16),heat); gl_FragColor=vec4(c*k*a*mix(.85,.10,mist),1.); }` })); m.frustumCulled=false; m.renderOrder=4; parent.add(m); return u;
}
/* Gloeiende boeggolf bij snelheden van een ruimtesteen. */
function plasma(parent) {
  const u={ heat:{ value:0 },time:{ value:0 } }, pts=[]; for (let i=0; i<=40; i++) { const k=i/40; pts.push(new THREE.Vector2(.02+1.15*Math.sqrt(k)*(1-.12*k),-1.75+5.4*k)); }
  const m=new THREE.Mesh(new THREE.LatheGeometry(pts,56),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:u,
    vertexShader:'varying vec3 n,v,o; void main(){ o=position; vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*p; }',
    fragmentShader:NOISE+`varying vec3 n,v,o; uniform float heat,time; void main(){ float f=pow(1.-abs(dot(normalize(n),v)),1.6), y=(o.y+1.75)/5.4, fl=fbm(vec3(o.x*2.2,o.y*.9-time*9.,o.z*2.2)); vec3 c=mix(vec3(1.,.82,.5),vec3(1.,.26,.04),smoothstep(0.,.45,y)); float a=heat*(f*1.05+.2)*(.45+1.1*fl)*(1.-smoothstep(.3,1.,y+.25*fl)); gl_FragColor=vec4(c*1.5,clamp(a,0.,.95));
#include <colorspace_fragment>
 }` })); m.renderOrder=5; m.frustumCulled=false; parent.add(m); return u;
}
let shapes;
export function stratodive(root,kit) {
  shapes??={ trunk:trunk(),head:helmet(),visor:visorGeo(),ua:upperArm(),fa:foreArm(),th:thigh(),sh:shin() };
  const { group,mesh }=kit, night=root.parent.background, world=group(root), paint=matte({ roughness:.62 });
  mood(root,{ sky:1.0,key:3.3,rim:3.4,skyColor:'#c6d4ff',groundColor:'#3f86d8',keyColor:'#fff3df',rimColor:'#8cc4ff',from:[-6,8,7] });
  const { u:eu,mesh:globe,air }=earth(world,night); for (const m of [globe,air]) m.position.set(3,-R-3.1,-15); world.rotation.z=.2;
  const stars=[]; for (let i=0; i<150; i++) stars.push((rnd(i*3)-.5)*70,2+rnd(i*5)*34,-34-rnd(i)*6); const sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.Float32BufferAttribute(stars,3)); const sky=new THREE.Points(sg,new THREE.PointsMaterial({ color:'#dfe7ff',size:.13,transparent:true,opacity:.75,depthWrite:false })); sky.renderOrder=-7; root.add(sky);
  const man=group(world), body=group(man); body.scale.setScalar(2.62); const core=group(body,0,-1.12,0);
  mesh(core,shapes.trunk,paint); const head=group(core,0,1.5,0); mesh(head,shapes.head,paint); const visor=visorSkin(); mesh(head,shapes.visor,visor);
  const limb=(s,x,y,a,b,len)=>{ const up=group(core,s*x,y,0), low=group(up,0,-len,0); up.rotation.order=low.rotation.order='ZXY'; const m=mesh(up,a,paint), q=mesh(low,b,paint); m.scale.x=q.scale.x=s; return { up,low,s }; };
  const mirrored=g=>{ const c=g.clone(); c.applyMatrix4(new THREE.Matrix4().makeScale(-1,1,1)); const i=c.index.array.slice(); for (let q=0; q<i.length; q+=3) [i[q],i[q+1]]=[i[q+1],i[q]]; c.setIndex(new THREE.BufferAttribute(i,1)); return c; };
  shapes.left??={ ua:mirrored(shapes.ua),fa:mirrored(shapes.fa),th:mirrored(shapes.th),sh:mirrored(shapes.sh) };
  const pair=(x,y,a,b,len)=>[-1,1].map(s=>{ const l=limb(s,x,y,s>0?shapes.left[a]:shapes[a],s>0?shapes.left[b]:shapes[b],len); l.up.children.forEach(m=>m.isMesh&&(m.scale.x=1)); l.low.children.forEach(m=>m.isMesh&&(m.scale.x=1)); return l; });
  const arms=pair(.225,1.42,'ua','fa',.3), legs=pair(.1,.93,'th','sh',.42);
  const lines=rush(world,210), fire=plasma(man), flare=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#ff8a34',transparent:true,opacity:0,depthWrite:false })); flare.scale.set(10,10,1); flare.position.set(0,-.7,-1.6); man.add(flare); const bow=flare.clone(); bow.material=flare.material.clone(); bow.material.blending=THREE.AdditiveBlending; bow.scale.set(3.6,2.4,1); bow.position.set(.2,-1.95,.5); man.add(bow);
  // Hoofdrichting (y) en borstrichting (z) van een houding, als draaiing.
  const turn=(y,z)=>{ const Y=V3(...y).normalize(), X=Y.clone().cross(V3(...z)).normalize(), Z=X.clone().cross(Y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Z)); };
  const flat=turn([.74,-.22,.62],[-.05,-1,.1]), dive=turn([.12,-1,.12],[.5,.1,.85]);
  let want=0, now=0, first=true, run=0;
  return {
    height:6.4,width:6.6,dir:[0,.5,10],look:[0,-.1,0],halo:'#5f93ff',
    set(n) { want=n; },
    update(t,dt) {
      const e=Math.log10(1+want); now+=(e-now)*(first?1:glide(dt,4)); first=false; const v=10**now-1;
      const k=smooth(1.9,3.0,now), hot=smooth(3.65,4.7,now), pace=Math.max(0,now-.5), shake=.012*smooth(2,3.6,now);
      run+=dt*(1.2*pace+1.0*pace**2.6); lines.run.value=run; lines.len.value=.05+.055*pace**3.1; lines.amount.value=smooth(.6,3.4,now)*.92+.08*Math.min(1,v); lines.heat.value=hot; fire.heat.value=hot*1.25; fire.time.value=t%50; flare.material.opacity=hot*.9; bow.material.opacity=hot*.85; visor.uniforms.heat.value=hot; eu.time.value=t;
      body.quaternion.copy(flat).slerp(dive,k); man.position.set(Math.sin(t*37)*shake,Math.sin(t*1.1)*.07+Math.sin(t*43)*shake,0); man.rotation.set(.03*Math.sin(t*.8),.05*Math.sin(t*.55),.03*Math.sin(t*.9));
      const m=(a,b)=>a+(b-a)*k, wob=.05*Math.sin(t*1.7)*(1-k*.6);
      head.rotation.x=m(-.72,-.18);
      for (const [i,{ up,low,s }] of arms.entries()) { up.rotation.set(m(.28,.42),0,s*(m(1.45,.42)+wob*(i?1:-1))); low.rotation.set(m(-.35,-.12),0,s*m(1.15,.06)); }
      for (const [i,{ up,low,s }] of legs.entries()) { up.rotation.set(m(.22,.12),s*.15,s*(m(.42,.16)+wob*.6*(i?-1:1))); low.rotation.set(m(.95,.16),0,0); }
    },
  };
}
