/* Reizigers in winterjas met een geel zwemvest. Eén keer geboetseerd en gefotografeerd op één vel; daarna is ieder mens een kaartje dat naar je toe draait.
   Zo kunnen er duizenden natuurlijke mensen staan en telt elk kaartje voor precies één. Maten in meters, voorkant naar +z. */
import * as THREE from 'three';
import { join, orb } from '../clay.js';
import { Body } from './anatomy.js';
import { V, rnd } from '../worlds.js';

const COAT=[0,.62,0], VEST='#ffbe12', VEST2='#ff9a08', COLS=12, ROWS=7, W=1.567, H=2.35; // de jas is felgroen op het vel en krijgt per mens zijn eigen kleur
export const TINTS=['#23365f','#7e2b34','#31343d','#8a6a4a','#2f6a68','#c9c2b4','#4f5f86','#9c4a2c','#3d4a3a','#5b3f63','#1f2733','#a78f7a'].map(c=>new THREE.Color(c));

/* Eén mens. Armen: [elleboog,pols] links en rechts; low: hoe ver iemand zit. */
function folk({ skin='#e0ab86',hair='#3b2618',cap,scarf,long=0,pants='#2c3448',boots='#2a211f',legs,arms,lean=[0,0],turn=0,low=0,bag,fine=1,girl,blanket }) {
  const c=new Body(COAT,.03), y=v=>v-low, [lx,lz]=lean, coat=blanket||COAT, hem=long?.56:.80, wide=girl?.88:1, S=[[.185*wide+lx,y(1.415),lz],[-.185*wide+lx,y(1.415),lz]];
  c.ball([lx*.4,y(1.0),lz*.4],[.182*wide,.27,.145],{ c:coat,k:.05 }).ball([lx*.8,y(1.27),lz*.8],[.188*wide,.215,.14],{ c:coat,k:.05 }).limb([S[0][0]*.72+lx*.28,y(1.425),lz-.01],[S[1][0]*.72+lx*.28,y(1.425),lz-.01],.07,.07,{ c:coat,k:.04 });
  if (long&&!low) c.limb([0,.98,0],[0,.62,.01],.15,.185,{ k:.05 });
  if (!low) c.add((a,b)=>b-hem,[0,hem-.3,0,.42],{ cut:true,k:.012 });
  legs.forEach(([knee,ankle,toe],i)=>{ const s=i?-1:1; c.limb([s*.088,y(.93),0],knee,.088,.066,{ c:pants,k:.02 }).limb(knee,ankle,.064,.05,{ c:pants,k:.02 }).limb([ankle[0],Math.max(.05,ankle[1]-.05),ankle[2]-.03],[ankle[0]+toe[0]*.16,Math.max(.045,ankle[1]-.06),ankle[2]+toe[1]*.16],.052,.044,{ c:boots,k:.012 }); });
  arms.forEach(([elbow,wrist],i)=>{ const E=[elbow[0],y(elbow[1]),elbow[2]], P=[wrist[0],y(wrist[1]),wrist[2]], n=Math.hypot(...P.map((v,q)=>v-E[q]))||1, tip=P.map((v,q)=>v+(v-E[q])/n*.075); c.limb(S[i],E,.063,.054,{ c:coat,k:.03 }).limb(E,P,.054,.043,{ c:coat,k:.018 }).limb(P,tip,.032,.036,{ c:skin,k:.008 }); });
  // Het vest: een kraag om de nek, twee kussens op de borst en een band.
  const v={ c:VEST,k:.016,edge:.012 }, Z=lz*.8;
  c.limb([lx-.07,y(1.475),lz-.07],[lx+.07,y(1.475),lz-.07],.044,.044,v); for (const s of [-1,1]) c.limb([lx+s*.075,y(1.475),lz-.07],[lx+s*.088,y(1.44),lz+.07],.044,.05,v).limb([lx+s*.088,y(1.43),lz+.075],[lx*.8+s*.082,y(1.10),Z+.128],.05,.058,v);
  c.paint([lx*.6,y(1.045),0],[.3,.017,.3],VEST2,{ soft:.4 }); if (!girl) c.paint([lx*.7,y(.99),0],[.2,.004,.2],'#7a5a10',{ soft:.8,power:.4 });
  const hx=lx*1.25, hz=lz*1.2+.012, C=Math.cos(turn), N=Math.sin(turn), at=(a,b,d)=>[hx+a*C+d*N,y(b),hz-a*N+d*C], rot=[0,turn,0], k=.012, F={ c:skin,k,edge:.01 };
  c.limb([lx,y(1.45),lz-.012],[hx,y(1.56),hz-.012],.052,.05,F).ball(at(0,1.645,.0),[.077,.105,.093],{ ...F,rot }).ball(at(0,1.588,.022),[.056,.056,.062],{ ...F,k:.03,rot }).limb(at(0,1.645,.09),at(0,1.615,.108),.010,.015,{ ...F,k:.014 });
  if (scarf) c.limb([lx-.05,y(1.51),lz+.035],[lx+.05,y(1.50),lz+.04],.055,.055,{ c:scarf,k:.01 }).limb([lx-.04,y(1.51),lz-.06],[lx+.04,y(1.51),lz-.06],.055,.055,{ c:scarf,k:.01 });
  if (cap) { c.ball(at(0,1.702,-.012),[.092,.082,.104],{ c:cap,k:.008,rot }).ball(at(0,1.688,-.01),[.097,.024,.109],{ c:cap,k:.008,rot }); if (girl) c.ball(at(0,1.797,-.01),.034,{ c:'#f4efe6',k:.006 }); }
  else c.ball(at(0,1.694,-.022),[.086,.076,.094],{ c:hair,k:.01,rot }).ball(at(0,1.64,-.05),[.081,.085,.066],{ c:hair,k:.02,rot });
  if (girl) c.ball(at(0,1.57,-.065),[.088,.13,.05],{ c:hair,k:.02,rot }).ball(at(.07,1.59,-.022),[.024,.10,.04],{ c:hair,k:.012,rot }).ball(at(-.07,1.59,-.022),[.024,.10,.04],{ c:hair,k:.012,rot });
  if (bag) { const [,w]=arms[bag>0?0:1]; const x=w[0], z=w[2]; c.slab([x+Math.sign(x)*.02,.36,z+.0],[.17,.52,.40],.045,{ c:'#b5432f',k:.006 }); for (const q of [-.1,0,.1]) c.limb([x+Math.sign(x)*.108,.16,z+q],[x+Math.sign(x)*.108,.56,z+q],.008,.008,{ c:'#8d3022',k:.006 }); c.limb([x,.60,z-.07],[x,.78,z-.055],.012,.012,{ c:'#2a2a30',k:.004 }).limb([x,.60,z+.07],[x,.78,z+.055],.012,.012,{ c:'#2a2a30',k:.004 }).limb([x,.785,z-.07],[x,.785,z+.07],.017,.017,{ c:'#2a2a30',k:.004 }); }
  c.rough((a,b,d)=>b<y(1.40)?.0045*Math.sin(b*64+a*26+Math.sin(d*30)*1.4):0);
  const pts=[...arms.flat(),...legs.flatMap(l=>[l[0],l[1]])], X=Math.max(.32,...pts.map(p=>Math.abs(p[0])))+.17, top=Math.max(y(1.86),...arms.flat().map(p=>y(p[1])+.16)), zz=pts.map(p=>p[2]), g=c.build({ cell:.0265*fine,box:[-X,-.03,Math.min(-.2,...zz)-.13,X,top,Math.max(.2,...zz)+.24],shade:.85 }), L=[[g,null]];
  for (const s of [-1,1]) L.push([orb(...at(s*.031,1.652,.083),.0115,.0095,.008,rot,8),'#2a1c18',{ gloss:.6 }],[orb(...at(s*.033,1.677,.083),.017,.005,.009,rot,8),cap?hair:hair,{}]); L.push([orb(...at(0,1.578,.081),.021,.0055,.008,rot,8),'#a3574a',{}]);
  return join(L);
}
const stand=(w=.10,bend=.05,out=.12)=>[[[.095,.49,.02],[.10,.085,-.02],[.15,1]],[[-w-.02,.49,bend+.02],[-w-out*.5,.085,bend*.8],[-.35,.94]]];
const seat=[[[.13,.42,.36],[.15,.09,.60],[.1,1]],[[-.15,.45,.33],[-.13,.09,.52],[-.15,1]]], UP=s=>[[s*.36,1.60,.03],[s*.30,1.88,.08]], WAVE=s=>[[s*.38,1.50,.06],[s*.44,1.79,.10]], DOWN=s=>[[s*.265,1.16,-.03],[s*.27,.92,.05]];
// Steeds twee foto's per mens: gewoon staan en juichen of zwaaien.
const CAST=[
  [{ legs:stand(),arms:[[[.27,1.16,-.05],[.20,.98,.13]],[[-.27,1.16,-.05],[-.20,.98,.13]]],lean:[.02,.0],turn:.25,hair:'#4a2f1d' },{ arms:[UP(1),UP(-1)] }],
  [{ legs:stand(.09,.02,.08),arms:[[[.25,1.17,.06],[-.03,1.19,.21]],[[-.25,1.15,.06],[.05,1.13,.22]]],lean:[-.02,.02],turn:-.3,girl:true,hair:'#7a4a22',cap:'#c9473a',long:1,skin:'#f0c4a2',pants:'#23262f' },{ arms:[WAVE(1),DOWN(-1)] }],
  [{ legs:stand(.12,.09,.14),arms:[DOWN(1),[[-.25,1.17,.07],[-.13,1.44,.20]]],lean:[.0,.03],turn:.1,skin:'#8a5638',hair:'#17110f',pants:'#39404e' },{ arms:[DOWN(1),WAVE(-1)] }],
  [{ legs:stand(.1,.06,.1),arms:[[[.27,1.17,-.07],[.17,1.0,.10]],DOWN(-1)],lean:[.015,-.01],turn:-.5,cap:'#2b3a57',scarf:'#d9d2c4',skin:'#e6b591',hair:'#8b8580' },{ arms:[UP(1),[[-.33,1.2,.05],[-.24,1.02,.18]]] }],
  [{ legs:stand(.08,.03,.06),arms:[[[.24,1.2,.10],[.10,1.36,.27]],[[-.24,1.2,.10],[-.08,1.34,.27]]],lean:[0,.01],turn:0,girl:true,hair:'#1e1512',skin:'#c58c62',long:1,scarf:'#4f8f8c',boots:'#4a2f22' },{ arms:[UP(1),UP(-1)] }],
  [{ legs:stand(.13,.05,.16),arms:[[[.26,1.18,.05],[.07,1.21,.19]],[[-.26,1.18,.05],[-.07,1.18,.20]]],lean:[-.015,.015],turn:.55,blanket:'#d8dde6',skin:'#e8ba98',hair:'#b9833f' },{ arms:[[[.26,1.18,.05],[.07,1.21,.19]],UP(-1)] }],
];
const SAT=[
  [{ legs:seat,low:.70,arms:[[[.26,1.16,.10],[.14,1.12,.32]],[[-.26,1.16,.10],[-.12,1.12,.32]]],lean:[0,.04],turn:.3 },{ arms:[UP(1),[[-.26,1.16,.10],[-.12,1.12,.32]]] }],
  [{ legs:seat,low:.70,girl:true,cap:'#e8e2d4',hair:'#5a3520',skin:'#f0c4a2',arms:[[[.24,1.14,.14],[.02,1.10,.30]],[[-.24,1.14,.14],[.0,1.14,.32]]],lean:[0,.05],turn:-.35 },{ arms:[[[.24,1.14,.14],[.02,1.10,.30]],WAVE(-1)] }],
  [{ legs:seat,low:.70,skin:'#8a5638',hair:'#1a1210',scarf:'#b5432f',arms:[DOWN(1).map((p,i)=>i?[.2,1.08,.28]:p),[[-.27,1.18,.02],[-.18,1.08,.26]]],lean:[0,.02],turn:.0 },{ arms:[UP(1),UP(-1)] }],
];
const HERO={ legs:stand(.10,.04,.12),arms:[[[.255,1.14,.0],[.285,.865,.03]],WAVE(-1)],lean:[-.02,.01],turn:-.12,hair:'#5a3a22',bag:1,fine:.62,pants:'#39435c' };
export const YAWS=4, KINDS=CAST.length, SITS=SAT.length;
export const cellOf=(f,yaw,sit)=>sit?48+f*4+yaw%2:f*8+yaw, HEROCELL=60, CLUMP=62;

