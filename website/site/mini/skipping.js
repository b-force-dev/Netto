// Een platte steen die over een bergmeer stuitert. Elke kring op het water is één keer; elke tiende is goud.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { Clay, join, noise } from '../clay.js';
import { matte, blot } from '../studio.js';
import { rnd, V } from '../worlds.js';
import { glowTexture } from '../models.js';
import { tau } from './kit.js';
import { sea } from './waves.js';
import { glide, tamed } from './flow.js';

const NEAR=8.4, EYE=11.6;     // afstand tot de camera waar het spoor begint
const pebble = () => {
  const c=new Clay('#5d6f96',.1);
  c.ball([0,0,0],[1,.27,.78]).ball([.22,.05,.08],[.72,.27,.58]).ball([-.35,-.03,-.1],[.6,.24,.55])
    .rough((x,y,z)=>(noise(x*9,y*9,z*9)-.5)*.02);
  for (const [x,w] of [[-.3,.045],[-.14,.02],[.42,.03]]) c.paint([x,0,0],[w,.5,.9],'#d9e4f2',{soft:.5});
  return join([[c.build({cell:.05,box:[-1.15,-.4,-.95,1.15,.45,.95],shade:.5}),null,{gloss:.35}]]);
};
function hills(z,high,color,seed,wide) {
  const pts=[[-wide,-.3]];
  for (let i=0;i<=40;i++) { const u=i/40*2-1, edge=1-Math.abs(u)**2.2; pts.push([u*wide,edge*high*(.35+.9*noise(i*.31+seed,seed,2)+.18*Math.abs(noise(i*.9+seed,3,1)-.5))]); }
  pts.push([wide,-.3]);
  const g=new THREE.ShapeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))));
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color})); m.position.z=z; return m;
}
const reeds = side => bake((g,{ball,rod,disc})=>{
  for (let i=0;i<4;i++) ball(g,i%2?'#7f8fb4':'#5a6b94',side*(.2+i*.52),-.05,(rnd(i+3)-.5)*.7,.42-.05*i,.3,.36);
  for (let i=0;i<13;i++) {
    const x=side*(.1+rnd(i)*1.3), z=-.5+rnd(i+20)*.6, h=1.1+rnd(i+7)*1.2, lean=(rnd(i+2)-.5)*.6;
    if (i%3) disc(g,i%2?'#8fce4f':'#4fae62',x+lean*.3,h*.42,z,.075,h*.9,0,6).rotation.z=-lean*.5;
    else { rod(g,'#5e9a45',[x,0,z],[x+lean*.6,h,z],.025); rod(g,'#8d4a26',[x+lean*.52,h*.86,z],[x+lean*.72,h*1.2,z],.075); }
  }
});
const rings = () => { // een dikke kring met een dunne erbinnen
  const one=(r,w)=>new THREE.RingGeometry(r-w,r,40,1).rotateX(-Math.PI/2);
  return join([[one(1,.27),'#ffffff'],[one(.5,.14),'#bdeeee']]);
};

