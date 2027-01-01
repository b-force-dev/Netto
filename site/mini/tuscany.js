/* Een Toscaanse stad op een heldere middag, in meters: straten en akkers, huizen met pannendaken, een kathedraal, heuvels, cipressen en vogels. */
import * as THREE from 'three';
import { baking } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { noise } from './anatomy.js';
import { smooth } from './diorama.js';
import { portions } from './portions.js';
import { herds, real, slicesOf } from './sectors.js';
import { air } from './earthview.js';

export const SUN=V(-.50,.60,.62).normalize(), AIR=air(SUN);
const river=x=>-400-95*Math.sin(x*.0021+.6), CITY=1250;
export const SOIL=`float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  vec3 soil(vec2 p,float px){ vec4 a=texture2D(grain,p/640.), b=texture2D(grain,p/88.), c=mix(vec4(.5),texture2D(grain,p/7.),smoothstep(1.4,.1,px)); float r=length(p*vec2(1.,1.15))+(a.r-.5)*620.;
    vec2 w=mat2(.92,.39,-.39,.92)*p/vec2(230.,160.)+(a.rg-.5)*1.1, id=floor(w), f=fract(w); float k=hash(id), edge=min(min(f.x,1.-f.x)*230.,min(f.y,1.-f.y)*160.), rows=smoothstep(9.,2.,px)*(.5+.5*sin(p.x*(k<.5?.9:.2)+p.y*(k<.5?.25:1.1)));
    vec3 land=k<.24?hex(206.,178.,104.):k<.48?mix(hex(122.,134.,74.),hex(84.,106.,54.),rows):k<.68?hex(150.,160.,86.):k<.84?mix(hex(172.,136.,96.),hex(150.,112.,78.),rows):hex(188.,180.,110.); land*=.86+.28*b.r; land=mix(hex(58.,84.,44.)*(.7+.6*b.g),land,smoothstep(3.,9.+px,edge+b.g*8.)); land=mix(land,hex(64.,88.,48.)*(.7+.7*b.r),smoothstep(.56,.64,a.g+.14*(b.r-.5))); land=mix(land,hex(126.,140.,82.)*(.8+.4*a.b),smoothstep(6.,34.,px)*.45);
    vec3 town=mix(hex(168.,146.,120.),hex(206.,186.,156.),b.r)*(.86+.28*c.r); town=mix(town,mix(hex(176.,92.,62.),hex(196.,128.,88.),b.g),smoothstep(2.,9.,px)*.75); town=mix(town,hex(86.,112.,58.),smoothstep(.62,.70,a.b*.4+b.g*.6)*.8);
    // Plein van grote platen met lichte banen, rond het museum.
    float q=length(p), an=atan(p.x,p.y); float seam=min(abs(fract(q/6.)-.5)*6.,abs(fract(an*3.8197)-.5)*q/3.8197); vec3 square=mix(hex(214.,204.,184.),hex(176.,164.,146.),smoothstep(.55+px,.35,seam))*(.9+.2*c.g)*(.92+.16*b.r); town=mix(square,town,smoothstep(62.,64.+px,q));
    vec3 g=mix(town,land,smoothstep(${(CITY-60).toFixed(1)},${(CITY+90).toFixed(1)},r)); float z=-400.-95.*sin(p.x*.0021+.6), d=abs(p.y-z); g=mix(g,hex(214.,196.,164.),smoothstep(43.+px,41.,d)); vec3 wet=mix(hex(70.,116.,118.),hex(120.,160.,168.),b.r); return mix(g,wet,smoothstep(34.+px,34.-px,d)); }`;

