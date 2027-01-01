/* De tuin van de boxer: een veranda met een trapje, een pad door het gras, een wit hek en daarachter een heuvel met een slingerweg.
   Alles in meters, gras op y = 0. De hond zit op BASE en kijkt langs D. way() geeft het hele pad, van zijn lip tot over de heuvel. */
import * as THREE from 'three';
import { bake } from '../craft.js';
import { orb, join } from '../clay.js';
import { slow } from '../slow.js';
import { V, rnd } from '../worlds.js';
import { AIR, airy } from './backgarden.js';
import { crowns } from './crowns.js';
import { smooth } from './diorama.js';
import { lean } from './leanparts.js';
import { tau } from './kit.js';

export const TURN=.74, PORCH=.36, BASE=V(-.30,PORCH,0), EYE=V(.22,1.14,4.45);
export const SUN=V(.20,.74,.64).normalize();
const D=V(Math.sin(TURN),0,Math.cos(TURN)), X=V(D.z,0,-D.x), mix=(a,b,k)=>a+(b-a)*k, EDGE=.262, TREAD=.34;
export const local=(x,y,z)=>V(BASE.x+X.x*x+D.x*z,y,BASE.z+X.z*x+D.z*z);
export const SIDE=X;
// De heuvel kijkt naar ons toe en is rond van boven.
export function land(x,z) { const q=Math.max(0,-24-z), up=26*Math.min(1,q/206)**1.18*(.86+.14*Math.cos((x-22)/70)), over=Math.max(0,-214-z); return up-over*over*.010+smooth(-18,-60,z)*(1.3*Math.sin(x*.045+1)+.9*Math.sin(x*.021-z*.05)); }

/* ---------- pad ---------- */
const ROAD=[[0.34,0.66],[0.62,0.74],[0.84,0.58],[0.92,0.2],[0.86,-0.5],[0.74,-1.7],[0.84,-3.6],[1.26,-6.6],[1.5,-10.5],[2.97,-17.6],[5.32,-29.6],[5.62,-42.5],[2.92,-55.5],[0.8,-68.5],[3.27,-82.5],[11.44,-97.5],[18.86,-113.5],[16.97,-129.6],[8.47,-145.6],[2.21,-161.6],[8.41,-177.6],[21.78,-191.6],[30.52,-204.6],[27.59,-214.6],[23.32,-226.6]];
export const LIPS=[[.263,1.055],[.280,1.056],[.294,1.046],[.301,1.020],[.303,.94],[.303,.67],[.305,.34],[.316,.230],[.350,.194],[.45,.190],[.565,.189],[.606,.170],[.618,.12],[.628,.055],[.67,.014]];
export const way=slow(function*() {
  const list=[...LIPS.map(([z,y])=>local(0,y,z)),...ROAD.map(([x,z])=>V(x,land(x,z)+.010,z))], curve=new THREE.CatmullRomCurve3(list,false,'centripetal'), pts=[], c=list.length-1;
  for (let i=0; i<c; i++) { const far=list[i].distanceTo(list[i+1]), n=i<LIPS.length?14:Math.min(40,Math.ceil(10+far*2)); for (let k=0; k<n; k++) { const p=curve.getPoint((i+k/n)/c); if (i>=LIPS.length-1) p.y=Math.max(p.y,land(p.x,p.z)+.012+.0042*Math.max(0,p.distanceTo(EYE)-3.6)); pts.push(p); } if (i%8===7) yield; }
  return { pts,stairs:LIPS.length*14-14 };
});
const gap=(x,z)=>{ let d=1e9; for (let i=1; i<ROAD.length; i++) { const [a,b]=ROAD[i-1], [e,f]=ROAD[i], u=e-a, v=f-b, k=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v))); d=Math.min(d,Math.hypot(x-a-u*k,z-b-v*k)); } return d; };
const inPorch=(x,z,m)=>{ const a=x-BASE.x, b=z-BASE.z, l=a*X.x+b*X.z, f=a*D.x+b*D.z; return l<.66+m&&f<EDGE+m||Math.abs(l)<.66+m&&f<.66+m&&f>0; };

