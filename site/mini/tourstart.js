/* De start van een wielerkoers in 1903: renners schrijlings op hun stalen fiets, rij na rij over de landweg tussen de populieren. Elke renner is er één.
   Vooraan staan uitgewerkte mannen, verder weg dezelfde mannen met minder punten. */
import * as THREE from 'three';
import { Clay, join, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blotGeo, blotMaterial } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';
import { mood, ground } from './growth.js';
import { farGlow } from './backdrop.js';
import { Body, frame } from './anatomy.js';
import { person } from './tailor.js';

const NEAR=12, EXACT=130, MOST=225, ROW=5, WHEEL=.345;
const bike=color=>bake((g,{ mesh,rod,curve,ring,box,ball,disc })=>{
  const steel='#b9bcc4', s=(m,k=.7)=>shine(m,k);
  for (const z of [-.56,.53]) {
    mesh(g,new THREE.TorusGeometry(WHEEL-.018,.0215,6,30).rotateY(Math.PI/2),'#cbbf9f',0,WHEEL,z); s(mesh(g,new THREE.TorusGeometry(WHEEL-.045,.009,4,30).rotateY(Math.PI/2),'#c9a878',0,WHEEL,z),.4);
    for (let i=0;i<12;i++) { const a=i/12*tau, m=mesh(g,new THREE.CylinderGeometry(.0024,.0024,.3,3,1,true),steel,.006*(i%2?1:-1),WHEEL+Math.cos(a)*.15,z+Math.sin(a)*.15); m.rotation.x=a; }
    s(rod(g,steel,[-.05,WHEEL,z],[.05,WHEEL,z],.016));
  }
  const bb=[0,.28,-.06], seat=[0,.84,-.23], head=[0,.86,.36], low=[0,.74,.385], T=(a,b,r=.0155)=>s(rod(g,color,a,b,r),.55);
  T(bb,seat); T(seat,head); T(bb,low,.017); T([0,.92,.35],low,.02);
  for (const x of [-.045,.045]) { T([x*.8,.28,-.06],[x,WHEEL,-.56],.01); T([x*.5,.82,-.225],[x,WHEEL,-.56],.0085); T([x,.72,.395],[x,WHEEL,.53],.0115); }
  s(rod(g,steel,seat,[0,.915,-.25],.012)); s(rod(g,steel,[0,.92,.35],[0,.985,.34],.012));
  // Zadel van leer, laag stuur met kurken handvatten.
  s(ball(g,'#6d4327',0,.935,-.3,.072,.028,.09),.5); s(ball(g,'#6d4327',0,.935,-.19,.026,.022,.1),.5);
  s(curve(g,steel,[[-.235,.93,.31],[-.25,.96,.42],[-.2,.985,.45],[0,.985,.38],[.2,.985,.45],[.25,.96,.42],[.235,.93,.31]],.011)); for (const x of [-1,1]) rod(g,'#c79f6b',[x*.236,.93,.3],[x*.249,.955,.4],.018);
  s(mesh(g,new THREE.TorusGeometry(.088,.008,6,28).rotateY(Math.PI/2),steel,-.05,.28,-.06)); for (let i=0;i<5;i++) { const a=i/5*tau; rod(g,steel,[-.05,.28,-.06],[-.05,.28+Math.cos(a)*.085,-.06+Math.sin(a)*.085],.006); }
  rod(g,'#4a4038',[-.05,.367,-.06],[-.05,WHEEL+.035,-.56],.0045); rod(g,'#4a4038',[-.05,.193,-.06],[-.05,WHEEL-.035,-.56],.0045);
  s(rod(g,steel,[-.075,.28,-.06],[-.09,.305,.1],.009)); s(rod(g,steel,[.06,.28,-.06],[.085,.255,-.22],.009)); box(g,'#3a342f',-.135,.31,.1,.09,.018,.06,.006); box(g,'#3a342f',.125,.255,-.22,.09,.018,.06,.006);
});
// Ver weg: alleen wielen, frame en stuur.
const farBike=color=>{ const L=[], tube=(a,b,r,c=color)=>{ const p=V(...a), q=V(...b), d=q.clone().sub(p), g=new THREE.CylinderGeometry(r,r,d.length(),4,1,true); g.applyMatrix4(new THREE.Matrix4().compose(p.add(q).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1))); L.push([g,c]); };
  for (const z of [-.56,.53]) { L.push([new THREE.TorusGeometry(WHEEL-.018,.024,4,16).rotateY(Math.PI/2).translate(0,WHEEL,z),'#cbbf9f']); }
  for (const [a,b,r] of [[[0,.28,-.06],[0,.84,-.23],.017],[[0,.84,-.23],[0,.86,.36],.017],[[0,.28,-.06],[0,.74,.385],.019],[[0,.92,.35],[0,WHEEL,.53],.02],[[0,.28,-.06],[0,WHEEL,-.56],.017],[[0,.84,-.23],[0,WHEEL,-.56],.014]]) tube(a,b,r);
  tube([-.24,.95,.42],[.24,.95,.42],.014,'#b9bcc4'); return join(L); };
