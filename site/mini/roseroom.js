/* De kroon in een ronde torenkamer. Elk jaar op de troon bloeit er één roos bij: eerst een enkele uit een spleet in de vloer, dan rond de
   voet van de zuil, over de vloer, en daarna langs de muren en het raam omhoog. Eeuwen later brokkelt de toren af, en na een miljard jaar staat alleen de kroon er nog, onder een rode zon. */
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { glowTexture } from '../models.js';
import { smooth } from './diorama.js';
import { glide, tamed } from './flow.js';
import { mood } from './growth.js';
import { HEX, dome, grit, lens } from './optics.js';
import { block, bricks, metal, mirrored, stone } from './masonry.js';
import { crown as regalia, cushion, leaves, pillar, rose } from './regalia.js';
import { slow } from '../slow.js';
import { tau } from './kit.js';

const EXACT=1000, LEAVES=180, R=8, CZ=3, HALF=2.15, SILL=2.3, SPRING=5.5, APEX=SPRING+HALF*Math.sqrt(3), TOP=12.4, mix=(a,b,k)=>a+(b-a)*k;
const onWall=(u,y,off=0)=>[Math.sin(u/R)*(R-off),y,CZ-Math.cos(u/R)*(R-off)];
// Afstand tot de rand van de raamopening; onder nul is binnen het raam.
const rim=(u,y)=>y>SPRING?Math.hypot(Math.abs(u)+HALF,y-SPRING)-2*HALF:Math.max(Math.abs(u)-HALF,SILL-y);
// De hoogte waarop de muur bij een gok (log10) nog staat.
const fallsAt=(u,y)=>3.15+1.75*(1-Math.min(1,y/11.5))+.42*Math.sin(u*.55+1.2)*Math.min(1,y/3);

const pieces={ regalia:slow(function*() { return yield* regalia(false); }),marks:slow(function*() { return yield* regalia(true); }),cushion:slow(function*() { return cushion(); }),pillar:slow(function*() { return pillar(); }) };

/* ---------- metselwerk ---------- */
const wall=slow(function*() {
  const list=[], tones=['#d9c3a0','#cdb390','#e2cfb0','#c7ab86','#d5bd9a','#bfa27e'], H=.62;
  for (let j=0; j*H<TOP; j++) { const y=j*H+H/2; let u=-14.2-(j%2)*.6; for (let i=0; u<14.2; i++) { const w=(1.0+.7*rnd(j*31+i*7))*(Math.abs(u)<4.6?.62:1), c=u+w/2; u+=w; if (rim(c,y)<.30&&y>SILL-.35) continue; const [x,,z]=onWall(c,y,-.45); list.push([x,y,z,w-.012,H-.012,1.0,-c/R,0,tones[Math.floor(rnd(i*3+j*17)*6)],fallsAt(c,y)+.22*(rnd(i+j*9)-.5),c]); } } yield;
  // Boogstenen rond het raam en een vensterbank.
  const frame=(u,y,rz,w,h,i)=>{ const [x,,z]=onWall(u,y,-.10); list.push([x,y,z,w,h,1.5,-u/R*.5,rz,['#efe0c4','#e6d4b4','#f3e7ce'][i%3],fallsAt(u,y)+.12*rnd(i),u]); };
  for (const s of [-1,1]) { for (let i=0; i<5; i++) frame(s*(HALF+.36),SILL+.32+i*.645,0,i%2?.95:.72,.63,i); const n=8, full=Math.PI/3; for (let i=0; i<n; i++) { const a=(i+.5)/n*full, r=2*HALF+.36; frame(s*(Math.cos(a)*r-HALF),SPRING+Math.sin(a)*r,s*a,.74,full*r/n-.012,i+s); } }
  list.push([0,SILL-.20,-4.45,HALF*2+1.7,.42,1.9,0,0,'#f0e2c8',4.65,0]);
  return list;
});
// Maaswerk: twee spitse ramen met een roos erboven.
const tracery=slow(function*() {
  const arch=(s,x0,w,y0,ys)=>{ s.moveTo(x0-w,y0); s.lineTo(x0+w,y0); s.lineTo(x0+w,ys); s.absarc(x0-w,ys,2*w,0,Math.PI/3,false); s.absarc(x0+w,ys,2*w,Math.PI*2/3,Math.PI,false); s.lineTo(x0-w,y0); return s; };
  const s=arch(new THREE.Shape(),0,HALF+.02,SILL,SPRING); for (const x of [-1,1]) s.holes.push(arch(new THREE.Path(),x*1.06,.93,SILL+.12,SPRING-.05)); for (let i=0; i<4; i++) { const p=new THREE.Path(), a=i*tau/4+tau/8; p.absellipse(Math.cos(a)*.42,SPRING+2.32+Math.sin(a)*.42,.27,.27,0,tau,false); s.holes.push(p); }
  const g=new THREE.ExtrudeGeometry(s,{ depth:.22,bevelEnabled:true,bevelSize:.05,bevelThickness:.06,bevelSegments:2,curveSegments:14 }); return g.translate(0,0,-.11);
});

