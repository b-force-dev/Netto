/* De Bastille bij het vallen van de avond. In iedere cel waar licht brandt zit precies één gevangene achter de tralies; zonder gok is alles donker.
   Zijn er meer gevangenen dan er op de gevel passen, dan worden de cellen kleiner en metselt men de vesting steeds hoger, tot voorbij de wolken. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { slow } from '../slow.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { lens } from './optics.js';
import { earthBall } from './planets.js';
import { GLOW, dusk, paris } from './oldparis.js';

const mix=(a,b,k)=>a+(b-a)*k, AT=[-30,-10,10,30], R=6, DEEP=14, LOW=24, FOOT=-4, TOP=3.4, SKY=6e4, ROWS=128;
// Hoe groot de cellen zijn: vensters per toren, vensters per muur en de hoogte van een verdieping.
const LEVELS=[[1,1,4.8,26],[2,2,3.9,62],[4,3,3.1,1e12]];

/* ---------- muren ---------- : torens en muren van hoogte 1. seat = [plek langs de muur, nummer van het muurdeel] */
function shaft() {
  const pos=[], nor=[], seat=[], idx=[], strip=(pts,wall)=>{ const o=pos.length/3; for (const [x,z,nx,nz,s] of pts) for (const y of [0,1]) { pos.push(x,y,z); nor.push(nx,0,nz); seat.push(s,wall); } for (let i=0; i<pts.length-1; i++) { const a=o+i*2; idx.push(a,a+2,a+3,a,a+3,a+1); } };
  AT.forEach((x,i)=>{ for (const f of [1,-1]) { const N=52, pts=[]; for (let k=0; k<=N; k++) { const a=(k/N-.5)*tau, w=a+(f<0?Math.PI:0); pts.push([x+Math.sin(w)*R,f*DEEP+Math.cos(w)*R,Math.sin(w),Math.cos(w),a*R]); } strip(pts,f>0?i*2:-1); } if (i<3) { strip([[x,DEEP+1.2,0,1,-10],[x+20,DEEP+1.2,0,1,10]],i*2+1); strip([[x+20,-DEEP-1.2,0,-1,-10],[x,-DEEP-1.2,0,-1,10]],-1); } });
  for (const s of [-1,1]) strip([[s*31.2,s*DEEP,s,0,-DEEP],[s*31.2,-s*DEEP,s,0,DEEP]],-1);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('seat',new THREE.Float32BufferAttribute(seat,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1),3)); g.setIndex(idx); return g;
}
/* Voet, omloop en poort. De omloop staat op y = 0 en gaat met de bovenkant mee omhoog. */
const STONE='#cdbbae', PALE='#dccdbc', DARK='#8c7d76';
const foot=()=>bake((g,{ disc,box })=>{ for (const x of AT) for (const f of [-1,1]) { disc(g,STONE,x,-1.6,f*DEEP,R+1.3,5.2,R+.06,44); disc(g,PALE,x,1.15,f*DEEP,R+.22,.42,R+.22,44); }
  for (const x of [-20,0,20]) for (const f of [-1,1]) { if (x||f<0) box(g,STONE,x,-1.3,f*(DEEP+1.3),20,5,1.2); else for (const s of [-1,1]) box(g,STONE,s*6.6,-1.3,DEEP+1.3,7,5,1.2); }
  // Poort: een boog van losse stenen, zware deuren met beslag en de balken van de ophaalbrug.
  const z=DEEP+1.35; box(g,'#2a2130',0,2.4,z,4.4,5.2,.5); disc(g,'#2a2130',0,5,z,2.2,.5,2.2,32).rotation.x=Math.PI/2; for (let i=0; i<6; i++) box(g,i%2?'#5c4236':'#6b4d3d',-1.75+i*.7,2.6,z+.2,.64,5.2+.9*Math.sqrt(1-((i-2.5)/3)**2),.3); for (const y of [1.2,3.0,4.8]) shine(box(g,'#3c3944',0,y,z+.38,4.0,.22,.08),.4); for (let i=0; i<13; i++) { const a=(i/12-.5)*Math.PI, b=box(g,i%2?PALE:STONE,Math.sin(a)*2.65,5+Math.cos(a)*2.65,z+.15,.66,.95,.9,.05); b.rotation.z=-a; } for (const s of [-1,1]) for (let i=0; i<5; i++) box(g,i%2?PALE:STONE,s*2.65,.55+i*1.0,z+.15,i%2?.95:.75,.94,.9,.05); });
