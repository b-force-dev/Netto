/* De kamer van een studente vormgeving, een avond in 1971: een eiken tekentafel onder een oranje lamp, schetsen op het bord en de stad achter het raam.
   Maten in centimeters; het tafelblad ligt op y=0. */
import * as THREE from 'three';
import { join, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { HEX, grit } from './optics.js';
import { paint } from './viewpoint.js';
import { THICK, coinShape } from './pizzeria.js';

export const FLOOR=-74, WALL=-210, DESK=[86,-42,44]; // halve breedte, achterkant, voorkant
export const HEAD=V(-23,36,1); // de kap van de lamp
/* Wat glimmend metaal om zich heen ziet: de lamp boven, blauw van het raam rechtsachter, en verder een donkere kamer. */
export const GLEAM=`vec3 gleam(vec3 r){ vec3 e=mix(vec3(.16,.09,.05),vec3(.24,.20,.24),smoothstep(-.4,.8,r.y)); e+=vec3(2.3,1.75,1.10)*smoothstep(.80,.97,dot(r,normalize(vec3(-.42,.86,.10)))); e+=vec3(.95,.70,.42)*pow(max(dot(r,normalize(vec3(-.5,.45,.75))),0.),4.);
  e+=vec3(.35,.55,1.15)*smoothstep(.55,.92,dot(r,normalize(vec3(.80,.30,-.45)))); e+=vec3(.55,.36,.18)*smoothstep(-.25,-.75,r.y); return e; }\n`;

// Een materiaal met ruis; glsl past diffuseColor.rgb aan, vP is de plek in de kamer.
function rough(key,glsl,options={}) {
  const m=new THREE.MeshStandardMaterial({ roughness:.85,...options });
  m.onBeforeCompile=s=>{ s.uniforms.uGrit={ value:grit() }; s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=`uniform sampler2D uGrit; varying vec3 vP; ${HEX}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${glsl} }`); };
  m.customProgramCacheKey=()=>'tekenkamer'+key; return m;
}
const OAK=`float row=floor(vP.z/14.3+30.), y=fract(vP.z/14.3+30.), s=fract(sin(row*12.9)*438.5), e=fwidth(vP.z/14.3); vec2 q=vec2(vP.x*.0034+s*3.,vP.z*.045+vP.y*.05); float a=texture2D(uGrit,q+vec2(0.,.12*texture2D(uGrit,q*vec2(2.,.4)).g)).r, b=texture2D(uGrit,q*vec2(4.,7.)).a, r=sin((a*8.+vP.z*.08+s*7.)*5.)*.5+.5;
  vec3 c=mix(hex(104.,60.,34.),hex(176.,112.,64.),a*.7+.3*r)*(.80+.28*s)*(.84+.3*b); c*=1.-.6*smoothstep(.018+e,.004,min(y,1.-y))*step(-.5,vP.y); diffuseColor.rgb=c;`;
const FLOORING=`float w=17., row=floor(vP.x/w), y=fract(vP.x/w), s=fract(sin(row*17.3)*431.7), k=fract(vP.z/150.+s*5.), e=fwidth(vP.x/w); vec2 q=vec2(vP.z*.0022+s*3.+floor(vP.z/150.+s*5.)*.37,vP.x*.03); float a=texture2D(uGrit,q).r, b=texture2D(uGrit,q*vec2(4.,8.)).a;
  vec3 c=mix(hex(74.,42.,30.),hex(136.,82.,52.),a)*(.72+.5*s)*(.82+.3*b); c*=1.-.65*smoothstep(.03+e,.008,min(y,1.-y))*smoothstep(e*2.4,.0,e*2.-.04); c*=1.-.6*smoothstep(.012,.004,min(k,1.-k)); diffuseColor.rgb=c;`;
