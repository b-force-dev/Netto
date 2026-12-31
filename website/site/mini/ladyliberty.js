// Het Vrijheidsbeeld op zijn voetstuk, met de meeuw en het lieveheersbeestje die op haar vinger passen.
import * as THREE from 'three';
import { V } from '../worlds.js';
import { Clay, join, orb, noise, wire } from '../clay.js';
import { slow } from '../slow.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';

const col=c=>new THREE.Color(c);
const GREEN='#6fb79f', DEEP='#3f8674', GRANITE=col('#cdb18a'), GRANITE2=col('#a88c68');
function tint(geo,fn) { const g=geo.index?geo.toNonIndexed():geo, P=g.attributes.position, c=[]; for (let i=0; i<P.count; i++) { const t=fn(P.getX(i),P.getY(i),P.getZ(i)); c.push(t.r,t.g,t.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g; }

/* Het hele beeld; 1 = 46 meter, van voet tot vlam. De voet staat op y=0, de sokkel zit eronder. */
export const lady=slow(function*() {
  const f=new Clay(GREEN,.03);
  f.limb([0,-.01,0],[0,.30,0],.128,.108).limb([0,.30,0],[0,.52,0],.108,.088).ball([0,.555,.004],[.102,.072,.072]).ball([-.045,.20,.062],[.048,.15,.052],{k:.05}).ball([.05,.33,.05],[.06,.10,.05],{k:.05});
  f.limb([0,.61,0],[0,.665,.006],.028,.025,{k:.014}).ball([0,.700,.012],[.0335,.046,.036],{k:.006}).ball([0,.712,-.008],[.039,.040,.040],{k:.008}).ball([0,.690,-.040],[.022,.022,.02],{k:.012});
  f.ball([0,.697,.047],[.0065,.013,.010],{k:.006}).ball([0,.671,.040],[.013,.009,.009],{k:.006}).ball([.0135,.706,.0465],[.0080,.0032,.006],{both:true,cut:true,k:.004}).ball([0,.681,.0475],[.010,.0025,.004],{cut:true,k:.003});
  // Haar rechterarm houdt de fakkel omhoog; de wijde mouw valt terug op de schouder.
  f.limb([-.072,.590,0],[-.128,.690,.004],.046,.041).limb([-.128,.690,.004],[-.142,.745,.006],.036,.028).limb([-.142,.745,.006],[-.150,.840,.010],.021,.0165,{k:.008}).ball([-.150,.850,.012],[.0205,.019,.020],{k:.006}).ball([-.112,.590,-.010],[.034,.070,.036]);
  // Links klemt ze de tafel tegen zich aan.
  f.limb([.076,.580,0],[.132,.465,.012],.047,.042).limb([.132,.465,.012],[.105,.415,.090],.036,.022,{k:.015}).ball([.098,.412,.104],[.020,.016,.018],{k:.008}).ball([.138,.395,.0],[.040,.110,.050]);
  // Mantel schuin over de borst, daaronder de rechte plooien van het kleed.
  f.rough((x,y,z)=>{ const a=Math.atan2(x,z), arm=Math.abs(x)>.112&&y>.60; if (y>.645&&!arm) return y>.70&&z<.02?.0022*Math.sin(y*300+a*8):0; if (arm) return y<.745?.0045*(1-Math.abs(Math.sin((y*1.0+x*.8)*62)))-.002:0;
    const hem=.255+.55*(x+.02)*(z>0?1:-.6)+.02*Math.sin(a*5), top=smooth(-.012,.006,y-hem), low=1-Math.abs(Math.sin(a*6.5+1.1*Math.sin(y*7+a)+.5)), up=1-Math.abs(Math.sin((y*.9-x*1.15+.22*Math.sin(x*9)*.2)*33+1.2*Math.sin(a*2)));
    return (1-top)*(.016*low**1.6-.004)+top*(.007+.0125*up**1.5*smooth(.64,.56,y)); });
  const list=[[yield* f.sculpt({cell:.0062,box:[-.20,-.03,-.19,.21,.88,.20],shade:.7})]];
  const slate=new THREE.Matrix4().compose(V(.135,.475,.088),new THREE.Quaternion().setFromEuler(new THREE.Euler(-.22,.38,-.16)),V(1,1,1)); list.push([new THREE.BoxGeometry(.088,.150,.020).applyMatrix4(slate),'#5fa68f'],[new THREE.BoxGeometry(.072,.132,.0225).applyMatrix4(slate),'#7cc2aa']);
  // Diadeem met zeven stralen.
  list.push([new THREE.CylinderGeometry(.0445,.0405,.017,30,1).translate(0,.735,.002),GREEN],[new THREE.TorusGeometry(.0445,.003,6,30).rotateX(Math.PI/2).translate(0,.744,.002),GREEN]);
  for (let i=-7; i<=7; i++) { const a=i*.155; list.push([orb(Math.sin(a)*.0435,.7355,.002+Math.cos(a)*.0435,.0024,.0042,.0024,undefined,6),'#234b42']); }
  for (let i=0; i<7; i++) { const a=(i-3)*.46, q=new THREE.ConeGeometry(.0056,.078,4).translate(0,.039,0).rotateZ(-a).translate(Math.sin(a)*.036,.742+Math.cos(a)*.010,-.004); list.push([q,'#7fc4ad']); }
  // Fakkel met omloop en vergulde vlam.
  const tx=-.151, tz=.013, lathe=(p,c,o)=>list.push([new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),24).translate(tx,0,tz),c,o]);
  lathe([[.004,.812],[.009,.822],[.0105,.860],[.017,.876],[.031,.884],[.034,.890],[.034,.896],[.018,.896],[.018,.906],[.023,.912],[.0,.913]],'#69b099'); list.push([new THREE.TorusGeometry(.033,.0018,5,26).rotateX(Math.PI/2).translate(tx,.909,tz),'#69b099']); for (let i=0; i<16; i++) { const a=tau*i/16; list.push([new THREE.CylinderGeometry(.0011,.0011,.014,4).translate(tx+Math.sin(a)*.033,.902,tz+Math.cos(a)*.033),'#69b099']); }
  const fire=new Clay('#ffc23a',.012); fire.ball([tx,.934,tz],[.021,.024,.021]).limb([tx,.945,tz],[tx+.004,.985,tz-.002],.014,.003).limb([tx-.008,.94,tz+.006],[tx-.014,.967,tz+.008],.009,.002).limb([tx+.010,.94,tz-.002],[tx+.017,.962,tz],.009,.002); list.push([fire.build({cell:.0042,box:[tx-.035,.905,tz-.03,tx+.035,.998,tz+.03],shade:.2}),null,{gloss:.9}]);
  yield; return join(list);
});
export const BASE=.62;
export const pedestal=slow(function*() {
  yield;
  const g=(w,h,y,d=w,x=0,z=0)=>[tint(new THREE.BoxGeometry(w,h,d,Math.ceil(w*60),Math.ceil(h*60),Math.ceil(d*60)).translate(x,y,z),(X,Y,Z)=>{ const r=Math.floor((Y+5)/.026), c=noise(Math.floor((X+Z)/.05+r*.5)*3.1,r*1.7,1), l=((Y+5)/.026)%1; return GRANITE.clone().lerp(GRANITE2,.55*c+.18*noise(X*90,Y*90,Z*90)).multiplyScalar(l<.14?.80:1); })];
  const list=[g(.30,.018,-.009),g(.335,.016,-.026),g(.29,.040,-.054),g(.35,.014,-.081)];
  const shaft=new THREE.BoxGeometry(1,.40,1,24,30,24).translate(0,-.288,0), P=shaft.attributes.position; for (let i=0; i<P.count; i++) { const k=.275+.075*(-.088-P.getY(i))/.40; P.setX(i,P.getX(i)*k); P.setZ(i,P.getZ(i)*k); } shaft.computeVertexNormals();
  list.push([tint(shaft,(X,Y,Z)=>{ const r=Math.floor((Y+5)/.034), l=((Y+5)/.034)%1; return GRANITE.clone().lerp(GRANITE2,.5*noise(Math.floor((X+Z)/.06+r*.5)*3.1,r*1.7,1)+.2*noise(X*70,Y*70,Z*70)).multiplyScalar(l<.12?.82:1); })]);
  // Open galerij met zuilen aan elke kant.
  for (let s=0; s<4; s++) { const turn=q=>q.rotateY(s*Math.PI/2), z=.1445; list.push([turn(new THREE.BoxGeometry(.150,.120,.012).translate(0,-.180,z)),'#4a3a35']); for (let i=0; i<4; i++) list.push([turn(new THREE.CylinderGeometry(.0085,.0095,.120,10).translate(-.0675+i*.045,-.180,z+.010)),'#e3cba5']); list.push([turn(new THREE.BoxGeometry(.178,.014,.034).translate(0,-.114,z+.006)),'#dcc29a'],[turn(new THREE.BoxGeometry(.178,.012,.036).translate(0,-.246,z+.010)),'#dcc29a']); }
  list.push(g(.40,.026,-.500),g(.46,.030,-.528),g(.56,.078,-.582)); return join(list);
});

