// Het oude altaarstuk zelf: het geschilderde doek, de gouden lijsten, de altaartafel en de kandelaars. De kerk staat in nightchurch.js.
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { bake } from '../craft.js';
import { slow } from '../slow.js';
import { tau } from './kit.js';

// Panelen: [x, y, breed, hoog] op het schilderdoek van 2048 bij 1400.
const ART={ mary:[20,20,330,640], king:[370,20,400,720], john:[790,20,330,640], lamb:[20,770,1100,560], sing:[1150,20,430,560], play:[1600,20,430,560], ride:[1150,600,205,560], judge:[1370,600,205,560], walk:[1600,600,205,560], pilgrim:[1820,600,205,560] };

function* paint() {
  const c=document.createElement('canvas'); c.width=2048; c.height=1400;
  const x=c.getContext('2d'); let seed=1; const r=()=>rnd(seed++);
  const grad=(y0,y1,...s)=>{ const g=x.createLinearGradient(0,y0,0,y1); s.forEach((q,i)=>g.addColorStop(i/(s.length-1),q)); return g; };
  const oval=(px,py,a,b,fill,turn=0)=>{ x.fillStyle=fill; x.beginPath(); x.ellipse(px,py,a,b,turn,0,tau); x.fill(); };
  const inside=([px,py,w,h],draw)=>{ x.save(); x.beginPath(); x.rect(px,py,w,h); x.clip(); x.translate(px,py); draw(w,h); x.restore(); };
  const halo=(px,py,q)=>{ const g=x.createRadialGradient(px,py,q*.4,px,py,q); g.addColorStop(0,'#fff0b0'); g.addColorStop(.75,'#e9b64a'); g.addColorStop(1,'#a8701f'); oval(px,py,q,q,g); };
  const head=(px,py,q,hair,skin='#e9bd94')=>{ oval(px,py-q*.12,q*1.12,q*1.28,hair); oval(px,py+q*.12,q*.78,q*1.02,skin); oval(px+q*.22,py+q*.2,q*.5,q*.8,'rgba(150,80,50,.18)');
    x.fillStyle='#4a2c20'; for (const s of [-1,1]) { x.beginPath(); x.ellipse(px+s*q*.3,py+q*.06,q*.12,q*.07,0,0,tau); x.fill(); } x.strokeStyle='rgba(130,60,45,.8)'; x.lineWidth=q*.09; x.beginPath(); x.moveTo(px-q*.2,py+q*.66); x.quadraticCurveTo(px,py+q*.74,px+q*.2,py+q*.66); x.stroke(); };
  // Een mantel met plooien: licht op de ribbels, donker in de diepte.
  const robe=(px,top,w,h,color,dark,trim)=>{
    const shape=()=>{ x.beginPath(); x.moveTo(px-w*.16,top); x.bezierCurveTo(px-w*.5,top+h*.06,px-w*.42,top+h*.45,px-w*.55,top+h); x.lineTo(px+w*.55,top+h); x.bezierCurveTo(px+w*.42,top+h*.45,px+w*.5,top+h*.06,px+w*.16,top); x.closePath(); };
    shape(); x.fillStyle=color; x.fill(); x.save(); shape(); x.clip();
    for (let i=0; i<11; i++) { const u=-.5+i/10, sway=(r()-.5)*w*.12; x.strokeStyle=i%2?dark:'rgba(255,240,215,.30)'; x.globalAlpha=i%2?.62:1; x.lineWidth=w*(i%2?.055:.026); x.beginPath(); x.moveTo(px+u*w*.35,top+h*.1); x.bezierCurveTo(px+u*w*.6+sway,top+h*.4,px+u*w*.9-sway,top+h*.7,px+u*w*1.15,top+h); x.stroke(); }
    x.globalAlpha=1; x.restore(); if (trim) { shape(); x.strokeStyle=trim; x.lineWidth=w*.03; x.stroke(); }
  };
  const brocade=(w,h,a,b)=>{ x.fillStyle=grad(0,h,a,b); x.fillRect(0,0,w,h); x.strokeStyle='rgba(255,214,120,.36)'; x.lineWidth=3; for (let j=0; j<h/44; j++) for (let i=0; i<w/44+1; i++) { const px=i*44+(j%2)*22, py=j*44; x.beginPath(); x.moveTo(px,py-17); x.quadraticCurveTo(px+16,py,px,py+17); x.quadraticCurveTo(px-16,py,px,py-17); x.stroke(); } };
  // Vakken met een boog: daarbuiten goud snijwerk.
  const arch=(w,h)=>{ x.fillStyle='#9a6322'; x.beginPath(); x.rect(0,0,w,h*.5); x.moveTo(w*.965,h*.5); x.lineTo(w*.965,w*.47); x.arc(w/2,w*.47,w*.465,0,Math.PI,true); x.lineTo(w*.035,h*.5); x.closePath(); x.fill('evenodd');
    x.strokeStyle='#f2c866'; x.lineWidth=7; x.beginPath(); x.moveTo(w*.035,h); x.lineTo(w*.035,w*.47); x.arc(w/2,w*.47,w*.465,Math.PI,0); x.lineTo(w*.965,h); x.stroke(); for (const s of [.09,.91]) oval(w*s,w*.09,w*.045,w*.045,'#e2ac4c'); };
  const tiles=(w,h,y)=>{ x.fillStyle='#c9b48a'; x.fillRect(0,y,w,h-y); for (let j=0; j<5; j++) for (let i=-6; i<12; i++) if ((i+j)%2===0) { const a=y+(h-y)*(j/5)**1.4, b=y+(h-y)*((j+1)/5)**1.4, f=q=>(q-y)/(h-y)*.9+.55, X=(k,q)=>w/2+(k-3)*w*.17*f(q); x.fillStyle='#4a6a72'; x.beginPath(); x.moveTo(X(i,a),a); x.lineTo(X(i+1,a),a); x.lineTo(X(i+1,b),b); x.lineTo(X(i,b),b); x.fill(); } };
  const tree=(px,py,q,color='#2f5a34')=>{ x.fillStyle='#5b3d25'; x.fillRect(px-q*.06,py-q,q*.12,q); for (let i=0; i<16; i++) oval(px+(r()-.5)*q*.8,py-q*1.15+(r()-.5)*q*.75,q*.2,q*.17,['#2c5733','#3d6f3b','#5a8a45',color][i%4]); };
  const towers=(w,y,q)=>{ for (let i=0; i<13; i++) { const px=w*(i+.5)/13+(r()-.5)*16, h=q*(.4+r()*.9), b=q*.24; x.fillStyle=['#8fa6b8','#a5b6c0','#7d97b0'][i%3]; x.fillRect(px-b/2,y-h,b,h); x.beginPath(); x.moveTo(px-b*.6,y-h); x.lineTo(px,y-h-q*.6); x.lineTo(px+b*.6,y-h); x.fill(); } };
  const land=(w,h,sky,near)=>{ x.fillStyle=grad(0,h*.45,...sky); x.fillRect(0,0,w,h); x.fillStyle='#7fa3b4'; x.beginPath(); x.moveTo(0,h*.36); for (let i=0; i<=8; i++) x.lineTo(w*i/8,h*(.32+.05*Math.sin(i*1.9))); x.lineTo(w,h); x.lineTo(0,h); x.fill(); x.fillStyle=grad(h*.36,h,...near); x.beginPath(); x.moveTo(0,h*.43); x.quadraticCurveTo(w*.5,h*.35,w,h*.42); x.lineTo(w,h); x.lineTo(0,h); x.fill(); };

  x.fillStyle='#6b4420'; x.fillRect(0,0,2048,1400);
  inside(ART.king,(w,h)=>{ brocade(w,h,'#2b4a34','#16301f'); tiles(w,h,h*.9); x.fillStyle='#b88433'; x.fillRect(w*.12,h*.3,w*.76,h*.62); halo(w/2,h*.27,104); robe(w/2,h*.33,w*.86,h*.62,'#c5281f','#6d0f12','#f1c55a');
    x.fillStyle='#f1c55a'; x.fillRect(w*.47,h*.42,w*.06,h*.5); oval(w/2,h*.455,30,30,'#f7dc8c'); oval(w/2,h*.455,17,17,'#2b6a8c'); head(w/2,h*.275,45,'#5b3820'); oval(w/2,h*.325,31,30,'#5b3820'); oval(w/2,h*.297,24,15,'#e4b48a');
    x.fillStyle='#f6d274'; x.beginPath(); x.moveTo(w/2-44,h*.235); x.quadraticCurveTo(w/2-46,h*.15,w/2,h*.115); x.quadraticCurveTo(w/2+46,h*.15,w/2+44,h*.235); x.fill(); x.strokeStyle='#a33a2a'; x.lineWidth=5; for (const q of [.22,.19,.16]) { x.beginPath(); x.moveTo(w/2-42,h*q); x.lineTo(w/2+42,h*q); x.stroke(); }
    oval(w*.3,h*.56,20,15,'#e9bd94'); oval(w*.7,h*.56,20,15,'#e9bd94'); x.strokeStyle='#f6dc90'; x.lineWidth=8; x.beginPath(); x.moveTo(w*.72,h*.36); x.lineTo(w*.7,h*.86); x.stroke(); oval(w*.722,h*.35,14,14,'#fff2c0'); arch(w,h); });
  yield; inside(ART.mary,(w,h)=>{ brocade(w,h,'#7a2b2f','#451518'); tiles(w,h,h*.9); halo(w/2,h*.28,88); robe(w/2,h*.37,w*.86,h*.6,'#2857a8','#0f2458','#e9bf5c'); head(w*.5,h*.3,40,'#b8772e'); x.fillStyle='#f3cc68'; x.fillRect(w/2-40,h*.215,80,16); for (let i=0; i<5; i++) oval(w/2-36+i*18,h*.205,8,11,['#fff','#e2504a','#ffe6a0'][i%3]);
    x.fillStyle='#8c2f2b'; x.fillRect(w*.36,h*.57,w*.28,h*.09); x.fillStyle='#fbf0d3'; x.fillRect(w*.37,h*.56,w*.125,h*.08); x.fillRect(w*.505,h*.56,w*.125,h*.08); arch(w,h); });
  yield; inside(ART.john,(w,h)=>{ brocade(w,h,'#7a2b2f','#451518'); tiles(w,h,h*.9); halo(w/2,h*.28,88); robe(w/2,h*.37,w*.86,h*.6,'#2f7a46','#113a20','#e9bf5c'); head(w*.5,h*.3,40,'#4a2d1b'); oval(w/2,h*.348,27,27,'#4a2d1b'); oval(w/2,h*.325,19,11,'#dfad82'); oval(w*.66,h*.5,17,14,'#e9bd94'); x.fillStyle='#fbf0d3'; x.fillRect(w*.3,h*.6,w*.34,h*.08); arch(w,h); });
  const choir=(w,h,organ)=>{ x.fillStyle=grad(0,h,'#7fb4d8','#d7e6e4'); x.fillRect(0,0,w,h); tiles(w,h,h*.86); const cols=['#b8322c','#d8a040','#2f6a4c','#8c4a8a','#e8d8b8','#2f5a98','#c2643a'];
    if (organ) for (let i=0; i<11; i++) { x.fillStyle=i%2?'#d5dbe0':'#aab6c2'; x.fillRect(w*.08+i*17,h*(.26+i*.012),14,h*.4); }
    for (const [row,many,q] of [[.3,5,25],[.42,4,29],[.56,3,34]]) for (let i=0; i<many; i++) { const px=w*(organ?.42+.52*(i+.5)/many:.08+.84*(i+.5)/many), py=h*(row+.012*Math.sin(i*2)); if (organ&&i===0&&many===5) continue; robe(px,py+q*.8,q*4.4,h*.5,cols[(i*2+many)%7],'#3a1618','#f0c860'); head(px,py,q,'#dba545'); x.fillStyle='#f6d274'; x.fillRect(px-q,py-q*.95,q*2,q*.26); }
    if (organ) { robe(w*.42,h*.5,w*.5,h*.48,'#2a2148','#120c26','#f0c860'); head(w*.42,h*.45,36,'#e0ac50'); x.fillStyle='#8a5526'; x.fillRect(w*.06,h*.65,w*.26,h*.28); x.fillStyle='#fbf3dc'; x.fillRect(w*.07,h*.63,w*.27,h*.028); } else { x.fillStyle='#7a4a20'; x.fillRect(w*.3,h*.66,w*.4,h*.27); x.fillStyle='#fbf0d3'; x.beginPath(); x.moveTo(w*.26,h*.6); x.lineTo(w*.74,h*.6); x.lineTo(w*.7,h*.69); x.lineTo(w*.3,h*.69); x.fill(); } arch(w,h); };
  yield; inside(ART.sing,(w,h)=>choir(w,h,false)); yield; inside(ART.play,(w,h)=>choir(w,h,true));
  yield; inside(ART.lamb,(w,h)=>{
    land(w,h,['#4f93c8','#a9d0dc','#f5e8bd'],['#5f9a4c','#3f7d3c','#2f6231']); towers(w,h*.36,60); for (let i=0; i<15; i++) if (Math.abs(i-7)>1) tree(w*(i+.5)/15,h*(.44+.02*(i%3)),52);
    // Stralen en de duif.
    for (let i=0; i<25; i++) { const a=Math.PI*(i+.5)/25; x.strokeStyle='rgba(255,226,130,.6)'; x.lineWidth=3.5; x.beginPath(); x.moveTo(w/2+Math.cos(a)*46,h*.09+Math.sin(a)*46); x.lineTo(w/2+Math.cos(a)*560,h*.09+Math.sin(a)*330); x.stroke(); }
    const g=x.createRadialGradient(w/2,h*.09,4,w/2,h*.09,95); g.addColorStop(0,'#fffbe0'); g.addColorStop(.6,'rgba(255,224,130,.95)'); g.addColorStop(1,'rgba(255,214,110,0)'); oval(w/2,h*.09,95,95,g); oval(w/2,h*.1,9,16,'#fff'); oval(w/2-17,h*.085,19,7,'#fff',.4); oval(w/2+17,h*.085,19,7,'#fff',-.4);
    for (let i=0; i<420; i++) oval(r()*w,h*(.52+.48*r()),2.2+1.6*r(),2,['#fff','#ffe07a','#f2a0a8','#e05048'][i%4]);
    // Groepen in de hoeken, naar het midden gekeerd.
    const cols=['#b8322c','#e9dcc0','#2f5a98','#2f7a46','#d8a040','#7a3a78','#fbf3e0','#8c4a2a'];
    const crowd=(px,py,many,wide,q,set)=>{ for (let i=0; i<many; i++) { const k=i/many, row=Math.floor(k*4), u=(i%Math.ceil(many/4))/Math.ceil(many/4)-.5; const X=px+u*wide+(row%2)*q, Y=py+row*q*1.35; robe(X,Y+q*.6,q*3.2,q*4.2,cols[(i*3+set)%8],'#33161a'); head(X,Y,q*.72,['#6b4424','#c99040','#3a2418','#cfc2a8'][i%4]); } };
    crowd(w*.17,h*.5,20,w*.27,14,1); crowd(w*.83,h*.5,20,w*.27,14,4); crowd(w*.15,h*.72,24,w*.28,17,0); crowd(w*.85,h*.72,24,w*.28,17,6);
    // Het altaar met het lam.
    x.fillStyle='#c42a24'; x.fillRect(w*.415,h*.5,w*.17,h*.15); x.fillStyle='#fdf8ea'; x.fillRect(w*.405,h*.485,w*.19,h*.05); x.fillStyle='#e8b84c'; x.fillRect(w*.415,h*.55,w*.17,h*.012);
    x.fillStyle='#d9d2c0'; for (const [a,b] of [[-28,0],[-16,3],[18,0],[29,3]]) x.fillRect(w/2+a,h*.42,7,h*.068+b); for (let i=0; i<26; i++) oval(w/2+(r()-.5)*66,h*.405+(r()-.5)*24,13,11,i%3?'#fffaf0':'#ece2cc'); for (let i=0; i<14; i++) { const a=i/14*tau; x.strokeStyle='#ffe07a'; x.lineWidth=3; x.beginPath(); x.moveTo(w/2-42+Math.cos(a)*16,h*.355+Math.sin(a)*16); x.lineTo(w/2-42+Math.cos(a)*31,h*.355+Math.sin(a)*31); x.stroke(); } oval(w/2-42,h*.36,15,17,'#fffaf0'); oval(w/2-46,h*.385,8,10,'#f0dfc8'); oval(w/2-27,h*.355,10,5,'#e4d3b8',.5); oval(w/2-57,h*.355,9,5,'#e4d3b8',-.5);
    for (const s of [-1,1]) for (let i=0; i<4; i++) { const X=w/2+s*(118+i*36), Y=h*(.51+.03*i); oval(X+s*15,Y+6,8,26,['#e05048','#3f8a58','#4a78c0','#e8b040'][i],s*.45); robe(X,Y,42,62,'#fdf6e6','#a9a48c'); head(X,Y-8,11,'#d9a040'); }
    // De bron vooraan.
    oval(w/2,h*.87,92,27,'#8a7a66'); oval(w/2,h*.855,84,22,'#4f9ab8'); x.fillStyle='#c8a050'; x.fillRect(w/2-6,h*.69,12,h*.16); oval(w/2,h*.69,17,10,'#e8c268'); x.strokeStyle='rgba(225,245,255,.9)'; x.lineWidth=4; for (const s of [-1,1]) { x.beginPath(); x.moveTo(w/2+s*8,h*.7); x.quadraticCurveTo(w/2+s*44,h*.7,w/2+s*52,h*.85); x.stroke(); } });
  const riders=(w,h,k)=>{ land(w,h,['#4f93c8','#c9dfdc'],['#8a9a58','#6f6a3c','#5a4a2c']); x.fillStyle='#a59a88'; x.beginPath(); x.moveTo(k?w:0,h*.42); x.lineTo(k?w*.5:w*.5,h*.4); x.lineTo(k?w*.75:w*.25,h*.13); x.lineTo(k?w:0,h*.08); x.fill(); tree(w*(k?.2:.82),h*.42,60);
    for (const [px,py,q,horse,coat] of [[.66,.42,20,'#6b4226','#2f5a98'],[.3,.45,22,'#3f2a1c','#b8322c'],[.6,.56,27,'#f1e9da',k?'#2f7a46':'#c8ccd4'],[.3,.62,29,k?'#8a5a34':'#f4eee2',k?'#7a2a34':'#3a5a9a']]) { const X=w*px, Y=h*py; for (const l of [-1,1]) { x.fillStyle=horse; x.fillRect(X+l*q*1.0-q*.24,Y+q*3.2,q*.48,q*4.2); } oval(X,Y+q*3,q*1.75,q*1.75,horse); oval(X+q*.95,Y+q*1.9,q*.62,q*1.6,horse,-.35); oval(X+q*1.32,Y+q*2.1,q*.44,q*1.15,horse,.15); robe(X-q*.2,Y+q*.6,q*2.9,q*3.3,coat,'#24141c','#e9bf5c'); head(X-q*.2,Y,q*.72,'#5a3820'); x.fillStyle=k?'#3a2430':'#c9d0d8'; x.beginPath(); x.ellipse(X-q*.2,Y-q*.6,q*1.05,q*.5,0,Math.PI,0); x.fill(); }
    if (!k) for (const p of [.24,.5,.8]) { x.fillStyle='#8a6a3a'; x.fillRect(w*p,h*.1,4,h*.36); x.fillStyle=['#e8e0d0','#c42a24','#e8b040'][Math.round(p*3)%3]; x.beginPath(); x.moveTo(w*p+4,h*.1); x.lineTo(w*p+48,h*.13); x.lineTo(w*p+4,h*.18); x.fill(); } };
  yield; inside(ART.judge,(w,h)=>riders(w,h,0)); yield; inside(ART.ride,(w,h)=>riders(w,h,1));
  const walkers=(w,h,k)=>{ land(w,h,['#4f93c8','#c9dfdc'],['#7f9a52','#5c7a3c','#6a5532']); tree(w*.25,h*.4,82); tree(w*.75,h*.38,96,'#48702f'); if (k) { x.fillStyle='#6a4a2c'; x.fillRect(w*.46,h*.12,8,h*.28); for (let i=0; i<9; i++) oval(w*.48+Math.cos(i/9*tau)*26,h*.13+Math.sin(i/9*tau)*15,20,6,'#4f8a42',i/9*tau); }
    for (let i=0; i<9; i++) { const row=Math.floor(i/3), q=17+row*4, X=w*(.2+.3*(i%3)+.05*(row%2)), Y=h*(.44+.13*row); robe(X,Y+q*.6,q*3.6,h*.42,['#7a5a38','#4a3a2c','#9a8462','#a33a2a','#5a6a7a'][(i*2+k)%5],'#22140e'); head(X,Y,q*.8,['#cfc6b4','#5a3820','#8a7a68'][i%3]); if (k&&i===6) { robe(X,Y+q*.6,q*4.4,h*.5,'#c42a24','#5a0c10'); head(X,Y,q,'#5a3820'); } if (i%3===0) { x.strokeStyle='#8a5f30'; x.lineWidth=5; x.beginPath(); x.moveTo(X+q*1.6,Y-q); x.lineTo(X+q*1.9,Y+h*.36); x.stroke(); } } };
  yield; inside(ART.walk,(w,h)=>walkers(w,h,0)); yield; inside(ART.pilgrim,(w,h)=>walkers(w,h,1));
  // Oud vernis: warmer, met donkere randen.
  yield; x.globalCompositeOperation='multiply'; x.fillStyle='#f3dfb4'; x.fillRect(0,0,2048,1400); x.globalCompositeOperation='source-over';
  for (const [px,py,w,h] of Object.values(ART)) for (const [a,b,X,Y,W,H] of [[[0,py],[0,py+22],px,py,w,22],[[px,0],[px+16,0],px,py,16,h]]) { const g=x.createLinearGradient(...a,...b); g.addColorStop(0,'rgba(30,14,6,.55)'); g.addColorStop(1,'rgba(30,14,6,0)'); x.fillStyle=g; x.fillRect(X,Y,W,H); }
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8; return map;
}
// Panelen op het altaarstuk: [naam, x, y, breed, hoog]; de vleugels hangen aan hun binnenrand.
export const CENTRE=[['mary',-1.62,3.95,1.36,2.64],['king',0,4.12,1.66,2.99],['john',1.62,3.95,1.36,2.64],['lamb',0,1.27,4.6,2.34]];
export const WING=k=>[[k?'play':'sing',1.17,3.72,2.1,2.18],[k?'walk':'ride',.6,1.27,.96,2.34],[k?'pilgrim':'judge',1.74,1.27,.96,2.34]];
export const painting=slow(function*() { return yield* paint(); });
// Het stuk van het doek dat bij een paneel hoort.
export function panel(key,w,h) { const g=new THREE.PlaneGeometry(w,h), uv=g.attributes.uv, [x,y,W,H]=ART[key]; for (let i=0; i<4; i++) uv.setXY(i,(x+uv.getX(i)*W)/2048,1-(y+(1-uv.getY(i))*H)/1400); return g; }
/* Gouden lijst met verstek: het profiel [naar buiten, naar voren] loopt rond een vlak van w bij h. */
export function gilt(w,h,t=.1,fine=true) {
  const pro=(fine?[[-.12,0],[-.12,.55],[.10,.70],[.22,.42],[.55,.55],[.80,1.0],[1.0,.9],[1.05,0]]:[[-.10,0],[-.05,.55],[.40,.45],[.85,1.0],[1.05,0]]).map(([a,b])=>[a*t,b*t*1.2]), pos=[], idx=[]; const n=pro.length-1;
  for (let s=0; s<4; s++) for (let i=0; i<n; i++) { const b=pos.length/3; for (const e of [0,1]) for (const j of [i,i+1]) { const [o,z]=pro[j], c=[[-1,-1],[1,-1],[1,1],[-1,1]][(s+e)%4]; pos.push(c[0]*(w/2+o),c[1]*(h/2+o),z); } idx.push(b,b+1,b+2,b+1,b+3,b+2); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Altaartafel van steen met een linnen kleed, en twee koperen kandelaars met kaarsen.
export const table=()=>bake((g,{ box,curve })=>{ box(g,'#cfc6b4',0,.62,0,5.3,1.24,1.15,.03); for (const x of [-1.72,0,1.72]) { box(g,'#b5ab98',x,.62,.565,1.45,.86,.04,.02); box(g,'#dcd4c4',x,.62,.58,1.25,.68,.04,.02); } box(g,'#dcd4c4',0,.07,0,5.55,.14,1.4,.03); box(g,'#e6dfd0',0,1.29,0,5.6,.13,1.4,.03); box(g,'#fbf7ee',0,1.375,.02,5.0,.035,1.42,.015); box(g,'#fbf7ee',0,1.2,.725,5.0,.36,.025,.01); for (let i=0; i<26; i++) box(g,'#efe6d2',-2.4+i*.192,1.0,.727,.11,.10,.012); });
export const steps=()=>bake((g,{ box })=>{ box(g,'#c9bfae',0,.14,.55,8.4,.28,4.4,.03); box(g,'#d6ccba',0,.40,.25,7.2,.28,3.2,.03); });
export const candle=()=>bake((g,{ lathe })=>{ lathe(g,'#c08f3c',[[.2,0],[.2,.04],[.07,.1],[.05,.3],[.09,.36],[.05,.42],[.05,.66],[.14,.72],[.14,.76],[.0,.77]],20); lathe(g,'#f6ecd2',[[.055,.76],[.055,1.38],[.02,1.41],[0,1.41]],14); });
