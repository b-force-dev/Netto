/* Verspringen op het gouden uur. De landing ligt op ware grootte precies de gok voorbij de afzetbalk: een teen over de rand, een huppel,
   een zweefsprong, het stadion uit, over de stad en de zee, en ten slotte landt hij op de maan. Zonder gok ligt de bak glad te wachten. */
import * as THREE from 'three';
import { V, clamp } from '../worlds.js';
import { moonGeo } from '../scenery.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { dome, lens } from './optics.js';
import { AIR, PIT, SKY, SUN, gilt, ground, shared, stands, town, turf } from './goldenstadium.js';
import { pit, spray } from './sandpit.js';
import { POSES, blend, flying, longJumper } from './longjumper.js';
import { earthBall } from './planets.js';

const mix=(a,b,k)=>a+(b-a)*k, ORBIT=7.55, IDLE=2.6, MOON=26, LAMP=V(-.42,.42,.74).normalize();
// Ver weg: hoe ver hij al is (sp) en hoe hoog (up), bij log10 van de sprong in centimeters.
const ROAD=[[3.3,12,3.0],[3.7,24,7.5],[4,60,15],[4.4,150,34],[5,480,85],[6,3000,520],[7,11000,3000],[7.6,22000,9000]];
const road=l=>{ let i=0; while (i<ROAD.length-2&&l>ROAD[i+1][0]) i++; const a=ROAD[i], b=ROAD[i+1], k=smooth(0,1,clamp((l-a[0])/(b[0]-a[0])))*.35+.65*clamp((l-a[0])/(b[0]-a[0])); return [Math.exp(mix(Math.log(a[1]),Math.log(b[1]),k)),Math.exp(mix(Math.log(a[2]),Math.log(b[2]),k))]; };

