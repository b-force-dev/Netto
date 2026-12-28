import * as THREE from 'three';
import { blot } from '../studio.js';

const dark='#1b1b31',mahogany='#612d2d',gold='#e4b460',ivory='#fff9de';

// Begin op een A. In elk octaaf wisselen twee en drie zwarte toetsen elkaar af.
const blackKey=i=>[1,4,6,9,11].includes(i%12);

function keyboard(parent,kit){
  const whites=kit.batch(parent,new THREE.BoxGeometry(1,.124,1.52),ivory,300);
  const blacks=kit.batch(parent,new THREE.BoxGeometry(1,.193,.911),'#171527',220);
  const dense=kit.group(parent,0,.066,.059);
  const keys=document.createElement('canvas');
  keys.width=1536;keys.height=128;
  const x=keys.getContext('2d');
  const map=new THREE.CanvasTexture(keys);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;
  // Meer toetsen dan er naast elkaar passen krijgen een extra klavier naar achteren.
  const amount={value:0};
  const strip=kit.mesh(dense,new THREE.PlaneGeometry(6.137,1.52),new THREE.ShaderMaterial({
    uniforms:{amount,keys:{value:map}},
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float amount;uniform sampler2D keys;
      void main(){
        float rows=ceil(amount/96.);
        float y=v.y*1.41/(1.-v.y*(1.-1.41/rows));
        float across=v.x*8.;
        vec3 color=texture2D(keys,vec2(across,fract(y))).rgb;
        if(floor(y)*96.+across*12.>=amount)discard;
        color*=mix(.18,1.,smoothstep(.0,.11,fract(y)));
        gl_FragColor=vec4(color*(1.-v.y*.69),1.);
        #include <colorspace_fragment>
      }`,
  }));
  strip.rotation.x=-Math.PI/2;
  for(let i=0;i<7;i++){
    x.fillStyle='#fffae9';x.fillRect(1536*i/7,0,1512/7,128);
  }
  for(const i of [0,2,3,5,6]){
    x.fillStyle=dark;x.fillRect((i+.726)*1536/7,0,118,82);
  }
  return n=>{
    dense.visible=n>490;
    whites.mesh.visible=blacks.mesh.visible=!dense.visible;
    if(dense.visible){amount.value=n;return;}
    const notes=[],accidents=[];
    for(let i=0;i<n;i++){
      if(blackKey(i))accidents.push(notes.length);
      else notes.push(notes.length+.5);
    }
    const units=notes.length+(n&&blackKey(n-1)?.349:0);
    const step=Math.min(.883,6.158/Math.max(1,units));
    whites.update(notes.length,(o,i)=>{
      o.position.set((notes[i]-units/2)*step,0,.064);
      o.scale.x=step*.931;
    });
    blacks.update(accidents.length,(o,i)=>{
      o.position.set((accidents[i]-units/2)*step,.156,-.268);
      o.scale.x=step*.612;
    });
  };
}

export function upright(root,kit){
  const {group,ball,box,rod,disc,solid}=kit;
  const cabinet=group(root),wood=group(cabinet);
  const shade='#342034';
  box(wood,dark,0,.094,-.449,6.697,4.745,1.433,.131);
  box(wood,mahogany,0,1.278,.293,6.607,2.185,.147,.079);
  box(wood,shade,0,1.309,.386,6.119,1.828,.114,.044);
  box(wood,dark,0,2.434,-.344,6.868,.231,1.709,.078);
  box(wood,gold,0,2.338,.459,6.709,.051,.056);
  box(wood,dark,0,-.496,.94,6.953,.259,2.196,.055);
  box(wood,mahogany,0,-.358,1.027,6.899,.131,2.055,.046);
  box(wood,gold,0,-.366,2.047,6.827,.052,.04);
  box(wood,'#bd3c3a',0,-.082,.481,6.171,.071,.149);
  for(const s of [-1,1]){
    box(wood,mahogany,s*3.306,.011,1.172,.38,.559,1.709,.094);
    box(wood,dark,s*3.183,-.866,1.494,.312,.64,.317,.057);
    disc(wood,mahogany,s*3.193,-1.653,1.492,.127,1.624,.188,12);
    box(wood,dark,s*3.173,-2.337,.612,.542,.247,2.685,.106);
    for(const y of [-1.988,-1.105])disc(wood,gold,s*3.191,y,1.489,.191,.111);
    for(const z of [-.361,1.49])ball(wood,gold,s*3.173,-2.504,z,.122,.115,.141);
    box(wood,gold,s*3.167,1.318,.411,.059,1.949,.046);
    box(wood,gold,s*1.781,-1.449,.301,.036,1.347,.045);
  }
  box(wood,dark,0,-2.214,.239,5.931,.238,.323,.063);
  for(const x of [-.355,0,.355]){
    box(wood,gold,x,-2.143,.699,.217,.138,.943,.062).rotation.x=.089;
  }
  const stand=group(wood,0,.509,.833);
  stand.rotation.x=-.224;
  box(stand,mahogany,0,.729,-.059,3.196,1.516,.109,.052);
  box(stand,gold,0,-.061,.107,3.57,.108,.44,.028);
  for(const s of [-1,1]){
    const page=group(stand,s*.682,.757,.034);
    page.rotation.y=s*.113;
    box(page,ivory,0,0,0,1.355,1.596,.043,.018);
    for(let i=0;i<15;i++)box(page,'#625761',0,.56-i*.073-Math.floor(i/5)*.084,.028,1.114,.022,.021);
    for(let i=0;i<12;i++){
      const x=-.422+(i%4)*.281,y=.297-Math.floor(i/4)*.451+.073*((i*3+s+3)%3);
      ball(page,dark,x,y,.048,.077,.052,.024).rotation.z=.39;
      rod(page,dark,[x+.052,y,.054],[x+.052,y+.192,.054],.014);
    }
  }
  solid(wood);
  const bed=group(cabinet,0,-.171,1.158);
  bed.rotation.x=.171;
  const add=keyboard(bed,kit);
  const lid=group(cabinet,0,.074,.391);
  box(lid,dark,0,0,.819,6.243,.152,1.628,.061);
  box(lid,gold,0,-.017,1.636,6.118,.041,.035);
  box(lid,gold,0,.111,1.491,1.163,.09,.148,.027);
  solid(lid);
  blot(root,4.429,2.217,'#1a1437',.592,-2.635);
  let progress=0,aim=0;
  return {
    height:7.417,width:9.125,dir:[1.683,4.738,10],halo:'#ffdaa4',
    set(n){add(n);aim=n?1:0;},
    update(t,dt){
      progress+=(aim-progress)*(dt?1-Math.exp(-dt*9):1);
      lid.rotation.x=-progress*1.562;
      cabinet.rotation.y=.071*Math.sin(t*.454);
    },
  };
}
