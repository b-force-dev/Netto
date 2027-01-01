/* Een oude marktkraam op een plein, in het blauwe uur. Alles in centimeters: het tafelblad ligt op nul, het plein op GROUND.
   Dichtbij schijnt de lamp van de kraam; de huizen en kramen verderop hebben hun licht al in de kleuren zitten. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { join, noise, orb } from '../clay.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { HEX, dome, grit, shadows } from './optics.js';

export const GROUND=-95, EDGE=-46, LAMP=V(9,76,17);
const C=new THREE.Color(), rgb=c=>C.set(c).toArray();

/* ---------- buigen ----------
   Iets heel zwaars trekt het tafelblad in een kuil (uSag diep, uReach breed) en laat de huizen en kramen naar het midden leunen (uPull). */
// De kuil loopt naar voren toe vlakker uit, zodat je erin kunt kijken.
const SINK='uniform float uSag, uReach; vec2 pit(vec2 p){ return p*vec2(1.,p.y>0.?.42:1.); }\n', LEAN=`uniform float uPull; vec3 drawn(vec3 p){ float r=length(p.xz), h=(p.y+95.)*(1.-.12*uPull); vec2 d=p.xz/max(r,1.); r=mix(r,420.+r*.45,uPull)-uPull*1.15*h; return vec3(d.x*r,h-95.,d.y*r); }\n`;
const leaning=(m,u)=>{ m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader=LEAN+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=drawn(transformed);'); }; m.customProgramCacheKey=()=>'leunt'; return m; };

/* ---------- licht en glans ----------
   Wat koper en glas weerspiegelen: de lamp erboven, een warme gloed van voren, lampjes achter en verder de blauwe avond. */
export const GLEAM=`${HEX} vec3 gleam(vec3 r){ vec3 e=mix(hex(58.,30.,18.),hex(38.,62.,128.),smoothstep(-.25,.18,r.y)); e=mix(e,hex(14.,24.,70.),smoothstep(.3,.95,r.y));
  e+=hex(255.,214.,150.)*2.6*smoothstep(.90,.985,dot(r,normalize(vec3(.22,.92,.30)))); e+=hex(255.,176.,96.)*.75*pow(max(dot(r,normalize(vec3(.45,.30,.84))),0.),5.); e+=hex(255.,196.,120.)*.9*smoothstep(.10,.0,abs(r.y-.16+.03*sin(r.x*9.)))*smoothstep(.1,.5,-r.z)*(.35+.65*step(.4,fract(r.x*7.))); return e; }\n`;
export function sheen(options={}) { // glans per punt: 1 is gepoetst metaal
  const m=matte({ roughness:.72,...options }), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base(sh); sh.fragmentShader=GLEAM+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    { vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix); totalEmissiveRadiance+=gleam(r)*diffuseColor.rgb*vGloss*vGloss*1.15; diffuseColor.rgb*=1.-.55*vGloss; }`); };
  m.customProgramCacheKey=()=>'kraam'; shadows(m); return m;
}

/* ---------- lucht en plein ---------- */
const DUSK=`uniform sampler2D uGrit; ${HEX} vec3 heaven(vec3 d){ float h=d.y; vec3 c=mix(hex(244.,156.,104.),hex(112.,116.,184.),smoothstep(-.03,.075,h)); c=mix(c,hex(30.,66.,148.),smoothstep(.04,.20,h)); c=mix(c,hex(12.,28.,84.),smoothstep(.16,.7,h));
  vec2 w=vec2(atan(d.x,-d.z)*.5,h*2.1); float n=texture2D(uGrit,w).r*.6+texture2D(uGrit,w*2.6+.3).g*.3+texture2D(uGrit,w*7.).r*.1; c=mix(c,mix(hex(226.,130.,116.),hex(58.,82.,156.),smoothstep(.02,.18,h)),smoothstep(.52,.68,n)*.55*smoothstep(.62,.16,h));
  vec2 g=vec2(atan(d.x,-d.z),h)*52., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453); return c+vec3(.9,.94,1.)*smoothstep(.12,.0,length(fract(g)-.5))*step(.93,b)*smoothstep(.30,.6,h)*.8; }`;
// Kramen verderop: [x, z, streepkleur, breedte]
const STALLS=[[-560,-1050,'#b9402f',330],[470,-1900,'#2f6f8a',340],[-130,-2050,'#c98a2c',320],[900,-1250,'#3f7a4c',330],[-1250,-1750,'#7a3f86',340],[1420,-2150,'#b9402f',340]];
function square(root,u) {
  const m=new THREE.Mesh(new THREE.PlaneGeometry(30000,14000).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader:`varying vec3 p; ${DUSK} void main(){ vec2 q=p.xz/vec2(15.,13.); q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q), f=fract(q)-.5; float px=length(fwidth(q)), r=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5453), stone=mix(1.-smoothstep(.34,.50,max(abs(f.x),abs(f.y))),.62,smoothstep(.25,1.1,px));
        float wet=smoothstep(.40,.62,texture2D(uGrit,p.xz*.0011).r*.6+texture2D(uGrit,p.xz*.006).g*.4); vec3 v=normalize(p-cameraPosition), c=mix(hex(24.,30.,58.),hex(62.,66.,104.),(.35+.65*mix(r,.5,smoothstep(.3,1.2,px)))*stone);
        vec3 up=heaven(normalize(vec3(v.x+.10*(r-.5),abs(v.y)+.05,v.z))); c=mix(c,up,wet*(.18+.55*pow(1.-abs(v.y),4.))*(.6+.4*stone));
        vec2 L[6]; ${STALLS.map(([x,z],i)=>`L[${i}]=vec2(${x}.,${z+90}.);`).join('')} float warm=0.; for (int i=0;i<6;i++) { vec2 d=p.xz-L[i]; warm+=exp(-dot(d,d)/90000.)*1.0; vec2 e=normalize(cameraPosition.xz-L[i]); float along=dot(d,e), side=abs(dot(d,vec2(-e.y,e.x))); warm+=wet*exp(-side/38.)*smoothstep(-40.,60.,along)*exp(-along/520.)*.8; } c+=hex(255.,164.,74.)*warm*(.30+.55*stone)*(.7+.5*r);
        c=mix(c,hex(76.,84.,140.),smoothstep(2200.,9500.,length(p.xz))*.75); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` })); m.position.set(0,GROUND,-6800); m.frustumCulled=false; root.add(m);
}
/* Trapgevels rond het plein. Elk punt krijgt avondlicht: blauw van boven, warm van de kramen beneden. */
const dusk=(g,tint,glow=1)=>{ const P=g.attributes.position, K=new Float32Array(P.count*3), t=rgb(tint); for (let i=0; i<P.count; i++) { const h=Math.max(0,(P.getY(i)-GROUND)/900), w=glow*.95*Math.exp(-h*2.6), far=Math.min(.5,Math.max(0,(-P.getZ(i)-2600)/10000)); const k=[t[0]*(.055+w*.8)+.006,t[1]*(.085+w*.46)+.013,t[2]*(.24+w*.20)+.045], a=[.075,.085,.21]; for (let j=0; j<3; j++) K[i*3+j]=k[j]+(a[j]-k[j])*far; } g.setAttribute('color',new THREE.BufferAttribute(K,3)); return g; };
function town() {
  const L=[], box=(x,y,z,w,h,d,a,c,own=[0,0,0],glow)=>{ const g=new THREE.BoxGeometry(w,h,d).translate(...own).rotateY(a).translate(x,y,z); L.push([c[0]==='!'?g:dusk(g,c,glow),c[0]==='!'?c.slice(1):null]); };
  const bricks=['#a8573f','#8d4a3c','#c39a72','#b0705a','#d8c7a8','#7d5148','#94786a'];
  const home=(x,z,a,i)=>{ const w=430+190*rnd(i), h=640+260*rnd(i+3), c=bricks[i%7], floors=3, at=(u,y,d)=>[x+Math.cos(a)*u+Math.sin(a)*d,GROUND+y,z-Math.sin(a)*u+Math.cos(a)*d], put=(u,y,d,W,H,D,tint,glow)=>box(...at(u,y,d),W,H,D,a,tint,undefined,glow);
    put(0,h/2,-300,w,h,600,c); const steps=5; for (let s=0; s<steps; s++) { const W=w*(1-(s+.35)/steps*.86); put(0,h+34+s*58,-14,W,62,34,c); put(0,h+66+s*58,-12,W+16,9,42,'#e6d9c4'); }
    { const g=new THREE.CylinderGeometry(.01,w*.56,300,4,1).rotateY(Math.PI/4).scale(.98,1,1).translate(0,150,0); g.scale(1,1,.9); const [X,Y,Z]=at(0,h,-330); g.rotateY(a).translate(X,Y,Z); L.push([dusk(g,'#5a3a48'),null]); }
    put(0,250,3,w+10,12,16,'#e6d9c4'); for (let f=0; f<floors; f++) for (let k=0; k<3; k++) { const lit=rnd(i*17+f*5+k*3)<.46, W=f?w*.17:w*.23, H=f?140:170, u=(k-1)*w*.30, y=(f?250+(f-.5)*(h-250)/2:120); put(u,y,2,W+22,H+22,12,'#efe6d6'); put(u,y,6,W,H,12,lit?['!#ffc468','!#ffb04e','!#ffd891'][k]:'#26304e'); put(u,y,13,7,H,5,'#d9cdb8'); put(u,y+H*.12,13,W,6,5,'#d9cdb8'); }
    if (rnd(i+8)<.6) put(0,h+70,5,56,80,12,'!#ffc468'); };
  let x=-7600; for (let i=0; i<27; i++) { const w=430+190*rnd(i); x+=w/2+4; home(x,-7600-260*Math.sin(i*1.3),0,i); x+=w/2+4; } // achterkant van het plein
  for (let i=0; i<7; i++) { home(-5200,-7000+i*640,Math.PI/2,i+40); home(5200,-7000+i*640,-Math.PI/2,i+50); }
  // De kerktoren steekt boven de daken uit.
  const T=[-1500,-9400]; box(T[0],GROUND+1300,T[1],620,2600,620,0,'#b7a592',undefined,.3); box(T[0],GROUND+2640,T[1],690,90,690,0,'#d8c9b2',undefined,.2); for (const s of [-1,1]) for (const y of [900,1500,2150]) box(T[0]+s*130,GROUND+y,T[1]+314,110,330,10,0,y>2000?'!#ffbe66':'#1f2747'); { const g=new THREE.ConeGeometry(430,1700,8).translate(T[0],GROUND+3530,T[1]); L.push([dusk(g,'#4c6a78',.1),null]); }
  for (const [sx,sz,c,w] of STALLS) { // kramen met een gestreept zeil en een lamp
    for (const s of [-1,1]) for (const d of [-90,90]) box(sx+s*w/2,GROUND+115,sz+d,8,230,8,0,'#8a6a4c'); box(sx,GROUND+45,sz+70,w,90,60,0,'#7d5236',undefined,1.5); { const g=new THREE.BoxGeometry(w,250,6,6,6).translate(sx,GROUND+130,sz-80), P=g.attributes.position, K=[]; for (let i=0; i<P.count; i++) { const d=Math.hypot(P.getX(i)-sx,(P.getY(i)-GROUND-205)*1.1)/170, e=.08+.92*Math.exp(-d*d*1.5); K.push(.86*e,.36*e,.085*e+.015); } g.setAttribute('color',new THREE.Float32BufferAttribute(K,3)); L.push([g,null]); } for (const [y,n] of [[150,9],[182,8]]) { box(sx,GROUND+y-9,sz-68,w*.9,4,22,0,'!#4a2410'); for (let i=0; i<n; i++) box(sx+(i-(n-1)/2)*w*.1,GROUND+y+2,sz-66,13+8*rnd(i+sx),18+9*rnd(i*3+sx),14,0,['!#b8742c','!#7d3a1e','!#c99a50','!#54603a'][(i*3+n)&3]); } for (let i=0; i<9; i++) { const X=sx+(i-4)*w/8.6, tint=i%2?'#f2e4c8':c; const g=new THREE.BoxGeometry(w/8.6,6,250).rotateX(.24).translate(X,GROUND+252,sz+10); L.push([dusk(g,tint,2.2),null]); const f=new THREE.BoxGeometry(w/8.6,34,3).translate(X,GROUND+208,sz+132); L.push([dusk(f,tint,2.6),null]); }
    for (let i=0; i<12; i++) L.push([orb(sx+(i%6-2.5)*w/7,GROUND+98+(i>5?6:0),sz+(i>5?58:88),19,13,17,undefined,7),['!#e08a34','!#b5522c','!#d8b04a','!#7f8f3c'][(i+sx)&3].slice(1)]); }
  return join(L);
}
/* Snoeren met lampjes boven het plein. */
function strings(root,glow,u) {
  const bulbs=[]; for (const [a,b,sag,n] of [[[-5200,640,-4200],[2600,560,-6900],260,40],[[-3600,520,-6900],[5200,640,-3300],300,40],[[-1700,330,-900],[2100,420,-3000],130,24]]) for (let i=0; i<=n; i++) { const k=i/n; bulbs.push(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k-sag*4*k*(1-k),a[2]+(b[2]-a[2])*k); }
  for (const [x,z] of STALLS) bulbs.push(x,GROUND+195,z+40); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(bulbs,3));
  for (const [size,color,opacity] of [[110,'#ff9a3c',.5],[30,'#ffedc4',1]]) { const p=new THREE.Points(g,leaning(new THREE.PointsMaterial({ map:glow,size,color,opacity,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending }),u)); p.frustumCulled=false; p.renderOrder=2; root.add(p); }
}

/* ---------- de eigen kraam ---------- */
function planks(u) {
  const m=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.62 }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{ old(sh,r); Object.assign(sh.uniforms,u); sh.vertexShader='varying vec3 vP;\n'+SINK+sh.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n{ vec2 q=pit(position.xz); float k=1./(1.+dot(q,q)/(uReach*uReach)); if (normal.y>.5) objectNormal=normalize(vec3(-2.*uSag*k*k*pit(q)/(uReach*uReach),1.).xzy); }').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position; { vec2 q=pit(position.xz); transformed.y-=uSag/(1.+dot(q,q)/(uReach*uReach)); }');
    sh.fragmentShader=`uniform sampler2D uGrit; uniform float uSag, uReach; varying vec3 vP; ${HEX}\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { float row=floor(vP.z/15.+40.), y=fract(vP.z/15.+40.), s=fract(sin(row*41.7)*917.3), x=vP.x+s*300.; vec2 g=vec2(x*.0042,(vP.z+s*70.)*.055); float n=texture2D(uGrit,g).r, f=texture2D(uGrit,vec2(x*.012,vP.z*.33+s)).a, k=abs(fract((n*5.+vP.z*.10+s*3.))-.5)*2.;
        vec3 c=mix(hex(92.,52.,30.),hex(176.,112.,66.),clamp(.28+.42*k+.35*(f-.5)+.35*(s-.5),0.,1.)); c*=.72+.5*texture2D(uGrit,vP.xz*.009).g; float split=smoothstep(3.,40.,uSag)*exp(-length(vP.xz)/uReach)*(.6+.8*s)*.16, gap=smoothstep(.022+split,split*.8,min(y,1.-y)); c*=1.-.82*gap; c*=1.+.35*smoothstep(.06,.03,abs(y-.06))*(1.-gap);
        vec2 nail=vec2(mod(vP.x+s*30.,92.)-46.,(y-.5)*15.); c*=1.-.6*smoothstep(.75,.45,length(vec2(nail.x,abs(nail.y)-4.6))); diffuseColor.rgb=c; }`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=.50+.34*texture2D(uGrit,vP.xz*vec2(.012,.05)).r;'); };
  m.customProgramCacheKey=()=>'planken'; return m;
}
const STRIPE=26;
function awning() { // zeil boven de kraam, met een geschulpte rand aan de kant van het plein
  const L=[], tint=i=>i%2?'#f0dfc0':'#a83a30'; for (let i=-9; i<=9; i++) { const x=i*STRIPE; L.push([new THREE.BoxGeometry(STRIPE,1.2,260).rotateX(.16).translate(x,122,60),tint(i&1)]); const s=new THREE.Shape(); s.moveTo(-13,0); s.lineTo(13,0); s.lineTo(13,-11); s.absarc(0,-11,13,0,-Math.PI,true); s.lineTo(-13,0); L.push([new THREE.ExtrudeGeometry(s,{ depth:.8,bevelEnabled:false,curveSegments:8 }).translate(x,142,-69),tint(i&1)]); }
  for (const s of [-1,1]) L.push([new THREE.CylinderGeometry(3.4,3.8,330,10).translate(s*170,-20,EDGE-10),'#5c3a26']); L.push([new THREE.CylinderGeometry(2.4,2.4,480,8).rotateZ(Math.PI/2).translate(0,139,-66),'#5c3a26']); return join(L);
}
const pendant=()=>bake((g,{ lathe,rod,disc })=>{ shine(lathe(g,'#1f5a48',[[2.2,13.5],[3.2,12.6],[4.4,9.6],[7.6,6.2],[13,2.6],[15.8,.4],[16,0],[15.5,.2],[12.6,2.2],[7.2,5.6],[2,8.4]],56),.55); shine(lathe(g,'#d9a441',[[15.7,-.2],[16.3,.1],[16.2,.7],[15.8,.5]],56),.9); shine(disc(g,'#c08a35',0,14.4,0,2.4,2.6,1.6,20),.9); rod(g,'#1b1a1d',[0,15,0],[0,70,0],.35); });
let streets;
export function market(root,u,glow) {
  dome(root,DUSK,u); square(root,u); const back=new THREE.Mesh(streets??=town(),leaning(new THREE.MeshBasicMaterial({ vertexColors:true }),u)); back.frustumCulled=false; root.add(back); strings(root,glow,u);
  const top=new THREE.Mesh(new THREE.BoxGeometry(620,5,250,90,1,50).translate(0,-2.5,EDGE+125),planks(u)); top.receiveShadow=true; root.add(top);
  const skin=sheen(), roof=new THREE.Mesh(awning(),new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95,side:2,emissive:'#5a2a12',emissiveIntensity:.35 })); root.add(roof);
  const lamp=new THREE.Mesh(pendant(),skin); lamp.position.copy(LAMP); const bulb=new THREE.Mesh(new THREE.SphereGeometry(4.2,20,14),new THREE.MeshBasicMaterial({ color:'#fff2cf' })); bulb.position.copy(LAMP).y+=1.6; root.add(lamp,bulb);
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({ map:glow,color:'#ffb45e',opacity:.75,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending })); halo.scale.setScalar(95); halo.position.copy(bulb.position); root.add(halo);
  return { top,skin,roof,lamp:[lamp,bulb,halo] };
}

/* ---------- een jutezak, tot de rand gevuld ---------- */
export function sack(r=16,h=23) {
  const N=72, prof=[[.80,0],[.98,.05],[1.08,.22],[1.10,.45],[1.03,.72],[.96,.88],[1.02,.98],[1.13,1.0],[1.18,.93],[1.17,.85],[1.10,.86],[.98,.93],[.90,.90],[.86,.80]], pos=[], col=[], idx=[], M=prof.length;
  for (let i=0; i<M; i++) for (let j=0; j<N; j++) { const a=j/N*tau, [q,y]=prof[i], fold=(noise(Math.sin(a)*2.4+4,y*2.2,Math.cos(a)*2.4+4)-.5)*.20+.030*Math.sin(a*9+y*7)+.02*Math.sin(a*17-y*9), R=r*q*(1+fold*(i>10?.4:1)), t=.62+.40*noise(Math.sin(a)*3,y*7,Math.cos(a)*3)+.22*((i+j)%2)-.25*Math.max(0,-fold*5)-(i>10?.25:0); pos.push(Math.sin(a)*R,h*y+(i>4&&i<11?1.2*Math.sin(a*3+1):0),Math.cos(a)*R); const c=C.set('#b08a58'); col.push(c.r*t,c.g*t,c.b*t); if (i<M-1) { const p=i*N+j, s=i*N+(j+1)%N; idx.push(p,s,p+N,s,s+N,p+N); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return join([[g]]);
}
