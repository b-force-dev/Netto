import * as THREE from 'three';
import { Clay, join, orb, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot, blotTexture } from '../studio.js';
import { follow, framing, smooth } from './diorama.js';

// Leonardo da Vinci, Mona Lisa (rechtenvrij), foto C2RMF via Wikimedia Commons. Laden vóór het model, zodat de lijst nooit leeg is.
const photo = await new THREE.TextureLoader().loadAsync(new URL('../pics/mona-lisa.webp', import.meta.url).href).catch(() => null);
if (photo) { photo.colorSpace = THREE.SRGBColorSpace; photo.anisotropy = 8; }
const W = 2.45, H = W * 77 / 53;

function painting(art,{box,ball,mesh,sign},signs) {
  const gold='#d9982f',bright='#ffd982',umber='#5d3420';
  box(art,umber,0,0,-.09,W+.62,H+.62,.2,.05);
  // Een trapvormig profiel van buiten naar binnen, zodat het licht er langs valt.
  for (const [out,wide,z,deep,color] of [[.31,.13,.06,.26,gold],[.2,.16,.03,.2,'#b87420'],[.075,.09,.05,.22,bright]]) {
    for (const s of [-1,1]) {
      box(art,color,s*(W/2+out-wide/2),0,z,wide,H+out*2,deep,.035);
      box(art,color,0,s*(H/2+out-wide/2),z,W+out*2-wide,wide,deep,.035);
    }
  }
  for (const s of [-1,1]) for (const r of [-1,1]) {
    const corner=box(art,bright,s*(W/2+.17),r*(H/2+.17),.15,.25,.25,.13,.04);
    corner.rotation.z=Math.PI/4;
    // Op het startscherm staat op elke hoek een rekenteken.
    if (signs) sign(art,umber,'+×−='[(1-r)+(s+1)/2],s*(W/2+.17),r*(H/2+.17),.225,.17,.03);
    else ball(art,gold,s*(W/2+.17),r*(H/2+.17),.22,.07);
  }
  const canvas=mesh(art,new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial(photo ? { map:photo } : { color:'#6b5a35' }),0,0,.03);
  canvas.castShadow=canvas.receiveShadow=false;
}

