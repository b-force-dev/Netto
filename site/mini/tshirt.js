// Een katoenen T-shirt aan een kapstok, met ernaast precies zoveel liter water als de gok. Een liter is een kubus van 10 cm: alles op ware grootte.
import * as THREE from 'three';
import { join, noise } from '../clay.js';
import { bake, loft, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { follow, framing } from './diorama.js';
import { farGlow } from './backdrop.js';
import { tamed } from './flow.js';

let shapes;
// Het shirt bestaat uit een lijf en twee mouwen van stof, met plooien die vanaf de schouders vallen. Maten in centimeters, zoom op y = 0.
const fold=(x,y)=>{
  const k=Math.min(1,y/62), low=(1-k)**.7, pull=Math.exp(-(((y-47)/13)**2));
  return low*(1.25*Math.sin(x*.34+.5*Math.sin(y*.06))+.5*Math.sin(x*.77+1.3+y*.03))+pull*.75*Math.sin((Math.abs(x)*.8+y)*.42)*Math.min(1,Math.abs(x)/8)+(noise(x*.13+9,y*.09,3)-.5)*1.3;
};
const BODY=[[0,25.6,5.4,0],[.9,25.7,5.5,0],[14,25.1,5.3,0],[30,24.4,5.1,0],[44,23.8,5,0],[52,23.4,4.9,0],[57.5,22.4,4.6,0],[61.2,19.8,4.2,.4],[64.2,15.6,3.8,1.6],[66.6,11.6,3.9,4],[68,9.3,4.3,6.6],[69.4,8.7,4.6,7.4],[70,8.3,4.4,7.7],[69.6,7.9,4.2,7.6],[67.6,8.4,4,7]];
function shirt() {
  const N=120, at=y=>{ const out=[]; for (let j=0; j<N; j++) { const a=j/N*Math.PI*2; out.push(y(Math.sin(a),Math.cos(a))); } return out; };
  const smoothRows=[];
  for (let i=0; i<BODY.length-1; i++) { const steps=BODY[i+1][0]-BODY[i][0]>6?7:3; for (let q=0; q<steps; q++) smoothRows.push(BODY[i].map((v,k)=>v+(BODY[i+1][k]-v)*q/steps)); }
  smoothRows.push(BODY.at(-1));
  const flat=(s,p)=>Math.sign(s)*Math.abs(s)**p;
  const rows=[[3,24.6,4.6,0],[0,24.9,4.8,0],...smoothRows].map(([y,w,d,dip],i)=>at((s,c)=>{
    const x=flat(s,.86)*w, f=i<2?fold(x,0):fold(x,y)*Math.min(1,(71-y)/9), z=flat(c,.8)*d+f*(.35+.65*Math.abs(c));
    return [x,y-(c>0?dip:dip*.22)*Math.abs(c)**1.4-.7*(1-Math.min(1,y/9))*Math.cos(x*.3),z];
  }));
  const shade=(x,y)=>{
    const pit=1-.3*Math.exp(-(((Math.abs(x)-23)/4.5)**2)-(((y-45)/8)**2)), crease=.93+.07*Math.min(1,Math.max(-1,fold(x,y)*.9)), hem=Math.abs(y-2.4)<.35&&y>1?.86:1;
    return [.98,.955,.91].map(v=>v*pit*crease*hem);
  };
  const list=[[loft(rows.reverse(),{caps:false,color:shade}),null]];
  for (const s of [-1,1]) {
    const rings=[], ax=.79, ay=-.61;
    for (let i=0; i<=22; i++) {
      const k=i/20, inner=i>20, u=inner?1-(i-20)*.1:k, r=(9.9-1.3*u)*(inner?.93:1), d=(4.7-.5*u)*(inner?.9:1), L=22*u, e=Math.min(1,k/.42), out=e*e*(3-2*e), ring=[];
      for (let j=0; j<56; j++) {
        const a=j/56*Math.PI*2, p=flat(Math.cos(a),.9)*r*(Math.cos(a)>0?.74+.26*out:1), z=flat(Math.sin(a),.85)*d*(.6+.4*out), wave=(.75*Math.sin(p*.55+u*5)+.5*Math.sin(u*13+p*.3))*(.4+.6*Math.abs(Math.sin(a)));
        const x=14.5+ax*L-ay*p*.9, y=53.6+ay*L*(1+.12*u)+ax*p*.98;
        ring.push([s*x,y,z+wave*Math.min(1,k*3)]);
      }
      rings.push(s>0?ring:ring.reverse());
    }
    list.push([loft(rings.reverse(),{caps:false,color:(x,y)=>{ const u=((Math.abs(x)-14.5)*ax+(y-53.6)*ay)/22; return [.98,.955,.91].map(v=>v*(Math.abs(u-.9)<.018?.85:1)*(.9+.1*Math.min(1,Math.max(0,u*2.2)))); }}),null]);
  }
  // Geribde halsboord.
  const neck=Array.from({length:60},(_,i)=>{ const a=i/60*Math.PI*2, c=Math.cos(a); return new THREE.Vector3(flat(Math.sin(a),.86)*8.8,69.5-(c>0?7.4:1.6)*Math.abs(c)**1.4,flat(c,.8)*4.7); });
  list.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(neck,true),90,.95,8,true),'#ece5d6']);
  return join(list);
}
const hanger=()=>bake((g,{ curve,rod })=>{
  curve(g,'#c98d4c',[[-17,56.5,0],[-11,61,0],[-3,66.4,0],[0,67.2,0],[3,66.4,0],[11,61,0],[17,56.5,0]],1);
  shine(curve(g,'#cfd6e2',[[0,67.4,0],[0,77,0],[.4,79,0],[2.9,81,0],[3.2,84,0],[.2,86.2,0],[-2.6,84.4,0]],.32),.9);
});
// Kapstok van messing, 172 cm hoog.
const stand=()=>bake((g,{ disc,rod,ball,curve })=>{
  shine(disc(g,'#3d3558',0,1.2,0,19,2.4,18,48),.4); shine(disc(g,'#e0b25a',0,2.8,0,4,1,2.4,28),.8);
  shine(rod(g,'#e0b25a',[0,2,0],[0,168,0],1.15),.8); shine(ball(g,'#f0cb7c',0,169.5,0,2.4),.9);
  shine(curve(g,'#e0b25a',[[0,160,0],[4,163.5,3],[8,165,8],[8.5,164.4,12.2]],.75),.8);
});

