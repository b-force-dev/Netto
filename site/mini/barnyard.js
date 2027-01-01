/* Een oude stal op een heuvelachtige boerderij, op een gouden ochtend. De voorkant (z=2.7) is open; het erf loopt naar +z.
   Eén eenheid is ongeveer driekwart meter. De zon staat linksvoor en schijnt onder de dakrand door naar binnen. */
import * as THREE from 'three';
import { baking, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { noise } from './anatomy.js';
import { smooth } from './diorama.js';
import { HEX, dome, grit } from './optics.js';
import { portions } from './portions.js';

export const SUN=V(-.70,.315,.56).normalize();
const vec=a=>`vec3(${a.map(v=>v.toFixed(4))})`, mix=(a,b,k)=>a+(b-a)*k;
export const FRONT=2.7, REAR=-3.1, SIDE=5.4, EAVE=3.35, RIDGE=5.5, MID=(FRONT+REAR)/2;
// Het erf is vlak; daarbuiten glooit het land omhoog.
export const land=(x,z)=>{ const r=Math.hypot(x*.9,z-4), k=smooth(17,70,r); return k*(1.5+5.5*noise(x*.022+4,1,z*.022+2)+2.2*noise(x*.07,5,z*.07))+9*smooth(80,260,r)*noise(x*.008+1,3,z*.008); };
// Bergen biggen bij heel gekke gokken; grond en plaatjes gebruiken dezelfde som.
const HEAP=[[-26,-24,11,8],[30,-30,14,10],[2,-46,16,11],[-62,-62,24,20],[64,-70,26,22],[-8,-105,34,26],[-120,-130,46,38],[118,-140,48,40],[10,-220,70,52],[-30,16,9,4],[33,14,10,5]];
export const shared=()=>({ grain:{ value:grit() },time:{ value:0 },eye:{ value:V() },heap:{ value:0 },flood:{ value:0 },cut:{ value:9 } });
export const GLSL=`uniform sampler2D grain; uniform float heap, time; uniform vec3 eye; const vec3 SUN=${vec(SUN.toArray())}; ${HEX}
  float toward(vec3 d){ return pow(clamp(dot(normalize(d.xz+1e-5),normalize(vec2(-1.,-.55)))*.5+.5,0.,1.),2.6); }
  vec3 haze(vec3 d){ return mix(hex(190.,208.,206.),hex(255.,222.,164.),toward(d)); }
  vec3 misty(vec3 c,vec3 v){ float t=length(v); return mix(c,haze(v),1.-exp(-t*.0019-t*t*.000007)); }
  float piled(vec2 p){ if (heap<=0.) return 0.; float h=0.; ${HEAP.map(([x,z,r,h])=>`{ vec2 q=(p-vec2(${x.toFixed(1)},${z.toFixed(1)}))/${r.toFixed(1)}; h+=${h.toFixed(1)}*exp(-dot(q,q)); }`).join(' ')} return h*heap*smoothstep(9.,17.,length((p-vec2(0.,1.))*vec2(1.,.9))); }\n`;

export const sky=(root,u)=>dome(root,GLSL+`vec3 heaven(vec3 d){ float h=max(d.y,0.), s=toward(d); vec3 c=haze(d); c=mix(c,mix(hex(142.,192.,220.),hex(250.,214.,160.),s*.85),smoothstep(.0,.16,h)); c=mix(c,mix(hex(78.,148.,204.),hex(150.,186.,208.),s*.8),smoothstep(.12,.55,h));
    vec2 q=vec2(atan(d.x,-d.z)*.42+time*.0006,h*1.5); float n=texture2D(grain,q).r*.62+texture2D(grain,q*vec2(2.3,3.1)+.3).g*.38, k=smoothstep(.50,.70,n)*smoothstep(.02,.12,h); c=mix(c,mix(hex(246.,240.,230.),hex(255.,238.,204.),s),k*.85); return c; }`,u);

/* ---------- land ---------- */
function ground() {
  const N=70, S=104, pos=[], idx=[]; for (let i=0; i<=N; i++) for (let j=0; j<S; j++) { const a=j/S*tau, r=.01+7*(i/N)+520*(i/N)**4, x=Math.sin(a)*r, z=Math.cos(a)*r; pos.push(x,land(x,z)-.015,z); if (i<N) { const p=i*S+j, q=i*S+(j+1)%S; idx.push(p,p+S,q,q,p+S,q+S); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function terrain(root,u,carpet) {
  const g=barnyard().ground;
  const m=new THREE.MeshStandardMaterial({ roughness:.95 }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u,{ carpet:{ value:carpet } }); s.vertexShader=`varying vec3 vAt; ${GLSL}\n`+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      if (heap>0.) { float e=.6+.02*length(position); objectNormal=normalize(objectNormal/max(objectNormal.y,.1)+vec3(piled(position.xz-vec2(e,0.))-piled(position.xz+vec2(e,0.)),0.,piled(position.xz-vec2(0.,e))-piled(position.xz+vec2(0.,e)))/(2.*e)); }`).replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=piled(position.xz); vAt=transformed;');
    s.fragmentShader=`varying vec3 vAt; uniform float flood; uniform sampler2D carpet; ${GLSL}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=vAt.xz; float t=length(vAt-eye), r=length(vec2(p.x*.9,p.y-4.)), big=texture2D(grain,p*.021).r, mid=texture2D(grain,p*.11).g, fine=mix(.5,texture2D(grain,p*.62).g,smoothstep(60.,8.,t)), dot1=mix(.5,texture2D(grain,p*2.1).r,smoothstep(26.,5.,t));
      // Erf van aangestampte aarde met keitjes en verwaaid stro.
      vec4 st=texture2D(grain,p*.21+.4); float stone=mix(1.,smoothstep(.02,.30,st.b),smoothstep(34.,10.,t)); vec3 dirt=mix(hex(150.,114.,78.),hex(204.,168.,118.),mid*.55+fine*.45)*(.78+.42*dot1)*(.74+.26*stone); dirt=mix(dirt,hex(232.,188.,96.),smoothstep(.56,.70,texture2D(grain,p*vec2(.35,.9)).r*.6+dot1*.4)*.55*smoothstep(14.,4.,length(p-vec2(0.,3.))));
      vec3 grass=mix(hex(78.,112.,44.),hex(146.,166.,70.),fine*.5+mid*.5)*(.70+.6*dot1);
      // Akkers met heggen.
      vec2 w=p*vec2(.020,.026)+vec2(.10*sin(p.y*.03),.13*sin(p.x*.022)); vec2 c=floor(w), f=fract(w); float k=fract(sin(dot(c,vec2(12.9,78.2)))*437.5), edge=min(min(f.x,1.-f.x)*50.,min(f.y,1.-f.y)*38.);
      vec3 field=k<.35?mix(hex(118.,148.,62.),hex(150.,172.,84.),big):k<.6?hex(214.,184.,98.):k<.8?hex(98.,132.,60.):mix(hex(168.,176.,92.),hex(190.,188.,110.),mid); field*=.88+.18*fine+.06*sin(p.x*(k<.5?2.4:.0)+p.y*(k<.5?.6:2.2))*smoothstep(90.,20.,t); field=mix(hex(48.,78.,38.)*(.7+.6*mid),field,smoothstep(.6,1.5,edge+mid*1.2));
      vec3 col=mix(grass,field,smoothstep(27.,34.,r+mid*5.)); col=mix(dirt,col,smoothstep(13.,16.5,r+(mid-.5)*7.+(fine-.5)*2.));
      // Vanuit de stal: het stro ligt tot over de drempel.
      if (flood>0.) { float full=smoothstep(flood,flood*.86-1.,length(p-vec2(0.,2.))+(mid-.5)*flood*.14)*smoothstep(7.,10.5,r+2.); if (full>0.) { vec3 pigs=mix(texture2D(carpet,p*.19).rgb,texture2D(carpet,p*.083+.37).rgb,smoothstep(40.,120.,t)); pigs*=.82+.42*big; pigs=mix(pigs,hex(238.,176.,158.),smoothstep(60.,240.,t)*.55); col=mix(col,pigs,full); } }
      diffuseColor.rgb=col;`).replace('#include <opaque_fragment>','outgoingLight=misty(outgoingLight,vAt-eye);\n#include <opaque_fragment>'); };
  const o=new THREE.Mesh(g,m); o.receiveShadow=true; o.frustumCulled=false; root.add(o); return o;
}

/* ---------- stro ---------- */
function* strawArt() {
  const S=1024, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d'); x.fillStyle='#6e431c'; x.fillRect(0,0,S,S); x.lineCap='round';
  for (let i=0; i<5200; i++) { if (i%500===499) yield; const f=i/5200, X=S*rnd(i*3+1), Y=S*rnd(i*7+2), a=rnd(i*11)*tau, l=26+70*rnd(i*13), b=(rnd(i*5)-.5)*16, q=mix(.42,1.04,f)*(.8+.3*rnd(i*17)); const col=[238*q,190*q,104*q].map(v=>Math.min(255,Math.round(v)));
    for (const dx of [-S,0,S]) for (const dy of [-S,0,S]) { if (X+dx<-100||X+dx>S+100||Y+dy<-100||Y+dy>S+100) continue; const u=Math.cos(a)*l, v=Math.sin(a)*l; x.beginPath(); x.moveTo(X+dx-u/2,Y+dy-v/2); x.quadraticCurveTo(X+dx+b,Y+dy+b,X+dx+u/2,Y+dy+v/2); x.strokeStyle='rgba(50,24,6,.42)'; x.lineWidth=7; x.stroke(); x.strokeStyle=`rgb(${col})`; x.lineWidth=2.6+2.2*rnd(i*19); x.stroke(); } }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t;
}
export const bed=(x,z)=>.10*(noise(x*.9+3,1,z*.9+7)-.5)+.05*(noise(x*2.6,2,z*2.6)-.5);
function litterbed() {
  const A=60, B=36, pos=[], uv=[], idx=[]; for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const x=-SIDE+.1+(2*SIDE-.2)*i/A, z=REAR+(FRONT+2.6-REAR)*j/B, e=smooth(FRONT+2.6,FRONT+.6,z+.8*noise(x*1.4,4,z)); pos.push(x,(bed(x,z)+.04)*e-.06*(1-e),z); uv.push(x*.40,z*.40); if (i<A&&j<B) { const p=j*(A+1)+i; idx.push(p,p+A+1,p+1,p+1,p+A+1,p+A+2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Losse halmen: waar ze liggen en hun kleur.
function* blades() {
  const N=11500, m=new THREE.InstancedMesh(new THREE.BufferGeometry(),null,N), o=new THREE.Object3D(), c=new THREE.Color(), tint=['#e9b65a','#f7d488','#cf9440','#fbe2a4','#b87d33'];
  for (let i=0; i<N; i++) { if (i%2000===1999) yield; const near=i<8200, r=near?rnd(i*3)**.75*3.6:0, a=rnd(i*7)*tau; let x=near?Math.sin(a)*r*1.25-.1:(rnd(i*5)*2-1)*(SIDE-.3), z=near?Math.cos(a)*r*.80+.6:REAR+.3+(FRONT-REAR+1.6)*rnd(i*9);
    // Rond haar lijf ligt het stro opgehoopt.
    let lift=0, tip=(rnd(i*11)-.5)*.34; if (i<1700) { const k=rnd(i*13)*tau, e=1+.16*rnd(i*17); x=Math.sin(k)*1.62*e+(Math.sin(k)>0?-.12:.0); z=.12+Math.cos(k)*(Math.cos(k)>0?.62:.58)*e; lift=.10*rnd(i*19); tip=(rnd(i*11)-.5)*.95; }
    const e=smooth(FRONT+2.6,FRONT+.6,z); o.position.set(x,(bed(x,z)+.04)*e+.008+(lift+.03*rnd(i*21))*(.3+.7*e),z); o.rotation.set((rnd(i*31)-.5)*1.6,rnd(i*23)*tau,tip*(.4+.6*e),'YXZ'); o.scale.set(.24+.44*rnd(i*29),1,1); o.updateMatrix(); m.setMatrixAt(i,o.matrix); m.setColorAt(i,c.set(tint[i%5])); }
  return m;
}
export function straw(root,u) {
  const { art,litterbed:g,blades:lie }=barnyard();
  const floor=new THREE.Mesh(g,new THREE.MeshStandardMaterial({ map:art,roughness:.88,bumpMap:art,bumpScale:2.2 })); floor.receiveShadow=true; root.add(floor);
  // Een losse halm: een geknikte, spitse reep van twee driehoeken.
  const h=new THREE.BufferGeometry(); h.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,0,.0325,.0115,0,.0325,-.0115,.5,0,0],3)); h.setIndex([0,1,2,2,1,3]); h.computeVertexNormals();
  const m=new THREE.InstancedMesh(h,new THREE.MeshStandardMaterial({ roughness:.5,side:2 }),lie.count);
  m.instanceMatrix=lie.instanceMatrix; m.instanceColor=lie.instanceColor;
  m.receiveShadow=true; m.castShadow=false; m.frustumCulled=false; root.add(m); return { floor,blades:m,art };
}

/* ---------- stal ---------- : grenen planken, eiken gebint, een halve deur en een rood pannendak. */
const DOOR=[1.75,3.35,2.72], WIN=[-3.55,-2.35,1.45,2.35];
function planks() {
  return baking((g,{ box })=>{ const tone=i=>['#8d6844','#9d7750','#7d5a3a','#a88259','#86623f'][Math.floor(5*rnd(i*7+3))];
    const wall=(x,y0,y1,z,w,d,turn,i)=>{ const b=box(g,tone(i),x,(y0+y1)/2,z,turn?d:w,y1-y0,turn?w:d); return b; };
    for (let i=0; i<37; i++) { const w=2*SIDE/37, x=-SIDE+w*(i+.5), top=EAVE+.02, off=.022*(rnd(i*5)-.5); const cuts=x>DOOR[0]&&x<DOOR[1]?[[DOOR[2],top]]:x>WIN[0]&&x<WIN[1]?[[0,WIN[2]],[WIN[3],top]]:[[0,top]]; for (const [a,b] of cuts) wall(x,a,b,REAR+off,w-.004-.05*rnd(i*9)**7,.07,false,i); }
    for (const s of [-1,1]) for (let i=0; i<20; i++) { const w=(FRONT-REAR)/20, z=REAR+w*(i+.5); if (s<0&&i>6) continue; wall(s*SIDE,0,EAVE-.02+(RIDGE-EAVE-.28)*(1-Math.abs(z-MID)/(FRONT-MID)),z,w-.02,.07,true,i+60*s+90); }
  });
}
const oak=()=>baking((g,{ box,rod,group })=>{ const A='#6b4a30', B='#7b573a', C='#5b3d27';
  for (const x of [-SIDE,-1.95,1.95,SIDE]) for (const z of [REAR+.16,FRONT]) { if (z>0&&Math.abs(x)<3) continue; box(g,A,x,EAVE/2,z,.24,EAVE,.24,.03); }
  for (const x of [-SIDE,-1.95,1.95,SIDE]) { box(g,B,x,EAVE-.05,MID,.20,.24,FRONT-REAR+.2,.03); for (const s of [-1,1]) rod(g,B,[x,EAVE-.16,MID+s*(FRONT-MID)],[x,RIDGE-.26,MID],.075); rod(g,B,[x,EAVE,MID],[x,RIDGE-.2,MID],.09); }
  box(g,A,0,EAVE-.17,FRONT,2*SIDE+.5,.30,.24,.03); box(g,A,0,EAVE,REAR+.12,2*SIDE+.3,.26,.2,.03); box(g,A,0,RIDGE-.12,MID,2*SIDE+.4,.2,.18,.02); 
  for (const s of [-1,1]) { rod(g,B,[s*SIDE,EAVE-1.0,FRONT],[s*(SIDE-1.0),EAVE-.05,FRONT],.075); }
  // Kozijnen, ruitjes en de halve deur met klampen.
  const [a,b,h]=DOOR, m=(a+b)/2, w=b-a, z=REAR+.06; for (const x of [a-.05,b+.05]) box(g,C,x,h/2,z,.14,h,.16,.015); box(g,C,m,h+.05,z,w+.24,.15,.16,.015);
  for (let i=0; i<6; i++) box(g,i%2?'#7f9a86':'#8ba692',a+w*(i+.5)/6,.70,z+.02,w/6-.014,1.24,.055,.008); for (const y of [.28,1.12]) box(g,'#6f8a78',m,y,z+.07,w-.03,.14,.045,.01); const d=rod(g,'#6f8a78',[a+.1,.32,z+.075],[b-.1,1.08,z+.075],.045); d.scale.z*=.6; box(g,'#6f8a78',m,1.335,z+.02,w,.05,.10,.01);
  const leaf=group(g,b+.06,2.04,z-.05); leaf.rotation.y=-1.0; box(leaf,'#87a28e',w/2,0,-.02,w-.04,1.3,.05,.01); box(leaf,'#6f8a78',w/2,.42,.03,w-.08,.13,.04); box(leaf,'#6f8a78',w/2,-.42,.03,w-.08,.13,.04);
  const [p,q,r,t]=WIN; for (const x of [p,(p+q)/2,q]) box(g,C,x,(r+t)/2,z,x===(p+q)/2?.05:.10,t-r+.1,.13,.01); for (const y of [r,(r+t)/2,t]) box(g,C,(p+q)/2,y,z,q-p+.2,y===(r+t)/2?.05:.10,.13,.01);
});
function tiles() {
  const L=[], cols=['#b05a3c','#c06c4c','#97492f','#cc8058','#a85238'], c=new THREE.Color(), pos=[], col=[], idx=[], nx=17, nz=186, slope=(RIDGE-EAVE+.05)/(FRONT-MID);
  for (const s of [-1,1]) for (let i=0; i<=nx*2+1; i++) for (let j=0; j<=nz; j++) { const at=(s<0?(nx*2+2)*(nz+1):0)+i*(nz+1)+j, r=i>>1, q=(i%2?r+1:r)/(nx+1), run=q*(FRONT-MID+.48), x=-SIDE-.4+(2*SIDE+.8)*j/nz; pos.push(x,RIDGE+.10-run*slope+(i%2?.0:.055)+.042*Math.cos(j*Math.PI/3)-.05*noise(x*.5,1,run),MID+s*run); c.set(cols[Math.floor(5*rnd(r*31+Math.floor((j+3)/6)*7+s))]).multiplyScalar((i%2?.70:1.05)*(.82+.20*Math.cos(j*Math.PI/3))).lerp(new THREE.Color('#7d8a4a'),.55*smooth(.60,.74,noise(x*.9,2,run*1.4+s))); col.push(c.r,c.g,c.b); if (i<nx*2+1&&j<nz) s<0?idx.push(at,at+nz+1,at+1,at+1,at+nz+1,at+nz+2):idx.push(at,at+1,at+nz+1,at+1,at+nz+2,at+nz+1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Houtnerf loopt met de plank mee; onder het dak is het schemerig.
function timber(u,along,dim=1) {
  const m=matte({ roughness:.82 }), base=m.onBeforeCompile; m.onBeforeCompile=s=>{ base(s); Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vAt, vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position; vN=normal;'); s.fragmentShader=`varying vec3 vAt, vN; uniform float cut; ${GLSL}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      ${along==='x'?`if (vAt.z>cut&&vAt.y>${(EAVE-1.2).toFixed(2)}&&(abs(vAt.x)<${(SIDE-.3).toFixed(2)}||vAt.y>${(EAVE-.36).toFixed(2)})) discard;`:''}
      { vec2 p=${along==='y'?'vec2(vAt.x+vAt.z,vAt.y*.09)':'abs(vN.y)>.6?vec2(vAt.z*1.0+vAt.x*.05,vAt.x*.08):vec2(vAt.y+vAt.z*.2,vAt.x*.08)'}; float a=texture2D(grain,p*1.9).r, b=texture2D(grain,p*5.3+.3).g, k=texture2D(grain,vAt.xy*.21).r; diffuseColor.rgb*=(.62+.50*a+.26*b)*mix(.80,1.12,k); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.90,.98)*1.05,smoothstep(.5,.7,k));
        float deep=smoothstep(${(FRONT+.2).toFixed(2)},${(REAR+.6).toFixed(2)},vAt.z), roof=smoothstep(1.4,${(EAVE+.7).toFixed(2)},vAt.y); diffuseColor.rgb*=1.-${dim.toFixed(2)}*(.30*deep+.42*roof*smoothstep(${(FRONT+.35).toFixed(2)},${(FRONT-.2).toFixed(2)},vAt.z)); diffuseColor.rgb*=.72+.28*smoothstep(0.,.5,vAt.y); }`).replace('#include <opaque_fragment>','outgoingLight=misty(outgoingLight,vAt-eye);\n#include <opaque_fragment>'); }; m.customProgramCacheKey=()=>'hout'+along+dim; return m;
}
/* Spullen: zinken en houten emmer, een drinkbak uit een boomstam, een hooivork en een lantaarn. Plekken staan ook in PROPS, zodat er niemand doorheen ligt. */
export const PROPS={ pail:[-3.15,1.55,.33,.62],tub:[3.10,1.75,.42,.50],trough:[4.45,-.6],bales:[[4.35,-2.35,0],[3.95+.0,-2.35,1]] };
const gear=()=>baking((g,{ box,rod,disc,ring,group,lathe,curve })=>{
  const [px,pz,pr,ph]=PROPS.pail, p=group(g,px,.02,pz); lathe(p,'#aab4b8',[[pr*.70,0],[pr*.74,.03],[pr*.98,ph*.86],[pr*1.02,ph*.88],[pr*1.0,ph],[pr*.94,ph],[pr*.90,ph*.86],[pr*.68,.05],[0,.05]],36); for (const y of [.30,.62]) shine(ring(p,'#8b969b',0,ph*y,0,pr*mix(.72,.98,y)+.004,.010),.6).rotation.x=Math.PI/2; curve(p,'#7d878c',Array.from({ length:11 },(_,i)=>{ const a=-.12+i/10*(Math.PI+.24); return [Math.cos(a)*pr*1.04,ph*.86-Math.sin(a)*.30*.55,Math.sin(a)*pr*1.16]; }),.014);
  const [tx,tz,tr,th]=PROPS.tub, t=group(g,tx,.02,tz); for (let i=0; i<18; i++) { const a=i/18*tau, b=box(t,i%3?'#a57a4c':'#8f673f',Math.sin(a)*tr,th/2,Math.cos(a)*tr,tr*.345,th+.04*rnd(i),.05,.01); b.rotation.y=a; } disc(t,'#6d4c30',0,.05,0,tr*.96,.05,tr*.96,20); for (const y of [.12,.36]) { const r=ring(t,'#4c4a4c',0,y,0,tr+.032,.017); r.rotation.x=Math.PI/2; r.scale.z=1.8; }
  // Vork tegen de achterwand, touw en lantaarn.
  rod(g,'#a98556',[-1.15,.08,REAR+.62],[-1.28,2.25,REAR+.10],.030); for (let i=0; i<4; i++) curve(g,'#55585e',[[-1.27+(i-1.5)*.03,2.22,REAR+.12],[-1.27+(i-1.5)*.11,2.42,REAR+.13],[-1.28+(i-1.5)*.115,2.85,REAR+.10]],.011);
  const l=group(g,-.35,2.62,FRONT-2.6); rod(l,'#3b3432',[0,.30,0],[0,.72,0],.010); disc(l,'#3b3432',0,.20,0,.13,.10,.05,12); disc(l,'#3b3432',0,-.20,0,.12,.06,.12,12); for (let i=0; i<4; i++) { const a=i/4*tau+.4; rod(l,'#3b3432',[Math.sin(a)*.115,-.18,Math.cos(a)*.115],[Math.sin(a)*.115,.17,Math.cos(a)*.115],.009); } disc(l,'#e9dcae',0,-.02,0,.075,.28,.075,12);
  curve(g,'#c9a467',Array.from({ length:26 },(_,i)=>{ const a=i/25*tau*3; return [.55+.17*Math.sin(a),1.95+.24*Math.cos(a)-.1,REAR+.16+.012*(i%5)]; }),.020);
});
export function barn(root,u,art) {
  const g=new THREE.Group(), S=barnyard(); root.add(g); const wall=new THREE.Mesh(S.planks,timber(u,'y')), frame=new THREE.Mesh(S.oak,timber(u,'x',.7)), kit=new THREE.Mesh(S.gear,matte({ roughness:.5 }));
  const clay=matte({ roughness:.8,side:THREE.DoubleSide }), base=clay.onBeforeCompile; clay.onBeforeCompile=s=>{ base(s); Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;'); s.fragmentShader=`varying vec3 vAt; uniform float cut; ${GLSL}\n`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n if (vAt.z>cut) discard; if (!gl_FrontFacing) diffuseColor.rgb=mix(diffuseColor.rgb,hex(96.,66.,44.),.8)*.34; else diffuseColor.rgb*=.80+.4*texture2D(grain,vAt.xz*.9).g;').replace('#include <opaque_fragment>','outgoingLight=misty(outgoingLight,vAt-eye);\n#include <opaque_fragment>'); }; clay.customProgramCacheKey=()=>'pannen';
  const roof=new THREE.Mesh(S.tiles,clay); for (const o of [wall,frame,kit,roof]) { o.castShadow=o.receiveShadow=true; g.add(o); }
  // Strobalen rechtsachter.
  const hay=new THREE.MeshStandardMaterial({ map:art,roughness:.9 }), cube=new THREE.BoxGeometry(1.35,.62,.72,6,3,4), P=cube.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), k=.035*(noise(x*9,y*9,z*9)-.5); P.setXYZ(i,x+k,y*(1-.10*Math.abs(Math.sin(x*4.6)))+k,z*(1-.08*Math.abs(Math.sin(x*4.6)))+k); } const T=cube.attributes.uv; for (let i=0; i<T.count; i++) T.setXY(i,T.getX(i)*.62,T.getY(i)*.30); cube.computeVertexNormals();
  const stack=new THREE.InstancedMesh(cube,hay,BALES.length), o=new THREE.Object3D(), c=new THREE.Color(); BALES.forEach(([x,y,z,a],i)=>{ o.position.set(x,y,z); o.rotation.set(0,a,0); o.updateMatrix(); stack.setMatrixAt(i,o.matrix); stack.setColorAt(i,c.set(['#fff2d8','#ffe6b8','#f0dcb4'][i%3]).multiplyScalar(1.9)); }); stack.castShadow=stack.receiveShadow=true; stack.frustumCulled=false; g.add(stack);
  return g;
}
export const BALES=[[4.55,.33,-2.35,.05],[3.25+1.2,.33,-1.55,-.06],[4.5,.95,-2.05,1.50],[-4.55,.33,-2.45,.12],[-4.5,.33,-1.6,1.62]];

/* ---------- lichtbundels ---------- : stoffige stralen door de kieren, van linksboven naar rechtsonder. */
export function beams(root,u) {
  const L=[[-9.6,-1.4,.34],[-8.2,-1.9,.62],[-6.7,-1.3,.30],[-5.6,-2.0,.52],[-4.1,-1.6,.26]], pos=[], uv=[], idx=[], D=SUN.clone().negate(), side=V(0,0,1).cross(D).normalize();
  L.forEach(([x,z,w],i)=>{ const top=V(x,EAVE+.35,z).addScaledVector(D,-.6), len=(EAVE+.35)/-D.y+.7; for (const e of [0,1]) for (const s of [-1,1]) { const p=top.clone().addScaledVector(D,len*e).addScaledVector(side,s*w*(.5+.32*e)); pos.push(p.x,p.y,p.z); uv.push(s*.5+.5+i*2,e); } const q=i*4; idx.push(q,q+1,q+2,q+1,q+3,q+2); });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); const show={ value:1 };
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,uniforms:{ ...u,show },vertexShader:'varying vec2 q; varying vec3 v; void main(){ q=uv; v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec2 q; varying vec3 v; uniform float show; ${GLSL} void main(){ float i=floor(q.x*.5), x=q.x-i*2.; float a=smoothstep(0.,.32,x)*smoothstep(1.,.62,x)*smoothstep(0.,.12,q.y)*smoothstep(1.,.45,q.y); float n=texture2D(grain,vec2(x*.23+i*.3,q.y*.12-time*.004)).r, k=texture2D(grain,vec2(x*.9+i*.17,.3)).g; a*=(.55+.75*n)*(.55+.9*k)*smoothstep(-5.3,-3.9,v.x)*smoothstep(2.6,.6,v.x); gl_FragColor=vec4(hex(255.,220.,156.)*a*.60*show*(.90+.10*sin(time*.4+i*2.)),1.); }` })); m.renderOrder=6; root.add(m);
  // Zwevend stof.
  const N=170, P=new Float32Array(N*3), S=new Float32Array(N); for (let i=0; i<N; i++) { P.set([(rnd(i*3)*2-1)*4.2,.5+2.7*rnd(i*5),-2.6+4.0*rnd(i*7)],i*3); S[i]=rnd(i*11); } const d=new THREE.BufferGeometry(); d.setAttribute('position',new THREE.BufferAttribute(P,3)); d.setAttribute('seed',new THREE.BufferAttribute(S,1));
  const dust=new THREE.Points(d,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ ...u,show },vertexShader:'attribute float seed; uniform float time; varying float a; void main(){ vec3 p=position; p.x+=.16*sin(time*.21+seed*40.); p.y+=.12*sin(time*.17+seed*77.); p.z+=.1*cos(time*.19+seed*23.); a=.35+.65*fract(seed*9.)*(.6+.4*sin(time*.9+seed*60.)); vec4 q=modelViewMatrix*vec4(p,1.); gl_PointSize=clamp((9.+16.*seed)/-q.z,1.,9.)*1.4; gl_Position=projectionMatrix*q; }',fragmentShader:'varying float a; uniform float show; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.84,.55)*smoothstep(.5,.0,r)*a*.62*show,1.); }' })); dust.frustumCulled=false; dust.renderOrder=7; root.add(dust);
  return { show,parts:[m,dust] };
}

