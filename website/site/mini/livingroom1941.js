/* De eerste betaalde televisiereclame, 1941: een Amerikaanse woonkamer op een winteravond, met het nieuwe toestel op het dressoir.
   Er ligt precies zoveel dollar als de gok, op ware grootte (alles staat in decimeters). Eén biljet, een rijtje, bundels van honderd naast het toestel;
   daarna vult het geld de kamer tot aan het plafond, en wat niet meer past ligt als berg buiten in de straat. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { bake, shine } from '../craft.js';
import { Clay, join, noise } from '../clay.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { slow } from '../slow.js';
import { surface } from './contour.js';
import { smooth, follow } from './diorama.js';
import { paint } from './viewpoint.js';
import { closein } from './closein.js';
import { TV, tvParts, tvSet } from './tvset.js';

const tau=Math.PI*2, mix=(a,b,k)=>a+(b-a)*k, BACK=-15, SIDE=20, HIGH=25, TOP=4.7, BIG=1.32, NW=1.56, ND=.663, NH=.12, PER=NW*ND*NH/100; // PER: kubieke decimeter per dollar
const WIN={ x0:7.2,x1:15.6,y0:9.4,y1:20.6 }, CHAIR=[12.6,3.4];

/* ---------- biljetten ----------
   Een algemeen dollarbiljet: krullen, een ovaal met een dollarteken en geen portret. */
const face=()=>paint(512,220,(x)=>{ const g=x.createLinearGradient(0,0,512,220); g.addColorStop(0,'#7fb870'); g.addColorStop(.5,'#b2d896'); g.addColorStop(1,'#78b06a'); x.fillStyle=g; x.fillRect(0,0,512,220); x.strokeStyle='#3f7a50'; x.lineWidth=7; x.strokeRect(14,14,484,192); x.lineWidth=2; x.strokeRect(25,25,462,170);
  x.globalAlpha=.5; x.lineWidth=1.6; for (let k=0;k<9;k++) { x.beginPath(); for (let i=0;i<=220;i++) { const a=i/220, px=30+a*452, py=110+Math.sin(a*tau*5+k*.7)*(26+k*5)*(1-.5*Math.cos(a*tau)); i?x.lineTo(px,py):x.moveTo(px,py); } x.stroke(); } x.globalAlpha=1;
  x.fillStyle='#e9f0d2'; x.beginPath(); x.ellipse(256,110,66,78,0,0,tau); x.fill(); x.lineWidth=6; x.stroke(); x.lineWidth=2; x.beginPath(); x.ellipse(256,110,56,68,0,0,tau); x.stroke(); x.fillStyle='#2f6b43'; x.textAlign='center'; x.textBaseline='middle'; x.font='bold 112px Georgia, serif'; x.fillText('$',256,116);
  for (const [px,py] of [[62,60],[450,60],[62,162],[450,162]]) { x.fillStyle='#2f6b43'; x.beginPath(); x.arc(px,py,27,0,tau); x.fill(); x.fillStyle='#eef2d8'; x.font='bold 36px Georgia, serif'; x.fillText('1',px,py+2); } });
// Een los biljet is iets dikker dan echt: dan zie je aan de rand van een stapel hoeveel er liggen.
const THICK=.115;
function noteGeo() { const g=new THREE.BoxGeometry(NW,THICK*.70,ND,8,1,1), p=g.attributes.position, n=g.attributes.normal, uv=g.attributes.uv; for (let i=0;i<p.count;i++) { const q=p.getX(i)/NW*2; if (Math.abs(n.getY(i))<.5) uv.setXY(i,.16,.91); p.setY(i,p.getY(i)+THICK*.35+.030*q*q); } g.computeVertexNormals(); return g; }
// Een stapel bundels is één doos; de shader tekent per bundel de rand van het papier en de papieren wikkel.
function stackSkin(map) {
  const m=new THREE.MeshStandardMaterial({ map,roughness:.86 }); m.onBeforeCompile=s=>{ s.vertexShader='varying vec3 vB, vF; varying float vK;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vF=abs(normal); vK=length(instanceMatrix[1].xyz)/${NH}; vB=vec3(position.x*${NW},position.y*vK,position.z*${ND});`);
    s.fragmentShader='varying vec3 vB, vF; varying float vK; float hs(float n){ return fract(sin(n*91.7)*4375.85); }\n'+s.fragmentShader.replace('#include <map_fragment>',`float strap=1.-smoothstep(.135,.15,abs(vB.x)); vec3 band=mix(vec3(.80,.70,.50),vec3(.10,.24,.44),step(.10,abs(vB.x))*step(abs(vB.x),.13));
      if (vF.y>.5) { diffuseColor.rgb*=mix(texture2D(map,vMapUv).rgb,band,strap); } else { float y=vB.y, id=floor(y+.0001), f=fract(y), w=fwidth(y), gap=(smoothstep(.0,.10+w,f)*smoothstep(1.,.90-w,f)); gap=mix(gap,.80,smoothstep(.35,1.1,w));
        float line=.90+.10*sin(f*62.)*(1.-smoothstep(.01,.05,w)); vec3 edge=vec3(.46,.62,.38)*(.84+.26*hs(id+floor(vB.x*0.)))*line; diffuseColor.rgb*=mix(edge,band*.92,vF.z>.5?strap:0.)*mix(.34,1.,gap); }`); };
  m.customProgramCacheKey=()=>'geldstapel'; return m;
}

