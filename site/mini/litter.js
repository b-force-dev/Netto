/* De grootste worp ooit: een slaperige zeug in het gouden stro, met precies zoveel biggen als de gok.
   Eén big is een verwende prins op een kussen. Daarna drinken, slapen en stoeien ze, puilt de stal uit, loopt het erf vol en worden het heuvels van biggen. */
import * as THREE from 'three';
import { matte, blotTexture } from '../studio.js';
import { baking } from '../craft.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { lens, shadows } from './optics.js';
import { EYES, FUZZ, HEAD, POSES, TILES, album, carpet, hide, lid, pig, sow } from './piglet.js';
import { BALES, EAVE, FRONT, MID, PROPS, REAR, RIDGE, SIDE, SUN, barn, barnyard, beams, bed, cards, land, shared, sky, straw, terrain, trees, yard } from './barnyard.js';
import { portions } from './portions.js';

const mix=(a,b,k)=>a+(b-a)*k, SIZE=.46, FINE=12, SOLID=300, MOST=9000, PINK='vec3(1.06,.82,.73)';

/* ---------- plaatsen ----------
   Elk nummer heeft een vaste plek: eerst rond de moeder, dan de stal, de emmers, de balen en de halve deur, dan het erf. Niemand ligt door een ander heen. */
