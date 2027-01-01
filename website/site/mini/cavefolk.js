// De bewoners van de duikschacht: elk in zijn eigen hol, met eigen huisraad, kijkend naar wie er langs zakt.
// Ongeveer 1,7 breed en 1,35 hoog; de vloer is y=0, ze kijken naar +z. Elk is één vorm.
import * as THREE from 'three';
import { join, orb, place, wire, noise } from '../clay.js';
import { loft } from '../craft.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';

const box=(x,y,z,w,h,d,rot)=>place(new THREE.BoxGeometry(1,1,1),x,y,z,w,h,d,rot);
const turned=(pts,seg=20)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),seg);
const at=(g,x,y,z,s=1,rot)=>place(g,x,y,z,s,s,s,rot);
// Bolle ogen: een witte bal met een grote pupil en een lichtje.
const eye=(x,y,z,r,a=0,b=0)=>[[orb(x,y,z,r,r,r,[0,0,0],12),'#fffaf0',{ gloss:.9 }],[orb(x+a*r*.5,y+b*r*.5,z+r*.62,r*.55,r*.6,r*.48,[0,0,0],10),'#15101c',{ gloss:1 }],[orb(x+a*r*.5-r*.2,y+b*r*.5+r*.25,z+r*1.06,r*.15,r*.15,r*.1,[0,0,0],6),'#ffffff']];
const bent=(p,r,taper=.35,seg=7)=>{ const c=new THREE.CatmullRomCurve3(p.map(q=>new THREE.Vector3(...q))), N=p.length*3, g=new THREE.TubeGeometry(c,N,r,seg), P=g.attributes.position; for (let i=0; i<=N; i++) { const o=c.getPointAt(i/N), k=1-(1-taper)*(i/N)**1.4; for (let j=0; j<=seg; j++) { const q=i*(seg+1)+j; P.setXYZ(q,o.x+(P.getX(q)-o.x)*k,o.y+(P.getY(q)-o.y)*k,o.z+(P.getZ(q)-o.z)*k); } } g.computeVertexNormals(); return g; };

