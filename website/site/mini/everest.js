// De Mount Everest als taarttopper: echte bergwanden met sneeuw en rots. Op de top staat geen vlag maar een wandelstok met een wapperende das.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { matte } from '../studio.js';
import { V, rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { cake, cakeFrame, DECK } from './ages.js';

const R=1.3, H=1.95;
// Scherpe graten: ruis die in het midden een vouw heeft.
const fold=(x,y,z)=>1-Math.abs(2*noise(x,y,z)-1);
/* Een piek is een piramide met holle wanden: elke wand kijkt een eigen kant op, met geulen van boven naar beneden. */
function peak(x,z,cx,cz,high,wide,sides,id) {
  const dx=x-cx, dz=z-cz, r=Math.hypot(dx,dz)/wide; let far=-9, next=-9, across=0, a=0;
  sides.forEach(([turn,steep])=>{ const d=(dx*Math.sin(turn)+dz*Math.cos(turn))/wide*steep; if (d>far) { next=far; far=d; across=(dx*Math.cos(turn)-dz*Math.sin(turn))/wide; a=turn; } else next=Math.max(next,d); });
  const edge=clamp((far-next)*5), gully=fold(across/(.35+r)*2.6+id,a*3,r*.8)*.62+fold(across/(.3+r)*6.5+id*2,a*5,r*2.2)*.38;
  const k=clamp(far+.10*(gully-.6)*edge*smooth(0,.35,far)*2.2,0,1); return [high*(1-k)**1.32,gully*edge,a];
}
const PEAKS=[[0,-.12,H,1.32,[[.05,1.12],[1.75,1.0],[3.6,1.05],[-1.45,1.08]],1],[.60,-.42,1.12,.82,[[.5,1.1],[2.2,1],[-1.2,1.15],[3.6,1]],7],[-.68,-.18,.86,.70,[[.3,1.1],[2.0,1.1],[-1.0,1],[3.4,1]],13],[.26,.50,.44,.62,[[-.5,1.1],[1.1,1],[2.7,1],[-2,1]],21]];
function rise(x,z) {
  let best=[0,0,0]; for (const q of PEAKS) { const p=peak(x,z,...q); if (p[0]>best[0]) best=p; }
  const rim=smooth(R,R*.80,Math.hypot(x,z)); rise.at=best; return rim*(best[0]+.05*smooth(0,.3,best[0])*(noise(x*15,3,z*15)-.5))+.012;
}
function build() {
  const N=230, pos=[], idx=[], clr=[], info=[], c=new THREE.Color(), snow=new THREE.Color('#fdfeff'), blue=new THREE.Color('#9fbfee'), rock=new THREE.Color('#3b3d50'), warm=new THREE.Color('#665c63'), band=new THREE.Color('#b8925c'), white=new THREE.Color();
  for (let i=0; i<=N; i++) for (let j=0; j<=N; j++) { let x=(i/N*2-1), z=(j/N*2-1); const m=Math.max(Math.abs(x),Math.abs(z)), l=Math.hypot(x,z)||1; x*=m/l*R; z*=m/l*R; pos.push(x,rise(x,z),z); info.push(rise.at[1],rise.at[2]); if (i<N&&j<N) { const a=i*(N+1)+j; idx.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); const nn=g.attributes.normal;
  for (let i=0; i<pos.length/3; i++) {
    const x=pos[i*3], y=pos[i*3+1], z=pos[i*3+2], nx=nn.getX(i), ny=nn.getY(i), gully=info[i*2], n1=noise(x*3.4,y*3.4,z*3.4), n2=noise(x*26,y*34,z*26);
    // Rotslagen lopen schuin over de wand, met de gele band vlak onder de top. Op de richels blijft sneeuw liggen.
    const run=y*8.5+x*2.4+2.2*n1, shelf=Math.abs(run-Math.round(run))*2, layer=.5+.5*Math.sin(run*Math.PI*2);
    c.copy(rock).lerp(warm,.15+.5*layer).lerp(band,.7*smooth(.07,.03,Math.abs(y-H*.80+.05*(n1-.5)))).multiplyScalar(.72+.45*n2);
    // Rechts ligt dikke sneeuw; de rotswand is kaal op de geulen en richels na.
    const lie=.17+.75*nx+.5*(ny-.5)+.55*Math.max(0,.42-gully)*2+.35*(n1-.5), ledge=smooth(.72,.95,shelf)*smooth(.35,.6,n1+.25*n2)*.85;
    const full=Math.max(smooth(.24,.34,lie),ledge,smooth(.09,.03,y+.05*(n1-.5)),smooth(H*.90,H*.95,y));
    white.copy(blue).lerp(snow,clamp(.45+.75*nx+.5*nn.getZ(i)*.4+.35*ny+.25*(n1-.5))); c.lerp(white,full); clr.push(c.r,c.g,c.b);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); return g;
}
function cane() {
  const list=[[wire([[0,-.12,0],[0,.3,0],[0,.72,0],[.0,.84,0],[.045,.935,0],[.125,.965,0],[.2,.92,0],[.225,.83,0]],.036,12,48),'#9a5a2a',{gloss:.55}],[orb(.225,.825,0,.038,.03,.038,[0,0,0],12),'#9a5a2a',{gloss:.55}]];
  for (const y of [.40,.44]) list.push([new THREE.TorusGeometry(.037,.008,6,18).rotateX(Math.PI/2).translate(0,y,0),'#f0cb6b',{gloss:.7}]);
  const knot=new Clay('#e23d35',.025); knot.ball([0,.66,0],[.075,.06,.075]).ball([.0,.655,.055],[.05,.045,.04]).limb([.01,.65,.06],[.02,.45,.09],.035,.045,{c:'#e23d35'}).paint([.02,.49,.09],[.09,.025,.09],'#fff4e2',{soft:.2}).rough((x,y,z)=>.004*Math.sin(y*160)); list.push([knot.build({cell:.012,box:[-.12,.38,-.12,.12,.76,.16],shade:.5})]);
  return join(list);
}
// De losse slip van de das wappert; elke rij punten zwaait iets later dan de vorige.
function scarf() {
  const g=new THREE.PlaneGeometry(.62,.13,26,4).translate(.31,0,0), P=g.attributes.position, c=[], a=new THREE.Color();
  for (let i=0; i<P.count; i++) { const x=P.getX(i), k=Math.floor(x/.62*6.99); a.set(k%2?'#fff4e2':'#e23d35'); c.push(a.r,a.g,a.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g.toNonIndexed();
}
const tent=()=>{ const g=new THREE.CylinderGeometry(.0,.085,.075,6,1).toNonIndexed(); g.computeVertexNormals(); return join([[g,'#ff9a2e'],[new THREE.PlaneGeometry(.035,.045).rotateX(-.55).translate(0,-.012,.071),'#7a3410']]); };

let shapes;
export function mountain(root,kit) {
  shapes ??= { hill:build(),cane:cane(),scarf:scarf(),tent:tent() };
  const { group,mesh }=kit, top=cake(root,kit,{cream:'#f4fbff',sponge:'#4668ba',accent:'#ace1ff',front:true}), hill=group(root,0,DECK-.01,-.1);
  mesh(hill,shapes.hill,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}));
  const tip=rise(0,-.12), stick=group(hill,0,tip-.02,-.12), wave={value:0}, cloth=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.9}); mesh(stick,shapes.cane,matte()); stick.rotation.z=-.07; stick.rotation.y=-.35;
  cloth.onBeforeCompile=sh=>{ sh.uniforms.wave=wave; sh.vertexShader='uniform float wave;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat q=position.x; transformed.z+=.05*sin(q*11.-wave*3.2)*smoothstep(0.,.25,q); transformed.y+=-.12*q-.12*q*q+.02*sin(q*8.-wave*2.6)*q*2.;'); };
  mesh(stick,shapes.scarf,cloth,.05,.655,0);
  for (const [x,z,a] of [[.30,.80,.2],[.52,.70,.7]]) { const t=mesh(hill,shapes.tent,matte(),x,rise(x,z)+.03,z); t.rotation.y=a; }
  return {
    ...cakeFrame,halo:'#9ce3ff',
    set:top.set,
    update(t,dt) {
      top.update(t,dt); hill.rotation.y=-.1+Math.sin(t*.3)*.14; wave.value=t;
    },
  };
}
