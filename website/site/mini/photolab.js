/* Een werkbank uit de jaren zeventig: het blauwgrijze prototype met zijn lens bovenop, een draagbare televisie, een bureaulamp
   en wat er verder op en boven zo'n bank staat. Eén eenheid is tien centimeter; het werkblad ligt op y = 0 en de voorkant kijkt naar +z. */
import * as THREE from 'three';
import { join, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';

export const R=.105, LONG=.56, WALL=-3.4, FLOOR=-7.6, FRONT=.45; // straal en lengte van een penlite, achterwand, vloer, voorkant van de camera
export const plaatje=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; };
const lit=(c,k)=>new THREE.MeshBasicMaterial({ color:new THREE.Color(c).multiplyScalar(k) });

/* Een penlite langs z, met de plus naar voren. sides: hoe rond. Van ver genoeg blijft alleen over wat je van voren ziet. */
export function cell(sides, fine=2) {
  const Y='#2f8f86', D='#f0dcae', M='#d9dade', L=LONG/2, rows=fine>1?[[0,L,M,.8],[.032,L,M,.8],[.034,L-.004,M,.8],[.034,L-.032,'#a6a7ad',.6],[.072,L-.034,M,.8],[.088,L-.034,'#8f9096',.5],[.092,L-.026,D,.4],[R,L-.038,D,.4],[R,L-.15,D,.4],[R,L-.15,Y,.4],[R,-L+.03,Y,.4],[.094,-L+.018,Y,.4],[.090,-L+.020,'#85868c',.5],[.080,-L+.004,M,.8],[0,-L,M,.8]]
    :!fine?[[0,L,M,.8],[.055,L-.02,'#8d8e96',.5],[R,L-.04,D,.4],[R,L-.17,D,.4],[R,-L,Y,.4]]:[[0,L,M,.8],[.036,L,M,.8],[.066,L-.034,'#7d7e86',.5],[R,L-.04,D,.4],[R,L-.15,D,.4],[R,L-.152,Y,.4],[R,-L,Y,.4]];
  const pos=[], nor=[], col=[], gl=[], idx=[], q=new THREE.Color(); rows.forEach(([r,z,c,g],j)=>{ const a=rows[Math.max(0,j-1)], b=rows[Math.min(rows.length-1,j+1)]; let nr=a[1]-b[1], nz=b[0]-a[0]; const l=Math.hypot(nr,nz)||1; nr/=l; nz/=l; q.set(c); for (let i=0; i<sides; i++) { const t=i/sides*tau; pos.push(Math.sin(t)*r,Math.cos(t)*r,z); nor.push(Math.sin(t)*nr,Math.cos(t)*nr,nz); col.push(q.r,q.g,q.b); gl.push(g); if (j) { const p=(j-1)*sides+i, n=(j-1)*sides+(i+1)%sides; if (j>1) idx.push(p,p+sides,n); idx.push(n,p+sides,n+sides); } } });
  for (let i=0; i<idx.length; i+=3) [idx[i],idx[i+1]]=[idx[i+1],idx[i]];
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(gl,1)); g.setIndex(idx); return join([[g,null]]);
}

