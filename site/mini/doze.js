/* Een slapende hond, een kat die alles ziet en een vlo met een zweetband. Alles in centimeters, neus naar +z.
   Het nulpunt van de hond ligt op de vloer, recht onder de plek op haar voorhoofd waar de vlo afzet (hoogte BROW). */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';

export const BROW=17.5, SNOUT=10.5; // voorhoofd: hier slaapt hij. Snuit: hier zet hij af (z), zodat de neus al na een paar centimeter voorbij is.
const GOLD='#d8984e', DEEP='#a9622b', CREAM='#f6e2ba', INK='#2a1a18', mix=(a,b,k)=>a+(b-a)*k;
const flow=(x,y,z,f)=>{ const w=(noise(x*.16*f+5,y*.16*f,z*.13*f)-.5)*2.4; return (noise((x+w*2)*.62*f,(y-w)*.62*f,z*.17*f+w)-.5)*1.0+(noise(x*1.5*f,y*1.5*f,z*.42*f)-.5)*.34; };

/* ---------- hond ---------- : kin op het kleed, voorpoten ernaast, oren als kussens */
export function* dogHead() {
  const h=new Clay(GOLD,2.4); h.ball([0,10.2,-4.5],[9.4,7.6,9.4]).ball([4.9,8.0,-1.5],[5.0,5.4,6.0],{ both:true }).ball([0,6.7,6.5],[4.9,4.3,8.6],{ c:CREAM,edge:2.2 }).ball([2.5,4.8,9.2],[3.1,2.9,5.2],{ both:true,c:CREAM,k:1.4 }).ball([0,3.4,6.5],[3.6,2.2,6.8],{ c:CREAM,k:1.2 }).ball([3.6,13.6,1.4],[2.5,1.6,2.0],{ both:true,k:1.8 }).ball([0,8.4,13.0],[2.5,2.0,2.2],{ c:CREAM,k:1.0 });
  h.ball([5.0,10.6,3.7],[2.3,1.15,1.7],{ both:true,cut:true,k:1.1,rot:[0,.45,-.18] }).ball([4.8,10.5,3.1],[2.1,1.35,1.6],{ both:true,k:.45,rot:[0,.45,-.18],c:'#c98644' }); // oogkas en dicht ooglid
  h.paint([0,15.5,1.5],[2.0,4.5,6.5],'#efc583',{ soft:.7,power:.8 }).paint([3.6,13.8,2.2],[1.7,.9,1.6],CREAM,{ both:true,soft:.6,power:.55 }).paint([6.5,4.6,1],[4,3.5,5],CREAM,{ both:true,soft:.7,power:.7 }).paint([5,10.2,4.4],[3.0,1.8,1.6],DEEP,{ both:true,soft:.8,power:.40 });
  h.rough((x,y,z)=>flow(x,y,z,1)*mix(.30,.10,smooth(3,9,z))*smooth(1.6,4.2,Math.hypot(Math.abs(x)-5,y-10.6,z-4)));
  const skull=yield* h.sculpt({ cell:.78,box:[-12,.3,-15.5,12,19.5,16.5],floor:0,shade:.75 }), face=[];
  face.push([orb(0,9.15,14.6,1.75,1.25,1.15,[-.2,0,0],22),'#241a1c',{ gloss:.55 }],[orb(0,10.0,14.7,1.0,.28,.5,[-.3,0,0],12),'#5a4a4c',{ gloss:.7 }]); for (const k of [-1,1]) face.push([orb(k*.80,8.95,15.55,.36,.30,.22,[0,k*.5,0],10),'#070405']);
  face.push([wire([[0,7.9,15.0],[0,6.5,14.8],[0,5.7,14.4]],.10,5,8),INK],[wire([[-4.5,4.6,8.8],[-3.2,4.3,12.0],[-1.5,5.0,14.0],[0,5.8,14.4],[1.5,5.0,14.0],[3.2,4.3,12.0],[4.5,4.6,8.8]],.11,5,40),'#4d2c22']);
  for (const k of [-1,1]) { const lid=[[k*2.9,10.35,4.75],[k*3.9,9.62,5.05],[k*5.1,9.42,4.75],[k*6.2,9.72,3.9],[k*6.9,10.25,2.9]]; face.push([wire(lid,.17,6,22),INK]); for (let i=0; i<6; i++) { const q=.25+i*.13, a=Math.min(3,Math.floor(q*4)), e=q*4-a, p=lid[a].map((v,j)=>mix(v,lid[a+1][j],e)); face.push([wire([p,[p[0]+k*.35,p[1]-.45,p[2]+.42],[p[0]+k*.75,p[1]-.50,p[2]+.72]],.045,3,5),INK]); }
    for (let i=0; i<7; i++) { const y=5.2+.55*(i%3), z=10.6+.55*(i>>1); face.push([wire([[k*3.6,y,z],[k*6.6,y+.5-i*.2,z+.7],[k*(9.2+(i%3)),y-.6-i*.3,z-.6]],.028,3,9),i%3?'#fff6e2':'#6b4a34']); } }
  return { skull,face:join(face) };
}
export function* dogEar() { const e=new Clay(DEEP,1.4); e.ball([2.2,-.2,.4],[3.2,1.7,3.2],{ c:GOLD,edge:2 }).ball([5.4,-3.6,1.2],[2.6,4.8,4.4],{ rot:[.05,.15,.62] }).ball([7.0,-7.6,2.0],[1.7,4.0,3.7],{ rot:[.08,.1,.20] }); e.rough((x,y,z)=>flow(z,y,x,1.1)*.45); return yield* e.sculpt({ cell:.80,box:[-1.6,-13,-4.6,10.5,2.4,7],shade:.7 }); }
export function* dogBody() {
  const b=new Clay(GOLD,5); b.ball([0,13,-24],[13,12.5,16]).ball([2,14.5,-46],[14.5,13.5,22]).ball([4,13,-66],[16.5,13,15]).limb([0,11,-20],[0,10,-10],9.5,8.4,{ k:4 });
  for (const s of [-1,1]) b.limb([s*12,8,-22],[s*14.6,3.9,-3],4.8,3.3,{ k:3 }).ball([s*14.4,3.2,3.2],[3.5,2.9,4.6],{ k:1.6,c:CREAM,edge:3 });
  b.ball([19,9.5,-62],[8,9,14],{ k:4,rot:[0,.25,0] }).limb([23,4,-62],[25,3.6,-42],3.6,3.0,{ k:3 }).ball([25,3.2,-38],[3.4,2.8,5],{ k:1.5,c:CREAM,edge:3 }).tube([[6,9,-79],[-9,6,-86],[-24,4.4,-78],[-30,4,-64],[-27,4,-53]],[4.4,3.8,3.8,3.2,1.6],{ k:3 }).paint([-28,4,-55],[5,5,6],CREAM,{ soft:.6 });
  for (const s of [-1,1]) for (const q of [-1.1,1.1]) b.limb([s*14.4+q,4.4,7.2],[s*14.4+q*1.25,1.2,8.3],.32,.32,{ cut:true,k:.9 });
  b.rough((x,y,z)=>flow(x,y,z,.46)*1.0*smooth(2.4,7,y+Math.max(0,-z-4)*.3)); return yield* b.sculpt({ cell:2.0,box:[-36,-.4,-92,32,30.5,9.5],floor:0,shade:.7 });
}
// Losse haren op voorhoofd of snuit, verdeeld over de echte huid. Terug: plaatsen als matrices.
export function forelock(skull,count,{ mid=.6,narrow=.9,reach=7.6,low=11.5,front=5.6,tall=1 }={}) {
  const P=skull.attributes.position, N=skull.attributes.normal, I=skull.index.array, a=V(), b=V(), c=V(), n=V(), t=V(), s=V(), area=[], tri=[]; let sum=0;
  for (let i=0; i<I.length; i+=3) { a.fromBufferAttribute(P,I[i]); const r=Math.hypot(a.x,(a.z-mid)*narrow); if (a.y<low||r>reach||a.z>front) continue; b.fromBufferAttribute(P,I[i+1]).sub(a); c.fromBufferAttribute(P,I[i+2]).sub(a); sum+=b.cross(c).length()*(2.0-r/reach*1.5); area.push(sum); tri.push(i); }
  const out=[], M=new THREE.Matrix4(); let k=0; for (let q=0; q<count; q++) { const want=(q+rnd(q))/count*sum; while (k<area.length-1&&area[k]<want) k++; const i=tri[k]; let u=rnd(q+.3), v=rnd(q+.7); if (u+v>1) { u=1-u; v=1-v; } a.fromBufferAttribute(P,I[i]).multiplyScalar(1-u-v).addScaledVector(b.fromBufferAttribute(P,I[i+1]),u).addScaledVector(b.fromBufferAttribute(P,I[i+2]),v); n.fromBufferAttribute(N,I[i]);
    const w=noise(a.x*.35+3,1,a.z*.35)-.5; t.set(a.x*.10+w*1.4+(rnd(q*3)-.5)*.6,.25,-1+.8*(rnd(q*5)-.5)).addScaledVector(n,-t.dot(n)).normalize(); s.crossVectors(n,t).normalize(); const l=(.62+.62*rnd(q*7)+.35*smooth(1.2,5,Math.hypot(a.x,a.z)))*smooth(front+.6,front-2.6,a.z)*tall, f=.8+.5*rnd(q*11); if (Math.hypot(a.x,a.z-.1)<.32) continue; out.push(new THREE.Matrix4().makeBasis(s.clone().multiplyScalar(f),n.clone().multiplyScalar(l),t.clone().multiplyScalar(l)).setPosition(a.x-n.x*.08,a.y-n.y*.08,a.z-n.z*.08)); }
  return out;
}
// Eén haar: wortel op nul, omhoog langs +y en omgebogen naar +z.
export function strand() { const g=new THREE.BufferGeometry(), pos=[], nor=[], col=[], idx=[], at=[[0,0,.026],[.42,.10,.025],[.76,.36,.019],[.92,.78,0]]; at.forEach(([y,z,w],i)=>{ for (const s of i<3?[-1,1]:[0]) { pos.push(s*w,y,z); nor.push(s*.35,.90,.25); const l=[.62,.84,1.0,1.12][i]; col.push(l,l,l); } }); for (let i=0; i<2; i++) { const p=i*2; idx.push(p,p+1,p+2,p+1,p+3,p+2); } idx.push(4,5,6); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); return g; }

