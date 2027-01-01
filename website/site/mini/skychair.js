/* Een tuinstoel aan precies zoveel ballonnen als de gok. Eén ballon trekt alleen de voorpoten van het gras; daarna zakt de tuin weg, dan de straat,
   dan de stad, en bij duizenden hangt hij boven de aarde. Zonder gok staat de stoel klaar in de achtertuin, naast de heliumfles. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide, tamed } from './flow.js';
import { lens } from './optics.js';
import { earthBall } from './planets.js';
import { airliner } from './airliner.js';
import { SUN, firm, suburbia, world } from './suburbia.js';

const mix=(a,b,k)=>a+(b-a)*k, EXACT=4000, MOST=7000, FINE=150, ORBIT=3.35, SEAT=.3925, HUB=V(0,1.62,-.02);
// Hoogte in meters bij het aantal ballonnen (als macht van tien).
const climb=l=>l<=0?0:10**(-.9+1.75*l)*smooth(0,.3,l);

/* ---------- stoel ---------- : aluminium buis met geweven banden, waterkannen als ballast. In meters, voeten op y = 0. */
const chair=signs=>bake((root,{ box,rod,curve,group,disc,sign })=>{
  const g=group(root,0,SEAT,0); g.scale.setScalar(.5); const tube='#e3e9ee', arm='#9a6538', pipe=(pts,r=.032)=>shine(curve(g,tube,pts,r),1);
  for (const s of [-1,1]) { const x=s*.62;
    pipe([[x,-.74,.52],[x,-.36,.34],[x,.18,.06],[x,.3,-.02]]); pipe([[x,-.74,-.56],[x,-.3,-.3],[x,.12,.2],[x,.42,.42]]);
    pipe([[x,-.1,.55],[x,-.1,-.36],[x,-.02,-.46],[x,.5,-.62],[x,1.02,-.78]]); pipe([[x,.36,.44],[x,.44,.38],[x,.44,-.5],[x,.36,-.58]],.027);
    shine(box(g,arm,x,.485,-.05,.13,.05,.86,.024),.5); for (const [y,z] of [[-.755,.535],[-.755,-.575]]) shine(box(g,'#2d3036',x,y,z,.085,.06,.11,.025),.2);
    for (const [y,z] of [[.02,.17],[-.1,-.32]]) shine(disc(g,'#b9c2ca',x+s*.04,y,z,.032,.03,.032,14),1).rotation.z=Math.PI/2; }
  for (const [y,z] of [[-.1,.56],[-.1,-.36],[1.03,-.785],[-.74,.52],[-.74,-.56]]) shine(rod(g,tube,[-.62,y,z],[.62,y,z],.032),1);
  // Banden om en om over en onder elkaar door.
  const lay=(o,len,rows,cols,wide)=>{ const cw=wide/cols, rh=len/rows, G='#23895a', W='#f6f1e0', S='#e8b33e'; for (let i=0; i<cols; i++) for (let j=0; j<rows; j++) { const up=(i+j)%2, x=-wide/2+cw*(i+.5), z=-len/2+rh*(j+.5), a=box(o,i%3===1?S:G,x,up?.012:-.008,z,cw*.84,.012,rh*1.06), b=box(o,W,x,up?-.008:.012,z,cw*1.06,.012,rh*.84); a.rotation.x=(up?1:-1)*.0; b.rotation.z=0; } };
  const seat=group(g,0,-.085,.1); lay(seat,.92,6,8,1.2); const back=group(g,0,.5,-.6); back.rotation.x=Math.PI/2-.31; lay(back,1.08,7,8,1.2);
  for (const [x,z] of [[-.80,.30],[.80,.30],[-.80,-.28],[.80,-.28]]) { const j=group(g,x,-.40,z); shine(box(j,'#d6ecf0',0,.02,0,.21,.31,.27,.07),.8); shine(box(j,'#86c4dc',0,-.05,0,.214,.19,.274,.065),.8); disc(j,'#d9483a',0,.205,.05,.042,.05,.042,14); curve(j,'#d6ecf0',[[0,.15,-.09],[0,.25,-.07],[0,.25,.0],[0,.16,.02]],.018); rod(j,'#e6d6b4',[0,.22,-.02],[-x*.16,.86,0],.010); }
  if (signs) { sign(g,'#5fa6c4','+',.80,-.42,.446,.12,.02); sign(g,'#5fa6c4','×',-.80,-.42,.446,.12,.02); }
  // Een strohoed aan de leuning.
  const h=group(g,.52,1.10,-.83); h.rotation.set(-.24,0,-.42); disc(h,'#e2bd72',0,0,0,.34,.018,.33,30); disc(h,'#e8c680',0,.09,0,.19,.17,.165,26); disc(h,'#a8432f',0,.035,0,.194,.05,.190,26);
});
// Heliumfles met slang, en een doos vol slappe ballonnen.
const helium=signs=>bake((g,{ box,disc,lathe,curve,group,ball,rod,sign })=>{
  const t=group(g,-1.02,0,-1.05); shine(lathe(t,'#c9543a',[[0,0],[.17,0],[.18,.02],[.18,1.02],[.165,1.12],[.12,1.20],[.06,1.24],[0,1.24]],36),.55); shine(disc(t,'#efe4cc',0,.80,0,.1815,.17,.1815,36),.4); shine(disc(t,'#c9a24a',0,1.29,0,.035,.12,.035,14),.8); shine(disc(t,'#c9a24a',.0,1.36,0,.07,.022,.07,12),.7); shine(disc(t,'#d8dcdf',.09,1.30,.02,.045,.03,.045,18),.8).rotation.x=Math.PI/2;
  curve(t,'#2c2b30',[[-.03,1.30,.03],[-.22,1.26,.12],[-.33,.80,.20],[-.28,.25,.32],[-.20,.03,.62],[.05,.03,.98],[.22,.03,1.45]],.012);
  const b=group(g,.86,0,.05); b.rotation.y=-.38; const K='#c99e68'; box(b,'#8f6a40',0,.02,0,.52,.03,.40); for (const s of [-1,1]) { box(b,K,s*.26,.17,0,.015,.33,.41); box(b,K,0,.17,s*.20,.53,.33,.015); const f=box(b,'#d8b079',s*.335,.33,0,.17,.012,.40); f.rotation.z=-s*.42; const q=box(b,'#d8b079',0,.32,s*.275,.52,.012,.16); q.rotation.x=s*.55; }
  const skins=['#f6f1e4','#e8413a','#f7b52c','#2fb5b0','#ef7d3c','#4f86e8','#e95f86']; for (let i=0; i<30; i++) { const m=shine(ball(b,skins[i%7],(rnd(i)-.5)*.42,.27+.09*rnd(i+5),(rnd(i+9)-.5)*.30,.085,.022,.05),.5); m.rotation.set(rnd(i+2)*1.4-.7,rnd(i+3)*tau,rnd(i+4)*1.2-.6); }
  for (const [x,z,c] of [[.40,.16,'#e8413a'],[-.36,.24,'#f7b52c']]) { const m=shine(ball(b,c,x,.20,z,.045,.13,.02),.5); m.rotation.z=x>0?.3:-.3; } rod(b,'#f4ecd8',[.1,.012,.42],[.4,.012,.62],.004);
  if (signs) { sign(b,'#8d6637','=',.0,.17,.212,.15,.012); sign(t,'#c9543a','÷',.05,.80,.176,.12,.02); }
});

