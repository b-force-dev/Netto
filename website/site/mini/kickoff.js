/* De snelste goal: laag achter het doel in een voetbalstadion bij kunstlicht. Je gok is de tijd tot de bal erin ligt, en zo lang moet het stadion wachten.
   Eén seconde: het koor staat er nog en de halve tribune zoekt zijn plek. Daarna loopt het vol, wordt het ochtend, dommelt iedereen weg, groeit het gras door
   en blijft er een ruïne vol bomen over. De bal rolt altijd door. Alles verloopt op één schaal van seconden. */
import * as THREE from 'three';
import { join, noise } from '../clay.js';
import { matte } from '../studio.js';
import { mist } from '../daybreak.js';
import { V, rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { HEX, dome, grit, lens } from './optics.js';
import { leather } from './topcorner.js';
import { Body, frame } from './anatomy.js';
import { person } from './tailor.js';
import { shared, thicket, kind, PLANTS } from './hawaii.js';

const mix=(a,b,k)=>a+(b-a)*k, GW=2.7, GH=2.25, SPOT=-8, R=.2, HIT=V(-1.5,1.42,1.62), END=1.42, SIDE=12.6, FAR=-20.5, BEND=6;
const path=z=>-.07*(z-SPOT)+.85*Math.sin((z-SPOT)*.68);
const NOISE=`float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float path(float z){ return -.07*(z+8.)+.85*sin((z+8.)*.68); }
  float chalk(vec2 p,float w){ float g=abs(p.y), a=max(abs(p.x)-3.7,abs(p.y+1.35)-1.35), b=max(abs(p.x)-6.6,abs(p.y+2.4)-2.4), c=length(p-vec2(0.,-8.)), d=min(min(abs(p.y),abs(p.y+16.)),min(abs(a),abs(b))); d=min(min(d,abs(p.y+8.)),min(abs(c-2.9),c-.10)); d=min(d,length(p-vec2(0.,-3.7))-.05); return smoothstep(.055+w,.045,d)*step(abs(p.x),9.5); }\n`;

/* ---------- lucht ---------- : nacht, ochtendrood, dag en het goudgroen van een vergeten plek; age loopt van 0 tot 3. */
const SKY=`uniform float uAge, uTime; uniform sampler2D uGrit; uniform vec3 uSun; ${HEX}
  vec3 step4(vec3 a,vec3 b,vec3 c,vec3 d){ return mix(mix(mix(a,b,clamp(uAge,0.,1.)),c,clamp(uAge-1.,0.,1.)),d,clamp(uAge-2.,0.,1.)); }
  vec3 heaven(vec3 d){ float h=max(d.y,0.), near=pow(max(dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5,0.),4.), night=clamp(1.-uAge*1.25,0.,1.);
    vec3 low=step4(hex(46.,76.,146.),mix(hex(226.,130.,128.),hex(255.,190.,112.),near),mix(hex(214.,222.,214.),hex(255.,232.,180.),near),mix(hex(206.,206.,160.),hex(255.,222.,146.),near));
    vec3 mid=step4(hex(20.,34.,92.),mix(hex(122.,92.,150.),hex(240.,132.,118.),near),mix(hex(134.,182.,206.),hex(190.,206.,200.),near),mix(hex(140.,172.,150.),hex(226.,200.,136.),near));
    vec3 top=step4(hex(6.,9.,38.),hex(56.,62.,134.),hex(72.,136.,186.),hex(74.,134.,140.)); vec3 c=mix(low,mid,smoothstep(.10,.30,h)); c=mix(c,top,smoothstep(.22,.52,h));
    vec2 q=vec2(atan(d.x,-d.z)*.477465,h*1.5); float n=texture2D(uGrit,q*1.3+vec2(uTime*.0012,0.)).r*.65+texture2D(uGrit,q*vec2(2.6,3.4)+vec2(uTime*.002,.4)).g*.35, k=smoothstep(.45,.64,n)*smoothstep(.05,.20,h);
    c=mix(c,step4(hex(38.,58.,122.),mix(hex(150.,96.,140.),hex(255.,176.,132.),near),hex(252.,246.,230.),hex(255.,238.,190.)),k*mix(.62,.40,night));
    vec2 g=d.xz/(1.+d.y)*58., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), e=fract(b*91.7); c+=vec3(.8,.88,1.)*smoothstep(.07,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.35+b*b*b))*step(.66,b)*night*smoothstep(.16,.34,h)*1.3*(1.-k)*(.75+.25*sin(uTime+b*60.));
    float s=dot(d,uSun); c+=hex(255.,226.,170.)*(smoothstep(.9988,.9993,s)*.9+pow(max(s,0.),220.)*.55+pow(max(s,0.),14.)*.18)*(1.-night)*clamp(uAge*1.6,0.,1.);
    return c; }\n`;

/* ---------- veld ---------- */
function pitch(root,u) {
  const m=new THREE.MeshStandardMaterial({ color:'#fff',roughness:.95 });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=`varying vec3 vAt; uniform float uWild, uTear; uniform sampler2D uGrit; ${NOISE}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=vAt.xz; float w=length(fwidth(p)), near=clamp(1.4-w*18.,0.,1.); vec4 a=texture2D(uGrit,p*.09), b=texture2D(uGrit,p*.7), c=texture2D(uGrit,p*3.1); float band=smoothstep(-.10-w,.10+w,sin(p.y*1.9635));
      vec3 turf=mix(vec3(.036,.158,.034),vec3(.088,.292,.060),band)*(.72+.5*a.r+.5*(b.g-.5)+near*.8*(c.a-.5)); vec3 wild=mix(vec3(.10,.17,.035),vec3(.30,.27,.09),smoothstep(.35,.65,a.g*.6+b.r*.4))*(.7+.6*b.g);
      turf=mix(turf,wild,uWild); turf=mix(turf,vec3(.80,.86,.80)*(.86+.2*b.r),chalk(p,w)*(1.-uWild)*.92);
      turf*=mix(.42+.75*exp(-pow((p.y+3.)/5.5,2.))+.25*smoothstep(-9.,-16.,p.y),1.,uWild); float line=abs(p.x+1.5*smoothstep(-8.,1.6,p.y)-.08*(b.r-.5)), rip=smoothstep(.26,.10,line+.14*(c.g-.5))*step(-8.,p.y)*step(p.y,1.1); turf=mix(turf,vec3(.075,.040,.018)*(.6+.9*c.r),rip*uTear*.94);
      float out_=smoothstep(9.6,10.0,abs(p.x)); turf=mix(turf,mix(vec3(.030,.055,.070),vec3(.16,.15,.10),uWild)*(.8+.5*b.r),out_*(1.-.6*uWild)); diffuseColor.rgb*=turf;`); };
  m.customProgramCacheKey=()=>'aftrap-veld'; const g=new THREE.Mesh(new THREE.PlaneGeometry(260,190).rotateX(-Math.PI/2).translate(0,0,-70),m); g.receiveShadow=true; root.add(g); return g;
}
/* Echte sprieten: polletjes die van kortgemaaid tot kniehoog doorgroeien. Waar de bal langs rolt blijft het laag. */
function turf(root,u) {
  const pos=[], nor=[], idx=[]; for (let i=0; i<5; i++) { const a=i*2.4+.3, r=.056*Math.sqrt(i), x=Math.cos(a)*r, z=Math.sin(a)*r, h=.075+.05*rnd(i*5+1), w=.0085, b=i*1.9, cx=Math.cos(b)*w, sx=Math.sin(b)*w, l=.022+.02*rnd(i*3), o=pos.length/3; pos.push(x-cx,0,z-sx,x+cx,0,z+sx,x-cx*.8+l*.3*Math.cos(a),h*.55,z-sx*.8+l*.3*Math.sin(a),x+cx*.8+l*.3*Math.cos(a),h*.55,z+sx*.8+l*.3*Math.sin(a),x+l*Math.cos(a),h,z+l*Math.sin(a)); for (let k=0; k<5; k++) nor.push(0,1,0); idx.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setIndex(idx);
  const m=new THREE.MeshStandardMaterial({ color:'#fff',roughness:.8,side:2 }), N=10500;
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader=`uniform float uWild, uTall, uTime, uTear; uniform vec3 uBall; uniform sampler2D uGrit; varying vec3 vTint; ${NOISE}\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 at=instanceMatrix[3].xyz; float q=position.y/.12, seed=h1(at.xz*7.3), lane=smoothstep(.35,1.25,abs(at.x-path(at.z))+.5*step(2.2,at.z)), room=smoothstep(2.4,.2,at.z), H=1.+uTall*(1.6+4.6*seed)*mix(.12,1.,lane)*mix(.42,1.,room);
      vec2 off=at.xz-uBall.xz; float dent=exp(-dot(off,off)*7.); H*=1.-.75*dent; float line=chalk((instanceMatrix*vec4(position.x,0.,position.z,1.)).xz,.0), cut=step(abs(at.x+1.5*smoothstep(-8.,1.6,at.z)),.19)*step(-8.,at.z)*step(at.z,1.0)*uTear; H*=1.-cut;
      transformed.y*=H; transformed.xz*=1.+uTall*1.5*(1.-.6*q); float sway=q*q*H*.012; transformed.xz+=sway*vec2(sin(uTime*1.2+at.x*1.3+at.z*.6)+1.2*uTall*(seed-.3),cos(uTime*.9+at.z*1.1)+uTall*(fract(seed*17.)-.5)*2.);
      float band=step(0.,sin(at.z*1.9635)), pool=mix(.42+.75*exp(-pow((at.z+3.)/5.5,2.)),1.,uWild); vec3 c=mix(vec3(.050,.215,.045),vec3(.125,.400,.080),band)*(.80+.4*seed), w=mix(mix(vec3(.13,.24,.045),vec3(.36,.42,.10),seed),vec3(.66,.52,.22),smoothstep(.62,.9,fract(seed*7.7))); c=mix(mix(c,w,uWild),vec3(.92,.97,.90),line*(1.-uWild)); vTint=c*mix(.42,1.18,q)*pool;`);
    s.fragmentShader='varying vec3 vTint;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vTint;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal), nonPerturbedNormal=normal;'); };
  m.customProgramCacheKey=()=>'aftrap-gras'; const b=new THREE.InstancedMesh(g,m,N), o=new THREE.Object3D();
  for (let i=0; i<N; i++) { const z=5.4-19*rnd(i*3+1)**1.45, e=rnd(i*7+2)*2-1, x=Math.sign(e)*Math.abs(e)**1.2*Math.min(12.4,5.2+(5.4-z)*.62); o.position.set(x,-.004,z); o.rotation.y=i*2.4; o.scale.setScalar(.85+.5*rnd(i*5)+Math.max(0,1-z)*.028+.25*Math.abs(e)**3); o.updateMatrix(); b.setMatrixAt(i,o.matrix); }
  b.frustumCulled=false; b.receiveShadow=true; root.add(b); return b;
}

