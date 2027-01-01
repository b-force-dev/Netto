/* Een ijdele giraffe met precies zoveel nekwervels als de gok, zichtbaar als een zachte gloed door haar nek.
   Eén wervel: een beledigd paardennekje. Tientallen: boven de boomtoppen uit. Honderden: krullen. Daarna de wolken in, en ten slotte de aarde rond. */
import * as THREE from 'three';
import { V, clamp } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { lens } from './optics.js';
import { BASE, RINGS, body, coatOf, ear, eye, fur, head, lid, neck, tail } from './vaingiraffe.js';
import { SUN, cloudsea, grove, littleearth } from './morninggrove.js';

const mix=(a,b,k)=>a+(b-a)*k, HIGH=3.02, ROUND=5.02, R=5, BONE=.16, UP=V(0,1,0), YAW=Math.PI/2-.42, tau=Math.PI*2;
// Lengte van de nek in meters per macht van tien. Van 4 tot 25 wervels oogt hij gewoon: de wervels zelf worden dan kleiner.
const SPAN=[[0,.80],[.301,1.12],[.477,1.36],[.602,1.50],[1,2.12],[1.4,3.10],[1.7,8]];
const length=l=>{ if (l>=1.7) return BONE*10**l*(1-.30*smooth(2,HIGH,l)); let i=1; while (SPAN[i][0]<l) i++; const [a,p]=SPAN[i-1], [b,q]=SPAN[i]; return p*(q/p)**((l-a)/(b-a)); };
let made;
export function neckbones(root,kit,item) {
  const scene=root.parent, U={ ...coatOf(),uHigh:{ value:0 },uDawn:{ value:0 } }; made??={ body:body(),head:head(),tail:tail(),ear:ear(),eye:eye(),lid:lid() };
  mood(root,{ sky:1.15,key:3.3,rim:.8,skyColor:'#eaf3f4',groundColor:'#a9b06c',keyColor:'#ffe2ae',rimColor:'#ffeccb' }); const [hemi,sun,back]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0007; sun.shadow.radius=4; root.add(sun.target); back.position.set(-5,5,-7); scene.background=new THREE.Color('#f3e6c8');
  const wood=grove(root,U), sea=cloudsea(root,U), earth=littleearth(root,U,R), skin=fur(U), N=neck(U); root.add(N.mesh);
  const beast=new THREE.Group(), torso=new THREE.Mesh(made.body,skin), whisk=new THREE.Mesh(made.tail,skin); beast.rotation.y=YAW; beast.add(torso,whisk); whisk.position.set(0,2.40,-1.09); root.add(beast);
  const face=new THREE.Group(), skull=new THREE.Mesh(made.head,skin), lids=[], ears=[]; face.add(skull); root.add(face); for (const s of [1,-1]) { const a=new THREE.Mesh(made.ear,skin); a.position.set(s*.115,.135,.02); a.scale.x=s; face.add(a); ears.push(a); if (s<0) a.material=skin; const e=new THREE.Mesh(made.eye,skin); e.position.set(s*.122,.088,.262); e.rotation.y=s>0?0:Math.PI; face.add(e); const w=new THREE.Mesh(made.lid,skin); w.position.copy(e.position); w.rotation.order='YXZ'; face.add(w); lids.push([w,s]); }
  for (const m of [torso,whisk,skull,...ears]) m.castShadow=m.receiveShadow=true;
  const flash=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:{ a:{ value:0 } },vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'uniform float a; void main(){ gl_FragColor=vec4(1.,.985,.95,a); }' })); flash.frustumCulled=false; flash.renderOrder=99; root.add(flash);

  /* ---------- het pad van de nek ---------- */
  const pts=Array.from({ length:RINGS },()=>V()), rad=new Float32Array(RINGS), d=V(), t1=V(), ax=V(), b=V(), q=new THREE.Quaternion(), foot=V(), fore=V(), gaze=V(), tip={ p:V(),size:1,total:1 }, box={ x0:0,x1:0,y1:0 };
  // Rugzijde langs het pad: overal zo min mogelijk gedraaid, en aan het eind precies achter het hoofd.
  function finish(total,bones,from,to) {
    const D=N.data, all=RINGS; b.copy(fore).negate(); const turn=[]; for (let i=0; i<all; i++) { t1.copy(pts[Math.min(all-1,i+1)]).sub(pts[Math.max(0,i-1)]).normalize(); b.addScaledVector(t1,-b.dot(t1)).normalize(); turn.push(b.x,b.y,b.z); }
    const want=gaze.clone().negate(); want.addScaledVector(t1,-want.dot(t1)).normalize(); const side=t1.clone().cross(b), miss=Math.atan2(want.dot(side),want.dot(b)); box.x0=box.y0=1e9; box.x1=box.y1=box.z1=-1e9;
    for (let i=0; i<all; i++) { const k=i/(all-1), s=k*total, p=pts[i], w=miss*smooth(.15,1,k); t1.copy(pts[Math.min(all-1,i+1)]).sub(pts[Math.max(0,i-1)]).normalize(); b.set(turn[i*3],turn[i*3+1],turn[i*3+2]).applyAxisAngle(t1,w); D[i*4]=p.x; D[i*4+1]=p.y; D[i*4+2]=p.z; D[i*4+3]=rad[i]; const o=(all+i)*4; D[o]=b.x; D[o+1]=b.y; D[o+2]=b.z; D[o+3]=(s-from)/(total-from-to)*bones; box.x0=Math.min(box.x0,p.x); box.x1=Math.max(box.x1,p.x); box.y1=Math.max(box.y1,p.y); box.y0=Math.min(box.y0,p.y); box.z1=Math.max(box.z1,p.z); }
    N.path.needsUpdate=true; N.u.uBones.value=bones; N.u.uPer.value=bones/(total-from-to); N.u.uMetre.value=total/(all-1); tip.p.copy(pts[all-1]); tip.total=total;
  }
  // Op de grond: eerst omhoog, dan krullen, en een sierlijk eind naar het hoofd.
  function ground(l,n,L) {
    const thick=1+.55*smooth(18,130,L), end=Math.min(mix(2.6,5.6,smooth(12,24,L)),L*.42), rise=L-end<5.4?L-end:5.4, ds=L/(RINGS-1), long=smooth(2.3,5,L), p=pts[0].copy(BASE).applyAxisAngle(UP,YAW).add(beast.position).clone(); tip.size=1+.75*smooth(18,140,L); d.set(0,.80,.60).applyAxisAngle(UP,YAW); let turned=0, free=0; const pace=()=>ds/(1.55+.42*Math.sin(free*.37+.6)); for (let s=rise; s<L-end; s+=ds) free+=pace(); const whole=free>Math.PI?Math.round(free/tau)*tau/free:0; free=0;
    for (let i=0; i<RINGS; i++) { const s=i*ds; pts[i].copy(p); rad[i]=mix(mix(.300,.165*thick,smooth(0,Math.min(1.7,L*.85),s)),.128*tip.size,smooth(L-Math.min(1.5,L*.7),L-.05,s));
      if (s<rise) { t1.copy(fore).multiplyScalar(mix(.46,.02,long)+.10*long*Math.sin(s*.9)).add(UP).normalize(); d.lerp(t1,1-Math.exp(-ds*1.25)).normalize(); p.addScaledVector(d,ds); }
      else if (s<L-end) { const w=pace(); free+=w; ax.set(.22*Math.sin(turned*.21),.16*Math.cos(turned*.17),-1).normalize(); d.applyAxisAngle(ax,w*whole); turned+=w*whole; t1.copy(d).add(ax.set(.13,.02,.075).multiplyScalar(whole?1:0)).normalize(); p.addScaledVector(t1,ds); }
      else { t1.copy(gaze).multiplyScalar(.30).add(UP).normalize(); if (d.dot(t1)<-.75) t1.z+=.8; d.lerp(t1,1-Math.exp(-ds*(L>9?1.9/thick:.9))).normalize(); p.addScaledVector(d,ds); } }
    finish(L,n,mix(.36,.25,smooth(.8,2,L)),mix(.10,.15,smooth(.8,2,L)));
  }
  const spread=(list,total,scale)=>{ const c=new THREE.CatmullRomCurve3(list,false,'centripetal'); c.arcLengthDivisions=list.length*14; const long=c.getLength(); c.getSpacedPoints(RINGS-1).forEach((p,i)=>pts[i].copy(p)); for (let i=0; i<RINGS; i++) { const s=i/(RINGS-1)*long; rad[i]=mix(total?mix(.300,.165*scale,smooth(0,1.7,s)):.165*scale,.128*tip.size,smooth(long-1.4*scale,long-.05,s)); } return long; };
  function clouds(k) { // het hoofd op nul, de nek komt uit de diepte
    tip.size=1.25; const D=mix(4.4,6.5,k), arcs=Math.round(mix(1,6,k)), list=[]; // als een zeeslang door de wolken, steeds dichterbij
    for (let i=arcs; i>0; i--) { const m=i%2?1:-1, x=m*(3.4+1.1*i), z=-5.5*i-2, h=1.7+.5*(i%3); list.push(V(x-m*5.2,-D-3.6,z-2.6),V(x-m*2.9,-D+h*.35,z-1.4),V(x,-D+h,z),V(x+m*2.5,-D+h*.2,z+1.2)); }
    list.push(V(4.2,-D-4,-3.4),V(1.2,-D-3.6,-1.6),V(-.55,-D-.6,-.7),V(-.95,-D*.66,-.3),V(-.55,-D*.36,-.1),V(-.12,-D*.12,0),V(0,0,0)); const long=spread(list,0,1.25); finish(long,Math.round(long/.21),0,.04); return D;
  }
  function coil(turns) { // van de rug van de aarde omlaag, rij na rij
    tip.size=2.05; const A=V(.10,.97,.22).normalize(), X=V(1,0,.12).addScaledVector(A,-A.dot(V(1,0,.12))).normalize(), Z=X.clone().cross(A), c=V(0,-R,0), list=[], w=BASE.clone().applyAxisAngle(UP,YAW).add(beast.position); list.push(w,w.clone().add(V(.36,.55,.08)),V(2.0,4.35,.5),V(3.25,3.6,.62),V(4.25,1.9,.5)); const T=turns+.23, high=.70, step=.29; for (let i=0; i<=T*26; i++) { const a=i/26, f=a*Math.PI*2, lat=high-step*a, u=X.clone().multiplyScalar(Math.cos(f)*Math.cos(lat)).addScaledVector(Z,Math.sin(f)*Math.cos(lat)).addScaledVector(A,Math.sin(lat)); if (a<.02) continue; list.push(c.clone().addScaledVector(u,R+.27+.5*smooth(.16,0,a))); }
    const e=list.at(-1), n0=e.clone().sub(c).normalize(), g=e.clone().sub(list.at(-3)).normalize(); list.push(e.clone().addScaledVector(g,.70).addScaledVector(n0,.55),e.clone().addScaledVector(g,1.15).addScaledVector(n0,1.15).addScaledVector(UP,.55),e.clone().addScaledVector(g,1.25).addScaledVector(n0,1.45).addScaledVector(UP,1.35)); const long=spread(list,1,1.35); finish(long,Math.round(long/.23),.25,.04); Object.assign(earth.u.uTurns,{ value:T }); earth.u.uA.value.copy(A); earth.u.uX.value.copy(X); earth.u.uZ.value.copy(Z);
  }

  const view=lens(scene,item,{ near:.3,far:900,room:.95 }), Q=new THREE.Quaternion(), Mx=new THREE.Matrix4(), X=V(), Y=V();
  let n=0, first=true, joy=0, last=''; const s={ l:.8,on:0,turns:1 };
  return { width:6,height:5,dir:[0,.3,1],look:[0,0,0],party:2.2,
    set(v,real) { n=v; if (real&&v===item.truth) joy=1; }, rest() { joy=0; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=n?Math.log10(n):.9, go=(k,to,v)=>{ s[k]+=(to-s[k])*glide(dt,v); if (Math.abs(to-s[k])<.002) s[k]=to; }; if (!s.on&&!dt) s.l=lg; go('l',lg,4); go('on',n?1:0,3.4); joy=Math.max(0,joy-dt*.45);
      const l=s.l, move=Math.abs(lg-l)>.004, gate=c=>Math.exp(-(((l-c)/.14)**2)), a=move?Math.max(gate(HIGH),gate(ROUND)):0; flash.material.uniforms.a.value=a; flash.visible=a>.01; const mode=l>ROUND?2:l>HIGH?1:0; U.uTime.value=t; go('turns',clamp(Math.round(1+(l-ROUND)*.9),1,4),4);
      wood.group.visible=mode===0; sea.group.visible=mode===1; earth.group.visible=mode===2; beast.visible=mode!==1; view.used=0;
      const slim=smooth(1.15,.70,view.wide), shy=1-s.on, huff=smooth(.32,.0,l)*s.on;
      // Zij kijkt schuin naar ons; met een veel te korte nek wendt ze zich beledigd af.
      const look=mode===0?mix(.80,-.10,huff):mode===1?.95:Math.PI-.95, chin=mix(.10,.30,huff)+.03*Math.sin(t*.5)+.12*Math.sin(joy*Math.PI); fore.set(Math.sin(YAW),0,Math.cos(YAW)); gaze.set(Math.cos(look),0,Math.sin(look));
      beast.position.set(mode===0?mix(-.35,2.55,shy):0,mode===0?.045*Math.abs(Math.sin(shy*9))*s.on:-.10,mode===0?mix(.9,-2.75,shy):.15);
      const L=length(Math.min(l,HIGH))*(1-.42*shy), key=mode===0?`0${l.toFixed(4)}${beast.position.x.toFixed(3)}${huff.toFixed(2)}`:mode===1?'1'+l.toFixed(3):'2'+s.turns.toFixed(3); let D=0; if (key!==last) { last=key; if (mode===0) ground(l,Math.abs(l-lg)<.0005&&n?n:10**l,L); else if (mode===1) clouds(smooth(HIGH,ROUND,l)); else coil(s.turns); }
      N.u.uGlow.value=mode===0?smooth(.2,.9,s.on):1;
      // Hoofd op het eind van het pad.
      Y.copy(UP).applyAxisAngle(X.set(0,1,0).cross(gaze).normalize(),-chin); Mx.makeBasis(X.copy(Y).cross(Q0.copy(gaze).applyAxisAngle(X,-chin)).normalize(),Y,Q0); face.quaternion.setFromRotationMatrix(Mx); face.position.copy(tip.p); face.scale.setScalar(tip.size); q.setFromAxisAngle(gaze,.05*Math.sin(t*.7)+.10*Math.sin(joy*Math.PI*2)); face.quaternion.premultiply(q);
      const blink=Math.max(0,1-Math.abs(((t*.23)%1)-.5)*40)*(t>0?1:0), low=mix(.42,.80,huff); lids.forEach(([w,e])=>{ w.rotation.set(0,0,0); w.rotation.y=e>0?0:Math.PI; w.rotation.z=-(mix(low,1.5,blink)); }); ears.forEach((m,i)=>{ const e=i?-1:1; m.rotation.set(0,e*mix(.35,.95,huff),e*(mix(.18,-.35,huff)+.10*Math.sin(t*1.7+i*2)*Math.max(0,Math.sin(t*.43+i)))); }); whisk.rotation.set(.10+.05*Math.sin(t*.9),0,.42*Math.sin(t*1.15)*(.6+.4*Math.sin(t*.31)));

      // Kader.
      U.uHigh.value=mode===1?smooth(HIGH,ROUND,l):mode===2?.6:0; U.uDawn.value=mode===2?1:0; U.uThin.value=mode===0?mix(.016,.0045,smooth(.95,2.1,l)):mode===1?.002:.0; view.turn=.03*Math.sin(t*.13);
      if (mode===0) { const top=Math.max(tip.p.y+.75*tip.size,box.y1+.4), high=smooth(4.8,9,top), wide=mix(1.75,.95,slim); U.uSea.value=-99; view.tilt=mix(.035,-.02,high); if (shy>.5) { view.put(-wide*1.35+slim*.9,0,.5); view.put(5.4-1.5*slim,0,.5); view.put(.8,5.6,-1); } else { const foot=mix(1.95,0,smooth(1.38,1.62,l)); view.put(Math.min(-1.65,box.x0-.6),foot,.9); view.put(Math.max(1.75,tip.p.x+.75*tip.size,box.x1+.5),foot,.9); view.put(0,foot-.15,1.6); view.put(tip.p.x,Math.max(5.9,top),Math.max(0,box.z1*.5)); if (box.y1>7) { view.put(box.x0-.4,8,box.z1); view.put(box.x1+.6,8,box.z1); } } }
      else if (mode===1) { const k=smooth(HIGH,ROUND,l), w=mix(3.2,5.4,k)*mix(1,.55,slim); D=mix(4.4,6.5,k); U.uSea.value=-D-1.5; view.tilt=mix(.10,.20,k); view.put(-w,-D*.5,0); view.put(w,-D*.5,0); view.put(0,1.2,0); view.put(0,-D-.5,1); sea.sea.position.y=-D; }
      else { view.tilt=.10; for (let i=0; i<9; i++) { const f=i/9*Math.PI*2; view.put(Math.cos(f)*(R+.6),-R+Math.sin(f)*(R+.6),1.8); } U.uSea.value=-99; view.put(-1.2,3.4,.3); view.put(2.4,4.9,.3); view.put(tip.p.x,tip.p.y-1.5,tip.p.z); }
      const r=mode===0?Math.max(5.5,(box.x1-box.x0)*.75,box.y1*.62):mode===1?9:8.5, cam=sun.shadow.camera; if (Math.abs(cam.right-r)>.2) { Object.assign(cam,{ left:-r,right:r,top:r,bottom:-r,near:1,far:r*7 }); cam.updateProjectionMatrix(); sun.shadow.normalBias=.012+r*.0016; } sun.target.position.set(mode===0?(tip.p.x*.5):0,mode===0?box.y1*.42:mode===1?-3:-3,0); sun.position.copy(sun.target.position).addScaledVector(SUN,r*3.4);
    } };
}
const Q0=V();
