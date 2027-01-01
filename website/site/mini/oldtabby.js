/* Een rode kater van rond de tafel af: zittend, met zijn neus naar +z, in echte vacht. Jong heeft hij een rond kopje; met de jaren
   wordt hij grijs, krijgt hij wenkbrauwen en ten slotte een baard waar geen eind aan komt. De grond ligt op y = 0; hij is ruim twee hoog. */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { V, clamp } from '../worlds.js';
import { smooth } from './diorama.js';
import { coat, pelt } from './fur.js';
import { tau } from './kit.js';
import { shadows } from './optics.js';

const GINGER='#e0893f', PALE='#f7dcb4', WHITE='#fff6e8', mix=(a,b,k)=>a+(b-a)*k;
const rough=(x,y,z)=>(noise(x*9,y*6,z*9)-.5)*.045+(noise(x*21,y*13,z*21)-.5)*.018;
const body=()=>{ const c=new Clay(GINGER,.13);
  // Achterlijf en dijen breed op het kussen, borst recht omhoog, twee voorpoten naast elkaar.
  c.ball([0,.50,-.30],[.66,.52,.62]).ball([0,.92,-.08],[.47,.56,.44]).ball([.46,.34,-.06],[.27,.36,.46],{ both:true,rot:[.12,0,-.08] }).ball([.50,.10,.34],[.17,.10,.27],{ both:true,k:.07,c:WHITE,edge:.09 })
    .ball([0,1.02,.20],[.36,.46,.25],{ c:PALE,edge:.14 }).limb([.185,.86,.24],[.165,.14,.42],.165,.115,{ both:true,k:.09 }).ball([.165,.095,.50],[.135,.095,.185],{ both:true,k:.05,c:WHITE,edge:.07 })
    .limb([0,1.10,-.02],[0,1.52,.08],.35,.27).slab([0,-.40,0],[3,.80,4],.02,{ cut:true,k:.04 })
    .paint([0,.98,.44],[.24,.52,.22],WHITE,{ soft:.6 }).rough((x,y,z)=>rough(x,y,z)*clamp(y*9));
  return join([[c.build({ cell:.068,box:[-.95,-.05,-1.1,.95,1.75,.85],floor:0,shade:.75 })]]); };
