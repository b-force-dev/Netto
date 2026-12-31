import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { noise, join, wire } from '../clay.js';
import { blot, blotMaterial } from '../studio.js';
import { ground, mood } from './growth.js';
import { glide, tamed } from './flow.js';
import { tau } from './kit.js';
import { light, mix, paint, surface } from './contour.js';
import { flyingFish } from './flyingfish.js';

function tomato() {
  const parts=[[surface(26,16,(u,v)=>{
    const a=tau*u,b=Math.PI*v,r=.44*Math.sin(b)*(1+.036*Math.cos(6*a));
    return [r*Math.cos(a),.395*Math.cos(b)-.085*Math.exp(-b*b*12),r*Math.sin(a)];
  },(u,v)=>mix('#ed3921','#a7150d',.13+.13*Math.cos(u*6*tau)+.55*v**3))]];
  for(let i=0;i<6;i++) {
    const a=i*tau/6;
    parts.push([surface(3,6,(u,v)=>{
      const r=.31*v,w=.061*(2*u-1)*Math.sin(v*Math.PI);
      return [r*Math.sin(a)+w*Math.cos(a),.38+.035*Math.sin(v*4)-.096*v*v,Math.cos(a)*r-w*Math.sin(a)];
    }),i%2?'#49733a':'#65903c']);
  }
  parts.push([wire([[0,.32,0],[.01,.44,0],[.085,.508,.01]],.032),'#446223']);
  return join(parts);
}
function ketchup(root,kit) {
  const {group,mesh,lathe,disc,box,solid,batch,ring}=kit;
  const table=group(root,0,-2.36,0),bottle=group(table),cap=group(bottle);
  const sauce=new THREE.MeshStandardMaterial({color:'#ba2315',roughness:.235});
  const profile=[[0,0],[.76,0],[.863,.04],[.915,.125],[.924,.29],[.89,.43],[.878,2.13],[.93,2.37],[.927,2.48],[.878,2.56],[.783,2.6],[.754,2.69],[.69,2.82],[.573,2.95],[.471,3.17],[.382,3.97],[.408,4.07],[.41,4.21],[0,4.21]];
  lathe(bottle,sauce,profile,64);
  const paper='#fff0c8',ink='#305544';
  lathe(bottle,paper,[[.903,.62],[.898,2.024]],64);
  for(const y of [.68,.741,1.9,1.963]) ring(bottle,ink,0,y,0,.901,.011).rotation.x=Math.PI/2;
  lathe(bottle,paper,[[.452,3.436],[.404,3.942]]);
  // Alleen een gedrukte tomaat op het etiket.
  const fruit=tomato(),logo=mesh(bottle,fruit,paint(),0,1.287,.911);
  logo.scale.set(1.11,1.11,.16);
  disc(cap,paper,0,4.36,0,.46,.39);
  disc(cap,'#e1cda8',0,4.14,0,.462,.072);
  for(let i=0;i<56;i++){
    const a=i*tau/56;
    box(cap,'#f3e7d0',.46*Math.sin(a),4.34,.46*Math.cos(a),.018,.307,.022).rotation.y=a;
  }
  solid(cap);
  const positions=[];
  // De onderste kransen dragen de volgende laag.
  for(const [r,m,y,offset] of [[1.45,9,.387,0],[2.37,15,.387,.03],[1.84,12,1.043,.19],[1.41,9,1.691,.34]]) {
    for(let i=0;i<m;i++) {
      const a=offset+(i%2?-1:1)*Math.ceil(i/2)*tau/m;
      positions.push([r*Math.sin(a),y,r*Math.cos(a)]);
    }
  }
  const ripe=batch(table,fruit,paint({roughness:.32}),positions.length);
  const shade=batch(table,new THREE.PlaneGeometry(1.47,1.47).rotateX(-Math.PI/2),blotMaterial('#171437',.74),24);
  const floor=blot(table,3.94,3.54,'#132137',.64,.003);
  blot(table,1.47,1.45,'#131131',.87,.006);
  // Eén tomaat weegt ongeveer 100 gram. De laatste is kleiner als er minder nodig is.
  let target=.5,total=.5;
  return {width:6.84,height:6,dir:[.87,2.65,10],halo:'#ffc45c',
    set(n){ target=n ? tamed(n/100,12,45):.5; },
    update(t,dt) {
      total+=(target-total)*glide(dt);
      floor.scale.x=2.2+Math.min(1,total/20)*2.6;
      const part=i=>Math.cbrt(Math.min(1,Math.max(0,total-i)));
      shade.update(Math.min(24,Math.ceil(total)),(o,i)=>{
        const [x,,z]=positions[i];
        o.position.set(x,.01,z);
        o.scale.setScalar(part(i));
      });
      ripe.update(Math.ceil(total),(o,i)=>{
        const [x,y,z]=positions[i],size=part(i);
        o.position.set(x,y-(i<24?.378:.15)*(1-size),z);
        o.rotation.set(.5*(rnd(i)-.5),i*2.7,.74*(rnd(i+23)-.5));
        o.scale.setScalar(size);
        return ['#ffffff','#ffdfb6','#f4bd9e','#ffeae1'][i%4];
      });
    }};
}

