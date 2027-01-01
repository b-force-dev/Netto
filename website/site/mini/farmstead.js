/* Het land onder het onweer: een boerderij aan de overkant van het meer, en vooraan een steiger met een dommelende boer, een lantaarn met een mot, en zonnebloemen.
   Alles in meters. De kijker staat op x = 0, z = 0 en kijkt naar -z; het water ligt op y = 0. */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { lean } from './leanparts.js';
import { grove } from './treecards.js';

const bake=lean({ round:.02 }), mix=(a,b,k)=>a+(b-a)*k, surface=(pos,tint,idx)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); return g; };

/* ---------- land ---------- */
const spread=(a,b,n,k)=>Array.from({ length:n+1 },(_,i)=>{ const q=i/n; return a+(b-a)*(q+(q**k-q)*.96); });
const shore=x=>-66-7*noise(x*.035+3,1,1)-2.5*noise(x*.17,2,5)+Math.max(0,Math.abs(x+4)-34)*.42;
function field() {
  const zs=spread(-24,-2600,74,4), xs=[...spread(-10,-1700,54,3.4).reverse(),...spread(-9,1700,54,3.4)], pos=[], tint=[], idx=[], c=new THREE.Color(), d=new THREE.Color(), n=xs.length;
  zs.forEach((z,j)=>xs.forEach((x,i)=>{
    const s=shore(x), e=s-z, y=e<0?-.6:.10+.75*smooth(0,9,e)+.35*noise(x*.05,3,z*.05)*smooth(0,20,e)+Math.max(0,-z-260)*.012*noise(x*.0022+4,5,z*.003);
    pos.push(x,e<0?Math.max(-.6,e*.3):y,z);
    const patch=noise(x*.013+z*.004+7,2,z*.021-x*.003), tone=noise(x*.4,9,z*.4);
    c.set('#3e5f3c').lerp(d.set('#b99a4e'),smooth(.52,.60,patch)*smooth(30,60,e)).lerp(d.set('#5d7a45'),smooth(.40,.34,patch)).multiplyScalar(.75+.5*tone).lerp(d.set('#4d4a3a'),smooth(1.6,.2,e)*.8); tint.push(c.r,c.g,c.b);
    if (i<n-1&&j<zs.length-1) { const a=j*n+i, b=a+n; idx.push(a,a+1,b,a+1,b+1,b); }
  }));
  return surface(pos,tint,idx);
}
// Een boom als stapel bladwolken; kleine bobbels geven een rafelige rand.
export function tree(seed,tall=1,fine=22) {
  const g=new THREE.SphereGeometry(1,fine,Math.round(fine*.7)), list=[[new THREE.CylinderGeometry(.10,.17,1.6,7).translate(0,.8,0),'#4b3a30']], p=V(), P=g.attributes.position;
  for (let k=0; k<7; k++) { const q=g.clone(), Q=q.attributes.position, a=k*2.4+seed, r=k?.8:0, cx=Math.sin(a)*r, cy=(1.9+.55*(k%3)+(k?0:1.1))*tall, cz=Math.cos(a)*r, s=(k?.78:1.0)*(.85+.3*rnd(seed+k)), tint=[]; for (let i=0; i<P.count; i++) { p.fromBufferAttribute(P,i); const b=1+.55*(noise(p.x*2.6+k*7,p.y*2.6+seed,p.z*2.6)-.5)+.45*(noise(p.x*5+k,p.y*5,p.z*5+seed)-.5)+.22*(noise(p.x*12+k,p.y*12,p.z*12)-.5); Q.setXYZ(i,cx+p.x*s*b,cy+p.y*s*b*.92*tall,cz+p.z*s*b); const l=(.35+.65*clamp(p.y*.6+.5)+1.1*(b-1))*(.8+.4*rnd(i+k)); tint.push(.115*l,.215*l,.105*l); }
    q.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); q.computeVertexNormals(); list.push([q,null]); }
  return join(list);
}
export const poplar=()=>{ const g=new THREE.SphereGeometry(1,14,20), P=g.attributes.position, tint=[]; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), b=.75+.7*noise(x*4+3,y*9,z*4), w=.62*Math.sqrt(Math.max(0,1-y*y))**.8*(1-.25*y); P.setXYZ(i,x*w*b,3.6+y*3.4,z*w*b); const l=.5+.5*b; tint.push(.10*l,.19*l,.10*l); } g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.computeVertexNormals(); return join([[g,null],[new THREE.CylinderGeometry(.10,.14,1.2,6).translate(0,.5,0),'#4b3a30']]); };

