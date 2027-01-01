// Een eilandenrijk in de schemering. Elke vulkaan van de gok staat er echt en is wakker, tot MOST toe.
// Boven een paar honderd zie je de hele aarde: vijf grote rokende vulkanen en steeds meer kleine, die vanaf het noorden de bol vullen. Daarna smelt de hele planeet.
import * as THREE from 'three';
import { noise } from '../clay.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, dome, grit, lens, ripples } from './optics.js';
import { lands } from './thunder.js';

const EXACT=4100, MOST=18000, FEW=70, MID=150, FINE=2600, STEP=1.72, BALL=71, SUN=V(-.62,.10,-1).normalize(); // STEP: ruimte per vulkaan
const RIM=.115, BASE=1.3;
const mix=(a,b,k)=>a+(b-a)*k;
// De vijf grote op de wereldbol: [hoek vanaf het midden van het veld, richting, grootte], in bolstralen.
const GIANTS=[[.16,.1,.235],[.53,-1.22,.165],[.52,1.20,.18],[.74,-.50,.13],[.80,.60,.12]];
// Hoe ver het veld over de bol reikt, in radialen vanaf het noorden.
const reach=l=>l<2.57?mix(.016,.62,clamp((l-1.845)/.725)**1.6):Math.min(2.9,.62+(l-2.57)*.90);

/* ---------- plekken ----------
   Een spiraal vanaf de grote vulkaan. Wat voor hem zou staan, komt pas later aan de beurt. */
let spots;
function places() {
  if (spots) return spots;
  const list=[];
  for (let i=1; i<EXACT; i++) {
    const a=i*2.39996+.9, r=STEP*Math.sqrt(i+.35), x=Math.sin(a)*r+(rnd(i)-.5)*1.7, z=Math.cos(a)*r+(rnd(i+7)-.5)*1.7;
    const early=smooth(22,13,r), front=Math.max(0,z+1.8)*1.25*early, hidden=z<0?Math.max(0,2-Math.abs(x))*3*early:0;
    list.push({ x,z,key:r+front+hidden,s:.5+.42*rnd(i+3)**1.5,turn:rnd(i+11)*tau });
  }
  list.sort((a,b)=>a.key-b.key);
  for (let i=EXACT; i<MOST; i++) { const a=i*2.39996+.9, r=STEP*Math.sqrt(i+.35); list.push({ x:Math.sin(a)*r+(rnd(i)-.5)*1.2,z:Math.cos(a)*r+(rnd(i+7)-.5)*1.2,key:r,s:.5+.42*rnd(i+3)**1.5,turn:rnd(i+11)*tau }); }
  return spots=[{ x:0,z:0,key:0,s:1.3,turn:0 },...list];
}

/* ---------- de berg ----------
   Plek in het vlak: straal r en hoek a, met a = 0 naar de camera. Hoogte 1. */