export const beetle=()=>{ const f=new Clay('#d8261c',.05); f.ball([0,.42,-.05],[.50,.40,.60]); const g=f.build({cell:.045,box:[-.6,-.05,-.75,.6,.95,.7],shade:.5}), P=g.attributes.position, C=g.attributes.color, dots=[[.27,.12],[.33,-.28],[.14,-.52],[0,.40]]; for (let i=0; i<P.count; i++) { const x=Math.abs(P.getX(i)), z=P.getZ(i), d=Math.min(...dots.map(([a,b])=>Math.hypot(x-a,z-b)/.12)); if (d<1||x<.018) C.setXYZ(i,.02,.015,.02); }
  return join([[g,null,{gloss:.85}],[orb(0,.33,.56,.27,.22,.20),'#15121a',{gloss:.7}],[orb(0,.28,.74,.15,.13,.10),'#15121a',{gloss:.7}],...[-1,1].flatMap(s=>[[orb(s*.17,.42,.66,.07,.06,.05),'#fff5e6'],[wire([[s*.07,.34,.80],[s*.15,.42,.95],[s*.22,.40,1.02]],.014,5),'#15121a'],...[-.35,.0,.32].map(z=>[wire([[s*.36,.22,z],[s*.58,.20,z*1.15],[s*.68,.0,z*1.3]],.028,5),'#15121a'])])]); };