/* ---------- plaatjes die rechtop staan ---------- : bomen, heggen en verre biggen. list: [x,y,z,maat,tegel,licht] */
export function cards(root,u,map,list,{ w,h,low=0,tiles=1,follow=false,sway=0,lit='1.' }) {
  const g=new THREE.PlaneGeometry(w,h).translate(0,h/2+low,0), at=new Float32Array(list.length*4), tint=new Float32Array(list.length*2); list.forEach(([x,y,z,s=1,k=0,t=1],i)=>{ at.set([x,y,z,s],i*4); tint.set([k,t],i*2); });
  const b=new THREE.InstancedBufferGeometry(); b.index=g.index; b.attributes.position=g.attributes.position; b.attributes.uv=g.attributes.uv; b.setAttribute('at',new THREE.InstancedBufferAttribute(at,4)); b.setAttribute('tint',new THREE.InstancedBufferAttribute(tint,2)); b.instanceCount=list.length;
  const m=new THREE.ShaderMaterial({ side:2,transparent:false,alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,uniforms:{ ...u,map:{ value:map } },
    vertexShader:`attribute vec4 at; attribute vec2 tint; varying vec2 q; varying float k; varying vec3 v; ${GLSL} void main(){ q=vec2((uv.x+tint.x)/${tiles.toFixed(1)},uv.y); k=tint.y; vec3 p=position*at.w; ${sway?`p.x+=${sway.toFixed(3)}*uv.y*uv.y*sin(time*.7+at.x*.3+at.z);`:''} vec2 f=normalize(eye.xz-at.xz); p=vec3(p.x*f.y+p.z*f.x,p.y,-p.x*f.x+p.z*f.y)+at.xyz; ${follow?'p.y+=piled(at.xz);':''} v=p-eye; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader:`varying vec2 q; varying float k; varying vec3 v; uniform sampler2D map; ${GLSL} void main(){ vec4 c=texture2D(map,q,-.6); float a=smoothstep(.15,.6,c.a*(1.+.006*length(v))); if (a<.06) discard; gl_FragColor=vec4(misty(c.rgb*k*${lit},v),a);
      #include <colorspace_fragment>
    }` });
  const o=new THREE.Mesh(b,m); o.frustumCulled=false; root.add(o); return { mesh:o,show(n) { b.instanceCount=n; o.visible=n>0; } };
}
// Vier ronde loofbomen, blad voor blad, met de zon van links.
function* crowns() {
  const c=document.createElement('canvas'), W=c.width=1024, H=c.height=300, x=c.getContext('2d'); for (let k=0; k<4; k++) { const X=128+256*k; x.fillStyle='#4a3524'; x.fillRect(X-7,215,14,85); const B=Array.from({ length:11 },(_,i)=>[X+(rnd(i*3+k*31)-.5)*142,138+(rnd(i*5+k*17)-.5)*150*(1-.6*Math.abs(rnd(i*3+k*31)-.5)),34+24*rnd(i*7+k)]);
    for (let i=0; i<5200; i++) { if (i%1300===1299) yield; const [bx,by,r]=B[Math.floor(11*rnd(i*3+k*7))], a=rnd(i*5+1)*tau, d=r*Math.sqrt(rnd(i*7+2)), px=bx+Math.cos(a)*d, py=by+Math.sin(a)*d*.86, f=i/5200, l=Math.max(0,Math.min(1,.42-.0050*(px-X)-.0050*(py-120)-.35*Math.sin(a)*d/r+.35*(rnd(i*11)-.5))), q=.3+.7*f; x.fillStyle=`rgb(${[mix(34,190,l*q),mix(56,184,l*q),mix(26,82,l*q)].map(Math.round)})`; x.beginPath(); x.ellipse(px,py,2.4+2.6*rnd(i*13),1.8+1.6*rnd(i*17),rnd(i*19)*3,0,tau); x.fill(); } }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t;
}
function grove() {
  const L=[[-9.6,-5.5,7.5,0],[10.4,-7.5,8.6,1],[-14.5,-3,6.2,2],[15.5,-2.5,6.8,3],[5.5,-13,7,2]].map(([x,z,s,k])=>[x,land(x,z)-.1,z,s,k,1]); for (let i=0; i<520&&L.length<230; i++) { const a=rnd(i*3+5)*tau, r=26+190*rnd(i*7+1)**1.5, x=Math.sin(a)*r, z=4+Math.cos(a)*r; if (z>-4||noise(x*.045,2,z*.045)<.52) continue; L.push([x,land(x,z)-.2,z,4.5+4.5*rnd(i*11),i%4,.85+.3*rnd(i*13)]); }
  return L;
}
export function trees(root,u) {
  const S=barnyard(); return cards(root,u,S.crowns,S.grove,{ w:.853,h:1,tiles:4,sway:.03 });
}
// Een hek van ruwe palen om het erf, en een hooiwagen.
const fence=()=>baking((g,{ box,rod,group,ring,disc })=>{
    for (const s of [-1,1]) for (let i=0; i<9; i++) { const a=s*(1.72+i*.0)+0, x=s*(SIDE+.9+i*1.05), z=FRONT-.6+i*.62+.15*i*i*.12, nx=s*(SIDE+.9+(i+1)*1.05), nz=FRONT-.6+(i+1)*.62+.15*(i+1)*(i+1)*.12; rod(g,'#8b7257',[x,-.1,z],[x+.03*(rnd(i)-.5),1.35+.1*rnd(i*3),z],.075); if (i<8) for (const y of [.52,1.05]) rod(g,i%2?'#a08767':'#927a5b',[x,y+.05*(rnd(i*7+y)-.5),z+.07],[nx,y+.05*(rnd(i*7+7+y)-.5),nz+.07],.048); }
  });
export const yard=(u)=>{ const m=new THREE.Mesh(barnyard().fence,timber(u,'x',0)); m.castShadow=m.receiveShadow=true; return m; };
export const barnyard=portions({ grit,ground,art:strawArt,litterbed,blades,planks,oak,gear,tiles,crowns,grove,fence });