function* places() {
  const L=[], cell=new Map(), key=(x,z)=>Math.floor(x/.5)*4096+Math.floor(z/.5), wide={ stand:.098,walk:.11,loaf:.118,side:.15,sit:.12,roll:.12,drink:.095,peek:.12 };
  const rings=(x,z,a,p,s)=>{ const r=wide[p]*s/.42, u=Math.sin(a), v=Math.cos(a), o=p==='side'?.075:0; return [-.135,.01,.155].map(d=>[x+u*d*s/.42+v*o,z+v*d*s/.42-u*o,r]); };
  const put=c=>{ for (const q of c) { const k=key(q[0],q[1]); cell.has(k)?cell.get(k).push(q):cell.set(k,[q]); } };
  const free=c=>c.every(([x,z,r])=>{ for (let i=-1; i<2; i++) for (let j=-1; j<2; j++) for (const [u,v,b] of cell.get(key(x+i*.5,z+j*.5))||[]) if ((x-u)**2+(z-v)**2<(r+b)**2) return false; return true; });
  const solid=(x0,z0,x1,z1,r)=>{ const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/.2)+1; for (let i=0; i<n; i++) { const k=n>1?i/(n-1):0; for (let j=0; j<Math.ceil(r/.24); j++) { const q=.24*j, m=Math.max(1,Math.round(tau*q/.3)); for (let t=0; t<m; t++) put([[mix(x0,x1,k)+q*Math.sin(t/m*tau),mix(z0,z1,k)+q*Math.cos(t/m*tau),Math.min(.24,r-q+.06)]]); } } };
  const add=(x,z,a,p,{ y,s=SIZE,order }={})=>{ L.push({ x,z,a,p,s,y:y??(z<FRONT+.6&&Math.abs(x)<SIDE?bed(x,z)*.8+.045:land(x,z)),order:order??L.length }); if (y==null) put(rings(x,z,a,p,s)); };
  // Moeder met haar poten; de emmers en de balen.
  solid(-1.05,.0,1.0,.0,.62); solid(-1.35,.30,-1.62,.58,.28); solid(-.62,.4,-.52,1.02,.17); solid(1.0,.4,.86,1.1,.21); solid(PROPS.pail[0],PROPS.pail[1],PROPS.pail[0],PROPS.pail[1],.36); solid(PROPS.tub[0],PROPS.tub[1],PROPS.tub[0],PROPS.tub[1],.46); for (const [x,y,z] of BALES) if (y<.5) solid(x-.5,z,x+.5,z,.42);
  add(-1.98,1.12,.62,'sit',{ s:.52 });
  const row=i=>add(-.28+i*.170,.90+.02*(i%2),Math.PI+.10*(i-3)*.5,'drink',{ s:.45+.02*rnd(i) });
  row(3); row(1); add(1.52,1.42,-.75,'loaf'); row(5); add(-1.05,1.62,.35,'roll'); row(2); row(4); add(1.30,1.62,-.55+.1,'side'); row(0); row(6);
  add(-.42,1.72,-.6,'walk'); add(.28,1.0+.55,.5,'stand'); add(1.86,1.25,-.95,'loaf'); add(.15,.02,1.25,'loaf',{ y:.955 }); add(-1.55,1.45,1.1,'side'); add(.80,1.95,-.2,'sit'); add(.62,.0,-1.2,'side',{ y:.945 }); add(-.72,2.05,.9,'stand'); add(.18,2.05,-1.9,'roll');
  // Kijkers uit emmers, over de deur en op de balen; hun nummer loopt met de rest mee.
  const [px,pz,pr,ph]=PROPS.pail, [tx,tz,tr,th]=PROPS.tub, far=REAR, extra=[];
  extra.push([19,px+.02,pz+.06,.35,'peek',ph-.30],[66,px-.12,pz-.10,-.35,'peek',ph-.29],[27,tx-.16,tz+.16,-.45,'peek',th-.24],[80,tx+.17,tz+.10,.15,'peek',th-.23],[112,tx+.0,tz-.18,-.2,'peek',th-.20]);
  [[58,1.98,.1],[74,2.55,-.15],[95,2.26,0],[126,2.86,.2],[150,3.12,-.2]].forEach(([o,x,a])=>extra.push([o,x,far-.06,a,'peek',1.36-.205]));
  [[64,4.35,1.28,-2.1,'sit',-.5],[104,4.7,1.28,-1.75,'loaf',-.8],[90,4.15,.66,-1.45,'stand',-.6],[132,4.8,.66,-1.5,'side',-.4],[120,-4.5,.66,-2.4,'sit',.7],[72,-4.35,.66,-1.5,'loaf',1.0],[160,-4.75,.66,-1.9,'stand',.6],[190,-4.2,.66,-2.45,'loaf',.3]].forEach(([o,x,y,z,p,a])=>extra.push([o,x,z,a,p,y]));
  [[170,-1.0],[200,-.55],[214,.9],[240,1.35],[262,-2.6],[280,2.7]].forEach(([o,x],i)=>extra.push([o,x,FRONT-.0,.25*(i%3-1),i%2?'sit':'loaf',EAVE+.15]));
  // De rest zoekt zelf een plekje, steeds iets verder van de moeder.
  const kinds=['loaf','side','stand','walk','loaf','sit','roll','stand','loaf','walk','side','loaf'], C=[]; /* in vakjes naar afstand, dan hoeft alleen gesorteerd te worden wat echt nodig is */ for (let i=0; i<110000; i++) { if (i%4000===3999) yield; const inn=i<9000, x=inn?(rnd(i*3+1)*2-1)*(SIDE-.35):(rnd(i*3+1)*2-1)*25, z=inn?mix(REAR+.35,FRONT+.1,rnd(i*7+2)):-15+42*rnd(i*7+2); if (!inn&&(Math.hypot(x*.9,z-4)>22.5||Math.abs(x)<SIDE+.7&&z>REAR-.7&&z<FRONT+.2)) continue; const m=inn?Math.hypot((x-.1)/1.5,(z-.95)/(z>.95?.95:1.15))*(1+.12*rnd(i*5)):3.0+.5*Math.hypot(x*.62,(z-FRONT)*(z>FRONT?.9:1.3))*(1+.06*rnd(i*5)); (C[Math.floor(m*8)]??=[]).push([m,x,z,i]); }
  const want=MOST-extra.length; for (const ring of C) { if (!ring) continue; if (L.length>=want) break; yield; ring.sort((a,b)=>a[0]-b[0]); for (const [,x,z,i] of ring) { if (L.length>=want) break; if (i<9000&&Math.abs(x)>SIDE-.3) continue; const far=z>FRONT+3, p=kinds[Math.floor(12*rnd(i*11+3))], a=far?(rnd(i*13)-.5)*5:(rnd(i*13)-.5)*3.6-x*.12, s=SIZE*(.90+.16*rnd(i*17)); if (free(rings(x,z,a,p,s))) add(x,z,a,p,{ s }); } }
  extra.sort((a,b)=>a[0]-b[0]); for (const [o,x,z,a,p,y] of extra) L.splice(o,0,{ x,z,a,p,y,s:p==='peek'?.46:SIZE });
  L.forEach((q,i)=>{ q.order=i; }); return L;
}
// Fluwelen kussen met kwasten, alleen voor een enig kind.
const pillow=()=>baking((g,{ mesh,ball,rod })=>{ const q=new THREE.SphereGeometry(1,40,24), P=q.attributes.position, e=v=>Math.sign(v)*Math.abs(v)**.42; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), X=e(x), Z=e(z), r=Math.max(Math.abs(X),Math.abs(Z)); P.setXYZ(i,X*.40*(1-.10*(1-Math.abs(Z))*.0-.07*(1-Z*Z)),.095+Math.sign(y)*Math.abs(y)**.8*.085*(1-.25*Math.exp(-(x*x+z*z)*9)*(y>0?1:0)),Z*.33*(1-.08*(1-X*X))); } q.computeVertexNormals(); mesh(g,q,'#a02138'); for (const s of [-1,1]) for (const t of [-1,1]) { ball(g,'#e0ad4c',s*.385,.09,t*.315,.024); for (let i=0; i<7; i++) rod(g,'#d49c3c',[s*.392,.085,t*.322],[s*(.42+.012*(i%3)),.012,t*(.33+.010*(i-3))],.0055); } });

