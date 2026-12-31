// Een Maine Coon ligt languit op een loper. Zijn kop en poten houden hun echte maat; alleen het lijf wordt zo lang als de gok.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { matte, blot } from '../studio.js';
import { follow, framing, smooth } from './diorama.js';
import { tamed } from './flow.js';
import { mood } from './growth.js';
import { farGlow } from './backdrop.js';

const COAT='#a9743f', DARK='#3b2417', WARM='#d8a266', CREAM='#fdf3e0', PINK='#d98b80';
const REAL=90, IDLE=46;    // zo lang is het model zoals het geboetseerd is, en zonder gok, in centimeters
let model;

/* Neus naar +z, staart naar -z, vloer op y = 0. Eén eenheid is ongeveer 30 cm.
   Het stuk tussen z = -.1 en z = .4 is recht en rekt later uit. */
const bend=(x,y,z)=>{
  const long=noise(x*11,y*11+z*2,z*4)-.5, fine=noise(x*27+4,y*27,z*9)-.5;
  return smooth(.03,.2,y)*(long*.05+fine*.022);
};
function sculpt() {
  const b=new Clay(COAT,.1);
  b.limb([0,.36,-.75],[0,.36,.5],.35,.32)
    .ball([0,.36,-.85],[.38,.37,.42])
    .ball([.27,.25,-.82],[.2,.25,.37],{both:true,rot:[.1,.1,-.1],k:.05})
    .limb([.36,.08,-.7],[.42,.07,-.34],.09,.08,{both:true,k:.05}).ball([.43,.07,-.28],[.1,.07,.16],{both:true,k:.04,c:WARM,edge:.1})
    .ball([0,.4,.6],[.33,.35,.34],{k:.12})
    .ball([.21,.26,.66],[.16,.23,.24],{both:true,k:.08})
    .limb([.2,.12,.74],[.21,.09,1.28],.11,.088,{both:true,k:.06})
    .ball([.215,.078,1.38],[.108,.078,.165],{both:true,k:.04,c:CREAM,edge:.1})
    // De volle kraag om de hals.
    .ball([0,.5,.86],[.33,.36,.24],{k:.1,c:CREAM,edge:.16})
    .ball([.2,.5,.76],[.2,.3,.2],{both:true,k:.08,c:WARM,edge:.12})
    .ball([0,.3,.96],[.2,.23,.14],{k:.08,c:CREAM,edge:.1})
    .limb([0,.55,.55],[0,.78,.78],.28,.22,{k:.12})
    .paint([0,.06,0],[.3,.12,1.2],WARM,{soft:.6,power:.7})
    .paint([0,.78,-.1],[.1,.14,1.05],DARK,{soft:.5,power:.85});
  b.rough((x,y,z)=>bend(x,y,z)*(1+smooth(.55,.8,z)*smooth(.2,.35,y)*.9));
  for (const x of [-.036,.036]) b.limb([.215+x,.13,1.5],[.217+x*1.2,.03,1.55],.009,.009,{both:true,cut:true,k:.02});
  const body=b.build({cell:.034,box:[-.72,-.06,-1.36,.72,1.12,1.62],floor:0,shade:.8});

  // De pluimstaart ligt in een losse boog.
  const s=new Clay(COAT,.09);
  s.tube([[0,.24,.1],[.02,.2,-.18],[.12,.2,-.5],[.26,.2,-.82],[.33,.19,-1.12],[.28,.17,-1.38],[.18,.13,-1.56]],[.12,.17,.225,.24,.215,.15,.05])
    .rough((x,y,z)=>(noise(x*10,y*10,z*4.5)-.5)*.075+(noise(x*25,y*25,z*9)-.5)*.03);
  const tail=s.build({cell:.034,box:[-.34,-.08,-1.7,.68,.56,.3],floor:0,shade:.75});

  // Kop: vierkante snuit, hoge jukbeenderen en grote oren met pluimen. Draaipunt in de nek.
  const h=new Clay(COAT,.06);
  h.ball([0,.07,.04],[.3,.275,.285])
    .ball([0,.18,.06],[.235,.17,.22])
    .ball([.17,-.02,.12],[.165,.16,.17],{both:true})
    .limb([0,.12,.22],[0,.0,.385],.088,.07,{k:.07})
    .ball([.066,-.068,.35],[.088,.078,.09],{both:true,k:.035,c:CREAM,edge:.05})
    .ball([0,-.135,.3],[.088,.062,.082],{k:.03,c:CREAM,edge:.04})
    .limb([.17,.24,-.01],[.245,.545,-.05],.115,.022,{both:true,k:.05})
    .limb([.115,.26,-.02],[.225,.5,-.05],.075,.02,{both:true,k:.04})
    .ball([.195,.36,.06],[.066,.13,.055],{both:true,cut:true,k:.03,rot:[-.1,0,-.24]})
    .ball([.25,-.1,.0],[.11,.16,.12],{both:true,k:.07,c:WARM,edge:.1})
    .paint([0,-.17,.24],[.22,.11,.2],CREAM,{soft:.5,power:.9})
    .paint([.135,.115,.27],[.1,.07,.08],WARM,{both:true,soft:.5,power:.85})
    .paint([0,.05,.4],[.055,.16,.1],WARM,{soft:.6,power:.7})
    .paint([.2,.38,.03],[.075,.15,.05],PINK,{both:true,soft:.4,power:.75});
  // De M op het voorhoofd en de strepen over de wangen.
  for (const [p,r] of [[[.045,.25,.23],[.02,.1,.09]],[[.115,.245,.2],[.02,.095,.09]],[[.215,.07,.2],[.09,.014,.09]],[[.225,-.005,.17],[.09,.014,.09]]]) h.paint(p,r,DARK,{both:true,soft:.5,power:.85});
  h.rough((x,y,z)=>bend(x,y+1,z)*.6*smooth(.34,.14,z)*smooth(.34,.26,y));
  const parts=[[h.build({cell:.0195,box:[-.46,-.34,-.32,.46,.62,.5],shade:.7})],
    [orb(0,-.022,.447,.043,.029,.026,[-.25,0,0],16),'#b9655c',{gloss:.6}],
    [wire([[0,-.045,.455],[0,-.082,.452]],.005),'#5c2a24'],
    [wire([[-.1,-.105,.4],[-.05,-.112,.436],[0,-.084,.45],[.05,-.112,.436],[.1,-.105,.4]],.0052,6,24),'#5c2a24']];
  for (const k of [-1,1]) {
    parts.push([orb(k*.128,.098,.268,.062,.055,.05,[0,k*.3,k*.16],22),'#2a1710'],
      [orb(k*.13,.098,.28,.053,.047,.047,[0,k*.3,k*.12],22),'#d9b63a',{gloss:.9}],
      [orb(k*.135,.099,.317,.016,.036,.015,[0,k*.3,0],14),'#0c0a0c',{gloss:1}],
      [orb(k*.135-.013,.117,.326,.0095,.0095,.007,[0,0,0],8),[4,4,4]]);
    for (let i=0; i<5; i++) parts.push([wire([[k*.1,-.05-i*.013,.41],[k*.27,-.035-i*.028,.42],[k*.5,-.05-i*.06,.34-.02*i]],.003,4,10),'#fffaf0']);
    // Pluimen op en in de oren.
    for (let i=0; i<7; i++) parts.push([new THREE.ConeGeometry(.013,.17+.03*(i%3),5).translate(0,.08,0).rotateZ(-k*(.2+.1*(i-3)*.6)).translate(k*.24,.52,-.045+.006*i),i%2?DARK:'#6e4527']);
    for (let i=0; i<9; i++) parts.push([new THREE.ConeGeometry(.013,.19,5).translate(0,.09,0).rotateZ(-k*(.1-.1*(i-4)*.9)).rotateX(.3).translate(k*(.17+.004*i),.27+.006*i,.055),i%2?'#f3dcb8':'#e6c79c']);
  }
  return { body:join([[body]]), tail:join([[tail]]), head:join(parts) };
}

