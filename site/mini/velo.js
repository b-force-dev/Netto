/* Een racefiets uit 1903: stalen frame, houten velgen, laag stuur met kurk, leren zadel. Aan het stuur hangen een pet en een stofbril.
   In meters, wielen op y=0, neus naar +z. Drie uitvoeringen: dichtbij, midden en een getekend plaatje voor ver weg. */
import * as THREE from 'three';
import { join, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';

export const WHEEL=.345, BAR=.94;
const STEEL='#c9c6c0', bb=[0,.285,-.05], seat=[0,.80,-.22], head=[0,.85,.35], low=[0,.725,.385];
export const COATS=[{ frame:'#23262e',cap:'#d9c39a',band:'#6b5138' },{ frame:'#8f2529',cap:'#59606e',band:'#33384a' },{ frame:'#1f5a49',cap:'#9a7348',band:'#4a3524' },{ frame:'#2c4c86',cap:'#efe6d2',band:'#9a3a32' }];
// Platte pet met klep; de bol hangt een beetje scheef.
function cap(color,q) {
  const n=q>1?10:26, g=new THREE.SphereGeometry(.125,n,q>1?5:12,0,tau,0,Math.PI*.56), p=g.attributes.position; for (let i=0; i<p.count; i++) { const x=p.getX(i), y=p.getY(i), z=p.getZ(i), a=Math.atan2(x,z), r=1+.05*Math.cos(a*8)*(y>.02?1:0); p.setXYZ(i,x*1.06*r,Math.max(-.03,y*.50+.012*Math.cos(a)),z*1.14*r-.012); } g.computeVertexNormals();
  const L=[[g,color]], s=new THREE.CylinderGeometry(.095,.10,.012,q>1?8:18,1,false,-1.35,2.7).scale(1,1,1.05).rotateX(.20).translate(0,-.018,.060); L.push([s,color]); if (q<=1) { L.push([new THREE.SphereGeometry(.014,8,6).scale(1,.6,1).translate(0,.066,-.01),color],[new THREE.TorusGeometry(.128,.0085,5,26).rotateX(Math.PI/2).scale(1,1,1.08).translate(0,-.022,-.012),new THREE.Color(color).multiplyScalar(.6).toArray()]); } return L;
}
function goggles(q,band) {
  const L=[], seg=q>1?8:18; for (const s of [-1,1]) L.push([new THREE.TorusGeometry(.030,.0085,q>1?4:7,seg).translate(s*.040,0,0),'#5b3a22'],[new THREE.CircleGeometry(.029,seg).translate(s*.040,0,.002),'#a9c3c4',{ gloss:1 }],[new THREE.CircleGeometry(.029,seg).rotateY(Math.PI).translate(s*.040,0,-.004),'#5b3a22']);
  L.push([wire([[-.072,.004,0],[-.092,.05,-.02],[-.06,.115,-.03],[0,.135,-.03],[.06,.115,-.03],[.092,.05,-.02],[.072,.004,0]],.0062,q>1?3:5,q>1?10:26),band]); return L;
}
export function velo({ frame,cap:hat,band },q=1) {
  const L=[], T=(a,b,r,c=frame,gloss=.75,s=q>1?5:12)=>{ const p=V(...a), v=V(...b).sub(p), l=v.length(); L.push([new THREE.CylinderGeometry(r,r,l,s,1,true).applyMatrix4(new THREE.Matrix4().compose(p.addScaledVector(v,.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()),V(1,1,1))),c,{ gloss }]); };
  for (const z of [-.56,.53]) {
    L.push([new THREE.TorusGeometry(WHEEL-.017,.0185,q>1?4:8,q>1?22:52).rotateY(Math.PI/2).translate(0,WHEEL,z),'#8f8574'],[new THREE.TorusGeometry(WHEEL-.042,.0105,q>1?3:6,q>1?22:52).rotateY(Math.PI/2).translate(0,WHEEL,z),'#c48f55',{ gloss:.55 }]);
    const n=q>1?10:32; for (let i=0; i<n; i++) { const a=i/n*tau, s=i%2?1:-1, w=a+(i%4<2?.42:-.42); T([s*.028,WHEEL+.022*Math.cos(w),z+.022*Math.sin(w)],[0,WHEEL+Math.cos(a)*(WHEEL-.045),z+Math.sin(a)*(WHEEL-.045)],q>1?.0022:.00155,STEEL,.6,3); }
    T([-.052,WHEEL,z],[.052,WHEEL,z],.017,STEEL);
  }
  T(bb,seat,.0145); T(seat,head,.0145); T(bb,low,.0155); T([0,.905,.337],low,.0185); for (const x of [-.045,.045]) { T([x*.8,.285,-.05],[x,WHEEL,-.56],.0095); T([x*.5,.785,-.217],[x,WHEEL,-.56],.0078); T([x*.9,.72,.386],[x,WHEEL-.06,.475],.0105); T([x*.9,WHEEL-.06,.475],[x,WHEEL,.53],.0098); }
  T(seat,[0,.905,-.245],.0115,STEEL); T([0,.905,.337],[0,.965,.325],.0115,STEEL);
  if (q<=1) { for (const p of [bb,seat,[0,.868,.347],low]) L.push([new THREE.SphereGeometry(.023,10,8).translate(...p),frame,{ gloss:.75 }]); T([0,.80,.0],[0,.80,.22],.0,frame); }
  // Stuur: eerst recht naar buiten, dan omlaag en terug, met kurken einden.
  const bow=s=>[[0,.965,.335],[s*.10,.970,.352],[s*.185,.965,.405],[s*.215,.915,.455],[s*.222,.845,.440],[s*.225,.810,.370],[s*.226,.806,.290]], steps=q>1?9:26;
  for (const s of [-1,1]) L.push([wire(bow(s),.0112,q>1?4:9,steps),STEEL,{ gloss:.85 }],[wire([[s*.2245,.812,.385],[s*.2255,.806,.34],[s*.226,.805,.275]],.0175,q>1?4:9,q>1?2:8),'#c99c66']);
  // Zadel: smalle neus, brede achterkant, twee veren.
  { const g=new THREE.SphereGeometry(1,q>1?8:20,q>1?5:12), p=g.attributes.position; for (let i=0; i<p.count; i++) { const x=p.getX(i), y=p.getY(i), z=p.getZ(i), u=(z+1)/2, w=.082*(1-u)**.9+.020; p.setXYZ(i,x*w,.945+y*.026-(y<0?-.0:0)+.012*(1-u)-.02*Math.abs(x)**2*(1-u),-.245+z*.145); } g.computeVertexNormals(); L.push([g,'#7a4526',{ gloss:.65 }]); }
  if (q<=1) { for (const s of [-1,1]) { L.push([wire(Array.from({ length:22 },(_,i)=>[s*.045+.013*Math.cos(i*1.15),.875+.0024*i,-.345+.013*Math.sin(i*1.15)]),.0028,4,60),STEEL,{ gloss:.8 }]); T([s*.03,.905,-.33],[s*.012,.915,-.14],.004,STEEL); } }
  // Tandwiel, ketting en trappers met toeclips.
  L.push([new THREE.TorusGeometry(.090,.0065,q>1?3:6,q>1?14:40).rotateY(Math.PI/2).translate(-.045,.285,-.05),STEEL,{ gloss:.8 }]); if (q<=1) { for (let i=0; i<40; i++) { const a=i/40*tau; L.push([new THREE.BoxGeometry(.004,.011,.006).rotateX(a).translate(-.045,.285+.099*Math.cos(a),-.05+.099*Math.sin(a)),STEEL]); } } for (let i=0; i<5; i++) { const a=i/5*tau; T([-.045,.285,-.05],[-.045,.285+Math.cos(a)*.088,-.05+Math.sin(a)*.088],.0052,STEEL,.7,q>1?3:6); }
  for (const s of [-1,1]) T([-.045,.285+s*.094,-.05],[-.045,WHEEL+s*.032,-.56],.0042,'#4b4640',.3,3); const ca=[[-.075,.285,-.05],[-.088,.245,.115]], cb=[[.06,.285,-.05],[.088,.325,-.215]]; for (const [a,b] of [ca,cb]) { T(a,b,.0085,STEEL,.8,q>1?4:8); const s=Math.sign(b[0]); L.push([new THREE.BoxGeometry(.088,.018,.055).translate(b[0]+s*.055,b[1],b[2]),'#3a342f']); if (q<=1) L.push([wire([[b[0]+s*.055,b[1]-.008,b[2]+.02],[b[0]+s*.055,b[1]+.0,b[2]+.095],[b[0]+s*.055,b[1]+.055,b[2]+.085],[b[0]+s*.055,b[1]+.07,b[2]+.03]],.0035,4,18),STEEL,{ gloss:.7 }]); }
  // Gereedschapstasje, bidon en reserveband.
  if (q<=1) { L.push(...[[bake((g,{ box,disc })=>{ box(g,'#6d4327',0,.862,-.375,.105,.062,.05,.014); box(g,'#8a5a36',0,.876,-.402,.11,.03,.006); shine(disc(g,'#b9bcc4',.0,.80,.245,.034,.15,.034,18),.8); shine(disc(g,'#c99c66',0,.885,.245,.016,.03,.012,12),.2); }),null]]); L.push([wire(Array.from({ length:25 },(_,i)=>{ const a=i/24*tau; return [.02*Math.cos(a*3)+.0,.60+.115*Math.cos(a),-.165+.02*Math.sin(a*3)+.055*Math.sin(a)]; }),.0105,6,60),'#a39478']); }
  // Pet over de voorbouw, stofbril aan het stuur.
  const M=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.16,.22,-.10)).setPosition(-.015,1.005,.345); for (const [g,c,x] of cap(hat,q)) L.push([g.applyMatrix4(M),c,x]);
  const G=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-.10,.12,.10)).setPosition(.125,.842,.392); for (const [g,c,x] of goggles(q,band)) L.push([g.applyMatrix4(G),c,x]); return join(L);
}
/* Plaatje van dezelfde fiets, gezien zoals de camera hem ziet: de driehoeken worden van achter naar voren op een canvas gezet. */
export function portraits(geos,turn,pitch,sun) {
  const S=192, c=document.createElement('canvas'); c.width=S*geos.length; c.height=S; const x=c.getContext('2d'), M=new THREE.Matrix4().makeRotationX(pitch).multiply(new THREE.Matrix4().makeRotationY(turn)), a=V(), b=V(), d=V(), n=V(), e=V(), light=sun.clone().normalize(), Y=new THREE.Matrix4().makeRotationY(turn);
  geos.forEach((g,k)=>{ const P=g.attributes.position, K=g.attributes.color, I=g.index.array, list=[]; for (let i=0; i<I.length; i+=3) { const at=[a,b,d].map((v,j)=>v.fromBufferAttribute(P,I[i+j])); n.copy(b).sub(a).cross(e.copy(d).sub(a)).normalize().applyMatrix4(Y); const lit=.26+.62*Math.max(0,n.dot(light)), q=at.map(v=>{ v.applyMatrix4(M); return [S*(k+.5)+v.x*S*.52,S*.90-v.y*S*.72,v.z]; }); list.push([(q[0][2]+q[1][2]+q[2][2])/3,q,[0,1,2].map(j=>Math.min(255,255*(Math.min(1,K.array[I[i]*3+j]*lit))**.4545))]); }
    list.sort((p,q)=>p[0]-q[0]); x.lineWidth=.8; x.lineJoin='round'; for (const [,q,t] of list) { x.fillStyle=x.strokeStyle=`rgb(${t.map(Math.round)})`; x.beginPath(); x.moveTo(q[0][0],q[0][1]); x.lineTo(q[1][0],q[1][1]); x.lineTo(q[2][0],q[2][1]); x.closePath(); x.fill(); x.stroke(); } });
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=THREE.RepeatWrapping; t.anisotropy=4; return t;
}