const POSE={
  P:frame([0,.965,-.05],[0,1,.12],[0,-.12,1]), T:frame([0,1.262,.03],[0,1,.3],[0,-.3,1]), H:[0,1.63,.17], look:[0,1,.1], face:[0,0,1],
  legs:[{ knee:[.165,.505,.03],ankle:[.25,.087,-.03],front:[.2,0,1] },{ knee:[-.15,.7,.29],ankle:[-.135,.405,.05],front:[-.06,0,1] }],
  arms:[{ elbow:[.315,1.17,.16],wrist:[.258,1.02,.36],front:[.1,0,1],down:[-.1,-.5,.8],palm:[-.35,-.8,-.4],hand:{ curl:[.72,.75,.78,.8],thumb:[.5,.3] } },
    { elbow:[-.315,1.17,.16],wrist:[-.258,1.02,.36],front:[-.1,0,1],down:[.1,-.5,.8],palm:[.35,-.8,-.4],hand:{ curl:[.72,.75,.78,.8],thumb:[.5,.3] } }],
};
const LOOKS=[
  { coat:'#efe3c8',pants:'#3d4256',socks:'#2f3244',cap:'#efe6d2',hair:'#3a2519',skin:'#dca582',bike:'#23262e',tash:1 },
  { coat:'#2f4f7f',pants:'#57493f',socks:'#e9dcc0',cap:'#6e5a45',hair:'#6b4326',skin:'#e2b08d',bike:'#5a1f22',tash:1 },
  { coat:'#9c3a35',pants:'#34303c',socks:'#6d6a72',cap:'#34303c',hair:'#241915',skin:'#c98f68',bike:'#1f3b33',tash:1 },
  { coat:'#5f7a5d',pants:'#6b5a44',socks:'#3a3833',cap:'#c9b48d',hair:'#8d6a42',skin:'#e4b798',bike:'#2b2f45',tash:0 },
];
// Eén keer geboetseerd in lichte stof; daarna krijgt elke man zijn eigen kleuren. Elk deel onthoudt bij welk kledingstuk het hoort.
const SKIN='#e0b08c', HAIR='#7a5a40';
function model(q) {
  const p=person({ pose:POSE,kind:'sweater',coat:'#ffffff',pants:'#ffffff',under:.02,shoes:'#2c211c',skin:SKIN,hair:HAIR,style:'crop',rough:q,smile:.2 }), cell=.0125*q, far=q>2, L=[], add=(part,[g,c,x])=>L.push({ part,g,c,x });
  // Ver weg volstaan bolletjes voor handen en schoenen, en blijven ogen en vingers weg.
  if (far) { for (const l of POSE.legs) add(null,[new THREE.SphereGeometry(1,7,5).scale(.045,.05,.13).translate(l.ankle[0],l.ankle[1]-.035,l.ankle[2]+.05),'#2c211c']); for (const a of POSE.arms) add('skin',[new THREE.SphereGeometry(.052,7,5).translate(a.wrist[0],a.wrist[1]-.03,a.wrist[2]+.05),SKIN]); }
  p.body.forEach((e,i)=>!(far&&(e[1]||i===12||i===13||i===p.body.length-1))&&add(i===0||i===p.body.length-1?'coat':i===1?'gone':e[1]?null:'skin',e));
  // Wijde kniebroek met een bandje onder de knie, daaronder wollen kousen.
  const w=new Body('#ffffff',.04), H=POSE.P; w.ball(H.p(0,-.01,0),[.165,.125,.12],{ rot:H.rot() }).ball(H.p(0,-.08,-.05),[.145,.09,.09],{ rot:H.rot() });
  POSE.legs.forEach((l,i)=>{ const s=i?-1:1, hip=H.p(s*.085,-.05,0), low=l.knee.map((v,j)=>v+(l.ankle[j]-v)*.24), mid=l.knee.map((v,j)=>v+(l.ankle[j]-v)*.1); w.limb(hip,l.knee,.1,.088).limb(l.knee,mid,.088,.08,{ k:.03 }).limb(mid,low,.074,.056,{ k:.012 }); });
  w.rough((x,y,z)=>.005*Math.sin(y*58+x*40+z*25+3*noise(x*11,y*8,z*11))*(y<.86?1:.3)+.006*(noise(x*12,y*6,z*12)-.5));
  add('pants',[w.build({ cell,box:[-.3,.36,-.24,.32,1.1,.46],shade:.9 }),null]);
  const tube=(part,p,q,r0,r1,c='#ffffff')=>{ const A=V(...p), B=V(...q), d=B.clone().sub(A), g=new THREE.CylinderGeometry(r1,r0,d.length(),far?6:14,1,true); add(part,[g.applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1))),c]); };
  POSE.legs.forEach(l=>{ const [x,y,z]=l.ankle, at=k=>l.ankle.map((v,i)=>v+(l.knee[i]-v)*k); tube('socks',at(.95),at(.62),.05,.052); tube('socks',at(.62),at(.3),.052,.038); tube('socks',at(.3),[x,y-.015,z+.004],.038,.034); });
  // Reserveband schuin om de borst.
  const band=[]; for (let i=0;i<22;i++) { const a=i/22*tau, c=Math.cos(a), s=Math.sin(a), up=c*.235; band.push(V(-.155*c+.02,1.25+up+(s>0?0:.03),.02+up*.27+s*.168)); }
  add(null,[new THREE.TubeGeometry(new THREE.CatmullRomCurve3(band,true),q>1.8?26:54,.0175,q>1.8?5:8,true),'#b9a985',{ gloss:.1 }]);
  const M=p.at.matrix(), top=(part,e)=>add(part,[e[0].applyMatrix4(M),e[1],e[2]]), cap=new Body('#ffffff',.02);
  p.head.forEach((e,i)=>!(far&&i>1&&i<p.head.length-1)&&top(i<2||e[1]===SKIN?'skin':i===p.head.length-1||e[1]===HAIR?'hair':null,e));
  if (far) { top('cap',[new THREE.SphereGeometry(1,8,6).scale(.095,.045,.115).translate(0,.09,0),'#ffffff']); return L; }
  cap.ball([0,.088,-.012],[.096,.036,.112],{ rot:[.1,0,.05] }).ball([0,.068,-.01],[.083,.03,.099]).ball([0,.066,.094],[.062,.011,.048],{ rot:[.32,0,0],k:.012 }).ball([0,.121,-.012],.011,{ k:.01 }).rough((x,y,z)=>.0016*Math.sin(Math.atan2(x,z)*8));
  top('cap',[cap.build({ cell:.0085*Math.max(1,q*.9),box:[-.12,.02,-.15,.12,.15,.17],shade:.6 }),null]);
  const m=new Clay('#ffffff',.004); for (const s of [-1,1]) m.tube([[.002,-.045,.103],[.014,-.049,.1],[.028,-.052,.09],[.041,-.047,.079],[.047,-.037,.074]].map(([x,y,z])=>[s*x,y,z]),[.0065,.0095,.008,.005,.002]);
  top('tash',[m.build({ cell:.0045*q*(far?1.3:1),box:[-.07,-.075,.05,.07,-.02,.125],shade:.4 }),null]);
  return L;
}
function dress(L,o,wheels) {
  const from={ skin:new THREE.Color(SKIN),hair:new THREE.Color(HAIR) }, tone=(part,a)=>{ const c=new THREE.Color(o[part==='tash'?'hair':part]), f=from[part]; return f?[c.r/f.r*a[0],c.g/f.g*a[1],c.b/f.b*a[2]]:[c.r*a[0],c.g*a[1],c.b*a[2]]; };
  return join([...L.filter(e=>e.part!=='gone'&&(e.part!=='tash'||o.tash)).map(({ part,g,c,x })=>{
    if (!part) return [g,c,x]; if (c) return [g,tone(part,new THREE.Color(c).toArray()),x];
    const q=g.clone(), K=q.attributes.color; for (let i=0;i<K.count;i++) K.setXYZ(i,...tone(part,[K.getX(i),K.getY(i),K.getZ(i)])); return [q,null,x];
  }),[wheels(o.bike),null]]);
}
const poplar=seed=>{
  const c=new Clay('#4f8f55',.3); for (let i=0;i<9;i++) { const u=i/8, r=.62*Math.sin(Math.PI*(.12+.86*u)**.8)**.8+.08; c.ball([.12*Math.sin(i*2.3+seed),1.5+u*6.3,.12*Math.cos(i*1.7+seed)],[r,.8,r],{ c:i%2?'#4a8a52':'#5fa05c' }); }
  c.rough((x,y,z)=>.3*(noise(x*2.4+seed,y*1.5,z*2.4)-.4)); return join([[c.build({ cell:.27,box:[-1.35,.4,-1.3,1.35,8.9,1.35],shade:1 })],[new THREE.CylinderGeometry(.09,.14,1.7,7).translate(0,.8,0),'#8d7a66']]);
};
// Het café aan de weg: pleister, luiken, een dak met pannen en een bankje.
const cafe=()=>bake((g,{ box,plate,rod,group,disc })=>{
  box(g,'#ead9b7',0,1.65,0,5.6,3.3,4,.03); box(g,'#b79f82',0,.22,0,5.7,.44,4.1,.03);
  const roof=(z,t)=>{ const m=box(g,'#a5533c',0,4.12,z,6.1,.14,2.75,.03); m.rotation.x=t; for (let i=0;i<13;i++) { const q=box(g,i%2?'#b5614a':'#99492f',-2.9+i*.483,4.2,z,.2,.1,2.75,.05); q.rotation.x=t; } }; roof(1.12,.62); roof(-1.12,-.62);
  for (const x of [-2.78,2.78]) plate(g,'#ead9b7',[[-2,0],[0,1.55],[2,0]],.06,0).position.set(x,3.28,0),g.children.at(-1).rotation.y=Math.PI/2;
  box(g,'#a5533c',1.9,5.0,-.3,.5,1.3,.6,.03); box(g,'#8c4331',1.9,5.68,-.3,.6,.12,.7,.03);
  const win=(x,y,z,ry)=>{ const w=group(g,x,y,z); w.rotation.y=ry; box(w,'#f6eedd',0,0,.02,.86,1.12,.07,.01); shine(box(w,'#5a7f9b',0,0,.05,.7,.96,.04,.005),.9); box(w,'#f6eedd',0,0,.08,.05,.96,.03); box(w,'#f6eedd',0,.12,.08,.7,.05,.03); for (const s of [-1,1]) { box(w,'#3f7f86',s*.7,0,.05,.46,1.12,.06,.01); for (let i=0;i<6;i++) box(w,'#6aa6a8',s*.7,-.42+i*.168,.09,.36,.05,.02); } };
  for (const x of [-1.8,1.8]) win(x,1.75,2,0); win(2.8,1.75,.8,Math.PI/2); win(2.8,1.75,-1.0,Math.PI/2);
  box(g,'#6b4632',0,1.1,2,1.02,2.2,.1,.02); shine(box(g,'#6f94ab',0,1.45,2.06,.7,1.1,.04),.9);
  // Zonnescherm in brede banen.
  for (let i=0;i<9;i++) { const m=box(g,i%2?'#f4e8d2':'#b8443c',-1.2+i*.3,2.55,2.55,.3,.04,1.15,.0); m.rotation.x=.38; box(g,i%2?'#f4e8d2':'#b8443c',-1.2+i*.3,2.25,3.09,.3,.2,.03); }
});

