import * as THREE from 'three';
import { join, orb, place } from '../clay.js';
import { matte } from '../studio.js';
import { counted } from './counted.js';
import { books } from './shelves.js';
import { pizzas } from './pizza.js';

// Een houten viool met de vier snaren, kam en strijkstok.
function violin(root,kit){
  const {group,ball,box,rod,plate,disc,curve,solid}=kit;
  const all=group(root),body=group(all,0,.094,0);
  const wood='#a84318',light='#e3852e',rim='#75331e',dark='#36202a',ivory='#ffdd98';
  const edge=[[0,-2.445],[.461,-2.404],[.916,-2.258],[1.138,-1.973],[1.245,-1.668],[1.219,-1.364],[1.119,-1.144],[.937,-.955],[1.027,-.868],[.848,-.866],[.721,-.776],[.641,-.569],[.654,-.353],[.752,-.179],[.914,-.123],[.826,-.039],[.983,.202],[1.034,.444],[.994,.699],[.872,.941],[.659,1.119],[.389,1.216],[0,1.246]];
  const outline=[...edge,...edge.slice(1,-1).reverse().map(([x,y])=>[-x,y])];
  for(const [color,z,d,r] of [[rim,-.161,.089,1],[wood,0,.316,.981],[rim,.179,.062,1],[ivory,.222,.027,.985],[light,.246,.035,.956]]){
    const skin=plate(body,color,outline,d,.023);
    skin.position.z=z;skin.scale.set(r,r,1);
  }
  for(const s of [-1,1]){
    const f=[[.459,-.201],[.391,-.215],[.382,-.344],[.49,-.593],[.524,-.881],[.595,-.963],[.738,-.886]];
    curve(body,dark,f.map(([x,y])=>[x*s,y,.294]),.038);
    for(const [x,y] of [f[0],f.at(-1)])ball(body,dark,x*s,y,.291,.071,.074,.025);
  }
  box(body,wood,0,1.481,.155,.296,2.426,.241,.077);
  plate(body,dark,[[-.227,-.149],[.227,-.149],[.113,2.292],[-.113,2.292]],.054,.031).position.z=.346;
  plate(body,dark,[[-.096,-2.294],[-.249,-1.413],[.249,-1.413],[.096,-2.294]],.081,.037).position.z=.367;
  box(body,ivory,0,-.743,.418,.561,.073,.254,.021);
  box(body,ivory,0,2.219,.383,.331,.077,.049,.013);
  ball(body,dark,-.497,-2.017,.358,.453,.284,.071).rotation.z=.34;
  for(let i=0;i<4;i++){
    const s=i%2?1:-1,y=2.329+i*.169;
    rod(body,dark,[0,y,.226],[s*.322,y,.226],.036);
    ball(body,rim,s*.342,y,.217,.092,.066,.094);
    const x=i-1.5;
    rod(body,ivory,[.083*x,-1.504,.437],[.083*x,-.754,.549],.009);
    rod(body,ivory,[.083*x,-.754,.549],[.046*x,2.218,.428],.009);
  }
  disc(body,rim,0,2.743,.153,.136,.533,.143);
  ball(body,wood,0,3.051,.174,.201,.198,.188);
  ball(body,light,0,3.068,.339,.122,.104,.062);
  const bow=group(all,.81,.083,.786);
  bow.rotation.z=-1.263;
  curve(bow,rim,[[0,-2.917,0],[-.081,-1.742,0],[-.089,.349,0],[-.103,2.063,0],[-.152,2.451,0]],.045);
  rod(bow,ivory,[-.236,-2.703,.004],[-.236,2.451,.004],.039);
  box(bow,dark,-.113,-2.601,0,.241,.358,.141,.032);
  box(bow,wood,-.208,2.445,0,.173,.172,.12,.021);
  solid(bow);solid(body);
  return all;
}

function pegDoll(){
  return join([
    [place(new THREE.CylinderGeometry(.123,.236,.448,12),0,-.143,0),'#ffffff'],
    [orb(0,.239,0,.212,.224,.198,undefined,10),'#ffedcd'],
    [orb(0,.381,-.045,.22,.123,.193,undefined,9),'#704230'],
    [orb(0,.018,0,.174,.052,.171,undefined,8),'#ffe3a2'],
    ...[-1,1].flatMap(s=>[
      [orb(s*.067,.236,.188,.021,.027,.016,undefined,6),'#392232'],
      [orb(s*.121,-.367,.072,.097,.083,.137,undefined,7),'#493047'],
      [orb(s*.224,-.069,0,.063,.168,.083,[0,0,s*.381],7),'#ffffff'],
    ]),
  ]);
}
function family(root,kit){
  const instrument=violin(root,kit);
  const choir=kit.group(root,0,-1.827,.337);
  choir.rotation.set(-.187,.182,0,'YXZ');
  const paint=['#ff9b68','#ffc782','#a3e6e3','#e6b6ff','#ffd99b'];
  const children=counted(choir,kit,{
    geo:pegDoll(),material:matte(),maxSize:1.591,wide:.627,limit:280,
    tint:i=>paint[(i*3+Math.floor(i/4))%paint.length],
    draw(x){
      x.fillStyle='#ffddb7';x.beginPath();x.arc(48,25,22,0,Math.PI*2);x.fill();
      x.fillStyle='#55d5d3';x.beginPath();x.moveTo(32,45);x.lineTo(66,45);x.lineTo(81,88);x.lineTo(15,88);x.fill();
    },
  });
  let active=0,progress=0;
  return {
    height:7.825,width:8.677,dir:[1.915,1.799,10],halo:'#ffbb72',
    set(n){active=n?1:0;children(n,6.982,2.887);},
    update(t,dt){
      progress+=(active-progress)*(dt?1-Math.exp(-dt*8):1);
      instrument.rotation.set(.044,-.102+.123*Math.sin(t*.51),-.688-.232*progress,'YXZ');
      instrument.position.set(-.128,-.293+1.755*progress+.041*Math.sin(1.256*t),-.046);
      instrument.scale.setScalar(1.071-.266*progress);
    },
  };
}

export default [books,family,pizzas];
