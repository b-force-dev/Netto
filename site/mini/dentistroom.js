/* Een frisse tandartskamer in het ochtendlicht: mintgroene tegels, een raam op de tuin, een behandelstoel en een instrumententafel.
   Eén eenheid is ongeveer vier centimeter; de stoel en het raam staan verder weg en zijn iets kleiner. Het blad van de tafel ligt op y=0, de vloer op FLOOR. */
import * as THREE from 'three';
import { join, noise } from '../clay.js';
import { bake, baking, loft, shine } from '../craft.js';
import { slow } from '../slow.js';
import { clamp, rnd } from '../worlds.js';
import { paint } from './fruitquay.js';
import { tau } from './kit.js';
import { HEX } from './optics.js';

export const FLOOR=-10, WALL=-25, TOP=62;
const mix=(a,b,k)=>a+(b-a)*k, smooth=(a,b,x)=>{ const k=clamp((x-a)/(b-a)); return k*k*(3-2*k); };

/* ---------- tandjes ---------- */
// Een melkkies: afgeronde kroon met vier knobbeltjes en twee korte wortels. N punten rond, M ringen hoog.
const cream=(y,k=1)=>new THREE.Color('#eedbb9').lerp(new THREE.Color('#fff8e9'),smooth(-.20,.16,y)).multiplyScalar(k).toArray();
function molar(N,M,n) {
  const sq=x=>Math.sign(x)*Math.abs(x)**.64, rows=[]; for (let i=0; i<=M; i++) { const v=i/M, a=mix(-.42,.5,v)*Math.PI, r=Math.max(.03,Math.cos(a)**.46)*(1-.16*smooth(0,-.42,a/Math.PI)), y=.13+.28*Math.sin(a); rows.push(Array.from({ length:N },(_,j)=>{ const q=j/N*tau, top=smooth(.55,1,v), cusp=.12*top*(1-smooth(.90,1,v)*1.5)*(.5-.5*Math.cos(q*4)); return [.44*r*sq(Math.sin(q)),y+cusp,.37*r*sq(Math.cos(q))]; })); }
  const L=[[loft(rows,{ color:(x,y)=>cream(y) }),null,{ gloss:.5 }]];
  for (const s of [-1,1]) L.push([loft([0,.45,.8,1].slice(n<5?1:0).map(v=>{ const r=mix(.19,.055,v**1.3); return Array.from({ length:n },(_,j)=>{ const q=j/n*tau; return [s*(.215+.10*Math.sin(v*2.1))+Math.sin(q)*r,-.02-.80*v,-Math.cos(q)*r*1.25]; }); }),{ color:(x,y)=>cream(y) }),null,{ gloss:.4 }]);
  return join(L);
}
// Een snijtandje: een schepje met één wortel.
const incisor=(N,at)=>join([[loft(at.map(v=>{ const w=v<.45?mix(.07,.22,smooth(0,.45,v)):mix(.22,.35,smooth(.45,.85,v))*(1-.16*smooth(.93,1,v)), d=v<.45?mix(.07,.19,smooth(0,.45,v)):mix(.20,.055,smooth(.5,1,v)), y=mix(-.72,.42,v); return Array.from({ length:N },(_,j)=>{ const q=j/N*tau; return [Math.sin(q)*w,y,Math.cos(q)*d+.05*smooth(.4,1,v)]; }); }),{ color:(x,y)=>cream(y+.02) }),null,{ gloss:.5 }]]);
export const milkTeeth=()=>[[molar(20,11,10),incisor(14,[0,.12,.3,.45,.55,.68,.8,.9,.96,1])],[molar(12,6,5),incisor(8,[0,.25,.45,.62,.82,.95,1])],[molar(8,4,3),incisor(6,[0,.45,.7,.93,1])],[molar(6,3,3),incisor(5,[0,.45,.8,1])]];

