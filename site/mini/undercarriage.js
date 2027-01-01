// Het grootste passagiersvliegtuig komt laag over, met de wielen uit. Er hangen er precies zoveel onder als de gok, op ware verhouding met de romp.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { jumbo } from './superjumbo.js';

const M=1/6.4, R=.74, MOST=560, DOWN=-6.9; // straal van een wiel en laagste punt, in meters
const wheel=()=>bake((g,{ lathe,disc,ball })=>{
  const tyre=lathe(g,'#23252e',[[.4,-.26],[.6,-.27],[.7,-.22],[R,-.11],[R,.11],[.7,.22],[.6,.27],[.4,.26]],26); tyre.rotation.x=Math.PI/2;
  for (const z of [-.09,.09]) { const m=lathe(g,'#14151b',[[R+.002,z-.012],[R+.006,z],[R+.002,z+.012]],26); m.rotation.x=Math.PI/2; }
  for (const s of [-1,1]) { const hub=shine(disc(g,'#c3cad6',0,0,s*.17,.41,.06,.36,22),.6); hub.rotation.x=s*Math.PI/2; ball(g,'#8f98a8',0,0,s*.22,.12,.12,.06); for (let i=0; i<7; i++) { const a=i/7*tau; ball(g,'#4a5060',Math.sin(a)*.24,Math.cos(a)*.24,s*.205,.05,.05,.02); } }
});
const strut=()=>bake((g,{ rod,box,ball })=>{ // van y = 0 (as) tot y = 1
  shine(rod(g,'#d5dbe6',[0,0,0],[0,.55,0],.13),.7); shine(rod(g,'#eef1f6',[0,.45,0],[0,1,0],.2),.4); shine(rod(g,'#aab3c2',[.12,.2,0],[.75,.96,0],.075),.4); ball(g,'#8f98a8',0,0,0,.2,.05,.2);
});
/* Verdeelt n wielen: twee aan de neus, de rest in blokken onder romp en vleugels. Elk blok krijgt er zo'n vier, dus bij elk aantal hangt er een net onderstel; alleen de uitslag toont de echte groepen. */
function layout(n,real) {
  if (!n) return { wheels:[],legs:[] };
  const wheels=[], legs=[], put=(x,z,count,top)=>{ if (!count) return; const axles=Math.ceil(count/2), gap=1.72; legs.push([x,z,top,axles]); for (let i=0; i<count; i++) { const a=Math.floor(i/2), pair=i===count-1&&count%2?0:(i%2?1:-1)*.62; wheels.push([x+(a-(axles-1)/2)*gap,z+pair]); } };
  if (n===1) { put(34,0,1,-4.4); return { wheels,legs }; }
  if (n===2) { put(6.6,0,1,-4.05); put(36,0,1,-4.4); return { wheels,legs }; }
  const nose=n>4?2:1; put(6.6,0,nose,-4.05); let left=n-nose;
  if (left<=8) { const a=Math.ceil(left/2); put(34.5,-4.2,a,-3.1); put(34.5,4.2,left-a,-3.1); return { wheels,legs }; }
  // Vakken in volgorde van gebruik: [x, z, bovenkant van de poot].
  const bays=[[36.8,-2.5,-4.3],[36.8,2.5,-4.3],[32.9,-6.3,-2.7],[32.9,6.3,-2.7]], more=[]; for (const x of [28,43.6,20.5,13.5]) for (const z of [-1.9,1.9]) more.push([x,z,-4.1]);
  for (const z of [10.6,14.9,19.3,23.6,28,32.4]) for (const s of [-1,1]) more.push([30.6+z*.5,s*z,-2.2+z*.075]);
  const count=real?4:Math.min(bays.length+more.length,2*Math.ceil(left/8)), use=[...bays,...more].slice(0,count), share=use.map(()=>0);
  if (real) { let q=0; while (left>0) { const i=[0,1,2,3,0,1,2,3,0,1,2,3][q++%12], take=Math.min(2,left); share[i]+=take; left-=take; } }
  else { let q=0; while (left>0) { const take=Math.min(2,left); share[q++%use.length]+=take; left-=take; } }
  use.forEach(([x,z,top],i)=>put(x,z,share[i],top));
  return { wheels,legs };
}
const count=n=>n<=140?n:140+Math.round((MOST-140)*(n-140)/(n-140+900));


