// De keuken van een eethuisje uit de jaren veertig, doorgesneden: vloer, balken, kelder en de aarde eronder.
import * as THREE from 'three';
import { noise, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { HEX, grit, shadows } from './optics.js';

// Eén eenheid is een meter. De snede ligt op z = CUT, de achterwand op z = BACK. De planeet heeft straal R.
export const CUT=1.1, BACK=-2.2, WIDE=3.3, HIGH=3.3, CELLAR=-2.35, X0=.18, R=26, tau=Math.PI*2;
export const plaatje=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; };
const lit=(c,k)=>new THREE.MeshBasicMaterial({ color:new THREE.Color(c).multiplyScalar(k) });

/* ---------- de vloer die doorbuigt ----------
   uSag: hoe diep, uSnap: hoe geknikt, uHole: 0 of 1, er is een gat. aBit: 0 plank, 1 balk, 2 barst of splinter (groeit vanaf aBorn). */
export const BEND=`uniform float uSag,uSnap,uHole,uTear; attribute float aBit,aBorn; attribute vec3 aMid; varying float vU; varying float vBit;
  float sag(vec2 p){ float u=clamp(abs(p.x-${X0})/3.,0.,1.), a=(1.-u)*(1.-u)*(1.+2.*u), b=pow(1.-u,1.5); return mix(a,b,uSnap)*smoothstep(${BACK.toFixed(1)}-.1,-.45,p.y); }
`;
export const sag=(x,z,snap)=>{ const u=clamp(Math.abs(x-X0)/3), a=(1-u)**2*(1+2*u), b=(1-u)**1.5, k=clamp((z-(BACK-.1))/(-.45-BACK+.1)); return (a+(b-a)*snap)*k*k*(3-2*k); };
function bent(uniforms) {
  const m=matte({ roughness:.62 },{ uniforms,head:BEND,normal:'',key:'vloer',body:`
    vBit=aBit; float ox=transformed.x-${X0}; vU=ox;
    if (aBit>1.5) { float g=smoothstep(aBorn,aBorn+.10,uTear)*(1.-uHole); transformed=mix(aMid,transformed,g); }
    float broken=uHole*step(-.85,transformed.z);
    if (aBit<.5&&broken>.5) { float hang=max(0.,1.35-abs(ox)); transformed.y-=hang*hang*.42; transformed.z+=aBorn*.10*hang; }
    else if (aBit>.5&&aBit<1.5&&broken>.5&&abs(aMid.x-${X0})<.62) transformed=vec3(aMid.x,-4.,-3.);
    else transformed.y-=uSag*sag(vec2(transformed.x,transformed.z));` });
  const old=m.onBeforeCompile; m.onBeforeCompile=s=>{ old(s); s.fragmentShader='uniform float uHole; varying float vU,vBit,vAtZ;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif (uHole>.5&&vBit<.5&&vAtZ>-.85&&abs(vU)<.50+.16*sin(floor(vAtZ*6.45)*7.3)+.04*sin(vAtZ*90.)) discard;'); s.vertexShader=s.vertexShader.replace('varying float vBit;','varying float vBit; varying float vAtZ;').replace('vBit=aBit;','vBit=aBit; vAtZ=transformed.z;'); };
  shadows(m); m.customProgramCacheKey=()=>'dinervloer'; return m;
}
function boards() {
  const pos=[], nor=[], col=[], bit=[], born=[], mid=[], idx=[], c=new THREE.Color();
  // Een balkje in stukken, zodat het mee kan buigen.
  const bar=(x0,x1,y0,y1,z0,z1,N,color,b,bo,shade=1)=>{ const F=[[[0,1,0],[y1,z1],[y1,z0]],[[0,-1,0],[y0,z0],[y0,z1]],[[0,0,1],[y0,z1],[y1,z1]],[[0,0,-1],[y1,z0],[y0,z0]]]; for (const [n,p,q] of F) for (let i=0; i<N; i++) { const a=pos.length/3, xa=x0+(x1-x0)*i/N, xb=x0+(x1-x0)*(i+1)/N; pos.push(xa,p[0],p[1],xb,p[0],p[1],xb,q[0],q[1],xa,q[0],q[1]); for (let k=0; k<4; k++) { nor.push(...n); const x=k===0||k===3?xa:xb, zz=k<2?p[1]:q[1], t=(.90+.16*noise(x*1.6,zz*30,y1*9)+.06*Math.sin(zz*160+x*3))*shade*(n[1]<0?.55:1); c.set(color); col.push(c.r*t,c.g*t,c.b*t); bit.push(b); born.push(bo); mid.push((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); } idx.push(a,a+1,a+2,a,a+2,a+3); } for (const [x,n] of [[x0,-1],[x1,1]]) { const a=pos.length/3; pos.push(x,y0,z0,x,y1,z0,x,y1,z1,x,y0,z1); c.set(color); for (let k=0; k<4; k++) { nor.push(n,0,0); col.push(c.r*.7,c.g*.7,c.b*.7); bit.push(b); born.push(bo); mid.push((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); } n<0?idx.push(a,a+2,a+1,a,a+3,a+2):idx.push(a,a+1,a+2,a,a+2,a+3); } };
  const tones=['#a8683a','#b87645','#9a5d33','#c08350','#a4663c'], w=.155, rows=Math.ceil((CUT-BACK)/w);
  for (let j=0; j<rows; j++) { const z1=CUT-j*w, z0=Math.max(BACK,z1-w+.013), k=.8+(rnd(j)*3|0)*1.1-WIDE+1.1; bar(-WIDE,k-.004,-.055,0,z0,z1,22,tones[j*3%5],0,rnd(j)-.5); bar(k+.004,WIDE,-.055,0,z0,z1,22,tones[(j*3+2)%5],0,rnd(j+9)-.5); }
  bar(-WIDE,WIDE,-.115,-.060,BACK,CUT-.012,40,'#4a2a18',0,0,.9);
  // Balken haaks op de planken: van voren zie je de koppen.
  for (let i=0; i<11; i++) { const x=X0+(i-5)*.60; if (Math.abs(x)>WIDE-.05) continue; bar(x-.055,x+.055,-.335,-.118,BACK,CUT-.006,1,'#8f5a34',1,0,.95); bar(x-.040,x+.040,-.315,-.138,CUT-.006,CUT-.002,1,'#c08a58',1,0); }
  // Barsten lopen dwars over de planken en langs de kopse kant; splinters staan ernaast op.
  const flake=(p,b,color)=>{ const a=pos.length/3; c.set(color); const m=[0,1,2].map(k=>(p[0][k]+p[1][k]+p[2][k])/3); for (const q of p) { pos.push(...q); nor.push(0,1,.2); col.push(c.r,c.g,c.b); bit.push(2); born.push(b); mid.push(...m); } idx.push(a,a+1,a+2,a,a+2,a+1); };
  for (let k=0; k<9; k++) { let x=X0+[-.48,.50,-.80,.86,-1.15,1.2,-.34,.36,-1.5][k]+.06, z=CUT, b=.06+k*.075; for (let i=0; i<11; i++) { const nx=x+(rnd(k*17+i)-.5)*.15, nz=z-.10-.06*rnd(k*5+i), h=.020*(1-i/14); flake([[x-h,.0025,z],[x+h,.0025,z],[nx,.0025,nz]],b+i*.045,'#1d0f0a'); flake([[x+h,.0025,z],[nx+h*.8,.0025,nz],[nx-h*.4,.0025,nz]],b+i*.045,'#1d0f0a'); if (rnd(k*3+i*7)<.5) { const s=rnd(i+k)<.5?-1:1, l=.10+.14*rnd(i*3+k); flake([[x,.002,z+.025],[x,.002,z-.02],[x+s*l,.05+.09*rnd(k+i),z]],b+.1+i*.045,'#e0ad74'); } x=nx; z=nz; if (z<-.9) break; }
    x=X0+[-.48,.50,-.80,.86,-1.15,1.2,-.34,.36,-1.5][k]+.06; let y=0; for (let i=0; i<4; i++) { const nx=x+(rnd(k*13+i)-.5)*.10, ny=y-.030, h=.013; flake([[x-h,y,CUT+.002],[x+h,y,CUT+.002],[nx,ny,CUT+.002]],b+i*.05,'#1d0f0a'); x=nx; y=ny; } }
  const g=new THREE.BufferGeometry(), put=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k)); put('position',pos,3); put('normal',nor,3); put('color',col,3); put('aBit',bit,1); put('aBorn',born,1); put('aMid',mid,3); put('aGloss',bit.map(b=>b?0:.22),1); g.setIndex(idx); return g;
}

