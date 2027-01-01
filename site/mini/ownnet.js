/* Eigen doelpunten. Precies zoveel ballen als de gok liggen in en rond het doel, en een keepershandschoen schaamt zich rood.
   Daarna bolt het net, scheurt het, loopt het veld vol, en is ten slotte de aarde zelf een voetbal. */
import * as THREE from 'three';
import { Clay, join } from '../clay.js';
import { V, clamp, rnd } from '../worlds.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { grit } from './optics.js';
import { viewfinder } from './viewfinder.js';
import { planet, veil } from './planetball.js';
import { PANELS, footballs, pile } from './ballpile.js';
import { GOAL, SUN, goalNet, rainPitch } from './rainpitch.js';

const R=.12, EXACT=4000, SEA=11500, SPACE=6.7, mix=(a,b,k)=>a+(b-a)*k, table=(x,rows)=>{ let i=1; while (i<rows.length-1&&rows[i][0]<x) i++; const [a,p]=rows[i-1], [b,q]=rows[i], k=clamp((x-a)/(b-a)); return p+(q-p)*k; };
const swell=i=>smooth(15,1100,i);

/* ---------- de handschoen ---------- staat op zijn manchet; vingers in kootjes, zodat hij kan buigen. */
function gloveParts() {
  const palm=new Clay('#f2efe6',.05); const cuff=new Clay('#26313f',.03); cuff.limb([0,.13,0],[0,.02,0],.080,.092); cuff.slab([0,.075,0],[.215,.066,.16],.03,{ c:'#f2ede0',edge:.01 }); cuff.slab([0,.012,0],[.20,.04,.16],.016,{ c:'#f08a1c',edge:.01 });
  palm.slab([0,.125,0],[.240,.25,.105],.05,{ c:'#f08a1c' }); palm.slab([.004,.122,.046],[.168,.185,.05],.024,{ c:'#fbf6ea',edge:.008 }); palm.ball([-.10,.09,.02],[.060,.085,.055],{ c:'#f08a1c' }); palm.limb([0,.03,0],[0,-.01,0],.070,.070,{ c:'#f08a1c' });
  const joint=(l,r,tip)=>{ const c=new Clay('#f08a1c',.016); c.limb([0,0,-.004],[0,l,-.004],r,r*(tip?.90:.97)); c.limb([0,.012,.019],[0,l*.94,.019],r*.55,r*.50,{ c:'#fbf6ea',edge:.006 }); return c.build({ cell:.0145,box:[-.06,-.055,-.06,.06,l+.055,.07] }); };
  return { cuff:join([[cuff.build({ cell:.0175,box:[-.14,-.03,-.12,.14,.24,.12] }),null]]),palm:join([[palm.build({ cell:.0165,box:[-.2,-.10,-.10,.2,.30,.11] }),null]]),low:join([[joint(.088,.036),null]]),tip:join([[joint(.068,.035,true),null]]) };
}
function glove(parent) {
  const u={ uBlush:{ value:0 } }, m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.62 }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.fragmentShader='uniform float uBlush;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{ float pale=smoothstep(.25,.6,min(diffuseColor.b,diffuseColor.g)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.80,.085,.05),vec3(.98,.30,.30),pale),uBlush*step(.08,diffuseColor.r)*.88); }'); };
  const P=gloveParts(), all=new THREE.Group(), body=new THREE.Group(), add=(g,p)=>{ const q=new THREE.Mesh(g,m); q.castShadow=q.receiveShadow=true; p.add(q); return q; }; parent.add(all); add(P.cuff,all); body.position.y=.115; all.add(body); add(P.palm,body); const fingers=[]; for (let i=0; i<5; i++) { const thumb=i===4, a=new THREE.Group(), b=new THREE.Group(), k=thumb?1:[.86,1.02,1.08,.94][i]; a.position.set(thumb?-.128:.090-i*.0595,thumb?.105:.242-(i===0?.012:0),.004); a.rotation.z=thumb?.86:(i-1.5)*.055; a.scale.setScalar(k); body.add(a); add(P.low,a); b.position.y=.092; a.add(b); add(P.tip,b); fingers.push([a,b,thumb]); }
  return { all,body,u,curl(k,t,bow=0) { body.rotation.x=bow; body.position.z=.03*bow; fingers.forEach(([a,b,thumb],i)=>{ const w=.03*Math.sin(t*1.3+i*.7)*(1-k); if (thumb) { a.rotation.x=.75*k; a.rotation.z=mix(.86,.15,k)+w; b.rotation.x=.7*k; } else { a.rotation.x=mix(-.06,1.50-.08*i,k)+w; b.rotation.x=mix(.05,1.35,k); } }); } };
}

