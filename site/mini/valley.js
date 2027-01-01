/* Een dal in de bergen, in meters: gras en bloemen, bomen, twee dorpen, een rivier en besneeuwde toppen.
   Alles behalve de bergen herhaalt zich ongemerkt elke SPAN meter rond hold, zodat een vogel eindeloos rechtdoor kan vliegen.
   Langs de lijn x+z=0 blijft een strook open: daar vliegt hij. */
import * as THREE from 'three';
import { baking } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { noise } from './anatomy.js';
import { smooth } from './diorama.js';
import { portions } from './portions.js';
import { whole } from '../slow.js';
import { grit } from './optics.js';
import { air } from './earthview.js';
import { real, sectors, slicesOf } from './sectors.js';
import { house } from './tuscany.js';

export const SUN=V(-.66,.52,.54).normalize(), SPAN=2560, AIR=air(SUN,{ low:[190,212,228],warm:[250,230,196],mid:[104,166,216],top:[34,92,172] });
const wrap=(v,s=SPAN)=>v-s*Math.floor(v/s+.5), W=tau/SPAN, stream=z=>470+120*Math.sin(z*W+.8)+42*Math.sin(z*W*3), road=x=>-560+70*Math.sin(x*W*2+1), TOWNS=[[-300,-520],[640,-1010]];
let sheet; const wood=(x,z)=>{ sheet??=grit().image.data; const f=(u,k)=>{ const i=Math.floor((u/SPAN*k-Math.floor(u/SPAN*k))*256)&255; return i; }; return sheet[(f(z,3)*256+f(x,3))*4]/255; };
const lane=(x,z)=>Math.abs(wrap(x+z))/1.414;
export const SOIL=`float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  vec2 fold2(vec2 p){ return p-${SPAN}.*floor(p/${SPAN}.+.5); }
  vec3 soil(vec2 p,float px){ vec4 a=texture2D(grain,p/${SPAN}.*3.), b=texture2D(grain,p/${SPAN}.*29.), c=mix(vec4(.5),texture2D(grain,p/5.1),smoothstep(1.2,.1,px)), d=mix(vec4(.5),texture2D(grain,p/.83),smoothstep(.16,.02,px)); vec2 q=fold2(p);
    vec2 w=mat2(.8,.6,-.6,.8)*p/vec2(210.,128.)+(a.rg-.5)*.9, id=floor(w), f=fract(w); float k=hash(id), edge=min(min(f.x,1.-f.x)*210.,min(f.y,1.-f.y)*128.), rows=.5+.5*sin(dot(p,k<.5?vec2(.55,.25):vec2(.12,.62)))*smoothstep(9.,2.,px);
    vec3 land=k<.30?hex(122.,152.,70.):k<.52?mix(hex(146.,166.,84.),hex(118.,146.,66.),rows):k<.68?hex(196.,180.,104.):k<.82?mix(hex(98.,132.,62.),hex(128.,152.,76.),rows):hex(158.,172.,92.); land*=(.82+.36*b.r)*(.90+.20*c.g);
    land=mix(hex(66.,98.,50.)*(.7+.6*b.g),land,smoothstep(1.5,5.+px,edge)); float open=smoothstep(26.,60.,abs(fold2(vec2(p.x+p.y,0.)).x)/1.414); vec3 mead=mix(hex(96.,132.,56.),hex(150.,166.,84.),b.r)*(.92+1.1*(c.r-.5)+1.3*(d.g-.5)); land=mix(mead,land,open);
    float forest=smoothstep(.545,.575,a.r+.05*(b.g-.5))*open; land=mix(land,mix(hex(38.,62.,38.),hex(66.,92.,50.),b.r*.6+.5*c.g),forest);
    float ds=abs(q.x-470.-120.*sin(q.y*${W.toFixed(8)}+.8)-42.*sin(q.y*${(W*3).toFixed(8)})), dr=abs(q.y+560.-70.*sin(q.x*${(W*2).toFixed(8)}+1.)); land=mix(land,hex(208.,196.,166.),smoothstep(3.4+px,2.6,dr)*.9);
    ${TOWNS.map(([x,z])=>`{ float t=length(q-vec2(${x}.,${z}.)); land=mix(mix(hex(176.,164.,140.),hex(124.,144.,82.),smoothstep(.45,.62,b.g)),land,smoothstep(86.,150.,t+(b.r-.5)*70.)); }`).join(' ')}
    land=mix(land,mix(hex(104.,132.,72.),hex(142.,152.,88.),b.g),smoothstep(25.,120.,px)); if (px>90.) { vec4 e=texture2D(grain,p/6.1e4), g=texture2D(grain,p/1.7e4+.2); vec3 far=mix(hex(62.,92.,54.),hex(150.,152.,92.),smoothstep(.40,.60,e.r*.6+g.g*.4)); far=mix(far,hex(186.,166.,112.),smoothstep(.54,.66,e.g*.6+g.r*.4)); land=mix(land,far,smoothstep(90.,260.,px)*.5); } land=mix(land,hex(196.,190.,172.)*(.8+.4*c.r),smoothstep(17.+px,14.,ds)*smoothstep(260.,60.,px)); return mix(land,mix(hex(58.,122.,128.),hex(126.,178.,184.),b.r),smoothstep(11.+px,10.,ds)*smoothstep(260.,60.,px)); }`;

