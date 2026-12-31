/* Een hardloopschoen uit 1971, zonder merk: nylon met suède, een wit tussenzooltje en een zool van ruw rubber.
   Maten in centimeters; de neus wijst naar +x, de zool staat op y=0. */
import * as THREE from 'three';
import { join, noise, orb } from '../clay.js';
import { bake } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { paint } from './viewpoint.js';
import { smooth } from './diorama.js';
import { tau } from './kit.js';

const NAVY='#1c2550', BLUE='#2a63c8', CREAM='#f6ead0', RED='#dd4a2c', GUM='#b9783f', FOAM='#f3b63c', LEN=14.5;
const read=(list,x)=>{ let i=1; while (i<list.length-1&&list[i][0]<x) i++; const [a,b]=[list[i-1],list[i]], t=Math.min(1,Math.max(0,(x-a[0])/(b[0]-a[0]))), k=t*t*(3-2*t); return a.slice(1).map((v,q)=>v+(b[q+1]-v)*k); };
// Omtrek van de voet: u van 0 (neus) tot 1 (hiel), s = kant.
const WIDTH=[[-1,4.0],[-.55,3.95],[-.08,3.75],[.38,5.35],[.7,5.75],[1,5.3]];
const floor=x=>1.9*smooth(.40,1.12,x/LEN)**1.3+.45*smooth(-.80,-1.05,x/LEN), deck=x=>floor(x)+read([[-1,3.5],[-.4,3.1],[.3,2.2],[1,1.75]],x/LEN)[0];
function sole(u,s,out=0) { const a=Math.PI*u, X=Math.cos(a), w=read(WIDTH,X)[0]*(s<0?1-.10*Math.exp(-(((X+.1)/.35)**2)):1), x=X*(LEN+out), z=s*(Math.sin(a)**.82*w+out*Math.sin(a)); return [x,z-.7*smooth(0,1,X)]; }
// De rand waar het bovenwerk eindigt: wreef, vetergat, kraag en hieltop.
const RIM=new THREE.CatmullRomCurve3([[4.9,7.05,0],[4.9,7.05,.05],[4.7,7.15,.75],[2.4,8.35,1.05],[.1,9.75,1.25],[-1.9,11.0,1.55],[-3.6,11.25,2.35],[-6.0,9.85,3.15],[-8.6,9.1,3.25],[-11.0,9.75,2.65],[-12.6,11.3,1.35],[-12.95,11.75,0]].map(p=>V(...p)),false,'centripetal');
const rimAt=u=>{ const k=u<.24?0:(u-.24)/.76; return RIM.getPoint(Math.min(1,k**.92)); };
export function skin(u,t,s,push=0) { // punt op het bovenwerk: t=0 aan de rand, t=1 bij de zool
  const q=rimAt(u), [ox,oz]=sole(u,s,-.10), base=deck(ox)-.2, toe=smooth(.42,.16,u), p=2.3-.45*toe, r=2.0-.05*toe, heel=smooth(.82,1,u);
  const y=base+(q.y-base)*Math.max(0,1-t**p)**(1/r); let x=q.x+(ox-q.x)*t, z=s*q.z+(oz-s*q.z)*t; x+=heel*.75*Math.sin(Math.PI*Math.min(1,(y-base)/(q.y-base)))*(1-.55*smooth(.2,.9,t)); const puff=.20*Math.sin(Math.PI*t)*smooth(.5,.7,u); return V(x-heel*puff,y,z+s*(puff+push)*(1-heel));
}

const arc=t=>Math.asin(Math.min(1,t))*2/Math.PI; // zo loopt het plaatje overal even snel over de bolling
/* ---------- plaatje van het bovenwerk ----------
   Liggend: neus links, hiel rechts; boven is de rand, onder de zool. Suède ligt als een dikkere laag op het nylon. */
