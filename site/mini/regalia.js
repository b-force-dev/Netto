// De kroon met hermelijn, fluweel en edelstenen, het kussen, de marmeren zuil en de rozen. Eén eenheid is de straal van de kroon.
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { join, orb, place, wire, noise } from '../clay.js';
import { tau } from './kit.js';

const lathe=(pts,n=64)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),n), S=Math.sin, K=Math.cos;
const bead=(x,y,z,r,n=8)=>orb(x,y,z,r,r,r,undefined,n);
const turned=(g,a)=>g.rotateY(a);
const relief=(pts,depth,edge)=>{ const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))),{ depth,bevelEnabled:true,bevelSize:edge,bevelThickness:edge,bevelSegments:2,curveSegments:4 }); return g.translate(0,0,-depth/2); };
// Een plat stuk buigt mee met de band.
const bent=(g,r)=>{ const P=g.attributes.position; for (let i=0; i<P.count; i++) { const a=P.getX(i)/r, q=r+P.getZ(i); P.setXYZ(i,S(a)*q,P.getY(i),K(a)*q); } g.computeVertexNormals(); return g; };
// Een boog van de kroon: omhoog, naar buiten en dan met een zachte duik naar het midden.
const ARCH=[[1.0,.98],[1.10,1.24],[1.10,1.52],[.98,1.76],[.74,1.92],[.46,1.94],[.20,1.86],[.0,1.80]];
const cross=(q,w=.10)=>[[-w*.35,w*.35],[-w,q],[w,q],[w*.35,w*.35],[q,w],[q,-w],[w*.35,-w*.35],[w*.9,-q*1.15],[-w*.9,-q*1.15],[-w*.35,-w*.35],[-q,-w],[-q,w]];
// Een lelie: een spits middenblad, twee omkrullende zijbladen en een bandje.
const lily=()=>join([[orb(0,.20,0,.085,.25,.045,undefined,14),'#ffffff'],...[-1,1].flatMap(s=>[[orb(s*.12,.10,0,.055,.15,.040,[0,0,-s*.62],12),'#ffffff'],[orb(s*.215,.13,0,.050,.055,.040,undefined,10),'#ffffff'],[orb(s*.09,-.13,0,.035,.09,.035,[0,0,s*.7],10),'#ffffff']]),[new THREE.BoxGeometry(.24,.055,.10).translate(0,-.03,0),'#ffffff'],[orb(0,-.15,0,.045,.10,.035,undefined,10),'#ffffff']]);

