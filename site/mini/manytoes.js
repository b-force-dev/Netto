/* De meeste tenen van een kat. Een zelfvoldane ragdoll ligt op een kussen in een zonnig raam en steekt zijn poten naar ons uit,
   met samen precies zoveel tenen als de gok. Eén teen gaat deftig omhoog, daarna wanten, bloemkolen, een gevel vol, en ten slotte een planeet van tenen. */
import * as THREE from 'three';
import { noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { coat, pelt } from './fur.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { refit } from './narrow.js';
import { HEX, dome, grit, lens, shadows } from './optics.js';
import { WIDE, ragdoll, sole } from './ragdoll.js';

// Eén eenheid is ongeveer dertig centimeter. Het kussen ligt op y = 0, de gevel staat op z = WALL en de straat op y = STREET.
const mix=(a,b,k)=>a+(b-a)*k, WALL=.52, W=1.78, TOP=2.72, STREET=-3.4, OUT=3.4, MOST=2600, SEEN=2700;
const plaatje=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; };

/* ---------- de gevel ---------- */
const BLUE='#3f7396', TRIM='#fbf1dc';
function facade() {
  return bake((g,{ box,disc,mesh,rod,group })=>{
    const S=shine, plank=(p,c,x,y,z,w,h,d)=>box(p,c,x,y,z,w,h,d), ico=new THREE.IcosahedronGeometry(1,1), low=(p,c,x,y,z,a,b=a,d=a)=>{ const m=mesh(p,ico,c,x,y,z); m.scale.set(a,b,d); return m; }, shutter=(x,y,w,h,s,z=WALL+.07)=>{ const q=group(g,x,y,z); S(plank(q,BLUE,0,0,0,w,h,.07,.015),.18); for (const e of [-1,1]) plank(q,'#4a82a6',e*(w/2-.045),0,.045,.08,h,.035,.01); const n=Math.round(h/.15); for (let i=1; i<n; i++) if (Math.abs(i/n-.5)>.06) plank(q,i%2?'#4a82a6':'#457b9f',0,-h/2+i*h/n,.048,w-.17,.085,.022).rotation.x=.5; for (const e of [-1,1,0]) plank(q,'#4a82a6',0,e*(h/2-.05),.045,w,.09,.035,.01); for (const e of [-1,1]) plank(q,'#2b3440',-s*(w/2-.02),e*h*.32,.06,.10,.05,.03); };
    // Het grote raam: natuurstenen lijst, diepe dagkant en vensterbank.
    for (const s of [-1,1]) { box(g,TRIM,s*(W+.10),(TOP-.17)/2,WALL+.02,.20,TOP+.35,.14,.02); shutter(s*(W+.80),TOP/2-.08,1.12,TOP+.02,s); box(g,'#e9d9b8',s*(W+.01),TOP/2,-.12,.05,TOP+.3,1.25); }
    box(g,TRIM,0,TOP+.12,WALL+.03,W*2+.64,.24,.17,.02); box(g,TRIM,0,TOP+.27,WALL+.07,W*2+.80,.09,.26,.02); box(g,'#e9d9b8',0,TOP+.01,-.12,W*2,.05,1.25);
    S(box(g,'#f0e2c4',0,-.27,-.10,W*2+.56,.20,1.78,.03),.15); box(g,'#d8c39c',0,-.42,WALL+.08,W*2+.36,.12,.22,.02);
    // De kamer erachter: donker en koel, met gordijnen.
    for (const s of [-1,1]) { for (let i=0; i<7; i++) { const x=s*(W-.06-i*.085), c=disc(g,i%2?'#f1e6d2':'#fff7e8',x,1.36+.02*i,-.62-.03*(i%2),.052,2.75-.10*i,.052,10); c.rotation.z=s*(.02+.012*i); } }
    // Twee potten geraniums op de hoeken.
    for (const s of [-1,1]) { const x=s*1.52, z=.12; disc(g,'#c06a43',x,-.02,z,.125,.30,.165,20); disc(g,'#cd7950',x,.13,z,.185,.07,.185,20); for (let i=0; i<34; i++) { const a=i*2.4, r=.20*Math.sqrt((i+.5)/34), y=.24+.20*Math.sqrt(1-(i+.5)/36)+.05*rnd(i); const l=low(g,['#4e7d3e','#5f9148','#3f6b36'][i%3],x+Math.sin(a)*r*1.1,y,z+Math.cos(a)*r,.062,.020,.062); l.rotation.set((rnd(i)-.5)*1.4,a,(rnd(i+3)-.5)*1.2); }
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
const cushion=()=>bake((g,{ box,ball,rod })=>{ const m=box(g,'#b8405a',0,-.085,-.33,2.72,.19,2.12,.09); shine(m,.05); for (const y of [-.085]) for (const [a,b] of [[[-1.33,y,.725],[1.33,y,.725]],[[-1.355,y,.70],[-1.355,y,-1.35]],[[1.355,y,.70],[1.355,y,-1.35]]]) rod(g,'#f0c25a',a,b,.022); for (const s of [-1,1]) { ball(g,'#f0c25a',s*1.37,-.085,.74,.045); for (let i=0; i<7; i++) rod(g,'#f0c25a',[s*1.37+(i-3)*.008,-.10,.75],[s*1.37+(i-3)*.022,-.163,.815+.012*Math.sin(i*2)],.009); } });
const SKY=HEX+`uniform float uUp,uT; uniform sampler2D uGrit; float h2(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  vec3 heaven(vec3 d){ float y=d.y; vec3 c=mix(hex(214.,236.,246.),hex(92.,168.,222.),smoothstep(-.05,.55,y)); float az=atan(d.x,-d.z), k=texture2D(uGrit,vec2(az*.22+uT*.0015,y*.55)).r*.65+texture2D(uGrit,vec2(az*.6,y*1.4)).g*.35; c=mix(c,vec3(1.,.985,.96),smoothstep(.50,.68,k)*.85*(1.-uUp));
    vec3 s=mix(hex(66.,132.,204.),hex(26.,54.,124.),smoothstep(-.6,.7,y)); c=mix(c,s,uUp); vec2 q=vec2(az*24.,asin(clamp(y,-1.,1.))*24.), f=floor(q); float r=h2(f); return c+smoothstep(.55,1.,uUp)*step(.72,r)*smoothstep(.09+.05*h2(f+1.),.02,length(fract(q)-vec2(.3+.4*h2(f+7.),.3+.4*h2(f+3.))))*vec3(1.,.97,.88)*.9; }\n`;

let made;
export function manyToes(root,kit,item) {
  const scene=root.parent, { group,mesh,batch }=kit, Q=V(), N=V(), U=V(), X=V(), B=new THREE.Matrix4(), up=V(0,1,0);
  made??={ cat:ragdoll(),facade:facade(),indoors:indoors(),wall:wallShape(),cushion:cushion() };
  mood(root,{ sky:1.35,skyColor:'#dbeaff',groundColor:'#c99a78',key:3.0,keyColor:'#ffe7bd',rim:.7,rimColor:'#a9cdf5' }); const [,sun,rim]=scene.children.filter(o=>o.isLight); rim.position.set(4,3,-3); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.radius=4; sun.shadow.bias=-.0006; scene.add(sun.target);
  const uUp={ value:0 }, uT={ value:0 }; dome(root,SKY,{ uUp,uT,uGrit:{ value:grit() } });
  const skin=matte({ roughness:.78 }); shadows(skin); const put=(p,g,m=skin,cast=true)=>{ const o=mesh(p,g,m); o.castShadow=cast; o.receiveShadow=true; return o; };
  const street=group(root); put(street,made.facade); mesh(street,made.indoors,new THREE.MeshBasicMaterial({ vertexColors:true })); const wall=mesh(street,made.wall,stucco(),0,0,WALL); wall.receiveShadow=true; const stones=cobbles(); stones.repeat.set(14,9); mesh(street,new THREE.PlaneGeometry(60,40).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:stones,roughness:.95 }),0,STREET,WALL+20);
  // Bougainville over de hoek van het raam.
  const petal=new THREE.PlaneGeometry(1,1,1,2); { const p=petal.attributes.position; for (let i=0; i<p.count; i++) { const y=p.getY(i); p.setXYZ(i,p.getX(i)*(Math.abs(y)<.1?1:.28),y,.12*Math.cos(y*3)); } petal.computeVertexNormals(); }
  const bloom=batch(street,petal,new THREE.MeshStandardMaterial({ side:THREE.DoubleSide,roughness:.8 }),620); bloom.mesh.castShadow=true; bloom.mesh.receiveShadow=true;
  const run=new THREE.CatmullRomCurve3([V(-3.9,STREET,0),V(-3.75,-1,0),V(-3.55,.9,0),V(-3.45,2.2,0),V(-2.9,3.1,0),V(-1.7,3.32,0),V(-.3,3.26,0),V(.9,3.42,0),V(2.0,3.3,0)]);
  bloom.update(620,(o,i)=>{ const t=Math.pow(rnd(i*3+1),.62), q=run.getPointAt(t), w=.10+.36*Math.sin(Math.PI*Math.min(1,.12+t*.86)), a=rnd(i+5)*tau, r=w*Math.sqrt(rnd(i+11)); o.position.set(q.x+Math.sin(a)*r*1.3,q.y+Math.cos(a)*r*.8,WALL+.10+.24*rnd(i+2)*(1-r/w*.6)); o.rotation.set((rnd(i+7)-.5)*1.5,(rnd(i+8)-.5)*1.5,rnd(i+9)*tau); o.scale.setScalar(.10+.075*rnd(i+4)); return i%3?['#d8357e','#e8559a','#c42a70','#f07fb2'][i%4]:['#5d8c46','#48763a'][i%2]; });
  put(root,made.cushion);
  if (item.signs) { for (const [m,x] of [['×',-(W+.80)],['=',W+.80]]) kit.sign(street,'#8fbbd2',m,x,TOP/2+.62,WALL+.135,.5,.04); for (const [m,x] of [['+',-.98],['÷',.98]]) kit.sign(root,'#f0c25a',m,x,.012,.34,.34,.02).rotation.x=-Math.PI/2; }

  /* ---------- de kat ---------- */
  const C=made.cat, pet=group(root), fur=o=>{ const m=pelt({ grain:[95,38,95],comb:[0,-.8,-.25],layers:6,...o }); shadows(m); return m; }, bare=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false }); shadows(bare);
  const coats=[], furry=(p,g,o)=>{ const c=coat(p,g,fur(o)); coats.push([c,c.count]); c.receiveShadow=true; const s=mesh(p,g,bare); s.castShadow=true; return c; };
  const torso=group(pet); furry(torso,C.body,{ fluff:.055 }); const swish=group(pet,.62,.16,-1.05); furry(swish,C.tail,{ fluff:.075,layers:7 });
  const skull=group(pet,0,1.16,.42); skull.scale.setScalar(1.42); furry(skull,C.head,{ fluff:.024,grain:[120,85,60],comb:[0,-.25,-.6],layers:7 }); const eyes=mesh(skull,C.face,skin), lids=mesh(skull,C.lids,skin);
  const hide=fur({ fluff:.09,grain:[13,13,13],comb:[0,0,-.3],layers:5 }), sleeve=fur({ fluff:.30,grain:[9,5,9],comb:[0,.10,.0],layers:5 });
  // Vier poten: twee voor, twee achter. Elk met een been, een want, een zool en tenen.
  const SHOULDER=[[.36,.34,.20],[-.36,.34,.20],[.66,.30,-.35],[-.66,.30,-.35]], paws=SHOULDER.map((s,i)=>{ const g=group(pet), fist=group(g), hand=coat(fist,C.mitten,hide), shade=mesh(fist,C.mitten,bare), limb=group(pet), arm=coat(limb,C.leg,sleeve), dark=mesh(limb,C.leg,bare), pad=mesh(g,C.pad,skin); hand.receiveShadow=true; shade.castShadow=dark.castShadow=true; arm.receiveShadow=pad.receiveShadow=true; return { i,from:V(...s),side:i%2?-1:1,g,fist,limb,arm,dark,pad,m:0,now:{ a:.17,b:.1,pad:.09 },out:0,want:sole(0),toes:[],spot:V() }; });
  // Haartjes op de tenen: fijne strepen vanuit het kussentje.
  const fuzz=matte({ roughness:.85 }), plain=fuzz.onBeforeCompile; fuzz.onBeforeCompile=sh=>{ plain(sh); sh.uniforms.uGrit={ value:grit() }; sh.vertexShader='varying vec3 vToe;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvToe=position+vec3(0.,0.,float(gl_InstanceID)*.37);'); sh.fragmentShader='varying vec3 vToe; uniform sampler2D uGrit;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat hair=texture2D(uGrit,vec2(atan(vToe.x,vToe.y)*1.9,length(vToe.xy)*.35+vToe.z*.2)).a*.6+texture2D(uGrit,vec2(atan(vToe.x,vToe.y)*.9,vToe.z*.3)).r*.4; diffuseColor.rgb*=mix(.72+.56*hair,1.,vGloss>.05?1.:0.);'); }; shadows(fuzz); fuzz.customProgramCacheKey=()=>'tenen';
  const toes=C.toes.map((g,k)=>{ const b=batch(pet,g,fuzz,[120,900,MOST][k]); b.mesh.castShadow=!k; b.mesh.receiveShadow=true; return b; });
  /* ---------- de planeet ---------- */
  const globe=group(root), crust=put(globe,(()=>{ const g=new THREE.SphereGeometry(1,64,44); g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.62),3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count),1)); return g; })(),skin,false), field=batch(globe,C.toes[2],skin,SEEN), isles=batch(globe,C.pad,skin,26); field.mesh.receiveShadow=isles.mesh.receiveShadow=true;
  const ISLES=Array.from({ length:26 },(_,i)=>{ const y=1-2*(i+.5)/26, a=i*2.39996+.5, r=Math.sqrt(1-y*y); return { d:V(Math.sin(a)*r,y,Math.cos(a)*r),s:.105+.05*rnd(i) }; }).filter(o=>o.d.y<.82&&o.d.z>-.35);

  const see=lens(scene,item,{ near:.1,far:400,room:.95 }); let aim=()=>{}, n=0, first=true, was=null, span=0, laid=-1; refit(scene,see,()=>aim()); const s={ l:0,on:0,A:.2,raise:0,N:0 };
  const pose=(o,p,nn,uu,size,tall=1)=>{ U.copy(uu).addScaledVector(nn,-uu.dot(nn)).normalize(); X.crossVectors(U,nn); B.makeBasis(X,U,nn); o.quaternion.setFromRotationMatrix(B); o.position.copy(p); o.scale.set(size,size*tall,size); };
  return { width:4,height:4,dir:[0,.2,1],look:[0,1,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), k=glide(dt,5); if (n) { s.l+=(lg-s.l)*(s.on<.02?1:k); if (Math.abs(lg-s.l)<.0015) s.l=lg; } s.on+=((n?1:0)-s.on)*glide(dt,6); if (Math.abs((n?1:0)-s.on)<.004) s.on=n?1:0;
      const l=s.l, far=n>0&&l>OUT, count=n?(l===lg?n:Math.max(1,Math.round(10**l))):0; uT.value=t;
      if (far!==was) { was=far; street.visible=!far; globe.visible=far; for (const p of paws) p.g.visible=p.limb.visible=!far; toes.forEach(b=>{ b.mesh.visible=!far; }); for (const [c,m] of coats) c.count=far?3:m; }
      // Kop, staart en adem: heel tevreden.
      torso.scale.set(1+.006*Math.sin(t*1.7),1+.012*Math.sin(t*1.7),1); swish.rotation.set(.05*Math.sin(t*.8),.10*Math.sin(t*.6),.10*Math.sin(t*.8+1)); s.raise+=((n===1?1:0)-s.raise)*k; if (Math.abs((n===1?1:0)-s.raise)<.003) s.raise=n===1?1:0;
      skull.rotation.set(-.05-.05*s.raise+.015*Math.sin(t*.7),.06*Math.sin(t*.37)+.10*s.raise,-.07*s.raise+.03*Math.sin(t*.5)); skull.position.y=1.16+.008*Math.sin(t*1.7); 
      if (far) { planet(count,l,t); return; }
      const N0=Math.min(count,MOST); if (N0!==s.N) { s.N=N0; paws.forEach(p=>{ const m=Math.floor((N0+3-p.i)/4); if (m===p.m) return; p.m=m; if (m) { p.want=sole(m); p.want.T.forEach((q,j)=>{ const o=p.toes[j]??={ p:V(...q.p),n:V(...q.n),u:V(...q.u),s:0 }; o.tp=V(...q.p); o.tn=V(...q.n); o.tu=V(...q.u); }); } }); }
      const quick=N0>600?1:glide(dt,9); for (const [c,m] of coats) c.count=N0>400?3:m; let A=.2; for (const p of paws) A=Math.max(A,p.m?p.want.a+WIDE*.42:0); s.A+=(A-s.A)*glide(dt,7); if (Math.abs(A-s.A)<.002) s.A=A; const R=s.A, grow=smooth(.31,.62,R), level=N0<=120?0:N0<=900?1:2, lift=Math.max(0,2.02*R-3.25), list=[];
      for (const p of paws) {
        const o=p.m?1:0; p.out+=(o-p.out)*glide(dt,7); if (Math.abs(o-p.out)<.004) p.out=o; for (const q of ['a','b','pad']) { p.now[q]+=(p.want[q]-p.now[q])*quick; if (Math.abs(p.want[q]-p.now[q])<.001) p.now[q]=p.want[q]; }
        const hind=p.i>1, e=p.out, on=e>.01; p.g.visible=p.limb.visible=on; p.toes.length=Math.max(p.m,on?0:0); if (!on) { p.toes.length=0; continue; }
        // Klein: netjes naast elkaar op het kussen. Groot: de voorpoten zakken onder het raam, de achterpoten wijken naar buiten.
        const a=p.now.a+.06, small=hind?[p.side*Math.max(.97,R*.7+.72),Math.max(.215,a*.95),.78]:[p.side*Math.max(.36,a*1.06),Math.max(.20,a*.90),1.00], big=hind?[p.side*2.17*R,.80*R+lift,WALL+.16+R]:[p.side*1.02*R,-.90*R+lift,WALL+.18+R];
        p.spot.set(mix(small[0],big[0],grow),mix(small[1],big[1],grow),mix(small[2],big[2],grow)); if (!p.i&&s.raise) p.spot.lerp(Q.set(1.02,1.12,.80),s.raise); Q.copy(p.from).add(X.set(0,-.12,.12)); p.spot.lerpVectors(Q,p.spot,.15+.85*e); p.spot.y+=.006*Math.sin(t*1.7+p.i);
        p.g.position.copy(p.spot); p.g.rotation.set(-.10*(1-grow)-.06*s.raise*(p.i?0:1)+(grow>.5?.10*(hind?-1:1):0),p.side*(hind?.16:.05)*(1-grow)-p.side*.14*grow+.02*Math.sin(t*.9+p.i*2),-p.side*(hind?.10:.03)*(1-grow),'YXZ'); p.g.scale.setScalar(.3+.7*e);
        p.fist.scale.set(p.now.a*.91,p.now.a*.91,p.now.b*.91); p.pad.scale.set(p.now.pad,p.now.pad,p.now.pad*.42); p.pad.position.set(0,p.m<10?-.030:0,p.now.b*.985);
        // Het been: van de schouder naar de achterkant van de want.
        Q.set(0,0,-p.now.b*.55).applyQuaternion(p.g.quaternion).add(p.spot).sub(p.from); const len=Q.length(); p.limb.position.copy(p.from); p.limb.quaternion.setFromUnitVectors(up,Q.normalize()); const thick=Math.min(.42,.135+.20*Math.max(0,R-.25)); p.arm.scale.set(thick,len,thick); p.dark.scale.copy(p.arm.scale);
        p.g.updateMatrix(); p.toes.forEach((q,j)=>{ q.p.lerp(q.tp,quick); q.n.lerp(q.tn,quick).normalize(); q.u.lerp(q.tu,quick); q.s+=(1-q.s)*quick; if (q.s>.997) q.s=1; list.push(p,q); });
      }
      toes.forEach((b,i)=>{ b.mesh.visible=i===level; if (i===level) b.update(list.length/2,(o,j)=>{ const p=list[j*2], q=list[j*2+1], lone=N0===1?1:0, wig=N0<200?.012*Math.sin(t*1.6+j*1.3):0; Q.copy(q.p).addScaledVector(q.n,wig-.01).addScaledVector(q.u,.05*s.raise*lone); pose(o,Q,q.n,q.u,WIDE*q.s*(1+.18*lone)*(1+.16*smooth(60,130,N0)),1+.75*lone); o.updateMatrix(); o.matrix.premultiply(p.g.matrix); o.matrix.decompose(o.position,o.quaternion,o.scale); return ''; }); });
      light(Math.max(2.3,3.6*R),mix(.85,.1,grow));
      aim=()=>{ see.used=0; const slim=smooth(1.05,.70,see.wide); see.turn=mix(.10,.02,Math.max(grow,slim*.5))+.01*Math.sin(t*.13); see.tilt=mix(.13,.10,grow); see.far=200; const w=Math.max(1.62-.16*slim,3.20*R*grow+.05), lo=mix(-.36,-1.95*R+lift,grow), hi=Math.max(2.16,1.85*R*grow+lift), z=mix(.9,.6+R*1.2,grow); for (const x of [-w,w]) { see.put(x,lo,z); see.put(x*mix(.80,1,grow),hi,mix(.3,.6+R,grow)); } };
      aim();
    }};
  function light(r,y) { if (Math.abs(r/span-1)<.03) return; span=r; sun.target.position.set(0,y,0); sun.position.set(-.85*r,y+1.25*r,1.45*r); Object.assign(sun.shadow.camera,{ left:-r,right:r,top:r,bottom:-r,near:.05,far:r*5 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias=.006*r; sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); }
  function planet(count,l,t) {
    // Tot ruim vijfduizend klopt het aantal nog precies; daarna worden de tenen mee groter, want meer past er niet in beeld.
    const m=Math.min(count,5600), size=count<=m?WIDE:WIDE*(1+1.15*smooth(3.89,8.6,l)), Rp=Math.sqrt(m*size*size*1.02/(4*Math.PI))*1.10; globe.position.y=-Rp-.15; crust.scale.setScalar(Rp*.985); uUp.value=smooth(3.7,8.2,l);
    if (Math.abs(laid-count)>.4) { laid=count; const L=[]; for (let j=0; j<m&&L.length<SEEN*3; j++) { const y=1-2*(j+.5)/m, a=j*2.399963, r=Math.sqrt(1-y*y); N.set(Math.sin(a)*r,y,Math.cos(a)*r); if (N.z*.95+N.y*.30<.13||N.y>Math.cos(1.25/Rp)&&N.z<.9&&Math.abs(N.x)*Rp<1.3&&Math.abs(N.z+.2/Rp)*Rp<1.15) continue; if (ISLES.some(o=>o.d.dot(N)>Math.cos(o.s*1.05+size*.45/Rp))) continue; L.push(N.x,N.y,N.z); }
      field.update(L.length/3,(o,i)=>{ N.set(L[i*3],L[i*3+1],L[i*3+2]); const v=noise(N.x*2.6+7,N.y*2.6,N.z*2.6+2), w=noise(N.x*2.2+1,N.y*2.2+9,N.z*2.2); pose(o,Q.copy(N).multiplyScalar(Rp),N,U.set(-.2,1,-.35).normalize().clone(),size*1.04); return v>.60?'#8a6552':w>.60?'#e9b98a':['#ffffff','#fff6e8','#f6ead8'][i%3]; });
      isles.update(ISLES.length,(o,i)=>{ const e=ISLES[i]; pose(o,Q.copy(e.d).multiplyScalar(Rp),e.d,up,e.s*Rp*.92); o.scale.z*=.40; return ['#ffffff','#ffe3dc','#ffd2cc'][i%3]; }); }
    light(Math.max(3,Rp*1.25),-Rp*.75);
    aim=()=>{ see.used=0; see.turn=.05+.02*Math.sin(t*.11); see.tilt=mix(.20,.30,smooth(3.6,4.6,l)); see.far=900; for (const [x,y,z] of [[-Rp,-Rp-.15,0],[Rp,-Rp-.15,0],[0,-2*Rp-.1,0],[0,-Rp-.15,Rp],[0,2.0,0],[-1,1.2,0],[1,1.2,0]]) see.put(x*1.03,y,z); };
    aim();
  }
}
