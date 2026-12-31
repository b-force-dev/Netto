/* Zoveel mogelijk mensen op één motor, op een stoffig exercitieterrein in warm avondlicht. Precies zoveel berijders als de gok: eerst alleen de bestuurder,
   dan een waaier van acrobaten hand in hand, daarna een buigende toren tot boven de wolken en ten slotte een hele planeet vol. Zonder gok staat de motor geparkeerd. */
import * as THREE from 'three';
import { mirror } from '../clay.js';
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
   Rij voor rij boven elkaar, elke rij een boog. Onderaan staan de bogen om de motor heen als een waaier, daarboven worden ze vlakker en smaller. */
const STEP=1.93, GAP=.862, ROWS=100;
const rows=Array.from({ length:ROWS },(_,k)=>{ const bow=k<5?1/(.80+STEP*k+.95):1/(9.45*1.22**(k-4)), W=k<5?1.25/bow:Math.max(4.4,[8.1,7.0,6.2,5.6,5.1,4.8][k-5]||0); return { bow,W,R:1/bow-.95,n:Math.floor(2*W/GAP)+1 }; }); // R: straal bij de voeten; ter hoogte van de handen is de afstand tot de buur altijd GAP
const SLOTS=(()=>{ const L=[]; rows.forEach((r,k)=>{ for (let j=0; j<r.n; j++) { const w=(j-(r.n-1)/2)*GAP; L.push({ k,j,w,m:k+1.75*Math.abs(w/r.W)**1.7+.004*(w>0?1:0) }); } }); L.sort((a,b)=>a.m-b.m); L.forEach((q,i)=>{ q.i=i+2; }); return L; })();
const at=rows.map(()=>[]); SLOTS.forEach(q=>{ at[q.k][q.j]=q; }); // wie staat waar
SLOTS.forEach(q=>{ const up=at[q.k+1]; if (up) { const X=o=>Math.sin(o.w*rows[o.k].bow)*rows[o.k].R, x=Math.sin(q.w*rows[q.k].bow)*(rows[q.k].R+STEP); q.above=up.filter(o=>Math.abs(X(o)-x)<.95).map(o=>o.i); } else q.above=[]; });
const TOP=[]; { let k=0; for (const q of SLOTS) { k=Math.max(k,q.k); TOP.push(k); } }

const LOD=[3,26,72,150], NAMES=['hold','cheer','edge','edge2','drive','pillion']; let geo, built={};
const shape=(name,rang)=>built[name+rang]??=name==='edge2'?mirror(rider('edge',rang)):rider(name,rang);