function yard() {
  const lit=[], g=bake((g,{ box,plate,rod,disc,group,ring })=>{
    // Het woonhuis: wit gekalkt, rood dak, veranda aan het water.
    const h=group(g,0,0,0), wall='#e6dcc8', roof='#8d4334';
    box(h,'#8a8379',0,.2,0,12.4,.4,7.4); box(h,wall,0,1.75,0,12,3.1,7);
    const gable=plate(h,wall,[[-3.5,0],[3.5,0],[0,3.0]],12,.01); gable.rotation.y=Math.PI/2; gable.position.y=3.3;
    for (const s of [-1,1]) { const f=box(h,roof,0,4.86,s*1.92,12.9,.16,5.05,.03); f.rotation.x=s*.709; for (let i=0; i<9; i++) { const b=box(h,'#73352a',0,6.36-i*.36,s*(.10+i*.42),12.92,.05,.06); b.rotation.x=s*.709; } }
    box(h,'#a8a094',3.7,6.4,-.6,.9,2.2,.9); box(h,'#7c4035',3.7,7.55,-.6,1.1,.2,1.1);
    box(h,'#6f5139',0,.42,4.6,12.2,.14,2.4); const pr=box(h,'#9a4a39',0,3.02,4.55,12.6,.12,2.7); pr.rotation.x=.20; for (let i=0; i<5; i++) rod(h,'#efe7d6',[-5.8+i*2.9,.4,5.6],[-5.8+i*2.9,2.85,5.6],.08);
    box(h,'#4a6a58',-.6,1.45,3.52,1.1,2.1,.1); for (const x of [-4.4,-2.5,2.0,4.4]) { box(h,'#f3ecdc',x,1.85,3.52,1.25,1.45,.1); if (x!==-4.4) lit.push([x,1.85,3.59,1.05,1.25]); else box(h,'#26304e',x,1.85,3.56,1.05,1.25,.1); }
    box(h,'#f3ecdc',6.02,1.9,.6,.1,1.45,1.25); lit.push([0,4.5,0,0,0]);
    // De schuur, met een open luik.
    const s=group(g,-15.5,0,-3); s.rotation.y=.28; box(s,'#7c3a30',0,2.3,0,9,4.6,8); const sg=plate(s,'#7c3a30',[[-4.5,0],[4.5,0],[2.9,2.5],[0,3.6],[-2.9,2.5]],8,.01); sg.position.y=4.6;
    for (const q of [-1,1]) { const a=box(s,'#4c4a58',q*3.75,5.9,0,3.2,.16,8.6); a.rotation.z=-q*1.0; const b=box(s,'#565465',q*1.5,7.75,0,3.3,.16,8.6); b.rotation.z=-q*.36; }
    for (let i=0; i<10; i++) box(s,'#6c3129',-4.3+i*.95,2.3,4.03,.08,4.6,.04); box(s,'#efe3cf',0,1.7,4.05,3.4,3.4,.06); box(s,'#6a2f28',0,1.7,4.1,3.1,3.1,.06); for (const q of [-1,1]) { const k=box(s,'#efe3cf',0,1.7,4.15,.18,4.3,.04); k.rotation.z=q*.76; }
    // Een windmolentje voor het water, met een ton.
    for (const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]]) rod(g,'#8d8d98',[13+x*1.2,0,-2+z*1.2],[13+x*.18,10.5,-2+z*.18],.09); for (const y of [2.6,5.2,7.8]) { const w=1.2-1.02*y/10.5; for (const [a,b] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]]) rod(g,'#8d8d98',[13+a[0]*w,y,-2+a[1]*w],[13+b[0]*w,y,-2+b[1]*w],.05); }
    const v=box(g,'#b9b3aa',13,10.9,-4.2,.06,1.0,1.7); v.rotation.x=.05; disc(g,'#7d6a55',17,1.4,-1,1.5,2.8,1.5,18);
    // Hek langs het erf.
    for (let i=0; i<17; i++) { const x=-11+i*2.3; box(g,'#8f8374',x,.6,10.4,.14,1.2,.14); if (i<16) for (const y of [.5,.95]) box(g,'#8f8374',x+1.15,y,10.4,2.3,.1,.06); }
  });
  const rotor=bake((g,{ box,disc,rod })=>{ disc(g,'#8d8d98',0,0,0,.18,.4,.18,10).rotation.x=Math.PI/2; for (let i=0; i<14; i++) { const a=i/14*tau, b=box(g,i%2?'#d9d3c6':'#c4bdb0',Math.cos(a)*1.05,Math.sin(a)*1.05,0,1.25,.34,.03); b.rotation.set(.35,0,a); } });
  return { solid:g,rotor,lit:lit.filter(w=>w[3]) };
}

