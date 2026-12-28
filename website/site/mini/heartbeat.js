// Een astronaut op de maan met zijn hart buiten zijn pak. De lijn eromheen is één minuut: elke piek is één slag.
import * as THREE from 'three';
import { rnd, V, clamp } from '../worlds.js';
import { Clay, noise } from '../clay.js';
import { matte } from '../studio.js';
import { makeGlobe } from '../globe.js';
import { tau } from './kit.js';
import { mood, ground } from './growth.js';

const FAST=420; // sneller dan zeven slagen per seconde kun je niet meer volgen

function suit(parent,kit) {
  const { group,mesh,ball,box,disc,ring,rod,curve,solid,gloss }=kit;
  const all=group(parent), white='#f2f4fa', grey='#b9c3d6', dark='#3a4668', red='#e4483f';
  const c=new Clay(white,.09);
  // Kreukels bij de gewrichten, zoals een dik ruimtepak.
  const folds=(a,b,r,n)=>{ for (let i=0; i<n; i++) { const k=(i+.5)/n; c.ball(a.map((v,q)=>v+(b[q]-v)*k),r,{k:.05}); } };
  c.ball([0,1.72,0],[.74,.66,.52]).ball([0,1.22,0],[.62,.42,.48]);
  for (const s of [-1,1]) {
    c.limb([s*.3,1.05,0],[s*.38,.55,.04],.33,.29).limb([s*.38,.55,.04],[s*.4,.16,0],.28,.27);
    folds([s*.35,.7,.04],[s*.38,.42,.04],.3,3);
    c.ball([s*.42,.06,.1],[.27,.2,.4],{c:grey,k:.04,edge:.02}).slab([s*.42,-.08,.1],[.52,.1,.84],.05,{c:dark,k:.02,edge:.01});
    c.ball([s*.68,1.98,0],[.3,.28,.3]).limb([s*.7,1.95,0],[s*1.12,1.5,.12],.24,.21).limb([s*1.12,1.5,.12],[s*1.34,1.74,.42],.21,.18);
    folds([s*.95,1.7,.06],[s*1.18,1.52,.16],.225,3);
    c.limb([s*1.3,1.7,.38],[s*1.37,1.78,.46],.2,.2,{c:red,k:.015,edge:.01});
    c.ball([s*1.44,1.92,.54],[.17,.2,.16],{c:grey,k:.03,edge:.02});
    for (let i=0; i<3; i++) c.limb([s*(1.4+i*.075),2.02,.57],[s*(1.42+i*.11),2.22-i*.03,.6],.06,.055,{c:grey,k:.02,edge:.02});
    c.limb([s*1.31,1.92,.6],[s*1.22,2.03,.66],.06,.055,{c:grey,k:.02,edge:.02});
  }
  mesh(all,c.build({cell:.06,box:[-1.75,-.2,-.75,1.75,2.5,.95],shade:.75,floor:-.13}),matte());
  const parts=group(all);
  box(parts,'#dfe5f0',0,1.72,-.66,1.16,1.35,.5,.12);
  box(parts,grey,0,2.42,-.66,.98,.2,.42,.06);
  disc(parts,grey,0,2.24,.03,.53,.12); ring(parts,red,0,2.3,.03,.5,.045).rotation.x=Math.PI/2;
  for (const s of [-1,1]) curve(parts,grey,[[s*.5,2.1,-.5],[s*.86,1.9,.1],[s*.62,1.45,.44],[s*.42,1.36,.46]],.055);
  solid(parts);
  const head=group(all,0,2.86,.05);
  const shell=new Clay(white,.05).ball([0,0,0],[.69,.68,.67]).ball([0,.0,.44],[.6,.52,.42],{cut:true,k:.05}).ball([.68,-.02,0],[.12,.24,.24],{both:true,k:.04,c:grey,edge:.02});
  mesh(head,shell.build({cell:.05,box:[-.86,-.75,-.75,.86,.75,.75],shade:.5}),matte());
  const visor=new THREE.MeshPhongMaterial({color:'#e79a2b',emissive:'#5e2a06',shininess:90,specular:'#fff0c0'});
  ball(head,visor,0,.0,.16,.58,.5,.5);
  // Spiegeling: de horizon en een lichtplek.
  curve(head,kit.flat('#fff3cf'),[[-.4,.18,.52],[-.3,.3,.53],[-.14,.38,.53]],.03);
  return { all,head };
}