/* Zonlicht, vensters en pannen in één shader. aGloss: 0 = zoals de kleur, 1 = dak. */
const sunny=(u,inst)=>new THREE.ShaderMaterial({ vertexColors:true,uniforms:u,defines:inst?{ INST:1 }:{},vertexShader:`attribute float aGloss; varying vec3 vC, vN, vM, vP, vL; varying float vR; uniform float foot; ${AIR}
    void main(){ vL=normal; vec3 p=position, n=normal, s=vec3(1.); vC=color; vR=aGloss; vP=position;
    #ifdef INST
      s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vec2 at=instanceMatrix[3].xz; vP=(position+vec3(.5,0.,.5))*s; p=(instanceMatrix*vec4(p,1.)).xyz; n=mat3(instanceMatrix)*(n/(s*s)); vC*=instanceColor; p.y*=smoothstep(foot,foot+14.+foot*.05,length(at));
    #endif
      vN=n; vM=p; gl_Position=projectionMatrix*viewMatrix*vec4(p*unit+origin,1.); }`,
  fragmentShader:`varying vec3 vC, vN, vM, vP, vL; varying float vR; ${AIR} void main(){ vec3 n=normalize(vN), cam=(cameraPosition-origin)/unit, v=vM-cam, c=vC; float t=length(v), near=smoothstep(900.,120.,t);
    #ifdef INST
      if (vR<.5&&abs(n.y)<.4) { vec2 q=vec2(abs(vL.x)>.7?vP.z:vP.x,vP.y); vec2 w=fract(q/vec2(3.1,3.4))-.5; float win=step(abs(w.x),.20)*step(abs(w.y+.02),.27)*step(1.2,q.y); float sill=step(abs(w.x),.25)*step(abs(w.y+.02),.33)*step(1.2,q.y); c=mix(c,c*1.18,sill*near); c=mix(c,mix(vec3(.09,.12,.13),vec3(.14,.24,.18),step(.095,abs(w.x))),win*near*.88); c*=mix(.70,1.,smoothstep(0.,3.,vP.y)); }
      if (vR>.5) c*=mix(1.,.80+.40*abs(fract((vP.x+vP.z)*1.4)-.5)*2.,smoothstep(260.,60.,t));
    #endif
      float s=max(dot(n,SUN),0.); c*=hex(196.,212.,236.)*(.46+.26*n.y)+hex(255.,240.,212.)*s*1.12+hex(214.,176.,140.)*.14*max(0.,-n.y+.4); gl_FragColor=vec4(misty(c,v,max(cam.y,0.)),1.);
      #include <colorspace_fragment>
    }` });
export function house() { // muren tot hoogte 1, zadeldak met overstek tot 1,34
  const P=[], C=[], N=[], G=[], tri=(a,b,c,w,g)=>{ const n=V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))).normalize(); for (const q of [a,b,c]) { P.push(...q); N.push(n.x,n.y,n.z); C.push(...w); G.push(g); } }, quad=(a,b,c,d,w,g)=>{ tri(a,b,c,w,g); tri(a,c,d,w,g); }, W=[1,1,1], T=[.52,.20,.115], h=.5, o=.56;
  quad([-h,0,h],[h,0,h],[h,1,h],[-h,1,h],W,0); quad([h,0,-h],[-h,0,-h],[-h,1,-h],[h,1,-h],W,0); quad([h,0,h],[h,0,-h],[h,1,-h],[h,1,h],W,0); quad([-h,0,-h],[-h,0,h],[-h,1,h],[-h,1,-h],W,0); tri([h,1,h],[h,1,-h],[h,1.3,0],W,0); tri([-h,1,-h],[-h,1,h],[-h,1.3,0],W,0);
  quad([-o,.97,o],[o,.97,o],[o,1.32,0],[-o,1.32,0],T,1); quad([o,.97,-o],[-o,.97,-o],[-o,1.32,0],[o,1.32,0],T,1); quad([-o,.97,-o],[o,.97,-o],[o,.97,o],[-o,.97,o],[.25,.2,.16],0);
  const g=new THREE.BufferGeometry(); for (const [k,l,n] of [['position',P,3],['color',C,3],['normal',N,3],['aGloss',G,1]]) g.setAttribute(k,new THREE.Float32BufferAttribute(l,n)); return g;
}
// Kathedraal met grote rode koepel en een losse klokkentoren: gewone bouwwerken als maat.
const cathedral=()=>baking((g,{ box,lathe,curve,group,plate })=>{ const W='#efe6d6', Q='#b4573a', G='#9db0a2';
  box(g,W,0,21,-60,42,42,120); box(g,W,0,13,-60,74,26,112); for (const s of [-1,1]) { const r=box(g,Q,s*11.6,45.5,-60,25,1.4,121); r.rotation.z=-s*.36; const q=box(g,Q,s*29,28,-60,17,1.2,113); q.rotation.z=-s*.22; } plate(g,W,[[-21,42],[21,42],[0,50]],3,0).position.z=-119; for (let i=0; i<9; i++) for (const s of [-1,1]) box(g,G,s*37.2,14,-110+i*12.4,.8,17,2.2);
  const d=group(g,0,0,28); lathe(d,W,[[46,0],[46,24],[34,30],[27,31],[27,53],[28.5,54],[28.5,56],[26,57]],8).rotation.y=Math.PI/8; const pts=[...Array(12).keys()].map(i=>{ const t=i/11; return [26.5*Math.cos(t*1.34)**.86,56+36*Math.sin(t*1.34)**.96]; }); lathe(d,Q,pts,8).rotation.y=Math.PI/8; for (let i=0; i<8; i++) { const a=(i+.5)/8*tau+Math.PI/8+Math.PI/8; curve(d,W,pts.map(([r,y])=>[Math.sin(a)*r*1.0,y+.2,Math.cos(a)*r*1.0]),.9); } lathe(d,W,[[5.4,90],[5.6,92],[3.6,93],[3.4,104],[4.4,105],[1.6,111],[.2,114]],8);
  for (const a of [Math.PI/2,-Math.PI/2,0]) { const e=group(g,Math.sin(a)*36,0,28+Math.cos(a)*36); lathe(e,W,[[20,0],[20,25],[19,26]],8); lathe(e,Q,[[19.5,26],[15,34],[8,39],[0,41]],8); }
  const t=group(g,-62,0,-112); box(t,W,0,42,0,14,84,14); for (let i=1; i<7; i++) box(t,G,0,i*13,0,14.8,1.1,14.8); for (let i=0; i<4; i++) { const a=i*Math.PI/2, x=Math.sin(a)*7.1, z=Math.cos(a)*7.1; for (const y of [46,59,73]) box(t,'#5c5a58',x,y,z,i%2?.3:3,7,i%2?3:.3); } box(t,W,0,85,0,16.4,2.4,16.4); });
