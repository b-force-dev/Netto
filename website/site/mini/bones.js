// Een vriendelijk skelet uit het museum zit op een oude koperen balans. Aan de andere kant ligt de rest van het lichaamsgewicht, in gewichten.
import * as THREE from 'three';
import { Clay, join, orb, wire, place } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { tau } from './kit.js';

const BONE='#f3e6c8', OLD='#dcc79d', HOLE='#3a2b3d';
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k), mid=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);

function skull() {
  const c=new Clay(BONE,.02);
  c.ball([0,.022,-.018],[.079,.078,.094]).ball([0,.012,.045],[.064,.058,.046],{k:.03})
    .ball([.044,-.028,.05],[.025,.02,.03],{both:true,k:.02}).limb([.05,-.026,.05],[.077,-.018,-.01],.0085,.008,{both:true,k:.008})
    .limb([.02,.03,.088],[.05,.03,.07],.011,.009,{both:true,k:.014})
    .ball([0,-.05,.055],[.036,.024,.034],{k:.018})
    .ball([.0325,.002,.09],[.0225,.022,.034],{both:true,cut:true,k:.008}).ball([.0075,-.034,.096],[.0085,.0145,.022],{both:true,cut:true,k:.005,rot:[0,0,.25]})
    .ball([.074,.0,.03],[.014,.026,.03],{both:true,cut:true,k:.014})
    .paint([.0325,.002,.07],[.022,.021,.03],HOLE,{both:true,soft:.2}).paint([.007,-.034,.08],[.012,.016,.022],HOLE,{both:true,soft:.25});
  // Onderkaak met een lichte glimlach.
  const jaw=new Clay(BONE,.014);
  jaw.tube([[.066,-.03,-.012],[.062,-.082,.004],[.034,-.106,.056],[0,-.112,.072]],[.012,.014,.0145,.016]).tube([[-.066,-.03,-.012],[-.062,-.082,.004],[-.034,-.106,.056],[0,-.112,.072]],[.012,.014,.0145,.016]);
  const list=[[c.build({ cell:.0068,box:[-.1,-.09,-.13,.1,.12,.12],shade:.75 })],[jaw.build({ cell:.0085,box:[-.1,-.14,-.04,.1,.0,.1],shade:.6 })]];
  for (let i=0;i<8;i++) {
    const a=(i-3.5)*.29, x=Math.sin(a)*.039, z=.045+Math.cos(a)*.039;
    for (const [y,h] of [[-.0725,.0135],[-.0915+.006*Math.abs(a),.0125]]) list.push([place(new THREE.SphereGeometry(1,8,6),x,y,z,.0054,h*.72,.0052,[0,a,0]),'#fffaf0',{gloss:.4}]);
  }
  return join(list);
}
// Een pijpbeen: slanke schacht met twee knobbels aan elk eind.
function bone(list,a,b,r=.014,side=[1,0,0],big=1.75) {
  list.push([wire([a,mid(a,b,.25),mid(a,b,.75),b],r,9,10),BONE]);
  for (const [p,k] of [[a,.02],[b,.98]]) for (const s of [-1,1]) list.push([orb(...add(mid(a,b,k),side,s*r*.72),r*big*.8,r*big*.85,r*big*.85,[0,0,0],10),BONE]);
}
function hand(list,wrist,dir,palm,spread,curl) {
  for (let i=0;i<5;i++) list.push([orb(...add(add(wrist,dir,.012+.012*(i%2)),spread,(i-2)*.008),.0095,.0095,.0095,[0,0,0],8),i%2?OLD:BONE]);
  for (let i=0;i<5;i++) {
    const s=i===4?-3.4:i-1.5, base=add(add(wrist,dir,.03),spread,s*.0095), knuckle=add(add(base,dir,i===4?.02:.05),spread,s*(i===4?.009:.005)), long=[.062,.07,.066,.05,.036][i];
    const joint=add(add(knuckle,dir,long*(1-curl*.55)),palm,long*curl*.45), tip=add(add(joint,dir,long*(.6-curl*.9)),palm,long*curl*.75);
    list.push([wire([base,mid(base,knuckle,.5),knuckle],.0058,6,4),BONE],[wire([knuckle,mid(knuckle,joint,.5),joint],.005,6,4),BONE],[wire([joint,mid(joint,tip,.5),tip],.0044,6,4),BONE]);
    for (const [p,r] of [[knuckle,.0085],[joint,.0072],[tip,.0055]]) list.push([orb(...p,r,r,r,[0,0,0],8),BONE]);
  }
}
/* Zittend, zitvlak op y = 0, voorkant naar +z. Eén hand aan de ketting, de andere onder de kin. */
function body() {
  const L=[], X=[1,0,0];
  // Ruggengraat: losse wervels met een klein doornuitsteeksel.
  const line=new THREE.CatmullRomCurve3([[0,.1,-.035],[0,.24,-.05],[0,.4,-.085],[0,.56,-.075],[0,.69,-.03],[0,.79,.012]].map(p=>new THREE.Vector3(...p)));
  for (let i=0;i<21;i++) {
    const u=i/20, p=line.getPointAt(u).toArray(), r=.031-.014*u;
    L.push([orb(...p,r*1.08,.0128,r*.92,[.15,0,0],12),BONE],[orb(p[0],p[1]-.008,p[2]-r*1.35,.006,.012,r*.75,[.6,0,0],8),OLD],[orb(...p,r*1.75,.006,.0075,[0,0,0],8),OLD]);
  }
  // Ribben en borstbeen.
  L.push([wire([[0,.655,.075],[0,.6,.092],[0,.52,.098],[0,.475,.092]],.0125,8,12),BONE],[orb(0,.652,.075,.026,.02,.011,[-.2,0,0]),BONE]);
  for (let i=0;i<10;i++) {
    const u=i/9, y=.668-.262*u, w=.07+.066*Math.sin(Math.min(1,.18+u*.95)*Math.PI*.62), back=-.045-.055*Math.sin(u*2.4), front=i<7?.092-.02*u:.075-.05*(i-6), end=i<7?.012:.045+.02*(i-7);
    for (const s of [-1,1]) L.push([wire([[s*.012,y,back+.005],[s*w*.62,y+.006,back-.022],[s*w*1.02,y-.022,back+.05],[s*w*.96,y-.05,.035],[s*w*.6,y-.058-.012*u,front-.012],[s*end,y-.05+(i<7?.03:.0)+.02*u,front]],.0068,6,26),BONE]);
  }
  // Sleutelbeenderen en schouderbladen.
  for (const s of [-1,1]) {
    L.push([wire([[s*.018,.665,.068],[s*.07,.68,.06],[s*.125,.692,.015],[s*.155,.69,-.012]],.0085,7,14),BONE],[orb(s*.098,.595,-.098,.042,.066,.009,[.12,s*-.35,s*.2],14),BONE],[wire([[s*.07,.63,-.112],[s*.115,.665,-.085],[s*.158,.69,-.03]],.0075,6,8),BONE]);
  }
  // Bekken.
  const c=new Clay(BONE,.02);
  c.ball([.075,.105,-.03],[.052,.062,.017],{both:true,rot:[.25,.75,-.35]}).ball([0,.075,-.055],[.034,.05,.02]).limb([.092,.055,.0],[.02,.035,.052],.016,.013,{both:true}).limb([.07,.05,-.02],[.055,.012,.0],.018,.016,{both:true})
    .limb([.055,.012,0],[.018,.03,.05],.012,.011,{both:true}).ball([.092,.055,.002],[.027,.027,.027],{both:true}).ball([.052,.035,.02],[.02,.017,.03],{both:true,cut:true,k:.01});
  L.push([c.build({ cell:.0105,box:[-.16,-.02,-.11,.16,.2,.1],shade:.7 })]);
  // Benen: over de rand, enkels gekruist.
  for (const [hip,knee,ankle,toe] of [[[.1,.055,.0],[.115,.085,.425],[.035,-.315,.45],[.2,-.42,.87]],[[-.1,.055,.0],[-.115,.085,.425],[-.03,-.32,.385],[-.18,-.45,.86]]]) {
    bone(L,hip,knee,.0165,X,1.9); L.push([orb(knee[0],knee[1]+.012,knee[2]+.036,.02,.024,.013,[-.6,0,0]),BONE]);
    const low=add(knee,[0,-.02,.012]); bone(L,low,ankle,.0135,X,1.8); L.push([wire([add(low,[Math.sign(hip[0])*.022,-.02,-.012]),add(mid(low,ankle,.5),[Math.sign(hip[0])*.026,0,-.014]),add(ankle,[Math.sign(hip[0])*.016,0,-.004])],.0062,6,10),OLD]);
    const f=add(toe,ankle,-1), n=Math.hypot(...f), d=f.map(v=>v/n), w=[d[2],0,-d[0]], heel=add(add(ankle,d,-.045),[0,-.03,0]);
    L.push([orb(...heel,.021,.02,.032,[0,Math.atan2(d[0],d[2]),0]),BONE],[orb(...add(ankle,[0,-.016,.008]),.024,.017,.03,[0,Math.atan2(d[0],d[2]),0]),OLD]);
    for (let i=0;i<5;i++) { const k=(i-2)*.0125, a=add(add(add(ankle,d,.035),w,k),[0,-.024,0]), b=add(add(a,d,.075-.006*Math.abs(i-1)),w,k*.45), e=add(add(b,d,.04),[0,-.004,0]); L.push([wire([a,add(mid(a,b,.5),[0,.004,0]),b],.0066,6,5),BONE],[wire([b,mid(b,e,.5),e],.0056,6,4),BONE]); for (const [p,r] of [[a,.0105],[b,.0088],[e,.0075]]) L.push([orb(...p,r,r,r,[0,0,0],8),BONE]); }
  }
  // Rechterarm: elleboog op de knie, kin in de hand.
  const s1=[-.165,.675,-.02], e1=[-.128,.135,.33], w1=[-.058,.622,.2], up=[.16,.97,-.1];
  bone(L,s1,add(mid(s1,e1,.98),[0,.01,0]),.0125,X,1.7); bone(L,add(e1,[.01,.012,.004]),add(w1,[.012,0,0]),.0082,X,1.4); bone(L,add(e1,[-.012,.012,0]),add(w1,[-.012,0,0]),.0082,X,1.4);
  hand(L,w1,up,[0,.0,-1],[1,0,.1],.5);
  // Linkerarm: omhoog naar de ketting.
  const s2=[.165,.675,-.02], e2=[.27,.47,.12], w2=[.243,.69,.085], u2=[-.12,.98,-.12];
  bone(L,s2,e2,.0125,[0,0,1],1.7); bone(L,add(e2,[0,.004,.012]),add(w2,[0,0,.011]),.0082,[0,0,1],1.4); bone(L,add(e2,[0,.004,-.012]),add(w2,[0,0,-.011]),.0082,[0,0,1],1.4);
  hand(L,w2,u2,[-1,0,-.1],[0,0,1],.85);
  return join(L);
}

