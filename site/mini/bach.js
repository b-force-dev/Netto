// De muziekkamer van Bach bij kaarslicht. Zijn eigen schoenen staan voor het klavecimbel; elk kind is een paar schoentjes ernaast,
// met onzichtbare voeten erin die de maat meetikken. Bij te veel kinderen loopt de kamer over, de stoep af en het plein op.
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { join, orb, wire, place, noise, Clay } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { smooth, follow } from './diorama.js';
import { lens, pan, dark, paint } from './viewpoint.js';

const EXACT=1300, HIGH=48, MID=250, FLOOD=4000, PITCH=.46, FRONT=5, DROP=-.7, tau=Math.PI*2;
const mix=(a,b,k)=>a+(b-a)*k;

/* ---------- schoen ----------
   Een gespschoen van lengte 1, neus naar +z. De huid loopt in ringen van de zoolrand omhoog naar de instap en dan naar binnen. */
const broad=z=>.150-.032*Math.exp(-(((z+.10)/.15)**2))+.026*Math.exp(-(((z-.20)/.17)**2));
const lift=z=>.085*smooth(-.02,-.24,z)+.028*smooth(.28,.5,z);
function shoe(N,S,fine) {
  const pos=[], col=[], idx=[], gloss=[], leather=[1,1,1], inside=[.10,.055,.035];
  const rim=a=>{ const f=Math.cos(a); return [Math.sin(a)*.088,.205+.075*Math.max(0,-f)**2+.085*Math.max(0,f)**3,-.225+f*(f>0?.20:.215)]; };
  const ring=(at,c,g)=>{ for (let j=0;j<S;j++) { pos.push(...at(j/S*tau)); col.push(...c); gloss.push(g); } };
  for (let i=0;i<=N;i++) { const u=i/N; ring(a=>{
    const z0=Math.cos(a)*.5, x0=Math.sin(a)*broad(z0), y0=lift(z0)+.022, [x1,y1,z1]=rim(a), f=Math.max(0,Math.cos(a));
    const across=mix(1-Math.cos(u*Math.PI/2),u**1.22,f), up=mix(Math.sin(u*Math.PI/2)**.9,.40*Math.sin(Math.min(1,u*2.4)*Math.PI/2)+.60*u**1.55,f), puff=.016*Math.sin(u*Math.PI)*(1-f);
    return [x0+(x1-x0)*across+Math.sin(a)*puff,y0+(y1-y0)*up,z0+(z1-z0)*across];
  },leather,.5); }
  ring(a=>{ const [x,y,z]=rim(a); return [x*.88,y-.006,-.225+(z+.225)*.93]; },[.42,.27,.17],0);
  ring(a=>{ const [x,,z]=rim(a); return [x*.8,lift(z)+.05,-.225+(z+.225)*.9]; },inside,0);
  const R=N+3; for (let i=0;i<R-1;i++) for (let j=0;j<S;j++) { const a=i*S+j, b=i*S+(j+1)%S; idx.push(a,b,a+S,b,b+S,a+S); }
  for (let j=1;j<S-1;j++) idx.push((R-1)*S,(R-1)*S+j,(R-1)*S+j+1);
  const g=new THREE.BufferGeometry(); for (const [name,list,n] of [['position',pos,3],['color',col,3],['aGloss',gloss,1]]) g.setAttribute(name,new THREE.Float32BufferAttribute(list,n)); g.setIndex(idx); g.computeVertexNormals();
  const L=[[g,null]];
  if (N<3) return join([...L,[new THREE.PlaneGeometry(.17,.11).rotateX(-1.02).translate(0,.318,.095),'#f3ead2',{gloss:1}],[new THREE.CylinderGeometry(.12,.10,.07,4,1,true).translate(0,.04,-.34),'#a3201c',{gloss:.8}]]);
  // Zool en rode hak.
  const edge=new THREE.Shape(Array.from({length:fine?22:12},(_,j)=>{ const a=j/(fine?22:12)*tau, z=Math.cos(a)*.512; return new THREE.Vector2(Math.sin(a)*(broad(z)+.012),z); }));
  const sole=new THREE.ExtrudeGeometry(edge,{depth:.026,bevelEnabled:false}).rotateX(Math.PI/2), P=sole.attributes.position; for (let i=0;i<P.count;i++) P.setY(i,P.getY(i)+.026+lift(P.getZ(i))); sole.computeVertexNormals();
  L.push([sole,'#4a2a1a',{gloss:.2}],[new THREE.CylinderGeometry(.118,.092,.088,fine?14:7).scale(1,1,1.05).translate(0,.044,-.355),'#a3201c',{gloss:.8}]);
  if (fine) { // tong, riempjes en een zilveren gesp
    const tongue=new THREE.BoxGeometry(.15,.17,.014,4,4,1), T=tongue.attributes.position; for (let i=0;i<T.count;i++) { const x=T.getX(i), y=T.getY(i)/.17+.5; T.setX(i,x*(1+.28*y)); T.setZ(i,T.getZ(i)+.055*y*y-x*x*3); } tongue.computeVertexNormals();
    L.push([tongue.rotateX(-.42).translate(0,.355,-.045),[1,1,1],{gloss:.5}]);
    const over=[]; for (let k=0;k<=8;k++) { const q=k/8*2-1; over.push([q*.142,.268-.165*Math.abs(q)**2.3,.075-.085*Math.abs(q)]); }
    const strap=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(over.map(p=>new THREE.Vector3(...p))),12,.030,5); L.push([strap,[.86,.86,.86],{gloss:.5}]);
  }
  const frame=new THREE.TorusGeometry(.062,.0135,fine?6:4,fine?16:4,tau); if (!fine) frame.rotateZ(Math.PI/4); frame.scale(1.12,.92,1).rotateX(-1.02).translate(0,.302,.090); L.push([frame,'#f3ead2',{gloss:1}]);
  if (fine) L.push([new THREE.BoxGeometry(.012,.10,.012).rotateX(-1.02).translate(0,.304,.090),'#f3ead2',{gloss:1}]);
  return join(L);
}

