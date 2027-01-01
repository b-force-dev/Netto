/* De gebreide voetbalsjaal van de keeper: één streep per seconde wachten. Hij hangt van de naalden, landt op het gras en loopt in
   steeds bredere banen het veld op. Ook zijn bolletjes wol, de naalden en de achterpoten die over de bal hangen. */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { slow } from '../slow.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';

export const STRIPE=.25, WIDE=.40, RED='#c9202b', CREAM='#fbf1dc';
const CUTS=3, LIFT=.115, PITCH=.47;

/* De weg van de sjaal in kleine stapjes: plek, richting en zijkant. Langs de grond telt een lijst van [lengte, draaiing]. */
export const track=slow(function*() {
  const from=V(0,0,0), step=STRIPE/CUTS, drop=1.15, bend=.20, P=[], far=14.6, H=Math.PI/2; let s=0, x=0, z=0, a=0;
  const plan=[[.22,0],[.30*H,1/.30]]; let side=1, deep=.22+.30, k=0, half=.62; plan.push([half-.30,0]);
  while (deep<far) { const r=PITCH/2, next=Math.min(8.75,.80+.43*(k+1)); plan.push([Math.PI*r,-side/r],[half+next,0]); half=next; side=-side; deep+=PITCH; k++; }
  for (; s<drop; s+=step) P.push([0,-s,0, 0,-1,0, 1,0]);
  for (let q=s-drop; q<bend*H; q+=step) { const c=q/bend; P.push([0,-drop-Math.sin(c)*bend,bend*(1-Math.cos(c)), 0,-Math.cos(c),Math.sin(c), 1,0]); s+=step; } z=bend;
  const y=-drop-bend; let i=0, left=plan[0][0]; while (i<plan.length) { let go=step; while (i<plan.length&&go>0) { const d=Math.min(go,left,.03), c=plan[i][1]; a+=c*d/2; x+=Math.sin(a)*d; z+=Math.cos(a)*d; a+=c*d/2; go-=d; left-=d; if (left<1e-6) { i++; left=plan[i]?.[0]; } } const w=Math.min(1,(z-.2)*1.5); P.push([x+.03*Math.sin(z*5)*w,y+.022*w*Math.sin(s*2.1)*Math.sin(s*.63+1),z+.045*w*Math.sin(x*1.9+z*3), Math.sin(a),0,Math.cos(a), Math.cos(a),-Math.sin(a)]); s+=step; if (P.length%900===0) yield; }
  // Hoe breed en hoe ver hij tot en met elk stapje reikt.
  let wide=0, deepest=0; const reach=P.map(p=>{ wide=Math.max(wide,Math.abs(p[0])); deepest=Math.max(deepest,p[2]); return [wide,deepest]; }); return { P,reach,from,most:Math.floor((P.length-1)/CUTS) };
});
const ribbon=slow(function*() {
  const { P }=track(), ACROSS=[[-1,-.030],[-.93,.016],[0,.030],[.93,.016],[1,-.030]], pos=[], nor=[], yarn=[], idx=[], t=V(), e=V(), up=V();
  for (let i=0; i<P.length; i++) { const p=P[i]; t.set(p[3],p[4],p[5]); e.set(p[6],0,p[7]); up.crossVectors(t,e).normalize(); ACROSS.forEach(([u,h],j)=>{ pos.push(p[0]+e.x*u*WIDE/2+up.x*h,p[1]+up.y*h,p[2]+e.z*u*WIDE/2+up.z*h); const k=[-.8,-.25,0,.25,.8][j]; nor.push(up.x+e.x*k,up.y,up.z+e.z*k); yarn.push(u*WIDE/2,i*STRIPE/CUTS); if (i&&j) { const o=i*5+j; idx.push(o-6,o-1,o-5,o-5,o-1,o); } }); if (i%700===699) yield; }
  const g=new THREE.BufferGeometry(); for (const [n,l,q] of [['position',pos,3],['normal',nor,3],['yarn',yarn,2]]) g.setAttribute(n,new THREE.Float32BufferAttribute(l,q)); g.setIndex(idx); return g;
});
const legs=slow(function*() { // in de maat van de wasbeer: dijen naar voren, voeten met donkere zolen naast de sjaal
  const both=true, b=new Clay('#7d7876',.14); b.ball([.50,-1.38,.25],[.52,.44,.62],{ both }).limb([.55,-1.38,.5],[.98,-1.36,1.18],.38,.30,{ both }).limb([.98,-1.36,1.18],[1.04,-1.86,1.42],.27,.19,{ both,k:.10 }).ball([1.08,-1.98,1.66],[.20,.15,.36],{ both,k:.08,c:'#3d393d',edge:.12,rot:[-.35,.15,0] });
  for (let i=0; i<4; i++) b.ball([.95+i*.09,-1.90-.02*Math.abs(i-1.5),1.97],[.052,.055,.11],{ both,k:.03,c:'#3d393d' }); b.rough((x,y,z)=>(noise(x*7,y*7,z*7)-.5)*.06); return yield* b.sculpt({ cell:.085,box:[-1.6,-2.3,-.5,1.6,-.8,2.2],shade:.6 });
});
const wool=slow(function*() { // een kluwen: bol met draden er kriskras omheen
  const L=[[orb(0,0,0,.93,.93,.93,undefined,12),'#b9b9b9']]; for (let i=0; i<17; i++) { const r=.72+.26*rnd(i*3+1), h=Math.sqrt(Math.max(0,.985-r*r))*(i%2?1:-1); L.push([new THREE.TorusGeometry(r,.072,3,18).translate(0,0,h).rotateX(rnd(i*5)*tau).rotateY(Math.floor(i/5)*1.3+.3*rnd(i*7)),i%3?'#ffffff':'#e6e6e6']); } return join(L);
});
const needle=slow(function*() { return join([[new THREE.CylinderGeometry(.042,.042,2.15,10),'#e8b64a',{ gloss:.5 }],[new THREE.ConeGeometry(.042,.2,10).translate(0,1.17,0),'#e8b64a',{ gloss:.5 }],[orb(0,-1.1,0,.11,.09,.11,undefined,12),'#2f8f86',{ gloss:.5 }]]); });
const fringe=slow(function*() { const L=[]; for (let i=0; i<9; i++) { const x=(i/8-.5)*WIDE*.9, b=.03*(rnd(i*3)-.5); L.push([wire([[x,0,-.02],[x+b*.4,.008,.07],[x+b,-.012,.17+.03*rnd(i)]],.013,5,5),i%2?RED:CREAM]); } return join(L); });
export const SCARF_PARTS=[track,ribbon,legs,wool,needle,fringe];

