// De langste hik: een man in zijn leunstoel probeert het nog eens, met bolle wangen en een glas water.
// Elk jaar groeit zijn baard een stukje; om de tien jaar zit er een strik in.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide, tamed } from './flow.js';
import { mood } from './growth.js';
import { farGlow } from './backdrop.js';
import { pelt, coat } from './fur.js';
import { tau } from './kit.js';

const YEAR=.2, LONG=100, HEAD=[0,3.42,.2], SKIN='#e3a27c', RED='#d9806a', PALE='#efb795';
let shapes;

function chair() {
  const c=new Clay('#2f7a68',.07);
  c.slab([0,.82,-.05],[2.5,.62,2.0],.14).slab([0,1.2,.1],[1.86,.34,1.9],.15,{k:.03})
    .slab([0,2.7,-.92],[2.2,3.3,.46],.2,{k:.08}).limb([-.86,4.2,-.98],[.86,4.2,-.98],.27,.27,{k:.12})
    .slab([1.22,1.25,-.02],[.44,1.1,1.96],.16,{both:true,k:.06}).limb([1.24,1.76,-.8],[1.24,1.74,.98],.27,.25,{both:true,k:.05})
    // De oren opzij van de rug.
    .limb([1.12,3.9,-.62],[1.16,2.5,-.5],.22,.2,{both:true,k:.1}).limb([1.14,3.7,-.4],[1.18,2.3,-.1],.17,.13,{both:true,k:.1});
  // Geknoopte rug: putjes met plooien ertussen.
  c.rough((x,y,z)=>{ if (z<-.86||z>-.4||y<1.6||y>4.1||Math.abs(x)>.92) return .012*(noise(x*4,y*4,z*4)-.5); const u=x/.36+y/.44, v=x/.36-y/.44, a=Math.abs(Math.sin(u*Math.PI/2)), b=Math.abs(Math.sin(v*Math.PI/2)); return .085*Math.sqrt(a*b)-.05; });
  const list=[[c.build({cell:.062,box:[-1.6,.45,-1.35,1.6,4.6,1.3],shade:.75})]];
  for (let r=0; r<6; r++) for (let i=-3; i<=3; i++) { const y=1.76+r*.44, x=(i+(r%2)*.5)*.72; if (Math.abs(x)<.9) list.push([orb(x,y,-.655,.045,.045,.03,undefined,9),'#1f584b',{gloss:.4}]); }
  for (const s of [-1,1]) for (let i=0; i<15; i++) { const a=i/14*Math.PI; list.push([orb(s*(1.24)+Math.cos(a)*.2,1.72+Math.sin(a)*.2,1.225,.022,.022,.018,undefined,7),'#e5b45c',{gloss:.8}]); }
  list.push([bake((g,{ lathe })=>{ for (const [x,z] of [[-1.05,.75],[1.05,.75],[-1.0,-.85],[1.0,-.85]]) shine(lathe(g,'#6b3a1e',[[0,0],[.07,0],[.09,.06],[.075,.14],[.13,.3],[.15,.5],[0,.5]],18),.5).position.set(x,0,z); }),null]);
  return join(list);
}
const sweater=()=>{
  const c=new Clay('#eab04a',.12);
  c.ball([0,2.2,-.05],[.66,.76,.46]).ball([0,1.78,.12],[.64,.5,.54]).limb([-.48,2.74,-.08],[.48,2.74,-.08],.25,.25)
    .limb([-.64,2.66,-.05],[-1.02,2.0,.12],.225,.2,{k:.08}).limb([-1.02,2.0,.12],[-1.13,2.02,.86],.2,.155,{k:.05}).limb([-1.13,2.02,.8],[-1.135,2.02,.93],.165,.165,{k:.02})
    .limb([.64,2.66,-.05],[1.08,2.06,.2],.225,.2,{k:.08}).limb([1.08,2.06,.2],[.92,2.42,.9],.2,.15,{k:.05}).limb([.93,2.4,.86],[.905,2.46,.98],.16,.16,{k:.02})
    // Dikke omgeslagen kraag.
    .limb([0,2.86,.0],[0,3.02,.06],.3,.27,{k:.04}).limb([0,2.94,.04],[0,2.96,.05],.335,.335,{k:.03});
  c.rough((x,y,z)=>.03*Math.sin(y*9+x*2)*Math.max(0,.5-Math.abs(y-2.05))+(noise(x*3,y*3,z*3)-.5)*.05);
  return join([[c.build({cell:.05,box:[-1.45,1.25,-.75,1.45,3.4,1.25],shade:.75})]]);
};
const legs=()=>{
  const c=new Clay('#3a4a86',.09);
  c.ball([0,1.5,.05],[.62,.34,.5]).limb([.28,1.52,.2],[.4,1.62,1.3],.28,.22,{both:true}).limb([.4,1.62,1.3],[.42,.55,1.46],.22,.17,{both:true,k:.05}).limb([.42,.62,1.45],[.42,.42,1.46],.2,.205,{both:true,k:.03});
  c.rough((x,y,z)=>.02*Math.sin(x*70+Math.sin(y*3))*(y>.5?1:.4)+(noise(x*4,y*4,z*4)-.5)*.05);
  const s=new Clay('#a8323c',.05);
  s.ball([.43,.2,1.72],[.2,.17,.4],{both:true}).ball([.43,.2,1.42],[.18,.18,.2],{both:true}).limb([.3,.34,1.52],[.56,.34,1.52],.075,.075,{both:true,c:'#f4e6cc',k:.02,edge:.02}).slab([.43,.05,1.68],[.42,.09,.86],.045,{both:true,c:'#5b3a2c',k:.02,edge:.02});
  return join([[c.build({cell:.05,box:[-.85,.2,-.6,.85,1.95,1.8],shade:.7})],[s.build({cell:.036,box:[-.75,-.03,1.12,.75,.5,2.2],floor:0,shade:.6})],[wire([[.42,.52,1.46],[.42,.36,1.47]],.13,10,4),'#e8dcc8'],[wire([[-.42,.52,1.46],[-.42,.36,1.47]],.13,10,4),'#e8dcc8']]);
};
// Eén hand rust op de leuning, de andere houdt het glas vast.
const hands=()=>{
  const c=new Clay(SKIN,.035);
  c.ball([-1.14,2.04,1.06],[.13,.075,.15]);
  for (let i=0; i<4; i++) { const x=-1.24+i*.066, l=[.0,.03,.035,.01][i]; c.tube([[x,2.06,1.15],[x-.004,2.055,1.27+l],[x-.004,1.98,1.33+l],[x,1.9,1.32+l]],[.04,.038,.035,.03],{k:.016}); }
  c.tube([[-1.03,2.02,1.05],[-.95,1.99,1.14],[-.95,1.95,1.22]],[.045,.04,.034],{k:.02});
  c.ball([.93,2.55,1.0],[.1,.13,.1]).ball([.9,2.62,1.0],[.09,.12,.09]);
  for (let i=0; i<4; i++) { const y=2.72-i*.075; c.tube([[.96,y,1.02],[1.02,y+.01,1.14],[.95,y+.01,1.27],[.82,y,1.29]],[.042,.04,.038,.032],{k:.014}); }
  c.tube([[.86,2.6,1.0],[.74,2.68,1.06],[.7,2.74,1.17]],[.048,.043,.035],{k:.02});
  return join([[c.build({cell:.026,box:[-1.35,1.82,.85,1.12,2.85,1.42],shade:.6})]]);
};
function face() {
  const c=new Clay(SKIN,.07);
  c.ball([0,.14,-.06],[.42,.45,.47]).ball([0,-.18,.06],[.35,.36,.36]).ball([0,-.42,.2],[.17,.13,.15])
    .ball([.235,-.2,.23],[.175,.165,.17],{both:true,c:RED,edge:.14,k:.06})
    .limb([.06,.155,.385],[.27,.14,.3],.05,.045,{both:true,k:.05})
    .ball([.165,.045,.43],[.095,.075,.09],{both:true,cut:true,k:.05})
    .limb([0,.09,.4],[0,-.07,.52],.05,.08,{k:.04,c:RED,edge:.1}).ball([.068,-.095,.455],[.052,.045,.06],{both:true,k:.03,c:RED,edge:.05})
    .ball([0,-.265,.42],[.1,.075,.07],{k:.05}).ball([.0,-.243,.475],[.075,.032,.035],{c:'#c4625a',k:.02,edge:.02}).ball([0,-.292,.468],[.066,.034,.035],{c:'#c4625a',k:.02,edge:.02}).ball([0,-.268,.52],[.03,.012,.04],{cut:true,k:.008})
    .ball([.43,-.02,-.03],[.055,.14,.095],{both:true,k:.03,rot:[0,.35,0]}).ball([.475,-.01,.0],[.03,.085,.05],{both:true,cut:true,k:.02,c:RED}).ball([.42,-.15,.0],[.045,.05,.05],{both:true,k:.03})
    .limb([0,-.3,-.05],[0,-.62,-.12],.27,.27,{k:.08})
    .paint([0,.4,.2],[.36,.22,.3],PALE,{soft:.7,power:.7});
  // Rimpels op het voorhoofd en bij de ogen.
  for (const [y,w] of [[.27,.2],[.335,.17]]) c.tube([[-w,y-.02,.35],[0,y,.405],[w,y-.02,.35]],[.004,.011,.004],{cut:true,k:.02});
  for (const y of [.075,.03,-.01]) c.tube([[.29,.035+y*.4,.3],[.35,y+.02,.22]],[.004,.009],{both:true,cut:true,k:.014});
  const list=[[c.build({cell:.0235,box:[-.56,-.72,-.6,.56,.66,.66],shade:.6})]];
  for (const s of [-1,1]) {
    const lid=(r,a,b,tilt)=>{ const g=new THREE.SphereGeometry(r,20,12,0,tau,a,b); return g.rotateX(tilt).translate(s*.158,.045,.335); };
    list.push([orb(s*.158,.045,.335,.092,.092,.092,undefined,18),'#fbf6ee',{gloss:.7}],[orb(s*.148,.05,.417,.042,.042,.017,undefined,16),'#4d7d92',{gloss:.8}],[orb(s*.148,.05,.429,.02,.02,.01,undefined,12),'#0d0b10',{gloss:.9}],[orb(s*.148+.014,.066,.437,.009,.009,.005,undefined,7),[4,4,4]],
      [lid(.1,0,.95,.62),'#d9957a'],[lid(.098,2.35,.79,-.3),'#d9957a']);
  }
  return join(list);
}
// Haarkrans, wenkbrauwen, snor en stoppelbaard: allemaal in de kleur van de baard.
const hair=()=>{ const c=new Clay('#ffffff',.06); for (const s of [-1,1]) c.ball([s*.37,.1,-.16],[.1,.2,.24]).ball([s*.3,.12,-.36],[.16,.24,.16]).limb([s*.415,.06,.06],[s*.39,-.1,.1],.045,.04); c.ball([0,.08,-.44],[.3,.24,.11]).ball([0,-.12,-.4],[.26,.12,.1]); return join([[c.build({cell:.036,box:[-.62,-.35,-.68,.62,.5,.3],shade:.5})]]); };
const brows=()=>{ const c=new Clay('#ffffff',.03); c.tube([[.055,.2,.425],[.15,.255,.41],[.27,.215,.33]],[.026,.036,.016],{both:true}); return join([[c.build({cell:.018,box:[-.36,.1,.2,.36,.34,.52]})]]); };
const whiskers=()=>{ const c=new Clay('#ffffff',.05); c.tube([[.02,-.18,.5],[.12,-.2,.49],[.23,-.28,.4],[.27,-.36,.3]],[.045,.062,.05,.02],{both:true}).tube([[.4,-.08,.06],[.37,-.28,.14],[.25,-.44,.26],[0,-.5,.33]],[.05,.085,.12,.14],{both:true}); return join([[c.build({cell:.03,box:[-.56,-.72,-.06,.56,-.04,.62],shade:.4})]]); };

