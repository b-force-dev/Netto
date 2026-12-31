/* Verspringer met een echt gestel: één huid met kleren, door veertien botten bewogen. Maten in meters, voorkant naar +z, links naar +x.
   Een houding is een lijst richtingen; elke mengeling van twee houdingen klopt daardoor weer. */
import * as THREE from 'three';
import { join } from '../clay.js';
import { Body, frame, torso, neck, leg, arm, hand, place, lerp } from './anatomy.js';
import { around, face, shoe } from './tailor.js';

const THIGH=.427, SHIN=.42, UPPER=.288, FORE=.255, unit=a=>{ const l=Math.hypot(...a)||1; return a.map(v=>v/l); }, add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k), side=(s,[x,y,z])=>[s*x,y,z];
// Rust: half gebogen, zodat elke houding ongeveer even ver weg is.
const REST={ hip:[0,.95,0],py:[0,1,.06],ty:[0,1,.16],hy:[0,1,.10],hz:[0,0,1],leg:[1,-1].map(s=>({ u:[s*.16,-.76,.63],s:[s*.03,-.97,-.22],f:[s*.08,-.12,1] })),arm:[1,-1].map(s=>({ u:[s*.62,-.72,.30],l:[s*.22,-.50,.84] })) };
export const POSES={
  stand:{ py:[0,1,.05],ty:[0,.97,.20],hy:[0,.90,.44],hz:[0,-.44,.90],leg:[1,-1].map(s=>({ u:[s*.05,-.99,.13],s:[s*.02,-.99,-.11],f:[s*.10,-.03,1] })),arm:[1,-1].map(s=>({ u:[s*.74,-.66,-.20],l:[-s*.78,-.58,.20] })),foot:.082,in:0 },
  hop:{ py:[0,.93,.34],ty:[0,.78,.62],hy:[0,.95,.24],hz:[0,-.26,1],leg:[1,-1].map(s=>({ u:[s*.14,-.52,.85],s:[-s*.01,-.92,-.39],f:[s*.10,-.02,1] })),arm:[1,-1].map(s=>({ u:[s*.26,-.36,.88],l:[-s*.10,-.02,1] })),foot:.088,in:0 },
  land:{ py:[0,.985,-.12],ty:[0,.83,.56],hy:[0,.95,.24],hz:[0,-.18,1],leg:[{ u:[.10,-.17,.98],s:[-.02,-.70,.71],f:[.05,.80,.60] },{ u:[-.11,-.22,.97],s:[.02,-.655,.755],f:[-.05,.78,.62] }],arm:[{ u:[.24,-.24,.94],l:[-.06,-.16,.98] },{ u:[-.26,-.46,.85],l:[.04,-.36,.93] }],foot:.095,in:-.03 },
};
const swing=(a,x)=>[x,-Math.cos(a),Math.sin(a)];
// Zweven: rustig fietsen door de lucht. f = de fase.
export function flying(f) {
  const s=Math.sin(f), c=Math.cos(f), one=(k,sn)=>{ const th=.42+.86*k, bend=.62+.42*c*sn+.30*Math.max(0,-k); return { u:swing(th,sn*.09),s:swing(th-bend,sn*.02),f:swing(th-bend+1.02,sn*.05) }; }, wing=(k,sn)=>{ const a=1.15+1.35*k; return { u:swing(a,sn*(.42+.2*Math.abs(k))),l:swing(a+.55,sn*.16) }; };
  return { py:[0,1,-.03],ty:[0,1,.10],hy:[0,1,.04],hz:[0,.06,1],leg:[one(s,1),one(-s,-1)],arm:[wing(-s,1),wing(s,-1)],foot:0,in:0 };
}
export const blend=(a,b,k)=>k<=0?a:k>=1?b:{ py:lerp(a.py,b.py,k),ty:lerp(a.ty,b.ty,k),hy:lerp(a.hy,b.hy,k),hz:lerp(a.hz,b.hz,k),leg:[0,1].map(i=>({ u:lerp(a.leg[i].u,b.leg[i].u,k),s:lerp(a.leg[i].s,b.leg[i].s,k),f:lerp(a.leg[i].f,b.leg[i].f,k) })),arm:[0,1].map(i=>({ u:lerp(a.arm[i].u,b.arm[i].u,k),l:lerp(a.arm[i].l,b.arm[i].l,k) })),foot:a.foot+(b.foot-a.foot)*k,in:a.in+(b.in-a.in)*k };

