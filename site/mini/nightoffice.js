/* Het kantoor van een uitgever, 's nachts als het sneeuwt: een zwaar bureau voor een hoog raam, de maan boven de daken en één groene lamp.
   Maten in centimeters; het bureaublad ligt op y=0, het raam staat achter het bureau op z=-WINDOW. */
import * as THREE from 'three';
import { join, noise, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { HEX, grit } from './optics.js';
import { paint } from './viewpoint.js';

export const FLOOR=-76, WINDOW=-70, DESK=[116,-52,72], GLASS=[-74,74,10,196], LAMP=V(-90,33,2), MOON=V(.40,.60,-.86).normalize();
const mix=(a,b,k)=>a+(b-a)*k;

/* ---------- buiten ---------- : besneeuwde daken met schoorstenen, in drie lagen. */
const roofs=()=>paint(1024,640,(x,W,H)=>{
  const sky=x.createLinearGradient(0,0,0,H); [[0,'#0d1338'],[.35,'#1f2c6c'],[.62,'#4a4f9c'],[.80,'#8a78b4'],[1,'#a48cba']].forEach(s=>sky.addColorStop(...s)); x.fillStyle=sky; x.fillRect(0,0,W,H);
  for (let i=0; i<230; i++) { x.fillStyle=`rgba(230,236,255,${.25+.6*rnd(i*7)})`; const r=.5+1.1*rnd(i*3)**3; x.fillRect(rnd(i)*W,rnd(i+400)*H*.55,r*1.4,r*1.4); }
  for (let i=0; i<26; i++) { const X=rnd(i*5+1)*W, Y=H*(.20+.36*rnd(i*9)), w=90+190*rnd(i*3), g=x.createRadialGradient(0,0,0,0,0,1); g.addColorStop(0,'rgba(176,186,240,.15)'); g.addColorStop(1,'rgba(176,186,240,0)'); x.save(); x.translate(X,Y); x.scale(w,w*.17); x.fillStyle=g; x.beginPath(); x.arc(0,0,1,0,tau); x.fill(); x.restore(); }
  for (let l=0; l<3; l++) { const base=H*[.72,.80,.92][l], size=[.55,.85,1.35][l], wall=['#4a4886','#33346c','#1f2350'][l], tile=['#6d6cab','#4e5091','#353a72'][l], snow=['#a6addf','#b9c3ef','#ccd6f8'][l]; let X=-40-60*rnd(l);
    for (let i=0; X<W+60; i++) { const q=i*11+l*97, w=(74+66*rnd(q))*size, h=(46+52*rnd(q+1))*size, y=base-h*.55-26*rnd(q+2)*size, r=(30+30*rnd(q+3))*size, front=rnd(q+4)>.5;
      x.fillStyle=wall; x.fillRect(X,y,w,H-y); // dak met een dikke laag sneeuw
      x.beginPath(); if (front) { x.moveTo(X-5*size,y+3); x.lineTo(X+w/2,y-r*1.25); x.lineTo(X+w+5*size,y+3); } else { x.moveTo(X-5*size,y+3); x.lineTo(X+w*.10,y-r); x.lineTo(X+w*.90,y-r); x.lineTo(X+w+5*size,y+3); } x.closePath(); x.fillStyle=front?wall:tile; x.fill(); x.lineJoin=x.lineCap='round';
      if (front) { x.strokeStyle=snow; x.lineWidth=4.2*size; x.beginPath(); x.moveTo(X-4*size,y+1); x.lineTo(X+w/2,y-r*1.25); x.lineTo(X+w+4*size,y+1); x.stroke(); } else { x.save(); x.clip(); x.fillStyle=snow; x.fillRect(X-9,y-r-4,w+18,r*.82); for (let j=0; j<12; j++) { x.beginPath(); x.ellipse(X+j*w/11,y-r*.20,w/17,4+7*rnd(q+j),0,0,tau); x.fill(); } x.restore(); }
      for (let c=0; c<1+(rnd(q+6)>.5); c++) { const cx=X+w*(.22+.48*c+.1*rnd(q+c)), cy=y-r*(front?.98:1.38), cw=11*size; x.fillStyle=wall; x.fillRect(cx,cy,cw,r); x.fillStyle=snow; x.beginPath(); x.ellipse(cx+cw/2,cy,cw*.72,4*size,0,0,tau); x.fill(); if (rnd(q+c+7)>.55) for (let s=0; s<13; s++) { x.fillStyle=`rgba(170,172,220,${.10*(1-s/13)})`; x.beginPath(); x.arc(cx+cw/2+s*2.8*size+4*Math.sin(s*.8+q),cy-7-s*7*size,(3.5+s*1.35)*size,0,tau); x.fill(); } }
      const cols=Math.max(1,Math.floor(w/(24*size))), gw=w/cols; for (let a=0; a<cols; a++) for (let b=0; b<4; b++) { if (rnd(q+a*3+b*17)>.40) continue; const wx=X+gw*(a+.5)-5*size, wy=y+(12+b*27)*size; x.fillStyle='rgba(255,176,84,.22)'; x.fillRect(wx-3*size,wy-3*size,16*size,21*size); x.fillStyle=rnd(q+a+b)>.3?'#ffcb79':'#ffb45e'; x.fillRect(wx,wy,10*size,15*size); x.fillStyle=wall; x.fillRect(wx+4.4*size,wy,1.4*size,15*size); x.fillRect(wx,wy+6.5*size,10*size,1.4*size); }
      X+=w+2+(rnd(q+8)>.7?14*size:0); } }
});
export function outside(root,U) {
  const g=new THREE.Group(); root.add(g);
  const back=new THREE.Mesh(new THREE.PlaneGeometry(1500,937).translate(0,150,-560),new THREE.MeshBasicMaterial({ map:parts.roofs() })); g.add(back);
  const moon=new THREE.Mesh(new THREE.PlaneGeometry(420,420).translate(0,0,-556),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:U,vertexShader:'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec2 q; uniform sampler2D uGrit; uniform float uStamp; ${HEX} void main(){ vec2 p=q*2.9; float r=length(p), n=texture2D(uGrit,p*.16+.3).r, m=texture2D(uGrit,p*.42).g; vec3 c=mix(hex(196.,204.,236.),hex(255.,250.,232.),smoothstep(.30,.62,n*.65+m*.35)); c*=1.-.16*r*r; float disc=smoothstep(1.,.982,r);
      if (uStamp>0.) { vec2 s=mat2(.978,-.208,.208,.978)*p; float k=abs(length(s)-.70)-.055; vec2 a=abs(vec2(s.x+s.y,s.x-s.y))*.7071; k=min(k,min(max(a.x-.085,a.y-.50),max(a.y-.085,a.x-.50))); float ink=smoothstep(.012,-.012,k)*smoothstep(.22,.38,texture2D(uGrit,s*.9).g+.12); c=mix(c,hex(206.,38.,44.),ink*uStamp*.92); }
      float h=exp(-max(0.,r-1.)*2.3)*.42*smoothstep(2.9,1.4,r); gl_FragColor=vec4(mix(hex(170.,184.,255.),c,disc),max(disc,h));\n#include <colorspace_fragment>\n}` })); moon.renderOrder=1; g.add(moon); moon.position.set(170,150,0);
  // Sneeuw; bij heel gekke gokken worden de vlokken dunner en vallen er brieven.
  const N=520, P=new Float32Array(N*3), S=new Float32Array(N); for (let i=0; i<N; i++) { P.set([(rnd(i*3)*2-1)*330,rnd(i*5)*420-60,-88-300*rnd(i*7)**1.4],i*3); S[i]=rnd(i*11); } const f=new THREE.BufferGeometry(); f.setAttribute('position',new THREE.BufferAttribute(P,3)); f.setAttribute('seed',new THREE.BufferAttribute(S,1));
  const flakes=new THREE.Points(f,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:U,vertexShader:'attribute float seed; uniform float uTime, uFlake; varying float a; void main(){ vec3 p=position; p.y=mod(p.y+60.-uTime*(13.+17.*seed),420.)-60.; p.x+=7.*sin(uTime*.6+seed*60.)+4.*sin(uTime*1.3+seed*30.); vec4 q=modelViewMatrix*vec4(p,1.); a=(.45+.55*seed)*uFlake; gl_PointSize=clamp((620.+900.*seed)/-q.z,1.2,11.); gl_Position=projectionMatrix*q; }',fragmentShader:'varying float a; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(.86,.90,1.,smoothstep(.5,.12,r)*a*.9); }' })); flakes.frustumCulled=false; flakes.renderOrder=2; g.add(flakes); return { all:g,flakes,moon };
}

