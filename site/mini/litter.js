// Eén moederpoes op haar kussen, met alle kittens uit haar leven om haar heen.
import * as THREE from 'three';
import { Clay, join, orb, noise } from '../clay.js';
import { matte, blot, blotGeo, blotMaterial } from '../studio.js';
import { rnd } from '../worlds.js';
import { sittingCat } from './pets.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';

const FUR=[1,1,1], DEEP=[.55,.5,.5], PALE=[1.5,1.5,1.5], INK='#2a1a24';
// Drie versies: van dichtbij, voor een groep en voor een zee van kittens.
function kitten(detail) {
  const c=new Clay(FUR,.07);
  c.ball([0,.25,-.05],[.24,.27,.25]).ball([0,.36,.07],[.17,.2,.15])
    .ball([0,.66,.09],[.3,.255,.25],{k:.06}).ball([.1,.585,.27],[.12,.09,.09],{both:true,c:PALE,edge:.03})
    .limb([.19,.82,.05],[.25,1.02,.0],.1,.022,{both:true,k:.05})
    .tube([[.1,.1,-.22],[.31,.09,-.24],[.4,.12,-.02],[.33,.16,.14]],[.065,.06,.055,.04],{k:.04});
  if (detail<2) c.limb([.09,.3,.13],[.1,.06,.21],.07,.06,{both:true}).ball([.1,.04,.25],[.075,.05,.09],{both:true,c:PALE,edge:.03}).ball([.2,.1,.06],[.1,.1,.16],{both:true});
  c.paint([0,.34,.22],[.12,.17,.12],PALE).paint([0,.88,.2],[.04,.1,.14],DEEP).paint([.11,.88,.16],[.028,.09,.14],DEEP,{both:true})
    .paint([.4,.13,.02],[.09,.09,.08],DEEP).paint([.24,.32,-.08],[.09,.03,.2],DEEP,{both:true});
  const list=[[c.build({cell:[.034,.055,.115][detail],box:[-.5,-.05,-.42,.56,1.12,.5],floor:0,shade:.7})]], seg=[14,8,5][detail];
  for (const s of [-1,1]) {
    list.push([orb(s*.135,.69,.3,.056,.07,.04,undefined,seg),INK,{gloss:.9}]);
    if (!detail) list.push([orb(s*.135+.018,.72,.335,.017,undefined,undefined,undefined,6),[4,4,4]],[orb(s*.225,.94,.055,.05,.08,.02,[0,0,-s*.25],8),'#ff9f9a']);
  }
  list.push([orb(0,.615,.36,.032,.023,.02,undefined,seg),'#f0707a']);
  return join(list);
}

const ORBIT=2.399963, WIDE=4.2, CROWD=.3;
const base=big=>1.02*big;
// Eerst een halve kring vooraan, daarna steeds ruimere ringen. Het kleed blijft even groot.
const FRONT=9;
function measure(n) {
  const mother=1.62-.3*n/(n+60);
  let size=1.3;
  for (let i=0;i<9;i++) {
    const inner=base(mother)+1.05*size;
    size=.5*size+.5*Math.min(1.3,Math.sqrt(Math.max(.02,(WIDE*WIDE-inner*inner)/(Math.max(1,n-FRONT)*CROWD))));
  }
  return { mother,size };
}
function spot(i,mother,size,out) {
  if (i<FRONT) {
    const step=Math.min(.6,(.74*size)/(base(mother)+.4*size)+.06), k=Math.ceil(i/2)*(i%2?1:-1);
    const a=k*step+.1; return out.set(Math.sin(a),Math.cos(a)).multiplyScalar(base(mother)+.42*size);
  }
  const inner=base(mother)+.95*size, a=i*ORBIT+(rnd(i*17)-.5)*.35*Math.sqrt(30/(i+30));
  return out.set(Math.sin(a),Math.cos(a)).multiplyScalar(Math.sqrt(inner*inner+(i-FRONT+.5+(rnd(i*7)-.5)*Math.sqrt(i)*1.1)*CROWD*size*size));
}