export function tShirt(root,kit) {
  shapes??={shirt:shirt(),hanger:hanger(),stand:stand()};
  const { group,mesh }=kit, view={width:7.8,height:7.2,dir:[2.0,2.1,10],look:[0,0,0],halo:'#8fb0ff'};
  const all=group(root), frame=framing(all,view.dir,7.3,6.7), walk=follow(8), glow=farGlow(root), skin=matte(), cloth=matte({roughness:.95,side:THREE.DoubleSide});
  const rack=group(all); mesh(rack,shapes.stand,skin); blot(rack,34,30,'#070b2e',.6,.1);
  const wear=group(rack,8.6,78,14); mesh(wear,shapes.shirt,cloth); mesh(wear,shapes.hanger,skin);
  // Glazen bak: ribbe 1, bodem op y = 0.
  const tank=group(all), clock={value:0};
  const water=new THREE.MeshStandardMaterial({color:'#49b4f2',roughness:.12,transparent:true,opacity:.8,emissive:'#0a4f9a',emissiveIntensity:.5});
  water.onBeforeCompile=sh=>{
    sh.uniforms.clock=clock;
    sh.vertexShader='varying vec3 vW; varying vec3 vN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz; vN=normal;');
    sh.fragmentShader='varying vec3 vW; varying vec3 vN; uniform float clock;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 q=vN.y>.5?vW.xz*2.2:vec2(vW.x+vW.z,vW.y)*1.5;
      float a=sin(q.x*3.1+sin(q.y*2.3+clock*.7)*1.3+clock*.5)+sin(q.y*3.7-sin(q.x*1.9-clock*.6)*1.5-clock*.4);
      float web=pow(1.-min(1.,abs(a)*.9),4.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.95,1.),web*(vN.y>.5?.5:.2));
      if (vN.y>.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.9,1.),.35);`);
  };
  const body=mesh(tank,new THREE.BoxGeometry(1,1,1).translate(0,.5,0),water); body.renderOrder=2;
  const back=mesh(tank,new THREE.BoxGeometry(1,1,1).translate(0,.5,0),new THREE.MeshBasicMaterial({color:'#1c63b8',side:THREE.BackSide,transparent:true,opacity:.75}));
  back.renderOrder=1;
  const glass=new THREE.MeshPhongMaterial({color:'#e6f6ff',specular:'#ffffff',shininess:80,transparent:true,opacity:.72});
  const bars=[], unit=new THREE.BoxGeometry(1,1,1);
  for (const x of [-1,1]) for (const z of [-1,1]) bars.push(['y',x,z]);
  for (const y of [0,1]) for (const s of [-1,1]) bars.push(['x',y,s],['z',y,s]);
  const edges=bars.map(b=>{ const m=mesh(tank,unit,glass); m.renderOrder=3; return [b,m]; });
  const under=blot(tank,1,1,'#070b2e',.6,.1);
  return {
    ...view,
    set(n) { walk.set(tamed(n,20000,60000)); tank.visible=Boolean(n); },
    update(t,dt) {
      glow(); clock.value=t;
      const n=walk.step(dt), side=10*Math.cbrt(n||1), rim=side*1.07+1.2, thick=Math.max(.5,side*.017);
      wear.rotation.y=.12+.1*Math.sin(t*.55); wear.rotation.z=.012*Math.sin(t*.8);
      if (!n) { frame([[-36,54,74,170,-4,30]]); return; }
      const x=58+side*.68, z=-side*.18;
      tank.position.set(x,0,z);
      body.scale.set(side,side,side); back.scale.set(side*.995,side*.995,side*.995);
      const w=side/2+thick/2;
      for (const [[axis,a,b],m] of edges) {
        if (axis==='y') { m.position.set(a*w,rim/2,b*w); m.scale.set(thick,rim,thick); }
        else { m.position.set(axis==='x'?0:b*w,a*rim+(a?-.5:.5)*thick,axis==='x'?b*w:0); m.scale.set(axis==='x'?side+thick*2:thick,thick,axis==='x'?thick:side+thick*2); }
      }
      under.scale.set(side*.72,1,side*.72);
      frame([[-37,54,0,172,-20,30],[x-w,x+w,0,rim,z-w,z+w]]);
    },
  };
}
