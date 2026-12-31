/* Een zonnige achtertuin, met daarachter het dorp en het land. Eén eenheid is tien centimeter; de grond ligt op GROUND, de planken op nul.
   De sprong draait van rechts naar achteren: route() zegt waar de overkant ligt. Die baan blijft vrij van bomen en huizen. */
import * as THREE from 'three';
import { bake } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { join, noise, orb, wire } from '../clay.js';
import { HEX, grit, shadows } from './optics.js';
import { house, houseRoof } from './prairie.js';
import { smooth } from './diorama.js';
import { tau } from './kit.js';

export const GROUND=-2.6, SUN=V(-.52,.74,.50).normalize();
export function route(g) { const f=1.50*smooth(.75,1.75,Math.log10(Math.max(.1,g)+1)); return [Math.cos(f),-Math.sin(f),f]; }
export const shared=()=>({ uTime:{ value:0 },uGrit:{ value:grit() },uHaze:{ value:2600 },uHigh:{ value:0 },uSpace:{ value:0 } });
const F=v=>v.toFixed(4);
export const AIR=`uniform float uTime, uHaze, uHigh, uSpace; uniform sampler2D uGrit; ${HEX} const vec3 SUN=vec3(${F(SUN.x)},${F(SUN.y)},${F(SUN.z)});
  vec3 day(vec3 d){ float h=max(d.y,0.); vec3 c=mix(hex(222.,238.,238.),hex(150.,206.,238.),smoothstep(.0,.13,h)); c=mix(c,hex(74.,154.,226.),smoothstep(.09,.38,h)); return mix(c,hex(28.,96.,196.),smoothstep(.32,.95,h)); }
  vec3 haze(vec3 c, vec3 p){ vec3 d=p-cameraPosition; float t=length(d); d/=t; float fog=(1.-exp(-t/uHaze))*(1.-uSpace); return mix(c,day(vec3(d.x,max(d.y,.01),d.z))*.97,fog); }\n`;
export const SKY=`${AIR} float puff(vec2 q){ return texture2D(uGrit,q).r*.56+texture2D(uGrit,q*vec2(2.3,2.6)+.3).g*.28+texture2D(uGrit,q*5.1+.6).r*.16; }
  vec3 heaven(vec3 d){
    if (uSpace>.5) { vec3 sp=d*34., id=floor(sp); float b=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453), e=fract(b*91.7), star=smoothstep(.085,.0,length(fract(sp)-.3-.4*vec3(e,fract(e*37.),fract(e*71.)))/(.25+.6*b*b*b))*step(.40,b); vec2 q=vec2(atan(d.x,-d.z)*.3,d.y*.8); return hex(8.,11.,34.)+hex(60.,70.,150.)*.30*smoothstep(.4,.8,texture2D(uGrit,q+.2).r*.6+texture2D(uGrit,q*2.7).g*.4)+vec3(.95,.97,1.)*star*(.75+.25*sin(uTime+b*60.)); }
    vec3 c=day(d); float h=d.y, az=atan(d.x,-d.z); vec2 w=vec2(az*.34+uTime*.0007+.21,h*1.25+.1); float base=.075+.05*texture2D(uGrit,vec2(az*.19,.4)).g-.2*uHigh, lift=smoothstep(base+.42,base,h), n=puff(w), m=puff(w+vec2(-.014,.024));
    float a=smoothstep(.50,.575,n*(.64+.50*lift)+.06*lift)*smoothstep(base-.02,base+.04,h), lit=clamp((n-m)*7.+.55,0.,1.); vec3 cl=mix(hex(168.,190.,220.),vec3(1.,.99,.96),lit*.75+.25*smoothstep(base,base+.2,h)); c=mix(c,cl,a*.95);
    float H1=.016+.050*texture2D(uGrit,vec2(az*.13+.1,.3)).r, H2=.004+.036*texture2D(uGrit,vec2(az*.23+.45,.8)).g+.003*texture2D(uGrit,vec2(az*5.4,.2)).r; H1-=.06*uHigh; H2-=.05*uHigh; c=mix(c,hex(150.,190.,206.),smoothstep(.0014,-.0014,h-H1)*.8); return mix(c,hex(130.,176.,164.),smoothstep(.0014,-.0014,h-H2)*.85); }\n`;

