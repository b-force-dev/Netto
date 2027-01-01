// De ballon van 1783: blauw en goud, met een open gaanderij en een vuur eronder. Hij drijft over het oude Parijs, dat op een grote trommel onder hem doordraait.
import * as THREE from 'three';
import { bake } from '../craft.js';
import { noise, orb, join } from '../clay.js';
import { glowTexture } from '../models.js';
import { matte } from '../studio.js';
import { rnd, V } from '../worlds.js';
import { figure } from './people.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { tau } from './kit.js';

const BLUE='#1f58b4', DEEP='#153f8c', GOLD='#f6c64f', DARK='#b9791f', RED='#b8303f', CREAM='#fff0cd';
const PROFILE=[[.74,0],[.84,.22],[1.05,.6],[1.34,1.12],[1.6,1.75],[1.76,2.4],[1.81,3.02],[1.74,3.68],[1.52,4.32],[1.14,4.86],[.62,5.23],[.2,5.35],[0,5.36]];

/* ---------- beschildering ---------- */
function lily(x,s) { // Franse lelie
  x.beginPath();
  x.moveTo(0,-s); x.bezierCurveTo(s*.34,-s*.5,s*.26,-s*.1,s*.1,s*.18); x.lineTo(-s*.1,s*.18); x.bezierCurveTo(-s*.26,-s*.1,-s*.34,-s*.5,0,-s);
  for (const q of [-1,1]) { x.moveTo(q*s*.12,s*.18); x.bezierCurveTo(q*s*.3,-s*.62,q*s*.95,-s*.5,q*s*.72,s*.02); x.bezierCurveTo(q*s*.66,-s*.3,q*s*.4,-s*.2,q*s*.3,s*.18); }
  x.rect(-s*.42,s*.2,s*.84,s*.15);
  for (const q of [-1,0,1]) { x.moveTo(q*s*.08,s*.38); x.lineTo(q*s*.42,s*.84-(q?s*.16:0)); x.lineTo(q*s*.3-(q?0:s*.1),s*.38); x.lineTo(q*s*.3+(q?0:s*.1),s*.38); }
  x.fill();
}
function sun(x,r) { // stralende zon met een gezicht
  x.fillStyle=GOLD;
  for (let i=0;i<24;i++) {
    x.save(); x.rotate(i/24*tau); x.beginPath(); x.moveTo(-r*.13,-r*.56);
    if (i%2) { x.quadraticCurveTo(r*.14,-r*.74,0,-r*.98); x.quadraticCurveTo(r*.22,-r*.7,r*.13,-r*.56); } else { x.lineTo(0,-r*1.14); x.lineTo(r*.13,-r*.56); }
    x.fill(); x.restore();
  }
  x.beginPath(); x.arc(0,0,r*.6,0,tau); x.fillStyle=DARK; x.fill();
  x.beginPath(); x.arc(0,0,r*.55,0,tau); x.fillStyle='#ffdc7c'; x.fill();
  x.fillStyle='#f3a659'; for (const s of [-1,1]) { x.beginPath(); x.arc(s*r*.3,r*.13,r*.1,0,tau); x.fill(); }
  x.strokeStyle='#8f5514'; x.lineWidth=r*.035; x.lineCap='round';
  for (const s of [-1,1]) {
    x.beginPath(); x.ellipse(s*r*.21,-r*.08,r*.09,r*.052,0,0,tau); x.fillStyle='#fff6da'; x.fill(); x.stroke();
    x.beginPath(); x.arc(s*r*.21,-r*.075,r*.036,0,tau); x.fillStyle='#8f5514'; x.fill();
    x.beginPath(); x.arc(s*r*.21,-r*.1,r*.15,Math.PI*1.2,Math.PI*1.8); x.stroke();
  }
  x.beginPath(); x.moveTo(-r*.05,-r*.12); x.quadraticCurveTo(-r*.05,r*.08,-r*.09,r*.13); x.quadraticCurveTo(0,r*.19,r*.07,r*.13); x.stroke();
  x.beginPath(); x.arc(0,r*.15,r*.17,Math.PI*.2,Math.PI*.8); x.stroke();
}
function mark(x,s,sign) { // geschilderd rekenteken
  const bar=(dy,a)=>{ x.save(); x.rotate(a); x.fillRect(-s,dy-s*.2,s*2,s*.4); x.restore(); };
  if (sign==='×') { bar(0,Math.PI/4); bar(0,-Math.PI/4); }
  else { bar(0,0); if (sign==='+') bar(0,Math.PI/2); if (sign==='÷') for (const q of [-1,1]) { x.beginPath(); x.arc(0,q*s*.68,s*.24,0,tau); x.fill(); } }
}
function medal(x,r,sign) { // krans van laurier
  x.beginPath(); x.arc(0,0,r*.72,0,tau); x.fillStyle=DEEP; x.fill(); x.lineWidth=r*.07; x.strokeStyle=GOLD; x.stroke();
  for (const s of [-1,1]) for (let i=0;i<10;i++) {
    const a=Math.PI-s*(.2+i*.27);
    for (const q of [-1,1]) { x.save(); x.rotate(a); x.translate(0,-r*.86); x.rotate(s*(.42+q*.55)); x.translate(0,-r*.11); x.beginPath(); x.ellipse(0,0,r*.055,r*.15,0,0,tau); x.fillStyle=q>0?GOLD:'#e2a93a'; x.fill(); x.restore(); }
  }
  x.fillStyle=RED; for (const s of [-1,1]) { x.beginPath(); x.moveTo(0,r*.86); x.lineTo(s*r*.34,r*.7); x.lineTo(s*r*.3,r*1.05); x.fill(); }
  x.fillStyle=GOLD;
  if (sign) mark(x,r*.38,sign); else lily(x,r*.46);
}
// Alle maten in eenheden van de ballon: across en along rekenen om naar beeldpunten op die hoogte.
function painting(spline,signs) {
  const c=document.createElement('canvas'), W=c.width=2048, H=c.height=1200, x=c.getContext('2d'), long=spline.getLength();
  const at=v=>H*(1-v);
  // Wat over de naad valt, komt ook aan de andere kant.
  const put=(u,v,draw)=>{ const r=Math.max(.3,spline.getPointAt(v).x), q=((u%1)+1)%1; for (const w of q<.1?[q,q+1]:q>.9?[q,q-1]:[q]) { x.save(); x.translate(w*W,at(v)); x.scale(W/(tau*r)/100,H/long/100); draw(); x.restore(); } };
  const band=(a,b,color)=>{ x.fillStyle=color; x.fillRect(0,at(b),W,at(a)-at(b)+1); };
  band(0,1,BLUE);
  for (let i=0;i<16;i++) { x.fillStyle=i%2?'#1c50a6':'#2561c1'; x.fillRect(i/16*W,0,W/16+1,H); }
  // Onderaan: gordijn van rood met gouden franje.
  band(0,.035,GOLD); band(.035,.045,DARK); band(.045,.075,DEEP);
  for (let i=0;i<48;i++) put(i/48,.06,()=>{ x.fillStyle=GOLD; x.beginPath(); x.arc(0,0,4.4,0,tau); x.fill(); });
  band(.075,.086,GOLD);
  const swag=(v,count,w,deep,color)=>{
    for (let i=0;i<count;i++) put((i+.5)/count,v,()=>{
      for (const [d,k] of [[deep,GOLD],[deep*.8,color],[deep*.5,'#d1495225'],[deep*.36,'#e2656640']]) { x.beginPath(); x.moveTo(-w,0); x.quadraticCurveTo(0,d*2,w,0); x.closePath(); x.fillStyle=k; x.fill(); }
    });
    for (let i=0;i<count;i++) put(i/count,v,()=>{ x.fillStyle=color; x.beginPath(); x.moveTo(-10,0); x.lineTo(10,0); x.lineTo(6,deep*1.2); x.lineTo(-6,deep*1.2); x.fill(); x.fillStyle=GOLD; x.fillRect(-8,deep*1.15,16,7); x.beginPath(); x.arc(0,0,9,0,tau); x.fill(); });
  };
  swag(.255,8,49,34,RED); band(.25,.262,GOLD); band(.262,.267,DARK);
  for (let i=0;i<16;i++) put((i+.5)/16,.125,()=>{ x.fillStyle=GOLD; lily(x,11); });
  // De brede buik: zonnen en kransen om en om.
  for (let i=0;i<8;i++) put(i/8,.47,()=>{ if (i%2) sun(x,56); else medal(x,58,signs&&['+','×','−','÷'][i/2]); });
  for (let i=0;i<8;i++) for (const v of [.345,.6]) put((i+.5)/8,v,()=>{ x.fillStyle=GOLD; if (signs&&v>.5) mark(x,13,['×','÷','+','−'][i%4]); else lily(x,15); });
  band(.665,.677,GOLD); band(.677,.715,RED); band(.715,.727,GOLD);
  for (let i=0;i<32;i++) put(i/32,.696,()=>{ x.fillStyle=GOLD; x.rotate(Math.PI/4); x.fillRect(-5,-5,10,10); });
  swag(.727,0,0,0,RED);
  for (let i=0;i<16;i++) put((i+.5)/16,.79,()=>{ x.fillStyle=GOLD; lily(x,14); });
  band(.852,.86,GOLD); band(.86,1,DEEP);
  x.fillStyle=GOLD; for (let i=0;i<32;i++) { x.beginPath(); x.moveTo(i/32*W,at(.862)); x.lineTo((i+.5)/32*W,at(i%2?.93:.97)); x.lineTo((i+1)/32*W,at(.862)); x.fill(); }
  band(.975,1,GOLD);
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace; map.wrapS=THREE.RepeatWrapping; map.anisotropy=8;
  return map;
}
function envelope(signs) {
  const spline=new THREE.CatmullRomCurve3(PROFILE.map(([r,y])=>V(r,y,0)),false,'centripetal'), rows=64, cols=192;
  const pos=[], uv=[], idx=[];
  for (let i=0;i<=rows;i++) for (let j=0;j<=cols;j++) {
    const v=i/rows, p=spline.getPointAt(v), a=j/cols*tau, r=Math.max(0,p.x)*(1-.022*(1-Math.abs(Math.sin(a*12)))**2.4);
    pos.push(Math.sin(a)*r,p.y,Math.cos(a)*r); uv.push(j/cols,v);
    if (i<rows&&j<cols) { const q=i*(cols+1)+j; idx.push(q,q+1,q+cols+1,q+1,q+cols+2,q+cols+1); }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g,new THREE.MeshStandardMaterial({ map:painting(spline,signs),roughness:.62 }));
}

