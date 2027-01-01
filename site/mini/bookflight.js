/* De eerste druk vliegt bij zonsopgang uit een oude hutkoffer op een leeg perron. Elk exemplaar is één los boek dat met zijn kaften klappert.
   Eén boek is een verdwaalde vlinder, een paar honderd een wervelwind, en daarna een zwerm die als spreeuwen boven het hele dal draait. */
import * as THREE from 'three';
import { clamp } from '../worlds.js';
import { join, orb, noise } from '../clay.js';
import { blotTexture, matte } from '../studio.js';
import { smooth } from './diorama.js';
import { glide, tamed } from './flow.js';
import { retreat } from './haze.js';
import { refit } from './narrow.js';
import { grit, lens, shadows } from './optics.js';
import { MIST, STEPS, station } from './dawnstation.js';

const EXACT=2000, MOST=3800, FINE=50, MID=520, mix=(a,b,k)=>a+(b-a)*k, col=c=>new THREE.Color(c);
function tint(geo,fn) { const g=geo.index?geo.toNonIndexed():geo, P=g.attributes.position, c=[]; for (let i=0; i<P.count; i++) { const t=fn(P.getX(i),P.getY(i),P.getZ(i)); c.push(t.r,t.g,t.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g; }

/* Een gebonden boek in twee helften die om de rug scharnieren. wing zegt aan welke kant een punt zit. level: 0 dichtbij, 1 in de zwerm, 2 ver weg. */
const RED='#a3182b', PAPER='#f7ead0', GILT='#f1c659';
function volume(level) {
  const parts=[], wing=[], add=(g,c,w,o)=>{ parts.push([g,c,o]); for (let i=0; i<g.attributes.position.count; i++) wing.push(w); };
  for (const s of [-1,1]) {
    if (level===2) { add(new THREE.PlaneGeometry(.62,.9).rotateY(Math.PI).translate(s*.31,0,-.015),RED,s,{ gloss:.35 }); add(new THREE.PlaneGeometry(.57,.83).translate(s*.285,0,.05),PAPER,s); continue; }
    add(new THREE.BoxGeometry(.62,.9,.03).translate(s*.31,0,-.015),RED,s,{ gloss:.35 });
    // Bladzijden bollen op naar de rug.
    const page=new THREE.BoxGeometry(.57,.83,.08,level?4:8,1,1).translate(.29,0,.045), P=page.attributes.position; for (let i=0; i<P.count; i++) if (P.getZ(i)>.05) P.setZ(i,.03+.075*Math.sin(Math.min(1,P.getX(i)/.57*.86+.14)*Math.PI)**.6); if (s<0) { page.scale(-1,1,1); const I=page.index.array; for (let i=0; i<I.length; i+=3) [I[i],I[i+1]]=[I[i+1],I[i]]; } page.computeVertexNormals(); add(page,PAPER,s);
    if (level) { add(new THREE.RingGeometry(.09,.13,8).rotateY(Math.PI).translate(s*.32,.04,-.034),GILT,s,{ gloss:.8 }); continue; }
    // Tekstregels en een gouden kader op de kaft.
    for (let k=0; k<9; k++) add(new THREE.PlaneGeometry(k===8?.22:.40,.018).translate(s*.31-(k===8?.09:0),.30-k*.072,.113),'#c9b594',s);
    for (const y of [-.38,.38]) add(new THREE.BoxGeometry(.52,.018,.008).translate(s*.32,y,-.033),GILT,s,{ gloss:.8 });
    for (const x of [.06,.58]) add(new THREE.BoxGeometry(.018,.76,.008).translate(s*x,0,-.033),GILT,s,{ gloss:.8 });
    add(new THREE.TorusGeometry(.13,.014,4,20).translate(s*.32,.04,-.034),GILT,s,{ gloss:.8 }); add(new THREE.CircleGeometry(.055,4).rotateY(Math.PI).translate(s*.32,.04,-.036),GILT,s,{ gloss:.8 });
  }
  if (!level) add(new THREE.CylinderGeometry(.045,.045,.9,8),'#86101f',0,{ gloss:.35 });
  const g=join(parts); g.setAttribute('wing',new THREE.Float32BufferAttribute(wing,1)); return g;
}
/* De wervelwind: onderin smal, naar boven wijder en licht slingerend. Boek `order` krijgt een eigen plek naar rato van het totaal.
   loose: 0 = een strakke wervel, 1 = een zwerm die golft en hier en daar dichter is. */
const WIND=`attribute float order,wing;uniform float amount,time,high,wide,size,few,flock;
  float h1(float p){return fract(sin(p*12.9898)*43758.5453);}
  mat3 book;
  vec3 seat(){
    float u=clamp((order+.5)/max(amount,1.),0.,1.), h=pow(u,mix(.66,.52,flock)), arm=3.1416*mod(order,2.), loose=h1(order+2.)-.5;
    float a=arm+1.9-time*(.30-.12*h)*(1.-.6*flock)+h*10.5+loose*(1.1-.35*h)*1.5; a=mix(a,order*2.2-1.2-time*.3,few); float r=wide*mix(.10+.34*h+.42*h*h,.015+.10*h+.80*h*h,flock)*(1.+mix(.42,.95,flock)*(h1(order+13.)-.5)); r=mix(r,wide*(.74+.25*h),few);
    r*=1.+.34*flock*sin(a*2.+h*7.-time*.4)*h;
    vec3 at=vec3(sin(a)*r+(.34+.10*wide*flock)*sin(h*4.2+time*.5)*h,h*high+(h1(order+5.)-.5)*(.16+.5*h*h)*(1.-few)*min(1.,high*.3)*(1.+high*.16*flock),cos(a)*r*.8); at.x-=.42*few; at.y+=.12*high*flock*h*sin(a*1.+h*5.+time*.3);
    at.y+=.05*sin(time*1.1+order); float yaw=a+3.1416+1.9*(h1(order+7.)-.5), pitch=1.5*(h1(order+9.)-.4)+.10*sin(time*.9+order*2.), roll=1.3*(h1(order+11.)-.5)+.12*sin(time*.7+order);
    float cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch),cr=cos(roll),sr=sin(roll);
    book=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy)*mat3(1.,0.,0.,0.,cp,sp,0.,-sp,cp)*mat3(cr,sr,0.,-sr,cr,0.,0.,0.,1.); return at;
  }`;
function flight(parent,geo,from,to,u) {
  const g=new THREE.InstancedBufferGeometry(); g.index=geo.index; for (const k of ['position','normal','color','aGloss','wing']) g.setAttribute(k,geo.attributes[k]);
  g.setAttribute('order',new THREE.InstancedBufferAttribute(Float32Array.from({ length:to-from },(_,i)=>i+from),1));
  const m=matte({ side:THREE.DoubleSide,roughness:.72 }), base=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{ base(sh,r); Object.assign(sh.uniforms,u);
    sh.vertexShader='varying float vPage;\n'+WIND+'\n'+sh.vertexShader.replace('#include <beginnormal_vertex>',`vec3 at=seat(); float bend=wing*(.34+.26*sin(time*2.4+order*1.9)+few*.42*sin(time*7.+order*2.)), co=cos(bend), si=sin(bend);
      vec3 objectNormal=normal; objectNormal.xz=vec2(objectNormal.x*co-objectNormal.z*si,objectNormal.x*si+objectNormal.z*co); objectNormal=book*objectNormal;`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+'vPage=step(.02,position.z); transformed.xz=vec2(transformed.x*co-transformed.z*si,transformed.x*si+transformed.z*co); float born=clamp(amount-order,0.,1.); transformed=at+book*transformed*size*(.88+.26*h1(order+3.))*born;');
    // Papier laat het tegenlicht door.
    sh.fragmentShader='varying float vPage;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.16,.13,.17),vec3(.40,.30,.27),vPage);'); };
  m.customProgramCacheKey=()=>'boekenzwerm'; const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; parent.add(mesh); g.instanceCount=0;
  return n=>{ g.instanceCount=clamp(Math.ceil(n)-from,0,to-from); mesh.visible=g.instanceCount>0; };
}

/* ---------- de hutkoffer ---------- : leer met slijtplekken, hout en messing */
const LEATHER=col('#7a4426'), WORN=col('#a9693a'), DARK=col('#4c2817'), BRASS=col('#dfae4e'), OLDBRASS=col('#8f6526');
const hide=(x,y,z)=>{ const n=noise(x*2.1+3,y*2.1,z*2.1), m=noise(x*9,y*9,z*9); return LEATHER.clone().lerp(WORN,smooth(.45,.85,n*.7+m*.3)).lerp(DARK,.55*smooth(.5,.2,n*.6+m*.4)); };
const metal=(x,y,z)=>BRASS.clone().lerp(OLDBRASS,.8*noise(x*7,y*7,z*7));
const W=1.75, D=.98, T=1.12, ARC=.62;
const slab=(w,h,d,x,y,z,fn=hide)=>tint(new THREE.BoxGeometry(w,h,d,Math.max(1,Math.ceil(w*7)),Math.max(1,Math.ceil(h*7)),Math.max(1,Math.ceil(d*7))).translate(x,y,z),fn), dark=()=>DARK;
function chest() {
  const list=[], t=.07;
  list.push([slab(2*W,t,2*D,0,t/2,0)],[slab(2*W,T,t,0,T/2,D-t/2)],[slab(2*W,T,t,0,T/2,-D+t/2)]); for (const s of [-1,1]) list.push([slab(t,T,2*D,s*(W-t/2),T/2,0)]);
  for (const x of [-.98,.98]) { list.push([slab(.2,T,.03,x,T/2,D+.015,dark)]); for (const k of [.25,.75]) list.push([orb(x,T*k,D+.03,.035,.035,.02,undefined,8),'#dfae4e',{ gloss:.7 }]); }
  for (const y of [.06,T-.05]) { list.push([slab(2*W+.06,.10,.05,0,y,D+.01,dark)]); for (const s of [-1,1]) list.push([slab(.05,.10,2*D+.06,s*(W+.01),y,0,dark)]); }
  for (const sx of [-1,1]) for (const y of [.12,T-.12]) { list.push([slab(.30,.26,.05,sx*(W-.13),y,D+.03,metal),null,{ gloss:.65 }],[slab(.05,.26,.30,sx*(W+.03),y,D-.13,metal),null,{ gloss:.65 }]); for (const k of [-.07,.07]) list.push([orb(sx*(W-.14)+k,y,D+.06,.02,.02,.015,undefined,7),'#f7d27c',{ gloss:.8 }]); }
  // Slot en handvat.
  list.push([slab(.34,.34,.05,0,T-.20,D+.04,metal),null,{ gloss:.65 }],[orb(0,T-.18,D+.07,.035,.035,.01,undefined,10),'#2a160d'],[new THREE.BoxGeometry(.025,.09,.01).translate(0,T-.24,D+.072),'#2a160d']);
  for (const s of [-1,1]) list.push([new THREE.TorusGeometry(.17,.035,8,16,Math.PI).rotateZ(Math.PI).rotateY(Math.PI/2).translate(s*(W+.07),T*.62,0),'#4c2817']);
  return join(list);
}
// Het deksel is een halve ton, van binnen beplakt met nachtblauw papier.
function lidOf() {
  const list=[], N=18, M=22, curve=(R,flip,fn)=>{ const g=new THREE.PlaneGeometry(1,1,M,N), P=g.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i)*2*W, k=(P.getY(i)+.5)*Math.PI; P.setXYZ(i,x*(flip?.965:1),Math.sin(k)*ARC*R,Math.cos(k)*D*R); } if (flip) { const I=g.index.array; for (let i=0; i<I.length; i+=3) [I[i],I[i+1]]=[I[i+1],I[i]]; } g.computeVertexNormals(); return tint(g,fn); };
  const paper=col('#3c2f86'), stripe=col('#5a49a8'); list.push([curve(1,false,hide)],[curve(.93,true,(x,y,z)=>paper.clone().lerp(stripe,.6*smooth(.2,.8,noise(x*3,y*3,z*3))))]);
  for (const s of [-1,1]) { const c=new THREE.CircleGeometry(1,24,0,Math.PI); c.scale(D,ARC,1); list.push([tint(c.clone().rotateY(s*Math.PI/2).translate(s*W,0,0),hide)],[tint(c.clone().scale(.94,.94,1).rotateY(-s*Math.PI/2).translate(s*(W-.06),0,0),()=>paper)]); }
  for (const x of [-.98,.98]) list.push([new THREE.TorusGeometry(1,.02,4,26,Math.PI).scale(D*1.01,ARC*1.02,5).rotateY(Math.PI/2).translate(x,0,0),'#4c2817']);
  for (const z of [-1,1]) list.push([slab(2*W+.05,.09,.07,0,0,z*(D-.02),dark)]); for (const s of [-1,1]) list.push([slab(.07,.09,2*D,s*(W-.01),0,0,dark)],[slab(.3,.12,.06,s*(W-.14),.03,D+.02,metal),null,{ gloss:.65 }]);
  return join(list);
}

