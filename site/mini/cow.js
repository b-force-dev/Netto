// Een melkkoe in de wei. Hoe langer ze drachtig is, hoe ronder haar buik; bij het antwoord staat het kalf naast haar.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { glide } from './flow.js';
import { ground, mood } from './growth.js';

const WHITE='#fbf3e6', INK='#26222b', PINK='#f0a593', HORN='#4a4038', TAN='#d9c9ae';
/* Kijkt naar +z, poten op y = 0, schoft op 1,45. */
export function cowBody(cell=.03) {
  const c=new Clay(WHITE,.1);
  c.ball([0,.98,-.12],[.35,.4,.74]).ball([0,1.0,.42],[.29,.41,.36]).ball([0,1.11,-.7],[.29,.31,.36])
    .limb([0,1.34,.52],[0,1.35,-.82],.085,.09,{k:.14}).ball([.2,1.33,-.6],[.075,.055,.1],{both:true,k:.09}).ball([.13,1.24,-1.0],[.06,.07,.06],{both:true,k:.07})
    .limb([0,1.13,.62],[0,1.34,1.05],.25,.165,{k:.13}).ball([0,.93,.76],[.06,.2,.2],{k:.12}).ball([0,.84,.52],[.17,.16,.2],{k:.12})
    // Schouder en voorpoot.
    .ball([.2,1.04,.46],[.12,.27,.2],{both:true,k:.09}).limb([.19,.8,.47],[.185,.47,.5],.105,.066,{both:true,k:.07}).ball([.185,.45,.505],[.068,.075,.07],{both:true,k:.04}).limb([.185,.42,.5],[.185,.16,.49],.05,.047,{both:true,k:.04}).ball([.185,.135,.5],[.06,.055,.065],{both:true,k:.03})
    // Dij, hak en achterpoot.
    .ball([.2,.93,-.72],[.135,.32,.27],{both:true,k:.09}).limb([.21,.76,-.72],[.205,.52,-.93],.135,.066,{both:true,k:.07}).ball([.205,.5,-.95],[.05,.07,.066],{both:true,k:.04}).limb([.205,.47,-.94],[.205,.16,-.87],.05,.047,{both:true,k:.04}).ball([.205,.135,-.86],[.06,.055,.065],{both:true,k:.03})
    .ball([.09,.6,-.52],[.12,.13,.19],{both:true,k:.07,c:PINK,edge:.05});
  for (const [x,z] of [[.09,-.42],[.09,-.6]]) c.limb([x,.5,z],[x*1.1,.415,z],.026,.019,{both:true,k:.02,c:PINK});
  c.paint([0,.62,-.5],[.2,.2,.26],PINK,{soft:.4,power:.8});
  const L=[[c.build({ cell,box:[-.55,.05,-1.2,.55,1.56,1.3],shade:.8 })]];
  // Hoeven met een spleet.
  for (const s of [-1,1]) for (const [x,z] of [[.185,.52],[.205,-.84]]) for (const q of [-1,1]) L.push([bake((g,{ box })=>{ const m=box(g,HORN,s*x+q*.029,.05,z,.054,.1,.13,.024); m.rotation.x=0; }),null]);
  return join(L);
}
export const tail=()=>{ const c=new Clay(WHITE,.03); c.tube([[0,0,0],[0,-.1,-.07],[0,-.38,-.085],[0,-.62,-.06]],[.036,.03,.022,.02]).ball([0,-.72,-.06],[.045,.12,.045],{c:INK,k:.03,edge:.04}); return join([[c.build({ cell:.022,box:[-.1,-.9,-.18,.1,.08,.08],shade:.6 })]]); };
// Kop: het draaipunt ligt achter de oren.
export function cowHead(cell=.0165) {
  const c=new Clay(INK,.05);
  c.ball([0,.02,.05],[.135,.145,.15]).limb([0,-.0,.12],[0,-.19,.4],.122,.092,{k:.07}).ball([.075,-.09,.12],[.06,.1,.12],{both:true,k:.06}).ball([0,.145,.0],[.09,.055,.07],{k:.05})
    .ball([0,-.225,.44],[.108,.088,.092],{k:.045,c:PINK,edge:.03}).ball([0,-.275,.4],[.075,.05,.085],{k:.035,c:PINK,edge:.03}).ball([.1,.035,.155],[.045,.045,.05],{both:true,k:.03})
    .ball([.052,-.2,.525],[.02,.016,.022],{both:true,cut:true,k:.014})
    .paint([0,.02,.25],[.055,.3,.3],WHITE,{soft:.28}).paint([0,-.12,.36],[.085,.12,.1],WHITE,{soft:.4});
  const L=[[c.build({ cell,box:[-.24,-.38,-.16,.24,.24,.58],shade:.75 })],[wire([[-.085,-.262,.47],[-.045,-.272,.515],[0,-.268,.532],[.045,-.272,.515],[.085,-.262,.47]],.006,6,20),'#9c5a55']];
  for (const s of [-1,1]) {
    L.push([orb(s*.05,-.2,.522,.013,.011,.008,[0,0,0],10),'#5d2f35'],[orb(s*.127,.035,.178,.028,.034,.034,[0,0,0],18),'#1a1016',{ gloss:1 }],[orb(s*.147,.05,.197,.007,.009,.009,[0,0,0],8),[2.5,2.5,2.5]],[wire([[s*.115,.062,.225],[s*.142,.078,.19],[s*.14,.066,.148]],.007,6,10),INK]);
  }
  return join(L);
}
// Oor: een brede schelp, roze van binnen, met een geel oormerk.
export const ear=tag=>bake((g,{ ball,box })=>{
  ball(g,INK,.16,0,0,.165,.082,.03); ball(g,PINK,.165,-.004,.016,.13,.056,.022);
  if (tag) shine(box(g,'#ffd034',.215,-.085,.034,.105,.125,.014,.02),.4);
});
function calfBody() {
  const c=new Clay(WHITE,.07);
  c.ball([0,.66,-.05],[.17,.185,.36]).ball([0,.68,.2],[.155,.2,.2]).ball([0,.71,-.32],[.155,.17,.19]).limb([0,.76,.27],[0,.92,.47],.125,.09,{k:.08})
    .limb([.1,.6,.23],[.1,.34,.24],.07,.045,{both:true}).ball([.1,.33,.245],[.047,.05,.048],{both:true,k:.03}).limb([.1,.31,.24],[.1,.09,.235],.036,.034,{both:true,k:.03})
    .ball([.1,.62,-.34],[.08,.17,.13],{both:true}).limb([.105,.52,-.34],[.105,.36,-.45],.075,.043,{both:true}).limb([.105,.35,-.45],[.105,.09,-.41],.036,.034,{both:true,k:.03})
    .tube([[0,.78,-.49],[0,.7,-.55],[0,.46,-.55]],[.024,.02,.015],{k:.03}).ball([0,.42,-.55],[.028,.07,.028],{c:INK,k:.02});
  const L=[[c.build({ cell:.021,box:[-.26,.03,-.64,.26,1.04,.62],shade:.8 })]];
  for (const s of [-1,1]) for (const [x,z] of [[.1,.245],[.105,-.4]]) for (const q of [-1,1]) L.push([orb(s*x+q*.018,.035,z,.021,.036,.043,[0,0,0],12),HORN]);
  return join(L);
}
/* Vlekken met een scherpe, grillige rand. spots: middelpunt en straal van elke vlek; signs: rekentekens op de flank, wit op zwart en zwart op wit. */
export function coat(spots,{ grow,signs }={}) {
  const m=matte({ roughness:.72 },grow&&{ key:'buik',uniforms:{ grow },head:'uniform float grow;\n',
    body:`vec3 bq=(transformed-vec3(0.,.86,-.06))/vec3(.62,.5,.56); float bk=exp(-dot(bq,bq)*1.25)*smoothstep(.42,.66,transformed.y);
      transformed.x+=sign(transformed.x)*smoothstep(0.,.2,abs(transformed.x))*.33*grow*bk; transformed.y-=(.24*smoothstep(1.2,.7,transformed.y)-.03)*grow*bk;` }), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{
    base(sh);
    sh.uniforms.spot={ value:spots.map(s=>new THREE.Vector4(...s)) };
    sh.vertexShader='varying vec3 vHide;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHide=position;');
    sh.fragmentShader=`varying vec3 vHide; uniform vec4 spot[${spots.length}];
      float hh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
      float hn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float bar(vec2 p,vec2 b){ vec2 d=abs(p)-b+.012; return length(max(d,0.))+min(max(d.x,d.y),0.)-.012; }\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { vec3 p=vHide; float wob=(hn(p*5.)-.5)*.17+(hn(p*13.)-.5)*.05, d=9.;
        for(int i=0;i<${spots.length};i++){ vec3 q=p-spot[i].xyz; d=min(d,length(q*vec3(.8,1.,.86))-spot[i].w); }
        d+=wob; ${signs?`if(p.x<0.){ float e=min(bar(p.zy-vec2(.36,1.14),vec2(.1,.033)),bar(p.zy-vec2(.36,1.14),vec2(.033,.1)));
          vec2 r=p.zy-vec2(-.46,1.1); r=mat2(.7071,-.7071,.7071,.7071)*r; e=min(e,min(bar(r,vec2(.085,.028)),bar(r,vec2(.028,.085)))); e=min(e,bar(p.zy-vec2(-.04,.98),vec2(.085,.028))); d=max(min(d,e),-max(d,e)); }`:''}
        float w=max(fwidth(d),.004), furry=.93+.14*hn(p*vec3(70.,70.,34.)); float pink=smoothstep(.28,.42,diffuseColor.r-diffuseColor.b);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.018,.026)*(.5+diffuseColor.g*.8),smoothstep(w,-w,d)*(1.-pink))*mix(1.,furry,step(vGloss,.1)); }`);
  };
  m.customProgramCacheKey=()=>['koe',!!grow,!!signs,spots.length].join();
  return m;
}
const bell=signs=>bake((g,{ lathe,box,ball,ring,sign })=>{
  shine(lathe(g,'#d9a441',[[0,.02],[.03,.02],[.05,-.01],[.062,-.09],[.085,-.135],[.078,-.14],[0,-.12]],28),.8); ball(g,'#8c5f1f',0,-.145,0,.022); shine(ring(g,'#d9a441',0,.035,0,.024,.008),.8);
  if (signs) sign(g,'#8c5f1f','÷',0,-.07,.066,.06,.012);
});
const tuft=()=>bake((g,{ mesh })=>{
  for (let i=0;i<7;i++) { const a=i*2.4, r=.05*Math.sqrt(i), h=.13+.09*rnd(i*3), geo=new THREE.ConeGeometry(.014,h,4,1); mesh(g,geo,i%2?'#7cc255':'#5fae4c',Math.sin(a)*r,h/2-.01,Math.cos(a)*r).rotation.set(Math.cos(a)*.3,0,-Math.sin(a)*.3); }
});
const daisy=()=>bake((g,{ mesh,ball,rod })=>{ rod(g,'#5fae4c',[0,0,0],[0,.13,0],.006); for (let i=0;i<7;i++) { const a=i/7*6.283, m=mesh(g,new THREE.SphereGeometry(1,6,4),'#ffffff',Math.sin(a)*.026,.135,Math.cos(a)*.026); m.scale.set(.016,.005,.016); } mesh(g,new THREE.SphereGeometry(.015,8,6),'#ffc93c',0,.138,0); });
const fence=()=>bake((g,{ box })=>{
  for (let i=0;i<9;i++) { const x=(i-4)*1.3; box(g,'#a9764a',x,.42,0,.11,.95,.11,.03).rotation.z=.03*Math.sin(i*3); }
  for (const y of [.36,.7]) for (let i=0;i<8;i++) box(g,'#c08a58',(i-3.5)*1.3,y+.012*Math.sin(i*5+y),.07,1.34,.11,.045,.02);
});
export const BIG=[[.3,1.22,.62,.31],[-.3,1.2,.42,.33],[.1,1.4,-.7,.3],[.34,1.0,-.9,.22],[.3,.72,.12,.13],[-.3,1.14,-.46,.29],[0,1.3,1.05,.3],[-.3,.9,-.9,.24],[0,.8,.86,.2],[.42,.78,-.02,.0]];
const SMALL=[[.12,.8,.2,.15],[-.1,.75,-.1,.17],[.06,.86,-.34,.14],[0,.9,.46,.13],[.15,.62,-.36,.08]];

