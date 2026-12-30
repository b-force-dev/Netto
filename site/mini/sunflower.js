// Een zonnebloem naast een huis van 8,5 meter en een tuinder van 172 cm. Alles in centimeters, op ware grootte.
import * as THREE from 'three';
import { join, orb, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { follow, framing, smooth } from './diorama.js';
import { figure } from './people.js';
import { tamed } from './flow.js';
import { farGlow } from './backdrop.js';
import { tau } from './kit.js';

let shapes;
const surface=(pos,tint,index)=>{
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
  g.setIndex(index); g.computeVertexNormals();
  return g;
};
// Een bloemblad langs +y: spits, licht gevouwen en naar voren gekruld. base en tip zijn kleuren.
function petal(L,W,curl,base,tip) {
  const pos=[], tint=[], index=[], N=9, M=2, c=new THREE.Color(), a=new THREE.Color(base), b=new THREE.Color(tip);
  for (let i=0; i<=N; i++) for (let j=-M; j<=M; j++) {
    const k=i/N, w=W*(.3+.7*Math.sin(Math.PI*Math.min(1,k*.92+.1)))*Math.sqrt(1-k**5), v=j/M;
    pos.push(v*w,k*L,curl*k*k*L+.05*Math.abs(v)*w*3-.02*Math.cos(k*3));
    c.copy(a).lerp(b,Math.min(1,k*1.25)).multiplyScalar(1-.1*(j===0)-.05*Math.abs(v)); tint.push(c.r,c.g,c.b);
    if (i<N&&j<M) { const p=i*(2*M+1)+j+M, q=p+2*M+1; index.push(p,p+1,q,p+1,q+1,q); }
  }
  return surface(pos,tint,index);
}
// De bloem zelf, met de bladpunten op straal 1 en het hart naar +z.
function flower() {
  const list=[];
  for (const [n,r,L,W,curl,z,base,tip] of [[19,.43,.6,.115,-.3,-.05,'#e88a10','#ffb81c'],[21,.42,.56,.105,-.08,.0,'#f29a12','#ffcb26'],[17,.41,.46,.09,.16,.045,'#f6a516','#ffdc45']]) for (let i=0; i<n; i++) {
    const a=i/n*tau+n, s=.9+.2*noise(i*3.1,n,2);
    list.push([petal(L*s,W,curl+.14*(noise(i*7,n,5)-.5),base,tip).rotateY((noise(i,n,9)-.5)*.5).translate(0,r,z).rotateZ(a),null,{gloss:.12}]);
  }
  for (let i=0; i<16; i++) list.push([petal(.44,.12,-.12,'#4f8a35','#7db04a').translate(0,.36,-.13).rotateZ(i/16*tau+.1),null]);
  list.push([orb(0,0,-.09,.5,.5,.13,[0,0,0],28),'#4f8a35'],[orb(0,0,.0,.47,.47,.13,[0,0,0],36),'#4a2512']);
  // Pitten in twee stel spiralen; aan de rand bloeien ze nog.
  const seed=new THREE.ConeGeometry(1,1,5).rotateX(Math.PI/2);
  for (let i=0; i<340; i++) {
    const r=.462*Math.sqrt((i+.5)/340), a=i*2.399963, k=r/.462, dome=.13*Math.sqrt(Math.max(0,1-(r/.475)**2))-.018*Math.max(0,1-k*3);
    const q=.0135+.006*k, tone=k>.8?['#f2a21f','#d97b14'][i%2]:k>.55?['#7a3d14','#94501a'][i%2]:k>.25?['#4b2412','#5d2f14'][i%2]:['#7f7a2a','#6a6a24'][i%2];
    list.push([seed.clone().scale(q,q,.045+.03*(k>.8)).rotateX(-.5*k).rotateZ(0).translate(0,0,0).applyMatrix4(new THREE.Matrix4().makeRotationZ(-a)).translate(Math.sin(a)*r,Math.cos(a)*r,dome+.012),tone]);
  }
  return join(list);
}
// Hartvormig blad naar +x, met een steel vanaf de oorsprong en de bovenkant naar +y.
function leaf() {
  const pos=[], tint=[], index=[], N=14, M=5, c=new THREE.Color();
  for (let i=0; i<=N; i++) for (let j=-M; j<=M; j++) {
    const k=i/N, v=j/M, w=.43*Math.sin(Math.PI*Math.min(1,(k*.93+.07))**.62)**.9*(1-k*.18), back=.12*Math.abs(v)*(1-k)**3;
    pos.push(.28+k*.86-back,.1-.42*k*k+.12*Math.abs(v)*w+.02*Math.sin(k*23)*Math.abs(v)**2,v*w);
    c.set(j===0?'#a9cf74':'#4d9a41').multiplyScalar(1-.18*Math.abs(Math.sin((k*6-Math.abs(v)*1.2)*Math.PI))**8); tint.push(c.r,c.g,c.b);
    if (i<N&&j<M) { const p=i*(2*M+1)+j+M, q=p+2*M+1; index.push(p,p+1,q,p+1,q+1,q); }
  }
  const stalk=new THREE.CylinderGeometry(.018,.026,.32,6).rotateZ(-Math.PI/2+.33).translate(.14,.04,0);
  return join([[surface(pos,tint,index),null],[stalk,'#79a84c']]);
}
const stalk=()=>{
  const line=new THREE.CatmullRomCurve3([[0,0,0],[.35,.2,.1],[-.3,.45,0],[.25,.72,-.1],[0,1,0]].map(p=>new THREE.Vector3(p[0]*.012,p[1],p[2]*.012)));
  const g=new THREE.TubeGeometry(line,40,1,10), p=g.attributes.position, uv=g.attributes.uv, c=new THREE.Vector3();
  // Bewaar per punt de afstand tot de as; de dikte volgt later uit de lengte.
  for (let i=0; i<p.count; i++) { line.getPoint(uv.getX(i),c); const thin=1-.38*uv.getX(i); p.setXYZ(i,c.x*40+(p.getX(i)-c.x)*thin,c.y,c.z*40+(p.getZ(i)-c.z)*thin); }
  g.computeVertexNormals();
  return join([[g,'#6ba046']]);
};

// Wit houten huis met een veranda, 850 cm hoog tot de nok. Voorkant naar +z.
const house=()=>bake((g,{ box,plate,rod,disc,ball })=>{
  const wall='#f3ead8', line='#dccfb6', roof='#a4473a', trim='#ffffff', glass='#33507c', door='#2f7d6b', stone='#8d8a9c';
  box(g,stone,0,20,0,800,40,620);
  box(g,wall,0,300,0,760,520,580);
  for (let i=0; i<13; i++) box(g,line,0,62+i*39,0,768,5,588);
  const gable=plate(g,wall,[[-290,0],[290,0],[0,262]],760,.1); gable.rotation.y=Math.PI/2; gable.position.y=560;
  for (const s of [-1,1]) {
    const flap=box(g,roof,0,690,s*160,840,22,462,4); flap.rotation.x=s*.735;
    for (let i=0; i<7; i++) { const b=box(g,'#8c3a31',0,868-i*47,s*(16+i*52),842,6,8); b.rotation.x=s*.735; }
    for (const x of [-378,378]) box(g,trim,x,300,s*286,24,520,24,3);
  }
  box(g,'#b9604f',215,800,-70,74,190,74); box(g,stone,215,898,-70,88,16,88);
  const window=(x,y,w,h)=>{
    box(g,trim,x,y,292,w+30,h+30,10,2); shine(box(g,glass,x,y,298,w,h,6),.9);
    box(g,'#ffdf9a',x,y-h*.2,300,w*.94,h*.5,3); box(g,trim,x,y,302,6,h,5); box(g,trim,x,y,302,w,6,5);
    for (const s of [-1,1]) box(g,door,x+s*(w/2+38),y,295,40,h+16,8,2);
  };
  for (const x of [-235,0,235]) window(x,440,84,124);
  for (const x of [-245,245]) window(x,195,92,140);
  box(g,trim,0,160,292,128,244,10,2); shine(box(g,door,0,152,299,100,220,8,2),.5); ball(g,'#f3c04f',34,150,308,6);
  // Veranda met vier palen.
  box(g,'#c9b99b',0,30,372,560,20,170,3); box(g,'#b5a486',0,12,470,200,22,60,3);
  const cap=box(g,roof,0,318,372,600,16,196,4); cap.rotation.x=.13;
  for (const x of [-255,-92,92,255]) box(g,trim,x,172,446,20,270,20,3);
  for (const s of [-1,1]) { box(g,trim,s*174,122,446,150,9,9); for (let i=0; i<7; i++) box(g,trim,s*(114+i*20),82,446,6,78,6); }
});
const gardener=()=>{
  const body=figure({coat:'#e9604b',trousers:'#37539a',style:'bob',hair:'#7a4a2a',skin:'#d9a07a',turn:[-.42,-.35,0],arms:[[[.2,.62,.05],[.26,.52,.17]],[[-.17,.62,0],[-.15,.5,.05]]]});
  const can=bake((g,{ disc,rod,curve })=>{
    disc(g,'#7fb8c9',.29,.42,.2,.07,.13,.062,18); rod(g,'#7fb8c9',[.33,.39,.24],[.45,.52,.36],.014); disc(g,'#d9e8ee',.455,.525,.365,.022,.03,.036,12).rotation.set(.6,0,-.6);
    curve(g,'#5b94a6',[[.25,.47,.16],[.27,.55,.19],[.33,.5,.24]],.01);
  });
  const hat=bake((g,{ disc,ball })=>{ disc(g,'#f0c66a',0,.955,-.005,.135,.014,.13,28); ball(g,'#f0c66a',0,.965,-.01,.076,.052,.078); disc(g,'#e9604b',0,.966,-.01,.079,.016,.077,24); });
  hat.applyMatrix4(new THREE.Matrix4().makeTranslation(0,0,-.035));
  return join([[body],[can],[hat]]);
};

export function sunflower(root,kit) {
  shapes??={flower:flower(),leaf:leaf(),stalk:stalk(),house:house(),gardener:gardener()};
  const { group,mesh,batch }=kit, view={width:7.6,height:7.4,dir:[1.3,1.0,10],look:[0,0,0],halo:'#a9c4ff'};
  const all=group(root), frame=framing(all,view.dir,7.1,7.0), walk=follow(8), skin=matte(), two=matte({side:THREE.DoubleSide});
  const plant=group(all), stem=mesh(plant,shapes.stalk,skin), head=group(plant);
  const bloom=mesh(head,shapes.flower,two);
  const neck=kit.curve(head,'#6ba046',[[0,-.95,-.42],[.0,-.55,-.44],[0,-.18,-.34],[0,0,-.1]],.052);
  const leaves=batch(plant,shapes.leaf,two,18);
  const yard=group(all), glow=farGlow(root);
  mesh(yard,shapes.house,skin,-640,0,-330).rotation.y=.26;
  const lawn=kit.disc(yard,'#4f9a5a',-440,-9,-110,1,14,1,72); lawn.scale.set(740,1,560);
  kit.disc(yard,'#3f8650',-440,-24,-110,1,16,.985,72).scale.set(742,1,562);
  blot(yard,560,430,'#12301f',.5,.6).position.set(-620,-1,-240);
  const guest=mesh(yard,shapes.gardener,skin,-94,0,96); guest.scale.setScalar(172); guest.rotation.y=.62;
  blot(yard,42,34,'#12301f',.5,.8).position.set(-94,-1,96);
  const earth=kit.disc(plant,'#6a3d26',0,-1,0,1,5,.8,28);
  return {
    ...view,
    set(n) { walk.set(tamed(n,3000,9000)); yard.visible=Boolean(n); },
    update(t,dt) {
      glow();
      const now=walk.step(dt), n=now||100, r=now?n*Math.max(.034,.2/(1+n/480)):31, sway=.012*Math.sin(t*.7);
      const thick=now?Math.max(.42,Math.min(.0125*n,2.4+.0036*n)):2.6, y=n-r*.62;
      stem.position.set(0,-n*.01,0); stem.scale.set(thick,y-r*.86+n*.01,thick);
      stem.visible=true;
      const x=0;
      head.position.set(x,y,r*.42); head.scale.setScalar(r);
      head.rotation.set(.1+.02*Math.sin(t*.9),.2+.06*Math.sin(t*.5),0);
      neck.scale.set(thick*.62/(r*.052),1,thick*.62/(r*.052));
      const count=now?Math.round(Math.min(18,Math.max(4,5+n/110))):5, size=now?r*1.35:27;
      leaves.update(count,(o,i)=>{
        const k=(i+.6)/(count+.35), h=(y-r*.9)*(.08+.9*k), s=size*(1.18-.5*k);
        o.position.set(0,h,0); o.rotation.set(.12*Math.sin(i*2.1),(i%2?Math.PI:0)-.5+.95*Math.sin(i*1.7),.28+.12*Math.sin(i*3)+.03*Math.sin(t*.9+i),'YZX'); o.scale.setScalar(s);
        return i%3?'#ffffff':'#e2f2c8';
      });
      plant.rotation.z=sway;
      earth.scale.set(Math.max(6,r*.7),Math.min(1,n/40),Math.max(6,r*.7)); earth.visible=Boolean(now);
      const own=[-r*1.05,r*1.05,now?-10:0,n+r*.42,-r*.3,r*.6];
      if (!now) { frame([[-r*1.0,r*1.0,8,n+r*.4,-5,r*.6]]); return; }
      // Het beeld groeit van de tuinier naar het hele huis.
      const far=smooth(110,480,n)**1.6, near=[-150,Math.max(60,r*1.2),-12,Math.max(196,n+r*.5),0,60];
      frame([own,[-1130,250,-10,900,-500,150].map((v,i)=>near[i]+(v-near[i])*far)]);
    },
  };
}
