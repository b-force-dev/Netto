/* Onweer in een zomernacht: een wolkenlucht die van binnenuit licht krijgt, en één bliksem die tak voor tak verder kruipt.
   De wolken worden één keer uitgerekend (echte dikte, maanlicht en reliëf) en daarna alleen nog belicht. */
import * as THREE from 'three';
import { LAND } from '../land.js';
import { noise } from '../clay.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { HEX, dome, grit } from './optics.js';

const ONE='void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', QUAD=()=>new THREE.PlaneGeometry(2,2);
export const TONE='vec3 tone(vec3 c){ return 1.-exp(-c*1.3); }\n';
// Richting <-> plek op het wolkenplaatje. In het midden en laag bij de horizon is het fijner.
const MAP=`const float KA=1.7, AZ=1.55, KH=1.6, HI=1.25;
  vec2 toMap(vec3 d){ float az=atan(d.x,-d.z), h=asin(clamp(d.y,-1.,1.)); return vec2(.5+.5*asinh(KA*az)/asinh(KA*AZ),asinh(KH*max(h,0.))/asinh(KH*HI)); }
  vec3 fromMap(vec2 u){ float az=sinh((u.x*2.-1.)*asinh(KA*AZ))/KA, h=sinh(u.y*asinh(KH*HI))/KH; return vec3(sin(az)*cos(h),sin(h),-cos(az)*cos(h)); }\n`;
const GLOBE=`vec2 toMap(vec3 d){ return vec2(.5+atan(d.x,d.z)/6.2831853,.5+asin(clamp(d.y,-1.,1.))/3.1415927); }
  vec3 fromMap(vec2 u){ float a=(u.x-.5)*6.2831853, h=(u.y-.5)*3.1415927; return vec3(sin(a)*cos(h),sin(h),cos(a)*cos(h)); }\n`;

/* ---------- wolken ---------- */
// Bolletjesruis in een blokje dat naadloos herhaalt: grove bollen in r, fijnere in g.
function foam(n=48) {
  const d=new Uint8Array(n*n*n*2);
  [5,11].forEach((m,c)=>{
    const P=new Float32Array(m*m*m*3); for (let i=0; i<P.length; i++) P[i]=.1+.8*rnd(i*1.31+c*77+5);
    const near=Array.from({ length:n },(_,x)=>{ const u=(x+.5)/n*m, i=Math.floor(u); return [u,[i-1,i,i+1].map(a=>[a,(a+m)%m])]; });
    for (let z=0,q=c; z<n; z++) for (let y=0; y<n; y++) for (let x=0; x<n; x++,q+=2) {
      let best=9; const [u,I]=near[x], [v,J]=near[y], [w,K]=near[z];
      for (const [k,k1] of K) for (const [j,j1] of J) for (const [i,i1] of I) { const o=(i1+m*(j1+m*k1))*3, a=i+P[o]-u, b=j+P[o+1]-v, e=k+P[o+2]-w, r=a*a+b*b+e*e; if (r<best) best=r; }
      d[q]=255*clamp(1-Math.sqrt(best)*.92);
    }
  });
  const t=new THREE.Data3DTexture(d,n,n,n); t.format=THREE.RGFormat; t.minFilter=t.magFilter=THREE.LinearFilter; t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping; t.unpackAlignment=1; t.needsUpdate=true;
  return t;
}
/* Kilometers. Een grote donderkop midden rechts met een aambeeld dat over ons heen waaiert, en kleinere torens in de verte.
   Uit de bak: 0 = maanlicht, zijlicht van de lucht, dekking, afstand. 1 = helling opzij en omhoog, reliëf, hoe dun de rand is. */
