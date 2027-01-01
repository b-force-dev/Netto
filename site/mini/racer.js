/* Een wielrenner uit 1903 op zijn fiets: gestreepte wollen trui, kniebroek, pet met stofbril, reserveband om de schouders en een flinke snor. In meters, neus naar +z.
   Wielen, trappers en benen zijn losse stukken (skinIndex); de shader laat ze draaien en buigen, zodat een heel peloton in een paar tekenopdrachten trapt. */
import * as THREE from 'three';
import { join, orb, wire } from '../clay.js';
import { matte } from '../studio.js';
import { V, clamp } from '../worlds.js';
import { Body, noise } from './anatomy.js';
import { tau } from './kit.js';
import { COATS, WHEEL, velo } from './velo.js';

const F=v=>v.toFixed(4), CRANK=[.285,-.05], ARM=.17, THIGH=.445, SHIN=.445, HIP=[.082,1.03,-.225], sides=[1,-1];
// Delen: 1 voorwiel, 2 achterwiel, 3 tandwiel, 4 en 5 pedalen, 6 dij, 7 scheen, 8 schoen (links), 9 tot 11 rechts. 12 is het bovenlijf, 13 het hoofd.
export const PARTS=`attribute vec4 skinIndex; attribute vec2 seed; uniform float trip;
  vec2 turned(vec2 p,float a){ float c=cos(a), s=sin(a); return vec2(p.x*c-p.y*s,p.x*s+p.y*c); }
  // p = (y,z). Geeft de plek van het deel na het trappen; n draait mee.
  void ride(inout vec3 p,inout vec3 n){ float part=skinIndex.x+.5, a=trip*1.25+seed.x*6.2832, w=trip/${F(WHEEL)}; vec2 q=p.yz, m=n.yz;
    if (part>1.&&part<3.) { vec2 c=vec2(${F(WHEEL)},part<2.?.53:-.56); q=turned(q-c,w)+c; m=turned(m,w); }
    else if (part>3.&&part<4.) { vec2 c=vec2(${F(CRANK[0])},${F(CRANK[1])}); q=turned(q-c,a)+c; m=turned(m,a); }
    else if (part>4.&&part<12.) { bool left=part<5.||part>6.&&part<9.; vec2 c=vec2(${F(CRANK[0])},${F(CRANK[1])}), r=vec2(-.04,.165)*(left?-1.:1.), e=turned(r,a); 
      if (part<6.) q+=e-r;
      else { float k=part<9.?part-6.:part-9.; vec2 hip=vec2(${F(HIP[1])},${F(HIP[2])}), foot=c+e+vec2(.100,-.075+.02*sin(a)), d=foot-hip; float l=min(length(d),${F(THIGH+SHIN-.004)}), f=atan(-d.y,-d.x), b=acos(clamp((l*l+${F(THIGH**2-SHIN**2)})/(2.*l*${F(THIGH)}),-1.,1.)), up=f-b; vec2 knee=hip+turned(vec2(-${F(THIGH)},0.),up), s=foot-knee;
        if (k<1.) { q=hip+turned(q,up); m=turned(m,up); } else if (k<2.) { float g=atan(-s.y,-s.x); q=knee+turned(q,g); m=turned(m,g); } else { float g=(left?-1.:1.)*.16*sin(a)+.05; q=foot+turned(q,g); m=turned(m,g); } } }
    p.yz=q; n.yz=m; float sway=.030*sin(a+.6), lift=p.y; if (part>12.) { p.y+=.008*sin(a*2.); p.x+=.012*sin(a); } if (part>13.) { float h=.10*sin(trip*.31+seed.x*40.)+.05*sin(a), x=p.x, z=p.z-.06; p.x=x*cos(h)+z*sin(h); p.z=.06+z*cos(h)-x*sin(h); } p.x+=sway*lift; }\n`;
