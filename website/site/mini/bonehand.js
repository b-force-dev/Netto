/* Een skelethand op een standaard, op de schrijftafel van een dokter. Zonder gok draagt hij een gebreide want; daarna gaat die uit en
   krijgt de hand zoveel botjes als je denkt. Alles wat ivoor is telt mee; de onderarm is van hout en hoort bij de standaard.
   Van vijftien tot ruim honderd botjes blijft het dezelfde hand: alleen de handpalm bestaat dan uit minder of meer stukjes. De handpalm
   zoals hij echt is, is pas bij de uitslag te zien. Zo wijst het beeld het antwoord niet aan. */
import * as THREE from 'three';
import { Clay, join } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { DOCTOR_PARTS, doctorsRoom } from './doctorsroom.js';
import { glide, tamed } from './flow.js';
import { refit } from './narrow.js';
import { lens, shadows } from './optics.js';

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
function phalanx(tip,cell=.026) {
  const c=new Clay(BONE,.07);
  c.limb([0,.10,0],[0,.90,0],.112,tip?.064:.098).ball([0,.075,0],[.182,.088,.145],{k:.10}).ball([0,-.035,.0],[.115,.07,.10],{cut:true,k:.04});
  if (tip) c.ball([0,.93,.0],[.105,.075,.055],{k:.06}).ball([0,.62,-.02],[.07,.2,.05],{k:.06});
  else c.ball([.072,.925,.008],[.078,.082,.108],{both:true,k:.045}).ball([0,.99,.05],[.026,.07,.12],{cut:true,k:.035});
  c.paint([0,.02,0],[.24,.07,.24],PIT,{soft:.7,power:.5}).paint([0,.55,.10],[.03,.13,.07],PIT,{soft:.6,power:.35});
  return join([[c.build({ cell,box:[-.26,-.07,-.24,.26,1.09,.24],shade:.5 })]]);
}
const PULL=`float st=max(.55,length(instanceMatrix[1].xyz)/length(instanceMatrix[0].xyz));`;
const bony=()=>matte({ roughness:.6 },{ key:'kootje',uniforms:{},normal:`{ ${PULL} objectNormal.y*=st; }`,body:`{ ${PULL} transformed.y=(position.y+(st-1.)*clamp((position.y-.24)/.52,0.,1.))/st; }` });

