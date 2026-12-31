/* Een schaakbord dat vakje voor vakje wordt ingelegd, vanuit het midden naar buiten. Elk vakje is precies één.
   De lijst groeit mee en er komen steeds meer stukken op te staan, tot het hele spel van tweeëndertig. */
import * as THREE from 'three';
import { Clay } from '../clay.js';
import { blot, blotGeo, blotMaterial } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';
import { framing, smooth } from './diorama.js';
import { ground, mood } from './growth.js';
import { farGlow } from './backdrop.js';

const EXACT=2500, MOST=4900, IDLE=4, HIGH=.15, EDGE=.42;

// Spiraal vanuit het midden: na elk vakje is het bord zo vierkant als het kan.
const spots=(()=>{
  const out=[[0,0]]; let x=0, z=0, step=1, dx=1, dz=0;
  while (out.length<MOST) { for (let k=0; k<2; k++) { for (let i=0; i<step; i++) { x+=dx; z+=dz; out.push([x,z]); } [dx,dz]=[dz,-dx]; } step++; }
  return out.slice(0,MOST);
})();
const edges=(()=>{ let a=0,b=0,c=0,d=0; return spots.map(([x,z])=>[a=Math.min(a,x),b=Math.max(b,x),c=Math.min(c,z),d=Math.max(d,z)]); })();

