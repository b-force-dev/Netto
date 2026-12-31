// De snelste goal: de bal ligt in het net en het scorebord achter het veld wijst de tijd aan die jij gokt.
import * as THREE from 'three';
import { noise } from '../clay.js';
import { blot } from '../studio.js';
import { V, rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';

const W=3.5, BACK=-4.75, FRONT=4.3, LINE=2.5, SPOT=-3.55; // halve breedte, achterrand, voorrand, doellijn, middenstip
const GW=2.45, GH=2.0, HIT=V(-.5,1.1,LINE+1.08), PUSH=V(-.1,.22,.97).normalize();

/* Een echte leren bal: twaalf vijfhoeken en twintig zeshoeken op een gladde bol, met naden die in het licht wegzakken. */
export function leather() {
  const p=new THREE.IcosahedronGeometry(1,0).attributes.position, corners=new Map(), list=[];
  for (let i=0; i<p.count; i+=3) {
    const t=[0,1,2].map(k=>V().fromBufferAttribute(p,i+k));
    t.forEach(v=>corners.set(v.toArray().map(q=>q.toFixed(2)).join(),v));
    const c=t[0].clone().add(t[1]).add(t[2]).normalize(); list.push(new THREE.Vector4(c.x,c.y,c.z,1/.9149));
  }
  const five=[...corners.values()].map(v=>new THREE.Vector4(...v.clone().normalize().toArray(),1/.9393));
  const m=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.42});
  m.onBeforeCompile=sh=>{
    sh.uniforms.panels={value:[...five,...list]};
    sh.vertexShader='varying vec3 vBall;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBall=position;');
    sh.fragmentShader='varying vec3 vBall;uniform vec4 panels[32];float seam;\n'+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 q=normalize(vBall); float a=-1.,b=-1.; int at=0;
        for(int i=0;i<32;i++){ float d=dot(q,panels[i].xyz)*panels[i].w; if(d>a){ b=a;a=d;at=i; } else if(d>b)b=d; }
        seam=a-b; float edge=fwidth(seam);
        vec3 skin=at<12?vec3(.028,.036,.062):vec3(.93,.92,.88);
        diffuseColor.rgb*=mix(vec3(.1,.1,.12),skin,smoothstep(.006,.014+edge,seam));`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        { float h=.02*smoothstep(0.,.055,seam); vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
          float det=dot(sx,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); normal=normalize(abs(det)*normal+g*clamp(1.-fwidth(seam)*14.,0.,1.)); }`);
  };
  m.customProgramCacheKey=()=>'leather';
  return m;
}

const stripe=z=>Math.floor((z+20)/1.05)&1;
const chalk=(x,z)=>{ // kalklijnen: doellijn, doelgebied en middencirkel
  const w=.055, near=(a,b)=>Math.abs(a-b)<w;
  return near(z,LINE) || near(z,LINE-1.75)&&Math.abs(x)<2.95 || (near(x,2.95)||near(x,-2.95))&&z>LINE-1.75&&z<LINE
    || near(z,SPOT) || near(Math.hypot(x,z-SPOT),1.55) || Math.hypot(x,z-SPOT)<.12;
};
const corner=(x,z,r=.5)=>{ const u=Math.max(0,Math.abs(x)-W+r), m=(BACK+FRONT)/2, v=Math.max(0,Math.abs(z-m)-(FRONT-BACK)/2+r); return Math.hypot(u,v)-r; };