// Zelfde mens met een vaste jaskleur, voor het kluitje.
const dyed=(g,t)=>{ const o=g.clone(), c=o.attributes.color=g.attributes.color.clone(); for (let i=0; i<c.count; i++) { const r=c.getX(i), v=c.getY(i), b=c.getZ(i), k=Math.max(0,v-Math.max(r,b)); if (k>.02) c.setXYZ(i,r+t.r*k*1.9,v-k+t.g*k*1.9,b+t.b*k*1.9); } return o; };
let cast;
// Ieder mens is een eigen onderdeel, zodat ze in vrije momenten klaarstaan en de vraag niet stilstaat.
const grown=new Map(), grow=o=>grown.get(o)||grown.set(o,folk(o)).get(o), duo=([a,b])=>[a,{ ...a,...b }], UPS=CAST.map(duo), SITTING=SAT.map(duo);
export const people=[...UPS.flat(),...SITTING.flat(),HERO].map(o=>()=>grow(o));
/* Alle figuren naast elkaar voor één platte camera: dat is het vel. */
function sheet(from,look) {
  cast??={ up:UPS.map(q=>q.map(grow)),sat:SITTING.map(q=>q.map(grow)),hero:grow(HERO) };
  const scene=new THREE.Scene(), m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.8 }), put=(g,col,row,yaw,s=1,dx=0,dy=0,dz=0)=>{ const o=new THREE.Mesh(g,m), t=new THREE.Group(); t.position.set((col+.5*s)*W+dx,(ROWS-row-s)*H+.07*s+dy,dz); t.rotation.x=.13; t.scale.setScalar(s); o.rotation.y=yaw; t.add(o); scene.add(t); }, yaws=[-.45,.55,1.45,2.75];
  cast.up.forEach((q,f)=>q.forEach((g,c)=>yaws.forEach((a,y)=>{ const n=f*8+c*4+y; put(g,n%COLS,Math.floor(n/COLS),a); })));
  cast.sat.forEach((q,f)=>q.forEach((g,c)=>[-.5,.7].forEach((a,y)=>{ const n=48+f*4+c*2+y; put(g,n%COLS,Math.floor(n/COLS),a); })));
  put(cast.hero,0,5,.12,2);
  // Een kluitje mensen op één kaart, voor de menigte in de verte: vier vakjes breed.
  const mix=TINTS.map((t,i)=>dyed(cast.up[i%6][i%4===3?1:0],t)); for (let i=0; i<46; i++) { const r=Math.floor(i/12), x=((i%12)+.5+(r%2)*.4)/12.4*4-2; put(mix[(i*5+Math.floor(rnd(i*3)*4))%mix.length],4,6,(rnd(i*5)-.5)*1.6,.62*(.94+.14*rnd(i)),(x-.31)*W+0*r,.30*(3-r)-.38*H,-r*.9); }
  scene.add(new THREE.HemisphereLight(look.sky,look.ground,look.fill)); const sun=new THREE.DirectionalLight(look.key,look.power); sun.position.copy(from); scene.add(sun);
  return scene;
}
export function photograph(r,from,look) {
  const wide=innerWidth<860?1536:2048, t=new THREE.WebGLRenderTarget(wide,Math.round(wide/COLS*1.5*ROWS),{ type:THREE.HalfFloatType,samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:4 }), cam=new THREE.OrthographicCamera(0,COLS*W,ROWS*H,0,.1,40), scene=sheet(from,look); cam.position.z=20;
  const old=r.getRenderTarget(), auto=r.shadowMap.autoUpdate, c=r.getClearColor(new THREE.Color()), a=r.getClearAlpha(); r.shadowMap.autoUpdate=false; r.setRenderTarget(t); r.setClearColor(0,0); r.clear(); r.render(scene,cam); r.setRenderTarget(old); r.setClearColor(c,a); r.shadowMap.autoUpdate=auto;
  return t.texture;
}

