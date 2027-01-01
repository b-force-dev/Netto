// Een Amerikaanse oehoe op een tak in de nacht. Hoe verder je gokt, hoe verder de muis op haar takje langs het hek de heuvel op staat, en hoe verder de kop draait.
// Aan de paaltjes en de sparren zie je de afstand.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { bake } from '../craft.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { rnd, V } from '../worlds.js';
import { glide } from './flow.js';
import { ground, mood } from './growth.js';
import { tau } from './kit.js';

const BROWN='#8a5a38', DARK='#4b2d22', CREAM='#f3e0bf', TAN='#c08d5c', AMBER='#ffab25';
/* Eén veer: smal blad, iets gebogen, punt omlaag (-y) en voorkant naar +z. mark(u, v) geeft de kleur per punt, 0..1. */
function quill(mark,round=.62) {
  const pos=[], clr=[], idx=[], rows=6, cols=4;
  for (let i=0;i<=rows;i++) for (let j=0;j<=cols;j++) {
    const u=i/rows, v=j/cols*2-1, w=.5*Math.sin(Math.min(1,.2+u*.8)*Math.PI*round+(1-round)*.5)*(u>.8?Math.sqrt(Math.max(0,1-((u-.8)/.2)**2))*.999+.001:1);
    pos.push(v*w,-u,.1*Math.sin(u*2.4)-.13*v*v*(.4+u)); const k=mark(u,Math.abs(v)); clr.push(k,k,k);
    if (i<rows&&j<cols) { const p=i*(cols+1)+j; idx.push(p,p+cols+1,p+1,p+1,p+cols+1,p+cols+2); }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const STREAK=()=>quill((u,v)=>v<.2&&u<.86?.3:u>.55&&u<.7?.66:1), EDGED=()=>quill((u,v)=>v<.15?.5:u>.78||v>.8?1.25:.86), LONG=()=>quill((u,v)=>Math.floor(u*7)%2?.62:1.08,.9);

// Legt veren als dakpannen over een vorm: van onder naar boven, zodat de bovenste over de onderste vallen.
const DOWN=V(0,-1,0), X=V(), Y=V(), Z=V();
function lay(form,middle,[low,high,step],size,pick) {
  const list=[];
  let row=0;
  for (let y=low;y<high;y+=step) {
    const probe=form.distance(middle[0]+.9,y,middle[2]), girth=Math.max(.12,.9-Math.max(0,probe))*tau, count=Math.max(5,Math.round(girth/(size*.56))); row++;
    for (let i=0;i<count;i++) {
      const a=(i+(row%2)/2)/count*tau, sx=Math.sin(a), sz=Math.cos(a); let r=1.5;
      for (let k=0;k<26;k++) { const d=form.distance(middle[0]+sx*r,y,middle[2]+sz*r); r-=d*.8; if (d<.002) break; if (r<.02) break; }
      if (r<.05) continue;
      const p=[middle[0]+sx*r,y,middle[2]+sz*r], e=.02, n=V(form.distance(p[0]+e,p[1],p[2])-form.distance(p[0]-e,p[1],p[2]),form.distance(p[0],p[1]+e,p[2])-form.distance(p[0],p[1]-e,p[2]),form.distance(p[0],p[1],p[2]+e)-form.distance(p[0],p[1],p[2]-e)).normalize();
      const look=pick(p,a,list.length); if (!look) continue;
      list.push({ p,n:n.toArray(),...look });
    }
  }
  return list;
}
function plumage(parent,kit,list,geo,skin) {
  const o=kit.batch(parent,geo,skin,list.length);
  o.update(list.length,(o,i)=>{
    const { p,n,s,color,lift=.16,down }=list[i];
    Z.set(...n); Y.copy(down?V(...down):DOWN); Y.addScaledVector(Z,-Y.dot(Z)).normalize(); Z.multiplyScalar(1).addScaledVector(Y,lift).normalize(); Y.addScaledVector(Z,-Y.dot(Z)).normalize().negate(); X.crossVectors(Y,Z);
    o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Z)); o.rotateZ((rnd(i*3)-.5)*.16); o.position.set(...p); o.scale.set(s[0],s[1],s[1]); return color;
  });
  o.mesh.frustumCulled=false;
}
const mixed=(a,b,k)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),k).getHexString();

