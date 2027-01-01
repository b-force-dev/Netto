/* Een hoge dubbele hamburger: drie broodjes, twee schijven vlees, gesmolten kaas, sla, augurk en saus. Maten in decimeters, de onderkant op nul.
   Daarbij het pakpapier: eerst een dichtgesnoerd pakje, daarna het vel waar de burger op staat. */
import * as THREE from 'three';
import { Clay, join, noise } from '../clay.js';
import { V, rnd } from '../worlds.js';
import { HEX, grit, shadows } from './optics.js';
import { smooth } from './diorama.js';
import { tau } from './kit.js';
import { portions } from './portions.js';

const mix=(a,b,k)=>a+(b-a)*k, C=(...a)=>new THREE.Color(...a);
// Draaivorm met hobbels; paint geeft per punt [kleur, glans].
function* turn(profile,seg,bump,paint) {
  const pts=new THREE.CatmullRomCurve3(profile.map(([r,y])=>V(r,y,0)),false,'centripetal').getSpacedPoints(profile.length*5), R=pts.length, pos=[], idx=[], rgb=[], gl=[];
  for (let i=0; i<=seg; i++) for (let j=0; j<R; j++) { if (!j&&i%8===7) yield; const a=i/seg*tau, s=Math.sin(a), c=Math.cos(a), r=Math.max(0,pts[j].x), y=pts[j].y, [dr,dy]=bump(s*r,y,c*r,r); pos.push(s*(r+dr),y+dy,c*(r+dr)); if (i<seg&&j<R-1) { const q=i*R+j; idx.push(q,q+R,q+1,q+1,q+R,q+R+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); yield; g.computeVertexNormals(); const N=g.attributes.normal; for (let j=0; j<R; j++) { const a=j, b=seg*R+j, n=V(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize(); N.setXYZ(a,n.x,n.y,n.z); N.setXYZ(b,n.x,n.y,n.z); }
  for (let i=0; i<pos.length/3; i++) { if (i%400===399) yield; const [c,k]=paint(pos[i*3],pos[i*3+1],pos[i*3+2],N.getY(i),Math.hypot(pos[i*3],pos[i*3+2])); rgb.push(c.r,c.g,c.b); gl.push(k); } g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(gl,1)); return g;
}
const PALE=C('#f0cf8e'), GOLD=C('#cf8232'), DEEP=C('#8c3f12'), CRUMB=C('#f6e2b4'), TOAST=C('#c98d48');
const soft=k=>(x,y,z)=>[k*(noise(x*2.4+5,y*2.4+5,z*2.4+5)-.5)+k*.25*(noise(x*7,y*7+9,z*7)-.5),k*.5*(noise(x*2+15,y*2,z*2+5)-.5)];
function* buns() {
  const crust=(lo,hi)=>(x,y,z,ny,r)=>{ const k=smooth(lo,hi,y+.05*(noise(x*4+3,y*4,z*4)-.5)), c=C().copy(PALE).lerp(GOLD,smooth(0,.42,k)).lerp(DEEP,smooth(.45,1.05,k)*.85); return [c,.55*smooth(.1,.5,k)]; };
  const cut=(paint,at,up)=>(x,y,z,ny,r)=>{ if ((up?ny>.75:ny<-.75)&&Math.abs(y-at)<.05) { const e=smooth(.36,.55,r)*.7+.5*(noise(x*9+3,1,z*9)-.35); return [C().copy(CRUMB).lerp(TOAST,Math.max(0,Math.min(1,e))),0]; } return paint(x,y,z,ny,r); };
  const base=yield* turn([[0,.0],[.42,.0],[.53,.03],[.575,.095],[.56,.155],[.54,.17],[.40,.172],[0,.172]],72,soft(.03),cut((x,y,z,ny)=>{ const [c]=crust(-.05,.35)(x,.02+(.17-y)*1.5,z,ny); return [c,.25]; },.172,true));
  const mid=yield* turn([[0,.415],[.42,.415],[.545,.43],[.575,.475],[.55,.52],[.42,.535],[0,.535]],72,soft(.028),(x,y,z,ny,r)=>{ const e=Math.abs(ny); return e>.7?[C().copy(CRUMB).lerp(TOAST,Math.max(0,smooth(.35,.56,r)*.7+.4*(noise(x*9,5,z*9)-.4))),0]:[C().copy(PALE).lerp(GOLD,.55+.5*(noise(x*5,y*9,z*5)-.5)),.2]; });
  const top=yield* turn([[0,.80],[.44,.80],[.555,.815],[.605,.875],[.585,.965],[.49,1.075],[.34,1.155],[.17,1.195],[0,1.205]],84,soft(.034),cut(crust(.82,1.20),.80,false));
  return join([[base],[mid],[top]]);
}
function* meat() { // twee schijven met een korrelige rand
  const disc=(y,s)=>turn([[0,y-.052],[.46,y-.054],[.565,y-.035],[.595,y+.002],[.57,y+.038],[.47,y+.054],[0,y+.052]],110,(x,yy,z,r)=>{ const k=smooth(.2,.5,r), n=noise(x*9+s,yy*12+s,z*9)-.5, f=noise(x*24+s,yy*26,z*24+s)-.5, big=noise(x*3+s,1,z*3)-.5; return [k*(.060*big+.050*n+.026*f),.022*n+.012*f]; },(x,yy,z,ny,r)=>{ const n=noise(x*13+s,yy*15,z*13+s), f=noise(x*34,yy*34+s,z*34); return [C('#4a2414').lerp(C('#8c4a26'),Math.min(1,n*.9)).lerp(C('#26110a'),smooth(.55,.85,f)*.65),.25+.6*smooth(.45,.8,n)]; });
  return join([[yield* disc(.292,4)],[yield* disc(.678,17)]]);
}
// Een vierkante plak die over de rand van het vlees hangt.
function cheese(y,turnBy,R=.60) {
  const N=30, S=.60, pos=[], idx=[], rgb=[], put=(low)=>{ for (let j=0; j<=N; j++) for (let i=0; i<=N; i++) { let x=(i/N*2-1)*S, z=(j/N*2-1)*S; const r=Math.hypot(x,z)||1e-6, a=Math.atan2(x,z), over=Math.max(0,r-R+.03), rr=Math.min(r,R-.03)+Math.min(over,.045)+Math.max(0,over-.045)*.16+.008*Math.sin(a*7+turnBy*3)*smooth(0,.05,over), dy=-.75*Math.max(0,over-.022)-.10*smooth(0,.12,over)*(.5+.5*Math.sin(a*5+turnBy)); const u=x/r*rr, w=z/r*rr, c=Math.cos(turnBy), s=Math.sin(turnBy), k=smooth(0,.15,over); pos.push(u*c+w*s+(low?-x/r*.012*k*c-z/r*.012*k*s:0),y+dy-(low?.014*(1-k):0),-u*s+w*c+(low?x/r*.012*k*s-z/r*.012*k*c:0)); rgb.push(...C('#ffb01e').lerp(C('#f08a10'),.35*k+.25*(noise(x*4+y*9,2,z*4)-.3)).toArray()); } };
  put(false); put(true); const W=N+1, M=W*W; for (let j=0; j<N; j++) for (let i=0; i<N; i++) { const a=j*W+i; idx.push(a,a+W,a+1,a+1,a+W,a+W+1,M+a,M+a+1,M+a+W,M+a+1,M+a+W+1,M+a+W); } for (let i=0; i<N; i++) for (const [a,b] of [[i,i+1],[N*W+i+1,N*W+i],[(i+1)*W,i*W],[i*W+N,(i+1)*W+N]]) idx.push(a,b,M+a,b,M+b,M+a);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function lettuce(y,s,out=.70) { // gekrulde rand; binnen het brood ligt hij plat
  const A=260, R=9, pos=[], idx=[], rgb=[]; for (let i=0; i<=A; i++) for (let j=0; j<=R; j++) { const a=i/A*tau, q=j/R, wide=out*(.90+.16*noise(Math.sin(a)*2+s,s,Math.cos(a)*2+3)), r=mix(.36,wide,q), k=smooth(.555,wide,r), wave=Math.sin(a*19+3*Math.sin(a*3+s))*.045+Math.sin(a*43+s*2+2*Math.sin(a*5))*.020, rr=r+k*.02*Math.sin(a*31+s); pos.push(Math.sin(a)*rr,y-.075*k*k+wave*k,Math.cos(a)*rr); rgb.push(...C('#dfe9a0').lerp(C('#6fae2c'),smooth(.25,.9,q)).lerp(C('#3f7d1c'),smooth(.86,1,q)*.55+.25*(noise(a*9,q*4,s)-.4)).toArray()); if (i<A&&j<R) { const n=i*(R+1)+j; idx.push(n,n+R+1,n+1,n+1,n+R+1,n+R+2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function* filling() {
  const L=[]; for (const q of [[.362,.55],[.748,-.12]]) { L.push([cheese(...q),null,{ gloss:.55 }]); yield; } for (const q of [[.395,2,.71],[.215,9,.68],[.785,14,.70]]) { L.push([lettuce(...q),null,{ gloss:.25 }]); yield; }
  // Augurk onder het bovenste broodje, saus langs de randen.
  for (const [a,y] of [[.35,.595],[1.75,.597],[3.3,.595],[4.9,.597]]) { const g=new THREE.CylinderGeometry(.155,.155,.028,36,1), P=g.attributes.position; for (let i=0; i<P.count; i++) { const b=Math.atan2(P.getX(i),P.getZ(i)), r=Math.hypot(P.getX(i),P.getZ(i)), k=r>.1?1+.03*Math.sin(b*14):1; P.setX(i,P.getX(i)*k); P.setZ(i,P.getZ(i)*k); } g.computeVertexNormals(); L.push([g.rotateX(.10).rotateY(a).translate(Math.sin(a)*.455,y,Math.cos(a)*.455),'#8c9a34',{ gloss:.6 }]); }
  const s=new Clay('#f3cf9c',.05), drip=(y,seed,low)=>{ for (let i=0; i<30; i++) { const a=i/30*tau+rnd(i+seed)*.12, h=rnd(i*3+seed), r=.535+.03*h; s.ball([Math.sin(a)*r,y-.010*h,Math.cos(a)*r],[.075,.026,.075]); if (h>.72) s.limb([Math.sin(a)*(r+.05),y-.005,Math.cos(a)*(r+.05)],[Math.sin(a)*(r+.075),y-low*(.5+h*.6),Math.cos(a)*(r+.075)],.024,.031,{ k:.03 }); } };
  drip(.558,3,.10); drip(.182,50,.08); L.push([yield* s.sculpt({ cell:.030,box:[-.75,.05,-.75,.75,.64,.75],shade:.4 }),null,{ gloss:.8 }]);
  yield; for (let i=0; i<34; i++) { const a=rnd(i*3)*tau, up=i%2, r=.55+.055*rnd(i+4); L.push([new THREE.BoxGeometry(.035,.022,.028).rotateY(a*3).rotateX(rnd(i))
    .translate(Math.sin(a)*r,(up?.578:.200)+.012*rnd(i+9),Math.cos(a)*r),'#f7f1e0',{ gloss:.5 }]); }
  return join(L);
}
function seeds() {
  const g=new THREE.SphereGeometry(1,7,5), P=g.attributes.position; for (let i=0; i<P.count; i++) { const z=P.getZ(i); P.setXYZ(i,P.getX(i)*.0165*(1-.38*z),P.getY(i)*.0095,z*.029); } g.computeVertexNormals(); return g;
}
/* Eetbaar materiaal: gloed van binnenuit (uHot) en doorschijnende blaadjes en kaas (thin). */
export function tasty(u,{ key,glsl='',thin=0,options={},bump='' }) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.72,...options }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u); s.vertexShader='attribute float aGloss; varying float vG; varying vec3 vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vG=aGloss; vL=position;');
    s.fragmentShader=`varying float vG; varying vec3 vL; uniform sampler2D uGrit; uniform float uHot, uSpace; ${HEX}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${glsl} }`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.20,vG);').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+bump)
      .replace('#include <opaque_fragment>',`{ float r=length(vL.xz), gap=smoothstep(.62,.40,r)*step(vL.y,1.0), ndv=clamp(dot(normal,normalize(vViewPosition)),0.,1.); vec3 warm=vec3(1.,.50,.16); outgoingLight+=diffuseColor.rgb*${thin.toFixed(2)}*vec3(1.,.86,.6)*(.5+.9*uHot); outgoingLight+=(diffuseColor.rgb*.8+.12)*warm*uHot*(1.9*gap+.55*(1.-ndv)+.10); outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(2.1,1.35,.75)+warm*(.16+.8*gap),uSpace*.45); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'burger'+key; return m;
}
const TRI=`vec4 tri(vec3 p,float f){ return texture2D(uGrit,p.xz*f)*.45+texture2D(uGrit,p.xy*f+.3)*.3+texture2D(uGrit,p.zy*f+.6)*.25; }`;
const stock=portions({ buns,meat,fill:filling,seed:seeds });
export const burgerPieces=stock.pieces;
export function* fullBurger(parent,u) {
  const model=stock(); const all=new THREE.Group(); parent.add(all);
  const bread=tasty(u,{ key:'brood',options:{ roughness:.78 },glsl:'float p=texture2D(uGrit,vL.xz*2.3+vL.y*vec2(1.7,1.1)).a, q=texture2D(uGrit,vL.xy*1.1+vL.z*.7).r; diffuseColor.rgb*=.80+.22*q+.26*p; diffuseColor.rgb*=1.-.30*smoothstep(.62,.78,texture2D(uGrit,vL.xz*1.3+vL.y).a)*step(vG,.1);' });
  const beef=tasty(u,{ key:'vlees',options:{ roughness:.62 },glsl:'float p=texture2D(uGrit,vL.xz*2.9+vL.y*vec2(3.1,2.3)).a, q=texture2D(uGrit,vec2(atan(vL.x,vL.z)*1.6,vL.y*3.)).g; diffuseColor.rgb*=.55+.55*p+.45*q;' }), rest=tasty(u,{ key:'beleg',thin:.10,options:{ side:2,roughness:.58 },glsl:'float g=step(vColor.r*1.05,vColor.g), p=texture2D(uGrit,vec2(atan(vL.x,vL.z)*3.2,length(vL.xz)*2.4)).r, v=texture2D(uGrit,vec2(atan(vL.x,vL.z)*7.,length(vL.xz)*.6)).b; diffuseColor.rgb*=mix(1.,(.62+.62*p)*(1.18-.30*smoothstep(.16,.0,v)),g);' });
  const add=(g,m)=>{ const o=new THREE.Mesh(g,m); o.castShadow=o.receiveShadow=true; all.add(o); return o; }; add(model.buns,bread); add(model.meat,beef); add(model.fill,rest);
  yield;
  // Sesamzaad op de bolle kap.
  const cap=model.buns.attributes, spots=[], at=V(), nor=V(), O=new THREE.Object3D(); for (let i=0; i<5000&&spots.length<150; i++) { if (i%500===499) yield; const k=Math.floor(rnd(i*1.7+3)*cap.position.count); at.fromBufferAttribute(cap.position,k); nor.fromBufferAttribute(cap.normal,k); const r=Math.hypot(at.x,at.z); if (at.y<.93||rnd(i+5)>.35+r*1.5||spots.some(p=>p[0].distanceTo(at)<.055)) continue; spots.push([at.clone(),nor.clone(),rnd(i+9)*tau]); }
  yield; const m=new THREE.InstancedMesh(model.seed,new THREE.MeshStandardMaterial({ color:'#f2dfae',roughness:.45 }),spots.length); spots.forEach(([p,n,a],i)=>{ O.position.copy(p).addScaledVector(n,.004); O.quaternion.setFromUnitVectors(V(0,1,0),n); O.rotateY(a); O.scale.setScalar(.9+.25*rnd(i)); O.updateMatrix(); m.setMatrixAt(i,O.matrix); }); m.castShadow=m.receiveShadow=true; m.frustumCulled=false; all.add(m); return all;
}

/* Pakpapier: uOpen 0 = dichtgesnoerd boven de burger, 1 = een gekreukt vel eronder. Eerst naar buiten, dan omlaag, dus nooit door de burger heen. */
export function paper(parent,u) {
  const A=180, R=46, pos=[], idx=[]; for (let i=0; i<=A; i++) for (let j=0; j<=R; j++) { pos.push(i/A,j/R,0); if (i<A&&j<R) { const n=i*(R+1)+j; idx.push(n,n+1,n+R+1,n+1,n+R+2,n+R+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); const v={ ...u,uOpen:{ value:0 } };
  const FOLD=`uniform float uOpen; uniform sampler2D uGrit; float ease(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
    vec3 wrap(vec2 q){ float a=q.x*6.28318, s=q.y, r, y; float side=ease(.24,.34,s), up=clamp((s-.29)/.33,0.,1.);
      if (s<.29) { r=.70*sin(min(1.,s/.29)*1.5708); y=.012+.10*pow(s/.29,6.); } else if (s<.80) { float k=(s-.29)/.51; r=k<.55?mix(.70,.665,k/.55):mix(.665,.125,pow((k-.55)/.45,.80)); y=k<.55?.112+k/.55*.83:.942+.50*pow((k-.55)/.45,1.25); if (k<.55) r+=.030*sin(k/.55*3.14159); } else { float k=(s-.80)/.20; r=.125+.27*pow(k,.8); y=1.442+.24*k-.07*k*k; }
      float n=texture2D(uGrit,vec2(q.x*2.,s*.7)).r-.5, m=texture2D(uGrit,vec2(q.x*5.,s*1.9+.4)).g-.5, pleat=sin(a*13.+4.*n)*.5+sin(a*29.+9.*m)*.25; r+=pleat*(.050*ease(.52,.80,s)*(1.-.55*ease(.80,.82,s)*(1.-ease(.82,1.,s)))+.055*ease(.82,1.,s))+(n*.10+m*.06)*ease(.12,.4,s)*(1.-ease(.66,.79,s)); y+=(n*.07+m*.04)*ease(.4,.6,s)+pleat*.03*ease(.82,1.,s);
      float c=cos(a+.35), d=sin(a+.35), sq=1./pow(pow(abs(c),7.)+pow(abs(d),7.),1./7.), r1=s*1.62*mix(1.,sq,ease(.2,1.,s)), n2=texture2D(uGrit,vec2(sin(a),cos(a))*r1*.17+.5).r-.5, crease=abs(fract(texture2D(uGrit,vec2(sin(a),cos(a))*r1*.12+.1).g*5.)-.5), y1=.010+ease(.62,1.2,r1)*(.11*max(0.,n2+.12)+.045*crease)+.10*pow(max(0.,s-.72)/.28,2.)*(.5+.5*sin(a*3.+1.));
      float o=uOpen, k1=ease(.0,.62,o), k2=ease(.35,1.,o); r=mix(r,r1,k1); y=mix(y+.55*k1*(1.-k1)*s,y1,k2); return vec3(sin(a)*r,y,cos(a)*r); }\n`;
  const m=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.86,side:2 }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,v); s.vertexShader='varying vec3 vP; varying vec2 vQ;\n'+FOLD+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 wp=wrap(position.xy); vec3 objectNormal=normalize(cross(wrap(position.xy+vec2(0.,.004))-wp,wrap(position.xy+vec2(.0025,0.))-wp)+vec3(0.,1e-6,0.)); vP=wp; vQ=position.xy;').replace('#include <begin_vertex>','vec3 transformed=wp;');
    // Kreukels: vlakjes met elk een eigen stand, met scherpe vouwen ertussen.
    s.fragmentShader=`varying vec3 vP; varying vec2 vQ; uniform sampler2D uGrit; uniform float uHot; ${HEX}\n`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n vec2 kq=vec2(vQ.x*4.,vQ.y*1.5); vec4 ka=texture2D(uGrit,kq*.55), kb=texture2D(uGrit,kq*1.6+.3), kc=texture2D(uGrit,vP.xz*2.1+vP.y*vec2(1.3,1.9)); diffuseColor.rgb=mix(hex(222.,198.,164.),hex(248.,234.,208.),ka.r*.5+kb.g*.5)*(.92+.22*kc.a)*(1.-.07*smoothstep(.10,.0,ka.b)); diffuseColor.rgb*=1.-.10*smoothstep(.45,.55,fract(vQ.x*90.))*0.;')
      .replace('#include <normal_fragment_maps>','{ vec2 e=vec2(.004,0.); float h0=texture2D(uGrit,kq*.55).b*.16+texture2D(uGrit,kq*1.6+.3).r, h1=texture2D(uGrit,(kq+vec2(.012,0.))*.55).b*.16+texture2D(uGrit,(kq+vec2(.012,0.))*1.6+.3).r, h2=texture2D(uGrit,(kq+vec2(0.,.012))*.55).b*.16+texture2D(uGrit,(kq+vec2(0.,.012))*1.6+.3).r; vec3 t=normalize(dFdx(-vViewPosition)), b=normalize(dFdy(-vViewPosition)); normal=normalize(normal+(t*(h0-h1)+b*(h0-h2))*.9); }')
      .replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*vec3(1.,.55,.2)*uHot*.35*smoothstep(1.5,.6,length(vP.xz))+diffuseColor.rgb*vec3(.10,.10,.13);\n#include <opaque_fragment>'); };
  const d=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking,side:2 }); d.onBeforeCompile=s=>{ Object.assign(s.uniforms,v); s.vertexShader=FOLD+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=wrap(position.xy);'); };
  const mesh=new THREE.Mesh(g,m); mesh.customDepthMaterial=d; mesh.frustumCulled=false; mesh.castShadow=mesh.receiveShadow=true; parent.add(mesh); return { mesh,v };
}