const BLOBS=[[1.8,3.6,-30,6.2,2.6,4.6],[-.6,5.4,-30,4.2,2.6,3.8],[3.6,6.4,-31,3.9,3.0,3.6],[1.4,8.3,-30,3.0,2.5,2.9],[-3.6,3.2,-29,2.8,1.8,2.6],[6.9,3.7,-31,2.7,2.0,2.6],
  [-17.5,3.2,-40,4.6,2.2,4],[-19,5.2,-41,2.7,2.3,2.6],[-14.6,3.4,-39,2.3,1.5,2],[19.5,3.6,-38,4.4,2.6,4],[21,6.2,-39,3.0,2.7,2.8],[17.4,4.6,-38,2.2,1.9,2],[-33,3.8,-30,6,3,5],[-31,6.6,-31,3.2,2.6,3],[36,3.4,-26,6,2.8,5],[-7,1.9,-50,14,1.1,5],[14,1.8,-52,16,1.0,5]];
const COOK=`precision highp sampler3D; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; in vec2 vUv; uniform sampler3D uFoam; ${MAP}
  float shape(vec3 p){ float d=1e3; float k=1.0;
    ${BLOBS.map(b=>`{ vec3 q=(p-vec3(${b.slice(0,3).map(v=>v.toFixed(2))}))/vec3(${b.slice(3).map(v=>v.toFixed(2))}); float e=(length(q)-1.)*${Math.min(...b.slice(3)).toFixed(2)}; float h=clamp(.5+.5*(d-e)/k,0.,1.); d=mix(d,e,h)-k*h*(1.-h); }`).join('\n')}
    // Het aambeeld: een platte, uitwaaierende plaat hoog boven de toren, dichterbij en naar rechts gewaaid.
    vec3 a=(p-vec3(5.,10.6,-23.))/vec3(25.,1.5,17.); float e=(length(a)-1.)*1.8; float h=clamp(.5+.5*(d-e)/1.6,0.,1.); d=mix(d,e,h)-1.6*h*(1.-h);
    return max(d,(1.75+.25*sin(p.x*.9)-p.y)*.9); }
  float bumps(vec3 p){ vec3 q=p; return texture(uFoam,q*.052).r*1.05+texture(uFoam,q*.118+.3).r*.62+texture(uFoam,q*.21+.6).g*.34+texture(uFoam,q*.47+.1).g*.17; }
  float fieldOf(vec3 p){ float s=shape(p), flatten=smoothstep(8.6,10.2,p.y); return s+1.16-bumps(p*vec3(1.-.45*flatten,1.+.5*flatten,1.-.45*flatten))*mix(1.05,.95,flatten); }
  void main(){
    vec3 d=fromMap(vUv), moon=normalize(vec3(-.62,.55,-.30)); float t=11., T=1., M=0., A=0., D=0., W=0.; vec3 N=vec3(0.); float R=0.;
    float j=fract(sin(dot(vUv,vec2(12.9898,78.233))*417.)*43758.5453);
    for (int i=0; i<100; i++) {
      vec3 p=d*t; float f=fieldOf(p);
      if (f<.06) { float dens=smoothstep(.06,-.42,f)*2.6, step_=.17, a=1.-exp(-dens*step_*2.2);
        float s1=fieldOf(p+moon*.45), s2=fieldOf(p+moon*1.25), s3=fieldOf(p+moon*2.8), shade=exp(-(max(0.,-s1)*1.5+max(0.,-s2)*1.3+max(0.,-s3)*.8));
        float w=T*a; { float e=.20; N+=w*vec3(fieldOf(p+vec3(e,0.,0.))-f,fieldOf(p+vec3(0.,e,0.))-f,fieldOf(p+vec3(0.,0.,e))-f); }
        M+=w*shade; A+=w*clamp(.25+.75*smoothstep(1.,11.,p.y)+max(-.35,f*.6),0.,1.); D+=w*t; R+=w*clamp(bumps(p)*.62-.35,0.,1.); W+=w; T*=1.-a; t+=step_*(.92+.16*j);
        if (T<.015) break; }
      else t+=max(.10,f*.66);
      if (t>74.) break;
    }
    float cover=1.-T; vec3 n=normalize(N+1e-5), r=normalize(vec3(-d.z,0.,d.x)), u=cross(r,d); W=max(W,1e-4);
    o0=vec4(sqrt(clamp(M/W,0.,1.)),sqrt(clamp(A/W,0.,1.)),cover,clamp(D/W/74.,0.,1.));
    o1=vec4(dot(n,r)*.5+.5,dot(n,u)*.5+.5,clamp(R/W,0.,1.),smoothstep(.0,.9,T*cover*4.));
  }`;