/* ---------- het prototype ---------- */
const HUE='#7189a3', EDGE='#5d748d', DARK='#22252e', SILVER='#c3c8ce';
export const BAY=[1.13,.25,1.09]; // halve breedte, onder- en bovenkant van het batterijvak
export const box1975=()=>bake((g,{ box,disc,ball,rod,ring,group })=>{
  const S=shine, [w,y0,y1]=BAY, side=1.5;
  for (const x of [-1.2,1.2]) for (const z of [-.7,.7]) disc(g,DARK,x,.05,z,.12,.10,.10,16);
  S(box(g,HUE,0,(y1+2.30)/2,0,side*2,2.30-y1,1.9,.07),.32); S(box(g,HUE,0,(.10+y0)/2,0,side*2,y0-.10,1.9,.05),.32); for (const s of [-1,1]) S(box(g,HUE,s*(side+w)/2,(y0+y1)/2,0,side-w,y1-y0+.10,1.9,.03),.32);
  box(g,'#171920',0,(y0+y1)/2,.18,w*2,y1-y0,.05); for (const y of [y0+.012,y1-.012]) box(g,'#2b2f3a',0,y,.55,w*2,.024,.76); for (const s of [-1,1]) box(g,'#2b2f3a',s*(w-.012),(y0+y1)/2,.55,.024,y1-y0,.76);
  for (const s of [-1,1]) S(box(g,EDGE,s*(w+.03),(y0+y1)/2,.955,.05,y1-y0+.12,.03),.4); for (const y of [y0-.03,y1+.03]) S(box(g,EDGE,0,y,.955,w*2+.12,.05,.03),.4);
  // Paneel met schakelaars, een wijzerplaatje en schroeven.
  S(box(g,SILVER,0,1.68,.965,2.5,.78,.035,.012),.55); for (const x of [-1.16,1.16]) for (const y of [1.38,1.98]) S(disc(g,'#8d929a',x,y,.99,.035,.03,.035,10),.7).rotation.x=Math.PI/2; for (const x of [-1.38,1.38]) for (const y of [.18,2.14]) S(disc(g,'#4d6178',x,y,.955,.04,.03,.04,10),.6).rotation.x=Math.PI/2;
  for (let i=0; i<3; i++) { const x=-.90+i*.30; S(disc(g,'#6d727b',x,1.60,1.0,.075,.05,.075,16),.7).rotation.x=Math.PI/2; S(rod(g,'#eceef1',[x,1.60,1.0],[x+.01,1.69+(i%2)*-.17,1.17],.026),.8); S(ball(g,'#eceef1',x+.01,1.69+(i%2)*-.17,1.17,.036),.8); box(g,DARK,x,1.85,.985,.14,.022,.01); }
  S(disc(g,DARK,.78,1.66,1.0,.29,.05,.29,30),.4).rotation.x=Math.PI/2; box(g,'#f4ecd8',.78,1.69,1.03,.44,.30,.01,.004); for (let i=0; i<7; i++) { const a=-.9+i*.3; box(g,DARK,.78+Math.sin(a)*.19,1.60+Math.cos(a)*.19,1.037,.010,.05,.004).rotation.z=-a; } box(g,DARK,.78,1.47,1.03,.48,.10,.02);
  S(disc(g,DARK,.20,1.62,1.02,.13,.10,.12,24),.5).rotation.x=Math.PI/2; box(g,'#f4f4f4',.20,1.69,1.073,.018,.09,.006);
  // Ventilatiesleuven links, en rechts de cassetterecorder.
  for (let i=0; i<7; i++) box(g,'#3c4a5b',-side-.003,.7+i*.16,-.1,.012,.06,1.1);
  S(box(g,'#2b2d35',side+.24,1.18,.02,.46,2.0,1.72,.06),.35); S(box(g,SILVER,side+.475,1.32,.02,.02,1.42,1.5,.01),.6); S(box(g,'#15161b',side+.488,1.50,.02,.02,.80,1.24,.01),.9); box(g,'#efe4cc',side+.500,1.50,.02,.008,.56,.98); box(g,'#d9763a',side+.506,1.70,.02,.006,.10,.98); box(g,'#3a3d47',side+.507,1.46,.02,.006,.24,.56);
  for (let i=0; i<5; i++) S(box(g,i===1?'#c8493a':'#e7e8ea',side+.46,.46,-.50+i*.26,.12,.17,.20,.02),.6); for (let i=0; i<5; i++) box(g,'#17181d',side+.49,.90,-.44+i*.11,.012,.09,.05);
  // Handvat over de achterkant en een snoer naar de recorder.
  for (const s of [-1,1]) S(rod(g,SILVER,[s*.95,2.28,-.62],[s*.95,2.62,-.62],.05),.7); S(rod(g,DARK,[-.98,2.62,-.62],[.98,2.62,-.62],.075),.3);
}).toNonIndexed();
// De lens met zijn huis, los: hij kan het hoofd laten hangen. Het draaipunt ligt achteraan onder.
export const eye1975=()=>bake((g,{ box,disc,ball })=>{ const S=shine, tube=(c,z,r,h,r2=r,q=.5)=>{ const d=S(disc(g,c,0,.42,z,r,h,r2,34),q); d.rotation.x=Math.PI/2; return d; };
  S(box(g,'#3b414d',0,.40,.32,.98,.80,1.10,.07),.35); S(box(g,SILVER,0,.40,.875,.86,.68,.03,.01),.6); tube('#17181e',1.02,.31,.30); tube(SILVER,1.17,.325,.05,.325,.8); tube('#22242c',1.32,.29,.28,.34); for (let i=0; i<26; i++) { const a=i/26*tau; box(g,'#3a3d48',Math.sin(a)*.315,.42+Math.cos(a)*.315,1.02,.030,.030,.20).rotation.z=-a; } tube('#0a0b10',1.462,.31,.01,.31,.2); S(ball(g,'#27446e',0,.42,1.40,.255,.255,.09),1); S(ball(g,'#7d6bb0',.03,.40,1.455,.16,.16,.035),1); S(ball(g,'#ffffff',-.085,.52,1.475,.045,.05,.015),1);
  S(box(g,'#22242c',0,.90,.20,.34,.20,.62,.03),.4); S(disc(g,'#0d0e13',0,.90,.515,.075,.02,.075,16),.9).rotation.x=Math.PI/2; });