// Vaste plek voor elk los biljet: nette stapels voor het toestel. Er komt steeds een stapel bij, en elk biljet gaat op de stapel die het nodig heeft.
const PLOTS=[[-.25,3.05],[1.60,2.95],[-2.10,2.98],[.65,2.10],[3.42,3.04],[-1.22,2.08],[-3.92,3.06],[2.52,2.12],[-3.06,2.10],[4.36,2.16],[-4.82,2.08],[5.14,3.02],[-5.64,3.02],[3.78,1.34],[-3.98,1.34],[5.48,1.36],[-5.68,1.34]], LOOSE=499, STREW=[];
// Recht voor het toestel blijven de stapels laag, zodat het scherm vrij blijft; opzij worden het torens.
{ const tall=PLOTS.map(()=>0), START=[0,1,3,6,10,15,21,28,36,45,56,70,86,104,124,146,170], most=PLOTS.map(([x])=>Math.abs(x)<3.5?20:Math.abs(x)<4?32:44), load=j=>tall[j]>=most[j]?1e9:tall[j]/Math.max(.8,1.25-.05*j); for (let i=0;i<LOOSE;i++) { let k=START.indexOf(i); if (k<0) { k=0; PLOTS.forEach((_,j)=>{ if (START[j]<=i&&load(j)<load(k)) k=j; }); } const [x,z]=PLOTS[k]; STREW.push([x+.12*(rnd(i*3)-.5),z+.08*(rnd(i*5)-.5),tall[k]++*THICK,(rnd(i*7+2)-.5)*.20+(rnd(k*9+4)-.5)*.24]); } }

/* ---------- plekken voor de bundels ----------
   Elke stapel heeft een begin (key), een bodem en een hoogste stand. Zo zit er bij elk bedrag precies het goede aantal bundels in de kamer. */
const piles=slow(function* () {
  const list=[]; for (const s of [-1,1]) for (let i=0;i<2;i++) for (let j=0;j<5;j++) { const x=s*(3.95+i*1.72), z=.55-j*.74; list.push({ x,z,y:TOP,key:(s>0?0:3)+i*4.5+j*3.1+rnd(i*7+j*3+s)*2,max:Math.floor((HIGH-TOP-.4)/NH) }); }
  for (let i=-12;i<=12;i++) for (let j=0;j<32;j++) {
    const x=i*1.60, z=BACK+.55+j*.72; if (Math.abs(x)>SIDE-.8||z>8.4) continue; let y=0, max=HIGH-.3; const ax=Math.abs(x);
    if (ax<7.6&&z>-3.4&&z<4.0) continue; // hier staat het dressoir
    const c=Math.hypot(x-CHAIR[0],z-CHAIR[1]); if (c<4.4) y=c<2.6?4.4:0; if (c>=2.6&&c<4.4) continue; if (Math.hypot(x+9.4,z+1.6)<3.4) continue;
    if (z>=4) max=Math.min(max,mix(3.6,24,smooth(5.4,15,ax))-(z-4)*.10); // vrij zicht op het toestel
    if (x>WIN.x0-2.2&&x<WIN.x1+1.2) max=Math.min(max,mix(8.6,6.4,smooth(BACK,6,z))); // en op het raam
    if (z<=-3.4&&ax<7.6) max=Math.min(max,mix(10,24.5,smooth(2,7,ax)));
    if (max-y<NH*2) continue; list.push({ x:x+.06*(rnd(i*3+j)-.5),z,y,key:26+Math.hypot(ax-7,(z-3)*.8)*1.5+18*noise(x*.22+5,2,z*.22)+3*rnd(i*13+j*5),max:Math.floor((max-y)/NH*(.93+.07*rnd(i+j*7))) });
  }
  yield; const room=list.reduce((n,q)=>n+q.max,0);
  return { list,room,fill(b,out) { b=Math.min(b,room); let lo=0, hi=2000; const at=(q,l)=>Math.max(0,Math.min(q.max,Math.floor(l-q.key))); for (let k=0;k<44;k++) { const m=(lo+hi)/2; let n=0; for (const q of list) n+=at(q,m); if (n<=b) lo=m; else hi=m; } let n=0; list.forEach((q,i)=>{ out[i]=at(q,lo); n+=out[i]; }); for (let i=0;n<b&&i<list.length*3;i++) { const q=i%list.length; if (out[q]<list[q].max&&(i>=list.length||out[q]>0||list[q].key<=lo+1)) { out[q]++; n++; } } return n; } };
});

