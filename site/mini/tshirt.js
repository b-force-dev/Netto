/* Een wit T-shirt aan de waslijn in de zon, met zoveel liter water als je gokt, op ware grootte: flessen, een teil, dan loopt de binnenplaats vol.
   Staat het water hoog genoeg, dan gaat het shirt zwemmen; bij een gekke gok is het dorp een zee en het shirt een zeil. */
import * as THREE from 'three';
import { matte } from '../studio.js';
import { V, clamp } from '../worlds.js';
import { bake } from '../craft.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { lens } from './optics.js';
import { LONG, TIP, shirt } from './cloth.js';
import { FULL, HANG, KEY, LINE, RELIEF, SKY, TUB, WALL, bottle, cord, cork, dome, greenery, lemon, lineAt, litres, peg, shared, tub, village, walls, water, wood } from './patio.js';

const mix=(a,b,k)=>a+(b-a)*k, FLOOR=24000, RISE=.45, BOTTLES=9, SWIM=1.12, BRIM=FULL+WALL*FLOOR, PEG=.166, CLIP=.366; // tot de rand van de muur past 24 vierkante meter vloer maal de hoogte
// Hoogte van het water op de plaats. Een klein beetje staat al zichtbaar hoog, zodat elke stap telt; bij de rand van de muur klopt de inhoud. Boven de muur loopt ook het dorp onder, steeds langzamer.
const depth=n=>n<=FULL?0:n<=BRIM?WALL*((n-FULL)/(BRIM-FULL))**RISE:WALL+19*(Math.log10(n/BRIM)/(9-Math.log10(BRIM)))**.85;
const inTub=n=>{ let a=0, b=TUB.h-.012; if (n>=FULL) return b; for (let i=0; i<22; i++) { const m=(a+b)/2; if (litres(m)<n) a=m; else b=m; } return a; };

