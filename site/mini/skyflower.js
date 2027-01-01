/* Een zonnebloem in een tuin met een huis, zo hoog als de gok. Bij 1 centimeter is het een kiemplantje met een mier ernaast,
   daarna groeit hij boven de tuin, het dak, het dorp en de wolken uit, tot de hele aarde zijn bloempot is. Alles in meters.
   Van een halve tot honderd meter groeit de tuin een klein stukje mee: je kunt de hoogte dus niet aan het huis afmeten. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { join, noise, orb } from '../clay.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { clouds, planet, shared } from './earthview.js';
import { lens } from './optics.js';
import { AIR, HOME, SOIL, SUN, homestead, pieces as yard, sunlit } from './homestead.js';

const R=6.371e6, IDLE=1.72, mix=(a,b,k)=>a+(b-a)*k, C=new THREE.Color();
// Verhoudingen bij elke hoogte in meters, vloeiend ertussen.
const along=list=>{ const L=list.map(([h,v])=>[Math.log10(h),v]); return h=>{ const x=Math.log10(h); let i=1; while (i<L.length-1&&L[i][0]<x) i++; const [a,b]=[L[i-1],L[i]]; return a[1]+(b[1]-a[1])*clamp((x-a[0])/(b[0]-a[0])); }; };
const LOG=[[-3,-3],[-.301,-.301],[2,1.655],[7,7],[9,9]], drawn=l=>{ let i=1; while (LOG[i][0]<l) i++; const [a,b]=[LOG[i-1],LOG[i]]; return a[1]+(b[1]-a[1])*(l-a[0])/(b[0]-a[0]); }; // log van de gok naar log van de getekende hoogte
const HEAD=along([[.03,.05],[.12,.10],[.5,.15],[1.7,.115],[4,.090],[14,.070],[60,.064],[2e3,.080],[1e5,.10],[1e7,.19]]);
const THICK=along([[.01,.060],[.05,.036],[.2,.018],[.6,.0125],[1.7,.0105],[6,.0080],[30,.0070],[2e3,.0085],[1e7,.016]]);
const LEAF=along([[.02,.10],[.08,.22],[.5,.235],[1.7,.165],[5,.115],[20,.078],[1e3,.078],[1e7,.115]]);
const COUNT=along([[.02,0],[.035,2],[.1,4],[.5,9],[1.7,14],[8,22],[40,30]]);

/* ---------- vormen ---------- */
const surface=(pos,col,idx)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
// Lintbloem langs +y: slank, met lengtenerven, een lichte vouw en een punt die omkrult.
function ray(L,W,curl,twist,seed) {
  const pos=[], col=[], idx=[], N=10, M=3, a=new THREE.Color('#e27c06'), b=new THREE.Color('#ffc21c'), d=new THREE.Color('#ffdf55');
  for (let i=0; i<=N; i++) for (let j=-M; j<=M; j++) { const k=i/N, v=j/M, w=W*Math.min(1,.42+k*2.2)*(1-k**3.2)**.75*(1-.12*k), t=twist*k*k, x=v*w, z=curl*k*k*L+.32*w*v*v-.035*L*Math.sin(k*9+seed)*k+.10*w*Math.sin(v*9+seed); pos.push(x*Math.cos(t)-z*Math.sin(t)*.4,k*L,z+x*Math.sin(t)); C.copy(a).lerp(b,smooth(0,.45,k)).lerp(d,.55*smooth(.45,1,k)).multiplyScalar(.90+.16*((j&1)===0)-.07*Math.abs(v)+.10*(rnd(seed)-.5)); col.push(C.r,C.g,C.b); if (i<N&&j<M) { const p=i*(2*M+1)+j+M, q=p+2*M+1; idx.push(p,p+1,q,p+1,q+1,q); } }
  return surface(pos,col,idx);
}
function rays() { // straal 1 tot de bladpunten, naar +z
  const L=[]; for (const [n,r,len,w,curl,z,off] of [[21,.40,.60,.080,-.16,-.045,0],[20,.40,.565,.074,.02,-.012,.5],[13,.385,.47,.062,.20,.024,.2]]) for (let i=0; i<n; i++) { const a=(i+off+.5*(rnd(i*3+n)-.5))/n*tau, s=.86+.24*rnd(i*7+n); L.push([ray(len*s,w*(.86+.3*rnd(i+n)),curl+.34*(rnd(i*5+n)-.5),1.3*(rnd(i*11+n)-.5),i+n).rotateY((rnd(i+n*2)-.5)*.7).rotateX(.05*(rnd(i)-.5)).translate(0,r,z).rotateZ(a),null,{ gloss:.10 }]); }
  return join(L);
}
function heart() { // het hart met zijn honderden bloempjes in spiralen, en de groene schutbladen erachter
  const L=[], bract=(l,w,curl)=>{ const pos=[], col=[], idx=[], N=6; for (let i=0; i<=N; i++) for (let j=-1; j<=1; j++) { const k=i/N, q=w*(1-k)**.7*(1+.5*Math.sin(k*3)); pos.push(j*q,k*l,curl*k*k*l+.25*Math.abs(j)*q); C.set('#5c8c34').lerp(TIP,k).multiplyScalar(j?.86:1.08); col.push(C.r,C.g,C.b); if (i<N&&j<1) { const p=i*3+j+1, s=p+3; idx.push(p,p+1,s,p+1,s+1,s); } } return surface(pos,col,idx); }, TIP=new THREE.Color('#8fb352');
  for (let i=0; i<34; i++) L.push([bract(.30+.10*rnd(i),.075,i%2?.10:-.35).translate(0,.36,-.10-.02*(i%2)).rotateZ(i/34*tau+.1*rnd(i))]);
  const back=new THREE.LatheGeometry([[0,-.24],[.10,-.235],[.28,-.19],[.42,-.10],[.455,-.02],[.44,.03]].map(p=>new THREE.Vector2(...p)),36).rotateX(Math.PI/2); L.push([back,'#5f8f38']); L.push([orb(0,0,.0,.440,.440,.085,undefined,32),'#2c1509']);
  const n=900, tone=['#8b8a35','#6b6428','#4a2a12','#39190a','#5a2c10','#8a4a12','#d98a18','#f5b324'].map(c=>new THREE.Color(c));
  for (let i=0; i<n; i++) { const k=Math.sqrt((i+.5)/n), r=.452*k, a=i*2.399963, dome=.085*Math.sqrt(Math.max(0,1-(r/.445)**2))*(1-.35*Math.exp(-((k/.30)**2))), open=smooth(.66,.84,k), q=.0098+.0040*k, g=new THREE.ConeGeometry(q*(1+.35*open),.026+.030*open+.012*rnd(i),5,1,true).rotateX(Math.PI/2+.0).translate(0,0,.012+.010*open); const t=clamp(k*8.2-.4+1.2*(rnd(i)-.5),0,6.99); C.copy(tone[Math.floor(t)]).lerp(tone[Math.floor(t)+1],t%1).multiplyScalar(.8+.4*rnd(i+3)); g.rotateX(-.45*k).rotateZ(-a).translate(Math.sin(a)*r,Math.cos(a)*r,dome); L.push([g,C.toArray(),{ gloss:.15 }]); }
  return join(L);
}
// Hartvormig blad naar +x met zaagrand en nerven; de steel begint op nul, de lengte is ongeveer 1.
function leaf() {
  const pos=[], col=[], idx=[], N=16, M=5; for (let i=0; i<=N; i++) for (let j=-M; j<=M; j++) { const k=i/N, v=j/M, s=Math.abs(v), w=.36*Math.sin(Math.PI*Math.min(1,k*.90+.10)**.60)**.85*(1-.25*k)*(1+.045*(i%2)*(s>.9)), back=.13*s*(1-k)**3; pos.push(.24+k*.78-back,.10+.10*k-.52*k*k+.16*s*w*(1.4-k)+.030*Math.sin(k*17+j)*s*s,v*w); const vein=Math.abs(Math.sin((k*6.5-s*1.25)*Math.PI))**10; C.set(j===0?'#9cc25c':'#4f8a30').lerp(LIGHT,.38*vein*(j?1:0)).multiplyScalar(.80+.30*noise(k*6,v*3+4,3)-.05*s); col.push(C.r,C.g,C.b); if (i<N&&j<M) { const p=i*(2*M+1)+j+M, q=p+2*M+1; idx.push(p,p+1,q,p+1,q+1,q); } }
  return join([[surface(pos,col,idx),null,{ gloss:.12 }],[new THREE.CylinderGeometry(.013,.020,.27,6).rotateZ(-Math.PI/2+.34).translate(.125,.045,0),'#7ba348']]);
} const LIGHT=new THREE.Color('#a8cc66');
const cotyledon=()=>{ const g=new THREE.SphereGeometry(1,18,10).scale(.5,.055,.25), P=g.attributes.position, col=[]; for (let i=0; i<P.count; i++) { const x=P.getX(i), z=P.getZ(i); P.setXYZ(i,x+.55,P.getY(i)+.30*(x+.5)-.12*(x+.5)**2+.35*Math.abs(z),z*(1+.25*x)); C.set('#7fb23c').lerp(LIGHT,.55*Math.exp(-((z/.03)**2))+.2*(x+.5)); col.push(C.r,C.g,C.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals(); return join([[g,null,{ gloss:.5 }]]); };
const ant=()=>bake((g,{ ball,curve })=>{ const K='#3a1a12', D='#24100c'; shine(ball(g,K,0,.20,-.36,.155,.145,.235),.9); shine(ball(g,K,0,.20,-.10,.045,.055,.05),.7); shine(ball(g,K,0,.22,.06,.085,.085,.16),.8); shine(ball(g,K,0,.29,.31,.125,.115,.135),.9); for (const s of [-1,1]) { shine(ball(g,'#050304',s*.095,.33,.35,.030,.036,.036),1); shine(curve(g,D,[[s*.045,.36,.40],[s*.12,.50,.50],[s*.13,.55,.68]],.012),.5); shine(curve(g,D,[[s*.03,.22,.42],[s*.045,.20,.47],[s*.01,.19,.49]],.014),.5); for (const [z,f] of [[.14,.30],[.05,.02],[-.03,-.34]]) shine(curve(g,D,[[s*.05,.18,z],[s*.20,.33,z+f*.35],[s*.30,.13,z+f*.8],[s*.36,.01,z+f*1.05]],.015),.5); } });
function mound() { // opgeduwde aarde rond een heel dikke stengel, straal 1 van de stengel
  const pos=[], col=[], idx=[], N=72, M=16; for (let i=0; i<=M; i++) for (let j=0; j<N; j++) { const k=i/M, a=j/N*tau, q=noise(Math.sin(a)*4+9,k*5,Math.cos(a)*4+9), e=noise(Math.sin(a)*13+9,k*13,Math.cos(a)*13+9), r=.8+2.4*k*(1+.35*(q-.5)), y=.85*(1-k)**1.6*(1+.9*(q-.5)+.4*(e-.5))-.03*(k>.98); pos.push(Math.sin(a)*r,y,Math.cos(a)*r); C.set('#6b452c').lerp(EARTH,e).multiplyScalar(.6+.7*q); col.push(C.r,C.g,C.b); if (i<M) { const p=i*N+j, s=i*N+(j+1)%N; idx.push(p,p+N,s,s,p+N,s+N); } }
  return surface(pos,col,idx);
} const EARTH=new THREE.Color('#a87c50');

let shapes; const make={ rays,heart,leaf,cotyledon,ant,mound };
export function skyFlower(root,kit,item) {
  shapes??={}; for (const k in make) shapes[k]??=make[k]();
  const scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o); scene.fog=null;
  const u={ ...shared(),thin:{ value:0 } }, hemi=new THREE.HemisphereLight('#c9d8ee','#a88f54',1.3), sun=new THREE.DirectionalLight('#ffd08a',4.3), rim=new THREE.DirectionalLight('#ffd9a0',.9); rim.position.set(5,2.5,-7); scene.add(hemi,sun,sun.target,rim);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.02; sun.shadow.radius=3;
  planet(root,u,{ glsl:AIR,soil:SOIL,at:[34,-86] });
  const all=kit.group(root), garden=homestead(all,u), plant=kit.group(all);
  const sprites=(n,q,low,high,span,w)=>{ const c=clouds(root,u,AIR,Array.from({ length:n },(_,i)=>[(rnd(i*3+q)-.5)*span,low+(high-low)*rnd(i*5+q),(rnd(i*7+q)-.5)*span,w*(.5+rnd(i*11+q)),i%4])); return c; }, deck=sprites(70,2,1300,2300,19000,1900);
  // Bloem en blad laten het zonlicht een beetje door.
  const silk={ glsl:'',lit:'outgoingLight+=diffuseColor.rgb*(.16+.42*max(0.,dot(inverseTransformDirection(-normal,viewMatrix),SUN)))*hex(255.,236.,190.);' };
  const clear={ thin:{ value:0 } }, petals=sunlit(u,{ key:'blad',extra:clear,options:{ side:2,roughness:.62 },...silk }), green=sunlit(u,{ key:'steel',extra:clear,options:{ roughness:.7 },glsl:'diffuseColor.rgb*=.86+.3*texture2D(grain,vL.xy*vec2(9.,.7)+vL.z*5.).r;' });
  const head=kit.group(plant), put=(p,g,m)=>{ const q=new THREE.Mesh(g,m); q.castShadow=q.receiveShadow=true; q.frustumCulled=false; p.add(q); return q; }, crown=put(head,shapes.rays,petals), disc=put(head,shapes.heart,petals);
  const RINGS=44, SIDES=12, SP=new Float32Array((RINGS+1)*(SIDES+1)*3), SN=new Float32Array(SP.length), SC=new Float32Array(SP.length), stemGeo=new THREE.BufferGeometry(); { const idx=[]; for (let i=0; i<=RINGS; i++) for (let j=0; j<=SIDES; j++) { const q=(i*(SIDES+1)+j)*3, t=.88+.22*(j%2)+.12*(i%2); C.set('#6f9c40').multiplyScalar(t); C.toArray(SC,q); if (i<RINGS&&j<SIDES) { const p=i*(SIDES+1)+j, s=p+SIDES+1; idx.push(p,p+1,s,p+1,s+1,s); } } for (const [k,a] of [['position',SP],['normal',SN],['color',SC]]) stemGeo.setAttribute(k,new THREE.BufferAttribute(a,3)); stemGeo.setIndex(idx); }
  const stem=put(plant,stemGeo,green), leaves=new THREE.InstancedMesh(shapes.leaf,petals,30); leaves.castShadow=leaves.receiveShadow=true; leaves.frustumCulled=false; plant.add(leaves); for (let i=0; i<30; i++) leaves.setColorAt(i,C.set(['#ffffff','#e4f0c4','#f6ffd8'][i%3]));
  const first=[-1,1].map(s=>{ const m=put(plant,shapes.cotyledon,green); m.rotation.y=s>0?-.35:Math.PI-.35; return m; }), bug=put(all,shapes.ant,sunlit(u,{ key:'mier',options:{ roughness:.35 } })), heap=put(all,shapes.mound,green===null?null:sunlit(u,{ key:'aarde',options:{ roughness:1,side:2 },glsl:'diffuseColor.rgb*=.7+.6*texture2D(grain,vL.xz*.9).r;' }));
  bug.scale.setScalar(.0062); bug.position.set(.0105,0,.0060); bug.rotation.y=-1.75;

  const view=lens(scene,item,{ near:.02,far:4000,room:.95 }), P=V(), Q=V(), T=V(), B=V(), D=V(), o=new THREE.Object3D(), pts=Array.from({ length:7 },()=>V()), path=new THREE.CatmullRomCurve3(pts), spots=Array.from({ length:30 },()=>V());
  let n=0, begin=true, built=-1, home=null; const s={ l:Math.log10(IDLE),idle:1 };
  function grow(h) { // stengel en bladeren bij deze hoogte
    if (h===built) return; built=h; const r=h*HEAD(h), th=h*THICK(h), bloom=smooth(.08,.36,h), y=h-r*(.62+.30*bloom)*(bloom>0?1:0), w=h*.012*smooth(.05,1,h);
    head.visible=h>.045; head.position.set(0,y,r*.25); head.scale.setScalar(r); crown.scale.set(mix(.45,1,bloom),mix(.45,1,bloom),1); disc.scale.setScalar(mix(.55,1,bloom)); crown.visible=bloom>.02;
    pts[0].set(0,-h*.01,0); pts[1].set(w*.5,y*.2,0); pts[2].set(-w,y*.45,w*.4); pts[3].set(w*.7,y*.72,0); pts[4].set(0,y-r*1.0,-r*.12); pts[5].set(0,y-r*.34,-r*.30); pts[6].set(0,y-r*.05,-r*.02); if (h<.05) { pts[4].set(0,y*.86,0); pts[5].set(0,y*.95,0); pts[6].set(0,y,0); }
    for (let i=0; i<=RINGS; i++) { const k=i/RINGS, e=th*(1-.42*k)*(1+1.1*Math.exp(-k*40))*(k>.94?1+.8*(k-.94)/.06:1); path.getPoint(k,P); path.getTangent(k,T); B.set(1,0,0).addScaledVector(T,-T.x).normalize(); D.crossVectors(T,B); for (let j=0; j<=SIDES; j++) { const a=j/SIDES*tau, q=(i*(SIDES+1)+j)*3, c=Math.cos(a), z=Math.sin(a); SN[q]=B.x*c+D.x*z; SN[q+1]=B.y*c+D.y*z; SN[q+2]=B.z*c+D.z*z; SP[q]=P.x+SN[q]*e; SP[q+1]=P.y+SN[q+1]*e; SP[q+2]=P.z+SN[q+2]*e; } } stemGeo.attributes.position.needsUpdate=stemGeo.attributes.normal.needsUpdate=true;
    const many=Math.round(COUNT(h)); leaves.count=many; for (let i=0; i<many; i++) path.getPoint(clamp(.09+.66*(i+.5)/many),spots[i]); const c=mix(h*.62,.030,smooth(.02,.08,h))*(1-.9*smooth(.35,.9,h)); for (const m of first) { m.visible=h<.9; m.scale.setScalar(c); m.position.y=h<.05?y*.985:Math.min(y,.028); }
  }
  function wave(h,t) { const L=h*LEAF(h), many=leaves.count, th=h*THICK(h); for (let i=0; i<many; i++) { const k=(i+.5)/many, a=i*2.399963*1.15+.5, up=.10-.30*(1-k)-.30*Math.max(0,k-.7)+.10*Math.sin(i*3.1); o.position.copy(spots[i]); o.rotation.set(.10*Math.sin(i*2.3),a+.05*Math.sin(t*.8+i),up+.045*Math.sin(t*1.1+i*1.7),'YZX'); o.position.x+=Math.cos(a)*th*.5; o.position.z-=Math.sin(a)*th*.5; o.scale.setScalar(L*(1.10-.42*k)*(.85+.3*rnd(i+5))); o.updateMatrix(); leaves.setMatrixAt(i,o.matrix); } leaves.instanceMatrix.needsUpdate=true; }

  return { width:6,height:5,dir:[0,.1,1],look:[0,0,0],
    set(v) { n=v; },
    update(t,dt) {
      if (begin) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=n?drawn(Math.log10(n/100)):Math.log10(IDLE), aim=n?0:1; s.l+=(lg-s.l)*(begin?1:glide(dt,3.6)); if (Math.abs(lg-s.l)<.0008) s.l=lg; s.idle+=(aim-s.idle)*(begin?1:glide(dt,4)); if (Math.abs(aim-s.idle)<.004) s.idle=aim; begin=false;
      const h=10**s.l, idle=s.idle, r=h*HEAD(h), unit=8/h; u.time.value=t; u.unit.value=unit; all.scale.setScalar(unit); grow(h); wave(h,t);
      plant.rotation.set(.006*Math.sin(t*.61),0,.010*Math.sin(t*.73)); head.rotation.set(-.10+.025*Math.sin(t*.9),-.26+.05*Math.sin(t*.5),.03*Math.sin(t*.7),'YXZ');
      // De mier loopt kleine rondjes en kijkt dan omhoog.
      bug.visible=h<.35; bug.rotation.x=-.16-.06*Math.sin(t*2.3); bug.position.x=.0105+.0007*Math.sin(t*.6);
      const space=smooth(2.5e4,5e5,h), th=h*THICK(h); u.thin.value=smooth(2.5e3,3e4,h); clear.thin.value=smooth(150,4e3,h); garden.near.visible=h<90; garden.crumbs.castShadow=h<.4; garden.crumbs.count=h<.7?garden.crumbs.instanceMatrix.count:170; garden.wide.visible=h<2500; garden.all.visible=h<6000; heap.visible=h>9; heap.scale.setScalar(th*mix(.3,1,smooth(9,60,h))); heap.scale.y*=mix(1,.7,smooth(1e4,1e6,h));
      home??=garden.wide.children[0]; { const far=Math.max(0,th*3.0-3.4), d=Math.hypot(HOME[0],HOME[1]); home.position.set(HOME[0]*(1+far/d),0,HOME[1]*(1+far/d)); }
      deck.see(smooth(90,600,h)*(1-smooth(9e3,1.8e4,h))); u.cloudy.value=.06*smooth(3e3,8e3,h)*(1-smooth(4e5,3e6,h));
      hemi.intensity=mix(1.3,.55,space); sun.intensity=mix(4.3,4.4,space); rim.intensity=mix(.9,1.5,space); sun.color.set('#ffd08a').lerp(C.set('#fff6e6'),space);

      // Kader: van onder tot boven; leeg alleen de bloem, en in de ruimte de hele aarde erbij.
      const slim=smooth(1.1,.6,view.wide), L=h*LEAF(h), wide=Math.max(r*1.1,L*.95), low=mix(-.03*h,h-r*3.1,idle), top=h+r*mix(.45,.30,idle), globe=smooth(9e5,7e6,h); view.used=0;
      view.turn=mix(.10,.30,idle)*(1-globe)+.02*Math.sin(t*.13); view.tilt=mix(mix(mix(.13,.045,smooth(.02,1,h)),.17,smooth(25,900,h)),.34,smooth(3e3,1e6,h))*(1-idle)+.03*idle;
      const at=(x,y,z)=>view.put(x*unit,y*unit,z*unit); at(0,top,0); at(0,low,0); for (const q of [-1,1]) at(q*mix(wide,r*mix(1.75,1.12,slim),idle),mix(h*.7,h-r,idle),0); if (h<.06) { at(.019,0,.012); at(-.010,.0,.01); }
      if (globe>0) { at(-R*globe*.98,-R*globe,0); at(R*globe*.98,-R*globe,0); at(0,-2.08*R*globe,0); }
      view.near=Math.max(.02,view.dist*.02); view.far=Math.max(400,view.dist*30,1500*unit); if (view.far>4e5) view.far=4e5;
      const c=sun.shadow.camera, reach=mix(9.5,3.4,idle); if (c.right!==reach) { Object.assign(c,{ left:-reach,right:reach,top:reach,bottom:-reach,near:1,far:90 }); c.updateProjectionMatrix(); } sun.target.position.set(mix(-.8,0,idle),mix(3.6,8-r*unit,idle),mix(-1.4,0,idle)); sun.position.copy(sun.target.position).addScaledVector(SUN,42);
    } };
}
skyFlower.pieces=[...yard,...Object.keys(make).map(k=>()=>{ (shapes??={})[k]??=make[k](); })];
