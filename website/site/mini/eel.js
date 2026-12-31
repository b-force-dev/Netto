// Een sidderaal in donker rivierwater. Hoe meer volt, hoe meer en hoe grotere vonken langs zijn lijf.
import * as THREE from 'three';
import { bake } from '../craft.js';
import { join, orb, noise } from '../clay.js';
import { glowTexture } from '../models.js';
import { matte, blot } from '../studio.js';
import { rnd, V } from '../worlds.js';
import { ground, mood } from './growth.js';
import { glide } from './flow.js';
import { tau } from './kit.js';

const RINGS=150, SIDES=30, MAX=420;
// De houding: van de staart achteraan met een ruime bocht naar de kop vooraan.
const POSE=new THREE.CatmullRomCurve3([[2.75,1.95,-2.5],[1.5,2.1,-2.2],[-.35,1.75,-1.6],[-1.85,.95,-.75],[-2.05,-.05,.15],[-.95,-.72,.8],[.7,-.8,1.15],[1.65,-.55,1.6],[1.98,-.2,2.5]].map(p=>V(...p)));
const LONG=POSE.getLength();
const line=(list,x)=>{ let i=1; while (i<list.length-1&&list[i][0]<x) i++; const [a,b]=[list[i-1],list[i]], t=Math.min(1,Math.max(0,(x-a[0])/(b[0]-a[0]))), k=t*t*(3-2*t); return a[1]+(b[1]-a[1])*k; };
// Halve breedte en hoogte langs het lijf; de kop is breed en plat.
const WIDE=[[0,.012],[.04,.05],[.15,.12],[.35,.215],[.6,.3],[.8,.345],[.885,.365],[.93,.41],[.965,.4],[.985,.33],[.996,.2],[1,.04]];
const HIGH=[[0,.05],[.04,.13],[.15,.22],[.35,.29],[.6,.34],[.8,.36],[.885,.345],[.93,.33],[.965,.275],[.985,.21],[.996,.12],[1,.02]];
function skin() {
  const back=new THREE.Color('#4c4a3f'), flank=new THREE.Color('#7d6a49'), belly=new THREE.Color('#ee9142'), pale=new THREE.Color('#ffc06a'), c=new THREE.Color(), clr=[], idx=[], gloss=[];
  for (let i=0;i<=RINGS;i++) for (let j=0;j<SIDES;j++) {
    const u=i/RINGS, a=j/SIDES*tau, up=Math.cos(a), throat=Math.max(0,(u-.62)/.38), k=noise(u*46,Math.sin(a)*2.6+5,up*2.6+9);
    c.copy(flank).lerp(back,Math.min(1,Math.max(0,up*.9+.35+(k-.5)*.7)));
    c.lerp(belly,Math.min(1,Math.max(0,(-up-.28+throat*.36+(k-.5)*.35)*2.4))*(.45+.55*throat));
    if (throat>.3) c.lerp(pale,Math.max(0,-up-.45)*.7*throat);
    // Lichte stipjes op de zijlijn.
    const dot=Math.abs(up-.22)<.12&&u<.88&&i%5===0; if (dot) c.lerp(pale,.55);
    clr.push(c.r,c.g,c.b); gloss.push(.75);
    if (i<RINGS) { const p=i*SIDES+j, q=i*SIDES+(j+1)%SIDES; idx.push(p,p+SIDES,q,q,p+SIDES,q+SIDES); }
  }
  const g=new THREE.BufferGeometry(), n=(RINGS+1)*SIDES;
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3)); g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(gloss,1)); g.setIndex(idx);
  return g;
}
const FIN=110;
function ribbon() {
  const clr=[], idx=[], a=new THREE.Color('#7a5b45'), b=new THREE.Color('#e08a55'), c=new THREE.Color();
  for (let i=0;i<=FIN;i++) for (let j=0;j<3;j++) { c.copy(a).lerp(b,j/2); if (i%3===0) c.multiplyScalar(.84); clr.push(c.r,c.g,c.b); if (i<FIN&&j<2) { const p=i*3+j; idx.push(p,p+3,p+1,p+1,p+3,p+4); } }
  const g=new THREE.BufferGeometry(), n=(FIN+1)*3;
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3)); g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(new Float32Array(n).fill(.3),1)); g.setIndex(idx);
  return g;
}
const bolt=k=>bake((g,{ rod })=>{
  let from=[0,0,0];
  for (let i=1;i<=7;i++) { const w=.15*Math.sin(i/7*Math.PI*.9)+.02, to=[(rnd(k*41+i)-.5)*2*w,i/7,(rnd(k*17+i*3)-.5)*2*w]; rod(g,'#ffffff',from,to,.027*(1-i/9)); if (i===2+k%2||i===4) rod(g,'#ffffff',to,[to[0]+(rnd(k+i)>.5?1:-1)*.2,to[1]+.14,to[2]+.05],.012); from=to; }
});
const plant=()=>bake((g,{ mesh })=>{
  for (let i=0;i<9;i++) {
    const a=i*2.4, h=1.2+1.1*rnd(i*3), lean=.35+.4*rnd(i), pos=[], idx=[], n=9;
    for (let k=0;k<=n;k++) { const u=k/n, w=.15*Math.sin(Math.min(1,u*.93+.07)*Math.PI)**.7, r=lean*u*u; for (const s of [-1,0,1]) pos.push(Math.sin(a)*r+Math.cos(a)*s*w,h*u,Math.cos(a)*r-Math.sin(a)*s*w+(s?0:-.03)); if (k<n) for (const q of [0,1]) { const p=k*3+q; idx.push(p,p+1,p+3,p+1,p+4,p+3); } }
    const leaf=new THREE.BufferGeometry(); leaf.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); leaf.setIndex(idx); leaf.computeVertexNormals();
    mesh(g,leaf,i%3?'#2f8a72':'#4aa57a');
  }
});
function rays(parent) {
  const m=new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{ time:{ value:0 } },
    vertexShader:'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec2 q; uniform float time; void main(){ float x=q.x+(1.-q.y)*.12, s=.5+.5*sin(x*23.+time*.23), r=.5+.5*sin(x*51.-time*.31+2.); float a=pow(s,3.)*.7+pow(r,5.)*.4; a*=smoothstep(0.,.85,q.y)*smoothstep(0.,.25,q.x)*smoothstep(1.,.75,q.x)*smoothstep(1.,.86,q.y); gl_FragColor=vec4(vec3(.36,.72,1.)*a*.2,1.); }' });
  const p=new THREE.Mesh(new THREE.PlaneGeometry(15,9.5),m); p.position.set(0,1.4,-3.6); p.renderOrder=-1; parent.add(p); return m.uniforms.time;
}

