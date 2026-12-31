/* De haven van New York op een heldere ochtend: lucht, water, de zuidpunt van Manhattan, een granieten kade, en het eiland van het beeld.
   Meters, water op y=0. De kade ligt rond het nulpunt, het eiland links achter, de stad recht vooruit op ruim twee kilometer. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { bake, shine } from '../craft.js';
import { join, noise } from '../clay.js';
import { tau } from './kit.js';
import { HEX, dome, grit, ripples } from './optics.js';
import { mirror } from './mirror.js';

export const KEY=V(.66,.50,.56).normalize(), QUAY=3.2, ISLE=V(-100,3,-330), CITY=-2500, FORT=9.5;
export const shared=()=>({ uSun:{ value:KEY },uTime:{ value:0 },uGrit:{ value:grit() },uWave:{ value:ripples() },uBack:{ value:0 },uHigh:{ value:0 } }); // uHigh: 1 = de rand van de ruimte; uBack: hoe ver de kijker van het onderwerp staat; nevel telt pas daarna
export const SKY=`uniform vec3 uSun; uniform float uTime, uBack, uHigh; uniform sampler2D uGrit; ${HEX}
  vec3 haze(vec3 d){ return mix(hex(176.,214.,232.),hex(255.,226.,190.),pow(max(dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5,0.),1.6)); }
  vec3 heaven(vec3 d){ float h=max(d.y,0.); vec3 c=haze(d); c=mix(c,hex(132.,198.,232.),smoothstep(.01,.16,h)); c=mix(c,hex(58.,146.,212.),smoothstep(.12,.42,h)); c=mix(c,hex(22.,84.,164.),smoothstep(.36,.95,h));
    vec2 p=d.xz/(h+.14); float a=texture2D(uGrit,p*vec2(.05,.12)+vec2(uTime*.0005,.62)).r, b=texture2D(uGrit,p*vec2(.16,.34)+.3).g; c=mix(c,hex(255.,246.,234.),smoothstep(.52,.80,a+.30*(b-.5))*smoothstep(.05,.20,h)*.5);
    c=mix(c,mix(hex(96.,160.,216.),hex(10.,26.,76.),smoothstep(.0,.42,h)),uHigh*.9*smoothstep(-.02,.14,d.y));
    return c+hex(255.,220.,170.)*pow(max(dot(d,uSun),0.),7.)*.35; }
  float veil(float far,float y){ return 1.-exp(-max(far-uBack-300.,0.)*.00026*(1.-.72*uHigh)*(.6+.7*exp(-max(y,0.)*.012))); }`;
export { dome };

/* ---------- de stad ---------- : losse blokken in één tekenopdracht. aAt: plek en maat, aTop: onderkant, bovenkant, soort, toeval. */
function blocks() {
  const at=[], top=[]; let s=3; const add=(x,z,w,d,y0,y1,kind,r)=>{ at.push(x,z,w,d); top.push(y0,y1,kind,r); };
  const tower=(x,z,w,d,h,kind)=>{ const r=rnd(s*5), n=kind===1?1+(rnd(s*3)>.6):h>120?3:h>60?2:1; let y=0, a=w, b=d; for (let i=0; i<n; i++) { const t=i===n-1?h:h*(.5+.22*i+.06*rnd(s+i)); add(x,z,a,b,y,t,kind,r); y=t; a*=.70; b*=.72; } if (h>150&&rnd(s*9)>.5) add(x,z,2.4,2.4,h,h*1.16,3,r); s++; };
  const hill=x=>60+190*Math.exp(-(((x-140)/260)**2))+90*Math.exp(-(((x-620)/160)**2))+60*Math.exp(-(((x+300)/160)**2));
  for (const [z,step,k] of [[0,58,.55],[-90,62,.85],[-200,70,1.1],[-340,80,1.25]]) for (let x=-560+30*rnd(-z); x<1000; x+=step*(.86+.3*rnd(s*7))) { const w=step*(.56+.26*rnd(s*2)), h=Math.max(22,hill(x)*k*(.42+.72*rnd(s*11)**1.2)); tower(x,CITY+z-22*rnd(s*13),w,w*(.8+.4*rnd(s)),h,rnd(s*17)>.52?1:rnd(s*19)>.5?2:0); }
  // De hoogste: een glazen toren die naar boven smaller wordt, met een mast.
  for (let i=0; i<9; i++) add(-20,CITY-120,64-i*2.7,64-i*2.7,i*46,(i+1)*46,1,.35); add(-20,CITY-120,5,5,414,541,3,.5);
  // Lage oevers links en rechts, tot ver buiten beeld.
  for (let i=0; i<300; i++) { const e=i%2?1:-1, q=rnd(i*3), a=e*(.42+1.3*q), R=(e>0?7300:3000)+1500*rnd(i*7), x=Math.sin(a)*R, z=-Math.cos(a)*R; add(x,z,40+90*rnd(i),40+60*rnd(i*2),0,14+46*rnd(i*5)**3+(rnd(i*11)>.93?70:0),rnd(i*13)>.7?1:0,rnd(i*17)); }
  for (let i=0; i<44; i++) { const e=i%2?1:-1, a=e*(.40+1.35*rnd(i*3+1)), R=(e>0?7600:3300)+900*rnd(i*7); add(Math.sin(a)*R,-Math.cos(a)*R,900,700,-4,5+4*rnd(i),4,rnd(i)); } add(140,CITY-260,1700,640,-4,4,4,.6);
  return { at,top,n:at.length/4 };
}
export function city(parent,u) {
  const { at,top,n }=blocks(), box=new THREE.BoxGeometry(1,1,1).translate(0,.5,0), g=new THREE.InstancedBufferGeometry(); g.index=box.index; g.attributes.position=box.attributes.position; g.attributes.normal=box.attributes.normal; g.instanceCount=n; g.setAttribute('aAt',new THREE.InstancedBufferAttribute(new Float32Array(at),4)); g.setAttribute('aTop',new THREE.InstancedBufferAttribute(new Float32Array(top),4));
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:u,vertexShader:'attribute vec4 aAt, aTop; varying vec3 w, n; varying vec4 l; void main(){ w=(modelMatrix*vec4(aAt.x+position.x*aAt.z,mix(aTop.x,aTop.y,position.y),aAt.y+position.z*aAt.w,1.)).xyz; n=normal; l=aTop; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader:`varying vec3 w, n; varying vec4 l; ${SKY}
    float bars(float x,float a,float b,float f){ float t=fract(x); return mix(smoothstep(a-f,a+f,t)*(1.-smoothstep(b-f,b+f,t)),b-a,smoothstep(.35,1.1,f*2.)); }
    void main(){ vec3 v=w-cameraPosition; float far=length(v); vec3 d=v/far; float side=abs(n.x)>.5?w.z:w.x, wide=l.z<.5?6.:l.z<1.5?3.6:5.; vec2 p=vec2(side/wide+l.w*7.,w.y/7.6), f=fwidth(p)*.75;
      vec3 sunny=hex(255.,228.,190.)*1.75*max(dot(n,uSun),0.), amb=mix(hex(96.,132.,176.),hex(170.,202.,226.),n.y*.5+.5)*.74, wall=l.z<.5?mix(hex(172.,112.,88.),hex(214.,186.,150.),l.w):l.z<1.5?mix(hex(70.,124.,158.),hex(120.,168.,186.),l.w):l.z<2.5?mix(hex(206.,190.,164.),hex(232.,220.,196.),l.w):l.z<3.5?hex(196.,204.,212.):mix(hex(96.,132.,92.),hex(140.,158.,120.),l.w);
      vec3 c=wall*(sunny+amb), r=reflect(d,n), gl=heaven(normalize(vec3(r.x,abs(r.y)+.05,r.z)));
      if (abs(n.y)<.5&&l.z<2.5) { float win=(l.z>.5&&l.z<1.5?bars(p.x,.08,.94,f.x)*bars(p.y,.14,.98,f.y):bars(p.x,.26,.76,f.x)*bars(p.y,.22,.80,f.y))*step(w.y,l.y-3.); c=mix(c,l.z>.5&&l.z<1.5?gl*.72+hex(14.,50.,80.)*.4:mix(hex(38.,62.,88.),gl,.35),win*(l.z>.5&&l.z<1.5?.86:.70)); }
      c=mix(c,haze(d),min(.86,veil(far,w.y))); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; parent.add(m); return m;
}

/* ---------- water ---------- */
export function water(parent,u) {
  return mirror(parent,{ geometry:new THREE.CircleGeometry(24000,48).rotateX(-Math.PI/2),uniforms:u,transparent:false,size:900,head:`uniform sampler2D uWave; ${SKY}`,shade:`
    vec2 p=w.xz; float s=max(1.,far*.028), l=log2(s), f=fract(l), z=exp2(-floor(l)); vec2 A=texture2D(uWave,p*z*vec2(.11,.16)+uTime*vec2(.012,.018)*z).rg, B=texture2D(uWave,p*z*vec2(.055,.08)+uTime*vec2(-.007,.010)*z).rg, C=texture2D(uWave,p*.013+uTime*.003).rg, n=(mix(A,B,f)-.5)*2.+(C-.5)*1.2;
    float gust=smoothstep(.34,.68,texture2D(uGrit,p*vec2(.0011,.0034)+uTime*vec2(.0007,0.)).r), down=clamp(-d.y,0.,1.); n*=.5+.8*gust;
    vec2 o=vec2(n.x*.012,n.y*.034); vec3 r=(mirrored(g,o)+mirrored(g,o*vec2(1.3,.35)+vec2(.002,-.018))+mirrored(g,o*vec2(.6,1.7)+vec2(-.002,.020)))/3.; float slope=clamp(down+n.y*.18,0.,1.), fres=.05+.95*pow(1.-slope,3.4);
    vec3 deep=mix(hex(12.,74.,112.),hex(24.,120.,140.),pow(down,.6)); c=mix(deep,r*vec3(.86,.95,1.),clamp(fres*.92+.06,0.,.92)); c+=hex(255.,236.,206.)*pow(max(n.x*.75+n.y*.3-.16,0.),2.)*.55; c=mix(c,haze(d),min(.92,veil(far,0.)));` });
}

/* ---------- steen, gras en bomen ---------- : aGloss kiest de soort. 0 gewoon, 1 straatstenen, 2 muur van graniet, 3 gras. */
export function ground(u) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.88 }); m.onBeforeCompile=s=>{ s.uniforms.uGrit=u.uGrit; s.vertexShader='attribute float aGloss; varying float vK; varying vec3 vW, vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvK=aGloss; vW=(modelMatrix*vec4(position,1.)).xyz; vO=normal;');
    s.fragmentShader='varying float vK; varying vec3 vW, vO; uniform sampler2D uGrit;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { vec2 p=vK>1.5&&vK<2.5?vec2(abs(vO.x)>.6?vW.z:vW.x,vW.y):vW.xz; float a=texture2D(uGrit,p*.31).r, b=texture2D(uGrit,p*2.7).a, e=texture2D(uGrit,p*19.).a, q=texture2D(uGrit,p*83.).g; diffuseColor.rgb*=.70+.24*a+.20*b+.22*e+.16*q;
        if (vK>.5&&vK<2.5) { vec2 z=vK<1.5?vec2(1.5,.9):vec2(2.4,.80), g=p/z; g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g), t=abs(fract(g)-.5)*z, w=fwidth(p)*.8+.006; float seam=max(smoothstep(z.x*.5-w.x-.012,z.x*.5-.004,t.x),smoothstep(z.y*.5-w.y-.012,z.y*.5-.004,t.y)); seam*=1.-smoothstep(.3,1.4,max(w.x,w.y)); float r=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453); diffuseColor.rgb*=(.86+.26*r)*(1.-.50*seam); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.1,.97,.88),step(.72,r)); if (vK>1.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.085,.05),smoothstep(1.7,.2,vW.y+a)*.85); }
        if (vK>2.5) diffuseColor.rgb*=.72+.6*texture2D(uGrit,p*.05).g; }`); }; m.customProgramCacheKey=()=>'havensteen'; return m;
}
const tag=(g,k)=>{ g.setAttribute('aGloss',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(k),1)); return g; };
const PALE='#d9cbb2', WARM='#c4ae8c', LAWN='#7fa94e';
const block=(w,h,d,x,y,z,k=0,c=PALE)=>[tag(new THREE.BoxGeometry(w,h,d).translate(x,y,z),k),c];
// Een plat vlak met een rand: punten in x en z.
const slab=(pts,y0,y1,top,side,k=[1,2])=>{ const s=new THREE.Shape(pts.map(([x,z])=>new THREE.Vector2(x,-z))), a=new THREE.ShapeGeometry(s).rotateX(-Math.PI/2).translate(0,y1,0), pos=[], nor=[], idx=[], mid=pts.reduce((q,[x,z])=>[q[0]+x/pts.length,q[1]+z/pts.length],[0,0]); pts.forEach(([x,z],i)=>{ let a=[x,z], b=pts[(i+1)%pts.length]; const e=(a,b)=>[a[1]-b[1],b[0]-a[0]]; if (e(a,b)[0]*(a[0]+b[0]-2*mid[0])+e(a,b)[1]*(a[1]+b[1]-2*mid[1])<0) [a,b]=[b,a]; const n=e(a,b), l=Math.hypot(...n), q=pos.length/3; pos.push(a[0],y0,a[1],b[0],y0,b[1],b[0],y1,b[1],a[0],y1,a[1]); for (let k=0; k<4; k++) nor.push(n[0]/l,0,n[1]/l); idx.push(q,q+1,q+2,q,q+2,q+3); }); const w=new THREE.BufferGeometry(); w.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); w.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); w.setIndex(idx); return [[tag(a,k[0]),top],[tag(w,k[1]),side]]; };
const loop=(n,r)=>Array.from({ length:n },(_,i)=>{ const a=-i/n*tau, k=r(i,a); return [Math.sin(a)*k,Math.cos(a)*k]; });

// De kade: straatstenen met een brede dekrand van graniet en daaronder de muur in het water.
export const EDGE={ x:15,z:-6.5 };
export function quay() {
  const { x,z }=EDGE, L=[...slab([[-x,z],[-x,70],[x,70],[x,z]],-3,QUAY,WARM,PALE)]; const rim=(w,d,X,Z)=>L.push(block(w,.34,d,X,QUAY-.05,Z,0,'#e6dac2')); rim(2*x+.5,.9,0,z+.2); for (const s of [-1,1]) rim(.9,76,s*(x-.2),z+38); return join(L);
}
// Hek, lantaarns, meerpalen en een bankje: alles waaraan je de maat herkent.
export const rails=()=>bake((g,{ box,rod,disc,ball,lathe,curve })=>{
  const iron='#26443f', y=QUAY+.12, { x,z }=EDGE, line=(a,b,n)=>{ const p=(k,h)=>[a[0]+(b[0]-a[0])*k,y+h,a[1]+(b[1]-a[1])*k]; for (const h of [1.05,.60,.18]) shine(rod(g,iron,p(0,h),p(1,h),h>1?.035:.018),.4); for (let i=0; i<=n; i++) { const q=p(i/n,0); shine(disc(g,iron,q[0],y+.54,q[2],.034,1.08,.028,8),.4); ball(g,iron,q[0],y+1.12,q[2],.05); } };
  line([-x+.25,z+.25],[x-.25,z+.25],15); for (const s of [-1,1]) line([s*(x-.25),z+.25],[s*(x-.25),18],12);
  for (const X of [-9.4,9.4]) { const p=[[.24,0],[.24,.12],[.15,.20],[.11,.5],[.075,.62],[.06,3.3],[.10,3.36],[.05,3.44]]; const l=lathe(g,iron,p,14); l.position.set(X,QUAY,z+1.5); shine(l,.4); shine(ball(g,'#fff2cf',X,QUAY+3.72,z+1.5,.27,.30,.27),.6); lathe(g,iron,[[.20,0],[.10,.10],[.03,.24],[0,.26]],14).position.set(X,QUAY+3.96,z+1.5); }
  for (const X of [-4.6,5.2]) { const b=lathe(g,'#2d3436',[[.26,0],[.26,.06],[.17,.12],[.15,.42],[.27,.50],[.28,.58],[.16,.66],[0,.67]],18); b.position.set(X,QUAY,z+.95); shine(b,.5); }
  const bench=(X,Z,t)=>{ const q=new THREE.Group(); g.add(q); q.position.set(X,QUAY,Z); q.rotation.y=t; for (let i=0; i<4; i++) box(q,'#a5673a',0,.46,-.2+i*.125,1.9,.035,.105,.012); for (let i=0; i<3; i++) { const b=box(q,'#a5673a',0,.62+i*.14,-.30-.035*i,1.9,.105,.035,.012); b.rotation.x=-.22; } for (const s of [-.78,.78]) { curve(q,iron,[[s,0,.22],[s,.40,.20],[s,.43,-.2],[s,.72,-.33],[s,.95,-.40]],.024); curve(q,iron,[[s,0,-.34],[s,.25,-.26],[s,.43,-.2]],.024); } }; bench(7.6,-2.6,-.35); bench(-8.2,-1.8,.45);
});

/* ---------- het eiland ---------- : kademuur, gras, het stervormige fort en bomen. Het voetstuk komt op FORT. */
export function island() {
  const L=[...slab(loop(40,(i,a)=>62+9*Math.sin(a*2+.6)+3*Math.sin(a*5)),-6,0,PALE,PALE),...slab(loop(40,(i,a)=>55+9*Math.sin(a*2+.6)+3*Math.sin(a*5)),0,.25,LAWN,PALE,[3,2]).slice(0,1)]; const star=(r,q)=>loop(22,i=>i%2?r*q:r);
  L.push(...slab(star(37,.73),0,FORT-2.2,WARM,'#c9b592'),...slab(star(37.6,.73),FORT-2.2,FORT-1.4,WARM,'#e4d6bc',[1,0]),...slab(loop(4,()=>21).map(([x,z])=>[(x-z)*.707,(x+z)*.707]),FORT-1.4,FORT,WARM,PALE));
  return join(L);
}
export const tree=()=>{ const out=[]; const g=new THREE.SphereGeometry(1,16,11), P=g.attributes.position, c=[], q=new THREE.Color(), a=new THREE.Color('#3d6b34'), b=new THREE.Color('#9fc25a'); for (let i=0; i<P.count; i++) { const v=V().fromBufferAttribute(P,i).normalize(), r=.82+.42*noise(v.x*2.6+5,v.y*2.6,v.z*2.6)+.16*noise(v.x*7,v.y*7+3,v.z*7); P.setXYZ(i,v.x*r*3.1,v.y*r*3.2+6,v.z*r*3.1); q.copy(a).lerp(b,Math.min(1,Math.max(0,.45+.5*v.y+.9*(r-1.05)))); c.push(q.r,q.g,q.b); } g.computeVertexNormals(); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); out.push([g],[new THREE.CylinderGeometry(.22,.34,4,7).translate(0,1.8,0),'#6a4c3a']); return join(out); };
export const TREES=Array.from({ length:70 },(_,i)=>{ const a=i*2.39996, r=42+15*rnd(i*3); return [Math.sin(a)*r,Math.cos(a)*r,.75+.7*rnd(i*7),rnd(i*5)*6]; }).filter(([x,z])=>!(z>0&&Math.abs(x)<20));

/* ---------- wolken ---------- : zachte bollen op zeshonderd meter. puffs: [x,y,z,straal]. */
export function clouds(parent,u,puffs) {
  const g=new THREE.InstancedBufferGeometry(), q=new THREE.PlaneGeometry(2,2); g.index=q.index; g.attributes.position=q.attributes.position; g.instanceCount=puffs.length; g.setAttribute('aAt',new THREE.InstancedBufferAttribute(new Float32Array(puffs.flat()),4));
  const own={ ...u,uFade:{ value:1 } }, m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:own,transparent:true,depthWrite:false,vertexShader:'attribute vec4 aAt; varying vec2 p; varying float s; varying vec3 w; void main(){ p=position.xy; s=fract(aAt.x*.0137+aAt.z*.0071+aAt.w*.11); vec4 e=modelMatrix*vec4(aAt.xyz,1.); w=e.xyz; e=viewMatrix*e; e.xy+=p*aAt.w*vec2(1.,.82)*length(modelMatrix[0].xyz); gl_Position=projectionMatrix*e; }',
    fragmentShader:`varying vec2 p; varying float s; varying vec3 w; uniform float uFade; ${SKY} void main(){ float n=texture2D(uGrit,p*.22+s*7.+uTime*.0015).r*.62+texture2D(uGrit,p*.55+s*3.).g*.38, r=length(p), a=smoothstep(.96,.24,r+(n-.5)*.72); vec3 v=w-cameraPosition; float far=length(v), lit=clamp(.55+.42*p.y+.30*p.x+.9*(n-.5),0.,1.); vec3 c=mix(hex(150.,178.,212.),hex(255.,248.,236.)*1.05,smoothstep(.12,.72,lit)); c=mix(c,haze(v/far),.5*veil(far,300.)); gl_FragColor=vec4(c,a*.92*uFade);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; m.renderOrder=4; parent.add(m); return { mesh:m,fade:own.uFade };
}
export const bank=(x,y,z,size,seed,n=9)=>Array.from({ length:n },(_,i)=>{ const q=(i+.5)/n*2-1, h=1-q*q; return [x+q*size*1.5+size*.2*(rnd(seed+i)-.5),y+size*(.38*h*rnd(seed*3+i)+.05),z+size*.5*(rnd(seed*5+i)-.5),size*(.30+.42*h*(.6+.4*rnd(seed*7+i)))]; });
