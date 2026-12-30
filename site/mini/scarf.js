// De oudste mens: een breiwerk op een schommelstoel. Elk levensjaar is één baan van de sjaal.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { framing } from './diorama.js';
import { follow, ground, mood } from './growth.js';
import { tamed } from './flow.js';
import { farGlow } from './backdrop.js';
import { tau } from './kit.js';

const SEAT=1.5, BAND=.235, WIDE=.86, WOOD='#8a4a24', DARK='#6b3519', LIGHT='#a9622f';
let shapes;
// Gedraaid hout tussen twee punten: dun aan de uiteinden, met ringen.
function turned(g,{ lathe },color,a,b,r,rings=1) {
  const A=V(...a), B=V(...b), L=A.distanceTo(B), p=[];
  for (let i=0; i<=28; i++) { const k=i/28, bulge=.62+.38*Math.sin(Math.PI*k), bead=rings?.3*Math.exp(-(((k-.22)/.025)**2))+.3*Math.exp(-(((k-.78)/.025)**2)):0; p.push([r*(bulge+bead),k*L]); }
  const m=lathe(g,color,[[0,0],...p,[0,L]],14); m.position.copy(A); m.quaternion.setFromUnitVectors(V(0,1,0),B.sub(A).normalize());
  return shine(m,.42);
}
const chair=()=>bake((g,t)=>{
  const { curve,box,ball }=t;
  for (const s of [-1,1]) {
    // Lange glijders, poten, armleuning.
    shine(curve(g,DARK,[[s*.82,.42,-2.05],[s*.82,.16,-1.35],[s*.82,.06,-.45],[s*.82,.07,.45],[s*.82,.2,1.2],[s*.82,.4,1.62]],.075),.4);
    turned(g,t,WOOD,[s*.82,.1,.72],[s*.72,SEAT-.05,.62],.085); turned(g,t,WOOD,[s*.82,.12,-.78],[s*.68,SEAT-.05,-.6],.085);
    turned(g,t,WOOD,[s*.84,SEAT,.5],[s*.98,SEAT+.86,.52],.07);
    shine(curve(g,LIGHT,[[s*.83,SEAT+1.0,-.86],[s*.95,SEAT+.97,-.4],[s*1.0,SEAT+.93,.2],[s*1.02,SEAT+.88,.72],[s*1.0,SEAT+.78,.9]],.085),.45); shine(ball(g,LIGHT,s*1.0,SEAT+.775,.905,.088),.45);
    for (const [y,z] of [[.42,-2.05],[.4,1.62]]) shine(ball(g,DARK,s*.82,y,z,.077),.4);
    turned(g,t,WOOD,[s*.8,SEAT-.02,-.7],[s*.92,SEAT+2.62,-1.32],.09);
    shine(ball(g,LIGHT,s*.925,SEAT+2.72,-1.345,.105,.13,.105),.5);
    turned(g,t,DARK,[s*.77,.62,.66],[s*.75,.62,-.68],.045,0);
  }
  turned(g,t,DARK,[-.77,.66,0],[.77,.66,0],.05,0); turned(g,t,DARK,[-.78,.86,.67],[.78,.86,.67],.05);
  // Kuipzitting met een ronde voorrand.
  shine(box(g,LIGHT,0,SEAT,0,1.86,.14,1.62,.07),.45);
  for (let i=0; i<7; i++) { const x=(i-3)*.225; turned(g,t,WOOD,[x*.95,SEAT+.04,-.7],[x*1.08,SEAT+2.2,-1.25],.043); }
  // Hoge kopplank met een golvende bovenrand.
  const top=t.plate(g,LIGHT,[[-.95,0],[.95,0],[.97,.3],[.74,.4],[.5,.44],[.24,.55],[0,.6],[-.24,.55],[-.5,.44],[-.74,.4],[-.97,.3]],.1,.03);
  top.position.set(0,SEAT+2.12,-1.23); top.rotation.x=-.23; shine(top,.45);
});
function cushion() {
  const c=new Clay('#3f7f86',.1);
  c.slab([0,SEAT+.2,.0],[1.6,.24,1.42],.12).rough((x,y,z)=>.05*Math.cos(x*1.6)*Math.cos(z*1.8)-.045*Math.exp(-((x*x+z*z)/.03)));
  return join([[c.build({cell:.05,box:[-.95,SEAT,-.85,.95,SEAT+.5,.85],shade:.5})],[orb(0,SEAT+.31,0,.07,.04,.07),'#f3e2bd']]);
}
// Een bol wol: draden in drie richtingen om een kern.
function yarn(color,x,y,z,r,seed=0) {
  const c=new THREE.Color(color), list=[[orb(x,y,z,r*.95,r*.95,r*.95,undefined,20),c.clone().multiplyScalar(.6).getStyle()]];
  for (let w=0; w<4; w++) {
    const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(w*1.1+seed,w*2.3+seed*.7,w*.8)), pts=[];
    for (let i=0; i<=150; i++) { const a=i/150*tau*7, k=(i/150-.5)*1.15, R=r*Math.cos(k)*1.0; pts.push(V(Math.sin(a)*R,Math.sin(k)*r,Math.cos(a)*R).multiplyScalar(1+.015*w).applyQuaternion(q).add(V(x,y,z))); }
    list.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),420,r*.055,5),c.clone().multiplyScalar(.85+.1*w).getStyle()]);
  }
  return list;
}
const basket=()=>join([...yarn('#e7b04a',.0,.62,.12,.33,1),...yarn('#6fae9c',-.3,.58,-.2,.3,2),...yarn('#f1e2c4',.3,.58,-.16,.3,3),
  [bake((g,{ rod,curve,ring,disc })=>{
    disc(g,'#8a5a2c',0,.06,0,.46,.08,.46,28);
    for (let r=0; r<8; r++) { const pts=[], y=.08+r*.065, R=.46+.15*Math.sin(r/8*1.5); for (let i=0; i<=48; i++) { const a=i/48*tau; pts.push([Math.sin(a)*(R+.022*Math.cos(a*12+r*Math.PI)),y,Math.cos(a)*(R+.022*Math.cos(a*12+r*Math.PI))]); } curve(g,r%2?'#c08a4c':'#a8733a',pts,.036); }
    for (let i=0; i<24; i++) { const a=(i+.25)/24*tau; rod(g,'#8a5a2c',[Math.sin(a)*.46,.06,Math.cos(a)*.46],[Math.sin(a)*.62,.62,Math.cos(a)*.62],.018); }
    ring(g,'#c9975a',0,.62,0,.615,.045).rotation.x=Math.PI/2;
  }),null]]);
