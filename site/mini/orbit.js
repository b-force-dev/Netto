/* De aarde, de maan en een planeet met ringen, voor een steen die niet meer wil stoppen. De aarde heeft straal 10 en ligt op de oorsprong.
   Het spoor windt zich om de aarde als een baan van een satelliet en springt daarna van hemellichaam naar hemellichaam. */
import * as THREE from 'three';
import { LAND } from '../land.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { HEX, grit } from './optics.js';

const mix=(a,b,k)=>a+(b-a)*k, R=10, MOST=2600, LIGHT=V(-.55,.42,.72).normalize(), SUNLIT=`vec3(${LIGHT.toArray().map(v=>v.toFixed(4))})`;
let map;
function world() {
  if (map) return map; const W=2048, H=1024, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,W,H); x.fillStyle='#fff'; x.beginPath();
  for (const ring of LAND.split('|')) { const v=ring.split(' ').map(Number); let a=0, b=0; for (let i=0; i<v.length; i+=2) { a+=v[i]; b+=v[i+1]; x[i?'lineTo':'moveTo']((a/4+180)/360*W,(90-b/4)/180*H); } x.closePath(); } x.fill();
  map=new THREE.CanvasTexture(c); map.wrapS=THREE.RepeatWrapping; map.anisotropy=8; return map;
}
const shader=(uniforms,fragment,more={})=>new THREE.ShaderMaterial({ uniforms:{ uGrit:{ value:grit() },...uniforms },vertexShader:'varying vec3 o, n, w; void main(){ o=position; n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
  fragmentShader:`varying vec3 o, n, w; uniform sampler2D uGrit; uniform float uTime; uniform mat4 modelMatrix; ${HEX} ${fragment}`,...more });
const air=(r,color)=>new THREE.Mesh(new THREE.SphereGeometry(r,64,40),shader({},`void main(){ vec3 d=normalize(w-cameraPosition); float k=pow(clamp(dot(normalize(n),d)*2.1,0.,1.),3.2), day=smoothstep(-.7,.8,dot(normalize(n),${SUNLIT})); gl_FragColor=vec4(${color}*k*(.12+.95*day),1.); }`,{ side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending }));

