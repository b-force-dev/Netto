import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { noise } from '../clay.js';
import { blot } from '../studio.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { hull, mix, paint, surface } from './contour.js';

// De geledingen van de hals gaan aan de flanken over in kleine, dakpansgewijze schubben.
function scales() {
  const mat=paint({roughness:.43});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 tile;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntile=uv;');
    shader.fragmentShader='varying vec2 tile;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=tile;
      float row=floor(p.y);p.x+=.5*mod(row,2.);
      float r=length((fract(p)-.5)*vec2(1.7,1.32));
      float plate=1.-smoothstep(.66,.93,r);
      float glint=smoothstep(.15,.43,fract(p.y))*(1.-smoothstep(.48,.84,fract(p.y)));
      diffuseColor.rgb*=.71+.27*plate+.22*glint;
    `);
  };
  return mat;
}

function head(kit,neck) {
  const {group,mesh,ball,curve,solid}=kit;
  const skull=group(neck,0,0,.139),trim=group(skull);
  const gold='#e59c39',black='#171716';
  skull.rotation.y=1.169;
  const profile=[[-.648,.005,.003,.004],[-.633,.007,.048,.118],[-.578,.02,.128,.241],[-.377,.042,.192,.318],[-.117,.02,.23,.365],[.144,.016,.218,.348],[.359,-.081,.181,.239],[.449,-.132,.067,.135]];
  mesh(skull,hull(profile,(u,v,x,y)=>{
    if(y<-.073+.027*x)return '#e8cb85';
    return mix('#44382b','#988143',Math.min(1,.119+Math.abs(u-.5)*1.414+.13*Math.cos(x*31)));
  },47,56),paint({roughness:.46}));
  for(const s of [-1,1]){
    const eye=group(trim,-.32,.081,.311*s);
    eye.rotation.y=-.248*s;
    ball(eye,black,0,0,0,.093,.092,.049);
    ball(eye,gold,0,0,.022*s,.078,.073,.043);
    ball(eye,'#0e1114',-.008,0,.053*s,.047,.056,.025);
    ball(eye,'#fffada',-.026,.023,.076*s,.015);
    curve(eye,'#655126',[[-.116,.053,0],[-.025,.09,s*.035],[.139,.072,0]],.026);
    ball(trim,black,-.556,.07,.245*s,.025,.014,.017);
    curve(trim,'#372115',[[-.635,-.024,0],[-.577,-.052,.217*s],[-.39,-.066,.285*s],[-.14,-.045,.355*s],[.133,-.031,.343*s]],.011);
  }
  solid(trim);
  const tongue=group(skull,-.58,-.032,0);
  curve(tongue,'#951d39',[[0,0,0],[-.19,-.048,0],[-.366,-.092,0]],.019);
  for(const s of [-1,1])curve(tongue,'#f45353',[[-.35,-.091,0],[-.457,-.099,s*.046],[-.598,-.064,s*.095]],.011);
  solid(tongue);
  return t=>{tongue.scale.x=.025+.975*Math.pow(.5+.5*Math.cos(t*2.7),4);};
}

// Het lijf vormt een spiraal. Bij het uitrollen wijzigt alleen het bestaande puntenrooster.
function coils(parent,kit,skin) {
  const cols=24,rows=212;
  const g=surface(cols,rows,()=>[0,0,0],(u,v)=>{
    const line=Math.abs((v*13)%1-.5);
    return mix('#443324','#bea65b',clamp(.24*Math.sin(tau*u)+.62*(line<.087?1:0)+.16*Math.sin(29*v)));
  });
  const tile=[],pos=g.attributes.position;
  for(let i=0;i<pos.count;i++)tile.push(i%(cols+1),Math.floor(i/(cols+1)));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(tile,2));
  kit.mesh(parent,g,skin).frustumCulled=false;
  let previous=-1;
  return f=>{
    if(Math.abs(f-previous)<.0001)return;
    previous=f;
    for(let j=0;j<=rows;j++){
      const v=j/rows,w=(.48+f*2.52)*v,a=tau*w-Math.PI/2;
      const r=.77+.542*w,b=.266*(1-.98*clamp((v-.758)*4.13)**1.28);
      for(let i=0;i<=cols;i++){
        const d=r+b*Math.cos(tau*i/cols);
        pos.setXYZ(j*(cols+1)+i,d*Math.cos(a),b*(1+Math.sin(tau*i/cols)),d*Math.sin(a));
      }
    }
    pos.needsUpdate=true;
    g.computeVertexNormals();
  };
}

function jungle(root,kit) {
  const {mesh,group,ball,solid}=kit;
  mesh(root,surface(56,44,(u,v)=>[u*34-17,0,12-v*26],
    (u,v,x,y,z)=>mix(mix('#55382c','#cb984e',noise(2*x,8,2*z)),'#273b25',clamp((-z-1.42)*.48))),paint());
  const leaves=group(root);
  for(let i=0;i<43;i++) {
    const s=i%2?1:-1,z=-2.7-rnd(i)*3;
    const leaf=group(leaves,s*(.02+rnd(i+5)*5.8),-.29,z);
    leaf.rotation.set(-.5*rnd(i+1),2.36*(rnd(i+9)-.5),s*(rnd(i+23)-.33)*1.26);
    const h=1.1+1.81*rnd(i+32)+.28*Math.abs(leaf.position.x);
    mesh(leaf,surface(6,12,(u,v)=>[(u-.5)*.27*h*Math.sin(v*Math.PI)**.8,v*h,h*(v*v*.31+.14*Math.abs(u-.5))]),
      ['#0c544a','#426231','#1a5449','#133c35'][i%4]);
  }
  solid(leaves);
  const stones=group(root);
  for(let i=0;i<55;i++){
    const r=.037+.15*rnd(i+13),a=tau*rnd(i),d=2.76+1.6*rnd(i+6);
    ball(stones,i%2?'#76442c':'#af7948',d*Math.cos(a),0,d*Math.sin(a),r,r*.53,r*.85);
  }
  solid(stones);
}

export default function kingcobra(root,kit,item) {
  mood(root,{keyColor:'#fff2c9',skyColor:'#fff9ee',rimColor:'#ffe398',sky:1.04,key:2.29,rim:2.58});
  const {group,mesh,sign}=kit,skin=scales();
  jungle(root,kit);
  const coil=coils(root,kit,skin),shadow=blot(root,4,4,'#291310',.92,.013);
  const neck=group(root,0,.696,-.77),top=group(neck);
  const bend=surface(36,18,(u,v)=>{
    const a=tau*u,b=v*Math.PI/2,r=.43-.265*Math.sin(a);
    return [-Math.sin(b)*r,.696-r*Math.cos(b),-.77+.265*Math.cos(a)];
  },(u,v)=>Math.min(u,1-u)<.143?mix('#73532d','#ebc47a',v):'#5a3b22');
  const bendTiles=[];
  for(let j=0;j<=18;j++)for(let i=0;i<=36;i++)bendTiles.push(i*.73,j*.66);
  bend.setAttribute('uv',new THREE.Float32BufferAttribute(bendTiles,2));
  mesh(root,bend,skin);
  const hood=surface(68,104,(u,v)=>{
    const flare=Math.sin(Math.PI*clamp((v-.296)*1.42))**1.79*(.4+.98*v);
    const w=.265+.624*flare;
    return [-.43-.036*Math.sin(Math.PI*v*2)+.43*v*v+w*Math.sin(u*tau),4*v,.974*v+(.265+.029*flare)*Math.cos(tau*u)-.114*flare*Math.sin(tau*u)**2];
  },(u,v)=>{
    const d=Math.min(u,1-u),belly=.142+.017*Math.cos(23*v);
    const band=(v*13+.46*d)%1;
    if(d<belly)return mix('#a2682d','#ffe09b',band<.134?.245:.88-d*1.83);
    if(d<belly+.032)return '#542b17';
    return mix('#382818','#a78136',.381+.36*Math.sin(28*v+14*d)+.18*Math.cos(32*d));
  });
  const tile=[];
  for(let j=0;j<=104;j++)for(let i=0;i<=68;i++)tile.push(i*.56,j*.55);
  hood.setAttribute('uv',new THREE.Float32BufferAttribute(tile,2));
  mesh(neck,hood,skin);
  top.position.set(0,4,.974);
  const flick=head(kit,top);
  if(item.signs){
    sign(neck,'#ae7035','+',-.376,2.035,.78,.18,.019).rotation.x=.255;
    sign(neck,'#ae7035','=',-.211,2.34,.866,.184,.019).rotation.x=.255;
  }
  let goal=.25,f=.25;
  return {width:6.5,height:6.32,dir:[1.46,2.77,10],halo:'#ffe9a7',
    set(n){goal=n?n/(n+540):.25;},
    update(t,dt) {
      f+=(goal-f)*glide(dt);
      coil(f);
      const h=1.84+3.26*f;
      neck.scale.y=h/4;
      top.scale.y=4/h;
      neck.rotation.z=.046*Math.sin(.93*t);
      top.rotation.y=.196*Math.sin(1.34*t);
      flick(t);
      shadow.scale.setScalar(1.75+1.8*f);
      root.scale.setScalar(5.66/(3.41+3.14*f));
      root.position.y=-(h*.419+.38)*root.scale.y;
    }};
}
