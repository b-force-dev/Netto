/* Een snelweg door een avondlijk heuvelland, in meters. De kijker hangt boven x = 0, z = 0 en kijkt naar -z; d is de afstand vooruit.
   Het land wordt één keer uitgerekend: akkers, heggen, bossen en de lange schaduwen staan daarna op één plaatje. */
import * as THREE from 'three';
import { join, noise } from '../clay.js';
import { shine } from '../craft.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { HEX, grit } from './optics.js';
import { tree, poplar } from './farmstead.js';
import { grove } from './treecards.js';
import { lean } from './leanparts.js';

export const EYE=13, MED=2.2, LANES=[4.4,8.0], REST=11.1, EDGE=12.4, SUN=V(-.86,.24,-.40).normalize();
const D0=20, D1=5600, U0=.86, OFF=14, mix=(a,b,k)=>a+(b-a)*k, bake=lean({ round:.5 });

/* ---------- het verloop van de weg ---------- */
const LEVEL=[[20,0],[35,0],[55,-.7],[100,-6.5],[200,-17],[400,-29],[800,-30],[1400,14],[2000,74],[2500,96],[3300,70],[4300,120],[5600,190]].map(([d,y])=>[Math.log(d),y]);
function level(d) {
  const l=Math.log(Math.max(20,Math.min(5600,d))); let i=1; while (i<LEVEL.length-1&&LEVEL[i][0]<l) i++; const p=LEVEL[i-1], q=LEVEL[i], o=LEVEL[Math.max(0,i-2)], r=LEVEL[Math.min(LEVEL.length-1,i+1)], h=q[0]-p[0], t=(l-p[0])/h;
  const a=(q[1]-o[1])/(q[0]-o[0]||1)*h, b=(r[1]-p[1])/(r[0]-p[0]||1)*h, t2=t*t, t3=t2*t; return p[1]*(2*t3-3*t2+1)+a*(t3-2*t2+t)+q[1]*(3*t2-2*t3)+b*(t3-t2);
}
export const bend=d=>d*mix(.025,.215,smooth(32,190,d))*Math.sin(2.55*Math.log(d/31));
// Vaste stappen van een meter langs de weg.
export const PATH=(()=>{ const out=[]; let d=D0; while (d<2480) { const e=.05*d**.5, x=bend(d), dx=(bend(d+e)-x)/e, y=level(d), dy=(level(d+e)-y)/e, l=Math.sqrt(1+dx*dx+dy*dy); out.push([x,y,-d,dx/l,dy/l,-1/l,d]); d+=1/l; } return out; })();
/* Plek op s meter langs de weg, a meter opzij (min = links). De richting wijst van ons af. */
export function along(s,a,o={}) { const i=Math.max(0,Math.min(PATH.length-2,s|0)), k=Math.min(1,s-i), p=PATH[i], q=PATH[i+1], tx=p[3]+(q[3]-p[3])*k, tz=p[5]+(q[5]-p[5])*k, l=Math.sqrt(tx*tx+tz*tz); o.x=p[0]+(q[0]-p[0])*k-tz/l*a; o.y=p[1]+(q[1]-p[1])*k+.05+.0005*p[6]; o.z=p[2]+(q[2]-p[2])*k+tx/l*a; o.tx=tx/l; o.tz=tz/l; o.ty=p[4]; o.d=p[6]; return o; }

