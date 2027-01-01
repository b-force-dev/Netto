/* Het langste woord: een oude bibliotheek bij lamplicht. In het open woordenboek staat een trefwoord met precies zoveel letters als de gok.
   Past het niet op de bladzijde, dan vouwt het papier verder uit: over de lange leestafel heen en terug, over de rand naar de vloer, en daar in brede lussen
   verder tot de hele zaal vol ligt. De strook blijft overal liggen; niets zweeft.
   Het woord is onzin en gaat eindeloos door; nergens staat hoeveel letters het echte woord heeft. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { bake, shine } from '../craft.js';
import { join, noise } from '../clay.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { slow } from '../slow.js';
import { smooth, follow } from './diorama.js';
import { tamed } from './flow.js';
import { paint } from './viewpoint.js';
import { closein } from './closein.js';

const tau=Math.PI*2, mix=(a,b,k)=>a+(b-a)*k, FLOOR=-7.6, END=60, WALL=24, HALL=92, WIDE=.66, SIZE=.60, EXACT=7000, MOST=12000;
const PAGE={ w:3.1,d:4.4 }, LINE=-.95; // halve breedte en diepte van het boek; de regel van het trefwoord
const page=x=>{ const k=clamp(Math.abs(x)/PAGE.w); return .16+.30*Math.sin(Math.PI*Math.min(1,k*.84+.07))**.8*(1-.45*k); };

/* ---------- het woord ---------- */
const SYL='flib,ber,wump,o,lin,gle,snor,ti,quib,ble,zan,der,fip,po,doo,dle,crin,kle,mum,bo,wig,gle,plon,ket,spro,ving,tum,ble,nim,ra,gol,ly,bram,ble,tif,fin,yop,per,squi,zzle,hob,nob,jel,ly,var,noo'.split(',');
const ABC='abcdefghijklmnopqrstuvwxyz', WORD=(()=>{ let s='flibberwumpolingle'; for (let i=0;s.length<MOST;i++) s+=SYL[Math.floor(rnd(i*3.7+2)*SYL.length)]; return s; })();
let sheet; const letters=()=>{ if (sheet) return sheet; const S=128, wide=[], map=paint(S*8,S*4,c=>{ c.clearRect(0,0,S*8,S*4); c.textAlign='center'; c.textBaseline='alphabetic'; c.font='700 104px Georgia, "Times New Roman", serif'; c.fillStyle='#fff'; [...ABC].forEach((l,i)=>{ wide.push(c.measureText(l).width/S+.05); c.fillText(l,(i%8+.5)*S,((i>>3)+.72)*S); }); }); return sheet={ map,wide }; };

/* ---------- de weg van de strook ----------
   Om de halve letter een punt met richting (T) en bovenkant van de tekst (U); papier en letters lezen dezelfde lijst. */