/* De menigte. spots: { at:[x,y,z], host, cell, size, tint }, op volgorde van binnenkomst; n is hoeveel er te zien zijn. hosts: matrices van wat beweegt. */
export function crowd(parent,spots,hosts,{ sun,shade='vec3(.05,.10,.20)',haze }) {
  const N=spots.length, card=new THREE.PlaneGeometry(1,1).translate(0,.5,0), F=(n,f)=>new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(f)),n);
  const at=F(4,s=>[...s.at,s.host||0]), kind=F(4,(s,i)=>[s.cell,s.size,rnd(i*17+5),i]), tint=F(3,s=>s.tint.toArray());
  const u={ sheet:{ value:null },hosts:{ value:hosts },now:{ value:0 },soft:{ value:.001 },time:{ value:0 },joy:{ value:0 },party:{ value:-1 },sun:{ value:sun } };
  const head=`attribute vec4 at, kind; attribute vec3 tint; uniform mat4 hosts[${hosts.length}]; uniform float now, soft, time, joy, party; varying vec2 q; varying vec3 dye; varying float far, many;
    vec4 foot(){ vec4 p=modelMatrix*(hosts[int(at.w+.5)]*vec4(at.xyz,1.)); return p; }
    float grown(){ float k=clamp((now-kind.w)/soft,0.,1.); return k*(2.-k); }
    // Juichen: af en toe iemand, bij een feest iedereen, en bij een volle rivier gaat er een wave doorheen.
    float cheer(vec4 p){ float s=kind.z, a=step(.90,fract(time*.052+s*7.3)), w=joy*step(.86,fract((p.x*.6+p.z)*.0125-time*.11)); return max(max(a,w),step(0.,party)*step(s*.5,party)*step(party,1.5+s*.7)); }
    vec2 cell(float up){ float c=kind.x, turned=kind.y<0.?1.:0.; vec2 p=vec2(mix(uv.x,1.-uv.x,turned),uv.y), s=vec2(1.); vec2 o; if (c==60.) { o=vec2(0.,0.); s=vec2(2.); } else if (c==62.) { o=vec2(2.,0.); s=vec2(4.,1.); } else { c+=up*(c>47.5?2.:4.); o=vec2(mod(c,${COLS}.),${ROWS-1}.-floor(c/${COLS}.)); } return (o+vec2(.02)+p*(s-.04))/vec2(${COLS}.,${ROWS}.); }
    vec2 span(){ return (kind.x==62.?vec2(4.,1.)*1.613:vec2(1.))*vec2(${W},${H})*abs(kind.y); }`;
  const make=(vertexShader,fragmentShader,o)=>{ const g=new THREE.InstancedBufferGeometry(); g.index=card.index; g.setAttribute('position',card.attributes.position); g.setAttribute('uv',card.attributes.uv); g.setAttribute('at',at); g.setAttribute('kind',kind); g.setAttribute('tint',tint); g.instanceCount=0; const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ side:2,uniforms:{ ...u,...haze.uniforms },vertexShader,fragmentShader,...o })); m.frustumCulled=false; parent.add(m); return m; };
  const people=make(`${head} void main(){ vec4 p=foot(); vec2 f=normalize(cameraPosition.xz-p.xz), s=span()*grown(); float up=cheer(p), sway=sin(time*(.7+kind.z*.5)+kind.z*40.)*.012; q=cell(up); dye=tint; p.xyz+=vec3(f.y*position.x,0.,-f.x*position.x)*s.x; p.x+=sway*uv.y*uv.y*s.y; many=kind.x==62.?1.+.5*up:0.; p.y+=position.y*s.y-.07*abs(kind.y)+(many>0.?.8*up:.05*up*abs(sin(time*7.+kind.z*20.))); far=length(p.xyz-cameraPosition); gl_Position=projectionMatrix*viewMatrix*p; }`,
    `uniform sampler2D sheet; varying vec2 q; varying vec3 dye; varying float far, many; ${haze.head} void main(){ vec4 t=texture2D(sheet,q,-.5); float a=smoothstep(.18,.62,t.a); if (a<.04) discard; vec3 c=t.rgb/max(t.a,.02); float key=max(0.,c.g-max(c.r,c.b)); c.g-=key; c+=dye*key*1.75; if (many>0.) { float g=dot(c,vec3(.3,.6,.1)); c=max(mix(vec3(g),c,1.30),0.)*vec3(1.26,1.44,1.05)*many; } ${haze.body} gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
    }`,{ alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor });
  // Schaduw: hetzelfde silhouet plat op de grond, van de zon af.
  const flat=make(`${head} uniform vec3 sun; void main(){ vec4 p=foot(); vec2 a=normalize(-sun.xz), s=span()*grown(); float up=cheer(p); q=cell(up); far=position.y; p.xyz+=vec3(a.y,0.,-a.x)*position.x*s.x*.9+vec3(a.x,0.,a.y)*(position.y*s.y*.52-.05); p.y+=.035; dye=vec3(0.); gl_Position=projectionMatrix*viewMatrix*p; }`,
    `uniform sampler2D sheet; varying vec2 q; varying vec3 dye; varying float far; void main(){ float a=texture2D(sheet,q,.5).a; gl_FragColor=vec4(${shade},smoothstep(.1,.9,a)*mix(.55,.18,far)); if (gl_FragColor.a<.01) discard;
      #include <colorspace_fragment>
    }`,{ transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2 }); flat.renderOrder=3;
  return { people,flat,u,total:N,show(n,soft) { const c=Math.min(N,Math.ceil(n-1e-6)); u.now.value=n; u.soft.value=soft; for (const m of [people,flat]) { m.geometry.instanceCount=c; m.visible=c>0; } } };
}
export { V };