const crown=()=>bake((g,{ box,disc,group,rod })=>{ const notch=(p,x,y,z,a,w)=>{ const b=box(p,PALE,x,y,z,w,1.35,.75); b.rotation.y=a; };
  for (const x of AT) for (const f of [-1,1]) { const t=group(g,x,0,f*DEEP); disc(t,DARK,0,-2.0,0,R+.05,.5,R+.5,44); disc(t,STONE,0,-.75,0,R+.72,1.7,R+.72,44); disc(t,PALE,0,.2,0,R+.86,.3,R+.86,44); disc(t,'#75645f',0,.42,0,R+.1,.2,R+.1,36); for (let i=0; i<30; i++) { const a=i/30*tau, b=box(t,DARK,Math.sin(a)*(R+.5),-1.75,Math.cos(a)*(R+.5),.5,.9,.7); b.rotation.y=a; } for (let i=0; i<15; i++) { const a=(i+.5)/15*tau; notch(t,Math.sin(a)*(R+.42),1.0,Math.cos(a)*(R+.42),a,1.75); } }
  const w=12.4; for (const x of [-20,0,20]) for (const f of [-1,1]) { const z=f*(DEEP+1.2); box(g,DARK,x,-1.9,z+f*.25,w,.5,.8); box(g,STONE,x,-.75,z+f*.35,w,1.7,1.4); box(g,PALE,x,.2,z+f*.4,w,.3,1.6); for (let i=0; i<12; i++) box(g,DARK,x-5.5+i,-1.7,z+f*.7,.45,.9,.6); for (let i=0; i<4; i++) notch(g,x-3.15+i*2.1,1.0,z+f*.7,0,1.35); }
  for (const s of [-1,1]) { box(g,STONE,s*31.5,-.75,0,1.4,1.7,17); box(g,PALE,s*31.6,.2,0,1.6,.3,17); for (let i=0; i<7; i++) notch(g,s*31.9,1,-6.3+i*2.1,Math.PI/2,1.35); } box(g,'#6d5d5a',0,-.2,0,62,.5,2*DEEP+1);
  // Kanonnen op de omloop, een wachthuisje en een lange vlaggenmast.
  for (const x of [-22.4,-2.1,18.1]) { const c=group(g,x,.6,DEEP+1.2); shine(disc(c,'#4d5048',0,.75,.9,.34,2.6,.24,16),.6).rotation.x=Math.PI/2-.06; for (const s of [-1,1]) { const q=disc(c,'#5a4034',s*.55,.45,.1,.5,.16,.5,16); q.rotation.z=Math.PI/2; } box(c,'#5a4034',0,.45,-.2,.8,.4,1.8); }
  rod(g,'#4a3c3c',[10,0,DEEP],[10,11,DEEP],.13); disc(g,'#c9a65a',10,11.1,DEEP,.22,.3,.22,12); });

const parts=slow(function*() { const a=shaft(); yield; const b=foot(); yield; return { shaft:a,foot:b,crown:crown() }; });

/* ---------- steen en cellen ---------- */
const MASON=`vec3 mason(vec3 c, float s, float h){ vec2 q=vec2(s/1.7,h/.80); float r=floor(q.y); q.x+=.5*mod(r,2.)+.31*fract(sin(r*12.7)*91.3); vec2 f=fract(q), e=min(f,1.-f)*vec2(1.7,.80); float t=fract(sin(dot(floor(q),vec2(12.98,78.23)))*437.5), px=max(fwidth(s),fwidth(h)), near=smoothstep(.34,.07,px); vec4 a=texture2D(uGrit,vec2(s,h)*.031), b=texture2D(uGrit,vec2(s,h)*.21);
    c*=mix(.94,.74+.36*t,smoothstep(.9,.2,px))*(.70+.55*a.r)*(.86+.28*b.a); c=mix(c,c*vec3(1.10,.94,.84),step(.72,t)*.6); return c*(1.-.32*near*smoothstep(.075,.02,min(e.x,e.y))); }`;