/* ---------- tribune ---------- : treden rond het veld, die later afbrokkelen. */
const EDGE=(()=>{ const out=[]; for (let z=7; z>FAR+BEND; z-=.9) out.push([SIDE,z,1,0]); for (let i=0; i<=12; i++) { const a=i/12*Math.PI/2; out.push([SIDE-BEND+Math.cos(a)*BEND,FAR+BEND-Math.sin(a)*BEND,Math.cos(a),-Math.sin(a)]); } for (let x=SIDE-BEND-.9; x>0; x-=.9) out.push([x,FAR,0,-1]);
  const all=[...out,[0,FAR,0,-1],...[...out].reverse().map(([x,z,a,b])=>[-x,z,-a,b])]; let s=0; return all.map((p,i)=>{ if (i) s+=Math.hypot(p[0]-all[i-1][0],p[1]-all[i-1][1]); return [...p,s]; }); })();
const TOTAL=EDGE.at(-1)[4], spot=(s,r,y)=>{ let i=1; while (i<EDGE.length-1&&EDGE[i][4]<s) i++; const a=EDGE[i-1], b=EDGE[i], k=(s-a[4])/(b[4]-a[4]||1), n=[mix(a[2],b[2],k),mix(a[3],b[3],k)]; return [mix(a[0],b[0],k)+n[0]*r,y,mix(a[1],b[1],k)+n[1]*r,Math.atan2(-n[0],-n[1])]; };
const ROWS=[], CUT=(()=>{ const c=[[0,0,1],[0,1.05,2],[.22,1.05,0],[.22,.80,1]]; let r=.7, y=.8; c.push([r,y,0]); const tier=(n,rise)=>{ for (let j=0; j<n; j++) { y+=rise; c.push([r,y,1]); ROWS.push([r,y]); r+=.8; c.push([r,y,0]); } }; tier(8,.38); y+=1.15; c.push([r,y,2],[r+.2,y,0],[r+.2,y-.25,1]); r+=.2; y-=.25; r+=.5; c.push([r,y,0]); tier(8,.44); y+=1.0; c.push([r,y,1],[r+.7,y,2],[r+.7,0,1]); return c; })();
const CRUMBLE=`uniform float uRuin; float wave(float s){ float i=floor(s), f=fract(s); f=f*f*(3.-2.*f); return mix(h1(vec2(i,3.)),h1(vec2(i+1.,3.)),f); }
  float limit(float s){ return 11.-uRuin*(1.6+8.6*smoothstep(.25,.72,wave(s*.17+2.)*.75+wave(s*.6)*.25)); }\n`;
