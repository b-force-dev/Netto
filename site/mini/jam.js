// Een file van wintersporters die uit de bergen komt, met ski's op het dak en gele Franse koplampen. Hoe langer, hoe verder het dal in.
import * as THREE from 'three';
import { noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blotGeo, blotMaterial } from '../studio.js';
import { rnd, V } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';

/* Auto's in meters, voorkant naar +x. Het plaatwerk krijgt per auto een kleur; ramen, wielen en ski's niet. */
const CARS=[
  { long:4.3, nose:[.95,.84,.72], cabin:[[-1.42,.93],[-.92,1.38],[.3,1.4],[.92,.94]], tail:.95, side:[[[-1.12,.98],[-.8,1.31],[-.36,1.33],[-.36,.98]],[[-.28,.98],[-.28,1.33],[.26,1.33],[.72,.98]]], back:[-1.2,1.16,.62,.8], wide:1.64 },
  { long:3.55, nose:[.94,.86,.74], cabin:[[-1.76,.8],[-1.42,1.4],[.2,1.42],[.8,.94]], tail:.9, side:[[[-1.38,.98],[-1.22,1.33],[-.5,1.35],[-.5,.98]],[[-.42,.98],[-.42,1.35],[.16,1.35],[.6,.98]]], back:[-1.61,1.13,.62,.52], wide:1.54 },
  { long:4.4, nose:[.96,.86,.74], cabin:[[-2.18,.85],[-1.95,1.42],[.3,1.44],[.92,.95]], tail:.92, side:[[[-1.9,.99],[-1.78,1.35],[-1.12,1.36],[-1.12,.99]],[[-1.04,.99],[-1.04,1.36],[-.36,1.36],[-.36,.99]],[[-.28,.99],[-.28,1.36],[.26,1.36],[.72,.99]]], back:[-2.08,1.17,.62,.4], wide:1.66 },
];
const body = ({ long,nose,cabin,tail,wide }) => bake((g,{plate,box})=>{
  const a=-long/2, b=long/2;
  shine(plate(g,'#ffffff',[[a+.04,.34],[a,.6],[a+.06,tail-.03],[a+.3,tail],[.85,nose[0]],[b-.35,nose[1]],[b-.05,nose[2]],[b,.55],[b-.06,.34]],wide-.1,.05),.55);
  shine(plate(g,'#ffffff',cabin,wide-.28,.04),.55);
  for (const s of [-1,1]) box(g,'#ffffff',.66,1.02,s*(wide/2+.06),.1,.11,.16,.03);
}).rotateY(-Math.PI/2);
const trim = ({ long,cabin,side,back,wide }, k) => bake((g,{plate,box,disc,rod,curve,ball})=>{
  const b=long/2, glass='#2a3a55', dark='#23232c', steel='#c9ced8', top=cabin[2][1]+.04, W=wide/2;
  for (const s of [-1,1]) {
    for (const q of side) { const p=shine(plate(g,glass,q,.02,.012),.9); p.position.z=s*(W-.1); }
    for (const x of [-b+.75,b-.78]) {
      disc(g,'#15151c',x,.42,s*(W-.03),.39,.1,.39,26).rotation.x=Math.PI/2;
      disc(g,'#1b1b22',x,.31,s*(W-.07),.31,.2,.31,26).rotation.x=Math.PI/2; disc(g,steel,x,.31,s*(W+.035),.18,.02,.18,20).rotation.x=Math.PI/2; disc(g,dark,x,.31,s*(W+.045),.07,.02,.07,12).rotation.x=Math.PI/2;
    }
    box(g,dark,0,.56,s*(W-.0),long-.3,.07,.03,.01);
    // Gele koplampen en oranje knipperlichten.
    shine(box(g,'#ffdf4f',b-.01,.64,s*(W-.3),.06,.17,.34,.03),.9); box(g,'#ff8a2b',b-.03,.64,s*(W-.08),.06,.17,.09,.02);
    box(g,'#d8262c',-b+.01,.68,s*(W-.2),.05,.17,.3,.02);
  }
  const front=shine(box(g,glass,0,0,0,.015,Math.hypot(cabin[3][0]-cabin[2][0],cabin[3][1]-cabin[2][1])-.12,wide-.42,.006),.9);
  front.position.set((cabin[3][0]+cabin[2][0])/2+.035,(cabin[3][1]+cabin[2][1])/2+.03,0); front.rotation.z=Math.atan2(cabin[3][0]-cabin[2][0],cabin[2][1]-cabin[3][1]);
  const rear=shine(box(g,glass,back[0]-.035,back[1]+.02,0,.015,back[2]-.2,wide-.48,.006),.9); rear.rotation.z=-back[3];
  box(g,'#1d1d25',b+.0,.64,0,.05,.15,wide-1.02,.01); for (let i=0; i<3; i++) box(g,steel,b+.02,.6+i*.04,0,.03,.01,wide-1.04);
  for (const x of [-1,1]) box(g,k===1?dark:steel,x*(b+.02),.42,0,.14,.13,wide,.04);
  box(g,'#f6f0dc',b+.1,.42,0,.02,.1,.46,.01);
  // Imperiaal met ski's: punten omhoog aan de voorkant, vastgesjord met riemen.
  const mid=(cabin[1][0]+cabin[2][0])/2;
  for (const x of [-.45,.45]) { box(g,dark,mid+x,top+.09,0,.05,.05,wide-.3,.01); for (const s of [-1,1]) box(g,dark,mid+x,top+.03,s*(W-.2),.05,.12,.05); }
  const set=[['#f2f4f8','#e5483a'],['#2b6fd0','#ffd23f'],['#f0592b','#fff3dc'],['#26a27b','#f4f4f4'],['#f6c22f','#263a66'],['#d94a8c','#ffffff']];
  for (let i=0; i<(k===1?4:6); i++) {
    const z=(i-(k===1?1.5:2.5))*.17, [c,e]=set[(i>>1)+k];
    box(g,c,mid,top+.15,z,1.75,.03,.085,.01); box(g,e,mid+.15,top+.168,z,.5,.006,.07);
    const tip=box(g,c,mid+.96,top+.185,z,.24,.028,.08,.01); tip.rotation.z=.38; ball(g,c,mid+1.065,top+.232,z,.035,.016,.04);
    box(g,'#30303a',mid-.12,top+.19,z,.3,.05,.05,.01);
  }
  for (const x of [-.45,.45]) box(g,'#3a3a46',mid+x,top+.2,0,.04,.02,wide-.62);
}).rotateY(-Math.PI/2);

