// Een draaikubus. Elke zet is één draai van één laag; bij de onthulling draait hij zichzelf in precies zoveel zetten goed.
import * as THREE from 'three';
import { blot } from '../studio.js';
import { rnd, V, clamp } from '../worlds.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { lacquer } from './lacquer.js';

const HOME=7.4, MANY=90, GAP=1.03, HALF=Math.PI/2;
const FACES=[[V(1,0,0),'#f04a34'],[V(-1,0,0),'#ff9a1f'],[V(0,1,0),'#fff4dc'],[V(0,-1,0),'#ffd21f'],[V(0,0,1),'#16a36a'],[V(0,0,-1),'#2a62e8']];
// Vaste reeks zetten: nooit twee keer achter elkaar dezelfde as, dus elke zet verandert echt iets.
const MOVES=[]; for (let i=0, was=-1; i<MANY; i++) { let axis=Math.floor(rnd(i*5+3)*3); if (axis===was) axis=(axis+1+(i&1))%3; was=axis; const layer=[1,-1,1,0,-1,1][Math.floor(rnd(i*7+1)*6)]; MOVES.push([axis,layer,rnd(i*3+8)<.5?1:-1]); }
MOVES[0]=[1,1,1]; MOVES[1]=[0,1,-1]; MOVES[2]=[2,1,1];

