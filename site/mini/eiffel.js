import * as THREE from 'three';
import { landmark } from '../landmarks.js';
import { rnd, clamp } from '../worlds.js';
import { blot } from '../studio.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { light } from './contour.js';
import { retreat } from './haze.js';

// De lichten van de stad onderaan de toren, langs de lanen van het Champ-de-Mars.
function paris(root,kit) {
  const {group,box,ball,batch,solid,flat}=kit;
  const streets=group(root);
  box(streets,'#212341',0,-.091,0,42,.16,39);
  box(streets,'#212341',0,-.091,49.5,90,.16,60); // voor een hoge smalle strook
  for(const s of [-1,1]) {
    const avenue=group(streets,s*2.15,0,0);
    avenue.rotation.y=s*.27;
    box(avenue,'#6f5354',0,-.002,0,.761,.017,13);
    for(const k of [-1,1]) box(avenue,'#dd9b66',.362*k,.01,0,.022,.01,13);
  }
  solid(streets);
  const blocks=batch(root,new THREE.BoxGeometry(), '#fff',300);
  const roofs=batch(root,new THREE.CylinderGeometry(.405,.695,.18,4).rotateY(Math.PI/4),'#414162',300);
  const rooms=batch(root,new THREE.BoxGeometry(.061,.079,.031),flat('#fff'),1800);
  const houses=Array.from({length:300},(_,i)=>{
    const x=(i%30-14.5)*.993,z=-4.76-Math.floor(i/30)*.99;
    return [x,z,.35+.61*rnd(i)+.079*Math.abs(x)];
  });
  blocks.update(300,(o,i)=>{
    const [x,z,h]=houses[i];o.position.set(x,h*.5,z);o.scale.set(.908,h,.914);
    return ['#66566c','#8c7876','#594f68','#786275'][i%4];
  });
  roofs.update(300,(o,i)=>{const [x,z,h]=houses[i];o.position.set(x,h+.09,z);});
  rooms.update(1800,(o,i)=>{
    const [x,z,h]=houses[Math.floor(i/6)];
    o.position.set(x+((i%3)-1)*.233,h-.107-(i%6<3?.163:0),z+.461);
    return rnd(i+91)>.34?'#ffcd83':'#3e3552';
  });
  const lamp=batch(root,new THREE.SphereGeometry(1,7,5),flat('#ffe191'),88);
  lamp.update(88,(o,i)=>{
    const s=i%2?1:-1,z=Math.floor(i/4)*.437-5.22;
    o.position.set(s*(2.15+z*.278+(i%4<2?.36:-.36)),.051,z);
    o.scale.setScalar(.038);
  });
  const trees=batch(root,new THREE.IcosahedronGeometry(1,1),'#fff',96);
  trees.update(96,(o,i)=>{
    const s=i%2?1:-1,z=Math.floor(i/2)*.173-3.49;
    o.position.set(s*(2.77+z*.278+.092*rnd(i)),.164,z);
    o.scale.set(.179,.196+.157*rnd(i+89),.174);
    return i%4<2?'#264544':'#1c373b';
  });
  const moon=flat('#ffe8a6');moon.fog=false;
  ball(root,moon,-6.774,6.795,-10,1.023);
  light(root,'#ffd895',-6.774,6.795,-8.93,7);
  const stars=batch(root,new THREE.IcosahedronGeometry(1),flat('#fff3cb'),112);
  stars.update(112,(o,i)=>{
    o.position.set(rnd(i)*24-15,1.62+rnd(i+16)*9,-13.1-rnd(i+42));
    o.scale.setScalar(.007+.022*rnd(i+27));
  });
}