/* ---------- kat ---------- : zit rechtop en volgt de sprong met haar hele kop */
export function* cat() {
  const G='#8d8f9c', D='#565a6a', W='#f3efe6', c=new Clay(G,2.0); c.ball([0,9.5,-3],[8.0,10,9.6]).limb([0,12,1],[0,22,2.8],6.6,4.8).limb([3.2,13,6],[3.0,1.8,7.6],2.4,1.7,{ both:true,k:1.4 }).ball([3.0,1.4,9.0],[2.1,1.4,2.6],{ both:true,c:W,k:.7 }).ball([7.0,3.4,2],[3.4,3.4,6.4],{ both:true,k:1.6 }).ball([7.4,1.3,7.0],[1.9,1.3,2.8],{ both:true,c:W,k:.7 }).tube([[-2,2.5,-12],[-9,2,-11],[-12.5,1.9,-3],[-10.5,1.9,5],[-5,1.8,10.5]],[2.2,1.9,1.8,1.7,1.4],{ k:1 });
  c.paint([0,15.5,7.5],[3.6,7,3.4],W,{ soft:.4 }); for (let i=0; i<5; i++) c.paint([7.6,5+i*2.9,-4-i*.3],[2.6,.55,6.2],D,{ both:true,soft:.5,power:.75 }); c.rough((x,y,z)=>flow(x,y,z,1)*.34); const body=yield* c.sculpt({ cell:1.15,box:[-15.5,-.2,-15,11.5,28,13.5],floor:0,shade:.7 });
  const h=new Clay(G,1.5); h.ball([0,0,0],[5.7,4.9,5.2]).ball([2.6,-1.4,2.4],[3.0,2.6,2.9],{ both:true }).ball([1.25,-1.9,4.6],[1.7,1.35,1.5],{ both:true,c:W,k:.6 }).ball([0,-3.0,3.6],[2.0,1.3,1.8],{ c:W,k:.6 }).limb([3.4,3.2,-.8],[4.9,7.4,-1.4],2.3,.35,{ both:true,k:.7 }).limb([3.5,3.4,.5],[4.8,6.8,-.6],1.3,.15,{ both:true,cut:true,k:.4 }); for (const x of [0,1.5]) h.paint([x,4.3,2.4],[.42,1.5,2.4],D,{ both:x>0,soft:.4 }); h.paint([5,-.6,2],[1.2,.35,2.4],D,{ both:true,soft:.5 }).paint([0,-.4,5],[1.3,2.2,1.5],W,{ soft:.5,power:.8 }); h.rough((x,y,z)=>flow(x,y,z,1.4)*.16*smooth(4.4,2.6,z));
  const L=[[yield* h.sculpt({ cell:.66,box:[-6.8,-5.2,-6,6.8,8.4,6.8],shade:.6 })]]; L.push([orb(0,-1.0,5.95,.72,.45,.4),'#d98a86',{ gloss:.5 }]); for (const k of [-1,1]) { L.push([orb(k*2.25,.55,4.15,1.32,1.32,.85,[0,k*.35,0],18),'#d5c14c',{ gloss:.9 }],[orb(k*2.33,.55,4.55,.66,.98,.6,[0,k*.35,0],14),'#0c0a0d',{ gloss:1 }],[orb(k*2.33-.35,1.05,5.12,.22),[2.4,2.4,2.3]],[wire([[k*1.0,1.15,4.75],[k*2.3,2.0,4.75],[k*3.6,1.15,3.95]],.16,5,12),'#3a3a46'],[wire([[0,-1.4,6.0],[k*.5,-2.0,5.9],[k*1.3,-1.8,5.7]],.07,4,8),'#4a3a3c']); for (let i=0; i<4; i++) L.push([wire([[k*1.8,-1.7-.3*i,5.4],[k*5,-1.2-.6*i,5.6],[k*8.4,-1.2-1.1*i,4.4]],.035,3,8),'#fbf7ee']); }
  return { body,head:join(L) };
}

