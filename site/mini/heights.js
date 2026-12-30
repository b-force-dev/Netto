// Drie hoogtes, elk in een eigen scène. De maat blijkt uit wat het onderwerp aanraakt.
import * as THREE from 'three';
import { V, rnd, calm, clamp } from '../worlds.js';
import { Clay, join, orb, noise } from '../clay.js';
import { landmark } from '../landmarks.js';
import { matte, blot } from '../studio.js';
import { figure } from './people.js';
import { ground, mood } from './growth.js';
import { guests } from './guests.js';
import { home, lighthouse } from './liberty.js';
import { tau } from './kit.js';

// Het getal glijdt op een verhoudingsschaal, zodat klein en groot even rustig bewegen.
function glide(start) {
  let want=start, now=start, first=true;
  return { set(n) { want=n||start; if (calm()||first) now=want; first=false; },
    step(dt) { now=dt?now*Math.pow(want/now,1-Math.exp(-dt*7)):want; return now; } };
}
const both=(a,b)=>(a**3+b**3)**(1/3);
// Boven de vijfentwintig meter drijven er wolken langs. Hoe hoger het getal, hoe lager ze hangen.
function skyline(root,kit,color) {
  const layer=kit.group(root,0,0,1.3);
  const move=kit.clouds(layer,color,[[-1.9,.35,.2,.62],[1.9,-.2,.4,.75],[.35,-.75,.9,.5],[-3.3,-.5,-.5,.6],[3.3,.5,-.6,.55]]);
  let on=0;
  return (n,t,k)=>{
    on+=((n>2500?1:0)-on)*k; layer.visible=on>.02;
    layer.scale.setScalar(Math.max(.01,on));
    layer.position.y=2.6-5.1*clamp(Math.log10(Math.max(1,n/2500))/1.6);
    move(t);
  };
}
const boxOf=geo=>{ geo.computeBoundingBox(); return geo.boundingBox; };