const road=slow(function* () {
  const pts=[], add=(x,y,z,ux,uy,uz)=>pts.push([x,y,z,ux,uy,uz]);
  for (let x=.42;x<PAGE.w;x+=.1) add(x,page(x)+.012,LINE,0,0,-1);
  // Plat liggend: de bovenkant van de letters wijst altijd links van de looprichting.
  let y=0; const wave=(x,z)=>.03*(1+Math.sin(x*1.3+z*.9)), flat=(x,z,dx,dz)=>{ const l=Math.hypot(dx,dz)||1; add(x,y+wave(x,z),z,dz/l,0,-dx/l); };
  const straight=(x0,z0,x1,z1,bow=0)=>{ const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/.3), L=Math.hypot(x1-x0,z1-z0), nx=-(z1-z0)/L, nz=(x1-x0)/L; for (let i=1;i<=n;i++) { const u=i/n, s=bow*Math.sin(u*tau), d=bow*tau*Math.cos(u*tau)/L; flat(x0+(x1-x0)*u+nx*s,z0+(z1-z0)*u+nz*s,(x1-x0)/L+nx*d,(z1-z0)/L+nz*d); } };
  const turn=(cx,cz,r,a,b,sx=1)=>{ const n=Math.max(5,Math.ceil(Math.abs(b-a)*r/.16)); for (let i=1;i<=n;i++) { const q=a+(b-a)*i/n, d=Math.sign(b-a); flat(cx+Math.cos(q)*r*sx,cz+Math.sin(q)*r,-Math.sin(q)*d*sx,Math.cos(q)*d); } };
  // Heen over de tafel, langs de lampen.
  y=.035; const A0=-.95, FAR=END-3.2; for (let x=PAGE.w;x<FAR;x+=.2) { const k=smooth(PAGE.w,PAGE.w+1.0,x), z=LINE+.45*Math.sin((x-3)*.16)*smooth(4,12,x)*smooth(FAR,FAR-8,x); add(x,mix(page(PAGE.w)+.012,y+wave(x,z),k),z,0,0,-1); }
  // Terug en weer heen, tot de tafel vol ligt; de laatste baan komt vlak bij de lezer over de rand.
  const LANES=[A0,1.0,2.7,4.4], NEAR=5.6; for (let i=1;i<LANES.length;i++) { const back=i%2, r=(LANES[i]-LANES[i-1])/2, c=(LANES[i]+LANES[i-1])/2; turn(back?FAR:NEAR,c,r,back?-Math.PI/2:-Math.PI/2,back?Math.PI/2:-Math.PI*1.5); straight(back?FAR:NEAR,LANES[i],back?NEAR:FAR,LANES[i],.22); if (i===LANES.length-1&&back) turn(NEAR,LANES[i]+.9,.9,-Math.PI/2,-Math.PI); }
  // Over de zijkant van de tafel naar beneden en plat de vloer op.
  const DROP=NEAR-.9, EDGE=6.62; straight(DROP,LANES.at(-1)+.9,DROP,EDGE-.3); for (let i=1;i<=6;i++) { const a=i/6*Math.PI/2; add(DROP,y-.34*(1-Math.cos(a))+.03,EDGE-.3+.38*Math.sin(a),1,0,0); } for (let h=-.5;h>FLOOR+1.3;h-=.3) add(DROP,h,EDGE+.10+.10*Math.sin(h*1.3),1,0,0); for (let i=1;i<=8;i++) { const a=i/8*Math.PI/2; add(DROP,FLOOR+.05+1.3*(1-Math.sin(a)),EDGE+.10+1.3*(1-Math.cos(a)),1,0,0); }
  yield;
  /* Brede lussen dwars over de vloer. Van de tafel af staat de tekst rechtop voor wie vanaf het boek de zaal in kijkt. Eerst rechts van de tafel,
     van dichtbij naar ver weg; dan onder het raam langs en links weer terug. Daarna nog lagen eroverheen, telkens een beetje gedraaid. */
  const PITCH=1.06, serp=(x0,x1,za,zb,dir,sway)=>{ const r=PITCH/2, n=Math.floor(Math.abs(x1-x0)/PITCH), e=Math.sign(x1-x0); let x=x0, out=dir; for (let i=0;i<n;i++) { const p=out>0?za:zb, q=out>0?zb:za, s=Math.sign(q-p); straight(x,p+s*r,x,q-s*r,sway*Math.sin(i*1.7)); if (i<n-1) turn(x+e*r,q-s*r,r,e>0?Math.PI:0,e>0?Math.PI-Math.PI*s:Math.PI*s); x+=e*PITCH; out=-out; } return [x-e*PITCH,out]; };
  const go=(x,z)=>{ const q=pts.at(-1); if (Math.hypot(x-q[0],z-q[2])>.05) straight(q[0],q[2],x,z); };
  for (let lap=0;lap<3;lap++) {
    const h=FLOOR+.05+.10*lap, o=.5*lap, x0=DROP+.3*lap, x1=HALL-6-o, near=7.6+o, far=18-.6*o, sway=.10+.16*lap, r=PITCH/2; y=h; if (lap) go(x0,near+r);
    const [a,d]=serp(x0,x1,near,far,1,sway), z=d>0?near+r:far-r; y=h+.05; go(HALL-4,z); go(HALL-4,-near); go(x1,-near-r); y=h; serp(x1,-8+o,-near,-far,1,sway); y=h+.06; if (lap<2) { go(-12-lap,pts.at(-1)[2]); go(-12-lap,near); } yield; }
  // Afstand langs de strook, en daarop de plek van elke letter.
  const at=[0]; for (let i=1;i<pts.length;i++) at.push(at[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1],pts[i][2]-pts[i-1][2]));
  const total=at.at(-1), { wide }=letters(), T=V(), U=V(), N=V(), p=V(), spots=[], frame=(s,from)=>{ let i=from; while (i<at.length-2&&at[i+1]<s) i++; const k=clamp((s-at[i])/(at[i+1]-at[i]||1)), a=pts[i], b=pts[i+1]; p.set(mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)); T.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(); U.set(mix(a[3],b[3],k),mix(a[4],b[4],k),mix(a[5],b[5],k)); U.addScaledVector(T,-U.dot(T)).normalize(); N.crossVectors(T,U); return i; };
  const mats=new Float32Array(MOST*16), glyph=new Float32Array(MOST), stop=new Float32Array(MOST), M=new THREE.Matrix4(); let s=.10, i=0, count=0;
  for (let n=0;n<MOST;n++) { const g=ABC.indexOf(WORD[n]), w=wide[g]*SIZE; if (s+w>total-1) break; i=frame(s+w/2,i); M.makeBasis(T,U,N).scale(V(SIZE,SIZE,1)).setPosition(p.x+N.x*.012,p.y+N.y*.012,p.z+N.z*.012); mats.set(M.elements,n*16); glyph[n]=g; s+=w; stop[n]=s; spots.push([p.x,p.y,p.z]); count=n+1; if (n%1500===1499) yield; }
  // Het papier zelf.
  const pos=[], nor=[], uv=[], idx=[], along=[]; const edge=PAGE.w-.42-.05; i=0; let row=0; for (let d=edge;d<total-.2;d+=d<120?.16:.55) { i=frame(d,i); for (const q of [-1,1]) { pos.push(p.x+U.x*q*WIDE/2,p.y+U.y*q*WIDE/2,p.z+U.z*q*WIDE/2); nor.push(N.x,N.y,N.z); uv.push(d*.3,q*.5+.5); } along.push(d); if (row) { const a=row*2; idx.push(a-2,a,a-1,a-1,a,a+1); } row++; }
  yield; const g=new THREE.BufferGeometry(); for (const [n,l,q] of [['position',pos,3],['normal',nor,3],['uv',uv,2]]) g.setAttribute(n,new THREE.Float32BufferAttribute(l,q)); g.setIndex(idx);
  return { mats,glyph,stop,spots,count,paper:g,along,edge,frame:d=>{ let lo=0, hi=at.length-2; while (lo<hi) { const m=lo+hi+1>>1; if (at[m]<=d) lo=m; else hi=m-1; } frame(d,lo); return { p,T,U,N }; } };
});

