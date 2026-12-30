// Een witte leghorn op haar eieren. Ieder ei is één ei; de berg groeit rond en onder haar.
import * as THREE from 'three';
import { noise } from '../clay.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd, V } from '../worlds.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';
import { framing } from './diorama.js';
import { henShapes } from './hen.js';

const D=.166, RISE=.42, INNER=1.02, EXACT=1000, MAX=2300, YAW=-.72;

const egg = (sides, rows) => {
  const g=new THREE.LatheGeometry(Array.from({length:rows+1},(_,i)=>{ const a=i/rows*Math.PI, y=-Math.cos(a); return new THREE.Vector2(Math.sin(a)*.0785*(1-.13*y),y*.1); }),sides);
  g.computeVertexNormals();
  const n=g.attributes.position.count;
  g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(n*3).fill(1),3));
  g.setAttribute('aGloss',new THREE.Float32BufferAttribute(new Float32Array(n).fill(.35),1));
  return g;
};
/* Alle plekken liggen vast. key is de grootte van de berg waarbij een ei erbij komt.
   De eerste eieren liggen vooraan naast de kip; pas later ook eronder. */
const spots=[];
{
  const c=Math.cos(YAW), s=Math.sin(YAW);
  for (let l=0; l<12; l++) for (let a=-22; a<=22; a++) for (let b=-22; b<=22; b++) {
    const x=(a+(b&1)*.5+(l&1)*.5)*D+(rnd(a*7+b*13+l)-.5)*.03, z=(b*.866+(l&1)*.289)*D+(rnd(a*3+b*17+l*5)-.5)*.03, y=.075+l*D*.8+(l?.15*(noise(x*2.3+9,l*.2,z*2.3)-.5)+(rnd(a+b*31+l*7)-.5)*.04:0);
    const r=Math.hypot(x,z), R=(y+Math.sqrt(y*y+4*RISE*RISE*r*r))/(2*RISE);
    if (R>3.1) continue;
    const u=(x*c-z*s)/.42, v=(x*s+z*c)/.53, under=u*u+v*v<1;
    spots.push({ x,y,z,R,key:under?Math.max(INNER+R*.12,R):R+.16*(1-(z*.93+x*.36)/(r+.05)) });
  }
  spots.sort((a,b)=>a.key-b.key);
  spots.length=Math.min(spots.length,MAX);
}
const straw = () => bake((g,{curve})=>{ curve(g,'#f3c65f',[[-.24,-.012,0],[-.08,.014,.012],[.08,.012,-.01],[.24,-.012,.006]],.0085); });

let shapes;
export function layingHen(root,kit,item) {
  shapes ??= { hen:henShapes(), fine:egg(22,14), low:egg(11,8), straw:straw() };
  const { group,mesh,batch,sign }=kit, view={ width:8,height:7.4,dir:[0,3.1,10],look:[0,0,0],halo:'#ffb27a' };
  const all=group(root), frame=framing(all,view.dir,7.7,6.7), hen=group(all), down=matte({side:THREE.DoubleSide,roughness:.9});
  hen.rotation.y=YAW;
  mesh(hen,shapes.hen.body,down);
  const head=group(hen,0,shapes.hen.neck.y+.04,shapes.hen.neck.z); mesh(head,shapes.hen.head,down);
  const shell=matte({roughness:.55}), few=batch(all,shapes.fine,shell,170), many=batch(all,shapes.low,shell,MAX), hay=batch(all,shapes.straw,matte(),620);
  const shade=blot(all,1,1,'#3d0d1c',.6,.004), warm=blot(all,1,1,'#e9a93f',.75,.008);
  const tones=['#f6e9d6','#ecdcc4','#f3e3cc','#e6d3b8'];
  let want=0, now=0, drawn=-1, R=.8, box=null;
  function lay() {
    const count=Math.max(0,Math.ceil(now-1e-6)), last=spots[Math.max(0,count-1)].key;
    R=count?Math.max(.62,last-.06):.62;
    // Diep in de berg ziet niemand een ei; die tekenen we niet.
    const list=count<=170?few:many, seen=[];
    for (let i=0; i<count; i++) if (count<=170||spots[i].R>R-.42) seen.push(i);
    (count<=170?many:few).update(0,()=>{});
    list.update(seen.length,(o,j)=>{
      const i=seen[j], q=spots[i], grow=Math.min(1,Math.max(.05,(now-i)*.5+(now===want?1:.1)));
      o.position.set(q.x,q.y,q.z); o.rotation.set(1.2+rnd(i)*.7,rnd(i*3)*tau,(rnd(i*5)-.5)*.9); o.scale.setScalar(grow);
      return tones[i%4];
    });
    hay.update(620,(o,i)=>{
      const a=i*2.39996, k=rnd(i+5), r=count?R*.93+(k-.35)*.34:.3+.5*Math.sqrt(k);
      o.position.set(Math.sin(a)*r,.02+.09*rnd(i*3)*(1-Math.abs(k-.45)),Math.cos(a)*r); o.rotation.set((rnd(i*7)-.5)*.7,a+(rnd(i)-.5)*1.5,(rnd(i*11)-.5)*.6,'YXZ'); o.scale.setScalar(.8+.5*rnd(i+9)+.12*R);
      return ['#ffffff','#ffe9b8','#e8c27c'][i%3];
    });
    shade.scale.set(R*1.5,1,R*1.45); warm.scale.set(R*1.22,1,R*1.18);
    // Eerst ligt ze tussen de eieren, daarna boven op de berg.
    const up=R<=INNER?0:Math.max(0,RISE*R*(1-.09/(R*R))-.06)*Math.min(1,(R-INNER)*6);
    hen.position.y=up;
    box=[[-R,R,0,RISE*R*.6,-R*.8,R*.8],[-.62,.62,up,up+1.4,-.55,.55]];
  }
  if (item.signs) want=now=130;
  lay();
  if (item.signs) [['+',-.42,.2,.78],['×',.42,.2,.84],['−',.05,.17,.9]].forEach(([mark,x,y,z])=>{
    const near=spots.slice(0,130).filter(q=>q.y>.12).reduce((a,b)=>Math.hypot(a.x-x,a.y-y,a.z-z)<Math.hypot(b.x-x,b.y-y,b.z-z)?a:b);
    const spot=group(all,near.x,near.y,near.z); spot.lookAt(V(...view.dir).multiplyScalar(50)); spot.translateZ(.06);
    const one=mesh(spot,shapes.fine,matte({roughness:.55,color:'#f6e9d6'})); one.rotation.z=.35; one.scale.setScalar(1.3);
    sign(spot,'#c9a06c',mark,0,0,.094,.096,.03);
  });
  return {
    ...view,
    set(n) { if (item.signs) return; want=n?tamed(n,EXACT,MAX):0; if (!n) now=0; },
    update(t,dt) {
      now+=(want-now)*glide(dt,6); if (Math.abs(want-now)<.04) now=want;
      if (now!==drawn) { drawn=now; lay(); }
      frame(box);
      hen.scale.set(1+.012*Math.sin(t*1.9),1+.016*Math.sin(t*1.9),1+.008*Math.sin(t*1.9));
      // Rustig rondkijken, met af en toe het rukje dat bij een kip hoort.
      const look=.35*Math.sin(t*.45)+.12*Math.sign(Math.sin(t*.9))*Math.min(1,Math.abs(Math.sin(t*.9))*6);
      head.rotation.set(.05*Math.sin(t*.7),.28+look*.7,.05*Math.sin(t*.53),'YXZ');
    },
  };
}
