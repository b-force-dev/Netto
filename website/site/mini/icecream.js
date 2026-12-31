/* Een ijshoorntje met een veel te hoge toren bolletjes. Elk bolletje telt; eerst recht omhoog, daarna krult de toren als een kurkentrekker de lucht in. */
import * as THREE from 'three';
import { join, orb, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';
import { framing, smooth } from './diorama.js';
import { mood } from './growth.js';
import { Body, noise } from './anatomy.js';

const IDLE=7, FINE=26, EXACT=220, MOST=420, STEP=.74, RIM=2.02;
const FLAVOURS=['#ff9fae','#fff0c9','#a9dba0','#8a5a42','#b9a3ea','#ffd071','#f7f0e6','#ff8f6b','#9adbd6','#e9b98a'];
function scoop(cell) {
  const c=new Body('#ffffff',.06); c.ball([0,.04,0],[.5,.47,.5]);
  // Rafelige kraag waar de lepel losliet, met hier en daar een druppel.
  for (let i=0;i<13;i++) { const a=i/13*tau+.3*rnd(i), r=.445+.04*rnd(i*3); c.ball([Math.sin(a)*r,-.215-.05*rnd(i*5),Math.cos(a)*r],[.115+.04*rnd(i*7),.075+.03*rnd(i*11),.115],{ k:.075 }); }
  c.limb([.16,-.2,.45],[.19,-.4,.44],.062,.05,{ k:.05 }).limb([-.4,-.2,-.25],[-.4,-.36,-.24],.055,.045,{ k:.05 }).ball([0,-.26,0],[.4,.13,.4],{ k:.08 });
  c.rough((x,y,z)=>{ const e=noise(x*7+3,y*13,z*7), f=noise(x*19,y*24+5,z*19); return .035*(e-.55)+.024*(f-.5)-.012*Math.max(0,.36-noise(x*11+9,y*30,z*11))*2; });
  return join([[c.build({ cell,box:[-.68,-.52,-.68,.68,.6,.68],shade:.5,reach:7 }),null,{ gloss:.22 }]]);
}
// Wafel: schuin rooster van ribbels op een kegel, met een dikkere rand en de naad waar hij is opgerold.
function cone() {
  const A=120, B=84, H=2.0, pos=[], col=[], idx=[], hi=new THREE.Color('#e9ae62'), lo=new THREE.Color('#b06f30'), c=new THREE.Color();
  for (let i=0;i<=B;i++) for (let j=0;j<A;j++) {
    const v=i/B, a=j/A*tau, y=v*H, R=.035+.455*v+.012*Math.sin(a*2), g=(q)=>Math.abs(((q%1)+1)%1-.5)*2, u=a/tau*13, k=Math.max(smooth(.62,.95,g(u+v*5.4)),smooth(.62,.95,g(u-v*5.4))), seam=smooth(.0,.06,((a+v*.5)/tau+.72)%1), lip=smooth(.93,.965,v), r=R+.026*k*(1-lip)*smooth(.02,.2,v)+.03*lip+.018*seam;
    pos.push(Math.sin(a)*r,y,Math.cos(a)*r); c.copy(lo).lerp(hi,.35+.65*Math.max(k,lip)).multiplyScalar(.86+.2*noise(Math.sin(a)*6,y*5,Math.cos(a)*6)); col.push(c.r,c.g,c.b);
    if (i<B) { const p=i*A+j, q=i*A+(j+1)%A; idx.push(p,q,p+A,q,q+A,p+A); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals();
  return join([[g],[new THREE.CylinderGeometry(.485,.44,.12,48).translate(0,1.9,0),'#a5672d']]);
}
// Standaardje van messing op een marmeren voet.
const stand=()=>bake((g,{ disc,ring,rod,ball,lathe })=>{
  const s=(m,k=.75)=>shine(m,k); s(lathe(g,'#efe9e2',[[0,-.62],[.98,-.62],[1.03,-.58],[1.03,-.5],[.97,-.44],[0,-.44]],72),.6); s(lathe(g,'#d9a44e',[[0,-.44],[.3,-.44],[.3,-.4],[.14,-.36],[.07,-.32],[.055,-.1],[.09,-.04],[.05,0],[0,.0]],48));
  const r=ring(g,'#d9a44e',0,.86,0,.275,.03); r.rotation.x=Math.PI/2; s(r); for (let i=0;i<3;i++) { const a=i/3*tau+.5; s(rod(g,'#d9a44e',[Math.sin(a)*.62,-.4,Math.cos(a)*.62],[Math.sin(a)*.285,.86,Math.cos(a)*.285],.024)); s(ball(g,'#d9a44e',Math.sin(a)*.62,-.4,Math.cos(a)*.62,.045)); }
});
const cherry=()=>join([[orb(0,.17,0,.2,.185,.2,[0,0,0],26),'#c4202f',{ gloss:1 }],[orb(0,.335,0,.05,.02,.05),'#8f1822',{ gloss:.4 }],[wire([[0,.32,0],[.03,.5,0],[.13,.72,.02],[.28,.86,.03]],.016,7,18),'#6f8a3a',{ gloss:.3 }]]);

let shapes;
export function iceCream(root,kit,item) {
  mood(root,{ sky:1.55,key:2.7,rim:2.5,groundColor:'#7f93c8',keyColor:'#fff1dc',from:[-4,7,8] });
  shapes??={ fine:scoop(.045),light:scoop(.095),cone:cone(),stand:stand(),cherry:cherry() };
  const { group,mesh,batch }=kit, S=shapes, skin=matte({ roughness:.6 }), world=group(root), foot=group(world); mesh(foot,S.stand,skin); mesh(foot,S.cone,skin);
  const near=batch(world,S.fine,skin,FINE), many=batch(world,S.light,skin,MOST), top=mesh(world,S.cherry,skin), shade=blot(world,1.7,1.4,'#0a1a48',.5,-.62), box=framing(world,DIR,5.7,7.2);
  if (item.signs) for (const [m,y,a] of [['+',1.5,-.3],['×',1.16,.34]]) { const g=group(foot); g.rotation.y=a+.12; kit.sign(g,'#ffe3ad',m,0,y,.035+.455*y/2+.04,y<1.2?.19:.22,.04).rotation.x=-.22; }
  // Weg van de toren: per bolletje een plek en een richting. Hoe meer bolletjes, hoe wijder de krul.
  const spot=[], X=V(), Y=V(), Z=V(), M=new THREE.Matrix4(), Q=new THREE.Quaternion(), P=V();
  for (let i=0;i<=MOST+1;i++) spot.push({ p:V(),up:V(0,1,0) });
  let wide=0, high=0;
  function lay(n) {
    const full=.62*smooth(3,12,n)+.75*smooth(12,34,n)+1.75*smooth(34,150,n)+2.5*smooth(140,MOST,n); let y=RIM+.13, a=.6; wide=0;
    for (let i=0;i<=n;i++) {
      const A=full*smooth(.5,Math.min(17,7+n*.1),i)*(1+.1*Math.sin(i*.21+1)), turn=Math.min(.5,STEP*(n>40?.992:.9)/Math.max(.01,A)), lift=Math.sqrt(Math.max(.0004,STEP*STEP-(A*turn)**2));
      spot[i].p.set(Math.cos(a)*A-Math.cos(.6)*full*0,y,Math.sin(a)*A*.96); wide=Math.max(wide,A); a+=turn; y+=Math.max(lift,A>1.2?1.3*turn/tau:0);
    }
    for (let i=0;i<=n;i++) { const s=spot[i], q=spot[Math.min(n,i+1)].p, r=spot[Math.max(0,i-1)].p; s.up.copy(q).sub(r); if (s.up.lengthSq()<1e-6) s.up.set(0,1,0); s.up.normalize(); if (i===0) s.up.lerp(V(0,1,0),.6).normalize(); }
    high=spot[Math.max(0,n-1)].p.y+.95;
  }
  let want=IDLE, now=IDLE, laid=-1, first=true, tall=0, broad=0;
  return {
    height:7.4,width:5.7,dir:DIR,look:[0,0,0],halo:'#8fc4ff',
    set(n) { want=n?tamed(n,EXACT,MOST):IDLE; },
    update(t,dt) {
      now+=(want-now)*(first?1:glide(dt,8)); if (Math.abs(want-now)<.02) now=want;
      const n=Math.min(MOST,Math.ceil(now-1e-4)); if (n!==laid) { laid=n; lay(n); }
      const k=first?1:glide(dt,6); tall+=(high-tall)*k; broad+=(wide-broad)*k; first=false;
      const slack=.5*smooth(2,40,n)+.05*Math.min(2,n/12), bend=(q,h)=>{ const u=Math.max(0,(h-RIM)/Math.max(6,tall-RIM)), w=slack*u*u*(.5+.045*Math.min(24,tall)); q.x+=w*Math.sin(t*.9+u*1.4); q.z+=w*.5*Math.sin(t*.7+1+u); };
      const place=(o,i)=>{
        const { p,up }=spot[i], born=i===n-1?Math.max(.05,1-(n-now)):1; P.copy(p); bend(P,p.y); Y.copy(up); X.set(Math.cos(i*2.4),0,Math.sin(i*2.4)); Z.crossVectors(X,Y).normalize(); X.crossVectors(Y,Z); Q.setFromRotationMatrix(M.makeBasis(X,Y,Z));
        o.position.copy(P); o.quaternion.copy(Q); o.scale.setScalar(born*(.98+.07*rnd(i*3))); return FLAVOURS[(i*7+Math.floor(i/10)*3)%10];
      };
      const some=n<=FINE; near.update(some?n:0,place); many.update(some?0:n,place);
      const last=spot[n-1]; P.copy(last.p); bend(P,last.p.y); top.position.copy(P).addScaledVector(last.up,.47); top.quaternion.setFromUnitVectors(V(0,1,0),last.up); 
      const w=Math.max(1.35,broad+.75); box([[-w,w,-.62,Math.max(5.2,tall),-1,1]]);
    },
  };
}
const DIR=[1.4,1.1,10];