function trunk() { // lijf zonder kop
  const c=new Clay(CREAM,.14);
  c.ball([0,1.02,.02],[.56,.78,.5]).ball([0,1.5,.0],[.5,.46,.44]).ball([.42,1.08,-.08],[.2,.66,.4],{both:true,rot:[.1,0,.1],k:.08}).ball([0,.45,-.12],[.3,.36,.34]);
  return c;
}
function skullForm() { const c=new Clay(BROWN,.1); c.ball([0,.04,-.07],[.62,.5,.43]).ball([.25,.0,.12],[.33,.35,.2],{both:true}).ball([0,-.2,.02],[.42,.26,.32]); return c; }
function face() {
  const L=[], ring=(s,r0,r1,count,color,z,w)=>{ for (let i=0;i<count;i++) { const a=(i+.5)/count*tau, x=Math.sin(a), y=Math.cos(a), inner=x*s<0; if (inner&&r1>.3) continue; const cup=q=>z+.3*Math.max(0,q-.12)**1.5; L.push([orb(s*.245+x*(r0+r1)/2,.02+y*(r0+r1)/2*1.06,cup((r0+r1)/2)-.17*Math.max(0,s*x)*((r0+r1)/2/.3)**2,w,(r1-r0)*.62,.014,[0,s*x>0?s*.42*Math.abs(x):0,-a],8),typeof color==='function'?color(i,a):color]); } };
  for (const s of [-1,1]) {
    ring(s,.3,.4,30,i=>i%2?DARK:'#5e3a28',.375,.03);
    ring(s,.2,.36,26,i=>i%3?'#ecd3aa':'#d9b685',.395,.031);
    ring(s,.1,.27,22,i=>i%2?'#fbeccd':'#f0d8b0',.412,.028);
    ring(s,.1,.17,18,'#a8703f',.424,.021);
    // Oog: amber met een grote pupil en een lid.
    L.push([orb(s*.245,.02,.385,.135,.135,.1,[0,s*.1,0],28),AMBER,{ gloss:.9 }],[orb(s*.247,.02,.452,.083,.083,.043,[0,s*.1,0],24),'#120b12',{ gloss:1 }],[orb(s*.247-.034,.062,.488,.021,.021,.012,[0,0,0],10),[2.6,2.6,2.6]],[orb(s*.247+.03,-.02,.49,.009,.009,.006,[0,0,0],8),[1.5,1.5,1.6]]);
    L.push([wire([[s*.115,.045,.44],[s*.17,.128,.452],[s*.25,.158,.455],[s*.335,.125,.43],[s*.38,.045,.39]],.021,8,18),DARK]);
    // Lichte wenkbrauwen.
    for (let i=0;i<6;i++) L.push([orb(s*(.05+.045*i),.12+.052*i,.46-.012*i,.022,.075-.004*i,.02,[-.2,0,-s*(.55+.1*i)],8),'#fff3da']);
  }
  // Snavel met borstelveertjes ernaast.
  const c=new Clay('#e9b04a',.02); c.ball([0,-.06,.47],[.05,.075,.06]).limb([0,-.07,.52],[0,-.2,.505],.036,.012,{k:.02}); L.push([c.build({ cell:.014,box:[-.09,-.25,.38,.09,.05,.6],shade:.3 }),null,{ gloss:.5 }]);
  for (const s of [-1,1]) for (let i=0;i<5;i++) L.push([orb(s*(.06+.012*i),-.06-.045*i,.47-.012*i,.017,.075,.014,[-.1,0,s*(.5-.06*i)],8),i%2?'#fff3da':'#e2c293']);
  return join(L);
}
const talons=()=>{ const L=[]; for (const s of [-1,1]) { L.push([orb(s*.22,.2,.12,.115,.19,.12,[.1,0,0],14),'#ecd3aa']); for (let i=0;i<3;i++) { const x=s*.22+(i-1)*.085; L.push([wire([[x*.98,.1,.16],[x,.09,.27],[x+(i-1)*.012,.02,.345],[x+(i-1)*.014,-.08,.35]],.034,8,14),'#d9b685'],[wire([[x+(i-1)*.014,-.07,.352],[x+(i-1)*.015,-.14,.345],[x+(i-1)*.015,-.2,.31]],.019,7,8),'#2a2030',{ gloss:.8 }]); } } return join(L); };
function bough() {
  const c=new Clay('#6f4a3f',.09), bark=(x,y,z)=>(noise(x*1.9,y*9,z*9)-.5)*.075+(noise(x*4,y*17+3,z*17)-.5)*.04;
  c.tube([[-3.3,-.42,-.12],[-2.1,-.24,.02],[-.8,-.2,.12],[.5,-.19,.12],[1.15,-.10,.03],[1.72,.10,-.08]],[.3,.27,.24,.215,.16,.085]).tube([[-1.55,-.22,.06],[-2.0,.25,-.12],[-2.55,.52,-.2]],[.12,.08,.045]).ball([-1.1,-.12,.24],[.12,.1,.08],{k:.06}).rough(bark);
  for (let i=0;i<14;i++) c.paint([-3+.45*i,.02,.05],[.35,.12,.3],i%3?'#8d6354':'#54708a',{soft:1,power:.42});
  const L=[[c.build({ cell:.045,box:[-3.7,-.85,-.55,2.95,.75,.55],shade:.8 })]];
  const leaf=(x,y,z,a,s,color)=>{ const g=quill((u,v)=>v<.12?.75:1,.8); g.deleteAttribute('color'); g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(.5,a*.4,a)),V(s*.62,s,s))); L.push([g,color]); };
  [[-2.55,.52,-.2,2.2,.42],[-2.42,.5,-.16,-2.6,.36],[-2.25,.4,-.12,3.0,.34],[1.72,.12,-.07,2.0,.4],[1.60,.06,-.03,2.9,.36]].forEach(([x,y,z,a,s],i)=>leaf(x,y,z,a,s,i%2?'#5f8f6a':'#79a86f'));
  return join(L);
}
const mouse=()=>{
  const c=new Clay('#c9a384',.05); c.ball([0,.17,-.08],[.145,.15,.22]).ball([0,.19,.12],[.105,.11,.13]).limb([0,.19,.18],[0,.165,.31],.075,.028,{k:.04}).ball([.07,.05,.06],[.035,.045,.055],{both:true,k:.03}).ball([.1,.06,-.15],[.05,.05,.09],{both:true,k:.03}).paint([0,.04,0],[.12,.09,.3],'#fff0dc',{soft:.5});
  const L=[[c.build({ cell:.019,box:[-.2,-.02,-.34,.2,.36,.36],shade:.7 })],[orb(0,.168,.335,.017,.016,.014,[0,0,0],10),'#e98a86'],[wire([[0,.12,-.28],[.05,.09,-.4],[.02,.12,-.56],[-.08,.2,-.68],[-.05,.3,-.78]],.013,6,26),'#e0a493']];
  for (const s of [-1,1]) { L.push([orb(s*.088,.315,.09,.075,.078,.02,[-.1,s*.35,0],16),'#b98d70'],[orb(s*.088,.315,.103,.055,.058,.014,[-.1,s*.35,0],14),'#f0b3a2'],[orb(s*.058,.215,.222,.019,.021,.019,[0,0,0],10),'#170f14',{ gloss:1 }],[orb(s*.063,.224,.236,.006,.006,.005,[0,0,0],6),[2.5,2.5,2.5]]); for (let i=0;i<3;i++) L.push([wire([[s*.03,.165,.31],[s*.1,.17+.02*(i-1),.33],[s*.17,.18+.045*(i-1),.31]],.0028,4,6),'#fff3e2']); }
  return join(L);
};
const twig=()=>bake((g,{ curve })=>{ curve(g,'#a47455',[[-.5,.02,.12],[-.15,.045,.05],[.2,.03,.02],[.62,.06,-.1]],.03); curve(g,'#a47455',[[.2,.03,.02],[.4,.1,.12],[.55,.13,.2]],.017); });
const pine=k=>bake((g,{ mesh,rod })=>{ rod(g,'#3b2f6d',[0,0,0],[0,1.2,0],.07); for (let i=0;i<5;i++) mesh(g,new THREE.ConeGeometry(.78-.13*i,.95,9,1),i%2?'#3f3f8f':'#383786',0,.95+i*.52,0).rotation.y=i+k; });

