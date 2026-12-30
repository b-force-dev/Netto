// Een mestkever in een tuigje trekt een mestbal. De bal weegt zo vaak zijn eigen gewicht als de gok; de inhoud klopt met de kever.
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { matte, blot } from '../studio.js';
import { follow, framing } from './diorama.js';
import { farGlow } from './backdrop.js';
import { tamed } from './flow.js';
import { ground, mood } from './growth.js';
import { tau } from './kit.js';

const SHELL='#2a3b39', BRONZE='#6b5a2e', INK='#17191f', LEG='#231f24', ROPE='#d9b074';
const ONE=.64; // straal van een bal die evenveel weegt als de kever
let shapes;
/* Kop naar +z, twee lang. Dekschilden met groeven, een breed halsschild en een schop als kop. */
function body() {
  const c=new Clay(SHELL,.05);
  c.ball([0,.52,-.4],[.63,.45,.7])
    .ball([0,.56,.34],[.64,.43,.42],{k:.022})
    .ball([.36,.5,.4],[.26,.26,.3],{both:true,k:.09})
    .ball([0,.3,-.1],[.5,.2,.8],{c:INK,k:.05})
    .ball([0,.42,.8],[.3,.2,.24],{k:.05})
    .ball([0,.33,.98],[.4,.075,.25],{k:.05,rot:[.22,0,0]})
    .limb([0,.95,-.95],[0,1.04,.02],.013,.013,{cut:true,k:.03})
    .paint([0,.9,-.3],[.5,.2,.6],BRONZE,{soft:.7,power:.4})
    .paint([0,.95,.35],[.45,.12,.3],'#4c6b4e',{soft:.8,power:.5});
  for (const [x,z] of [[0,1.25],[.14,1.225],[.27,1.15],[.36,1.05]]) c.ball([x+.055,.3,z],[.035,.12,.045],{both:true,cut:true,k:.03});
  c.rough((x,y,z)=>{
    const back=z<.0&&y>.42?1:0, a=Math.atan2(x,(y-.3)*1.15);
    return back*(-.02*Math.max(0,Math.cos(a*17))**3)+(z>.02&&z<.7&&y>.5?(noise(x*30,y*30,z*30)-.5)*.012:0);
  });
  const list=[[c.build({cell:.031,box:[-.98,.04,-1.24,.98,1.12,1.34],shade:.7}),null,{gloss:.62}]];
  for (const s of [-1,1]) {
    // Lange hoorns die over de rug naar achteren buigen.
    const horn=new Clay(INK,.02); horn.tube([[.2,.46,.86],[.36,.64,.9],[.52,.88,.78],[.56,1.08,.52],[.46,1.2,.22]],[.075,.068,.056,.04,.014]);
    const g=horn.build({cell:.026,box:[.06,.36,.12,.7,1.28,1.04],shade:.3}); if (s<0) { g.scale(-1,1,1); const i=g.index.array; for (let k=0;k<i.length;k+=3) [i[k],i[k+1]]=[i[k+1],i[k]]; }
    list.push([g,null,{gloss:.75}],[orb(s*.27,.44,.9,.06,.06,.075,[0,0,0],14),'#0b0b0f',{gloss:1}],[orb(s*.295,.475,.945,.013,.013,.012,[0,0,0],7),[3,3,3]],
      [wire([[s*.3,.34,1.02],[s*.46,.4,1.12],[s*.54,.5,1.22]],.017,6,10),'#3a2a24']);
    for (let i=0; i<3; i++) list.push([orb(s*(.55+.018*i),.545+.012*i,1.24+.03*i,.05,.075,.017,[.2+.16*i,s*.3,s*-.3],10),'#d98a3c']);
    // Haartjes langs de buikrand.
    for (let i=0; i<16; i++) list.push([wire([[s*.55,.34,.5-i*.09],[s*.64,.27,.5-i*.09]],.007,4,3),'#8a6a3e']);
  }
  return join(list);
}
// Dij, getande scheen en een dunne voet. Heup in de oorsprong.
function leg([kx,ky,kz],[fx,fy,fz],thick) {
  const c=new Clay(LEG,.02), at=k=>[kx+(fx-kx)*k,ky+(fy-ky)*k,kz+(fz-kz)*k];
  c.limb([0,0,0],[kx,ky,kz],thick,thick*.72).limb([kx,ky,kz],at(.68),thick*.5,thick*.78,{k:.03});
  const list=[], b=[Math.min(0,kx,fx)-.2,Math.min(0,ky,fy)-.15,Math.min(0,kz,fz)-.2,Math.max(0,kx,fx)+.2,Math.max(0,ky,fy)+.2,Math.max(0,kz,fz)+.2];
  list.push([c.build({cell:.03,box:b,shade:.5}),null,{gloss:.5}]);
  const out=new THREE.Vector3(fx-kx,0,fz-kz).normalize(), up=new THREE.Vector3(0,1,0);
  for (let i=0; i<4; i++) { const p=at(.24+.13*i), g=new THREE.ConeGeometry(.026,.12,5).translate(0,.06,0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,new THREE.Vector3(out.x*.6,.5,out.z*.6).normalize())); list.push([g.translate(p[0],p[1]+thick*.4,p[2]),LEG,{gloss:.5}]); }
  const e=at(.68); list.push([wire([e,[e[0]+(fx-e[0])*.5+.02,e[1]*.42+fy*.58,e[2]+(fz-e[2])*.5],[fx,fy+.015,fz],[fx+out.x*.09,fy+.02,fz+out.z*.09]],.021,6,14),'#3b3033',{gloss:.4}]);
  return join(list);
}
const LEGS=[[[.42,.34,.56],[.46,.2,.24],[.5,-.33,.62],.105],[[.5,.32,.0],[.56,.26,.04],[.86,-.31,-.1],.09],[[.44,.33,-.5],[.56,.3,-.3],[.78,-.32,-.86],.1]];