// Grote gekleurde bogen op de muur, zoals dat toen hoorde.
const MURAL=`vec2 p=vP.xy-vec2(-330.,30.); float r=length(p), k=(r-200.)/52., i=floor(k), f=fract(k), e=fwidth(k); vec3 wall=hex(206.,176.,136.); vec3 c=wall; vec3 band[5]; band[0]=hex(120.,54.,34.); band[1]=hex(196.,84.,38.); band[2]=hex(226.,138.,44.); band[3]=hex(236.,186.,92.); band[4]=hex(74.,104.,104.);
  if (i>=0.&&i<5.) { vec3 b=i<1.?band[0]:i<2.?band[1]:i<3.?band[2]:i<4.?band[3]:band[4]; c=mix(wall,b,smoothstep(0.,e*1.5+.01,f-.05)*smoothstep(0.,e*1.5+.01,.95-f)); } float n=texture2D(uGrit,vP.xy*.006).r, m=texture2D(uGrit,vP.xy*.031).g; c*=.80+.22*n+.14*m; diffuseColor.rgb=c*.86;`;

/* ---------- papier ---------- */
// Ideeën voor een merk, bijna allemaal doorgestreept, met een nette tekening van de schoen ernaast.
function ideas() {
  return paint(1024,704,(x,W,H)=>{
    x.fillStyle='#f3e8cf'; x.fillRect(0,0,W,H); for (let i=0; i<260; i++) { x.fillStyle=`rgba(${rnd(i)>.5?'150,110,60':'255,252,240'},${.03+.05*rnd(i+4)})`; x.beginPath(); x.ellipse(rnd(i*3)*W,rnd(i*7)*H,20+90*rnd(i*5),14+50*rnd(i*9),rnd(i)*3,0,tau); x.fill(); }
    x.strokeStyle='rgba(90,130,160,.20)'; x.lineWidth=1.2; for (let i=32; i<W; i+=32) { x.beginPath(); x.moveTo(i,0); x.lineTo(i,H); x.stroke(); } for (let i=32; i<H; i+=32) { x.beginPath(); x.moveTo(0,i); x.lineTo(W,i); x.stroke(); }
    x.lineCap=x.lineJoin='round'; const ink='#2a2c44', at=(X,Y,s,f)=>{ x.save(); x.translate(X,Y); x.scale(s,s); f(); x.restore(); }, line=(pts,close)=>{ x.beginPath(); x.moveTo(...pts[0]); for (let i=1; i<pts.length; i++) x.lineTo(...pts[i]); if (close) x.closePath(); };
    const D=[
      ()=>{ x.beginPath(); for (let i=0; i<120; i++) { const a=i*.17, r=4+i*.42; x.lineTo(Math.cos(a)*r,Math.sin(a)*r); } x.stroke(); },                                                                      // spiraal
      ()=>{ line(Array.from({ length:10 },(_,i)=>{ const a=-Math.PI/2+i*Math.PI/5, r=i%2?22:52; return [Math.cos(a)*r,Math.sin(a)*r]; }),true); x.fill(); },                                             // ster
      ()=>{ x.beginPath(); x.arc(0,0,24,0,tau); x.fill(); for (let i=0; i<10; i++) { const a=i/10*tau; line([[Math.cos(a)*34,Math.sin(a)*34],[Math.cos(a)*52,Math.sin(a)*52]]); x.stroke(); } },               // zon
      ()=>{ x.beginPath(); x.arc(-4,-8,30,0,tau); x.stroke(); x.beginPath(); x.arc(-4,-8,16,.4,tau); x.stroke(); x.beginPath(); x.moveTo(-46,26); x.lineTo(34,26); x.quadraticCurveTo(52,22,48,-4); x.stroke(); line([[46,-4],[38,-24]]); x.stroke(); line([[50,-4],[56,-24]]); x.stroke(); }, // slak
      ()=>{ x.beginPath(); x.moveTo(0,-54); x.bezierCurveTo(10,-22,44,-6,32,28); x.bezierCurveTo(22,54,-24,54,-32,26); x.bezierCurveTo(-38,4,-16,-4,-14,-24); x.bezierCurveTo(-6,-14,-2,-34,0,-54); x.fill(); },  // vlam
      ()=>{ line([[-52,34],[-14,-34],[4,-4],[18,-24],[52,34]],true); x.stroke(); line([[-26,-12],[-14,-34],[-4,-16]]); x.stroke(); },                                                                          // bergen
      ()=>{ x.beginPath(); x.ellipse(0,14,18,30,.1,0,tau); x.fill(); for (let i=0; i<5; i++) { x.beginPath(); x.arc(-20+i*10,-28-7*Math.sin(i*.8+.4),6.5-i*.7,0,tau); x.fill(); } },                               // voetafdruk
      ()=>{ x.beginPath(); x.moveTo(-40,22); x.bezierCurveTo(-62,2,-34,-20,-22,-10); x.bezierCurveTo(-16,-40,24,-36,24,-10); x.bezierCurveTo(48,-20,60,16,38,22); x.closePath(); x.stroke(); },                    // wolk
    ];
    D.forEach((f,i)=>{ const X=600+(i%4)*112, Y=300+(i>>2)*140; x.strokeStyle=x.fillStyle=i%3===1?'#a8452c':ink; x.lineWidth=6; at(X,Y,.86,()=>{ x.rotate((rnd(i)-.5)*.3); f(); }); });
    // Doorgestreept met rood krijt.
    x.strokeStyle='rgba(205,52,36,.85)'; x.lineWidth=7; [0,1,2,3,4,6,7].forEach(i=>{ const X=600+(i%4)*112, Y=300+(i>>2)*140; for (const k of [-1,1]) { x.beginPath(); x.moveTo(X-46*k,Y-44+6*rnd(i+k)); x.quadraticCurveTo(X+6,Y+5*k,X+46*k,Y+44); x.stroke(); } });
    // De schoen in potlood.
    x.strokeStyle='rgba(38,42,66,.92)'; x.lineWidth=5; at(268,395,1,()=>{
      x.beginPath(); x.moveTo(-206,70); x.lineTo(-206,40); x.bezierCurveTo(-214,-10,-196,-60,-204,-108); x.bezierCurveTo(-180,-96,-150,-74,-108,-80); x.bezierCurveTo(-84,-84,-70,-104,-56,-128); x.bezierCurveTo(0,-84,60,-44,112,-26); x.bezierCurveTo(176,-10,212,12,214,46); x.bezierCurveTo(214,64,206,72,190,72); x.closePath(); x.stroke();
      x.lineWidth=3.5; line([[-206,42],[206,42]]); x.stroke(); line([[-204,58],[210,58]]); x.stroke(); for (let i=0; i<6; i++) { line([[-34+i*24,-100+i*13],[-52+i*24,-72+i*13]]); x.stroke(); } x.beginPath(); x.moveTo(-150,-72); x.quadraticCurveTo(-140,-10,-112,42); x.stroke(); x.beginPath(); x.moveTo(124,-22); x.quadraticCurveTo(112,10,130,42); x.stroke();
      x.lineWidth=2; x.strokeStyle='rgba(60,64,90,.45)'; for (let i=0; i<26; i++) { line([[-196+i*7,34],[-184+i*7,8-8*rnd(i)]]); x.stroke(); }
      x.setLineDash([10,9]); x.lineWidth=4; x.strokeStyle='rgba(205,52,36,.9)'; x.beginPath(); x.ellipse(-4,4,62,30,-.10,0,tau); x.stroke(); x.setLineDash([]); // hier moet het komen
      x.lineWidth=2.2; x.strokeStyle='rgba(60,64,90,.55)'; line([[-206,112],[214,112]]); x.stroke(); for (const q of [-206,214]) { line([[q,98],[q,126]]); x.stroke(); } });
    x.strokeStyle='rgba(38,42,66,.5)'; x.lineWidth=3; for (let r=0; r<3; r++) { let p=560; x.beginPath(); x.moveTo(p,560+r*36); while (p<940-r*90) { p+=6; x.lineTo(p,560+r*36+5*Math.sin(p*.33+r)*Math.sin(p*.07+r*2)); } x.stroke(); }
  });
}
// Een vel op tafel met een opkrullende hoek.
function leaf(w,d,curl=1) {
  const g=new THREE.PlaneGeometry(w,d,24,18).rotateX(-Math.PI/2), P=g.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i)/w*2, z=P.getZ(i)/d*2; P.setY(i,.05+curl*(2.6*Math.max(0,x+z-1.55)**1.6+1.4*Math.max(0,-x+z-1.6)**1.6)); } g.computeVertexNormals(); return g;
}
const crumple=(r,s)=>{ const g=new THREE.IcosahedronGeometry(r,3), P=g.attributes.position, v=V(); for (let i=0; i<P.count; i++) { v.fromBufferAttribute(P,i); const n=noise(v.x*.9+s,v.y*.9,v.z*.9), k=.72+.42*Math.abs(n-.5)*2+.20*noise(v.x*2.1,v.y*2.1+s,v.z*2.1); v.multiplyScalar(k); P.setXYZ(i,v.x,v.y,v.z); } g.computeVertexNormals(); return g; };

