// Eén bliksem onder een onweerswolk. Hoe langer hij duurt, hoe verder hij zich vertakt en hoe langer hij nagloeit.
import * as THREE from 'three';
import { Clay, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { glowTexture } from '../models.js';
import { matte } from '../studio.js';
import { rnd } from '../worlds.js';
import { glide } from './flow.js';
import { ground, mood } from './growth.js';
import { smooth } from './diorama.js';
const tau=Math.PI*2;

const TOP=1.25, FLOOR=-3.05;

/* Alle takken liggen vast. Elk stukje weet wanneer het aan de beurt is (order, 0..1) en hoe dik het is. */
function tree() {
  const list=[];
  let seed=7;
  const roll=()=>rnd(seed+=1.37);
  function branch(x,y,z,dx,dy,steps,wide,order,pace,depth) {
    for (let i=0; i<steps; i++) {
      const long=.17+.13*roll(), bend=(roll()-.5)*1.5;
      const l=Math.hypot(dx,dy)||1, ux=dx/l, uy=dy/l, nx=x+(ux-uy*bend)*long, ny=y+(uy+ux*bend)*long, nz=z+(roll()-.5)*.12;
      if (ny<FLOOR) ny>FLOOR-.3&&list.push([x,y,z,x+(nx-x)*.5,FLOOR,nz,wide,order]);
      if (ny<FLOOR||ny>TOP+.1||Math.abs(nx)>3.75) return;
      const w=wide*(1-.55*i/steps*(depth?1:.35));
      list.push([x,y,z,nx,ny,nz,w,order]);
      x=nx; y=ny; z=nz; order+=pace;
      if (depth<3 && i>0 && roll()<[.4,.3,.16][depth]) {
        const side=roll()<.5?-1:1, a=.55+.75*roll(), c=Math.cos(a), s=Math.sin(a)*side;
        branch(x,y,z,ux*c-uy*s,ux*s+uy*c-.3,Math.round((depth?5:9)+roll()*(depth?6:10)),w*.42,order+.02,pace*1.15,depth+1);
      }
    }
  }
  // De hoofdstraal, twee zijstralen en lange kruipers langs de onderkant van de wolk.
  branch(.25,TOP-.2,.2,-.12,-1,34,.05,0,.0125,0);
  for (const s of [-1,1]) {
    branch(.25+s*.1,TOP-.32,.25,s,-.1,30,.036,.3,.014,1);
    branch(s*1.7,TOP-.4,.3,s*.25,-1,26,.034,.5,.012,0);
    branch(s*2.8,TOP-.35,.1,s*.1,-1,26,.032,.66,.011,0);
    branch(s*.9,TOP-.3,.35,s*.8,-.5,24,.028,.58,.014,1);
  }
  return list;
}

// Elk stukje is een vlak naar de camera, met een witte kern en een paarse gloed die zacht uitloopt.
function lightning(parent) {
  const list=tree(), pos=[], a=[], b=[], par=[], idx=[];
  list.forEach(([ax,ay,az,bx,by,bz,w,o],i)=>{
    for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { pos.push(u,v,0); a.push(ax,ay,az); b.push(bx,by,bz); par.push(w,o); }
    idx.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);
  });
  const g=new THREE.BufferGeometry();
  for (const [name,data,size] of [['position',pos,3],['pa',a,3],['pb',b,3],['par',par,2]]) g.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
  g.setIndex(idx);
  const u={reach:{value:.2},power:{value:1},time:{value:0},bold:{value:1}};
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:u,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
    vertexShader:`attribute vec3 pa,pb; attribute vec2 par; varying vec2 p; varying float l,w,on,glow,dim; uniform float reach,bold;
      void main(){
        on=clamp((reach-par.y)*85.,0.,1.); w=par.x*bold; glow=.05+w*9.; dim=.45+.55*smoothstep(.004,.03,w);
        vec4 A=modelViewMatrix*vec4(pa,1.),B=modelViewMatrix*vec4(mix(pa,pb,on),1.);
        vec2 d=B.xy-A.xy; l=length(d); d=l>1e-4?d/l:vec2(0.,1.);
        vec2 n=vec2(-d.y,d.x); float along=position.y>0.?l+glow:-glow;
        p=vec2(position.x*glow,along);
        vec4 q=mix(A,B,clamp(along/max(l,1e-4),0.,1.)); q.xy=A.xy+d*along+n*position.x*glow;
        gl_Position=on>0.?projectionMatrix*q:vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`varying vec2 p; varying float l,w,on,glow,dim; uniform float power;
      void main(){
        float d=length(vec2(p.x,p.y-clamp(p.y,0.,l))), aa=fwidth(p.x);
        float core=1.-smoothstep(w*.42,w*.42+aa+.002,d), halo=pow(max(0.,1.-d/glow),3.);
        vec3 c=vec3(.42,.36,1.)*halo*.85+vec3(1.,.97,1.)*core+vec3(.75,.7,1.)*pow(max(0.,1.-d/(w*2.6+.02)),2.)*.8;
        gl_FragColor=vec4(c*power*dim,1.);
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled=false; m.renderOrder=3;
  parent.add(m);
  return u;
}

// Een zware aambeeldwolk: platte donkere onderkant, bolle toppen die nog licht vangen.
const cloud = () => {
  const c=new Clay('#ffffff',.3);
  c.ball([0,.05,0],[3.5,.42,1.15]);
  for (let i=0; i<30; i++) {
    const u=(i+.5)/30*2-1, x=u*3.35, h=(1-u*u)**.6, r=.36+.42*h*(.7+.6*rnd(i+3));
    c.ball([x,.2+.62*h*rnd(i),(rnd(i+9)-.5)*1.1],[r*1.12,r,r],{k:.13});
  }
  for (let i=0; i<11; i++) { const a=i*2.4, q=.95*Math.sqrt(rnd(i+2)); c.ball([.25+Math.sin(a)*q*1.35,1.2+.62*rnd(i+31),Math.cos(a)*q*.55],.5+.22*rnd(i+5),{k:.12}); }
  c.rough((x,y,z)=>(noise(x*2.3,y*2.3+4,z*2.3)-.5)*.16*smooth(-.2,.3,y));
  c.add((x,y,z)=>-(y+.2),[0,-1.2,0,6],{cut:false,k:.01}).parts.pop();
  const g=c.build({cell:.092,box:[-4.1,-.6,-1.7,4.1,2.6,1.7],shade:.7});
  return g;
};

// Een boerderij met een windmolen, laag aan de horizon; alleen om te zien hoe groot de bui is.
const farm = () => bake((g,{group,box,plate,rod,ball,disc})=>{
  const house=(x,z,w,h,d,wall,roof,turn)=>{ const q=group(g,x,0,z); q.rotation.y=turn; box(q,wall,0,h/2,0,w,h,d,.01); const r=plate(q,roof,[[-d*.6,0],[0,d*.55],[d*.6,0]],w+.06,.006); r.rotation.y=Math.PI/2; r.position.y=h; return q; };
  const a=house(0,0,.52,.2,.3,'#d9d3ea','#7a3d5c',.3); for (const x of [-.15,.13]) shine(box(a,'#ffd98a',x,.11,.155,.07,.08,.01,.004),.5); box(a,'#5a4468',0,.075,.155,.06,.14,.01);
  const b=house(.62,-.12,.4,.26,.32,'#8c3f52','#4a3a63',-.2); box(b,'#e6dcf2',0,.1,.165,.15,.19,.01);
  for (const [x,z,s] of [[-.6,.05,1],[-.82,-.1,.8],[1.02,.02,.9]]) { rod(g,'#4a3a4f',[x,0,z],[x,.2*s,z],.022); ball(g,'#2f5a62',x,.32*s,z,.15*s,.19*s,.15*s); }
  const t=group(g,-.36,0,-.2); for (const [x,z] of [[-.07,-.07],[.07,-.07],[-.07,.07],[.07,.07]]) rod(t,'#b9b4d4',[x,0,z],[x*.3,.6,z*.3],.009); ball(t,'#b9b4d4',0,.62,0,.02);
  for (let i=0; i<9; i++) { const p=group(t,0,.63,.04); p.rotation.z=i/9*Math.PI*2; box(p,'#e8e4f8',0,.075,0,.03,.12,.006); }
  for (let i=0; i<9; i++) box(g,'#cfc8e2',-1.05+i*.13,.05,.34,.014,.1,.014); box(g,'#cfc8e2',-.53,.075,.34,1.08,.014,.01);
});

const stopwatch=()=>bake((g,{disc,ring,box,ball})=>{
  const flat=m=>{ m.rotation.x=Math.PI/2; return m; };
  shine(flat(disc(g,'#c9c4e6',0,.72,0,.68,.18,.68,48)),.7); shine(ring(g,'#e9e5fa',0,.72,.09,.63,.045),.8); 
  for (let i=0; i<12; i++) { const a=i/12*tau, m=box(g,'#3b356b',Math.sin(a)*.545,.72+Math.cos(a)*.545,.12,i%3?.018:.035,i%3?.05:.08,.012); m.rotation.z=-a; }
  shine(disc(g,'#c9c4e6',0,1.46,0,.075,.14,.075,18),.7); shine(disc(g,'#e9e5fa',0,1.56,0,.13,.09,.13,22),.7);
});

let shapes;
export function flash(root,kit) {
  shapes ??= { cloud:cloud(), farm:farm(), watch:stopwatch() };
  mood(root,{sky:.95,key:1.7,rim:2.4,skyColor:'#c9d0ff',groundColor:'#3b3a86',keyColor:'#f3e6ff',rimColor:'#8aa0ff',from:[-5,8,5]});
  const { group,mesh }=kit, sky=group(root,0,TOP+.1,-.2);
  const vapour=matte({roughness:1,color:'#7d83bd'}); vapour.emissive=new THREE.Color('#6f5cff'); vapour.emissiveIntensity=0;
  // De wolk licht van binnen op, het sterkst rond de plek waar de flits begint.
  const lit={value:0}, spread={value:.4};
  const own=vapour.onBeforeCompile;
  vapour.onBeforeCompile=sh=>{ own(sh); Object.assign(sh.uniforms,{lit,spread});
    sh.vertexShader='varying vec3 vC;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=position;');
    sh.fragmentShader='varying vec3 vC; uniform float lit,spread;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`float e=exp(-(pow((vC.x-.2)/(.5+3.*spread),2.)+pow((vC.y+.1)/(.45+.8*spread),2.)));
      totalEmissiveRadiance+=vec3(.62,.5,1.)*e*lit;`); };
  vapour.customProgramCacheKey=()=>'onweerswolk';
  mesh(sky,shapes.cloud,vapour);
  const land=group(root,0,FLOOR,0), c=new THREE.Color();
  const field=ground(land,{rx:6.2,rz:4.4,fade:.6,height:(x,z)=>.3*(noise(x*.55+4,1,z*.6)-.5)*smooth(.4,2.2,Math.hypot(x-.1,z-.2)),color:(x,z)=>c.set(Math.floor(x*1.1+z*.5+20)%2?'#3f4f96':'#4a5fa4').lerp(new THREE.Color('#5a78a8'),noise(x*3,1,z*3)*.5),material:{depthWrite:false}});
  const yard=mesh(land,shapes.farm,matte(),1.75,.04,.75); yard.scale.setScalar(.95); yard.rotation.y=-.2;
  const u=lightning(root);
  const pool=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color:'#8d7bff',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  pool.position.set(-.05,FLOOR+.1,.4); root.add(pool);
  // Een stopwatch in het gras: het gele vlak is de gok, de wijzer loopt mee zolang de bliksem staat.
  const watch=group(land,-2.35,.02,1.0); watch.rotation.y=.24; mesh(watch,shapes.watch,matte()); mesh(watch,new THREE.CircleGeometry(.6,56),new THREE.MeshBasicMaterial({ color:'#e6e1fb' }),0,.72,.105);
  const wedge=mesh(watch,new THREE.RingGeometry(.09,.5,120,1,Math.PI/2,-tau),new THREE.MeshBasicMaterial({ color:'#ffce4d',side:THREE.DoubleSide }),0,.72,.115), hand=group(watch,0,.72,.135); kit.box(hand,'#c8344e',0,.2,0,.028,.56,.014); kit.ball(hand,'#c8344e',0,0,0,.055,.055,.02);
  let n=0, reach=.2, age=9, part=0;
  return {
    height:7.5,width:7.4,dir:[0,.7,10],look:[0,-.15,0],halo:'#7d74ff',
    set(v) { if (v&&v!==n) age=0; n=v; },
    update(t,dt) {
      age+=dt;
      // De gok bepaalt hoe ver hij reikt; zo lang als de gok blijft hij staan.
      const size=n?Math.min(1.12,.1+.62*Math.log10(1+n)/1.62*.82+Math.max(0,Math.log10(n/60))*.09):.36, hold=n||6, cycle=hold+1.6, k=n?age%cycle:t%cycle;
      reach+=(size-reach)*glide(dt,9);
      part+=((n?Math.min(60,n)/60:0)-part)*glide(dt,7); wedge.geometry.setDrawRange(0,Math.round(120*part)*6); hand.rotation.z=n&&dt?-Math.min(k,hold)/60*tau:0;
      const grow=dt?smooth(0,.35,k):1, fade=dt?1-.93*smooth(hold,hold+.9,k):1;
      const flick=dt?.94+.06*Math.sin(t*23)*Math.sin(t*9.3)+.25*Math.exp(-k*7):1;
      u.reach.value=reach*grow; u.power.value=fade*flick; u.bold.value=1.15;
      lit.value=(.25+.75*smooth(0,.5,reach))*1.05*fade*flick; spread.value=smooth(0,1.05,reach);
      const hit=smooth(.3,.45,reach*grow)*fade*flick;
      pool.scale.set(2.6+5*reach,.9+.6*reach,1); pool.material.opacity=.6*hit;
      field.material.emissive.set('#5d57c8'); field.material.emissiveIntensity=.35*hit;
      sky.position.x=.1*Math.sin(t*.2);
    },
  };
}
