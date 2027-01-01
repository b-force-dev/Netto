// Koperen centen op ware grootte: 1,9 cm breed en anderhalve millimeter dik. Drie zuilen onder een burger, daarna een hoop eromheen, en buiten een berg. Maten in centimeters.
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { paint } from './viewpoint.js';
import { NEON } from './cheeseburger.js';
import { COIN, THICK, coinShape } from './pizzeria.js';

export const RAD=.9525, FLAT=.152, PILE=66, NEAT=PILE*3, SLOPE=.42;
const UP=V(0,1,0), N=V(), TURN=new THREE.Quaternion(), O=new THREE.Object3D();
// Het stempel: twee korenaren met de waarde ertussen, zonder hoofd.
function face() {
  const draw=(ink,ground)=>paint(256,256,x=>{ x.fillStyle=ground[1]; x.fillRect(0,0,256,256); const g=x.createRadialGradient(100,90,10,128,128,130); g.addColorStop(0,ground[0]); g.addColorStop(1,ground[1]); x.fillStyle=g; x.beginPath(); x.arc(128,128,128,0,tau); x.fill();
    x.strokeStyle=ink[1]; x.lineWidth=13; x.beginPath(); x.arc(128,128,117,0,tau); x.stroke(); x.strokeStyle=ink[2]; x.lineWidth=4; x.beginPath(); x.arc(128,128,107,0,tau); x.stroke();
    for (const s of [-1,1]) for (const [d,c] of [[2.5,ink[2]],[0,ink[0]]]) { x.fillStyle=x.strokeStyle=c; x.lineWidth=4; x.beginPath(); x.arc(128+d,128+d,84,Math.PI/2+s*.25,Math.PI/2+s*2.45,s<0); x.stroke(); for (let i=0; i<11; i++) { const a=Math.PI/2+s*(.95+i*.145); for (const e of [-1,1]) { x.save(); x.translate(128+d+Math.cos(a)*(84+e*7),128+d+Math.sin(a)*(84+e*7)); x.rotate(a+s*(Math.PI/2)+e*s*.45); x.beginPath(); x.ellipse(0,0,10,4.6,0,0,tau); x.fill(); x.restore(); } } }
    x.textAlign='center'; x.textBaseline='middle'; for (const [d,c] of [[2.5,ink[2]],[0,ink[0]]]) { x.fillStyle=c; x.font='bold 46px Georgia'; x.fillText('ONE',128+d,104+d); x.font='bold 40px Georgia'; x.fillText('CENT',128+d,148+d); } });
  const map=draw(['#ffb878','#ec9656','#642a10'],['#d67a3e','#b4582a']), bump=draw(['#fff','#e8e8e8','#222'],['#8a8a8a','#8a8a8a']); bump.colorSpace=THREE.NoColorSpace; return { map,bump };
}
let art; export const shapes=()=>art??=(()=>{ const fit=g=>g.scale(RAD/COIN,FLAT/THICK,RAD/COIN); return { ...face(),coins:[fit(coinShape(40,true)),fit(coinShape(14,false)),fit(coinShape(10,false,false))] }; })();
const glow=(m,U,key,body='',k=1)=>{ m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U); if (body) s.vertexShader='uniform float uSize;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+body); s.fragmentShader=NEON+s.fragmentShader.replace('#include <emissivemap_fragment>',`{ vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix); ${key==='cent'?'':'r=normalize(r+(diffuseColor.rgb-.25)*vec3(1.5,2.6,-1.9));'} totalEmissiveRadiance+=neon(r)*vec3(1.,.56,.30)*(.16+.9*diffuseColor.r)*${k.toFixed(2)}; } diffuseColor.rgb*=.80;`); }; m.customProgramCacheKey=()=>key; return m; };
export const copper=U=>{ const a=shapes(); return glow(new THREE.MeshStandardMaterial({ map:a.map,bumpMap:a.bump,bumpScale:1.6,roughness:.42 }),U,'cent','transformed*=uSize;',.95); };
// De huid van een berg: koper vol centen, voor onder en tussen de losse.
let hide; export function hoard(U) {
  hide??=paint(512,512,x=>{ x.fillStyle='#4a1d0e'; x.fillRect(0,0,512,512); for (let i=0; i<520; i++) { const X=rnd(i)*512, Y=rnd(i+900)*512, r=17, a=rnd(i+55)*tau, q=.5+.5*rnd(i+7), t=rnd(i+3); for (const dx of X<30?[0,512]:X>482?[0,-512]:[0]) for (const dy of Y<30?[0,512]:Y>482?[0,-512]:[0]) { x.save(); x.translate(X+dx,Y+dy); x.rotate(a); x.scale(1,q); x.fillStyle='#3a1409'; x.beginPath(); x.arc(1.5,4,r,0,tau); x.fill(); x.fillStyle=t<.3?'#f0a06c':t<.7?'#c96b3c':'#8f4422'; x.beginPath(); x.arc(0,0,r,0,tau); x.fill(); x.lineWidth=2.5; x.strokeStyle='#7c3516'; x.beginPath(); x.arc(0,0,r*.78,0,tau); x.stroke(); x.restore(); } } },{ repeat:[1,1] });
  return glow(new THREE.MeshStandardMaterial({ map:hide,color:'#c9a08c',roughness:.5 }),U,'centenhuid','',.7);
}
/* ---------- plek van elke cent ----------
   De eerste 198 staan in drie zuilen, om en om. De rest valt eromheen: eerst één laag, dan een hoop die de zuilen inhaalt. */
