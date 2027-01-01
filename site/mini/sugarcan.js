/* Suiker uit een blikje fris. Een geschud blikje op een terrastafel in de avondzon spuit geen cola maar suiker. Bij kleine gokken is de hoop tot drie keer te groot, zodat elke stap opvalt; daarboven klopt hij.
   Boven een paar ons groeit het blikje mee, want ergens moet die suiker vandaan komen: dan loopt de tafel over, het terras, en ten slotte het hele plein.
   Zonder gok: een dicht, koud blikje. Alles in centimeters en grammen, met de mond van het blikje naar +z. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { bake, shine } from '../craft.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { grit } from './optics.js';
import { portions } from './portions.js';
import { viewfinder } from './viewfinder.js';
import { AIR, SUN, TABLE, TOP, piazza } from './piazza.js';

const HIGH=12.2, WIDE=3.3, SLOPE=.62, DENSE=.85, MOUTH=1.18, mix=(a,b,k)=>a+(b-a)*k;
/* ---------- maten ---------- : l is de log van het aantal grammen */
const read=(x,T)=>{ let i=1; while (i<T.length-1&&T[i][0]<x) i++; const [a,p]=T[i-1], [b,q]=T[i]; return p+(q-p)*Math.min(1,Math.max(0,(x-a)/(b-a))); };
const grow=l=>10**read(l,[[2.5,0],[4.4,.36],[5.5,.72],[9,1.84]]), spout=l=>33*10**((Math.min(l,3)-3)*.50)+1.4*Math.max(0,l-3); // de straal groeit bij elke stap evenveel keer
// Straal van een berg met inhoud v rond een ronde kern.
function rim(v,core) { let a=core, b=core+Math.cbrt(v*3/(Math.PI*SLOPE))+.01; for (let i=0; i<30; i++) { const r=(a+b)/2; Math.PI*SLOPE*(r-core)**2*(r+2*core)/3<v?a=r:b=r; } return a; }