// De staart ligt om de poten heen.
const tail=()=>{ const c=new Clay(GINGER,.07); c.tube([[-.42,.15,-.70],[-.82,.13,-.42],[-.90,.12,.05],[-.72,.12,.46],[-.38,.12,.70],[-.02,.12,.76]],[.13,.135,.135,.13,.12,.085],{ k:.06 }).ball([-.0,.12,.76],[.12,.09,.09],{ c:WHITE,edge:.08 }).rough((x,y,z)=>rough(x,y,z)*.8); return join([[c.build({ cell:.060,box:[-1.12,-.04,-.92,.18,.34,.94],floor:0,shade:.5 })]]); };
function head() {
  const h=new Clay(GINGER,.06);
  h.ball([0,.05,.0],[.325,.272,.275]).ball([.175,-.065,.075],[.175,.160,.165],{ both:true }).limb([0,.085,.22],[0,-.015,.325],.085,.062,{ k:.07,c:PALE,edge:.06 }).ball([.068,-.080,.300],[.092,.078,.080],{ both:true,k:.035,c:WHITE,edge:.05 }).ball([0,-.150,.250],[.090,.062,.080],{ k:.03,c:WHITE,edge:.04 })
    .limb([.185,.18,-.02],[.268,.405,-.04],.145,.026,{ both:true,k:.05 }).limb([.12,.21,-.03],[.245,.385,-.04],.085,.026,{ both:true,k:.04 }).ball([.208,.285,.070],[.066,.106,.05],{ both:true,cut:true,k:.03,rot:[-.1,0,-.28] })
    .paint([0,-.13,.27],[.19,.12,.2],WHITE,{ soft:.4 }).paint([.135,.062,.25],[.095,.085,.12],PALE,{ both:true,soft:.5,power:.85 }).paint([.208,.282,.045],[.066,.112,.05],'#eba79a',{ both:true,soft:.45,power:.85 })
    .rough((x,y,z)=>rough(x*1.6,y*1.6+1,z*1.6)*.42*clamp((.27-z)*5));
  return join([[h.build({ cell:.0295,box:[-.48,-.36,-.34,.48,.46,.44],shade:.62 })]]);
}
function face() {
  const f=[[orb(0,-.030,.383,.042,.027,.025,[-.25,0,0],16),'#d98078',{ gloss:.55 }],[wire([[0,-.048,.392],[0,-.084,.391]],.0052),'#7a4632'],[wire([[-.128,-.100,.352],[-.095,-.128,.374],[-.044,-.122,.392],[0,-.088,.397],[.044,-.122,.392],[.095,-.128,.374],[.128,-.100,.352]],.0062,6,34),'#7a4632']];
  for (const k of [-1,1]) { f.push([orb(k*.135,.068,.240,.079,.073,.053,[0,k*.3,k*.16],20),'#3a2018'],[orb(k*.137,.068,.253,.069,.065,.050,[0,k*.3,k*.12],20),'#c8a23a',{ gloss:.95 }],[orb(k*.141,.066,.2930,.030,.048,.0145,[0,k*.3,0],14),'#0d0a08',{ gloss:1 }],[orb(k*.143-.017,.088,.3035,.0125,.0125,.007,undefined,8),[4,4,4]]);
    for (let i=0; i<4; i++) f.push([wire([[k*.10,-.065-i*.013,.355],[k*.28,-.035-i*.026,.37],[k*.54,-.055-i*.060,.29-.02*i]],.0030,4,9),'#ffffff']); }
  return join(f);
}
const lids=()=>join([-1,1].flatMap(k=>[[new THREE.SphereGeometry(1,18,10,0,tau,0,1.08).scale(.0745,.0700,.0540).rotateX(.30).rotateZ(-k*.10).translate(k*.137,.0695,.2535),'#e3a25e'],[new THREE.SphereGeometry(1,18,10,0,tau,0,.66).scale(.0745,.0700,.0540).rotateX(Math.PI-.62).translate(k*.137,.0665,.2535),'#f0c792']]));
// Witte wenkbrauwen, plukje voor plukje.
const brows=()=>join([-1,1].flatMap(k=>Array.from({ length:12 },(_,i)=>{ const u=i/11, x=k*(.055+.16*u), y=.150+.030*Math.sin(u*Math.PI), z=.292-.055*u; return [new THREE.ConeGeometry(.015,1,4).translate(0,.5,0).scale(1,.13+.07*Math.sin(u*3+i),1).rotateX(.95).rotateZ(-k*(.35+u*.95)).translate(x,y,z),i%3?'#ffffff':'#ece6dc']; })));
const hat=()=>{ const L=[], g=new THREE.ConeGeometry(.170,.42,28,14,true), P=g.attributes.position, c=[], a=new THREE.Color('#7b4bb8'), b=new THREE.Color('#ffd257'); for (let i=0; i<P.count; i++) { const w=Math.sin(Math.atan2(P.getX(i),P.getZ(i))*2+P.getY(i)*22); const q=w>.35?b:a; c.push(q.r,q.g,q.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); L.push([g.translate(0,.21,0),null,{ gloss:.25 }]); for (let i=0; i<20; i++) { const t=i/20*tau; L.push([orb(Math.sin(t)*.172,.010,Math.cos(t)*.172,.028,.024,.028,undefined,7),i%2?'#fff3df':'#ffe39a']); } for (let i=0; i<22; i++) { const y=1-2*(i+.5)/22, t=i*2.4, r=Math.sqrt(1-y*y); L.push([new THREE.ConeGeometry(.020,.085,4).rotateX(Math.PI/2).lookAt(new THREE.Vector3(Math.sin(t)*r,y,Math.cos(t)*r)).translate(Math.sin(t)*r*.035,.435+y*.035,Math.cos(t)*r*.035),i%2?'#ff8fa0':'#ffd9c8']); } return join(L); };

/* Vacht met strepen; uAge maakt eerst de snuit grijs en later de hele kat. */
const TABBY=`uniform float uAge; float band(float s){ return smoothstep(.30,.72,s); }\n`;
const aged=mask=>`{ float l=dot(diffuseColor.rgb,vec3(.35,.5,.15)); vec3 grey=vec3(.80,.775,.75)*(.42+.72*l); float g=clamp(uAge*1.9*(${mask})+uAge*uAge*.62,0.,.94); diffuseColor.rgb=mix(diffuseColor.rgb,grey,g); }`;
const STRIPE=k=>`diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.44,.32),clamp(${k},0.,1.));`;
const HEAD=`{ vec3 p=vFur; float w=fn(p*9.)*.8; float brow=band(sin(p.x*44.+w*.4+1.57)*.5+.5)*smoothstep(.10,.17,p.y)*smoothstep(.36,.26,abs(p.x)*1.4+p.y*.2)*smoothstep(-.25,.05,p.z), cheek=band(sin((p.y*1.0-abs(p.x)*.55)*46.+w)*.5+.5)*smoothstep(.17,.23,abs(p.x))*smoothstep(.20,.12,p.y), back=band(sin(p.z*30.+w*2.)*.5+.5)*smoothstep(.0,-.12,p.z); ${STRIPE('brow*.85+cheek*.8+back*.8')} ${aged('smoothstep(.10,.0,length((p-vec3(0.,-.08,.30))*vec3(.55,.75,.6))-.05)+.8*smoothstep(.09,.03,length(vec2(abs(p.x)-.135,p.y-.07))-.05)*step(0.,p.z)')} }`;
const BODY=`{ vec3 p=vFur; float w=fn(p*4.)*1.7, side=smoothstep(.16,.36,abs(p.x)+max(0.,-p.z)*.6); float s=band(sin(p.y*15.+w+p.z*3.)*.5+.5)*side*smoothstep(.14,.30,p.y), leg=band(sin(p.y*24.+w*.5)*.5+.5)*smoothstep(.22,.30,p.z)*smoothstep(.80,.6,p.y)*smoothstep(.18,.26,p.y)*.7; ${STRIPE('s*.85+leg')} ${aged('.55*smoothstep(.35,.0,length((p-vec3(0.,1.05,.42))*vec3(1.,.6,1.))-.2)')} }`;
const TAIL=`{ vec3 p=vFur; float a=atan(p.x+.25,p.z+.1); ${STRIPE('band(sin(a*13.)*.5+.5)*.85*smoothstep(.02,-.12,p.x)')} ${aged('.15')} }`;

/* De baard: een taps kleed van haar dat van de kin naar beneden hangt en over elke rand van de taart buigt. */
const ROWS=56, COLS=13;
function whiskerfall(uAge) {
  const n=ROWS*COLS, g=new THREE.BufferGeometry(), idx=[], col=new Float32Array(n*3).fill(1); for (let j=0; j<ROWS-1; j++) for (let i=0; i<COLS-1; i++) { const p=j*COLS+i; idx.push(p,p+COLS,p+1,p+1,p+COLS,p+COLS+1); }
  for (const [k,s] of [['position',3],['normal',3],['lock',2]]) g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*s),s)); g.setAttribute('color',new THREE.BufferAttribute(col,3)); g.setIndex(idx);
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,side:THREE.DoubleSide,roughness:.85 }); m.onBeforeCompile=s=>{ s.uniforms.uAge=uAge; s.vertexShader='attribute vec2 lock; varying vec2 vLock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLock=lock;');
    s.fragmentShader='varying vec2 vLock; float bh(float x){ return fract(sin(x*91.7)*4373.1); }\n'+s.fragmentShader.replace('#include <color_fragment>',`float u=vLock.x*6.+.7*sin(vLock.y*1.3+vLock.x*2.), id=floor(u), f=fract(u)-.5, th=vLock.x*46.+sin(vLock.y*1.9+id)*1.6, fine=mix(.5,.5+.5*sin(th),smoothstep(2.2,.9,fwidth(th))); float left=vLock.y; if (abs(f)>.5) discard;
      vec3 c=mix(vec3(.34,.33,.35),vec3(.90,.91,.95),.12+.88*(1.-4.*f*f)); c*=.80+.26*fine; c*=.92+.12*bh(id); diffuseColor.rgb=c;`); }; m.customProgramCacheKey=()=>'baard'; shadows(m);
  const mesh=new THREE.Mesh(g,m); mesh.castShadow=mesh.receiveShadow=true; mesh.frustumCulled=false;
  // path: punten van kin tot punt; wide: halve breedte.
  return { mesh,lay(path,wide,t) { const curve=new THREE.CatmullRomCurve3(path,false,'centripetal'), P=g.attributes.position, L=g.attributes.lock, len=curve.getLength(), q=V(), d=V(); for (let j=0; j<ROWS; j++) { const v=j/(ROWS-1); curve.getPointAt(v,q); curve.getTangentAt(v,d); const w=wide*Math.min(1,.55+v*7)*(.86+.42*v)*(1+.16*Math.sin(v*len*1.05+1))*Math.sqrt(Math.max(.0,1-v**2.6))+.004, ny=-d.z, nz=d.y; for (let i=0; i<COLS; i++) { const u=i/(COLS-1)*2-1, o=.34*wide*(1-u*u)*(.45+.55*Math.min(1,v*6))+.012*Math.sin(u*9+v*len*3+t*.8), k=j*COLS+i; P.setXYZ(k,q.x+u*w+.22*wide*Math.sin(v*len*.62+u*.5)*Math.min(1,v*4),q.y+ny*-o,q.z-nz*o*1.0+(1-Math.min(1,v*8))*-.10*u*u); L.setXY(k,u,v*len); } } P.needsUpdate=L.needsUpdate=true; g.computeVertexNormals(); g.attributes.normal.needsUpdate=true; } };
}