/* ---------- wanden, dak en alles wat vast staat ---------- */
const night=()=>plaatje(512,384,(x,w,h)=>{ const g=x.createLinearGradient(0,0,0,h); for (const [q,c] of [[0,'#0e2148'],[.5,'#2a4f86'],[.78,'#6f8fb4'],[.80,'#1d3c63'],[1,'#10294a']]) g.addColorStop(q,c); x.fillStyle=g; x.fillRect(0,0,w,h); for (let i=0; i<60; i++) { x.fillStyle=`rgba(255,248,225,${.3+.7*rnd(i)})`; x.fillRect(rnd(i+3)*w,rnd(i+9)*h*.6,2,2); } const m=x.createRadialGradient(370,95,8,370,95,95); m.addColorStop(0,'#fff6dccc'); m.addColorStop(.28,'#fff0c844'); m.addColorStop(1,'#fff0c800'); x.fillStyle=m; x.fillRect(0,0,w,h); x.fillStyle='#fff4d6'; x.beginPath(); x.arc(370,95,27,0,tau); x.fill(); for (let i=0; i<34; i++) { x.fillStyle='rgba(255,238,196,.5)'; x.fillRect(370-34+60*rnd(i)-8,306+i*2.3,10+24*rnd(i+4),1.6); } x.fillStyle='#14243f'; x.beginPath(); x.moveTo(0,300); x.quadraticCurveTo(70,262,150,296); x.lineTo(210,300); x.lineTo(0,306); x.fill(); x.fillRect(96,205,16,76); x.fillStyle='#ffd98a'; x.beginPath(); x.arc(104,200,9,0,tau); x.fill(); });
function tiled() { return plaatje(1024,512,(x,W,H)=>{ x.fillStyle='#8fb7a6'; x.fillRect(0,0,W,H); for (let i=0; i<900; i++) { x.fillStyle=i%2?'#ffffff0a':'#0000000a'; x.fillRect(rnd(i)*W,rnd(i+5)*H*.6,40*rnd(i+2),2); } const T=H*.44, t=(H-T)/9, w=W/24; for (let j=0; j<9; j++) for (let i=-1; i<25; i++) { const q=.92+.08*rnd(i*13+j*7+4), s=j%2*w/2; x.fillStyle=j===0?`rgb(${36*q},${104*q},${112*q})`:`rgb(${240*q},${231*q},${208*q})`; x.fillRect(i*w+s+1.5,T+j*t+1.5,w-3,t-3); x.fillStyle='#ffffff30'; x.fillRect(i*w+s+3,T+j*t+3,w-6,2); } x.fillStyle='#c9583a'; x.fillRect(0,T-9,W,9); x.fillStyle='#f3e6c8'; x.fillRect(0,T-13,W,4); }); }
const bricks=()=>plaatje(768,320,(x,W,H)=>{ x.fillStyle='#4a3a34'; x.fillRect(0,0,W,H); const h=H/12, w=W/20; for (let j=0; j<12; j++) for (let i=-1; i<21; i++) { const q=.62+.38*rnd(i*7+j*31); x.fillStyle=`rgb(${148*q},${86*q},${64*q})`; x.fillRect(i*w+(j%2)*w/2+1.5,j*h+1.5,w-3,h-3); } for (let i=0; i<40; i++) { x.fillStyle='#0000001c'; x.beginPath(); x.ellipse(rnd(i)*W,rnd(i+3)*H,60*rnd(i+1),30*rnd(i+2),0,0,tau); x.fill(); } });
const fixed=()=>bake((g,{ box,disc,rod,ball,lathe,ring })=>{
  const cream='#f0e4c8', teal='#2c7276', red='#b8402f', steel='#c3ccd1', chrome='#e6ecee', black='#26282e', copper='#cf7d46', S=shine;
  // De snede door de muren en het dak.
  const wall='#d9c6a4', brick='#9a5a42'; for (const s of [-1,1]) { box(g,wall,s*(WIDE+.14),HIGH/2+.05,(CUT+BACK)/2,.28,HIGH+.35,CUT-BACK+.3); for (let i=0; i<20; i++) box(g,['#a8644a','#96543e','#b47052'][i%3],s*(WIDE+.14)+(i%2?.0:0),-.02+i*.182,CUT+.155,.262,.160,.02); }
  box(g,'#c9b48e',0,HIGH+.05,(CUT+BACK)/2,WIDE*2,.10,CUT-BACK); box(g,'#8a5c38',0,HIGH+.20,(CUT+BACK)/2+.15,WIDE*2+.56,.20,CUT-BACK+.3); for (let i=0; i<12; i++) box(g,'#c79a68',-3.0+i*.546,HIGH+.20,CUT+.152,.11,.16,.02); box(g,'#3c5a62',0,HIGH+.36,(CUT+BACK)/2+.10,WIDE*2+.86,.12,CUT-BACK+.6,.03); S(box(g,'#c9583a',0,HIGH+.36,CUT+.41,WIDE*2+.88,.05,.02),.4);
  S(disc(g,steel,-2.05,HIGH+.85,-1.7,.16,.95,.16,20),.6); S(disc(g,steel,-2.05,HIGH+1.40,-1.7,.26,.16,.06,20),.6); box(g,brick,2.4,HIGH+.75,-1.5,.5,.7,.5,.02); box(g,'#7d4634',2.4,HIGH+1.12,-1.5,.58,.08,.58,.02);
  box(g,cream,0,.07,BACK+.03,WIDE*2,.14,.06); box(g,cream,0,HIGH-.06,BACK+.04,WIDE*2,.12,.08,.02);
  // Het fornuis met pannen onder een kap.
  const fx=-2.12, fz=BACK+.42; S(box(g,cream,fx,.49,fz,1.42,.82,.72,.05),.45); S(box(g,black,fx,.05,fz,1.30,.10,.62),.2); S(box(g,black,fx,.925,fz,1.46,.05,.76,.02),.35); S(box(g,cream,fx,1.13,BACK+.10,1.42,.36,.08,.03),.45);
  for (const s of [-1,1]) { S(box(g,'#f8eed6',fx+s*.34,.42,fz+.365,.60,.50,.03,.03),.5); S(rod(g,chrome,[fx+s*.34-.22,.63,fz+.42],[fx+s*.34+.22,.63,fz+.42],.014),1); S(box(g,'#3a2c22',fx+s*.34,.40,fz+.385,.30,.18,.01,.01),.8); } for (let i=0; i<6; i++) { S(disc(g,red,fx-.5+i*.2,.815,fz+.375,.036,.04),.7).rotation.x=Math.PI/2; } for (const [x,z] of [[-.42,.12],[.05,.14],[.45,-.1],[-.42,-.2]]) ring(g,'#3c3e46',fx+x,.955,fz+z,.12,.012).rotation.x=Math.PI/2;
  S(lathe(g,steel,[[0,.95],[.20,.95],[.205,1.24],[.215,1.25],[.0,1.27]],30),.85).position.set(fx+.42,0,fz-.05); S(ball(g,black,fx+.42,1.295,fz-.05,.028),.5); for (const s of [-1,1]) S(rod(g,steel,[fx+.42+s*.20,1.15,fz-.05],[fx+.42+s*.26,1.15,fz-.05],.014),.8);
  // Een pannetje met een ei en een rode ketel.
  S(lathe(g,black,[[0,.955],[.15,.955],[.18,1.0],[.17,1.0],[.145,.972],[0,.972]],28),.4).position.set(fx-.06,0,fz+.14); S(rod(g,black,[fx+.08,.99,fz+.24],[fx+.28,1.03,fz+.42],.016),.4); ball(g,'#fff8ea',fx-.06,.975,fz+.14,.10,.012,.085); S(ball(g,'#f6a623',fx-.05,.985,fz+.15,.036,.022,.036),.7);
  S(lathe(g,red,[[0,.95],[.15,.95],[.17,1.0],[.14,1.12],[.07,1.16],[0,1.165]],28),.8).position.set(fx-.44,0,fz-.04); S(ball(g,black,fx-.44,1.185,fz-.04,.024),.6); g.add(new THREE.Mesh(wire([[fx-.56,1.10,fz-.04],[fx-.54,1.28,fz-.04],[fx-.44,1.33,fz-.04],[fx-.34,1.28,fz-.04],[fx-.32,1.10,fz-.04]],.012,7,20),new THREE.MeshStandardMaterial({ color:black }))); S(rod(g,red,[fx-.58,1.02,fz-.04],[fx-.70,1.13,fz-.04],.020),.8);
  const hood=new THREE.CylinderGeometry(.34,1.02,.46,4,1).rotateY(Math.PI/4).scale(1,1,.52); const hm=new THREE.Mesh(hood,new THREE.MeshStandardMaterial({ color:steel })); hm.position.set(fx,2.26,BACK+.38); hm.userData.gloss=.55; g.add(hm); S(box(g,copper,fx,2.02,BACK+.39,1.48,.07,.78,.015),.9); S(box(g,steel,fx,2.90,BACK+.32,.46,.82,.32,.01),.55);
  // Rek met koperen pannen en potten.
  const rx=-.62; S(rod(g,chrome,[rx-.55,1.86,BACK+.12],[rx+.42,1.86,BACK+.12],.014),1); for (let i=0; i<4; i++) { const x=rx-.42+i*.24, r=.105-.014*i, y=1.86-.20-r; S(rod(g,'#3a2c26',[x,1.85,BACK+.13],[x,y+r,BACK+.13],.010),.3); const p=S(disc(g,copper,x,y,BACK+.13,r,.06,r*.92,26),1); p.rotation.x=Math.PI/2; S(disc(g,'#e09a62',x,y,BACK+.163,r*.72,.004,r*.72,26),.6).rotation.x=Math.PI/2; }
  S(box(g,'#8a5a36',rx-.04,2.10,BACK+.14,1.12,.035,.24,.01),.3); for (const [i,c] of [[0,cream],[1,teal],[2,red],[3,cream],[4,'#d8a13c']]) { const x=rx-.48+i*.215, h=.15+.035*(i%3); S(disc(g,c,x,2.12+h/2,BACK+.14,.075,h,.075,24),.6); S(disc(g,chrome,x,2.125+h,BACK+.14,.079,.02,.079,24),.9); }
  // Aanrecht met taart onder een stolp, koffiekan, borden en melk.
  const ax=2.22, az=BACK+.36; box(g,teal,ax,.50,az,2.02,.80,.60,.02); box(g,black,ax,.05,az,1.96,.10,.52); S(box(g,'#f4ead2',ax,.925,az+.02,2.10,.055,.70,.02),.6); S(box(g,chrome,ax,.925,az+.375,2.10,.034,.010),1); for (let i=0; i<4; i++) { box(g,'#357f83',ax-.75+i*.5,.46,az+.305,.44,.62,.02,.02); S(rod(g,chrome,[ax-.75+i*.5-.08,.70,az+.335],[ax-.75+i*.5+.08,.70,az+.335],.011),1); }
  S(lathe(g,chrome,[[0,.955],[.11,.955],[.02,.985],[.02,1.04],[.19,1.055],[.19,1.07],[0,1.07]],32),.8).position.set(ax-.62,0,az+.06); S(lathe(g,'#c98a48',[[0,1.07],[.125,1.07],[.16,1.135],[.15,1.15],[0,1.155]],32),.2).position.set(ax-.62,0,az+.06); for (let i=0; i<5; i++) { box(g,'#dba35c',ax-.62,1.158,az+.06-.10+i*.05,.27-.03*Math.abs(i-2),.010,.018); box(g,'#dba35c',ax-.62-.10+i*.05,1.166,az+.06,.018,.010,.27-.03*Math.abs(i-2)); } S(disc(g,'#a02630',ax-.62,1.150,az+.06,.135,.008,.135,28),.8);
  S(lathe(g,steel,[[0,.955],[.115,.955],[.120,.99],[.095,1.22],[.10,1.24],[.05,1.30],[0,1.31]],28),.95).position.set(ax+.05,0,az); S(ball(g,black,ax+.05,1.33,az,.022),.6); g.add(new THREE.Mesh(wire([[ax+.14,1.20,az],[ax+.25,1.18,az],[ax+.25,1.04,az],[ax+.15,1.01,az]],.013,7,16),new THREE.MeshStandardMaterial({ color:black }))); S(rod(g,steel,[ax-.05,1.10,az],[ax-.17,1.22,az],.018),.9);
  for (let i=0; i<9; i++) S(disc(g,i%3===2?'#7fb0a8':'#f7f0de',ax+.48,.962+i*.013,az+.03,.115,.008,.13,30),.6); for (const [x,z] of [[.78,.06],[.90,-.08]]) { S(lathe(g,'#f8f4e8',[[0,.955],[.042,.955],[.042,1.10],[.022,1.15],[.024,1.19],[0,1.19]],20),.7).position.set(ax+x,0,az+z); }
  // Raam, klok, bel en lampenkappen.
  const wx=1.72, wy=1.92, ww=1.40, wh=.98; for (const s of [-1,1]) { box(g,cream,wx+s*(ww/2+.04),wy,BACK+.04,.09,wh+.17,.10,.01); box(g,cream,wx,wy+s*(wh/2+.04),BACK+.04,ww+.17,.09,.10,.01); } for (const s of [-1,1]) box(g,cream,wx+s*ww/6,wy,BACK+.03,.035,wh,.05); box(g,cream,wx,wy+.12,BACK+.03,ww,.035,.05); box(g,cream,wx,wy-wh/2-.08,BACK+.10,ww+.30,.04,.20,.01);
  for (const [x,c] of [[-.42,'#6f9a4a'],[.38,'#89a94f']]) { S(disc(g,'#c46f42',wx+x,wy-wh/2+.01,BACK+.11,.055,.12,.07,18),.1); for (let i=0; i<16; i++) ball(g,i%3?c:'#517b3a',wx+x+.09*(rnd(i)-.5),wy-wh/2+.10+.12*rnd(i+4),BACK+.11+.08*(rnd(i+7)-.5),.034+.018*rnd(i+2)); }
  const kl=S(disc(g,red,.16,2.78,BACK+.05,.21,.08,.21,40),.7); kl.rotation.x=Math.PI/2; const kf=disc(g,'#fbf4e0',.16,2.78,BACK+.095,.175,.01,.175,40); kf.rotation.x=Math.PI/2; for (let i=0; i<12; i++) box(g,black,.16+Math.sin(i*tau/12)*.145,2.78+Math.cos(i*tau/12)*.145,BACK+.103,.010,.026,.004).rotation.z=-i*tau/12; box(g,black,.13,2.80,BACK+.105,.012,.09,.004).rotation.z=.9; box(g,black,.19,2.84,BACK+.107,.009,.14,.004).rotation.z=-.45;
});
// De kelder: weckpotten, vaten, kisten en een trap.
const below=()=>bake((g,{ box,disc,ball,rod,lathe })=>{
  const S=shine, F=CELLAR; for (const s of [-1,1]) for (let i=0; i<11; i++) box(g,['#8d8378','#7c7268','#9b9185'][(i*5+s+1)%3],s*(WIDE+.15),F-.02+i*.212,CUT-.6,.34,.200,1.2,.03);
  for (const s of [-1,1]) box(g,'#6d5a4c',s*(WIDE-.01),F+1.1,(CUT+BACK)/2,.04,2.3,CUT-BACK);
  const sx=-2.15; for (let j=0; j<4; j++) box(g,'#7a5232',sx,F+.30+j*.45,BACK+.22,1.85,.04,.34,.005); for (const s of [-1,0,1]) for (const z of [.08,.36]) box(g,'#6a4529',sx+s*.90,F+.90,BACK+z,.05,1.75,.04); for (let j=0; j<4; j++) for (let i=0; i<11; i++) { const x=sx-.83+i*.166, y=F+.32+j*.45, c=['#a3252f','#d8772a','#e2b53c','#6d8a3a','#7b2b4c','#c94f3a'][(i*2+j*3)%6], h=.17+.05*rnd(i+j*9); if (rnd(i*5+j*3)<.10) continue; S(disc(g,c,x,y+h/2,BACK+.24,.058,h,.058,16),.85); S(disc(g,'#d9d4c4',x,y+h+.012,BACK+.24,.050,.03,.050,16),.7); }
  const barrel=(x,z,r=.27,h=.72)=>{ S(lathe(g,'#8a5630',[[0,0],[r*.82,0],[r*.98,h*.3],[r,h*.5],[r*.98,h*.7],[r*.82,h],[0,h]],26),.15).position.set(x,F,z); for (const [y,q] of [[.10,.89],[.32,1.0],[.68,1.0],[.90,.89]]) S(disc(g,'#5a5f66',x,F+y*h,z,r*q+.006,.035,r*q+.006,26),.5); disc(g,'#a06a3e',x,F+h+.004,z,r*.76,.01,r*.76,24); }; barrel(2.75,-1.75); barrel(2.18,-1.80); barrel(2.55,-1.15,.25,.66);
  const crate=(x,y,z,c,n,ry=0)=>{ for (const q of [0,1,2]) { box(g,'#b98a55',x,F+y+.05+q*.095,z+.20,.56,.075,.02).rotation.y=0; box(g,'#a87a48',x,F+y+.05+q*.095,z-.20,.56,.075,.02); } for (const s of [-1,1]) box(g,'#a87a48',x+s*.28,F+y+.145,z,.02,.27,.40); box(g,'#8a6238',x,F+y+.015,z,.54,.02,.38); for (let i=0; i<n; i++) S(ball(g,c[i%c.length],x-.20+(i%5)*.10+.02*rnd(i),F+y+.22+.05*rnd(i+3),z-.13+Math.floor(i/5)*.13,.055),.45); }; crate(1.42,0,-1.72,['#b8352c','#cf5a34','#c9a23a'],15); crate(1.42,.31,-1.74,['#8a6a44','#9c7a50'],15);
  // Een steile houten trap aan de rechterkant tegen de muur.
  for (let i=0; i<8; i++) box(g,'#94643c',2.95,F+.24+i*.25,.62-i*.19,.62,.04,.22,.005); for (const s of [-1,1]) { const r=box(g,'#7a5232',2.95+s*.32,F+1.08,-.05,.045,.20,2.55); r.rotation.x=Math.atan2(2.0,1.52); }
});
const debris=()=>bake((g,{ box })=>{ for (let i=0; i<15; i++) { const a=i*2.4, r=.55+.55*rnd(i), m=box(g,['#a8683a','#c08350','#8f5a34'][i%3],Math.sin(a)*r*1.3,.05+.10*rnd(i+4),Math.cos(a)*r*.55,.35+.5*rnd(i+1),.045,.13); m.rotation.set((rnd(i+2)-.5)*.5,rnd(i+5)*3,(rnd(i+6)-.5)*.7); } });

