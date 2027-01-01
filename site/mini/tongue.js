/* Een geschilderd zonnemasker aan een kermiskraam, op een pier in het blauwe uur. Zijn tong weegt precies zoveel gram als de gok en is dan ook zo groot:
   een stipje op de lip, tot op de toonbank, als loper over de pier, als glijbaan langs de hemel, en wie heel gek gokt laat de zon aan de maan likken.
   Het masker heeft met opzet geen bekende maat en er staat niets naast om aan te meten. Zonder gok: een dichte glimlach. Centimeters en grammen. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { matte } from '../studio.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { tau } from './kit.js';
import { HEX, dome, grit, lens, ripples, shadows } from './optics.js';
import { portions } from './portions.js';
import * as fair from './funface.js';

const { FACE,LIP,PIER,BACK,FRONT }=fair, mix=(a,b,k)=>a+(b-a)*k, SEA=-255, DENSE=1.05;
const read=(T,x,c)=>{ let i=1; while (i<T.length-1&&T[i][0]<x) i++; const a=T[i-1], b=T[i]; return mix(a[c],b[c],clamp((x-a[0])/(b[0]-a[0]))); };
const aim=(az,el)=>V(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)), MOON=aim(.125,.262), DISC=.078;
const EYE0=V(-105,232,2085); // vanaf hier kijken we bij de grote getallen; daar is het pad door de lucht op uitgelijnd

/* ---------- maat ---------- : log van het gewicht; breedte en dikte in cm. De lengte volgt uit het gewicht. */
const SIZE=[[0,.95,.36],[1,2.8,.72],[2,5.8,1.5],[3,8.2,2.05],[4,15,2.0],[5,38,2.0],[6,60,1.9],[7,60,2.5],[8,60,2.9],[9,60,4.0]];
// Hoeveel van het gewicht je ziet: zo is elke stap rond de honderd gram duidelijk langer.
const BIG=[[0,.42],[1.1,.72],[1.45,1.1],[2,1.05],[3,.80],[4,.42],[9,.42]];

/* ---------- pad ---------- : over de lip, langs de kraam, over de planken en dan de lucht in */
const WAY=[[0,155.4,1],[0,155.4,6],[0,155.2,8.2],[0,153.9,9.8],[0,151,10.8],[0,145,11.5],[0,135,12.0],[0,118,12.8],[0,108.5,15],[0,104.5,21],[0,104.1,29],[0,104.1,42],[0,102.8,48.5],[0,97,51.5],[0,80,52.5],[0,40,53],[0,12,55],[0,2.5,62],[0,.5,76],[5,.4,130],[30,.4,230],[105,.4,320],[215,.4,345],[312,.4,280],[348,2,160],[346,20,0],[338,62,-190],[342,138,-400]];
function* route() {
  const pts=[...new THREE.CatmullRomCurve3(WAY.map(p=>V(...p)),false,'centripetal').getPoints(1100)], fixed=pts.length; yield;
  { const Q=pts[fixed-1], v=Q.clone().sub(EYE0), D0=v.length(), az0=Math.atan2(v.x,-v.z), el0=Math.asin(v.y/D0), turn=new THREE.CatmullRomCurve3([[az0,el0],[.232,.045],[.190,.115],[.050,.130],[-.110,.135],[-.165,.200],[-.085,.245],[.020,.205],[.125,.262]].map(([a,e])=>V(a,e,0)),false,'centripetal'); for (let k=1; k<420; k++) { const far=60*(1.0195**k-1), q=Math.min(1,Math.log(1+far/900)/Math.log(1+8.2e4/900)), a=turn.getPoint(q); pts.push(EYE0.clone().addScaledVector(aim(a.x,a.y),D0+far)); } }
  const n=pts.length, S=new Float64Array(n), P=new Float64Array(n*3), B=new Float32Array(n*3), N=new Float32Array(n*3), t=V(), b=V(1,0,0), f=V(), u=V(), held=V(1,0,0); let past=1;
  for (let i=0; i<n; i++) { if (i%400===399) yield; const p=pts[i], q=pts[Math.min(n-1,i+1)], o=pts[Math.max(0,i-1)]; t.copy(q).sub(o).normalize(); if (i) S[i]=S[i-1]+p.distanceTo(o); b.addScaledVector(t,-b.dot(t)).normalize(); f.copy(b); if (i>=fixed) { u.crossVectors(t,V().copy(p).sub(EYE0).normalize()); if (u.length()>.004) { u.normalize(); if (i===fixed) past=Math.sign(u.dot(b))||1; held.copy(u).multiplyScalar(past); } f.lerp(held,smooth(0,2200,S[i]-S[fixed-1])).normalize(); } u.crossVectors(t,f).normalize(); P.set([p.x,p.y,p.z],i*3); B.set([f.x,f.y,f.z],i*3); N.set([u.x,u.y,u.z],i*3); }
  return { S,P,B,N,n,far:S[fixed-1] };
}

