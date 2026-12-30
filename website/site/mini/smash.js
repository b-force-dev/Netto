// Een veren shuttle schiet weg van het racket, kurk vooruit. Hoe harder de smash, hoe verder het racket achterblijft en hoe langer de streep.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { Clay, join, wire } from '../clay.js';
import { matte, blotTexture } from '../studio.js';
import { rnd, V, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { follow, smooth } from './diorama.js';

// Kurk naar +z, veren naar achteren. Zestien overlappende veren, twee ringen draad en een groen lint.
function shuttle() {
  const L=[], F=16, line=s=>[.2+.5*s**1.15,-.12-1.62*s];
  const cork=new THREE.LatheGeometry([[0,.42],[.09,.41],[.19,.36],[.27,.25],[.305,.1],[.3,-.06],[.285,-.17],[0,-.18]].map(([x,y])=>new THREE.Vector2(x,y)),36).rotateX(Math.PI/2);
  L.push([cork,'#fbf1dc',{gloss:.45}],[new THREE.CylinderGeometry(.306,.304,.085,36,1,true).rotateX(Math.PI/2).translate(0,0,-.03),'#1f9d6b',{gloss:.3}]);
  for (let i=0; i<F; i++) {
    const a=i/F*tau, pos=[], clr=[], idx=[], R=9, C=4, turn=new THREE.Matrix4().makeRotationZ(-a);
    L.push([wire([0,.3,.65,.98].map(s=>{ const [r,z]=line(s); return [0,r+.012,z]; }),.014,5,8).applyMatrix4(turn),'#f6e3b6']);
    for (let r=0; r<=R; r++) for (let c=0; c<=C; c++) { // vaan: smal beginnen, breed eindigen met een schuine ronde punt
      const s=.4+.62*r/R, u=c/C*2-1, [q,z]=line(s), k=(s-.4)/.62, w=.035+.155*Math.sin(Math.min(1,k*1.35)*Math.PI/2)*(k>.8?Math.sqrt(Math.max(0,1-((k-.8)/.215)**2)):1), t=.17;
      pos.push(u*w,q+u*w*t+.012*(1-u*u),z-.035*u*k); const shade=(.5+.4*Math.min(1,k*1.3))*(1-.3*Math.max(0,-u))*(Math.abs(Math.sin(k*40+Math.abs(u)*5))>.9?.9:1); clr.push(shade,shade*.985,shade*.95);
      if (r<R&&c<C) { const p=r*(C+1)+c, n=p+C+1; idx.push(p,p+1,n,p+1,n+1,n); }
    }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); g.computeVertexNormals(); L.push([g.applyMatrix4(turn)]);
  }
  for (const s of [.2,.37]) { const [r,z]=line(s); L.push([new THREE.TorusGeometry(r+.016,.012,6,48).translate(0,0,z),'#e8f4ee']); }
  return join(L);
}
// Racket met het blad in het vlak x-y; het blad staat om de oorsprong en de steel wijst naar beneden.
const racket = () => bake((g,{curve,rod,disc,group,box})=>{
  const a=1.62,b=2.0, oval=Array.from({length:40},(_,i)=>{ const q=i/40*tau; return [Math.sin(q)*a*(1-.05*Math.cos(q)),Math.cos(q)*b,0]; });
  shine(curve(g,'#ff5a3c',oval,.085,true),.8); shine(curve(g,'#ffd9a8',oval.map(([x,y])=>[x*.972,y*.977,0]),.05,true),.5);
  for (let i=-9; i<=9; i++) { const x=i*.165, h=b*.97*Math.sqrt(Math.max(0,1-(x/(a*.97))**2)); if (h>.2) rod(g,'#f8fbff',[x,-h,.008],[x,h,.008],.0085); }
  for (let i=-11; i<=11; i++) { const y=i*.168, w=a*.96*Math.sqrt(Math.max(0,1-(y/(b*.97))**2)); if (w>.2) rod(g,'#f8fbff',[-w,y,-.008],[w,y,-.008],.0085); }
  shine(rod(g,'#ff5a3c',[0,-b,0],[0,-b-.35,0],.1),.8); shine(rod(g,'#22314f',[0,-b-.2,0],[0,-b-2.1,0],.055),.8);
  disc(g,'#ffd9a8',0,-b-2.15,0,.12,.2,.075,20); disc(g,'#22314f',0,-b-2.95,0,.15,1.5,.13,8); for (let i=0; i<9; i++) disc(g,i%2?'#2c3e63':'#1b2844',0,-b-2.32-i*.155,0,.152,.13,.146,8).rotation.z=.12; disc(g,'#ffd9a8',0,-b-3.72,0,.17,.08,.17,20);
});

