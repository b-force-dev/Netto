// Stonehenge bij zonsopkomst, zoals het er in 1915 bij stond: half ingestort. Elk pond is een gouden munt; bij een idioot bod verdwijnen de stenen in het goud.
import * as THREE from 'three';
import { Clay, join, noise } from '../clay.js';
import { bake } from '../craft.js';
import { glowTexture } from '../models.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { farGlow } from './backdrop.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';

const RING=3.15, MIDDLE=-1.35, SUN=new THREE.Vector3(.36,-.85,1); // richting van het licht: laag van achteren, naar je toe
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
  return c.build({ cell:.05,box:[-w*.75,-.08,-d*.85,w*.75,h*1.14,d*.85],floor:0,shade:.8,reach:5 });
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
    sh.vertexShader='varying vec3 vAt,vUp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position; vUp=normal;');
    sh.fragmentShader='varying vec3 vAt,vUp;\n'+HASH+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float big=hn(vAt*1.7+3.), streak=hn(vec3(vAt.x*7.,vAt.y*1.1,vAt.z*7.)), fine=hn(vAt*19.), moss=smoothstep(.56,.72,hn(vAt*4.3+9.)*.7+.3*hn(vAt*15.));
        vec3 c=mix(vec3(.32,.275,.265),vec3(.70,.61,.53),big*.45+streak*.55); c*=.8+.38*fine; c=mix(c,vec3(.17,.14,.16),smoothstep(.62,.8,hn(vec3(vAt.x*5.,vAt.y*2.2,vAt.z*5.)+20.))*.6);
        c=mix(c,vec3(.62,.52,.2),moss*.5*smoothstep(-.2,.6,vUp.y+.3)); c=mix(c,vec3(.24,.3,.13),smoothstep(.34,.0,vAt.y)*.6); diffuseColor.rgb*=c;`)
      .replace('#include <normal_fragment_maps>',`{ float hgt=.05*streak+.022*fine+.03*big; vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),ra=cross(py,normal),rb=cross(normal,px); float dt=dot(px,ra); normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(hgt)*ra+dFdy(hgt)*rb)); }`);
  };
  return m;
}
/* Gras in tegenlicht. De slagschaduw is dezelfde grond, maar donkerder: zo klopt hij ook waar schaduwen elkaar raken. */
const turf=(uniforms,shade)=>new THREE.ShaderMaterial({ transparent:!shade,uniforms,
  vertexShader:shade?`varying vec3 w; void main(){ vec3 p=position; float y=max(p.y,0.); p.xz+=vec2(${(SUN.x/-SUN.y).toFixed(3)},${(SUN.z/-SUN.y).toFixed(3)})*y; p.y=.006; w=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`:'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:HASH+`varying vec3 w; uniform vec3 night,gold; uniform float pile;
    void main(){
      vec2 p=w.xz; float r=length((p-vec2(0.,.4))/vec2(12.5,8.2)), a=hn(vec3(p*.7,1.)), b=hn(vec3(p*vec2(5.,2.2),4.)), c=hn(vec3(p*vec2(26.,9.),7.));
      vec3 g=mix(vec3(.13,.16,.045),vec3(.38,.32,.09),a*.45+b*.4+.15*c); g*=.72+.5*c; g=mix(g,vec3(.42,.31,.16),smoothstep(.5,.72,hn(vec3(p*1.3,12.)))*.35*exp(-dot(p-vec2(0.,1.4),p-vec2(0.,1.4))*.12));
      float back=smoothstep(3.5,-6.,p.y); g+=vec3(1.,.42,.16)*back*(.2+.24*b)*exp(-pow((p.x+1.4)/5.,2.)); ${shade?'g*=mix(vec3(.36,.36,.55),vec3(1.),smoothstep(4.6,7.4,length(p-vec2(0.,-1.35))));':''}
      g+=gold*pile*exp(-pow(length(p-vec2(.9,2.4))/2.6,2.)); float f=1.-smoothstep(.42,1.,r); gl_FragColor=vec4(mix(night,g,f),${shade?'1.':'f'});
      #include <colorspace_fragment>
    }` });

/* ---------- goud ---------- */
const COIN=.15, THICK=.034, LOOSE=170, MOST=1500;
const coinGeo=()=>{ const g=new THREE.LatheGeometry([[0,.4],[.62,.4],[.68,.32],[.8,.32],[.84,.5],[.96,.5],[1,.36],[1,-.36],[.96,-.5],[.84,-.5],[.8,-.32],[0,-.4]].map(([x,y])=>new THREE.Vector2(x*COIN,y*THICK)).reverse(),20); return g; };
// Losse munten: laag voor laag een hoopje, van het midden naar buiten. Er komt altijd alleen iets bij.
const loose=(()=>{ const out=[]; for (let l=0; l<9; l++) for (let i=0; i<120; i++) { const a=i*2.399963+l, r=.155*Math.sqrt(i+.2)*1.55; out.push([Math.sin(a)*r+(rnd(i+l*7)-.5)*.05,l*THICK*1.25+THICK*.5,Math.cos(a)*r*.9,l*.16+r*(1+.5*l*.35)]); } out.sort((a,b)=>a[3]-b[3]); return out.slice(0,LOOSE); })();
const heapY=(x,z,H,R)=>{ const d=Math.hypot(x,z)/R; return d>=1?0:H*(1-d)**.92*(1+.05*Math.sin(x*3+1)*Math.cos(z*2.6)); };

let shapes;
export function stonehenge(root,kit,item) {
  shapes??={ stones:henge(),coin:coinGeo() };
  const { group,mesh,batch,sign }=kit, glow=farGlow(root), night=root.parent.background, all=group(root,0,-1.75,0);
  mood(root,{ sky:1.15,key:1.9,rim:4.2,skyColor:'#ffc9b8',groundColor:'#6e3a4c',keyColor:'#ffdcc6',rimColor:'#ffb067',from:[-7,4,6] });
  root.parent.children.filter(o=>o.isLight)[2].position.set(-4.2,5,-10);
  const u={ night:{ value:night },gold:{ value:new THREE.Color('#ffb22e') },pile:{ value:0 } };
  // Lucht: gloed bij de horizon, de zon laag achter de stenen en heuvels in de verte.
  const soft=(x,y,z,w,h,color,o,add=true)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color,opacity:o,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending })); m.position.set(x,y,z); m.scale.set(w,h,1); all.add(m); return m; };
  soft(-1.4,.6,-16,46,17,'#ff7a3d',.6).renderOrder=-6; soft(-1.4,.9,-15.5,20,9,'#ffc06a',.7).renderOrder=-5;
  const sun=mesh(all,new THREE.CircleGeometry(.62,48),new THREE.MeshBasicMaterial({ color:'#fff3cf',depthWrite:false,transparent:true }),-1.55,1.05,-13); sun.renderOrder=-4; const rays=soft(-1.55,1.05,-12.8,8,8,'#ffd98a',.8); rays.renderOrder=-3;
  const hill=(seed,h,z,color,k)=>{ const s=new THREE.Shape(); s.moveTo(-17,-1); for (let i=0; i<=60; i++) { const x=-17+34*i/60; s.lineTo(x,(h*(.55+.45*Math.sin(x*.33+seed))+.12*Math.sin(x*1.1+seed*2))*Math.max(0,1-(x/16)**2)); } s.lineTo(17,-1); const m=mesh(all,new THREE.ShapeGeometry(s),new THREE.MeshBasicMaterial({ color:new THREE.Color(color).lerp(night,k),depthWrite:false }),0,0,z); m.renderOrder=-2; };
  hill(1,.75,-11.5,'#a8443f',.2); hill(3.4,.42,-9,'#6b2f3c',.15);
  const grass=mesh(all,new THREE.PlaneGeometry(34,24).rotateX(-Math.PI/2),turf(u,false)); grass.renderOrder=-1;
  mesh(all,shapes.stones,turf(u,true)).frustumCulled=false; mesh(all,shapes.stones,sarsen());
  // Alleen op het startscherm: tekens die in de stenen zijn uitgehakt.
  if (item.signs) for (const [m,i,y,size] of [['+',-2.02,.86,.27],['×',-1,.92,.27],['÷',.02,.8,.27]]) { const a=i/20*tau, g=group(all,Math.sin(a)*RING,y,Math.cos(a)*RING+MIDDLE); g.rotation.y=a; sign(g,'#54443f',m,0,0,.175,size,.03); }
  const gold=new THREE.MeshStandardMaterial({ color:'#ffd24a',metalness:.12,roughness:.42,emissive:'#8a6206',emissiveIntensity:.35 }), hoard=group(all,.95,0,2.6), bed=mesh(hoard,new THREE.CircleGeometry(1,56,0,tau).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ color:'#b9791c',roughness:.6,emissive:'#5e3204',emissiveIntensity:.5 }));
  { const pos=[], idx=[], A=30, B=72; for (let i=0; i<=A; i++) for (let j=0; j<B; j++) { const r=i/A, a=j/B*tau; pos.push(Math.sin(a)*r,0,Math.cos(a)*r); if (i<A) { const p=i*B+j, q=i*B+(j+1)%B; idx.push(p,p+B,q,q,p+B,q+B); } } bed.geometry=new THREE.BufferGeometry(); bed.geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); bed.geometry.setIndex(idx); bed.geometry.computeVertexNormals(); bed.frustumCulled=false; }
  const money=batch(hoard,shapes.coin,gold,MOST), tint=['#ffe08a','#ffd675','#f7c457','#ffe9a6'];
  let want=0, now=0, drawn=-1, first=true;
  function heap(n) {
    bed.visible=n>LOOSE;
    if (n<=LOOSE) { const c=Math.ceil(n-1e-6); hoard.position.set(.95,0,2.6); money.update(c,(o,i)=>{ const [x,y,z]=loose[i], drop=Math.max(0,1-(n-i)*.5)*(n<want-.5?1:0); o.position.set(x,y+drop*.8,z); o.rotation.set((rnd(i)-.5)*.34*(y>.03?1:.2),rnd(i*3)*6,(rnd(i*5)-.5)*.34*(y>.03?1:.2)); return tint[i%4]; }); u.pile.value=.0; return; }
    // Een echte berg: inhoud groeit mee, heel grote bedragen steeds langzamer.
    const e=Math.log10(n/LOOSE), H=Math.min(2.85,.32+.55*e), R=H*1.62+.25, P=bed.geometry.attributes.position; { const back=smooth(.5,2.7,H); hoard.position.set(.95-.75*back,0,2.6-1.9*back); }
    for (let i=0; i<P.count; i++) { const k=Math.floor(i/72)/30, a=(i%72)/72*tau, x=Math.sin(a)*k*R, z=Math.cos(a)*k*R; P.setXYZ(i,x,heapY(x,z,H,R)-.03,z); } P.needsUpdate=true; bed.geometry.computeVertexNormals();
    const c=Math.min(MOST,Math.round(260+R*R*120));
    money.update(c,(o,i)=>{ const a=i*2.399963, edge=i>c*.9, r=edge?R*(.98+.28*rnd(i)**2):R*Math.sqrt((i+.5)/(c*.9)), x=Math.sin(a)*r, z=Math.cos(a)*r, y=heapY(x,z,H,R), slope=edge?0:H/R*.75; o.position.set(x,y+.012,z); o.rotation.set((rnd(i)-.5)*(edge?.1:.8)+Math.cos(a)*slope,rnd(i*3)*6,(rnd(i*5)-.5)*(edge?.1:.8)-Math.sin(a)*slope,'XZY'); return tint[i%4]; });
    u.pile.value=.16*Math.min(1,e);
  }
  return {
    height:6.0,width:7.7,dir:[.5,1.35,10],look:[0,-.15,0],halo:'#ff9a5c',
    set(n) { want=n; if (!n) now=0; },
    update(t,dt) {
      glow(); const k=first?1:glide(dt,5.5); first=false; if (want>LOOSE&&now>LOOSE*.5&&now>0) now*=(want/now)**k; else now+=(want-now)*k; if (Math.abs(want-now)<.02*Math.max(1,want*.01)) now=want;
      if (now!==drawn) { drawn=now; heap(now); }
      rays.scale.setScalar(8+.25*Math.sin(t*.5)); gold.emissiveIntensity=.35+.04*Math.sin(t*1.3);
    },
  };
}