export function airy(u,{ options={},glsl='',vert='',key='',extra={},leafy=false }={}) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.85,...options }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u,extra);
    s.vertexShader='uniform float uTime; varying vec3 vW, vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vert).replace('#include <project_vertex>','#include <project_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vW=(modelMatrix*q).xyz; vL=position; }');
    s.fragmentShader='varying vec3 vW, vL;\n'+AIR+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${glsl} }`).replace('#include <opaque_fragment>','outgoingLight=haze(outgoingLight,vW);\n#include <opaque_fragment>'); };
  if (leafy) { const now=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ now(s,r); s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','normal=normalize(vNormal);'); }; } m.customProgramCacheKey=()=>'tuin'+key; return m;
}
const O=new THREE.Object3D(), C=new THREE.Color();
function many(parent,geo,mat,spots,cast=true) { // [x,y,z,turn,sx,sy,sz,color]
  const m=new THREE.InstancedMesh(geo,mat,spots.length); m.frustumCulled=false; m.castShadow=cast; m.receiveShadow=true;
  spots.forEach(([x,y,z,a,sx,sy,sz,c],i)=>{ O.position.set(x,y,z); O.rotation.set(0,a,0); O.scale.set(sx,sy??sx,sz??sx); O.updateMatrix(); m.setMatrixAt(i,O.matrix); if (c) m.setColorAt(i,C.set(c)); }); parent.add(m); return m;
}
// Hoe ver ligt (x,z) van de baan waarlangs de overkant schuift?
const LANE=Array.from({ length:60 },(_,i)=>{ const g=10**(i/59*2.9), [a,b]=route(g); return [a*g,b*g]; });
const lane=(x,z)=>{ let d=1e9; for (const [a,b] of LANE) d=Math.min(d,Math.hypot(x-a,z-b)); return Math.min(d,z<-300?Math.abs(x+z*.0709):1e9); };
// Het bloembed: een boon links achter de planken, met een bocht om de baan heen.
export const bed=(x,z)=>{ const c=-9.5-.012*(x-3)*(x-3), half=3.6+.5*Math.sin(x*.5); return Math.max(Math.abs(z-c)-half,x<-14?(-14-x):x-7.5+(z+9.5)*-.0); }; // negatief is erin

/* ---------- grond ---------- */
function land(parent,u) {
  const g=new THREE.RingGeometry(.05,150000,72,70), P=g.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), r=Math.hypot(x,y), k=(.05+150000*(r/150000)**5)/r; P.setXY(i,x*k,y*k); } g.rotateX(-Math.PI/2); g.deleteAttribute('uv');
  const m=airy(u,{ key:'grond',options:{ vertexColors:false,roughness:1 },glsl:`vec2 p=vW.xz; float t=length(vW-cameraPosition), w=length(fwidth(p)); vec4 a=texture2D(uGrit,p*.013), b=texture2D(uGrit,p*.09), c=texture2D(uGrit,p*vec2(.71,.62)), e=texture2D(uGrit,p*.0017); float fine=smoothstep(1.2,.2,w);
      vec3 lawn=mix(hex(62.,112.,36.),hex(138.,176.,70.),clamp(a.r*.5+b.g*.45+(c.a-.5)*.7*fine+(e.r-.5)*.5,0.,1.)); lawn=mix(lawn,hex(176.,186.,96.),smoothstep(.62,.8,a.g*.6+b.r*.4)*.35);
      // Akkers met heggen, bosjes en een riviertje.
      vec2 f=p*mat2(.94,-.34,.34,.94)/vec2(620.,470.)+(texture2D(uGrit,p*.00021).rg-.5)*1.1; f.x+=.37*floor(f.y); vec2 id=floor(f), q=fract(f); float k=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5453), rows=.5+.5*sin((k>.5?p.x:p.y)*.35); rows=mix(.5,rows,smoothstep(9.,2.,w)); vec3 field=k<.2?hex(218.,190.,96.):k<.36?hex(236.,214.,88.):k<.6?hex(116.,164.,66.):k<.8?hex(84.,138.,58.):hex(160.,176.,84.); field*=.80+.20*a.g+.16*rows+.12*e.g;
      vec2 ed=abs(q-.5); float hedge=smoothstep(.478,.486,max(ed.x,ed.y)); field=mix(field,hex(44.,84.,38.)*(.7+.6*b.r),hedge); float wood=smoothstep(.60,.64,texture2D(uGrit,p*.00052+.3).r*.7+a.g*.3); field=mix(field,hex(40.,82.,38.)*(.55+.9*b.g),wood);
      float rv=abs(p.x+900.-420.*sin(p.y*.0011)-180.*sin(p.y*.0031+1.)); field=mix(field,hex(120.,176.,206.),smoothstep(46.,38.,rv)); float away=smoothstep(330.,520.,length(p-vec2(0.,-60.)));
      // Zwarte aarde in het bed, met een rafelige rand.
      float cz=-9.5-.012*(p.x-3.)*(p.x-3.), s=max(abs(p.y-cz)-3.6-.5*sin(p.x*.5),max(-14.-p.x,p.x-7.5))+(b.r-.5)*1.4+(c.r-.5)*.5; vec3 soil=mix(hex(52.,34.,24.),hex(112.,78.,52.),c.r*.6+c.a*.4); lawn=mix(lawn,soil,smoothstep(.12,-.10,s)); lawn*=1.-.35*smoothstep(.5,.0,abs(s))*step(0.,s);
      diffuseColor.rgb=mix(lawn,field,away); diffuseColor.rgb*=1.-.34*smoothstep(.52,.62,texture2D(uGrit,p*.00016+vec2(uTime*.0004,.0)).g)*away;` });
  const mesh=new THREE.Mesh(g,m); mesh.position.y=GROUND; mesh.frustumCulled=false; mesh.receiveShadow=true; parent.add(mesh);
}
const SWAY='{ vec4 f=instanceMatrix*vec4(0.,0.,0.,1.); float h=max(0.,position.y); transformed.xz+=h*h*STIFF*vec2(sin(uTime*1.6+f.x*.5+f.z*.3)+.4*sin(uTime*3.1+f.x*1.7),.5*cos(uTime*1.3+f.z*.6)); }';
function grass(parent,u,free) {
  const pos=[], nor=[], rgb=[]; for (let i=0; i<10; i++) { const a=i*2.4, r=.34*Math.sqrt((i+.5)/10), x=Math.sin(a)*r, z=Math.cos(a)*r, h=.26+.26*rnd(i+2), b=a+1.2+rnd(i), lx=x+Math.sin(b)*h*.45, lz=z+Math.cos(b)*h*.45, wx=Math.cos(b)*.036, wz=-Math.sin(b)*.036, my=h*.55, mx=x+(lx-x)*.3, mz=z+(lz-z)*.3;
    const P=[[x-wx,0,z-wz],[x+wx,0,z+wz],[mx+wx*.8,my,mz+wz*.8],[mx-wx*.8,my,mz-wz*.8],[lx,h,lz]], T=[.52,.52,.9,.9,1.25]; for (const q of [0,1,4]) { pos.push(...P[q]); nor.push(Math.sin(b)*.25,.95,Math.cos(b)*.25); rgb.push(.20*T[q],.36*T[q],.050*T[q]); } }
  const g=new THREE.BufferGeometry(); for (const [k,v] of [['position',pos],['normal',nor],['color',rgb]]) g.setAttribute(k,new THREE.Float32BufferAttribute(v,3));
  const spots=[]; for (let i=0; i<20000&&spots.length<6800; i++) { const q=rnd(i*3+1), r=.2+45*q**1.35, a=rnd(i*5+2)*tau, x=5+Math.sin(a)*r*1.25, z=-2+Math.cos(a)*r*.95; if (z>16||bed(x,z)<.1||!free(x,z)) continue; const s=(1+r*.012)*(.75+.5*rnd(i+7)); spots.push([x,GROUND,z,rnd(i+9)*tau,s,s*(.8+.5*rnd(i+4)),s,['#ffffff','#e9f6c8','#d6eeb0','#fff3c0'][i%4]]); }
  const m=many(parent,g,airy(u,{ key:'gras',leafy:true,options:{ side:2 },vert:SWAY.replace('STIFF','.10') }),spots,false); return m;
}

/* ---------- bloemen ---------- */
const leafShape=(L,W,bend)=>{ const g=new THREE.PlaneGeometry(1,1,2,4), P=g.attributes.position; for (let i=0; i<P.count; i++) { const v=P.getY(i)+.5, w=P.getX(i)*W*Math.sin(Math.PI*Math.min(1,.12+v*.88))**.8; P.setXYZ(i,w,v*L*(1-bend*v*.35),bend*L*v*v*.6+Math.abs(w)*.35); } g.deleteAttribute('uv'); g.computeVertexNormals(); for (let i=0,N=g.attributes.normal; i<N.count; i++) N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i)); return g; };
const turned=(g,x,y,z,ry,rx=0,s=1)=>g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,0,'YXZ')),V(s,s,s)));
function flower(kind) {
  const list=[], G=['#4f7d33','#6b9a42','#3f6a2c'];
  if (kind===0) { // lavendel
    for (let i=0; i<11; i++) { const a=i*2.4, r=.18+.55*Math.sqrt(i/11), h=1.9+.9*rnd(i), x=Math.sin(a)*r, z=Math.cos(a)*r; list.push([wire([[x*.3,0,z*.3],[x*.7,h*.55,z*.7],[x,h,z]],.022,3,4),G[i%3]]); for (let k=0; k<6; k++) list.push([orb(x+.02*Math.sin(k*2),h-.25+k*.14,z+.02*Math.cos(k*2),.085-.007*k,.085,.085-.007*k,undefined,5),['#7a5cc4','#9478dc','#6748b0'][(i+k)%3]]); }
    for (let i=0; i<12; i++) list.push([turned(leafShape(.9,.10,.5),0,0,0,i*2.4,.35),G[i%3]]);
  } else if (kind===1) { // margrieten en cosmea
    for (let i=0; i<5; i++) { const a=i*2.4+.4, r=.55*Math.sqrt((i+.3)/5), h=2.3+1.5*rnd(i+3), x=Math.sin(a)*r, z=Math.cos(a)*r; list.push([wire([[x*.4,0,z*.4],[x*.6,h*.5,z*.6],[x,h,z]],.03,4,5),G[i%3]]); const tilt=.35+.5*rnd(i), q=new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt,a*.4,0,'YXZ')), at=V(x,h,z); for (let k=0; k<11; k++) { const g=leafShape(.44,.17,.12).rotateX(Math.PI/2-.12).rotateY(k/11*tau).applyQuaternion(q).translate(...at); list.push([g,'#ffffff']); } list.push([orb(...at.clone().add(V(0,.05,0).applyQuaternion(q)),.13,.09,.13,undefined,8),'#f2b52c']); }
    for (let i=0; i<14; i++) list.push([turned(leafShape(1.2,.20,.6),0,.1+.08*i,0,i*2.4,.5),G[i%3]]);
  } else if (kind===2) { // klaprozen
    for (let i=0; i<4; i++) { const a=i*2.4+1, r=.5*Math.sqrt((i+.3)/4), h=2.0+1.4*rnd(i+13), x=Math.sin(a)*r, z=Math.cos(a)*r, tilt=.3+.4*rnd(i+4); list.push([wire([[x*.4,0,z*.4],[x*.7,h*.5,z*.7],[x,h,z]],.026,4,5),G[i%3]]); const g=new THREE.SphereGeometry(.42,12,6,0,tau,0,1.45), P=g.attributes.position; for (let k=0; k<P.count; k++) { const e=Math.atan2(P.getX(k),P.getZ(k)), y=P.getY(k), rr=Math.hypot(P.getX(k),P.getZ(k)); const s=1+.16*Math.sin(e*4)*rr+.05*Math.sin(e*13)*rr; P.setXYZ(k,P.getX(k)*s,(.42-y)*.75,P.getZ(k)*s); } g.computeVertexNormals(); list.push([turned(g,x,h-.04,z,a,tilt),'#ffffff'],[orb(x,h+.10,z,.09,.09,.09,undefined,6),'#2a1c22']); }
    for (let i=0; i<12; i++) list.push([turned(leafShape(1.0,.26,.7),0,.05,0,i*2.4,.75),G[i%3]]);
  } else for (let i=0; i<22; i++) list.push([turned(leafShape(1.1+.5*rnd(i),.42,.9),0,.05+.03*i,0,i*2.4,.35+.5*rnd(i+3)),G[i%3]]); // blad
  return join(list);
}
function flowers(parent,u) {
  const kinds=[[],[],[],[]], tint=[['#ffffff'],['#ffffff','#ffd3e4','#f6a9cb','#fff0c4'],['#e8432c','#f0632f','#e0364a','#ff8a4a'],['#ffffff']];
  for (let i=0,n=0; i<3000&&n<150; i++) { const x=-14+22*rnd(i*3+1), z=-17+13*rnd(i*5+2), d=bed(x,z); if (d>-.55||kinds.some(k=>k.some(p=>Math.hypot(p[0]-x,p[2]-z)<.95))) continue; const back=smooth(-6,-13,z), r=rnd(i+7), k=d>-1.1?3:r<.34?0:r<.66?1:r<.88?2:3, s=(.62+.28*back)*(.85+.3*rnd(i+4)); n++; kinds[k].push([x,GROUND-.02,z,rnd(i+3)*tau,s,s*(.9+.3*rnd(i+5)),s,tint[k][Math.floor(rnd(i+6)*tint[k].length)]]); }
  kinds.forEach((spots,k)=>{ const m=airy(u,{ key:'bloem'+(k===1||k===2),leafy:true,options:{ side:2,roughness:.7 },vert:SWAY.replace('STIFF','.022') }); if (k===1||k===2) { const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n if (min(color.r,min(color.g,color.b))<.9) vColor.rgb=color.rgb;'); }; } many(parent,flower(k),m,spots); });
}

/* ---------- bomen, huizen en het dorp ---------- */
/* Een kroon van donkere bollen met losse blaadjes eromheen; ver weg zijn de bollen genoeg. wide en low: een struik in plaats van een boom. */
function tree(seed,leaves,shrub) {
  const list=shrub?[]:[[wire([[0,-.3,0],[.1,1.2,.05],[-.05,2.6,0]],.24,leaves?7:4,leaves?8:3),'#6e523c']], c=new THREE.Color(), blobs=shrub?[[0,.9,0,1.05],[.8,.75,.1,.8],[-.8,.8,-.1,.85]]:[[0,4.3,0,1.7]]; if (!shrub) for (let i=0; i<(leaves>999?10:4); i++) { const a=i*2.4, y=3.0+2.6*rnd(i+seed), r=1.5*(1-Math.abs(y-4)/4.2); blobs.push([Math.sin(a)*r,y,Math.cos(a)*r,(leaves>999?.85:1.15)+.5*rnd(i+seed+4)]); }
  const form=(v,x,y,z)=>.78+.30*noise(v.x*2.6+x*3+9,v.y*2.6+y+9,v.z*2.6+z*3+9)+.26*noise(v.x*7+x+30,v.y*7+30,v.z*7+z+30), tone=(v,k)=>c.setRGB(.105,.215,.036).multiplyScalar((leaves?.72:1)*(.50+.62*smooth(-.8,.8,v.y)+k));
  for (const [x,y,z,r] of blobs) { const g=new THREE.SphereGeometry(1,leaves?12:7,leaves?8:4), P=g.attributes.position, col=[]; for (let i=0; i<P.count; i++) { const v=V().fromBufferAttribute(P,i), k=form(v,x,y,z)*(leaves?.93:1); P.setXYZ(i,x+v.x*r*k,y+v.y*r*.9*k,z+v.z*r*k); tone(v,k-.98); col.push(c.r,c.g,c.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.deleteAttribute('uv'); g.computeVertexNormals(); list.push([g]); }
  if (leaves) { const pos=[], nor=[], col=[], v=V(), a=V(), b=V(), q=V(); for (let i=0; i<leaves; i++) { const [x,y,z,r]=blobs[Math.floor(rnd(i*7+seed)*blobs.length)], h=1-1.75*rnd(i*3+seed), e=rnd(i*5+seed)*tau, s=Math.sqrt(1-h*h); v.set(Math.sin(e)*s,h,Math.cos(e)*s); const k=form(v,x,y,z)*(.94+.16*rnd(i+3)), L=(shrub?.17:.21)*(.7+.6*rnd(i+8)); a.set(rnd(i+1)-.5,rnd(i+2)-.5,rnd(i+4)-.5).cross(v).normalize(); b.copy(v).cross(a).addScaledVector(v,.5*rnd(i+5)).normalize(); q.set(x+v.x*r*k,y+v.y*r*.9*k,z+v.z*r*k); const w=[q.clone().addScaledVector(a,-L*.9),q.clone().addScaledVector(b,-L*.55),q.clone().addScaledVector(a,L*.9),q.clone().addScaledVector(b,L*.55)]; tone(v,.55*(rnd(i+6)-.35)); if (rnd(i+9)<.2) c.r*=1.35; for (const t of [0,1,2,0,2,3]) { pos.push(...w[t]); nor.push(v.x*.8,v.y*.8+.35,v.z*.8); col.push(c.r*1.35,c.g*1.35,c.b*1.35); } }
    const g=new THREE.BufferGeometry(); for (const [k,d] of [['position',pos],['normal',nor],['color',col]]) g.setAttribute(k,new THREE.Float32BufferAttribute(d,3)); list.push([g]); }
  return join(list);
}
const cottage=()=>bake((g,{ box })=>{ box(g,'#f4ead6',0,.5,0,1.6,1,1); for (const s of [-1,1]) { const r=box(g,'#c2684a',0,1.27,s*.32,1.8,.06,.92); r.rotation.x=s*.72; } for (const s of [-1,1]) for (const y of [.28,.72]) for (const x of [-.5,0,.5]) box(g,'#4b5a6c',x,y,s*.505,.2,.24,.02); box(g,'#a5573f',.5,1.55,0,.16,.5,.16); });
export function backgarden(parent,u,free) {
  land(parent,u); const lawn=grass(parent,u,free); flowers(parent,u); const leaves=airy(u,{ key:'loof',leafy:true,options:{ roughness:1,side:2 },glsl:'if (vColor.g>vColor.r*1.2) { float g=texture2D(uGrit,vL.xz*.9+vL.y*vec2(.7,.5)).a*.6+texture2D(uGrit,vL.xy*1.9+vL.z).a*.4; diffuseColor.rgb*=.45+2.1*g*g; }' });
  // Het huis staat links achter; de sprong gaat over de rechterhoek.
  const wall=airy(u,{ key:'huis' }), home=new THREE.Group(), body=new THREE.Mesh(house(),wall), roof=new THREE.Mesh(houseRoof(),wall); roof.position.y=6.1; home.add(body,roof); home.scale.setScalar(8.4); home.position.set(-35,GROUND,-300); home.rotation.y=.10; for (const m of [body,roof]) m.castShadow=m.receiveShadow=true; parent.add(home);
  const near=[[-46,-62,5.2],[-70,-96,6.6],[-34,-116,5.6],[-92,-40,6.4],[92,-88,6.6],[104,-150,7.6],[116,-46,6.2],[78,-34,4.2],[-112,-150,8],[132,-230,8]]; many(parent,tree(3,1500),leaves,near.map(([x,z,s],i)=>[x,GROUND,z,i*1.7,s,s*(.9+.2*rnd(i)),s]));
  // Een haag langs de tuin, met een opening voor de baan.
  const shrub=[]; for (let i=0; i<64; i++) { const x=-130+i*4.4; if (lane(x,-98)<13||Math.abs(x)>140) continue; shrub.push([x,GROUND-.6,-98+1.2*Math.sin(i*1.3),i*2.1+.4*Math.sin(i),3.4,4.6+.5*rnd(i),3.0]); } many(parent,tree(8,300,true),leaves,shrub);
  const far=[], homes=[], mid=[]; for (let i=0; i<9000&&(far.length<640||homes.length<300); i++) { const a=rnd(i*3+2)*tau, r=300+9000*rnd(i*5+3)**2, x=Math.sin(a)*r, z=Math.cos(a)*r-60, clear=lane(x,z), town=rnd(Math.floor(x/900)*13+Math.floor(z/900)*7)<.30+.6*smooth(1800,500,r); if (i%4===0) { if (homes.length<300&&r>1100&&town&&clear>60&&!homes.some(h=>Math.hypot(h[0]-x,h[2]-z)<190)) { const s=62+30*rnd(i+1); homes.push([x,GROUND,z,rnd(i+7)*tau,s,s*(.8+.4*rnd(i+3)),s,['#ffffff','#f7e2c4','#e9c9a8','#f6eee4'][i%4]]); } } else if (far.length<640&&clear>34&&!homes.some(h=>Math.hypot(h[0]-x,h[2]-z)<75)) { const s=7+7*rnd(i+4); (r<470?mid:far).push([x,GROUND,z,rnd(i)*tau,s,s*(.8+.4*rnd(i+2)),s]); } }
  many(parent,tree(5,0),leaves,far,false); many(parent,tree(11,300),leaves,mid,false); many(parent,cottage(),wall,homes,false);
  return { lawn,home };
}
// Een vlonder op pootjes: de rand ligt op x = 0 en de planken lopen naar -x.
export const deck=seed=>bake((g,{ box })=>{ const W=5.6, D=4.34, tones=['#b98a5c','#c79a6a','#ad7f53','#bf9264']; for (let i=0; i<7; i++) { const w=D/7; box(g,tones[Math.floor(rnd(i*3+seed)*4)],-W/2,-.13,(i-3)*w,W,.26,w-.05,.03); } for (const x of [-.6,-W+.6]) box(g,'#8d633f',x,-.42,0,.24,.34,D-.2,.03); for (const s of [-1,1]) { for (const x of [-.45,-W+.45]) box(g,'#94693f',x,-1.5,s*(D/2-.32),.36,2.3,.36,.03); } });