let baked;
function cook(r) {
  if (baked) return baked;
  const t=new THREE.WebGLRenderTarget(2048,768,{ count:2,depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter }), scene=new THREE.Scene(), cam=new THREE.Camera(), foamy=foam();
  scene.add(new THREE.Mesh(QUAD(),new THREE.ShaderMaterial({ glslVersion:THREE.GLSL3,depthTest:false,uniforms:{ uFoam:{ value:foamy } },vertexShader:'out '+'vec2 vUv; '+ONE,fragmentShader:COOK }))); scene.children[0].frustumCulled=false;
  const old=r.getRenderTarget(); r.setRenderTarget(t); r.clear(); r.render(scene,cam); r.setRenderTarget(old); foamy.dispose();
  return baked=t;
}

/* ---------- de vorm van de bliksem ----------
   Punten op een bol om de oorsprong heen, met hun buren. De kortste weg naar elk punt vormt vanzelf een boom die vertakt zoals een echte ontlading.
   birth = hoe ver de bliksem gekropen moet zijn voordat dit stukje er is. */
function web(start,s0,s1,reach,ok,seed,late=0,lean=1.1) {
  const c=V(...start).normalize(), X=V(0,1,0).cross(c).normalize(), Y=c.clone().cross(X), P=[c.clone()], gap=[s0]; let q=0, next=1, k=0;
  for (let a=.0005; a<reach; a+=.001) { const s=s0+s1*a; q+=tau*Math.sin(a)/(s*s)*.001; while (q>next) { next++; k++; const turn=k*2.39996+(rnd(k+seed)-.5)*.5, b=Math.max(s0*.5,a+(rnd(k*3+seed)-.5)*s*.8), v=c.clone().multiplyScalar(Math.cos(b)).addScaledVector(X,Math.cos(turn)*Math.sin(b)).addScaledVector(Y,Math.sin(turn)*Math.sin(b)); if (ok(v)) { P.push(v); gap.push(s); } } }
  // Buren zoeken via vakjes.
  const N=P.length, near=Array.from({ length:N },()=>[]), order=P.map((_,i)=>i).sort((a,b)=>P[a].x-P[b].x), max=s0+s1*reach;
  for (let a=0; a<N; a++) { const i=order[a], p=P[i]; for (let b=a+1; b<N; b++) { const j=order[b], o=P[j], w=Math.min(gap[i],gap[j])*1.75; if (o.x-p.x>max*1.75) break; const y=o.y-p.y, z=o.z-p.z, x=o.x-p.x, l=x*x+y*y+z*z; if (l<w*w) { const d=Math.sqrt(l), e=rnd(i*7.7+j*3.1+seed), h=noise(p.x*7+seed,p.y*9+5,p.z*7), out=Math.acos(clamp(p.dot(c),-1,1)), cost=d*(.55+1.6*e*e*e+lean*Math.abs(y)/d+2.6*h*h+(out<.055&&noise((p.x+o.x-2*c.x)*26+seed,(p.y+o.y-2*c.y)*26,3)>.45?2.6:0)); near[i].push([j,cost]); near[j].push([i,cost]); } } }
  // Kortste wegen (met een eenvoudige hoop).
  const far=new Float64Array(N).fill(1e9), from=new Int32Array(N).fill(-1), heap=[[0,0]], done=[]; far[0]=0;
  while (heap.length) { const [d,i]=heap[0], last=heap.pop(); if (heap.length) { let a=0; heap[0]=last; for (;;) { let b=2*a+1; if (b>=heap.length) break; if (b+1<heap.length&&heap[b+1][0]<heap[b][0]) b++; if (heap[a][0]<=heap[b][0]) break; [heap[a],heap[b]]=[heap[b],heap[a]]; a=b; } }
    if (d>far[i]) continue; done.push(i); for (const [j,w] of near[i]) if (d+w<far[j]) { far[j]=d+w; from[j]=i; heap.push([d+w,j]); let a=heap.length-1; while (a&&heap[(a-1)>>1][0]>heap[a][0]) { const b=(a-1)>>1; [heap[a],heap[b]]=[heap[b],heap[a]]; a=b; } } }
  const flow=new Float64Array(N).fill(1); for (let a=done.length-1; a>0; a--) flow[from[done[a]]]+=flow[done[a]];
  const birth=new Float64Array(N), list=[], mid=V(), side=V(); birth[0]=late;
  for (const i of done) { const p=from[i]; if (p<0) continue; const thin=clamp(1-Math.log2(flow[i])/4.2), own=far[i]*(1+thin*(.25+2.3*rnd(i*5.3+seed)))+late; birth[i]=Math.max(birth[p]+(far[i]-far[p]),own);
    // Elk stuk krijgt nog twee knikken.
    const wide=.16+.84*Math.min(1,(flow[i]/520)**.42), a=P[p], b=P[i], l=a.distanceTo(b); let pts=[a,b];
    for (let d=0; d<2; d++) { const out=[pts[0]]; for (let q=1; q<pts.length; q++) { mid.addVectors(pts[q-1],pts[q]).multiplyScalar(.5); side.subVectors(pts[q],pts[q-1]).cross(mid).normalize(); out.push(mid.clone().addScaledVector(side,(rnd(i*11+d*5+q*3+seed)-.5)*l*.42/(d+1)).normalize(),pts[q]); } pts=out; }
    for (let q=1; q<pts.length; q++) list.push([pts[q-1],pts[q],birth[p]+(birth[i]-birth[p])*(q-.5)/(pts.length-1),wide,l/4]);
  }
  return list;
}

