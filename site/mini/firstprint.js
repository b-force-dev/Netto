// De eerste druk wervelt als een windhoos uit een oude hutkoffer. Elk exemplaar is een los boek; een sneeuwuil kijkt toe.
import * as THREE from 'three';
import { rnd, V, clamp } from '../worlds.js';
import { Clay, join, orb, noise } from '../clay.js';
import { matte, blot, blotTexture } from '../studio.js';
import { tau } from './kit.js';
import { mood, ground, follow } from './growth.js';
import { smooth } from './diorama.js';
import { tamed } from './flow.js';
import { furred, brush } from './coat.js';

const EXACT=1000, MOST=6000, FINE=700;
const col=c=>new THREE.Color(c);
function tint(geo,fn) { const g=geo.index?geo.toNonIndexed():geo, P=g.attributes.position, N=g.attributes.normal, c=[]; for (let i=0; i<P.count; i++) { const t=fn(P.getX(i),P.getY(i),P.getZ(i),N.getX(i),N.getY(i),N.getZ(i)); c.push(t.r,t.g,t.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g; }

// Een gebonden boek in twee helften die om de rug scharnieren. wing zegt aan welke kant een punt zit.
function volume(fine) {
  const parts=[], wing=[], add=(g,c,w,o)=>{ parts.push([g,c,o]); for (let i=0; i<g.attributes.position.count; i++) wing.push(w); };
  for (const s of [-1,1]) {
    add(new THREE.BoxGeometry(.62,.9,.03).translate(s*.31,0,-.015),'#a3182b',s,{gloss:.35});
    if (!fine) { add(new THREE.PlaneGeometry(.56,.83).translate(s*.285,0,.03),'#f7ead0',s); continue; }
    // Bladzijden bollen op naar de rug.
    const page=new THREE.BoxGeometry(.57,.83,.08,8,1,1).translate(.29,0,.045), P=page.attributes.position; for (let i=0; i<P.count; i++) if (P.getZ(i)>.05) P.setZ(i,.03+.075*Math.sin(Math.min(1,P.getX(i)/.57*.86+.14)*Math.PI)**.6); if (s<0) { page.scale(-1,1,1); const I=page.index.array; for (let i=0; i<I.length; i+=3) [I[i],I[i+1]]=[I[i+1],I[i]]; } page.computeVertexNormals(); add(page,'#f7ead0',s);
    // Tekstregels en een gouden kader op de kaft.
    for (let k=0; k<9; k++) add(new THREE.PlaneGeometry(k===8?.22:.40,.018).translate(s*.31-(k===8?.09:0),.30-k*.072,.113),'#c9b594',s);
    for (const y of [-.38,.38]) add(new THREE.BoxGeometry(.52,.018,.008).translate(s*.32,y,-.033),'#f1c659',s,{gloss:.8});
    for (const x of [.06,.58]) add(new THREE.BoxGeometry(.018,.76,.008).translate(s*x,0,-.033),'#f1c659',s,{gloss:.8});
    add(new THREE.TorusGeometry(.13,.014,4,20).translate(s*.32,.04,-.034),'#f1c659',s,{gloss:.8}); add(new THREE.CircleGeometry(.055,4).rotateY(Math.PI).translate(s*.32,.04,-.036),'#f1c659',s,{gloss:.8});
  }
  if (fine) add(new THREE.CylinderGeometry(.045,.045,.9,8).translate(0,0,.0),'#86101f',0,{gloss:.35});
  const g=join(parts); g.setAttribute('wing',new THREE.Float32BufferAttribute(wing,1)); return g;
}
/* De windhoos: onderin smal, naar boven steeds wijder en licht slingerend. Boek `order` krijgt een eigen plek naar rato van het totaal. */
const WIND=`attribute float order,wing;uniform float amount,time,high,wide,size,few;
  float h1(float p){return fract(sin(p*12.9898)*43758.5453);}
  mat3 book;
  vec3 seat(){
    float u=clamp((order+.5)/max(amount,1.),0.,1.), h=pow(u,.66), arm=3.1416*mod(order,2.), loose=h1(order+2.)-.5;
    float a=arm+1.9-time*(.30-.12*h)+h*10.5+loose*(1.1-.35*h)*1.5; a=mix(a,order*2.2-1.2-time*.3,few); float r=wide*(.10+.34*h+.42*h*h)*(1.+.42*(h1(order+13.)-.5)); r=mix(r,wide*(.74+.25*h),few);
    vec3 at=vec3(sin(a)*r+.34*sin(h*4.2+time*.5)*h,h*high+(h1(order+5.)-.5)*(.16+.5*h*h)*(1.-few)*min(1.,high*.3),cos(a)*r*.8); at.x-=.42*few;
    at.y+=.05*sin(time*1.1+order); float yaw=a+3.1416+1.9*(h1(order+7.)-.5), pitch=1.5*(h1(order+9.)-.4)+.10*sin(time*.9+order*2.), roll=1.3*(h1(order+11.)-.5)+.12*sin(time*.7+order);
    float cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch),cr=cos(roll),sr=sin(roll);
    book=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy)*mat3(1.,0.,0.,0.,cp,sp,0.,-sp,cp)*mat3(cr,sr,0.,-sr,cr,0.,0.,0.,1.); return at;
  }`;
function flight(parent,geo,from,to,u) {
  const g=new THREE.InstancedBufferGeometry(); g.index=geo.index; for (const k of ['position','normal','color','aGloss','wing']) g.setAttribute(k,geo.attributes[k]);
  g.setAttribute('order',new THREE.InstancedBufferAttribute(Float32Array.from({length:to-from},(_,i)=>i+from),1));
  const m=matte({side:THREE.DoubleSide,roughness:.72}), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base(sh); Object.assign(sh.uniforms,u);
    sh.vertexShader=WIND+'\n'+sh.vertexShader.replace('#include <beginnormal_vertex>',`vec3 at=seat(); float bend=wing*(.34+.26*sin(time*2.4+order*1.9)), co=cos(bend), si=sin(bend);
      vec3 objectNormal=normal; objectNormal.xz=vec2(objectNormal.x*co-objectNormal.z*si,objectNormal.x*si+objectNormal.z*co); objectNormal=book*objectNormal;`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+'transformed.xz=vec2(transformed.x*co-transformed.z*si,transformed.x*si+transformed.z*co); float born=clamp(amount-order,0.,1.); transformed=at+book*transformed*size*(.88+.26*h1(order+3.))*born;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.13;'); };
  m.customProgramCacheKey=()=>'windhoos'; const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; parent.add(mesh);
  return n=>{ g.instanceCount=clamp(Math.ceil(n)-from,0,to-from); mesh.visible=g.instanceCount>0; };
}

// Leer met slijtplekken, hout en messing.
const LEATHER=col('#7a4426'), WORN=col('#a9693a'), DARK=col('#4c2817'), BRASS=col('#dfae4e'), OLDBRASS=col('#8f6526');
const hide=(x,y,z)=>{ const n=noise(x*2.1+3,y*2.1,z*2.1), m=noise(x*9,y*9,z*9); return LEATHER.clone().lerp(WORN,smooth(.45,.85,n*.7+m*.3)).lerp(DARK,.55*smooth(.5,.2,n*.6+m*.4)); };
const metal=(x,y,z)=>BRASS.clone().lerp(OLDBRASS,.8*noise(x*7,y*7,z*7));
const W=1.75, D=.98, T=1.12;
const slab=(w,h,d,x,y,z,fn=hide)=>tint(new THREE.BoxGeometry(w,h,d,Math.max(1,Math.ceil(w*9)),Math.max(1,Math.ceil(h*9)),Math.max(1,Math.ceil(d*9))).translate(x,y,z),fn);
function strapping(list,h,y,open) { // riemen en hoekbeslag
  for (const x of [-.98,.98]) { list.push([slab(.2,h,.03,x,y+h/2,D+.015,()=>DARK),null]); for (const k of [.25,.75]) list.push([orb(x,y+h*k,D+.03,.035,.035,.02,undefined,8),'#dfae4e',{gloss:.7}]); }
}
function chest() {
  const list=[], t=.07;
  list.push([slab(2*W,t,2*D,0,t/2,0)],[slab(2*W,T,t,0,T/2,D-t/2)],[slab(2*W,T,t,0,T/2,-D+t/2)]); for (const s of [-1,1]) list.push([slab(t,T,2*D,s*(W-t/2),T/2,0)]);
  strapping(list,T,0);
  for (const y of [.06,T-.05]) { list.push([slab(2*W+.06,.10,.05,0,y,D+.01,()=>DARK)]); for (const s of [-1,1]) list.push([slab(.05,.10,2*D+.06,s*(W+.01),y,0,()=>DARK)]); }
  for (const sx of [-1,1]) for (const y of [.12,T-.12]) for (const z of [D]) { list.push([slab(.30,.26,.05,sx*(W-.13),y,z+.03,metal),null,{gloss:.65}],[slab(.05,.26,.30,sx*(W+.03),y,z-.13,metal),null,{gloss:.65}]); for (const k of [-.07,.07]) list.push([orb(sx*(W-.14)+k,y,z+.06,.02,.02,.015,undefined,7),'#f7d27c',{gloss:.8}]); }
  // Slot en handvat.
  list.push([slab(.34,.34,.05,0,T-.20,D+.04,metal),null,{gloss:.65}],[orb(0,T-.18,D+.07,.035,.035,.01,undefined,10),'#2a160d'],[new THREE.BoxGeometry(.025,.09,.01).translate(0,T-.24,D+.072),'#2a160d']);
  for (const s of [-1,1]) list.push([new THREE.TorusGeometry(.17,.035,8,16,Math.PI).rotateZ(Math.PI).rotateY(Math.PI/2).translate(s*(W+.07),T*.62,0),'#4c2817']);
  return join(list);
}
// Het deksel is een halve ton; binnenin zit gestreept sterrenbehang.
const ARC=.62;
function lidOf() {
  const list=[], pos=[], N=22, M=30; // buitenkant
  const curve=(R,flip,fn,z0=D)=>{ const g=new THREE.PlaneGeometry(1,1,M,N), P=g.attributes.position; for (let i=0; i<P.count; i++) { const x=(P.getX(i))*2*W, k=(P.getY(i)+.5)*Math.PI; P.setXYZ(i,x*(flip?.965:1),Math.sin(k)*ARC*R,Math.cos(k)*z0*R); } if (flip) { const I=g.index.array; for (let i=0; i<I.length; i+=3) [I[i],I[i+1]]=[I[i+1],I[i]]; } g.computeVertexNormals(); return tint(g,fn); };
  const paper=col('#3c2f86'), star=col('#e9c765');
  list.push([curve(1,false,hide)],[curve(.93,true,(x,y,z)=>paper.clone().lerp(col('#2a1f63'),noise(x*3,y*3,z*3)))]);
  for (const s of [-1,1]) { const c=new THREE.CircleGeometry(1,28,0,Math.PI); c.scale(D,ARC,1); list.push([tint(c.clone().rotateY(s*Math.PI/2).translate(s*W,0,0),hide)],[tint(c.clone().scale(.94,.94,1).rotateY(-s*Math.PI/2).translate(s*(W-.06),0,0),()=>paper)]); }
  for (const x of [-.98,.98]) { const g=new THREE.TorusGeometry(1,.02,4,30,Math.PI); g.scale(D*1.01,ARC*1.02,5).rotateY(Math.PI/2).translate(x,0,0); list.push([g,'#4c2817']); }
  const rim=(R,y)=>{ for (const z of [-1,1]) list.push([slab(2*W+.05,.09,.07,0,0,z*(D-.02),()=>DARK)]); for (const s of [-1,1]) list.push([slab(.07,.09,2*D,s*(W-.01),0,0,()=>DARK)]); }; rim();
  for (const sx of [-1,1]) list.push([slab(.3,.12,.06,sx*(W-.14),.03,D+.02,metal),null,{gloss:.65}]);
  return join(list);
}

// Sneeuwuil: wit, met donkere streepjes op rug en borst, gele ogen en een warme halsring van veren.
function owl(part) {
  const f=new Clay('#fbfaf6',.10), head=part==='head', C=[0,0,0], bar=[.16,.13,.13];
  if (head) f.ball([0,.03,-.01],[.325,.30,.30]).ball([.118,-.01,.185],[.155,.175,.10],{both:true,k:.05}).ball([0,-.17,.04],[.27,.15,.23]).ball([.125,.105,.262],[.125,.045,.075],{both:true,k:.05,rot:[.2,.3,.30]}).ball([.122,.01,.300],[.056,.056,.05],{both:true,cut:true,k:.02});
  else {
    f.ball([0,.50,0],[.385,.50,.36]).ball([0,.86,0],[.29,.22,.27]).ball([0,.28,-.02],[.33,.28,.32]);
    f.ball([.35,.52,-.08],[.10,.46,.27],{both:true,k:.03,rot:[.20,0,.08]}).limb([.30,.25,-.24],[.16,-.06,-.46],.12,.04,{both:true,k:.05}).ball([.15,.09,.13],[.115,.13,.125],{both:true});
  }
  const g=f.build({cell:head?.020:.026,box:head?[-.42,-.40,-.40,.42,.40,.44]:[-.56,-.16,-.60,.56,1.12,.46],shade:.55});
  // Elke veer een donker streepje, om en om; het gezicht en de poten blijven wit.
  brush(g,(x,y,z,c)=>{
    const a=Math.atan2(x,z), wing=!head&&Math.abs(x)>.30, row=y*(head?15:wing?8.5:10), k=Math.floor(row), t=row-k, q=Math.abs(((a*(head?5:wing?4.2:5)+k*.5+.13*noise(k,a*3,1))%1+1)%1-.5)*2;
    let d=smooth(.38,.12,Math.abs(t-.45+.30*q*q))*smooth(.85,.45,q)*(.55+.8*noise(x*5+2,y*5,z*5)); d*=head?smooth(.10,-.02,z)*.8+.5*smooth(.17,.26,y):wing?1:.75*smooth(.98,.82,y)*smooth(.16,.28,y); for (let i=0; i<3; i++) c[i]=c[i]*(1-d)+bar[i]*d;
    if (!head) return y<.05?.45:1; const e=Math.hypot(Math.abs(x)-.122,y-.01); return z>.1?.18+.5*smooth(.08,.24,e):.9; });
  if (!head) return { skin:g, rest:join([-1,1].flatMap(s=>[.08,.15,.22].map(x=>[orb(s*(x+(x-.15)*.45),-.015,.30,.018,.03,.05,[.45,0,0],8),'#2a2320',{gloss:.6}]))) };
  const list=[];
  for (const s of [-1,1]) list.push([orb(s*.122,.01,.268,.062,.062,.058,undefined,18),'#241812',{gloss:.5}],[orb(s*.122,.01,.279,.054,.054,.056,undefined,20),'#ffbe1a',{gloss:.95}],[orb(s*.119,.01,.316,.031,.031,.022,undefined,16),'#0c0808',{gloss:1}],[orb(s*.119+.014,.028,.336,.009,.009,.006,undefined,8),'#ffffff']);
  const beak=new Clay('#2f2a28',.03); beak.ball([0,-.06,.29],[.032,.05,.05]).limb([0,-.07,.322],[0,-.125,.318],.026,.007); list.push([beak.build({cell:.010,box:[-.07,-.16,.20,.07,.03,.39],shade:.4}),null,{gloss:.6}]);
  return { skin:g, rest:join(list) };
}

let shapes;
export function firstPrint(root,kit) {
  shapes ??= { fine:volume(true),chest:chest(),lid:lidOf(),body:owl('body'),head:owl('head') };
  mood(root,{sky:1.15,key:2.5,rim:2.7,groundColor:'#a0672f',keyColor:'#ffeccb',rimColor:'#a9b6ff',from:[-5,8,8]});
  const { group,mesh }=kit, floor=group(root,0,-3.2,0), dark=col('#2c2183'), light=col('#4a39ad'), warm=col('#e08a4a'), tone=col('#000');
  ground(floor,{rx:8,rz:5.5,fade:.75,color:(x,z)=>tone.copy(dark).lerp(light,noise(x,2,z)).lerp(warm,.45*Math.exp(-(x*x+z*z*1.6)/6))});
  const trunk=group(floor); trunk.rotation.y=.2; mesh(trunk,shapes.chest,matte({roughness:.66})); blot(trunk,2.35,1.55,'#120838',.75,.012);
  const flap=group(trunk,0,T,-D); flap.rotation.x=-1.72; mesh(flap,shapes.lid,matte({roughness:.68}),0,.04,D);
  // Warm licht in de koffer.
  const fire=new THREE.Mesh(new THREE.PlaneGeometry(2*W-.16,2*D-.16).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffcf7a'})); fire.position.y=T-.30; trunk.add(fire);
  const lamp=new THREE.PointLight('#ffb95a',16,8,1.6); lamp.position.set(0,T+.5,0); trunk.add(lamp);
  const beam=new THREE.Sprite(new THREE.SpriteMaterial({map:blotTexture(),color:'#ffb046',transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false})); beam.position.set(0,T+.35,0); beam.scale.set(4.6,2.9,1); trunk.add(beam);
  const bird=group(trunk,1.16,T+.04,D-.12); bird.scale.setScalar(1.12); bird.rotation.y=-.3; const head=group(bird,0,1.10,.03), eye=matte({roughness:.8});
  for (const [g,q,long] of [[bird,shapes.body,.055],[head,shapes.head,.042]]) { furred(g,q.skin,{long,fine:46,layers:9,comb:[0,-1,.1],root:.74}); mesh(g,q.rest,eye); }
  const wind=group(floor,0,T-.1,0), u={amount:{value:0},time:{value:0},high:{value:1},wide:{value:1},size:{value:1},few:{value:1}}, near=flight(wind,shapes.fine,0,FINE,u); let rest=null;
  const sparks=kit.batch(floor,new THREE.OctahedronGeometry(1,0),kit.flat('#ffe08a'),46), copies=follow(5);
  return {
    height:7.6,width:6.9,dir:[.4,2.3,10],look:[0,.1,0],halo:'#b58aff',
    set:n=>copies.set(tamed(n,EXACT,MOST)),
    update(t,dt) {
      const n=copies.step(dt), g=Math.log10(Math.max(1,n)), k=clamp(g/3.2); if (n>FINE&&!rest) rest=flight(wind,volume(false),FINE,MOST,u);
      near(n); rest?.(n); const high=2.0+3.1*smooth(0,.95,k), wide=1.0+2.1*smooth(.1,1,k);
      u.amount.value=n; u.time.value=t; u.high.value=high; u.wide.value=wide; u.few.value=1-smooth(4,24,n); u.size.value=Math.min(.86,1.62*Math.sqrt(high*wide*1.15/(n+1.5)));
      head.rotation.set(-.16+.05*Math.sin(t*.7),-.35+.45*Math.sin(t*.31),.10*Math.sin(t*.43)); bird.scale.y=1.12*(1+.008*Math.sin(t*1.7));
      beam.material.opacity=.55+.07*Math.sin(t*1.3);
      sparks.update(46,(o,i)=>{ const q=(rnd(i)+t*(.05+.05*rnd(i+5)))%1, a=i*2.4+t*.35, r=.3+2*q*(.4+rnd(i+9)); o.position.set(Math.sin(a)*r,T+q*5,Math.cos(a)*r*.7); o.rotation.y=t+i; o.scale.setScalar(.045*Math.sin(Math.PI*q)*(.5+rnd(i+2))); });
    },
  };
}
