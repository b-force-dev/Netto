// Een aangebeten chocoladereep met karamel en nougat, een kruimel ervan, de mier die hem draagt, en Mars als bonbon.
// De reep is één lang en ligt langs x, met de hap aan de kant van +x. De onderkant ligt op nul.
import * as THREE from 'three';
import { join, noise, orb, wire } from '../clay.js';
import { V, rnd, clamp } from '../worlds.js';
import { smooth } from './diorama.js';
import { HEX, grit, shadows } from './optics.js';

const tau=Math.PI*2, WIDE=.150, HIGH=.215;
export const BAR={ wide:WIDE*2,high:HIGH };
// Waar de tanden ophielden: hol in het midden, met een schulprand, en onderaan steekt de reep verder uit.
const bite=(y,z)=>.335-.075*Math.cos(clamp(z/.16,-1,1)*1.35)+.045*(1-y/HIGH)+.016*Math.abs(Math.sin(z*25+.5))+.012*(noise(y*26,z*26,3)-.5);
const outline=v=>{ const c=Math.cos(v), s=Math.sin(v), z=WIDE*Math.sign(c)*Math.abs(c)**.52, y=HIGH/2+HIGH/2*Math.sign(s)*Math.abs(s)**.56; return [y,z]; };
// Zo ver druipt de karamel over de nougat; dezelfde lijn staat in het materiaal.
const DRIPS=[[-.105,.020,.30],[-.045,.013,.16],[.030,.026,1.05],[.098,.015,.42]], split=z=>.60*HIGH-HIGH*DRIPS.reduce((s,[a,w,d])=>Math.max(s,d*Math.exp(-(((z-a)/w)**2))),0);