let shapes;
export function kittens(root,kit) {
  shapes ??= [];
  const {group,mesh,disc,solid,ball}=kit;
  const all=group(root,0,-2.0,0), rug=group(all);
  for (const [r,y,c] of [[4.75,-.1,'#ffcf8a'],[4.66,-.07,'#7c2342'],[4.3,-.055,'#ffcf8a'],[4.24,-.045,'#a53350']]) disc(rug,c,0,y,0,r,.1,r,80);
  solid(rug);
  const nest=group(all), cat=sittingCat(nest,kit);
  const pillow=group(nest); ball(pillow,'#3b7fc4',0,.2,0,.98,.27,.93); kit.ring(pillow,'#ffd77f',0,.2,0,.95,.045).rotation.x=Math.PI/2; solid(pillow);
  cat.group.position.y=.4;
  const clock={value:0};
  // Elk kitten wiebelt en kijkt rond op zijn eigen moment. De videokaart rekent dat uit.
  const fur=matte({},{ key:'kitten',uniforms:{clock},head:'uniform float clock;\n',body:`
    #ifdef USE_INSTANCING
      float own=instanceMatrix[3].x*7.3+instanceMatrix[3].z*11.7, top=smoothstep(.42,.66,position.y);
      float turn=.5*sin(clock*.9+own)*top; float c0=cos(turn),s0=sin(turn);
      transformed.xz=mat2(c0,-s0,s0,c0)*transformed.xz;
      transformed.y+=.16*pow(max(0.,sin(clock*1.6+own*1.7)),14.);
    #endif\n` });
  const paint=['#f39a4c','#f7e6cf','#8d94a6','#d96f35','#6b5a58','#ffc98a','#c9ccd6','#b98058'].map(c=>new THREE.Color(c));
  const LIMITS=[40,420,1900], packs=[];
  const pack=k=>packs[k] ??= kit.batch(all,shapes[k] ??= kitten(k),fur,LIMITS[k]);
  const dots=new THREE.InstancedMesh(blotGeo(),blotMaterial('#4a0f28',.42),420); dots.count=0; dots.frustumCulled=false; dots.renderOrder=1; all.add(dots);
  const under=blot(all,1.6,1.5,'#4a0f28',.5,.012);
  let want=0, now=0, drawn=-1, mother=1.75;
  const at=new THREE.Vector2(), o=new THREE.Object3D();
  function lay() {
    const m=measure(now), count=Math.ceil(now), k=want<=LIMITS[0]?0:want<=LIMITS[1]?1:2;
    mother=now?m.mother:1.8;
    packs.forEach((p,i)=>{ if (i!==k&&p) p.update(0); });
    pack(k).update(count,(o,i)=>{
      spot(i,mother,m.size,at);
      const grow=Math.min(1,Math.max(.05,(now-i)*.4+(now===want?1:.1)));
      o.position.set(at.x,.012,at.y);
      // Allemaal ongeveer naar de speler, met wat eigen draai.
      o.rotation.y=at.x*-.07+(rnd(i*3+1)-.5)*1.1;
      const s=m.size*(.9+.2*rnd(i+5))*grow; o.scale.set(s,s*(2-grow),s);
      return paint[Math.floor(rnd(i*13+4)*paint.length)];
    });
    dots.count=Math.min(count,420);
    for (let i=0;i<dots.count;i++) { spot(i,mother,m.size,at); o.position.set(at.x,.014,at.y); o.scale.set(m.size*.42,1,m.size*.38); o.updateMatrix(); dots.setMatrixAt(i,o.matrix); }
    dots.instanceMatrix.needsUpdate=true;
  }
  return {
    height:7.2,width:8.2,dir:[0,4.7,10],look:[0,-1.12,0],halo:'#ffc08f',
    set(n) { want=tamed(n,900,1900); if (!n||now>want) now=Math.min(now,want); },
    update(t,dt) {
      now+=(want-now)*glide(dt,6); if (want-now<.04) now=want;
      if (now!==drawn) { drawn=now; lay(); }
      clock.value=t;
      nest.scale.setScalar(mother); under.scale.set(1.12*mother,1,1.06*mother);
      cat.pose(t);
      all.rotation.y=.05*Math.sin(t*.4);
    },
  };
}