let made; const part=(k,f)=>()=>{ made??={}; return made[k]??=f(); };
export const TABBY_PARTS=[part('body',body),part('tail',tail),part('head',head),part('face',face),part('lids',lids),part('brows',brows),part('hat',hat)];
export function oldTabby(parent,kit,skin) {
  TABBY_PARTS.forEach(f=>f()); const { group,mesh }=kit, all=group(parent), uAge={ value:0 }, uniforms={ uAge }, bare=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false }); shadows(bare);
  const furry=(p,g,o)=>{ const m=pelt({ head:TABBY,uniforms,layers:6,...o }); shadows(m); const c=coat(p,g,m); c.receiveShadow=true; const s=mesh(p,g,bare); s.castShadow=true; return c; }, put=(p,g,...at)=>{ const m=mesh(p,g,skin,...at); m.castShadow=m.receiveShadow=true; return m; };
  const torso=group(all); furry(torso,made.body,{ fluff:.060,grain:[88,36,88],comb:[0,-.85,.1],tint:BODY }); const swish=group(all); furry(swish,made.tail,{ fluff:.070,grain:[60,70,60],comb:[.3,-.1,.3],tint:TAIL });
  const neck=group(all,0,1.62,.16), skull=group(neck); skull.scale.set(1.54,1.40,1.46); furry(skull,made.head,{ fluff:.026,grain:[115,85,62],comb:[0,-.25,-.6],layers:7,tint:HEAD }); put(skull,made.face); const shut=put(skull,made.lids), brow=put(skull,made.brows), cap=put(skull,made.hat,.02,.285,-.02); cap.rotation.set(-.06,0,-.16);
  const beard=whiskerfall(uAge); all.add(beard.mesh); let laid='';
  return { all,neck,
    /* years: het getal; route(lengte): waar de baard langs hangt, in de maat van de kat. */
    update(years,t,route) {
      const l=Math.log10(Math.max(1,years)), young=years?smooth(.62,0,l):0, grey=years?smooth(.55,2.7,l):.12, long=years?smooth(2.15,8.6,l):0; uAge.value=grey;
      all.scale.setScalar(mix(1,.56,young)); neck.scale.setScalar(mix(1,1.36,young)); neck.position.y=mix(1.62,1.56,young);
      torso.scale.set(1+.006*Math.sin(t*1.6),1+.012*Math.sin(t*1.6),1+.006*Math.sin(t*1.6)); swish.rotation.y=.02*Math.sin(t*.7); neck.rotation.set(.10+.012*Math.sin(t*.7)+.10*young,.05*Math.sin(t*.33),.05+.02*Math.sin(t*.5)); neck.position.y+=.010*Math.sin(t*1.6);
      shut.visible=young<.5; brow.scale.setScalar(1); brow.visible=grey>.18; const s=smooth(.18,.95,grey); brow.scale.set(1,mix(.75,1.0,s),mix(.70,1.25,s)); brow.position.set(0,mix(.04,.0,s),mix(.08,-.05,s));
      beard.mesh.visible=long>.001; if (long>.001) { const key=long.toFixed(3)+Math.floor(t*12); if (key!==laid) { laid=key; const r=route(long); beard.lay(r.path,r.wide,t); } } return long;
    } };
}