/* ---------- binnen ---------- */
const [GX0,GX1,GY0,GY1]=GLASS, GW=GX1-GX0, GH=GY1-GY0;
const frame=()=>{ const L=[], W='#d9d2c6', b=(x,y,z,w,h,d,c=W)=>L.push([new THREE.BoxGeometry(w,h,d).translate(x,y,WINDOW+z),c]), cx=(GX0+GX1)/2, mid=GY0+GH*.5;
  for (const x of [GX0-4,GX1+4]) b(x,(GY0+GY1)/2,1,9,GH+16,13); b(cx,GY1+4,1,GW+17,9,13); b(cx,GY0-3,5,GW+30,5,25); b(cx,GY0-8,3,GW+22,6,12,'#c3bbb0'); b(cx,GY1+11,4,GW+26,5,18);
  // Twee schuiframen, elk met negen ruitjes.
  for (const [y0,y1,z] of [[GY0,mid+1.5,1.8],[mid-1.5,GY1,-1.8]]) { b(cx,y0+2.5,z,GW,5,3.4); b(cx,y1-2,z,GW,4,3.4); for (const x of [GX0+2,GX1-2]) b(x,(y0+y1)/2,z,4,y1-y0,3.4); for (const i of [1,2]) { b(GX0+GW*i/3,(y0+y1)/2,z,2.2,y1-y0,2.4); b(cx,y0+(y1-y0)*i/3,z,GW,2.2,2.4); } }
  return join(L); };
