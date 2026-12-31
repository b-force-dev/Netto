// Een niesbui die maar niet stopt: iemand ligt diep onder de dekens en steekt zijn zakdoek als witte vlag omhoog. Elke dag één verfrommelde zakdoek erbij; bij heel hoge gokken ligt het bed boven op de berg.
import * as THREE from 'three';
import { Clay, join, noise, orb } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { mood, ground } from './growth.js';
import { farGlow } from './backdrop.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { Body, frame, arm, hand } from './anatomy.js';

const EXACT=2400, COVER='#d9a441', LINE='#f3e2bd';
/* Het bed: hoofd bij -x, voeten bij +x. Eén meter is hier twee eenheden. */
const quilt=()=>{
  const c=new Clay(COVER,.12);
  c.slab([.42,1.02,0],[3.35,.34,2.44],.15).slab([.42,.78,1.2],[3.3,.72,.17],.07,{ k:.12 }).slab([.42,.78,-1.2],[3.3,.72,.16],.07,{ k:.12 });
  for (const q of [-1,1]) c.limb([-1.1,1.03,q*1.14],[1.95,1.03,q*1.14],.13,.13,{ k:.08 });
  // Iemand op zijn zij, met opgetrokken knieën.
  c.ball([-.72,1.3,-.02],[.56,.4,.52],{ k:.3 }).limb([-.6,1.28,-.05],[.45,1.26,-.18],.42,.42,{ k:.3 }).ball([.5,1.3,-.2],[.46,.42,.44],{ k:.3 }).limb([.5,1.28,-.15],[1.05,1.16,.52],.3,.27,{ k:.26 }).limb([1.05,1.12,.5],[1.75,1.06,.16],.25,.2,{ k:.24 });
  c.limb([-1.22,1.2,-1.02],[-1.22,1.2,1.02],.12,.12,{ c:LINE,k:.07,edge:.02 }).limb([-1.2,1.12,1.18],[-1.2,.55,1.24],.1,.09,{ c:LINE,k:.06,edge:.02 });
  c.rough((x,y,z)=>{ const w=noise(x*1.4+3,y*1.5,z*1.4)*3; return .05*Math.sin(x*3.4+z*2.2+w*2.4)*Math.exp(-(((x-.3)/1.3)**2))*(.25+.75*smooth(.8,1.1,y))+.045*(noise(x*4,y*4,z*4)-.5)+.03*Math.sin(x*7+w)*(1-smooth(.75,1.05,y)); });
  for (let i=0; i<9; i++) c.paint([-.82+i*.36,1,0],[.028,2,3],LINE,{ soft:.12 });
  return c.build({ cell:.047,box:[-1.55,.3,-1.5,2.3,1.95,1.5],shade:.85 });
};
const pillow=()=>{ const c=new Clay('#f4f1ea',.1).slab([-1.72,1.12,0],[.82,.36,1.72],.17,{ rot:[0,0,.16] }).ball([-1.56,1.36,-.05],[.3,.2,.42],{ cut:true,k:.25 }); for (const s of [-1,1]) for (const q of [-1,1]) c.ball([-1.72+q*.38,1.12+q*.06,s*.84],[.1,.06,.1],{ k:.1 }); c.rough((x,y,z)=>.03*Math.sin(z*7+x*5+3*noise(x*3,y*3,z*3))+.03*(noise(x*5,y*5,z*5)-.5)); return c.build({ cell:.04,box:[-2.3,.75,-1.1,-1.1,1.6,1.1],shade:.8 }); };
// Van het hoofd zie je alleen de kruin, met slaaphaar.
const crown=()=>{
  const c=new Clay('#5a3420',.05).ball([-1.5,1.44,-.05],[.29,.26,.27]); for (let i=0; i<26; i++) { const a=i*2.4, r=.2*Math.sqrt((i+.5)/26), x=-1.5+Math.sin(a)*r*1.1-.06, z=-.05+Math.cos(a)*r; c.tube([[x+.05,1.55-r*.5,z],[x-.05,1.64-r*.5+.04*rnd(i),z+(rnd(i*3)-.5)*.08],[x-.17-.06*rnd(i*7),1.64-r*.6+.08*(rnd(i*5)-.3),z+(rnd(i*3)-.5)*.22]],[.06,.045,.012],{ k:.03 }); }
  c.rough((x,y,z)=>.014*Math.sin((z*3+noise(x*6,y*6,z*6)*.5)*30)); return c.build({ cell:.022,box:[-2.05,1.1,-.45,-1.1,1.9,.4],shade:.7 });
};
const frameGeo=()=>bake((g,{ box,plate,ball,disc,rod })=>{
  const W='#8a4f2c', D='#6d3b20', arc=(w,h,rise)=>[[-w,0],[w,0],[w,h],...Array.from({ length:17 },(_,i)=>{ const a=i/16*Math.PI; return [Math.cos(a)*w*.98,h+Math.sin(a)*rise]; }),[-w,h]];
  for (const [x,h,rise,t] of [[-2.28,1.5,.5,.12],[2.26,.92,.22,.11]]) { const p=shine(plate(g,W,arc(1.14,h,rise),t,.03),.25); p.rotation.y=Math.PI/2; p.position.set(x,.22,0); const q=plate(g,D,arc(.92,h-.35,rise*.8),.02,.012); q.rotation.y=Math.PI/2; q.position.set(x+(x<0?.08:.07),.5,0); for (const s of [-1,1]) { shine(box(g,W,x,h*.5+.08,s*1.19,.17,h+.3,.17,.04),.25); shine(ball(g,W,x,h+.33,s*1.19,.125),.3); } }
  for (const s of [-1,1]) shine(box(g,W,0,.42,s*1.08,4.5,.26,.09,.025),.2);
  box(g,'#efece4',0,.72,0,4.36,.42,2.12,.12); for (let i=0; i<6; i++) box(g,D,-1.8+i*.72,.46,0,.16,.06,2.1,.01);
});
// Zijn voeten in gestreepte sokken steken onderaan uit.
const socks=()=>join([[-.02,.1,.12],[.36,-.05,-.18]].map(([z,y,turn],i)=>{ const c=new Clay('#e9e4d8',.06).limb([1.75,1.08,z],[2.3,1.2+y,z],.13,.115).limb([2.28,1.18+y,z],[2.42,1.52+y,z+turn*.7],.125,.105,{ k:.09 }).ball([2.33,1.14+y,z],[.13,.13,.12]); for (let k=0; k<4; k++) c.paint([1.96+k*.13,1.16,z],[.032,.6,.3],'#c8483a',{ soft:.15 }); c.paint([2.44,1.6+y,z+turn*.7],[.2,.12,.2],'#c8483a',{ soft:.1 }); c.rough((x,y,z)=>.008*(noise(x*16,y*16,z*16)-.5)); return [c.build({ cell:.026,box:[1.7,.85,z-.3,2.65,1.8,z+.3],shade:.6 })]; }));
/* Arm uit de dekens, met de elleboog op het kussen; de hand knijpt een zakdoek vast. In meters, dus twee keer zo groot neergezet. */
const armGeo=()=>{
  const c=new Body('#d99a78',.01), wrist=[.02,.33,.02], W=frame(wrist,[.12,1,.06],[.3,-.1,.95]);
  hand(c,W,1,{ curl:[.62,.7,.78,.84],thumb:[.75,.42],size:1.12,stub:[.015,.24,.012] }); c.limb([0,.12,0],[.018,.31,.018],.036,.026,{ k:.02 });
  const skin=c.build({ cell:.0068,box:[-.09,.2,-.09,.14,.53,.16],shade:.7 });
  const s=new Clay('#3d6c9e',.03).limb([0,-.12,0],[.012,.2,.012],.062,.05).limb([.012,.19,.012],[.015,.225,.014],.056,.054,{ c:'#e9eef4',k:.008,edge:.004 }); s.rough((x,y,z)=>.007*Math.sin(y*85+4*noise(x*14,y*14,z*14))); for (let i=0; i<6; i++) { const a=i/6*tau; s.paint([Math.sin(a)*.056,.05,Math.cos(a)*.056],[.006,.13,.006],'#e9eef4',{ soft:.3 }); }
  return join([[skin],[s.build({ cell:.011,box:[-.1,-.16,-.1,.1,.27,.1],shade:.6 })]]);
};
const flagGeo=()=>{ const g=new THREE.PlaneGeometry(1,1,18,18), p=g.attributes.position; for (let i=0; i<p.count; i++) { const x=p.getX(i)+.5, y=p.getY(i)+.5; p.setXYZ(i,x,y,0); } return g; };
/* Een verfrommelde zakdoek: hoekige vouwen en een paar punten die uitsteken. */
function wad(seed) {
  const g=new THREE.IcosahedronGeometry(1,2), p=g.attributes.position, col=new Float32Array(p.count*3), tips=[0,1,2,3].map(i=>new THREE.Vector3(rnd(seed*17+i)-.5,rnd(seed*31+i*3)-.35,rnd(seed*7+i*5)-.5).normalize()), v=new THREE.Vector3();
  for (let i=0; i<p.count; i++) { v.fromBufferAttribute(p,i).normalize(); const a=Math.abs(noise(v.x*2.3+seed*9,v.y*2.3,v.z*2.3)-.5)*2, b=Math.abs(noise(v.x*4.6,v.y*4.6+seed*5,v.z*4.6)-.5)*2, spike=tips.reduce((s,t)=>s+Math.max(0,v.dot(t)-.86)*2.9,0), r=.68+.42*a+.2*b+spike; p.setXYZ(i,v.x*r,v.y*r*.82,v.z*r); const l=.62+.5*Math.min(1,a*1.1+.25*b+spike*.6); col.set([Math.min(1,l*.97),Math.min(1,l*.985),Math.min(1,l*1.02)],i*3); }
  g.setAttribute('color',new THREE.BufferAttribute(col,3)); g.computeVertexNormals(); return g;
}
/* Waar elke zakdoek belandt, één keer uitgerekend: steeds op de laagste plek in de buurt, zodat er vanzelf een hoop groeit. */
const SIZE=.125, BX=2.42, BZ=1.3;
function scatter() {
  const N=.1, W=116, D=94, h=new Float32Array(W*D), at=(x,z)=>[Math.round(x/N)+W/2,Math.round(z/N)+D/2], out=[];
  const top=(x,z)=>{ const [a,b]=at(x,z); let m=0; for (let i=-1; i<=1; i++) for (let j=-1; j<=1; j++) m+=h[(b+j)*W+a+i]; return m/9; };
  for (let i=0; i<EXACT; i++) {
    let best; for (let q=0; q<16; q++) { const u=rnd(i*37+q*5+1), v=rnd(i*53+q*11+2), reach=.35+1.75*Math.sqrt(i/1500), side=rnd(i*3+q*7), front=side<.62, x=front?(u-.5)*2*(BX+reach*.5):side<.82?BX+.1+u*reach:-BX-.1-u*reach*.8, z=front?BZ+.1+v*reach:(v-.42)*2*(BZ+reach*.8); if (Math.abs(x)>5.4||Math.abs(z)>4.3) continue; const y=top(x,z), cost=y+.24*Math.hypot(Math.max(0,Math.abs(x)-1.6),Math.max(0,z-BZ))+.1*rnd(q+i*9); if (!best||cost<best[0]) best=[cost,x,z,y]; }
    let [,x,z,y]=best; if (i%19===7) { x=-.2+rnd(i)*1.9; z=(rnd(i*7)-.2)*1.3; y=-1; }
    out.push([x,y,z,SIZE*(.85+.35*rnd(i*13))]); if (y<0) continue;
    const [a,b]=at(x,z); for (let p=-2; p<=2; p++) for (let q=-2; q<=2; q++) { const d=Math.hypot(p,q)*N/SIZE; if (d<1.5) h[(b+q)*W+a+p]=Math.max(h[(b+q)*W+a+p],y+SIZE*1.15*Math.sqrt(Math.max(0,1-(d/1.6)**2))); }
  }
  return out;
}
let shapes;
export function sneezes(root,kit) {
  shapes??={ quilt:quilt(),pillow:pillow(),crown:crown(),frame:frameGeo(),socks:socks(),arm:armGeo(),flag:flagGeo(),wads:[wad(1),wad(2),wad(3)],spots:scatter() };
  if (!shapes.done) { // Op de deken: laat ze echt op de stof liggen.
    const q=shapes.quilt.attributes.position; for (const s of shapes.spots) if (s[1]<0) { let y=1; for (let i=0; i<q.count; i++) if (Math.hypot(q.getX(i)-s[0],q.getZ(i)-s[2])<.07) y=Math.max(y,q.getY(i)); s[1]=y-.01; s[4]=1; } shapes.done=true; }
  const { group,mesh,batch }=kit, glow=farGlow(root), world=group(root,0,-1.75,0), all=group(world), paint=matte();
  mood(root,{ sky:1.35,key:2.7,rim:2.3,skyColor:'#dff4ff',groundColor:'#2b6d80',keyColor:'#ffe9c8',rimColor:'#9fe4ff',from:[-6,9,6] });
  const wood=new THREE.Color('#1d7f93'), dark=new THREE.Color('#0d6078'), tone=new THREE.Color(); ground(world,{ rx:8.5,rz:6.5,fade:.6,color:(x,z)=>tone.copy(dark).lerp(wood,.35+.4*noise(x*.7,2,z*3)) });
  all.rotation.y=-.42; const bed=group(all), shade=blot(all,3.5,2.3,'#05323f',.75,.015);
  mesh(bed,shapes.frame,paint); const sleeper=group(bed); mesh(sleeper,shapes.quilt,paint); mesh(sleeper,shapes.socks,paint); mesh(bed,shapes.pillow,paint); const hair=mesh(sleeper,shapes.crown,paint);
  // Arm met de witte vlag.
  const lift=group(bed,-.98,1.42,.52); lift.scale.setScalar(2.25); mesh(lift,shapes.arm,paint);
  const cu={ time:{ value:0 },puff:{ value:0 } }, cloth=new THREE.MeshStandardMaterial({ color:'#f7f8fb',roughness:.9,side:THREE.DoubleSide,emissive:'#8fa6bb',emissiveIntensity:.14 });
  cloth.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,cu); const fold=`vec3 fold(vec2 q){ float s=q.x, d=q.y-.5, open=smoothstep(0.,.8,s); float w=.05+.95*open; vec3 p; p.x=s*.9; p.y=d*w*.95+.1*s-.42*s*s*(1.-puff)+.05*sin(s*7.-time*5.)*s; p.z=(.11*sin(d*13.+s*3.)*(1.-.35*open)+.10*sin(s*8.-time*5.+d*3.)*s)*(.6+.6*puff); return p; }\n`;
    sh.vertexShader='uniform float time,puff;\n'+fold+sh.vertexShader.replace('#include <beginnormal_vertex>','vec2 fq=position.xy; vec3 f0=fold(fq), objectNormal=normalize(cross(fold(fq+vec2(.02,0.))-f0,fold(fq+vec2(0.,.02))-f0));').replace('#include <begin_vertex>','vec3 transformed=f0;'); };
  const flag=mesh(lift,shapes.flag,cloth,.055,.485,.075); flag.scale.setScalar(.36); flag.rotation.set(0,-.25,.5); flag.frustumCulled=false;
  // Zakdoekendoos op de deken.
  const paper=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95,flatShading:true,emissive:'#88a2b5',emissiveIntensity:.1 }), piles=shapes.wads.map(g=>batch(all,g,paper,EXACT/3+1)), bulk=mesh(all,new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({ color:'#b9c9d4',roughness:1 }));
  const RA=20, RB=96; { const idx=[]; for (let i=0; i<RA; i++) for (let j=0; j<RB; j++) { const p=i*RB+j, q=i*RB+(j+1)%RB; idx.push(p,q,p+RB,q,q+RB,p+RB); } bulk.geometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array((RA+1)*RB*3),3)); bulk.geometry.setIndex(idx); bulk.frustumCulled=false; }
  // Punt op de helling rond het bed: richting a, afstand d vanaf de rand.
  const slope=(a,d,H,S,o)=>{ const c=Math.cos(a), s=Math.sin(a), k=1/Math.max(Math.abs(c)/(BX*.9),Math.abs(s)/(BZ*.9)), q=d/S, y=H*(1-q)**1.15*(1+.10*Math.sin(a*5+d*2)); o[0]=c*k+c*d*1.12; o[1]=Math.max(0,y); o[2]=s*k+s*d; return o; };
  const o3=[0,0,0]; let want=0, now=0, drawn=-1, first=true, H=0;
  function draw(n) {
    const e=Math.max(0,Math.log10(Math.max(1,n)/EXACT)), S=(H=2.35*(1-Math.exp(-1.05*e)))*1.05+1.5*smooth(0,.25,e), mix=smooth(0,.3,e), c=Math.min(EXACT,Math.ceil(n-1e-6)); bulk.visible=mix>.02;
    if (bulk.visible) { const P=bulk.geometry.attributes.position; for (let i=0; i<=RA; i++) for (let j=0; j<RB; j++) { slope(j/RB*tau,Math.max(0,(i-1)/(RA-1))*S,H,S,o3); const z=i?1:.0; P.setXYZ(i*RB+j,o3[0]*z,o3[1]-.09,o3[2]*z); } P.needsUpdate=true; bulk.geometry.computeVertexNormals(); }
    bed.position.y=Math.max(0,H-.62*mix); shade.visible=mix<.5;
    piles.forEach((b,k)=>b.update(Math.max(0,Math.ceil((c-k)/3)),(o,j)=>{ const i=j*3+k, [x,y,z,s,on]=shapes.spots[i], pop=Math.min(1,n-i), r=s*pop; let px=x, py=y+s*.6, pz=z; if (on) py+=bed.position.y; else if (mix>0) { const a=i*2.399963, d=S*((i+.5)/EXACT)**.72; slope(a,d,H,S,o3); px+=(o3[0]-x)*mix; py+=(o3[1]+s*.25-py)*mix; pz+=(o3[2]-z)*mix; } o.position.set(px,py+(1-pop)*.9,pz); o.rotation.set(rnd(i)*6,rnd(i*3)*6,rnd(i*5)*6); o.scale.setScalar(Math.max(.001,r*(1+mix*.25))); return tone.setScalar(.86+.14*rnd(i*9)).getHex(); }));
    // Bij een hoge berg gaat alles samen iets kleiner, zodat het in beeld blijft.
    all.scale.setScalar(1-.24*smooth(.3,2.35,H));
  }
  return {
    height:5.6,width:7.4,dir:[.4,4.2,10],look:[0,-.15,0],halo:'#4fc4e6',
    set(n) { want=n; if (!n) now=0; },
    update(t,dt) {
      glow(); const k=first?1:glide(dt,5); first=false; if (want>EXACT*.4&&now>EXACT*.2) now*=(want/now)**k; else now+=(want-now)*k; if (Math.abs(want-now)<.02*Math.max(1,want*.01)) now=want;
      if (now!==drawn) { drawn=now; draw(now); }
      // Aa… aa… tsjoe: eerst langzaam omhoog, dan een klap.
      const q=(t%4.6)/4.6, up=t?smooth(.45,.74,q)*(1-smooth(.75,.77,q)):0, hit=t?smooth(.755,.775,q)*Math.exp(-(q-.765)*26):0;
      sleeper.scale.set(1+.03*hit,1+.05*up-.09*hit,1+.02*hit); hair.position.y=.03*up; lift.rotation.z=.03*Math.sin(t*1.1)+.07*up-.34*hit; lift.position.y=1.42+.06*up; bed.rotation.z=.012*hit*Math.sin(t*50); cu.time.value=t+3*hit; cu.puff.value=.25+.1*up+.7*hit;
    },
  };
}