/* ---------- het land ---------- */
const field=(x,d)=>[x*d**-.55,d**.45/.45], SEEDS=64, SEED=new Float32Array(SEEDS*SEEDS*4).map((_,i)=>rnd(i*1.37+3)), CELL=3.3;
function edgeOf(x,d) { // afstand tot de rand van de akker, in akkermaat
  const [p,q]=field(x,d), u=p/CELL, v=q/CELL, i=Math.floor(u), j=Math.floor(v); let a=9, b=9; for (let y=-1; y<2; y++) for (let k=-1; k<2; k++) { const o=((((j+y)%64)+64)%64*64+(((i+k)%64)+64)%64)*4, r=Math.hypot(i+k+.12+.76*SEED[o]-u,j+y+.12+.76*SEED[o+1]-v); if (r<a) { b=a; a=r; } else if (r<b) b=r; } return b-a;
}
const wood=(x,d)=>{ const [p,q]=field(x,d); return noise(p*.16+31,2.5,q*.16+7)*.7+noise(p*.5+3,8.5,q*.5)*.3; };
/* Niets mag de weg verderop bedekken: hoe hoog mag het op deze plek zijn voordat het voor een later stuk weg staat? */
const EYEX=-4.4, VIEW=(()=>{ const bins=Array.from({ length:360 },()=>[]); for (let i=0; i<PATH.length; i+=4) { const p=PATH[i], q=(p[0]-EYEX)/p[6], v=(p[1]-1-EYE)/p[6], w=15/p[6]; for (let b=Math.max(0,Math.floor((q-w-.05+.9)*200)); b<=Math.min(359,(q+w+.05+.9)*200); b++) bins[b].push([p[6],v,q,w]); } return bins; })();
function roof(x,d) { const q=(x-EYEX)/d, list=VIEW[Math.max(0,Math.min(359,Math.floor((q+.9)*200)))]; let top=1; for (let i=list.length-1; i>=0; i--) { const [e,v,c,w]=list[i]; if (e<d*1.10+12) break; const o=Math.abs(q-c)-w, y=v+(o>0?o*o*22:0); if (y<top) top=y; } return EYE+top*d; }
function height(x,d) {
  const near=Math.abs(x-bend(d)), [p,q]=field(x,d), free=smooth(15+.012*d,50+.10*d,near), big=noise(p*.115+4.2,3.3,q*.115+1.7)-.42, small=noise(p*.33+9,6.1,q*.33+2)-.5, far=smooth(1900,4200,d);
  const y=level(d)+free*d**.55*(1.75*big+.42*small)*(1+far*1.1)+free*Math.min(14,.05*Math.max(0,near-30))*smooth(1500,200,d);
  if (near<17) return Math.min(y,level(d))-.30*smooth(17,13.5,near); return d<2300?Math.min(y,Math.max(roof(x,d)-.5,level(d)-26)):y;
}
const V1=Math.log(D1/D0), toD=v=>D0*Math.exp(v*V1), COLS=196, ROWS=236;
function land() {
  const pos=[], uv=[], idx=[], H=new Float32Array((COLS+1)*(ROWS+1));
  for (let j=0; j<=ROWS; j++) { const v=j/ROWS, d=toD(v); for (let i=0; i<=COLS; i++) { const t=i/COLS*2-1, u=U0*(.62*t+.38*t*t*t), x=u*(d+OFF), y=height(x,d); H[j*(COLS+1)+i]=y; pos.push(x,y,-d); uv.push(i/COLS,v); } }
  // Vlak bij de weg elk vakje, verderop per vier; op de grens sluiten ze op elkaar aan.
  const W=COLS+1, at=(i,j)=>j*W+i, fine=(i,j)=>{ if (i<0||j<0||i>=COLS||j>=ROWS) return false; for (const a of [0,1,2]) for (const b of [0,2]) { const k=at(i+a,j+b)*3, d=-pos[k+2]; if (Math.abs(pos[k]-bend(d))<17+.012*d) return true; } return false; };
  for (let j=0; j<ROWS; j+=2) for (let i=0; i<COLS; i+=2) {
    if (fine(i,j)) { for (const a of [0,1]) for (const b of [0,1]) { const p=at(i+a,j+b), q=p+W; idx.push(p,p+1,q,p+1,q+1,q); } continue; }
    const loop=[at(i,j)]; if (fine(i,j-2)) loop.push(at(i+1,j)); loop.push(at(i+2,j)); if (fine(i+2,j)) loop.push(at(i+2,j+1)); loop.push(at(i+2,j+2)); if (fine(i,j+2)) loop.push(at(i+1,j+2)); loop.push(at(i,j+2)); if (fine(i-2,j)) loop.push(at(i,j+1));
    if (loop.length===4) idx.push(loop[0],loop[1],loop[3],loop[1],loop[2],loop[3]); else loop.forEach((p,k)=>idx.push(at(i+1,j+1),p,loop[(k+1)%loop.length])); }
  // De stand van het land komt van het hele raster, dus het licht blijft even fijn.
  const nor=[], up=V(); for (let j=0; j<=ROWS; j++) for (let i=0; i<=COLS; i++) { const l=at(Math.max(0,i-1),j)*3, r=at(Math.min(COLS,i+1),j)*3, n=at(i,Math.max(0,j-1))*3, f=at(i,Math.min(ROWS,j+1))*3, ax=pos[r]-pos[l], ay=pos[r+1]-pos[l+1], az=pos[r+2]-pos[l+2], bx=pos[f]-pos[n], by=pos[f+1]-pos[n+1], bz=pos[f+2]-pos[n+2]; up.set(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx).normalize(); nor.push(up.x,up.y,up.z); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setIndex(idx);
  const h=new THREE.DataTexture(H,COLS+1,ROWS+1,THREE.RedFormat,THREE.FloatType); h.needsUpdate=true; return { g,h };
}

const MAPS=`const float D0=${D0}., V1=${V1.toFixed(6)}, U0=${U0}, OFF=${OFF}.;
  float solveT(float w){ float t=w; for (int i=0; i<5; i++) t-=(.62*t+.38*t*t*t-w)/(.62+1.14*t*t); return t; }
  vec2 toMap(vec2 p){ return vec2(solveT(p.x/(p.y+OFF)/U0)*.5+.5,log(p.y/D0)/V1); }
  vec2 fromMap(vec2 m){ float d=D0*exp(m.y*V1), t=m.x*2.-1.; return vec2(U0*(.62*t+.38*t*t*t)*(d+OFF),d); }\n`;
const PAINT=`varying vec2 vUv; uniform sampler2D uH, uSeed, uGrit; uniform vec3 uSunDir; ${HEX} ${MAPS}
  float high(vec2 p){ vec2 m=toMap(p)*vec2(${COLS}.,${ROWS}.), i=floor(m), f=m-i; ivec2 a=ivec2(clamp(i,vec2(0.),vec2(${COLS-1}.,${ROWS-1}.)));
    return mix(mix(texelFetch(uH,a,0).r,texelFetch(uH,a+ivec2(1,0),0).r,f.x),mix(texelFetch(uH,a+ivec2(0,1),0).r,texelFetch(uH,a+ivec2(1,1),0).r,f.x),f.y); }
  void main(){ vec2 p=fromMap(vUv); float d=p.y; vec2 q=vec2(p.x*pow(d,-.55),pow(d,.45)/.45), c=q/${CELL}, id=floor(c); float a=9., b=9.; vec4 best=vec4(0.);
    for (int y=-1; y<2; y++) for (int x=-1; x<2; x++) { vec2 o=id+vec2(x,y); vec4 s=texelFetch(uSeed,ivec2(mod(o,64.)),0); float r=length(o+.12+.76*s.xy-c); if (r<a) { b=a; a=r; best=s; } else if (r<b) b=r; }
    vec4 g=texture2D(uGrit,q*.021), f=texture2D(uGrit,q*.17), e=texture2D(uGrit,p*.05); float k=best.z, turn=best.w*3.1416, rows=dot(q,vec2(cos(turn),sin(turn)));
    vec3 col=k<.22?hex(196.,160.,84.):k<.40?hex(104.,132.,62.):k<.54?hex(214.,188.,122.):k<.68?hex(82.,112.,54.):k<.78?hex(134.,102.,72.):k<.87?hex(124.,102.,156.):hex(142.,150.,70.);
    float line=.5+.5*sin(rows*(k>.54&&k<.68||k>.78?26.:14.)), lined=k<.40&&k>.22?.05:.26; col*=(.86+.3*f.r)*(1.-lined*line*smoothstep(1500.,500.,d));
    col=mix(col,hex(150.,136.,84.),smoothstep(.50,.75,g.g)*.30); col=mix(col,hex(56.,74.,40.),smoothstep(.085,.035,b-a)*.85);
    float n=.7*texture2D(uGrit,q*.010+.2).r+.3*f.g;
    vec2 E=vec2(max(.6,d*.006),0.); float h=high(p), hx=high(p+E.xy)-high(p-E.xy), hz=high(p+E.yx)-high(p-E.yx), cave=(high(p+E.xy*3.)+high(p-E.xy*3.)+high(p+E.yx*3.)+high(p-E.yx*3.)-4.*h)/(E.x*12.);
    // De zon staat laag: loop langs de straal en kijk of er een heuvel in de weg staat.
    float vis=1., t=max(1.,d*.012); for (int i=0; i<46; i++) { vec2 w=p+vec2(uSunDir.x,-uSunDir.z)*t; if (abs(w.x)/(w.y+OFF)>U0*.99||w.y>5400.) break; vis=min(vis,.5+(h+uSunDir.y*t-high(w))/(t*.045)+.0); t*=1.13; }
    col*=1.-clamp(cave*2.2,-.18,.45); gl_FragColor=vec4(sqrt(col),clamp(vis,0.,1.)); }`;

/* ---------- bomen en huizen ---------- */
function scatter() {
  const near=[], half=[], far=[], tall=[]; let i=0;
  while (i<15000&&far.length<2100) { i++; const v=rnd(i*2.1+.3)**.86, d=toD(.02+.86*v), u=(rnd(i*3.7+5)*2-1)*.80, x=u*(d+OFF), o=Math.abs(x-bend(d)); if (o<17+.012*d+2) continue; const w=wood(x,d), e=edgeOf(x,d); if (!(w>.585||(e<.075&&rnd(i*5.1)<.62)||(o<30+.02*d&&rnd(i*1.9)<.10))) continue;
    const s=(1.35+1.1*rnd(i*7.3))*(1+Math.min(1.5,d/1300)), y=height(x,d); if (d<74||y+s*3.9>Math.min(roof(x-s*1.6,d),roof(x+s*1.6,d))) continue; (d<150&&near.length<40?near:d<400&&half.length<210?half:far).push([x,y,-d,s,rnd(i),d]); }
  for (const [d0,off,n,gap] of [[150,-34,12,11],[330,40,16,17],[620,-60,16,26]]) for (let k=0; k<n; k++) { const d=d0+k*gap, x=bend(d)+off; if (height(x,d)+10>roof(x,d)) continue; tall.push([x,height(x,d),-d,1.5+.4*rnd(k+d0),rnd(k*3+d0),d]); }
  return { near,half,far,tall };
}
const clump=()=>{ const g=new THREE.SphereGeometry(1,8,6), P=g.attributes.position, tint=[]; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), b=1+.55*(noise(x*2.2+4,y*2.2,z*2.2)-.5); P.setXYZ(i,x*b*1.7,1.9+y*b*1.75,z*b*1.7); const l=(.45+.55*clamp(y*.6+.5))*(1+.5*(b-1)); tint.push(.135*l,.20*l,.075*l); } g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.computeVertexNormals(); return join([[g,null]]); };
const LAMP=-1;
const house=(w,l,h,tone,roof)=>bake((g,{ box,plate })=>{ box(g,tone,0,h/2-1,0,w,h+2,l); const p=plate(g,tone,[[-w/2,0],[w/2,0],[0,w*.42]],l-.02,0); p.position.y=h; for (const s of [-1,1]) { const f=box(g,roof,s*w*.262,h+w*.20,0,w*.70,.28,l+1); f.rotation.z=-s*.70; } box(g,'#8d6a58',w*.2,h+w*.42,l*.22,.9,2.0,.9); for (let i=0; i<3; i++) for (const s of [-1,1]) shine(box(g,(i*7+w|0)%3?'#ffc676':'#4a4a58',s*(w/2+.02),h*.52,(i-1)*l*.30,.06,1.3,1.1),(i*7+w|0)%3?LAMP:.4); for (const x of [-.26,.26]) shine(box(g,'#ffc676',x*w,h*.52,l/2+.02,1.1,1.3,.06),LAMP); });
const church=()=>bake((g,{ box,plate,disc })=>{ const w='#e4d3b8', r='#7d5a50'; box(g,w,0,5,-9,10,14,20); const p=plate(g,w,[[-5,0],[5,0],[0,4.6]],20,0); p.position.set(0,12,-9); for (const s of [-1,1]) { const f=box(g,r,s*2.62,14.2,-9,7.2,.35,21); f.rotation.z=-s*.74; } box(g,w,0,9,4,6.4,22,6.4); box(g,'#cbb798',0,20,4,6.9,.6,6.9); disc(g,r,0,27,4,4.6,14,.05,4).rotation.y=Math.PI/4; for (const [x,z,t] of [[0,7.25,0],[3.25,4,1],[-3.25,4,1]]) shine(box(g,'#ffcf86',x,16.6,z,t?.08:1.6,3,t?1.6:.08),LAMP); for (let i=0; i<4; i++) for (const s of [-1,1]) shine(box(g,'#ffcf86',s*5.03,6.6,-15.5+i*4.4,.08,4,1.3),LAMP); });
const VILLAGES=[[330,118,13],[560,-190,15],[980,250,16],[1500,-250,12]];