let once=0;
// Wol, leer en lak. Met `ride` bewegen wielen en benen, ook in de schaduw.
// De strepen van de trui komen uit de shader: zo blijven ze ook op een eenvoudige vorm scherp. skinWeight = (streep, trui of niet), skinIndex.y = welke trui.
export function kitSkin(u,after='') {
  const m=matte({ roughness:.74 },{ key:'renner'+once++,uniforms:u,head:`attribute vec4 skinWeight; varying vec2 vBand; varying vec3 vOne, vTwo; ${[['ONE','a'],['TWO','b']].map(([n,c])=>`const vec3 ${n}[4]=vec3[4](${LOOKS.map(l=>`vec3(${new THREE.Color(l[c]).toArray().map(F)})`)});`).join(' ')}\n`+PARTS,normal:'vec3 pedal=position; ride(pedal,objectNormal); vBand=skinWeight.xy; vOne=ONE[int(skinIndex.y+.5)]; vTwo=TWO[int(skinIndex.y+.5)];',body:'transformed=pedal;' });
  const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); s.fragmentShader='varying vec2 vBand; varying vec3 vOne, vTwo;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if (vBand.y>.5) { float f=abs(fract(vBand.x)-.5), w=clamp(fwidth(vBand.x),.001,.5); diffuseColor.rgb*=mix(vOne,vTwo,smoothstep(.25+w,.25-w,f)); }`); after?.(s); }; return m;
}
export const LOOKS=[
  { a:'#f4ead2',b:'#2b3f78',sleeve:'#2b3f78',cap:'#f0e4c6',hair:'#5a3018',skin:'#eab08c',style:0 },
  { a:'#c8372d',b:'#f3e6c8',sleeve:'#c8372d',cap:'#3b4a63',hair:'#23191a',skin:'#e0a07a',style:1 },
  { a:'#2f7a5a',b:'#f0c04a',sleeve:'#2f7a5a',cap:'#d8c08e',hair:'#c2622a',skin:'#f0b896',style:2 },
  { a:'#f2b32e',b:'#3a2a2c',sleeve:'#f2b32e',cap:'#8e2f2b',hair:'#8b8378',skin:'#dc9c78',style:0 },
];
const PELVIS=V(0,1.07,-.24), CHEST=V(0,1.395,-.01), SPINE=CHEST.clone().sub(PELVIS).normalize(), SH=[.195,1.465,.02], EL=[.305,1.215,.150], WR=[.212,1.018,.365], NECK=V(0,1.50,.045);
// Waar op de trui een punt zit: om de romp heen en langs elke mouw. De schouderpas is effen.
const S3=V(...SH), E3=V(...EL), W3=V(...WR), bone3=(A,B)=>{ const d=B.clone().sub(A), l=d.length(); return [A,d.divideScalar(l),l]; }, UP=bone3(S3,E3), LOW=bone3(E3,W3), on3=(q,[A,d,l])=>{ const t=clamp(q.clone().sub(A).dot(d),0,l); return [q.distanceTo(A.clone().addScaledVector(d,t)),t]; };
function striped(g,k,wide=.105) {
  const p=g.attributes.position, q=V(), index=new Uint16Array(p.count*4), share=new Float32Array(p.count*4);
  for (let i=0; i<p.count; i++) { q.fromBufferAttribute(p,i); q.x=Math.abs(q.x); const s=q.clone().sub(PELVIS).dot(SPINE), [d1,t1]=on3(q,UP), [d2,t2]=on3(q,LOW), sleeve=q.x>.165&&Math.min(d1,d2)<.085; index.set([12,k,0,0],i*4); share.set([(sleeve?(d1<d2?t1:UP[2]+t2)+.03:Math.min(s,.425))/wide,1,0,0],i*4); }
  g.setAttribute('skinIndex',new THREE.BufferAttribute(index,4)); g.setAttribute('skinWeight',new THREE.BufferAttribute(share,4)); return g;
}
// De trui is voor iedereen dezelfde vorm.
const shirts={}; function* shirt(cell) {
  if (shirts[cell]) return shirts[cell].clone(); const c=new Body('#ffffff',.05); c.bin=Math.max(.06,cell*4);
  c.ball(PELVIS.toArray(),[.155,.115,.135]).ball([0,1.22,-.14],[.150,.155,.122],{ k:.08 }).ball(CHEST.toArray(),[.176,.150,.125],{ k:.08 }).limb([-SH[0]*.72,SH[1],SH[2]-.01],[SH[0]*.72,SH[1],SH[2]-.01],.078,.078,{ k:.07 }).limb([0,1.47,.025],NECK.toArray(),.088,.072,{ k:.04 })
    .limb(SH,EL,.070,.056,{ both:true,k:.045 }).limb(EL,WR,.056,.041,{ both:true,k:.03 }); if (cell<.035) c.rough((x,y,z)=>.007*(noise(x*17,y*17,z*17)-.5)); return (shirts[cell]=yield* c.sculpt({ cell,box:[-.42,.92,-.42,.42,1.64,.46],shade:.75 })).clone();
}
/* Hoofd met het midden van de hals op (0,0,0): dikke neus, rode wangen, pet, stofbril en snor. */
function* head(look,cell) {
  const { skin,hair,cap,style }=look, f=new Body(skin,.022), red='#d9745a', B={ both:true }, fine=cell<.02; f.bin=Math.max(.05,cell*4);
  f.ball([0,.165,.03],[.112,.132,.122]).ball([0,.072,.068],[.078,.058,.072],{ k:.03 }).limb([0,-.06,-.02],[0,.08,.01],.066,.060,{ k:.03 }).ball([.064,.128,.112],[.044,.036,.036],{ ...B,k:.02,c:'#e2896d',edge:.02 }).limb([.020,.208,.136],[.082,.200,.108],.018,.014,{ ...B,k:.016 }).limb([0,.190,.142],[0,.146,.182],.018,.029,{ k:.014 }).ball([0,.137,.192],[.036,.032,.032],{ k:.012,c:red,edge:.018 }).ball([.116,.140,.018],[.020,.042,.028],{ ...B,k:.008,c:'#d98a70',edge:.01 });
  f.ball([0,.215,-.035],[.117,.095,.098],{ k:.01,c:hair,edge:.004 }); if (style===2) f.ball([0,.045,.072],[.088,.075,.082],{ k:.02,c:hair,edge:.006 }).ball([.085,.100,.045],[.034,.062,.055],{ ...B,k:.015,c:hair,edge:.006 }).ball([0,.085,.128],[.030,.012,.030],{ k:.006,c:skin,edge:.004 });
  const L=[[yield* f.sculpt({ cell,box:[-.16,-.14,-.16,.16,.32,.245],shade:.7 })]]; yield;
  // De snor: krullend, breed en borstelig, of boven een volle baard.
  const m=new Body(hair,.012); m.bin=.05; const way=[[[.008,.108,.184],[.050,.094,.172],[.096,.104,.142],[.128,.136,.118],[.126,.160,.112]],[[.008,.112,.184],[.050,.092,.176],[.088,.066,.152],[.102,.040,.138]],[[.008,.110,.186],[.056,.100,.172],[.110,.110,.134],[.146,.128,.100]]][style], R=[[.021,.025,.019,.011,.005],[.026,.032,.025,.010],[.022,.027,.018,.005]][style];
  for (let i=1; i<way.length; i++) m.limb(way[i-1],way[i],R[i-1],R[i],{ both:true }); if (fine) m.rough((x,y,z)=>.004*Math.sin(y*260+x*60)); L.push([yield* m.sculpt({ cell:Math.max(.0072,cell*.8),box:[-.17,.02,.07,.17,.19,.225],shade:.5 }),null,{ gloss:.15 }]); yield;
  for (const s of sides) { L.push([orb(s*.044,.178,.134,.021,.024,.014,[0,s*.25,0],fine?14:8),'#fffaf0',{ gloss:.7 }],[orb(s*.042,.177,.1455,.0115,.0135,.0060,[0,s*.2,0],fine?12:6),'#2a1712',{ gloss:1 }]); if (fine) L.push([orb(s*.042+.004,.183,.1515,.0034,.0034,.002,undefined,6),[2.5,2.5,2.5]]); L.push([wire([[s*.018,.212,.152],[s*.046,.222,.150],[s*.078,.208,.130]],fine?.0085:.011,fine?6:3,fine?10:4),hair]); }
  // Platte pet en daarop de stofbril.
  const n=fine?26:10, g=new THREE.SphereGeometry(.140,n,fine?10:5,0,tau,0,Math.PI*.56), p=g.attributes.position; for (let i=0; i<p.count; i++) { const x=p.getX(i), y=p.getY(i), z=p.getZ(i), r=1+.04*Math.cos(Math.atan2(x,z)*8)*(y>.02?1:0); p.setXYZ(i,x*1.06*r,Math.max(-.02,y*.60),z*1.10*r-.012); } g.computeVertexNormals(); L.push([g.rotateX(-.16).translate(0,.238,.006),cap]); L.push([new THREE.CylinderGeometry(.100,.108,.013,fine?20:8,1,false,-1.3,2.6).rotateX(.20).translate(0,.230,.082),cap]);
  for (const s of sides) L.push([new THREE.TorusGeometry(.031,.0095,fine?6:3,fine?18:8).rotateX(-.55).translate(s*.040,.292,.118),'#6b4630'],[new THREE.SphereGeometry(.029,fine?12:6,fine?6:3,0,tau,0,Math.PI/2).scale(1,.42,1).rotateX(Math.PI/2-.55).translate(s*.040,.290,.114),'#a9d4dc',{ gloss:1 }]); if (fine) L.push([wire([[.070,.290,.108],[.128,.276,.03],[.10,.268,-.09],[0,.262,-.145],[-.10,.268,-.09],[-.128,.276,.03],[-.070,.290,.108]],.009,4,30),'#33384a']);
  const M=new THREE.Matrix4().compose(V(0,1.535,.060),new THREE.Quaternion().setFromEuler(new THREE.Euler(-.06,0,0)),V(1.22,1.22,1.22)); return L.map(([q,c,o])=>[q.applyMatrix4(M),c,{ ...o,bone:13 }]);
}
// Een been in rechte stand, elk stuk met zijn gewricht op (0,0,0).
function legs(q) {
  const L=[], n=q>1?6:14, tube=(pts,c,bone,x)=>L.push([new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),n).translate(x,0,0),c,{ bone }]);
  sides.forEach((s,i)=>{ const b=6+i*3, x=s*HIP[0], up=q>1?[[.02,-.46],[.062,-.42],[.088,-.02],[.03,.07]]:[[.01,-.475],[.045,-.465],[.060,-.42],[.066,-.36],[.080,-.20],[.092,-.03],[.075,.05],[.01,.085]]; tube(up,'#2d2b38',b,x);
    tube(q>1?[[.02,-.45],[.036,-.40],[.056,-.14],[.045,.03]]:[[.02,-.455],[.033,-.43],[.036,-.36],[.050,-.22],[.058,-.13],[.050,-.03],[.040,.04],[.01,.05]],'#efe6d2',b+1,x); if (q<2) for (const y of [-.085,-.060]) L.push([new THREE.TorusGeometry(.0545,.006,5,16).rotateX(Math.PI/2).translate(x,y,0),'#b23a34',{ bone:b+1 }]);
    L.push([orb(x,-.052,.035,.042,.040,.115,undefined,q>1?6:14),'#4a2c1e',{ bone:b+2,gloss:.35 }]); });
  return L;
}
const plain=list=>{ for (const [g] of list) { g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); } return list; }, NONE={ bone:12 };
// Een vorm zonder skinWeight krijgt van join (1,0,0,0): geen trui, dus geen strepen.
/* q = 1 van dichtbij, 2 halverwege. */
export function* racer(k,q=1) {
  const look=LOOKS[k], wheels=yield* velo({ ...COATS[k],bare:true },q); yield; const top=striped(yield* shirt(q>1?.058:.030),k), face=yield* head(look,q>1?.038:.0158), L=[];
  for (const s of sides) L.push([orb(s*.196,.990,.398,.040,.034,.046,[.4,0,0],q>1?6:14),look.skin,NONE]);
  // Reserveband schuin over de borst.
  const tyre=Array.from({ length:(q>1?10:26)+1 },(_,i)=>{ const a=i/(q>1?10:26)*tau, c=Math.cos(a), s=Math.sin(a); return [c*.165,1.315+c*.170,-.065+c*.075+s*(.158+.01*c)]; }); L.push([wire(tyre,.021,q>1?4:9,q>1?12:44),'#8d8270',NONE]);
  L.push(...legs(q),...face); return join([[wheels],[top],...plain(L)]);
}
/* Ver weg: dezelfde renner in een paar honderd vlakken. */
export function tiny(k) {
  const { a,b,cap,skin,hair }=LOOKS[k], L=[], frame=COATS[k].frame, tube=(c,p,q,r0,r1,bone=12,n=5)=>{ const A=V(...p), d=V(...q).sub(A), l=d.length(); L.push([new THREE.CylinderGeometry(r1,r0,l,n,1,true).applyMatrix4(new THREE.Matrix4().compose(A.addScaledVector(d,.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1))),c,{ bone }]); };
  for (const [z,bone] of [[.53,1],[-.56,2]]) L.push([new THREE.TorusGeometry(WHEEL-.02,.022,3,12).rotateY(Math.PI/2).translate(0,WHEEL,z),'#8f8574',{ bone }]); tube(frame,[0,.285,-.05],[0,.80,-.22],.02,.02,0,3); tube(frame,[0,.285,-.05],[0,.73,.385],.02,.02,0,3); tube(frame,[0,.80,-.22],[0,.85,.35],.02,.02,0,3); tube(frame,[0,WHEEL,.53],[0,.96,.33],.02,.02,0,3); tube('#c9c6c0',[-.22,.965,.38],[.22,.965,.38],.018,.018,0,3);
  const trunk=(y0,z0,w0,d0,y1,z1,w1,d1,c)=>{ const g=new THREE.CylinderGeometry(1,1,1,8,1,false), p=g.attributes.position; for (let i=0; i<p.count; i++) { const t=p.getY(i)+.5, e=1-t; p.setXYZ(i,p.getX(i)*(w0*e+w1*t),y0*e+y1*t,z0*e+z1*t+p.getZ(i)*(d0*e+d1*t)); } g.computeVertexNormals(); L.push([g,c,NONE]); };
  [[.98,-.25,.13,.11],[1.08,-.23,.155,.125],[1.17,-.17,.155,.125],[1.27,-.11,.165,.125],[1.37,-.04,.185,.125],[1.47,.01,.200,.105],[1.545,.03,.10,.085]].reduce((p,n,i)=>{ trunk(p[0],p[1],p[2],p[3],n[0],n[1],n[2],n[3],i%2?a:b); return n; });
  for (const s of sides) { const i=s>0?6:9, m=(A,B,t)=>A.map((v,j)=>v+(B[j]-v)*t), S=[s*.19,1.47,.02], E=[s*.305,1.215,.15], W=[s*.20,1.0,.39]; tube(a,S,m(S,E,.55),.072,.064); tube(b,m(S,E,.55),E,.064,.056); tube(a,E,m(E,W,.5),.056,.050); tube(b,m(E,W,.5),W,.050,.040); tube('#2d2b38',[s*HIP[0],-.44,0],[s*HIP[0],.05,0],.064,.092,i); tube('#efe6d2',[s*HIP[0],-.42,0],[s*HIP[0],.02,0],.036,.052,i+1); L.push([orb(s*HIP[0],-.05,.035,.042,.040,.11,undefined,4),'#4a2c1e',{ bone:i+2 }]); tube(hair,[0,1.675,.285],[s*.17,1.69,.20],.032,.012,13,3); }
  L.push([orb(0,1.725,.095,.140,.175,.150,undefined,8),skin,{ bone:13 }],[orb(0,1.70,.30,.04,.04,.04,undefined,5),'#d9745a',{ bone:13 }],[orb(0,1.850,.085,.178,.085,.190,undefined,8),cap,{ bone:13 }]); for (const s of sides) L.push([orb(s*.052,1.752,.232,.022,.026,.012,undefined,4),'#2a1712',{ bone:13 }]); return join(L);
}
