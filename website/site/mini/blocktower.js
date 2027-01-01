// Een toren van houten blokken op tafel, drie per laag, in warm avondlicht. Elk blok van de gok ligt er echt.
// Wordt hij te hoog, dan gaat hij door het plafond en het dak. Daarna kijk je vanaf de top omlaag: de stad, de wolken en de aarde.
import * as THREE from 'three';
import { Aloft } from '../paperaloft.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, dome, grit, lens } from './optics.js';

// Eén eenheid is een decimeter. Tafelblad op y = 0. Een blok is 7,5 bij 2,5 bij 1,5 centimeter.
const L=.75, W=.25, H=.15, SHOWN=1500, FLOOR=-7.3, CEIL=19, WALL=-21, OUT=560, SMALL=.05; // OUT: vanaf hier buiten; SMALL: maat van de toren daar
const mix=(a,b,k)=>a+(b-a)*k;

/* ---------- het blok ---------- */
function brick() {
  const half=[L/2-.002,H/2-.0007,W/2-.002], r=.011, pos=[], nor=[], uv=[], idx=[], id={};
  for (let a=0; a<3; a++) for (const s of [-1,1]) for (const u of [-1,1]) for (const v of [-1,1]) {
    const b=(a+1)%3, c=(a+2)%3, p=[0,0,0], n=[0,0,0]; p[a]=s*half[a]; n[a]=s; p[b]=u*(half[b]-r); p[c]=v*(half[c]-r);
    id[[a,s,u,v]]=pos.length/3; pos.push(...p); nor.push(...n);
    if (a===0) uv.push(.02+.21*(p[2]/W+.5),.77+.20*(p[1]/H+.5)); else uv.push(.01+.98*(p[0]/L+.5),.006+.113*(a===1?p[2]/W+.5:(p[1]/H+.5)*.6+(s>0?.3:.05)));
  }
  const at=(...k)=>id[k], tri=(a,b,c)=>{ const P=i=>V(...pos.slice(i*3,i*3+3)), A=P(a), n=P(b).sub(A).cross(P(c).sub(A)); n.dot(A)<0?idx.push(a,c,b):idx.push(a,b,c); }, quad=(a,b,c,d)=>{ tri(a,b,c); tri(a,c,d); };
  for (let a=0; a<3; a++) for (const s of [-1,1]) quad(at(a,s,-1,-1),at(a,s,1,-1),at(a,s,1,1),at(a,s,-1,1));
  for (let a=0; a<3; a++) { const b=(a+1)%3; for (const s of [-1,1]) for (const q of [-1,1]) quad(at(a,s,q,-1),at(a,s,q,1),at(b,q,1,s),at(b,q,-1,s)); }
  for (const x of [-1,1]) for (const y of [-1,1]) for (const z of [-1,1]) tri(at(0,x,y,z),at(1,y,z,x),at(2,z,x,y));
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx);
  return g;
}
const canvas=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; };
// Zes stroken nerf onder elkaar, en bovenaan het kopse hout met jaarringen.
function timber() {
  return canvas(512,512,(x)=>{
    for (let k=0; k<6; k++) {
      const y0=448-k*64; x.save(); x.beginPath(); x.rect(0,y0,512,64); x.clip(); x.fillStyle=['#efcf9e','#eac794','#f2d6aa','#e6c08b','#efcc98','#ebcba0'][k]; x.fillRect(0,y0,512,64);
      const c=rnd(k+3)*70-5, knot=100+300*rnd(k+9);
      for (let i=0; i<30; i++) { const q=i*3.2+rnd(i+k*31)*2-14; x.strokeStyle=`rgba(${150+30*rnd(i)|0},${92+20*rnd(i+4)|0},46,${.10+.28*rnd(i*7+k)})`; x.lineWidth=.6+1.6*rnd(i*3+k); x.beginPath(); for (let X=0; X<=512; X+=16) { const d=Math.exp(-(((X-knot)/90)**2)), Y=y0+q+Math.sin(X*.012+k*2)*4+(q-c>0?1:-1)*d*7*(k%2); X?x.lineTo(X,Y):x.moveTo(X,Y); } x.stroke(); }
      for (let i=0; i<130; i++) { x.fillStyle=`rgba(120,70,34,${.10+.16*rnd(i+k)})`; x.fillRect(rnd(i*3+k)*512,y0+rnd(i*5+k)*64,5+16*rnd(i),.8); }
      x.restore();
    }
    x.save(); x.beginPath(); x.rect(0,0,512,126); x.clip(); x.fillStyle='#d9ac72'; x.fillRect(0,0,512,128); for (let i=0; i<34; i++) { x.strokeStyle=`rgba(136,82,40,${.25+.3*rnd(i)})`; x.lineWidth=1.4+rnd(i+2); x.beginPath(); x.arc(40,240,60+i*6.4+2*rnd(i+5),0,tau); x.stroke(); }
    x.restore();
  });
}
function planks(rows,tones,gap) {
  return canvas(512,512,(x)=>{ const h=512/rows; for (let j=0; j<rows; j++) { const cut=rnd(j+2)*512; for (const [a,b,q] of [[0,cut,0],[cut,512,1]]) { x.fillStyle=tones[Math.floor(rnd(j*2+q+5)*tones.length)]; x.fillRect(a,j*h,b-a,h); }
      for (let i=0; i<60; i++) { x.strokeStyle=`rgba(20,8,4,${.05+.13*rnd(i+j)})`; x.lineWidth=.6+1.4*rnd(i*3); const y=j*h+rnd(i*7+j)*h, X=rnd(i+j*9)*512; x.beginPath(); x.moveTo(X,y); x.bezierCurveTo(X+60,y+(rnd(i)-.5)*7,X+120,y+(rnd(i+1)-.5)*7,X+130+150*rnd(i+4),y); x.stroke(); }
      x.fillStyle='rgba(18,6,4,.55)'; x.fillRect(0,j*h,512,gap); x.fillRect(cut,j*h,gap,h); } });
}