function heartShape() {
  const c=new Clay('#ff3f4e',.09);
  c.ball([.3,.25,0],[.35,.33,.29],{both:true,rot:[0,0,.35]});
  for (const [x,y,q] of [[.3,.12,.31],[.23,-.05,.29],[.15,-.22,.24],[.07,-.4,.17],[0,-.56,.09]]) c.ball([x,y,0],[q,q,q*.92],{both:true});
  c.ball([0,-.12,0],[.34,.4,.27],{k:.14}).ball([0,.1,0],[.2,.2,.26],{k:.12});
  const vein={c:'#c92c55',k:.05,edge:.02};
  c.tube([[-.04,.3,-.1],[-.03,.62,-.12],[.14,.72,-.12]],[.09,.085,.075],vein).tube([[.2,.42,-.1],[.27,.68,-.12]],[.075,.065],{...vein,c:'#5a6be0'});
  return c.build({cell:.047,box:[-.74,-.72,-.42,.74,.98,.42],shade:.45});
}

// De maanlander staat verderop.
function lander(parent,kit) {
  const { group,box,disc,rod,ball,solid,plate }=kit, g=group(parent), gold='#f0b13f', foil='#c98325', grey='#c9d2e2', dark='#2b355a';
  disc(g,gold,0,1.05,0,.98,.62,.98,8); disc(g,foil,0,1.39,0,1,.07,1,8); disc(g,foil,0,.72,0,.8,.09,.98,8);
  disc(g,dark,0,.52,0,.4,.36,.18,16);
  for (let i=0; i<4; i++) {
    const a=tau*i/4+Math.PI/4, s=Math.sin(a), c=Math.cos(a);
    rod(g,grey,[s*.85,1.3,c*.85],[s*1.62,.12,c*1.62],.05); rod(g,grey,[s*.8,.75,c*.8],[s*1.36,.5,c*1.36],.035);
    disc(g,gold,s*1.66,.05,c*1.66,.25,.08,.19,14);
  }
  box(g,grey,0,1.86,0,1.2,.84,1.02,.13); disc(g,'#aab6cc',0,1.88,.4,.46,.5,.46,18).rotation.x=Math.PI/2;
  for (const s of [-1,1]) { box(g,'#e2e8f3',s*.62,1.8,-.05,.42,.6,.7,.09); plate(g,dark,[[-.13,.13],[.13,.13],[s*.1,-.12]],.03,.01).position.set(s*.26,1.98,.66); }
  box(g,dark,0,1.62,.66,.34,.3,.05,.02);
  rod(g,grey,[.45,2.2,-.2],[.6,2.72,-.2],.025); ball(g,grey,.6,2.76,-.2,.13,.05,.13);
  rod(g,grey,[-.4,2.2,.1],[-.42,2.6,.1],.02);
  for (let i=0; i<6; i++) rod(g,grey,[-.13+0,.2+i*.18,1.55-i*.1],[.13,.2+i*.18,1.55-i*.1],.018);
  return solid(g);
}

