// Een dolfijn van Cuvier op weg naar beneden. Hoe dieper de gok, hoe verder het licht en het bootje achterblijven.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { bake, loft } from '../craft.js';
import { glowTexture } from '../models.js';
import { matte, blotTexture } from '../studio.js';
import { rnd, V } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { follow, smooth } from './diorama.js';

const BACK='#a3806a', PALE='#fbe9cf', BELLY='#c9ab92', DARK='#4d4148';

/* Zes meter wordt 6 eenheden: neus naar +z, rug naar +y. Klein stompe snavel, lichte kop, kleine rugvin ver naar achteren. */
function whale() {
  const c=new Clay(BACK,.25), S=[];
  // Middellijn met halve hoogte en breedte: sigaarvormig, het dikst net voor het midden.
  const line=[[2.62,-.05,.2,.2],[2.35,0,.36,.33],[2.0,.03,.49,.45],[1.5,.03,.6,.56],[.9,.01,.7,.66],[.2,0,.74,.7],[-.5,.01,.68,.63],[-1.15,.03,.55,.48],[-1.75,.06,.4,.32],[-2.25,.09,.27,.19],[-2.65,.11,.17,.105],[-2.95,.12,.115,.07]];
  line.forEach(([z,y,h,w],i)=>{ const l=i&&i<line.length-1?(line[i-1][0]-line[i+1][0])*.5:.3; c.ball([0,y,z],[w,h,Math.max(l*1.25,h*.9)],{k:.3}); });
  // Voorhoofd loopt vloeiend af naar een korte snavel; de onderkaak steekt iets uit.
  c.ball([0,.17,2.3],[.27,.25,.36],{k:.2}).limb([0,-.1,2.6],[0,-.17,2.98],.165,.075,{k:.16}).limb([0,-.2,2.4],[0,-.235,3.05],.15,.055,{k:.08});
  const pale=(p,r,o)=>c.paint(p,r,PALE,o);
  pale([0,.12,2.5],[.7,.62,.95],{soft:.45,power:.95}); pale([0,.45,1.35],[.34,.42,.95],{soft:.7,power:.7});
  c.paint([0,-.75,.2],[.85,.5,2.6],BELLY,{soft:.6,power:.6}).paint([0,.1,-2.6],[.5,.6,.9],DARK,{soft:.8,power:.5}).paint([.27,.07,2.22],[.1,.11,.14],DARK,{both:true,soft:.8,power:.75});
  c.rough((x,y,z)=>(noise(x*2.2,y*2.2,z*1.4)-.5)*.018);
  const color=c.colorAt.bind(c);
  c.colorAt=(x,y,z,out)=>{ color(x,y,z,out); const m=.88+.24*noise(x*3+2,y*3,z*2); out[0]*=m; out[1]*=m; out[2]*=m; };
  S.push([c.build({cell:.075,box:[-.95,-1.0,-3.3,.95,1.0,3.25],shade:.45})]);
  // Lange bleke krassen van andere dolfijnen en ovale littekens van koekjeshaaien.
  const onSkin=(z,a,lift=.004,mid=0)=>{ let r=1; const dx=Math.sin(a), dy=Math.cos(a); for (let i=0; i<24; i++) { const d=c.distance(dx*r,mid+dy*r,z); r-=d*.9; if (Math.abs(d)<.002) break; } return [dx*(r+lift),mid+dy*(r+lift),z]; };
  const mark='#d9c9b6';
  for (const [z,a,l,t,r] of [[1.0,.75,.95,.35,.009],[.72,1.05,.8,-.3,.007],[.2,.6,1.1,.22,.008],[-.35,1.15,.8,.32,.007],[-.9,.8,.7,-.28,.006],[.5,1.45,.7,.18,.006],[1.45,1.2,.6,-.42,.007]]) for (const s of [-1,1])
    S.push([wire(Array.from({length:7},(_,i)=>{ const k=i/6-.5; return onSkin(z*(s>0?1:.9)+k*l,s*(a+k*t+.05*Math.sin(k*5)),.0); }),r,5,16),mark]);
  for (let i=0; i<16; i++) { const p=onSkin(1.3-rnd(i)*3.1,(i%2?1:-1)*(.5+1.5*rnd(i+4))), o=.022+.018*rnd(i+9); S.push([orb(p[0]*.968,p[1]*.968,p[2],o,o,o*1.5,[0,0,0],9),mark]); }
  for (const s of [-1,1]) {
    const e=onSkin(2.24,s*1.38);
    S.push([orb(e[0]*.97,e[1],e[2],.04,.052,.058,[0,0,0],16),'#17121a',{gloss:1}],[orb(e[0]*1.075,e[1]+.02,e[2]+.02,.007,.013,.013,[0,0,0],8),[4,4,4]]);
    S.push([wire([[2.98,1.72],[2.86,1.72],[2.72,1.7],[2.58,1.62],[2.46,1.5],[2.38,1.38]].map(([z,a])=>onSkin(z,s*a,.0,-.19)),.009,5,20),'#5d4a48']);
    // Kleine borstvin, laag en vooraan.
    S.push([blade([[0,0],[.26,-.03],[.5,-.17],[.66,-.36],[.62,-.41],[.38,-.33],[.12,-.22]],.05,s).rotateZ(-s*.62).rotateY(-s*.12).translate(s*.46,-.36,1.33),DARK]);
  }
  // Rugvin op twee derde van het lijf, laag en naar achteren gebogen.
  S.push([fin().translate(0,.52,-1.02),'#63545a']);
  const fluke=join([1,-1].map(s=>[blade([[0,.24],[.3,.13],[.72,-.1],[1.03,-.38],[1.07,-.47],[.78,-.41],[.4,-.36],[0,-.33]],.06,s),DARK]));
  // Drie plekken op de flank voor de rekentekens van het startscherm: punt en richting.
  const marks=[[.98,1.02],[.12,.98],[-.72,.95]].map(([z,a])=>{ const p=onSkin(z,a), e=.05, f=(x,y,q)=>c.distance(p[0]+x,p[1]+y,p[2]+q); return [p,[f(e,0,0)-f(-e,0,0),f(0,e,0)-f(0,-e,0),f(0,0,e)-f(0,0,-e)]]; });
  return { body:join(S),fluke,marks };
}
// Vlakke vin in het vlak x-z met een dikke voorrand; de punten staan als [opzij, naar voren].
function blade(points, thick, side) {
  const shape=new THREE.Shape(); shape.moveTo(...points[0]); shape.splineThru(points.slice(1).map(p=>new THREE.Vector2(...p)));
  const g=new THREE.ExtrudeGeometry(shape,{depth:thick*.25,bevelEnabled:true,bevelSize:thick*.45,bevelThickness:thick*.5,bevelSegments:4,curveSegments:16});
  g.translate(0,0,-thick*.125).rotateX(-Math.PI/2).scale(1,1,-1);
  if (side<0) g.scale(-1,1,1);
  const i=Array.from({length:g.attributes.position.count},(_,k)=>k);
  if (side>0) for (let k=0; k<i.length; k+=3) [i[k],i[k+1]]=[i[k+1],i[k]];
  g.setIndex(i); g.computeVertexNormals();
  return g;
}
function fin() {
  const outline=t=>{ const y=.4*t, lead=.32-.62*t**1.25, back=-.3-.13*Math.sin(t*2.2); return [y,lead,back]; };
  return loft(Array.from({length:9},(_,i)=>{ const [y,a,b]=outline(i/8), w=.055*(1-i/8)+.008; return Array.from({length:14},(_,j)=>{ const q=j/14*tau, k=(1+Math.cos(q))/2; return [Math.sin(q)*w*(k*.6+.55),y-.06,b+(a-b)*k]; }); }));
}
// Een klein onderzoeksbootje, van onderen gezien.
const boat = () => bake((g,{plate,box,rod,disc,ball})=>{
  const h=plate(g,'#c8453c',[[-1,0],[-.95,-.16],[.55,-.2],[1.05,.06],[-1,.06]],.5,.08); h.position.z=0; box(g,'#f5f1e6',0,.13,0,2.05,.14,.66,.05);
  box(g,'#ffffff',-.25,.42,0,.75,.46,.46,.05); for (let i=0; i<3; i++) box(g,'#234a72',-.48+i*.24,.47,.24,.14,.14,.02,.01); rod(g,'#e8e8e8',[-.1,.6,0],[-.1,1.05,0],.025); ball(g,'#ff9b3d',-.1,1.08,0,.045);
  disc(g,'#6b727c',-.95,-.14,0,.13,.05,.13,14).rotation.z=Math.PI/2;
});