/* ---------- de schaal ---------- */
export const RIM=.97, inDish=(X,Z)=>{ const x=X/3.18; return Math.hypot(x,(Z+.37-1.08*x*x)/(1.68*(1+.39*x*x))); };
export function kidney() {
  const P=[[.02,0],[.69,0],[.766,.019],[.803,.057],[.837,.154],[.905,.5],[.974,.842],[.992,.88],[1.021,.886],[1.035,.924],[1.028,.964],[1.006,.982],[.983,.973],[.958,.913],[.89,.52],[.822,.189],[.804,.127],[.764,.094],[.686,.08],[.4,.078],[.02,.078]];
  return loft(P.map(([r,h])=>Array.from({ length:96 },(_,j)=>{ const q=j/96*tau, x=Math.sin(q)*r; return [3.18*x,h,-1.68*r*Math.cos(q)*(1+.39*x*x)+1.08*x*x-.37]; })));
}
// Waar tandje i ligt: telkens de laagste plek van een paar gooien. Van het begin af liggen er ook losse naast, steeds iets meer, zodat de schaal nooit bij een bepaald aantal vol is.
export const MOST=1100, heap=slow(function* () {
  const most=MOST, C=.215, W=112, H=72, hf=new Float32Array(W*H), out=[], cell=(x,z)=>[Math.round(x/C+W/2),Math.round(z/C+H/2)]; let s=7; const R=()=>rnd(s++*1.37);
  const top=(x,z)=>{ const [a,b]=cell(x,z); let m=0; for (let j=-1; j<=1; j++) for (let i=-1; i<=1; i++) m=Math.max(m,hf[(b+j)*W+a+i]); return m; };
  let loose=0; for (let k=0; k<most; k++) { const lk=Math.log10(k+1), beside=k>5&&loose<k*(.10+.44*smooth(.4,3.3,lk)), ring=1.5+1.25*smooth(.8,3.2,lk); if (beside) loose++; let best=null, low=1e9; const spread=.25+.75*smooth(0,45,k), grown=smooth(45,420,k);
    for (let q=0; q<44; q++) { const wide=beside, x=(R()-.5)*(wide?15:5.4+9*grown)*(wide?1:spread), z=(R()-.5)*(wide?9.2:4.0+5*grown)*(wide?1:spread)-(wide?0:.1), r=inDish(x,z), y=top(x,z), on=Math.hypot(x/7.2,z/4.4)<1, inside=r<.73+.15*smooth(.15,.72,y)||y>.95&&on||grown>0&&r>1.17&&on; if (beside?r<1.17||r>ring||Math.hypot(x/7.2,z/4.4)>1:!inside) continue; const cost=y+(beside?.35*r+.35*R():.62*Math.hypot(x/1.35,z+.1)+(r<1?.45*r*r:0))+(k<60?.12*R():.05*R()); if (cost<low) { low=cost; best=[x,z,y]; } }
    if (!best) continue; const [x,z,y]=best, inside=inDish(x,z)<1, h=(inside?Math.max(y,.10):y)+.19, [a,b]=cell(x,z); out.push([x,h,z]); for (let j=-1; j<=1; j++) for (let i=-1; i<=1; i++) { const e=(b+j)*W+a+i; hf[e]=Math.max(hf[e],h+(i||j?i&&j?-.03:.075:.15)); } if (k%200===0) yield; }
  return out;
});