// Leer kleurt mee met het paar; gesp, zool en hak houden hun eigen kleur. tik: maat en voet die meetikt.
function shoeSkin(clock) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.62 });
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,clock);
    sh.vertexShader='attribute float aGloss; attribute vec2 tik; uniform float time,hop; varying float vGloss;\n'+sh.vertexShader
      .replace('#include <color_vertex>','vColor=vec3(1.); vColor*=color; if (abs(aGloss-.5)<.1) vColor*=instanceColor;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vGloss=aGloss; float a=tik.y*.34*pow(max(0.,sin(time*2.7+tik.x)),2.)+hop*.30*max(0.,sin(time*11.+tik.x*.7)); vec2 q=vec2(transformed.z+.40,transformed.y);
        transformed.z=q.x*cos(a)-q.y*sin(a)-.40; transformed.y=q.x*sin(a)+q.y*cos(a)+hop*.9*abs(sin(time*5.5+tik.x*.7));`);
    sh.fragmentShader='varying float vGloss;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.22,vGloss);');
  };
  m.customProgramCacheKey=()=>'bachschoen';
  return m;
}
const LEATHER=['#b23a30','#2f6da8','#3f8a58','#d39a36','#7c4526','#40343a','#e6d6b4','#8a4f96','#c8686a','#2f7f86'];

/* ---------- plekken: vanuit vader steeds verder weg, eerst de kamer, dan de stoep en het plein ---------- */
const level=(x,z)=>z<FRONT+.5?0:z<FRONT+.5+5*PITCH&&Math.abs(x)<3.6?-.14*(Math.floor((z-FRONT-.5)/PITCH)+1):DROP;
const SPOTS=[]; for (let j=0;j<70;j++) for (let i=-70;i<=70;i++) {
  const x=i*PITCH, z=j*PITCH, a=Math.abs(x); if (!i&&!j) continue;
  if (z<FRONT+.6&&a>4.05||z>FRONT-.25&&z<FRONT+.75&&a>2.3||a>3.35&&a<3.9&&z<FRONT+2.8) continue;
  SPOTS.push([x+Math.sign(x)*(j?0:.05),z,Math.hypot(x*1.02,z*1.04)+(z>FRONT?.6:0)+(x<0?.02:0)]);
}
SPOTS.sort((a,b)=>a[2]-b[2]); SPOTS.length=EXACT;

/* ---------- plaatjes ---------- */
const music=(title)=>paint(256,340,(c,w,h)=>{
  c.fillStyle='#f1e3bf'; c.fillRect(0,0,w,h); const g=c.createRadialGradient(w/2,h/2,40,w/2,h/2,230); g.addColorStop(0,'rgba(120,70,20,0)'); g.addColorStop(1,'rgba(120,70,20,.35)'); c.fillStyle=g; c.fillRect(0,0,w,h);
  c.strokeStyle=c.fillStyle='#33200f'; let top=22;
  if (title) { c.textAlign='center'; c.font='italic 700 40px Georgia, serif'; c.fillText('J. S. Bach',w/2,70); c.lineWidth=2; c.beginPath(); c.moveTo(60,88); c.bezierCurveTo(110,104,150,74,196,90); c.stroke(); top=116; }
  for (let y=top,s=0;y<h-40;y+=46,s++) { c.lineWidth=.9; for (let k=0;k<5;k++) { c.beginPath(); c.moveTo(14,y+k*6); c.lineTo(w-14,y+k*6+Math.sin(s)*1.5); c.stroke(); }
    for (let x=34;x<w-40;) { const n=2+Math.floor(rnd(x+s*31)*3), step=13, y0=y+4+rnd(x*3+s)*18, slope=(rnd(x+s*7)-.5)*5, P=[]; for (let k=0;k<n;k++) { const nx=x+k*step, ny=y0+(rnd(k*9+x+s)-.5)*14; P.push([nx,ny]); c.beginPath(); c.ellipse(nx,ny,4,2.9,-.4,0,7); c.fill(); c.lineWidth=1.2; c.beginPath(); c.moveTo(nx+3.5,ny); c.lineTo(nx+3.5,y0-18+k*slope); c.stroke(); } c.lineWidth=3; c.beginPath(); c.moveTo(x+3,y0-18); c.lineTo(x+(n-1)*step+4,y0-18+(n-1)*slope); c.stroke(); x+=n*step+10; } }
});
const parquet=()=>paint(512,512,(c,w)=>{ // vlechtwerk: blokken van vier planken, om en om gedraaid
  const n=4, s=w/n; for (let i=0;i<n;i++) for (let j=0;j<n;j++) for (let k=0;k<4;k++) { const q=rnd(i*17+j*5+k*3+1), t=s/4, turn=(i+j)%2; c.fillStyle=`hsl(${22+q*8} ${40+q*10}% ${25+q*13}%)`; const x=i*s+(turn?k*t:0), y=j*s+(turn?0:k*t), W=turn?t:s, H=turn?s:t; c.fillRect(x,y,W,H);
    c.lineWidth=1; for (let l=0;l<7;l++) { c.strokeStyle=`rgba(50,22,8,${.06+.12*rnd(l+k*9+i*3)})`; c.beginPath(); const o=(l+.5)/7*t; if (turn) { c.moveTo(x+o,y); c.bezierCurveTo(x+o+3,y+s*.3,x+o-3,y+s*.6,x+o,y+s); } else { c.moveTo(x,y+o); c.bezierCurveTo(x+s*.3,y+o+3,x+s*.6,y+o-3,x+s,y+o); } c.stroke(); }
    c.strokeStyle='rgba(28,10,4,.75)'; c.lineWidth=2; c.strokeRect(x,y,W,H); }
},{repeat:[5.5,6.3]});
const cobbles=()=>paint(512,512,(c,w)=>{ c.fillStyle='#1b2136'; c.fillRect(0,0,w,w); const n=12, s=w/n; for (let j=0;j<n;j++) for (let i=0;i<=n;i++) { const q=rnd(i%n*7+j*13), x=(i+(j%2)*.5-.5)*s, y=j*s, g=c.createRadialGradient(x+s*.42,y+s*.36,1,x+s*.5,y+s*.5,s*.62); g.addColorStop(0,`hsl(${222+q*16} 20% ${46+q*14}%)`); g.addColorStop(1,`hsl(228 26% ${20+q*8}%)`); c.fillStyle=g; c.beginPath(); c.roundRect(x+2,y+2,s-4,s-4,s*.28); c.fill(); } },{repeat:[26,20]});
// Het uitzicht door de ramen: maanlicht boven besneeuwd blauwe daken.
const view=()=>paint(512,512,(c,w,h)=>{ const g=c.createLinearGradient(0,0,0,h); g.addColorStop(0,'#14266a'); g.addColorStop(.55,'#3c62b4'); g.addColorStop(1,'#8fb2e6'); c.fillStyle=g; c.fillRect(0,0,w,h);
  for (let i=0;i<60;i++) { c.fillStyle=`rgba(255,255,255,${.3+.6*rnd(i)})`; c.fillRect(rnd(i*3)*w,rnd(i*5)*h*.5,1.6,1.6); }
  const m=c.createRadialGradient(372,120,4,372,120,150); m.addColorStop(0,'rgba(255,250,225,1)'); m.addColorStop(.17,'rgba(255,248,215,1)'); m.addColorStop(.2,'rgba(200,220,255,.5)'); m.addColorStop(1,'rgba(160,190,255,0)'); c.fillStyle=m; c.fillRect(0,0,w,h);
  for (let r=0;r<2;r++) { c.fillStyle=['#2c4888','#16264f'][r]; for (let i=0;i<9;i++) { const x=i*66-30+r*30, y=h-150+r*62+rnd(i*7+r)*34; c.beginPath(); c.moveTo(x-6,h); c.lineTo(x-6,y); c.lineTo(x+36,y-46); c.lineTo(x+78,y); c.lineTo(x+78,h); c.fill(); if (i%2) c.fillRect(x+50,y-48,10,30); } }
  c.fillStyle='#22396f'; c.fillRect(120,250,44,200); c.beginPath(); c.moveTo(114,252); c.lineTo(142,130); c.lineTo(170,252); c.fill(); });
// De binnenkant van het deksel: een geschilderd landschap in goud en avondrood.
const lidArt=()=>paint(512,256,(c,w,h)=>{ const g=c.createLinearGradient(0,0,0,h); g.addColorStop(0,'#40679a'); g.addColorStop(.35,'#e2b27c'); g.addColorStop(.6,'#f3d08a'); c.fillStyle=g; c.fillRect(0,0,w,h);
  for (let i=0;i<16;i++) { const x=rnd(i)*w, y=22+rnd(i+4)*60, r=18+rnd(i+7)*26, q=c.createRadialGradient(x,y,2,x,y,r*1.6); q.addColorStop(0,'rgba(255,226,190,.75)'); q.addColorStop(1,'rgba(255,200,160,0)'); c.fillStyle=q; c.fillRect(0,0,w,h*.6); }
  for (let k=0;k<4;k++) { c.fillStyle=['#8f9a8a','#6f8a58','#4d6d3a','#2f4c28'][k]; c.beginPath(); c.moveTo(0,h); for (let x=0;x<=w;x+=16) c.lineTo(x,h*(.52+k*.11)-16*Math.sin(x*.012*(1+k*.4)+k*2)-7*Math.sin(x*.031+k)); c.lineTo(w,h); c.fill(); }
  for (let i=0;i<13;i++) { const x=rnd(i*3+1)*w, y=h*(.66+.2*rnd(i*5)), r=13+13*rnd(i*7); c.fillStyle='#3a2616'; c.fillRect(x-2,y,4,r*1.5); for (let k=0;k<9;k++) { c.fillStyle=k%3?'#38582c':'#6f8a3c'; c.beginPath(); c.arc(x+(rnd(i+k*3)-.5)*r*1.7,y-r*.5+(rnd(i*2+k)-.5)*r*1.1,r*.5,0,7); c.fill(); } }
  c.strokeStyle='#e9bd57'; c.lineWidth=12; c.strokeRect(6,6,w-12,h-12); c.strokeStyle='#7a1f18'; c.lineWidth=3; c.strokeRect(15,15,w-30,h-30); });

/* ---------- klavecimbel ---------- */
// Plattegrond (x langs de snaren, z naar de zaal): rechte rug achteraan, sierlijk gebogen zij vooraan.
const PLAN=(()=>{ const p=[[-1.2,-.48],[1.24,-.48],[1.34,-.27]]; for (let i=1;i<=16;i++) { const u=i/16; p.push([mix(1.34,-.46,u),mix(-.27,.48,u+.30*Math.sin(u*Math.PI*2-.0)*-.42*(1-.25*u))]); } p.push([-1.2,.48]); return p; })();
// De lijn d naar binnen (of naar buiten bij een negatief getal), haaks op de rand.
const inset=d=>PLAN.map((p,i)=>{ const a=PLAN.at(i-1), b=PLAN[(i+1)%PLAN.length], n=(u,v)=>{ const l=Math.hypot(v[0]-u[0],v[1]-u[1]); return [-(v[1]-u[1])/l,(v[0]-u[0])/l]; }, [ax,az]=n(a,p), [bx,bz]=n(p,b), k=d/Math.max(.35,1+ax*bx+az*bz); return new THREE.Vector2(p[0]+(ax+bx)*k,-(p[1]+(az+bz)*k)); });
const flatShape=(d=0,hole)=>{ const s=new THREE.Shape(inset(d)); if (hole) s.holes.push(new THREE.Path(inset(hole))); return s; };
const slab=(shape,y,h)=>new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y,0);
const RED='#8f231d', GOLD='#e3b352', WALNUT='#5a321e';
function harpsichord() {
  return join([[slab(flatShape(0,.03),.70,.25),RED,{gloss:.55}],[slab(flatShape(.02),.71,.11),'#d8a561',{gloss:.3}],
    ...[.712,.93].map(y=>[slab(flatShape(-.008,.034),y,.018),GOLD,{gloss:.9}]),
    [bake((g,{ box,rod,disc,ball,lathe })=>{
      const s=(m,k=.5)=>shine(m,k);
      for (let i=0;i<34;i++) { const z=-.40+i*.0235, u=clamp((z+.27)/.75), far=1.26-1.6*Math.max(0,u)**1.25; rod(g,'#ffe2a0',[-.62,.862,z],[Math.max(-.2,far),.862,z],.0016); } // snaren
      disc(g,GOLD,.02,.824,-.10,.085,.008); disc(g,'#5b2413',.02,.829,-.10,.055,.006); // roos
      s(box(g,WALNUT,-.60,.875,0,.07,.045,.84,.01)); s(box(g,WALNUT,-.76,.90,0,.05,.12,.88,.01)); // kam en naambord
      s(box(g,RED,-1.0,.80,0,.42,.10,.88,.01)); for (let m=0;m<2;m++) { const x=-1.05+m*.16, y=.865+m*.045; box(g,'#f1e6cc',x,y,0,.15,.022,.80,.004); for (let i=0;i<33;i++) box(g,'#1c1210',x-.005,y+.002,-.40+i*.0245,.151,.022,.0215); for (let i=0;i<33;i++) if (![2,6].includes(i%7)) box(g,'#efe4c8',x+.03,y+.018,-.388+i*.0245,.085,.016,.011); }
      for (const [x,z] of [[-1.05,.36],[-1.05,-.38],[.05,.12],[.05,-.40],[1.12,-.38]]) { const p=lathe(g,GOLD,[[0,0],[.045,0],[.05,.03],[.03,.06],[.022,.12],[.045,.30],[.05,.44],[.026,.56],[.05,.60],[.05,.70],[0,.70]],14); p.position.set(x,0,z); s(p,.7); }
      for (const z of [-.38,.12]) s(box(g,WALNUT,.0,.12,z,2.2-(z>0?1.1:0),.05,.06,.01).translateX(z>0?-.5:.03));
      rod(g,WALNUT,[.52,.93,.10],[.40,1.40,-.17],.012); // stok onder het deksel
    }),null]]);
}
function lid() { // scharniert langs de rug; het schilderij zit aan de binnenkant
  const shape=flatShape(-.006), art=new THREE.ShapeGeometry(shape), P=art.attributes.position, uv=art.attributes.uv; for (let i=0;i<P.count;i++) uv.setXY(i,(P.getX(i)+1.2)/2.56,1-(P.getY(i)+.49)/.98);
  return { board:join([[slab(shape,0,.022),RED,{gloss:.55}],[slab(flatShape(-.012,.035),-.005,.012),GOLD,{gloss:.9}]]).translate(0,0,.48),art:art.rotateX(Math.PI/2).translate(0,-.002,0).scale(1,1,-1) };
}
function wig() { // witte krullenpruik op een houten bol
  const c=new Clay('#efe8d8',.05); c.ball([0,.185,-.005],[.128,.145,.145]).ball([.045,.29,.03],[.075,.05,.09]).ball([-.045,.29,.03],[.075,.05,.09]);
  for (const s of [-1,1]) { c.ball([s*.095,.10,.0],[.062,.115,.10]).ball([s*.115,-.01,.01],[.062,.10,.085]).ball([s*.105,-.10,.03],[.052,.08,.065]); } c.ball([0,.02,-.09],[.12,.18,.07]);
  c.ball([0,.09,.125],[.062,.11,.09],{cut:true,k:.02}); c.rough((x,y,z)=>.011*Math.sin(y*92+Math.sin(x*40+z*36)*1.1)*Math.min(1,Math.max(.15,(.24-y)*8))+.004*Math.sin(x*150));
  return join([[c.build({cell:.0125,box:[-.2,-.2,-.19,.2,.33,.17],shade:.95}),null],[orb(0,.12,.02,.085,.11,.095,undefined,16),WALNUT,{gloss:.5}],[new THREE.LatheGeometry([[0,-.36],[.09,-.36],[.09,-.34],[.03,-.31],[.02,-.2],[.035,-.05],[.035,.05]].map(p=>new THREE.Vector2(...p)),18),WALNUT,{gloss:.5}]]);
}

/* ---------- huis, kamer en stad ---------- */
const WINDOWS=[-2.75,0,2.75], ARCH=2.65;
const arched=(w,y0,y1,rise,shape=new THREE.Path())=>{ shape.moveTo(-w,y0); shape.lineTo(w,y0); shape.lineTo(w,y1); for (let i=1;i<=14;i++) { const a=i/14*Math.PI; shape.lineTo(w*Math.cos(a),y1+rise*Math.sin(a)); } return shape; };
const outline=(w,y0,y1,rise,r,x,z)=>{ const p=[[w,y0,0],[w,y1,0]]; for (let i=1;i<14;i++) { const a=i/14*Math.PI; p.push([w*Math.cos(a),y1+rise*Math.sin(a),0]); } p.push([-w,y1,0],[-w,y0,0]); const path=new THREE.CurvePath(); for (let i=1;i<p.length;i++) path.add(new THREE.LineCurve3(new THREE.Vector3(...p[i-1]),new THREE.Vector3(...p[i]))); return new THREE.TubeGeometry(path,60,r,6).translate(x,0,z); };
function room() {
  const wall='#3f7378', dado='#35626a', back=new THREE.Shape([[-4.4,0],[4.4,0],[4.4,5],[-4.4,5]].map(p=>new THREE.Vector2(...p)));
  for (const x of WINDOWS) { const h=arched(.62,.75,3.3,.55); h.curves.forEach(q=>{ q.v1&&(q.v1=q.v1.clone(),q.v2=q.v2.clone(),q.v1.x+=x,q.v2.x+=x); }); back.holes.push(h); }
  const L=[[new THREE.ShapeGeometry(back).translate(0,0,-4.6),wall],[new THREE.PlaneGeometry(8.8,9.6).rotateX(Math.PI/2).translate(0,4.95,.2),'#cbb896']];
  for (const s of [-1,1]) L.push([new THREE.PlaneGeometry(9.6,5).rotateY(-s*Math.PI/2).translate(s*4.4,2.5,.2),wall]);
  L.push([bake((g,{ box,curve })=>{ const s=(m,k=.8)=>shine(m,k);
    for (const x of [-4.12,-1.375,1.375,4.12]) { box(g,dado,x,.42,-4.56,x>2||x<-2?.5:1.3,.66,.05,.01); const w=Math.abs(x)>2?.36:1.12; for (const [y,h] of [[.42,.46],[2.5,2.9]]) for (const [dx,dy,W,H] of [[0,h/2,w,.022],[0,-h/2,w,.022],[w/2,0,.022,h],[-w/2,0,.022,h]]) s(box(g,GOLD,x+dx,y+dy,-4.53,W,H,.022)); }
    for (const x of WINDOWS) { box(g,'#e9dfc6',x,.70,-4.48,1.5,.09,.28,.02); box(g,'#e9dfc6',x,.36,-4.55,1.3,.6,.06,.01); for (const dx of [-.21,.21]) box(g,'#e9dfc6',x+dx,2.2,-4.62,.04,3.1,.05); for (let i=0;i<5;i++) box(g,'#e9dfc6',x,1.28+i*.53,-4.62,1.24,.035,.05); }
    box(g,'#e9dfc6',0,.09,-4.52,8.8,.18,.08,.02); for (const s2 of [-1,1]) { box(g,'#e9dfc6',s2*4.35,.09,.2,.08,.18,9.6,.02); s(box(g,GOLD,s2*4.36,.80,.2,.05,.05,9.6)); for (let k=0;k<4;k++) for (const [dy,dz,H,D] of [[1.45,0,.025,1.9],[-1.45,0,.025,1.9],[0,.95,2.9,.025],[0,-.95,2.9,.025]]) s(box(g,GOLD,s2*4.375,2.5+dy,-3.4+k*2.35+dz,.03,H,D)); }
    s(box(g,GOLD,0,4.72,-4.5,8.8,.07,.12,.02)); box(g,'#efe5cc',0,4.86,-4.44,8.8,.2,.3,.05); for (const s2 of [-1,1]) box(g,'#efe5cc',s2*4.25,4.86,.2,.3,.2,9.6,.05);
  }),null]);
  for (const x of WINDOWS) L.push([outline(.66,.75,3.3,.57,.05,x,-4.53),'#e9dfc6'],[outline(.735,.75,3.3,.635,.02,x,-4.52),GOLD,{gloss:.8}]);
  return join(L);
}
// Zware gordijnen, opgebonden met een koord.
function drapes() {
  const L=[]; for (const x of WINDOWS) for (const s of [-1,1]) { const w=9,h=22,g=new THREE.PlaneGeometry(1,1,w*3,h), P=g.attributes.position; for (let i=0;i<P.count;i++) { const u=P.getX(i)+.5, v=.5-P.getY(i), y=4.15-v*3.95, t=smooth(0,.62,v), low=smooth(.62,1,v), wide=mix(mix(.62,.17,t**1.4),.36,low), inner=mix(.10,.72,t**1.3)-.05*low; P.setXYZ(i,x+s*(inner+u*wide),y,-4.36+.055*Math.sin(u*21)*(1-.4*t)+.05*Math.sin(v*3.1)); } g.computeVertexNormals(); const c=[], k=new THREE.Color('#b77b2a'), d=new THREE.Color(); for (let i=0;i<P.count;i++) { const u=(i%(w*3+1))/(w*3); d.copy(k).multiplyScalar(.68+.42*(.5+.5*Math.sin(u*21))); c.push(d.r,d.g,d.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); L.push([g,null,{gloss:.15}],[orb(x+s*.80,1.70,-4.33,.13,.05,.08,undefined,10),GOLD,{gloss:.8}]); }
  return join(L);
}
function facade() {
  const stone='#c9b48f', s=new THREE.Shape([[-7.6,DROP],[-ARCH,DROP],[-ARCH,2.6]].map(p=>new THREE.Vector2(...p))); for (let i=1;i<=18;i++) { const a=Math.PI-i/18*Math.PI; s.lineTo(ARCH*Math.cos(a),2.6+1.3*Math.sin(a)); } s.lineTo(ARCH,DROP); s.lineTo(7.6,DROP); s.lineTo(7.6,9.2); s.lineTo(-7.6,9.2); s.closePath();
  const steps=[]; for (let i=0;i<5;i++) steps.push([new THREE.BoxGeometry(7.3,.14,PITCH*(i+1)).translate(0,-.07-.14*i,FRONT+.5+PITCH*(i+1)/2),i%2?'#8f8677':'#a0967f']);
  const round=new THREE.Shape(); arched(ARCH+.42,DROP+.02,2.6,1.72,round); round.holes.push(arched(ARCH+.02,DROP+.02,2.6,1.32));
  return join([[new THREE.ExtrudeGeometry(round,{depth:.12,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1}).translate(0,0,FRONT+.5),'#eadcb8'],[new THREE.ExtrudeGeometry(s,{depth:.5,bevelEnabled:false}).translate(0,0,FRONT),stone],...steps,
    [bake((g,{ box,ball })=>{ for (const y of [4.55,9.2]) box(g,'#e4d5b2',0,y,FRONT+.62,15.4,.28,.4,.05); for (const x of [-7.3,-3.6,3.6,7.3]) { box(g,'#ddcda8',x,4.3,FRONT+.56,.5,9.8,.2,.03); }
      for (const x of [-5.45,-1.8,1.8,5.45]) for (const y of [6.7]) { box(g,'#efe2c2',x,y,FRONT+.52,1.72,2.7,.14,.04); box(g,'#efe2c2',x,y+1.5,FRONT+.6,2.0,.18,.36,.05); } for (const x of [-5.45,5.45]) { box(g,'#efe2c2',x,1.9,FRONT+.52,1.72,2.9,.14,.04); box(g,'#efe2c2',x,3.5,FRONT+.6,2.0,.18,.36,.05); }
      box(g,'#f2e7ca',0,4.14,FRONT+.62,.42,.62,.34,.05); }),null],
    [(()=>{ const r=new THREE.BufferGeometry(), y=9.3, t=12.4; const v=[[-7.8,y,FRONT+.8],[7.8,y,FRONT+.8],[6.4,t,1.6],[-6.4,t,1.6],[-7.8,y,-5],[7.8,y,-5],[6.4,t,-1.6],[-6.4,t,-1.6]], f=[[0,1,2],[0,2,3],[1,5,6],[1,6,2],[4,0,3],[4,3,7],[3,2,6],[3,6,7]]; r.setAttribute('position',new THREE.Float32BufferAttribute(f.flat().flatMap(i=>v[i]),3)); r.computeVertexNormals(); return r; })(),'#46506f'],
    ...[-4.4,0,4.4].flatMap(x=>[[new THREE.BoxGeometry(1.5,1.7,2).translate(x,10.35,FRONT-1.0),'#d8c8a4'],[new THREE.CylinderGeometry(.02,1.25,.9,4).rotateY(Math.PI/4).translate(x,11.6,FRONT-1.0),'#3a4362']]),[new THREE.BoxGeometry(.8,2.2,.8).translate(-3,13,-.2),'#7a4a3c'],[new THREE.BoxGeometry(.8,2.2,.8).translate(3.4,13,-.2),'#7a4a3c'],
    ...[-1,1].map(q=>[new THREE.PlaneGeometry(10,10).rotateY(q*Math.PI/2).translate(q*7.6,4.3,.2),'#8f8270'])]);
}
// Plek van elk lichtje achter een raam: x, y, z, breedte, hoogte.
const PANES=[...[-5.45,-1.8,1.8,5.45].map(x=>[x,6.7,FRONT+.6,1.3,2.3]),...[-5.45,5.45].map(x=>[x,1.95,FRONT+.6,1.3,2.5]),...[-4.4,0,4.4].map(x=>[x,10.4,FRONT+.02,.8,1.1])];
function town() {
  const L=[], tint=['#6f7fae','#8a86a8','#75809c','#94869a'], box=(x,y,z,w,h,d,c)=>L.push([new THREE.BoxGeometry(w,h,d).translate(x,y+h/2,z),c]);
  const house=(x,z,w,h,q,face)=>{ const c=tint[Math.floor(q*4)], s=face; box(x,DROP,z,w,h,7,c); const r=new THREE.CylinderGeometry(.01,1,1,4,1).rotateY(Math.PI/4).scale(w*.76,w*.46+1.4,5.4).translate(x,DROP+h+(w*.46+1.4)/2,z); L.push([r,'#333f6c']); box(x+w*.25,DROP+h+1,z,.6,2.4,.6,'#4c3a4c');
    const nx=Math.max(2,Math.round(w/2)); for (let i=0;i<nx;i++) for (let j=0;j<Math.floor(h/2.7);j++) if (rnd(x*3+i*7+j*5+z)>.42) { const a=x-w/2+(i+.5)*w/nx; PANES.push(s?[x+s*(w/2+.03),DROP+1.7+j*2.6,z-3.5+(i+.5)*7/nx,1,1.5,s]:[a,DROP+1.7+j*2.6,z+3.53,.95,1.5]); } };
  [[-12.4,1.6,8.4,8.6],[-21,1,8,10],[12.3,1.4,8.2,9.6],[20.8,.6,8.2,8],[-30,0,9,9],[30,0,9,10.5]].forEach(([x,z,w,h],i)=>house(x,z,w,h,rnd(i*3+1)));
  [[-23,13,7,9],[-24,21.5,7,10.5],[23,12.5,7,10],[24,21,7,8.8]].forEach(([x,z,w,h],i)=>house(x,z,w,h,rnd(i*5+9),x<0?1:-1));
  for (let i=0;i<34;i++) { const x=(i%17-8)*7.4+rnd(i)*3, z=-14-Math.floor(i/17)*11-rnd(i*3)*3, h=9+rnd(i*7)*5; house(x,z,7,h,rnd(i*11)); }
  // Een kerk met hoge toren en uivormige spits.
  box(12.6,DROP,-13,5.2,24,5.2,'#8b8fb4'); L.push([new THREE.LatheGeometry([[3.9,0],[4.0,.5],[2.6,1.2],[3.1,2.4],[2.9,4],[1.3,5.6],[.8,6.6],[1.2,7.2],[1.1,8.2],[.22,10],[.06,14],[0,14]].map(p=>new THREE.Vector2(...p)),8).translate(12.6,23.3,-13),'#3b6b72',{gloss:.4}]); box(12.6,DROP,-24,9,15,17,'#7d82a8'); L.push([new THREE.CylinderGeometry(.01,1,1,4).rotateY(Math.PI/4).scale(7.4,7,13.5).translate(12.6,DROP+18.5,-24),'#333f6c']);
  for (const y of [9,15]) PANES.push([12.6,y,-10.36,1.2,3]);
  return join(L);
}
const petals=n=>{ const g=new THREE.SphereGeometry(1,8,8), P=g.attributes.position; for (let i=0;i<P.count;i++) { const y=P.getY(i), k=y>0?1-.62*y*y:1; P.setXYZ(i,P.getX(i)*k,y,P.getZ(i)*k); } return g; };

// Gevels krijgen hun licht vast in de kleur: maan van links voor, en warme gloed bij de deur.
function moonlit(g,glow) {
  const P=g.attributes.position, N=g.attributes.normal, C=g.attributes.color, m=V(-.55,.55,.63).normalize();
  for (let i=0;i<P.count;i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), d=Math.max(0,N.getX(i)*m.x+N.getY(i)*m.y+N.getZ(i)*m.z), w=glow?1.5*Math.exp(-(x*x)/16-((y-1)**2)/14-((z-7)**2)/12):0, inner=glow&&z<FRONT+.51&&Math.abs(N.getZ(i))<.5&&Math.abs(x)<ARCH+.1&&y<4.2?1.1:0;
    C.setXYZ(i,C.getX(i)*(.10+.33*d+w+inner),C.getY(i)*(.13+.40*d+w*.62+inner*.58),C.getZ(i)*(.27+.60*d+w*.26+inner*.2)); }
  return g;
}

let shapes;
export function bach(root,kit) {
  shapes??={ high:shoe(9,20,true),mid:shoe(5,10,false),low:shoe(2,6,false),harpsichord:harpsichord(),lid:lid(),wig:wig(),room:room(),drapes:drapes(),town:moonlit(town()),facade:moonlit(facade(),true),flame:petals() };
  const { group,mesh }=kit, scene=root.parent; dark(root); scene.background=new THREE.Color('#0d1a4a'); scene.fog=new THREE.Fog('#1c3070',30,95);
  const clock={ time:{value:0},hop:{value:0} }, skin=matte({roughness:.8}), still=m=>{ m.matrixAutoUpdate=false; m.updateMatrix(); return m; };
  // Eén lamp geeft de schaduw: de kaarsen links voor. De rest is gloed en maanlicht.
  const hemi=new THREE.HemisphereLight('#8498e0','#5a3018',.50), key=new THREE.SpotLight('#ffb765',95,0,.86,.95,1.7), warm=new THREE.PointLight('#ff9a48',9,9,1.6), moon=new THREE.DirectionalLight('#7fa6ff',.75), door=new THREE.SpotLight('#ffa856',150,34,.75,.9,1.4);
  key.position.set(-2.9,3.1,3.3); key.target.position.set(.3,.2,-.5); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.bias=-.0008; key.shadow.normalBias=.02; key.shadow.radius=5; key.shadow.camera.near=.6; key.shadow.camera.far=14; key.shadow.autoUpdate=false; key.shadow.needsUpdate=true;
  warm.position.set(1.9,1.75,-1.5); moon.position.set(-5,7,-6); door.position.set(0,3.4,5.2); door.target.position.set(0,-.7,14); const street=new THREE.DirectionalLight('#a9bcff',0); street.position.set(-6,8,12); scene.add(hemi,key,key.target,warm,moon,door,door.target,street);

  const inside=group(root), outside=group(root), cast=m=>{ m.castShadow=m.receiveShadow=true; return m; };
  const floor=mesh(inside,new THREE.PlaneGeometry(8.8,10.1).rotateX(-Math.PI/2).translate(0,0,.45),new THREE.MeshStandardMaterial({map:parquet(),roughness:.5})); floor.receiveShadow=true;
  mesh(inside,shapes.room,skin).receiveShadow=true; const cloth=matte({roughness:.85,side:THREE.DoubleSide}); mesh(inside,shapes.drapes,cloth);
  const sky=new THREE.MeshBasicMaterial({map:view(),fog:false}); WINDOWS.forEach((x,i)=>{ const g=new THREE.PlaneGeometry(1.3,3.3), uv=g.attributes.uv; for (let k=0;k<4;k++) uv.setX(k,(i+uv.getX(k))/3); mesh(inside,g,sky,x,2.35,-4.72); });
  // Maanlicht valt door de ramen op de vloer.
  const beam=paint(128,256,(c,w,h)=>{ c.filter='blur(3px)'; c.fillStyle='#fff'; for (let i=0;i<3;i++) for (let j=0;j<6;j++) c.fillRect(10+i*37,12+j*40,30,33); },{color:false});
  for (const x of WINDOWS) { const g=new THREE.PlaneGeometry(1.25,3.1).rotateX(-Math.PI/2), P=g.attributes.position; for (let i=0;i<4;i++) P.setX(i,P.getX(i)*1.05+(P.getZ(i)+1.5)*.55); const m=mesh(inside,g,new THREE.MeshBasicMaterial({map:beam,color:'#4d74d8',transparent:true,opacity:.42,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),x+.3,.006,-2.7); m.renderOrder=1; }
  const piano=group(inside,.25,0,-1.55); piano.rotation.y=-.10; cast(mesh(piano,shapes.harpsichord,skin));
  const top=group(piano,0,.955,-.48); top.rotation.x=-1.02; cast(mesh(top,shapes.lid.board,skin)); mesh(top,shapes.lid.art,(m=>{ m.emissiveMap=m.map; m.emissive.set('#8a7058'); return m; })(new THREE.MeshStandardMaterial({map:lidArt(),roughness:.5,side:THREE.DoubleSide}))).position.z=.48;
  // Bladmuziek: op de lessenaar, op het klankbord en op de vloer gegleden.
  const score=new THREE.MeshStandardMaterial({map:music(),roughness:.9,side:THREE.DoubleSide}), title=new THREE.MeshStandardMaterial({map:music(true),roughness:.9,side:THREE.DoubleSide});
  const sheet=(p,m,x,y,z,ry,rx=-Math.PI/2,s=1)=>{ const g=new THREE.PlaneGeometry(.25*s,.33*s,6,6), P=g.attributes.position; for (let i=0;i<P.count;i++) P.setZ(i,.022*s*Math.sin(P.getX(i)*9+1)+.03*s*Math.max(0,P.getY(i)/s-.05)**1.5*6); g.computeVertexNormals(); const q=group(p,x,y,z), k=mesh(q,g,m); q.rotation.y=ry; k.rotation.x=rx; k.castShadow=k.receiveShadow=true; return q; };
  sheet(inside,title,-1.42,.03,-.52,.42,-Math.PI/2,1.15); sheet(inside,score,-1.86,.018,-.72,-.5); sheet(inside,score,-1.30,.016,-.95,1.25);
  // Rond tafeltje met de pruik van vader en een kandelaar.
  const side=group(inside,2.25,0,-1.0); cast(mesh(side,bake((g,{ lathe,box })=>{ shine(lathe(g,WALNUT,[[0,.70],[.40,.70],[.42,.715],[.42,.735],[.40,.75],[0,.75]],36),.6); shine(lathe(g,WALNUT,[[0,.05],[.05,.05],[.07,.16],[.035,.24],[.03,.4],[.065,.54],[.03,.66],[.06,.70],[0,.70]],18),.6); for (let i=0;i<3;i++) { const f=box(g,WALNUT,0,.04,0,.05,.06,.62,.02); f.rotation.y=i*tau/3; f.translateZ(.16); } }),skin));
  const head=cast(mesh(side,shapes.wig,skin,.10,1.112,.06)); head.rotation.y=-.35;
  // Kaarsen: x, y, z van elke pit. Kandelaar op tafel, op de vleugel, aan de muur en in de kroonluchter.
  const wicks=[], brass=[]; const stick=(x,y,z,h=.17)=>{ brass.push([new THREE.LatheGeometry([[0,0],[.045,.0],[.05,.012],[.018,.03],[.018,.05]].map(p=>new THREE.Vector2(...p)),12).translate(x,y-.05,z),GOLD,{gloss:1}],[new THREE.CylinderGeometry(.016,.018,h,10).translate(x,y+h/2,z),'#fff0cf',{gloss:.4}]); wicks.push([x,y+h+.035,z]); };
  { const [x,z]=[2.02,-1.14]; brass.push([new THREE.LatheGeometry([[0,.75],[.09,.75],[.09,.765],[.03,.79],[.018,.86],[.03,.95],[.016,1.02],[.016,1.17]].map(p=>new THREE.Vector2(...p)),16).translate(x,0,z),GOLD,{gloss:1}]); stick(x,1.24,z,.2); for (const s of [-1,1]) { brass.push([wire([[x,1.02,z],[x+s*.08,.98,z],[x+s*.15,1.03,z],[x+s*.15,1.11,z]],.009,6),GOLD,{gloss:1}]); stick(x+s*.15,1.16,z,.17); } }
  for (const x of [-1.375,1.375]) for (const s of [-1,1]) { brass.push([wire([[x,2.0,-4.5],[x+s*.07,1.93,-4.4],[x+s*.15,1.95,-4.34],[x+s*.15,2.06,-4.34]],.012,6),GOLD,{gloss:1}]); stick(x+s*.15,2.1,-4.34,.16); }
  brass.push([new THREE.CylinderGeometry(.012,.012,1.6,6).translate(0,4.2,-.4),GOLD,{gloss:1}],[orb(0,3.3,-.4,.13,.13,.13,undefined,16),GOLD,{gloss:1}],[orb(0,3.52,-.4,.07,.09,.07,undefined,14),GOLD,{gloss:1}],[orb(0,3.1,-.4,.05,.08,.05,undefined,12),GOLD,{gloss:1}]); for (let i=0;i<8;i++) { const a=i/8*tau+.2, c=Math.cos(a), s=Math.sin(a), p=(r,y)=>[c*r,y,-.4+s*r]; brass.push([wire([p(.08,3.34),p(.28,3.16),p(.52,3.24),p(.60,3.38)],.013,6,16),GOLD,{gloss:1}]); stick(c*.60,3.43,-.4+s*.60,.18); }
  mesh(inside,join(brass),matte({roughness:.5}));
  const flames=new THREE.InstancedMesh(shapes.flame,new THREE.MeshBasicMaterial({color:'#fff1b8',fog:false}),wicks.length), O=new THREE.Object3D(); flames.frustumCulled=false; inside.add(flames);
  const lightGeo=new THREE.BufferGeometry(); lightGeo.setAttribute('position',new THREE.Float32BufferAttribute(wicks.flat(),3));
  const halo=new THREE.Points(lightGeo,new THREE.PointsMaterial({map:glowTexture(),color:'#ff9c3e',size:.9,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); halo.frustumCulled=false; halo.renderOrder=3; inside.add(halo);

  // Buiten: gevel, stoep, plein, stad, maan en sterren.
  const flat=new THREE.MeshBasicMaterial({vertexColors:true}); mesh(outside,shapes.facade,flat); mesh(outside,shapes.town,flat);
  mesh(outside,new THREE.PlaneGeometry(120,90).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:cobbles(),roughness:.55}),0,DROP-.002,FRONT+45.5);
  const panes=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:paint(64,96,(c,w,h)=>{ const g=c.createRadialGradient(32,62,4,32,56,60); g.addColorStop(0,'#fff0b0'); g.addColorStop(1,'#e8842c'); c.fillStyle=g; c.fillRect(0,0,w,h); c.fillStyle='#5a3a2a'; c.fillRect(30,0,4,h); for (const y of [22,46,70]) c.fillRect(0,y,w,3); c.strokeStyle='#5a3a2a'; c.lineWidth=5; c.strokeRect(0,0,w,h); }),fog:true}),PANES.length); panes.frustumCulled=false; PANES.forEach(([x,y,z,w,h,s],i)=>{ O.position.set(x,y,z); O.rotation.set(0,s?s*Math.PI/2:0,0); O.scale.set(w,h,1); O.updateMatrix(); panes.setMatrixAt(i,O.matrix); }); outside.add(panes);
  const night=new THREE.SphereGeometry(180,24,16), NP=night.attributes.position, nc=[], a=new THREE.Color(), b=new THREE.Color('#27478f'), z=new THREE.Color('#070d33'); for (let i=0;i<NP.count;i++) { a.copy(b).lerp(z,smooth(-.02,.62,NP.getY(i)/180)); nc.push(a.r,a.g,a.b); } night.setAttribute('color',new THREE.Float32BufferAttribute(nc,3)); mesh(outside,night,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false})).renderOrder=-5;
  const stars=[]; for (let i=0;i<420;i++) { const q=rnd(i)*tau, y=.12+.85*rnd(i*3+1), r=Math.sqrt(1-y*y); stars.push(Math.cos(q)*r*170,y*170,-Math.abs(Math.sin(q))*r*170); } const sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.Float32BufferAttribute(stars,3)); outside.add(new THREE.Points(sg,new THREE.PointsMaterial({color:'#dfe8ff',size:1.7,sizeAttenuation:false,fog:false,transparent:true,opacity:.8})));
  mesh(outside,new THREE.SphereGeometry(5,24,16),new THREE.MeshBasicMaterial({color:'#fff4cf',fog:false}),-40,62,-150); const ring=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color:'#8fb0ff',transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); ring.position.set(-40,62,-149); ring.scale.setScalar(60); outside.add(ring);
  // Een hoge smalle strook kijkt van ver: dan gaat de gevel weg en lopen wand en vloer door, zodat het een kamer blijft.
  const tall=group(root); tall.visible=false; mesh(tall,new THREE.PlaneGeometry(8.8,14),new THREE.MeshStandardMaterial({color:'#3f7378',roughness:.8}),0,12,-4.62); mesh(tall,new THREE.CylinderGeometry(.012,.012,14,6),GOLD,0,12,-.4);
  for (const k of [1,2,3]) mesh(tall,floor.geometry,floor.material,0,0,10.1*k);
  // De zee van schoenen: een golvende ondergrond met een laag losse schoenen erop.
  const sea=new THREE.PlaneGeometry(90,60,60,40).rotateX(-Math.PI/2).translate(0,0,24), seaMesh=mesh(outside,sea,new THREE.MeshStandardMaterial({map:paint(512,512,(c,w)=>{ c.fillStyle='#140c10'; c.fillRect(0,0,w,w); const tint=new THREE.Color(), rib='rgba(0,0,0,.6)';
    for (let i=0;i<620;i++) { const X=rnd(i)*w, Y=rnd(i*3+1)*w, a=rnd(i*7)*7, z=.62+.38*i/620; for (const ox of [-w,0,w]) for (const oy of [-w,0,w]) { const x=X+ox, y=Y+oy; if (x<-40||x>w+40||y<-40||y>w+40) continue; c.save(); c.translate(x,y); c.rotate(a); c.scale(1.15,1.15);
      c.fillStyle=rib; c.beginPath(); c.ellipse(1,3,21,10,0,0,7); c.fill(); // schaduw op de laag eronder
      tint.set(LEATHER[Math.floor(rnd(i*5)*10)]); const q=c.createLinearGradient(0,-9,0,9), k=v=>'#'+tint.clone().multiplyScalar(v*z).getHexString(); q.addColorStop(0,k(1.25)); q.addColorStop(.45,k(.85)); q.addColorStop(1,k(.32));
      c.fillStyle=q; c.beginPath(); c.moveTo(-17,-5); c.bezierCurveTo(-8,-8,-3,-5,4,-6); c.bezierCurveTo(12,-7,20,-3,20,0); c.bezierCurveTo(20,4,11,7,3,6); c.bezierCurveTo(-3,5,-9,7,-17,5); c.bezierCurveTo(-20,3,-20,-3,-17,-5); c.fill();
      c.fillStyle='#0c0709'; c.beginPath(); c.ellipse(-10,0,6.4,3.6,0,0,7); c.fill(); c.strokeStyle='rgba(255,232,190,'+.30*z+')'; c.lineWidth=1.3; c.beginPath(); c.moveTo(5,-4.2); c.quadraticCurveTo(13,-5,17,-1.5); c.stroke();
      c.strokeStyle='rgba(236,206,140,'+.85*z+')'; c.lineWidth=1.6; c.strokeRect(-1.5,-2.6,4,5.2); c.restore(); } } },{repeat:[15,10]}),color:'#c9bcbd',roughness:1}),0,0,0); seaMesh.frustumCulled=false; seaMesh.visible=false;

  // Schoenen in drie finesses.
  const leather=shoeSkin(clock), rack=(geo,most)=>{ const g=geo.clone(), m=new THREE.InstancedMesh(g,leather,most); g.setAttribute('tik',new THREE.InstancedBufferAttribute(new Float32Array(most*2),2)); m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(most*3).fill(1),3); m.count=0; m.frustumCulled=false; m.castShadow=m.receiveShadow=true; root.add(m); return m; };
  const fine=rack(shapes.high,HIGH*2+2), mids=rack(shapes.mid,MID*2+2), lows=rack(shapes.low,FLOOD), tint=new THREE.Color();
  const put=(m,i,x,y,z,size,ry,color,beat,foot,rx=0,rz=0)=>{ O.position.set(x,y,z); O.rotation.set(rx,ry,rz); O.scale.setScalar(size); O.updateMatrix(); m.setMatrixAt(i,O.matrix); m.setColorAt(i,tint.set(color)); m.geometry.attributes.tik.setXY(i,beat,foot); };
  const father=m=>{ for (const s of [0,1]) put(m,s,(s?1:-1)*.105,0,0,.47,(s?1:-1)*.13+.12,'#3a2c30',.4,s?1:0); };
  const done=m=>{ m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=m.geometry.attributes.tik.needsUpdate=true; };
  const heap=(x,z,h)=>DROP+h*(.80+Math.min(1,5/h)*.42*(noise(x*.16+3,1,z*.16)-.5)+.2)+.25*Math.min(1,h)*noise(x*.7,4,z*.7)+h*.34*Math.exp(-(x*x)/26-((z-6)**2)/22)*Math.min(1,3/h);
  let foot=22, flood=0, power=88, spill=150;
  function lay(n) {
    const racks=[fine,mids,lows]; for (const m of racks) m.count=0; seaMesh.visible=n>EXACT; flood=0;
    if (n<=EXACT) {
      const m=n<=HIGH?fine:n<=MID?mids:lows; father(m); const c=Math.ceil(n-1e-6); m.count=2+2*c;
      for (let i=0;i<c;i++) { const [x,z]=SPOTS[i], in_=clamp(n-i), len=(i?.215+.10*rnd(i*7+2):.20)*(in_<1?in_*(1+.5*(1-in_)):1)+1e-4, turn=(rnd(i*3+1)-.5)*.34-x*.05, color=LEATHER[i<10?[0,1,3,2,6,8,9,7,4,5][i]:Math.floor(rnd(i*13+4)*10)], tip=i>6&&rnd(i*17)>.93;
        for (const s of [0,1]) { const q=(s?1:-1)*len*.215, over=tip&&s, X=x+(rnd(i*5)-.5)*.05, Z=z+(rnd(i*9)-.5)*.05; put(m,2+i*2+s,X+q*Math.cos(turn)+(over?len*.25:0),level(X,Z)+(over?len*.15:0),Z-q*Math.sin(turn),len,turn+(s?.13:-.13)+(over?.5:0),color,i*1.7+rnd(i)*.8,over?0:s===i%2?1:0,0,over?-1.45:0); } }
      done(m);
    } else { // stap 1300 tot een miljard: de stapel stijgt van een laagje tot boven de deur
      const t=clamp((Math.log10(n)-Math.log10(EXACT))/(9-Math.log10(EXACT))); flood=.25+8.6*t**1.05; const P=sea.attributes.position; for (let i=0;i<P.count;i++) P.setY(i,heap(P.getX(i),P.getZ(i),flood)); P.needsUpdate=true; sea.computeVertexNormals();
      let c=0; for (let i=0;c<FLOOD&&i<FLOOD*2;i++) { const d=2.6*Math.exp(rnd(i*1.7+1)**.78*2.2), q=(rnd(i*2.9+7)-.5)*1.9, x=Math.sin(q)*d*1.1, z=foot-Math.cos(q)*d; if (z<FRONT+.6&&Math.abs(x)>ARCH-.2||z<1) continue; const s=(.24+.13*rnd(i*3))*(1+d*.04); put(lows,c++,x,heap(x,z,flood)+s*.04,z,s,rnd(i*11)*tau,LEATHER[Math.floor(rnd(i*13)*10)],i,0,(rnd(i*5)-.5)*1.5,(rnd(i*7)-.5)*2.6); } lows.count=c; done(lows);
    }
    // Hoe voller de kamer, hoe hoger de lamp: van de kandelaar naar de kroonluchter.
    const w=smooth(1.5,5,Math.sqrt(Math.min(n,400)*.12)); key.position.set(mix(-2.9,-1.1,w),mix(2.5,4.6,w),mix(2.5,1.2,w)); key.target.position.set(.2,0,mix(-.4,1.4,w)); key.angle=mix(.86,1.22,w); power=mix(88,125,w); street.intensity=1.5*smooth(5.5,11,Math.sqrt(Math.min(n,EXACT)*.12))+.9*(n>EXACT?1:0); spill=n>EXACT?90/(1+flood*.8):150; key.shadow.needsUpdate=true;
  }
  const shot=lens(scene,{ look:V(0,.8,-.4),turn:-.2,up:.2,w:3,h:3 },wide=>{ tall.visible=wide<.45&&shot.w<5.2; outside.visible=!tall.visible; door.intensity=tall.visible?0:spill; }), goal={ look:V(),turn:0,up:0,w:3,h:3 };
  function aim(n) {
    const R=Math.sqrt(Math.min(n,EXACT)*PITCH*PITCH*2/Math.PI), big=clamp((Math.log10(Math.max(1,n))-2)/1.2);
    if (n<=0) { goal.look.set(.22,.72,-.7); Object.assign(goal,{ turn:-.16,up:.19,w:3.0,h:2.6 }); }
    else if (n<=EXACT) { const r=Math.max(0,R-.4), out=smooth(3.2,7,R); goal.look.set(mix(.20,0,clamp(r)),mix(.40,.32,clamp(r/3))+1.0*out,mix(-.05,.2,clamp(r/2))+R*mix(.24,.42,out)); Object.assign(goal,{ turn:mix(-.16,0,clamp(r/4)),up:.20+.18*clamp(r/2)-.02*out,w:mix(1.6,2.95,clamp(r))+Math.max(0,r-1)*1.8,h:mix(1.42,1.95,clamp(r))+Math.max(0,r-1)*1.3 }); }
    else { goal.look.set(.5,DROP+flood*1.03+2.5,FRONT); Object.assign(goal,{ turn:-.05,up:.10,w:10.5,h:10.5 }); }
  }
  const walk=follow(7); let want=0, seen=-1, first=true, party=0, real=false, blinkAt=0;
  return {
    height:8,width:8,dir:[0,0,1],look:[0,0,0],halo:'#ffb765',party:1.5,
    set(n,r) { want=n||0; if (r&&n&&!real) party=1.5; real=!!r; walk.set(want); },
    rest() { party=0; },
    update(t,dt) {
      if (first) for (const c of scene.children) if (c.isSprite) c.visible=false;
      const n=walk.step(dt); if (n!==seen) { seen=n; lay(n); }
      aim(n); pan(shot,goal,first||!dt?1:1-Math.exp(-dt*5)); first=false;
      party=dt?Math.max(0,party-dt):0; clock.time.value=t; clock.hop.value=real&&want<=HIGH?smooth(0,.35,party)*smooth(1.5,1.25,party)*1:0;
      wicks.forEach(([x,y,z],i)=>{ const f=1+.12*Math.sin(t*(7+i%3)+i*2)+.07*Math.sin(t*13+i); O.position.set(x+.003*Math.sin(t*4+i),y+.004,z); O.rotation.set(0,0,.06*Math.sin(t*3+i)); O.scale.set(.0115,.034*f,.0115); O.updateMatrix(); flames.setMatrixAt(i,O.matrix); }); flames.instanceMatrix.needsUpdate=true;
      const flick=1+.035*Math.sin(t*6.1)+.025*Math.sin(t*10.7+1); warm.intensity=7*flick; key.intensity=power*(1+(flick-1)*.5); halo.material.opacity=.72*flick;
    },
  };
}
