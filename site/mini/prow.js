// Het voorschip van de Titanic op ware maat, in meters. x = 0 is de voorsteven en x loopt naar achteren, y = 0 is de kiel, +z is bakboord.
// Elke vorm bestaat twee keer: zoals de werf hem bouwde, en zoals de zee hem na duizenden jaren heeft overgroeid.
import * as THREE from 'three';
import { noise, wire, place, orb } from '../clay.js';
import { bake, loft, shine } from '../craft.js';
import { V, rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';

export const LONG=64, MUD=.355; // zo ver tekenen we de romp, en op dit deel van de hoogte ligt de zeebodem
const mix=(a,b,k)=>a+(b-a)*k;
export const top=s=>19.6+1.7*Math.exp(-s/13);
// s = meters achter de steven, v = 0 kiel tot 1 dek.
export function skin(s,v,side) {
  const near=Math.min(1,s/.4), deck=.15*near+14*(1-Math.exp(-((s/17)**.95))), low=.10*near+13*(1-Math.exp(-((s/34)**1.35)));
  return [s+1.1*Math.max(0,1-v)**1.6*Math.exp(-s/5),v*top(s),side*mix(low,deck,v**2.1)];
}
export function facing(s,v,side) { // de richting waarin de huid kijkt
  const e=.05, a=V(...skin(Math.max(0,s-e),v,side)), b=V(...skin(s+e,v,side)), c=V(...skin(s,v-.01,side)), d=V(...skin(s,v+.01,side));
  return b.sub(a).cross(d.sub(c)).multiplyScalar(side).normalize().lerp(V(-1,0,0),Math.exp(-s/1.1)).normalize();
}
const lump=(x,y,z)=>.35+2.1*noise(x*.26+7,y*.24,z*.26+7)**1.4+1.25*Math.abs(noise(x*.75,y*.7+4,z*.75)-.5)*2+.45*noise(x*2.1,y*2.1,z*2.1+5);
export function reef(s,v,side) {
  const p=skin(s,v,side), n=facing(s,v,side), d=lump(...p)*.72, low=1-.16*smooth(18,60,s);
  return [p[0]+n.x*d,(p[1]+Math.max(0,n.y)*d+.7*(v-.4)*d)*low,p[2]+n.z*d];
}
const plank=(s,t)=>{ const [x,y,z]=skin(s,1,1); return [x,y+.16*(1-t*t)-.02,z*t]; };
const mound=(s,t)=>{ const a=reef(s,1,-1), b=reef(s,1,1), k=(t+1)/2, e=Math.sqrt(1-t*t), z=mix(a[2],b[2],k); return [mix(a[0],b[0],k),mix(a[1],b[1],k)+e*(.5+2.6*noise(s*.21+3,2,z*.24+9)+1.1*noise(s*.8,8,z*.8))*Math.min(1,s/5),z]; };

export function hull() {
  const S=120, H=36, K=12, A=[], B=[], more=[], idx=[], at=i=>LONG*(i/S)**1.4;
  for (const side of [1,-1]) for (let i=0; i<=S; i++) for (let j=0; j<=H; j++) {
    const s=at(i), v=.24+.76*j/H, a=A.length/3; A.push(...skin(s,v,side)); B.push(...reef(s,v,side)); more.push((1-v)*top(s),0);
    if (i<S&&j<H) { const b=a+H+1; side>0?idx.push(a,b,a+1,a+1,b,b+1):idx.push(a,a+1,b,a+1,b+1,b); }
  }
  for (let i=0; i<=S; i++) for (let k=0; k<=K; k++) {
    const s=at(i), t=k/K*2-1, a=A.length/3; A.push(...plank(s,t)); B.push(...mound(s,t)); more.push(0,1);
    if (i<S&&k<K) { const b=a+K+1; idx.push(a,a+1,b,a+1,b+1,b); }
  }
  const make=list=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(list,3)); g.setIndex(idx); g.computeVertexNormals(); return g; }, g=make(A), r=make(B);
  g.setAttribute('aSkin',new THREE.Float32BufferAttribute(more,2)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs(A),2));
  g.morphAttributes.position=[r.attributes.position]; g.morphAttributes.normal=[r.attributes.normal];
  return g;
}
const uvs=A=>{ const out=[]; for (let i=0; i<A.length; i+=3) out.push((A[i]+A[i+2]*.4)*.085,A[i+1]*.085); return out; };