function stands(root,u) {
  const pos=[], nor=[], col=[], along=[], idx=[], c=new THREE.Color(), A=new THREE.Color('#5d6f9a'), B=new THREE.Color('#2a3763'), W=new THREE.Color('#dfe6f2');
  for (let k=1; k<CUT.length; k++) { const [r0,y0]=CUT[k-1], [r1,y1,type]=CUT[k], l=Math.hypot(r1-r0,y1-y0)||1, nr=-(y1-y0)/l, ny=(r1-r0)/l; for (let i=0; i<EDGE.length; i++) { const [x,z,a,b,s]=EDGE[i]; for (const e of [0,1]) { const r=e?r1:r0, y=e?y1:y0; pos.push(x+a*r,y,z+b*r); nor.push(a*nr,ny,b*nr); along.push(s); c.copy(B).lerp(A,type===0?(e?.30:.95):(e?.75:.25)); if (type===2) c.copy(B).lerp(W,e?.85:.55); col.push(c.r,c.g,c.b); } if (i) { const o=pos.length/3-4; idx.push(o,o+1,o+2,o+1,o+3,o+2); } } }
  const g=new THREE.BufferGeometry(); for (const [n,l,q] of [['position',pos,3],['normal',nor,3],['color',col,3],['along',along,1]]) g.setAttribute(n,new THREE.Float32BufferAttribute(l,q)); g.setIndex(idx);
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.9,side:2 });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader=`attribute float along; varying vec3 vAt; varying float vS; ${NOISE}${CRUMBLE}\n`+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vS=along; float top=max(.15,limit(along)+.8*uRuin*(h1(vec2(floor(along*1.3),floor(position.y*2.)))-.5)); transformed.y=min(transformed.y,top); vAt=transformed;');
    s.fragmentShader=`varying vec3 vAt; varying float vS; uniform float uRuin, uWild; uniform sampler2D uGrit;\n`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float n=texture2D(uGrit,vec2(vS*.07,vAt.y*.13)).r*.6+texture2D(uGrit,vec2(vS*.31,vAt.y*.4)).g*.4; float stair=smoothstep(.62,.5,abs(mod(vS,8.2)-4.1)); diffuseColor.rgb=mix(diffuseColor.rgb*(.82+.36*n),vec3(.24,.28,.40),stair*.35*step(1.1,vAt.y)); vec3 old=mix(vec3(.30,.27,.22),vec3(.13,.22,.06),smoothstep(.40,.58,n+.25*uRuin-.06)); diffuseColor.rgb=mix(diffuseColor.rgb,old*(.45+dot(diffuseColor.rgb,vec3(1.1))),clamp(uWild*.5+uRuin*.5,0.,1.));'); };
  m.customProgramCacheKey=()=>'aftrap-tribune'; root.add(new THREE.Mesh(g,m));
  // Stoeltjes: één strook per rij, met in de shader een rugleuning per plaats.
  const P=[], Q=[], I=[]; for (const [r,y] of ROWS) for (let i=0; i<EDGE.length; i++) { const [x,z,a,b,s]=EDGE[i], q=r+.42; for (const e of [0,1]) { P.push(x+a*(q+e*.07),y+.04+e*.36,z+b*(q+e*.07)); Q.push(s,e,y); } if (i) { const o=P.length/3-4; I.push(o,o+1,o+2,o+1,o+3,o+2); } }
  const h=new THREE.BufferGeometry(); h.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); h.setAttribute('info',new THREE.Float32BufferAttribute(Q,3)); h.setIndex(I);
  const seat=new THREE.ShaderMaterial({ side:2,uniforms:u,vertexShader:`attribute vec3 info; varying vec3 q, w; varying float cut; ${NOISE}${CRUMBLE} void main(){ q=info; cut=limit(info.x)-info.z; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader:`varying vec3 q, w; varying float cut; uniform vec3 uLit; uniform float uWild, uRuin; ${NOISE} void main(){ if (cut<.4||abs(mod(q.x,8.2)-4.1)<.62) discard; float s=q.x/.62-.5*mod(floor(q.z*2.27),2.), f=abs(fract(s)-.5), e=fwidth(s); if (f>.40+e*.4||q.y>1.-smoothstep(.26,.42,f)*.35) discard; float r=h1(vec2(floor(s),floor(q.z*9.))); if (r<uRuin*.8) discard;
      vec3 c=mix(vec3(.022,.085,.190),vec3(.030,.150,.230),step(.5,fract(floor(q.x/8.2)*.5)))*(.45+.75*q.y)*(.85+.3*r); c=mix(c,mix(vec3(.28,.26,.20),vec3(.42,.38,.28),r)*(.4+.6*q.y),uWild*.8); gl_FragColor=vec4(c*uLit,1.);
      #include <colorspace_fragment>
    }` }); root.add(new THREE.Mesh(h,seat));
}
/* Publiek: zachte gestalten in de verte. info: plek langs de rand, volgorde van binnenkomen, eigen toeval, hoogte. */
function crowd(root,u) {
  const body=new THREE.LatheGeometry([[.001,.57],[.10,.555],[.225,.46],[.225,.24],[.18,0]].map(p=>new THREE.Vector2(...p)),7), head=new THREE.OctahedronGeometry(.128,1).translate(0,.69,.02), merge=[[body,0],[head,1]], pos=[], nor=[], part=[], idx=[]; body.scale(1,1,.72); body.computeVertexNormals(); { const n=head.attributes.normal, p=head.attributes.position; for (let i=0; i<n.count; i++) { const v=V(p.getX(i),p.getY(i)-.70,p.getZ(i)-.02).normalize(); n.setXYZ(i,v.x,v.y,v.z); } }
  for (const [g,k] of merge) { const o=pos.length/3, q=g.attributes.position; pos.push(...q.array); nor.push(...g.attributes.normal.array); for (let i=0; i<q.count; i++) part.push(k); if (g.index) for (const i of g.index.array) idx.push(o+i); else for (let i=0; i<q.count; i++) idx.push(o+i); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('part',new THREE.Float32BufferAttribute(part,1)); g.setIndex(idx);
  const list=[]; let k=0; ROWS.forEach(([r,y],j)=>{ for (let s=.31+.62*(j%2)*.5; s<TOTAL; s+=.62) { k+=3; if (Math.abs(s%8.2-4.1)<.72||rnd(k+5)<.03) continue; const at=spot(s+.16*(rnd(k+7)-.5),r+.34,y); if (at[2]>2.5) continue; list.push([...at,s,y,k]); } });
  const info=new Float32Array(list.length*4); g.setAttribute('info',new THREE.InstancedBufferAttribute(info,4)); const T=['#c9d2e6','#33456e','#8f3d44','#d9b56a','#4a6f86','#6b7fae','#b8674a','#e9e2d2','#37805f','#5a4a78'];
  const m=new THREE.MeshStandardMaterial({ roughness:.9 }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader=`attribute float part; attribute vec4 info; uniform float uFill, uSeek, uSleep, uCheer, uTime; varying float vHead, vR; ${NOISE}\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vHead=part; vR=info.z; float here=step(info.y,uFill), late=(1.-here)*step(info.y,uFill+uSeek), r=info.z, r2=fract(r*57.3); transformed*=(here+late)*(.90+.2*r2);
      transformed.y+=late*.24; transformed.x+=late*(2.6*sin(uTime*(.16+.10*r)+r*40.)+(r2-.5)*2.4); transformed.y+=late*.035*abs(sin(uTime*3.4+r*30.));
      float lean=(r-.5)*1.7*uSleep*step(.25,r2); transformed.x+=transformed.y*sin(lean); transformed.y*=1.-.20*uSleep-.10*abs(lean); transformed.z+=part*uSleep*(.10+.16*r2); transformed.y-=part*uSleep*.09;
      transformed.y+=here*uCheer*.34*abs(sin(uTime*(7.+2.*r)+r*20.)); transformed.x+=here*.03*sin(uTime*(.5+r)+r*50.);`);
    s.fragmentShader='varying float vHead, vR;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n vec3 skin=mix(mix(vec3(.62,.38,.26),vec3(.80,.56,.42),fract(vR*7.)),vec3(.20,.11,.07),step(.68,fract(vR*13.))); diffuseColor.rgb=mix(diffuseColor.rgb*.82,skin*.72,vHead);'); };
  m.customProgramCacheKey=()=>'aftrap-publiek'; const b=new THREE.InstancedMesh(g,m,list.length), o=new THREE.Object3D(), t=new THREE.Color(); list.forEach(([x,y,z,a,s,h,k],i)=>{ o.position.set(x,y,z); o.rotation.y=a; o.scale.setScalar(1.13); o.updateMatrix(); b.setMatrixAt(i,o.matrix); b.setColorAt(i,t.set(T[Math.floor(rnd(k+3)*T.length)]).multiplyScalar(.7+.4*rnd(k+9))); info.set([s,rnd(k*1.7+2),rnd(k+11),h],i*4); }); b.frustumCulled=false; root.add(b);
  // Hier en daar een telefoonlampje.
  const P=[], K=[]; for (let i=0; i<list.length; i+=6) { const [x,y,z]=list[i]; P.push(x,y+.66,z+.1); K.push(rnd(i*1.3),rnd(i*2.7)); } const d=new THREE.BufferGeometry(); d.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); d.setAttribute('kind',new THREE.Float32BufferAttribute(K,2)); const px={ value:900 };
  const dots=new THREE.Points(d,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ ...u,px },vertexShader:'attribute vec2 kind; uniform float uTime, px, uNight, uFill; varying float k; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; k=(.25+.75*kind.x*kind.x)*(.7+.3*sin(uTime*(.6+kind.x)+kind.y*50.))*uNight*step(kind.y,uFill); gl_PointSize=px*.0085*(.6+.5*kind.x); }',
    fragmentShader:'varying float k; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.90,.72)*k*(smoothstep(.45,.1,d)+.3*pow(max(0.,1.-d),2.)),1.);\n#include <colorspace_fragment>\n}' })), port=new THREE.Vector4(); dots.frustumCulled=false; dots.renderOrder=2; dots.onBeforeRender=r=>{ r.getCurrentViewport(port); px.value=port.w; }; root.add(dots); return dots;
}

/* ---------- doel ---------- */
function net(root,u) {
  const pos=[], cord=[], pin=[], idx=[], sheet=(nu,nv,at)=>{ const base=pos.length/3; for (let j=0; j<=nv; j++) for (let i=0; i<=nu; i++) { const [p,c,e]=at(i/nu,j/nv); pos.push(...p); cord.push(...c); pin.push(e); if (i<nu&&j<nv) { const a=base+j*(nu+1)+i; idx.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1); } } };
  const top=.92, low=1.72, run=Math.hypot(low-top,GH), all=top+run, back=b=>{ const s=b*all, d=Math.max(0,s-top)/run; return [s<top?GH-.10*Math.sin(Math.PI*s/top*.9):GH*(1-d)-.02*Math.sin(d*3.14),s<top?s:top+(low-top)*d+.10*Math.sin(Math.PI*d),s,d]; };
  sheet(76,60,(a,b)=>{ const [y,z,s,d]=back(b), side=Math.sin(Math.PI*a); return [[(a*2-1)*GW,y-.05*side*(s<top?s/top:1-d),z+.08*side*Math.sin(Math.PI*d)],[(a*2-1)*GW,s],smooth(0,.30,1-Math.abs(a*2-1))*smooth(0,top*.95,s)*smooth(0,.12,1-d)]; });
  for (const e of [-1,1]) sheet(18,30,(a,b)=>{ const y=GH*(1-b), z=(y>GH*.999?top:top+(low-top)*b)*a; return [[e*(GW-.06*Math.sin(Math.PI*a)*Math.sin(Math.PI*b)),y,z],[z,y],0]; });
  const g=new THREE.BufferGeometry(); for (const [n,l,q] of [['position',pos,3],['cord',cord,2],['pin',pin,1]]) g.setAttribute(n,new THREE.Float32BufferAttribute(l,q)); g.setIndex(idx); g.computeVertexNormals();
  const own={ hit:{ value:V() },push:{ value:V(0,0,1) },pull:{ value:0 },r:{ value:R*1.05 } }, m=new THREE.ShaderMaterial({ uniforms:{ ...u,...own },transparent:true,depthWrite:false,side:2,
    vertexShader:`attribute vec2 cord; attribute float pin; uniform vec3 hit, push; uniform float pull, r, uTime, uWild; varying vec2 q; varying float tight, vPin; varying vec3 n; varying vec3 w;
      void main(){ vPin=pin; vec3 p=position; float d=length(p-hit), k=max(0.,pull-.4*r), f=d<.8*r?min(1.,pull/r)*(sqrt(max(0.,r*r-d*d))-.6*r)+k:k*exp(-(d-.8*r)*1.25/max(k,.05)); f*=smoothstep(0.,.02,pull); tight=f*pin; p+=push*pin*f; p.y=max(p.y,.012); p.xz+=pin*.012*vec2(sin(uTime*1.1+cord.x*2.),sin(uTime*.9+cord.y*3.+cord.x)); p.y-=pin*uWild*.16; q=cord; n=normal; w=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader:`varying vec2 q; varying float tight, vPin; varying vec3 n, w; uniform vec3 uLit; uniform float uWild, uRuin; uniform sampler2D uGrit; ${NOISE}
      void main(){ vec2 g=q/.135, f=fract(g-.5)-.5, a=abs(f), e=fwidth(g); vec2 k=clamp((.036+e*.55-a)/max(e,.0001),0.,1.)*min(vec2(1.),.072/max(e,.0001)+.30); float o=max(k.x,k.y); o=max(o,smoothstep(.105,.07,length(f))*step(max(e.x,e.y),.25));
        float hole=smoothstep(.32,.68,texture2D(uGrit,q*.085+.3).r)*.45+h1(floor(g*.5))*.08+.62*(1.-smoothstep(.05,.75,vPin)); o*=1.-smoothstep(0.,.02,uRuin*.74-hole-.06); if (o<.01) discard; float round_=k.x>k.y?f.x/.036:f.y/.036; vec3 c=mix(vec3(.74,.80,.88),vec3(1.),clamp(tight*2.5,0.,1.)*.6)*(1.-.30*clamp(round_,-1.,1.)*step(max(e.x,e.y),.3)); c=mix(c,mix(vec3(.46,.44,.34),vec3(.22,.32,.12),texture2D(uGrit,q*.4).g),uWild*.8); gl_FragColor=vec4(c*mix(uLit,vec3(1.),.25),o*.94);
        #include <colorspace_fragment>
      }` }); const mesh=new THREE.Mesh(g,m); mesh.renderOrder=4; mesh.frustumCulled=false; root.add(mesh); return own;
}
const bar=(a,b,r,sides=14)=>{ const p=V(...a), d=V(...b).sub(p); return new THREE.CylinderGeometry(r,r,d.length(),sides).applyMatrix4(new THREE.Matrix4().compose(p.addScaledVector(d,.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1))); };
const posts=()=>{ const L=[], w='#f7f9fc', s='#aab6c8'; for (const q of [-1,1]) L.push([bar([q*GW,-.1,0],[q*GW,GH+.06,0],.062,20),w,{ gloss:.6 }],[bar([q*GW,.03,0],[q*GW,.03,1.72],.024),s],[bar([q*(GW+.12),0,2.35],[q*(GW+.12),GH+.15,2.2],.036),s,{ gloss:.4 }],[bar([q*(GW+.12),GH+.13,2.2],[q*GW,GH-.02,.92],.006,5),'#dfe6ee'],[new THREE.CylinderGeometry(.10,.13,.07,16).translate(q*(GW+.12),.03,2.35),s]); L.push([bar([-GW-.062,GH,0],[GW+.062,GH,0],.062,20),w,{ gloss:.6 }],[bar([-GW,.03,1.72],[GW,.03,1.72],.024),s]); return join(L); };
const farGoal=()=>{ const L=[], z=-16; for (const q of [-1,1]) L.push([bar([q*GW,0,z],[q*GW,GH,z],.055,8),'#eef3fa'],[bar([q*GW,GH,z],[q*GW,0,z-1.4],.02,5),'#8c9ab8']); L.push([bar([-GW,GH,z],[GW,GH,z],.055,8),'#eef3fa']); for (const [x,zz] of [[-9.4,0],[9.4,0],[-9.4,-16],[9.4,-16]]) L.push([bar([x,0,zz],[x,1.35,zz],.022,6),'#f0c24a']); return join(L); };