/* ---------- plaatjes van de kamer ---------- */
const wallpaper=()=>paint(256,256,(c,w)=>{ c.fillStyle='#5f7a5c'; c.fillRect(0,0,w,w); for (let i=0;i<8;i++) { c.fillStyle=i%2?'rgba(255,240,200,.055)':'rgba(20,40,24,.06)'; c.fillRect(i*32,0,32,w); } const sprig=(x,y)=>{ c.save(); c.translate(x,y); c.strokeStyle='#a9b67f'; c.lineWidth=2; c.beginPath(); c.moveTo(0,40); c.bezierCurveTo(-12,18,12,2,0,-22); c.stroke(); for (let k=0;k<6;k++) { c.save(); c.translate(k%2?5:-5,30-k*9); c.rotate(k%2?.9:-.9); c.fillStyle=k%3?'#93a56c':'#b3bd84'; c.beginPath(); c.ellipse(0,-7,3.6,9,0,0,7); c.fill(); c.restore(); } for (let k=0;k<6;k++) { const a=k/6*tau; c.fillStyle='#e8cfa0'; c.beginPath(); c.arc(7.5*Math.cos(a),-28+7.5*Math.sin(a),5.4,0,7); c.fill(); } c.fillStyle='#c98a4a'; c.beginPath(); c.arc(0,-28,4.4,0,7); c.fill(); c.restore(); }; for (const [x,y] of [[64,64],[192,192],[64,320],[192,-64]]) sprig(x,y); },{ repeat:[5.4,2.6] });
const boards=()=>paint(512,512,(c,w)=>{ const n=8, s=w/n; for (let i=0;i<n;i++) for (let k=0;k<2;k++) { const q=rnd(i*7+k*3+1), x=((k*.5+rnd(i*5)*.8)%1)*w; c.fillStyle=`hsl(${22+q*7} ${48}% ${23+q*8}%)`; for (const o of [0,-w]) c.fillRect(x+o,i*s,w/2+2,s-1.5); for (let l=0;l<9;l++) { c.strokeStyle=`rgba(40,16,6,${.06+.14*rnd(l+i*3+k)})`; c.lineWidth=1+rnd(l); c.beginPath(); const y=i*s+rnd(l*3+i+k*9)*s; c.moveTo(x-w,y); c.bezierCurveTo(x-w*.6,y+3,x-w*.2,y-3,x+w/2,y); c.stroke(); } c.fillStyle='rgba(18,6,2,.8)'; for (const o of [0,-w]) c.fillRect(x+o,i*s,2,s); } c.fillStyle='rgba(18,6,2,.85)'; for (let i=0;i<=n;i++) c.fillRect(0,i*s-1.5,w,2); },{ repeat:[2.6,10.8] });
const carpet=()=>paint(512,340,(c,w,h)=>{ c.fillStyle='#7c2430'; c.fillRect(0,0,w,h); const frame=(d,col,t)=>{ c.strokeStyle=col; c.lineWidth=t; c.strokeRect(d,d,w-2*d,h-2*d); }; frame(10,'#e2c48c',5); frame(33,'#24364e',32); frame(54,'#e2c48c',3); for (let i=0;i<44;i++) { const t=i/44*2*(w+h-132), a=w-66, b=h-66; let x,y; if (t<a) [x,y]=[33+t,33]; else if (t<a+b) [x,y]=[w-33,33+t-a]; else if (t<2*a+b) [x,y]=[w-33-(t-a-b),h-33]; else [x,y]=[33,h-33-(t-2*a-b)]; c.fillStyle=i%2?'#d9a860':'#b8483e'; c.save(); c.translate(x,y); c.rotate(.785); c.fillRect(-6,-6,12,12); c.restore(); }
  c.save(); c.translate(w/2,h/2); for (const [r,col] of [[96,'#e2c48c'],[91,'#24364e'],[66,'#d9a860'],[60,'#8f2f38'],[34,'#e2c48c'],[27,'#24364e']]) { c.fillStyle=col; c.beginPath(); for (let i=0;i<=48;i++) { const a=i/48*tau, q=r*(1+.13*Math.cos(a*8)); c.lineTo(q*1.35*Math.cos(a),q*Math.sin(a)); } c.fill(); } c.restore(); for (let i=0;i<34;i++) { const x=78+rnd(i)*(w-156), y=74+rnd(i*3)*(h-148); if (Math.hypot((x-w/2)/1.35,y-h/2)<116) continue; c.fillStyle='#d9a860'; for (let k=0;k<5;k++) { const a=k/5*tau+i; c.beginPath(); c.arc(x+5*Math.cos(a),y+5*Math.sin(a),3.2,0,7); c.fill(); } } for (let y=0;y<h;y+=2) { c.fillStyle=`rgba(0,0,0,${.05+.05*(y%4)/2})`; c.fillRect(0,y,w,1); } });
