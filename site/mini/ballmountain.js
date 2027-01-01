/* De grootste voetbalzege. Een kangoeroe viert feest bovenop alle doelpunten: onder haar poten ligt precies zoveel ballen als de gok.
   Eerst een smalle piramide van één bal dik, zodat je elke bal ziet; dan dikker, en ten slotte een berg die uit het stadion groeit tot boven de stad. Zonder gok staat ze op het gras voor een leeg doel. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { matte } from '../studio.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, grit, shadows } from './optics.js';
import { viewfinder } from './viewfinder.js';
import { footballs } from './ballpile.js';
import { ROO_PARTS, roo } from './roo.js';
import { nightStadium } from './nightstadium.js';

const mix=(a,b,k)=>a+(b-a)*k, R=.11, D=2*R, RISE=D*Math.SQRT1_2, EXACT=8000, STEEP=.8, SLOPE=Math.SQRT1_2/STEEP;
const UP=D*Math.sqrt(.75), thick=n=>Math.max(1,Math.round((n/200)**.6));
/* Een piramide van n ballen in T plakken achter elkaar. Rijen van groot naar klein; klopt het aantal niet precies, dan ontbreekt er één rij en schuift de rest een halve bal op. */
function stack(n,put) {
  const T=thick(n); let k=0, topX=0, topY=0; for (let t=0; t<T; t++) { const m=Math.floor((n+T-1-t)/T), L=Math.ceil((Math.sqrt(8*m+1)-1)/2-1e-9), skip=L*(L+1)/2-m; let x=0, row=0; for (let w=L; w>0; w--) { if (w===skip) { x+=.5*(t%2?-1:1); continue; } for (let i=0; i<w; i++) put(k++,(x+i-(w-1)/2)*D,R+row*UP,((T-1)/2-t)*D); row++; if (t===0) { topX=x*D; topY=D+(row-1)*UP; } } }
  return [topX,topY];
}
// De schil van een oneindige berg, gerekend vanaf de top.
let crust; function shell() { if (crust) return crust; const L=[]; for (let m=0; L.length<EXACT; m++) { const o=m%2*.5, e=Math.ceil(STEEP*m+1); for (let i=-e; i<=e; i++) for (let j=-e; j<=e; j++) { const x=i+o, z=j+o, r=Math.hypot(x,z); if (r<=STEEP*m+.35&&r>STEEP*m-.95) L.push([m,x,-m,z]); } } return crust=L.slice(0,EXACT); }
const tall=n=>8.4*(n/EXACT)**.26;

/* De flank verder weg: dezelfde ballen, maar dan getekend op een kegel. */
function flank(parent,u) {
  const m=new THREE.MeshStandardMaterial({ roughness:.6 }); shadows(m); const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader=`varying vec3 vW; uniform sampler2D uGrit; ${HEX}\n`+s.fragmentShader
    .replace('#include <color_fragment>',`float w; vec2 bf; { vec2 q=vW.xz/${D.toFixed(3)}; w=length(fwidth(q)); q.x+=.5*floor(q.y); vec2 id=floor(q); bf=fract(q)-.5; float h=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), r=length(bf), spot=smoothstep(.17,.13,length(bf-.22*vec2(cos(h*40.),sin(h*40.)))), spot2=smoothstep(.12,.09,length(bf-.36*vec2(cos(h*40.+2.3),sin(h*40.+2.3)))); vec3 c=mix(vec3(.84),vec3(.03),max(spot,spot2))*mix(1.,.28,smoothstep(.34,.52,r)); float n=texture2D(uGrit,vW.xz*.05).r*.5+texture2D(uGrit,vW.xz*.31).g*.5; diffuseColor.rgb=mix(c,vec3(.50,.53,.55)*(.55+.9*n),smoothstep(.25,1.1,w)); }`)
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(bf.x,0.,bf.y,0.)).xyz*1.5*smoothstep(1.,.3,w));')
    .replace('#include <opaque_fragment>','{ float t=length(vW-cameraPosition), k=1.-exp(-max(0.,t-30.)/900.); outgoingLight=mix(outgoingLight,hex(24.,78.,108.),k*.85); }\n#include <opaque_fragment>'); }; m.customProgramCacheKey=()=>'ballenflank';
  const g=new THREE.ConeGeometry(1,1,96,12,true).translate(0,-.5,0), q=new THREE.Mesh(g,m); q.frustumCulled=false; q.receiveShadow=true; parent.add(q); return q;
}