// Eén tegel met een smalle schuine rand, zodat de naden licht vangen.
function tile() {
  const a=.497, b=.474, h=HIGH, l=HIGH-.018, pos=[], quad=(p,q,r,s)=>pos.push(...p,...q,...r,...p,...r,...s);
  quad([-b,h,b],[b,h,b],[b,h,-b],[-b,h,-b]);
  for (let i=0; i<4; i++) {
    const c=Math.round(Math.cos(i*tau/4)), s=Math.round(Math.sin(i*tau/4)), at=(x,y,z)=>[x*c+z*s,y,z*c-x*s];
    quad(at(-a,l,a),at(a,l,a),at(b,h,b),at(-b,h,b)); quad(at(-a,0,a),at(a,0,a),at(a,l,a),at(-a,l,a));
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.computeVertexNormals(); return g;
}
const GRAIN=`float hs(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
  float grain(vec2 p){ float w=vn(p*vec2(1.1,.5))*2.6, r=.5+.5*sin((p.x*7.+w*2.4)*6.283), soft=clamp(1.2-fwidth(p.x)*22.,0.,1.); return mix(.5,r*.55+.45*vn(p*vec2(46.,3.2)),soft); }\n`;
// Gelakt hout. In de tegels zit per vakje een ander stuk van de plank.
function wood(tiles, amount) {
  const m=new THREE.MeshStandardMaterial({ roughness:.36,color:tiles?'#ffffff':'#5a2a1a' });
  m.onBeforeCompile=sh=>{
    sh.uniforms.amount=amount;
    sh.vertexShader=`${tiles?'attribute vec4 seat; uniform float amount;':''} varying vec2 vP; varying float vTone;\n`+sh.vertexShader.replace('#include <begin_vertex>',tiles?`#include <begin_vertex>
      float born=clamp(amount-seat.w,0.,1.); vTone=seat.z; vP=position.xz+vec2(seat.w*3.17,seat.w*7.31);
      transformed.xz*=min(1.,.55+.45*born); transformed*=step(.001,born); transformed+=vec3(seat.x,(1.-born)*(1.-born)*1.3,seat.y);`
      :`#include <begin_vertex>\nvTone=-1.; vP=vec2((position.x+position.y)*.7+modelMatrix[0].x*3.,position.z*.6);`);
    sh.fragmentShader='varying vec2 vP; varying float vTone;\n'+GRAIN+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float gr=grain(vP), big=vn(vP*.37+3.);
      diffuseColor.rgb=vTone<-.5?mix(vec3(.13,.035,.018),vec3(.26,.085,.04),gr):vTone>.5?mix(vec3(.74,.47,.23),vec3(.90,.66,.38),gr)*(.90+.18*big):mix(vec3(.105,.036,.018),vec3(.235,.09,.042),gr)*(.82+.4*big);`);
  };
  m.customProgramCacheKey=()=>'inlay'+tiles;
  return m;
}

/* ---------- de stukken: gedraaid hout, één vakje is één eenheid ---------- */
const FOOT=[[0,0],[.355,0],[.375,.025],[.375,.07],[.35,.1],[.3,.115],[.315,.15],[.3,.185],[.235,.21]];
function turned(profile) {
  const line=new THREE.CatmullRomCurve3(profile.map(([r,y])=>new THREE.Vector3(r,y,0)),false,'catmullrom',.18);
  return new THREE.LatheGeometry(line.getPoints(profile.length*3).map(p=>new THREE.Vector2(Math.max(0,p.x),p.y)),26);
}
function merged(list) {
  const pos=[], nor=[], idx=[];
  for (const g of list) { const n=pos.length/3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); const I=g.index; for (let i=0; i<(I?I.count:g.attributes.position.count); i++) idx.push(n+(I?I.getX(i):i)); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setIndex(idx); return g;
}
const knob=(r,x,y,z,s=10)=>new THREE.SphereGeometry(r,s,Math.round(s*.7)).translate(x,y,z);
const bar=(w,h,d,x,y,z,turn=0)=>new THREE.BoxGeometry(w,h,d).rotateY(turn).translate(x,y,z);
const makers={
  P:()=>merged([turned([...FOOT,[.15,.34],[.115,.5],[.12,.55],[.2,.585],[.2,.615],[.1,.64],[.085,.66]]),knob(.175,0,.79,0,18)]),
  R:()=>merged([turned([...FOOT,[.185,.36],[.165,.6],[.175,.68],[.25,.72],[.255,.76],[.23,.79],[.245,.93],[.24,.94],[.17,.94],[.165,.86],[0,.86]]),
    ...Array.from({ length:6 },(_,i)=>{ const a=i*tau/6; return bar(.13,.1,.075,Math.sin(a)*.205,.975,Math.cos(a)*.205,a); })]),
  B:()=>merged([turned([...FOOT,[.155,.38],[.11,.68],[.115,.76],[.21,.795],[.21,.825],[.11,.85],[.12,.885],[.175,.98],[.165,1.09],[.1,1.2],[.03,1.27],[0,1.275]]),knob(.05,0,1.3,0)]),
  Q:()=>merged([turned([...FOOT,[.175,.4],[.12,.8],[.125,.9],[.235,.94],[.235,.975],[.125,1.0],[.135,1.05],[.2,1.24],[.235,1.33],[.215,1.34],[.17,1.29],[.1,1.33],[0,1.36]]),
    ...Array.from({ length:8 },(_,i)=>knob(.034,Math.sin(i*tau/8)*.215,1.345,Math.cos(i*tau/8)*.215,8)),knob(.06,0,1.4,0)]),
  K:()=>merged([turned([...FOOT,[.185,.42],[.13,.86],[.135,.97],[.25,1.01],[.25,1.05],[.135,1.08],[.145,1.13],[.2,1.3],[.225,1.42],[.2,1.445],[.1,1.49],[0,1.51]]),
    bar(.062,.24,.062,0,1.61,0),bar(.19,.062,.062,0,1.635,0)]),
  N:()=>{
    const c=new Clay('#ffffff',.07);
    c.tube([[0,.2,.02],[0,.42,-.03],[0,.66,-.09],[0,.9,-.06],[0,1.0,.02]],[.225,.19,.165,.135,.115]).ball([0,.5,.12],[.15,.2,.13]);
    c.limb([0,.97,.03],[0,.76,.31],.115,.07).ball([0,.86,.1],[.098,.125,.135]).ball([0,.745,.315],[.07,.068,.075],{ k:.04 });
    c.limb([.05,1.05,-.03],[.062,1.2,-.05],.04,.012,{ both:true,k:.03 });
    c.tube([[0,1.1,-.06],[0,1.0,-.17],[0,.8,-.235],[0,.58,-.22],[0,.4,-.18]],[.03,.045,.05,.045,.02],{ k:.03 });
    c.ball([.105,.93,.11],.022,{ both:true,cut:true,k:.02 }).ball([.05,.765,.375],.014,{ both:true,cut:true,k:.015 }).limb([.07,.715,.36],[.085,.77,.24],.011,.008,{ both:true,cut:true,k:.015 });
    const head=c.build({ cell:.036,box:[-.3,.1,-.36,.3,1.28,.46],shade:.4 });
    return merged([turned([...FOOT,[.2,.24],[0,.25]]),head]);
  },
};
// Welke stukken er staan, op volgorde van opkomen: [soort, kleur, vakje].
const CAST='K0 N1 P0 Q1 P1 B0 P0 R1 P1 N0 K1 P0 B1 P1 Q0 P0 R0 P1 N1 P0 B0 P1 P1 R1 P0 P0 N0 P1 B1 P0 R0 P1'.split(' ').map((s,i)=>[s[0],+s[1],Math.round(1.55*i**1.42)+(i?i%2:0)]);

let shapes;
export function chessboard(root,kit) {
  shapes??={ tile:tile(),men:Object.fromEntries(Object.entries(makers).map(([k,make])=>[k,make()])) };
  const { group,mesh,box,batch }=kit, dir=[3.1,6.4,8], frame=framing(group(root),dir,7.3,6.3), all=root.children[0], glow=farGlow(root);
  mood(root,{ sky:1.05,key:3.3,rim:2.6,skyColor:'#ffe9dc',groundColor:'#7a2c38',keyColor:'#fff0d6',rimColor:'#ffb49a',from:[-6,8.5,4.5] });
  const floor=ground(root,{ rx:15,rz:13,color:()=>'#7d2433',fade:.8,rings:14,sides:48,material:{ roughness:1 } });
  const amount={ value:IDLE }, board=new THREE.InstancedMesh(shapes.tile.clone(),wood(true,amount),MOST), seat=new Float32Array(MOST*4), one=new THREE.Matrix4();
  spots.forEach(([x,z],i)=>{ seat.set([x,z,(x+z)&1?0:1,i],i*4); board.setMatrixAt(i,one); });
  board.geometry.setAttribute('seat',new THREE.InstancedBufferAttribute(seat,4)); board.frustumCulled=false; all.add(board);
  // De lijst: vier balken met schuine kanten en een donkere bodem waar nog een vakje moet komen.
  // De hoeken zijn in verstek gezaagd: de buitenkant van een balk is langer dan de binnenkant.
  const beam=(()=>{ const s=new THREE.Shape([[0,0],[EDGE,0],[EDGE,.13],[EDGE-.05,.19],[.07,.23],[0,.2]].map(p=>new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s,{ depth:1,bevelEnabled:false }).translate(0,0,-.5); })();
  const oak=wood(false,amount), beams=[0,1,2,3].map(()=>mesh(all,beam.clone(),oak)), bed=box(all,'#2a0f10',0,.03,0,1,.05,1), shade=blot(all,1,1,'#22060f',.62,-.02);
  const paint=new THREE.MeshStandardMaterial({ roughness:.3 }), men={}, feet=batch(all,blotGeo(),blotMaterial('#1a0607',.6),CAST.length);
  for (const k of Object.keys(makers)) men[k]=batch(all,shapes.men[k],paint,CAST.filter(c=>c[0]===k).length);
  const lists=Object.keys(makers).map(k=>[k,CAST.filter(c=>c[0]===k)]);
  let want=IDLE, now=IDLE, drawn=-1, first=true;
  const size=[0,0,0,0], outline=[0,0,0,0,0,0];
  return {
    width:7.1,height:6.2,dir,look:[0,0,0],halo:'#ff9a6b',
    set(n) { want=tamed(n||IDLE,EXACT,MOST-1); if (!n) now=IDLE; },
    update(t,dt) {
      glow();
      const k=first?1:glide(dt,6), goal=edges[Math.max(0,Math.ceil(want)-1)];
      now=want>30&&now>12?now*(want/now)**k:now+(want-now)*k; if (Math.abs(want-now)<Math.max(.02,want*.0015)) now=want;
      let moving=now!==drawn;
      goal.forEach((v,i)=>{ const d=v-size[i]; if (Math.abs(d)>.002) { size[i]+=d*k; moving=true; } else size[i]=v; });
      first=false;
      if (!moving) return;
      drawn=now;
      const a=size[0]-.5, b=size[1]+.5, c=size[2]-.5, d=size[3]+.5, w=b-a, h=d-c, x=(a+b)/2, z=(c+d)/2, q=EDGE*Math.max(1,Math.sqrt(Math.max(w,h))/3), up=q/EDGE;
      amount.value=now; board.count=Math.min(MOST,Math.ceil(now));
      // Bij een groot bord wordt de lijst iets zwaarder, anders verdwijnt hij.
      [[b,z,0,h],[x,c,tau/4,w],[a,z,tau/2,h],[x,d,-tau/4,w]].forEach(([px,pz,turn,long],i)=>{ beams[i].position.set(px,0,pz); beams[i].rotation.y=turn; beams[i].frustumCulled=false; beams[i].scale.set(up,1+.35*(up-1),1);
        const from=beam.attributes.position, to=beams[i].geometry.attributes.position; for (let j=0; j<from.count; j++) to.setZ(j,Math.sign(from.getZ(j))*(long/2+from.getX(j)*up)); to.needsUpdate=true; });
      bed.position.set(x,.03,z); bed.scale.set(w,1,h);
      shade.position.set(x+.12*w,-.02*Math.max(w,h),z+.1*h); shade.scale.set(w*.78+q*1.6,1,h*.78+q*1.6);
      const pose=(o,[,,at],i,s=1)=>{ const [px,pz]=spots[at], pop=smooth(at+.3,at+1.3,now); o.position.set(px,HIGH+(1-pop)*1.2,pz); o.scale.setScalar(Math.max(.001,pop)*s); };
      for (const [name,list] of lists) men[name].update(list.length,(o,i)=>{ pose(o,list[i],i); o.rotation.y=.5*(rnd(list[i][2]+3)-.5)+(name==='N'?(list[i][1]?1.15:.35):0); return list[i][1]?'#2c1713':'#f6dfb4'; });
      feet.update(CAST.length,(o,i)=>{ pose(o,CAST[i],i); o.position.y=HIGH+.006; o.position.x+=.07; o.scale.set(o.scale.x*.56,1,o.scale.x*.52); });
      const tall=1.75;
      outline.splice(0,6,a-q,b+q,0,tall,c-q,d+q);
      const scale=frame([outline]); floor.position.y=all.position.y-.03*scale;
    },
  };
}
