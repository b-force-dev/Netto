// Een effen rood blikje met druppels, op ware grootte naast suikerklontjes van vier gram.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { follow, framing } from './diorama.js';
import { tamed } from './flow.js';
import { mood } from './growth.js';

// Maten in centimeters.
const HIGH=12.2, WIDE=3.3, EDGE=1.6, STEP=1.63, EACH=4, MOST=1300;
const BODY=[[2.9,.5],[3.0,.52],[3.12,.8],[3.22,1.1],[WIDE,1.5],[WIDE,10.35],[3.18,10.75],[2.78,11.55],[2.72,11.75]];
const can=()=>bake((g,{ lathe,ring,disc,box,ball })=>{
  const s=(m,k=1)=>shine(m,k), tin='#dfe5ee', dim='#aeb8c8';
  s(lathe(g,'#d81f2c',BODY,72),.9); s(lathe(g,dim,[[0,.7],[1.9,.5],[2.2,.2],[2.42,.04],[2.66,.05],[2.86,.3],[3.0,.52],[2.9,.6]],64),.8);
  s(lathe(g,tin,[[2.7,11.7],[2.84,11.93],[2.88,12.1],[2.8,12.2],[2.7,12.12],[2.62,11.78]],72),1); s(lathe(g,'#8f9bb0',[[2.62,11.78],[2.5,11.52],[2.36,11.5]],72),.7); s(lathe(g,'#c3ccd9',[[2.36,11.5],[2.26,11.66],[0,11.7]],72),.7);
  for (const y of [1.62,10.28]) { const m=s(ring(g,'#f2d9d6',0,y,0,WIDE-.012,.045)); m.rotation.x=Math.PI/2; }
  // Drinkopening, lipje en klinknagel.
  const lip=s(ring(g,dim,0,11.77,1.18,.78,.045)); lip.rotation.x=Math.PI/2; lip.scale.y=.86;
  s(ball(g,'#c8d0dd',0,11.75,1.18,.74,.045,.64),.6);
  const tab=s(ring(g,tin,0,11.93,-.72,.5,.13)); tab.rotation.x=Math.PI/2; tab.scale.set(1,1.25,.7);
  s(box(g,tin,0,11.93,.12,.98,.1,.72,.05)); s(disc(g,dim,0,11.98,.1,.22,.1,.18,20));
});
// Zachte strepen licht over de volle hoogte, zoals lak dat doet.
function lacquer() {
  const m=matte({ roughness:.42,metalness:.12 }), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{
    base(sh);
    sh.vertexShader='varying vec3 vTin;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTin=position;');
    sh.fragmentShader='varying vec3 vTin;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`
      float a=atan(vTin.x,vTin.z), h=smoothstep(.5,2.2,vTin.y)*(1.-smoothstep(10.2,11.6,vTin.y));
      float streak=.46*exp(-pow((a+.55)/.1,2.))+.2*exp(-pow((a+.86)/.05,2.))+.26*exp(-pow((a-1.28)/.09,2.));
      totalEmissiveRadiance+=vec3(1.,.82,.78)*streak*h; diffuseColor.rgb*=1.-.35*smoothstep(.75,1.25,a)*(1.-smoothstep(1.3,1.6,a));`);
  };
  m.customProgramCacheKey=()=>'lak';
  return m;
}
// Een klontje: kubus met zachte randen en een korrelige huid.
function cube() {
  const g=new THREE.BoxGeometry(1,1,1,3,3,3), p=g.attributes.position;
  const at=v=>Math.abs(v)<.3?Math.sign(v)*.43:Math.sign(v)*.5;
  for (let i=0;i<p.count;i++) { const q=[p.getX(i),p.getY(i),p.getZ(i)], rim=q.filter(v=>Math.abs(v)>.4).length, k=rim===3?.945:rim===2?.972:1; p.setXYZ(i,...q.map(v=>at(v)*(Math.abs(v)>.4?k:1))); }
  // Punten op dezelfde plek delen één richting, zodat de randen zacht glanzen.
  const n=g.attributes.normal, sum=new Map(), key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join();
  for (let i=0;i<p.count;i++) { const k=key(i), v=sum.get(k)||new THREE.Vector3(); sum.set(k,v.add(new THREE.Vector3().fromBufferAttribute(n,i))); }
  for (let i=0;i<p.count;i++) { const v=sum.get(key(i)).clone().normalize(); n.setXYZ(i,v.x,v.y,v.z); }
  return g;
}
function grain() {
  const m=new THREE.MeshStandardMaterial({ color:'#ece8e2',roughness:.85,emissive:'#4d7f8c',emissiveIntensity:.12 });
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vBit; varying float vWho;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBit=position; vWho=float(gl_InstanceID);');
    sh.fragmentShader=`varying vec3 vBit; varying float vWho;
      float bit(vec3 p){ return fract(sin(dot(floor(p),vec3(127.1,311.7,74.7)))*43758.5453); }\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 q=vBit*26.+floor(vWho+.5)*7.3; float see=clamp(1.5-length(fwidth(q)),0.,1.), k=bit(q);
      diffuseColor.rgb*=1.+see*((k-.5)*.2+step(.955,bit(q*1.3+3.))*.35);
      diffuseColor.rgb*=.9+.1*smoothstep(-.5,.2,vBit.y);`);
  };
  return m;
}
// Vaste plekken: een piramide naast het blikje die in de breedte en de hoogte groeit en om het blikje heen loopt.
const HEAP=[6.1,1.1], spots=[];
for (let l=0;l<15;l++) for (let i=-15;i<=15;i++) for (let k=-15;k<=15;k++) {
  const x=HEAP[0]+i*STEP, z=HEAP[1]+k*STEP;
  if (l*STEP<HIGH&&Math.hypot(Math.max(0,Math.abs(x)-EDGE/2),Math.max(0,Math.abs(z)-EDGE/2))<WIDE+.12) continue;
  if (x<4&&z>-3.4) continue; // het blikje blijft van voren vrij
  const ring=Math.max(Math.abs(i+.15),Math.abs(k+.1));
  spots.push([ring+l*1.02+.05*((i*3+k*5+30)%7)/7+(k<0?.12:0),x,l*STEP,z,i*7+k*13+l]);
}
spots.sort((a,b)=>a[0]-b[0]); spots.length=Math.min(spots.length,MOST);

export function soda(root,kit) {
  mood(root,{ sky:1.5,key:2.9,rim:2.5 });
  const dir=[1.5,3.3,10], all=kit.group(root), frame=framing(all,dir,7.2,6.7), walk=follow(9);
  const tin=kit.mesh(all,can(),lacquer());
  // Koude druppels.
  const drop=new THREE.MeshPhongMaterial({ color:'#ffb9b4',transparent:true,opacity:.62,shininess:160,specular:'#ffffff' });
  kit.batch(all,new THREE.SphereGeometry(1,10,8),drop,130).update(130,(o,i)=>{
    const a=-1.5+3.4*((i*.61803+.07*rnd(i*9))%1), y=1.5+8.9*((i*.7548777+.12*rnd(i*13))%1), s=.05+.13*rnd(i*5)**3;
    o.position.set(Math.sin(a)*WIDE,y,Math.cos(a)*WIDE); o.rotation.set(0,a,0); o.scale.set(s,s*(1+.5*rnd(i)),s*.6);
  });
  blot(all,5.2,4.6,'#02282c',.75,.02);
  const shade=blot(all,1,1,'#02282c',.6,.03), heap=kit.batch(all,cube(),grain(),MOST);
  let want=0, first=true, drawn=-1;
  return {
    height:7.4,width:7.4,dir,look:[0,0,0],halo:'#8ff0e2',
    set(n) { want=n; walk.set(n?tamed(n/EACH,520,MOST):0); },
    update(t,dt) {
      const now=walk.step(dt), count=Math.ceil(now-1e-6);
      if (now!==drawn) {
        drawn=now;
        let far=0, top=0;
        heap.update(count,(o,i)=>{
          const [,x,y,z,s]=spots[i], part=i===count-1?Math.max(.12,now-i):1;
          o.position.set(x+(rnd(s)-.5)*.05,y+EDGE*part/2,z+(rnd(s+3)-.5)*.05); o.rotation.y=(rnd(s+9)-.5)*.07; o.scale.set(EDGE,EDGE*part,EDGE);
          far=Math.max(far,x-HEAP[0]); top=Math.max(top,y+EDGE); return ['#ffffff','#f7f6ff','#fff9ec'][((s%3)+3)%3];
        });
        shade.visible=count>0; shade.position.set(HEAP[0],.03,HEAP[1]); shade.scale.set(far+3,1,far+2.6);
        const own=[-WIDE,WIDE,0,HIGH,-WIDE,WIDE], pile=[Math.min(HEAP[0]-far*.75,HEAP[0]-1),HEAP[0]+far*.93+1,0,top*.95,HEAP[1]-far*.8-1,HEAP[1]+far*.7+1];
        frame(count?[[-WIDE-.6,HEAP[0]+3.2,0,HIGH+.4,-WIDE,WIDE],pile]:[[-WIDE*1.5,WIDE*1.5,-1,HIGH+1.2,-WIDE,WIDE]]);
      }
      first=false;
    },
  };
}
