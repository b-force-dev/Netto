// Een manuscript op een bureau dat vol raakt met afwijsbrieven. Elke brief is één uitgever.
import * as THREE from 'three';
import { bake, loft, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';

// Een gevouwen vel met regels en een grote rode afwijsstempel. Bewust zonder leesbare tekst.
const letter = rich => {
  const g=bake((root,{box,group})=>{
    const w=1.24,h=1.62;
    const parts=rich?9:3, tall=h/parts;
    for (let i=0;i<parts;i++) box(root,i%2?'#fffaf0':'#fff6e4',0,h/2-tall*(i+.5),0,w,tall+.001,.03);
    box(root,'#8c97b5',-.27,.61,.018,.5,.07,.012);
    for (let i=0;i<8;i+=rich?1:3) box(root,'#c3c9d8',i===7?-.22:0,.4-i*.145,.018,i===7?.52:.96,.045,.012);
    const stamp=group(root,.04,-.1,.026); stamp.rotation.z=.12;
    for (const s of [-1,1]) box(stamp,'#e02a34',0,0,0,.2,1.12,.026,.012).rotation.z=s*.75;
  });
  // Twee vouwen, zodat het vel licht vangt en niet als een plankje ligt.
  const p=g.attributes.position,n=g.attributes.normal;
  for (let i=0;i<p.count;i++) { const y=p.getY(i); p.setZ(i,p.getZ(i)+.1*Math.abs(Math.sin(y*2.05+.3))); n.setY(i,n.getY(i)-.35*Math.cos(y*2.05+.3)*Math.sign(Math.sin(y*2.05+.3))); }
  return g.rotateX(-Math.PI/2);
};

function hat(signs) {
  const cloth='#2a2f7c', gold='#ffc93f';
  const cone=loft(Array.from({length:15},(_,i)=>{
    const q=i/14, y=.1+1.75*q-.32*q*q*q, r=.66*(1-q)**.86+.02+.035*Math.sin(q*15)*(1-q), x=.75*q*q*q, z=.12*Math.sin(q*3);
    return Array.from({length:26},(_,j)=>{ const a=-j/26*tau; return [x+Math.sin(a)*r,y,z+Math.cos(a)*r]; });
  }));
  return bake((g,{lathe,ring,plate,group,ball,sign})=>{
    const brim=lathe(g,cloth,[[0,.02],[.5,0],[1.0,.03],[1.2,.13],[1.22,.17],[1.16,.17],[.95,.1],[.6,.12],[0,.14]],44); brim.rotation.z=.04;
    shine(lathe(g,gold,[[.66,.12],[.685,.15],[.65,.34],[.6,.34]],40),.6);
    const star=Array.from({length:10},(_,j)=>{ const r=j%2?.06:.15; return [Math.sin(j/10*tau)*r,Math.cos(j/10*tau)*r]; });
    // Op het startscherm zijn drie van de sterren als rekenteken geborduurd.
    for (const [y,a,s,mark] of [[.62,.35,1,'+'],[.95,-.45,.75,'×'],[.5,-.75,.7,'÷'],[1.2,.55,.6],[.72,1.25,.8]]) {
      const r=.66*(1-(y-.1)/1.75)**.86+.05, x=.75*((y-.1)/1.75)**3, at=group(g,x+Math.sin(a)*r,y,Math.cos(a)*r);
      at.rotation.set(-.36,a,0,'YXZ'); at.scale.setScalar(s);
      // De punt van de hoed buigt; een teken ligt precies op de stof.
      if (signs&&mark) { const q=(y-.1)/1.72; at.position.z+=.12*Math.sin(q*3)-.03; sign(at,gold,mark,0,0,0,.24/s**.5,.03); } else shine(plate(at,gold,star,.02,.008),.6);
    }
  },[[cone,cloth]]);
}

const desk = () => bake((g,{box,ball,disc,rod})=>{
  const wood='#b8683a', light='#d3844b', dark='#7c3f25', brass='#ffcf62';
  box(g,light,0,-.15,0,8.1,.3,5.3,.1); box(g,wood,0,-.17,0,8.2,.17,5.4,.06);
  box(g,'#1f5f59',0,.006,.0,7.3,.02,4.5); box(g,'#e4b95b',0,.0,.0,7.42,.02,4.62);
  box(g,wood,0,-.75,0,7.5,.95,4.7,.05);
  for (const x of [-2.5,0,2.5]) {
    box(g,dark,x,-.74,2.35,2.3,.74,.06,.03); box(g,light,x,-.74,2.39,2.16,.6,.06,.04);
    shine(ball(g,brass,x,-.74,2.48,.1),.9);
  }
  for (const s of [-1,1]) for (const z of [-1,1]) { disc(g,dark,s*3.5,-1.75,z*2.1,.13,1.4,.2,16); }
});

const manuscript = () => bake((g,{box,ball,rod,group})=>{
  for (let i=0;i<13;i++) box(g,i%2?'#fff8e6':'#ecd9b4',(rnd(i)-.5)*.07,.045+i*.075,(rnd(i+40)-.5)*.07,1.72,.07,2.1,.012).rotation.y=(rnd(i+9)-.5)*.07;
  const red='#e2453f', y=1.0;
  box(g,red,0,y,0,.17,.03,2.16); box(g,red,0,y,0,1.78,.03,.17);
  for (const s of [-1,1]) { box(g,red,0,.5,s*1.08,.17,1.0,.03); box(g,red,s*.89,.5,0,.03,1.0,.17); }
});
const ink = () => bake((g,{disc,lathe})=>{
  lathe(g,'#2b2350',[[0,0],[.33,0],[.38,.08],[.36,.36],[.2,.48],[.2,.58],[.25,.6],[.25,.66],[0,.66]],24);
  shine(disc(g,'#ffcf5c',0,.5,0,.225,.05),.7);
});
const quill = () => bake((g,{plate,rod})=>{
  rod(g,'#ffe5a8',[0,-.2,0],[0,1.9,0],.024);
  plate(g,'#ffffff',[[0,.4],[-.2,.55],[-.34,.85],[-.2,.86],[-.36,1.15],[-.2,1.14],[-.33,1.5],[-.15,1.85],[0,2.05]],.035,.012);
  plate(g,'#ffd9e0',[[0,.4],[.24,.66],[.33,.98],[.19,.95],[.34,1.25],[.2,1.24],[.27,1.6],[.14,1.88],[0,2.05]],.035,.012);
});

// Eerst rond het manuscript, daarna laag op laag.
const near=[[0,1.35],[-1.5,1.3],[1.5,1.3],[-2.95,1.15],[2.95,1.15],[-2.1,-.15],[2.1,-.15],[-3.1,-.5],[3.15,-.6],[-2.35,-1.45],[2.5,-1.5],[-.75,.75],[.85,.7],[-1.45,-1.1]];
const higher=[[0,-1],...near,[0,.2]];
function spot(i) {
  if (i<near.length) return [...near[i],0];
  const k=i-near.length, layer=Math.floor(k/higher.length)+1, [x,z]=higher[k%higher.length];
  return [x+(rnd(i*3)-.5)*.9,z*.95+(rnd(i*5+1)-.5)*.7,layer];
}
const layers=n=>Math.max(0,(n-near.length)/higher.length);

let shapes;
export function declines(root,kit,item) {
  shapes ??= { letter:letter(true), sheet:letter(false), hat:hat(), desk:desk(), book:manuscript(), ink:ink(), quill:quill() };
  const {group,mesh,ball,lathe,batch,flat}=kit, skin=matte();
  const all=group(root,0,-1.05,0);
  mesh(all,shapes.desk,skin);
  const shade=blot(all,1.75,1.7,'#062a2c',.6,.03); shade.position.set(0,.03,-1.05);
  const book=group(all,0,.02,-1.12); book.rotation.y=.16;
  mesh(book,shapes.book,skin);
  const top=group(book,.02,1.02,-.05); mesh(top,item.signs?hat(true):shapes.hat,matte({side:THREE.DoubleSide})); top.rotation.set(-.05,-.35,-.05); top.scale.setScalar(1.12);
  const pot=group(all,1.62,.02,-1.75); mesh(pot,shapes.ink,skin);
  const pen=mesh(pot,shapes.quill,skin,.02,.5,0);
  const candle=group(all,-1.72,.02,-1.85);
  lathe(candle,'#ffcf62',[[0,0],[.4,0],[.42,.06],[.16,.1],[.16,.16],[0,.16]],28); lathe(candle,'#fff3dc',[[0,.1],[.15,.1],[.15,.92],[.1,.96],[0,.93]],20);
  const flame=ball(candle,flat('#ffc53a'),0,1.13,0,.075,.17,.075), core=ball(candle,flat('#fff6c9'),0,1.09,.02,.04,.09,.06);
  // Van dichtbij met alle regels; bij honderden brieven volstaat een eenvoudig vel.
  const close=batch(all,shapes.letter,matte(),60), many=batch(all,shapes.sheet,matte(),560);
  const sparks=batch(all,new THREE.OctahedronGeometry(1),flat('#ffe27a'),9);
  let want=0, now=0, drawn=-1, lift=0;
  return {
    height:7.5,width:7.8,dir:[1.1,5.6,10],look:[0,-.12,0],halo:'#b9a2ff',
    set(n) { want=tamed(n,200,560); now=n?Math.min(now,want):0; },
    update(t,dt) {
      now+=(want-now)*glide(dt,5); if (want-now<.03) now=want;
      const deep=layers(now), tall=3.1*deep/(deep+34);
      if (now!==drawn) {
        drawn=now;
        const count=Math.ceil(now), few=count<=60, pose=(o,j)=>{
          const i=count-1-j; // bovenste eerst: wat eronder ligt hoeft dan niet getekend te worden
          const [x,z,layer]=spot(i), q=Math.min(1,Math.max(0,(now-i)*.45+(now===want?1:.12))), air=(1-q)**2;
          const narrow=1-.3*layer/(layer+22), r=rnd(i*7+2)-.5;
          o.position.set(x*narrow,.035+(deep?tall*layer/Math.max(deep,layer):0)+(i%3)*.012+air*3.4,z*narrow);
          o.rotation.set(air*1.4*r,r*(i<14?.75:2.4),air*2*r+(layer?(rnd(i*11)-.5)*.16:0));
          return i%4===1?'#fff3df':'#ffffff';
        };
        close.update(few?count:0,pose); many.update(few?0:count,pose);
      }
      // Pas als er brieven onder het manuscript schuiven, komt het omhoog.
      lift+=((now>near.length?tall+.06:0)-lift)*glide(dt,12);
      book.position.y=.02+lift; pot.position.y=.02+lift*.92; candle.position.y=.02+lift*.92; shade.visible=lift<.05;
      top.rotation.z=-.05+.035*Math.sin(t*1.5); top.position.y=1.02+.03*Math.abs(Math.sin(t*1.5));
      pen.rotation.z=-.42+.05*Math.sin(t*1.1);
      const f=Math.sin(t*9)*.5+Math.sin(t*5.7)*.5;
      flame.scale.y=.17*(1+.12*f); core.position.x=.012*f; flame.position.x=.01*f;
      sparks.update(9,(o,i)=>{
        const a=i/9*tau+t*.35, up=((t*.16+i*.37)%1);
        o.position.set(Math.sin(a)*(.9+.35*rnd(i)),lift+1.35+up*1.9,-1.12+Math.cos(a)*.9); o.rotation.y=t*2+i;
        o.scale.setScalar(.075*Math.sin(up*Math.PI)+.004); o.scale.y*=1.5;
      });
      all.rotation.y=.05*Math.sin(t*.35);
    },
  };
}