/* ---------- vlo ---------- : een lijf van lengte 1, neus naar +z. Poten los, zodat hij echt springt. */
const lump=(a,b,ra,rb,color,o)=>{ const A=V(...a), d=V(...b).sub(A), l=d.length(), pts=[]; for (let i=0; i<=5; i++) pts.push(new THREE.Vector2(Math.max(1e-4,Math.sin(i/5*Math.PI/2)*ra),-Math.cos(i/5*Math.PI/2)*ra)); for (let i=0; i<=5; i++) pts.push(new THREE.Vector2(Math.max(1e-4,Math.cos(i/5*Math.PI/2)*rb),l+Math.sin(i/5*Math.PI/2)*rb)); return [new THREE.LatheGeometry(pts,12).applyMatrix4(new THREE.Matrix4().compose(A,new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1))),color,o]; };
export function* flea() {
  const C='#b4632d', D='#7a3b1c', L='#e0a062', RED='#e23b32', g={ gloss:.5 };
  const b=new Clay(C,.09); b.ball([0,0,-.02],[.170,.215,.30]).ball([0,.02,-.20],[.175,.225,.22]).ball([0,.045,.24],[.150,.165,.150]).paint([0,-.17,.02],[.15,.12,.34],L,{ soft:.5 }); for (let i=0; i<5; i++) b.paint([0,.02,-.36+i*.105],[.30,.34,.013],D,{ soft:.9,power:.8 });
  b.rough((x,y,z)=>z<.16?.010*Math.abs(Math.sin((z+.36)/.105*Math.PI)):0); const body=yield* b.sculpt({ cell:.025,box:[-.24,-.26,-.46,.24,.30,.42],shade:.6 }), B=[[body,null,{ gloss:.42 }]];
  for (const k of [-1,1]) { B.push([orb(k*.088,.098,.325,.080,.092,.066,[-.15,k*.30,0],22),'#fffdf6',{ gloss:.9 }],[orb(k*.092,.100,.378,.045,.055,.026,[-.15,k*.30,0],18),'#20120e',{ gloss:1 }],[orb(k*.092-.016,.126,.402,.0145),[3.4,3.3,3.1]],[orb(k*.092+.014,.080,.402,.007),[1.6,1.6,1.5]],[wire([[k*.038,.222,.352],[k*.09,.226,.356],[k*.155,.186,.312]],.0125,5,8),D],[orb(k*.125,.005,.335,.034,.022,.018,[0,k*.6,0],10),'#ee8a62']);
    B.push([wire([[k*.05,.20,.28],[k*.09,.30,.36],[k*.15,.345,.44]],.010,5,10),D],[orb(k*.15,.35,.445,.021),RED,{ gloss:.6 }]); }
  B.push([wire([[-.062,-.012,.378],[-.03,-.040,.392],[0,-.046,.396],[.03,-.040,.392],[.062,-.012,.378]],.0085,5,14),'#4a1d14'],[orb(0,.030,.400,.020,.014,.012,undefined,10),D,g]);
  { const ring=[]; for (let i=0; i<=30; i++) { const a=i/30*tau; ring.push([Math.sin(a)*.150,.172+.030*Math.cos(a)*-1+.016,.235+Math.cos(a)*.128]); } const band=(dy)=>ring.map(([x,y,z])=>[x*1.02,y+dy,z*1.0]); for (const [dy,c] of [[-.018,RED],[0,'#fff4e6'],[.018,RED]]) B.push([wire(band(dy),.0135,5,60),c]); }
  // Voorpootjes: twee vooruit, twee opzij, met witte handschoentjes.
  for (const k of [-1,1]) for (const [a,m,e] of [[[.10,-.11,.20],[.19,-.17,.33],[.15,-.10,.47]],[[.13,-.13,.05],[.27,-.21,.12],[.33,-.15,.26]]]) { const w=p=>[k*p[0],p[1],p[2]]; B.push(lump(w(a),w(m),.036,.026,C,g),lump(w(m),w(e),.026,.018,C,g),[orb(...w(e),.036,.034,.040,undefined,10),'#fffaf0']); }
  const thigh=join([lump([0,0,0],[0,.30,-.13],.082,.050,C,g),[orb(0,.12,-.05,.10,.17,.10,[-.4,0,0],14),C,g]]), shin=join([lump([0,0,0],[0,-.36,-.16],.044,.026,C,g),...[.3,.55,.8].map(q=>lump([0,-.36*q,-.16*q-.03],[0,-.36*q-.03,-.16*q-.075],.010,.003,D))]);
  const shoe=new Clay('#fffaf0',.02); shoe.ball([0,.010,.050],[.048,.040,.105]).ball([0,.040,-.015],[.043,.052,.052]).slab([0,-.030,.040],[.098,.026,.225],.012,{ c:RED,k:.006,edge:.004 }).paint([0,.03,-.055],[.06,.05,.02],RED,{ soft:.2 }).paint([.05,.01,.04],[.012,.018,.05],RED,{ both:true,soft:.2 }); const S=[[yield* shoe.sculpt({ cell:.016,box:[-.07,-.055,-.085,.07,.105,.175],shade:.4 })]]; for (let i=0; i<3; i++) S.push([wire([[-.026,.052-.008*i,.028+.026*i],[0,.060-.009*i,.034+.026*i],[.026,.052-.008*i,.028+.026*i]],.0055,4,6),RED]);
  const tail=(()=>{ const pos=[], idx=[]; for (let i=0; i<=8; i++) { const q=i/8; for (const s of [-1,1]) pos.push(s*(.016+.012*q),.02*Math.sin(q*5),-.34*q); if (i) { const p=i*2; idx.push(p-2,p-1,p,p-1,p+1,p); } } const G=new THREE.BufferGeometry(); G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); G.setIndex(idx); G.computeVertexNormals(); return join([[G,RED]]); })();
  return { body:join(B),thigh,shin,shoe:join(S),tail };
}
