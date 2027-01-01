/* Een oude boerenkeuken op een heldere ochtend: rode plavuizen, een groot raam boven de gootsteen, een fornuis met koperen pannen, een tafel en een buffetkast.
   Eén eenheid is ruim twintig centimeter; de vloer ligt op y=0, de achterwand op z=BACK. De zon komt van links voor. */
import * as THREE from 'three';
import { join, noise, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { HEX, grit } from './optics.js';
import { paint } from './viewpoint.js';
import { surface } from './nightoffice.js';

export const BACK=-7.4, LEFT=-13, RIGHT=14, TOP=12.4, GLASS=[-2.6,6.6,4.95,10.1], SUN=V(-.66,.60,.45).normalize(), TABLE=[7.6,3.45,-2.7,2.4,1.7], SINK=3.72, STOVE=[-7.1,3.75,-6.05,2.5];
const mix=(a,b,k)=>a+(b-a)*k;

/* ---------- buiten ---------- : ochtendlucht en verre velden als plaatje, met daarvoor een echte heuvel die vol kan lopen. */
const morning=()=>paint(1024,512,(x,W,H)=>{ const g=x.createLinearGradient(0,0,0,H*.72); [[0,'#7fc0e8'],[.55,'#bfe3f2'],[1,'#fdf3d6']].forEach(s=>g.addColorStop(...s)); x.fillStyle=g; x.fillRect(0,0,W,H);
  for (let i=0; i<11; i++) { const X=rnd(i*5+2)*W, Y=H*(.08+.36*rnd(i*9)), w=50+90*rnd(i*3); for (let k=0; k<16; k++) { const r=w*(.16+.24*rnd(i*31+k)), a=X+(rnd(i*17+k*3)-.5)*w*1.7, b=Y-r*.35+(rnd(i*7+k)-.5)*w*.12, q=x.createRadialGradient(a,b,0,a,b,r); q.addColorStop(0,'rgba(255,253,245,.55)'); q.addColorStop(1,'rgba(255,253,245,0)'); x.fillStyle=q; x.beginPath(); x.arc(a,b,r,0,tau); x.fill(); } }
  for (let l=0; l<4; l++) { const base=H*(.66+.045*l), c=['#a9c9b4','#93bd8c','#7fb069','#74a852'][l]; x.fillStyle=c; x.beginPath(); x.moveTo(0,H); for (let i=0; i<=64; i++) x.lineTo(W*i/64,base-26*noise(i*.11+l*7,l,1)-10*noise(i*.3,l,4)); x.lineTo(W,H); x.fill(); for (let i=0; i<60; i++) { const X=rnd(i*7+l*91)*W, Y=base+4+rnd(i*3+l)*10-12*noise(X/W*64*.11+l*7,l,1), r=(3+5*rnd(i*5))*(.6+.25*l); x.fillStyle=['#8fb59b','#6f9d6d','#5a8c4c','#4d7f3c'][l]; x.beginPath(); x.ellipse(X,Y-r*.5,r*1.2,r,0,0,tau); x.fill(); } }
});
export const hill=(x,z)=>{ const d=BACK-1-z; return -1.0+7.2*smooth(6,64,d)+2.2*(noise(x*.045+3,1,z*.045)-.5)*smooth(3,30,d); };
export function garden(root,U,rug) {
  const g=new THREE.Group(); root.add(g); const back=new THREE.Mesh(new THREE.PlaneGeometry(260,130).translate(8,30,-112),new THREE.MeshBasicMaterial({ map:morning() })); g.add(back);
  const G=new THREE.PlaneGeometry(1,1,60,34), P=G.attributes.position; for (let j=0; j<=34; j++) for (let i=0; i<=60; i++) { const z=BACK-1-74*(j/34)**1.5, x=mix(-1,1,i/60)*(18+(BACK-z)*.8)+3; P.setXYZ(j*61+i,x,hill(x,z),z); } G.computeVertexNormals();
  const field=new THREE.Mesh(G,new THREE.ShaderMaterial({ side:2,uniforms:{ ...U,rug },vertexShader:'varying vec3 p, n; void main(){ p=position; n=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec3 p, n; uniform sampler2D uGrit, rug; uniform float uHill; ${HEX} void main(){ float a=texture2D(uGrit,p.xz*.035).r, b=texture2D(uGrit,p.xz*.21).g, l=.70+.55*max(0.,dot(normalize(n.y<0.?-n:n),vec3(-.66,.60,.45))), d=-p.z; vec3 c=mix(hex(104.,158.,62.),hex(168.,196.,84.),a*.8+b*.3); c*=.80+.35*b; float f=texture2D(uGrit,p.xz*.9).b; c=mix(c,hex(255.,246.,220.),smoothstep(.70,.76,f)*smoothstep(50.,14.,d)*.8);
      float path=abs(p.x-2.5-3.*sin(d*.09)); c=mix(c,hex(222.,196.,150.),smoothstep(1.5,1.,path+.5*a)); vec3 r=texture2D(rug,p.xz*vec2(.115,.085)).rgb*1.12; float edge=(1.-d/84.)*1.1+(a-.5)*.5; c=mix(c,r,smoothstep(.0,.08,uHill*1.7-(1.1-edge))); c=mix(c*l,hex(214.,232.,226.),smoothstep(20.,90.,d)*.26); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); g.add(field); return g;
}

/* ---------- meubels ---------- */
const [GX0,GX1,GY0,GY1]=GLASS;
const joinery=()=>{ const L=[], W='#f3eee0', b=(x,y,z,w,h,d,c=W)=>L.push([new THREE.BoxGeometry(w,h,d).translate(x,y,z),c]), cx=(GX0+GX1)/2, cy=(GY0+GY1)/2, z=BACK-.15;
  for (const x of [GX0-.2,cx,GX1+.2]) b(x,cy,z,x===cx?.34:.42,GY1-GY0+.8,.5); b(cx,GY1+.2,z,GX1-GX0+.8,.42,.5); b(cx,GY0-.12,BACK+.25,GX1-GX0+1.3,.24,1.25,'#e9e1cd'); for (const s of [0,1]) { const a=s?cx+.17:GX0, e=s?GX1:cx-.17; for (const k of [1,2]) b(mix(a,e,k/3),cy,z,.11,GY1-GY0,.2); for (const k of [1,2]) b((a+e)/2,mix(GY0,GY1,k/3),z,e-a,.11,.2); }
  // Balken en een plank met haken voor de pannen.
  for (let i=0; i<7; i++) b(LEFT+1.8+i*4,TOP-.45,1,.8,.95,24,i%2?'#6b4a30':'#5f4029'); b(.5,TOP-1.2,BACK+.5,28,.7,.9,'#5a3c27');
  return join(L); };
const WICKER=new THREE.SphereGeometry(1,7,5);
const furniture=()=>bake((g,{ box,lathe,disc,rod,group,ball,ring,mesh })=>{
  const CREAM='#efe3c4', SAGE='#7fa58c', OAK='#b07a45', COPPER='#d07c48', IRON='#2d2f36', brass=o=>shine(o,1), flat=o=>{ o.rotation.x=Math.PI/2; return o; };
  // Fornuis van crème email in een schouw.
  const [sx,sy,sz,sw]=STOVE, s=group(g,sx,0,sz); shine(box(s,CREAM,0,1.95,0,sw*2,3.2,2.5,.16),.85); box(s,IRON,0,.18,-.05,sw*2-.3,.36,2.3,.05); shine(box(s,IRON,0,3.62,.02,sw*2+.16,.22,2.66,.07),.5); for (const x of [-1.25,1.25]) { shine(disc(s,'#43454e',x,3.76,.1,.88,.08,.88,36),.7); flat(shine(ring(s,'#8f939c',x,3.79,.1,.80,.03),.9)); }
  for (const [x,y,w,h] of [[-1.3,2.55,1.9,1.15],[-1.3,1.1,1.9,1.25],[1.3,2.55,1.9,1.15],[1.3,1.1,1.9,1.25]]) { shine(box(s,'#f7edd3',x,y,1.28,w,h,.14,.1),.9); brass(rod(s,'#d9a648',[x-.55,y+h*.28,1.46],[x+.55,y+h*.28,1.46],.05)); } brass(rod(s,'#d9a648',[-2.45,3.35,1.55],[2.45,3.35,1.55],.07)); for (const x of [-2.2,0,2.2]) brass(rod(s,'#d9a648',[x,3.35,1.25],[x,3.35,1.55],.05));
  for (const x of [-1,1]) box(s,'#e4d9bf',x*3.05,5.2,.25,.85,10.4,2.4,.08); box(s,'#e4d9bf',0,8.7,.25,6.95,3.4,2.4,.08); box(s,'#6b4a30',0,6.95,.55,7.4,.42,2.9,.06); for (let y=0; y<8; y++) for (let x=0; x<7; x++) { const q=y*7+x; shine(box(s,['#8fb7a4','#a4c5b2','#dfe4cf','#7fab98'][Math.floor(rnd(q*3)*4)],-2.22+x*.74,4.0+y*.36,-.93,.71,.33,.05),.9); }
  // Koperen pannen aan de schouwbalk, een ketel en een soeppan op het vuur.
  for (let i=0; i<5; i++) { const r=.62-.075*i, x=-2.35+i*1.12, p=group(s,x,6.72-r-.72,1.92); p.rotation.x=Math.PI/2; brass(lathe(p,COPPER,[[0,-.04],[r*.88,-.04],[r,.05],[r*1.03,.32],[r*.97,.32],[r*.92,.08],[0,.04]],30)); brass(rod(p,'#b98a4a',[0,.2,-r],[0,.2,-r-.80],.055)); }
  const k=group(s,-1.25,3.82,.1); brass(lathe(k,COPPER,[[0,0],[.72,0],[.80,.12],[.72,.55],[.38,.86],[.34,.92],[0,.96]],34)); brass(ball(k,'#b98a4a',0,1.02,0,.09)); brass(rod(k,COPPER,[.6,.35,0],[1.10,.82,0],.10)); for (let i=0; i<8; i++) { const a=i/8*Math.PI, b=(i+1)/8*Math.PI; brass(rod(k,'#b98a4a',[Math.cos(a)*.62,.62+Math.sin(a)*.62,0],[Math.cos(b)*.62,.62+Math.sin(b)*.62,0],.045)); }
  // Aanrecht met een stenen gootsteen, onder het raam, met een gordijntje.
  const cx=(GX0+GX1)/2, a=group(g,cx,0,BACK+1.25); for (const x of [-1,1]) { box(a,SAGE,x*3.45,1.75,0,2.7,3.3,2.2,.05); for (const y of [2.75,1.35]) { box(a,'#8cb199',x*3.45,y,1.12,2.3,y>2?.75:1.75,.08,.05); brass(ball(a,'#d9a648',x*3.45,y+(y>2?0:.5),1.24,.09)); } } box(a,'#d9b98a',0,3.60,.04,9.7,.24,2.5,.05); shine(box(a,'#f8f5ea',0,3.05,.16,4.0,1.3,2.6,.16),.95); box(a,'#cfd3cc',0,3.68,.16,3.4,.10,2.0,.08);
  for (let i=0; i<26; i++) box(a,i%2?'#e9d9d2':'#d98f86',-2.0+i*.16,1.25,.95+.07*Math.sin(i*1.9),.165,2.4,.05); brass(rod(a,'#d9a648',[0,3.7,-.95],[0,4.75,-.95],.07)); for (let i=0; i<7; i++) { const p=i/7*Math.PI, q=(i+1)/7*Math.PI; brass(rod(a,'#d9a648',[0,4.75+.42*Math.sin(p),-.53-.42*Math.cos(p)],[0,4.75+.42*Math.sin(q),-.53-.42*Math.cos(q)],.07)); }
  // Kruidenpotjes op de vensterbank.
  for (const [i,x] of [-1.9,-.95,5.0,5.95].entries()) { const p=group(g,x,GY0,BACK+.45); lathe(p,'#c8744a',[[0,0],[.24,0],[.32,.44],[.37,.44],[.37,.58],[.30,.58],[0,.5]],22); for (let j=0; j<34; j++) { const u=rnd(j*3+i*50)*tau, r=.36*Math.sqrt(rnd(j*5+i)), h=.62+.62*rnd(j*7+i*3); mesh(p,WICKER,['#5f9a45','#79b356','#4d8640','#8cc063'][j%4],Math.cos(u)*r,h,Math.sin(u)*r*.8).scale.set(.12,.05+.05*rnd(j),.09+.05*rnd(j+3)); } }
  // Tafel met een bank, stoelen, een kan melk en een brood.
  const [tx,ty,tz,tw,td]=TABLE, t=group(g,tx,0,tz); box(t,'#c99a62',0,ty-.12,0,tw*2,.24,td*2,.06); box(t,'#e8e0cc',0,ty-.50,0,tw*2-.5,.5,td*2-.5,.04); for (const x of [-1,1]) for (const z of [-1,1]) lathe(group(t,x*(tw-.35),0,z*(td-.35)),'#e8e0cc',[[0,0],[.13,0],[.16,.3],[.21,.7],[.14,1.3],[.20,1.7],[.15,2.4],[.22,2.75],[.22,3.1],[0,3.1]],14);
  const chair=(x,z,r)=>{ const c=group(g,x,0,z); c.rotation.y=r; box(c,'#c58d4e',0,2.05,0,1.7,.16,1.6,.07); for (const a of [-1,1]) { rod(c,OAK,[a*.70,0,.66],[a*.62,2.0,.58],.085); rod(c,OAK,[a*.72,0,-.72],[a*.64,2.0,-.62],.085); rod(c,OAK,[a*.66,2.0,-.64],[a*.72,4.5,-.98],.085); rod(c,OAK,[a*.68,.8,.63],[a*.69,.8,-.68],.05); } rod(c,OAK,[-.68,1.0,.62],[.68,1.0,.62],.05); for (const y of [2.9,3.6,4.25]) { const o=box(c,'#d09a5c',0,y,-.75-.137*(y-2),1.36,.30,.08,.04); o.rotation.x=-.13; } };
  chair(CHAIRS[0][0],CHAIRS[0][1],CHAIRS[0][2]); chair(CHAIRS[1][0],CHAIRS[1][1],CHAIRS[1][2]);
  const j=group(g,tx+.95,ty,tz-.75); shine(lathe(j,'#f4f1e6',[[0,0],[.40,0],[.52,.30],[.46,.75],[.30,1.05],[.36,1.28],[.31,1.28],[.24,1.05],[0,.9]],28),.9); for (let i=0; i<6; i++) { const p=-1.2+i*.4, q=p+.4; rod(j,'#f4f1e6',[-.40-.26*Math.cos(p),.66+.34*Math.sin(p),0],[-.40-.26*Math.cos(q),.66+.34*Math.sin(q),0],.055); }
  // Buffetkast met borden.
  const d=group(g,11.4,0,BACK+1.0); box(d,SAGE,0,1.85,0,4.2,3.7,1.8,.06); box(d,'#d9b98a',0,3.78,.05,4.4,.18,2.0,.05); for (const x of [-1,1]) { box(d,'#8cb199',x*1.0,1.55,.94,1.7,2.4,.08,.06); brass(ball(d,'#d9a648',x*.28,1.7,1.05,.09)); } box(d,'#6f9680',0,6.8,-.75,4.2,6.0,.12,.03); for (const x of [-2.08,2.08]) box(d,SAGE,x,6.8,-.35,.16,6.0,.95,.03); for (let r=0; r<4; r++) { const y=5.5+r*1.45; if (r<3) box(d,'#8cb199',0,y,-.35,4.1,.12,.9,.03); else box(d,SAGE,0,y-.2,-.3,4.5,.3,1.15,.05); if (r<3) for (let i=0; i<4; i++) { const p=group(d,-1.5+i*1.0,y+.52,-.56); p.rotation.x=Math.PI/2-.18; shine(disc(p,'#f7f4ea',0,0,0,.44,.05,.44,28),.9); flat(shine(ring(p,['#3f6fae','#c65a4a','#3f6fae'][r],0,.03,0,.36,.028),.8)); } }
  // Mand, soeppan en melkbus op de vloer.
  const [bx,bz,br,bh]=TUBS.basket, B=group(g,bx,0,bz); lathe(B,'#a8743c',[[0,.03],[br*.84,.03],[br,bh],[br*.93,bh],[br*.78,.10],[0,.10]],32); for (let r=0; r<9; r++) for (let i=0; i<30; i++) { const y=.06+r*(bh-.06)/9, q=mix(br*.85,br*1.0,(y)/bh), p=(i+(r%2)*.5)/30*tau; const o=mesh(B,WICKER,(i+r)%2?'#c9954f':'#a8743a',Math.cos(p)*q,y+.05,Math.sin(p)*q); o.scale.set(.055,.058,.125); o.rotation.y=-p; } flat(ring(B,'#c99a58',0,bh,0,br*.97,.065)); for (let i=0; i<12; i++) { const p=i/12*Math.PI, q=(i+1)/12*Math.PI; rod(B,'#b9803f',[Math.cos(p)*br*.97,bh+Math.sin(p)*1.0,0],[Math.cos(q)*br*.97,bh+Math.sin(q)*1.0,0],.055); }
  const [px,pz,pr,ph]=TUBS.pan, p=group(g,px,0,pz); brass(lathe(p,COPPER,[[0,0],[pr*.95,0],[pr,.08],[pr,ph],[pr*1.05,ph+.03],[pr*.96,ph],[pr*.95,.10],[0,.08]],40)); for (const x of [-1,1]) brass(rod(p,'#b98a4a',[x*pr*1.02,ph*.72,-.2],[x*pr*1.02,ph*.72,.2],.05)); 
  const m=group(g,-9.2,0,-2.6); shine(lathe(m,'#c9d2d6',[[0,0],[.72,0],[.78,.10],[.78,1.75],[.42,2.35],[.42,2.65],[.55,2.72],[.55,2.85],[0,2.9]],34),.85); for (const y of [.2,1.65]) flat(shine(ring(m,'#aab5bb',0,y,0,.79,.045),.8));
});
export const CHAIRS=[[4.75,-3.2,1.35],[7.9,.20,Math.PI+.25]], TUBS={ basket:[-4.35,-2.2,1.05,.78],pan:[3.75,-.75,.80,.98] };
const curtain=s=>{ const g=new THREE.PlaneGeometry(1,1,44,20), P=g.attributes.position; for (let i=0; i<P.count; i++) { const u=P.getX(i)+.5, v=P.getY(i)+.5, w=1.75-.35*Math.exp(-(((v-.25)/.2)**2)); P.setXYZ(i,s>0?GX1+.75-u*w:GX0-.75+u*w,GY0-.35+v*(GY1-GY0+1.05),BACK+.62+.13*Math.sin(u*26+Math.sin(v*3))+.05*Math.sin(u*57)); } g.computeVertexNormals(); return g; };
const once=f=>{ let v; return ()=>v??=f(); }, wood=once(joinery), pieces=once(furniture); export const roomPieces=[wood,pieces];
// Vloer (0), muur (1) en gordijn (2) delen één shader.
const INSIDE=`if (uPlace<.5) { vec2 q=vP.xz/1.55; vec2 c0=floor(q), f=abs(fract(q)-.5); float id=fract(sin(dot(c0,vec2(12.98,78.23)))*43758.5), a=texture2D(uGrit,vP.xz*.05+id).r, b=texture2D(uGrit,vP.xz*.32).g, joint=smoothstep(.475,.490,max(f.x,f.y)+.012*(b-.5)); vec3 c=mix(hex(176.,92.,62.),hex(214.,134.,92.),id*.6+a*.5); c=mix(c,hex(150.,72.,54.),step(.86,id)*.7); c*=.80+.34*b; c*=1.-.25*smoothstep(.42,.475,max(f.x,f.y)); c=mix(c,hex(206.,178.,146.)*(.7+.4*b),joint); diffuseColor.rgb=c; } else if (uPlace<1.5) { float a=texture2D(uGrit,vP.xy*.045+vP.z*.03).r, b=texture2D(uGrit,vP.xy*.24+vP.z*.1).g; vec3 c=hex(247.,236.,208.)*(.88+.10*a+.07*b); if (vP.y<4.2) { float u=vP.x+vP.z, k=abs(fract(u/.72)-.5); c=hex(158.,194.,172.)*(.88+.16*b); c*=1.-.4*smoothstep(.465,.49,k); c*=mix(1.,1.18,smoothstep(3.98,4.02,vP.y)); c*=1.-.4*smoothstep(.05,.0,abs(vP.y-3.96)); } diffuseColor.rgb=c; } else { float a=smoothstep(.42,.5,abs(fract(vP.x*1.6)-.5)+.0), b=step(.5,fract(vP.y*2.1)), c1=step(.5,fract(vP.x*2.3)); diffuseColor.rgb=mix(hex(252.,247.,234.),hex(212.,88.,78.),(b+c1)*.36)*(.92+.12*texture2D(uGrit,vP.xy*.8).g); }`;
const inside=(place,options)=>{ const m=surface('keuken',INSIDE,{ side:2,...options }), old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old.call(m,s,r); s.uniforms.uPlace={ value:place }; s.fragmentShader='uniform float uPlace;\n'+s.fragmentShader; }; return m; };
export function farmkitchen(root) {
  const shapes={ joinery:wood(),furniture:pieces(),curtains:[curtain(-1),curtain(1)] }; const g=new THREE.Group(); root.add(g);
  const put=(geo,m,cast=true)=>{ const o=new THREE.Mesh(geo,m); o.castShadow=cast; o.receiveShadow=true; g.add(o); return o; };
  // Oude plavuizen, elk een eigen tint, met lichte voegen en slijtage.
  put(new THREE.PlaneGeometry(90,110).rotateX(-Math.PI/2).translate(0,0,BACK+55),inside(0,{ roughness:.62 }),false);
  const wall=inside(1);
  const slab=(x0,x1,y0,y1)=>put(new THREE.BoxGeometry(x1-x0,y1-y0,.8).translate((x0+x1)/2,(y0+y1)/2,BACK-.4),wall,false); slab(LEFT-20,GX0-.3,0,60); slab(GX1+.3,RIGHT+20,0,60); slab(GX0-.3,GX1+.3,GY1+.3,60); slab(GX0-.3,GX1+.3,0,GY0-.2);
  const lid=new THREE.Mesh(new THREE.PlaneGeometry(60,40).rotateX(Math.PI/2).translate(0,TOP,BACK+20),new THREE.MeshLambertMaterial({ color:'#e9dcbd',emissive:'#8a7a5c',emissiveIntensity:.5 })); g.add(lid);
  put(shapes.joinery,matte({ roughness:.7 }),false); put(shapes.furniture,matte({ roughness:.7 }));
  const cloth=inside(2,{ roughness:.95 }); cloth.emissive=new THREE.Color('#ffe9c4'); cloth.emissiveIntensity=.10; for (const c of shapes.curtains) put(c,cloth,false);
  // Links voor, buiten beeld, zit het raam waar de zon door valt: alleen de schaduw van de muur en de spijlen is te zien.
  const mask=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false,side:2 }), L=[], w=(z,y,d,h)=>L.push([new THREE.BoxGeometry(.3,h,d).translate(LEFT,y,z),'#fff']); w(-5.2,8,5.2,24); w(20.5,8,15,24); w(5,1.0,16,4.0); w(5,20.6,16,6); for (const z of [1.6,5.6,12.0]) w(z,9.5,.40,16); w(5,8.4,16,.36); const gobo=new THREE.Mesh(join(L),mask); gobo.castShadow=true; g.add(gobo);
  return { all:g,gobo };
}