const LEGS=[[[0,0]],[[-2.35,.35],[2.35,.35]],[[-2.85,2.85],[2.85,2.85],[.2,-3.9]]];
const spread=k=>6.4+.80*Math.cbrt(k), tall=(k,s)=>.72*k/(.4*Math.PI*s*s), hump=q=>q<1?(1-q*q)**1.5:0;
export const heap=n=>{ const k=Math.max(0,n-NEAT), s=spread(k), h=tall(k,s); return { s,h,seat:Math.max(PILE*FLAT,h*hump(3.6/s)) }; };
// Hoe hoog de zuilen zijn bij n centen, met de laatste die nog valt; geeft drie steunpunten.
export function legs(n,want) { const P=LEGS[Math.min(3,Math.max(1,want))-1], m=Math.min(n,NEAT), c=P.length; if (want<3) return P.map(([x,z],i)=>[x,Math.min(1,Math.max(0,m-i))*RAD*2,z]); return P.map(([x,z],i)=>[x,Math.min(PILE,Math.max(0,Math.ceil((m-i)/c-1e-6)))*FLAT,z]); }
export function lay(i,want,seat,b) { // zet O op zijn plek en geeft de kleur
  const old=rnd(i*3+7); b.setRGB(.94+.18*rnd(i),.92+.12*rnd(i+1),.92+.1*rnd(i+2)); if (old<.22) b.multiplyScalar(.62); else if (old>.8) b.multiplyScalar(1.22); O.scale.setScalar(1);
  if (i<NEAT) { const P=LEGS[Math.min(3,want)-1], c=P.length, [x,z]=P[i%c], l=Math.floor(i/c); O.position.set(x+.07*(rnd(i)-.5),FLAT*(l+.5),z+.07*(rnd(i+9)-.5)); O.rotation.set(0,l?rnd(i+2)*tau:.3-rnd(i)*.6,0); if (want<3) { O.position.set(x,RAD,z+1.6); O.rotation.set(Math.PI/2,0,.10*(i?-1:1),'YXZ'); O.rotation.order='XYZ'; O.rotation.set(Math.PI/2,0,i?.22:-.16); } return O; }
  const k=i-NEAT, s=spread(k), h=tall(k,s), a=i*2.39996+.7*rnd(i), q=Math.sqrt((i*.7548776662+.05)%1)*(k<160?.55+.45*rnd(i+4):1); let x=Math.sin(a)*q*s, z=Math.cos(a)*q*s;
  if (k<4000) for (const [u,v] of LEGS[2]) { const d=Math.hypot(x-u,z-v), m=RAD*2.06; if (d<m) { x=u+(x-u)/Math.max(.01,d)*m; z=v+(z-v)/Math.max(.01,d)*m; } }
  const r=Math.hypot(x,z), Q=r/s, y=h*hump(Q), rise=h*3*Q*Math.sqrt(Math.max(0,1-Q*Q))/s, wild=clamp(y*1.6)*.62+.04; N.set(x/Math.max(.1,r)*rise+(rnd(i+5)-.5)*wild,1,z/Math.max(.1,r)*rise+(rnd(i+7)-.5)*wild).normalize();
  O.position.set(x,Math.max(FLAT*(.5+Math.min(2,k/110)*rnd(i+8)),r<5.4?Math.min(y,seat-.5):y+(rnd(i+3)-.4)*.25),z); O.quaternion.setFromUnitVectors(UP,N).multiply(TURN.setFromAxisAngle(UP,i*1.7)); return O;
}
/* ---------- de berg buiten ---------- : straal 1 en hoogte SLOPE; wie hem gebruikt schaalt hem en zet uSize op de maat van een cent daarbij. */
export const bulk=n=>Math.cbrt(.72*n/(.4*Math.PI*SLOPE));
export function mountain(U,many=7000) {
  const all=new THREE.Group(), g=new THREE.CircleGeometry(1,96,0,tau), R=34, S=96, P=[], T=[], I=[]; g.dispose(); const high=(x,z)=>{ const q=Math.hypot(x,z); return SLOPE*hump(q*(1+.05*Math.sin(Math.atan2(x,z)*5+1)+.03*Math.sin(Math.atan2(x,z)*11))); };
  for (let i=0; i<=R; i++) for (let j=0; j<=S; j++) { const q=(i/R)**1.1, a=j/S*tau, x=Math.sin(a)*q, z=Math.cos(a)*q; P.push(x,high(x,z)-.012,z); T.push(x*3.4,z*3.4); if (i<R&&j<S) { const p=i*(S+1)+j, o=p+S+1; I.push(p,o,p+1,p+1,o,o+1); } }
  const core=new THREE.BufferGeometry(); core.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); core.setAttribute('uv',new THREE.Float32BufferAttribute(T,2)); core.setIndex(I); core.computeVertexNormals();
  const lump=new THREE.Mesh(core,hoard(U)), shell=new THREE.InstancedMesh(shapes().coins[2],copper(U),many), b=new THREE.Color(); shell.frustumCulled=false; lump.castShadow=lump.receiveShadow=shell.receiveShadow=true;
  for (let i=0; i<many; i++) { const loose=i%9===0, q=loose?.85+.45*rnd(i)**2:Math.sqrt((i*.7548776662+.02)%1), a=i*2.39996+.4*rnd(i), x=Math.sin(a)*q, z=Math.cos(a)*q, y=high(x,z), e=.02; N.set((high(x-e,z)-high(x+e,z))/(2*e)+(rnd(i+5)-.5)*.8*(y>.004?1:.1),1,(high(x,z-e)-high(x,z+e))/(2*e)+(rnd(i+7)-.5)*.8*(y>.004?1:.1)).normalize(); O.scale.setScalar(1); O.position.set(x,y+.001,z); O.quaternion.setFromUnitVectors(UP,N).multiply(TURN.setFromAxisAngle(UP,i*1.7)); O.updateMatrix(); shell.setMatrixAt(i,O.matrix); const old=rnd(i*3+7); b.setRGB(.95+.15*rnd(i),.93+.1*rnd(i+1),.92+.1*rnd(i+2)).multiplyScalar(old<.22?.62:old>.8?1.3:1); shell.setColorAt(i,b); }
  all.add(lump,shell); return { all,lump,shell };
}
export { O as spot };