const FLOWS=[[.30,1.06,.034],[-.42,.62,.026],[1.35,.8,.03],[-1.7,.95,.03],[2.9,.7,.03],[-.05,.36,.022]];
const wander=(k,r)=>FLOWS[k][0]+(noise(r*5.5,k*9.1,2)-.5)*.62*smooth(.1,.6,r)+(noise(r*14,k*5.3,7)-.5)*.16;
function lava(r,a) {
  let v=0;
  for (let k=0; k<FLOWS.length; k++) {
    const [,far,w]=FLOWS[k]; let d=a-wander(k,r); d-=Math.round(d/tau)*tau;
    const wide=w*(.8+.9*smooth(.2,1,r)); v=Math.max(v,smooth(wide,wide*.35,Math.abs(d)*r)*smooth(far,far*.86,r));
  }
  return v*smooth(RIM*.7,RIM,r);
}
const gully=(r,a)=>{ const c=Math.cos(a), s=Math.sin(a), f=(q,z)=>1-Math.abs(noise(c*q+40,s*q+40,r*z)*2-1); return f(3.1,1.1)*.55+f(6.7,1.9)*.3+f(13,3)*.15; };
function height(r,a) {
  if (r<RIM) return .985-.17*(1-(r/RIM)**2);
  const edge=BASE*(.86+.34*noise(Math.cos(a)*1.4+9,Math.sin(a)*1.4+9,4)), u=(r-RIM)/(edge-RIM);
  if (u>1) return -.12*Math.min(1,(u-1)*5);
  const k=1-u; return k**1.72*(.985+.03*noise(Math.cos(a)*4,Math.sin(a)*4,1))+(gully(r,a)-.62)*.40*u**.55*k**.85-lava(r,a)*.012-.022;
}
let skin;
function painted() { // r: lava, g: hoe open de plek ligt, b en a: grillige randen voor sneeuw en bos
  if (skin) return skin;
  const W=512,H=192,d=new Uint8Array(W*H*4);
  for (let j=0,q=0; j<H; j++) for (let i=0; i<W; i++,q+=4) {
    const r=(j+.5)/H*1.5, a=((i+.5)/W-.5)*tau, c=Math.cos(a), s=Math.sin(a);
    d[q]=lava(r,a)*255; d[q+1]=clamp((gully(r,a)-.3)*1.7)*255; d[q+2]=noise(c*r*14+30,s*r*14+30,5)*150+noise(c*r*39+3,s*r*39+30,5)*105; d[q+3]=noise(c*r*8+60,s*r*8+60,8)*170+noise(c*r*30+6,s*r*30+3,5)*85;
  }
  skin=new THREE.DataTexture(d,W,H); skin.wrapS=THREE.RepeatWrapping; skin.magFilter=THREE.LinearFilter; skin.minFilter=THREE.LinearMipmapLinearFilter; skin.generateMipmaps=true; skin.anisotropy=8; skin.needsUpdate=true;
  return skin;
}
function mountain(sides,rings) {
  const pos=[], nor=[], uv=[], idx=[], inner=rings>9?3:rings>1?1:0, e=.01;
  for (let i=0; i<=rings+inner; i++) {
    const r=i<inner?RIM*i/inner*.98:RIM+(BASE*1.16-RIM)*((i-inner)/rings)**1.25;
    for (let j=0; j<=sides; j++) {
      const a=(j/sides-.5)*tau, c=Math.cos(a), s=Math.sin(a), y=height(r,a), q=Math.max(e,r);
      const dr=(height(q+e,a)-height(q-e,a))/(2*e), da=(height(q,a+.02)-height(q,a-.02))/(.04*q), n=V(-dr*s-da*c,1,-dr*c+da*s).normalize();
      pos.push(s*r,y,c*r); nor.push(n.x,n.y,n.z); uv.push(j/sides,r/1.5);
      if (i<rings+inner&&j<sides) { const p=i*(sides+1)+j, o=p+sides+1; idx.push(p,o,p+1,p+1,o,o+1); }
    }
  }
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx);
  return g;
}

/* ---------- lucht en kromming ---------- */
const BEND=`uniform float uR, uGrow;
  vec3 bend(vec3 p){ float r=length(p.xz), a=r/uR, s=sin(a*.5); vec2 d=r>1e-5?p.xz/r:vec2(0.,1.); return vec3(d*(uR+p.y)*sin(a),p.y*cos(a)-2.*s*s*uR).xzy; }
  vec3 lean(vec3 n,vec3 p){ float r=length(p.xz), a=r/uR; vec2 d=r>1e-5?p.xz/r:vec2(0.,1.); float q=dot(n.xz,d); return vec3(n.xz+d*(q*cos(a)+n.y*sin(a)-q),n.y*cos(a)-q*sin(a)).xzy; }\n`;
const SKY=`uniform vec3 uSun, uEye, uDown; uniform float uHigh, uLimb, uBall, uMelt, uTime; uniform sampler2D uGrit; ${HEX}
  float toward(vec3 d){ return pow(max(dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5,0.),5.); }
  vec3 haze(vec3 d){ return mix(hex(120.,78.,150.),hex(255.,164.,96.),toward(d)); }
  vec3 above(vec3 d,float h){ // h: hoek boven de kim
    float near=toward(d); h=max(h,0.);
    vec3 c=haze(d);
    c=mix(c,mix(hex(98.,58.,146.),hex(232.,96.,104.),near),smoothstep(0.,.10,h));
    c=mix(c,mix(hex(72.,44.,142.),hex(140.,58.,148.),near),smoothstep(.07,.24,h));
    c=mix(c,hex(48.,34.,138.),smoothstep(.18,.42,h)); c=mix(c,hex(26.,20.,96.),smoothstep(.38,.9,h));
    vec2 q=vec2(atan(d.x,-d.z)*.42,h*2.1);
    float s=smoothstep(.50,.72,texture2D(uGrit,q+vec2(uTime*.0006,0.)).r*.65+texture2D(uGrit,q*vec2(2.1,2.6)+.3).g*.35)*smoothstep(.015,.07,h)*smoothstep(.40,.16,h);
    c=mix(c,mix(hex(92.,60.,150.),hex(255.,150.,112.),near),s*.62);
    c+=hex(255.,140.,60.)*.42*exp(-h*13.)*pow(near,3.);
    c=mix(c,mix(hex(20.,15.,74.),hex(7.,6.,34.),smoothstep(-.6,.7,d.y)),uHigh);
    vec3 a=abs(d); vec2 g=(a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z)*46., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), e=fract(b*91.7);
    c+=vec3(.86,.88,1.)*smoothstep(.09,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.35+b*b*b))*step(.72,b)*max(uHigh,smoothstep(.2,.6,h)*.7)*(.75+.25*sin(uTime*1.1+b*60.));
    // De dampkring rond de bol; bij gloeiende lava wordt hij rood.
    vec3 o=vec3(0.,-uBall,0.)-uEye; float t=dot(o,d), m=(length(o-d*t)-uBall)/uBall;
    c+=mix(mix(hex(90.,70.,190.),hex(255.,150.,110.),near*.8),hex(255.,96.,34.),uMelt)*(exp(-max(m,0.)*mix(22.,9.,uMelt))*.85)*uHigh*step(0.,t);
    return c;
  }
  vec3 heaven(vec3 d){ return above(d,acos(clamp(dot(d,uDown),-1.,1.))-uLimb); }\n`;