export function ballMountain(root,kit,item) {
  const scene=root.parent; scene.background=null; scene.fog=null; const u={ uGrit:{ value:grit() },uTime:{ value:0 },uSoft:{ value:.45 } };
  const [,sun]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0006; sun.shadow.radius=3; scene.add(sun.target);
  const fill=new THREE.DirectionalLight('#8ff0ff',1.0); scene.add(fill,fill.target);
  const world=nightStadium(root,u), hill=new THREE.Group(); root.add(hill); const balls=footballs(hill,EXACT,sun), side=flank(root,u), skin=matte({ roughness:.6 }); shadows(skin); const star=roo(root,skin,u.uTime);
  // Startscherm: rekentekens op de reclameborden en in de beker, en een klein stapeltje onder haar poten.
  if (item.signs) { for (const [m,x] of [['−',-4.6],['×',3.0],['÷',5.0]]) kit.sign(world.place,'#1d5560',m,x,.60,-12.84,.74,.06); kit.sign(star.prize,'#a8761c','+',0,.150,.0735,.050,.008).rotation.x=.28; }
  const st={ l:-.4,h:0,hop:0,shown:-1,land:0,side:0,x:0 }, eye=V(), look=V(); let n=0, first=true, top=0;
  // Legt het aantal neer en geeft terug hoe hoog haar poten staan.
  function lay(v) {
    if (v<=EXACT) { const [x,y]=v?stack(v,(i,X,Y,Z)=>balls.put(i,X,Y,Z,R)):[0,0]; balls.show(v); side.visible=false; hill.position.y=0; st.side=x; return y; }
    st.side=0; const H=tall(v), L=shell(); for (let i=0; i<EXACT; i++) { const [m,x,,z]=L[i], y=-m*RISE; balls.put(i,x*D,y,z*D,H+y>-R?R:0); } balls.show(EXACT); hill.position.y=H; side.visible=true; side.scale.set(H/SLOPE,H,H/SLOPE); side.position.y=H-R*2.4; return H+R;
  }
  viewfinder(scene,wide=>{ const h=st.h, l=st.l, big=smooth(3.7,7.5,l), full=Math.max(h,0)+2.05, seen=Math.min(full,mix(6.9,5.6,big)), H=(seen+.34)/2*mix(1,1.9,smooth(4.6,9,l)), spread=Math.min(h*.60+.25,2.9), half=Math.max(H,Math.max(.62,spread)/wide*.98), dist=half*mix(2.75,2.4,big), mid=h+1.98-seen/2-.05+(half-H)*.18*(1-big), up=mix(-.02,.34,smooth(3.0,6.5,l)); look.set(0,mid,0); eye.set(dist*.10,Math.max(.42,mid+dist*up),dist); return { eye,look,half:half/dist,near:Math.max(.05,dist*.08),far:9000 }; });
  return { width:4,height:4,dir:[0,.1,1],look:[0,1,0],halo:'#9ff5ff',
    set(v) { n=item.signs&&!v?6:v; },
    update(t,dt) {
      if (first) { first=false; for (const q of scene.children) if (q.isSprite) q.visible=false; }
      u.uTime.value=t; const lg=n?Math.log10(n):-.4; st.l+=(lg-st.l)*glide(dt,3.4); if (Math.abs(lg-st.l)<.0008) st.l=lg;
      // Nieuw getal: ze springt op, en intussen ligt er een andere stapel.
      if (n!==st.shown) { if (!dt||st.shown<0) { top=lay(n); st.shown=n; st.hop=0; } else if (!st.hop) st.hop=.001; else if (st.hop>.42) { top=lay(n); st.shown=n; } }
      if (st.hop) { st.hop+=dt*1.5; if (st.hop>=1) { if (n===st.shown) { st.hop=0; st.land=1; } else st.hop=.25; } } st.land*=dt?Math.exp(-dt*7):0; const up=st.hop?4*st.hop*(1-st.hop):0;
      st.h+=(top-st.h)*glide(dt,7); if (Math.abs(top-st.h)<.001) st.h=top;
      const cheer=.035*Math.max(0,Math.sin(t*3.1))*(st.hop?0:1); const yaw=-.50+.05*Math.sin(t*.4), set=n?.13:0; star.all.rotation.y=yaw; st.x+=(st.side-st.x)*glide(dt,7); star.all.position.set(st.x-Math.sin(yaw)*set,st.h-.012+.62*up+cheer*(n?1:.4),-Math.cos(yaw)*set); star.pose(t,up,st.land);
      world.tufts.visible=st.l<4.6; u.uSoft.value=.45*(1-smooth(3,5,st.l));
      const s=Math.min(6.5,1.8+st.h*.75); Object.assign(sun.shadow.camera,{ left:-s*1.3,right:s*1.3,top:s*1.1,bottom:-s*1.1,near:1,far:60 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias=s*.004; sun.target.position.set(0,Math.max(st.h-s*.45,st.h*.5),0); sun.position.set(-13,17,15).add(sun.target.position); fill.target.position.copy(sun.target.position); fill.position.set(14,9,-8).add(sun.target.position);
      mood(root,{ sky:.72,skyColor:'#9fd8f0',groundColor:'#2f6a58',key:3.9,keyColor:'#f4fbff',rim:1.5,rimColor:'#7fe9ff' });
    } };
}
ballMountain.pieces=[...ROO_PARTS,grit,()=>{ shell(); }];
