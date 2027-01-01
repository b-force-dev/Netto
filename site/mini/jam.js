/* De langste file: een snelweg door avondheuvels, van boven gezien. Vooraan staat een schaap op de weg; daarachter groeit de rij zo ver als de gok.
   Eerst de bocht om, dan over de heuvels, dan wordt er gekampeerd, en wie nog hoger gokt ziet de file om de aarde gaan en naar de maan. */
import * as THREE from 'three';
import { V, calm, clamp, rnd } from '../worlds.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, dome, grit } from './optics.js';
import { air, car, caravan, enamel, van } from './autos.js';
import { camp } from './camp.js';
import { join } from '../clay.js';
import { casting, size } from './leanparts.js';
import { EYE, LANES, PATH, SUN, along, highway } from './highway.js';
import { orbit } from './skyglobe.js';

const mix=(a,b,k)=>a+(b-a)*k, SPACE=3.95, S0=14.5, tau=Math.PI*2;
const reach=l=>21*10**(.735*l); // meters file bij 10^l

const HEAVEN=`uniform sampler2D uGrit; uniform vec3 uSun; uniform float uDusk, uTime, uSpace; ${HEX}
  vec3 heaven(vec3 d){ float h=max(d.y,0.), s=max(0.,dot(d,uSun)), side=.5-.5*d.x;
    vec3 a=mix(hex(255.,206.,142.),hex(238.,132.,92.),uDusk), b=mix(hex(250.,172.,132.),hex(190.,96.,112.),uDusk), e=mix(hex(168.,142.,186.),hex(96.,72.,134.),uDusk), f=mix(hex(84.,106.,176.),hex(38.,42.,104.),uDusk);
    vec3 c=mix(a,b,smoothstep(.0,.13,h)); c=mix(c,e,smoothstep(.07,.27,h)); c=mix(c,f,smoothstep(.20,.62,h)); c=mix(c,c*vec3(.90,.92,1.04),(1.-side)*.6);
    vec2 u=d.xz/(d.y+.16); float n=texture2D(uGrit,u*vec2(.050,.17)+vec2(uTime*.0006,0.)).r*.6+texture2D(uGrit,u*vec2(.13,.42)+.3).g*.4, w=smoothstep(.50,.72,n)*smoothstep(.02,.12,h)*smoothstep(.9,.35,h);
    c=mix(c,mix(hex(255.,206.,168.),hex(240.,124.,106.),uDusk)*(1.+.5*pow(s,6.)),w*.62);
    c+=hex(255.,190.,110.)*(pow(s,26.)*.55+pow(s,5.)*.20)*(1.-.45*uDusk);
    if (uSpace>.5) { vec3 a=abs(d); vec2 g=(a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z)*44., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), e=fract(b*91.7); c=hex(8.,9.,34.)+hex(70.,40.,96.)*.5*smoothstep(.45,.8,texture2D(uGrit,d.xy*.35+.2).r)+mix(vec3(.72,.82,1.),vec3(1.,.90,.78),e)*smoothstep(.085,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.35+b*b*b))*step(.66,b)*(.8+.2*sin(uTime*.8+b*60.)); }
    return c; }\n`;

