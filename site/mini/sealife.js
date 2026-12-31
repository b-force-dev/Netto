// Alles wat er onder water leeft of ligt, per diepte. Elke soort is één vorm die vaak herhaald kan worden.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise, place } from '../clay.js';
import { loft } from '../craft.js';
import { rnd, clamp } from '../worlds.js';
import { LAND } from '../land.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';

const paintBy=(g,fn)=>{ const P=g.attributes.position, N=g.attributes.normal, C=new Float32Array(P.count*3), c=new THREE.Color(); for (let i=0; i<P.count; i++) { fn(c,P.getX(i),P.getY(i),P.getZ(i),N.getX(i),N.getY(i),N.getZ(i)); C.set([c.r,c.g,c.b],i*3); } g.setAttribute('color',new THREE.BufferAttribute(C,3)); return g; };
const mixed=(a,b)=>{ const A=new THREE.Color(a), B=new THREE.Color(b); return (c,k)=>c.copy(A).lerp(B,clamp(k)); };

/* ---------- licht op het zand: een naadloos net van heldere lijnen ---------- */
let net;
export function caustics() {
  if (net) return net;
  const N=256, K=7, pts=[], out=new Uint8Array(N*N*4); for (let j=0; j<K; j++) for (let i=0; i<K; i++) pts.push([(i+.15+.7*rnd(i*7+j*31))/K,(j+.15+.7*rnd(i*13+j*17+5))/K]);
  for (let y=0; y<N; y++) for (let x=0; x<N; x++) {
    const u=x/N+.012*Math.sin(y/N*tau*3), v=y/N+.012*Math.sin(x/N*tau*2), I=Math.floor(u*K), J=Math.floor(v*K); let a=9, b=9;
    for (let q=-1; q<=1; q++) for (let p=-1; p<=1; p++) { const ii=I+p, jj=J+q, [px,py]=pts[((jj%K+K)%K)*K+(ii%K+K)%K], dx=px+Math.floor(ii/K)-u, dy=py+Math.floor(jj/K)-v, d=dx*dx+dy*dy; if (d<a) { b=a; a=d; } else if (d<b) b=d; }
    const e=(Math.sqrt(b)-Math.sqrt(a))*K, k=Math.exp(-e*5.5)+.25*Math.exp(-e*1.6); out.fill(Math.min(255,k*230),(y*N+x)*4,(y*N+x)*4+4);
  }
  net=new THREE.DataTexture(out,N,N); net.wrapS=net.wrapT=THREE.RepeatWrapping; net.magFilter=THREE.LinearFilter; net.minFilter=THREE.LinearMipmapLinearFilter; net.generateMipmaps=true; net.anisotropy=4; net.needsUpdate=true; return net;
}