/* Een cel: nis in de dikke muur, tralies, en daarachter in het kaarslicht een gevangene. p en E zijn in halve vensterbreedtes, diepte ook. */
const CELL=`uniform sampler2D uRank; uniform vec4 uGrid; uniform float uNow; vec3 lamp;
  float hole(vec2 p,float t){ float y=t-1.; return p.y>y?length(p-vec2(0.,y))-1.:max(abs(p.x)-1.,-t-p.y); }
  float limb(vec2 p,vec2 a,vec2 b,float r){ p-=a; b-=a; return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.))-r; }
  float person(vec2 p,float k,float t){ float sway=.05*sin(uTime*(.6+.5*k)+k*40.), big=.94+.16*fract(k*7.3); p.y=(p.y+t)/big-t; p.x-=sway*(p.y+t)*.5+(fract(k*3.7)-.5)*.34; vec2 h=p-vec2(sway*.4,.30); float d=length(h*vec2(1.12,.92))-.27; float w=fract(k*13.1);
    if (w<.30) d=min(d,limb(h,vec2(-.40,.17),vec2(.40,.17),.05)),d=min(d,limb(h,vec2(-.10,.26),vec2(.10,.26),.15)); else if (w<.55) d=min(d,length(h-vec2(.17,.24))-.19); else if (w<.8) d=min(d,length((h+vec2(0.,.24))*vec2(1.25,.9))-.20); // hoed, muts of baard
    d=min(d,limb(p,vec2(0.,.05),vec2(0.,-.2),.13)); d=min(d,limb(p,vec2(-.33,-.36),vec2(.33,-.36),.19)); d=min(d,limb(p,vec2(-.10,-.5),vec2(-.10,-2.4),.36)); d=min(d,limb(p,vec2(.10,-.5),vec2(.10,-2.4),.36)); return d; }
  vec3 cell(vec2 p,vec2 E,float k,float t,float px,out float d){ d=hole(p,t); float a=px*1.2; vec2 q=p+E*.42; float in2=hole(q,t); vec3 fire=mix(vec3(1.,.36,.085),vec3(1.,.50,.16),fract(k*5.1)); float beat=.92+.08*sin(uTime*(5.+4.*k)+k*90.)*sin(uTime*3.1+k*30.);
    vec3 nook=hex(210.,150.,100.)*(.30+.55*smoothstep(-t,t,p.y)*.6)*beat; vec2 w=p+E*2.6, m=p+E*1.35, c=vec2(.62*sign(fract(k*9.7)-.5),.55); float wall=exp(-dot(w-c,w-c)*.34); vec3 room=fire*(.28+1.25*wall)*beat+vec3(1.,.78,.42)*exp(-dot(w-c,w-c)*26.)*1.6; room*=.90+.16*step(.5,fract(w.y*1.6+.5*floor(w.x*1.2)));
    float s=person(m,k,t); vec3 man=mix(hex(54.,28.,30.),fire*.95,smoothstep(-.09,.0,s)*.55); room=mix(room,man,smoothstep(a,-a,s));
    vec2 b=p+E*.62; float bars=min(abs(fract(b.x*1.5+.5)-.5)/1.5,min(abs(b.y+.72),abs(b.y-.62))); vec2 hd=vec2(abs(b.x-.03)-.36,b.y+.30+.05*sin(uTime*.7+k*50.)*sign(b.x)); float hand=length(hd*vec2(1.,.8))-.105; vec3 iron=hex(24.,18.,26.); room=mix(room,iron,smoothstep(.052+a,.052-a,bars)*smoothstep(1.2,.25,px)); room=mix(room,hex(196.,116.,78.)*beat,smoothstep(a,-a,hand)*step(.25,fract(k*21.7)));
    return mix(room,nook,smoothstep(-a,a,in2)); }`;
