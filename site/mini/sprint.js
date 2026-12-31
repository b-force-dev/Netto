// De honderd meter: een baan van start tot finish, met precies zoveel afdrukken als passen, eerlijk verdeeld over de afstand.
import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { Clay, join, wire, noise } from '../clay.js';
import { matte, blot, blotTexture } from '../studio.js';
import { tau } from './kit.js';
import { mood, follow } from './growth.js';
import { tamed } from './flow.js';
import { framing, smooth } from './diorama.js';

const col=c=>new THREE.Color(c), EXACT=600, MOST=900, LONG=9.6, WIDE=2.5;
function tint(geo,fn) { const g=geo.index?geo.toNonIndexed():geo, P=g.attributes.position, c=[]; for (let i=0; i<P.count; i++) { const t=fn(P.getX(i),P.getY(i),P.getZ(i)); c.push(t.r,t.g,t.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g; }
// Voetzool van een sprintschoen, van hiel (x=-1) tot teen (x=1).
const SOLE=[[-1,0],[-.97,.12],[-.85,.20],[-.6,.215],[-.25,.18],[.05,.20],[.35,.285],[.62,.30],[.84,.23],[.97,.09],[1,-.02],[.95,-.13],[.78,-.235],[.5,-.275],[.2,-.235],[-.2,-.185],[-.6,-.205],[-.85,-.19],[-.97,-.11]];
const outline=(k=1)=>new THREE.Shape(new THREE.CatmullRomCurve3(SOLE.map(([x,z])=>new THREE.Vector3(x*k,z*k,0)),true).getPoints(70).map(p=>new THREE.Vector2(p.x,p.y)));
const rise=x=>.16*Math.max(0,x-.45)**1.6+.10*Math.max(0,-x-.1)**1.3;

function spike() {
  const gold='#f4b11d', f=new Clay(gold,.12), list=[];
  f.ball([-.76,.25,0],[.20,.24,.165]).ball([-.46,.24,0],[.40,.22,.155]).ball([.02,.20,.0],[.46,.20,.195]).ball([.46,.145,.0],[.42,.135,.245]).ball([.76,.115,-.01],[.20,.095,.17]);
  f.ball([-.68,.42,0],[.215,.17,.135],{k:.07}).ball([-.34,.38,0],[.26,.13,.10],{k:.09}).ball([-.38,.47,0],[.10,.13,.075],{k:.05,rot:[0,0,.5]});
  f.ball([-.665,.64,0],[.185,.34,.100],{cut:true,k:.025});
  f.paint([-.665,.42,0],[.185,.20,.103],'#241c2c',{soft:.10}).paint([-.16,.40,0],[.30,.13,.074],'#241c2c',{soft:.14}).paint([-.98,.24,0],[.20,.21,.30],'#e8472d',{soft:.10}).paint([.92,.10,0],[.17,.20,.30],'#e8472d',{soft:.12});
  for (const [x,w] of [[-.33,.030],[-.19,.030]]) for (let q=0; q<9; q++) f.paint([x+.018*q,.07+.030*q,0],[w,.030,.5],'#fff8ea',{soft:.25});
  // Drie ribbels op de zijkant geven steun; de rest is glad.
  f.rough((x,y,z)=>x>-.62&&x<.12&&y<.36&&Math.abs(z)>.10?.014*Math.max(0,1-Math.abs(((x+.42*y+.62)/.165)%1-.5)*4)*smooth(-.62,-.5,x)*smooth(.12,0,x)*smooth(.36,.28,y):0);
  const g=f.build({cell:.0165,box:[-1.08,-.02,-.33,1.04,.68,.33],shade:.55}), P=g.attributes.position; for (let i=0; i<P.count; i++) P.setY(i,Math.max(P.getY(i),.012)+rise(P.getX(i))); { const C=g.attributes.color, N=g.attributes.normal; for (let i=0; i<P.count; i++) { const k=.86+.22*smooth(-.4,.9,N.getY(i))+.07*Math.sin(P.getX(i)*210)*Math.sin(P.getY(i)*210+P.getZ(i)*120); C.setXYZ(i,C.getX(i)*k,C.getY(i)*k,C.getZ(i)*k); } } list.push([g,null,{gloss:.4}]);
  // Dunne harde zool met noppen onder de voorvoet.
  const plate=new THREE.ExtrudeGeometry(outline(.965),{depth:.022,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:3,curveSegments:4}).rotateX(Math.PI/2).translate(0,.02,0), Q=plate.attributes.position; for (let i=0; i<Q.count; i++) Q.setY(i,Q.getY(i)+rise(Q.getX(i))); plate.computeVertexNormals(); list.push([plate,'#fff8ea',{gloss:.6}]);
  for (const [x,z] of [[.88,.02],[.72,.16],[.70,-.13],[.50,.19],[.46,-.17],[.28,.12],[.24,-.12]]) list.push([new THREE.ConeGeometry(.026,.15,8).rotateX(Math.PI).translate(x,-.10+rise(x),z),'#e8edf2',{gloss:.9}],[new THREE.CylinderGeometry(.036,.036,.02,10).translate(x,-.025+rise(x),z),'#2a2230']);
  // Veters over de wreef, strak gestrikt.
  const top=x=>.470-.36*(x+.30)+.06*Math.max(0,x)+.005; for (let i=0; i<6; i++) { const x=-.29+i*.082, w=.098+.004*i; list.push([wire([[x,top(x)-.030,w],[x+.020,top(x)+.018,w*.45],[x+.045,top(x+.045)+.020,-w*.45],[x+.062,top(x+.06)-.030,-w]],.0165,7,14),'#fffdf5']); }
  for (const s of [-1,1]) list.push([wire([[-.30,.525,0],[-.36,.60,s*.06],[-.33,.58,s*.14],[-.25,.50,s*.09],[-.29,.52,0]],.014,6,22),'#fffdf5'],[wire([[-.30,.525,0],[-.22,.50,s*.10],[-.14,.41,s*.185]],.014,6,12),'#fffdf5']);
  list.push([wire([[-.86,.52,0],[-.95,.60,0],[-.91,.67,0],[-.83,.60,0]],.017,6,14),'#2a2230']);
  return join(list);
}
// Afdruk: de zool als dunne laag, met een ondiepe holte op de plek van de voetboog.
function print() { const g=new THREE.ExtrudeGeometry(outline(1),{depth:.02,bevelEnabled:false,curveSegments:2}).rotateX(-Math.PI/2); return g; }

let shapes;
export function strides(root,kit) {
  shapes ??= { spike:spike(),print:print() };
  mood(root,{sky:1.35,key:2.9,rim:2.1,keyColor:'#fff1d6',groundColor:'#8a4a3a',from:[-4,9,7]});
  const { group,mesh,box }=kit, all=group(root,0,-.9,0), track=group(all); all.rotation.y=-.0;
  // Kunststof baan met korrel, gras ernaast en een onderlaag die je aan de rand ziet.
  const L=LONG+4.5, MID=-1.2, grain=(a,b)=>(x,y,z)=>col(a).lerp(col(b),noise(x*2.1,y*4,z*2.1)*.55+.45*rnd(Math.round(x*37)+Math.round(z*53)*7));
  const slab=(h,d,y,z,a,b)=>mesh(track,tint(new THREE.BoxGeometry(L,h,d,Math.ceil(L*7),1,Math.ceil(d*7)).translate(MID,y,z),grain(a,b)),matte({roughness:.95}));
  slab(.16,WIDE,-.08,0,'#d4512f','#b83d22'); slab(.20,WIDE+1.5,-.27,0,'#5a4a4c','#433a40'); slab(.26,WIDE+1.5,-.50,0,'#8a6a52','#6d5240'); for (const s of [-1,1]) slab(.15,.75,-.085,s*(WIDE/2+.375),'#5fa043','#458235');
  const white=new THREE.MeshStandardMaterial({color:'#fffaf0',roughness:.85}), bar=(w,d,x,z)=>mesh(track,new THREE.BoxGeometry(w,.012,d),white,x,.006,z);
  for (const s of [-1,1]) bar(L,.06,MID,s*(WIDE/2-.08)); bar(.08,WIDE-.2,-LONG/2+.05,0);
  const from=-LONG/2+.05, to=LONG/2-.55; // start en finish
  const cells=[[],[]]; for (let i=0; i<3; i++) for (let j=0; j<14; j++) cells[(i+j)%2].push(new THREE.BoxGeometry(.18,.013,.18).translate(to+(i-1)*.18,.007,(j-6.5)*.18)); for (const k of [0,1]) mesh(track,join(cells[k].map(g=>[g,k?'#231f2b':'#fffaf0'])),matte({roughness:.85}));
  // Finishpalen met een lint.
  for (const s of [-1,1]) { mesh(track,new THREE.CylinderGeometry(.045,.055,1.75,14),matte({vertexColors:false,color:'#fffaf0'}),to,.875,s*(WIDE/2+.12)); mesh(track,new THREE.SphereGeometry(.085,18,12),new THREE.MeshStandardMaterial({color:'#f2b430',roughness:.35}),to,1.8,s*(WIDE/2+.12)); blot(track,.2,.2,'#123',.5,.004).position.set(to,.004,s*(WIDE/2+.12)); }
  const tape=mesh(track,new THREE.PlaneGeometry(WIDE+.24,.15,40,1).rotateY(Math.PI/2),new THREE.MeshStandardMaterial({color:'#fff4dd',side:THREE.DoubleSide,roughness:.7}),to,1.15,0), T=tape.geometry.attributes.position, still=T.array.slice();
  // De schoen staat met zijn teen achter de startlijn.
  const start=group(track,from-1.62,0,.05); start.scale.setScalar(1.85); const shoe=group(start), under=blot(start,1.25,.52,'#3a0f0a',.7,.012); start.rotation.y=.20; mesh(shoe,shapes.spike,matte({roughness:.55}));
  const paint=new THREE.MeshStandardMaterial({color:'#ffffff',emissive:'#ffb42e',emissiveIntensity:.18,roughness:.6}), mirror=shapes.print.clone().scale(1,1,-1); for (let i=0, P=mirror.attributes.position, N=mirror.attributes.normal; i<P.count; i+=3) for (const A of [P,N]) { const x=A.getX(i), y=A.getY(i), z=A.getZ(i); A.setXYZ(i,A.getX(i+1),A.getY(i+1),A.getZ(i+1)); A.setXYZ(i+1,x,y,z); }
  const feet=[shapes.print,mirror].map(g=>{ const m=new THREE.InstancedMesh(g,paint,MOST/2); m.count=0; m.frustumCulled=false; track.add(m); return m; });
  const o=new THREE.Object3D(), hue=new THREE.Color(), a=col('#ffd35a'), b=col('#fff6dc'), count=follow(6); let seen=-1, off=0, some=false;
  const place=n=>{
    // Tijdens het lopen naar een nieuw getal schuiven de afdrukken mee; ze blijven altijd gelijk verdeeld.
    const total=Math.max(1,n), gap=(to-from-.35)/total, long=Math.min(.62,gap*.62), wide=Math.max(long*1.08,.55*smooth(.24,.03,long)), all=Math.min(MOST,Math.ceil(n)), c=[0,0];
    for (let i=0; i<all; i++) { const s=i%2, m=feet[s]; o.position.set(from+.35+gap*(i+1)-long*1.02-.28,.014,(s?1:-1)*Math.min(.40,.16+wide*.55)); o.scale.set(long,1,wide); o.updateMatrix(); m.setMatrixAt(c[s],o.matrix); m.setColorAt(c[s]++,hue.copy(s?a:b)); }
    feet.forEach((m,s)=>{ m.count=c[s]; m.instanceMatrix.needsUpdate=true; if (m.instanceColor) m.instanceColor.needsUpdate=true; });
  };
  const view={ height:7.6,width:8.4,dir:[-7.4,6.4,7.6],look:[0,0,0] }, fit=framing(all,view.dir,8.9,7.3); fit([[MID-L/2,MID+L/2,-.6,.1,-WIDE/2-.7,WIDE/2+.7],[from-3,from,0,1.9,-1,1],[to-.1,to+.1,0,1.9,-WIDE/2,WIDE/2]]);
  return {
    ...view,halo:'#ffcf69',
    set(n) { some=!!n; count.set(tamed(n,EXACT,MOST)); },
    update(t,dt) {
      const n=count.step(dt); if (n!==seen) { seen=n; place(n); }
      off+=((some?1:0)-off)*(dt?1-Math.exp(-dt*6):1);
      // Leeg: klaar voor de start. Met een getal komt de hiel los.
      const up=.5+.5*Math.sin(t*1.8); shoe.rotation.z=-(.34+.05*up)*off; shoe.position.set(.06*off,.175+(.32+.05*up)*off,0); under.material.opacity=.7-.3*off;
      for (let i=0; i<T.count; i++) { const z=still[i*3+2], k=1-(z/(WIDE/2+.12))**2; T.setX(i,still[i*3]+.10*k*Math.sin(t*1.7+z*1.5)); T.setY(i,still[i*3+1]-.05*k+.02*k*Math.sin(t*2.3+z*3)); } T.needsUpdate=true;
    },
  };
}
