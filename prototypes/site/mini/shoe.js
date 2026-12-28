import * as THREE from 'three';
import { bake, loft, shine } from '../craft.js';
import { matte } from '../studio.js';
import { tau } from './kit.js';

// Dwarsdoorsneden van hiel tot neus. De zool volgt de kromming van de wreef.
export function trainer(parent,kit,{upper='#244fb1',stripe='#55ceb9',trim='#f65239'}={}) {
  const cream='#fff3d4',navy='#202342',blue=upper,mint=stripe,coral=trim;
  const bands=[];
  const profile=[
    [-2.64,.15,.23,1.63],[-2.55,.1,.59,1.85],[-2.36,.06,.798,1.947],
    [-1.96,.044,.893,1.895],[-1.58,.04,.867,1.724],[-1.13,.052,.819,1.677],
    [-.86,.081,.776,1.699],[-.58,.098,.727,1.886],[-.34,.105,.734,1.746],
    [.03,.079,.776,1.52],[.421,.032,.866,1.333],[.84,.018,.953,1.155],
    [1.32,.033,.993,1.084],[1.84,.103,.921,1.094],[2.219,.197,.765,1.065],
    [2.499,.313,.479,1.012],[2.61,.457,.169,.921],
  ];
  function strip(low,high,wide,color,round=.39) {
    const rings=profile.map(([x,floor,width,top])=>{
      const a=low(floor,top),b=high(floor,top);
      const bend=q=>Math.sign(q)*Math.abs(q)**round;
      return Array.from({length:32},(_,i)=>{
        const angle=i/32*tau;
        return [x,(a+b)/2+bend(Math.cos(angle))*(b-a)/2,width*wide*bend(Math.sin(angle))];
      });
    });
    bands.push([loft(rings),color]);
  }
  strip(y=>y,y=>y+.151,1.021,navy);
  strip(y=>y+.107,y=>y+.449,1.044,cream);
  strip(y=>y+.354,y=>y+.51,1.033,mint);
  strip(y=>y+.411,(y,h)=>h,.978,blue,.765);
  const design=bake((g,{group,box,ball,curve,plate,disc,ring})=>{
    const heel=group(g,-1.647,1.783,0);
    heel.rotation.z=-.109;
    ball(heel,navy,0,.016,0,.731,.088,.473);
    const rim=ring(heel,cream,0,.06,0,.681,.083);
    rim.rotation.x=Math.PI/2;
    rim.scale.set(1.17,.772,1.08);
    box(g,coral,-2.433,1.932,0,.14,.53,.321,.069).rotation.z=.145;
    box(g,navy,-.591,1.81,0,.671,.186,.807,.084).rotation.z=-.429;
    box(g,coral,-.639,1.911,0,.394,.021,.469,.015).rotation.z=-.428;
    for(const s of [-1,1]) {
      const side=group(g,0,0,s*.014);
      curve(side,'#163775',[[-2.476,.57,s*.646],[-2.1,1.01,s*.907],[-1.576,1.25,s*.806],[-1.134,1.303,s*.691]],.075);
      curve(side,cream,[[-2.44,1.274,s*.711],[-2.14,1.494,s*.788],[-1.73,1.565,s*.742],[-1.105,1.395,s*.708]],.041);
      curve(side,coral,[[-1.687,.284,s*.911],[-1.172,.285,s*.87],[-.837,.323,s*.794]],.076);
      for(let i=0;i<3;i++) {
        const panel=plate(side,i===0?navy:mint,[[-.55,.606],[-.34,.606],[-.091,1.053],[-.294,1.123]],.062,.037);
        panel.position.set(-.778+i*.307,0,s*(.791-i*.024));
        panel.rotation.y=-s*.129;
      }
      for(let i=0;i<4;i++){
        const x=-.454+i*.32,y=1.678-i*.171;
        const eye=disc(side,navy,x,y,s*.554,.1,.066);
        eye.rotation.x=.704*s;
        curve(side,cream,[[x,y+.031,s*.57],[x+.064,y+.22,s*.379],[x+.141,y+.268,0],[x+.234,y+.178,-s*.349],[x+.302,y-.09,-s*.57]],.035);
      }
    }
    for(let i=0;i<11;i++)box(g,navy,-2.258+i*.411,.033+(i>8?.041*(i-8):0),0,.193,.113,1.358,.053);
    for(const s of [-1,1]) {
      const lace=ring(g,cream,-.412,1.986,.258*s,.138,.029);
      lace.scale.set(.686,1.65,1);
      lace.rotation.set(1.44,.162,s*.589);
    }
    shine(ball(g,cream,-.403,1.998,0,.103,.071,.091),.18);
  },bands);
  const shoe=kit.mesh(parent,design,matte());
  shoe.position.y=-1.05;
  return shoe;
}
