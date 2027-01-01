/* Stippen in een doolhof, in een speelhal in het donker. Zonder gok staat de kast uit. Daarna verschijnt een eigen doolhof met precies zoveel stippen als de gok; het past altijd netjes op het scherm.
   Wordt het te veel voor het scherm, dan loopt het doolhof door over de stad en om een planeet, en groeit de happer mee. */
import * as THREE from 'three';
import { V, clamp } from '../worlds.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, dome, grit } from './optics.js';
import { viewfinder } from './viewfinder.js';
import { STARS, veil } from './planetball.js';
import { drawMaze, maze } from './mazegen.js';
import { flatHapper, roundHapper } from './happer.js';
import { arcade, TALL, TILT, WIDE } from './arcadehall.js';
import { mazeCity, mazePlanet } from './mazecity.js';

const CITY=3.5, SPACE=5.3, W=1024, H=1152, mix=(a,b,k)=>a+(b-a)*k;
const NIGHT=`uniform sampler2D uGrit; uniform float uTime, uSpace; uniform vec3 uHue; ${HEX} ${STARS} vec3 heaven(vec3 d){ if (uSpace>.5) return stars(d); float h=max(0.,d.y); vec3 c=mix(hex(52.,28.,92.)*.8+uHue*.05,hex(24.,16.,66.),smoothstep(0.,.22,h)); return mix(c,stars(d),smoothstep(.06,.34,h)); }\n`;
export function dotMaze(root,kit) {
  const scene=root.parent, hall=kit.group(root), town=kit.group(root), space=kit.group(root); town.visible=space.visible=false; scene.background=null; scene.fog=null;
  const u={ uGrit:{ value:grit() },uTime:{ value:0 },uOn:{ value:0 },uSpace:{ value:0 },uHue:{ value:new THREE.Color() },uFar:{ value:90 },uEat:{ value:new THREE.Vector4(0,0,0,0) },uGrid:{ value:12 },uGain:{ value:1 } }, [,sun]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.001; sun.shadow.normalBias=.03; sun.shadow.radius=3; scene.add(sun.target);
  const sky=dome(root,NIGHT,u), room=arcade(hall,u), cover=veil(root,[.03,.02,.09]);
  // Het scherm: het doolhof op een doek, achter bol glas met een zachte weerschijn.
  const canvas=document.createElement('canvas'); canvas.width=W; canvas.height=H; const ink=canvas.getContext('2d'), map=new THREE.CanvasTexture(canvas); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8;
  const front=kit.group(hall); front.rotation.x=TILT; const glass=new THREE.Mesh(new THREE.PlaneGeometry(WIDE,TALL),new THREE.ShaderMaterial({ uniforms:{ ...u,map:{ value:map } },vertexShader:'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec2 q; uniform sampler2D map; uniform float uOn, uTime, uGain; ${HEX} void main(){ vec2 e=q-.5; vec3 c=texture2D(map,q).rgb; c+=c*c*.9; c*=uGain; c*=.96+.04*sin(q.y*620.); float warm=smoothstep(.0,1.,uOn), slit=smoothstep(.5*warm+.002,.5*warm-.02,abs(e.y)); c=c*slit*warm+vec3(.8,1.,1.)*(1.-warm)*step(.02,warm)*exp(-abs(e.y)*60.); vec3 off=hex(13.,15.,26.)+hex(60.,74.,120.)*.5*smoothstep(.30,.0,abs(e.x+e.y*.55+.20))*smoothstep(-.5,.5,e.y); c+=off*mix(1.,.28,warm); c*=1.-.55*smoothstep(.40,.56,length(e*vec2(.92,.92))*1.05); vec2 b=.5-abs(e); c*=smoothstep(0.,.012,min(b.x,b.y)); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); front.add(glass); const flat=flatHapper(); flat.mesh.position.z=.01; front.add(flat.mesh);
  // Lichtbak: een rij stippen en de happer, zonder woorden.
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.40,.82),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec2 q; uniform float uOn, uTime; uniform vec3 uHue; ${HEX} void main(){ vec3 c=mix(hex(64.,22.,120.),hex(226.,44.,120.),clamp(q.x*.35+.5+q.y*.4,0.,1.)); float ray=.5+.5*sin(atan(q.y+.1,q.x+.55)*18.); c*=.78+.30*ray; float w=fwidth(q.x)*1.2; vec2 d=vec2(fract(q.x*4.2)-.5,q.y*4.2); if (q.x>-.05&&q.x<1.1) c=mix(c,hex(255.,236.,196.),smoothstep(.17+w*4.,.17-w*2.,length(d))); vec2 f=min(vec2(1.20,.41)-abs(q),1.); float m=min(f.x,f.y); c=mix(hex(255.,206.,96.),c,smoothstep(.030,.036,m)); gl_FragColor=vec4(c*mix(.035,1.08,uOn),1.);\n#include <colorspace_fragment>\n}` })); sign.position.set(0,1.98,.955); hall.add(sign); const badge=flatHapper(); badge.mesh.scale.setScalar(.285); badge.mesh.rotation.z=-Math.PI/2; badge.mesh.position.set(-.56,1.97,.965); hall.add(badge.mesh);
  const beast=roundHapper(root); let city=null, globe=null; const st={ l:-1,on:0,for:0,x:0,y:0,r:.1,flick:0 }, eye=V(), look=V(), c=new THREE.Color(); let n=0, first=true;
  const hueOf=l=>(288+110*l)%360, view=l=>12*10**((l-CITY)*.335);
  viewfinder(scene,wide=>{ const narrow=smooth(1.15,.6,wide); if (space.visible) return { eye:eye.set(0,0,8),look:look.set(mix(.10,0,narrow),0,0),half:.215*Math.max(1,1.05/wide),near:.5,far:60 };
    if (town.visible) { const q=smooth(CITY,SPACE-.3,st.l), s=view(clamp(st.l,CITY,SPACE)); return { eye:eye.set(-s*.30,s*mix(1.12,1.75,q),s*mix(1.80,1.35,q)),look:look.set(0,s*.16,-s*.05),half:.285*Math.max(1,.95/wide),near:.5,far:900 }; }
    const k=st.on; return { eye:eye.set(mix(.95,.42,k),mix(.50,.34,k),mix(7.4,7.0,k)),look:look.set(mix(.08,.03,k),mix(.40,.42,k),0),half:mix(.325,.322,k)*Math.max(1,.80/wide),near:.2,far:90 }; });
  return { width:4,height:4,dir:[0,.1,1],look:[0,0,0],halo:'#7f6bff',
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; for (const q of scene.children) if (q.isSprite) q.visible=false; }
      u.uTime.value=t; const lg=n?Math.log10(n):-1; st.l+=(lg-st.l)*glide(dt,2.6); if (Math.abs(lg-st.l)<.0008) st.l=lg; const l=st.l, where=cover(n?lg>=SPACE?2:lg>=CITY?1:0:0,dt); hall.visible=where===0; town.visible=where===1; space.visible=where===2; sky.visible=where>0; u.uSpace.value=where===2?1:0; beast.all.visible=where>0; const bite=.5+.5*Math.sin(t*5.2); u.uHue.value.setHSL((hueOf(Math.max(0,l))+(where===1?180:0))/360%1,.95,.56);
      if (where===2) { globe??=mazePlanet(space,u); const k=smooth(SPACE,9,l); u.uGrid.value=Math.round(mix(11,46,(l-SPACE)/(9-SPACE))); globe.rotation.set(.25,t*.06,.1); globe.position.set(mix(.06,-.82,k),mix(0,-.26,k),0); globe.scale.setScalar(mix(1.12,.78,k)); const r=mix(.16,.95,k**1.15), b=beast.all; b.scale.setScalar(r); b.position.set(mix(1.20,.86,k),mix(.74,.24,k)+.04*Math.sin(t*1.1),mix(.5,.05,k)); b.rotation.set(.10,-1.05+.06*Math.sin(t*.7),.06*Math.sin(t*.9)); beast.bite(.55+.45*bite); sun.target.position.set(0,0,0); sun.position.set(-18,20,28); const m=sun.shadow.camera; if (m.right!==3) { Object.assign(m,{ left:-3,right:3,top:3,bottom:-3,near:20,far:60 }); m.updateProjectionMatrix(); } mood(root,{ sky:1.0,skyColor:'#9a90ff',groundColor:'#5a2c70',key:3.0,keyColor:'#ffe9d2',rim:1.6,rimColor:'#62d8ff' }); return; }
      if (where===1) { city??=mazeCity(town,u); const s=view(clamp(l,CITY,SPACE)), r=s*mix(.07,.205,(clamp(l,CITY,SPACE)-CITY)/(SPACE-CITY)), x=Math.round(s*.10), z=Math.round(s*.10/2)*2, b=beast.all; u.uFar.value=s*3.4; city.clear(x,z,r); b.scale.setScalar(r); b.position.set(x,r*.96+Math.abs(Math.sin(t*2.6))*r*.10,z); b.rotation.set(0,-.95+.10*Math.sin(t*.8),.05*Math.sin(t*2.6)); beast.bite(bite);
        const q=s*1.5, m=sun.shadow.camera; if (Math.abs(m.right-q)>.05) { Object.assign(m,{ left:-q,right:q,top:q,bottom:-q,near:1,far:s*9 }); m.updateProjectionMatrix(); } sun.target.position.set(0,0,0); sun.position.set(-s*1.9,s*2.6,s*1.3); mood(root,{ sky:.85,skyColor:'#7d78e8',groundColor:'#4a2a6a',key:1.9,keyColor:'#b9b4ff',rim:1.1,rimColor:'#ff8ac0' }); return; }
      // De speelhal. Bij een ander aantal flikkert het beeld even en staat er een nieuw doolhof. Een te groot aantal wacht op de stad: een doolhof met een miljard stippen laat de pagina vastlopen.
      st.on+=((n?1:0)-st.on)*glide(dt,n?3.2:4.5); if (Math.abs((n?1:0)-st.on)<.004) st.on=n?1:0; if (n&&lg<CITY&&st.for!==n) { const M=maze(n); st.for=n; const q=drawMaze(ink,W,H,M,hueOf(lg)); map.needsUpdate=true; st.x=(q.x-.5)*WIDE; st.y=(.5-q.y)*TALL; st.r=q.r*WIDE; st.flick=1; } st.flick*=1-glide(dt,7); u.uGain.value=1+.9*smooth(2.5,3.5,l); u.uOn.value=st.on*(1-.35*st.flick*(dt?1:0));
      flat.mesh.visible=st.on>.6; flat.mesh.scale.setScalar(st.r); flat.mesh.position.set(st.x,st.y+st.r*.10*Math.sin(t*2.6),.01); flat.u.uBite.value=bite; badge.u.uBite.value=.55; badge.u.uOn.value=mix(.12,1,st.on); c.setHSL(hueOf(Math.max(0,l))/360,.8,.55); sun.target.position.set(0,-1,0); sun.position.set(-7,12,13); const m=sun.shadow.camera; if (m.right!==6) { Object.assign(m,{ left:-6,right:6,top:6,bottom:-6,near:1,far:40 }); m.updateProjectionMatrix(); }
      mood(root,{ sky:mix(.85,.55,st.on),skyColor:'#6f7fe0',groundColor:'#3a1f5c',key:mix(1.9,.9,st.on),keyColor:'#a9b8ff',rim:mix(.8,1.9,st.on),rimColor:'#ff5fae' });
    } };
}