/* ---------- de kamer ---------- */
export const roomEnv=()=>{ const t=paint(512,256,(x,w,h)=>{ let g=x.createLinearGradient(0,0,0,h); for (const [k,c] of [[0,'#f4fbfa'],[.38,'#dcefec'],[.5,'#9fd2c8'],[.56,'#6fa9a2'],[.62,'#c9d5d0'],[1,'#8fa39f']]) g.addColorStop(k,c); x.fillStyle=g; x.fillRect(0,0,w,h); x.fillStyle='#ffffff'; for (const [a,b,c,d] of [[30,44,62,66],[100,44,34,66],[300,30,46,50],[410,60,26,60]]) x.fillRect(a,b,c,d); x.fillStyle='#4f7f7d'; x.fillRect(200,70,40,70); x.fillRect(360,84,30,60); }); t.mapping=THREE.EquirectangularReflectionMapping; return t; };
export const garden=()=>paint(256,320,(x,w,h)=>{ let g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#cdeffb'); g.addColorStop(.5,'#f3fdf6'); g.addColorStop(1,'#d8f0b4'); x.fillStyle=g; x.fillRect(0,0,w,h); for (let i=0; i<150; i++) { const y=h*(.46+.56*rnd(i*3)), r=14+30*rnd(i*7), X=w*rnd(i*5+1), q=x.createRadialGradient(X,y,0,X,y,r), c=['150,205,110','190,226,130','120,186,112','226,242,170'][i%4]; q.addColorStop(0,`rgba(${c},.75)`); q.addColorStop(1,`rgba(${c},0)`); x.fillStyle=q; x.fillRect(X-r,y-r,2*r,2*r); } });
export const tiling=()=>paint(256,256,(x,w,h)=>{ x.fillStyle='#f7fcfa'; x.fillRect(0,0,w,h); for (let j=0; j<4; j++) for (let i=-1; i<2; i++) { const X=(i+.5*(j%2))*128, k=rnd(i*3+j*7+9); x.fillStyle=`hsl(${164+6*k},${34+8*k}%,${84+3*k}%)`; x.beginPath(); x.roundRect(X+2,j*64+2,124,60,5); x.fill(); x.fillStyle='rgba(255,255,255,.28)'; x.fillRect(X+8,j*64+6,112,4); } },true);
export const planks=()=>paint(512,512,(x,w,h)=>{ for (let j=0; j<8; j++) for (let i=-1; i<2; i++) { const X=(i+.37*(j%3))*400, k=rnd(j*5+i+3); x.fillStyle=`hsl(${33+4*k},${40+8*k}%,${76+6*k}%)`; x.fillRect(X,j*64,398,62); for (let q=0; q<9; q++) { x.fillStyle=`rgba(150,105,60,${.05+.06*rnd(q+j)})`; x.fillRect(X+rnd(q*3+j)*200,j*64+4+rnd(q*7+j)*54,120+80*rnd(q),1.6); } } x.fillStyle='rgba(120,85,55,.35)'; for (let j=0; j<8; j++) x.fillRect(0,j*64+62,w,2); },true);
export const WINDOW=[-11,8.5,17,19];
const cushion=(w,h,d,pow=4)=>{ const rows=[]; for (let i=0; i<=14; i++) { const u=i/14*2-1, k=(1-Math.abs(u)**6)**(1/6)*.98+.02; rows.push(Array.from({ length:28 },(_,j)=>{ const q=j/28*tau, s=Math.sin(q), c=Math.cos(q), r=(Math.abs(s)**pow+Math.abs(c)**pow)**(-1/pow); return [w/2*s*r*k,-h/2*c*r*k,d/2*u]; })); } return loft(rows); };
export const room=slow(function* () {
  const [wx,wy,ww,wh]=WINDOW, g1=yield* baking((g,{ box,disc,rod,ball,curve,group })=>{ const S=shine, W='#f4faf7';
    // Achterwand rond het raam, plint, vensterbank en kozijn.
    const x0=wx-ww/2, x1=wx+ww/2, y0=wy-wh/2, y1=wy+wh/2, mid=y=>(y[0]+y[1])/2, slab=(a,b,c)=>box(g,c,mid(a),mid(b),WALL-.5,a[1]-a[0],b[1]-b[0],1);
    slab([-90,90],[y1,TOP],'#f8fdfb'); slab([-90,x0],[4,y1],'#eef7f3'); slab([x1,90],[4,y1],'#eef7f3'); box(g,'#fbfffd',0,FLOOR+.7,WALL+.12,180,1.4,.3);
    for (const [a,b] of [[-90,x0-.6],[x1+.6,90]]) S(box(g,'#fbfffd',(a+b)/2,4,WALL+.2,b-a,.5,.5),.3);
    for (const x of [x0,x1]) box(g,W,x,wy,WALL+.1,.8,wh+.8,.7); for (const y of [y0,y1]) box(g,W,wx,y,WALL+.1,ww+.8,.8,.7); box(g,W,wx,wy,WALL-.2,.45,wh,.4); box(g,W,wx,wy+3.6,WALL-.2,ww,.4,.4); S(box(g,'#fdfffe',wx,y0-.5,WALL+1.2,ww+3,.55,3,.12),.35);
    // De plant op de vensterbank.
    { const q=group(g,wx+5.4,y0-.2,WALL+1.4); S(disc(q,'#ff9f7a',0,1.15,0,1.15,2.3,.85,28),.3); disc(q,'#6b4a3a',0,2.22,0,1.02,.1,1.02,20); for (let i=0; i<17; i++) { const a=i*2.4, t=.35+.65*rnd(i*3), l=2.4+1.9*rnd(i*5), L=group(q,Math.sin(a)*.25,2.2,Math.cos(a)*.25); L.rotation.set(t,a,0,'YXZ'); rod(L,'#5d9a58',[0,0,0],[0,l,0],.06); const m=ball(L,['#4fa564','#6fbf6b','#3f9360'][i%3],0,l+.8,.05,.72,1.15,.10); S(m,.3); } }
    // Wit kastje met laden onder het raam.
    { const q=group(g,wx-1.5,FLOOR,WALL+3); S(box(q,'#fbfffd',0,3.9,0,12,6.6,4.6,.2),.3); S(box(q,'#dff2ec',0,7.35,0,12.5,.4,5,.12),.4); for (let i=0; i<3; i++) for (let j=0; j<2; j++) { S(box(q,'#f0faf6',(i-1)*3.9,2.4+j*3.05,2.34,3.6,2.8,.14,.06),.3); S(box(q,'#b9c9c8',(i-1)*3.9,3.3+j*3.05,2.55,1.3,.16,.16),.8); } for (const x of [-5,5]) for (const z of [-1.6,1.6]) disc(q,'#b9c9c8',x,.3,z,.3,.6,.3,12); }
  }); yield;
  const g2=yield* baking((g,{ box,disc,rod,ball,curve,group,mesh })=>{ const S=shine, M='#7fd0bd', part=(geo,c,x,y,z,rx=0,rz=0)=>{ const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({ color:c })); m.position.set(x,y,z); m.rotation.set(rx,0,rz); g.add(S(m,.35)); return m; };
    // De behandelstoel, half opzij: zitting, beensteun, rugleuning en hoofdkussen op een witte voet.
    part(cushion(5.4,1.5,6.4),M,0,0,0); part(cushion(5.0,1.3,7.2),M,0,-1.1,6.0,.30); part(cushion(5.2,1.4,9.0),M,0,2.9,-6.2,.72); part(cushion(3.2,1.2,2.6),'#98dccb',0,6.9,-10.0,.72); S(box(g,'#fbfffd',0,-1.35,-.6,4.4,1.3,8,.3),.4); for (const s of [-1,1]) { part(cushion(1.0,.7,5.0),'#fbfffd',s*3.3,1.9,-1.4); S(rod(g,'#c9d8d6',[s*3.3,1.7,-2.4],[s*2.5,-1.2,-2.0],.24),.7); }
    S(disc(g,'#fbfffd',0,-4.4,-.6,1.3,5.6,1.7,28),.4); S(disc(g,'#e8f4f0',0,-7.4,-.6,3.7,.7,4.0,36),.4);
    // De lamp aan een arm.
    S(rod(g,'#fbfffd',[-5.6,-7.6,-6],[-5.6,13,-6],.36),.5); S(disc(g,'#e8f4f0',-5.6,-7.5,-6,2.2,.5,2.4,28),.4); S(rod(g,'#fbfffd',[-5.6,13,-6],[.4,15.4,-4.4],.28),.5); S(rod(g,'#fbfffd',[.4,15.4,-4.4],[.6,12.4,-3.6],.22),.5); for (const [x,y,z] of [[-5.6,13,-6],[.4,15.4,-4.4]]) S(ball(g,'#98dccb',x,y,z,.55,.55,.55),.5);
    { const q=group(g,.6,11.8,-3.4); q.rotation.set(.75,-.35,0); S(disc(q,'#fbfffd',0,0,0,2.5,.8,1.5,40),.4); S(disc(q,'#fff6d8',0,-.42,0,2.2,.1,2.2,40),.3); } });
  return [g1,g2];
});
export const curtain=()=>{ const A=44, B=10, g=new THREE.PlaneGeometry(5.4,24,A,B), P=g.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), k=1-.22*smooth(-12,-2,y)*(1-smooth(-2,12,y)); P.setXYZ(i,x*k,y,.42*Math.sin(x*4.4+.4*Math.sin(y*.2))+.15*Math.sin(x*9)); } g.computeVertexNormals(); return g; };