/* ---------- gaanderij ---------- */
const gallery=()=>bake((g,{ lathe,rod,ring,curve,ball,disc,box })=>{
  const wood='#8a5527', straw='#d79c4e';
  lathe(g,wood,[[.66,-.3],[1.06,-.3],[1.06,-.25],[.66,-.25],[.66,-.3]],64);
  lathe(g,'#2a63bf',[[1.06,-.31],[1.075,.02],[1.05,.02],[1.04,-.3]],64);
  for (const [y,r,t] of [[.03,1.065,.028],[-.31,1.07,.03]]) { const m=ring(g,GOLD,0,y,0,r,t); m.rotation.x=Math.PI/2; }
  for (let i=0;i<16;i++) {
    const a=i/16*tau, b=(i+1)/16*tau, m=(a+b)/2, at=(q,r,y)=>[Math.sin(q)*r,y,Math.cos(q)*r];
    curve(g,GOLD,[at(a,1.085,-.01),at((a+m)/2,1.1,-.12),at(m,1.105,-.165),at((b+m)/2,1.1,-.12),at(b,1.085,-.01)],.02);
    ball(g,RED,...at(a,1.085,-.03),.034); rod(g,RED,at(a,1.085,-.03),at(a,1.09,-.2),.02); ball(g,GOLD,...at(a,1.09,-.21),.026,.032,.026);
    if (i%2) rod(g,'#e8d3a2',at(a,1.05,.03),at(a,.9,.38),.009);
    curve(g,GOLD,[at(a,1.05,-.33),at(m,1.03,-.4),at(b,1.05,-.33)],.013);
  }
  // Vuurkorf in het midden, met stro ernaast.
  for (let i=0;i<8;i++) { const a=i/8*tau; rod(g,'#3a2a2c',[Math.sin(a)*.3,-.2,Math.cos(a)*.3],[Math.sin(a)*.17,-.52,Math.cos(a)*.17],.016); rod(g,'#3a2a2c',[Math.sin(a)*.3,-.2,Math.cos(a)*.3],[Math.sin(a)*.7,-.27,Math.cos(a)*.7],.011); }
  disc(g,'#3a2a2c',0,-.52,0,.17,.03);
  for (const [y,r] of [[-.2,.3],[-.36,.235]]) ring(g,'#3a2a2c',0,y,0,r,.016).rotation.x=Math.PI/2;
  for (let i=0;i<3;i++) { const a=1.2+i*.35; box(g,straw,Math.sin(a)*.86,-.17,Math.cos(a)*.86,.17,.13,.2,.03).rotation.y=a; }
});
const hat=(c,y,z)=>[[orb(0,y,z,.078,.04,.078,[0,0,0],16),c],...[0,1,2].map(i=>{ const a=Math.PI+i*tau/3; return [orb(Math.sin(a)*.062,y+.004,z+Math.cos(a)*.062,.088,.034,.02,[0,a,0],14),c]; }),...[0,1,2].map(i=>{ const a=Math.PI+i*tau/3; return [orb(Math.sin(a)*.066,y+.036,z+Math.cos(a)*.066,.07,.006,.012,[0,a,0],10),GOLD]; })];
const flyer=(o,c)=>join([[figure({ cell:.017,style:'wig',hair:'#f3ece0',trousers:'#f0dfc0',shoe:'#2c2330',...o })],...hat(c,.985,.005)]);

