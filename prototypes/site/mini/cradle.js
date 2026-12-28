// Alle baby's liggen samen in één wieg. Die wordt voor elke baby een plek langer; na twaalf komt er een rij achter.
import * as THREE from 'three';
import { Clay, join, orb, wire } from '../clay.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';

const ROW=12, SPACE=.86, DEEP=1.72, MAX=540;

function face(skin) {
  const cheek=new THREE.Color(skin).lerp(new THREE.Color('#ff6f6a'),.38), ink='#3a2020';
  const c=new Clay(skin,.07);
  c.ball([0,0,0],[.36,.33,.31]).ball([.17,-.09,.17],[.14,.12,.12],{both:true,c:cheek.toArray(),edge:.12}).ball([0,-.03,.31],[.05,.042,.05],{k:.05});
  const list=[[c.build({cell:.05,box:[-.46,-.52,-.4,.46,.42,.46],shade:.35})]];
  for (const s of [-1,1]) list.push([wire([[s*.2,.035,.268],[s*.145,.0,.302],[s*.085,.035,.312]],.0135,5,7),ink]);
  list.push([wire([[-.055,-.135,.3],[0,-.16,.318],[.055,-.135,.3]],.012,5,6),'#8f3434']);
  return join(list);
}
const bonnet = () => {
  const c=new Clay('#ffffff',.05);
  c.ball([0,.05,-.05],[.4,.38,.34]).ball([0,-.07,.27],[.31,.31,.24],{cut:true,k:.03}).ball([0,.45,-.02],[.09,.08,.09],{k:.02});
  return join([[c.build({cell:.05,box:[-.46,-.4,-.44,.46,.58,.36],shade:.5})]]);
};
// Per baby één lap van de deken, met een bolling en een omgeslagen rand.
const quilt = () => {
  const c=new Clay('#ffffff',.08);
  c.slab([0,0,.0],[SPACE*.99,.22,1.02],.09).ball([0,.06,-.06],[.33,.24,.5]);
  return join([[c.build({cell:.06,box:[-.56,-.2,-.62,.56,.42,.62],shade:.35})],[orb(0,.0,0,.01),'#ffffff']]);
};
const fold = () => bake((g,{box})=>{ box(g,'#fffaf0',0,.13,-.5,SPACE,.13,.2,.06); });
const post = () => bake((g,{disc,ball})=>{
  disc(g,'#ffe2ad',0,.85,0,.1,1.7,.1,14); ball(g,'#c9743f',0,1.78,0,.17); disc(g,'#c9743f',0,.12,0,.14,.12,.14,14); disc(g,'#c9743f',0,1.55,0,.135,.08,.135,14);
});
const rocker = () => bake((g,{curve,box,plate})=>{
  curve(g,'#b0623a',[[0,.26,-1.35],[0,.05,-.75],[0,-.02,0],[0,.05,.75],[0,.26,1.35]],.1);
});

