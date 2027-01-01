import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { noise } from '../clay.js';
import { blot } from '../studio.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { retreat } from './haze.js';
import { surface, paint, mix, light } from './contour.js';

const gold='#c9873a',foil='#fff0c5',silver='#a7a5a4',tyre='#392e34',lens='#152039';
function rover(root,kit) {
  const {group,box,ball,rod,disc,plate,curve,solid}=kit;
  const car=group(root);
  box(car,gold,0,.794,0,1.77,.666,1.406,.066);
  box(car,foil,0,.705,0,1.817,.286,1.425,.047);
  for(const s of [-1,1]) {
    // De drie wielen aan iedere kant hangen aan een scharnierende draagarm.
    rod(car,silver,[0,.929,s*.63],[0,.929,s*.957],.106);
    for(const [x,y,z] of [[-1.071,.348,.982],[.712,.619,.951],[.065,.345,.989],[1.062,.349,.989]]) {
      const axle=[x,y,s*z];
      rod(car,foil,x<=0||y>.5?[0,.926,s*.918]:[.712,.619,s*.951],axle,.064);
      ball(car,gold,...axle,.115);
    }
    for(const x of [-1.078,.066,1.079]){
      const wheel=group(car,x,.324,s*1.122);
      disc(wheel,tyre,0,0,0,.301,.277,.301,22).rotation.x=Math.PI/2;
      disc(wheel,silver,0,0,s*.14,.223,.026,.223,18).rotation.x=Math.PI/2;
      disc(wheel,tyre,0,0,s*.157,.155,.026,.155,16).rotation.x=Math.PI/2;
      disc(wheel,foil,0,0,s*.18,.082,.046,.082,12).rotation.x=Math.PI/2;
      for(let i=0;i<16;i++){
        const a=i*tau/16;
        box(wheel,'#59423b',.307*Math.sin(a),.307*Math.cos(a),0,.052,.034,.291).rotation.z=-a;
      }
    }
  }
  // Uitgevouwen zonnecellen in drie bladen, met blanke randen en busdraden.
  const panel=group(car,0,1.153,0);
  for(const s of [-1,0,1]){
    const wing=group(panel,0,0,s*1.065);
    wing.rotation.x=-s*.069;
    const points=[[-1.28,-.512],[1.03,-.512],[1.28,-.242],[1.28,.512],[-1.03,.512],[-1.28,.261]];
    plate(wing,silver,points,.052,.013).rotation.x=-Math.PI/2;
    for(let i=0;i<10;i++)for(let j=0;j<5;j++){
      if((!i&&j===0)||(i===9&&j===4))continue;
      box(wing,(i+j)%3?'#1a2e66':'#283a78',.249*(i-4.5),.041,.194*(j-2),.237,.018,.185);
    }
    for(let i=0;i<10;i++)box(wing,'#6e85b3',(i-4.5)*.249,.051,0,.009,.005,.822);
  }
  const mast=group(car,-.628,1.199,.035);
  disc(mast,silver,0,.69,0,.091,1.368);
  for(const y of [.137,1.044,1.314])disc(mast,foil,0,y,0,.135,.103);
  box(mast,foil,0,1.445,0,.359,.323,.864,.038);
  box(mast,tyre,-.182,1.441,0,.036,.223,.771,.017);
  for(const s of [-1,1]){
    for(const z of [.109,.303]){
      disc(mast,silver,-.23,1.45,s*z,.094,.133).rotation.z=Math.PI/2;
      disc(mast,lens,-.305,1.45,s*z,.075,.026).rotation.z=Math.PI/2;
      ball(mast,'#638ad1',-.322,1.469,s*z,.011,.029,.026);
    }
  }
  const dish=group(car,.512,1.65,-.31);
  rod(car,silver,[.52,1.164,-.31],[.512,1.66,-.31],.058);
  dish.rotation.z=.51;
  disc(dish,foil,0,0,0,.192,.208,.367);
  disc(dish,'#d7c6a9',0,.114,0,.338,.023);
  rod(dish,gold,[0,.118,0],[0,.293,0],.024);
  rod(car,silver,[.789,1.195,.385],[.789,2.117,.385],.031);
  disc(car,foil,.789,2.016,.385,.106,.23,.139);
  const joints=[[-.828,.686,.41],[-1.328,.984,.427],[-1.861,.442,.42]];
  for(let i=1;i<3;i++)rod(car,silver,joints[i-1],joints[i],.077);
  for(const p of joints)disc(car,foil,...p,.143,.198).rotation.x=Math.PI/2;
  curve(car,tyre,[[-.832,.573,.496],[-1.36,.782,.512],[-1.806,.331,.535]],.023);
  box(car,gold,-1.873,.292,.42,.327,.218,.314,.048);
  solid(car);
  blot(car,2.16,1.897,'#501f29',.925,.009);
  for(const x of [-1.08,.066,1.08])for(const s of [-1,1])blot(car,.474,.354,'#381b28',.88,.013).position.set(x,.013,1.13*s);
  return car;
}