export const lid=()=>bake((g,{ box,disc })=>{ const w=BAY[0]*2+.04, h=BAY[2]-BAY[1]+.04; shine(box(g,EDGE,w/2,0,0,w,h,.05,.02),.4); for (let i=0; i<6; i++) box(g,'#4c617a',w/2,-.24+i*.095,.027,w*.7,.028,.012); shine(disc(g,SILVER,w-.14,0,.04,.06,.05,.05,18),.8).rotation.x=Math.PI/2; box(g,'#efe4cc',w/2,.0,-.028,w*.6,h*.6,.006); for (let i=0; i<4; i++) for (const s of [-1,1]) box(g,'#8a7f6d',w/2+(i-1.5)*.30,s*.10,-.033,.22,.07,.004); for (const y of [-.3,.3]) shine(disc(g,SILVER,0,y,0,.03,.14,.03,10),.7); });
export const reel=()=>bake((g,{ disc,box })=>{ disc(g,'#f6f2e8',0,0,0,.115,.02,.115,24).rotation.z=Math.PI/2; for (let i=0; i<6; i++) { const a=i/6*tau; box(g,'#2b2d35',.012,Math.cos(a)*.065,Math.sin(a)*.065,.01,.030,.030); } });

/* ---------- de televisie en zijn foto ---------- */
export const TV=[2.62,2.10]; // breedte en hoogte van de kast
export const telly=()=>bake((g,{ box,disc,rod,ball,group })=>{ const [w,h]=TV, S=shine;
  S(box(g,'#e3772f',0,h/2+.08,-.75,w,h,1.55,.16),.45); S(box(g,'#f1e7d3',0,h/2+.08,.03,w-.12,h-.12,.10,.05),.4); S(box(g,'#1a1b20',-.27,h/2+.10,.075,1.86,1.62,.05,.10),.5); S(box(g,'#d9ccb2',.98,h/2+.08,.09,.46,1.72,.03,.02),.3); for (const [y,r] of [[1.66,.15],[1.24,.12]]) { S(disc(g,'#2b2d35',.98,y,.13,r,.09,r*.9,24),.5).rotation.x=Math.PI/2; box(g,'#f1e7d3',.98,y+r*.6,.18,.02,r*.6,.008); } for (let i=0; i<6; i++) box(g,'#8d7f69',.98,.44+i*.085,.108,.34,.03,.006); for (const x of [-1,1]) disc(g,DARK,x,.04,-.2,.09,.08,.08,14); for (const x of [-1,1]) disc(g,DARK,x,.04,-1.25,.09,.08,.08,14);
  S(disc(g,'#2b2d35',0,h+.10,-.75,.14,.08,.10,20),.4); for (const s of [-1,1]) { S(rod(g,SILVER,[s*.04,h+.12,-.75],[s*1.05,h+1.35,-.95],.014),.9); S(ball(g,SILVER,s*1.05,h+1.35,-.95,.03),.9); } });