/* ---------- de rozenranken ---------- : elke roos groeit uit de dichtstbijzijnde roos die er al was */
const briar=slow(function*() {
  const all=[[1.72,2.02,.75,V(-.30,.45,1).normalize(),-1,.30]]; // de eerste, naast de zuil
  const add=(p,n,key,size,u=0,y=0,fall=9)=>all.push([p[0],p[1],p[2],n,key,size,u,y,fall]);
  for (let j=0; j<28; j++) for (let i=-27; i<=27; i++) { const k=i*61+j*7, u=(i+(j%2)*.5)*.36+(rnd(k)-.5)*.20, y=.24+j*.355+(rnd(k+3)-.5)*.2, e=rim(u,y); if (e<.10&&y>SILL-.12) continue; const side=Math.max(0,Math.abs(u)-HALF-.25), path=y>SPRING?SPRING+2*HALF*Math.atan2(y-SPRING,Math.abs(u)+HALF):y, out=y<SILL?Math.abs(Math.abs(u)-HALF-.3):Math.max(0,e-.25);
    add(onWall(u,y,.10+.16*rnd(k+5)+(e<.80&&y>SILL-.6?.68:0)),V(-Math.sin(u/R)+(rnd(k+8)-.5)*.7,(rnd(k+9)-.35)*.7,1).normalize(),path*1.05+out*1.75+2.6*rnd(k+11)+(side>4?2:0),.20+.075*rnd(k+13),u,y,fallsAt(u,y)-.12); }
  // Vloer en zuil: dicht bij de zuil het eerst, aan de voorkant eerder dan erachter.
  yield; for (let j=0; j<18; j++) for (let i=-11; i<=11; i++) { const k=i*53+j*19+7, x=(i+(j%2)*.5)*.47+(rnd(k)-.5)*.24, z=-4.2+j*.47+(rnd(k+1)-.5)*.24, r=Math.hypot(x,z); if (r<1.42||Math.hypot(x,z-CZ)>R-.45) continue; add([x,.17+.15*rnd(k+2),z],V((rnd(k+5)-.5)*.9+x*.1,1.0,1.1).normalize(),-1+(r-1.4)*1.9+Math.max(0,-z)*1.1+1.5*rnd(k+3),.25+.06*rnd(k+6)); }
  for (let i=0; i<62; i++) { const a=(rnd(i*7+3)-.5)*.5+i*2.4, y=.34+i/62*1.72, r=y<.62?1.26:.86; add([Math.sin(a)*r,y,Math.cos(a)*r],V(Math.sin(a),.35,Math.cos(a)).normalize(),-1+y*2.4+1.5*rnd(i+40)+(Math.cos(a)<0?2.5:0),.21+.05*rnd(i+9)); }
  yield; for (const q of all) if (q[7]||q[6]) q[4]+=3.2; all[0][4]=-9; all.sort((a,b)=>a[4]-b[4]); const list=all.slice(0,1160), N=list.length, pos=new Float32Array(N*4*3*3), nor=new Float32Array(N*4*3*3), idx=[], P=V(), A=V(), B=V(), M=V(), T=V(), X=V(), Y=V(), D=V();
  // Takken: driehoekige buisjes van ouder naar kind, met een bochtje naar voren.
  for (let i=0; i<N; i++) { const q=list[i]; B.set(q[0],q[1],q[2]); let best=1e9, by=null; if (i) { for (let j=1; j<i; j++) { const o=list[j], d=(o[0]-q[0])**2+(o[1]-q[1])**2+(o[2]-q[2])**2; if (d<best) { best=d; by=o; } } } if (!by||best>1.4) A.set(q[0]+(i?.1:.30),i&&q[1]>.8?q[1]-.5:0,q[2]+(i?0:-.25)); else A.set(by[0],by[1],by[2]); if (A.y>B.y&&by) A.y-=.02;
    M.copy(A).add(B).multiplyScalar(.5).addScaledVector(q[3],-.03); M.x+=(rnd(i)-.5)*.16+(i?0:.16); M.y+=(rnd(i+4)-.5)*.10; const w=i?.030:.034;
    for (let j=0; j<4; j++) { const t=j/3; P.copy(A).multiplyScalar((1-t)**2).addScaledVector(M,2*t*(1-t)).addScaledVector(B,t*t).addScaledVector(q[3],-.05); T.copy(M).sub(A).multiplyScalar(1-t).addScaledVector(D.copy(B).sub(M),t).normalize(); X.crossVectors(T,D.set(.3,.2,1)).normalize(); Y.crossVectors(T,X); for (let k=0; k<3; k++) { const a=k*tau/3, at=(i*12+j*3+k)*3; D.copy(X).multiplyScalar(Math.sin(a)).addScaledVector(Y,Math.cos(a)); nor.set([D.x,D.y,D.z],at); D.multiplyScalar(w*(1-.3*t)).add(P); pos.set([D.x,D.y,D.z],at); if (j<3) { const p=i*12+j*3+k, o=i*12+j*3+(k+1)%3; idx.push(p,o,p+3,o,o+3,p+3); } } } if (i%(i<700?200:100)===99) yield; } yield;
  const g=new THREE.BufferGeometry(), dies=new Float32Array(N*12); for (let i=0; i<N; i++) dies.fill(i?Math.min(list[i][8],6):99,i*12,i*12+12); g.setAttribute('dies',new THREE.BufferAttribute(dies,1)); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.BufferAttribute(nor,3)); g.setIndex(idx); return { list,vines:g };
});
const parts=[pieces.regalia,pieces.cushion,pieces.pillar,wall,tracery,briar];