/* ---------- de kamer ---------- */
function view() { // wat je door het raam ziet: de avond boven de daken
  return canvas(512,640,(x,w,h)=>{
    const g=x.createLinearGradient(0,0,0,h); for (const [q,c] of [[0,'#4a2a66'],[.3,'#9b3d68'],[.55,'#e8705a'],[.74,'#ffb765'],[1,'#ffd48a']]) g.addColorStop(q,c); x.fillStyle=g; x.fillRect(0,0,w,h);
    for (let i=0; i<26; i++) { x.fillStyle=`rgba(255,${160+50*rnd(i)|0},130,.10)`; x.beginPath(); x.ellipse(rnd(i+3)*w,120+rnd(i+8)*300,60+130*rnd(i+1),4+9*rnd(i+2),0,0,tau); x.fill(); }
    for (const [base,c,n,s] of [[470,'#b45a5e',16,1],[520,'#7c3a50',12,2],[575,'#4a2440',9,3]]) for (let i=0; i<n; i++) { const X=i/n*w-10, W=w/n+8, y=base-46*rnd(i*s+s); x.fillStyle=c; x.fillRect(X,y,W,h-y); if (rnd(i+s*5)<.65) { x.beginPath(); x.moveTo(X-3,y); x.lineTo(X+W/2,y-26-14*rnd(i+4)); x.lineTo(X+W+3,y); x.fill(); } for (let k=0; k<s*3; k++) if (rnd(i*9+k+s)<.5) { x.fillStyle='#ffd079'; x.fillRect(X+8+(k%3)*W*.28,y+14+Math.floor(k/3)*20,5+s,7+s); x.fillStyle=c; } }
  });
}
function room(parent,kit) {
  const { group,box,disc,ball,rod,mesh }=kit, all=group(parent), g=group(all), side=(w,h,color,x,y,z,rx=0,ry=0)=>{ const m=mesh(g,new THREE.PlaneGeometry(w,h),color,x,y,z); m.rotation.set(rx,ry,0); return m; };
  const wall='#8a5a68', dado='#4d2a40', trim='#6b3d52';
  side(170,CEIL-FLOOR,wall,0,(CEIL+FLOOR)/2,WALL);
  box(g,dado,0,FLOOR+4.6,WALL+.1,170,9.2,.3); box(g,trim,0,FLOOR+9.3,WALL+.25,170,.42,.6); box(g,trim,0,FLOOR+.6,WALL+.3,170,1.2,.5); box(g,'#c9a19a',0,CEIL-.45,WALL+.35,170,.9,.7);
  for (let i=-17; i<=17; i++) { const x=i*4.8; box(g,trim,x,FLOOR+5,WALL+.3,3.7,6.6,.12); box(g,dado,x,FLOOR+5,WALL+.36,3.1,6,.12); }
  // Balken aan het plafond.
  for (let i=-7; i<=7; i++) if (i) box(g,'#5d2c27',i*8.6,CEIL-.42,4,1.05,.85,52);
  // Raam met diepe dagkant en gordijnen.
  const wx=-14, wy=8.2, ww=9.4, wh=14; for (const s of [-1,1]) { box(g,'#ecd2ae',wx+s*(ww/2+.3),wy,WALL+.5,.7,wh+1.3,.8); box(g,'#ecd2ae',wx,wy+s*(wh/2+.3),WALL+.5,ww+1.3,.7,.8); }
  box(g,'#ecd2ae',wx,wy-wh/2-.55,WALL+1,ww+2.2,.4,1.9); box(g,'#e2c49c',wx,wy,WALL+.45,.34,wh,.4); for (const q of [-.17,.17]) box(g,'#e2c49c',wx,wy+wh*q,WALL+.45,ww,.26,.36);
  for (const s of [-1,1]) { // golvende stof
    const N=46, pos=[], idx=[]; for (let i=0; i<=N; i++) for (const y of [wy+wh/2+1.7,wy-2,wy-wh/2-7]) { const u=i/N, k=y>wy+2?1:y>wy-3?.62:.8; pos.push(wx+s*(ww/2+3.4-u*3.9*k),y,WALL+1.5+.34*Math.sin(u*29)*(1.2-k*.3)); } for (let i=0; i<N; i++) for (let j=0; j<2; j++) { const a=i*3+j; idx.push(a,a+1,a+3,a+3,a+1,a+4); }
    const c=new THREE.BufferGeometry(); c.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); c.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2)); if (s>0) for (let i=0; i<idx.length; i+=3) [idx[i],idx[i+1]]=[idx[i+1],idx[i]]; c.setIndex(idx); c.computeVertexNormals(); mesh(g,c,'#b5673f'); const back=c.clone(); back.index.array.reverse(); back.computeVertexNormals(); mesh(g,back,'#8a4a34');
  }
  rod(g,'#4a2620',[wx-ww/2-4,wy+wh/2+1.9,WALL+1.6],[wx+ww/2+4,wy+wh/2+1.9,WALL+1.6],.16);
  // Boekenkast.
  const bx=16, bw=13, bd=3.2; for (const s of [-1,1]) box(g,'#54281f',bx+s*bw/2,4.2,WALL+bd/2+.2,.5,23,bd); box(g,'#3a1a18',bx,4.2,WALL+.4,bw,23,.2);
  for (let j=0; j<7; j++) { const y=FLOOR+.5+j*3.72; box(g,'#5f2f23',bx,y,WALL+bd/2+.2,bw,.36,bd); if (j>5) break;
    let x=bx-bw/2+.45; while (x<bx+bw/2-.9) { const k=Math.floor(x*31+j*77), w=.28+.42*rnd(k), h=2.0+1.1*rnd(k+1); if (rnd(k+5)<.10) { x+=.9; continue; } const b=box(g,['#7c2f3a','#2f4a56','#c08a45','#506048','#8d5140','#d9c096','#3d3350','#a5633c'][Math.floor(rnd(k+2)*8)],x+w/2,y+.18+h/2,WALL+1.9+.3*rnd(k+3),w*.94,h,2); if (rnd(k+7)<.12) b.rotation.z=-.16; x+=w; } }
  // Een schilderij, een staande lamp en een plant.
  box(g,'#c9964f',-2.2,10.6,WALL+.4,6.6,5,.4); box(g,'#f0dcb6',-2.2,10.6,WALL+.55,5.9,4.3,.24); box(g,'#d98a54',-2.2,11.1,WALL+.7,4.9,2.4,.06); box(g,'#5c3a58',-2.2,9.7,WALL+.72,4.9,1.4,.06); ball(g,'#ffe0a0',-1,11.2,WALL+.72,.55,.55,.06);
  const lx=6.4, lz=WALL+4.4; disc(g,'#4a2a20',lx,FLOOR+.2,lz,1.7,.4); rod(g,'#c08d4a',[lx,FLOOR,lz],[lx,8.6,lz],.14);
  const px=-23.5, pz=WALL+5; disc(g,'#c98d62',px,FLOOR+1.6,pz,1.3,3.2,1.8); for (let i=0; i<20; i++) { const a=i*2.4, r=2+3*rnd(i), y=FLOOR+6+9*rnd(i+3), l=ball(g,i%3?'#4d6040':'#6a7a48',px+Math.sin(a)*r,y,pz+Math.cos(a)*r*.8,.75,1.7,.10); l.rotation.set(.5,a,Math.sin(a)*.8); rod(g,'#5b4a30',[px,FLOOR+3,pz],[px+Math.sin(a)*r,y-1.2,pz+Math.cos(a)*r*.8],.07); }
  kit.solid(g);
  const floor=planks(9,['#5f3a34','#6b443a','#54322f','#744c40'],3); floor.wrapS=floor.wrapT=THREE.RepeatWrapping; floor.repeat.set(9,4); mesh(all,new THREE.PlaneGeometry(170,62).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:floor,roughness:.45 }),0,FLOOR,WALL+31);
  mesh(all,new THREE.PlaneGeometry(170,62).rotateX(Math.PI/2),'#a8828a',0,CEIL,WALL+31);
  mesh(all,new THREE.PlaneGeometry(ww,wh),new THREE.MeshBasicMaterial({ map:view() }),wx,wy,WALL+.12);
  // Lampenkap met zijn schijnsel, en de laage zon als ruitjes op de muur.
  const shade=mesh(all,new THREE.CylinderGeometry(1.35,2.3,3.1,32,1,true),new THREE.MeshBasicMaterial({ color:'#ffc987',side:THREE.DoubleSide }),lx,9.6,lz); shade.renderOrder=1;
  const add=(w,h,x,y,z,draw,color)=>{ const m=mesh(all,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({ map:canvas(256,256,draw),color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false }),x,y,z); m.renderOrder=2; return m; };
  const glow=x=>{ const g=x.createRadialGradient(128,128,0,128,128,128); for (let i=0; i<=8; i++) { const v=Math.round(150*(1-i/8)**2.2); g.addColorStop(i/8,`rgb(${v},${v},${v})`); } x.fillStyle=g; x.fillRect(0,0,256,256); };
  add(34,34,lx,9.4,WALL+.9,glow,'#c96f3c'); add(11,11,lx,9.4,lz+2.5,glow,'#e09a58');
  add(15,17,.2,5,WALL+.95,x=>{ x.fillStyle='#000'; x.fillRect(0,0,256,256); x.filter='blur(5px)'; x.fillStyle='#8a8a8a'; for (let i=0; i<2; i++) for (let j=0; j<3; j++) { const X=52+i*78, Y=22+j*74; x.beginPath(); x.moveTo(X,Y+16); x.lineTo(X+66,Y); x.lineTo(X+66,Y+62); x.lineTo(X,Y+78); x.fill(); } },'#f0954e');
  // De tafel.
  const oak=planks(5,['#4c2b22','#573328','#432520','#5f392b'],2); oak.wrapS=oak.wrapT=THREE.RepeatWrapping; oak.repeat.set(1.3,1);
  const top=mesh(all,new THREE.PlaneGeometry(21,11).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:oak,roughness:.36 }),0,0,-1.2); top.receiveShadow=true;
  const legs=group(all); box(legs,'#3a1f1a',0,-.262,-1.2,21,.5,11,.12); for (const s of [-1,1]) for (const q of [-1,1]) box(legs,'#3a1f1a',s*9.4,FLOOR/2-.2,-1.2+q*4.4,.8,-FLOOR-.4,.8); kit.solid(legs);
  return all;
}
// Het gat in het plafond, met brokken op tafel.
function hole(parent,kit) {
  const all=kit.group(parent), ring=(r0,r1,seed)=>{ const s=new THREE.Shape(); for (let i=0; i<=26; i++) { const a=i/26*tau, r=mix(r0,r1,rnd(i%26+seed)); s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r); } return s; };
  const lay=(shape,color,y)=>{ const m=kit.mesh(all,new THREE.ShapeGeometry(shape).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({ color }),0,y,0); return m; };
  lay(ring(1.7,2.9,3),'#8a5140',CEIL-.02); lay(ring(1.25,2.3,3),'#d9b0a4',CEIL-.04); lay(ring(1.0,1.9,3),'#3a1c34',CEIL-.06); lay(ring(.85,1.6,3),'#6a3a78',CEIL-.07);
  const g=kit.group(all); for (let i=0; i<34; i++) { const a=i*2.4, r=1.1+3.6*rnd(i+3), q=.10+.26*rnd(i)**2, m=kit.box(g,i%4?'#e4b094':'#8a4c3a',Math.sin(a)*r*1.5,q*.36,Math.cos(a)*r*.8-.6,q*1.5,q*.8,q,.0); m.rotation.set(rnd(i+5)*.5,a,rnd(i+6)*.5); } kit.solid(g).children[0].castShadow=true;
  return all;
}