// Een opengeklapte lander met drie driehoekige kleppen en een afrijplaat.
function lander(parent,kit) {
  const {group,box,disc,rod,plate,solid}=kit,platform=group(parent),body=group(platform);
  disc(body,'#9b6447',0,.17,0,1.35,.32,1.37,6);
  disc(body,foil,0,.353,0,1.19,.093,1.19,6);
  for(let i=0;i<3;i++){
    const flap=group(body);
    flap.rotation.y=i*tau/3+Math.PI;
    const points=[[-1.077,.811],[1.077,.811],[.126,2.597],[-.126,2.597]];
    const panel=plate(flap,'#e5bf7c',points,.091,.024);
    panel.rotation.x=Math.PI/2-.078;
    panel.position.y=.137;
    for(const s of [-1,1])rod(flap,foil,[s*1.07,.277,.804],[0,.418,2.591],.048);
    rod(flap,silver,[0,.352,.915],[0,.411,2.42],.105);
  }
  for(const s of [-1,1]){
    box(body,'#654143',s*.743,.418,0,.313,.08,1.527);
    box(body,foil,s*1.103,.248,1.586,.524,.071,1.649).rotation.x=.255;
  }
  solid(body);
  blot(platform,2.65,2.56,'#682924',.913,.018);
  return platform;
}

const sidetrack=s=>2.79*Math.sin(.421*s);
const slope=s=>1.175*Math.cos(.421*s);
const craters=[[-2.385,4.52,1.96],[2.857,10.36,2.474],[-3.4,16.12,2.037],
  [6.79,4.109,1.516],[-7,8.32,1.71],[-6.43,.57,1.186],[6.768,15.416,1.817]];

function terrain(x,s) {
  let y=0;
  for(const [cx,cs,r] of craters){
    const d=Math.sqrt((x-cx)**2+(s-cs)**2)/r;
    if(d<1.6)y+=r*(.18*Math.exp(-32*(d-.9)**2)-.312*Math.max(0,1-d*d));
  }
  const bank=Math.min(1,Math.max(0,Math.abs(x-sidetrack(s))-1.45));
  y+=bank*(.256*Math.sin(.574*x+.873*s)+.215*Math.cos(1.412*s-.641*x));
  y+=Math.min(1,Math.max(0,(s-2)*.24))*(.21*Math.sin(s*1.384)+.056*Math.cos(x*2.561));
  return y+Math.max(0,s-11.71)*(.188+.213*noise(x*.732,0,s*.531))-Math.max(0,s-16.82)**2*.67;
}