/* Het dal loopt naar achteren omhoog. De weg wordt met de afstand smaller, zodat hij eindeloos lijkt. */
const slope=z=>.0064*Math.max(0,-2-z)**2/(1+.012*Math.max(0,-2-z));
const LINE=new THREE.CatmullRomCurve3([[2.7,6.6],[1.75,4.6],[.1,2.7],[-1.55,.9],[-1.35,-1.4],[.9,-3.4],[2.75,-5.6],[1.6,-8.2],[-1.9,-10],[-3.3,-12.2],[-.6,-14],[2.9,-15.4],[4,-17.4],[.6,-18.9],[-2.9,-20.1],[-3.3,-21.7],[.4,-22.8],[3.1,-23.9],[2.6,-25.4],[.3,-26.5],[-.7,-28]].map(([x,z])=>V(x,0,z)));
const small=z=>1/(1+.085*Math.max(0,4.6-z));
const PATH=LINE.getSpacedPoints(900).map((p,i,all)=>{ const q=all[Math.min(900,i+1)], o=all[Math.max(0,i-1)], l=Math.hypot(q.x-o.x,q.z-o.z)||1; return { x:p.x,z:p.z,tx:(o.x-q.x)/l,tz:(o.z-q.z)/l,s:small(p.z) }; });
const WIDE=1.42, STEP=PATH.length>1?LINE.getLength()/900:0;

