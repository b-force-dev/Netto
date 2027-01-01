// Het Vrijheidsbeeld wordt ingescheept: een havenkade op een mistige ochtend. Elke kist van de gok staat er echt, zolang je ze nog kunt tellen.
// Eén kist is zo groot dat het hele beeld erin moet; hoe meer kisten, hoe kleiner ze worden. Daarna een berg, en ten slotte een stad van kisten.
import * as THREE from 'three';
import { V, calm, clamp, rnd } from '../worlds.js';
import { join, place } from '../clay.js';
import { bake } from '../craft.js';
import { matte } from '../studio.js';
import { mist } from '../daybreak.js';
import { follow, smooth } from './diorama.js';
import { glide } from './flow.js';
import { speckles, lean } from './speckle.js';
import { EDGE, WATER, SUN, GLSL, NOISE, REACH, TOP, sky, mirror, quay, water, town, steamer, flag, crane, misty } from './harbour.js';
import { copper, torch, crown, tablet, straw, TORCH } from './ladyparts.js';

const EXACT=5000, FINE=420, BACK=EDGE+2.4, SMALL=.1;
// Ribbe van een kist in meters.
const edgeOf=n=>2.7+10.7*Math.max(1,Math.min(n,EXACT))**-.6;

/* ---------- de kist, ribbe 1 ----------
   grain: plaats langs de plank, plaats dwars erop, en 0 voor de wand of een eigen nummer voor een lat. */
function crateGeo() {
  const pos=[], nor=[], grain=[], idx=[];
  const put=(g,axis,seed)=>{ const P=g.attributes.position, N=g.attributes.normal, base=pos.length/3; for (let i=0; i<P.count; i++) { const p=[P.getX(i),P.getY(i),P.getZ(i)], n=[N.getX(i),N.getY(i),N.getZ(i)], f=n.findIndex(q=>Math.abs(q)>.5), rest=[0,1,2].filter(q=>q!==f), long=axis<0?(f===1?0:rest.find(q=>q!==1)):(f===axis?rest[0]:axis), wide=rest.find(q=>q!==long); pos.push(...p); nor.push(...n); grain.push(p[long],p[wide]+(axis<0&&wide===1?0:.5),seed); } for (const i of g.index.array) idx.push(base+i); };
  const box=(x,y,z,w,h,d,axis,seed)=>put(new THREE.BoxGeometry(w,h,d).translate(x,y,z),axis,seed);
  put(new THREE.BoxGeometry(.90,.93,.90).translate(0,.50,0),-1,0);
  let k=1; const T=.024, F=.45+T/2;
  for (const s of [1]) { // alleen de kanten die je ziet
    for (const q of [-1,1]) { box(q*.418,.5,s*F,.085,.93,T,1,k++); box(s*F,.5,q*.430,T,.93,.088,1,k++); }
    for (const y of [.083,.917]) { box(0,y,s*(F-.001),.752,.085,T,0,k++); box(s*(F-.001),y,0,T,.085,.772,2,k++); }
    // Schuine lat op de zijkanten, met de hoeken tegen de lijst.
    const g=new THREE.BoxGeometry(T*.9,1.0,.078), a=Math.atan2(.70,.75)*s, P0=pos.length/3; put(g,1,k++); const m=new THREE.Matrix4().makeRotationX(a).setPosition(s*(F-.002),.5,0), v=V(); for (let i=P0; i<pos.length/3; i++) { v.set(pos[i*3],pos[i*3+1],pos[i*3+2]).applyMatrix4(m); pos.splice(i*3,3,v.x,v.y,v.z); v.set(nor[i*3],nor[i*3+1],nor[i*3+2]).transformDirection(m); nor.splice(i*3,3,v.x,v.y,v.z); }
  }
  for (const s of [-1,1]) { box(0,.9825,s*.33,.94,.035,.10,0,k++); box(s*.33,.0175,0,.10,.035,.90,2,k++); }
  const g=new THREE.BufferGeometry(); for (const [name,list] of [['position',pos],['normal',nor],['grain',grain]]) g.setAttribute(name,new THREE.Float32BufferAttribute(list,3)); g.setIndex(idx); return g;
}
// Twee touwen om de kist, tussen de latten door.
const ropes=(steps,sides)=>join([-.2,.2].map(x=>[new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x,.985,.40],[x,.955,.483],[x,.5,.488],[x,.045,.483],[x,.012,.40],[x,.012,-.40],[x,.045,-.483],[x,.5,-.488],[x,.955,-.483],[x,.985,-.40]].map(p=>V(...p)),true),steps,.0125,sides,true),'#d9bd85']));