// Een meeuw van 42 centimeter: kop naar +z, voeten op y=0. Eén meter is één eenheid.
export function gull() {
  const f=new Clay('#fbfaf5',.05); f.ball([0,.52,-.02],[.155,.165,.30],{rot:[-.20,0,0]}).limb([0,.60,.17],[0,.80,.24],.10,.072).ball([0,.86,.26],[.082,.080,.098]).limb([0,.48,-.25],[0,.45,-.52],.075,.03);
  f.ball([.128,.56,-.10],[.05,.12,.31],{both:true,c:'#a4adb9',k:.02,rot:[-.16,.05,0]}).limb([.09,.52,-.33],[.03,.49,-.66],.045,.012,{both:true,c:'#23242c',k:.02});
  const list=[[f.build({cell:.021,box:[-.26,.28,-.72,.26,1.0,.42],shade:.6})]]; const b=new Clay('#f2b22c',.02); b.limb([0,.85,.34],[0,.845,.44],.030,.022).limb([0,.845,.44],[0,.815,.468],.020,.009).ball([0,.822,.435],[.012,.012,.02],{c:'#cf3b25'}); list.push([b.build({cell:.011,box:[-.06,.77,.30,.06,.91,.50],shade:.3}),null,{gloss:.4}]);
  for (const s of [-1,1]) list.push([orb(s*.070,.885,.285,.013,.015,.015),'#15120f',{gloss:1}],[wire([[s*.065,.38,.0],[s*.07,.20,-.02],[s*.07,.01,.02]],.014,6),'#e89a7e'],[orb(s*.07,.012,.06,.055,.010,.07),'#e89a7e']); return join(list);
}