export function* crown(signs) {
  const gold=[], soft=[], gems=[], curve=new THREE.CatmullRomCurve3(ARCH.map(([r,y])=>new THREE.Vector3(0,y,r)));
  gold.push([lathe([[.93,.30],[1.0,.30],[1.05,.33],[1.05,.37],[1.0,.40],[.995,.66],[1.05,.69],[1.05,.73],[1.0,.76],[.93,.76]],96),'#ffffff']);
  for (let i=0; i<4; i++) {
    yield; const a=i*tau/4, b=a+tau/8;
    gold.push([turned(bent(relief(cross(.185),.05,.018).translate(0,.985,0),1.0),a),'#ffffff'],[turned(lily().translate(0,.985,1.02),b),'#ffffff']);
    gems.push([turned(orb(0,.985,1.06,.062,.062,.04,undefined,12),a),i%2?'#0b3fb0':'#c10f2c']); for (const [x,y] of [[0,.13],[0,-.13],[.13,0],[-.13,0]]) soft.push([turned(bead(x,.985+y,1.045,.024),a),'#fff6e6',{ gloss:.7 }]);
    gems.push([turned(orb(0,1.15,1.055,.036,.052,.03,undefined,10),b),'#0f8a55']);
    // Boogband met parels in het midden.
    const n=22, w=.085, pos=[], idx=[], T=new THREE.Vector3(), P=new THREE.Vector3(); for (let j=0; j<=n; j++) { curve.getPoint(j/n,P); curve.getTangent(j/n,T); const ny=T.z, nz=-T.y, W=w*(1-.35*j/n); for (const [x,o] of [[-1,-.02],[-.8,.03],[.8,.03],[1,-.02]]) pos.push(x*W,P.y-ny*o,P.z-nz*o); if (j<n) for (let k=0; k<4; k++) { const p=j*4+k, q=j*4+(k+1)%4; idx.push(p,p+4,q,q,p+4,q+4); } if (j%2===1&&j<n-1) soft.push([turned(bead(0,P.y-ny*.045,P.z-nz*.045,.040),a),'#fff6e6',{ gloss:.7 }]); }
    const band=new THREE.BufferGeometry(); band.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); band.setIndex(idx); band.computeVertexNormals(); gold.push([turned(band,a),'#ffffff']); for (const s of [-1,1]) { const e=new THREE.CatmullRomCurve3(curve.getPoints(12).map((p,j)=>new THREE.Vector3(s*w*(1-.35*j/12),p.y,p.z))); gold.push([turned(new THREE.TubeGeometry(e,22,.020,6),a),'#ffffff']); }
  }
  yield; for (let i=0; i<52; i++) for (const y of [.35,.71]) soft.push([bead(S(i*tau/52)*1.055,y,K(i*tau/52)*1.055,.028,7),'#fff6e6',{ gloss:.7 }]);
  yield;
  // Op de band: grote stenen in een gouden kas, of op het startscherm de rekentekens.
  for (let i=0; i<12; i++) { const a=(i+.5)*tau/12, big=i%2; if (signs) { // tekens van saffier en robijn, in een gouden kas
      const m='×÷+−'[(i+1)%4], c=i%2?'#0b3fb0':'#c10f2c', bar=(w,h,r=0)=>gems.push([turned(new THREE.BoxGeometry(w,h,.07).rotateZ(r).translate(0,.53,1.015),a),c]); if (m==='×') { bar(.24,.066,.785); bar(.24,.066,-.785); } else { bar(.23,.066); if (m==='+') bar(.066,.23); if (m==='÷') for (const s of [-1,1]) gems.push([turned(orb(0,.53+s*.088,1.02,.036,.036,.045,undefined,10),a),c]); } continue; }
    const [w,h]=big?[.125,.095]:[.075,.095]; gold.push([turned(new THREE.TorusGeometry(1,.16,8,24).scale(w,h,.12).translate(0,.53,1.01),a),'#ffffff']); gems.push([turned(orb(0,.53,1.0,w*.94,h*.94,.07,undefined,14),a),big?['#c10f2c','#0b3fb0','#0f8a55'][(i>>1)%3]:'#dff0ff']); }
  // Bol en kruis bovenop.
  gold.push([orb(0,2.0,0,.17,.17,.17,undefined,24),'#ffffff'],[new THREE.TorusGeometry(.172,.018,8,32).rotateX(Math.PI/2).translate(0,2.0,0),'#ffffff'],[new THREE.TorusGeometry(.172,.018,8,24,Math.PI).translate(0,2.0,0),'#ffffff'],[relief(cross(.145,.075),.05,.016).translate(0,2.34,0),'#ffffff']);
  gems.push([orb(0,2.34,.035,.045,.045,.03,undefined,10),'#0b3fb0']); for (const [x,y] of [[0,.175],[.175,0],[-.175,0]]) soft.push([bead(x,2.34+y,0,.036),'#fff6e6',{ gloss:.7 }]);
  yield;
  // Fluwelen muts: bolt op tussen de bogen, met een diepe vouw eronder.
  const cap=lathe([[.90,.55],[.96,.80],[1.0,1.05],[.99,1.30],[.90,1.52],[.72,1.68],[.48,1.76],[.22,1.77],[.0,1.74]].map(p=>p),96), P=cap.attributes.position, col=[]; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), a=Math.atan2(x,z), f=Math.abs(S(a*2)), k=(.86+.12*f**.6)+.018*S(a*22+y*3)*Math.max(0,1.2-y), lift=1+.03*f; P.setXYZ(i,x*k,y*lift-.02,z*k); const d=.42+.58*f**.7+.10*S(a*22+y*3)*Math.max(0,1.25-y); col.push(.33*d,.008*d,.035*d); } cap.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); cap.computeVertexNormals(); 
  yield;
  // Hermelijn: een dikke witte rol met donkere staartjes.
  const fur=lathe([[.90,.0],[1.04,-.01],[1.13,.05],[1.165,.15],[1.13,.26],[1.03,.32],[.92,.33]],160), F=fur.attributes.position; for (let i=0; i<F.count; i++) { const x=F.getX(i), y=F.getY(i), z=F.getZ(i), k=1+.045*(noise(x*16+40,y*16+40,z*16+40)-.5)+.03*(noise(x*5+9,y*5+9,z*5+9)-.5); F.setXYZ(i,x*k,y,z*k); } fur.computeVertexNormals(); soft.push([fur,'#f6efe2']);
  for (let i=0; i<30; i++) { const a=(i+.5)*tau/30, y=i%2?.20:.10; soft.push([turned(place(new THREE.SphereGeometry(1,8,6),0,y,1.155,.022,.055,.018,[.25,0,.12]),a),'#17110f']); }
  yield; const G=join(gold); yield; const Q=join(soft); yield; return { gold:G,soft:Q,gems:join(gems),cap:join([[cap]]) };
}