export const catPhoto=()=>{ const t=plaatje(100,86,(x,w,h)=>{ const g=x.createRadialGradient(40,30,5,50,43,70); g.addColorStop(0,'#b9b9b9'); g.addColorStop(1,'#4c4c4c'); x.fillStyle=g; x.fillRect(0,0,w,h); x.fillStyle='#8b8b8b'; x.fillRect(0,70,w,16);
  const el=(c,X,Y,a,b,r=0)=>{ x.fillStyle=c; x.beginPath(); x.ellipse(X,Y,a,b,r,0,tau); x.fill(); }, tri=(c,p)=>{ x.fillStyle=c; x.beginPath(); p.forEach(([X,Y],i)=>i?x.lineTo(X,Y):x.moveTo(X,Y)); x.fill(); };
  el('#262626',50,80,25,28); el('#f0f0f0',50,76,11,20); tri('#1f1f1f',[[28,34],[29,8],[47,22]]); tri('#1f1f1f',[[72,34],[71,8],[53,22]]); tri('#8a8a8a',[[32,27],[32,14],[41,22]]); tri('#8a8a8a',[[68,27],[68,14],[59,22]]); el('#262626',50,38,24,20); el('#f2f2f2',50,50,13,9.5); tri('#f2f2f2',[[50,20],[43,46],[57,46]]);
  for (const s of [-1,1]) { el('#e9e9e9',50+s*11,36,6,5.4); el('#050505',50+s*11,36,2.3,4.8); el('#ffffff',49+s*11,34,1.2,1.2); } tri('#6b6b6b',[[46.5,44],[53.5,44],[50,48]]); x.strokeStyle='#4a4a4a'; x.lineWidth=1.1; x.beginPath(); x.moveTo(50,48); x.lineTo(50,51); x.moveTo(43,51); x.quadraticCurveTo(46.5,55.5,50,51); x.quadraticCurveTo(53.5,55.5,57,51); x.stroke(); x.strokeStyle='#ffffffcc'; x.lineWidth=.7; for (const s of [-1,1]) for (let i=0; i<3; i++) { x.beginPath(); x.moveTo(50+s*12,48+i*2); x.lineTo(50+s*34,43+i*6); x.stroke(); } }); t.magFilter=THREE.NearestFilter; return t; };

/* ---------- de rest van de werkplaats ---------- */
export const dusk=()=>plaatje(1024,768,(x,w,h)=>{ const g=x.createLinearGradient(0,0,0,h); for (const [q,c] of [[0,'#141c4c'],[.35,'#3a3f86'],[.58,'#a0608c'],[.74,'#f0906a'],[.80,'#ffc587']]) g.addColorStop(q,c); x.fillStyle=g; x.fillRect(0,0,w,h); for (let i=0; i<60; i++) { x.fillStyle=`rgba(255,250,230,${.2+.7*rnd(i)})`; x.fillRect(rnd(i+3)*w,rnd(i+9)*h*.45,2.5,2.5); }
  for (const [base,c,n] of [[.74,'#5b3f72',26],[.80,'#3a2c5c',20],[.88,'#211d43',14]]) for (let i=0; i<=n; i++) { const W=w/n*(1.05+.3*rnd(i*7+n)), X=i*w/n-W/2, H=h*(.06+.14*rnd(i*3+n)); x.fillStyle=c; x.fillRect(X,h*base-H,W,h); if (rnd(i+n)>.6) { x.beginPath(); x.moveTo(X,h*base-H+1); x.lineTo(X+W/2,h*base-H-W*.35); x.lineTo(X+W,h*base-H+1); x.fill(); } } });
