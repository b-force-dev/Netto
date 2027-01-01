/* Een bungeesprong van de toren van Macau, bij zonsondergang. De springer hangt altijd even diep onder de steiger als je gok:
   één meter is een hupje van een tuintrapje aan een belachelijk kort koord, honderden meters een duik boven de stad, en een gekke gok komt uit de ruimte.
   De toren groeit mee met de sprong en verklapt dus niets. */
import * as THREE from 'three';
import { join, wire } from '../clay.js';
import { baking, shine } from '../craft.js';
import { matte, blotGeo, blotMaterial } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { frame } from './anatomy.js';
import { portions } from './portions.js';
import { dressing } from './tailor.js';
import { SUN, POD, ARM, shared, backdrop, macauPieces, town, bridges, tower, trees } from './macau.js';

const HIGH=8, WIDE=5.4, DIR=[.16,.115,1], SKY=2e6, STEPS=9, IDLE=520;
const mix=(a,b,k)=>a+(b-a)*k;
const POSE={
  P:frame([0,.975,-.01],[0,1,.05],[0,-.05,1]), T:frame([0,1.28,-.02],[0,1,-.2],[0,.2,1]), H:[0,1.655,-.055], look:[0,1,-.24], face:[0,.24,1],
  legs:[{ knee:[.075,.52,.03],ankle:[.06,.1,-.03],front:[.1,0,1],toes:[.08,-.25,1] },{ knee:[-.075,.525,.05],ankle:[-.06,.105,.0],front:[-.1,0,1],toes:[-.08,-.25,1] }],
  arms:[{ elbow:[.445,1.47,-.06],wrist:[.70,1.57,-.03],front:[0,.2,1],down:[1,.32,.05],palm:[0,-1,.35],hand:{ curl:[.08,.1,.12,.18],thumb:[.1,.8],spread:.16 } },
    { elbow:[-.445,1.45,-.06],wrist:[-.70,1.53,-.03],front:[0,.2,1],down:[-1,.28,.05],palm:[0,-1,.35],hand:{ curl:[.08,.1,.12,.18],thumb:[.1,.8],spread:.16 } }],
};
function* jumper() {
  const p=yield* dressing({ pose:POSE,kind:'sweater',coat:'#f6f1e8',pants:'#2f4a86',shoes:'#f7efe2',sole:'#e9dccb',skin:'#d49a76',hair:'#4a2c1c',style:'short',rough:1.6,smile:2 }), M=p.at.matrix(), L=[...p.body], H=p.head.map(([g,c,x])=>[g.applyMatrix4(M),c,x]);
  // Het tuig ligt strak op de kleren: elk punt wordt van buitenaf op de stof gelegd.
  const cloth=[p.body[0][0],p.body[1][0]].map(g=>{ const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({ side:2 })); g.computeBoundingSphere(); return m; }), ray=new THREE.Raycaster();
  const lay=function*(pts,from,off=.007) { const out=[]; for (const q of pts) { const c=V(...q), d=c.clone().sub(V(...(from||[0,q[1],0]))).normalize(); ray.set(c.addScaledVector(d,.5),d.clone().negate()); const hit=ray.intersectObjects(cloth,false)[0]; out.push(hit?hit.point.addScaledVector(d,off).toArray():q); yield; } return out; };
  const strap=function*(pts,from,c='#d8432f',r=.0145) { L.push([wire(yield* lay(pts,from),r,6,pts.length*4),c,{ gloss:.15 }]); };
  const loop=(n,f)=>Array.from({ length:n+1 },(_,i)=>f(i/n*tau));
  yield* strap(loop(20,a=>[.16*Math.sin(a),1.035,.12*Math.cos(a)])); yield* strap(loop(20,a=>[.17*Math.sin(a),1.225,.12*Math.cos(a)]),null,'#d8432f',.011);
  for (const s of [-1,1]) { yield* strap([[s*.09,1.04,-.12],[s*.05,1.15,-.12],[-s*.0,1.25,-.12],[-s*.055,1.36,-.12],[-s*.095,1.46,-.10]],[0,1.25,0]); yield* strap([[s*.10,1.04,.12],[s*.10,1.2,.13],[s*.10,1.35,.12],[s*.105,1.44,.08],[s*.1,1.49,.0]],[0,1.2,0]); const [kx,ky,kz]=POSE.legs[s>0?0:1].knee; yield* strap(loop(16,a=>[s*.09+.1*Math.sin(a),.80-.05*Math.sin(a)*s,.1*Math.cos(a)]),[s*.09,.80,0]); }
  L.push([new THREE.BoxGeometry(.07,.05,.02).translate(0,1.252,-.137),'#ffd23f',{ gloss:.3 }]);
  // Zachte banden om de enkels.
  for (const s of [-1,1]) L.push([new THREE.CylinderGeometry(.066,.056,.15,20).translate(s*.064,.215,s>0?-.01:.018),'#23263f'],[new THREE.CylinderGeometry(.068,.066,.026,20).translate(s*.065,.255,s>0?-.008:.02),'#ffd23f'],[new THREE.CylinderGeometry(.0605,.059,.026,20).translate(s*.063,.175,s>0?-.014:.014),'#ffd23f']);
  L.push([wire([[-.07,.215,-.05],[-.04,.225,-.115],[0,.23,-.135],[.04,.225,-.125],[.07,.215,-.075]],.014,8,18),'#23263f']);
  return join([...L,...H]);
}
/* Het tuintrapje: twee treden met een springplankje, en voor hogere gokken een steeds langere ladder. */
const plank=()=>baking((g,{ box,rod })=>{ for (let i=0; i<4; i++) box(g,i%2?'#c98f5a':'#b87c49',-.12,-.03,-.27+i*.18,1.06,.055,.165,.012); for (const x of [-.45,.25]) box(g,'#8d5c36',x,-.085,0,.07,.06,.72,.01); });
const shrub=()=>{ const L=[]; for (let i=0; i<46; i++) { const a=i*2.4, r=.5*Math.sqrt((i%23)/23), y=.12+.34*(1-r*r*3)*rnd(i*3)+.12; L.push([new THREE.SphereGeometry(.10+.05*rnd(i),6,5).scale(1,.7,1).translate(Math.cos(a)*r*1.5,y,Math.sin(a)*r),['#4d7a45','#5f9150','#3c6640'][i%3]]); } for (let i=0; i<22; i++) { const a=i*2.4+.4, r=.56*Math.sqrt(i/22); L.push([new THREE.SphereGeometry(.045,6,5).translate(Math.cos(a)*r*1.5,.42+.12*rnd(i*5)-r*.25,Math.sin(a)*r+.04),['#ff8f7a','#ffd0a0','#f5607c'][i%3]]); } return join(L); };
const balusters=()=>baking((g,{ box,lathe })=>{ const W=60; box(g,'#e9d8cd',0,.98,0,W,.13,.34,.03); box(g,'#d8c4bf',0,.10,0,W,.2,.36,.03); for (let x=-W/2+.25; x<W/2; x+=.42) { const b=lathe(g,'#f0e0d2',[[.05,.2],[.075,.24],[.05,.30],[.095,.48],[.09,.56],[.045,.76],[.07,.84],[.07,.92]],7); b.position.set(x,0,0); } for (let x=-W/2; x<=W/2; x+=6) { box(g,'#ecdcd0',x,.55,0,.42,1.1,.42,.03); box(g,'#f5e8da',x,1.13,0,.52,.09,.52,.03); } });
const lamppost=()=>baking((g,{ disc,rod,ball,box })=>{ disc(g,'#2f3150',0,.15,0,.17,.3,.11,14); rod(g,'#2f3150',[0,.2,0],[0,3.1,0],.045); ball(g,'#2f3150',0,1.0,0,.075); box(g,'#2f3150',0,3.05,0,.9,.05,.05,.01); for (const x of [-.42,.42]) { disc(g,'#2f3150',x,3.12,0,.09,.05,.12,12); disc(g,'#2f3150',x,3.58,0,.19,.12,.02,12); } });
function blades() { const pos=[], nor=[], col=[], c=new THREE.Color(); for (let i=0; i<7; i++) { const a=i*2.4, r=.05*Math.sqrt(i), x=Math.cos(a)*r, z=Math.sin(a)*r, h=.07+.07*rnd(i*3), b=i*1.7, w=.008; pos.push(x-w*Math.cos(b),0,z-w*Math.sin(b),x+w*Math.cos(b),0,z+w*Math.sin(b),x+.04*Math.cos(a),h,z+.04*Math.sin(a)); for (let k=0; k<3; k++) { nor.push(0,1,0); c.set(k<2?'#4f7340':'#c3d86a'); col.push(c.r,c.g,c.b); } } const g=new THREE.BufferGeometry(); for (const [n,l] of [['position',pos],['normal',nor],['color',col]]) g.setAttribute(n,new THREE.Float32BufferAttribute(l,3)); return g; }