export function acrobats(root,kit,item) {
  const scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o); scene.fog=null;
  geo??={ bike:machine(),wheel:wheel(),stand:stand(),oak:oak(),house:house() };
  const u=shared(), hold={ value:V() }, hemi=new THREE.HemisphereLight('#dfe3f2','#b98a5c',1.15), sun=new THREE.DirectionalLight('#ffd9a0',3.5), rim=new THREE.DirectionalLight('#ffcf9a',1.1); rim.position.set(6,3,-5); scene.add(hemi,sun,sun.target,rim);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0007; sun.shadow.normalBias=.02; sun.shadow.radius=3; Object.assign(sun.shadow.camera,{ near:1,far:120 });
  const sky=planet(root,u,{ glsl:AIR,soil:SOIL,at:[27,76] });
  // Bomen aan weerszijden van het terrein.
  const L=[]; for (let i=0; i<900&&L.length<230; i++) { const x=(rnd(i*3+1)-.5)*620, z=(rnd(i*5+2)-.5)*620, side=Math.abs(x); if (side<54||rnd(i*7)>(side<74?1:.35)) continue; L.push({ x,z,s:9+7*rnd(i*11),c:['#f4e6b0','#ffeec0','#e8dca0','#f8dca8'][i%4] }); }
  const trees=planted(root,u,hold,geo.oak,L,{ span:620,soft:.2,leaves:3,glsl:AIR,look:TURN,back:.08 }), sheds=planted(root,u,hold,geo.house,[[-70,-120,46],[-74,90,30],[78,-40,38],[84,170,44],[-150,-10,60]].map(([x,z,s],i)=>({ x,z,turn:Math.PI/2+.04*i,s:[s,5.2,10],c:['#fff4dc','#f6e4c4','#fbeed6'][i%3] })),{ span:620,walls:true,glsl:AIR,look:TURN,back:.15 });
  const patch=new THREE.Mesh(new THREE.PlaneGeometry(90,90).rotateX(-Math.PI/2),new THREE.ShadowMaterial({ color:'#3a2010',opacity:.55 })); patch.receiveShadow=true; patch.position.y=.004; patch.renderOrder=1; root.add(patch);

  const skin=polish(), cloth=polish({ roughness:.8 }); shadows(skin);
  const all=kit.group(root), bike=kit.group(all), solid=(g,p=bike)=>{ const m=new THREE.Mesh(g,skin); m.castShadow=m.receiveShadow=true; p.add(m); return m; }; solid(geo.bike); const wheels=AXLES.map(z=>{ const w=solid(geo.wheel); w.position.set(0,WHEEL,z); return w; }), prop=solid(geo.stand);
  // Per houding en per afstand één tekenbeurt; de schaduw komt altijd van de eenvoudigste vorm.
  const CAP=SLOTS.length+2, sets={}, one=new THREE.Matrix4(); for (const name of NAMES) for (let r=0; r<5; r++) sets[name+r]=null;
  const set=(name,r)=>sets[name+r]??=(()=>{ const m=new THREE.InstancedMesh(shape(name,r),cloth,name==='drive'||name==='pillion'?1:[8,40,90,260,CAP][r]); m.receiveShadow=r<4; m.castShadow=r===4; m.frustumCulled=false; m.count=0; all.add(m); return m; })();
  const shade=['hold','cheer','edge','edge2','drive','pillion'].map(n=>{ const g=shape(n,4).clone(), m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false }),n==='drive'||n==='pillion'?1:260), veil=k=>()=>g.setDrawRange(0,k); m.castShadow=true; m.frustumCulled=false; m.onBeforeShadow=veil(Infinity); m.onAfterShadow=veil(0); veil(0)(); all.add(m); return m; });
  const steel=new THREE.MeshStandardMaterial({ color:'#c8c4bc',roughness:.42,metalness:.35 }), bar=new THREE.InstancedMesh(new THREE.CylinderGeometry(.017,.017,GAP*1.03,4,1,true).rotateZ(Math.PI/2).translate(0,-.017,-.01),steel,CAP), strut=new THREE.InstancedMesh(new THREE.CylinderGeometry(.013,.013,1,3,1,true).translate(0,-.5,-.165),steel,CAP); for (const m of [bar,strut]) { m.frustumCulled=false; m.castShadow=true; all.add(m); }

  const touch=AXLES.map(z=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(.30,.62).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#1c0e06',transparent:true,opacity:.75,depthWrite:false })); m.position.set(0,.007,z); m.renderOrder=2; bike.add(m); return m; });
  // Stof achter de wielen.
  const dust=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#e6bd8a',transparent:true,opacity:.20,depthWrite:false }),46); dust.frustumCulled=false; dust.renderOrder=3; root.add(dust);
  const puffs=clouds(root,u,AIR,Array.from({ length:44 },(_,i)=>{ const a=rnd(i*3+2)*tau, r=i<16?3+9*rnd(i*7):16+95*rnd(i*7)**1.4; return [Math.sin(a)*r,-3.4-(i<16?1.2:2+.10*r)*(1+rnd(i*5)),Math.cos(a)*r,(i<16?9:22)*(1+rnd(i*11)),i%4]; })); puffs.soft.value=2.6; puffs.mesh.material.uniforms.origin={ value:V() }; // deze wolken horen bij de toren, niet bij de aarde ver beneden
  const globe=smallPlanet(root,u,SUN); const spot=seats(1500), crowd=['hold','cheer'].map((n,h)=>{ const m=new THREE.InstancedMesh(shape(n,4),cloth,1000); m.frustumCulled=false; root.add(m); return m; });
  const veil=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:{ k:{ value:0 } },vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'uniform float k; void main(){ gl_FragColor=vec4(1.,.965,.91,k); }' })); veil.frustumCulled=false; veil.renderOrder=20; root.add(veil);

  const view=lens(scene,item,{ near:.1,far:9000,room:.93 }), o=new THREE.Object3D(), M=new THREE.Matrix4(), N=new THREE.Matrix4(), Z=V(0,0,1), P=V(), T=V(), q4=new THREE.Quaternion();
  const F=rows.map(()=>({ x:0,y:0,a:0,q:1 })); let want=0, now=0, idle=true, begin=true, calm=1, trip=0, glow, frame=null, seen='';
  // De as van de toren: per rij plek, helling en maat.
  const spine=(K,g,low,bend,t)=>{ const q0=Math.max(low,g**-K), base=Math.max(q0,low>0?.42:0); let x=0, y=HUB[1]*base, a=0, s=0; for (let k=0; k<ROWS; k++) { const q=Math.min(1,Math.max(low,g**(k-K))), d=(k?STEP:.80)*q; s+=d; a=bend*Math.min(1,s*.05)*Math.sin(s*.088-.55+.10*Math.sin(t*.5))*(1+.10*Math.sin(t*.7+s*.05)); x-=Math.sin(a)*d; y+=Math.cos(a)*d; F[k].x=x; F[k].y=y; F[k].a=a; F[k].q=q; } return base; };
  const put=(q,out)=>{ const f=F[q.k], r=rows[q.k], h=q.w*r.bow; T.set(Math.sin(h)*r.R,(Math.cos(h)-1)*r.R,0).applyAxisAngle(Z,f.a).multiplyScalar(f.q); out.x=f.x+T.x; out.y=f.y+T.y; out.a=f.a-h; out.q=f.q; return out; }, S={};

  return { width:7,height:6,dir:[.4,.1,1],look:[0,0,0],halo:'#ffd9a0',
    set(n) { idle=!n; want=n?Math.log10(n):0; if (begin) now=want; },
    update(t,dt) {
      glow??=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; u.time.value=t;
      const e=begin||!dt?1:glide(dt,3.6); now+=(want-now)*e; if (Math.abs(want-now)<.0012) now=want; const none=idle?1:0; calm+=(none-calm)*(begin||!dt?1:glide(dt,4)); if (Math.abs(none-calm)<.004) calm=none;
      const x=idle&&now<.02?0:now, n=now===want?(idle?0:Math.round(10**now)):10**now*(1-calm), stage=x<3.2?0:x<6.3?1:2, white=Math.max(0,1-Math.abs(x-3.2)/.34,1-Math.abs(x-6.3)/.34)*Math.min(1,Math.abs(want-now)*6); veil.material.uniforms.k.value=dt?white:0; veil.visible=veil.material.uniforms.k.value>.01;
      const m=Math.max(0,Math.min(SLOTS.length,Math.ceil(n-1e-6)-2)), top=m?TOP[m-1]:-1, prev=m>1?TOP[Math.max(0,m-1-rows[Math.max(0,top)].n)]:-1, K=Math.max(0,stage?Math.min(ROWS-1,60+30*smooth(3.2,5,x)):top), g=1+.040*smooth(1.95,3.0,x)+.012*smooth(3.0,5,x), low=stage?.07:0, tall=smooth(4,17,K);
      const rang=stage?4:LOD.filter(v=>n>v).length;
      all.visible=stage<2||true; const base=stage===2?1:spine(K,g,low,(.62+.12*smooth(3.2,5,x))*tall,t);

      // Wie staat waar, met welke houding.
      const swing=tall>0&&t>0, id=[m,rang,stage,base.toFixed(3),n.toFixed(2)].join(); if (id!==seen||swing) { const fresh=id!==seen; seen=id; const c={}; for (const k in sets) if (sets[k]) sets[k].count=0; let bars=0; if (stage<2) for (let i=0; i<m; i++) { const q=SLOTS[i]; if (q.k>K+.5) continue; put(q,S); const grow=clamp(n-q.i,0,1), row=at[q.k], L1=row[q.j-1]&&row[q.j-1].i<n, R1=row[q.j+1]&&row[q.j+1].i<n, open=!q.above.some(v=>v<n), name=L1&&!R1?'edge':R1&&!L1?'edge2':open?'cheer':'hold';
          o.position.set(S.x,S.y,HUB[2]); o.rotation.set(0,0,S.a); o.scale.setScalar(S.q*(.25+.75*grow)); o.updateMatrix(); const s=set(name,rang), j=c[name]=(c[name]??-1)+1; if (j<s.instanceMatrix.count) { s.setMatrixAt(j,o.matrix); s.count=j+1; } if (rang<4) { const w=shade[NAMES.indexOf(name)]; w.setMatrixAt(j,o.matrix); w.count=j+1; }
          o.scale.set(S.q*rows[q.k].R*rows[q.k].bow,S.q,S.q); o.updateMatrix(); bar.setMatrixAt(bars,o.matrix); o.scale.x=S.q; o.scale.y=S.q*(q.k?STEP:.80); o.updateMatrix(); strut.setMatrixAt(bars,o.matrix); bars++; }
        bar.count=strut.count=bars; bar.instanceMatrix.needsUpdate=strut.instanceMatrix.needsUpdate=true; bar.visible=strut.visible=bars>0; bar.castShadow=strut.castShadow=n<=330; const lead=n>0?Math.min(1,n):0; for (const [name,i] of [['drive',0],['pillion',1]]) { const s=set(name,rang), k=clamp(n-i,0,1); s.count=k>0?1:0; o.position.set(0,0,0); o.rotation.set(0,0,0); o.scale.setScalar(Math.max(.001,base*k)); o.updateMatrix(); s.setMatrixAt(0,o.matrix); const w=shade[NAMES.indexOf(name)]; w.setMatrixAt(0,o.matrix); w.count=rang<4&&k>0?1:0; }
        NAMES.forEach((name,i)=>{ if (i<4) shade[i].count=rang<4?(c[name]??-1)+1:0; shade[i].visible=shade[i].count>0; shade[i].instanceMatrix.needsUpdate=true; }); for (const k in sets) if (sets[k]) { sets[k].castShadow=k.endsWith('4')&&n<=330; sets[k].visible=sets[k].count>0; sets[k].instanceMatrix.needsUpdate=true; } }

      // Rijden: wielen draaien, het terrein schuift onder de motor door.
      const speed=(1-calm)*3.2; trip+=dt*speed; bike.scale.setScalar(base); for (const w of wheels) w.rotation.x=trip/WHEEL; prop.visible=calm>.5; for (const m of touch) m.visible=!stage; all.position.y=(1-calm)*(stage?.10:.012)*Math.sin(t*(stage?.9:9)); all.rotation.z=calm*.045; const lift=stage===0?0:stage===1?3300*10**((x-3.2)*.62):4e8;
      if (stage===2) { all.position.y=-14.6; all.rotation.y=0; bike.scale.setScalar(3.1); all.scale.setScalar(1); for (const name of ['drive','pillion']) { const s=set(name,4); o.position.set(0,0,0); o.rotation.set(0,0,0); o.scale.setScalar(3.1); o.updateMatrix(); s.setMatrixAt(0,o.matrix); s.instanceMatrix.needsUpdate=true; } }
      hold.value.set(0,0,trip); u.origin.value.set(0,-lift,-trip); trees.see(stage?0:1); sheds.see(stage?0:1); patch.visible=!stage; puffs.see(stage===1?1-smooth(5.4,6.2,x):0); u.cloudy.value=stage===1?.06*(1-smooth(4.5,6,x)):0;

      dust.visible=!stage&&calm<.9&&t>0; if (dust.visible) { for (let i=0; i<46; i++) { const a=(t*.42+rnd(i*3))%1, s=(.25+1.9*a)*(1+.5*rnd(i*7))*base; o.position.set((rnd(i*5)-.5)*(.3+1.4*a)*base,(.10+.75*a*rnd(i*11))*base,(-.95-5.0*a)*base); o.rotation.set(0,TURN,0); o.scale.set(s,s*.7,s); o.updateMatrix(); dust.setMatrixAt(i,o.matrix); } dust.instanceMatrix.needsUpdate=true; dust.material.opacity=.17*(1-calm); }

      globe.visible=stage===2; for (const c of crowd) c.visible=stage===2; if (stage===2) { const big=mix(1.3,1.06,smooth(6.3,9,x)), want2=Math.round(mix(800,1500,smooth(6.3,9,x))), L2=want2===1500?spot:seats(want2); globe.scale.setScalar(10); const key='bol'+want2; if (crowd[0].userData.key!==key) { crowd[0].userData.key=crowd[1].userData.key=key; const k=[0,0]; L2.forEach((d,i)=>{ const h=i%3?0:1; q4.setFromUnitVectors(P.set(0,1,0),d); o.position.copy(d).multiplyScalar(10); o.quaternion.copy(q4); o.rotateY(Math.atan2(d.x,d.z)*.0+(rnd(i)-.5)*.8); o.scale.setScalar(big); o.updateMatrix(); crowd[h].setMatrixAt(k[h]++,o.matrix); }); crowd.forEach((c,h)=>{ c.count=k[h]; c.instanceMatrix.needsUpdate=true; }); } }

      // Licht en schaduw volgen de maat van de waaier.
      const hot=stage===0, half=Math.max(2.2,Math.min(26,2.4+1.15*Math.max(0,top)*1.9)); sun.position.copy(SUN).multiplyScalar(50); sun.target.position.set(0,half*.4,0); sun.position.add(sun.target.position); Object.assign(sun.shadow.camera,{ left:-half*1.5,right:half*1.5,top:half*1.25,bottom:-half }); sun.shadow.camera.updateProjectionMatrix(); sun.castShadow=hot; hemi.intensity=stage===2?.75:1.15; hemi.groundColor.set(hot?'#b98a5c':'#a9b4c8');

      // Kader: motor, dan de waaier, dan de hele gebogen toren.
      let l=-.35, r=.35, h=1.25, b=0, zf=1.12, zb=-1.05; if (stage===2) { l=-12.7; r=12.7; h=12.2; b=-14.6; zf=2; zb=-2; }
      else { zf*=base; zb*=base; if (n>.5) h=1.88*base; if (n>1.5) { l=-.75*base; r=.75*base; } for (let k=0; k<=Math.min(ROWS-1,top); k++) { const f=F[k], row=at[k]; if (stage&&k>K+.5) break; let a=1e9, c=-1e9; for (const q of row) if (q&&q.i<n) { a=Math.min(a,q.w); c=Math.max(c,q.w); } if (a>c) continue; for (const w of [a,c,0]) { put({ k,w:clamp(w,a,c) },S); const up=2.0*S.q, X=S.x-Math.sin(S.a)*up, Y=S.y+Math.cos(S.a)*up; l=Math.min(l,X-.35*S.q,S.x-.35*S.q); r=Math.max(r,X+.35*S.q,S.x+.35*S.q); h=Math.max(h,Y); } } if (stage===1) b=-1.2; }
      const many=smooth(1,6,n), goal=[l,r,h,b,zf,zb,idle?.92:mix(.80,TURN,many),idle?.10:mix(.07,.035,many)+(stage===1?.16:0)+(stage===2?.05:0)]; frame??=goal.slice(); goal.forEach((v,i)=>{ frame[i]+=(v-frame[i])*(begin||!dt?1:glide(dt,4)); }); const A=frame;
      view.turn=stage===2?.35:A[6]+.02*Math.sin(t*.2); view.tilt=A[7]; view.used=0; const w=Math.min(A[1],-A[0]);
      for (const s of [0,1]) { view.put(A[s],mix(A[3],A[2],.62),HUB[2]*base); view.put(A[s]*.55,A[2]*.97,HUB[2]*base); view.put(A[s]*.4,A[3],0); } view.put(0,A[2],HUB[2]*base); view.put(0,A[3]-.02,A[4]); view.put(0,A[3],A[5]); view.put(0,1.1*base,A[4]); view.put(0,1.1*base,A[5]); view.near=Math.max(.05,view.dist*.04); begin=false;
    } };
}
