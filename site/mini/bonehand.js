/* Een skelethand op een standaard, op de schrijftafel van een dokter. Zonder gok draagt hij een gebreide want; daarna gaat die uit en
   krijgt de hand zoveel botjes als je denkt. Alles wat ivoor is telt mee; de onderarm is van hout en hoort bij de standaard.
   De hand zelf is van glas en blijft steeds dezelfde. Van pols tot vingertop loopt door elke vinger een ketting van botjes; meer botjes
   maken de ketting alleen fijner. Zo hangt er nooit iets los en lijkt geen enkel aantal echter dan een ander. Hoe de botjes in een echte
   hand liggen, is pas bij de uitslag te zien. */
import * as THREE from 'three';
import { Clay, join } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, clamp } from '../worlds.js';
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

const BIG=1.26, MESH=66, FRONT=V(0,0,1), mix=(a,b,k)=>a+(b-a)*k;
// De acht echte handwortelbeentjes in twee rijen: plek en halve maat.
const WRIST=[[-.30,.12,.04,.17,.14,.17],[-.03,.10,.02,.165,.15,.18],[.22,.13,.03,.145,.13,.15],[.34,.22,.17,.095,.1,.09],[-.47,.29,.13,.135,.12,.14],[-.27,.42,.05,.115,.135,.14],[-.05,.41,.03,.135,.19,.17],[.21,.38,.03,.155,.155,.16]];
const bar=(p,q,wide,deep)=>[(p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2,wide,p.distanceTo(q)*.485,deep,Math.atan2(p.x-q.x,q.y-p.y)];
const TRUE=[...WRIST.map(q=>[...q,0]),...RAYS.map(({ a,b,wide })=>bar(V(...a),V(...b),.165*wide,.165))], FULL=[2,3,3,3,3];

/* De lijn van pols naar vingertop. wild rekt en krult de vingers bij een onzinnig getal. Geeft STEPS+1 punten, op gelijke afstand in de vinger. */
const ROOT=[[-.36,.06,.06],[-.19,.05,.04],[-.01,.05,.03],[.16,.05,.03],[.31,.06,.04]], PALM=14, STEPS=60, D=V();
function line(i,out,{ wild=0,stretch=1,t=0 }={}) {
  const ray=RAYS[i], r=V(...ROOT[i]), a=V(...ray.a), b=V(...ray.b), c=a.clone().multiplyScalar(2).sub(r.clone().add(b).multiplyScalar(.5)), p=b.clone(), n=STEPS-PALM, seg=ray.long*stretch/n;
  for (let j=0; j<=PALM; j++) { const u=j/PALM; (out[j]??=V()).set(0,0,0).addScaledVector(r,(1-u)**2).addScaledVector(c,2*u*(1-u)).addScaledVector(b,u*u); }
  for (let j=1; j<=n; j++) { const u=(j-.5)/n, e=ray.lean+ray.fan*wild*1.3+ray.side*wild*7.2*u**1.7-ray.side*wild*Math.sin(u*Math.PI)+.14*wild*Math.sin(t*.9-u*6+i*.8)*u, f=-.10+.62*u*(1-wild*.75)+.11*wild*Math.sin(t*.7-u*3+i*1.3)*u;
    D.set(Math.sin(e)*Math.cos(f),Math.cos(e)*Math.cos(f),Math.sin(f)+wild*.14*(i%2?1:-1)*u).normalize(); (out[PALM+j]??=V()).copy(p.addScaledVector(D,seg)); }
  return out;
}
const REST=RAYS.map((_,i)=>line(i,[])), LONG=REST.map(l=>l.reduce((s,p,i)=>i?s+p.distanceTo(l[i-1]):0,0));
// Elk volgend botje gaat naar de vinger waar de stukken nu het langst zijn; de eerste vijf krijgen elk een eigen vinger.
const FIRST=[2,1,3,0,4];
function share(n) { const f=[0,0,0,0,0]; for (let k=0; k<n; k++) { let best=FIRST[k]; if (k>4) { best=0; for (let i=1; i<5; i++) if (LONG[i]/f[i]>LONG[best]/f[best]+1e-6) best=i; } f[best]++; } return f; }

// De hand van glas: een handpalm en vijf vingers om dezelfde lijnen.
function crystal() {
  const c=new Clay('#fff',.12); c.slab([.02,1.12,.06],[1.02,1.9,.46],.22).limb([-.20,1.95,.07],[.50,1.80,.07],.27,.25,{ k:.2 }).ball([-.02,.18,.04],[.46,.34,.27],{ k:.16 });
  REST.forEach((l,i)=>{ const w=i===4?.235:i?.265:.285, at=(i?[10,16,28,40,52,60]:[2,8,14,28,44,60]).map(j=>l[j].toArray()); c.tube(at,at.map((_,j)=>w*(1-.05*j)),{ k:i?.05:.16 }); });
  const g=c.build({ cell:.074,box:[-2.6,-.25,-.45,1.9,4.9,1.75],shade:0 }); return join([[g]]);
}
function clear(u) {
  const m=new THREE.MeshStandardMaterial({ color:'#d6f0f4',roughness:.16,transparent:true,depthWrite:false });
  m.onBeforeCompile=s=>{ s.uniforms.uShow=u; s.fragmentShader='uniform float uShow;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.7), shine=min(1.,dot(totalSpecular,vec3(.5)));
    outgoingLight=mix(vec3(.50,.78,.82),vec3(.88,1.,1.),rim)*(.55+.45*rim)+totalSpecular; diffuseColor.a=(.13+.62*rim+.8*shine)*uShow;
    #include <opaque_fragment>`); }; m.customProgramCacheKey=()=>'glashand'; return m;
}

let made; const part=(k,f)=>()=>{ made??={}; return made[k]??=f(); }, PARTS=[...DOCTOR_PARTS,part('arm',forearm),part('stand',stand),part('mid',()=>phalanx(false)),part('tip',()=>phalanx(true)),part('midLow',()=>phalanx(false,.088)),part('tipLow',()=>phalanx(true,.088)),part('palm',metacarpal),part('stone',pebble),part('glass',crystal),part('glove',mitten)];
export function boneHand(root,kit,item) {
  PARTS.forEach(f=>f()); const scene=root.parent, { group,mesh,batch }=kit, [hemi,sun,rim]=scene.children.filter(o=>o.isLight), uT={ value:0 }, metal=matte({ metalness:.25 }), skin=matte({ roughness:.62 }), bone=bony(); [metal,skin,bone].forEach(shadows);
  // De lamp van linksvoor is het licht; van rechts achter komt het blauw van de sneeuw.
  hemi.color.set('#a9c8cf'); hemi.groundColor.set('#5a3a28'); hemi.intensity=.85; sun.intensity=0; rim.color.set('#8fb4ff'); rim.position.set(9,8,-9); rim.intensity=2.2;
  const key=new THREE.SpotLight('#ffdfae',900,0,.42,.75,1.7); key.position.set(-9.5,13,12); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.bias=-.0006; key.shadow.normalBias=.03; key.shadow.camera.near=6; key.shadow.camera.far=46; key.shadow.radius=5; key.target.position.set(0,3,0); const pool=new THREE.PointLight('#ffca80',34,16,1.5); pool.position.set(-6.3,4.9,-1.6); root.add(key,key.target,pool);
  doctorsRoom(root,kit,uT,metal); const cast=m=>{ m.castShadow=m.receiveShadow=true; return m; }; cast(mesh(root,made.stand,metal)); const hand=group(root,0,2.42,0); hand.scale.setScalar(BIG); cast(mesh(hand,made.arm,metal));
  const palms=batch(hand,made.palm,bone,5), stones=batch(hand,made.stone,skin,8), mids=batch(hand,made.mid,bone,5*MESH), tips=batch(hand,made.tip,bone,5); [palms,stones,mids,tips].forEach(b=>cast(b.mesh));
  const show={ value:0 }, glass=mesh(hand,made.glass,clear(show)); glass.renderOrder=4;
  const knit=wool(); shadows(knit); const glove=cast(mesh(root,made.glove,knit)), gloveTurn=new THREE.Quaternion(), flat=new THREE.Quaternion(), up=new THREE.Quaternion(), E=new THREE.Euler();
  const see=lens(scene,item,{ near:.4,far:260,room:.95 }), s={ l:0,bare:0,real:0 }, now=[0,0,0,0,0], lines=[[],[],[],[],[]], run=new Float64Array(STEPS+1); let n=0, truth=false, wave=0, first=true, aim=()=>{}, box=[-1.6,1.6,4.2]; refit(scene,see,()=>aim());
  const p=V(), d=V(), side=V(), z=V(), turn=new THREE.Quaternion(), m=new THREE.Matrix4(), pose1=v=>{ side.crossVectors(v,FRONT).normalize(); z.crossVectors(side,v); m.makeBasis(side,v,z); turn.setFromRotationMatrix(m); };
  const q=V(), cut=(l,d,to)=>{ let j=1; while (j<STEPS&&run[j]<d) j++; return to.lerpVectors(l[j-1],l[j],clamp((d-run[j-1])/Math.max(1e-6,run[j]-run[j-1]))); };
  function build(t) {
    const body=[], ends=[], out=[-1.75,1.3,2.4], wild=smooth(2.45,8.6,s.l), stretch=1+3.2*wild*wild+1.1*smooth(2.5,4.5,s.l);
    RAYS.forEach((ray,i)=>{
      const k=now[i], l=line(i,lines[i],{ wild,stretch,t }); if (k<.04) return; for (let j=1; j<=STEPS; j++) run[j]=run[j-1]+l[j].distanceTo(l[j-1]);
      // Bij de uitslag begint de vinger pas bij de knokkel; daarvoor liggen dan de echte handbotjes.
      const from=run[PALM]*s.real+.05*s.real, whole=run[STEPS]-from, count=Math.max(1,Math.ceil(k-.05)), w=[]; let sum=0; for (let j=0; j<count; j++) { const v=Math.min(1,k-j)*(1-.30*(j+.5)/count); w.push(v); sum+=v; }
      let d0=from; cut(l,d0,p);
      for (let j=0; j<count; j++) {
        const seg=whole*w[j]/sum; d0+=seg; cut(l,d0,q); d.subVectors(q,p); const long=d.length(); if (long>1e-4) { pose1(d.divideScalar(long)); const u=(d0-seg*.5)/run[STEPS], fat=Math.min(1.14*ray.wide*(1.06-.30*u),long*3)*(1+.45*wild)*Math.min(1,k);
          (j===count-1?ends:body).push({ at:p.toArray(),turn:turn.clone(),fat,seg:long*.985 }); } p.copy(q); out[0]=Math.min(out[0],q.x-.2); out[1]=Math.max(out[1],q.x+.2); out[2]=Math.max(out[2],q.y+.15);
      }
    });
    const pose=list=>(o,i)=>{ const b=list[i]; o.position.set(...b.at); o.quaternion.copy(b.turn); o.scale.set(b.fat,b.seg,b.fat); }, many=body.length>40; mids.mesh.geometry=many?made.midLow:made.mid; tips.mesh.geometry=many?made.tipLow:made.tip;
    mids.update(body.length,pose(body)); tips.update(ends.length,pose(ends)); const r=s.real, seen=r>.01;
    stones.update(seen?8:0,(o,i)=>{ const b=TRUE[i]; o.position.set(b[0],b[1],b[2]); o.rotation.z=0; o.scale.set(b[3]*2.02*r,b[4]*2.02*r,b[5]*2.02*r); });
    palms.update(seen?5:0,(o,i)=>{ const b=TRUE[8+i]; o.position.set(b[0]+Math.sin(b[6])*b[4],b[1]-Math.cos(b[6])*b[4],b[2]); o.rotation.z=b[6]; o.scale.set(b[3]/.162*r,b[4]*2*Math.max(.01,r),b[5]/.162*r); }); return out;
  }
  return { width:7.4,height:7.7,dir:[.1,.2,1],look:[0,3.5,0],
    set(v,real) { n=v||0; truth=!!real; wave=real?1:0; },
    update(t,dt) {
      if (first) { first=false; const q=scene.children.find(o=>o.isSprite); if (q) q.visible=false; }
      const k=glide(dt,7), want=n?1:0, lg=Math.log10(Math.max(1,n)), g=truth?FULL:share(Math.round(tamed(n,220,320))); uT.value=t; s.bare+=(want-s.bare)*glide(dt,3.4); if (Math.abs(want-s.bare)<.004) s.bare=want; const go=want&&s.bare<.5?0:k; s.l+=(lg-s.l)*go; if (Math.abs(lg-s.l)<.002) s.l=lg;
      s.real+=((truth?1:0)-s.real)*go; if (Math.abs((truth?1:0)-s.real)<.004) s.real=truth?1:0;
      now.forEach((v,i)=>{ now[i]+=(g[i]-v)*go; if (Math.abs(g[i]-now[i])<.01) now[i]=g[i]; });
      show.value=smooth(.35,.9,s.bare)*(1-smooth(2.38,2.62,s.l)); glass.visible=show.value>.01;
      if (dt) wave*=Math.exp(-dt*.35); hand.rotation.y=.12+.05*Math.sin(t*.4); hand.rotation.z=wave*.06*Math.sin(t*4); box=build(t); key.angle=mix(.44,.74,smooth(2.2,5,s.l)); key.intensity=900;
      aim=()=>{ see.used=0; const slim=smooth(1.05,.55,see.wide), off=s.bare; see.turn=mix(.10,.05,slim)+.02*Math.sin(t*.13); see.tilt=mix(.15,.20,slim);
        // De want glijdt naar boven van de hand af en komt ervoor op tafel te liggen.
        const lift=Math.sin(Math.min(1,off*1.7)*Math.PI/2), lay=smooth(.42,1,off); glove.position.set(mix(0,mix(3.9,1.6,slim),lay),mix(2.42+lift*4.6,.40,lay),mix(0,mix(2.9,3.3,slim),lay)); up.setFromEuler(E.set(0,.12+.05*Math.sin(t*.4),0)); flat.setFromEuler(E.set(-Math.PI/2+.02,0,mix(.95,.42,slim),'XYZ')); gloveTurn.slerpQuaternions(up,flat,lay); glove.quaternion.copy(gloveTurn); glove.scale.setScalar(mix(BIG,.90,lay));
        const wide=mix(3.0,2.15,slim), most=mix(99,4.0,slim), L=-Math.min(most,Math.max(wide,-box[0]*1.03*BIG)), R=Math.min(most,Math.max(wide,box[1]*1.03*BIG)), top=2.42+Math.max(4.35,box[2])*BIG; see.put(L,3,0); see.put(R,3,0); see.put(-1.4,0,1.2); see.put(1.4,0,1.2); see.put(0,top+.15,0); see.put(0,0,mix(2.4,3.6,Math.max(slim,off))); }; aim();
    } };
}
boneHand.pieces=PARTS;
