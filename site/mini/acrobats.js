/* Zoveel mogelijk mensen op één motor, op een stoffig exercitieterrein in warm avondlicht. Precies zoveel berijders als de gok: eerst alleen de bestuurder,
   dan een steeds hogere en bredere piramide van acrobaten hand in hand, daarna een motor boven de wolken en ten slotte een hele planeet vol. Zonder gok staat de motor geparkeerd. */
import * as THREE from 'three';
import { join, mirror, orb } from '../clay.js';
import { blotTexture } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { lens, shadows } from './optics.js';
import { air, clouds, planet, shared } from './earthview.js';
import { house } from './tuscany.js';
import { oak, planted } from './valley.js';
import { AXLES, HUB, WHEEL, machine, polish, rider, stand, wheel } from './motorcycle.js';
import { seats, smallPlanet } from './smallplanet.js';

const mix=(a,b,k)=>a+(b-a)*k, TURN=.50, SUN=V(-.60,.30,.62).normalize(), AIR=air(SUN,{ low:[238,206,170],warm:[255,208,140],mid:[186,190,196],top:[84,124,172] });
const SOIL=`vec3 soil(vec2 p,float px){ vec4 a=mix(vec4(.5),texture2D(grain,p/320.),smoothstep(90.,20.,px)), b=mix(vec4(.5),texture2D(grain,p/41.),smoothstep(5.,1.2,px)), c=mix(vec4(.5),texture2D(grain,p/6.3),smoothstep(1.5,.1,px)), d=mix(vec4(.5),texture2D(grain,p/.9),smoothstep(.2,.02,px)); float side=abs(p.x+14.*(a.r-.5));
    vec3 dust=mix(hex(186.,146.,104.),hex(224.,188.,140.),b.r*.55+c.g*.45)*(.80+.40*d.r); dust=mix(dust,hex(160.,122.,86.),smoothstep(.55,.72,b.g*.6+c.r*.4)*.5); dust*=.90+.20*smoothstep(.40,.60,a.g);
    vec3 grass=mix(hex(128.,126.,66.),hex(176.,156.,84.),b.g)*(.72+.56*c.r); vec3 g=mix(dust,grass,smoothstep(34.,48.,side+10.*(b.r-.5))); vec3 far=mix(hex(116.,124.,66.),hex(196.,170.,104.),smoothstep(.42,.58,a.g*.5+.5*texture2D(grain,p/2900.).r)); return mix(g,far*(.8+.4*b.r),smoothstep(60.,130.,side)); }`;

/* ---------- plaatsen ----------
   De piramide is bij elke gok af: bogen om de motor heen, het breedst op ruim een derde van de hoogte en bovenaan één acrobaat.
   Onderaan is iedereen levensgroot. Bij meer mensen worden de bovenste rijen steeds kleiner, alsof ze heel hoog staan; zo blijft de motor groot in beeld. */