/* ---------- Parijs ---------- */
const R=24, CITY=[.42,1.92], NOTRE=1.02, DOME=1.62;
const shore=a=>-2.6+3.1*Math.sin((a-.98)*4.2)-9*Math.max(0,Math.abs(a-1.15)-.75), WIDE=.72;
const house=(wall,tall)=>bake((g,{ box,disc,mesh })=>{
  const h=.3*tall;
  box(g,wall,0,h/2,0,.62,h,.34); box(g,'#fff1d6',0,h,0,.655,.022,.375);
  const roof=disc(g,'#6a7796',0,h+.075,0,.707,.15,.52,4); roof.scale.set(.655,1,.36); roof.rotation.y=Math.PI/4; roof.updateMatrix();
  for (const x of [-.2,.2]) { box(g,'#d08a63',x,h+.19,0,.07,.11,.12); }
  for (let k=0;k<4;k++) { for (let l=0;l<(tall>1?3:2);l++) mesh(g,new THREE.PlaneGeometry(.055,.062),l===1&&k%3===1?'#ffd98a':'#6d6a86',-.225+k*.15,.075+l*.1,.173); if (k%2) box(g,'#fff1d6',-.225+k*.15,h+.07,.165,.07,.075,.05); }
});
const cathedral=()=>bake((g,{ box,disc,ball,rod,ring })=>{
  const s='#efd9b4', d='#d3b48c', roof='#5f6d8f';
  for (const x of [-.36,.36]) {
    box(g,s,x,.86,.0,.42,1.72,.46,.02); for (const y of [.52,.98,1.4,1.72]) box(g,'#fff0d2',x,y,0,.46,.045,.5,.01);
    for (const q of [-.09,.09]) { box(g,'#6b5570',x+q,1.2,.236,.075,.32,.01); disc(g,'#6b5570',x+q,1.36,.236,.0375,.01,.0375,12).rotation.x=Math.PI/2; box(g,'#6b5570',x+Math.sign(x)*.216,1.2,q,.01,.32,.075); }
    const arch=disc(g,'#6b5570',x,.2,.236,.1,.012,.1,16); arch.rotation.x=Math.PI/2; box(g,'#6b5570',x,.1,.236,.2,.2,.012);
  }
  box(g,s,0,.62,0,.36,1.24,.4); box(g,'#fff0d2',0,.98,0,.4,.045,.5);
  const rose=disc(g,'#5c74c8',0,.74,.205,.145,.02,.145,24); rose.rotation.x=Math.PI/2; ring(g,'#fff0d2',0,.74,.215,.15,.02); for (let i=0;i<4;i++) rod(g,'#fff0d2',[Math.sin(i*tau/8)*.14,.74+Math.cos(i*tau/8)*.14,.22],[-Math.sin(i*tau/8)*.14,.74-Math.cos(i*tau/8)*.14,.22],.008);
  const arch=disc(g,'#6b5570',0,.26,.206,.13,.012,.13,18); arch.rotation.x=Math.PI/2; box(g,'#6b5570',0,.13,.206,.26,.26,.012);
  box(g,s,0,.5,-1.25,.5,1,2.1); box(g,d,0,.24,-1.25,1.05,.48,2.1);
  for (const x of [-.13,.13]) { const m=box(g,roof,x,1.14,-1.25,.025,.4,2.14); m.rotation.z=x>0?.72:-.72; }
  box(g,s,0,.5,-1.1,1.3,1,.42); for (const z of [-.13,.13]) { const m=box(g,roof,0,1.14,-1.1+z,1.34,.36,.025); m.rotation.x=z>0?-.72:.72; }
  rod(g,'#7d8bab',[0,1.25,-1.1],[0,2.25,-1.1],.045); ball(g,GOLD,0,2.27,-1.1,.04);
  for (let i=0;i<6;i++) for (const x of [-1,1]) { rod(g,d,[x*.62,.62,-.5-i*.3],[x*.26,.86,-.5-i*.3],.022); rod(g,s,[x*.62,0,-.5-i*.3],[x*.62,.72,-.5-i*.3],.035); }
});
const invalides=()=>bake((g,{ box,disc,ball,rod })=>{
  const s='#f1dfbd';
  box(g,s,0,.2,0,1.5,.4,.7,.02); box(g,'#6a7796',0,.44,0,1.46,.09,.62,.03); for (let i=0;i<9;i++) box(g,'#75718c',-.64+i*.16,.22,.352,.06,.16,.01);
  box(g,s,0,.36,.12,.62,.72,.62,.02); disc(g,s,0,.86,.1,.3,.34,.3,32); disc(g,'#fff3d8',0,1.04,.1,.33,.04); for (let i=0;i<12;i++) { const a=i/12*tau; rod(g,'#fff3d8',[Math.sin(a)*.315,.7,.1+Math.cos(a)*.315],[Math.sin(a)*.315,1.02,.1+Math.cos(a)*.315],.02); }
  const cap=ball(g,'#7688ad',0,1.05,.1,.29,.42,.29); for (let i=0;i<8;i++) { const a=i/8*tau; for (let k=0;k<5;k++) { const q=k*.26, w=(k+1)*.26; rod(g,GOLD,[Math.sin(a)*.293*Math.cos(q),1.05+.424*Math.sin(q),.1+Math.cos(a)*.293*Math.cos(q)],[Math.sin(a)*.293*Math.cos(w),1.05+.424*Math.sin(w),.1+Math.cos(a)*.293*Math.cos(w)],.013); } }
  disc(g,GOLD,0,1.52,.1,.075,.14,.07,12); rod(g,GOLD,[0,1.56,.1],[0,1.86,.1],.018); ball(g,GOLD,0,1.6,.1,.07,.09,.07);
});
const mill=()=>bake((g,{ box,disc,rod })=>{
  disc(g,'#f3e3c6',0,.3,0,.2,.6,.15,16); disc(g,'#8d5232',0,.68,0,.19,.2,.02,16); box(g,'#7a4a30',0,.1,.19,.09,.2,.03);
  for (let i=0;i<4;i++) { const a=.4+i*tau/4, c=Math.cos(a), s=Math.sin(a); rod(g,'#7a4a30',[0,.6,.2],[s*.5,.6+c*.5,.22],.012); const m=box(g,'#fff2dc',s*.3+c*.045,.6+c*.3-s*.045,.215,.09,.36,.008); m.rotation.z=-a; }
});
const tree=()=>bake((g,{ mesh,rod })=>{ rod(g,'#7a4a30',[0,0,0],[0,.14,0],.02); mesh(g,new THREE.IcosahedronGeometry(1,1),'#5c9a63',0,.23,0).scale.set(.13,.15,.13); mesh(g,new THREE.IcosahedronGeometry(1,1),'#73b06c',.05,.28,.04).scale.setScalar(.08); });
const ship=()=>bake((g,{ plate,rod,box })=>{
  plate(g,'#7a4a30',[[-.4,.12],[-.32,0],[.3,0],[.46,.16]],.16,.02);
  for (const [x,h] of [[-.18,.62],[.1,.74]]) { rod(g,'#5d3825',[x,.1,0],[x,h+.1,0],.012); box(g,'#fff2dc',x+.02,h*.44+.1,0,.03,h*.36,.36,.01).rotation.y=.25; box(g,'#fff2dc',x+.02,h*.82+.1,0,.03,h*.24,.27,.01).rotation.y=.25; }
});
const stage=()=>bake((g,{ box,disc,rod,plate,ball,curve })=>{
  disc(g,'#9a6231',0,.24,0,1.5,.48,1.5,8); disc(g,'#c98d4d',0,.49,0,1.56,.05,1.56,8);
  for (let i=0;i<8;i++) { const a=(i+.5)/8*tau, w=.6; for (let k=0;k<3;k++) { const q=(k-1)*.38; curve(g,GOLD,[[-.19,.44,0],[0,.24,.02],[.19,.44,0]],.022).applyMatrix4(new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(q,0,1.42))); } const m=box(g,i%2?RED:'#2a63bf',Math.sin(a)*1.4,.25,Math.cos(a)*1.4,1.14,.44,.03); m.rotation.y=a; }
  for (const s of [-1,1]) { rod(g,'#c98d4d',[s*2.15,0,-.7],[s*2.15,3.1,-.7],.045); ball(g,GOLD,s*2.15,3.14,-.7,.075); plate(g,s>0?RED:'#2a63bf',[[0,0],[s*.62,-.16],[0,-.34]],.02,.004).position.set(s*2.15,3.0,-.7); }
  for (let i=0;i<3;i++) box(g,'#c98d4d',0,.08+i*.14,1.62-i*.12,.7,.05,.16);
});
// Alles lost aan de randen op in de lucht.
function hazy(options={}) {
  const m=matte({ transparent:true,...options }), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{
    base(sh);
    sh.vertexShader='varying vec3 vAir;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 air=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        air=instanceMatrix*air;
      #endif
      vAir=(modelMatrix*air).xyz;`);
    sh.fragmentShader='varying vec3 vAir;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`diffuseColor.a*=smoothstep(-17.,-7.,vAir.z)*(1.-smoothstep(6.5,12.,abs(vAir.x)))*(1.-smoothstep(2.2,4.2,vAir.z));
      if(diffuseColor.a<.01) discard;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'nevel';
  return m;
}
function soil() {
  const cols=560, pos=[], clr=[], idx=[], zs=Array.from({ length:61 },(_,k)=>4.6-k*.37), c=new THREE.Color(), q=new THREE.Color();
  const seaAt=(a,z)=>a>3.5+.05*Math.sin(z*.9)+.03*Math.sin(z*2.3)&&a<5.4;
  for (let i=0;i<=cols;i++) for (const z of zs) {
    const a=i/cols*tau, k=noise(a*30,z*1.2,3), wet=seaAt(a,z), town=a>CITY[0]&&a<CITY[1];
    if (wet) c.set('#2f7fa8').lerp(q.set('#63b6c8'),k);
    else if (a>3.44&&a<3.6) c.set('#f7dda4');
    else if (town) c.set('#dcb58d').lerp(q.set('#c99a76'),k);
    else { const f=rnd(Math.floor(a*24*.55+z*.12)*7+Math.floor(z*.55+20)*13); c.set(f<.3?'#e2b95c':f<.55?'#9dbb5f':f<.8?'#7aa95c':'#c5a052').lerp(q.set('#8fb765'),.35+.3*k); if (a<.4||a>5.9) c.lerp(q.set('#86b366'),.75); }
    const y=R+(a>1.95&&a<2.3?.35*Math.sin((a-1.95)/.35*Math.PI):0);
    pos.push(Math.sin(a)*y,Math.cos(a)*y,z); clr.push(c.r,c.g,c.b);
  }
  const n=zs.length;
  for (let i=0;i<cols;i++) for (let k=0;k<n-1;k++) { const p=i*n+k; idx.push(p,p+n,p+1,p+1,p+n,p+n+1); }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3),1));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// De Seine: een lint met lichte kades.
