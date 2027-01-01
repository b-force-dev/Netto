/* Een huiskamer in de jaren tachtig, laat op de avond: behang met ronde vormen, een teakhouten dressoir, een lavalamp en een raam op de nacht.
   Eén eenheid is een decimeter; het dressoir staat op TOP, de vloer ligt op FLOOR. Daarna de straat buiten, in meters. */
import * as THREE from 'three';
import { join, orb, wire } from '../clay.js';
import { bake, baking, shine } from '../craft.js';
import { matte } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { HEX, grit, shadows } from './optics.js';

export const TOP=-2.9, FLOOR=-9.4, WALL=-5.4;
const own=(colour,o={},key='')=>{ const m=new THREE.MeshStandardMaterial({ roughness:.9,...o }); m.onBeforeCompile=sh=>{ sh.uniforms.uGrit={ value:grit() }; sh.vertexShader='varying vec3 vP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;'); sh.fragmentShader=`uniform sampler2D uGrit; varying vec3 vP; ${HEX}\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${colour} }`); }; m.customProgramCacheKey=()=>'den'+key; shadows(m); return m; };
// Behang: rijen van ronde vlakken in elkaar, om en om verschoven.
const paper=()=>own(`vec2 q=vP.xy/2.5; q.x+=.5*mod(floor(q.y),2.); vec2 c=fract(q)-.5; float e=fwidth(q.x)*1.2, r=pow(pow(abs(c.x)*2.,3.)+pow(abs(c.y)*2.,3.),1./3.); vec3 a=hex(98.,70.,112.), b=hex(138.,88.,98.), d=hex(170.,122.,100.), k=hex(74.,58.,98.); vec3 w=mix(k,a,smoothstep(.96+e,.96-e,r)); w=mix(w,b,smoothstep(.70+e,.70-e,r)); w=mix(w,d,smoothstep(.44+e,.44-e,r)); w=mix(w,a,smoothstep(.22+e,.22-e,r)); diffuseColor.rgb=w*(.82+.26*texture2D(uGrit,vP.xy*.05).r)*mix(.42,1.,exp(-dot(vP.xy-vec2(1.,2.),vP.xy-vec2(1.,2.))/110.));`,{},'behang');
const teak=(dark='')=>own(`vec2 q=abs(vP.z-4.3)<.35?vP.xy:vP.xz; float a=texture2D(uGrit,vec2(q.x*.022,q.y*.19)).r, b=texture2D(uGrit,vec2(q.x*.09,q.y*1.1)).a, r=.5+.5*sin((a*8.+q.y*.5)*6.); diffuseColor.rgb=mix(hex(92.,56.,40.),hex(168.,108.,70.),a*.75+.25*r)*(.80+.34*b)${dark};`,{ roughness:.46 },'teak'+dark);
// Hoogpolig kleed: korte lussen in het licht van het scherm.
const shag=()=>own(`float a=texture2D(uGrit,vP.xz*.30).r, b=texture2D(uGrit,vP.xz*.85).g, d=length(vP.xz-vec2(0.,8.)); vec3 c=mix(hex(118.,48.,72.),hex(226.,124.,86.),smoothstep(.25,.75,a*.55+b*.45)); vec3 floorc=mix(hex(70.,38.,34.),hex(104.,58.,44.),texture2D(uGrit,vec2(vP.x*.02,vP.z*.16)).r)*(1.-.5*smoothstep(.04,.01,abs(fract(vP.z/2.2)-.5))); diffuseColor.rgb=mix(c*(.55+.9*b),floorc,smoothstep(12.,12.15,d+.35*a));`,{ roughness:1 },'kleed');