/* Lampen als zachte lichtpunten: dichtbij een gloed, ver weg een lint. */
function sparks(parent,max,color) {
  const g=new THREE.BufferGeometry(), P=new THREE.BufferAttribute(new Float32Array(max*3),3).setUsage(THREE.DynamicDrawUsage), K=new THREE.BufferAttribute(new Float32Array(max),1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position',P); g.setAttribute('aK',K); let n=0;
  const u={ uPx:{ value:1000 },uMin:{ value:2.4 },uTint:{ value:new THREE.Color(color) },uPower:{ value:1 } }, m=new THREE.Points(g,new THREE.ShaderMaterial({ uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'attribute float aK; uniform float uPx, uMin; varying float k; void main(){ vec4 e=modelViewMatrix*vec4(position,1.); float s=uPx*2.1/-e.z; gl_PointSize=max(uMin*2.2,min(s,uPx*.042))*step(.001,aK); k=aK*clamp(s/(uMin*2.2),.55,1.); e.xyz*=1.-min(.02,1.2/-e.z); gl_Position=projectionMatrix*e; }',
    fragmentShader:'varying float k; uniform vec3 uTint; uniform float uPower; void main(){ float r=max(0.,1.-2.*length(gl_PointCoord-.5)); gl_FragColor=vec4((uTint*(r*r*.42+pow(r,4.)*.5)+vec3(1.)*pow(r,9.)*.9)*k*uPower,1.);\n#include <colorspace_fragment>\n}' })); m.frustumCulled=false; m.renderOrder=5; parent.add(m);
  return { u,mesh:m,start() { n=0; },add(x,y,z,k=1) { if (n<max) { P.setXYZ(n,x,y,z); K.setX(n++,k); } },stop() { g.setDrawRange(0,n); P.needsUpdate=K.needsUpdate=true; } };
}

const PAINTS=['#b8332a','#e6dcc6','#2d6a78','#d9992f','#6f8648','#aeb6bf','#7c2f34','#38589a','#cdb583','#41515a','#efefec','#a9552f'].map(c=>new THREE.Color(c));
const LONG={ hatch:4.0,wagon:4.6,suv:4.4,round:3.6,van:4.9,camper:4.9,truck:7.2,towed:4.6+4.95 };
// Vaste plekken, bumper aan bumper. De voorste zijn uitgekozen, de rest loot.
const FIRST=[['hatch',0,0],['round',1,3],['wagon',0,7],['camper',1,8],['suv',0,1],['towed',0,4],['hatch',1,5],['van',1,10],['round',0,9],['wagon',1,2]];
const SLOTS=(()=>{ const list=[], end=[S0,S0+.9]; for (let i=0; i<1400; i++) { const [kind,lane,tint]=FIRST[i]??[['hatch','wagon','suv','hatch','round','van','wagon','camper','hatch','truck','suv','towed'][Math.floor(rnd(i*3.7+2)*12)],end[0]<end[1]?0:1,Math.floor(rnd(i*5.3+1)*12)], long=LONG[kind], s=end[lane]; if (s>PATH.length-20) break; list.push({ kind,lane,tint,long,s,off:(rnd(i*2.3)-.5)*.35 }); end[lane]=s+long+1.1+1.3*rnd(i*1.9); } return list.sort((a,b)=>a.s+a.long-b.s-b.long); })();

export function trafficJam(root,kit) {
  const scene=root.parent, ground=kit.group(root), space=kit.group(root); space.visible=false; scene.background=null; scene.fog=new THREE.FogExp2('#e2a690',.00036);
  const lit=enamel(), world=highway(ground,lit), u={ uGrit:{ value:grit() },uSun:{ value:SUN },uDusk:{ value:0 },uTime:{ value:0 },uSpace:{ value:0 } }; dome(root,HEAVEN,u);
  const [,sun]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0005; sun.shadow.normalBias=.05; sun.shadow.radius=3; Object.assign(sun.shadow.camera,{ left:-46,right:40,top:30,bottom:-22,near:10,far:260 }); sun.target.position.set(-2,0,-58); scene.add(sun.target); sun.position.copy(SUN).multiplyScalar(130).add(sun.target.position);

  // Elke soort in twee fijnheden, en ver weg nog maar een blokje met een dak.
  const pools={}, pool=(key,geo,cap,shadow)=>{ const m=new THREE.InstancedMesh(geo,lit,cap); m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.frustumCulled=false; m.castShadow=m.receiveShadow=shadow; m.count=0; ground.add(m); pools[key]=m; };
  // De schaduw komt van de eenvoudige vorm, die achter de mooie in hetzelfde model zit.
  const plain={ hatch:car('hatch',false),wagon:car('wagon',false),suv:car('suv',false),van:van('van',false),truck:van('truck',false) };
  for (const [k,g,dark] of [['hatch',car('hatch'),plain.hatch],['wagon',car('wagon',true,'cases'),plain.wagon],['suv',car('suv',true,'pod'),plain.suv],['round',car('round',true,'board'),car('round',false)],['van',van('van'),plain.van],['camper',van('camper'),plain.van],['truck',van('truck'),plain.truck],['trailer',caravan()]]) { pool(k,dark?join([[g,null],[dark,null]]):g,40,true); if (dark) casting(pools[k],size(pools[k].geometry)-size(dark)); }
  for (const k in plain) pool(k+'-',plain[k],160,false);
  pool('dot',(()=>{ const g=new THREE.BoxGeometry(1.75,.75,4.2).translate(0,.62,0), r=new THREE.BoxGeometry(1.45,.55,2.2).translate(0,1.2,-.3), n=g.attributes.position.count, out=new THREE.BufferGeometry(); for (const [name,s] of [['position',3],['normal',3]]) { const a=new Float32Array(n*2*s); a.set(g.attributes[name].array); a.set(r.attributes[name].array,n*s); out.setAttribute(name,new THREE.BufferAttribute(a,s)); } out.setIndex([...g.index.array,...[...r.index.array].map(i=>i+n)]); out.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*6).fill(1).map((_,i)=>i<n*3?1:.35),3)); out.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(n*2).fill(2.5),1)); return out; })(),900,false);
  const coarse={ hatch:'hatch-',round:'hatch-',wagon:'wagon-',suv:'suv-',van:'van-',camper:'van-',truck:'truck-',trailer:'van-' };
  const white=sparks(ground,2600,'#ffd08a'), red=sparks(ground,1500,'#e02413'), e=new Float32Array(16), p={};
  function place(kind,s,a,dir,tint,k) { // zet er één neer; dir -1 = naar ons toe
    along(Math.max(0,s),a,p); const m=pools[p.d<56?kind:p.d<230?coarse[kind]:'dot'], i=m.count; if (i>=m.instanceMatrix.count||k<.02) return p; m.count++;
    const fx=p.tx*dir, fz=p.tz*dir, fy=p.ty*dir, l=k; e[0]=fz*l; e[1]=0; e[2]=-fx*l; e[3]=0; e[4]=-fx*fy*l; e[5]=l; e[6]=-fz*fy*l; e[7]=0; e[8]=fx*l; e[9]=fy*l; e[10]=fz*l; e[11]=0; e[12]=p.x; e[13]=p.y; e[14]=p.z; e[15]=1;
    m.instanceMatrix.array.set(e,i*16); PAINTS[tint].toArray(m.instanceColor.array,i*3); return p; }

  const N=330, GAP=(PATH.length-8)/N, other=Array.from({ length:N*2 },(_,i)=>({ lane:i%2,at:((i>>1)+(i%2)*.5+(rnd(i*2.9)-.5)*.16)*GAP,when:rnd(i*7.1+4),kind:['hatch','suv','van','wagon','round','hatch','camper'][Math.floor(rnd(i*4.7)*7)],tint:Math.floor(rnd(i*3.1+7)*12),on:0 }));
  const veil=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:{ k:{ value:0 } },vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'uniform float k; void main(){ gl_FragColor=vec4(.20,.11,.24,k); }' })); veil.frustumCulled=false; veil.renderOrder=99; veil.visible=false; root.add(veil); let globe;
  const life=camp(ground,lit), st={ l:-1,idle:1,now:0,fade:0 }; let n=0, first=true, phase=0;

  const L=V(); let zoom=1;
  scene.onBeforeRender=(r,q,c)=>{
    world.paint(r); const tan=Math.tan(c.fov*Math.PI/360), v=c.view?.enabled&&c.view; let w=c.aspect, tall=1; if (v) { const H=v.fullHeight, x=v.fullWidth/2-v.offsetX, y=H/2-v.offsetY; w=2*Math.min(x,v.fullWidth-x)/H; tall=2*Math.min(y,H-y)/H; }
    const Y=tan*tall, half=.30; zoom=c.zoom; c.zoom=Y/half; const wide=w/tall, x=mix(-6.0,-3.2,smooth(.9,1.7,wide));
    if (space.visible) { // eerst dicht op de aarde, dan de hele bol, dan de maan erbij
      const l=Math.max(SPACE,st.l), a=smooth(SPACE,4.75,l), b=smooth(4.95,5.62,l), X=half*Math.min(3,wide)*.92, Z=half*.92, one=1.12/Math.sin(Math.atan(Math.min(X,Z))), two=Math.max(1.98/X,1.68/Z)+.4; c.position.set(mix(mix(.06,0,a),.80,b),mix(mix(-.02,0,a),.50,b),mix(mix(2.75,one,a),two,b)); L.copy(c.position); L.z=-1; c.near=.05; c.far=200;
    } else { c.position.set(x,EYE,0); L.set(x+.05*smooth(.9,1.7,wide),EYE-.145,-1); c.near=1; c.far=9000; }
    c.lookAt(L); c.updateProjectionMatrix(); c.updateMatrixWorld(true); if (globe) globe.lamps.material.uniforms.uPx.value=r.domElement.height*.5/tan*c.zoom;
    white.u.uPx.value=red.u.uPx.value=r.domElement.height*.5/tan*c.zoom; white.u.uMin.value=red.u.uMin.value=Math.max(1,r.getPixelRatio()*1.05);
  };
  scene.onAfterRender=(r,q,c)=>{ c.zoom=zoom; };

  return { width:4,height:4,dir:[0,.1,1],look:[0,1,0],halo:'#ffb27a',
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; for (const o of scene.children) if (o.isSprite) o.visible=false; }
      const lg=n?Math.log10(n):-1, k=glide(dt,2.6), go=(key,to,q=k)=>{ st[key]+=(to-st[key])*q; if (Math.abs(to-st[key])<.0006) st[key]=to; };
      go('l',lg); go('idle',n?0:1); let cars=0; if (n) { const m=S0+reach(lg); while (cars<SLOTS.length&&SLOTS[cars].s+SLOTS[cars].long<m) cars++; cars=Math.max(4,cars); } go('now',cars,glide(dt,n?2.4:6)); if (Math.abs(cars-st.now)<.05) st.now=cars;
      const out=lg>=SPACE&&n>0; if (out!==space.visible) { if (!dt) { space.visible=out; st.fade=0; } else { st.fade=Math.min(1,st.fade+dt*3.2); if (st.fade===1) space.visible=out; } } else if (st.fade) st.fade=Math.max(0,st.fade-dt*2.4); if (!dt) st.fade=0;
      ground.visible=!space.visible; veil.visible=st.fade>0; veil.material.uniforms.k.value=smooth(0,1,st.fade); u.uSpace.value=space.visible?1:0;
      if (space.visible) { globe??=orbit(space,lit,PAINTS); globe.show(Math.max(SPACE-.1,st.l),t); u.uTime.value=t; sun.castShadow=false; sun.position.copy(globe.sun).multiplyScalar(50); sun.target.position.set(0,0,0); air.uLow.value.set('#5a6fb8'); air.uHigh.value.set('#ffd9b0'); air.uLamp.value=2.2;
        mood(root,{ sky:1.1,skyColor:'#8f98d8',groundColor:'#4a4470',key:2.9,keyColor:'#ffe6c8',rim:.6,rimColor:'#8fa8ff' }); scene.fog.density=0; return; }
      sun.castShadow=true; sun.target.position.set(-2,0,-58); sun.position.copy(SUN).multiplyScalar(130).add(sun.target.position); scene.fog.density=.00036;
      const l=Math.max(0,st.l), busy=1-st.idle, E=smooth(.0,3.6,l)*busy; u.uDusk.value=E; u.uTime.value=t;
      mood(root,{ sky:mix(1.55,1.05,E),skyColor:new THREE.Color('#b9b4e6').lerp(new THREE.Color('#7f7cc8'),E),groundColor:new THREE.Color('#a87a5a').lerp(new THREE.Color('#6b4a5c'),E),key:mix(4.6,2.3,E),keyColor:new THREE.Color('#ffc07a').lerp(new THREE.Color('#ff8f66'),E),rim:.25,rimColor:'#ffd9b0' });
      scene.fog.color.set('#efb896').lerp(new THREE.Color('#a8688a'),E); air.uLow.value.set('#ffbe86').lerp(new THREE.Color('#e88a74'),E); air.uHigh.value.set('#7d8cc4').lerp(new THREE.Color('#454a92'),E); air.uGold.value.set('#ffc487').multiplyScalar(1-.5*E); air.uLamp.value=mix(1.3,2.4,E);
      // Onze rijbaan: elke nieuwe auto rolt van achteren aan en sluit aan.
      for (const key in pools) pools[key].count=0; white.start(); red.start(); let tail=S0;
      for (let i=0; i<st.now; i++) { const q=SLOTS[i], on=clamp(st.now-i), roll=(1-on)**2*16, s=q.s+roll, a=-LANES[q.lane]+q.off, size=smooth(0,.3,on), tow=q.kind==='towed', long=tow?4.6:q.long; tail=Math.max(tail,q.s+q.long*on);
        const at=place(tow?'wagon':q.kind,s+long/2,a,-1,q.tint,size); if (tow) place('trailer',s+4.6+3.0,a,-1,q.tint,size);
        along(s,a,p); const h=q.kind==='truck'||q.kind==='van'||q.kind==='camper'?.86:q.kind==='suv'?.92:.72, w=p.d<420?.62:0, b=size*mix(.55,1,E)*(p.d<60?.75:1); if (w) { white.add(p.x-p.tz*w,p.y+h,p.z+p.tx*w,b); white.add(p.x+p.tz*w,p.y+h,p.z-p.tx*w,b); } else white.add(p.x,p.y+h+.3,p.z,b*1.35); }
      // De andere kant op rijdt nog verkeer, steeds drukker en trager.
      const dense=n?mix(.05,1,smooth(.4,3.3,lg)**1.4):0, speed=mix(15,.35,smooth(.3,3.1,l)); phase=(phase+speed*dt)%(N*GAP);
      for (const q of other) { const want=q.when<dense?1:0; q.on+=(want-q.on)*glide(dt,3); if (Math.abs(want-q.on)<.02) q.on=want; const near=q.at+phase; if (!q.on||near%(N*GAP)<4) continue; const s=(q.at+phase)%(N*GAP), long=LONG[q.kind], fade=smooth(0,.4,q.on); place(q.kind,s,LANES[q.lane],1,q.tint,fade); along(Math.max(0,s-long/2),LANES[q.lane],p); const b=fade*mix(.5,1,E), w=p.d<420?.68:0; if (w) { red.add(p.x-p.tz*w,p.y+.85,p.z+p.tx*w,b); red.add(p.x+p.tz*w,p.y+.85,p.z-p.tx*w,b); } else red.add(p.x,p.y+1.1,p.z,b*1.3); }
      life.update({ t,dt,lg,any:n>0 }); white.stop(); red.stop(); for (const key in pools) { const m=pools[key]; m.visible=m.count>0; m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true; }
      world.front.value=tail; world.glow.value=busy*mix(.25,1.1,E);
    } };
}