// Van richtingen naar gewrichten en assenstelsels.
function solve(o,hip) {
  const P=frame(hip,o.py,[0,0,1]), T=frame(add(hip,unit(lerp(o.py,o.ty,.5)),.305),o.ty,[0,0,1]), h=frame(T.p(0,.297,-.004),o.hy,o.hz), H=frame(h.p(0,.09,.022),o.hy,o.hz), F=[P,T,H], J={ P,T,H,leg:[],arm:[] };
  o.leg.forEach((l,i)=>{ const s=i?-1:1, u=unit(l.u), d=unit(l.s), f=unit(l.f), a=P.p(s*.088,-.045,0), k=add(a,u,THIGH), e=add(k,d,SHIN), front=add(add(u,d,-1),[0,-u[2],-u[1]].map(v=>v*.2)); front[2]+=.12*Math.max(0,-u[1]); const up=add(d.map(v=>-v),f,d.reduce((q,v,j)=>q+v*f[j],0)); J.leg.push({ hip:a,knee:k,ankle:e,front,f,up,s }); F[3+i]=frame(a,u.map(v=>-v),front); F[5+i]=frame(k,d.map(v=>-v),front); F[7+i]=frame(e,up,f); });
  o.arm.forEach((r,i)=>{ const s=i?-1:1, u=unit(r.u), d=unit(r.l), a=T.p(s*.182,.17,-.012), e=add(a,u,UPPER), w=add(e,d,FORE), front=add(add(d,u,-1),[0,0,.10]); J.arm.push({ shoulder:a,elbow:e,wrist:w,front,d,s }); F[9+i]=frame(a,u.map(v=>-v),front); F[11+i]=frame(e,d.map(v=>-v),front); });
  const n0=T.p(0,.21,-.02), n1=H.p(0,-.07,-.02); F[13]=frame(lerp(n0,n1,.5),add(n1,n0,-1),lerp(o.hz,[0,0,1],.5)); J.F=F; return J;
}