// Het profiel op beide sporen zit in hetzelfde oppervlak als de kraters.
// Zo volgen de afdrukken ook de hoogteverschillen in de bochten.
function sand(distance,landing) {
  const mat=paint();
  mat.onBeforeCompile=shader=>{
    shader.uniforms.end=distance;
    shader.uniforms.landing=landing;
    shader.vertexShader='varying vec2 ground;uniform vec3 landing;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nground=vec2(position.x,-position.z);\ntransformed.y=mix(landing.y-.01,position.y,smoothstep(1.7,2.7,length(position.xz-landing.xz)));');
    shader.fragmentShader='varying vec2 ground;uniform float end;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float s=ground.y;
      for(int i=0;i<3;i++){
        float slope=1.175*cos(.421*s);
        s+=((ground.x-2.79*sin(.421*s))*slope+ground.y-s)/(1.+slope*slope);
      }
      float offset=length(ground-vec2(2.79*sin(.421*s),s))-1.122;
      float edge=abs(offset);
      float stamp=abs(fract(4.8*s+.396*sin(.842*s)+.46*offset)-.5);
      float tread=smoothstep(.12,.34,stamp);
      float mask=(1.-smoothstep(.128,.207,edge))*step(.68,s)*step(s,end);
      float lip=1.-smoothstep(.016,.052,abs(edge-.214));
      diffuseColor.rgb*=1.+.33*lip*step(.68,s)*step(s,end)-mask*(.49+.36*tread);
    `);
  };
  return mat;
}

export function opportunity(root,kit) {
  const {group,mesh,batch,ball}=kit;
  mood(root,{keyColor:'#ffdfb4',skyColor:'#f6cecf',rimColor:'#ffd486',key:2.68,sky:1.04});
  root.parent.fog=new THREE.FogExp2('#dc8872',.026); retreat(root.parent,11.5);
  const mars=group(root),car=rover(mars,kit),platform=lander(mars,kit),distance={value:0};
  car.rotation.y=Math.atan2(1,slope(0));
  mesh(mars,surface(182,178,(u,v)=>{
    const x=(u-.5)*36,s=-9+31*v;
    return [x,terrain(x,s)-.009,-s];
  },(u,v,x,y,z)=>{
    const tint=mix('#963926','#ee9148',noise(x*1.8,4,z*2.7)*.477+.523*noise(x*.441,2,z*.776));
    for(const [cx,cs,r] of craters){
      const d=((x-cx)**2+(z+cs)**2)/(r*r);
      if(d<1.6)tint.multiplyScalar(1-.48*Math.max(0,1-d)+.32*Math.exp(-12*(d-.93)**2));
    }
    return tint;
  }),sand(distance,{value:platform.position}));
  // Voor een hoge smalle strook loopt het zand naar voren door.
  mesh(mars,surface(60,40,(u,v)=>[(u-.5)*80,-.2,46-37.4*v],(u,v,x,y,z)=>mix('#963926','#ee9148',noise(x*1.8,4,z*2.7)*.477+.523*noise(x*.441,2,z*.776))),paint());
  const rocks=batch(mars,new THREE.DodecahedronGeometry(1,0),'#ffffff',346);
  rocks.update(346,(o,i)=>{
    const size=.04+.284*rnd(i+92)**4;
    const s=rnd(i)*21-4,x=sidetrack(s)+(i%2?1:-1)*(2.39+7.82*rnd(i+83));
    o.position.set(x,terrain(x,s)-.018,-s);
    o.scale.set(size*1.62,size*.83,size);
    o.rotation.set(i,.17*i,0);
    return i%2?'#8a3925':'#b8572e';
  });
  const sun=group(root);
  ball(sun,kit.flat('#ffecd1'),0,0,0,.941);
  light(sun,'#ffb974',0,0,1.14,8);
  let progress=.334,goal=progress;
  return {width:6.82,height:6.95,dir:[0,0,10],halo:'#ff9966',
    set(n){goal=n?n/(n+150):.334;},
    update(t,dt) {
      progress+=(goal-progress)*glide(dt);
      const f=progress,s=3.07+17.1*f+Math.max(0,f-.74)*13;
      distance.value=s;
      platform.position.set(sidetrack(s),terrain(sidetrack(s),s),-s);
      // De uiteinden van de twee rijplaten sluiten aan op de wielsporen.
      let run=2.28;
      for(let i=0;i<4;i++){
        const turn=(sidetrack(s)-sidetrack(s-run))/run;
        platform.rotation.y=-Math.atan(turn);
        run=2.28*Math.cos(platform.rotation.y);
      }
      platform.visible=s<21.32;
      mars.position.set(-1.26+.89*f,-1.7-.541*f,1);
      mars.scale.setScalar(.867-.563*Math.sqrt(f)+.084*f**4);
      mars.rotation.x=.298+.561*f;
      sun.position.set(-5.448,6.334+1.12*f,-19);
    }};
}