/* ---------- vooraan ---------- */
const JET=[2.75,-5.2,.55,-13.4]; // van oever naar kop, het midden van de steiger
export const jettyAt=(k,side=0)=>{ const [a,b,c,d]=JET, x=mix(a,c,k), z=mix(b,d,k), l=Math.hypot(c-a,d-b); return [x+(d-b)/l*side,z-(c-a)/l*side]; };
function jetty() {
  return bake((g,{ box,disc,rod,curve })=>{
    const turn=Math.atan2(JET[2]-JET[0],-(JET[3]-JET[1])), N=40;
    for (let i=0; i<N; i++) { const [x,z]=jettyAt((i+.5)/N), t=.8+.25*rnd(i), b=box(g,new THREE.Color('#8a7560').multiplyScalar(t),x,.42+.012*rnd(i+4),z,1.62+.10*rnd(i+9),.055,.19,.012); b.rotation.y=-turn+(rnd(i+2)-.5)*.03; }
    for (const s of [-.6,.6]) { const [x0,z0]=jettyAt(0,s), [x1,z1]=jettyAt(1,s); rod(g,'#4d4038',[x0,.33,z0],[x1,.33,z1],.07); }
    for (const k of [.03,.34,.66,.985]) for (const s of [-.80,.80]) { const [x,z]=jettyAt(k,s), tall=k>.9||k<.1?1.02:.62; disc(g,'#5b4b40',x,tall/2-.6,z,.085,tall+1.2,.075,12); disc(g,'#8b7a68',x,tall+.005,z,.078,.02,.07,12); }
    const [x,z]=jettyAt(.985,.80); for (let i=0; i<4; i++) { const r=disc(g,'#c9b48a',x,.70+i*.045,z,.10,.04,.10,14); r.rotation.z=.06*(i%2?1:-1); } curve(g,'#c9b48a',[[x+.06,.74,z+.08],[x+.05,.55,z+.2],[x-.10,.47,z+.30],[x-.32,.465,z+.26],[x-.30,.465,z+.10]],.018);
  });
}
// De lantaarn hangt aan een haak; het glas en de vlam geven zelf licht.
const lantern=()=>bake((g,{ disc,ring,rod,curve,lathe })=>{ const M='#3d4454'; disc(g,M,0,.03,0,.095,.06,.10,20); disc(g,M,0,.32,0,.085,.03,.10,20); lathe(g,M,[[.09,.335],[.07,.38],[.035,.40],[.035,.43],[.05,.445],[0,.46]],20); for (let i=0; i<4; i++) { const a=i/4*tau+.4; rod(g,M,[Math.sin(a)*.092,.06,Math.cos(a)*.092],[Math.sin(a)*.082,.31,Math.cos(a)*.082],.006); } curve(g,M,[[-.09,.33,0],[-.07,.50,0],[0,.56,0],[.07,.50,0],[.09,.33,0]],.006); });

/* ---------- zonnebloemen: een steel met bladeren, en een kop die apart kan knikken ---------- */
function leaf(L,W,droop) { const pos=[], tint=[], idx=[], N=8; for (let i=0; i<=N; i++) for (const v of [-1,0,1]) { const k=i/N, w=W*Math.sin(Math.PI*Math.min(1,k*.9+.10))**.8*(1-k*.25); pos.push(k*L,.30*k*L-droop*k*k*L+.10*Math.abs(v)*w,v*w); const l=v?.8:1.15; tint.push(.10*l,.24*l,.075*l); if (i<N&&v<1) { const a=i*3+v+1; idx.push(a,a+1,a+3,a+1,a+4,a+3); } } return surface(pos,tint,idx); }
const stemOf=()=>{ const line=[[0,-.1,0],[.03,.4,.02],[-.02,.85,.01],[.01,1.25,-.01],[0,1.5,0]], L=[[wire(line,.021,8,24),'#5f8a40']]; for (let i=0; i<7; i++) { const y=.26+i*.17; L.push([leaf(.40-.025*i,.15-.008*i,.55+.2*rnd(i)).rotateY(i*2.4).translate(0,y,0),null]); } return join(L); };
function head() {
  const L=[], petal=(l,w,curl,a,b)=>{ const pos=[], tint=[], idx=[], N=5, A=new THREE.Color(a), B=new THREE.Color(b), c=new THREE.Color(); for (let i=0; i<=N; i++) for (const v of [-1,0,1]) { const k=i/N, r=w*Math.sin(Math.PI*Math.min(1,k*.85+.15))*(1-k**6); pos.push(v*r,k*l,curl*k*k*l+.12*Math.abs(v)*r); c.copy(A).lerp(B,k).multiplyScalar(v?1:.88); tint.push(c.r,c.g,c.b); if (i<N&&v<1) { const q=i*3+v+1; idx.push(q,q+1,q+3,q+1,q+4,q+3); } } return surface(pos,tint,idx); };
  for (const [n,r,l,w,curl,z] of [[17,.088,.125,.026,-.35,-.008],[19,.085,.115,.023,.05,.006]]) for (let i=0; i<n; i++) L.push([petal(l*(.9+.25*rnd(i+n)),w,curl+.25*(rnd(i*3+n)-.5),'#e8920f','#ffd23a').translate(0,r,z).rotateZ(-i/n*tau-n),null]);
  L.push([orb(0,0,-.022,.10,.10,.035,[0,0,0],12),'#5a8a3c']);
  const d=new THREE.SphereGeometry(1,24,12), P=d.attributes.position, tint=[]; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), r=Math.hypot(x,y), a=Math.atan2(y,x), s=.75+.5*Math.sin(r*34+a*8)*Math.sin(r*34-a*13); P.setXYZ(i,x*.098,y*.098,z*.030+.004*s); const k=smooth(.55,.95,r); tint.push(mix(.075,.30,k)*s,mix(.030,.12,k)*s,mix(.012,.012,k)*s); } d.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); d.computeVertexNormals(); L.push([d,null]);
  L.push([wire([[0,0,-.02],[0,.012,-.06],[0,-.01,-.10]],.017,7,6),'#5f8a40']);
  return join(L);
}

