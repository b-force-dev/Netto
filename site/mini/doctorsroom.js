/* De spreekkamer van een ouderwetse dokter op een winteravond: donkergroene muur, een lichtbak met een foto van ribben, een letterkaart,
   een kast vol flesjes en een raam waarachter het sneeuwt. De kamer ligt uit de scherpte. Ervoor een schrijftafel onder een groene lamp.
   Het blad ligt op y = 0; één eenheid is ruim vier centimeter. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { HEX, grit, shadows } from './optics.js';

const LEG=17, FAR=-26, WIDE=150, TALL=62, PANE={ x:9,y:19,w:17,h:26 };
function backWall() {
  const c=document.createElement('canvas'), x=c.getContext('2d'), k=2048/WIDE; c.width=2048; c.height=Math.round(TALL*k); x.setTransform(k,0,0,-k,1024,c.height); const R=(col,a,b,w,h)=>{ x.fillStyle=col; x.fillRect(a,b,w,h); };
  const glow=(a,b,r,col,s)=>{ const g=x.createRadialGradient(a,b,0,a,b,r); for (let i=0; i<=8; i++) g.addColorStop(i/8,`rgba(${col},${s*(1-i/8)**2})`); x.fillStyle=g; x.fillRect(a-r,b-r,2*r,2*r); };
  R('#1f4a44',-75,0,WIDE,TALL); for (let i=-38; i<38; i++) R(i%2?'#214d47':'#1c4540',i*2,15,1,42); R('#3a2119',-75,0,WIDE,15); for (let i=-13; i<13; i++) { R('#4a2b1f',i*6+.6,2.6,4.8,10.6); R('#331c15',i*6+1.1,3.1,3.8,9.6); } R('#6a4230',-75,14.6,WIDE,.9); R('#7c9a8c',-75,57,WIDE,5);
  // Lichtbak met een röntgenfoto van een ribbenkast.
  x.globalCompositeOperation='lighter'; glow(-15,29.5,24,'120,190,200',.50); glow(-13,20,22,'255,170,90',.32); x.globalCompositeOperation='source-over'; R('#c9c4b4',-22.4,22.4,14.8,14.4); R('#e4f6f4',-21.6,23.2,13.2,12.8);
  for (const a of [-21.0,-14.7]) { R('#1b3a4c',a,24,6,11.2); x.save(); x.translate(a+3,29.8); x.strokeStyle='#a9d4dc'; x.lineWidth=.42; for (let i=0; i<7; i++) for (const s of [-1,1]) { x.beginPath(); x.moveTo(0,3.8-i*1.05); x.bezierCurveTo(s*1.4,4.7-i*1.05,s*2.5,3.6-i*1.05,s*(1.5+.12*i),2.4-i*1.05); x.stroke(); } x.lineWidth=.62; x.setLineDash([.62,.2]); x.beginPath(); x.moveTo(0,4.8); x.lineTo(0,-5); x.stroke(); x.restore(); }
  // Letterkaart.
  R('rgba(8,20,18,.4)',-4.1,24.2,7.4,12.4); R('#efe9d8',-4.4,24.7,7.4,12.4); x.save(); x.scale(1,-1); x.fillStyle='#23292b'; x.textAlign='center'; [['E',3.4],['F P',2.3],['T O Z',1.6],['L P E D',1.1],['P E C F D',.8]].reduce((y,[t,s])=>{ x.font=`bold ${s}px Georgia`; x.fillText(t,-.7,-(y-s*.8)); return y-s*1.16; },36.4); x.restore();
  // Kast met flesjes en boeken.
  R('#2a1812',-48,2,21,44); R('#50301f',-47,3,19,42); for (let j=0; j<4; j++) { const y=14+j*7.6; R('#1d1310',-46.4,y,17.8,6.8); for (let i=0; i<13; i++) { const q=rnd(i*7+j*31), h=3+2.4*rnd(i*3+j*5); R(j%2?['#a5493a','#c8a65a','#41688a','#7a8f5a','#d8cbb0'][Math.floor(q*5)]:['#8fc4b4','#c98a3a','#6a9ab8','#d9e4de'][Math.floor(q*4)],-46+i*1.36,y,1.05,h); if (!(j%2)) R('#e8dcc0',-45.8+i*1.36,y+h,.6,.7); } }
  // Raam: blauwe avond, besneeuwde daken en een laag sneeuw op de roeden.
  const { x:a,y:b,w,h }=PANE, dusk=x.createLinearGradient(0,b,0,b+h); dusk.addColorStop(0,'#8fa9d8'); dusk.addColorStop(.4,'#4f6fb0'); dusk.addColorStop(1,'#1d2f66'); R('#d8d2c0',a-1.4,b-1.4,w+2.8,h+2.8); R('#e8e2d0',a-2.2,b-2.2,w+4.4,1.2); x.fillStyle=dusk; x.fillRect(a,b,w,h); x.save(); x.beginPath(); x.rect(a,b,w,h); x.clip();
  for (const [u,v,s] of [[2,6,5],[9,8,6],[15,5.4,5]]) { R('#26315a',a+u-s*.5,b,s,v); x.fillStyle='#dfe8f8'; x.beginPath(); x.moveTo(a+u-s*.62,b+v); x.lineTo(a+u,b+v+s*.55); x.lineTo(a+u+s*.62,b+v); x.fill(); R('#ffcf7a',a+u-.9,b+v-2.4,.9,1.2); R('#ffcf7a',a+u+.5,b+v-4,.9,1.2); } x.fillStyle='#c9d8f0'; x.beginPath(); x.ellipse(a+w/2,b,w*.8,2.6,0,0,tau); x.fill(); x.restore();
  R('#d8d2c0',a+w/2-.4,b,.8,h); for (const v of [.34,.67]) { R('#d8d2c0',a,b+h*v,w,.7); R('#f3f8ff',a,b+h*v+.7,w,.45); } R('#f3f8ff',a,b,w,.8);
  const out=document.createElement('canvas'), y=out.getContext('2d'); out.width=c.width; out.height=c.height; y.filter='blur(4px)'; y.drawImage(c,0,0); const t=new THREE.CanvasTexture(out); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=THREE.MirroredRepeatWrapping; t.repeat.x=2; t.offset.x=-.5; t.anisotropy=4; return t;
}
// Gelakt notenhout met een lange nerf, en een groen leren inlegvel met een gouden bies.
function desk() {
  const m=new THREE.MeshStandardMaterial({ roughness:.42 }); m.onBeforeCompile=s=>{ s.uniforms.uGrit={ value:grit() }; s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    s.fragmentShader='varying vec3 vP; uniform sampler2D uGrit; float hide=0.;\n'+HEX+s.fragmentShader.replace('#include <color_fragment>',`vec2 p=vP.xz; float a=texture2D(uGrit,p*vec2(.010,.16)).r, b=texture2D(uGrit,p*vec2(.035,.62)+.3).g, c=texture2D(uGrit,p*vec2(.12,2.4)).a, line=.5+.5*sin((a*9.+p.y*.55)*6.); vec3 wood=mix(hex(70.,34.,22.),hex(150.,84.,48.),clamp(a*.5+b*.35+line*.25,0.,1.))*(.80+.35*c);
      vec2 e=vec2(8.2,5.4)-abs(p-vec2(0.,1.2)); float d=min(e.x,e.y), aa=fwidth(d)+.01; hide=smoothstep(-aa,aa,d); vec3 green=hex(38.,82.,66.)*(.75+.5*texture2D(uGrit,p*.9).a); float gold=smoothstep(.07+aa,.07,abs(d-.42))+.6*smoothstep(.03+aa,.03,abs(d-.62)); wood*=1.-.5*smoothstep(.12,.0,abs(d)); diffuseColor.rgb=mix(wood,mix(green,hex(222.,178.,92.),clamp(gold,0.,1.)),hide);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.34+.2*texture2D(uGrit,vP.xz*.3).r,.62,hide);'); }; m.customProgramCacheKey=()=>'schrijftafel'; shadows(m); return m;
}
const things=()=>bake((q,{ lathe,rod,curve,ball,group,box,ring })=>{
  // Stethoscoop die losjes op het blad ligt, een inktpot met pen, een stapel boeken en een potje watten.
  const g=group(q,-4.7,0,3.1); curve(g,'#23262c',[[-1.6,.13,-2.2],[-1.9,.13,-.6],[-.6,.13,.7],[.9,.13,.1],[1.2,.13,-1.1],[.1,.13,-1.5],[-.5,.13,-.7]],.11); shine(lathe(group(g,-.5,0,-.6),'#d8dce0',[[0,.05],[.42,.05],[.46,.12],[.44,.22],[.2,.30],[.16,.42],[0,.43]],36),.95); for (const s of [-1,1]) { shine(curve(g,'#d8dce0',[[-1.6,.13,-2.2],[-1.6+s*.35,.14,-2.9],[-1.6+s*.75,.16,-3.7],[-1.6+s*.45,.2,-4.3]],.055),.95); ball(g,'#23262c',-1.6+s*.42,.21,-4.36,.13,.11,.13); }
  const p=group(q,5.6,0,-2.7); [['#7c2f2b',3.8,.55,2.9,.12],['#2f4f73',3.5,.62,2.7,-.10],['#8a6a34',3.2,.45,2.5,.22]].reduce((y,[c,w,h,d,a])=>{ const b=group(p,0,y,0); b.rotation.y=a; box(b,c,0,h/2,0,w,h,d,.05); box(b,'#efe4c8',.05,h/2,.04,w-.05,h*.74,d,.02); box(b,c,-w/2+.03,h/2,0,.1,h,d+.02,.04); return y+h; },0);
  const j=group(p,.2,1.62,.1); shine(lathe(j,'#bcd9d6',[[0,.02],[.62,.02],[.68,.1],[.68,1.0],[.6,1.12],[.6,1.2],[0,1.2]],36),.95); for (let i=0; i<9; i++) ball(j,'#ffffff',(rnd(i)-.5)*.6,1.16+.12*rnd(i+4),(rnd(i+8)-.5)*.6,.2); shine(ring(j,'#d9a441',0,1.18,0,.61,.03),.9).rotation.x=Math.PI/2;
});
const lampBody=()=>bake((g,{ lathe,rod,ball })=>{ const B='#d9a441'; shine(lathe(g,B,[[0,0],[1.35,0],[1.4,.12],[1.2,.24],[.5,.42],[.2,.7],[.13,1.1],[.13,6.6],[0,6.6]],48),.9); shine(ball(g,B,0,3.4,0,.24,.3,.24),.9); shine(ball(g,B,0,6.75,0,.22),.9); shine(rod(g,B,[-1.1,6.2,0],[1.1,6.2,0],.07),.9); shine(rod(g,'#e9d7a0',[.7,6.1,.1],[.7,4.5,.1],.018),.9); ball(g,B,.7,4.42,.1,.08); });

let made; const part=(k,f)=>()=>{ made??={}; return made[k]??=f(); };
export const DOCTOR_PARTS=[part('wall',backWall),part('things',things),part('lamp',lampBody),part('grit',grit)];
export function doctorsRoom(parent,kit,uT,metal) {
  DOCTOR_PARTS.forEach(f=>f()); const { group,mesh }=kit, all=group(parent);
  mesh(all,new THREE.PlaneGeometry(WIDE*2,TALL).translate(0,TALL/2-LEG,FAR),new THREE.MeshBasicMaterial({ map:made.wall })); mesh(all,new THREE.PlaneGeometry(300,120).rotateX(Math.PI/2).translate(0,TALL-LEG,FAR+60),new THREE.MeshBasicMaterial({ color:'#4d6a60' })); mesh(all,new THREE.PlaneGeometry(300,120).rotateX(-Math.PI/2).translate(0,-LEG,FAR+60),new THREE.MeshBasicMaterial({ color:'#1d120e' }));
  // Vallende sneeuw achter het raam, in zachte vlokken.
  const { x,y,w,h }=PANE, snow=mesh(all,new THREE.PlaneGeometry(w,h).translate(x+w/2,y+h/2-LEG,FAR+.1),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ uT },vertexShader:'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec2 v; uniform float uT; float r(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
    void main(){ float s=0.; for (int i=0;i<3;i++) { float k=float(i), z=5.+k*3.; vec2 p=v*vec2(${(w/h).toFixed(3)},1.)*z+vec2(k*.37,uT*(.5+.12*k)); vec2 c=floor(p), f=fract(p)-.5; f-=(vec2(r(c),r(c+7.))-.5)*.6; f.x+=.1*sin(uT*.8+r(c)*6.); s+=smoothstep(.17,.03,length(f))*(.85-.2*k)*step(.25,r(c+3.)); } float bar=step(.025,abs(v.x-.5))*step(.024,abs(v.y-.36))*step(.024,abs(v.y-.69)); gl_FragColor=vec4(vec3(.90,.95,1.),s*bar*.8); }` })); snow.renderOrder=1;
  const top=mesh(all,new THREE.BoxGeometry(44,1,24).translate(0,-.5,-1),desk()); top.receiveShadow=true; mesh(all,new THREE.BoxGeometry(42,16,22).translate(0,-9,-1.4),new THREE.MeshStandardMaterial({ color:'#3a2018',roughness:.6 }));
  const put=(g,...at)=>{ const m=mesh(all,g,metal,...at); m.castShadow=m.receiveShadow=true; return m; }; put(made.things); const lamp=group(all,-6.7,0,-2.4); lamp.rotation.y=.25; const body=mesh(lamp,made.lamp,metal); body.castShadow=true;
  // Kap van groen glas: van binnen wit en fel, van buiten gloeiend groen.
  const shade=r=>new THREE.CylinderGeometry(r,r,4.4,40,1,true,-Math.PI/2,Math.PI).rotateZ(Math.PI/2), glass=new THREE.MeshStandardMaterial({ color:'#0f6b48',emissive:'#1c8a52',emissiveIntensity:.42,roughness:.12,side:THREE.FrontSide }), inner=new THREE.MeshBasicMaterial({ color:'#fff0c8',side:THREE.BackSide });
  const cap=group(lamp,0,5.75,0); const g=shade(1.35).rotateX(-Math.PI/2); mesh(cap,g,glass); mesh(cap,g.clone().scale(1,.97,.97),inner); for (const s of [-1,1]) { const e=new THREE.CircleGeometry(1.35,32,0,Math.PI).rotateY(s*Math.PI/2).translate(s*2.2,0,0); mesh(cap,e,glass); } return { all };
}