/* ---------- lichtmasten ---------- */
const MASTS=[[-9.4,-29.5,13.6],[9.4,-29.5,13.6]];
function tower() {
  const L=[], h=MASTS[0][2], c='#5a688f', half=y=>.75-.45*y/h; let up=0; while (up<h-1.3) { const to=Math.min(h-1.1,up+1.55), a=half(up), b=half(to); for (const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { const [k,l]=[-j,i]; L.push([bar([i*a,up,j*a],[i*b,to,j*b],.065,6),c],[bar([i*a,up,j*a],[k*b,to,l*b],.034,5),c],[bar([i*b,to,j*b],[k*b,to,l*b],.034,5),c]); } up=to; }
  L.push([new THREE.BoxGeometry(4.3,3.0,.16).translate(0,h,-.2),'#26315c']); for (const y of [-1.5,-.5,.5,1.5]) L.push([new THREE.BoxGeometry(4.5,.08,.4).translate(0,h+y,0),'#4a578a']);
  const lamp=[]; for (let r=0; r<3; r++) for (let q=0; q<5; q++) { L.push([new THREE.CylinderGeometry(.37,.24,.3,14).rotateX(Math.PI/2).translate((q-2)*.84,h+(r-1),0),'#7584b0']); lamp.push([new THREE.CircleGeometry(.33,18).translate((q-2)*.84,h+(r-1),.16),'#ffffff']); }
  return [join(L),join(lamp)];
}
let flare; const flares=()=>{ if (flare) return flare; const n=128, d=new Uint16Array(n*n*4), H=THREE.DataUtils.toHalfFloat; for (let y=0; y<n; y++) for (let x=0; x<n; x++) { const r=Math.hypot(x-63.5,y-63.5)/64, k=Math.max(0,1-r), v=H(.5*Math.exp(-r*r*90)+.36*Math.exp(-r*8)*k*k+.05*k*k*k); d.set([v,v,v,H(1)],(y*n+x)*4); } flare=new THREE.DataTexture(d,n,n,THREE.RGBAFormat,THREE.HalfFloatType); flare.magFilter=flare.minFilter=THREE.LinearFilter; flare.needsUpdate=true; return flare; };

/* ---------- koor ---------- : lange mantels, een open zangmap in de handen, een microfoon op standaard. */
function singer(female,hair,skin) {
  const pose={ arms:[1,-1].map(s=>({ elbow:[s*.255,1.17,.03],wrist:[s*.095,1.20,.235],front:[0,1,.2],down:[-s*.7,.12,.6],palm:[-s*.2,1,-.2],hand:{ curl:[.7,.75,.8,.85],thumb:[.5,.4] } })), look:[0,1,.0], face:[0,.06,1] };
  const p=person({ pose,female,kind:'sweater',coat:'#7d1f33',skirt:'#7d1f33',length:.10,skin,hair,style:female?'bun':'short',rough:1.9,smile:2,shoes:'#20202c' }), M=p.at.matrix(), L=[...p.body,...p.head.map(([g,c,x])=>[g.applyMatrix4(M),c,x])];
  for (const s of [-1,1]) L.push([new THREE.BoxGeometry(.17,.012,.25).rotateX(.55).translate(0,0,0).rotateZ(s*.22).translate(s*.083,1.235,.30),'#f4ecd8'],[new THREE.BoxGeometry(.18,.010,.265).rotateX(.55).rotateZ(s*.22).translate(s*.085,1.221,.305),'#262a44']);
  L.push([new THREE.SphereGeometry(.013,10,8).scale(1,1.25,.6).translate(0,p.at.o?0:0,0),'#5a2420']); L.pop(); return join(L);
}
const stand=()=>join([[bar([0,.02,0],[0,1.42,0],.014,8),'#262b42',{ gloss:.6 }],[new THREE.CylinderGeometry(.17,.19,.035,24).translate(0,.018,0),'#262b42',{ gloss:.5 }],[bar([0,1.42,0],[.04,1.55,-.12],.010,8),'#262b42'],[new THREE.SphereGeometry(.05,16,12).scale(1,1.15,1).translate(.05,1.585,-.15),'#9aa3b8',{ gloss:.7 }],[new THREE.CylinderGeometry(.026,.02,.15,12).rotateX(-.75).translate(.045,1.53,-.10),'#262b42']]);

/* ---------- wat er intrekt ---------- */
export function snail() {
  const b=new Body('#c9a878',.03); b.tube([[-.26,.03,0],[-.05,.05,0],[.14,.06,0],[.23,.13,0]],[.018,.055,.055,.05]).ball([.27,.17,0],[.06,.052,.05]); for (const s of [-1,1]) b.tube([[.28,.20,s*.022],[.32,.29,s*.045]],[.012,.008],{ k:.012 }).ball([.322,.297,s*.046],[.015,.015,.015],{ c:'#3a2a20',k:.006 }).limb([.31,.15,s*.02],[.35,.13,s*.035],.008,.005,{ k:.01 }); b.rough((x,y,z)=>.004*(noise(x*50,y*50,z*50)-.5)); const L=[[b.build({ cell:.016,box:[-.30,-.01,-.09,.38,.33,.09],shade:.7 }),null,{ gloss:.55 }]];
  const N=70, S=12, pos=[], col=[], idx=[], c=new THREE.Color(), a=new THREE.Color('#b5703a'), d=new THREE.Color('#5a2f1c'), e=new THREE.Color('#f0d29a'); for (let i=0; i<=N; i++) { const q=i/N, w=q*tau*2.6, r=.012+.125*q**1.25, t=.006+.075*q**1.15, cx=Math.cos(w)*r, cy=Math.sin(w)*r; for (let j=0; j<=S; j++) { const v=j/S*tau, k=r+Math.cos(v)*t; pos.push(Math.cos(w)*k,Math.sin(w)*k,Math.sin(v)*t*1.15+(1-q)*.0); const s=Math.sin(v*2)*.5+.5; c.copy(a).lerp(e,s*.55).lerp(d,.55*smooth(.75,1,Math.abs(Math.sin(w*4+rnd(i)*.6)))+.25*(1-q)); col.push(c.r,c.g,c.b); if (i<N&&j<S) { const p=i*(S+1)+j; idx.push(p,p+1,p+S+1,p+1,p+S+2,p+S+1); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); g.rotateZ(-.9).translate(-.05,.215,0); L.push([g,null,{ gloss:.8 }]); return join(L);
}
// Spinnenweb in de bovenhoek, met dauw en een spin aan een draadje.
function web(root,u) {
  const pos=[], seg=(a,b,w)=>{ const d=V(...b).sub(V(...a)), n=V(-d.y,d.x,0).normalize().multiplyScalar(w), o=[[a[0]-n.x,a[1]-n.y],[a[0]+n.x,a[1]+n.y],[b[0]-n.x,b[1]-n.y],[b[0]+n.x,b[1]+n.y]]; for (const i of [0,1,2,1,3,2]) pos.push(...o[i],a[2]); }, C=[.52,-.50], A=Array.from({ length:15 },(_,i)=>i/15*tau+.12*(rnd(i)-.5)), reach=a=>{ const x=Math.cos(a), y=Math.sin(a); let r=9; if (x<0) r=Math.min(r,(C[0]-.05)/-x); if (y>0) r=Math.min(r,(-C[1]-.05)/y); return Math.min(r,x-y>0?1.02/Math.max(.5,(x-y)):9,.95); }, at=(a,r)=>[C[0]+Math.cos(a)*r,C[1]+Math.sin(a)*r,0], dew=[];
  A.forEach(a=>seg(at(a,0),at(a,reach(a)),.0032)); for (let k=1; k<13; k++) A.forEach((a,i)=>{ const b=A[(i+1)%A.length], q=k/13, p0=at(a,reach(a)*q*(1+.03*rnd(i+k))), p1=at(b,reach(b)*q), m=[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2-.0,0], c=[mix(m[0],C[0],.09),mix(m[1],C[1],.09),0]; seg(p0,c,.0021); seg(c,p1,.0021); if (rnd(i*7+k)<.55) dew.push(c); });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); const all=new THREE.Group(), tint={ value:0 }, m=new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,uniforms:{ ...u,tint },vertexShader:'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'varying vec2 p; uniform float tint, uTime; void main(){ float k=.62+.38*sin(p.x*9.+p.y*5.+uTime*.5); gl_FragColor=vec4(mix(vec3(.80,.86,.92),vec3(1.,.93,.76),k),tint*(.45+.5*k));\n#include <colorspace_fragment>\n}' }); const w=new THREE.Mesh(g,m); w.renderOrder=5; all.add(w);
  const drop=new THREE.InstancedMesh(new THREE.SphereGeometry(.0085,6,5),new THREE.MeshBasicMaterial({ color:'#fffaf0' }),dew.length), o=new THREE.Object3D(); dew.forEach((p,i)=>{ o.position.set(...p); o.scale.setScalar(.5+.8*rnd(i)); o.updateMatrix(); drop.setMatrixAt(i,o.matrix); }); drop.frustumCulled=false; all.add(drop);
  const L=[[new THREE.SphereGeometry(.034,14,10).scale(.85,1.15,.8).translate(0,-.02,0),'#4a3020',{ gloss:.5 }],[new THREE.SphereGeometry(.02,12,8).translate(0,-.062,.0),'#2e2018',{ gloss:.5 }]]; for (const s of [-1,1]) for (let i=0; i<4; i++) { const y=-.045, e=(i-1.5)*.03; L.push([bar([s*.01,y,0],[s*.055,y+e*.9+.018,.012],.0032,5),'#2e2018'],[bar([s*.055,y+e*.9+.018,.012],[s*.085,y+e*1.9-.022,0],.0026,5),'#2e2018']); } L.push([bar([0,.01,0],[0,1.2,0],.0016,4),'#e8e2d4']); const spider=new THREE.Mesh(join(L),matte({ roughness:.6 })); all.add(spider); all.position.set(-GW+.062,GH-.062,.02); root.add(all);
  return { all,show(k) { all.visible=k>.001; tint.value=smooth(0,.6,k); drop.visible=k>.5; },move(t) { spider.position.set(.95,-1.18+.05*Math.sin(t*.6),.02); spider.rotation.z=.10*Math.sin(t*.8); } };
}
const leaf=()=>{ const s=new THREE.Shape(); s.moveTo(0,0); s.bezierCurveTo(.08,-.02,.12,.05,.075,.11); s.bezierCurveTo(.05,.15,.02,.17,0,.20); s.bezierCurveTo(-.02,.17,-.05,.15,-.075,.11); s.bezierCurveTo(-.12,.05,-.08,-.02,0,0); const g=new THREE.ShapeGeometry(s,3), p=g.attributes.position, c=[]; for (let i=0; i<p.count; i++) { p.setZ(i,.04*Math.sin(p.getY(i)*14)-1.6*p.getX(i)**2); const k=.6+.4*Math.min(1,Math.abs(p.getX(i))*14); c.push(k,k,k); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.computeVertexNormals(); return g; };

/* Licht op vaste momenten: [macht van tien, lucht 0..3, hemel, grond, sterkte, hoofdlicht, sterkte, richting, tegenlicht, sterkte, nevel, van, tot]. */
const LIGHT=[
  [1.75,0,'#86a6f4','#1c4236',.86,'#f2f6ff',3.1,[-5.5,8.5,-6],'#c2d6ff',.95,'#16224f',26,95],
  [2.65,1,'#d3a9c6','#4d5c40',1.15,'#ffb27a',3.5,[-6,2.15,-9],'#9aa6ec',.95,'#c58a92',20,90],
  [3.6,2,'#dfeaf2','#66743f',1.30,'#ffe2ac',3.5,[-6,4.6,-7],'#ffedd2',.95,'#d2d2c0',30,130],
  [5.4,3,'#e6ecc4','#5c6a34',1.32,'#ffd88c',3.6,[-6,4.2,-7],'#ffeccb',.95,'#d6cf9c',20,95],
].map(r=>r.map(v=>typeof v==='string'?new THREE.Color(v):Array.isArray(v)?V(...v).normalize():v));

let shapes;
export function kickoff(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o);
  const grow=shared(), u={ uAge:{ value:0 },uTime:grow.time,uGrit:{ value:grit() },uSun:{ value:V(-.5,.2,-1) },uWild:{ value:0 },uTall:{ value:0 },uTear:{ value:0 },uBall:{ value:V() },uRuin:{ value:0 },uFill:{ value:1 },uSeek:{ value:0 },uSleep:{ value:0 },uCheer:{ value:0 },uNight:{ value:1 },uLit:{ value:new THREE.Color() } };
  shapes??={ posts:posts(),goal:farGoal(),tower:tower(),women:singer(true,'#3a2418','#d9a27c'),men:singer(false,'#241a16','#8d5a3e'),stand:stand(),snail:snail(),leaf:leaf(),fern:PLANTS.fern() };
  const S=shapes, hemi=new THREE.HemisphereLight(), key=new THREE.DirectionalLight(), front=new THREE.DirectionalLight(); front.position.set(5,7,9); scene.add(hemi,key,key.target,front); scene.fog=new THREE.Fog('#1c2c62',20,90);
  key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.bias=-.0006; key.shadow.normalBias=.03; key.shadow.radius=3; Object.assign(key.shadow.camera,{ left:-8,right:8,top:7,bottom:-7,near:1,far:60 }); key.target.position.set(0,0,-2.2);
  dome(root,SKY,u); pitch(root,u); const blades=turf(root,u); stands(root,u); const phones=crowd(root,u); mesh(root,S.goal,matte({ roughness:.6 }));
  const frameM=matte({ roughness:.5 }), bend=frameM.onBeforeCompile; frameM.onBeforeCompile=(s,r)=>{ bend(s,r); Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;'); s.fragmentShader='varying vec3 vAt; uniform float uWild, uRuin; uniform sampler2D uGrit;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n { float n=texture2D(uGrit,vec2(vAt.x*.21+vAt.z*.2,vAt.y*.24)).r*.6+texture2D(uGrit,vec2(vAt.x*.9,vAt.y*.9+vAt.z)).g*.4; diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.40,.19,.08),vec3(.20,.28,.09),smoothstep(.45,.6,n)),smoothstep(.62,.36,n)*uWild*.55+smoothstep(.7,.3,n)*uRuin*.45); }'); }; frameM.customProgramCacheKey=()=>'aftrap-doel';
  const goal=mesh(root,S.posts,frameM); goal.castShadow=goal.receiveShadow=true; const cloth=net(root,u);
  const ball=mesh(root,new THREE.SphereGeometry(R,40,28),leather()); ball.castShadow=true; 
  if (item.signs) for (const [m,x,y] of [['+',-1.5,GH],['×',-.2,GH],['=',1.1,GH]]) kit.sign(root,'#43588f',m,x,y,.064,.115,.016);

  // Masten met glans en bundels.
  const steel=matte({ roughness:.6 }), glare=new THREE.MeshBasicMaterial({ vertexColors:true }), masts=MASTS.map(([x,z,h],i)=>{ const g=group(root,x,0,z); g.rotation.y=Math.atan2(-x*.6,18); mesh(g,S.tower[0],steel); mesh(g,S.tower[1],glare); const s=new THREE.Sprite(new THREE.SpriteMaterial({ map:flares(),color:'#b4ccff',fog:false,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending })); s.position.set(0,h,.5); s.scale.setScalar(19); s.renderOrder=3; g.add(s); return { g,s }; });
  const fog=mist(root,[[-9,1.2,-17,6],[8,1.0,-18,6],[0,1.4,-19,7],[-14,2,-10,6],[13,2,-12,6]].map(([x,y,z,s])=>({ from:[x,y,z],go:[0,0,0],size:[s,s],pace:0,soft:.22 })),{ color:'#e6ecff',shade:'#8c9ad0',rise:0 });

  const fume=mist(root,Array.from({ length:22 },(_,i)=>{ const q=rnd(i*3+1), z=mix(-7.8,.6,q); return { from:[HIT.x*smooth(-8,1.6,z)+.2*(rnd(i)-.5),.05,z],go:[.5*(rnd(i*5)-.3),1.1+.7*rnd(i*7),.2],size:[.16,.85],pace:.16+.08*rnd(i*9),soft:.55 }; }),{ color:'#e8ecf6',shade:'#7a84a8',rise:.4 });
  // Koor op een rode loper.
  const choir=group(root), robe=matte({ roughness:.8 }), voices=Array.from({ length:4 },(_,i)=>{ const m=mesh(choir,i%2?S.men:S.women,robe,-3.75+i*.74,0,-6.75+.10*Math.abs(i-1.5)); m.scale.setScalar((i%2?1.04:.97)*1.08); m.rotation.y=.24-.10*i; m.castShadow=true; return m; }), mic=mesh(choir,S.stand,robe,-2.45,0,-5.95); mic.scale.setScalar(1.08);
  const carpet=mesh(root,new THREE.PlaneGeometry(1,2.1).rotateX(-Math.PI/2).translate(-.5,.022,0),new THREE.MeshStandardMaterial({ color:'#b0202f',roughness:.95 }),0,0,-6.5), roll=mesh(root,new THREE.CylinderGeometry(1,1,2.1,24).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({ color:'#8d1826',roughness:.95 }),0,0,-6.5); carpet.receiveShadow=true; roll.castShadow=true;

  // Wat er later groeit en kruipt.
  const cob=web(root,u), slow=mesh(root,S.snail,matte({ roughness:.6 })); slow.castShadow=true;
  const vines=[], tone=['#4f8a3a','#6fa548','#3a7038','#8ab14e']; for (let i=0; i<1100; i++) { const a=rnd(i*3+1), b=rnd(i*5+2), c=rnd(i*7+3), on=i%5; if (on<2) { const s=on?1:-1, y=a**1.2*GH; vines.push([s*GW+(.06+.05*c)*Math.cos(b*tau),y,(.06+.05*c)*Math.sin(b*tau),b*tau,.42+.45*c,tone[i%4],.4-c,a*.6]); } else if (on===2) { const k=Math.floor(a*30), long=.12+.75*rnd(k*7)**2, x=((k+.5)/30*2-1)*GW; vines.push([x+.05*Math.sin(c*9+k)+.07*(b-.5),GH+.07-long*c,.07*(rnd(i)-.5)+.04,(b-.5)*1.6,.38+.34*rnd(i*9),tone[i%4],Math.PI-.35,.30+.45*Math.abs(1-Math.abs(a*2-1))+.2*c]); } else { const s=on===3?1:-1; vines.push([s*(GW+.12),a*(GH+.1),2.3-.06*a+.05*(b-.5),b*tau,.42+.45*c,tone[i%4],.4-c,a*.7+.1]); } } vines.sort((p,q)=>p[7]-q[7]); const ivy=kind(root,grow,S.leaf,vines,{ sway:0 });
  const ferns=[]; for (let i=0; i<900&&ferns.length<90; i++) { const z=3.2-17*rnd(i*3+1), x=(rnd(i*7+4)*2-1)*(3.5+(4-z)*.5); if (Math.abs(x-path(z))<1.25||Math.abs(x)<2.4&&z>-1) continue; ferns.push([x,0,z,i*2.4,.8+.9*rnd(i*5),['#ffffff','#e8f0c0','#d8e8b0'][i%3]]); } const fern=kind(root,grow,S.fern,ferns,{ sway:.03,shadow:false });
  const wood=[]; const put=(x,y,z,s,i)=>wood.push([x,y-.3,z,s,Math.floor(3*rnd(i*11)),.80+.36*rnd(i*13)]); for (let i=0; i<40; i++) { const x=(rnd(i*3+1)*2-1)*34; put(x,0,-31-14*rnd(i*5),(6.5+4*rnd(i*7))*mix(.62,1.25,smooth(3,15,Math.abs(x))),i); } for (let i=0; i<30; i++) { const s=TOTAL*(.10+.80*rnd(i*3+8)), [r,y]=ROWS[Math.floor(rnd(i*7+1)*ROWS.length)], [x,,z]=spot(s,r,y); if (z<0) put(x,Math.min(y,3)*.6,z,(2.0+2.6*rnd(i*9))*mix(.7,1.25,smooth(2,11,Math.abs(x))),i+70); } for (let i=0; i<13; i++) { const s=i%2?1:-1; put(s*(5.4+5.6*rnd(i*3+2)),0,-8.5-10*rnd(i*5+3),2.4+2.6*rnd(i*7),i+140); } wood.sort((a,b)=>a[2]-b[2]); const jungle=thicket(root,grow,wood);
  jungle.mesh.material.vertexShader=jungle.mesh.material.vertexShader.replace('position.x*1.08*at.w,position.y*at.w*swell','position.x*1.08*at.w*grown,position.y*at.w*grown').replace('q=vec2(','float grown=clamp(swell*1.7-fract(at.x*7.31+at.w)*.7,0.,2.); q=vec2(');

  const see=lens(scene,item,{ near:.2,far:400,room:.97 }), v=V(), way=V(), from=V(), spin=new THREE.Quaternion(), turn=new THREE.Quaternion(), rest=new THREE.Quaternion().setFromEuler(new THREE.Euler(.35,.5,.2)), c0=new THREE.Color();
  let n=0, x=0, want=0, idle=1, first=true, clock=1e9, now=0, last=-9, real=false, glow, was=-1, lit=-1;
  const span=T=>T<=40?Math.max(.5,T):40+5*Math.log10(T/40), HOLD=3.4;
  const light=x=>{ let i=1; while (i<LIGHT.length-1&&LIGHT[i][0]<x) i++; const a=LIGHT[i-1], b=LIGHT[i], k=smooth(a[0],b[0],x), C=(c,j)=>c.copy(a[j]).lerp(b[j],k); u.uAge.value=mix(a[1],b[1],k); C(hemi.color,2); C(hemi.groundColor,3); hemi.intensity=mix(a[4],b[4],k)*1.15; C(key.color,5); key.intensity=mix(a[6],b[6],k); u.uSun.value.lerpVectors(a[7],b[7],k).normalize(); C(front.color,8); front.intensity=mix(a[9],b[9],k); C(scene.fog.color,10); scene.fog.near=mix(a[11],b[11],k); scene.fog.far=mix(a[12],b[12],k); key.position.copy(key.target.position).addScaledVector(u.uSun.value,26); u.uLit.value.copy(hemi.color).multiplyScalar(hemi.intensity*.42).add(c0.copy(front.color).multiplyScalar(front.intensity*.42)); };
  return {
    height:6,width:7,dir:[0,.12,1],look:[0,1.6,0],halo:'#6bd5b5',party:2,
    set(m,r=false) { const counting=now-last<.3; last=now; if (m&&(!n||!counting||r)) { const D=span(m); clock=D-(r?.55:m<100?Math.min(D,2.4):Math.min(D*.45,9)); } if (!m) clock=0; n=m; real=r; want=m?Math.log10(m):1.55; if (first) { x=want; idle=m?0:1; } },
    rest() { clock=1e8; },
    update(t,dt) {
      glow??=scene.children.find(o=>o.isSprite); if (glow) glow.visible=false; now+=dt; u.uTime.value=t;
      x+=(want-x)*(first?1:glide(dt,3.4)); if (Math.abs(want-x)<.002) x=want; idle+=((n?0:1)-idle)*(first?1:glide(dt,5)); if (idle<.002) idle=0; first=false;
      if (x!==was||idle!==lit) { was=x; lit=idle; light(x);
        const wild=u.uWild.value=smooth(2.9,4.3,x); u.uTall.value=smooth(2.75,4.4,x); u.uRuin.value=smooth(3.7,6.4,x)*(.82+.18*smooth(6,9,x)); u.uTear.value=(1-smooth(0,.62,x))*(1-idle);
        u.uFill.value=mix(mix(.34,1.01,smooth(0,2.1,x)),.97,idle)*(1-smooth(3.0,4.3,x)); u.uSeek.value=mix(.30*(1-smooth(0,1.7,x)),0,idle); u.uSleep.value=smooth(2.0,2.9,x); u.uNight.value=1-smooth(1.8,2.5,x);
        const on=1-smooth(2.0,2.8,x); glare.color.setScalar(mix(.32,1,on)); for (const [i,m] of masts.entries()) { m.s.material.opacity=on*.95; m.s.visible=on>.01; m.g.rotation.z=(i?-.16:.30)*u.uRuin.value; m.g.position.y=-2.2*i*u.uRuin.value; } phones.visible=u.uNight.value>.01; fog.uniforms.power.value=mix(.55,.95,wild); fume.uniforms.power.value=u.uTear.value; fume.mesh.visible=u.uTear.value>.01;
        const go=smooth(0,.74,x); choir.visible=carpet.visible=roll.visible=go<.999&&idle<.5; choir.position.x=-11.5*go; voices.forEach((m,i)=>{ m.rotation.y=mix(.24-.10*i,-Math.PI/2,smooth(.02,.24,x)); }); mic.position.x=-2.45; const edge=-1.0-11.5*go, r=.05+.17*Math.sqrt(go); carpet.position.x=edge; carpet.scale.x=14; roll.position.set(edge,r,-6.5); roll.scale.set(r,r,1);
        cob.show(smooth(2.95,3.7,x)*(1-smooth(5.6,6.6,x))); const s=smooth(2.85,3.5,x); slow.visible=s>.01; slow.scale.setScalar(Math.max(.001,s)*mix(1.0,1.5,smooth(4,8,x))); slow.position.set(mix(2.45,-.6,smooth(3,8.6,x)),GH+.058,0); slow.rotation.y=Math.PI;
        ivy.show(smooth(3.5,6.2,x),.75+.55*smooth(4,8,x)); fern.show(smooth(3.6,5.8,x),.6+.8*smooth(3.8,8.5,x)); jungle.show(x>3.7,smooth(3.7,6.6,x)*.62+.38*smooth(5.5,9,x)); grow.gloom.value=.05;
        const reach=mix(8,12,smooth(2.2,2.7,x)*(1-smooth(3,3.6,x))); if (Math.abs(key.shadow.camera.right-reach)>.05) { Object.assign(key.shadow.camera,{ left:-reach,right:reach }); key.shadow.camera.updateProjectionMatrix(); }
      }
      cob.move(t);
      /* De bal: van de middenstip naar het net, in zoveel seconden als de gok (heel lange tijden samengedrukt). */
      const T=n||1, D=span(T), fast=1-smooth(.25,1.6,x); if (dt) { clock+=dt; if (clock<1e7&&!real&&n&&clock>D+HOLD) clock=-.9; } else clock=n?(x<2.2?1e9:D*.86):0;
      const q=n?clamp(clock/D):0, in_=n&&clock>D?clock-D:0, pull=in_>0?1-Math.exp(-in_*7)*Math.cos(in_*12):0, ease=q; const roll2=mix(SPOT,END,ease);
      way.set(path(roll2),R*.96,roll2); from.set(mix(0,HIT.x,ease),mix(R,HIT.y-.0,ease**1.1)+.55*Math.sin(Math.PI*ease)*.6,mix(SPOT,HIT.z-R*.9,ease)); v.copy(way).lerp(from,fast);
      if (idle>0) v.lerp(way.set(0,R,SPOT),idle);
      const deep=mix(.10,1.0,fast)*pull; cloth.push.value.set(-.10*fast,.10*fast,1).normalize(); cloth.hit.value.set(v.x,v.y,mix(1.80,1.50,fast)*1.0); const zNet=1.72-.8*clamp(v.y/GH)+.07; cloth.hit.value.z=zNet; cloth.pull.value=in_?Math.max(0,deep)*(1-idle):0; if (in_) v.z=mix(v.z,zNet-R*.98+deep*.98,1-idle);
      ball.position.copy(v); u.uBall.value.copy(v); const arc=(v.z-SPOT)/R; spin.setFromAxisAngle(way.set(1,0,0),arc*mix(1,.35,fast)); turn.setFromAxisAngle(way.set(0,0,1),-(v.x)/R*.6); ball.quaternion.copy(turn).multiply(spin).multiply(rest);
      u.uCheer.value=in_>0&&in_<9?Math.exp(-in_*.55)*(1-u.uSleep.value)*smooth(0,.25,in_):0; for (const [i,m] of voices.entries()) m.position.y=.012*Math.sin(t*1.7+i*1.1)*(1-smooth(0,.1,x))+(x>.02?.02*Math.abs(Math.sin(t*4+i)):0);
      fog.uniforms.time.value=fume.uniforms.time.value=t;
      // Kijker: laag achter het doel, iets opzij. In een smalle strook komt de camera dichterbij.
      see.used=0; const slim=smooth(.85,.5,see.wide), wide=mix(GW+.28,1.85,slim), mid=mix(0,-.55,slim); see.turn=mix(.15,.09,slim)+.012*Math.sin(t*.13); see.tilt=mix(-.055,.03,u.uTall.value);
      for (const s of [-1,1]) { see.put(mid+s*wide,0,1.75); see.put(mid+s*wide,GH,1.75); } see.put(mid,-.62,2.2); see.put(mid,15.1,-29.3);
    },
  };
}
