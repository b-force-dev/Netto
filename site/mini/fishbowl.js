// De oudste goudvis: een kom met voor elk jaar een glazen knikker. Net als een echte goudvis wordt hij met de jaren zilverwit.
import * as THREE from 'three';
import { Clay, join, orb, noise } from '../clay.js';
import { bake, loft, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide, tamed } from './flow.js';
import { mood } from './growth.js';
import { farGlow } from './backdrop.js';
import { tau } from './kit.js';

const R=2.42, FLAT=-1.92, LIP=1.86, WATER=1.28;
const SIDE=y=>Math.sqrt(Math.max(0,R*R-y*y));
let shapes;
/* Vis met de neus naar +x. Lijf uit één stuk; de vinnen zijn dunne waaiers met stralen. */
function body() {
  const c=new Clay('#ff8a1e',.09);
  c.ball([.02,.0,0],[.6,.4,.27]).ball([.34,-.02,0],[.36,.31,.235],{k:.12}).ball([-.05,.12,0],[.42,.33,.2],{k:.1}).ball([.0,-.13,0],[.42,.3,.25],{k:.1})
    .limb([-.38,.02,0],[-.84,.05,0],.22,.115,{k:.16}).ball([.64,-.05,0],[.09,.085,.1],{k:.06})
    .ball([.735,-.055,0],[.05,.028,.045],{cut:true,k:.02})
    .paint([.1,-.3,0],[.6,.2,.3],'#ffd9a0',{soft:.8,power:.85}).paint([.0,.36,0],[.6,.16,.2],'#e2560c',{soft:.8,power:.75}).paint([.62,.0,0],[.2,.22,.3],'#ffa53d',{soft:.8,power:.5});
  // Kieuwdeksel als een boogje.
  c.tube([[.3,.2,.215],[.235,.1,.26],[.225,-.02,.275],[.25,-.1,.265]],[.01,.014,.015,.012],{both:true,cut:true,k:.022});
  const list=[[c.build({cell:.026,box:[-1,-.5,-.36,.84,.52,.36],shade:.5}),null,{gloss:.55}]];
  for (const s of [-1,1]) list.push([orb(.47,.07,s*.2,.088,.088,.05,[0,s*.32,0],18),'#f8e7bb',{gloss:.8}],[orb(.482,.07,s*.228,.052,.054,.036,[0,s*.32,0],14),'#10131f',{gloss:1}],[orb(.5,.093,s*.258,.015,.015,.01,undefined,7),[4,4,4]]);
  return join(list);
}
// Waaier tussen twee randen; u loopt langs de stralen, v over de breedte.
function fan(root,tip,{ curve=0, wave=.04, rays=13, thick=0 }={}) {
  const N=14, M=rays*3, pos=[], clr=[], idx=[], at=(l,q)=>{ const f=q*(l.length-1), i=Math.min(l.length-2,Math.floor(f)), k=f-i, s=k*k*(3-2*k); return l[i].map((v,j)=>v+(l[i+1][j]-v)*s); };
  const base=new THREE.Color('#ff7a12'), edge=new THREE.Color('#ffc58a'), c=new THREE.Color();
  for (let i=0; i<=N; i++) for (let j=0; j<=M; j++) {
    const u=i/N, v=j/M, a=at(root,v), b=at(tip,v), scallop=1+.035*Math.sin(v*rays*tau);
    pos.push(...a.map((q,k)=>q+(b[k]-q)*u*(u>.9?scallop:1)+(k===2?curve*u*u*Math.sin(v*Math.PI)+wave*u*Math.sin(v*rays*tau*.25+u*3):0)));
    c.copy(base).lerp(edge,u*.85).multiplyScalar(1-.13*Math.max(0,Math.cos(v*rays*tau))); clr.push(c.r,c.g,c.b,.98-.3*u);
    if (i<N&&j<M) { const p=i*(M+1)+j; idx.push(p,p+M+1,p+1,p+1,p+M+1,p+M+2); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,4)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// De tint schuift met de jaren van oranje naar zilver, het eerst op de flanken.
function aging(m,age,scales) {
  const base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base?.(sh); sh.uniforms.age=age;
    sh.vertexShader='varying vec3 vFish;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFish=position;');
    sh.fragmentShader='varying vec3 vFish; uniform float age;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float sat=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))-min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
      ${scales?`vec2 q=vec2(vFish.x*15.,vFish.y*15.); q.x+=.5*step(1.,mod(floor(q.y),2.)); vec2 f=fract(q)-vec2(.5,.5); float sc=length(f*vec2(1.,1.05)+vec2(.22,0.));
        float on=smoothstep(.36,.26,vFish.x)*smoothstep(-.92,-.7,vFish.x); diffuseColor.rgb*=mix(1.,.8+.38*smoothstep(.62,.3,sc),on);`:''}
      float patchy=smoothstep(0.,.35,age*1.45-.45*(.5+.5*sin(vFish.x*5.+vFish.y*7.))-.1);
      float g=dot(diffuseColor.rgb,vec3(.42,.42,.16)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,1.)*(.32+1.05*g),patchy*smoothstep(.12,.4,sat)*.94);`); };
  if (!scales) { const now=m.onBeforeCompile; m.onBeforeCompile=sh=>{ now(sh); sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.5;'); }; }
  m.customProgramCacheKey=()=>'visje'+(scales?1:0); return m;
}
const fins=()=>({
  tail:fan([[0,.075,0],[0,.03,0],[0,-.03,0],[0,-.075,0]],[[-.62,.66,0],[-1.02,.3,0],[-.6,.0,0],[-1.02,-.36,0],[-.6,-.66,0]],{rays:16,curve:.1,wave:.05}),
  back:fan([[.22,0,0],[-.36,-.07,0]],[[.0,.36,0],[-.3,.42,0],[-.66,.16,0]],{rays:11,wave:.025}),
  belly:fan([[.06,0,0],[-.1,.02,0]],[[-.02,-.34,0],[-.2,-.36,0],[-.34,-.2,0]],{rays:7,wave:.03}),
  side:fan([[0,.05,0],[0,-.05,0]],[[-.32,.1,.02],[-.4,-.06,.04],[-.26,-.22,.03]],{rays:7,wave:.03}),
});
// Glas: aan de rand dicht, in het midden helder, met de spiegeling van een raam.
const glassy=(tint,power,low,window)=>new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{tint:{value:new THREE.Color(tint)}},
  vertexShader:'varying vec3 vN,vP; void main(){ vN=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*p; }',
  fragmentShader:`varying vec3 vN,vP; uniform vec3 tint; void main(){ vec3 v=normalize(-vP), n=normalize(vN); float f=pow(1.-abs(dot(n,v)),${power.toFixed(1)});
    vec3 c=tint; float a=${low.toFixed(3)}+f*.72;
    ${window?`vec2 q=n.xy-vec2(-.52,.42); q=vec2(q.x*.94+q.y*.34,q.y*.94-q.x*.34); float w=smoothstep(.17,.155,abs(q.x))*smoothstep(.21,.195,abs(q.y))*smoothstep(.008,.02,abs(q.x))*smoothstep(.008,.02,abs(q.y));
      float w2=smoothstep(.05,.0,abs(length(n.xy-vec2(.1,-.1))-.86))*smoothstep(.1,.6,n.x)*smoothstep(.2,-.5,n.y);
      c=mix(c,vec3(1.),max(w,w2)); a=max(a,max(w*.62,w2*.4));`:''}
    gl_FragColor=vec4(c,min(a,.95)); #include <colorspace_fragment>
  }`.replace('; #include',';\n#include') });
const outline=(top,r=R)=>{ const p=[[0,FLAT],[SIDE(FLAT)*.93*r/R,FLAT],[SIDE(FLAT)*r/R,FLAT+.03]]; for (let i=1; i<=26; i++) { const y=FLAT+(top-FLAT)*i/26; p.push([SIDE(y)*r/R,y]); } return p; };

/* Knikkers in lagen, van onder naar boven. Bij een groot aantal worden ze kleiner, zodat de vis ruimte houdt. */
function pile(n) {
  for (let m=.235; ; m*=.93) {
    const list=[]; let y=FLAT+m+.12;
    for (let layer=0; y<.0; layer++, y+=m*1.62) {
      const room=SIDE(Math.min(y,-Math.abs(y)))*.985-m*1.12, row=[], ox=(layer%3)*m*.98+.3*m, oz=(layer%3)*m*.58;
      for (let j=-40; j<=40; j++) for (let i=-40; i<=40; i++) { const x=(i+(j&1)*.5)*m*2.04+ox, z=j*m*1.77+oz; if (x*x+z*z<=room*room) row.push([x+(rnd(i*7+j*31+layer)-.5)*m*.16,y+(rnd(i+j*17+layer*5)-.5)*m*.22,z,Math.hypot(x,z-room*.35)]); }
      row.sort((a,b)=>a[3]-b[3]); list.push(...row); if (list.length>=n) break;
    }
    if (list.length>=n||m<.05) { const l=list.slice(0,n); return { m, list:l, top:l.length?Math.max(...l.map(p=>p[1]))+m:FLAT }; }
  }
}
const COLORS=['#2f7fe0','#e8503f','#f2b632','#3fae6a','#8a55c8','#f4f4ee','#ef7fae','#29b6c4'];
function marbles() {
  const m=new THREE.MeshPhysicalMaterial({color:'#ffffff',roughness:.08,clearcoat:1,clearcoatRoughness:.05});
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vM; varying float vId;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvM=position; vId=float(gl_InstanceID);');
    sh.fragmentShader='varying vec3 vM; varying float vId;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      // Kattenoog: een gekleurd lint in helder glas.
      float a=vId*1.7, tw=vM.y*2.4+a; vec2 r=mat2(cos(tw),-sin(tw),sin(tw),cos(tw))*vM.xz; float rib=smoothstep(.36,.1,abs(r.x))*smoothstep(1.02,.7,length(vM.xz)+abs(vM.y)*.3);
      vec3 glass=mix(vec3(.34,.62,.68),diffuseColor.rgb,.68); diffuseColor.rgb=mix(glass,diffuseColor.rgb*.8,rib); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),rib*smoothstep(.12,.0,abs(r.x-.12))*.6);`)
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.1;'); };
  return m;
}
const stand=()=>bake((g,{ lathe })=>{
  shine(lathe(g,'#7a4524',[[0,-.36],[2.55,-.36],[2.72,-.3],[2.78,-.2],[2.72,-.1],[2.62,-.04],[0,-.04]],80),.5);
  lathe(g,'#f7f1e2',[[0,-.035],[2.0,-.035],[2.02,-.01],[0,-.005]],72);
  for (let i=0; i<36; i++) { const a=i/36*tau, m=lathe(g,'#f7f1e2',[[0,-.03],[.19,-.03],[.2,-.012],[0,-.008]],14); m.position.set(Math.sin(a)*2.02,0,Math.cos(a)*2.02); }
});
const weed=(h,lean,seed)=>{ const rows=[]; for (let i=0; i<=26; i++) { const k=i/26, w=.13*Math.sin(Math.PI*Math.min(1,k*.92+.08))**.7*(1-.25*k)+.008, x=lean*k*k+.1*Math.sin(k*7+seed), y=h*k, q=k*3+seed, c=Math.cos(q)*w, s=Math.sin(q)*w; rows.push([[x-c,y,-s],[x,y,.02],[x+c,y,s],[x,y,-.02]]); } return loft(rows,{color:(x,y)=>{ const k=y/h; return [.05+.16*k,.3+.32*k,.12+.05*k]; }}); };