/* ---------- ballonnen ---------- : rubber waar het licht doorheen schijnt. Dichtbij een vorm, bij honderden een rond plaatje per stuk. */
const SKINS=['#f4ead6','#e8392f','#f4ead6','#f8b021','#efe2c8','#1fb3ab','#f4ead6','#f07a2e','#f1e6d0','#3f7be6','#f4ead6','#ec5888'];
const RUBBER=`vec3 rubber(vec3 c, vec3 N, vec3 E, float y){ float d=dot(N,SUN), ne=clamp(dot(N,E),0.,1.), f=1.-ne; vec3 deep=c*c*.62+c*.10, col=mix(deep,c*1.04,smoothstep(-.6,.8,d)); col+=c*vec3(1.,.93,.80)*.42*pow(clamp(dot(-N,SUN)*.5+.5,0.,1.),2.5)*(1.-f*.6);
    vec3 r=reflect(-E,N), env=day(vec3(r.x,abs(r.y)+.02,r.z))*(r.y>0.?1.:.45); col=mix(col,mix(env,c,.25),.05+.55*pow(f,3.2)); col+=vec3(1.,.97,.90)*(smoothstep(.945,.975,dot(r,SUN))*.75+.22*pow(max(0.,dot(r,SUN)),14.)); return col*(1.-.4*smoothstep(-.78,-1.12,y)); }`;
