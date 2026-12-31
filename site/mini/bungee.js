/* Een bungeespringer valt achterover van een hoge toren, 's nachts boven de stad. De camera hangt naast hem.
   Hoe dieper de sprong, hoe hoger de toren en hoe verder de stad onder hem ligt; dat loopt door tot boven de wolken. */
import * as THREE from 'three';
import { Clay, join, wire } from '../clay.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { glowTexture } from '../models.js';
import { mood } from './growth.js';
import { Body, frame, noise } from './anatomy.js';
import { person } from './tailor.js';

const LOW=2.6, DEEP=620, SHAFT=1000, IDLE=70, BLOCK=46, BASE=[-21,-15];
const POSE={
  P:frame([0,.975,-.02],[0,1,.1],[0,-.1,1]), T:frame([0,1.28,-.03],[0,1,-.14],[0,.14,1]), H:[0,1.665,.0], look:[0,1,.1], face:[0,-.1,1],
  legs:[{ knee:[.12,.53,.17],ankle:[.075,.13,.02],front:[.1,0,1],toes:[.12,-.5,1] },{ knee:[-.13,.55,.2],ankle:[-.075,.13,.05],front:[-.1,0,1],toes:[-.12,-.5,1] }],
  arms:[{ elbow:[.42,1.5,.1],wrist:[.62,1.66,.22],front:[0,.2,1],down:[.7,.6,.35],palm:[-.1,-.3,1],hand:{ curl:[.12,.1,.14,.2],thumb:[.1,.8],spread:.22 } },
    { elbow:[-.45,1.4,.08],wrist:[-.68,1.48,.21],front:[0,.2,1],down:[-.9,.35,.35],palm:[.1,-.3,1],hand:{ curl:[.1,.12,.16,.2],thumb:[.1,.8],spread:.22 } }],
};
function jumper() {
  const p=person({ pose:POSE,kind:'sweater',coat:'#ff7a45',pants:'#4d79b8',shoes:'#f7f2e8',sole:'#e4573d',skin:'#d99a74',hair:'#4b2a1c',style:'crop',rough:1.25,smile:2.2 }), M=p.at.matrix(), L=[...p.body];
  // Haar dat omhoog waait en een open lach.
  const h=new Clay('#4b2a1c',.03); h.ball([0,.05,-.02],[.081,.082,.094]); for (let i=0;i<24;i++) { const a=i*2.4, r=.02+.055*Math.sqrt(i/24), x=Math.sin(a)*r, z=-.012+Math.cos(a)*r; h.limb([x,.1,z],[x*1.5+.012*rnd(i),.155+.035*rnd(i*3),z*1.35+.055],.018,.005,{ k:.02 }); } h.ball([0,-.02,.095],[.072,.087,.08],{ cut:true,k:.008 }).ball([0,-.12,-.03],[.11,.07,.13],{ cut:true,k:.012 });
  const mouth=new Clay('#7a2430',.004); mouth.ball([0,-.0665,.0865],[.0215,.0135,.0085]).ball([0,-.0605,.091],[.0165,.0042,.0065],{ c:'#fffaf0' });
  for (const [g,c,x] of [...p.head.slice(0,-1),[h.build({ cell:.0085,box:[-.13,-.12,-.17,.14,.23,.17],shade:.7 }),null],[mouth.build({ cell:.0036,box:[-.03,-.09,.07,.03,-.045,.105],shade:.2 }),null]]) L.push([g.applyMatrix4(M),c,x]);
  // Brede banden om de enkels, met een lus voor het koord.
  for (const s of [-1,1]) L.push([new THREE.CylinderGeometry(.062,.054,.11,20).translate(s*.078,.235,s>0?.045:.075),'#23263f'],[new THREE.CylinderGeometry(.064,.058,.022,20).translate(s*.078,.235,s>0?.045:.075),'#ffd23f']);
  L.push([wire([[-.09,.235,.13],[-.03,.235,.19],[.03,.235,.18],[.09,.235,.1]],.017,8,18),'#23263f']);
  return join(L);
}
const RIPPLE=`float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;

let shapes;
export function bungee(root,kit) {
  mood(root,{ sky:.95,key:2.2,rim:2.6,skyColor:'#b8c4ff',groundColor:'#ffb36b',keyColor:'#fff0dc',rimColor:'#7fb0ff',from:[-3,9,5] });
  shapes??={ man:jumper() };
  const { group,mesh,batch,flat }=kit, scene=root.parent, city=group(root);
  // De stad ligt verder weg dan de gewone kijkafstand.
  scene.fog=new THREE.Fog(scene.background,130,620); scene.onBeforeRender=(r,s,cam)=>{ if (cam.far<3200) { cam.far=3200; cam.updateProjectionMatrix(); } };

  /* ---------- gebouwen met verlichte ramen ---------- */
  const list=[]; for (let i=-13;i<=13;i++) for (let j=-1;j<=19;j++) {
    const cx=i*BLOCK, cz=-j*BLOCK, far=Math.hypot(cx,cz), park=(i*7+j*13)%11===0; if (far<BLOCK*.9||park) continue;
    const n=1+Math.floor(3.4*rnd(i*31+j*7)), size=(BLOCK-13), cut=n>1;
    for (let k=0;k<(n>2?4:n);k++) { const q=i*131+j*17+k*5, w=cut?size/2-1.5:size-3, d=n>2?size/2-1.5:size-3, x=cx+(cut?(k%2?1:-1)*size/4:0), z=cz+(n>2?(k>1?1:-1)*size/4:0), tall=(9+(far<95?13:22+68*Math.max(0,1-far/520))*rnd(q)**(far<95?1:1.7)); list.push([x,z,w,d,tall,q]); }
  }
  const wall=new THREE.MeshStandardMaterial({ roughness:.8 });
  wall.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vAt,vSide; varying float vSeed;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vAt=(position+vec3(.5,0.,.5))*size; vSide=normal; vSeed=instanceMatrix[3].x*.37+instanceMatrix[3].z*.73;');
    sh.fragmentShader=`varying vec3 vAt,vSide; varying float vSeed; ${RIPPLE}\n`+sh.fragmentShader.replace('#include <emissivemap_fragment>',`
      if (abs(vSide.y)<.5) { vec2 p=vec2(abs(vSide.x)>.5?vAt.z:vAt.x,vAt.y)/vec2(2.7,3.3), id=floor(p), f=abs(fract(p)-.5), e=fwidth(p)*.8; float near=clamp(1.3-max(e.x,e.y)*1.6,0.,1.);
        float pane=(1.-smoothstep(.3-e.x,.3+e.x,f.x))*(1.-smoothstep(.3-e.y,.3+e.y,f.y)), r=h2(id*vec2(1.3,1.7)+floor(vSeed*7.)+vSide.xz*5.), on=step(.56,r); vec3 warm=mix(vec3(1.,.66,.28),vec3(1.,.86,.6),fract(r*17.)); if (fract(r*31.)>.86) warm=vec3(.5,.78,1.);
        totalEmissiveRadiance+=mix(vec3(.13,.1,.075),warm*on*pane*.95,near); diffuseColor.rgb*=mix(.8,1.-.45*pane,near); totalEmissiveRadiance+=vec3(1.,.55,.2)*.16*exp(-vAt.y*.16); }
      else { vec2 g=abs(fract(vAt.xz/9.)-.5); diffuseColor.rgb*=.75+.12*step(.46,max(g.x,g.y)); }`);
  };
  const tones=['#333d78','#2b356c','#454a80','#51466f','#283468'];
  batch(city,new THREE.BoxGeometry(1,1,1).translate(0,.5,0),wall,list.length).update(list.length,(o,i)=>{ const [x,z,w,d,h,q]=list[i]; o.position.set(x,0,z); o.scale.set(w,h,d); return tones[Math.abs(q)%5]; });
  // Dakopbouwen, zodat de daken van bovenaf niet kaal zijn.
  batch(city,new THREE.BoxGeometry(1,1,1),matte({ vertexColors:false,color:'#465193' }),list.length).update(list.length,(o,i)=>{ const [x,z,w,d,h,q]=list[i]; o.position.set(x+(rnd(q)-.5)*w*.35,h+1,z+(rnd(q+3)-.5)*d*.35); o.scale.set(w*.28,2.4,d*.32); });

  /* ---------- straten, plein en vijver ---------- */
  const land=new THREE.ShaderMaterial({ fog:true,uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{ clock:{ value:0 },dip:{ value:0 } }]),
    vertexShader:'#include <fog_pars_vertex>\nvarying vec2 w; void main(){ w=position.xz; vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader:`#include <fog_pars_fragment>
      varying vec2 w; uniform float clock,dip; ${RIPPLE}
      void main(){
        float B=${BLOCK.toFixed(1)}; vec2 g=abs(fract(w/B)-.5)*B, q=mod(w,B)-B*.5; float road=min(g.x,g.y); vec2 blockId=floor(w/B+.5);
        vec2 s=B*.5-abs(mod(w+B*.5,B)-B*.5); vec2 mid=abs(mod(w,B)-B*.5); float way=min(mid.x,mid.y), soft=fwidth(way)*1.2+.01;
        vec3 c=mix(vec3(.085,.09,.2),vec3(.055,.06,.145),n2(w*.12));
        float lane=1.-smoothstep(5.-soft,5.+soft,way); c=mix(c,vec3(.13,.115,.17),lane);
        vec2 along=mid.x<mid.y?w.yx:w; float lamp=pow(max(0.,1.-length(vec2(mod(along.x,13.)-6.5,way-5.6))/8.),2.); c+=vec3(1.,.6,.24)*lamp*.75*(1.-smoothstep(9.,13.,way));
        c+=vec3(.9,.85,.75)*(1.-smoothstep(.12,.12+soft,way))*step(.5,fract(along.x/6.))*.35*lane;
        float id=mod(blockId.x*7.-blockId.y*13.,11.); if (abs(id)<.5&&way>6.) { float t=n2(w*.32); c=mix(vec3(.05,.13,.12),vec3(.1,.27,.17),t); }
        // Plein met een ronde, verlichte vijver recht onder de springer.
        vec2 o=w-vec2(0.,-4.); float r=length(o), edge=fwidth(r)+.02; float plaza=1.-smoothstep(30.,30.+edge*2.,r); float tile=.5+.5*sin(r*2.1)*smoothstep(.0,.3,1.-edge); c=mix(c,mix(vec3(.3,.26,.36),vec3(.4,.34,.42),tile*.6)+vec3(1.,.6,.25)*.13*exp(-abs(r-24.)*.3),plaza);
        c=mix(c,vec3(.85,.8,.78),(1.-smoothstep(17.2,17.2+edge,r)));
        float wave=n2(o*.9+clock*.35)*.4+n2(o*2.3-clock*.5)*.35+n2(o*6.1+clock*.8)*.25; vec3 pool=mix(vec3(.02,.3,.42),vec3(.12,.72,.76),smoothstep(.2,.85,wave)*.75+.25*exp(-abs(r-15.5)*.6)); pool+=vec3(.75,1.,1.)*smoothstep(.70,.86,n2(o*vec2(3.1,7.)+wave*3.+clock*.4)*.55+wave*.45)*.34;
        float t=length(w-vec2(0.,-.3)); pool+=dip*vec3(.4,.7,.75)*pow(.5+.5*sin(t*4.2-clock*3.),3.)*exp(-t*.5)*.8;
        c=mix(c,pool,1.-smoothstep(16.2,16.2+edge,r));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  const floor=mesh(city,new THREE.PlaneGeometry(2600,2000).rotateX(-Math.PI/2),land,0,0,-400); floor.geometry.translate(0,0,-400); floor.position.z=0;
  // Autolichten op de lanen.
  const cars=batch(city,new THREE.BoxGeometry(1.7,.9,4.2),flat('#ffffff'),150), lot=Array.from({ length:150 },(_,i)=>({ lane:Math.floor(rnd(i*3)*17)-8,cross:i%3===0,at:rnd(i*7),v:(6+7*rnd(i*5)),way:i%2?1:-1 }));

  /* ---------- de toren ---------- */
  const tower=group(city,BASE[0],0,BASE[1]), shaft=new THREE.MeshStandardMaterial({ color:'#8f9ad8',roughness:.6 }), base={ value:0 };
  shaft.onBeforeCompile=sh=>{ sh.uniforms.base=base; sh.vertexShader='varying vec3 vAt; uniform float base;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position; vAt.y+=base;'); sh.fragmentShader='varying vec3 vAt;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`{ float a=atan(vAt.x,vAt.z)/6.2832*12., y=vAt.y/9., fy=fwidth(y); float rib=smoothstep(.36,.42,abs(fract(a)-.5)), band=1.-smoothstep(.06,.06+fy,abs(fract(y)-.5)); vec2 p=vec2(fract(a*2.)-.5,fract(vAt.y/3.)-.5); float pane=step(abs(p.x),.28)*step(abs(p.y),.24)*(1.-rib)*step(.45,fract(sin(dot(floor(vec2(a*2.,vAt.y/3.)),vec2(12.9,78.2)))*43758.5)); diffuseColor.rgb*=mix(.62,1.25,rib); totalEmissiveRadiance+=vec3(1.,.75,.4)*pane*.75+vec3(.45,.75,1.)*band*.9; }`); };
  mesh(tower,new THREE.LatheGeometry([[5.8,0],[5.8,SHAFT-14],[8.5,SHAFT-7],[9,SHAFT]].map(p=>new THREE.Vector2(...p)),48),shaft);

  // Dunne wolken boven de stad; pas bij heel diepe sprongen kijkt hij erop neer.
  const puffs=Array.from({ length:22 },(_,i)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#8fa2ea',transparent:true,opacity:0,depthWrite:false,fog:false })); s.position.set((rnd(i*3+1)*2-1)*330,330+80*rnd(i*7),130-560*rnd(i*5+2)); s.scale.set(110+90*rnd(i*9),60+40*rnd(i*4),1); city.add(s); return s; });

  /* ---------- de springer en het koord ---------- */
  const fall=group(root), man=mesh(fall,shapes.man,matte({ roughness:.72 }),0,-1.0,0), pivot=group(root); pivot.add(fall); fall.rotation.set(-1.02,0,0); pivot.rotation.set(0,-.55,0);
  const rope=mesh(root,new THREE.BufferGeometry(),matte({ vertexColors:false,color:'#ffd23f',roughness:.55 })), ankle=V(), pts=Array.from({ length:7 },()=>V()), line=new THREE.CatmullRomCurve3(pts,false,'catmullrom',.6);
  function cord(t,n) {
    root.updateWorldMatrix(true,true); ankle.set(0,-.765,.17).applyMatrix4(fall.matrixWorld); root.worldToLocal(ankle); const w=.12*Math.sin(t*1.3), slack=.55+.5*Math.min(1,n/60);
    pts[0].copy(ankle); pts[1].set(ankle.x-.25,ankle.y-.12,ankle.z+.35); pts[2].set(ankle.x-1.0*slack-.1,ankle.y-.25+w*.4,ankle.z+.35); pts[3].set(ankle.x-1.75*slack-.1,ankle.y+.35+w,ankle.z-.25); pts[4].set(ankle.x-1.35*slack-.35,ankle.y+1.5,ankle.z-.55+w); pts[5].set(ankle.x-1.5,ankle.y+3.4,ankle.z-.3); pts[6].set(ankle.x-2.3,ankle.y+9,ankle.z-.2);
    rope.geometry.dispose(); rope.geometry=new THREE.TubeGeometry(line,90,.034,8);
  }
  let want=IDLE, now=IDLE, first=true, glow;
  const height=n=>LOW+DEEP*(1-Math.exp(-n/DEEP));
  return {
    height:4.0,width:3.55,dir:[.25,1.25,1],look:[-.1,-.02,-.05],halo:'#5f6cff',
    set(n) { want=n||IDLE; },
    update(t,dt) {
      glow??=scene.children.find(o=>o.isSprite); if (glow) glow.visible=false;
      now+=(want-now)*(first?1:glide(dt,3.4)); if (Math.abs(want-now)<.05) now=want; first=false;
      const h=height(now)+.12*Math.sin(t*.9); city.position.y=-h; tower.position.y=h+34-SHAFT; base.value=tower.position.y; scene.fog.near=Math.max(130,h*.8); scene.fog.far=Math.max(620,h*2.7); for (const s of puffs) s.material.opacity=.42*smooth(25,140,h-s.position.y); land.uniforms.clock.value=t; land.uniforms.dip.value=Math.max(0,1-(h-LOW)/5);
      pivot.rotation.y=-.55+.1*Math.sin(t*.5); fall.rotation.x=-1.02+.05*Math.sin(t*.8); fall.rotation.z=.05*Math.sin(t*.63); cord(t,now);
      cars.update(150,(o,i)=>{ const c=lot[i], span=780, p=((c.at*span+t*c.v*c.way)%span+span)%span, x=(c.lane+.5)*BLOCK+c.way*2.4; if (c.cross) { o.position.set(p-span/2,.6,-(c.lane+8.5)*BLOCK-c.way*2.4); o.rotation.y=Math.PI/2; } else o.position.set(x,.6,60-p); if (Math.hypot(o.position.x,o.position.z+4)<33) o.scale.setScalar(.001); return c.way>0!==c.cross?'#ff5a48':'#fff3cf'; });
    },
  };
}