export function longJump(root,kit,item) {
  const scene=root.parent, u=shared(); dome(root,SKY,u); scene.fog=null;
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight), land=kit.group(root), space=kit.group(root);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0004; sun.shadow.radius=3; scene.add(sun.target);
  ground(land,u); turf(land,u); stands(land,u); town(land,u); const sand=pit(land,u,item.signs), dust=spray(root,u);
  const him=new THREE.Group(); him.rotation.y=Math.PI/2; root.add(him); const athlete=longJumper(him,gilt(u,{ key:'springer',edge:1.15,options:{ roughness:.62 } }));

  /* Ver weg: de aarde blijft achter en de maan komt onder zijn hielen. */
  const earth=earthBall(space,60,LAMP,u.uTime), moon=new THREE.Mesh(moonGeo(),gilt(u,{ key:'maan',options:{ roughness:1 },head:'',glsl:'vec4 a=texture2D(uGrit,vL.xz*3.1+vL.y), b=texture2D(uGrit,vL.xz*11.+vL.y*3.), c=texture2D(uGrit,vL.xz*37.); diffuseColor.rgb*=(.62+.42*a.r+.22*b.g+.28*(c.a-.3))*.80;',bump:'{ vec2 push=vec2(0.); vec3 A=abs(vL); bool up=A.y>max(A.x,A.z), si=A.x>A.z; vec2 q=up?vL.xz:si?vL.zy+5.:vL.xy+9.; for (int i=0; i<4; i++) { float f=i==0?7.:i==1?17.:i==2?41.:97.; vec2 p=q*f+float(i)*3.7, id=floor(p); float h=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5), k=fract(h*57.3), r=.12+.26*h*h; vec2 d=fract(p)-.5-(vec2(h,k)-.5)*.42; float l=length(d)/r; if (k>(i<2?.45:.62)) push+=d/(r*max(l,.05))*(l<1.?l*l*1.5:-.9*exp(-(l-1.)*5.))*(1.-smoothstep(1.2,1.6,l))*(i==0?.6:1.); } vec4 g=texture2D(uGrit,q*23.); push+=(g.rg-.5)*.5; normal=normalize(normal+(viewMatrix*vec4(up?vec3(-push.x,0.,-push.y):si?vec3(0.,-push.y,-push.x):vec3(-push.x,-push.y,0.),0.)).xyz*.55); }' })); space.add(moon); moon.receiveShadow=true;
  let top=1; { const P=moon.geometry.attributes.position; let best=-1; for (let i=0; i<P.count; i++) { const l=Math.hypot(P.getX(i),P.getY(i),P.getZ(i)), y=P.getY(i)/l; if (y>best) { best=y; top=l; } } }

  const see=lens(scene,item,{ near:.05,far:200000,room:.94 }), P=V(), put=(x,y,z)=>see.put(x,y,z);
  let n=0, first=true, out=null, range=0; const s={ l:IDLE,idle:1 };
  return { width:9,height:5,dir:[-.4,.15,1],look:[3,1,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=n?Math.log10(Math.max(1,n)):IDLE, k=glide(dt,4.2); s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0008) s.l=lg; s.idle+=((n?0:1)-s.idle)*glide(dt,5); if (s.idle<.004) s.idle=0; if (s.idle>.996) s.idle=1;
      const l=s.l, g=.01*(l===lg&&n?n:10**l), orbit=l>ORBIT, idle=s.idle; u.uTime.value=t; see.used=0;
      if (orbit!==out) { out=orbit; land.visible=!orbit; space.visible=orbit; u.uSpace.value=orbit?1:0; hemi.color.set(orbit?'#5a5f96':'#c9c2dc'); hemi.groundColor.set(orbit?'#2a2438':'#c99a68'); hemi.intensity=orbit?.7:1.35; sun.color.set(orbit?'#fff0dc':'#ffc27a'); sun.intensity=orbit?4.6:5.2; rim.color.set('#ffd9a8'); rim.intensity=orbit?2.4:.35; rim.position.set(orbit?5:-5,3,orbit?-6:4); }
      him.visible=idle<.5; const fly=orbit?1-smooth(8.45,8.95,l):smooth(3.55,3.72,l), hop=smooth(.5,1.6,l), far=smooth(1.75,2.45,l);
      // De houding: staan, hurken, een echte landing, of zweven.
      const still=blend(blend(POSES.stand,POSES.hop,hop),POSES.land,far), o=blend(still,flying(.85+.42*Math.sin(t*.55)),fly), breathe=(1-far)*.012*Math.sin(t*1.7); o.ty=[o.ty[0],o.ty[1],o.ty[2]+breathe];
      if (!orbit) {
        const [sp,up]=road(l), J=athlete.set(o,1-fly,1.0); // op de grond telt eerst de teen, daarna de hiel
        const heel=g-.27*(1-smooth(.12,.62,g))*(1-far*.0)+.0, x=mix(heel,Math.min(sp,g*.62),fly), y=mix(.014*smooth(.2,.5,g)-.045*far,up,fly); him.position.set(x+.0*J.P.o[0],y,0); him.rotation.z=0; P.set(x,y,0);
        const dig=(1-idle)*(1-fly)*mix(.10,1,smooth(1.0,2.5,l)); sand.v.uMark.value=mix(g-.02*(1-far),g,far); sand.v.uDig.value=l<3.62&&g<PIT-.6?dig*(l<.35?.0+l*2.85:1):0; sand.v.uFeet.value=mix(.09,.105,far);
        const D=dust.v; D.uMode.value=fly>.5?1:0; if (fly>.5) { D.uAt.value.set(x-.1,y+.25,0); D.uPath.value.set(x,Math.max(.1,y),Math.min(x*.98,16),.25); D.uK.value=smooth(.5,1,fly)*(1-smooth(4.6,5.6,l)); } else { D.uAt.value.set(g,.0,0); D.uK.value=(1-idle)*smooth(1.35,2.5,l)*(1-smooth(0,.5,fly)); D.uPh.value=.235+.02*Math.sin(t*.8); D.uFoot.value=.11; }
        const wide=smooth(1.0,1.75,see.wide), slim=smooth(1.05,.72,see.wide), away=smooth(3.55,4.0,l); D.uPix.value=.0011;
        see.turn=mix(mix(mix(.62,.80,slim),.93+.08*slim,smooth(1.6,2.6,l))+.12*smooth(3.0,3.5,l),1.02,away); see.turn=mix(see.turn,.98,idle)+.015*Math.sin(t*.15); see.tilt=mix(mix(mix(.10,.085,smooth(.5,2,l)),.13,smooth(2.6,3.4,l)),mix(.05,.16,smooth(4.2,6.2,l)),away); see.tilt=mix(see.tilt,.105,idle); see.near=.05; see.far=200000; u.uHaze.value=900+y*30+g*.004;
        if (idle<1) { const w=1-idle; if (away<1) { const q=(1-away)*w; const A=(X,Y,Z)=>put(mix(x,X,q),mix(y+.9,Y,q),mix(0,Z,q)); const near=.68*slim*smooth(1.8,2.7,l), bx=mix(-.35,x-1,near); A(bx,-.05,.62); A(bx,-.05,-.62); A(x+.45+.55*far,-.08,.5); A(x+.25+.5*far,mix(1.95,1.75,far),0); A(x+.30+.62*hop,1.2,.3); A(x-.55-.3*far,mix(1.95,1.75,far),0); A(x-.1,-.14,.9); }
          if (away>0) { const R=mix(1.7,2.25,smooth(4.5,7,l)); for (const q of [-1,1]) { put(x+q*R*.9*Math.cos(see.turn),y+.9,-q*R*.9*Math.sin(see.turn)*-1); put(x,y+.95+q*R*.78,0); } if (away<1||l<4.6) put(x-3.2*(1-smooth(3.9,4.6,l)),y-1.2*(1-smooth(3.9,4.6,l)),0); } }
        if (idle) { const q=idle, B=(X,Y,Z)=>put(mix(x,X,q),mix(.9,Y,q),mix(0,Z,q)); B(-1.4,.3,-1.2); B(-.4,0,1.7); B(4.4,-.16,1.7-.9*slim); B(4.4,.1,-1.7+.8*slim); B(-1,3.6+.6*slim,-2); }
        const r=clamp(4+g*.5,4.5,16), c=sun.shadow.camera; const cx=fly>.5?x:mix(g*.6,2,idle); sun.target.position.set(cx,fly>.5?y:0,0); sun.position.copy(sun.target.position).addScaledVector(SUN,60); if (Math.abs(range-r)>.02) { range=r; Object.assign(c,{ left:-r,right:r,top:r*.6,bottom:-r*.6,near:5,far:120 }); c.updateProjectionMatrix(); sun.shadow.normalBias=.008+r*.0012; }
      } else {
        const q=smooth(7.6,8.95,l), J=athlete.set(o,1-fly,1.0); void J; const lift=mix(8.5,0,smooth(8.0,8.95,l)); him.position.set(0,lift*fly-.03*(1-fly),0); P.set(0,him.position.y,0); see.turn=mix(.85,.55,q)+.02*Math.sin(t*.12); see.tilt=mix(.02,.10,q); see.near=.1; see.far=3000;
        const y=him.position.y; put(-1.7,y+.9,0); put(1.7,y+.9,0); put(0,y+2.35,0); put(0,y-mix(.55,.45,q),0); put(1.4,y,0);
        const c=Math.cos(see.turn), sn=Math.sin(see.turn), lay=(m,D,sx,sy)=>{ sx*=clamp(see.wide/1.32,.6,1.25); m.position.set(-sn*D+c*sx*D*.42,y+sy*D*.32,-c*D-sn*sx*D*.42); };
        const sm=mix(7,MOON,smooth(7.9,8.9,l)); moon.scale.setScalar(sm); moon.rotation.set(0,0,0); lay(moon,120,.62,.35); const near=smooth(7.7,8.95,l); moon.position.lerp(V(0,-top*MOON,0),near); lay(earth.all,mix(70,330,smooth(7.55,8.9,l)),mix(-.45,-.62,q),mix(-1.6,.58,q)); earth.all.rotation.set(.3,t*.01+1,.2); earth.sync();
        const D=dust.v; D.uMode.value=0; D.uAt.value.set(0,0,0); D.uK.value=(1-fly)*.9; D.uPh.value=.42+.03*Math.sin(t*.5); D.uPix.value=.0011;
        sun.target.position.set(0,y,0); sun.position.copy(sun.target.position).addScaledVector(LAMP,60); const C=sun.shadow.camera; if (range!==3.2) { range=3.2; Object.assign(C,{ left:-3.2,right:3.2,top:3.2,bottom:-3.2,near:20,far:100 }); C.updateProjectionMatrix(); sun.shadow.normalBias=.012; }
      }
    }};
}