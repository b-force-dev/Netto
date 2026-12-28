import * as THREE from 'three';
import { blot } from '../studio.js';
import { tau } from './kit.js';

// Losse studiomic met metalen rooster en gekruiste elastieken in de ophanging.
function capsule(root,kit){
  const {group,ball,box,rod,ring,disc,lathe,curve,solid}=kit;
  const mic=group(root),hardware=group(mic);
  const gold='#efb348',light='#ffe294',ink='#172339',body='#2e415b',steel='#6682a4';
  lathe(hardware,body,[[0,-2.523],[.412,-2.523],[.558,-2.416],[.698,-1.746],[.713,.146],[.742,.272],[0,.272]],42);
  lathe(hardware,'#60422b',[[0,.211],[.82,.211],[.804,1.763],[.704,2.112],[.513,2.334],[.316,2.422],[0,2.454]],48);
  for(const [y,r,d,c] of [[.271,.857,.186,gold],[.437,.841,.069,light],[-2.385,.572,.146,ink],[-1.761,.755,.093,steel],[-.046,.739,.151,ink]]){
    disc(hardware,c,0,y,0,r,d,r,44);
  }
  for(let i=0;i<32;i++){
    const a=tau*i/32;
    const points=[[.41,.822],[1.68,.821],[1.962,.774],[2.219,.648],[2.396,.436],[2.471,.176],[2.477,.017]];
    curve(hardware,gold,points.map(([y,r])=>[r*Math.sin(a),y,r*Math.cos(a)]),.024);
  }
  for(let i=0;i<19;i++){
    const y=.516+i*.1;
    const r=y<1.726?.823:.82*Math.sqrt(1-((y-1.727)/.76)**2);
    ring(hardware,i%3?gold:light,0,y,0,r,.024).rotation.x=Math.PI/2;
  }
  for(const y of [-.566,-1.479]){
    ring(hardware,ink,0,y,0,1.136,.069).rotation.x=Math.PI/2;
    ring(hardware,steel,0,y,0,1.132,.033).rotation.x=Math.PI/2;
  }
  for(let i=0;i<10;i++){
    const a=tau*i/10,point=(v,y,r)=>[r*Math.sin(v),y,r*Math.cos(v)];
    for(const s of [-1,1])rod(hardware,'#c7c9c8',point(a,-.569,1.135),point(a+s*.654,-1.481,1.135),.021);
    rod(hardware,ink,point(a,-1.492,1.133),point(a,-1.417,.675),.054);
  }
  box(hardware,ink,0,-.437,.705,.388,.523,.092,.057);
  disc(hardware,gold,0,-.369,.782,.121,.094).rotation.x=Math.PI/2;
  ball(hardware,'#7df6e3',0,-.149,.769,.052);
  rod(hardware,ink,[.416,-1.276,-.678],[1.992,-1.647,-.584],.111);
  rod(hardware,steel,[1.947,-1.673,-.612],[1.947,-.277,-.612],.079);
  disc(hardware,ink,1.959,-.33,-.591,.172,.603);
  curve(hardware,ink,[[0,-2.45,0],[.283,-2.89,.058],[1.196,-2.881,-.118],[1.427,-2.348,-.354],[1.21,-1.499,-.604]],.048);
  solid(hardware);
  return mic;
}

// De opgave gaat over een halve minuut. Verdeel één blokje per woord gelijkmatig
// over dertig seconden. De lichte strook doorloopt de volle dertig seconden.
function meter(root,kit){
  const {group,box,mesh,solid}=kit;
  const panel=group(root,0,-1.991,.318);
  panel.rotation.set(-.164,.164,0,'YXZ');
  const casework=group(panel);
  box(casework,'#12203a',0,0,-.093,6.94,1.99,.19,.102);
  box(casework,'#202e55',0,0,-.159,7.043,2.089,.172,.082);
  solid(casework);
  const total={value:0},cursor={value:0};
  const ink=new THREE.ShaderMaterial({
    uniforms:{total,cursor},
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float total;uniform float cursor;
      void main(){
        float cols=min(30.,total),span=min(1.,cols*.108),u=(v.x-.5)/span+.5;
        float column=floor(u*cols),rows=ceil(total/cols);
        float here=floor((column+1.)*total/cols)-floor(column*total/cols);
        float nearRows=min(10.,rows),last=(1.-nearRows/rows)*v.y;
        float y=v.y*nearRows/(1.-last);
        float soft=1.-smoothstep(.48,1.,last);
        float s=fract(u*cols),r=fract(y);
        if(u<0.||u>=1.||y>=here||s<.094||s>.906||r<.094||r>.906)discard;
        vec3 col=mix(vec3(.073,.765,.643),vec3(.385,.827,1.),v.y);
        if(mod(floor(y)+1.,5.)==0.)col=vec3(.967,.696,.142);
        if(cursor>=0.&&column==floor(cursor*cols))col=vec3(1.,.817,.402);
        gl_FragColor=vec4(col*soft,1.);
        #include <colorspace_fragment>
      }`,
  });
  const tile=mesh(panel,new THREE.PlaneGeometry(6.609,1.618),ink,0,0,.053);
  let start=0;
  return {
    set(n){
      panel.visible=n>0;
      total.value=n;start=performance.now();
      tile.scale.y=Math.min(1,.211*Math.ceil(n/30)+Math.max(0,1-n/11)*.483);
    },
    update(t){cursor.value=t?Math.min(1,(performance.now()-start)/30000):-1;},
  };
}

export function microphone(root,kit) {
  const mic=capsule(root,kit),measure=meter(root,kit);
  const shadow=blot(root,2.961,1.85,'#1b1638',.514,-3.176);
  let aim=0,progress=0;
  return {
    height:7.604,width:8.83,dir:[1.559,1.779,10],halo:'#92c4ff',
    set(n){measure.set(n);aim=n?1:0;},
    update(t,dt){
      progress+=(aim-progress)*(dt?1-Math.exp(-dt*8):1);
      mic.position.set(-.428+.15*progress,.19+1.062*progress+.048*Math.sin(t*1.516),-.167);
      mic.scale.setScalar(1.084-.388*progress);
      mic.rotation.set(.064,.217+.196*Math.sin(t*.611),-.242);
      measure.update(t);
      shadow.material.opacity=.514*(1-progress);
    },
  };
}