/* Alles wat er staat, in één shader met zon en nevel. at = [x,z,draai,fase], size = schaal per as.
   De kijker kijkt naar -z, of look radialen gedraaid: wat achter hem (verder dan back keer span) of ver opzij staat, gaat niet mee naar de tekenkaart. */
export function planted(root,u,hold,geo,list,{ span=SPAN,reach=.47,sway=0,walls=false,soft=0,fade=0,leaves=0,stem=false,glsl=AIR,look=0,back=span<100?.165:.035 }={}) {
  const g=new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k,geo.attributes[k]); g.index=geo.index; const n=list.length, at=new Float32Array(n*4), size=new Float32Array(n*3), tint=new Float32Array(n*3), c=new THREE.Color(); list.forEach((q,i)=>{ at.set([q.x,q.z,q.turn??rnd(i*3)*tau,rnd(i*7)],i*4); size.set(Array.isArray(q.s)?q.s:[q.s,q.s,q.s],i*3); tint.set(c.set(q.c||'#fff').toArray(),i*3); });
  const parts=[['at',at,4],['size',size,3],['tint',tint,3]].map(([k,a,s])=>{ const b=new THREE.InstancedBufferAttribute(a.slice(),s); g.setAttribute(k,b); return [b,a,s]; }), step=span*.008, last=V(1e9,0,0), lc=Math.cos(look), ls=Math.sin(look); g.instanceCount=n;
  const cull=()=>{ if (hold.value.distanceTo(last)<step) return; last.copy(hold.value); let c=0; for (let i=0; i<n; i++) { const x=wrap(at[i*4]-last.x,span), z=wrap(at[i*4+1]-last.z,span), d=span*back-(z*lc+x*ls); if (d<0||Math.abs(x*lc-z*ls)>d*.87+span*.012||x*x+z*z>(span*reach+step)**2) continue; for (const [b,a,s] of parts) for (let j=0; j<s; j++) b.array[c*s+j]=a[i*s+j]; c++; } g.instanceCount=c; for (const [b] of parts) b.needsUpdate=true; };
  const show={ value:1 }, m=new THREE.Mesh(g,new THREE.ShaderMaterial({ side:THREE.DoubleSide,uniforms:{ ...u,hold,show },vertexShader:`attribute vec3 color; attribute float aGloss; attribute vec4 at; attribute vec3 size, tint; uniform vec3 hold; uniform float show; varying vec3 vC, vN, vM, vP, vL; varying float vR; ${glsl}
    void main(){ vec2 c=hold.xz+mod(at.xy-hold.xz+${(span/2).toFixed(1)},${span.toFixed(1)})-${(span/2).toFixed(1)}; float r=length(c-hold.xz), k=smoothstep(${(span*reach).toFixed(1)},${(span*reach*.82).toFixed(1)},r)*show, cs=cos(at.z), sn=sin(at.z); vec3 s=size; vL=normal; vR=aGloss; vP=(position+vec3(.5,0.,.5))*s;
      vec3 p=position*s*vec3(1.,k,1.)${fade?`*(1.+${fade.toFixed(2)}*smoothstep(6.,${(span*.45).toFixed(1)},r))`:''}; vec3 n=normalize(normal/s); ${sway?`p.x+=${sway.toFixed(3)}*position.y*position.y*s.y*(sin(time*1.7+at.w*6.+c.x*.35)+.5*sin(time*3.1+at.w*9.));`:''}
      p.xz=mat2(cs,-sn,sn,cs)*p.xz; n.xz=mat2(cs,-sn,sn,cs)*n.xz; vN=n; vC=${stem?'color*(position.y<.99?vec3(1.):tint)':'color*tint'}; vM=p+vec3(c.x,0.,c.y); if (k<.002) vM.y=-5.; gl_Position=projectionMatrix*viewMatrix*vec4(vM*unit+origin,1.); }`,
    fragmentShader:`varying vec3 vC, vN, vM, vP, vL; varying float vR; ${glsl} void main(){ if (vM.y<-.6) discard; vec3 n=normalize(vN), cam=(cameraPosition-origin)/unit, v=vM-cam, c=vC; float t=length(v); ${soft?'':'if (!gl_FrontFacing) n=-n;'}
      ${leaves?`{ float near=smoothstep(420.,90.,t); vec2 q=vec2(atan(vP.x-.5*0.,vP.z)*2.1,vP.y*.23); vec4 a=texture2D(grain,vM.xy*.21+vM.zy*vec2(.17,.05)), b=texture2D(grain,vM.zy*.47+vM.xx*vec2(.31,.0)); float m=clamp((a.a*.5+b.r*.5-.5)*3.4+.5,0.,1.); ${leaves===1?'if (vR>mix(1.2,.60+.75*m,near)) discard; c*=mix(1.,.45+1.15*m,near);':'float gz=abs(dot(normalize(cross(dFdx(vM),dFdy(vM))),normalize(v))); if (gz<near*(m-.30)*1.25) discard; c*=mix(1.,.30+1.45*m,near);'} }`.replace(leaves===3?/if \(gz.*?discard;/:'\0',''):''}
      ${walls?'if (vR<.5&&abs(n.y)<.4) { float near=smoothstep(900.,120.,t); vec2 q=vec2(abs(vL.x)>.7?vP.z:vP.x,vP.y), w=fract(q/vec2(2.9,2.9))-.5; float top=step(3.4,q.y); c=mix(c,hex(134.,92.,58.)*(.85+.25*step(.5,fract(q.y*2.2))),top*.92); float win=step(abs(w.x),.17)*step(abs(w.y),.24)*step(.9,q.y); float sill=step(abs(w.x),.30)*step(abs(w.y),.24)*step(.9,q.y); c=mix(c,hex(74.,112.,78.),sill*near*.9); c=mix(c,vec3(.05,.07,.09),win*near); c*=mix(.7,1.,smoothstep(0.,2.5,vP.y)); } if (vR>.5) c*=mix(1.,.82+.36*fract((vP.x+vP.z)*1.2),smoothstep(260.,60.,t));':''}
      float s=max(dot(n,SUN),0.); ${soft?`s=mix(s,.62,${soft.toFixed(2)});`:''} c*=hex(190.,210.,238.)*(.44+.28*n.y)+hex(255.,238.,206.)*s*1.18+hex(150.,170.,90.)*.12*max(0.,.4-n.y); gl_FragColor=vec4(misty(c,v,max(cam.y,0.)),1.);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; root.add(m); return { mesh:m,see(k) { show.value=k; m.visible=k>.01; if (m.visible) cull(); } };
}

/* ---------- vormen ---------- */
const paint=(g,f)=>{ const P=g.attributes.position, N=g.attributes.normal, c=new Float32Array(P.count*3); for (let i=0; i<P.count; i++) c.set(f(P.getX(i),P.getY(i),P.getZ(i),N.getY(i)),i*3); g.setAttribute('color',new THREE.BufferAttribute(c,3)); g.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(P.count),1)); return g; };
const merge=list=>{ const o=new THREE.BufferGeometry(), idx=[]; let b=0; for (const g of list) { const n=g.attributes.position.count; if (g.index) for (const i of g.index.array) idx.push(b+i); else for (let i=0; i<n; i++) idx.push(b+i); b+=n; } for (const [k,s] of [['position',3],['normal',3],['color',3],['aGloss',1]]) { const a=new Float32Array(b*s); let p=0; for (const g of list) { a.set(g.attributes[k].array,p); p+=g.attributes[k].array.length; } o.setAttribute(k,new THREE.BufferAttribute(a,s)); } o.setIndex(idx); return o; };
const trunk=(r,h)=>paint(new THREE.CylinderGeometry(r*.6,r,h,6,1,true).translate(0,h/2,0),()=>[.115,.070,.042]);
export function spruce() { // vijf kransen takken met rafelige rand, 1 hoog
  const L=[trunk(.018,.2)]; for (let k=0; k<8; k++) { const y=.11+.105*k, r=.200*(1-k/8.6)**1.02, h=.200-.010*k, n=11, pos=[0,y+h,0], idx=[]; for (let i=0; i<n; i++) { const a=(i+k*.37)/n*tau, q=r*(i%2?.70:1)*(.88+.24*rnd(i+k*13)); pos.push(Math.sin(a)*q,y-(i%2?-.012:.030),Math.cos(a)*q); idx.push(0,1+i,1+(i+1)%n); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); const q=paint(g,(x,Y,z)=>{ const o=Math.min(1,Math.hypot(x,z)/r); return [.022+.066*o,.062+.110*o,.032+.026*o]; }), P=q.attributes.position; for (let i=0; i<P.count; i++) q.attributes.aGloss.setX(i,i?1:0); L.push(q); }
  return merge(L);
}
export function oak() { // stam met een kroon van bulten, 1 hoog
  const g=new THREE.IcosahedronGeometry(1,2), P=g.attributes.position, q=new THREE.Vector3(); const bump=(x,y,z)=>{ let d=0; for (let i=0; i<11; i++) { const a=i*2.4, b=-.35+1.3*i/11; const c=V(Math.sin(a)*Math.sqrt(Math.max(0,1-b*b)),b,Math.cos(a)*Math.sqrt(Math.max(0,1-b*b))); d=Math.max(d,1-q.distanceTo(c)*1.25); } return .74+.34*d+.10*(noise(x*5,y*5,z*5)-.5); };
  for (let i=0; i<P.count; i++) { q.fromBufferAttribute(P,i).normalize(); const k=bump(q.x,q.y,q.z); P.setXYZ(i,q.x*k*.46,.54+q.y*k*(q.y<0?.30:.45),q.z*k*.46); } g.computeVertexNormals(); const N=g.attributes.normal; for (let i=0; i<P.count; i++) { q.set(P.getX(i),(P.getY(i)-.56),P.getZ(i)).normalize().multiplyScalar(1.1).add(V(N.getX(i),N.getY(i),N.getZ(i))).normalize(); N.setXYZ(i,q.x,q.y,q.z); }
  return merge([trunk(.046,.36),paint(g,(x,y,z)=>{ const r=Math.hypot(x,y-.53,z)/.48, l=.45+.65*r*r*(.5+.5*smooth(.25,.95,y)), n=.8+.4*noise(x*14,y*14,z*14); return [.105*l*n,.185*l*n,.045*l*n]; })]);
}
const church=()=>baking((g,{ box,lathe,plate })=>{ const w='#f2ece0', r='#5a4a44'; box(g,w,0,4.5,0,10,9,22); for (const s of [-1,1]) { const q=box(g,r,s*3.1,11.4,0,8.0,.5,23.4); q.rotation.z=-s*.82; } plate(g,w,[[-5,9],[5,9],[0,14.2]],1,0).position.z=10.4; box(g,w,0,11,14,6.4,22,6.4); lathe(g,r,[[5.2,22],[3.0,25],[1.2,33],[.1,41]],8).position.z=14; for (let i=0; i<4; i++) for (const s of [-1,1]) box(g,'#3c4650',s*5.02,5,-7.5+i*5,.12,3.6,1.3); for (const y of [9,17]) { box(g,'#3c4650',0,y,17.22,1.3,3,.12); box(g,'#3c4650',3.22,y,14,.12,3,1.3); box(g,'#3c4650',-3.22,y,14,.12,3,1.3); } });
export function tuft(n,h,spread,wide) { // graspol: gebogen sprieten met een donkere voet
  const pos=[], col=[], nor=[], idx=[]; for (let i=0; i<n; i++) { const a=i*2.4+rnd(i), r=spread*Math.sqrt(rnd(i*5+1)), H=h*(.55+.6*rnd(i*7)), l=.45*H*(.3+rnd(i*11)), X=Math.sin(a)*r, Z=Math.cos(a)*r, dx=Math.cos(a+1), dz=-Math.sin(a+1), b=pos.length/3; [[0,0,1],[.55,.35,.75],[1,1,0]].forEach(([y,k,w])=>{ for (const s of w?[-1,1]:[0]) { pos.push(X+Math.sin(a)*l*k+dx*s*w*wide,H*y,Z+Math.cos(a)*l*k+dz*s*w*wide); const t=.35+.65*y; col.push(.20*t*(1+.4*y),.33*t*(1+.12*y),.070*t); nor.push(Math.sin(a)*.25,.95,Math.cos(a)*.25); } }); idx.push(b,b+1,b+2,b+1,b+3,b+2,b+2,b+3,b+4); }
  const g=new THREE.BufferGeometry(); for (const [k,l,s] of [['position',pos,3],['color',col,3],['normal',nor,3]]) g.setAttribute(k,new THREE.Float32BufferAttribute(l,s)); g.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(pos.length/3),1)); g.setIndex(idx); return g;
}
export function bloom() { // bloem: steel, zes blaadjes en een hart; de kleur komt van tint
  const pos=[], col=[], nor=[], idx=[], add=(v,c)=>{ pos.push(...v); col.push(...c); nor.push(0,1,0); return pos.length/3-1; }; const G=[.10,.20,.05]; const a=add([-.012,0,0],G), b=add([.012,0,0],G), c=add([0,.98,0],G); idx.push(a,b,c);
  for (let i=0; i<6; i++) { const t=i/6*tau, f=(r,q,y)=>[Math.sin(t+q)*r,y,Math.cos(t+q)*r]; const p=add(f(.02,0,1),[.8,.8,.8]), l=add(f(.105,-.47,1.04),[.94,.94,.94]), r=add(f(.105,.47,1.04),[.86,.86,.86]), e=add(f(.150,-.20,1.02),[1,1,1]), h=add(f(.150,.20,1.02),[.96,.96,.96]); idx.push(p,l,e,p,e,h,p,h,r); }
  for (let i=0; i<6; i++) { const t=i/6*tau, u=(i+1)/6*tau; const p=add([0,1.05,0],[.9,.62,.12]), l=add([Math.sin(t)*.045,1.035,Math.cos(t)*.045],[.8,.5,.08]), r=add([Math.sin(u)*.045,1.035,Math.cos(u)*.045],[.8,.5,.08]); idx.push(p,l,r); }
  const g=new THREE.BufferGeometry(); for (const [k,l,s] of [['position',pos,3],['color',col,3],['normal',nor,3]]) g.setAttribute(k,new THREE.Float32BufferAttribute(l,s)); g.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(pos.length/3),1)); g.setIndex(idx); return g;
}

// Waar alles staat in het dal.
function* homeland() { const pines=[], oaks=[], homes=[], free=(x,z,m)=>lane(x,z)>34+m&&Math.abs(x-stream(z))>17+m&&Math.abs(z-road(x))>5+m, town=(x,z)=>Math.min(...TOWNS.map(([a,b])=>Math.hypot(wrap(x-a),wrap(z-b))));
    for (let i=0; i<9000&&pines.length<1700; i++) { if (i%1500===1499) yield; const x=(rnd(i*3+1)-.5)*SPAN, z=(rnd(i*5+2)-.5)*SPAN, w=wood(x,z); if (!free(x,z,9)||town(x,z)<150) continue; if (w>.555) pines.push({ x,z,s:15+13*rnd(i*7),c:rnd(i*11)>.5?'#ffffff':'#d8e4d0' }); else if (oaks.length<460&&rnd(i*13)>(Math.abs(Math.abs(x-stream(z))-34)<16?.2:.90)) oaks.push({ x,z,s:9+8*rnd(i*7),c:['#ffffff','#f0f4c8','#dcecc4','#fff0c0'][i%4] }); }
    yield; TOWNS.forEach(([a,b],q)=>{ for (let i=0,c=0; i<400&&c<44; i++) { const r=22+118*Math.sqrt(rnd(i*3+q*99)), t=rnd(i*5+q*77)*tau, x=a+Math.sin(t)*r, z=b+Math.cos(t)*r*.8; if (!free(x,z,8)||homes.some(h=>Math.hypot(h.x-x,h.z-z)<19)||(Math.abs(x-a)<13&&Math.abs(z-b)<24)) continue; c++; homes.push({ x,z,turn:.3*(rnd(i)-.5)+(rnd(i*9)>.5?1.571:0)+q*.5,s:[11+3*rnd(i*7),6+2.2*rnd(i*11),9+2*rnd(i*13)],c:['#f4eee2','#efe4d0','#f7f2ea','#e8dcc8'][i%4] }); } });
    return { pines,oaks,homes }; }
function home() { const dark=house().clone(), C=dark.attributes.color, R=dark.attributes.aGloss; for (let i=0; i<C.count; i++) if (R.getX(i)>.5) C.setXYZ(i,.115,.080,.066); return dark; }
export const valleyStock=portions({ grit,homeland,home,spruce,oak,church,tuft:()=>tuft(9,.30,.17,.0085),bloom,range:()=>range(248,104) });
export function valley(root,u,hold) {
  const all=valleyStock(), K={ ...all,...all.homeland }, G=36, far=[planted(root,u,hold,K.spruce,K.pines,{ soft:.25,leaves:1 }),planted(root,u,hold,K.oak,K.oaks,{ soft:.15,leaves:2 }),planted(root,u,hold,K.home,K.homes,{ walls:true }),planted(root,u,hold,K.church,TOWNS.map(([x,z],i)=>({ x,z,turn:i*.5+.2,s:1 })))];
  const lawn=[planted(root,u,hold,K.tuft,Array.from({ length:9500 },(_,i)=>({ x:(rnd(i*3+7)-.5)*G,z:(rnd(i*5+9)-.5)*G,s:[1.1,.75+.7*rnd(i*7),1.1],c:['#ffffff','#e6f0c0','#fff2b4','#d4ecc4'][i%4] })),{ span:G,sway:.5,soft:.55,reach:.49,fade:.9 }),
    planted(root,u,hold,K.bloom,Array.from({ length:900 },(_,i)=>{ const c=i%60, r=.2+1.5*rnd(i*9); return { x:(rnd(c*3+1)-.5)*G+Math.sin(i*2.4)*r,z:(rnd(c*5+2)-.5)*G+Math.cos(i*2.4)*r,s:[.36,.20+.16*rnd(i*7),.36],c:['#ffffff','#f4c22c','#d8432e','#8f7be0'][c%4] }; }),{ span:G,sway:.3,soft:.6,reach:.49,stem:true })];
  return { far:k=>far.forEach(q=>q.see(k)),lawn:k=>lawn.forEach(q=>q.see(k)) };
}

/* ---------- wolkenzee ---------- : één golvend dek rond de 2200 meter; de toppen steken er vanzelf doorheen. */
const SEA=`float puff(vec2 q,float l){ vec4 a=textureLod(grain,q,l), b=textureLod(grain,q*3.3+.4,l), c=textureLod(grain,q*9.7+.1,max(0.,l-.5)); return min(1.,abs(2.*a.r-1.)*2.4)*.50+min(1.,abs(2.*b.g-1.)*2.4)*.32+min(1.,abs(2.*c.r-1.)*2.4)*.18; }
  vec4 sea(vec2 p){ vec2 q=(p+hold.xz)/17000.+time*.0003; float f=puff(q,3.), w=textureLod(grain,q*.55+.6,1.).g; return vec4(1850.+800.*f,smoothstep(.37,.47,w*.85+f*.16),f,w); }`;
export function cloudsea(root,u,hold) {
  const A=152, B=80, pos=[], idx=[]; for (let j=0; j<=B; j++) { const r=1500*42**(1-j/B); /* de verste rij eerst */ for (let i=0; i<=A; i++) { const a=(i/A-.5)*1.9; pos.push(Math.sin(a)*r,0,-Math.cos(a)*r); if (i<A&&j<B) { const p=j*(A+1)+i; idx.push(p,p+1,p+A+1,p+1,p+A+2,p+A+1); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); const show={ value:0 };
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{ ...u,hold,show },vertexShader:`varying vec3 vM; uniform vec3 hold; ${AIR} ${SEA} void main(){ vM=position; vM.y=sea(position.xz).x; vec3 p=vM; p.y-=dot(p.xz,p.xz)/12742000.; gl_Position=projectionMatrix*viewMatrix*vec4(p*unit+vec3(0.,origin.y,0.),1.); }`,fragmentShader:`varying vec3 vM; uniform vec3 hold; uniform float show; ${AIR} ${SEA}
    void main(){ vec3 cam=vec3(cameraPosition.x,cameraPosition.y-origin.y,cameraPosition.z)/unit, v=vM-cam; vec4 s=sea(vM.xz); float r=length(vM.xz), k=s.y*show*smoothstep(1700.,4200.,r)*smoothstep(6.2e4,3.6e4,r); if (k<.01) discard; float e=210.; vec2 q=(vM.xz+hold.xz)/17000.+time*.0003; float l=clamp(log2(length(fwidth(q))*256.)+1.1,1.,6.); float f=puff(q,l); vec3 n=normalize(vec3(f-puff(q+vec2(e/17000.,0.),l),.16+.13*l,f-puff(q+vec2(0.,e/17000.),l)));
      float lit=dot(n,SUN), deep=smoothstep(.02,.55,s.z); vec3 c=mix(hex(142.,170.,210.),hex(255.,251.,244.),clamp(.15+.85*lit,0.,1.)*(.62+.38*deep)); c=mix(c,vec3(1.,.99,.97),.18*deep); gl_FragColor=vec4(misty(c,v*.42,max(cam.y,0.)),k);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; m.renderOrder=3; root.add(m); return { mesh:m,see(k) { show.value=k; m.visible=k>.01; } };
}

/* ---------- bergen ---------- : een kring voor de kijker uit, op vaste afstand van hold. */
const alps={};
function* range(A,B) {
  const pos=[], idx=[], ridge=(x,z)=>{ let s=0, a=1, w=1, f=1; for (let o=0; o<6; o++) { let n=1-Math.abs(2*noise(x*f+o*17.3,o*3.1,z*f+o*9.7)-1); n*=n*w; s+=n*a; w=Math.min(1,n*2.1); a*=.52; f*=2.07; } return s/1.75; };
  for (let j=0; j<=B; j++) { if (j%15===14) yield; const r=2700*(23)**(j/B); for (let i=0; i<=A; i++) { const a=(i/A-.5)*1.9, x=Math.sin(a)*r, z=-Math.cos(a)*r, wx=x+900*(noise(x/3000,8,z/3000)-.5), wz=z+900*(noise(x/3000,5,z/3000)-.5); const open=.50+.50*smooth(.02,.42,Math.abs(a-.05-.12*Math.sin(r/9000))), rise=smooth(4300,11500,r)*(1-smooth(42000,61000,r)), R=ridge(wx/7600+2.2,wz/7600+5.1); const h=smooth(2700,5600,r)*(260*noise(x/1300,2,z/1300)+420*noise(x/2700+4,1,z/2700)-190)*(1-.5*smooth(30000,61000,r))+rise*open*(5200*(1-Math.exp(-(7400*R**1.3+250)/5200))); pos.push(x,h-30*(1-smooth(2700,3300,r))-260*smooth(52000,61000,r),z); if (i<A&&j<B) { const p=j*(A+1)+i; idx.push(p,p+1,p+A+1,p+1,p+A+2,p+A+1); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function mountains(root,u,hold,A=248,B=104) {
  const m=new THREE.Mesh(A===248&&B===104?valleyStock().range:alps[A]??=whole(range(A,B)),new THREE.ShaderMaterial({ side:THREE.DoubleSide,transparent:true,uniforms:{ ...u,hold },vertexShader:`varying vec3 vM, vN; ${AIR} void main(){ vM=position; vN=normal; vec3 p=position; p.y-=dot(p.xz,p.xz)/12742000.; gl_Position=projectionMatrix*viewMatrix*vec4(p*unit+vec3(0.,origin.y,0.),1.); }`,fragmentShader:`varying vec3 vM, vN; ${AIR}
    uniform vec3 hold; ${SEA} float slab(vec2 p){ return texture2D(grain,p).r*.6+texture2D(grain,p*2.9+.3).r*.4; }
    void main(){ if (vM.y<-8.) discard; vec3 cam=vec3(cameraPosition.x,cameraPosition.y-origin.y,cameraPosition.z)/unit, v=vM-cam, n=normalize(vN); if (n.y<0.) n=-n; float t=length(v), px=length(fwidth(vM.xz)); vec2 p=vM.xz+vM.y*vec2(.35,.21);
      float e=26., h0=slab(p/1500.), sharp=smoothstep(150.,30.,px); vec2 g=vec2(slab((p+vec2(e,0.))/1500.)-h0,slab((p+vec2(0.,e))/1500.)-h0); float rocky=smoothstep(300.,1500.,vM.y); n=normalize(n-vec3(g.x,0.,g.y)*rocky*9.*sharp); vec4 a=texture2D(grain,vM.xz/5200.), b=texture2D(grain,p/620.);
      float slope=1.-n.y; vec3 grass=mix(hex(104.,136.,66.),hex(150.,160.,88.),a.g), woods=mix(hex(36.,60.,38.),hex(62.,86.,50.),b.r), rock=mix(hex(112.,106.,104.),hex(160.,150.,140.),b.r*.7+.3*fract(vM.y/170.+a.r*2.)); vec3 c=mix(grass,woods,smoothstep(.46,.54,a.r*.7+.3*b.g+.10*slope)*smoothstep(1900.,1500.,vM.y+300.*(a.g-.5)));
      c=mix(c,rock,max(smoothstep(.24,.40,slope+.24*(b.r-.5)),smoothstep(1700.,2300.,vM.y+700.*(a.r-.5)))); float snow=smoothstep(1650.,2350.,vM.y+900.*(a.r-.5)+420.*(b.g-.5)-1500.*max(0.,slope-.34)); snow*=smoothstep(.52,.36,slope+.30*(b.r-.5)); c=mix(c,hex(244.,249.,255.),snow);
      float s=max(dot(n,SUN),0.); c*=hex(168.,196.,238.)*(.40+.26*n.y)+hex(255.,236.,204.)*s*1.12;
      float over=smoothstep(2700.,4200.,cam.y); if (over>0.) { vec4 s2=sea(vM.xz); c=mix(c,vec3(.80,.87,.95),smoothstep(s2.x+170.,s2.x-60.,vM.y)*s2.y*over*smoothstep(5.6e4,3.4e4,length(vM.xz))); }
      gl_FragColor=vec4(misty(c,v*.50,max(cam.y,0.)),smoothstep(6.0e4,4.2e4,length(vM.xz)));
      #include <colorspace_fragment>
    }` })); m.renderOrder=-1; root.add(m); return real(sectors(m,slicesOf(36,1.6),400),u,V(0,1,0));
}