/* ---------- 1. de langste man bij de basketbalring ---------- */
function hoop(parent,kit) { // in centimeters, de ring hangt op 305
  const { group,box,rod,disc,mesh,curve,solid }=kit, g=group(parent);
  box(g,'#2f3d73',0,8,-150,90,16,90,5); rod(g,'#3d4f91',[0,8,-150],[0,300,-150],8);
  rod(g,'#3d4f91',[0,296,-150],[0,345,-62],7); rod(g,'#3d4f91',[0,250,-150],[0,318,-62],5);
  box(g,'#f7f9ff',0,352,-56,180,106,5,3); 
  for (const [x,y,w,h] of [[0,403,180,5],[0,301,180,5],[-88,352,5,106],[88,352,5,106],[0,372,60,5],[0,328,60,5],[-28,350,5,46],[28,350,5,46]]) box(g,'#e4524a',x,y,-52.5,w,h,3);
  box(g,'#ff7a2e',0,305,-46,22,12,12,2);
  solid(g);
  const ring=mesh(g,new THREE.TorusGeometry(24,1.9,10,40).rotateX(Math.PI/2),'#ff7a2e',0,305,-16);
  const net=group(g,0,305,-16);
  for (let i=0; i<12; i++) for (const s of [-1,1]) {
    const at=(k,y,r)=>[Math.sin(tau*k/12)*r,y,Math.cos(tau*k/12)*r];
    curve(net,'#f4f6ff',[at(i,-1,24),at(i+s*.5,-15,19),at(i+s,-28,15),at(i+s*1.5,-42,14)],.75);
  }
  solid(net);
  return { g,net,ring };
}
function basketball() {
  const lines=[[Math.PI/2,0],[0,0],[0,Math.PI/2]].map(([x,y])=>[new THREE.TorusGeometry(1,.028,6,40).rotateX(x).rotateY(y),'#3b1d1d']);
  return join([[new THREE.SphereGeometry(1,28,20),'#f0792c'],...lines]);
}
function height(root,kit) {
  const { group,mesh }=kit;
  mood(root,{sky:1.5,key:3,rim:2.6,from:[-6,9,7]});
  const floor=group(root,0,-3.35,0), clay=new THREE.Color('#1c63b5'), deep=new THREE.Color('#134a94'), tone=new THREE.Color();
  ground(floor,{rx:8,rz:5.5,fade:.6,color:(x,z)=>tone.copy(deep).lerp(clay,noise(x*.9,3,z*.9))});
  const world=group(floor), lines=group(world);
  kit.curve(lines,'#e8f2ff',Array.from({length:33},(_,i)=>{ const a=i/32*Math.PI; return [Math.cos(a)*300,1.5,-60+Math.sin(a)*330]; }),4);
  const { net }=hoop(world,kit);
  // De man staat rechtop; zijn rechterarm is los en wijst altijd naar de ring.
  const man=group(world), skin='#efc3a2', shirt='#fff3e2'; // Robert Wadlow liep in nette kleren
  const geo=figure({
    hip:[0,.5,0],chest:[0,.735,0],neck:[0,.845,0],face:[0,.932,.008],big:.86,turn:[-.12,.55,0],belly:.86,thick:.84,
    arms:[null,[[-.15,.62,.01],[-.14,.47,.05]]],legs:[[[.05,.285,.016],[.062,.05,.0]],[[-.045,.285,.012],[-.06,.05,-.02]]],toes:[[.4,1],[-.3,1]],
    coat:'#d2563c',sleeve:shirt,trousers:'#4a2f45',shoe:'#2c1a1c',skin,hands:skin,style:'short',hair:'#5a3a28',cell:.0115,
    extra:c=>c.paint([0,.775,.085],[.026,.066,.05],shirt,{soft:.15}).paint([0,.745,.095],[.009,.07,.05],'#ffc83a',{soft:.15}),
  });
  const size=boxOf(geo).max.y;
  mesh(man,geo,matte()).scale.setScalar(1/size);
  const arm=group(man), REACH=.42, joint=[.092/size,.783/size,0];
  const limb=new Clay(skin,.02).limb([0,0,0],[0,.18,.0],.038,.034,{c:shirt}).limb([0,.18,0],[0,.325,.0],.034,.029,{c:shirt,edge:.004}).limb([0,.33,0],[0,.36,.0],.023,.022).ball([0,.385,.004],[.024,.034,.017],{k:.02});
  for (let i=0; i<4; i++) limb.limb([(i-1.5)*.012,.405,.006],[(i-1.5)*.021,.446,.016],.0078,.0068,{k:.006});
  limb.limb([-.02,.38,.01],[-.042,.408,.02],.0085,.0075,{k:.008}).ball([0,.015,0],[.046,.05,.046],{c:shirt,edge:.004,k:.012});
  mesh(arm,limb.build({cell:.0095,box:[-.09,-.06,-.07,.09,.47,.07],shade:.7}),matte()).scale.setScalar(1/size);
  arm.position.set(...joint);
  const ball=mesh(world,basketball(),matte({roughness:.6}));
  const spot=blot(world,1,1,'#07204f',.5,.4);
  // Pas boven de vijftien meter komt er een stad om zijn voeten heen.
  const town=group(world), paints=['#9fc7f2','#d7e8fb','#7faee2','#f3d9a8','#b8d6f5'];
  const blocks=kit.batch(town,new THREE.BoxGeometry(1,1,1).translate(0,.5,0),'#ffffff',90);
  blocks.update(90,(o,i)=>{
    const row=Math.floor(i/15), tall=500+2100*rnd(i)**2+row*260;
    o.position.set((i%15-7+(row%2)*.5)*1050,0,-1500-row*1250);
    o.scale.set(620+300*rnd(i+5),tall,620+300*rnd(i+9));
    return paints[i%5];
  });
  const puff=kit.clouds(root,'#dcecff',[[-3.5,2.2,-3.4,.7],[3.7,1.2,-4,.8]]), mist=skyline(root,kit,'#ffffff');
  const tall=glide(178), from=V(), to=V(), up=V(0,1,0), dir=V();
  let some=0, crowd=0;
  return {
    height:7.4,width:5.6,dir:[1.5,.9,10],look:[0,.05,0],halo:'#7fd0ff',
    set(n) { some=n; tall.set(n); },
    update(t,dt) {
      const n=tall.step(dt), k=dt?1-Math.exp(-dt*6):1, whole=both(n*1.06,405), fit=6.7/whole;
      world.scale.setScalar(fit);
      const side=.29*n;
      world.position.x=(-20+side*.35)*fit;
      man.position.set(-side,0,24-.02*n); man.scale.setScalar(n);
      man.rotation.y=.42+.03*Math.sin(t*.6);
      man.updateMatrix();
      from.set(...joint).applyMatrix4(man.matrix);
      // Boven de ring als het kan, anders zo dicht mogelijk erbij.
      const r=clamp(n*.075,3.5,13), grip=n*REACH/size;
      to.set(0,n*1.24>322?322:305,-16);
      dir.copy(to).sub(from);
      const far=dir.length(); dir.normalize();
      arm.quaternion.setFromUnitVectors(up,dir.clone().applyAxisAngle(up,-man.rotation.y));
      arm.scale.setScalar(clamp(far/grip,.62,1));
      ball.scale.setScalar(r);
      ball.position.copy(from).addScaledVector(dir,Math.min(far,grip)+r*.2);
      ball.rotation.y=t*.8;
      net.scale.y=1+.05*Math.sin(t*1.7);
      spot.scale.set(n*.24,1,n*.17); spot.position.x=man.position.x; spot.position.z=man.position.z;
      crowd+=((some>1500?1:0)-crowd)*k; town.visible=crowd>.02; town.scale.y=Math.max(.01,crowd);
      town.position.x=-side;
      lines.visible=n<4000;
      puff(t); mist(some?n:0,t,k);
    },
  };
}

