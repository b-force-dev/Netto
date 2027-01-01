// Een reuzenpanda van 85 cm hoog kijkt naar een bamboescheut die zo hoog wordt als de gok. Alles in centimeters.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { follow, framing, smooth } from './diorama.js';
import { tamed } from './flow.js';
import { mood } from './growth.js';
import { paddock, sunlit } from './paddock.js';
import { V, rnd } from '../worlds.js';

const WHITE='#f7f1e4', BLACK='#26222b', PAD='#4a4048';
let shapes;
const mixed=(a,b,k)=>a+(b-a)*k;
const tuft=(x,y,z,a=1)=>((noise(x*9,y*9,z*9)-.5)*.03+(noise(x*21+3,y*21,z*21)-.5)*.014)*a;

/* Zittend, van opzij en van voren herkenbaar: ronde buik, zwarte schouderband, armen en benen. Hoogte ongeveer 2, voorkant naar +z. */
function panda() {
  const b=new Clay(WHITE,.12);
  b.ball([0,.56,-.06],[.62,.58,.56])
    .ball([0,.92,-.03],[.5,.5,.46],{k:.16})
    // De zwarte band loopt over de schouders door naar de armen.
    .limb([-.3,1.13,-.04],[.3,1.13,-.04],.3,.3,{c:BLACK,k:.1,edge:.05})
    .limb([.4,.2,.12],[.5,.17,.68],.25,.205,{both:true,c:BLACK,k:.08,edge:.03})
    .ball([.515,.235,.83],[.18,.235,.115],{both:true,c:BLACK,k:.06})
    // Linkerarm rust op de knie, de rechter houdt een takje bij de mond.
    .limb([-.44,1.08,.05],[-.6,.66,.32],.19,.165,{c:BLACK,k:.07,edge:.03}).limb([-.6,.66,.32],[-.45,.45,.66],.165,.14,{c:BLACK,k:.05})
    .limb([.44,1.08,.05],[.62,.72,.38],.19,.165,{c:BLACK,k:.07,edge:.03}).limb([.62,.72,.38],[.34,.96,.66],.165,.135,{c:BLACK,k:.05})
    .ball([.29,1.0,.7],[.145,.13,.13],{c:BLACK,k:.04})
    .paint([0,.45,.45],[.3,.32,.2],'#fffaf0',{soft:.6})
    .rough((x,y,z)=>tuft(x,y,z,smooth(.95,.6,z)));
  const list=[[b.build({cell:.044,box:[-.9,-.06,-.72,.9,1.5,1.06],floor:0,shade:.75})]];
  // Voetzolen met kussentjes.
  for (const s of [-1,1]) { list.push([orb(s*.52,.2,.925,.085,.075,.03,[-.1,0,0],14),PAD]); for (let i=0; i<4; i++) list.push([orb(s*.52+(i-1.5)*.068,.335-.018*Math.abs(i-1.5),.92,.027,.03,.02,[0,0,0],8),PAD]); }
  const h=new Clay(WHITE,.09);
  h.ball([0,.1,0],[.5,.43,.42])
    .ball([.26,-.04,.13],[.25,.235,.24],{both:true,k:.12})
    .ball([0,-.06,.36],[.2,.155,.17],{k:.09})
    .ball([0,-.15,.31],[.15,.09,.14],{k:.06})
    .ball([.385,.44,-.04],[.155,.16,.085],{both:true,c:BLACK,k:.035,edge:.02,rot:[0,.25,-.5]})
    .paint([.195,.085,.37],[.098,.135,.14],BLACK,{both:true,soft:.17})
    .paint([.235,.02,.36],[.085,.09,.14],BLACK,{both:true,soft:.2})
    .rough((x,y,z)=>tuft(x,y,z,.8*smooth(.42,.2,z)));
  const face=[[h.build({cell:.031,box:[-.62,-.4,-.5,.62,.68,.6],shade:.6})],
    [orb(0,.015,.528,.068,.044,.036,[-.2,0,0],18),'#1a171d',{gloss:.65}],
    [wire([[0,-.02,.545],[0,-.085,.525]],.0085),'#4a3a3c'],[wire([[-.11,-.115,.475],[-.05,-.12,.512],[0,-.088,.525],[.05,-.12,.512],[.11,-.115,.475]],.0085,6,24),'#4a3a3c']];
  for (const s of [-1,1]) face.push([orb(s*.182,.098,.405,.046,.052,.036,[0,s*.35,0],16),'#4b2c1c',{gloss:.6}],[orb(s*.185,.1,.418,.034,.039,.03,[0,s*.35,0],14),'#08070a',{gloss:1}],[orb(s*.185+.012,.122,.448,.0115,.0125,.008,[0,0,0],8),[4,4,4]]);
  return { body:join(list), head:join(face) };
}
const leaf=(L=1,W=.1)=>{ const pos=[], index=[], N=7; for (let i=0; i<=N; i++) { const k=i/N, w=W*Math.sin(Math.PI*Math.min(1,k*.9+.08))**.8*(1-k*.3); pos.push(-w,k*L,-.25*k*k*L, 0,k*L,-.25*k*k*L-w*.25, w,k*L,-.25*k*k*L); if (i<N) for (const q of [0,1]) { const p=i*3+q; index.push(p,p+1,p+3,p+1,p+4,p+3); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(index); g.computeVertexNormals(); return g; };
const twig=()=>join([[wire([[-.25,-.3,0],[0,0,.03],[.2,.42,0]],.022,7,14),'#7fb04a'],...[[.2,.42,-.5],[.2,.42,.35],[.1,.24,-1.0],[.12,.27,.9],[.17,.38,-.05]].map(([x,y,a],i)=>[leaf(.42,.05).rotateZ(-a-.4).translate(x,y,.01*i),i%2?'#5a9a3c':'#74b448'])]);

/* De scheut: een spits toelopende stengel met geledingen, van onderaf in bruine schutbladen gewikkeld.
   v = hoogte (0..1), de dikte komt er later bij. */
function shoot() {
  const N=90, S=20, pos=[], tint=[], index=[], c=new THREE.Color(), green=new THREE.Color('#6fa83f'), pale=new THREE.Color('#a6cf63');
  for (let i=0; i<=N; i++) for (let j=0; j<=S; j++) {
    const v=i/N, a=j/S*Math.PI*2, r=(1-.26*v)*(v>.72?Math.sqrt(Math.max(0,1-((v-.72)/.28)**1.7)):1), node=Math.abs((v*9)%1-.5)<.02?1:0;
    pos.push(Math.sin(a)*r,v,Math.cos(a)*r); c.copy(green).lerp(pale,.5+.5*Math.sin(a*2+v*9)); c.multiplyScalar(node?1.2:1); tint.push(c.r,c.g,c.b);
    if (i<N&&j<S) { const p=i*(S+1)+j, q=p+S+1; index.push(p,p+1,q,p+1,q+1,q); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(index); g.computeVertexNormals();
  return join([[g,null]]);
}
// Eén schutblad: wikkelt om de stengel en loopt uit in een punt. Straal 1, hoogte 1.
function sheath() {
  const pos=[], tint=[], index=[], N=14, M=28, c=new THREE.Color(), low=new THREE.Color('#7a4f2c'), high=new THREE.Color('#c79a56'), edge=new THREE.Color('#e3c98a');
  for (let i=0; i<=N; i++) for (let j=0; j<=M; j++) {
    const k=i/N, u=j/M*2-1, a=u*2.5*(1-k**2.6)**.75, r=1.07+.09*k+.26*Math.max(0,k-.72);
    pos.push(Math.sin(a)*r,k,Math.cos(a)*r); c.copy(low).lerp(high,k).lerp(edge,Math.abs(u)>.85?.7:0).multiplyScalar(1-.13*(Math.floor(j/2)%2)); tint.push(c.r,c.g,c.b);
    if (i<N&&j<M) { const p=i*(M+1)+j, q=p+M+1; index.push(p,p+1,q,p+1,q+1,q); }
  }
  const tip=wire([[0,.97,1.18],[0,1.12,1.42],[0,1.2,1.75]],.07,5,8);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(index); g.computeVertexNormals();
  return join([[g,null],[tip,'#8fb552']]);
}
// Volwassen stengels op de achtergrond.
const culm=()=>bake((g,{ disc })=>{ for (let i=0; i<9; i++) { disc(g,['#5f9a45','#6aa64b'][i%2],0,(i+.5)/9,0,.5,1/9-.002,.48,14); disc(g,'#c4dc8e',0,(i+1)/9-.002,0,.55,.006,.55,14); } });

export function bamboo(root,kit) {
  shapes??={panda:panda(),twig:twig(),shoot:shoot(),sheath:sheath(),culm:culm(),leaf:join([[leaf(1,.085),'#ffffff']])};
  const { group,mesh,batch }=kit, view={width:7.4,height:7.2,dir:[1.1,1.5,10],look:[0,0,0],halo:'#7fe3b8'};
  const all=group(root), frame=framing(all,view.dir,7.0,6.8), walk=follow(8), skin=matte(), two=matte({side:THREE.DoubleSide});
  // Zacht groen licht tussen de stengels: een bosbodem met blad en mos, en bamboe die in de nevel verdwijnt.
  const SUN=V(5,9,4); mood(root,{ sky:1.25,skyColor:'#e6f4cf',groundColor:'#5d6a3a',key:3.0,keyColor:'#fff3c8',rim:1.6,rimColor:'#d8f0b0' }); sunlit(root,SUN,6);
  const air=paddock({ sun:SUN,top:'#4f8a4a',mid:'#8fbe6c',low:'#dcebae',hills:['#d3e6a6','#c6dd98'],cover:3 }); air.sky(root);
  air.land(all,{ key:'bosbodem',size:9000,bare:`vec2 k=vL.xz; float s=length(fwidth(k)); vec4 A=texture2D(uGrit,k*.0021), B=texture2D(uGrit,k*.0092), E=texture2D(uGrit,k*vec2(.034,.027)), G=texture2D(uGrit,k*vec2(.019,.046)+.3);
    vec3 mos=mix(hex(62.,104.,44.),hex(132.,166.,74.),B.g*.7+E.a*.3), blad=mix(hex(120.,88.,50.),hex(206.,176.,112.),clamp(E.a*.45*smoothstep(3.,.3,s)+G.g*.75-.05,0.,1.)); c=mix(mos,blad,smoothstep(.40,.62,A.r*.6+B.r*.4)); c*=.82+.3*G.r;` });
  const ver=air.dress({ key:'bamboe',options:{ vertexColors:false },glsl:`float v=fract(vL.y*26.+.5), ring=smoothstep(.06,.0,abs(v-.5)); vec3 c=mix(hex(74.,122.,52.),hex(128.,170.,78.),texture2D(uGrit,vec2(vW.x*.7,vL.y*.5)).r); diffuseColor.rgb*=mix(c,hex(196.,214.,140.),ring*.7);` });
  const far=batch(all,new THREE.CylinderGeometry(.9,1,1,7,1,true).translate(0,.5,0),ver,150); far.update(150,(o,i)=>{ const q=i/150, r=230+3600*q**1.7, a=(rnd(i*3+1)-.5)*mixed(2.9,1.5,q); let x=Math.sin(a)*r*1.15; if (Math.abs(x-34)<50+.10*r) x=34+(x<34?-1:1)*(50+.10*r+60*rnd(i+6)); o.position.set(x,-2,-Math.cos(a)*r+(q<.2?40:0)); /* achter de scheut blijft het licht */ o.rotation.set((rnd(i+7)-.5)*.05,i,(rnd(i+2)-.5)*.09); o.scale.set(6.5+4*rnd(i+8),1900+900*rnd(i+4),6.5+4*rnd(i+8)); return ['#ffffff','#e3f0d4','#f4ffd8'][i%3]; });
  // Panda links. Hij groeit een beetje mee met de scheut, zodat hij niet verraadt hoe hoog die is.
  const bear=group(all,-58,0,0); bear.scale.setScalar(48); bear.rotation.y=.42;
  mesh(bear,shapes.panda.body,skin); blot(bear,1.0,.95,'#0c2f26',.62,.012);
  const head=group(bear,0,1.38,.12); mesh(head,shapes.panda.head,skin);
  const snack=mesh(bear,shapes.twig,two,.4,.98,.84); snack.rotation.set(.15,-.2,-.75); snack.scale.setScalar(.92);
  // Bosje bamboe achter de panda.
  const stems=[]; for (let i=0; i<9; i++) stems.push([(i<6?-165:-52)+i*27+16*(rnd(i)-.5),-85-45*rnd(i+4),5.2+2.6*rnd(i+8),(rnd(i+2)-.5)*.1]);
  const wood=batch(all,shapes.culm,skin,9), leaves=batch(all,shapes.leaf,two,150);
  const plant=group(all,34,0,14), stalk=mesh(plant,shapes.shoot,skin), wraps=batch(plant,shapes.sheath,two,26);
  const soil=mesh(plant,new THREE.SphereGeometry(1,20,8,0,Math.PI*2,0,Math.PI/2),'#5b3a24'), shade=blot(plant,1,1,'#0c2f26',.55,.3);
  root.traverse(m=>{ if (m.isMesh&&!m.material.transparent&&m.material!==ver&&m.material.customProgramCacheKey?.().slice(0,3)!=='wei'&&m.material.type!=='ShaderMaterial') m.castShadow=m.receiveShadow=true; });
  let tall=0;
  function grove(high) {
    if (Math.abs(high-tall)<1) return;
    tall=high;
    wood.update(9,(o,i)=>{ const [x,z,w,q]=stems[i]; o.position.set(x,-1,z); o.rotation.z=q; o.scale.set(w,2100*(.9+.25*rnd(i+1)),w); return i%2?'#e6f0d2':'#cfe2bd'; });
    leaves.update(150,(o,i)=>{ const [x,z,,q]=stems[i%9], h=high*(.42+.62*rnd(i*3)); o.position.set(x-q*h,h,z); o.rotation.set(1.1+.9*rnd(i+5),rnd(i*7)*6.28,0,'YXZ'); o.scale.setScalar(26+20*rnd(i+2)); return ['#3f8a4a','#57a350','#2f7446','#76b757'][i%4]; });
  }
  return {
    ...view,
    set(n) { walk.set(tamed(n,700,1500)); plant.visible=Boolean(n); },
    update(t,dt) {
      air.u.uTime.value=t;
      const n=walk.step(dt), show=n||60, wide=Math.min(9.5,Math.max(.6,1.35*show**.42)), k=.1*show**.42, top=Math.max(118,n*1.04);
      bear.position.x=30-88*k; grove(Math.max(190,Math.min(420,top*1.2)));
      stalk.scale.set(wide,show,wide);
      const many=Math.min(26,Math.max(4,Math.round(5+show/42)));
      wraps.update(many,(o,i)=>{ const v=i/many, w=wide*(1-.24*v)*(v>.7?Math.sqrt(Math.max(.05,1-((v-.7)/.3)**2)):1), H=Math.min(show*.42,Math.max(show/many*1.35,wide*3.1)); o.position.set(0,v*(show-H*.86),0); o.rotation.y=i*2.62+.4; o.scale.set(w,H,w); return ['#ffffff','#f2e3cc','#e6efcf'][i%3]; });
      plant.rotation.z=.008*Math.sin(t*.8); soil.scale.set(wide*2.1,wide*.6,wide*2); shade.scale.set(wide*3.6,1,wide*3.2);
      // De panda kijkt naar de punt van de scheut.
      const look=n?Math.atan2(n-66*k,95*k):.05;
      head.rotation.set(-Math.max(-.32,Math.min(.62,look*.62))+.03*Math.sin(t*.7),(n?.42:0)+.08*Math.sin(t*.5),.06*Math.sin(t*.43),'YXZ');
      bear.scale.set(48*k,48*k*(1+.008*Math.sin(t*1.7)),48*k); snack.rotation.z=-.75+.05*Math.sin(t*2.6);
      const X=bear.position.x, box=[X-50*k,X+46*k,0,98*k,-20*k,45*k];
      const size=frame(n?[box,[30-6*k,34+32*Math.min(1,k),-4*k,n+4*k,0,24],[X-54*k,30+48*k,-6*k,60*k,-30*k,60*k]]:[[X-54*k,X+58*k,-4*k,102*k,-20*k,50*k]],n&&[[X-12*k,60*k,-6*k,96*k,0,30*k],.0,1]);
      air.u.uNear.value=(root.parent.userData.dist??13)+80*size; air.u.uHaze.value=1100*size;
    },
  };
}