// Kussen met een bies van gouden koord en kwasten aan de hoeken.
export function cushion() {
  const g=new THREE.SphereGeometry(1,64,32), P=g.attributes.position, pw=(v,e)=>Math.sign(v)*Math.abs(v)**e; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), l=Math.hypot(x,z)||1, a=Math.atan2(x,z), r=l**.55, sq=1/Math.max(.7,Math.abs(x/l),Math.abs(z/l)), edge=1+(sq-1)*.62*r, fold=.018*S(a*28)*r**6; P.setXYZ(i,x/l*r*edge*1.36,pw(y,.8)*(.34*(1-.55*r**4)+.02)+fold-.09*Math.exp(-((l-0)**2)*5)*(y>0?1:0),z/l*r*edge*1.36); } g.computeVertexNormals();
  const rim=[...Array(96).keys()].map(i=>{ const a=i*tau/96, sq=1/Math.max(Math.abs(S(a)),Math.abs(K(a))), e=(1+(sq-1)*.62)*1.375; return [S(a)*e,.018*S(a*28),K(a)*e]; }); rim.push(rim[0]);
  const gold=[[wire(rim,.034,6,240),'#ffffff']]; for (const [x,z] of [[1,1],[1,-1],[-1,1],[-1,-1]]) { const q=1.375*1.257*.7071, X=x*q, Z=z*q, o=.06; gold.push([bead(X+x*o,-.03,Z+z*o,.075,10),'#ffffff'],[new THREE.ConeGeometry(.10,.36,14,1,true).translate(X+x*o*1.6,-.25,Z+z*o*1.6),'#e8d2a8'],[new THREE.TorusGeometry(.05,.02,6,14).rotateX(Math.PI/2).translate(X+x*o*1.6,-.10,Z+z*o*1.6),'#ffffff']); }
  return { cloth:join([[g,'#1b2a63']]),gold:join(gold) };
}
// Achthoekige zuil: voet, geribde schacht en een breed blad met gouden lijsten. Bovenkant op y = 2.4.
export function pillar() {
  const shaft=lathe([[.74,.52],[.70,.70],[.66,1.2],[.66,1.7],[.72,1.96]],96), P=shaft.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), z=P.getZ(i), a=Math.atan2(x,z), k=1-.075*Math.abs(S(a*10))**.6; P.setXYZ(i,x*k,P.getY(i),z*k); } shaft.computeVertexNormals();
  const eight=pts=>lathe(pts,8).toNonIndexed(), flat=g=>{ g.computeVertexNormals(); return g.rotateY(tau/16); };
  return { stone:join([[flat(eight([[0,0],[1.42,0],[1.42,.20],[1.30,.24],[1.30,.34],[0,.34]])),'#efe6d6'],[lathe([[1.06,.34],[1.10,.40],[1.04,.48],[.84,.50],[.76,.54]],64),'#f4ecdd'],[shaft,'#f6efe2'],[lathe([[.72,1.94],[.80,2.0],[.98,2.10],[1.20,2.16]],64),'#f4ecdd'],[flat(eight([[0,2.14],[1.50,2.14],[1.58,2.20],[1.58,2.34],[1.52,2.40],[0,2.40]])),'#f8f2e6']]),
    gold:join([[new THREE.TorusGeometry(.79,.035,8,64).rotateX(Math.PI/2).translate(0,.545,0),'#ffffff'],[new THREE.TorusGeometry(.76,.035,8,64).rotateX(Math.PI/2).translate(0,1.95,0),'#ffffff'],[new THREE.TorusGeometry(1.0,.028,8,64).rotateX(Math.PI/2).translate(0,2.105,0),'#ffffff']]) };
}