export function ownNet(root,kit) {
  const scene=root.parent, ground=kit.group(root), space=kit.group(root); space.visible=false; scene.background=null; scene.fog=new THREE.FogExp2('#bcd6e4',.0042); const u={ uGrit:{ value:grit() },uTime:{ value:0 },uSpace:{ value:0 } };
  const [,sun]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0006; sun.shadow.normalBias=.02; sun.shadow.radius=2.5; Object.assign(sun.shadow.camera,{ left:-7,right:7,top:6,bottom:-5,near:1,far:60 }); scene.add(sun.target);
  const world=rainPitch(root,u), net=goalNet(ground), cover=veil(root,[.80,.90,.96]); ground.add(world.place); const balls=footballs(ground,EXACT,sun), sea=footballs(ground,SEA,sun), heap=pile(R,{ ...GOAL,keep:[[2.36,.34,.26],[2.08,.50,.25],[1.82,.64,.17],[1.06,1.72,.27],[.80,1.90,.24]] },swell), hand=glove(ground); hand.all.scale.setScalar(1.7); sea.mesh.castShadow=false;
  // Twee lagen ballen voor als het veld volloopt: dicht bij de kijker beginnend, tot in de tribune.
  const spots=[]; for (let z=4.6,j=0; z>-19&&spots.length<SEA; z-=R*1.62,j++) for (let x=-(1.6+(6.2-z)*.74)-R*1.88*rnd(j*3.7); x<1.6+(6.2-z)*.74&&spots.length<SEA; x+=R*1.88) spots.push([x+(rnd(spots.length*3.1)-.5)*R*.5,z+(rnd(spots.length*5.7)-.5)*R*.5,(rnd(spots.length*7.3)-.5)*R*1.5]);
  const hill=(x,z,l)=>table(l,[[3.55,.6],[3.65,1.7],[4,2.35],[5,3.0],[6,4.7],[6.7,6.2]])-table(l,[[3.55,.50],[4,.36],[5,.17],[6,.035],[6.7,.01]])*Math.hypot(x*.9,z+.6);
  const bed=new THREE.Mesh(new THREE.PlaneGeometry(44,25,22,20).rotateX(-Math.PI/2).translate(0,0,-7),new THREE.MeshStandardMaterial({ color:'#55585c',roughness:1 })); bed.frustumCulled=false; bed.visible=false; ground.add(bed);
  const st={ l:-1,now:0,shy:0,blow:0,tear:0,sea:-1 }, eye=V(), look=V(), spot=[2.36,.34]; let n=0, first=true, drawn=-1, earth=null, big=null;
  viewfinder(scene,wide=>{ const narrow=smooth(1.2,.62,wide); spot[0]=narrow>.02?1.06:2.36; spot[1]=narrow>.02?1.72:.34; if (space.visible) return { eye:eye.set(0,0,8),look:look.set(.35,0,0),half:.225/Math.min(1,wide*1.0),near:.5,far:60 };
    const up=smooth(3.55,6.6,st.l), lift=Math.max(0,hill(0,3.6,Math.max(3.55,st.l)))*(st.l>3.5?1:0); eye.set(mix(-1.55,-.55,narrow),1.50+lift*1.0+1.1*up,6.7); return { eye,look:look.set(mix(.27,.08,narrow),1.16+lift*.75+.9*up,-.4),half:Math.max(.272+.05*smooth(1.8,3.4,st.l)+.03*up,(.300+.04*smooth(1.8,3.4,st.l))/wide),near:.2,far:700 }; });
  return { width:4,height:4,dir:[0,.1,1],look:[0,1,0],halo:'#bfe3ff',
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; for (const o of scene.children) if (o.isSprite) o.visible=false; }
      u.uTime.value=t; net.u.uTime.value=t; const lg=n?Math.log10(n):-1, go=(k,to,v)=>{ st[k]+=(to-st[k])*glide(dt,v); if (Math.abs(to-st[k])<.0008) st[k]=to; return st[k]; }, l=go('l',lg,2.6), where=cover(n&&lg>=SPACE?1:0,dt); space.visible=!!where; ground.visible=!where; u.uSpace.value=where;
      if (where) { // de aarde zelf is de bal
        if (!earth) { const k={ uBall:{ value:0 } }; earth=planet(space,{ sun:V(.55,.45,.70).normalize(),uniforms:k,head:`uniform float uBall; ${PANELS}`,skin:`{ vec2 q=panels(p); float w=fwidth(p.x)+fwidth(p.y), black=q.x*smoothstep(0.,.012+w,q.y), seam=smoothstep(.020+w,.004,q.y), relief=.86+.14*land+.10*(k.r-.5); vec3 skin=mix(vec3(.90,.90,.87)*relief,vec3(.030,.034,.048)*(1.+land*.9),black); c=mix(c,skin,mix(.30+.55*black,.97,uBall)); c*=1.-.7*seam; cloud*=mix(.8,.32,uBall); spec=max(spec*(1.-uBall),pow(max(0.,dot(n,h)),40.)*.35*uBall); }` }); earth.k=k.uBall; big=glove(space); big.all.scale.setScalar(3.1); }
        const k=smooth(SPACE-.3,9,l); earth.k.value=k; earth.u.uTime.value=t; earth.all.position.set(-.15,-.12,0); earth.all.rotation.set(.25,t*.10+.6,.30); big.all.position.set(1.50,-1.30+.03*Math.sin(t*.8),-.35); big.all.rotation.set(.10,-.85,-.22+.03*Math.sin(t*1.1)); big.u.uBlush.value=1; big.curl(mix(.35,.80,.5+.5*Math.sin(t*.6)),t);
        sun.castShadow=false; sun.target.position.set(0,0,0); sun.position.set(27,22,35); mood(root,{ sky:1.0,skyColor:'#9aa6e6',groundColor:'#4a4470',key:3.0,keyColor:'#fff2dc',rim:.9,rimColor:'#8fa8ff' }); return; }
      // Elke bal komt aanvliegen en blijft liggen waar hij hoort.
      const want=Math.min(n,EXACT), span=Math.max(1,want*.14); heap.need(want); if (st.now>want+span) st.now=want+span; const goal=want?want+span:0; st.now+=(goal-st.now)*glide(dt,3)+(dt?Math.min(goal-st.now,dt*4):0); if (goal-st.now<.02) st.now=goal; const count=Math.min(want,Math.ceil(st.now)), from=st.now===goal&&drawn===goal?count:0;
      if (drawn!==st.now||count!==balls.count) { for (let i=Math.max(0,Math.min(count,drawn<0||count<balls.count?0:Math.floor(Math.min(drawn,st.now)-span)-1)); i<count; i++) { const k=clamp((st.now-i)/span), e=1-k; balls.put(i,heap.X[i]+e*e*(rnd(i*3)-.5)*2.4,heap.Y[i]+e*(1-e)*3.2+e*1.2,heap.Z[i]+e*e*4.6,R*Math.min(1,k*6+.02)); } balls.show(count); balls.count=count; drawn=st.now; }
      net.u.uBlow.value=go('blow',n?swell(Math.min(n,2000)):0,3); net.u.uTear.value=go('tear',n?smooth(480,3500,n):0,3);
      // Vanaf vierduizend stijgt de zee van ballen.
      const s=n&&l>3.56?l:0; if (s!==st.sea) { st.sea=s; if (s) { let any=0; spots.forEach(([x,z,y],i)=>{ const h=hill(x,z,s)+y; if (h>-.05) { sea.put(i,x,h,z,R); any=i+1; } else sea.put(i,0,-60,0,0); }); sea.show(any); const P=bed.geometry.attributes.position; for (let i=0; i<P.count; i++) P.setY(i,Math.max(-.2,hill(P.getX(i),P.getZ(i),s)-R*1.1)); P.needsUpdate=true; } else sea.show(0); bed.visible=!!s; }
      // De handschoen: eerst fier, daarna rood, ineengedoken en half weggedraaid.
      const shy=go('shy',n?.76+.24*smooth(0,2.6,l):0,3.2), deep=s?hill(...spot,s):0; hand.u.uBlush.value=shy>.02?Math.min(1,shy*1.15):0; hand.curl(deep>.4?mix(.05,.40,.5+.5*Math.sin(t*2.2)):shy*.16,t,deep>.4?0:shy*(1.86+.04*Math.sin(t*.9))); hand.all.position.set(spot[0],deep>.05?Math.max(0,deep-.12+.05*Math.sin(t*1.1)):0,spot[1]); hand.all.rotation.set(-.05+.10*shy,mix(-.42,-1.05,shy)+.05*Math.sin(t*.5),.02+.10*Math.sin(t*1.4)*(deep>.4?2:0));
      const up=s?hill(0,1,s):0; sun.castShadow=true; sun.target.position.set(.2,.8+Math.max(0,up)*.8,-1); sun.position.copy(SUN).multiplyScalar(26).add(sun.target.position); mood(root,{ sky:1.55,skyColor:'#cfe6ff',groundColor:'#7f9a58',key:4.7,keyColor:'#ffedc8',rim:.8,rimColor:'#dff0ff' });
    } };
}
