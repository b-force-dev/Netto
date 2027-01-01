/* De grote klok boven Londen op een mistige gouden ochtend, met een houten steiger ervoor. Maten in meters; de werkvloer is y = 0, de straat ligt 52,5 lager.
   De wijzers zijn van de plaat gehaald, dus er staat geen tijd op. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { mist } from '../daybreak.js';
import { HEX, dome, grit } from './optics.js';
import { STARS } from './planetball.js';
import { lean } from './leanparts.js';
import { grove } from './treecards.js';
import { tree } from './farmstead.js';

export const SUN=V(-.70,.40,.50).normalize(), STREET=-52.5, STEP=2.5, WALL=-2.95, MID=[-1.70,2.95], DIAL=3.45;
const tau=Math.PI*2, bake=lean({ round:.12,ball:[14,10,10,7],rod:8,ring:[7,72] }), mix=(a,b,k)=>a+(b-a)*k;

export const HEAVEN=`uniform sampler2D uGrit; uniform float uTime, uSpace; ${HEX} ${STARS}
  vec3 heaven(vec3 d){ if (uSpace>.5) return stars(d); float h=d.y, east=smoothstep(-.35,.75,d.x); vec3 c=mix(hex(250.,206.,140.),hex(255.,226.,164.),east);
    c=mix(c,mix(hex(236.,186.,140.),hex(255.,206.,138.),east),smoothstep(.02,.13,h)); c=mix(c,hex(206.,172.,160.),smoothstep(.07,.19,h)); c=mix(c,hex(120.,150.,184.),smoothstep(.15,.50,h));
    vec2 u=d.xz/(abs(d.y)+.2); float n=texture2D(uGrit,u*vec2(.060,.15)+vec2(uTime*.0008,0.)).r*.6+texture2D(uGrit,u*vec2(.17,.42)+.3).g*.4; c=mix(c,hex(255.,232.,190.),smoothstep(.46,.72,n)*smoothstep(.02,.10,h)*.85);
    vec2 q=vec2((d.x-.47)*1.,(d.y-.115)); float r=length(q); c+=hex(255.,214.,130.)*(exp(-r*9.)*.50+exp(-r*3.)*.16); return c; }\n`;

/* ---------- wijzerplaat, één keer getekend ---------- */
function face() {
  const S=2048, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d'), R=S*DIAL/8.4, ink='#1c3a63', deep='#12294a', gold='#d9a441', pale='#f6dc9a'; x.fillStyle=ink; x.fillRect(0,0,S,S);
  const ring=(r,w,col)=>{ x.strokeStyle=col; x.lineWidth=w*R; x.beginPath(); x.arc(0,0,r*R,0,tau); x.stroke(); }, spokes=(n,a,b,w,col,off=0)=>{ x.strokeStyle=col; x.lineWidth=w*R; x.beginPath(); for (let i=0; i<n; i++) { const q=(i+off)/n*tau, s=Math.sin(q), k=-Math.cos(q); x.moveTo(s*a*R,k*a*R); x.lineTo(s*b*R,k*b*R); } x.stroke(); }, dot=(r,q,s,col)=>{ x.fillStyle=col; x.beginPath(); x.arc(Math.sin(q)*r*R,-Math.cos(q)*r*R,s*R,0,tau); x.fill(); };
  // Hoeken: vergulde ranken en rozetten.
  for (const [sx,sy] of [[1,1],[-1,1],[1,-1],[-1,-1]]) { x.save(); x.translate(S/2+sx*S*.5,S/2+sy*S*.5); x.scale(-sx,-sy); x.strokeStyle=gold; x.lineCap='round';
    for (const [r,w] of [[.30,.020],[.215,.012]]) { x.lineWidth=w*S*.42; x.beginPath(); x.arc(S*.125,S*.125,r*S*.36,0,tau); x.stroke(); }
    x.fillStyle=gold; for (let i=0; i<8; i++) { const a=i/8*tau; x.beginPath(); x.ellipse(S*.125+Math.cos(a)*S*.043,S*.125+Math.sin(a)*S*.043,S*.034,S*.015,a,0,tau); x.fill(); } x.fillStyle=pale; x.beginPath(); x.arc(S*.125,S*.125,S*.016,0,tau); x.fill();
    for (const f of [0,1]) for (let i=0; i<4; i++) { const u=S*(.29+i*.052), v=S*(.050-i*.007), s=S*(.024-i*.004); x.beginPath(); x.arc(f?v:u,f?u:v,s,0,tau); x.lineWidth=S*.006; x.stroke(); x.beginPath(); x.arc(f?v:u,f?u:v,s*.36,0,tau); x.fill(); } x.restore(); }
  x.translate(S/2,S/2); const g=x.createRadialGradient(-R*.2,-R*.3,0,0,0,R*1.02); g.addColorStop(0,'#fff8e2'); g.addColorStop(.6,'#fbedc8'); g.addColorStop(1,'#eed6a0'); x.fillStyle=g; x.beginPath(); x.arc(0,0,R,0,tau); x.fill();
  // Melkglas in vakjes, elk net iets anders van tint.
  const cells=(n,a,b)=>{ for (let i=0; i<n; i++) { x.fillStyle=`rgba(${rnd(i*3+n)<.5?'190,140,70':'255,255,250'},${.05+.16*rnd(i*7+n)})`; x.beginPath(); x.arc(0,0,b*R,i/n*tau,(i+1)/n*tau); x.arc(0,0,a*R,(i+1)/n*tau,i/n*tau,true); x.fill(); } }; cells(12,.10,.30); cells(24,.30,.46); cells(24,.46,.585); cells(60,.80,.93);
  spokes(12,.12,.30,.011,ink); spokes(24,.30,.585,.009,ink); ring(.30,.012,ink); ring(.46,.008,ink); for (let i=0; i<24; i++) { const q=(i+.5)/24*tau; x.save(); x.rotate(q); x.strokeStyle=ink; x.lineWidth=.008*R; x.beginPath(); x.arc(0,-.505*R,.046*R,Math.PI,tau); x.stroke(); x.beginPath(); x.arc(0,-.395*R,.030*R,0,tau); x.stroke(); x.restore(); }
  for (let i=0; i<12; i++) { x.save(); x.rotate((i+.5)/12*tau); x.strokeStyle=ink; x.lineWidth=.008*R; x.beginPath(); x.arc(0,-.225*R,.040*R,0,tau); x.stroke(); x.restore(); }
  ring(.592,.020,ink); ring(.592,.007,gold); ring(.795,.016,ink); ring(.935,.016,ink); ring(.972,.052,ink); ring(.972,.020,gold); for (let i=0; i<60; i++) dot(.865,i/60*tau,i%5?.012:.026,i%5?ink:gold); spokes(60,.80,.93,.006,ink,.5);
  // Romeinse cijfers met schreven, met de voet naar het midden.
  const W={ I:.034,V:.082,X:.082 }; ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].forEach((word,i)=>{ x.save(); x.rotate(i/12*tau); const all=[...word].reduce((a,q)=>a+W[q]+.014,-.014); let at=-all/2; const top=-.780*R, bot=-.610*R; x.lineCap='butt'; for (const q of word) { const l=at*R, r=(at+W[q])*R, m=(l+r)/2, line=(a,b,e,f,w)=>{ x.strokeStyle=deep; x.lineWidth=w*R; x.beginPath(); x.moveTo(a,b); x.lineTo(e,f); x.stroke(); }; if (q==='I') line(m,top,m,bot,.027); if (q==='V') { line(l+.012*R,top,m,bot,.027); line(r-.006*R,top,m,bot,.013); } if (q==='X') { line(l+.012*R,top,r-.012*R,bot,.027); line(r-.008*R,top,l+.008*R,bot,.013); } for (const y of q==='V'?[top]:[top,bot]) line(l-.004*R,y,r+.004*R,y,.011); at+=W[q]+.014; } x.restore(); });
  // Het hart, waar de wijzers aan horen.
  x.fillStyle=ink; x.beginPath(); x.arc(0,0,.125*R,0,tau); x.fill(); x.fillStyle=gold; for (let i=0; i<12; i++) { x.save(); x.rotate(i/12*tau); x.beginPath(); x.ellipse(0,-.080*R,.013*R,.034*R,0,0,tau); x.fill(); x.restore(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}

/* ---------- steen met verguldsel ---------- */
function masonry() {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.9 }); m.onBeforeCompile=s=>{ s.uniforms.uGrit={ value:grit() }; s.vertexShader='attribute float aGloss; varying float vG; varying vec3 vW, vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvG=aGloss; vW=position; vO=normal;');
    s.fragmentShader='uniform sampler2D uGrit; varying float vG; varying vec3 vW, vO;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ vec2 q=abs(vO.y)>.6?vW.xz:abs(vO.x)>.6?vW.zy:vW.xy; float row=floor(q.y/.44); q.x+=mod(row,2.)*.41; vec2 e=.5-abs(fract(vec2(q.x/.82,q.y/.44))-.5); float id=fract(sin(dot(vec2(floor(q.x/.82),row),vec2(12.9,78.2)))*43758.5); vec4 a=texture2D(uGrit,q*.35), b=texture2D(uGrit,q*vec2(.09,.03)), d=texture2D(uGrit,q*1.7);
      float rough=1.-step(.1,vG); diffuseColor.rgb*=mix(1.,(.80+.18*id+.30*(a.r-.5)+.22*(d.a-.5))*(1.-.34*smoothstep(.035,.012,min(e.x*.82,e.y*.44)))*(1.-.40*smoothstep(.52,.72,b.g)),rough); }`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.92,.30,vG);').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\n{ vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix); totalEmissiveRadiance+=diffuseColor.rgb*vG*mix(vec3(.10,.07,.06),mix(vec3(1.5,1.1,.62),vec3(.6,.66,.78),smoothstep(.1,.8,r.y)),smoothstep(-.25,.12,r.y))*.55; }`); }; m.customProgramCacheKey=()=>'klokkensteen'; return m;
}
const X0=MID[0]-4.75, X1=MID[0]+4.75, SAND='#dcc196', PALE='#ead3a8', GOLD='#d79c38', BLUE='#27466e';
const tower=()=>bake((g,{ box,ball,disc,ring,mesh })=>{ const Z=WALL, rose=new THREE.TorusGeometry(.22,.030,5,20), gold=m=>{ m.userData.gloss=1; return m; }, [cx,cy]=MID;
  box(g,SAND,cx,-22.7,Z-1.2,9.5,60,2.0); // de schacht, met de plaat ervoor
  // Lijst rond de plaat.
  for (const s of [-1,1]) { box(g,PALE,cx+s*4.42,cy,Z+.10,.50,9.2,.62,.10); gold(box(g,GOLD,cx+s*4.15,cy,Z+.16,.09,8.4,.16,.03)); box(g,PALE,cx,cy+s*4.42,Z+.10,9.3,.50,.62,.10); gold(box(g,GOLD,cx,cy+s*4.15,Z+.16,8.4,.09,.16,.03)); }
  gold(ring(g,GOLD,cx,cy,Z+.10,DIAL+.05,.085)); ring(g,BLUE,cx,cy,Z+.06,DIAL+.20,.075); ring(g,BLUE,cx,cy,Z+.07,DIAL*.592,.030); ring(g,BLUE,cx,cy,Z+.07,DIAL*.795,.026); ring(g,BLUE,cx,cy,Z+.07,DIAL*.300,.024);
  gold(disc(g,GOLD,cx,cy,Z+.13,.36,.12,.30,40)).rotation.x=Math.PI/2; disc(g,BLUE,cx,cy,Z+.21,.20,.10,.18,32).rotation.x=Math.PI/2; gold(disc(g,GOLD,cx,cy,Z+.28,.085,.10,.07,24)).rotation.x=Math.PI/2;
  // Hoektorens met ribben, van straat tot top.
  for (const x of [X0,X1]) { box(g,PALE,x,-22.7,Z-.55,.95,60,1.15,.12); for (const s of [-1,1]) box(g,SAND,x+s*.30,-22.7,Z+.06,.13,60,.16); for (let y=-50; y<8; y+=3.6) { box(g,PALE,x,y,Z-.48,1.12,.20,1.32,.06); } }
  // Band met vergulde rozetten onder de plaat, en daaronder de lange nissen.
  box(g,PALE,cx,cy-4.86,Z+.12,9.6,.30,.80,.10); box(g,SAND,cx,cy-5.42,Z-.02,9.0,.86,.30); box(g,PALE,cx,cy-5.98,Z+.10,9.6,.26,.66,.09); for (let i=0; i<13; i++) { const x=cx-3.96+i*.66; gold(mesh(g,rose,GOLD,x,cy-5.42,Z+.15)); gold(ball(g,GOLD,x,cy-5.42,Z+.15,.085,.085,.05)); }
  for (let i=0; i<10; i++) box(g,PALE,cx-4.05+i*.90,-29.6,Z-.07,.20,46,.26,.05); for (let y=-7.4; y>-50; y-=7.2) { box(g,PALE,cx,y,Z+.05,9.4,.26,.52,.08); box(g,SAND,cx,y-.42,Z-.02,9.2,.46,.30); for (let i=0; i<9; i++) { box(g,'#3c3f55',cx-3.6+i*.90,y-2.6,Z-.175,.42,1.9,.03); disc(g,'#3c3f55',cx-3.6+i*.90,y-1.65,Z-.175,.21,.03,.21,14).rotation.x=Math.PI/2; } }
  // Boven de plaat: kroonlijst en de bogen van de klokkenzolder.
  box(g,PALE,cx,cy+4.95,Z+.22,9.9,.42,1.0,.12); for (let i=0; i<10; i++) gold(ball(g,GOLD,cx-4.05+i*.9,cy+5.28,Z+.42,.13)); for (let i=0; i<8; i++) box(g,PALE,cx-4.4+i*1.257,cy+6.6,Z+.0,.34,2.8,.6,.08); box(g,'#3a3a4c',cx,cy+6.6,Z-1.1,8.8,2.9,.2); box(g,PALE,cx,cy+8.15,Z-.6,10.2,.55,2.4,.12); gold(box(g,GOLD,cx,cy+8.50,Z+.45,10.0,.12,.2,.03)); disc(g,'#4a4f63',cx,cy+12.6,Z-4.6,7.1,8,2.2,4).rotation.y=Math.PI/4; for (let i=0; i<5; i++) gold(ball(g,GOLD,cx-3.4+i*1.7,cy+9.0,Z+.2,.16,.30,.16));
});

