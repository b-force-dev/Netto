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

// Het spoor slingert in steeds ruimere bochten van de wagen weg. Hoe verder, hoe groter bocht, krater en lander: zo blijft elke stap even goed te zien.
const TURN=3.6, NEAR=6;
const phase=s=>TURN*Math.log(Math.max(.2,1+s/NEAR));
const sidetrack=s=>(2.1+.27*s)*Math.sin(phase(s));
const slope=s=>.27*Math.sin(phase(s))+(2.1+.27*s)*Math.cos(phase(s))*TURN/Math.max(.2*NEAR,NEAR+s);
const grown=s=>1+.022*Math.max(0,s);
const craters=[[-2.385,4.52,1.96],[-3.9,-3.4,1.1],[6.9,2.1,1.516],[-8.2,9.6,2.3],[8.9,13.5,2.9],[1.2,18.5,2.6],[-15,21,4.4],[17,27,4.9],[-9.5,31,3.9],[-21,41,6.2],[34,52,7.4],[-8,62,7.5],[-36,74,9],[8,92,9.5],[44,88,11],[14,118,9]];

function terrain(x,s) {
  let y=0;
  for(const [cx,cs,r] of craters){
    const d=Math.sqrt((x-cx)**2+(s-cs)**2)/r;
    if(d<1.6)y+=r*(.18*Math.exp(-32*(d-.9)**2)-.312*Math.max(0,1-d*d));
  }
  const far=grown(s), bank=Math.min(1,Math.max(0,Math.abs(x-sidetrack(s))/far-1.45));
  y+=bank*(.256*Math.sin(.574*x+.873*s)+.215*Math.cos(1.412*s-.641*x));
  y+=Math.min(1,Math.max(0,s-10)*.02)*bank*(1.1*Math.sin(s*.16+x*.05)+.9*Math.cos(x*.13-s*.07));
  return (y+.2)*Math.min(1,Math.max(0,(s+9)/3))-.2; // vooraan vlak, zodat het strand ervoor aansluit
}

