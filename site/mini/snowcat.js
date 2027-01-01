/* Een rode kat die rustig in de sneeuw zit: smalle schouders, ronde billen, staart om de poten. Neus naar +z, grond op y = 0, twee eenheden hoog.
   Zijn kop draait los en zijn oogleden gaan open en dicht. */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { slow } from '../slow.js';
import { matte } from '../studio.js';
import { frame } from './anatomy.js';
import { smooth } from './diorama.js';
import { coat, pelt } from './fur.js';
import { tau } from './kit.js';
import { shadows } from './optics.js';

const both=[-1,1], RED='#d08440', PALE='#f0cc9a', WHITE='#fff3e2', EYE=[.100,.046,.168];
const lock=(x,y,z)=>(noise(x*13,y*6,z*13)-.5)*.030+(noise(x*29,y*13,z*29)-.5)*.012;

const body=slow(function*() {
  const b=new Clay(RED,.10);
  // Billen, rug, ribben en schouders; daarna de slanke voorpoten, de achtervoeten en de staart.
  b.ball([0,.37,-.40],[.350,.345,.40]).limb([0,.48,-.34],[0,1.02,.00],.325,.225).ball([0,.80,.03],[.235,.35,.25]).ball([.235,.285,-.17],[.165,.270,.33],{ both:true,rot:[.26,0,-.06],k:.07 })
    .ball([0,.93,.125],[.190,.26,.155],{ c:PALE,edge:.12 }).ball([.125,.83,.07],[.100,.23,.15],{ both:true }).limb([.100,.74,.135],[.088,.36,.205],.092,.064,{ both:true,k:.06 }).limb([.088,.36,.205],[.085,.10,.215],.064,.056,{ both:true,k:.03 })
    .ball([.086,.056,.262],[.074,.056,.100],{ both:true,k:.035,c:WHITE,edge:.07 }).limb([.255,.060,-.06],[.245,.052,.13],.066,.062,{ both:true,k:.05 }).ball([.243,.052,.155],[.072,.052,.095],{ both:true,k:.04,c:WHITE,edge:.06 })
    .limb([0,1.02,.01],[0,1.36,.085],.205,.155,{ k:.1 })
    .tube([[0,.16,-.72],[.30,.105,-.80],[.55,.085,-.58],[.60,.080,-.20],[.52,.078,.14],[.32,.076,.38],[.08,.074,.47]],[.085,.083,.082,.080,.077,.072,.050],{ k:.05 })
    .paint([0,.92,.24],[.14,.36,.15],WHITE,{ soft:.6,power:.95 }).paint([.05,.07,.49],[.12,.11,.11],WHITE,{ soft:.5 });
  b.rough((x,y,z)=>lock(x,y,z)*smooth(.03,.18,y)); for (const q of [-.024,.024]) b.limb([.086+q,.095,.335],[.086+q*1.25,.022,.358],.006,.006,{ both:true,cut:true,k:.015 });
  return join([[yield* b.sculpt({ cell:.046,box:[-.56,-.06,-.96,.76,1.50,.60],floor:0,shade:.72 })]]);
});
const skull=slow(function*() {
  const h=new Clay(RED,.05);
  h.ball([0,.040,-.025],[.238,.208,.232]).ball([0,.118,.045],[.160,.108,.160]).ball([.122,-.045,.070],[.118,.104,.128],{ both:true }).limb([0,.085,.175],[0,.000,.276],.060,.044,{ k:.06 })
    .ball([.045,-.056,.250],[.060,.046,.054],{ both:true,k:.030,c:WHITE,edge:.04 }).ball([0,-.100,.218],[.052,.036,.052],{ k:.025,c:WHITE,edge:.03 }).ball([EYE[0],EYE[1]-.002,.236],[.046,.030,.034],{ both:true,cut:true,k:.022 }).limb([0,-.05,-.05],[0,-.20,-.06],.17,.16,{ k:.07 })
    .paint([0,-.13,.18],[.15,.075,.17],WHITE,{ soft:.5,power:.9 }).paint([EYE[0],EYE[1],.22],[.080,.066,.07],PALE,{ both:true,soft:.5,power:.85 }).paint([0,.03,.29],[.034,.10,.08],PALE,{ soft:.6,power:.6 })
    .rough((x,y,z)=>lock(x,y+1,z)*.38*smooth(.24,.08,z));
  return join([[yield* h.sculpt({ cell:.025,box:[-.36,-.38,-.32,.36,.34,.36],shade:.55 })]]);
});
// Een oor: gebogen blad met een dikke voet; binnen roze, naar de rand toe vacht.
function ear(k) {
  const pos=[], col=[], idx=[], n=12, m=12, L=.212, W=.212, IN=[1.55,.86,.68], RIM=[.80,.44,.20], OUT=[.50,.19,.055];
  for (let side=0; side<2; side++) { const base=pos.length/3; for (let j=0; j<=m; j++) { const v=j/m, w=W/2*Math.pow(1-v**1.15,.56)*(1+.10*Math.sin(v*3.1))+.003; for (let i=0; i<=n; i++) { const u=i/n*2-1, deep=.085*(1-v*.7)*(u*u-1); pos.push(u*w,v*L,deep*(side?1.15:1)-.05*v*v-side*.014*(1-v)); const e=side?0:Math.min(1,Math.abs(u)**5+v**6), c=side?OUT:IN.map((q,a)=>q+(RIM[a]-q)*e), d=side?1:.74+.26*Math.min(1,v*1.3+.5*Math.abs(u)); col.push(c[0]*d,c[1]*d,c[2]*d); if (i<n&&j<m) { const p=base+j*(n+1)+i, r=p+n+1; side?idx.push(p,r,p+1,p+1,r,r+1):idx.push(p,p+1,r,p+1,r+1,r); } } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals();
  return g.applyMatrix4(frame([k*.140,.150,-.015],[k*.44,1,-.06],[k*.50,0,1]).matrix());
}
const face=slow(function*() {
  const L=[[orb(0,-.016,.314,.0235,.0155,.0150,[-.25,0,0],16),'#bd6c60',{ gloss:.5 }],[wire([[0,-.028,.320],[0,-.054,.316]],.0030,5,4),'#6b3a28'],[wire([[-.050,-.070,.290],[-.028,-.071,.307],[0,-.056,.316],[.028,-.071,.307],[.050,-.070,.290]],.0022,5,20),'#6b3a28']];
  for (const k of both) {
    // Lange haartjes voor in het oor, en snorharen.
    for (let i=0; i<8; i++) L.push([new THREE.ConeGeometry(.0075,.085+.014*(i%3),4).translate(0,.040,0).rotateX(.10).rotateZ(-k*(-.10+.085*i)).translate(k*(.094+.011*i),.172-.004*i,.022),i%2?'#fbe6c8':'#f2d3a8']);
    for (let i=0; i<5; i++) L.push([wire([[k*.068,-.042-i*.010,.286],[k*.22,-.030-i*.022,.300],[k*(.40+.02*(i%2)),-.060-i*.046,.225-.015*i]],.0018,4,10),'#fffaf0',{ gloss:.4 }]);
    for (let i=0; i<2; i++) L.push([wire([[k*(.085+i*.03),.108,.200],[k*(.11+i*.045),.185,.245],[k*(.145+i*.06),.240,.235]],.0014,3,8),'#fffaf0']);
  }
  return join(L);
});
const ears=slow(function*() { return join(both.map(k=>[ear(k),null])); });
const R=.0500, eyes=slow(function*() { return join(both.flatMap(k=>{ const q=[0,k*.36,k*.08], [x,y,z]=[k*EYE[0],EYE[1],EYE[2]], f=[Math.sin(k*.30),0,Math.cos(k*.30)], at=(d,up=0)=>[x+f[0]*d,y+up,z+f[2]*d];
  return [[orb(x,y,z,R,R*.94,R*.94,q,22),'#8a5a1e',{ gloss:.9 }],[orb(...at(.0100),R*.80,R*.80,R*.82,q,20),'#d99a32',{ gloss:.95 }],[orb(x+f[0]*.049-.011,y+.015,z+f[2]*.049,.0060,.0060,.0042,undefined,7),[3.6,3.6,3.8]]]; })); });
// Eén ooglid: een kapje van vacht met een donkere rand, dat om het oog draait.
const lid=slow(function*() { const r=R*1.045, rim=Array.from({ length:15 },(_,i)=>{ const a=-1.5+i*3/14; return [Math.sin(a)*r*1.10,0,Math.cos(a)*r*1.13]; }); return { cap:join([[new THREE.SphereGeometry(r,22,10,0,tau,0,Math.PI/2),'#d6994f']]),rim:join([[wire(rim,.0038,5,28),'#3a1d12']]),pupil:join([[orb(0,0,.0395,.0120,.0250,.0125,undefined,16),'#0b0809',{ gloss:1 }]]) }; });
export const CAT_PARTS=[body,skull,ears,face,eyes,lid];

// Strepen als bij een echte cyperse kat: dwars over de flank, ringen om poten en staart, een M op het voorhoofd.
const DYE='diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.40,.28),clamp(STRIPE,0.,1.));';
const COAT=`float w=fn(q*3.+40.)-.5, side=smoothstep(.05,.20,abs(q.x)), s=q.z*1.15+q.y*.62+.16*w, flank=smoothstep(.10,.75,sin(s*23.)+.35*sin(s*9.+1.))*side*smoothstep(.18,.34,q.y)*(1.-smoothstep(1.10,1.3,q.y))*(1.-smoothstep(.10,.18,q.z));
  float leg=smoothstep(.1,.8,sin(q.y*34.+w*2.))*smoothstep(.13,.2,q.y)*(1.-smoothstep(.55,.72,q.y))*smoothstep(.10,.17,q.z)*.75, low=1.-smoothstep(.16,.20,q.y), tail=smoothstep(.0,.7,sin(atan(q.z+.16,q.x-.05)*12.5))*smoothstep(.36,.44,length(q.xz-vec2(.0,-.16)))*low*step(.12,q.x+step(q.z,-.6)), spine=smoothstep(.09,.02,abs(q.x))*smoothstep(-.05,-.2,q.z)*.8;
  float collar=smoothstep(.2,.8,sin(q.y*27.+abs(q.x)*9.))*smoothstep(.9,1.,q.y)*smoothstep(.10,.18,abs(q.x))*.6;`+DYE.replace('STRIPE','max(max(flank,leg),max(max(tail,spine),collar))*.95');
const HEAD=`float w=fn(q*9.)-.5, brow=smoothstep(.1,.8,sin(abs(q.x)*62.+w*1.2+1.2))*smoothstep(.095,.14,q.y)*smoothstep(.17,.13,abs(q.x))*smoothstep(-.20,.02,q.z), cheek=smoothstep(.1,.8,sin((q.y-abs(q.x)*.45)*58.+w))*smoothstep(.145,.19,abs(q.x))*smoothstep(.11,.05,q.y)*smoothstep(-.17,-.10,q.y);`+DYE.replace('STRIPE','max(brow*.9,cheek*.8)');
export function snowCat(parent,skin) {
  const all=new THREE.Group(), neck=new THREE.Group(), head=new THREE.Group(); parent.add(all); all.add(neck); neck.position.set(0,1.435,.120); neck.add(head); head.scale.set(1.20,1.13,1.13);
  // Laag licht gaat door de haarpunten heen.
  const furry=(p,g,o)=>{ const m=pelt(o), old=m.onBeforeCompile, key=m.customProgramCacheKey()+'sneeuw'; m.onBeforeCompile=(s,r)=>{ old.call(m,s,r); s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','{ float k=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),2.6); outgoingLight+=(diffuseColor.rgb+.02)*vec3(1.,.80,.62)*k*.55; }\n#include <opaque_fragment>'); }; m.customProgramCacheKey=()=>key; shadows(m); const c=coat(p,g,m); c.receiveShadow=true; const ghost=new THREE.Mesh(g,bare); ghost.castShadow=true; p.add(ghost); return c; };
  const bare=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false }), solid=matte({ roughness:.72,side:THREE.DoubleSide }); shadows(solid);
  const put=(p,g)=>{ const m=new THREE.Mesh(g,solid); m.castShadow=m.receiveShadow=true; p.add(m); return m; };
  const fur=furry(all,body(),{ fluff:.042,grain:[190,46,190],comb:[0,-.95,-.20],layers:8,tint:COAT });
  const hair=furry(head,skull(),{ fluff:.024,grain:[190,150,80],comb:[0,-.15,-.75],layers:6,tint:HEAD,bare:`smoothstep(.028,.052,length(vec3((abs(position.x)-${EYE[0]})*.85,position.y-${EYE[1]},(position.z-.21)*.6)))*smoothstep(.33,.24,position.z+max(0.,-position.y)*.1)` });
  const flap=pelt({ fluff:.017,grain:[190,70,190],comb:[0,.9,-.3],layers:5 }), blink=pelt({ fluff:.010,grain:[230,230,120],comb:[0,-.4,.3],layers:4 }); shadows(flap); shadows(blink); coat(head,ears(),flap).receiveShadow=true; const tips=new THREE.Mesh(ears(),bare); tips.castShadow=true; head.add(tips);
  put(head,face()); const balls=put(head,eyes());
  const lids=both.flatMap(k=>{ const g=new THREE.Group(); g.position.set(k*EYE[0],EYE[1],EYE[2]); g.rotation.set(0,k*.36,k*.09); head.add(g); const half=edge=>{ const q=new THREE.Group(); g.add(q); coat(q,lid().cap,blink); if (edge) put(q,lid().rim); return q; }, up=half(1), low=half(0), black=put(g,lid().pupil); black.castShadow=false; low.rotation.z=Math.PI; return [[up,low,black]]; });
  return { all,neck,coats:[fur,hair],
    // shut: 0 is grote ogen, 1 is dicht. wide: pupillen van spleet naar rond.
    pose({ turn=0,nod=0,roll=0,shut=.5,wide=0,breath=0 }) { neck.rotation.set(nod,turn,roll,'YXZ'); fur.scale.set(1+.008*breath,1+.003*breath,1+.010*breath);
      const deep=-.022*Math.min(1,shut); balls.position.z=deep; balls.visible=shut<.94;
      for (const [a,b,c] of lids) { c.visible=balls.visible; c.scale.x=1+wide; a.parent.position.z=EYE[2]+deep; a.rotation.x=-.95+1.18*shut; b.rotation.x=.95-.72*shut; } } };
}