export function eel(root,kit,item) {
  mood(root,{ sky:1.15,key:2.5,rim:3.2,skyColor:'#bfe3ff',groundColor:'#2b4f86',keyColor:'#eaf6ff',rimColor:'#58c7ff',from:[-3,9,5] });
  const all=kit.group(root,0,-.25,0), wet=matte({ roughness:.62 });
  const sand=new THREE.Color('#2f6f93'), dim=new THREE.Color('#17487d'), tone=new THREE.Color();
  ground(all,{ rx:8.5,rz:6,fade:.8,height:(x,z)=>.32*noise(x*.6+3,1,z*.6),color:(x,z)=>tone.copy(dim).lerp(sand,noise(x*1.4,5,z*1.4)) }).position.y=-2.75;
  const rocks=kit.group(all,0,-2.55,0);
  [[-3.1,.1,-1.2,.72],[-2.35,-.02,-.55,.4],[3.0,.05,-.9,.6],[3.6,.0,-.2,.36],[-.5,-.1,-2.6,.5]].forEach(([x,y,z,s],i)=>{ const m=kit.ball(rocks,['#3b6690','#4a7aa3','#355e88'][i%3],x,y,z,s*1.25,s*.72,s); m.rotation.y=i*1.3; });
  kit.solid(rocks);
  const weed=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.7,side:THREE.DoubleSide }), leaves=plant(), plants=[[-3.5,-1.6,1.25],[3.45,-1.7,1.05],[2.4,-2.9,.8]].map(([x,z,s],i)=>{ const m=kit.mesh(all,leaves,weed,x,-2.6,z); m.scale.setScalar(s); m.rotation.y=i*2; return m; });
  const light=rays(all);
  // Zwevende stofjes geven diepte.
  const motes=kit.batch(all,new THREE.SphereGeometry(1,6,4),new THREE.MeshBasicMaterial({ color:'#a9dcff',transparent:true,opacity:.5 }),70);
  const fish=kit.group(all), body=kit.mesh(fish,skin(),wet), fin=kit.mesh(fish,ribbon(),matte({ side:THREE.DoubleSide,roughness:.6 }));
  body.frustumCulled=fin.frustumCulled=false;
  const face=kit.group(fish), INK='#141019';
  kit.mesh(face,join([-1,1].flatMap(s=>[
    [orb(s*.312,.212,.1,.062,.062,.062,[0,0,0],16),INK,{ gloss:1 }],[orb(s*.335,.246,.146,.017,.017,.017,[0,0,0],8),'#f3fbff',{ gloss:1 }],[orb(s*.292,.198,.088,.084,.08,.082,[0,0,0],16),'#c79a5b',{ gloss:.4 }],
    [orb(s*.13,.13,.52,.026,.026,.05,[-.3,s*.3,0],10),'#6b5a43',{ gloss:.5 }],[orb(s*.134,.142,.565,.014,.014,.014,[0,0,0],8),INK]])),wet);
  // Brede bek met een lichte grijns.
  const mouth=new THREE.CatmullRomCurve3([[-.41,.01,.02],[-.405,-.06,.2],[-.36,-.07,.42],[-.2,-.052,.58],[0,-.045,.625],[.2,-.052,.58],[.36,-.07,.42],[.405,-.06,.2],[.41,.01,.02]].map(p=>V(...p)));
  kit.mesh(face,join([[new THREE.TubeGeometry(mouth,48,.017,6),'#3c2320']]),wet);
  const marks=item.signs?[['+',.8,.85],['−',.24,1.0],['×',.36,1.0]].map(([m,u,a])=>{ const g=kit.sign(fish,new THREE.MeshStandardMaterial({ color:'#ffd27a',roughness:.4,emissive:'#ffb347',emissiveIntensity:.45 }),m,0,0,0,.32,.035); return { g,u,a }; }):[];
  const spark=new THREE.MeshBasicMaterial({ color:'#ffffff' }), fans=[0,1,2,3].map(k=>kit.batch(fish,bolt(k),spark,MAX/4));
  const flare=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({ map:glowTexture(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending }),64); flare.frustumCulled=false; flare.renderOrder=2; fish.add(flare);
  const lamp=new THREE.PointLight('#bfe6ff',0,9,1.4); lamp.position.set(-.4,.6,1.6); fish.add(lamp);

  // Middellijn met assen op plek u; de golf loopt van kop naar staart.
  const P=V(), T=V(), S=V(), U=V(), A=V(), B=V(), Y=V(0,1,0), at=(u,t,out)=>{ POSE.getPointAt(Math.min(1,Math.max(0,u)),out); const w=(1-u)**1.2*.2+.018; POSE.getTangentAt(Math.min(1,Math.max(0,u)),A); B.crossVectors(Y,A).normalize(); return out.addScaledVector(B,Math.sin(u*11+t*1.5)*w).addScaledVector(Y,.05*Math.sin(u*5+t*.9)); };
  const frames=Array.from({ length:RINGS+1 },()=>({ p:V(),s:V(),u:V(),t:V() }));
  function swim(t) {
    for (let i=0;i<=RINGS;i++) at(i/RINGS,t,frames[i].p);
    for (let i=0;i<=RINGS;i++) { const f=frames[i]; f.t.copy(frames[Math.min(RINGS,i+1)].p).sub(frames[Math.max(0,i-1)].p).normalize(); f.s.crossVectors(Y,f.t).normalize(); f.u.crossVectors(f.t,f.s); }
    const pos=body.geometry.attributes.position, nor=body.geometry.attributes.normal;
    for (let i=0;i<=RINGS;i++) {
      const u=i/RINGS, f=frames[i], w=line(WIDE,u), h=line(HIGH,u), slope=(line(HIGH,Math.min(1,u+.01))-line(HIGH,Math.max(0,u-.01)))/(.02*LONG);
      for (let j=0;j<SIDES;j++) {
        const a=j/SIDES*tau, x=Math.sin(a), y=Math.cos(a);
        P.copy(f.p).addScaledVector(f.s,x*w).addScaledVector(f.u,y*h); pos.setXYZ(i*SIDES+j,P.x,P.y,P.z);
        T.copy(f.s).multiplyScalar(x/w).addScaledVector(f.u,y/h).normalize().addScaledVector(f.t,-slope).normalize(); nor.setXYZ(i*SIDES+j,T.x,T.y,T.z);
      }
    }
    pos.needsUpdate=nor.needsUpdate=true;
    // De lange vin golft langs de hele buik.
    const q=fin.geometry.attributes.position, m=fin.geometry.attributes.normal;
    for (let i=0;i<=FIN;i++) {
      const u=.015+.76*i/FIN, f=frames[Math.round(u*RINGS)], h=line(HIGH,u), k=(u*RINGS)%1, g=frames[Math.min(RINGS,Math.floor(u*RINGS)+1)], e=frames[Math.floor(u*RINGS)], deep=.25*Math.sin(Math.min(1,i/FIN*1.04)*Math.PI)**.45;
      S.copy(e.p).lerp(g.p,k);
      for (let j=0;j<3;j++) { P.copy(S).addScaledVector(f.u,-h*.93-deep*j/2).addScaledVector(f.s,Math.sin(u*62-t*4)*.065*j/2); q.setXYZ(i*3+j,P.x,P.y,P.z); m.setXYZ(i*3+j,f.s.x,f.s.y,f.s.z); }
    }
    q.needsUpdate=m.needsUpdate=true;
    const f=frames[Math.round(.93*RINGS)]; face.position.copy(f.p); face.matrix.identity(); face.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.s,f.u,f.t)); face.scale.setScalar(1);
    for (const { g,u,a } of marks) { const f=frames[Math.round(u*RINGS)], w=line(WIDE,u), h=line(HIGH,u); const side=f.s.z<0?-1:1; U.copy(f.s).multiplyScalar(side*Math.sin(a)/w).addScaledVector(f.u,Math.cos(a)/h).normalize(); g.position.copy(f.p).addScaledVector(f.s,side*Math.sin(a)*w).addScaledVector(f.u,Math.cos(a)*h).addScaledVector(U,.004); A.copy(f.t); if (A.x<0) A.negate(); B.crossVectors(U,A).normalize(); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(A,B,U)); }
  }
  let want=0, power=0, first=true; const o=new THREE.Object3D(), c=new THREE.Color();
  function shock(t) {
    const n=power<.02?0:Math.min(MAX,Math.round(2+8*power**2)), size=.36+.3*power**.95;
    fans.forEach((fan,k)=>fan.update(Math.max(0,Math.ceil((n-k)/4)),(o,j)=>{
      const i=j*4+k, beat=t?Math.floor(t*5.5+rnd(i)*9):0, life=t?(t*5.5+rnd(i)*9)%1:.2, u=.06+.88*((i*.61803+beat*.317+.2)%1), f=frames[Math.round(u*RINGS)], a=((i*.7548777+beat*.219)%1)*tau;
      const w=line(WIDE,u), h=line(HIGH,u); U.copy(f.s).multiplyScalar(Math.sin(a)).addScaledVector(f.u,Math.cos(a)).normalize(); if (U.z<-.35) U.z*=-1; T.copy(U).addScaledVector(f.t,(rnd(i+beat*3)-.5)*1.1).normalize();
      o.position.copy(f.p).addScaledVector(f.s,U.dot(f.s)*w*.94).addScaledVector(f.u,U.dot(f.u)*h*.94); o.quaternion.setFromUnitVectors(Y,T); o.rotateY(i*2.1);
      const s=size*(.55+.75*rnd(i*3+beat))*(t?Math.min(1,life*7)*(1-.35*life):1); o.scale.set(s*1.05,s,s*1.05); return i%3===0?'#fff3a8':i%3===1?'#ffffff':'#a8e6ff';
    }));
    const m=power<.02?0:Math.min(64,8+Math.round(power*10)); flare.count=m;
    for (let i=0;i<m;i++) { const f=frames[Math.round((.04+.92*(i+.5)/m)*RINGS)]; o.position.copy(f.p).addScaledVector(away,.75); o.quaternion.copy(look); o.scale.setScalar((.95+.2*power)*(1+.16*Math.sin(t*9+i*2.1))); o.updateMatrix(); flare.setMatrixAt(i,o.matrix); flare.setColorAt(i,c.set(i%2?'#4fb4ff':'#7fd8ff').multiplyScalar(Math.min(.34,.1+.055*power))); }
    if (m) { flare.instanceMatrix.needsUpdate=true; flare.instanceColor.needsUpdate=true; }
    lamp.intensity=Math.min(60,power*7)*(1+.25*Math.sin(t*11)*Math.sin(t*7.3));
  }
  const dir=[-.5,2.6,10], away=V(...dir).normalize().negate(), look=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(V(...dir),V(),Y)), idle=item.signs?2.1:0;
  return {
    height:6.9,width:6.3,dir,look:[0,.05,0],halo:'#5ec2ff',
    // Volt loopt over veel ordes van grootte: elke tien keer meer geeft een duidelijk grotere ontlading.
    set(n) { want=n?Math.min(6.2,.45+Math.log10(1+n)*.86):idle; },
    update(t,dt) {
      const k=first?1:glide(dt,6); first=false; power+=(want-power)*k; if (Math.abs(want-power)<.01) power=want;
      swim(t); shock(t); light.value=t;
      plants.forEach((m,i)=>{ m.rotation.z=.05*Math.sin(t*.7+i*2); });
      motes.update(70,(o,i)=>{ o.position.set((rnd(i*3)-.5)*11,((rnd(i*7)*6+t*.05*(.5+rnd(i)))%6)-2.6,(rnd(i*5)-.6)*6); o.scale.setScalar(.012+.02*rnd(i*11)); });
    },
  };
}