// Een uitgesneden stuk veld: zoden met echte sprieten op een blok aarde.
function pitch(parent,kit) {
  const shape=new THREE.Shape(), r=.5, a=-W,b=W,c=-FRONT,d=-BACK;
  shape.moveTo(a+r,c).lineTo(b-r,c).quadraticCurveTo(b,c,b,c+r).lineTo(b,d-r).quadraticCurveTo(b,d,b-r,d).lineTo(a+r,d).quadraticCurveTo(a,d,a,d-r).lineTo(a,c+r).quadraticCurveTo(a,c,a+r,c);
  const slab=(top,h,color,grow)=>{ const g=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:grow>0,bevelSize:grow,bevelThickness:grow,bevelSegments:3,curveSegments:10}).rotateX(-Math.PI/2); return kit.mesh(parent,g,new THREE.MeshStandardMaterial({color,roughness:.95}),0,top-h,0); };
  slab(-.02,.16,'#3c8a3c',0).material.onBeforeCompile=sh=>{ // banen en lijnen lopen onder de sprieten door
    sh.vertexShader='varying vec3 vSpot;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSpot=position;');
    sh.fragmentShader='varying vec3 vSpot;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(vSpot.y>-.03){ vec2 p=vSpot.xz; vec3 c=mix(vec3(.05,.24,.05),vec3(.16,.42,.09),step(.5,fract((p.y+20.)/2.1)));
        float w=fwidth(p.y)+.01, box=max(abs(p.x)-2.95,abs(p.y-${(LINE-.875).toFixed(3)})-.875), l=min(min(abs(p.y-${LINE.toFixed(2)}),abs(box)),min(abs(p.y-(${SPOT.toFixed(2)})),abs(length(p-vec2(0.,${SPOT.toFixed(2)}))-1.55)));
        l=min(l,length(p-vec2(0.,${SPOT.toFixed(2)}))-.09); diffuseColor.rgb=mix(c,vec3(.86,.93,.8),1.-smoothstep(.045,.05+w,l)); }`);
  }; slab(-.17,.62,'#5b3b2a',0); slab(-.79,.1,'#3a2620',.03);
  // Steentjes en wortels in de rand maken er aarde van.
  const bits=kit.batch(parent,new THREE.SphereGeometry(1,8,6),new THREE.MeshStandardMaterial({color:'#fff',roughness:.95}),150);
  bits.update(150,(o,i)=>{ const side=rnd(i+.3)>.42, y=-.24-.48*rnd(i+4), s=.018+.05*rnd(i+8)**3; if (side) o.position.set(-W+.5+(2*W-1)*rnd(i),y,FRONT-.005); else o.position.set((i&1?1:-1)*W,y,BACK+.5+(FRONT-BACK-1)*rnd(i)); o.scale.set(s*1.3,s*.8,s); return ['#6d4836','#7a5a45','#4a2f22','#8a6e58'][i%4]; });
  const blade=new THREE.BufferGeometry(); // een spriet: vier punten, licht gebogen
  blade.setAttribute('position',new THREE.Float32BufferAttribute([-.02,0,0,.02,0,0,-.013,.085,.012,.013,.085,.012,0,.16,.04],3));
  blade.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,.3,0,1,.3,0,1,.3,0,1,.3,0,1,.3],3));
  blade.setIndex([0,1,2,1,3,2,2,3,4]);
  const N=11000, m=new THREE.MeshStandardMaterial({color:'#fff',roughness:.85,side:THREE.DoubleSide}), wind={value:0};
  m.onBeforeCompile=sh=>{
    sh.uniforms.wind=wind;
    sh.vertexShader='uniform float wind;varying float vTip;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTip=position.y/.16; vec4 at=instanceMatrix*vec4(0.,0.,0.,1.); transformed.xz+=vTip*vTip*.016*vec2(sin(wind*1.3+at.x*1.7+at.z),cos(wind+at.z*1.3));');
    sh.fragmentShader='varying float vTip;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.5+.6*vTip;')
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
  };
  const grass=kit.batch(parent,blade,m,N), c1=new THREE.Color(), c2=new THREE.Color();
  grass.update(N,(o,i)=>{
    let x,z,k=0; do { x=(rnd(i*1.7+k*31)*2-1)*W; z=BACK+(FRONT-BACK)*rnd(i*2.3+9+k*17); k++; } while (corner(x,z)>-.015&&k<9);
    const s=stripe(z), h=.75+.55*rnd(i+3);
    o.position.set(x,-.03,z); o.rotation.set((s?.5:-.4)+.3*(rnd(i+5)-.5),(rnd(i+6)-.5)*1.5,0,'YXZ'); o.scale.set(1.15,h,1.15);
    c1.set(s?'#82cf5b':'#46a044').lerp(c2.set(s?'#93d765':'#3b9242'),noise(x*1.6,1,z*1.6));
    return chalk(x,z)?'#fbfff4':c1;
  });
  return wind;
}

// Het net: één doek dat over het doel hangt en uitrekt waar de bal erin vliegt.
const knit=.165;
function net(parent) {
  const u={hit:{value:HIT},push:{value:PUSH},pull:{value:0},r:{value:.5}}, pos=[], cord=[], pin=[], index=[];
  const sheet=(nu,nv,at)=>{ const base=pos.length/3; for (let j=0; j<=nv; j++) for (let i=0; i<=nu; i++) { const [p,c,e]=at(i/nu,j/nv); pos.push(...p); cord.push(...c); pin.push(e); if (i<nu&&j<nv) { const a=base+j*(nu+1)+i; index.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1); } } };
  const top=.62, low=1.42, run=Math.hypot(low-top,GH), all=top+run;
  sheet(72,56,(a,b)=>{ // dak en rug
    const s=b*all, x=(a*2-1)*GW, d=Math.max(0,s-top)/run, side=Math.sin(Math.PI*a), sag=.1*side*Math.sin(Math.PI*clamp(s/top));
    return [[x*(1-.0*d),s<top?GH-sag:GH*(1-d)-.0,LINE+(s<top?s:top+(low-top)*d+.13*side*Math.sin(Math.PI*d))],[x,s],smooth(0,.32,1-Math.abs(a*2-1))*smooth(0,top*.95,s)*smooth(0,.16,1-d)];
  });
  for (const e of [-1,1]) sheet(16,24,(a,b)=>{ const y=GH*(1-b), z=(top+(low-top)*b)*a; return [[e*(GW-.05*Math.sin(Math.PI*a)*Math.sin(Math.PI*b)),y,LINE+z],[z,y],0]; });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('cord',new THREE.Float32BufferAttribute(cord,2)); g.setAttribute('pin',new THREE.Float32BufferAttribute(pin,1)); g.setIndex(index); g.computeVertexNormals();
  const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`attribute vec2 cord;attribute float pin;uniform vec3 hit,push;uniform float pull,r;varying vec2 vCord;varying float vStretch;
      void main(){ vec3 p=position; float d=length(p-hit), q=max(0.,pull-.4*r); // om de bal zelf rond, daarbuiten strak naar de palen
        float f=d<.8*r?min(1.,pull/r)*(sqrt(r*r-d*d)-.6*r)+q:q*exp(-(d-.8*r)*1.333/max(q,.05)); vStretch=f*pin; p+=push*pin*f; vCord=cord; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader:`varying vec2 vCord;varying float vStretch;
      void main(){ vec2 g=vCord/${knit}, f=abs(fract(g-.5)-.5), w=fwidth(g); vec2 k=clamp((.052+w*.6-f)/max(w,.0001),0.,1.)*min(vec2(1.),.104/max(w,.0001)+.35);
        float a=max(max(k.x,k.y),smoothstep(.15,.1,length(f))*step(w.x,.25)); if(a<.01)discard; gl_FragColor=vec4(mix(vec3(.9,.97,.98),vec3(1.),vStretch),a*(.82+.18*min(1.,vStretch*2.)));
        #include <colorspace_fragment>
      }`});
  const mesh=new THREE.Mesh(g,m); mesh.renderOrder=3; mesh.frustumCulled=false; parent.add(mesh);
  return u;
}