/* Vacht: fijne haren per beeldpunt en een paar doorschijnende lagen erboven, zodat de rand echt pluizig is.
   uLong rekt het middenstuk; de strepen lopen in echte centimeters door, dus een langere kat krijgt meer strepen. */
const SHELLS=9;
function fur(long,{ fluff=.1, stripes=0 }) {
  const m=matte({roughness:.9}), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{
    base(sh);
    sh.uniforms.uLong=long;
    sh.vertexShader='uniform float uLong; varying vec3 vFur; varying float vLayer;\n'+sh.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vLayer=float(gl_InstanceID)/${SHELLS.toFixed(1)};
        float mid=clamp((position.z+.1)/.5,0.,1.);
        ${stripes===1?'transformed.z+=(mid-1.)*uLong;':''}
        vFur=vec3(position.xy,transformed.z);
        float bare=smoothstep(.02,.16,position.y)*(1.-vGloss)${stripes?'*(1.-smoothstep(1.1,1.35,position.z)*.8)':''};
        vec3 comb=normalize(objectNormal*1.+vec3(0.,-.55,-.75)*vLayer);
        transformed+=comb*vLayer*${fluff.toFixed(3)}*bare;`);
    sh.fragmentShader=`varying vec3 vFur; varying float vLayer;
      float fh(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      float fn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z); }
      `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 q=vFur+vec3(0.,.42,.5)*vLayer*${fluff.toFixed(3)};
        float strand=fn(q*vec3(74.,74.,17.)+200.), lock1=fn(q*vec3(17.,17.,5.)+90.);
        if (vLayer>.01&&strand*.62+lock1*.38<.26+vLayer*.5) discard;
        ${stripes?`float s=q.z+.1*sin(q.y*7.)+.09*(fn(q*vec3(3.,3.,3.)+40.)-.5);
          float band=smoothstep(.12,.55,sin(s*13.5)+.35*sin(s*6.1+1.))*${stripes===1?'smoothstep(.16,.36,q.y)*(1.-smoothstep(.45,.75,q.z))*.72':'.8'};
          ${stripes===2?'band=max(band,smoothstep(-1.12,-1.36,q.z)*.85);':''}
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.026,.013),band);`:''}
        diffuseColor.rgb*=(.74+.5*strand)*(.8+.34*vLayer)*(.9+.2*lock1);`);
  };
  m.customProgramCacheKey=()=>['vacht',fluff,stripes].join();
  return m;
}
// Zelfde vorm in lagen; laag 0 is de huid.
function coat(parent,geo,material) {
  const m=new THREE.InstancedMesh(geo,material,SHELLS), one=new THREE.Matrix4();
  for (let i=0; i<SHELLS; i++) m.setMatrixAt(i,one);
  m.frustumCulled=false; parent.add(m);
  return m;
}