let shapes;
export function cow(root,kit,item) {
  mood(root,{ sky:1.55,key:2.75,rim:2.2,skyColor:'#eefaff',groundColor:'#7fa35a',keyColor:'#fff1d2',rimColor:'#ffe7b8' });
  shapes??={ body:cowBody(),head:cowHead(),tail:tail(),calf:calfBody() };
  const field=kit.group(root,0,-2.55,0), a=new THREE.Color('#5da850'), b=new THREE.Color('#9ccc5c'), tone=new THREE.Color(), hill=(x,z)=>(.24*noise(x*.35+2,3,z*.35)-.06)*Math.min(1,(x*x+z*z)/14)+.035*Math.max(0,-z-1.5)**1.3;
  ground(field,{ rx:8.5,rz:6.5,fade:.6,height:hill,color:(x,z)=>tone.copy(a).lerp(b,noise(x*.9,1,z*.9)) });
  const lawn=matte(), spread=(i,q)=>{ const w=i*2.399963+q, r=.7+5.6*Math.sqrt(rnd(i*3+q)); return [Math.sin(w)*r*1.15,Math.cos(w)*r*.8]; };
  kit.batch(field,tuft(),lawn,300).update(300,(o,i)=>{ const [x,z]=spread(i,0); o.position.set(x,hill(x,z),z); o.rotation.y=i; o.scale.setScalar(.8+.9*rnd(i*7)); return i%3?'#ffffff':'#e6f7c0'; });
  kit.batch(field,daisy(),lawn,64).update(64,(o,i)=>{ const [x,z]=spread(i,1.3); o.position.set(x,hill(x,z),z); o.rotation.set(.25*Math.sin(i),i,.2); o.scale.setScalar(1.1+.6*rnd(i)); return i%4?'#ffffff':'#ffe27a'; });
  const rails=kit.mesh(field,fence(),lawn,.2,.28,-3.4); rails.rotation.y=.05;
  const puffs=[[-3.6,4.9,-7,.8],[3.4,5.6,-8,.95]].map(([x,y,z,s],i)=>{ const g=kit.group(field,x,y,z); g.scale.setScalar(s); for (const [p,q,r,w] of [[0,.05,0,.62],[-.66,-.1,.12,.42],[.62,-.06,.16,.48],[1.1,-.2,.1,.27],[-1.1,-.2,.1,.24]]) kit.ball(g,'#d6f1f7',p,q,r,w,w*.72,w*.8); kit.solid(g); return [g,x,i]; });

  const grow={ value:.2 }, herd=kit.group(field), mum=kit.group(herd); herd.position.y=.03; mum.scale.setScalar(2.62); mum.rotation.y=.93; mum.position.x=-.5;
  const shade=blot(mum,.62,1.15,'#123c22',.62,.012); shade.position.z=-.1;
  const hide=coat(BIG,{ grow,signs:item.signs }), plain=matte();
  kit.mesh(mum,shapes.body,hide);
  const swish=kit.group(mum,0,1.27,-1.05); kit.mesh(swish,shapes.tail,plain);
  const make=(parent,x,y,z,tags)=>{
    const head=kit.group(parent,x,y,z); kit.mesh(head,shapes.head,plain);
    const ears=[-1,1].map(s=>{ const g=kit.group(head,s*.115,.085,.0); g.rotation.y=s>0?0:Math.PI; const m=kit.mesh(g,ear(tags),matte({ side:THREE.DoubleSide })); if (s<0) m.scale.z=-1; return g; });
    return { head,ears };
  };
  const big=make(mum,0,1.42,1.1,true);
  // Leren halsband met een bel.
  const strap=kit.mesh(mum,new THREE.TorusGeometry(.225,.021,8,40),'#a24a26',0,1.225,.84); strap.scale.set(.93,1.2,1.3); strap.rotation.x=-.42;
  const chime=kit.group(mum,0,.955,.985); kit.mesh(chime,bell(item.signs),plain).scale.setScalar(1.25);
  const kid=kit.group(herd,-.55,.0,2.3); kid.rotation.y=.95; kit.mesh(kid,shapes.calf,coat(SMALL)); blot(kid,.32,.55,'#123c22',.55,.012);
  const small=make(kid,0,.95,.5,false); small.head.scale.setScalar(.72);
  let want=.2, born=0, goal=0, first=true;
  return {
    height:5.5,width:6.7,dir:[.4,1.5,10],look:[.1,-.2,0],halo:'#b8f3e4',
    set(n,real) { want=real?.12:n?1.85*n/(n+330)+.02:.2; goal=real?1:0; },
    update(t,dt) {
      const k=first?1:glide(dt,4.5); first=false;
      grow.value+=(want-grow.value)*k; born+=(goal-born)*k;
      const breath=.02*Math.sin(t*1.5), flick=Math.max(0,Math.sin(t*.7))**30*Math.sin(t*20)*.2;
      mum.scale.set(2.62*(1+breath*.4),2.62,2.62); shade.scale.x=.62+.22*grow.value;
      big.head.rotation.set(.12+.05*Math.sin(t*.6)+.1*born,-.5+.12*Math.sin(t*.37)-.2*born,.03*Math.sin(t*.5),'YXZ');
      small.head.rotation.set(-.05+.05*Math.sin(t*.9),.1+.14*Math.sin(t*.5),.05*Math.sin(t*.7),'YXZ');
      for (const { ears } of [big,small]) ears.forEach((e,i)=>{ e.rotation.z=(i?-.2:-.2)+.07*Math.sin(t*1.1+i)+(i?flick:0); });
      swish.rotation.set(.04+.04*Math.sin(t*1.3),0,.22*Math.sin(t*.95)); chime.rotation.set(-.12+.04*Math.sin(t*1.2),0,.05*Math.sin(t*1.5));
      kid.visible=born>.02; kid.scale.setScalar(Math.max(.01,2.62*born)); kid.position.y=.05*Math.abs(Math.sin(t*2.4))*born;
      for (const [g,x,i] of puffs) g.position.x=x+.35*Math.sin(t*.1+i);
    },
  };
}