/* ---------- lamp ---------- */
const lamp=()=>bake((g,{ lathe,rod,disc,ball,group,ring })=>{
  const E='#e2622a', S='#c9ccd2', a=[-50,3,-22], b=[-62,31,-22], c=[-33,46,-6]; shine(lathe(group(g,a[0],0,a[2]),E,[[0,0],[10.5,0],[10.8,.6],[10.4,1.5],[4,3.0],[2.2,3.6],[2.0,5.2],[0,5.2]],40),.8);
  const beam=(p,q)=>{ for (const s of [-1,1]) shine(rod(g,S,[p[0],p[1],p[2]+s*1.0],[q[0],q[1],q[2]+s*1.0],.42),.9); }; beam([a[0],5,a[2]],b); beam(b,c); for (const p of [[a[0],5,a[2]],b,c]) { const k=shine(disc(g,'#2b2b30',...p,1.5,4.0),.5); k.rotation.x=Math.PI/2; }
  for (const [p,q] of [[[a[0]+1.4,8,a[2]],[b[0]+4.4,27,b[2]]],[[b[0]+3.6,37,b[2]+1],[-46,40.5,-13]]]) { const n=15; for (let i=0; i<n; i++) { const t=i/n, o=ring(g,'#9da1aa',p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t,.72,.14); o.lookAt(...q); } }
  rod(g,'#2b2b30',c,[HEAD.x-3.2,HEAD.y+7.4,HEAD.z-1.4],1.0); ball(g,'#2b2b30',HEAD.x-3.0,HEAD.y+7.8,HEAD.z-1.4,1.5);
});
export const AIM=V(4,2,2);
function shade() { // kap: open kant op nul, richting -y
  const out=new THREE.LatheGeometry([[9.6,0],[9.9,.25],[9.5,1.6],[8.2,4.4],[5.8,7.2],[3.6,8.8],[3.3,11.8],[2.2,12.8],[0,12.8]].map(p=>new THREE.Vector2(...p)).reverse(),44), inn=new THREE.LatheGeometry([[9.5,.1],[9.1,1.6],[7.8,4.3],[5.4,7.0],[0,8.4]].map(p=>new THREE.Vector2(...p)),44); return { out,inn };
}

