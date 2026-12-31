// Een honingbij op een roze bloem in een zomerse wei, van heel dichtbij. Zij krijgt precies zoveel ogen als je gokt.
// Leeg: ze zit met haar kop in de bloem, dus er is niets te tellen. Passen de ogen niet meer op haar, dan kijkt de wei terug: eerst de bloemen, dan de zon, de wolken en de heuvels.
import * as THREE from 'three';
import { Clay, join, orb, wire } from '../clay.js';
import { loft } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd, clamp } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { pelt, coat } from './fur.js';
import { lens } from './viewpoint.js';
import { grit, shadows } from './optics.js';
import { softfocus } from './softfocus.js';
import { tau } from './kit.js';

const mix=(a,b,k)=>a+(b-a)*k, INK='#2a1b17', LEG='#3a251b', SUN=V(-.60,.66,.10).normalize(), glsl=v=>`vec3(${v.toArray().map(q=>q.toFixed(4)).join()})`;
const FACE=[.64,.6,.4], TRUNK=[.8,.76,.86], ABDOMEN=[.82,.76,1.36], LONG=2.72; // halve maten van kop, borststuk en achterlijf
const BEE=40, FLOWERS=430, FIELD=-7.5;
const OUT='\n#include <colorspace_fragment>\n';

/* ---------- een vriendelijk oog, als functie: p ligt in een schijf met straal 1 ---------- */
const EYE=`vec3 eye(vec2 p,vec2 gaze,float open,vec3 iris,vec3 lid){ float r=length(p); vec2 q=p-gaze; float d=length(q);
  vec3 c=mix(vec3(.93,.90,.84),vec3(.55,.48,.44),smoothstep(.55,1.,r)); float ray=.85+.3*sin(atan(q.y,q.x)*17.); vec3 ring=iris*(.45+1.35*smoothstep(.30,.68,d)*smoothstep(.9,-.6,q.y+.25))*ray;
  c=mix(c,ring,smoothstep(.79,.74,d)); c=mix(c,iris*.12,smoothstep(.07,.0,abs(d-.765))*.8); c=mix(c,vec3(.012,.008,.010),smoothstep(.50,.45,d));
  c+=vec3(1.)*smoothstep(.20,.15,length(q-vec2(-.24,.28)))+vec3(.55)*smoothstep(.10,.06,length(q-vec2(.22,-.20)));
  float top=mix(-.62,.94,open)-.22*p.x*p.x*open, low=-.90+.30*p.x*p.x; c*=mix(1.,.55,smoothstep(top-.30,top,p.y)); float shut=max(smoothstep(top-.03,top+.03,p.y),smoothstep(low+.03,low-.03,p.y));
  vec3 skin=lid*(.82+.30*p.y); skin=mix(skin,lid*.22,smoothstep(.10,.03,abs(p.y-top-.02))*step(.001,shut)); return mix(c,skin,shut); }
  float blink(float t,float id){ float a=fract(t*.09+id); return .84-.68*smoothstep(.0,.010,a)*smoothstep(.030,.016,a); }`;

/* ---------- vormen van de bij ---------- */
function taper(points,radii,sides=9,steps=22) { // buis met een eigen dikte per punt
  const path=new THREE.CatmullRomCurve3(points.map(p=>V(...p))), g=new THREE.TubeGeometry(path,steps,1,sides), p=g.attributes.position, c=V(), q=V();
  for (let i=0; i<=steps; i++) { const f=i/steps*(radii.length-1), k=Math.min(radii.length-2,Math.floor(f)), r=(radii[k]+(radii[k+1]-radii[k])*(f-k))*(i&&i<steps?1:.001); path.getPointAt(i/steps,c); for (let j=0; j<=sides; j++) { const n=i*(sides+1)+j; q.fromBufferAttribute(p,n).sub(c).multiplyScalar(r).add(c); p.setXYZ(n,q.x,q.y,q.z); } }
  g.computeVertexNormals(); return g;
}
const trunk=()=>join([[new Clay('#c98a3c',.14).ball([0,0,0],TRUNK).ball([0,.2,-.42],[.6,.5,.45]).ball([.5,-.1,.1],[.3,.42,.5],{ both:true })
  .paint([0,-.75,0],[.7,.35,.8],'#7a4c26',{ soft:.7,power:.7 }).paint([0,.74,.06],[.30,.24,.36],'#5a341c',{ soft:.6,power:.8 }).build({ cell:.085,box:[-1.1,-1,-1.2,1.1,1,1.1],shade:.4 })]]);
const girth=k=>Math.max(.015,Math.sin(Math.PI*Math.min(1,.1+k*.9)**.8)**.62*(1-.2*k));
function abdomen() { // zes ringen die als dakpannen over elkaar vallen
  const rows=[], N=54, S=30; for (let i=0; i<=N; i++) { const k=i/N, r=girth(k)*(1+.045*Math.min(1,k*6%1*1.12)), row=[]; for (let j=0; j<S; j++) { const a=j/S*tau; row.push([Math.sin(a)*r*ABDOMEN[0],Math.cos(a)*r*ABDOMEN[1]-.5*k*k,-k*LONG]); } rows.push(row); }
  return join([[loft(rows,{}),'#ffffff']]);
}
const head=()=>join([[new Clay('#33211a',.1).ball([0,0,0],FACE).ball([0,-.36,.08],[.38,.36,.3]).ball([0,.36,-.04],[.42,.26,.3]).ball([0,-.18,.24],[.3,.34,.2])
  .paint([0,.02,.36],[.32,.42,.3],'#a9793f',{ soft:.6,power:.9 }).paint([0,.56,.0],[.4,.2,.34],'#c08c46',{ soft:.6,power:.9 }).build({ cell:.055,box:[-.85,-.95,-.6,.85,.8,.65],shade:.5 })]]);
const mouth=()=>join([
  ...[-1,1].flatMap(s=>[[taper([[s*.2,-.56,.26],[s*.17,-.74,.36],[s*.03,-.83,.4]],[.09,.085,.04]),'#6b3a1e',{ gloss:.7 }],
    [taper([[s*.13,-.02,.44],[s*.30,.03,.66],[s*.50,.12,.78]],[.05,.036,.045]),INK,{ gloss:.6 }],
    [taper([[s*.50,.12,.78],[s*.74,.25,.90],[s*.98,.33,.99],[s*1.18,.31,1.04]],[.05,.058,.056,.04]),INK,{ gloss:.5 }],
    ...[.12,.26,.40,.54,.68,.82].map(k=>[orb(s*mix(.52,1.16,k),mix(.13,.31,k)+.05*Math.sin(k*3),mix(.79,1.035,k),.061,.061,.061,undefined,8),'#1c110e',{ gloss:.5 }]),[orb(s*.5,.125,.78,.064,.064,.064,undefined,10),INK,{ gloss:.6 }]]),
  [taper([[0,-.7,.3],[0,-.95,.42],[0,-1.12,.36]],[.075,.055,.03]),'#8a4a24',{ gloss:.6 }],[orb(0,-.42,.46,.2,.13,.06),'#4a2f20',{ gloss:.5 }]]);