/* ---------- tekenen ----------
   sky: oneindig ver weg, achter alles. Anders ligt het web op een bol met straal 1 in het eigen assenstelsel. */
function bolts(parent,list,u,sky) {
  list.sort((a,b)=>a[2]-b[2]);
  const n=list.length, A=new Float32Array(n*3), B=new Float32Array(n*3), K=new Float32Array(n*3);
  list.forEach(([a,b,t,w],i)=>{ a.toArray(A,i*3); b.toArray(B,i*3); K.set([t,w,rnd(i)],i*3); });
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]);
  for (const [name,v] of [['aA',A],['aB',B],['aK',K]]) g.setAttribute(name,new THREE.InstancedBufferAttribute(v,3)); g.instanceCount=0;
  const own={ ...u,uWide:{ value:.02 },uCore:{ value:.0011 } };
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:own,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
    vertexShader:`attribute vec3 aA, aB, aK; uniform float uFront, uWide, uCore, uTime; varying vec2 q; varying vec4 f; varying vec3 vD;
      void main(){ float age=(uFront-aK.x)/max(.02,uFront*.16), live=clamp(age,0.,1.), old=smoothstep(.5,4.,age); live*=live*(3.-2.*live);
        ${sky?'mat3 M=mat3(viewMatrix); vec3 a=M*aA, b=M*aB; float da=1., db=1.; bool gone=max(a.z,b.z)>-.12;':'vec3 a=(modelViewMatrix*vec4(aA*1.006,1.)).xyz, b=(modelViewMatrix*vec4(aB*1.006,1.)).xyz; float da=-a.z, db=-b.z; bool gone=min(da,db)<.05;'}
        vec2 pa=a.xy/max(.01,-a.z), pb=b.xy/max(.01,-b.z), s=pb-pa; float l=length(s)+1e-6; vec2 d=s/l, n=vec2(-d.y,d.x); float w=aK.y*(.62+.38*old), R=uWide*(.22+.78*w)*live;
        vec2 p=mix(pa,pb,position.y)+(n*position.x+d*(position.y*2.-1.))*R; float z=mix(da,db,position.y);
        q=vec2(position.y*l+(position.y*2.-1.)*R,position.x*R); f=vec4(l,live*(.80+.20*sin(uTime*.9+aK.z*6.+aK.x*30.)),uCore*(.30+.95*w),R); vD=${sky?'transpose(M)*vec3(p,-1.)':'normalize(mix(aA,aB,position.y))'};
        gl_Position=gone||live<=0.?vec4(2.,2.,2.,1.):projectionMatrix*vec4(p*z,-z,1.);${sky?' gl_Position.z=gl_Position.w*.99999;':''} }`,
    fragmentShader:`varying vec2 q; varying vec4 f; varying vec3 vD; uniform float uSoft; ${TONE} ${sky?`uniform sampler2D uCloud, uForm; ${MAP}`:''}
      void main(){ float d=length(vec2(max(max(-q.x,q.x-f.x),0.),q.y)), px=max(fwidth(q.y),1e-6), w=max(f.z,px*.5), halo=pow(max(0.,1.-d/f.w),2.4), hot=smoothstep(w+px*.7,max(0.,w-px*.6),d)*min(1.,f.z/(px*.42)), veil=1.;
        ${sky?`vec2 m=toMap(normalize(vD)); vec4 c0=texture2D(uCloud,m), c1=texture2D(uForm,m); float deep=c0.z*smoothstep(.30,.62,c1.z); veil=mix(1.,.40,deep);`:''}
        vec3 c=vec3(2.3,2.35,3.)*hot*veil+vec3(.50,.36,1.35)*halo*.50*veil+vec3(1.,.86,1.9)*pow(halo,4.)*.85*veil;
        gl_FragColor=vec4(tone(c*f.y*uSoft),1.);
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled=false; m.renderOrder=sky?-9:6; parent.add(m);
  // Hoeveel stukjes al geboren zijn.
  return { mesh:m,uniforms:own,show(front) { let a=0, b=n; while (a<b) { const c=(a+b)>>1; list[c][2]<front?a=c+1:b=c; } g.instanceCount=a; m.visible=a>0; } };
}
/* Het licht dat de bliksem op zijn omgeving geeft, als klein vaag plaatje: r dichtbij, g ver uitgesmeerd. */
function glowMap(list,map,u,near,wide,every=4) {
  const some=[]; for (let i=0; i<list.length; i+=every) { const [a,b,t,w,l]=list[i]; some.push([a,t,w*l*every]); } some.sort((a,b)=>a[1]-b[1]);
  const n=some.length, C=new Float32Array(n*3), K=new Float32Array(n*2); some.forEach(([a,t,w],i)=>{ a.toArray(C,i*3); K.set([t,w],i*2); });
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('aC',new THREE.InstancedBufferAttribute(C,3)); g.setAttribute('aK',new THREE.InstancedBufferAttribute(K,2)); g.instanceCount=n;
  const target=new THREE.WebGLRenderTarget(128,64,{ type:THREE.HalfFloatType,depthBuffer:false }), scene=new THREE.Scene(), cam=new THREE.Camera();
  if (map===GLOBE) target.texture.wrapS=THREE.RepeatWrapping;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:{ uFront:u.uFront },depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
    vertexShader:`attribute vec3 aC; attribute vec2 aK; uniform float uFront; varying vec2 vM; varying vec3 vC; varying float k; ${map}
      void main(){ k=aK.y*smoothstep(0.,1.,(uFront-aK.x)/max(.02,uFront*.16)); vC=aC; vec2 m=toMap(aC), e=toMap(normalize(aC+vec3(0.,.02,0.)))-m; vec2 r=${map===GLOBE?`vec2(${(wide*2.2/tau).toFixed(3)}/max(.18,sqrt(1.-aC.y*aC.y)),${(wide*2.2/Math.PI).toFixed(3)})`:`vec2(${(wide*2.2*.62).toFixed(3)},${(wide*2.2*1.15).toFixed(3)})`}; vM=m+position.xy*r; gl_Position=k>0.?vec4(vM*2.-1.,0.,1.):vec4(2.); }`,
    fragmentShader:`varying vec2 vM; varying vec3 vC; varying float k; ${map} void main(){ vec3 e=fromMap(vM)-vC; float d=dot(e,e); gl_FragColor=vec4(k*exp(-d*${(1/near**2).toFixed(1)})*${(.08/near**2).toFixed(3)},k*exp(-d*${(1/wide**2).toFixed(1)})*${(.08/wide**2).toFixed(3)},0.,1.); }` })); m.frustumCulled=false; scene.add(m);
  let was=-1;
  return { texture:target.texture,draw(r) { const f=u.uFront.value; if (f===was) return; was=f; let a=0, b=n; while (a<b) { const c=(a+b)>>1; some[c][1]<f?a=c+1:b=c; } g.instanceCount=Math.max(1,a); const old=r.getRenderTarget(); r.setRenderTarget(target); r.clear(); r.render(scene,cam); r.setRenderTarget(old); } };
}

/* ---------- de lucht ---------- */
const SKY=`uniform sampler2D uCloud, uForm, uLight, uGrit; uniform float uTime, uSpace, uIdle, uPower; ${HEX} ${TONE} ${MAP}
  vec3 stars(vec3 d,float n){ vec3 a=abs(d); vec2 g=(a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z)*n, id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), e=fract(b*91.7);
    return mix(vec3(.72,.82,1.),vec3(1.,.90,.78),e)*smoothstep(.085,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.35+b*b*b))*step(.70,b)*(.8+.2*sin(uTime*.8+b*60.)); }
  vec2 lit(vec2 m){ return 1.-exp(-texture2D(uLight,m).rg*vec2(.17,.24)*uPower); } // het licht loopt nooit vol, zodat de bliksem zelf het felst blijft
  vec3 heaven(vec3 d){
    float h=max(d.y,0.), az=atan(d.x,-d.z), west=exp(-pow((az+.42)/.75,2.));
    vec3 c=mix(hex(74.,84.,140.),hex(196.,128.,112.),west*.72); c=mix(c,mix(hex(46.,60.,124.),hex(104.,92.,140.),west*.8),smoothstep(0.,.07,h)); c=mix(c,hex(26.,36.,96.),smoothstep(.04,.22,h)); c=mix(c,hex(11.,16.,56.),smoothstep(.16,.62,h));
    vec3 star=stars(d,44.)+stars(d.yzx,80.)*.45; c+=star*smoothstep(.03,.22,h)*.8;
    float milky=exp(-pow(dot(d,normalize(vec3(.75,.35,.46)))/.16,2.)); c+=hex(120.,124.,190.)*.10*milky*(.5+texture2D(uGrit,vec2(az,h)*.6).r);
    vec2 m=toMap(d+vec3(0.,0.,0.)); vec4 a=texture2D(uCloud,m), b=texture2D(uForm,m); vec2 light=lit(m), e=vec2(.012,.024);
    vec2 slope=vec2(dot(lit(m+vec2(e.x,0.))-lit(m-vec2(e.x,0.)),vec2(.5,1.)),dot(lit(m+vec2(0.,e.y))-lit(m-vec2(0.,e.y)),vec2(.5,1.))); vec2 n=b.xy*2.-1.;
    // Fijne pluizen, zodat de randen ook van dichtbij wolk blijven.
    float fine=texture2D(uGrit,vec2(az*1.9,h*2.6)*1.7).g*.6+texture2D(uGrit,vec2(az*1.9,h*2.6)*4.3).r*.4-.5; float cover=clamp(a.z+fine*1.1*a.z*(1.-a.z)*2.,0.,1.), moon=a.x*a.x, open=a.y*a.y;
    vec3 q=hex(27.,33.,78.)*(.22+.88*open)*(1.+fine*.5)+hex(150.,168.,228.)*moon*(.36+fine*.25)+hex(200.,212.,255.)*b.w*.12;
    // Zonder gok gloeit het diep in de grote wolk, heel langzaam op en neer.
    vec2 g=(vec2(az,h)-vec2(.075,.135))/vec2(.10,.062), g2=(vec2(az,h)-vec2(-.43,.09))/vec2(.09,.05), g3=(vec2(az,h)-vec2(.50,.10))/vec2(.08,.06); float ember=exp(-dot(g,g))*(.85+.15*sin(uTime*.45))+.55*exp(-dot(g2,g2))*(.8+.2*sin(uTime*.31+2.))+.45*exp(-dot(g3,g3))*(.8+.2*sin(uTime*.27+4.));
    float lump=mix(smoothstep(.75,.18,b.z),.62,smoothstep(.24,.36,h)); q+=hex(150.,120.,255.)*ember*uIdle*(.10+1.15*lump*lump)*.95;
    // Het licht van de bliksem zit in de wolk: plooien gloeien, dikke bulten ervoor blijven donkerder, en bulten vangen licht van opzij.
    float side=dot(n,slope)*1.6*(1.-.9*smoothstep(.20,.32,h)); vec3 near=vec3(.92,.86,1.5), wide=vec3(.44,.34,1.10);
    q+=near*light.r*(.06+.55*lump*lump)+wide*light.g*(.05+.80*lump*lump+.25*fine*lump)+vec3(.66,.56,1.30)*max(0.,side)*.75;
    q=mix(q,c,smoothstep(.30,1.05,a.w)*.55*(1.-.35*clamp(light.g,0.,1.)));
    c+=wide*light.g*.22; c=mix(c,q,cover);
    // Laag boven het land hangt regen en nevel.
    float rain=exp(-pow((az-.06)/.17,2.))*smoothstep(.075,.03,h)*(.6+.8*texture2D(uGrit,vec2(az*2.4-h*1.2,.3)).r); c=mix(c,hex(40.,48.,96.)+wide*light.g*.5,rain*.55);
    c=mix(c,mix(hex(64.,72.,124.),hex(150.,108.,116.),west*.7)+wide*light.g*.42,exp(-h*34.)*.72);
    if (uSpace>0.) c=mix(c,hex(4.,6.,24.)+stars(d,34.)*1.1+stars(d.yzx,70.)*.5+hex(60.,60.,120.)*.16*milky,uSpace);
    return tone(c); }\n`;

/* front: hoe ver de bliksem in de lucht gekropen is, round: hoe ver over de aarde. */
export function thunder(root,ground,space) {
  const u={ uTime:{ value:0 },uFront:{ value:0 },uIdle:{ value:1 },uPower:{ value:1 },uSpace:{ value:0 },uSoft:{ value:1 },uCloud:{ value:null },uForm:{ value:null },uLight:{ value:null },uGrit:{ value:grit() } };
  const first=[Math.sin(.045),.142,-Math.cos(.045)], ok=v=>v.y>.012&&v.z<.25;
  const net=[...web(first,.0095,.034,1.45,ok,3),...web([Math.sin(.20),.30,-1],.016,.040,1.45,ok,41,.42)], sky=bolts(ground,net,u,true), light=glowMap(net,MAP,u,.045,.19); u.uLight.value=light.texture;
  const shell=dome(root,SKY,u);
  let world;
  // De aarde wordt pas gemaakt als iemand zo hoog gokt.
  const planet=()=>world??=earth(space,u);
  return { u,sky,shell,planet,
    cook(r) { if (!u.uCloud.value) { const t=cook(r); u.uCloud.value=t.textures[0]; u.uForm.value=t.textures[1]; } light.draw(r); if (space.visible) planet().light.draw(r); } };
}

/* ---------- de aarde bij nacht ---------- */
export function lands() {
  const c=document.createElement('canvas'), W=c.width=2048, H=c.height=1024, x=c.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,W,H); x.beginPath();
  for (const ring of LAND.split('|')) { const v=ring.split(' ').map(Number); let a=0, b=0; for (let i=0; i<v.length; i+=2) { a+=v[i]; b+=v[i+1]; const X=(a/4+180)/360*W, Y=(90-b/4)/180*H; i?x.lineTo(X,Y):x.moveTo(X,Y); } x.closePath(); }
  x.fillStyle='#fff'; x.fill(); const t=new THREE.CanvasTexture(c); t.wrapS=THREE.RepeatWrapping; t.anisotropy=8; return t;
}
function earth(parent,all) {
  const u={ ...all,uFront:{ value:0 },uSoft:{ value:1 },uLand:{ value:lands() },uGlow:{ value:null },uAll:{ value:0 } }, a=-58*Math.PI/180, b=-24*Math.PI/180, start=[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)];
  const list=web(start,.030,.012,3.13,()=>true,9,0,0), net=bolts(parent,list,u,false), light=glowMap(list,GLOBE,u,.055,.22,5); u.uGlow.value=light.texture;
  const ball=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 vP, vN, vV; void main(){ vP=position; vN=normalize(normalMatrix*position); vec4 e=modelViewMatrix*vec4(position,1.); vV=-e.xyz; gl_Position=projectionMatrix*e; }',
    fragmentShader:`varying vec3 vP, vN, vV; uniform sampler2D uLand, uGlow, uGrit; uniform float uTime, uAll; ${HEX} ${TONE} ${GLOBE}
      vec3 grain(vec3 p,float s){ vec3 w=pow(abs(p),vec3(4.)); w/=w.x+w.y+w.z; return texture2D(uGrit,p.yz*s).rga*w.x+texture2D(uGrit,p.xz*s+.3).rga*w.y+texture2D(uGrit,p.xy*s+.6).rga*w.z; }
      void main(){ vec3 p=normalize(vP), n=normalize(vN), v=normalize(vV); vec2 m=toMap(p); float land=smoothstep(.35,.65,textureGrad(uLand,m,dFdx(p.xy)*.2,dFdy(p.xy)*.2).r); vec3 g=grain(p,.55), k=grain(p,2.1), f=grain(p,9.);
        vec2 L=texture2D(uGlow,m).rg; float moon=pow(clamp(dot(n,normalize(vec3(-.75,.55,.35))),0.,1.),1.2), cloud=smoothstep(.47,.70,grain(p+vec3(uTime*.0012,0.,0.)+(g-.5)*.10,.9).r*.62+k.g*.30+f.r*.08);
        vec3 c=mix(mix(hex(10.,20.,62.),hex(20.,40.,92.),k.r),mix(hex(34.,52.,62.),hex(84.,84.,82.),smoothstep(.35,.65,g.g)),land), town=hex(255.,176.,92.)*land*smoothstep(.62,.80,f.g*.6+f.r*.5)*smoothstep(.40,.60,k.r);
        vec3 lit=hex(120.,140.,220.)*(.16+.85*moon)+vec3(.92,.84,1.55)*(1.-exp(-L.r*.10))*.95+vec3(.50,.42,1.15)*(1.-exp(-L.g*.16))*.80;
        c=c*(lit*2.1)+town*1.5*(1.-cloud)*(1.-clamp(L.g*.1,0.,.7)); c=mix(c,hex(196.,204.,236.)*lit*(.75+.5*k.r),cloud*.86);
        float rim=pow(1.-max(dot(n,v),0.),3.); c+=(hex(90.,120.,255.)*(.45+moon*.8)+vec3(.62,.5,1.4)*(1.-exp(-L.g*.2))*.5)*rim;
        gl_FragColor=vec4(tone(c),1.);
        #include <colorspace_fragment>
      }` }));
  const air=new THREE.Mesh(new THREE.SphereGeometry(1.09,64,48),new THREE.ShaderMaterial({ uniforms:u,side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 vN, vV; void main(){ vN=normalize(normalMatrix*position); vec4 e=modelViewMatrix*vec4(position,1.); vV=-e.xyz; gl_Position=projectionMatrix*e; }',
    fragmentShader:`varying vec3 vN, vV; uniform float uAll; ${HEX} void main(){ float e=max(0.,-dot(normalize(vN),normalize(vV))); vec3 q=mix(hex(70.,100.,255.)*.7,vec3(.62,.50,1.5)*1.25,uAll); gl_FragColor=vec4(q*pow(e/.398,4.)*.62,1.);
      #include <colorspace_fragment>
    }` }));
  parent.add(ball,air);
  return { u,net,light };
}
