// Een ouderwetse winkelweegschaal: links een telefoon, rechts precies zoveel gram aan koperen gewichten als de gok.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { glide } from './flow.js';
import { tau } from './kit.js';

const ARM=10.6, PAN=7.4, TOP=13.6;
const RED='#b8352f', BRASS='#d9a441', PALE='#f6d98c', DARK='#3a1f22', IRON='#7c2320';

const stand=()=>bake((g,{ box,disc,rod,plate,ball,curve })=>{
  shine(box(g,DARK,0,.55,0,29,1.1,12.4,.5),.4);
  shine(box(g,RED,0,2.5,0,26.6,3.2,10.2,1.2),.7);
  shine(box(g,IRON,0,4.35,0,20,.9,7.4,.45),.6);
  shine(box(g,BRASS,0,1.42,0,27.3,.3,10.9,.14),.8);
  for (const s of [-1,1]) {
    // Een dunne gouden bies op de voorkant, aan weerszijden van het medaillon.
    curve(g,BRASS,[[s*2.7,1.95,5.1],[s*10.9,1.95,5.1],[s*11.3,2.5,5.1],[s*10.9,3.1,5.1],[s*2.7,3.1,5.1],[s*2.35,2.5,5.1]],.09,true);
    for (const z of [-4.4,4.4]) shine(ball(g,BRASS,s*12.4,.35,z,.9,.55,.9),.7);
  }
  shine(disc(g,BRASS,0,2.55,5.05,1.55,.3,1.4),.9).rotation.x=Math.PI/2;
  shine(disc(g,RED,0,2.55,5.2,1.05,.2,.95),.8).rotation.x=Math.PI/2;
  // Kolom met een boog waarlangs de wijzer loopt.
  shine(disc(g,RED,0,6.7,-1.9,2.1,4.4,1.15),.7);
  shine(disc(g,BRASS,0,8.95,-1.9,1.5,.35),.8);
  rod(g,BRASS,[0,9,-1.9],[0,16.8,-1.9],.36);
  curve(g,BRASS,Array.from({length:9},(_,i)=>{ const a=(i-4)*.06; return [Math.sin(a)*9.4,7.6+Math.cos(a)*9.4,-1.9]; }),.34);
  for (let i=-4; i<=4; i++) { const a=i*.0575; rod(g,i?DARK:PALE,[Math.sin(a)*9.1,7.6+Math.cos(a)*9.1,-1.5],[Math.sin(a)*9.75,7.6+Math.cos(a)*9.75,-1.5],i?.09:.17); }
});
const beam=()=>bake((g,{ plate,disc,ball,rod })=>{
  const up=[], down=[];
  for (let i=0; i<=24; i++) { const x=-ARM-.7+(ARM+.7)*i/12, w=.55+1.05*Math.cos(x/(ARM+.7)*Math.PI/2)**1.6; up.push([x,w]); down.unshift([x,-w*.7]); }
  for (const z of [-1.3,1.3]) shine(plate(g,IRON,[...up,...down],.5,.14),.6).position.z=z;
  shine(disc(g,BRASS,0,0,0,1.05,3.7),.9).rotation.x=Math.PI/2;
  for (const s of [-1,1]) shine(disc(g,BRASS,s*ARM,0,0,.62,3.5),.9).rotation.x=Math.PI/2;
  rod(g,PALE,[0,1,-1.25],[0,8.7,-1.25],.16); shine(ball(g,PALE,0,8.8,-1.25,.24,.55,.2),.8);
});
const pan=()=>bake((g,{ lathe,rod,disc })=>{
  shine(rod(g,BRASS,[0,0,0],[0,5.6,0],.42),.8);
  shine(disc(g,BRASS,0,5.4,0,1.1,.8,2.5),.8);
  shine(lathe(g,BRASS,[[0,5.8],[PAN*.86,5.85],[PAN,6.35],[PAN+.12,6.55],[PAN-.05,6.62],[PAN*.88,6.2],[0,6.1]],72),.75);
  shine(lathe(g,PALE,[[PAN+.12,6.44],[PAN+.24,6.56],[PAN+.1,6.7],[PAN-.08,6.62]],72),.9);
});
// Eén gewicht met een knop; straal 1.
const weight=()=>bake((g,{ lathe })=>{
  shine(lathe(g,'#e0ab48',[[0,0],[.93,0],[1,.07],[1,1.56],[.93,1.68],[.5,1.74],[.3,1.82],[.24,2.0],[.36,2.14],[.47,2.32],[.44,2.52],[.26,2.66],[0,2.7]],40),.85);
  shine(lathe(g,'#fbe4a2',[[1.001,.3],[1.03,.35],[1.03,.4],[1.001,.45]],40),.9);
  shine(lathe(g,'#fbe4a2',[[1.001,1.24],[1.03,1.29],[1.03,1.34],[1.001,1.39]],40),.9);
});