// Een stadionbord met lampjes. De klok telt in minuten en seconden, zoals bij een wedstrijd.
const DOTS={0:'0110 1001 1001 1001 1001 1001 0110',1:'0010 0110 0010 0010 0010 0010 0111',2:'0110 1001 0001 0010 0100 1000 1111',3:'1110 0001 0001 0110 0001 0001 1110',4:'0010 0110 1010 1010 1111 0010 0010',5:'1111 1000 1110 0001 0001 1001 0110',6:'0110 1000 1000 1110 1001 1001 0110',7:'1111 0001 0010 0010 0100 0100 0100',8:'0110 1001 1001 0110 1001 1001 0110',9:'0110 1001 1001 0111 0001 0001 0110',':':'0 0 1 0 1 0 0','?':'0110 1001 0001 0010 0100 0000 0100','-':'000 000 000 111 000 000 000'};
function scoreboard(parent,kit) {
  const { group,box,rod,solid,mesh }=kit, board=group(parent,0,0,BACK+.35), W=1024, H=512, c=document.createElement('canvas'), x=c.getContext('2d');
  c.width=W; c.height=H; const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8;
  for (const s of [-1,1]) { rod(board,'#3b4a56',[s*1.75,-.1,-.12],[s*1.75,2,-.12],.1); rod(board,'#3b4a56',[s*1.75,.1,-.95],[s*1.75,1.7,-.2],.06); }
  box(board,'#22313d',0,2.35,-.12,5.5,2.72,.34,.12); box(board,'#dfe9ea',0,3.76,-.12,5.62,.12,.42,.04); solid(board);
  mesh(board,new THREE.PlaneGeometry(5.16,2.42),new THREE.MeshBasicMaterial({map}),0,2.33,.06);
  const write=(text,y,high,color,room)=>{
    const glyphs=[...text].map(q=>DOTS[q].split(' ')), wide=glyphs.reduce((s,g)=>s+g[0].length+1,-1), p=Math.min(high/7,room/wide); let left=W/2-wide*p/2; const top=y-p*3.5;
    for (const g of glyphs) { g.forEach((line,j)=>[...line].forEach((on,i)=>{ x.fillStyle=on==='1'?color:'#16242c'; x.beginPath(); x.arc(left+(i+.5)*p,top+(j+.5)*p,p*.42,0,tau); x.fill(); })); left+=(g[0].length+1)*p; }
  };
  let shown;
  return seconds=>{
    const text=seconds===null?'?:??':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'); if (text===shown) return; shown=text;
    x.fillStyle='#0c161c'; x.fillRect(0,0,W,H); for (const [a,q] of [[70,'#e8443a'],[W-250,'#f4f6f2']]) { x.fillStyle=q; x.beginPath(); x.roundRect(a,44,180,70,12); x.fill(); }
    write('1-0',79,98,'#f3f7f2',300); write(text,322,300,'#ffc23a',930); map.needsUpdate=true;
  };
}