/* De weg van de baard: van de kin over zijn buik, tussen de knieën door naar de vloer, en dan in lussen om de stoel. */
function route() {
  const list=[V(0,2.98,.5),V(0,2.72,.68),V(0,2.3,.72),V(0,1.95,.88),V(0,1.78,1.22),V(0,1.52,1.62),V(0,1.0,1.8),V(.02,.45,1.92),V(.12,.17,2.2)];
  for (let layer=0; layer<2; layer++) for (let i=2; i<72; i++) { const a=i/24*tau, u=layer?1-i/72:i/72, r=2.5+1.0*u, turn=layer*18.3+a; list.push(V(Math.sin(turn)*r*1.02,.15+layer*.27,Math.cos(turn)*r*.96)); }
  return new THREE.CatmullRomCurve3(list,false,'centripetal');
}
function ribbon() {
  const path=route(), steps=960, sides=9; path.arcLengthDivisions=1800; path.updateArcLengths();
  const full=path.getLength(), total=Math.min(LONG,full), pos=[],nor=[],mid=[],along=[],around=[],idx=[],frames=[], T=V(),O=V(),B=V(),N=V();
  for (let i=0; i<=steps; i++) {
    const s=total*i/steps, u=Math.min(1,s/full), p=path.getPointAt(u); path.getTangentAt(u,T);
    const k=Math.min(1,Math.max(0,(p.y-.35)/.7)); O.set(0,1-k,k); O.addScaledVector(T,-O.dot(T)).normalize(); B.crossVectors(T,O).normalize();
    const wide=s<3.6?.36-.09*s/3.6+.03*Math.sin(s*2.6):.27+.018*Math.sin(s*3.1), thick=wide*.46;
    frames.push([p.clone(),O.clone(),B.clone(),T.clone(),thick]);
    for (let j=0; j<=sides*2; j++) {
      const a=j/(sides*2)*tau, r=1+.05*Math.sin(a*5+s*1.6)+.03*Math.sin(a*9-s*2.3), x=Math.cos(a)*wide*r, y=Math.sin(a)*thick*r;
      pos.push(p.x+B.x*x+O.x*y,p.y+B.y*x+O.y*y,p.z+B.z*x+O.z*y);
      N.set(0,0,0).addScaledVector(B,Math.cos(a)/wide).addScaledVector(O,Math.sin(a)/thick).normalize(); nor.push(N.x,N.y,N.z); mid.push(p.x,p.y,p.z); along.push(s); around.push(a);
    }
  }
  const row=sides*2+1; for (let i=0; i<steps; i++) for (let j=0; j<sides*2; j++) { const a=i*row+j; idx.push(a,a+row,a+1,a+1,a+row,a+row+1); }
  const g=new THREE.BufferGeometry(), put=(n,l,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(l,k));
  put('position',pos,3); put('normal',nor,3); put('aMid',mid,3); put('aAlong',along,1); put('aAround',around,1); g.setIndex(idx);
  return { g, frames, steps, total, perStep:sides*12 };
}
// Losse lokken: fijne strepen in de lengte, met golven, op de huid én in het licht.
function locks(u) {
  const m=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.8});
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,u);
    sh.vertexShader='attribute vec3 aMid; attribute float aAlong,aAround; uniform float end,shake,clock; varying float vS,vA,vEnd;\n'+sh.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position; float left=end-aAlong, thin=left<=0.?0.:sqrt(1.-pow(1.-clamp(left/min(1.3,end+.2),0.,1.),2.));
      transformed=aMid+(transformed-aMid)*thin; vS=aAlong; vA=aAround; vEnd=left;
      float loose=smoothstep(.3,2.,aAlong)*(1.-smoothstep(3.6,4.8,aAlong)); transformed.x+=loose*(.03*sin(clock*1.3+aAlong)+.06*shake*sin(aAlong*3.)); transformed.y+=shake*.16*exp(-aAlong*.7);`);
    sh.fragmentShader=`varying float vS,vA,vEnd; float lh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float ln(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+vec2(1,1)),f.x),f.y); }\n`+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float w=vA+.16*sin(vS*2.4)+.09*sin(vS*5.3+vA*2.); float lock1=ln(vec2(w*4.5,vS*.8)), fine=ln(vec2(w*24.,vS*1.6)); float hair=.55*lock1+.45*fine;
        if (vEnd<.5&&fine>vEnd*2.+.35) discard;
        diffuseColor.rgb*=.56+.62*hair; diffuseColor.rgb*=1.-.3*smoothstep(.2,.0,abs(lock1-.5));`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 gx=dFdx(-vViewPosition), gy=dFdy(-vViewPosition), n1=cross(gy,normal), n2=cross(normal,gx); float det=dot(gx,n1); normal=normalize(abs(det)*normal-.035*sign(det)*(dFdx(hair)*n1+dFdy(hair)*n2));`); };
  return m;
}
const bow=()=>{ const c=new Clay('#ffffff',.03);
  c.limb([.06,0,.03],[.27,.05,.05],.05,.125,{both:true}).ball([.25,.045,.12],[.1,.07,.07],{both:true,cut:true,k:.03}).ball([0,0,.06],[.07,.085,.07],{k:.012})
    .tube([[.03,-.04,.03],[.1,-.16,.05],[.13,-.27,.03],[.2,-.36,.04]],[.035,.05,.055,.05],{both:true,k:.015});
  return join([[c.build({cell:.02,box:[-.44,-.46,-.1,.44,.22,.22],shade:.8}),null,{gloss:.4}]]); };
// Gebreide v-tjes op de trui.
function knit() {
  const m=matte({roughness:.95}), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base(sh); sh.vertexShader='varying vec3 vK,vKn;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvK=position; vKn=normal;');
    sh.fragmentShader='varying vec3 vK,vKn;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 kn=normalize(vKn); float across=(abs(kn.x)>.75?vK.z:vK.x)*17., up=vK.y*20.; vec2 f=vec2(fract(across)-.5,fract(up+abs(fract(across)-.5)*1.4)-.5);
      float loop=smoothstep(.5,.1,abs(f.y))*smoothstep(0.,.13,abs(f.x))*smoothstep(.5,.38,abs(f.x)), seen=clamp(1.6-fwidth(up)*2.4,0.,1.);
      // Kabels over de borst.
      float cable=smoothstep(.09,.05,abs(abs(vK.x)-.27-.035*sin(vK.y*17.*sign(vK.x))))*step(abs(vK.x),.45)*step(.2,kn.z);
      diffuseColor.rgb*=mix(1.,.62+.5*loop,seen)*(1.+.14*cable)*(1.-.2*step(.12,abs(abs(vK.x)-.27))*step(abs(abs(vK.x)-.27),.15)*step(.2,kn.z));`); };
  m.customProgramCacheKey=()=>'hiktrui'; return m;
}
function carpet() {
  const c=document.createElement('canvas'); c.width=c.height=1024; const x=c.getContext('2d'), M=512, ring=(r,w,color)=>{ x.strokeStyle=color; x.lineWidth=w; x.beginPath(); x.arc(M,M,r,0,tau); x.stroke(); }, fill=(r,color)=>{ x.fillStyle=color; x.beginPath(); x.arc(M,M,r,0,tau); x.fill(); };
  fill(512,'#e8c68a'); fill(498,'#7c2036'); fill(408,'#e8c68a'); fill(400,'#24345e'); fill(384,'#8f2a3c'); fill(250,'#e8c68a'); fill(244,'#24345e');
  const leaf=(r,n,a0,l,w,color)=>{ x.fillStyle=color; for (let i=0; i<n; i++) { x.save(); x.translate(M,M); x.rotate(i/n*tau+a0); x.beginPath(); x.ellipse(0,-r,w,l,0,0,tau); x.fill(); x.restore(); } };
  leaf(453,36,0,26,13,'#e8c68a'); leaf(453,36,0,15,7,'#24345e'); leaf(453,36,Math.PI/36,9,9,'#c9564c'); leaf(318,16,0,46,24,'#c9564c'); leaf(318,16,0,30,14,'#e8c68a'); leaf(325,16,Math.PI/16,18,12,'#4f7d74'); leaf(170,12,0,60,20,'#c9564c'); leaf(170,12,0,42,10,'#e8c68a'); ring(80,10,'#e8c68a');
  for (let i=0; i<5000; i++) { x.fillStyle=i%2?'#0000000d':'#ffffff0b'; x.fillRect(rnd(i)*1024,rnd(i+7)*1024,2+rnd(i+3)*18,2); }
  const m=new THREE.CanvasTexture(c); m.colorSpace=THREE.SRGBColorSpace; m.anisotropy=8; return m;
}

