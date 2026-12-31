// Een kleine platenspeler van dichtbij, met een singletje erop. De gok is het aantal toeren per minuut: tot 200 klopt het tempo precies.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { V } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide, tamed } from './flow.js';
import { mood } from './growth.js';
import { tau } from './kit.js';

const R=2.5, LABEL=1.21, HOLE=.54, TOP=.5;       // singletje: 17,5 cm met een gat van 3,8 cm; TOP = bovenkant van de plaat
const MID=[-.62,.1];                             // as van het plateau
const PIVOT=V(3.02,1.02,-1.95), ARM=4.05;        // draaipunt en lengte van de arm
const noise3=`float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n`;

// Notenhout met lange nerven, zijdeglans.
function walnut() {
  const m=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.42});
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    sh.fragmentShader='varying vec3 vP;\n'+noise3+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 q=vec3(vP.x*.33+vP.z*.3,vP.y*2.6,vP.z*2.4); float a=ns(q*1.5), ring=.5+.5*sin((vP.y*5.+a*5.+vP.z*2.)*3.), fine=ns(vec3(vP.x*1.6+vP.z*1.6,vP.y*34.,vP.z*30.));
      diffuseColor.rgb=mix(vec3(.17,.066,.026),vec3(.42,.185,.07),.25+.45*ring*a+.35*a)*(.76+.4*fine);`);
  };
  m.customProgramCacheKey=()=>'noten';
  return m;
}
const slab=(w,d,h,r,bevel)=>{
  const s=new THREE.Shape(), x=w/2-bevel, y=d/2-bevel, q=r-bevel;
  s.moveTo(-x+q,-y); s.lineTo(x-q,-y); s.absarc(x-q,-y+q,q,-Math.PI/2,0); s.lineTo(x,y-q); s.absarc(x-q,y-q,q,0,Math.PI/2);
  s.lineTo(-x+q,y); s.absarc(-x+q,y-q,q,Math.PI/2,Math.PI); s.lineTo(-x,-y+q); s.absarc(-x+q,-y+q,q,Math.PI,Math.PI*1.5);
  return new THREE.ExtrudeGeometry(s,{depth:h-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4,curveSegments:14}).rotateX(-Math.PI/2).translate(0,bevel,0);
};

// Het etiket: één helft crème, zodat je elke omwenteling ziet. Geen leesbare tekst.
function print() {
  const c=document.createElement('canvas'), n=c.width=c.height=512, x=c.getContext('2d'), h=n/2;
  x.fillStyle='#e4502f'; x.fillRect(0,0,n,n);
  x.fillStyle='#fff0d2'; x.fillRect(0,0,n,h);
  x.fillStyle='#f3b13c'; x.fillRect(0,h-17,n,34);
  x.strokeStyle='#fff0d2'; x.lineWidth=5; x.beginPath(); x.arc(h,h,h*.93,0,Math.PI); x.stroke();
  x.strokeStyle='#e4502f'; x.beginPath(); x.arc(h,h,h*.93,Math.PI,tau); x.stroke();
  x.fillStyle='#fff0d2'; for (const [y,w,t] of [[.63,.56,13],[.72,.4,8],[.79,.3,8]]) x.fillRect(h-w*h,h+y*h-t/2,2*w*h,t);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; t.generateMipmaps=true;
  return t;
}

/* Vinyl en etiket in één. De groeven spiegelen het licht als een vlinder, en die blijft staan terwijl de plaat draait.
   smear = hoe ver het etiket tijdens één oogopslag draait; warp = hoe krom de plaat trekt. */
function vinyl(u) {
  const m=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.5});
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,u);
    sh.vertexShader='uniform float warp,roll;varying vec3 vP;varying vec3 vW;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vP=position; float rr=length(position.xz), an=atan(position.z,position.x);
      transformed.y+=warp*rr*rr*.16*cos(2.*an-roll); vW=(modelMatrix*vec4(transformed,1.)).xyz;`);
    sh.fragmentShader=`uniform sampler2D art;uniform float smear,turn;varying vec3 vP;varying vec3 vW;\n`+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float r=length(vP.xz), a=atan(vP.z,vP.x), grit=fract(52.98*fract(.0671*gl_FragCoord.x+.00584*gl_FragCoord.y)), wide=fwidth(r)*.7, paper=1.-smoothstep(${LABEL}-wide,${LABEL}+wide,r); vec3 ink=vec3(0.);
        for(int i=0;i<22;i++){ float b=a-turn+smear*((float(i)+grit)/22.-.5); ink+=textureGrad(art,.5+vec2(cos(b),sin(b))*r/${(2*LABEL).toFixed(3)},vec2(fwidth(r)*.35),vec2(0.)).rgb; }
        float groove=smoothstep(1.42,1.46,r)*(1.-smoothstep(2.38,2.41,r)), line=.5+.5*sin(r*150.);
        vec3 wax=vec3(.0075,.0075,.0105)*(1.+groove*.6*line*(1.-smoothstep(.2,.8,fwidth(r)*30.)));
        diffuseColor.rgb=mix(wax,ink/22.,paper);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.36,.7,paper);')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        vec3 T=normalize(vec3(-vP.z,0.,vP.x)), E=normalize(cameraPosition-vW);
        float s1=dot(T,normalize(E+normalize(vec3(-.55,.75,-.75)))), s2=dot(T,normalize(E+normalize(vec3(.95,.6,.25))));
        float band=.72+.28*sin(r*23.+sin(r*61.)), sheen=groove+.22*(1.-groove);
        totalEmissiveRadiance+=(1.-paper)*sheen*band*(vec3(1.,.86,.68)*pow(1.-s1*s1,110.)*.36+vec3(.55,.68,1.)*pow(1.-s2*s2,150.)*.24);`);
  };
  m.customProgramCacheKey=()=>'vinyl';
  return m;
}
const disc=()=>{
  const p=[[HOLE,-.03],[LABEL,-.035],[R-.05,-.03],[R,.0],[R-.05,.03],[R-.14,.03],[R-.18,.018],[1.42,.018],[1.3,.018],[LABEL+.02,.02],[LABEL,.034],[1,.034],[.8,.034],[HOLE,.034]];
  return new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),128);
};
// Het gele hulpstuk in het grote gat: een ring met drie gebogen armen naar de as.
const adapter=()=>bake((g,{curve,mesh})=>{
  const yellow='#f7bd2b';
  shine(mesh(g,new THREE.TorusGeometry(HOLE-.055,.05,10,56).rotateX(Math.PI/2).scale(1,.8,1),yellow),.4);
  shine(mesh(g,new THREE.TorusGeometry(.14,.05,10,32).rotateX(Math.PI/2).scale(1,.8,1),yellow),.4);
  for (let i=0; i<3; i++) shine(curve(g,yellow,[.14,.27,.39,.5].map((r,j)=>{ const a=i*tau/3+[0,.42,.62,.5][j]; return [Math.cos(a)*r,0,Math.sin(a)*r]; }),.044),.4);
});

function chassis() {
  const metal='#d5d9e2', brass='#d9a94e';
  return bake((g,{disc,lathe,mesh,ball,rod,group})=>{
    shine(mesh(g,slab(8.1,6.6,.13,.5,.05),'#efe6d8'),.25);
    // Plateau: een blinkende rand met een rubberen mat.
    const plate=group(g,MID[0],0,MID[1]);
    shine(lathe(plate,'#c9b899',[[0,.135],[2.78,.135],[2.8,.142],[2.72,.15]],96),.1);
    shine(lathe(plate,metal,[[2.62,.14],[2.66,.18],[2.66,.36],[2.62,.41],[2.55,.42],[2.5,.4]],96),1);
    lathe(plate,'#6b5a55',[[2.52,.4],[2.5,.43],...Array.from({length:20},(_,i)=>[2.44-i*.055,i%2?.43:.405]),[1.3,.43],[0,.43]],96);
    shine(disc(plate,metal,0,.53,0,.075,.26,.075,24),1); shine(ball(plate,metal,0,.66,0,.075,.05,.075),1);
    // Voet van de arm, met de steun waar hij kan rusten.
    const x=PIVOT.x, z=PIVOT.z;
    shine(lathe(g,metal,[[.62,.12],[.62,.2],[.57,.25],[.36,.27],[.33,.31],[.33,.6],[.29,.66],[0,.66]],48).translateX(x).translateZ(z),.9);
    shine(disc(g,'#2a2a34',x,.72,z,.2,.14,.2,32),.6);
    shine(rod(g,metal,[3.34,.12,.6],[3.34,.64,.6],.05),.9);
    shine(mesh(g,new THREE.TorusGeometry(.1,.032,8,20,Math.PI).rotateZ(Math.PI),'#2a2a34').translateX(3.34).translateY(.76).translateZ(.6),.5);
    // Eén effen draaiknop.
    shine(lathe(g,'#2a2a34',[[.42,.13],[.42,.17],[.36,.2],[.34,.46],[.3,.5],[0,.5]],48).translateX(3.18).translateZ(2.42),.5);
    shine(lathe(g,brass,[[.25,.5],[.25,.515],[0,.52]],40).translateX(3.18).translateZ(2.42),1);
  });
}
// De arm ligt langs +z vanaf het draaipunt; het element hangt iets schuin aan het eind.
const tonearm=()=>bake((g,{curve,box,disc,rod,group,ball})=>{
  const metal='#e6e9f0', dark='#26262f';
  shine(curve(g,metal,[[0,0,.1],[0,0,1.2],[.03,0,2.4],[-.03,0,3.1],[-.17,-.02,3.55]],.062),1);
  shine(rod(g,metal,[0,0,.1],[0,0,-.55],.05),1);
  const w=disc(g,metal,0,0,-.72,.24,.4,.24,36); w.rotation.x=Math.PI/2; shine(w,1);
  const w2=disc(g,dark,0,0,-.49,.245,.07,.245,36); w2.rotation.x=Math.PI/2; shine(w2,.6);
  shine(box(g,dark,0,0,.02,.3,.26,.34,.06),.6);
  const head=group(g,-.17,-.03,3.52); head.rotation.y=-.4;
  shine(box(head,dark,0,0,.33,.32,.075,.66,.03),.7);
  shine(box(head,'#e4502f',0,-.1,.4,.22,.17,.4,.03),.5);
  shine(rod(head,metal,[0,-.17,.5],[0,-.31,.56],.014),1);
  shine(curve(head,metal,[[.14,.02,.4],[.3,.03,.44],[.42,.09,.47]],.022),1); ball(head,metal,.42,.09,.47,.028);
});

let shapes;
export function single(root,kit) {
  shapes ??= { chassis:chassis(), arm:tonearm(), adapter:adapter(), disc:disc(), art:print() };
  const { group,mesh,box }=kit;
  mood(root,{sky:1.25,key:2.5,rim:1.7,skyColor:'#ffe9d2',groundColor:'#6a4a63',keyColor:'#ffe6c2',rimColor:'#ffb98a',from:[-5,8,3]});
  const all=group(root), body=group(all), wood=walnut(), paint=matte({roughness:.6});
  mesh(body,slab(8.7,7.2,1.35,.62,.09),wood,0,-1.4,0);
  mesh(body,shapes.chassis,paint,0,-.06,0);
  for (const x of [-3.5,3.5]) for (const z of [-2.7,2.7]) box(body,'#1d1a22',x,-1.5,z,.7,.26,.7,.08);
  blot(all,5.6,4.6,'#12051a',.62,-1.62);
  for (const [x,z,r,a] of [[MID[0]+.12,MID[1]+.14,3.25,.55],[PIVOT.x+.1,PIVOT.z+.1,.95,.5],[3.26,2.5,.72,.55]]) blot(body,r,r,'#3a1a10',a,.075).position.set(x,.075,z);
  const shade=blot(body,1,1,'#120a18',.6,.38); shade.position.set(MID[0],.385,MID[1]);
  const u={art:{value:shapes.art},smear:{value:0},turn:{value:0},warp:{value:0},roll:{value:0}};
  const tilt=group(body,MID[0],0,MID[1]), record=mesh(tilt,shapes.disc,vinyl(u));
  record.frustumCulled=false;
  const clip=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,transparent:true}), hub=mesh(tilt,shapes.adapter,clip,0,.0,0);
  const haze=mesh(tilt,new THREE.RingGeometry(.09,HOLE,48).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:'#c9952c',roughness:.6,transparent:true,depthWrite:false}),0,-.005,0);
  const arm=group(body,PIVOT.x,PIVOT.y-.2,PIVOT.z), swing=group(arm); mesh(swing,shapes.arm,paint);
  swing.rotation.order='YXZ';
  const drop=blot(body,.16,.5,'#0a0510',.5,TOP+.03);
  const REST=.065, ON=-.485, OFF=.2;               // stand van de arm: in de steun, op de plaat, weggeslingerd
  let want=0, pace=0, wild=0, yaw=REST, angle=.5;
  return {
    width:9.6,height:8.2,dir:[.55,8.2,6.9],look:[-.08,-.12,.1],halo:'#ffb27a',
    set(n) { want=n; },
    update(t,dt) {
      const k=glide(dt,4);
      const rpm=want?tamed(want,200,680):0, s=want?Math.log10(want):0;
      pace+=(rpm-pace)*k; wild+=(s-wild)*k;
      angle=(angle+pace/60*tau*dt)%tau;
      // Hoe harder, hoe onrustiger: het loopt vanaf de eerste toer geleidelijk op, zonder grens bij een bepaald getal.
      const shake=smooth(.6,5.6,wild), gone=smooth(2.9,3.8,wild), beat=t*(5+6*shake);
      // De plaat komt pas los als de arm eraf is, en zakt eerst voor de arm terugkomt.
      const lift=smooth(3.3,6.1,wild)*smooth(-.38,-.12,yaw);
      u.smear.value=Math.min(tau,pace/60*tau*.055); u.turn.value=angle;
      u.warp.value=.03*shake+.17*lift; u.roll.value=beat*1.3;
      const lean=.045*shake+.19*lift;
      tilt.rotation.set(lean*Math.sin(beat),0,lean*Math.cos(beat));
      const up=TOP-.03+R*lean*.72+.35*shake*shake+1.02*lift+.06*lift*Math.sin(t*3.1);
      tilt.position.y=up;
      hub.rotation.y=-angle; const soft=smooth(.7,2.6,u.smear.value);
      clip.opacity=1-soft; hub.visible=soft<.99; haze.material.opacity=.62*soft; haze.visible=soft>.01;
      shade.scale.set(R*(1.08+.16*lift),1,R*(1.08+.16*lift)); shade.material.opacity=.7-.3*lift;
      // De arm volgt de plaat, huppelt mee en wordt ten slotte opzij geslingerd.
      const on=want?ON+(OFF-ON)*gone:REST; yaw+=(on-yaw)*glide(dt,3.4);
      const hop=shake*(.16*Math.abs(Math.sin(beat*.8))+.05*Math.abs(Math.sin(beat*2.1))), over=smooth(REST-.1,ON+.05,yaw);
      const high=want?.075+hop+.22*gone+.1*shake:.085;
      swing.rotation.set(-high+.075,yaw,.25*gone*Math.sin(beat*.6));
      drop.position.set(PIVOT.x+Math.sin(yaw)*ARM,TOP+.03,PIVOT.z+Math.cos(yaw)*ARM); drop.rotation.y=yaw; drop.material.opacity=.5*over*(1-gone)/(1+hop*9);
      // Ook de kast trilt mee.
      body.position.set(.035*shake*shake*Math.sin(t*31),.02*shake*shake*Math.sin(t*37),0); body.rotation.z=.006*shake*shake*Math.sin(t*23);
    },
  };
}