// Middenhandsbeentje van y=0 tot y=1, dikker en met een lichte buiging.
function metacarpal() {
  const c=new Clay(BONE,.06);
  c.limb([0,.06,0],[0,.5,-.045],.128,.1,{k:.02}).limb([0,.5,-.045],[0,.94,0],.1,.122,{k:.02}).ball([0,.05,0],[.158,.085,.145]).ball([0,.955,.0],[.16,.09,.165]).ball([0,.89,0],[.162,.055,.115]);
  c.paint([0,.84,0],[.2,.06,.2],PIT,{soft:.8,power:.4}).paint([0,.13,0],[.2,.05,.2],PIT,{soft:.8,power:.4});
  return join([[c.build({ cell:.03,box:[-.26,-.1,-.26,.26,1.12,.26],shade:.6 })]]);
}
// Handwortelbeentje: een kiezel van ongeveer 1 bij 1 bij 1.
function pebble(cell=.075) {
  const c=new Clay(BONE,.1);
  c.slab([0,0,0],[.98,.96,.95],.38,{ rot:[0,0,.12] }).paint([0,-.42,0],[.6,.16,.6],PIT,{ soft:.8,power:.45 });
  c.rough((x,y,z)=>.03*Math.sin(x*5+y*3)+.025*Math.sin(z*6-y*4));
  return join([[c.build({ cell,box:[-.7,-.7,-.7,.7,.7,.7],shade:.5 })]]);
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
  for (const y of [1.26]) { const q=s(ring(g,DEEP,-.0,y,.0,.50,.046)); q.rotation.x=Math.PI/2; q.scale.y=.62; s(ball(g,BRASS,0,y,.31,.075,.075,.06)); }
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

const BIG=1.26, MESH=48, PALM=96, FRONT=V(0,0,1), mix=(a,b,k)=>a+(b-a)*k;
// De acht echte handwortelbeentjes in twee rijen: plek en halve maat.
const WRIST=[[-.30,.12,.04,.17,.14,.17],[-.03,.10,.02,.165,.15,.18],[.22,.13,.03,.145,.13,.15],[.34,.22,.17,.095,.1,.09],[-.47,.29,.13,.135,.12,.14],[-.27,.42,.05,.115,.135,.14],[-.05,.41,.03,.135,.19,.17],[.21,.38,.03,.155,.155,.16]];
/* De handpalm in k stukken: in kolommen onder de vingers, elke kolom in steeds meer stukjes. Per stuk: midden, halve maat, stand. */
function palm(k) {
  if (!k) return []; const thumb=k>4?1:0, rest=k-thumb, cols=rest<4?rest:rest>28?8:4, out=thumb?[bar(V(-.58,.40,.13),V(-1.25,1.26,.40),.155,.15)]:[]; let left=rest;
  for (let c=0; c<cols; c++) { const u=(c+.5)/cols, x0=-.43+.86*u, x1=-.74+1.74*u, top=2.27-.10*Math.abs(u-.36)-.62*Math.max(0,u-.42), from=V(x0,.02,.05), to=V(x1,top,.06), rows=Math.round(left/(cols-c)), wide=.46/cols+.055; left-=rows;
    for (let j=0; j<rows; j++) { const e=rows>1?.16*(rnd(c*7+j*3)-.5)/rows:0, p=from.clone().lerp(to,(j+Math.max(0,j?e:0))/rows), q=from.clone().lerp(to,(j+1+(j<rows-1?.16*(rnd(c*7+j*3+3)-.5)/rows:0))/rows); out.push(bar(p,q,wide*(cols<4?1.12:1)*(.80+.24*(j+.5)/rows),clamp(wide,.09,.17))); } }
  return out;
}
const bar=(p,q,wide,deep)=>[(p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2,wide,p.distanceTo(q)*.485,deep,Math.atan2(p.x-q.x,q.y-p.y)];
const TRUE=()=>[...WRIST.map(q=>[...q,0]),...RAYS.map(({ a,b,wide })=>bar(V(...a),V(...b),.165*wide,.165))];
// Tot en met drie is het één wijzende vinger; daarna een handpalm uit één stuk met steeds meer vingerkootjes.
const TURNS=[1,2,0,3,4], FULL=[2,3,3,3,3];
function share(n) {
  const f=[0,0,0,0,0]; if (!n) return { f,k:0,lone:false }; if (n<4) { f[2]=n; return { f,k:0,lone:true }; }
  const deal=(k,most)=>{ for (let i=0,stuck=0; k>0&&stuck<5; i=(i+1)%5) { const r=TURNS[i]; if (f[r]<most[r]) { f[r]++; k--; stuck=0; } else stuck++; } };
  if (n<15) { deal(n-1,FULL); return { f,k:1,lone:false }; }
  const k=n-14; deal(14,FULL); if (k>PALM) deal(k-PALM,[MESH,MESH,MESH,MESH,MESH]); return { f,k:Math.min(PALM,k),lone:false };
}

let made; const part=(k,f)=>()=>{ made??={}; return made[k]??=f(); }, PARTS=[...DOCTOR_PARTS,part('arm',forearm),part('stand',stand),part('mid',()=>phalanx(false)),part('tip',()=>phalanx(true)),part('midLow',()=>phalanx(false,.088)),part('tipLow',()=>phalanx(true,.088)),part('palm',metacarpal),part('stone',pebble),part('stoneLow',()=>pebble(.23)),part('glove',mitten)];
export function boneHand(root,kit,item) {
  PARTS.forEach(f=>f()); const scene=root.parent, { group,mesh,batch }=kit, [hemi,sun,rim]=scene.children.filter(o=>o.isLight), uT={ value:0 }, metal=matte({ metalness:.25 }), skin=matte({ roughness:.62 }), bone=bony(); [metal,skin,bone].forEach(shadows);
  // De lamp van linksvoor is het licht; van rechts achter komt het blauw van de sneeuw.
  hemi.color.set('#a9c8cf'); hemi.groundColor.set('#5a3a28'); hemi.intensity=.85; sun.intensity=0; rim.color.set('#8fb4ff'); rim.position.set(9,8,-9); rim.intensity=2.2;
  const key=new THREE.SpotLight('#ffdfae',900,0,.42,.75,1.7); key.position.set(-9.5,13,12); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.bias=-.0006; key.shadow.normalBias=.03; key.shadow.camera.near=6; key.shadow.camera.far=46; key.shadow.radius=5; key.target.position.set(0,3,0); const pool=new THREE.PointLight('#ffca80',34,16,1.5); pool.position.set(-6.3,4.9,-1.6); root.add(key,key.target,pool);
  doctorsRoom(root,kit,uT,metal); const cast=m=>{ m.castShadow=m.receiveShadow=true; return m; }; cast(mesh(root,made.stand,metal)); const hand=group(root,0,2.42,0); hand.scale.setScalar(BIG); cast(mesh(hand,made.arm,metal));
  const palms=batch(hand,made.palm,bone,16), stones=batch(hand,made.stone,skin,PALM), mids=batch(hand,made.mid,bone,5*MESH), tips=batch(hand,made.tip,bone,5); [palms,stones,mids,tips].forEach(b=>cast(b.mesh));
  const knit=wool(); shadows(knit); const glove=cast(mesh(root,made.glove,knit)), gloveTurn=new THREE.Quaternion(), flat=new THREE.Quaternion(), up=new THREE.Quaternion(), E=new THREE.Euler();
  const see=lens(scene,item,{ near:.4,far:260,room:.95 }), s={ l:0,bare:0,lone:0,slab:0 }, now=[0,0,0,0,0], pile=Array.from({ length:PALM },()=>[0,.3,.05,0,0,0,0]); let n=0, truth=false, wave=0, first=true, aim=()=>{}, box=[-1.6,1.6,4.2]; refit(scene,see,()=>aim());
  const p=V(), d=V(), side=V(), z=V(), turn=new THREE.Quaternion(), m=new THREE.Matrix4(), pose1=v=>{ side.crossVectors(v,FRONT).normalize(); z.crossVectors(side,v); m.makeBasis(side,v,z); turn.setFromRotationMatrix(m); };
  function build(t) {
    const body=[], ends=[], shafts=[], short=[], out=[-1.75,1.3,2.4], wild=smooth(2.45,8.6,s.l), stretch=1+3.2*wild*wild+1.1*smooth(2.2,4.5,s.l), coil=wild*7.2;
    RAYS.forEach((ray,i)=>{
      const k=now[i]; if (k<.04) return; p.set(...ray.b); if (!i) p.lerp(z.set(-.70,1.02,.22),s.slab); p.lerp(z.set(.02,-.02,.05),s.lone);
      const count=Math.ceil(k-.001), w=[]; let sum=0; for (let j=0; j<count; j++) { const v=Math.min(1,k-j)/(1+.6*j)**.43; w.push(v); sum+=v; }
      const long=mix(ray.long*(i||k>1.99?1:.8)*stretch,2.0+.62*Math.min(3,k),s.lone); let u0=0; const lean=mix(ray.lean,.0,s.lone)+ray.fan*wild*1.3; p.x+=Math.sin(lean)*.145*Math.min(1,k); p.y+=Math.cos(lean)*.145*Math.min(1,k);
      for (let j=0; j<count; j++) {
        const seg=long*w[j]/sum, u=u0+w[j]/sum*.5, q=wild, e=lean+ray.side*coil*u**1.7-ray.side*q*Math.sin(u*Math.PI)+(.02+.12*q)*Math.sin(t*.9-u*(2+4*q)+i*.8)*u, f=-.10+.52*u*1.5*(1-q*.75)+(.035+.08*q)*Math.sin(t*.7-u*3+i*1.3)*u+wave*.35*Math.max(0,Math.sin(t*5-i*.7))*u;
        d.set(Math.sin(e)*Math.cos(f),Math.cos(e)*Math.cos(f),Math.sin(f)+q*.14*(i%2?1:-1)*u).normalize(); pose1(d); const fat=Math.min(1.06*ray.wide*Math.max(seg**.55,.62+.45*q),seg*11)*mix(1,1.25,s.lone);
        (j===count-1?ends:body).push({ at:p.toArray(),turn:turn.clone(),fat,seg:seg*.985 }); p.addScaledVector(d,seg); u0+=w[j]/sum; out[0]=Math.min(out[0],p.x-.2); out[1]=Math.max(out[1],p.x+.2); out[2]=Math.max(out[2],p.y+.15);
      }
    });
    const pose=list=>(o,i)=>{ const q=list[i]; o.position.set(...q.at); o.quaternion.copy(q.turn); o.scale.set(q.fat,q.seg,q.fat); }, many=body.length>30; mids.mesh.geometry=many?made.midLow:made.mid; tips.mesh.geometry=many?made.tipLow:made.tip;
    mids.update(body.length,pose(body)); tips.update(ends.length,pose(ends)); pile.forEach(q=>{ if (q[3]>.004) (q[4]>q[3]*1.55&&shafts.length<16?shafts:short).push(q); }); palms.update(shafts.length,(o,i)=>{ const q=shafts[i]; o.position.set(q[0]+Math.sin(q[6])*q[4],q[1]-Math.cos(q[6])*q[4],q[2]); o.rotation.z=q[6]; o.scale.set(q[3]/.162,q[4]*2,q[5]/.162); }); stones.mesh.geometry=short.length>16?made.stoneLow:made.stone;
    stones.update(short.length,(o,i)=>{ const q=short[i]; o.position.set(q[0],q[1],q[2]); o.rotation.z=q[6]; o.scale.set(q[3]*2.02,q[4]*2.02,q[5]*2.02); }); return out;
  }
  return { width:7.4,height:7.7,dir:[.1,.2,1],look:[0,3.5,0],
    set(v,real) { n=v||0; truth=!!real; wave=real?1:0; },
    update(t,dt) {
      if (first) { first=false; const q=scene.children.find(o=>o.isSprite); if (q) q.visible=false; }
      const k=glide(dt,7), want=n?1:0, lg=Math.log10(Math.max(1,n)), g=share(Math.round(tamed(n,220,320))); uT.value=t; s.bare+=(want-s.bare)*glide(dt,3.4); if (Math.abs(want-s.bare)<.004) s.bare=want; const go=want&&s.bare<.5?0:k; s.l+=(lg-s.l)*go; if (Math.abs(lg-s.l)<.002) s.l=lg;
      const near=(key,to)=>{ s[key]+=(to-s[key])*go; if (Math.abs(to-s[key])<.004) s[key]=to; }; near('lone',g.lone?1:0); near('slab',g.k&&g.k<5&&!truth?1:0);
      now.forEach((v,i)=>{ now[i]+=(g.f[i]-v)*go; if (Math.abs(g.f[i]-now[i])<.01) now[i]=g.f[i]; });
      const to=truth?TRUE():palm(g.k); pile.forEach((v,i)=>v.forEach((x,j)=>{ const q=to[i]?to[i][j]:j<3||j>5?x:0; v[j]+=(q-x)*go; }));
      if (dt) wave*=Math.exp(-dt*.35); hand.rotation.y=.12+.05*Math.sin(t*.4); box=build(t); key.angle=mix(.44,.74,smooth(2.2,5,s.l)); key.intensity=900;
      aim=()=>{ see.used=0; const slim=smooth(1.05,.55,see.wide), off=s.bare; see.turn=mix(.10,.05,slim)+.02*Math.sin(t*.13); see.tilt=mix(.15,.20,slim);
        // De want glijdt naar boven van de hand af en komt ervoor op tafel te liggen.
        const lift=Math.sin(Math.min(1,off*1.7)*Math.PI/2), lay=smooth(.42,1,off); glove.position.set(mix(0,mix(3.9,1.6,slim),lay),mix(2.42+lift*4.6,.40,lay),mix(0,mix(2.9,3.3,slim),lay)); up.setFromEuler(E.set(0,.12+.05*Math.sin(t*.4),0)); flat.setFromEuler(E.set(-Math.PI/2+.02,0,mix(.95,.42,slim),'XYZ')); gloveTurn.slerpQuaternions(up,flat,lay); glove.quaternion.copy(gloveTurn); glove.scale.setScalar(mix(BIG,.90,lay));
        const wide=mix(3.0,2.15,slim), most=mix(99,4.0,slim), L=-Math.min(most,Math.max(wide,-box[0]*1.03*BIG)), R=Math.min(most,Math.max(wide,box[1]*1.03*BIG)), top=2.42+Math.max(4.35,box[2])*BIG; see.put(L,3,0); see.put(R,3,0); see.put(-1.4,0,1.2); see.put(1.4,0,1.2); see.put(0,top+.15,0); see.put(0,0,mix(2.4,3.6,Math.max(slim,off))); }; aim();
    } };
}
boneHand.pieces=PARTS;