/* Kleurstelling: roomwit van voren, een koraalrode zwaai die naar de staart toe alles bedekt, met een gele bies. */
function livery() {
  const m=matte({ roughness:.6 }), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base(sh); sh.vertexShader='varying vec3 vAt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;');
    sh.fragmentShader='varying vec3 vAt;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { vec3 coral=vec3(.86,.13,.075), sun=vec3(1.,.55,.08), cream=vec3(.97,.93,.84), c=diffuseColor.rgb; float side=abs(vAt.z), light=step(.3,min(c.r,min(c.g,c.b)));
        float line=vAt.y-(-5.6+11.*smoothstep(6.,60.,vAt.x)), e=max(fwidth(line),.02), tip=side-33.5-.35*(vAt.x-50.), ew=max(fwidth(tip),.02);
        vec3 body=mix(coral,mix(sun,cream,smoothstep(.62-e,.62+e,line)),smoothstep(-e,e,line)), wing=mix(cream*.93,mix(sun,coral,smoothstep(.9-ew,.9+ew,tip)),smoothstep(-ew,ew,tip));
        bool pod=(length(vec2(side-14.9,vAt.y+3.55))<2.06&&vAt.x<31.7)||(length(vec2(side-25.7,vAt.y+2.05))<2.06&&vAt.x<40.); 
        vec3 paint=side<3.95?body:pod?mix(coral,cream,smoothstep(30.2,30.3,side>20.?vAt.x-8.3:vAt.x)):wing;
        if (c.b>c.r*1.8&&vAt.x>45.) { light=1.; paint=side>38.8?coral:mix(coral,sun,smoothstep(.0,.1,.5-abs(vAt.y-1.2*(vAt.x-60.)-2.))); }
        diffuseColor.rgb=mix(c,paint,light); }`); };
  m.customProgramCacheKey=()=>'koraalvliegtuig'; return m;
}
let shapes;
export function overhead(root,kit) {
  shapes??={ wheel:wheel(),strut:strut() };
  const { group,mesh,batch,clouds }=kit, plane=jumbo(), paint=matte(), tall=innerWidth<860;
  // Je staat eronder: het licht komt van opzij en kaatst terug van de grond.
  mood(root,{ sky:2.0,key:2.7,rim:2.2,skyColor:'#e9f2ff',groundColor:'#e6e4ea',keyColor:'#fff1d8',rimColor:'#cfe6ff',from:[-9,1.5,6] });
  const drift=clouds(root,'#dfeeff',[[4.6,5.6,-8,1.5],[-4.8,1.0,-9,1.7]]);
  const craft=group(group(root),0,0,0), body=group(craft,-25*M,0,0); body.scale.setScalar(M); craft.rotation.y=.86; for (const g of [plane.shell,plane.lid]) mesh(body,g,livery());
  const wheels=batch(body,shapes.wheel,paint,MOST), poles=batch(body,shapes.strut,paint,80), beams=batch(body,new THREE.BoxGeometry(1,.2,.22),'#aab3c2',80), doors=batch(body,new THREE.BoxGeometry(1,1,.07),'#8fa0bb',160);
  let plan=layout(0), n=0, echt=false, out=0, spin=0;
  function lay() {
    const low=DOWN+R+(1-out)*2.6, k=Math.max(.001,out);
    wheels.update(plan.wheels.length,(o,i)=>{ const [x,z]=plan.wheels[i]; o.position.set(x,low,z); o.rotation.z=spin; o.scale.setScalar(k); });
    poles.update(plan.legs.length,(o,i)=>{ const [x,z,top]=plan.legs[i]; o.position.set(x,low,z); o.scale.set(1.1,Math.max(.01,top-low+.3),1.1); o.rotation.y=x<10?Math.PI:0; });
    beams.update(plan.legs.length,(o,i)=>{ const [x,z,,axles]=plan.legs[i]; o.position.set(x,low,z); o.scale.set(Math.max(.5,(axles-1)*1.72+.5)*k,k,k); });
    doors.update(plan.legs.length*2,(o,i)=>{ const [x,z,top,axles]=plan.legs[i>>1], s=i%2?1:-1, wide=x<10?.62:1.45; o.position.set(x,top-.45*k,z+s*wide); o.rotation.x=s*-.16; o.scale.set((x<10?2.4:Math.min(4.6,axles*1.3+1.2)),1.5*k,1); });
  }
  return {
    height:6.6,width:tall?7.0:7.6,dir:[-.8,-4.7,8.8],look:[.1,.1,0],halo:'#a9d6ff',
    set(v,real) { if (v===n&&!!real===echt) return; echt=!!real; if (!n||!v) out=0; else out=Math.min(out,.72); n=v; plan=layout(count(v),echt&&v<=56); lay(); },
    update(t,dt) {
      const k=glide(dt,5); out=n?out+(1-out)*k:0; spin=(spin+dt*3)%tau; if (n&&(dt||out===1)) lay();
      craft.position.set(.05*Math.sin(t*.5),.06*Math.sin(t*.8),0); craft.rotation.x=.022*Math.sin(t*.6); craft.rotation.z=-.05+.01*Math.sin(t*.7); drift(t);
    },
  };
}