function rounded(w,h,d,r,seg=4) { // doos met echt ronde randen
  const g=new THREE.BoxGeometry(1,1,1,seg*2+1,seg*2+1,seg*2+1), p=g.attributes.position, n=g.attributes.normal, s=V(w/2-r,h/2-r,d/2-r), q=V(), k=2*seg+1;
  const bend=c=>{ const i=Math.round((c+.5)*k), e=i<=seg?i-seg:i-seg-1; return e/seg; };
  for (let i=0; i<p.count; i++) {
    const a=[p.getX(i),p.getY(i),p.getZ(i)], b=a.map(bend), side=a.map(c=>c>0?1:-1);
    q.set(...b.map(v=>Math.tan(v*Math.PI/4))).normalize(); n.setXYZ(i,q.x,q.y,q.z);
    p.setXYZ(i,side[0]*s.x+q.x*r,side[1]*s.y+q.y*r,side[2]*s.z+q.z*r);
  }
  return g;
}
let shapes;
export function turningCube(root,kit,item) {
  shapes ??= { body:rounded(1,1,1,.13),tile:rounded(.83,.83,.075,.036,3) };
  const { group,mesh,sign }=kit;
  mood(root,{sky:1.5,key:2.8,rim:3.1,skyColor:'#eef0ff',groundColor:'#4a35a8',keyColor:'#fff0dc',rimColor:'#a48bff',from:[-5,9,8]});
  const all=group(root), body=lacquer({color:'#17152a',shine:.8,roughness:.5,sky:'#8d86ff',key:'zwart'}), paint=lacquer({sky:'#c9c2ff',roughness:.36,shine:.9,key:'tegel'});
  const cubes=new THREE.InstancedMesh(shapes.body,body,27), tiles=new THREE.InstancedMesh(shapes.tile,paint,54);
  for (const m of [cubes,tiles]) { m.frustumCulled=false; all.add(m); }
  const parts=[], stickers=[], tone=new THREE.Color();
  for (let x=-1; x<=1; x++) for (let y=-1; y<=1; y++) for (let z=-1; z<=1; z++) parts.push({ home:V(x,y,z),at:V(),turn:new THREE.Quaternion(),axis:V(rnd(x+y*3+z*9+20)-.5,rnd(x*5+y+z*7+40)-.5,rnd(x+y*7+z*3+60)-.5).normalize(),far:.7+.6*rnd(x*3+y*5+z*11+90),frame:new THREE.Matrix4() });
  parts.forEach((p,i)=>FACES.forEach(([n,c])=>{ if (p.home.dot(n)<.5) return; stickers.push([i,new THREE.Matrix4().compose(n.clone().multiplyScalar(.503),new THREE.Quaternion().setFromUnitVectors(V(0,0,1),n),V(1,1,1))]); tiles.setColorAt(stickers.length-1,tone.set(c)); }));
  let marks=[];
  const spin=new THREE.Quaternion(), one=V(1,1,1), pos=V(), q=new THREE.Quaternion(), M=new THREE.Matrix4(), axes=[V(1,0,0),V(0,1,0),V(0,0,1)];
  const twist=(p,[axis,layer,way],k)=>{ if (Math.round(p.at.getComponent(axis))!==layer) return false; spin.setFromAxisAngle(axes[axis],way*HALF*k); return true; };
  function pose(count,loose,t,idle) {
    const whole=Math.floor(count+1e-6), part=count-whole;
    for (const p of parts) {
      p.at.copy(p.home); p.turn.identity();
      for (let i=0; i<whole; i++) if (twist(p,MOVES[i%MANY],1)) { p.at.applyQuaternion(spin).round(); p.turn.premultiply(spin); }
      pos.copy(p.at).multiplyScalar(GAP); q.copy(p.turn);
      const now=part>1e-4?MOVES[whole%MANY]:null;
      if (now&&twist(p,now,part)) { pos.applyQuaternion(spin); q.premultiply(spin); }
      else if (idle&&twist(p,[1,1,1],idle)) { pos.applyQuaternion(spin); q.premultiply(spin); }
      if (loose) { const out=1+loose*(1.25+.2*p.far); pos.multiplyScalar(out).addScaledVector(p.axis,loose*(.12+.06*Math.sin(t*.9+p.far*9))); spin.setFromAxisAngle(p.axis,loose*(1.5*p.far+.3*Math.sin(t*.5+p.far*7))); q.premultiply(spin); }
      p.frame.compose(pos,q,one);
    }
    parts.forEach((p,i)=>cubes.setMatrixAt(i,p.frame));
    stickers.forEach(([i,m],k)=>tiles.setMatrixAt(k,M.multiplyMatrices(parts[i].frame,m)));
    for (const [i,m,g] of marks) { g.matrix.multiplyMatrices(parts[i].frame,m); g.matrixWorldNeedsUpdate=true; }
    cubes.instanceMatrix.needsUpdate=true; tiles.instanceMatrix.needsUpdate=true;
  }
  // Tekens als reliëf op vier tegels die naar voren wijzen, in een donkerder tint van dezelfde kleur.
  if (item.signs) {
    pose(HOME|0,0,0,0);
    marks=[['+',V(0,0,1),V(0,0,1)],['×',V(1,0,1),V(1,0,0)],['÷',V(0,1,1),V(0,1,0)],['−',V(-1,-1,1),V(0,0,1)]].map(([m,spot,n])=>{
      const i=parts.findIndex(p=>p.at.equals(spot)), inner=n.clone().applyQuaternion(parts[i].turn.clone().invert()).round(), f=FACES.find(([a])=>a.equals(inner));
      const up=V(0,n.y?0:1,n.y?-1:0), stand=new THREE.Matrix4().makeBasis(V().crossVectors(up,n),up,n).setPosition(n.clone().multiplyScalar(.503)), own=new THREE.Matrix4().makeRotationFromQuaternion(parts[i].turn).invert().multiply(stand);
      const g=group(all); sign(g,'#'+tone.set(f[1]).multiplyScalar(.52).getHexString(),m,0,0,.05,.5,.05); g.matrixAutoUpdate=false; return [i,own,g]; });
  }
  const shade=blot(root,2.9,1.7,'#0b0630',.55,-3.2);
  let want=0, now=0, loose=0, aim=0, solved=false, speed=6;
  return {
    height:6.7,width:6.4,dir:[0,3.4,10],look:[0,-.12,0],halo:'#8f7bff',
    set(n,real) {
      const top=Math.min(n,MANY); aim=n>MANY?.06+.44*smooth(1.9,6.5,Math.log10(n)):0;
      // Onthulling: begin door elkaar en draai terug naar een nette kubus.
      if (real&&n) { now=top; want=0; solved=true; } else { if (solved) now=0; want=top; solved=false; }
      if (!n) now=0;
      speed=clamp(Math.abs(want-now)/(real?4.4:1.9),real?1.5:2.6,48);
    },
    update(t,dt) {
      if (item.signs) pose(HOME+.05*Math.sin(t*.5),0,t,0);
      else {
        if (dt) { const step=dt*speed; now=Math.abs(want-now)<=step?want:now+Math.sign(want-now)*step; loose+=(aim-loose)*(1-Math.exp(-dt*3)); if (loose<.002&&!aim) loose=0; } else { now=want; loose=aim; }
        const w=Math.floor(now+1e-6), f=now-w, soft=f*f*(3-2*f);
        pose(w+soft,loose,t,now||solved?0:.3+.12*Math.sin(t*.6));
      }
      const shake=loose*.02*Math.sin(t*31);
      all.rotation.set(.12+.03*Math.sin(t*.5)+shake,-.66+.12*Math.sin(t*.33),.03*Math.sin(t*.41)); all.position.y=.08*Math.sin(t*.8); all.scale.setScalar(1.2/(1+.62*loose));
      shade.scale.set(2.9*(1+.3*loose),1,1.7*(1+.3*loose)); shade.material.opacity=.55-.25*loose;
    },
  };
}