/* ---------- geld ---------- */
// Een zilveren dollar met een ster en een dollarteken; het reliëf komt uit hetzelfde plaatje.
export function silver() {
  const face=height=>paint(256,256,(x,n)=>{ const h=n/2, [bg,dish,hi,low]=height?['#ddd','#666','#eee','#444']:['#e4e2de','#c4c2c0','#fbfaf6','#7d7b80']; x.fillStyle=bg; x.fillRect(0,0,n,n); x.fillStyle=dish; x.beginPath(); x.arc(h,h,n*.42,0,tau); x.fill(); x.fillStyle=hi; for (let i=0; i<26; i++) { const a=i/26*tau; x.beginPath(); x.arc(h+Math.sin(a)*n*.375,h+Math.cos(a)*n*.375,n*.013,0,tau); x.fill(); }
    x.font=`bold ${n*.62}px Georgia, serif`; x.textAlign='center'; x.textBaseline='middle'; if (!height) { x.fillStyle=low; x.fillText('$',h+3,h+n*.035+4); } x.fillStyle=hi; x.fillText('$',h,h+n*.035); },{ color:!height });
  const m=new THREE.MeshStandardMaterial({ map:face(false),bumpMap:face(true),bumpScale:2,roughness:.42 }); m.onBeforeCompile=s=>{ s.fragmentShader=GLEAM+s.fragmentShader.replace('#include <emissivemap_fragment>','{ vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix); totalEmissiveRadiance+=gleam(r)*(.25+.75*diffuseColor.r)*.66; } diffuseColor.rgb*=.50;'); }; m.customProgramCacheKey=()=>'zilver'; return m;
}
export const coin=()=>coinShape(28,true), HIGH=THICK;
// Een bundel van honderd biljetten met een bandje. Boven een eigen ontwerp, opzij de randen van het papier.
export const NOTE=[15.6,1.1,6.6];
export function bundle() {
  const art=paint(512,512,(x)=>{ const W=512, H=216; x.fillStyle='#bfcf9e'; x.fillRect(0,0,W,512); x.fillStyle='#4e7a4c'; x.fillRect(0,0,W,H); x.fillStyle='#c6d6a8'; x.fillRect(12,12,W-24,H-24); x.strokeStyle='#4e7a4c'; x.lineWidth=3; for (let i=0; i<46; i++) { const a=22+i*10.4; for (const y of [22,H-22]) { x.beginPath(); x.arc(a,y,7,0,tau); x.stroke(); } } for (let i=0; i<17; i++) for (const X of [22,W-22]) { x.beginPath(); x.arc(X,30+i*10,7,0,tau); x.stroke(); }
      x.lineWidth=1.6; for (let i=0; i<20; i++) { x.beginPath(); x.ellipse(W/2,H/2,168-i*5,70-i*1.6,0,0,tau); x.stroke(); } x.fillStyle='#d8e2bd'; x.beginPath(); x.ellipse(W/2,H/2,56,66,0,0,tau); x.fill(); x.lineWidth=5; x.stroke(); x.fillStyle='#3f6b42'; x.font='bold 104px Georgia, serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('$',W/2,H/2+6); x.font='bold 46px Georgia, serif'; for (const [a,b] of [[56,54],[W-56,54],[56,H-52],[W-56,H-52]]) x.fillText('1',a,b);
      for (let i=0; i<900; i++) { const y=H+4+rnd(i)*292; x.fillStyle=`rgba(${rnd(i+3)>.5?'70,100,60':'240,246,220'},${.12+.30*rnd(i+5)})`; x.fillRect(0,y,W,1.4); }
      x.fillStyle='#e6b347'; x.fillRect(118,0,40,H); x.fillRect(118,H,40,296); x.fillStyle='rgba(120,70,10,.35)'; x.fillRect(118,0,3,512); x.fillRect(155,0,3,512); });
  const g=new THREE.BoxGeometry(...NOTE), U=g.attributes.uv, box=(f,u0,v0,u1,v1)=>{ for (let i=0; i<4; i++) { const k=f*4+i; U.setXY(k,u0+(u1-u0)*U.getX(k),v0+(v1-v0)*U.getY(k)); } }, c=216/512; box(0,.42,.02,.98,.54); box(1,.42,.02,.98,.54); box(2,0,1-c,1,1); box(3,0,1-c,1,1); box(4,0,.02,1,.54); box(5,0,.02,1,.54);
  return { geo:g,mat:new THREE.MeshStandardMaterial({ map:art,roughness:.88 }) };
}

