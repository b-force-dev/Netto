// Een reuzenpanda van 85 cm hoog kijkt naar een bamboescheut die zo hoog wordt als de gok. Alles in centimeters.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { follow, framing, smooth } from './diorama.js';
import { HEX, dome, weave } from './optics.js';
import { tamed } from './flow.js';
import { mood } from './growth.js';
import { rnd } from '../worlds.js';

const WHITE='#f7f1e4', BLACK='#26222b', PAD='#4a4048';
let shapes;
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

/* Vroege ochtend: lichte lucht, nevel en rijen groene heuvels. De lucht hangt om de camera en blijft dus staan als we achteruit gaan. */
const MORNING=`uniform sampler2D uGrit; ${HEX}
  vec3 heaven(vec3 d){ float h=d.y, az=atan(d.x,-d.z), sun=exp(-2.6*length(vec2(az+.42,h-.10))); vec3 c=mix(hex(226.,240.,214.),hex(132.,196.,206.),smoothstep(.0,.20,h)); c=mix(c,hex(58.,138.,176.),smoothstep(.16,.55,h)); c=mix(c,hex(255.,240.,196.),sun*.75);
    float w=texture2D(uGrit,vec2(az*.30,h*1.5+.2)).r*.6+texture2D(uGrit,vec2(az*.85,h*4.)).g*.4; c=mix(c,hex(250.,250.,238.),smoothstep(.52,.72,w)*smoothstep(.06,.16,h)*.6);
    float A=.060+.085*texture2D(uGrit,vec2(az*.16+.33,.3)).r, B=.030+.075*texture2D(uGrit,vec2(az*.27+.1,.7)).g+.004*texture2D(uGrit,vec2(az*6.,.2)).r, C=.008+.052*texture2D(uGrit,vec2(az*.45+.6,.45)).r+.008*texture2D(uGrit,vec2(az*9.,.9)).a;
    vec3 mist=hex(214.,232.,206.); c=mix(c,mix(mist,hex(112.,168.,168.),clamp(h/A,0.,1.)),smoothstep(.002,-.002,h-A)); c=mix(c,mix(mist,hex(84.,148.,118.),clamp(h/B,0.,1.)),smoothstep(.002,-.002,h-B)); return mix(c,mix(mist,hex(70.,132.,82.),clamp(h/C,0.,1.)),smoothstep(.002,-.002,h-C)); }\n`;
// Klein vlekkenplaatje voor lucht, heuvels en gras.
function mottle() {
  const N=128, sheets=[weave(N,[4,8,16,32],3),weave(N,[8,16,32,64],9)], data=new Uint8Array(N*N*4);
  for (let i=0; i<N*N; i++) { for (let k=0; k<2; k++) data[i*4+k]=sheets[k][i]*255; data[i*4+3]=data[i*4+1]; }
  const t=new THREE.DataTexture(data,N,N); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true; return t;
}
// De grasgrond loopt door tot in de nevel aan de horizon. Het patroon zit vast aan het bos en schaalt dus mee; van veraf neemt een grover patroon het over.
function meadow(root,uGrit) {
  const at={ value:new THREE.Vector3() }, scale={ value:1 }, m=new THREE.MeshStandardMaterial({ roughness:1 });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{ uGrit:{ value:uGrit },uAt:at,uScale:scale }); s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=`varying vec3 vW; uniform sampler2D uGrit; uniform vec3 uAt; uniform float uScale; ${HEX}
      float moss(vec2 p){ float l=log2(1./uScale)*.5, k=floor(l), f=smoothstep(0.,1.,l-k); vec2 q=p*.0035*exp2(-2.*(k-2.)); return mix(texture2D(uGrit,q).r*.6+texture2D(uGrit,q*3.7).g*.4,texture2D(uGrit,q*.25).r*.6+texture2D(uGrit,q*.925).g*.4,f); }\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=(vW.xz-uAt.xz)/uScale; float a=moss(p), b=texture2D(uGrit,p*.021).g; diffuseColor.rgb=mix(hex(52.,112.,58.),hex(150.,190.,88.),smoothstep(.34,.68,a))*(.86+.28*b);`).replace('#include <opaque_fragment>',`float far=length(vW-cameraPosition); outgoingLight=mix(outgoingLight,hex(214.,232.,206.),1.-exp(-max(0.,far-13.)*.034));
      #include <opaque_fragment>`); }; m.customProgramCacheKey=()=>'ochtendgras';
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(600,600).rotateX(-Math.PI/2),m); mesh.frustumCulled=false; mesh.renderOrder=-3; root.add(mesh);
  return to=>{ mesh.position.y=to.position.y; at.value.copy(to.position); scale.value=to.scale.x; };
}
/* Het bos: stengels van vier tot zeven meter, ieder een andere hoogte. Het heeft altijd dezelfde maat, dus je ziet de scheut er echt bovenuit groeien.
   Links en rechts en ver naar achteren, met ruimte voor de scheut. */