/* ---------- plaatjes ---------- */
const leafPage=side=>paint(512,740,(c,w,h)=>{ c.fillStyle='#f2e2bb'; c.fillRect(0,0,w,h); for (let i=0;i<1500;i++) { c.fillStyle=`rgba(130,86,34,${.07*rnd(i)})`; c.fillRect(rnd(i*3)*w,rnd(i*5)*h,1+3*rnd(i*7),1.4); }
  // Twee kolommen met onleesbare regels; op de rechterbladzijde blijft een brede band open voor het trefwoord.
  const row=(y,x0,k)=>{ const head=rnd(y*7+k*31+side)>.74, end=rnd(y*3+k)>.86?70+90*rnd(y):196; let x=x0+(head?0:11); while (x<x0+end) { const l=5+19*rnd(x*3+y*11), dark=head&&x<x0+40; c.fillStyle=dark?'#3a2817':`rgba(74,52,32,${.50+.2*rnd(x+y)})`; for (let q=0;q<l;q+=3.4) c.fillRect(x+q,y+(rnd(x+q+y)-.5)*1.4,2.5,dark?6:3.6+2*rnd(q+x)); x+=l+5; } };
  const skip=side>0?[178,276]:[430,628]; for (let k=0;k<2;k++) for (let y=62;y<690;y+=11.5) if (side>0?(y<skip[0]||y>skip[1]):!(k===0&&y>skip[0]&&y<skip[1])) row(y,44+k*222,k);
  c.fillStyle='#5a4128'; c.fillRect(44,42,424,1.6); c.fillRect(254.5,58,1.2,side>0?skip[0]-62:634); if (side>0) c.fillRect(254.5,skip[1]+6,1.2,410);
  if (side<0) { // een gravure van een slak
    c.save(); c.translate(142,560); c.strokeStyle='#4a3320'; c.lineWidth=2; c.strokeRect(-98,-122,196,186); c.fillStyle='rgba(120,84,44,.13)'; c.fillRect(-98,-122,196,186); c.lineWidth=3; c.beginPath(); c.moveTo(-86,42); c.quadraticCurveTo(-30,30,10,34); c.quadraticCurveTo(62,36,74,-14); c.quadraticCurveTo(80,-34,64,-34); c.quadraticCurveTo(48,-30,44,2); c.stroke(); for (const d of [0,12]) { c.beginPath(); c.moveTo(66+d*.5,-32); c.quadraticCurveTo(70+d,-56,80+d,-66); c.stroke(); } c.beginPath(); for (let a=0;a<tau*3.1;a+=.12) { const r=4+a*2.75; c.lineTo(-10+r*Math.cos(a),-14+r*Math.sin(a)); } c.stroke(); c.lineWidth=.9; for (let a=0;a<tau*3;a+=.17) { const r=6+a*2.75; c.beginPath(); c.moveTo(-10+r*Math.cos(a),-14+r*Math.sin(a)); c.lineTo(-10+(r+9)*Math.cos(a+.18),-14+(r+9)*Math.sin(a+.18)); c.stroke(); } for (let x=-90;x<92;x+=7) { c.beginPath(); c.moveTo(x,50+3*rnd(x)); c.lineTo(x+9,58); c.stroke(); } c.restore(); }
  const g=c.createLinearGradient(side<0?w:0,0,side<0?w-190:190,0); g.addColorStop(0,'rgba(72,38,12,.72)'); g.addColorStop(.3,'rgba(96,56,20,.26)'); g.addColorStop(1,'rgba(120,80,30,0)'); c.fillStyle=g; c.fillRect(0,0,w,h); const e=c.createLinearGradient(0,0,0,h); e.addColorStop(0,'rgba(130,80,30,.30)'); e.addColorStop(.08,'rgba(0,0,0,0)'); e.addColorStop(.92,'rgba(0,0,0,0)'); e.addColorStop(1,'rgba(130,80,30,.30)'); c.fillStyle=e; c.fillRect(0,0,w,h); });
