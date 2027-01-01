/* Een kangoeroe met een jong in haar buidel, een gestreepte sjaal en een gouden beker. Meters, voeten op y = 0, neus naar +z, ongeveer 1,8 m hoog. */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { slow } from '../slow.js';
import { coat, pelt } from './fur.js';
import { tau } from './kit.js';
import { bake, shine } from '../craft.js';

const RED='#b9733f', DARK='#6b3d26', PALE='#f3dfc2', both=[-1,1];
const lock=(x,y,z)=>(noise(x*14,y*7,z*14)-.5)*.018+(noise(x*33,y*15,z*33)-.5)*.007;
const body=slow(function*() {
  const b=new Clay(RED,.09);
  b.ball([0,.55,-.07],[.235,.265,.235]).limb([0,.62,-.05],[0,1.04,.03],.215,.140).ball([0,1.01,.045],[.155,.160,.130]).limb([0,1.10,.05],[0,1.36,.095],.095,.070,{ k:.07 })
    .ball([.160,.47,.045],[.105,.235,.190],{ both:true,rot:[.50,0,-.08],k:.06 }).limb([.172,.335,.215],[.140,.130,-.090],.072,.044,{ both:true,k:.04 }).limb([.138,.075,-.125],[.120,.045,.285],.050,.038,{ both:true,k:.03,c:DARK,edge:.10 }).limb([.120,.045,.285],[.114,.032,.395],.036,.022,{ both:true,k:.02,c:DARK }).limb([.152,.045,.23],[.163,.030,.315],.020,.014,{ both:true,k:.02,c:DARK })
    .tube([[0,.46,-.24],[0,.27,-.48],[0,.150,-.74],[0,.175,-1.00],[0,.315,-1.19]],[.135,.100,.074,.055,.032],{ k:.07 })
    .ball([.135,1.095,.050],[.070,.075,.070],{ both:true,k:.05 })
    // Rechts houdt ze de beker hoog, links een gebalde vuist.
    .tube([[.150,1.095,.055],[.300,1.185,.115],[.335,1.440,.165]],[.052,.040,.031],{ k:.03 }).ball([.336,1.475,.172],[.038,.045,.040],{ k:.02,c:DARK,edge:.05 })
    .tube([[-.150,1.085,.060],[-.305,.985,.110],[-.270,1.165,.265]],[.052,.041,.031],{ k:.03 }).ball([-.262,1.205,.283],[.042,.044,.042],{ k:.02,c:DARK,edge:.05 })
    .paint([0,.80,.20],[.125,.36,.15],PALE,{ soft:.5,power:.95 }).paint([0,1.18,.14],[.075,.16,.10],PALE,{ soft:.5,power:.8 }).paint([0,.26,-1.15],[.10,.14,.16],DARK,{ soft:.7,power:.7 });
  for (const q of [-.016,.014]) b.limb([-.262+q,1.235,.322],[-.262+q,1.185,.328],.004,.004,{ cut:true,k:.008 });
  // Buidel: een diepe plooi met een zachte rand.
  b.ball([0,.655,.190],[.090,.060,.070],{ cut:true,k:.03 }).tube([[-.130,.665,.120],[-.075,.612,.185],[0,.595,.205],[.075,.612,.185],[.130,.665,.120]],[.018,.026,.029,.026,.018],{ k:.025,c:PALE });
  b.rough((x,y,z)=>y>.08?lock(x,y,z):0); return join([[yield* b.sculpt({ cell:.029,box:[-.42,-.02,-1.28,.44,1.56,.46],floor:0,shade:.7 })]]);
});
// Kop: nul op de nek, voor moeder en jong dezelfde.
const skull=slow(function*() {
  const h=new Clay(RED,.045); h.ball([0,.085,.020],[.084,.084,.104]).limb([0,.060,.075],[0,.010,.205],.066,.043,{ k:.05 }).ball([0,.000,.215],[.044,.036,.036],{ k:.03 }).ball([.045,.040,.075],[.040,.045,.060],{ both:true,k:.04 }).limb([0,-.030,.050],[0,-.018,.175],.038,.026,{ k:.03 }).limb([0,.04,-.02],[0,-.06,-.025],.068,.072,{ k:.05 }).ball([.064,.098,.085],[.026,.024,.030],{ both:true,cut:true,k:.018 });
  h.paint([0,-.030,.16],[.060,.030,.12],PALE,{ soft:.4 }).paint([.055,.022,.115],[.035,.018,.085],PALE,{ both:true,soft:.6,power:.8 }).paint([0,.050,.190],[.034,.030,.060],DARK,{ soft:.7,power:.55 }).paint([.066,.100,.088],[.040,.034,.040],PALE,{ both:true,soft:.5,power:.6 }); h.rough((x,y,z)=>lock(x,y+2,z)*.35);
  return join([[yield* h.sculpt({ cell:.0155,box:[-.125,-.135,-.105,.125,.185,.265],shade:.55 })]]);
});
function ear(k) { // lang blad met een holte
  const pos=[], col=[], idx=[], n=10, m=12, IN=new THREE.Color('#eab196'), OUT=new THREE.Color(RED), RIM=new THREE.Color(DARK), c=new THREE.Color(); for (let side=0; side<2; side++) { const base=pos.length/3; for (let j=0; j<=m; j++) { const v=j/m, w=.043*Math.sin(Math.PI*(.20+.80*v)**.9)**.75+.0012; for (let i=0; i<=n; i++) { const u=i/n*2-1, deep=.026*(1-v*.5)*(u*u-1); pos.push(u*w,v*.215,deep-side*.006+.018*v*v); if (side) c.copy(OUT); else c.copy(IN).lerp(PALEC,.55*Math.abs(u)**3).lerp(RIM,Math.max(0,v-.78)*2.2); col.push(c.r,c.g,c.b); if (i<n&&j<m) { const p=base+j*(n+1)+i, r=p+n+1; side?idx.push(p,r,p+1,p+1,r,r+1):idx.push(p,p+1,r,p+1,r+1,r); } } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g.rotateZ(-k*.34).rotateY(k*.30).translate(k*.050,.140,-.005);
}
const PALEC=new THREE.Color(PALE);
const face=slow(function*() {
  const L=both.map(k=>[ear(k),null]); L.push([orb(0,.030,.243,.030,.022,.020,[-.3,0,0],14),'#241511',{ gloss:.75 }],[wire([[0,.010,.250],[0,-.010,.246]],.0026,5,4),'#3a2018'],[wire([[-.046,-.008,.200],[-.026,-.022,.232],[0,-.011,.248],[.026,-.022,.232],[.046,-.008,.200]],.0028,5,22),'#3a2018']);
  for (const k of both) L.push([orb(k*.069,.100,.088,.0245,.0255,.0265,undefined,18),'#2a140c',{ gloss:1 }],[orb(k*.084,.111,.103,.0060,.0068,.0060,undefined,8),[3.6,3.5,3.3]],[wire([[k*.060,.104,.116],[k*.080,.124,.100],[k*.090,.122,.074]],.0055,6,10),'#8a5230']);
  return join(L);
});
const cup=slow(function*() { return bake((g,{ lathe,curve,disc })=>{ const s=m=>shine(m,1), c='#f4bd3c'; s(lathe(g,c,[[0,.040],[.020,.042],[.013,.058],[.016,.075],[.046,.100],[.070,.135],[.078,.185],[.083,.192],[.076,.192],[.064,.140],[0,.105]],36)); s(disc(g,c,0,.034,0,.034,.014,.026,28)); disc(g,'#3b2a2a',0,.012,0,.046,.030,.040,28); for (const k of both) s(curve(g,c,[[k*.074,.170,0],[k*.112,.168,0],[k*.116,.128,0],[k*.060,.108,0]],.0062)); }); });
export const ROO_PARTS=[body,skull,face,cup];

const STRIPE=['#ffc629','#136b4a'];
/* De sjaal: een ring om de hals en twee einden die wapperen. */
function scarf(parent,time) {
  const L=[], tube=new THREE.TorusGeometry(.098,.036,10,44).rotateX(Math.PI/2).scale(1,1.05,1.08), paint=(g,f)=>{ const p=g.attributes.position, c=[], q=new THREE.Color(); for (let i=0; i<p.count; i++) { q.set(STRIPE[f(p.getX(i),p.getY(i),p.getZ(i),i)&1]); c.push(q.r,q.g,q.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g; };
  L.push([paint(tube,(x,y,z)=>Math.floor((Math.atan2(x,z)+Math.PI)/tau*14)),null]); const ring=join(L);
  const end=new THREE.PlaneGeometry(.105,.50,8,40).translate(0,-.25,0); paint(end,(x,y)=>Math.floor(-y/.072)); const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.9,side:THREE.DoubleSide });
  const wave=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.9,side:THREE.DoubleSide }); wave.onBeforeCompile=s=>{ s.uniforms.uTime=time; s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{ float k=-position.y*2.; transformed.x+=k*k*(.16+.05*sin(uTime*2.1))+.030*k*sin(k*6.-uTime*4.); transformed.z+=.040*k*sin(k*7.-uTime*4.6+position.x*6.); transformed.y+=.10*k*k; }'); }; wave.customProgramCacheKey=()=>'sjaal';
  const g=new THREE.Group(); parent.add(g); g.position.set(0,1.235,.072); g.rotation.x=.30; const add=(geo,mat,p=g)=>{ const q=new THREE.Mesh(geo,mat); q.castShadow=q.receiveShadow=true; p.add(q); return q; }; add(ring,m); const a=add(end,wave); a.position.set(.045,-.012,.118); a.rotation.set(-.16,.25,-.05); const b=add(end,wave); b.position.set(.088,-.012,.092); b.rotation.set(-.10,.55,.10); b.scale.y=.86; return g;
}
export function roo(parent,skin,time) {
  const all=new THREE.Group(), lean=new THREE.Group(); parent.add(all); all.add(lean); const put=(g,p)=>{ const q=new THREE.Mesh(g,skin); q.castShadow=q.receiveShadow=true; p.add(q); return q; }, ghost=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false });
  const warm=(o)=>{ const m=pelt(o), old=m.onBeforeCompile, key=m.customProgramCacheKey()+'roo'; m.onBeforeCompile=(s,r)=>{ old.call(m,s,r); s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','{ float k=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),2.4); outgoingLight+=(diffuseColor.rgb+.03)*vec3(.75,.95,1.)*k*.75; }\n#include <opaque_fragment>'); }; m.customProgramCacheKey=()=>key; return m; };
  const furry=(p,g,m)=>{ const c=coat(p,g,m); c.receiveShadow=true; const q=new THREE.Mesh(g,ghost); q.castShadow=true; p.add(q); return c; };
  const hide=furry(lean,body(),warm({ fluff:.020,grain:[150,42,150],comb:[0,-.9,-.35],layers:6 })), short=warm({ fluff:.0085,grain:[230,170,110],comb:[0,-.1,-.8],layers:5 });
  const head=p=>{ const g=new THREE.Group(); p.add(g); furry(g,skull(),short); put(face(),g); return g; }, mum=head(lean), kid=head(lean); mum.position.set(0,1.400,.105); mum.scale.setScalar(1.14); kid.scale.setScalar(.60); scarf(lean,time); const prize=put(cup(),lean); prize.position.set(.338,1.485,.176); prize.scale.setScalar(1.25); prize.rotation.z=-.06;
  return { all,lean,hide,prize,pose(t,up=0,land=0) { lean.scale.set(1+.06*land,1-.10*land,1+.06*land); lean.rotation.set(-.10*up+.10*land,.03*Math.sin(t*.7),.022*Math.sin(t*1.3)); mum.rotation.set(-.04+.05*Math.sin(t*.9)-.12*up,.30+.16*Math.sin(t*.55),.05*Math.sin(t*.8)); kid.position.set(.008*Math.sin(t*1.1),.700+.016*Math.sin(t*1.7)-.05*land+.02*up,.165); kid.rotation.set(-.18+.05*Math.sin(t*1.3),.30*Math.sin(t*.62+1.),.14*Math.sin(t*.9)); } };
}