/* De sjaal zelf; kop = plek van de naalden. show(strepen) mag ook een half getal zijn, dan groeit hij net aan. */
export function scarf(root,kit,top) {
  const { mesh,group }=kit, { P,most,reach }=track(), all=group(root,top.x,top.y,top.z), long={ value:0 }, m=new THREE.MeshStandardMaterial({ roughness:.95,side:2 }), c=s=>{ const q=new THREE.Color(s); return `vec3(${q.r.toFixed(4)},${q.g.toFixed(4)},${q.b.toFixed(4)})`; };
  m.onBeforeCompile=s=>{ s.uniforms.uLong=long; s.vertexShader='attribute vec2 yarn; varying vec2 vYarn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvYarn=yarn;');
    s.fragmentShader='varying vec2 vYarn; uniform float uLong;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float back=uLong-vYarn.y; if (back<0.) discard; float band=back/${STRIPE.toFixed(3)}+.0002; vec3 dye=mod(floor(band),2.)<.5?${c(RED)}:${c(CREAM)};
      vec2 k=vec2(vYarn.x/.0364,vYarn.y/.0313); float near=clamp(1.5-length(fwidth(k))*1.6,0.,1.), side=abs(fract(k.x)-.5)*2., row=abs(fract(k.y+side*.8)-.5)*2.; float knit=.62+.55*smoothstep(1.,.35,row)*smoothstep(1.02,.72,side)*smoothstep(.0,.16,side); diffuseColor.rgb=dye*mix(.92,knit*1.02,near);`); };
  m.customProgramCacheKey=()=>'sjaal'; const body=mesh(all,ribbon(),m); body.castShadow=body.receiveShadow=true; body.frustumCulled=false; const end=mesh(all,fringe(),matte({ roughness:.95 })); end.castShadow=true;
  const X=V(), Y=V(), Z=V(), M=new THREE.Matrix4();
  return { most,at:n=>{ const i=Math.min(P.length-1,Math.round(n*CUTS)); return [reach[i][0]+WIDE/2,top.z+reach[i][1]+WIDE/2]; },show(n) {
    n=Math.min(n,most); all.visible=n>.02; if (!all.visible) return; long.value=n*STRIPE; const f=Math.min(P.length-1.001,n*CUTS), i=Math.floor(f), k=f-i, p=P[i], q=P[i+1]; body.geometry.setDrawRange(0,Math.min(P.length-1,Math.ceil(f))*24); body.castShadow=n<260;
    Z.set(p[3],p[4],p[5]); X.set(p[6],0,p[7]); Y.crossVectors(Z,X).normalize(); M.makeBasis(X,Y,Z); end.quaternion.setFromRotationMatrix(M); end.position.set(p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,p[2]+(q[2]-p[2])*k);
  } };
}
export { legs, needle, wool };
export const HANG=1.15+.20+LIFT; // zo hoog boven het gras hangt de bovenkant