let shapes;
export function whaleDive(root,kit,item) {
  shapes ??= { ...whale(),boat:boat() };
  const { group,mesh,batch }=kit;
  const lamps=root.parent.children.filter(o=>o.isLight);
  mood(root,{sky:1.3,key:3,rim:2,skyColor:'#dcecff',groundColor:'#0f2f63',keyColor:'#fff6e4',rimColor:'#58b9ff',from:[-3,10,4]});
  const time={value:0}, bend={ key:'zwemslag',uniforms:{clock:time},head:'uniform float clock;\n',body:'float q=smoothstep(.9,-3.2,position.z); transformed.y+=.24*q*q*sin(clock*1.7-q*1.5);\n' };
  const skin=matte({roughness:.62},bend), beast=group(root), swim=group(beast);
  mesh(swim,shapes.body,skin);
  const tail=group(swim,0,.12,-2.92); mesh(tail,shapes.fluke,matte({roughness:.62}));
  if (item.signs) scars(swim,kit);

  // Licht van boven: een schijf aan het oppervlak met zachte banen eronder. Die trekken weg als de duik dieper wordt.
  const u={time,near:{value:1},dim:{value:1}};
  const veil=(w,h,frag)=>{ const m=mesh(root,new THREE.PlaneGeometry(w,h),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,vertexShader:'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'varying vec2 v; uniform float time,near,dim;\n'+frag})); m.renderOrder=-3; return m; };
  const rays=veil(15,17,`void main(){
    vec2 p=vec2((v.x-.46)*15.,(1.-v.y)*17.-2.); float a=p.x/(max(p.y,-1.)+2.4), s=0.;
    for(int i=0;i<5;i++){ float f=float(i); s+=pow(max(0.,sin(a*(7.+f*4.3)+f*2.1+time*(.11+.03*f)*(mod(f,2.)<1.?1.:-1.))),6.)*(.34-.04*f); }
    float fall=exp(-p.y*(.16+.5*(1.-near)))*smoothstep(1.25,.1,abs(a)), glow=exp(-p.y*.42)*exp(-p.x*p.x*.045);
    gl_FragColor=vec4((vec3(.35,.78,1.)*s*fall*.75+vec3(.3,.72,.95)*glow*.55)*dim*smoothstep(0.,.08,v.x)*smoothstep(1.,.92,v.x)*(1.-smoothstep(.86,1.,v.y)),1.);
  }`);
  rays.position.set(0,-1.0,-3.2);
  // Het wateroppervlak van onderen, met het bootje erop.
  const top=group(root), roof=mesh(top,new THREE.CircleGeometry(9,72).rotateX(Math.PI/2),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:u,vertexShader:'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec2 p; uniform float time,dim;
      void main(){ float a=sin(p.x*2.1+sin(p.y*1.7+time*.7)*1.3+time*.5),b=sin(p.y*3.1+sin(p.x*1.3-time*.4)*1.7); float w=pow(max(0.,1.-abs(a+b)*.55),3.);
        gl_FragColor=vec4(mix(vec3(.25,.7,.9),vec3(.92,1.,1.),w),(.42+.5*w)*smoothstep(1.,.15,length(p)/9.)*dim); }`}));
  roof.renderOrder=-2;
  const ship=group(top,1.5,.02,.2); mesh(ship,shapes.boat,matte());
  // Zwevende vlokken: hoe dieper, hoe meer sneeuw uit zee en hier en daar een lichtgevend diertje.
  const snow=batch(root,new THREE.SphereGeometry(1,6,5),new THREE.MeshBasicMaterial({color:'#cfeaff',transparent:true,opacity:.55}),190);
  const spark=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:glowTexture(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),46); spark.frustumCulled=false; root.add(spark);
  // Een donkere waas achter het dier maakt het water met de diepte nachtelijk; de randen lossen op in de pagina.
  const night=new THREE.Sprite(new THREE.SpriteMaterial({map:blotTexture(),color:'#010618',transparent:true,depthWrite:false,opacity:0})); night.position.z=-4.5; night.scale.set(36,25,1); night.renderOrder=-4; root.add(night);
  // Pas voorbij de diepste trog komt de bodem in zicht.
  const floor=mesh(root,new THREE.CircleGeometry(8,64).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:'varying vec2 p; void main(){ p=position.xz; vec3 q=position; q.y+=.18*sin(p.x*1.3)*cos(p.y*1.1); gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }',fragmentShader:'varying vec2 p; void main(){ float r=.5+.5*sin(p.y*5.+sin(p.x*1.7)*1.4); gl_FragColor=vec4(mix(vec3(.19,.24,.42),vec3(.3,.36,.55),r),smoothstep(1.,.25,length(p)/8.)); }'}));
  const walk=follow(6), o=new THREE.Object3D(), tint=new THREE.Color(), cold=['#7dffe0','#7fc4ff','#b79bff'];
  let fall=0;
  return {
    height:7.4,width:7.4,dir:[0,.35,10],look:[0,0,0],halo:'#1f86d6',
    set(n) { walk.set(n); },
    update(t,dt) {
      time.value=t; const now=walk.step(dt), n=now||60;
      // 0 = vlak onder het oppervlak, 1 = volledig donker. Elke keer tien keer zo diep is een even grote stap.
      const k=Math.min(1,Math.log10(1+n/8)/3.9), deep=smooth(.0,1,k), bottom=smooth(9000,12500,n);
      fall+=dt*(now?.55+.5*k:.25);
      u.near.value=1-k; u.dim.value=.1+.9*(1-deep)**1.5;
      rays.position.y=-1.0+1.2*k;
      const away=1/(1+7*k**1.7); top.position.set(-.35*k,1.9+2.9*k**1.25,-9*k); top.scale.setScalar(.35+.65*away); ship.scale.setScalar(.78*(.25+.75*away)*Math.max(.001,1-smooth(.72,1,k))); ship.rotation.set(.04*Math.sin(t*.9),-.35,.05*Math.sin(t*1.1)); ship.visible=k<.995;
      night.material.opacity=Math.min(1,1.12*deep);
      const [hemi,sun,back]=lamps; hemi.intensity=1.45-.95*deep; sun.intensity=3.1-2.15*deep; back.intensity=1.7+1.5*deep;
      // Steil naar beneden, neus linksonder. Op de bodem hangt hij met zijn snavel net boven het zand.
      const pitch=.62+.45*k+.02*Math.sin(t*.6);
      beast.rotation.set(0,-1.08,0); swim.rotation.set(pitch,0,.08*Math.sin(t*.37)-.2);
      beast.position.set(.15+.12*Math.sin(t*.31),-.28+.1*Math.sin(t*.55)-.1*k,0); beast.scale.setScalar(1.17);
      tail.position.y=.12+.24*.93*Math.sin(t*1.7-1.42); tail.rotation.x=-.42*Math.cos(t*1.7-1.75);
      floor.visible=bottom>.001; floor.position.set(0,-6.6+3.1*bottom,0);
      snow.update(Math.round(60+130*k),(o,i)=>{
        const y=((rnd(i+7)*9+fall*(.5+.7*rnd(i+2)))%9)-4.5; o.position.set((rnd(i+3)*2-1)*6+.12*Math.sin(t*.4+i),y,(rnd(i+11)*2-1)*3.2); o.scale.setScalar(.008+.017*rnd(i+1));
      });
      const lights=Math.round(46*smooth(.45,1,k)); spark.count=lights;
      for (let i=0; i<lights; i++) {
        const y=((rnd(i+70)*9+fall*.42)%9)-4.5, pulse=.55+.45*Math.sin(t*(.7+rnd(i))+i*2); o.position.set((rnd(i+31)*2-1)*5.6,y,-1.4-2.2*rnd(i+5)); o.scale.setScalar((.1+.2*rnd(i+8))*(.6+.6*pulse)); o.updateMatrix();
        spark.setMatrixAt(i,o.matrix); spark.setColorAt(i,tint.set(cold[i%3]).multiplyScalar(.35+.5*pulse));
      }
      spark.instanceMatrix.needsUpdate=true; if (spark.instanceColor) spark.instanceColor.needsUpdate=true;
    },
  };
}
// Op het startscherm vormen drie littekens op de flank een rekenteken, rechtop gezien vanaf de camera.
function scars(parent,{ sign,group }) {
  const turn=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,-1.08,0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.84,0,-.2))).invert();
  shapes.marks.forEach(([p,n],i)=>{
    const g=group(parent,...p), z=V(...n).normalize(), y=V(0,1,0).applyQuaternion(turn); y.addScaledVector(z,-y.dot(z)).normalize();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y,z),y,z)); sign(g,'#dfc7ab','+−×'[i],0,0,-.004,.36,.045);
  });
}