/* Een geweven loper. Het patroon herhaalt zich, dus hij kan net zo lang worden als de kat. */
function weave(signs) {
  const c=document.createElement('canvas'); c.width=256; c.height=256;
  const x=c.getContext('2d'), red='#9c2f35', navy='#23305f', cream='#f0dcb4', gold='#d99a3e';
  x.fillStyle=navy; x.fillRect(0,0,256,256);
  x.fillStyle=cream; x.fillRect(16,0,6,256); x.fillRect(234,0,6,256);
  x.fillStyle=red; x.fillRect(40,0,176,256); x.fillStyle=gold; x.fillRect(38,0,3,256); x.fillRect(215,0,3,256);
  for (let i=0; i<8; i++) for (const s of [30,226]) { x.fillStyle=i%2?gold:cream; x.beginPath(); x.moveTo(s,i*32+6); x.lineTo(s+6,i*32+16); x.lineTo(s,i*32+26); x.lineTo(s-6,i*32+16); x.fill(); }
  const lozenge=(cx,cy,r,color)=>{ x.fillStyle=color; x.beginPath(); x.moveTo(cx,cy-r); x.lineTo(cx+r*.8,cy); x.lineTo(cx,cy+r); x.lineTo(cx-r*.8,cy); x.fill(); };
  for (const cy of [64,192]) { lozenge(128,cy,58,navy); lozenge(128,cy,46,cream); lozenge(128,cy,40,red); lozenge(128,cy,24,gold); lozenge(128,cy,14,navy); }
  for (const cy of [0,128,256]) for (const cx of [62,194]) { lozenge(cx,cy,24,gold); lozenge(cx,cy,16,navy); }
  // Losse draden: heel lichte strepen in de weefrichting.
  for (let i=0; i<128; i++) { x.fillStyle=i%2?'#00000014':'#ffffff10'; x.fillRect(0,i*2,256,1); }
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.wrapT=THREE.RepeatWrapping; map.anisotropy=8;
  return map;
}
function runner(parent,kit,signs) {
  const all=kit.group(parent), map=weave(), W=1.9;
  const top=kit.mesh(all,new THREE.PlaneGeometry(W,1).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map,roughness:.95}),0,.03,0);
  const edge=kit.mesh(all,new THREE.BoxGeometry(W+.02,.03,1),'#1a2347',0,.01,0);
  const fringe=[-1,1].map(s=>{ const f=kit.group(all); for (let i=0; i<30; i++) kit.rod(f,'#f0dcb4',[-W/2+.03+i*(W-.06)/29,.015,0],[-W/2+.03+i*(W-.06)/29+.012*Math.sin(i*5),.008,s*.15],.011); return kit.solid(f); });
  const marks=signs?[['+',.62,1.62],['×',-.66,1.02],['−',.66,-.55]].map(([m,x,z])=>{ const g=kit.sign(all,'#f0dcb4',m,x,.045,z,.27,.02); g.rotation.x=-Math.PI/2; return g; }):[];
  const shade=blot(all,1,1,'#2a0616',.55,-.02);
  return (from,to)=>{
    const L=to-from, mid=(from+to)/2;
    top.scale.z=edge.scale.z=L; top.position.z=edge.position.z=mid; map.repeat.y=L/W; map.offset.y=-(to/W)%1;
    fringe[0].position.z=from; fringe[1].position.z=to; shade.scale.set(1.35,1,L*.62); shade.position.z=mid;
  };
}