/* ---------- blikje ---------- */
const BODY=[[2.9,.5],[3.0,.52],[3.12,.8],[3.22,1.1],[WIDE,1.5],[WIDE,10.35],[3.18,10.75],[2.78,11.55],[2.72,11.75]];
const parts={
  tin:()=>bake((g,{ lathe })=>{ shine(lathe(g,'#ffffff',BODY,96),.9); }),
  cap:()=>bake((g,{ lathe,ring })=>{ const s=(m,k=1)=>shine(m,k), t='#d9dde2'; s(lathe(g,'#a9afb6',[[0,.7],[1.9,.5],[2.2,.2],[2.42,.04],[2.66,.05],[2.86,.3],[3.0,.52],[2.9,.6]],64)); s(lathe(g,t,[[2.7,11.7],[2.84,11.93],[2.88,12.1],[2.8,12.2],[2.7,12.12],[2.62,11.78]],72)); s(lathe(g,'#9aa1a8',[[2.62,11.78],[2.5,11.52],[2.36,11.5]],72)); s(lathe(g,'#c2c8ce',[[2.36,11.5],[2.26,11.66],[0,11.7]],72)); const m=s(ring(g,'#eef1f4',0,11.72,MOUTH,.80,.05)); m.rotation.x=Math.PI/2; m.scale.y=.86; }),
  tab:()=>bake((g,{ ring,box,disc })=>{ const m=shine(ring(g,'#e6eaee',0,.10,-.72,.5,.13),1); m.rotation.x=Math.PI/2; m.scale.set(1,1.25,.7); shine(box(g,'#e6eaee',0,.10,.12,.98,.1,.72,.05),1); shine(disc(g,'#b8bec5',0,.15,.1,.22,.1,.18,20),1); }),
  ant:()=>bake((g,{ ball,rod,curve })=>{ const c='#3a1d14', s=m=>shine(m,.85); s(ball(g,c,0,.42,-.62,.34,.30,.46)); s(ball(g,c,0,.40,-.13,.13,.13,.12)); s(ball(g,c,0,.44,.16,.19,.19,.30)); s(ball(g,c,0,.50,.60,.25,.23,.25)); for (const k of [-1,1]) { s(ball(g,'#120a08',k*.17,.56,.72,.07,.08,.07)); curve(g,c,[[k*.08,.66,.78],[k*.20,.98,.98],[k*.30,.92,1.24]],.028); for (const [z,d] of [[.34,.52],[.16,.02],[-.02,-.50]]) curve(g,c,[[k*.14,.42,z],[k*.44,.74,z+d*.5],[k*.62,.30,z+d*.85],[k*.84,.01,z+d*1.15]],.042); rod(g,c,[k*.10,.52,.80],[k*.05,.62,.99],.035); } }),
  lump:()=>{ const g=new THREE.BoxGeometry(.58,.52,.54,2,2,2), p=g.attributes.position; for (let i=0; i<p.count; i++) { const k=1-.10*((Math.abs(p.getX(i))>.2)+(Math.abs(p.getY(i))>.2)+(Math.abs(p.getZ(i))>.2)-1); p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k); } return g; },
  drop:()=>new THREE.SphereGeometry(1,10,6,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI/2),
};
const stock=portions(parts);
// Gelakt metaal dat de lucht en de tafel spiegelt. print: de opdruk van het blikje.
function metal(u,print,{ rough=.34,mirror=.55 }={}) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:rough,metalness:.15 });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vP, vW, vN3;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n{ vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n w=instanceMatrix*w;\n#endif\n vW=(modelMatrix*w).xyz; vN3=inverseTransformDirection(transformedNormal,viewMatrix); }');
    s.fragmentShader=`varying vec3 vP, vW, vN3; ${AIR} vec3 around(vec3 d){ vec3 low=mix(hex(150.,84.,46.),hex(92.,52.,40.),smoothstep(-.1,-.9,d.y)); return mix(low,heaven(normalize(vec3(d.x,max(d.y,.0),d.z))),smoothstep(-.06,.05,d.y)); }\n`+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+print)
      .replace('#include <opaque_fragment>',`{ vec3 n=normalize(vN3), v=normalize(vW-cameraPosition), q=reflect(v,n); float f=pow(1.-max(0.,dot(-v,n)),4.); vec3 e=around(q); outgoingLight=mix(outgoingLight,e*mix(vec3(1.),diffuseColor.rgb*1.5,.55),${mirror.toFixed(2)}*(.35+.65*f)+.10); outgoingLight+=vec3(1.,.82,.55)*pow(max(0.,dot(q,uSun)),90.)*2.2; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'frisblik'+print.length; return m;
}
// Opdruk: een crème golf met belletjes die uit de diepte opstijgen. Geen merk.
const PRINT=`{ float a=atan(vP.x,vP.z), y=vP.y; vec3 base=mix(hex(0.,104.,122.),hex(16.,176.,172.),smoothstep(1.,10.5,y)); float wave=3.5+.75*sin(a*2.+.6)+.22*sin(a*5.); float w=fwidth(y)+.02; vec3 c=base;
    for (int k=0; k<3; k++) { float fk=float(k), s=1.9-.45*fk; vec2 g=vec2(a*3.3/s*1.0+fk*.37,(y+fk*1.3)/s), id=floor(g); float cells=floor(20.7346/s+.5); g.x=a*cells/6.2831853+fk*.37; id.x=mod(floor(g.x),cells); vec2 q=fract(g)-.5; float h=fract(sin(dot(id+fk*7.,vec2(12.9898,78.233)))*43758.5453), r=(.10+.26*h)*smoothstep(11.5,3.5,y+2.5*h), d=length(q+(vec2(fract(h*17.),fract(h*31.))-.5)*.4); float px=fwidth(d)+.004; c=mix(c,hex(255.,226.,170.),smoothstep(r+px,r-px,d)*step(.02,r)*step(.34,h)*.92); c=mix(c,base*1.25,smoothstep(r*.70+px,r*.70-px,d)*step(.60,h)*step(.02,r)*.80); }
    c=mix(c,hex(240.,118.,58.),smoothstep(w,-w,y-wave)); c=mix(c,hex(255.,236.,204.),smoothstep(w,-w,abs(y-wave)-.20)); c=mix(c,hex(255.,236.,204.),smoothstep(w,-w,abs(y-wave+.62)-.07)); c=mix(c,hex(206.,212.,218.),smoothstep(10.30-w,10.30+w,y)); c=mix(c,hex(206.,212.,218.),smoothstep(1.42+w,1.42-w,y)); diffuseColor.rgb=c; }`;

/* ---------- suiker ---------- */
function sugarSkin(u) {
  const m=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.9 });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='varying vec3 vW; uniform sampler2D uGrit; uniform float uK, uTime; uniform vec3 uSun;\nfloat bit(vec3 p){ return fract(sin(dot(floor(p),vec3(127.1,311.7,74.7)))*43758.5453); }\n'+s.fragmentShader
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n{ vec2 q=vW.xz/uK; float w=length(fwidth(q)), e=.03; float a=texture2D(uGrit,q*.16).a+texture2D(uGrit,q*.035).r*2.2, b=texture2D(uGrit,(q+vec2(e*3.,0.))*.16).a+texture2D(uGrit,(q+vec2(e*3.,0.))*.035).r*2.2, c=texture2D(uGrit,(q+vec2(0.,e*3.))*.16).a+texture2D(uGrit,(q+vec2(0.,e*3.))*.035).r*2.2; normal=normalize(normal+(viewMatrix*vec4((a-b),0.,(a-c),0.)).xyz*1.5*smoothstep(.5,.03,w)); }`)
      .replace('#include <opaque_fragment>',`{ vec3 q=vW/uK*16.; float w=length(fwidth(q)), see=clamp(1.5-w*.7,0.,1.), k=bit(q); outgoingLight*=1.+see*(k-.5)*.34; float gl=step(.982,bit(q*.8+5.)); outgoingLight+=vec3(1.,.86,.62)*gl*clamp(1.6-w*.6,0.,1.)*(.25+.75*step(.5,fract(k*9.+uTime*.35)))*.9; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'suikerberg'; return m;
}
/* Mieren in de rij: met een klontje weg van de berg, leeg weer terug. Hoe meer suiker, hoe drukker. */
function ants(kit,root,P,u) {
  const MOST=26, m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.35 }); m.onBeforeCompile=s=>{ s.uniforms.uTime=u.uTime; s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{ float w=smoothstep(.25,.8,abs(position.x))*(1.-smoothstep(.75,.95,position.z)), q=uTime*13.+float(gl_InstanceID)*2.1+floor(position.z*2.9+.5)*3.14+step(0.,position.x)*3.14; transformed.z+=w*.16*sin(q); transformed.y+=w*.10*max(0.,cos(q)); transformed.x+=step(.95,position.z)*.05*sin(uTime*5.+float(gl_InstanceID)); }'); }; m.customProgramCacheKey=()=>'mier';
  const crowd=kit.batch(root,P.ant,m,MOST), load=kit.batch(root,P.lump,new THREE.MeshStandardMaterial({ color:'#fff8ee',roughness:.7 }),MOST); for (const q of [crowd,load]) q.mesh.castShadow=q.mesh.receiveShadow=true;
  const at=(s,side,R)=>{ const a=.62+.95*s, r=R+.9+(TABLE-R+1)*s; return [Math.sin(a)*(r+side*.75)+.18*Math.sin(s*19),Math.cos(a)*(r+side*.75)]; };
  return (n,R,base,t)=>{ const pose=(o,i)=>{ if (!n) { o.position.set(5.6,base,5.2); o.rotation.y=-2.3+.15*Math.sin(t*.8); o.scale.setScalar(.95); return; } const out=i%2===0, q=((i>>1)*.61803+(out?0:.31)+t*.045*(1+.2*rnd(i)))%1, s=out?q:1-q, [x,z]=at(s,out?1:-1,R), [X,Z]=at(s+(out?.01:-.01),out?1:-1,R); o.position.set(x,base+.03*Math.abs(Math.sin(t*13+i)),z); o.rotation.y=Math.atan2(X-x,Z-z); o.scale.setScalar(.95); };
    const show=R<TABLE*.93&&base>TOP-.5; crowd.update(show?n||1:0,pose); load.update(show&&n?n:0,(o,i)=>{ pose(o,i); if (i%2) { o.scale.setScalar(.0001); return; } const a=o.rotation.y; o.position.x+=Math.sin(a)*.72; o.position.z+=Math.cos(a)*.72; o.position.y+=.98; o.rotation.set(.1,a+.3*Math.sin(i),.12); }); };
}
// Een berg om een kern heen: rond rooster dat bij elke nieuwe maat opnieuw wordt gezet.
function heap(parent,skin) {
  const A=128, B=34, pos=new Float32Array((A+1)*(B+1)*3), idx=[]; for (let i=0; i<B; i++) for (let j=0; j<A; j++) { const p=i*(A+1)+j, q=p+A+1; idx.push(p,q,p+1,p+1,q,q+1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setIndex(idx); const m=new THREE.Mesh(g,skin); m.castShadow=m.receiveShadow=true; m.frustumCulled=false; parent.add(m);
  const lump=(a,s)=>.055*Math.sin(a*3+s)+.04*Math.sin(a*5+1.7*s+1)+.025*Math.sin(a*11+2)+.006*Math.sin(a*23+s);
  return { mesh:m,lay(core,out,limit=1e9,seed=.6) { m.visible=out-core>.03; if (!m.visible) return; const wide=out-core, soft=Math.min(wide*.10,out*.05)+.01; let k=0;
      for (let i=0; i<=B; i++) { const u=(i/B)**.85; for (let j=0; j<=A; j++) { const a=j/A*Math.PI*2, W=1+lump(a,seed)*1.5, end=Math.min(limit,core+wide*W+soft*2.4), r=mix(core*.93,end,u), R=Math.min(limit,core+wide*mix(1,W,u)), d=(R-r)/soft; let y=SLOPE*soft*Math.log1p(Math.exp(Math.min(40,d))); y*=1+.10*lump(a*2+r/out*3,seed+2)*4*Math.min(1,(r-core)/wide*2); if (i===B) y=-.02*out; else y-=SLOPE*soft*.087; pos[k++]=Math.sin(a)*r; pos[k++]=y; pos[k++]=Math.cos(a)*r; } }
      g.attributes.position.needsUpdate=true; g.computeVertexNormals(); const N=g.attributes.normal; for (let i=0; i<=B; i++) { const p=i*(A+1), q=p+A; const x=N.getX(p)+N.getX(q), y=N.getY(p)+N.getY(q), z=N.getZ(p)+N.getZ(q), l=Math.hypot(x,y,z)||1; N.setXYZ(p,x/l,y/l,z/l); N.setXYZ(q,x/l,y/l,z/l); } } };
}
/* De fontein: korrels die elk een eigen boog maken en op de berg landen. */
const JET=`uniform float uTime, uK, uJet, uDrop, uOutR, uCore, uSlow, uFat; uniform vec3 uMouth;`;
function spray(parent,u) {
  const MAX=15000, seed=new Float32Array(MAX*4); for (let i=0; i<MAX*4; i++) seed[i]=rnd(i*1.618+.37);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(MAX*3),3)); g.setAttribute('aS',new THREE.BufferAttribute(seed,4));
  const m=new THREE.ShaderMaterial({ uniforms:u,vertexShader:`attribute vec4 aS; varying vec3 vC; ${JET} uniform vec3 uSun; uniform float uPx;
    void main(){ float id=float(gl_VertexID), a=aS.x*6.2831853, wide=sqrt(aS.y); float h=uJet*(.34+.66*pow(aS.z,.7))*(1.-.42*wide*wide); float span=uSlow*(.55+.45*sqrt(h/max(uJet,.01))), reach=(uCore+(uOutR-uCore)*.95)*(.34+.18*uFat)*pow(wide,1.15)+.10*uK; float end=1.+sqrt(max(0.,1.+uDrop/max(h,.01))); float turn=uTime/(span*end)+aS.w, age=fract(turn)*end; 
      float puls=.90+.10*sin((uTime-age*span)*5.)+.06*sin((uTime-age*span)*11.); h*=puls; vec3 p=vec3(sin(a)*reach*age,h*(1.-(1.-age)*(1.-age)),cos(a)*reach*age); p.x+=uK*.16*sin(age*5.+id)*age; float r=length(p.xz+uMouth.xz), low=max(0.,(uOutR-r))*${SLOPE}-uDrop; if (r>uCore) p.y=max(p.y,low-.02*uK);
      vec4 e=viewMatrix*vec4(p+uMouth,1.); float lit=.5+.5*dot(normalize(vec3(p.x,p.y*.2+.01,p.z)),uSun); vC=mix(vec3(.50,.42,.56),vec3(1.06,.90,.70),smoothstep(.15,.75,lit+.25*(aS.w-.5))); vC*=.82+.5*fract(id*.618); if (fract(id*.377+uTime*1.5)>.965) vC=vec3(1.5,1.35,1.1);
      gl_Position=projectionMatrix*e; gl_PointSize=clamp(uK*(1.+.5*smoothstep(1.5,8.,uK))*(.055+.10*aS.y*aS.y+.07*step(.93,aS.w))*uPx/-e.z,1.2,26.)*step(.001,uJet); }`,
    fragmentShader:`varying vec3 vC; void main(){ vec2 q=abs(gl_PointCoord-.5); if (q.x+q.y*.8>.52) discard; gl_FragColor=vec4(vC*(1.08-.5*gl_PointCoord.y+.25*gl_PointCoord.x),1.);\n#include <colorspace_fragment>\n}` });
  const p=new THREE.Points(g,m); p.frustumCulled=false; parent.add(p);
  // De dikke straal in het midden.
  const core=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,28,40,true).translate(0,.5,0),new THREE.ShaderMaterial({ uniforms:u,side:THREE.DoubleSide,vertexShader:`varying vec3 vQ; varying float vL; ${JET} uniform vec3 uSun; uniform sampler2D uGrit;
    void main(){ float v=uv.y, a=uv.x*6.2831853, k=texture2D(uGrit,vec2(uv.x,v*.55-uTime*.9)).r-.5; float k2=texture2D(uGrit,vec2(uv.x*2.,v*.9-uTime*1.4)).g-.5, r=uK*uFat*(.58+.25*v+1.9*v*v)*(1.+(1.5*k+1.1*k2)*(.25+v)); vec3 p=vec3(sin(a)*r+uK*.5*v*v*sin(uTime*2.3),v*uJet*.62*(1.+.35*k2),cos(a)*r*.9); vQ=vec3(uv.x,v,uTime); vL=.5+.5*dot(vec3(sin(a),0.,cos(a)),uSun)+k*.8; gl_Position=projectionMatrix*viewMatrix*vec4(p+uMouth-vec3(0.,.3*uK,0.),1.); }`,
    fragmentShader:`varying vec3 vQ; varying float vL; uniform sampler2D uGrit; void main(){ float n=texture2D(uGrit,vec2(vQ.x*2.,vQ.y*1.3-vQ.z*1.5)).a*.6+texture2D(uGrit,vec2(vQ.x,vQ.y*.7-vQ.z*1.1)).g*.7; if (n<.34+.52*pow(vQ.y,1.1)) discard; vec3 c=mix(vec3(.46,.38,.54),vec3(1.06,.90,.70),smoothstep(.1,1.,vL+.5*(n-.6))); gl_FragColor=vec4(c*(.52+.70*n),1.);\n#include <colorspace_fragment>\n}` }));
  core.frustumCulled=false; parent.add(core);
  return { show(n) { p.visible=core.visible=n>0; g.setDrawRange(0,n); } };
}