// Voorbij de lander buigt het land weg, met heuvels op de horizon. Die plek schuift mee, zodat de lander er altijd voor staat.
const edge={ value:20 };
const BEND=`{ float d=-position.z/edge-1., w=position.x/edge; if(d>-.25) transformed.y+=edge*(.075*smoothstep(-.25,.25,d)*(.9+.55*sin(w*5.3+1.)+.45*sin(w*11.7+d*3.)+.22*sin(w*27.+2.))-.55*max(0.,d)*max(0.,d)); }`;
// Het profiel op beide sporen zit in hetzelfde oppervlak als de kraters.
// Zo volgen de afdrukken ook de hoogteverschillen in de bochten.
function sand(distance,landing) { // distance: tot waar het spoor loopt
  const mat=paint();
  mat.onBeforeCompile=shader=>{
    shader.uniforms.end=distance;
    shader.uniforms.landing=landing;
    shader.uniforms.edge=edge;
    shader.vertexShader='varying vec2 ground;uniform vec3 landing;uniform float edge;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nground=vec2(position.x,-position.z);\ntransformed.y=mix(landing.y-.01,position.y,smoothstep(1.7,2.7,length(position.xz-landing.xz)/(1.+.022*max(0.,-landing.z))));\n'+BEND);
    shader.fragmentShader='varying vec2 ground;uniform float end;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float s=ground.y;
      for(int i=0;i<4;i++){
        float q=max(.2,1.+s/6.), p=3.6*log(q), a=2.1+.27*s, slope=.27*sin(p)+a*cos(p)*3.6/(6.*q);
        s+=((ground.x-a*sin(p))*slope+ground.y-s)/(1.+slope*slope);
        s=max(s,-4.);
      }
      float far=1.+.022*max(0.,s);
      float offset=length(ground-vec2((2.1+.27*s)*sin(3.6*log(max(.2,1.+s/6.))),s))/far-1.122;
      float edge=abs(offset), soft=length(fwidth(ground))/far;
      float stamp=abs(fract(4.8*s/far+.46*offset)-.5);
      float tread=mix(smoothstep(.12,.34,stamp),.5,smoothstep(.05,.14,soft));
      float mask=(1.-smoothstep(.128,.207+soft,edge))*step(.68,s)*step(s,end);
      float lip=1.-smoothstep(.016,.052,abs(edge-.214));
      diffuseColor.rgb*=1.+.33*lip*step(.68,s)*step(s,end)-mask*(.49+.36*tread);
    `);
  };
  return mat;
}

// Waar het land en het strand ervoor elkaar raken, hebben ze dezelfde effen kleur.
const EVEN=mix('#963926','#ee9148',.5);
const mix1=(a,b,k)=>a+(b-a)*k;
export function opportunity(root,kit) {
  const {group,mesh,batch,ball}=kit;
  mood(root,{keyColor:'#ffdfb4',skyColor:'#f6cecf',rimColor:'#ffd486',key:2.68,sky:1.04});
  root.parent.fog=new THREE.FogExp2('#dc8872',.017); retreat(root.parent,11.5);
  const mars=group(root),car=rover(mars,kit),platform=lander(mars,kit),distance={value:0};
  car.rotation.y=Math.atan2(1,slope(0));
  mesh(mars,surface(144,150,(u,v)=>{
    // Vooraan fijn, achteraan grof en breed: samen net zoveel vlakjes als nodig.
    const s=-9+14*(Math.exp(2.5*v)-1)/(Math.exp(2.5)-1)*11.3,w=u*2-1,x=(70+1.1*(s+9))*(.22*w+.78*w**3);
    return [x,terrain(x,s)-.009,-s];
  },(u,v,x,y,z)=>{
    const tint=mix('#963926','#ee9148',noise(x*1.3,4,z*1.9)*.5+.5*noise(x*.2,2,z*.3)).lerp(EVEN,Math.max(0,Math.min(1,(z-3.5)/4)));
    for(const [cx,cs,r] of craters){
      const d=((x-cx)**2+(z+cs)**2)/(r*r);
      if(d<1.6)tint.multiplyScalar(1-.48*Math.max(0,1-d)+.32*Math.exp(-12*(d-.93)**2));
    }
    return tint;
  }),sand(distance,{value:platform.position}));
  // Voor een hoge smalle strook loopt het zand naar voren door.
  const dust=(x,z)=>mix('#963926','#ee9148',noise(x*1.3,4,z*1.9)*.5+.5*noise(x*.2,2,z*.3)).lerp(EVEN,Math.exp((8.6-z)/7));
  mesh(mars,surface(50,26,(u,v)=>{ const w=u*2-1; return [190*(.3*w+.7*w**3),-.209,135-126.3*v**.4]; },(u,v,x,y,z)=>dust(x,z)),paint());
  const stone=new THREE.MeshStandardMaterial({ roughness:.74 });
  stone.onBeforeCompile=sh=>{ sh.uniforms.edge=edge; sh.vertexShader='uniform float edge;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed*=1.-smoothstep(-.32,-.24,-instanceMatrix[3].z/edge-1.);'); };
  const rocks=batch(mars,new THREE.DodecahedronGeometry(1,0),stone,420);
  rocks.update(420,(o,i)=>{
    const s=-5+110*rnd(i)**2.1,far=grown(s)**1.3,size=(.04+.284*rnd(i+92)**4)*far,x=sidetrack(s)+(i%2?1:-1)*(2.39+8.6*rnd(i+83))*far;
    o.position.set(x,terrain(x,s)-.018,-s);
    o.scale.set(size*1.62,size*.83,size);
    o.rotation.set(i,.17*i,0);
    return i%2?'#8a3925':'#b8572e';
  });
  const sun=group(root);
  ball(sun,kit.flat('#ffecd1'),0,0,0,.941);
  light(sun,'#ffb974',0,0,1.14,8);
  // Zonder gok staat de wagen nog op de lander en is er geen spoor. Elke stap erna is het spoor een kwart langer, ver voorbij elke redelijke gok.
  const reach=n=>{ const l=Math.log10(Math.max(1,n)); return 2.8*10**(.415*Math.min(l,3.5)+.015*Math.max(0,l-3.5)); };
  let way=0,goal=0;
  // Kantelt en verkleint het land zo dat de wagen onderaan staat en de lander bovenaan, steeds een stukje hoger.
  function view(f,s) {
    const D=10.7,a=.34+.24*f,low=-1.55-.45*f,high=mix1(-.15,1.55,f),h=platform.position.y,x=platform.position.x,C=Math.cos(a),S=Math.sin(a);
    const at=k=>(low+k*(h*C+s*S))*D/(D-1-k*(h*S-s*C));
    let k0=.03,k1=.9; for(let i=0;i<22;i++){ const k=(k0+k1)/2; if(at(k)<high)k0=k; else k1=k; }
    mars.scale.setScalar(k0); mars.rotation.x=a;
    const persp=D/(D-1-k0*(h*S-s*C)),X=x*k0*persp;
    mars.position.set(-.55*X*(1-.35*Math.exp(-s)),low,1);
    edge.value=s*1.16+6.5;
  }
  return {width:6.82,height:6.95,dir:[0,0,10],halo:'#ff9966',
    set(n){goal=n?reach(n):0;},
    update(t,dt) {
      way+=(goal-way)*glide(dt); if(Math.abs(goal-way)<.002)way=goal;
      const s=way,far=grown(s),f=Math.min(1,Math.log(1+s/3.2)/Math.log(28)),on=Math.max(0,1-s/1.6);
      distance.value=s;
      platform.position.set(sidetrack(s),terrain(sidetrack(s),s),-s);
      platform.scale.setScalar(far);
      // De uiteinden van de twee rijplaten sluiten aan op de wielsporen.
      let run=2.28*far;
      for(let i=0;i<4;i++){
        const turn=(sidetrack(s)-sidetrack(s-run))/run;
        platform.rotation.y=-Math.atan(turn);
        run=2.28*far*Math.cos(platform.rotation.y);
      }
      car.position.y=.44*on*on*(3-2*on);
      view(f,s);
      sun.position.set(-5.448,6.334+1.12*f,-19);
    }};
}