function stream() {
  const pos=[], clr=[], idx=[], gloss=[], n=260, tint=['#f3dcb4','#f3dcb4','#3f8fb8','#6fb9cf','#3f8fb8','#f3dcb4','#f3dcb4'].map(c=>new THREE.Color(c)), side=[-1.12,-1.0,-.98,0,.98,1.0,1.12];
  for (let i=0;i<=n;i++) {
    const a=.2+1.95*i/n, d=(shore(a+.004)-shore(a-.004))/(.008*R), l=Math.hypot(1,d);
    side.forEach((q,j)=>{ const w=q*WIDE*(1+.07*Math.sin(a*19)), b=a-d/l*w/R, up=R+.022+(Math.abs(q)>.99?.02:0), c=tint[j].clone(); if (j>1&&j<5) c.lerp(new THREE.Color('#a9dbe2'),.6*noise(a*70,q*2,5)); pos.push(Math.sin(b)*up,Math.cos(b)*up,shore(a)+w/l); clr.push(c.r,c.g,c.b); gloss.push(j>1&&j<5?.8:0); });
    if (i<n) for (let j=0;j<side.length-1;j++) { const p=i*side.length+j, r=p+side.length; idx.push(p,p+1,r,r,p+1,r+1); }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(gloss,1)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function country(parent,kit) {
  const drum=kit.group(parent), air=hazy(), stand=(o,a,z,yaw=0,s=1,up=0)=>{ o.rotation.set(0,yaw,-a,'ZYX'); o.position.set(Math.sin(a)*(R+up),Math.cos(a)*(R+up),z); o.scale.setScalar(s); };
  kit.mesh(drum,soil(),air).renderOrder=-2; kit.mesh(drum,stream(),air).renderOrder=-1;
  // Huizenrijen in straten, vrij van de rivier en de grote gebouwen.
  const lots=[];
  for (let i=0;i<64;i++) for (let k=0;k<30;k++) {
    const a=CITY[0]+.02+i*.0235+(k%2)*.006, z=3.4-k*.62+.16*Math.sin(i*.7);
    if (a>CITY[1]-.02||i%7===5||k%8===6) continue;
    if (Math.abs(z-shore(a))<WIDE+.34+Math.abs(shore(a+.01)-shore(a))*2) continue;
    if (Math.abs(a-NOTRE)*R<1.3&&z>-7&&z<-1.6||Math.abs(a-DOME)*R<1.6&&z>-8&&z<-3) continue;
    if (rnd(i*31+k*7)<.1) continue;
    lots.push([a,z,i*31+k]);
  }
  const kinds=[house('#f4dcb2',1),house('#eec79b',1.3),house('#f7e6c6',.8)];
  kinds.forEach((geo,j)=>{ const mine=lots.filter((_,i)=>i%3===j); kit.batch(drum,geo,air,mine.length).update(mine.length,(o,i)=>{ const [a,z,s]=mine[i]; stand(o,a,z,(rnd(s)-.5)*.16+(rnd(s+3)>.82?Math.PI/2:0),.86+.22*rnd(s+5)); return ['#ffffff','#ffe9d8','#ffdcc4'][s%3]; }); });
  const one=(geo,a,z,yaw,s,up)=>{ const m=kit.mesh(drum,geo,air); stand(m,a,z,yaw,s,up); return m; };
  one(cathedral(),NOTRE,-2.6,-.35,1.12); one(invalides(),DOME,-4.6,-.1,1.35);
  // Bruggen met bogen.
  const bridge=bake((g,{ box,disc })=>{ box(g,'#f6e0b8',0,.17,0,.26,.07,1.75); for (const s of [-1,1]) box(g,'#fff1d2',s*.13,.22,0,.03,.07,1.75); for (let i=0;i<5;i++) { box(g,'#dcbd92',0,.07,-.72+i*.36,.25,.16,.1); box(g,'#e9cfa4',0,.125,-.72+i*.36,.25,.05,.2); } });
  for (const a of [.62,.86,1.24,1.48]) { const slope=(shore(a+.01)-shore(a))/(.01*R); one(bridge,a,shore(a),-Math.atan(slope),1); }
  const mills=[[1.97,-1.6],[2.08,-4.2],[2.17,-2.2],[2.05,-7]]; for (const [a,z] of mills) one(mill(),a,z,-.3,1.25,.3*Math.sin((a-1.95)/.35*Math.PI));
  const woods=[]; for (let i=0;i<430;i++) { const a=rnd(i*3)<.24?.1+.3*rnd(i*7):2.22+1.2*rnd(i*7), z=3.2-17*rnd(i*11); if (a>.28&&a<2.3&&Math.abs(z-shore(a))<1) continue; if (noise(a*14,z*.5,1)<.47) continue; woods.push([a,z,i]); }
  kit.batch(drum,tree(),air,woods.length).update(woods.length,(o,i)=>{ const [a,z,s]=woods[i]; stand(o,a,z,s,1+.7*rnd(s)); return s%3?'#ffffff':'#ffe7b0'; });
  for (const [a,z,s] of [[3.86,-2.2,1.5],[4.15,-6,1.3],[4.42,-1.2,1.6],[4.66,-4.4,1.4],[4.86,-7,1.2]]) one(ship(),a,z,-.3,s);
  const start=kit.group(drum); stand(start,0,0,0,1); kit.mesh(start,stage(),air);
  return { drum,start };
}

export function montgolfier(root,kit,item) {
  mood(root,{ sky:1.55,key:2.9,rim:2.2,keyColor:'#ffe9c8',rimColor:'#ffb48f' });
  const { drum,start }=country(root,kit), craft=kit.group(root), balloon=kit.group(craft);
  balloon.add(envelope(item.signs)); kit.mesh(balloon,gallery(),matte());
  const men=[
    [flyer({ coat:'#2f62b5',arms:[[[.2,.84,.02],[.25,1.0,.05]],[[-.18,.64,.05],[-.15,.55,.16]]],turn:[0,.2,0] },'#2b2540'),.62],
    [flyer({ coat:'#a8323f',arms:[[[.17,.62,.05],[.15,.55,.16]],[[-.17,.62,.05],[-.15,.55,.16]]],mouth:'calm' },'#2b2540'),-.85],
  ].map(([geo,a])=>{ const m=kit.mesh(balloon,geo,matte(),Math.sin(a)*.93,-.25,Math.cos(a)*.93); m.scale.setScalar(.56); m.rotation.y=a; return m; });
  const flame=new THREE.MeshBasicMaterial({ color:'#ffb43c' }), fire=[0,1,2].map(i=>{ const m=kit.mesh(balloon,new THREE.ConeGeometry(.1,.42,10),i===1?new THREE.MeshBasicMaterial({ color:'#fff0a8' }):flame,(i-1)*.1,-.2,.03*(i%2)); return m; });
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#ff9a3c',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false })); glow.position.set(0,-.25,.25); balloon.add(glow);
  const puffs=[[-4.7,2.3,-7,.95],[4.6,3.0,-8,.85],[5.7,.9,-7.5,.75]].map(([x,y,z,s],i)=>{ const g=kit.group(root,x,y,z); g.scale.setScalar(s); for (const [a,b,c,r] of [[0,.06,0,.62],[-.66,-.08,.12,.42],[.62,-.04,.16,.48],[1.12,-.2,.1,.27],[-1.1,-.2,.1,.24],[.3,.26,-.2,.42]]) kit.ball(g,'#f8bfa8',a,b,c,r,r*.74,r*.8); kit.solid(g); return [g,x,i]; });
  // Op het startscherm vliegt hij al, met de Notre-Dame in beeld.
  const idle=item.signs?.86:0;
  let want=idle, phase=0, high=0, first=true;
  return {
    height:8.1,width:5.6,dir:[0,2.0,10],look:[0,0,0],halo:'#ffb27a',
    set(n) { want=n?4.55*n/(n+200)+.1:idle; },
    update(t,dt) {
      const k=first?1:glide(dt,3.2); first=false;
      phase+=(want-phase)*k; high+=((want?1:0)-high)*k;
      drum.rotation.z=phase+(want?.006*Math.sin(t*.3):0);
      drum.position.y=-R-3.18-1.02*high;
      start.scale.setScalar(1-.84*high);
      craft.position.set(0,-2.36+.12*high+.05*high*Math.sin(t*.8),0);
      craft.rotation.z=.022*high*Math.sin(t*.55)-.03*Math.min(1,Math.abs(want-phase)*1.5);
      balloon.rotation.y=-.12+.2*Math.sin(t*.16);
      for (const [g,x,i] of puffs) g.position.x=x-.35*Math.sin(t*.12+i);
      fire.forEach((m,i)=>{ m.scale.set(1,1+.25*Math.sin(t*9+i*2),1); });
      glow.scale.setScalar(1.7+.12*Math.sin(t*7)); men[0].rotation.z=.04*Math.sin(t*2.2);
    },
  };
}