const street=()=>paint(1024,512,(c,w,h)=>{ const g=c.createLinearGradient(0,0,0,h); g.addColorStop(0,'#0f1d52'); g.addColorStop(.55,'#33559f'); g.addColorStop(.8,'#7f9fd2'); g.addColorStop(1,'#93aedb'); c.fillStyle=g; c.fillRect(0,0,w,h); for (let i=0;i<120;i++) { c.fillStyle=`rgba(255,255,255,${.25+.6*rnd(i)})`; c.fillRect(rnd(i*3)*w,rnd(i*5)*h*.55,2,2); } const m=c.createRadialGradient(560,110,3,560,110,110); m.addColorStop(0,'#fffbe8'); m.addColorStop(.17,'#fff6d6'); m.addColorStop(.2,'rgba(200,220,255,.5)'); m.addColorStop(1,'rgba(150,190,255,0)'); c.fillStyle=m; c.fillRect(0,0,w,h);
  for (let i=0;i<10;i++) { const x=i*112-40+30*rnd(i), W=84+20*rnd(i*3), y=h-140-34*rnd(i*7); c.fillStyle=['#22335f','#2a3a68','#1d2c55'][i%3]; c.fillRect(x,y,W,200); c.beginPath(); c.moveTo(x-9,y); c.lineTo(x+W/2,y-46); c.lineTo(x+W+9,y); c.fill(); c.strokeStyle='#dfeaff'; c.lineWidth=7; c.beginPath(); c.moveTo(x-9,y); c.lineTo(x+W/2,y-46); c.lineTo(x+W+9,y); c.stroke(); for (let k=0;k<4;k++) { c.fillStyle=rnd(i*5+k)>.35?'#ffcf74':'#1a2850'; c.fillRect(x+14+(k%2)*(W-46),y+20+(k>>1)*44,18,25); } } });
const art=()=>paint(256,180,(c,w,h)=>{ const g=c.createLinearGradient(0,0,0,h); g.addColorStop(0,'#7fa6c4'); g.addColorStop(.6,'#f0d2a0'); c.fillStyle=g; c.fillRect(0,0,w,h); for (let k=0;k<4;k++) { c.fillStyle=['#8f9fa0','#7c9468','#a88f4a','#5f7a3c'][k]; c.beginPath(); c.moveTo(0,h); for (let x=0;x<=w;x+=8) c.lineTo(x,h*(.5+k*.13)-13*Math.sin(x*.02*(1+k*.4)+k*2)); c.lineTo(w,h); c.fill(); } c.fillStyle='#a8322c'; c.fillRect(150,98,34,24); c.fillStyle='#e9e2d2'; c.beginPath(); c.moveTo(146,98); c.lineTo(167,82); c.lineTo(188,98); c.fill(); });