/* ---------- de instrumententafel ---------- */
export const trolley=slow(function* () { return yield* baking((g,{ box,disc,rod,ball })=>{ const S=shine; S(box(g,'#fbfffd',0,-.75,0,17.2,.5,10.6,.2),.4); for (const x of [-7.8,7.8]) for (const z of [-4.5,4.5]) { S(rod(g,'#dfeae8',[x,-.9,z],[x,FLOOR+.8,z],.24),.6); S(ball(g,'#5f7f7c',x,FLOOR+.42,z,.42,.42,.42),.4); } S(box(g,'#c4ded6',0,FLOOR+3,0,15.6,.3,9,.12),.4); for (const [x,y,z,c] of [[-3.4,.85,1.4,'#ffffff'],[-3.4,.85,-.3,'#cfeee6'],[-3.4,.85,-2.0,'#ffffff'],[-3.4,2.2,.55,'#bfe8de'],[-3.4,2.2,-1.15,'#ffffff']]) { const e=x+4.6, Y=FLOOR+3.15+y, h=disc(g,c,e,Y,z,.84,5.4,.84,28); h.rotation.z=Math.PI/2; for (const s of [-1,1]) for (const r of [.62,.34]) { const m=disc(g,r>.5?'#cfe3dd':c,e+s*2.72,Y,z,r,.05+.03*(r<.5),r,24); m.rotation.z=Math.PI/2; } } }); });
export const tray=()=>{ const f=(w,d,y)=>Array.from({ length:64 },(_,j)=>{ const q=j/64*tau, s=Math.sin(q), c=Math.cos(q), r=(Math.abs(s)**7+Math.abs(c)**7)**(-1/7); return [w*s*r,y,-d*c*r]; }); return loft([f(.05,.05,-.48),f(7.6,4.4,-.48),f(7.8,4.6,-.40),f(8.05,4.85,.10),f(8.25,5.05,.14),f(8.25,5.05,.20),f(8.0,4.8,.17),f(7.7,4.5,-.28),f(7.5,4.3,-.34),f(.05,.05,-.34)]); };
export const cloth=()=>{ const g=new THREE.BoxGeometry(14.4,.30,8.0,40,1,24), P=g.attributes.position; for (let i=0; i<P.count; i++) if (P.getY(i)>0) P.setY(i,.15+.018*(noise(P.getX(i)*.8,P.getZ(i)*.8,3)-.5)); g.computeVertexNormals(); return g.translate(0,-.17,0); };
// Glas met twee tandenborstels, en een spiegeltje op het blad.
export const brushes=()=>bake((g,{ box,rod,ball,group })=>{ const S=shine; for (const [c,a,b,h] of [['#ffb52e',-.20,.10,0],['#ff7f6e',.24,-.08,1.1]]) { const q=group(g,0,.18,0); q.rotation.set(b,h,a); S(rod(q,c,[0,.1,0],[0,3.6,0],.13),.5); S(box(q,c,0,4.1,0,.34,1.15,.18,.08),.5); for (let i=0; i<5; i++) box(q,i%2?'#ffffff':'#9fe0ee',0,3.70+i*.2,.24,.28,.15,.34); } });
export const mirror=()=>bake((g,{ rod,disc,ring })=>{ const S=shine; S(rod(g,'#cfdcdb',[-2.4,.12,0],[1.7,.12,0],.09),.8); S(rod(g,'#7fd0bd',[-2.5,.12,0],[-.9,.12,0],.14),.5); S(rod(g,'#cfdcdb',[1.7,.12,0],[2.15,.30,0],.06),.8); const m=S(disc(g,'#e9fbff',2.5,.36,0,.44,.09,.44,28),.9); m.rotation.z=.25; });

