/* De platte steen die over een bergmeer stuitert. Elke kring op het water is één keer.
   Eén keer is een zielige plons waar een kikker van opkijkt; honderden gaan het hele meer over en de berg op;
   een gekke gok windt zich om de aarde en springt daarna de ruimte in. */
import * as THREE from 'three';
import { noise } from '../clay.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { dome, lens } from './optics.js';
import { KEY, POST, SKY, SUN, forest, jetty, land, reeds, rim, ringlets, shared, terrain, water } from './lake.js';
import { frog, pad } from './frog.js';
import { orbit } from './orbit.js';

const mix=(a,b,k)=>a+(b-a)*k, EXACT=300, WET=440, CLIMB=2600, LEAVE=3400; // zoveel kringen op het meer, zoveel op de berg; daarna de aarde rond
const START=[.35,-3.6], NEST=[-1.18,-3.55];

/* ---------- de steen ---------- : plat, rond en glad geslepen, met een ader van kwarts. Straal 1. */
function pebble() {
  const g=new THREE.SphereGeometry(1,96,64), p=g.attributes.position; for (let i=0; i<p.count; i++) { let x=p.getX(i), y=p.getY(i), z=p.getZ(i); const r=Math.hypot(x,z), e=r>1e-6?Math.min(1,r)**.80/r:0; x*=e; z*=e; const w=1+.05*noise(x*1.3+5,1,z*1.3+5)-.03*Math.cos(Math.atan2(x,z)*3+1); p.setXYZ(i,x*w,(Math.sign(y)*Math.abs(y)**.9*.215+.020*(noise(x*2.2+3,y*2+1,z*2.2)-.5))*(1-.10*x),z*w*.86); } g.computeVertexNormals(); return g;
}
function slate(u) {
  const m=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.50 }); m.onBeforeCompile=s=>{ s.uniforms.uGrit=u.uGrit; s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    s.fragmentShader='varying vec3 vP; uniform sampler2D uGrit; float veined;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 q=vP.xz+vP.y*.6; float a=texture2D(uGrit,q*.19).r, b=texture2D(uGrit,q*.9).g, c=texture2D(uGrit,q*2.9).a, e=texture2D(uGrit,q*.45+.3).r-.5;
      float l1=abs(vP.x*.82+vP.z*.42-.20+e*.22), l2=abs(vP.x*.95+vP.z*.16+.30+e*.15), l3=abs(vP.x*.3-vP.z*.9+.12+e*.4); veined=max(smoothstep(.060+.03*b,.030,l1),max(smoothstep(.020,.008,l2)*.85,smoothstep(.009,.003,l3)*.55*smoothstep(.45,.6,a)));
      vec3 k=mix(vec3(.085,.115,.155),vec3(.235,.275,.325),a*.8+.3*b-.05); k*=.80+.42*c; k=mix(k,vec3(.80,.77,.72)*(.82+.3*b),veined); diffuseColor.rgb*=k;`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.34,veined)+.22*(texture2D(uGrit,vP.xz*1.6).r-.5);'); }; return m;
}

/* ---------- plons ---------- : een kroon met vingers en druppels, en de zuil die daarna omhoog komt. */
function crown() {
  const pos=[], idx=[], S=54, N=7, tip=j=>.62+.38*(.5+.5*Math.sin(j*tau/S*13+1))*(.7+.6*rnd(Math.floor(j/S*13)+3)), at=(i,j)=>{ const v=i/N, a=j/S*tau, h=v*tip(j%S), r=.60+.40*v**1.6*(.8+.2*tip(j%S)); return [Math.sin(a)*r,h*.62,Math.cos(a)*r]; };
  for (let i=0; i<=N; i++) for (let j=0; j<=S; j++) { pos.push(...at(i,j)); if (i<N&&j<S) { const p=i*(S+1)+j, q=p+S+1; idx.push(p,p+1,q,p+1,q+1,q); } }
  for (let k=0; k<26; k++) { const a=k/26*tau+.2*rnd(k), r=1.02+.36*rnd(k*3), y=.42+.62*rnd(k*5), s=.018+.034*rnd(k*7)**2, g=new THREE.SphereGeometry(s,8,6).translate(Math.sin(a)*r,y,Math.cos(a)*r), b=pos.length/3; pos.push(...g.attributes.position.array); for (const i of g.index.array) idx.push(b+i); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function column() {
  const L=[[.34,0],[.20,.05],[.105,.14],[.070,.28],[.058,.46],[.066,.60],[.082,.68],[.060,.755],[.0,.785]], g=new THREE.LatheGeometry(L.map(p=>new THREE.Vector2(...p)),22), pos=[...g.attributes.position.array], idx=[...g.index.array];
  for (const [x,y,z,s] of [[.01,.98,0,.078],[-.03,1.16,.02,.042],[.14,.66,.05,.022],[-.15,.52,-.04,.026],[.10,.36,-.12,.018],[-.12,.82,.09,.016]]) { const d=new THREE.SphereGeometry(s,16,12).scale(1,1.10,1).translate(x,y,z), b=pos.length/3; pos.push(...d.attributes.position.array); for (const i of d.index.array) idx.push(b+i); }
  const o=new THREE.BufferGeometry(); o.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); o.setIndex(idx); o.computeVertexNormals(); return o;
}
const wet=u=>new THREE.ShaderMaterial({ side:2,transparent:true,depthWrite:false,uniforms:{ ...u,fade:{ value:1 } },vertexShader:'varying vec3 n, w; varying float h, thin; void main(){ vec3 m=normal; mat4 M=modelMatrix; thin=1.; vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\n M=modelMatrix*instanceMatrix; thin=instanceColor.r;\n#endif\n h=position.y; n=normalize(mat3(M)*m); p=M*p; w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
  fragmentShader:`varying vec3 n, w; varying float h, thin; ${SKY} void main(){ vec3 d=normalize(w-cameraPosition), N=normalize(n); if (dot(N,d)>0.) N=-N; float f=pow(1.-max(dot(-d,N),0.),2.2); vec3 r=reflect(d,N), t=refract(d,N,.76); vec3 c=mix(heaven(vec3(t.x,abs(t.y)*.7+.02,t.z))*vec3(.74,.90,.95),heaven(vec3(r.x,abs(r.y),r.z))*1.05,.25+.7*f); c+=hex(255.,220.,170.)*pow(max(dot(r,uSun),0.),40.)*1.2+vec3(.10)*f; gl_FragColor=vec4(c+vec3(.16,.17,.18)*smoothstep(.25,.8,f),clamp((.56+.55*f)*thin,0.,1.));
    #include <colorspace_fragment>
  }` });

let shapes;
export function skipping(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent; shapes??={ stone:pebble(),crown:crown(),column:column(),frog:frog(),pad:pad() };
  const u=shared(); dome(root,SKY,u); mood(root,{ sky:1.35,skyColor:'#aebfe0',groundColor:'#7d6a58',key:3.6,keyColor:'#ffc083',rim:2.6,rimColor:'#ffcf96' });
  const [,sun,back]=scene.children.filter(o=>o.isLight); back.position.copy(SUN).multiplyScalar(20).setY(3.4); const face=new THREE.DirectionalLight('#e8d6ee',1.15); face.position.set(1.5,2.4,6); scene.add(face,sun.target);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0005; sun.shadow.normalBias=.012; sun.shadow.radius=3;
  const place=group(root); terrain(place,u); forest(place,u); jetty(place); const beds=rim(); reeds(place,u,beds); reeds(place,u,[[-2.25,-4.1,.72],[-2.6,-4.6,.86],[-2.1,-4.9,.66],[-3.0,-4.0,.80],[-2.75,-5.3,.84],[-3.3,-4.9,.95]],1);
  const lake=water(place,u), ripple=ringlets(place,lake,u,WET);

  const rock=slate(u), stone=mesh(root,shapes.stone,rock), prop=mesh(place,shapes.stone,rock,POST[0]-.012,POST[1]+.018,POST[2]-.052); stone.castShadow=stone.receiveShadow=true; prop.scale.set(.036,.085,.030); prop.rotation.y=.8;
  const glass=wet(u), crowns=new THREE.InstancedMesh(shapes.crown,glass,7), jet=mesh(place,shapes.column,glass); crowns.frustumCulled=false; crowns.renderOrder=jet.renderOrder=4; place.add(crowns); crowns.setColorAt(0,new THREE.Color('#ffffff'));
  // De kikker op zijn blad, naast de plek waar de eerste plons komt.
  const skin=matte({ roughness:.62 }), nest=group(place,NEST[0],.004,NEST[1]), hop=group(nest); nest.scale.setScalar(.46); hop.position.set(-.05,.03,-.02); hop.rotation.y=1.22; hop.scale.setScalar(.92);
  for (const [x,z,s,r] of [[0,0,1,0],[-1.55,.75,.72,2.1],[.55,-1.75,.60,4.0],[-1.0,-1.35,.82,1.2]]) { const q=mesh(nest,shapes.pad,skin,x,0,z); q.scale.setScalar(s); q.rotation.y=r+2.6; q.receiveShadow=true; }
  const torso=mesh(hop,shapes.frog.body,skin), neck=group(hop,...shapes.frog.neck), eyes=mesh(neck,shapes.frog.eyes,skin); mesh(neck,shapes.frog.head,skin).castShadow=torso.castShadow=true; torso.receiveShadow=true;

  /* Stofwolkjes op het land: elke stuiter op de helling. */
  const puff=(()=>{ const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'), g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.45,'rgba(255,255,255,.75)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); })();
  const dust=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ map:{ value:puff },run:{ value:0 } },vertexShader:'uniform float run; varying vec2 q; varying float a, snow; void main(){ q=uv; snow=smoothstep(24.,36.,instanceMatrix[3].y); float age=run-instanceMatrix[1].x; float f=age>=0.?exp(-age*.10):0.; a=.80+.2*f; vec4 p=viewMatrix*modelMatrix*vec4(instanceMatrix[3].xyz,1.); p.xy+=position.xy*instanceMatrix[0].x*(1.+.9*f)*vec2(1.,.8); p.z+=2.5; gl_Position=projectionMatrix*p; }',fragmentShader:'uniform sampler2D map; varying vec2 q; varying float a, snow; void main(){ gl_FragColor=vec4(mix(vec3(1.,.88,.72),vec3(.30,.29,.52),snow),texture2D(map,q).a*a);\n#include <colorspace_fragment>\n}' }),CLIMB); dust.frustumCulled=false; dust.renderOrder=3; dust.count=0; place.add(dust);

  const space=orbit(root,u); space.group.visible=false;
  const veil=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:{ k:{ value:0 } },vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'uniform float k; void main(){ gl_FragColor=vec4(1.,.90,.76,k); }' })); veil.frustumCulled=false; veil.renderOrder=20; root.add(veil);

  /* ---------- het spoor ---------- : een lange bocht over het meer; hoe meer kringen, hoe verder en hoe bochtiger. */
  let spots=[], wetCount=0, laid=-1, thin=0, lean=0; const line=new Float32Array(601*3);
  const climb=q=>{ const x=mix(spots[wetCount-1][0],39,q**.8)+Math.sin(q*tau*4.6+.4)*30*(1-q)**.75*smooth(0,.10,q), z=mix(-97,-231,q**.92); return [x,land(x,z),z]; };
  function lay(n) {
    if (n===laid&&thin===lean) return; laid=n; lean=thin; spots=[]; const W=n<=EXACT?n:EXACT+(WET-EXACT)*(n-EXACT)/(n-EXACT+520), w=Math.max(1,W), far=5.2+(n>EXACT?91:91*Math.min(1,(1-Math.exp(-w/170))/(1-Math.exp(-EXACT/170)))), bends=.42+.55*w/(w+40)+1.5*smooth(20,WET,w);
    let sum=0, lx=0, lz=0; for (let i=0; i<=600; i++) { const p=i/600, z=START[1]-(far-5.2+2.2*smooth(1,6,w))*p**1.25-(w-1)*.0, amp=(.4+.44*(far-5)*(1-.50*smooth(15,300,w)))*(.22+.78*Math.sin(Math.PI*Math.min(1,p*.62+.10))), x=START[0]+Math.sin(p*bends*tau+.10)*amp*(1-.52*thin); if (i) sum+=Math.hypot(x-lx,z-lz)/(9-z)**.62; lx=x; lz=z; line.set([x,z,sum],i*3); }
    const count=Math.ceil(W-1e-6); for (let i=0,k=0; i<count; i++) { const v=w>1?Math.min(1,i/(w-1)):0, aim=sum*v*(1.45-.45*v); while (k<599&&line[(k+1)*3+2]<aim) k++; const a=k*3, b=a+3, q=clamp((aim-line[a+2])/Math.max(1e-6,line[b+2]-line[a+2])), x=mix(line[a],line[b],q), z=mix(line[a+1],line[b+1],q), D=9-z, gap=sum/Math.max(1,w-1)*(1.45-.9*v)*D**.62; spots.push([x,0,z,count<2?.78:Math.min(.62+.004*D,Math.max(.10,gap*.40))]); ripple.put(i,x,z,spots[i][3]); }
    wetCount=count; ripple.done(count); lake.size=1024;
    const dry=Math.min(CLIMB,Math.max(0,Math.ceil(n)-count)), end=1-Math.exp(-dry/620), m=new THREE.Matrix4(); for (let i=0; i<dry; i++) { const [x,y,z]=climb(end*(i+.5)/dry), D=Math.hypot(x,z), s=.30+.0019*D; m.makeScale(s,s,s).setPosition(x,y+.3,z); m.elements[4]=count+i; dust.setMatrixAt(i,m); spots.push([x,y,z,s]); } dust.count=dry; dust.visible=dry>0; dust.instanceMatrix.needsUpdate=true;
  }

  const view=lens(scene,item,{ near:.06,far:1400,room:.95 }), pose=Array.from({ length:9 },()=>V()), goal=Array.from({ length:9 },()=>V()), s={ turn:0,tilt:.1,l:0,mode:0,fade:0 }; let n=0, first=true, now=0, run=0, slim=0;
  function aim(n) { // welke punten in beeld moeten, en de kijkhoek
    if (!n) { const [x,y,z]=POST; [[x-.38,y-.05,z],[x+.24,y-.05,z],[x-.1,y+.32,z],[x,y-.27,z],[x-.28,y+.10,z],[x+.2,y+.1,z],[-22,34,-232],[x,y+.1,z],[x,y-.2,z]].forEach((p,i)=>goal[i].set(...p)); return [.13,.085]; }
    const L=Math.log10(n), wide=k=>spots[Math.min(wetCount-1,Math.round(k*(wetCount-1)))]; const S=[0,.25,.5,.75,1].map(wide);
    S.forEach((p,i)=>goal[i].set(p[0],0,p[2])); const near=smooth(.9,.2,L); goal[5].set(mix(-1.9,NEST[0]-.42,smooth(.5,0,L)),0,NEST[1]+.25); goal[6].set(mix(1.9,1.25,near),mix(.3,.05,near),-2.4); goal[7].set(0,mix(mix(30,46,smooth(.6,2.5,L)),92,smooth(2.5,3.0,L)),-232); goal[8].set(S[0][0],0,-2.9);
    if (n>EXACT) goal[5].set(-16,0,-14); return [mix(.10,.02,smooth(0,1.4,L)),mix(.155,.13,smooth(0,.5,L))+.13*smooth(.8,2.7,L)+.02*smooth(2.4,3.3,L)];
  }
  const pt=V();
  return { width:6,height:4,dir:[0,.15,1],look:[0,.5,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      u.uTime.value=t; const k=first?1:glide(dt,4.2), away=n>LEAVE?1:0;
      // Van het meer naar de ruimte gaat door een lichte waas.
      if (s.mode!==away) { s.fade=dt&&!first?Math.min(1,s.fade+dt*3.4):1; if (s.fade>=1) { s.mode=away; s.l=Math.log10(Math.max(1,n)); run=0; first=true; } } else s.fade=dt?Math.max(0,s.fade-dt*2.6):0;
      veil.material.uniforms.k.value=s.fade; veil.visible=s.fade>0; const out=s.mode===1; u.uHigh.value=out?1:0; place.visible=!out; space.group.visible=out; rock.color.set(out?'#a3a9b8':'#ffffff'); slim=smooth(1.15,.70,view.wide); thin=Math.round(smooth(.80,.42,view.wide)*10)/10;
      const L=Math.log10(Math.max(1,n)); s.l+=(L-s.l)*(first?1:glide(dt,5)); if (Math.abs(L-s.l)<.0015) s.l=L; view.used=0;
      if (out) {
        const l=Math.max(3.5,s.l); space.lay(l,slim); space.frame(view,l,slim); space.turn(t); view.turn=.16; view.tilt=.20; const c=space.count, E=space.onEarth, loose=c-E, total=E/Math.max(60,E/9)+loose*1.0+(loose?1.2:0);
        // Eerst de aarde rond, daarna sprong voor sprong verder.
        run=dt?(run+dt)%total:total*.985; const e=E/Math.max(60,E/9), x=run<e?run/e*E:E+(run-e), big=space.at(loose&&!dt?c-.45:x,pt); space.run.value=x; space.tail.value=run<e?Math.max(4,E*.03):1.4; stone.visible=true; stone.position.copy(pt); stone.scale.setScalar(big); stone.rotation.set(.35,t*7,-.25); crowns.count=0; jet.visible=false; first=false; return;
      }
      const real=n?Math.max(1,s.l===L?n:10**s.l):0; if (n) lay(Math.abs(real-n)<1?n:Math.round(real)); else if (laid!==0) { laid=0; ripple.done(0); dust.count=0; spots=[]; wetCount=0; }
      const [turn,tilt]=aim(n&&Math.max(1,real)); goal.forEach((g,i)=>pose[i].lerp(g,k)); s.turn=mix(s.turn,turn,k); s.tilt=mix(s.tilt,tilt+.05*slim*smooth(.6,1.8,s.l)*(n?1:0),k); first=false;
      view.turn=s.turn; view.tilt=s.tilt; for (const p of pose) view.put(p.x,p.y,p.z);
      // Het licht met schaduw volgt waar de steen ligt of valt.
      const close=n<=12; sun.target.position.set(n?-1.6:POST[0],0,n?-3.4:POST[2]); sun.position.copy(sun.target.position).addScaledVector(KEY,30); const f=n?5:1.8, c=sun.shadow.camera; if (c.right!==f) { Object.assign(c,{ left:-f,right:f,top:f,bottom:-f,near:5,far:60 }); c.updateProjectionMatrix(); } sun.castShadow=close;

      const blink=t%4.3; let look=.10+.02*Math.sin(t*.8);
      prop.visible=!n; if (!n) { stone.visible=true; stone.position.set(POST[0]-.004,POST[1]+.050,POST[2]+.004); stone.scale.setScalar(.112); stone.rotation.set(.40,.55,.05); crowns.count=0; jet.visible=false; }
      else {
        const len=spots.length, whole=len<2?3.6:len/Math.max(1.7,len/7.5)+1.3, rate=len<2?1/.62:Math.max(1.7,len/7.5); run=dt?(run+dt)%whole:len<2?1.18:(len-1.35)/rate; const x=len<2?run/.62-1:run*rate-.55, i=Math.floor(x); ripple.run.value=len<2?Math.max(0,x):x; dust.material.uniforms.run.value=x;
        // De steen: aanvliegen, stuiteren en aan het eind zinken.
        const A=i<0?[mix(1.4,START[0],.0),1.0,-1.6]:spots[Math.min(len-1,i)], B=spots[Math.min(len-1,i+1)], q=clamp(x-i), D=Math.hypot(A[0],9-A[2]), size=(len<2?.105:.098)*(D/12.6)**.92*(1+1.1*smooth(.8,2.8,Math.log10(len))), last=i>=len-1;
        if (last) { stone.position.set(A[0],-.05*0+(len>1?.02*size:0)-q*size*2.4,A[2]-.1*q); stone.visible=x<len-.3&&(A[1]>.5||q<.6); if (A[1]>.5) stone.position.y=A[1]+size*.6; } else { const d=Math.hypot(B[0]-A[0],B[2]-A[2],B[1]-A[1]), high=i<0?.12:Math.min(.16*d+.10,2.2+.02*D); stone.position.set(mix(A[0],B[0],q),mix(A[1],B[1],q)+4*q*(1-q)*high+size*.25,mix(A[2],B[2],q)); stone.visible=true; }
        stone.scale.setScalar(size); stone.rotation.set(-.20,x*9,.10);
        // Kronen op de laatste paar plekken, en bij één keer ook de zuil met zijn druppel.
        let c0=0; const o=new THREE.Object3D(), tint=new THREE.Color(); for (let j=Math.max(0,i-5); j<=Math.min(len-1,i); j++) { const P=spots[j]; if (j>=wetCount) continue; const age=(x-j)/(len<2?1.5:Math.max(1,rate*.42)); if (age<0||age>1) continue; const rise=Math.sin(Math.PI*Math.min(1,age*1.02+.06))**.8, r=Math.max(P[3],.019*(9-P[2]))*(len<2?.62:.80); o.position.set(P[0],-.01,P[2]); o.rotation.y=j*2.1; o.scale.set(r*(.62+.62*age),r*1.35*rise+.001,r*(.62+.62*age)); o.updateMatrix(); crowns.setMatrixAt(c0,o.matrix); tint.setScalar(smooth(1,.55,age)); crowns.setColorAt(c0++,tint); }
        crowns.count=c0; crowns.instanceMatrix.needsUpdate=true; crowns.instanceColor.needsUpdate=true;
        const up=len<2?clamp((x-.45)/1.9):0; jet.visible=up>0&&up<1; if (jet.visible) { const q=Math.sin(Math.PI*up)**.7; jet.position.set(spots[0][0],-.03,spots[0][2]); jet.scale.set(.98*(.6+.4*q),.86*q+.002,.98*(.6+.4*q)); }
        look=len<6?-.26-.10*smooth(-.2,.8,x):look;
      }
      crowns.visible=crowns.count>0; neck.rotation.set(look,n?.10:.0,0); eyes.scale.y=dt&&blink<.15?Math.max(.1,Math.abs(blink-.075)/.075):1; nest.position.y=.004+.006*Math.sin(t*.9);
    } };
}