/* ---------- lucht, maan en zee ---------- */
const HEAVEN=`uniform sampler2D uGrit, uRip; uniform vec3 uMoon; uniform float uT, uLick; ${HEX}
  float veil(vec2 p){ return texture2D(uGrit,p).r*.56+texture2D(uGrit,p*2.7+.31).g*.28+texture2D(uGrit,p*7.1+.7).r*.16; }
  vec3 glow(vec3 d,float e){ float side=.5-.5*d.x; vec3 c=mix(mix(hex(236.,120.,122.),hex(255.,168.,112.),side),hex(150.,88.,160.),smoothstep(.0,.15,e)); c=mix(c,hex(58.,70.,158.),smoothstep(.07,.36,e)); c=mix(c,hex(19.,28.,84.),smoothstep(.28,.95,e)); float m=max(dot(d,uMoon),0.); return c+hex(255.,226.,178.)*(pow(m,40.)*.16+pow(m,420.)*.30); }
  float drop(vec2 q,float x,float l){ float y=-sqrt(1.-x*x)+.1, t=clamp((y-q.y)/max(l,.001),0.,1.); return length(q-vec2(x,y-l*t))-.055-.035*t; }
  vec4 moon(vec3 d){ vec3 X=normalize(cross(uMoon,vec3(0.,1.,0.))), Y=cross(X,uMoon); float f=dot(d,uMoon); if (f<.9) return vec4(0.); vec2 q=vec2(dot(d,X),dot(d,Y))/f/${DISC}; float r=length(q), s=r-1.; for (int i=0; i<5; i++) { float k=float(i); float g=.35*(1.-uLick)+drop(q,-.62+.31*k+.05*sin(k*4.),uLick*(.16+.30*fract(k*.618+.2))); float h=clamp(.5+.5*(g-s)/.10,0.,1.); s=mix(g,s,h)-.10*h*(1.-h); }
    float a=smoothstep(.012,-.012,s); if (a<=0.) return vec4(0.); float z=sqrt(max(1.-min(r*r,1.),0.)); vec2 w=q/(1.+z*.6); float sea=veil(w*.19+vec2(.33,.12)), fine=veil(w*.9+.5); vec3 c=mix(hex(255.,240.,206.),hex(222.,196.,170.),smoothstep(.50,.60,sea)*.75); c*=.93+.14*fine; for (int i=0; i<9; i++) { vec2 o=vec2(sin(float(i)*2.4+1.)*.75*sqrt(fract(float(i)*.37+.1)),cos(float(i)*2.4+1.)*.75*sqrt(fract(float(i)*.37+.1))); float R=.05+.09*fract(float(i)*.71), e=length(q-o)/R; c*=1.-.13*smoothstep(1.,.7,e)+.10*smoothstep(.22,.0,abs(e-1.))*sign(o.y-q.y+.02); }
    // De lik: een gladde baan met groefjes, en de rand smelt.
    if (uLick>0.) { vec2 l=vec2(q.x*.94+q.y*.34,q.y*.94-q.x*.34)+vec2(-.05,0.); float band=smoothstep(.46,.40,abs(l.x+.10*sin(l.y*2.)))*smoothstep(.42,.30,l.y)*uLick, rim=smoothstep(.10,.0,abs(abs(l.x+.10*sin(l.y*2.))-.44))*smoothstep(.46,.34,l.y)*uLick; c=mix(c,hex(255.,222.,190.)*(.93+.09*sin(l.x*46.+sin(l.y*5.)*1.2)),band); c+=.10*rim; c+=.25*band*smoothstep(.09,.0,abs(l.x-.17+.10*sin(l.y*2.)))*smoothstep(-.8,.1,l.y); }
    c*=mix(.80,1.06,smoothstep(1.,.35,r)); return vec4(c*1.0,a); }\n`;