/* ---------- alles bij elkaar ---------- */
let shapes;
export function studio(root,uTime) {
  shapes??={ ideas:ideas(),lamp:lamp(),shade:shade() }; const g=new THREE.Group(), desk=new THREE.Group(); root.add(g); g.add(desk);
  const put=(parent,geo,m,cast=true)=>{ const o=new THREE.Mesh(geo,m); o.castShadow=cast; o.receiveShadow=true; parent.add(o); return o; }, [WX,Z0,Z1]=DESK;
  put(g,new THREE.PlaneGeometry(2600,2400).rotateX(-Math.PI/2).translate(0,FLOOR,WALL+1200),rough('vloer',FLOORING,{ roughness:.62 }),false);
  put(g,new THREE.PlaneGeometry(2600,1400).translate(0,FLOOR+700,WALL),rough('muur',MURAL),false);
  const oak=rough('eik',OAK,{ roughness:.55 }); put(desk,new THREE.BoxGeometry(WX*2,4.4,Z1-Z0).translate(0,-2.2,(Z0+Z1)/2),oak);
  put(desk,join([...[-1,1].flatMap(x=>[-1,1].map(z=>[new THREE.BoxGeometry(6,70,6).translate(x*(WX-7),-39,1+z*34),'#6a3f24'])),...[-1,1].map(x=>[new THREE.BoxGeometry(4,9,66).translate(x*(WX-7),-9,1),'#5b351d']),[new THREE.BoxGeometry(WX*2-16,9,3).translate(0,-9,36),'#6a3f24']]),matte({ roughness:.7 }));
  // Het tekenbord leunt achter de schoen; daarop het vel met ideeën.
  const board=new THREE.Group(); board.position.set(9,0,-20); board.rotation.set(-.42,-.05,0,'YXZ'); desk.add(board);
  put(board,join([[new THREE.BoxGeometry(100,68,2.2).translate(0,34.6,-1.2),'#b98a58'],...[-1,1].map(s=>[new THREE.BoxGeometry(3,68.4,2.6).translate(s*50.6,34.6,-1.2),'#8a5c34']),[new THREE.BoxGeometry(100,2.2,4.6).translate(0,1.1,.6),'#8a5c34'],[new THREE.BoxGeometry(6,66,10).rotateX(.42).translate(-34,30,-22),'#7a4f2c'],[new THREE.BoxGeometry(6,66,10).rotateX(.42).translate(34,30,-22),'#7a4f2c']]),matte({ roughness:.75 }));
  const page=put(board,new THREE.PlaneGeometry(84,57.75,1,1).translate(-1,35.5,.12),new THREE.MeshStandardMaterial({ map:shapes.ideas,roughness:.92 }),false); page.rotation.z=.012;
  put(board,join([[-41.5,63],[40,62.4],[-42,8.2],[39.6,7.6]].map(([x,y],i)=>[new THREE.PlaneGeometry(6.4,2.4).rotateZ((i%2?1:-1)*.75).translate(x,y,.2),'#d9c48e'])),matte({ roughness:.6 }),false);
  // Vellen onder de schoen.
  const white=new THREE.MeshStandardMaterial({ color:'#cfc3aa',roughness:.92,side:2 }), cream=new THREE.MeshStandardMaterial({ color:'#b9a681',roughness:.92,side:2 }); const under=put(desk,leaf(62,40,.5),cream,false); under.position.set(5,.02,7); under.rotation.y=-.17; const sheet=put(desk,leaf(56,37),white,false); sheet.position.set(0,.10,5); sheet.rotation.y=.07;
  // Spullen: potloden in een beker, een paar losse, een inktpotje en proppen.
  const things=put(desk,join([[bake((g,{ lathe,rod,disc,group,box })=>{ const mug=group(g,43,0,-9); shine(lathe(mug,'#3d7f86',[[0,.2],[4.2,0],[4.6,.5],[4.6,10.2],[4.3,10.6],[4.0,10.2],[4.0,1],[0,1]],30),.7); shine(lathe(mug,'#ecdcb6',[[4.63,5.4],[4.68,5.5],[4.68,8.0],[4.63,8.1]],30),.6); const tone=['#d8452c','#e9ae33','#2f62b8','#3b8a55','#e07a2a','#7b4a9a','#1f2233'];
      const pencil=(p,q,c)=>{ const a=V(...p), d=V(...q).sub(a), at=k=>a.clone().addScaledVector(d,k).toArray(); rod(g,c,at(0),at(.86),.42); const m=disc(g,'#e7c795',0,0,0,.42,1,.13,8), t=disc(g,c,0,0,0,.14,.5,.03,8), L=d.length(), n=d.clone().normalize(); for (const [o,k,len] of [[m,.92,.12*L],[t,.99,.5]]) { o.position.set(...at(k)); o.scale.y=len; o.quaternion.setFromUnitVectors(V(0,1,0),n); } };
      for (let i=0; i<7; i++) { const a=i*.9+.3; pencil([43+Math.sin(a)*1.6,1.4,-9+Math.cos(a)*1.6],[43+Math.sin(a)*(4.6+rnd(i)),19+4*rnd(i+2),-9+Math.cos(a)*(3.8+rnd(i))],tone[i]); }
      pencil([19,.45,23],[35,.45,18.4],'#e07a2a'); pencil([22,.45,25.4],[38.5,.45,23.6],'#2f62b8'); pencil([-25,.45,23.8],[-39,.45,18.6],'#d8452c');
      const pot=group(g,-32,0,-6); shine(lathe(pot,'#141a34',[[0,0],[3.4,0],[3.7,.6],[3.7,4.2],[2.2,5.4],[2.0,6.6],[2.3,6.8],[2.3,7.2],[0,7.2]],26),1); const er=box(g,'#d98a86',-28.5,.8,15.5,4.4,1.6,2.4,.4); er.rotation.y=.5; })],[crumple(4.0,2).translate(-41,2.9,6),'#f0e5cc'],[crumple(3.1,9).translate(-48,2.2,17),'#eadcbd'],[crumple(3.6,5).translate(64,2.6,14),'#f3e9d2']]),matte({ roughness:.7 }));
  // Lamp met een warme kap; het licht zelf staat in de scène.
  const steel=put(desk,shapes.lamp,matte({ roughness:.5 })), cap=new THREE.Group(); cap.position.copy(HEAD); cap.quaternion.setFromUnitVectors(V(0,-1,0),AIM.clone().sub(HEAD).normalize()); desk.add(cap);
  const cone=put(cap,shapes.shade.out,new THREE.MeshStandardMaterial({ color:'#e2622a',roughness:.35,emissive:'#7a2206',emissiveIntensity:.55 }),false); put(cap,shapes.shade.inn,new THREE.MeshBasicMaterial({ color:'#ffe2a6',side:2 }),false); const bulb=put(cap,new THREE.SphereGeometry(3.4,20,14).translate(0,2.6,0),new THREE.MeshBasicMaterial({ color:'#fffbe8' }),false);
  const halo=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ uTime },vertexShader:'varying vec2 q; void main(){ q=uv*2.-1.; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*96.; p.z+=12.; gl_Position=projectionMatrix*p; }',fragmentShader:'varying vec2 q; void main(){ float r=max(0.,1.-length(q)); gl_FragColor=vec4(vec3(1.,.60,.24)*(pow(r,3.2)*.46+pow(r,9.)*.35),1.); }' })); halo.position.set(0,1,0); halo.renderOrder=8; halo.frustumCulled=false; cap.add(halo);

  // Een groot stalen raam met de stad in de avond.
  const X=215, Y=180, w=280, h=420, pane=put(g,new THREE.PlaneGeometry(w,h).translate(X,Y,WALL+1),new THREE.ShaderMaterial({ uniforms:{ uGrit:{ value:grit() },uTime },vertexShader:'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform sampler2D uGrit; uniform float uTime; varying vec2 q; ${HEX} float h1(float n){ return fract(sin(n*91.7)*4375.85); } void main(){ vec2 p=q*vec2(${w}.,${h}.); vec3 c=mix(hex(236.,128.,96.),hex(96.,86.,170.),smoothstep(.10,.55,q.y)); c=mix(c,hex(26.,38.,104.),smoothstep(.45,1.,q.y)); c+=hex(255.,190.,160.)*.10*smoothstep(.5,.75,texture2D(uGrit,q*vec2(.6,1.4)).r)*smoothstep(.2,.5,q.y);
      for (int l=0; l<2; l++) { float s=l==0?17.:27., k=floor(p.x/s+float(l)*3.3), top=(l==0?88.:52.)+(l==0?62.:44.)*h1(k+float(l)*31.); vec3 b=l==0?hex(66.,56.,112.):hex(34.,30.,72.); float in1=smoothstep(top+1.2,top-1.2,p.y); c=mix(c,b,in1); vec2 g=p/vec2(l==0?4.2:5.4,l==0?6.4:8.2), id=floor(g), f=abs(fract(g)-.5); c+=in1*hex(255.,186.,104.)*.72*step(.70,h1(id.x*3.1+id.y*7.7+float(l)*5.))*step(p.y,top-6.)*smoothstep(.36,.26,f.x)*smoothstep(.36,.26,f.y); }
      gl_FragColor=vec4(c*.92,1.);\n#include <colorspace_fragment>\n}` }),false); pane.receiveShadow=false;
  const bars=[]; for (let i=0; i<=5; i++) bars.push([new THREE.BoxGeometry(i%5?2.6:7,h+7,6).translate(X-w/2+w*i/5,Y,WALL+3),'#2c2a30']); for (let i=0; i<=7; i++) bars.push([new THREE.BoxGeometry(w+7,i%7?2.6:7,6).translate(X,Y-h/2+h*i/7,WALL+3),'#2c2a30']); bars.push([new THREE.BoxGeometry(w+24,5,20).translate(X,Y-h/2-5,WALL+10),'#a98a62'],[new THREE.BoxGeometry(2600,16,4).translate(0,FLOOR+8,WALL+2),'#6b4630']); put(g,join(bars),matte({ roughness:.6 }),false);
  return { all:g,desk,halo,cone,bulb,steel,things };
}