/* ---------- rif ---------- */
// lean = minder zijden, voor beelden met een heel rif tegelijk.
export function staghorn(lean) {
  const L=[], tint=mixed('#8a5a4a','#ffffff');
  const grow=(p,d,r,len,k)=>{
    const q=[p[0]+d[0]*len,p[1]+d[1]*len,p[2]+d[2]*len], mid=[(p[0]+q[0])/2+(rnd(L.length)-.5)*.06,(p[1]+q[1])/2,(p[2]+q[2])/2+(rnd(L.length+3)-.5)*.06];
    const g=new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...p),new THREE.Vector3(...mid),new THREE.Vector3(...q)),lean?2:3,r,lean?4:6), P=g.attributes.position; for (let i=0; i<P.count; i++) { const t=lean?Math.floor(i/5)/2:Math.floor(i/7)/3, s=1-.34*t, c=new THREE.Vector3(...p).lerp(new THREE.Vector3(...q),t); P.setXYZ(i,c.x+(P.getX(i)-c.x)*s,c.y+(P.getY(i)-c.y)*s,c.z+(P.getZ(i)-c.z)*s); }
    L.push([g,null]); if (!k) L.push([new THREE.SphereGeometry(r*.68,lean?4:6,lean?3:4).translate(...q),null]);
    if (k) for (let i=0; i<(k>1?3:2); i++) { const a=rnd(L.length*3.1+i)*tau+i*2.4, s=.62+.25*rnd(L.length+i*5), e=[d[0]*.55+Math.cos(a)*s,d[1]*.6+.62,d[2]*.55+Math.sin(a)*s], l=Math.hypot(...e); grow(q,e.map(v=>v/l),r*.7,len*.80,k-1); }
  };
  for (let i=0; i<5; i++) { const a=i/5*tau+.4, s=.45; grow([Math.cos(a)*.08,-.05,Math.sin(a)*.08],[Math.cos(a)*s,.86,Math.sin(a)*s],.062,.32,2); }
  const g=join(L.map(([q])=>[paintBy(q,(c,x,y,z)=>tint(c,.25+.8*y)),null])); return g;
}
export function brainCoral(lean) {
  const g=new THREE.SphereGeometry(1,lean?26:38,lean?12:18,0,tau,0,Math.PI*.56), P=g.attributes.position, groove=(x,y,z)=>Math.abs(noise(x*4.2+3,y*4.2+7,z*4.2)-.5)*2;
  const w=[]; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), q=smooth(.0,.30,groove(x,y,z)); w.push(q); const r=.94+.06*q+.10*noise(x*1.3,y*1.3,z*1.3+9); P.setXYZ(i,x*r,y*r*.72,z*r); }
  g.computeVertexNormals(); let i=0; const tint=mixed('#6d4438','#ffffff'); return paintBy(g,(c,x,y)=>tint(c,(.30+.70*w[i++])*(.55+.55*clamp(y*1.7))));
}
export function tableCoral() {
  const n=40, rings=[[.10,0,0],[.09,.22,0],[.13,.36,0],[.45,.47,.02],[.80,.54,.05],[1.0,.60,.07],[.99,.645,.07],[.76,.60,.05],[.36,.555,.02],[.02,.545,0]];
  const g=loft(rings.map(([r,y,w])=>Array.from({length:n},(_,j)=>{ const a=-j/n*tau, k=r*(1+w*1.6*Math.sin(a*5+1)+w*Math.sin(a*11)); return [Math.cos(a)*k,y+w*.5*Math.sin(a*3),Math.sin(a)*k*.86]; })),{ caps:false }), tint=mixed('#6a4a44','#ffffff'); return paintBy(g,(c,x,y,z,nx,ny)=>tint(c,ny>0?.62+.4*Math.hypot(x,z):.15));
}
export function tubeSponge(lean) {
  const L=[], tint=mixed('#7a4a5a','#ffffff'); for (let i=0; i<7; i++) { const a=i*2.4, d=.05+.20*Math.sqrt(i/7), h=.55+.65*rnd(i+3), r=.085+.04*rnd(i), g=new THREE.LatheGeometry([[r*.7,0],[r,h*.3],[r*1.12,h*.75],[r*1.25,h],[r*1.05,h*1.02],[r*.82,h*.96],[r*.6,h*.7]].map(p=>new THREE.Vector2(...p)),lean?9:14); g.rotateZ(-Math.cos(a)*.24).rotateX(Math.sin(a)*.24).translate(Math.cos(a)*d,-.03,Math.sin(a)*d); L.push([paintBy(g,(c,x,y)=>tint(c,.25+.7*y/h)),null]); } return join(L);
}
// Een waaier van fijne takjes, plat als een blad.
export function seaFan(lean) {
  const L=[], go=(x,y,a,r,l,k)=>{ const X=x+Math.sin(a)*l, Y=y+Math.cos(a)*l; L.push([wire([[x,y,0],[(x+X)/2+.02*Math.sin(k*3),(y+Y)/2,.02*Math.cos(k*5+x*9)],[X,Y,.03*Math.sin(x*7+y*5)]],r,lean?3:4,lean?2:3),null]); if (k) for (const s of k>3?[-.42,.42]:[-.34,.30]) go(X,Y,a+s*(.8+.5*rnd(L.length)),r*.76,l*.84,k-1); };
  go(0,-.04,0,.034,.24,6); const tint=mixed('#7a3040','#ffffff'); return join(L.map(([g])=>[paintBy(g,(c,x,y)=>tint(c,.3+.7*y)),null]));
}
export function rock() {
  const g=new THREE.SphereGeometry(1,28,18), P=g.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), a=noise(x*3+4,y*3,z*3), r=.66+.52*noise(x*1.3+4,y*1.3,z*1.3)+.26*Math.abs(a-.5)*2+.10*noise(x*7,y*7+3,z*7); P.setXYZ(i,x*r*1.2,y*r*.85,z*r); }
  g.computeVertexNormals(); const tint=mixed('#5a544e','#ffffff'); return paintBy(g,(c,x,y,z,nx,ny)=>tint(c,.34+.30*noise(x*5,y*7,z*5)+.42*Math.max(0,ny)));
}
// Glasspons: een kanten vaas op een steel, alleen in het donker.
export function glassSponge() {
  const L=[], tint=mixed('#93a6b4','#ffffff'), at=(a,h)=>{ const r=.06+.30*Math.sin(Math.min(1,h/.95)*1.9)**1.2; return [Math.cos(a)*r,h*1.15+.28,Math.sin(a)*r]; };
  for (let s=-1; s<=1; s+=2) for (let i=0; i<11; i++) L.push([wire(Array.from({length:6},(_,k)=>at(i/11*tau+s*k*.29,k/5)),.014,3,8),null]); for (let k=2; k<7; k++) L.push([wire(Array.from({length:13},(_,i)=>at(i/12*tau,k/6)),k===6?.028:.013,3,16),null]);
  L.push([wire([[0,-.05,0],[.02,.15,0],[0,.34,0]],.035,6,5),null]); return join(L.map(([g])=>[paintBy(g,(c,x,y)=>tint(c,.35+.6*y)),null]));
}

