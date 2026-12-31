// Een goudvis die ouder wordt met je gok: van klein en feloranje naar groot, zilverwit en slaperig, met een snor.
// Echte goudvissen worden met de jaren ook zilver. Bij gekke leeftijden vult hij de hele kom en groeit het wier eroverheen.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { noise } from '../clay.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { rnd } from '../worlds.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { tau } from './kit.js';

const mix=(a,b,t)=>a+(b-a)*t, step=(a,b,x)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); };
const BOWL=1.72, FLAT=.93, RIM=1.18, LEVEL=.98, BED=-1.22;
const wide=y=>Math.sqrt(Math.max(0,1-(y/(BOWL*FLAT))**2))*BOWL;

/* ---------- het lijf ---------- lengte langs x, neus op 1 */
const LINE=[[1,.02,-.02,.02],[.965,.075,-.02,.07],[.9,.145,-.005,.115],[.78,.232,.02,.165],[.62,.315,.04,.2],[.42,.385,.05,.225],[.2,.4,.045,.225],[-.05,.365,.035,.195],[-.28,.285,.03,.15],[-.48,.195,.035,.1],[-.62,.142,.04,.066],[-.74,.128,.04,.045],[-.82,.13,.04,.03]];
const profile=x=>{ let i=1; while (i<LINE.length-1&&LINE[i][0]>x) i++; const a=LINE[i-1], b=LINE[i], p=LINE[Math.max(0,i-2)], q=LINE[Math.min(LINE.length-1,i+1)], t=(x-a[0])/(b[0]-a[0]); return [1,2,3].map(k=>{ const m0=(b[k]-p[k])/2, m1=(q[k]-a[k])/2; return (2*t**3-3*t*t+1)*a[k]+(t**3-2*t*t+t)*m0+(-2*t**3+3*t*t)*b[k]+(t**3-t*t)*m1; }); };
const YOUNG=['#ffc36a','#ff8a1f','#ff5f0c'].map(c=>new THREE.Color(c)), OLD=['#fffaf0','#e4e6ea','#aeb6c2'].map(c=>new THREE.Color(c)), C=new THREE.Color();
const paint=(set,k)=>k<.5?C.copy(set[0]).lerp(set[1],k*2):C.copy(set[1]).lerp(set[2],k*2-1);
function body(){
  const N=64, M=40, pos=[], uv=[], young=[], old=[], idx=[];
  for (let i=0;i<=N;i++) { const u=i/N, x=1-1.82*(1-Math.cos(u*Math.PI*.5+0))**.82, [h,c,w]=profile(Math.max(-.82,x));
    for (let j=0;j<=M;j++) { const a=j/M*tau, s=Math.sin(a), k=Math.cos(a), y=c+k*h*(k<0?.96:1), z=s*w*(1-.12*k); pos.push(Math.max(-.82,x),y,z); uv.push((1-x)/1.82,j/M);
      const t=Math.max(0,Math.min(1,.5+k*.55)); paint(YOUNG,t).toArray(young,young.length); paint(OLD,t).toArray(old,old.length); if (i<N&&j<M) { const p=i*(M+1)+j; idx.push(p,p+1,p+M+1,p+1,p+M+2,p+M+1); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(young,3)); g.setAttribute('old',new THREE.Float32BufferAttribute(old,3)); g.setIndex(idx); g.computeVertexNormals();
  // de naad onderin netjes sluiten
  const n=g.attributes.normal; for (let i=0;i<=N;i++) { const p=i*(M+1), q=p+M, v=[0,1,2].map(k=>n.array[p*3+k]+n.array[q*3+k]), l=Math.hypot(...v)||1; for (const m of [p,q]) n.setXYZ(m,v[0]/l,v[1]/l,v[2]/l); } return g;
}
// Schubben: halve boogjes in verspringende rijen, met een kieuwdeksel en een glad kopje.
function scales(relief){
  const c=document.createElement('canvas'), W=c.width=1024, H=c.height=512, x=c.getContext('2d'); x.fillStyle=relief?'#777':'#fff'; x.fillRect(0,0,W,H); const dx=30, dy=H/22;
  for (let i=34;i>=0;i--) for (let j=-1;j<=22;j++) { const X=272+i*dx*.74, Y=(j+(i%2)/2)*dy; if (X>980) continue; const g=x.createRadialGradient(X-6,Y,2,X-2,Y,dx*.66); if (relief) { g.addColorStop(0,'#666'); g.addColorStop(.75,'#bbb'); g.addColorStop(1,'#444'); } else { g.addColorStop(0,'#fff'); g.addColorStop(.62,'#f6f1ee'); g.addColorStop(.9,'#dcccc4'); g.addColorStop(1,'#b59c92'); } x.fillStyle=g; x.beginPath(); x.ellipse(X,Y,dx*.62,dy*.62,0,0,tau); x.fill(); }
  // kop: vloeiend, met de rand van het kieuwdeksel op beide flanken
  const g=x.createLinearGradient(228,0,292,0); g.addColorStop(0,relief?'rgba(128,128,128,1)':'rgba(255,255,255,1)'); g.addColorStop(1,relief?'rgba(128,128,128,0)':'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,292,H);
  for (const mid of [.27,.73]) { x.strokeStyle=relief?'#222':'rgba(120,50,25,.55)'; x.lineWidth=relief?9:5; x.lineCap='round'; x.beginPath(); x.ellipse(196,mid*H,76,70,0,-.95,.95); x.stroke(); x.strokeStyle=relief?'#ccc':'rgba(255,255,255,.7)'; x.lineWidth=5; x.beginPath(); x.ellipse(189,mid*H,76,70,0,-.88,.88); x.stroke(); }
  const m=new THREE.CanvasTexture(c); if (!relief) m.colorSpace=THREE.SRGBColorSpace; m.anisotropy=4; return m;
}
/* Een vin tussen een voet en een rand, met stralen en een gekartelde zoom. */
function fin(root,tip,rays,{ bulge=0, z=0, frill=.05 }={}){
  const cols=rays*4, rows=12, pos=[], young=[], old=[], flap=[], idx=[], R=new THREE.CatmullRomCurve3(root.map(p=>new THREE.Vector3(...p))), T=new THREE.CatmullRomCurve3(tip.map(p=>new THREE.Vector3(...p))), a=new THREE.Vector3(), b=new THREE.Vector3();
  for (let i=0;i<=cols;i++) { const u=i/cols; R.getPoint(u,a); T.getPoint(u,b); const ray=.5+.5*Math.cos(u*rays*tau), long=1-frill*(1-ray);
    for (let j=0;j<=rows;j++) { const v=j/rows*long; pos.push(mix(a.x,b.x,v),mix(a.y,b.y,v)+bulge*Math.sin(v*Math.PI),mix(a.z,b.z,v)+z*v*v+.006*ray*(1-v)); const k=.62-.5*v+.22*ray*(1-v*.5); paint(YOUNG,Math.max(0,k)).toArray(young,young.length); paint(OLD,Math.max(0,k*.9)).toArray(old,old.length); flap.push(v*v,u); if (i<cols&&j<rows) { const p=i*(rows+1)+j; idx.push(p,p+1,p+rows+1,p+1,p+rows+2,p+rows+1); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(young,3)); g.setAttribute('old',new THREE.Float32BufferAttribute(old,3)); g.setAttribute('flap',new THREE.Float32BufferAttribute(flap,2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Dezelfde golfslag voor lijf en vinnen, sterker naar de staart toe; uAge laat het zilver vanaf de buik omhoog trekken.
const SWIM='float tail=max(0.,.45-position.x); transformed.z+=sin(uTime*3.1+position.x*2.6)*tail*tail*.075;';
function living(uniforms,options,wave=''){
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,...options });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,uniforms);
    s.vertexShader='attribute vec3 old; attribute vec2 flap; varying vec3 vOld, vAt; uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOld=old; vAt=position;\n'+SWIM+wave);
    s.fragmentShader='varying vec3 vOld, vAt; uniform float uAge;\n'+s.fragmentShader.replace('#include <color_fragment>','float spot=.5+.5*sin(vAt.x*7.+sin(vAt.y*9.)*1.3)*cos(vAt.y*8.+vAt.x*3.); diffuseColor.rgb*=mix(vColor.rgb,vOld,smoothstep(0.,.42,uAge*1.45-.62*(.5+vAt.y)-.4*spot+.08));');
  }; m.customProgramCacheKey=()=>'goudvis'+wave; return m;
}
/* Linten die elke keer opnieuw een baan volgen: wier en haren. */
function ribbons(parent,count,segs,material){
  const g=new THREE.BufferGeometry(), P=new Float32Array(count*(segs+1)*6), idx=[]; for (let i=0;i<count;i++) for (let j=0;j<segs;j++) { const p=(i*(segs+1)+j)*2; idx.push(p,p+1,p+2,p+1,p+3,p+2); }
  g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setIndex(idx); const m=new THREE.Mesh(g,material); m.frustumCulled=false; parent.add(m);
  return (path,width)=>{ let k=0; for (let i=0;i<count;i++) for (let j=0;j<=segs;j++) { const v=j/segs, [x,y,z]=path(i,v), w=width(i,v), a=i*2.1+v*.9, c=Math.cos(a)*w*.35+w*.8, s=Math.sin(a)*w*.5; P[k++]=x-c; P[k++]=y; P[k++]=z-s; P[k++]=x+c; P[k++]=y; P[k++]=z+s; } g.attributes.position.needsUpdate=true; g.computeVertexNormals(); };
}

export function goldfish(root,kit) {
  mood(root,{ sky:1.55,key:2.7,rim:2.6,skyColor:'#f3fbff',groundColor:'#b99c74',keyColor:'#fff1d6',rimColor:'#9fe6ff',from:[-4,8,7] });
  const place=kit.group(root,0,-.1,0), soft=(p,x,y,z,w,h,color,o)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color,transparent:true,opacity:o,depthWrite:false })); m.position.set(x,y,z); m.scale.set(w,h,1); p.add(m); return m; };
  // Rond houten tafeltje met een gehaakt kleedje.
  const table=kit.group(place,0,-1.72,0);
  kit.mesh(table,bake((g,{ lathe,disc,box })=>{
    lathe(g,'#8a5330',[[0,-.3],[2.5,-.3],[2.62,-.24],[2.66,-.13],[2.6,-.05],[2.5,-.02],[0,-.02]],96); disc(g,'#a5703f',0,-.012,0,2.5,.02,2.5,96); for (let i=-3;i<=3;i++) box(g,'#84512c',i*.7+.02,-.001,0,.014,.003,Math.sqrt(6.2-(i*.7)**2)*1.99); shine(lathe(g,'#7a4728',[[2.5,-.025],[2.6,-.05],[2.665,-.13],[2.62,-.24]],96),.35);
    lathe(g,'#7a4728',[[0,-1.9],[.3,-1.7],[.22,-1.2],[.34,-.8],[.5,-.36],[.7,-.3]],40);
    disc(g,'#f4ecda',0,.004,0,1.62,.02,1.62,64); for (let i=0;i<32;i++) { const a=i/32*tau; disc(g,i%2?'#f4ecda':'#e9dfc8',Math.sin(a)*1.62,.003,Math.cos(a)*1.62,.17,.018,.17,16); disc(g,'#a06a41',Math.sin(a)*1.63,.0135,Math.cos(a)*1.63,.055,.003,.055,10); }
  }),matte());
  const shade=new THREE.Mesh(new THREE.PlaneGeometry(4.6,4.2).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:glowTexture(),color:'#2a1608',transparent:true,opacity:.62,depthWrite:false })); shade.position.set(.2,.03,-.05); shade.renderOrder=1; table.add(shade);

  const bowl=kit.group(place,0,-.12,0), inside=kit.group(bowl);
  // Grindbodem in natuurkleuren.
  kit.mesh(inside,bake((g,{ lathe,ball })=>{ lathe(g,'#c9ad82',[[0,-BOWL*FLAT*.985],...Array.from({ length:8 },(_,i)=>{ const y=-BOWL*FLAT*.97+i/7*(BED+BOWL*FLAT*.97); return [wide(y)*.97,y]; }),[wide(BED)*.6,BED+.05],[0,BED+.07]],48); }),matte());
  const pebble=kit.batch(inside,new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({ roughness:.6 }),190), tone=['#d8c39c','#b8946a','#efe3cb','#9c8a78','#cfa77a','#7f8a86'];
  pebble.update(190,(o,i)=>{ const r=Math.sqrt((i+.5)/190)*wide(BED)*.87, a=i*2.399963, s=.05+.045*rnd(i*3); o.position.set(Math.sin(a)*r,BED+.055-.05*r+.02*rnd(i),Math.cos(a)*r); o.rotation.set(i,i*2,0); o.scale.set(s*1.25,s*.75,s); return tone[i%6]; });
  // Water en glas.
  const curve=(r,from,to,n=26)=>Array.from({ length:n+1 },(_,i)=>{ const a=mix(from,to,i/n); return [Math.max(0,Math.cos(a)*r),Math.sin(a)*r*FLAT]; });
  const water=new THREE.MeshPhongMaterial({ color:'#7fdcf0',transparent:true,opacity:.17,shininess:50,specular:'#8fdcf0',depthWrite:false,side:THREE.DoubleSide }), glass=new THREE.MeshPhongMaterial({ color:'#d9f8ff',transparent:true,opacity:.13,shininess:160,specular:'#ffffff',depthWrite:false,side:THREE.DoubleSide }), up=Math.asin(LEVEL/(BOWL*FLAT));
  const wet=kit.lathe(bowl,water,curve(BOWL*.975,-Math.PI/2,up),64), top=kit.mesh(bowl,new THREE.CircleGeometry(wide(LEVEL)*.975,64).rotateX(-Math.PI/2),new THREE.MeshPhongMaterial({ color:'#bff3ff',transparent:true,opacity:.36,shininess:90,specular:'#ffffff',depthWrite:false,side:THREE.DoubleSide }),0,LEVEL,0);
  const shell=kit.lathe(bowl,glass,curve(BOWL,-Math.PI/2,Math.asin(RIM/(BOWL*FLAT))),72), lip=kit.ring(bowl,new THREE.MeshPhongMaterial({ color:'#dcf7ff',transparent:true,opacity:.62,shininess:140,specular:'#ffffff' }),0,RIM,0,wide(RIM),.045); lip.rotation.x=Math.PI/2; wet.renderOrder=4; top.renderOrder=5; shell.renderOrder=6; lip.renderOrder=7;
  // Raam dat in het glas spiegelt.
  const pane=(a0,a1,b0,b1,o)=>{ const g=new THREE.PlaneGeometry(1,1,10,10), P=g.attributes.position; for (let i=0;i<P.count;i++) { const a=mix(a0,a1,P.getX(i)+.5), b=mix(b0,b1,P.getY(i)+.5); P.setXYZ(i,Math.sin(a)*Math.cos(b)*BOWL*1.004,Math.sin(b)*BOWL*FLAT*1.004,Math.cos(a)*Math.cos(b)*BOWL*1.004); } const m=kit.mesh(bowl,g,new THREE.MeshBasicMaterial({ color:'#ffffff',transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide })); m.renderOrder=8; };
  for (const [a0,a1] of [[-.86,-.66],[-.63,-.45]]) for (const [b0,b1] of [[.18,.36],[.39,.56]]) pane(a0,a1,b0,b1,.42); pane(.98,1.06,-.5,.3,.16);
  const moss=kit.lathe(bowl,new THREE.MeshBasicMaterial({ color:'#5d9a4a',transparent:true,opacity:0,depthWrite:false,side:THREE.BackSide }),curve(BOWL*.985,-Math.PI/2,up),48); moss.renderOrder=3;

  // De vis zelf.
  const uAge={ value:0 }, uTime={ value:0 }, fish=kit.group(bowl), uni={ uAge,uTime };
  const hide=kit.mesh(fish,body(),living(uni,{ map:scales(false),bumpMap:scales(true),bumpScale:1.6,roughness:.4 }));
  const fins=living(uni,{ side:THREE.DoubleSide,transparent:true,opacity:.9,roughness:.5 },'transformed.z+=sin(uTime*2.3+flap.y*4.+position.x*2.)*flap.x*.09; transformed.y+=sin(uTime*1.7+flap.y*5.)*flap.x*.02;');
  for (const s of [-1,1]) { // dubbele sluierstaart
    kit.mesh(fish,fin([[-.72,.12,0],[-.79,.08,0],[-.8,.04,0]],[[-1.02,.62,.04*s],[-1.36,.5,.12*s],[-1.2,.16,.13*s]],8,{ z:.05*s }),fins); kit.mesh(fish,fin([[-.8,.05,0],[-.79,0,0],[-.72,-.04,0]],[[-1.2,.13,.13*s],[-1.4,-.32,.12*s],[-1.0,-.5,.04*s]],8,{ z:.05*s }),fins); }
  kit.mesh(fish,fin([[.4,.42,0],[.15,.43,0],[-.15,.37,0],[-.42,.25,0]],[[.27,.8,0],[-.04,.84,0],[-.36,.64,0],[-.62,.36,0]],13),fins);
  kit.mesh(fish,fin([[-.3,-.22,0],[-.4,-.18,0],[-.5,-.13,0]],[[-.42,-.5,0],[-.6,-.48,0],[-.7,-.26,0]],7),fins);
  for (const s of [-1,1]) kit.mesh(fish,fin([[.22,-.32,.1*s],[.14,-.32,.1*s],[.06,-.31,.1*s]],[[.1,-.62,.24*s],[-.06,-.62,.25*s],[-.14,-.46,.18*s]],6),fins);
  const paddles=[-1,1].map(s=>{ const p=kit.group(fish,.44,-.13,.2*s); kit.mesh(p,fin([[0,.05,0],[-.01,0,0],[0,-.05,0]],[[-.3,.05,.13*s],[-.36,-.08,.16*s],[-.24,-.2,.13*s]],7),fins); return [p,s]; });
  const face=kit.group(fish), pearl=new THREE.MeshPhongMaterial({ color:'#0d0f1a',shininess:160,specular:'#ffffff' }), lids=[], young=new THREE.Color('#ff7f1c'), grey=new THREE.Color('#d9dbe0'), skin=new THREE.MeshStandardMaterial({ color:'#ff7f1c',roughness:.5 });
  for (const s of [-1,1]) { const e=kit.group(face,.7,.085,.158*s); e.rotation.y=.2*s; kit.ball(e,new THREE.MeshPhongMaterial({ color:'#f6d27a',shininess:90,specular:'#fff3cf' }),0,0,0,.074,.074,.042); kit.ball(e,pearl,.004,0,.022*s,.052,.052,.03); kit.ball(e,kit.flat('#ffffff'),.02,.024,.049*s,.013,.013,.006); kit.ring(e,skin,0,0,.004*s,.078,.013);
    const lid=kit.mesh(kit.group(e),new THREE.SphereGeometry(1,20,10,0,tau,0,Math.PI/2),skin); lid.scale.set(.08,.08,.058); lids.push(lid); }
  const lips=kit.group(face,.985,-.045,0); const lipA=kit.ring(lips,skin,0,.01,0,.034,.014), lipB=kit.ring(lips,skin,0,-.01,0,.031,.013); for (const l of [lipA,lipB]) l.rotation.y=Math.PI/2; const throat=kit.ball(lips,kit.flat('#7a2a1c'),-.004,0,0,.008,.026,.026);
  const hairs=ribbons(fish,54,16,new THREE.MeshStandardMaterial({ color:'#fbfbf8',roughness:.8,side:THREE.DoubleSide }));
  // Wier dat met de jaren hoger wordt en uiteindelijk over de rand hangt.
  const weed=ribbons(inside,15,44,new THREE.MeshStandardMaterial({ color:'#3f9a55',roughness:.55,side:THREE.DoubleSide }));
  const bubbles=kit.batch(bowl,new THREE.SphereGeometry(1,12,9),new THREE.MeshPhongMaterial({ color:'#e8fcff',transparent:true,opacity:.5,shininess:120,specular:'#ffffff',depthWrite:false }),7);

  let want=.34, age=0, first=true, now=0, shown=-1;
  function grow(k){ // k: leeftijd in jaren, vloeiend
    const size=k<=0?.62:.34+.84*k/(k+34); fish.scale.setScalar(size); uAge.value=.98*step(12,78,k)+.02*step(78,300,k);
    skin.color.copy(young).lerp(grey,step(20,70,k)); const tired=step(18,120,k); for (const l of lids) { l.rotation.x=0; l.position.y=mix(.062,.012,tired); l.visible=k>8; l.scale.y=mix(.03,.078,tired); }
    const moustache=.62*step(18,130,k)*Math.min(1,k/200+.55), beard=k>60?Math.min(3.2,.5*Math.log2(k/60)):0, floor=(BED+.13)/size;
    hairs((i,v)=>{ const s=i%2?1:-1, q=rnd(i*3.1), r=rnd(i*5.7+2);
      if (i<22) { const l=moustache*(.7+.5*q)*v; return [.955-.05*q-l*.35-.12*Math.sin(v*2.6)*moustache,-.03-.015*r+.05*Math.sin(v*Math.PI)*moustache-l*l*.9,s*(.05+l*.52+.03*r)]; }
      if (i<28) { const l=.15*step(45,200,k)*(.6+.6*q)*v; return [.7+(i%3-1)*.026+l*.3,.155+l*.3-l*l*1.8,s*(.163+l*.7)]; }
      const l=beard*(.65+.4*q)*v, x0=.86-.14*r, y0=-.13-.05*r, drop=Math.max(.05,y0-floor), hang=Math.min(l,drop), rest=Math.max(0,l-drop), a=Math.PI+(q-.5)*2.3; return [x0-.24*(hang/drop)**2+.05*Math.sin(v*5+q*6)*Math.min(1,l)+Math.cos(a)*Math.min(rest,1.1),y0-hang+.012*r,(s*r*.05)+.05*Math.sin(v*4+q*9)*Math.min(1,l)+Math.sin(a)*Math.min(rest,.6)+.2*Math.min(rest,.6)]; },
      (i,v)=>(i<28?.011:.015)*(1-.75*v)*Math.min(1,(i<22?moustache*4:i<28?step(45,90,k):beard*4)));
    const tall=.55+.95*k/(k+30)+(k>90?Math.min(2.6,.62*Math.log2(k/90)):0);
    weed((i,v)=>{ const a=i*2.4+.5, r=.5+.45*rnd(i), x0=Math.sin(a)*r-.1, z0=-Math.abs(Math.cos(a))*r*.8-.18, h=tall*(.62+.5*rnd(i+4))*v, edge=RIM+.1+.05*rnd(i+8), y=BED+h, out=Math.atan2(z0,x0||.1), bend=.09*Math.sin(v*4+i*2)*Math.min(1,h);
      if (y<edge) { const lim=y>.55?(wide(RIM)-.12)/Math.max(wide(RIM)-.12,Math.hypot(x0,z0)):1, t=step(-.2,edge,y); return [mix(x0,x0*lim,t)+bend,y,mix(z0,z0*lim,t)+bend*.4]; }
      const over=y-edge, turn=Math.min(1,over/.5)*2.7, R=.32, xE=x0+bend, dir=[Math.cos(out),Math.sin(out)], reach=wide(RIM)+.14-Math.hypot(x0,z0), arc=Math.min(over,1.1), far=reach*step(0,.55,over)+.1*Math.max(0,over-.55), down=over<.55?.17*Math.sin(over/.55*Math.PI):-(over-.55)*.95; return [xE+dir[0]*far,Math.max(-1.5,edge+down),z0+bend*.4+dir[1]*far]; },
      (i,v)=>.05*Math.sin(Math.min(1,v*1.15+.18)*Math.PI*.9)+.012);
    moss.material.opacity=.42*step(60,1500,k); water.color.set('#7fdcf0').lerp(C.set('#8fcf8a'),.75*step(80,3000,k)); water.opacity=.17+.12*step(80,3000,k);
  }
  return {
    height:4.75,width:4.7,dir:[.5,1.6,10],look:[0,-.22,0],halo:'#7fe3f5',
    set(n) { want=Math.min(n||0,2e5); },
    update(t,dt) {
      const g=first?1:glide(dt,5); first=false; now+=(Math.log1p(want)-now)*g; if (Math.abs(Math.log1p(want)-now)<.002) now=Math.log1p(want); age=Math.expm1(now); if (now!==shown) { grow(age); shown=now; }
      const calm=1/(1+age/60), room=1-Math.min(1,fish.scale.x/1.18); uTime.value=t*mix(.45,1.15,calm);
      fish.position.set(.17*fish.scale.x+.5*room*Math.sin(t*.42),-.03+.12*room*Math.sin(t*.8)+.02*Math.sin(t*.9),.12+.22*room*Math.cos(t*.42)); fish.rotation.set(0,-.42+.16*room*Math.cos(t*.42),.05*room*Math.sin(t*.8+1));
      for (const [p,s] of paddles) p.rotation.set(.35*s*Math.sin(t*2.6),s*(-.15+.3*Math.sin(t*2.6+.6)),0);
      const gape=.5+.5*Math.sin(t*mix(1.1,2.4,calm)); lipA.scale.setScalar(.86+.2*gape); lipB.position.y=-.01-.013*gape; throat.scale.y=.014+.018*gape;
      bubbles.update(t?7:0,(o,i)=>{ const u=(t*.16+i*.143)%1, y=mix(-.1,LEVEL-.03,u); o.position.set(fish.position.x+.99*fish.scale.x*Math.cos(-fish.rotation.y)*.94+.05*Math.sin(t*2+i*2),y,fish.position.z+.4*fish.scale.x+.04*Math.cos(t*1.7+i)); o.scale.setScalar((.018+.014*(i%3))*(u<.06?u/.06:1)); });
    },
  };
}