function pattern() {
  const W=2048, H=512, P=(u,t)=>[u*W,(t>1?t:t<0?t:arc(t))*H], shapes=[
    [RED,[[-.12,.58],[.08,.58],[.17,.64],[.235,.78],[.290,1.06],[-.12,1.06]]],                                    // neuskap
    [CREAM,[[.225,-.02],[.225,.13],[.30,.40],[.40,.47],[.47,.50],[.535,.44],[.565,.26],[.575,-.02]]],          // vetergedeelte
    [CREAM,[[.40,.42],[.485,.47],[.60,1.02],[.45,1.02],[.425,.80]]],                                          // zadel
    [CREAM,[[.79,-.02],[.785,.16],[.765,.42],[.70,.70],[.665,1.02],[1.12,1.02],[1.12,-.02]]],                // hielstuk
    [RED,[[.905,-.02],[.90,.30],[.915,.50],[1.1,.52],[1.1,-.02]]],                                               // lipje op de hiel
  ];
  const trace=(x,l)=>{ x.beginPath(); const q=l.map(p=>P(...p)), n=q.length; const m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]; let c=m(q[n-1],q[0]); x.moveTo(...c); for (let i=0; i<n; i++) x.quadraticCurveTo(...q[i],...m(q[i],q[(i+1)%n])); x.closePath(); };
  const draw=height=>(x,w,h)=>{
    x.fillStyle=height?'#4a4a4a':BLUE; x.fillRect(0,0,w,h);
    // Nylon: fijn weefsel.
    for (let j=0; j<h; j+=6) for (let i=(j/6%2)*3; i<w; i+=6) { const q=rnd(i*3+j*7); x.fillStyle=height?`rgba(${q>.5?'255,255,255':'0,0,0'},.16)`:`rgba(${q>.45?'150,190,255':'8,18,70'},${.10+.12*q})`; x.fillRect(i,j,3.4,3.4); }
    for (const [c,l] of shapes) {
      const suede=c===CREAM; x.save(); trace(x,l); if (!height) { x.shadowColor='rgba(6,10,40,.75)'; x.shadowBlur=9; x.shadowOffsetY=2; } x.fillStyle=height?'#c8c8c8':c; x.fill(); x.restore();
      x.save(); trace(x,l); x.clip(); // nerf van het suède
      for (let i=0; i<9000; i++) { const a=rnd(i*3+l.length)*w, b=rnd(i*7+1)*h, q=rnd(i*5); x.fillStyle=height?`rgba(${q>.5?'255,255,255':'0,0,0'},.10)`:q>.5?(suede?'rgba(255,250,232,.22)':'rgba(255,140,100,.20)'):(suede?'rgba(150,110,66,.16)':'rgba(110,14,8,.18)'); x.beginPath(); x.ellipse(a,b,1+3.4*rnd(i*11),.8+1.4*rnd(i*13),rnd(i)*3,0,tau); x.fill(); }
      // Twee rijen stiksel langs de rand.
      x.restore(); x.save(); trace(x,l); x.clip();
      // Een smalle, iets kleinere omtrek: draai alle punten naar het midden toe.
      const mid=l.reduce((a,p)=>[a[0]+p[0]/l.length,a[1]+p[1]/l.length],[0,0]); for (const e of [.030,.058]) { const small=l.map(([a,b])=>{ const d=[(a-mid[0])*4,b-mid[1]], n=Math.hypot(...d)||1; return [a-d[0]/n*e*.26*(b<0||b>1?0:1),b-d[1]/n*e*(b<0||b>1?-1:1)]; }); trace(x,small); x.lineWidth=height?5:3.6; x.setLineDash([12,6]); x.strokeStyle=height?'#8a8a8a':suede?'#c79b62':'#ffd9b0'; x.stroke(); }
      x.restore();
    }
  };
  return { map:paint(W,H,draw(false)),bump:paint(1024,256,(x,w,h)=>{ x.scale(.5,.5); draw(true)(x,w*2,h*2); },{ color:false }) };
}