const SKY=`${HEAVEN} vec3 heaven(vec3 d){ vec3 cam=cameraPosition; float e=asin(clamp(d.y,-1.,1.)); if (d.y>-.0004) {
      vec3 c=glow(d,max(e,0.)); vec3 g=d*150., id=floor(g); float r=fract(sin(dot(id,vec3(12.98,78.23,37.72)))*43758.5); c+=step(.982,r)*smoothstep(.40,.04,length(fract(g)-.5))*smoothstep(.16,.5,e)*(.3+.7*fract(r*77.))*(.8+.2*sin(uT*1.4+r*400.))*vec3(.9,.92,1.);
      vec2 p=vec2(atan(d.x,-d.z)+uT*.0006,e*2.5); float n=veil(p*vec2(.30,1.05)+vec2(.11,.37)), m=veil(p*vec2(.30,1.05)+vec2(.11,.41)), k=smoothstep(.50,.63,n)*smoothstep(.02,.09,e)*smoothstep(.60,.22,e); vec3 low=mix(hex(255.,150.,130.),hex(120.,92.,170.),smoothstep(.06,.30,e)); vec4 q=moon(d); c=mix(c,q.rgb,q.a); c=mix(c,mix(low*.72,low*1.12,clamp(.5+(n-m)*6.,0.,1.)),k*.62*(1.-.72*q.a));
      float az=atan(d.x,-d.z), hill=.004+.020*texture2D(uGrit,vec2(az*.23+.2,.3)).r*smoothstep(-.10,-.34,az)+.012*texture2D(uGrit,vec2(az*.9,.7)).g*smoothstep(-.10,-.34,az); hill*=smoothstep(-.09,-.16,az); if (hill>.0006&&e<hill) { c=mix(hex(74.,56.,118.),hex(120.,76.,130.),.4); vec2 l=vec2(az*230.,e*430.), c0=floor(l); float h=fract(sin(dot(c0,vec2(12.98,78.23)))*43758.5); c+=step(.80,h)*step(e,hill*.62)*(.45+.55*fract(h*57.))*smoothstep(.42,.10,length((fract(l)-.5-.5*vec2(fract(h*91.)-.5,fract(h*37.)-.5))*vec2(1.,1.4)))*hex(255.,206.,130.)*1.3; } return c; }
    float t=(cam.y-(${SEA}.))/-d.y; vec2 p=(cam.xz+d.xz*t)/100.; t/=100.; float near=1./(1.+t*.02); vec2 g=(texture2D(uRip,p*.031+vec2(uT*.010,uT*.014)).rg-.5)*.9+(texture2D(uRip,p*.0071-vec2(uT*.003,uT*.004)).rg-.5)*.6+(texture2D(uRip,p*.14+vec2(-uT*.03,uT*.04)).rg-.5)*.7*near; g*=mix(.22,.72,near);
    vec3 n=normalize(vec3(-g.x,1.,-g.y)), r=reflect(d,n); r.y=abs(r.y)+.02; r=normalize(r); float f=.03+.97*pow(1.-max(dot(n,-d),0.),4.2); vec3 c=mix(hex(14.,34.,88.),glow(r,asin(r.y)),clamp(f*.95,0.,.92)); vec3 s=normalize(vec3(r.x*1.1,r.y*.30+uMoon.y*.70,r.z)); float w=texture2D(uRip,p*vec2(.030,.075)+vec2(0.,uT*.012)).b*.55+texture2D(uRip,p*vec2(.11,.26)-vec2(0.,uT*.02)).b*.45; c+=hex(255.,226.,176.)*(pow(max(dot(s,uMoon),0.),260.)*smoothstep(.47,.66,w)*1.5+pow(max(dot(s,uMoon),0.),40.)*.12);
    return mix(c,glow(vec3(d.x,0.,d.z),0.)*.80,1.-exp(-t/2600.)); }`;

