/* De vlakte onder een onweerslucht: wolkendek dat om de slurf draait, tarwe, een boerderij en de kluit grond waar alles op staat.
   Alles in meters. Het erf ligt rond (0,0), de slurf staat erachter. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { Clay, join, orb, noise, wire } from '../clay.js';
import { baking, shine, loft } from '../craft.js';
import { matte } from '../studio.js';
import { tau } from './kit.js';
import { grain } from './grain.js';
import { portions } from './portions.js';
import { whole } from '../slow.js';

export const AXIS=[-5,-47], CEIL=58, SUN=V(-.74,.36,.57).normalize();
export const rim=a=>26+1.2*Math.sin(3*a+1)+.8*Math.sin(7*a+2)+.45*Math.sin(13*a);

export const weather=()=>({ time:{ value:0 },turn:{ value:0 },gust:{ value:0 },swirl:{ value:0 },dim:{ value:0 },tex:{ value:grain() } });

/* Lucht en verte lossen in dezelfde kleur op: links bleekgoud, rechts leisteen. */
export const GLSL=`uniform float time,turn,gust,swirl,dim; uniform sampler2D tex;
  vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
  vec3 haze(vec3 d){ float s=clamp(dot(normalize(d.xz+1e-5),vec2(-.62,-.78))*.5+.5,0.,1.); return mix(hex(92.,106.,130.),hex(226.,176.,112.),s*s*s*.85)*(1.-.38*dim); }`;
