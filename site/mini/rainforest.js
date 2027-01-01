// Planten uit het oerwoud, elk 1 hoog en met kleur per punt: een palm, een plant met grote bladeren en een pluk groen.
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { noise } from '../clay.js';
import { tau } from './kit.js';

const sheet=()=>{ const P=[], C=[], I=[]; return { P,C,I,at:(p,c)=>{ P.push(...p); C.push(...c); return P.length/3-1; },done(up=.0) { const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(I); g.computeVertexNormals(); if (up) { const N=g.attributes.normal; for (let i=0; i<N.count; i++) { const x=N.getX(i), y=Math.abs(N.getY(i))+up, z=N.getZ(i), l=Math.hypot(x,y,z); N.setXYZ(i,x/l,y/l,z/l); } } return g; } }; };
// Gebogen bladeren met een nerf; spikes: een veer van losse blaadjes, zoals bij een palm.
function leaf(s,a,{ from,long,lift,drop,wide,dark,light,parts=6 }) {
  const cx=Math.cos(a), sx=Math.sin(a); let was=null; for (let i=0; i<=parts; i++) { const k=i/parts, r=long*(k-.12*k*k), y=from+lift*Math.sin(k*1.9)-drop*k*k, w=wide*Math.sin(Math.PI*Math.min(1,.06+k*.94))**.8, c=dark.map((v,j)=>v+(light[j]-v)*(.25+.75*k)), q=[s.at([sx*r-cx*w,y+.16*w,cx*r+sx*w],c),s.at([sx*r,y-.10*w,cx*r],c.map(v=>v*.72)),s.at([sx*r+cx*w,y+.16*w,cx*r-sx*w],c)]; if (was) for (const j of [0,1]) s.I.push(was[j],was[j+1],q[j],was[j+1],q[j+1],q[j]); was=q; }
}
export function broad() { const s=sheet(); for (let i=0; i<11; i++) { const k=i/11; leaf(s,i*2.4,{ from:.02,long:.62+.25*rnd(i),lift:.62+.34*(1-k)*rnd(i+4)+.15,drop:.42+.30*k,wide:.13+.05*rnd(i+9),dark:[.045,.105,.022],light:[.16,.30,.055] }); } return s.done(.35); }
export function palm() {
  const s=sheet(), top=[.10,.80,.02], N=7; for (let j=0; j<=9; j++) { const k=j/9, r=.021*(1.25-.45*k)+(k<.08?.012:0), c=j%2?[.25,.19,.13]:[.17,.125,.085]; for (let i=0; i<=N; i++) { const a=i/N*tau; s.at([top[0]*k*k+Math.sin(a)*r,top[1]*k,top[2]*k*k+Math.cos(a)*r],c); if (j&&i) { const b=s.P.length/3-1; s.I.push(b-N-2,b-1,b-N-1,b-1,b,b-N-1); } } }
  for (let i=0; i<15; i++) { const a=i*2.4, up=.24-.36*(i/15), L=.34+.05*rnd(i), cx=Math.cos(a), sx=Math.sin(a), M=11; const spine=k=>[top[0]+sx*L*k,top[1]+up*k*1.1-.30*k*k,top[2]+cx*L*k]; for (let m=1; m<=M; m++) for (const d of [-1,1]) { const k=m/M, p=spine(k-.055), q=spine(k+.03), w=.115*Math.sin(Math.PI*(.16+.80*k))**.7, v=spine(k+.10), y=.6+.5*k, c=[.085*y,.17*y,.035*y], e=[.19*y,.27*y,.07*y]; const n=s.at(p,c); s.at(q,c); s.at([v[0]+d*cx*w,v[1]-.045-.05*k,v[2]-d*sx*w],e); d>0?s.I.push(n,n+2,n+1):s.I.push(n,n+1,n+2); } }
  return s.done(.25);
}
export function clump() { const g=new THREE.IcosahedronGeometry(.5,1), P=g.attributes.position, c=new Float32Array(P.count*3); for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), k=.78+.5*noise(x*5+4,y*5,z*5), l=.55+.5*noise(x*9,y*9+3,z*9); P.setXYZ(i,x*k,y*k,z*k); c.set([.085*l,.165*l,.038*l],i*3); } g.setAttribute('color',new THREE.BufferAttribute(c,3)); return g; }