const BRASS='#d9a441', DEEP='#9c6a22', WOOD='#7a4327';
const stand=()=>bake((g,{ lathe,disc,ball,rod,ring })=>{
  const s=m=>shine(m,.75);
  lathe(g,WOOD,[[0,0],[1.08,0],[1.12,.08],[1.08,.17],[.95,.21],[.92,.3],[.85,.35],[0,.35]],64);
  ring(g,BRASS,0,.36,0,.78,.02).rotation.x=Math.PI/2;
  s(lathe(g,BRASS,[[0,.35],[.52,.35],[.5,.42],[.3,.5],[.17,.62],[.13,.8],[.19,.9],[.13,1.0],[.095,1.3],[.12,2.1],[.18,2.25],[.12,2.38],[.085,2.6],[.075,4.15],[.14,4.25],[.16,4.36],[.1,4.48],[0,4.5]],40));
  for (const [x,z] of [[1,1],[1,-1],[-1,1],[-1,-1]]) s(ball(g,DEEP,x*.72,.02,z*.72,.13,.08,.13));
  // Boog met schaalverdeling achter de wijzer.
  for (let i=-6;i<=6;i++) { const a=i*.1; s(rod(g,i%3?DEEP:BRASS,[Math.sin(a)*.98,4.36-Math.cos(a)*.98,.13],[Math.sin(a)*1.07,4.36-Math.cos(a)*1.07,.13],.011)); }
  for (let i=-6;i<6;i++) s(rod(g,BRASS,[Math.sin(i*.1)*1.08,4.36-Math.cos(i*.1)*1.08,.13],[Math.sin(i*.1+.1)*1.08,4.36-Math.cos(i*.1+.1)*1.08,.13],.016));
});
const ARM=1.95;
const beam=()=>bake((g,{ plate,ball,rod,disc,ring })=>{
  const s=m=>shine(m,.75), top=[], low=[];
  for (let i=-14;i<=14;i++) { const u=i/14, x=u*ARM; top.push([x,.05+.17*(1-u*u)]); low.unshift([x,.0-.05*(1-u*u)]); }
  s(plate(g,BRASS,[...top,...low],.07,.018));
  for (const q of [-1,1]) { s(ball(g,BRASS,q*ARM,.02,0,.085)); s(ring(g,DEEP,q*ARM,-.1,0,.075,.018)); s(ring(g,DEEP,q*.95,.1,.05,.09,.016)); }
  const hub=s(disc(g,DEEP,0,.05,0,.15,.24,.15,28)); hub.rotation.x=Math.PI/2; const cap=s(disc(g,'#f0c566',0,.05,.13,.09,.04,.07,24)); cap.rotation.x=Math.PI/2;
  s(rod(g,'#2c2233',[0,.02,.16],[0,-.92,.16],.016)); s(ball(g,'#2c2233',0,-.94,.16,.028,.05,.02));
  s(ball(g,BRASS,0,.32,0,.075,.1,.075));
});
const DROP=2.92, PAN=1.08;
const pan=()=>bake((g,{ lathe,ring,rod,ball })=>{
  const s=m=>shine(m,.8);
  s(lathe(g,BRASS,[[0,-DROP-.09],[.5,-DROP-.075],[.86,-DROP-.02],[PAN,-DROP+.075],[PAN+.03,-DROP+.09],[PAN,-DROP+.105],[.84,-DROP+.02],[.5,-DROP-.03],[0,-DROP-.045]],64));
  s(ring(g,DEEP,0,-.2,0,.07,.016));
  for (let i=0;i<3;i++) {
    const a=(i*2+1)*tau/6, top=[Math.sin(a)*.05,-.26,Math.cos(a)*.05], low=[Math.sin(a)*(PAN-.01),-DROP+.1,Math.cos(a)*(PAN-.01)], n=30;
    for (let k=0;k<n;k++) { const p=mid(top,low,(k+.5)/n), m=s(ring(g,k%2?BRASS:DEEP,...p,.036,.0095)); m.scale.y=1.45; m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...add(low,top,-1)).normalize()); m.rotateY(k%2?Math.PI/2:0); }
  }
});
// Honderd gelijke gewichtjes samen zijn het hele lijf. Ivoorwit zijn de botten, koper is de rest.
const token=c=>bake((g,{ lathe })=>{ shine(lathe(g,c,[[0,0],[.15,0],[.162,.012],[.162,.058],[.15,.07],[.11,.07],[.1,.06],[0,.06]],24),.6); });
const LAYER=.074, SPOTS=[]; for (let i=-2;i<=2;i++) for (let j=-2;j<=2;j++) if (Math.abs(i+j)<3) SPOTS.push([(i+j/2)*.345,j*.299]);
SPOTS.sort((p,q)=>Math.hypot(...p)-Math.hypot(...q)||Math.atan2(...p)-Math.atan2(...q));
const stack=(o,i)=>{ const [x,z]=SPOTS[i%19], l=Math.floor(i/19); o.position.set(x+.012*Math.sin(l*2+i),-DROP+.035+l*LAYER,z+.012*Math.cos(l*3+i)); };