/* ---------- alles wat op en aan het schip zit ----------
   die: de leeftijd (macht van tien) waarop het deel is weggeroest; het zakt dan weg tot de hoogte root. */
const rod=(a,b,r,r2=r,sides=6)=>{ const A=V(...a), d=V(...b).sub(A), g=new THREE.CylinderGeometry(r2,r,d.length(),sides); return g.applyMatrix4(new THREE.Matrix4().compose(A.addScaledVector(d,.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()),V(1,1,1))); };
function gather(list) {
  const n=list.reduce((n,[g])=>n+g.attributes.position.count,0), P=new Float32Array(n*3), N=new Float32Array(n*3), C=new Float32Array(n*3), M=new Float32Array(n*3), idx=[], c=new THREE.Color(); let at=0;
  for (const [g,color,die=9,root=0,gloss=0] of list) {
    const q=g.attributes.position.count; P.set(g.attributes.position.array,at*3); N.set(g.attributes.normal.array,at*3); if (color) c.set(color);
    for (let i=0; i<q; i++) { if (color) C.set([c.r,c.g,c.b],(at+i)*3); M.set([die,root,gloss],(at+i)*3); } if (!color) C.set(g.attributes.color.array,at*3);
    if (g.index) for (const i of g.index.array) idx.push(at+i); else for (let i=0; i<q; i++) idx.push(at+i); at+=q;
  }
  const out=new THREE.BufferGeometry(); for (const [k,a] of [['position',P],['normal',N],['color',C],['aMore',M]]) out.setAttribute(k,new THREE.BufferAttribute(a,3)); out.setIndex(idx);
  const uv=new Float32Array(n*2); for (let i=0; i<n; i++) { uv[i*2]=(P[i*3]+P[i*3+2]*.4)*.12; uv[i*2+1]=(P[i*3+1]+P[i*3+2]*.3)*.12; } out.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  return out;
}
// Een stelsel op de huid: buiten, omhoog langs de huid, en naar achteren.
export function frame(s,v,side,out=0) {
  const p=V(...skin(s,v,side)), n=facing(s,v,side), u=V(...skin(s,v+.01,side)).sub(V(...skin(s,v-.01,side))).normalize(), r=u.clone().cross(n).normalize();
  return new THREE.Matrix4().makeBasis(r,u,n).setPosition(p.addScaledVector(n,out));
}
export const PORTS=[]; for (const side of [1,-1]) for (const [d,step,from,to] of [[3.35,1.72,10.7,52],[6.2,2.35,14.4,52]]) for (let s=from; s<(side>0?to:20); s+=step) PORTS.push([s+(Math.floor(s*3)%4===0?.35:0),1-d/top(s),side]);
export const ANCHOR=[11.2,1-5.6/top(11.2)];