const stock=portions({ grit,ripples,mask:()=>fair.mask(),eye:fair.eye,lid:fair.lid,glint:fair.glint,booth:()=>fair.booth(),pier:fair.pier,way:()=>route() });
const RINGS=150, SIDES=22;

// Een huid die elk beeld opnieuw gelegd wordt: rijen punten, met de rij dicht of open.
function skin(rows,cols,closed) { const g=new THREE.BufferGeometry(), idx=[], P=new Float32Array(rows*cols*3), U=new Float32Array(rows*cols*2), c=closed?cols:cols-1; for (let i=0; i<rows-1; i++) for (let j=0; j<c; j++) { const a=i*cols+j, b=i*cols+(j+1)%cols; idx.push(a,b,a+cols,b,b+cols,a+cols); } g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('uv',new THREE.BufferAttribute(U,2)); g.setIndex(idx); return { g,P,U,done() { g.attributes.position.needsUpdate=true; g.attributes.uv.needsUpdate=true; g.computeVertexNormals(); } }; }
const paint=(o,key,color,more='')=>{ const m=new THREE.MeshStandardMaterial(o); m.defines={ USE_UV:'' }; m.onBeforeCompile=s=>{ s.uniforms.uGrit={ value:grit() }; s.fragmentShader='uniform sampler2D uGrit;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${color} }`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${more}`); }; m.customProgramCacheKey=()=>'tong'+key; return m; };

export function tongue(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o);
  const S=stock(), way=S.way, u={ uGrit:{ value:S.grit },uRip:{ value:S.ripples },uMoon:{ value:MOON },uT:{ value:0 },uLick:{ value:0 } };
  dome(root,SKY,u); const hemi=new THREE.HemisphereLight('#a99cf0','#5a3550',1.35), key=new THREE.DirectionalLight('#ffd7a2',2.7), cool=new THREE.DirectionalLight('#a9c0ff',1.5); scene.add(hemi,key,key.target,cool,cool.target); cool.position.set(.45,.5,-.8); key.castShadow=true; key.shadow.mapSize.set(1536,1536); key.shadow.radius=4; key.shadow.autoUpdate=false;
  const cast=(m,a=true,b=true)=>{ m.castShadow=a; m.receiveShadow=b; return m; }, wood=matte({ roughness:.72,side:2 }); shadows(wood);
  { const old=wood.onBeforeCompile; wood.onBeforeCompile=(s,r)=>{ old(s,r); s.uniforms.uGrit=u.uGrit; s.vertexShader='varying vec3 vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;'); s.fragmentShader='varying vec3 vL; uniform sampler2D uGrit;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n { vec4 a=texture2D(uGrit,vec2(vL.x*.031+vL.z*.027,vL.y*.0043)), b=texture2D(uGrit,vL.xy*.021+vL.z*.017); diffuseColor.rgb*=(.86+.24*a.r)*(.90+.18*b.g); }'); }; wood.customProgramCacheKey=()=>'kraamhout'; }
  const booth=cast(mesh(root,S.booth,wood)), pier=cast(mesh(root,S.pier,wood),false), head=group(root,0,FACE,0), face=cast(mesh(head,S.mask,matte({ roughness:.62,side:2 })));
  const deck=mesh(root,new THREE.PlaneGeometry(PIER*2,FRONT-BACK).rotateX(-Math.PI/2).translate(0,0,(FRONT+BACK)/2),paint({ roughness:.62 },'dek','vec2 p=vec2((vUv.x-.5)*860.,vUv.y*3360.); float row=floor(p.y/21.), e=fract(p.y/21.), cut=fract(p.x/286.+fract(sin(row*12.9)*437.5)); vec4 a=texture2D(uGrit,vec2(p.x/420.+row*.37,p.y/47.)), b=texture2D(uGrit,vec2(p.x/90.,p.y/11.)); diffuseColor.rgb=pow(mix(vec3(.43,.31,.27),vec3(.66,.50,.41),a.r*.6+fract(sin(row*78.2)*43.7)*.4),vec3(2.2))*(.84+.30*b.g); diffuseColor.rgb*=1.-.72*max(smoothstep(.93,.98,e),smoothstep(.994,.998,cut)); vec2 q=abs(vec2(p.x-(floor(p.x/143.+.5))*143.,e*21.-10.5)); diffuseColor.rgb*=1.-.35*smoothstep(1.6,1.,length(vec2(q.x-4.,q.y-6.)));')); deck.receiveShadow=true;
  // Lampjes met een zachte gloed; ze lopen rond.
  const L=fair.bulbs(), O=new THREE.Object3D(), bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(1,16,10),new THREE.ShaderMaterial({ uniforms:{ uT:u.uT },vertexShader:'varying float a; varying vec3 n; uniform float uT; void main(){ a=.62+.38*sin(uT*2.1-float(gl_InstanceID)*2.0944); n=normalize(mat3(viewMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }',fragmentShader:'varying float a; varying vec3 n; void main(){ vec3 c=mix(vec3(1.,.56,.20),vec3(1.,.93,.72),pow(max(n.z,0.),1.4))*(.55+.75*a); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }),L.length), halo=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ uT:u.uT },vertexShader:'varying float a; varying vec2 q; uniform float uT; void main(){ q=position.xy; a=.62+.38*sin(uT*2.1-float(gl_InstanceID)*2.0944); vec4 m=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.); m.xy+=position.xy*instanceMatrix[0][0]*5.4; m.z+=1.2; gl_Position=projectionMatrix*m; }',fragmentShader:'varying float a; varying vec2 q; void main(){ float r=length(q), k=pow(max(0.,1.-r),2.4); gl_FragColor=vec4(vec3(1.,.55,.20)*k*a*.42,1.); }' }),L.length); L.forEach(([x,y,z,r],i)=>{ O.position.set(x,y,z); O.scale.setScalar(r); O.updateMatrix(); bulbs.setMatrixAt(i,O.matrix); halo.setMatrixAt(i,O.matrix); }); root.add(bulbs,halo); halo.renderOrder=3;
  const warm=new THREE.PointLight('#ffae5c',1.1,150,0); warm.position.set(0,FACE+22,42); root.add(warm);

  /* ---------- gezicht ---------- */
  const enamel=matte({ roughness:.5 }), eyes=[-1,1].map(k=>{ const g=group(head,k*7.2,4.7,2.0), ball=mesh(g,S.eye,enamel); mesh(g,S.glint,new THREE.MeshBasicMaterial({ vertexColors:true })); const lid=mesh(g,S.lid,enamel); return { ball,lid,k }; });
  const lipM=paint({ color:'#d3202f',roughness:.26 },'lip','diffuseColor.rgb*=.92+.16*texture2D(uGrit,vUv*vec2(.6,3.)).r;'), up=skin(33,12,true), low=skin(33,12,true), hole=skin(33,9,false), teeth=skin(33,6,false); for (const s of [up,low]) cast(mesh(head,s.g,lipM)).frustumCulled=false; { const a=mesh(head,hole.g,paint({ color:'#ffffff',roughness:.9,side:2 },'keel','diffuseColor.rgb=mix(vec3(.020,.004,.010),vec3(.17,.022,.045),smoothstep(.15,1.,vUv.y))*(.6+.6*smoothstep(1.,.2,abs(vUv.x)));')), b=mesh(head,teeth.g,paint({ color:'#fff8e8',roughness:.25,side:2 },'tand','diffuseColor.rgb*=mix(.66,1.,smoothstep(.0,.35,vUv.y))*(1.-.16*smoothstep(.10,.0,abs(fract(vUv.x*4.+.5)-.5)));')); a.frustumCulled=b.frustumCulled=false; a.receiveShadow=b.receiveShadow=true; }
  let lipTop=0; const was={ o:-1 };
  function mouth(o) { // o: 0 dicht, 1 wijd open
    if (Math.abs(o-was.o)<1e-4) return; was.o=o; const half=mix(8.8,8.4,o), top=X=>2.7*X*X+.9*o*(1-X*X), bot=X=>2.7*X*X-(.25+6.9*o)*Math.max(0,1-X*X)**.72, zz=(x,y)=>6.7-.020*x*x-.016*Math.min(0,y)**2;
    for (let i=0; i<33; i++) { const X=Math.sin((i/32-.5)*Math.PI), x=X*half, q=Math.max(0,1-Math.abs(X)**2.4)**.6, a=top(X), b=bot(X), ra=.40+1.05*q*(1-.22*Math.exp(-X*X*60)), rb=.40+1.35*q; for (const [s,y,r] of [[up,a+ra*.8,ra],[low,b-rb*.8,rb]]) for (let j=0; j<12; j++) { const w=-j/12*tau, p=i*12+j; s.P[p*3]=x*(1+.02*Math.sin(w)); s.P[p*3+1]=LIP+y+Math.sin(w)*r; s.P[p*3+2]=zz(x,y)+.35+Math.cos(w)*r*1.05; s.U[p*2]=i/8; s.U[p*2+1]=j/12; }
      for (let j=0; j<9; j++) { const p=i*9+j, y=mix(a+.4,b-.4,j/8); hole.P[p*3]=x; hole.P[p*3+1]=LIP+y; hole.P[p*3+2]=zz(x,y)-.15; hole.U[p*2]=X; hole.U[p*2+1]=j/8; }
      const h=Math.min(2.1,(a-b)*.42)*Math.max(0,1-X**8)*smooth(.05,.2,o); for (let j=0; j<6; j++) { const p=i*6+j, y=a+.2-(h+.2)*j/5; teeth.P[p*3]=x*.985; teeth.P[p*3+1]=LIP+y; teeth.P[p*3+2]=zz(x,y)+.05+.40*Math.sin(j/5*Math.PI)*q; teeth.U[p*2]=X; teeth.U[p*2+1]=j/5; } }
    for (const s of [up,low,hole,teeth]) s.done(); lipTop=LIP+bot(0)+.32; }

  /* ---------- tong ---------- */
  const flesh=skin(RINGS,SIDES,true), body=cast(mesh(root,flesh.g,paint({ color:'#f0566f',roughness:.34,emissive:'#5c1230',emissiveIntensity:.42 },'vlees','float x=vUv.x, topside=smoothstep(-.1,.3,vUv.y-floor(vUv.y)*0.); vec2 p=vec2(x*1.15,vRow); vec4 a=texture2D(uGrit,p*vec2(.9,.55)), b=texture2D(uGrit,p*vec2(3.1,2.6)); diffuseColor.rgb*=.90+.20*a.r; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.42,.50),smoothstep(.20,.0,abs(x))*.85*vTop); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.52,.56),smoothstep(.56,.72,b.a)*.34*vTop*smoothstep(1.,.75,abs(x))); diffuseColor.rgb*=mix(.80,1.,vTop);'))); body.frustumCulled=false;
  { const m=body.material, old=m.onBeforeCompile; m.onBeforeCompile=s=>{ old(s); s.vertexShader='attribute vec2 aRow; varying float vRow, vTop;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRow=aRow.x; vTop=aRow.y;'); s.fragmentShader='varying float vRow, vTop;\n'+s.fragmentShader; }; flesh.R=new Float32Array(RINGS*SIDES*2); flesh.g.setAttribute('aRow',new THREE.BufferAttribute(flesh.R,2)); }
  const tip=V(), G=V(), T2=V(), steps=new Float64Array(RINGS);
  const wide=(s,W)=>mix(Math.min(W,12.4),W*(1+.85*Math.max(0,s-way.far)/1500),smooth(9,52,s));
  function measure(g) { const x=Math.log10(Math.max(1,g)), W=read(SIZE,x,1), T=read(SIZE,x,2), area=g*read(BIG,x,1)/DENSE/(.84*T)/W; let lo=0, hi=1.2e5; for (let i=0; i<50; i++) { const L=(lo+hi)/2, e=Math.max(0,L-way.far); if (L+.85*e*e/3000<area) lo=L; else hi=L; } return { W,T,L:lo }; }
  function lay(g,out,t) { // out: 0..1, hoe ver de tong naar buiten is
    const { W,T,L:full }=measure(g), L=Math.max(.02,full*out), Wt=wide(L,W), near=Math.min(L,70), cap=Math.min(L*.5,Wt*mix(.85,2.8,smooth(way.far,way.far+4000,L))), A=L>70?50:RINGS-26, first=7.4-Math.min(5.7,L*.62), dy=FACE+lipTop-155.4, lift=Math.min(L*.5,26+Wt*1.2);
    for (let i=0; i<RINGS; i++) { if (L<=70) steps[i]=i<A?(L-cap)*i/A:L-cap*(1-(i-A)/(RINGS-1-A))**1.8; else { const B0=RINGS-26, end=Math.max(70,L-cap), K=420; if (i<A) steps[i]=70*i/A*(end>70?1:end/70); else if (i<B0) steps[i]=70+K*(Math.exp((i-A)/(B0-A)*Math.log(1+(end-70)/K))-1); else steps[i]=L-(L-end)*(1-(i-B0)/(RINGS-1-B0))**1.8; } }
    let k=1, row=0; const { S:Z,P,B,N }=way, R=flesh.P; for (let i=0; i<RINGS; i++) { const s=steps[i], at=s+first-1; while (k<way.n-1&&Z[k]<at) k++; const f=clamp((at-Z[k-1])/Math.max(1e-9,Z[k]-Z[k-1])), a=(k-1)*3, b=k*3, near2=1-smooth(0,26,at), from=L-s, e=Math.min(1,from/cap), cut=Math.sqrt(Math.max(0,1-(1-e)**2.3)), w=wide(s,W)*cut*.5, h=T*cut**.75, c=Math.max(0,1-from/lift), up2=lift*c*c*(.30+.10*Math.sin(t*1.7))*mix(1,.45,smooth(12,40,L))*(1-smooth(way.far*.8,way.far*1.4,L)), sway=lift*c*c*.16*Math.sin(t*1.15+.6), cup=.16*smooth(way.far*.7,way.far*1.5,s);
      row+=i?(s-steps[i-1])/Math.max(.4,wide(s,W)*.5):0; const px=mix(P[a],P[b],f), py=mix(P[a+1],P[b+1],f)+dy*near2, pz=mix(P[a+2],P[b+2],f), bx=mix(B[a],B[b],f), by=mix(B[a+1],B[b+1],f), bz=mix(B[a+2],B[b+2],f), nx=mix(N[a],N[b],f), ny=mix(N[a+1],N[b+1],f), nz=mix(N[a+2],N[b+2],f);
      for (let j=0; j<SIDES; j++) { const q=j/SIDES*tau, C=Math.cos(q), D=Math.sin(q), X=Math.sign(C)*Math.abs(C)**.72, side=X*w+sway, high=h*.5+D*h*.5*(D>0?1-.42*Math.exp(-((X/.13)**2)):1)+up2+cup*w*X*X, p=i*SIDES+j; R[p*3]=px+bx*side+nx*high; R[p*3+1]=py+by*side+ny*high; R[p*3+2]=pz+bz*side+nz*high; flesh.U[p*2]=X; flesh.U[p*2+1]=j/SIDES; flesh.R[p*2]=row; flesh.R[p*2+1]=smooth(-.35,.25,D); }
      if (i===RINGS-1) tip.set(px+nx*up2,py+ny*up2,pz+nz*up2); }
    flesh.g.attributes.aRow.needsUpdate=true; flesh.done(); if (L>way.far) { const M=flesh.g.attributes.normal.array; for (let i=0; i<RINGS; i++) { const q=smooth(way.far-200,way.far+2200,steps[i]); if (!q) continue; for (let j=0; j<SIDES; j++) { const p=i*SIDES+j, r=p*3, X=flesh.U[p*2]; G.set(EYE0.x-R[r],EYE0.y-R[r+1],EYE0.z-R[r+2]).normalize(); const o=(i*SIDES)*3, h=(i*SIDES+(SIDES>>1))*3; T2.set(R[o]-R[h],R[o+1]-R[h+1],R[o+2]-R[h+2]); if (T2.lengthSq()<1e-6) continue; T2.normalize(); G.addScaledVector(T2,X*.42).normalize(); T2.set(M[r],M[r+1],M[r+2]).lerp(G,q).normalize(); M[r]=T2.x; M[r+1]=T2.y; M[r+2]=T2.z; } } } return L; }

  /* log van de gok; midden van het beeld (x,y,z), halve hoogte, halve breedte, kijkhoek opzij en omhoog */
  const SHOT=[[0,0,164,6,17,19,.20,.02],[1,0,163,6,19,21,.20,.02],[2,0,161,7,25,27,.21,.02],[2.6,0,156,8,36,36,.22,.02],[3.1,0,146,12,56,54,.24,.04],[3.7,0,128,28,96,84,.27,.09],[4.4,10,108,80,190,150,.27,.14],[5,75,150,90,280,215,.18,.12],[5.5,80,250,20,400,290,.06,.02],[6,40,440,0,600,390,-.03,-.10],[7,0,482,0,640,400,-.05,-.12],[9,0,482,0,640,400,-.05,-.12]];
  const view=lens(scene,item,{ near:3,far:4e5,room:.97 }); let n=0, first=true, stamp='', wideNow=1; const fit=scene.onBeforeRender, s={ x:2,on:0 }; scene.onBeforeRender=(r,q,c)=>{ fit(r,q,c); wideNow=view.wide; };
  return { width:4,height:4,dir:[0,.1,1],look:[0,0,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const k=first?1:glide(dt,2.7), go=(key,to)=>{ s[key]+=(to-s[key])*k; if (Math.abs(to-s[key])<5e-4) s[key]=to; }, want=Math.log10(Math.max(1,n||30)); first=false; go('x',want); go('on',n?1:0); const x=s.x, on=s.on, g=n&&x===want?n:10**x; u.uT.value=t;
      const wake=smooth(.02,.5,on); mouth(wake*(.34+.60*smooth(.6,3.2,x))*(1+.03*Math.sin(t*2.1))); body.visible=on>.12; if (body.visible) lay(g,smooth(.12,1,on),t); u.uLick.value=smooth(8.1,8.8,x)*on;
      // Ogen: volgen de punt van de tong, knipperen soms.
      const blink=Math.max(0,1-Math.abs((t+.9)%4.3-.12)/.12); for (const { ball,lid,k:q } of eyes) { G.copy(tip).sub(V(q*7.2,FACE+4.7,2)); if (x>5.2) G.set(60,80,130); const yaw=clamp(Math.atan2(G.x,Math.max(6,G.z)),-.55,.55), pitch=clamp(Math.atan2(-G.y,Math.max(4,G.z)),-.42,.46), idle=1-wake; ball.rotation.set(pitch*wake+idle*.03*Math.sin(t*.5),(yaw-q*.10*(1-smooth(3,5,x)))*wake+idle*(.16+.12*Math.sin(t*.37)),0,'YXZ'); const shut=Math.max(blink,0); lid.rotation.set(mix(mix(-.86,-1.08,wake)+pitch*wake*.55,.72,shut),0,0); }
      head.rotation.z=.022*Math.sin(t*.8)*(1-smooth(1.5,3,x)*on);

      /* licht en schaduw */
      const range=on<.5?70:mix(60,520,smooth(2.4,5.2,x)), y=on<.5?165:mix(162,110,smooth(2.4,4.5,x)); key.target.position.set(mix(0,110,smooth(4,5.4,x)*on),y,20); key.position.copy(key.target.position).addScaledVector(V(-.52,.50,.70).normalize(),range*2.4); const c=key.shadow.camera; if (c.right!==range) { Object.assign(c,{ left:-range,right:range,top:range,bottom:-range,near:1,far:range*5 }); c.updateProjectionMatrix(); key.shadow.normalBias=range*.0014; key.shadow.bias=-.0006; } const now=[range.toFixed(1),x.toFixed(4),on.toFixed(3),Math.round(t*12)].join(); if (now!==stamp) { stamp=now; key.shadow.needsUpdate=true; } warm.intensity=1.1; halo.visible=true;

      /* kader */
      const slim=smooth(1.05,.62,wideNow), R0=[0,1,2,3,4,5,6].map(i=>read(SHOT,x,i+1)), still=[0,169,2,mix(43,47,slim),mix(47,39.5,slim),.06,.02], [cx,cy,cz,h,w,turn,tilt]=R0.map((v,i)=>mix(still[i],v,on)); view.used=0; for (const [a,b] of [[-1,0],[1,0],[0,-1],[0,1]]) view.put(cx+a*w*mix(1,.82,slim),cy+b*h,cz); view.turn=turn+.018*Math.sin(t*.21); view.tilt=tilt+.008*Math.sin(t*.27); view.near=Math.max(3,h*.12);
    }};
}
tongue.pieces=stock.pieces;