const cypress=()=>baking((g,{ lathe })=>{ lathe(g,'#6a4c34',[[.06,0],[.05,.1]],5); lathe(g,'#3f5c37',[[.02,.06],[.13,.16],[.155,.38],[.11,.68],[.045,.90],[0,1]],7); });

function plots() { const L=[], T=[], free=(x,z,m)=>Math.hypot(x,z)>64+m&&Math.abs(z-river(x))>46+m&&!(Math.abs(x-235)<62&&z<-470&&z>-690)&&!(Math.abs(x-172)<16&&Math.abs(z+668)<16);
    for (let i=-22; i<=22; i++) for (let j=-24; j<=18; j++) { const q=i*97+j, a=.16*Math.sin(j*.35), x=i*17.4+5*(rnd(q)-.5)+j*1.8, z=j*17.2+4*(rnd(q*3)-.5), r=Math.hypot(x,z); if (r>370||!free(x,z,9)||rnd(q*5)>.90) { if (r<370&&free(x,z,4)&&rnd(q*7)>.45) T.push([x,z,7+6*rnd(q*9)]); continue; } if ((i+44)%5===0||(j+48)%6===0) continue; L.push([x,z,13+4*rnd(q*7),14.5+3*rnd(q*11),8+8.5*rnd(q*13)+(rnd(q*17)>.965?16:0),a+(rnd(q*19)>.5?Math.PI/2:0),q]); }
    for (let i=-29; i<=29; i++) for (let j=-29; j<=29; j++) { const q=i*131+j*7, x=i*46+16*(rnd(q)-.5), z=j*46+16*(rnd(q*3)-.5), r=Math.hypot(x,z*1.12); if (r<372||r>CITY-60+240*(noise(x*.004,1,z*.004)-.5)||!free(x,z,20)) continue; for (let k=0; k<2; k++) L.push([x+(k?11:-11)+4*rnd(q+k),z+(k?-6:7),17+5*rnd(q*7+k),34*(.8+.3*rnd(q*11+k)),9+8*rnd(q*13+k),rnd(q*19+k)>.5?1.57:0,q+k]); }
    for (let i=0; i<420; i++) { const a=rnd(i*3+1)*tau, r=1150+2100*rnd(i*7+2), x=Math.sin(a)*r, z=Math.cos(a)*r; if (noise(x*.006,3,z*.006)>.44) T.push([x,z,11+8*rnd(i*11)]); } return { L,T }; }