/* ---------- vormen ---------- */
function grid(rows,cols,at,uvAt) { // at(i,j) geeft een punt; sluit rond in j
  const pos=[], uv=[], idx=[], n=cols.length; rows.forEach((r,i)=>cols.forEach((c,j)=>{ const p=at(r,c); pos.push(p.x,p.y,p.z); uv.push(...uvAt(r,c)); if (i<rows.length-1&&j<n-1) { const a=i*n+j; idx.push(a,a+n,a+1,a+1,a+n,a+n+1); } }));
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
  // De naad bij de neus en de hiel moet glad blijven.
  const N=g.attributes.normal, a=V(), b=V(); for (let i=0; i<rows.length; i++) { const p=i*n, q=p+n-1; if (Math.abs(pos[p*3]-pos[q*3])+Math.abs(pos[p*3+1]-pos[q*3+1])+Math.abs(pos[p*3+2]-pos[q*3+2])>.01) continue; a.fromBufferAttribute(N,p).add(b.fromBufferAttribute(N,q)).normalize(); N.setXYZ(p,a.x,a.y,a.z); N.setXYZ(q,a.x,a.y,a.z); }
  return g;
}
const ring=n=>Array.from({ length:n+1 },(_,j)=>{ const k=j/n*2; return k<=1?[1-k,1]:[k-1,-1]; }); // van hiel langs +z naar de neus en langs -z terug
// Plat lint langs punten; up geeft per punt de bovenkant.
function ribbon(points,w,th,up) {
  const c=new THREE.CatmullRomCurve3(points,false,'centripetal'), n=points.length*7, pos=[], idx=[], T=V(), S=V(), U=V(), P=V();
  for (let i=0; i<=n; i++) { const k=i/n; c.getPoint(k,P); c.getTangent(k,T); U.copy(up(k,P)); S.crossVectors(T,U).normalize(); U.crossVectors(S,T).normalize(); for (const [a,b] of [[-1,-.5],[-.8,.6],[0,1],[.8,.6],[1,-.5],[0,-1]]) pos.push(P.x+S.x*a*w/2+U.x*b*th/2,P.y+S.y*a*w/2+U.y*b*th/2,P.z+S.z*a*w/2+U.z*b*th/2); if (i<n) for (let j=0; j<6; j++) { const a=i*6+j, b=i*6+(j+1)%6; idx.push(a,b,a+6,b,b+6,a+6); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function upper() {
  const cols=ring(168), ts=Array.from({ length:27 },(_,i)=>{ return Math.sin(i/26*Math.PI/2); });
  return grid(ts,cols,(t,[u,s])=>skin(u,t,s),(t,[u])=>[u,1-arc(t)]);
}
// Gevoerde kraag, tong, veters en zool: alles in één vorm met kleuren per punt.
function rest(signs) {
  const L=[], cols=ring(150).filter(([u])=>u>.27), inward=(u,s)=>{ const h=smooth(.80,1,u); return V(h,0,-s*(1-h)).multiplyScalar(smooth(.27,.40,u)*.75+.25); };
  { // Van de wreef aan de ene kant, langs de hiel, naar de wreef aan de andere kant; eerst over de rand, dan naar binnen omlaag.
    const cut=cols.findIndex(([,s])=>s<0), chain=[...cols.slice(cut),...cols.slice(1,cut)], rows=[[.10,-.35,0],[-.08,.10,0],[.12,.42,0],[.48,.46,0],[.82,.16,0],[.98,-.8,1],[1.05,-3.2,1],[.9,-6.0,1]];
    L.push([grid(rows,chain,([a,b,deep],[u,s])=>{ const q=rimAt(u), n=inward(u,s), full=smooth(.50,.62,u); return V(q.x+n.x*a,q.y+b*(deep?.4+.6*full:.35+.65*full),s*q.z+n.z*a); },()=>[0,0]),NAVY]);
  }
  L.push([new THREE.SphereGeometry(1,28,8).scale(9.6,.5,3.1).translate(-5,4.6,0),'#e9d9b4']); // inlegzool
  { // Tong met een randje geel schuim.
    const c=new THREE.CatmullRomCurve3([[5.0,6.6,0],[2.6,7.8,0],[.2,9.2,0],[-1.9,10.9,0],[-3.4,12.2,0],[-4.6,13.2,0]].map(p=>V(...p))), rows=Array.from({ length:19 },(_,i)=>i/18), across=Array.from({ length:15 },(_,j)=>j/7-1);
    for (const [k,color,wide,off] of [[1,'#2c5fb6',1,0],[-1,FOAM,1.05,-.42]]) { const P=[], idx=[]; for (const r of rows) for (const a of across) { const p=c.getPoint(r), t=c.getTangent(r), n=V(-t.y,t.x,0).multiplyScalar(t.x<0?-1:1), w=(1.35+2.05*smooth(.40,.80,r)-.25*smooth(.85,1,r))*wide*Math.sqrt(1-.35*smooth(.9,1,r)*a*a); p.addScaledVector(n.y<0?n.negate():n,off-.40*a*a+.16*Math.sin(Math.min(1,r*1.1)*Math.PI)*(1-a*a)); P.push(p.x-(.35*a*a)*smooth(.8,1,r),p.y,a*w); }
      for (let i=0; i<rows.length-1; i++) for (let j=0; j<across.length-1; j++) { const a=i*across.length+j, b=a+across.length; idx.push(...(k>0?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1])); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(idx); g.computeVertexNormals(); L.push([g,color]);
      if (k>0) L.push([ribbon(across.map(a=>{ const p=c.getPoint(1); return V(p.x-.35*a*a,p.y-.30*a*a-.12,a*3.12*Math.sqrt(1-.35*a*a)); }),.62,.62,()=>V(-1,.6,0)),FOAM]); }
  }
  // Veters: zes banen, een strik en twee losse eindjes.
  const eye=(i,s)=>skin(.318+i*.0385,.17,s,.04), lift=(a,b,h)=>{ const m=a.clone().lerp(b,.5); m.y+=h; m.x+=h*.35; return m; }, up=()=>V(.5,.86,0);
  for (let i=0; i<6; i++) { const a=eye(i,1), b=eye(i,-1), q=a.clone().lerp(b,.22), r=a.clone().lerp(b,.78); for (const m of [q,r]) { m.y+=.55; m.x+=.22; } L.push([ribbon([a,q,lift(a,b,.80),r,b],.86,.20,(k)=>V(.5,.86,(.5-k)*1.6)),CREAM]);
    if (i<5) { const c=eye(i+1,-1), e=lift(a,c,.50); L.push([ribbon([a.clone().lerp(c,.12),e,a.clone().lerp(c,.88)],.72,.14,up),'#dccba6']); }
    for (const s of [-1,1]) { const p=eye(i,s), n=skin(.318+i*.0385,.17,s,.5).sub(p).add(V(.10,.55,0)).normalize(), g=new THREE.TorusGeometry(.40,.13,8,18), m=new THREE.Matrix4().lookAt(V(),n.clone().negate(),V(1,0,0)); m.setPosition(p.x+n.x*.06,p.y+n.y*.06,p.z+n.z*.06); L.push([g.applyMatrix4(m),'#c9ced8',{ gloss:.9 }]); } }
  const K=eye(5,1).lerp(eye(5,-1),.5).add(V(-.1,1.15,0)); L.push([orb(K.x,K.y,K.z,.62,.50,.78),CREAM]);
  for (const s of [-1,1]) { const at=(x,y,z)=>V(K.x+x,K.y+y,s*z);
    L.push([ribbon([at(0,.1,.3),at(-.3,1.35,1.7),at(.1,1.55,3.5),at(.9,.45,5.0),at(1.5,-.75,4.7),at(1.2,-.35,3.1),at(.4,.15,1.4),at(.05,.05,.4)],.82,.16,(k)=>V(.25,1,s*(.2+1.4*smooth(.3,.5,k)*smooth(.75,.55,k)))),CREAM]);
    L.push([ribbon([at(.1,-.1,.3),at(1.0,.10,1.7),at(2.2,-.95,3.1),at(3.3,-2.6,4.15),at(3.9,-4.3,4.75)],.80,.15,(k)=>V(.35,1-.7*k,s*(.4+1.1*k))),CREAM],[ribbon([at(3.88,-4.25,4.74),at(4.05,-4.9,4.86),at(4.15,-5.5,4.92)],.42,.34,()=>V(.3,.3,s)),'#d9dde4',{ gloss:.7 }]); }
  /* Zool in lagen: ruw rubber, wit schuim met een rode bies, en een opstaand randje. */
  const layers=[[GUM,[[.0,.0,-.9],[.0,.0,-.15],[.0,.25,.12],[.0,.92,.22]],1],[CREAM,[[.0,.92,.16],[.18,.92,.16],[.55,.92,.02],[.62,.92,.05]],0],[RED,[[.62,.92,.09],[.76,.92,.08]],0],[CREAM,[[.76,.92,.05],[1.0,.92,.02],[1.0,1.24,-.10],[1.0,1.26,-.34],[1.0,1.12,-.80]],0]], around=ring(150);
  for (const [color,rows] of layers) { const g=grid(rows.slice().reverse(),around,([k,b,out],[u,s])=>{ const [x,z]=sole(u,s,.30+out+.42*smooth(.72,1,u)*(1-k)), y0=floor(x), y1=deck(x); return V(x,y0+b+(y1-y0-.92)*k,z); },()=>[0,0]); L.push([g,color,{ gloss:color===GUM?.10:.22 }]); }
  L.push([grid([1,.5,0],around,(k,[u,s])=>{ const [x,z]=sole(u,s,-.6); return V(x*k,floor(x*k)+.02,z*k); },()=>[0,0]),'#7b4d28']);
  L.push([bake((g,{ box })=>{ // noppen onder de zool
    for (let i=1; i<30; i++) for (const s of [-1,1]) { const u=i/30, [x,z]=sole(u,s,.36+.40*smooth(.72,1,u)), [a,b]=sole(u+.01,s,.36); const q=box(g,'#8d5a2e',x,floor(x)+.30,z,.62,.72,.40,.06); q.rotation.y=-Math.atan2(b-z,a-x); } })]);
  // Alleen op het startscherm: vier rekentekens in het witte schuim, net iets verdiept van kleur.
  if (signs) L.push([bake((g,{ group,sign })=>{ ['+','−','×','÷'].forEach((m,i)=>{ const u=[.335,.452,.700,.800][i], [x,z]=sole(u,1,.33), [a,b]=sole(u+.012,1,.33), y=(floor(x)+.92+deck(x))/2+[.10,.05,.02,.02][i]-.18, q=group(g,x,y,z+.05); q.rotation.y=Math.atan2(-(b-z),a-x)+Math.PI; q.rotation.x=0; sign(q,'#a98450',m,0,0,0,1.28,.12); }); })]);
  return join(L);
}

let made;
/* uGold: 0 is stof en rubber, 1 is massief goud. gleam: glsl vec3 gleam(vec3 richting), wat glimmend metaal weerspiegelt. */
export function runner(parent,uGold,gleam,signs) {
  made??={ upper:upper(),art:pattern() }; made[signs?'home':'game']??=rest(signs);
  const gild=m=>{ const old=m.onBeforeCompile, key=(m.customProgramCacheKey?.()||'')+'schoen'+!!m.map; m.onBeforeCompile=(s,r)=>{ old?.call(m,s,r); s.uniforms.uGold=uGold; s.fragmentShader='uniform float uGold;\n'+gleam+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n{ float g=dot(diffuseColor.rgb,vec3(.34,.5,.16)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.24,.025)*(.35+.5*sqrt(g)),uGold); }')
      .replace('#include <emissivemap_fragment>','if (uGold>.001) { vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix); float y=dot(gleam(r),vec3(.4,.4,.2)); totalEmissiveRadiance+=(vec3(1.25,.70,.14)*pow(y,1.15)+vec3(.55,.45,.30)*smoothstep(1.0,1.9,y))*uGold; }'); }; m.customProgramCacheKey=()=>key; return m; };
  const cloth=gild(new THREE.MeshStandardMaterial({ map:made.art.map,bumpMap:made.art.bump,bumpScale:1.6,roughness:.86,side:THREE.DoubleSide })), solid=gild(matte({ roughness:.72,side:THREE.DoubleSide }));
  const g=new THREE.Group(), parts=[new THREE.Mesh(made.upper,cloth),new THREE.Mesh(made[signs?'home':'game'],solid)]; for (const m of parts) { m.castShadow=m.receiveShadow=true; g.add(m); } parent.add(g); return g;
}
