/* Een cavia springt van de ene vlonder naar de andere. Het gat is op ware grootte zo breed als de gok: een kier, het bloembed, de kat, het huis,
   het hele land, en ten slotte langs de maan. Zonder gok zit hij op de rand en kijkt hij naar beneden. Eén eenheid is tien centimeter. */
import * as THREE from 'three';
import { Clay, join, mirror, noise, orb, wire } from '../clay.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { moonGeo } from '../scenery.js';
import { coat, pelt } from './fur.js';
import { thin } from './crowns.js';
import { sittingCat } from './pets.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { tau } from './kit.js';
import { dome, lens } from './optics.js';
import { AIR, GROUND, SKY, SUN, airy, backgarden, deck, route, shared } from './backgarden.js';
import { earthBall } from './planets.js';

const mix=(a,b,k)=>a+(b-a)*k, WHITE='#f7ecd8', GINGER='#c8742c', CHOC='#4a2c1f', SKIN='#dc9c88', ORBIT=7.0; // ORBIT: log10(cm) waar hij de ruimte in gaat
const STAND=.66;

/* ---------- de cavia ---------- : neus naar +z, het midden van het lijf op nul */
let model;
function sculpt() {
  const lock=(x,y,z)=>{ const w=(noise(x*2.6+5,y*2.6,z*2.4)-.5)*1.8, a=x+w*.17+z*.10, c=y-w*.15; return (noise(a*15+3,c*15,z*3.6+w)-.5)*.060+(noise(a*34,c*34,z*8)-.5)*.022; };
  const b=new Clay(WHITE,.15);
  b.ball([0,-.01,-.44],[.53,.50,.64]).ball([0,.02,.06],[.48,.48,.60]).ball([0,.08,.50],[.39,.40,.42]).ball([0,-.18,.0],[.42,.32,.72])
    .paint([.10,.22,-.62],[.70,.62,.50],GINGER,{ soft:.22 }).paint([-.42,.20,.26],[.46,.52,.36],CHOC,{ soft:.22 }).paint([.46,.10,.34],[.30,.44,.30],GINGER,{ soft:.25 }).paint([0,-.5,.0],[.5,.22,1.2],WHITE,{ soft:.5 });
  b.rough(lock); const body=b.build({ cell:.076,box:[-.72,-.68,-1.25,.72,.68,1.08],shade:.7 });
  // De kop draait om de nek.
  const h=new Clay(WHITE,.09);
  h.ball([0,.03,.20],[.355,.340,.42]).ball([0,.10,.40],[.215,.18,.27]).ball([0,-.06,.52],[.220,.200,.215]).ball([.175,-.10,.33],[.175,.175,.23],{ both:true }).ball([.075,-.105,.655],[.085,.078,.075],{ both:true,k:.04 }).ball([0,-.205,.53],[.10,.062,.12],{ k:.05 })
    .ball([.292,.105,.43],[.062,.064,.066],{ both:true,cut:true,k:.05 })
    .paint([-.36,.14,.22],[.28,.42,.44],CHOC,{ soft:.18 }).paint([.36,.14,.22],[.28,.42,.44],GINGER,{ soft:.18 }).paint([0,-.03,.72],[.09,.07,.09],SKIN,{ soft:.6,power:.6 });
  h.rough((x,y,z)=>((noise(x*17+3,y*17,z*8)-.5)*.020+(noise(x*36,y*36,z*18)-.5)*.009)*smooth(.62,.40,z));
  const head=h.build({ cell:.042,box:[-.52,-.42,-.32,.52,.50,.84],shade:.65 }), face=[], eyes=[];
  face.push([orb(0,-.018,.728,.056,.040,.030,[-.3,0,0],16),'#d58d80',{ gloss:.45 }]); for (const k of [-1,1]) face.push([orb(k*.024,-.016,.752,.011,.008,.006,[0,0,k*.5],8),'#6b352f']);
  face.push([wire([[0,-.055,.740],[0,-.098,.728]],.006,5,6),'#8a4a42'],[wire([[-.085,-.150,.690],[-.045,-.150,.722],[0,-.105,.732],[.045,-.150,.722],[.085,-.150,.690]],.0066,5,22),'#7a3f38']);
  for (const k of [-1,1]) face.push([orb(k*.019,-.158,.712,.017,.040,.012,[.15,0,0],8),'#fffaf0',{ gloss:.5 }]); face.push([orb(0,-.176,.690,.052,.034,.03,undefined,10),'#6b2c30']);
  for (const k of [-1,1]) for (let i=0; i<8; i++) { const y=-.05-.020*(i%4), z=.68-.020*(i>>2); face.push([wire([[k*(.10+.014*(i%3)),y,z],[k*.32,y+.01-i*.010,z+.02],[k*(.58+.04*(i%3)),y-.03-.045*(i%4),z-.12]],.0027,4,9),i%3?'#fffaf0':'#5a4238']); }
  for (const k of [-1,1]) eyes.push([orb(k*.284,.108,.43,.086,.088,.088,undefined,20),'#0b0708',{ gloss:1 }],[orb(k*.352,.150,.462,.016,.019,.016,undefined,10),[3.6,3.5,3.3]],[orb(k*.360,.082,.41,.009,.009,.011,undefined,8),[1.1,1.0,.95]],[orb(k*.268,.108,.43,.084,.102,.104,undefined,18),'#3a2019']);
  // Oren als bloemblaadjes, met het scharnier op nul.
  const ear=c=>{ const e=new Clay(c,.03); e.ball([.15,-.015,.0],[.185,.050,.165],{ rot:[0,.2,-.18] }).ball([.05,0,-.01],[.08,.06,.10]).ball([.17,.045,.035],[.150,.045,.120],{ cut:true,k:.03,rot:[0,.2,-.18] }).paint([.17,.03,.03],[.13,.06,.10],SKIN,{ soft:.5,power:.8 }); e.rough((x,y,z)=>.010*(noise(x*22+4,y*22,z*22)-.5)+.022*Math.sin(z*17)*smooth(.16,.32,x)); return e.build({ cell:.022,box:[-.08,-.14,-.24,.40,.14,.24],shade:.5 }); };
  // Pootjes: roze voetjes met tenen.
  const leg=(back,c)=>{ const l=new Clay(c,.05); if (back) { l.limb([0,.02,.02],[.02,-.20,.10],.20,.105).limb([.02,-.30,-.04],[.02,-.34,.20],.055,.052,{ c:SKIN,edge:.03,k:.06 }); for (let i=-1; i<2; i++) l.limb([.02+i*.030,-.350,.20],[.02+i*.042,-.362,.30-.02*Math.abs(i)],.026,.018,{ c:SKIN,edge:.02,k:.014 }); }
    else { l.limb([0,.04,0],[0,-.22,.04],.135,.075).ball([0,-.315,.085],[.066,.042,.085],{ c:SKIN,edge:.03 }); for (let i=0; i<4; i++) { const q=i-1.5; l.limb([q*.030,-.325,.13],[q*.042,-.338,.205-.012*Math.abs(q)],.022,.015,{ c:SKIN,edge:.02,k:.012 }); } }
    l.rough((x,y,z)=>.022*(noise(x*22+4,y*13,z*22)-.5)*smooth(-.26,-.12,y)); return join([[l.build({ cell:.040,box:[-.26,-.42,-.26,.26,.26,.42],shade:.55 })]]); };
  const right=ear(GINGER);
  return { body:join([[body]]),head:join([[head]]),face:join(face),eyes:join(eyes),ears:[join([[right]]),join([[mirror(ear(CHOC))]])],front:leg(false,WHITE),hind:leg(true,GINGER) };
}
function cavy(parent) {
  model??=sculpt(); const wind={ uWind:{ value:0 },uT:{ value:0 } };
  // Plukken: het reliëf van de vacht staat per beeldpunt in de belichting, zodat de huid zelf grof mag zijn.
  const LOCK=`{ vec3 c=vFur; float w=(fn(vec3(c.x*2.6+5.,c.y*2.6,c.z*2.4)+40.)-.5)*1.8; vec2 a=vec2(c.x+w*.17+c.z*.10,c.y-w*.15); float h=(fn(vec3(a.x*LX+3.,a.y*LX,c.z*LZ+w)+40.)-.5)*LA+(fn(vec3(a*LX*2.2,c.z*LZ*2.2)+40.)-.5)*LA*.42;
    vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float D=dot(sx,r1); normal=normalize(abs(D)*normal-sign(D)*(dFdx(h)*r1+dFdy(h)*r2)); }`, locks=(m,x,z,a)=>{ const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+LOCK.replaceAll('LX',x.toFixed(1)).replaceAll('LZ',z.toFixed(1)).replaceAll('LA',a.toFixed(4))); }; return m; };
  // Wind: de haren gaan plat naar achteren en de wangen klapperen.
  const blown=(m,flap,len)=>{ const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,wind); s.vertexShader='uniform float uWind, uT;\n'+s.vertexShader.replace('#include <project_vertex>',`{ ${flap} float gust=.7+.3*sin(uT*17.+position.z*7.+position.y*5.); transformed+=vec3(.02*sin(uT*23.+position.z*11.+position.y*6.),.03*sin(uT*19.+position.x*9.),-1.)*uWind*gust*vLayer*${len}; }\n#include <project_vertex>`); }; return m; };
  const all=new THREE.Group(), tilt=new THREE.Group(), body=new THREE.Group(), neck=new THREE.Group(); parent.add(all); all.add(tilt); tilt.add(body,neck);
  const fur=coat(body,model.body,locks(blown(pelt({ fluff:.105,grain:[54,54,13],comb:[.05,-.35,-1.0],layers:9 }),'',.10),15,3.6,.042));
  const skull=coat(neck,model.head,locks(blown(pelt({ fluff:.062,grain:[70,70,26],comb:[0,-.12,-1.0],layers:8,bare:'smoothstep(.66,.46,position.z)*smoothstep(.075,.16,length(vec3(abs(position.x)-.292,position.y-.105,position.z-.43)))' }),'float ck=smoothstep(.12,.30,abs(position.x))*smoothstep(.10,-.10,position.y)*smoothstep(.62,.40,position.z); transformed+=ck*uWind*vec3(sign(position.x)*(.045+.050*sin(uT*21.+position.z*9.)),.030*sin(uT*17.+position.z*12.),-.10-.04*sin(uT*15.));',.055),17,8,.013));
  const solid=matte({ roughness:.62 }), face=new THREE.Mesh(model.face,solid), eyes=new THREE.Mesh(model.eyes,matte({ roughness:.5 })); neck.add(face,eyes);
  const trousers=blown(pelt({ fluff:.062,grain:[64,22,64],comb:[0,-.75,-.45],layers:6,bare:'smoothstep(-.30,-.14,position.y)' }),'',.012), ears=[0,1].map(i=>{ const m=new THREE.Mesh(model.ears[i],solid); neck.add(m); return m; }), legs=[[-.27,.46,0],[.27,.46,0],[-.36,-.60,1],[.36,-.60,1]].map(([x,z,back])=>{ const m=coat(tilt,back?model.hind:model.front,trousers); m.position.set(x,back?-.23:-.25,z); m.scale.setScalar(back?1.12:1.18); if (x<0) m.scale.x*=-1; return m; });
  const ghost=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false }); for (const [g,p] of [[model.body,body],[model.head,neck]]) { const m=new THREE.Mesh(g,ghost); m.castShadow=true; p.add(m); } for (const m of ears) m.castShadow=true; for (const m of legs) { const g=new THREE.Mesh(m.geometry,ghost); g.castShadow=true; m.add(g); } fur.receiveShadow=skull.receiveShadow=face.receiveShadow=true; for (const m of legs) m.receiveShadow=true;
  return { all,tilt,body,neck,eyes,ears,legs,wind };
}