export function gear() {
  const L=[], WHITE='#f1ede2', BRASS='#d8a648', BLACK='#23252c', WOOD='#a87a4c', BUFF='#c99a5e', y=s=>top(s)+.1;
  // Reling: dunne staanders en drie draden, met de knop op de steven.
  const edge=(s,side,h)=>{ const p=skin(s,1,side); return [p[0]+(s<1?.25:.05),p[1]+h,p[2]-side*Math.min(.22,Math.abs(p[2])*.6)]; }, N=40;
  for (const side of [1,-1]) for (let i=0; i<N; i++) {
    const a=.12+i*1.36, b=.12+(i+1)*1.36, die=1.55+1.9*rnd(i*3.7+side*9), root=top(a)-.2; L.push([rod(edge(a,side,-.1),edge(a,side,1.16),.052,.046,6),WHITE,die,root,.6]);
    for (const h of [.42,.79,1.16]) L.push([rod(edge(a,side,h),edge(b,side,h),h>1?.05:.034,undefined,5),WHITE,die-(h<1?.12:0),root,.6]);
  }
  L.push([rod([-.02,top(0)-.1,0],[-.02,top(0)+1.5,0],.09,.07,8),WHITE,3.1,top(0)-.3,.6],[orb(-.02,top(0)+1.56,0,.15,.15,.15,undefined,10),BRASS,3.1,top(0)-.3,1]);
  // Steven: een zware balk van onder tot boven.
  { const pts=Array.from({ length:12 },(_,i)=>{ const p=skin(0,.24+.76*i/11,1); return [p[0]-.02,p[1],0]; }); L.push([wire(pts,.21,7,30),BLACK,9,0,.35]); }
  // Patrijspoorten met een koperen rand en glas.
  for (const [s,v,side] of PORTS) { const m=frame(s,v,side,.03); L.push([new THREE.TorusGeometry(.27,.062,5,16).applyMatrix4(m),BRASS,3.6,0,.9],[new THREE.CircleGeometry(.26,16).applyMatrix4(m),'#22384a',3.7,0,1.4]); }
  // Ankers: een ovale kluis met daarin de schacht, en onderaan de kroon met twee vloeien.
  for (const side of [1,-1]) {
    const m=frame(...ANCHOR,side,.05), put=(g,c,gloss=.3)=>L.push([g.applyMatrix4(m),c,4.2,0,gloss]);
    put(new THREE.TorusGeometry(.62,.16,8,22).scale(1,1.25,1).translate(0,1.25,.05),BLACK); put(new THREE.CircleGeometry(.6,20).scale(1,1.25,1).translate(0,1.25,.03),'#07080b',0);
    put(rod([0,1.4,.18],[0,-1.05,.42],.17,.23,8),'#3a3d44'); put(new THREE.BoxGeometry(1.95,.56,.66,1,1,1).translate(0,-1.2,.42),'#3a3d44');
    for (const q of [-1,1]) { const f=new THREE.CylinderGeometry(.05,.30,1.75,8).scale(1.15,1,.62).rotateZ(-q*.10).translate(q*.78,-.25,.50); put(f,'#3a3d44'); put(new THREE.SphereGeometry(.30,8,6).scale(1.2,.9,1).translate(q*.86,-1.2,.44),'#33363d'); }
  }
  // Dek: ankerkraan, kettingen, kaapstanders, bolders, luik, golfbreker en luchtkokers.
  L.push([rod([4.6,y(4.6)-.2,0],[4.6,y(4.6)+2.5,0],.24,.18,10),WHITE,2.9,y(4)-.8,.4],[rod([5.4,y(5)+.5,0],[1.4,y(2)+3.3,0],.17,.12,8),WHITE,2.7,y(4)-.8,.4],[rod([4.6,y(4.6)+2.5,0],[2.0,y(2)+2.9,0],.05,.05,5),BLACK,2.2,y(4)-.8,.2]);
  for (const q of [1,-1]) {
    const link=(a,b)=>{ const d=V(...b).sub(V(...a)), n=Math.floor(d.length()/.42), t=new THREE.Quaternion().setFromUnitVectors(V(1,0,0),d.clone().normalize()); for (let i=0; i<n; i++) { const g=new THREE.TorusGeometry(.17,.062,4,8).scale(1.5,1,1); if (i%2) g.rotateX(Math.PI/2); else g.rotateX(.5); g.applyQuaternion(t).translate(...V(...a).addScaledVector(d,(i+.5)/n).toArray()); L.push([g,'#4a4540',3.4,y(9)-.6,.2]); } };
    link([7.6,y(7.6)+.16,q*2.0],[13.2,y(13)+.30,q*2.0]);
    for (const [s,z,r] of [[13.8,2.0,1],[17.6,3.3,.72]]) L.push([new THREE.LatheGeometry([[0,0],[.78,0],[.78,.18],[.52,.34],[.40,.72],[.46,1.0],[.74,1.12],[.76,1.32],[.60,1.42],[0,1.46]].map(p=>new THREE.Vector2(...p)),18).scale(r,r,r).translate(s,y(s),q*z),r>.8?BUFF:WHITE,3.8,y(s)-1,.5]);
    for (const [s,z] of [[6.2,2.9],[11.2,5.2],[20.5,8.0],[27,9.9]]) for (const e of [-.42,.42]) L.push([rod([s+e,y(s)-.05,q*z],[s+e,y(s)+.62,q*z],.20,.20,10),BLACK,3.6,y(s)-1,.3],[new THREE.CylinderGeometry(.26,.26,.10,10).translate(s+e,y(s)+.62,q*z),BLACK,3.6,y(s)-1,.3]);
    for (const [s,z] of [[16,5.4],[23.5,6.6]]) { L.push([rod([s,y(s),q*z],[s,y(s)+1.5,q*z],.30,.28,12),WHITE,2.7,y(s)-.6,.4],[new THREE.TorusGeometry(.36,.29,8,12,Math.PI/2).rotateY(0).translate(s-.36,y(s)+1.5,q*z),WHITE,2.7,y(s)-.6,.4],[new THREE.CylinderGeometry(.52,.3,.34,14,1,true).rotateZ(Math.PI/2).translate(s-.5,y(s)+1.87,q*z),WHITE,2.7,y(s)-.6,.4],[new THREE.CircleGeometry(.46,14).rotateY(-Math.PI/2).translate(s-.55,y(s)+1.87,q*z),'#8c2f22',2.7,y(s)-.6,.1]); }
    L.push([rod([19.4,y(19)+.45,0],[22.4,y(22)+.45,q*7.4],.10,.10,5),WHITE,3,y(20)-1,.3]);
    { const g=new THREE.BoxGeometry(8.0,.95,.10).rotateY(-q*Math.atan2(7.4,3)).translate(20.9,y(20.9)+.4,q*3.7); L.push([g,WHITE,3,y(20)-1,.3]); }
  }
  L.push([new THREE.BoxGeometry(4.4,1.0,4.6).translate(27.5,y(27)+.45,0),WHITE,3.7,y(27)-1,.3],[new THREE.BoxGeometry(4.0,.12,4.2).translate(27.5,y(27)+1.0,0),WOOD,2.6,y(27)-.4,.1]);
  return gather(L);
}
// De voormast met het kraaiennest en de toplamp. Voet op nul.
export function mast() {
  const W='#c99a5e';
  return gather([[rod([0,-1,0],[0,17,0],.46,.36,12),W],[rod([0,17,0],[0,30,0],.36,.12,10),W],[new THREE.CylinderGeometry(.95,.72,1.25,14,1,true).translate(-.35,11.5,0),'#efe9da',9,0,.4],[new THREE.CylinderGeometry(.72,.5,.12,14).translate(-.35,10.9,0),'#efe9da'],
    [rod([-.5,15.2,0],[-.5,15.9,0],.19,.19,10),'#d8a648',9,0,1],[orb(-.5,15.55,0,.25,.30,.25,undefined,10),'#fff0c8',9,0,1.4]]);
}