function legs() {
  const list=[], hair=(a,b,n,l)=>{ const A=V(...a), B=V(...b), d=B.clone().sub(A).normalize(); for (let i=0; i<n; i++) { const p=A.clone().lerp(B,(i+.5)/n), q=V(rnd(i*3+a[0]*9)-.5,rnd(i*5+2)-.5,rnd(i*7+4)-.5).normalize().addScaledVector(d,.5).normalize(), g=new THREE.ConeGeometry(.009,l,3,1,true).translate(0,l/2,0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),q)).translate(p.x,p.y,p.z); list.push([g,'#d09a55']); } };
  for (const s of [-1,1]) for (const [z,rx,kz,fz,kh] of [[.5,1.02,.95,1.45,.34],[0,1.3,.1,.05,.42],[-.4,1.18,-.75,-1.35,.52]]) {
    const hip=[s*.45,-.5,z], knee=[s*rx,-.28+kh*.5,kz], ankle=[s*(rx+.22),-1.02,(kz+fz)/2], toe=[s*(rx+.36),-1.4,fz], back=z<-.1;
    list.push([taper([hip,[s*(.5+rx*.35),-.42,(z+kz)/2],knee],[.12,.13,.085],8,12),LEG,{ gloss:.5 }],[taper([knee,[(knee[0]+ankle[0])/2+s*.04,(knee[1]+ankle[1])/2,(knee[2]+ankle[2])/2],ankle],[.085,back?.15:.1,back?.12:.075],8,12),LEG,{ gloss:.5 }],
      [taper([ankle,[(ankle[0]+toe[0])/2,(ankle[1]+toe[1])/2-.02,(ankle[2]+toe[2])/2],toe,[toe[0]+s*.12,toe[1]-.03,toe[2]+.08*Math.sign(fz||1)]],[.07,.05,.045,.03],8,12),INK,{ gloss:.5 }]);
    hair(hip,knee,34,.20); hair(knee,ankle,44,.17); hair(ankle,toe,16,.09);
  }
  return join(list);
}
const pollen=()=>{ const c=new Clay('#ffab1f',.06); c.ball([0,0,0],[.2,.27,.2]); return join([[c.rough((x,y,z)=>.03*Math.sin(x*31)*Math.sin(y*27)*Math.sin(z*33)).build({ cell:.045,box:[-.3,-.36,-.3,.3,.36,.3] })]]); };

/* ---------- haren: echte losse haartjes, geplant op de vorm ---------- */
// Elk haartje is een smal lint dat altijd naar de camera draait en naar de punt toe dunner wordt.
const STRAND=(()=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,-1,.4,0,1,.4,0,-1,.75,0,1,.75,0,0,1,0],3)); g.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6]); return g; })();
function plant(geo,n,grow) { // grow(plek,normaal,i) geeft { len, comb, root, tip } of niets
  const P=geo.attributes.position, N=geo.attributes.normal, I=geo.index, T=(I?I.count:P.count)/3, at=i=>I?I.getX(i):i, sum=new Float32Array(T), a=V(), b=V(), c=V(), na=V(), nb=V(), nc=V(); let all=0;
  for (let i=0; i<T; i++) { a.fromBufferAttribute(P,at(i*3)); b.fromBufferAttribute(P,at(i*3+1)).sub(a); c.fromBufferAttribute(P,at(i*3+2)).sub(a); all+=b.cross(c).length(); sum[i]=all; }
  const M=[], B=[], R=[], E=[], spots=[], m=new THREE.Matrix4(), col=new THREE.Color(), x=V();
  for (let i=0; i<n; i++) {
    const w=(i+rnd(i+.5))/n*all; let lo=0, hi=T-1; while (lo<hi) { const q=lo+hi>>1; if (sum[q]<w) lo=q+1; else hi=q; } let u=rnd(i*1.7+3), v=rnd(i*2.3+7); if (u+v>1) { u=1-u; v=1-v; }
    const [A,Q,C]=[0,1,2].map(k=>at(lo*3+k)), p=a.fromBufferAttribute(P,A).multiplyScalar(1-u-v).addScaledVector(b.fromBufferAttribute(P,Q),u).addScaledVector(c.fromBufferAttribute(P,C),v).clone(), k=na.fromBufferAttribute(N,A).multiplyScalar(1-u-v).addScaledVector(nb.fromBufferAttribute(N,Q),u).addScaledVector(nc.fromBufferAttribute(N,C),v).normalize().clone(), h=grow(p,k,i); if (!h) continue;
    const up=k.clone().addScaledVector(x.set(rnd(i+11)-.5,rnd(i+13)-.5,rnd(i+17)-.5),.75).normalize().multiplyScalar(h.len*(.7+.55*rnd(i+19))), bend=V(...h.comb).multiplyScalar(h.len*(.6+.7*rnd(i+23))); m.makeBasis(x.set(1,0,0),up,bend).setPosition(p); M.push(...m.elements); B.push(k.x,k.y,k.z); const s=.82+.36*rnd(i+29); col.set(h.root).multiplyScalar(s); R.push(col.r,col.g,col.b); col.set(h.tip).multiplyScalar(s); E.push(col.r,col.g,col.b); spots.push(p);
  }
  return { count:spots.length,M:new Float32Array(M),B:new Float32Array(B),R:new Float32Array(R),E:new Float32Array(E),spots };
}
function hairs(parent,H,skin) {
  const g=new THREE.InstancedBufferGeometry(); g.index=STRAND.index; g.setAttribute('position',STRAND.attributes.position); for (const [k,a] of [['body',H.B],['root',H.R],['tip',H.E]]) g.setAttribute(k,new THREE.InstancedBufferAttribute(a,3)); const keep=new THREE.InstancedBufferAttribute(new Float32Array(H.count).fill(1),1); g.setAttribute('keep',keep);
  const m=new THREE.InstancedMesh(g,skin,H.count); m.instanceMatrix.array.set(H.M); m.frustumCulled=false; parent.add(m);
  // Rond een oog groeit geen haar, zodat elk oog goed te tellen is.
  return { clear(list) { H.spots.forEach((p,i)=>{ keep.array[i]=1; for (const [c,,s] of list) if (p.distanceToSquared(c)<s*s*1.9) { keep.array[i]=.25; break; } }); keep.needsUpdate=true; } };
}
const hairSkin=()=>new THREE.ShaderMaterial({ side:THREE.DoubleSide,vertexShader:`attribute vec3 body,root,tip; attribute float keep; varying vec3 vB,vR,vT,vW; varying float k; void main(){ k=position.y; mat4 M=modelMatrix*instanceMatrix; vec3 c=(M*vec4(0.,k*keep,k*k*keep,1.)).xyz, along=mat3(M)*vec3(0.,1.,2.*k); vec3 look=cameraPosition-c; vec3 side=normalize(cross(along,look)); c+=side*position.x*.0125*(1.-.72*k); vB=normalize(mat3(modelMatrix)*body); vR=root; vT=tip; vW=c; gl_Position=projectionMatrix*viewMatrix*vec4(c,1.); }`,
  fragmentShader:`varying vec3 vB,vR,vT,vW; varying float k; void main(){ vec3 N=normalize(vB), E=normalize(cameraPosition-vW), S=${glsl(SUN)}; vec3 c=mix(vR,vT,smoothstep(.0,.85,k)); float d=max(0.,dot(N,S)*.75+.25), rim=pow(1.-abs(dot(N,E)),2.2); vec3 light=mix(vec3(.22,.24,.12),vec3(.52,.60,.70),N.y*.5+.5)*1.05+vec3(1.,.90,.70)*d*1.75; light*=.45+.65*k; c*=light; c+=vT*vec3(1.,.86,.58)*rim*(.25+1.1*k)*(.35+.65*smoothstep(-.5,.6,dot(N,S))); gl_FragColor=vec4(c,1.);${OUT}}` });