/* ---------- de aarde ---------- */
const EARTH=HEX+`uniform sampler2D uGrit; uniform float uWarm;
  vec3 soil(vec2 p, out float heat){ vec4 a=texture2D(uGrit,p*.055), b=texture2D(uGrit,p*.23+.3), f=texture2D(uGrit,p*.9); float d=${R.toFixed(1)}-length(p+vec2(0.,${R.toFixed(1)}))+(a.r-.5)*1.5+(b.g-.5)*.3;
    vec3 c=mix(hex(92.,64.,44.),hex(120.,84.,54.),a.g); c=mix(c,hex(58.,40.,30.),smoothstep(.42,.12,d)); float peb=smoothstep(.30,.55,b.b)*step(.55,b.r);
    vec3 clay=mix(hex(176.,118.,66.),hex(196.,142.,84.),b.r); clay=mix(clay,hex(214.,190.,156.)*(.7+.4*f.g),peb*.8); c=mix(c,clay,smoothstep(1.5,1.7,d));
    vec3 gravel=mix(hex(112.,104.,100.),hex(152.,142.,130.),smoothstep(.2,.6,b.b))*(.75+.4*b.g); c=mix(c,gravel,smoothstep(3.4,3.55,d));
    float band=.5+.5*sin(d*7.+a.r*6.); vec3 sand=mix(hex(204.,158.,104.),hex(178.,122.,82.),band); c=mix(c,sand,smoothstep(5.2,5.35,d)); vec3 rock=mix(hex(84.,66.,86.),hex(118.,92.,108.),smoothstep(.15,.5,b.b))*(.8+.35*f.r); c=mix(c,rock,smoothstep(8.6,8.8,d)); c*=.86+.26*f.g;
    // Barsten met gloed in het gesteente, dan mantel en kern.
    float vein=smoothstep(.16,.02,a.b)*smoothstep(9.2,12.,d); heat=vein*.9; vec3 hot=mix(hex(150.,28.,16.),hex(236.,92.,26.),smoothstep(12.,16.5,d)); hot=mix(hot,hex(255.,164.,48.),smoothstep(16.5,20.,d)); hot*=.70+.55*smoothstep(.3,.7,a.g)+.18*b.r; float m=smoothstep(11.7,12.1,d); c=mix(c,hot,m); heat=max(heat,m);
    float core=smoothstep(20.9,21.1,d+(.5-a.r)*1.2); c=mix(c,mix(hex(255.,206.,96.),hex(255.,240.,190.),smoothstep(21.,25.,d)),core); return c; }
`;
const HALF='float half_(float y){ float k=1.+1.5*clamp((-y-4.)/20.,0.,1.); return k*(.50+.05*sin(y*5.1)+.035*sin(y*13.7+1.)); }\n';
export const halfWidth=y=>1+1.5*clamp((-y-4)/20);
function face(u) {
  const m=new THREE.MeshStandardMaterial({ roughness:.95 });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec2 vP;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvP=position.xy-vec2(0.,${R.toFixed(1)});`);
    s.fragmentShader='varying vec2 vP; uniform float uDeep;\n'+EARTH+HALF+s.fragmentShader.replace('#include <color_fragment>',`float heat; vec3 c=soil(vP,heat); float x=abs(vP.x), y=vP.y;
      if (x<${WIDE.toFixed(2)}&&y>${CELLAR.toFixed(2)}) discard; float dx=abs(vP.x-${X0}), w=half_(y); if (y<${(CELLAR+.01).toFixed(2)}&&y>uDeep&&dx<w) discard;
      float slab=step(x,${(WIDE+.32).toFixed(2)})*step(${(CELLAR-.20).toFixed(2)},y); c=mix(c,hex(150.,142.,132.)*(.8+.35*texture2D(uGrit,vP*.6).g),slab); heat*=1.-slab;
      float lip=smoothstep(.16,.0,dx-w)*step(uDeep-.1,y)*step(y,${CELLAR.toFixed(2)})*(1.-heat); c*=1.-.45*lip; float under=smoothstep(.3,.0,uDeep-y)*step(y,uDeep)*step(dx,w+.1)*step(uDeep,${(CELLAR-.03).toFixed(2)}); c*=1.-.4*under*(1.-heat); float top=${R.toFixed(1)}-length(vP+vec2(0.,${R.toFixed(1)})); c=mix(c,hex(96.,138.,72.)*(.7+.6*texture2D(uGrit,vP*1.3).g),smoothstep(.20,.14,top+.12*texture2D(uGrit,vP*.9).r)*(1.-slab)); diffuseColor.rgb=c;`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=c*heat*1.0;'); };
  shadows(m); m.customProgramCacheKey=()=>'dineraarde'; return m;
}
function tube(u) { // de binnenkant van de schacht
  const g=new THREE.CylinderGeometry(1,1,1,28,90,true,Math.PI/2,Math.PI), m=new THREE.MeshStandardMaterial({ roughness:1,side:THREE.DoubleSide });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec2 vP; uniform float uDeep;\n'+HALF+s.vertexShader.replace('#include <begin_vertex>',`float y=mix(uDeep,${CELLAR.toFixed(2)},position.y+.5), w=half_(y); vec3 transformed=vec3(${X0}+position.x*w,y,${(CUT-.035).toFixed(3)}+position.z*2.9*w); vP=transformed.xy;`);
    s.fragmentShader='varying vec2 vP; uniform float uDeep;\n'+EARTH+s.fragmentShader.replace('#include <color_fragment>','float heat; vec3 c=soil(vP,heat)*.42; float near=exp(-max(0.,vP.y-uDeep-1.)*.55); diffuseColor.rgb=c;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=c*heat*1.1+c*near*vec3(1.5,.9,.4);'); };
  shadows(m); m.customProgramCacheKey=()=>'dinerschacht'; return [g,m];
}
const fossils=()=>plaatje(1024,512,(x)=>{ x.clearRect(0,0,1024,512); x.lineCap='round'; const c='#f2e2be', at=(X,Y,a,f)=>{ x.save(); x.translate(X,Y); x.rotate(a); f(); x.restore(); };
  at(128,130,.2,()=>{ x.strokeStyle=c; for (let i=0; i<150; i++) { const a=i*.13, r=8+i*.60; x.lineWidth=3+i*.13; x.beginPath(); x.arc(Math.cos(a)*r,Math.sin(a)*r,1,0,tau); x.stroke(); } x.strokeStyle='#a07a4e'; x.lineWidth=3; for (let i=20; i<150; i+=4) { const a=i*.13, r=8+i*.60, q=4+i*.09; x.beginPath(); x.moveTo(Math.cos(a)*(r-q),Math.sin(a)*(r-q)); x.lineTo(Math.cos(a)*(r+q),Math.sin(a)*(r+q)); x.stroke(); } });
  at(420,130,-.12,()=>{ x.strokeStyle=c; x.fillStyle=c; x.lineWidth=7; x.beginPath(); x.moveTo(-90,0); x.quadraticCurveTo(0,-14,110,0); x.stroke(); for (let i=0; i<12; i++) { const X=-62+i*13, l=34*Math.sin((i+1.5)/13*Math.PI)+6; x.lineWidth=4; x.beginPath(); x.moveTo(X,-6); x.lineTo(X+12,-l); x.moveTo(X,-2); x.lineTo(X+12,l); x.stroke(); } x.beginPath(); x.moveTo(-90,-26); x.quadraticCurveTo(-150,-14,-150,4); x.quadraticCurveTo(-140,24,-90,24); x.fill(); x.fillStyle='#7a5636'; x.beginPath(); x.arc(-118,-4,7,0,tau); x.fill(); x.strokeStyle=c; for (const s of [-1,1]) for (const q of [0,1,2]) { x.beginPath(); x.moveTo(110,0); x.lineTo(150-q*6,s*(34-q*10)); x.stroke(); } });
  // Een slapende dinosaurus van botten.
  at(200,380,0,()=>{ x.strokeStyle=c; x.fillStyle=c; x.lineWidth=11; x.beginPath(); x.moveTo(-150,-50); x.bezierCurveTo(-110,-96,-90,-10,-20,-34); x.bezierCurveTo(50,-60,90,-10,180,44); x.stroke(); for (let i=0; i<9; i++) { x.lineWidth=6; x.beginPath(); x.moveTo(-40+i*13,-34); x.quadraticCurveTo(-56+i*13,10,-30+i*12,38-Math.abs(i-4)*5); x.stroke(); } for (const X of [-34,70]) { x.lineWidth=11; x.beginPath(); x.moveTo(X,0); x.lineTo(X-22,44); x.lineTo(X+10,80); x.lineTo(X-16,84); x.stroke(); } x.beginPath(); x.ellipse(-172,-52,38,20,.25,0,tau); x.fill(); x.fillStyle='#6a4a34'; x.beginPath(); x.arc(-166,-58,6,0,tau); x.fill(); x.fillRect(-206,-46,30,4); });
  at(620,370,.06,()=>{ x.fillStyle='#7a4a28'; x.fillRect(-64,-34,128,74); x.fillStyle='#94602f'; x.beginPath(); x.moveTo(-68,-34); x.quadraticCurveTo(0,-92,68,-34); x.fill(); x.fillStyle='#dcae4a'; for (const X of [-44,36]) x.fillRect(X,-60,9,100); x.fillRect(-9,-42,18,22); for (let i=0; i<20; i++) { x.fillStyle=i%2?'#f4cf62':'#dba53c'; x.beginPath(); x.ellipse(-80+rnd(i)*160,42+8*rnd(i+4),10,5,0,0,tau); x.fill(); } });
  at(850,130,0,()=>{ x.fillStyle=c; for (const [a,b,r] of [[-60,-10,17],[-60,12,17],[60,-12,17],[60,10,17]]) { x.beginPath(); x.arc(a,b,r,0,tau); x.fill(); } x.fillRect(-60,-10,120,20); });
});
function hill() { const g=new THREE.SphereGeometry(R,90,120,Math.PI,Math.PI), p=g.attributes.position, c=[], q=new THREE.Color(), d=V(); for (let i=0; i<p.count; i++) { d.fromBufferAttribute(p,i); const e=d.clone().normalize(), n=noise(e.x*5,e.y*5,e.z*5), n2=noise(e.x*19,e.y*19,e.z*19), h=(e.z<-.04?1:0)*(.7*noise(e.x*8,e.y*8+3,e.z*8)-.1)*clamp((-e.z-.1)*5); d.addScaledVector(e,h); p.setXYZ(i,d.x,d.y,d.z); q.set('#4d7a55').lerp(new THREE.Color('#7c9a58'),clamp((n-.3)*2)).multiplyScalar(.72+.5*n2); c.push(q.r,q.g,q.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.computeVertexNormals(); return g; }

let made;
/* Zet alles neer. Geeft terug wat de magnetron nodig heeft om de boel te laten buigen, breken en gloeien. */
export function diner(root,kit) {
  const { group,mesh }=kit, all=group(root), u={ uSag:{ value:0 },uSnap:{ value:0 },uHole:{ value:0 },uTear:{ value:0 },uDeep:{ value:CELLAR+.02 },uGrit:{ value:grit() },uWarm:{ value:0 } };
  made??={ boards:boards(),fixed:fixed(),below:below(),debris:debris(),hill:hill() };
  const skin=matte({ roughness:.7 }), wood=bent(u);
  const put=(g,m,cast=true)=>{ const o=mesh(all,g,m); o.castShadow=cast; o.receiveShadow=true; return o; };
  const floor=put(made.boards,wood,false); floor.frustumCulled=false; put(made.fixed,skin,false); put(made.below,skin); const rubble=put(made.debris,skin); rubble.position.set(X0,CELLAR,-.05);
  const back=mesh(all,new THREE.PlaneGeometry(WIDE*2,HIGH),new THREE.MeshStandardMaterial({ map:tiled(),roughness:.45 }),0,HIGH/2,BACK); back.receiveShadow=true;
  mesh(all,new THREE.PlaneGeometry(WIDE*2,2.35),new THREE.MeshStandardMaterial({ map:bricks(),roughness:.95 }),0,CELLAR/2,BACK).receiveShadow=true;
  const slab=new THREE.MeshStandardMaterial({ color:'#8f867b',roughness:.95 }); slab.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec2 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position.xz;'); s.fragmentShader='varying vec2 vP; uniform float uDeep; uniform sampler2D uGrit;\n'+s.fragmentShader.replace('#include <color_fragment>',`float e=length(vec2((vP.x-${X0})/.52,(vP.y-${CUT.toFixed(2)})/1.5))+.10*sin(atan(vP.x-${X0},vP.y-1.1)*9.); if (uDeep<${(CELLAR-.05).toFixed(2)}&&e<1.) discard; diffuseColor.rgb*=.62+.7*texture2D(uGrit,vP*.35).b*.5+.4*texture2D(uGrit,vP*1.1).g;`); }; shadows(slab); slab.customProgramCacheKey=()=>'dinerkelder';
  mesh(all,new THREE.PlaneGeometry(WIDE*2,CUT-BACK).rotateX(-Math.PI/2).translate(0,CELLAR+.003,(CUT+BACK)/2),slab).receiveShadow=true;
  for (const s of [-1,1]) { const w=mesh(all,new THREE.PlaneGeometry(CUT-BACK,HIGH).rotateY(-s*Math.PI/2),new THREE.MeshStandardMaterial({ color:'#8fb7a6',roughness:.7 }),s*(WIDE-.012),HIGH/2,(CUT+BACK)/2); w.receiveShadow=false; }
  mesh(all,new THREE.PlaneGeometry(1.40,.98),new THREE.MeshBasicMaterial({ map:night() }),1.72,1.92,BACK+.012);
  // De snede door de aarde, de schacht en de heuvels erachter.
  const cut=mesh(all,new THREE.CircleGeometry(R,160).translate(0,0,0),face(u),0,-R,CUT-.012); cut.material.side=THREE.FrontSide; cut.receiveShadow=true; cut.geometry.translate(0,0,0);
  const [tg,tm]=tube(u), shaft=group(all); for (const g of [tg,new THREE.CircleGeometry(1,28,0,Math.PI).rotateX(-Math.PI/2).translate(0,-.5,0)]) mesh(shaft,g,tm).frustumCulled=false;
  // Waar het huisje staat, is de heuvel weggegraven.
  const turf=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95 }); turf.onBeforeCompile=s=>{ s.vertexShader='varying vec3 vG;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvG=position;'); s.fragmentShader='varying vec3 vG;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif (abs(vG.x)<'+(WIDE+.2).toFixed(2)+'&&vG.z>'+(BACK-CUT-.1).toFixed(2)+'&&vG.y>0.) discard;'); }; turf.customProgramCacheKey=()=>'dinergras'; const ground=mesh(all,made.hill,turf,0,-R,CUT-.02); ground.receiveShadow=true;
  const bones=fossils(), dig=(cx,cy,cw,ch,w,x,y,r=0)=>{ const g=new THREE.PlaneGeometry(w,w*ch/cw), t=g.attributes.uv; for (let i=0; i<4; i++) t.setXY(i,(cx+t.getX(i)*cw)/1024,1-(cy+(1-t.getY(i))*ch)/512); const m=mesh(all,g,new THREE.MeshStandardMaterial({ map:bones,transparent:true,roughness:.9 }),x,y,CUT+.004); m.rotation.z=r; m.renderOrder=1; return m; };
  dig(0,0,256,256,1.5,-3.0,-6.6,.3); dig(256,0,320,256,2.5,3.7,-7.3,-.1); dig(0,256,420,256,4.4,-5.6,-9.4,.05); dig(500,256,240,256,1.9,2.9,-4.6,.05); dig(740,0,220,256,1.2,-2.6,-4.4,.6); dig(740,0,220,256,1.0,5.8,-5.4,-.5);
  return { all,u,rubble,skin,ground,shaft };
}
