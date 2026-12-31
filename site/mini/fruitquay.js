/* Een tropische haven in de zon: een kade van lavasteen met een houten laadkraan, bananenplanten, kistjes, bootjes en een groen eiland.
   Eén eenheid is één banaan lang. De haak hangt op (0,1.2,0), de kade ligt op QUAY en de baai begint achter EDGE. */
import * as THREE from 'three';
import { join, noise, wire } from '../clay.js';
import { bake, baking, loft, shine } from '../craft.js';
import { slow } from '../slow.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { tau } from './kit.js';
import { HEX } from './optics.js';

export const GAP=.43, QUAY=-9.4, EDGE=-8, SEA=-13.5;
const mix=(a,b,k)=>a+(b-a)*k, tone=(...stops)=>{ const c=stops.map(([x,k])=>[x,new THREE.Color(k)]), out=new THREE.Color(); return x=>{ let i=1; while (i<c.length-1&&c[i][0]<x) i++; const [a,b]=[c[i-1],c[i]]; return out.copy(a[1]).lerp(b[1],smooth(a[0],b[0],x)); }; };
export const paint=(w,h,draw,wrap)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; if (wrap) t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; };

/* ---------- bananen ---------- */
// Middellijn: eerst van de steel af, dan met een bocht omhoog. Lengte 1.
const spine=[]; { let y=0, z=0; for (let i=0; i<=60; i++) { const u=i/60, a=-.42+1.95*smooth(-.1,.95,u); spine.push([y,z,a]); y+=Math.sin(a)/60; z+=Math.cos(a)/60; } }
const fat=u=>.031+.083*smooth(.1,.3,u)*(1-smooth(.72,.985,u)*.86)+.012*(1-smooth(0,.06,u));
export function banana(N,at) {
  const skin=tone([0,'#8fae35'],[.12,'#c3cf3c'],[.24,'#ffd93b'],[.82,'#ffdc3e'],[.93,'#d8c743'],[.955,'#4a3a22'],[1,'#30241c']);
  const g=loft(at.map(u=>{ const [y,z,a]=spine[Math.round(u*60)], r=fat(u)*(u>.96?.8:1); return Array.from({ length:N },(_,j)=>{ const q=j/N*tau, k=r*(1+.055*Math.cos(q*5)*smooth(.2,.35,u)), up=Math.cos(q)*k; return [-Math.sin(q)*k,y+up*Math.cos(a),z-up*Math.sin(a)]; }); })), P=g.attributes.position, C=new Float32Array(P.count*3);
  for (let i=0; i<P.count; i++) { const r=Math.min(at.length-1,Math.floor(i/N)), u=i<at.length*N?at[r]:i===at.length*N?0:1, q=(i%N)/N*tau, c=skin(u), k=(1-.12*Math.abs(Math.cos(q*2.5))*smooth(.2,.35,u))*(1-.16*Math.max(0,-Math.cos(q))); C.set([c.r*k,c.g*k,c.b*k],i*3); }
  g.setAttribute('color',new THREE.BufferAttribute(C,3)); return join([[g,null,{ gloss:.30 }]]);
}
export const fingers=()=>[banana(10,[0,.05,.11,.17,.23,.31,.42,.54,.66,.76,.84,.9,.945,.97,1]),banana(7,[0,.12,.22,.36,.54,.72,.88,.95,1]),banana(5,[0,.18,.42,.70,.92,1])];
// De paarsrode bloemknop onderaan: schutbladen die over elkaar liggen.
export function bud() {
  const L=[], skin=tone([0,'#7d2a4d'],[.5,'#a33b5e'],[1,'#5b2350']); for (let k=0; k<5; k++) { const rows=[]; for (let i=0; i<=14; i++) { const u=i/14, r=(.27-.022*k)*Math.sin(Math.PI*(.12+.88*u)**.8)**.8+.004, ring=[]; for (let j=0; j<20; j++) { const q=j/20*tau, e=Math.max(0,Math.cos(q-k*2.2)); ring.push([Math.sin(q)*r*(1+.09*e),-u*(.98-.03*k)+.05*Math.cos(q-k*2.2)*(1-u),-Math.cos(q)*r*(1+.09*e)]); } rows.push(ring); } L.push([loft(rows,{ color:(x,y)=>skin(-y+.04*k).toArray() }),null,{ gloss:.35 }]); }
  return join(L);
}
// De steel, van de haak tot aan de knop; hij wordt dikker als er veel bananen aan hangen.
export function stalk(R,thin,wide=[0]) { const end=-(R*GAP+.25), rows=[], c=tone([-3,'#6f9a3a'],[0,'#86ad45'],[1,'#a3a659']), at=y=>{ const r=clamp(-y/GAP,0,wide.length-1), i=Math.floor(r); return mix(wide[i],wide[Math.min(wide.length-1,i+1)],r-i)*.92; }; for (let i=0; i<=48; i++) { const y=mix(1.12,end-.5,i/48), r=mix(.075,thin,smooth(end-.45,end+.05,y))+at(y)*smooth(.35,-.05,y)*smooth(end-.1,end+.4,y); rows.push(Array.from({ length:18 },(_,j)=>{ const q=j/18*tau; return [.03*Math.sin(y*1.3)+Math.sin(q)*r,y,-Math.cos(q)*r]; })); } return join([[loft(rows,{ color:(x,y)=>c(y).toArray() }),null,{ gloss:.15 }]]); }