export function hiccups(root,kit) {
  shapes??={ chair:chair(), sweater:sweater(), legs:legs(), hands:hands(), face:face(), hair:hair(), brows:brows(), whiskers:whiskers(), beard:ribbon(), bow:bow() };
  mood(root,{sky:1.35,key:2.8,rim:2.8,keyColor:'#fff0da',rimColor:'#ffcfe2'});
  const { group,mesh,disc,ring,lathe,batch }=kit, glow=farGlow(root), skin=matte(), all=group(root);
  const rug=group(all); disc(rug,'#54162a',0,-.05,0,3.98,.09,3.98,80); mesh(rug,new THREE.CircleGeometry(3.95,80).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:carpet(),roughness:.95}));
  blot(all,2.1,2.2,'#22081c',.62,.012);
  mesh(all,shapes.chair,skin); mesh(all,shapes.legs,skin);
  const man=group(all); mesh(man,shapes.sweater,knit()); mesh(man,shapes.hands,skin);
  const neck=group(man,HEAD[0],HEAD[1]-.4,HEAD[2]-.1), top=group(neck,0,.4,.1); mesh(top,shapes.face,skin);
  const strands=(fluff,o={})=>pelt({fluff,grain:[60,12,60],comb:[0,-.6,-.1],layers:6,tint:'diffuseColor.rgb*=mix(.62,1.08,vLayer);',...o});
  const grey=[strands(.075),strands(.03,{layers:4,grain:[90,60,60],comb:[0,.1,.3]}),strands(.06,{comb:[0,-.8,.1]})];
  coat(top,shapes.hair,grey[0]); coat(top,shapes.brows,grey[1]); const chops=coat(top,shapes.whiskers,grey[2]);
  const end={value:0}, shake={value:0}, clock={value:0}, wool=locks({end,shake,clock}), beard=mesh(all,shapes.beard.g,wool); beard.frustumCulled=false;
  const bows=batch(all,shapes.bow,matte(),40), shade=batch(all,new THREE.CircleGeometry(1,14).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#1c0716',transparent:true,opacity:.2,depthWrite:false}),130);
  // Glas water.
  const glass=group(man,.84,2.66,1.15), drink=lathe(glass,new THREE.MeshPhongMaterial({color:'#7fdcff',shininess:90,transparent:true,opacity:.72}),[[0,-.27],[.115,-.27],[.135,.12],[0,.12]],24);
  lathe(glass,new THREE.MeshPhongMaterial({color:'#e9fbff',transparent:true,opacity:.3,shininess:140,specular:'#ffffff',depthWrite:false,side:THREE.DoubleSide}),[[0,-.31],[.13,-.31],[.165,.32]],28); ring(glass,'#f4fdff',0,.32,0,.165,.012).rotation.x=Math.PI/2;
  const drops=batch(man,new THREE.SphereGeometry(1,10,8),new THREE.MeshPhongMaterial({color:'#bff0ff',shininess:120}),8);
  const tone=new THREE.Color(), dark=new THREE.Color('#6b3a1f'), white=new THREE.Color('#fffaf0'), X=V(), basis=new THREE.Matrix4(), PAINT=['#d7263d','#f3b61f','#2ec4b6'], S=shapes.beard;
  const at=s=>S.frames[Math.min(S.steps,Math.max(0,Math.round(s/S.total*S.steps)))];
  let want=0, size=0;
  function dress() {
    end.value=want?size+.3:0; beard.visible=chops.visible=want>0;
    S.g.setDrawRange(0,Math.min(S.steps,Math.ceil(end.value/S.total*S.steps)+1)*S.perStep);
    // Bij heel lange baarden staat een strik voor honderd of duizend jaar, anders passen ze niet.
    let step=10, big=0; while (want/step>=30) { step*=10; big++; }
    bows.update(Math.floor(want/step+1e-6),(o,i)=>{ const s=(i+1)*step/want*size, [p,O,B,T,thick]=at(s); X.crossVectors(T,O); o.position.copy(p).addScaledVector(O,thick+.01); o.quaternion.setFromRotationMatrix(basis.makeBasis(X.negate(),T.clone().negate(),O)); o.scale.setScalar(s>122-size&&s<61?.001:.95+.12*big); return PAINT[big%3]; });
    shade.update(Math.max(0,Math.min(130,Math.ceil((Math.min(size,58)-4.6)/.45))),(o,i)=>{ const [p]=at(4.8+i*.45); o.position.set(p.x,.014+i*1e-5,p.z); o.scale.setScalar(.42); return '#ffffff'; });
  }
  return {
    height:7.3,width:7.5,dir:[2.1,3.3,10],look:[0,-.12,0],halo:'#f0a8ff',
    set(n) { want=n; tone.copy(dark).lerp(white,n/(n+20)); for (const m of [...grey,wool]) m.color.copy(tone); if (!n) size=0; },
    update(t,dt) {
      glow();
      const goal=tamed(want*YEAR,130*YEAR,LONG-1), before=size; size+=(goal-size)*glide(dt,8); if (Math.abs(goal-size)<.004) size=goal;
      if (before!==size||!want||!t) dress();
      // Het kleed blijft even groot in beeld; bij een korte baard komt de man dichterbij.
      const wide=.74+.26*smooth(9,30,size), big=.9/wide; rug.scale.set(wide,1,wide); all.scale.setScalar(big); all.position.y=-2.42-.42*(big-1);
      const beat=(t*.42)%1, hic=t?Math.exp(-(((beat-.5)/.035)**2)):0; shake.value=hic; clock.value=t;
      all.rotation.y=.05*Math.sin(t*.4); man.position.y=.11*hic; man.scale.set(1+.012*Math.sin(t*1.6),1,1+.012*Math.sin(t*1.6));
      neck.rotation.set(-.03-.16*hic,.07+.05*Math.sin(t*.5),-.04+.02*Math.sin(t*.7)); top.scale.set(1+.03*hic,1,1+.02*hic);
      drink.rotation.z=.22*hic; drink.position.y=.03*hic;
      drops.update(beat>.5&&beat<.78&&t?8:0,(o,i)=>{ const q=(beat-.5)/.28, a=i/8*tau; o.position.set(.84+Math.sin(a)*(.1+.3*q),2.98+1.0*q-1.9*q*q,1.15+Math.cos(a)*(.1+.26*q)); o.scale.setScalar(.04*(1-q*.5)); });
    },
  };
}