const LAMP='const vec3 FRONT=vec3(-.46,.66,.60);\n';
// Het noorden van Amerika ligt boven op de bol, Zuid-Amerika kijkt naar de camera.
const AXES=(()=>{ const f=68*Math.PI/180, l=-82*Math.PI/180, v=a=>`vec3(${a.map(q=>q.toFixed(5))})`; return `const vec3 UPP=${v([Math.cos(f)*Math.cos(l),Math.cos(f)*Math.sin(l),Math.sin(f)])}, EAST=${v([-Math.sin(l),Math.cos(l),0])}, SOUTH=${v([Math.sin(f)*Math.cos(l),Math.sin(f)*Math.sin(l),-Math.cos(f)])};\n`; })();
const LAVA=`vec3 molten(vec2 p,float px,float k){ // k: 0 = nog geen barst, 1 = bijna alles vloeibaar
    vec2 o=(texture2D(uGrit,p*.013+uTime*.0003).rg-.5)*9.; vec4 a=texture2D(uGrit,(p+o)*.0074), b=texture2D(uGrit,(p-o)*.031-uTime*.0006);
    float seam=a.b*1.1+.42*(b.r-.5)+.30*(b.b-.4), hot=smoothstep(k*.66+.03,k*.66-.17-.10*k,seam);
    vec3 crust=mix(hex(26.,14.,34.),hex(98.,40.,40.),b.g*b.r*2.4)+hex(255.,60.,10.)*.30*k*smoothstep(.5,0.,seam);
    return mix(crust,mix(hex(206.,30.,8.),hex(255.,176.,62.),smoothstep(.25,1.,hot)*clamp((b.r-.30)*1.9+.25*a.r,0.,1.))*1.2,hot); }\n`;