/* Een krab in een badkuip vol schuim, met een borstel en een badeend. */
function crab() {
  const L=[], red='#f0563a', dark='#c93a2a', tub=turned([[.0,.10],[.30,.11],[.44,.20],[.53,.46],[.60,.52],[.58,.55],[.50,.52],[.44,.44],[.0,.44]],28).scale(1.35,1,.82);
  L.push([tub,'#fbf6ea',{ gloss:.8 }]); for (const x of [-.48,.48]) for (const z of [-.22,.26]) L.push([orb(x,.07,z,.08,.08,.08,[0,0,0],8),'#e2ab3c',{ gloss:.8 }]);
  for (let i=0; i<26; i++) { const a=i*2.4, r=Math.sqrt(i/26); L.push([orb(Math.cos(a)*r*.62,.50+.05*rnd(i),Math.sin(a)*r*.36,.09+.07*rnd(i+4),undefined,undefined,[0,0,0],8),i%5?'#ffffff':'#d9f3ff']); }
  L.push([orb(0,.72,-.02,.36,.25,.26,[0,0,0],20),red,{ gloss:.35 }]); for (const s of [-1,1]) { L.push([wire([[s*.11,.88,.08],[s*.13,1.0,.11],[s*.14,1.08,.12]],.028,6,6),red],...eye(s*.14,1.12,.12,.095,0,0)); }
  L.push([wire([[-.11,.70,.235],[0,.655,.26],[.11,.70,.235]],.016,5,8),'#6e1a1a']);
  const claw=(x,y,z,s,turn)=>{ L.push([orb(x,y,z,.15,.12,.09,[0,0,turn],12),dark,{ gloss:.35 }],[bent([[x+s*.02,y+.06,z],[x-s*.04,y+.20,z],[x+s*.06,y+.29,z]],.055,.3),dark],[bent([[x+s*.10,y+.04,z],[x+s*.18,y+.15,z],[x+s*.12,y+.27,z]],.05,.3),dark]); };
  L.push([wire([[-.30,.72,.05],[-.52,.74,.08],[-.60,.90,.08]],.045,6,8),red],[wire([[.30,.72,.05],[.50,.78,.08],[.56,.98,.08]],.045,6,8),red]); claw(-.62,.95,.08,-1,.3); claw(.58,1.03,.08,1,-.2);
  L.push([box(.58,1.28,.10,.34,.05,.10,[0,0,.25]),'#c98a4a'],[box(.60,1.22,.10,.32,.07,.08,[0,0,.25]),'#fff1c8']);
  L.push([orb(-.60,.63,.20,.11,.085,.09,[0,0,0],12),'#ffcf2e',{ gloss:.5 }],[orb(-.64,.75,.22,.07,.07,.07,[0,0,0],10),'#ffcf2e',{ gloss:.5 }],[orb(-.70,.74,.25,.04,.02,.03,[0,0,0],6),'#ff8a2a'],[orb(-.65,.77,.285,.014,.016,.01,[0,0,0],6),'#15101c']);
  return join(L);
}
/* Een octopus in een oorfauteuil, met thee, een boek en te weinig armleuning voor acht armen. */
function octopus() {
  const L=[], skin='#b65be0', cup='#e48bf2', seat='#2f8f86', wood='#7a4a2a';
  L.push([orb(0,.30,0,.50,.17,.36,[0,0,0],16),seat],[orb(0,.72,-.22,.46,.50,.14,[0,0,0],18),seat]); for (const s of [-1,1]) { L.push([orb(s*.50,.44,.02,.13,.16,.34,[0,0,0],12),'#37a399'],[orb(s*.46,.90,-.12,.11,.26,.16,[0,0,s*-.15],12),'#37a399'],[place(new THREE.CylinderGeometry(.035,.025,.18,7),s*.36,.09,.24),wood]); }
  L.push([orb(0,.92,.04,.28,.33,.26,[-.12,0,0],20),skin,{ gloss:.35 }],[orb(0,.62,.10,.24,.17,.21,[0,0,0],16),skin,{ gloss:.35 }]); for (const s of [-1,1]) L.push(...eye(s*.125,.80,.25,.088,0,0)); L.push([orb(0,.665,.30,.05,.055,.04,[0,0,0],10),'#5a2070']);
  for (let i=0; i<5; i++) L.push([orb(.16*Math.sin(i*2.3),1.05+.03*i,.22-.03*i,.03+.012*(i%3),undefined,.02,[0,0,0],7),cup]);
  const arms=[[[-.12,.55,.16],[-.42,.52,.34],[-.62,.66,.34],[-.66,.84,.30]],[[.12,.55,.16],[.44,.50,.34],[.64,.62,.34],[.62,.80,.32]],[[-.10,.50,.22],[-.26,.34,.46],[-.34,.10,.50],[-.52,.05,.50],[-.54,.13,.50]],[[.10,.50,.22],[.24,.34,.46],[.30,.10,.50],[.48,.05,.52],[.50,.14,.50]],[[-.03,.48,.24],[-.08,.30,.46],[-.06,.10,.52],[-.18,.05,.56],[-.22,.12,.56]],[[.05,.48,.24],[.08,.30,.47],[.10,.09,.52],[.20,.05,.56],[.18,.13,.57]]];
  arms.forEach((p,i)=>L.push([bent(p,.072,.35),i%2?'#a94fd4':skin,{ gloss:.35 }]));
  L.push([at(turned([[0,0],[.07,0],[.10,.13],[.085,.13],[.065,.02]],12),-.66,.86,.32),'#ffffff',{ gloss:.8 }],[wire([[-.76,.96,.32],[-.82,.93,.32],[-.75,.88,.32]],.013,5,8),'#ffffff'],[orb(-.66,.965,.32,.08,.01,.08,[0,0,0],10),'#9a5a24']);
  for (const s of [-1,1]) L.push([box(.62+s*.10,.92,.34,.21,.27,.03,[0,-s*.35,0]),'#e8473f'],[box(.62+s*.095,.925,.325,.19,.24,.03,[0,-s*.35,0]),'#fff4dc']);
  L.push([wire([[-.70,0,-.15],[-.70,1.10,-.15],[-.62,1.22,-.12],[-.56,1.20,-.10]],.018,6,14),'#d6a23e',{ gloss:.7 }],[at(turned([[.04,.16],[.17,0]],16),-.55,1.07,-.10),'#ffdf8e'],[orb(-.70,.02,-.15,.13,.03,.13,[0,0,0],12),'#d6a23e']);
  return join(L);
}
/* Een kogelvis slaapt met slaapmuts op, onder een lappendeken; één oog gaat net open. */
function puffer() {
  const L=[], skin='#ffc43a', wood='#a8683a'; L.push([box(0,.20,-.02,1.56,.12,.66),wood],[box(0,.30,-.02,1.48,.12,.60),'#fff7ea']); for (const s of [-1,1]) { L.push([box(s*.78,.36,-.02,.08,s<0?.80:.52,.70),wood]); for (const z of [-.33,.29]) L.push([orb(s*.78,s<0?.79:.65,z,.07,.07,.07,[0,0,0],8),'#8a5230']); }
  L.push([orb(-.48,.44,.0,.24,.11,.28,[0,0,.1],12),'#ffffff']);
  // Lappendeken, bol over het visje.
  const W=18, H=10, p=[], c=[], id=[], tint=['#e8504a','#3fa7a0','#f6e2b6','#4c6fd0','#f08a3c'].map(v=>new THREE.Color(v)); for (let j=0; j<=H; j++) for (let i=0; i<=W; i++) { const u=i/W, v=j/H, x=-.28+1.0*u, z=.36-.72*v, e=Math.hypot((x-.10)/.50,(z+.0)/.42); p.push(x,.38+.30*Math.max(0,1-e*e)+.015*Math.sin(i*2+j),z); const k=tint[(Math.floor(u*6)+Math.floor(v*3.3)*2)%5]; c.push(k.r,k.g,k.b); if (i<W&&j<H) { const a=j*(W+1)+i; id.push(a,a+1,a+W+1,a+1,a+W+2,a+W+1); } }
  for (let i=0; i<=W; i++) { const u=i/W, k=tint[(Math.floor(u*6))%5]; p.push(-.28+1.0*u,.14+.02*Math.sin(i*1.7),.385); c.push(k.r*.9,k.g*.9,k.b*.9); if (i<W) { const a=i, b=(H+1)*(W+1)+i; id.push(b,b+1,a,b+1,a+1,a); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setIndex(id); g.computeVertexNormals(); L.push([g,null]);
  L.push([orb(-.34,.68,.10,.33,.30,.30,[0,0,0],20),skin,{ gloss:.3 }],[orb(-.36,.60,.17,.27,.21,.25,[0,0,0],14),'#fff3cf']);
  for (let i=0; i<30; i++) { const a=i*2.4, y=1-2*(i+.5)/30, r=Math.sqrt(1-y*y); if (y>.55) continue; const d=new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r), q=new THREE.ConeGeometry(.024,.10,5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d)); L.push([q.translate(-.34+d.x*.35,.68+d.y*.32,.10+d.z*.32),'#d98a1e']); }
  L.push([wire([[-.53,.74,.345],[-.46,.70,.385],[-.39,.74,.395]],.017,5,8),'#3a2416'],...eye(-.20,.74,.345,.082,.2,-.1),[orb(-.20,.785,.35,.092,.055,.092,[0,0,0],12),'#f0ac28'],[orb(-.35,.60,.41,.055,.035,.03,[0,0,0],10),'#e8735a']);
  for (let i=0; i<9; i++) { const k=i/9, x=-.36-.30*k**1.6, y=.94+.30*Math.sin(k*2.3); L.push([orb(x,y,.04,.215*(1-k*.86),.10*(1-k*.5),.21*(1-k*.86),[0,0,.25+k*1.2],12),i%2?'#ffffff':'#4a76e0']); } L.push([orb(-.69,1.14,.05,.075,.075,.075,[0,0,0],10),'#ffffff']);
  return join(L);
}
/* Een kreeft als kok, met muts en een spiegelei in de pan. */
function chef() {
  const L=[], red='#e0402f'; L.push([box(.34,.26,.06,.74,.52,.52),'#5b6b86',{ gloss:.4 }],[box(.34,.25,.325,.50,.28,.02),'#1b2238',{ gloss:.9 }],[box(.34,.535,.06,.78,.04,.56),'#d7dce8',{ gloss:.5 }]); for (let i=0; i<4; i++) L.push([orb(.10+i*.16,.46,.33,.03,.03,.03,[0,0,0],8),'#ffcf5a']);
  for (let i=0; i<7; i++) L.push([at(new THREE.ConeGeometry(.035,.11,6),.26+.08*(i%3)-.02,.585,.02+.07*Math.floor(i/3)),'#ff9a2a']);
  L.push([at(turned([[0,0],[.20,.0],[.25,.07],[.235,.07],[.19,.02],[0,.02]],20),.36,.64,.08),'#2b2f3d',{ gloss:.6 }],[wire([[.13,.69,.10],[-.16,.74,.20]],.022,6,4),'#2b2f3d'],[orb(.36,.685,.08,.15,.02,.14,[0,0,0],12),'#ffffff',{ gloss:.4 }],[orb(.38,.705,.09,.06,.04,.06,[0,0,0],10),'#ffb21e',{ gloss:.6 }]);
  // Het lijf staat rechtop: ringen, staart naar achteren.
  for (let i=0; i<7; i++) L.push([orb(-.36+.01*i,.18+.10*i,-.04+.02*i,.16+.012*i,.085,.15+.012*i,[.1,0,0],14),i%2?'#c93426':red,{ gloss:.45 }]); L.push([orb(-.30,.92,.10,.20,.19,.19,[0,0,0],18),red,{ gloss:.45 }]);
  for (let i=-2; i<3; i++) L.push([orb(-.38+i*.09,.06,-.16+.04*Math.abs(i),.055,.03,.15,[0,i*.35,0],8),'#c93426']);
  for (const s of [-1,1]) { L.push(...eye(-.30+s*.10,1.0,.27,.078,.25,-.1),[wire([[-.30+s*.06,.90,.26],[-.30+s*.34,.98,.40],[-.30+s*.52,1.16,.30],[-.30+s*.56,1.32,.20]],.012,5,14),'#a8281e']); for (let i=0; i<3; i++) L.push([wire([[-.34+s*.14,.42+i*.11,.05],[-.34+s*.27,.38+i*.11,.16],[-.34+s*.30,.26+i*.11,.20]],.018,5,7),'#c93426']); }
  L.push([wire([[-.25,.84,.285],[-.30,.815,.295],[-.35,.84,.285]],.014,5,6),'#5a1414']);
  L.push([bent([[-.20,.74,.10],[-.10,.66,.24],[-.14,.74,.24]],.06,.8),red],[orb(-.12,.77,.24,.11,.085,.07,[0,0,.3],12),red,{ gloss:.45 }],[bent([[-.46,.74,.06],[-.66,.72,.14],[-.70,.92,.14]],.055,.8),red],[orb(-.72,1.0,.14,.12,.15,.08,[0,0,.2],12),red,{ gloss:.45 }],[bent([[-.76,1.08,.14],[-.80,1.20,.14],[-.72,1.27,.14]],.045,.3),red],[bent([[-.68,1.08,.14],[-.62,1.18,.14],[-.66,1.26,.14]],.04,.3),red]);
  L.push([at(turned([[0,0],[.15,0],[.155,.13],[0,.13]],16),-.30,1.06,.08),'#ffffff']); for (let i=0; i<6; i++) { const a=i/6*tau; L.push([orb(-.30+Math.cos(a)*.11,1.25,.08+Math.sin(a)*.11,.10,.09,.10,[0,0,0],10),'#ffffff']); }
  return join(L);
}
/* Een murene poetst zijn tanden, met schuim op de lip. */
function eel() {
  const L=[], body=[[-.50,.06,.10],[-.10,.08,.24],[.34,.16,.12],[.36,.40,-.06],[.02,.50,-.08],[-.14,.72,.04],[-.06,.96,.10]], c=new THREE.CatmullRomCurve3(body.map(p=>new THREE.Vector3(...p))), F=c.computeFrenetFrames(40), rings=[], lit=new THREE.Color('#9fe04a'), dark=new THREE.Color('#2e8f4e'), q=new THREE.Color();
  for (let i=0; i<=40; i++) { const o=c.getPointAt(i/40), r=.05+.125*Math.min(1,i/12)**.8; rings.push(Array.from({ length:12 },(_,j)=>{ const a=-j/12*tau, x=Math.cos(a)*r, y=Math.sin(a)*r; return [o.x+F.normals[i].x*x+F.binormals[i].x*y,o.y+F.normals[i].y*x+F.binormals[i].y*y,o.z+F.normals[i].z*x+F.binormals[i].z*y]; })); }
  const g=loft(rings,{ color:(x,y,z)=>{ q.copy(lit).lerp(dark,noise(x*9,y*9,z*9)>.5?.95:0); return [q.r,q.g,q.b]; } }); const P=g.attributes.position; let out=0; for (let i=0; i<12; i++) out+=new THREE.Vector3().fromBufferAttribute(P,240+i).sub(c.getPointAt(.5)).dot(new THREE.Vector3().fromBufferAttribute(g.attributes.normal,240+i)); if (out<0) { const i=g.index.array; for (let k=0; k<i.length; k+=3) [i[k],i[k+1]]=[i[k+1],i[k]]; g.computeVertexNormals(); } L.push([g,null,{ gloss:.4 }]);
  L.push([orb(-.08,1.04,.15,.22,.20,.24,[0,0,0],18),'#7ecb45',{ gloss:.4 }],[orb(-.08,.97,.33,.17,.12,.15,[0,0,0],14),'#8fd84c',{ gloss:.4 }],[orb(-.08,.90,.34,.15,.06,.13,[.15,0,0],12),'#5fae3c']); for (const s of [-1,1]) L.push(...eye(-.08+s*.12,1.14,.28,.08,0,0));
  for (let i=0; i<11; i++) { const a=i/10*Math.PI; L.push([orb(-.08+Math.cos(a)*.15,.925+.02*rnd(i),.34+Math.sin(a)*.13,.045+.02*rnd(i+3),undefined,undefined,[0,0,0],7),'#ffffff']); }
  L.push([wire([[.02,.94,.47],[.34,.98,.48],[.58,1.06,.44]],.024,6,8),'#ff5a8a',{ gloss:.5 }],[box(.02,.95,.45,.16,.05,.07,[0,0,.1]),'#ffffff']); L.push([bent([[-.16,.78,.10],[.26,.72,.36],[.56,.90,.42],[.60,1.08,.43]],.05,.7),'#4fae48']);
  // Wastafel met kraan en bekertje.
  L.push([at(turned([[0,.0],[.12,0],[.07,.10],[.07,.42],[.30,.54],[.34,.62],[.30,.62],[.24,.56],[0,.52]],22),-.56,0,.06),'#eef6fb',{ gloss:.8 }],[wire([[-.56,.60,-.20],[-.56,.82,-.20],[-.56,.86,-.10],[-.56,.80,-.04]],.026,7,12),'#d6a23e',{ gloss:.9 }],[at(turned([[0,0],[.05,0],[.06,.13],[.05,.13]],10),-.36,.62,.14),'#5ac0ff',{ gloss:.7 }]);
  return join(L);
}
/* Een hengelvis leest de krant bij zijn eigen lampje. */
function angler() {
  const L=[], skin='#7c4a78'; L.push([orb(.02,.56,-.06,.52,.48,.40,[0,0,0],26),skin,{ gloss:.35 }],[orb(.02,.34,.10,.44,.20,.34,[0,0,0],18),'#633a68',{ gloss:.35 }]); for (const s of [-1,1]) { L.push(...eye(.02+s*.19,.80,.25,.115,0,-.35),[new THREE.TorusGeometry(.135,.017,6,20).translate(.02+s*.19,.79,.37),'#f2c44c',{ gloss:.9 }]); L.push([orb(.02+s*.52,.50,-.06,.17,.12,.04,[0,s*-.5,s*.5],12),'#9a5c90']); } L.push([wire([[-.035,.79,.38],[.02,.81,.385],[.075,.79,.38]],.014,5,5),'#f2c44c']);
  for (let i=0; i<12; i++) { const a=(i/11-.5)*2.3, x=.02+Math.sin(a)*.42, z=.05+Math.cos(a)*.36; L.push([at(new THREE.ConeGeometry(.028,.13+.07*rnd(i),6),x,.53,z),'#fff6dc',{ gloss:.7 }]); } L.push([wire(Array.from({ length:9 },(_,i)=>{ const a=(i/8-.5)*2.4; return [.02+Math.sin(a)*.43,.475,.045+Math.cos(a)*.37]; }),.028,6,20),'#472650']);
  L.push([wire([[.02,1.0,-.02],[.06,1.26,.02],[-.16,1.36,.24],[-.30,1.22,.40]],.022,6,18),'#5a3460'],[orb(-.30,1.13,.42,.085,.10,.085,[0,0,0],14),'#eafff0',{ gloss:1 }]);
  for (const s of [-1,1]) { L.push([box(.02+s*.21,.25,.56,.42,.40,.014,[-.35,s*-.28,0]),'#f7f0df']); for (let i=0; i<5; i++) L.push([box(.02+s*.215,.37-i*.062,.535+.022*i+.012,i?.32:.24,i?.014:.032,.01,[-.35,s*-.28,0]),'#8d8798']); L.push([orb(.02+s*.43,.27,.52,.07,.10,.05,[0,0,s*.3],10),'#9a5c90']); }
  return join(L);
}
/* Een mol met een mijnlamp en een schep. */
function mole() {
  const L=[], fur='#5a4a5c', pink='#ff9fa6'; L.push([orb(0,.44,0,.36,.44,.32,[0,0,0],22),fur],[orb(0,.36,.13,.25,.30,.22,[0,0,0],16),'#8b748a'],[orb(0,.82,.08,.27,.24,.26,[0,0,0],20),fur],[orb(0,.77,.32,.13,.10,.15,[0,0,0],14),'#8b748a'],[orb(0,.80,.46,.065,.055,.055,[0,0,0],12),pink,{ gloss:.6 }]);
  for (const s of [-1,1]) { L.push(...eye(s*.115,.88,.285,.055,0,0),[orb(s*.17,.06,.20,.12,.05,.17,[0,0,0],10),pink]); for (let i=0; i<2; i++) L.push([wire([[s*.07,.76+.02*i,.40],[s*.28,.74+.06*i,.38]],.006,4,3),'#e9dfe8']); L.push([box(s*.035,.665,.42,.055,.08,.02),'#ffffff']); }
  L.push([orb(0,.98,.05,.29,.16,.28,[0,0,0],18),'#ffc22e',{ gloss:.6 }],[orb(0,.96,.07,.34,.035,.33,[0,0,0],18),'#f0aa1c',{ gloss:.6 }],[place(new THREE.CylinderGeometry(.075,.085,.08,14),0,1.04,.33,1,1,1,[1.45,0,0]),'#6b7286'],[orb(0,1.045,.37,.065,.065,.03,[0,0,0],12),'#fffbe0',{ gloss:1 }]);
  L.push([bent([[.30,.56,.06],[.48,.46,.24],[.52,.62,.32]],.085,.8),fur],[orb(.53,.66,.33,.10,.09,.07,[0,0,0],10),pink],[bent([[-.30,.56,.06],[-.50,.66,.20],[-.56,.86,.24]],.085,.8),fur],[orb(-.57,.93,.25,.10,.09,.06,[0,0,0],10),pink]); for (let i=0; i<4; i++) L.push([orb(-.65+i*.055,1.02+.02*Math.sin(i*1.05),.26,.025,.055,.025,[0,0,0],6),pink]);
  L.push([wire([[.53,1.20,.34],[.56,.24,.38]],.026,6,3),'#b57a42'],[orb(.57,.15,.385,.13,.17,.03,[0,0,0],12),'#aeb8c8',{ gloss:.7 }],[wire([[.44,1.20,.34],[.62,1.21,.34]],.03,6,3),'#b57a42']); for (let i=0; i<12; i++) L.push([orb(-.48+.30*(rnd(i)-.5)*2,.05+.16*rnd(i+5)*(1-Math.abs(rnd(i)-.5)*2),.12+.2*rnd(i+9),.09+.05*rnd(i+2),undefined,undefined,[0,0,0],8),i%3?'#8a5836':'#b27a4c']);
  return join(L);
}
/* Een worm met een bolhoed en een vlinderdas, aan een tafeltje met een appel. */
function worm() {
  const L=[], p=[[-.62,.07,.12],[-.34,.10,.16],[-.14,.20,.06],[-.16,.50,.0],[-.14,.80,.06]], c=new THREE.CatmullRomCurve3(p.map(q=>new THREE.Vector3(...q))); for (let i=0; i<=17; i++) { const o=c.getPointAt(i/17); L.push([orb(o.x,o.y,o.z,.155-.06*Math.max(0,1-i/5),undefined,undefined,[0,0,0],12),i===9||i===10?'#ff6f86':i%2?'#ff9db0':'#f98aa2',{ gloss:.35 }]); }
  L.push([orb(-.14,.94,.08,.19,.19,.18,[0,0,0],18),'#ffa6b6',{ gloss:.35 }]); for (const s of [-1,1]) L.push(...eye(-.14+s*.075,.98,.22,.066,.2,-.1),[orb(-.14+s*.075,.74,.20,.07,.05,.03,[0,0,s*.35],8),'#2f6fd6']); L.push([orb(-.14,.74,.215,.028,.028,.025,[0,0,0],8),'#ffd24a'],[wire([[-.20,.885,.255],[-.14,.865,.262],[-.08,.885,.255]],.011,5,6),'#8a2f48']);
  L.push([orb(-.14,1.09,.06,.25,.025,.24,[.05,0,0],18),'#2a2433'],[at(turned([[.165,0],[.17,.10],[.14,.18],[.07,.215],[0,.22]],18),-.14,1.09,.06),'#3a3246'],[at(turned([[.172,.01],[.174,.06]],18),-.14,1.09,.06),'#e8503f']);
  L.push([place(new THREE.CylinderGeometry(.34,.34,.045,24),.44,.46,.06),'#c98648'],[place(new THREE.CylinderGeometry(.04,.06,.44,10),.44,.22,.06),'#a8683a'],[place(new THREE.CylinderGeometry(.20,.22,.04,16),.44,.02,.06),'#a8683a'],[place(new THREE.CylinderGeometry(.24,.24,.012,22),.44,.49,.08),'#ffffff',{ gloss:.5 }],[orb(.44,.64,.08,.165,.15,.16,[0,0,0],18),'#e23a34',{ gloss:.7 }],[wire([[.44,.77,.08],[.46,.87,.08]],.014,5,3),'#6b4526'],[orb(.52,.86,.08,.075,.022,.04,[0,0,.3],8),'#6fbf3f'],[orb(.36,.66,.20,.055,.055,.04,[0,0,0],10),'#fff0c4']);
  return join(L);
}
/* Een salamander ligt in een strandstoel naast de lava, met zonnebril en parasol. */
function newt() {
  const L=[], skin='#ff8a1f', spot='#2a2030'; for (const z of [-.20,.26]) L.push([wire([[-.72,.02,z],[.20,.42,z]],.024,6,3),'#8a5a34'],[wire([[.50,.02,z],[-.44,.44,z],[-.70,.92,z]],.024,6,8),'#8a5a34']);
  const W=10, pos=[], col=[], id=[], path=[[.42,.16],[.10,.25],[-.24,.33],[-.46,.52],[-.68,.92]], c=new THREE.CatmullRomCurve3(path.map(([x,y])=>new THREE.Vector3(x,y,0))), A=new THREE.Color('#ffffff'), B=new THREE.Color('#2fa7c9'); for (let i=0; i<=16; i++) { const o=c.getPointAt(i/16); for (let j=0; j<=W; j++) { const k=Math.floor(j/2)%2?A:B; pos.push(o.x,o.y-.03*Math.sin(j/W*Math.PI),-.20+.46*j/W); col.push(k.r,k.g,k.b); if (i<16&&j<W) { const a=i*(W+1)+j; id.push(a,a+1,a+W+1,a+1,a+W+2,a+W+1,a+1,a,a+W+1,a+W+2,a+1,a+W+1); } } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(id); g.setAttribute('normal',new THREE.Float32BufferAttribute(pos.map((_,i)=>[.45,.86,.25][i%3]),3)); L.push([g,null]);
  L.push([bent([[-.50,.78,.03],[-.34,.52,.05],[-.08,.42,.05],[.22,.36,.05],[.50,.30,.10],[.76,.40,.14],[.78,.56,.14]],.165,.16,10),skin,{ gloss:.5 }],[orb(-.50,.93,.07,.22,.17,.20,[0,0,0],18),skin,{ gloss:.5 }],[orb(-.45,.88,.20,.17,.09,.12,[0,0,0],14),'#ffc25a',{ gloss:.5 }]);
  for (const [x,y,z,r] of [[-.26,.60,.14,.05],[-.06,.55,.10,.06],[.14,.50,.10,.05],[.34,.44,.12,.045],[-.55,1.06,.10,.05]]) L.push([orb(x,y,z,r,r*.6,r,[0,0,0],8),spot]);
  for (const s of [-1,1]) L.push([orb(-.49+s*.095,.97,.255,.088,.065,.03,[0,0,0],12),'#171222',{ gloss:1 }],[orb(-.52+s*.095,.99,.285,.02,.012,.006,[0,0,s*.5],6),'#ffffff']); L.push([wire([[-.57,.985,.27],[-.41,.985,.27]],.014,5,2),'#171222'],[wire([[-.57,.875,.285],[-.47,.835,.315],[-.36,.875,.295]],.013,5,8),'#8a3414']);
  L.push([bent([[-.34,.60,.18],[-.16,.66,.34],[-.12,.84,.38]],.05,.8),skin],[at(turned([[0,0],[.02,.01],[.085,.15],[.075,.15],[0,.02]],14),-.11,.88,.38),'#8fe9ff',{ gloss:.9 }],[wire([[-.10,.94,.38],[-.02,1.14,.38]],.012,5,3),'#ff4a7a'],[orb(-.19,1.03,.38,.045,.045,.015,[0,0,0],10),'#ffe14a'],[bent([[.10,.42,.18],[.24,.58,.26],[.42,.34,.30]],.05,.8),skin],[orb(.45,.31,.31,.08,.04,.06,[0,0,0],8),skin]);
  L.push([wire([[.46,.0,-.30],[.34,1.18,-.26]],.022,6,3),'#f6e7c4']); const roof=new THREE.ConeGeometry(.56,.24,16,1,true).toNonIndexed(), R=roof.attributes.position, rc=[]; const a1=new THREE.Color('#ff4a5a'), a2=new THREE.Color('#fff4dc'); for (let i=0; i<R.count; i+=3) { const a=Math.atan2(R.getZ(i)+R.getZ(i+1)+R.getZ(i+2),R.getX(i)+R.getX(i+1)+R.getX(i+2)), k=Math.floor((a/tau+1)*8+.001)%2?a1:a2; for (let j=0; j<3; j++) rc.push(k.r,k.g,k.b); } roof.setAttribute('color',new THREE.Float32BufferAttribute(rc,3)); roof.computeVertexNormals(); L.push([roof.rotateZ(.16).translate(.34,1.20,-.20),null]);
  return join(L);
}
export const FOLK={ crab,octopus,puffer,chef,eel,angler,mole,worm,newt };
