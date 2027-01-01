// De savanne in het laatste licht: lucht met een wazige zon, droog gras, schermacacia's en een hoop vers groen.
import * as THREE from 'three';
import { noise, wire } from '../clay.js';
import { V, rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { ruis, RUIS } from '../ruis.js';

/* De kleur van de lucht laag bij de grond. Alles in de verte lost hierin op, dus land en lucht passen altijd. */
const HAZE=`uniform vec3 sun;
  vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
  float toward(vec3 d){ return pow(max(dot(normalize(d.xz+1e-5),normalize(sun.xz))*.5+.5,0.),9.); }
  vec3 haze(vec3 d){ return mix(hex(224.,122.,86.),hex(255.,196.,112.),toward(d)); }`;
export const air={ sun:{ value:V(-.4,.12,-1).normalize() }, time:{ value:0 }, heap:{ value:new THREE.Vector4(0,0,0,0) }, green:{ value:0 }, ruis };

// De lucht. Zij vraagt meteen om echte schaduwen, zodat de rest daar al rekening mee houdt.
export function heaven(root) {
  const m=new THREE.ShaderMaterial({ side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{ sun:air.sun,time:air.time,ruis },
    vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 dir; uniform float time; ${RUIS} ${HAZE}
      void main(){
        vec3 d=normalize(dir); float h=max(d.y,0.), near=toward(d), az=atan(d.x,-d.z);
        vec3 c=haze(d);
        c=mix(c,mix(hex(214.,92.,76.),hex(246.,146.,84.),near),smoothstep(.0,.13,h));
        c=mix(c,mix(hex(176.,58.,70.),hex(212.,88.,74.),near),smoothstep(.08,.26,h));
        c=mix(c,hex(147.,46.,65.),smoothstep(.2,.46,h));
        float s=smoothstep(.52,.8,n2(vec2(az*3.+time*.003,h*34.))*.6+n2(vec2(az*7.,h*80.+4.))*.4)*smoothstep(.02,.07,h)*smoothstep(.34,.14,h);
        c=mix(c,mix(hex(236.,128.,96.),hex(255.,206.,140.),near),s*.42);
        float o=acos(clamp(dot(d,normalize(sun)),-1.,1.));
        c+=hex(255.,176.,90.)*(.5*exp(-o*9.)+.22*exp(-o*3.2));
        c=mix(c,vec3(1.,.86,.55)*1.06,smoothstep(.047,.041,o));
        float ridge=.012+.03*n2(vec2(az*3.1+2.,1.))+.011*n2(vec2(az*11.,5.)), low=.006+.014*n2(vec2(az*6.+9.,3.));
        c=mix(c,mix(hex(196.,98.,88.),hex(246.,168.,102.),near),smoothstep(.0014,-.0014,d.y-ridge)*.75);
        c=mix(c,mix(hex(186.,92.,74.),hex(238.,150.,84.),near),smoothstep(.0012,-.0012,d.y-low)*.7);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(h2(gl_FragCoord.xy*.013)-.5)/255.;
      }` });
  root.parent.userData.shadows=THREE.PCFSoftShadowMap;
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),m);
  dome.frustumCulled=false; dome.renderOrder=10; // als laatste, dan rekent hij alleen waar je lucht ziet
  root.add(dome);
  return dome;
}

/* ---------- groen op één plaatje ----------
   Vier vakken: een tak met brede blaadjes, fijn acacialoof, schors en gras. Alles hier getekend. */
const SIZE=1024, H=SIZE/2;
let sheet;
function flora() {
  if (sheet) return sheet;
  const c=document.createElement('canvas'); c.width=c.height=SIZE;
  const x=c.getContext('2d',{ willReadFrequently:true }), hsl=(h,s,l)=>`hsl(${h} ${s}% ${l}%)`;
  const leaf=(px,py,a,len,wide,h,s,l)=>{
    x.save(); x.translate(px,py); x.rotate(a);
    const g=x.createLinearGradient(0,-wide,0,wide); g.addColorStop(0,hsl(h,s,l+9)); g.addColorStop(.48,hsl(h,s,l+2)); g.addColorStop(.52,hsl(h+3,s,l-7)); g.addColorStop(1,hsl(h+5,s,l-2));
    x.fillStyle=g; x.beginPath(); x.moveTo(0,0); x.bezierCurveTo(len*.25,-wide*1.25,len*.75,-wide,len,0); x.bezierCurveTo(len*.75,wide,len*.25,wide*1.25,0,0); x.fill();
    x.strokeStyle=hsl(h-8,s-8,l+20); x.lineWidth=Math.max(1,len*.022); x.beginPath(); x.moveTo(0,0); x.lineTo(len*.94,0); x.stroke();
    x.restore();
  };
  const box=(i,j,fn)=>{ x.save(); x.beginPath(); x.rect(i*H+6,j*H+6,H-12,H-12); x.clip(); x.translate(i*H,j*H); fn(); x.restore(); };
  // Tak: van onder (steel) naar boven, met zijtakjes.
  box(0,0,()=>{
    x.lineCap='round';
    const twig=(px,py,a,len,w,n,seed)=>{
      let X=px,Y=py,A=a; const P=[];
      for (let i=0; i<=n; i++) { P.push([X,Y,A]); A+=(rnd(seed+i)-.5)*.22; X+=Math.cos(A)*len/n; Y+=Math.sin(A)*len/n; }
      x.strokeStyle='#6d5331'; x.lineWidth=w; x.beginPath(); P.forEach(([p,q],i)=>i?x.lineTo(p,q):x.moveTo(p,q)); x.stroke();
      P.forEach(([p,q,b],i)=>{ if (i<1) return; for (const s of [-1,1]) { const k=rnd(seed*3+i*2+s); leaf(p,q,b+s*(.75+.4*k),62+34*k,14+6*k,66+22*rnd(seed+i*5+s),36+14*k,27+17*rnd(seed*2+i+s*4)); } });
      const [p,q,b]=P.at(-1); leaf(p,q,b,86,17,72,44,40);
    };
    twig(H/2,H-14,-1.57,H*.72,9,8,3);
    twig(H/2,H*.72,-2.25,H*.42,6,5,31); twig(H/2+3,H*.66,-.85,H*.42,6,5,57);
    twig(H/2-4,H*.5,-2.05,H*.33,5,4,83); twig(H/2+4,H*.44,-1.05,H*.33,5,4,101);
  });
  // Acacialoof: veel heel kleine blaadjes in wolkjes, met gaten ertussen.
  box(1,0,()=>{
    for (let i=0; i<26; i++) { const a=rnd(i)*tau, r=H*.4*Math.sqrt(rnd(i+40)); x.strokeStyle='#4b3524'; x.lineWidth=2.5; x.beginPath(); x.moveTo(H/2,H/2); x.lineTo(H/2+Math.cos(a)*r,H/2+Math.sin(a)*r); x.stroke(); }
    for (let i=0; i<60; i++) {
      const a=rnd(i+7)*tau, r=H*.39*Math.sqrt(rnd(i+90)), X=H/2+Math.cos(a)*r, Y=H/2+Math.sin(a)*r;
      for (let j=0; j<26; j++) { const b=rnd(i*31+j)*tau, q=38*Math.sqrt(rnd(i*17+j+5)); leaf(X+Math.cos(b)*q,Y+Math.sin(b)*q,rnd(j+i)*tau,13+7*rnd(j),3.6,66+20*rnd(i+j*3),34+12*rnd(j+2),20+18*rnd(i*3+j)); }
    }
  });
  box(0,1,()=>{
    x.fillStyle='#7b5c40'; x.fillRect(0,0,H,H);
    for (let i=0; i<900; i++) { x.strokeStyle=i%2?'#4e3826':'#a07d59'; x.globalAlpha=.35; x.lineWidth=1+3*rnd(i); const X=rnd(i+3)*H,Y=rnd(i+11)*H; x.beginPath(); x.moveTo(X,Y); x.lineTo(X+(rnd(i+5)-.5)*14,Y+20+60*rnd(i+8)); x.stroke(); }
    x.globalAlpha=1;
  });
  // Gras: halmen uit één pol, sommige met een pluim.
  box(1,1,()=>{
    for (let i=0; i<46; i++) {
      const X=H*(.12+.76*rnd(i+.4)), top=H*(.07+.55*rnd(i+3)**1.3), bend=(rnd(i+8)-.5)*170+(X-H/2)*.35, w=3+4*rnd(i+2), l=42+26*rnd(i+6), col=hsl(40+12*rnd(i),46,l);
      x.fillStyle=col; x.beginPath(); x.moveTo(X-w,H); x.quadraticCurveTo(X-w*.5,H*.5,X+bend,top); x.quadraticCurveTo(X+w,H*.5,X+w,H); x.fill();
      if (i%3===0) for (let j=0; j<13; j++) leaf(X+bend*(1-j*.012)+(rnd(j+i)-.5)*5,top+j*7,-1.57+(j%2?.5:-.5),19,3.8,38,52,l+4);
    }
  });
  // Doorzichtige punten krijgen de kleur van het blad, anders komen er donkere randjes.
  const img=x.getImageData(0,0,SIZE,SIZE), d=img.data, fill=[[88,108,44],[74,84,40],[123,92,64],[196,152,78]];
  for (let i=0,k=0; k<SIZE*SIZE; k++,i+=4) if (d[i+3]<40) { const q=fill[(k%SIZE>=H?1:0)+(k/SIZE>=H?2:0)]; d[i]=q[0]; d[i+1]=q[1]; d[i+2]=q[2]; }
  const t=new THREE.DataTexture(new Uint8Array(d.buffer),SIZE,SIZE);
  t.colorSpace=THREE.SRGBColorSpace; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true;
  return sheet=t;
}
// Vak (i, j) van het plaatje; v = 0 is de onderkant van de tekening.
const cell=(i,j,u,v)=>[(i+.02+.96*u)/2,(j+.98-.96*v)/2];

const LOD=`#include <map_fragment>
  { vec2 q=vMapUv*${SIZE}.; float lod=max(0.,.5*log2(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q))))); diffuseColor.a*=1.+lod*.28; }`;
/* Mat groen waar het licht doorheen schijnt. De randen worden door de kaart zelf glad gemaakt. */
/* quick: licht, schaduw en nevel per hoek van een blaadje in plaats van per beeldpunt. Voor veel klein blad tegelijk. */
const QUICK=`#include <packing>
  #include <lights_pars_begin>
  varying vec3 vLight; varying vec4 vHaze;
  #if NUM_DIR_LIGHT_SHADOWS > 0
    uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
    float shaded(vec4 at){
      vec3 c=at.xyz/at.w; if (c.x<.01||c.x>.99||c.y<.01||c.y>.99||c.z>1.) return 1.;
      float s=0.; for (int i=-1; i<=1; i++) for (int j=-1; j<=1; j++) s+=step(c.z+directionalLightShadows[0].shadowBias,unpackRGBAToDepth(texture2D(directionalShadowMap[0],c.xy+vec2(float(i),float(j))*1.5/directionalLightShadows[0].shadowMapSize)));
      return s/9.;
    }
  #endif`;
const LIGHT=`
  vec3 nl=normalize(transformedNormal), sum=vec3(0.);
  #if NUM_HEMI_LIGHTS > 0
    sum+=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,.5*dot(nl,hemisphereLights[0].direction)+.5);
  #endif
  #if NUM_DIR_LIGHTS > 0
    for (int i=0; i<NUM_DIR_LIGHTS; i++) { float k=max(dot(nl,directionalLights[i].direction),0.);
      #if NUM_DIR_LIGHT_SHADOWS > 0 && defined(USE_SHADOWMAP)
        if (i==0) k*=shaded(vDirectionalShadowCoord[0]);
      #endif
      sum+=directionalLights[i].color*k; }
  #endif
  vec3 way=normalize(vW-cameraPosition); float far=length(vW-cameraPosition);
  vLight=sum*RECIPROCAL_PI+hex(255.,190.,96.)*GLOW*(.35+.65*pow(max(dot(way,normalize(sun)),0.),3.));
  vHaze=vec4(haze(way),1.-exp(-max(0.,far-9.)*.0135));`;
export function leafy({ misty=1,glow=.55,wind=0,grass=false,clear=.4,quick=false,...options }={}) {
  const m=new THREE.MeshLambertMaterial({ map:flora(),alphaTest:clear,alphaToCoverage:true,side:THREE.DoubleSide,vertexColors:true,...options });
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,air);
    sh.vertexShader='varying vec3 vW; uniform float time; uniform vec4 heap; uniform float green;\n'+sh.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vec4 foot=vec4(0.,0.,0.,1.);
        #ifdef USE_INSTANCING
          foot=instanceMatrix*foot;
        #endif
        ${wind?`transformed.xz+=${wind.toFixed(3)}*position.y*vec2(sin(time*1.1+foot.x*.7+foot.z*.4),.5*cos(time*.8+foot.x*.5))*(.6+.4*sin(time*.37+foot.x*.13));`:''}
        ${grass?`{ vec2 q=foot.xz-heap.xy; float near=length(cameraPosition-foot.xyz);
          transformed*=smoothstep(heap.z*.96,heap.z*1.06+.05,length(q)+1e-3)*smoothstep(2.6,4.6,near)*(1.-green); }`:''}`)
      .replace('#include <project_vertex>',`#include <project_vertex>
        vec4 vw=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          vw=instanceMatrix*vw;
        #endif
        vW=(modelMatrix*vw).xyz;`);
    if (quick) {
      sh.vertexShader=`${HAZE}\n`+sh.vertexShader.replace('#include <shadowmap_pars_vertex>','#include <shadowmap_pars_vertex>\n'+QUICK).replace('#include <fog_vertex>','#include <fog_vertex>\n'+LIGHT.replace('GLOW',glow.toFixed(2)).replace('*.0135)',`*${(.0135*misty).toFixed(5)})`));
      sh.fragmentShader='varying vec3 vLight; varying vec4 vHaze;\n'+sh.fragmentShader
        .replace('#include <map_fragment>',LOD).replace('#include <normal_fragment_begin>','').replace('#include <normal_fragment_maps>','')
        .replace('#include <lights_lambert_fragment>','').replace('#include <lights_fragment_begin>','').replace('#include <lights_fragment_maps>','').replace('#include <lights_fragment_end>','reflectedLight.directDiffuse=diffuseColor.rgb*vLight;')
        .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vHaze.rgb,vHaze.a);');
      return;
    }
    sh.fragmentShader=`varying vec3 vW; ${HAZE}\n`+sh.fragmentShader
      .replace('#include <map_fragment>',LOD)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(vNormal);')
      .replace('#include <opaque_fragment>',`
        vec3 way=normalize(vW-cameraPosition); float far=length(vW-cameraPosition);
        outgoingLight+=diffuseColor.rgb*hex(255.,190.,96.)*${glow.toFixed(2)}*(.35+.65*pow(max(dot(way,normalize(sun)),0.),3.));
        #include <opaque_fragment>
        gl_FragColor.rgb=mix(gl_FragColor.rgb,haze(way),1.-exp(-max(0.,far-9.)*${(.0135*misty).toFixed(5)}));`);
  };
  m.customProgramCacheKey=()=>['groen',glow,wind,grass,quick,misty].join('|');
  return m;
}

// Een vorm uit losse blaadjes: elk een gebogen vlakje met een vak van het plaatje.
class Cards {
  constructor() { this.p=[]; this.n=[]; this.u=[]; this.c=[]; this.i=[]; }
  /* m = plek en stand; het vlak groeit van y = 0 omhoog. bow = hoe ver de top doorhangt. */
  card(m,w,h,[i,j],{ bow=0,up=0,tint=1,rows=2,normal }={}) {
    const at=this.p.length/3, o=V(), n=V(), q=new THREE.Matrix3().getNormalMatrix(m);
    for (let r=0; r<=rows; r++) for (const s of [-1,1]) {
      const v=r/rows; o.set(s*w/2,h*v,-bow*v*v+Math.abs(s)*0).applyMatrix4(m); this.p.push(o.x,o.y,o.z);
      if (normal) n.copy(normal); else n.set(s*.35,2*bow*v/h,1).applyMatrix3(q).normalize();
      if (up) n.lerp(V(0,1,0),up).normalize(); this.n.push(n.x,n.y,n.z);
      this.u.push(...cell(i,j,(s+1)/2,v)); const t=tint*(.72+.28*v); this.c.push(t,t,t);
      if (r<rows&&s<0) { const a=at+r*2; this.i.push(a,a+1,a+2,a+1,a+3,a+2); }
    }
    return this;
  }
  stick(points,r,sides=5,tint=1) {
    const g=wire(points,r,sides,points.length*3), at=this.p.length/3, P=g.attributes.position, N=g.attributes.normal, U=g.attributes.uv, n=P.count;
    const rows=points.length*3, line=new THREE.CatmullRomCurve3(points.map(p=>V(...p)));
    for (let k=0; k<n; k++) { const v=Math.floor(k/(sides+1))/rows, m=line.getPointAt(v), s=1-.62*v;
      this.p.push(m.x+(P.getX(k)-m.x)*s,m.y+(P.getY(k)-m.y)*s,m.z+(P.getZ(k)-m.z)*s); this.n.push(N.getX(k),N.getY(k),N.getZ(k)); this.u.push(...cell(0,1,U.getY(k),v)); this.c.push(tint,tint,tint); }
    for (const k of g.index.array) this.i.push(at+k);
    return this;
  }
  done() {
    const g=new THREE.BufferGeometry();
    for (const [k,a,s] of [['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3]]) g.setAttribute(k,new THREE.Float32BufferAttribute(a,s));
    g.setIndex(this.i); return g;
  }
}
const frame=(x,y,z,rx,ry,rz=0)=>new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),V(1,1,1));

const memo={}, once=(k,make)=>memo[k]??=make();
export const BROAD=[0,0];
// Een pluk blad voor op de hoop: drie bladtakken die uit één punt waaieren.
export const sprig=()=>once('sprig',()=>{ const c=new Cards(); for (let i=0; i<3; i++) c.card(frame(0,0,0,1.12+.22*rnd(i),i*2.1),.95,1,BROAD,{ bow:.2,up:.55,tint:.86+.2*rnd(i+4) }); return c.done(); });
// Een afgebroken tak van ongeveer een kilo: een krom stokje met blad aan het eind en opzij.
export const branch=()=>once('branch',()=>{
  const c=new Cards(), L=new THREE.CatmullRomCurve3([[-.5,.02,0],[-.2,.05,.03],[.12,.06,-.02],[.42,.12,.02]].map(p=>V(...p)));
  c.stick([[-.5,.02,0],[-.2,.05,.03],[.12,.06,-.02],[.42,.12,.02]],.021,6,1.25).stick([[-.12,.05,.02],[.05,.1,.16],[.2,.12,.27]],.009).stick([[.0,.05,0],[.14,.08,-.15],[.27,.07,-.26]],.009);
  const p=V();
  for (let i=0; i<7; i++) { L.getPointAt(.5+i*.075,p); c.card(frame(p.x,p.y,p.z,1.25+.3*rnd(i),1.57+(i%2?1:-1)*(.5+.4*rnd(i+3))),.3,.36,BROAD,{ bow:.07,up:.5,tint:.9+.25*rnd(i+8) }); }
  c.card(frame(.2,.12,.27,1.2,.8),.32,.36,BROAD,{ bow:.08,up:.5 }).card(frame(.27,.07,-.26,1.3,2.3),.32,.36,BROAD,{ bow:.08,up:.5 }).card(frame(.42,.12,.02,1.15,1.57),.34,.4,BROAD,{ bow:.09,up:.5,tint:1.1 });
  return c.done();
});
// Een grasplukje voor de hoop en voor in de slurf.
export const tuft=()=>once('tuft',()=>{ const c=new Cards(); for (let i=0; i<5; i++) c.card(frame(0,-.04,0,.3+.3*(i%2),i*1.26),.4,.52,BROAD,{ bow:.12,up:.4,tint:.9+.05*i }); return c.done(); });

// Schermacacia: een stam die zich vertakt, met platte lagen fijn loof erboven. Ongeveer zes meter hoog.
const acacia=()=>once('acacia',()=>{
  const c=new Cards(), pads=[[0,5.7,0,2.0],[2.3,5.35,.5,1.7],[-2.4,5.45,-.4,1.8],[.7,5.3,2.1,1.6],[-.6,5.35,-2.2,1.6],[3.7,4.9,-.7,1.2],[-3.8,5.0,.7,1.25],[-1.7,5.15,1.9,1.4],[1.9,5.1,-1.9,1.3]];
  c.stick([[0,-.1,0],[.12,.9,.04],[-.04,1.7,0],[.1,2.6,.05]],.2,8,.8);
  pads.forEach(([x,y,z,r],k)=>{
    const s=k%3, b=[.04+.03*s,1.5+.36*s,0];
    c.stick([b,[x*.28,b[1]+(y-b[1])*.42,z*.28],[x*.68,y-.55,z*.68],[x*.96,y-.08,z*.96]],.085-.004*k,5,.8);
    const n=Math.round(15*r);
    for (let i=0; i<n; i++) { const a=i*2.4+k, q=r*Math.sqrt((i+.5)/n), X=x+Math.sin(a)*q, Z=z+Math.cos(a)*q, Y=y+.34*(1-(q/r)**2)+.12*(rnd(i+k*9)-.5);
      const size=1.15+.4*rnd(i*3+k), flat=i%3===0?.35:1.2+.35*rnd(i+k), m=frame(X,Y,Z,flat,a+rnd(i)*2); m.multiply(new THREE.Matrix4().makeTranslation(0,-size/2,0));
      c.card(m,size,size*(i%3===0?.62:1),[1,0],{ rows:1,tint:.75+.45*(1-q/r)*rnd(i+2)+.2*(Y>y+.2),normal:V(Math.sin(a)*q/r*.7,1,Math.cos(a)*q/r*.7).normalize() }); }
  });
  return c.done();
});
// Alles wat vooraf in hapjes klaar kan, zie slow.js.
export const veldPieces=[flora,acacia,sprig,branch,tuft];
export function trees(parent,list) {
  const m=new THREE.InstancedMesh(acacia(),leafy({ glow:.32,clear:.34,quick:true }),list.length), o=new THREE.Object3D(), t=new THREE.Color();
  list.forEach(([x,z,s,turn],i)=>{ o.position.set(x,-.05,z); o.rotation.y=turn; o.scale.set(s,s*(.92+.16*rnd(i)),s); o.updateMatrix(); m.setMatrixAt(i,o.matrix); m.setColorAt(i,t.set(['#ffffff','#f3e6c8','#e4f0c8'][i%3])); });
  m.frustumCulled=false; m.castShadow=m.receiveShadow=false; parent.add(m);
  return m;
}

// Hoog droog gras, dichter bij en rond het dier korter. low(x, z) = 0..1: hoe kort het daar staat.
export function grasses(parent,count,low) {
  const c=new Cards(); for (let i=0; i<2; i++) c.card(frame(0,0,0,0,i*1.57+.3),1,1,[1,1],{ up:.86,bow:.06,rows:1 });
  const m=new THREE.InstancedMesh(c.done(),leafy({ glow:.42,wind:.11,grass:true,clear:.36,quick:true }),count), o=new THREE.Object3D(), t=new THREE.Color(), tints=['#fbf6e4','#f3e6bd','#e2cc98','#f6efcf','#c9c391'];
  // Van voor naar achter, dan hoeft de videokaart niet te tekenen wat toch achter ander gras verdwijnt.
  const depth=new Float32Array(count), order=Uint16Array.from(depth,(_,i)=>i), out=i=>1.0+64*((i+.5)/count)**1.62;
  for (let i=0; i<count; i++) depth[i]=Math.cos(i*2.39996)*out(i)+(rnd(i+9)-.5)*.6;
  order.sort((a,b)=>depth[b]-depth[a]);
  order.forEach((i,slot)=>{
    const a=i*2.39996, r=out(i), x=Math.sin(a)*r+(rnd(i)-.5)*.6, z=depth[i], s=(.46+.4*rnd(i+5))*(1+r*.03)*(.35+.65*(1-low(x,z)))*(.75+.5*noise(x*.35+4,1,z*.35));
    o.position.set(x,-.02,z); o.rotation.set(0,rnd(i+3)*tau,0); o.scale.set(s*1.15,s,s*1.15); o.updateMatrix(); m.setMatrixAt(slot,o.matrix); m.setColorAt(slot,t.set(tints[i%5]));
  });
  m.frustumCulled=false; m.receiveShadow=true; parent.add(m);
  return m;
}

/* Grond en groene hoop delen deze verf: ruis in meters, zodat niets uitrekt als de hoop groeit. */
export function earth(leaves=false,misty=.5) {
  const m=new THREE.MeshLambertMaterial({ vertexColors:!leaves,map:leaves?flora():null });
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,air);
    sh.vertexShader='varying vec3 vW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader=`varying vec3 vW; uniform float green; ${RUIS} ${HAZE}\n`+sh.fragmentShader
      .replace('#include <map_fragment>',leaves?`
        // Dieper in de hoop: donker, dicht blad in drie lagen over elkaar.
        vec3 deep=hex(38.,52.,20.);
        for (int i=0; i<4; i++) { float f=float(i); vec2 p=mat2(.8,-.6,.6,.8)*(vW.xz+vec2(vW.y*.7,-vW.y*.5))*(1.9+.35*f)+f*3.7, g=fract(p), id=floor(p);
          float a=h2(id+f)*6.283; vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*(g-.5)*1.25+.5; vec4 s=textureGrad(map,clamp(q,.02,.98)*.5,dFdx(p)*.6,dFdy(p)*.6);
          deep=mix(deep,s.rgb*(.4+.16*f)*(.8+.4*h2(id+7.)),smoothstep(.3,.6,s.a)); }
        diffuseColor.rgb=deep;`:`
        float v=n2(vW.xz*.55)*.5+n2(vW.xz*2.3)*.3+n2(vW.xz*vec2(13.,8.))*.2, fine=clamp(1.4-length(fwidth(vW.xz))*60.,0.,1.);
        diffuseColor.rgb*=.72+.56*v+(n2(vW.xz*vec2(46.,29.))-.5)*.34*fine;
        diffuseColor.rgb=mix(diffuseColor.rgb,hex(84.,102.,38.)*(.5+.9*v),green);`)
      .replace('#include <opaque_fragment>',`#include <opaque_fragment>
        vec3 way=normalize(vW-cameraPosition); float far=length(vW-cameraPosition);
        ${leaves?`gl_FragColor.rgb+=diffuseColor.rgb*.25; far=9.+(far-9.)*${misty.toFixed(2)};`:'far=9.+(far-9.)*(1.-.5*green);'}
        gl_FragColor.rgb=mix(gl_FragColor.rgb,haze(way),1.-exp(-max(0.,far-9.)*.0135));`);
  };
  m.customProgramCacheKey=()=>'aarde'+leaves+misty;
  return m;
}
export function plain(parent) {
  const pos=[],clr=[],idx=[],c=new THREE.Color(),rust=new THREE.Color('#9a5a38'),straw=new THREE.Color('#c9a262'),R=56,S=72;
  for (let i=0; i<=R; i++) for (let j=0; j<S; j++) {
    const r=150*(i/R)**2.4, a=j/S*tau, x=Math.sin(a)*r, z=Math.cos(a)*r, k=clamp(noise(x*.5+3,2,z*.5)*1.3-.15);
    pos.push(x,(noise(x*.4,7,z*.4)-.5)*.1*smooth(3,8,r),z); c.copy(rust).lerp(straw,clamp(k*.7+.35*smooth(4,11,r))); clr.push(c.r,c.g,c.b);
    if (i<R) { const p=i*S+j,q=i*S+(j+1)%S; idx.push(p,p+S,q,q,p+S,q+S); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); g.computeVertexNormals();
  const m=new THREE.Mesh(g,earth()); m.receiveShadow=true; m.frustumCulled=false; parent.add(m);
  return m;
}

// Bij onzinnig grote gokken liggen er tot aan de horizon bergen blad. Ze rijzen op uit de vlakte.
export function hills(parent) {
  const pos=[],idx=[],R=9,S=30;
  [[-17,-20,13,5.2],[17,-24,15,6.4],[-3,-46,22,8.5],[-42,-48,24,9.5],[40,-56,26,10.5],[8,-92,38,13],[-36,-100,40,15],[74,-104,40,15],[-82,-92,38,14]].forEach(([x,z,r,h],k)=>{
    const at=pos.length/3;
    for (let i=0; i<=R; i++) for (let j=0; j<S; j++) { const q=i/R,a=j/S*tau,e=r*(1+.3*(noise(Math.sin(a)*1.4+k*5,1,Math.cos(a)*1.4)-.5)),X=x+Math.sin(a)*q*e,Z=z+Math.cos(a)*q*e; pos.push(X,h*(1-q*q)**1.4+(noise(X*.4,4,Z*.4)-.5)*h*.2*(1-q*q)-.1,Z);
      if (i<R) { const p=at+i*S+j,w=at+i*S+(j+1)%S; idx.push(p,p+S,w,w,p+S,w+S); } }
  });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  const m=new THREE.Mesh(g,earth(true)); m.frustumCulled=false; m.visible=false; parent.add(m);
  return m;
}
