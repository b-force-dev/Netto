// Een skelethand op een museumstandaard. Zonder gok draagt hij een gebreide want; daarna krijgt de hand zoveel botjes als je denkt.
// Alles wat ivoor is telt mee: pols, handpalm en vingers. De onderarm is van hout en hoort bij de standaard.
import * as THREE from 'three';
import { Clay, join, orb, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { mood } from './growth.js';
import { glide, tamed } from './flow.js';

const BONE='#f4e7c9', PIT='#a88c62', WOOD='#6d3a24', GRAIN='#3d1c12', BRASS='#d9a441', DEEP='#9c6a22';
// Duim, wijs-, middel-, ringvinger en pink: middenhandsbeen van a naar b, richting en lengte van de vinger.
const RAYS=[
  { a:[-.63,.45,.15],b:[-1.27,1.29,.40],lean:-.66,long:1.72,wide:1.06,side:-1.15,fan:-.62 },
  { a:[-.33,.66,.05],b:[-.60,2.22,.08],lean:-.13,long:1.95,wide:1,side:-1,fan:-.36 },
  { a:[-.09,.70,.03],b:[-.08,2.34,.05],lean:-.005,long:2.2,wide:1.03,side:.82,fan:-.12 },
  { a:[.15,.65,.03],b:[.42,2.14,.05],lean:.12,long:2.06,wide:.96,side:1,fan:.38 },
  { a:[.37,.55,.05],b:[.86,1.86,.09],lean:.27,long:1.66,wide:.86,side:1.1,fan:.66 },
];

/* Vingerkootje van y=0 tot y=1. Alleen de schacht rekt mee met de lengte; de gewrichtjes houden hun vorm. */
function phalanx(tip) {
  const c=new Clay(BONE,.07);
  c.limb([0,.10,0],[0,.90,0],.112,tip?.064:.098).ball([0,.075,0],[.182,.088,.145],{k:.10}).ball([0,-.035,.0],[.115,.07,.10],{cut:true,k:.04});
  if (tip) c.ball([0,.93,.0],[.105,.075,.055],{k:.06}).ball([0,.62,-.02],[.07,.2,.05],{k:.06});
  else c.ball([.072,.925,.008],[.078,.082,.108],{both:true,k:.045}).ball([0,.99,.05],[.026,.07,.12],{cut:true,k:.035});
  c.paint([0,.02,0],[.24,.07,.24],PIT,{soft:.7,power:.5}).paint([0,.55,.10],[.03,.13,.07],PIT,{soft:.6,power:.35});
  return join([[c.build({ cell:.026,box:[-.26,-.07,-.24,.26,1.09,.24],shade:.5 })]]);
}
const PULL=`float st=length(instanceMatrix[1].xyz)/length(instanceMatrix[0].xyz);`;
const bony=()=>matte({ roughness:.6 },{ key:'kootje',uniforms:{},normal:`{ ${PULL} objectNormal.y*=st; }`,body:`{ ${PULL} transformed.y=(position.y+(st-1.)*clamp((position.y-.24)/.52,0.,1.))/st; }` });

// Middenhandsbeentje van y=0 tot y=1, dikker en met een lichte buiging.
function metacarpal() {
  const c=new Clay(BONE,.06);
  c.limb([0,.06,0],[0,.5,-.045],.128,.1,{k:.02}).limb([0,.5,-.045],[0,.94,0],.1,.122,{k:.02}).ball([0,.05,0],[.158,.085,.145]).ball([0,.955,.0],[.16,.09,.165]).ball([0,.89,0],[.162,.055,.115]);
  c.paint([0,.84,0],[.2,.06,.2],PIT,{soft:.8,power:.4}).paint([0,.13,0],[.2,.05,.2],PIT,{soft:.8,power:.4});
  return join([[c.build({ cell:.03,box:[-.26,-.1,-.26,.26,1.12,.26],shade:.6 })]]);
}
// Handwortelbeentje: een kiezel van ongeveer 1 bij 1 bij 1.
function pebble() {
  const c=new Clay(BONE,.1);
  c.slab([0,0,0],[.98,.96,.95],.38,{ rot:[0,0,.12] }).paint([0,-.42,0],[.6,.16,.6],PIT,{ soft:.8,power:.45 });
  c.rough((x,y,z)=>.03*Math.sin(x*5+y*3)+.025*Math.sin(z*6-y*4));
  return join([[c.build({ cell:.075,box:[-.7,-.7,-.7,.7,.7,.7],shade:.5 })]]);
}
// Spaakbeen en ellepijp, gesneden uit hetzelfde hout als de voet.
function forearm() {
  const tone=(c,p,r)=>c.paint(p,r,GRAIN,{ soft:.8,power:.5 }), grain=c=>c.rough((x,y,z)=>.004*Math.sin(x*70+y*5+Math.sin(y*4)*2));
  const arm=new Clay(WOOD,.10);
  arm.tube([[-.21,-.20,.01],[-.25,-.62,.0],[-.24,-1.32,-.01]],[.20,.13,.13],{k:.02}).ball([-.21,-.13,.02],[.275,.12,.19]).ball([-.16,.035,.02],[.24,.075,.17],{cut:true,k:.05}).limb([-.42,-.12,.02],[-.45,-.02,.02],.08,.05,{k:.06});
  tone(arm,[-.21,-.3,0],[.3,.14,.3]); grain(arm);
  const ulna=new Clay(WOOD,.08);
  ulna.tube([[.24,-.18,.0],[.25,-.62,-.01],[.21,-1.32,-.01]],[.118,.104,.115],{k:.02}).ball([.24,-.11,.01],[.15,.085,.14]).limb([.33,-.12,-.02],[.35,-.0,-.02],.05,.035,{k:.05}); tone(ulna,[.24,-.26,0],[.2,.1,.2]); grain(ulna);
  return join([[arm.build({ cell:.042,box:[-.62,-1.5,-.3,.14,.16,.32],shade:.75 }),null,{ gloss:.45 }],[ulna.build({ cell:.042,box:[.0,-1.5,-.28,.5,.14,.28],shade:.75 }),null,{ gloss:.45 }]]);
}

const stand=()=>bake((g,{ lathe,disc,ball,rod,ring,box })=>{
  const s=m=>shine(m,.8), w=m=>shine(m,.42);
  w(lathe(g,WOOD,[[0,0],[1.30,0],[1.35,.05],[1.35,.13],[1.28,.19],[1.19,.21],[1.15,.27],[1.15,.36],[1.09,.43],[.96,.46],[0,.47]],72));
  s(ring(g,BRASS,0,.225,0,1.19,.022)).rotation.x=Math.PI/2;
  s(lathe(g,BRASS,[[0,.45],[.42,.45],[.42,.50],[.34,.54],[.20,.58],[.12,.68],[.085,.80],[.075,1.0],[0,1.0]],40));
  s(rod(g,BRASS,[0,.9,0],[0,2.08,0],.066));
  // Beugel om de twee onderarmbeenderen.
  for (const y of [1.26]) { const q=s(ring(g,DEEP,-.0,y,.0,.40,.042)); q.rotation.x=Math.PI/2; q.scale.y=.62; s(ball(g,BRASS,0,y,.25,.075,.075,.06)); }
});

/* De want: rechte steken in rijtjes, een geribde boord en een lichte band met ruitjes. */
function mitten() {
  const c=new Clay('#fff',.16);
  c.slab([.06,1.62,.10],[1.84,2.5,.72],.34).ball([.03,2.75,.13],[.86,1.12,.37],{k:.3}).ball([.05,.70,.09],[.74,.62,.40],{k:.2})
    .limb([-.68,.84,.20],[-1.43,1.76,.40],.46,.37,{k:.24}).limb([-1.43,1.76,.40],[-1.65,2.22,.46],.37,.30,{k:.1});
  c.rough((x,y,z)=>.016*Math.sin(y*3.1+x*2.3)+.012*Math.sin(x*5.2-y*2.1+z*3));
  const body=c.build({ cell:.062,box:[-2.1,.05,-.55,1.25,4.0,.95],shade:.55 });
  const pos=[], idx=[], M=128, N=18;
  for (let i=0;i<=N;i++) for (let j=0;j<M;j++) {
    const v=i/N, a=j/M*Math.PI*2, roll=Math.sin(Math.min(1,v*1.0)*Math.PI), rib=.028*Math.cos(a*32), r=(.735+.05*roll+rib+(v<.08?-.05*(1-v/.08):0)+(v>.94?-.06*((v-.94)/.06):0));
    pos.push(.04+Math.sin(a)*r,-.06+v*.62,.08+Math.cos(a)*r*.60); if (i<N) { const p=i*M+j,q=i*M+(j+1)%M; idx.push(p,q,p+M,q,q+M,p+M); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  return join([[body],[g,'#fff',{ gloss:.5 }]]);
}
function wool() {
  const m=matte({ roughness:.95,side:THREE.DoubleSide }), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base(sh);
    sh.vertexShader='varying vec3 vAt,vN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;vN=normal;');
    sh.fragmentShader='varying vec3 vAt,vN;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { vec3 p=vAt; float cuff=step(.25,vGloss); vec2 q=vec2(p.x*7.6,p.y*9.2); float thumb=step(p.x+(p.y-1.3)*.18,-.93)*step(p.y,2.7);
        vec2 r=mix(q,vec2(p.x*6.1+p.y*4.6,p.y*7.0-p.x*5.6),thumb); float col=fract(r.x)-.5, up=r.y+abs(col)*1.15, row=fract(up)-.5;
        float aa=smoothstep(.55,.2,fwidth(r.y)); float yarn=smoothstep(.5,.12,abs(row))*smoothstep(.0,.10,abs(col))*smoothstep(.5,.40,abs(col));
        vec2 cell=vec2(floor(r.x),floor(up)); vec3 red=vec3(.62,.045,.055), cream=vec3(.93,.83,.64), c=red;
        float y=floor(q.y+abs(fract(q.x)-.5)*1.15), k=y-13.; float x=mod(floor(q.x)+40.,8.)-4.; float band=step(0.,k)*step(k,10.)*(1.-thumb);
        float dia=step(abs(abs(x)+abs(k-5.)-3.),.6)+step(abs(x)+abs(k-5.),.6); c=mix(c,cream,band*max(clamp(dia,0.,1.),step(k,.5)+step(9.5,k)));
        c*=mix(.86,mix(.42,1.16,yarn),aa*(1.-cuff)+0.*cuff); if (cuff>.5) c=red*(.72+.5*smoothstep(-.03,.03,sin(atan((p.x-.04),(p.z-.08)/.6)*32.+1.57)*.03));
        diffuseColor.rgb=c*diffuseColor.r; }`).replace('mix(roughness, .24, vGloss)','roughness'); };
  m.customProgramCacheKey=()=>'want'; return m;
}

const MOST=28, FRONT=new THREE.Vector3(0,0,1);
// De acht echte handwortelbeentjes in twee rijen: plek en halve maat.
const WRIST=[[-.30,.12,.04,.17,.14,.17],[-.03,.10,.02,.165,.15,.18],[.22,.13,.03,.145,.13,.15],[.34,.22,.17,.095,.1,.09],[-.47,.29,.13,.135,.12,.14],[-.27,.42,.05,.115,.135,.14],[-.05,.41,.03,.135,.19,.17],[.21,.38,.03,.155,.155,.16]];
// Minder beentjes: hoogstens twee rijen, waarin elk beentje breder is.
function wrist(c) {
  if (c>7) return WRIST;
  const low=c<4?c:Math.ceil(c/2), out=[];
  for (let i=0;i<c;i++) { const top=i>=low, m=top?c-low:low, j=top?i-low:i, w=.8/m; out.push([-.44+w*(j+.5),top?.41:.13,.04+(m>1?.03*(j%2):0),Math.min(w*.5,.35),top?.15:.145,.16]); }
  return out;
}
// Eerst wat pols, dan de stralen: elke straal is een middenhandsbeentje met daarop de vingerkootjes.
const ORDER=[1,0,3,2,4];
function share(n,real) {
  if (!n) return { wrist:0,rays:[0,0,0,0,0] };
  if (real) return { wrist:8,rays:[3,4,4,4,4] };
  const c=Math.min(8,Math.max(1,Math.round(n*.3))), left=n-c;
  return { wrist:c,rays:RAYS.map((_,i)=>tamed(Math.floor(left/5)+(ORDER.indexOf(i)<left%5?1:0),16,MOST)) };
}

export function boneHand(root,kit) {
  mood(root,{ sky:1.25,key:3.0,rim:3.0,skyColor:'#fff3dd',groundColor:'#5a4a86',keyColor:'#ffe9c4',rimColor:'#86a4ff',from:[-5,8,7] });
  const FLOOR=-3.55, all=kit.group(root,0,FLOOR,0), metal=matte({ metalness:.25 }), skin=matte({ roughness:.62 });
  kit.mesh(all,stand(),metal); blot(all,2.7,2.0,'#04082e',.75,.004).position.set(.25,.004,.1);
  const hand=kit.group(all,0,2.42,0); hand.rotation.y=.16;
  kit.mesh(hand,forearm(),metal);
  const bone=bony(), palms=kit.batch(hand,metacarpal(),bone,5), stones=kit.batch(hand,pebble(),skin,8), mids=kit.batch(hand,phalanx(false),bone,5*MOST), tips=kit.batch(hand,phalanx(true),bone,5);
  const glove=kit.mesh(hand,mitten(),wool());
  const now=RAYS.map(()=>0), pile=WRIST.map(q=>[...q.slice(0,3),0,0,0]); let goal=share(0), base=0, bare=0, want=0, size=1, first=true, wave=0;
  const p=new THREE.Vector3(), d=new THREE.Vector3(), side=new THREE.Vector3(), turn=new THREE.Quaternion(), m=new THREE.Matrix4(), z=new THREE.Vector3();
  const pose1=d=>{ side.crossVectors(d,FRONT).normalize(); z.crossVectors(side,d); m.makeBasis(side,d,z); turn.setFromRotationMatrix(m); };
  function build(t) {
    const body=[], ends=[], hands=[], box=[-1.6,1.6,2.4];
    RAYS.forEach((ray,i)=>{
      if (now[i]<.04) return;
      // Een korte vinger heeft ook een kort middenhandsbeentje.
      const m0=Math.min(1,now[i])*(.42+.58*Math.min(1,Math.max(0,now[i]-1)/3)), a=ray.a, len=Math.hypot(...a.map((v,q)=>ray.b[q]-v))*m0;
      p.set(a[0],a[1]-base,a[2]); d.set(...ray.b).sub(z.set(...a)).normalize(); pose1(d);
      const thick=Math.min(1.04*ray.wide,len*1.35);
      hands.push({ at:p.toArray(),turn:turn.clone(),fat:thick,seg:len }); p.addScaledVector(d,len);
      box[2]=Math.max(box[2],p.y);
      const k=now[i]-1; if (k<.04) return;
      const count=Math.ceil(k-.001), w=[]; let sum=0;
      for (let j=0;j<count;j++) { const v=Math.min(1,k-j)/(1+.6*j)**(.85-.42*(k*k/(k*k+240))); w.push(v); sum+=v; }
      const long=ray.long*Math.sqrt(k/3), q=k*k/(k*k+240), coil=q*6.1, far=ray.fan*q*1.5;
      let s=0;
      const lean=ray.lean+far, ahead=.16+.36*Math.min(1,k/4);
      p.x+=Math.sin(lean)*.145*Math.min(1,k); p.y+=Math.cos(lean)*.145*Math.min(1,k);
      for (let j=0;j<count;j++) {
        const seg=long*w[j]/sum, u=s+w[j]/sum*.5;
        const a=lean+ray.side*coil*u**1.7-ray.side*q*1.0*Math.sin(u*Math.PI)+(.02+.16*q)*Math.sin(t*.9-u*(2+4*q)+i*.8)*u;
        const f=-.10+ahead*u*1.5*(1-q*.75)+(.035+.10*q)*Math.sin(t*.7-u*3+i*1.3)*u+wave*.35*Math.max(0,Math.sin(t*5-i*.7))*u;
        d.set(Math.sin(a)*Math.cos(f),Math.cos(a)*Math.cos(f),Math.sin(f)+q*.14*(i%2?1:-1)*u).normalize();
        pose1(d);
        const fat=Math.min(1.06*ray.wide*seg**.55,seg*1.75);
        (j===count-1?ends:body).push({ at:p.toArray(),turn:turn.clone(),fat,seg:seg*.985 });
        p.addScaledVector(d,seg); s+=w[j]/sum;
        box[0]=Math.min(box[0],p.x); box[1]=Math.max(box[1],p.x); box[2]=Math.max(box[2],p.y);
      }
    });
    const pose=list=>(o,i)=>{ const b=list[i]; o.position.set(...b.at); o.quaternion.copy(b.turn); o.scale.set(b.fat,b.seg,b.fat); };
    mids.update(body.length,pose(body)); tips.update(ends.length,pose(ends)); palms.update(hands.length,pose(hands));
    stones.update(8,(o,i)=>{ const q=pile[i]; o.position.set(q[0],q[1],q[2]); o.rotation.z=q[0]*.6; o.scale.set(...q.slice(3).map(v=>Math.max(.0001,v*2.02))); });
    return box;
  }
  return {
    height:7.7,width:7.4,dir:[.5,.95,10],look:[0,-.05,0],halo:'#8c97ff',
    set(n,real) { goal=share(n,real); want=n?1:0; wave=real?1:0; },
    update(t,dt) {
      const k=first?1:glide(dt,7);
      bare+=(want-bare)*(first?1:glide(dt,5)); if (Math.abs(want-bare)<.004) bare=want;
      RAYS.forEach((_,i)=>{ now[i]+=(goal.rays[i]-now[i])*(want&&bare<.8?0:k); if (Math.abs(goal.rays[i]-now[i])<.01) now[i]=goal.rays[i]; });
      const to=wrist(goal.wrist), q=want&&bare<.8?0:k; pile.forEach((v,i)=>v.forEach((x,j)=>{ const w=to[i]?to[i][j]:j<3?x:0; v[j]+=(w-x)*q; }));
      // Met weinig polsbeentjes zakt de hand op de onderarm.
      base+=((goal.wrist&&goal.wrist<4?.33:0)-base)*q;
      if (dt) wave*=Math.exp(-dt*.35);
      const box=build(t), fit=Math.min(1,7.15/(box[2]+2.42+.15),3.55/Math.max(-box[0],box[1]));
      size+=(fit-size)*(first?1:glide(dt,6)); first=false;
      all.scale.setScalar(size);
      // De want glijdt naar boven van de hand af.
      glove.visible=bare<.97; const off=bare*bare; glove.position.y=off*5.5; glove.scale.setScalar(Math.max(.01,1-off*.9)); glove.rotation.z=-.35*off;
      hand.rotation.y=.16+.07*Math.sin(t*.4);
    },
  };
}