const STEP=1.93, GAP=.862, LOWEST=.80, CAP=2700, HIGHEST=8.7, FEW=20;
const belly=s=>s<.40?Math.sin(Math.PI/2*Math.max(0,s)/.40)**.8:1-((s-.40)/.60)**1.3; // breedte op hoogte s (0..1)
const plans=new Map();
function design(m) {
  if (plans.has(m)) return plans.get(m);
  const wide=[], wideness=.45-.09*(1-smooth(1.7,3.0,Math.log10(m))); let rows=[], H=0; // meer mensen: ook zichtbaar breder
  const room=(H,bend,K)=>{ rows=[]; wide.length=0; let r=LOWEST, sum=0; for (let k=0; k<K; k++) { const q=bend?1/(1+bend*Math.max(0,r/H-.12)**1.7):1; rows.push({ r,q }); r+=STEP*q; if (K===200&&r>H-.07*q) break; }
    const end=rows.at(-1), fit=K===200?(H-LOWEST)/(end.r+2*end.q-LOWEST):1; if (K!==200) H=end.r+2*end.q;
    rows.forEach((o,k)=>{ o.q*=fit; o.r=LOWEST+(o.r-LOWEST)*fit; const hand=o.r+.95*o.q, w=k===rows.length-1?0:Math.min(wideness*H*belly((o.r+1.2*o.q)/H),1.24*hand); o.hand=hand; wide.push(1+2*w/(GAP*o.q)); sum+=wide[k]; }); return sum; };
  if (m<=FEW) { let K=m<4?1:2; while (room(0,0,K)<m&&K>1) K++; }
  else { H=HIGHEST*(m/FEW)**.137; let lo=0, hi=60; for (let i=0; i<26; i++) { const c=(lo+hi)/2; room(H,c,200)<m?lo=c:hi=c; } room(H,hi,200); }
  // Precies m mensen: naar verhouding verdeeld, de rest gaat naar de rijen die het dichtst bij een hele plek zitten.
  const K=rows.length, top=K>1?1:0, sum=wide.reduce((a,v,k)=>a+(k<K-top?v:0),0), part=rows.map((_,k)=>k<K-top?wide[k]*(m-top)/sum:1); rows.forEach((o,k)=>{ o.n=Math.max(1,Math.floor(part[k])); });
  let left=m-rows.reduce((a,o)=>a+o.n,0); const order=rows.map((_,k)=>k).filter(k=>k<K-top).sort((a,b)=>(part[b]-rows[b].n)-(part[a]-rows[a].n)); for (let i=0; left>0; i++,left--) rows[order[i%order.length]].n++;
  while (left<0) { const big=rows.reduce((a,o)=>o.n>a.n?o:a); big.n--; left++; }
  let W=.4, at=1; rows.forEach((o,k)=>{ o.gap=o.n>1?Math.min(1.16*GAP*o.q,Math.max(GAP*o.q,wide[k]>1?(wide[k]-1)*GAP*o.q/(o.n-1):0)):GAP*o.q; o.half=(o.n-1)/2*o.gap/o.hand; const x=Math.sin(Math.min(Math.PI/2,o.half))*(o.r+1.6*o.q)+.5*o.q; if (x>W) { W=x; at=HUB[1]+Math.cos(o.half)*(o.r+1.2*o.q); } });
  const end=rows.at(-1), plan={ rows,W,at,H:HUB[1]+end.r+2*end.q }; if (plans.size>400) plans.clear(); plans.set(m,plan); return plan;
}

const NAMES=['hold','cheer','edge','edge2','drive','pillion']; let geo, built={};
// Heel klein in beeld: een handvol vlakjes is genoeg.
const speck=name=>{ const box=(w,h,d,x,y,z=0)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z), up=name==='cheer', L=[[box(.33,.50,.22,0,1.23),'#b8382c'],[box(.34,.56,.22,0,.74),'#efe2c6'],[box(.32,.46,.18,0,.23),'#5a3521'],[orb(0,1.68,0,.13,.14,.13,[0,0,0],4),'#f3ead6']]; for (const s of [-1,1]) L.push([box(.10,.60,.10,0,-.30).rotateZ(s*(up?2.75:.42)).translate(s*.19,1.42,0),'#b8382c']); return join(L); };
const shape=(name,rang)=>built[name+rang]??=rang===5?speck(name==='edge2'?'edge':name):name==='edge2'?mirror(rider('edge',rang)):rider(name,rang);

