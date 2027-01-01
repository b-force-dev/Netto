/* Het maanwagentje met een astronaut aan de stuurknuppel. Hoe harder de gok, hoe sneller de maan voorbijschuift, hoe verder het stof
   achter de wielen opspat en hoe hoger en trager hij over de hobbels zweeft. Alles in meters. */
import * as THREE from 'three';
import { join } from '../clay.js';
import { baking, shine } from '../craft.js';
import { matte, blotGeo, blotMaterial } from '../studio.js';
import { makeEarth } from '../models.js';
import { herds, sectors, squares } from './sectors.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { framing, smooth } from './diorama.js';
import { mood } from './growth.js';
import { Body, noise } from './anatomy.js';
import { portions } from './portions.js';

const DIR=[-.62,.3,1], LONG=48, AXLE=1.14, TRACK=.92, WHEEL=.41, IDLE=.5, GRAVITY=1.9;
// Pluim: hoogte en lengte van het stof; WHEELIE: hoe ver het voorwiel aan onze kant loskomt (in radialen).
const PLUME=[[.5,0],[1,.16],[7,.85],[70,2.1],[300,2.7],[1e4,3.3],[1e9,3.8]], TRAIL=[[.5,.1],[1,.45],[7,2.3],[70,5.6],[300,7.5],[1e4,9.5],[1e9,11]], WHEELIE=[[.5,0],[1,.014],[7,.1],[70,.17],[1e9,.17]];
const SPEED=[[.5,.1],[1,.3],[7,1.7],[70,5.2],[300,7.5],[1e4,9],[1e9,10]], HOP=[[3,.03],[7,.10],[70,1.15],[300,1.9],[1e4,2.7],[1e9,3.3]];
function read(list,n) { let i=1; while (i<list.length-1&&list[i][0]<n) i++; const [a,p]=list[i-1],[b,q]=list[i], t=Math.min(1,Math.max(0,Math.log(n/a)/Math.log(b/a))); return p+(q-p)*t; }

