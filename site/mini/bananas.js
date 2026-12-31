/* Een tros bananen aan zijn dikke steel, onder de grote bladeren van de plant. Elke banaan is er één; kam voor kam groeit de tros naar beneden.
   De plekken liggen vast en het hele beeld schaalt mee, zodat de bladeren steeds kleiner lijken. */
import * as THREE from 'three';
import { join, noise, wire } from '../clay.js';
import { loft } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';
import { framing, smooth } from './diorama.js';
import { mood } from './growth.js';

const STEP=.5, EXACT=600, MOST=1500, IDLE=154, mix=(a,b,t)=>a+(b-a)*t;
const tone=(...stops)=>{ const c=stops.map(([x,k])=>[x,new THREE.Color(k)]), out=new THREE.Color(); return x=>{ let i=1; while (i<c.length-1&&c[i][0]<x) i++; const [a,b]=[c[i-1],c[i]]; return out.copy(a[1]).lerp(b[1],smooth(a[0],b[0],x)); }; };

// Middellijn: eerst van de steel af, dan met een bocht omhoog. Lengte 1.
const spine=[]; { let y=0,z=0; for (let i=0;i<=60;i++) { const u=i/60, a=-.42+1.95*smooth(-.1,.95,u); spine.push([y,z,a]); y+=Math.sin(a)/60; z+=Math.cos(a)/60; } }
const on=u=>spine[Math.round(u*60)];
const fat=u=>.031+.083*smooth(.1,.3,u)*(1-smooth(.72,.985,u)*.86)+.012*(1-smooth(0,.06,u));
function banana() {
  const N=10, at=[0,.05,.11,.17,.23,.31,.42,.54,.66,.76,.84,.9,.945,.97,1], skin=tone([0,'#8fae35'],[.12,'#c3cf3c'],[.24,'#ffd93b'],[.82,'#ffdc3e'],[.93,'#d8c743'],[.955,'#4a3a22'],[1,'#30241c']);
  const rings=at.map(u=>{ const [y,z,a]=on(u), r=fat(u)*(u>.96?.8:1); return Array.from({ length:N },(_,j)=>{ const q=j/N*tau, k=r*(1+.055*Math.cos(q*5)*smooth(.2,.35,u)), up=Math.cos(q)*k; return [-Math.sin(q)*k,y+up*Math.cos(a),z-up*Math.sin(a)]; }); });
  const g=loft(rings), P=g.attributes.position, C=new Float32Array(P.count*3);
  for (let i=0;i<P.count;i++) {
    const r=Math.min(at.length-1,Math.floor(i/N)), u=i<at.length*N?at[r]:i===at.length*N?0:1, q=(i%N)/N*tau, c=skin(u), k=(1-.1*Math.abs(Math.cos(q*2.5))*smooth(.2,.35,u))*(1-.12*Math.max(0,Math.cos(q)));
    C.set([c.r*k,c.g*k,c.b*k],i*3);
  }
  g.setAttribute('color',new THREE.BufferAttribute(C,3));
  return join([[g,null,{ gloss:.42 }]]);
}
// Een bananenblad: brede lob met middennerf, zijnerven en een paar scheuren langs de rand.
function leaf(seed,long=4.6,wide=.92,droop=1) {
  const A=54,B=12, pos=[], col=[], idx=[], c=new THREE.Color();
  let y=0, z=0;
  for (let i=0;i<=A;i++) {
    const u=i/A, a=.95-2.35*droop*smooth(.0,1.1,u); y+=Math.sin(a)*long/A; z+=Math.cos(a)*long/A;
    for (let j=0;j<=B;j++) {
      const v=j/B*2-1, s=Math.abs(v), w=wide*(.03+smooth(.02,.24,u)*(1-smooth(.5,1.02,u)**1.6)), side=Math.sign(v), cut=Math.max(0,noise(i*.45+(side+2)*31+seed*7,seed,1)-.7)*2.2*smooth(.35,1,s);
      const fold=.34*s*w-.16*s*s*w+.02*Math.sin(i*1.9+side)*s, x=v*w*(1-cut*.55);
      pos.push(x,y+fold*Math.cos(a)-cut*.12,z-fold*Math.sin(a)+cut*.1*side);
      c.set('#3f8f3c').lerp(new THREE.Color('#86bf4a'),.55*noise(i*.35,s*3,seed)+.16*(i%2)*smooth(.08,.3,s)+.12); if (s<.05) c.set('#c8dc7c'); if (s>.95||u>.985) c.lerp(new THREE.Color('#9a8a3c'),.5);
      col.push(c.r,c.g,c.b);
      if (i<A&&j<B) { const p=i*(B+1)+j, q=p+B+1; idx.push(p,q,p+1,p+1,q,q+1); }
    }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// De paarsrode bloemknop onderaan: schutbladen die over elkaar liggen.
function bud() {
  const L=[], skin=tone([0,'#7d2a4d'],[.5,'#a33b5e'],[1,'#5b2350']);
  for (let k=0;k<5;k++) {
    const rows=[]; for (let i=0;i<=14;i++) { const u=i/14, r=(.27-.022*k)*Math.sin(Math.PI*(.12+.88*u)**.8)**.8+.004, ring=[]; for (let j=0;j<20;j++) { const q=j/20*tau, lip=1+.09*Math.max(0,Math.cos(q-k*2.2)); ring.push([Math.sin(q)*r*lip,-u*(.98-.03*k)+.05*Math.cos(q-k*2.2)*(1-u),-Math.cos(q)*r*lip]); } rows.push(ring); }
    L.push([loft(rows,{ color:(x,y)=>skin(-y+.04*k).toArray() }),null,{ gloss:.35 }]);
  }
  return join(L);
}
function stalk(R) { // de steel groeit mee; hij zit bovenaan vast tussen de bladeren
  const pts=[], end=-(R*STEP+.25), rows=[], c=tone([-3,'#6f9a3a'],[0,'#86ad45'],[1,'#7fa03f']);
  for (let i=0;i<=60;i++) { const u=i/60, y=mix(1.15,end-.5,u); pts.push([.03*Math.sin(y*1.3),y,-.55*smooth(-.1,1.5,y)]); }
  for (const [x,y,z] of pts) { const r=(y>end?.17+.05*smooth(0,1.4,y):mix(.075,.17,smooth(end-.45,end+.05,y))); rows.push(Array.from({ length:14 },(_,j)=>{ const q=j/14*tau; return [x+Math.sin(q)*r,y,z-Math.cos(q)*r]; })); }
  return join([[loft(rows,{ color:(x,y)=>c(y).toArray() }),null,{ gloss:.15 }]]);
}
// Plek van banaan i: kammen van boven naar beneden, elke kam eerst vooraan, in twee rijen.
const spot=(i,per)=>{ const ring=Math.floor(i/per), k=i%per, row=k%2, m=k>>1, half=per/2, side=m%2?1:-1; return { ring,row,a:side*Math.ceil(m/2)*tau/half+(row?Math.PI/half:0)+(ring%2?Math.PI/half*.9:0)+.12*Math.sin(ring*2.1) }; };

let shapes;
export function bananas(root,kit,item) {
  mood(root,{ sky:1.35,key:3,rim:2.6,groundColor:'#6a5ab0',keyColor:'#fff0cf',from:[-4,7,9] });
  shapes??={ banana:banana(),bud:bud(),leaves:[leaf(1),leaf(2,4.2,.86,1.08),leaf(3,3.7,.8,.95)] };
  const { group,mesh }=kit, skin=matte({ roughness:.6 }), green=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.62,side:THREE.DoubleSide });
  const world=group(root), hang=group(world,0,.95,-.3), bunch=group(hang,0,-.95,.3), stem=mesh(bunch,stalk(4),skin), knob=mesh(bunch,shapes.bud,skin);
  const crown=group(world,0,.85,-.62), blades=[[0,-1.62,1],[1,1.5,1],[2,-2.6,.95],[1,2.65,.9],[2,3.3,1]].map(([k,a,s])=>{ const g=group(crown); g.rotation.y=a; const m=mesh(g,shapes.leaves[k],green); m.scale.setScalar(s); return [g,m,a]; });
  const fruit=kit.batch(bunch,shapes.banana,skin,MOST), cols=['#ffffff','#fff3d6','#f3f7c8','#ffeec0'].map(c=>new THREE.Color(c)), lime=new THREE.Color('#c3dc72'), c=new THREE.Color();
  const box=framing(world,DIR,5.7,7.1);
  let want=IDLE, now=IDLE, drawn=-1, size=0, rings=-1;
  function lay() {
    const n=Math.round(tamed(now,EXACT,MOST)), per=32+4*Math.min(6,Math.max(0,Math.floor((n-160)/45)))+4*Math.round(Math.max(0,n-EXACT)/(MOST-EXACT)*7), R=Math.ceil(n/per), wide=per/32;
    if (n===drawn) return; drawn=n;
    fruit.update(n,(o,i)=>{
      const { ring,row,a }=spot(i,per), low=1-.3*smooth(R*.45,R,ring+.5)*smooth(2,5,R), top=1-.1*smooth(1.5,0,ring), s=low*(.93+.16*rnd(i*3)), r=(.13+(wide-1)*.52)*low*top;
      o.rotation.set((row?.4:-.02)+.2*(rnd(i*7)-.5),a+.12*(rnd(i)-.5),.24*(rnd(i*5)-.5),'YXZ'); o.position.set(Math.sin(a)*r,-ring*STEP-(row?.16:0),Math.cos(a)*r); o.scale.setScalar(s);
      return c.copy(cols[i%4]).lerp(lime,Math.min(.6,.42*smooth(R-3,R+.5,ring)*smooth(2,6,R)+.14*rnd(i*11)));
    });
    if (R!==rings) { rings=R; stem.geometry.dispose(); stem.geometry=stalk(R); knob.position.y=-(R*STEP+.25)-.46; }
    size=R;
  }
  if (item.signs) for (const [m,y,turn] of [['+',-.3,.32],['×',-.52,.0],['÷',-.3,-.32]]) { const g=group(knob); g.rotation.y=turn+.12; const r=.262*Math.sin(Math.PI*(.12-.88*y)**.8)**.8; kit.sign(g,'#d1718d',m,0,y,r+.012,.115,.03).rotation.x=y<-.45?.3:0; }
  let first=true, tall=0;
  return {
    height:7.4,width:5.8,dir:DIR,look:[0,0,0],halo:'#a98bff',
    set(n) { want=n||IDLE; },
    update(t,dt) {
      now+=(want-now)*(first?1:glide(dt,9)); if (Math.abs(want-now)<.5) now=want;
      lay();
      tall+=(size-tall)*(first?1:glide(dt,6)); const foot=tall*STEP+1.7, w=1.5+.55*smooth(80,480,drawn)+.5*smooth(500,1500,drawn);
      box([[-w-.35,w+.35,-foot,1.25,-1,1]]);
      hang.rotation.z=.02*Math.sin(t*.8); hang.rotation.x=.012*Math.sin(t*.63);
      blades.forEach(([g,m,a],i)=>{ g.rotation.x=.03*Math.sin(t*.7+i*1.7); g.rotation.y=a+.02*Math.sin(t*.5+i); });
      first=false;
    },
  };
}
const DIR=[1.2,-.2,10];