// De lichtjes in de stad staan apart, zodat ze kunnen doven.
export const townLights=()=>plaatje(1024,768,(x,w,h)=>{ x.fillStyle='#000'; x.fillRect(0,0,w,h); for (let i=0; i<330; i++) { const X=rnd(i*3+1)*w, Y=h*(.76+.23*rnd(i*5+2)); x.fillStyle=['#ffd27a','#ffb95c','#fff0c0'][i%3]; x.fillRect(Math.round(X/13)*13,Math.round(Y/15)*15,6,8); } });
export const wood=()=>plaatje(1024,512,(x,w,h)=>{ const T=['#a06a3c','#a97242','#96613a','#b07a48']; for (let j=0; j<5; j++) { x.fillStyle=T[j%4]; x.fillRect(0,j*h/5,w,h/5); for (let i=0; i<60; i++) { x.strokeStyle=`rgba(60,28,10,${.05+.12*rnd(i+j*9)})`; x.lineWidth=.8+1.8*rnd(i*3); const y=j*h/5+rnd(i*7+j)*h/5; x.beginPath(); x.moveTo(0,y); x.bezierCurveTo(w*.3,y+7*(rnd(i)-.5),w*.6,y+7*(rnd(i+1)-.5),w,y); x.stroke(); } x.fillStyle='rgba(30,12,5,.6)'; x.fillRect(0,j*h/5,w,2.5); } for (let i=0; i<9; i++) { x.strokeStyle='rgba(50,22,10,.16)'; x.lineWidth=4; x.beginPath(); x.arc(rnd(i+3)*w,rnd(i+8)*h,20,0,tau); x.stroke(); } });
export const WIN=[-8.6,-2.9,1.35,6.3]; // het raam: links, rechts, onder, boven
export const bench=()=>bake((g,{ box,disc,rod,group })=>{ const S=shine; S(box(g,'#7a4a28',0,-.30,2.72,30,.52,.12,.03),.2); box(g,'#5e3820',0,-.85,2.3,29,.7,.1); for (const x of [-9,-3.2,3.2,9]) { box(g,'#6d4225',x,(FLOOR-.2)/2,2.15,.55,-FLOOR-.2,.55,.03); box(g,'#6d4225',x,(FLOOR-.2)/2,-2.8,.55,-FLOOR-.2,.55); } box(g,'#5e3820',0,-5.6,0,29,.2,4.4);
  for (let i=0; i<7; i++) { const w=1.7, h=1.2+.5*rnd(i), X=-9.5+i*3.1, c=['#4f6a72','#8c5a3a','#6d6a4c'][i%3]; S(box(g,c,X,-5.5+h/2,.6,w,h,2),.2); S(box(g,c,X,-5.5+h+.05,.6,w+.12,.22,2.12,.03),.2); box(g,'#efe4cc',X,-5.5+h*.5,1.61,.8,.36,.01); box(g,'#3a3d47',X,-5.5+h*.5,1.617,.55,.05,.006); }
  // Oscilloscoop links op de bank; daarnaast een soldeerbout, een rol tin en een beker met potloden.
  S(box(g,'#cfc7b2',-5.35,1.05,-2.0,2.5,2.0,2.2,.08),.3); S(box(g,'#5b6a72',-5.35,1.05,-.89,2.3,1.8,.06,.03),.3); S(box(g,'#0d1d18',-5.85,1.25,-.85,1.1,1.0,.05,.05),.8); for (let i=0; i<6; i++) S(disc(g,'#22252e',-4.92+(i%2)*.48,1.62-(i>>1)*.42,-.83,.12,.10,.10,18),.5).rotation.x=Math.PI/2; for (let i=0; i<4; i++) S(disc(g,SILVER,-6.2+i*.28,.42,-.83,.05,.08,.05,12),.8).rotation.x=Math.PI/2; for (const x of [-6.3,-4.4]) box(g,DARK,x,.03,-1.6,.2,.08,.8);
  // De kast onder de televisie: een meetversterker.
  S(box(g,'#4b5663',3.95,.55,-1.75,3.0,1.02,2.2,.05),.3); S(box(g,'#c3c8ce',3.95,.56,-.64,2.8,.84,.04,.01),.5); for (let i=0; i<4; i++) S(disc(g,DARK,2.95+i*.42,.60,-.60,.13,.10,.11,20),.5).rotation.x=Math.PI/2; box(g,'#f4ecd8',4.9,.60,-.61,.55,.36,.02); box(g,'#c8493a',4.94,.60,-.595,.015,.28,.01).rotation.z=-.5; for (const x of [2.7,5.2]) box(g,DARK,x,.02,-1.4,.2,.06,1);
  // Vooraan een cassettebandje, een potlood en een mok thee.
  S(box(g,'#e6dcc4',-1.75,.06,2.36,1.0,.12,.62,.03),.4); box(g,'#d9763a',-1.75,.123,2.30,.80,.006,.34); box(g,'#22252e',-1.75,.128,2.32,.40,.006,.13); for (const s of [-1,1]) S(disc(g,'#f6f2e8',-1.75+s*.13,.133,2.32,.045,.008,.045,14),.4);
  { const q=group(g,.15,.036,2.42); q.rotation.y=.16; S(rod(q,'#e2a83c',[-.75,0,0],[.62,0,0],.036),.4); S(rod(q,'#efe4cc',[.62,0,0],[.75,0,0],.026),.2); S(rod(q,'#c8493a',[-.84,0,0],[-.75,0,0],.036),.3); }
  S(disc(g,'#d99a3e',3.35,.42,2.28,.36,.84,.32,30),.6); disc(g,'#5a2f16',3.35,.846,2.28,.31,.006,.31,26); { const h=new THREE.Mesh(new THREE.TorusGeometry(.21,.05,10,24),new THREE.MeshStandardMaterial({ color:'#d99a3e' })); h.position.set(3.75,.44,2.28); g.add(h); }
 });