export function city(root,u) {
  const g=real(new THREE.Group(),u), own={ ...u,foot:{ value:0 } }, S=tuscany(), { L,T }=S.plots; root.add(g); const o=new THREE.Object3D(), c=new THREE.Color(), tint=['#efd9ac','#e8c48c','#f3e6cc','#dca974','#eccfa4','#e3b98c','#f0dcc0'];
  const fill=(geo,list,pose)=>{ const m=new THREE.InstancedMesh(geo,sunny(own,true),list.length); list.forEach((q,i)=>{ o.rotation.set(0,0,0); m.setColorAt(i,c.set(pose(q,i))); o.updateMatrix(); m.setMatrixAt(i,o.matrix); }); g.add(m); return herds(m,slicesOf(16)); };
  fill(S.home,L,([x,z,w,d,h,a,q])=>{ o.position.set(x,-.05,z); o.rotation.y=a; o.scale.set(w,h,d); return tint[Math.floor(7*rnd(q*23+5))]; }); fill(S.tree,T,([x,z,s],i)=>{ o.position.set(x,0,z); o.scale.setScalar(s); return i%3?'#ffffff':'#e4efc8'; });
  const church=new THREE.Mesh(S.dome.clone().rotateY(.24).translate(235,0,-560),sunny(own)); church.frustumCulled=false; g.add(church);
  return { group:g,foot:own.foot };
}
/* Heuvels rondom, met dezelfde akkers als de grond. */
function slopes() {
  const A=150, B=44, pos=[], idx=[]; for (let j=0; j<=B; j++) { const r=1500*(26)**(j/B); for (let i=0; i<A; i++) { const a=i/A*tau, x=Math.sin(a)*r, z=Math.cos(a)*r, k=smooth(1500,5200,r); const h=k*(330*noise(x/1900+3,1,z/1900+7)+130*noise(x/700,4,z/700)-120)+smooth(7e3,2.6e4,r)*1500*Math.pow(noise(x/7000+1,2,z/7000+4),1.6)*(z<0?1.15:.6); pos.push(x,Math.max(-6,h),z); if (j<B) { const p=j*A+i, q=j*A+(i+1)%A; idx.push(p,q,p+A,q,q+A,p+A); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); const N=g.attributes.normal; if (N.getY(5)<0) { for (let k=0; k<idx.length; k+=3) [idx[k],idx[k+1]]=[idx[k+1],idx[k]]; g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}
export const tuscany=portions({ plots,home:house,dome:cathedral,tree:cypress,slopes });
export function hills(root,u) {
  const m=new THREE.Mesh(tuscany().slopes,new THREE.ShaderMaterial({ uniforms:u,vertexShader:`varying vec3 vM, vN; ${AIR} void main(){ vM=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position*unit+origin,1.); }`,fragmentShader:`varying vec3 vM, vN; ${AIR} ${SOIL} void main(){ vec3 cam=(cameraPosition-origin)/unit, v=vM-cam, n=normalize(vN); if (vM.y<-5.) discard; vec4 w=texture2D(grain,vM.xz/900.); vec3 c=soil(vM.xz,length(fwidth(vM.xz))); c=mix(c,hex(62.,88.,54.)*(.7+.6*w.r),smoothstep(.25,.6,(1.-n.y)*3.+w.g-.42)); float s=max(dot(normalize(n+vec3(w.r-.5,0.,w.g-.5)*.5),SUN),0.); c*=hex(190.,208.,236.)*.62+hex(255.,240.,212.)*s*1.0; gl_FragColor=vec4(misty(c,v,max(cam.y,0.)),1.);
    #include <colorspace_fragment>
  }` })); m.frustumCulled=false; root.add(m); return m;
}
/* Een vlucht vogels die rond een punt cirkelt. at, span en size in eenheden van het beeld. */
export function birds(root,u,n=26,tone='#38404c') {
  const w=[], q=[]; for (const s of [-1,1]) { w.push(0,0,.30, s*.52,0,.12, 0,0,-.16, s*.52,0,.12, s*.50,0,-.14, 0,0,-.16, s*.52,0,.12, s*1.18,0,-.16, s*.50,0,-.14); for (let i=0; i<9; i++) q.push(0); } w.push(-.10,0,-.14,.10,0,-.14,0,0,-.46, -.08,.01,.24,.08,.01,.24,0,.01,.52);
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(w,3)); g.setAttribute('seed',new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length:n },(_,i)=>rnd(i*7+3))),1)); g.instanceCount=n;
  const own={ at:{ value:V() },span:{ value:V(1,1,1) },size:{ value:.05 },tone:{ value:new THREE.Color(tone) },show:{ value:1 } }, m=new THREE.Mesh(g,new THREE.ShaderMaterial({ side:2,transparent:true,uniforms:{ time:u.time,...own },vertexShader:`attribute float seed; uniform float time, size; uniform vec3 at, span; varying float k; void main(){ float a=seed*6.283+time*(.16+.10*fract(seed*7.)), r=.75+.6*fract(seed*13.); vec3 c=at+vec3(sin(a)*r,(fract(seed*29.)-.5)*1.4+.12*sin(time*.6+seed*30.),cos(a)*r)*span; vec3 f=vec3(cos(a),0.,-sin(a)), s=vec3(f.z,0.,-f.x); float beat=sin(time*(5.+3.*fract(seed*17.))+seed*40.)*smoothstep(-.3,.5,sin(time*.5+seed*50.))+.35, x=abs(position.x); vec3 p=position; p.y+=x*beat*.55-max(x-.5,0.)*.35; vec3 w=c+(s*p.x+vec3(0.,1.,0.)*p.y+f*p.z)*size*(.8+.5*fract(seed*3.)); k=.75+.35*p.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.); }`,fragmentShader:`varying float k; uniform vec3 tone; uniform float show; void main(){ gl_FragColor=vec4(tone*k,show);
    #include <colorspace_fragment>
  }` })); m.frustumCulled=false; m.renderOrder=5; root.add(m); return { mesh:m,...own,see(s) { own.show.value=s; m.visible=s>.01; } };
}