const STEMS=Array.from({ length:64 },(_,i)=>{ const row=i/63, z=-95-1250*row**1.5-40*rnd(i+4), x=(i<9?-170+i*42:(rnd(i*3+1)-.5)*(620+2300*row))+18*(rnd(i)-.5); return { x,z,w:(5+3*rnd(i+8))*(1+.5*row),q:(rnd(i+2)-.5)*.09,h:410+290*rnd(i*7+1) }; });

/* Verder naar achteren en opzij gaat het bos door tot in de nevel: rijen platte stroken met stengels erop, ver weg steeds verder uit elkaar.
   Ze komen pas in beeld als we zo ver achteruit gaan dat je anders voorbij de bosrand kijkt. */
const REACH=900, TALL=760;
function thicket() {
  const w=512, h=432, c=document.createElement('canvas'), x=c.getContext('2d'); c.width=w; c.height=h; x.fillStyle='#000'; x.fillRect(0,0,w,h); // rood = dekking, groen = licht
  const twice=(px,draw)=>{ for (const o of [-w,0,w]) { x.save(); x.translate(px+o,0); draw(); x.restore(); } };
  for (let i=0; i<30; i++) { const px=(i+.8*rnd(i*3+5))*w/30, top=h*(.06+.40*rnd(i*7+2)), lean=(rnd(i+2)-.5)*26, g=70+110*rnd(i*5+1), r=2+1.5*rnd(i+9);
    twice(px,()=>{ for (let k=0; k<9; k++) { const a=k/9, b=(k+1)/9; x.strokeStyle=`rgb(255,${g+(k%2)*16|0},0)`; x.lineWidth=r*2*(1-.35*a); x.beginPath(); x.moveTo(lean*a*a,h-(h-top)*a); x.lineTo(lean*b*b,h-(h-top)*b); x.stroke(); }
      for (let k=0; k<22; k++) { const a=.38+.64*rnd(i*31+k), cx=lean*a*a, cy=h-(h-top)*a, q=(rnd(i*17+k*3)-.5)*3.4, L=16+20*rnd(i*13+k); x.save(); x.translate(cx,cy); x.rotate(q); x.fillStyle=`rgb(255,${40+170*rnd(i*11+k*7)|0},0)`; x.beginPath(); x.moveTo(0,0); x.quadraticCurveTo(3.6,L*.4,0,L); x.quadraticCurveTo(-3.6,L*.4,0,0); x.fill(); x.restore(); } }); }
  const t=new THREE.CanvasTexture(c); t.wrapS=THREE.RepeatWrapping; t.anisotropy=4; return t;
}
function woods(root) {
  const pos=[], uv=[], index=[], strip=(a,b,z,i)=>{ const q=pos.length/3, o=rnd(i*3+1), t=TALL*(.9+.25*rnd(i+6)); pos.push(a,-2,z, b,-2,z, a,t,z, b,t,z); uv.push(a/REACH+o,0, b/REACH+o,0, a/REACH+o,1, b/REACH+o,1); index.push(q,q+1,q+2,q+1,q+3,q+2); };
  const rows=[]; for (let z=300; z<110000; z*=1.16) rows.push(z); rows.reverse().forEach((z,i)=>strip(-2600-1.5*z,2600+1.5*z,-z,i)); // van ver naar dichtbij
  [60,420,820,1300].forEach((z,i)=>{ strip(-7000,-1050-.1*z,z,i+60); strip(1050+.25*z,7000,z,i+70); });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(index);
  const shown={ value:0 }, m=new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{ map:{ value:shapes.thicket },shown },
    vertexShader:'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader:`uniform sampler2D map; uniform float shown; varying vec2 vU; varying vec3 vW; ${HEX} void main(){ vec3 t=texture2D(map,vU).rgb; float clear=exp(-max(0.,length(vW-cameraPosition)-13.)*.034), a=smoothstep(.12,.6,t.r)*shown*smoothstep(.0,.35,clear); if(a<.01) discard; vec3 c=mix(hex(40.,92.,54.),hex(136.,182.,92.),t.g/max(t.r,.2))*(.62+.45*vU.y); gl_FragColor=vec4(mix(hex(214.,232.,206.),c,clear),a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; mesh.renderOrder=-1; root.add(mesh); return v=>{ shown.value=v; mesh.visible=v>.01; };
}