/* ---------- lucht buiten ---------- */
const SKY=`uniform vec3 uSun; uniform float uTime, uHigh, uEarth, uFar, uZoom; uniform sampler2D uGrit; ${HEX}
  vec3 heaven(vec3 d){
    float h=max(d.y,0.), near=pow(max(dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5,0.),3.);
    vec3 c=mix(hex(236.,150.,128.),hex(255.,206.,128.),near); c=mix(c,mix(hex(204.,92.,104.),hex(246.,140.,96.),near),smoothstep(0.,.16,h)); c=mix(c,hex(147.,46.,86.),smoothstep(.10,.38,h)); c=mix(c,hex(74.,32.,96.),smoothstep(.34,.9,h));
    vec2 q=vec2(atan(d.x,-d.z)*.477465,h*2.2); c=mix(c,hex(255.,190.,150.),smoothstep(.5,.72,texture2D(uGrit,q).r*.65+texture2D(uGrit,q*vec2(2.,2.7)).g*.35)*smoothstep(.01,.08,h)*smoothstep(.5,.2,h)*.55);
    c=mix(c,mix(hex(44.,14.,48.),hex(14.,6.,28.),smoothstep(-1.,.2,d.y)),uHigh);
    vec3 a=abs(d); vec2 g=(a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z)*40., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), e=fract(b*91.7);
    c+=vec3(1.,.92,.86)*smoothstep(.08,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.35+b*b*b))*step(.74,b)*uHigh*(.75+.25*sin(uTime+b*60.));
    if (uEarth>0.) { // de aarde recht onder ons, op ware hoekgrootte
      float k=-d.y, miss=sqrt(max(0.,1.-k*k))*uFar; vec3 s=normalize(vec3(.75,.55,.35)), sky=c;
      if (k>0.) { sky+=hex(255.,150.,110.)*exp(-max(miss-1.,0.)*26./max(.25,uFar-1.+.12))*.75;
        if (miss<1.) { float t=k*uFar-sqrt(1.-miss*miss); vec3 n=d*t+vec3(0.,uFar,0.); vec2 p=n.xz*uZoom+.21;
          vec4 A=texture2D(uGrit,p*.30+.1), B=texture2D(uGrit,p*1.1+.4), C=texture2D(uGrit,p*.62+vec2(uTime*.0002,.6)+(A.rg-.5)*.16), D=texture2D(uGrit,p*3.1+(B.rg-.5)*.1);
          float land=smoothstep(.49,.53,A.r*.72+B.g*.28), dry=B.r, cloud=smoothstep(.50,.72,C.g*.62+D.r*.38);
          vec3 e2=mix(mix(hex(14.,52.,104.),hex(28.,92.,140.),B.g),mix(hex(74.,104.,58.),hex(196.,150.,96.),smoothstep(.35,.65,dry)),land)*(.8+.4*D.a); e2=mix(e2,vec3(1.,.93,.88),cloud*.9);
          float light=smoothstep(-.12,.75,dot(n,s)), edge=pow(1.-clamp(dot(n,-d),0.,1.),2.4); e2=e2*(vec3(.10,.06,.12)+vec3(1.15,.98,.84)*light)+hex(255.,160.,130.)*edge*(.12+.8*light);
          sky=mix(sky,e2,smoothstep(0.,.006,1.-miss)); } }
      c=mix(c,sky,uEarth); }
    return c;
  }\n`;

