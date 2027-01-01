/* Een renaissancebed met een slaper onder een lappendeken: je ziet alleen zijn slaapmuts. In meters, het hoofdeinde bij x = -1,6, de vloer op y = 0, de kijker aan de kant van +z. */
import * as THREE from 'three';
import { Clay, join, noise, orb } from '../clay.js';
import { shine } from '../craft.js';
import { slow } from '../slow.js';
import { smooth } from './diorama.js';
import { lean } from './leanparts.js';
import { tau } from './kit.js';

export const HEAD=-1.58, FOOT=.78, NEAR=.20, FAR=-1.38, TOP=.80, MID=-.58, NEST=[FOOT,1.50,NEAR+.03];
const WOOD='#7a4526', DARK='#552d1a', PALE='#9a5e34', GOLD='#d9a441';
const bump=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
// Hoogte van de deken: schouders, buik, knieën en twee voeten die omhoog steken.
export function cover(x,z) {
  const torso=bump(z,MID,.27)*smooth(.30,-.05,x)*(.27+.05*bump(x,-.42,.22)-.03*bump(x,-.1,.15)), legs=(bump(z,MID-.13,.12)+bump(z,MID+.13,.12))*smooth(-.25,.10,x)*smooth(.62,.44,x)*(.17+.03*bump(x,.05,.1)), feet=(bump(z,MID-.15,.085)+bump(z,MID+.16,.085))*bump(x,.47,.085)*.17;
  const px=Math.abs(Math.sin((x+1)*Math.PI/.235)), pz=Math.abs(Math.sin((z-NEAR)*Math.PI/.235)), edge=smooth(NEAR+.01,NEAR-.10,z);
  return TOP+Math.max(torso,0)+legs+feet+.030*Math.pow(px*pz,.55)*(.4+.6*edge)+.016*(noise(x*5,2,z*5)-.5)-.05*(1-edge);
}
const WIDE=NEAR-FAR, HANG=.44;
// s loopt van achter naar voren over het bed en dan langs de zijkant omlaag.
export function quiltAt(x,s) { if (s<WIDE) { const z=FAR+s; return [x,cover(x,z),z]; } const d=s-WIDE, k=Math.min(1,d/.07), fold=.018*Math.sin(x*21+2*Math.sin(x*5))*smooth(0,.3,d), px=Math.abs(Math.sin((x+1)*Math.PI/.235)), pz=Math.abs(Math.sin(d*Math.PI/.235)); return [x,cover(x,NEAR)-d*(.55+.45*k)+.02*Math.sin(x*9)*smooth(.25,.44,d),NEAR+.100*Math.sin(k*Math.PI/2)+fold+.022*Math.pow(px*pz,.55)]; }
export const QUILT={ from:-.96,to:.67,long:WIDE+HANG };
const quilt=slow(function*() {
  const A=92, B=100, P=[], U=[], I=[]; for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const u=i/A, s=j/B*QUILT.long, x=QUILT.from+u*(QUILT.to-QUILT.from); let [a,b,c]=quiltAt(x,s); const roll=smooth(.06,0,u); b-=roll*.10; P.push(a-.02*roll,b,c); U.push(x+1,s); if (i<A&&j<B) { const q=j*(A+1)+i; I.push(q,q+A+1,q+1,q+1,q+A+1,q+A+2); } if (!i&&j%20===0) yield; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('lap',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1),3)); return g;
});
// Kussens, matras en het laken.
const linen=slow(function*() {
  const c=new Clay('#fbf3e6',.03), P=[-1.27,.90,MID]; c.ball(P,[.27,.13,.64],{ rot:[0,0,.10],k:.08 }).slab(P,[.44,.13,1.18],.06,{ rot:[0,0,.10],k:.09 }).ball([-1.40,.99,MID],[.16,.17,.60],{ k:.07 });
  c.rough((x,y,z)=>{ const d=Math.hypot(x+1.17,(z-MID)*.8), a=Math.atan2(z-MID,x+1.17); return .010*Math.sin(a*13+3*noise(x*4,1,z*4))*smooth(.16,.28,d)+.014*(noise(x*9,y*9,z*9)-.5); });
  const soft=yield* c.sculpt({ cell:.030,box:[-1.64,.70,-1.30,-.94,1.25,.14],shade:.6 });
  return join([[soft],[lean({ round:.05 })((g,{ box,ball })=>{ box(g,'#efe3cf',-.43,.62,(NEAR+FAR)/2,2.26,.28,WIDE-.04,.08); })]]);
});
// Slaapmuts: een lange gestreepte punt die over de rand van het bed hangt.
const LINE=[[-1.00,.965,MID+.01],[-1.13,1.015,MID+.02],[-1.245,1.035,MID+.07],[-1.33,1.03,MID+.19],[-1.345,.985,MID+.36],[-1.30,.935,MID+.54],[-1.245,.90,MID+.70],[-1.21,.855,NEAR+.055],[-1.20,.74,NEAR+.105],[-1.205,.62,NEAR+.105]], SIZE=[.158,.172,.166,.142,.110,.085,.064,.050,.038,.026];
const cap=slow(function*() {
  const curve=new THREE.CatmullRomCurve3(LINE.map(p=>new THREE.Vector3(...p))), N=92, S=22, P=[], C=[], I=[], T=new THREE.Vector3(), a=new THREE.Vector3(), b=new THREE.Vector3(), up=new THREE.Vector3(0,1,0), p=new THREE.Vector3(), c=new THREE.Color(), total=curve.getLength();
  for (let i=0; i<=N; i++) { const t=i/N; curve.getPoint(t,p); curve.getTangent(t,T); a.crossVectors(T,Math.abs(T.y)>.9?b.set(1,0,0):up).normalize(); b.crossVectors(a,T).normalize(); const q=t*(SIZE.length-1), j=Math.min(SIZE.length-2,q|0), r=(SIZE[j]+(SIZE[j+1]-SIZE[j])*(q-j)), d=t*total, band=d<.085, stripe=Math.floor((d-.085)/.078)%2;
    for (let k=0; k<S; k++) { const g=k/S*tau, w=r*(1+(band?.07:.018*Math.sin(d*26+g*2))+.03*noise(Math.cos(g)*2,d*9,Math.sin(g)*2)+(band?.02*Math.sin(g*22):0))*(Math.sin(g)<-.3?.90:1); P.push(p.x+(a.x*Math.cos(g)+b.x*Math.sin(g))*w,p.y+(a.y*Math.cos(g)+b.y*Math.sin(g))*w,p.z+(a.z*Math.cos(g)+b.z*Math.sin(g))*w); c.set(band||stripe?'#fff4e0':'#d8342f').multiplyScalar(.84+.16*Math.sin(g)); C.push(c.r,c.g,c.b); if (i<N) { const m=(k+1)%S; I.push(i*S+k,(i+1)*S+k,i*S+m,i*S+m,(i+1)*S+k,(i+1)*S+m); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(I); g.computeVertexNormals();
  const pom=new Clay('#fff6e6',.02); pom.ball([0,0,0],.072).rough((x,y,z)=>.030*(noise(x*60,y*60,z*60)-.4)); const ball=yield* pom.sculpt({ cell:.0125,box:[-.11,-.11,-.11,.11,.11,.11],shade:.5 });
  return join([[g],[ball.translate(-1.205,.555,NEAR+.108)]]);
});
const frame=slow(function*() { return lean({ round:.05,ball:[14,9,9,6],rod:8 })((g,{ box,ball,lathe,disc,plate,ring,group,curve })=>{
  const post=(x,z,h)=>{ const L=[[0,0],[.075,0],[.085,.05],[.055,.10],[.075,.17],[.075,.30]]; const m=shine(lathe(g,WOOD,L,16),.35); m.position.set(x,0,z); box(g,WOOD,x,.49,z,.15,.42,.15,.012); for (const [a,b] of [[0,1],[1,0]]) ball(g,GOLD,x+a*.078,.50,z+b*.078,a?.012:.038,.038,b?.012:.038);
    const t=h-.70, M=[[.07,.70],[.085,.72],[.085,.75],[.045,.79],[.040,.84],[.066,.70+t*.34],[.072,.70+t*.42],[.058,.70+t*.48],[.036,.70+t*.54],[.050,.70+t*.58],[.036,.70+t*.62],[.040,.70+t*.80],[.060,h-.10],[.080,h-.075],[.080,h-.04],[.03,h-.02],[0,h-.02]]; const n=shine(lathe(g,WOOD,M,18),.4); n.position.set(x,0,z); for (const y of [.70+t*.42,.70+t*.58,h-.055]) { const r=shine(ring(g,GOLD,x,y,z,y>h-.06?.082:y>.70+t*.5?.052:.074,.008),.7); r.rotation.x=Math.PI/2; } for (let i=0; i<8; i++) { const a=i/8*tau; ball(g,PALE,x+Math.cos(a)*.058,.70+t*.30,z+Math.sin(a)*.058,.016,.10,.016); } };
  post(HEAD,NEAR+.03,2.12); post(HEAD,FAR-.03,2.12); post(FOOT,NEAR+.03,1.50); post(FOOT,FAR-.03,1.50); for (const z of [NEAR+.03,FAR-.03]) { const f=shine(lathe(g,GOLD,[[0,0],[.04,0],[.065,.05],[.05,.10],[.02,.13],[.012,.17],[0,.18]],14),.7); f.position.set(HEAD,2.10,z); }
  const f=shine(lathe(g,GOLD,[[0,0],[.04,0],[.065,.05],[.05,.10],[.02,.13],[.012,.17],[0,.18]],14),.7); f.position.set(FOOT,1.48,FAR-.03);
  // Hoofdbord: een boog met een schelp en gesneden ranken.
  const arch=(r,y,w,n=20)=>[[-w,.45],[-w,y],...Array.from({ length:n+1 },(_,i)=>{ const a=Math.PI*(1-i/n); return [Math.cos(a)*r,y+Math.sin(a)*r*.62]; }),[w,y],[w,.45]], M=(NEAR+FAR)/2, W=WIDE/2;
  const panel=(c,pts,x,d)=>{ const p=plate(g,c,pts,d,.01); p.rotation.y=Math.PI/2; p.position.set(x,0,M); return p; }; panel(WOOD,arch(W-.05,1.50,W),HEAD,.07); panel(DARK,arch(W-.17,1.46,W-.14),HEAD+.045,.03); panel(PALE,arch(W-.21,1.44,W-.18),HEAD+.055,.03);
  for (let i=0; i<11; i++) { const a=Math.PI*(.06+.88*i/10), l=.33, e=ball(g,i%2?'#a96a3a':'#b87843',HEAD+.085,1.50+Math.sin(a)*l*.55,M+Math.cos(a)*l*.55,.028,l*.52,.034); e.rotation.x=-(a-Math.PI/2); } ball(g,GOLD,HEAD+.10,1.49,M,.04,.055,.055);
  for (const s of [-1,1]) { curve(g,GOLD,[[HEAD+.085,1.42,M+s*.10],[HEAD+.085,1.30,M+s*.22],[HEAD+.085,1.34,M+s*.38],[HEAD+.085,1.47,M+s*.42],[HEAD+.085,1.49,M+s*.33],[HEAD+.085,1.42,M+s*.31]],.011); curve(g,GOLD,[[HEAD+.085,1.28,M+s*.20],[HEAD+.085,1.18,M+s*.34],[HEAD+.085,1.24,M+s*.48],[HEAD+.085,1.31,M+s*.44]],.009); }
  // Voetbord en zijplank met een rij rozetten.
  const low=plate(g,WOOD,[[-W,.34],[-W,.92],[-W*.5,.96],[0,1.04],[W*.5,.96],[W,.92],[W,.34]],.06,.01); low.rotation.y=Math.PI/2; low.position.set(FOOT,0,M); const rail=(z,s)=>{ box(g,WOOD,(HEAD+FOOT)/2,.44,z,FOOT-HEAD,.24,.07,.01); box(g,PALE,(HEAD+FOOT)/2,.565,z+s*.012,FOOT-HEAD-.14,.025,.075); box(g,PALE,(HEAD+FOOT)/2,.325,z+s*.012,FOOT-HEAD-.14,.025,.075); if (s>0) for (let i=0; i<9; i++) { const x=HEAD+.26+i*.23; for (let k=0; k<6; k++) { const a=k/6*tau; ball(g,PALE,x+Math.cos(a)*.032,.445+Math.sin(a)*.032,z+.04,.022,.022,.012); } ball(g,GOLD,x,.445,z+.046,.016,.016,.012); } }; rail(NEAR+.03,1); rail(FAR-.03,-1);
  for (const s of [-1,1]) for (let k=0; k<5; k++) ball(g,PALE,FOOT+.04,.66,M+s*(.12+k*.13),.014,.14,.030);
}); });
// Pantoffels, kruk met kandelaar en een boek.
const things=slow(function*() {
  const s=new Clay('#b8433f',.03); s.ball([0,.030,0],[.052,.026,.135]).ball([0,.066,.055],[.056,.046,.082]).ball([0,.105,-.025],[.040,.046,.085],{ cut:true,k:.02 }).ball([0,.050,.150],[.022,.022,.035],{ k:.03 }).ball([0,.074,.172],[.014,.026,.014],{ k:.02 }).paint([0,.085,-.01],[.055,.012,.10],'#f2d9a4',{ soft:.5 }); const shoe=yield* s.sculpt({ cell:.0125,box:[-.09,-.01,-.17,.09,.14,.22],floor:0,shade:.6 }), at=(g,x,z,a)=>g.clone().rotateY(a).translate(x,0,z);
  return join([[at(shoe,-.60,.62,.30)],[at(shoe,-.38,.72,-.15)],[lean({ round:.03,ball:[12,8,8,6],rod:8 })((g,{ box,disc,lathe,rod,ball })=>{ const X=-1.38, Z=.68; disc(g,WOOD,X,.50,Z,.20,.045,.20,26); disc(g,PALE,X,.515,Z,.205,.02,.205,26); for (let i=0; i<3; i++) { const a=i*tau/3+.4; rod(g,DARK,[X+Math.cos(a)*.12,.49,Z+Math.sin(a)*.12],[X+Math.cos(a)*.20,0,Z+Math.sin(a)*.20],.020); } const b=box(g,'#356a76',X+.07,.555,Z+.06,.17,.05,.22,.008); b.rotation.y=.5; const q=box(g,'#f4e7cb',X+.075,.555,Z+.062,.165,.036,.215); q.rotation.y=.5; const c=shine(lathe(g,GOLD,[[0,.525],[.070,.525],[.075,.54],[.03,.555],[.016,.60],[.026,.64],[.016,.68],[.040,.70],[.040,.712],[0,.712]],18),.7); c.position.set(X-.07,0,Z-.05); disc(g,'#fff4da',X-.07,.765,Z-.05,.017,.11,.015,12); rod(g,'#3a2a22',[X-.07,.82,Z-.05],[X-.066,.838,Z-.05],.0025); })]]);
});
// Veertje dat op zijn adem op en neer gaat.
export const feather=slow(function*() { const P=[], C=[], I=[], n=12; for (let i=0; i<=n; i++) { const v=i/n, w=.020*Math.sin(Math.PI*Math.min(1,v*1.05))**.6*(1-.3*v)+.0008; for (const s of [-1,0,1]) { P.push(s*w,(v-.5)*.15,.020*Math.sin(v*2.6)-.006*s*s); const l=s?1:.86; C.push(l,l,l*1.02); } if (i<n) for (const k of [0,1]) { const a=i*3+k; I.push(a,a+1,a+3,a+1,a+4,a+3); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(I); g.computeVertexNormals(); return g; });
// Roodborstje: kop los van het lijf, snavel naar +z, twaalf centimeter hoog; en een hongerig jong.
export const robin=slow(function*() {
  const b=new Clay('#7c5a40',.014); b.ball([0,.046,0],[.033,.036,.046],{ rot:[-.35,0,0] }).ball([0,.046,.020],[.028,.032,.030],{ c:'#e8622a',edge:.008 }).ball([0,.020,.006],[.024,.018,.030],{ c:'#f4e6d2',edge:.01 }).limb([0,.042,-.030],[0,.030,-.095],.012,.007,{ c:'#63452f' }).ball([.029,.046,-.012],[.010,.024,.038],{ both:true,rot:[-.35,0,0],c:'#63452f',k:.006 });
  const h=new Clay('#7c5a40',.010); h.ball([0,0,0],[.027,.026,.028]).ball([0,-.009,.013],[.023,.020,.019],{ c:'#e8622a',edge:.006 }); const body=yield* b.sculpt({ cell:.0062,box:[-.05,-.005,-.11,.05,.10,.06],shade:.4 }), skull=yield* h.sculpt({ cell:.0055,box:[-.04,-.04,-.04,.04,.04,.04],shade:.2 });
  const beak=(o)=>new THREE.ConeGeometry(.006,.024,6).rotateX(Math.PI/2+o).translate(0,-.002-o*.01,.036), eyes=[-1,1].flatMap(s=>[[orb(s*.019,.006,.016,.0062,.0066,.005,undefined,8),'#15100e',{ gloss:1 }],[orb(s*.021,.0085,.019,.0017,.0017,.0015,undefined,5),[2.5,2.5,2.5]]]);
  const c=new Clay('#a98a72',.010); c.ball([0,.012,0],[.020,.020,.020]).ball([0,.036,.003],[.016,.016,.016]); const chick=yield* c.sculpt({ cell:.0065,box:[-.03,-.012,-.03,.03,.06,.03],shade:.3 }); const mouth=[-1,1].map(s=>[new THREE.ConeGeometry(.012,.026,6).scale(1,1,.5).rotateX(s*.42).translate(0,.062,.004+s*.007),s>0?'#ffb02e':'#ff8a2a']);
  return { body:join([[body]]),head:join([[skull],[beak(0),'#3a2d26'],...eyes]),chick:join([[chick],...mouth]) };
});
export const BED={ quilt,linen,cap,frame,things };
