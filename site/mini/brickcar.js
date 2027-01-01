// De levensgrote auto van bouwstenen, met de neus naar +x. Het beeld eromheen staat in brickspeed.js.
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { Clay, join } from '../clay.js';
import { slow } from '../slow.js';
import { tau } from './kit.js';

const col=c=>new THREE.Color(c), P=.092, H=.0552; // noppenmaat en hoogte van een platte steen, in de echte verhouding
const AXLE=[-1.40,1.36], WHEEL=.345;
// De vorm eerst glad boetseren, daarna in steentjes hakken.
function body() {
  const f=new Clay('#ffffff',.10);
  f.slab([-.02,.36,0],[4.35,.34,1.84],.16).ball([1.35,.43,0],[1.0,.25,.90]).ball([-1.35,.52,0],[.95,.28,.93]).ball([1.30,.56,.70],[.66,.23,.23],{both:true}).ball([-1.35,.56,.72],[.66,.24,.23],{both:true});
  f.ball([-.18,.74,0],[1.12,.42,.66],{k:.06}).ball([-1.05,.72,0],[.95,.23,.50],{k:.08});
  f.ball([AXLE[0],WHEEL,.80],[.43,.43,.40],{both:true,cut:true,k:.02}).ball([AXLE[1],WHEEL,.80],[.42,.42,.40],{both:true,cut:true,k:.02});
  f.ball([-.55,.46,.95],[.34,.15,.10],{both:true,cut:true,k:.03}).ball([2.25,.30,0],[.18,.10,.55],{cut:true,k:.03});
  return f;
}
const BODY='#f0641e', HOT='#ff7f2d', DARK='#20242f', GLASS='#24384f', SILVER='#c9d0d8';
function shade(x,y,z) {
  const w=Math.abs(z);
  if (y<.215) return DARK;
  if (x>1.86&&y>.42&&y<.58&&w>.52&&w<.84) return '#fff4cf';
  if (x<-2.02&&y>.42&&y<.56&&w>.45) return '#e3202b';
  if (x>1.75&&y<.36&&w<.58) return DARK;
  if (x<-1.98&&y<.40) return DARK;
  const cabin=Math.hypot((x+.18)/1.12,(y-.74)/.42,z/.66)<1.13&&y>.70;
  if (cabin&&y<1.10&&!(x<-.62&&x>-.74)&&!(w>.50&&x>-.70&&x<-.60)) return GLASS;
  if (x<-.72&&w<.32&&y>.62) return x%.28>-.10?DARK:'#343a48';
  if (w<.095&&y>.40) return '#fff1dc';
  if (x>-1.0&&x<-.30&&w>.82&&y>.30&&y<.58) return DARK;
  return BODY;
}
function* build() {
  const f=body(), X=50, Y=22, Z=22, at=(i,j,k)=>[(i-(X-1)/2)*P,.115+j*H+H/2,(k-(Z-1)/2)*P], solid=new Uint8Array(X*Y*Z), id=(i,j,k)=>i+X*(j+Y*k), full=(i,j,k)=>i>=0&&j>=0&&k>=0&&i<X&&j<Y&&k<Z&&solid[id(i,j,k)];
  for (let k=0; k<Z; k++) { for (let j=0; j<Y; j++) for (let i=0; i<X; i++) solid[id(i,j,k)]=f.distance(...at(i,j,k))<.012?1:0; if (k%3===2) yield; }
  const bricks=[], studs=[], used=new Uint8Array(solid.length);
  const skin=(i,j,k)=>full(i,j,k)&&!(full(i+1,j,k)&&full(i-1,j,k)&&full(i,j+1,k)&&full(i,j-1,k)&&full(i,j,k+1)&&full(i,j,k-1));
  for (let j=0; j<Y; j++) { if (j%6===0) yield; for (let k=0; k<Z; k++) for (let i=0; i<X; i++) {
    if (used[id(i,j,k)]||!skin(i,j,k)) continue; const c=shade(...at(i,j,k)), most=1+Math.floor(rnd(i*3+j*17+k*31)*4); let n=1; while (n<most&&i+n<X&&skin(i+n,j,k)&&!used[id(i+n,j,k)]&&shade(...at(i+n,j,k))===c) n++;
    for (let q=0; q<n; q++) { used[id(i+q,j,k)]=1; if (!full(i+q,j+1,k)) { const [x,y,z]=at(i+q,j,k); studs.push([x,y+H/2,z,c]); } } const [x,y,z]=at(i,j,k); bricks.push([x+(n-1)*P/2,y,z,n,c]);
  } }
  return { bricks,studs };
}
const jitter=(c,i)=>{ const k=.90+.18*rnd(i*7+3); return new THREE.Color(c).multiplyScalar(k); };
// Achtervleugel, spiegels en de losse onderdelen die niet in het raster passen.
function extras() {
  const L=[], box=(w,h,d,x,y,z,c,o)=>L.push([new THREE.BoxGeometry(w-.006,h-.004,d-.006).translate(x,y,z),c,o]), stud=(x,y,z,c)=>L.push([new THREE.CylinderGeometry(.028,.028,.02,8).translate(x,y+.01,z),c]);
  for (let i=0; i<11; i++) { const z=(i-5)*P*1.82; box(P*3,H,P*1.82,-1.92,1.115,z,i%2?'#262b38':'#2f3545'); for (const a of [-1,0,1]) for (const b of [-.5,.5]) stud(-1.92+a*P,1.115+H/2,z+b*P*.91,'#2a2f3d'); }
  for (const s of [-1,1]) { for (let j=0; j<5; j++) box(P*1.6,H,P*.8,-1.82-.012*j,.84+j*H,s*.52,DARK); box(P*3.4,H*3,P*.5,-1.92,1.14,s*.95,BODY); for (let j=0; j<2; j++) box(P,H,P*1.4,.52-.0*j,.80+j*H,s*(.80+j*.07),j?BODY:DARK); }
  for (const s of [-1,1]) box(P*1.2,H*.8,P*5,2.12,.20,s*.62,DARK); box(P*2,H*.7,P*17,2.10,.125,0,DARK); return join(L);
}
function wheel() {
  const L=[], tyre=new THREE.LatheGeometry([[.235,-.13],[.31,-.135],[.338,-.115],[.345,-.06],[.345,.06],[.338,.115],[.31,.135],[.235,.13]].map(p=>new THREE.Vector2(...p)),48).rotateX(Math.PI/2); L.push([tyre,'#171a22']);
  L.push([new THREE.CylinderGeometry(.238,.238,.16,40,1,true).rotateX(Math.PI/2),'#8d96a3'],[new THREE.CircleGeometry(.236,40).translate(0,0,.02),'#1d212b'],[new THREE.TorusGeometry(.232,.014,8,44).translate(0,0,.118),SILVER,{gloss:.6}]);
  for (let i=0; i<5; i++) for (const s of [-1,1]) L.push([new THREE.BoxGeometry(.030,.205,.035).translate(0,.125,.095).rotateZ(i*tau/5+s*.13),SILVER,{gloss:.6}]); for (let i=0; i<5; i++) L.push([new THREE.CylinderGeometry(.020,.020,.03,10).rotateX(Math.PI/2).translate(0,.075,.12).rotateZ(i*tau/5+.3),'#8d96a3']);
  L.push([new THREE.CylinderGeometry(.052,.060,.05,20).rotateX(Math.PI/2).translate(0,0,.115),'#f2b430',{gloss:.6}]); return join(L);
}
// Los steentje van twee bij drie noppen.
const loose=()=>{ const L=[[new THREE.BoxGeometry(P*3,H*2.6,P*2),'#ffffff']]; for (const x of [-1,0,1]) for (const z of [-.5,.5]) L.push([new THREE.CylinderGeometry(.029,.029,.024,8).translate(x*P,H*1.3+.012,z*P),'#ffffff']); return join(L); };
const LOOSE=[BODY,HOT,'#fff1dc','#262b38',BODY,'#f2b430'];