function wallpaper() {
  const c=document.createElement('canvas'); c.width=360; c.height=744;
  const x=c.getContext('2d'), sky=x.createLinearGradient(0,0,0,744);
  [[0,'#1d2a78'],[.3,'#7a4bb0'],[.55,'#ff8a76'],[.72,'#ffc987']].forEach(s=>sky.addColorStop(...s));
  x.fillStyle=sky; x.fillRect(0,0,360,744);
  x.fillStyle='#fff0c4'; x.beginPath(); x.arc(238,392,46,0,tau); x.fill();
  [['#d5688a',470,30,.013,0],['#8b3f86',545,34,.011,2],['#4a2a74',618,28,.016,4],['#26204f',684,16,.02,1]].forEach(([color,y,a,f,p])=>{
    x.fillStyle=color; x.beginPath(); x.moveTo(0,744);
    for (let i=0; i<=360; i+=6) x.lineTo(i,y+Math.sin(i*f+p)*a+Math.sin(i*f*2.7+p*2)*a*.3);
    x.lineTo(360,744); x.fill();
  });
  x.fillStyle='#06070d'; x.beginPath(); x.arc(180,36,11,0,tau); x.fill();
  x.fillStyle='#ffffffd0'; x.beginPath(); x.roundRect(126,722,108,6,3); x.fill();
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8;
  return map;
}
// Plat vlak met ronde hoeken, in centimeters.
function pane(w,h,r) {
  const s=new THREE.Shape(), a=w/2, b=h/2;
  s.moveTo(-a+r,-b); s.lineTo(a-r,-b); s.absarc(a-r,-b+r,r,-tau/4,0); s.lineTo(a,b-r); s.absarc(a-r,b-r,r,0,tau/4);
  s.lineTo(-a+r,b); s.absarc(-a+r,b-r,r,tau/4,tau/2); s.lineTo(-a,-b+r); s.absarc(-a+r,-b+r,r,tau/2,tau*.75);
  return s;
}
const flat=(w,h,r)=>{
  const g=new THREE.ShapeGeometry(pane(w,h,r),10), { position:p,uv }=g.attributes;
  for (let i=0; i<p.count; i++) uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);
  return g;
};
function phone(parent,{ group,mesh }) {
  const W=7.16, H=14.76, D=.78, R=1.18, all=group(parent);
  const rim=new THREE.ExtrudeGeometry(pane(W-.24,H-.24,R-.12),{depth:D-.24,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:4,curveSegments:14}).translate(0,0,-(D-.24)/2);
  const metal=new THREE.MeshPhongMaterial({color:'#8fb7c4',specular:'#dff4ff',shininess:60});
  mesh(all,rim,metal);
  mesh(all,flat(W-.2,H-.2,R-.1),new THREE.MeshPhongMaterial({color:'#05060b',specular:'#8899bb',shininess:90}),0,0,D/2+.012);
  mesh(all,flat(W-.62,H-.62,R-.3),new THREE.MeshBasicMaterial({map:wallpaper()}),0,0,D/2+.03);
  // Een schuine glans over het glas.
  const g=new THREE.Shape([[-2.3,7.1],[.2,7.1],[-3.2,-.6],[-3.2,4.4]].map(p=>new THREE.Vector2(...p)));
  mesh(all,new THREE.ShapeGeometry(g),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.075,depthWrite:false}),0,0,D/2+.045);
  for (const [x,y,h] of [[W/2,2.6,1.7],[-W/2,3.4,1],[-W/2,1.9,1]]) mesh(all,new THREE.BoxGeometry(.12,h,.3),metal,x,y,0);
  return all;
}