/* ---------- lucht ---------- */
const SKY=HEX+`uniform float uT,uDust,uEnd; uniform sampler2D uGrit; uniform vec3 uSun;
  vec3 heaven(vec3 d){ float y=d.y, az=atan(d.x,-d.z); vec3 c=mix(hex(255.,232.,186.),hex(255.,222.,190.),smoothstep(-.02,.10,y)); c=mix(c,hex(150.,196.,236.),smoothstep(.05,.26,y)); c=mix(c,hex(62.,110.,176.),smoothstep(.3,.9,y));
    float k=texture2D(uGrit,vec2(az*.22+uT*.0006,y*.9)).r*.62+texture2D(uGrit,vec2(az*.7+uT*.001,y*2.6+.4)).g*.38; c=mix(c,mix(hex(255.,226.,190.),hex(255.,250.,240.),smoothstep(.05,.5,y)),smoothstep(.50,.66,k)*smoothstep(.03,.14,y)*.85);
    vec3 dune=mix(hex(236.,178.,118.),hex(176.,120.,96.),smoothstep(0.,.5,y)); c=mix(c,dune,uDust);
    if (uEnd>.001) { vec3 e=mix(hex(206.,74.,34.),hex(34.,10.,26.),smoothstep(-.02,.42,y)); vec3 q=d*42., id=floor(q); float r=fract(sin(dot(id,vec3(12.98,78.23,37.7)))*43758.5); e+=step(.93,r)*smoothstep(.12,.0,length(fract(q)-.5))*vec3(1.,.9,.8)*smoothstep(.15,.5,y); c=mix(c,e,smoothstep(.0,.5,uEnd)); float s=acos(clamp(dot(d,uSun),-1.,1.)), w=mix(.03,.25,uEnd); vec3 sun=mix(hex(255.,214.,120.),hex(255.,104.,44.),smoothstep(.2,1.,s/w))*(1.05+.35*(texture2D(uGrit,vec2(az*1.4,y*1.4+uT*.004)).r-.5)); c+=hex(255.,96.,40.)*exp(-max(0.,s-w)*7.)*.45*smoothstep(0.,.4,uEnd); c=mix(c,sun*1.25,smoothstep(w+.006,w-.006,s)*smoothstep(0.,.12,uEnd)); }
    // Verre heuvels, de rivier en een stadje met torens.
    float h1=.030+.050*texture2D(uGrit,vec2(az*.16+.1,.3)).r, h2=-.012+.055*texture2D(uGrit,vec2(az*.30+.5,.7)).g, keep=(1.-uEnd); c=mix(c,mix(hex(150.,160.,190.),hex(206.,140.,104.),uDust),smoothstep(.002,-.002,y-h1)*.75*keep); float q=az*46., m=floor(q), g=fract(q)-.5, r1=fract(sin(m*91.7)*437.5), tower=step(.62,r1)*step(abs(g),.20+.12*r1)*(.012+.030*fract(r1*7.)+max(0.,.012-abs(g)*.06)); c=mix(c,mix(hex(150.,140.,166.),hex(236.,196.,176.),smoothstep(0.,.05,y)),smoothstep(.0015,-.0015,y-h1*.62-tower)*(1.-uDust)*keep); c=mix(c,mix(hex(142.,168.,112.),hex(214.,150.,100.),uDust),smoothstep(.002,-.002,y-h2)*keep*.9); return c; }\n`;