/* ---------- 2. hoogspringen ---------- */
function highJump(root,kit) {
  const { group,mesh,box,rod,disc,solid }=kit;
  mood(root,{sky:1.5,key:3,rim:2.4,from:[-3,9,8]});
  const floor=group(root,0,-3.3,0), track=new THREE.Color('#d2603f'), dust=new THREE.Color('#b04a35'), tone=new THREE.Color();
  ground(floor,{rx:8.5,rz:5.5,fade:.6,color:(x,z)=>tone.copy(dust).lerp(track,noise(x*1.1,3,z*1.1))});
  // De lat loopt schuin de diepte in, zodat de springer dwars door het beeld gaat.
  const world=group(floor); world.rotation.y=2.2;
  const mat=group(world);
  for (let i=0; i<2; i++) {
    box(mat,i?'#3f8df0':'#2456b8',0,17.5+35*i,176,400,34,250,8);
    box(mat,'#ffd34a',0,17.5+35*i,50,398,9,3);
  }
  solid(mat);
  const posts=[-1,1].map(s=>{
    const g=group(world,s*205,0,0);
    box(g,'#23345f',0,5,0,50,10,70,4); solid(g);
    return { g,pole:mesh(g,new THREE.CylinderGeometry(4.2,4.2,1,14).translate(0,.5,0),'#f4f7ff'),rest:box(g,'#ffd34a',-s*4,0,0,16,5,9,1) };
  });
  const bar=group(world);
  const stripes=group(bar);
  for (let i=0; i<11; i++) rod(stripes,i%2?'#fff7ea':'#ff4f3f',[-201+i*36.6,0,0],[-201+(i+1)*36.6,0,0],2.6);
  solid(stripes);
  // Achterover, met de heupen precies boven de lat.
  const flying=figure({
    hip:[0,.5,0],chest:[0,.475,.235],neck:[0,.425,.335],face:[0,.375,.42],turn:[-2.0,Math.PI,0],
    arms:[[[.2,.4,.33],[.23,.27,.42]],[[-.2,.47,.13],[-.21,.44,-.03]]],
    legs:[[[.075,.5,-.215],[.08,.285,-.3]],[[-.075,.52,-.215],[-.08,.31,-.32]]],toes:[[.05,-1],[-.05,-1]],
    coat:'#ffd23f',sleeve:'#9a5b3f',trousers:'#9a5b3f',shoe:'#ff5a4a',skin:'#9a5b3f',hair:'#20161c',style:'short',
    box:[-.32,.18,-.46,.32,.66,.56],
    extra:c=>c.paint([0,.5,-.02],[.16,.12,.1],'#2b8f86',{soft:.12}),
  });
  const jumper=group(world), body=mesh(jumper,flying,matte());
  body.position.set(0,-.385,0);
  const tail=group(world), under=group(world);
  const below=guests(under,kit,[
    { upto:950, cm:1, make:()=>orb(0,.5,0,.001), at:[0,0,0] },
    { upto:5200, cm:900, make:home, at:[0,0,0], y:-.7 },
    { upto:34000, cm:4500, make:lighthouse, at:[0,0,0] },
    { upto:84000, cm:33000, make:()=>landmark('eiffel'), at:[0,0,0], y:.2 },
    { upto:1e9, cm:82800, make:()=>landmark('burj'), at:[0,0,0], y:.2 },
  ]);
  const puff=kit.clouds(root,'#bfe9f5',[[-3.9,1.9,-3.6,.75],[3.6,2.7,-3.8,.6],[3.9,-.1,-4,.5]]);
  const shade=blot(world,1,1,'#3d0f1c',.45,.6);
  const tall=glide(120), mist=skyline(root,kit,'#e6fbff');
  return {
    height:7.4,width:7.2,dir:[.4,1.5,10],look:[0,.0,0],halo:'#8fe6f2',
    set(n) { below.set(n); under.visible=n>950; tall.set(n); },
    update(t,dt) {
      const n=tall.step(dt), k=dt?1-Math.exp(-dt*7):1;
      // Bij heel hoge gokken blijft de springer nog net zichtbaar.
      const whole=n+62, fit=6.8/both(whole,175), man=Math.max(190,.95/fit);
      world.scale.setScalar(fit);
      const wide=Math.max(1,man/190*.8), beam=Math.max(1,.018/fit/2.6);
      for (const [i,{ g,pole,rest }] of posts.entries()) {
        g.position.x=(i?1:-1)*205*wide;
        g.scale.set(wide,1,wide); pole.scale.set(1,n+14,1); rest.position.y=n-5;
      }
      bar.position.y=n-2.6; bar.scale.set(wide,beam,beam);
      const low=Math.min(1,n/95); // de mat ligt altijd lager dan de lat
      mat.scale.set(1,low,1); mat.visible=n<2600;
      const drift=Math.sin(t*.9);
      jumper.scale.setScalar(man);
      jumper.position.set(0,n+man*(.012+.012*drift),man*.02*Math.sin(t*.6));
      jumper.rotation.x=.07*Math.sin(t*.9+.7);
      shade.position.z=0; shade.scale.set(man*.2,1,man*.4);
      if (under.visible) { under.scale.setScalar(n); below.step(k,t); }
      floor.rotation.y=.05*Math.sin(t*.35);
      puff(t); mist(n,t,k);
    },
  };
}