/* ---------- grond en pad ---------- */
const MEADOW=`vec2 p=vW.xz*10.; float t=length(vW-cameraPosition), w=length(fwidth(p)); vec4 a=texture2D(uGrit,p*.013), b=texture2D(uGrit,p*.09), c=texture2D(uGrit,p*vec2(.71,.62)), e=texture2D(uGrit,p*.0017); float fine=smoothstep(1.2,.2,w);
  vec3 lawn=mix(hex(66.,120.,38.),hex(146.,186.,70.),clamp(a.r*.5+b.g*.45+(c.a-.5)*.7*fine+(e.r-.5)*.5,0.,1.)); lawn*=1.+.07*sin(p.x*.62+p.y*.10)*smoothstep(-105.,-90.,p.y);
  // Weiden en akkers op de heuvel, met heggen ertussen.
  vec2 f=p*mat2(.90,-.43,.43,.90)/vec2(560.,380.)+(texture2D(uGrit,p*.00031).rg-.5)*.9; f.x+=.37*floor(f.y); vec2 id=floor(f), q=fract(f); float k=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5453), rows=.5+.5*sin((k>.5?p.x:p.y)*.30); rows=mix(.5,rows,smoothstep(9.,2.,w));
  vec3 field=k<.16?hex(226.,200.,100.):k<.30?hex(240.,216.,92.):k<.58?hex(126.,178.,72.):k<.80?hex(96.,154.,64.):hex(160.,190.,90.); field*=.84+.18*a.g+.12*rows+.12*e.g; vec2 ed=abs(q-.5); field=mix(field,hex(52.,98.,42.)*(.75+.6*b.r),smoothstep(.474,.484,max(ed.x,ed.y)));
  lawn=mix(lawn,hex(174.,198.,84.),smoothstep(-108.,-112.,p.y)*.45); diffuseColor.rgb=mix(lawn,field,smoothstep(-260.,-420.,p.y));`;