/* ---------- vleugels ---------- */
const EDGE=[[[0,.02],[.25,.1],[.6,.135],[.88,.1],[1,-.03],[.96,-.17],[.78,-.27],[.5,-.24],[.22,-.12],[0,-.03]],[[0,.03],[.3,.1],[.7,.09],[.97,-.02],[.94,-.18],[.68,-.29],[.35,-.24],[.1,-.09],[0,-.02]]];
function wingMap(which) { // wit = ader
  const c=document.createElement('canvas'); c.width=512; c.height=256; const x=c.getContext('2d'), P=([a,b])=>[a*500+6,(.16-b)*560], line=(l,w)=>{ x.strokeStyle='#fff'; x.lineWidth=w; x.beginPath(); new THREE.SplineCurve(l.map(p=>new THREE.Vector2(...P(p)))).getPoints(40).forEach((p,i)=>i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y)); x.stroke(); };
  x.fillStyle='#000'; x.fillRect(0,0,512,256); x.lineCap='round'; line(EDGE[which].slice(0,5),8); line([...EDGE[which].slice(4),EDGE[which][0]],2.5);
  if (!which) { for (const [l,w] of [[[[0,0],[.3,.055],[.62,.075],[.8,.09]],6],[[[.02,-.01],[.3,-.0],[.52,-.01],[.72,.0],[.93,-.05]],4],[[[.03,-.02],[.24,-.065],[.5,-.12],[.74,-.17],[.9,-.2]],3.5],[[[.05,-.03],[.24,-.11],[.42,-.2]],3],
    [[[.3,.05],[.36,0]],3.5],[[[.62,.075],[.56,.03],[.52,-.01]],3.5],[[[.7,.08],[.68,.03],[.72,0]],3],[[[.36,0],[.38,-.05],[.46,-.11]],3],[[[.56,-.01],[.58,-.08],[.62,-.145]],3],[[[.72,0],[.75,-.09],[.74,-.17]],2.6],[[[.28,-.07],[.31,-.15]],2.6],[[[.80,.09],[.84,.03],[.86,-.03]],2.4]]) line(l,w); x.fillStyle='#fff'; x.beginPath(); x.ellipse(...P([.66,.09]),22,7,-.1,0,tau); x.fill(); }
  else for (const [l,w] of [[[[0,0],[.35,.02],[.7,-.02],[.92,-.06]],3.5],[[[.02,0],[.3,-.08],[.6,-.17]],3],[[[.38,.02],[.42,-.1]],2.6],[[[.2,-.05],[.4,-.16]],2.4]]) line(l,w);
  const m=new THREE.CanvasTexture(c); m.anisotropy=4; return m;
}
function blade(which,L) {
  const g=new THREE.ShapeGeometry(new THREE.Shape(new THREE.SplineCurve([...EDGE[which],EDGE[which][0]].map(p=>new THREE.Vector2(...p))).getPoints(70))), p=g.attributes.position, u=g.attributes.uv;
  for (let i=0; i<p.count; i++) { const a=p.getX(i), b=p.getY(i); u.setXY(i,(a*500+6)/512,1-(.16-b)*560/256); p.setXYZ(i,a*L,.1*L*Math.sin(a*2.2)-.06*L*a*a,b*L*1.25); } g.computeVertexNormals(); return g;
}
// Vlies als dun glas: bijna doorzichtig, regenboogkleuren die met de kijkhoek schuiven, en de zon die op de bobbels tussen de aders blinkt.
const wingSkin=which=>new THREE.ShaderMaterial({ transparent:true,side:THREE.DoubleSide,depthWrite:false,uniforms:{ veins:{ value:wingMap(which) },tex:{ value:grit() } },vertexShader:'varying vec2 v; varying vec3 n,w; void main(){ v=uv; n=mat3(modelMatrix)*normal; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',fragmentShader:`varying vec2 v; varying vec3 n,w; uniform sampler2D veins,tex; void main(){
  float a=smoothstep(.30,.70,texture2D(veins,v).r), h=texture2D(tex,v*vec2(1.1,.55)).r, h2=texture2D(tex,v*vec2(1.1,.55)+vec2(.012,0.)).r, h3=texture2D(tex,v*vec2(1.1,.55)+vec2(0.,.012)).r; vec3 E=normalize(cameraPosition-w), N=normalize(n); if(dot(N,E)<0.) N=-N; N=normalize(N+vec3(h-h2,.0,h-h3)*4.5); float f=1.-max(0.,dot(N,E));
  vec3 hue=.5+.5*cos(6.283*(h*2.6+f*1.5+v.x*.5+vec3(0.,.33,.67))); vec3 R=reflect(-E,N); float gl=pow(max(0.,dot(R,${glsl(SUN)})),26.); vec3 film=mix(vec3(.80,.90,1.),hue*1.15,.55); float see=.13+.42*pow(f,2.2)+.75*gl; vec3 c=film*(.72+.5*f)+vec3(1.,.93,.78)*gl*1.6;
  vec3 vein=vec3(.13,.065,.035)+vec3(.55,.30,.12)*pow(max(0.,dot(-E,${glsl(SUN)})*.5+.5),2.)*.5; gl_FragColor=vec4(mix(c,vein,a),mix(min(.92,see),.95,a));${OUT}}` });