export function goldfish(root,kit) {
  shapes??={ body:body(), fins:fins(), stand:stand(), sand:bake((g,{ lathe })=>lathe(g,'#efe0bd',[[0,FLAT+.02],[SIDE(FLAT)*.97,FLAT+.02],[SIDE(FLAT+.1)*.965,FLAT+.1],[SIDE(FLAT+.1)*.9,FLAT+.13],[0,FLAT+.11]],64)), weeds:join([[weed(2.5,.25,0).translate(-1.05,FLAT,-.75)],[weed(1.9,-.35,2).translate(-.8,FLAT,-1.05)],[weed(2.2,-.2,4).translate(1.15,FLAT,-.7)],[weed(1.5,.3,5).translate(.95,FLAT,-1.0)]]) };
  mood(root,{sky:1.6,key:2.8,rim:2.6,keyColor:'#fff3da'});
  const { group,mesh,lathe,batch,ring }=kit, glow=farGlow(root), all=group(root), skin=matte(), age={value:0};
  mesh(all,shapes.stand,skin,0,FLAT,0); blot(all,1.9,1.75,'#3a4a4a',.5,FLAT+.012);
  const bowl=group(all), weeds=mesh(bowl,shapes.weeds,matte({side:THREE.DoubleSide}));
  // Een laagje wit zand.
  mesh(bowl,shapes.sand,skin);
  const water=lathe(bowl,glassy('#6fdcf2',1.6,.09,false),[...outline(WATER,R*.985)],72); water.renderOrder=3;
  const top=mesh(bowl,new THREE.CircleGeometry(SIDE(WATER)*.985,72).rotateX(-Math.PI/2),new THREE.MeshPhongMaterial({color:'#a9eefa',transparent:true,opacity:.34,shininess:160,specular:'#ffffff',depthWrite:false}),0,WATER,0); top.renderOrder=4;
  ring(bowl,'#d6fbff',0,WATER,0,SIDE(WATER)*.985,.012).rotation.x=Math.PI/2;
  const glass=lathe(bowl,glassy('#e4fbff',2.6,.03,true),outline(LIP),72); glass.renderOrder=6;
  const rim=mesh(bowl,new THREE.TorusGeometry(SIDE(LIP)+.02,.06,12,90).rotateX(Math.PI/2),new THREE.MeshPhysicalMaterial({color:'#dff8fb',roughness:.08,transparent:true,opacity:.8,clearcoat:1}),0,LIP,0); rim.renderOrder=7;
  // De vis.
  const swim=group(bowl), fish=group(swim); fish.scale.setScalar(1.42); mesh(fish,shapes.body,aging(matte({roughness:.5}),age,true));
  const film=aging(new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,side:THREE.DoubleSide,roughness:.5,depthWrite:false}),age,false);
  const tail=group(fish,-.8,.05,0), fin=(g,p,x,y,z)=>{ const m=mesh(p,g,film,x,y,z); m.renderOrder=2; return m; };
  fin(shapes.fins.tail,tail,0,0,0).scale.setScalar(.8); fin(shapes.fins.back,fish,.12,.38,0);
  for (const s of [-1,1]) { const m=fin(shapes.fins.belly,fish,.08,-.34,s*.1); m.rotation.x=-s*.35; }
  fin(shapes.fins.belly,fish,-.42,-.16,0).scale.setScalar(.8);
  const sides=[-1,1].map(s=>{ const m=fin(shapes.fins.side,fish,.22,-.1,s*.24); m.scale.z=s; return m; });
  const stones=batch(bowl,new THREE.SphereGeometry(1,20,14),marbles(),1400);
  const bubbles=batch(bowl,new THREE.SphereGeometry(1,12,9),new THREE.MeshPhongMaterial({color:'#e8fdff',transparent:true,opacity:.55,shininess:120,depthWrite:false}),5);
  let plan=pile(0), now=0, laid=-1, want=0, old=0;
  return {
    width:6.7,height:6.6,dir:[.9,2.6,10],look:[0,-.18,0],halo:'#7fe6ff',
    set(n) { want=Math.round(tamed(n,420,1400)); plan=pile(want); laid=-1; if (now>want) now=want; },
    update(t,dt) {
      glow();
      now+=(want-now)*glide(dt,5); if (want-now<.03) now=want;
      old+=(smooth(6,46,want)-old)*glide(dt,3); age.value=want?old:0;
      if (now!==laid) { laid=now; stones.update(Math.ceil(now),(o,i)=>{ const [x,y,z]=plan.list[i], k=Math.min(1,now-i+(now===want?1:0)), drop=(1-k)*1.3; o.position.set(x,y+drop,z); o.scale.setScalar(plan.m*Math.min(1,.4+k)); o.rotation.set(rnd(i)*3,rnd(i+9)*6,rnd(i+4)*3); return COLORS[Math.floor(rnd(i*3+1)*COLORS.length)]; }); }
      // Hij zwemt een rustig rondje boven de knikkers.
      const y=Math.min(.5,Math.max(plan.top+.8,-.25)), a=t*.42;
      swim.position.set(.32+.22*Math.sin(a),y+.08*Math.sin(t*.9),.3+.2*Math.cos(a*2)); swim.rotation.y=-.2+.42*Math.sin(a+1.1); swim.rotation.z=.05*Math.sin(t*.7);
      const beat=Math.sin(t*4.2); tail.rotation.y=.34*beat+.12; fish.rotation.y=-.05*beat; sides.forEach((m,i)=>{ m.rotation.y=(i?-1:1)*(.55+.25*Math.sin(t*3+i)); });
      bubbles.update(4,(o,i)=>{ const k=(t*.22+i*.23+.15)%1, b=y+.05; o.position.set(1.2+.06*Math.sin(t*3+i*2),b+(WATER-b)*k,.45); o.scale.setScalar(.035+.05*k*(i%2?.7:1)); return '#ffffff'; });
      top.position.y=WATER+.006*Math.sin(t*1.6); weeds.rotation.y=.02*Math.sin(t*.7); all.rotation.y=.05*Math.sin(t*.27);
    },
  };
}