// De biggen: dichtbij fijn, daarna eenvoudiger; van de fijne komen de plaatjes voor ver weg.
function* herd() { const fine={}, low={}, tiny={}; for (const n of Object.keys(POSES)) { fine[n]=yield* pig(n); low[n]=yield* pig(n,1); tiny[n]=yield* pig(n,2); } const art=yield* album(fine,SUN); yield; return { fine,low,tiny,art,rug:carpet(art) }; }
const stock=portions({ herd,mother:()=>sow(),fuzz:()=>sow(true),lid,pillow,spots:places });
export function litter(root,kit,item) {
  const scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o); scene.fog=null;
  const all=stock(), S={ ...all.herd,...all }, spots=S.spots; const u=shared(), count={ value:0 };
  const hemi=new THREE.HemisphereLight('#d9dfec','#a9845c',1.35), sun=new THREE.DirectionalLight('#ffe0b2',3.3), back=new THREE.DirectionalLight('#ffe4b4',1.0); back.position.set(3,3.2,-5); scene.add(hemi,sun,sun.target,back);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0007; sun.shadow.normalBias=.022; sun.shadow.radius=3; Object.assign(sun.shadow.camera,{ near:1,far:70 }); sun.shadow.autoUpdate=false;
  sky(root,u); terrain(root,u,S.rug); const bedding=straw(root,u), stable=barn(root,u,bedding.art), light=beams(root,u); trees(root,u); root.add(yard(u));

  /* ---------- moeder ---------- */
  const one=new THREE.Matrix4(), skin=hide({ bristles:1,time:u.time }); shadows(skin); const mother=new THREE.Mesh(S.mother,skin), fuzz=new THREE.InstancedMesh(S.fuzz,hide({ bristles:2,time:u.time }),FUZZ); for (let i=0; i<FUZZ; i++) fuzz.setMatrixAt(i,one); for (const o of [mother,fuzz]) { o.receiveShadow=true; o.frustumCulled=false; root.add(o); }
  // Haar schaduw komt van een grove vorm die zelf niet in beeld is.
  const ghost=new THREE.Mesh(S.fuzz.clone(),new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false })), veil=k=>()=>ghost.geometry.setDrawRange(0,k); ghost.castShadow=true; ghost.onBeforeShadow=veil(Infinity); ghost.onAfterShadow=veil(0); veil(0)(); root.add(ghost);
  const lids=EYES.map(e=>{ const g=kit.group(root,...e), m=new THREE.Mesh(S.lid,matte({ roughness:.7 })); g.quaternion.setFromRotationMatrix(HEAD.matrix()); const turn=kit.group(g); turn.rotation.y=(e===EYES[0]?-1:1)*.5; turn.add(m); return m; });

  /* ---------- biggen ---------- : dichtbij fijn, daarna eenvoudiger, op het verre erf een plaatje. */
  const small=hide({ time:u.time,count,wiggle:'transformed+=objectNormal*.006*sin(time*2.4+vSeed*50.)*smoothstep(.0,.3,position.y);' }), o=new THREE.Object3D(), sets=[];
  for (const [geos,a,b,fine] of [[S.fine,1,FINE,0],[S.low,FINE,SOLID,1],[S.low,0,FINE,2],[S.tiny,0,SOLID,3]]) for (const name of Object.keys(POSES)) { const own=[]; for (let i=a; i<b; i++) if (spots[i].p===name) own.push(i); if (!own.length) continue; const g=new THREE.BufferGeometry(); for (const k in geos[name].attributes) g.setAttribute(k,geos[name].attributes[k]); g.setIndex(geos[name].index); g.setAttribute('born',new THREE.InstancedBufferAttribute(new Float32Array(own.flatMap(i=>[i,rnd(i*5+2)])),2));
    const m=new THREE.InstancedMesh(g,small,own.length); own.forEach((i,j)=>{ const q=spots[i]; o.position.set(q.x,q.y,q.z); o.rotation.set(0,q.a,0); o.scale.setScalar(q.s); o.updateMatrix(); m.setMatrixAt(j,o.matrix); }); m.castShadow=!fine; m.receiveShadow=true; m.frustumCulled=false; root.add(m); sets.push({ m,own,fine }); }
  // Nummer één zit los, want alleen hij krijgt een kussen.
  const first=(()=>{ const q=spots[0], g=S.fine[q.p].clone(); g.setAttribute('born',new THREE.InstancedBufferAttribute(new Float32Array([0,.31]),2)); const m=new THREE.InstancedMesh(g,small,1); m.setMatrixAt(0,one); m.castShadow=m.receiveShadow=true; m.frustumCulled=false; m.position.set(q.x,q.y,q.z); m.rotation.y=q.a; m.scale.setScalar(q.s); root.add(m); return m; })(), cushion=new THREE.Mesh(S.pillow,matte({ roughness:.7 })); cushion.position.set(spots[0].x-.02,spots[0].y-.03,spots[0].z-.0); cushion.rotation.y=.35; cushion.castShadow=cushion.receiveShadow=true; root.add(cushion);
  const kin=n=>{ const L=TILES.map(([p],k)=>[p,k]).filter(([p])=>p===n); return L.length?L.map(l=>l[1]):[0,2,5,7]; }, tile=(q,i)=>{ const L=kin(q.p); return L[Math.floor(L.length*rnd(i*19))]; };
  const many=cards(root,u,S.art,spots.slice(SOLID).map((q,i)=>[q.x,q.y,q.z,q.s,tile(q,i),.92+.2*rnd(i*13)]),{ w:1/.86,h:1/.86,low:-.10/.86,tiles:TILES.length,follow:true,lit:PINK });
  // Bij heel gekke gokken liggen en rollen er losse biggen op de hellingen, en zelfs op het dak.
  const loose=[]; for (let i=0; i<9000; i++) { const a=(rnd(i*3+1)-.5)*5.4+Math.PI, r=11+175*rnd(i*7+2)**1.9, x=Math.sin(a)*r, z=1+Math.cos(a)*r; if (z>30||Math.abs(x)<SIDE+.7&&z>REAR-.8&&z<FRONT+.5) continue; loose.push([x,land(x,z)-.03,z,.5+r*.0052+.3*rnd(i*11),Math.floor(8*rnd(i*5)),.90+.22*rnd(i*13)]); } const hills=cards(root,u,S.art,loose,{ w:1/.86,h:1/.86,low:-.10/.86,tiles:TILES.length,follow:true,lit:PINK });
  const slope=(RIDGE-EAVE+.05)/(FRONT-(FRONT+REAR)/2), top=[]; for (let i=0; i<150; i++) { const q=i<34?0:rnd(i*7)*2.9, x=i<34?-SIDE+.2+i*.315:(rnd(i*3)*2-1)*SIDE; top.push([x,RIDGE+.13-q*slope,(FRONT+REAR)/2+q+.02,.44+.05*rnd(i),[1,4,0,2,1,6][i%6],1]); } const roof=cards(root,u,S.art,top,{ w:1/.86,h:1/.86,low:-.06/.86,tiles:TILES.length,lit:PINK });
  // Zachte vlek onder elke big.
  const DARK=Math.min(spots.length,SOLID+2600), dark=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#2c1206',transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4 }),DARK); for (let i=0; i<DARK; i++) { const q=spots[i]; o.position.set(q.x,q.y+.012,q.z); o.rotation.set(0,q.a,0); o.scale.set(q.p==='side'?.44:.34,1,.56); if (q.p==='peek'||q.y>1) o.scale.setScalar(.001); o.updateMatrix(); dark.setMatrixAt(i,o.matrix); } dark.frustumCulled=false; dark.renderOrder=1; root.add(dark);

  // Hoe ver het gezelschap reikt bij elk aantal, voor het kader.
  const reach=[]; { let l=-1.9, r=1.5, f=1.15, h=1.1; for (const q of spots) { if (Math.abs(q.x)<16&&q.z<24) { l=Math.min(l,q.x-.24); r=Math.max(r,q.x+.24); f=Math.max(f,q.z+.24); h=Math.max(h,q.y+.45); } reach.push([l,r,f,h]); } }
  // Het kader loopt vooruit op wat er nog komt, zodat het bij geen enkel aantal een sprong maakt.
  const ahead=m=>{ const e=[0,0,0,0]; for (let k=0; k<12; k++) { const q=reach[clamp(Math.round(m*4**(k/11))-1,0,reach.length-1)]; q.forEach((v,j)=>{ e[j]+=v/12; }); } return e; };
  const view=lens(scene,item,{ near:.1,far:900,room:.95,after:c=>u.eye.value.copy(c.position) });
  let want=0, now=0, idle=true, begin=true, calmness=1, solo=0, glow, seen='', frame=null, eave=0;
  return { width:7,height:5,dir:[.1,.3,1],look:[0,.5,0],halo:'#ffd79a',
    set(n) { idle=!n; want=n?Math.log10(n):0; if (begin) now=want; },
    update(t,dt) {
      glow??=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; u.time.value=t;
      const k=begin?1:glide(dt,4.2); now+=(want-now)*k; if (Math.abs(want-now)<.0012) now=want; const none=idle?1:0; calmness+=(none-calmness)*(begin?1:glide(dt,3.6)); if (Math.abs(none-calmness)<.003) calmness=none;
      const exact=now===want, n=idle&&now<.02?1-1:exact?Math.round(10**now):10**now, m=Math.min(spots.length,Math.ceil(n-1e-6)); count.value=idle?Math.max(0,(calmness<1?1-calmness:0)*0):n; const alone=!idle&&n<1.6?1:0; solo+=(alone-solo)*(begin?1:glide(dt,6)); if (Math.abs(alone-solo)<.004) solo=alone;
      const shown=idle?0:m, close=n<=40, crowd=n>130; mother.geometry=close?S.mother:S.fuzz; fuzz.count=n<=FINE?FUZZ:close?3:2; fuzz.visible=!crowd;
      for (const { m:q,own,fine } of sets) { const on=[close,!crowd,!close&&!crowd,crowd][fine]; let c=0; if (on) while (c<own.length&&own[c]<shown) c++; q.count=c; q.visible=c>0; }
      first.visible=shown>0; first.position.y=spots[0].y+solo*.125; cushion.visible=solo>.01; cushion.scale.setScalar(Math.max(.001,solo*.86)); dark.count=Math.min(DARK,shown); if (solo>.5) dark.count=0; dark.visible=dark.count>0; many.show(Math.max(0,shown-SOLID));
      const x=idle?0:now, wild=smooth(3.9,8.6,x); u.flood.value=x>3.75?18+500*smooth(3.75,7.6,x)**1.6:0; u.heap.value=smooth(4.3,8.4,x); hills.show(Math.round(loose.length*smooth(3.95,5.4,x))); roof.show(Math.round(top.length*smooth(3.0,4.6,x)));
      light.show.value=1-smooth(2.9,3.7,x)*.7;
      // Kader: van portret, via de hele stal en het erf, naar de heuvels.
      const e=ahead(Math.max(1,shown)), out=smooth(2.1,3.0,x), slim=smooth(1.05,.72,view.wide), goal=[idle?-1.72:n<1.6?-2.28:mix(Math.max(-12.5,Math.min(-1.95,e[0])),-11,smooth(4,6,x)),idle?1.36:n<1.6?-.42:mix(Math.min(12.5,Math.max(1.5,e[1])),11,smooth(4,6,x)),idle?1.0:n<1.6?1.22:mix(Math.min(12,e[2]),13,smooth(4,6,x)),idle?1.42:n<1.6?1.02:Math.max(1.5,mix(1.5,e[3],smooth(.8,2.4,x))),mix(idle?-.36:-.24,-.02,smooth(.8,2.4,x)),mix(idle?.13:.17,.25,smooth(.6,2.2,x))-.03*smooth(3.4,4.6,x)-.055*wild,smooth(2.45,3.1,x),wild];
      frame??=goal.slice(); goal.forEach((v,i)=>{ frame[i]+=(v-frame[i])*(begin?1:glide(dt,4.4)); }); const [l,r,f,h,turn,tilt,o1,w1]=frame;
      // Kijkt de camera van buiten naar binnen, dan schuift het voorste dakvlak weg, tot de hele stal in beeld is.
      u.cut.value=mix(FRONT+.7,MID+.12,idle?0:smooth(.15,.28,x)*(1-smooth(2.0,2.23,x)));
      view.turn=turn+.012*Math.sin(t*.16); view.tilt=tilt; view.used=0; const y=mix(h,RIDGE+.7,o1), tight=1-.30*slim*Math.min(1,o1+.0);
      for (const a of [l*tight,r*tight]) { view.put(a,0,f); view.put(a,0,-.5); view.put(a*mix(1,.8,o1),Math.min(h,1.1),0); } view.put(-.3,y,mix(0,-.2,o1)); view.put(0,-.06,f+.12);
      // Lucht hoort boven, niet onder: schuif het onderwerp naar beneden als er hoogte over is.
      { const wide=(r-l)*tight, tall=wide/Math.max(.3,view.wide), used=y*Math.cos(tilt)+(f+.5)*Math.sin(tilt), air=Math.max(0,tall-used)*mix(.62,.5,slim); view.put(0,y+air/Math.cos(tilt),0); }
      if (o1>0) { view.put(0,mix(.9,RIDGE+1.1+4.6*w1,o1),mix(0,-.2,o1)); }
      // Slaperige ogen: ze knippert traag, en kijkt op bij heel veel biggen.
      const wink=(t*.19)%1, nap=.10+.16*Math.sin(t*.33), shut=dt&&wink<.10?Math.sin(wink/.10*Math.PI):0, awe=idle?0:smooth(1.0,3.2,x); for (const q of lids) q.rotation.x=mix(mix(.13+.22*nap,-.70,awe),.95,shut);
      const z=Math.max(4.4,mix(4.4,17,smooth(1.6,3.3,x))), id=z.toFixed(1)+shown+solo.toFixed(2); if (id!==seen) { seen=id; Object.assign(sun.shadow.camera,{ left:-z,right:z,top:z*.8,bottom:-z*.8 }); sun.shadow.camera.updateProjectionMatrix(); sun.target.position.set(0,.6,z>6?2:.4); sun.position.copy(sun.target.position).addScaledVector(SUN,z*1.5+12); sun.shadow.needsUpdate=true; } begin=false;
    } };
}
litter.pieces=[...barnyard.pieces,...stock.pieces];