export function fortress(root,kit,item) {
  const scene=root.parent, W=dusk(), u=W.u, { group }=kit, [hemi,sun,rim]=scene.children.filter(o=>o.isLight), S=parts(); W.sky(root);
  hemi.color.set('#8f8fd0'); hemi.groundColor.set('#6a5470'); hemi.intensity=1.75; sun.color.set('#ffa87c'); sun.intensity=3.4; rim.color.set('#7f8ce8'); rim.intensity=.7; rim.position.set(40,40,-60); scene.add(sun.target);
  sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0008; sun.shadow.normalBias=.12; sun.shadow.radius=5; sun.shadow.autoUpdate=false;
  const land=group(root), town=paris(land,W), space=group(root), rank=new Float32Array(32*ROWS), table=new THREE.DataTexture(rank,32,ROWS,THREE.RedFormat,THREE.FloatType); table.needsUpdate=true;
  const own={ uRank:{ value:table },uGrid:{ value:new THREE.Vector4(1,1,6.4,3) },uNow:{ value:0 },uLong:{ value:LOW },uFlip:{ value:1 } };
  const wall=flip=>{ const m=W.paint({ key:'cellen',options:{ color:STONE,roughness:.95 },own:{ ...own,uFlip:{ value:flip } },vary:'varying vec2 vSeat; varying float vDown; varying vec3 vOut;',head:`uniform float uFlip; ${MASON}\n${CELL}`,vert:'vSeat=seat; vDown=(1.-position.y)*uLong; vOut=normal;',
    color:`lamp=vec3(0.); float s=vSeat.x, h=vDown, px=max(length(vec2(dFdx(s),dFdy(s))),length(vec2(dFdx(h),dFdy(h)))); diffuseColor.rgb=mason(diffuseColor.rgb,s+vSeat.y*31.,h)*(1.-.30*smoothstep(4.5,1.6,h))*mix(vec3(.70,.72,.62),vec3(1.),smoothstep(-2.5,5.,vW.y*uFlip+(1.-uFlip)*3.2));
      float y=h-${TOP.toFixed(1)}, wn=floor(vSeat.y+.5), tw=1.-mod(wn,2.), cols=mix(uGrid.y,uGrid.x,tw), wide=mix(3.95,5.7,tw), g=(s+wide)/(2.*wide)*cols, row=floor(y/uGrid.z);
      if (wn>-.5&&y>0.&&g>0.&&g<cols&&vW.y*uFlip>-2.) { float ci=floor(g), at=ceil(wn*.5)*uGrid.x+floor(wn*.5)*uGrid.y+ci, r=row<uGrid.w?texelFetch(uRank,ivec2(int(at),int(min(row,${ROWS-1}.))),0).r:1e12, on=clamp(uNow-r,0.,1.); if (on>0.) {
        float a=min(.36*2.*wide/cols,.335*uGrid.z), t=1.22; vec2 p=vec2((g-ci-.5)*2.*wide/cols,(row+.5)*uGrid.z-y)/a; float q=px/a, k=fract(sin(at*12.9898+row*78.233)*437.585); float turn=(s-((ci+.5)/cols*2.-1.)*wide)/6.*tw; vec3 N0=normalize(vOut), T0=normalize(cross(vec3(0.,1.,0.),N0)), N=N0*cos(turn)-T0*sin(turn), T=T0*cos(turn)+N0*sin(turn), e=vW-cameraPosition; float dz=max(.12,-dot(e,N)); vec2 E=clamp(vec2(dot(e,T),e.y*uFlip)/dz,-2.5,2.5); if (tw>.5) p.x=sin(turn)*6./a; vec2 rest=vec2(wide/cols,.5*uGrid.z)/a-abs(p); float soft=smoothstep(0.,.55,min(rest.x,rest.y)); float d; vec3 c=cell(p,E,k,t,q,d); float fine=smoothstep(1.1,.45,q);
        float in1=smoothstep(q,-q,d), rand=smoothstep(.26+q,.26-q,d)*(1.-in1); vec2 rp=vec2(atan(p.x,p.y-.2)*2.6,0.); diffuseColor.rgb=mix(diffuseColor.rgb,hex(206.,176.,146.)*(.72+.28*step(.12,abs(fract(rp.x)-.5)*2.)),rand*on*fine);
        lamp=mix(vec3(1.,.55,.20)*.34*exp(-max(d,0.)*1.7)*soft*(1.-in1),c,in1*fine)*on; lamp+=vec3(1.,.55,.20)*(1.-fine)*.42*on*smoothstep(1.6,.0,d-q*.4)*mix(soft,1.,smoothstep(1.,3.,q)); diffuseColor.rgb*=1.-in1*on*fine; } }`,glow:'lamp' }), old=m.onBeforeCompile; m.onBeforeCompile=(q,r)=>{ old(q,r); q.vertexShader='attribute vec2 seat; uniform float uLong;\n'+q.vertexShader; }; return m; };
  const stone=W.paint({ key:'steen',head:MASON,mirror:.03,color:'vec3 g=inverseTransformDirection(normalize(vNormal),viewMatrix); if (vGloss<.1) diffuseColor.rgb=mason(diffuseColor.rgb,abs(g.x)>.7?vW.z:vW.x,vL.y+100.)*mix(vec3(.70,.72,.62),vec3(1.),smoothstep(-3.,4.,vL.y+3.*step(3.,vW.y)));' });
  const fort=group(root), solid=(p,g,m)=>{ const o=new THREE.Mesh(g,m); o.castShadow=o.receiveShadow=true; o.frustumCulled=false; p.add(o); return o; }, tower=solid(fort,S.shaft,wall(1)), base=solid(fort,S.foot,stone), top=solid(fort,S.crown,stone);
  // Spiegelbeeld in de gracht.
  const twin=group(root); twin.scale.y=-1; twin.position.y=-6.4; const wet=solid(twin,S.shaft,wall(-1)), cap=solid(twin,S.crown,stone); wet.castShadow=cap.castShadow=false; wet.receiveShadow=cap.receiveShadow=false;
  // Witte vlag boven de poorttoren.
  const flag=new THREE.Mesh(new THREE.PlaneGeometry(5.4,3.4,26,8).translate(2.75,0,0),W.paint({ key:'vlag',options:{ vertexColors:false,color:'#efe4d6',side:2,roughness:1 },vert:'float f=position.x/5.4; transformed.z+=(sin(position.x*1.5-uTime*3.2)*.45+sin(position.x*2.9-uTime*4.7+position.y)*.14)*f; transformed.y-=f*f*.7; transformed.x-=f*.35;',color:'diffuseColor.rgb*=.88+.16*sin(vL.x*1.5-uTime*3.2+.8);',glow:'diffuseColor.rgb*vec3(.42,.30,.34)' })); flag.position.set(10.1,9.1,DEEP); flag.rotation.y=.35; top.add(flag);
  // Hooguit gebruikt bij heel gekke gokken: de aarde en de maan.
  const globe=earthBall(space,900,V(-.8,.45,.42).normalize(),u.uTime), moon=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),W.paint({ key:'maan',options:{ vertexColors:false,roughness:1 },color:'vec3 n=normalize(vL); float a=texture2D(uGrit,n.xy*.35+n.z*.2).r, b=texture2D(uGrit,n.yz*1.1+n.x*.5).g; diffuseColor.rgb=mix(hex(168.,160.,160.),hex(244.,236.,224.),smoothstep(.35,.62,a*.7+b*.3));',glow:'diffuseColor.rgb*vec3(.55,.5,.5)' })); root.add(moon);

  let want=-1, now=0, H=LOW, goal=LOW, level=null;
  function plan(n) { // welke cel is de hoeveelste
    const L=LEVELS.find(q=>n<=q[3]), [tc,cc,p]=L, base=Math.floor((LOW-TOP-.9)/p); let rows=Math.max(base,Math.ceil(n/(4*tc+3*cc))), used, spots; own.uGrid.value.set(tc,cc,p,1e9); rank.fill(1e12);
    for (;; rows++) { used=Math.min(rows,ROWS); goal=Math.max(LOW,TOP+rows*p+.9); spots=[]; for (let r=0; r<used; r++) for (let w=0, c=0; w<7; w++) for (let i=0, k=w%2?cc:tc; i<k; i++, c++) { const y=goal-TOP-(r+.5)*p; if (w===3&&y-p*.5<8||y-p*.5<.2) continue; spots.push([c,r,tc===1?FIRST.indexOf(r*7+w):rnd(r*41+c*7+3)]); } if (n<=spots.length||rows>=ROWS) break; } // rond de poort is geen plaats
    spots.sort((a,b)=>a[2]-b[2]).forEach(([c,r],i)=>rank[r*32+c]=i); own.uGrid.value.w=n<=spots.length?used:1e9; table.needsUpdate=true; level=L;
  }
  const see=lens(scene,item,{ near:2,far:9000,room:.96 }), F=V(), U=V(), X=V(); let first=true, lit='', s=0;
  return { width:8,height:6,dir:[0,.15,1],look:[0,.6,0],
    set(n) { if (n===want) return; const old=want; want=n; if (n) { const L=level; plan(n); if (L!==level||old<=0) now=0; } },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      if (first||!dt) { now=want; H=want?goal:LOW; } else { const k=glide(dt,4.5), to=want||0; now=to<4000&&now<4000?now+(to-now)*k:Math.expm1(Math.log1p(now)+(Math.log1p(to)-Math.log1p(now))*k); if (Math.abs(to-now)<Math.max(.03,to*.002)) now=to; const g=want?goal:LOW; H=Math.exp(Math.log(H)+(Math.log(g)-Math.log(H))*k); if (Math.abs(g-H)<g*.0008) H=g; }
      u.uTime.value=t; u.uBack.value=Math.max(60,see.dist-DEEP); own.uNow.value=now; const orbit=H>SKY, h=orbit?5000:H, l=Math.log10(H); land.visible=!orbit; space.visible=orbit; u.uDrop.value=Math.max(0,H-LOW); u.uHigh.value=orbit?2:smooth(3.7,4.75,l)*.95; twin.visible=town.lake.visible=H<900;
      const long=Math.min(h-FOOT,5200); own.uLong.value=long; tower.scale.y=long; tower.position.y=h-long; top.position.y=h; base.visible=!orbit&&H<4000; if (twin.visible) { wet.scale.y=long; wet.position.y=h-long; cap.position.y=h; }
      // De camera ziet eerst het hele fort en klimt daarna mee met de omloop, met de stad steeds dieper onder zich.
      const up=smooth(1.55,2.7,l), away=smooth(2.1,3.4,l), show=Math.min(h,mix(LOW,72,smooth(1.4,2.2,l))), slim=smooth(.8,.4,see.wide), sky=smooth(1.15,.8,see.wide)*mix(26,58,slim)*(1-away), near=now>0?smooth(1.42,.98,Math.log10(Math.max(1,now)))*(level===LEVELS[0]?1:0):0, w=mix(mix(37,35.5,slim),17.4,near)*(1+.34*smooth(1.15,.8,see.wide)*smooth(4.4,4.9,l)); see.near=orbit||H>300?8:2; see.far=orbit?2e4:3e6; see.turn=mix(.20,.36,up)+.010*Math.sin(t*.12); see.tilt=mix(mix(.085,.20,smooth(1.38,1.9,l)),.46,away); see.used=0;
      see.put(-w,h-show*.5,DEEP+R); see.put(w,h-show*.5,DEEP+R); see.put(10,h+mix(mix(11.6,2.4,near),9,away)+sky*(1-near*.6),DEEP); see.put(0,h-show-mix(3,0,up),mix(mix(DEEP+27,DEEP+10,near),DEEP+R,up));
      const C=Math.cos(see.tilt); F.set(Math.sin(see.turn)*C,Math.sin(see.tilt),Math.cos(see.turn)*C); X.set(Math.cos(see.turn),0,-Math.sin(see.turn)); U.crossVectors(F,X); const far=(o,x,y,d)=>o.set(0,h,0).addScaledVector(F,-d).addScaledVector(X,x*.36*Math.min(1.3,see.wide)*(d+190)).addScaledVector(U,y*.32*(d+190));
      const o=smooth(4.7,8.2,l); if (orbit) { const d=mix(1100,4200,o); far(globe.all.position,mix(.2,.62,o),mix(-2.4,-.78,o),d); globe.all.rotation.set(.3,t*.004+2.2,.2); globe.sync(); }
      moon.visible=l>4.4; if (moon.visible) { far(moon.position,-.66,mix(1.15,.62,o),2600); moon.scale.setScalar(mix(110,235,o)*Math.min(1,see.wide+.2)*smooth(4.4,4.8,l)); }
      const key=[h.toFixed(1),orbit].join(); if (key!==lit) { lit=key; const Q=Math.min(78,46+h*.3); Object.assign(sun.shadow.camera,{ left:-Q,right:Q,top:Q,bottom:-Q,near:1,far:420 }); sun.shadow.camera.updateProjectionMatrix(); sun.target.position.set(0,Math.max(8,h-52),6); sun.position.copy(sun.target.position).addScaledVector(GLOW,200); sun.shadow.needsUpdate=true; }
      first=false;
    } };
}
// De volgorde van de eerste cellen: eerst rond de poort, waar de camera dichtbij staat, dan steeds verder opzij (rij × 7 + muurdeel).
const FIRST=[9,11,3,25,16,4,18,2,23,10,12,8,5,15,19,1,22,26,13,7,20,0,14,6,27,21];
fortress.pieces=[parts];