const GROUND=`float d=length(vW.xz-vec2(0.,${CZ}.)), t=length(vW-cameraPosition), in_=smoothstep(8.6,8.0,d+.8*(a.r-.5)); vec2 q=vW.xz/1.25; q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q), f=fract(q), e=min(f,1.-f); float tone=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5), w=max(fwidth(q.x),fwidth(q.y)), seam=smoothstep(.030+w,.012,min(e.x,e.y)); vec3 slab=mix(hex(150.,116.,86.),hex(204.,170.,132.),tone*.55+.45*a.r)*(1.-.6*seam); tall-=seam*.02*in_*(1.-min(1.,uGreen*2.));
  float crack; vec3 clay; vec3 grass=mix(hex(74.,98.,44.),hex(150.,158.,74.),a.r*.5+b.g*.5)*(.7+.6*b.a), sand=mix(hex(214.,154.,96.),hex(244.,194.,132.),a.g+.25*sin(vW.x*1.3+vW.z*2.6+a.r*9.)*.4), dummy=vec3(0.); crack=smoothstep(.02,.15,texture2D(uGrit,vW.xz*.040+a.rg*.012).b); clay=mix(hex(84.,34.,28.),hex(150.,72.,48.),a.r*.6+b.g*.4)*(.18+.82*crack);
  float bend=vW.x-34.*sin(vW.z*.021+.6)+10., river=smoothstep(9.,7.,abs(bend+vW.z*.10))*smoothstep(-34.,-44.,vW.z)*(1.-uDust); grass=mix(grass,grass*vec3(1.25,1.1,.7),step(.5,fract(sin(dot(floor(vec2(vW.x+vW.z*.3,vW.z)/34.),vec2(12.98,78.2)))*437.5))*.6); vec3 v0=normalize(vW-cameraPosition); grass=mix(grass,heaven(normalize(vec3(v0.x,.16+.05*b.r,v0.z)))*.92,river);
  float over=smoothstep(uGreen-.12,uGreen+.12,1.-(a.g*.7+b.r*.3)*.999); vec3 c=mix(grass,slab,in_*(1.-step(.001,uGreen)*(1.-over))); c=mix(c,sand,uDust); c=mix(c,clay,smoothstep(.1,.6,uEnd)); diffuseColor.rgb=c;`;