// De losse onderdelen voor het beeld: stenen [x,y,z,noppen,kleur], noppen [x,y,z,kleur], vaste delen, wiel en vliegend steentje.
export const brickModel=slow(function*() { const b=yield* build(); yield; const e=extras(); yield; const w=wheel(); yield; const l=loose(), q=frame(); return { ...b,extras:e,wheel:w,loose:l,frame:q }; });
export { AXLE, WHEEL, LOOSE, jitter, P, H };
// Wat er onder de steentjes zit: bodem, motorblok, twee stoelen en een stuur.
function frame() {
  const L=[], box=(w,h,d,x,y,z,c,rz=0)=>L.push([new THREE.BoxGeometry(w,h,d).rotateZ(rz).translate(x,y,z),c]), rod=(a,b,r,c)=>L.push([new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(...a),new THREE.Vector3(...b)),1,r,8),c]);
  box(3.9,.06,1.25,0,.20,0,'#4a5060'); for (const s of [-1,1]) { rod([-2.0,.30,s*.50],[2.0,.30,s*.50],.045,'#8d96a3'); rod([-.95,.30,s*.50],[-.62,.92,s*.38],.032,'#8d96a3'); rod([-.62,.92,s*.38],[.10,.94,s*.38],.032,'#8d96a3'); rod([.10,.94,s*.38],[.80,.36,s*.48],.032,'#8d96a3'); }
  rod([-.62,.92,-.38],[-.62,.92,.38],.032,'#8d96a3'); box(.72,.34,.62,-1.30,.44,0,'#5d6675'); for (let i=0; i<4; i++) for (const s of [-1,1]) L.push([new THREE.CylinderGeometry(.055,.055,.18,10).rotateX(s*.5).translate(-1.52+i*.15,.66,s*.16),'#f2b430']); for (const s of [-1,1]) { box(.44,.10,.36,-.20,.30,s*.26,'#2b3140'); box(.10,.52,.36,-.44,.54,s*.26,'#2b3140',.22); }
  L.push([new THREE.TorusGeometry(.13,.022,8,20).rotateY(Math.PI/2).rotateZ(-.4).translate(.32,.62,.26),'#1a1d26']); for (const x of AXLE) rod([x,WHEEL,-.72],[x,WHEEL,.72],.05,'#8d96a3'); return join(L);
}