/* ---------- alles neerzetten ---------- */
export function highway(parent,lit) {
  const all=new THREE.Group(); parent.add(all); const { g,h }=land(), o=new THREE.Object3D(), c=new THREE.Color();
  const target=new THREE.WebGLRenderTarget(2048,1536,{ depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:8 }), seeds=new THREE.DataTexture(SEED,SEEDS,SEEDS,THREE.RGBAFormat,THREE.FloatType); seeds.needsUpdate=true;
  const sunlit=s=>{ s.uniforms.uMap={ value:target.texture }; s.uniforms.uGrit={ value:grit() }; };
  const soil=new THREE.MeshStandardMaterial({ roughness:.95 }); soil.onBeforeCompile=s=>{ sunlit(s); s.vertexShader='varying vec2 vM; varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvM=uv; vW=position;');
    s.fragmentShader='varying vec2 vM; varying vec3 vW; uniform sampler2D uMap, uGrit; float vis;\n'+s.fragmentShader.replace('#include <color_fragment>',`vec4 q=texture2D(uMap,vM); vis=q.a; vec4 e=texture2D(uGrit,vW.xz*.19), e2=texture2D(uGrit,vW.xz*.043); float close=smoothstep(170.,24.,-vW.z); diffuseColor.rgb=q.rgb*q.rgb*mix(1.,.45+.62*e.r+.5*e2.g+.35*e.a-.15,close);`)
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse*=vis; reflectedLight.directSpecular*=vis;'); };
  const earth=new THREE.Mesh(g,soil); earth.receiveShadow=true; earth.frustumCulled=false; all.add(earth);

  // Het wegdek: strepen, sporen en naden worden per punt getekend, ver weg vanzelf zachter.
  const rows=[]; for (let s=0; s<PATH.length-2; s+=Math.max(1.2,PATH[s|0][6]*.012)) rows.push(s); const A=[-EDGE-.6,-EDGE,-6.2,-MED-.15,-MED+.1,0,MED-.1,MED+.15,6.2,EDGE,EDGE+.6], pos=[], own=[], idx=[], t={}; rows.forEach((s,j)=>A.forEach((a,i)=>{ along(s,a,t); const lift=Math.abs(a)<MED?.14*(1-(a/MED)**2)+.03:Math.abs(a)>EDGE?-.12:0; pos.push(t.x,t.y+lift,t.z); own.push(a,s); if (j<rows.length-1&&i<A.length-1) { const p=j*A.length+i, q=p+A.length; idx.push(p,p+1,q,p+1,q+1,q); } }));
  const rg=new THREE.BufferGeometry(); rg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); rg.setAttribute('aRoad',new THREE.Float32BufferAttribute(own,2)); rg.setIndex(idx); rg.computeVertexNormals();
  const tar=new THREE.MeshStandardMaterial({ roughness:.86,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6 }), glow={ value:0 }, front={ value:0 }; tar.onBeforeCompile=s=>{ sunlit(s); Object.assign(s.uniforms,{ uGlow:glow,uFront:front }); s.vertexShader='attribute vec2 aRoad; varying vec2 vR; varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=aRoad; vW=position;');
    s.fragmentShader=`varying vec2 vR; varying vec3 vW; uniform sampler2D uMap, uGrit; uniform float uGlow, uFront; float vis; ${HEX} ${MAPS} float bar(float x,float w,float f){ return clamp((w+f*.5-abs(x))/f,0.,1.)*min(1.,2.*w/f+.0); }\n`+s.fragmentShader.replace('#include <color_fragment>',`float a=abs(vR.x), side=sign(vR.x), fa=max(fwidth(vR.x),.004), fs=max(fwidth(vR.y),.01); vis=texture2D(uMap,toMap(vec2(vW.x,-vW.z))).a;
        vec4 n=texture2D(uGrit,vec2(vR.x*.11,vR.y*.035)), m=texture2D(uGrit,vW.xz*.31); float lane=min(abs(a-4.4),abs(a-8.)), track=exp(-pow((lane-.82)/.28,2.));
        vec3 q=hex(92.,88.,94.)*(.80+.32*n.r+.22*m.a-.12)*(1.-.17*track); q*=a>9.8?1.12:1.; q*=1.-.35*bar(a-6.05-.0,.03,fa)-.30*smoothstep(.80,.86,texture2D(uGrit,vec2(floor(vR.y/47.)*.37+side*.2,floor(a/3.7)*.31)).g)*step(2.6,a)*step(a,9.8);
        float dash=clamp((1.5+fs*.5-abs(mod(vR.y,12.)-6.))/fs,0.,1.); dash=mix(dash,.25,smoothstep(4.,12.,fs)); float white=max(bar(a-2.62,.075,fa),max(bar(a-9.8,.11,fa),bar(a-6.2,.065,fa)*dash)); q=mix(q,hex(236.,230.,216.)*(.86+.2*m.r),white*.92);
        vec3 weed=mix(hex(108.,118.,58.),hex(158.,142.,84.),n.g)*(.55+.7*m.r); q=mix(q,weed,smoothstep(2.28,2.12,a)+smoothstep(12.35,12.6,a+.25*(m.r-.5))); diffuseColor.rgb=q;`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\nreflectedLight.directDiffuse*=vis; reflectedLight.directSpecular*=vis; { float jam=smoothstep(uFront,uFront-14.-uFront*.05,vR.y)*step(vR.x,0.)*smoothstep(2.,3.,a)*smoothstep(11.5,8.6,a); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.42)*uGlow*jam*.75+diffuseColor.rgb*vec3(1.,.12,.06)*uGlow*step(0.,vR.x)*smoothstep(2.,3.,a)*smoothstep(12.,9.,a)*.30; }`); };
  const road=new THREE.Mesh(rg,tar); road.receiveShadow=true; road.frustumCulled=false; all.add(road);

  // Vangrail langs de buitenkant en bloeiende struiken in de middenberm.
  const steel=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.5,metalness:.1 }), rail=(()=>{ const list=[]; for (const a of [-13.3,13.3]) { const pos=[], idx=[]; let j=0; for (let s=0; s<620; s+=2+s*.012,j++) { along(s,a,t); for (const y of [.48,.60,.72,.84]) pos.push(t.x-Math.sign(a)*t.tz*-(y===.60||y===.72?.05:0),t.y+y-.08,t.z); if (j) for (let k=0; k<3; k++) { const p=(j-1)*4+k, q=p+4; idx.push(p,p+1,q,p+1,q+1,q); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); list.push([g,'#c3c2c4']); } for (let s=2; s<330; s+=4) for (const a of [-13.38,13.38]) { along(s,a,t); list.push([new THREE.BoxGeometry(.09,1.1,.12).translate(t.x,t.y+.15,t.z),'#8f8f96']); } return join(list); })();
  steel.side=THREE.DoubleSide; const guard=new THREE.Mesh(rail,steel); guard.castShadow=guard.receiveShadow=true; all.add(guard);

  // Blad: vlekken licht en donker over de kroon, zodat het geen gladde bollen zijn.
  const flora=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95 }); flora.onBeforeCompile=s=>{ s.uniforms.uGrit={ value:grit() }; s.vertexShader='varying vec3 vL; varying float vFar;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=(instanceMatrix*vec4(position,1.)).xyz; vFar=-vL.z;'); s.fragmentShader='uniform sampler2D uGrit; varying vec3 vL; varying float vFar;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec4 a=texture2D(uGrit,vL.xy*.21+vL.z*.07), b=texture2D(uGrit,vL.zy*.33+vL.x*.11); float leaf=a.g*.5+b.r*.5; diffuseColor.rgb*=mix(1.,.42+1.25*smoothstep(.34,.70,leaf)+.35*(a.a-.5),smoothstep(700.,120.,vFar));'); }; const many=(geo,list,mat=flora,shadow=false)=>{ const m=new THREE.InstancedMesh(geo,mat,list.length); list.forEach(([x,y,z,s,r=0,,tint],i)=>{ o.position.set(x,y-.25*s*.2,z); o.rotation.set(0,r*6.283,0); o.scale.set(s,s*(.85+.3*((r*7.7)%1)),s); o.updateMatrix(); m.setMatrixAt(i,o.matrix); const k=.8+.45*((r*13.3)%1); m.setColorAt(i,tint?c.set(tint):c.setRGB(k*(1+.5*((r*5.1)%1)),k,k*.9)); }); m.frustumCulled=false; m.castShadow=m.receiveShadow=shadow; all.add(m); return m; };
  const spots=scatter(), leafy={ uniforms:{ uGrit:{ value:grit() } },head:'uniform sampler2D uGrit;',colour:'vec4 a=texture2D(uGrit,leafAt.xy*.21+leafAt.z*.07), b=texture2D(uGrit,leafAt.zy*.33+leafAt.x*.11); diffuseColor.rgb*=mix(1.,.42+1.25*smoothstep(.34,.70,a.g*.5+b.r*.5)+.35*(a.a-.5),smoothstep(700.,120.,-leafAt.z));' };
  const woods=(geo,list,wide,high,turns)=>grove(all,[geo],list.map(([x,y,z,s,r])=>{ const k=.8+.45*((r*13.3)%1); return [x,y-.05*s,z,s,s*(.85+.3*((r*7.7)%1)),r,[k*(1+.5*((r*5.1)%1)),k,k*.9]]; }),{ ...leafy,wide,high,turns });
  woods(tree(2,1,14),spots.near,256,320,4); woods(tree(5,1,8),spots.half,128,160,4); woods(clump(),spots.far,64,64,4); woods(poplar(),spots.tall,64,192,2);
  const bush=(rich=true)=>{ const list=[], leaf=new THREE.SphereGeometry(1,rich?7:5,rich?5:4), petal=new THREE.OctahedronGeometry(1,0); for (let k=0; k<(rich?6:4); k++) { const a=k*2.4, r=k?.45:0; const q=leaf.clone(), P=q.attributes.position; for (let i=0; i<P.count; i++) { const b=1+.5*(noise(P.getX(i)*3+k,P.getY(i)*3,P.getZ(i)*3)-.5); P.setXYZ(i,Math.sin(a)*r+P.getX(i)*b*.48,.55+.16*(k%3)+P.getY(i)*b*.5,Math.cos(a)*r*1.25+P.getZ(i)*b*.5); } q.computeVertexNormals(); list.push([q,k%2?'#5c7440':'#4b6636']); } for (let k=0; k<(rich?30:11); k++) { const a=k*2.399, h=rnd(k*3)*.95-.1, r=(.62+.12*rnd(k))*Math.sqrt(Math.max(.1,1-h*h*.8)); list.push([petal.clone().scale(rich?.065:.09,rich?.05:.07,rich?.065:.09).translate(Math.sin(a)*r*.95,.72+h*.55,Math.cos(a)*r*1.12),k%4?'#ec86a8':'#fff0ee']); } return join(list); };
  const beds=[]; for (let s=0,i=0; s<420; s+=2.2+s*.010+2.4*rnd(i),i++) { if (s>6&&s<21) continue; if (rnd(i*3.3)<.16) continue; along(s,(rnd(i*2)-.5)*1.3,t); beds.push([t.x,t.y+.12,t.z,.95+.5*rnd(i*5),rnd(i*7)]); } many(bush(),beds.slice(0,14),flora,true); many(bush(false),beds.slice(14),flora,true);
  // Graspollen langs de berm.
  const tuft=(n,w)=>{ const pos=[], tint=[], idx=[]; for (let k=0; k<n; k++) { const a=k*2.4, h=.35+.45*rnd(k+2), q=pos.length/3; for (const [s,v] of [[-1,0],[1,0],[0,1]]) { pos.push(Math.sin(a)*(.10+.35*v*h)+Math.cos(a)*s*w,h*v,Math.cos(a)*(.10+.35*v*h)-Math.sin(a)*s*w); const l=.55+.75*v; tint.push((.20+.10*(k%3))*l,.27*l,.085*l); } idx.push(q,q+1,q+2); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); return join([[g,null]]); };
  const grass=[]; for (let i=0; i<9000&&grass.length<3200; i++) { const s=rnd(i*1.9)**1.5*150, k=rnd(i*3.1), a=(rnd(i*7.7)<.5?-1:1)*(12.7+k*k*24); along(s,a,t); const y=k<.05?t.y:height(t.x,-t.z); if (rnd(i*2.7)<.2) { along(s,(rnd(i)-.5)*3.6,t); grass.push([t.x,t.y+.1,t.z,.35+.3*rnd(i*9),rnd(i*4)]); } else grass.push([t.x,y,t.z,.55+.7*rnd(i*9),rnd(i*4)]); } const straw=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:1,side:THREE.DoubleSide }); for (const [n,w,a,b] of [[13,.055,0,44],[6,.10,44,1e4]]) many(tuft(n,w),grass.filter(q=>-q[2]>=a&&-q[2]<b),straw).receiveShadow=true;
  // Dorpen met licht achter de ramen.
  const homes=[[house(9,13,5,'#e6d5ba','#8e5a48'),[]],[house(11,10,6.5,'#d9c0a0','#7f4e44'),[]]], spires=[]; for (const [d,off,n] of VILLAGES) { const cx=bend(d)+off; for (let k=0; k<n; k++) { const a=k*2.4+d, r=(13+13*Math.sqrt(k))*(1+d/2600), x=cx+Math.sin(a)*r, e=d+Math.cos(a)*r*1.25; if (Math.abs(x-bend(e))<26||height(x,e)+9>roof(x,e)) continue; homes[k%2][1].push([x,height(x,e),-e,1+d/2400,(Math.round(rnd(k+d)*4)*.25+.04*rnd(k)),0,'#ffffff']); } spires.push([cx,height(cx,d),-d,1.15+d/2200,.06,0,'#ffffff']); }
  for (const [geo,list] of homes) many(geo,list,lit); many(church(),spires,lit);

  // Eenmalig: het land schilderen, en de schaduwen van de bomen eroverheen leggen.
  let done=false; function paint(r) {
    if (done) return; done=true; const scene=new THREE.Scene(), cam=new THREE.Camera(), quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ depthTest:false,depthWrite:false,uniforms:{ uH:{ value:h },uSeed:{ value:seeds },uGrit:{ value:grit() },uSunDir:{ value:SUN } },vertexShader:'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:PAINT })); quad.frustumCulled=false; quad.renderOrder=0;
    const list=[...spots.near,...spots.half,...spots.far,...spots.tall.map(p=>[p[0],p[1],p[2],p[3]*1.2])], sg=new THREE.InstancedBufferGeometry(); sg.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3)); sg.setIndex([0,1,2,0,2,3]); sg.setAttribute('aT',new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(p=>[p[0],-p[2],p[3]])),3)); sg.instanceCount=list.length;
    const dark=new THREE.Mesh(sg,new THREE.ShaderMaterial({ depthTest:false,depthWrite:false,transparent:true,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.SrcAlphaFactor,vertexShader:`attribute vec3 aT; varying vec2 q; ${MAPS} void main(){ vec2 away=normalize(vec2(${(-SUN.x).toFixed(3)},${SUN.z.toFixed(3)})), n=vec2(-away.y,away.x); q=vec2(position.x,position.y); vec2 p=aT.xy+(n*position.x*2.+away*(position.y*13.-1.8))*aT.z; p.y=max(p.y,21.); gl_Position=vec4(toMap(p)*2.-1.,0.,1.); }`,fragmentShader:'varying vec2 q; void main(){ float y=q.y*2.-1., k=smoothstep(1.,.55,length(vec2(q.x,y>0.?y:y*.98))); gl_FragColor=vec4(vec3(1.-.22*k*(1.-q.y)),1.-.88*k); }' })); dark.frustumCulled=false; dark.renderOrder=1; scene.add(quad,dark);
    const old=r.getRenderTarget(), auto=r.autoClear; r.setRenderTarget(target); r.clear(); r.render(scene,cam); r.setRenderTarget(old); r.autoClear=auto; }
  return { all,paint,glow,front,flora,height,level };
}
export { height,roof };