/* ---------- de boer ----------
   Hij zit in een ligstoel en slaapt met de krant over zijn gezicht. Als het licht genoeg wordt, komt hij overeind en leest. */
const HIP=V(0,.44,-.02), cloth='#3c5078', shirt='#c25a45', skin='#d99c78';
const legs=()=>new Clay(cloth,.05).ball([0,.45,-.02],[.17,.125,.17]).limb([.09,.46,.02],[.13,.50,.42],.088,.068).limb([.13,.50,.42],[.15,.13,.60],.066,.050).limb([-.09,.46,.02],[-.12,.54,.40],.088,.068).limb([-.12,.54,.40],[-.10,.14,.44],.066,.050)
  .limb([.15,.14,.60],[.15,.07,.62],.060,.056,{ c:'#4a3226',k:.02,edge:.01 }).limb([.15,.055,.62],[.17,.05,.80],.050,.044,{ c:'#4a3226',k:.03,edge:.01 }).limb([-.10,.15,.44],[-.10,.07,.46],.060,.056,{ c:'#4a3226',k:.02,edge:.01 }).limb([-.10,.055,.46],[-.12,.05,.64],.050,.044,{ c:'#4a3226',k:.03,edge:.01 })
  .build({ cell:.024,box:[-.3,-.02,-.24,.32,.66,.9],floor:0 });
// Romp met hoofd, gezien vanuit de heup.
const torso=()=>new Clay(shirt,.06).ball([0,.06,0],[.165,.13,.135],{ c:cloth,edge:.012 }).ball([0,.27,-.005],[.172,.20,.118]).ball([0,.40,-.01],[.185,.095,.098]).ball([.165,.43,-.01],.068,{ both:true })
  .slab([0,.29,.095],[.20,.22,.05],.02,{ c:cloth,k:.015,edge:.008 }).limb([.085,.38,.105],[.10,.50,.0],.018,.018,{ c:cloth,k:.01,edge:.006,both:true }).limb([.10,.50,0],[.07,.30,-.12],.018,.018,{ c:cloth,k:.01,edge:.006,both:true })
  .limb([0,.46,-.01],[0,.56,.01],.052,.05,{ c:skin,k:.02,edge:.01 }).build({ cell:.022,box:[-.3,-.12,-.2,.3,.64,.2] });
const skull=()=>join([[new Clay(skin,.035).ball([0,.08,0],[.082,.104,.096]).ball([0,.035,.03],[.062,.06,.062]).ball([0,.075,.100],[.016,.024,.022]).ball([.083,.07,-.005],[.014,.027,.018],{ both:true })
    .ball([0,.0,.055],[.052,.045,.042],{ c:'#d9d2c6',k:.02,edge:.01 }).ball([0,.09,-.045],[.086,.085,.07],{ c:'#cfc8bd',k:.02,edge:.01 }).build({ cell:.013,box:[-.13,-.08,-.14,.13,.21,.15] }),null],
  [new THREE.LatheGeometry([[.205,.128],[.21,.134],[.15,.142],[.104,.150],[.100,.20],[.092,.245],[.06,.262],[0,.258]].map(p=>new THREE.Vector2(...p)),30),'#d8b56c'],[new THREE.LatheGeometry([[0,.132],[.10,.136],[.21,.130],[.205,.126],[0,.128]].map(p=>new THREE.Vector2(...p)),30),'#b8934e'],[new THREE.CylinderGeometry(.1025,.1055,.026,30,1,true).translate(0,.166,0),'#7a3b30']]);
const chair=()=>bake((g,{ box,rod })=>{ const W='#a77f55'; for (const s of [-1,1]) { rod(g,W,[s*.29,.02,.36],[s*.29,.62,-.02],.022); rod(g,W,[s*.29,.02,-.34],[s*.29,.60,.26],.022); box(g,W,s*.29,.62,.10,.075,.028,.62,.01); rod(g,W,[s*.24,.30,.42],[s*.24,.36,-.10],.022); rod(g,W,[s*.24,.34,-.10],[s*.24,1.18,-.50],.022); } for (const y of [0,.3,.6,.9]) { } rod(g,W,[-.24,1.16,-.49],[.24,1.16,-.49],.022); rod(g,W,[-.29,.30,.42],[.29,.30,.42],.02);
  for (let i=0; i<7; i++) { const k=i/7, b=box(g,i%2?'#e9dcc0':'#4f7f86',-.18+i*.06,.335,.16,.06,.014,.54); b.rotation.x=.115; const c=box(g,i%2?'#e9dcc0':'#4f7f86',-.18+i*.06,.735,-.29,.06,.92,.014); c.rotation.x=-.444; } });

