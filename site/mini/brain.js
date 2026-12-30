// Hersenen als een zachte sculptuur. Elk lichtpuntje is één miljard zenuwcellen.
import * as THREE from 'three';
import { Clay, join } from '../clay.js';
import { matte, blot } from '../studio.js';
import { glowTexture } from '../models.js';
import { rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { mood } from './growth.js';
import { glide, tamed } from './flow.js';

const PINK='#f2a79c', LIGHT='#ffd0bd', ROSE='#d9727c', MOST=2600;
// Windingen: een som van golven met dezelfde lengte geeft kronkelende plooien van gelijke breedte. De videokaart rekent dezelfde som per beeldpunt uit.
const WAVES=16, FINE=25, DEEP=.036, GROOVE=.44;
const waves=Array.from({ length:WAVES },(_,i)=>{ const y=1-2*(i+.5)/WAVES, r=Math.sqrt(1-y*y), a=i*2.399963; return [Math.sin(a)*r*FINE,y*FINE,Math.cos(a)*r*FINE,rnd(i*7+3)*6.283]; });
const field=(x,y,z)=>waves.reduce((s,[a,b,c,d])=>s+Math.cos(a*x+b*y+c*z+d),0)/Math.sqrt(WAVES/2);
const crease=(x,y,z)=>Math.exp(-((field(x,y,z)/GROOVE)**2));
const reach=(x,y,z)=>smooth(-.5,-.36,y+.22*smooth(0,-.6,z)*-1);
function sculpt() {
  const c=new Clay(PINK,.07);
  c.ball([.31,.12,.05],[.36,.54,.86],{both:true,k:.05}).ball([.32,.06,.55],[.32,.4,.44],{both:true}).ball([.32,.1,-.52],[.33,.42,.46],{both:true})
    .ball([.46,-.27,.22],[.23,.21,.55],{both:true,k:.05,rot:[-.2,.1,0]}).ball([.4,.24,.0],[.33,.42,.64],{both:true})
    // Diepe gleuf tussen de helften en langs de slaapkwab.
    .slab([0,.6,0],[.016,.86,2.4],.008,{cut:true,k:.045}).tube([[.7,-.16,.62],[.8,-.02,.2],[.78,.12,-.18]],[.02,.026,.012],{cut:true,k:.06}).tube([[-.7,-.16,.62],[-.8,-.02,.2],[-.78,.12,-.18]],[.02,.026,.012],{cut:true,k:.06});
  for (let i=0;i<9;i++) { const y=.52-.1*i; c.paint([(i%3-1)*.4,y,.5-.14*i],[.4,.18,.36],LIGHT,{soft:1,power:.42}); }
  const top=c.build({ cell:.034,box:[-.92,-.6,-1.12,.92,.78,1.12],shade:.95 });
  const p=top.attributes.position, n=top.attributes.normal, mask=new Float32Array(p.count);
  for (let i=0;i<p.count;i++) { const at=[p.getX(i),p.getY(i),p.getZ(i)], k=mask[i]=reach(...at), d=-DEEP*.75*crease(...at)*k; p.setXYZ(i,at[0]+n.getX(i)*d,at[1]+n.getY(i)*d,at[2]+n.getZ(i)*d); }
  // Kleine hersenen met fijne ribbels en de hersenstam.
  const d=new Clay(ROSE,.06);
  d.ball([.2,-.46,-.56],[.32,.22,.3],{both:true}).ball([0,-.47,-.54],[.14,.17,.25]).rough((x,y,z)=>.5*.034*(Math.abs(Math.sin((y+.18*Math.abs(x)+.05*z)*44))-.6));
  const s=new Clay('#ecb39c',.06); s.tube([[0,-.3,-.12],[0,-.55,-.2],[0,-.86,-.3],[0,-1.05,-.34]],[.17,.17,.12,.1]).ball([0,-.5,-.12],[.18,.14,.15]);
  return [top,join([[d.build({ cell:.026,box:[-.58,-.74,-.92,.58,-.18,-.2],shade:.9 })],[s.build({ cell:.036,box:[-.26,-1.2,-.5,.26,-.2,.12],shade:.8 })]])];
}
function cortex() {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.52,emissive:'#ff9a6b',emissiveIntensity:0 });
  m.onBeforeCompile=sh=>{
    sh.uniforms.wave={ value:waves.map(w=>new THREE.Vector4(...w)) };
    sh.vertexShader='varying vec3 vRaw,vOut;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRaw=position; vOut=normal;');
    sh.fragmentShader=`varying vec3 vRaw,vOut; uniform vec4 wave[${WAVES}]; uniform mat3 normalMatrix; float gFold;\n`+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float ff=0.; vec3 fg=vec3(0.); for(int i=0;i<${WAVES};i++){ float a=dot(wave[i].xyz,vRaw)+wave[i].w; ff+=cos(a); fg-=sin(a)*wave[i].xyz; }
        float nn=${(1/Math.sqrt(WAVES/2)).toFixed(4)}; ff*=nn; fg*=nn; float keep=smoothstep(-.5,-.36,vRaw.y-.22*smoothstep(0.,-.6,vRaw.z));
        gFold=exp(-ff*ff/${(GROOVE*GROOVE).toFixed(4)})*keep; vec3 slope=${(DEEP*2/GROOVE/GROOVE).toFixed(4)}*ff*gFold*fg;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.5,.24,.32),gFold*gFold*.92); diffuseColor.rgb*=1.+.1*(1.-gFold);`)
      .replace('#include <normal_fragment_maps>',`vec3 up=normalize(vOut); slope-=up*dot(slope,up); normal=normalize(normalMatrix*(up-slope*.9));`);
  };
  m.customProgramCacheKey=()=>'cortex';
  return m;
}
let model, seeds;
export function brain(root,kit) {
  mood(root,{ sky:1.25,key:2.75,rim:3.1,skyColor:'#ffe6f0',groundColor:'#8b4fae',keyColor:'#fff0dd',rimColor:'#c79bff' });
  model??=sculpt();
  if (!seeds) {
    // Vaste plekken, verspreid over de huid; de windingen, niet de gleuven.
    const p=model[0].attributes.position, n=model[0].attributes.normal, list=[];
    for (let i=0;list.length<MOST&&i<40000;i++) {
      const k=Math.floor(rnd(i*1.37+5)*p.count), y=p.getY(k);
      if (y<-.4||list.length<700&&p.getX(k)<.12||n.getX(k)<(list.length<60?.72:list.length<700?.2:-2)||list.length<60&&y<-.2||list.length<8&&Math.abs(p.getZ(k)-.1)>.5||crease(p.getX(k),y,p.getZ(k))>.35) continue; // de eerste aan de kant die je ziet
      const need=list.length<100?.105:list.length<420?.05:0, at=[p.getX(k),y,p.getZ(k)];
      if (need&&list.some(q=>Math.hypot(q[0]-at[0],q[1]-at[1],q[2]-at[2])<need)) continue;
      list.push([...at,n.getX(k),n.getY(k),n.getZ(k)]);
    }
    seeds=list;
  }
  const all=kit.group(root), turn=kit.group(all,0,.18,0), sculpture=kit.group(turn,0,0,.32); all.scale.setScalar(3.05);
  const skin=cortex(); kit.mesh(sculpture,model[0],skin); kit.mesh(sculpture,model[1],matte({ roughness:.55 }));
  // Museumvoet van messing en donker hout.
  const foot=kit.group(all,0,-1.24,0);
  const brass=kit.gloss('#d9a441',70); kit.disc(foot,'#43205f',0,0,0,.5,.1,.48,48); kit.mesh(foot,new THREE.TorusGeometry(.485,.012,8,60).rotateX(Math.PI/2),brass,0,.05,0); kit.lathe(foot,brass,[[.15,.05],[.13,.08],[.05,.12],[.036,.2],[.036,.36],[.085,.42],[.07,.44],[0,.44]],28);
  blot(foot,.95,.7,'#1b0530',.7,-.05).position.z=0;
  const pos=[], ids=[]; for (const [i,[x,y,z,a,b,c]] of seeds.entries()) { pos.push(x+a*.045,y+b*.045,z+c*.045); ids.push(i); }
  const cloud=new THREE.BufferGeometry(); cloud.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); cloud.setAttribute('aId',new THREE.Float32BufferAttribute(ids,1));
  const time={ value:0 }, layer=(size,color,opacity,add)=>{
    const m=new THREE.PointsMaterial({ map:glowTexture(),size,color,opacity,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending });
    m.onBeforeCompile=sh=>{ sh.uniforms.time=time; sh.vertexShader='attribute float aId; uniform float time; varying float vLit;\n'+sh.vertexShader.replace('gl_PointSize = size;','float w=sin(time*(.7+fract(aId*.37)*1.3)+aId*2.4); vLit=.74+.26*w; gl_PointSize=size*(.9+.2*w);'); sh.fragmentShader='varying float vLit;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=vLit;\n#include <opaque_fragment>'); };
    const q=new THREE.Points(cloud,m); q.frustumCulled=false; q.renderOrder=3; sculpture.add(q); return q;
  };
  const halo=layer(1.15,'#ffa23d',.85,true), core=layer(.36,'#fffbe0',1,false);
  let want=0, now=0, lit=0, first=true;
  return {
    height:7.9,width:7.1,dir:[10,2.6,2.6],look:[0,-.3,.75],halo:'#e7a0ff',
    set(n) { want=n?tamed(n,900,MOST):0; if (!n) now=0; },
    update(t,dt) {
      const k=first?1:glide(dt,7); first=false; now+=(want-now)*k; if (Math.abs(want-now)<.5) now=want;
      const count=Math.min(seeds.length,Math.round(now)), size=(1+1.1/(1+count/14))/(1+count/700)**.45;
      cloud.setDrawRange(0,count); halo.visible=core.visible=count>0;
      halo.material.size=.95*size; core.material.size=.6*size; time.value=t;
      skin.emissiveIntensity=.3*count/(count+900); lit+=((want?1:0)-lit)*k; skin.color.setRGB(1-.42*lit,1-.5*lit,1-.42*lit); // bij licht gaat de zaal iets donkerder
      turn.rotation.y=-.12+.34*Math.sin(t*.21); turn.position.y=.18+.012*Math.sin(t*.8);
    },
  };
}