// Sjabloonletters zoals op echte vracht.
function stencil() {
  const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=c.height=1024; x.fillStyle='#000'; x.fillRect(0,0,1024,1024); x.fillStyle='#fff'; x.textAlign='center'; x.textBaseline='middle';
  const word=(t,px,X,Y)=>{ x.font=`900 ${px}px "Archivo","Arial Black",Arial,sans-serif`; x.fillText(t,X,Y,440); };
  word('NEW',140,256,170); word('YORK',140,256,320);
  word('FRAGILE',112,768,390); x.lineWidth=20; x.strokeStyle='#fff'; x.beginPath(); x.moveTo(700,90); x.quadraticCurveTo(705,220,768,222); x.quadraticCurveTo(831,220,836,90); x.closePath(); x.fill(); x.fillRect(758,215,20,85); x.fillRect(712,296,112,18);
  for (const X of [150,362]) { x.fillRect(X-24,700,48,170); x.beginPath(); x.moveTo(X-84,712); x.lineTo(X,600); x.lineTo(X+84,712); x.fill(); } x.fillRect(70,896,372,22);
  word('THIS',118,768,690); word('SIDE',118,768,800); word('UP',118,768,910);
  // Smalle bruggetjes, zoals bij een uitgesneden sjabloon.
  x.fillStyle='#000'; for (const X of [256,768]) x.fillRect(X-5,120,10,330); x.fillRect(560,604,3,3);
  const t=new THREE.CanvasTexture(c); t.anisotropy=4; return t;
}
/* Hout van dichtbij en van ver. low: één doos stelt een hele stapel voor; de latten en kieren worden er dan op getekend. */
function timber(low,uniforms) {
  const m=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.8 });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,uniforms,{ speckles:speckles() });
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\n${low?'':'attribute vec3 grain;'} varying vec3 vGrain; varying float vSeed; varying vec3 vFace, vQ; uniform float side;`).replace('#include <begin_vertex>',`#include <begin_vertex>
      vFace=normal; vSeed=fract(dot(instanceMatrix[3].xyz,vec3(.137,.733,.391)));
      ${low?'vec3 many=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz))/side; vQ=(position+vec3(.5,0.,.5))*max(vec3(1.),floor(many+.5)); vGrain=vec3(0.);':'vQ=position; vGrain=grain;'}`);
    s.fragmentShader=lean(s.fragmentShader).replace('#include <common>',`#include <common>\nvarying vec3 vGrain; varying float vSeed; varying vec3 vFace, vQ; uniform float side; uniform sampler2D letters; ${GLSL} ${NOISE}
      vec3 plank(vec2 p,float id){ float g=speck(vec2(p.x*side*.9+id*31.,p.y*side*9.))*.55+speck(vec2(p.x*side*2.6+id*17.,p.y*side*26.))*.45; vec3 c=mix(hex(158.,106.,62.),hex(222.,172.,112.),h2(vec2(id*7.3,id*3.1+.7))); c=mix(c,hex(170.,150.,130.),.35*h2(vec2(id,9.))); return c*(.72+.5*g); }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        { vec3 n=abs(vFace); bool top=n.y>.5; float many=floor(3.4+side*.95); vec3 cell=${low?'floor(vQ-vFace*.01)':'vec3(0.)'}; float seed=${low?'h2(cell.xz*.37+cell.y*1.7+vSeed*9.)':'vSeed'};
          vec2 g; float bat, no; float turned=n.x>.5?1.:0.;
          ${low?`vec3 f=fract(vQ-vFace*.01); g=top?vec2(f.x-.5,f.z):vec2((n.x>.5?f.z:f.x)-.5,f.y);
          float frame=max(step(.372,abs(g.x)),max(step(g.y,.125),step(.875,g.y))), slant=turned*step(abs((g.y-.5)-g.x*.95),.055); if (top) { frame=max(step(abs(g.y-.17),.05),step(abs(g.y-.83),.05)); slant=0.; } bat=max(frame,slant); no=bat>.5?(abs(g.x)>.372&&!top?1.+step(0.,g.x):3.+step(.5,g.y)):0.;`
          :'g=vGrain.xy; no=vGrain.z; bat=step(.5,no);'}
          float px=length(fwidth(${low?'vQ':'g'})), row=floor(g.y*many), f1=abs(fract(g.y*many)-.5), id=bat>.5?no*.37+seed*5.:row*.61+seed*7.+turned*3.+(top?5.:0.);
          vec3 c=plank(bat>.5&&${low?'abs(g.x)>.372&&!top':'false'}?g.yx:g,id);
          if (bat<.5) { float e=many*px*1.2+.02; c*=1.-.72*smoothstep(.5-.05-e,.5,f1)*clamp(1.6-many*px*1.6,.25,1.);
            float wall=top?1.:min(smoothstep(.372,.31,abs(g.x)),min(smoothstep(.125,.20,g.y),smoothstep(.875,.78,g.y))); c*=mix(.50,1.,wall);
            // Sjabloon op de voorkant van sommige kisten.
            float pick=h2(vec2(seed*13.,2.)); if (n.z>.5&&pick<.62) { vec2 t=vec2(g.x*sign(vFace.z)/.74+.5,(g.y-.135)/.73); float q=floor(pick/.62*3.999); t=clamp(t,.01,.99)*.5+.5*vec2(mod(q,2.),1.-floor(q/2.)); float ink=texture2D(letters,t).r*(.66+.34*speck(g*side*9.)); c=mix(c,hex(38.,30.,44.),ink*.86); }
          } else { c*=1.12; ${low?'':'vec2 nail=vec2(fract(g.x*many*.5+.25)-.5,0.); c*=1.-.55*smoothstep(.09,.05,abs(nail.x)*2.)*step(abs(fract(g.y*41.)-.5),.0);'} }
          ${low?`vec2 b=top?abs(f.xz-.5):abs(vec2((n.x>.5?f.z:f.x)-.5,f.y-.5)); c*=1.-.62*smoothstep(.5-.03-px*.8,.5,max(b.x,b.y))*clamp(1.5-px*2.,.35,1.);`:''}
          c*=.80+.36*h2(vec2(seed*3.7,seed*11.)); if (!top) c*=${low?'mix(.80,1.,smoothstep(0.,2.5,vQ.y))':'1.'};
          diffuseColor.rgb=c; }`); };
  m.customProgramCacheKey=()=>'kisthout'+low; return misty(m,'kist'+low);
}

/* ---------- waar elke kist staat ----------
   Rij 0 staat achter, langs het water; de stapel groeit naar opzij, naar voren en omhoog. Een kist staat altijd op een andere of op de grond. */
const slots=[];
{
  for (let i=-24; i<=24; i++) for (let j=0; j<26; j++) for (let k=0; k<34; k++) {
    const p=2.6, c=((Math.abs(i)/1.42)**p+(j/.98)**p+(k/.80)**p)**(1/p); if (c>24) continue;
    slots.push({ i,j,k,c:c*.55+.45*(Math.abs(i)/2+j/1.45+k/1.3)+.6*rnd(i*31+j*7+3)*Math.min(1,.3+c*.25)+(i<0?.02:0) });
  }
  slots.sort((a,b)=>a.c-b.c); slots.length=EXACT;
  const level={}; for (const q of slots) { const c=q.i*100+q.j; q.k=level[c]??=0; level[c]++; }
}
// De voorste kisten eerst tekenen: wat daarachter schuilgaat, kost de videokaart dan niets.
const toward=(i,j)=>i*.61+j*.79, front=slots.slice(0,FINE).map((_,q)=>q).sort((a,b)=>toward(slots[b].i,slots[b].j)-toward(slots[a].i,slots[a].j)||slots[b].k-slots[a].k);
// De stad: blokken langs de kade tot aan de horizon, van dichtbij naar ver.
const blocks=[];
{
  const add=(x,z,w,near)=>{ const far=Math.hypot(x+20,z), i=blocks.length; blocks.push({ x,z,w,far,tall:(.35+.65*rnd(i*3.3)**1.6)*(rnd(i*1.7+4)>.93?1.9:1),turn:(rnd(i+8)-.5)*.03,seed:rnd(i*5.1) }); };
  for (let i=0; i<34; i++) for (let j=0; j<26; j++) { const x=62-i*21, z=BACK+9+j*21; if (x>-66&&z<48) continue; add(x+3*rnd(i*7+j),z+3*rnd(i+j*5),14); }
  for (let i=0; i<44; i++) for (let j=0; j<16; j++) { const x=-668-i*46, z=BACK+16+j*46; add(x+8*rnd(i*3+j),z+8*rnd(i+j*9),30); }
  blocks.sort((a,b)=>a.far-b.far);
}

let shapes;
export function crates(root,kit) {
  shapes ??= { crate:crateGeo(),ropes:ropes(50,7),string:ropes(26,3),torch:torch(),crown:crown(),tablet:tablet(),straw:straw(),heap:straw(1900,true),ship:steamer(),flag:flag(),crane:crane(),low:new THREE.BoxGeometry(.955,1,.955).translate(0,.5,0) };
  const { group,mesh }=kit, scene=root.parent;
  const all=group(root); all.scale.setScalar(SMALL); all.updateMatrixWorld(true);
  // Het eigen licht vervangt het standaardlicht. Alleen de zon geeft echte schaduw.
  for (const o of scene.children) if (o.isLight) { o.intensity=0; o.visible=false; }
  scene.fog=new THREE.Fog('#d6c3c0',6,60);
  const hemi=new THREE.HemisphereLight('#c6d6f6','#8d7a78',1.75), sun=new THREE.DirectionalLight('#ffd6a0',5.4), rim=new THREE.DirectionalLight('#9fc0ff',1.1); rim.position.set(6,3,-3);
  sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0006; sun.shadow.normalBias=.03; sun.shadow.radius=3; sun.shadow.autoUpdate=false; scene.add(hemi,sun,sun.target,rim);

  let renderer; const glass=mirror(all);
  { // Het eerste materiaal dat wordt voorbereid, zet de schaduw aan.
    const m=new THREE.MeshBasicMaterial(); m.onBeforeCompile=(s,r)=>{ if (renderer) return; renderer=r; r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; };
    const first=new THREE.Mesh(new THREE.PlaneGeometry(1e-6,1e-6),m); first.frustumCulled=false; root.children.unshift(first); first.parent=root; }

  const air=sky(all), skin=misty(matte({ roughness:.68,side:THREE.DoubleSide }),'los'), wood={ side:{ value:1 },letters:{ value:stencil() } };
  const ground=quay(all,glass), sea=water(all,glass), far=town(all), still=m=>{ m.frustumCulled=false; return m; };
  const wall=still(mesh(all,ground.wall,skin)), rim_=still(mesh(all,ground.wall,skin)); wall.receiveShadow=rim_.receiveShadow=true; rim_.rotation.y=Math.PI;
  const ship=group(all,-19,WATER,EDGE-8.6), hull=mesh(ship,shapes.ship,skin); hull.castShadow=hull.receiveShadow=true;
  const wave={ value:0 }, cloth=misty(new THREE.MeshStandardMaterial({ vertexColors:true,side:THREE.DoubleSide,roughness:.9 }),'vlag'), before=cloth.onBeforeCompile;
  cloth.onBeforeCompile=(s,r)=>{ before(s,r); s.uniforms.wave=wave; s.vertexShader='uniform float wave;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat out_=-position.x/4.2; transformed.z+=.38*out_*sin(position.x*1.9+wave*2.6)+.1*out_*sin(position.y*2.+wave*1.7); transformed.y-=.7*out_*out_;'); };
  mesh(ship,shapes.flag,cloth,-34.0,8.2,0);
  const lift=group(all), hoist=group(lift,REACH,TOP-.3,0); mesh(lift,shapes.crane,skin); 
  const metal=misty(copper(.62),'koper');
  mesh(hoist,bake((g,{ rod,ball,ring })=>{ for (const z of [-.12,.12]) rod(g,'#d6bd8c',[0,0,z],[0,-4.3,z],.05); ball(g,'#33353f',0,-4.6,0,.26,.42,.26); ring(g,'#33353f',0,-5.2,0,.26,.075); for (const x of [-1.25,1.25]) rod(g,'#d6bd8c',[0,-5.35,0],[x,-7.05,0],.045); }),skin);
  mesh(hoist,shapes.tablet,metal,0,-7.0,0).rotation.z=.05;
  lift.traverse(m=>{ m.castShadow=m.receiveShadow=true; });

  // De koperen delen. Zonder getal staan ze los op de kade, daarna steken ze uit een kist.
  const hand=group(all), diadem=group(all), arm=mesh(hand,shapes.torch,metal), band=mesh(diadem,shapes.crown,metal), hay=misty(new THREE.MeshStandardMaterial({ vertexColors:true,side:THREE.DoubleSide,roughness:.9,emissive:'#6b4a12',emissiveIntensity:.35 }),'stro');
  const beds=[0,1].map(()=>mesh(all,shapes.straw,hay)), loose=group(all); for (const m of [arm,band]) m.castShadow=m.receiveShadow=true; for (const m of beds) m.receiveShadow=true;
  mesh(loose,shapes.heap,hay,0,.35,0).scale.set(9.5,5,8); mesh(loose,shapes.heap,hay,7.0,.35,3.4).scale.set(8.2,5,7.4);
  mesh(loose,bake((g,{ box })=>{ for (const [x,z,w,d] of [[0,0,8.6,7],[7.0,3.4,7.4,6.2]]) { for (const s of [-1,1]) box(g,'#74502f',x+s*w*.36,.10,z,.42,.20,d+.5,.03); for (let i=0; i<11; i++) box(g,['#b98550','#cf9b62','#a8743f'][i%3],x,.26,z-d/2+(i+.5)*d/11,w,.12,d/11-.05,.01); } }),skin); loose.traverse(m=>{ m.receiveShadow=true; m.castShadow=m.material===skin; });

  const grid=(geo,material,most)=>{ const m=new THREE.InstancedMesh(geo,material,most); m.count=0; m.frustumCulled=false; m.castShadow=m.receiveShadow=true; all.add(m); return m; };
  const fine=grid(shapes.crate,timber(false,wood),FINE), cords=grid(shapes.ropes,skin,FINE), stacks=grid(shapes.low,timber(true,wood),1200), city=grid(shapes.low,stacks.material,blocks.length*2); cords.castShadow=false; city.castShadow=city.receiveShadow=false;
  const fumes=mist(ship,Array.from({ length:26 },(_,i)=>({ from:[-3.0,11.6+.5*rnd(i),0],go:[17+7*rnd(i+3),12+6*rnd(i+5),-6-5*rnd(i+1)],size:[.8,6.5],pace:.028,soft:.5 })),{ color:'#fff0dc',shade:'#8f8fae',rise:.4 });
  const low=mist(all,Array.from({ length:26 },(_,i)=>({ from:[40-190*rnd(i*1.3),WATER+1.2+2.2*rnd(i+4),EDGE-22-60*rnd(i+9)],go:[6,0,0],size:[9,20],pace:.012+.008*rnd(i),soft:.42 })),{ color:'#ffe6cc',shade:'#c3b4cb',rise:.03 });
  glass.hide=[ground.floor,sea.mesh,wall,rim_,cords,low.mesh,...beds,loose];

  const walk=follow(6), o=new THREE.Object3D(); let want=0, rest=1, seen='', drawn=0, redraw=true, lit='', heights=new Map(), box=[-6,12,0,11,-6,7], shown=box.slice(), cam_={ turn:.66,up:.12 }, tick=0, some=false, even=false, dim=true;
  const key=(i,j)=>i*100+j;
  // Zet de stapel neer en kiest de kisten waar de fakkel en de kroon uitsteken.
  function lay(n,settled) {
    const count=Math.min(EXACT,Math.max(1,Math.round(n))), s=edgeOf(n), near=count<=FINE; wood.side.value=s; heights=new Map();
    for (let q=0; q<count; q++) { const { i,j }=slots[q]; heights.set(key(i,j),(heights.get(key(i,j))||0)+1); }
    const at=(i,j)=>heights.get(key(i,j))||0, X=i=>i*s, Z=j=>BACK+(j+.5)*s, wob=(i,j,k)=>(rnd(i*13+j*17+k*5)-.5)*.05; let x0=1e9,x1=-1e9,z1=0,top=0; const cols=[];
    for (const [q,h] of heights) { const i=Math.round(q/100), j=q-i*100; cols.push([i,j,h]); x0=Math.min(x0,X(i)-s/2); x1=Math.max(x1,X(i)+s/2); z1=Math.max(z1,Z(j)+s/2); top=Math.max(top,h); }
    // De fakkel op de hoogste zuil in het midden; de kroon lager en meer naar voren, waar niets hem raakt.
    const free=([i,j,h])=>[-1,0,1].every(a=>[-1,0,1].every(b=>at(i+a,j+b)<=h)), open=cols.filter(free), score=(c,f)=>open.filter(f).sort((a,b)=>c(b)-c(a))[0]||null;
    const A=score(([i,j,h])=>h*3-Math.abs(i)*1.1-j*.9,()=>true)||cols[0], wide=count<4?1:2;
    const B=score(([i,j,h])=>h*1.2+j*1.5-Math.abs(i-1.5)*.55,([i,j])=>Math.max(Math.abs(i-A[0]),Math.abs(j-A[1]))>=wide)||score(([i,j,h])=>h+j+i*.2,([i,j])=>i!==A[0]||j!==A[1]);
    const calmAt=(i,j)=>[A,B].some(c=>c&&Math.max(Math.abs(i-c[0]),Math.abs(j-c[1]))<=(c===A?0:1)); // een vallende kist raakt het koper niet
    if (near) {
      fine.count=count; stacks.count=0; let cord=0, put=0;
      for (const q of front) { if (q>=count) continue; const { i,j,k }=slots[q];
        const fall=calmAt(i,j)?0:(1-smooth(0,1,(n-q)/(.05*n+1)))*(1-settled)*s*.8; o.position.set(X(i),k*s+fall,Z(j)); o.rotation.set(0,wob(i,j,k),0); o.scale.setScalar(s); o.updateMatrix(); fine.setMatrixAt(put++,o.matrix);
        if (rnd(i*9+j*5+k*3+2)>.72) cords.setMatrixAt(cord++,o.matrix); }
      cords.geometry=count>40?shapes.string:shapes.ropes; cords.count=cord; // van ver zijn touwen maar twee beeldpunten dik
      cords.instanceMatrix.needsUpdate=fine.instanceMatrix.needsUpdate=true;
    } else {
      fine.count=cords.count=0; stacks.count=Math.min(1200,cols.length);
      cols.slice(0,1200).sort((a,b)=>toward(b[0],b[1])-toward(a[0],a[1])).forEach(([i,j,h],q)=>{ o.position.set(X(i),0,Z(j)); o.rotation.set(0,wob(i,j,1)*.6,0); o.scale.set(s,h*s,s); o.updateMatrix(); stacks.setMatrixAt(q,o.matrix); }); stacks.instanceMatrix.needsUpdate=true;
    }
    const part=.86*s**.42, lone=!B, sink=.985*s;
    hand.position.set(X(A[0])-(lone?s*.20:0),A[2]*s,Z(A[1])+(lone?-s*.10:0)); hand.scale.setScalar(part); hand.rotation.set(.02,.50,-.05);
    const C=B||A; diadem.position.set(X(C[0])+(lone?s*.19:0),C[2]*s-.36*Math.min(part*.86,s*.42),Z(C[1])+(lone?s*.12:0)); diadem.scale.setScalar(Math.min(part*.86,s*.42)); diadem.rotation.set(.10,.58,lone?-.10:-.04);
    [A,C].forEach((c,q)=>{ beds[q].visible=!(q&&lone); beds[q].position.set(X(c[0]),c[2]*s-.012*s,Z(c[1])); beds[q].rotation.y=wob(c[0],c[1],c[2]-1); beds[q].scale.set(s*.9,s,s*.9); });
    const t=clamp(Math.log10(Math.max(1,n)/EXACT)/5.3); // 0 bij vijfduizend, 1 bij een miljard
    city.count=0; if (t>0) { const reach=130+3000*t**1.7, high=5+9*t; let c=0; for (const b of blocks) { const k=smooth(reach,reach*.62,b.far); if (k<=0) continue; const h=Math.max(1,Math.round(high*b.tall*k)), w=Math.round(b.w/s); o.rotation.set(0,b.turn,0); o.position.set(b.x,0,b.z); o.scale.set(w*s,h*s,w*s); o.updateMatrix(); city.setMatrixAt(c++,o.matrix); if (b.seed>.45&&h>3) { const v=Math.max(2,Math.round(w*.55)), u=Math.max(1,Math.round(h*.35)); o.position.set(b.x+(rnd(b.seed*99)-.5)*(w-v)*s*.8,h*s,b.z+(rnd(b.seed*77)-.5)*(w-v)*s*.8); o.scale.set(v*s,u*s,v*s); o.updateMatrix(); city.setMatrixAt(c++,o.matrix); } } city.count=c; city.instanceMatrix.needsUpdate=true; }
    const edge=z1+4.6+s*.5; box=[x0,x1,-1.2,top*s+part*TORCH*.96,BACK,edge];
    if (t>0) { const g=smooth(0,.6,t); box=[x0-34*g,x1,-1.2+1.2*g,box[3]+6*g,BACK-10*g,edge+54*g]; }
  }
  const P=V(), B=V(), R=V(), U=V(), L=V();
  // Kijkt vanuit een vaste hoek en gaat zo ver achteruit dat alles in het vrije stuk beeld past, breed en smal.
  function aim(r,s,cam) {
    const v=cam.view?.enabled&&cam.view, tan=Math.tan(cam.fov*Math.PI/360); let w=tan*cam.aspect, h=tan;
    if (v) { const H=v.fullHeight, cx=v.fullWidth/2-v.offsetX, cy=H/2-v.offsetY; w=tan*2*Math.min(cx,v.fullWidth-cx)/H; h=tan*2*Math.min(cy,H-cy)/H; }
    w*=.90+.07*smooth(1.1,.75,w/h); h*=.84; const up=cam_.up, turn=cam_.turn+.20*smooth(1.1,.75,w/h)*(some?1:0); B.set(Math.sin(turn)*Math.cos(up),Math.sin(up),Math.cos(turn)*Math.cos(up)); R.set(Math.cos(turn),0,-Math.sin(turn)); U.crossVectors(B,R);
    L.set((shown[0]+shown[1])/2,(shown[2]+shown[3])/2,(shown[4]+shown[5])/2); let D=60;
    for (let q=0; q<9; q++) { let far=0; const pts=[]; for (let c=0; c<8; c++) { P.set(shown[c&1],shown[2+(c>>1&1)],shown[4+(c>>2)]).sub(L); const a=P.dot(R), b=P.dot(U), d=P.dot(B); pts.push([a,b,d]); far=Math.max(far,Math.abs(a)/w+d,Math.abs(b)/h+d); } D=far; let l=1e9,q0=-1e9,b=1e9,t=-1e9; for (const [x,y,d] of pts) { const k=D/(D-d); l=Math.min(l,x*k); q0=Math.max(q0,x*k); b=Math.min(b,y*k); t=Math.max(t,y*k); } L.addScaledVector(R,(l+q0)/2).addScaledVector(U,(b+t)/2); }
    P.copy(L).addScaledVector(B,D).multiplyScalar(SMALL); cam.matrixWorld.makeBasis(R,U,B).setPosition(P); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    // De nevel begint achter het onderwerp, hoe ver we ook staan.
    scene.fog.near=(D+8)*SMALL; scene.fog.far=(D*1.9+430)*SMALL; sea.uniforms.far.value.set((D+20)*SMALL,(D+430)*SMALL); return D;
  }
  function light() {
    const c=[(shown[0]+shown[1])/2-6,6,BACK+4], q=Math.max(26,Math.min(80,(shown[1]-shown[0])*.75+16))*SMALL, C=sun.shadow.camera; sun.target.position.set(...c).multiplyScalar(SMALL); sun.position.copy(sun.target.position).addScaledVector(SUN,14); Object.assign(C,{ left:-q*1.25,right:q*1.25,top:q,bottom:-q,near:.5,far:30 }); C.updateProjectionMatrix(); sun.shadow.needsUpdate=true;
  }
  let last='';
  scene.onBeforeRender=(r,s,cam)=>{
    if (glass.busy) return;
    const D=aim(r,s,cam), now=[cam.aspect.toFixed(3),D.toFixed(1),cam.view?.offsetX|0].join();
    if (now!==last) { last=now; redraw=true; }
    // Beweegt de stapel, dan zijn schaduw en spiegeling om de beurt aan zet.
    if (redraw?even||calm()||!glass.uniforms.seen.value:tick++%6===0) { redraw=false; glass.draw(r,scene,cam); glass.uniforms.seen.value=1; }
  };
  light();
  return {
    height:8,width:8,dir:[0,0,1],look:[0,0,0],halo:'#ffd9a8',
    set(n) { some=!!n; want=n?Math.min(n,1e9):0; walk.set(want); if (!n) { fine.count=cords.count=stacks.count=city.count=0; seen=''; } },
    update(t,dt) {
      for (const c of scene.children) if (c.isSprite) c.visible=false;
      const n=walk.step(dt), moving=some&&n!==want; rest=!dt?1:moving?0:Math.min(1,rest+dt*4); loose.visible=!some; for (const b of beds) b.visible=some&&b.visible;
      if (some) { const k=n.toFixed(3)+'/'+rest.toFixed(2); if (k!==seen) { seen=k; lay(n,rest); redraw=true; lit=''; } }
      else { box=[-5.2,11.2,-1.2,12.6,-4,12.5]; hand.position.set(0,.42,0); hand.scale.setScalar(2.45); hand.rotation.set(.02,.50,-.05); diadem.position.set(7.0,.02,3.4); diadem.scale.setScalar(2.0); diadem.rotation.set(.10,.50,-.05); for (const b of beds) b.visible=false; }
      const ease=glide(dt,drawn?6:0); shown=shown.map((v,i)=>v+(box[i]-v)*(drawn?ease:1)); drawn=1;
      const lg=some?Math.log10(Math.max(1,n)):0;
      // De kade houdt net voor de stapel op; voor een stad van kisten loopt hij eerst door tot aan de horizon.
      ground.front.value=shown[5]+4200*smooth(3.25,3.69,lg)**2; rim_.position.z=ground.front.value+EDGE; rim_.visible=ground.front.value<900;
      const up=some?.075+.055*clamp(lg)+.05*clamp(lg-1)+.05*clamp(lg-2)+.06*clamp((lg-4)/3):.10; cam_.up+=(up-cam_.up)*ease; cam_.turn+=(.66+.66*smooth(3.7,5.6,lg)-cam_.turn)*ease; 
      lift.position.set(shown[0]-REACH-3.6,0,BACK+3.2); lift.rotation.y=-.10; hoist.rotation.set(.02*Math.sin(t*.7),lift.rotation.y+.5+.10*Math.sin(t*.4),.022*Math.sin(t*.9+1));
      const place_=shown.map(v=>v.toFixed(1)).join()+some; if (place_!==lit) { lit=place_; dim=redraw=true; } even=!even; if (dim&&(!even||!dt)) { dim=false; light(); }
      ship.position.y=WATER+.10*Math.sin(t*.5); ship.rotation.x=.006*Math.sin(t*.6);
      wave.value=t; air.time.value=t; sea.uniforms.time.value=t; fumes.uniforms.time.value=t+30; low.uniforms.time.value=t;
    },
  };
}
