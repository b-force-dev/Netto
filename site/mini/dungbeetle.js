// Een mestkever in een tuigje trekt een mestbal over de savanne, in het gouden ochtendlicht. De camera ligt zelf ook in het gras.
// De bal weegt zo vaak zijn eigen gewicht als de gok en groeit van een knikker tot een berg achter de bomen. Leeg: het touw verdwijnt in het gras.
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { matte, blot } from '../studio.js';
import { follow, smooth } from './diorama.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { ruis, RUIS } from '../ruis.js';
import { air, plain, trees, grasses, veldPieces } from './bushveld.js';

const SHELL='#2a3b39', BRONZE='#6b5a2e', INK='#17191f', LEG='#231f24', ROPE='#d9b074';
const ONE=.30, DEG=Math.PI/180; // straal van een bal die evenveel weegt als de kever
let shapes;
/* Kop naar +z, twee lang. Dekschilden met groeven, een breed halsschild en een schop als kop. */
function body() {
  const c=new Clay(SHELL,.05);
  c.ball([0,.52,-.4],[.63,.45,.7])
    .ball([0,.56,.34],[.64,.43,.42],{k:.022})
    .ball([.36,.5,.4],[.26,.26,.3],{both:true,k:.09})
    .ball([0,.3,-.1],[.5,.2,.8],{c:INK,k:.05})
    .ball([0,.42,.8],[.3,.2,.24],{k:.05})
    .ball([0,.33,.98],[.4,.075,.25],{k:.05,rot:[.22,0,0]})
    .limb([0,.95,-.95],[0,1.04,.02],.013,.013,{cut:true,k:.03})
    .paint([0,.9,-.3],[.5,.2,.6],BRONZE,{soft:.7,power:.4})
    .paint([0,.95,.35],[.45,.12,.3],'#4c6b4e',{soft:.8,power:.5});
  for (const [x,z] of [[0,1.25],[.14,1.225],[.27,1.15],[.36,1.05]]) c.ball([x+.055,.3,z],[.035,.12,.045],{both:true,cut:true,k:.03});
  c.rough((x,y,z)=>{
    const back=z<.0&&y>.42?1:0, a=Math.atan2(x,(y-.3)*1.15);
    return back*(-.02*Math.max(0,Math.cos(a*17))**3)+(z>.02&&z<.7&&y>.5?(noise(x*30,y*30,z*30)-.5)*.012:0);
  });
  const list=[[c.build({cell:.031,box:[-.98,.04,-1.24,.98,1.12,1.34],shade:.7}),null,{gloss:.62}]];
  for (const s of [-1,1]) {
    // Lange hoorns die over de rug naar achteren buigen.
    const horn=new Clay(INK,.02); horn.tube([[.2,.46,.86],[.36,.64,.9],[.52,.88,.78],[.56,1.08,.52],[.46,1.2,.22]],[.075,.068,.056,.04,.014]);
    const g=horn.build({cell:.026,box:[.06,.36,.12,.7,1.28,1.04],shade:.3}); if (s<0) { g.scale(-1,1,1); const i=g.index.array; for (let k=0;k<i.length;k+=3) [i[k],i[k+1]]=[i[k+1],i[k]]; }
    list.push([g,null,{gloss:.75}],[orb(s*.27,.44,.9,.06,.06,.075,[0,0,0],14),'#0b0b0f',{gloss:1}],[orb(s*.295,.475,.945,.013,.013,.012,[0,0,0],7),[3,3,3]],
      [wire([[s*.3,.34,1.02],[s*.46,.4,1.12],[s*.54,.5,1.22]],.017,6,10),'#3a2a24']);
    for (let i=0; i<3; i++) list.push([orb(s*(.55+.018*i),.545+.012*i,1.24+.03*i,.05,.075,.017,[.2+.16*i,s*.3,s*-.3],10),'#d98a3c']);
    // Haartjes langs de buikrand.
    for (let i=0; i<16; i++) list.push([wire([[s*.55,.34,.5-i*.09],[s*.64,.27,.5-i*.09]],.007,4,3),'#8a6a3e']);
  }
  return join(list);
}
// Dij, getande scheen en een dunne voet. Heup in de oorsprong.
function leg([kx,ky,kz],[fx,fy,fz],thick) {
  const c=new Clay(LEG,.02), at=k=>[kx+(fx-kx)*k,ky+(fy-ky)*k,kz+(fz-kz)*k];
  c.limb([0,0,0],[kx,ky,kz],thick,thick*.72).limb([kx,ky,kz],at(.68),thick*.5,thick*.78,{k:.03});
  const list=[], b=[Math.min(0,kx,fx)-.2,Math.min(0,ky,fy)-.15,Math.min(0,kz,fz)-.2,Math.max(0,kx,fx)+.2,Math.max(0,ky,fy)+.2,Math.max(0,kz,fz)+.2];
  list.push([c.build({cell:.03,box:b,shade:.5}),null,{gloss:.5}]);
  const out=new THREE.Vector3(fx-kx,0,fz-kz).normalize(), up=new THREE.Vector3(0,1,0);
  for (let i=0; i<4; i++) { const p=at(.24+.13*i), g=new THREE.ConeGeometry(.026,.12,5).translate(0,.06,0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,new THREE.Vector3(out.x*.6,.5,out.z*.6).normalize())); list.push([g.translate(p[0],p[1]+thick*.4,p[2]),LEG,{gloss:.5}]); }
  const e=at(.68); list.push([wire([e,[e[0]+(fx-e[0])*.5+.02,e[1]*.42+fy*.58,e[2]+(fz-e[2])*.5],[fx,fy+.015,fz],[fx+out.x*.09,fy+.02,fz+out.z*.09]],.021,6,14),'#3b3033',{gloss:.4}]);
  return join(list);
}
const LEGS=[[[.42,.34,.56],[.46,.2,.24],[.5,-.33,.62],.105],[[.5,.32,.0],[.56,.26,.04],[.86,-.31,-.1],.09],[[.44,.33,-.5],[.56,.3,-.3],[.78,-.32,-.86],.1]];

