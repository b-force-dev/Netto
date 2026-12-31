/* Het kaartenhuis van de pagina die niet bestaat. Het staat even, zakt één keer in en blijft dan liggen.
   Elke laag klapt open zoals echte kaarten: de voet glijdt weg en wat erop stond zakt mee. Maten in centimeters. */
import * as THREE from 'three';
import { blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { framing, smooth } from './diorama.js';
import { ground, mood } from './growth.js';
import { farGlow } from './backdrop.js';
import { card, sheet, paper, plan, H, LEAN, STEP, RISE } from './cardhouse.js';

const COUNT=26, WAIT=1.5, LAST=4.2; // vier verdiepingen; na LAST ligt alles stil
const spots=plan.slice(0,COUNT).map(([,x])=>x), right=Math.max(...spots), mid=(right+Math.min(...spots))/2;
const drop=p=>p<=0?0:p<1?p**2.3:1;

export function collapse(root,kit) {
  const dir=[3.4,2.5,8.8], frame=framing(kit.group(root),dir,6.9,6.6), all=root.children[0], glow=farGlow(root);
  mood(root,{ sky:1.35,key:2.9,rim:1.2,skyColor:'#fff8ea',groundColor:'#3f8d84',keyColor:'#fff1d4',rimColor:'#b9fff0',from:[7,7,6] });
  const felt=ground(root,{ rx:19,rz:13,color:()=>'#0a6a62',fade:.85,rings:14,sides:48,material:{ roughness:1 } });
  const cards=new THREE.InstancedMesh(card(),paper(sheet()),COUNT), face=new Float32Array(COUNT).map((_,i)=>i*23%52);
  cards.geometry.setAttribute('face',new THREE.InstancedBufferAttribute(face,1)); cards.frustumCulled=false; all.add(cards);
  const shade=blot(all,1,1,'#02201f',.62,0), o=new THREE.Object3D(), tint=new THREE.Color(), q=new THREE.Quaternion(), X=new THREE.Vector3(1,0,0), Y=new THREE.Vector3(0,1,0), Z=new THREE.Vector3(0,0,1);
  // Rechtsonder gaat het mis; de rest volgt.
  const late=(x,j)=>(right-x)*.13+j*.1;
  const angle=(x,j,t)=>LEAN+(tau/4-LEAN)*drop((t-late(x,j))/.85);
  const base=(x,j,t)=>{ let y=0; for (let l=0; l<j; l++) y+=(RISE-.05)*Math.cos(angle(x,l,t))/Math.cos(LEAN)+.05; return y; };
  function pose(t) {
    const sway=t<0?.011*Math.sin(t*8.5)*smooth(-.9,-.1,t):0;
    for (let i=0; i<COUNT; i++) {
      const [kind,x,j]=plan[i], s=kind==='R'?1:-1, from=late(x,j), k=smooth(from,from+1.35,t), y=base(x,j,t);
      const far=(rnd(i*3+1)-.5), side=(rnd(i*7+2)-.5), high=1+j*.35, turn=(rnd(i*5+4)-.5)*2.5*k, air=Math.sin(Math.PI*smooth(from,from+1.1,t))*(.12+.1*j)*(rnd(i)>.5?1:-1);
      const dx=(side*5+(x-mid)*1.1+j*.7)*k*high, dz=far*11*k*high, under=rnd(i*13+5), lift=.03+(j*8+under*7)*.06*k;
      const over=rnd(i*11+3)>.62?k:0; // een paar kaarten draaien zich om in de val
      if (kind==='H') { o.position.set((x-mid)*STEP+dx,y+lift,dz); o.quaternion.setFromAxisAngle(Y,turn).multiply(q.setFromAxisAngle(Z,air*1.6)).multiply(q.setFromAxisAngle(X,-tau/4)); }
      else {
        const a=angle(x,j,t);
        o.position.set((x-mid)*STEP+s*H/2*Math.sin(a)+dx,y+H/2*Math.cos(a)+.06+lift,dz);
        o.quaternion.setFromAxisAngle(Y,turn).multiply(q.setFromAxisAngle(Z,s*a)).multiply(q.setFromAxisAngle(X,air)).multiply(q.setFromAxisAngle(Y,s*tau/4+(rnd(i*3+1)-.5)*.05*(1-k)));
      }
      o.quaternion.multiply(q.setFromAxisAngle(Y,Math.PI*over)); o.position.y+=3.1*Math.sin(Math.PI*over);
      // Wat onderop ligt, krijgt minder licht. Zo blijven de randen in de stapel zichtbaar.
      cards.setColorAt(i,tint.setScalar(1-k*(.4-.1*j-.12*under)));
      o.position.x+=sway*o.position.y; o.updateMatrix(); cards.setMatrixAt(i,o.matrix);
    }
    cards.instanceMatrix.needsUpdate=cards.instanceColor.needsUpdate=true;
    const flat=smooth(.2,1.6,t); shade.position.set(.4+flat,-.02,0); shade.scale.set(STEP*2.3+4+flat*9,1,H*.75+flat*6);
  }
  // Hoeveel plek het huis inneemt, en straks de stapel.
  const house=[-2.1*STEP,2.1*STEP,0,4*RISE,-H/2,H/2], heap=[0,0,-1,3,0,0];
  pose(LAST);
  for (let i=0; i<COUNT; i++) { cards.getMatrixAt(i,o.matrix); const [x,,z]=o.matrix.elements.slice(12); heap[0]=Math.min(heap[0],x-4.6); heap[1]=Math.max(heap[1],x+4.6); heap[4]=Math.min(heap[4],z-4); heap[5]=Math.max(heap[5],z+4); }
  let start, drawn;
  return {
    width:6.9,height:6.9,dir,look:[0,0,0],halo:'#5fe0c8',
    update(t,dt) {
      glow();
      if (dt) start??=t;
      const now=Math.min(LAST,start===undefined?-WAIT:t-start-WAIT);
      if (now===drawn) return;
      pose(drawn=now);
      // Het beeld zakt rustig mee en komt iets dichter bij wat er overblijft.
      const k=smooth(.5,3.4,now);
      frame([house.map((v,i)=>v+(heap[i]-v)*k)]); felt.position.y=all.position.y-.01;
    },
  };
}