// Plooien die vanaf de knijpers uitwaaieren.
const DRAPE=`float drape(vec2 q){ float a=abs(q.x), h=0.; vec2 e=vec2(a-.19,-.031-q.y); float d=length(e), t=atan(e.x,e.y+.02); h+=.0075*sin(t*9.+sin(q.x*7.)*1.4+.6)*smoothstep(.015,.10,d)*exp(-d*3.4); e=vec2(a-.392,-.165-q.y); d=length(e); t=atan(e.x,e.y+.02); h+=.004*sin(t*8.+1.)*smoothstep(.01,.05,d)*exp(-d*9.); return h; }`;
const linen=u=>{ const m=new THREE.MeshStandardMaterial({ color:'#e9e5dd',roughness:.96,side:2 }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{ uSun:u.uSun,uGrit:u.uGrit }); s.vertexShader='attribute float aDent; attribute vec3 aTrim, aFlat; varying float vDent; varying vec3 vTrim, vFlat;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDent=aDent; vTrim=aTrim; vFlat=aFlat;');
  s.fragmentShader='varying float vDent; varying vec3 vTrim, vFlat; uniform vec3 uSun; uniform sampler2D uGrit; '+RELIEF+DRAPE+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float in_=gl_FrontFacing?1.:0., px=fwidth(vFlat.y)*.7; float hem=1.-smoothstep(.0012,.0012+px+.0006,abs(vTrim.x-.021)), cuff=1.-smoothstep(.0012,.0012+px+.0006,abs(vTrim.z-.020)), band=1.-smoothstep(.018,.019+px,vTrim.y), line=1.-smoothstep(.0014,.0014+px+.0006,abs(vTrim.y-.020)); float rib=.5+.5*sin(vFlat.x*2400.); float weave=texture2D(uGrit,vFlat.xy*6.).a;
      diffuseColor.rgb*=(1.-.13*max(hem,max(cuff,line)))*(1.-.05*band*rib)*(.955+.06*weave); diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.76,.88),clamp((gl_FrontFacing?vDent:-vDent)*1.7,0.,1.)); diffuseColor.rgb*=mix(vec3(.80,.80,.84),vec3(1.),in_);`)
    .replace('#include <normal_fragment_maps>',`{ vec2 q=vFlat.xy; q.x+=.03*sin(q.y*9.); float r=texture2D(uGrit,q*vec2(.80,.24)+.13).r*.62+texture2D(uGrit,vec2(q.x+q.y*.5,q.y-q.x*.35)*vec2(1.7,.75)+.5).g*.38; normal=relief(normal,-vViewPosition,((r-.5)*.013+drape(vFlat.xy))*(gl_FrontFacing?1.:-1.)*smoothstep(.0,.05,vTrim.x)*smoothstep(.0,.04,vTrim.y)); }`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{ vec3 L=normalize((viewMatrix*vec4(uSun,0.)).xyz); totalEmissiveRadiance+=vec3(1.,.93,.80)*.34*max(-dot(normalize(normal),L),0.); }'); }; return m; };
const rig=()=>bake((g,{ rod,ball,disc })=>{ rod(g,'#b98552',[0,.02,0],[0,2.22,-.0],.021); rod(g,'#c99561',[-.56,2.0,.0],[.56,2.0,.0],.013); ball(g,'#d9a86f',0,2.23,0,.030); for (const s of [-1,1]) { rod(g,'#efe6d0',[s*.27,1.29,.17],[s*.36,.31,.10],.0035); rod(g,'#efe6d0',[0,2.18,0],[s*.55,2.0,0],.003); } disc(g,'#8f6a44',0,.160,0,.342,.02,.342,40); });

let shapes;
export function tShirt(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent; shapes??={ wood:wood(),cord:cord(),tub:tub(),bottle:bottle(),cork:cork(),peg:peg(),lemon:lemon(),village:village(),rig:rig() };
  const u=shared(); dome(root,SKY,u); mood(root,{ sky:1.40,skyColor:'#cfe2ff',groundColor:'#c79a72',key:3.5,keyColor:'#fff0d2',rim:.7,rimColor:'#ffd9a8' }); scene.fog=new THREE.Fog('#cee6ee',30,1400);
  const [,sun,back]=scene.children.filter(o=>o.isLight); back.position.set(4,4,-6); sun.position.copy(KEY).multiplyScalar(12); scene.add(sun.target); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.012; sun.shadow.radius=2.2; Object.assign(sun.shadow.camera,{ left:-2.7,right:2.7,top:2.5,bottom:-2.3,near:4,far:20 });
  const paint=matte(), home=group(root); walls(home,u); const things=mesh(home,shapes.wood,paint); things.castShadow=things.receiveShadow=true; greenery(home,u); mesh(home,shapes.cord,paint).castShadow=true; const town=mesh(root,shapes.village,paint);
  const pool=water(root,u), cloth=shirt(), wear=group(root), tee=mesh(wear,cloth.geometry,linen(u)); tee.castShadow=tee.receiveShadow=true; tee.frustumCulled=false;
  const pegs=[-CLIP,-PEG,PEG,CLIP].map(x=>{ const p=mesh(home,shapes.peg,paint,x,lineAt(x)-.004,0); p.castShadow=true; return p; });
  const bath=group(root), basin=mesh(bath,shapes.tub,paint), mast=mesh(bath,shapes.rig,paint); basin.castShadow=basin.receiveShadow=mast.castShadow=true;
  const still=new THREE.ShaderMaterial({ transparent:true,uniforms:u,vertexShader:'varying vec3 w; varying float r; void main(){ r=length(position.xz); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',fragmentShader:`varying vec3 w; varying float r; uniform sampler2D uWave; ${SKY} void main(){ vec3 d=normalize(w-cameraPosition); vec2 n=(texture2D(uWave,w.xz*.5+uTime*.02).rg-.5)*.5; vec3 N=normalize(vec3(n.x*.25,1.,n.y*.25)), q=reflect(d,N); float f=.03+.97*pow(1.-max(dot(-d,N),0.),4.2); vec3 c=mix(hex(76.,186.,200.),heaven(vec3(q.x,abs(q.y),q.z)),clamp(f+.12,0.,1.)); c*=.82+.18*smoothstep(1.,.86,r); c+=pow(max(dot(q,uSun),0.),300.)*2.; gl_FragColor=vec4(c,.86);
    #include <colorspace_fragment>
  }` }), fill=mesh(bath,new THREE.CircleGeometry(1,48).rotateX(-Math.PI/2),still);
  const glass=new THREE.MeshPhysicalMaterial({ color:'#bfeaf0',roughness:.06,transparent:true,opacity:.42,depthWrite:false,specularIntensity:1 }), inside=new THREE.MeshStandardMaterial({ color:'#5cc3d6',roughness:.12,transparent:true,opacity:.78 }), shelf=group(home), row=[]; for (let i=0; i<BOTTLES; i++) { const b=group(shelf); const a=mesh(b,shapes.bottle,inside); a.scale.set(.90,.90,.90); a.position.y=.006; mesh(b,shapes.bottle,glass).renderOrder=2; mesh(b,shapes.cork,paint).castShadow=true; a.castShadow=true; row.push(b); }
  const fruit=new THREE.InstancedMesh(shapes.lemon,paint,HANG.length+5); fruit.castShadow=true; fruit.frustumCulled=false; root.add(fruit); const o=new THREE.Object3D();

  /* ---------- het shirt ---------- : hangen, zwemmen of zeilen */
  const hangers=[-1,1].flatMap(s=>[[.178,-.027,PEG-.009],[.190,-.031,PEG],[.202,-.035,PEG+.009],[.385,-.160,CLIP-.010],[.400,-.167,CLIP+.006]].map(([x,y,to])=>[cloth.near(s*x,y),s*to])), yard=[-1,1].flatMap(s=>[[.12,-.006],[.18,-.028],[TIP[0],TIP[1]],[.30,-.095],[.402,-.168]].map(([x,y])=>[cloth.near(s*x,y),s*x*1.10])), corners=[-1,1].map(s=>[cloth.near(s*.268,-LONG),s*.27]);
  const gust=[0,0,0]; let mode=-1, clock=0; const anchor=V(), was=V();
  const breeze=(t,k)=>(x,y,z,f)=>{ const g=.55+.45*Math.sin(t*.63)+.35*Math.sin(t*1.37+1.); f[0]=k*(.5*Math.sin(t*.9+y*3.)+.25); f[1]=.12*k*Math.sin(t*1.3+x*6.); f[2]=k*(.9*g+.55*Math.sin(t*2.1+x*5.+y*4.)-.25); };
  function swim(t) { const R=cloth.rest; return (i,f)=>{ const x=R[i*3], y=R[i*3+1], z=R[i*3+2], a=Math.abs(x), s=Math.sign(x), w=1.075+.075*Math.min(1,-2*y/LONG); f[0]=x*w; f[1]=z*.6+.018*Math.sin(t*2.0-y*9.)+.018*Math.sin(t*1.3+x*19.-y*4.)+.042; f[2]=-(y+.36); f[3]=80; const e=y>-.34?Math.max(0,a-(.245)):0; if (e>0) { const p=t*1.9+(s>0?0:Math.PI), k=Math.cos(p); f[0]=s*(.245*w+e*(.95-.35*Math.abs(k))); f[1]=z*.6+Math.max(-.03,e*Math.sin(p))+.030; f[2]=-(y+.36)-e*.95*k; } }; }
  function sail(h,t) {
    if (mode===0) cloth.step(h,{ pins:hangers.map(([i,x])=>[i,x,lineAt(x)-LINE-.012,0]),wind:breeze(t,1),gravity:5.2 });
    else if (mode===1) cloth.step(h,{ guide:swim(t),gravity:0,drag:.93 });
    else cloth.step(h,{ pins:[...yard.map(([i,x])=>[i,x,-.004,.016]),...corners.map(([i,x])=>[i,x,-LONG+.012,.17])],wind:(x,y,z,f)=>{ f[0]=.2*Math.sin(t); f[1]=.1; f[2]=2.6+.6*Math.sin(t*1.7+x*4); },gravity:3.5,times:5 });
  }
  function run(steps,t) { for (let i=0; i<steps; i++) sail(1/90,t+i/90); cloth.dress(); }

  const view=lens(scene,item,{ near:.05,far:4200,room:.96 }), goal=Array.from({ length:7 },()=>V()), pts=goal.map(()=>V()), s={ turn:0,tilt:.1,l:0 }; let n=0, first=true, late=0;
  function aim(n,y,l,tall) {
    if (mode===2) { const k=smooth(4.4,9,l), r=mix(1.35,3.0,k); [[-r*mix(1,.8,tall),y,0],[r*mix(1,.8,tall),y,0],[0,y+2.45+1.2*k,0],[0,y-.35-.5*k,.6],[0,y,0],[0,y,0],[0,y+1,0]].forEach((p,i)=>goal[i].set(...p)); return [.11,mix(.17,.075,k)]; }
    if (mode===1) { const k=smooth(SWIM,WALL,y); [[-.95-.5*k,y,0],[1.0+.5*k,y,0],[0,y+.25,-.75],[0,y-.10,1.15],[0,y,.3],[0,y,.3],[0,y,.5]].forEach((p,i)=>goal[i].set(...p)); return [.10,.58]; }
    const few=n&&n<30?1-smooth(9,30,n):0, w=n?mix(1.12,.74,tall)-.10*few:mix(.98,.60,tall); [[-w,1.2,0],[w,1.2,0],[0,n?2.72+.1*tall:2.74,-1.2],[0,n?-.02:.46,.52],[-w,LINE,0],[w,LINE,0],[0,1,0]].forEach((p,i)=>goal[i].set(...p)); return [.10,mix(.115,.175,smooth(.004,.25,y))+.02*few];
  }
  return { width:6,height:4,dir:[0,.15,1],look:[0,.5,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { const glow=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; }
      u.uTime.value=t; const k=first?1:glide(dt,4.2), L=Math.log10(Math.max(1,n)), tall=smooth(1.05,.62,view.wide||1); s.l+=(L-s.l)*(first?1:glide(dt,4.5)); if (Math.abs(L-s.l)<.0008) s.l=L;
      const real=n?s.l===L?n:10**s.l:0, y=depth(real), level=y, next=y<SWIM?0:real<=BRIM*1.02?1:2, tubbed=real>=BOTTLES+1;
      u.uLevel.value=level; u.uPlas.value=clamp((real-FULL)/520); u.uSea.value=smooth(WALL-.4,WALL+3,level); pool.mesh.visible=real>FULL; pool.mesh.position.set(0,Math.max(level,.0035),level<WALL-.05?1.85:-900); const wide=level<WALL-.05?[4.0,6.7]:[6000,3400]; pool.mesh.scale.set(wide[0],1,wide[1]);
      const heave=.05*u.uSea.value, bob=heave*Math.sin(t*1.1), boat=next===2;
      anchor.set(0,next===0?LINE:next===1?level+.012*Math.sin(t*1.3):level+1.985+bob-.10,[0,.52,.05][next]);
      const fresh=mode<0; if (next!==mode) { if (!fresh) cloth.move(was.x-anchor.x,was.y-anchor.y,was.z-anchor.z); mode=next; late=0; }
      was.copy(anchor); wear.position.copy(anchor); wear.rotation.set(0,0,0); if (boat) { wear.rotation.z=.035*Math.sin(t*.9); }
      if (fresh) run(260,t); else if (!dt) { if (late++<1) run(200,t); } else { clock+=Math.min(dt,.05); let q=0; while (clock>1/90&&q++<3) { clock-=1/90; sail(1/90,t); } if (q>2) clock=0; cloth.dress(); }

      // Flessen, dan de teil, en als er een zee is vaart de teil.
      const count=real&&!tubbed?Math.ceil(real-1e-6):0; row.forEach((b,i)=>{ b.visible=i<count; const c=(count-1)/2, r=count>5?i%2:0; b.position.set((i-c)*(count>5?.075:.105),0,.36+r*.115); b.rotation.y=i*1.7; });
      bath.visible=tubbed; mast.visible=boat; const wet=inTub(real); fill.visible=tubbed&&!boat&&(level<TUB.h); fill.position.y=Math.max(wet,level+.001); fill.scale.setScalar(mix(TUB.r0,TUB.r1,wet/TUB.h)-.012); if (boat) { bath.position.set(0,level-.10+bob,.05); bath.rotation.set(.03*Math.sin(t*.8),0,.035*Math.sin(t*.9)); } else { bath.position.set(0,0,TUB.z); bath.rotation.set(0,0,0); }
      const dry=home.visible=level<WALL+2.6; pegs.forEach((p,i)=>{ p.rotation.z=[.16,-.05,.06,-.13][i]+.02*Math.sin(t*1.4+i); }); town.visible=true;
      for (let i=0; i<HANG.length+5; i++) { const j=i-HANG.length; if (j<0) { o.position.set(...HANG[i]); o.rotation.set(.05*Math.sin(t+i),i,.06*Math.sin(t*1.2+i*2)); o.scale.setScalar(level<HANG[i][1]-.05&&dry?1:.001); } else { const x=[-.86,.74,-1.25,1.3,.15][j], z=[.30,.52,-.55,-.75,-.95][j]; o.position.set(x+.05*Math.sin(t*.3+j),level+.004+.006*Math.sin(t*1.4+j),z+.05*Math.cos(t*.25+j)); o.rotation.set(1.4+.1*Math.sin(t+j),j*2,.3); o.scale.setScalar(level>.075&&level<WALL?1:.001); } o.updateMatrix(); fruit.setMatrixAt(i,o.matrix); } fruit.instanceMatrix.needsUpdate=true;
      const at=boat?level:0; sun.target.position.set(0,at,-.1); sun.position.copy(KEY).multiplyScalar(12).add(sun.target.position);
      const [turn,tilt]=aim(real,level,s.l,tall); goal.forEach((g,i)=>pts[i].lerp(g,k)); s.turn=mix(s.turn,turn,k); s.tilt=mix(s.tilt,tilt,k); view.turn=s.turn; view.tilt=s.tilt; view.used=0; for (const p of pts) view.put(p.x,p.y,p.z); first=false;
    } };
}