// Hoogte van de sneeuw. De weg zelf blijft vlak; ernaast lopen de hellingen op en achteraan staan de bergen.
function land(x,z) {
  let near=81, wide=1;
  for (let k=0; k<PATH.length; k+=9) { const p=PATH[k], e=(p.x-x)**2+(p.z-z)**2; if (e<near) { near=e; wide=p.s*WIDE; } }
  near=Math.sqrt(near);
  const off=smooth(wide*.6,wide*.6+1.4,near), side=Math.max(0,Math.abs(x)-2.6-.1*Math.max(0,-z)), back=smooth(-24,-33,z);
  const ridge=1-Math.abs(noise(x*.15+3.4,z*.12,5)*2-1), fine=1-Math.abs(noise(x*.42,z*.42,9)*2-1);
  let y=slope(z)+off*(.3*noise(x*.7,1,z*.55)+.05*side**1.3*(.6+.8*noise(x*.35,4,z*.3)));
  if (back) y+=back*(3.3*ridge**2+1.1*fine**2-.9-.004*x*x);
  if (near<wide*.6) y-=.05;
  return [y+.06*Math.exp(-(((near-wide*.7)/(.12*wide+.03))**2)),near,wide,back,fine];
}
function valley() {
  const cols=104, rows=138, pos=[], clr=[], idx=[], c=new THREE.Color(), d=new THREE.Color();
  for (let j=0; j<=rows; j++) for (let i=0; i<=cols; i++) {
    const v=j/rows, z=7.4-(v*.72+v*v*.28)*49, half=5.4+v*19, x=(i/cols*2-1)*half, [y,,,back,fine]=land(x,z);
    pos.push(x,y,z);
    const rock=smooth(.44,.58,noise(x*.8+9,y*1.5,z*.8))*back*smooth(9,5,y)*(1-fine*.5);
    c.set('#e9ecfb').lerp(d.set('#ffd9cf'),.55*smooth(1,6,y)).lerp(d.set('#a7b4e6'),.55*(1-smooth(.25,.7,noise(x*.6,2,z*.6)))*(1-back*.5)).lerp(d.set('#6b557d'),rock*.85);
    const edge=smooth(0,.16,Math.min(i,cols-i)/cols)*smooth(0,.07,v);
    clr.push(c.r,c.g,c.b,edge);
    if (i<cols&&j<rows) { const a=j*(cols+1)+i, b=a+cols+1; idx.push(a,a+1,b,a+1,b+1,b); }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,4)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function road() {
  const pos=[], clr=[], idx=[], c=new THREE.Color();
  PATH.forEach((p,i)=>{
    const w=p.s*WIDE*.56, y=slope(p.z)+.012, fade=smooth(0,45,i);
    [-1,-.02,.02,1].forEach((k,q)=>{ pos.push(p.x+p.tz*w*k,y+(Math.abs(k)<1?.012*p.s:0),p.z-p.tx*w*k); c.set('#4a4a66'); clr.push(c.r,c.g,c.b,fade); });
    if (i<PATH.length-1) for (let q=0; q<3; q++) { const a=i*4+q, b=a+4; idx.push(a,b,a+1,a+1,b,b+1); }
  });
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,4)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const pine = () => bake((g,{disc})=>{ disc(g,'#5a3f44',0,.1,0,.045,.2,.04,8); for (let i=0; i<4; i++) { disc(g,'#2f5a5c',0,.3+i*.2,0,.3-.06*i,.3,.03,10); disc(g,'#eef1ff',0,.355+i*.2,0,.215-.045*i,.2,.022,10); } });

// Een auto van boven gezien, met een randje lucht. In een bocht schuift hij door tot hij niemand meer raakt.
const plot=(k,at,s,lane)=>{ const p=PATH[Math.min(PATH.length-1,Math.round(at))], off=lane*WIDE*.27*s; return { x:p.x+p.tz*off,z:p.z-p.tx*off,tx:p.tx,tz:p.tz,l:(CARS[k].long*.1725+.05)*s+STEP*.6,w:(CARS[k].wide*.1725+.025)*s }; };
const apart=(a,b)=>[[a.tx,a.tz],[a.tz,-a.tx],[b.tx,b.tz],[b.tz,-b.tx]].some(([x,z])=>{ const r=q=>q.l*Math.abs(q.tx*x+q.tz*z)+q.w*Math.abs(q.tz*x-q.tx*z); return Math.abs((a.x-b.x)*x+(a.z-b.z)*z)>r(a)+r(b); });
const taken=[];
// Vaste plekken voor de auto's, bumper aan bumper. De file groeit aan de achterkant.
function queue(side, from) {
  const list=[]; let at=from;
  while (at<PATH.length-6) {
    const k=Math.floor(rnd(list.length*3.7+side*9+2)*3), long=CARS[k].long*.345;
    const p=PATH[Math.floor(at)], half=long*p.s*.5/STEP, m=PATH[Math.min(PATH.length-1,Math.floor(at+half))];
    const spot=plot(k,at+half,m.s,-side);
    if (taken.some(o=>!apart(spot,o))) { at+=1; continue; }
    taken.push(spot); list.push({ k,at:at+half,s:m.s });
    at+=(long*1.13+.06)*m.s/STEP;
  }
  return list;
}
const LANE=queue(-1,52), OTHER=queue(1,24), ALL=LANE.length+OTHER.length;
const PAINT=['#d8402f','#f2ead6','#2f7f8c','#e9a52c','#7d9a4b','#c9d2dc','#8d3a34','#3f69b5','#d9c08e','#5c7a86','#f0f0ee','#b5602f'];

let shapes;
export function trafficJam(root,kit) {
  shapes ??= { cars:CARS.map((c,k)=>[body(c),trim(c,k)]), valley:valley(), road:road(), pine:pine() };
  mood(root,{sky:1.3,key:3.3,rim:2.0,skyColor:'#dfe0ff',groundColor:'#8a5a86',keyColor:'#ffd3a8',rimColor:'#ff9d94',from:[-7,5,6]});
  const { group,mesh,batch }=kit, all=group(root,0,-1.75,0), paint=matte({roughness:.55}), plain=matte();
  const snow=mesh(all,shapes.valley,new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,roughness:.95})); snow.renderOrder=-3;
  const tar=mesh(all,shapes.road,new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,roughness:.9,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})); tar.renderOrder=-2;
  // Witte strepen in het midden van de weg.
  const marks=[]; for (let a=8; a<760; a+=11*PATH[Math.floor(a)].s+1.5) marks.push(Math.floor(a));
  const dash=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  batch(all,dash,new THREE.MeshBasicMaterial({color:'#f1e6ee',polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}),marks.length).update(marks.length,(o,i)=>{
    const p=PATH[marks[i]]; o.position.set(p.x,slope(p.z)+.03,p.z); o.rotation.y=Math.atan2(p.tx,p.tz); o.scale.set(.05*p.s,1,.3*p.s);
  });
  const spots=[];
  for (let i=0; i<900&&spots.length<150; i++) {
    const z=5-rnd(i*3)*27, x=(rnd(i*7+1)*2-1)*(4+.42*(5-z));
    if (noise(x*.5,3,z*.4)<.5||(z>-3&&Math.abs(x)<2.9)) continue;
    const [y,near,wide]=land(x,z);
    if (near<wide*.75+.3) continue;
    spots.push([x,y,z]);
  }
  const trees=batch(all,shapes.pine,plain,150);
  trees.update(spots.length,(o,i)=>{
    const [x,y,z]=spots[i]; o.position.set(x,y-.03,z); o.rotation.y=i; o.scale.setScalar((.75+.5*rnd(i+5))*small(z)**.55);
  });
  const cars=shapes.cars.map(([a,b])=>[batch(all,a,paint,ALL),batch(all,b,plain,ALL)]);
  const dark=batch(all,blotGeo(),blotMaterial('#1c1236',.6),ALL), glow=batch(all,blotGeo(),new THREE.MeshBasicMaterial({map:blotMaterial().map,color:'#ffcf4a',transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}),ALL);
  dark.mesh.renderOrder=-1; glow.mesh.renderOrder=1;
  const flakes=batch(root,new THREE.SphereGeometry(1,6,5),kit.flat('#ffffff'),130);
  let want=5, now=0, first=true;
  const all2=[...LANE.map((c,i)=>[c,1,i]),...OTHER.map((c,i)=>[c,-1,i+300])];
  function lay(t) {
    const count=Math.ceil(now-1e-6), kinds=[[],[],[]], list=[];
    for (let i=0; i<count; i++) kinds[all2[i][0].k].push(i);
    const put=(o,i,up=0)=>{
      const [c,lane]=all2[i], creep=lane>0?.55*Math.sin(t*.33-i*.35)*c.s/STEP*.06:0, p=PATH[Math.max(0,Math.min(PATH.length-2,Math.round(c.at-creep)))];
      const off=lane*WIDE*.27*c.s, x=p.x+p.tz*off, z=p.z-p.tx*off, q=PATH[Math.max(0,Math.min(PATH.length-1,Math.round(c.at)-8))];
      o.position.set(x,slope(p.z)+.02+up,z);
      const turn=Math.atan2(p.tx,p.tz), rise=(slope(p.z)-slope(q.z))/(Math.hypot(p.x-q.x,p.z-q.z)||1);
      o.rotation.set(rise*.9,turn+(lane<0?Math.PI:0),0,'YXZ'); if (lane<0) o.rotation.x*=-1;
      return c.s*Math.min(1,Math.max(.05,(now-i)*.6+(now===want?1:.1)));
    };
    cars.forEach(([a,b],k)=>{
      a.update(kinds[k].length,(o,j)=>{ const i=kinds[k][j], s=put(o,i); o.scale.setScalar(s*.345); return PAINT[(i*5+(i>>2))%12]; });
      b.update(kinds[k].length,(o,j)=>{ const s=put(o,kinds[k][j]); o.scale.setScalar(s*.345); });
    });
    dark.update(count,(o,i)=>{ const s=put(o,i,.012); o.scale.set(.46*s,1,1.0*s); });
    glow.update(count,(o,i)=>{ const s=put(o,i,.03), [c]=all2[i]; o.position.x+=Math.sin(o.rotation.y)*s*1.05; o.position.z+=Math.cos(o.rotation.y)*s*1.05; o.scale.set(.34*s,1,.5*s); });
  }
  let still=null;
  return {
    height:7.2,width:7.6,dir:[0,2.35,10],look:[0,.72,0],halo:'#000000',
    set(n) {
      // Op de eerste rijstrook loopt de lengte logaritmisch; is die vol, dan komt de andere strook erbij.
      const f=Math.log(1+n/1.6)/Math.log(1+3000/1.6);
      want=n?Math.round(Math.max(1,f<1?f*LANE.length:LANE.length+OTHER.length*Math.min(1,Math.log10(n/3000)/3))):4;
    },
    update(t,dt) {
      now+=(want-now)*glide(first?0:dt,5); first=false; if (Math.abs(want-now)<.05) now=want;
      if (dt||still!==now) { lay(t); still=now; }
      flakes.update(130,(o,i)=>{
        const v=.25+.25*rnd(i), y=((rnd(i+7)*8-t*v)%8+8)%8-3.8; o.position.set((rnd(i+3)*2-1)*5+.35*Math.sin(t*.5+i),y,(rnd(i+11)*2-1)*3+1); o.scale.setScalar(.012+.018*rnd(i+1));
      });
    },
  };
}