export function eiffel(root,kit,item) {
  const {group,mesh,box,sign,batch,solid}=kit;
  mood(root,{keyColor:'#f6c98a',rimColor:'#a5bcff',key:1.715,sky:.687,rim:1.315});
  root.parent.fog=new THREE.FogExp2('#555491',.033); retreat(root.parent,13.5);
  const city=group(root,0,-3.39,0);
  paris(city,kit);
  const tower=group(city),level={value:.62};
  const iron=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.18});
  iron.onBeforeCompile=shader=>{
    shader.uniforms.level=level;
    shader.vertexShader='varying float h;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nh=position.y;');
    shader.fragmentShader='varying float h;uniform float level;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      float on=1.-smoothstep(level-.016,level+.003,h);
      diffuseColor.rgb*=mix(vec3(.39,.55,.89),vec3(1.43,1.11,.76),on);
      totalEmissiveRadiance+=vec3(.31,.096,.008)*on+vec3(.048,.038,.071);
    `);
  };
  mesh(tower,landmark('eiffel'),iron).scale.setScalar(7.1);
  // Ramen van de restaurants en de balustrades aan de drie verdiepingen.
  const balconies=group(tower);
  for(const [y,w,n] of [[1.375,1.704,17],[2.569,.981,10],[6.104,.251,4]]) {
    for(let i=0;i<4;i++){
      const side=group(balconies,0,y,0);
      side.rotation.y=i*Math.PI/2;
      for(let j=0;j<n;j++){
        const x=(j-(n-1)*.5)*w/n;
        box(side,'#4e3241',x,0,w/2,w/n*.944,.122,.037);
        box(side,j%3?'#ffc579':'#ffeba0',x,.006,w/2+.025,w/n*.68,.066,.013);
      }
      box(side,'#e1ac68',0,.073,w/2,w+.078,.028,.117);
    }
  }
  if(item.signs){
    sign(balconies,'#fcdfa7','+',-.413,1.22,.943,.086);
    sign(balconies,'#fcdfa7','=',.413,1.22,.943,.086);
  }
  solid(balconies);
  blot(city,2.38,1.78,'#0e1223',.96,.021);
  const bulbs=batch(tower,new THREE.SphereGeometry(1,6,4),kit.flat('#ffdd83'),368);
  bulbs.update(368,(o,i)=>{
    const h=(Math.floor(i/4)+.5)*.84/92,r=7.1*(.19*Math.exp(-h*3.55)+.0095)+.019;
    o.position.set(i%2?r:-r,7.1*h,i%4<2?r:-r);o.scale.setScalar(.022-.009*h);
  });
  const tip=light(tower,'#ffb543',0,7.113,0,.527,.93);
  const front=light(tower,'#ffab38',0,0,0,1.35,.86);
  const path=h=>{
    const outer=7.1*(.19*Math.exp(-h*3.55)+.0095);
    const x=Math.max(0,outer-.246)*Math.max(0,1-h**2);
    return [x,h*7.1,outer+.018];
  };
  // Elke tree heeft een vaste plek; het licht klimt steeds langzamer en houdt nergens op. Tot EXACT brandt er precies een tree per tel.
  const EXACT=5200, MORE=800, rise=n=>1.015*n/(n+4500), knee=rise(EXACT);
  const treads=batch(tower,new THREE.BoxGeometry(.058,.0023,.025),kit.flat('#fff5b4'),EXACT+MORE);
  treads.update(EXACT+MORE,(o,i)=>{
    const h=i<EXACT?rise(i+1):knee+(1-knee)*(i+1-EXACT)/MORE;
    o.position.set(...path(h));
    const span=.026+.066*Math.max(0,1-h*2);
    o.position.x+=span*(1-Math.abs(h/.0616%1-.5)*4);
  });
  let now=.62,goal=now;
  return {width:6.14,height:8.21,dir:[2.39,.79,10],halo:'#ff9557',
    set(n){goal=n?rise(n):.62;},
    update(t,dt) {
      now+=(goal-now)*glide(dt,5);
      level.value=now;
      bulbs.mesh.count=4*Math.round(92*clamp(now/.84));
      treads.mesh.count=Math.round(now<knee?4500*now/(1.015-now):EXACT+MORE*clamp((now-knee)/(1-knee)));
      front.position.set(...path(now));
      front.material.opacity=.79+.1*Math.cos(t*2.3);
      tip.material.opacity=.61+.27*Math.sin(t*2);
    }};
}