function cabin(root,kit) {
  const {group,box,ball,rod,disc,plate,solid,batch}=kit;
  mood(root,{keyColor:'#99b9ff',rimColor:'#c5ddff',key:1.55,sky:.85});
  root.parent.fog=new THREE.FogExp2('#738aca',.039);
  const plot=group(root,0,-1.7,0),house=group(plot),pine=group(plot);
  const wood='#804126',trim='#e7ae6e',roof='#522631',snow='#e9f5ff',warm=kit.flat('#ffca68');
  for(let i=0;i<11;i++) {
    const y=.085+.169*i;
    for(const s of [-1,1]) {
      rod(house,i%2?wood:'#9c5833',[-1.88,y,1.19*s],[1.88,y,1.19*s],.105);
      rod(house,wood,[1.68*s,y+.04,-1.38],[1.68*s,y+.04,1.38],.105);
    }
  }
  plate(house,wood,[[-1.79,1.8],[0,3.23],[1.79,1.8]],2.5);
  for(const s of [-1,1]) {
    const slope=group(house,1.055*s,2.449,0);
    slope.rotation.z=-s*.667;
    box(slope,roof,0,0,0,2.78,.21,3.39,.043);
    box(slope,snow,0,.158,0,2.78,.224,3.43,.107);
    for(let j=0;j<13;j++) ball(slope,snow,1.29*s,.143,j*.257-1.54,.157,.12+.07*rnd(j),.177);
    rod(house,trim,[0,3.17,1.302],[1.71*s,1.82,1.302],.065);
  }
  box(house,'#432d39',0,.76,1.32,.81,1.52,.118,.035);
  for(let i=0;i<5;i++) box(house,wood,i*.137-.274,.726,1.389,.127,1.409,.04);
  ball(house,'#d79845',.232,.68,1.44,.056);
  function windowAt(x,y,z,w,h,turn=0) {
    const win=group(house,x,y,z),pane=group(plot,x,y,z);
    win.rotation.y=pane.rotation.y=turn;
    box(win,'#412230',0,0,0,w+.124,h+.12,.102);
    box(pane,warm,0,0,.057,w,h,.032);
    for(const [a,b] of [[w,.039],[.04,h]]) box(win,wood,0,0,.086,a,b,.044);
    box(win,trim,0,-h/2-.07,.05,w+.21,.093,.21,.028);
    box(win,snow,0,-h/2-.016,.117,w+.165,.058,.116,.026);
    light(pane,'#ff912a',0,0,.19,w*2.38,.67);
  }
  for(const s of [-1,1]) windowAt(1.054*s,1,1.34,.674,.75);
  windowAt(0,2.305,1.296,.48,.52);
  windowAt(1.817,1,.05,.97,.77,Math.PI/2);
  for(let i=0;i<11;i++) box(house,i%2?'#994735':'#af5941',.84,2.64+.157*i,-.41,.481,.151,.517,.011);
  box(house,roof,.84,4.344,-.41,.61,.151,.654,.028);
  box(house,snow,.84,4.456,-.41,.64,.124,.687,.06);
  solid(house);
  for(let i=0;i<29;i++){
    const x=rnd(i)*15-7.5,z=-3.63-rnd(i+5)*3.3,h=2+rnd(i+19)*3.2;
    rod(pine,wood,[x,0,z],[x,h*.47,z],.085);
    for(let j=0;j<4;j++) {
      const y=h*(.31+j*.17),w=h*(.2-j*.03);
      disc(pine,'#173b4c',x,y,z,w,h*.4,.025,10);
      disc(pine,'#c7dfef',x,y+.082*h,z,w*.94,h*.37,.02,10);
    }
  }
  solid(pine);
  const drift=ground(plot,{rx:13,rz:10,fade:.16,rings:60,sides:118,
    height:(x,z)=>.16*noise(x,1,z)+.1*Math.sin(x*2+z),
    color:(x,z)=>mix('#93b9ec','#fffaff',Math.min(1,Math.hypot(x*.46,z*.62)**2))});
  const flakes=batch(root,new THREE.IcosahedronGeometry(1,0),kit.flat('#daedff'),520);
  let depth=.493,goal=depth;
  return {width:7.6,height:6.88,dir:[4,2.93,10],look:[0,.18,0],halo:'#c6deff',
    set(n){goal=n?3.79*n/(n+226):.493;},
    update(t,dt){
      depth+=(goal-depth)*glide(dt);
      drift.position.y=depth;
      plot.position.y=-1.7-depth*.49;
      flakes.update(Math.floor(98+depth*106),(o,i)=>{
        o.position.set(rnd(i)*12-6+.21*Math.sin(i+t),4-((rnd(i+97)*8+t*(.49+rnd(i+82)))%8),rnd(i+119)*9-5);
        o.scale.setScalar(.009+.021*rnd(i+51));
      });
    }};
}
export default [flyingFish,ketchup,cabin];