const skin=(rows,sides)=>{ const g=new THREE.LatheGeometry(new THREE.SplineCurve([[0,-1.2],[.055,-1.21],[.075,-1.17],[.035,-1.12],[.06,-1.06],[.2,-.98],[.45,-.82],[.72,-.55],[.92,-.18],[.985,.15],[.95,.45],[.82,.7],[.58,.9],[.3,1.0],[0,1.03]].map(p=>new THREE.Vector2(...p))).getPoints(rows),sides); g.computeVertexNormals(); return g; };
const slots=(()=>{ // vaste plekken in een dichte tros: elke volgende ballon komt aan de buitenkant bij
  const L=[], s=1.93, n=13; for (let i=-n; i<=n; i++) for (let j=-n; j<=n; j++) for (let k=-n; k<=n; k++) { const q=i*31+j*7+k*131, x=s*(i+.5*(j&1)+.25*(k&1))+.16*(rnd(q)-.5), z=s*(j*.866+.29*(k&1))+.16*(rnd(q+3)-.5), y=s*k*.86+.4*(rnd(q+7)-.5), w=1+.09*clamp(y/6,-1,1); L.push([x,y,z,Math.hypot(x/w,z/w,y*.88)+.25*rnd(q+11)]); } return L.sort((a,b)=>a[3]-b[3]).slice(0,MOST+1); });