// Het pad slingert van onder de tak de heuvel op; s: eenheden langs het pad.
const PATH=new THREE.CatmullRomCurve3([V(1.55,0,1.9),V(1.95,0,.2),V(2.75,0,-4),V(3.1,0,-10),V(3.0,0,-16),V(4.9,0,-24),V(5.2,0,-34),V(8.4,0,-48),V(8.0,0,-62),V(11.5,0,-80)]), TRAIL=Array.from({ length:61 },(_,i)=>PATH.getPointAt(i/60));
const off=(x,z)=>TRAIL.reduce((d,p)=>Math.min(d,Math.hypot(p.x-x,p.z-z)),99);
const post=()=>bake((g,{ rod,ball,box })=>{ rod(g,'#8b74c4',[0,-.2,0],[0,.92,0],.085); ball(g,'#e6dcff',0,.93,0,.10,.05,.10); });

let shapes;
export function owl(root,kit,item) {
  mood(root,{ sky:1.2,key:2.5,rim:3.3,skyColor:'#cfd2ff',groundColor:'#4b3a86',keyColor:'#ffe9cd',rimColor:'#a9b8ff',from:[-3.5,6,8] });
  if (!shapes) { const b=trunk(), h=skullForm(); shapes={ b,h,body:join([[b.build({ cell:.055,box:[-.85,.0,-.7,.85,2.1,.7],shade:.7 })]]),head:join([[h.build({ cell:.05,box:[-.75,-.6,-.65,.75,.65,.6],shade:.6 })]]),face:face(),feet:talons(),bough:bough(),mouse:mouse(),twig:twig(),pine:pine(0),post:post() }; }
  const plain=matte(), feather=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.8,side:THREE.DoubleSide });
  // Maan met zachte vlekken en een paar sterren.
  const moon=kit.group(root,-14.5,11.6,-92), disc=kit.mesh(moon,new THREE.CircleGeometry(1.75,64),new THREE.MeshBasicMaterial({ color:'#ffdc9c' }));
  for (const [x,y,r] of [[-.5,.45,.42],[.35,.7,.26],[.55,-.2,.36],[-.35,-.6,.3],[.1,.1,.2],[-.95,-.15,.2]]) kit.mesh(moon,new THREE.CircleGeometry(r,28),new THREE.MeshBasicMaterial({ color:'#e8b970',transparent:true,opacity:.6 }),x,y,.01);
  const shine=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#ffdf9a',transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false })); shine.position.z=-1; shine.scale.set(8.5,8.5,1); moon.add(shine); moon.scale.setScalar(4.95); disc.renderOrder=0;
  kit.batch(root,new THREE.SphereGeometry(1,6,4),kit.flat('#fff4da'),70).update(70,(o,i)=>{ o.position.set((rnd(i*3)-.5)*100,4+28*rnd(i*5),-110); if (Math.hypot(o.position.x+17,o.position.y-13)<13) o.position.y=-9; o.scale.setScalar(.08+.15*rnd(i*7)); });
  // Bosgrond die naar achteren oploopt.
  const wood=kit.group(root), a=new THREE.Color('#4a3aa6'), b=new THREE.Color('#6b57c4'), tone=new THREE.Color(), rise=z=>-3.05+.044*(2-z+Math.hypot(2-z,5))-.00018*Math.max(0,-20-z)**2, floor=(x,z)=>rise(z)+.16*noise(x*.6+3,1,z*.6);
  ground(wood,{ rx:70,rz:96,fade:.30,rings:90,sides:96,height:(x,z)=>floor(x,z),color:(x,z)=>tone.copy(a).lerp(b,noise(x*.8,2,z*.8)) });
  const far=[]; for (let i=0;i<150;i++) { const q=i<46?0:rnd(i*7), z=i<46?-9-7*rnd(i*7):-18-62*q, x=(rnd(i*3)-.5)*(i<46?24:30+75*q); if (off(x,z)>(i<46?1.9:2.6)) far.push([x,z,i]); }
  kit.batch(wood,shapes.pine,plain,far.length).update(far.length,(o,i)=>{ const [x,z,k]=far[i]; o.position.set(x,floor(x,z)-.1,z); o.rotation.y=k; o.scale.setScalar((.75+.5*rnd(k))*(k<46?1:1.35)); return ['#ffffff','#dcd8ff','#c4c2f4'][k%3]; });

  const perch=kit.group(root,-.35,-1.45,0); kit.mesh(perch,shapes.bough,plain);
  const bird=kit.group(perch,0,.02,.0); bird.scale.setScalar(1.24); bird.rotation.y=.1;
  kit.mesh(bird,shapes.body,plain); kit.mesh(bird,shapes.feet,plain);
  const front=a=>Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));
  plumage(bird,kit,lay(shapes.b,[0,1,0],[.36,1.86,.115],.24,(p,q,i)=>{ if (front(q)>.95) return null; const k=rnd(i*5); return { s:[.2,.27],color:mixed(CREAM,k>.6?'#dcb88a':'#fff3dc',.6),lift:.12 }; }),STREAK(),feather);
  plumage(bird,kit,lay(shapes.b,[0,1,-.02],[.42,1.92,.12],.26,(p,q,i)=>{ const f=front(q); if (f<.85) return null; const k=rnd(i*5), wing=f>1&&f<2.3; return { s:[.24,wing?.36:.3],color:mixed(k>.5?BROWN:TAN,wing&&k>.8?CREAM:DARK,k*.5),lift:.13 }; }),EDGED(),feather);
  // Slagpennen en staart.
  const long=[]; for (const s of [-1,1]) for (let i=0;i<8;i++) long.push({ p:[s*(.6-.052*i),.86-.05*i,-.12-.052*i],n:[s*(1-.09*i),.05,-.12-.08*i],s:[.21,.84],color:i%2?BROWN:'#7a4b31',lift:-.06,down:[-s*.12,-1,-.24] }); for (let i=0;i<7;i++) long.push({ p:[(i-3)*.085,.42,-.36-.01*Math.abs(i-3)],n:[(i-3)*.06,.1,-1],s:[.2,.98],color:i%2?BROWN:TAN,lift:.0,down:[(i-3)*.03,-1,-.22] });
  plumage(bird,kit,long,LONG(),feather);
  const head=kit.group(bird,0,2.02,.04); kit.mesh(head,shapes.head,plain); kit.mesh(head,shapes.face,plain,0,0,.03);
  plumage(head,kit,lay(shapes.h,[0,0,-.04],[-.34,.53,.085],.17,(p,q,i)=>{ const f=front(q); if (f<1.02&&p[1]<.36-.1*f||p[2]>.3&&p[1]<.3) return null; const k=rnd(i*7); return { s:[.145,.21],color:mixed(BROWN,k>.55?DARK:TAN,.25+k*.5),lift:.1,down:p[1]>.3?[p[0]*.6,-.25,p[2]<.1?-1:-.5]:undefined }; }),EDGED(),feather);
  // Oorpluimen: de gevraagde uil is de Amerikaanse oehoe, en daaraan herken je hem.
  const tufts=[]; for (const s of [-1,1]) for (let i=0;i<9;i++) { const k=i%5, back=i>4; tufts.push({ p:[s*(.2+.052*k),.4-.03*k-(back?.02:0),back?.02:.12],n:[s*.16,.25,back?-1:1],s:[.115,.56-.07*Math.abs(k-2)],color:i%3===1?TAN:i%2?DARK:BROWN,lift:0,down:[s*(.62-.13*k),1,-.12] }); }
  plumage(head,kit,tufts,EDGED(),feather);
  if (item.signs) for (const [m,x,y,z,ry,rx] of [['+',-.15,1.33,.5,-.2,-.12],['×',.2,.98,.565,.24,.05],['−',-.2,.72,.53,-.26,.22]]) { const g=kit.sign(bird,'#6b3c22',m,x,y,z,.19,.03); g.rotation.set(rx,ry,0,'YXZ'); g.position.z+=.055; }

  const prey=kit.group(root), stick=kit.mesh(prey,shapes.twig,plain), nib=kit.mesh(prey,shapes.mouse,plain,0,.05,0); nib.rotation.y=-2.05; stick.scale.setScalar(1.05);
  const patch=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:glowTexture(),color:'#a79bff',transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending })); patch.position.y=.04; patch.scale.set(3.4,1,2.6); patch.renderOrder=1; prey.add(patch);
  // Een hek langs het pad: paaltjes op gelijke afstand met twee latten ertussen.
  const POSTS=34, fence=Array.from({ length:POSTS },(_,i)=>{ const s=.012+.985*i/(POSTS-1), p=PATH.getPointAt(s), d=PATH.getTangentAt(s); return V(p.x-d.z*1.25,0,p.z+d.x*1.25); }).map(p=>(p.y=floor(p.x,p.z),p));
  kit.batch(wood,shapes.post,plain,POSTS).update(POSTS,(o,i)=>{ o.position.copy(fence[i]); o.rotation.set(.08*(rnd(i)-.5),i,.10*(rnd(i+5)-.5)); o.scale.setScalar(.9+.15*rnd(i*3)); return '#ffffff'; });
  kit.batch(wood,new THREE.BoxGeometry(.045,.10,1),kit.flat('#a793dc'),POSTS*2).update(POSTS*2-2,(o,i)=>{ const a=fence[i>>1], b=fence[(i>>1)+1], y=i%2?.66:.34; o.position.copy(a).lerp(b,.5); o.position.y+=y; o.lookAt(b.x,b.y+y,b.z); o.scale.set(1,1,a.distanceTo(b)); });
  const way=n=>.012+.96*n**.8/(n**.8+130), idle=item.signs?way(18):0, spot=V();
  let want=idle, now=idle, seen=item.signs?1:0, show=seen, first=true;
  return {
    height:6.3,width:5.3,dir:[.5,1.35,10],look:[0,-.15,0],halo:'#a08bff',
    set(n) { want=n?way(n):idle; show=n||item.signs?1:0; if (n&&!seen) now=want; },
    update(t,dt) {
      const k=first?1:glide(dt,3.6); first=false;
      now+=(want-now)*k; seen+=(show-seen)*k;
      PATH.getPointAt(now,spot); const turn=Math.min(1,1.35*Math.sqrt(now)), deep=Math.max(0,-4-spot.z); prey.visible=seen>.02; prey.position.set(spot.x,floor(spot.x,spot.z)-.02,spot.z); prey.scale.setScalar(Math.max(.01,seen)*(1.45+.050*deep));
      nib.position.y=.05+.012*Math.abs(Math.sin(t*3)); nib.rotation.y=-2.05+.12*Math.sin(t*.8);
      const yaw=seen*(.4+.68*turn), pitch=seen*(.34-.36*turn);
      head.rotation.set(pitch+.02*Math.sin(t*.7),yaw+.05*Math.sin(t*.45)*(1-.6*seen),.06*Math.sin(t*.33)+.1*seen*(1-turn),'YXZ');
      const breath=.006*Math.sin(t*1.4); bird.scale.set(1.24*(1+breath),1.24,1.24*(1+breath));
    },
  };
}