export const room=()=>bake((g,{ box,disc,rod,ball,group,curve })=>{ const S=shine, [a,b,c,d]=WIN, P='#8c9a86', Z=WALL;
  for (const [x,y,w,h] of [[(a-20)/2,26,20+a,68],[(b+20)/2,26,20-b,68],[(a+b)/2,(d+60)/2,b-a,60-d],[(a+b)/2,(c-8)/2,b-a,c+8]]) box(g,P,x,y,Z-.1,w,h,.2); for (const x of [a,b]) S(box(g,'#e6dcc4',x,(c+d)/2,Z+.06,.22,d-c+.4,.24,.03),.2); for (const y of [c,d]) S(box(g,'#e6dcc4',(a+b)/2,y,Z+.06,b-a+.2,.22,.24,.03),.2); for (const q of [1/3,2/3]) box(g,'#e6dcc4',a+(b-a)*q,(c+d)/2,Z+.02,.09,d-c,.1); box(g,'#e6dcc4',(a+b)/2,c+(d-c)*.62,Z+.02,b-a,.09,.1); S(box(g,'#d9ceb4',(a+b)/2,c-.10,Z+.25,b-a+.5,.10,.6,.03),.2);
  box(g,'#6f7d6c',0,-3.6,Z+.03,40,7.6,.06); box(g,'#5b4632',0,FLOOR+.35,Z+.1,40,.7,.1);
  // Gaatjesbord met gereedschap, en erboven een plank met laatjes.
  S(box(g,'#c49a62',4.6,4.5,Z+.05,8.2,3.3,.07,.02),.1); for (let i=0; i<17; i++) for (let j=0; j<7; j++) box(g,'#8f6b40',.9+i*.46,3.2+j*.44,Z+.088,.05,.05,.004);
  const tool=(x,f)=>f(group(g,x,4.7,Z+.17)); tool(1.35,q=>{ S(box(q,'#c8493a',0,.55,0,.17,.75,.13,.05),.4); S(rod(q,SILVER,[0,.2,0],[0,-.85,0],.035),.8); }); tool(1.95,q=>{ S(box(q,'#e2a83c',0,.55,0,.17,.75,.13,.05),.4); S(rod(q,SILVER,[0,.2,0],[0,-.6,0],.035),.8); }); tool(2.75,q=>{ for (const s of [-1,1]) { S(rod(q,'#3f7f86',[s*.05,-.05,0],[s*.24,-1.0,0],.065),.4); S(rod(q,'#8d929a',[s*.07,0,0],[s*.03,.45,0],.06),.7); } S(disc(q,'#6d727b',0,0,0,.12,.12,.12,16),.7).rotation.x=Math.PI/2; });
  tool(6.6,q=>{ S(box(q,'#8c5a3a',0,-.35,0,.15,1.3,.12,.04),.2); S(box(q,'#6d727b',0,.42,0,.72,.26,.22,.05),.6); }); tool(7.6,q=>{ for (let i=0; i<3; i++) { const r=new THREE.Mesh(new THREE.TorusGeometry(.34-.02*i,.045,8,30),new THREE.MeshStandardMaterial({ color:['#c8493a','#e6dcc4','#2b2d35'][i] })); r.position.z=i*.08; q.add(r); } });
  // Een klok boven het raam.
  S(disc(g,'#c8493a',-5.75,8.15,Z+.10,.92,.20,.92,40),.4).rotation.x=Math.PI/2; disc(g,'#f6eeda',-5.75,8.15,Z+.16,.78,.12,.78,40).rotation.x=Math.PI/2; for (let i=0; i<12; i++) { const a=i/12*tau; box(g,DARK,-5.75+Math.sin(a)*.66,8.15+Math.cos(a)*.66,Z+.225,.045,i%3?.10:.18,.01).rotation.z=-a; } rod(g,DARK,[-5.75,8.15,Z+.25],[-6.05,8.45,Z+.25],.03); rod(g,DARK,[-5.75,8.15,Z+.26],[-5.55,8.68,Z+.26],.022);
  S(box(g,'#7a4a28',4.6,6.55,Z+.55,8.6,.12,1.1,.02),.2); for (let i=0; i<9; i++) for (let j=0; j<2; j++) { S(box(g,['#3f6f80','#4a7d8e'][(i+j)%2],1.1+i*.62,6.87+j*.46,Z+.6,.58,.42,.8,.03),.3); box(g,'#efe4cc',1.1+i*.62,6.92+j*.46,Z+1.01,.32,.12,.01); } for (let i=0; i<8; i++) S(box(g,['#a5432f','#33606b','#d59b3c','#e6d3a6'][i%4],6.95+i*.24,7.22-.05*(i%3),Z+.55,.2,1.2-.1*(i%3),.7),.2);
});
// Bureaulamp: voet, twee armen en een kap; bol is het lampje zelf.
export const lamp=()=>bake((g,{ box,disc,rod,ball })=>{ const S=shine; S(disc(g,'#c8493a',0,.07,0,.52,.14,.48,34),.4); S(rod(g,SILVER,[0,.1,0],[-.55,2.55,-.1],.045),.8); S(ball(g,'#8d929a',-.55,2.55,-.1,.10),.7); S(rod(g,SILVER,[-.55,2.55,-.1],[.95,4.05,.35],.045),.8); S(ball(g,'#8d929a',.95,4.05,.35,.09),.7); });
export const shade=()=>{ const g=new THREE.LatheGeometry([[.13,.42],[.19,.40],[.24,.22],[.62,-.28],[.66,-.36],[.63,-.36],[.58,-.26],[.20,.20],[0,.24]].map(p=>new THREE.Vector2(...p)),36); return join([[g,'#c8493a',{ gloss:.45 }],[new THREE.CylinderGeometry(.12,.14,.2,20).translate(0,.5,0),'#a83a2e',{ gloss:.4 }]]); };
export const cords=()=>join([[wire([[.9,.4,-1.4],[1.6,.06,-1.9],[2.2,.05,-2.4],[2.6,.4,-2.6]],.05,8,30),'#1b1c22',{ gloss:.3 }],[wire([[-4.2,.5,-1.2],[-3.4,.05,-1.0],[-2.7,.05,-1.6],[-1.4,.7,-1.4]],.04,8,30),'#a5432f',{ gloss:.3 }]]);