export function acrobats(root,kit,item) {
  const scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o); scene.fog=null;
  geo??={ bike:machine(),wheel:wheel(),stand:stand(),oak:oak(),house:house() };
  const u=shared(), hold={ value:V() }, hemi=new THREE.HemisphereLight('#dfe3f2','#b98a5c',1.15), sun=new THREE.DirectionalLight('#ffd9a0',3.5), rim=new THREE.DirectionalLight('#ffcf9a',1.1); rim.position.set(6,3,-5); scene.add(hemi,sun,sun.target,rim);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0007; sun.shadow.normalBias=.02; sun.shadow.radius=3; Object.assign(sun.shadow.camera,{ near:1,far:120 });
  planet(root,u,{ glsl:AIR,soil:SOIL,at:[27,76] });
  // Bomen aan weerszijden van het terrein.
  const L=[]; for (let i=0; i<900&&L.length<230; i++) { const x=(rnd(i*3+1)-.5)*620, z=(rnd(i*5+2)-.5)*620, side=Math.abs(x); if (side<54||rnd(i*7)>(side<74?1:.35)) continue; L.push({ x,z,s:9+7*rnd(i*11),c:['#f4e6b0','#ffeec0','#e8dca0','#f8dca8'][i%4] }); }
  const trees=planted(root,u,hold,geo.oak,L,{ span:620,soft:.2,leaves:3,glsl:AIR,look:TURN,back:.08 }), sheds=planted(root,u,hold,geo.house,[[-70,-120,46],[-74,90,30],[78,-40,38],[84,170,44],[-150,-10,60]].map(([x,z,s],i)=>({ x,z,turn:Math.PI/2+.04*i,s:[s,5.2,10],c:['#fff4dc','#f6e4c4','#fbeed6'][i%3] })),{ span:620,walls:true,glsl:AIR,look:TURN,back:.15 });
  const patch=new THREE.Mesh(new THREE.PlaneGeometry(90,90).rotateX(-Math.PI/2),new THREE.ShadowMaterial({ color:'#3a2010',opacity:.55 })); patch.receiveShadow=true; patch.position.y=.004; patch.renderOrder=1; root.add(patch);

  const skin=polish(), cloth=polish({ roughness:.8 }); shadows(skin);
  const all=kit.group(root), bike=kit.group(all), solid=(g,p=bike)=>{ const m=new THREE.Mesh(g,skin); m.castShadow=m.receiveShadow=true; p.add(m); return m; }; solid(geo.bike); const wheels=AXLES.map(z=>{ const w=solid(geo.wheel); w.position.set(0,WHEEL,z); return w; }), prop=solid(geo.stand);
  // Per houding en per afstand één tekenbeurt; de schaduw komt altijd van de eenvoudigste vorm.
  const sets={}; for (const name of NAMES) for (let r=0; r<6; r++) sets[name+r]=null;
  const set=(name,r)=>sets[name+r]??=(()=>{ const m=new THREE.InstancedMesh(shape(name,r),cloth,name==='drive'||name==='pillion'?1:[8,40,90,260,CAP,CAP][r]); m.receiveShadow=r<4; m.frustumCulled=false; m.count=0; all.add(m); return m; })();
  const ghost=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false }), caster=(g,n)=>{ const m=new THREE.InstancedMesh(g,ghost,n), veil=k=>()=>g.setDrawRange(0,k); m.castShadow=true; m.frustumCulled=false; m.onBeforeShadow=veil(Infinity); m.onAfterShadow=veil(0); veil(0)(); m.count=0; all.add(m); return m; };
  const shade=NAMES.map(n=>caster(shape(n,4).clone(),n==='drive'||n==='pillion'?1:330)), crowdShade=caster(new THREE.BoxGeometry(.5,1.7,.24).translate(0,.9,0),CAP); // honderden tegelijk: een simpele schaduw is genoeg
  const steel=new THREE.MeshStandardMaterial({ color:'#c8c4bc',roughness:.42,metalness:.35 }), bar=new THREE.InstancedMesh(new THREE.CylinderGeometry(.017,.017,GAP*1.03,4,1,true).rotateZ(Math.PI/2).translate(0,-.017,-.01),steel,CAP), strut=new THREE.InstancedMesh(new THREE.CylinderGeometry(.013,.013,1,3,1,true).translate(0,-.5,-.165),steel,CAP); for (const m of [bar,strut]) { m.frustumCulled=false; m.castShadow=true; all.add(m); }

  const touch=AXLES.map(z=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(.30,.62).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#1c0e06',transparent:true,opacity:.75,depthWrite:false })); m.position.set(0,.007,z); m.renderOrder=2; bike.add(m); return m; });
  // Stof achter de wielen.
  const dust=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#e6bd8a',transparent:true,opacity:.20,depthWrite:false }),46); dust.frustumCulled=false; dust.renderOrder=3; root.add(dust);
  const puffs=clouds(root,u,AIR,Array.from({ length:44 },(_,i)=>{ const a=rnd(i*3+2)*tau, r=i<16?3+9*rnd(i*7):16+95*rnd(i*7)**1.4; return [Math.sin(a)*r,-3.4-(i<16?1.2:2+.10*r)*(1+rnd(i*5)),Math.cos(a)*r,(i<16?9:22)*(1+rnd(i*11)),i%4]; })); puffs.soft.value=2.6; puffs.mesh.material.uniforms.origin={ value:V() }; // deze wolken horen bij de toren, niet bij de aarde ver beneden
  const globe=smallPlanet(root,u,SUN); const spot=seats(1500), crowd=['hold','cheer'].map((n,h)=>{ const m=new THREE.InstancedMesh(shape(n,4),cloth,1000); m.frustumCulled=false; root.add(m); return m; });
  const veil=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:{ k:{ value:0 } },vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'uniform float k; void main(){ gl_FragColor=vec4(1.,.965,.91,k); }' })); veil.frustumCulled=false; veil.renderOrder=20; root.add(veil);

  const view=lens(scene,item,{ near:.1,far:9000,room:.93 }), o=new THREE.Object3D(), Z=V(0,0,1), P=V(), T=V(), q4=new THREE.Quaternion();
  let want=0, now=0, idle=true, begin=true, calm=1, trip=0, glow, frame=null, seen='';

  return { width:7,height:6,dir:[.4,.1,1],look:[0,0,0],halo:'#ffd9a0',
    set(n) { idle=!n; want=n?Math.log10(n):0; if (begin) now=want; },
    update(t,dt) {
      glow??=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; u.time.value=t;
      const e=begin||!dt?1:glide(dt,3.6); now+=(want-now)*e; if (Math.abs(want-now)<.0012) now=want; const none=idle?1:0; calm+=(none-calm)*(begin||!dt?1:glide(dt,4)); if (Math.abs(none-calm)<.004) calm=none;
      const x=idle&&now<.02?0:now, n=now===want?(idle?0:Math.round(10**now)):10**now*(1-calm), stage=x<3.2?0:x<6.3?1:2, white=Math.max(0,1-Math.abs(x-3.2)/.34,1-Math.abs(x-6.3)/.34)*Math.min(1,Math.abs(want-now)*6); veil.material.uniforms.k.value=dt?white:0; veil.visible=veil.material.uniforms.k.value>.01;
      const heads=x=>x<.02?0:x<3.2?Math.max(0,Math.round(10**x)-2):Math.round(mix(1583,CAP-20,clamp((x-3.2)/3.1,0,1))), m=stage===2||idle&&n<1?0:stage?heads(x):Math.max(0,Math.round(n)-2), plan=m?design(m):null, base=stage===2?3.1:1;
      const goalPlan=want>=.3&&stage<2&&!idle?design(Math.max(1,m,heads(stage?Math.min(6.29,Math.max(3.21,want)):Math.min(3.19,want)))):null, far=(goalPlan?.H??3)*1.2;

      // Wie staat waar, met welke houding. Dichtbij en groot krijgt iemand een fijner model.
      const id=[m,stage,n<2?n.toFixed(2):''].join(); if (id!==seen) { seen=id; for (const k in sets) if (sets[k]) sets[k].count=0; shade.forEach(w=>{ w.count=0; }); crowdShade.count=0; let bars=0; const few=n<=330;
        plan?.rows.forEach((r,k)=>{ const up=plan.rows[k+1], size=r.q*1.9/far*500, fine=n<=3?0:n<=26?1:size>76?2:size>36?3:size>15?4:5; for (let j=0; j<r.n; j++) { const a=-r.half+j*r.gap/r.hand, name=r.n===1||!up||Math.abs(a)>up.half+.45*up.gap/up.hand&&j&&j<r.n-1?'cheer':j===0?'edge2':j===r.n-1?'edge':'hold'; let rang=fine; while (rang<4&&set(name,rang).count>=set(name,rang).instanceMatrix.count) rang++;
          o.position.set(Math.sin(a)*r.r,HUB[1]+Math.cos(a)*r.r,HUB[2]); o.rotation.set(0,0,-a); o.scale.setScalar(r.q); o.updateMatrix(); const s=set(name,rang); if (s.count<s.instanceMatrix.count) s.setMatrixAt(s.count++,o.matrix); const own=shade[NAMES.indexOf(name)], w=few||r.q>.5&&own.count<own.instanceMatrix.count?own:crowdShade; if (w.count<w.instanceMatrix.count) w.setMatrixAt(w.count++,o.matrix);
          o.scale.set(r.gap/GAP*r.r/r.hand,r.q,r.q); o.updateMatrix(); bar.setMatrixAt(bars,o.matrix); o.scale.set(r.q,k?r.r-plan.rows[k-1].r:LOWEST,r.q); o.updateMatrix(); strut.setMatrixAt(bars,o.matrix); bars++; } });
        bar.count=bars; strut.count=bars; if (bars) { o.position.set(0,HUB[1],HUB[2]); o.rotation.set(0,0,0); o.scale.set(1,.26,1); o.updateMatrix(); strut.setMatrixAt(strut.count++,o.matrix); } /* de paal staat op de bagagedrager */ bar.instanceMatrix.needsUpdate=strut.instanceMatrix.needsUpdate=true; bar.visible=strut.visible=bars>0; bar.castShadow=strut.castShadow=few; for (const [name,i] of [['drive',0],['pillion',1]]) { const k=stage===2?1:clamp(n-i,0,1), rang=stage===2?2:n<=3?0:n<=26?1:2; if (k<=0) continue; o.position.set(0,.82*(1-k),(i?-.42:0)*(1-k)); o.rotation.set(0,0,0); o.scale.setScalar(Math.max(.001,base*k)); /* groeit vanaf het zadel, niet onder de motor */ o.updateMatrix(); for (const s of stage===2?[set(name,rang)]:[set(name,rang),shade[NAMES.indexOf(name)]]) { s.setMatrixAt(0,o.matrix); s.count=1; } }
        for (const w of [...shade,crowdShade,...Object.values(sets)]) if (w) { w.visible=w.count>0; w.instanceMatrix.needsUpdate=true; } }

      // Rijden: wielen draaien, het terrein schuift onder de motor door.
      const speed=(1-calm)*3.2; trip+=dt*speed; bike.scale.setScalar(base); for (const w of wheels) w.rotation.x=trip/WHEEL; prop.visible=calm>.5; for (const m of touch) m.visible=!stage; all.position.y=(1-calm)*(stage?.10:.012)*Math.sin(t*(stage?.9:9)); all.rotation.z=calm*.045+(m>3?.010*Math.sin(t*.8):0); const lift=stage===0?0:stage===1?3300*10**((x-3.2)*.62):4e8;
      if (stage===2) { all.position.y=-14.6; all.rotation.set(0,0,0); }
      hold.value.set(0,0,trip); u.origin.value.set(0,-lift,-trip); trees.see(stage?0:1); sheds.see(stage?0:1); patch.visible=!stage; puffs.see(stage===1?1-smooth(5.4,6.2,x):0); u.cloudy.value=stage===1?.06*(1-smooth(4.5,6,x)):0;

      dust.visible=!stage&&calm<.9&&t>0; if (dust.visible) { for (let i=0; i<46; i++) { const a=(t*.42+rnd(i*3))%1, s=(.25+1.9*a)*(1+.5*rnd(i*7))*base; o.position.set((rnd(i*5)-.5)*(.3+1.4*a)*base,(.10+.75*a*rnd(i*11))*base,(-.95-5.0*a)*base); o.rotation.set(0,TURN,0); o.scale.set(s,s*.7,s); o.updateMatrix(); dust.setMatrixAt(i,o.matrix); } dust.instanceMatrix.needsUpdate=true; dust.material.opacity=.17*(1-calm); }

      globe.visible=stage===2; for (const c of crowd) c.visible=stage===2; if (stage===2) { const big=mix(1.3,1.06,smooth(6.3,9,x)), want2=Math.round(mix(800,1500,smooth(6.3,9,x))), L2=want2===1500?spot:seats(want2); globe.scale.setScalar(10); const key='bol'+want2; if (crowd[0].userData.key!==key) { crowd[0].userData.key=crowd[1].userData.key=key; const k=[0,0]; L2.forEach((d,i)=>{ const h=i%3?0:1; q4.setFromUnitVectors(P.set(0,1,0),d); o.position.copy(d).multiplyScalar(10); o.quaternion.copy(q4); o.rotateY(Math.atan2(d.x,d.z)*.0+(rnd(i)-.5)*.8); o.scale.setScalar(big); o.updateMatrix(); crowd[h].setMatrixAt(k[h]++,o.matrix); }); crowd.forEach((c,h)=>{ c.count=k[h]; c.instanceMatrix.needsUpdate=true; }); } }

      // Licht en schaduw volgen de maat van de waaier.
      const hot=stage===0, half=Math.max(2.2,.62*((goalPlan||plan)?.H??1)+1); sun.position.copy(SUN).multiplyScalar(50); sun.target.position.set(0,half*.4,0); sun.position.add(sun.target.position); Object.assign(sun.shadow.camera,{ left:-half*1.5,right:half*1.5,top:half*1.25,bottom:-half }); sun.shadow.camera.updateProjectionMatrix(); sun.castShadow=hot; hemi.intensity=stage===2?.75:1.15; hemi.groundColor.set(hot?'#b98a5c':'#a9b4c8');

      // Kader: motor, dan de waaier, dan de hele gebogen toren.
      let w=.35, h=1.25, at=.8, b=0, zf=1.12, zb=-1.05; if (stage===2) { w=12.7; h=12.2; at=0; b=-14.6; zf=2; zb=-2; }
      else { if (n>.5) h=1.95; if (n>1.5) { w=.75; at=1.5; } if (goalPlan) { const e=Math.min(3.2,want), air=1+.24*smooth(.6,1.3,e)*(1-smooth(1.5,3.2,e)); w=goalPlan.W*air; h=(goalPlan.H+.12)*air; at=goalPlan.at; } /* kleine gokken krijgen lucht, zodat je de piramide ziet groeien */ if (stage===1) b=-1.6; }
      const many=smooth(1,6,n), goal=[w,at,h,b,zf,zb,idle?.92:mix(.80,TURN,many),idle?.10:mix(.07,.035,many)+(stage===1?.16:0)+(stage===2?.05:0)]; frame??=goal.slice(); goal.forEach((v,i)=>{ frame[i]+=(v-frame[i])*(begin||!dt?1:glide(dt,i<3&&v>frame[i]?9:4)); }); const A=frame;
      view.turn=stage===2?.35:A[6]+.02*Math.sin(t*.2); view.tilt=A[7]; view.used=0;
      for (const s of [-1,1]) { view.put(s*A[0],A[1],HUB[2]); view.put(s*A[0]*.5,mix(A[1],A[2],.72),HUB[2]); view.put(s*Math.min(A[0],1),A[3],0); } view.put(0,A[2],HUB[2]); view.put(0,A[3]-.02,A[4]); view.put(0,A[3],A[5]); view.put(0,1.1,A[4]); view.put(0,1.1,A[5]); view.near=Math.max(.05,A[2]*.05); begin=false;
    } };
}