const stock=portions({ man:jumper,plank,shrub,rail:balusters,post:lamppost,blades });
export function* bungee(root,kit) {
  const { group,mesh,batch }=kit, scene=root.parent;
  for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o);
  scene.onBeforeRender=(r,s,cam)=>{ if (cam.far<3e4) { cam.far=3e4; cam.updateProjectionMatrix(); } }; // de heuvels liggen kilometers verderop
  const hemi=new THREE.HemisphereLight('#9d93e2','#5f4870',1.75), sun=new THREE.DirectionalLight('#ff9d5c',5.4), fill=new THREE.DirectionalLight('#ffd9c8',1.45); sun.position.set(-7,3.2,-6.5); fill.position.set(-3,4,9); scene.add(hemi,sun,fill);
  const shapes=stock();
  const u=shared(), skin=matte({ roughness:.74 }), land=group(root); backdrop(root,u); yield;
  const city=group(land), blocks=yield* town(city,u), spans=bridges(city,u), spire=yield* tower(kit,land); yield;

  /* ---------- het park aan het water ---------- */
  const park=group(land), steps=group(park);
  mesh(steps,shapes.plank,skin,0,0,0); const board=steps.children[0], tread=batch(steps,new THREE.BoxGeometry(1,1,1),matte({ vertexColors:false,roughness:.8 }),90); tread.mesh.geometry.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(24),1));
  const grove=yield* trees(kit,land,skin); yield; mesh(park,shapes.rail,skin,0,0,-8.6); const heads=new THREE.MeshBasicMaterial({ color:'#ffe0a6' }); for (const x of [-9,3.4,15]) { mesh(park,shapes.post,skin,x,0,-7.6); for (const s of [-.42,.42]) mesh(park,new THREE.SphereGeometry(.17,14,10),heads,x+s,3.33,-7.6); }
  const beds=[[1.9,-1.5,1],[2.9,-2.1,1.25],[4.2,-2.4,1.1],[-3.9,-3.0,1.2],[-5.2,-2.7,1],[6.0,-3.2,1.4]]; const bush=batch(park,shapes.shrub,skin,beds.length); bush.update(beds.length,(o,i)=>{ const [x,z,s]=beds[i]; o.position.set(x,-.05,z); o.scale.setScalar(s); o.rotation.y=i*2.1; });
  yield; const TUFTS=1300, tuft=batch(park,shapes.blades,new THREE.MeshStandardMaterial({ vertexColors:true,side:2,roughness:.8 }),TUFTS); tuft.update(TUFTS,(o,i)=>{ const z=3.4-10.5*rnd(i*3+1), x=(rnd(i*7+2)*2-1)*(2.6+(3.4-z)*.75); o.position.set(x,0,z); o.rotation.y=i*2.4; o.scale.setScalar(.7+.7*rnd(i*5)); });
  yield; const shade=mesh(park,blotGeo(),blotMaterial('#1a1740',.5),0,.012,.35); shade.scale.set(1.1,1,.8);

  /* ---------- wolken onder de hoge sprongen ---------- */
  const puffs=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,1),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ ...u,show:{ value:0 } },
    vertexShader:'varying vec2 q; varying float seed; varying vec3 vW; void main(){ q=position.xy; vec4 c=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.); float s=length((modelMatrix*instanceMatrix)[0].xyz); seed=fract(instanceMatrix[3].x*.00137+instanceMatrix[3].z*.00071); vec4 p=viewMatrix*c; p.xy+=position.xy*s; vW=c.xyz; gl_Position=projectionMatrix*p; }',
    fragmentShader:`varying vec2 q; varying float seed; varying vec3 vW; uniform float show; uniform sampler2D grain; void main(){ vec2 p=q*vec2(1.,2.); float r=length(p*vec2(1.,p.y<0.?1.5:1.)); float n=texture2D(grain,q*.42+seed*7.).b*.62+texture2D(grain,q*1.2+seed*3.).b*.38; float a=smoothstep(.62,.05,r-(n-.5)*1.7); vec3 c=mix(vec3(.24,.17,.42),vec3(1.,.55,.36),clamp(.45+.55*p.y-.35*p.x+(n-.5)*1.5,0.,1.)); gl_FragColor=vec4(c,a*show*.92);
      #include <colorspace_fragment>
    }` }),46); puffs.frustumCulled=false; puffs.renderOrder=3; land.add(puffs);
  { const o=new THREE.Object3D(); for (let i=0; i<46; i++) { const a=i*2.4, r=900+9500*Math.sqrt(i/46); const z=-600-11000*rnd(i*3+1); o.position.set((rnd(i*7+2)*2-1)*(3200-z*.55),i%5?1300+900*rnd(i*5):700,i%5?z:1200+2500*rnd(i)); o.scale.setScalar(900+1300*rnd(i*7)); o.updateMatrix(); puffs.setMatrixAt(i,o.matrix); } }

  /* ---------- springer en koord ---------- */
  const lean=group(root), dive=group(lean), man=mesh(dive,shapes.man,matte({ roughness:.72 }));
  const A={ value:V() }, B={ value:V() }, C={ value:V() }, D={ value:V() }, fat={ value:.02 }, coils={ value:40 }, rope=new THREE.MeshStandardMaterial({ roughness:.55,color:'#ffcf3a' });
  rope.onBeforeCompile=s=>{ Object.assign(s.uniforms,{ A,B,C,D,fat,coils }); s.vertexShader='uniform vec3 A,B,C,D; uniform float fat; varying float along, turn; vec3 bez(float t){ float s=1.-t; return s*s*s*A+3.*s*s*t*B+3.*s*t*t*C+t*t*t*D; }\n'+s.vertexShader.replace('#include <beginnormal_vertex>','float t0=position.y; vec3 way=normalize(bez(min(t0+.01,1.))-bez(max(t0-.01,0.))), e1=normalize(cross(way,vec3(.3,.2,1.))), e2=cross(way,e1); vec3 objectNormal=e1*position.x+e2*position.z; along=t0; turn=atan(position.x,position.z);').replace('#include <begin_vertex>','vec3 transformed=bez(t0)+objectNormal*fat;');
    s.fragmentShader='varying float along, turn; uniform float coils;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float w=along*coils+turn/6.2832; diffuseColor.rgb*=mix(.62,1.12,smoothstep(.2,.4,abs(fract(w)-.5))*clamp(1.4-fwidth(along*coils)*2.,0.,1.)+.45*clamp(fwidth(along*coils)*2.-.4,0.,1.));'); };
  const cord=mesh(root,new THREE.CylinderGeometry(1,1,1,8,64,true).translate(0,.5,0),rope); cord.frustumCulled=false;

  let want=0, now=0, first=true, typed=0, glow; const tip=V(), foot=V(), P=(v,x,y,z)=>v.set(x,y,z).multiplyScalar(land.scale.x).add(land.position);
  // Van een gok naar de maten van het beeld. De mast boven op de toren hoort er helemaal bij. Voorbij de rand van de ruimte wordt alles samengedrukt.
  function lay(n,idle,t) {
    const deep=n>SKY?SKY*(n/SKY)**.22:n, T=mix(deep+mix(.3,Math.max(2.35,.5*deep),smooth(1.5,4.2,deep)),IDLE,idle), s=(T/400)**.75, low=deep<STEPS&&idle<.5;
    const far=smooth(5.3,6.5,Math.log10(Math.max(1,deep))), mast=T+98*s, near=low?T*1.45+2.7*smooth(9,1,T):(mast+.17*T)*1.04, F=Math.exp(mix(mix(Math.log(near),Math.log(T*2.5),far),Math.log(4.6),idle)), k=HIGH/F, reach=(POD+ARM)*s;
    const edge=low?-.62:-reach, fx=mix(mix(-.055*F,-.02*F,far),edge+.42,idle), fy=mix(low?T*.5+.46*smooth(6,1,T):mix((mast-.17*T)/2,-.12*T,far),T+.70,idle);
    land.scale.setScalar(k); land.position.set(-fx*k,-fy*k,0); u.unit.value=k; u.origin.value.copy(land.position); u.time.value=t;
    spire.group.visible=!low; if (!low) spire.set(T,s); grove(low?.02:s,F); steps.visible=low; park.visible=F<120; blocks.visible=spans.visible=F<6e4; puffs.material.uniforms.show.value=smooth(900,3200,T)*(1-smooth(2e5,9e5,T)); puffs.visible=puffs.material.uniforms.show.value>0;
    if (low) { board.position.set(-.12,T,0); const lev=Math.max(2,Math.round(T/.42)), out=.30; tread.update(lev-1+4,(o,i)=>{ if (i<4) { const sx=i<2?1:-1, z=i%2?.3:-.3, top=T-.06; o.position.set(-.12+(sx>0?.30+out*T*.22:-.34-out*T*.10),top/2,z); o.scale.set(.07,top+.02,.07); o.rotation.z=sx>0?Math.atan(out*T*.44/top):-Math.atan(out*T*.20/top); return '#a9713f'; } const q=(i-3)/lev, y=T*q; o.position.set(-.12+.30+out*T*.44*(1-q)+.02,y,0); o.scale.set(.24,.045,.66); return i%2?'#c98f5a':'#b87c49'; }); shade.scale.set(.9+.18*T,1,.6); shade.material.opacity=.5; } else shade.material.opacity=0;
    // De springer blijft altijd groot genoeg om te zien.
    const tall=1.78, size=mix(Math.max(tall,F*mix(.215,.18,smooth(1.5,3,Math.log10(T)))),tall,idle)/1.78, spin=mix(2.92*smooth(1.3,3.6,deep),0,idle), swing=1-idle;
    const bob=t?Math.sin(t*.9)*.012*F*swing:0, ax=mix(edge-(low?.42+.21*T:mix(.115,.10,far)*F),edge+.42,idle), ay=mix(T-deep*(low&&deep<2?1:1)+bob*(low?.4:1),T+.0,idle), az=mix(low?.12:.02*F,0,idle);
    P(foot,ax,ay,az); lean.position.copy(foot); lean.scale.setScalar(size*k); lean.rotation.y=mix(2.62,2.45,idle)+(t?.10*Math.sin(t*.37)*swing:0);
    dive.rotation.x=mix(spin,.05+(t?.012*Math.sin(t*1.1):0),idle)+(t?.05*Math.sin(t*.7)*swing:0); man.position.y=mix(-.0,.0,idle); if (spin>.3) man.position.y=-.2*smooth(.3,1.5,spin);
    root.updateWorldMatrix(true,true); foot.set(0,.225,-.12).applyMatrix4(man.matrixWorld); root.worldToLocal(foot); P(tip,low?-.55:edge,low?T-.02:T-.12*s,low?.2:0);
    const L=tip.distanceTo(foot), w=t?.03*Math.sin(t*1.3)*L:0; A.value.copy(tip); D.value.copy(foot);
    if (idle>.5) { B.value.copy(tip).add(V(-.55,-2.6,.35)); C.value.copy(foot).add(V(-.5,-2.9,.9)); } else { const sl=low?.55:.045; B.value.lerpVectors(tip,foot,.33).add(V((low?-.10:-.035)*L-w,-sl*L*.6,.06*L)); C.value.lerpVectors(tip,foot,.72).add(V((low?.16:.055)*L+w,low?-sl*L:.05*L,.08*L)); }
    fat.value=mix(Math.max(.022*k,.021),.024*k,idle); coils.value=Math.max(8,L*7);
  }
  return {
    height:HIGH,width:WIDE,dir:DIR,look:[0,0,0],halo:'#ff9a6a',
    set(n) { typed=n; want=n?Math.log(n):0; if (first&&n) now=want; },
    update(t,dt) {
      glow??=scene.children.find(o=>o.isSprite); if (glow) glow.visible=false;
      now+=(want-now)*(first?1:glide(dt,4)); if (Math.abs(want-now)<.0015) now=want; first=false;
      lay(typed?Math.exp(now):IDLE/1.5,typed?0:1,t);
    },
  };
}
bungee.pieces=[...macauPieces,...stock.pieces];