function ground(uniforms,mirror) {
  return new THREE.ShaderMaterial({ uniforms, side:mirror?THREE.BackSide:THREE.FrontSide,
    vertexShader:`attribute vec4 aSpot; attribute vec2 aMore; uniform float uCount, uMelt, uTime; ${BEND} varying vec3 vN, vW, vL; varying vec2 vUv; varying float vBorn, vSize;
      void main(){ float c=cos(aMore.x), s=sin(aMore.x), born=smoothstep(0.,1.,clamp(uCount-aMore.y,0.,1.)); vBorn=born; vUv=uv; vL=position; vSize=aSpot.w;
        mat3 T=mat3(c,0.,-s,0.,1.,0.,s,0.,c); vec3 p=T*position*aSpot.w*uGrow, n=normalize(T*normal); p*=1.-smoothstep(.70,.97,uMelt); p.y*=(.02+.98*born)*(1.-uMelt*.9); p.y-=(1.-born)*.05+uMelt*.10;
        ${mirror?'p.y=-p.y; n.y=-n.y; p.x+=sin(p.y*26.+uTime*1.1)*.012*min(1.,-p.y*3.);':''}
        vec3 at=vec3(aSpot.x,0.,aSpot.z)+p; vN=lean(n,at); vec4 w=modelMatrix*vec4(bend(at),1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`uniform sampler2D uSkin; uniform float uAwake, uFog, uClose; ${SKY} ${LAMP} varying vec3 vN, vW, vL; varying vec2 vUv; varying float vBorn, vSize;
      void main(){
        vec4 t=texture2D(uSkin,vUv), g=texture2D(uGrit,vL.xz*.9+vSize*3.); float soft=texture2D(uSkin,vUv,3.6).r, h=vL.y, r=length(vL.xz); vec3 N=normalize(vN);
        if (h<.0) discard;
        vec3 rock=mix(hex(62.,44.,62.),hex(142.,104.,102.),t.g*.8+(g.a-.5)*.7), wood=mix(hex(20.,42.,42.),hex(62.,92.,60.),t.a*.6+(g.a-.4)*.8);
        float green=smoothstep(.50,.24,h+(t.a-.5)*.42), snow=smoothstep(.62,.68,h+(t.b-.5)*.22+(.5-t.g)*.24+(g.a-.5)*.16)*smoothstep(.55,1.1,vSize)*smoothstep(RIMF*.8,RIMF*1.2,r);
        vec3 c=mix(rock,wood,green); c=mix(c,hex(226.,222.,244.),snow); c=mix(hex(96.,74.,84.),c,smoothstep(.0,.05,h+(t.b-.5)*.03));
        float key=max(dot(N,normalize(uSun+vec3(0.,.22,0.))),0.), up=N.y*.5+.5, face=max(dot(N,normalize(vec3(-.35,.45,1.))),0.), open=mix(.34,1.,t.g*smoothstep(0.,.3,h)+1.-smoothstep(0.,.3,h));
        c*=(hex(255.,226.,206.)*max(dot(N,FRONT),0.)*1.5*uHigh+hex(255.,150.,104.)*key*3.7+mix(hex(70.,40.,96.),hex(150.,126.,214.),up)*.85+hex(238.,170.,196.)*face*.52)*open;
        // Gloeiende stromen, en hun schijnsel op de helling ernaast.
        float live=uAwake*vBorn, beat=.86+.14*sin(uTime*1.3+vSize*40.+r*9.), hot=max(t.r,smoothstep(RIMF,RIMF*.72,r))*live;
        c+=hex(255.,84.,24.)*(soft*.62+.9*exp(-max(r-RIMF*.5,0.)*15.))*live*beat;
        c=mix(c,mix(hex(255.,66.,14.),hex(255.,214.,120.),smoothstep(.45,1.,hot*(.72+.5*g.r)*(1.12-r*.35)))*1.18*beat,smoothstep(.12,.6,hot));
        vec3 e=vW-uEye; c=mix(c,haze(normalize(e)),(1.-exp(-pow(max(0.,length(e)-uClose)/uFog,1.6)))*(1.-uHigh));
        ${mirror?'c*=.92;':''}
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`.replaceAll('RIMF',RIM.toFixed(3)) });
}
function sea(uniforms) {
  const pos=[], idx=[], N=72, S=112;
  for (let i=0; i<=N; i++) for (let j=0; j<=S; j++) { const a=j/S*tau; pos.push(Math.sin(a),i/N,Math.cos(a)); if (i<N&&j<S) { const p=i*(S+1)+j, q=p+S+1; idx.push(p,q,p+1,p+1,q,q+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms,transparent:true,
    vertexShader:`uniform float uWide; ${BEND} varying vec3 vW; varying vec2 vP; void main(){ vP=position.xz*pow(position.y,3.)*uWide; vec4 w=modelMatrix*vec4(bend(vec3(vP.x,0.,vP.y)),1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`uniform float uFog, uClear, uClose; uniform sampler2D uWave, uLand; ${SKY} ${LAMP} ${AXES} ${LAVA} varying vec3 vW; varying vec2 vP;
      void main(){
        vec3 e=vW-uEye, d=normalize(e), N=normalize(vW+vec3(0.,uBall,0.)); float far=length(e), l=log2(far*.32), f=fract(l), z=exp2(-floor(l));
        vec2 q=vP*vec2(.55,1.), a=texture2D(uWave,q*z*.5+uTime*vec2(.010,.004)*z).rg, b=texture2D(uWave,q*z*.25-uTime*vec2(.006,.005)*z).rg, w=(mix(a,b,f)-.5)*2.;
        vec3 n=normalize(N+vec3(w.x,0.,w.y)*.17); vec3 r=reflect(d,n);
        float fres=.10+.90*pow(1.-max(dot(-d,n),0.),3.2);
        vec3 c=mix(hex(22.,24.,86.),mix(above(r,abs(asin(clamp(dot(r,N),-1.,1.)))*.85),hex(84.,74.,170.)*.6,uHigh*.7),clamp(fres,0.,1.));
        c+=hex(255.,150.,96.)*pow(max(dot(N,normalize(uSun+vec3(0.,.25,0.))),0.),2.)*.30*uHigh;
        float key=clamp(dot(N,FRONT),0.,1.);
        if (uHigh>.001) { // de wereldbol: zee en werelddelen in zacht licht van linksboven
          vec3 E=N.y*UPP+N.x*EAST+N.z*SOUTH; vec2 m=vec2(atan(E.y,E.x)/6.2831853+.5,asin(clamp(E.z,-1.,1.))/3.1415927+.5); float land=smoothstep(.40,.60,textureLod(uLand,m,0.).r);
          float r1=texture2D(uGrit,m*vec2(9.,5.)).r, r2=texture2D(uGrit,m*vec2(27.,15.)+.4).g, high=abs(E.z); vec3 ground=mix(hex(74.,128.,78.),hex(150.,160.,92.),r1*.7+r2*.4); ground=mix(ground,hex(206.,160.,104.),smoothstep(.16,.30,high)*smoothstep(.62,.46,high)*smoothstep(.42,.58,r1+.1*r2)); ground=mix(ground,hex(222.,222.,240.),smoothstep(.90,.96,high+.05*(r2-.5)));
          vec3 ocean=mix(hex(34.,70.,158.),hex(54.,112.,190.),r1*.7+.2*r2), b=mix(ocean,ground,land); b*=.30+1.05*smoothstep(-.1,.95,dot(N,FRONT)); b+=hex(255.,220.,200.)*pow(max(dot(reflect(d,N),FRONT),0.),16.)*.18*(1.-land); c=mix(c,b,min(1.,uHigh*2.)); }
        if (uMelt>.001) { vec3 m=molten(vP,far,uMelt)*mix(1.,.55+.6*key,.6); c=mix(c,m,smoothstep(0.,.10,uMelt)); }
        c=mix(c,haze(d),(1.-exp(-pow(max(0.,far-uClose)/uFog,1.6)))*(1.-uHigh));
        float rim=1.-max(dot(-d,N),0.); c+=mix(hex(150.,110.,230.),hex(255.,130.,50.),uMelt)*pow(rim,4.)*.75*uHigh;
        gl_FragColor=vec4(c,mix(1.,.52+.4*pow(clamp(fres,0.,1.),1.5),uClear));
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled=false; m.renderOrder=1;
  return m;
}

/* ---------- rook en gloed ---------- */
function cloth(kind) {
  const c=document.createElement('canvas'), n=c.width=c.height=128, x=c.getContext('2d'), im=x.createImageData(n,n);
  for (let j=0,q=0; j<n; j++) for (let i=0; i<n; i++,q+=4) {
    const u=i/n*2-1, v=j/n*2-1; let a, l=1;
    if (kind==='puff') { const w=noise(u*2.6+9,v*2.6+9,3)*.62+noise(u*6+3,v*6+5,1)*.38; a=smooth(1,.18,Math.hypot(u,v)+(w-.5)*.75); l=.62+.62*noise(u*3+2,v*3+7,6); }
    else { const y=(1-v)/2, bend=y*y*.55-.32, wide=.05+.36*y**.8, w=noise(u*4+3,y*7,2)*.6+noise(u*9,y*15,4)*.4; a=smooth(1,.25,Math.abs(u-bend)/wide+(w-.5)*1.1)*smooth(1,.62,y)*smooth(0,.05,y); l=.62+.62*noise(u*5,y*8,9); }
    im.data[q]=im.data[q+1]=im.data[q+2]=Math.min(255,l*220); im.data[q+3]=a*255;
  }
  x.putImageData(im,0,0); const t=new THREE.CanvasTexture(c); t.anisotropy=4; return t;
}
function sprites(uniforms,most,vertex,fragment,blending) {
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]);
  const a=new THREE.InstancedBufferAttribute(new Float32Array(most*4),4), b=new THREE.InstancedBufferAttribute(new Float32Array(most*2),2); g.setAttribute('aSpot',a); g.setAttribute('aMore',b); g.instanceCount=0;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms,transparent:true,depthWrite:false,blending:blending||THREE.NormalBlending,
    vertexShader:`attribute vec4 aSpot; attribute vec2 aMore; uniform float uTime, uAwake, uCount, uMelt; ${BEND} varying vec2 vUv; varying float vLife, vShow; varying vec3 vW; ${vertex}`,
    fragmentShader:`uniform sampler2D uMap; uniform float uFog, uClose; ${SKY} varying vec2 vUv; varying float vLife, vShow; varying vec3 vW; ${fragment}` }));
  m.frustumCulled=false;
  return { m,put(i,x,y,z,s,p,q) { a.setXYZW(i,x,y,z,s); b.setXY(i,p,q); },done(n) { g.instanceCount=n; a.needsUpdate=b.needsUpdate=true; } };
}
const BILL='vec4 e=viewMatrix*modelMatrix*vec4(at,1.); vW=(modelMatrix*vec4(at,1.)).xyz;';

export function volcanoes(root,kit,item) {
  const scene=root.parent, list=places();
  const u={ uR:{ value:9000 },uGrow:{ value:1 },uBall:{ value:9000 },uCount:{ value:1 },uAwake:{ value:0 },uMelt:{ value:0 },uTime:{ value:0 },uHigh:{ value:0 },uDown:{ value:V(0,-1,0) },uLimb:{ value:1.57 },uFog:{ value:60 },uClose:{ value:0 },uBig:{ value:0 },uWide:{ value:400 },uClear:{ value:1 },uSun:{ value:SUN },uEye:{ value:V() },uGrit:{ value:grit() },uWave:{ value:ripples() },uSkin:{ value:painted() },uLand:{ value:lands() } };
  dome(root,SKY,u);
  const spot=new THREE.InstancedBufferAttribute(new Float32Array(MOST*4),4), more=new THREE.InstancedBufferAttribute(new Float32Array(MOST*2),2);
  list.forEach((p,i)=>{ spot.setXYZW(i,p.x,0,p.z,p.s); more.setXY(i,p.turn,i); });
  const peak=(sides,rings,mirror)=>{ const g=mountain(sides,rings); g.setAttribute('aSpot',spot); g.setAttribute('aMore',more); g.instanceCount=0; const m=new THREE.Mesh(g,ground(u,mirror)); m.frustumCulled=false; root.add(m); return m; };
  // De grote vulkaan is fijn gemaakt, de rest steeds grover naarmate er meer zijn.
  const heroSpot=new THREE.InstancedBufferAttribute(new Float32Array([0,0,0,1.3]),4), heroMore=new THREE.InstancedBufferAttribute(new Float32Array([0,0]),2);
  const single=(sides,rings,mirror)=>{ const m=peak(sides,rings,mirror); m.geometry.setAttribute('aSpot',heroSpot); m.geometry.setAttribute('aMore',heroMore); m.geometry.instanceCount=1; return m; };
  const hero=single(200,56), glass=single(72,20,true), near=peak(48,15), low=peak(20,8), tiny=peak(6,3), dot=peak(4,1), big=peak(56,18), flip=peak(24,8,true), water=sea(u); root.add(water);
  const giantSpot=new THREE.InstancedBufferAttribute(new Float32Array(20),4), giantMore=new THREE.InstancedBufferAttribute(new Float32Array(GIANTS.flatMap((_,i)=>[list[i].turn*(i?1:0),i])),2); big.geometry.setAttribute('aSpot',giantSpot); big.geometry.setAttribute('aMore',giantMore);
  // Het verre deel van de lijst begint na de grote vulkaan: die tekenen we apart.
  for (const m of [near,flip]) { m.geometry.setAttribute('aSpot',new THREE.InstancedBufferAttribute(spot.array.subarray(4),4)); m.geometry.setAttribute('aMore',new THREE.InstancedBufferAttribute(more.array.subarray(2),2)); }

  const PUFFS=2600, fog='float fade=exp(-pow(max(0.,length(vW-uEye)-uClose)/uFog,1.6)); fade=mix(fade,1.,uHigh);';
  const puffs=sprites({ ...u,uMap:{ value:cloth('puff') } },PUFFS,`void main(){
      float l=fract(aMore.x+uTime*.022), s=aSpot.w*uGrow, a=aMore.x*40.; vLife=l; vUv=position.xy*.5+.5; vShow=uAwake*clamp(uCount-aMore.y,0.,1.);
      vec3 at=bend(vec3(aSpot.x+s*(l*l*1.05+sin(a+l*5.)*.10*l),s*(.93+1.25*pow(l,.8)),aSpot.z-s*.2*l)); ${BILL}
      float c=cos(a+l*.8), q=sin(a+l*.8), w=s*mix(.11,.60,pow(l,.75)); e.xy+=mat2(c,q,-q,c)*position.xy*w; gl_Position=projectionMatrix*e; }`,
    `void main(){ vec4 t=texture2D(uMap,vUv); float hot=exp(-vLife*7.); ${fog}
      vec3 c=mix(mix(hex(104.,78.,132.),hex(214.,150.,166.),t.r*.95),hex(255.,122.,48.)*1.25,hot); c=mix(haze(normalize(vW-uEye)),c,fade);
      gl_FragColor=vec4(c,t.a*vShow*smoothstep(0.,.05,vLife)*pow(1.-vLife,1.0)*.86);
      #include <colorspace_fragment>
    }`);
  const plumes=sprites({ ...u,uMap:{ value:cloth('plume') } },EXACT,`void main(){
      float s=aSpot.w*uGrow; vLife=position.y*.5+.5; vUv=position.xy*.5+.5; vShow=uAwake*clamp(uCount-aMore.y,0.,1.)*(1.-smoothstep(.5,.9,uMelt));
      vec3 root=vec3(aSpot.x,s*.93,aSpot.z), at=bend(root+vec3(0.,s*1.5*vLife,0.)); ${BILL}
      e.x+=(position.x+.32)*s*.75+sin(uTime*.5+aMore.x*50.)*.05*s*vLife; gl_Position=projectionMatrix*e; }`,
    `void main(){ vec4 t=texture2D(uMap,vUv); ${fog}
      vec3 c=mix(mix(hex(96.,70.,130.),hex(216.,152.,168.),t.r),hex(255.,120.,44.)*1.2,exp(-vLife*6.)); c=mix(haze(normalize(vW-uEye)),c,fade);
      gl_FragColor=vec4(c,t.a*vShow*.72);
      #include <colorspace_fragment>
    }`);
  const glows=sprites({ ...u,uMap:{ value:null } },MOST,`uniform float uBig; void main(){ float s=aSpot.w*uGrow*(1.+uBig); vLife=0.; vUv=position.xy; vShow=uAwake*clamp(uCount-aMore.y,0.,1.)*(.88+.12*sin(uTime*1.7+aMore.x*60.))*(1.-uMelt);
      vec3 at=bend(vec3(aSpot.x,aSpot.w*uGrow,aSpot.z)); ${BILL} e.xy+=position.xy*s*.62; e.z+=.25*s; gl_Position=projectionMatrix*e; }`,
    `void main(){ float r=length(vUv); if (r>1.) discard; ${fog} gl_FragColor=vec4(hex(255.,112.,36.)*pow(1.-r,2.4)*.72*vShow*fade,1.); }`,THREE.AdditiveBlending);
  const WAFT=26, smoke=sprites({ ...u,uMap:{ value:puffs.m.material.uniforms.uMap.value } },GIANTS.length*WAFT,puffs.m.material.vertexShader.slice(puffs.m.material.vertexShader.indexOf('void main()')),puffs.m.material.fragmentShader.slice(puffs.m.material.fragmentShader.indexOf('void main()')));
  smoke.m.renderOrder=3; root.add(smoke.m); plumes.m.renderOrder=3; puffs.m.renderOrder=3; glows.m.renderOrder=2; root.add(plumes.m,puffs.m,glows.m);
  list.slice(0,EXACT).map((p,i)=>[p,i]).sort((a,b)=>a[0].z-b[0].z).forEach(([p,i],k)=>plumes.put(k,p.x,0,p.z,i<GIANTS.length?0:p.s,rnd(i+5),i)); list.forEach((p,i)=>glows.put(i,p.x,0,p.z,p.s,rnd(i+5),i));
  plumes.done(0); glows.done(0);

  // Een vissersdorp aan de voet: kleine warme lichtjes langs de kust. Zo zie je hoe groot de berg is.
  const lit=[]; for (let i=0; i<90; i++) { const a=mix(-1.35,.05,rnd(i))+.02, edge=(()=>{ let r=BASE*1.15; while (height(r,a)<.012+.05*rnd(i+4)**2) r-=.012; return r; })(); lit.push(Math.sin(a)*edge*1.3,height(edge,a)*1.3+.008,Math.cos(a)*edge*1.3); }
  const lamps=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(lit,3)),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ uDim:{ value:1 },uPx:{ value:2 } },
    vertexShader:'uniform float uPx; varying float k; void main(){ k=.45+.55*fract(position.x*91.7); vec4 e=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*e; gl_PointSize=uPx*k*2.2/-e.z; }',
    fragmentShader:'uniform float uDim; varying float k; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.72,.36)*pow(max(0.,1.-r),1.6)*1.5*uDim*k,1.); }' }));
  lamps.frustumCulled=false; lamps.renderOrder=2; root.add(lamps);

  const view=lens(scene,item,{ near:.2,far:900,room:.95,after:(c,r)=>{
    u.uEye.value.copy(c.position); lamps.material.uniforms.uPx.value=r.domElement.height*.018;
    const R=u.uR.value; u.uDown.value.set(-c.position.x,-R-c.position.y,-c.position.z); u.uLimb.value=Math.asin(Math.min(1,R/u.uDown.value.length())); u.uDown.value.normalize();
  } });
  const at=V(), round=(x,y,z)=>{ const R=u.uR.value, r=Math.hypot(x,z), a=r/R, q=(R+y)*Math.sin(a)/(r||1); return at.set(x*q,(R+y)*Math.cos(a)-R,z*q); };
  let n=0, first=true, was=-1, near0=0; const s={ l:0,on:0,melt:0,high:0 };
  function deal(count) { // hoeveel pluimen en welke fijnheid
    const some=Math.min(count,MOST), each=some?clamp(Math.floor(PUFFS/some),7,30):0;
    const group=some<=MID?0:1; plumes.done(group?(some<=EXACT?EXACT:0):0); glows.done(some);
    if (!group&&each) { let k=0; for (const [i,p] of list.slice(0,some).map((p,i)=>[i,p]).filter(([i])=>some<=FEW||i>=GIANTS.length).sort((a,b)=>a[1].z-b[1].z)) for (let j=0; j<each&&k<PUFFS; j++) puffs.put(k++,p.x,0,p.z,p.s,(j+.7*rnd(i*31+j))/each,i); puffs.done(k); } else puffs.done(0);
  }
  return { width:4,height:4,dir:[0,.2,1],look:[0,.8,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const k=glide(dt,4), lg=Math.log10(Math.max(1,n)), go=(key,to,q=k)=>{ s[key]+=(to-s[key])*q; if (Math.abs(to-s[key])<.0008) s[key]=to; };
      go('l',lg); go('on',n?1:0); go('melt',n?.98*smooth(4.6,8.4,lg)**.8:0); go('high',n?smooth(1.95,2.5,lg):0);
      const now=Math.min(MOST,Math.max(1,Math.abs(s.l-lg)<.0009?n||1:10**s.l)), count=Math.min(MOST,Math.max(1,n));
      if (count!==was||(n>0)!==near0) { was=count; near0=n>0; deal(n?count:0); }
      const some=Math.ceil(now-1e-6), globe=smooth(1.95,2.5,s.l);
      u.uCount.value=now; u.uAwake.value=s.on; u.uMelt.value=s.melt; u.uHigh.value=s.high; u.uTime.value=t;
      const grow=u.uGrow.value=mix(1,1.22,smooth(0,.6,s.l))+.5*smooth(1,2.8,s.l)-.55*globe+.42*smooth(2.9,4.3,s.l), wide=STEP*Math.sqrt(now), R=u.uR.value=u.uBall.value=some<=FEW?BALL*(EXACT/now)**.62:wide/reach(s.l);
      hero.visible=glass.visible=some<=MID; glass.visible&&=some<=FEW; near.geometry.instanceCount=flip.geometry.instanceCount=some<=FEW?some-1:0; low.geometry.instanceCount=some>FEW&&some<=MID?some:0; tiny.visible=dot.visible=plumes.m.visible=glows.m.visible=s.melt<.97; tiny.geometry.instanceCount=some>MID&&some<=FINE?some:0; dot.geometry.instanceCount=some>FINE?some:0;
      // De grote vijf groeien uit de eerste vijf van het veld.
      big.visible=some>FEW&&s.melt<.97; smoke.m.visible=big.visible&&s.melt<.65; big.geometry.instanceCount=GIANTS.length; if (big.visible) { GIANTS.forEach(([a,to,size],i)=>{ const p=list[i], x=mix(p.x,Math.sin(to)*a*R,globe), z=mix(p.z,Math.cos(to)*a*R,globe), q=mix(p.s,size*R/grow,globe); giantSpot.setXYZW(i,x,0,z,q); for (let j=0; j<WAFT; j++) smoke.put(i*WAFT+j,x,0,z,q*(1-smooth(.35,.65,s.melt)),(j+.7*rnd(i*31+j))/WAFT,i); }); giantSpot.needsUpdate=true; smoke.done(GIANTS.length*WAFT); }
      hero.visible=some<=FEW; near.visible=flip.visible=some>1&&some<=FEW; u.uClear.value=smooth(FEW,20,now);
      lamps.visible=now<30; lamps.material.uniforms.uDim.value=smooth(30,8,now);
      // Kijkhoek: vlak over het water bij één berg, en steeds meer van boven.
      const l=s.l; view.tilt=mix(.085,.15,smooth(0,.7,l))+.25*smooth(.7,2,l)+.10*smooth(1.8,3.1,l); view.turn=0; view.tilt+=.20*smooth(1.1,.7,view.wide)*smooth(.7,1.6,l); view.tilt=mix(view.tilt,.42,globe); // smal: meer van boven, dan vult het veld de hoogte
      view.used=0; const put=(x,y,z)=>{ const p=round(x,y,z); view.put(p.x,p.y,p.z); };
      if (some<=FEW) { const more=smooth(0,.4,l); put(-1.8-.2*(1-more),0,1.2); put(1.8+.2*(1-more),0,1.2); put(0,-.18,1.75+.3*more); put(0,mix(1.95,2.7,s.on),0); for (let i=1; i<some; i++) { const p=list[i], b=clamp(now-i), w=BASE*p.s*grow; put(p.x*b-w,0,p.z*b+w*.5); put(p.x*b+w,0,p.z*b+w*.5); put(p.x*b,p.s*grow*1.7,p.z*b); } }
      else {
        if (globe<1) for (let i=0; i<16; i++) { const a=i/16*tau, x=Math.sin(a)*wide*.96, z=Math.cos(a)*wide; put(x,0,z*1.02); put(x,z<0?1.6+wide*.17*(1-globe):1,z); }
        // Langzaam komt de hele bol in beeld, met bovenop de grote vulkanen en hun rook.
        if (globe>0) { const C=Math.cos(view.tilt), S=Math.sin(view.tilt), big=R*1.02*globe; for (let i=0; i<12; i++) { const a=i/12*tau, x=Math.cos(a)*big, y=Math.sin(a)*big; view.put(x,-R*globe+y*C,-y*S); } GIANTS.forEach(([a,to,size],i)=>put(Math.sin(to)*a*R*globe,size*R*globe*(i?1.25:1.75),Math.cos(to)*a*R*globe)); }
      }
      u.uFog.value=mix(34,40+wide*7,smooth(0,1.3,l)); u.uBig.value=.9*smooth(.9,.4,view.wide)*smooth(2.4,3,l)+.8*globe; u.uClose.value=view.dist*.85*smooth(.4,1.3,l); u.uWide.value=Math.min(Math.PI*R*.999,mix(260,900,smooth(0,2.5,l)));
    }};
}
