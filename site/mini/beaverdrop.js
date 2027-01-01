/* Idaho, 1948: bevers in open houten kistjes zweven aan parachutes een stil bergdal in. Precies zoveel als de gok. Eén daalt er vlak voor je neer; bij tientallen hangt het dal vol,
   hoe meer er zijn, hoe meer er ook al met een tak op de oever staan, bij duizenden is het dal een meer en ziet de lucht zwart van de bevers, en daarna is de hele aarde aan de beurt.
   De kijker blijft bijna staan: hoe meer er zijn, hoe verder ze hangen. Zonder gok is de wei leeg en vliegt er ver weg een klein vliegtuig. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { lens } from './optics.js';
import { clouds, planet, shared } from './earthview.js';
import { AIR, SUN, bloom, mountains, planted, spruce, tuft } from './valley.js';
import { seats, smallPlanet } from './smallplanet.js';
import { CLOTH, LAYERS, MIDDLE, builder, drop, hair, plane, stamp, stuff } from './beaver.js';
import { glowTexture } from '../models.js';
import { mason } from './spires.js';

const mix=(a,b,k)=>a+(b-a)*k, ZD=-36, TURN=2.399963, MOST=12000, TEAM=30, mid=z=>.4+8*Math.sin((z-ZD)*.03)-26*smooth(-32,0,z);
const SOIL=`uniform float flood, gloom; float bed(float z){ return .4+8.*sin((z+${-ZD}.)*.03)-26.*smoothstep(-32.,0.,z); }
  vec3 soil(vec2 p,float px){ vec4 a=texture2D(grain,p/860.), b=texture2D(grain,p/64.), c=mix(vec4(.5),texture2D(grain,p/5.3),smoothstep(1.2,.1,px)), d=mix(vec4(.5),texture2D(grain,p/.9),smoothstep(.16,.02,px)); float back=${ZD}.-p.y, x=abs(p.x-bed(p.y)), w=4.6+3.2*(b.r-.5)+min(back,900.)*step(0.,back)*.02;
    w+=flood*smoothstep(0.,10.,back)*(7.+max(back,0.)*.75+30.*(a.g-.5)*smoothstep(0.,60.,back)); w*=smoothstep(2600.,1500.,back);
    vec3 land=mix(hex(106.,142.,64.),hex(172.,182.,96.),a.r*.55+b.r*.45); land=mix(land,hex(196.,186.,122.),smoothstep(.56,.72,b.g*.6+a.g*.4)*.55); vec4 m=texture2D(grain,p/vec2(17.,11.)+.3); land*=(.70+.58*c.g)*(.90+.9*(d.r-.4)*.5)*(.86+.30*m.r); land=mix(land,mix(vec3(.95,.93,.84),mix(vec3(.93,.62,.08),vec3(.42,.40,.86),step(.5,m.b)),step(.45,b.g)),smoothstep(.66,.74,d.g)*smoothstep(.50,.60,m.g)*smoothstep(.5,.1,px)*.8); float wood=smoothstep(.50,.56,a.g+.10*(b.r-.5)+.16*smoothstep(60.,420.,abs(p.x))-.10)*smoothstep(90.,190.,back+abs(p.x)*.6); land=mix(land,mix(hex(42.,72.,46.),hex(74.,102.,58.),b.r*.6+.5*c.r),wood*.85);
    land=mix(land,mix(hex(176.,168.,150.),hex(214.,204.,182.),c.r)*(.8+.4*d.g),smoothstep(w+3.4+px+2.*(c.g-.5),w+1.2,x)*step(.1,w)); land*=1.-.35*gloom;
    float wet=smoothstep(w+.5+px,w-.3,x); if (wet>.01) { vec3 cam=cameraPosition-origin, D=normalize(vec3(p.x,0.,p.y)-cam); float run=time*(.9-.75*min(1.,flood)*step(0.,back)); vec4 r=texture2D(grain,(p+vec2(0.,-run))/vec2(3.1,7.)), s=texture2D(grain,(p+vec2(run*.3,-run*1.4))/vec2(11.,23.)); vec2 k=((r.rg-.5)*.13*smoothstep(.5,.05,px)+(s.rg-.5)*.10*smoothstep(1.6,.2,px)); vec3 q=reflect(D,normalize(vec3(k.x,1.,k.y))); q.y=abs(q.y); vec3 sky=heaven(q,q.y); sky=mix(mix(hex(58.,88.,82.),hex(96.,124.,128.),smoothstep(0.,.07,q.y)),sky,smoothstep(-.06,.42,q.y+.10*(a.r-.5))); float f=.22+.72*pow(1.-clamp(-D.y,0.,1.),4.); vec3 deep=mix(hex(74.,124.,116.),hex(26.,78.,98.),smoothstep(w,w*.4,x)); vec3 wa=mix(deep,sky,f); wa+=vec3(1.,.95,.85)*pow(max(dot(q,SUN),0.),120.)*.8; wa=mix(wa,vec3(.92,.96,.97),smoothstep(.62,.80,r.g*.6+r.b*.3)*smoothstep(-2.,3.,-back)*.10*smoothstep(.5,.1,px)); land=mix(land,wa*(1.-.25*gloom),wet); } return land; }`;

/* ---------- verre bevers ---------- : één plaatje per stuk. */
function crowd(root,u,most) {
  const g=new THREE.InstancedBufferGeometry(), p=new THREE.PlaneGeometry(1,1); g.index=p.index; g.attributes.position=p.attributes.position; g.attributes.uv=p.attributes.uv; const at=new THREE.InstancedBufferAttribute(new Float32Array(most*4),4), tone=new THREE.InstancedBufferAttribute(new Float32Array(most*3),3), c=new THREE.Color(); for (let i=0; i<most; i++) tone.array.set(c.set(CLOTH[i%8]).toArray(),i*3); g.setAttribute('at',at); g.setAttribute('tone',tone); g.instanceCount=0;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ side:THREE.DoubleSide,uniforms:{ ...u,art:{ value:null },tile:{ value:0 } },vertexShader:`attribute vec4 at; attribute vec3 tone; varying vec2 q; varying vec3 c, v; uniform float tile; ${AIR} void main(){ q=uv; c=tone; vec3 f=normalize(vec3(cameraPosition.x-at.x,0.,cameraPosition.z-at.z)), r=vec3(f.z,0.,-f.x), w=at.xyz; float s=.05*sin(time*.85+dot(at.xyz,vec3(1.7,.9,.6))); w+=(r*(position.x-(position.y-.4)*s)+vec3(0.,1.,0.)*position.y)*at.w; v=w-cameraPosition; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader:`varying vec2 q; varying vec3 c, v; uniform sampler2D art; uniform float tile, gloom; ${AIR} void main(){ vec2 z=q; if (tile>.5) { vec2 e=q*vec2(6.,5.); float r=floor(e.y); e.x+=.5*mod(r,2.); vec2 id=floor(e); float h=fract(sin(dot(id,vec2(12.9,78.2))+c.r*50.)*437.5); if (h<.2||length(q-.5)>.5) discard; z=clamp(fract(e)*(1.1+.7*h)-.3*h,0.,1.); } vec4 t=texture2D(art,z,-.6); if (t.a<.42) discard; vec3 k=t.rgb/max(t.a,.01); if (z.y>.455&&abs(k.r-k.b)<.06) k*=c; gl_FragColor=vec4(misty(k*(1.-.34*gloom),v*.8,cameraPosition.y),1.);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; root.add(m); return { mesh:m,at,g };
}

const reach=i=>i>0?Math.sqrt(i)+.42*Math.min(1,i):0, empty=()=>new THREE.BufferGeometry();
let geo;
export function beaverdrop(root,kit,item) {
  const scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o); scene.fog=null; scene.userData.shadows=THREE.PCFSoftShadowMap;
  geo??={ drop:[],plane:plane(),spruce:spruce(),tuft:tuft(9,.30,.17,.0085),bloom:bloom() };
  const u=shared(), hold={ value:V() }; u.flood={ value:0 }; u.gloom={ value:0 };
  const hemi=new THREE.HemisphereLight('#cfe2fb','#a89c80',1.5), sun=new THREE.DirectionalLight('#fff0d6',3.5), rim=new THREE.DirectionalLight('#bcd8ff',.8); rim.position.set(5,3,-6); scene.add(hemi,sun,sun.target,rim); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.035; sun.shadow.radius=4; sun.shadow.intensity=0; Object.assign(sun.shadow.camera,{ left:-2.7,right:2.7,top:2.7,bottom:-2.7,near:1,far:16 }); 
  const sky=planet(root,u,{ glsl:AIR,soil:SOIL,at:[44.8,-115],near:true }), peaks=mountains(root,u,hold,150,66);
  const patch=new THREE.Mesh(new THREE.PlaneGeometry(14,14).rotateX(-Math.PI/2),new THREE.ShadowMaterial({ color:'#1c3420',opacity:.42 })); patch.receiveShadow=true; patch.position.y=.03; patch.renderOrder=1; root.add(patch);

  // Sparren langs de randen van het dal, gras en bloemen aan je voeten.
  const pines=[]; for (let i=0; i<2600&&pines.length<330; i++) { const z=-70-900*rnd(i*3+1)**1.5, x=(rnd(i*5+2)*2-1)*(140-z*.85), e=Math.abs(x-mid(z)); if (e<26-z*.10+30*rnd(i*7)) continue; pines.push({ x,z,s:[8+4*rnd(i*9),13+10*rnd(i*9),8+4*rnd(i*9)],c:rnd(i*11)>.5?'#ffffff':'#d2e2cc' }); }
  const woods=planted(root,u,hold,geo.spruce,pines,{ soft:.25,leaves:1 }), G=36, lawn=[planted(root,u,hold,geo.tuft,Array.from({ length:3000 },(_,i)=>({ x:(rnd(i*3+7)-.5)*G,z:(rnd(i*5+9)-.5)*G,s:[1.3,.55+.6*rnd(i*7),1.3],c:['#ffffff','#eef2c4','#fff2b4','#d8ecc4'][i%4] })),{ span:G,sway:.4,soft:.55,reach:.49,fade:.9 }),
    planted(root,u,hold,geo.bloom,Array.from({ length:420 },(_,i)=>{ const c=i%34, r=.2+1.6*rnd(i*9); return { x:(rnd(c*3+1)-.5)*G+Math.sin(i*2.4)*r,z:(rnd(c*5+2)-.5)*G+Math.cos(i*2.4)*r,s:[.40,.18+.14*rnd(i*7),.40],c:['#ffffff','#f4c22c','#7f8fe6','#e8709a'][c%4] }; }),{ span:G,sway:.3,soft:.6,reach:.49,stem:true })];
  const puffs=clouds(root,u,AIR,Array.from({ length:9 },(_,i)=>[(i-4)*620+260*rnd(i*3),620+240*rnd(i*5),-3300-900*rnd(i*7),520+420*rnd(i*9),i%4])); puffs.mesh.renderOrder=0; puffs.soft.value=2.7;

  // Schaduw over de lucht als het er te veel worden.
  const dusk=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ depthTest:false,depthWrite:false,blending:THREE.CustomBlending,uniforms:{ k:u.gloom },vertexShader:'void main(){ gl_Position=vec4(position.xy,1.,1.); }',fragmentShader:'uniform float k; void main(){ gl_FragColor=vec4(.10,.14,.24,k*.52); }' })); dusk.frustumCulled=false; dusk.renderOrder=-9; root.add(dusk);
  // Zes soorten van dichtbij tot ver, en daarna plaatjes.
  const sway={ value:1 }, still={ value:0 }, stuffed=stuff(u,AIR,sway), UPTO=[1,4,22,90,260,450], one=new THREE.Object3D(), c=new THREE.Color();
  // Hun vormen komen later: zonder gok hangt er nog niemand (zie start en more onderaan).
  const dress=function*(r) { const f=fleet[r]; if (f.done) return; f.done=true; const { whole,fur }=geo.drop[r]??=yield* drop(r), g=whole.clone(), tone=new Float32Array(f.n*3); for (let i=0; i<f.n; i++) tone.set(c.set(CLOTH[i%8]).toArray(),i*3); g.setAttribute('tone',new THREE.InstancedBufferAttribute(tone,3)); f.m.geometry=g; if (f.f) f.f.geometry=fur; };
  const fleet=UPTO.map((n,r)=>{ const m=new THREE.InstancedMesh(empty(),stuffed,n); m.castShadow=m.receiveShadow=true; m.frustumCulled=false; m.visible=false; root.add(m); let f=null; if (LAYERS[r]) { f=new THREE.InstancedMesh(empty(),hair(u,AIR,sway,LAYERS[r],[.034,.034,.030][r]),n*LAYERS[r]); f.receiveShadow=true; f.frustumCulled=false; f.visible=false; root.add(f); } return { m,f,lay:LAYERS[r],n }; });
  const far=crowd(root,u,MOST), swarm=crowd(root,u,900); swarm.mesh.material.uniforms.tile.value=1; swarm.g.instanceCount=0; swarm.mesh.visible=false; swarm.mesh.renderOrder=-0.5;

  // Wie geland is, staat met een tak op de oever. Hun aantal loopt vanaf de eerste bevers rustig op en telt gewoon mee.
  const POST=Array.from({ length:TEAM },(_,i)=>{ const z=-11.5-1.35*i-.8*rnd(i*5), s=i%3===1?-1:1; return [mid(z)+s*(8.6+[0,2.4,5.2,1.2,3.8][i%5]),z,s*-.9+(rnd(i*3)-.5)*1.1+.35]; }), crew=new THREE.InstancedMesh(geo.build||empty(),stuff(u,AIR,still),TEAM), feet=new THREE.InstancedMesh(new THREE.PlaneGeometry(2.3,1.5).rotateX(-Math.PI/2).translate(-.35,.04,-.1),new THREE.MeshBasicMaterial({ map:glowTexture(),color:'#16301a',transparent:true,opacity:.75,depthWrite:false }),TEAM); crew.frustumCulled=feet.frustumCulled=false; feet.renderOrder=1; root.add(feet,crew);
  const flyer=kit.group(root), craft=new THREE.Mesh(geo.plane,mason(u,AIR,'',{ key:'toestel',rough:.5 })); craft.frustumCulled=false; flyer.add(craft);
  const globe=smallPlanet(root,u,SUN,{ land:'mix(hex(74.,116.,62.),hex(176.,160.,104.),smoothstep(.42,.60,n1))' }), veil=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:{ k:{ value:0 } },vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'uniform float k; void main(){ gl_FragColor=vec4(.95,.98,1.,k); }' })); veil.frustumCulled=false; veil.renderOrder=20; root.add(veil);
  const marks=[]; if (item.signs) for (const m of ['×','=','+']) { const g=kit.group(root), q=kit.sign(g,'#54321a',m,0,.21,.375,.30,.035); g.matrixAutoUpdate=false; marks.push(g); }

  let want=0, now=0, idle=true, begin=true, calm=1, rise=1.2, drawn='', E=V(0,2,9), wide=1, globed='';
  const swing=new THREE.Matrix4(), facing=new THREE.Quaternion(), UP=V(0,1,0);
  /* Alles hangt op een vaste plek in het beeld; verder weg betekent kleiner. i = hoeveelste, plek op een ellips. */
  const lay=()=>{ const x=now, n=now===want?(idle?0:Math.round(10**now)):10**now*(idle?1-calm:1), stage=x<6.3?0:1, key=[n.toFixed(3),stage,calm.toFixed(3),rise.toFixed(3),E.x.toFixed(2),E.y.toFixed(2),E.z.toFixed(2),wide.toFixed(2)].join(); if (key===drawn) return; drawn=key;
    const all=Math.min(MOST,n), team=clamp(Math.floor(.62*Math.max(0,n-2)**.5),0,TEAM), m=Math.max(0,Math.ceil(all-1e-6)-team), root1=reach(Math.max(0,all-team-1)), s=smooth(0,1.1,x), Hh=Math.max(1.85,1.95/wide), Wr=Math.max(1.95,1.85*wide)*(.97+.28*smooth(2.1,2.9,x)+.75*smooth(2.8,3.8,x)), cy=rise+1.5, top=cy+Hh*(.97+.12*smooth(2.1,2.9,x)+.25*smooth(2.8,3.8,x)), low=mix(rise+.35,E.y+.08,s), H2=(top-low)/2, Y0=mix(rise+.35+MIDDLE,(top+low)/2,s), q=clamp(Wr/H2,.7,2.5), cx=Math.sqrt(2.05*q), cz=Math.sqrt(2.05/q), k=Math.max(1,(cx*root1+1.1)/Wr,(cz*root1+1.3)/H2);
    const fat=1+1.5*smooth(2.85,3.9,x), rang=stage?4:UPTO.findIndex(v=>m<=v), P=V(); fleet.forEach((f,r)=>{ f.m.visible=!stage&&r===rang&&m>0; if (f.f) f.f.visible=f.m.visible; }); far.mesh.visible=!stage&&rang<0; far.g.instanceCount=0;
    if (!stage) for (let i=0; i<m; i++) { const a=i*TURN-2.65, r=reach(i), grow=clamp(all-team-i,0,1)*(1-calm), f=1+Math.min(1,i)*(.04+.5*rnd(i*13+5))*s, d=k*f, C=Math.cos(a), S=Math.sin(a), box=(1/Math.max(Math.abs(C),Math.abs(S)))**(.7*s)*(1-.10*s), J=i?.65*smooth(8,60,m)+7*smooth(2.45,3.3,x):0; P.set(cx*(r*C*box+J*(rnd(i*17+3)-.5))/k,Y0+cz*(r*S*box+J*(rnd(i*19+4)-.5))/k,0).sub(E).multiplyScalar(d).add(E); const y=Math.max(.22,P.y-MIDDLE);
        if (rang<0) { far.at.array.set([P.x,y+1.5,P.z,3.05*grow*fat],i*4); continue; } one.position.set(P.x,y+(1-grow)*1.5,P.z); one.rotation.set(0,Math.atan2(E.x-P.x,E.z-P.z)+(i?.9*(rnd(i*7+2)-.5):-.30),0); one.scale.setScalar(Math.max(.0001,grow)); one.updateMatrix(); const { m:M,f:F,lay:l }=fleet[rang]; M.setMatrixAt(i,one.matrix); if (F) for (let j=0; j<l; j++) F.setMatrixAt(i*l+j,one.matrix); }
    if (!stage&&rang>=0) { const { m:M,f:F,lay:l }=fleet[rang]; M.count=m; M.instanceMatrix.needsUpdate=true; if (F) { F.count=m*l; F.instanceMatrix.needsUpdate=true; } } else if (!stage) { far.g.instanceCount=m; far.at.needsUpdate=true; }
    // Zwermen achter de zwerm, als de lucht echt vol raakt.
    const thick=smooth(3.5,5.4,x); swarm.mesh.visible=!stage&&thick>.01; if (swarm.mesh.visible) { const N=Math.round(620*thick); for (let i=0; i<N; i++) { const D=1500+900*rnd(i*3), px=(rnd(i*5)*2-1)*Wr*1.5, py=mix(low,top+.4,rnd(i*7)); P.set(px,py,0).sub(E).multiplyScalar(D/9).add(E); swarm.at.array.set([P.x,P.y,P.z,D*.055],i*4); } swarm.g.instanceCount=N; swarm.at.needsUpdate=true; }
    crew.count=feet.count=stage?0:team; for (let i=0; i<team; i++) { const [px,pz,r]=POST[i]; one.position.set(px,0,pz); one.rotation.set(0,0,0); one.scale.setScalar(1.45); one.updateMatrix(); feet.setMatrixAt(i,one.matrix); one.rotation.set(0,r,0); one.updateMatrix(); crew.setMatrixAt(i,one.matrix); } crew.instanceMatrix.needsUpdate=feet.instanceMatrix.needsUpdate=true;
  };
  const view=lens(scene,item,{ near:.3,far:90000,room:.93,after:()=>{ if (view.eye.distanceTo(E)>.02||Math.abs(view.wide-wide)>.01) { E.copy(view.eye); wide=view.wide; if (now<6.3) lay(); } } });
  return { width:5,height:5,dir:[0,0,1],look:[0,0,0],halo:'#d8ecff',
    *start() { for (let r=0; r<fleet.length; r++) if (fleet[r].m.visible) { yield* dress(r); yield; } },
    *more() { for (let r=0; r<fleet.length; r++) { yield* dress(r); yield; } crew.geometry=geo.build??=builder(.06); yield; for (const q of [far,swarm]) q.mesh.material.uniforms.art.value=stamp(); },
    set(n) { if (item.signs) n||=3; idle=!n; want=n?Math.log10(n):0; if (begin) now=want; },
    update(t,dt) {
      const glow=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; u.time.value=t; const quick=begin||!dt, g=k=>quick?1:glide(dt,k); now+=(want-now)*g(3.4); if (Math.abs(want-now)<.0008) now=want; const none=idle?1:0; calm+=(none-calm)*g(3.6); if (Math.abs(none-calm)<.004) calm=none;
      dusk.visible=u.gloom.value>.01&&now<6.3; const x=now, n=idle?0:10**x, stage=x<6.3?0:1; veil.material.uniforms.k.value=dt?Math.max(0,1-Math.abs(x-6.3)/.3)*Math.min(1,Math.abs(want-now)*6):0; veil.visible=veil.material.uniforms.k.value>.01;
      const up=mix(3.5*smooth(.2,1.9,x),1.3,calm), tilt=stage?.06:-.080; rise=up; lay();
      u.flood.value=.22*smooth(280,1500,n)+2.6*smooth(3.1,4,x); u.gloom.value=smooth(2.7,4.3,x); hemi.intensity=1.5-.4*u.gloom.value; sun.intensity=stage?3.3:3.5-1.1*u.gloom.value; sway.value=stage?0:1;
      // De tekens op de kisten schommelen precies zo mee als de shader het de kisten laat doen.
      marks.forEach((g,i)=>{ const M=fleet[1].m; g.visible=fleet[1].m.visible&&i<M.count; if (!g.visible) return; M.getMatrixAt(i,one.matrix); const e=one.matrix.elements, w=e[12]*1.7+e[13]*.9+e[14]*.6, s=.045*Math.sin(t*.85+w)+.018*Math.sin(t*1.9+w*2), f=.035*Math.sin(t*.7+w*1.3); swing.set(1,-s,0,2.4*s, 0,1,0,.05*Math.sin(t*.6+w*.7), 0,-f,1,2.4*f, 0,0,0,1); g.matrix.multiplyMatrices(one.matrix,swing); g.matrixWorldNeedsUpdate=true; });
      // Schaduw alleen als er iets dichtbij hangt.
      const soft=(1-smooth(.35,.95,x))*(1-calm); sun.shadow.intensity=stage?0:soft; patch.visible=sun.shadow.autoUpdate=sun.shadow.intensity>.01; /* de lamp zelf blijft een schaduw houden, anders worden alle shaders opnieuw gemaakt */ sun.target.position.set(.4,rise+1.3,0); sun.position.copy(SUN).multiplyScalar(8).add(sun.target.position);
      u.origin.value.set(0,stage?-4e8:0,0); woods.see(stage?0:1); hold.value.set(E.x*0,0,5); lawn.forEach(q=>q.see(stage?0:1-smooth(1.6,3.4,rise))); peaks.visible=!stage; puffs.see(stage?0:1); flyer.visible=!stage&&x<3.4; const fx=((-34+t*1.5+150)%300)-150+230*smooth(.4,1.2,x); flyer.position.set(fx+60,62,-230); flyer.rotation.set(0,.25,.02*Math.sin(t*.4)); flyer.scale.setScalar(1.1);
      globe.visible=stage===1; sky.near(!stage); if (stage) { globe.scale.setScalar(10); const N=Math.round(mix(130,250,smooth(6.3,9,x))), id='bol'+N; const f=fleet[4]; f.m.visible=true; if (globed!==id||drawn!=='') { globed=id; const S=seats(N,-.16).slice(0,260), z=mix(1.55,1.25,smooth(6.3,9,x)); S.forEach((d,i)=>{ facing.setFromUnitVectors(UP,d); one.position.copy(d).multiplyScalar(10.4+.8*rnd(i*7)); one.quaternion.copy(facing); one.rotateY(6.283*rnd(i*3)); one.scale.setScalar(z); one.updateMatrix(); f.m.setMatrixAt(i,one.matrix); }); f.m.count=S.length; f.m.instanceMatrix.needsUpdate=true; } }
      view.tilt=tilt; view.turn=stage?.08*Math.sin(t*.1):.012*Math.sin(t*.21); view.used=0; if (stage) for (const [a,b] of [[-1,0],[1,0],[0,1],[0,-1]]) view.put(a*15.4,b*15.4,0); else for (const a of item.signs?[-1.62,1.62]:[-1.95,1.95]) { view.put(a,rise+(item.signs?.45:-.35),0); view.put(a,rise+(item.signs?3.2:3.35),0); }
      view.near=stage?1:.3; begin=false;
    } };
}