export function skeleton(root,kit) {
  mood(root,{ sky:1.35,key:3,rim:2.6,keyColor:'#fff0d2',rimColor:'#8fb6ff' });
  const all=kit.group(root,0,-3.05,0), metal=matte({ metalness:.25 });
  kit.mesh(all,stand(),metal); blot(all,2.2,1.8,'#050a35',.7,.004);
  const arm=kit.group(all,0,4.36,0); kit.mesh(arm,beam(),metal);
  const shape=pan(), left=kit.group(all), right=kit.group(all);
  kit.mesh(left,shape,metal); kit.mesh(right,shape,metal);
  const shine1=matte({ roughness:.5 }), share=kit.batch(left,token(BONE),shine1,114), rest=kit.batch(right,token('#d49a3f'),metal,100);
  const sitter=kit.group(left,-.04,-DROP+.03,.46), skin=matte({ roughness:.62 });
  sitter.scale.setScalar(2.02); sitter.rotation.y=.12; kit.mesh(sitter,body(),skin);
  const head=kit.group(sitter,0,.86,.03); kit.mesh(head,skull(),skin,0,.045,.03).scale.setScalar(1.12);
  let want=0, tip=0, speed=0, part=50, goal=50, seat=0, drawn=-1, first=true;
  return {
    height:5.9,width:6.2,dir:[-1.1,1.25,10],look:[0,-.45,0],halo:'#8ea6ff',
    // Zonder gok zijn beide helften gelijk. Meer dan honderd kan niet: dan is de rechterschaal gewoon leeg.
    set(n) { want=n?Math.max(-1,Math.min(1,(n-50)/50))*.27:0; goal=n?Math.min(114,n):50; },
    update(t,dt) {
      if (dt&&!first) { for (let i=0;i<3;i++) { const d=Math.min(dt,.05)/3; speed+=((want-tip)*26-speed*3.4)*d; tip+=speed*d; } } else { tip=want; speed=0; }
      part+=(goal-part)*(first?1:glide(dt,6)); if (Math.abs(goal-part)<.3) part=goal; const bones=Math.max(goal?1:0,Math.round(part));
      if (bones!==drawn) { drawn=bones; share.update(bones,stack); rest.update(Math.max(0,100-bones),stack); }
      const up=(Math.floor((Math.max(7,bones)-7)/19)+1)*LAYER; seat+=(up-seat)*(first?1:glide(dt,8)); sitter.position.y=-DROP+.03+seat; first=false;
      const a=tip+.008*Math.sin(t*.9);
      arm.rotation.z=a;
      left.position.set(-Math.cos(a)*ARM,4.36-Math.sin(a)*ARM-.08,0); right.position.set(Math.cos(a)*ARM,4.36+Math.sin(a)*ARM-.08,0);
      left.rotation.z=.02*Math.sin(t*.8)-speed*.06; right.rotation.z=.02*Math.sin(t*.7+1)-speed*.06;
      head.rotation.set(.1+.03*Math.sin(t*.7),-.08+.14*Math.sin(t*.43),.07+.025*Math.sin(t*.9),'YXZ');
    },
  };
}
