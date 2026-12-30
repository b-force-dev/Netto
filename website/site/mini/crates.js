// Het hoofd van het Vrijheidsbeeld staat op de kade tussen houten kisten. Elke kist van de gok staat er echt.
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { Clay, join, place, noise } from '../clay.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { smooth } from './diorama.js';
import { glide, tamed } from './flow.js';
import { ground, mood } from './growth.js';
import { farGlow } from './backdrop.js';
import { sea } from './waves.js';
import { tau } from './kit.js';

const COPPER='#7cc4ab', DARK='#3f8878', LIGHT='#b4e4cd', MOST=640;
let shapes;
// Streng gezicht, haar met een scheiding in het midden, een diadeem met raampjes en zeven stralen. Kin tot kruin is ongeveer 2,2.
function liberty() {
  const c=new Clay(COPPER,.1);
  c.ball([0,.3,-.06],[.8,.92,.9])
    .limb([0,-.02,.16],[0,-.5,.28],.68,.47,{k:.22})
    .ball([0,-.8,.52],[.22,.18,.2],{k:.14})
    .limb([.5,-.2,.08],[.2,-.7,.38],.24,.19,{both:true,k:.24})
    .ball([.37,-.15,.58],[.22,.22,.19],{both:true,k:.26})
    .limb([.08,.3,.84],[.52,.29,.66],.075,.06,{both:true,k:.09})
    .ball([.3,.1,.93],[.24,.14,.16],{both:true,cut:true,k:.12})
    .limb([0,.36,.84],[0,-.1,1.06],.078,.092,{k:.07})
    .ball([0,-.15,1.03],[.105,.08,.1],{k:.05})
    .ball([.1,-.17,.95],[.07,.06,.085],{both:true,k:.05})
    .ball([0,-.49,.72],[.27,.14,.16],{k:.12})
    .limb([0,-.45,-.1],[0,-1.5,-.16],.44,.52,{k:.12});
  // Golvend haar vanaf de scheiding, langs de slapen naar een wrong achterop.
  for (const [p,r] of [[[[.02,.86,.76],[.34,.74,.76],[.64,.48,.6],[.82,.14,.36],[.84,-.14,.02]],.15],[[[.02,1.04,.6],[.5,.98,.48],[.82,.62,.32],[.92,.24,.04]],.19],[[[.1,1.18,.05],[.55,1.02,.05],[.86,.6,-.2],[.72,.05,-.5]],.24]]) c.tube(p,[r*.8,r,r,r*.95,r*.8],{both:true,k:.05});
  c.ball([0,.45,-.42],[.88,.82,.72],{k:.1}).ball([0,-.02,-1.02],[.36,.4,.34],{k:.08}).tube([[.55,-.18,-.35],[.36,-.55,-.42],[.4,-.95,-.3]],[.13,.12,.07],{both:true,k:.06});
  // De plooien van het kleed onder de hals.
  c.tube([[-.98,-1.7,-.1],[-.55,-1.5,.36],[0,-1.62,.6],[.55,-1.5,.36],[.98,-1.7,-.1]],[.24,.2,.17,.2,.24],{k:.16}).ball([0,-1.78,-.12],[1.12,.36,.74],{k:.2});
  c.rough((x,y,z)=>{
    const hair=smooth(-.45,-.25,y)*Math.max(smooth(.62,.42,z),smooth(.6,.7,Math.abs(x)),smooth(.55,.68,y)), cloth=smooth(-1.25,-1.45,y);
    return hair*.026*Math.sin(x*4+y*22+Math.sin(z*7+x*5)*1.6)+cloth*.03*Math.sin(Math.atan2(x,z)*11+y*3);
  });
  for (let i=0; i<34; i++) c.paint([-1+2*noise(i*3.1,1,1),-1.4+2.8*noise(i*5.7,2,2),-.4+1.4*noise(i,3,3)],[.06+.1*noise(i,9,1),.25+.35*noise(i,4,8),.5],i%2?LIGHT:DARK,{soft:.9,power:.3});
    const list=[[c.build({cell:.036,box:[-1.3,-2.06,-1.45,1.3,1.6,1.25],shade:.8,reach:6}),null]];
  // Lippen en ogen apart en fijner, zodat hun randen scherp blijven.
  const lip=(up,high,deep)=>{
    const g=new THREE.PlaneGeometry(1,1,40,12), p=g.attributes.position;
    for (let i=0; i<p.count; i++) {
      const u=p.getX(i)*2, v=.5+p.getY(i), e=1-u*u, bow=up?1-.22*Math.exp(-((u/.16)**2))+.12*Math.exp(-(((Math.abs(u)-.3)/.16)**2)):1;
      p.setXYZ(i,.225*u,-.487+.012*u*u*(up?-1:-1)+(up?v:v-1)*high*bow*e**.7,.872-.12*u*u+deep*e**.5*Math.sin(Math.PI*(up?.12+.88*v:.12+.88*(1-v)))-.02*(up?v:1-v));
    }
    g.computeVertexNormals(); return g;
  };
  list.push([lip(true,.066,.058),'#7fc4ab'],[lip(false,.082,.068),'#7fc4ab'],[place(new THREE.SphereGeometry(1,20,10),0,-.488,.8,.19,.012,.085),DARK]);
  for (const s of [-1,1]) {
    const lid=(from,to,q,tilt,color)=>list.push([place(new THREE.SphereGeometry(1,28,14,0,tau,from,to),s*.295,.095,.665,.195*q,.135*q,.17*q,[tilt,s*.16,0]),color]);
    lid(0,Math.PI,1,0,'#a5dcc4'); lid(0,1.13,1.13,.22,COPPER); lid(2.25,.9,1.1,.1,COPPER);
  }
  // Diadeem: een band die vooraan het hoogst is, met 25 boograampjes, en zeven stralen.
  const crown=bake((g,{ group,lathe,box,ball,disc })=>{
    const d=group(g,0,.9,-.1); d.rotation.x=-.2;
    lathe(d,COPPER,[[.86,-.02],[1.0,-.02],[1.03,.05],[1.0,.1],[1.03,.36],[1.1,.4],[1.1,.47],[1.0,.49],[.92,.44],[.9,.1]],64);
    for (let i=0; i<25; i++) { const a=(i-12)*.115, w=group(d,Math.sin(a)*1.015,.225,Math.cos(a)*1.015); w.rotation.y=a; box(w,'#1f4d47',0,-.015,.0,.062,.13,.03); disc(w,'#1f4d47',0,.05,.0,.031,.03,.031,10).rotation.x=Math.PI/2; box(w,LIGHT,.057,0,.0,.016,.2,.035); }
    for (let i=0; i<7; i++) {
      const a=(i-3)*.47, s=Math.sin(a), k=Math.cos(a), r=group(d,s*1.02,.44,k*.62+.02); r.rotation.set(.42*k,0,-a*.86,'ZXY');
      const spike=new THREE.ConeGeometry(.092,1.25,4).rotateY(Math.PI/4).scale(1,1,.6).translate(0,.6,0); const m=new THREE.Mesh(spike,new THREE.MeshStandardMaterial({color:i%2?COPPER:'#8ccfb7'})); r.add(m);
      ball(r,DARK,0,.0,0,.1,.06,.08);
    }
  });
  list.push([crown,null]);
  return join(list);
}
// Een lattenkist met hoekstijlen en een schuine lat; ribbe 1.
const crate=()=>bake((g,{ box,group })=>{
  const tone=['#d9a566','#cf9857','#e2b277','#c68d4e'];
  box(g,'#5f3b20',0,.5,0,.9,.94,.9);
  for (let f=0; f<4; f++) {
    const s=group(g); s.rotation.y=f*tau/4;
    for (let i=0; i<4; i++) box(s,tone[(i+f)%4],0,.145+i*.237,.468,.97,.215,.03);
    for (const x of [-.43,.43]) box(s,'#b97f44',x,.5,.495,.11,.99,.035);
    box(s,'#b97f44',0,.5,.493,.085,1.08,.03).rotation.z=f%2?.72:-.72;
  }
  for (let i=0; i<5; i++) box(g,tone[(i*3)%4],-.396+i*.198,.985,0,.184,.035,.98);
  for (const z of [-.4,.4]) box(g,'#b97f44',0,1.012,z,.98,.03,.1);
});
// Vaste plekken rond het hoofd: van dichtbij naar ver en van laag naar hoog. Vooraan blijft het gezicht vrij.
const slots=[];
{
  const STEP=1;
  for (let i=-10; i<=10; i++) for (let j=-7; j<=5; j++) {
    const u=i*STEP+(j%2)*.36, x=u+.1*Math.sign(u), z=j*STEP, d=Math.hypot(x/.96,(z+.2)/.95);
    if (d<1.78||(z>.4&&Math.abs(x)<1.9+z*.24)) continue;
    const front=Math.max(0,z), tall=z>1.2?1:z>.2?2:z>-1.4?4:z>-3.4?6:7;
    for (let k=0; k<tall; k++) slots.push({x:x+(rnd(i*31+j*7+k)-.5)*.04,y:k,z:z+(rnd(i*13+j*17+k)-.5)*.04,turn:(rnd(i*5+j*3+k*11)-.5)*.1,tone:Math.floor(rnd(i+j*9+k*5)*4),
      cost:d+k*(.5+.3*rnd(i*3+j))+front*.55+rnd(i*7+j)*.5});
  }
  slots.sort((a,b)=>a.cost-b.cost);
  // Hoe breed de stapel tot en met deze kist is, bepaalt straks hoe ver we uitzoomen.
  let far=0; for (const s of slots) { far=Math.max(far,Math.abs(s.x)+.6); s.far=far; }
}