/* ---------- maangrond die elke LONG meter terugkomt ---------- */
const craters=Array.from({ length:92 },(_,i)=>{ const z=6-19*rnd(i*3+1), far=Math.abs(z)-1.5, r=far<.3?.22+.2*rnd(i*7):Math.min(far*.8+.3,.45+2.3*rnd(i*7)**1.9); return [LONG*rnd(i*5+2),z,r,r*(far<.3?.18:.36)]; });
const wavy=(x,z,s,k)=>{ const a=x/LONG*tau, R=LONG*s/tau; return noise(Math.cos(a)*R+50+k,z*s+k,Math.sin(a)*R+50); };
function moon(x,z) {
  const lane=smooth(1.2,3.6,Math.abs(z)); let h=(.12+.85*lane)*(wavy(x,z,.16,3)-.5)+.12*(wavy(x,z,.8,9)-.5)+.035*(wavy(x,z,3,5)-.5);
  for (const [cx,cz,r,d] of craters) { let dx=((x-cx)%LONG+LONG)%LONG; if (dx>LONG/2) dx-=LONG; const q=Math.hypot(dx,z-cz)/r; if (q<2) h+=q<1?-d*(1-q*q)+.3*d*q**6:.3*d*Math.exp(-(((q-1)/.32)**2)); }
  return h-1.6*smooth(-12.5,-15.5,z);
}
function* surface() {
  const A=216, B=84, pos=[], nor=[], col=[], idx=[], c=new THREE.Color(), lo=new THREE.Color('#77748f'), hi=new THREE.Color('#c9c6d8'), n=V(), H=[], Z=Array.from({ length:B+1 },(_,i)=>{ const v=i/B; return 9-14*v-11.5*v*v; });
  for (let i=0;i<=B;i++) { if (i%3===2) yield; for (let j=0;j<A;j++) H.push(moon(j/A*LONG,Z[i])); }
  for (let i=0;i<=B;i++) for (let j=0;j<=A;j++) { if (!j&&i%6===5) yield; const g=(a,b)=>H[Math.max(0,Math.min(B,a))*A+(b+A)%A], x=j/A*LONG, h=g(i,j), a=Math.max(0,i-1), b=Math.min(B,i+1); n.set((g(i,j-1)-g(i,j+1))/(2*LONG/A),1,-(g(a,j)-g(b,j))/(Z[a]-Z[b])).normalize(); pos.push(x,i?h:h-2.5,Z[i]); /* de voorrand sluit aan op de grond ervoor */ nor.push(n.x,n.y,n.z);
    c.copy(lo).lerp(hi,smooth(.2,.8,wavy(x,Z[i],.7,21)*.6+.4*wavy(x,Z[i],2.6,31))*.75+.25*smooth(.7,1,n.y)); col.push(c.r,c.g,c.b); if (i<B&&j<A) { const p=i*(A+1)+j, q=p+A+1; idx.push(p,p+1,q,p+1,q+1,q); } }
  yield; const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); return g;
}
function mountains() {
  const A=130, B=34, pos=[], idx=[]; for (let i=0;i<=B;i++) for (let j=0;j<=A;j++) { const v=i/B, u=j/A*2-1, z=-13-30*v, x=u*(26+44*v), k=noise(x*.07+3,1,z*.08), m=Math.sin(Math.PI*Math.min(1,v*1.25))**1.3; pos.push(x,-1.3+m*(.7+5.2*k*k+.9*noise(x*.3,4,z*.3)),z); if (i<B&&j<A) { const p=i*(A+1)+j, q=p+A+1; idx.push(p,p+1,q,p+1,q+1,q); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------- het wagentje, met de voorkant naar +z ---------- */
const TUBE='#d5d3da', FOIL='#d8a848', DARK='#3b3a48';
const car=()=>baking((g,{ box,rod,ball,disc,ring,curve,group,lathe })=>{
  const s=(m,k=.6)=>shine(m,k), pipe=(a,b,r=.028,c=TUBE)=>s(rod(g,c,a,b,r),.7);
  for (const x of [-.52,.52]) { pipe([x,.6,-1.42],[x,.6,1.42],.034); pipe([x*.55,.6,-1.42],[x*.55,.6,1.42],.026); } for (const z of [-1.42,-.72,.05,.72,1.42]) pipe([-.52,.6,z],[.52,.6,z],.03);
  s(box(g,'#b9b6c2',0,.585,-.2,.98,.025,1.5,.008),.4); for (let i=0;i<9;i++) box(g,'#9b98a8',0,.602,-.82+i*.155,.96,.01,.03);
  // Ophanging naar elk wiel.
  for (const x of [-1,1]) for (const z of [-AXLE,AXLE]) { pipe([x*.5,.66,z-.1],[x*(TRACK-.16),.47,z],.022); pipe([x*.5,.66,z+.1],[x*(TRACK-.16),.47,z],.022); pipe([x*.5,.52,z],[x*(TRACK-.16),.38,z],.024); const m=s(disc(g,DARK,x*(TRACK-.15),.42,z,.075,.12,.075,18),.6); m.rotation.z=Math.PI/2; }
  // Voorkant: accu's onder folie, camera en de grote schotel als een paraplu.
  s(box(g,FOIL,0,.76,1.08,.86,.26,.6,.05),.75); s(box(g,'#eceaf0',0,.905,1.08,.9,.035,.64,.012),.5); for (let i=0;i<14;i++) { const m=s(box(g,i%2?'#e6bd62':'#bd8d38',-.38+.76*rnd(i),.68+.17*rnd(i*3),1.383,.1+.08*rnd(i*5),.07,.012,.004),.85); m.rotation.z=rnd(i*7)*3; }
  pipe([-.28,.9,1.36],[-.28,2.02,1.42],.022); const d=group(g,-.28,2.1,1.46); d.rotation.set(-.62,-.5,0); s(lathe(d,'#e2b65a',[[.0,.0],[.12,.008],[.25,.035],[.37,.085],[.46,.145],[.462,.152],[.37,.095],[.25,.045],[.12,.018],[0,.01]],36),.55); for (let i=0;i<12;i++) { const a=i/12*tau; curve(d,'#f3d78f',[[Math.sin(a)*.05,.012,Math.cos(a)*.05],[Math.sin(a)*.26,.05,Math.cos(a)*.26],[Math.sin(a)*.462,.158,Math.cos(a)*.462]],.006); } s(rod(d,'#f0eef4',[0,0,0],[0,.34,0],.012),.6); s(disc(d,'#f0eef4',0,.35,0,.05,.05,.03,16),.6);
  pipe([.34,.9,1.36],[.34,1.2,1.4],.02); s(box(g,'#ece9ef',.34,1.28,1.42,.13,.13,.26,.025),.5); const l=s(disc(g,'#15131f',.34,1.28,1.57,.045,.06,.052,18),1); l.rotation.x=Math.PI/2;
  // Bedieningspaneel met stuurknuppel.
  pipe([0,.6,.42],[0,1.02,.46],.03); const c=group(g,0,1.12,.48); c.rotation.x=-.42; s(box(c,'#cfccd8',0,0,0,.42,.3,.12,.025),.5); s(box(c,DARK,0,0,-.062,.36,.24,.012,.006),.6); for (let i=0;i<6;i++) { const m=s(disc(c,i%3?'#e9e6ef':'#e0a94a',-.13+(i%3)*.13,.055-.11*(i>2),-.072,.034,.014,.034,14),.7); m.rotation.x=Math.PI/2; }
  pipe([0,.6,-.02],[0,.92,.0],.026); s(box(g,DARK,0,.94,.0,.1,.07,.2,.02),.4); pipe([0,.96,.03],[0,1.06,.04],.014,DARK); s(rod(g,'#22212b',[-.055,1.07,.04],[.055,1.07,.04],.02),.4);
  // Twee klapstoelen van buis en band.
  for (const x of [-.44,.44]) { for (const q of [-.21,.21]) { pipe([x+q,.86,.1],[x+q,.84,-.42],.017); pipe([x+q,.84,-.42],[x+q,1.4,-.56],.017); pipe([x+q,.6,.05],[x+q,.86,.08],.015); pipe([x+q,.6,-.4],[x+q,.84,-.42],.015); } pipe([x-.21,1.4,-.56],[x+.21,1.4,-.56],.017); pipe([x-.21,.86,.1],[x+.21,.86,.1],.017);
    for (let i=0;i<5;i++) { box(g,i%2?'#d9a441':'#e8bd63',x,.86-.003*i,.05-i*.1,.42,.012,.075,.004); const b=box(g,i%2?'#d9a441':'#e8bd63',x,.92+i*.105,-.44-i*.0265,.42,.078,.012,.004); b.rotation.x=.24; } }
  // Achterop: gereedschap en monsterzakken.
  s(box(g,'#c9c6d2',0,.7,-1.18,.94,.05,.52,.012),.5); s(box(g,'#ece9ef',-.24,.88,-1.16,.36,.3,.4,.03),.4); box(g,'#d9d4dc',.24,.85,-1.18,.34,.26,.36,.07); for (const x of [.1,.38]) box(g,FOIL,x,.99,-1.18,.03,.02,.37,.006); pipe([-.42,.7,-1.4],[-.42,1.42,-1.42],.02); pipe([.42,.7,-1.4],[.42,1.42,-1.42],.02); pipe([-.42,1.4,-1.42],[.42,1.4,-1.42],.02);
  for (const [x,h] of [[-.2,1.75],[-.05,1.62],[.12,1.7]]) { s(rod(g,'#e9e6ef',[x,.8,-1.44],[x,h,-1.46],.012),.7); s(box(g,x>0?DARK:'#a9a6b4',x,h+.03,-1.46,.09,.07,.03,.01),.6); }
  // Spatborden boven de wielen.
  for (const x of [-1,1]) for (const z of [-1,1]) { const N=9, f=group(g,x*TRACK,WHEEL,z*AXLE); for (let i=0;i<N;i++) { const a=-.95+1.9*i/(N-1)+(z>0?.12:-.12), m=s(box(f,'#bd8c52',0,Math.cos(a)*.51,Math.sin(a)*.51,.3,.014,.128,.004),.35); m.rotation.x=a; } }
});
const wheel=()=>baking((g,{ lathe,box,rod,disc })=>{
  const t=shine(lathe(g,'#8c8a9a',[[.3,-.115],[.37,-.12],[.402,-.08],[.41,0],[.402,.08],[.37,.12],[.3,.115],[.29,0],[.3,-.115]],44),.35); t.rotation.z=Math.PI/2;
  for (let i=0;i<30;i++) { const a=i/30*tau; for (const s of [-1,1]) { const m=box(g,'#e3e0ea',s*.045,Math.cos(a)*.412,Math.sin(a)*.412,.1,.012,.028,.003); m.rotation.set(a,0,0); m.rotateY(s*.6); } }
  for (const s of [-1,1]) { const m=shine(lathe(g,'#c2bfcc',[[.0,.03],[.08,.045],[.14,.0],[.25,.05],[.3,.07],[.305,.06],[.25,.03],[.14,-.02],[0,.0]],36),.75); m.rotation.z=-s*Math.PI/2; m.position.x=s*.04; for (let i=0;i<8;i++) { const a=i/8*tau; shine(disc(g,DARK,s*.078,Math.cos(a)*.2,Math.sin(a)*.2,.026,.02,.026,12),.3).rotation.z=Math.PI/2; } }
});
// Astronaut in een dik wit pak, met een gouden vizier. Hij zit op de linkerstoel, met één hand aan de knuppel.
function* astronaut() {
  const W='#f1eff4', c=new Body(W,.05), hip=[.44,.99,-.24], o={ k:.05 };
  c.ball([.44,1.0,-.24],[.215,.17,.2]).limb([.44,1.04,-.27],[.44,1.36,-.31],.2,.21,o).ball([.44,1.42,-.29],[.235,.15,.18],o);
  for (const s of [-1,1]) { const k=[.44+s*.135,1.09,.2], a=[.44+s*.15,.78,.42]; c.limb([.44+s*.1,1.0,-.2],k,.125,.112,o).ball(k,.112,{ k:.03 }).limb(k,a,.108,.092,o); c.ball([a[0],a[1]-.06,a[2]+.02],[.085,.07,.1],{ c:'#c9c6d2',k:.03 }).slab([a[0],.665,a[2]+.09],[.17,.13,.32],.055,{ c:'#c9c6d2',k:.03 }); }
  const arm=(sh,el,wr)=>{ c.ball(sh,.115,{ k:.05 }).limb(sh,el,.1,.09,o).limb(el,wr,.088,.07,{ k:.035 }); };
  arm([.215,1.44,-.27],[.12,1.2,-.1],[.045,1.15,.04]); arm([.665,1.44,-.27],[.76,1.21,-.08],[.66,1.2,.14]);
  c.rough((x,y,z)=>.0075*Math.sin((y*1.1+z*.8)*40+Math.sin(x*14)*1.6)*(.4+.6*noise(x*5,y*5,z*5))+.006*(noise(x*18,y*18,z*18)-.5));
  const L=[[yield* c.sculpt({ cell:.0205,box:[-.12,.56,-.56,.95,1.62,.68],shade:.8 }),null,{ gloss:.08 }]];
  const h=new Body('#4a4958',.02); for (const [x,y,z,s] of [[.04,1.12,.06,1],[.655,1.19,.2,-1]]) { h.ball([x,y,z],[.055,.045,.062]); for (let i=0;i<4;i++) h.limb([x-.036+i*.024,y+.012,z+.04],[x-.036+i*.024,y-.032,z+.07],.0165,.0145,{ k:.006 }); h.limb([x-s*.045,y,z],[x-s*.05,y-.02,z+.05],.019,.016,{ k:.01 }); } L.push([yield* h.sculpt({ cell:.0125,box:[-.08,1.02,-.03,.76,1.27,.31],shade:.6 }),null,{ gloss:.1 }]);
  const pack=yield* baking((g,{ box,disc,curve,ring,ball,rod })=>{
    for (const [x,y,z,a,b,r] of [[.045,1.15,.02,.8,.55,.075],[.665,1.2,.115,.9,-.2,.075]]) { const m=shine(ring(g,'#d3463f',x,y,z,r,.013),.5); m.rotation.set(0,b,0); const n=shine(ring(g,'#b9b6c6',x,y,z+.012,r-.004,.014),.8); n.rotation.set(0,b,0); }
    box(g,'#e6e3ea',.44,1.34,-.585,.46,.62,.2,.055); box(g,'#d5d2dc',.44,1.68,-.585,.42,.1,.19,.035); box(g,'#c9c6d2',.44,1.3,-.692,.34,.3,.02,.008); box(g,'#d3463f',.44,1.55,-.692,.34,.03,.02,.006);
    shine(box(g,'#dcd9e2',.44,1.27,-.045,.27,.17,.1,.03),.3); box(g,'#4a4958',.44,1.3,.008,.19,.05,.012,.004); for (const [x,c] of [[.37,'#5f8fe0'],[.51,'#d3463f']]) { const m=shine(disc(g,c,x,1.42,-.095,.028,.05,.028,16),.7); m.rotation.x=Math.PI/2; } for (const s of [-1,1]) curve(g,s>0?'#8fa9d8':'#c9c6d2',[[.44+s*.07,1.42,-.07],[.44+s*.17,1.33,-.02],[.44+s*.2,1.36,-.16],[.44+s*.17,1.4,-.3]],.02);
    const n=shine(ring(g,'#b9b6c6',.44,1.545,-.285,.135,.024),.85); n.rotation.x=Math.PI/2-.1;
    // Helm: witte kap met een goudkleurig vizier.
    const H=[.44,1.715,-.265]; shine(ball(g,'#f4f2f7',...H,.187,.19,.19),.35); const v=shine(ball(g,'#e09a2c',H[0],H[1],H[2]+.062,.17),1); shine(ring(g,'#dedbe5',H[0],H[1],H[2]+.088,.169,.013),.4); for (const s of [-1,1]) shine(ball(g,'#dedbe5',H[0]+s*.183,H[1],H[2],.024,.045,.045),.4); });
  yield; L.push([pack,null]); return join(L.map(([g,...a])=>[g,...a]));
}

const stock=portions({ car,wheel,pilot:astronaut,ground:surface,hills:mountains });
export function* moonRover(root,kit) {
  mood(root,{ sky:.5,key:3.9,rim:1.5,skyColor:'#b9c0ff',groundColor:'#4b4a72',keyColor:'#fff3e0',rimColor:'#9db2ff',from:[-8,3.9,4.2] });
  const { group,mesh,batch }=kit, S=stock(), skin=matte({ roughness:.62 }), world=group(root), scene=root.parent;
  const fog=scene.fog=new THREE.Fog(scene.background,20,90); let tall=900; scene.onBeforeRender=(r,s,cam)=>{ tall=r.domElement.height*cam.projectionMatrix.elements[5]/2; spray.uniforms.big.value=tall*world.scale.x; if (cam.far<150) { cam.far=150; cam.updateProjectionMatrix(); } };

  /* ---------- lucht ---------- */
  const sky=group(root), stars=new Float32Array(330*3); for (let i=0;i<330;i++) stars.set([(rnd(i)*2-1)*52,-4+34*rnd(i*3),-55-10*rnd(i*5)],i*3);
  const dots=new THREE.BufferGeometry(); dots.setAttribute('position',new THREE.BufferAttribute(stars,3)); const star=new THREE.Points(dots,new THREE.PointsMaterial({ color:'#dfe4ff',size:1.7,sizeAttenuation:false,transparent:true,opacity:.75,fog:false,depthWrite:false })); star.renderOrder=-4; sky.add(star);
  const earth=makeEarth(.8,{ sea:'#1f5fc4',coast:'#4b93dd',land:'#5fa56c',clouds:0 }); earth.traverse(o=>{ if (o.material) o.material.fog=false; }); earth.position.set(6.6,3.35,-6.4); earth.rotation.set(.35,-1.1,.2); sky.add(earth);

  yield;
  /* ---------- grond ---------- */
  const shift={ value:0 }, track={ value:1 }, dirt=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.97 }); dirt.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,{ shift,track }); sh.vertexShader='varying vec3 vGround;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGround=position;');
    sh.fragmentShader='varying vec3 vGround; uniform float shift,track; float hg(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float along=mod(vGround.x-shift+${(LONG/2).toFixed(1)},${LONG.toFixed(1)})-${(LONG/2).toFixed(1)}, side=abs(abs(vGround.z)-${TRACK}); float rut=(1.-smoothstep(.085,.125,side))*smoothstep(-${AXLE.toFixed(2)},-${(AXLE-.2).toFixed(2)},along)*track; float tread=smoothstep(.25,.6,abs(fract(vGround.x*7.+side*9.)-.5)*2.);
      diffuseColor.rgb*=1.-rut*(.3+.25*tread); diffuseColor.rgb*=.94+.12*hg(floor(vGround.xz*26.));`); };
  const tiles=[-1,0,1].map(()=>sectors(mesh(world,S.ground,dirt),squares(4))); mesh(world,S.hills,new THREE.MeshStandardMaterial({ color:'#a5a2bd',roughness:1 }));
  yield;
  // Voor een hoge smalle strook loopt de maangrond naar voren door.
  { const g=new THREE.PlaneGeometry(220,64,110,32).rotateX(-Math.PI/2).translate(0,-.4,40.6), p=g.attributes.position, col=[], lo=new THREE.Color('#77748f'), hi=new THREE.Color('#c9c6d8'), c=new THREE.Color(); for (let i=0;i<p.count;i++) { c.copy(lo).lerp(hi,.25+.75*smooth(.2,.8,noise(p.getX(i)*.3,7,p.getZ(i)*.3))); col.push(c.r,c.g,c.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); mesh(world,g,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.97 })); }
  yield;
  const stones=[]; for (let i=0;i<150;i++) { const z=6-17*rnd(i*3+7), s=.04+.17*rnd(i*5)**3; if (Math.abs(z)<1.25+s) continue; stones.push([LONG*rnd(i*7),z,s,i]); }
  const pebble=(()=>{ const g=new THREE.IcosahedronGeometry(1,2), p=g.attributes.position; for (let i=0;i<p.count;i++) { const v=V().fromBufferAttribute(p,i); v.multiplyScalar(.75+.5*noise(v.x*1.2+4,v.y*1.2,v.z*1.2)); p.setXYZ(i,v.x,v.y*.7,v.z); } g.computeVertexNormals(); return g; })();
  for (const tile of tiles) { yield; batch(tile,pebble,new THREE.MeshStandardMaterial({ color:'#a09db6',roughness:.95 }),stones.length).update(stones.length,(o,j)=>{ const [x,z,s,i]=stones[j]; o.position.set(x,moon(x,z)+s*.25,z); o.rotation.y=i*1.3; o.scale.set(s,s*(.7+.5*rnd(i)),s); }); herds(tile.children.at(-1),squares(5)); }

  yield;
  /* ---------- rijden ---------- */
  const shade=mesh(world,blotGeo(),blotMaterial('#12112e',.7)), rover=group(world); rover.rotation.order='YXZ'; const lean=group(rover); lean.rotation.y=-Math.PI/2; mesh(lean,S.car,skin); const pilot=mesh(lean,S.pilot,skin); const wheels=[[1,1],[-1,1],[1,-1],[-1,-1]].map(([x,z])=>({ m:mesh(lean,S.wheel,skin,x*TRACK,WHEEL,z*AXLE),x,z }));
  // Stof beschrijft op de maan een zuivere boog: er is geen lucht die het tegenhoudt.
  const N=11000, seed=new Float32Array(N*4), lane=new Float32Array(N*3); for (let i=0;i<N;i++) { seed.set([rnd(i*3+1),rnd(i*5+2),rnd(i*7+3),rnd(i*11+4)],i*4); lane.set([i%5?AXLE+.1:-AXLE+.1,0,(i%2?1:-1)*TRACK],i*3); }
  yield;
  const grains=new THREE.BufferGeometry(); grains.setAttribute('position',new THREE.BufferAttribute(lane,3)); grains.setAttribute('seed',new THREE.BufferAttribute(seed,4));
  const spray=new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ clock:{ value:0 },high:{ value:0 },far:{ value:0 },big:{ value:500 },k:{ value:1 } },vertexShader:`attribute vec4 seed; varying float a; uniform float clock,high,far,big; void main(){
      float up=sqrt(2.*${GRAVITY.toFixed(1)}*high)*(.3+.7*seed.x)+.05, top=sqrt(2.*${GRAVITY.toFixed(1)}*high)+.05, T=2.*up/${GRAVITY.toFixed(1)}, s=fract(clock/T*.999+seed.w)*T; vec3 p=position; p.x+=far*(.35+.65*seed.y)*s/(2.*top/${GRAVITY.toFixed(1)}); p.y=.06+up*s-.5*${GRAVITY.toFixed(1)}*s*s; p.z+=(seed.z-.5)*(.2+.32*s);
      a=smoothstep(0.,.06,s)*(1.-smoothstep(.72,1.,s/T)*.8); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=big*(.014+.02*seed.z*seed.z+.022*min(s,1.6)+.007*high)/-m.z; }`,fragmentShader:'varying float a; uniform float k; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(.93,.92,.99,(1.-smoothstep(.1,1.,d))*a*k*.62); }' });
  const dust=new THREE.Points(grains,spray); dust.frustumCulled=false; dust.renderOrder=3; world.add(dust);

  const box=framing(world,DIR,6.2,5.4), ground=x=>.5*(moon(x,TRACK)+moon(x,-TRACK));
  let want=IDLE, now=IDLE, first=true, went=7, phase=.42, turn=0, was=-1, glow;
  return {
    height:5.6,width:6.3,dir:DIR,look:[0,0,0],halo:'#7f8cff',
    set(n) { want=n?Math.max(1,n):IDLE; },
    update(t,dt) {
      glow??=scene.children.find(o=>o.isSprite); if (glow) glow.visible=false;
      now=now*(want/now)**(first?1:glide(dt,3)); if (Math.abs(now/want-1)<.002) now=want; first=false;
      const v=read(SPEED,now), hop=read(HOP,now), fly=2*Math.sqrt(2*hop/GRAVITY), rest=.35+.3/(v+.3), step=Math.min(.05,dt||0); went+=v*step; turn+=v*step/WHEEL; phase=(phase+step/(fly+rest))%1;
      const share=fly/(fly+rest), p=Math.min(1,phase/share), up=4*hop*p*(1-p), s=((went%LONG)+LONG)%LONG; // De grond schuift naar achteren, dus naar +x.
      tiles.forEach((m,i)=>{ m.position.x=went%LONG-LONG*(2-i)+LONG*.5; }); const at=x=>x-(went%LONG)-LONG*.5; shift.value=-((went+LONG*.5)%LONG);
      const front=ground(at(-AXLE)), back=ground(at(AXLE)), low=(front+back)/2, air=smooth(0,.12,up);
      const tip=read(WHEELIE,now)*(.55+.45*Math.sin(t*(1.6+.35*v)))*(1-air); rover.position.set(0,low+up+tip*(AXLE+.6*TRACK),0); rover.rotation.z=-(1-air)*Math.atan2(front-back,2*AXLE)-air*.16*Math.sqrt(hop)*(1-2*p)-tip; rover.rotation.x=(1-air)*Math.atan2(moon(at(0),-TRACK)-moon(at(0),TRACK),2*TRACK)*.6+air*.03*Math.sin(t*1.7)-.6*tip;
      for (const w of wheels) { w.m.rotation.x=turn; w.m.position.y=WHEEL-.07*air+.012*Math.sin(turn*2+w.x+w.z*2)*(1-air); }
      pilot.position.y=.035*air*Math.min(1,hop*2); shade.position.set(.05+up*.25,low+.07,-up*.18); shade.scale.set(1.95-.12*up,1,1.35-.1*up); shade.material.opacity=.72/(1+.75*up);
      spray.uniforms.clock.value=t; spray.uniforms.high.value=read(PLUME,now); spray.uniforms.far.value=read(TRAIL,now); spray.uniforms.k.value=smooth(.5,1.3,now)*(1-.3*air); dust.position.y=low; track.value=1-smooth(.5,1.3,hop);
      if (now!==was) { was=now; const q=box([[-1.75-.05*v,1.75+.16*v,-.15,2.55+hop*.8,-1.1,1.1]]); fog.near=9.6+q*9; fog.far=9.6+q*75; }
      earth.rotation.y=-1.1+t*.01;
    },
  };
}
moonRover.pieces=stock.pieces;