/* ---------- roestpegels ----------
   Plekken op de huid: onder het dek, onder elke patrijspoort, langs de naden en aan het anker. Vroege plekken eerst. */
export function icicles(count) {
  const list=[];
  for (let i=0; i<count; i++) {
    const side=rnd(i+2)<.84?1:-1, kind=rnd(i*1.9+5); let s=.2+44*rnd(i*3.3+1)**1.25, d;
    if (kind<.40) d=.10+.12*rnd(i+8); else if (kind<.62) d=2.12+.1*rnd(i+3); else if (kind<.82) { const p=PORTS[Math.floor(rnd(i+17)*PORTS.length)]; s=p[0]+(rnd(i+4)-.5)*.5; d=(1-p[1])*top(s)+.27; } else d=2.1+1.75*Math.ceil(rnd(i+6)*4)+.05;
    if (i<16) { s=ANCHOR[0]+(i%8-3.5)*.26; d=(1-ANCHOR[1])*top(s)+(i<8?1.42:-.55); }
    const v=1-d/top(s), sd=kind>=.62&&kind<.82?1:side, m=frame(s,v,sd,i<16?.45:.03), p=V().setFromMatrixPosition(m), n=V().setFromMatrixColumn(m,2);
    list.push({ p,turn:Math.atan2(n.x,n.z),long:(.35+2.5*rnd(i*7+1)**2.4)*(kind<.62?1:.65),wide:.10+.17*rnd(i+12),born:.25+2.1*rnd(i*5.1+3)**.9,tone:rnd(i+21) });
  }
  return list;
}
export function icicle() { // hangt vanaf nul naar beneden, lengte één; hobbelig zoals druipsteen
  const N=6, rows=[[1.15,.05],[1.0,-.10],[.62,-.26],[.74,-.44],[.40,-.66],[.30,-.84],[.05,-1]], pos=[], col=[], idx=[];
  rows.forEach(([r,y],i)=>{ for (let j=0; j<N; j++) { const a=j/N*tau+i*.35, k=r*(1+.28*Math.sin(a*2+i*1.7)); pos.push(Math.sin(a)*k,y,Math.cos(a)*k*.8+.35*(1+y)); const q=.62+.38*Math.sin(i*2.2+j)*.5+.2*(i/6); col.push(q,q,q); if (i<rows.length-1) { const p=i*N+j, o=i*N+(j+1)%N; idx.push(p,p+N,o,o,p+N,o+N); } } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------- het duikbootje ----------
   Wit met een rode toren, zeven meter lang. De neus wijst naar +x. */
export const BAR=[[2.30,1.42,-1.05],[2.42,1.46,-.38],[2.42,1.46,.38],[2.30,1.42,1.05]];
export function diver() {
  const RED='#e2442c', CREAM='#f4f1e8', STEEL='#9fb0ba', DARK='#1d2935', ring=(x,h,w,y=0)=>Array.from({ length:28 },(_,j)=>{ const a=-j/28*tau, c=Math.cos(a), s=Math.sin(a), e=.72; return [x,y+Math.sign(c)*Math.abs(c)**e*h,Math.sign(s)*Math.abs(s)**e*w]; });
  const rows=[[-3.75,.10,.12,.35],[-3.6,.30,.34,.32],[-3.0,.62,.74,.22],[-2.1,.92,1.08,.10],[-1.0,1.10,1.26,.02],[.3,1.14,1.30,0],[1.3,1.08,1.24,.02],[1.95,.92,1.08,.08],[2.25,.66,.80,.16],[2.32,.40,.5,.2]];
  const body=loft(rows.map(([x,h,w,y])=>ring(x,h,w,y)),{ color:(x,y,z)=>{ const c=new THREE.Color(CREAM); if (Math.abs(x+1.9)<.035||Math.abs(x-.15)<.035) c.multiplyScalar(.72); return c.toArray(); } });
  return bake((g,{ box,ball,disc,rod,curve,ring:hoop,group,plate })=>{
    const S=shine;
    // Titanium bol met drie kijkgaten.
    S(ball(g,'#a9b4b8',1.95,-.34,0,1.18,1.10,1.10),.85); for (const [a,b] of [[0,-.12],[.78,-.05],[-.78,-.05]]) { const d=V(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)), p=group(g,1.95+d.x*1.13,-.34+d.y*1.06,d.z*1.06); p.quaternion.setFromUnitVectors(V(0,0,1),d); S(hoop(p,DARK,0,0,.01,.235,.07),.7); S(ball(p,'#ffcf86',0,0,.0,.21,.21,.07),1); }
    // Toren met luik, mast en flitslicht.
    const sail=S(plate(g,RED,[[-1.35,0],[1.15,0],[.80,1.30],[-.75,1.30]],.62,.12),.6); sail.position.set(-.15,.95,0); S(box(g,CREAM,-.15,1.62,0,1.78,.20,.90,.05),.5); S(box(g,CREAM,-.14,2.36,0,1.45,.09,.80,.04),.5); S(disc(g,STEEL,-.05,2.45,0,.36,.12,.33,26),.8); S(hoop(g,'#e6edf0',-.05,2.56,0,.17,.028),1).rotation.x=Math.PI/2;
    S(rod(g,STEEL,[-.62,2.3,0],[-.80,3.35,0],.035),.7); S(ball(g,'#ffd27a',-.81,3.42,0,.08),1); S(rod(g,STEEL,[.45,2.35,0],[.45,2.75,0],.03),.7);
    // Lampenbalk boven de bol.
    S(curve(g,DARK,[[2.0,1.30,-1.35],[2.18,1.40,-.7],[2.22,1.42,0],[2.18,1.40,.7],[2.0,1.30,1.35]],.055),.5); for (const s of [-1,1]) S(rod(g,STEEL,[1.4,.80,s*.6],[2.18,1.38,s*.6],.045),.6);
    for (const [x,y,z] of BAR) { const c=S(disc(g,DARK,x-.13,y,z,.15,.30,.19,20),.6); c.rotation.z=-Math.PI/2; S(hoop(g,'#e6edf0',x+.02,y,z,.185,.026),1).rotation.y=Math.PI/2; }
    for (const s of [-1,1]) S(curve(g,RED,[[-2.6,.06,s*.93],[-1.6,-.02,s*1.185],[-.4,-.05,s*1.30],[.6,-.05,s*1.30],[1.25,-.04,s*1.245]],.07),.6);
    // Glijders, mandje en twee armen.
    for (const s of [-1,1]) { S(curve(g,DARK,[[2.35,-1.52,s*.85],[2.1,-1.72,s*.85],[1.4,-1.78,s*.85],[-1.7,-1.78,s*.85],[-2.2,-1.70,s*.85]],.085),.4); for (const x of [-1.3,.9]) S(rod(g,STEEL,[x,-1.76,s*.85],[x,-.9,s*.72],.06),.6);
      const A=[2.35,-1.05,s*.95], B=[3.25,-.80,s*1.12], C=[3.95,-1.25,s*.72]; S(ball(g,DARK,...A,.17),.6); S(rod(g,CREAM,A,B,.095),.6); S(ball(g,DARK,...B,.14),.6); S(rod(g,CREAM,B,C,.08),.6); S(ball(g,DARK,...C,.11),.6); for (const q of [-1,1]) S(curve(g,'#dfe7ee',[C,[C[0]+.2,C[1]+q*.15-.04,C[2]],[C[0]+.44,C[1]+q*.12-.09,C[2]],[C[0]+.54,C[1]+q*.02-.12,C[2]]],.035),1);
      // Zijschroeven in een koker, en drijvers.
      const t=group(g,-2.0,.95,s*1.32); S(hoop(t,RED,0,0,0,.38,.075),.7).rotation.y=Math.PI/2; S(ball(t,DARK,0,0,0,.17,.10,.10),.7); for (let i=0; i<3; i++) rod(t,STEEL,[0,0,0],[0,Math.cos(i/3*tau)*.36,Math.sin(i/3*tau)*.36],.024); S(rod(g,STEEL,[-2.0,.7,s*.7],[-2.0,.95,s*1.25],.07),.6); }
    for (let i=0; i<5; i++) S(rod(g,'#c9d3db',[2.5+i*.22,-1.62,-.5],[2.5+i*.22,-1.62,.5],.022),.7); for (const s of [-1,1]) for (const h of [-1.62,-1.36]) S(rod(g,'#c9d3db',[2.4,h,s*.5],[3.45,h,s*.5],.024),.7); for (const h of [-1.62,-1.36]) S(rod(g,'#c9d3db',[3.45,h,-.5],[3.45,h,.5],.024),.7);
    // Staart: vinnen en een schroef in een ring.
    for (const a of [0,Math.PI/2,Math.PI,-Math.PI/2]) { const f=group(g,-3.0,.30,0); f.rotation.x=a; const p=S(plate(f,RED,[[.35,.45],[-.55,.24],[-1.0,1.20],[-.45,1.20]],.07,.035),.6); p.position.z=0; }
    const duct=S(disc(g,CREAM,-4.0,.32,0,.86,.42,.80,36),.4); duct.geometry=new THREE.CylinderGeometry(.80,.90,.46,36,1,true); duct.rotation.z=Math.PI/2; S(hoop(g,RED,-3.78,.32,0,.88,.06),.7).rotation.y=Math.PI/2; S(hoop(g,RED,-4.22,.32,0,.81,.055),.7).rotation.y=Math.PI/2; for (let i=0; i<4; i++) { const p=box(g,'#c98b3a',-3.98,.32,0,.06,.70,.26,.02); p.geometry=p.geometry.clone().translate(0,.38,0).rotateY(.5); p.rotation.x=i/4*tau+.3; S(p,.8); } S(ball(g,DARK,-3.95,.32,0,.24,.15,.15),.7);
  },[[body,null,{ gloss:.55 }]]);
}
export function boulder() {
  const g=new THREE.IcosahedronGeometry(1,3), p=g.attributes.position, col=[]; for (let i=0; i<p.count; i++) { const x=p.getX(i), y=p.getY(i), z=p.getZ(i), k=.62+.75*noise(x*.9+3,y*.9+3,z*.9+3)+.22*noise(x*2.6,y*2.6+5,z*2.6); p.setXYZ(i,x*k*1.25,y*k*.72,z*k); const q=.55+.45*clamp(y*.6+.5); col.push(q,q,q); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.deleteAttribute('uv'); const n=[]; for (let i=0; i<p.count; i++) n.push(p.getX(i)/1.25**2,p.getY(i)/.72**2,p.getZ(i)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.normalizeNormals(); return g;
}
export { gather };
