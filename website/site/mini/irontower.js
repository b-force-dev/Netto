/* De Eiffeltoren op ware grootte in meters: vier poten van vakwerk, bogen, drie verdiepingen en een spits. Voet op y=0, top op y=330.
   Alles staat in één geometrie van dunne staven, met een eigen schemerlicht. */
import * as THREE from 'three';

const table=list=>x=>{ let i=1; while (i<list.length-1&&list[i][0]<x) i++; const [a,p]=list[i-1], [b,q]=list[i]; return p+(q-p)*(x-a)/(b-a); };
const OUT=table([[0,62],[10,56.4],[20,51.2],[40,42.6],[57,36.2],[80,28.7],[100,23.6],[115,20.6],[150,14.2],[190,9.8],[230,7],[276,4.9]]), LEG=table([[0,25],[57,17.4],[115,11.4],[150,10],[190,9.8]]);

export function tower() {
  const P=[], N=[], I=[], a=new THREE.Vector3(), b=new THREE.Vector3(), d=new THREE.Vector3(), u=new THREE.Vector3(), v=new THREE.Vector3(), n=new THREE.Vector3();
  const quad=(p,q,r,s,m)=>{ const k=P.length/3; for (const e of [p,q,r,s]) { P.push(e.x,e.y,e.z); N.push(m.x,m.y,m.z); } I.push(k,k+1,k+2,k,k+2,k+3); };
  // Een staaf van a naar b, vierkant en open aan de uiteinden.
  const rod=(p,q,w)=>{ a.set(...p); b.set(...q); d.copy(b).sub(a).normalize(); u.set(0,1,0); if (Math.abs(d.y)>.9) u.set(1,0,0); v.crossVectors(d,u).normalize(); u.crossVectors(v,d); const c=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([s,t])=>new THREE.Vector3().addScaledVector(u,s*w/2).addScaledVector(v,t*w/2)); for (let i=0; i<4; i++) { const e=c[i], f=c[(i+1)%4]; n.copy(e).add(f).normalize(); quad(a.clone().add(e),b.clone().add(e),b.clone().add(f),a.clone().add(f),n); } };
  const box=(x,y,z,w,h,l,top=1)=>{ const c=(i,j,k)=>new THREE.Vector3(x+i*w/2*(j>0?top:1),y+j*h/2,z+k*l/2*(j>0?top:1)); quad(c(-1,-1,1),c(1,-1,1),c(1,1,1),c(-1,1,1),n.set(0,0,1)); quad(c(1,-1,-1),c(-1,-1,-1),c(-1,1,-1),c(1,1,-1),n.set(0,0,-1)); quad(c(1,-1,1),c(1,-1,-1),c(1,1,-1),c(1,1,1),n.set(1,0,0)); quad(c(-1,-1,-1),c(-1,-1,1),c(-1,1,1),c(-1,1,-1),n.set(-1,0,0)); quad(c(-1,1,1),c(1,1,1),c(1,1,-1),c(-1,1,-1),n.set(0,1,0)); quad(c(-1,-1,-1),c(1,-1,-1),c(1,-1,1),c(-1,-1,1),n.set(0,-1,0)); };
  const mid=(p,q)=>p.map((e,i)=>(e+q[i])/2);
  // Eén vak van het vakwerk: twee kruisen in elkaar.
  const panel=(p,q,r,s,w,fine)=>{ rod(p,r,w); rod(q,s,w); rod(s,r,w*.9); if (fine) { const e=mid(p,q), f=mid(q,r), g=mid(r,s), h=mid(s,p); rod(e,f,w*.55); rod(f,g,w*.55); rod(g,h,w*.55); rod(h,e,w*.55); } };
  const low=[5,13,21.5,30,38.5,47.5,57,66,75.5,85,95,105,115,124,133,142,152,163,176,190], high=[190,196,202,208,214.5,221,228,235,242,249,256,263,269.5,276];
  for (const sx of [-1,1]) for (const sz of [-1,1]) {
    const at=h=>{ const o=OUT(h), i=Math.max(.05,o-LEG(h)); return [[o,h,o],[i,h,o],[i,h,i],[o,h,i]].map(([x,y,z])=>[x*sx,y,z*sz]); };
    for (let k=0; k<low.length-1; k++) { const A=at(low[k]), B=at(low[k+1]), w=low[k]<57?1.25:low[k]<115?1.0:.8; for (let j=0; j<4; j++) { const m=(j+1)%4; rod(A[j],B[j],w*1.35); panel(A[j],A[m],B[m],B[j],w*.62,low[k]<150); } }
    // Voet van steen.
    box(sx*49.5,2.5,sz*49.5,29,5,29,.93); box(sx*49.5,-6,sz*49.5,29,12,29);
  }
  for (let k=0; k<high.length-1; k++) { const f=h=>{ const o=OUT(h); return [[o,h,o],[-o,h,o],[-o,h,-o],[o,h,-o]]; }, A=f(high[k]), B=f(high[k+1]); for (let j=0; j<4; j++) { rod(A[j],B[j],1.05); const m=(j+1)%4; panel(A[j],A[m],B[m],B[j],.5,true); } }
  // Bogen tussen de poten.
  for (let s=0; s<4; s++) { const c=Math.cos(s*Math.PI/2), q=Math.sin(s*Math.PI/2), put=(x,y)=>{ const z=OUT(Math.max(0,y))-1.2; return [x*c+z*q,y,-x*q+z*c]; }, arc=(t,r)=>put(Math.cos(t)*(37.5+r),11+Math.sin(t)*(38.5+r)), M=20; for (let i=0; i<M; i++) { const t=i/M*Math.PI, e=(i+1)/M*Math.PI; rod(arc(t,0),arc(e,0),1.1); rod(arc(t,4),arc(e,4),.9); rod(arc(t,0),arc(e,4),.5); rod(arc(e,0),arc(t,4),.5); }
    for (let i=-6; i<=6; i++) if (Math.abs(i)>1) { const x=i*5.6, t=Math.acos(Math.max(-1,Math.min(1,x/41.5))); rod(put(x,11+Math.sin(t)*42.5),put(x,54),.5); } }
  // Verdiepingen: een rand met een omloop en leuning.
  const deck=(y,o,w,h)=>{ for (const s of [-1,1]) { box(0,y,s*(o-w/2),o*2,h,w); box(s*(o-w/2),y,0,w,h,o*2-w*2); for (const [a1,b1] of [[[-o,y+h/2+1.6,s*o],[o,y+h/2+1.6,s*o]],[[s*o,y+h/2+1.6,-o],[s*o,y+h/2+1.6,o]]]) rod(a1,b1,.45); } const m=Math.round(o/2.2); for (let i=0; i<=m; i++) { const x=-o+2*o*i/m; for (const s of [-1,1]) { rod([x,y-h/2-2.4,s*(o-1.6)],[x,y+h/2+1.6,s*o],.4); rod([s*(o-1.6),y-h/2-2.4,x],[s*o,y+h/2+1.6,x],.4); } } };
  deck(58,38.4,11,3.6); deck(116,22.6,7.5,3.2); box(0,63.5,-25,34,7,9); box(0,63.5,25,34,7,9); box(-25,63.5,0,9,7,34); box(25,63.5,0,9,7,34); box(0,121,0,22,6,22,.95);
  deck(196,10.4,2,1.4); box(0,278,0,17,4.4,17); box(0,283,0,13,6,13,.92); box(0,288.4,0,14,1.2,14); box(0,292.5,0,8.4,7.5,8.4,.62); box(0,299,0,4.6,6,4.6,.5); rod([0,301,0],[0,318,0],1.7); rod([0,317,0],[0,330,0],.8); for (const y of [304,309,314]) box(0,y,0,3.6,.9,3.6);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setIndex(I); return g;
}