let shapes;
export function tour(root,kit) {
  mood(root,{ sky:1.35,key:3.2,rim:2,skyColor:'#e9f3ff',groundColor:'#8f8f78',keyColor:'#ffe9c4',from:[-7,8,7] });
  shapes??={ near:[model(1.5)].flatMap(m=>LOOKS.map(o=>dress(m,o,bike))),far:[model(4)].flatMap(m=>LOOKS.map(o=>dress(m,o,farBike))),trees:[poplar(1),poplar(5)],cafe:cafe() };
  const { group,mesh,batch }=kit, skin=matte({ roughness:.8 }), glow=farGlow(root), world=group(root,0,-1.55,0), scene=root.parent;
  scene.fog=new THREE.Fog(scene.background,26,125);
  const clock={ value:0 }, leafy=matte({ roughness:.9 },{ key:'populier',uniforms:{ clock },head:'uniform float clock;\n',body:'float gust=instanceMatrix[3].z*.21+instanceMatrix[3].x; transformed.x+=.018*position.y*sin(clock*.9+gust)*smoothstep(1.,8.,position.y);' });
  const c=new THREE.Color(), dust=new THREE.Color('#e2cfa6'), track=new THREE.Color('#cdb487'), grass=new THREE.Color('#86b065'), deep=new THREE.Color('#5f934f'), HALF=3.5;
  ground(world,{ rx:46,rz:105,fade:.45,rings:110,sides:120,height:(x,z)=>Math.abs(x)<HALF?0:.03+.1*noise(x*.8,1,z*.5)*Math.min(1,Math.abs(x)-HALF),color:(x,z)=>{ const e=Math.abs(x)+.5*(noise(x*.9,3,z*.35)-.5), k=THREE.MathUtils.smoothstep(e,HALF-.3,HALF+.5), rut=Math.exp(-(((Math.abs(x)-1.2)/.35)**2)); return c.copy(dust).lerp(track,.45*rut+.3*noise(x*1.7,2,z*.8)).lerp(deep.clone().lerp(grass,noise(x*.5,4,z*.4)),k); } });
  const line=mesh(world,new THREE.PlaneGeometry(HALF*2-.35,.16).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ color:'#fffdf2',transparent:true,opacity:.92 }),0,.012,.92); line.renderOrder=1;
  const rows=[]; for (let i=0;i<24;i++) for (const s of [-1,1]) rows.push([s*(5.2+.3*rnd(i*3+s)),-3.5-i*4.6-(s>0?1.6:0),i,s]);
  shapes.trees.forEach((g,k)=>{ const list=rows.filter((r,i)=>i%2===k&&!(r[3]<0&&r[2]<2)); batch(world,g,leafy,list.length).update(list.length,(o,i)=>{ const [x,z,j]=list[i]; o.position.set(x,0,z); o.rotation.y=j*1.9; o.scale.setScalar(.85+.25*rnd(j*7+k)); }); });
  const inn=mesh(world,shapes.cafe,skin,-6.9,0,-4.6); inn.rotation.y=.42; inn.scale.setScalar(.92);
  const shade=batch(world,blotGeo(),blotMaterial('#4a3a24',.42),MOST+rows.length), close=shapes.near.map(g=>batch(world,g,skin,NEAR)), away=shapes.far.map(g=>batch(world,g,skin,MOST));
  // Eerst de plek midden aan de streep, dan naar buiten en dan de volgende rij.
  const at=i=>{ const row=Math.floor(i/ROW), k=i%ROW, side=k%2?1:-1, lane=side*Math.ceil(k/2); return [lane*1.17+(row%2?.38:-.08)+.16*(rnd(i*3)-.5),-row*2.25-.35*rnd(i*5)-.0*k]; };
  const spots=Array.from({ length:MOST },(_,i)=>[...at(i),i]), tints=['#ffffff','#f0e6da','#dfe6f2','#fff2dc'];
  let want=3, now=3, first=true;
  const kind=i=>[0,1,2,3,1,0,3,2][(i+Math.floor(i/8))%8];
  function lay(n,t) {
    const m=Math.ceil(n), size=i=>i===m-1?Math.max(.02,1-(m-n)):1, pose=(o,[x,z,i],live)=>{ o.position.set(x,0,z+(1-size(i))*-1.2); o.rotation.set(0,.1*(rnd(i*11)-.5),live?.012*Math.sin(t*(.8+.4*rnd(i))+i*2):0); o.scale.setScalar((.96+.08*rnd(i*13))*size(i)); return i<8?'#ffffff':tints[i%4]; };
    const show=(list,parts,live)=>parts.forEach((b,k)=>{ const own=list.filter(s=>kind(s[2])%parts.length===k); b.update(own.length,(o,i)=>pose(o,own[i],live)); });
    show(spots.slice(0,Math.min(m,NEAR)),close,true); if (m!==lay.last) { show(spots.slice(NEAR,Math.max(NEAR,m)),away,false); }
    shade.update(m+rows.length,(o,i)=>{ if (i<m) { const [x,z]=spots[i]; o.position.set(x+.12,.02,z-.05); o.scale.set(.42*size(i),1,1.0*size(i)); } else { const [x,z]=rows[i-m]; o.position.set(x+.6,.05,z-.4); o.scale.set(1.9,1,1.5); } });
    lay.last=now===want?m:-1;
  }
  return {
    height:6.2,width:5.6,dir:[2.3,2.5,9],look:[-.02,.2,-1.7],halo:'#a9d4ff',
    set(n) { want=n?tamed(n,EXACT,MOST):3; if (!n&&first) now=want; },
    update(t,dt) { glow(); clock.value=t; now+=(want-now)*(first?1:glide(dt,7)); if (Math.abs(want-now)<.01) now=want; lay(now,t); first=false; },
  };
}