/* ---------- meubels ---------- */
const chair=slow(function* () { // een zware clubfauteuil
  const c=new Clay('#7d2f2c',.16), dark='#6a2523'; c.slab([0,2.3,.1],[7.0,2.5,6.6],.55).slab([0,4.0,.55],[4.5,1.15,5.6],.50,{ c:'#8a3733',k:.05 }).slab([0,6.6,-2.55],[6.3,6.4,1.9],.85,{ rot:[-.16,0,0] }).slab([0,6.7,-1.75],[4.4,4.6,1.0],.5,{ rot:[-.16,0,0],c:'#8a3733',k:.06 });
  for (const s of [-1,1]) c.slab([s*2.95,3.9,.35],[1.55,3.6,6.4],.74,{ k:.12 }).ball([s*2.95,5.55,3.35],[.86,.86,.50],{ c:dark,k:.10 }); c.rough((x,y,z)=>.02*Math.sin(x*4+z*2)*Math.sin(y*3));
  const body=yield* c.sculpt({ cell:.235,box:[-4,.8,-4.4,4,10.6,4.3],shade:.9 }); const L=[[body,null,{ gloss:.12 }]]; for (const s of [-1,1]) for (const z of [-2.6,2.9]) L.push([new THREE.CylinderGeometry(.30,.20,1.1,12).translate(s*2.7,.55,z),'#3a1a0e',{ gloss:.6 }]); return join(L);
});
const LSHADE=[[1.10,16.9],[1.35,16.4],[1.75,15.3],[2.25,13.9],[2.55,12.9]];
const things=slow(function* () {
  const W='#6f3a1c', D='#4b220f', B='#d2a04a', out={};
  out.board=bake((g,{ box,ball,rod })=>{ // dressoir met ronde hoeken
    shine(box(g,W,0,TOP-.18,.35,14.2,.36,6.9,.17),.7); shine(box(g,W,0,2.55,.30,13.5,3.9,6.3,.45),.6); box(g,D,0,.42,.2,12.6,.7,5.6,.1); for (const x of [-4.4,0,4.4]) { shine(box(g,x?'#8a4c26':'#97582c',x,2.55,3.42,4.0,3.2,.12,.06),.7); shine(box(g,D,x,2.55,3.47,3.4,2.6,.05,.04),.5); shine(box(g,x?'#94552a':'#a0622f',x,2.55,3.50,3.2,2.4,.05,.04),.75); } for (const x of [-2.75,2.75,-1.2+2.4,-1.2]) { shine(rod(g,B,[x,2.1,3.66],[x,3.0,3.66],.055),.95); for (const y of [2.1,3.0]) shine(ball(g,B,x,y,3.60,.09),.95); } }); yield;
  out.lamp=bake((g,{ lathe,ball,rod })=>{ shine(lathe(g,B,[[0,0],[1.5,0],[1.55,.14],[1.3,.32],[.5,.5],[.24,.8],[.16,1.4],[.16,6.6],[.28,6.8],[.28,7.1],[.14,7.3],[.12,12.4],[.22,12.6],[.10,12.8],[.10,14.2],[0,14.2]],32),.9); shine(ball(g,B,0,17.25,0,.16),.95); shine(rod(g,B,[.55,12.9,0],[.55,11.5,0],.018),.9); shine(ball(g,B,.55,11.45,0,.08),.9); });
  out.shade=(()=>{ const g=new THREE.LatheGeometry(LSHADE.map(p=>new THREE.Vector2(...p)).reverse(),72), P=g.attributes.position; for (let i=0;i<P.count;i++) { const a=Math.atan2(P.getX(i),P.getZ(i)), k=1+.018*Math.cos(a*36); P.setX(i,P.getX(i)*k); P.setZ(i,P.getZ(i)*k); } g.computeVertexNormals(); return g; })();
  out.fringe=(()=>{ const L=[]; for (let i=0;i<84;i++) { const a=i/84*tau; L.push([new THREE.BoxGeometry(.085,.55+.05*rnd(i),.05).rotateY(a).translate(2.56*Math.sin(a),12.62,2.56*Math.cos(a)),i%2?'#e8b85c':'#cf9440']); } return join(L); })(); yield;
  out.drape=(()=>{ const L=[]; for (const s of [-1,1]) L.push([surface(40,16,(u,v)=>{ const wide=mix(3.3,2.3,Math.sin(Math.min(1,v*1.25)*Math.PI/2))+.7*smooth(.6,1,v), mid=(WIN.x0+WIN.x1)/2, edge=s*((WIN.x1-WIN.x0)/2+1.2), x=mid+edge-s*wide*u; return [x,22.6-v*22.2,BACK+.75+.30*Math.sin(u*tau*5.5+v*1.2)*(1-.25*v)]; },(u,v)=>new THREE.Color('#a8542c').multiplyScalar(.70+.38*Math.sin(u*tau*5.5+v*1.2)+.05).getHexString().replace(/^/,'#')),null]); return join(L); })();
  // Wand met een gat voor het raam, lambrisering, lijsten, kozijn en een schilderijlijst.
  out.trim=bake((g,{ box,rod,ball })=>{ const cream='#e6d6b2', mid=(WIN.x0+WIN.x1)/2, ww=WIN.x1-WIN.x0, wh=WIN.y1-WIN.y0; for (const x of [-SIDE,0,SIDE].slice(0,0)) box(g,cream,x,0,0,1,1,1); box(g,cream,0,.75,BACK+.12,SIDE*2,1.5,.24,.06); box(g,cream,0,6.9,BACK+.16,SIDE*2,.34,.34,.1); box(g,'#d6c49c',0,4.1,BACK+.04,SIDE*2,5.4,.08); for (let x=-18.6;x<20;x+=3.3) { for (const [dx,dy,w,h] of [[0,1.9,2.6,.12],[0,-1.9,2.6,.12],[1.3,0,.12,3.92],[-1.3,0,.12,3.92]]) box(g,cream,x+dx,4.1+dy,BACK+.12,w,h,.14,.03); }
    box(g,cream,0,HIGH-.5,BACK+.35,SIDE*2,1.0,.7,.2); for (const s of [-1,1]) { box(g,cream,s*(SIDE-.12),.75,70,.24,1.5,170,.06); box(g,cream,s*(SIDE-.16),6.9,70,.34,.34,170,.1); box(g,'#d6c49c',s*(SIDE-.04),4.1,70,.08,5.4,170); box(g,cream,s*(SIDE-.35),HIGH-.5,70,.7,1.0,170,.2); }
    for (const s of [-1,1]) box(g,cream,mid+s*(ww/2+.2),(WIN.y0+WIN.y1)/2,BACK+.1,.5,wh+.8,.6,.06); box(g,cream,mid,WIN.y1+.2,BACK+.1,ww+.9,.5,.6,.06); box(g,cream,mid,WIN.y0-.15,BACK+.35,ww+1.6,.34,1.2,.08); box(g,cream,mid,(WIN.y0+WIN.y1)/2,BACK-.05,ww,.34,.22,.03); for (const k of [-1,0,1]) box(g,cream,mid+k*ww/4,(WIN.y0+WIN.y1)/2,BACK-.08,.16,wh,.14); for (const k of [-1,1]) box(g,cream,mid,(WIN.y0+WIN.y1)/2+k*wh/4,BACK-.08,ww,.16,.14);
    shine(rod(g,B,[WIN.x0-2.2,22.8,BACK+.85],[WIN.x1+2.2,22.8,BACK+.85],.14),.9); for (const x of [WIN.x0-2.2,WIN.x1+2.2]) shine(ball(g,B,x,22.8,BACK+.85,.32),.9);
    for (const [dx,dy,w,h] of [[0,2.6,7.4,.5],[0,-2.6,7.4,.5],[3.45,0,.5,5.7],[-3.45,0,.5,5.7]]) shine(box(g,'#c08a3c',-4.4+dx,18.4+dy,BACK+.25,w,h,.4,.12),.8); }); yield;
  out.wall=(()=>{ const s=new THREE.Shape([[-SIDE,6.8],[SIDE,6.8],[SIDE,HIGH],[-SIDE,HIGH]].map(p=>new THREE.Vector2(...p))); s.holes.push(new THREE.Path([[WIN.x0,WIN.y0],[WIN.x0,WIN.y1],[WIN.x1,WIN.y1],[WIN.x1,WIN.y0]].map(p=>new THREE.Vector2(...p)))); const g=new THREE.ShapeGeometry(s).translate(0,0,BACK), P=g.attributes.position, uv=g.attributes.uv; for (let i=0;i<P.count;i++) uv.setXY(i,P.getX(i)/40+.5,P.getY(i)/20); return g; })();
  out.hill=(()=>{ const N=60, M=22, pos=[], uv=[], idx=[]; for (let j=0;j<=M;j++) for (let i=0;i<=N;i++) { const a=(i%N)/N*tau, f=j/M, x=Math.cos(a), z=Math.sin(a), r=f*(1+.14*(noise(x*1.7+3,1,z*1.7)-.5)), y=.45*(1-f)**1.08*(1+.26*(noise(x*r*3+3,4,z*r*3)-.5))-(j===M?.02:0); pos.push(x*r,y,z*r); uv.push(x*r*7,z*r*7); if (i<N&&j<M) { const p=j*(N+1)+i, q=p+N+1; idx.push(p,p+1,q,p+1,q+1,q); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  return out;
});

export function firstAd(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent, T=things(), P=piles(), all=group(root), skin=matte({ roughness:.72 }), both=o=>{ o.castShadow=o.receiveShadow=true; return o; }, std=o=>new THREE.MeshStandardMaterial(o);
  for (const o of scene.children) if (o.isLight) { o.visible=false; o.intensity=0; } scene.userData.shadows=THREE.PCFSoftShadowMap; scene.background=new THREE.Color('#1c1410'); scene.fog=null;
  // Licht: de schemerlamp links, een zachte lamp boven de lezer, het blauwe schijnsel van het scherm en de nacht door het raam.
  const hemi=new THREE.HemisphereLight('#ffdcae','#5a3320',.72), key=new THREE.SpotLight('#ffc47e',900,80,1.02,1,1.45), lamp=new THREE.PointLight('#ffae58',190,46,1.5), tube=new THREE.PointLight('#a9d8ff',26,16,1.6), moon=new THREE.DirectionalLight('#7ea6ff',.24); key.position.set(-11,21,19); key.target.position.set(1.5,4,-1); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.bias=-.0007; key.shadow.normalBias=.03; key.shadow.radius=5; key.shadow.camera.near=6; key.shadow.camera.far=60; lamp.position.set(item.signs?-8.8:-9.4,14.4,-1.2); tube.position.set(0,TOP+4.4,3.6); moon.position.set(12,16,-30); scene.add(hemi,key,key.target,lamp,tube,moon);

  // Kamer.
  const paper=std({ map:wallpaper(),roughness:.95 }), wall=mesh(all,T.wall,paper); wall.receiveShadow=true; for (const s of [-1,1]) { const g=new THREE.PlaneGeometry(170,18.2), uv=g.attributes.uv; for (let i=0;i<4;i++) uv.setX(i,uv.getX(i)*4.25); mesh(all,g.rotateY(-s*Math.PI/2),paper,s*SIDE,15.9,70); }
  mesh(all,new THREE.PlaneGeometry(SIDE*2,171).rotateX(-Math.PI/2),std({ map:boards(),roughness:.55 }),0,0,70).receiveShadow=true; mesh(all,new THREE.PlaneGeometry(SIDE*2,171).rotateX(Math.PI/2),std({ color:'#cdbb97',roughness:1 }),0,HIGH,70); both(mesh(all,T.trim,skin)).castShadow=false;
  const rug=mesh(all,new THREE.PlaneGeometry(26,17).rotateX(-Math.PI/2),std({ map:carpet(),roughness:1 }),1,.09,10); rug.receiveShadow=true;
  mesh(all,new THREE.PlaneGeometry(6.6,4.8),std({ map:art(),roughness:.7 }),-4.4,18.4,BACK+.28); mesh(all,T.drape,std({ vertexColors:true,side:THREE.DoubleSide,roughness:.88 })).receiveShadow=true;
  // Buiten: een besneeuwde straat onder de maan.
  mesh(all,new THREE.PlaneGeometry(620,310),new THREE.MeshBasicMaterial({ map:street() }),150,96,-430); mesh(all,new THREE.PlaneGeometry(700,420).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ color:'#9fb7e2' }),120,-12,-225);
  // Dressoir, toestel, lamp en stoel.
  both(mesh(all,T.board,matte({ roughness:.5 }))); const { set,time }=tvSet(all,kit,{ signs:item.signs }); set.scale.setScalar(BIG); set.position.set(0,TOP,-.9); set.rotation.y=.05;
  const LX=item.signs?-8.8:-9.4, stand=group(all,LX,0,-1.6); both(mesh(stand,T.lamp,matte({ roughness:.4 }))); const silk=std({ color:'#f0c98a',emissive:'#ff9a3c',emissiveIntensity:1,roughness:.9,side:THREE.DoubleSide }); silk.onBeforeCompile=s=>{ s.vertexShader='varying float vH;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvH=position.y;'); s.fragmentShader='varying float vH;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=.42+1.05*exp(-pow((vH-14.3)/1.5,2.));'); }; mesh(stand,T.shade,silk); mesh(stand,T.fringe,skin);
  const spot=glowTexture(), aura=(x,y,z,w,h,c,o)=>{ const q=new THREE.Sprite(new THREE.SpriteMaterial({ map:spot,color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false })); q.position.set(x,y,z); q.scale.set(w,h,1); q.renderOrder=4; all.add(q); return q; }; aura(LX,14.6,-3.6,22,20,'#ff9c48',.40); const shimmer=aura(0,TOP+4.2,2.2,11,8.4,'#8fc8ff',.13);
  const seat=group(all,CHAIR[0],0,CHAIR[1]); seat.rotation.y=-.92; both(mesh(seat,chair(),matte({ roughness:.86 })));

  // Geld.
  const map=face(), notes=new THREE.InstancedMesh(noteGeo(),std({ map,roughness:.85,side:THREE.DoubleSide }),LOOSE), stacks=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0),stackSkin(map),P.list.length), O=new THREE.Object3D(), tone=new THREE.Color(), high=new Int32Array(P.list.length); for (const m of [notes,stacks]) { both(m); m.count=0; m.frustumCulled=false; m.setColorAt(0,tone.set('#fff')); all.add(m); }
  const loose=paint(256,256,(c,w)=>{ c.fillStyle='#57684a'; c.fillRect(0,0,w,w); for (let i=0;i<230;i++) { const x=rnd(i)*w, y=rnd(i*3)*w; for (const ox of [-w,0,w]) for (const oy of [-w,0,w]) { if (Math.abs(x+ox-128)>150||Math.abs(y+oy-128)>150) continue; c.save(); c.translate(x+ox,y+oy); c.rotate(rnd(i*7)*3); c.fillStyle='rgba(20,32,16,.5)'; c.fillRect(-14,-5,30,13); c.fillStyle=['#cbd8b0','#dfe6c8','#b7c89c'][i%3]; c.fillRect(-15,-6.4,30,12.8); c.strokeStyle='#4a7f56'; c.lineWidth=1.3; c.strokeRect(-13,-4.8,26,9.6); c.beginPath(); c.ellipse(0,0,3.6,4.2,0,0,7); c.stroke(); c.restore(); } } }); loose.wrapS=loose.wrapT=THREE.RepeatWrapping;
  const hill=mesh(all,T.hill,std({ map:loose,roughness:.95,emissive:'#d6e0b8',emissiveIntensity:.62 })); hill.material.emissiveMap=loose; hill.visible=false;

  const walk=follow(6); let want=0, seen=-1, n=0, first=true, reach=0;
  function lay(v) {
    n=v; const d=v?Math.max(1,Math.round(v)):0, few=Math.min(d,LOOSE), b=Math.ceil((d-few)/100), room=P.room, rest=Math.max(0,b-room);
    // Losse biljetten liggen op stapels (hooguit 499, de rest komt erbij als bundels van honderd, zodat meer geld er nooit als minder uitziet); er komt er steeds een bij, en de rij is bij geen enkel getal precies vol.
    notes.count=few; for (let i=0;i<few;i++) { const [x,z,y,a]=STREW[i]; O.position.set(x,TOP+.005+y,z); O.rotation.set(0,a,0); O.scale.setScalar(1); O.updateMatrix(); notes.setMatrixAt(i,O.matrix); notes.setColorAt(i,tone.setScalar(.88+.12*rnd(i*3+1))); }
    P.fill(b,high); let c=0; reach=0; P.list.forEach((q,i)=>{ const h=high[i]; if (!h) return; O.position.set(q.x+(rnd(i+4)-.5)*.05,q.y+(q.y===0?.06:0),q.z+(rnd(i+9)-.5)*.04); O.rotation.set(0,(rnd(i+14)-.5)*.10,0); O.scale.set(NW,h*NH,ND); O.updateMatrix(); stacks.setMatrixAt(c,O.matrix); stacks.setColorAt(c++,tone.setScalar(.84+.16*rnd(i*3+1))); if (q.y===0||q.y>4.3&&q.y<4.5) reach=1; }); stacks.count=c;
    for (const m of [notes,stacks]) { m.instanceMatrix.needsUpdate=true; m.instanceColor.needsUpdate=true; }
    hill.visible=rest>0; if (rest) { const r=Math.cbrt(rest*100*PER/.49); hill.scale.setScalar(r); hill.position.set(62+.25*r,-12,-190-1.0*r); }
    hemi.intensity=.72+.5*smooth(3e5,8e6,v);
  }
  const lead=closein(scene,wide=>{
    const tall=smooth(1.05,.6,wide), strip=smooth(.45,.25,wide), full=smooth(3e4,6e5,n), near=n?1-smooth(9,90,n):0, b=n?0:1;
    if (!n) return { points:tall>.5?[[-mix(4.4,3.1,strip),3.1,3.4],[mix(4.4,3.1,strip),3.1,3.4],[0,13.0,-1.2]]:[[-10.4,4,-1.6],[7.4,4,3],[0,2.5,4],[-9.4,15.6,-1.6]],turn:-.20,up:.09,pad:.98 };
    const points=[[-3.4,TOP-.7,3.7],[3.4,TOP-.7,3.7],[-2.4,TOP+7.9,-1],[2.4,TOP+7.9,-1]]; const wideRow=n>=5?Math.min(6.9,2.3+.62*Math.sqrt(n)):0; if (wideRow) for (const s of [-1,1]) points.push([s*wideRow,TOP,3.4]);
    if (full) { const X=mix(6.4,strip>.5?4.6:tall>.5?10.5:18.2,full); points.push([-X,mix(TOP,1.0,full),mix(3,7,full)],[X,mix(TOP,1.0,full),mix(3,7,full)],[0,mix(TOP+8,strip>.5?14:23,full),-1]); if (tall>.5&&strip<.5) points.push([13.5*full,16*full+8*(1-full),mix(0,BACK,full)]); }
    return { points,turn:mix(mix(-.16,-.10,1-near),.02,full),up:mix(mix(.16,.20,1-near),.13,full),pad:.95 };
  },P2=>{ P2.y=clamp(P2.y,1,HIGH-.8); P2.x=clamp(P2.x,-SIDE+1,SIDE-1); });
  lay(0);
  return {
    width:4,height:4,dir:[0,.1,1],look:[0,0,0],halo:'#ffb765',
    set(v) { if (item.signs) return; want=v||0; walk.set(want); },
    update(t,dt) {
      if (first) { first=false; for (const o of scene.children) if (o.isSprite) o.visible=false; lead.step(1); } else lead.step(dt?1-Math.exp(-dt*6):1);
      time.value=t+.4; const v=walk.step(dt); if (v!==seen) { seen=v; lay(v); }
      const f=1+.05*Math.sin(t*7)*Math.sin(t*2.3); tube.intensity=26*f; shimmer.material.opacity=.13*f;
    },
  };
}
firstAd.pieces=[tvParts,chair,things,piles];