// Opgewaaide sneeuw in de hoeken van de ruitjes en op de richel buiten.
const drift=()=>{ const L=[], mid=GY0+GH*.5; for (const [y0,y1] of [[GY0,mid],[mid,GY1]]) for (let i=0; i<3; i++) for (let j=0; j<3; j++) { const w=GW/3, h=(y1-y0)/3, x0=GX0+w*i+1.4, y=y0+h*j+1.3, s=new THREE.Shape(), a=1.6+2.6*rnd(i*7+j*3+y0), b=2.4+5*rnd(i*5+j*11+y0)**2, flip=rnd(i+j*5)>.5; s.moveTo(0,0); s.lineTo(w-2.8,0); s.lineTo(w-2.8,b); s.quadraticCurveTo(w*.86,1.2,w*.5,1.1); s.quadraticCurveTo(w*.10,1.0,0,a); s.closePath(); const g=new THREE.ShapeGeometry(s,8); if (flip) { g.scale(-1,1,1).translate(w-2.8,0,0); } L.push([g.translate(x0,y,WINDOW-3.6),'#dfe7ff']); } return join(L); };
const curtain=s=>{ const g=new THREE.PlaneGeometry(1,1,70,26), P=g.attributes.position; for (let i=0; i<P.count; i++) { const u=P.getX(i)+.5, v=P.getY(i)+.5, tie=Math.exp(-(((v-.34)/.13)**2)), w=mix(66,25,tie)*(v<.34?mix(.80,1,v/.34):1), fold=Math.sin(u*31+1.5*Math.sin(v*3))*(4.2-1.9*tie)+1.6*Math.sin(u*67+v*2); P.setXYZ(i,s*(GX1+40-u*w+10*tie),FLOOR+4+v*(GY1+24-FLOOR),WINDOW+17+fold*.9); } g.computeVertexNormals(); return g; };
const props=()=>bake((g,{ lathe,box,disc,rod,group,ball,ring })=>{
  // Bureaulamp met een groene glazen kap.
  const l=group(g,LAMP.x,0,LAMP.z-8); shine(lathe(l,'#b98a3c',[[0,0],[11,0],[11.2,1],[9.6,1.9],[4.2,2.6],[2.2,4],[1.4,7],[1.3,27],[2.2,28.5],[0,29]],36),.9); for (const s of [-1,1]) shine(rod(l,'#b98a3c',[0,28,0],[s*11.5,30.5,4],.55),.9); shine(ball(l,'#d2a24c',0,38.6,4.6,1.5),1); rod(l,'#b98a3c',[6,22,5],[6,31,5],.16); ball(l,'#d2a24c',6,21.6,5,.6);
  // Het stempel waarmee nee wordt gezegd, met een rood inktkussen.
  const s=group(g,97,0,48); s.rotation.y=-.25; shine(box(s,'#33343c',0,1.0,0,17,2.0,11,.8),.6); box(s,'#a51b26',0,2.15,0,14.4,.5,8.6,.2); const lidp=box(s,'#3d3e48',0,6.6,-6.6,17,11,.9,.4); lidp.rotation.x=-.32; shine(lidp,.6); const k=group(s,-3,0,-23); disc(k,'#a51b26',0,.5,0,4.6,1,4.6,30); shine(lathe(k,'#6b3420',[[0,1],[5,1],[5,3.2],[2.6,4.6],[1.7,7],[1.9,9],[3.0,11.6],[2.9,14],[0,15.4]],30),.85);
  // Een stapel manuscripten die ook nog wacht.
  const m=group(g,92,0,-28); m.rotation.y=.16; for (let i=0; i<5; i++) { const h=[4.4,3.2,5.2,2.8,3.9][i], y=[0,4.4,7.6,12.8,15.6][i], q=group(m,(rnd(i)-.5)*3,y,(rnd(i+4)-.5)*3); q.rotation.y=(rnd(i+8)-.5)*.22; box(q,['#d8c79f','#e5d9bd','#c9b48a','#e9dfc8','#d6c6a4'][i],0,h/2,0,22,h-.25,30,.25); box(q,['#7a3340','#38507a','#4d6b4a','#7a5a2c','#5d3d6b'][i],0,h-.1,0,22.4,.35,30.4,.1); }
  // Inktpot met een pen.
  const p=group(g,-97,0,46); shine(lathe(p,'#17182c',[[0,0],[4,0],[4.3,.6],[4.3,4],[2.4,5.4],[2.3,6.6],[0,6.6]],26),1); shine(rod(p,'#1d1d26',[0,5,0],[7.5,19,-3],.42),.9); shine(rod(p,'#d2a24c',[2.2,9,-.9],[2.6,9.8,-1.05],.52),1);
});
const table=()=>bake((g,{ box,ball })=>{ const [W,Z0,Z1]=DESK, D=Z1-Z0, z=(Z0+Z1)/2, H='#5a2b1c'; shine(box(g,H,0,-2.4,z,W*2,4.8,D,1.2),.55); shine(box(g,'#47200f',0,-6.4,z,W*2-5,4,D-5,.4),.4); for (const s of [-1,1]) { box(g,'#4d2415',s*(W-24),-42,z,42,68,D-10,.6); for (let i=0; i<3; i++) { shine(box(g,'#63301e',s*(W-24),-20-i*20,Z1-4.4,36,17,1.6,.5),.5); shine(ball(g,'#c8963f',s*(W-24),-20-i*20,Z1-2.6,1.3),1); } } });
const SHELF=150;
const shelves=()=>{ const L=[], b=(x,y,w,h,d,z,c)=>L.push([new THREE.BoxGeometry(w,h,d).translate(x,y,WINDOW+z),c]); for (const s of [-1,1]) { const m=s*(SHELF+108); for (let i=0; i<3; i++) b(s*(SHELF+i*108),FLOOR+175,5,350,30,16,'#5b2f20'); for (let r=0; r<=8; r++) b(m,FLOOR+8+r*42,216,3.4,29,16,'#643524'); b(m,FLOOR+175,216,350,2,3,'#2c1616'); b(m,FLOOR+352,228,8,35,17,'#6d3a27'); }
  // Koperen roede met ringen voor de gordijnen.
  L.push([new THREE.CylinderGeometry(1.7,1.7,2*(GX1+46),14).rotateZ(Math.PI/2).translate(0,GY1+27,WINDOW+17),'#b98a3c',{ gloss:.9 }]); for (const s of [-1,1]) { L.push([new THREE.SphereGeometry(4,16,12).translate(s*(GX1+48),GY1+27,WINDOW+17),'#b98a3c',{ gloss:.9 }]); for (let i=0; i<9; i++) L.push([new THREE.TorusGeometry(2.7,.6,6,16).rotateY(Math.PI/2).translate(s*(GX1+38-i*7.6),GY1+26,WINDOW+17),'#d2a24c',{ gloss:.9 }]); }
  return join(L); };