/* ---------- 3. David ---------- */
// Een marmeren jongeman in contrapost, met slinger en een omgeslagen doek.
function marble() {
  const stone='#eeeae0', soft='#fffaf0', fold='#d9d3c8';
  const c=new Clay(stone,.022);
  c.limb([-.05,.52,0],[-.062,.29,.012],.062,.046).limb([-.062,.29,.012],[-.058,.06,-.01],.045,.026).ball([-.066,.2,-.014],[.036,.07,.04])
    .limb([.05,.51,0],[.1,.3,.062],.061,.045).limb([.1,.3,.062],[.128,.066,.03],.043,.026).ball([.116,.21,.032],[.034,.068,.038]);
  for (const [x,z,a] of [[-.06,.03,-.12],[.142,.068,.4]]) {
    c.ball([x,.03,z],[.031,.024,.062],{rot:[0,a,0]});
    for (let i=0; i<4; i++) c.ball([x+Math.sin(a)*.058+(i-1.5)*.013,.022,z+Math.cos(a)*.062-(i*.004)],[.0088,.011,.014],{k:.008});
  }
  c.ball([0,.55,0],[.1,.065,.068]).ball([.004,.625,.002],[.083,.075,.058]).ball([-.002,.725,-.002],[.108,.09,.072])
    .ball([-.05,.752,.05],[.052,.038,.026],{k:.02}).ball([.046,.757,.05],[.052,.038,.026],{k:.02});
  for (let i=0; i<3; i++) for (const s of [-1,1]) c.ball([.002+s*.023,.685-i*.036,.0565-i*.001],[.021,.0165,.012],{k:.012});
  c.limb([-.12,.8,-.006],[.118,.812,-.006],.046,.046,{k:.04}).limb([0,.81,0],[.006,.875,.008],.041,.035)
    // Zijn ene arm hangt, met de andere houdt hij de slinger op zijn schouder.
    .ball([-.137,.79,0],[.047,.05,.046]).limb([-.142,.785,0],[-.172,.635,-.012],.038,.03).limb([-.172,.635,-.012],[-.155,.495,.03],.031,.021)
    .ball([-.153,.465,.036],[.021,.032,.027]).ball([.135,.8,0],[.046,.049,.046]).limb([.138,.795,0],[.196,.66,.026],.037,.031)
    .limb([.196,.66,.026],[.152,.79,.085],.032,.021).ball([.142,.818,.083],[.026,.026,.022]);
  for (let i=0; i<4; i++) c.limb([-.158+.004*i,.45,.022+i*.012],[-.15+.003*i,.418+.004*i,.028+i*.012],.0085,.0075,{k:.007})
    .limb([.128+.0*i,.828-i*.012,.098],[.112,.826-i*.012,.075],.0085,.0075,{k:.007});
  c.limb([-.12,.045,-.06],[-.1,.3,-.05],.045,.03,{c:fold}).limb([-.12,.2,-.06],[-.15,.27,-.07],.018,.012,{c:fold});
  const list=[[c.build({cell:.013,box:[-.24,-.002,-.15,.27,.92,.17],shade:.85,floor:0}),null,{gloss:.25}]];
  // Hoofd met dikke krullen, opzij gedraaid.
  const h=new Clay(stone,.013);
  h.ball([0,0,0],[.054,.068,.06]).ball([0,-.034,.016],[.04,.036,.042],{k:.018}).limb([0,.012,.06],[0,-.014,.073],.0085,.0125,{k:.01})
    .ball([0,.02,.052],[.036,.009,.012],{k:.01}).ball([0,-.036,.058],[.0155,.0055,.007],{k:.006}).ball([0,-.046,.056],[.0125,.0055,.007],{k:.006}).ball([0,-.064,.046],[.016,.012,.014],{k:.01})
    .ball([.055,-.004,.002],[.009,.018,.013],{both:true,k:.006});
  for (const s of [-1,1]) h.ball([s*.021,.004,.056],[.0115,.0085,.006],{cut:true,k:.008}).ball([s*.021,.003,.0525],[.0085,.007,.006],{k:.004,c:soft});
  for (let i=0; i<52; i++) {
    const y=1-i/51*1.35, r=Math.sqrt(Math.max(0,1-y*y)), a=i*2.4, z=Math.cos(a)*r;
    if (z>.35&&y<.42) continue;
    h.ball([Math.sin(a)*r*.06,.014+y*.066,z*.064-.004],[.0175,.0165,.0175],{k:.005,c:i%2?fold:stone});
  }
  const head=h.build({cell:.0098,box:[-.09,-.1,-.09,.09,.105,.1],shade:.9});
  head.applyMatrix4(new THREE.Matrix4().compose(V(.012,.925,.012),new THREE.Quaternion().setFromEuler(new THREE.Euler(.02,.72,-.05,'YXZ')),V(1,1,1)));
  list.push([head,null,{gloss:.25}]);
  // De doek om zijn heupen, met diepe plooien en een slip opzij.
  const pos=[], index=[], R=12, N=96;
  for (let i=0; i<=R; i++) for (let j=0; j<N; j++) {
    const v=i/R, a=tau*j/N, wave=Math.sin(a*13+v*2.2+Math.sin(a*3)), rx=.108+.03*v+(.004+.011*v)*wave, rz=.078+.03*v+(.004+.011*v)*wave;
    pos.push(Math.sin(a)*rx+.012*v,.575-.018*Math.sin(a+.5)-v*(.19+.035*Math.sin(a+1.1)),Math.cos(a)*rz+.008*v);
    if (i<R) { const p=i*N+j, q=i*N+(j+1)%N; index.push(p,p+N,q,q,p+N,q+N); }
  }
  const cloth=new THREE.BufferGeometry();
  cloth.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); cloth.setIndex(index); cloth.computeVertexNormals();
  const line=(points,r,color)=>[new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>V(...p))),40,r,8),color,{gloss:.2}];
  list.push([cloth,'#e2dccf',{gloss:.15}],
    line([[-.108,.585,.03],[-.05,.562,.088],[.04,.566,.092],[.112,.592,.03]],.013,soft),
    line([[.1,.59,.05],[.135,.55,.07],[.13,.47,.085],[.145,.4,.08]],.02,fold),
    line([[.143,.835,.075],[.1,.86,.02],[.02,.845,-.06],[-.07,.72,-.085],[-.135,.55,-.05],[-.153,.45,.02]],.0085,fold));
  return join(list);
}
const sculptor=()=>figure({coat:'#e8734a',trousers:'#3c4a7a',skin:'#c58a63',cell:.0155,style:'curls',hair:'#3a2522',turn:[-.1,-.9,0],
  arms:[[[.16,.7,.1],[.02,.78,.2]],[[-.2,.74,.08],[-.33,.84,.1]]]});