/* ---------- Londen in de diepte ---------- */
const BANK=[[70,-40],[150,-190],[176,-420],[150,-700],[230,-1500],[480,-1500],[420,-700],[395,-430],[360,-180],[330,-40]];
const inRiver=(x,z)=>{ let on=false; for (let i=0,j=BANK.length-1; i<BANK.length; j=i++) { const [a,b]=BANK[i], [c,d]=BANK[j]; if (b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a) on=!on; } return on; };
const MISTY=`#ifdef USE_FOG
  float fogFactor=1.-exp(-vFogDepth*vFogDepth*fogDensity*fogDensity-smoothstep(16.,-44.,vHigh)*smoothstep(70.,330.,vFogDepth)*1.7); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*mix(vec3(1.),vec3(1.10,1.02,.88),smoothstep(-10.,-50.,vHigh)),fogFactor);
#endif`;
const misty=(m,extra)=>{ m.onBeforeCompile=s=>{ s.vertexShader='varying float vHigh, vRoof; varying vec3 vPlace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRoof=0.;\n#ifdef USE_INSTANCING\nvRoof=step(color.r,.9);\n#endif').replace('#include <fog_vertex>',`#include <fog_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvPlace=(modelMatrix*q).xyz; vHigh=vPlace.y; }`); s.fragmentShader='varying float vHigh, vRoof; varying vec3 vPlace;\n'+s.fragmentShader.replace('#include <fog_fragment>',MISTY); extra?.(s); }; return m; };
function london(parent,u) {
  const o=new THREE.Object3D(), c=new THREE.Color(), spots=[]; for (let i=0; spots.length<620&&i<4000; i++) { const z=-(125+1500*rnd(i*1.7)**1.7), x=-2-z*(-.30+1.35*rnd(i*3.3)); if (inRiver(x,z)||inRiver(x+16,z)||inRiver(x-16,z)||Math.hypot(x-150,z+560)<70) continue; const big=rnd(i*5.9); spots.push([x,z,13+16*rnd(i*2.1),(big>.955&&z<-620?46+40*rnd(i):8+13*big)*(1+(-z)/2600),11+13*rnd(i*8.3)]); }
  const roof=(()=>{ const p=[], n=[], t=[], tri=(...q)=>{ const a=V(...q[0]), b=V(...q[1]), d=V(...q[2]), m=b.clone().sub(a).cross(d.clone().sub(a)).normalize(); for (const v of [a,b,d]) { p.push(v.x,v.y,v.z); n.push(m.x,m.y,m.z); const k=v.y>1.001||Math.abs(m.y)>.3?[.46,.36,.36]:[1,1,1]; t.push(...k); } }, quad=(a,b,d,e)=>{ tri(a,b,d); tri(a,d,e); }; for (const s of [-1,1]) { quad([-.5*s,0,.5*s],[.5*s,0,.5*s],[.5*s,1,.5*s],[-.5*s,1,.5*s]); quad([.5*s,0,.5*s],[.5*s,0,-.5*s],[.5*s,1,-.5*s],[.5*s,1,.5*s]); quad([-.5*s,1.0011,.5*s],[.5*s,1.0011,.5*s],[.5*s,1.26,0],[-.5*s,1.26,0]); tri([.5*s,1,.5*s],[.5*s,1,-.5*s],[.5*s,1.26,0]); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(t,3)); return g; })();
  const stone=misty(new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95 }),s=>{ s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{ vec2 w=vec2(vPlace.x+vPlace.z,vPlace.y); vec2 q=fract(w/vec2(3.2,3.6)); float win=step(.30,q.x)*step(q.x,.66)*step(.28,q.y)*step(q.y,.78)*(1.-vRoof); diffuseColor.rgb*=1.-.62*win*smoothstep(800.,250.,vFogDepth); float tile=vRoof; diffuseColor.rgb*=1.-.22*tile*step(.5,fract(vPlace.y*1.1)); }'); });
  const town=new THREE.InstancedMesh(roof,stone,spots.length); spots.forEach(([x,z,w,h,d,flat],i)=>{ o.position.set(x,STREET,z); o.rotation.set(0,.25+(rnd(i)-.5)*.5,0); o.scale.set(w,h,d); o.updateMatrix(); town.setMatrixAt(i,o.matrix); town.setColorAt(i,c.set(['#cdb08c','#b99c84','#dcc7a2','#a9908a','#cbb79c'][i%5])); }); town.frustumCulled=false; parent.add(town);
  // Het reuzenrad, de koepel van St Paul's, een brug en een paar torenspitsen.
  const marks=new THREE.Mesh(bake((g,{ ring,rod,box,ball,disc,group,mesh })=>{ const pod=new THREE.SphereGeometry(1,7,5), w=group(g,268,STREET+68,-405); w.rotation.y=-.42; ring(w,'#e9e2da',0,0,0,60,1.0); ring(w,'#e9e2da',0,0,0,57,.45); for (let i=0; i<32; i++) { const a=i/32*tau; rod(w,'#d8d2cc',[0,0,0],[Math.sin(a)*57,Math.cos(a)*57,0],.16); mesh(w,pod,'#f6f0e4',Math.sin(a)*63.4,Math.cos(a)*63.4,0).scale.set(2.7,2,2); } ball(w,'#d8d2cc',0,0,0,3.4); for (const s of [-1,1]) rod(w,'#d8d2cc',[0,0,3],[s*24,-68,26],1.3);
    const p=group(g,560,STREET,-1010); box(p,'#cdb49a',0,18,0,70,36,40); disc(p,'#c3a890',0,46,0,21,24,20,20); ball(p,'#9c96a0',0,58,0,20,25,20); disc(p,'#c3a890',0,88,0,4,14,3,10); for (const s of [-1,1]) { disc(p,'#c3a890',s*26,46,20,6,26,5,10); disc(p,'#9c96a0',s*26,64,20,6,12,.4,10); }
    for (let i=0; i<7; i++) { const k=i/6, x=mix(146,404,k), z=mix(-186,-232,k); box(g,'#8f9a86',x,STREET+5,z,5,11,15); } const deck=box(g,'#8c9c82',275,STREET+11.6,-209,268,2.6,13); deck.rotation.y=Math.atan2(46,258); for (const s of [-1,1]) { const rail=box(g,'#a9b298',275,STREET+13.6,-209+s*6.4,268,1.3,.5); rail.rotation.y=Math.atan2(46,258); }
    for (const [x,z,h] of [[74,-240,62],[420,-560,70],[60,-420,54],[640,-640,60]]) { box(g,'#b9977c',x,STREET+h*.3,z,9,h*.6,9); disc(g,'#7d6a6c',x,STREET+h*.8,z,6.4,h*.4,.1,4).rotation.y=Math.PI/4; } }),stone); marks.frustumCulled=false; parent.add(marks);
  // Straatniveau: grond, rivier en gazon.
  const soil=misty(new THREE.MeshStandardMaterial({ color:'#c7ab86',roughness:.95 }),s=>{ s.uniforms.uGrit={ value:grit() }; s.uniforms.uPit=u.uPit; s.fragmentShader='uniform sampler2D uGrit; uniform float uPit;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ vec2 q=vPlace.xz; if (length(q-vec2(0.,.2))<uPit) discard; float far=length(q); vec4 a=texture2D(uGrit,q*.09), b=texture2D(uGrit,q*.7); vec2 s=q/vec2(1.15,.78); s.x+=mod(floor(s.y),2.)*.5; vec2 e=.5-abs(fract(s)-.5); float id=fract(sin(dot(floor(s),vec2(12.9,78.2)))*43758.5);
      vec3 slab=diffuseColor.rgb*(.76+.24*id+.3*(b.r-.5))*(1.-.5*smoothstep(.045,.015,min(e.x*1.15,e.y*.78))); vec3 lawn=vec3(.13,.21,.06)*(.7+.8*b.g+.5*a.r); float green=smoothstep(.0,.05,-q.y-7.2+sin(q.x*.2)*.0); green*=smoothstep(60.,40.,far); diffuseColor.rgb=mix(mix(slab,diffuseColor.rgb*.8,smoothstep(30.,60.,far)),lawn,green); }`); }); const floor=new THREE.Mesh(new THREE.PlaneGeometry(5000,5000).rotateX(-Math.PI/2).translate(0,STREET,-1000),soil); floor.receiveShadow=true; parent.add(floor);
  const shape=new THREE.Shape(BANK.map(([x,z])=>new THREE.Vector2(x,-z))), river=new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,STREET+.3,0),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',fragmentShader:`varying vec3 vW; ${HEAVEN} void main(){ vec3 v=normalize(vW-cameraPosition); vec4 a=texture2D(uGrit,vW.xz*vec2(.010,.004)+uTime*.002), b=texture2D(uGrit,vW.xz*vec2(.045,.018)-uTime*.004); vec3 r=reflect(v,normalize(vec3((a.r-.5)*.22+(b.r-.5)*.16,1.,(a.g-.5)*.3))); r.y=abs(r.y); vec3 c=heaven(normalize(r))*.86; c+=hex(255.,220.,150.)*pow(max(0.,1.-abs(v.x/-v.z-.47)*3.2),3.)*smoothstep(.55,.72,b.g)*1.2; float d=length(vW-cameraPosition); c=mix(c,hex(250.,214.,154.),1.-exp(-d*d*.0000022-.35)); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); river.frustumCulled=false; parent.add(river);
  const veils=mist(parent,Array.from({ length:26 },(_,i)=>{ const z=-(120+1100*(i/26)**1.5), x=-z*(-.05+1.05*rnd(i*3+2)); return { from:[x,STREET+8+14*rnd(i*5),z],go:[14,1,0],size:[-z*.20+30,-z*.30+44],pace:0,soft:.34 }; }),{ color:'#ffe9bd',shade:'#e2b485',rise:.02 }); veils.mesh.renderOrder=3;
  return { veils,soil };
}

/* ---------- beneden op straat ---------- */
function streetside(parent) {
  const iron='#22303a', y=STREET, m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.6 }), g=bake((g,{ box,rod,ball,disc,group })=>{
    for (let x=-16; x<=22; x+=.42) if (x<X0-.4||x>X1+.4) { box(g,iron,x,y+.75,-3.9,.05,1.4,.05); box(g,'#c99534',x,y+1.52,-3.9,.07,.14,.07); } for (const h of [.25,1.25]) for (const [a,b] of [[-16,X0-.4],[X1+.4,22]]) box(g,iron,(a+b)/2,y+h,-3.9,b-a,.06,.06);
    for (const x of [6.2,-11.5]) { const l=group(g,x,y,-2.6); disc(l,iron,0,.3,0,.26,.6,.17,12); rod(l,iron,[0,.5,0],[0,4.2,0],.065); for (const s of [-1,0,1]) { rod(l,iron,[0,3.9,0],[s*.55,4.3+(s?0:.4),0],.035); ball(l,'#fff0c4',s*.55,4.55+(s?0:.4),0,.23); disc(l,iron,s*.55,4.80+(s?0:.4),0,.12,.10,.03,10); } }
    // Een rode dubbeldekker.
    const b=group(g,13.2,y,-11.5); b.rotation.y=-.22; const red='#c22a22', dark='#26303c'; box(b,red,0,2.45,0,9.2,3.9,2.4,.28); for (const h of [1.75,3.45]) box(b,dark,.1,h,1.0,8.5,.82,.46,.06); for (const h of [1.75,3.45]) for (let i=0; i<6; i++) box(b,red,-3.4+i*1.4,h,1.225,.12,.9,.05); box(b,'#f2e6cc',0,2.60,1.20,9.0,.16,.06); box(b,'#f2e6cc',0,4.36,0,8.9,.10,2.3,.04); for (const x of [-2.9,2.8]) { disc(b,'#17171b',x,.52,1.08,.52,.30,.52,20).rotation.x=Math.PI/2; disc(b,'#a9a9ad',x,.52,1.25,.24,.04,.24,14).rotation.x=Math.PI/2; }
  }), mesh=new THREE.Mesh(g,m); mesh.castShadow=mesh.receiveShadow=true; parent.add(mesh);
  grove(parent,[tree(2,1,12),tree(5,1,10)],[[-13,-14,2.5],[8.8,-17.5,2.7],[17,-22,3.0],[24,-17,2.8],[-20,-19,3],[4.5,-27,3.1],[12,-32,3.2],[-8,-30,3],[29,-30,3.4],[20,-38,3.4],[-1,-38,3.3]].map(([x,z,s],i)=>[x,y-.1,z,s,s*(1+.1*rnd(i)),rnd(i*3),[1.5,1.25,.75]]),{ wide:192,high:240,turns:2,uniforms:{ uGrit:{ value:grit() } },head:'uniform sampler2D uGrit;',colour:'vec4 a=texture2D(uGrit,leafAt.xy*.33+leafAt.z*.09), b=texture2D(uGrit,leafAt.zy*.7+leafAt.x*.13); diffuseColor.rgb*=.34+1.5*smoothstep(.34,.68,a.g*.5+b.r*.5)+.5*(b.a-.5);',shape:'vec2 lp=vec2(leafAt.x+leafAt.z*.6,leafAt.y+leafAt.z*.2); vec4 e=texture2D(uGrit,lp*.23), f=texture2D(uGrit,lp*.7+.3); float ragged=e.g*.5+f.r*.5; if (abs(dot(normal,normalize(vViewPosition)))<.46*smoothstep(.42,.62,ragged)) discard; normal=normalize(normal+(viewMatrix*vec4(f.r-.5,e.g-.5,f.g-.5,0.)).xyz*2.2);' });
}

export function clocktower(parent,u) {
  const steen=masonry(), high=new THREE.Mesh(tower(),steen); high.castShadow=high.receiveShadow=true; parent.add(high);
  const map=face(), glass=new THREE.Mesh(new THREE.PlaneGeometry(8.4,8.4).translate(MID[0],MID[1],WALL+.02),new THREE.MeshStandardMaterial({ map,emissive:'#ffffff',emissiveMap:map,emissiveIntensity:.16,roughness:.42 })); glass.receiveShadow=true; parent.add(glass);
  streetside(parent); return london(parent,u);
}
export { dome };