const DUST='{ vec3 way=vWorld-cameraPosition; float far=length(way); col=mix(col,haze(way),.93*(1.-exp(-pow(max(0.,far-55.)/330.,1.1)))); }';
// Zet nevel en wolkenschaduw op een gewoon materiaal. Buiten de lichtbundel is het land donkerder.
export function dusty(m,u,{ vertex='',head='',colour='',rest=false,plain=false }={}) {
  const base=m.onBeforeCompile, key=m.customProgramCacheKey();
  m.onBeforeCompile=(s,r)=>{ base?.(s,r); Object.assign(s.uniforms,u);
    s.vertexShader=`varying vec3 vWorld,vRest; uniform float time,turn,gust; ${head}\n`+s.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>\nvRest=position; ${vertex}`)
      .replace('#include <project_vertex>',`#include <project_vertex>
        { vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          q=instanceMatrix*q;
        #endif
        vWorld=(modelMatrix*q).xyz; }`);
    if (plain) s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','normal=normalize(vNormal);');
    s.fragmentShader=`varying vec3 vWorld,vRest; ${GLSL}\n`+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>\n${colour}`)
      .replace('#include <opaque_fragment>',`{ vec3 col=outgoingLight; vec2 e=(${rest?'vRest':'vWorld'}.xz-vec2(-3.,1.))/vec2(47.,31.); col*=mix(.34,1.,smoothstep(1.3,.5,length(e)))*(1.-.22*dim); ${DUST} outgoingLight=col; }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>['vlakte',key,vertex,colour,plain].join('|');
  return m;
}

/* ---------- lucht ---------- */
export function heaven(root,u) {
  const m=new THREE.ShaderMaterial({ side:THREE.BackSide,depthWrite:false,uniforms:u,
    vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 dir; ${GLSL}
      void main(){
        vec3 d=normalize(dir), c=haze(d); float h=max(d.y,0.), left=clamp(dot(normalize(d.xz+1e-5),vec2(-.62,-.78))*.5+.5,0.,1.);
        c=mix(c,mix(hex(150.,156.,164.),hex(255.,214.,146.),left*left),smoothstep(.0,.03,h)*smoothstep(.15,.05,h)*(1.-.35*dim)); c=mix(c,hex(70.,82.,108.),smoothstep(.06,.2,h)*.7);
        // Verre regen onder de wolken.
        float a=atan(d.x,-d.z), rain=texture2D(tex,vec2(a*.8+h*.35,.31)).r*.65+texture2D(tex,vec2(a*2.7+h*1.1,.77)).r*.35;
        c=mix(c,hex(88.,100.,124.)*(1.-.3*dim),smoothstep(.42,.72,rain)*smoothstep(-.02,.05,h)*.72);
        if (d.y>.002) {
          float k=(${CEIL.toFixed(1)}-cameraPosition.y)/(d.y+.012); vec2 P=cameraPosition.xz+d.xz*k-vec2(${AXIS[0]}.,${AXIS[1]}.);
          // Dichter bij de slurf draait het dek sneller en trekken de wolken tot banen uit.
          float r=length(P), w=(1.5+3.2*swirl)*exp(-r/95.)+turn*.05, s=sin(w), o=cos(w); vec2 S=mat2(o,-s,s,o)*P; float q=atan(S.y,S.x)/6.2832;
          vec2 dx=dFdx(P), dy=dFdy(P);
          float A=textureGrad(tex,S/210.+time*.0008,dx/210.,dy/210.).r, B=textureGrad(tex,S/74.+.3,dx/74.,dy/74.).g, C=textureGrad(tex,S/23.+.6,dx/23.,dy/23.).r;
          float ring=texture2D(tex,vec2(q*2.+r*.012,r*.021)).r, b=A*.52+(1.-B)*.26+C*.14+.08; b=mix(b,b*.55+ring*.5,(.35+.5*swirl)*exp(-r/80.));
          vec3 cloud=mix(hex(24.,30.,50.),hex(112.,124.,148.),smoothstep(.34,.72,b));
          cloud=mix(cloud,hex(66.,96.,98.),.30*exp(-r/120.));                                  // groenige onweersgloed
          cloud+=hex(255.,176.,104.)*.20*left*left*smoothstep(.42,.74,b)*exp(-abs(k-330.)/330.);   // de zon strijkt langs de onderkant
          cloud*=mix(1.,.55,exp(-r*r/(900.+2200.*swirl)))*(1.-.24*dim);
          c=mix(c,cloud,exp(-pow(k/760.,1.9)));
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
      }` });
  m.onBeforeCompile=(_,r)=>{ if (r?.shadowMap) { r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; } };
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),m); dome.frustumCulled=false; dome.renderOrder=3; root.add(dome); return dome;
}
/* De ene lichtbundel: een zachte strook uit een gat in de wolken naar het erf. */
export function shaft(root,u) {
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1).translate(0,.5,0),new THREE.ShaderMaterial({ uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:'varying vec2 at; void main(){ at=vec2(position.x*2.,position.y); vec3 p=vec3(position.x*mix(46.,15.,position.y)-position.y*58.,position.y*66.-1.,-24.); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader:`varying vec2 at; ${GLSL} void main(){ float e=1.-at.x*at.x, r=texture2D(tex,vec2(at.x*.32+.1,.5+time*.002)).r; float a=e*e*(.35+.9*smoothstep(.3,.7,r))*smoothstep(0.,.25,at.y)*smoothstep(1.,.72,at.y); gl_FragColor=vec4(hex(255.,206.,130.)*a*.19*(1.-.7*dim),1.);
      #include <colorspace_fragment>
    }` }));
  m.frustumCulled=false; m.renderOrder=6; root.add(m); return m;
}

/* ---------- land ---------- */
const SOIL=`{ vec2 w=vRest.xz; float far=length(vWorld-cameraPosition), fine=clamp(1.4-far/70.,0.,1.);
  float A=texture2D(tex,w/61.).r, B=texture2D(tex,w/9.3).r, C=texture2D(tex,w/1.9).b; vec2 cell=floor((w+vec2(40.,-30.))/vec2(130.,95.)); float id=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453), home=1.-smoothstep(42.,66.,length(w)+(A-.5)*20.);
  vec3 field=mix(hex(188.,132.,54.),hex(244.,198.,104.),A*.6+B*.5); field=mix(field,id<.35?hex(126.,132.,66.):id<.6?hex(134.,96.,66.):field,(1.-home)*.7);
  field*=mix(1.,.86+.28*C,fine)*(.93+.12*sin(w.x*(id>.5?1.7:.9)+w.y*.2)*(1.-home));
  float path=abs(w.x-1.5-2.4*sin(w.y*.07))-1.7, yard=length((w-vec2(0.,1.5))/vec2(19.5,9.5))*9.-9.; float bare=min(w.y>4.?path:9.,yard)+(B-.5)*3.+(C-.5)*.8;
  vec3 dirt=mix(hex(150.,106.,68.),hex(212.,168.,116.),B*.7+C*.4); dirt*=1.-.22*smoothstep(.5,.2,abs(abs(w.x-1.5-2.4*sin(w.y*.07))-.75))*step(4.,w.y);
  diffuseColor.rgb=mix(dirt,field,smoothstep(-.5,.9,bare)); }`;
const lambert=o=>new THREE.MeshLambertMaterial(o);
export function* land(root,clod,u) {
  const hole=dusty(lambert({ side:THREE.FrontSide }),u,{ colour:`{ float a=atan(vRest.x,vRest.z); if (length(vRest.xz)<25.75+1.2*sin(3.*a+1.)+.8*sin(7.*a+2.)+.45*sin(13.*a)) discard; }`+SOIL });
  const plain=new THREE.Mesh(new THREE.PlaneGeometry(2400,1800,24,18).rotateX(-Math.PI/2),hole); plain.receiveShadow=true; root.add(plain);
  yield;
  // De kluit: bovenkant met erf, onderkant van aarde, klei en steen.
  const N=150, disc=(rows,point,tint)=>{ const p=[],c=[],i=[],k=new THREE.Color(); for (let r=0; r<=rows; r++) for (let j=0; j<N; j++) { const q=point(r/rows,j/N*tau); p.push(...q); if (tint) { k.set(tint(r/rows,...q)); c.push(k.r,k.g,k.b); } if (r<rows) { const a=r*N+j, b=r*N+(j+1)%N; i.push(a,a+N,b,b,a+N,b+N); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); if (tint) g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setIndex(i); g.computeVertexNormals(); return g; };
  const top=new THREE.Mesh(disc(8,(q,a)=>[Math.sin(a)*rim(a)*q,.012,Math.cos(a)*rim(a)*q]),dusty(lambert({}),u,{ colour:SOIL,rest:true })); top.receiveShadow=true; clod.add(top);
  const under=q=>q<.05?0:q;
  const root2=disc(22,(q,a)=>{ const k=1-q, r=rim(a)*(q===0?1:(.985-.02*q)*k**.62*(1+.16*(noise(Math.sin(a)*2.6,q*5,Math.cos(a)*2.6)-.5)+.1*(noise(Math.sin(a)*8,q*13,Math.cos(a)*8)-.5))); return [Math.sin(a)*r,.01-15*under(q)**1.15-(q>.1?2.6*(noise(Math.sin(a)*3,q*4,Math.cos(a)*3+5)-.4):0),Math.cos(a)*r]; },
    (q,x,y,z)=>{ const n=noise(x*.5,y*1.3,z*.5); return q<.04?'#8a6a34':new THREE.Color(q<.2?'#4a2f20':q<.5?'#8a5735':'#9a7a5e').lerp(new THREE.Color(n>.62?'#c49a6a':'#3c2a22'),.25+.35*n); });
  yield; const earth=new THREE.Mesh(root2,dusty(lambert({ vertexColors:true,flatShading:true }),u)); clod.add(earth);
  // Het gat dat achterblijft.
  const pit=new THREE.Mesh(disc(8,(q,a)=>[Math.sin(a)*rim(a)*(1-q*.95),.0-11*q**.55,Math.cos(a)*rim(a)*(1-q*.95)],(q)=>new THREE.Color(q<.1?'#8a5a36':q<.3?'#6b452e':'#52352a').lerp(new THREE.Color('#150e13'),Math.min(1,q*1.5))),dusty(lambert({ vertexColors:true,side:THREE.DoubleSide }),u)); pit.visible=false; root.add(pit);
  return { plain,top,earth,pit,chunk:root2 };
}

// Wind buigt alles wat in de grond staat, in de richting waarin de slurf draait.
const BEND=`{ vec4 foot=vec4(0.,0.,0.,1.);
  #ifdef USE_INSTANCING
    foot=instanceMatrix*foot;
  #endif
  vec3 f=(modelMatrix*foot).xyz; vec2 to=f.xz-vec2(${AXIS[0]}.,${AXIS[1]}.), way=normalize(vec2(to.y,-to.x)+to*-.35);
  float wave=sin(dot(f.xz,way)*.42-time*(1.6+5.*gust))*.5+sin(f.x*.9+f.z*.7+time*(3.+9.*gust))*.22, bend=clamp(gust*(1.15+.5*wave),0.,1.35)*STIFF, y=max(0.,transformed.y);
  transformed.xz+=way*sin(bend)*y; transformed.y*=cos(bend); }`;
export function* wheat(parent,u,count,spot) {
  // Een pol: halmen met een zware aar.
  const p=[],c=[],nrm=[],a=new THREE.Color(), tri=(q,tones)=>q.forEach((v,i)=>{ p.push(...v); a.set(tones[i]); c.push(a.r,a.g,a.b); nrm.push(v[0]*.8-.35,.75,v[2]*.8+.5); });
  for (let i=0; i<8; i++) { const w=i*2.4, r=.34*Math.sqrt((i+.4)/8), x=Math.sin(w)*r, z=Math.cos(w)*r, h=.82+.34*rnd(i+2), lx=x*1.5+.1*(rnd(i)-.5), lz=z*1.5, q=.018, e=.044; // halm, aar
    tri([[x-q,0,z],[x+q,0,z],[lx,h,lz]],['#a8742c','#a8742c','#e2b25a']); tri([[lx-e,h+.06,lz],[lx+e,h+.06,lz],[lx+.03,h+.3,lz]],['#f0c468','#d9a248','#ffe09a']); tri([[lx-e,h+.06,lz],[lx,h-.06,lz],[lx+e,h+.06,lz]],['#f0c468','#c98f3a','#d9a248']); }
  const g=new THREE.BufferGeometry(); for (const [k,v] of [['position',p],['color',c],['normal',nrm]]) g.setAttribute(k,new THREE.Float32BufferAttribute(v,3));
  const m=new THREE.InstancedMesh(g,dusty(lambert({ vertexColors:true,side:THREE.DoubleSide }),u,{ vertex:BEND.replace('STIFF','1.'),plain:true }),count), o=new THREE.Object3D(), t=new THREE.Color(); let n=0;
  for (let i=0; n<count&&i<count*6; i++) { if (i%400===399) yield; const at=spot(rnd(i*1.31+3),rnd(i*2.17+9),i); if (!at) continue; o.position.set(at[0],0,at[1]); o.rotation.y=rnd(i+5)*tau; o.scale.setScalar((at[2]||1)*(.85+.4*rnd(i+7))); o.updateMatrix(); m.setMatrixAt(n,o.matrix); m.setColorAt(n++,t.setHSL(.105+.02*rnd(i),.5,.72+.22*rnd(i+4))); }
  m.count=n; m.frustumCulled=false; m.receiveShadow=true; parent.add(m); return m;
}
export const bare=(x,z)=>{ const path=Math.abs(x-1.5-2.4*Math.sin(z*.07))-1.7, yard=Math.hypot(x/19.5,(z-1.5)/9.5)*9-9; return Math.min(z>4?path:9,yard); };

/* ---------- boerderij ---------- */
const WHITE='#f3ead8', RED='#a5372a', TRIM='#f6eddb', DARK='#26303f', TIN='#8f979f', SHINGLE='#5d5a60';
const gable=(g,k,color,w,h,d,thick=.2,out=.5)=>{ // twee dakvlakken, nok langs x
  const len=Math.hypot(d/2,h)+out, a=Math.atan2(h,d/2);
  for (const s of [-1,1]) { const m=k.box(g,color,0,h-Math.sin(a)*(len/2-.02),s*(Math.cos(a)*len/2),w,thick,len,.03); m.rotation.x=s*a; for (let i=1; i<9; i++) { const q=i/9*len; const r=k.box(g,i%2?'#6a666b':'#524f56',0,h-Math.sin(a)*q+Math.cos(a)*thick*.55,s*(Math.cos(a)*q+Math.sin(a)*thick*.55),w+.04,.05,.12); r.rotation.x=s*a; } }
};
const windowAt=(g,k,x,y,z,turn=0,w=.95,h=1.4)=>{ const f=k.group(g,x,y,z); f.rotation.y=turn; k.box(f,TRIM,0,0,0,w+.28,h+.28,.1); shine(k.box(f,DARK,0,0,.04,w,h,.08),.95); k.box(f,TRIM,0,0,.09,.06,h,.03); k.box(f,TRIM,0,.02,.09,w,.06,.03); k.box(f,TRIM,0,-h/2-.18,.08,w+.42,.08,.2); };
export const HOUSE=[-9.5,-3.5], BARN=[10,-5], WALL=6.0;
// Het huis: planken wanden, veranda, schoorsteen; zolder met een bed voor als het dak eraf is.
const housing=()=>baking((g,k)=>{
  const { box,rod,disc,group }=k, W=9, D=6.6;
  box(g,'#8d8478',0,.25,0,W+.1,.5,D+.1); box(g,WHITE,0,WALL/2+.3,0,W,WALL-.4,D);
  for (let y=.75; y<WALL; y+=.36) { box(g,'#cfc5b2',0,y,0,W+.05,.04,D+.05); }
  for (const x of [-1,1]) for (const z of [-1,1]) box(g,TRIM,x*W/2,WALL/2+.2,z*D/2,.24,WALL-.2,.24);
  for (const x of [-3,0,3]) windowAt(g,k,x,4.6,D/2+.03); for (const x of [-3,3]) windowAt(g,k,x,1.95,D/2+.03); for (const z of [-1.5,1.5]) for (const y of [1.95,4.6]) { windowAt(g,k,W/2+.03,y,z,Math.PI/2); windowAt(g,k,-W/2-.03,y,z,-Math.PI/2); }
  box(g,'#7b2f25',0,1.6,D/2+.06,1.05,2.2,.1); shine(box(g,DARK,0,2.05,D/2+.12,.6,.8,.05),.9);
  // Veranda.
  box(g,'#b7a78c',0,.35,D/2+1.2,W,.22,2.4); for (let i=0; i<3; i++) box(g,'#a39379',0,.22-.09*i,D/2+2.55+.25*i,2,.16,.3);
  const r=box(g,SHINGLE,0,3.32,D/2+1.25,W+.5,.14,2.9); r.rotation.x=.2; box(g,TRIM,0,2.95,D/2+2.3,W+.2,.22,.18);
  for (const x of [-4.3,-1.5,1.5,4.3]) box(g,TRIM,x,1.65,D/2+2.25,.2,2.6,.2); for (const s of [-1,1]) { box(g,TRIM,s*2.9,1.25,D/2+2.25,2.8,.09,.09); for (let i=0; i<9; i++) box(g,TRIM,s*(1.7+i*.3),.85,D/2+2.25,.06,.8,.06); }
  box(g,'#a98f6c',-3.1,.9,D/2+1.0,1.5,.09,.5); box(g,'#a98f6c',-3.1,1.25,D/2+.78,1.5,.6,.07);
  // Zolder.
  box(g,'#a7825a',0,WALL+.13,0,W-.1,.12,D-.1); box(g,'#7b5535',-1.6,WALL+.55,.4,2.3,.3,1.5,.04); box(g,'#efe6d6',-1.6,WALL+.82,.4,2.2,.3,1.4,.1); box(g,'#4d6f9c',-1.2,WALL+.95,.4,1.45,.14,1.48,.05); box(g,'#7b5535',-2.75,WALL+.95,.4,.12,1.2,1.5,.04); box(g,'#6d4a30',2.2,WALL+.55,.3,1.4,.75,.9,.08);
});
const roofing=()=>baking((g,k)=>{ const W=9.9, D=6.6, H=3.1; gable(g,k,SHINGLE,W,H,D,.2,.7);
  for (const s of [-1,1]) { k.plate(g,WHITE,[[-D/2,.12],[0,H-.02],[D/2,.12]],.2,0).rotation.y=Math.PI/2; const p=g.children.at(-1); p.position.x=s*4.4; windowAt(g,k,s*4.52,1.25,0,s*Math.PI/2,.7,.9); }
  k.box(g,'#8c4a38',2.4,H+.2,-.5,.95,2.4,.8,.03); k.box(g,'#71392c',2.4,H+1.42,-.5,1.1,.2,.95,.03); });
// De schuur: rode planken, witte kruisen, een kapzolder vol hooi.
const GAM=[[-5.4,0],[-4.3,3.0],[0,5.3],[4.3,3.0],[5.4,0]];
const barn=()=>baking((g,k)=>{
  const { box,rod,disc,ball }=k, W=10.4, D=13, H=5.2;
  box(g,'#857c74',0,.2,0,W+.1,.4,D+.1); box(g,RED,0,H/2+.2,0,W,H-.2,D);
  for (let i=0; i<=17; i++) box(g,'#7f2a20',-W/2+i*W/17,H/2+.2,0,.07,H-.2,D+.07); for (let i=0; i<=20; i++) box(g,'#7f2a20',0,H/2+.2,-D/2+i*D/20,W+.07,H-.2,.07); { const P=(u,v)=>{ const x=(u-.5)*9.9, z=(v-.5)*12.5, k=(1-(x/4.95)**2)*(1-(z/6.25)**2); return [x,H-.05+.75*Math.min(1,k*6)+1.6*k*(.7+.6*noise(x*.6,1,z*.6)),z]; }, m=k.mesh(g,new THREE.PlaneGeometry(1,1,16,18),'#c08f3c'), Q=m.geometry.attributes.position; for (let i=0; i<Q.count; i++) Q.setXYZ(i,...P(Q.getX(i)+.5,.5-Q.getY(i))); m.geometry.computeVertexNormals(); }
  const face=z=>{ for (const s of [-1,1]) { const d=k.group(g,s*1.35,1.75,z); box(d,'#97301f',0,0,0,2.6,3.2,.14); for (const q of [-1,1]) { box(d,TRIM,q*1.22,0,.09,.2,3.2,.08); box(d,TRIM,0,q*1.5,.09,2.6,.2,.08); const b=box(d,TRIM,0,0,.08,.17,3.95,.06); b.rotation.z=q*.66; } } box(g,TRIM,0,3.5,z,5.7,.22,.2); }; face(D/2+.08);
  for (const x of [-1,1]) { box(g,TRIM,x*W/2,H/2+.2,D/2,.26,H-.1,.26); windowAt(g,k,x*4.0,2.4,D/2+.06,0,.8,.9); } for (const z of [-3.6,0,3.6]) windowAt(g,k,-W/2-.05,2.4,z,-Math.PI/2,.9,.9);
  // Hooi tot aan de rand.
  for (let i=0; i<620; i++) { const x=(rnd(i)-.5)*8.4, z=(rnd(i+50)-.5)*10.9, y=H+.75+1.6*(1-(x/4.6)**2)*(1-(z/5.9)**2)*(.7+.6*noise(x*.6,1,z*.6)), m=box(g,['#d9ab4c','#f0cc7a','#b98a35','#e2b85c'][i%4],x,y,z,1.0+.6*rnd(i+2),.07,.16); m.rotation.set((rnd(i+4)-.5)*.6,rnd(i+6)*6.3,(rnd(i+8)-.5)*.5); }
  // Silo met golfplaten kap.
  disc(g,'#c9c2b4',8.0,5.2,-1.6,2.1,10.4,2.1,28); for (let i=0; i<10; i++) k.ring(g,'#9a9488',8.0,.8+i,-1.6,2.12,.05).rotation.x=Math.PI/2; const dome=ball(g,TIN,8.0,10.4,-1.6,2.2,1.5,2.2); shine(dome,.5);
});
const barnRoof=()=>baking((g,k)=>{ const L=13.9;
  for (let i=0; i<4; i++) { const [x,y]=GAM[i], [X,Y]=GAM[i+1], a=Math.atan2(Y-y,X-x), l=Math.hypot(X-x,Y-y); const m=k.box(g,TIN,(x+X)/2,(y+Y)/2+.1,0,l+.25,.16,L); m.rotation.z=a; shine(m,.35); for (let j=0; j<=14; j++) { const r=k.box(g,'#737b84',(x+X)/2-Math.sin(a)*.1,(y+Y)/2+.1+Math.cos(a)*.1,-L/2+j*L/14,l+.2,.07,.09); r.rotation.z=a; } }
  for (const z of [6.45,-6.45]) { k.plate(g,RED,GAM.map(([x,y])=>[x*.96,y*.97]),.14,0).position.z=z; for (let i=1; i<13; i++) { const x=-5+i*10/13, y=Math.abs(x)>4.2?2.6*(5.2-Math.abs(x)):5.1-.535*Math.abs(x); k.box(g,'#7f2a20',x,y/2,z,.06,Math.max(.1,y),.2); } }
  k.box(g,'#97301f',0,2.1,6.6,1.9,2.0,.1); for (const q of [-1,1]) { k.box(g,TRIM,q*.95,2.1,6.66,.16,2.1,.08); k.box(g,TRIM,0,2.1+q*1.0,6.66,2.05,.16,.08); const b=k.box(g,TRIM,0,2.1,6.65,.13,2.6,.06); b.rotation.z=q*.76; }
  k.box(g,TRIM,0,6.0,0,1.5,1.3,1.5,.03); k.lathe(g,TIN,[[1.25,0],[.6,.55],[.08,1.0],[0,1.0]],4).position.set(0,6.6,0); k.rod(g,DARK,[0,7.4,0],[0,8.8,0],.04); k.box(g,DARK,.1,8.4,0,1.2,.07,.05); });
// Windmolen op een stalen toren. De put zit onder de grond, en blijft eraan hangen.
export const MILL=[2.6,-12.5], HUB=13.2;
const tower=()=>baking((g,k)=>{ const P=(s,q,y)=>{ const w=1.75-1.5*y/12.6; return [s*w,y,q*w]; };
  for (const s of [-1,1]) for (const q of [-1,1]) k.rod(g,'#a7adb3',P(s,q,0),P(s,q,12.6),.075);
  for (let i=0; i<6; i++) { const a=i*2.1, b=a+2.1; for (const s of [-1,1]) { for (const [u,v] of [[[-1,s],[1,s]],[[s,-1],[s,1]]]) { k.rod(g,'#8f969d',P(...u,a),P(...v,Math.min(b,12.6)),.03); k.rod(g,'#8f969d',P(...v,a),P(...u,Math.min(b,12.6)),.03); k.rod(g,'#a7adb3',P(...u,a),P(...v,a),.04); } } }
  k.rod(g,'#a7adb3',[0,0,0],[0,12.6,0],.05); k.disc(g,'#a98f6c',0,12.0,0,.9,.1,.9,16); k.box(g,'#7d858d',0,HUB,-.1,.4,.45,1.0,.06); k.rod(g,'#8f969d',[0,HUB,-.4],[0,HUB,-2.2],.05); shine(k.plate(g,'#b7402e',[[-.9,-.55],[.9,-.85],[.9,.85],[-.9,.55]],.05,0),.3); const v=g.children.at(-1); v.rotation.y=Math.PI/2; v.position.set(0,HUB,-2.9);
  k.disc(g,'#9ea5a8',2.9,.5,.9,1.3,1.0,1.3,26); shine(k.disc(g,'#3e6d86',2.9,.96,.9,1.2,.1,1.2,26),.95);
  k.rod(g,'#8f969d',[0,0,0],[0,-23,0],.14); for (let i=1; i<8; i++) k.disc(g,'#747b82',0,-i*3,0,.24,.3,.24,10); });
const wheel=()=>baking((g,k)=>{ for (let i=0; i<16; i++) { const h=k.group(g); h.rotation.z=i*tau/16; const b=shine(k.box(h,i%2?'#e9e4d6':'#d2ccbd',0,1.45,0,.5,1.35,.04),.3); b.rotation.y=.5; } for (const r of [.85,1.95]) k.ring(g,'#7d858d',0,0,0,r,.035); k.ball(g,'#b7402e',0,0,.1,.24); });
// Hek langs het pad en om het erf.
const fences=()=>baking((g,k)=>{ const run=(x,z,X,Z,n)=>{ for (let i=0; i<=n; i++) { const a=x+(X-x)*i/n, b=z+(Z-z)*i/n; k.box(g,'#d9cfba',a,.62,b,.14,1.24,.14).rotation.z=.04*(rnd(i+x)-.5); if (i<n) for (const y of [.5,.95]) k.rod(g,'#cfc4ad',[a,y,b],[x+(X-x)*(i+1)/n,y,z+(Z-z)*(i+1)/n],.05); } };
  run(4.6,8.6,17,6.5,7); run(-18.5,-6,-18,4,5); });
export const TREE=[-16.8,-1.5];
const trunk=()=>{ const L=[], W='#5b4334'; const limb=(a,b,r,d,s)=>{ const m=a.map((v,i)=>(v+b[i])/2+(rnd(s+i)-.5)*.5*d); L.push([wire([a,m,b],r,7,6),W]); if (d) for (let i=0; i<3; i++) { const q=[b[0]+(rnd(s*3+i)-.5)*3.3*d*.62,b[1]+(.9+rnd(s*5+i))*d*.62,b[2]+(rnd(s*7+i)-.5)*3.3*d*.62]; limb(b,q,r*.55,d-1,s*3+i+1); } }; limb([0,-.3,0],[.2,3.1,.1],.3,3,2); return join(L); };
export function* leaves(parent,u) {
  const g=new THREE.CircleGeometry(.34,5).scale(1,.62,1), m=new THREE.InstancedMesh(g,dusty(lambert({ side:THREE.DoubleSide }),u,{ plain:true,vertex:`transformed.xy*=.8+.2*sin(time*(1.+9.*gust)+instanceMatrix[3].x*9.)*gust; transformed.z+=gust*.4*sin(time*7.+instanceMatrix[3].y*5.);` }),1500), o=new THREE.Object3D(), c=new THREE.Color();
  for (let i=0; i<1500; i++) { if (i%300===299) yield; const a=rnd(i)*tau, y=rnd(i+3)*2-1, k=Math.sqrt(1-y*y), r=.72+.32*rnd(i+8), b=1+.25*Math.sin(a*3+y*4); o.position.set(Math.sin(a)*k*3.3*r*b+.2,6.3+y*2.8*r,Math.cos(a)*k*3.1*r*b); o.rotation.set(rnd(i+1)*3,rnd(i+2)*6,rnd(i+4)*3); o.scale.setScalar(.8+.6*rnd(i+5)); o.updateMatrix(); m.setMatrixAt(i,o.matrix); m.setColorAt(i,c.setHSL(.17+.06*rnd(i+6)-.05*(rnd(i+7)>.8),.5,.27+.16*rnd(i+9)+.06*y)); }
  { const N=g.attributes.normal; for (let i=0; i<N.count; i++) N.setXYZ(i,-.3,.6,.7); }
  m.castShadow=true; m.position.set(TREE[0],0,TREE[1]); parent.add(m); return m;
}

/* ---------- wat er de lucht in gaat ---------- */
// Een roodbruine koe met een witte kop, kijkt naar +z.
function* cow() {
  const R='#8e4a2b', W='#f4e9d8', c=new Clay(R,.1);
  c.ball([0,.98,-.12],[.36,.41,.75]).ball([0,1.0,.42],[.30,.42,.36]).ball([0,1.1,-.7],[.3,.32,.36]).limb([0,1.34,.5],[0,1.35,-.82],.09,.09,{ k:.14 }).limb([0,1.13,.62],[0,1.3,1.02],.25,.17,{ k:.13 }).ball([0,.9,.72],[.08,.2,.2],{ k:.12,c:W })
    .ball([.2,1.02,.46],[.13,.28,.2],{ both:true,k:.09 }).limb([.19,.8,.47],[.185,.45,.5],.105,.068,{ both:true,k:.07 }).limb([.185,.45,.5],[.185,.1,.49],.06,.055,{ both:true,k:.04,c:W })
    .ball([.2,.93,-.72],[.14,.32,.27],{ both:true,k:.09 }).limb([.21,.76,-.72],[.205,.5,-.93],.135,.07,{ both:true,k:.07 }).limb([.205,.5,-.94],[.205,.1,-.87],.06,.055,{ both:true,k:.04,c:W }).ball([0,.62,-.5],[.17,.13,.2],{ k:.07,c:'#e9a893' })
    .tube([[0,1.3,-1.02],[0,1.15,-1.13],[0,.62,-1.1]],[.045,.03,.025],{ k:.04 }).ball([0,.5,-1.09],[.055,.14,.055],{ c:W,k:.03 })
    // Kop met brede snuit.
    .ball([0,1.36,1.12],[.15,.16,.17],{ c:W,k:.07 }).limb([0,1.33,1.2],[0,1.13,1.46],.13,.1,{ c:W,k:.06 }).ball([0,1.1,1.49],[.115,.09,.09],{ c:'#e9a893',k:.04 }).ball([.22,1.42,1.05],[.15,.05,.075],{ both:true,k:.04,rot:[0,0,-.2] })
    .paint([0,.72,-.05],[.3,.14,.7],W,{ soft:.3 });
  const L=[[yield* c.sculpt({ cell:.042,box:[-.55,.02,-1.3,.55,1.7,1.7],shade:.7 })]];
  for (const s of [-1,1]) { L.push([orb(s*.135,1.37,1.21,.03,.036,.036,undefined,10),'#1a1016',{ gloss:1 }],[orb(s*.05,1.12,1.565,.017,.013,.012,undefined,8),'#5d2f35'],[wire([[s*.1,1.49,1.06],[s*.24,1.56,1.05],[s*.27,1.68,1.09]],.026,6,6),'#e9dcc0']); for (const [x,z] of [[.185,.51],[.205,-.86]]) L.push([orb(s*x,.06,z,.07,.075,.085,undefined,10),'#3a302c']); }
  return join(L);
}
// Een oude trekker, neus naar +x.
const tractor=()=>baking((g,k)=>{ const { box,disc,rod,ring,ball }=k, C='#c4402c';
  const w=(x,z,r,t)=>{ const q=disc(g,'#23252b',x,r,z,r,t,r,30); q.rotation.x=Math.PI/2; for (const s of [-1,1]) { const h=disc(g,'#ead9ae',x,r,z+s*t*.42,r*.6,t*.2,r*.6,24); h.rotation.x=Math.PI/2; const c=disc(g,C,x,r,z+s*t*.55,r*.2,t*.2,r*.2,12); c.rotation.x=Math.PI/2; } const n=Math.round(r*20); for (let i=0; i<n; i++) { const a=i/n*tau; const b=box(g,'#2e3037',x+Math.sin(a)*r,r+Math.cos(a)*r,z,.09,.09,t*.96); b.rotation.z=-a; } };
  w(-.95,.95,.86,.42); w(-.95,-.95,.86,.42); w(1.35,.62,.46,.24); w(1.35,-.62,.46,.24);
  box(g,'#343842',.1,.92,0,2.9,.36,.42,.05); shine(box(g,C,.75,1.36,0,1.75,.62,.62,.16),.5); box(g,'#ead9ae',1.64,1.3,0,.06,.56,.5,.03); for (let i=0; i<6; i++) box(g,'#343842',1.68,1.08+i*.09,0,.03,.03,.46); rod(g,'#343842',[1.35,.55,-.6],[1.35,.55,.6],.07); rod(g,'#343842',[1.0,1.6,.12],[1.0,2.45,.12],.05); rod(g,'#8f979f',[.5,1.6,-.12],[.5,1.95,-.12],.07);
  for (const s of [-1,1]) { const f=box(g,C,-.95,1.76,s*.95,1.35,.07,.5,.03); shine(f,.5); const b=box(g,C,-.36,1.62,s*.95,.4,.06,.5,.02); b.rotation.z=-.75; shine(ball(g,'#fff2c4',1.55,1.55,s*.4,.1),.9); }
  box(g,C,-.95,1.3,0,.7,.5,.62,.06); box(g,'#ead9ae',-1.05,1.68,0,.5,.09,.5,.04); box(g,'#ead9ae',-1.32,1.9,0,.07,.42,.5,.03); rod(g,'#343842',[-.15,1.5,0],[-.42,2.0,0],.03); const r=ring(g,'#23252b',-.44,2.02,0,.25,.03); r.rotation.set(0,Math.PI/2,0); r.rotation.order='ZYX'; r.rotation.z=-.5; });
// Was: lakens en een rood hansopje, hangend vanaf y = 0.
export const cloth=(kind)=>{ let g; if (kind) { const s=new THREE.Shape([[-.62,-.02],[-.2,0],[.2,0],[.62,-.02],[1.0,-.75],[.8,-.86],[.44,-.42],[.42,-1.0],[.46,-1.95],[.2,-1.97],[.02,-1.15],[-.16,-1.97],[-.42,-1.95],[-.42,-1.0],[-.44,-.42],[-.8,-.86],[-1.0,-.75]].map(p=>new THREE.Vector2(...p))); g=new THREE.ShapeGeometry(s); // fijner maken, zodat hij soepel wappert
    const cut=q=>{ const P=(q.index?q.toNonIndexed():q).attributes.position, out=[]; for (let i=0; i<P.count; i+=3) { const [a,b,c]=[0,1,2].map(j=>[P.getX(i+j),P.getY(i+j),0]), m=(x,y)=>x.map((v,j)=>(v+y[j])/2), d=m(a,b), e=m(b,c), f=m(c,a); out.push(...a,...d,...f,...d,...b,...e,...f,...e,...c,...d,...e,...f); } const r=new THREE.BufferGeometry(); r.setAttribute('position',new THREE.Float32BufferAttribute(out,3)); return r; }; g=cut(cut(cut(g))); }
  else g=new THREE.PlaneGeometry(2.3,1.9,14,12).translate(0,-.95,0);
  g.computeVertexNormals(); return g; };
export const loose=(u,color)=>dusty(lambert({ color,side:THREE.DoubleSide,emissive:color,emissiveIntensity:.16 }),u,{ plain:true,head:'uniform float flap;',vertex:`{ float h=-position.y, b=flap*1.45+gust*.0, a=time*(2.+9.*flap); b+=flap*.35*sin(a-h*2.6+position.x*1.3); transformed.z=sin(b)*h+flap*.16*h*sin(a*1.3-h*3.+position.x*2.4); transformed.y=-cos(b)*h; }` });
// Alles wat op het erf staat, in hapjes te maken. Het huis is er ook los.
export const farm=portions({ house:housing,houseRoof:roofing,barn,barnRoof,tower,wheel,fences,tractor,trunk,cow });
export const house=()=>whole(housing()), houseRoof=()=>whole(roofing());
export const farmPieces=[grain,...farm.pieces];