const needles=()=>bake((g,{ rod,ball })=>{ for (const s of [-1,1]) { const a=[s*.62,SEAT+.62,.2], b=[-s*.5,SEAT+.47,.42]; shine(rod(g,'#d9dfe8',a,b,.026),.9); shine(ball(g,'#d8473f',a[0]+s*.03,a[1]+.01,a[2]-.01,.06),.7); } });

/* De weg van de sjaal: van de naalden over de voorrand naar de vloer, dan in ruime kringen om de stoel. */
const DROP=[[0,SEAT+.47,.2],[0,SEAT+.42,.5],[0,SEAT+.33,.76],[0,SEAT+.12,.94],[0,SEAT-.3,1.02],[.02,.72,1.12],[.05,.24,1.35],[.12,.08,1.75]];
function makeScarf() {
  const list=DROP.map(p=>V(...p)), TURNS=3;
  for (let i=3; i<TURNS*26; i++) { const a=i/26*tau, r=2.25+1.06*a/tau+.07*Math.sin(a*2.7); list.push(V(Math.sin(a)*r*1.06,.065,Math.cos(a)*r*.98)); }
  const path=new THREE.CatmullRomCurve3(list,false,'centripetal'); path.arcLengthDivisions=2400; path.updateArcLengths();
  const total=path.getLength(), N=1500, S=12, pos=[], nor=[], along=[], side=[], idx=[], shade=[], T=V(), B=V(), U=V();
  for (let i=0; i<=N; i++) {
    const s=total*i/N, u=i/N, p=path.getPointAt(u); path.getTangentAt(u,T);
    B.set(T.z,0,-T.x); if (s<3.2||B.lengthSq()<.05) B.lerp(V(1,0,0),1-Math.min(1,Math.max(0,(s-1.9)/1.6))); B.addScaledVector(T,-B.dot(T)).normalize(); U.crossVectors(T,B).normalize(); if (U.y<0&&s>2.4) { U.negate(); B.negate(); }
    if (s<=2.4&&U.z+U.y<0) { U.negate(); B.negate(); }
    for (let j=0; j<=S; j++) {
      const k=j/S*2-1, soft=.02*Math.sin(s*2.1+k*2)+.05*(noise(s*.9,k*1.2+5,3)-.5), curl=.035*k*k, h=.05*Math.sqrt(Math.max(0,1-k**6))+soft+curl;
      pos.push(p.x+B.x*k*WIDE/2+U.x*h,p.y+B.y*k*WIDE/2+U.y*h,p.z+B.z*k*WIDE/2+U.z*h); nor.push(U.x+B.x*k**5*.7,U.y+B.y*k**5*.7,U.z+B.z*k**5*.7); along.push(s); side.push(k);
    }
  }
  for (let i=0; i<N; i++) for (let j=0; j<S; j++) { const a=i*(S+1)+j, b=a+S+1; idx.push(a,b,a+1,a+1,b,b+1); }
  const g=new THREE.BufferGeometry(), put=(n,l,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(l,k));
  put('position',pos,3); put('normal',nor,3); put('along',along,1); put('side',side,1); g.setIndex(idx); g.computeVertexNormals();
  // De rand buigt om, zodat hij dik lijkt.
  return { g, path, total };
}
const TONES=['#f1e2c4','#e3a83f','#5fa695','#34497e','#d9839a','#8cb6cf','#f1e2c4','#8a5a86','#c9cf8a','#e9783f'];
function wool(end,band,rock) {
  const m=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.95,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{end,band,rock,tones:{value:TONES.map(c=>new THREE.Color(c))}});
    sh.vertexShader='attribute float along,side; uniform float rock; varying float vAlong,vSide;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAlong=along; vSide=side; transformed.y+=rock*position.z*(1.-smoothstep(.6,2.2,along));');
    sh.fragmentShader=`varying float vAlong,vSide; uniform float end,band; uniform vec3 tones[${TONES.length}];
      float wh(float x){ return fract(sin(x*91.7+4.1)*437.5); }
      vec3 tone(float i){ float k=mod(i,${TONES.length}.); vec3 c=tones[0]; ${TONES.map((_,i)=>`if (k>${i}.-.5) c=tones[${i}];`).join(' ')} return c*(.93+.14*wh(floor(i/${TONES.length}.)+k)); }
      `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float s=end-vAlong; if (s<0.) discard;
        float b=s/band, i=floor(b), fw=fwidth(b), f=fract(b);
        vec3 a=mix(tone(i),tone(i+1.),smoothstep(1.-max(.06,min(fw,.5)),1.,f)*.5);
        a=mix(a,vec3(.72,.55,.42),smoothstep(.55,1.6,fw));
        // Gebreide v-tjes: per steek twee schuine lusjes.
        float X=vSide*9., row=s*17.; vec2 st=vec2(fract(X)-.5,fract(row+abs(fract(X)-.5)*1.5)-.5);
        float seen=clamp(1.6-fwidth(row)*2.2,0.,1.), loop=smoothstep(.5,.12,abs(st.y))*smoothstep(.0,.12,abs(st.x))*smoothstep(.5,.4,abs(st.x));
        a*=mix(.86,.62+.5*loop,seen); a*=1.-.22*smoothstep(.82,1.,abs(vSide)); if (!gl_FrontFacing) a*=.72;
        diffuseColor.rgb=a;`);
  };
  return m;
}
function shadeBand(end) {
  const m=new THREE.MeshBasicMaterial({color:'#2a0710',transparent:true,depthWrite:false});
  m.onBeforeCompile=sh=>{ sh.uniforms.end=end;
    sh.vertexShader='attribute float along,side; varying float vAlong,vSide;\n'+sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed=vec3(position.x+side*normal.z*0.,.012,position.z); vAlong=along; vSide=side;');
    sh.fragmentShader='varying float vAlong,vSide; uniform float end;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif (vAlong>end+.12) discard; diffuseColor.a=.5*(1.-vSide*vSide)*smoothstep(2.0,3.2,vAlong);'); };
  return m;
}
const fringe=()=>join(Array.from({length:11},(_,i)=>{ const x=(i-5)/5*WIDE*.46; return [wire([[x,.03,0],[x+.02*Math.sin(i*3),.045,.12],[x+.05*Math.sin(i*2),.02,.3]],.026,5,6),TONES[1]]; }));

export function knitting(root,kit) {
  if (!shapes) shapes={ chair:chair(), cushion:cushion(), basket:basket(), needles:needles(), scarf:makeScarf(), fringe:fringe(), ball:join(yarn('#e3a83f',0,0,0,.26,4)) };
  mood(root,{sky:1.4,key:2.9,rim:2.6,keyColor:'#ffe9c8',rimColor:'#ffc9a6'});
  const { group,mesh }=kit, view={width:7.9,height:7.6,dir:[2.7,3.5,10],look:[0,0,0],halo:'#ffb978'};
  const all=group(root), frame=framing(all,view.dir,7.4,6.9), walk=follow(5), glow=farGlow(root), skin=matte();
  const tone=new THREE.Color(), a=new THREE.Color('#8f2c3a'), b=new THREE.Color('#b04a4c');
  ground(all,{rx:8.2,rz:7.4,fade:.6,color:(x,z)=>tone.copy(a).lerp(b,noise(x*.8+20,1,z*.8+20))});
  const seat=group(all); mesh(seat,shapes.chair,skin); mesh(seat,shapes.cushion,skin); mesh(seat,shapes.needles,skin); mesh(seat,shapes.ball,skin,-.52,SEAT+.55,-.2);
  const bag=mesh(all,shapes.basket,skin,-1.62,0,.42); bag.rotation.y=.4; blot(all,.95,.85,'#2a0710',.5,.02).position.set(-1.6,.02,.42);
  blot(all,1.55,1.9,'#2a0710',.5,.02);
  const end={value:0}, band={value:BAND}, rock={value:0};
  const strip=mesh(all,shapes.scarf.g,wool(end,band,rock)), under=mesh(all,shapes.scarf.g,shadeBand(end)), ends=mesh(all,shapes.fringe,skin);
  strip.frustumCulled=under.frustumCulled=false; under.renderOrder=1;
  const p=V(), T=V(), X=V(), U=V(), basis=new THREE.Matrix4(), far=shapes.scarf.total;
  return {
    ...view,
    set(n) { walk.set(n); },
    update(t,dt) {
      glow();
      const n=walk.step(dt), L=n?.2+tamed(n*BAND,38,far-.6):.62;
      end.value=L; band.value=n?(L-.2)/n:BAND;
      // De franje zit aan het oudste eind.
      const u=L/far; shapes.scarf.path.getPointAt(u,p); shapes.scarf.path.getTangentAt(u,T);
      X.set(T.z,0,-T.x); if (L<3.2) X.set(1,0,0); X.addScaledVector(T,-X.dot(T)).normalize(); U.crossVectors(T,X).normalize();
      ends.quaternion.setFromRotationMatrix(basis.makeBasis(X,U,T)); ends.position.copy(p); ends.visible=n>0;
      const sway=.045*Math.sin(t*1.25); seat.rotation.x=sway; rock.value=-sway;
      all.rotation.y=.04*Math.sin(t*.3);
      const r=L<4.2?1.7:2.75+1.06*Math.min(3,Math.max(0,(L-2.6)/19)**.86);
      frame([[-1.75,1.05,0,SEAT+2.85,-1.6,1.7],...(L>3?[[-r,r,0,.1,-r*.92,r*.95]]:[])]);
    },
  };
}
