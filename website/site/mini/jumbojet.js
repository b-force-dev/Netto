/* Een jumbojet met bult en vier motoren, geparkeerd op zijn wielen, in een eigen neutraal jasje. Maten in meters, neus naar +z, grond op y=0.
   Drie soorten: van dichtbij, eenvoudig, en als gefotografeerde kaartjes voor de duizenden in de verte. */
import * as THREE from 'three';
import { bake, loft, shine } from '../craft.js';
import { join, mirror } from '../clay.js';
import { tau } from './kit.js';
import { HEX } from './optics.js';

const MID=34, WHITE='#f7f6f2', BELLY='#c3ccd6', AMBER='#f0a02c', DEEP='#d9801c', GREY='#aab6c3', DARK='#18222f', rgb=c=>new THREE.Color(c).toArray();
// Vloeiende lijn door de maten, zonder doorschieten.
const flow=list=>{ const n=list.length, d=[], m=[]; for (let i=0; i<n-1; i++) d.push((list[i+1][1]-list[i][1])/(list[i+1][0]-list[i][0])); for (let i=0; i<n; i++) m.push(!i?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
  return x=>{ let i=0; while (i<n-2&&list[i+1][0]<x) i++; const h=list[i+1][0]-list[i][0], t=Math.min(1,Math.max(0,(x-list[i][0])/h)), a=t*t, b=a*t; return (2*b-3*a+1)*list[i][1]+(b-2*a+t)*h*m[i]+(3*a-2*b)*list[i+1][1]+(b-a)*h*m[i+1]; }; };
const TOP=flow([[0,4.62],[.25,5.15],[.9,5.9],[2.0,6.75],[3.1,7.6],[4.3,8.75],[5.6,9.75],[7.4,10.32],[11,10.5],[20,10.42],[25,10.05],[29.5,9.15],[33,8.64],[50,8.62],[58,8.55],[64,8.35],[68.6,7.95]]);
const LOW=flow([[0,4.5],[.25,4.0],[.9,3.3],[2.0,2.72],[3.6,2.3],[6,2.1],[9,2.06],[44,2.06],[49,2.42],[55,3.5],[61,5.05],[66,6.5],[68.6,7.35]]);
const WIDE=flow([[0,.05],[.25,.62],[.9,1.25],[2.0,1.92],[3.6,2.55],[6,3.06],[9,3.25],[46,3.25],[51,2.98],[57,2.28],[63,1.3],[68.6,.28]]);
// Punt op de romp: a=0 is opzij, een kwartslag verder boven. Voorin zit het bovendek als tweede, smallere ronding.
function hull(t,a,off=0) {
  const top=TOP(t), low=LOW(t), main=Math.min(top,8.62), cy=(low+main)/2, ry=(main-low)/2, w=WIDE(t), c=Math.cos(a), s=Math.sin(a); let r=1/Math.sqrt((c/w)**2+(s/ry)**2);
  if (top>8.62) { const wb=Math.min(2.25,w*.8), rb=2.2, e=top-rb-cy, A=(c/wb)**2+(s/rb)**2, B=-s*e/rb**2, D=B*B-A*((e/rb)**2-1); if (D>0) { const q=(-B+Math.sqrt(D))/A, k=.5, h=Math.max(0,k-Math.abs(r-q))/k; if (q>0) r=Math.max(r,q)+h*h*k*.25; } }
  return [c*(r+off),cy+s*(r+off),MID-t];
}
const angleAt=(t,y)=>{ let a=-1.5, b=1.5; for (let i=0; i<22; i++) { const m=(a+b)/2; if (hull(t,m)[1]<y) a=m; else b=m; } return a; };
const outward=g=>{ const p=g.attributes.position, q=g.index.array, [a,b,c]=[0,1,2].map(()=>new THREE.Vector3()); let v=0; for (let i=0; i<q.length; i+=3) { a.fromBufferAttribute(p,q[i]); b.fromBufferAttribute(p,q[i+1]); c.fromBufferAttribute(p,q[i+2]); v+=a.dot(b.cross(c)); } if (v<0) for (let i=0; i<q.length; i+=3) [q[i],q[i+1]]=[q[i+1],q[i]]; g.computeVertexNormals(); return g; };
function body(ts,W) {
  const pos=[], clr=[], idx=[], c=new THREE.Color(); for (const t of ts) for (let j=0; j<=W; j++) { const p=hull(t,j/W*tau-Math.PI/2); pos.push(...p); c.set(p[1]<3.5?BELLY:WHITE); clr.push(c.r,c.g,c.b); }
  for (let i=0; i<ts.length-1; i++) for (let j=0; j<W; j++) { const a=i*(W+1)+j, b=a+1, d=a+W+1, e=d+1; idx.push(a,b,d,b,e,d); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); outward(g);
  const n=g.attributes.normal; for (let i=0; i<ts.length; i++) { const a=i*(W+1), b=a+W, x=n.getX(a)+n.getX(b), y=n.getY(a)+n.getY(b), z=n.getZ(a)+n.getZ(b), l=Math.hypot(x,y,z)||1; for (const q of [a,b]) n.setXYZ(q,x/l,y/l,z/l); } return g;
}
// Vleugelprofielen: [opzij, voorrand, achterrand, hoogte, dikte].
const wing=(list,color,foil)=>outward(loft(list.map(([x,le,te,y,t])=>{ const c=te-le, h=u=>t*2.5*Math.sqrt(u)*(1-u)**.8+.02; return [...foil.map(u=>[x,y+h(u),MID-le-u*c]),...foil.slice(1,-1).reverse().map(u=>[x,y-h(u)*.7,MID-le-u*c])]; }),{ color }));
const SPAN=[[2.4,19.6,37.4,3.35,.95],[6.5,23.4,38.2,3.75,.74],[12.4,28.8,39.6,4.45,.50],[22,37.7,45.5,5.75,.31],[32.0,47.0,51.4,7.15,.17]];
const at=x=>{ let i=1; while (i<SPAN.length-1&&SPAN[i][0]<x) i++; const a=SPAN[i-1], b=SPAN[i], k=(x-a[0])/(b[0]-a[0]); return a.map((v,q)=>v+(b[q]-v)*k); };
const ENGINES=[[11.7,20.6,2.62],[20.9,29.6,3.72]];
export const FIN=[14.4,MID-65.2], ENGINE=[11.7,2.62,MID-22.6]; // plek op het staartvlak (hoogte, z) en het hart van de binnenste motor

export function jumbo(fine=true) {
  const ts=fine?[0,.06,.16,.32,.6,1,1.5,2.1,2.8,3.5,4.2,4.9,5.7,6.6,7.8,9.5,12,15,18,21,23.5,26,28,30,32,34,38,42,44,46,48.5,51,54,57,60,63,66,67.8,68.6]:[0,.3,1.2,2.8,4.4,6.4,10,20,26,32,44,50,57,64,68.6], foil=fine?[0,.012,.05,.14,.3,.5,.72,.74,1]:[0,.10,.45,1], G=fine?1:0;
  const W=rgb('#e6eaee'), L=rgb('#cfd7df'), M=rgb('#fbfbf8'), U=rgb('#8f9dae'), A=rgb(AMBER), D=rgb(DEEP);
  const span=fine?SPAN:SPAN.filter((_,i)=>i!==1), right=wing(span,(x,y,z,nx,ny)=>{ const [,le,te]=at(Math.min(32,x)), u=(MID-z-le)/(te-le); return ny<-.15?U:fine&&u<.04?M:u>.73?L:W; },foil);
  const tail=wing([[.6,57.6,66.4,6.95,.34],[6,62.2,68.4,7.55,.22],[11.1,66.6,70.4,8.1,.11]],(x,y,z,nx,ny)=>ny<-.15?U:W,foil), fin=wing([[8.0,51.5,66.2,0,.10],[9.0,55.2,66.6,0,.36],[13,59.4,68.3,0,.30],[19.4,66.2,70.9,0,.15]],(x,y,z)=>fine&&MID-z>65.0+(x-9)*.34?D:A,foil).rotateZ(Math.PI/2); fin.computeVertexNormals();
  const list=[[body(ts,fine?40:14),null,{ gloss:.55 }],[right,null,{ gloss:.4 }],[mirror(right),null,{ gloss:.4 }],[tail,null,{ gloss:.4 }],[mirror(tail),null,{ gloss:.4 }],[fin,null,{ gloss:.5 }]];
  // Ramen en ruiten als vlakjes op de huid.
  const pos=[], idx=[], pane=(t0,t1,y0,y1,s,off=.03)=>{ const b=pos.length/3; for (const [t,y] of [[t0,y0],[t1,y0],[t1,y1],[t0,y1]]) { const p=hull(t,angleAt(t,y),off); pos.push(p[0]*s,p[1],p[2]); } idx.push(...(s>0?[b,b+1,b+2,b,b+2,b+3]:[b,b+2,b+1,b,b+3,b+2])); };
  for (const s of [1,-1]) {
    if (fine) { for (let t=8.4; t<59; t+=.72) if (![10.2,18.6,30.4,42.4,53.2].some(d=>Math.abs(t-d)<.8)) pane(t,t+.30,6.15,6.62,s); for (let t=8.6; t<24.4; t+=.72) if (Math.abs(t-17.2)>.8) pane(t,t+.30,8.72,9.14,s); }
    else { pane(9,33,6.2,6.55,s,.05); pane(33,58,6.2,6.55,s,.05); pane(9,23,8.75,9.1,s,.05); }
  }
  const glass=new THREE.BufferGeometry(); glass.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); glass.setIndex(idx); glass.computeVertexNormals(); list.push([glass,DARK,{ gloss:.9 }]);
  // Cockpit: ruiten in een band om de voorkant van de bult.
  { const p=[], q=[], y0=8.72, y1=9.34, front=(y,x)=>{ let a=2.5, b=9; for (let i=0; i<24; i++) { const m=(a+b)/2, h=hull(m,angleAt(m,y))[0]; if (h<x||TOP(m)<y) a=m; else b=m; } return b; }; const N=fine?5:2; for (const s of [1,-1]) for (const [x0,x1,l0,l1] of fine?[[.06,.78,0,0],[.88,1.42,0,.02],[1.5,1.88,.02,.10]]:[[0,1.8,0,.1]]) { const b=p.length/3; for (let i=0; i<=N; i++) for (let j=0; j<=1; j++) { const k=i/N, x=x0+(x1-x0)*k, y=j?y1:y0+(l0+(l1-l0)*k); p.push(s*(x+.02),y+.03,MID-front(y,x)+.05); if (i<N&&!j) { const a=b+i*2; q.push(...(s>0?[a,a+2,a+1,a+1,a+2,a+3]:[a,a+1,a+2,a+1,a+3,a+2])); } } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(q); g.computeVertexNormals(); list.push([g,DARK,{ gloss:.95 }]); }
  const rest=bake((g,{ mesh,box,ball })=>{
    const S=fine?26:9, turn=(parent,c,prof,y=0)=>{ const m=mesh(parent,new THREE.LatheGeometry(prof.map(p=>new THREE.Vector2(...p)),S),c); m.rotation.x=Math.PI/2; return m; };
    for (const s of [-1,1]) for (const [x,t,y] of ENGINES) {
      const e=new THREE.Group(); e.position.set(s*x,y,MID-t); g.add(e);
      shine(turn(e,WHITE,fine?[[1.02,-.1],[1.12,.02],[1.24,-.08],[1.38,-.9],[1.40,-2.2],[1.26,-3.4],[1.08,-4.2]]:[[1.05,0],[1.38,-1.2],[1.08,-4.2]]),.5); shine(turn(e,'#78828f',[[.98,-3.8],[.74,-5.2],[.50,-6.2],[.1,-6.9]]),.5);
      const f=mesh(e,new THREE.CircleGeometry(1.08,S),'#2a3340'); f.position.z=-.75; if (fine) { shine(turn(e,'#e4e9ee',[[1.02,-.16],[1.10,.03],[1.22,-.07],[1.26,-.22]]),.9); turn(e,'#4a5562',[[1.06,-.8],[1.02,-.1]]); ball(e,'#dfe5ea',0,0,-.7,.26,.26,.4); }
      const w=at(x), z=MID-w[1]-1.4-e.position.z; const p=box(e,'#b4bfca',0,(w[3]-y)*.5+.75,(z-1.0)*.5-.7,.34,(w[3]-y)*.62,Math.abs(z)+1.0); p.rotation.x=-.10;
    }
    if (fine) shine(ball(g,'#d5dce3',0,2.95,MID-29,3.35,1.25,10.5),.3);
    // Onderstel: vier draaistellen achter en een neuswiel.
    const wheel=(x,y,z,r,w)=>{ const m=mesh(g,new THREE.CylinderGeometry(r,r,w,fine?14:6),'#23282f'); m.position.set(x,y,z); m.rotation.z=Math.PI/2; };
    for (const s of [-1,1]) for (const [x,t] of [[5.4,30.2],[1.95,33.3]]) { box(g,'#8d98a4',s*x,2.0,MID-t,.34,2.6,.34); if (fine) for (const dz of [-.74,.74]) for (const dx of [-.56,.56]) wheel(s*x+dx,.62,MID-t+dz,.62,.44); else wheel(s*x,.62,MID-t,.62,1.4); }
    box(g,'#8d98a4',0,1.6,MID-7.7,.26,2.2,.26); if (fine) for (const dx of [-.46,.46]) wheel(dx,.60,MID-7.7,.60,.38); else wheel(0,.6,MID-7.7,.6,1.1);
  });
  return join([...list,[rest]]);
}

/* Een strik: een band om de romp en een grote lus bovenop. */
export const ribbon=()=>{
  const RED='#c8202f', t=15.5, n=44, pos=[], idx=[]; for (let i=0; i<=n; i++) for (const d of [-.85,.85]) pos.push(...hull(t+d,i/n*tau,.10)); for (let i=0; i<n; i++) idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
  const band=new THREE.BufferGeometry(); band.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); band.setIndex(idx); outward(band);
  const strip=(pts,w,twist=0)=>{ const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))), P=[], I=[], N=22; for (let i=0; i<=N; i++) { const p=c.getPoint(i/N), a=twist*(i/N), k=w*(.42+.58*Math.sin(Math.PI*Math.min(1,.12+i/N*.88))); for (const e of [-1,1]) P.push(p.x+Math.sin(a)*e*k*.3,p.y,p.z+e*k*Math.cos(a)); if (i<N) I.push(i*2,i*2+2,i*2+1,i*2+1,i*2+2,i*2+3); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const z=MID-t, y=TOP(t)+.12, out=[[band,RED,{ gloss:.6 }]]; for (const s of [-1,1]) { out.push([strip([[0,y+.2,z],[s*2.0,y+2.5,z],[s*4.5,y+3.5,z],[s*5.3,y+2.2,z],[s*3.6,y+.95,z],[0,y+.35,z]],1.35),RED,{ gloss:.6 }],[strip([[0,y+.3,z],[s*1.5,y+.35,z+.6],[s*2.75,y-1.2,z+1.0],[s*3.7,y-3.4,z+1.3]],.95,s*.5),'#ab1826',{ gloss:.6 }]); }
  out.push([new THREE.SphereGeometry(1,16,10).scale(.95,.75,1.05).translate(0,y+.45,z),RED,{ gloss:.6 }]); return join(out);
};