// Een bezoeker van 172 cm, op de rug gezien: lange jas, knot en de handen op de rug. Voorkant naar +z, maten in decimeters.
let figure;
function sculpt() {
  const coat='#7288cf', fold='#46589c', leg='#232a49', shoe='#7a3626', skin='#d79a75', hair='#3a2030', scarf='#e2574c';
  const b=new Clay(coat,.5);
  // Eerst de jas met een rechte zoom, daarna pas de benen eronder.
  b.limb([0,9.3,0],[0,6.6,0],1.28,1.5,{k:.6})
    .limb([0,6.8,0],[0,3.4,0],1.5,2.02,{k:.5})
    .ball([0,11.6,0],[1.5,1.95,1.06],{k:.7})
    .limb([-1.08,13,-.05],[1.08,13,-.05],.64,.64,{k:.6})
    .slab([0,2.6,0],[7,3.4,7],.05,{cut:true,k:.12})
    .limb([.8,6,0],[.84,.9,-.1],.6,.42,{c:leg,k:.05,edge:.04})
    .limb([-.8,6,0],[-.98,.9,.35],.6,.42,{c:leg,k:.05,edge:.04})
    .ball([.86,.42,.3],[.46,.42,1.12],{c:shoe,k:.12,edge:.06})
    .ball([-1.02,.42,.75],[.46,.42,1.12],{c:shoe,k:.12,edge:.06})
    .limb([1.5,12.8,-.05],[2.08,10.05,-.5],.55,.46,{both:true,k:.24})
    .limb([2.08,10.05,-.5],[.5,8.75,-1.6],.46,.37,{both:true,k:.14})
    .ball([.24,8.66,-1.84],[.42,.36,.32],{both:true,c:skin,k:.1,edge:.06})
    .tube([[-1.3,9.5,-.72],[0,9.42,-1.22],[1.3,9.5,-.72]],[.17,.17,.17],{c:fold,k:.12,edge:.05})
    .limb([0,13.2,0],[0,14.3,.1],.5,.46,{c:skin,k:.2,edge:.08})
    .ball([0,13.72,0],[.88,.46,.8],{c:scarf,k:.1,edge:.05})
    .limb([.3,13.6,-.72],[.46,12.1,-1.02],.27,.33,{c:scarf,k:.08,edge:.05})
    .paint([0,5.9,-1.8],[.07,2.1,.6],fold,{soft:.3})
    .paint([0,2.5,0],[5,1.72,5],leg,{soft:.03})
    .rough((x,y,z)=>y>4.5&&y<13?(noise(x*.9,y*.35,z*.9)-.5)*.14:0);
  const h=new Clay(skin,.2);
  h.ball([0,1,.1],[.92,1.12,1])
    .ball([0,.45,.45],[.62,.55,.62],{k:.3})
    .ball([0,.92,1.12],[.15,.22,.2],{k:.14})
    .ball([.93,.9,.05],[.14,.27,.2],{both:true,k:.08})
    .ball([0,1.32,-.18],[1.08,1.05,1.05],{c:hair,k:.1,edge:.05})
    .ball([0,.75,-.45],[.86,.72,.68],{c:hair,k:.25,edge:.05})
    .ball([0,2.05,-.98],[.6,.56,.56],{c:hair,k:.1,edge:.05})
    .tube([[-.42,1.86,-.72],[0,1.72,-.62],[.42,1.86,-.72]],[.16,.16,.16],{c:scarf,k:.06,edge:.04})
    .rough((x,y,z)=>z<.3?Math.sin(x*15+y*3)*.018:0);
  const face=[[h.build({cell:.085,box:[-1.3,-.3,-1.7,1.3,2.75,1.45],shade:.7})]];
  for(const s of [-1,1])face.push([orb(s*.36,1.02,1.03,.09,.12,.06),'#2a1a20',{gloss:.8}],
    [orb(s*.96,.58,.07,.09,.12,.09),'#ffd35e',{gloss:.9}]);
  return {
    body:join([[b.build({cell:.135,box:[-2.9,-.2,-2.7,2.9,14.9,2.4],floor:0,shade:.75})]]),
    head:join(face),
  };
}
function visitor(parent,{group,mesh}) {
  figure??=sculpt();
  const skin=matte(), all=group(parent), body=mesh(all,figure.body,skin), head=mesh(all,figure.head,skin,0,14.15,.08);
  all.scale.setScalar(10.2);
  blot(all,3.2,2.6,'#1a0f22',.55,.03);
  return t=>{
    body.scale.y=1+.005*Math.sin(t*1.7);
    all.rotation.z=.008*Math.sin(t*.6);
    head.position.y=14.15+.07*Math.sin(t*1.7);
    head.rotation.set(-.05+.03*Math.sin(t*.5),.1+.16*Math.sin(t*.37),.09+.08*Math.sin(t*.29),'YXZ');
  };
}

// Een lamp aan de lijst en een bordje zonder tekst; ze horen bij het schilderij en groeien mee.
const lamp=()=>bake((g,{curve,rod,box})=>{
  const top=H/2+.31, brass='#e0aa45';
  curve(g,brass,[[0,top-.05,.02],[0,top+.2,.12],[0,top+.27,.4],[0,top+.2,.56]],.03);
  rod(g,brass,[-.52,top+.17,.58],[.52,top+.17,.58],.075);
  shine(box(g,'#fff0bd',0,top+.11,.57,.94,.04,.09),.6);
});

const OUT=.31, DOWN=(H/2+OUT)/H;
/* Een museumzaal. De maat in de vraag is die van het schilderij zelf, zonder de lijst.
   Wand en vloer zijn alleen decor en passen zich aan; de bezoeker blijft altijd 172 cm. */