export function cavyLeap(root,kit,item) {
  const scene=root.parent, u=shared(); dome(root,SKY,u); scene.fog=null;
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight), yard=kit.group(root), space=kit.group(root);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0005; sun.shadow.radius=3; scene.add(sun.target);
  const clear=(x,z)=>!(x>-6&&x<.2&&Math.abs(z)<2.5);
  backgarden(yard,u,clear);
  const wood=airy(u,{ key:'plank',glsl:'vec4 a=texture2D(uGrit,vec2(vL.x*.06,vL.z*1.3)), b=texture2D(uGrit,vec2(vL.x*.35+floor(vL.z*1.612)*.37,vL.z*2.7+vL.y)); diffuseColor.rgb*=.66+.42*a.r+.30*b.a; diffuseColor.rgb*=1.-.3*smoothstep(.62,.74,b.g);' }), decks=[deck(3),deck(17)].map(g=>{ const m=new THREE.Mesh(g,wood); m.castShadow=m.receiveShadow=true; yard.add(m); return m; });
  const pig=cavy(root), cat=sittingCat(yard,kit); { const m=cat.group.children.filter(m=>m.isMesh&&!m.material.transparent); m[0].geometry=thin(m[0].geometry,.075); m[1].geometry=thin(m[1].geometry,.052); } cat.group.position.set(1.5,GROUND,-20.5); cat.group.scale.setScalar(3.1); cat.group.rotation.y=.35; { const pelts=[pelt({ fluff:.050,grain:[34,34,11],comb:[0,-.8,-.4],layers:4 }),pelt({ fluff:.034,grain:[46,46,20],comb:[0,-.3,-.8],layers:5,bare:'smoothstep(.40,.25,position.z)*smoothstep(.62,.5,abs(position.x))' })]; cat.group.children.filter(m=>m.isMesh&&!m.material.transparent).slice(0,2).forEach((m,i)=>{ const c=coat(m,m.geometry,pelts[i]); c.receiveShadow=true; if (i) cat.head=m; }); } cat.group.traverse(m=>{ if (m.isMesh&&!m.material.transparent) m.castShadow=m.receiveShadow=true; });

  /* Ver weg: de aarde blijft achter, de maan schuift voorbij. */
  const time=u.uTime, earth=earthBall(space,60,SUN,time), moon=new THREE.Mesh(moonGeo(),new THREE.MeshStandardMaterial({ vertexColors:true,roughness:1 })), rock=new THREE.Mesh(new THREE.SphereGeometry(1,64,40),airy(u,{ key:'mars',options:{ vertexColors:false,roughness:1 },glsl:'vec4 a=texture2D(uGrit,vL.xy*.7+vL.z*.3), b=texture2D(uGrit,vL.zy*1.9+vL.x*.6); diffuseColor.rgb=mix(hex(168.,82.,52.),hex(232.,160.,106.),smoothstep(.3,.7,a.r*.6+b.g*.4))*(.8+.4*b.a);' })), far=new THREE.Mesh(deck(17),wood); space.add(moon,rock,far); moon.castShadow=false;

  const see=lens(scene,item,{ near:.1,far:200000,room:.94 }), P=V(), T=V(), S=V();
  let n=0, first=true, out=null, range=0; const s={ l:1.2,idle:1 };
  const put=(x,y,z)=>see.put(x,y,z);
  return { width:9,height:5,dir:[.3,.2,1],look:[0,0,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=n?Math.log10(Math.max(1,n)):1.2, k=glide(dt,4.4); s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0008) s.l=lg; s.idle+=((n?0:1)-s.idle)*glide(dt,5); if (s.idle<.004) s.idle=0; if (s.idle>.996) s.idle=1;
      const l=s.l, g=.1*(l===lg&&n?n:10**l), orbit=l>ORBIT, idle=s.idle, [jx,jz,f]=route(g); u.uTime.value=t; pig.wind.uT.value=t; see.used=0;
      if (orbit!==out) { out=orbit; yard.visible=!orbit; space.visible=orbit; u.uSpace.value=orbit?1:0; hemi.color.set(orbit?'#7f8ed0':'#cfe6ff'); hemi.groundColor.set(orbit?'#2a2c50':'#a8a070'); hemi.intensity=orbit?.9:1.75; sun.color.set(orbit?'#fff2dc':'#fff0cf'); sun.intensity=orbit?4.2:4.1; rim.color.set('#dff0ff'); rim.intensity=orbit?2.2:.9; rim.position.set(5,3,-7); }
      // Waar is hij? Eerst midden boven het gat, bij verre sprongen net van de plank af en steeds hoger.
      const sp=1/(2/g+1/8.5)+7*(g/420)**.80, p=Math.min(.5,sp/g), arc=.16*g+.34*smooth(.1,.7,g), up=orbit?0:4*arc*p*(1-p), air=smooth(.16,.75,g), slope=4*arc/g*(1-2*p)*smooth(1,6,g);
      P.set(jx*sp,STAND+up,jz*sp); if (idle) P.lerp(S.set(-.66,STAND-.015,0),idle);
      const big=smooth(1.15,2.2,l), yaw=mix(Math.min(f,.62),0,idle), bob=air*(1-idle)*.05*Math.sin(t*1.9)*(1+Math.min(2,g*.05));
      if (orbit) P.set(0,0,0);
      const wind=air*smooth(.6,9,g)*(1-idle)*mix(1,1.5,smooth(3,8,l)); pig.wind.uWind.value=wind;
      pig.all.position.copy(P); pig.all.position.y+=bob; pig.all.rotation.set(0,Math.PI/2+yaw-(orbit?.25:0),0);
      const step=(1-air)*(1-idle), breathe=.012*Math.sin(t*2.6);
      pig.tilt.rotation.set(mix(-Math.atan(slope)*.9-.06*step,.07,idle)+air*(1-idle)*.04*Math.sin(t*1.3),0,(orbit?.10:0)+air*.05*Math.sin(t*1.1)*(1-idle)); pig.body.scale.set(1-.05*air+breathe,1-.06*air+breathe,1+.10*air*(1-idle)-.06*idle);
      // De kop: trots omhoog bij een stapje, naar ons toe in de lucht, en omlaag over de rand als er niets staat.
      pig.neck.position.set(0,mix(.17+.05*step,.02,idle),mix(.68+.10*air*(1-idle),.78,idle)); pig.neck.rotation.set(mix(-.30*step-.06*air,.66+.05*Math.sin(t*.7),idle),mix(mix(-.40,-.78,big),-.62+.14*Math.sin(t*.45),idle),mix(.04*Math.sin(t*2.1)*air,.10,idle),'YXZ');
      const wink=t%4.1; pig.eyes.scale.set(1,1,1); if (dt&&wink<.14) pig.eyes.scale.y=Math.max(.1,Math.abs(wink-.07)/.07); pig.eyes.position.y=.105*(1-pig.eyes.scale.y);
      pig.ears.forEach((e,i)=>{ const q=i?-1:1; e.position.set(q*.225,.265,.10); e.rotation.set(-.15-.5*wind,q*(.25+.55*wind),q*(-.42+.50*wind+.30*Math.min(1,wind)*Math.sin(t*16+i*1.9)+.04*Math.sin(t*1.7+i)),'YXZ'); });
      const kick=.10*Math.sin(t*9)*air*(1-idle); [-1.20,-1.05,1.18,1.34].forEach((a,i)=>{ const walk=[-.85,.12,.18,-.20][i]*step; pig.legs[i].rotation.x=mix(a*air+kick*(i%2?1:-1)+walk,[.12,-.04,-.30,-.22][i],idle); }); pig.legs.forEach((m,i)=>{ m.position.y=(i>1?-.23:-.25)+(i?0:.10*step)+(i>1?-.045:.045)*idle; });

      if (!orbit) {
        const size=Math.max(1,.0050*g); T.set(jx*g,0,jz*g); decks[1].visible=idle<.5; decks[1].position.set(T.x,GROUND-GROUND*size,T.z); decks[1].rotation.y=f+Math.PI; decks[1].scale.setScalar(size); u.uHigh.value=smooth(120,2600,P.y); u.uHaze.value=2600+P.y*26+g*.02; cat.pose(t); if (cat.head) { cat.head.rotation.x-=.20; cat.head.rotation.y+=.12; }
        const near=smooth(1.9,1.45,l), slim=smooth(1.1,.72,see.wide); see.turn=mix(mix(.20,.24,big),.62,idle)+.02*Math.sin(t*.17); see.tilt=mix(mix(.09,.17,smooth(.8,1.7,l))+.10*smooth(3.2,5.5,l),.17,idle); see.near=.3; see.far=200000;
        const R=1.45+.55*smooth(2.4,4.4,l); for (const q of [-1,1]) { put(P.x+q*R*Math.cos(see.turn),P.y-.2,P.z-q*R*Math.sin(see.turn)); } put(P.x,P.y+.95,P.z); put(P.x,P.y-1.05,P.z);
        if (idle<1) { // eerst staan beide randen in beeld, later de verte
          const at=(A,x,y,z,w)=>{ w*=Math.min(1,500/Math.hypot(x-A.x,y-A.y,z-A.z)); put(mix(A.x,x,w),mix(A.y,y,w),mix(A.z,z,w)); }, w=(1-idle); at(P,-mix(2.6,1.1,smooth(.3,1.5,l)),-.2,0,w*near); at(P,-.6,-1.6-.6*smooth(.6,1.4,l),1.4,w*near); at(P,T.x+jx*2.4*size,.1*size,T.z+jz*2.4*size,w*mix(1,.62,slim*smooth(1.6,2.4,l))); at(P,T.x,T.y-.6,T.z,w*near); if (l>1.6) at(P,P.x+jx*9-3,P.y-3.2,P.z+jz*9,w*smooth(1.6,2.2,l)); }
        if (idle) { put(P.x-.4*idle,P.y+mix(.95,1.25,idle),P.z); put(P.x+mix(0,1.9,idle),P.y-mix(.9,1.75,idle),P.z); }
        const r=clamp(7+g*.55,7,46), c=sun.shadow.camera, cx=clamp(P.x,-4,30), cz=clamp(P.z*.6,-22,0); sun.target.position.set(cx,GROUND,cz); sun.position.copy(sun.target.position).addScaledVector(SUN,150); if (Math.abs(range-r)>.02) { range=r; Object.assign(c,{ left:-r,right:r,top:r,bottom:-r,near:10,far:330 }); c.updateProjectionMatrix(); sun.shadow.normalBias=.012+r*.0009; }
      } else {
        const q=(l-ORBIT)/(9-ORBIT), e=smooth(0,1,q); see.turn=.30+.03*Math.sin(t*.12); see.tilt=.06; see.near=.1; see.far=2000;
        for (const a of [-1,1]) { put(a*2.15,0,0); put(0,a*1.65,0); }
        const lay=(o,D,sx,sy)=>{ sx*=clamp(see.wide/1.32,.62,1.2); const c=Math.cos(see.turn), s=Math.sin(see.turn); o.position.set(-s*D+c*sx*D*.42,sy*D*.32,-c*D-s*sx*D*.42); }; lay(earth.all,mix(74,300,e),mix(-.1,-.62,e),mix(-2.35,-.62,e)); earth.all.rotation.set(.3,t*.01+1,.2); earth.sync(); lay(moon,mix(120,34,q),mix(.72,-.70,smooth(.1,1,q)),mix(.62,.60,q)); moon.scale.setScalar(mix(6,4.6,q)); moon.rotation.y=.4+t*.012; lay(rock,mix(260,84,e),mix(.86,.74,e),mix(-.02,.46,e)); rock.scale.setScalar(6.5); rock.rotation.set(.2,t*.02,0); far.position.copy(rock.position).add(V(1.9,6.4,1.2)); far.scale.setScalar(.62); far.rotation.set(.12,2.6,-.2);
        sun.target.position.set(0,0,0); sun.position.copy(SUN).multiplyScalar(60); const c=sun.shadow.camera; if (range!==3) { range=3; Object.assign(c,{ left:-3,right:3,top:3,bottom:-3,near:20,far:100 }); c.updateProjectionMatrix(); sun.shadow.normalBias=.015; }
      }
    }};
}
