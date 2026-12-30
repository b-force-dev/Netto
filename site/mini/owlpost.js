// Een sneeuwuil bewaakt het manuscript. Elke brief die neerdwarrelt is één uitgever die nee zei.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { framing, smooth } from './diorama.js';
import { glide, tamed } from './flow.js';
import { mood } from './growth.js';
import { farGlow } from './backdrop.js';
import { pelt, coat } from './fur.js';
import { tau } from './kit.js';

const V=(...a)=>new THREE.Vector3(...a), WHITE='#fbf7ef', BROWN='#5d4a3e';
let shapes;

// Eén veer: hangt van de oorsprong naar beneden, bolle kant naar +z. bars: hoeveel donkere dwarsbanden.
function feather(L,W,bars,seed=0) {
  const N=7, M=2, pos=[], tint=[], idx=[], a=new THREE.Color(WHITE), b=new THREE.Color(BROWN), c=new THREE.Color();
  for (let i=0; i<=N; i++) for (let j=-M; j<=M; j++) {
    const k=i/N, v=j/M, w=W*(.55+.45*Math.sin(Math.min(1,k*1.5)*Math.PI/2))*Math.sqrt(Math.max(.03,1-k**6));
    pos.push(v*w/2,-k*L,.05*L*Math.sin(k*2.4)-.13*w*v*v+.02);
    const bar=bars?Math.max(0,Math.cos((k-.8+.05*seed)*bars*tau)-.35)*1.6*(k>.3?1:0)*(1-.25*v*v):0;
    c.copy(a).lerp(b,Math.min(.85,bar)).multiplyScalar(.72+.3*smooth(0,.6,k)-.07*(j===0?1:0)); tint.push(c.r,c.g,c.b);
    if (i<N&&j<M) { const p=i*(2*M+1)+j+M, q=p+2*M+1; idx.push(p,q,p+1,p+1,q,q+1); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const PROFILE=[[0,.5],[.3,.72],[.7,.84],[1.15,.84],[1.55,.74],[1.85,.6],[2.1,.46]];
const girth=y=>{ let i=0; while (i<PROFILE.length-2&&y>PROFILE[i+1][0]) i++; const [a,r]=PROFILE[i], [b,q]=PROFILE[i+1], k=Math.min(1,Math.max(0,(y-a)/(b-a))); return r+(q-r)*k*k*(3-2*k); };
// Plek op het lijf bij hoogte y en hoek a (0 = voorkant), met de veer plat tegen de huid.
function lay(list,g,y,a,out,tip,twist=0) {
  const r=girth(y)+out, slope=(girth(y+.06)-girth(y-.22))/.28, n=V(Math.sin(a),-slope,Math.cos(a)*.92).normalize(), down=V(0,-1,0).addScaledVector(n,-n.dot(V(0,-1,0))).normalize(), x=down.clone().cross(n).normalize();
  const m=new THREE.Matrix4().makeBasis(x.negate(),down.clone().negate(),n); g=g.clone().rotateZ(twist).rotateX(-tip).applyMatrix4(m).translate(Math.sin(a)*r,y,Math.cos(a)*r*.92-.1*(y-.8)*.6);
  list.push([g,null]);
}
function owlBody() {
  const list=[[bake((g,{ lathe })=>{ lathe(g,'#e6dfd2',[[0,-.02],[.42,0],...PROFILE.map(([y,r])=>[r*.95,y+.02]),[0,2.2]],36).scale.z=.92; }).translate(0,0,.03),null]];
  const plain=[0,1].map(i=>feather(.44,.27,0,i)), flecked=[0,1,2].map(i=>feather(.44,.27,1.15,i)), barred=[0,1,2].map(i=>feather(.52,.3,2.1,i)), long=[0,1,2].map(i=>feather(1.35,.3,5,i));
  for (let k=0; k<13; k++) { const y=.36+k*.142, n=Math.round(tau*girth(y)/.2); for (let i=0; i<n; i++) { const a=(i+(k%2)*.5)/n*tau; if (Math.cos(a)<-.55) continue; const open=Math.abs(Math.sin(a))<.75, spot=rnd(i*7+k*31)<(open?.34:.7)&&k<11; lay(list,(spot?flecked:plain)[(i+k)%2],y,a+.05*(rnd(i+k*9)-.5),0,.1+.05*rnd(i*3+k),.12*(rnd(i+k)-.5)); } }
  // Vleugels langs de flanken: korte dekveren boven, lange slagpennen eronder.
  for (const s of [-1,1]) {
    for (let i=0; i<7; i++) lay(list,long[i%3],1.14-.02*i,s*(1.02+i*.15),.13+.012*i,-.1,s*(.06+.03*i));
    for (let k=0; k<6; k++) for (let i=0; i<6; i++) { const y=1.06+k*.165, a=s*(.92+i*.19+(k%2)*.09); lay(list,barred[(i+k)%3],y,a,.2-.018*k,.13,s*.06); }
  }
  for (let i=-2; i<=2; i++) list.push([feather(1.15,.32,4,1).rotateX(.55).rotateY(Math.PI+i*.14).translate(i*.12,.5,-.62),null]);
  // Bevederde tenen met zwarte klauwen.
  const c=new Clay(WHITE,.06); for (const s of [-1,1]) { c.ball([s*.29,.13,.3],[.2,.17,.24]); for (const t of [-1,0,1]) c.limb([s*.29+t*.07,.09,.42],[s*.29+t*.15,.06,.62-.04*Math.abs(t)],.085,.07,{k:.03}); }
  list.push([c.rough((x,y,z)=>(noise(x*16,y*16,z*16)-.5)*.03).build({cell:.034,box:[-.7,-.05,0,.7,.4,.8],shade:.6})]);
  for (const s of [-1,1]) for (const t of [-1,0,1]) list.push([wire([[s*.29+t*.155,.075,.66-.04*Math.abs(t)],[s*.29+t*.175,.07,.75-.04*Math.abs(t)],[s*.29+t*.18,.0,.8-.04*Math.abs(t)]],.022,7,8),'#17141a',{gloss:.8}]);
  return join(list);
}
// Kleine veertjes over kruin en wangen, van het gezicht af.
function crown() {
  const list=[], one=[0,1,2].map(i=>feather(.2,.135,i?1.15:0,i)), N=420;
  for (let i=0; i<N; i++) {
    const y=1-(i+.5)/N*1.75, w=Math.sqrt(1-y*y), a=i*2.39996, d=V(Math.sin(a)*w,y,Math.cos(a)*w); if (d.z>.52+.22*d.y||(d.z>.3&&d.y<-.1)) continue;
    const n=V(d.x/.6,d.y/.55,d.z/.54).normalize(), away=V(0,-.35,-1).addScaledVector(d,.35), down=away.addScaledVector(n,-n.dot(away)).normalize(), x=down.clone().cross(n).normalize();
    list.push([one[d.y>.25&&rnd(i)<.5?1+i%2:0].clone().rotateX(-.16).applyMatrix4(new THREE.Matrix4().makeBasis(x.negate(),down.clone().negate(),n)).translate(d.x*.6,.02+d.y*.55,d.z*.54),null]);
  }
  return join(list);
}
function owlHead() {
  const c=new Clay('#fffaf2',.08);
  c.ball([0,.02,0],[.6,.55,.54]).ball([.21,-.04,.3],[.31,.35,.25],{both:true}).ball([0,-.3,.12],[.42,.26,.36])
    .limb([.05,.09,.56],[.42,.3,.34],.055,.05,{both:true,k:.07}).ball([.235,.02,.56],[.13,.13,.09],{both:true,cut:true,k:.06})
    .limb([0,.12,.5],[0,-.1,.58],.045,.06,{k:.05});
  return join([[c.build({cell:.038,box:[-.78,-.65,-.68,.78,.72,.78],shade:.55})]]);
}
const face=()=>{
  const list=[[orb(0,-.12,.64,.075,.085,.085,undefined,14),'#23202a',{gloss:.75}],[wire([[0,-.08,.7],[0,-.15,.745],[0,-.24,.71]],.036,9,12),'#17141a',{gloss:.85}]];
  for (const s of [-1,1]) { const R=[-.02,s*.3,0]; list.push([orb(s*.235,.02,.475,.142,.142,.09,R,24),'#1d1512'],[orb(s*.243,.021,.507,.124,.124,.075,R,26),'#ffc21f',{gloss:.9}],[orb(s*.249,.022,.545,.108,.108,.05,R,24),'#ffd84a',{gloss:.95}],[orb(s*.254,.022,.572,.066,.066,.034,R,20),'#0b090d',{gloss:1}],[orb(s*.254-.03,.058,.604,.02,.02,.01,undefined,8),[4,4,4]]); }
  return join(list);
};
const lids=()=>join([-1,1].map(s=>[new THREE.SphereGeometry(.152,18,9,0,tau,0,Math.PI*.5).rotateX(.3).scale(1,1,.72).rotateY(s*.3).translate(s*.237,.02,.49),'#efe7da']));

// Vier handschriften, elk met een rode afwijsstempel; niets is echt te lezen.
function letters() {
  const c=document.createElement('canvas'); c.width=c.height=1024; const x=c.getContext('2d');
  for (let q=0; q<4; q++) {
    const X=(q%2)*512, Y=(q>>1)*512, r=i=>rnd(i*13+q*101); x.save(); x.translate(X,Y); x.beginPath(); x.rect(0,0,512,512); x.clip();
    x.fillStyle=['#fff6e0','#f8ebcf','#fffaf0','#f4e6c6'][q]; x.fillRect(0,0,512,512);
    for (let i=0; i<40; i++) { x.fillStyle=`rgba(170,120,60,${.03+.04*r(i)})`; x.beginPath(); x.ellipse(r(i+9)*512,r(i+50)*512,20+r(i+3)*70,14+r(i+4)*40,r(i)*3,0,tau); x.fill(); }
    x.strokeStyle='#3b3550'; x.lineCap='round'; x.lineWidth=5.5; x.globalAlpha=.8;
    const line=(y,from,to,seed)=>{ let p=from; while (p<to) { const w=26+r(seed+p)*52; x.beginPath(); for (let i=0; i<=w; i+=3) { const h=9*Math.sin(i*.42+seed)*(.5+r(seed+p+Math.floor(i/11)))+(i%26<4?-7:0); i?x.lineTo(p+i,y+h):x.moveTo(p,y); } x.stroke(); p+=w+17; } };
    line(66,56,240,1); for (let l=0; l<7; l++) line(136+l*39,56,l===6?290:430+r(l)*34,l*7+3); line(446,280,440,77);
    // Stempel: een kring met een kruis, met wat gemiste inkt.
    x.globalAlpha=.9; x.translate(262+20*(r(1)-.5),262); x.rotate((r(2)-.5)*.5); x.strokeStyle='#d3202e'; x.lineCap='butt'; x.lineWidth=20; x.beginPath(); x.arc(0,0,150,0,tau); x.stroke(); x.lineWidth=44; for (const s of [-1,1]) { x.beginPath(); x.moveTo(-94*s,-94); x.lineTo(94*s,94); x.stroke(); }
    x.globalAlpha=.55; x.fillStyle='#fff3da'; for (let i=0; i<150; i++) x.fillRect((r(i+200)-.5)*330,(r(i+400)-.5)*330,2+r(i)*6,2+r(i+7)*4);
    x.restore();
  }
  const m=new THREE.CanvasTexture(c); m.colorSpace=THREE.SRGBColorSpace; m.anisotropy=8; return m;
}
// Vel op de tafel met twee vouwen en omgekrulde hoeken.
function sheet(fine) {
  const g=new THREE.PlaneGeometry(1.06,1.36,fine?8:2,fine?12:3), p=g.attributes.position;
  for (let i=0; i<p.count; i++) { const x=p.getX(i), y=p.getY(i); p.setZ(i,.075*Math.abs(Math.sin(y*2.01+1.57+.0))+(fine?.16*Math.max(0,Math.abs(x)*.9+Math.abs(y)*.72-.86)**1.4*(x*y>0?1:.35):0)); }
  g.rotateX(-Math.PI/2); g.computeVertexNormals(); return g;
}
function paper() {
  const m=new THREE.MeshStandardMaterial({map:letters(),roughness:.85,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{ sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_INSTANCING\nfloat kind=mod(floor(instanceMatrix[3].x*37.+instanceMatrix[3].z*53.),4.); vMapUv=vMapUv*.496+.002+vec2(mod(kind,2.),floor(kind*.5))*.5;\n#endif'); };
  return m;
}
const manuscript=()=>{
  const twine='#b98a4e', W=1.86, D=2.2, H=1.02;
  const book=bake((g,{ box,group })=>{ for (let i=0; i<30; i++) box(g,i%4===1?'#e6d3aa':i%3?'#fff7e4':'#f6e9cb',(rnd(i)-.5)*.06,.018+i*.034,(rnd(i+40)-.5)*.06,W,.03,D,.004).rotation.y=(rnd(i+9)-.5)*.05; const l=group(g,0,1.026,0); for (let i=0; i<9; i++) box(l,'#8d8798',-.05*(i%3),0,-.75+i*.17,i?1.35-.18*(i%4):.8,.004,.035,.001); });
  const t=.026, loop=(a,b)=>wire([[a*W/2+a*.02,0,b*D/2+b*.02],[a*W/2+a*.03,H,b*D/2+b*.03],[0,H+.045,0],[-a*W/2-a*.03,H,-b*D/2-b*.03],[-a*W/2-a*.02,0,-b*D/2-b*.02]],t,7,60);
  const straight=(a,b)=>[wire([[a,.02,b],[a*1.005,H*.5,b*1.005],[a,H+.0,b]],t,7,10),twine], e=.02;
  return join([[book,null],straight(W/2+e,0),straight(-W/2-e,0),straight(0,D/2+e),straight(0,-D/2-e),[wire([[W/2+e,H+.01,0],[0,H+.045,0],[-W/2-e,H+.01,0]],t,7,12),twine],[wire([[0,H+.01,D/2+e],[0,H+.045,0],[0,H+.01,-D/2-e]],t,7,12),twine],
    // Strik van touw aan de voorkant.
    [orb(0,.62,D/2+.05,.06,.055,.05),twine],...[-1,1].flatMap(s=>[[wire([[0,.62,D/2+.05],[s*.2,.76,D/2+.12],[s*.36,.66,D/2+.1],[s*.22,.54,D/2+.09],[0,.62,D/2+.05]],t,7,24),twine],[wire([[0,.62,D/2+.05],[s*.12,.42,D/2+.1],[s*.2,.2,D/2+.07]],t,7,12),twine]])]);
};
const candlestick=()=>bake((g,{ lathe,rod,ring })=>{ shine(lathe(g,'#d9a24a',[[0,0],[.3,0],[.5,.05],[.58,.12],[.56,.14],[.46,.08],[.22,.07],[.17,.12],[.2,.3],[.23,.32],[0,.32]],40),.95); shine(ring(g,'#d9a24a',.62,.16,.05,.13,.028),.95); lathe(g,'#fff2d8',[[0,.2],[.155,.2],[.15,1.33],[.12,1.4],[.05,1.36],[0,1.36]],24); lathe(g,'#fff7e6',[[.14,1.0],[.175,.98],[.17,1.3],[.14,1.36]],7).rotation.y=2; rod(g,'#2a1a18',[0,1.34,0],[.01,1.5,0],.013); });
function wood() {
  const c=document.createElement('canvas'); c.width=c.height=1024; const x=c.getContext('2d');
  for (let b=0; b<8; b++) { const v=.84+.26*rnd(b*3+2); x.fillStyle=`rgb(${118*v},${70*v},${44*v})`; x.fillRect(b*128,0,128,1024); for (let i=0; i<34; i++) { x.strokeStyle=`rgba(${rnd(i+b)>.5?'48,24,14':'190,130,84'},${.1+.16*rnd(i*3+b)})`; x.lineWidth=1+2.5*rnd(i+b*7); x.beginPath(); const X=b*128+rnd(i*5+b*11)*128; for (let y=0; y<=1024; y+=32) x.lineTo(Math.min(b*128+126,Math.max(b*128+2,X+7*Math.sin(y*.006+i)+5*noise(y*.01,i,b))),y); x.stroke(); } x.fillStyle='#24110bcc'; x.fillRect(b*128,0,3,1024); }
  const m=new THREE.CanvasTexture(c); m.colorSpace=THREE.SRGBColorSpace; m.anisotropy=8; return m;
}

// De eerste brieven liggen netjes in twee bogen voor het manuscript, zodat je ze kunt tellen.
const FIRST=[...[0,-1,1,-2,2,-3,3].map(i=>[i*.6,2.2]),...[-.5,.5,-1.5,1.5,-2.5,2.5,-3.5,3.5].map(i=>[i*.385,3.36])];
export function declines(root,kit,item) {
  shapes??={ body:owlBody(), head:owlHead(), crown:crown(), face:face(), lids:lids(), book:manuscript(), candle:candlestick(), fine:sheet(true), plain:sheet(false), wood:wood() };
  mood(root,{sky:1.3,key:2.7,rim:3.1,keyColor:'#fff0d6',rimColor:'#c9c4ff'});
  const { group,mesh,lathe,batch,sign,ball,flat }=kit, view={height:7.6,width:7.7,dir:[1.5,3.7,10],look:[0,0,0],halo:'#a896ff'}, glow=farGlow(root), skin=matte(), feathers=matte({side:THREE.DoubleSide,roughness:.85});
  const all=group(root), frame=framing(all,view.dir,8.5,7), table=group(all);
  shine(lathe(table,'#5a2f1e',[[0,-.4],[3.95,-.4],[4.17,-.33],[4.25,-.2],[4.19,-.07],[4.05,-.012],[0,-.012]],96),.4); mesh(table,new THREE.CircleGeometry(4.07,96).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:shapes.wood,roughness:.6}));
  const shade=blot(all,1.7,1.75,'#1a0a12',.62,.012), perch=group(all), book=mesh(perch,shapes.book,skin); book.rotation.y=.1;
  const owl=group(perch,0,1.03,.02); owl.scale.setScalar(1.2); mesh(owl,shapes.body,feathers);
  const neck=group(owl,0,2.2,.02); coat(neck,shapes.head,pelt({fluff:.035,grain:[95,80,60],comb:[0,-.2,-.3],layers:5,tint:`vec2 e=vec2(abs(vFur.x)-.235,vFur.y-.02); float ring=length(e*vec2(1.,.85)); diffuseColor.rgb*=mix(1.,1.1,vLayer)*(1.-.12*smoothstep(.05,.0,abs(ring-.33))*smoothstep(.1,.3,vFur.z))*(.92+.1*sin(atan(e.y,e.x)*34.)*smoothstep(.14,.2,ring));`})); mesh(neck,shapes.crown,feathers); mesh(neck,shapes.face,skin); const lid=mesh(neck,shapes.lids,skin);
  // Op het startscherm zijn vier borstveertjes een rekenteken.
  if (item.signs) for (const [m,x,y,z,s] of [['+',-.24,1.5,.74,.2],['×',.25,1.36,.79,.2],['−',-.2,1.02,.86,.19],['÷',.22,.86,.86,.19]]) { const g=sign(owl,'#7b6452',m,x,y,z,s,.03); g.rotation.set(-.1,x*1.1,0); }
  // Kaars in een koperen blaker.
  const candle=group(all,-2.55,0,-2.3); mesh(candle,shapes.candle,skin); const flame=ball(candle,flat('#ffb52e'),0,1.62,0,.075,.19,.075), core=ball(candle,flat('#fff3b8'),0,1.57,.03,.04,.1,.05);
  const light=new THREE.PointLight('#ffb35a',9,7,1.6); light.position.set(0,1.8,.2); candle.add(light);
  const skinny=paper(), close=batch(all,shapes.fine,skinny,60), many=batch(all,shapes.plain,skinny,640);
  let want=0, now=0, drawn=-1, high=0, blink=0;
  const F=FIRST.length, heap=n=>{ const m=Math.max(0,n-F); return { m, H:2.6*m/(m+150), R:2.7+.5*m/(m+90) }; };
  function lay(count) {
    const { m,H,R }=heap(want||count), few=count<=60, total=Math.ceil(count);
    const pose=(o,j)=>{
      const i=total-1-j, q=Math.min(1,Math.max(0,(count-i)*.4+(count===want?1:.06))), air=(1-q)**2, r=rnd(i*7+2)-.5; let x,z,y=.03, lean=0;
      if (i<F) { const [a,d]=FIRST[i]; x=Math.sin(a)*d; z=Math.cos(a)*d*.97+.06; y+=i>6?0:.035; o.rotation.y=a+r*.28; }
      else { const k=i-F, rho=R*Math.sqrt(.04+.96*((k*.7548777+.3)%1)), a=k*2.39996+rnd(k)*.5, v=(k+1)/Math.max(1,m); x=Math.sin(a)*rho; z=Math.cos(a)*rho*.97; const dome=(1-(rho/(R+.5))**2)**.8; y+=.04+H*dome*v**.8+.02*rnd(i); lean=H*.22*rho/R; o.rotation.y=r*6; }
      o.position.set(x+air*r*2.5,y+air*4.2,z); const yaw=o.rotation.y, t=new THREE.Quaternion().setFromAxisAngle(V(z,0,-x).normalize(),lean*.7+(i>=F?(rnd(i+8)-.5)*.2:0)+air*2.2*r);
      o.quaternion.setFromAxisAngle(V(0,1,0),yaw).premultiply(t); return ['#ffffff','#fff4e2','#fbeed8'][i%3];
    };
    close.update(few?total:0,pose); many.update(few?0:total,pose);
  }
  return {
    ...view,
    set(n) { want=Math.round(tamed(n,200,640)); now=Math.min(now,want); },
    update(t,dt) {
      glow();
      now+=(want-now)*glide(dt,5); if (want-now<.03) now=want; if (now!==drawn) { drawn=now; lay(now); }
      const { H }=heap(now); high+=(H-high)*glide(dt,8); perch.position.y=high; shade.visible=high<.05;
      perch.rotation.z=high>.1?.015*Math.sin(t*.9):0;
      // Uilen draaien hun kop: rustig rondkijken, af en toe een knipoog.
      const look=Math.sin(t*.45); neck.rotation.set(.05+.05*Math.sin(t*.7),.12+.75*look*Math.abs(look),.1*Math.sin(t*.37)); blink=t?Math.max(0,1-Math.abs((t%4.6)-2.3)*9):0; lid.scale.set(1,1,1); lid.rotation.x=0; lid.visible=blink>.25; owl.scale.set(1.2,1.2*(1+.008*Math.sin(t*1.7)),1.2);
      const f=Math.sin(t*9)*.5+Math.sin(t*5.7)*.5; flame.scale.y=.19*(1+.1*f); core.position.x=flame.position.x=.012*f; light.intensity=9+.8*f;
      const wide=want?Math.min(3.7,1.8+want*.24):1.75, back=want>F?2.6:1.5;
      frame([[-1.0,1.0,0,high+4.55,-1.15,1.3],[-wide,wide,0,.2,-back,want?Math.min(3.9,2.9+want*.12):2.2]]);
      all.rotation.y=.03*Math.sin(t*.3);
    },
  };
}