let shapes;
export function smash(root,kit) {
  shapes ??= { shuttle:shuttle(),racket:racket() };
  const { group,mesh }=kit;
  mood(root,{sky:1.3,key:2.7,rim:2.6,skyColor:'#e4f4ff',groundColor:'#0c5a72',keyColor:'#fff3de',rimColor:'#7fe6ff',from:[-4,8,8]});
  // Bij hoge snelheid knijpt de lucht de veren samen; dat gebeurt echt.
  const squeeze={value:0}, clock={value:0}, bend={ key:'veren',uniforms:{squeeze,clock},head:'uniform float squeeze,clock;\n',body:'float back=clamp(-position.z/1.75,0.,1.); float flap=1.-squeeze*back*(.36+.03*sin(clock*60.+atan(position.x,position.y)*4.)); transformed.xy*=flap;\n' };
  const feather=matte({side:THREE.DoubleSide,roughness:.72},bend), way=V(.80,.16,.60).normalize(), face=new THREE.Quaternion().setFromUnitVectors(V(0,0,1),way);
  const fly=group(root), bird=group(fly); fly.quaternion.copy(face); mesh(bird,shapes.shuttle,feather); bird.scale.setScalar(1.42);
  const ghosts=[1,2].map(i=>{ const g=group(root), m=matte({side:THREE.DoubleSide,transparent:true,opacity:0,depthWrite:false},bend); mesh(g,shapes.shuttle,m).renderOrder=3-i; g.scale.setScalar(1.42*(1-.04*i)); return { g,m,i }; });
  const bat=group(root), blade=group(bat); mesh(blade,shapes.racket,matte({roughness:.5}));
  // Strepen lucht van het racket naar de rand van de veren.
  const N=30, S=30, pos=[], idx=[], u={ a:{value:V()},b:{value:V()},c:{value:V()},side:{value:V()},up:{value:V()},power:{value:0},clock,rush:{value:0},hot:{value:0},wide:{value:1} };
  for (let i=0; i<N; i++) for (let j=0; j<=S; j++) for (const k of [-1,1]) { pos.push(j/S,k,i); if (j<S&&k<0) { const p=(i*(S+1)+j)*2; idx.push(p,p+1,p+2,p+1,p+3,p+2); } }
  const air=new THREE.BufferGeometry(); air.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); air.setIndex(idx);
  const streak=mesh(root,air,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:u,
    vertexShader:`uniform vec3 a,b,c,side,up; uniform float wide; varying vec2 v; varying float id;
      float r(float n){ return fract(sin(n*127.1+11.7)*43758.5453); }
      vec3 at(float s){ vec3 p=mix(mix(a,b,s),mix(b,c,s),s); float q=position.z*2.39996, w=(.18+.82*sqrt(r(position.z+3.)))*mix(.82,.42,s)*wide; return p+(side*sin(q)+up*cos(q))*w; }
      void main(){ float s=position.x; id=position.z; vec4 p=modelViewMatrix*vec4(at(s),1.), n=modelViewMatrix*vec4(at(s+.02),1.); vec2 d=normalize(n.xy-p.xy+1e-5); float fat=(.012+.05*r(id+9.)*r(id+5.))*mix(1.,.5,s); p.xy+=vec2(-d.y,d.x)*position.y*fat; v=vec2(s,position.y); gl_Position=projectionMatrix*p; }`,
    fragmentShader:`uniform float power,clock,rush,hot; varying vec2 v; varying float id;
      float r(float n){ return fract(sin(n*127.1+11.7)*43758.5453); }
      void main(){ float len=.45+.55*r(id+21.), fade=smoothstep(len,.0,v.x)*smoothstep(0.,.03,v.x), dash=.62+.38*sin(v.x*(9.+r(id)*8.)+id*3.+clock*rush); vec3 c=mix(mix(vec3(.55,.95,1.),vec3(1.),r(id+2.)),vec3(1.,.55,.2),hot); gl_FragColor=vec4(c*fade*dash*(1.-v.y*v.y)*power,1.); }`}));
  streak.frustumCulled=false; streak.renderOrder=1;
  // Voorbij de geluidssnelheid staat er een schokgolf om de kurk; nog veel harder gaat hij gloeien.
  const shock=mesh(fly,new THREE.CylinderGeometry(.03,2.1,3.2,64,1,true).rotateX(Math.PI/2),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{power:{value:0},hot:u.hot},vertexShader:'varying vec3 n,e; varying float s; void main(){ s=uv.y; vec4 p=modelViewMatrix*vec4(position,1.); e=-p.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*p; }',fragmentShader:'varying vec3 n,e; varying float s; uniform float power,hot; void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(e))),2.2); gl_FragColor=vec4(mix(vec3(.6,.93,1.),vec3(1.,.6,.25),hot)*f*power*smoothstep(0.,.75,s)*(1.-smoothstep(.96,1.,s)*.4),1.); }' }),0,0,-.72); shock.renderOrder=4;
  const ember=new THREE.Sprite(new THREE.SpriteMaterial({map:blotTexture(),color:'#ff6a1e',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0})); ember.position.z=.5; fly.add(ember);
  const walk=follow(6), tail=V(), away=V(), mid=V();
  let roll=0;
  return {
    height:6.6,width:7.6,dir:[0,.7,10],look:[0,0,0],halo:'#38c9dc',
    set(n) { walk.set(n); },
    update(t,dt) {
      clock.value=t%60; const n=walk.step(dt), L=Math.log10(1+n), k=n?clamp(Math.log10(1+n/40)/1.7):0, fast=smooth(60,900,n), wild=smooth(1200,60000,n), hot=smooth(9000,300000,n);
      squeeze.value=.85*fast+.15*wild; roll+=dt*(n?1.2+7*k:.25); bird.rotation.z=roll;
      const slow=n?1-smooth(5,80,n):1, shiver=.03*wild;
      fly.position.set(1.15+.75*k+.03*Math.sin(t*1.3)*slow+shiver*Math.sin(t*53),.35+.35*k+.07*Math.sin(t*1.1)*slow+shiver*Math.sin(t*47),1.1);
      fly.quaternion.copy(face); fly.rotateY(.05*Math.sin(t*1.2)*slow); fly.rotateX(.05*Math.sin(t*.9)*slow+(n?.3*slow*(1-k):0));
      // Het racket blijft steeds verder achter in de diepte.
      const d=n?.9+k*17:0; bat.position.set(-1.75-d*.29,-.25-.1*d,-.9-d*1.0); bat.rotation.set(.05,.98+.02*Math.sin(t*.7),.42-.12*k+.015*Math.sin(t*.9)); blade.position.set(0,0,0);
      const len=1.42*1.75; tail.copy(way).multiplyScalar(-len*.92).add(fly.position); away.copy(bat.position);
      mid.copy(way).multiplyScalar(-(len+1.5+3*k)).add(fly.position);
      u.a.value.copy(tail); u.b.value.copy(mid); u.c.value.copy(away); u.side.value.crossVectors(V(0,1,0),way).normalize(); u.up.value.crossVectors(way,u.side.value);
      u.power.value=n?(.16+.95*smooth(0,.8,k)+.35*wild):0; u.rush.value=6+30*k; u.hot.value=hot; u.wide.value=1-.25*fast;
      ghosts.forEach(({ g,m,i })=>{ const s=.15*i, a=u.a.value, b=u.b.value, c=u.c.value; g.position.set(0,0,0).addScaledVector(a,(1-s)**2).addScaledVector(b,2*s*(1-s)).addScaledVector(c,s*s); g.quaternion.copy(face); g.rotateZ(roll-.35*i); m.opacity=n?smooth(.25,.75,k)*[.32,.17][i-1]:0; g.visible=m.opacity>.004; });
      const boom=smooth(1100,1500,n); shock.material.uniforms.power.value=boom*(.8+.1*Math.sin(t*23)); shock.visible=boom>0; shock.scale.set(1.25-.45*wild,1.25-.45*wild,1.25); ember.material.opacity=.75*hot; ember.scale.setScalar(2.4+2.6*hot+.1*Math.sin(t*19));
    },
  };
}