export function bar() {
  const N=68, M=72, pos=[], code=[], ring=[], idx=[], add=(x,y,z,k,r)=>{ pos.push(x,y,z); code.push(k); ring.push(r); };
  // De buitenkant: golven in de chocolade, een voetje onderaan, en een rond uiteinde.
  for (let i=0; i<=M; i++) { const u=i/M, e=u<.16?.16*(u/.16)**1.9*.55:.088+(u-.16)/.84*.912; for (let j=0; j<=N; j++) { let [y,z]=outline(j/N*tau); const x=-.5+(bite(y,z)+.5)*e, t=clamp((x+.5)/.075), q=(1-(1-t)**2.5)**(1/2.5), top=smooth(.55,.95,y/HIGH), wave=Math.sin(x*41+3.2*Math.sin(z*15)+.6); z*=(1+.10*Math.exp(-y/.016))*mix(.62,1,q); y=y*mix(.45,1,q)+top*q*(.013*wave*Math.abs(wave)**.2+.010*Math.cos(z/WIDE*1.5))+(y>.02?.003*(noise(x*22,y*22,z*22)-.5):0); add(x-(1-q)*0,Math.max(0,y),z,1,1); if (i<M&&j<N) { const a=i*(N+1)+j, b=a+N+1; idx.push(a,b,a+1,b,b+1,a+1); } } }
  // De punt van het uiteinde dicht.
  const tip=pos.length/3; add(-.507,HIGH*.22,0,1,1); for (let j=0; j<N; j++) idx.push(tip,j,j+1);
  // Het beten vlak: dunne chocolade rondom, karamel boven, nougat onder.
  const R=[1,.972,.940,.905,.86,.78,.68,.56,.43,.30,.16], from=pos.length/3; R.forEach((r,i)=>{ for (let j=0; j<=N; j++) { let [y,z]=outline(j/N*tau); const z1=z*(1+.10*Math.exp(-y/.016)), top=smooth(.55,.95,y/HIGH); const x0=bite(y,z), wave=Math.sin(x0*41+3.2*Math.sin(z*15)+.6); y=(y+top*(.013*wave*Math.abs(wave)**.2+.010*Math.cos(z/WIDE*1.5))-HIGH/2)*r+HIGH/2; z=z1*r; const c=smooth(.035,-.012,split(z)-y)*smooth(.93,.88,r), porous=.007*(noise(y*60,z*60,8)-.5)+.010*(noise(y*24,z*24,5)-.5); add(bite(y,z)+(r<.93?.004:0)-(r<.91&&r>.6?.004:0)+.017*c+(1-c)*porous*smooth(1,.9,r),Math.max(.0008,y),z,2,r); if (i<R.length-1&&j<N) { const a=from+i*(N+1)+j, b=a+N+1; idx.push(a,b,a+1,b,b+1,a+1); } } });
  const mid=pos.length/3; add(bite(HIGH/2,0)+.006,HIGH/2,0,2,0); for (let j=0; j<N; j++) { const a=from+(R.length-1)*(N+1)+j; idx.push(a,mid,a+1); }
  // Een plasje karamel waar de dikste druppel de tafel raakt.
  const P=pos.length/3, x0=bite(0,.03)+.035; add(x0,.017,.036,3,0); for (let i=1; i<=5; i++) for (let j=0; j<=26; j++) { const a=j/26*tau, k=i/5, r=k*(.052+.012*Math.sin(a*3+1)+.008*Math.sin(a*5)); add(x0-.006+Math.cos(a)*r*1.15,Math.max(0,.017*Math.sqrt(Math.max(0,1-k*k))),.036+Math.sin(a)*r,3,0); if (i===1&&j<26) idx.push(P,P+1+j+1,P+1+j); if (i<5&&j<26) { const p=P+1+(i-1)*27+j, q=p+27; idx.push(p,p+1,q,q,p+1,q+1); } }
  return skin(pos,code,ring,idx);
}
const mix=(a,b,k)=>a+(b-a)*k;
function skin(pos,code,ring,idx) { const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('aKind',new THREE.Float32BufferAttribute(code,1)); g.setAttribute('aRing',new THREE.Float32BufferAttribute(ring,1)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// Een kruimel: hoekig brokje met chocolade aan één kant.
export function crumb() {
  const g=new THREE.SphereGeometry(.5,34,22), P=g.attributes.position, pos=[], code=[], ring=[]; for (let i=0; i<P.count; i++) { const p=V().fromBufferAttribute(P,i), a=noise(p.x*3+4,p.y*3,p.z*3), b=noise(p.x*8,p.y*8+3,p.z*8), m=Math.max(Math.abs(p.x),Math.abs(p.y)*1.15,Math.abs(p.z)); p.multiplyScalar((.74+.26*(.5/Math.max(m,.25)-.6))*(.82+.34*a+.12*b)); pos.push(p.x*1.15,p.y*.86,p.z*.95); code.push(4); ring.push(0); } return skin(pos,code,ring,Array.from(g.index.array));
}

// Een afgebroken brok chocolade: geen vaste maat, dus je ziet er niet aan hoe groot de reep ernaast is.
export function chunk() {
  const g=new THREE.BoxGeometry(1,.56,.82,7,4,6), P=g.attributes.position, pos=[], n=P.count; for (let i=0; i<n; i++) { const p=V().fromBufferAttribute(P,i), cut=Math.max(0,p.x*.8+p.z*.9-.48), a=noise(p.x*2.4+6,p.y*2.4,p.z*2.4), b=noise(p.x*7,p.y*7+3,p.z*7); p.x-=cut*.7; p.z-=cut*.8; const k=.80+.30*a+.07*b-.16*Math.hypot(p.x,p.y*1.3,p.z)**2; pos.push(p.x*k,p.y*k,p.z*k); } return skin(pos,new Array(n).fill(1),new Array(n).fill(1),Array.from(g.index.array));
}
// Een wikkel zonder merk. torn: alleen het achterste stuk, met een gescheurde rand waar de reep uit komt; anders de hele reep ingepakt.
export function wrapper(torn) {
  const N=56, M=96, pos=[], clr=[], idx=[], red=new THREE.Color('#c4283a').toArray(), cream=new THREE.Color('#fff0d2').toArray(), gold=new THREE.Color('#eab54e').toArray();
  for (let i=0; i<=M; i++) for (let j=0; j<=N; j++) { const a=j/N*tau, jag=torn?.055*Math.abs(((a*3.5)%1+1)%1-.5)*2+.03*noise(Math.cos(a)*3,Math.sin(a)*3,1):0, x0=-.62, x1=torn?-.03+jag:.62, u=i/M, x=x0+(x1-x0)*u, end=torn?smooth(-.50,-.575,x):smooth(.50,.575,Math.abs(x)), near=torn?smooth(-.36,-.52,x):smooth(.36,.52,Math.abs(x)), flare=torn?smooth(-.13,-.01,x):0; let [y,z]=outline(a);
    const fold=(noise(x*9,Math.cos(a)*2.2,Math.sin(a)*2.2+4)-.5)*.022+near*(1-end)*.012*Math.sin(a*11+x*20); y=(y-HIGH*.44)*(1.10+fold*5+flare*.20)*mix(1,.035,end)+HIGH*.48; z=z*(1.10+fold*4+flare*.16)*mix(1,1.22,end); y+=end*.006*Math.sin(x*520); pos.push(x,Math.max(.002+.001*Math.abs(z),y),z);
    const band=Math.abs(x+.10+z*.35)<.075||Math.abs(x+.10+z*.35)>.095&&Math.abs(x+.10+z*.35)<.107, c=end>.55?gold:band&&!torn?cream:Math.abs(x+.34+z*.3)<.035&&torn?cream:red; clr.push(...c); if (i<M&&j<N) { const p=i*(N+1)+j, q=p+N+1; idx.push(p,q,p+1,q,q+1,p+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------- chocolade, karamel en nougat ----------
   Licht van een groot raam spiegelt in alles wat glimt. */
export const SHEEN=`${HEX} uniform sampler2D uGrit; uniform float uOut;
  vec3 pane(vec3 r){ vec3 f=normalize(vec3(-.50,.62,.60)), a=normalize(cross(vec3(0.,1.,0.),f)), b=cross(f,a); float d=dot(r,f); vec2 q=vec2(dot(r,a),dot(r,b))/max(.05,d); float w=step(0.,d)*smoothstep(.52,.44,abs(q.x))*smoothstep(.62,.54,abs(q.y))*smoothstep(.02,.05,abs(q.x))*smoothstep(.02,.05,abs(q.y+.12)); vec3 h=normalize(vec3(-.71,.58,-.34)), ha=normalize(cross(vec3(0.,1.,0.),h)), hb=cross(h,ha); vec2 hq=vec2(dot(r,ha),dot(r,hb)); w+=1.5*step(0.,dot(r,h))*smoothstep(.40,.30,abs(hq.x))*smoothstep(.15,.10,abs(hq.y))*smoothstep(.012,.03,abs(hq.x+.06)); return mix(vec3(1.,.98,.94)*w*1.5,hex(255.,246.,226.)*3.*smoothstep(.95,.985,d),uOut)+mix(hex(168.,190.,196.)*.35,hex(150.,196.,240.)*.75,uOut)*smoothstep(-.1,.9,r.y); }
  vec3 cocoa(float t){ return mix(hex(74.,34.,16.),hex(136.,76.,40.),t); }
  vec3 toffee(float t){ return mix(hex(176.,82.,10.),hex(250.,170.,44.),t); }`;
export function treat(u) {
  const m=new THREE.MeshStandardMaterial({ roughness:.62 }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u);
    s.vertexShader='attribute float aKind, aRing; varying float vK, vR; varying vec3 vL, vW;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vK=aKind; vR=aRing; vL=position;
      #ifdef USE_INSTANCING
      vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      #else
      vW=(modelMatrix*vec4(position,1.)).xyz;
      #endif`);
    s.fragmentShader=`varying float vK, vR; varying vec3 vL, vW; ${SHEEN}
      float drip(float z,vec3 d){ return d.z*exp(-pow((z-d.x)/d.y,2.)); }\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float gl=0.; vec3 base; vec3 g1=texture2D(uGrit,vL.zy*1.7+vL.x).rgb, g2=texture2D(uGrit,vL.zy*7.+vL.x*3.).rga; vec3 soft=vec3(0.);
      if(vK<1.5){ vec2 q=vec2(vL.x+vL.z*.6,vL.y+vL.z*.8); base=cocoa(.56+.45*(texture2D(uGrit,q*1.1).r-.5)+.16*(texture2D(uGrit,q*6.).a-.5)); gl=1.; soft=base*.10; }
      else {
        float cut=${(.60*HIGH).toFixed(4)}-${HIGH.toFixed(4)}*max(max(${DRIPS.slice(0,2).map(d=>`drip(vL.z,vec3(${d.map(v=>v.toFixed(3)).join(',')}))`).join(',')}),max(${DRIPS.slice(2).map(d=>`drip(vL.z,vec3(${d.map(v=>v.toFixed(3)).join(',')}))`).join(',')})), over=smoothstep(-.004,.004,vL.y-cut), shell=smoothstep(.915,.925,vR+.012*(g1.r-.5));
        if(vK>2.5) over=1.; if(vK>2.5) shell=0.;
        if(vK>3.5){ over=smoothstep(.05,.07,vL.y+.12*(g1.r-.5)); shell=smoothstep(.20,.215,vL.y+.10*(g1.g-.5)+.10*vL.x); }
        float hole=smoothstep(.60,.72,g2.r)*.55+smoothstep(.62,.72,g1.g)*.25; vec3 nougat=mix(hex(236.,206.,158.),hex(196.,146.,92.),hole+.35*(g2.b-.5));
        base=mix(nougat,toffee(.42+.6*(g1.r-.5)+.25*smoothstep(.0,.05,vL.y-cut)),over); gl=mix(0.,2.,over); base=mix(base,cocoa(.62),shell); gl=mix(gl,.6,shell); soft=toffee(.75)*over*(1.-shell)*.30+nougat*(1.-over)*(1.-shell)*.30;
      }
      diffuseColor.rgb=base;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gl>1.?.26:gl>.4?.40:.85;')
      .replace('#include <normal_fragment_maps>',`if(gl>1.2){ vec2 w=texture2D(uGrit,vL.zy*2.3).rg-.5; normal=normalize(normal+vec3(w,0.)*.22); }`)
      .replace('#include <emissivemap_fragment>',`vec3 nw=inverseTransformDirection(normal,viewMatrix), eye=normalize(vW-cameraPosition), rr=reflect(eye,nw); float fr=pow(1.-max(0.,-dot(eye,nw)),4.); totalEmissiveRadiance+=soft+pane(rr)*(gl>1.2?.30+.6*fr:gl>.4?.105+.50*fr:.02);`); };
  m.customProgramCacheKey=()=>'reep'; shadows(m); return m;
}

/* ---------- de mier ---------- één lang, neus naar +x, poten op nul. */
export function ant() {
  const L=[], C='#3a1712', D='#200b0a', b=(x,y,z,a,q,c,col=C,rot)=>L.push([orb(x,y,z,a,q,c,rot,14),col,{ gloss:.9 }]); b(-.36,.27,0,.20,.135,.14,D,[0,0,-.25]); b(-.14,.27,0,.05,.05,.045); b(.02,.29,0,.13,.085,.075,C,[0,0,.15]); b(.26,.39,0,.115,.10,.105,C,[0,0,.4]); for (const s of [-1,1]) { b(.30,.43,s*.082,.026,.032,.02,'#0b0608'); L.push([wire([[.33,.44,s*.04],[.44,.58,s*.09],[.62,.55,s*.13]],.010,5,8),C,{ gloss:.6 }]); L.push([wire([[.34,.37,s*.045],[.42,.40,s*.055],[.45,.46,s*.018]],.017,5,6),D,{ gloss:.8 }]); [[.08,.30,.42],[.02,0,.46],[-.05,-.34,.44]].forEach(([x,t,r])=>L.push([wire([[x,.27,s*.05],[x+t*.4,.42,s*r*.48],[x+t*.9,.16,s*r*.86],[x+t*1.15,.012,s*r]],.016,5,9),C,{ gloss:.7 }])); } return join(L);
}

/* ---------- Mars als bonbon ---------- */
const BITE=V(.62,.42,.66).normalize(), DEEP=.60;
export function bonbon(root,u) {
  const g=new THREE.Group(); root.add(g); const v={ ...u,uCoat:{ value:1 },uTime:{ value:0 },uBite:{ value:BITE } }, geo=new THREE.SphereGeometry(1,230,150), P=geo.attributes.position, d=V(), c=BITE.clone().multiplyScalar(1.12); for (let i=0; i<P.count; i++) { d.fromBufferAttribute(P,i).normalize(); const b=d.dot(c), ang=Math.atan2(d.y-c.y,d.x-c.x), r=DEEP*(1+.035*smooth(.98,.88,d.dot(BITE))*Math.abs(Math.sin(ang*5.5))+.03*(noise(d.x*9,d.y*9,d.z*9)-.5)), q=b*b-c.lengthSq()+r*r; let k=1+.006*(noise(d.x*5,d.y*5,d.z*5)-.5); if (q>0&&b>0) k=Math.min(k,b-Math.sqrt(q)); P.setXYZ(i,d.x*k,d.y*k,d.z*k); } geo.computeVertexNormals(); const Nn=geo.attributes.normal; for (let j=0; j<=150; j++) { const a=j*231, b=a+230; Nn.setXYZ(b,Nn.getX(a),Nn.getY(a),Nn.getZ(a)); }
  const ball=new THREE.Mesh(geo,new THREE.ShaderMaterial({ uniforms:v,vertexShader:'varying vec3 vL, vN, vW; void main(){ vL=position; vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',fragmentShader:`varying vec3 vL, vN, vW; uniform float uCoat, uTime; uniform vec3 uBite; ${SHEEN}
    vec3 gr(vec3 p,float s){ vec3 w=pow(abs(normalize(p)),vec3(4.)); w/=w.x+w.y+w.z; return texture2D(uGrit,p.yz*s).rga*w.x+texture2D(uGrit,p.xz*s+.3).rga*w.y+texture2D(uGrit,p.xy*s+.6).rga*w.z; }
    void main(){ float r=length(vL); vec3 p=vL/r, n=normalize(vN), eye=normalize(vW-cameraPosition), a=gr(p,.55), b=gr(p,1.9), f=gr(p,6.), sun=normalize(vec3(-.52,.50,.69)); float in1=smoothstep(.985,.965,r), wave=sin(p.y*30.+5.*sin(p.x*3.+a.r*4.)+a.g*7.), gl=1.;
      vec3 rust0=mix(hex(176.,74.,36.),hex(222.,132.,78.),f.r); vec3 c=cocoa(.50+.35*(a.r-.5)+.10*wave); float crack=abs(p.y+.10+.10*sin(p.x*5.+1.)+.16*(a.g-.5)), canyon=smoothstep(.040,.022,crack)*smoothstep(.95,.35,abs(p.x+.25)); c=mix(c,rust0,.42*smoothstep(.44,.62,a.g*.6+b.r*.4)); c=mix(c,toffee(.7),canyon); gl=mix(1.,2.,canyon); float cap=smoothstep(.86,.90,abs(p.y)+.10*(b.r-.5)+.05*(f.r-.5)); c=mix(c,hex(255.,244.,224.),cap); gl*=1.-.8*cap;
      vec3 rust=mix(hex(196.,92.,48.),hex(232.,150.,96.),smoothstep(.35,.65,a.r*.6+b.g*.4)); rust=mix(rust,hex(120.,58.,44.),smoothstep(.55,.70,a.g)*.7); rust*=.8+.4*f.r; float edge=dot(p,uBite)+.30*(a.r-.5)+.16*(b.r-.5), coat=smoothstep(-.012,.012,edge-mix(1.02,-1.25,uCoat)); c=mix(rust,c,coat); gl*=coat;
      n=normalize(n+p*0.+(vec3(b.r,b.g,f.r)-.5)*mix(.10,.05,coat)+p*0.); if(in1<.5) n=normalize(n+cross(p,vec3(0.,1.,0.))*0.+vec3(0.,cos(p.y*30.+5.*sin(p.x*3.+a.r*4.)+a.g*7.),0.)*.16*coat*(1.-cap)*(1.-canyon));
      float lay=r+.018*sin(p.x*13.+p.z*11.)+.02*(b.r-.5), drip=.10*pow(.5+.5*sin(atan(p.x,p.z)*9.),4.); vec3 no=mix(hex(238.,208.,160.),hex(190.,138.,86.),smoothstep(.56,.70,f.r)*.6+smoothstep(.6,.72,b.g)*.3), ins=mix(no,toffee(.55+.5*(b.r-.5)),smoothstep(.775-drip,.785-drip,lay)); float ig=2.*smoothstep(.775-drip,.785-drip,lay); ins=mix(ins,cocoa(.6),smoothstep(.925,.935,lay)); ig=mix(ig,.7,smoothstep(.925,.935,lay)); c=mix(c,ins,in1); gl=mix(gl,ig,in1);
      float l=dot(n,sun), day=smoothstep(-.25,.75,l), hole=in1*smoothstep(.4,.9,1.-r)*.35; vec3 o=c*(hex(255.,240.,218.)*1.22*day+hex(96.,80.,150.)*.34)*(1.-hole); vec3 rr=reflect(eye,n); float fr=pow(1.-max(0.,-dot(eye,n)),4.); float w=smoothstep(.90,.97,dot(rr,sun)), wide=pow(max(0.,dot(rr,sun)),8.); o+=hex(255.,244.,226.)*(w*.55+wide*.22)*gl*(1.-.4*in1); o+=toffee(.8)*.22*step(1.2,gl)*day; o+=mix(hex(110.,90.,200.),hex(255.,190.,140.),day)*fr*.40*(1.-in1)*smoothstep(.80,.68,dot(p,uBite)); gl_FragColor=vec4(o,1.);
      #include <colorspace_fragment>
    }` })); g.add(ball);
  // Karamelslierten uit de hap, met losse druppels, en twee maantjes van chocolade.
  const syrup=[], turn=new THREE.Quaternion().setFromUnitVectors(V(0,0,1),BITE), at=(x,y,z)=>{ const p=V(x,y,z).applyQuaternion(turn); return p.toArray(); }; for (const [a,k,s] of [[.7,1.20,.013],[2.5,1.10,.010],[4.3,1.26,.015],[5.3,1.08,.009]]) { const x=Math.cos(a)*.40, y=Math.sin(a)*.40; const w=wire([at(x,y,.72),at(x*.80+.05,y*.84,.88),at(x*.86-.04,y*.80+.03,(.88+k)/2),at(x*.9,y*.9,k)],s,8,14), W=w.attributes.position, tip=V(...at(x*.9,y*.9,k)), p0=[]; for (let i=0; i<W.count; i++) p0.push(V().fromBufferAttribute(W,i)); for (let i=0; i<W.count; i++) { const q=Math.floor(i/9)/14, j=Math.floor(i/9)*9, mid=V(); for (let e=0; e<8; e++) mid.add(p0[j+e]); mid.multiplyScalar(1/8); const p=p0[i].clone().sub(mid), m=.55+2.6*(1-q)**4; W.setXYZ(i,mid.x+p.x*m,mid.y+p.y*m,mid.z+p.z*m); } syrup.push([w]); const e=tip.clone().addScaledVector(BITE,.02); syrup.push([orb(e.x,e.y,e.z,s*2.4,s*2.4,s*2.4,[0,0,0],12)]); const f=tip.clone().addScaledVector(BITE,.16+.05*rnd(a)); syrup.push([orb(f.x,f.y,f.z,s*3.2,s*3.2,s*3.2,[0,0,0],12)]); }
  const drops=new THREE.Mesh(join(syrup.map(([q])=>[q,'#fff'])),new THREE.ShaderMaterial({ uniforms:v,vertexShader:'varying vec3 vN, vW; void main(){ vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',fragmentShader:`varying vec3 vN, vW; ${SHEEN} void main(){ vec3 n=normalize(vN), e=normalize(vW-cameraPosition), r=reflect(e,n), s=normalize(vec3(-.52,.50,.69)); float d=smoothstep(-.6,.8,dot(n,s)); gl_FragColor=vec4(toffee(.25+.6*d)*(.45+.75*d)+vec3(1.,.95,.85)*smoothstep(.90,.96,dot(r,s))*.9,1.);\n#include <colorspace_fragment>\n}` })); g.add(drops);
  const moonMat=new THREE.ShaderMaterial({ uniforms:v,vertexShader:'varying vec3 vL, vN, vW; void main(){ vL=position; vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',fragmentShader:`varying vec3 vL, vN, vW; ${SHEEN} void main(){ vec3 n=normalize(vN), e=normalize(vW-cameraPosition), r=reflect(e,n), s=normalize(vec3(-.52,.50,.69)); float d=smoothstep(-.2,.8,dot(n,s)), sw=sin(vL.x*9.+vL.y*14.); gl_FragColor=vec4(mix(cocoa(.35),hex(244.,222.,186.),smoothstep(.75,.85,sw))*(.16+1.1*d)+vec3(1.,.95,.88)*(smoothstep(.90,.97,dot(r,s))*.4+pow(max(0.,dot(r,s)),7.)*.15),1.);\n#include <colorspace_fragment>\n}` });
  const moons=[[-1.52,.70,.15,.13],[1.55,-.62,-.2,.095]].map(([x,y,z,s],i)=>{ const q=new THREE.SphereGeometry(1,28,20), Q=q.attributes.position; for (let j=0; j<Q.count; j++) { const p=V().fromBufferAttribute(Q,j); p.multiplyScalar(.9+.28*noise(p.x*1.6+i*7,p.y*1.6,p.z*1.6)); Q.setXYZ(j,p.x*1.15,p.y*.92,p.z); } q.computeVertexNormals(); const m=new THREE.Mesh(q,moonMat); m.scale.setScalar(s); m.position.set(x,y,z); g.add(m); return m; });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),new THREE.ShaderMaterial({ side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:v,vertexShader:'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',fragmentShader:`varying vec3 d; uniform float uTime; ${SHEEN} void main(){ vec3 q=normalize(d); vec3 c=mix(hex(30.,20.,44.),hex(14.,22.,58.),smoothstep(-.5,.6,q.y)); c+=hex(190.,96.,60.)*.30*pow(max(0.,dot(q,normalize(vec3(-.7,.1,-.7)))),4.); c+=hex(60.,120.,150.)*.30*pow(max(0.,dot(q,normalize(vec3(.8,-.1,-.6)))),4.); vec3 g=floor(q*80.); float k=fract(sin(dot(g,vec3(12.98,78.23,37.7)))*43758.5); c+=step(.9955,k)*smoothstep(.32,.0,length(fract(q*80.)-.5))*vec3(1.,.93,.82)*(.7+.3*sin(uTime+k*900.)); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); sky.frustumCulled=false; sky.renderOrder=-10; g.add(sky);
  return { group:g,show(coat,t) { v.uCoat.value=coat; v.uTime.value=t; const a=.10*Math.sin(t*.13); ball.rotation.y=drops.rotation.y=a; drops.visible=true; moons.forEach((m,i)=>{ m.rotation.set(t*.05,t*.09+i,0); m.position.y=(i?-.62:.70)+.04*Math.sin(t*.3+i*2); }); } };
}