const COINS=[50000,20000,10000,5000,2000,1000,500,200,100,50,20,10,5,2,1], MANY=9;
// De gok als een echte gewichtenset, grootste achteraan. Elk gewicht zoekt een vrije plek op de schaal.
function laid(n) {
  const list=[];
  for (const c of COINS) while (n>=c && list.length<MANY) { n-=c; list.push(c); }
  const size=list.map(c=>c<=1000?.4*Math.cbrt(c):4+.62*Math.log(c/1000));
  const area=size.reduce((s,r)=>s+r*r,0), fit=Math.min(1.12,Math.sqrt(.5*PAN*PAN/Math.max(.1,area)));
  const spots=[];
  size.forEach(q=>{
    const r=q*fit; let best=null;
    for (let i=0; i<900; i++) {
      const d=PAN*.93*Math.sqrt(i/900), a=i*2.399963, x=Math.sin(a)*d, z=Math.cos(a)*d;
      if (d+r>PAN*.95 || spots.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+r+.16)) continue;
      const cost=Math.hypot(x,z)+(spots.length?-.25*z:.35*z);
      if (!best||cost<best.cost) best={x,z,r,cost};
    }
    if (best) spots.push(best);
  });
  return spots;
}

export function phoneScale(root,kit) {
  const { group,mesh,batch }=kit, all=group(root,0,-3.05,0), skin=matte({roughness:.55});
  all.scale.setScalar(.208); all.rotation.y=-.12;
  mesh(all,stand(),skin); blot(all,20,11,'#071a3d',.6,.03);
  const lever=group(all,0,7.6,0); mesh(lever,beam(),skin);
  const shape=pan(), pans=[-1,1].map(s=>{ const p=group(all,s*ARM,0,0); mesh(p,shape,skin); return p; });
  const mobile=phone(pans[0],kit); mobile.position.set(.1,6.15+7.38,.4); mobile.rotation.set(-.07,.34,0,'YXZ');
  blot(pans[0],3.7,1.5,'#5a2f10',.6,6.24).position.z=.3;
  const pile=batch(pans[1],weight(),skin,MANY);
  let spots=[], count=0, tilt=.155, speed=0, drop=0, still=false;
  return {
    height:7.0,width:8.1,dir:[.5,2.1,10],look:[0,-.05,0],halo:'#7fc4ff',
    set(n,real) {
      still=!!real; const was=spots.length; count=n; spots=n?laid(n):[]; drop=was?.35:1;
    },
    update(t,dt) {
      // Zonder gewichten hangt de telefoon laag. Met gewichten blijft hij zacht schommelen; pas bij de onthulling staat hij stil.
      const goal=!count?.155:still?0:.062*Math.sin(t*1.25+.9);
      if (dt) for (let i=0; i<3; i++) { const h=dt/3; speed+=((goal-tilt)*42-speed*4.6)*h; tilt+=speed*h; } else { tilt=goal; speed=0; }
      drop+=(0-drop)*glide(dt,9);
      lever.rotation.z=tilt;
      pans.forEach((p,i)=>{ const s=i?1:-1; p.position.set(s*ARM*Math.cos(tilt),7.6+s*ARM*Math.sin(tilt),0); });
      pile.update(spots.length,(o,i)=>{ const p=spots[i]; o.position.set(p.x,6.12+drop*3,p.z); o.scale.setScalar(p.r); });
      all.rotation.y=-.12+.05*Math.sin(t*.4);
    },
  };
}
