// De lagune van Venetië: gouden lucht, water dat echt spiegelt, ochtendnevel, meerpalen en een lege gondel.
import * as THREE from 'three';
import { orb, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { HEX } from './optics.js';

export const SUN=V(.085,.092,-1).normalize();
const mix=(a,b,k)=>a+(b-a)*k;

/* ---------- lucht en kromming ----------
   uR is de straal van de bol waar alles op ligt. Bij kleine gokken is die zo groot dat het vlak lijkt. */
export const BEND=`uniform float uR;
  vec3 bend(vec3 p){ float r=length(p.xz), a=r/uR, s=sin(a*.5); vec2 d=r>1e-5?p.xz/r:vec2(0.,1.); return vec3(d*(uR+p.y)*sin(a),p.y*cos(a)-2.*s*s*uR).xzy; }
  vec3 lean(vec3 n,vec3 p){ float r=length(p.xz), a=r/uR; vec2 d=r>1e-5?p.xz/r:vec2(0.,1.); float q=dot(n.xz,d); return vec3(n.xz+d*(q*cos(a)+n.y*sin(a)-q),n.y*cos(a)-q*sin(a)).xzy; }\n`;
export const SKY=`uniform vec3 uSun, uEye, uDown; uniform float uHigh, uLimb, uR, uMist, uTime; uniform sampler2D uGrit; ${HEX}
  float toward(vec3 d){ return pow(max(dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5,0.),5.); }
  vec3 haze(vec3 d){ float k=toward(d); return mix(mix(hex(222.,164.,142.),hex(255.,206.,124.),k),mix(hex(226.,196.,180.),hex(255.,222.,164.),k),uMist); }
  vec3 above(vec3 d,float h){ // h: hoek boven de kim
    float near=toward(d); h=max(h,0.); vec3 c=haze(d);
    c=mix(c,mix(hex(228.,150.,126.),hex(255.,184.,104.),near),smoothstep(.0,.10,h)*(1.-.45*uMist));
    c=mix(c,mix(hex(138.,160.,168.),hex(240.,186.,136.),near),smoothstep(.07,.26,h)); c=mix(c,mix(hex(58.,128.,150.),hex(126.,158.,160.),near),smoothstep(.20,.52,h)); c=mix(c,hex(22.,92.,122.),smoothstep(.44,1.1,h));
    vec2 q=vec2(atan(d.x,-d.z)*.34+.2,h*2.3); float a=texture2D(uGrit,q+vec2(uTime*.0005,0.)).r*.62+texture2D(uGrit,q*vec2(2.3,3.1)+.4).g*.38, s=smoothstep(.49,.70,a)*smoothstep(.03,.12,h)*smoothstep(.62,.22,h);
    c=mix(c,mix(hex(214.,150.,150.),hex(255.,232.,184.),clamp(near*1.1+smoothstep(.72,.5,a)*.3,0.,1.)),s*.72);
    // De Dolomieten, heel ver weg in de nevel.
    float az=atan(d.x,-d.z), m=.010+.040*texture2D(uGrit,vec2(az*.42+.07,.37)).r*smoothstep(-.1,-.9,az)+.030*texture2D(uGrit,vec2(az*.9+.3,.81)).g*smoothstep(.25,1.,abs(az-.085)); m+=(texture2D(uGrit,vec2(az*2.6,.13)).g-.5)*.016;
    c=mix(c,mix(hex(172.,140.,156.),hex(240.,180.,130.),near),smoothstep(.0016,-.0016,h-m)*(.50-.22*uMist)*(1.-uHigh));
    float o=acos(clamp(dot(d,uSun),-1.,1.)); c+=hex(255.,196.,104.)*(.46*exp(-o*7.)+.12*exp(-o*2.))*(1.-uHigh); c=mix(c,vec3(1.,.95,.78)*1.12,smoothstep(.034,.028,o)*(1.-.35*uMist)*(1.-uHigh));
    if (uHigh>.001) {
      vec3 n=mix(hex(6.,46.,68.),hex(4.,14.,36.),smoothstep(-.6,.7,d.y)); vec3 b=abs(d); vec2 g=(b.y>max(b.x,b.z)?d.xz/b.y:b.x>b.z?d.yz/b.x:d.xy/b.z)*46., id=floor(g); float e=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), f=fract(e*91.7);
      n+=uHigh*vec3(1.,.95,.84)*smoothstep(.09,0.,length(fract(g)-.3-.4*vec2(f,fract(f*37.)))/(.35+e*e*e))*step(.72,e)*(.75+.25*sin(uTime*1.1+e*60.));
      vec3 v=vec3(0.,-uR,0.)-uEye; float t=dot(v,d), w=(length(v-d*t)-uR)/uR; n+=mix(hex(90.,170.,190.),hex(255.,196.,120.),near)*exp(-max(w,0.)*17.)*.9*step(0.,t); c=mix(c,n,uHigh);
    }
    return c; }
  vec3 heaven(vec3 d){ return above(d,acos(clamp(dot(d,uDown),-1.,1.))-uLimb); }\n`;

/* ---------- water ----------
   uMirror: alles wat op het water staat, op zijn kop getekend vanuit dezelfde camera. De rimpels trekken dat beeld uit elkaar. */
export function sea(uniforms) {
  const pos=[], idx=[], N=64, S=96;
  for (let i=0; i<=N; i++) for (let j=0; j<=S; j++) { const a=j/S*tau; pos.push(Math.sin(a),i/N,Math.cos(a)); if (i<N&&j<S) { const p=i*(S+1)+j, q=p+S+1; idx.push(p,q,p+1,p+1,q,q+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms,
    vertexShader:`uniform float uWide; ${BEND} varying vec3 vW; varying vec2 vP; varying vec4 vC; void main(){ vP=position.xz*pow(position.y,3.)*uWide; vec4 w=modelMatrix*vec4(bend(vec3(vP.x,0.,vP.y)),1.); vW=w.xyz; vC=gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`uniform float uFog, uClose, uFlat; uniform sampler2D uWave, uMirror; ${SKY} varying vec3 vW; varying vec2 vP; varying vec4 vC;
      void main(){
        vec3 e=vW-uEye, d=normalize(e), N=normalize(vW+vec3(0.,uR,0.)); float far=length(e), l=log2(max(1.,far*.20)), f=fract(l), z=exp2(-floor(l)); vec2 q=vP*vec2(.62,1.);
        vec4 A=texture2D(uWave,q*z*.21+uTime*vec2(.006,.009)*z), B=texture2D(uWave,q*z*.105-uTime*vec2(.006,.003)*z), C=texture2D(uWave,q*z*.57+uTime*vec2(-.012,.010)*z); vec2 w=(mix(A.rg,B.rg,f)-.5)*2.+(C.rg-.5)*.6;
        vec3 n=normalize(N+vec3(w.x,0.,w.y)*mix(.085,.05,uMist)), r=reflect(d,n); float up=dot(r,N); r+=N*(abs(up)-up);
        float fres=clamp(.17+.83*pow(1.-max(dot(-d,n),0.),3.),0.,1.);
        vec3 deep=mix(hex(10.,84.,98.),hex(44.,150.,140.),A.b*.9); deep=mix(deep,hex(196.,158.,96.),.10+.24*toward(d));
        float below=smoothstep(.25,.62,-d.y); deep=mix(deep,mix(hex(8.,116.,128.),hex(40.,172.,164.),A.b),.72*below); fres*=1.-.45*below;
        vec3 sky=above(r,asin(clamp(dot(r,N),-1.,1.))*.58); sky=mix(sky,hex(58.,120.,140.)*.8,uHigh*.75);
        vec2 s=vC.xy/vC.w*.5+.5; s+=vec2(w.x*.012,w.y*.030)*min(1.,9./far); vec4 m=texture2D(uMirror,clamp(s,.002,.998)); float on=uFlat*(1.-uHigh); sky=sky*(1.-m.a*on)+m.rgb*on*.94; fres=mix(fres,max(fres,mix(.62,.20,smoothstep(.22,.55,-d.y))),m.a*on);
        vec3 c=mix(deep,sky,fres);
        vec3 r2=reflect(d,normalize(N+vec3(w.x*.30+(C.r-.5)*.5,0.,w.y*.7+(C.g-.5)*1.3)*smoothstep(1.,9.,far))); float glint=pow(max(dot(r2,uSun),0.),170.)*mix(.30,.62,smoothstep(.45,.12,-d.y)), wide=pow(max(dot(normalize(r*vec3(1.,.42,1.)),uSun),0.),30.); c+=vec3(1.,.80,.46)*(glint*.85+wide*.34)*(1.-m.a*on)*(1.-uHigh);
        c+=hex(255.,196.,120.)*pow(max(dot(N,normalize(uSun+vec3(0.,.5,.6))),0.),2.)*.16*uHigh;
        c=mix(c,haze(d),(1.-exp(-pow(max(0.,far-uClose)/uFog,1.5)))*(1.-uHigh)); float rim=1.-max(dot(-d,N),0.); c+=hex(255.,206.,140.)*pow(rim,4.)*.5*uHigh;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled=false; m.renderOrder=1; return m;
}

// Slierten nevel die laag over het water trekken.
export function mist(uniforms,count) {
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('aSpot',new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length:count },(_,i)=>{ const z=mix(-46,-2.2,(i/(count-1))**.6); return [(rnd(i*3+1)-.5)*(9-z*1.1),z,5+4*rnd(i+4)-z*.16,rnd(i+9)]; }).flat()),4)); g.instanceCount=count;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms,transparent:true,depthWrite:false,
    vertexShader:'attribute vec4 aSpot; uniform float uTime; varying vec2 vUv; varying float vS; varying vec3 vW; void main(){ vUv=position.xy; vS=aSpot.w; vec3 p=vec3(aSpot.x+sin(uTime*.05+aSpot.w*20.)*1.2+position.x*aSpot.z,(position.y+.72)*aSpot.z*.13,aSpot.y); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader:`uniform float uVeil; ${SKY} varying vec2 vUv; varying float vS; varying vec3 vW; void main(){ vec2 q=vec2(vUv.x*.35+vS*7.+uTime*.004,vUv.y*.12+vS*3.); float a=texture2D(uGrit,q).r*.6+texture2D(uGrit,q*2.3+.3).g*.4; a=smoothstep(.34,.68,a)*smoothstep(1.,.25,abs(vUv.x))*smoothstep(1.,.0,vUv.y)*smoothstep(-1.,-.05,vUv.y);
      gl_FragColor=vec4(mix(haze(normalize(vW-uEye)),vec3(1.,.93,.82),.35),a*uVeil);\n#include <colorspace_fragment>\n}` }));
  m.frustumCulled=false; m.renderOrder=4; return m;
}

/* ---------- gondel ----------
   Bijna vijf lang, de boeg naar +x. Zwarte lak, goud snijwerk, rood fluweel, en niemand aan boord. */
const HALF=2.35, beam=k=>.35*(1-Math.abs(k)**2.5)**.85+.012, sheer=k=>.30+.98*Math.abs(k)**3.1*(k>0?1.12:.98), keel=k=>-.07+1.12*Math.abs(k)**4.6*(k>0?1.08:.96);
function skin(rows,color,flip) {
  const P=[], C=[], idx=[], n=rows[0].length, c=new THREE.Color(); rows.forEach((r,i)=>r.forEach((p,j)=>{ P.push(...p); c.set(typeof color==='function'?color(...p):color); C.push(c.r,c.g,c.b); if (i<rows.length-1&&j<n-1) { const a=i*n+j, b=a+n; flip?idx.push(a,a+1,b,b,a+1,b+1):idx.push(a,b,a+1,a+1,b,b+1); } }));
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const LACK='#15161f', GOLD='#e3b04e', VELVET='#b3202e';
export function gondola() {
  const N=56, ks=Array.from({ length:N+1 },(_,i)=>i/N*2-1), outer=[], inner=[], fore=[], aft=[], S=shine;
  for (const k of ks) {
    const x=k*HALF, w=beam(k), t=sheer(k), b=Math.min(keel(k),t-.03), side=s=>[[1,1],[.97,.72],[.86,.40],[.66,.12],[.34,.0]].map(([z,y])=>[x,mix(b,t,y),s*w*z]);
    outer.push([...side(1),[x,b-.008,0],...side(-1).reverse()]);
    const open=smooth(.44,.40,Math.abs(k+.02)), low=mix(t-.03,.07,open), q=Math.max(.004,w-.035); inner.push([[x,t,q],[x,mix(low,t,.5),q*.97],[x,low,q*.86],[x,low,0],[x,low,-q*.86],[x,mix(low,t,.5),-q*.97],[x,t,-q]]);
    const deck=[[x,t,w-.02],[x,t+.030,w*.5],[x,t+.040,0],[x,t+.030,-w*.5],[x,t,-w+.02]]; if (k>=.37) fore.push(deck); if (k<=-.41) aft.push(deck);
  }
  const rail=s=>wire(ks.filter((_,i)=>i%2===0).map(k=>[k*HALF,sheer(k)+.006,s*beam(k)]),.017,6,70), line=(s,d,r)=>wire(ks.filter((k,i)=>i%2===0&&Math.abs(k)<.93).map(k=>{ const b=Math.min(keel(k),sheer(k)-.03); return [k*HALF,mix(b,sheer(k),d),s*(beam(k)*(.97+.03*smooth(.72,1,d))+.004)]; }),r,5,60);
  const extra=[[skin(outer,(x,y)=>y<.03?'#2a1c1a':LACK,true),null,{ gloss:.95 }],[skin(inner,(x,y)=>y<.12?'#6e3b22':'#2a1b18'),null,{ gloss:.02 }],[skin(fore,LACK),null,{ gloss:.30 }],[skin(aft,LACK),null,{ gloss:.30 }]];
  for (const s of [1,-1]) extra.push([rail(s),GOLD,{ gloss:.9 }],[line(s,.80,.008),GOLD,{ gloss:.8 }]);
  // Gouden krullen op het voor- en achterdek.
  for (const [a,b] of [[.44,.90],[-.90,-.48]]) for (const s of [1,-1]) extra.push([wire(Array.from({ length:15 },(_,i)=>{ const k=mix(a,b,i/14); return [k*HALF,sheer(k)+.040,s*beam(k)*(.52+.16*Math.sin(i*1.35))]; }),.009,5,44),GOLD,{ gloss:.9 }]);
  return bake((g,{ box,ball,disc,rod,curve,group,plate })=>{
    // Het ijzer op de boeg: de brede kop, zes tanden en één naar achteren.
    const stem=k=>[k*HALF,Math.min(keel(k),sheer(k)-.03)], ST='#ffffff', path=[.80,.85,.90,.94,.97,1].map(stem), top=sheer(1); const f=S(plate(g,ST,[...path.map(([x,y])=>[x-.012,y+.02]),[HALF+.0,top+.16],[HALF-.06,top+.27],[HALF+.03,top+.36],[HALF+.17,top+.33],[HALF+.21,top+.20],[HALF+.12,top+.08],...path.slice().reverse().map(([x,y],i)=>[x+.075-.010*i,y-.035])],.040,.012),1);
    for (let i=0; i<6; i++) S(box(g,ST,HALF+.170-.018*i-.012*i*i*.35,top+.02-i*.062,0,.17,.030,.036,.008),1); S(box(g,ST,HALF-.09,top+.07,0,.13,.030,.036,.008),1);
    curve(g,'#1b1c26',[[-HALF+.02,sheer(-1)-.08,0],[-HALF-.08,sheer(-1)+.10,0],[-HALF-.02,sheer(-1)+.26,0]],.045); S(ball(g,GOLD,-HALF-.02,sheer(-1)+.29,0,.05),1);
    // Tapijt, bank met gebeeldhouwde leuning, krukjes en kussens.
    box(g,'#8f1d2a',.02,.088,0,1.45,.018,.40,.006); for (const z of [-.19,.19]) box(g,GOLD,.02,.100,z,1.42,.008,.018,.003);
    S(box(g,'#20140f',-.52,.20,0,.40,.24,.52,.04),.8); box(g,VELVET,-.50,.345,0,.42,.10,.50,.045); const back=group(g,-.74,.46,0); back.rotation.z=.20; S(box(back,'#20140f',-.02,0,0,.06,.50,.56,.03),.9); box(back,VELVET,.030,.0,0,.05,.38,.46,.03);
    S(curve(back,GOLD,[[0,.22,-.27],[0,.30,-.18],[0,.27,-.09],[0,.40,0],[0,.27,.09],[0,.30,.18],[0,.22,.27]],.022),1); S(ball(back,GOLD,0,.42,0,.045),1); for (const z of [-.28,.28]) { S(rod(g,'#20140f',[-.70,.44,z],[-.36,.46,z],.022),.9); S(ball(g,GOLD,-.35,.46,z,.034),1); }
    for (const z of [-.13,.13]) { box(g,'#c92f3b',-.50,.43,z,.24,.13,.22,.055).rotation.z=.5; S(ball(g,GOLD,-.40,.40,z+.10,.018),1); }
    for (const [x,z] of [[.28,.17],[.28,-.17]]) { S(disc(g,'#20140f',x,.20,z,.10,.20,.12,16),.8); disc(g,VELVET,x,.32,z,.115,.06,.12,18); }
    // Koperen zeepaardjes op de boorden, de vork voor de riem, en de riem zelf op het dek.
    for (const s of [1,-1]) { const y=sheer(.06)+.02, z=s*beam(.06); S(curve(g,GOLD,[[.12,y,z],[.17,y+.10,z],[.09,y+.17,z],[.15,y+.26,z],[.24,y+.25,z]],.020),1); S(ball(g,GOLD,.22,y+.27,z,.034),1); }
    curve(g,'#8a5528',[[-1.22,.36,.30],[-1.20,.58,.33],[-1.26,.72,.36],[-1.17,.86,.37],[-1.08,.84,.38]],.036); curve(g,'#8a5528',[[-1.24,.70,.36],[-1.34,.78,.36]],.028);
    rod(g,'#c08a50',[-1.62,.52,-.20],[1.22,.455,-.13],.020); const blade=box(g,'#c08a50',1.52,.47,-.12,.72,.022,.095,.010); blade.rotation.z=.10; for (let i=0; i<3; i++) S(box(g,i%2?GOLD:'#b3202e',1.62+i*.07,.482+i*.007,-.12,.035,.024,.097,.004),.6);
    // Een lantaarntje op de voorplecht.
    S(rod(g,GOLD,[1.30,.50,0],[1.30,.74,0],.014),1); S(disc(g,GOLD,1.30,.76,0,.055,.02,.055,8),1); S(disc(g,'#ffe2a0',1.30,.83,0,.048,.12,.042,8),.6); S(disc(g,GOLD,1.30,.92,0,.012,.07,.062,8),1); S(ball(g,GOLD,1.30,.965,0,.014),1);
  },extra);
}
// Plekken voor rekentekens op de zijkant van de romp.
export const plaque=(x)=>{ const k=x/HALF, w=beam(k), t=sheer(k), b=keel(k); return { y:mix(b,t,.56),z:w*.915+.006,lean:Math.atan2(w*.11,(t-b)*.32) }; };

/* ---------- palen ---------- */
let stripes;
function barber(a,b) {
  const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=c.height=64; x.fillStyle=a; x.fillRect(0,0,64,64); x.fillStyle=b; for (const d of [-64,0,64]) { x.beginPath(); x.moveTo(0,d+32); x.lineTo(64,d-32); x.lineTo(64,d); x.lineTo(0,d+64); x.fill(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t;
}
// Elke paal: [x, z, hoogte, soort]. Soort 0 is blauw-wit, 1 is rood-wit.
export function poles(parent,list) {
  stripes??=[barber('#f6eddc','#1f5f9e'),barber('#f6eddc','#b8303a')];
  for (const kind of [0,1]) {
    const own=list.filter(p=>p[3]===kind); if (!own.length) continue; const pos=[], nor=[], uv=[], col=[], idx=[], S=16;
    for (const [x,z,h] of own) { const at=pos.length/3, tip=[.03*(rnd(x*9)-.5)*h,.03*(rnd(z*7)-.5)*h]; for (const [i,y] of [-.02,.10,.22,.34,h].entries()) for (let j=0; j<=S; j++) { const a=j/S*tau, r=.074-.012*y/h; pos.push(x+Math.sin(a)*r+tip[0]*y/h,y,z+Math.cos(a)*r+tip[1]*y/h); nor.push(Math.sin(a),0,Math.cos(a)); uv.push(j/S,y*1.35+x); const g=[.20,.26,.55,1,1][i]; col.push(g,Math.min(1,g*1.08),g*.94); if (i<4&&j<S) { const p=at+i*(S+1)+j, q=p+S+1; idx.push(p,p+1,q,q,p+1,q+1); } } }
    const g=new THREE.BufferGeometry(); for (const [k,l,n] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]]) g.setAttribute(k,new THREE.Float32BufferAttribute(l,n)); g.setIndex(idx); const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({ map:stripes[kind],vertexColors:true,roughness:.42 })); m.castShadow=m.receiveShadow=true; parent.add(m);
  }
  const tops=bake((g,{ disc,ball })=>{ for (const [x,z,h] of list) { const a=x+.03*(rnd(x*9)-.5)*h, b=z+.03*(rnd(z*7)-.5)*h; shine(disc(g,GOLD,a,h+.012,b,.080,.045,.080,16),1); shine(disc(g,GOLD,a,h+.075,b,.040,.09,.066,16),1); shine(ball(g,GOLD,a,h+.150,b,.052),1); } }), m=new THREE.Mesh(tops,matte({ roughness:.5 })); m.castShadow=true; parent.add(m);
}
// Drie zware palen tegen elkaar, met een ijzeren band en een meeuw.
export function bricola() {
  return bake((g,{ rod,ball,curve,group,ring })=>{
    const W=['#7a5a40','#8b694a','#694c36']; for (let i=0; i<3; i++) { const a=i/3*tau+.4, x=Math.sin(a), z=Math.cos(a), h=[1.62,1.38,1.46][i]; rod(g,'#33402f',[x*.27,-.02,z*.27],[x*.235,.24,z*.235],.082); rod(g,W[i],[x*.235,.24,z*.235],[x*.09,h,z*.09],.080); ball(g,'#a5835f',x*.09,h,z*.09,.080,.02,.080); }
    for (const y of [1.02,1.12]) { const b=ring(g,'#3b3f45',0,y,0,.205,.016); b.rotation.x=Math.PI/2; shine(b,.5); }
    // De meeuw kijkt uit over het water.
    const [x,z]=[Math.sin(.4)*.09,Math.cos(.4)*.09], m=group(g,x,1.64,z); m.rotation.y=.35; for (const s of [-1,1]) rod(m,'#e9a23a',[0,0,s*.025],[-.005,.075,s*.025],.007);
    const body=ball(m,'#fbf6ec',0,.135,0,.150,.072,.070); body.rotation.z=.16; for (const s of [-1,1]) { const w=ball(m,'#9fb0bd',-.045,.150,s*.052,.150,.046,.022); w.rotation.set(0,s*.10,.10); ball(m,'#2a2f38',-.175,.140,s*.030,.055,.018,.014); } ball(m,'#fbf6ec',-.15,.118,0,.07,.022,.04);
    ball(m,'#fbf6ec',.105,.205,0,.060,.075,.050); ball(m,'#fbf6ec',.135,.262,0,.056,.050,.047); curve(m,'#f0a52e',[[.180,.260,0],[.225,.252,0],[.243,.236,0]],.012); for (const s of [-1,1]) shine(ball(m,'#14151a',.158,.275,s*.038,.010),1);
  });
}