function news(front) {
  const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=384; c.height=540; x.fillStyle='#efe9db'; x.fillRect(0,0,384,540); x.fillStyle='#2a2830'; x.textAlign='center';
  let y=24; if (front) { x.font='900 46px Georgia,serif'; x.fillText('The Evening Ray',192,52,350); x.fillRect(20,66,344,3); x.font='900 74px Georgia,serif'; x.fillText('BRIGHT',192,140,344); x.fillText('NIGHTS',192,206,344); x.fillStyle='#8d8a90'; x.fillRect(24,228,210,150); x.fillStyle='#d9d4c8'; x.beginPath(); x.moveTo(140,236); x.lineTo(104,306); x.lineTo(132,306); x.lineTo(108,370); x.lineTo(168,290); x.lineTo(138,290); x.lineTo(172,236); x.fill(); y=390; }
  x.fillStyle='#57545c'; for (let k=0; k<3; k++) for (let q=k===2&&front?232:y; q<520; q+=9) { if (!front&&q>150&&q<270&&k<2) { if (q<160&&!k) { x.fillStyle='#9b979b'; x.fillRect(24,154,218,110); x.fillStyle='#57545c'; } continue; } x.fillRect(24+k*114,q,96+10*rnd(q+k),4); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}
function farmer(parent,skin_) {
  const all=new THREE.Group(), add=(p,g,m=skin_)=>{ const q=new THREE.Mesh(g,m); q.castShadow=q.receiveShadow=true; p.add(q); return q; }; parent.add(all);
  add(all,chair()); add(all,legs()); const body=new THREE.Group(); body.position.copy(HIP); all.add(body); add(body,torso()); const top=new THREE.Group(); top.position.set(0,.55,.005); body.add(top); add(top,skull());
  const sleeve=join([[new THREE.CylinderGeometry(.046,.060,1,12,1).translate(0,.5,0),shirt]]), fore=join([[new THREE.CylinderGeometry(.030,.043,1,12,1).translate(0,.5,0),skin],[new THREE.CylinderGeometry(.050,.050,.16,12,1).translate(0,.10,0),shirt]]), elbow=join([[orb(0,0,0,.049,.049,.049),shirt]]), hand=join([[orb(0,.045,0,.036,.052,.020),skin],[orb(.030,.030,.014,.013,.032,.012,[0,0,-.5]),skin]]);
  const arms=[-1,1].map(s=>({ s,a:add(all,sleeve),b:add(all,fore),c:add(all,elbow),h:add(all,hand) }));
  const paper=new THREE.Group(); all.add(paper); const sheets=[-1,1].map(s=>{ const g=new THREE.PlaneGeometry(.35,.50,8,1).translate(s*.175,0,0), P=g.attributes.position; for (let i=0; i<P.count; i++) P.setZ(i,-.030*Math.sin(Math.abs(P.getX(i))/.35*Math.PI)); g.computeVertexNormals(); const map=news(s>0), m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({ map,emissiveMap:map,emissive:'#b9b4ff',emissiveIntensity:0,side:THREE.DoubleSide,roughness:.9 })); m.castShadow=true; paper.add(m); return m; });
  const S=V(), H=V(), E=V(), d=V(), pole=V(), up=V(0,1,0), qa=new THREE.Quaternion(), qb=new THREE.Quaternion(), e=new THREE.Euler(), pa=V(), pb=V(), one=V(1,1,1);
  const lie=(m,a,b)=>{ d.subVectors(b,a); m.scale.set(1,d.length(),1); m.position.copy(a); m.quaternion.setFromUnitVectors(up,d.normalize()); };
  return { all,pose(w,t,glow) { // w: 0 slaapt, 1 leest
    const breath=Math.sin(t*1.1)*.012; body.rotation.x=mix(-.50+breath,-.20,w); top.rotation.x=mix(-.42,.30,w); body.updateMatrix(); top.updateMatrix(); all.updateMatrixWorld();
    // De krant: op het gezicht, of open voor zich. Halverwege gaat hij met een boog mee.
    pa.set(0,.085,.128).applyMatrix4(top.matrix).applyMatrix4(body.matrix); qa.setFromEuler(e.set(-.92+breath-.10,0,0)); pb.set(0,.845+.004*Math.sin(t*.9),.40); qb.setFromEuler(e.set(-.10,.0,.02*Math.sin(t*.5)));
    paper.position.lerpVectors(pa,pb,w).add(d.set(0,.10*Math.sin(w*Math.PI),.10*Math.sin(w*Math.PI))); paper.quaternion.copy(qa).slerp(qb,w); const fold=mix(.62,.24,w); sheets[0].rotation.y=-fold; sheets[1].rotation.y=fold; for (const q of sheets) q.material.emissiveIntensity=glow; paper.updateMatrix();
    for (const { s,a,b,c,h } of arms) { S.set(s*.178,.425,-.01).applyMatrix4(body.matrix); pa.set(s*.055,.20,.165).applyMatrix4(body.matrix); pb.set(s*.325*Math.cos(fold),-.07,-.02-.31*Math.sin(fold)).applyMatrix4(paper.matrix); H.lerpVectors(pa,pb,smooth(.1,.9,w)); d.subVectors(H,S); const l=Math.min(.535,d.length()), A=.28, B=.262, x=(A*A-B*B+l*l)/(2*l), r=Math.sqrt(Math.max(0,A*A-x*x)); d.normalize(); H.copy(S).addScaledVector(d,l); pole.set(s*.75,-1,-.1); pole.addScaledVector(d,-pole.dot(d)).normalize(); E.copy(S).addScaledVector(d,x).addScaledVector(pole,r);
      lie(a,S,E); lie(b,E,H); c.position.copy(E); h.position.copy(H); h.quaternion.copy(b.quaternion); h.scale.set(s,1,1); }
  } };
}
// Een grote nachtvlinder: lijfje en vier beschilderde vleugels die langzaam slaan.
function moth(parent) {
  const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=c.height=128; const wing=(pts,a,b)=>{ const g=x.createRadialGradient(0,64,4,0,64,120); g.addColorStop(0,a); g.addColorStop(1,b); x.fillStyle=g; x.beginPath(); x.moveTo(...pts[0]); for (let i=1; i<pts.length; i+=2) x.quadraticCurveTo(...pts[i],...pts[i+1]); x.fill(); };
  wing([[0,60],[40,-6],[120,14],[112,62],[0,72]],'#f5e6c4','#c99d68'); wing([[0,64],[80,62],[84,96],[60,128],[0,78]],'#fbeed2','#d9b684'); x.strokeStyle='rgba(98,62,38,.75)'; x.lineWidth=4; for (const r of [54,92]) { x.beginPath(); x.arc(0,60,r,-1.0,1.1); x.stroke(); } x.fillStyle='#5a3524'; for (const [X,Y] of [[74,36],[50,92]]) { x.beginPath(); x.arc(X,Y,8,0,tau); x.fill(); x.fillStyle='#f7d99a'; x.beginPath(); x.arc(X,Y,3.5,0,tau); x.fill(); x.fillStyle='#5a3524'; }
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; const all=new THREE.Group(), m=new THREE.MeshStandardMaterial({ map,alphaTest:.5,side:THREE.DoubleSide,roughness:.9,emissive:'#7a5a30',emissiveMap:map,emissiveIntensity:.5 }), wings=[-1,1].map(s=>{ const w=new THREE.Mesh(new THREE.PlaneGeometry(.085,.10).translate(.0425,0,0),m); w.scale.x=s; all.add(w); return w; });
  all.add(new THREE.Mesh(new THREE.SphereGeometry(1,10,8).scale(.0085,.034,.0085),new THREE.MeshStandardMaterial({ color:'#b08a5c',roughness:.9 }))); parent.add(all);
  return { all,flap(t) { const a=.35+.75*Math.abs(Math.sin(t*5.2)); wings[0].rotation.y=a; wings[1].rotation.y=-a; } };
}