let shapes;
export function skyChair(root,kit,item) {
  shapes??={ skin:skin(26,26),low:skin(12,14),slots:slots() }; const spots=shapes.slots;
  const scene=root.parent, W=world(), u=W.u, [hemi,sun,rim]=scene.children.filter(o=>o.isLight), { group }=kit; W.sky(root);
  hemi.color.set('#cfe4f8'); hemi.groundColor.set('#a49a78'); hemi.intensity=1.25; sun.color.set('#fff0d4'); sun.intensity=3.7; rim.color.set('#bfe0ff'); rim.intensity=.7; scene.add(sun.target);
  scene.userData.shadows=THREE.PCFSoftShadowMap; sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0005; sun.shadow.normalBias=.03; sun.shadow.radius=3; sun.shadow.autoUpdate=false;
  const land=group(root), place=suburbia(land,W), air=group(root), space=group(root), metal=firm(W,2,.42,{ roughness:.62 });
  const put=(p,g,m)=>{ const o=new THREE.Mesh(g,m); o.castShadow=o.receiveShadow=true; p.add(o); return o; }; put(air,chair(item.signs),metal); put(place.near,helium(item.signs),metal);

  const fine=new THREE.InstancedMesh(shapes.skin,new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 n,p,c; varying float y; void main(){ mat4 m=modelMatrix*instanceMatrix; vec4 q=m*vec4(position,1.); p=q.xyz; n=mat3(m)*normal; y=position.y; c=instanceColor; gl_Position=projectionMatrix*viewMatrix*q; }'.replace('c=instanceColor','\n#ifdef USE_INSTANCING_COLOR\nc=instanceColor;\n#else\nc=vec3(1.);\n#endif\n'),
    fragmentShader:`varying vec3 n,p,c; varying float y; ${W.AIR} ${RUBBER} void main(){ gl_FragColor=vec4(rubber(c,normalize(n),normalize(cameraPosition-p),y),1.);
      #include <colorspace_fragment>
    }` }),FINE); fine.setColorAt(0,new THREE.Color()); fine.frustumCulled=false; fine.castShadow=true; air.add(fine);
  // Eén vlakje per ballon, met daarin een echte bol.
  const quad=new THREE.InstancedBufferGeometry(), at=new THREE.InstancedBufferAttribute(new Float32Array(MOST*4),4), tone=new THREE.InstancedBufferAttribute(new Float32Array(MOST*3),3); quad.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); quad.setIndex([0,1,2,0,2,3]); quad.setAttribute('at',at); quad.setAttribute('tone',tone); quad.instanceCount=0;
  const c=new THREE.Color(), tint=i=>c.set(SKINS[(i*5+(i/7|0))%SKINS.length]); for (let i=0; i<MOST; i++) { tint(i); tone.setXYZ(i,c.r,c.g,c.b); }
  const many=new THREE.Mesh(quad,new THREE.ShaderMaterial({ uniforms:u,vertexShader:'attribute vec4 at; attribute vec3 tone; varying vec2 q; varying vec3 c,X,Y,Z; void main(){ vec3 o=(modelMatrix*vec4(at.xyz,1.)).xyz; Z=normalize(cameraPosition-o); X=normalize(cross(vec3(0.,1.,0.),Z)); Y=cross(Z,X); q=position.xy*1.12; c=tone; vec3 p=o+(X*q.x+Y*q.y)*at.w; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader:`varying vec2 q; varying vec3 c,X,Y,Z; ${W.AIR} ${RUBBER} void main(){ float r=length(q*vec2(1.+.10*max(0.,-q.y),1.)); if (r>1.) discard; float z=sqrt(max(0.,1.-r*r)); vec3 N=normalize(X*q.x+Y*q.y+Z*z); gl_FragColor=vec4(rubber(c,N,Z,q.y)*(.72+.28*smoothstep(1.,.80,r)),1.);
      #include <colorspace_fragment>
    }` })); many.frustumCulled=false; air.add(many);
  const cords=1200, cord=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,4,1,true),new THREE.MeshBasicMaterial({ color:'#f1e8d4' }),cords+4); cord.frustumCulled=false; air.add(cord);
  const O=new THREE.Object3D(), A=V(), B=V(), D=V(), Y=V(0,1,0), string=(i,a,b,r)=>{ D.subVectors(b,a); O.position.copy(a).addScaledVector(D,.5); O.scale.set(r,D.length(),r); O.quaternion.setFromUnitVectors(Y,D.normalize()); O.updateMatrix(); cord.setMatrixAt(i,O.matrix); };
  let size={ r:.36,R:.5,mid:2.6,top:3 };
  function hang(k) { // k ballonnen; de laatste groeit nog
    const N=Math.min(MOST,Math.ceil(k-1e-6)), wide=(Math.max(1,k)/.70)**(1/3), R=mix(1.42,2.35,smooth(1.7,3.8,Math.log10(Math.max(1,k)))), r=Math.min(.36,R/(wide+.25)), dense=smooth(5,13,k), mid=HUB.y+.62+r*1.2+Math.max(0,(wide-1)*r)*.93; size={ r,R:Math.max(r,wide*r),mid,top:mid+Math.max(r*1.1,mix(k>3.01?r*2.9:r*1.1,wide*r*1.02,dense)) };
    const spot=(i,o)=>{ const s=spots[i], row=N<4?N:i<N/2?Math.ceil(N/2):Math.floor(N/2), j=N<4||i<N/2?i:i-Math.ceil(N/2), side=(j-(row-1)/2)*r*1.9, up=N<4||i<N/2?0:1; return o.set(mix(side+up*.3*r,s[0]*r,dense),mix(mid-.10*side*side+up*r*1.8,mid+s[1]*r*.96,dense),mix(-up*.5*r+.12*(j%2)*r,s[2]*r,dense)); };
    const close=N<=FINE; fine.visible=close; many.visible=!close; fine.geometry=N>12?shapes.low:shapes.skin; fine.count=close?N:0; quad.instanceCount=close?0:N;
    for (let i=0; i<N; i++) { const grown=clamp(.2+(k-i)*.8), s=r*.985*(.94+.10*rnd(i+4))*grown; spot(i,A); if (close) { O.position.copy(A); D.set(A.x-HUB.x,A.y-HUB.y+.7,A.z-HUB.z).normalize(); O.quaternion.setFromUnitVectors(Y,D); O.scale.setScalar(s); O.updateMatrix(); fine.setMatrixAt(i,O.matrix); fine.setColorAt(i,tint(i)); B.copy(A).addScaledVector(D,-1.17*s); } else { at.setXYZW(i,A.x,A.y,A.z,s); B.copy(A); B.y-=s; } if (i<cords) string(i,HUB,B,.0032); }
    if (close) { fine.instanceMatrix.needsUpdate=true; if (fine.instanceColor) fine.instanceColor.needsUpdate=true; } else at.needsUpdate=true;
    const n=Math.min(N,cords); [[-.31,SEAT+.24,.18],[.31,SEAT+.24,.18],[-.31,SEAT+.51,-.39],[.31,SEAT+.51,-.39]].forEach((q,i)=>string(n+i,A.set(...q),HUB,.0065)); cord.count=N?n+4:0; cord.instanceMatrix.needsUpdate=true;
  }
  // De aarde, de maan en het vliegtuig komen pas bij honderden ballonnen in beeld.
  let globe, moon, jet;
  function* heights() {
  globe=earthBall(space,60,SUN,u.uTime); yield; moon=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),W.paint({ key:'maan',options:{ vertexColors:false,roughness:1 },color:'vec3 n=normalize(vL); float a=texture2D(uGrit,n.xy*.35+n.z*.2).r, b=texture2D(uGrit,n.yz*1.1+n.x*.5).g, k=texture2D(uGrit,n.xy*1.3).b; diffuseColor.rgb=mix(hex(150.,148.,150.),hex(232.,228.,220.),smoothstep(.35,.62,a*.7+b*.3))*(.80+.25*smoothstep(.0,.2,k));' })); space.add(moon);
  // Een lijntoestel dat even komt kijken.
  yield; jet=new THREE.Mesh(airliner(),firm(W,2,.12,{ roughness:.5 })); jet.visible=false; jet.frustumCulled=false; root.add(jet);
  }

  const see=lens(scene,item,{ near:.2,far:900,room:.95 }), P=V(), F=V(), U=V(), R3=V(); let n=0, first=true, seen='', lit=''; const s={ l:0,on:0,c:0 };
  return { width:5,height:4,dir:[.3,.2,1],look:[0,1,0],*more() { yield FINE; yield* heights(); },
    set(v) { n=v; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const go=(v,to,q)=>first?to:Math.abs(to-v)<.0008?to:v+(to-v)*glide(dt,q), lg=n?Math.log10(Math.max(1,n)):0; if (!s.on&&n&&!first&&dt) s.l=0; s.l=go(s.l,lg,4.2); s.on=go(s.on,n?1:0,5); first=false;
      const count=!s.on?0:s.l===lg&&n?n:n?10**s.l*Math.min(1,s.on+.2):s.on, k=tamed(count,EXACT,MOST), l=s.l, orbit=l>ORBIT, high=climb(Math.min(l,ORBIT))*s.on, id=k&&k.toFixed(2); if (id!==seen) { seen=id; hang(k); }
      u.uTime.value=t; land.visible=!orbit; space.visible=orbit; u.uDrop.value=high; u.uHigh.value=orbit?2:smooth(2.45,3.35,l)*.95; place.near.visible=high<900; place.turf.visible=high<13; place.town.visible=high<900; place.cord.visible=high<900;
      // Eén ballon wipt de voorpoten op; daarna hangt de stoel vrij en wiegt hij zacht.
      const free=smooth(.12,.35,l)*s.on, tug=s.on*(1-free)*(.20+.05*Math.sin(t*1.9)), sway=free*Math.sin(t*.7); air.rotation.set(-tug+.016*free*Math.sin(t*.53),.10*free*Math.sin(t*.31),.026*sway,'YXZ'); air.position.set(.05*sway,Math.sin(tug)*.27+.05*free*Math.sin(t*1.1),-.28*(1-Math.cos(tug)));
      land.position.set(-high*.30*smooth(1,60,high),-high,-high*1.62);
      // Kader: eerst de stoel in de tuin, dan stoel en tros samen.
      const top=mix(1.12,size.top*1.07,s.on), slim=smooth(1.05,.7,see.wide), wide=Math.max(mix(.75,.5,slim),size.R*s.on*1.04), up=smooth(.3,1.7,l)*s.on; see.near=orbit||high>30?.6:.2; see.far=orbit?1500:3e6; see.turn=mix(.34,.24,up)+.012*Math.sin(t*.13); see.tilt=orbit?.16:mix(mix(.17,.12,s.on),.27,up)-.05*smooth(2.5,3.3,l); see.used=0;
      see.put(-wide,size.mid*s.on+.5*(1-s.on),0); see.put(wide,size.mid*s.on+.5*(1-s.on),0); see.put(0,top+(1-s.on)*.62,0); see.put(0,mix(-.10,-.16,s.on),.3); if (s.on<1) { const e=1-s.on; see.put(mix(0,mix(1.18,.62,slim),e),.3,0); see.put(mix(0,mix(-1.10,-.62,slim),e),.3,-.6*e); }
      // Wat ver weg staat, hangt vast aan de kijkrichting: zo staat het breed en smal op de goede plek. x en y in halve beelden.
      const C=Math.cos(see.tilt), T=.325; F.set(Math.sin(see.turn)*C,Math.sin(see.tilt),Math.cos(see.turn)*C); R3.set(Math.cos(see.turn),0,-Math.sin(see.turn)); U.crossVectors(F,R3); const away=(o,x,y,d)=>o.copy(F).multiplyScalar(-d).addScaledVector(R3,x*T*Math.min(1.35,see.wide)*d).addScaledVector(U,y*T*d);
      if (orbit) { const o=smooth(ORBIT,9,l), d=60*mix(1.0,5.6,o**.8); away(P,mix(0,.62,o),mix(-3.1,-.72,o),d); globe.all.position.copy(P); globe.all.rotation.set(.3,t*.004+1,.2); globe.sync(); away(moon.position,mix(-1.5,-.80,o),mix(1.5,.62,o),190); moon.scale.setScalar(mix(6,10,o)*Math.min(1,see.wide+.15)); }
      const fly=smooth(2.35,2.55,l)*smooth(3.34,3.2,l); if (jet) jet.visible=fly>.01&&!orbit; if (jet?.visible) { jet.scale.setScalar(6*fly); away(jet.position,-.72+.05*Math.sin(t*.12),-.30+.02*Math.sin(t*.4),150); jet.rotation.set(.10,see.turn-.42,.03,'YXZ'); }
      const R=orbit?4:high<9?mix(9,6,smooth(0,9,high)):6, key=[R.toFixed(2),id,tug.toFixed(2),high<40?high.toFixed(2):''].join(); if (key!==lit) { lit=key; const c=sun.shadow.camera; Object.assign(c,{ left:-R,right:R,top:R,bottom:-R,near:1,far:60 }); c.updateProjectionMatrix(); sun.target.position.set(0,high<9?0:2,high<9?-2.4*(1-smooth(0,9,high)):0); sun.position.copy(sun.target.position).addScaledVector(SUN,30); sun.shadow.needsUpdate=true; }
    } };
}