/* ---------- de toren ---------- */
const IDLE=[[-.22,.375,.02,0,.06,Math.PI/2],[.22,.375,-.01,0,-.05,Math.PI/2],[.01,.75+H/2,0,0,.05,0],[.86,H/2,.42,0,.7,0],[-.86,.255,.20,0,-.45,.62]]; // zonder gok: een poortje en twee losse blokken
export function blockTower(root,kit,item) {
  const scene=root.parent, u={ uSun:{ value:V(1,.47,-.46).normalize() },uTime:{ value:0 },uHigh:{ value:0 },uEarth:{ value:0 },uFar:{ value:1.01 },uZoom:{ value:4 },uGrit:{ value:grit() } };
  dome(root,SKY,u);
  scene.fog=new THREE.Fog('#dcb394',1e5,2e5);
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight), lamp=new THREE.PointLight('#ff9d4d',0,60,1.4); lamp.position.set(5.5,9.5,-12); scene.add(lamp);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0008; sun.shadow.radius=5; scene.add(sun.target);

  const inside=kit.group(root), house=room(inside,kit), gap=hole(inside,kit), outside=kit.group(root), air=new Aloft(); air.puffs.uniforms.tint.value.set('#ffdcbc'); air.puffs.uniforms.dark.value.set('#94628a');
  for (const o of [...air.scene.children]) if (!o.isLight&&o.geometry?.type!=='SphereGeometry') outside.add(o);

  const tilt={ uLean:{ value:new THREE.Vector2() },uTall:{ value:1 },uShift:{ value:0 },uSize:{ value:1 } };
  const sway=(m,own)=>{ m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,tilt); sh.vertexShader='uniform vec2 uLean; uniform float uTall, uShift, uSize;\n'+sh.vertexShader
      .replace('#include <begin_vertex>',own?`#include <begin_vertex>
        float high=clamp((instanceMatrix[3].y+uShift)/uTall,0.,1.); transformed+=transpose(mat3(instanceMatrix))*vec3(uLean.x,0.,uLean.y)*high*high;`:`#include <begin_vertex>
        float high=clamp(((modelMatrix*vec4(position,1.)).y/uSize+uShift)/uTall,0.,1.); transformed.xz+=uLean*high*high/vec2(length(modelMatrix[0].xyz),length(modelMatrix[2].xyz))*uSize;`)
      .replace('#include <uv_vertex>',own?`#include <uv_vertex>
        #ifdef USE_MAP
          if (uv.y<.5) vMapUv.y+=floor(fract(float(gl_InstanceID)*.618+.1)*6.)*.125;
        #endif`:'#include <uv_vertex>'); }; m.customProgramCacheKey=()=>'zwaai'+!!own; return m; };
  const mast=kit.group(root), map=timber(), wood=sway(new THREE.MeshStandardMaterial({ map,roughness:.58 }),true), blocks=new THREE.InstancedMesh(brick(),wood,SHOWN);
  blocks.frustumCulled=false; blocks.castShadow=blocks.receiveShadow=true; blocks.customDepthMaterial=sway(new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking }),true); mast.add(blocks);
  const tint=new THREE.Color(); for (let i=0; i<SHOWN; i++) { const k=.86+.18*rnd(i+4); blocks.setColorAt(i,tint.setRGB(k,k*(.95+.05*rnd(i+8)),k*(.86+.12*rnd(i+2)))); }
  const bands=canvas(32,64,x=>{ x.fillStyle='#e8c592'; x.fillRect(0,0,32,64); x.fillStyle='#c99a62'; x.fillRect(0,32,10,30); x.fillRect(11,32,10,30); x.fillRect(22,32,10,30); x.fillStyle='#6b4526'; x.fillRect(0,30,32,2); x.fillRect(0,62,32,2); }); bands.wrapT=THREE.RepeatWrapping;
  const stem=new THREE.Mesh(new THREE.BoxGeometry(L,1,L,1,1,1).translate(0,-.5,0),new THREE.MeshStandardMaterial({ map:bands,roughness:.7 })); stem.frustumCulled=false; mast.add(stem);
  // Alleen op het startscherm: rekentekens in het hout gebrand.
  if (item.signs) for (const [i,m] of ['+','×','='].entries()) kit.sign(mast,'#7a4a28',m,-.22+i*.22,.825,.13,.09,.012);

  const o=new THREE.Object3D(), a=new THREE.Quaternion(), e=new THREE.Euler(), p=V(); let laid='';
  // Blok i: laag voor laag drie naast elkaar, om en om gedraaid, met kleine slordigheden.
  function slot(i,base,loose) { if (loose) { o.position.set(.035,((i+1)/3-base)*H+H/2,-.03); o.rotation.set(0,.42,0); return; } // het laatste blok ligt er los op, dus de bovenkant is nooit af
     const j=Math.floor(i/3), k=[0,-1,1][i%3], turn=j%2, s=rnd(i%9973+1)-.5, q=rnd(i%7919+5)-.5; o.position.set(turn?k*W:s*.035,(j-base)*H+H/2,turn?s*.035:k*W); o.rotation.set(0,(turn?Math.PI/2:0)+q*.035,0); }
  function lay(now,idle,base) {
    const n=Math.max(1,Math.ceil(now-1e-6)), from=Math.max(0,n-SHOWN), first=from-from%3, count=Math.min(SHOWN,n-first), most=idle>.001?Math.max(count,IDLE.length):count, key=[now.toFixed(3),idle.toFixed(3),base].join(); if (key===laid) return; laid=key;
    for (let i=0; i<most; i++) {
      slot(first+i,base,first+i===n-1&&n>3&&!(n%3)); const k=n<4000?clamp(now-first-i):1; o.position.y+=(1-k)**2*.55; o.scale.setScalar(1); o.updateMatrix();
      if (idle>.001&&i<IDLE.length) { const [x,y,z,rx,ry,rz]=IDLE[i], w=smooth(0,1,idle); a.setFromEuler(e.set(rx,ry,rz,'YXZ')); o.position.lerp(p.set(x,y,z),w); o.position.y+=Math.sin(w*Math.PI)*.35; o.quaternion.slerp(a,w); if (i>=n) o.scale.setScalar(Math.max(1e-3,w)); o.updateMatrix(); }
      blocks.setMatrixAt(i,o.matrix);
    }
    blocks.count=most; blocks.instanceMatrix.needsUpdate=true;
    const under=first/3*H; stem.visible=under>0; stem.position.y=(first/3-base)*H; stem.userData.under=under;
  }

  const see=lens(scene,item,{ near:.2,far:400,room:.93 });
  let n=0, first=true, was=null; const s={ l:0,idle:1 };
  return { width:4,height:4,dir:[0,.2,1],look:[0,.5,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), k=glide(dt,5); s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0012) s.l=lg; s.idle+=((n?0:1)-s.idle)*glide(dt,6); if (s.idle<.002) s.idle=0; if (s.idle>.998) s.idle=1;
      const now=s.l===lg?Math.max(1,n):10**s.l, high=Math.ceil(now/3)*H, out=now>OUT;
      if (out!==was) { was=out; inside.visible=!out; outside.visible=out; 
        if (out) { mood(root,{ sky:1.75,skyColor:'#f0dce6',groundColor:'#a07a70',key:3.0,keyColor:'#ffd9a4',rim:.5,rimColor:'#ffb59a' }); scene.fog.near=24; scene.fog.far=150; lamp.intensity=0; see.near=.02; }
        else { mood(root,{ sky:1.25,skyColor:'#d9c2e0',groundColor:'#6a4048',key:3.1,keyColor:'#ffd3a0',rim:1.1,rimColor:'#ff9f78' }); scene.fog.near=1e5; scene.fog.far=2e5; lamp.intensity=85; see.near=.1; }
        sun.shadow.normalBias=out?.001:.012; }
      const base=out?Math.ceil(now/3):0; lay(now,out?0:s.idle,base);
      // Hoe hoger, hoe meer hij zwaait.
      const wave=.62*Math.sin(t*.9)+.38*Math.sin(t*.53+1), reach=out?.75:.95*smooth(1.6,19,high)**1.3+.012*smooth(.6,3,high); tilt.uLean.value.set(reach*wave,reach*.4*Math.sin(t*.67+2)); tilt.uTall.value=high; tilt.uShift.value=base*H;
      see.used=0;
      if (!out) {
        mast.scale.setScalar(1); tilt.uSize.value=1;
        gap.visible=high>CEIL-.4; mast.position.set(0,0,0); stem.visible=false;
        const top=Math.min(high,CEIL-1.2), wide=mix(.74,1.15+high*.32,smooth(.1,2,high)), home=s.idle;
        see.turn=mix(.34,.16,smooth(1,8,high)); see.tilt=mix(mix(.215,.24,smooth(.3,1.2,high)),.055,smooth(1.2,9,high)); see.put(-mix(wide,1.25,home),0,.3); see.put(mix(wide,1.25,home),0,.3); see.put(0,mix(top+.30+high*.02,1.25,home),0); see.put(0,-.12-high*.05,.7+high*.08);
        const S2=sun.shadow.camera, r=clamp(1.6+high*.62,2.2,13), mid=Math.min(high*.5,9); sun.target.position.set(0,mid,0); sun.position.set(-.62,.62,.72).multiplyScalar(40).add(sun.target.position); rim.position.set(6,5,-7);
        if (Math.abs(S2.right-r)>.02) { Object.assign(S2,{ left:-r,right:r,top:r,bottom:-r,near:5,far:80 }); S2.updateProjectionMatrix(); }
      } else {
        const l=s.l; air.update(l,t); const x=1.5*air.size, z=-13.5*air.size, cut=air.deep-5*air.size, space=1-smooth(6.4,5.7,l);
        // Net boven het dak past de maat zich aan, zodat het aantal blokken tot op tafel blijft kloppen.
        const S=Math.max(SMALL,cut/high); mast.scale.setScalar(S); tilt.uSize.value=S; mast.position.set(x,0,z);
        const under=stem.userData.under, down=space>.5?900:Math.max(.01,(cut+stem.position.y*S)/S); stem.scale.set(1,Math.max(.01,Math.min(under||.01,Math.max(down,.01))),1); stem.visible=under>0; bands.repeat.y=stem.scale.y/(2*H);
        see.turn=.42+.03*Math.sin(t*.11); see.tilt=mix(.40,.86,smooth(2.8,4.4,l))+.20*smooth(6,8.4,l);
        for (const q of [-1,1]) { see.put(x+q*1.5*S,.9*S,z); see.put(x+q*1.2*S,-6*S,z); } see.put(x,1.4*S,z);
        const lofty=Math.max(1e-6,now/3*.000015/6371); u.uFar.value=1+Math.max(.0016,lofty); u.uEarth.value=space; u.uHigh.value=smooth(5.4,7.1,l); u.uZoom.value=1.15+12*smooth(8.3,6,l);
        sun.target.position.set(x,-3*S,z); sun.position.copy(u.uSun.value).multiplyScalar(60*S).add(sun.target.position); rim.position.set(-4,3,5);
        Object.assign(sun.shadow.camera,{ left:-7*S,right:7*S,top:7*S,bottom:-7*S,near:10*S,far:120*S }); sun.shadow.camera.updateProjectionMatrix();
      }
      u.uTime.value=t;
    }};
}