/* Facetoog: duizenden zeshoekjes op een glanzende bol waarin de lucht en de wei spiegelen. */
function facets() {
  const m=new THREE.MeshStandardMaterial({ color:'#3b1a16',roughness:.35 });
  m.onBeforeCompile=sh=>{ sh.vertexShader='varying vec3 vE;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvE=position;');
    sh.fragmentShader='varying vec3 vE;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=vE.xy/(.62+.38*abs(vE.z))*19.; vec2 s=vec2(1.,1.732), a=mod(p,s)-s*.5, b=mod(p-s*.5,s)-s*.5, g=dot(a,a)<dot(b,b)?a:b; vec2 h=abs(g); float d=max(dot(h,vec2(.5,.866)),h.x), seen=clamp(1.5-length(fwidth(p))*2.2,0.,1.); diffuseColor.rgb*=mix(1.,1.35-1.0*smoothstep(.34,.5,d),seen);`)
      .replace('#include <opaque_fragment>',`vec3 rv=reflect(-normalize(vViewPosition),normal), rw=(vec4(rv,0.)*viewMatrix).xyz; float fr=.06+.60*pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.); vec3 env=mix(vec3(.10,.17,.04),mix(vec3(1.,.95,.80),vec3(.32,.60,.95),smoothstep(.05,.7,rw.y)),smoothstep(-.10,.06,rw.y)); outgoingLight+=env*fr+vec3(1.,.95,.85)*(2.2*pow(max(0.,dot(rw,${glsl(SUN)})),90.)+.18*pow(max(0.,dot(rw,${glsl(SUN)})),8.));\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'facetoog'; return m;
}

/* ---------- de bloem ---------- */
function petal(shade) {
  const N=16, M=6, pos=[], tint=[], idx=[], c=new THREE.Color(), a=new THREE.Color('#8f1f63'), b=new THREE.Color('#ee6fae'), e=new THREE.Color('#ffc4de');
  for (let i=0; i<=N; i++) for (let j=-M; j<=M; j++) { const k=i/N, v=j/M, w=.60*Math.sin(Math.min(1,k*1.04+.1)*Math.PI*.6)**1.1*(k>.82?Math.sqrt(Math.max(.05,1-((k-.82)/.18)**2*.9)):1), notch=k>.8?.06*Math.cos(v*Math.PI*3)*(k-.8)/.2:0;
    pos.push(v*w,.24*Math.sin(k*2.7)-.16*k*k+.045*Math.cos(v*9.4)*k+.13*v*v*k,k*2.05+notch); c.copy(a).lerp(b,smooth(0,.36,k)).lerp(e,smooth(.35,1,k)*.85).multiplyScalar((1-.12*Math.max(0,Math.cos(v*22))*(1-.4*k))*shade); tint.push(c.r,c.g,c.b); if (i<N&&j<M) { const p=i*(2*M+1)+j+M, q=p+2*M+1; idx.push(p,q,p+1,p+1,q,q+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function flower() {
  const list=[], dome=r=>.34*Math.sqrt(Math.max(0,1-(r/1.3)**2));
  for (const [n,y,s,o,q] of [[9,-.06,1,0,1],[9,-.2,1.0,.35,.86]]) for (let i=0; i<n; i++) list.push([petal(q*(.93+.12*rnd(i+n*o))).rotateX(.03+.12*(rnd(i+n*o*9)-.5)).rotateZ(.16*(rnd(i+o*31)-.5)).scale(s*(.96+.1*rnd(i+3)),1,s*(.95+.09*rnd(i+o*17))).translate(0,y,.75).rotateY(i/n*tau+o+.07*(rnd(i+20)-.5)),null]);
  list.push([orb(0,-.08,0,1.08,.36,1.08,undefined,24),'#a85c14']);
  for (let i=0; i<340; i++) { const r=1.24*Math.sqrt((i+.5)/340), a=i*2.39996, edge=smooth(.45,1.2,r), s=.058+.018*edge; list.push([new THREE.IcosahedronGeometry(1,edge>.3?1:0).scale(s,s*(1.3+1.1*edge),s).translate(Math.sin(a)*r,dome(r)+.02+.06*edge*(1+.6*rnd(i)),Math.cos(a)*r),i%5===0?'#fff0a0':edge>.5?'#ffc62e':'#e08e18']); }
  list.push([taper([[0,-.3,0],[.05,-1.4,-.1],[.3,-3.2,-.35],[.8,-8.2,-.9]],[.2,.12,.11,.12]),'#5f9a48',{ gloss:.2 }],[orb(0,-.36,0,.5,.24,.5),'#5f9a48']); return join(list);
}
// Een veldbloem voor de achtergrond, met de kop naar +z. part: 0 blad, 1 hart.
function wildflower() {
  const pos=[], part=[], nor=[], tri=(a,b,c,p)=>{ const n=V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))).normalize(); for (const q of [a,b,c]) { pos.push(...q); part.push(p); nor.push(...(p?V(...q).normalize().toArray():n.toArray())); } };
  for (let i=0; i<12; i++) { const a=i/12*tau, at=(r,s,z)=>{ const q=a+s/r; return [Math.cos(q)*r,Math.sin(q)*r,z]; }, A=at(.3,-.07,0), B=at(.3,.07,0), C=at(.82,-.17,.10), D=at(.82,.17,.10), E=at(1.06,0,.04); tri(A,C,D,0); tri(A,D,B,0); tri(C,E,D,0); }
  const ring=(r,z)=>Array.from({ length:12 },(_,i)=>[Math.cos(i/12*tau)*r,Math.sin(i/12*tau)*r,z]), R=[ring(.40,.02),ring(.28,.19)]; for (let i=0; i<12; i++) { const j=(i+1)%12; tri(R[0][i],R[0][j],R[1][j],1); tri(R[0][i],R[1][j],R[1][i],1); tri(R[1][i],R[1][j],[0,0,.25],1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('part',new THREE.Float32BufferAttribute(part,1)); return g;
}

let shapes;
function shape() {
  const s={ trunk:trunk(),abdomen:abdomen(),head:head(),mouth:mouth(),legs:legs(),pollen:pollen(),fore:blade(0,2.75),hind:blade(1,1.95),flower:flower(),wild:wildflower(),ball:new THREE.SphereGeometry(1,30,22),bead:new THREE.SphereGeometry(1,16,12) };
  s.mane=plant(s.trunk,5200,(p,n)=>n.y<-.55||p.z<-.72&&p.y<.1?null:{ len:.40-.10*smooth(.45,.75,p.y)*(Math.abs(p.x)<.35?1:0),comb:[p.x*.2,-.25,-.45],root:'#7a4316',tip:p.y>.55&&Math.hypot(p.x,p.z)<.42?'#a8713a':'#f0b45c' });
  s.brow=plant(s.head,1900,(p,n)=>Math.abs(p.x)>.42&&p.y<.45||p.y<-.45||n.z<-.2?null:{ len:p.y>.3?.21:.12,comb:[p.x*.3,.35,.15],root:'#5a3417',tip:p.y>.3?'#e8b062':'#d9a866' });
  s.fringe=plant(s.abdomen,2600,(p,n)=>{ const seg=-p.z/LONG*6, f=seg%1; return p.y<-.6||!(f<.22||seg<.9)?null:{ len:seg<.9?.30:.17,comb:[0,-.05,-.9],root:'#8a5220',tip:seg<.9?'#eeb765':'#f3d8a4' }; }); return s;
}

export function meadowBee(root,kit,item) {
  shapes??=shape(); const { group,mesh,sign }=kit, scene=root.parent, tex={ value:grit() }, clock={ value:0 }, gaze={ value:new THREE.Vector2() }, count={ value:0 }, sunEye={ value:0 }, cloudEye={ value:0 }, blur={ value:1 }, sunAt={ value:new THREE.Vector2(-.2,.150) };
  mood(root,{ sky:1.25,key:3.3,rim:1.1,skyColor:'#dcecff',groundColor:'#6f8a3c',keyColor:'#ffe9bf',rimColor:'#ffe6cf' }); const [,sun,fill]=scene.children.filter(o=>o.isLight); fill.position.set(5,3,9); sun.position.copy(SUN).multiplyScalar(14); root.add(sun.target); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0008; sun.shadow.normalBias=.02; sun.shadow.radius=5; Object.assign(sun.shadow.camera,{ left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:2,far:26 });
  const shot=lens(scene,{ look:V(0,.35,0),turn:0,up:.12,w:7.2,h:6.5 },(ratio,r,cam)=>{ cam.near=.4; cam.far=3000; cam.updateProjectionMatrix(); sunAt.value.x=-Math.min(.235,.17*ratio); shot.w=base*mix(.80,1,smooth(.3,.9,ratio)); }), aim=scene.onBeforeRender, soft=softfocus(root,{ tall:540,glow:1.0 }), far=soft.far; let first=true, base=7;
  scene.onBeforeRender=(r,s,cam)=>{ aim(r,s,cam); if (first) { first=false; for (const o of scene.children) if (o.isSprite) o.visible=false; } soft.draw(r,cam); };

  /* ---------- de wei, onscherp ---------- */
  const U={ tex,clock,gaze,count,sunEye,cloudEye,blur,sunAt }, S=glsl(SUN), HEAD=`uniform sampler2D tex; uniform float clock,count,sunEye,cloudEye,blur; uniform vec2 gaze,sunAt; const vec3 LOW=vec3(.86,.88,.72), HIGH=vec3(.10,.36,.80), SUNNY=vec3(1.,.88,.62); vec3 haze(vec3 c,float d){ return mix(c,LOW*.92,(1.-exp(-d*.0022))*.72); }\n`;
  const heaven=mesh(far,new THREE.SphereGeometry(1,40,24),new THREE.ShaderMaterial({ side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:U,vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',fragmentShader:`varying vec3 dir; ${HEAD}${EYE}
    float puff(vec2 p,vec2 c,float s){ vec2 q=(p-c)/s; float b=.85-length(q-vec2(-.15,.05)); b=max(b,.62-length(q-vec2(-1.,-.16))); b=max(b,.66-length(q-vec2(.72,-.05))); b=max(b,.42-length(q-vec2(1.45,-.28))); b=max(b,.40-length(q-vec2(-1.6,-.32))); b=max(b,.55-length((q-vec2(0.,-.40))*vec2(.30,1.))); return b*smoothstep(-.80,-.55,q.y); }
    void main(){ vec3 d=normalize(dir); vec2 a=vec2(atan(d.x,-d.z),asin(d.y)); vec3 c=mix(LOW,HIGH,smoothstep(.0,.26,a.y)); vec2 s=a-sunAt; float r=length(s); c+=SUNNY*(.42*exp(-r*10.)+.12*exp(-r*3.));
      float n=texture2D(tex,a*vec2(1.6,3.2)+vec2(clock*.0015,0.)).r-.5; vec2 C[4]; C[0]=vec2(.13,.150); C[1]=vec2(-.45,.17); C[2]=vec2(.40,.115); C[3]=vec2(-.06,.29); for(int i=0;i<4;i++){ float z=i==2?.036:.046; vec2 at=C[i]+vec2(.006*sin(clock*.12+float(i)),0.); float b=puff(a+vec2(n*.022,n*.026),at,z), m=smoothstep(.0,.30,b); vec3 white=mix(vec3(.72,.80,.92),vec3(1.18,1.13,1.02),smoothstep(-.6,.6,(a.y-at.y)/z+n)); c=mix(c,white,m*.95);
        if(cloudEye>0.) for(int k=0;k<2;k++){ vec2 e=(a-at-vec2(k==0?-.021:.021,.0))/.0175; if(dot(e,e)<1.) c=mix(c,eye(e,gaze*.8,cloudEye*blink(clock,float(i)*.27),vec3(.16,.42,.80),vec3(.98,.96,.92)),smoothstep(1.,.93,length(e))*step(.01,cloudEye)); } }
      vec2 e=s/.050; float l=length(e); vec3 disc=mix(SUNNY*1.45,eye(e,gaze,sunEye*blink(clock,.61),vec3(.95,.45,.05),vec3(1.5,1.12,.42)),smoothstep(.0,.12,sunEye)); c=mix(c,disc,smoothstep(1.,.94,l)); float beam=smoothstep(.55,.85,cos(atan(e.y,e.x)*12.+.12*sin(clock)))*smoothstep(1.10,1.16,l)*smoothstep(1.55,1.45,l); c=mix(c,vec3(1.6,1.05,.25),beam*smoothstep(.05,.4,sunEye)); gl_FragColor=vec4(c,1.);${OUT}}` })); heaven.frustumCulled=false; heaven.renderOrder=-9;
  mesh(far,new THREE.PlaneGeometry(2400,1500).rotateX(-Math.PI/2).translate(0,FIELD,-700),new THREE.ShaderMaterial({ uniforms:U,vertexShader:'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec3 w; ${HEAD} void main(){ vec4 a=texture2D(tex,w.xz*.004), b=texture2D(tex,w.xz*.031), k=texture2D(tex,w.xz*.12); vec3 c=mix(vec3(.10,.22,.035),vec3(.34,.46,.08),a.r*.8+.5*(b.g-.5)); c=mix(c,vec3(.80,.66,.10),smoothstep(.55,.66,a.g)*.45*k.a*2.); c*=.55+.9*b.r; gl_FragColor=vec4(haze(c*vec3(1.5,1.4,1.1),length(w.xz)),1.);${OUT}}` }));
  const LAND='varying vec3 n,w,c; uniform float clock; void main(){ vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); n=normalize(mat3(instanceMatrix)*normal); w=p.xyz; c=instanceColor; gl_Position=projectionMatrix*viewMatrix*p; }', landSkin=new THREE.ShaderMaterial({ uniforms:U,vertexShader:LAND,fragmentShader:`varying vec3 n,w,c; ${HEAD} void main(){ float l=max(0.,dot(normalize(n),${S})); vec3 q=c*(vec3(.42,.50,.52)+SUNNY*l*1.5)*(.8+.4*texture2D(tex,w.xy*.02).r); gl_FragColor=vec4(haze(q,length(w.xz)*.8),1.);${OUT}}` });
  const HILLS=[[-165,-430,185,47],[70,-470,150,37],[290,-420,190,52]], put=new THREE.Object3D(), tone=new THREE.Color(), crowd=(geo,n,skin,place)=>{ const m=new THREE.InstancedMesh(geo,skin,n); for (let i=0; i<n; i++) { put.rotation.set(0,0,0); m.setColorAt(i,tone.set(place(put,i)||'#fff')); put.updateMatrix(); m.setMatrixAt(i,put.matrix); } m.frustumCulled=false; far.add(m); return m; };
  crowd(new THREE.SphereGeometry(1,40,16,0,tau,0,Math.PI/2),3,landSkin,(o,i)=>{ const [x,z,w,h]=HILLS[i]; o.position.set(x,FIELD,z); o.scale.set(w,h,60); return ['#6f9c3a','#86ad48','#5f9238'][i]; });
  crowd(new THREE.IcosahedronGeometry(1,1),170,landSkin,(o,i)=>{ const a=(rnd(i)-.5)*1.9, d=250+90*rnd(i+3), s=6+10*rnd(i+5)*(.4+.6*Math.abs(Math.sin(a*7+1))); o.position.set(Math.sin(a)*d,FIELD+s*.55,-Math.cos(a)*d); o.scale.set(s*1.1,s,s); return ['#3f7a2c','#5d9438','#7fae3f'][i%3]; });
  // Bloemen: dichtbij groot, verderop een tapijt. De best zichtbare krijgen het eerst een oog.
  const TINT=['#ffffff','#ffffff','#fff6da','#ff4a33','#4a76ff','#ffcf33','#ff8ac0','#ffffff','#b06ae8'], spots=Array.from({ length:FLOWERS },(_,i)=>{ const d=7+95*rnd(i+1)**1.7, a=(rnd(i*3+2)-.5)*1.15; return { x:Math.sin(a)*(d+9),z:9-Math.cos(a)*(d+9)-2,h:1.2+4.6*rnd(i+5)**1.3,s:.75+.75*rnd(i+8),a,d }; }).sort((p,q)=>p.d+30*Math.max(0,Math.abs(p.a)-.22)-q.d-30*Math.max(0,Math.abs(q.a)-.22));
  const wild=new THREE.InstancedMesh(shapes.wild,new THREE.ShaderMaterial({ side:THREE.DoubleSide,uniforms:U,vertexShader:`attribute float part; varying vec3 n,w,c; varying vec2 v; varying float vP,id,open; uniform float clock,count; void main(){ id=float(gl_InstanceID); vP=part; open=clamp(count-id,0.,1.); v=position.xy/.40; vec3 q=position*(part>.5?mix(1.,1.75,open):1.); vec4 p=instanceMatrix*vec4(q,1.); p.x+=.16*sin(clock*1.1+p.x*.3+id); n=normalize(mat3(instanceMatrix)*normal); w=p.xyz; c=instanceColor; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader:`varying vec3 n,w,c; varying vec2 v; varying float vP,id,open; ${HEAD}${EYE} void main(){ vec3 N=normalize(n), E=normalize(cameraPosition-w); if(dot(N,E)<0.) N=-N; float l=max(0.,dot(N,${S})), t=max(0.,-dot(N,${S})); vec3 light=vec3(.50,.56,.62)+SUNNY*(1.25*l+.7*t), k=c*light; if(vP>.5){ vec3 heart=(c.r>.9&&c.g<.2?vec3(.05,.03,.05):vec3(.95,.58,.05))*light*(.75+.5*smoothstep(1.,.2,length(v))); float h=fract(sin(id*12.9898)*43758.5453); vec3 iris=h<.35?vec3(.20,.42,.75):h<.65?vec3(.42,.24,.08):vec3(.20,.50,.18); k=mix(heart,eye(v,gaze,blink(clock,h),iris,vec3(.95,.66,.12))*1.05,smoothstep(.3,.7,open)); } gl_FragColor=vec4(haze(k,length(w.xz)),1.);${OUT}}` }),FLOWERS); wild.frustumCulled=false; far.add(wild);
  const eyePoint=V(0,1.6,12), aimAt=new THREE.Object3D(); spots.forEach((p,i)=>{ put.position.set(p.x,FIELD+p.h+.028*p.d,p.z); aimAt.position.copy(put.position); aimAt.lookAt(eyePoint.x+16*(rnd(i+40)-.5),eyePoint.y+3+9*rnd(i+41),eyePoint.z); put.quaternion.copy(aimAt.quaternion); put.scale.setScalar(p.s); put.updateMatrix(); wild.setMatrixAt(i,put.matrix); wild.setColorAt(i,tone.set(TINT[Math.floor(rnd(i+61)*TINT.length)])); });
  // Gras en stelen: smalle sprieten die meewaaien.
  const reed=new THREE.BufferGeometry(); reed.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,-.32,.55,.1,.32,.55,.1,0,1,.32],3)); reed.setIndex([0,1,2,2,1,3,2,3,4]); const GRASS=3900, CLOSE=600, grass=new THREE.InstancedMesh(reed,new THREE.ShaderMaterial({ side:THREE.DoubleSide,uniforms:U,vertexShader:'varying vec3 w,c; varying float k; uniform float clock; void main(){ k=position.y; vec4 p=instanceMatrix*vec4(position,1.); p.x+=.5*k*k*sin(clock*1.1+p.x*.3+p.z*.1); w=p.xyz; c=instanceColor; gl_Position=projectionMatrix*viewMatrix*p; }',fragmentShader:`varying vec3 w,c; varying float k; ${HEAD} void main(){ gl_FragColor=vec4(haze(c*(.25+1.6*k)*vec3(1.35,1.25,1.),length(w.xz)),1.);${OUT}}` }),GRASS); grass.frustumCulled=false; far.add(grass);
  for (let i=0; i<GRASS; i++) { const p=spots[i]; put.rotation.set(0,(rnd(i+3)-.5)*1.6,.3*(rnd(i+4)-.5)); if (p) { put.rotation.set(0,0,0); put.position.set(p.x,FIELD,p.z-.05); put.scale.set(.16,p.h+.028*p.d,.1); } else if (i>=GRASS-CLOSE) { put.position.set((rnd(i*3+2)-.5)*14,FIELD,1+24*rnd(i+1)); put.scale.set(.2+.16*rnd(i+6),2.4+2.6*rnd(i+5),1.4); } else { const d=2+92*rnd(i+1)**1.75, a=(rnd(i*3+2)-.5)*(d<16?2.2:1.2); put.position.set(Math.sin(a)*(d+3),FIELD,8-Math.cos(a)*(d+3)); put.scale.set(.22+.2*rnd(i+6),2.2+3.6*rnd(i+5),1.8); } put.updateMatrix(); grass.setMatrixAt(i,put.matrix); grass.setColorAt(i,tone.set(['#5f9a30','#7db83c','#4c862c','#9cc850'][i%4])); }
  // Dauw en zon tussen het gras: puntjes die onscherp ronde schijven worden.
  const dots=new THREE.InstancedMesh(new THREE.CircleGeometry(1,8),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:U,vertexShader:'varying float id; void main(){ id=float(gl_InstanceID); gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }',fragmentShader:`varying float id; ${HEAD} float r(float x){ return fract(sin(x*127.1+11.7)*43758.5453); } void main(){ gl_FragColor=vec4(mix(SUNNY,vec3(.8,1.,.45),r(id))*(1.+3.*r(id+5.))*(.6+.4*sin(clock*(.6+r(id+2.))+id*3.))*blur,1.);${OUT}}` }),130); dots.frustumCulled=false; far.add(dots); for (let i=0; i<130; i++) { const d=22+110*rnd(i+1), a=(rnd(i*3+2)-.5)*1.1; put.rotation.set(0,0,0); put.position.set(Math.sin(a)*d,FIELD+1+(5+.05*d)*rnd(i+7),-Math.cos(a)*d); put.scale.setScalar(.0035*(d+12)*(.6+rnd(i+9))); put.updateMatrix(); dots.setMatrixAt(i,put.matrix); }

  /* ---------- losse ogen, op de bij en op de heuvels ---------- */
  const eyeball=(parent,max,distant)=>{ const g=shapes.bead.clone(), info=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4); g.setAttribute('info',info); const m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({ uniforms:{ ...U,wide:{ value:1 } },vertexShader:'attribute vec4 info; varying vec3 e,n,w; varying vec4 vI; void main(){ e=position; vI=info; vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); w=p.xyz; n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*(normal/vec3(1.,1.,.6))); gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`varying vec3 e,n,w; varying vec4 vI; uniform float wide; ${HEAD}${EYE} void main(){ vec3 q=normalize(e), N=normalize(n), E=normalize(cameraPosition-w), R=reflect(-E,N); float h=fract(vI.x); vec3 iris=${distant?'vec3(.20,.42,.10)':'mix(vec3(.36,.17,.05),vec3(.50,.27,.07),h)'}; vec3 c=q.z<.0?vI.yzw*.6:eye(q.xy*1.04,gaze,wide*blink(clock,h),iris,vI.yzw); float l=max(0.,dot(N,${S})*.7+.3); c*=vec3(.62,.66,.70)+SUNNY*l*.75; ${distant?'c=haze(c,length(w.xz)*.08);':`float fr=.03+.35*pow(1.-max(0.,dot(N,E)),3.); c+=mix(vec3(.12,.20,.05),vec3(.55,.78,1.),smoothstep(-.1,.3,R.y))*fr+vec3(1.,.95,.85)*1.6*pow(max(0.,dot(R,${S})),70.);`} gl_FragColor=vec4(c,1.);${OUT}}` }),max); m.frustumCulled=false; m.count=0; parent.add(m); return { mesh:m,info,wide:m.material.uniforms.wide }; };
  const landEyes=eyeball(far,6,true); HILLS.forEach(([x,z,w,h],i)=>{ for (const s of [-1,1]) { const k=i*2+(s>0?1:0), r=h*.24; put.rotation.set(0,0,0); put.position.set(x*.93+s*r*1.12,FIELD+h*.78,z+46); put.scale.set(r,r,r*.6); put.updateMatrix(); landEyes.mesh.setMatrixAt(k,put.matrix); tone.set(['#86b544','#9cc258','#78ab44'][i]); landEyes.info.setXYZW(k,i*.31+.12,tone.r,tone.g,tone.b); } }); landEyes.wide.value=0;

  /* ---------- bloem en bij ---------- */
  const skin=matte(), petals=matte({ side:THREE.DoubleSide,roughness:.62 }), old=petals.onBeforeCompile; petals.onBeforeCompile=sh=>{ old(sh); sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','vec3 pn=normalize(vNormal), pe=normalize(vViewPosition); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.78,.70)*(.10+.34*pow(1.-abs(dot(pn,pe)),2.));'); }; petals.customProgramCacheKey=()=>'weibloem'; shadows(petals);
  const all=group(root,0,-.95,0); all.rotation.x=.17; const bloom=group(all), blossom=mesh(bloom,shapes.flower,petals); blossom.castShadow=blossom.receiveShadow=true; bloom.rotation.x=.1;
  if (item.signs) for (const [mark,a,r] of [['+',-.47,2.62],['−',.06,2.62],['×',.52,2.66],['÷',.96,2.72]]) { const m=sign(bloom,'#b8357e',mark,Math.sin(a)*r*.85,.15,Math.cos(a)*r*.85,.52,.07); m.rotation.set(-Math.PI/2+.05,0,0); }
  const turn=group(all,0,.34,0), bee=group(turn,0,1.42,0); bee.scale.setScalar(1.08); const strands=hairSkin();
  coat(bee,shapes.trunk,pelt({ fluff:.20,grain:[40,40,14],comb:[0,-.1,-.45],layers:7,tint:'diffuseColor.rgb*=mix(.34,.98,vLayer);' })); const mane=hairs(bee,shapes.mane,strands);
  const tail=group(bee,0,.02,-.72); coat(tail,shapes.abdomen,pelt({ fluff:.05,grain:[52,52,12],comb:[0,0,-.9],layers:4,tint:`float seg=-vFur.z/2.72*6., f=fract(seg), id=floor(seg); vec3 amber=mix(vec3(.74,.31,.035),vec3(.55,.20,.03),clamp(id/5.,0.,1.)), dark=vec3(.024,.013,.010); float d=smoothstep(.56-.05*id,.68-.05*id,f+.03*sin(atan(vFur.x,vFur.y)*3.)); if (id>4.5) d=1.; diffuseColor.rgb=mix(amber,dark,d); float pale=smoothstep(.14,.05,f)*step(.5,id); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.60,.32),pale*(.35+.6*vLayer));` })); hairs(tail,shapes.fringe,strands);
  mesh(bee,shapes.legs,skin).castShadow=true; for (const s of [-1,1]) mesh(bee,shapes.pollen,skin,s*1.33,-.58,-.92).rotation.z=s*-.2;
  const ghost=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false }), cast=(p,s,...at)=>{ const m=mesh(p,shapes.bead,ghost,...at); m.scale.set(...s); m.castShadow=true; }; cast(bee,[.98,.92,1],0,0,0); cast(tail,[.84,.76,1.4],0,-.12,-1.3);
  const films=[wingSkin(0),wingSkin(1)], wings=[-1,1].map(s=>{ const w=group(bee,s*.42,.6,-.02), g=group(w); g.scale.x=s; for (const [i,geo,y,z,r] of [[1,shapes.hind,-.03,-.16,.42],[0,shapes.fore,.03,.04,.1]]) { const m=mesh(g,geo,films[i],0,y,z); m.rotation.y=r; m.renderOrder=3+(i?0:1); } return w; });
  const neck=group(bee,0,-.02,.86), skull=group(neck,0,-.02,.46); skull.scale.setScalar(1.28); cast(skull,[.7,.66,.5],0,-.05,0);
  coat(skull,shapes.head,pelt({ fluff:.07,grain:[60,60,22],comb:[0,.35,.2],layers:5,tint:'diffuseColor.rgb*=mix(.5,1.05,vLayer);' })); const brow=hairs(skull,shapes.brow,strands); mesh(skull,shapes.mouth,skin);
  const compound=facets(), pair=[-1,1].map(s=>{ const m=mesh(skull,shapes.ball,compound,s*.5,.08,.13); m.scale.set(.25,.47,.27); m.rotation.set(0,s*.95,-s*.2,'YXZ'); return m; });

  /* De twee grote ogen horen er vanaf 2 altijd bij. Elk oog extra komt in een boog op haar voorhoofd, steeds netjes in het midden, en daarna in kransen in haar kraag. */
  const HEADS=[[5,(t)=>[Math.sin(t)*.60,Math.cos(t)*.60+.02,.20+.05*Math.cos(t)],.345,.105],[3,t=>[t,.30-.12*t*t,.47-.25*t*t],.235,.098],[2,t=>[t,-.17,.53-.2*t*t],.23,.092]], COLLAR=[[9,.98,.37],[10,1.36,.33],[9,1.80,.36]], faceSet=eyeball(skull,11), neckSet=eyeball(bee,28), SKIN=new THREE.Color('#c07a30');
  function rows(extra) { const top=[], rest=[]; let left=extra; for (const [most,at,step,s] of HEADS) { const m=Math.min(left,most); left-=m; for (let j=0; j<m; j++) { const p=V(...at((j-(m-1)/2)*step)); top.push([p,V(p.x*.5/FACE[0],p.y*.55,1).normalize(),s]); } }
    for (const [most,phi,step] of COLLAR) { const m=Math.min(left,most); left-=m; for (let j=0; j<m; j++) { const t=(j-(m-1)/2)*step, d=V(Math.sin(phi)*Math.sin(t),Math.sin(phi)*Math.cos(t),Math.cos(phi)); rest.push([V(d.x*(TRUNK[0]+.24),d.y*(TRUNK[1]+.22),d.z*(TRUNK[2]+.2)),V(d.x*.6,d.y*.6,d.z*.5+.75).normalize(),.135]); } } return [top,rest]; }
  const FRONT=V(0,0,1), ONE=[[V(0,.17,.34),V(0,.12,1).normalize(),.42]]; let lists=[[],[]], shown=0, want=0;
  const seed=(set,list,from)=>{ set.mesh.count=list.length; list.forEach(([p,d,s],i)=>{ const k=clamp(shown-from-i,0,1), z=s*(k<1?k*(1.6-.6*k):1); put.position.copy(p); put.quaternion.setFromUnitVectors(FRONT,d); put.scale.set(z,z,z*.62); put.updateMatrix(); set.mesh.setMatrixAt(i,put.matrix); set.info.setXYZW(i,rnd(i*3+from+1),SKIN.r,SKIN.g,SKIN.b); }); set.mesh.instanceMatrix.needsUpdate=set.info.needsUpdate=true; };
  let yaw=null, dip=0, x=0, goal=0, began=true, laid=-1;
  return {
    width:item.signs?7.6:6.9,height:6.3,dir:[0,1.5,10],look:[0,.15,0],halo:'#d8f0b0',warm:soft.warm,
    set(n) { want=n=n||0; goal=n?Math.log10(n):0; lists=n===1?[ONE,[]]:rows(clamp(n-2,0,BEE-2)); shown=Math.min(shown,n); brow.clear(lists[0]); mane.clear(lists[1]); laid=-1; },
    update(t,dt) {
      clock.value=t%3600; const k=began?1:glide(dt,4); began=false; x+=(goal-x)*k; if (Math.abs(goal-x)<.001) x=goal; const most=Math.min(want,BEE); shown=dt?Math.min(most,shown+dt*(6+most*.6)):most;
      if (laid!==shown) { laid=shown; pair.forEach(m=>{ m.visible=want!==1; }); seed(faceSet,lists[0],want===1?0:2); seed(neckSet,lists[1],2+lists[0].length); }
      gaze.value.set(.13*Math.sin(t*.55)+.05*Math.sin(t*1.7),-.03+.08*Math.sin(t*.41));
      count.value=want>BEE?Math.min(FLOWERS,(want-BEE)*(dt?smooth(.0,1,x/Math.max(.01,goal)):1)):0; const focus=smooth(1.75,3.0,x), wide=smooth(1.7,4.2,x); soft.radius=mix(.022,.0024,focus); blur.value=1-focus; sunEye.value=smooth(3.6,5.0,x); cloudEye.value=smooth(5.0,6.4,x); landEyes.wide.value=smooth(6.4,7.6,x); landEyes.mesh.count=x>6.4?6:0;
      base=mix(item.signs?7.8:7.0,9.6,wide); shot.h=mix(6.5,8.8,wide); shot.look.y=mix(.32,.75,wide);
      // Leeg: van achteren, kop in de bloem. Met een gok kijkt ze je aan.
      const aimYaw=want?.36:2.62, g=glide(dt,5); yaw=yaw===null?aimYaw:yaw+(aimYaw-yaw)*g; dip+=((want?0:1)-dip)*g; turn.rotation.y=yaw+.05*Math.sin(t*.6); turn.position.set(0,.34,-.35+.6*smooth(1,2.2,yaw));
      bee.rotation.x=.12*dip-.10*(1-dip)+.012*Math.sin(t*2.1); bee.position.y=1.42+.02*Math.sin(t*2.1); neck.rotation.set(.12+.95*dip+.05*Math.sin(t*1.1),.12*Math.sin(t*.7)*(1-dip),.09*Math.sin(t*.53)*(1-dip)); tail.rotation.x=-.1+.035*Math.sin(t*3.2);
      wings.forEach((w,i)=>{ const s=i?1:-1, buzz=t?.05*Math.sin(t*38)*smooth(.35,.8,Math.sin(t*.9)):0; w.rotation.set(mix(.40,-.1,dip),s*.62,s*(.46+buzz),'YXZ'); }); bloom.rotation.z=.015*Math.sin(t*.8);
    },
  };
}
