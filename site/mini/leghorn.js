/* Een witte leghorn op haar nest, met losse veren: elk veertje is een gebogen blaadje met baarden en een schacht, en ligt met de groeirichting mee op de huid. Voorkant naar +z. */
import * as THREE from 'three';
import { Clay } from '../clay.js';
import { V, rnd } from '../worlds.js';
import { henHead, plume } from './hen.js';
import { smooth } from './diorama.js';
import { SOFT } from './openair.js';
import { tau } from './kit.js';

export const NECK=V(0,.91,.37);
/* Drie soorten naast elkaar op één blad: dekveer, smalle halsveer en lange pen. De voet ligt onderaan. */
const KINDS=3;
function sheet() {
  const w=160, H=320, c=document.createElement('canvas'); c.width=w*KINDS; c.height=H; const x=c.getContext('2d'); x.lineCap='round';
  for (let k=0; k<KINDS; k++) { const X=w*(k+.5), wide=t=>k===0?.47*Math.sin(Math.PI*Math.min(1,.16+t*.72))**.75*(t>.86?Math.sqrt(Math.max(0,1-((t-.86)/.14)**2)):1):k===1?.30*Math.sin(Math.PI*Math.min(1,.18+t*.55))**.7*Math.min(1,(1-t)*2.6)**.8:.36*Math.min(1,.45+t*2.2)*(t>.84?Math.sqrt(Math.max(0,1-((t-.84)/.16)**2)):1);
    for (let i=0; i<900; i++) { const t=Math.min(.985,i/900+.0), s=i%2?1:-1, r=wide(Math.min(1,t+.10))*w*(.93+.09*rnd(i*3+k)), y=H-6-t*(H-14), lift=(k===1?34:24)*(.8+.3*rnd(i+4)), q=t<.22?.80+.12*rnd(i):.93+.07*rnd(i*7), fluff=t<.24; x.strokeStyle=`rgba(${[255,251,243].map(v=>Math.round(v*q))},${fluff?.55:1})`; x.lineWidth=fluff?1.1:1.9; x.beginPath(); x.moveTo(X,y); x.quadraticCurveTo(X+s*r*.55,y-lift*.35+(fluff?14*(rnd(i+9)-.5):0),X+s*r,Math.max(3,y-lift)); x.stroke(); }
    // Fijne groeven tussen de baarden en een lichte schacht.
    for (let i=0; i<70; i++) { const t=.16+.80*i/70, s=i%2?1:-1, r=wide(Math.min(1,t+.1))*w*.9, y=H-6-t*(H-14); x.strokeStyle='rgba(150,138,124,.26)'; x.lineWidth=1; x.beginPath(); x.moveTo(X,y); x.quadraticCurveTo(X+s*r*.55,y-9,X+s*r,Math.max(3,y-24)); x.stroke(); }
    x.strokeStyle='rgba(226,208,176,1)'; x.lineWidth=k===2?3.4:2.2; x.beginPath(); x.moveTo(X,H-3); x.lineTo(X,H*.10); x.stroke(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t;
}
function blade(k,rows,dome,bend) { // voet in de oorsprong, punt op z = -1, breedte 1, bolle kant omhoog
  const g=new THREE.PlaneGeometry(1,1,2,rows), P=g.attributes.position, U=g.attributes.uv; for (let i=0; i<P.count; i++) { const u=P.getX(i)*2, s=P.getY(i)+.5; P.setXYZ(i,u*.5,dome*(1-u*u)*Math.sin(Math.PI*Math.min(1,.25+s*.6))-bend*s*s,-s); U.setXY(i,(k+.5+u*.47)/KINDS,s*.98+.01); }
  g.computeVertexNormals(); const N=g.attributes.normal; if (N.getY(4)<0) { for (let i=0; i<N.count; i++) N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i)); const q=g.index.array; for (let i=0; i<q.length; i+=3) [q[i],q[i+1]]=[q[i+1],q[i]]; }
  const col=[]; for (let i=0; i<P.count; i++) { const s=-P.getZ(i), l=.42+.58*smooth(.0,.62,s); col.push(l,l*(.97+.03*s),l*(.93+.07*s)); } g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); return g;
}
// Zoek de huid vanaf een punt buiten het lijf, recht naar binnen.
function skinAt(clay,mid,dir,far) {
  const p=mid.clone().addScaledVector(dir,far); for (let i=0, gone=0; i<40&&gone<far; i++) { const r=clay.distance(p.x,p.y,p.z); if (r<.002) break; p.addScaledVector(dir,-r*.9); gone+=r*.9; }
  const e=.03, f=(x,y,z)=>clay.distance(p.x+x,p.y+y,p.z+z); return [p,V(f(e,0,0)-f(-e,0,0),f(0,e,0)-f(0,-e,0),f(0,0,e)-f(0,0,-e)).normalize()];
}
export function* leghorn() {
  const c=new Clay('#efe6d6',.12); c.ball([0,.5,-.06],[.385,.37,.54]).ball([0,.50,.27],[.31,.33,.28]).ball([0,.66,-.44],[.21,.20,.26],{ rot:[.5,0,0] }).limb([0,.6,.27],[0,NECK.y-.04,NECK.z],.23,.130,{ k:.14 }).ball([0,.20,-.02],[.47,.24,.56],{ k:.16 }).ball([.21,.3,.22],[.2,.22,.24],{ both:true }).ball([.335,.47,-.07],[.105,.215,.40],{ both:true,k:.05,rot:[.12,0,0] });
  const body=yield* c.sculpt({ cell:.055,box:[-.62,-.08,-.86,.62,1.22,.72],shade:.55,floor:-.05 });
  const X=V(), Y=V(), Z=V(), M=new THREE.Matrix4(), sets=[[],[],[]], add=(k,p,n,flow,wide,long,lift,i)=>{ Y.copy(n).normalize(); Z.copy(flow).addScaledVector(Y,-flow.dot(Y)).normalize().addScaledVector(Y,lift).normalize().negate(); X.crossVectors(Y,Z).normalize(); Y.crossVectors(Z,X); M.makeBasis(X,Y,Z).scale(V(wide,wide,long)).setPosition(p); sets[k].push([M.clone(),.90+.10*rnd(i*13+k)]); };
  // Van achter naar voren langs de rug en de flanken; naar de borst toe wijzen de veren steeds meer omlaag.
  let q=0; for (let r=0; r<23; r++) { const z=-.66+r*.050, n=z>.2?26:32; for (let i=0; i<n; i++) { const a=((i+(r%2)*.5)/n*2-1)*2.0+.03*(rnd(++q)-.5), dir=V(Math.sin(a),Math.cos(a),0), [p,out]=skinAt(c,V(0,.42,z),dir,.8); if (p.y>.76&&z>.16||p.y<.02) continue; const b=smooth(-.05,.42,p.z), s=.86+.24*rnd(q+4); add(0,p,out,V(p.x*.35*b,-.30-1.1*b,-1+.75*b),.150*s,.215*s,.045+.05*rnd(q+8),q); } if (r%4===3) yield; }
  for (let r=0; r<13; r++) for (let i=0; i<19; i++) { const a=((i+(r%2)*.5)/18-.5)*2.7+.03*(rnd(++q)-.5), y=.05+r*.052, [p,out]=skinAt(c,V(0,y,.18),V(Math.sin(a),0,Math.cos(a)),.8), s=.86+.24*rnd(q+4); add(0,p,out,V(Math.sin(a)*.3,-1,-.2),.128*s,.175*s,.05+.05*rnd(q+8),q); } yield;
  // Halskraag van smalle veren die over de schouders vallen.
  for (let r=0; r<16; r++) for (let i=0; i<25; i++) { const k=r/15, a=(i+(r%2)*.5)/25*tau+.05*(rnd(++q)-.5), [p,out]=skinAt(c,V(0,.60+k*(NECK.y-.60),.25+k*(NECK.z-.25)),V(Math.sin(a),0,Math.cos(a)),.6); add(1,p,out,V(Math.sin(a)*.45,-1,Math.cos(a)*.35-.22),.115,.30-.09*k+.03*rnd(q),.02+.05*rnd(q+8),q); } yield;
  // Donsig randje onderlangs, waar ze in het stro zit.
  for (let i=0; i<64; i++) { const a=i/64*tau, dir=V(Math.sin(a),0,Math.cos(a)), [p,out]=skinAt(c,V(0,.14,-.02),dir,.9); add(0,p,out,V(dir.x*.5,-1,dir.z*.5-.3),.17,.20,.12+.12*rnd(i),i); }
  for (const s of [-1,1]) {
    // Vleugel: slagpennen onderop, daaroverheen dekveren in verspringende rijen die de bolling van de vleugel volgen.
    const out=V(s,.10,.02).normalize(); for (let i=8; i>=0; i--) add(2,V(s*(.418-.004*i),.33+.034*i,-.20-.006*i),out,V(-s*.16,.16-.012*i,-1),.15,.52-.018*i,.01+.010*i,++q);
    for (let r=0; r<9; r++) { const z=-.30+r*.071, n=9-Math.abs(r-4)*.5|0, k=1-r/11; for (let i=0; i<n; i++) { const h=(i+(r%2)*.5)/n, y=.64-.36*h*(.72+.28*Math.sin(Math.PI*(r+1)/10))+.012*(rnd(++q)-.5), [p,o]=skinAt(c,V(0,y,z+.02*(rnd(q+3)-.5)),V(s,.12,0),.8), w=.105+.045*k; p.addScaledVector(o,.012); add(0,p,o,V(-s*.06,-.10-.10*h,-1),w*(.9+.2*rnd(q+5)),.15+.12*k+.02*rnd(q+6),.07+.05*rnd(q+8),q); } }
    // Staart: twee waaiers die als een dak tegen elkaar staan.
    for (let i=0; i<9; i++) { const a=1.28-i*.135; add(2,V(s*(.012+.016*i),.75-.020*i,-.46-.006*i),V(s,.24,.1),V(s*.038*i,Math.sin(a),-Math.cos(a)),.23,.82-.026*i,0,++q); } for (let i=0; i<9; i++) { const a=1.16-i*.155; add(0,V(s*(.055+.020*i),.75-.028*i,-.39),V(s,.42,.12),V(s*.06*i,Math.sin(a),-Math.cos(a)),.20,.44-.012*i,.03,++q); } }
  yield; const head=henHead('#f6eee0',plume(.062,.23,'#f8f1e4',{ point:.45 })); yield;
  return { body,head,sets,art:sheet(),blades:[blade(0,4,.10,.10),blade(1,4,.12,.10),blade(2,5,.07,.03)] };
}
// Hangt het lijf en alle veren in groep g. paint komt uit openair.js.
export function dress(g,hen,paint) {
  const skin=paint({ key:'huid',mirror:.05,options:{ roughness:.8,side:2 } }), body=new THREE.Mesh(hen.body,skin), head=new THREE.Mesh(hen.head,skin), neck=new THREE.Group(), c=new THREE.Color(), all=[body,head]; neck.position.copy(NECK); neck.add(head); g.add(body,neck);
  const quill=paint({ key:'veer',options:{ ...SOFT,map:hen.art,alphaTest:.42,side:2,roughness:.78 },glow:'diffuseColor.rgb*vec3(1.,.80,.56)*(.10+.30*pow(clamp(dot(normalize(vW-cameraPosition),SUN)*.5+.5,0.,1.),1.6))' });
  hen.sets.forEach((L,k)=>{ const m=new THREE.InstancedMesh(hen.blades[k],quill,L.length); L.forEach(([q,l],i)=>{ m.setMatrixAt(i,q); m.setColorAt(i,c.setRGB(l,l*.985,l*.955)); }); m.frustumCulled=false; g.add(m); all.push(m); });
  for (const m of all) m.castShadow=m.receiveShadow=true; return neck;
}
