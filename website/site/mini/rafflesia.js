/* De reuzenbloem van het oerwoud: vijf dikke rode lappen met bleke wratten, een rand met een gat en een bord vol stekels.
   De bloem is één breed (straal 1) en ligt op y = 0. Dicht is hij een ronde knop; de shader vouwt de lappen open. Ook de vliegen staan hier. */
import * as THREE from 'three';
import { join, noise, orb, wire } from '../clay.js';
import { slow } from '../slow.js';
import { V, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { tau } from './kit.js';
import { HEX, shadows } from './optics.js';

const mix=(a,b,k)=>a+(b-a)*k, col=c=>new THREE.Color(c), RED=col('#b8281a'), BRIGHT=col('#e2532c'), DEEP=col('#6e1420'), WART=col('#ffd9ae'), BACKSIDE=col('#8a2a2a');
// Hoe dicht een punt bij het midden van een wrat ligt: 1 = erop, 0 = ernaast.
function wart(x,y,s) { let best=0; const i=Math.floor(x), j=Math.floor(y); for (let a=-1; a<2; a++) for (let b=-1; b<2; b++) { const k=(i+a)*57.1+(j+b)*131.7+s, px=i+a+.15+.7*rnd(k), py=j+b+.15+.7*rnd(k+9.1), r=.20+.26*rnd(k+4.3), q=(1+.5*rnd(k+2))*(x-px), w=(y-py); best=Math.max(best,smooth(r,r*.55,Math.hypot(q,w))); } return best; }
const U=46, TOP=34, UNDER=9, HINGE=.36, half=u=>.485*Math.sqrt(Math.max(0,1-((u-.47)/.535)**2));
// De bovenkant van een lap: hoogte op u (lengte) en v (-1..1, breedte).
const rise=(u,f,s)=>{ const v=f*half(u)/.485; return .17+.085*Math.sin(Math.min(1,u*1.2)*Math.PI*.9)-.115*u*u+.085*v*v*(1-.5*u)-.045*v**4*u+.030*Math.sin(v*4.5+s*2+u*3)*u+.022*Math.sin(u*9+s)*Math.abs(v)*u; };
export const onPetal=(k,u,v)=>{ const a=k/5*tau, r=HINGE+.64*u, w=half(u)*v; return V(Math.sin(a)*r+Math.cos(a)*w,rise(u,v,k*1.7)+.035,Math.cos(a)*r-Math.sin(a)*w); };
export const flower=slow(function*() {
  const P=[], C=[], G=[], I=[], c=new THREE.Color(), ring=TOP+UNDER;
  for (let k=0; k<5; k++) { const a=k/5*tau, s=k*1.7, sn=Math.sin(a), cs=Math.cos(a), at=P.length/3, tip=1+.035*(rnd(k+3)-.5)*2; for (let i=0; i<=U; i++) { const u=1-(1-i/U)**1.5, w=half(u), r=HINGE+.64*u*tip, fat=.052*Math.sqrt(Math.max(.02,1-Math.max(0,(u-.72)/.285)**2)); for (let j=0; j<ring; j++) { const top=j<TOP, v=top?-1+2*j/(TOP-1):1-2*(j-TOP+1)/(UNDER+1), e=Math.sqrt(Math.max(0,1-v*v)), spot=top?Math.max(wart(u*5.4+k*20,v*w*8.2,s),.8*wart(u*11+k*31,v*w*17,s+7)*smooth(.45,.62,noise(u*7+k*4,v*w*9,6)))*smooth(1,.9,Math.abs(v))*smooth(.0,.06,u)*smooth(.995,.95,u):0, lift=top?fat*e**.6+.024*spot+.012*(noise(u*14+k*9,v*7,2)-.5):-fat*e**.6, x=w*v, y=rise(u,v,s)+lift;
      // De lappen liggen dakpansgewijs over elkaar.
      P.push(sn*r+cs*x,y+.030*v*smooth(.9,.1,u),cs*r-sn*x); if (top) { c.copy(DEEP).lerp(RED,smooth(0,.28,u)).lerp(BRIGHT,.75*smooth(.35,1,Math.max(u,Math.abs(v)*.9))).lerp(WART,.93*spot); c.multiplyScalar(.82+.36*noise(u*6+k*5,v*3,4)); } else c.copy(BACKSIDE).multiplyScalar(.8+.5*noise(u*8,v*5+k*3,1)); C.push(c.r,c.g,c.b); G.push(.55-.30*spot); } }
    for (let i=0; i<U; i++) for (let j=0; j<ring; j++) { const q=at+i*ring+j, n=at+i*ring+(j+1)%ring; I.push(q,q+ring,n,n,q+ring,n+ring); } yield; }
  // De kom met de rand.
  const L=[[.20,-.02],[.38,.02],[.455,.12],[.462,.22],[.440,.300],[.395,.345],[.330,.362],[.275,.350],[.243,.322],[.240,.296],[.275,.262],[.345,.200],[.370,.120],[.320,.055],[.18,.040],[.0,.040]], curve=new THREE.CatmullRomCurve3(L.map(([x,y])=>V(x,y,0)),false,'centripetal'), M=46, N=84, at=P.length/3; for (let i=0; i<=M; i++) { const p=curve.getPoint(i/M), inside=i/M>.60, rim=smooth(.24,.38,i/M)*smooth(.64,.52,i/M); for (let j=0; j<N; j++) { const a=j/N*tau, s=inside?wart(j/N*22,i*.5,70)*.9:wart(j/N*15,i/M*11,40), r=p.x*(1+.018*Math.sin(a*5+1)+.012*noise(Math.sin(a)*4,Math.cos(a)*4,i*.1)), b=(inside?.006:.014)*s; P.push(Math.sin(a)*(r+b*.5),p.y+b,Math.cos(a)*(r+b*.5)); c.copy(inside?DEEP:RED).lerp(BRIGHT,rim*.85).lerp(WART,s*(inside?.75:.9)); if (inside) c.multiplyScalar(.75); C.push(c.r,c.g,c.b); G.push(.6); } } for (let i=0; i<M; i++) for (let j=0; j<N; j++) { const q=at+i*N+j, n=at+i*N+(j+1)%N; I.push(q,n,q+N,n,n+N,q+N); } yield;
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(G,1)); g.setIndex(I); g.computeVertexNormals(); return g; });
export const spikes=slow(function*() { const l=[[orb(0,.15,0,.205,.050,.205,undefined,28),'#c2461f',{ gloss:.5 }],[orb(0,.06,0,.12,.12,.12,undefined,16),'#7a1c1c']]; for (let i=0; i<46; i++) { const a=i*2.39996, r=.183*Math.sqrt((i+.4)/46), h=.075+.02*rnd(i), g=new THREE.ConeGeometry(.0115,h,7).translate(0,h/2,0).rotateX(r*1.6).rotateY(a).translate(Math.sin(a)*r,.185-.35*r*r,Math.cos(a)*r); l.push([g,i%3?'#f0a455':'#ffc77a',{ gloss:.4 }]); } return join(l); });
/* Openvouwen: alles voorbij het scharnier draait om de rand, verder naar buiten steeds meer. */
export const FOLD=`uniform float uOpen; void fold(inout vec3 p,inout vec3 n){ float r=length(p.xz), d=r-.36; if (d<=0.||uOpen>.999) return; vec2 o=p.xz/r; float shut=1.-uOpen, A=shut*(1.05+3.3*d), B=shut*(1.05+1.9*d), h=p.y-.20; vec2 e=vec2(cos(B),sin(B)), q=vec2(d*e.x-h*sin(A),d*e.y+h*cos(A)); float R=max(.01,.36+.10*shut*sin(min(1.,d*2.)*3.)+q.x); p=vec3(o.x*R,.20+q.y,o.y*R); float nr=dot(n.xz,o); vec2 side=n.xz-o*nr; n=normalize(vec3(o*(nr*cos(A)-n.y*sin(A))+side,nr*sin(A)+n.y*cos(A))).xyz; }\n`;
export const unfold=(s,u)=>{ s.uniforms.uOpen=u.uOpen; s.vertexShader=FOLD+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n{ vec3 p=position; fold(p,objectNormal); }').replace('#include <begin_vertex>','#include <begin_vertex>\n{ vec3 n=vec3(0.,1.,0.); fold(transformed,n); }'); };
export function shade(u) { const m=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking }); m.onBeforeCompile=s=>{ s.uniforms.uOpen=u.uOpen; s.vertexShader=FOLD+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{ vec3 n=vec3(0.,1.,0.); fold(transformed,n); }'); }; return m; }

/* ---------- vliegen ---------- : één lang, kop naar +z, poten op y = 0 */
export const fly=slow(function*() {
  const l=[[orb(0,.36,-.26,.235,.215,.34,[.12,0,0],18),'#1d9c84',{ gloss:.9 }],[orb(0,.42,.12,.215,.205,.235,undefined,16),'#2a6fa0',{ gloss:.85 }],[orb(0,.40,.42,.185,.170,.150,undefined,16),'#2b3550',{ gloss:.5 }],[orb(0,.27,.52,.055,.075,.055,undefined,9),'#d8a05c']];
  for (let i=0; i<3; i++) l.push([wire(Array.from({ length:13 },(_,j)=>{ const a=j/12*Math.PI, z=-.20-.13*i, r=.222*Math.sqrt(Math.max(0,1-((z+.26)/.34)**2)); return [Math.cos(a)*r*1.03,.36+Math.sin(a)*r*.96,z]; }),.013,4,16),'#0f4f55']);
  for (const s of [-1,1]) { l.push([orb(s*.125,.47,.47,.125,.140,.110,[0,s*.5,0],18),'#c22a2e',{ gloss:1 }],[orb(s*.135-.03,.525,.565,.030,.030,.018,undefined,8),[4,4,4]],[orb(s*.15+.02,.43,.575,.012,.012,.010,undefined,6),[2,2,2]],[wire([[s*.035,.50,.55],[s*.06,.57,.62],[s*.10,.60,.66]],.010,4,6),'#1b2136']); for (let i=0; i<3; i++) { const z=.24-.17*i, f=.34-.34*i; l.push([wire([[s*.13,.30,z],[s*.34,.44,z+f*.5],[s*.42,.20,z+f*.9],[s*.50,.0,z+f*1.15]],.019,5,12),'#1b2136']); } }
  return join(l); });
export const midge=slow(function*() { return join([[orb(0,.36,-.16,.22,.21,.42,undefined,7),'#1f7f88'],[orb(0,.42,.36,.20,.17,.16,undefined,6),'#b3282c']]); });
export const wings=slow(function*() { const P=[], S=[], I=[]; for (const s of [-1,1]) { const at=P.length/3; P.push(s*.08,.56,.14); S.push(0); for (let i=0; i<=12; i++) { const a=i/12*tau, x=.40+.36*Math.cos(a), y=.145*Math.sin(a)*(1+.3*Math.cos(a)); P.push(s*(.08+x*.80-y*.45),.57,.14-x*.62-y*.9); S.push(s*x); } for (let i=1; i<=12; i++) I.push(at,at+i,at+i+1); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('wiek',new THREE.Float32BufferAttribute(S,1)); g.setIndex(I); g.computeVertexNormals(); return g; });