function ground(parent,u) {
  const pos=[], idx=[], A=72, B=96; for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const v=j/B, z=mix(5,-330,v**2.1), q=i/A*2-1, half=14+Math.abs(z-4)*1.05, x=(Math.sign(q)*Math.abs(q)**1.2)*half+Math.max(0,-z)*.05; pos.push(x,land(x,z),z); if (i<A&&j<B) { const p=j*(A+1)+i; idx.push(p,p+1,p+A+1,p+1,p+A+2,p+A+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  const m=new THREE.Mesh(g,airy(u,{ key:'hondgras',options:{ vertexColors:false,roughness:1 },glsl:MEADOW })); m.receiveShadow=true; m.frustumCulled=false; parent.add(m);
}
// Een tuinpad van stapstenen dat voorbij het hek een zandweg wordt.
function road(parent,u) {
  const { pts,stairs }=way(), pos=[], uv=[], idx=[], t=V(); let s=0, k=0; for (let i=stairs+6; i<pts.length; i+=2) { const p=pts[i]; t.copy(pts[Math.min(pts.length-1,i+2)]).sub(pts[Math.max(stairs,i-2)]).setY(0).normalize(); if (i>stairs+6) s+=p.distanceTo(pts[i-2]); const far=p.distanceTo(EYE), half=.30+.0200*Math.max(0,far-4); for (const q of [-1,0,1]) { const x=p.x+t.z*q*half, z=p.z-t.x*q*half; pos.push(x,land(x,z)+.003+.0006*far,z); uv.push(q,s,half); } if (k++) { const a=(k-2)*3; for (const o of [0,1]) idx.push(a+o,a+o+1,a+o+3,a+o+1,a+o+4,a+o+3); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(uv,3)); g.setIndex(idx); g.computeVertexNormals();
  const m=airy(u,{ key:'hondpad',options:{ roughness:.95,transparent:true,side:2,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2 },glsl:`vec3 k=vColor.rgb; float far=smoothstep(8.,16.,length(vW-cameraPosition)); vec4 a=texture2D(uGrit,vW.xz*.9), b=texture2D(uGrit,vW.xz*4.3); float edge=(1.-abs(k.x))*k.z+(a.r-.5)*.16*(1.+k.z); vec2 q=vec2(k.x*k.z,k.y)/vec2(.30,.27); q.x+=.5*step(1.,mod(floor(q.y),2.)); q+=(a.rg-.5)*.22; vec2 f=abs(fract(q)-.5); float joint=smoothstep(.37,.46,max(f.x,f.y)+.10*(b.r-.5)), h=fract(sin(dot(floor(q),vec2(12.9898,78.233)))*43758.5453);
    vec3 stone=mix(hex(196.,186.,170.),hex(226.,214.,192.),h)*(.78+.40*b.r)*(.92+.2*a.g), sand=mix(hex(222.,196.,148.),hex(238.,218.,176.),b.g); stone=mix(stone,hex(112.,132.,62.)*(.6+.7*b.r),joint*.9); diffuseColor.rgb=mix(stone,sand,far); diffuseColor.a=smoothstep(.0,.05+.03*k.z*far,edge);` });
  const o=new THREE.Mesh(g,m); o.receiveShadow=true; o.frustumCulled=false; o.renderOrder=1; parent.add(o);
}
const O=new THREE.Object3D(), C=new THREE.Color();
function many(parent,geo,mat,spots,cast=false) { const m=new THREE.InstancedMesh(geo,mat,spots.length); m.frustumCulled=false; m.castShadow=cast; m.receiveShadow=true; spots.forEach(([x,y,z,a,s,h=s,c],i)=>{ O.position.set(x,y,z); O.rotation.set(0,a,0); O.scale.set(s,h,s); O.updateMatrix(); m.setMatrixAt(i,O.matrix); m.setColorAt(i,C.set(c||'#fff')); }); parent.add(m); return m; }
const SWAY='{ vec4 f=instanceMatrix*vec4(0.,0.,0.,1.); transformed.xz+=position.y*position.y*1.6*vec2(sin(uTime*1.7+f.x*1.3+f.z),.5*cos(uTime*1.3+f.z*1.6)); }';
function grass(parent,u) {
  const pos=[], nor=[], rgb=[]; for (let i=0; i<10; i++) { const a=i*2.4, r=.075*Math.sqrt((i+.5)/10), x=Math.sin(a)*r, z=Math.cos(a)*r, h=.050+.050*rnd(i+2), b=a+1.2+rnd(i), lx=x+Math.sin(b)*h*.5, lz=z+Math.cos(b)*h*.5, w=.0052, wx=Math.cos(b)*w, wz=-Math.sin(b)*w, my=h*.6, mx=x+(lx-x)*.35, mz=z+(lz-z)*.35, P=[[x-wx,0,z-wz],[x+wx,0,z+wz],[mx+wx*.8,my,mz+wz*.8],[mx-wx*.8,my,mz-wz*.8],[lx,h,lz]], T=[.5,.5,.95,.95,1.35]; for (const q of [0,1,2,0,2,3,3,2,4]) { pos.push(...P[q]); nor.push(Math.sin(b)*.25,.95,Math.cos(b)*.25); rgb.push(.215*T[q],.40*T[q],.050*T[q]); } }
  const g=new THREE.BufferGeometry(); for (const [k,v] of [['position',pos],['normal',nor],['color',rgb]]) g.setAttribute(k,new THREE.Float32BufferAttribute(v,3));
  const spots=[], buds=[]; for (let i=0; i<16000&&spots.length<3000; i++) { const z=2.9-13.4*rnd(i*3+1)**1.5, x=.6+(rnd(i*5+2)-.5)*(3.4+(3.6-z)*1.5); if (gap(x,z)<.34+.0165*Math.max(0,-z)||inPorch(x,z,.03)) continue; const far=Math.hypot(x-EYE.x,z-EYE.z), s=(.8+.5*rnd(i+7))*(1+.10*Math.max(0,far-3)); if (rnd(i*9+4)<.055&&far>2.2&&gap(x,z)>.55) buds.push([x,0,z,rnd(i)*tau,(.85+.4*rnd(i+1))*(1+.05*far)]); spots.push([x,0,z,rnd(i+9)*tau,s,s*(.75+.5*rnd(i+4)),['#ffffff','#eef8c8','#d8eeb0','#fff3bc'][i%4]]); }
  many(parent,g,airy(u,{ key:'hondspriet',leafy:true,options:{ side:2 },vert:SWAY }),spots);
  const daisy=[]; for (let k=0; k<9; k++) { const q=new THREE.CircleGeometry(.0085,5).scale(.62,1.25,1).translate(0,.0165,0).rotateZ(k/9*tau).rotateX(-1.25).translate(0,.098,0); daisy.push([q,'#ffffff']); } daisy.push([orb(0,.100,0,.0075,.0050,.0075,undefined,6),'#f6bc2c'],[new THREE.CylinderGeometry(.0016,.0020,.098,4).translate(0,.049,0),'#5d9338']); many(parent,join(daisy),airy(u,{ key:'hondmadelief',leafy:true,options:{ side:2 },vert:SWAY }),buds);
}

/* ---------- huis en veranda ---------- : in de maten van de hond, dus recht voor hem uit is +z */
const porch=slow(function*() { return lean({ round:.02 })((g,{ box,ball,disc,lathe,rod })=>{
  const P=PORCH, W=['#dcd3c2','#d5cbb9','#e2dacb','#d8cfbf'], L=-4.6, E=.64;
  for (let i=0; i<15; i++) { const w=(EDGE+1.62)/15, z=EDGE-.006-w*(i+.5); box(g,W[Math.floor(rnd(i*7+1)*4)],(L+E)/2,P-.018,z,E-L,.036,w-.006,.006); } box(g,'#f6f1e6',(L+E)/2,P-.115,EDGE-.045,E-L,.155,.03); box(g,'#f6f1e6',E-.02,P-.115,(EDGE-1.62)/2,.03,.155,EDGE+1.60); for (const x of [L+.2,-2.4,-.9,E-.07]) box(g,'#eee7d9',x,(P-.19)/2,EDGE-.09,.10,P-.19,.10); box(g,'#6b705c',(L+E)/2,(P-.19)/2,EDGE-.22,E-L-.1,P-.19,.02);
  for (let k=0; k<1; k++) { const y=PORCH-.18*(k+1), z=EDGE+TREAD*k; for (let i=0; i<3; i++) { const w=(TREAD+.02)/3; box(g,W[(i+k)%4],0,y-.018,z+w*(i+.5)-.002,1.18,.036,w-.005,.006); } box(g,'#f6f1e6',0,y+.09-.018,z-.004,1.12,.18,.02); box(g,'#f6f1e6',0,y/2-.036,z+TREAD-.03,1.12,y-.03,.02); for (const s of [-1,1]) box(g,'#f6f1e6',s*.575,y/2-.02,z+TREAD/2-.01,.035,y-.02,TREAD-.01); }
  // Gevel van overnaadse planken, met een open deur en een raam.
  const Z=-1.62; for (let i=0; i<20; i++) { const y=P+.075+i*.15, p=box(g,i%2?'#f3d9a0':'#f6dea9',(L+E)/2,y,Z,E-L,.158,.022); p.rotation.x=-.10; } box(g,'#fbf7ec',E-.01,P+1.45,Z+.01,.13,2.95,.06); box(g,'#f0d69c',E-.02,P+1.45,Z-2,.03,2.95,4); box(g,'#fbf7ec',(L+E)/2,P+.05,Z+.02,E-L,.10,.03);
  box(g,'#fbf7ec',-1.42,P+1.06,Z+.02,1.10,2.16,.05,.01); box(g,'#2c8a8c',-1.42,P+1.02,Z+.045,.90,2.02,.05,.01); for (const [y,h] of [[.52,.62],[1.48,.82]]) for (const s of [-1,1]) { box(g,'#237577',-1.42+s*.20,P+y,Z+.070,.31,h,.012); box(g,'#319799',-1.42+s*.20,P+y,Z+.076,.25,h-.07,.010); } ball(g,'#e8bd5a',-1.04,P+.98,Z+.11,.030); disc(g,'#c79a44',-1.04,P+.98,Z+.085,.018,.05).rotation.x=Math.PI/2;
  box(g,'#c27b4a',-1.42,P+.012,Z+.42,.86,.022,.50,.008); for (let i=0; i<7; i++) box(g,'#a9643a',-1.42,P+.0245,Z+.22+i*.065,.80,.004,.012);
  box(g,'#fbf7ec',-3.1,P+1.50,Z+.02,1.16,1.30,.05,.01); box(g,'#8fb6c6',-3.1,P+1.50,Z+.046,1.0,1.14,.01); box(g,'#fbf7ec',-3.1,P+1.50,Z+.055,.04,1.14,.02); box(g,'#fbf7ec',-3.1,P+1.50,Z+.055,1.0,.04,.02); box(g,'#fbf7ec',-3.1,P+.83,Z+.06,1.28,.05,.12,.01);
  // Twee potten met geraniums.
  for (const [x,z,s] of [[-.62,-1.28,1],[-2.25,-1.25,1.12]]) { lathe(g,'#c8693f',[[0,0],[.095*s,0],[.135*s,.21*s],[.152*s,.21*s],[.152*s,.255*s],[.13*s,.255*s],[.12*s,.22*s],[0,.22*s]],22).position.set(x,P,z); for (let i=0; i<26; i++) { const a=i*2.4, r=.17*s*Math.sqrt(i/26), y=P+(.30+.16*(1-i/26)+.04*rnd(i))*s; ball(g,i%2?'#4f9240':'#3d7a36',x+Math.sin(a)*r,y,z+Math.cos(a)*r,.050*s,.028*s,.050*s); } for (let i=0; i<11; i++) { const a=i*2.4+.5, r=.16*s*Math.sqrt((i+.4)/11), y=P+(.43+.15*(1-i/11)+.05*rnd(i+4))*s; for (let k=0; k<5; k++) ball(g,['#e8433a','#f25a48','#d93636'][k%3],x+Math.sin(a)*r+.022*Math.sin(k*2.4),y+.012*(k%2),z+Math.cos(a)*r+.022*Math.cos(k*2.4),.019*s); } }
}); });
const fence=slow(function*() { return lean({ round:.01 })((g,{ box,plate })=>{ const Z=-10.9; for (const [a,b] of [[-13,.85],[2.95,17]]) { for (const y of [.28,.72]) box(g,'#f2eee2',(a+b)/2,y,Z-.03,b-a,.07,.03); for (let x=a+.06; x<b; x+=.155) plate(g,'#fdfaf1',[[-.045,.03],[.045,.03],[.045,.90],[0,.99],[-.045,.90]],.024,0).position.set(x,0,Z); } for (const x of [.81,2.99]) { box(g,'#fdfaf1',x,.62,Z,.13,1.24,.13,.01); box(g,'#fdfaf1',x,1.27,Z,.18,.05,.18,.01); } }); });
export const GARDEN_PARTS=[way,porch,fence];

export function dogGarden(parent,u) {
  ground(parent,u); road(parent,u); grass(parent,u); const wood=airy(u,{ key:'hondhuis',options:{ roughness:.7 },glsl:'vec4 a=texture2D(uGrit,vL.xy*vec2(.5,2.)+vL.z*vec2(3.,.7)); diffuseColor.rgb*=.94+.12*a.r;' });
  const put=(g,cast=true)=>{ const m=new THREE.Mesh(g,wood); m.castShadow=cast; m.receiveShadow=true; parent.add(m); return m; }; const home=put(porch()); home.position.set(BASE.x,0,BASE.z); home.rotation.y=TURN; put(fence());
  const clear=(x,z,m)=>gap(x,z)>m, tree=(x,z,s,a)=>[x,land(x,z)-.1,z,a,s,s*(.92+.2*rnd(a)),s];
  crowns(parent,[tree(-4.6,-15,.50,3),tree(7.6,-15.5,.46,1),tree(-8.6,-19,.62,5)],o=>airy(u,o),{ tone:1.12,seed:5,leaves:560 });
  const far=[]; for (let i=0; i<2200&&far.length<150; i++) { const z=-46-180*rnd(i*3+1), x=(rnd(i*5+3)-.5)*(90+Math.abs(z)*1.15)+14; const g=(x-.22)/(4.45-z); if (g>-.03&&g<.185&&z>-205||!clear(x,z,4+.035*Math.abs(z))||rnd(Math.floor(x/26)*7+Math.floor(z/30)*13)<.48) continue; far.push(tree(x,z,.50+.45*rnd(i+5),i*1.3)); } crowns(parent,far,o=>airy(u,o),{ tone:1.15 });
  const bush=[]; for (let i=0; i<26; i++) { const x=-12.5+i*1.13; if (x>-.6&&x<4.4) continue; bush.push([x,-.1,-11.9+.25*Math.sin(i*2.2),i*2.1,.58,.66+.12*rnd(i),.52]); } crowns(parent,bush,o=>airy(u,o),{ shrub:true,tone:1.2,seed:3 });
}