// Aarde, gras en stro: de korrel houdt zijn maat, ook als de bal groeit.
function dung(size) {
  const m=new THREE.MeshStandardMaterial({color:'#8a5a34',roughness:.98});
  m.onBeforeCompile=sh=>{
    sh.uniforms.size=size;
    sh.vertexShader='varying vec3 vBall;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBall=position;');
    sh.fragmentShader=`varying vec3 vBall; uniform float size;
      float bh(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      float bn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z); }
      `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 q=vBall*size+50.;
        float big=bn(vBall*3.2+9.), mid1=bn(q*3.1), fine=bn(q*vec3(15.,6.,15.)), seen=clamp(1.5-length(fwidth(q))*9.,0.,1.);
        diffuseColor.rgb*=.62+.42*big+.42*(mid1-.35)*(.4+.6*seen);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.41,.17),smoothstep(.62,.78,fine)*.55*seen);
        diffuseColor.rgb*=1.-.45*smoothstep(.34,.2,mid1)*seen;`);
  };
  return m;
}
function lump() {
  const g=new THREE.IcosahedronGeometry(1,28), p=g.attributes.position;
  for (let i=0; i<p.count; i++) { const x=p.getX(i), y=p.getY(i), z=p.getZ(i), wave=.07*(noise(x*2.4+7,y*2.4+7,z*2.4+7)-.5)+.045*(noise(x*7+3,y*7+3,z*7+3)-.5), k=1+wave*(1-.8*Math.exp(-((y/.07)**2)))-.012*Math.exp(-((y/.05)**2)); p.setXYZ(i,x*k,y*k,z*k); }
  // Vloeiende normalen, ook al deelt deze bol zijn punten niet.
  const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*4e3)).join(), sum=new Map(), a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3();
  for (let i=0; i<p.count; i+=3) { a.fromBufferAttribute(p,i); b.fromBufferAttribute(p,i+1).sub(a); c.fromBufferAttribute(p,i+2).sub(a); b.cross(c); for (let k=0; k<3; k++) { const q=key(i+k); if (!sum.has(q)) sum.set(q,new THREE.Vector3()); sum.get(q).add(b); } }
  for (let i=0; i<p.count; i++) { const n=sum.get(key(i)); a.copy(n).normalize(); g.attributes.normal.setXYZ(i,a.x,a.y,a.z); }
  return g;
}
const tuft=()=>join(Array.from({length:11},(_,i)=>{ const a=i*2.4, r=.1+.05*(i%3), h=.7+.5*rnd(i); return [wire([[Math.sin(a)*.04,0,Math.cos(a)*.04],[Math.sin(a)*r,h*.6,Math.cos(a)*r],[Math.sin(a)*r*3.2,h,Math.cos(a)*r*3.2]],.016,4,7),['#c9b25e','#a9a04c','#e0c877'][i%3]]; }));

export function dungBeetle(root,kit,item) {
  shapes??={body:body(),legs:LEGS.map(([,k,f,w])=>leg(k,f,w)),lump:lump(),tuft:tuft()};
  mood(root,{sky:1.3,key:3.0,rim:3.1,keyColor:'#fff0d2',rimColor:'#9fd0ff'});
  const { group,mesh,batch }=kit, view={width:8.0,height:7.1,dir:[-1.0,2.0,10],look:[0,0,0],halo:'#a7b8ff'};
  const all=group(root), frame=framing(all,view.dir,7.5,6.5), walk=follow(7), glow=farGlow(root), skin=matte({roughness:.6}), size={value:1.3};
  const land=group(all), tone=new THREE.Color(), a=new THREE.Color('#b9823f'), b=new THREE.Color('#e3b56c');
  ground(land,{rx:9,rz:6,fade:.8,height:(x,z)=>.12*(noise(x*.9+20,2,z*.9+20)-.5)*Math.min(1,Math.abs(z)*.6),color:(x,z)=>tone.copy(a).lerp(b,noise(x*1.1+30,1,z*1.6+30)*.7+.3*noise(x*4+9,3,z*7+9))});
  // De kever loopt naar links; de bal volgt aan het touw.
  const bug=group(all), torso=group(bug); bug.rotation.y=-Math.PI/2+.42;
  mesh(torso,shapes.body,matte({roughness:.55}));
  const legs=LEGS.flatMap(([hip],i)=>[-1,1].map(s=>{ const g=group(bug,s*hip[0],hip[1],hip[2]), m=mesh(g,shapes.legs[i],skin); if (s<0) { m.scale.x=-1; } return { g,i,s }; }));
  blot(bug,1.15,1.35,'#3b1d12',.6,.02);
  const cord=new THREE.MeshStandardMaterial({color:ROPE,roughness:.9});
  mesh(torso,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:18},(_,i)=>{ const q=i/18*tau; return new THREE.Vector3(Math.sin(q)*.63,.53+Math.cos(q)*.475,.0-.03*Math.cos(q)); }),true),60,.04,8,true),cord);
  const ball=group(all), load=mesh(ball,shapes.lump,dung(size)), straw=batch(ball,new THREE.CylinderGeometry(1,1,1,5),new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.9}),150);
  const spots=Array.from({length:150},(_,i)=>{ const y=1-2*(i+.5)/150, r=Math.sqrt(1-y*y), q=i*2.399963; return new THREE.Vector3(Math.sin(q)*r,y,Math.cos(q)*r); });
  const UP=new THREE.Vector3(0,1,0), side=new THREE.Vector3(), look=new THREE.Quaternion();
  if (item.signs) for (const [m,x,y,z,s] of [['+',-.3,.42,1,.42],['×',.42,.3,1,.36],['−',-.05,-.42,1,.4]]) {
    const d=new THREE.Vector3(x,y,z).normalize(), g=kit.sign(ball,'#c08a50',m,d.x*1.0,d.y*1.0,d.z*1.0,s,.07); g.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),d);
  }
  const shade=blot(all,1,1,'#3b1d12',.62,.03), ropes=[0,1].map(()=>mesh(all,new THREE.CylinderGeometry(1,1,1,8),cord)), belt=mesh(ball,new THREE.TorusGeometry(1.012,1,8,90),cord), grass=batch(all,shapes.tuft,matte(),9);
  let beltSize=0;
  const from=new THREE.Vector3(), to=new THREE.Vector3(), mid=new THREE.Vector3();
  function rope(m,p,q) { mid.copy(q).sub(p); m.position.copy(p).addScaledVector(mid,.5); m.scale.set(.036,mid.length(),.036); m.quaternion.setFromUnitVectors(UP,mid.normalize()); }
  return {
    ...view,
    set(n) { walk.set(tamed(n,6000,16000)); },
    update(t,dt) {
      glow();
      const n=walk.step(dt), r=n?ONE*Math.cbrt(n):1.42, gap=.75+.16*Math.min(r,6), pull=Math.sin(t*1.5);
      size.value=r;
      const x=1.05+gap+r, z=-.1;
      ball.position.set(x,r*.965,z-.3); ball.scale.setScalar(r); ball.rotation.z=.006*pull; load.rotation.y=.6;
      if (Math.abs(r-beltSize)>r*.004) {
        beltSize=r; belt.geometry.dispose(); belt.geometry=new THREE.TorusGeometry(1.008+.02/r,Math.max(.036/r,.008),8,110); belt.rotation.x=Math.PI/2-.0;
        const long=Math.max(.14,.055*r)/r, thin=Math.max(.011,.0032*r)/r;
        straw.update(150,(o,i)=>{ o.position.copy(spots[i]).multiplyScalar(1.004); side.set(rnd(i)-.5,rnd(i+7)-.5,rnd(i+13)-.5).cross(spots[i]).normalize().addScaledVector(spots[i],.16*(rnd(i+3)-.3)).normalize(); look.setFromUnitVectors(UP,side); o.quaternion.copy(look); o.scale.set(thin,long*(.6+.9*rnd(i+5)),thin); return ['#e2bd6c','#c79a4a','#f0d58c','#9c7a3a'][i%4]; });
        shade.scale.set(r*.95,1,r*.8); shade.position.set(x+.05*r,.03,z-.3);
      }
      // Hij zet zich schrap: poten om en om, kop omlaag, touw strak.
      torso.position.y=.02+.018*Math.sin(t*3); torso.rotation.x=.05+.02*pull; bug.position.x=-.05-.05*pull;
      for (const { g,i,s } of legs) { const f=t*3+(i%2?Math.PI:0)+(s>0?Math.PI:0); g.rotation.set(-.14*Math.sin(f),0,s*.1*Math.max(0,Math.cos(f)),'YXZ'); }
      bug.updateMatrixWorld(true); all.updateMatrixWorld(true);
      ropes.forEach((m,k)=>{ from.set(k?.5:-.5,.72,-.06); torso.localToWorld(from); all.worldToLocal(from); to.set(x-r*Math.cos(.3)*1.01,r*.965,z-.3+(k?-1:1)*Math.sin(.3)*r); rope(m,from,to); });
      const back=Math.max(1,r/2.4); land.scale.set(Math.max(1,(x+r+4)/8),Math.max(1,back*.4),Math.max(1,(r+3)/5)); land.position.x=(x+r-2)/2; land.position.y=-.02;
      if (!grass.done) { grass.done=true; grass.update(7,(o,i)=>{ const p=[[-2.5,-1.6],[-1.5,-2.5],[1.9,-2.7],[-2.75,1.35],[2.0,1.9],[4.6,-1.9],[4.4,1.5]][i]; o.position.set(p[0],0,p[1]); o.rotation.y=i; o.scale.setScalar(.55+.3*rnd(i)); }); }
      grass.mesh.visible=r<2.2;
      frame([[-1.75,1.3,0,1.3,-1.1,1.4],[x-r,x+r,0,r*1.97,z-.3-r,z-.3+r]]);
    },
  };
}