// Aarde, gras en stro: de korrel houdt zijn maat, ook als de bal groeit.
function dung(size) {
  const m=new THREE.MeshStandardMaterial({color:'#8a5a34',roughness:.98});
  m.onBeforeCompile=sh=>{
    sh.uniforms.size=size;
    sh.vertexShader='varying vec3 vBall;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBall=position;');
    sh.fragmentShader=`varying vec3 vBall; uniform float size;
      float bh(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      float bn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z); }
      `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 q=vBall*size+50.;
        float big=bn(vBall*3.2+9.), mid1=bn(q*3.1), fine=bn(q*vec3(15.,6.,15.)), seen=clamp(1.5-length(fwidth(q))*9.,0.,1.);
        diffuseColor.rgb*=.62+.42*big+.42*(mid1-.35)*(.4+.6*seen);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.41,.17),smoothstep(.62,.78,fine)*.55*seen);
        diffuseColor.rgb*=1.-.45*smoothstep(.34,.2,mid1)*seen;
        // Een enorme bal krijgt geulen en bulten, anders wordt hij glad.
        float huge=smoothstep(4.,16.,size); diffuseColor.rgb*=1.-huge*.55*smoothstep(.58,.30,bn(vBall*9.+3.))*(.5+bn(vBall*23.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.41,.17),huge*.5*smoothstep(.62,.74,bn(vBall*vec3(34.,15.,34.))));`)
      .replace('#include <opaque_fragment>',`#include <opaque_fragment>
        gl_FragColor.rgb=mix(gl_FragColor.rgb,pow(vec3(250.,218.,164.)/255.,vec3(2.2)),.40*(1.-exp(-max(0.,length(vViewPosition)-24.)*.006)));`);
  };
  return m;
}
function lump() {
  const g=new THREE.IcosahedronGeometry(1,28), p=g.attributes.position;
  for (let i=0; i<p.count; i++) { const x=p.getX(i), y=p.getY(i), z=p.getZ(i), wave=.07*(noise(x*2.4+7,y*2.4+7,z*2.4+7)-.5)+.045*(noise(x*7+3,y*7+3,z*7+3)-.5), k=1+wave*(1-.8*Math.exp(-((y/.07)**2)))-.012*Math.exp(-((y/.05)**2)); p.setXYZ(i,x*k,y*k,z*k); }
  // Vloeiende normalen, ook al deelt deze bol zijn punten niet.
  const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*4e3)).join(), sum=new Map(), a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3();
  for (let i=0; i<p.count; i+=3) { a.fromBufferAttribute(p,i); b.fromBufferAttribute(p,i+1).sub(a); c.fromBufferAttribute(p,i+2).sub(a); b.cross(c); for (let k=0; k<3; k++) { const q=key(i+k); if (!sum.has(q)) sum.set(q,new THREE.Vector3()); sum.get(q).add(b); } }
  for (let i=0; i<p.count; i++) { const n=sum.get(key(i)); a.copy(n).normalize(); g.attributes.normal.setXYZ(i,a.x,a.y,a.z); }
  return g;
}

/* ---------- ochtend op de savanne ---------- : het gras en de bomen komen uit bushveld.js; hier krijgen ze goudgele nevel in plaats van avondrood. */
const HAZE='hex(255.,226.,168.)', SIDE='hex(247.,206.,148.)';
function morning(m) {
  const q=m.material, old=q.onBeforeCompile, key=q.customProgramCacheKey();
  const gold=s=>s.replaceAll('hex(224.,122.,86.)',SIDE).replaceAll('hex(255.,196.,112.)',HAZE);
  q.onBeforeCompile=(sh,r)=>{ old.call(q,sh,r); sh.vertexShader=gold(sh.vertexShader); sh.fragmentShader=gold(sh.fragmentShader); };
  q.customProgramCacheKey=()=>'ochtend'+key; return m;
}
function heaven(root,time) {
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.ShaderMaterial({ side:THREE.BackSide,depthWrite:false,uniforms:{ time,ruis,sun:air.sun },
    vertexShader:'varying vec3 dir; void main(){ dir=position; gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww; }',
    fragmentShader:`varying vec3 dir; uniform float time; uniform vec3 sun; ${RUIS} vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
      void main(){
        vec3 d=normalize(dir); float h=max(d.y,0.), az=atan(d.x,-d.z), near=pow(max(dot(normalize(d.xz+1e-5),normalize(sun.xz))*.5+.5,0.),9.);
        vec3 c=mix(${SIDE},${HAZE},near), low=c;
        c=mix(c,hex(238.,222.,186.),smoothstep(.02,.12,h)); c=mix(c,hex(158.,200.,210.),smoothstep(.09,.30,h)); c=mix(c,hex(92.,160.,200.),smoothstep(.26,.60,h)); c=mix(c,hex(52.,118.,176.),smoothstep(.55,1.,h));
        float s=smoothstep(.50,.78,n2s(vec2(az*3.+time*.004,h*15.+2.))*.62+n2s(vec2(az*8.,h*38.+4.))*.38)*smoothstep(.10,.20,h)*smoothstep(.62,.36,h); c=mix(c,hex(255.,244.,222.),s*.75);
        float ridge=.018+.045*pow(n2s(vec2(az*2.6+7.,1.)),2.)+.008*n2s(vec2(az*13.,5.)), e=max(fwidth(d.y),.0006); c=mix(c,mix(low,hex(150.,168.,160.),.50*smoothstep(-.01,.05,h)+.16),smoothstep(ridge+e,ridge-e,d.y));
        gl_FragColor=vec4(d.y<0.?low:c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(h2(gl_FragCoord.xy*.013)-.5)/255.;
      }` }));
  m.frustumCulled=false; m.renderOrder=10; root.add(m); return m;
}
const pebble=()=>{ const g=new THREE.IcosahedronGeometry(1,2), p=g.attributes.position; for (let i=0; i<p.count; i++) { const x=p.getX(i), y=p.getY(i), z=p.getZ(i), k=1+.5*(noise(x*1.3+5,y*1.3+5,z*1.3+5)-.5); p.setXYZ(i,x*k,y*k*.62,z*k*.85); } g.computeVertexNormals(); return g; };

/* De plek van de bal: klein ligt hij naast de kever, groter steeds meer erachter. Vanaf een berg telt alleen nog hoe groot hij aan de hemel staat. */
function spot(r,l,to) {
  const a=(12+62*Math.exp(-r/1.7))*DEG, d=.75+r; to.set(.9+.34*Math.exp(-r/.8)+d*Math.sin(a),0,-.2-d*Math.cos(a));
  const far=14.5-to.z;
  if (l>4) { const D=r/Math.tan(Math.min(28,16.7+(l-4)*2.1)*DEG), k=smooth(4,4.6,l); to.x*=1+(D/far-1)*k*.8; to.z=14.5-far-(D-far)*k; }
  return to;
}

export function dungBeetle(root,kit,item) {
  shapes??={ body:body(),legs:LEGS.map(([,k,f,w])=>leg(k,f,w)),lump:lump(),pebble:pebble() };
  const { group,mesh,batch }=kit, scene=root.parent, time={ value:0 }, size={ value:1 };
  scene.userData.shadows=THREE.PCFSoftShadowMap;
  mood(root,{ sky:1.55,skyColor:'#cfe2f2',groundColor:'#b98a4e',key:5.4,keyColor:'#ffdf9e',rim:1.5,rimColor:'#ffe6bd' });
  const [,sun,rim]=scene.children.filter(o=>o.isLight), FROM=V(-.74,.62,.42).normalize();
  rim.position.set(7,4,-5); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.03; sun.shadow.radius=4; scene.add(sun.target);
  heaven(root,time); morning(plain(root));
  morning(trees(root,[[-13,-26,1,.4],[14,-31,1.05,2],[-27,-44,1.05,1],[-4,-58,1,3.1],[27,-52,1.2,.2],[-46,-70,1.1,2.4],[44,-78,1.2,.9],[12,-92,1,2.7]]));
  // Het gras staat in een groep die groter is: van zo laag zijn de halmen hoger dan de kever.
  const BIG=2.1, field=group(root); field.scale.setScalar(BIG);
  morning(grasses(field,5200,(x,z)=>{ x*=BIG; z*=BIG; const d=Math.hypot(x-.6,z*1.15); return z>2.2||d<2.6||z>-1.2&&Math.abs(x)<5?1.54:1.54-1.54*smooth(2.6,9,d)*(.55+.45*smooth(-4,-13,z)); }));
  const stones=batch(root,shapes.pebble,new THREE.MeshStandardMaterial({ roughness:.95 }),46); stones.mesh.castShadow=stones.mesh.receiveShadow=true;
  stones.update(46,(o,i)=>{ const front=i%3, x=(rnd(i*3+1)-.5)*(front?15:26), z=front?1.3+3.6*rnd(i*5+2):-5-9*rnd(i*5), s=.05+.30*rnd(i*7)**3; o.position.set(x,s*.28,z); o.rotation.set(0,rnd(i)*tau,0); o.scale.setScalar(s); return ['#c99a68','#b07a50','#d9b98a','#9a6a48'][i%4]; });

  // De kever loopt naar links; de bal volgt aan het touw.
  const bug=group(root), torso=group(bug), skin=matte({ roughness:.6 }); bug.rotation.y=-Math.PI/2+.42;
  mesh(torso,shapes.body,matte({ roughness:.5 })).castShadow=true;
  const legs=LEGS.flatMap(([hip],i)=>[-1,1].map(s=>{ const g=group(bug,s*hip[0],hip[1],hip[2]), m=mesh(g,shapes.legs[i],skin); m.castShadow=true; if (s<0) m.scale.x=-1; return { g,i,s }; }));
  blot(bug,1.15,1.35,'#4a2413',.45,.03);
  const cord=new THREE.MeshStandardMaterial({ color:ROPE,roughness:.9 }), tube=(points,r,closed,n=60)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,closed),n,r,7,closed);
  mesh(torso,tube(Array.from({ length:18 },(_,i)=>{ const q=i/18*tau; return V(Math.sin(q)*.63,.53+Math.cos(q)*.475,-.03*Math.cos(q)); }),.045,true),cord);
  const ball=group(root), load=mesh(ball,shapes.lump,dung(size)), straw=batch(ball,new THREE.CylinderGeometry(1,1,1,5),new THREE.MeshStandardMaterial({ roughness:.9 }),150);
  load.castShadow=load.receiveShadow=true; load.frustumCulled=false;
  const spots=Array.from({ length:150 },(_,i)=>{ const y=1-2*(i+.5)/150, r=Math.sqrt(1-y*y), q=i*2.399963; return V(Math.sin(q)*r,y,Math.cos(q)*r); }), UP=V(0,1,0), side=V(), look=new THREE.Quaternion();
  if (item.signs) for (const [m,x,y,z,s] of [['+',-.3,.42,1,.42],['×',.42,.3,1,.36],['−',-.05,-.42,1,.4]]) {
    const d=V(x,y,z).normalize(), g=kit.sign(ball,'#c08a50',m,d.x,d.y,d.z,s,.07); g.quaternion.setFromUnitVectors(V(0,0,1),d);
  }
  // Touw om de bal als om een pakje: één lus rond het midden en één van voor naar achter, waar de kever aan trekt.
  const belts=[0,1].map(()=>mesh(ball,new THREE.BufferGeometry(),cord)), ropes=[0,1].map(()=>mesh(root,new THREE.CylinderGeometry(1,1,1,8),cord)), shade=blot(root,1,1,'#4a2413',.55,.035);
  ropes.forEach(m=>{ m.castShadow=true; }); belts.forEach(m=>{ m.frustumCulled=false; });
  const loose=group(root);
  for (const k of [0,1]) mesh(loose,tube([...(k?[[.26,.74,.44],[.86,.52,.64],[1.5,.13,.42]]:[[-.15,.74,-.49],[.36,.60,-.98],[1.3,.18,-.86]]),[2.1,.045,k?.02:-.62],[3.2,.045,k?-.75:-.55],[4.6,.045,k?-1.0:-1.7],[7,.045,k?-3.0:-2.6],[12,.045,-5.5+k],[24,.045,-12+k]].map(p=>V(...p)),.036,false,110),cord).castShadow=true;

  const walk=follow(7), at=V(), from=V(), to=V(), mid=V(), eye=V(), aim=V(), shot={ x:.1,y:1.2,w:4.6,h:4.0 }; let n=0, beltSize=0, first=true;
  const rope=(m,p,q)=>{ mid.copy(q).sub(p); m.position.copy(p).addScaledVector(mid,.5); m.scale.set(.036,mid.length(),.036); m.quaternion.setFromUnitVectors(UP,mid.normalize()); };
  // De camera blijft altijd even laag boven de grond, ook als hij in een smalle strook ver weg staat.
  scene.onBeforeRender=(_,__,c)=>{
    const v=c.view?.enabled&&c.view, tan=Math.tan(c.fov*Math.PI/360); let w=tan*c.aspect, h=tan;
    if (v) { const H=v.fullHeight, cx=v.fullWidth/2-v.offsetX, cy=H/2-v.offsetY; w=tan*2*Math.min(cx,v.fullWidth-cx)/H; h=tan*2*Math.min(cy,H-cy)/H; }
    const D=Math.max(shot.w/2/w,shot.h/2/h); eye.set(shot.x,1.55+.012*Math.max(0,D-15),D); aim.set(shot.x,shot.y,0);
    c.position.copy(eye); c.lookAt(aim); c.near=.5; c.far=2600; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  };
  scene.onAfterRender=(_,__,c)=>{ c.near=.1; c.far=900; };
  return { width:6,height:5,dir:[0,.1,1],look:[0,1,0],halo:'#000000',
    set(v) { n=v; walk.set(v||(item.signs?130:0)); },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(o=>o.isSprite); if (pool) pool.visible=false; }
      const m=walk.step(dt), l=Math.log10(Math.max(1,m)), r=ONE*Math.cbrt(Math.max(1,m)), on=m>0, pull=Math.sin(t*1.5), hard=on?clamp(l/5):0;
      time.value=air.time.value=t; air.green.value=0; air.sun.value.set(-.55,.2,-1).normalize();
      spot(r,l,at); ball.visible=shade.visible=on; loose.visible=!on; ropes.forEach(q=>{ q.visible=on; });
      air.heap.value.set(at.x/BIG,at.z/BIG,on?(r*.92+.35)/BIG:0,0);
      const k=dt?1-Math.exp(-dt*5):1, z=on?clamp(l/3.2):0; for (const [q,v] of [['x',on?.55+1.15*z:.15],['w',on?4.9+2.4*z:4.3],['h',on?4.5+3.0*z:3.9],['y',on?1.35+1.45*z:1.05]]) shot[q]+=(v-shot[q])*k;
      if (on) {
        size.value=r; ball.position.set(at.x,r*.965,at.z); ball.scale.setScalar(r); load.rotation.y=.6; ball.rotation.z=.006*pull;
        const way=Math.atan2(at.x-.6,at.z+.1); // van de kever naar de bal
        if (Math.abs(r-beltSize)>r*.004) {
          beltSize=r; const thick=clamp(.036/r,.0085,.055); belts.forEach((q,i)=>{ q.geometry.dispose(); q.geometry=new THREE.TorusGeometry((i?1.035:1.006)+thick*.5,thick,7,100); }); belts[0].rotation.x=Math.PI/2; belts[1].rotation.y=way+Math.PI/2;
          const long=Math.max(Math.min(.14,.16*r),.055*r)/r, thin=Math.max(Math.min(.011,.018*r),.0032*r)/r;
          straw.update(r<14?150:0,(o,i)=>{ o.position.copy(spots[i]).multiplyScalar(1.004); side.set(rnd(i)-.5,rnd(i+7)-.5,rnd(i+13)-.5).cross(spots[i]).normalize().addScaledVector(spots[i],.16*(rnd(i+3)-.3)).normalize(); look.setFromUnitVectors(UP,side); o.quaternion.copy(look); o.scale.set(thin,long*(.6+.9*rnd(i+5)),thin); return ['#e2bd6c','#c79a4a','#f0d58c','#9c7a3a'][i%4]; });
          shade.scale.set(r*.95,1,r*.95); shade.position.set(at.x,.03,at.z);
        }
        // Het touw zit laag aan de bal, op de hoogte van de kever, zodat het recht naar achteren trekt.
        const high=Math.min(r,1.0), flat=Math.sqrt(Math.max(0,r*r-(r-high)**2))*1.01; to.set(at.x-Math.sin(way)*flat,high,at.z-Math.cos(way)*flat);
      }
      // Hij zet zich schrap: poten om en om, kop omlaag, touw strak. Hoe zwaarder de last, hoe schever hij staat.
      torso.position.y=.02+.018*Math.sin(t*3); torso.rotation.x=.03+.10*hard+.02*pull; bug.position.x=-.05-.05*pull;
      for (const { g,i,s } of legs) { const f=t*3+(i%2?Math.PI:0)+(s>0?Math.PI:0); g.rotation.set(-.14*Math.sin(f),0,s*.1*Math.max(0,Math.cos(f)),'YXZ'); }
      bug.updateMatrixWorld(true);
      if (on) ropes.forEach((q,i)=>{ from.set(i?.5:-.5,.72,-.06); torso.localToWorld(from); mid.copy(to); rope(q,from,to); });
      const reach=clamp(3+r*2.2,5,34), S=sun.shadow.camera; sun.target.position.set(on?Math.min(at.x,8)*.6:0,0,on?Math.max(at.z,-16)*.6:0); sun.position.copy(sun.target.position).addScaledVector(FROM,60);
      if (Math.abs(S.right-reach)>.05) { Object.assign(S,{ left:-reach,right:reach,top:reach,bottom:-reach,near:1,far:130 }); S.updateProjectionMatrix(); }
    },
  };
}
dungBeetle.pieces=[...veldPieces];