/* ---------- dieren ---------- */
// Rifvis: neus naar -x, lengte 1. De witte delen nemen de kleur van de school over.
export function fish() {
  const n=12, body=[[-.50,.02,.012],[-.42,.10,.05],[-.28,.19,.085],[-.08,.235,.10],[.12,.20,.085],[.28,.115,.05],[.40,.06,.025],[.44,.055,.015]], L=[];
  L.push([paintBy(loft(body.map(([x,h,w])=>Array.from({length:n},(_,j)=>{ const a=j/n*tau; return [x,Math.cos(a)*h,Math.sin(a)*w]; }))),(c,x,y)=>{ c.set('#ffffff').multiplyScalar(.72+.9*(y+.12)); if (Math.abs(x+.22)<.035||Math.abs(x-.10)<.04) c.lerp(new THREE.Color('#1a2348'),.8); }),null,{ gloss:.7 }]);
  const fin=pts=>{ const g=new THREE.ShapeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)))), b=g.clone(), i=[...b.index.array]; for (let k=0; k<i.length; k+=3) [i[k],i[k+1]]=[i[k+1],i[k]]; b.setIndex(i); b.attributes.normal.array.forEach((v,k,a)=>a[k]=-v); return [[g,[.8,.8,.8]],[b,[.8,.8,.8]]]; };
  L.push(...fin([[.38,.05],[.62,.24],[.70,.20],[.60,0],[.70,-.20],[.62,-.24],[.38,-.05]]),...fin([[-.18,.20],[-.02,.36],[.22,.27],[.26,.12]]),...fin([[.02,-.20],[.16,-.32],[.27,-.22],[.26,-.10]]));
  for (const s of [-1,1]) L.push([orb(-.36,.045,s*.058,.030,.030,.014,[0,0,0],8),'#0a0f1c',{ gloss:1 }]); return join(L);
}
// Zeeschildpad, van opzij: schild, kop en vier zwempoten; aPart>0 klapt mee (via aGloss niet nodig, de slag zit in de shader).
export function turtle() {
  const L=[], shell=new THREE.SphereGeometry(1,40,24), P=shell.attributes.position; for (let i=0; i<P.count; i++) { let x=P.getX(i), y=P.getY(i), z=P.getZ(i); const t=1-.20*smooth(-.1,1,x); P.setXYZ(i,x*1.02,y>0?y*.40:y*.20,z*.76*t); } shell.computeVertexNormals();
  L.push([paintBy(shell,(c,x,y,z)=>{ const u=x*3.1, v=z*3.1, a=Math.abs(((u+(Math.floor(v+.5)%2?.5:0))%1+1)%1-.5), b=Math.abs(((v+.5)%1+1)%1-.5), seam=smooth(.10,.0,Math.min(.5-a,.5-b)); c.set(y>.0?'#7a5a2c':'#e8d9a0').lerp(new THREE.Color(y>0?'#e0c070':'#cdb878'),y>.0?seam*.8+.2*noise(x*6,y*6,z*6):.2); }),null,{ gloss:.45 }]);
  const skin='#6f8a58', spots=g=>paintBy(g,(c,x,y,z)=>c.set(skin).lerp(new THREE.Color('#d9d6a0'),smooth(.62,.50,noise(x*13,y*13,z*13))*.7));
  const head=new Clay(skin,.08).ball([-1.30,.10,0],[.22,.17,.155]).limb([-.85,.02,0],[-1.2,.08,0],.15,.12).ball([-1.46,.05,0],[.09,.08,.08]).build({ cell:.045,box:[-1.65,-.25,-.3,-.7,.4,.3],shade:.4 }); L.push([spots(head),null]);
  for (const s of [-1,1]) { L.push([orb(-1.38,.14,s*.135,.034,.034,.02,[0,0,0],10),'#0b0f12',{ gloss:1 }]);
    const flip=(pts,x,z,bend)=>{ const n=pts.length; const g=loft(pts.map(([d,back,w,t])=>Array.from({length:10},(_,j)=>{ const a=j/10*tau; return [x+back+Math.cos(a)*w,bend*d*d,s*(z+d)+0*t+Math.sin(a)*0]; }).map((p,j)=>{ const a=j/10*tau; return [p[0],p[1]+Math.sin(a)*t*s,p[2]]; }))); return [spots(g),null]; };
    L.push(flip([[-.05,0,.17,.06],[.25,.02,.19,.05],[.55,.16,.17,.035],[.85,.38,.12,.022],[1.08,.62,.05,.012]],-.62,.50,-.28),flip([[-.05,0,.12,.05],[.18,.10,.13,.035],[.36,.24,.07,.015]],.72,.40,-.2)); }
  return join(L);
}
// Potvis: neus naar -x, lengte 10. Reuzenkop, smalle onderkaak, rimpelige flanken.
export function whale() {
  const LINE=[[-4.95,.42,.42,.36],[-4.88,.38,.78,.62],[-4.6,.34,.98,.80],[-3.9,.30,1.10,.92],[-2.9,.24,1.13,.98],[-1.8,.15,1.13,1.02],[-.5,.08,1.10,1.02],[.8,.06,.98,.88],[2.0,.09,.75,.62],[3.0,.14,.50,.38],[3.9,.18,.30,.21],[4.7,.20,.17,.12],[5.0,.20,.08,.08]].map(v=>new THREE.Vector4(...v)), n=36, R=44, L=[];
  const at=k=>{ const q=k*(LINE.length-1), i=Math.min(LINE.length-2,Math.floor(q)), f=q-i, p=[Math.max(0,i-1),i,i+1,Math.min(LINE.length-1,i+2)].map(j=>LINE[j].toArray()); return [0,1,2,3].map(c=>{ const [a,b,d,e]=p.map(v=>v[c]); return b+.5*f*(d-a+f*(2*a-5*b+4*d-e+f*(3*(b-d)+e-a))); }); };
  const skin=new THREE.Color('#66788c'), pale=new THREE.Color('#a9b7c2'), c=new THREE.Color();
  L.push([paintBy(loft(Array.from({length:R+1},(_,i)=>{ const [x,y,h,w]=at(i/R); return Array.from({length:n},(_,j)=>{ const a=j/n*tau, up=Math.cos(a), jaw=x<-2.6?.82:1, wrinkle=.035*Math.sin(a*11+3*noise(x*1.2,a,2))*smooth(-2.4,-1.2,x)*smooth(3.2,1.4,x), hump=up>.6?.16*Math.exp(-(((x-1.7)/.42)**2))+.05*Math.max(0,Math.sin(x*6))*smooth(1.9,2.4,x)*smooth(4.2,3.4,x):0; return [x,y+(up<0?up*h*jaw:up*h)*(1+wrinkle)+hump,Math.sin(a)*w*(1+wrinkle)]; }); })),(q,x,y,z)=>q.copy(skin).lerp(pale,.55*smooth(-.3,-1.05,y)+.25*smooth(.62,.75,noise(x*1.7,y*1.9,z*1.7))).multiplyScalar(.84+.22*noise(x*3,y*3,z*3))),null,{ gloss:.15 }]);
  L.push([paintBy(loft([[-4.35,-.70,.05,.08],[-4.25,-.72,.10,.14],[-3.4,-.76,.13,.20],[-2.6,-.72,.18,.34],[-2.0,-.62,.10,.30]].map(([x,y,h,w])=>Array.from({length:14},(_,j)=>{ const a=j/14*tau; return [x,y+Math.cos(a)*h,Math.sin(a)*w]; }))),(q)=>q.set('#d8dbd8')),null]);
  const vin=(rows,color=skin)=>L.push([loft(rows.map(([x,y,z,w,t])=>Array.from({length:12},(_,j)=>{ const a=j/12*tau; return [x+Math.cos(a)*w,y+Math.sin(a)*t,z]; }))),color.toArray()]);
  for (const s of [-1,1]) { const O=a=>s>0?a:[...a].map(v=>[v[0],v[1],-v[2],v[3],-v[4]]); vin(O([[-1.55,-.42,.55,.40,.12],[-1.3,-.80,1.2,.40,.08],[-1.0,-.98,1.6,.27,.05],[-.8,-1.06,1.82,.08,.02]])); vin(O([[4.72,.20,0,.34,.07],[4.78,.20,.5,.38,.06],[5.02,.20,1.1,.26,.045],[5.30,.20,1.6,.10,.02]])); L.push([orb(-2.35,-.30,s*.985,.075,.055,.05,[0,0,0],10),'#0a0d14',{ gloss:1 }]); }
  return join(L);
}
// Hengelvis: een dikke chagrijnige bol met te veel tanden. Neus naar -x.
export const LURE=[-1.18,.98,0];
export function angler() {
  const c=new Clay('#7a4c40',.16); c.ball([.12,0,0],[.80,.66,.56]).ball([-.42,.10,0],[.50,.46,.52]).ball([-.48,-.42,0],[.60,.20,.46],{ k:.1 }).limb([.7,.02,0],[1.12,.05,0],.26,.12);
  c.ball([-.86,-.13,0],[.62,.24,.42],{ cut:true,k:.05 }); c.ball([1.36,.06,0],[.28,.34,.035],{ k:.08 }).ball([.38,.62,0],[.34,.20,.04],{ k:.08 }).ball([.42,-.60,0],[.24,.18,.035],{ k:.08 }).ball([.30,-.14,.58],[.22,.18,.06],{ both:true,k:.07,rot:[0,-.6,.3] });
  c.ball([-.50,.34,.36],[.14,.14,.13],{ both:true,k:.07 }).paint([-.62,-.14,0],[.52,.22,.42],'#8c2a30',{ soft:.35 }).paint([0,.6,0],[1.4,.4,.8],'#4a2c30',{ soft:.8,power:.7 });
  c.rough((x,y,z)=>.022*(noise(x*9,y*9,z*9)-.5)); const L=[[c.build({ cell:.058,box:[-1.25,-.95,-.75,1.75,.95,.75],shade:.75 }),null,{ gloss:.35 }]];
  for (const s of [-1,1]) L.push([orb(-.585,.365,s*.425,.082,.082,.066,[0,0,0],14),'#e9e2b4',{ gloss:1 }],[orb(-.63,.365,s*.468,.034,.040,.026,[0,0,0],10),'#0a0a10',{ gloss:1 }],[wire([[-.70,.47,s*.36],[-.60,.475,s*.47],[-.47,.42,s*.49]],.032,5,8),'#3a2425']);
  for (let i=0; i<11; i++) { const a=(i/10-.5)*2.4, x=-.50-.44*Math.cos(a), z=Math.sin(a)*.42, h=.13+.10*rnd(i+2); L.push([place(new THREE.ConeGeometry(.026,h,6),x,-.33+h*.45,z*1.02,1,1,1,[0,0,.18]),'#f4efdc',{ gloss:.8 }]); if (i%2) L.push([place(new THREE.ConeGeometry(.024,h*.95,6),x+.05,.085-h*.4,z,1,-1,1),'#f4efdc',{ gloss:.8 }]); }
  L.push([wire([[-.32,.52,0],[-.44,.92,0],[-.80,1.20,0],[-1.10,1.16,0],[LURE[0],LURE[1]+.06,0]],.022,6,20),'#5a3a36'],[orb(...LURE,.085,.10,.085,[0,0,0],14),'#eafff2',{ gloss:1 }]); return join(L);
}
// Kwal: klok met franje en lange tentakels, wijst omhoog.
export function jelly() {
  const L=[], bell=new THREE.LatheGeometry([[.0,.52],[.18,.50],[.36,.42],[.48,.27],[.54,.08],[.56,-.06],[.50,-.10],[.46,.04],[.38,.22],[.20,.34],[0,.37]].map(p=>new THREE.Vector2(...p)),36), P=bell.attributes.position; for (let i=0; i<P.count; i++) { const a=Math.atan2(P.getZ(i),P.getX(i)), y=P.getY(i), k=1+.05*Math.cos(a*12)*smooth(.3,-.1,y); P.setX(i,P.getX(i)*k); P.setZ(i,P.getZ(i)*k); } bell.computeVertexNormals(); L.push([bell,[1,1,1]]);
  for (let i=0; i<12; i++) { const a=i/12*tau, l=1.2+1.3*rnd(i+1); L.push([wire(Array.from({length:6},(_,k)=>[Math.cos(a)*(.50-.03*k)+.05*Math.sin(k*1.7+i),-.06-l*k/5,Math.sin(a)*(.50-.03*k)+.05*Math.cos(k*1.9+i*2)]),.009,3,14),[.55,.55,.55]]); }
  for (let i=0; i<4; i++) { const a=i/4*tau+.4; L.push([wire(Array.from({length:7},(_,k)=>[Math.cos(a)*(.13+.03*Math.sin(k*2)),.28-.24*k,Math.sin(a)*(.13+.03*Math.cos(k*2.3))]),.034,5,18),[.9,.9,.9]]); } return join(L);
}