export function fastestGoal(root,kit,item) {
  const { group,mesh,rod,solid,sign }=kit;
  mood(root,{sky:1.35,key:3.2,rim:1.8,skyColor:'#e9fbff',groundColor:'#2f7a55',keyColor:'#fff0cf',from:[-5,8,5]});
  const field=group(root), wind=pitch(field,kit), frame=group(field,0,0,LINE), white='#ffffff';
  for (const s of [-1,1]) { rod(frame,white,[s*GW,-.05,0],[s*GW,GH,0],.075); rod(frame,'#dfe8ea',[s*GW,.03,0],[s*GW,.03,1.42],.035); rod(frame,'#dfe8ea',[s*GW,GH,0],[s*GW,GH,.62],.03); }
  rod(frame,white,[-GW-.075,GH,0],[GW+.075,GH,0],.075); rod(frame,'#dfe8ea',[-GW,.03,1.42],[GW,.03,1.42],.035); solid(frame);
  blot(field,GW*1.05,.9,'#123a1c',.4,.03).position.z=LINE+.8;
  const skin=leather(), round=new THREE.SphereGeometry(1,40,28), ball=mesh(field,round,skin), cloth=net(field);
  const tell=scoreboard(field,kit), shade=blot(field,1,1,'#0d2c14',.62,.05);
  if (item.signs) {
    const p=new THREE.IcosahedronGeometry(1,0).attributes.position, seen=new Set();
    for (let i=0; i<p.count; i++) { const out=V().fromBufferAttribute(p,i).normalize(), key=out.toArray().map(q=>q.toFixed(2)).join(); if (seen.has(key)) continue; sign(ball,'#93a6d2','+×÷−'[seen.size%4],...out.clone().multiplyScalar(.985).toArray(),.3,.05).quaternion.setFromUnitVectors(V(0,0,1),out); seen.add(key); }
  }
  // In het net ligt hij met drie donkere vlakken rond een wit vlak naar je toe.
  const p3=new THREE.IcosahedronGeometry(1,0).attributes.position, face=[0,1,2].reduce((s,i)=>s.add(V().fromBufferAttribute(p3,i)),V()).normalize();
  const rest=new THREE.Quaternion().setFromAxisAngle(V(.35,.42,.84).normalize(),.5).multiply(new THREE.Quaternion().setFromUnitVectors(face,V(.35,.42,.84).normalize()));
  let n=0, clock=9, total=1;
  // Tijdens het aflopen van de klok dribbelt de bal van de middenstip naar het doel.
  const way=s=>from.set(.9*Math.sin(s*2.4*Math.PI)*(1-s**7),.3,SPOT+(LINE-1.05-SPOT)*s);
  const home=HIT.clone(), from=V(), at=V();
  let last=-9, now=0;
  return {
    width:9.9,height:8.5,dir:[3.4,5.2,10],look:[-.2,.75,0],halo:'#6bd5b5',
    set(v) { if (v===n) return; clock=v&&(!n||now-last>.7)?0:9; last=now; n=v; total=n?clamp(.5+n*.05,.6,1.5):.01; },
    update(t,dt) {
      now+=dt; clock=dt?clock+dt:9; wind.value=t;
      const run=clamp(clock/total), fly=clamp((clock-total)/.26), after=clock-total-.26, r=n?.36:.5, b=after>0?1-Math.exp(-after*7)*Math.cos(after*13):0;
      tell(n?run<1?Math.floor(run*n):Math.round(n):null);
      cloth.r.value=r*1.03; const pull=cloth.pull.value=(n?.72:.9)*(fly<1?0:b);
      way(run);
      home.copy(HIT).addScaledVector(PUSH,pull-r);
      at.copy(from).lerp(home,fly); at.y+=.5*Math.sin(fly*Math.PI);
      ball.position.copy(fly<1?at:home); ball.scale.setScalar(.3+(r-.3)*fly); ball.quaternion.setFromAxisAngle(from.set(1,0,0),(1-fly)*(5+run*18)).multiply(rest);
      { const q=ball.position, s=ball.scale.x*(1.5+q.y*.25); shade.position.set(q.x+.12,.055,q.z-.1); shade.scale.set(s,1,s*.85); }
      field.rotation.y=.035*Math.sin(t*.35);
    },
  };
}