export function sugarCan(root,kit) {
  const scene=root.parent; scene.background=null; scene.fog=null; const P=stock();
  const u={ uGrit:{ value:grit() },uTime:{ value:0 },uSun:{ value:SUN.clone() },uK:{ value:1 },uJet:{ value:0 },uDrop:{ value:1 },uOutR:{ value:0 },uCore:{ value:WIDE },uSlow:{ value:.5 },uFat:{ value:1 },uMouth:{ value:V() },uPx:{ value:900 },uBlur:{ value:20 },uSnow:{ value:0 } };
  const [,sun]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0008; sun.shadow.radius=3; scene.add(sun.target);
  const place=piazza(root,u), skin=sugarSkin(u), onTable=heap(root,skin), onGround=heap(root,skin), jet=spray(root,u);
  const can=new THREE.Group(); root.add(can); const silver=metal(u,'',{ rough:.38,mirror:.8 }), put=(g,m)=>{ const q=new THREE.Mesh(g,m); q.castShadow=q.receiveShadow=true; can.add(q); return q; };
  put(P.tin,metal(u,PRINT)); put(P.cap,silver); const tab=put(P.tab,silver); tab.position.y=11.84; tab.castShadow=false;
  const lid=new THREE.Mesh(new THREE.CircleGeometry(1,28).rotateX(-Math.PI/2).scale(.76,1,.65),new THREE.MeshStandardMaterial({ color:'#b4bac1',roughness:.4,metalness:.3 })); lid.position.set(0,11.735,MOUTH); can.add(lid);
  // Koude druppels.
  const wet=metal(u,'diffuseColor.rgb=hex(28.,140.,140.);',{ rough:.1,mirror:.95 }); kit.batch(can,P.drop,wet,170).update(170,(o,i)=>{ const a=6.283*((i*.61803+.05*rnd(i*9))%1), y=1.6+8.5*((i*.7548777+.12*rnd(i*13))%1), s=.045+.13*rnd(i*5)**3; o.position.set(Math.sin(a)*WIDE,y,Math.cos(a)*WIDE); o.rotation.set(0,a,0); o.scale.set(s,s*(1+.5*rnd(i)),s*.55); });
  const walk=ants(kit,root,P,u);
  const st={ l:-1,jet:0 }, eye=V(), look=V(), box={ low:0,high:20,wide:8 }; let n=0, first=true, laid=-9;
  viewfinder(scene,wide=>{ const H=(box.high-box.low)/2, W=box.wide/wide, half=Math.max(H,W), D=half*mix(5.4,4.2,smooth(5,8,st.l)), up=mix(.064,.12,smooth(5,8,st.l)), mid=(box.high+box.low)/2+(half-H)*.10; look.set(0,mid,0); eye.set(-D*.10,mid+D*up,D); return { eye,look,half:half/D,near:D*.06,far:30000 }; },(r,c,f)=>{ u.uPx.value=r.domElement.height*.5/Math.tan(c.fov*Math.PI/360)*c.zoom; });
  return { width:4,height:4,dir:[0,.1,1],look:[0,1,0],halo:'#ffcf8a',
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; for (const q of scene.children) if (q.isSprite) q.visible=false; }
      const lg=n?Math.log10(n):-.6; st.l+=(lg-st.l)*glide(dt,2.8); if (Math.abs(lg-st.l)<.0008) st.l=lg; const l=st.l, g=l<=-.55?0:10**l; u.uTime.value=t;
      st.jet+=((n?1:0)-st.jet)*glide(dt,n?3:6); if (Math.abs((n?1:0)-st.jet)<.004) st.jet=n?1:0;
      const k=grow(l), core=WIDE*k, sink=smooth(4.6,5.5,l), base=TOP*(1-sink), vol=g/DENSE*mix(1,3,smooth(0,1.3,l)*(1-smooth(2.4,4.3,l))), full=Math.PI*SLOPE*Math.max(0,TABLE-core)**2*(TABLE+2*core)/3, over=Math.max(0,vol-full*.9);
      const out=Math.min(TABLE,rim(vol,core)), far=over?Math.cbrt(over*3/(Math.PI*SLOPE)):0;
      if (l!==laid) { laid=l; onTable.lay(core,g&&base>1?out:core,TABLE); onTable.mesh.position.y=base; onGround.lay(0,far,1e9,2.1); place.spill(over?smooth(0,20000,over)*(1-sink):0,base,Math.max(0,(far-TABLE)*SLOPE)); place.sink(base); }
      const high=Math.max(base+(out-core)*SLOPE,(far-core)*SLOPE), F=spout(Math.max(0,l))*k*st.jet, mouth=base+11.74*k;
      can.position.set(0,base,0); can.scale.setScalar(k); const buzz=n?.012*k*st.jet:0; can.position.x=buzz*Math.sin(t*57); can.position.z=buzz*Math.sin(t*43); lid.material.color.set(n?'#15100f':'#b4bac1'); tab.rotation.x=n?-.42*st.jet:0; tab.position.z=.1;
      u.uK.value=k; u.uJet.value=F; u.uMouth.value.set(0,mouth,MOUTH*k); u.uOutR.value=Math.max(out*(1-sink),far>core*1.5?far:0,core*1.25); u.uCore.value=core; u.uDrop.value=mouth-(far>out*1.3?0:base); u.uSlow.value=mix(.42,1.5,smooth(1,9,l)); u.uFat.value=mix(.55,1.3,smooth(-.2,3.4,l)); jet.show(F>.01?Math.round(mix(300,15000,smooth(-.3,3.2,l))):0);
      walk(g?Math.min(26,2+Math.round(5.2*Math.max(0,l))):0,Math.max(out,core+.4),base,t);
      box.low=mix(base-2.2*k,-3*k,smooth(4.2,5,l)); box.high=base+k*HIGH+Math.max(mix(7.5,15.5,st.jet)*k,F*1.05); box.wide=Math.max(7.5*k,Math.min(Math.max(out*(1-sink),far*.72),11*k));
      u.uBlur.value=mix(26,1.5,smooth(3.2,6.5,l)); u.uSnow.value=smooth(6.2,9,l);
      const s=(box.high-box.low)*.75+core*2; Object.assign(sun.shadow.camera,{ left:-s*1.5,right:s*1.5,top:s*1.2,bottom:-s*1.2,near:1,far:s*8 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias=s*.0012; sun.target.position.set(0,(box.low+box.high)*.45,0); sun.position.copy(SUN).multiplyScalar(s*4).add(sun.target.position);
      mood(root,{ sky:1.35,skyColor:'#c9c6ee',groundColor:'#b07a55',key:4.9,keyColor:'#ffc988',rim:1.3,rimColor:'#ffb27a' });
    } };
}
sugarCan.pieces=stock.pieces;