export function orbit(parent,u) {
  const all=new THREE.Group(); parent.add(all);
  const ball=(r,mat,seg=96)=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(r,seg,seg*.6|0),mat); return m; };
  const earth=ball(R,shader({ map:{ value:world() },uTime:u.uTime },`uniform sampler2D map; void main(){ vec3 p=normalize(o), N=normalize(n), d=normalize(w-cameraPosition); vec2 q=vec2(atan(p.x,p.z)/6.28319+.5,p.y*.5+.5); float lat=asin(p.y)/1.5708; q.y=lat*.5+.5;
      vec2 e=vec2(atan(p.x,p.z),lat*1.57); float a=texture2D(uGrit,e*.62).r, b=texture2D(uGrit,e*2.1).g, l=smoothstep(.36,.64,textureGrad(map,q,vec2(1./2048.,0.),vec2(0.,1./1024.)).r+(b-.5)*.25), h=abs(lat);
      vec3 sea=mix(hex(10.,58.,118.),hex(24.,120.,160.),a*.7+.3*b), low=mix(hex(58.,112.,58.),hex(126.,146.,74.),b), dry=mix(hex(196.,158.,98.),hex(224.,190.,132.),b), g=mix(low,dry,smoothstep(.10,.20,h+.14*(a-.5))*smoothstep(.42,.30,h+.10*(b-.5))); g=mix(g,hex(92.,116.,84.),smoothstep(.45,.6,h)); g=mix(g,hex(236.,242.,248.),smoothstep(.70,.80,h+.12*(a-.5)));
      vec3 c=mix(sea,g,l); c=mix(c,hex(236.,242.,248.),smoothstep(.86,.90,h+.05*b)); vec2 s=e*vec2(.40,.72)+vec2(uTime*.0012,0.), t=texture2D(uGrit,e*.30+.2).rg-.5; float cl=texture2D(uGrit,s+t*.45).r*.6+texture2D(uGrit,s*2.7+t*.8).g*.4; cl=smoothstep(.50,.70,cl);
      float sun=dot(N,${SUNLIT}), day=smoothstep(-.12,.55,sun), rim=pow(1.-max(dot(-d,N),0.),3.); c=mix(c,vec3(1.),cl*.86);
      c*=mix(vec3(.025,.035,.09),vec3(1.12,1.06,.98),day)+hex(255.,150.,90.)*.34*exp(-pow((sun-.06)*5.,2.)); c+=hex(96.,176.,255.)*rim*(.15+.85*day)*.9; gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`)); earth.rotation.y=.55; all.add(earth,air(R*1.09,'vec3(.20,.50,1.)'));
  const moon=ball(2.2,shader({ uTime:u.uTime },`void main(){ vec3 p=normalize(o), N=normalize(n); vec2 e=vec2(atan(p.x,p.z)*.5,p.y); float a=texture2D(uGrit,e*.31+.1).r, b=texture2D(uGrit,e*.9).b, c1=texture2D(uGrit,e*2.4).g; N=normalize(N+(vec3(texture2D(uGrit,e*1.3).r,texture2D(uGrit,e*1.3+.4).g,b)-.5)*.42); vec3 c=mix(hex(116.,116.,128.),hex(222.,216.,206.),a*.55+.35*b+.25*c1)*mix(.72,1.,smoothstep(.36,.52,a)); c*=.05+1.12*smoothstep(-.05,.9,dot(N,${SUNLIT})); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`),64), giant=new THREE.Group(); all.add(moon,giant);
  giant.add(ball(4.6,shader({ uTime:u.uTime },`void main(){ vec3 p=normalize(o), N=normalize(n); float s=texture2D(uGrit,vec2(p.y*.55+.1,.3)).r*.6+texture2D(uGrit,vec2(p.y*1.9,.7)).g*.4+.05*(texture2D(uGrit,vec2(atan(p.x,p.z)*.6,p.y*3.)).r-.5); vec3 c=mix(hex(206.,150.,96.),hex(250.,224.,170.),smoothstep(.30,.68,s)); vec3 l=${SUNLIT}; c*=.05+1.05*smoothstep(-.1,.9,dot(N,l)); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`),64));
  const band=new THREE.Mesh(new THREE.RingGeometry(5.9,10.6,120,1).rotateX(-Math.PI/2),shader({ uTime:u.uTime },`void main(){ float r=length(o.xz), k=(r-5.9)/4.7, s=texture2D(uGrit,vec2(k*.9,.2)).r*.6+texture2D(uGrit,vec2(k*3.1,.6)).g*.4, a=smoothstep(0.,.05,k)*smoothstep(1.,.95,k)*(1.-.92*smoothstep(.03,.012,abs(k-.66)))*mix(.42,.98,smoothstep(.34,.60,s)); vec3 l=${SUNLIT}; vec3 h=w-(modelMatrix*vec4(0.,0.,0.,1.)).xyz; float q=dot(h,l), sh=q<0.?smoothstep(4.4,4.9,length(h-l*q)/length(modelMatrix[0].xyz)):1.; gl_FragColor=vec4(mix(hex(176.,130.,96.),hex(255.,232.,190.),s)*(.12+.88*sh),a);
      #include <colorspace_fragment>
    }`,{ side:2,transparent:true,depthWrite:false })); giant.add(band); giant.rotation.set(.34,0,-.30); giant.scale.setScalar(1.22); moon.scale.setScalar(1.25);

  /* ---------- kringen ---------- : op de aarde liggen ze op het oppervlak, erbuiten op een denkbeeldig water. */
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,-1,-1,0,1,1,0,1,1,0,-1],3)); g.setIndex([0,2,1,0,3,2]); const m4=new THREE.InstancedBufferAttribute(new Float32Array(MOST*4),4), up=new THREE.InstancedBufferAttribute(new Float32Array(MOST*3),3), num=new THREE.InstancedBufferAttribute(Float32Array.from({ length:MOST },(_,i)=>i),1); g.setAttribute('at',m4); g.setAttribute('up',up); g.setAttribute('num',num); g.instanceCount=0;
  const run={ value:0 }, tail={ value:9 }, marks=new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,uniforms:{ run,tail },
    vertexShader:'attribute vec4 at; attribute vec3 up; attribute float num; uniform float run, tail; varying vec2 q; varying float fresh, face; void main(){ q=position.xz*1.25; vec3 s=normalize(cross(up,vec3(.13,.31,.94))), f=cross(s,up); float age=run-num; fresh=age>=0.?exp(-age/tail):0.; vec4 p=modelMatrix*vec4(at.xyz+(s*q.x+f*q.y)*at.w,1.); face=abs(dot(normalize(cameraPosition-p.xyz),up)); gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`varying vec2 q; varying float fresh, face; ${HEX} void main(){ float r=length(q), px=clamp(fwidth(r)*1.6,0.,.8); if (r>1.24) discard; float a=0.; for (int i=0; i<2; i++) { float e=(r-(1.-.45*float(i)))/(.11+px*.5); a+=exp(-e*e)*(1.-.35*float(i)); } a=mix(a,.75,smoothstep(.35,.8,px)); gl_FragColor=vec4(mix(hex(255.,222.,150.),hex(255.,252.,240.),.35+.65*fresh)*1.1,clamp(a*(1.05+.5*fresh),0.,1.)*smoothstep(.0,.08,face)*smoothstep(1.24,1.1,r));
      #include <colorspace_fragment>
    }` })); marks.frustumCulled=false; marks.renderOrder=3; all.add(marks);
  // Stippellijn langs de sprongen door de ruimte.
  const DOTS=420, dot=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshBasicMaterial({ color:'#ffe6b4' }),DOTS); dot.frustumCulled=false; dot.count=0; all.add(dot);

  const stops=[], spots=[], o=new THREE.Object3D(); let key='', count=0, onEarth=0;
  const track=(f,out)=>{ const lat=.86*Math.sin(f+.55), lon=Math.atan2(Math.cos(.86)*Math.sin(f+.55),Math.cos(f+.55))-.065*f+.02; return out.set(Math.sin(lon)*Math.cos(lat),Math.sin(lat),Math.cos(lon)*Math.cos(lat)); };
  /* l: log10 van de gok. tall: hoe smal het beeld is; dan gaat de reis omhoog in plaats van opzij. */
  function lay(l,tall) {
    const id=l.toFixed(3)+tall.toFixed(2); if (id===key) return; key=id; spots.length=0; const turns=.24+.9*smooth(3.45,4.4,l)+3.4*smooth(4,5.4,l)+7*smooth(5,6.4,l), away=Math.max(0,(l-6.35)/2.65), M=away?MOST-40:Math.round(Math.min(1500,90+1410*smooth(3.45,5.6,l))), p=V();
    const gap=turns*tau*R/M, size=Math.min(.40,Math.max(.10,gap*.46)); for (let i=0; i<M; i++) { track(((i+1)/M-1)*turns*tau,p); spots.push([p.x*R*1.004,p.y*R*1.004,p.z*R*1.004,p.x,p.y,p.z,size]); } onEarth=M;
    const c=Math.cos(.10+.60*tall), s=Math.sin(.10+.60*tall), sq=mix(.86,.74,tall), P=(x,y,z)=>[(x*c-y*s)*sq,(x*s+y*c)*sq,z]; moon.position.set(...P(25,9,-2)); giant.position.set(...P(57,20,-14));
    const list=[[8.2,7.4,3.2,.8,0],[16.5,6.6,3,1.3,0],[...[25,9,-2],1.3,2.83],[33.5,9.4,0,1.6,0],[42.0,12.0,-4,1.8,0],[48.6,18.0,-4,1.9,0],[69.5,21.4,-3,2.1,0],[77,27.0,-14,2.3,0],[86,33,-18,2.5,0]]; stops.length=0;
    const reach=away?Math.min(list.length,2+Math.round(away*7)):0; for (let i=0; i<reach; i++) { const [x,y,z,r,lift]=list[i], q=P(x,y,z); q[1]+=lift; stops.push(q); spots.push([...q,0,1,0,r]); }
    spots.forEach(([x,y,z,a,b,e,w],i)=>{ m4.setXYZW(i,x,y,z,w); up.setXYZ(i,a,b,e); }); m4.needsUpdate=up.needsUpdate=true; count=g.instanceCount=spots.length;
    let k=0; for (let i=0; i<reach-0; i++) { const A=stops[i], B=stops[i+1]||[A[0]+9*c,A[1]+9*mix(.75,1.2,tall),A[2]-4], n=Math.min(44,Math.ceil(Math.hypot(B[0]-A[0],B[1]-A[1])*2.1)); for (let j=1; j<n&&k<DOTS; j++) { const q=j/n; hop(A,B,q,p); o.position.copy(p); o.scale.setScalar(.075+.0016*Math.hypot(p.x,p.y)); o.updateMatrix(); dot.setMatrixAt(k++,o.matrix); } } dot.count=k; dot.instanceMatrix.needsUpdate=true;
    out.end=stops.length?[stops.at(-1)[0]+9*c,stops.at(-1)[1]+9*mix(.75,1.2,tall),stops.at(-1)[2]-4]:null;
  }
  const hop=(A,B,q,p)=>p.set(mix(A[0],B[0],q),mix(A[1],B[1],q)+4*q*(1-q)*.20*Math.hypot(B[0]-A[0],B[1]-A[1]),mix(A[2],B[2],q));
  // Waar de steen is na x stuiters, en hoe groot hij daar is.
  function at(x,p) {
    const i=Math.min(count-1,Math.floor(x)), q=Math.min(1,x-i), A=spots[i]; if (!A) return p.set(0,0,0),1;
    if (i<onEarth-1) { const B=spots[i+1]; p.set(mix(A[0],B[0],q),mix(A[1],B[1],q),mix(A[2],B[2],q)); p.setLength(R*1.004+.30+4*q*(1-q)*Math.min(.9,.25+A[6]*1.8)); return 1.05; }
    const B=spots[i+1]||out.end||A; hop(A,B,q,p); return stops.length?1.5+.020*Math.hypot(p.x,p.y):1.05;
  }
  const out={ group:all,run,tail,lay,at,stops,end:null,get count() { return count; },get onEarth() { return onEarth; },turn(t) { giant.children[0].rotation.y=t*.05; },
    frame(view,l,tall) { for (let i=0; i<10; i++) { const a=i/10*tau; view.put(Math.cos(a)*R*1.09,Math.sin(a)*R*1.09,0); } for (const q of stops) view.put(q[0]+1.5,q[1]+3.4,q[2]); if (stops.length>5) { const p=giant.position; view.put(p.x+10,p.y-4,p.z); view.put(p.x-4,p.y+8,p.z); } } };
  return out;
}
