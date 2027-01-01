/* De meeste tenen van een kat. Een rode kater ligt op een kussen in een zonnig raam, met zijn voorpoten op de vensterbank. Samen hebben ze
   precies zoveel tenen als de gok: een rijtje langs de rand, steeds bredere wantjes over de gevel, en ten slotte een planeet van tenen. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { EDGE, PARTS, SILL, WIDE, gingerCat, limb, mitten, SLEEVE, casts, plush, settle, toeAt } from './gingercat.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { refit } from './narrow.js';
import { HEX, dome, grit, lens, shadows } from './optics.js';

// Eén eenheid is ongeveer dertig centimeter. Het kussen ligt op y = 0, de gevel staat op z = WALL en de straat op y = STREET.
const mix=(a,b,k)=>a+(b-a)*k, WALL=.52, W=1.78, TOP=2.72, STREET=-3.4, OUT=1000, SEEN=2900;
const plaatje=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; };

/* ---------- de gevel ---------- */
const BLUE='#3f7396', TRIM='#fbf1dc';
function facade() {
  return bake((g,{ box,disc,mesh,rod,group })=>{
    const S=shine, plank=(p,c,x,y,z,w,h,d)=>box(p,c,x,y,z,w,h,d), ico=new THREE.IcosahedronGeometry(1,1), low=(p,c,x,y,z,a,b=a,d=a)=>{ const m=mesh(p,ico,c,x,y,z); m.scale.set(a,b,d); return m; }, shutter=(x,y,w,h,s,z=WALL+.07)=>{ const q=group(g,x,y,z); S(plank(q,BLUE,0,0,0,w,h,.07,.015),.18); for (const e of [-1,1]) plank(q,'#4a82a6',e*(w/2-.045),0,.045,.08,h,.035,.01); const n=Math.round(h/.15); for (let i=1; i<n; i++) if (Math.abs(i/n-.5)>.06) plank(q,i%2?'#4a82a6':'#457b9f',0,-h/2+i*h/n,.048,w-.17,.085,.022).rotation.x=.5; for (const e of [-1,1,0]) plank(q,'#4a82a6',0,e*(h/2-.05),.045,w,.09,.035,.01); for (const e of [-1,1]) plank(q,'#2b3440',-s*(w/2-.02),e*h*.32,.06,.10,.05,.03); };
    // Het grote raam: natuurstenen lijst, diepe dagkant en vensterbank.
    for (const s of [-1,1]) { box(g,TRIM,s*(W+.10),(TOP-.17)/2,WALL+.02,.20,TOP+.35,.14,.02); shutter(s*(W+.80),TOP/2-.08,1.12,TOP+.02,s); box(g,'#e9d9b8',s*(W+.01),TOP/2,-.12,.05,TOP+.3,1.25); }
    box(g,TRIM,0,TOP+.12,WALL+.03,W*2+.64,.24,.17,.02); box(g,TRIM,0,TOP+.27,WALL+.07,W*2+.80,.09,.26,.02); box(g,'#e9d9b8',0,TOP+.01,-.12,W*2,.05,1.25);
    S(box(g,'#f0e2c4',0,SILL-.13,(EDGE-1)/2,W*2+.56,.24,EDGE+1,.05),.15); box(g,'#d8c39c',0,SILL-.31,WALL+.20,W*2+.30,.14,.46,.03); for (const s of [-1,1]) box(g,'#d8c39c',s*1.55,SILL-.50,WALL+.16,.20,.34,.34,.05);
    // De kamer erachter: donker en koel, met gordijnen.
    for (const s of [-1,1]) { for (let i=0; i<7; i++) { const x=s*(W-.06-i*.085), c=disc(g,i%2?'#f1e6d2':'#fff7e8',x,1.36+.02*i,-.62-.03*(i%2),.052,2.75-.10*i,.052,10); c.rotation.z=s*(.02+.012*i); } }
    // Twee potten geraniums op de hoeken.
    for (const s of [-1,1]) { const x=s*1.52, z=.12; disc(g,'#c06a43',x,.02,z,.125,.30,.165,20); disc(g,'#cd7950',x,.16,z,.185,.07,.185,20); for (let i=0; i<34; i++) { const a=i*2.4, r=.20*Math.sqrt((i+.5)/34), y=.24+.20*Math.sqrt(1-(i+.5)/36)+.05*rnd(i); const l=low(g,['#4e7d3e','#5f9148','#3f6b36'][i%3],x+Math.sin(a)*r*1.1,y,z+Math.cos(a)*r,.062,.020,.062); l.rotation.set((rnd(i)-.5)*1.4,a,(rnd(i+3)-.5)*1.2); }
      for (let i=0; i<7; i++) { const a=i*2.1+s, r=.05+.13*rnd(i+s+4), X=x+Math.sin(a)*r, Z=z+Math.cos(a)*r, Y=.56+.16*rnd(i+9); rod(g,'#5f9148',[X,.3,Z],[X,Y,Z],.007); for (let k=0; k<7; k++) { const b=k*2.4; low(g,['#e2483d','#f06450','#cf3a35'][k%3],X+Math.sin(b)*.035,Y+.02*Math.cos(k*2),Z+Math.cos(b)*.035,.028); } } }
    // De rest van de straat: ramen, een deur, een dakrand en de buren.
    const pane=(x,y,w,h,z=WALL)=>{ plank(g,TRIM,x,y,z+.02,w+.22,h+.22,.10,.02); plank(g,'#41577a',x,y,z+.075,w,h,.01); plank(g,'#7d9dbd',x-w*.22,y+h*.2,z+.082,w*.4,h*.45,.004); plank(g,TRIM,x,y,z+.09,.06,h,.03); plank(g,TRIM,x,y+h*.12,z+.09,w,.05,.03); plank(g,'#f0e2c4',x,y-h/2-.16,z+.1,w+.4,.1,.28,.02); };
    for (const x of [-4.55,4.55]) { pane(x,1.25,1.0,1.7); for (const s of [-1,1]) shutter(x+s*.87,1.25,.52,1.8,s); } plank(g,'#6f3b2c',4.4,-2.35,WALL+.04,1.2,2.1,.1,.03); plank(g,TRIM,4.4,-1.2,WALL+.05,1.6,.2,.16,.02); for (const s of [-1,1]) plank(g,TRIM,4.4+s*.71,-2.35,WALL+.05,.2,2.1,.16,.02); plank(g,'#f0c14e',4.8,-2.3,WALL+.11,.07,.07,.05,.02); pane(-4.2,-2.0,1.3,1.1); pane(0,-2.0,1.5,1.0); plank(g,'#c9b48c',0,STREET+.18,WALL+.05,13,.4,.14,.02);
    for (const [s,c,d] of [[-1,'#cfe0d8','#b5574a'],[1,'#e79c86','#4f7a5a']]) { const X=s*10.2; plank(g,c,X,1.1,WALL-1.55,7.4,9.0,3); for (const x of [-2.2,0,2.2]) for (const y of [-1.9,1.2,3.9]) { pane(X+x,y,.95,1.4,WALL-.05); for (const e of [-1,1]) plank(g,d,X+x+e*.82,y,WALL,.42,1.5,.06,.01); } plank(g,'#b9603f',X,5.75,WALL-1.2,7.9,.35,3.2,.03); }
    plank(g,TRIM,0,5.05,WALL+.16,13.0,.28,.5,.03); for (let i=0; i<62; i++) disc(g,i%2?'#c96f47':'#b9603f',-6.4+i*.21,5.42,WALL-.1,.105,1.0,.105,8).rotation.x=1.12;
  });
}
// De kamer heeft vast, koel licht: daar komt de zon niet.
const indoors=()=>bake((g,{ box })=>{ box(g,'#39435a',0,1.2,-3.6,7,5,.1); box(g,'#2b3247',0,.02,-3.52,7,.26,.06); box(g,'#232839',0,-.4,-2.2,7,.1,3); for (const s of [-1,1]) box(g,'#2e3649',s*3,1.2,-2.2,.1,5,3); box(g,'#4d3a30',.55,1.75,-3.5,1.1,.9,.06); box(g,'#8d8065',.55,1.75,-3.46,.9,.7,.02); box(g,'#566d66',.55,1.60,-3.445,.9,.4,.02); });
function wallShape() { const s=new THREE.Shape([[-6.5,STREET],[6.5,STREET],[6.5,5.1],[-6.5,5.1]].map(p=>new THREE.Vector2(...p))); s.holes.push(new THREE.Path([[-W,-.2],[-W,TOP],[W,TOP],[W,-.2]].map(p=>new THREE.Vector2(...p)))); return new THREE.ShapeGeometry(s); }
function stucco() {
  const m=new THREE.MeshStandardMaterial({ color:'#edb75c',roughness:.95 });
  m.onBeforeCompile=s=>{ s.uniforms.uGrit={ value:grit() }; s.vertexShader='varying vec2 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position.xy;'); s.fragmentShader='varying vec2 vAt; uniform sampler2D uGrit;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec4 g=texture2D(uGrit,vAt*.11), f=texture2D(uGrit,vAt*.9); diffuseColor.rgb*=.86+.30*g.r+.10*(f.a-.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.62,.36),.35*smoothstep(.55,.72,g.g)); float leaf=smoothstep(.50,.58,texture2D(uGrit,vAt*vec2(.13,.17)+.37).r+.05*(vAt.y-vAt.x*.5)-.10); diffuseColor.rgb*=1.-.26*leaf*smoothstep(-6.,3.,vAt.y);'); };
  shadows(m); m.customProgramCacheKey=()=>'tenenstuc'; return m;
}
const cobbles=()=>plaatje(512,512,(x,w,h)=>{ x.fillStyle='#8d7f73'; x.fillRect(0,0,w,h); for (let j=0; j<12; j++) for (let i=0; i<12; i++) { const X=(i+(j%2)*.5)*w/12, Y=j*h/12, v=rnd(i*7+j*31); x.fillStyle=`hsl(${28+10*v},${14+8*v}%,${58+14*v}%)`; for (const s of [0,-w]) { x.beginPath(); x.roundRect(X+3+s,Y+3,w/12-6,h/12-6,11); x.fill(); } } });
// Het kussen: bol, met een bies en kwastjes.
const FRONT=.40, cushion=()=>bake((g,{ box,ball,rod })=>{ shine(box(g,'#3f7f86',0,-.085,(FRONT-1.42)/2,2.30,.20,FRONT+1.42,.095),.05); for (const [a,b] of [[[-1.12,-.085,FRONT-.005],[1.12,-.085,FRONT-.005]],[[-1.145,-.085,FRONT-.03],[-1.145,-.085,-1.38]],[[1.145,-.085,FRONT-.03],[1.145,-.085,-1.38]]]) rod(g,'#f3d48c',a,b,.018); for (const s of [-1,1]) { ball(g,'#f3d48c',s*1.16,-.085,FRONT+.01,.040); for (let i=0; i<7; i++) rod(g,'#f3d48c',[s*1.16+(i-3)*.007,-.095,FRONT+.02],[s*1.16+(i-3)*.018,-.125,FRONT+.085+.010*Math.sin(i*2)],.008); } });
const SKY=HEX+`uniform float uUp,uT; uniform sampler2D uGrit; float h2(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  vec3 heaven(vec3 d){ float y=d.y; vec3 c=mix(hex(214.,236.,246.),hex(92.,168.,222.),smoothstep(-.05,.55,y)); float az=atan(d.x,-d.z), k=texture2D(uGrit,vec2(az*.22+uT*.0015,y*.55)).r*.65+texture2D(uGrit,vec2(az*.6,y*1.4)).g*.35; c=mix(c,vec3(1.,.985,.96),smoothstep(.50,.68,k)*.85*(1.-uUp));
    vec3 s=mix(hex(66.,132.,204.),hex(26.,54.,124.),smoothstep(-.6,.7,y)); c=mix(c,s,uUp); vec2 q=vec2(az*24.,asin(clamp(y,-1.,1.))*24.), f=floor(q); float r=h2(f); return c+smoothstep(.55,1.,uUp)*step(.72,r)*smoothstep(.09+.05*h2(f+1.),.02,length(fract(q)-vec2(.3+.4*h2(f+7.),.3+.4*h2(f+3.))))*vec3(1.,.97,.88)*.9; }\n`;