function cloth(base,thick,color,cut,cell,box) { const c=new Body(color,.004); c.add((x,y,z)=>base.distance(x,y,z)-thick,[0,1,0,2]); cut(c); return c.build({ cell,box,shade:.8 }); }
const plane=(c,F,y,sign,reach)=>c.add((a,b,d)=>sign*((a-F.o[0])*F.Y.x+(b-F.o[1])*F.Y.y+(d-F.o[2])*F.Y.z-y),[...F.o,reach],{ cut:true,k:.004 });
let model;
function sculpt({ skin='#7d4a31',vest='#e9e2d2',shorts='#1f3f5c',trim='#e0663a',hair='#1b1214' }={}) {
  const J=solve(REST,REST.hip), { P,T,H }=J, c=new Body(skin,.03), L=[];
  torso(c,P,T,{ cut:1.1 }); neck(c,T,H); for (const l of J.leg) leg(c,l.hip,l.knee,l.ankle,l.front,l.s,{ foot:false,fat:1 }); for (const a of J.arm) arm(c,a.shoulder,a.elbow,a.wrist,a.front,a.s,{ fat:1.04 });
  L.push([c.build({ cell:.0165,box:around([...J.leg.flatMap(l=>[l.knee,l.ankle]),...J.arm.flatMap(a=>[a.elbow,a.wrist]),H.p(0,-.04,0),P.p(0,0,-.1)],.085),shade:.85 }),null]);
  for (const a of J.arm) { const h=new Body(skin,.01), W=frame(a.wrist,a.d,[-a.s,0,.15]); hand(h,W,-a.s,{ curl:[.14,.18,.22,.28],spread:.13,thumb:[.25,.6],stub:lerp(a.wrist,a.elbow,.28) }); L.push([h.build({ cell:.0095,box:around([W.p(0,-.06,0),W.p(.05,.2,.05),W.p(-.05,.2,0),W.p(.1,.08,0),W.p(-.1,.08,0)],.03),shade:.8 }),null]); }
  // Hemd met wijde armsgaten en een gekleurde rand, en een losse broek met een bies.
  const base=new Body(vest,.03); torso(base,P,T,{ cut:1.6 }); const room=around([P.p(-.17,-.10,-.13),P.p(.17,-.10,.13),T.p(-.2,.24,-.13),T.p(.2,.24,.13),P.p(0,.1,.16)],.03), holes=(q,k)=>{ q.ball(T.p(0,.268,.045),[.092*k,.098*k,.1*k],{ cut:true,k:.005 }).ball(T.p(0,.285,-.05),[.075*k,.07*k,.08*k],{ cut:true,k:.005 }); for (const s of [-1,1]) q.ball(T.p(s*.228,.120,-.0),[.092*k,.108*k,.14*k],{ cut:true,k:.005 }); };
  L.push([cloth(base,.010,vest,q=>{ holes(q,1); plane(q,P,.0,1,.45); plane(q,T,.222,-1,.8); q.rough((x,y,z)=>.0045*Math.sin(y*46+x*30+z*22+2*Math.sin(x*25))*Math.max(0,1-Math.abs(y-1.08)/.14)); q.paint(T.p(0,.03,0),[.4,.028,.4],trim,{ soft:.08 }); },.0135,room),null]);
  const loose=new Body(shorts,.03); loose.ball(P.p(0,.0,-.002),[.188,.16,.138],{ k:.03,rot:P.rot() }).ball(P.p(.076,-.072,-.052),[.100,.108,.086],{ k:.05 }).ball(P.p(-.076,-.072,-.052),[.100,.108,.086],{ k:.05 }); for (const l of J.leg) loose.limb(l.hip,lerp(l.hip,l.knee,.52),.108,.098,{ k:.035 });
  L.push([cloth(loose,0,shorts,q=>{ plane(q,P,.088,-1,.35); for (const l of J.leg) { const F=frame(lerp(l.hip,l.knee,.46),l.hip.map((v,i)=>v-l.knee[i]),[0,0,1]); q.add((a,b,d)=>Math.max((a-F.o[0])*F.Y.x+(b-F.o[1])*F.Y.y+(d-F.o[2])*F.Y.z,-l.s*a),[...F.o,.3],{ cut:true,k:.004 }); q.paint(l.s>0?P.p(.17,-.1,.03):P.p(-.17,-.1,.03),[.045,.4,.035],trim,{ soft:.12 }); }
    q.rough((a,b,d)=>.0045*Math.sin(d*62+a*44+b*28)*Math.min(1,Math.max(0,(.98-b)/.14))); },.0145,around([P.p(-.17,.10,-.13),P.p(.17,.10,.13),...J.leg.map(l=>lerp(l.hip,l.knee,.42)),P.p(0,0,-.13)],.1)),null]);
  for (const l of J.leg) { const U=frame(l.ankle,l.up,l.f), K=frame(l.ankle,add(l.knee,l.ankle,-1),l.front); L.push([new Body('#f6efe2',.01).limb(K.p(0,-.01,0),K.p(0,.085,-.002),.041,.040).build({ cell:.0115,box:around([l.ankle,K.p(0,.09,0)],.06),shade:.6 }),null],...shoe(l.ankle,U.Z.toArray(),'#e8582f','#f4ecdc',1.35,U.Y.toArray())); }
  for (const [g,k,q] of face({ skin,hair,style:'crop',brows:hair,lips:'#6d392f',smile:0,rough:1.6 })) L.push([place(g,H),k,q]);
  const g=join(L); weigh(g,J); return { g,rest:J.F.map(f=>f.matrix().invert()),J };
}
/* Elk punt volgt de botten waar het tegenaan ligt; bij een gewricht delen twee botten het. */
function weigh(g,J) {
  const { P,T,H }=J, B=[[0,P.p(-.07,-.02,0),P.p(.07,-.02,0),.115,.115],[0,P.p(0,.02,0),P.p(0,.14,0),.12,.115],[1,T.p(0,-.10,0),T.p(0,.12,0),.125,.13],[1,T.p(-.13,.16,-.01),T.p(.13,.16,-.01),.075,.075],[2,H.p(0,-.045,.01),H.p(0,.05,0),.075,.09],[13,T.p(0,.20,-.025),H.p(0,-.055,-.025),.056,.050]];
  J.leg.forEach((l,i)=>B.push([3+i,add(l.hip,add(l.knee,l.hip,-1),.10),l.knee,.082,.05],[5+i,l.knee,l.ankle,.048,.035],[7+i,add(l.ankle,l.up,-.03),add(add(l.ankle,l.f,.13),l.up,-.06),.040,.035]));
  J.arm.forEach((a,i)=>B.push([9+i,add(a.shoulder,add(a.elbow,a.shoulder,-1),.12),a.elbow,.052,.036],[11+i,a.elbow,add(a.wrist,a.d,.19),.037,.03]));
  const A=g.attributes.position, I=g.attributes.skinIndex, W=g.attributes.skinWeight, d=new Float64Array(14);
  const S=B.map(([b,p,q,r0,r1])=>{ const v=add(q,p,-1); return { b,p,v,l:v[0]**2+v[1]**2+v[2]**2,r0,r1 }; });
  for (let i=0; i<A.count; i++) {
    const x=A.getX(i), y=A.getY(i), z=A.getZ(i); d.fill(9); for (const { b,p,v,l,r0,r1 } of S) { const h=Math.min(1,Math.max(0,((x-p[0])*v[0]+(y-p[1])*v[1]+(z-p[2])*v[2])/l)), e=Math.sqrt((x-p[0]-v[0]*h)**2+(y-p[1]-v[1]*h)**2+(z-p[2]-v[2]*h)**2)-r0-(r1-r0)*h; if (e<d[b]) d[b]=e; }
    let least=9; for (const e of d) if (e<least) least=e; const list=[]; for (let b=0; b<14; b++) { const w=Math.exp((least-d[b])/.017); if (w>.02) list.push([w,b]); } list.sort((a,b)=>b[0]-a[0]); let sum=0; for (let k=0; k<Math.min(4,list.length); k++) sum+=list[k][0]; for (let k=0; k<4; k++) { const e=list[k]; I.array[i*4+k]=e?e[1]:0; W.array[i*4+k]=e?e[0]/sum:0; }
  }
}
export function longJumper(parent,material) {
  model??=sculpt(); const mesh=new THREE.SkinnedMesh(model.g,material), bones=model.rest.map(()=>{ const b=new THREE.Bone(); b.matrixAutoUpdate=false; mesh.add(b); return b; }); mesh.bind(new THREE.Skeleton(bones,model.rest.map(()=>new THREE.Matrix4())),new THREE.Matrix4()); mesh.frustumCulled=false; mesh.castShadow=mesh.receiveShadow=true; parent.add(mesh);
  // ground 1: de voeten staan op nul; ground 0: het bekken zweeft op hoogte lift.
  return { mesh,set(o,ground,lift=0) { const Q=solve(o,[0,0,0]), a=Q.leg[0].ankle, b=Q.leg[1].ankle, low=Math.min(a[1],b[1]), z=(a[2]+b[2])/2, hip=[0,(o.foot-low)*ground+lift*(1-ground),(o.in-z)*ground]; const J=solve(o,hip); J.F.forEach((f,i)=>{ bones[i].matrix.copy(f.matrix()).multiply(model.rest[i]); bones[i].matrixWorldNeedsUpdate=true; }); return J; } };
}