function room(root,kit,axis,paint,signs) {
  const {group,box,mesh}=kit;
  const view={width:7.6,height:7.6,dir:[1.7,1.15,10],look:[0,0,0],halo:'#ffc096'};
  const all=group(root),frame=framing(all,view.dir,7.25,7.2),walk=follow(),skin=matte();
  const art=group(all);
  painting(art,kit,signs);
  mesh(art,lamp(),skin);
  const hall=group(all);
  const wall=box(hall,paint.wall,0,.5,-.5,1,1,1), dado=box(hall,paint.dado,0,.5,.5,1,1,1), rail=box(hall,paint.trim,0,.5,.5,1,1,1);
  const skirt=box(hall,paint.trim,0,.5,.5,1,1,1), crown=box(hall,paint.trim,0,.5,.5,1,1,1), under=box(hall,'#5a3424',0,-.5,.5,1,1,1);
  // Visgraatparket: één tegel die zich over de vloer herhaalt.
  const wood=parquet(), floor=mesh(hall,new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:wood,roughness:.55}));
  const light=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:blotTexture(),color:paint.light,opacity:.62,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:blotTexture(),color:'#0a0614',opacity:.6,transparent:true,depthWrite:false}));
  light.renderOrder=1; shadow.renderOrder=2;
  all.add(light,shadow);
  const guest=group(all),live=visitor(guest,kit);
  guest.rotation.y=Math.PI-.42;
  return {
    ...view,
    set(n) {
      walk.set(n);
      hall.visible=guest.visible=light.visible=shadow.visible=Boolean(n);
    },
    update(t,dt) {
      const now=walk.step(dt),n=now||100,unit=n/(axis==='y'?H:W),h=H*unit,w=W*unit;
      const tall=h*DOWN*2,wide=w+OUT*2*unit;
      const y=Math.max(131,tall/2+44+.06*n);
      art.scale.setScalar(unit);
      art.position.set(0,now?y:0,.2*unit);
      root.rotation.y=.035*Math.sin(t*.4);
      const own=[-wide/2,wide/2,-tall/2,tall/2+.3*unit,0,.5*unit];
      if(!now){ frame([own]); return; }
      // De bezoeker staat dicht bij de wand, zodat het perspectief hem niet groter maakt.
      const x=-wide/2-28-.05*wide,left=x-34-.03*wide,right=wide/2+Math.max(24,.14*wide),top=Math.max(y+tall/2+.3*unit,176)+Math.max(13,.06*tall);
      guest.position.set(x,0,34+.25*unit);
      live(t);
      const W2=right-left,mid=(left+right)/2,trim=Math.max(3,.012*top),deep=Math.max(78,.16*W2);
      const put=(m,width,height,depth,py,pz=0)=>{ m.scale.set(width,height,depth); m.position.set(mid,py+height/2,pz+depth/2); };
      put(wall,W2,top,5,0,-5);
      const low=Math.min(44,y-tall/2-9);
      put(dado,W2,low,.8,0);
      put(rail,W2,trim*.8,2.4,low);
      put(skirt,W2,9,2,0);
      put(crown,W2+3,trim*1.5,5,top-trim*1.5,-1);
      put(under,W2,5,deep+5,-5.1,-5);
      floor.position.set(mid,0,deep/2);
      floor.scale.set(W2,1,deep);
      wood.repeat.set(W2/42,deep/42);
      light.position.set(0,y+tall*.1,.5);
      light.scale.set(Math.min(wide*.95+20,right),Math.min(tall*.85+24,top-y),1);
      shadow.position.set(unit*.12,y-unit*.24,.7);
      shadow.scale.set(wide*.64,tall*.6,1);
      const size=Math.max(n*2.6,20);
      frame([[left,right,-5,top,-5,2],[left,right,-5,0,0,deep]],[[-size*.95,size*.6,y-size/2,y+size/2,0,1],.9*(1-smooth(5,28,n)),1.5]);
    },
  };
}
function parquet() {
  const c=document.createElement('canvas');
  c.width=c.height=256;
  const x=c.getContext('2d'),tone=['#b87440','#a96735','#c5834c','#9c5c2e'];
  const L=128,S=32;
  x.fillStyle='#8a4f28';
  x.fillRect(0,0,256,256);
  for(let i=-4;i<12;i++)for(let j=-3;j<4;j++) {
    const px=i*S+j*L, py=i*S-j*L;
    x.fillStyle=tone[(i*3+j*5+40)%4];
    x.fillRect(px+1,py+1,L-2,S-2);
    x.fillStyle=tone[(i*5+j*3+41)%4];
    x.fillRect(px+1,py+S+1,S-2,L-2);
  }
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=8;
  return map;
}

export const panelHeight = (root,kit) => room(root,kit,'y',{ wall:'#1f5a6b', dado:'#164554', trim:'#e9dcc0', light:'#ffd9a0' });
export const gallery = (root,kit,item) => room(root,kit,'x',{ wall:'#7d2f4a', dado:'#612039', trim:'#f0dfc0', light:'#ffce9a' },item.signs);