const mahogany=()=>paint(512,256,(c,w,h)=>{ c.fillStyle='#6a2f18'; c.fillRect(0,0,w,h); for (let i=0;i<230;i++) { const y=rnd(i)*h; c.strokeStyle=rnd(i*3)>.42?`rgba(38,10,4,${.06+.20*rnd(i*5)})`:`rgba(208,112,58,${.04+.13*rnd(i*5)})`; c.lineWidth=.6+2.4*rnd(i*7); c.beginPath(); for (let x=0;x<=w;x+=32) { const yy=y+5*Math.sin(x/w*tau+i*.3)+2*Math.sin(x/w*tau*2+i); x?c.lineTo(x,yy):c.moveTo(x,yy); } c.stroke(); } },{ repeat:[5,1] });
const SPINES=['#7a2a22','#2f4a3a','#8a6230','#33425e','#5a2f3c','#a5803f','#3d2a20','#6d3a24','#244640','#74512c','#8c3a2c','#4a4a2c'];
const shelves=()=>paint(512,512,(c,w,h)=>{ c.fillStyle='#170b06'; c.fillRect(0,0,w,h); const n=4, s=h/n; for (let j=0;j<n;j++) { for (let x=0,i=0;x<w;i++) { const q=rnd(i*3+j*41), b=9+15*q, H=s*(.66+.20*rnd(i*7+j*13)), y=j*s+s-9-H, g=c.createLinearGradient(x,0,x+b,0), col=new THREE.Color(SPINES[Math.floor(rnd(i*5+j*17)*12)]); const tone=v=>'#'+col.clone().multiplyScalar(v).getHexString(); g.addColorStop(0,tone(.45)); g.addColorStop(.4,tone(1.35)); g.addColorStop(1,tone(.35)); c.fillStyle=g; c.fillRect(x,y,b-1,H); c.fillStyle='rgba(226,176,84,.72)'; for (const k of [.12,.17,.70,.84]) if (rnd(i+k*50+j)>.3) c.fillRect(x+1,y+H*k,b-3,1.6); if (rnd(i*9+j)>.5) { c.fillStyle='rgba(20,8,4,.7)'; c.fillRect(x+2,y+H*.24,b-5,H*.15); } x+=b; } const g=c.createLinearGradient(0,j*s,0,j*s+s); g.addColorStop(0,'rgba(8,3,1,.86)'); g.addColorStop(.34,'rgba(8,3,1,.12)'); g.addColorStop(1,'rgba(8,3,1,.12)'); c.fillStyle=g; c.fillRect(0,j*s,w,s); c.fillStyle='#7c4322'; c.fillRect(0,j*s+s-9,w,9); c.fillStyle='rgba(255,190,110,.35)'; c.fillRect(0,j*s+s-9,w,1.6); } });
const night=()=>paint(256,512,(c,w,h)=>{ const g=c.createLinearGradient(0,0,0,h); g.addColorStop(0,'#122a66'); g.addColorStop(.6,'#3f6fb8'); g.addColorStop(1,'#9fc2ea'); c.fillStyle=g; c.fillRect(0,0,w,h); for (let i=0;i<60;i++) { c.fillStyle=`rgba(255,255,255,${.3+.6*rnd(i)})`; c.fillRect(rnd(i*3)*w,rnd(i*5)*h*.6,1.8,1.8); } const m=c.createRadialGradient(168,150,4,168,150,110); m.addColorStop(0,'#fffbe6'); m.addColorStop(.22,'#fff6d0'); m.addColorStop(.25,'rgba(200,222,255,.5)'); m.addColorStop(1,'rgba(150,190,255,0)'); c.fillStyle=m; c.fillRect(0,0,w,h); c.fillStyle='#1c2f5e'; for (let i=0;i<8;i++) { const x=i*38-10, y=h-70-40*rnd(i*7); c.beginPath(); c.arc(x+20,y+20,30,0,7); c.fill(); c.fillRect(x-12,y+20,70,90); } c.strokeStyle='#1d110c'; c.lineWidth=7; for (const x of [64,128,192]) { c.beginPath(); c.moveTo(x,0); c.lineTo(x,h); c.stroke(); } c.lineWidth=5; for (let y=52;y<h;y+=56) { c.beginPath(); c.moveTo(0,y); c.lineTo(w,y); c.stroke(); } });

