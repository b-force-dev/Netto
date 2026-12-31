import * as THREE from 'three';
import { tamed } from './flow.js';
import { corcovado } from './corcovado.js';
import { endurance } from './endurance.js';
import { framing } from './diorama.js';
import { mood } from './growth.js';
import { blot } from '../studio.js';

// Een bundel warm licht op de planken. De nerf loopt evenwijdig aan het klavier.
function stage(root,kit) {
  mood(root,{keyColor:'#ffe8c8',rimColor:'#f6c371',sky:1.04,key:2.41,rim:1.27});
  const floor=new THREE.ShaderMaterial({
    vertexShader:`varying vec2 p;
      void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      float hash(float x){return fract(sin(x*71.346)*6547.139);}
      void main(){
        float z=p.y*1.76,row=floor(z),v=fract(z),u=p.x+hash(row)*4.;
        float grain=sin(86.*z+sin(2.4*u+row)*2.+sin(29.*z+u)*.5);
        float board=(.73+.27*hash(row+floor(u*.17)*31.)+.039*grain)
            *(.48+.52*smoothstep(0.,.019,min(v,1.-v)))
            *(.58+.42*smoothstep(.0,.002,abs(fract(u*.17)-.5)));
        float spot=exp(-dot(p*vec2(.186,.235),p*vec2(.186,.235)));
        vec3 col=mix(vec3(.045,.012,.021),vec3(.62,.251,.072)*board,spot);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  kit.mesh(root,new THREE.PlaneGeometry(60,60).rotateX(-Math.PI/2),floor,0,-.565,0);
  return blot(root,5,3.54,'#180b11',.97,-.55);
}

// Het klavier begint op A. Na B en E komt geen zwarte toets.
function keyboard(root,kit) {
  const {group,box,rod,ball,batch,solid}=kit;
  const shadow=stage(root,kit),dir=[6.7,9.24,8.5],fit=framing(root,dir,7,6.52);
  const keys=group(root),frame=group(keys),ebony='#141323',gold='#ecb759';
  const black=group(keys),white=group(keys);
  box(white,'#fffae9',0,0,0,.967,.222,2.38,.032);
  box(white,'#f1deb8',0,-.116,1.08,.937,.073,.162,.019);
  box(black,'#100e1a',0,.198,-.465,.606,.328,1.406,.042);
  box(black,'#302e37',0,.353,-.474,.54,.037,1.327,.016);
  const copies=(g,count)=>{
    const part=solid(g).children[0];
    keys.remove(g);
    return batch(keys,part.geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.29}),count);
  };
  const naturals=copies(white,110),sharps=copies(black,72);
  box(frame,ebony,0,-.285,-.13,1,.334,2.94,.035);
  box(frame,'#943433',0,.051,-1.192,1,.381,.086,.02);
  box(frame,ebony,0,.431,-1.416,1,1.55,.374,.051);
  box(frame,'#272139',0,1.22,-1.715,1,.12,1.093,.037);
  box(frame,gold,0,1.104,-1.207,1,.026,.028);
  box(frame,gold,0,-.283,1.343,1,.024,.021);
  box(frame,'#834338',0,-.492,-.155,1,.108,2.926,.019);
  box(frame,'#c38c41',0,1.254,-1.69,1,.069,.086,.021);
  solid(frame);
  const cheeks=[-1,1].map(s=>{
    const g=group(keys);
    box(g,ebony,0,-.031,-.148,.319,.997,3.018,.071);
    box(g,'#262635',0,.793,-1.715,.314,.985,1.093,.049);
    box(g,gold,0,-.285,1.36,.311,.023,.024);
    box(g,'#c38c41',0,1.227,-1.69,.314,.087,.082,.022);
    return solid(g);
  });
  const lyre=group(keys,0,.752,-1.201);
  for(const s of [-1,1]) {
    kit.curve(lyre,gold,[[0,-.157,0],[.17*s,-.056,0],[.141*s,.09,0],[.195*s,.146,0]],.02);
    ball(lyre,gold,.195*s,.146,0,.031);
  }
  for(let i=-1;i<2;i++) rod(lyre,gold,[.043*i,-.096,0],[.057*i,.094,0],.007);
  rod(lyre,gold,[-.148,.091,0],[.148,.091,0],.015);
  solid(lyre);
  const after=[];
  for(let i=0;after.length<72;i++) if(i%7!==1&&i%7!==4) after.push(i);
  return {width:7,height:6.52,dir,halo:'#000000',
    set(n) {
      const count=Math.round(tamed(n||9,39,72)),num=Math.max(5,after[count-1]+2+(count%5===1?1:0));
      const w=3.38+5.33*num/(num+24),step=w/num;
      const edge=w*.5+.32,pad=.036+.964/(1+.22*count);
      fit([[-edge-pad,edge+pad,-.56,.46,-1.63,1.373],[-edge,edge,.41,1.301,-2.259,-1.114]]);
      shadow.scale.x=.84*w+1.15;
      frame.scale.x=w;
      cheeks.forEach((g,i)=>g.position.x=(i-.5)*(w+.314));
      naturals.update(num,(o,i)=>{o.position.x=(i+.5-num/2)*step;o.scale.x=step;});
      sharps.update(count,(o,i)=>{o.position.x=(after[i]+1-num/2)*step;o.scale.x=step;});
    }};
}
export default [keyboard,corcovado,endurance];
