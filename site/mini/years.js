import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { cake, cakeFrame, DECK } from './ages.js';
import { fastestGoal } from './football.js';
import { sittingCat } from './pets.js';

// Vier krijtstrepen en een schuine vijfde per groep. Ook bij vijf cijfers blijft dit één vlak.
function tallies(parent,{mesh}) {
  const count={value:0},grid={value:new THREE.Vector2(1,1)};
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{count,grid},
    vertexShader:`varying vec2 v;
      void main(){v=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float count;uniform vec2 grid;varying vec2 v;
      float hash(float i){return fract(sin(i*48.15+1.62)*4781.39);}
      float stroke(vec2 p,vec2 a,vec2 b,float w){
        vec2 d=b-a;
        float dist=length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
        float aa=min(.16,.62*length(fwidth(v*grid)));
        return 1.-smoothstep(w-aa,w+aa,dist);
      }
      void main(){
        vec2 cell=floor(v*grid),p=fract(v*grid);
        float index=cell.y*grid.x+cell.x;
        float amount=clamp(count-index*5.,0.,5.),ink=0.;
        if(amount<.5)discard;
        p.y+=.032*(hash(index)-.5);
        for(int i=0;i<4;i++){
          float k=float(i);
          float x=.19+.187*k,jitter=hash(index*8.+k);
          float mark=stroke(p,vec2(x+.047*jitter,.135+.05*jitter),vec2(x-.021,.821+.055*hash(k+index)),.033);
          ink=max(ink,mark*step(k+.5,amount));
        }
        ink=max(ink,stroke(p,vec2(.079,.708),vec2(.891,.263),.035)*step(4.5,amount));
        vec3 paper=mix(vec3(1.,.945,.768),vec3(1.,.71,.268),mod(index,2.));
        gl_FragColor=vec4(paper,ink*(.896+.104*hash(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*11.)));
        #include <colorspace_fragment>
      }`,
  });
  const marks=mesh(parent,new THREE.PlaneGeometry(1,1),material,0,-1.288,.613);
  return n=>{
    count.value=n;
    marks.visible=n>0;
    if(!n)return;
    const groups=Math.ceil(n/5),rows=Math.ceil(groups/Math.ceil(Math.sqrt(groups*2.07)));
    const columns=Math.ceil(groups/rows),step=Math.min(4.773/columns,2.01/rows,1.62);
    grid.value.set(columns,rows);
    marks.scale.set(columns*step,rows*step*.752,1);
  };
}

function prison(root,kit) {
  const {group,box,rod,disc,ring,solid,plate}=kit;
  const wall=group(root),stone=group(wall);
  const base='#434f6d',silver='#a7b3cf',metal='#263048',cream='#eee0ce';
  box(stone,base,0,-.013,-.225,5.97,5.059,.781,.172);
  for(const s of [-1,1]){
    for (let i=0;i<5;i++){
      const left=i%2?.054:0;
      box(stone,i%2?'#8a92a7':'#6e7895',s*(2.664+left),2.214-i*.655,.251,.672-left*2,.634,.55,.069);
    }
  }
  for(const y of [2.4,-2.438]){
    box(stone,base,0,y,.021,6.18,.297,1.248,.092);
    box(stone,silver,0,y+.112,.111,6.243,.141,1.181,.065);
  }
  box(stone,'#303a53',0,-1.277,.296,5.724,1.967,.546,.116);
  box(stone,'#25314b',0,-1.27,.553,5.227,1.747,.085,.064);
  for(const s of [-1,1])for(const y of [-.665,-1.89]){
    disc(stone,'#80859e',s*2.701,y,.568,.072,.077,.072,6).rotation.x=Math.PI/2;
  }
  // Avondlicht, zee en een landtong achter de tralies.
  const background=group(wall,0,.933,.183);
  const sky=new THREE.PlaneGeometry(4.839,2.558,1,1);
  const h=new THREE.Color('#fa8966'),l=new THREE.Color('#ffe7a0');
  sky.setAttribute('color',new THREE.Float32BufferAttribute([h,h,l,l].flatMap(c=>c.toArray()),3));
  kit.mesh(background,sky,new THREE.MeshBasicMaterial({vertexColors:true}));
  disc(background,kit.flat('#fff5b4'),.967,.218,.048,.563,.03,.563,64).rotation.x=Math.PI/2;
  box(stone,'#347aa3',0,.301,.337,4.804,1.036,.057);
  const coast=plate(stone,'#345268',[[-2.389,0],[-2.389,.436],[-1.88,.595],[-1.536,.548],[-1.29,.389],[-.837,.321],[-.576,.088],[.079,.024],[.079,0]],.057,.006);
  coast.position.set(0,.801,.406);
  for(let i=0;i<18;i++){
    box(stone,i%3?'#ffaa61':'#ffdd81',1.012+(rnd(i*17)-.5)*.81,.787-i*.047,.395,.12+.412*rnd(i),.023,.018);
  }
  for(const x of [-2.255,-1.352,-.451,.451,1.352,2.255]){
    rod(stone,metal,[x,-.16,.562],[x,2.237,.562],.079);
    for(const y of [-.011,2.065])disc(stone,'#445069',x,y,.562,.12,.143,.119,10);
  }
  box(stone,'#697995',0,-.098,.431,6.024,.282,.873,.063);
  box(stone,'#b9becc',0,.054,.523,5.169,.106,.867,.033);
  box(stone,metal,0,1.852,.563,4.788,.132,.162,.047);
  const lock=group(stone,-1.356,.824,.806);
  ring(lock,cream,0,.169,0,.201,.057);
  box(lock,'#eea02d',0,-.098,.018,.605,.535,.244,.079);
  disc(lock,metal,0,-.035,.152,.073,.042).rotation.x=Math.PI/2;
  box(lock,metal,0,-.132,.151,.078,.147,.043,.017);
  solid(stone);
  const marks=tallies(wall,kit);
  return {
    height:7.18,width:8.037,dir:[1.958,1.55,10],halo:'#ffc789',
    set(n){marks(n);},
    update(t){wall.rotation.y=-.068+.054*Math.sin(t*.51);},
  };
}

function oldestCat(root,kit) {
  const top=cake(root,kit,{cream:'#fff0cd',sponge:'#a35842',accent:'#ff8d51'});
  const cat=sittingCat(root,kit);
  cat.group.position.set(0,DECK,-.08);
  cat.group.scale.setScalar(1.532);
  cat.group.rotation.y=-.235;
  return {
    ...cakeFrame,halo:'#ffbe87',
    set(n){top.set(n);},
    update(t,dt){
      top.update(t,dt);
      cat.pose(t);
      root.rotation.y=.122*Math.sin(t*.45);
    },
  };
}

export default [fastestGoal,prison,oldestCat];