// Leer met nerf en doffe plekken; messing blijft glad.
function hideOf() {
  const m=matte({ roughness:.70 }), base=m.onBeforeCompile; m.onBeforeCompile=(sh,r)=>{ base(sh,r); sh.uniforms.uGrit={ value:grit() }; sh.vertexShader='varying vec3 vP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    sh.fragmentShader='varying vec3 vP; uniform sampler2D uGrit;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec2 q=vP.xy*vec2(1.,1.)+vP.zz*vec2(.7,.9); vec4 a=texture2D(uGrit,q*.55), b=texture2D(uGrit,q*1.7); float hide=1.-step(.3,vGloss); diffuseColor.rgb*=mix(1.,(.72+.5*b.a)*(.80+.42*a.r)*(1.-.30*smoothstep(.10,.0,b.b)),hide);'); }; m.customProgramCacheKey=()=>'kofferleer'; return m;
}
let shapes; const part=(k,f)=>()=>{ shapes??={}; return shapes[k]??=f(); }, PARTS=[part('fine',()=>volume(0)),part('mid',()=>volume(1)),part('far',()=>volume(2)),part('chest',chest),part('lid',lidOf)];
export function bookFlight(root,kit,item) {
  PARTS.forEach(f=>f()); const scene=root.parent, { group,mesh }=kit, uT={ value:0 }, place=station(root,kit,uT), [hemi,sun,rim]=scene.children.filter(o=>o.isLight);
  hemi.color.set('#c3ccff'); hemi.groundColor.set('#8d7f9c'); hemi.intensity=1.25; sun.color.set('#ffc59a'); sun.intensity=2.7; sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.radius=5; sun.shadow.bias=-.0008; sun.shadow.normalBias=.05; scene.add(sun.target); sun.position.set(6,9.5,-22); Object.assign(sun.shadow.camera,{ left:-16,right:16,top:16,bottom:-14,near:1,far:70 }); rim.color.set('#dfe2ff'); rim.intensity=1.15; rim.position.set(-6,7,14);
  scene.fog=new THREE.FogExp2(MIST,.0125);
  const skin=hideOf(); shadows(skin); const put=(p,g,...at)=>{ const m=mesh(p,g,skin,...at); m.castShadow=m.receiveShadow=true; return m; };
  const trunk=group(root); trunk.rotation.y=.24; put(trunk,shapes.chest); const flap=group(trunk,0,T,-D); put(flap,shapes.lid,0,.04,D);
  // Warm licht in de koffer.
  const fire=new THREE.Mesh(new THREE.PlaneGeometry(2*W-.16,2*D-.16).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ color:'#ffcf7a',fog:false })); fire.position.y=T-.30; trunk.add(fire);
  const lamp=new THREE.PointLight('#ffae55',10,9,1.6); lamp.position.set(0,T+.35,.1); trunk.add(lamp);
  const beam=new THREE.Sprite(new THREE.SpriteMaterial({ map:blotTexture(),color:'#ff9f3c',transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false,fog:false })); beam.position.set(0,T+.35,0); beam.renderOrder=4; trunk.add(beam);
  const wind=group(root,0,T-.1,0), u={ amount:{ value:0 },time:uT,high:{ value:1 },wide:{ value:1 },size:{ value:1 },few:{ value:1 },flock:{ value:0 } }, swarm=[flight(wind,shapes.fine,0,FINE,u),flight(wind,shapes.mid,FINE,MID,u),flight(wind,shapes.far,MID,MOST,u)];
  const see=lens(scene,item,{ near:.3,far:1600,room:.96 }); let n=0, aim=()=>{}, first=true; refit(scene,see,()=>aim()); const s={ now:0,l:0,open:0 };
  retreat(scene,17); // na de lens: die zet zijn eigen stap voor het tekenen, en anders blijft de mist bij grote gokken veel te dik
  return { width:8,height:7,dir:[0,.2,1],look:[0,2,0],
    set(v) { n=v||0; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const want=tamed(n,EXACT,MOST), k=glide(dt,4.5); s.now+=(want-s.now)*k; if (Math.abs(want-s.now)<.02) s.now=want; s.l+=(Math.log10(Math.max(1,n))-s.l)*k; s.open+=((n?1:0)-s.open)*glide(dt,5); if (Math.abs((n?1:0)-s.open)<.003) s.open=n?1:0;
      const c=s.now, l=s.l, g=clamp((l-3.65)/5.35), far=smooth(0,1,g), grow=Math.exp(.52*(Math.min(l,4)-2)), high=mix(Math.max(2.1,4.2*grow),54,far*(.35+.65*g)), wide=mix(Math.max(1,1.75*grow),46,far*(.35+.65*g)); uT.value=t; place.update(t);
      swarm.forEach(f=>f(c)); u.amount.value=c; u.high.value=high; u.wide.value=wide; u.few.value=1-smooth(4,24,c); u.flock.value=smooth(0,.28,g); u.size.value=Math.min(.92,1.62*Math.sqrt(mix(high,6.4,far)*mix(wide,3,far)*1.15/(Math.min(c,1600)+1.5)))*mix(1,6.5,far);
      flap.rotation.x=-mix(.30+.015*Math.sin(t*1.4),1.78,s.open); beam.material.opacity=(.26+.30*s.open)+.05*Math.sin(t*1.3); beam.scale.set(4.4,mix(1.5,3.0,s.open),1); lamp.intensity=mix(5,13,s.open);
      aim=()=>{ see.used=0; const slim=smooth(1.05,.55,see.wide), q=mix(smooth(.0,2.1,l)*s.open,1,far), w=mix(mix(3.6,2.35,slim),wide*mix(.95,.60,slim*.9),Math.max(far,q*.55)), top=T+mix(mix(3.0,3.6,s.open),high*1.10,q); see.turn=mix(.10,.0,far)+.02*Math.sin(t*.11); see.tilt=mix(.13,.055,Math.max(q*.5,far)); see.far=1600; scene.fog.thick=mix(.0118,.0006,far); const thin=smooth(.62,.36,see.wide);
        for (const e of [-1,1]) { see.put(e*mix(3.6,2.25,slim),-.55-far*3,1.6); see.put(e*w,top,0); } see.put(0,Math.max(top,9*thin),0); see.put(0,-2.2*thin,1.6); };
      aim();
    } };
}
bookFlight.pieces=[...PARTS,...STEPS];