/* ---------- planten ---------- */
// Een bananenblad: brede lob met middennerf, zijnerven en een paar scheuren langs de rand.
function leaf(seed,long,wide,droop) {
  const A=34, B=8, pos=[], col=[], idx=[], c=new THREE.Color(), rib=new THREE.Color('#c8dc7c'), old=new THREE.Color('#a08c3c'); let y=0, z=0;
  for (let i=0; i<=A; i++) { const u=i/A, a=1.15-2.35*droop*smooth(0,1.1,u); y+=Math.sin(a)*long/A; z+=Math.cos(a)*long/A;
    for (let j=0; j<=B; j++) { const v=j/B*2-1, s=Math.abs(v), w=wide*(.03+smooth(.02,.24,u)*(1-smooth(.5,1.02,u)**1.6)), side=Math.sign(v), cut=Math.max(0,noise(i*.6+(side+2)*31+seed*7,seed,1)-.62)*2.4*smooth(.35,1,s), fold=.34*s*w-.16*s*s*w+.03*Math.sin(i*1.9+side)*s;
      pos.push(v*w*(1-cut*.55),y+fold*Math.cos(a)-cut*.2,z-fold*Math.sin(a)+cut*.15*side); c.set('#3f8f3c').lerp(new THREE.Color('#8cc64c'),.6*noise(i*.35,s*3,seed)+.18*(i%2)*smooth(.08,.3,s)+.08); if (s<.05) c.copy(rib); if (s>.95||u>.985) c.lerp(old,.5); col.push(c.r,c.g,c.b);
      if (i<A&&j<B) { const p=i*(B+1)+j, q=p+B+1; idx.push(p,q,p+1,p+1,q,q+1); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const leaves=()=>[leaf(1,8.4,1.45,.92),leaf(2,7.6,1.35,1.08)];
export const trunk=()=>{ const rows=[], c=tone([0,'#8a7a4a'],[.4,'#93a657'],[1,'#7fae4a']); for (let i=0; i<=22; i++) { const u=i/22, r=mix(.62,.30,u)*(1+.05*(i%4===0)); rows.push(Array.from({ length:12 },(_,j)=>{ const q=j/12*tau; return [Math.sin(q)*r+.4*u*u,u*10,Math.cos(q)*r]; })); } return join([[loft(rows,{ color:(x,y)=>{ const k=.85+.3*noise(x*3,y*1.4,2); return c(y/10).toArray().map(v=>v*k); } }),null,{ gloss:.12 }]]); };

/* ---------- kade ---------- */
export const slabs=()=>paint(512,512,(x,w,h)=>{ x.fillStyle='#5f5650'; x.fillRect(0,0,w,h); for (let j=0; j<6; j++) { let X=-rnd(j)*60; for (let i=0; X<w; i++) { const W=62+50*rnd(i*7+j*3), v=rnd(i*5+j*11); for (const s of [0,w]) { x.fillStyle=`hsl(${28+14*v},${13+9*v}%,${60+13*rnd(i+j*17)}%)`; x.beginPath(); x.roundRect(X+2.5-(s?w:0),j*h/6+2.5,W-5,h/6-5,7); x.fill(); } for (let k=0; k<22; k++) { x.fillStyle=`rgba(60,45,40,${.05+.12*rnd(k+i)})`; x.fillRect(X+4+rnd(k*3+i)*(W-10),j*h/6+4+rnd(k*7+j)*(h/6-10),2.5,2.5); } X+=W; } } },true);
export const landing=slow(function* () {
  return yield* baking((g,{ box,disc,rod,ball,curve,group })=>{ const S=shine, W='#9a6a42', D='#7d5232';
    box(g,'#8d7f76',0,QUAY-.5,EDGE-.2,120,1.0,1.3,.12); box(g,'#665b58',0,QUAY-4,EDGE,120,7,.9); for (let i=-6; i<=6; i++) box(g,'#544a49',i*8+3,QUAY-2,EDGE-.52,.14,4,.1);
    for (const x of [-15,11.5]) { S(disc(g,'#3b3f4c',x,QUAY+.55,EDGE+1.2,.42,1.1,.34,20),.4); S(ball(g,'#3b3f4c',x,QUAY+1.15,EDGE+1.2,.56,.30,.56),.4); }
    // De laadkraan: een zware paal met een arm, een schoor en touw.
    const px=-5.6, pz=-1.6; S(box(g,W,px,QUAY+7.4,pz,.72,14.8,.72,.05),.15); box(g,D,px,QUAY+.35,pz,1.5,.7,1.5,.06); S(box(g,W,-1.9,4.35,pz+1.5,8.6,.62,.62,.05),.15).rotation.y=0; box(g,W,px,4.35,pz+.75,.7,.62,2.1,.05); { const b=rod(g,D,[px+.1,.6,pz+.8],[-2.4,4.1,pz+1.45],.22); S(b,.1); } for (const y of [4.35,.6]) for (const s of [-1,1]) S(disc(g,'#4a4e5c',px+s*.0,y,pz+.38+.0*s,.12,.12,.12,12),.6).rotation.x=Math.PI/2; for (const y of [QUAY+2.5,QUAY+8.5]) S(box(g,'#4a4e5c',px,y,pz,.80,.24,.80,.03),.5);
    for (let i=0; i<4; i++) { const r=new THREE.Mesh(new THREE.TorusGeometry(.33,.06,8,18),new THREE.MeshStandardMaterial({ color:'#d8c08a' })); r.position.set(-.27+i*.18,4.35,-.1); r.rotation.y=Math.PI/2; r.scale.set(1.25,1.25,1.5); g.add(r); }

    // Kistjes met een vulling van stro.
    const crate=(x,y,z,t=0,s=1)=>{ const q=group(g,x,y,z); q.rotation.y=t; q.scale.setScalar(s); for (let i=0; i<4; i++) for (const e of [-1,1]) { box(q,i%2?'#d3a467':'#c8975a',0,.22+i*.46,e*1.0,3.0,.38,.10); box(q,i%2?'#c8975a':'#d3a467',e*1.5,.22+i*.46,0,.10,.38,2.0); } for (const a of [-1,1]) for (const b of [-1,1]) box(q,'#b07f47',a*1.4,.95,b*.88,.18,1.9,.18); box(q,'#a57b48',0,.06,0,2.9,.1,1.9); box(q,'#e2c47c',0,1.55,0,2.8,.1,1.8); return q; };
    crate(6.4,QUAY,-3.4,-.18); crate(10.0,QUAY,-4.4,.14); crate(8.0,QUAY+1.9,-3.9,.05); crate(-10.6,QUAY,-4.6,.25); crate(6.9,QUAY,.9,.32,.9);
    curve(g,'#d8c08a',[[-3.2,QUAY+.09,-4.2],[-1.4,QUAY+.09,-5.2],[.6,QUAY+.09,-4.4],[-.4,QUAY+.09,-3.4],[-2.4,QUAY+.09,-3.9],[-1.6,QUAY+.16,-4.9],[.4,QUAY+.16,-4.6]],.10);
  });
});
export const crateSpots=[[6.4,QUAY+1.75,-3.4,-.18],[10.0,QUAY+1.75,-4.4,.14],[8.0,QUAY+3.65,-3.9,.05],[-10.6,QUAY+1.75,-4.6,.25],[6.9,QUAY+1.55,.9,.32]];
// Een houten katrol met een smeedijzeren haak: twee ovale wangen, daartussen het wiel waar het touw overheen loopt.
export const pulley=()=>{ const L=[], cheek=(z,d)=>{ const rows=[], c=tone([.2,'#7c4a28'],[.5,'#a5683a'],[.8,'#bd8049']); for (const [u,k] of [[-1,.90],[-.86,.97],[-.5,1],[.5,1],[.86,.97],[1,.90],[1,.6],[1,.05]]) rows.push(Array.from({ length:36 },(_,j)=>{ const q=j/36*tau; return [Math.sin(q)*.47*k,-Math.cos(q)*.80*k,z+u*d]; })); L.push([loft(rows,{ color:(x,y)=>c(noise(x*11+3,y*1.1,z)).toArray() }),null,{ gloss:.2 }]); };
  cheek(-.27,.09); cheek(.27,.09); L.push([bake((g,{ disc,box,curve })=>{ const S=shine, iron='#4a4f5e', w=S(disc(g,'#7a5a3c',0,.06,0,.52,.26,.52,32),.3); w.rotation.x=Math.PI/2; const bolt=S(disc(g,iron,0,.06,0,.12,.84,.12,6),.7); bolt.rotation.x=Math.PI/2; const plate=S(disc(g,iron,0,.06,.37,.19,.03,.19,24),.6); plate.rotation.x=Math.PI/2;
  S(box(g,iron,0,-.84,0,.30,.16,.66,.04),.6); S(curve(g,iron,[[0,-.86,0],[0,-1.06,0],[.23,-1.20,0],[.21,-1.47,0],[-.04,-1.56,0],[-.23,-1.44,0],[-.25,-1.30,0]],.075),.6); })]); return join(L); };
// Dik geslagen touw: het patroon loopt schuin om, de lengte bepaalt hoe vaak het zich herhaalt.
export const hemp=()=>paint(64,64,(x,w,h)=>{ x.fillStyle='#b8965c'; x.fillRect(0,0,w,h); for (let i=-1; i<3; i++) for (const [o,c,b] of [[0,'#8a6a3c',7],[13,'#e2c78e',9],[20,'#d3b577',4]]) { x.strokeStyle=c; x.lineWidth=b; x.beginPath(); x.moveTo(-8,i*32+o+4+8*.5); x.lineTo(72,i*32+o-32-8*.5+4); x.stroke(); } },true);
export const strand=(a,b,r)=>{ const A=new THREE.Vector3(...a), d=new THREE.Vector3(...b).sub(A), l=d.length(), g=new THREE.CylinderGeometry(r,r,l,14,1,true).translate(0,l/2,0), uv=g.attributes.uv; for (let i=0; i<uv.count; i++) uv.setXY(i,uv.getX(i)*2,uv.getY(i)*l/(r*6)); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())).translate(...a); };
export const rosette=()=>{ const L=[]; for (let k=0; k<2; k++) { const n=16; for (let i=0; i<n; i++) { const a=i/n*tau, g=new THREE.BoxGeometry(.13,.20,.03).translate(0,.26-.06*k,.03*k).rotateZ(a); L.push([g,k?(i%2?'#fff4e0':'#ffe2a8'):(i%2?'#2f6fd0':'#3f86ea')]); } } L.push([new THREE.CylinderGeometry(.14,.14,.05,24).rotateX(Math.PI/2).translate(0,0,.07),'#f2c14e',{ gloss:.7 }]); for (const s of [-1,1]) L.push([new THREE.BoxGeometry(.13,.55,.02).translate(s*.09,-.42,-.02).rotateZ(s*.14),'#2f6fd0']); return join(L); };
export const boat=()=>{ const S=(k,f,c,q)=>[loft(Array.from({ length:17 },(_,i)=>{ const u=i/8-1, w=(1.7*(1-Math.abs(u)**2.6)+.05)*k, up=.9*u*u; return f(u,w,up); }),{ color:()=>new THREE.Color(c).toArray() }),null,{ gloss:q }], shell=(a,b,o)=>(u,w,up)=>{ const L=[], R=[], I=[]; for (let j=0; j<=4; j++) { { const q=b*j/4; I.push([Math.max(0,w*Math.sin(q*Math.PI/2)**.7+o-.06),-.71+1.3*(1-Math.cos(q*Math.PI/2))+up*(.6+.4*q),u*(5.42+.5*q)]); } const q=a+(b-a)*j/4, x=w*Math.sin(q*Math.PI/2)**.7, y=-.75+1.3*(1-Math.cos(q*Math.PI/2))+up*(.6+.4*q); L.push([x+o,y,u*(5.5+.5*q)]); R.push([-x-o,y,u*(5.5+.5*q)]); } return [...L,...I.map(([x,y,z])=>[x,y,z]).reverse(),...I.map(([x,y,z])=>[-x,y,z]),...R.slice().reverse()]; };
  return join([S(1,shell(0,.62,0),'#e24a37',.3),S(1,shell(.62,.86,.015),'#fff3dc',.3),S(1,shell(.86,1,.04),'#2473bd',.35),S(.93,shell(0,.86,-.03),'#c98f55',.1),[bake((g,{ box,rod })=>{ for (const z of [-2.6,.2,2.6]) box(g,'#d8a567',0,.12,z,2.5,.12,.6); rod(g,'#a97242',[.3,.3,-3],[.9,.55,3.0],.07); })]]); };

/* ---------- het eiland en de baai ---------- */
export const island=slow(function* () {
  const A=150, B=30, pos=[], col=[], idx=[], c=new THREE.Color(), G=['#6da34f','#86b85a','#4f8a45','#a3a75c'].map(v=>new THREE.Color(v)), rock=new THREE.Color('#8a6a64'), far=new THREE.Color('#9fc6df'), H=(x,z)=>{ const e=smooth(0,.35,z)*smooth(1.02,.75,z); return e*(34*Math.exp(-(((x-52)/46)**2))+22*Math.exp(-(((x+66)/40)**2))+13*Math.exp(-(((x-128)/40)**2))+15*Math.exp(-(((x+140)/50)**2))+9*(noise(x*.045+3,z*3,1)-.35)+3.5*(noise(x*.16,z*9,4)-.5)); };
  for (let j=0; j<=B; j++) { for (let i=0; i<=A; i++) { const x=(i/A-.5)*420, z=j/B, h=Math.max(-1.5,H(x,z)-1.2), step=Math.sin(h*2.6), slope=Math.abs(H(x+2,z)-H(x-2,z))/4; pos.push(x,SEA+h,-130-z*70); c.copy(G[0]).lerp(G[1],noise(x*.09,h*.6,2)).lerp(G[2],.5*noise(x*.2,z*12,7)).lerp(G[3],.35*smooth(0,.8,step)*smooth(24,8,h)).lerp(rock,smooth(.55,.95,slope+.3*noise(x*.2,h*.3,9))*.8+.6*smooth(22,32,h)); if (h<.5) c.set('#efdcae'); c.lerp(far,.26+.12*z); col.push(c.r,c.g,c.b); } if (j%6===0) yield; }
  for (let j=0; j<B; j++) for (let i=0; i<A; i++) { const p=j*(A+1)+i, q=p+A+1; idx.push(p,p+1,q,p+1,q+1,q); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); yield;
  const L=[[g,null]], put=(x,z,w,h,d,wall,roof)=>{ const y=SEA+H(x,z)-1.4; L.push([new THREE.BoxGeometry(w,h,d).translate(x,y+h/2,-130-z*70),wall]); const r=new THREE.CylinderGeometry(.02,w*.74,h*.38,4,1).rotateY(Math.PI/4).scale(1,1,d/w).translate(x,y+h*1.17,-130-z*70); L.push([r,roof]); };
  for (let i=0; i<64; i++) { const k=i%2?1:-1, x=k>0?26+58*rnd(i*3):-88+46*rnd(i*3), z=.10+.24*rnd(i*7+1), s=1.5+1.3*rnd(i+5); { const w=s*1.25, h=s*(1+.5*rnd(i+8)), y=SEA+H(x,z)-1.4, Z=-130-z*70+s*.56; for (const e of [-1,1]) L.push([new THREE.BoxGeometry(w*.17,h*.30,.05).translate(x+e*w*.23,y+h*.58,Z),'#5d7f96']); } put(x,z,s*1.25,s*(1+.5*rnd(i+8)),s*1.1,['#fff6e6','#ffe9c4','#ffd9bd','#dfeefa'][i%4],['#d9764f','#c9613f','#e08a5a'][i%3]); }
  for (let i=0; i<420; i++) { const x=-120+260*rnd(i*3+1), z=.05+.5*rnd(i*7+2), h=H(x,z); if (h<2||noise(x*.07,z*5,6)<.42) continue; const s=.8+1.5*rnd(i*5); L.push([new THREE.IcosahedronGeometry(s,1).scale(1.15,.85,1).translate(x,SEA+h-1.2+s*.4,-130-z*70),['#4d8d47','#5f9f4c','#3f7f49'][i%3]]); }
  { const x=44, z=.2, y=SEA+H(x,z)-1.4, Z=-130-z*70; L.push([new THREE.BoxGeometry(2.4,9,2.4).translate(x,y+4.5,Z+2),'#fff6e6'],[new THREE.ConeGeometry(1.9,2.6,4).rotateY(Math.PI/4).translate(x,y+10.2,Z+2),'#d9764f']); }
  return join(L);
});
export const SKY=HEX+`uniform float uT,uUp; uniform sampler2D uGrit; float h2(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  vec3 heaven(vec3 d){ float y=d.y, az=atan(d.x,-d.z); vec3 c=mix(hex(196.,232.,244.),hex(92.,182.,232.),smoothstep(-.02,.20,y)); c=mix(c,hex(34.,120.,208.),smoothstep(.14,.75,y)); float k=texture2D(uGrit,vec2(az*.30+uT*.0012,y*1.05+.05)).r*.62+texture2D(uGrit,vec2(az*1.0+uT*.002,y*2.7)).g*.38, m=smoothstep(.50,.62,k)*smoothstep(.0,.06,y)*smoothstep(.62,.25,y); c=mix(c,mix(hex(214.,226.,240.),vec3(1.),smoothstep(.52,.68,k)),m*.92*(1.-uUp));
    vec3 s=mix(hex(74.,150.,222.),hex(24.,50.,124.),smoothstep(-.5,.6,y)); vec2 q=vec2(az*24.,asin(clamp(y,-1.,1.))*24.), f=floor(q); float r=h2(f); s+=step(.70,r)*smoothstep(.10+.05*h2(f+1.),.02,length(fract(q)-vec2(.3+.4*h2(f+7.),.3+.4*h2(f+3.))))*.9; return mix(c,s,uUp); }\n`;
export const bay=uniforms=>new THREE.ShaderMaterial({ uniforms,vertexShader:'varying vec3 p; void main(){ vec4 w=modelMatrix*vec4(position,1.); p=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',fragmentShader:HEX+`varying vec3 p; uniform float uT; uniform sampler2D uRip,uGrit; void main(){ float d=length(cameraPosition-p); vec3 e=normalize(cameraPosition-p); vec2 a=texture2D(uRip,p.xz*.045+vec2(uT*.010,uT*.006)).rg-.5, b=texture2D(uRip,p.xz*vec2(.017,.012)-vec2(uT*.004,-uT*.003)).rg-.5; vec3 n=normalize(vec3((a+b*1.3)*.62*smoothstep(260.,20.,d)+b*.12,1.)).xzy; float f=pow(1.-max(0.,dot(e,n)),4.), z=smoothstep(-20.,-120.,p.z+18.*(texture2D(uGrit,p.xz*.006).r-.5));
    vec3 c=mix(hex(46.,206.,196.),hex(14.,116.,176.),z); c=mix(c,hex(120.,236.,214.),.45*smoothstep(.52,.72,texture2D(uGrit,p.xz*.012).g)*(1.-z)); c=mix(c,hex(168.,220.,240.),f*.62); vec3 h=normalize(e+normalize(vec3(-.45,.62,.34))); c+=vec3(1.,.96,.82)*pow(max(0.,dot(n,h)),420.)*1.6; c=mix(c,hex(196.,232.,244.),smoothstep(130.,520.,d)*.92); gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` });
