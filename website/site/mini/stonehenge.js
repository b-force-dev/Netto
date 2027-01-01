/* Stonehenge bij zonsopkomst, zoals het er in 1915 bij stond: half ingestort. Elk pond is een gouden munt op het gras.
   De hoop heeft altijd de inhoud van de gok: een handje munten, een berg, en ten slotte een gouden vlakte waar alleen de hoogste stenen nog uit steken. */
import * as THREE from 'three';
import { Clay, join, noise } from '../clay.js';
import { V, calm, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { tau } from './kit.js';
import { refit } from './narrow.js';
import { firmament, land, outdoors, sunlight, tufts, weather } from './openfield.js';
import { lens } from './optics.js';

const RING=3.15, MIDDLE=-1.35, SUN=V(-.21,.145,-.97).normalize(); // laag achter de stenen, links
/* Eén verweerde steen: een blok met ronde hoeken, deuken en taps toelopende top. Basis op y = 0. */
function stone(seed,w,h,d,flat=0) {
  const c=new Clay('#ffffff',.06), q=i=>rnd(seed*13+i)-.5, side=Math.sign(q(4))||1;
  c.slab([0,h*.5,0],[w,h,d],.045,{ rot:[q(1)*.05,0,q(2)*.04] });
  if (!flat) {
    // Afgebroken schouder, een hap uit de flank en een taps toelopende top.
    c.slab([w*.62*side,h*(1.04+q(5)*.05),0],[w*.75,h*.22,d*2],.03,{ cut:true,k:.07,rot:[0,0,-.55*side] }).ball([-w*.74*side,h*(.5+q(6)*.4),d*.1],[w*.3,h*.26,d*.9],{ cut:true,k:.1 }).slab([-w*.62*side,h*.98,0],[w*.3,h*.5,d*2],.03,{ cut:true,k:.1,rot:[0,0,.12*side] });
  } else c.slab([w*.55*side,h*1.05,0],[w*.4,h*.35,d*2],.03,{ cut:true,k:.05,rot:[0,0,-.3*side] });
  c.ball([q(7)*w,h*(.55+q(8)*.5),d*.72],[w*.3,h*.2,d*.32],{ cut:true,k:.1 });
  c.rough((x,y,z)=>.06*(noise(x*2.6+seed*7,y*1.6,z*2.6)-.5)+.035*(noise(x*9+seed,y*4,z*9)-.5)+.02*(noise(x*17,y*9+seed,z*17)-.5));
  return c.build({ cell:.064,box:[-w*.75,-.08,-d*.85,w*.75,h*1.14,d*.85],floor:0,shade:.8,reach:5 });
}
function henge() {
  const up=[1,2,3,4].map(i=>stone(i,.54,1.42,.34)), tall=[5,6].map(i=>stone(i,.62,2.2,.42)), lintel=[7,8].map(i=>stone(i,1.04,.3,.4,1)), blue=[9,10].map(i=>stone(i,.3,.66,.24)), list=[];
  const put=(g,x,y,z,turn,{ s=[1,1,1],lean=0,roll=0 }={})=>list.push([g.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z+MIDDLE),new THREE.Quaternion().setFromEuler(new THREE.Euler(lean,turn,roll,'YXZ')),new THREE.Vector3(...s)))]);
  const N=20, at=(i,r=RING)=>{ const a=i/N*tau; return [Math.sin(a)*r,Math.cos(a)*r,a]; };
  // De ring: vooraan links staat nog een stuk met dekstenen, daarna steeds meer gaten.
  for (const [i,lean] of [[-3,.02],[-2,-.02],[-1,.01],[0,0],[2.2,.06],[4,0],[5,0],[8,0],[9,0],[11,.02],[12,0],[14,-.04]]) { const [x,z,a]=at(i); put(up[(Math.round(i)+40)%4],x,0,z,a+(rnd(i+9)-.5)*.12,{ lean,s:[1,.95+.1*rnd(i+3),1] }); }
  for (const i of [-2.5,-1.5,-.5,4.5,8.5,11.5]) { const [x,z,a]=at(i); put(lintel[Math.abs(Math.floor(i))%2],x,1.37,z,a,{ s:[i>0?.98:1,1,1] }); }
  const [fx,fz]=at(3.1,RING+.2); put(up[1],fx+.45,.2,fz+.1,.35,{ roll:Math.PI/2-.04,s:[.8,.7,.9] });
  // Binnen: het hoefijzer van drieling-stenen.
  const trio=(x,z,turn,full=true,s=1)=>{ const c=Math.cos(turn), n=Math.sin(turn); for (const q of full?[-1,1]:[1]) put(tall[q>0?0:1],x+c*q*.46,0,z-n*q*.46,turn,{ s:[.92,s,1],lean:q*.012 }); if (full) put(lintel[1],x,2.14*s,z,turn,{ s:[1.5,1.2,1.1] }); };
  trio(-1.75,-.2,.95); trio(.15,-1.5,0,true,1.14); trio(1.75,-.5,-.75); trio(1.55,1.0,-1.2,false,.96);
  for (const [x,z,s,t] of [[.45,.5,1,.3],[.95,.15,.9,-.5],[-.75,.6,.8,.8]]) put(blue[x>0?0:1],x,0,z,t,{ s:[1,s,1] });
  return join(list);
}
const HASH=`float hh(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float hn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }\n`;
// Zandsteen met regenstrepen, donkere barsten en korstmos.
function sarsen() {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.92 });
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vUp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUp=normal;');
    sh.fragmentShader='varying vec3 vUp;\n'+HASH+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float big=hn(vAt*1.7+3.), streak=hn(vec3(vAt.x*7.,vAt.y*1.1,vAt.z*7.)), fine=hn(vAt*19.), moss=smoothstep(.56,.72,hn(vAt*4.3+9.)*.7+.3*hn(vAt*15.));
        vec3 c=mix(vec3(.32,.275,.265),vec3(.70,.61,.53),big*.45+streak*.55); c*=.8+.38*fine; c=mix(c,vec3(.17,.14,.16),smoothstep(.62,.8,hn(vec3(vAt.x*5.,vAt.y*2.2,vAt.z*5.)+20.))*.6);
        c=mix(c,vec3(.62,.52,.2),moss*.5*smoothstep(-.2,.6,vUp.y+.3)); c=mix(c,vec3(.24,.3,.13),smoothstep(.34,.0,vAt.y)*.6); diffuseColor.rgb*=c;`)
      .replace('#include <normal_fragment_maps>',`{ float hgt=.05*streak+.022*fine+.03*big; vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),ra=cross(py,normal),rb=cross(normal,px); float dt=dot(px,ra); normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(hgt)*ra+dFdy(hgt)*rb)); }`);
  };
  return m;
}
const SKY=`const vec3 SUN=vec3(${SUN.toArray().map(v=>v.toFixed(4))});
  float near(vec3 d){ return max(0.,dot(normalize(d),SUN)); }
  vec3 air(vec3 d){ float s=near(vec3(d.x,max(d.y,0.),d.z)); return mix(hex(176.,112.,128.),hex(255.,176.,104.),pow(s,2.2)); }
  vec3 heaven(vec3 d){ float h=max(d.y,0.), s=near(d); vec3 c=mix(air(d),mix(hex(150.,92.,138.),hex(255.,150.,104.),pow(s,3.)),smoothstep(0.,.13,h)); c=mix(c,hex(72.,62.,128.),smoothstep(.10,.52,h)); c=mix(c,hex(36.,38.,92.),smoothstep(.45,1.,h));
    vec2 q=vec2(atan(d.x,-d.z)*.55+time*.0008,h*2.6); float n=textureLod(grain,q*vec2(.55,1.),1.).r*.62+textureLod(grain,q*vec2(1.3,3.4)+.3,1.).g*.38, k=smoothstep(.50,.68,n)*smoothstep(.02,.10,h)*smoothstep(.75,.3,h); c=mix(c,mix(hex(206.,112.,132.),hex(255.,196.,128.),pow(s,2.)+.25*smoothstep(.68,.52,n)),k*.75);
    c+=hex(255.,170.,80.)*(.55*pow(s,26.)+.16*pow(s,6.)); return mix(c,vec3(1.45,1.18,.72),smoothstep(.99885,.99915,s)); }`;

/* ---------- goud ---------- */
const COIN=.105, THICK=.030, MOST=850, LOOSE=12, C=2.15; // C: zo hoog komt het goud hooguit tussen de stenen
// Straal van de hoop: eerst losse munten, dan een hoop die elke stap flink breder wordt en tussen de stenen door stroomt, en daarna trager de vlakte op.
const spread=n=>{ const r=n<100?.122*Math.cbrt(n):.566*(n/100)**.43; return r<8?r:8*(r/8)**.73; };
const middle=R=>{ const k=smooth(1.2,8,R); return [.35*(1-k),3.0-3.6*k]; };
const dune=(x,z)=>.55*noise(x*.33+4,1,z*.33)+.3*noise(x*.11,5,z*.11+9);
// Storthelling aan de rand, naar het midden toe steeds vlakker; x en z vanaf het midden van de hoop.
const rise=(x,z,R)=>{ const d=Math.sqrt(x*x+z*z+.012*R*R)-.1095*R, e=R*(1+.07*Math.sin(Math.atan2(x,z)*3+1)+.05*Math.sin(Math.atan2(x,z)*7)); return d>=e?0:C*(1-Math.exp(-.62*(e-d)/C))*(.78+.5*dune(x,z)*smooth(1,7,R)+.22*(1-smooth(1,7,R))); };
const coin=()=>new THREE.LatheGeometry([[0,-.5],[1,-.5],[1,.5],[.82,.62],[.74,.40],[0,.40]].map(([x,y])=>new THREE.Vector2(x*COIN,y*THICK)),10);
// Munten op een hoop, van boven: de huid van een grote berg.
let art;
function coins() {
  if (art) return art; const S=512, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d'); x.fillStyle='#5a3206'; x.fillRect(0,0,S,S);
  for (let i=0; i<620; i++) { const X=rnd(i*3+1)*S, Y=rnd(i*7+2)*S, r=23, a=rnd(i*11)*Math.PI, q=.55+.45*rnd(i*13), l=.55+.5*i/620*(.5+.5*rnd(i*5)); for (const dx of [-S,0,S]) for (const dy of [-S,0,S]) { if (X+dx<-r||X+dx>S+r||Y+dy<-r||Y+dy>S+r) continue;
    const put=(k,o,f)=>{ x.beginPath(); x.ellipse(X+dx,Y+dy+o,r*k,r*k*q,a,0,tau); x.fillStyle=f; x.fill(); }; put(1.06,4,'rgba(60,28,0,.55)'); put(1,0,`rgb(${[255*l,206*l,92*l].map(Math.round)})`); put(.80,0,`rgb(${[214*l,154*l,48*l].map(Math.round)})`); put(.72,1,`rgb(${[246*l,190*l,76*l].map(Math.round)})`); } }
  art=new THREE.CanvasTexture(c); art.colorSpace=THREE.SRGBColorSpace; art.wrapS=art.wrapT=THREE.RepeatWrapping; art.anisotropy=8; return art;
}

let shapes;
export function stonehenge(root,kit,item) {
  shapes??={ stones:henge(),coin:coin() };
  const scene=root.parent, { group,mesh,batch,sign }=kit, w=weather(SKY,.0026); w.u.skin={ value:coins() };
  const aim=sunlight(scene,{ from:SUN.toArray(),color:'#ffb877',power:6.5,size:9,sky:'#d9c4cc',ground:'#8a6c50',fill:2.1,rim:.9,rimColor:'#ffd0b0',map:1024,soft:4 }); scene.children.filter(o=>o.isLight)[2].position.set(5,6,9); scene.children.forEach(o=>{ if (o.castShadow&&o.shadow) o.shadow.intensity=.5; }); // de lange schaduw blijft zacht, anders staat er een rechte streep in het gras; zacht weerlicht van de lucht achter je
  firmament(root,w); scene.background=new THREE.Color('#5a3a5c');
  const hill=(x,z)=>{ const r=Math.hypot(x,z); return smooth(26,150,r)*(9*noise(x*.011+3,1,z*.011+5)+2.5*noise(x*.04,4,z*.04)-2.5)+smooth(150,600,r)*34*noise(x*.004+8,2,z*.004); };
  land(root,w,{ height:hill,key:'krijt',colour:`{ vec2 p=vAt.xz; float t=length(vSee), a=texture2D(grain,p*.031).r, b=texture2D(grain,p*.17+.3).g, c=mix(.5,texture2D(grain,p*.83).r,smoothstep(50.,8.,t)), d=mix(.5,texture2D(grain,p*3.1).g,smoothstep(16.,4.,t));
    vec3 g=mix(hex(72.,104.,44.),hex(150.,158.,74.),a*.4+b*.35+c*.25)*(.62+.6*c+.45*d); float worn=smoothstep(.56,.70,b*.55+c*.45+.16*smoothstep(4.6,1.,length(p-vec2(0.,-1.))))*smoothstep(9.,4.,length(p)); g=mix(g,hex(150.,122.,84.)*(.7+.6*d),worn*.7);
    vec2 f=floor(p*vec2(.011,.016)+.13*sin(p.yx*.017)); float k=fract(sin(dot(f,vec2(12.9,78.2)))*437.5); vec3 far=k<.4?hex(112.,118.,58.):k<.7?hex(168.,140.,76.):hex(84.,96.,52.); g=mix(g,far*(.8+.4*b),smoothstep(60.,130.,length(p))); diffuseColor.rgb=g; }` });
  // Gras in de strijklichtzon; waar mensen lopen en vlak voor de kijker minder.
  const spots=[]; for (let i=0; spots.length<1550&&i<9000; i++) { const z=8.6-17*rnd(i*3+1)**1.1, x=(rnd(i*5+2)-.5)*(7+(9-z)*1.25), bare=noise(x*.5+2,3,z*.5); if (bare<.30||Math.hypot(x,z-7.5)<.9) continue; spots.push([x,hill(x,z),z,.5+.55*rnd(i*7)*bare*1.5,['#8fae4a','#a9b456','#749a40','#c0b862'][i%4]]); } tufts(root,w,spots,{ h:.24,wide:.0085,spread:.17,blades:8 });
  const stones=mesh(root,shapes.stones,outdoors(sarsen(),w,{ key:'zandsteen' })); stones.castShadow=stones.receiveShadow=true;
  // Alleen op het startscherm: tekens die in de stenen zijn uitgehakt.
  if (item.signs) for (const [m,i,y,size] of [['+',-2.02,.86,.27],['×',-1,.92,.27],['÷',.02,.8,.27]]) { const a=i/20*tau, g=group(root,Math.sin(a)*RING,y,Math.cos(a)*RING+MIDDLE); g.rotation.y=a; sign(g,'#54443f',m,0,0,.175,size,.03); }

  // Goud spiegelt de lucht: dat maakt het metaal. De berg eronder heeft munten als huid.
  const shine=(k,g)=>`{ vec3 see=normalize(vSee), up=normalize((vec4(normal,0.)*viewMatrix).xyz), r=reflect(see,up); vec3 sky=min(heaven(normalize(vec3(r.x,abs(r.y)+.02,r.z))),vec3(.95)); sky=mix(sky,vec3(dot(sky,vec3(.45))),.45)+.16; if (r.y<0.) sky*=.42; totalEmissiveRadiance+=diffuseColor.rgb*sky*${k}+vec3(1.,.62,.2)*${g}*pow(max(0.,dot(r,SUN)),14.); }`;
  const gold=outdoors(new THREE.MeshStandardMaterial({ color:'#ffcf52',roughness:.42,metalness:.3 }),w,{ glow:shine('1.1','.55'),key:'munt' });
  const pile=outdoors(new THREE.MeshStandardMaterial({ color:'#fff2d2',roughness:.9,metalness:0 }),w,{ head:'uniform sampler2D skin;',colour:'{ vec2 p=vAt.xz+vec2(.3,.2)*vAt.y; vec3 a=texture2D(skin,p*.44).rgb, b=texture2D(skin,p*.13+.4).rgb; diffuseColor.rgb=mix(a,mix(a,b,.5)*1.08,smoothstep(12.,40.,length(vSee))); }',glow:shine('1.15','.06'),key:'berg' });
  const hoard=group(root,0,0,0), A=44, B=84, bed=new THREE.BufferGeometry(); { const pos=new Float32Array((A+1)*B*3), idx=[]; for (let i=0; i<A; i++) for (let j=0; j<B; j++) { const p=i*B+j, q=i*B+(j+1)%B; idx.push(p,p+B,q,q,p+B,q+B); } bed.setAttribute('position',new THREE.BufferAttribute(pos,3)); bed.setIndex(idx); bed.computeVertexNormals(); }
  const skin=mesh(hoard,bed,pile), money=batch(hoard,shapes.coin,gold,MOST), tint=['#ffffff','#fff0cc','#ffe0a4','#fffae8']; skin.frustumCulled=false; skin.castShadow=skin.receiveShadow=money.mesh.receiveShadow=true;
  function heap(n) {
    const R=spread(n), [cx,cz]=middle(R), P=bed.attributes.position, few=n<=MOST, count=few?Math.ceil(n-1e-6):MOST; skin.visible=n>LOOSE; hoard.visible=n>0;
    if (skin.visible) { const curl=R<6?1:1+2.2*smooth(6,60,R); for (let i=0; i<=A; i++) for (let j=0; j<B; j++) { const a=j/B*tau, r=R*1.13*(i/A)**curl, x=Math.sin(a)*r, z=Math.cos(a)*r, h=rise(x,z,R); P.setXYZ(i*B+j,cx+x,h-(h>0?.02:.05)+hill(cx+x,cz+z),cz+z); } P.needsUpdate=true; bed.computeVertexNormals(); }
    // Munt i ligt op de hoop zoals die was toen hij viel; er komt dus alleen iets bij. Bij veel munten liggen ze over de hele berg, dichtbij het meest.
    money.update(count,(o,i)=>{ const own=few?spread(i+1.5)*.97+.055*Math.min(1,i):R, edge=i%9===0&&i>20, a=i*2.399963+1, u=rnd(i*3+5), r=edge?own*(1+.34*rnd(i)**2):own*Math.sqrt(u), x=Math.sin(a)*r, z=Math.cos(a)*r, q=few?own*1.06:R, y=edge||i<4?0:rise(x,z,q), e=.06, lean=y>0?1:0;
      const sx=lean*(rise(x+e,z,q)-rise(x-e,z,q))/(2*e), sz=lean*(rise(x,z+e,q)-rise(x,z-e,q))/(2*e), loose=lean?.75:.10, wx=cx+x, wz=cz+z; o.position.set(wx,y+THICK*(.5+(i<12?.9*(i%3===2):0))+hill(wx,wz),wz); o.rotation.set((rnd(i)-.5)*loose-Math.atan(sz),rnd(i*3)*6,(rnd(i*5)-.5)*loose+Math.atan(sx),'XZY'); return tint[i%4]; });
  }
  const see=lens(scene,item,{ near:.1,far:1500,room:.97 }); let want=0, now=0, drawn=-1, first=true, aims=()=>{}; refit(scene,see,()=>aims());
  return { width:7.7,height:6,dir:[0,.2,1],look:[0,1,0],
    set(n) { want=n; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(o=>o.isSprite); if (pool) pool.visible=false; }
      const k=first||calm()?1:glide(dt,5.5); first=false; if (!want) now=0; else now=k===1?want:now<1?Math.min(want,1):now*(want/now)**k; if (Math.abs(now/want-1)<.004) now=want; if (now!==drawn) { drawn=now; heap(now); }
      w.u.time.value=t; const R=now?spread(now):0, big=smooth(3,10,R), huge=smooth(9,120,R); aim(0,0,0,9);
      // De kijker staat laag bij de munten en loopt met de berg mee naar achteren.
      aims=()=>{ see.used=0; see.turn=-.04+.015*Math.sin(t*.13); see.tilt=.15+.10*big+.06*huge; const slim=smooth(1.15,.6,see.wide), W=(3.25+.75*big+1.4*huge)*(1-.10*slim); for (const e of [-1,1]) { see.put(e*W,3.0,MIDDLE-.6); see.put(e*1.2,-.1,5.0+.6*big+1.5*huge); } see.put(0,3.9+.5*huge,MIDDLE); }; aims();
    },
  };
}