/* ---------- decor ---------- */
// Een rotswand van de trog, staand vlak met richels. Breedte langs x, hoogte 1.
export function cliff(seed) {
  const W=44, H=40, g=new THREE.PlaneGeometry(1,1,W,H), P=g.attributes.position, h=(x,y)=>{ const a=noise(x*7+seed,y*5,seed), b=noise(x*17+seed,y*13,3), s=y*9+a*1.6, step=(s-Math.floor(s)); return a*1.0+b*.34+.42*step**3-.55*Math.abs(noise(x*4.4+seed,y*1.3,8)-.5); };
  for (let i=0; i<P.count; i++) P.setZ(i,h(P.getX(i)+.5,P.getY(i)+.5)); g.computeVertexNormals(); const tint=mixed('#3b3d49','#b9b4b2'); return paintBy(g,(c,x,y,z)=>tint(c,.1+.62*z+.25*noise(x*40,y*30,seed)));
}
// Palmeilandje aan de horizon.
export function islet() {
  const L=[], dome=new THREE.SphereGeometry(1,40,10,0,tau,0,Math.PI/2), P=dome.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i); P.setXYZ(i,x*5.2*(1+.12*Math.sin(Math.atan2(z,x)*3+1)),y*1.0*(.8+.5*noise(x*2+3,0,z*2)),z*2.6); } dome.computeVertexNormals(); L.push([paintBy(dome,(c,x,y)=>c.set('#f6dfae').lerp(new THREE.Color('#5f9a4a'),smooth(.42,.66,y+.2*noise(x*3,y*3,2)))),null]);
  for (const [x,z,h,lean,s] of [[-1.1,.3,3.9,-.9,1],[.5,-.2,5.0,.7,1.15],[1.5,.4,3.2,1.2,.85]]) { const top=[x+lean,h+.5,z]; L.push([wire([[x,.5,z],[x+lean*.15,h*.45,z],[x+lean*.55,h*.82,z],top],.13*s,7,14),'#8a6242']);
    for (let i=0; i<11; i++) { const a=i/11*tau+x, up=i%2?.42:.16, l=(1.75+.4*rnd(i+x))*s, leaf=new THREE.PlaneGeometry(1,1,9,2), Q=leaf.attributes.position; for (let k=0; k<Q.count; k++) { const u=Q.getX(k)+.5, v=Q.getY(k), w=.52*Math.sin(Math.min(1,u*1.15+.08)*Math.PI*.93)*s; Q.setXYZ(k,u*l*.95,up*Math.sin(u*2.2)*l*.75-u*u*l*.62-Math.abs(v)*w*.7,v*w); } leaf.rotateY(-a).translate(...top); leaf.computeVertexNormals(); const back=leaf.clone(), id=[...back.index.array]; for (let k=0; k<id.length; k+=3) [id[k],id[k+1]]=[id[k+1],id[k]]; back.setIndex(id); L.push([leaf,'#86c866'],[back,'#62ab58']); }
    for (let i=0; i<3; i++) L.push([orb(top[0]+Math.cos(i*2)*.2,top[1]-.18,top[2]+Math.sin(i*2)*.2,.14,.16,.14,[0,0,0],8),'#6b4526']); }
  return join(L);
}
// De aarde van buiten, voor wie er aan de andere kant weer uit komt.
let world;
export function earthMap() {
  if (world) return world;
  const c=document.createElement('canvas'), W=c.width=384, H=c.height=192, x=c.getContext('2d',{ willReadFrequently:true }); x.fillStyle='#fff'; x.beginPath(); for (const ring of LAND.split('|')) { const v=ring.split(' ').map(Number); let a=0,b=0; for (let i=0; i<v.length; i+=2) { a+=v[i]; b+=v[i+1]; const px=(a/4+180)/360*W, py=(90-b/4)/180*H; i?x.lineTo(px,py):x.moveTo(px,py); } x.closePath(); } x.fill();
  const img=x.getImageData(0,0,W,H), d=img.data, rgb=h=>new THREE.Color(h).toArray(), SEA=rgb('#0f55a6'), GREEN=rgb('#3f8a42'), SAND=rgb('#c9a25c');
  for (let j=0; j<H; j++) for (let i=0; i<W; i++) { const o=(j*W+i)*4, la=(.5-(j+.5)/H)*Math.PI, lo=i/W*tau, X=Math.cos(la)*Math.cos(lo), Y=Math.sin(la), Z=Math.cos(la)*Math.sin(lo), on=d[o+3]/255, wide=Math.abs(la), cold=smooth(1.12,1.28,wide), dry=on?smooth(.42,.66,noise(X*3+4,Y*3,Z*3))*(1-smooth(.7,1,wide)):0;
    const wx=X*.8+Y*.6, wy=Y*.8-X*.6, wz=Z+.5*wx, bend=noise(wx*3,wy*3,wz*3+5), q=.52*noise(wx*2.6+bend*1.4+9,Y*5+bend,wz*2.6)+.32*noise(wx*7+bend*2,Y*10-bend*3,wz*7+2), n=q>.36?smooth(.50,.74,q+.18*noise(wx*13+bend*4,wy*13,wz*13)):0; for (let k=0; k<3; k++) { let v=SEA[k]+(GREEN[k]+(SAND[k]-GREEN[k])*dry-SEA[k])*on; v+=(.93-v)*cold; v+=(.98-v)*n*.9; d[o+k]=255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055); } d[o+3]=255; }
  x.putImageData(img,0,0); world=new THREE.CanvasTexture(c); world.colorSpace=THREE.SRGBColorSpace; world.wrapS=THREE.RepeatWrapping; world.anisotropy=4; return world;
}
