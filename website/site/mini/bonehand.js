/* Op de schrijftafel van een dokter staat een hand op een standaard, met een gebreide want eroverheen. Ervoor ligt een houten verzamelbak
   met precies zoveel losse botjes als je denkt, in nette rijen. De bak groeit mee en de camera gaat achteruit. Aan losse botjes zie je niet
   hoeveel er in een hand horen, dus geen enkel aantal lijkt echter dan een ander. Pas bij de uitslag gaat de want uit en vliegt elk botje
   naar zijn plek in de hand. De onderarm is van hout en hoort bij de standaard. */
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
function metacarpal(cell=.03) {
  const c=new Clay(BONE,.06);
  c.limb([0,.06,0],[0,.5,-.045],.128,.1,{k:.02}).limb([0,.5,-.045],[0,.94,0],.1,.122,{k:.02}).ball([0,.05,0],[.158,.085,.145]).ball([0,.955,.0],[.16,.09,.165]).ball([0,.89,0],[.162,.055,.115]);
  c.paint([0,.84,0],[.2,.06,.2],PIT,{soft:.8,power:.4}).paint([0,.13,0],[.2,.05,.2],PIT,{soft:.8,power:.4});
  return join([[c.build({ cell,box:[-.26,-.1,-.26,.26,1.12,.26],shade:.6 })]]);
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

const BIG=1.26, FRONT=V(0,0,1), mix=(a,b,k)=>a+(b-a)*k;
// De acht echte handwortelbeentjes in twee rijen: plek en halve maat.
const WRIST=[[-.30,.12,.04,.17,.14,.17],[-.03,.10,.02,.165,.15,.18],[.22,.13,.03,.145,.13,.15],[.34,.22,.17,.095,.1,.09],[-.47,.29,.13,.135,.12,.14],[-.27,.42,.05,.115,.135,.14],[-.05,.41,.03,.135,.19,.17],[.21,.38,.03,.155,.155,.16]];
const bar=(p,q,wide,deep)=>[(p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2,wide,p.distanceTo(q)*.485,deep,Math.atan2(p.x-q.x,q.y-p.y)];
const TRUE=[...WRIST.map(q=>[...q,0]),...RAYS.map(({ a,b,wide })=>bar(V(...a),V(...b),.165*wide,.165))], FULL=[2,3,3,3,3];

// De lijn van pols naar vingertop: STEPS+1 punten, op gelijke afstand in de vinger.
const ROOT=[[-.36,.06,.06],[-.19,.05,.04],[-.01,.05,.03],[.16,.05,.03],[.31,.06,.04]], PALM=14, STEPS=60;
const REST=RAYS.map((ray,i)=>{
  const out=[], r=V(...ROOT[i]), a=V(...ray.a), b=V(...ray.b), c=a.clone().multiplyScalar(2).sub(r.clone().add(b).multiplyScalar(.5)), p=b.clone(), n=STEPS-PALM;
  for (let j=0; j<=PALM; j++) { const u=j/PALM; out.push(V().addScaledVector(r,(1-u)**2).addScaledVector(c,2*u*(1-u)).addScaledVector(b,u*u)); }
  for (let j=1; j<=n; j++) { const e=ray.lean, f=-.10+.62*(j-.5)/n; out.push(p.addScaledVector(V(Math.sin(e)*Math.cos(f),Math.cos(e)*Math.cos(f),Math.sin(f)).normalize(),ray.long/n).clone()); } return out; });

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

/* De 27 plekken in de hand: soort botje (0 pols, 1 middenhand, 2 kootje, 3 topje), plek, stand en maat. */
const PLACES=(()=>{
  const out=[], E=new THREE.Euler(), m=new THREE.Matrix4(), p=V(), q=V(), d=V(), x=V(), z=V(), ends=[]; WRIST.forEach(b=>out.push({ kind:0,at:V(b[0],b[1],b[2]),turn:new THREE.Quaternion(),size:V(b[3],b[4],b[5]).multiplyScalar(2.02) }));
  TRUE.slice(8).forEach(b=>out.push({ kind:1,at:V(b[0]+Math.sin(b[6])*b[4],b[1]-Math.cos(b[6])*b[4],b[2]),turn:new THREE.Quaternion().setFromEuler(E.set(0,0,b[6])),size:V(b[3]/.162,b[4]*2,b[5]/.162) }));
  REST.forEach((l,i)=>{
    const run=[0]; for (let j=1; j<=STEPS; j++) run.push(run[j-1]+l[j].distanceTo(l[j-1])); const cut=(s,to)=>{ let j=1; while (j<STEPS&&run[j]<s) j++; return to.lerpVectors(l[j-1],l[j],clamp((s-run[j-1])/Math.max(1e-6,run[j]-run[j-1]))); };
    const count=FULL[i], from=run[PALM]+.05, whole=run[STEPS]-from, w=Array.from({ length:count },(_,j)=>1-.30*(j+.5)/count), sum=w.reduce((a,v)=>a+v,0); let s=from; cut(s,p);
    w.forEach((v,j)=>{ const seg=whole*v/sum; s+=seg; cut(s,q); d.subVectors(q,p); const long=d.length(); d.divideScalar(long); x.crossVectors(d,FRONT).normalize(); z.crossVectors(x,d); const fat=Math.min(1.14*RAYS[i].wide*(1.06-.30*(s-seg*.5)/run[STEPS]),long*3);
      (j===count-1?ends:out).push({ kind:j===count-1?3:2,at:p.clone(),turn:new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(x,d,z)),size:V(fat,long*.985,fat) }); p.copy(q); }); }); return [...out,...ends]; })();
const ORDER=Array.from({ length:27 },(_,i)=>(i*11+13)%27); // door elkaar, zodat ook een klein aantal afwisselt

/* De bak: hoeveel rijen, hoe groot een vakje en hoe groot de bak. Hij groeit tot de tafel vol ligt; daarna worden de botjes kleiner. */
const EXACT=1400, MOST=2400, NARROW=.47, BACK=2.35, DEEP_MAX=14.2, LOD=[12,60,260,MOST];
function tray(n) {
  const cols=Math.max(1,Math.ceil(Math.sqrt(n*1.9))), rows=Math.ceil(n/cols), c=Math.min(1.62*n**-.13,DEEP_MAX/rows,15.2/(cols*NARROW)); return { cols,rows,c,w:Math.max(cols*NARROW*c+.34,2.0),d:Math.max(rows*c+.22,1.9) };
}
const crumb=(rings,sides=6)=>join([[new THREE.LatheGeometry(rings.map(([r,y])=>new THREE.Vector2(r,y)),sides),BONE]]); // heel klein in beeld: een paar vlakjes is genoeg

let made; const part=(k,f)=>()=>{ made??={}; return made[k]??=f(); }, PARTS=[...DOCTOR_PARTS,part('arm',forearm),part('stand',stand),
  ...[['mid',c=>phalanx(false,c)],['tip',c=>phalanx(true,c)],['palm',c=>metacarpal(c)]].flatMap(([k,f])=>[.026,.05,.088].map((c,i)=>part(k+i,()=>f(c)))),...[.075,.13,.2].map((c,i)=>part('stone'+i,()=>pebble(c))),
  part('mid3',()=>crumb([[0,0],[.17,.05],[.10,.25],[.09,.72],[.15,.94],[0,1]])),part('tip3',()=>crumb([[0,0],[.18,.06],[.09,.45],[.09,.9],[0,1]])),part('palm3',()=>crumb([[0,0],[.15,.05],[.10,.25],[.11,.75],[.16,.92],[0,1]])),part('stone3',()=>join([[new THREE.IcosahedronGeometry(.56,0),BONE]])),part('glass',crystal),part('glove',mitten)];
const KINDS=['stone','palm','mid','tip'];
export function boneHand(root,kit,item) {
  PARTS.forEach(f=>f()); const scene=root.parent, { group,mesh,batch }=kit, [hemi,sun,rim]=scene.children.filter(o=>o.isLight), uT={ value:0 }, metal=matte({ metalness:.25 }), skin=matte({ roughness:.62 }), bone=bony(); [metal,skin,bone].forEach(shadows);
  // De lamp van linksvoor is het licht; van rechts achter komt het blauw van de sneeuw.
  hemi.color.set('#a9c8cf'); hemi.groundColor.set('#5a3a28'); hemi.intensity=.85; sun.intensity=0; rim.color.set('#8fb4ff'); rim.position.set(9,8,-9); rim.intensity=2.2;
  const key=new THREE.SpotLight('#ffdfae',900,0,.42,.75,1.7); key.position.set(-9.5,13,12); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.bias=-.0006; key.shadow.normalBias=.03; key.shadow.camera.near=6; key.shadow.camera.far=46; key.shadow.radius=5; key.target.position.set(0,3,0); const pool=new THREE.PointLight('#ffca80',34,16,1.5); pool.position.set(-6.3,4.9,-1.6); root.add(key,key.target,pool);
  doctorsRoom(root,kit,uT,metal); const cast=m=>{ m.castShadow=m.receiveShadow=true; return m; }; cast(mesh(root,made.stand,metal)); const hand=group(root,0,2.42,0); hand.scale.setScalar(BIG); cast(mesh(hand,made.arm,metal));
  const sets=KINDS.map((k,i)=>batch(root,made[k+0],i?bone:skin,Math.ceil(MOST*[8,5,9,5][i]/27)+8)); sets.forEach(b=>cast(b.mesh));
  // De bak: een vilten bodem met een notenhouten rand en dunne latjes tussen de rijen.
  const box=new THREE.BoxGeometry(1,1,1), crate=group(root), felt=mesh(crate,box,new THREE.MeshStandardMaterial({ color:'#23305a',roughness:1 })), frame=batch(crate,join([[box,'#8a5230',{ gloss:.45 }]]),metal,4), slats=batch(crate,join([[box,'#a86f43',{ gloss:.3 }]]),metal,60); felt.receiveShadow=true; cast(frame.mesh); slats.mesh.receiveShadow=true;
  const show={ value:0 }, glass=mesh(hand,made.glass,clear(show)); glass.renderOrder=4;
  const knit=wool(); shadows(knit); const glove=cast(mesh(root,made.glove,knit)), gloveTurn=new THREE.Quaternion(), flat=new THREE.Quaternion(), up=new THREE.Quaternion(), E=new THREE.Euler();
  const see=lens(scene,item,{ near:.4,far:260,room:.95 }), s={ on:0,bare:0,real:0,w:2,d:1.9 }; let n=0, truth=false, wave=0, first=true, aim=()=>{}, count=0, plan=tray(1), busy=true; refit(scene,see,()=>aim());
  // Per botje: waar het nu ligt (x, z, maat van het vakje) en waar het heen gaat.
  const now=new Float32Array(MOST*3), goal=new Float32Array(MOST*3), FLOOR=.10, P=V(), Q=new THREE.Quaternion(), S=V(), A=V(), B=new THREE.Quaternion(), D=V(), X=V(), UP=V(0,1,0), M=new THREE.Matrix4(), lists=[[],[],[],[]];
  function arrange(v) {
    const was=count; count=v?Math.max(1,Math.round(tamed(v,EXACT,MOST))):0; if (!count) return; plan=tray(count); const { cols,rows,c,d }=plan;
    for (let i=0; i<count; i++) { const k=i%cols, r=Math.floor(i/cols); goal[i*3]=(k-(cols-1)/2)*NARROW*c; goal[i*3+1]=BACK+d/2+(r-(rows-1)/2)*c; goal[i*3+2]=c; if (i>=was) { now[i*3]=goal[i*3]; now[i*3+1]=goal[i*3+1]; now[i*3+2]=0; } }
    const fine=LOD.findIndex(q=>count<=q); KINDS.forEach((k,i)=>{ sets[i].mesh.geometry=made[k+fine]; sets[i].mesh.castShadow=count<900; lists[i].length=0; }); for (let i=0; i<count; i++) lists[PLACES[ORDER[i%27]].kind].push(i);
  }
  const LONG=[.40,.86,.74,.60], FAT=[1,.95,1.02,1.08];
  function pose(o,i,kind) {
    const c=now[i*3+2], long=c*LONG[kind]*(.84+.22*rnd(i*3+1)), fat=long*FAT[kind]*(.92+.16*rnd(i*5+2)), a=(rnd(i*7+3)-.5)*.34+(rnd(i*11+4)>.5?Math.PI:0); D.set(Math.sin(a),0,-Math.cos(a)); X.crossVectors(D,UP); Q.setFromRotationMatrix(M.makeBasis(X,D,UP));
    if (kind) { S.set(fat,long,fat); P.set(now[i*3]-D.x*long/2,FLOOR+.135*fat,now[i*3+1]-D.z*long/2); } else { S.set(long*1.05,long*(.85+.3*rnd(i)),long*.82); P.set(now[i*3],FLOOR+.40*long,now[i*3+1]); }
    const k=i<27?clamp(s.real*1.7-.7*(i/26)):0; if (k>0) { const e=smooth(0,1,k), t=PLACES[ORDER[i]]; A.copy(t.at).applyMatrix4(hand.matrixWorld); B.copy(hand.quaternion).multiply(t.turn); P.lerp(A,e); P.y+=1.6*Math.sin(Math.PI*e); Q.slerp(B,e); S.lerp(A.copy(t.size).multiplyScalar(BIG),e); }
    o.position.copy(P); o.quaternion.copy(Q); o.scale.copy(S).max(A.setScalar(1e-4));
  }
  return { width:7.4,height:7.7,dir:[.1,.2,1],look:[0,3.5,0],
    set(v,real) { if (v!==n||!!real!==truth) busy=true; n=v||0; truth=!!real; wave=real?1:0; arrange(n); },
    update(t,dt) {
      if (first) { first=false; const q=scene.children.find(o=>o.isSprite); if (q) q.visible=false; }
      const go=(key,to,speed,near=.003)=>{ s[key]+=(to-s[key])*glide(dt,speed); if (Math.abs(to-s[key])<near) s[key]=to; }; uT.value=t; go('on',n?1:0,5); go('bare',truth?1:0,3.4); go('real',truth?1:0,2.6); go('w',plan.w,8); go('d',plan.d,8);
      if (dt) wave*=Math.exp(-dt*.35); hand.rotation.y=.12+.05*Math.sin(t*.4); hand.rotation.z=wave*.06*Math.sin(t*4); hand.updateMatrixWorld(true);
      // De botjes schuiven naar hun plek; nieuwe groeien op.
      const k=glide(dt,9); if (busy) { let far=0; for (let i=0; i<count*3; i++) { const e=goal[i]-now[i]; far=Math.max(far,Math.abs(e)); now[i]+=e*k; } if (far<.002) { now.set(goal); busy=false; } sets.forEach((b,q)=>b.update(lists[q].length*(s.on>.02?1:0),(o,i)=>pose(o,lists[q][i],q))); } else if (s.real>0) sets.forEach((b,q)=>b.update(lists[q].length,(o,i)=>pose(o,lists[q][i],q)));
      crate.visible=s.on>.02; const w=s.w, d=s.d, z=BACK+d/2, e=.17+.012*d, tall=.34+.016*d, f=Math.max(.01,s.on); felt.scale.set(w*f,.08,d*f); felt.position.set(0,.055,z);
      frame.update(4,(o,i)=>{ const side=i<2, q=i%2?1:-1; o.position.set(side?q*(w+e)/2*f:0,tall/2,side?z:z+q*(d+e)/2*f); o.scale.set(side?e:(w+2*e)*f,tall,side?d*f:e); }); slats.update(Math.max(0,plan.rows-1),(o,i)=>{ o.position.set(0,.10,BACK+d/2+(i+1-plan.rows/2)*plan.c); o.scale.set(w*f,.05*plan.c+.02,.05*plan.c); });
      show.value=smooth(.55,.95,s.real); glass.visible=show.value>.01; key.angle=mix(.42,.66,s.on*smooth(2,12,d)); key.target.position.set(0,mix(3,1.6,s.on),mix(0,BACK+d*.35,s.on)); key.position.z=12+.25*(d-1.9)*s.on; key.intensity=900+22*(d-1.9)*s.on;
      aim=()=>{ see.used=0; const slim=smooth(1.05,.55,see.wide), on=s.on*(1-.72*s.real), L=s.on; see.turn=mix(.10,.05,slim)+.02*Math.sin(t*.13); see.tilt=mix(mix(.15,.20,slim),mix(.50,.72,smooth(2,13,d)),on);
        // Bij de uitslag glijdt de want naar boven van de hand af en komt in de lege bak te liggen.
        const off=s.bare, lift=Math.sin(Math.min(1,off*1.7)*Math.PI/2), lay=smooth(.42,1,off); glove.position.set(mix(0,.1,lay),mix(2.42+lift*4.6,.50,lay),mix(0,z+1.75,lay)); up.setFromEuler(E.set(0,.12+.05*Math.sin(t*.4),0)); flat.setFromEuler(E.set(-Math.PI/2+.02,0,.30,'XYZ')); gloveTurn.slerpQuaternions(up,flat,lay); glove.quaternion.copy(gloveTurn); glove.scale.setScalar(mix(BIG,.90,lay));
        const wide=mix(mix(3.0,2.3,slim),mix(2.3,2.05,slim),L), W=(w/2+e)*1.02; see.put(-wide,3,0); see.put(wide,3,0); see.put(-1.4,0,1.2); see.put(1.4,0,1.2); see.put(0,2.42+4.35*BIG+.15,0); see.put(0,0,mix(2.4,BACK+d+e+.35,L)); if (L>.01) for (const q of [-1,1]) { see.put(q*mix(1.4,W,L),0,mix(1.2,BACK,L)); see.put(q*mix(1.4,W,L),0,mix(1.2,BACK+d+e,L)); } }; aim();
    } };
}
boneHand.pieces=PARTS;