export function farmstead(parent) {
  const skin_=matte({ roughness:.86,side:THREE.DoubleSide }), all=new THREE.Group(); parent.add(all);
  const put=(p,g,x=0,y=0,z=0,m=skin_)=>{ const q=new THREE.Mesh(g,m); q.position.set(x,y,z); p.add(q); return q; };
  const land=put(all,join([[field(),null]])); land.frustumCulled=false;
  // Het erf, met bomen eromheen en rijen populieren in de verte.
  const home=new THREE.Group(), y=yard(); home.position.set(-8.6,.72,-88); home.rotation.y=.30; all.add(home); put(home,y.solid); const rotor=put(home,y.rotor,13,10.9,-1.2);
  const glass=new THREE.MeshBasicMaterial({ color:'#ffc46a' }), panes=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),glass,y.lit.length), o=new THREE.Object3D(); y.lit.forEach(([X,Y,Z,w,h],i)=>{ o.position.set(X,Y,Z); o.scale.set(w,h,1); o.updateMatrix(); panes.setMatrixAt(i,o.matrix); }); home.add(panes);
  const woods=(geos,list,o)=>grove(all,geos,list.map(([x,z,s,e=.7],i)=>[x,e,z,s,s*(.9+.25*rnd(i)),rnd(i+3)]),{ roughness:.86,...o });
  const many=(g,list)=>{ const m=new THREE.InstancedMesh(g,skin_,list.length); list.forEach(([x,z,s,e=.7],i)=>{ o.position.set(x,e,z); o.rotation.set(0,rnd(i+3)*tau,0); o.scale.set(s,s*(.9+.25*rnd(i)),s); o.updateMatrix(); m.setMatrixAt(i,o.matrix); }); m.frustumCulled=false; all.add(m); return m; };
  woods([tree(1)],[[-30,-96,2.5],[-35,-104,2.9],[-1,-101,2.4],[3.5,-106,2.8],[-19,-108,3.1],[-12,-110,2.7],[16,-92,1.7],[-52,-92,2.2],[-60,-98,2.7],[38,-104,2.5],[46,-112,3],[60,-100,2.3],[-78,-90,2.6],[-90,-104,3.2],[88,-96,2.7]],{ wide:192,high:224,turns:4 });
  woods([tree(4,1,14)],[...Array.from({ length:70 },(_,i)=>{ const z=-190-900*rnd(i+3)**1.6; return [(rnd(i*1.7)-.5)*-z*2.3,z,2.6+1.8*rnd(i+9),1.2+Math.max(0,-z-260)*.005]; })],{ wide:80,high:96,turns:3 });
  woods([poplar()],Array.from({ length:46 },(_,i)=>i<15?[26+i*4.3,-150-i*1.4,1.7,1]:[-150+(i-15)*5.6,-240-(i-15)*3.0,2.0,1.1]),{ wide:48,high:160,turns:3 });

  // Voorgrond.
  const bank=(()=>{ const pos=[], tint=[], idx=[], c=new THREE.Color(), d=new THREE.Color(), N=70, M=36; for (let j=0; j<=M; j++) for (let i=0; i<=N; i++) { const x=-9+18*i/N, z=1-15*j/M, e=Math.max((-1.25-x)*.8-Math.max(0,-z-8.6-1.1*Math.sin(x*1.3))*1.6,(x-2.0)*.8-Math.max(0,-z-6.3)*1.5)+(noise(x*.9,1,z*.9)-.5)*1.1; pos.push(x,e>0?.02+.34*(1-Math.exp(-e*1.4)):Math.max(-.5,e*.5),z); c.set('#34532e').lerp(d.set('#5b5c38'),noise(x*1.7,4,z*1.7)).lerp(d.set('#57493a'),smooth(.35,.02,e)); tint.push(c.r,c.g,c.b); if (i<N&&j<M) { const a=j*(N+1)+i, b=a+N+1; idx.push(a,a+1,b,a+1,b+1,b); } } return { g:surface(pos,tint,idx),at(x,z) { const e=Math.max((-1.25-x)*.8-Math.max(0,-z-8.6-1.1*Math.sin(x*1.3))*1.6,(x-2.0)*.8-Math.max(0,-z-6.3)*1.5)+(noise(x*.9,1,z*.9)-.5)*1.1; return e>0?.02+.34*(1-Math.exp(-e*1.4)):-1; } }; })();
  const fore=new THREE.Group(); all.add(fore); const near=new THREE.Group(), left=new THREE.Group(); fore.add(near,left);
  const dry=[], turf=put(fore,join([[bank.g,null]])); turf.receiveShadow=true;
  { // Oevergras en riet.
    const blade=(()=>{ const pos=[], tint=[], idx=[]; for (let k=0; k<5; k++) { const a=k*1.3, h=.6+.4*rnd(k), lean=.25+.3*rnd(k+3), q=pos.length/3; for (const [s,v] of [[-1,0],[1,0],[-1,.5],[1,.5],[0,1]]) { pos.push(Math.sin(a)*lean*v*v*h+Math.cos(a)*s*.02*(1-v*.6),h*v,Math.cos(a)*lean*v*v*h-Math.sin(a)*s*.02*(1-v*.6)); const l=.45+.75*v; tint.push(.13*l,.22*l,.09*l); } idx.push(q,q+1,q+2,q+1,q+3,q+2,q+2,q+3,q+4); } return join([[surface(pos,tint,idx),null]]); })(), list=[]; for (let i=0; i<5200&&list.length<900; i++) { const x=-7+13*rnd(i*1.3), z=-.5-10.5*rnd(i*2.1+4), y=bank.at(x,z); if (y>.01) list.push([x,z,(.16+.20*rnd(i))*(y<.14?1.9:1),y-.02]); }
    const m=many(blade,list); fore.add(m); m.receiveShadow=true; dry.push(m,turf); }
  put(near,jetty()).castShadow=near.children[0].receiveShadow=true;
  const man=farmer(near,skin_), [mx,mz]=jettyAt(.80,.02); man.all.position.set(mx,.45,mz); man.all.rotation.y=.16; man.all.scale.setScalar(1.12);
  // Lantaarn aan een gebogen ijzer op de steigerpaal.
  const [lx,lz]=jettyAt(.34,-.80), lamp=new THREE.Group(); lamp.position.set(lx,0,lz); near.add(lamp); put(lamp,bake((g,{ curve,disc })=>{ curve(g,'#3d4454',[[0,.55,0],[0,1.2,0],[-.02,1.62,0],[-.13,1.80,0],[-.27,1.78,0],[-.32,1.68,0]],.014); disc(g,'#3d4454',0,.64,0,.09,.04,.09,14); })).castShadow=true;
  const hang=new THREE.Group(); hang.position.set(-.32,1.69,0); lamp.add(hang); put(hang,lantern(),0,-.57,0); const flame=put(hang,new THREE.CylinderGeometry(.078,.086,.24,20,1,true),0,-.385,0,new THREE.MeshBasicMaterial({ color:'#ffb653',transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false })), core=put(hang,new THREE.SphereGeometry(1,12,10).scale(.022,.055,.022),0,-.41,0,new THREE.MeshBasicMaterial({ color:'#fff2c4' }));
  const light=new THREE.PointLight('#ffac52',5,11,1.6); light.position.set(0,-.42,.12); hang.add(light);
  const aura=new THREE.Mesh(new THREE.PlaneGeometry(1.9,1.9),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ k:{ value:1 } },vertexShader:'varying vec2 q; void main(){ q=position.xy/.95; vec4 e=modelViewMatrix*vec4(0.,0.,0.,1.); e.xy+=position.xy; e.z+=.15; gl_Position=projectionMatrix*e; }',fragmentShader:'varying vec2 q; uniform float k; void main(){ float r=max(0.,1.-length(q)); gl_FragColor=vec4(vec3(1.,.56,.20)*(r*r*.22+pow(r,5.)*.6)*k,1.); }' })); aura.position.set(0,-.40,0); aura.renderOrder=7; hang.add(aura);
  const bug=moth(lamp); dry.push(aura,bug.all);
  // Zonnebloemen links op de oever.
  const plants=[[-2.55,-8.1,1.0,.3],[-3.15,-8.6,1.12,1.4],[-2.05,-7.5,.80,2.2],[-3.75,-8.0,1.02,3.1],[-2.85,-7.2,.88,4.0],[-4.4,-8.7,1.15,5.2],[-3.45,-7.1,.95,.9],[-5.1,-7.9,1.06,2.7],[-4.2,-7.2,.9,3.6]], stems=new THREE.InstancedMesh(stemOf(),skin_,plants.length), heads=new THREE.InstancedMesh(head(),skin_,plants.length);
  for (const m of [stems,heads]) { m.frustumCulled=false; m.castShadow=m.receiveShadow=true; left.add(m); }
  plants.forEach(([x,z,s,a],i)=>{ o.position.set(x,Math.max(.1,bank.at(x,z)),z); o.rotation.set(0,a,0); o.scale.setScalar(s); o.updateMatrix(); stems.setMatrixAt(i,o.matrix); });
  let sun=-1; const nod=(w,t)=>{ // w: 0 hangt te slapen, 1 kijkt naar het licht
    const now=w*1000+(t?Math.sin(t*.6)*8:0); if (Math.abs(now-sun)<.4) return; sun=now; plants.forEach(([x,z,s,a],i)=>{ const k=clamp(w*1.5-.5*rnd(i+4)); o.position.set(x,Math.max(.1,bank.at(x,z))+1.50*s,z); o.rotation.set(mix(1.10+.25*rnd(i),-.42-.12*rnd(i+2),k)+.025*Math.sin(t*.7+i),mix(a*.25+.2,.34+.25*(rnd(i+6)-.5),k),0,'YXZ'); o.scale.setScalar(s*mix(1.12,1.32,k)); o.updateMatrix(); heads.setMatrixAt(i,o.matrix); }); heads.instanceMatrix.needsUpdate=true; };

  return { all,dry,
    update({ t,glow,read,sun:up,tempt,wide }) {
      rotor.rotation.z=-t*.55; man.pose(read,t,glow*.38); nod(up,t);
      // De mot draait om de lantaarn. Bij genoeg licht vindt hij de lucht interessanter.
      const a=t*1.15+1.2, r=.24+.05*Math.sin(t*.7), high=tempt; bug.all.position.set(-.32+Math.sin(a)*r*(1+2*high)-.5*high,1.32+.10*Math.sin(t*1.7)+1.15*high,Math.cos(a)*r*(1+high)+.10); bug.all.rotation.set(-.5,.5*Math.sin(a*.5),-.35*Math.cos(a),'YXZ'); bug.all.scale.setScalar(1.75); bug.flap(t);
      hang.rotation.z=.03*Math.sin(t*.8); light.intensity=mix(5.2,3.2,glow); aura.material.uniforms.k.value=mix(1,.5,glow); glass.color.set('#ffc46a').multiplyScalar(mix(1,.85,glow));
      // Smal beeld: de voorgrond schuift naar elkaar toe.
      left.position.x=mix(1.35,0,wide); near.position.x=mix(-1.22,0,wide); home.position.x=mix(-5.2,-8.6,wide);
    } };
}