/* ---------- kaartjes ---------- : één foto van boven, één van opzij en één van de schaduw. Kruiselings gezet lijkt dat van ver op het echte toestel. */
const SIZE=74;
export function photograph(r,geo,{ heading,sun,look,reach=1.44 }) {
  const S=innerWidth<860?256:512, t=new THREE.WebGLRenderTarget(S*3,S,{ type:THREE.HalfFloatType,samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:8 }), scene=new THREE.Scene(), m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.6,side:2 }), cam=new THREE.OrthographicCamera(-SIZE/2,SIZE/2,SIZE/2,-SIZE/2,.1,300), old=r.getRenderTarget(), auto=r.shadowMap.autoUpdate, c=r.getClearColor(new THREE.Color()), a=r.getClearAlpha();
  const local=sun.clone().applyAxisAngle(new THREE.Vector3(0,1,0),-heading), hemi=new THREE.HemisphereLight(look.sky,look.ground,look.fill), key=new THREE.DirectionalLight(look.key,look.power), o=new THREE.Mesh(geo,m); key.position.copy(local).multiplyScalar(50); scene.add(hemi,key,o);
  r.shadowMap.autoUpdate=false; r.setRenderTarget(t); r.setClearColor(0,0); r.clear(); const shot=(i,x,y,z,up)=>{ cam.zoom=i>1?1/reach:1; cam.updateProjectionMatrix(); cam.position.set(x,y,z); cam.up.set(...up); cam.lookAt(0,i===1?SIZE/2-1:0,0); cam.updateMatrixWorld(); t.viewport.set(i*S,0,S,S); t.scissor.set(i*S,0,S,S); t.scissorTest=true; r.setRenderTarget(t); r.render(scene,cam); };
  const clear=r.autoClear; r.autoClear=false; shot(0,0,100,0,[0,0,-1]); shot(1,-100,SIZE/2-1,0,[0,1,0]);
  // Schaduw: het toestel platgeslagen langs de zon.
  o.matrixAutoUpdate=false; o.matrix.set(1,-local.x/local.y,0,0,0,.001,0,0,0,-local.z/local.y,1,0,0,0,0,1); o.material=new THREE.MeshBasicMaterial({ color:'#000',side:2 }); shot(2,0,100,0,[0,0,-1]);
  r.autoClear=clear; t.scissorTest=false; r.setRenderTarget(old); r.setClearColor(c,a); r.shadowMap.autoUpdate=auto; return t.texture;
}
/* Kaartjes voor velen. place: glsl-functie void place(out vec3 p,out vec3 nose,out vec3 up,out float size). layers: 3 met schaduw op de grond, 2 zonder. */
export function cards(parent,{ count,attributes,uniforms={},place,haze,layers=[0,1,2] }) {
  const g=new THREE.InstancedBufferGeometry(), P=[], I=[]; for (const k of layers) { const b=P.length/3; for (const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) P.push(u,v,k); I.push(b,b+1,b+2,b,b+2,b+3); }
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); for (const [k,a] of Object.entries(attributes)) g.setAttribute(k,a); g.instanceCount=0;
  const u={ sheet:{ value:null },now:{ value:0 },soft:{ value:.001 },reach:{ value:1.44 },...uniforms }, m=new THREE.Mesh(g,new THREE.ShaderMaterial({ side:2,transparent:layers.includes(2),uniforms:u,
    vertexShader:`${place} uniform float reach; varying vec2 q; varying float kind; varying vec3 v; void main(){ vec3 p, nose, up; float s; place(p,nose,up,s); vec3 side=cross(up,nose); float k=position.z; vec2 c=position.xy-.5; s*=${SIZE.toFixed(1)}; kind=k; q=vec2((position.x*.996+.002+k)/3.,position.y); if (k<.5) p+=(side*c.x+nose*(-c.y))*s+up*s*.066; else if (k<1.5) p+=nose*c.x*s+up*(position.y*s-s/${SIZE.toFixed(1)}*1.); else p+=(side*c.x+nose*(-c.y))*s*reach+up*s*.002; v=p-cameraPosition; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader:`uniform sampler2D sheet; varying vec2 q; varying float kind; varying vec3 v; ${haze} void main(){ vec4 t=texture2D(sheet,q,-.6); if (kind>1.5) { if (t.a<.03) discard; gl_FragColor=vec4(shadow(),t.a*.62); } else { if (t.a<.35) discard; gl_FragColor=vec4(hazed(t.rgb/t.a,v),1.); }
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; parent.add(m);
  return { mesh:m,u,show(n,soft=.001) { const c=Math.max(0,Math.min(count,Math.ceil(n-1e-6))); g.instanceCount=c; u.now.value=n; u.soft.value=soft; m.visible=c>0; } };
}
export { HEX, SIZE };