export function pulse(root,kit) {
  const { group,mesh }=kit;
  mood(root,{sky:1.05,key:3.2,rim:3,skyColor:'#dfe6ff',groundColor:'#4b4f8f',keyColor:'#fff2dc',rimColor:'#7fb2ff',from:[-5,8,8]});
  const moon=group(root,0,-3.02,0);
  const craters=[[-3.1,1.9,.75],[2.9,2.5,.95],[.4,3.7,.55],[4.3,-.4,.8],[-1.7,-1.9,.6],[-4.8,-.4,.9],[1.7,-3.2,.8]];
  const height=(x,z)=>{
    let y=.26*noise(x*.6+3,1,z*.6)-.13-.012*(x*x+z*z);
    for (const [a,b,r] of craters) { const d=Math.hypot(x-a,(z-b))/r; if (d<1.5) y+=d<1?-.24*(1-d*d)+.09*d*d:.09*(1-(d-1)*2); }
    return y;
  };
  const pale=new THREE.Color('#c9cce4'), deep=new THREE.Color('#7e82b4'), tone=new THREE.Color();
  ground(moon,{rx:9,rz:7,height,fade:.5,rings:60,sides:120,color:(x,z)=>tone.copy(deep).lerp(pale,clamp(noise(x*1.3,5,z*1.3)*.9+.25))});
  const stars=kit.batch(root,new THREE.SphereGeometry(1,5,4),kit.flat('#eef1ff'),110);
  stars.update(110,(o,i)=>{ o.position.set((rnd(i)-.5)*22,-1.2+rnd(i+200)*9,-9-rnd(i+9)*3); o.scale.setScalar(.015+.045*rnd(i+3)**3); });
  const earth=group(root,3.0,2.75,-5.5), globe=makeGlobe(1);
  earth.add(globe.group); earth.scale.setScalar(.95);
  const craft=group(moon,-2.95,.1,-2.6);
  craft.rotation.y=.42; craft.scale.setScalar(1.12);
  lander(craft,kit);
  const man=group(moon,.15,.1,.35); man.scale.setScalar(1.62);
  const { all,head }=suit(man,kit);
  const skin=matte({roughness:.32}); skin.emissive=new THREE.Color('#7a0514');
  const heart=group(all,0,1.66,.78), flesh=mesh(heart,heartShape(),skin);

  // Eén ronde is één minuut. De teller staat in de shader, dus ook duizend slagen kosten niets.
  const amount={value:0}, turn={value:0}, shown={value:0};
  const band=mesh(root,new THREE.CylinderGeometry(3.05,3.05,1.5,160,1,true),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{amount,turn,shown},
    vertexShader:'varying vec2 v;varying float far;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);far=position.z;gl_Position=projectionMatrix*p;}',
    fragmentShader:`varying vec2 v;varying float far;uniform float amount,turn,shown;
      float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
      void main(){
        float pitch=19.16/max(amount,1.),lap=v.x*amount-turn;
        float wide=min(pitch,1.5),x=(fract(lap)-.5)*pitch,y=(v.y-.42)*1.5,d=1e3;
        vec2 p=vec2(x,y);
        // Vlak, een klein golfje, de piek en weer vlak.
        float k=min(1.,pitch/.42);
        d=min(d,seg(p,vec2(-pitch*.5,0.),vec2(-.26*wide,0.)));
        d=min(d,seg(p,vec2(-.26*wide,0.),vec2(-.18*wide,.09)));
        d=min(d,seg(p,vec2(-.18*wide,.09),vec2(-.1*wide,0.)));
        d=min(d,seg(p,vec2(-.1*wide,0.),vec2(-.05*wide,-.12)));
        d=min(d,seg(p,vec2(-.05*wide,-.12),vec2(0.,.78)));
        d=min(d,seg(p,vec2(0.,.78),vec2(.06*wide,-.3)));
        d=min(d,seg(p,vec2(.06*wide,-.3),vec2(.12*wide,0.)));
        d=min(d,seg(p,vec2(.12*wide,0.),vec2(.24*wide,.15)));
        d=min(d,seg(p,vec2(.24*wide,.15),vec2(.34*wide,0.)));
        d=min(d,seg(p,vec2(.34*wide,0.),vec2(pitch*.5,0.)));
        float thick=mix(.012,.034,k),aa=max(fwidth(y),.004);
        float line=1.-smoothstep(thick,thick+aa,d);
        // Heel veel slagen lopen samen tot één gloeiende band.
        float full=smoothstep(.09,.012,pitch)*smoothstep(-.3,-.22,y)*(1.-smoothstep(.7,.78,y));
        float glow=exp(-d*9.)*.36*k;
        float a=max(max(line*(1.-full),full*(.5+.2*sin(v.x*75.4-turn*6.28))),glow)*shown*(far>0.?1.:.6);
        vec3 c=mix(vec3(.25,.95,.86),vec3(1.,.62,.45),clamp((amount-200.)/1200.,0.,1.));
        gl_FragColor=vec4(mix(c,vec3(1.),line*.45*(1.-full)),a);
        #include <colorspace_fragment>
      }`,
  }),0,-1.35,.35);
  band.rotation.order='YXZ';
  let bpm=0, phase=.5, show=0;
  return {
    height:7.5,width:6.6,dir:[.9,1.35,10],look:[0,-.1,0],halo:'#7f9bff',
    set(n) { bpm=n; if (n) amount.value=n; },
    update(t,dt) {
      show+=((bpm?1:0)-show)*(dt?1-Math.exp(-dt*7):1);
      shown.value=show;
      phase+=dt*Math.min(bpm,FAST)/60;
      if (!dt) phase=0;
      const p=phase%1, thump=bpm?Math.exp(-200*((p+.5)%1-.5)**2)+.45*Math.exp(-200*(p-.24)**2):0;
      // De piek die vooraan langskomt valt samen met een slag.
      turn.value=p+.5;
      const wild=Math.max(0,Math.log10(Math.max(1,bpm)/FAST)), size=1+.1*wild;
      heart.scale.setScalar(size*(1+.24*thump));
      heart.position.z=.78+.12*thump;
      heart.rotation.z=wild?.05*Math.sin(t*41):0;
      skin.emissiveIntensity=.55+.35*thump;
      all.scale.set(1+.012*thump,1-.014*thump,1+.012*thump);
      all.rotation.y=.06*Math.sin(t*.5)-.1;
      head.rotation.set(.05*Math.sin(t*.7),.12*Math.sin(t*.43),0);
      band.rotation.set(.1,.0,.05);
      globe.turn.rotation.y=t*.05-1.2;
    },
  };
}