const TIMBER=(a,b,s)=>`float q0=texture2D(uGrit,vec2(vP.${s}*.0035+floor(vP.z/40.)*.0,vP.${s==='x'?'y':'x'}*.02+vP.z*.031)).r, q1=texture2D(uGrit,vec2(vP.${s}*.016,vP.z*.17+vP.y*.13)).g; diffuseColor.rgb*=mix(${a},${b},smoothstep(.32,.68,q0*.7+q1*.3));`;
export function surface(key,glsl,options={}) {
  const m=new THREE.MeshStandardMaterial({ roughness:.8,...options }); m.onBeforeCompile=s=>{ s.uniforms.uGrit={ value:grit() }; s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader=`uniform sampler2D uGrit; varying vec3 vP; ${HEX}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${glsl} }`); }; m.customProgramCacheKey=()=>'kantoor'+key; return m;
}
const once=f=>{ let v; return ()=>v??=f(); }, parts=Object.fromEntries(Object.entries({ frame,drift,curtains:()=>[curtain(-1),curtain(1)],props,table,shelves:()=>shelves(),roofs }).map(([k,f])=>[k,once(f)])); export const officePieces=Object.values(parts);
export function office(root) {
  const shapes=Object.fromEntries(Object.entries(parts).map(([k,f])=>[k,f()]));
  const g=new THREE.Group(); root.add(g); const put=(geo,m,cast=true,to=g)=>{ const o=new THREE.Mesh(geo,m); o.castShadow=cast; o.receiveShadow=true; to.add(o); return o; };
  const wallpaper=surface('muur',`vec2 p=vP.xy/vec2(23.,30.); p.x+=.5*mod(floor(p.y),2.); vec2 f=fract(p)-.5; float a=atan(f.y,f.x), r=length(f*vec2(1.,1.12)), leaf=smoothstep(.02,.0,r-.19-.13*abs(cos(a*2.5+1.57))); vec3 c=mix(hex(42.,52.,86.),hex(66.,78.,118.),leaf); c*=.84+.3*texture2D(uGrit,vP.xy*.013).r; if (vP.y<34.) { float k=fract(vP.x/46.), h=min(k,1.-k)*46.; c=hex(70.,44.,46.)*(.72+.4*texture2D(uGrit,vec2(vP.x*.05,vP.y*.006)).r); c*=1.-.45*smoothstep(4.,3.,h)+.30*smoothstep(1.2,0.,abs(h-4.6)); c*=1.-.5*smoothstep(1.2,.2,abs(vP.y-30.)); } diffuseColor.rgb=c;`);
  const wall=(x0,x1,y0,y1)=>put(new THREE.BoxGeometry(x1-x0,y1-y0,8).translate((x0+x1)/2,(y0+y1)/2,WINDOW-3),wallpaper); wall(-900,GX0-6,FLOOR,620); wall(GX1+6,900,FLOOR,620); wall(GX0-6,GX1+6,GY1+6,620); wall(GX0-6,GX1+6,FLOOR,GY0-7);
  put(shapes.frame,matte({ roughness:.6 })); put(shapes.drift,new THREE.MeshBasicMaterial({ vertexColors:true,side:2 }),false).material.color.set('#aebcf0');
  // Boekenkasten aan weerszijden, tot voorbij de rand van het beeld.
  const shelf=matte({ roughness:.75 }), spine=new THREE.MeshStandardMaterial({ roughness:.72 }); spine.onBeforeCompile=q=>{ q.vertexShader='varying vec3 vB;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvB=position;'); q.fragmentShader='varying vec3 vB;\n'+q.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{ float b=smoothstep(.022,.014,min(abs(vB.y-.32),min(abs(vB.y-.38),abs(vB.y+.36)))); diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.5*pow(abs(vB.x)*2.,4.)),vec3(.62,.42,.16),b*.8); }'); };
  put(shapes.shelves,shelf); const L=[]; for (const s of [-1,1]) for (let r=0; r<8; r++) for (let c=0; c<2; c++) { let x=0, k=0; while (x<98) { const q=r*131+c*57+k*7+(s>0?900:0), w=3.2+3.6*rnd(q); if (rnd(q+3)<.05) x+=9; if (x+w>101) break; L.push([s,s*(SHELF+4+c*108+x+w/2),FLOOR+10+r*42,w,24+11*rnd(q+1),q]); x+=w+.15; k++; } }
  const tomes=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),spine,L.length), o=new THREE.Object3D(), tint=new THREE.Color(); L.forEach(([s,x,y,w,h,q],i)=>{ o.position.set(x,y+h/2,WINDOW+17); o.scale.set(w,h,21+3*rnd(q+5)); o.updateMatrix(); tomes.setMatrixAt(i,o.matrix); tomes.setColorAt(i,tint.set(['#7d2b38','#2f4a78','#3d6650','#8a6232','#5b3a6e','#a89067','#29304e'][Math.floor(rnd(q+2)*7)]).multiplyScalar(.75+.5*rnd(q+4))); }); tomes.receiveShadow=true; g.add(tomes);
  const velvet=surface('fluweel','diffuseColor.rgb*=.70+.5*texture2D(uGrit,vP.xy*vec2(.05,.012)).r;',{ color:'#8b2f4e',side:THREE.DoubleSide,roughness:.95 }); for (const c of shapes.curtains) put(c,velvet);
  put(new THREE.PlaneGeometry(1800,1500).rotateX(-Math.PI/2).translate(0,FLOOR,WINDOW+750),surface('vloer',`float w=16., k=fract(vP.x/w), s=fract(sin(floor(vP.x/w)*17.3)*431.7); float a=texture2D(uGrit,vec2(vP.z*.0022+s*3.,vP.x*.03)).r; vec3 c=mix(hex(66.,40.,40.),hex(116.,74.,62.),a)*(.75+.4*s); c*=1.-.6*smoothstep(.03,.01,min(k,1.-k)); vec2 q=abs(vP.xz-vec2(0.,95.)); if (q.x<205.&&q.y<170.) { float e=min(205.-q.x,170.-q.y); c=mix(hex(104.,38.,60.),hex(44.,48.,92.),step(9.,e)*step(e,20.)); c=mix(c,hex(196.,160.,110.),smoothstep(1.4,.6,abs(e-9.))+smoothstep(1.4,.6,abs(e-20.))+smoothstep(2.,1.,e)); c*=.82+.3*texture2D(uGrit,vP.xz*.05).g; } diffuseColor.rgb=c;`),false);
  const desk=new THREE.Group(); g.add(desk); const wood=matte({ roughness:.6 }), old=wood.onBeforeCompile; wood.onBeforeCompile=s=>{ old(s); s.uniforms.uGrit={ value:grit() }; s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;'); s.fragmentShader='uniform sampler2D uGrit; varying vec3 vP;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${TIMBER('.62','1.40','x')} }`); }; wood.customProgramCacheKey=()=>'kantoorhout';
  put(shapes.table,wood,true,desk); const [W,Z0,Z1]=DESK;
  // Groen leer met een gouden bies.
  const leather=put(new THREE.PlaneGeometry(W*2-18,Z1-Z0-18).rotateX(-Math.PI/2).translate(0,.06,(Z0+Z1)/2),surface('leer',`vec2 q=vec2(${W-9}.,${(Z1-Z0-18)/2}.)-abs(vP.xz-vec2(0.,${(Z0+Z1)/2}.)); float e=min(q.x,q.y); vec3 c=hex(36.,92.,82.)*(.72+.34*texture2D(uGrit,vP.xz*.012).r+.22*texture2D(uGrit,vP.xz*.11).b); c=mix(c,hex(214.,166.,84.),smoothstep(.9,.5,abs(e-4.6))+smoothstep(.45,.25,abs(e-6.6))); diffuseColor.rgb=c;`,{ roughness:.58 }),false,desk); leather.renderOrder=0;
  const things=put(shapes.props,matte({ roughness:.62 }),true,desk);
  const shade=new THREE.Mesh(new THREE.CylinderGeometry(8.4,8.4,32,34,1,true,-.10,Math.PI*.92).rotateZ(Math.PI/2).scale(1,.92,1),new THREE.MeshBasicMaterial({ color:'#2fae7a',side:THREE.DoubleSide })); shade.position.set(LAMP.x,30.2,LAMP.z-3.6); shade.material.onBeforeCompile=s=>{ s.vertexShader='varying vec3 vQ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position;'); s.fragmentShader='varying vec3 vQ;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{ float k=exp(-pow(vQ.x/11.,2.)), h=clamp(vQ.y/8.,0.,1.); diffuseColor.rgb=gl_FrontFacing?mix(vec3(.012,.15,.085),vec3(.10,.62,.32),k*(1.-.55*h)):vec3(1.,.80,.46); }'); }; desk.add(shade);
  const glow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 q; void main(){ q=uv*2.-1.; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*vec2(150.,120.); p.z+=16.; gl_Position=projectionMatrix*p; }',fragmentShader:'varying vec2 q; void main(){ float r=max(0.,1.-length(q)); gl_FragColor=vec4(vec3(1.,.66,.30)*pow(r,3.)*.36,1.); }' })); glow.position.set(LAMP.x,26,LAMP.z); glow.frustumCulled=false; glow.renderOrder=8; desk.add(glow);
  return { all:g,desk,things,glow,shade };
}

/* ---------- papier ---------- */
// Vier brieven, getypt, met een handtekening en een rood kruis eroverheen; niets is echt te lezen.
export const letterArt=()=>paint(1024,1024,(x)=>{
  for (let q=0; q<4; q++) { const r=i=>rnd(i*13+q*101); x.save(); x.translate((q%2)*512,(q>>1)*512); x.beginPath(); x.rect(0,0,512,512); x.clip(); x.fillStyle=['#fff8e8','#f7ecd4','#fffbf2','#f2e6cc'][q]; x.fillRect(0,0,512,512);
    for (let i=0; i<30; i++) { x.fillStyle=`rgba(170,130,80,${.03+.03*r(i)})`; x.beginPath(); x.ellipse(r(i+9)*512,r(i+50)*512,20+r(i+3)*70,14+r(i+4)*40,r(i)*3,0,tau); x.fill(); }
    const type=(y,from,to,s)=>{ let p=from; x.fillStyle='rgba(44,42,66,.80)'; while (p<to) { const w=14+r(s+p)*46; for (let c=0; c<w; c+=9) x.fillRect(p+c,y-(rnd(p+c+s)>.7?4:0),6.4,rnd(c+p*3)>.75?12:8.4); p+=w+13; } };
    x.fillStyle='rgba(60,70,120,.75)'; x.fillRect(196,34,120,9); x.fillRect(222,50,68,6); type(96,52,210,3); for (let l=0; l<8; l++) type(140+l*30,52,l===3||l===7?300:430+30*r(l),l*7+5);
    x.strokeStyle='rgba(30,34,90,.85)'; x.lineWidth=5; x.lineCap='round'; x.beginPath(); x.moveTo(300,430); for (let i=0; i<60; i++) x.lineTo(300+i*2.5,430+24*Math.sin(i*.55+q)*Math.exp(-i*.03)-i*.25); x.stroke();
    x.globalAlpha=.90; x.translate(256+24*(r(1)-.5),256); x.rotate((r(2)-.5)*.6); x.strokeStyle='#d01f2c'; x.lineCap='butt'; x.lineWidth=20; x.beginPath(); x.arc(0,0,158,0,tau); x.stroke(); x.lineWidth=46; for (const s of [-1,1]) { x.beginPath(); x.moveTo(-98*s,-98); x.lineTo(98*s,98); x.stroke(); } x.globalAlpha=.6; x.fillStyle='#fff3da'; for (let i=0; i<170; i++) x.fillRect((r(i+200)-.5)*350,(r(i+400)-.5)*350,2+r(i)*6,2+r(i+7)*4); x.restore(); }
});
// Een duin van brieven, van bovenaf getekend; herhaalt naadloos.
export const drifts=art=>{ const t=paint(512,512,(x,n)=>{ x.fillStyle='#8a83a0'; x.fillRect(0,0,n,n); const src=art.image; for (let i=0; i<330; i++) { const X=rnd(i*3)*n, Y=rnd(i*7)*n, a=rnd(i*5)*tau, k=i%4, l=.80+.24*rnd(i*9); for (const dx of [-n,0,n]) for (const dy of [-n,0,n]) { if (X+dx<-50||X+dx>n+50||Y+dy<-50||Y+dy>n+50) continue; x.save(); x.translate(X+dx,Y+dy); x.rotate(a); x.scale(1,.72+.28*rnd(i*13)); x.fillStyle='rgba(30,24,60,.34)'; x.fillRect(-23,-29,50,64); x.drawImage(src,(k%2)*512,(k>>1)*512,512,512,-24,-31,48,62); x.fillStyle=`rgba(60,60,110,${1.04-l})`; x.fillRect(-24,-31,48,62); x.restore(); } } },{ repeat:[1,1] }); return t; };
export function sheet(fine) {
  const g=new THREE.PlaneGeometry(21,27,fine?8:2,fine?12:3), P=g.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i)/20, y=P.getY(i)/20; P.setZ(i,1.5*Math.abs(Math.sin(y*2.01+1.57))+(fine?3.4*Math.max(0,Math.abs(x)*.9+Math.abs(y)*.72-.86)**1.4*(x*y>0?1:.35):0)); } g.rotateX(-Math.PI/2); g.computeVertexNormals(); return g;
}
export const manuscript=()=>{ const W=36, D=43, H=19, T='#b98a4e', t=.5, e=.4;
  const book=bake((g,{ box })=>{ for (let i=0; i<34; i++) box(g,i%5===1?'#dcc79c':i%3?'#fbf2de':'#efe2c4',(rnd(i)-.5)*1.3,.3+i*.555,(rnd(i+40)-.5)*1.3,W,.50,D,.08).rotation.y=(rnd(i+9)-.5)*.055; });
  const up=(a,b)=>[wire([[a,.3,b],[a*1.006,H*.5,b*1.006],[a,H,b]],t,7,10),T], over=l=>[wire(l,t,7,14),T], w=W/2+e, d=D/2+e, z=D/2+1;
  return join([[book],up(w,0),up(-w,0),up(0,d),up(0,-d),over([[w,H,0],[0,H+.8,0],[-w,H,0]]),over([[0,H,d],[0,H+.8,0],[0,H,-d]]),...[-1,1].flatMap(s=>[[wire([[0,12,z],[s*4,14.8,z+1.3],[s*7.2,12.8,z+1],[s*4.4,10.6,z+.7],[0,12,z]],t,7,24),T],[wire([[0,12,z],[s*2.4,8,z+1],[s*4,3.6,z+.4]],t,7,12),T]])]); };