export function maineCoon(root,kit,item) {
  model??=sculpt();
  mood(root,{sky:1.35,key:2.75,rim:2.7,keyColor:'#fff0d8',rimColor:'#ffd9b8'});
  const { group }=kit, view={height:7.1,width:item.signs?8.6:7.9,dir:[.2,3.1,10],look:[item.signs?-.25:0,0,0],halo:'#ffb489'};
  const stage=group(root), all=group(stage), cat=group(all), long={value:0}, frame=framing(stage,view.dir,7.5,6.2);
  const glow=farGlow(root), rug=runner(all,kit,item.signs), lie=blot(all,1,1,'#1d0716',.62,.04);
  coat(cat,model.body,fur(long,{fluff:.085,stripes:1}));
  const tail=group(cat); coat(tail,model.tail,fur(long,{fluff:.13,stripes:2}));
  const head=group(cat,0,.93,.92); coat(head,model.head,fur(long,{fluff:.03})); head.scale.setScalar(1.06);
  const walk=follow(7), NOSE=1.42, BACK=-1.12;
  // Lengte van neus tot staartpunt in modelmaat, bij uitrekking nul.
  const BASE=NOSE+.05-(BACK-1.42), UNIT=REAL/BASE;
  const TIGHT=.3; // zoveel mag het middenstuk hooguit krimpen; een nog kortere kat wordt een kitten
  return {
    ...view,
    set(n) { walk.set(tamed(n,420,1000)); },
    update(t,dt) {
      glow();
      const n=walk.step(dt)||IDLE, s=Math.min(1,n/((BASE-TIGHT)*UNIT)), extra=n/UNIT/s-BASE;
      long.value=extra;
      cat.scale.set(s,s*(1+.012*Math.sin(t*1.9)),s);
      tail.position.set(0,.12,-1.06-extra); tail.rotation.y=.09*Math.sin(t*.8);
      head.rotation.set(.02+.025*Math.sin(t*.8),-.42+.1*Math.sin(t*.42),.05*Math.sin(t*.53),'YXZ');
      const front=1.55*s, end=(-1.06-extra-1.62)*s, from=end-.18, to=front+.28;
      rug(from,to); lie.scale.set(.86*s,1,(front-end)*.5); lie.position.z=(front+end)/2+.18*s;
      // Een korte kat zie je van opzij; een heel lange loopt schuin de diepte in.
      const turn=.86-.42*smooth(5.5,24,front-end)+.02*Math.sin(t*.3), c=Math.cos(turn), q=Math.sin(turn);
      all.rotation.y=turn;
      frame([[-.95,0,to+.14],[.95,0,to+.14],[-.95,0,from-.14],[.95,0,from-.14],[-.3*s,1.6*s,.9*s],[.3*s,1.6*s,.9*s]].map(([x,y,z])=>{ const X=x*c+z*q, Z=-x*q+z*c; return [X,X,y,y,Z,Z]; }));
    },
  };
}