/* ---------- rozen ---------- : hart naar +z, straal 1. fine: met bolle blaadjes voor dichtbij */
export function rose(fine) {
  const pos=[], col=[], idx=[]; const petal=(a,r0,r1,wide,lift,tip,c0,c1)=>{ const nu=fine?4:2, nv=fine?3:1, base=pos.length/3; for (let j=0; j<=nv; j++) for (let i=0; i<=nu; i++) { const u=(i/nu-.5)*2, v=j/nv, w=wide*(.55+.45*S(Math.min(1,v*1.25)*Math.PI*.62))*(v>.9?.86:1), ang=a+u*w, r=r0+(r1-r0)*v*(1-.10*u*u*v), z=lift*(1-v)+tip*v+.12*(1-u*u)*S(v*Math.PI)-.10*u*u; pos.push(S(ang)*r,K(ang)*r,z); const k=c0+(c1-c0)*v; col.push(k,k,k); if (i<nu&&j<nv) { const p=base+j*(nu+1)+i, q=p+nu+1; idx.push(p,p+1,q,p+1,q+1,q); } } };
  const rings=fine?[[5,.30,1.0,.74,.10,.04,.40,1.05,0],[5,.22,.80,.78,.30,.30,.34,.92,.6],[4,.12,.56,.92,.40,.54,.28,.80,.2],[3,.02,.32,1.1,.50,.72,.24,.70,.9]]:[[5,.20,1.0,.72,.12,.04,.42,1.05,0],[4,.10,.68,.86,.34,.42,.32,.90,.5],[3,.0,.34,1.1,.46,.68,.24,.72,.2]];
  for (const [n,r0,r1,w,z0,z1,c0,c1,o] of rings) for (let i=0; i<n; i++) petal(i/n*tau+o,r0,r1,w,z0,z1,c0,c1);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Drie blaadjes aan een steeltje, plat in het xy-vlak met een nerf.
export function leaves() {
  const pos=[], col=[], idx=[]; for (const [a,s] of [[0,1],[1.25,.8],[-1.25,.8]]) { const b=pos.length/3, at=(x,y,z,k)=>{ pos.push((K(a)*x+S(a)*y)*s,(-S(a)*x+K(a)*y)*s,z); col.push(k,k,k); }; at(0,.08,0,.6); at(-.26,.50,.10,1.05); at(0,.52,-.02,.72); at(.26,.50,.10,.95); at(0,1.0,-.10,1.0); for (const t of [[0,2,1],[0,3,2],[1,2,4],[2,3,4]]) idx.push(...t.map(i=>i+b)); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