export function bamboo(root,kit) {
  shapes??={panda:panda(),twig:twig(),shoot:shoot(),sheath:sheath(),culm:culm(),leaf:join([[leaf(1,.085),'#ffffff']]),mottle:mottle(),thicket:thicket()};
  const { group,mesh,batch }=kit, view={width:7.4,height:7.2,dir:[1.1,1.5,10],look:[0,0,0],halo:'#e8ffd8'};
  const all=group(root), frame=framing(all,view.dir,7.0,6.8), walk=follow(8), skin=matte(), two=matte({side:THREE.DoubleSide}), uGrit=shapes.mottle;
  mood(root,{ sky:1.5,key:2.9,rim:1.3,skyColor:'#eafaf2',groundColor:'#7fa05e',keyColor:'#fff0cf',rimColor:'#fff2c0' });
  dome(root,MORNING,{ uGrit:{ value:uGrit } }); const lawn=meadow(root,uGrit);
  // Panda links. Hij groeit een beetje mee met de scheut, zodat hij niet verraadt hoe hoog die is.
  const bear=group(all,-58,0,0); bear.scale.setScalar(48); bear.rotation.y=.42;
  mesh(bear,shapes.panda.body,skin); blot(bear,1.0,.95,'#0c2f26',.5,.012);
  const head=group(bear,0,1.38,.12); mesh(head,shapes.panda.head,skin);
  const snack=mesh(bear,shapes.twig,two,.4,.98,.84); snack.rotation.set(.15,-.2,-.75); snack.scale.setScalar(.92);
  const further=woods(all), wood=batch(all,shapes.culm,skin,STEMS.length), leaves=batch(all,shapes.leaf,two,STEMS.length*13), fade=new THREE.Color('#cfe3c4'), C=new THREE.Color(), tint=(c,z)=>C.set(c).lerp(fade,Math.min(.72,Math.max(0,-z-110)/1500));
  wood.update(STEMS.length,(o,i)=>{ const s=STEMS[i]; o.position.set(s.x,-1,s.z); o.rotation.z=s.q; o.scale.set(s.w,s.h,s.w); return tint(i%2?'#c9dcc4':'#aecbb4',s.z); });
  leaves.update(STEMS.length*13,(o,i)=>{ const s=STEMS[i%STEMS.length], h=s.h*(.40+.62*rnd(i*3)); o.position.set(s.x-s.q*h,h,s.z); o.rotation.set(1.1+.9*rnd(i+5),rnd(i*7)*6.28,0,'YXZ'); o.scale.setScalar((26+20*rnd(i+2))*(1+.35*Math.min(1,-s.z/900))); return tint(['#3f8a4a','#57a350','#2f7446','#76b757'][i%4],s.z); });
  const plant=group(all,34,0,14), stalk=mesh(plant,shapes.shoot,skin), wraps=batch(plant,shapes.sheath,two,26);
  const soil=mesh(plant,new THREE.SphereGeometry(1,20,8,0,Math.PI*2,0,Math.PI/2),'#5b3a24'), shade=blot(plant,1,1,'#0c2f26',.45,.3);
  let first=true;
  return {
    ...view,
    set(n) { walk.set(tamed(n,3000,9000)); plant.visible=Boolean(n); },
    update(t,dt) {
      if (first) { first=false; const pool=root.parent.children.find(o=>o.isSprite); if (pool) pool.visible=false; }
      // Een hoge scheut is ook dikker; zo blijft hij van ver goed te zien.
      const n=walk.step(dt), show=n||60, wide=Math.max(.6,show<91?1.35*show**.42:8.98*(show/91)**.72), k=.1*show**.42;
      further(smooth(110,620,show));
      bear.position.x=34-Math.max(6,wide)-82*k;
      stalk.scale.set(wide,show,wide);
      const many=Math.min(26,Math.max(4,Math.round(5+show/42)));
      wraps.update(many,(o,i)=>{ const v=i/many, w=wide*(1-.24*v)*(v>.7?Math.sqrt(Math.max(.05,1-((v-.7)/.3)**2)):1), H=Math.min(show*.42,Math.max(show/many*1.35,wide*3.1)); o.position.set(0,v*(show-H*.86),0); o.rotation.y=i*2.62+.4; o.scale.set(w,H,w); return ['#ffffff','#f2e3cc','#e6efcf'][i%3]; });
      plant.rotation.z=.008*Math.sin(t*.8); soil.scale.set(wide*2.1,wide*.6,wide*2); shade.scale.set(wide*3.6,1,wide*3.2);
      // De panda kijkt naar de punt van de scheut.
      const look=n?Math.atan2(n-66*k,95*k):.05;
      head.rotation.set(-Math.max(-.32,Math.min(.62,look*.62))+.03*Math.sin(t*.7),(n?.42:0)+.08*Math.sin(t*.5),.06*Math.sin(t*.43),'YXZ');
      bear.scale.set(48*k,48*k*(1+.008*Math.sin(t*1.7)),48*k); snack.rotation.z=-.75+.05*Math.sin(t*2.6);
      const X=bear.position.x, box=[X-50*k,X+46*k,0,98*k,-20*k,45*k], R=34+wide*1.5+14*Math.min(1,k);
      frame(n?[box,[30-6*k,R,-4*k,n+4*k,0,24],[X-54*k,30+48*k,-6*k,60*k,-30*k,60*k]]:[[X-54*k,X+58*k,-4*k,102*k,-20*k,50*k]],n&&[[X-12*k,60*k,-6*k,96*k,0,30*k],.0,1]);
      lawn(all);
    },
  };
}