function night() { // wat je door het raam ziet
  const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=320; c.height=384; const g=x.createLinearGradient(0,0,0,384); g.addColorStop(0,'#141a4e'); g.addColorStop(.62,'#4a3a92'); g.addColorStop(1,'#b0649e'); x.fillStyle=g; x.fillRect(0,0,320,384);
  for (let i=0; i<70; i++) { x.globalAlpha=.35+.6*rnd(i+3); x.fillStyle='#fff6e0'; x.beginPath(); x.arc(320*rnd(i),260*rnd(i+50),.7+1.1*rnd(i+9),0,tau); x.fill(); } x.globalAlpha=1; const h=x.createRadialGradient(190,92,10,190,92,95); h.addColorStop(0,'rgba(255,240,210,.55)'); h.addColorStop(1,'rgba(255,240,210,0)'); x.fillStyle=h; x.fillRect(0,0,320,384); x.fillStyle='#fff3d2'; x.beginPath(); x.arc(190,92,27,0,tau); x.fill();
  const roof=(a,w,y,t)=>{ x.fillStyle=t; x.beginPath(); x.moveTo(a-w,384); x.lineTo(a-w,y+w*.5); x.lineTo(a,y); x.lineTo(a+w,y+w*.5); x.lineTo(a+w,384); x.fill(); }; roof(70,64,284,'#2b2358'); roof(228,80,296,'#231c4c'); x.fillStyle='#ffc46a'; for (const [a,b] of [[48,338],[82,338],[206,352],[250,352]]) { x.fillRect(a-8,b,16,20); }
  x.strokeStyle='#1a1540'; x.lineCap='round'; for (let i=0; i<9; i++) { x.lineWidth=7-i*.6; x.beginPath(); x.moveTo(320,250+i*8); x.quadraticCurveTo(280,210-i*8,232+rnd(i)*50,170+i*16); x.stroke(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}
// Kast, plant, lavalamp en alles wat op het dressoir staat.
export const furniture=()=>baking((g,{ box,disc,ball,rod,lathe,curve,ring })=>{ const S=shine, B='#d9a95a';
  for (const x of [-7.6,-2.6,2.6,7.6]) for (const z of [-3.4,3.2]) S(rod(g,'#5a2f1a',[x,TOP-5.2,z],[x*1.02,FLOOR,z*1.05],.17),.4);
  for (const s of [-1,1]) for (const [x,w] of [[2.35,.12],[6.9,.12]]) S(box(g,B,s*x,TOP-2.7,4.08,w,1.5,.16,.05),.9);
  // Raam: kozijn, vensterbank en gordijnen.
  for (const [x,y,w,h] of [[8.2,8.05,7.2,.4],[8.2,-.75,7.4,.5],[4.8,3.6,.4,9],[11.6,3.6,.4,9],[8.2,3.6,.22,8.6],[8.2,4.6,6.6,.2]]) box(g,'#e8d8c6',x,y,WALL+.25,w,h,.5,.06);
  S(rod(g,B,[3.4,8.9,WALL+.75],[13,8.9,WALL+.75],.11),.8); for (const s of [0,1]) for (let i=0; i<9; i++) { const x=s?13.2-i*.27:3.5+i*.27, z=WALL+.72+.17*Math.cos(i*2.6); curve(g,i%2?'#7c3a78':'#8f4686',[[x,8.9,z],[x+(s?.16:-.16)*(i/9),4,z+.05],[x+(s?.05:-.05),-6.6,z]],.21); }
  // Vrouwentongen in een oranje pot, links op de vloer.
  lathe(g,'#c9602e',[[0,FLOOR],[1.1,FLOOR],[1.55,FLOOR+2.4],[1.6,FLOOR+2.7],[1.4,FLOOR+2.7],[1.3,FLOOR+2.3],[0,FLOOR+2.3]],28).position.set(-10.4,0,-1.8);
  // Stapel videobanden rechts, een doos met een halve reep links.
  for (const [i,c] of ['#2a2633','#e07a3c','#2d6d7c','#2a2633'].entries()) { const b=box(g,'#1d1a24',5.4+.10*(rnd(i)-.5),TOP+.17+i*.335,.6,2.0,.32,1.15,.04); b.rotation.y=.18*(rnd(i+3)-.5)-.12; const l=box(g,c==='#2a2633'?'#f1e4cc':c,5.4+.10*(rnd(i)-.5),TOP+.17+i*.335,.63,1.7,.24,1.13,.02); l.rotation.y=b.rotation.y; }
  // Spelcomputer met een cassette erin, en de draad naar de joystick.
  const cx=-1.7, cz=2.7; S(box(g,'#d8cfc0',cx,TOP+.22,cz,2.7,.42,1.6,.10),.35); S(box(g,'#6f6678',cx,TOP+.46,cz-.18,2.3,.14,.95,.05),.3); box(g,'#2a2532',cx,TOP+.56,cz-.35,1.25,.08,.40,.02); S(box(g,'#3a3344',cx,TOP+.92,cz-.35,1.12,.8,.26,.05),.3); box(g,'#ff9b52',cx,TOP+1.0,cz-.215,.9,.46,.02,.01); S(ball(g,'#ff4a3a',cx+1.05,TOP+.36,cz+.80,.05,.05,.03),1); for (const s of [-1,0]) S(disc(g,'#e2542f',cx+.55+s*.36,TOP+.54,cz+.42,.12,.08),.6);
  curve(g,'#17141c',[[cx+1.3,TOP+.10,cz-.3],[cx+1.9,TOP+.05,cz-.8],[cx+2.7,TOP+.05,cz-1.1],[cx+3.3,TOP+.08,cz-.9]],.045);
  // Lavalamp: messing voet en kap; het glas komt apart.
  S(lathe(g,B,[[0,TOP],[.72,TOP],[.70,TOP+.10],[.40,TOP+.75],[.52,TOP+1.25],[.50,TOP+1.3],[0,TOP+1.3]],28),.9).position.set(-5.3,0,.2); S(lathe(g,B,[[.33,TOP+4.0],[.35,TOP+4.05],[.22,TOP+4.6],[0,TOP+4.65]],24),.9).position.set(-5.3,0,.2);
},[...Array.from({ length:15 },(_,i)=>{ const a=i*2.4, r=.25+.75*rnd(i), h=5+4.4*rnd(i*3+1), b=new THREE.PlaneGeometry(1,1,2,14), p=b.attributes.position, c=[], d=new THREE.Color(); for (let k=0; k<p.count; k++) { const u=p.getX(k)*2, v=p.getY(k)+.5, w=.36*Math.sin(Math.PI*Math.min(1,.18+v*.82))**.7*(v>.98?.05:1); p.setXYZ(k,u*w,v*h,.10*Math.abs(u)+.25*Math.sin(v*2+i)*v); d.set(Math.abs(u)>.6?'#c9c66a':'#3f7a52').multiplyScalar((.35+.65*v)*(.8+.3*Math.sin(v*26+i))); c.push(d.r,d.g,d.b); } b.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); b.rotateY(a+rnd(i+7)).rotateX(.12*Math.cos(a)).rotateZ(-.12*Math.sin(a)).translate(-10.4+Math.sin(a)*r,FLOOR+2.2,-1.8+Math.cos(a)*r); b.computeVertexNormals(); return [b]; })]);

export function den(parent,geo,u) {
  const g=new THREE.Group(), add=(geo,m,cast=false,rec=true)=>{ const o=new THREE.Mesh(geo,m); o.castShadow=cast; o.receiveShadow=rec; g.add(o); return o; }; parent.add(g);
  add(new THREE.PlaneGeometry(120,60).translate(0,FLOOR+30,WALL),paper()); add(new THREE.PlaneGeometry(120,80).rotateX(-Math.PI/2).translate(0,FLOOR,WALL+40),shag()); add(new THREE.BoxGeometry(120,1.1,.35).translate(0,FLOOR+.55,WALL+.15),teak('*.6'));
  add(new THREE.BoxGeometry(17,.45,8.9).translate(0,TOP-.225,-.15),teak(),true); add(new THREE.BoxGeometry(16.6,4.8,8.3).translate(0,TOP-2.85,-.15),teak('*(1.-.55*step(4.2,vP.z)*(1.-smoothstep(.03,.09,min(abs(abs(vP.x)-4.62),abs(vP.x)))))'),true);
  add(geo,matte({ roughness:.62,side:THREE.DoubleSide }),true); const pane=add(new THREE.PlaneGeometry(6.8,8.6).translate(8.2,3.6,WALL+.06),new THREE.MeshBasicMaterial({ map:night() }),false,false);
  // Glas van de lavalamp: trage bellen die opstijgen, samenvloeien en zakken.
  const lava=add(new THREE.LatheGeometry([[.52,0],[.53,.3],[.40,1.6],[.33,2.72]].map(([x,y])=>new THREE.Vector2(x,y)),32).translate(-5.3,TOP+1.28,.2),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 vP, vN; void main(){ vP=position-vec3(-5.3,-1.62,.2); vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform float uTime; varying vec3 vP, vN; ${HEX} void main(){ float s=0.; vec2 p=vP.xy; for (int i=0; i<6; i++) { float n=float(i), h=1.36+1.25*sin(uTime*(.13+.025*n)+n*2.1), r=.17+.05*sin(n*5.); vec2 d=p-vec2(.15*sin(n*3.+uTime*.11),h); s+=r*r/dot(d,d); } s+=.05/max(.02,p.y+.05)*1.2; float k=smoothstep(.92,1.15,s), f=max(0.,vN.z); vec3 c=mix(mix(hex(108.,30.,128.),hex(255.,84.,130.),smoothstep(2.7,0.,p.y)*.8),mix(hex(255.,120.,60.),hex(255.,214.,120.),smoothstep(1.1,2.6,s)),k); c*=.55+.6*f; c+=vec3(.9,.7,.8)*smoothstep(.93,.99,dot(normalize(vN),normalize(vec3(-.55,.2,.8))))*.6; gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` }),false,false);
  return { group:g };
}

/* ---------- de straat ----------
   Meters, de grond op nul. Het huis van de speler mist zijn dak: dat draagt de kat nu als hoed. */
const WALLS=['#c9b8d8','#b98fa8','#9aa6cf','#d8bfae','#a98cb8'];
const gable=(g,plate,box,x,z,w,d,h,rise,wall,roof)=>{ box(g,wall,x,h/2,z,w,h,d,.05); if (!roof) return; for (const s of [-1,1]) plate(g,wall,[[-w/2,0],[w/2,0],[0,rise]],.12,0).position.set(x,h,z+s*(d/2-.08)); const L=Math.hypot(w/2,rise)+.6, a=Math.atan2(rise,w/2); for (const s of [-1,1]) { const r=box(g,roof,x+s*(w/4+.12),h+rise/2-.02,z,L,.22,d+1); r.rotation.z=-s*a; } box(g,'#8a5a58',x+w*.22,h+rise*.95,z-d*.2,.8,1.6,.8); };
export const street=function*(){ const panes=[], pane=(x,y,z,w,h)=>panes.push([new THREE.PlaneGeometry(w,h).translate(x,y,z),'#ffffff']);
  const solid=yield* baking((g,{ box,plate,rod,ball,disc })=>{
    const plot=(x,z,i,home)=>{ const w=9+1.6*rnd(i), h=5.4+(i%3?0:.8), d=8; gable(g,plate,box,x,z,w,d,h,3.4,WALLS[i%5],home?null:['#5a3560','#46366e','#6b3a55'][i%3]); const f=z+d/2; for (const [a,b] of [[-2.8,4],[0,4.1],[2.8,4],[2.6,1.55]]) { box(g,'#f0e2d2',x+a,b,f+.02,1.7,1.6,.16,.02); if (home||rnd(i*7+a*3+b)>.35) pane(x+a,b,f+.12,1.35,1.25); else box(g,'#2a2752',x+a,b,f+.08,1.35,1.25,.1); } box(g,'#7a3550',x-1.2,1.15,f+.05,1.2,2.3,.14,.03); box(g,'#a08bb0',x-1.2,.12,f+.7,2,.24,1.4,.03); };
    plot(0,0,2,true); for (const [i,x] of [-26,-13,13,26,39,-39,52,-52].entries()) plot(x,(rnd(i)-.5)*1.5,i+3); for (let i=0; i<9; i++) plot(-54+i*13.5,-34,i+20);
    box(g,'#3a3460',0,.02,14,220,.06,7); box(g,'#8a80a8',0,.09,9.9,220,.18,1.6); for (let i=-14; i<15; i++) box(g,'#d8cbe0',i*6,.07,14,2.4,.03,.2);
    for (const [i,x] of [-19.5,-6.6,19.5,33,-33,46].entries()) { rod(g,'#4a3550',[x,0,6],[x,3,6],.22); for (let k=0; k<5; k++) ball(g,k%2?'#3f5a78':'#355070',x+1.5*(rnd(i*5+k)-.5),3.6+1.7*rnd(i*7+k),6+1.5*(rnd(i*9+k)-.5),1.35+.4*rnd(k),1.3,1.3); }
    for (const x of [-24,24,-48,48]) { panes.push([orb(x+5,6.1,11.5,.42,.22,.42,[0,0,0],8),'#ffffff']); rod(g,'#2c2748',[x+5,0,10.2],[x+5,6,10.2],.09); rod(g,'#2c2748',[x+5,6,10.2],[x+5,6.2,11.4],.07); }
    // Brokken muur en dakpannen in de voortuin.
    for (let i=0; i<26; i++) { const b=box(g,i%3?'#5a3560':'#c9b8d8',-8+16*rnd(i),.18,5.4+3.4*rnd(i+5),.5+.4*rnd(i+2),.2+.2*rnd(i),.5); b.rotation.set(rnd(i)*.8,i,rnd(i+4)*.6); }
  });
  const hat=bake((g,{ box,plate })=>{ gable(g,plate,box,0,0,9.8,8,.2,3.4,'#d8bfae','#5a3560'); }); return { solid,hat,panes:join(panes) }; };
