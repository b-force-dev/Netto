import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';

function pizza(parent,kit,seed){
  const {group,ball,disc,ring,rod,lathe,solid}=kit;
  const pie=group(parent),basil='#388c3a',red='#cc3d23';
  lathe(pie,'#d3eef6',[[0,-.243],[1.347,-.243],[1.71,-.141],[1.827,-.04],[1.757,-.022],[1.507,-.089],[0,-.096]],56);
  disc(pie,'#bc5a28',0,.018,0,1.563,.178,1.622,52);
  disc(pie,red,0,.101,0,1.548,.049,1.548,51);
  disc(pie,'#fbc659',0,.134,0,1.406,.046,1.403,51);
  const crust=ring(pie,'#e28c36',0,.162,0,1.522,.158);
  crust.rotation.x=Math.PI/2;
  for(let i=0;i<42;i++){
    const a=tau*i/42;
    const r=1.521+.038*rnd(seed+i);
    ball(pie,i%5?'#f0a94e':'#d78336',r*Math.sin(a),.177,r*Math.cos(a),.163,.111+rnd(i)*.055,.157);
    if(i%3===0)ball(pie,'#954220',r*Math.sin(a),.304,r*Math.cos(a),.086,.026,.057);
  }
  for(let i=0;i<18;i++){
    const a=i*2.4,r=Math.sqrt(i+.33)*.27;
    const x=r*Math.sin(a),z=r*Math.cos(a);
    ball(pie,'#ffec9f',x,.151,z,.194+rnd(i+seed)*.153,.038,.251);
    if(seed===0&&i%2===0)ball(pie,'#fff5cd',x,.187,z,.259,.047,.269);
    else if(i%2!==0){
      disc(pie,red,x,.181,z,.203,.072,.207,16);
      for(let j=0;j<4;j++)ball(pie,'#ffae79',x+Math.sin(j*1.73)*.113,.217,z+Math.cos(j*1.73)*.12,.025,.014,.025);
    }
    if(i%2===0&&seed)ring(pie,'#35253b',x,.201,z,.101,.039).rotation.x=Math.PI/2;
  }
  for(let i=0;i<7;i++){
    const a=i*2.4+.16+seed,r=.33+rnd(97*i)*.878;
    const leaf=group(pie,r*Math.cos(a),.231,r*Math.sin(a));
    leaf.rotation.y=a;
    ball(leaf,basil,0,.031,0,.176,.041,.086);
    rod(leaf,'#9cc049',[-.134,.069,0],[.143,.069,0],.011);
  }
  solid(pie);
  return pie;
}

// Het getal wordt over maximaal honderd stapels verdeeld. De rand van een munt en de
// donkere rand van iedere tiende volgen de werkelijke hoogte van die ene stapel.
function treasure(parent,kit){
  const shape=new THREE.CylinderGeometry(.461,.461,1,32);
  const amounts=new THREE.InstancedBufferAttribute(new Float32Array(100),1);
  shape.setAttribute('coins',amounts);
  const gold=new THREE.ShaderMaterial({
    vertexShader:`
      attribute float coins;varying float amount;varying vec2 v;varying vec3 face;
      void main(){
        amount=coins;v=uv;face=normal;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float amount;varying vec2 v;varying vec3 face;
      void main(){
        vec3 col;
        if(face.y>.5){
          float r=distance(v,vec2(.5));
          float edge=smoothstep(.339,.379,r)*(1.-smoothstep(.405,.423,r));
          float shine=.45+.46*cos(v.x*6.+v.y*2.);
          col=mix(vec3(.94,.41,.026),vec3(1.,.844,.231),shine);
          col=mix(col,vec3(.708,.254,.024),edge);
          if(r>.46)col=vec3(1.,.865,.537);
          if(abs(r-.19)<.012)col=vec3(1.,.91,.413);
        }else{
          float row=v.y*amount,part=fract(row);
          float seam=smoothstep(.014,.22,part)*(1.-smoothstep(.84,.973,part));
          float ten=smoothstep(.012,.153,fract(row*.1));
          seam=mix(seam,.577,smoothstep(.306,.976,fwidth(row)));
          ten=mix(ten,.862,smoothstep(3.,10.,fwidth(row)));
          float key=clamp(.619+dot(normalize(face),vec3(-.342,0.,.304)),.166,1.);
          float highlight=.145*pow(max(0.,face.z),28.);
          col=mix(vec3(.489,.114,.021),vec3(1.,.632,.06),seam)*mix(.577,1.,ten)*key+highlight;
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  const stack=kit.batch(parent,shape,gold,100);
  return n=>{
    parent.visible=n>0;
    if(!n)return;
    const limit=n<=100?10:n<=1000?50:n<=10000?100:Math.ceil(n/1000)*10;
    const count=Math.ceil(n/limit);
    const cols=Math.ceil(Math.sqrt(count*1.834)),rows=Math.ceil(count/cols);
    const d=Math.min(1.577,6.511/cols,3.676/rows);
    stack.update(count,(o,i)=>{
      const row=Math.floor(i/cols),here=Math.min(cols,count-row*cols);
      const coins=Math.min(limit,n-i*limit);
      const height=1.272+.662*Math.log10(Math.max(1,n/10000));
      const h=d*coins*Math.min(.094,height/limit)+.059;
      amounts.setX(i,coins);
      o.scale.set(d,h,d);
      o.position.set((i%cols-(here-1)/2)*d,(rows-row-1)*d*.261+h/2,((row-(rows-1)/2)*d));
    });
    amounts.needsUpdate=true;
  };
}

export function pizzas(root,kit){
  const plates=kit.group(root),left=pizza(plates,kit,0),right=pizza(plates,kit,1);
  left.position.set(-1.622,.072,-.891);
  right.position.set(1.667,-.06,.896);
  plates.rotation.set(.324,.189,.002,'YXZ');
  const pile=kit.group(root,0,-2.421,.482);
  pile.rotation.y=.118;
  const fill=treasure(pile,kit);
  let progress=0,aim=0;
  return {
    height:7.716,width:9.236,dir:[1.137,5.668,10],halo:'#ffcf7e',
    set(n){fill(n);aim=n?1:0;},
    update(t,dt){
      progress+=(aim-progress)*(dt?1-Math.exp(-dt*8):1);
      plates.position.set(-.018,1.823*progress+.041*Math.sin(1.184*t),-.592*progress);
      plates.scale.setScalar(1.091-.216*progress);
      left.rotation.y=-.062*t;
      right.rotation.y=.055*t;
    },
  };
}