let made;
export function manyToes(root,kit,item) {
  const scene=root.parent, { group,mesh,batch }=kit, Q=V(), N=V(), U=V(), X=V();
  made??={ facade:facade(),indoors:indoors(),wall:wallShape(),cushion:cushion() };
  mood(root,{ sky:1.35,skyColor:'#dbeaff',groundColor:'#c99a78',key:2.75,keyColor:'#ffe7bd',rim:.7,rimColor:'#a9cdf5' }); const [,sun,rim]=scene.children.filter(o=>o.isLight); rim.position.set(4,3,-3); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.radius=4; sun.shadow.bias=-.0006; scene.add(sun.target);
  const uUp={ value:0 }, uT={ value:0 }; dome(root,SKY,{ uUp,uT,uGrit:{ value:grit() } });
  const skin=matte({ roughness:.78 }); shadows(skin); const put=(p,g,m=skin,cast=true)=>{ const o=mesh(p,g,m); o.castShadow=cast; o.receiveShadow=true; return o; };
  const street=group(root); put(street,made.facade); mesh(street,made.indoors,new THREE.MeshBasicMaterial({ vertexColors:true })); const wall=mesh(street,made.wall,stucco(),0,0,WALL); wall.receiveShadow=true; const stones=cobbles(); stones.repeat.set(28,45); mesh(street,new THREE.PlaneGeometry(120,200).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:stones,roughness:.95 }),0,STREET,WALL+100);
  // Bougainville over de hoek van het raam.
  const petal=new THREE.PlaneGeometry(1,1,1,2); { const p=petal.attributes.position; for (let i=0; i<p.count; i++) { const y=p.getY(i); p.setXYZ(i,p.getX(i)*(Math.abs(y)<.1?1:.28),y,.12*Math.cos(y*3)); } petal.computeVertexNormals(); }
  const bloom=batch(street,petal,new THREE.MeshStandardMaterial({ side:THREE.DoubleSide,roughness:.8 }),620); bloom.mesh.castShadow=true; bloom.mesh.receiveShadow=true;
  const run=new THREE.CatmullRomCurve3([V(-3.9,STREET,0),V(-3.75,-1,0),V(-3.55,.9,0),V(-3.45,2.2,0),V(-2.9,3.1,0),V(-1.7,3.32,0),V(-.3,3.26,0),V(.9,3.42,0),V(2.0,3.3,0)]);
  bloom.update(620,(o,i)=>{ const t=Math.pow(rnd(i*3+1),.62), q=run.getPointAt(t), w=.10+.36*Math.sin(Math.PI*Math.min(1,.12+t*.86)), a=rnd(i+5)*tau, r=w*Math.sqrt(rnd(i+11)); o.position.set(q.x+Math.sin(a)*r*1.3,q.y+Math.cos(a)*r*.8,WALL+.10+.24*rnd(i+2)*(1-r/w*.6)); o.rotation.set((rnd(i+7)-.5)*1.5,(rnd(i+8)-.5)*1.5,rnd(i+9)*tau); o.scale.setScalar(.10+.075*rnd(i+4)); return i%3?['#d8357e','#e8559a','#c42a70','#f07fb2'][i%4]:['#5d8c46','#48763a'][i%2]; });
  put(root,made.cushion);
  if (item.signs) { for (const [m,x] of [['×',-(W+.80)],['=',W+.80]]) kit.sign(street,'#8fbbd2',m,x,TOP/2+.62,WALL+.135,.5,.04); for (const [m,x] of [['+',-.92],['÷',.92]]) kit.sign(root,'#f3d48c',m,x,.018,.20,.30,.02).rotation.x=-Math.PI/2; }

  /* ---------- de kat ---------- */
  const cat=gingerCat(root,kit,item), uBig={ value:0 }, sleeve=()=>plush({ fluff:.028,grain:170,comb:[0,-.3,.5],layers:6,tint:SLEEVE,rug:{ uBig } });
  const paws=[-1,1].map((side,i)=>{ const L=limb(), fur=sleeve(), coat=new THREE.InstancedMesh(L.g,fur,fur.userData.layers), one=new THREE.Matrix4(); for (let q=0; q<coat.count; q++) coat.setMatrixAt(q,one); coat.frustumCulled=false; coat.receiveShadow=true; root.add(casts(coat)); return { side,i,L,coat,m:0,out:0,key:'',want:mitten(1,side),now:{ a:.135,b:.14,p:2,s:.3,x:side*.235,sock:0 },toes:[] }; });
  const uLayers={ value:5 }, uMany={ value:1 }, down=plush({ fluff:.085,grain:30,comb:[0,-.2,-.2],toes:{ uLayers,uMany } }), SHAPES=PARTS[4](), rows=SHAPES.map((g,k)=>{ const b=batch(root,g,down,[700,800,OUT][k]); b.mesh.receiveShadow=true; casts(b.mesh,()=>uMany.value); return b; });
  /* ---------- de planeet ---------- */
  const globe=group(root), crust=put(globe,(()=>{ const g=new THREE.SphereGeometry(1,64,44), p=g.attributes.position, c=[], a=new THREE.Color('#e9c79d'), b=new THREE.Color('#d39a62'), q=new THREE.Color(); for (let i=0; i<p.count; i++) { q.copy(a).lerp(b,.5+.5*Math.sin(Math.acos(p.getY(i))*26)); c.push(q.r,q.g,q.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(new Float32Array(p.count),1)); return g; })(),skin,false), field=batch(globe,SHAPES[2],skin,SEEN); field.mesh.receiveShadow=true;

  const see=lens(scene,item,{ near:.1,far:400,room:.95 }); let aim=()=>{}, n=0, first=true, was=null, span=0, laid=-1; refit(scene,see,()=>aim()); const s={ l:0,on:0,a:.12,low:0 };
  const B=new THREE.Matrix4(), M=new THREE.Matrix4(), pose=(o,p,nn,uu,size)=>{ U.copy(uu).addScaledVector(nn,-uu.dot(nn)).normalize(); X.crossVectors(nn,U); B.makeBasis(X,nn,U); o.quaternion.setFromRotationMatrix(B); o.position.copy(p); o.scale.setScalar(size); };
  return { width:4,height:4,dir:[0,.2,1],look:[0,1,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), k=glide(dt,5); if (n) { s.l+=(lg-s.l)*(s.on<.02?1:k); if (Math.abs(lg-s.l)<.0015) s.l=lg; } s.on+=((n?1:0)-s.on)*glide(dt,6); if (Math.abs((n?1:0)-s.on)<.004) s.on=n?1:0;
      const l=s.l, count=n?(l===lg?n:Math.max(1,Math.round(10**l))):0, far=count>OUT; uT.value=t;
      if (far!==was) { was=far; street.visible=!far; globe.visible=far; for (const p of paws) p.coat.visible=false; rows.forEach(b=>{ b.mesh.visible=false; }); }
      cat.move(t,s.on*(far?.55:.62+.38*Math.sin(Math.min(1,Math.max(-1,Math.sin(t*.42+1.2)*2.2))*1.57)),s.on*smooth(1.0,2.6,l));
      if (far) { cat.thin(count>6000); cat.fold.visible=true; cat.fold.scale.setScalar(1); planet(count,l,t); return; }
      paws.forEach(p=>{ const m=Math.floor((count+1-p.i)/2); if (m!==p.m) { p.m=m; if (m) { p.want=mitten(m,p.side); } p.toes.length=Math.min(p.toes.length,m); for (let j=0; j<m; j++) { const q=p.toes[j], w=p.want.T[j]; if (q) q.w=w; else p.toes.push({ f:w.f*1.05,A:w.A,B:w.B,k:w.k,z:0,w }); } } });
      const quick=count>300?1:glide(dt,8), list=[]; settle(); let a=.12, low=0; for (const p of paws) if (p.m) { a=Math.max(a,p.want.a); low=Math.max(low,p.want.s+p.want.b); }
      s.a+=(a-s.a)*glide(dt,6); if (Math.abs(a-s.a)<.002) s.a=a; s.low+=(low-s.low)*glide(dt,6); if (Math.abs(low-s.low)<.002) s.low=low;
      for (const p of paws) {
        const o=p.m?1:0; p.out+=(o-p.out)*glide(dt,6); if (Math.abs(o-p.out)<.004) p.out=o; for (const q of ['a','b','p','s','x','sock']) { p.now[q]+=(p.want[q]-p.now[q])*quick; if (Math.abs(p.want[q]-p.now[q])<.0008) p.now[q]=p.want[q]; }
        const on=p.out>.03; p.coat.visible=on; if (!on) continue; const N1={ ...p.now,s:mix(.20,p.now.s,p.out),x:mix(p.side*.205,p.now.x,p.out) }, key=[N1.a,N1.b,N1.p,N1.s,N1.x].map(q=>q.toFixed(4)).join(); if (key!==p.key) { p.key=key; p.L.lay(N1,p.side); }
        p.toes.forEach((q,j)=>{ for (const e of ['f','A','B']) q[e]+=(q.w[e]-q[e])*quick; q.k=q.w.k; q.z+=(1-q.z)*quick; if (q.z>.995) q.z=1; list.push(N1,q,j); });
      }
      const tuck=1-Math.max(...paws.map(p=>p.out)); cat.fold.visible=tuck>.05; cat.fold.scale.setScalar(.4+.6*tuck);
      // Hoe meer tenen, hoe eenvoudiger de vorm; op die afstand zie je dat niet.
      const N0=list.length/3, level=N0<=130?0:N0<=400?1:2, hairs=N0<=40?5:N0<=64?4:N0<=130?2:N0<=180?2:1; uLayers.value=hairs; uMany.value=Math.max(1,N0);
      rows.forEach((b,i)=>{ if (!i) cat.thin(N0>60); b.mesh.visible=i===level&&N0>0; if (b.mesh.visible) b.update(N0*hairs,(o,i)=>{ if (i<N0) { const j=i*3; toeAt(o,list[j+1],list[j],N0<200?.006*Math.max(0,Math.sin(t*1.5-list[j+2]*.55)):0,WIDE*mix(1.24,1.36,uBig.value)*list[j+1].z); o.updateMatrix(); return i<N0&&list[j+1].k%3===2?'#f2b069':'#ffffff'; } else { b.mesh.getMatrixAt(i%N0,M); M.decompose(o.position,o.quaternion,o.scale); return list[(i%N0)*3+1].k%3===2?'#f2b069':'#ffffff'; } }); });
      const grow=smooth(.5,1.5,s.a); uBig.value=smooth(.35,1.5,s.a); light(Math.max(1.9,2.1*s.a+1.0),mix(.62,-.35,grow));
      aim=()=>{ see.used=0; const slim=smooth(1.05,.70,see.wide), strip=smooth(.45,.25,see.wide), drop=Math.max(0,s.low-1.15); see.turn=mix(.13,.03,Math.max(grow,slim*.4))+.012*Math.sin(t*.13); see.tilt=mix(mix(.20,.31,s.on),.13,grow); see.far=200; const w=mix(Math.max(.95-.08*slim,2*s.a+.30),Math.max(.56,1.25*s.a+.14),strip), lo=-Math.max(.24,drop+.34), top=1.72; for (const x of [-w,w]) { see.put(x,lo,mix(mix(.55,.95,s.on),EDGE+.12,Math.min(1,drop*4))); see.put(x*mix(.86,1,grow),mix(1.0,.2,grow),.5); } const e=mix(.5,.42,strip); see.put(-e,top,.33); see.put(e,top,.33); };
      aim();
    }};
  function light(r,y) { if (Math.abs(r/span-1)<.03) return; span=r; sun.target.position.set(0,y,.2); sun.position.set(-.85*r,y+1.25*r,.2+1.45*r); Object.assign(sun.shadow.camera,{ left:-r,right:r,top:r,bottom:-r,near:.05,far:r*5 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias=.006*r; sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); }
  function planet(count,l,t) {
    // Tot ruim vijfduizend klopt het aantal nog precies; daarna worden de tenen mee groter, want meer past er niet in beeld.
    const m=Math.min(count,5600), size=WIDE*(count<=m?1:1+1.15*smooth(3.75,8.6,l)), Rp=Math.sqrt(m*size*size*1.02/(4*Math.PI)); globe.position.y=-Rp-.045; crust.scale.setScalar(Rp); uUp.value=smooth(3.7,8.2,l);
    // Ringen van tenen om de bol, als de rijen op een wantje. De kat zit op de noordpool.
    if (Math.abs(laid-count)>.4) { laid=count; const R=Math.max(3,Math.round(Math.PI*Rp/(size*1.05))), TABBY=['#f0a862','#e0904a'], part=[], L=[]; let sum=0; for (let j=0; j<R; j++) { const h=(j+.5)/R*Math.PI; part.push(Math.sin(h)); sum+=Math.sin(h); } let left=m, rest=sum;
      part.forEach((w,j)=>{ const c=j===R-1?left:Math.round(left*w/rest); left-=c; rest-=w; const h=(j+.5)/R*Math.PI; for (let i=0; i<c; i++) { const a=(i+(j%2)*.5)/c*tau; N.set(Math.sin(a)*Math.sin(h),Math.cos(h),Math.cos(a)*Math.sin(h)); if (N.z*.95+N.y*.30<.02||N.y>.2&&Math.hypot(N.x,N.z)*Rp<.75) continue; L.push(N.x,N.y,N.z); } });
      field.update(L.length/3,(o,i)=>{ N.set(L[i*3],L[i*3+1],L[i*3+2]); pose(o,Q.copy(N).multiplyScalar(Rp+size*.12),N,U.set(0,-1,0).addScaledVector(N,.22).clone(),size*1.22); return TABBY[Math.floor(Math.acos(Math.max(-1,Math.min(1,N.y)))/Math.PI*R+.5)%7]||'#ffffff'; }); }
    light(Math.max(3,Rp*1.25),-Rp*.75);
    aim=()=>{ see.used=0; see.turn=.05+.02*Math.sin(t*.11); see.tilt=mix(.20,.30,smooth(3.6,4.6,l)); see.far=900; for (const [x,y,z] of [[-Rp,-Rp-.15,0],[Rp,-Rp-.15,0],[0,-2*Rp-.2,.3*Rp],[0,-Rp-.15,Rp],[0,1.8,0],[-1,1.1,0],[1,1.1,0]]) see.put(x*1.03,y,z); };
    aim();
  }
}
manyToes.pieces=PARTS;