/* ---------- boek, lamp, zaal ---------- */
function book() {
  const L=[[bake((g,{ box,rod })=>{ shine(box(g,'#5c1f1a',0,.03,0,PAGE.w*2+.34,.10,PAGE.d+.30,.04),.45); shine(rod(g,'#481613',[0,.03,-PAGE.d/2-.12],[0,.03,PAGE.d/2+.12],.13),.45); for (const s of [-1,1]) for (const z of [-1,1]) shine(box(g,'#c99a45',s*(PAGE.w+.05),.035,z*(PAGE.d/2+.02),.34,.125,.34,.03),.85); for (let i=0;i<7;i++) for (const s of [-1,1]) box(g,i%2?'#cbb484':'#efdfb8',s*(PAGE.w/2+.02),.09+i*.021,0,PAGE.w-.05-i*.008,.021,PAGE.d-.03+i*.003); }),null]];
  const N=26; for (const s of [-1,1]) { const pos=[], idx=[]; for (const z of [PAGE.d/2,-PAGE.d/2]) { const b=pos.length/3; for (let i=0;i<=N;i++) { const x=s*PAGE.w*i/N; pos.push(x,page(x),z,x,.08,z); if (i<N) { const a=b+i*2; (s>0)===(z>0)?idx.push(a,a+1,a+2,a+1,a+3,a+2):idx.push(a,a+2,a+1,a+1,a+2,a+3); } } } const b=pos.length/3, x=s*PAGE.w; pos.push(x,page(x),-PAGE.d/2,x,.08,-PAGE.d/2,x,page(x),PAGE.d/2,x,.08,PAGE.d/2); s>0?idx.push(b,b+2,b+1,b+1,b+2,b+3):idx.push(b,b+1,b+2,b+1,b+3,b+2); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); L.push([g,'#e2cf9f']); }
  return join(L);
}
const sheetOf=s=>{ const N=28, pos=[], uv=[], idx=[]; for (let i=0;i<=N;i++) { const x=s*PAGE.w*i/N; for (const z of [-1,1]) { pos.push(x,page(x),z*PAGE.d/2); uv.push(s>0?i/N:1-i/N,z<0?1:0); } if (i<N) { const a=i*2; s>0?idx.push(a,a+1,a+2,a+1,a+3,a+2):idx.push(a,a+2,a+1,a+1,a+2,a+3); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
const lampFoot=()=>bake((g,{ lathe,curve,rod,ball })=>{ shine(lathe(g,'#c79a48',[[0,0],[.78,0],[.80,.08],[.70,.16],[.30,.22],[.12,.36],[.09,.6],[.14,.72],[.09,.84],[.08,2.9],[0,2.9]],32),.9); shine(rod(g,'#c79a48',[-1.25,3.35,0],[1.25,3.35,0],.045),.9); shine(curve(g,'#c79a48',[[0,2.85,0],[0,3.2,-.05],[0,3.62,0],[0,3.78,.1]],.055),.9); for (const s of [-1,1]) shine(ball(g,'#e0b860',s*1.32,3.35,0,.10),.9); shine(ball(g,'#e0b860',.42,2.9,.1,.05),.9); shine(rod(g,'#e0b860',[.42,2.95,.1],[.42,3.4,.1],.012),.9); });
function shade() { // half ronde groene kap, open aan de onderkant
  const pos=[], idx=[], N=20, M=12; for (let i=0;i<=N;i++) for (let j=0;j<=M;j++) { const x=(i/N-.5)*2, a=mix(-1.75,1.75,j/M), r=.66*Math.sqrt(1-.18*Math.abs(x)**6); pos.push(x*1.28,3.28+r*Math.cos(a)*.98,r*Math.sin(a)*1.12); if (i<N&&j<M) { const p=i*(M+1)+j, q=p+M+1; idx.push(p,p+1,q,p+1,q+1,q); } }
  for (const s of [-1,1]) { const b=pos.length/3; pos.push(s*1.28,3.28,0); for (let j=0;j<=M;j++) { const a=mix(-1.75,1.75,j/M), r=.66*Math.sqrt(.82); pos.push(s*1.28,3.28+r*Math.cos(a)*.98,r*Math.sin(a)*1.12); if (j<M) s>0?idx.push(b,b+j+2,b+j+1):idx.push(b,b+j+1,b+j+2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function hall() { // kasten met lijsten, een omloop met hek en een gewelf met ribben
  const W='#6b3519', D='#4a2110', G='#b98a40';
  return bake((g,{ box,rod,ball })=>{ for (const s of [-1,1]) { for (let x=-60;x<=HALL;x+=11.7) { box(g,W,x,7.6,s*(WALL-.5),1.0,30.4,1.5,.08); box(g,D,x,-6.6,s*(WALL-.7),1.5,2,2,.08); shine(box(g,G,x,20.4,s*(WALL-1.35),1.1,.5,.14,.04),.7); box(g,W,x,36,s*(WALL+2.6),1,26,1.4,.08); }
      box(g,W,16,22.8,s*(WALL-.4),154,1.2,3.0,.1); shine(box(g,G,16,22.3,s*(WALL-1.95),154,.16,.12),.7); box(g,D,16,-6.9,s*(WALL-.6),154,1.5,1.8,.08); shine(box(g,G,16,27.0,s*(WALL-1.7),154,.22,.34,.05),.8); for (let x=-60;x<HALL;x+=1.95) rod(g,G,[x,23.4,s*(WALL-1.7)],[x,27,s*(WALL-1.7)],.055); box(g,W,16,49.2,s*(WALL+2),154,1.4,2.4,.1); }
    for (let x=-60;x<=HALL;x+=11.7) for (let i=0;i<14;i++) { const a=i/14*Math.PI, b=(i+1)/14*Math.PI, p=q=>[x,49.5+20*Math.sin(q),-(WALL+3)*Math.cos(q)]; rod(g,W,p(a),p(b),.62); }
    // Een ladder op rails tegen de linkerkast.
    for (const d of [0,2.6]) rod(g,'#a8683a',[17+d,FLOOR,-WALL+7.2],[17+d,19.6,-WALL+1.4],.17); for (let i=0;i<15;i++) { const k=(i+.7)/15.4; rod(g,'#8f552c',[17,mix(FLOOR,19.6,k),mix(-WALL+7.2,-WALL+1.4,k)],[19.6,mix(FLOOR,19.6,k),mix(-WALL+7.2,-WALL+1.4,k)],.11); } });
}
const parts={ hall:slow(function* () { return hall(); }),book:slow(function* () { const b=book(); yield; return { b,l:sheetOf(-1),r:sheetOf(1),foot:lampFoot(),shade:shade() }; }) };

export function longWord(root,kit) {
  const { group,mesh }=kit, scene=root.parent, R=road(), B=parts.book(), all=group(root), skin=matte({ roughness:.72 }), both=o=>{ o.castShadow=o.receiveShadow=true; return o; };
  for (const o of scene.children) if (o.isLight) { o.visible=false; o.intensity=0; } scene.userData.shadows=THREE.PCFSoftShadowMap; scene.background=new THREE.Color('#1a0d0a'); scene.fog=new THREE.Fog('#2a1610',40,190);
  const LAMPS=[6.2,15.4,24.6,33.8,43,52.2], Z=-3.35;
  const hemi=new THREE.HemisphereLight('#ffcf98','#4a2414',.8), key=new THREE.SpotLight('#ffc680',150,34,1.16,.75,1.55), glow=new THREE.PointLight('#ffb45e',46,46,1.5), moon=new THREE.DirectionalLight('#7fa8ff',.36), up=new THREE.PointLight('#ffb870',0,150,.9); key.position.set(1.1,7.6,-3.4); key.target.position.set(.9,0,.5); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.bias=-.0006; key.shadow.normalBias=.02; key.shadow.radius=4; key.shadow.camera.near=1; key.shadow.camera.far=30; glow.position.set(24,4.6,Z+1.4); moon.position.set(60,26,4); up.position.set(-22,20,0); scene.add(hemi,key,key.target,glow,moon,up);

  // Leestafel met lampen; op het gelakte blad spiegelt elke lamp als een warme vlek.
  const wood=new THREE.MeshStandardMaterial({ map:mahogany(),roughness:.42 }), top=mesh(all,new THREE.BoxGeometry(END+11,.5,13),wood,(END-11)/2,-.25,0); top.receiveShadow=true;
  mesh(all,bake((g,{ box,lathe })=>{ shine(box(g,'#54230f',(END-11)/2,-.86,0,END+9.6,.8,11.8,.05),.4); shine(box(g,'#7c3d1e',(END-11)/2,-.22,6.52,END+11,.36,.12,.05),.6); for (let x=-9;x<END;x+=16.6) for (const z of [-5,5]) { const l=lathe(g,'#5d2812',[[0,FLOOR],[.55,FLOOR],[.6,FLOOR+.4],[.3,FLOOR+.9],[.62,FLOOR+3.4],[.35,FLOOR+5.4],[.6,FLOOR+5.8],[.6,-1],[0,-1]],14); l.position.set(x,0,z); } }),skin);
  const feet=new THREE.InstancedMesh(B.foot,matte({ roughness:.34 }),6), glass=new THREE.MeshStandardMaterial({ color:'#0f6a45',emissive:'#1c8a55',emissiveIntensity:.30,roughness:.16,side:THREE.DoubleSide }), hats=new THREE.InstancedMesh(B.shade,glass,6), O=new THREE.Object3D(); glass.onBeforeCompile=s=>{ s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.); vec3 nw=inverseTransformDirection(normal,viewMatrix); float band=smoothstep(.16,.0,abs(nw.y-.62-.10*nw.x)); outgoingLight+=gl_FrontFacing?vec3(.05,.30,.13)*(.25+1.1*pow(max(0.,-nw.y+.55),1.5))+vec3(.55,.80,.62)*band*.55+vec3(.08,.26,.14)*rim:vec3(1.5,1.12,.52);\n#include <opaque_fragment>'); };
  LAMPS.forEach((x,i)=>{ O.position.set(x,0,Z); O.rotation.set(0,0,0); O.updateMatrix(); feet.setMatrixAt(i,O.matrix); hats.setMatrixAt(i,O.matrix); }); feet.castShadow=false; for (const m of [feet,hats]) { m.frustumCulled=false; all.add(m); }
  const spot=glowTexture(), shineOn=(x,y,z,w,d,c,o)=>{ const m=mesh(all,new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:spot,color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,fog:false }),x,y,z); m.renderOrder=1; return m; };
  let pools; { const L=pools=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:spot,color:'#ff9f45',transparent:true,opacity:.32,blending:THREE.AdditiveBlending,depthWrite:false }),9); LAMPS.forEach((x,i)=>{ O.position.set(x,.012,Z+1.6); O.scale.set(15,1,11); O.updateMatrix(); L.setMatrixAt(i,O.matrix); }); [6,28,50].forEach((x,i)=>{ O.position.set(x,FLOOR+.03,-13); O.scale.set(34,1,18); O.updateMatrix(); L.setMatrixAt(6+i,O.matrix); }); O.scale.set(1,1,1); L.renderOrder=1; L.frustumCulled=false; all.add(L); }

  // Zaal: vloer met loper, kasten vol boeken, het raam aan het eind.
  mesh(all,new THREE.PlaneGeometry(156,54).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:paint(256,256,(c,w)=>{ for (let i=0;i<4;i++) for (let j=0;j<4;j++) for (let k=0;k<4;k++) { const q=rnd(i*13+j*7+k*3), t=(i+j)%2; c.fillStyle=`hsl(${18+q*8} ${44}% ${15+q*8}%)`; c.fillRect(i*64+(t?k*16:0),j*64+(t?0:k*16),t?15:63,t?63:15); } },{ repeat:[22,8] }),roughness:.5 }),15,FLOOR,0);
  mesh(all,new THREE.PlaneGeometry(150,20).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:paint(256,256,(c,w)=>{ c.fillStyle='#641a1c'; c.fillRect(0,0,w,w); c.strokeStyle='#c08a44'; c.lineWidth=5; for (const y of [14,242]) { c.beginPath(); c.moveTo(0,y); c.lineTo(w,y); c.stroke(); } c.lineWidth=2; for (const y of [26,230]) { c.beginPath(); c.moveTo(0,y); c.lineTo(w,y); c.stroke(); } c.fillStyle='#1f3346'; for (let i=0;i<4;i++) { c.save(); c.translate(32+i*64,128); c.rotate(.785); c.fillRect(-20,-20,40,40); c.fillStyle='#c08a44'; c.fillRect(-9,-9,18,18); c.fillStyle='#1f3346'; c.restore(); } },{ repeat:[11,1] }),roughness:1 }),14,FLOOR+.015,0);
  const rows=(w,h,x,y,z,ry,rx,ryy)=>{ const g=new THREE.PlaneGeometry(w,h), uv=g.attributes.uv; for (let i=0;i<4;i++) uv.setXY(i,uv.getX(i)*rx,uv.getY(i)*ryy); return g.rotateY(ry).translate(x,y,z); }, spines=new THREE.MeshStandardMaterial({ map:(m=>{ m.wrapS=m.wrapT=THREE.RepeatWrapping; return m; })(shelves()),roughness:.6,emissive:'#ffffff',emissiveIntensity:.13 }); spines.emissiveMap=spines.map;
  { const L=[]; for (const s of [-1,1]) L.push(rows(154,28.4,16,8,s*WALL,s>0?Math.PI:0,154/13.6,28.4/13.6),rows(154,25.4,16,36,s*(WALL+3),s>0?Math.PI:0,154/13.6,25.4/13.6)); for (const s of [-1,1]) L.push(rows(14.6,28.4,HALL,8,s*(WALL-7.3),-Math.PI/2,14.6/13.6,28.4/13.6)); const g=new THREE.BufferGeometry(); for (const [n,k] of [['position',3],['normal',3],['uv',2]]) g.setAttribute(n,new THREE.Float32BufferAttribute(L.flatMap(q=>[...q.attributes[n].array]),k)); g.setIndex(L.flatMap((q,i)=>[...q.index.array].map(v=>v+i*4))); mesh(all,g,spines); }
  mesh(all,parts.hall(),skin); { const v=new THREE.CylinderGeometry(20,20,156,36,1,true,0,Math.PI).rotateZ(Math.PI/2).rotateX(-Math.PI/2); v.scale(1,1,(WALL+3)/20).translate(15,49.5,0); mesh(all,v,new THREE.MeshStandardMaterial({ color:'#3c5548',roughness:.9,side:THREE.DoubleSide })); }
  mesh(all,new THREE.PlaneGeometry(56,90).rotateY(-Math.PI/2),new THREE.MeshStandardMaterial({ color:'#5b3a24',roughness:.9 }),HALL+.4,30,0);
  { const s=new THREE.Shape(); s.moveTo(-9,2); s.lineTo(9,2); s.lineTo(9,33); s.absarc(0,33,9,0,Math.PI); s.closePath(); const g=new THREE.ShapeGeometry(s,18), P=g.attributes.position, uv=g.attributes.uv; for (let i=0;i<P.count;i++) uv.setXY(i,P.getX(i)/18+.5,(P.getY(i)-2)/40); mesh(all,g.rotateY(-Math.PI/2),new THREE.MeshBasicMaterial({ map:night(),fog:false,color:'#d8e4ff' }),HALL-.2,0,0); const pts=[[9.4,2]]; pts.push([9.4,33]); for (let i=1;i<=16;i++) { const a=i/16*Math.PI; pts.push([9.4*Math.cos(a),33+9.4*Math.sin(a)]); } pts.push([-9.4,2]); const line=new THREE.CurvePath(); for (let i=1;i<pts.length;i++) line.add(new THREE.LineCurve3(V(HALL-.4,pts[i-1][1],pts[i-1][0]),V(HALL-.4,pts[i][1],pts[i][0]))); mesh(all,new THREE.TubeGeometry(line,70,.7,6),new THREE.MeshStandardMaterial({ color:'#7a4422' })); }
  const veil=new THREE.Sprite(new THREE.SpriteMaterial({ map:spot,color:'#5f8fe8',transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false,fog:false })); veil.position.set(HALL-6,24,0); veil.scale.set(62,74,1); all.add(veil);

  // Het woordenboek, met een vergrootglas op de linkerbladzijde.
  both(mesh(all,B.b,skin)); const leaf=s=>new THREE.MeshStandardMaterial({ map:leafPage(s),roughness:.92 }); both(mesh(all,B.l,leaf(-1))); both(mesh(all,B.r,leaf(1)));
  const loupe=group(all,-1.55,page(-1.55)+.10,.75); loupe.rotation.set(-.02,.62,.08); both(mesh(loupe,bake((g,{ rod,ball,group:sub })=>{ const r=sub(g); shine(r.add(new THREE.Mesh(new THREE.TorusGeometry(.62,.062,10,44).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({ color:'#d2a04a' }))).children[0],.95); shine(rod(g,'#d2a04a',[.62,0,0],[.92,0,0],.055),.95); shine(rod(g,'#2a1410',[.9,0,0],[2.1,0,0],.10),.7); shine(ball(g,'#d2a04a',2.1,0,0,.11),.95); }),matte({ roughness:.34 })));
  { const l=mesh(loupe,new THREE.SphereGeometry(.6,28,8,0,tau,0,.5).translate(0,-.50,0).scale(2.05,.9,2.05),new THREE.MeshStandardMaterial({ color:'#fff6e0',transparent:true,opacity:.16,roughness:.05,depthWrite:false })); l.renderOrder=3; }

  // De strook met het woord. Alles ligt al klaar; de gok bepaalt alleen hoeveel ervan te zien is.
  const cream=new THREE.MeshStandardMaterial({ map:paint(256,64,(c,w,h)=>{ c.fillStyle='#f4e5bf'; c.fillRect(0,0,w,h); for (let i=0;i<220;i++) { c.fillStyle=`rgba(130,86,34,${.09*rnd(i)})`; c.fillRect(rnd(i*3)*w,rnd(i*5)*h,4,1.4); } c.fillStyle='rgba(120,74,30,.34)'; c.fillRect(0,0,w,2.4); c.fillRect(0,h-2.4,w,2.4); },{ repeat:[1,1] }),roughness:.92,side:THREE.DoubleSide }), strip=both(mesh(all,R.paper,cream)); strip.frustumCulled=false;
  const quad=new THREE.PlaneGeometry(1,1).translate(0,.02,0); quad.setAttribute('glyph',new THREE.InstancedBufferAttribute(R.glyph,1)); const ink=new THREE.MeshStandardMaterial({ map:letters().map,color:'#24130c',alphaTest:.42,roughness:.85,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1 }); ink.onBeforeCompile=s=>{ s.vertexShader='attribute float glyph;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=(vec2(mod(glyph,8.),3.-floor(glyph/8.))+uv*.98+.01)/vec2(8.,4.);'); };
  const text=new THREE.InstancedMesh(quad,ink,MOST); text.instanceMatrix=new THREE.InstancedBufferAttribute(R.mats,16); text.count=0; text.frustumCulled=false; text.receiveShadow=true; all.add(text);
  // Het nog opgerolde eind loopt vooruit.
  const roll=group(all), curl=[]; for (let i=0;i<=52;i++) { const a=i/52*tau*2.6, r=.07+.030*a/2.6; curl.push([Math.cos(a)*r,Math.sin(a)*r]); } { const pos=[], idx=[]; curl.forEach(([x,y],i)=>{ for (const q of [-1,1]) pos.push(x,q*WIDE/2,y); if (i) { const a=i*2; idx.push(a-2,a-1,a,a-1,a+1,a); } }); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(pos.flatMap((_,i)=>i%3?[]:[.5,.5]),2)); g.setIndex(idx); g.computeVertexNormals(); both(mesh(roll,g,cream)); }

  const walk=follow(5); let want=0, seen=-1, first=true, n=0, count=0; const M=new THREE.Matrix4(), size=.27, box=[[-3.3,0,2.3],[3.3,0,2.3],[-3.3,.3,-2.3],[3.3,.3,-2.3]]; let track=[];
  function lay(v) {
    n=v; count=v?Math.min(R.count,Math.max(1,Math.round(tamed(v,EXACT,R.count)))):0; text.count=count; const end=count?R.stop[count-1]+.16:0, out=end>R.edge+.06; strip.visible=roll.visible=out;
    if (out) { let lo=0, hi=R.along.length-1; while (lo<hi) { const m=lo+hi+1>>1; if (R.along[m]<=end+.02) lo=m; else hi=m-1; } R.paper.setDrawRange(0,Math.max(1,lo)*6); const { p,T,U,N }=R.frame(R.along[lo]); M.makeBasis(T,U,N); roll.quaternion.setFromRotationMatrix(M); roll.position.copy(p).addScaledVector(N,size*.86); roll.children[0].rotation.y=-end/size; }
    track=[]; for (let i=0;i<count;i+=Math.max(1,Math.floor(count/60))) track.push(R.spots[i]); if (count) { const p=R.spots[count-1]; track.push([p[0]+.5,p[1]+.3,p[2]],p); }
    const big=smooth(150,2200,v); hemi.intensity=mix(.8,1.1,big); up.intensity=170*big; pools.material.opacity=mix(.32,.20,big); key.shadow.needsUpdate=true;
  }
  /* Hoe ver de camera van de tafel af staat als hij onder deze hoek alles in beeld heeft. Voorbij de kast kan hij niet:
     dan draait hij liever mee met de strook dan dat het eind buiten beeld valt. */
  const aside=({ points,turn,up,pad },wide,h)=>{ const C=Math.cos(up), b=[Math.sin(turn)*C,Math.sin(up),Math.cos(turn)*C], r=[Math.cos(turn),0,-Math.sin(turn)], u=[-Math.sin(turn)*Math.sin(up),C,-Math.cos(turn)*Math.sin(up)], W=wide*h*pad, H=h*pad, dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2]; let l=-1e9,m=-1e9,t=-1e9,o=-1e9;
    for (const p of points) { const x=dot(p,r), y=dot(p,u), z=dot(p,b); l=Math.max(l,x+W*z); m=Math.max(m,-x+W*z); t=Math.max(t,y+H*z); o=Math.max(o,-y+H*z); } return (l-m)/2*r[2]+(t-o)/2*u[2]+Math.max((l+m)/2/W,(t+o)/2/H)*b[2]; };
  const lead=closein(scene,(wide,h)=>{
    const far=smooth(20,220,n), hallway=smooth(560,760,n), lone=n&&n<7?1-smooth(1,7,n):0, narrow=smooth(.95,.45,wide), strip=smooth(.45,.25,wide);
    if (!n) return { points:[[-3.4,-.2,2.5],[3.2,0,2.2],[-2.2,.3,-2.3],[6.6,3.9,-3.4]],turn:mix(-1.20,-1.34,narrow),up:mix(.24,.27,narrow),pad:.96,rise:mix(.12,.30,strip) };
    const points=n<7?[[-.3,.2,1.2],[3.2,.2,1.2],[.2,.3,-2.2],[3.2,.3,-2.2]]:[...track,[-2.9,.1,2.2],[2.6,.2,2.1],[0,.3,-2.3],...(n>14?[[6.2,3.9,-3.4]]:[])];
    const goal={ points,turn:mix(mix(mix(-.42,-.60,far),-1.32,narrow*(1-lone)*.75),mix(-1.42,-1.47,hallway),Math.max(hallway,smooth(100,300,n),strip*far*.9+strip*.4*(1-lone)*(1-far))),up:mix(mix(mix(.62,.50,far),.34,far*.8),.42,hallway),pad:.93,min:3.2,rise:.35*strip*(1-hallway) };
    while (hallway<=.5&&goal.turn>-1.44&&aside(goal,wide,h)>19.5) goal.turn-=.01;
    return goal;
  },(P)=>{ P.x=Math.max(P.x,-56); P.y=clamp(P.y,.8,33); P.z=clamp(P.z,-20,20); });
  return {
    width:4,height:4,dir:[0,.4,1],look:[0,0,0],halo:'#ffb765',
    set(v) { want=v||0; walk.set(want); },
    update(t,dt) {
      if (first) { first=false; for (const o of scene.children) if (o.isSprite) o.visible=false; lead.step(1); } else lead.step(dt?1-Math.exp(-dt*6):1);
      const v=walk.step(dt); if (v!==seen) { seen=v; lay(v); }
      key.intensity=150*(1+.012*Math.sin(t*5.3)+.010*Math.sin(t*9.1)); veil.material.opacity=.34+.03*Math.sin(t*.4);
    },
  };
}
longWord.pieces=[road,parts.hall,parts.book];