export function crownAmongRoses(root,kit,item) {
  const scene=root.parent, { group,mesh }=kit, { gold,soft,gems,cap }=item.signs?pieces.marks():pieces.regalia(), pad=cushion_(), post=pieces.pillar(), blocks=wall(), { list,vines }=briar(); function cushion_() { return pieces.cushion(); }
  const [hemi,sun,back]=scene.children.filter(o=>o.isLight); mood(root,{ sky:.95,skyColor:'#ffe7cf',groundColor:'#8a5a44',key:4.2,keyColor:'#ffd9a2',rim:2.4,rimColor:'#a9c8ff',from:[-7.5,9.5,9] }); back.position.set(2.5,6,-9);
  sun.castShadow=true; sun.shadow.mapSize.set(1536,1536); sun.shadow.bias=-.0005; sun.shadow.normalBias=.03; sun.shadow.radius=3.5; Object.assign(sun.shadow.camera,{ left:-9,right:9,top:9,bottom:-9,near:1,far:34 }); sun.target.position.set(0,3,-1); scene.add(sun.target);
  const U={ uT:{ value:0 },uDust:{ value:0 },uEnd:{ value:0 },uGreen:{ value:0 },uSun:{ value:V(.0,.085,-1).normalize() } }, sky=dome(root,SKY,{ ...U,uGrit:{ value:grit() } });
  // Goud spiegelt een kamer met een licht raam links, een raam achter en warme muren.
  const room=mirrored((x,w,h)=>{ const g=x.createLinearGradient(0,0,0,h); for (const [q,c] of [[0,'#3b2417'],[.35,'#a8784a'],[.52,'#5b3a22'],[.7,'#2a160d'],[1,'#140a06']]) g.addColorStop(q,c); x.fillStyle=g; x.fillRect(0,0,w,h); const pane=(cx,cy,pw,ph,c,b)=>{ x.shadowColor=c; x.shadowBlur=b; x.fillStyle=c; x.fillRect(cx-pw/2,cy-ph/2,pw,ph); x.shadowBlur=0; }; pane(100,36,30,44,'#fff6dc',14); pane(192,44,20,36,'#cfe3ff',8); pane(24,48,10,40,'#ffd9a0',10); pane(150,60,5,46,'#1a0d08',3); });
  const G=metal('#ffbf4a',room,{ roughness:.20,envMapIntensity:1.7 }), S=stone({ vertexColors:true,roughness:.62 },{ gloss:true,bump:.006,scale:1.4,key:'zacht',glsl:'diffuseColor.rgb*=.90+.2*b.r;' }), J=new THREE.MeshStandardMaterial({ vertexColors:true,envMap:room,roughness:.05,metalness:.35,envMapIntensity:2.2 });
  const velvet=stone({ vertexColors:true,roughness:.95 },{ bump:.004,scale:2.2,key:'fluweel',light:'{ float r=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.4); outgoingLight+=diffuseColor.rgb*r*3.2; }' }), marble=stone({ vertexColors:true,roughness:.42 },{ bump:.002,scale:.42,key:'marmer',glsl:'float v=abs(texture2D(uGrit,sp*1.4+a.rg*.35).r-.5); diffuseColor.rgb*=mix(vec3(.62,.58,.60),vec3(1.),smoothstep(.0,.055,v)*.55+.45)*(.95+.1*b.g);' });
  const put=(p,g,m,y=0)=>{ const o=mesh(p,g,m,0,y,0); o.castShadow=o.receiveShadow=true; return o; };
  const throne=group(root), jewel=group(throne,0,2.98,0); put(throne,post.stone,marble); put(throne,post.gold,G); const lie=group(throne,0,2.69,0); lie.rotation.y=.62; put(lie,pad.cloth,velvet); put(lie,pad.gold,G); jewel.rotation.set(.035,.42,0); put(jewel,gold,G); put(jewel,soft,S).castShadow=false; put(jewel,gems,J).castShadow=false; put(jewel,cap,velvet);

  // De kamer.
  const rock=stone({ roughness:.9 },{ bump:.05,scale:.30,key:'muur',glsl:'diffuseColor.rgb*=(.74+.36*a.r+.22*(b.a-.5))*mix(.80,1.,smoothstep(0.,1.6,vW.y));' }), house=group(root), cut=block(.045), stones=bricks(house,cut,rock,blocks), frame=mesh(house,tracery(),rock,0,0,-4.80); frame.castShadow=frame.receiveShadow=true;
  const glass=mesh(house,new THREE.PlaneGeometry(HALF*2,APEX-SILL),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,vertexShader:'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'varying vec2 p; void main(){ vec2 q=vec2(p.x+p.y*.62,p.x-p.y*.62)/.46, e=abs(fract(q)-.5); float w=fwidth(q.x), l=smoothstep(.5-.045-w,.5-.02,max(e.x,e.y)); float n=fract(sin(dot(floor(q+.5),vec2(12.98,78.2)))*437.5); gl_FragColor=vec4(mix(vec3(1.,.93,.78),vec3(.10,.08,.08),l),mix(.05+.10*n,.80,l)); }' }),0,(SILL+APEX)/2,-4.86);
  const vault=mesh(house,new THREE.SphereGeometry(R+1.2,40,10,0,tau,0,Math.PI/2),stone({ side:THREE.BackSide,color:'#b99a74' },{ bump:.05,scale:.3,key:'gewelf',glsl:'float r=abs(fract(atan(vW.x,vW.z-3.)*1.2732+.5)-.5); diffuseColor.rgb*=(.45+.4*a.r)*(1.+.9*smoothstep(.05,.035,r)); tall+=.2*smoothstep(.06,.03,r);' }),0,TOP-.3,CZ); vault.scale.y=.62; vault.receiveShadow=true;
  // Buiten beeld staat een muur met een hoog raam; daardoor valt het licht in een boog naar binnen.
  { const s=new THREE.Shape([[-30,-30],[30,-30],[30,30],[-30,30]].map(p=>new THREE.Vector2(...p))), h=new THREE.Path(), w=3.5; h.moveTo(-w,-5); h.lineTo(w,-5); h.lineTo(w,.6); h.absarc(-w,.6,2*w,0,Math.PI/3,false); h.absarc(w,.6,2*w,Math.PI*2/3,Math.PI,false); h.lineTo(-w,-5); s.holes.push(h); const m=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false,side:2 }), g=mesh(house,new THREE.ShapeGeometry(s,12),m); g.position.copy(sun.position).sub(sun.target.position).multiplyScalar(.72).add(sun.target.position); g.lookAt(sun.position); g.castShadow=true; const bar=mesh(g,new THREE.PlaneGeometry(.34,14),m,0,0,.1); bar.castShadow=true; const beam=mesh(g,new THREE.PlaneGeometry(9,.28),m,0,-1.4,.1); beam.castShadow=true; }
  let park; const disc=new THREE.RingGeometry(.05,1500,64,44), dp=disc.attributes.position; for (let i=0; i<dp.count; i++) { const x=dp.getX(i), y=dp.getY(i), r=Math.hypot(x,y), k=(.05+1500*(r/1500)**3.4)/r; dp.setXY(i,x*k,y*k); }
  const land=mesh(root,disc.rotateX(-Math.PI/2),stone({ roughness:.82 },{ bump:.03,scale:.21,key:'grond',uniforms:U,head:SKY.replace(HEX,'').replace('uniform sampler2D uGrit;','')+'uniform float uGreen;',glsl:GROUND,light:'{ vec3 v=vW-cameraPosition; float t=length(v); v/=t; vec3 h=heaven(vec3(v.x,max(v.y,.012),v.z)); outgoingLight=mix(outgoingLight,h,(1.-exp(-max(0.,t-40.)/mix(190.,420.,uEnd)))); }' })); land.receiveShadow=true; land.frustumCulled=false;
  // Bomen in het park, zacht door de afstand.
  { const g=new THREE.SphereGeometry(1,18,12), P=g.attributes.position; for (let i=0; i<P.count; i++) { const v=V().fromBufferAttribute(P,i), k=.86+.10*Math.sin(v.x*6+v.y*4)*Math.sin(v.z*5+1)+.12*Math.abs(Math.sin(v.x*5+v.z*7)*Math.sin(v.y*8+v.x*3)); P.setXYZ(i,v.x*k,v.y*k*1.05+.75,v.z*k); } g.computeVertexNormals(); const at=[]; for (let i=0; i<400&&at.length<70; i++) { const z=-26-150*rnd(i*3+1)**1.3, x=(rnd(i*5+2)-.5)*(50-z*1.1), bend=x-34*Math.sin(z*.021+.6)+10+z*.10; if (Math.abs(bend)<12+rnd(i)*4) continue; const s=2.0+2.6*rnd(i+7); at.push([x,-.2,z,s,s*(1+.3*rnd(i+2)),s,rnd(i)*6,0,['#7f9a4c','#92a856','#6d8a48','#a8ac5a'][i%4]]); }
    park=bricks(root,g,stone({ roughness:1 },{ bump:.0,key:'boom',uniforms:U,head:SKY.replace(HEX,'').replace('uniform sampler2D uGrit;',''),glsl:'diffuseColor.rgb*=.7+.6*texture2D(uGrit,vW.xy*.13).a;',light:'{ vec3 v=vW-cameraPosition; float t=length(v); v/=t; outgoingLight=mix(outgoingLight,heaven(vec3(v.x,.012,v.z)),1.-exp(-max(0.,t-30.)/170.)); }' }),at,{ cast:false }); park.mesh.receiveShadow=false; }
  const rug=mesh(house,new THREE.PlaneGeometry(2.5,9,1,1).rotateX(-Math.PI/2),stone({ roughness:1 },{ bump:.012,scale:1.3,key:'loper',glsl:'float x=abs(vW.x); vec3 c=mix(hex(150.,22.,38.),hex(190.,34.,48.),b.g); c=mix(c,hex(224.,172.,84.),step(1.02,x)*step(x,1.12)); vec2 q=vec2(vW.x/.5,vW.z/.5); float k=abs(fract(q.x+.5)-.5)+abs(fract(q.y)-.5); c=mix(c,hex(120.,14.,30.),smoothstep(.17,.14,abs(k-.30))*step(x,.98)*.7); diffuseColor.rgb=c*(.85+.3*a.r);' }),0,.02,5.75); rug.receiveShadow=true;

  /* ---------- rozen ---------- */
  const petals=stone({ vertexColors:true,side:2,roughness:.62 },{ bump:0,key:'roos',light:'outgoingLight+=diffuseColor.rgb*.24;' }), green=stone({ vertexColors:true,side:2,roughness:.6,color:'#5c8a3a' },{ bump:0,key:'blad',light:'outgoingLight+=diffuseColor.rgb*.08;' }), near=48, N=list.length, O=new THREE.Object3D(), C=new THREE.Color(), Z=V(0,0,1), Q=new THREE.Quaternion();
  const uL={ value:0 }, twig=stone({ color:'#4d6630',roughness:.8 },{ bump:0,key:'tak' }), was=twig.onBeforeCompile; twig.onBeforeCompile=(s,r)=>{ was(s,r); s.uniforms.uL=uL; s.vertexShader='attribute float dies; uniform float uL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed*=step(uL,dies);'); };
  const many=(geo,m,cap)=>{ const q=new THREE.InstancedMesh(geo,m,cap); q.frustumCulled=false; q.castShadow=q.receiveShadow=true; root.add(q); return q; }, full=many(rose(true),petals,near), plain=many(rose(false),petals,N-near), leaf=many(leaves(),green,N*2), stems=mesh(root,vines,twig); stems.castShadow=stems.receiveShadow=true; stems.frustumCulled=false; leaf.castShadow=false;
  const red=['#c4122c','#d92a40','#a80c26','#e4546e','#c01830','#c81e36','#fbe6da','#d4213a','#b81430'];
  for (let i=0; i<N; i++) { const q=list[i], c=C.set(i?red[Math.floor(rnd(i*5+2)*9)]:'#cf1430'); i<near?full.setColorAt(i,c):plain.setColorAt(i-near,c); }
  const last=new Float32Array(N).fill(-1);
  function bloom(n,l) { // n: hoeveel rozen, l: log10 van de gok. Boven 600 is alles rood en vallen de schaduwtjes niet meer op
    const count=l>6.5?1:Math.min(N,Math.ceil(n)); full.count=Math.min(near,count); plain.count=Math.max(0,count-near); leaf.count=Math.min(count*2,LEAVES+count); plain.castShadow=stems.castShadow=count<600; vines.setDrawRange(0,count*54);
    for (let i=0; i<count; i++) { const [x,y,z,dir,,size,,,fall]=list[i], lone=i?1:0, k=clamp(n-i)*(fall<9?smooth(fall+.1,fall-.1,l):1)*(lone?smooth(6.4,5.2,l):1); if (Math.abs(k-last[i])<.004) continue; last[i]=k; O.position.set(x,y,z); O.quaternion.setFromUnitVectors(Z,dir).multiply(Q.setFromAxisAngle(Z,rnd(i)*tau)); O.scale.setScalar(size*k+1e-4); O.updateMatrix(); i<near?full.setMatrixAt(i,O.matrix):plain.setMatrixAt(i-near,O.matrix);
      for (const s of i<LEAVES?[0,1]:[0]) { O.position.set(x,y,z).addScaledVector(dir,-.09); if (!i) O.position.set(x+.17+.10*s,y-.55-.55*s,z-.12); O.quaternion.setFromUnitVectors(Z,dir).multiply(Q.setFromAxisAngle(Z,rnd(i+s*50)*tau)); O.translateY(size*.5); O.scale.setScalar(size*k*(i?1.15:.9)+1e-4); O.updateMatrix(); leaf.setMatrixAt(i<LEAVES?i*2+s:LEAVES+i,O.matrix); } }
    for (const m of [full,plain,leaf]) m.instanceMatrix.needsUpdate=true;
  }
  let down=-1; function crumble(l) { // blokken zakken weg; een deel blijft als puin liggen
    if (l===down) return; down=l; blocks.forEach((q,i)=>{ const k=smooth(q[9]-.02,q[9]+.16,l); if (!k) return stones.lay(i,q); const keep=rnd(i*7)<.20&&l<6.9, a=q[10]/R, r=R-2.1+3.6*rnd(i*3), gone=smooth(5.4,6.9,l); if (!keep) return stones.lay(i,[q[0],mix(q[1],-1,k),q[2],q[3],q[4],q[5],q[6]+k*rnd(i),q[7]+k*2*rnd(i+4)],1-k); stones.lay(i,[mix(q[0],Math.sin(a)*r,k),mix(q[1],.16-1.2*gone,k),mix(q[2],CZ-Math.cos(a)*r,k),q[3]*.8,q[4],q[5]*mix(1,.62,k),q[6]+k*3*rnd(i+2),q[7]+k*(rnd(i+9)-.5)*.7]); }); stones.done();
    frame.visible=l<4.0; glass.visible=l<3.05; vault.visible=house.children.at(-1).visible=l<3.0; gobo.visible=l<3.0; }
  const gobo=house.children.find(o=>o.material.colorWrite===false); house.remove(rug); house.add(rug);

  const see=lens(scene,item,{ near:.3,far:3000,room:.97 }); let want=0, n=0, lg=0, first=true, shown='';
  return { width:7,height:7,dir:[0,.2,1],look:[0,3,0],
    set(v) { want=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const k=glide(dt,4.5), goal=tamed(want,EXACT,N); n+=(goal-n)*k; if (Math.abs(goal-n)<.02) n=goal; const L=Math.log10(Math.max(1,want)); lg+=(L-lg)*glide(dt,3.2); if (Math.abs(L-lg)<.004) lg=L; U.uT.value=t;
      const key=n+'|'+lg; if (key!==shown) { shown=key; bloom(n,lg); crumble(Math.round(lg*250)/250);
        uL.value=lg; U.uGreen.value=smooth(2.7,4.6,lg)*1.1; U.uDust.value=smooth(5.2,6.6,lg); U.uEnd.value=smooth(6.8,9,lg); rug.material.color.setScalar(mix(1,.5,smooth(1.2,3,lg))); rug.visible=lg<3.4; park.mesh.visible=lg<6.3; park.mesh.scale.y=1-smooth(5.2,6.3,lg); rug.scale.z=1; const open=smooth(2.95,3.6,lg), end=U.uEnd.value;
        hemi.intensity=mix(mix(.95,1.25,open),.75,end); hemi.color.set('#ffe7cf').lerp(C.set('#ff9a6a'),end); sun.intensity=mix(4.2,2.4,end); sun.color.set('#ffd9a2').lerp(C.set('#ff9058'),end); back.intensity=mix(2.4,5.5,end); back.color.set('#a9c8ff').lerp(C.set('#ff6a34'),end); }
      see.used=0; const slim=smooth(1.0,.42,see.wide), end=smooth(4.2,8.5,lg), w=mix(mix(4.3,1.62,slim),mix(4.6,2.0,slim),end), hi=mix(mix(8.1,5.6,slim),mix(7.4,6.0,slim),end); see.turn=-.05+.025*Math.sin(t*.11); see.tilt=mix(.085,.035,end); for (const s of [-1,1]) { see.put(s*w,mix(.72,.3,end),0); see.put(s*w*.8,hi,-1.2); see.put(s*w*.7,mix(.1,.3,end),mix(2.3,0,end)); }
    } };
}
crownAmongRoses.pieces=parts;