let shapes;
export function skipping(root,kit) {
  shapes ??= { stone:pebble(), left:reeds(-1), right:reeds(1), rings:rings() };
  const {group,mesh,flat,batch}=kit;
  const lake=group(root,0,-1.35,0), roll=sea(lake,{deep:'#075878',clear:'#1e9fa8',shine:'#7fe0dc',sun:'#ffae45'});
  const back=group(lake);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color:'#ffc26a',transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false}));
  glow.position.set(-3,7,-64); glow.scale.set(44,34,1); back.add(glow);
  const sun=mesh(back,new THREE.CircleGeometry(4.1,48),flat('#ffd97a'),-3,7.2,-63);
  back.add(hills(-62,7.6,'#3a93a4',3.1,33),hills(-57,4.6,'#1f7790',8.4,31),hills(-52,2.2,'#125f77',5.2,29));
  sun.renderOrder=-3;
  const skin=matte();
  mesh(lake,shapes.left,skin,-3.15,0,1.7); mesh(lake,shapes.right,skin,3.5,0,.4);
  const marks=batch(lake,shapes.rings,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.97,depthWrite:false}),900);
  const stone=mesh(lake,shapes.stone,skin), shade=blot(lake,1,1,'#04384e',.5,.02);
  const drops=batch(lake,new THREE.SphereGeometry(1,8,6),flat('#eaffff'),12);
  let want=0, now=0, drawn=-1, run=0;
  let spots=[];
  const path=new Float32Array(401*4);
  // Het spoor slingert naar de horizon. Meer keer = verder weg en meer bochten.
  function lay() {
    const n=Math.max(1,now), far=NEAR+4+50*n/(n+22), bends=.5+1.75*n/(n+40)+2.4*n/(n+900), sway=.02+.18*n/(n+24);
    let sum=0;
    for (let i=0;i<=400;i++) {
      const p=i/400, D=NEAR*(far/NEAR)**p, x=-Math.sin((p*bends*2+.18)*Math.PI)*sway*D*(1-.5*p), z=EYE-D;
      if (i) { const k=(i-1)*4; sum+=Math.hypot(x-path[k],(z-path[k+1])*.42)/D; }
      path.set([x,z,D,sum],i*4);
    }
    const count=Math.ceil(now-1e-6); spots=[];
    for (let i=0,k=0;i<count;i++) {
      // Net als in het echt worden de sprongen naar het eind toe korter.
      const u=(i+.35)/n, aim=sum*Math.min(1,u*(1.75-.75*u));
      while (k<399&&path[(k+1)*4+3]<aim) k++;
      const a=k*4, b=a+4, q=Math.min(1,Math.max(0,(aim-path[a+3])/Math.max(1e-6,path[b+3]-path[a+3])));
      const D=path[a+2]+(path[b+2]-path[a+2])*q, gap=sum/n*(1.75-1.5*u)*D;
      spots.push([path[a]+(path[b]-path[a])*q,path[a+1]+(path[b+1]-path[a+1])*q,D,Math.min(.095*D,Math.max(.0075*D,gap*.66))]);
    }
  }
  return {
    height:7.4,width:3.7,dir:[0,2.45,10],look:[0,0,0],halo:'#8ff5e2',
    set(n) { want=tamed(n,320,900); if (!n) { now=0; run=0; } },
    update(t,dt) {
      roll(t);
      now+=(want-now)*glide(dt,8); if (Math.abs(want-now)<.04) now=want;
      if (now!==drawn) { drawn=now; if (now) lay(); else spots=[]; }
      const len=spots.length;
      if (!len) {
        marks.update(0); drops.update(0);
        stone.position.set(0,1.75+.1*Math.sin(t*1.3),1.2); stone.scale.setScalar(1.65); stone.rotation.set(.32,.4+.35*Math.sin(t*.6),-.16);
        shade.position.set(0,.02,1.2); shade.scale.set(1.9,1,1.3); return;
      }
      run=dt?(run+dt*Math.max(2.6,len/6.5))%(len+Math.max(2,len*.12)):len-1;
      const i=Math.min(len-1,Math.floor(run)), q=run-i, [x,z,D,r]=spots[i];
      marks.update(len,(o,j)=>{
        const [a,b,,w]=spots[j], age=run-j, fresh=age>=0&&age<5?1-age/5:0;
        o.position.set(a,.02+j*.00002,b); o.scale.setScalar(w*(1+.22*fresh)); o.rotation.y=j;
        return j%10===9?'#ffc52e':fresh>.3?'#ffffff':'#d6fbf6';
      });
      const next=spots[i+1], hop=next?Math.min(1,q):Math.min(1,q*.8), size=.255*D**.62*(.55+.45*8/(len+8))*1.05;
      const nx=next?next[0]:x*.98, nz=next?next[1]:z-r*2, up=(dt?4*hop*(1-hop):.55)*(next?Math.min(1.7,.35*size+r*1.6):.1);
      stone.position.set(x+(nx-x)*hop,.2*size+up-(next?0:q*size*.5),z+(nz-z)*hop);
      stone.scale.setScalar(size); stone.rotation.set(.18,t*9,-.12); stone.visible=!!next||q<1.2;
      shade.visible=stone.visible; shade.position.set(stone.position.x,.025,stone.position.z); shade.scale.set(size*1.15,1,size*.9);
      drops.update(dt&&q<.8?12:0,(o,j)=>{ const a=j/12*tau, k=q/.8; o.position.set(x+Math.sin(a)*r*(.5+k*.8),(k*2-2.2*k*k)*(r*1.1+.05*D**.5),z+Math.cos(a)*r*(.5+k*.8)); o.scale.setScalar(.011*D**.8*(1-k)+.002); });
    },
  };
}