/* ---------- de zee van tandjes ---------- */
export const pebbles=()=>paint(512,512,(x,w,h)=>{ x.fillStyle='#c3cdca'; x.fillRect(0,0,w,h); for (let i=0; i<900; i++) { const X=rnd(i*3)*w, Y=rnd(i*7+1)*h, r=11+6*rnd(i), a=rnd(i*5)*3; for (const dx of [-w,0,w]) for (const dy of [-h,0,h]) { if (X+dx<-30||X+dx>w+30||Y+dy<-30||Y+dy>h+30) continue; x.save(); x.translate(X+dx,Y+dy); x.rotate(a); x.fillStyle='rgba(120,130,125,.30)'; x.beginPath(); x.ellipse(1,3,r*1.05,r*.8,0,0,tau); x.fill(); x.fillStyle=['#fdfaf1','#f8f2e4','#ffffff'][i%3]; x.beginPath(); x.ellipse(0,0,r,r*.72,0,0,tau); x.fill(); x.fillStyle='rgba(255,255,255,.8)'; x.beginPath(); x.ellipse(-r*.3,-r*.25,r*.35,r*.2,0,0,tau); x.fill(); x.restore(); } } },true);
export const dune=(x,z)=>{ const d=Math.hypot(x/1.25,z), far=smooth(7,34,d); return far*(9*(noise(x*.042+7,z*.05+3,2)-.44)+2.2*(noise(x*.13,z*.13,5)-.5))-.8*smooth(5,14,d)*(1-smooth(16,40,d))+.018*Math.max(0,d-60); };
export const FRESH=HEX+`uniform float uT; uniform sampler2D uGrit; vec3 heaven(vec3 d){ float y=max(d.y,0.), az=atan(d.x,-d.z); vec3 c=mix(hex(206.,244.,232.),hex(104.,208.,196.),smoothstep(0.,.32,y)); c=mix(c,hex(44.,148.,158.),smoothstep(.25,.95,y)); float k=texture2D(uGrit,vec2(az*.34+uT*.001,y*1.5+.3)).r*.65+texture2D(uGrit,vec2(az*1.1,y*3.6)).g*.35; return mix(c,vec3(1.,1.,.985),smoothstep(.50,.66,k)*smoothstep(.02,.10,y)*smoothstep(.75,.25,y)*.85); }\n`;