let shapes;
export function babies(root,kit) {
  shapes ??= { faces:['#a96a45','#8a5236','#c08258'].map(face), bonnet:bonnet(), quilt:quilt(), fold:fold(), post:post(), rocker:rocker(),
    bar:bake((g,{disc})=>{ disc(g,'#ffedc6',0,.5,0,.045,1,.045,10); }), plank:bake((g,{box})=>{ box(g,'#ffffff',0,0,0,1,1,1,.12); }) };
  const {group,mesh,batch,ball,rod,plate,solid,disc}=kit, wood=matte();
  const all=group(root,0,-2.35,0), bed=group(all), skin=matte(), soft=matte({roughness:.95});
  const plank=(color)=>{ const m=mesh(bed,shapes.plank,matte({color})); return (x,y,z,w,h,d)=>{ m.position.set(x,y,z); m.scale.set(w,h,d); }; };
  const base=plank('#c9743f'), mattress=plank('#fff4e0'), railF=plank('#c9743f'), railB=plank('#c9743f'), lowF=plank('#ffdca3'), lowB=plank('#ffdca3'), endL=plank('#ffdca3'), endR=plank('#ffdca3'), capL=plank('#c9743f'), capR=plank('#c9743f');
  const posts=batch(bed,shapes.post,wood,4), rockers=batch(bed,shapes.rocker,wood,2), bars=batch(bed,shapes.bar,wood,90);
  const faces=shapes.faces.map(g=>batch(bed,g,skin,MAX/3)), hats=batch(bed,shapes.bonnet,soft,MAX), quilts=batch(bed,shapes.quilt,soft,MAX), folds=batch(bed,shapes.fold,soft,MAX), pillows=batch(bed,shapes.plank,soft,MAX);
  const shade=blot(all,1,1,'#2a0f3d',.55,.01);
  // Mobile met sterren en een maan boven de wieg.
  const hang=group(root,0,3.55,-.4), stars=group(hang);
  const star=Array.from({length:10},(_,j)=>{ const r=j%2?.12:.28; return [r*Math.sin(j/10*tau),r*Math.cos(j/10*tau)]; });
  rod(stars,'#ffe2ad',[-1.75,0,0],[1.75,0,0],.04); rod(stars,'#ffe2ad',[0,0,-1.3],[0,0,1.3],.04); ball(stars,'#c9743f',0,0,0,.14); rod(stars,'#ffe2ad',[0,0,0],[0,1.4,0],.022);
  [[-1.7,0,'#ffd84f',.75],[1.7,0,'#7fe5dd',.6],[0,-1.25,'#ff9bb8',.65],[0,1.25,'#ffd84f',.85]].forEach(([x,z,c,l])=>{ rod(stars,'#ffe2ad',[x,0,z],[x,-l,z],.014); plate(stars,c,star,.09,.03).position.set(x,-l-.25,z); });
  solid(stars);
  const pastel=['#ff9fb0','#ffd878','#8fe6d8','#c7a8ff','#93c9ff','#ffb98a'];
  let want=0, now=0, drawn=-1, k=1;
  function lay() {
    // Bij aftellen wordt de wieg pas korter als de laatste baby weg is.
    const n=Math.max(1,want<now?Math.ceil(now):now), count=Math.ceil(now-1e-6), cols=Math.min(ROW,n), rows=Math.max(1,Math.ceil(count/ROW)), back=Math.max(1,n/ROW);
    const W=Math.max(2.15,cols*SPACE+.3), D=.55+DEEP*(n>ROW?Math.ceil(back):1), front=1.15, mid=front-D/2, top=.62;
    base(0,.52,mid,W+.1,.24,D+.08); mattress(0,top+.05,mid,W-.08,.26,D-.1);
    railF(0,1.12,front,W+.1,.12,.14); lowF(0,.6,front,W+.1,.18,.12); railB(0,1.5,front-D,W+.1,.14,.14); lowB(0,.6,front-D,W+.1,.18,.12);
    endL(-W/2-.05,1.0,mid,.12,.95,D); endR(W/2+.05,1.0,mid,.12,.95,D); capL(-W/2-.05,1.52,mid,.18,.12,D+.05); capR(W/2+.05,1.52,mid,.18,.12,D+.05);
    posts.update(4,(o,i)=>{ o.position.set((i%2?1:-1)*(W/2+.05),.1,i<2?front:front-D); });
    rockers.update(2,(o,i)=>{ o.position.set((i?1:-1)*(W/2+.05),0,mid); o.scale.z=Math.max(1,D/2.85); });
    const bn=Math.max(5,Math.round(W/.42)); bars.update(bn*2,(o,i)=>{ const f=i<bn, j=i%bn; o.position.set((j-(bn-1)/2)*W/bn,.6,f?front:front-D); o.scale.y=f?.5:.88; });
    const spot=(i,o,y,z)=>{
      const row=Math.floor(i/ROW), amount=row<rows-1?ROW:Math.max(1,n-row*ROW), j=i-row*ROW;
      o.position.set((j-(Math.min(ROW,amount)-1)/2)*SPACE,top+y,front-.2-row*DEEP+z);
    };
    const grow=i=>Math.min(1,Math.max(.05,(now-i)*.6+(now===want?1:.15)));
    pillows.update(Math.max(1,count),(o,i)=>{ spot(i,o,.3,-1.13); o.rotation.x=.62; o.scale.set(.8,.2,.72); return '#ffffff'; });
    faces.forEach((f,q)=>f.update(Math.max(0,Math.ceil((count-q)/3)),(o,j)=>{ const i=j*3+q; spot(i,o,.62,-.98); o.rotation.set(-.62,0,(rnd(i*5)-.5)*.34); o.scale.setScalar(1.02*grow(i)); }));
    hats.update(count,(o,i)=>{ spot(i,o,.62,-.98); o.rotation.set(-.62,0,(rnd(i*5)-.5)*.34); o.scale.setScalar(1.02*grow(i)); return pastel[(i*5+1)%6]; });
    quilts.update(count,(o,i)=>{ spot(i,o,.28,-.42); o.rotation.x=.12; o.scale.set(1,1.15*grow(i),.95); return pastel[(i*5+3+Math.floor(i/ROW))%6]; });
    folds.update(count,(o,i)=>{ spot(i,o,.43,-.4); o.rotation.x=.12; o.scale.set(1,1.2*grow(i),1); return '#ffffff'; });
    shade.position.set(0,.01,mid); shade.scale.set(W*.68,1,D*.72);
    return W;
  }
  let W=2.15;
  return {
    height:7.4,width:7.7,dir:[5.4,4.9,8.6],look:[0,0,0],halo:'#ffdf9a',
    set(n) { want=tamed(n,240,MAX); if (!n) now=0; },
    update(t,dt) {
      now+=(want-now)*glide(dt,8); if (Math.abs(want-now)<(want<now?.4:.02)) now=want;
      if (now!==drawn) { drawn=now; W=lay(); }
      const goal=Math.min(1.62,8.9/(W+1.6)); k+=(goal-k)*glide(dt,8); all.scale.setScalar(k); all.position.y=-2.75+1.5*(1-k/1.62);
      bed.rotation.z=.022*Math.sin(t*1.25);
      quilts.mesh.position.y=folds.mesh.position.y=.018*Math.sin(t*1.8);
      stars.rotation.y=.35+t*.35; hang.position.y=2.75; hang.scale.setScalar(1.2);
    },
  };
}