function david(root,kit,item) {
  const { group,mesh,box,rod,disc,solid,sign }=kit;
  mood(root,{sky:1.25,key:3.3,rim:2.2,skyColor:'#ffeef8',groundColor:'#8a5aa0',keyColor:'#fff0d2',rimColor:'#c9a4ff',from:[-6,8,7]});
  const floor=group(root,0,-3.35,0), a=new THREE.Color('#7a3f9c'), b=new THREE.Color('#9b62b9'), tone=new THREE.Color();
  ground(floor,{rx:8,rz:5.5,fade:.6,color:(x,z)=>tone.copy(a).lerp(b,noise(x*.9,1,z*.9))});
  const world=group(floor), statue=group(world), geo=marble(), size=boxOf(geo).max.y;
  mesh(statue,geo,matte({roughness:.6})).scale.setScalar(1/size);
  statue.rotation.y=.12;
  // Op het startscherm staan er twee rekentekens in de boomstronk gekerfd.
  if (item.signs) for (const [mark,x,y] of [['+',-.126,.235],['×',-.127,.17]]) sign(statue,'#b0a498',mark,x,y,-.021,.028,.008).rotation.y=-.45;
  const plinth=group(world);
  disc(plinth,'#cfc3d8',0,-.02,0,.27,.04,.25,40); disc(plinth,'#a998ba',0,-.055,0,.3,.035,.3,40);
  solid(plinth);
  const spot=blot(world,1,1,'#2a0d40',.55,.4);
  // Eén verdieping van de steiger is twee meter hoog en komt er los bij.
  const floorGeo=(()=>{
    const g=new THREE.Group(), wood='#c98a4e', dark='#94603a';
    for (const x of [0,170]) for (const z of [-55,55]) rod(g,dark,[x,0,z],[x,208,z],4.2);
    for (const z of [-55,55]) { rod(g,wood,[-10,192,z],[180,192,z],4); rod(g,wood,[0,20,z],[170,185,z],2.6); rod(g,wood,[-6,100,z],[176,100,z],2.6); }
    for (const x of [0,170]) rod(g,wood,[x,192,-64],[x,192,64],4);
    for (let i=0; i<5; i++) box(g,i%2?'#e0a868':'#d3985a',85,199,-44+i*22,196,6,20,1);
    for (const x of [96,136]) rod(g,'#f0c48a',[x,0,62],[x,212,62],3);
    for (let i=0; i<7; i++) rod(g,'#f0c48a',[96,16+i*29,62],[136,16+i*29,62],2.4);
    solid(g); return g.children[0].geometry;
  })();
  const LEVELS=60, scaffold=new THREE.InstancedMesh(floorGeo,matte(),LEVELS), O=new THREE.Object3D();
  scaffold.frustumCulled=false; world.add(scaffold);
  const maker=group(world);
  mesh(maker,sculptor(),matte()).scale.setScalar(178);
  // Beitel en hamer.
  rod(maker,'#dfe6f5',[-60,152,20],[-84,158,17],1.8); 
  const mallet=group(maker,6,146,36); rod(mallet,'#8a5a36',[0,-12,0],[-6,16,0],2.2); box(mallet,'#e0b070',-8,22,0,26,14,14,3); solid(mallet);
  const chips=kit.batch(world,new THREE.IcosahedronGeometry(1,0),'#f2ece2',26);
  chips.update(26,(o,i)=>{
    const q=i*2.4, r=.27+.075*Math.sqrt(i), s=.01+.03*rnd(i)**3;
    o.position.set(Math.sin(q)*r,s*.5,Math.cos(q)*r*.6+.1); o.rotation.set(i,i*2,0); o.scale.set(s,s*.7,s);
  });
  const dust=kit.batch(root,new THREE.SphereGeometry(1,5,4),kit.flat('#ffe9c8'),50);
  dust.update(50,(o,i)=>{ o.position.set((rnd(i)-.5)*8,(rnd(i+60)-.45)*7,-1.4-rnd(i+7)*3); o.scale.setScalar(.012+.018*rnd(i+3)); });
  // Een klein beeld staat op een werkkruk, zodat de maker erbij kan.
  const stool=group(world);
  disc(stool,'#e0a868',0,.97,0,.5,.06,.5,28); disc(stool,'#8f5d38',0,.9,0,.4,.1,.36,28);
  for (let i=0; i<3; i++) { const q=tau*i/3+.5; rod(stool,'#c98a4e',[Math.sin(q)*.3,.88,Math.cos(q)*.3],[Math.sin(q)*.5,0,Math.cos(q)*.5],.045); }
  solid(stool);
  const tall=glide(330), mist=skyline(root,kit,'#f3dcff');
  let some=0;
  return {
    height:7.4,width:6,dir:[.9,1.25,10],look:[0,.05,0],halo:'#ffc9a0',
    set(n) { some=n; tall.set(n); },
    update(t,dt) {
      const n=tall.step(dt), k=dt?1-Math.exp(-dt*7):1;
      // De beeldhouwer werkt altijd bij het hoofd. De steiger is zo hoog als hij nodig heeft.
      const lift=some?Math.max(0,n*.84-150):0, desk=some?clamp(118-n*.78,0,118):0;
      const wide=Math.max(1,n/2300), levels=lift>12?Math.max(1,Math.min(LEVELS,Math.round(lift/150/wide))):0;
      const whole=both(n*1.03+20+desk,some?lift+185*wide:1), fit=6.8/whole;
      world.scale.setScalar(fit);
      statue.scale.setScalar(n); plinth.scale.setScalar(n);
      statue.position.y=.004*n+desk; plinth.position.y=desk;
      world.position.y=(desk?.0:.075*n)*fit;
      stool.visible=desk>30; stool.scale.set(Math.max(34,n*.62),Math.max(.01,desk-.07*n),Math.max(34,n*.62));
      const x=.21*n+16*wide;
      scaffold.count=levels;
      for (let i=0; i<levels; i++) { O.position.set(x,i*lift/levels,0); O.scale.set(wide,lift/levels/200,wide); O.updateMatrix(); scaffold.setMatrixAt(i,O.matrix); }
      scaffold.instanceMatrix.needsUpdate=true;
      maker.visible=!!some;
      maker.position.set(x+(levels?44*wide:62),lift+(levels?2*wide:0),levels?14*wide:16); maker.scale.setScalar(wide);
      maker.rotation.y=-.5;
      mallet.rotation.z=.35*Math.max(0,Math.sin(t*2.2))**3;
      spot.scale.set(Math.max(n*.36,desk*.5),1,Math.max(n*.26,desk*.36));
      chips.mesh.scale.setScalar(n);
      world.position.x=some?-(.09*n+(desk?38:30))*fit:0;
      world.rotation.y=.05*Math.sin(t*.35);
      dust.mesh.position.y=.15*Math.sin(t*.3);
      mist(some?n:0,t,k);
    },
  };
}
export default [height,highJump,david];