export function crates(root,kit) {
  shapes??={liberty:liberty(),crate:crate()};
  mood(root,{sky:1.4,key:2.9,rim:2.3,keyColor:'#ffefd2'});
  const { group,mesh,batch,box }=kit, all=group(root,0,-2.35,0), glow=farGlow(root), skin=matte();
  const roll=sea(all,{size:[70,50],at:[0,-22],deep:'#144f9c',clear:'#2c86cf',shine:'#cfeaff',round:[17,13,-10]}); all.children[0].position.y=-1.1; all.children[0].material.depthWrite=false;
  const tone=new THREE.Color(), a=new THREE.Color('#8d8aa6'), b=new THREE.Color('#aaa7bd');
  const quay=ground(all,{rx:17,rz:12.5,fade:.6,rings:90,sides:150,height:(x,z)=>z<-7.6?-2:0,color:(x,z)=>tone.copy(a).lerp(b,noise(x*.8+40,1,z*1.1+40))}); quay.renderOrder=-1;
  const head=group(all,0,.36,.05); mesh(head,shapes.liberty,matte({roughness:.62})).position.y=2.02; head.scale.setScalar(1.12);
  // Het hoofd rust op een lage houten slede met stro.
  mesh(all,bake((g,{ box,rod })=>{
    for (const x of [-.85,.85]) box(g,'#8a5a31',x,.13,0,.3,.26,2.5,.03);
    for (let i=0; i<6; i++) box(g,['#c48c4e','#d39c5c'][i%2],0,.32,-1.02+i*.41,2.5,.12,.36,.02);
    for (let i=0; i<120; i++) { const k=rnd(i)*tau, r=.95+.34*rnd(i+50), x=Math.sin(k)*r, z=Math.cos(k)*r*.86, q=rnd(i+90)*tau; rod(g,['#f0cf7a','#dcb556','#f7dd96'][i%3],[x-.17*Math.sin(q),.4+.1*rnd(i+7),z-.17*Math.cos(q)],[x+.17*Math.sin(q),.42+.16*rnd(i+8),z+.17*Math.cos(q)],.012); }
  }),skin);
  blot(all,2.3,2,'#1a1f4d',.6,.01);
  const pile=batch(all,shapes.crate,skin,MOST), shade=blot(all,1,1,'#1a1f4d',.38,.008);
  let want=0, now=0, drawn=-1, zoom=1.2;
  function lay() {
    const count=Math.ceil(now-1e-6);
    pile.update(count,(o,i)=>{ const s=slots[i], pop=Math.min(1,Math.max(.05,(now-i)*.3+(now===want?1:0)));
      o.position.set(s.x,s.y*.905+(1-pop)*1.2,s.z); o.rotation.y=s.turn+(s.tone%2)*tau/4; o.scale.setScalar(.88*pop); return ['#ffffff','#f1ddc3','#fff1dc','#e2cbb0'][s.tone]; });
    const far=count?slots[count-1].far:0;
    shade.visible=count>0; shade.scale.set(Math.max(1.8,far*1.12),1,Math.max(1.8,far*.72)); shade.position.z=-.7;
  }
  return {
    height:6.9,width:7.4,dir:[1.5,2.3,10],look:[0,.05,0],halo:'#8cc8ff',
    set(n) { want=Math.min(slots.length,tamed(n,420,MOST)); if (!n) now=0; },
    update(t,dt) {
      glow(); roll(t);
      now+=(want-now)*glide(dt,7); if (Math.abs(want-now)<.04) now=want;
      if (now!==drawn) { drawn=now; lay(); }
      // Meer kisten betekent een ruimere blik; het hoofd blijft het midden.
      const far=now?slots[Math.min(slots.length,Math.ceil(now))-1].far:0, goal=Math.min(1.06,3.62/(far+.25),3.9/(2.6+Math.min(now,500)**.4*.34));
      zoom+=(goal-zoom)*glide(dt,6); all.scale.setScalar(zoom); all.position.y=-2.95+.75*(1.06-zoom);
      head.rotation.y=.2+.03*Math.sin(t*.35);
    },
  };
}
