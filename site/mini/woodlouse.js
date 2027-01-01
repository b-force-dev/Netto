// Een pissebed in het mos, met precies zoveel poten als de gok. Zonder gok ligt hij opgerold: dan valt er niets te tellen.
// Eén poot: verdrietig hinkelen. Honderden poten: een lijf als een trein door het bos, op het laatst om de bomen heen gewikkeld.
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { loft } from '../craft.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { retreat } from './haze.js';

const PITCH=.50, FINE=24, SEGS=860, EXACT=800, MOST=1700, mix=(a,b,k)=>a+(b-a)*k;
const GREY='#687082', col=c=>new THREE.Color(c);
const tinted=(g,fn)=>{ const P=g.attributes.position, N=g.attributes.normal, C=new Float32Array(P.count*3), c=new THREE.Color(); for (let i=0; i<P.count; i++) { fn(c,P.getX(i),P.getY(i),P.getZ(i),N.getX(i),N.getY(i),N.getZ(i),i); C.set([c.r,c.g,c.b],i*3); } g.setAttribute('color',new THREE.BufferAttribute(C,3)); return g; };
// Huidkleur: leigrijs met lichte vlekken in rijen en een bleke achterrand.
const base=col(GREY), light=col('#cfc4a2'), dark=col('#363b4a'), edge=col('#b3b4b8');
const skin=(c,u,v,s)=>{ c.copy(base).lerp(dark,.55*Math.exp(-((u/.10)**2))+.35*smooth(.45,.7,noise(u*5+s,v*3,s))); for (const m of [.30,.62]) c.lerp(light,.66*smooth(.95,.25,Math.hypot((Math.abs(u)-m)/.13,(v-.52)/.40)+.7*(noise(u*8+s*3.7,v*2.6,2)-.5))); c.lerp(edge,.75*smooth(.86,.97,v)+.5*smooth(.90,1,Math.abs(u))); c.multiplyScalar(.62+.42*smooth(0,.45,v)); };

/* ---------- lijf: voorkant naar +x, grond op y = 0, halve breedte 1 ---------- */
// Eén rugplaat met neerhangende zijkanten, die onder de vorige schuift.
function plate(nu,nv,s=0,len=.74) {
  const pos=[], idx=[], uv=[]; for (let j=0; j<=nv; j++) for (let i=0; i<=nu; i++) { const u=i/nu*2-1, v=j/nv, a=u*1.62, lift=1-.075*(1-v)**1.5-.05*smooth(.93,1,v), z=Math.sin(a)*(1+.03*v)*lift, side=smooth(.62,1,Math.abs(u)); pos.push(len*(.5-v)-.20*side*(.3+v*.9),.36+(Math.cos(a)+.05)*.63*lift-.02*side,z); uv.push(u,v); if (i<nu&&j<nv) { const q=j*(nu+1)+i, p=q+nu+1; idx.push(q,p,q+1,q+1,p,p+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return tinted(g,(c,x,y,z,a,b,d,i)=>skin(c,uv[i*2],uv[i*2+1],s));
}
const belly=n=>tinted(new THREE.CylinderGeometry(1,1,PITCH*1.15,n,1,true).rotateZ(Math.PI/2).scale(1,.27,.82).translate(0,.50,0),(c,x,y)=>c.set('#8d8794').multiplyScalar(.35+.5*(y-.2)));
const segment=fine=>join(fine?[[plate(34,8),null,{ gloss:.55 }],[belly(18),null]]:[[plate(10,2),null,{ gloss:.5 }]]);
function leg(fine) {
  const J=[[0,.40,.46],[.02,.31,.98],[.05,.40,1.24],[.03,.17,1.52],[0,.0,1.70]], R=[.080,.070,.056,.040,.014], L=[];
  if (!fine) return join([[wire([J[0],J[1],J[2],J[3],J[4]],.052,3,4),'#a59a92']]);
  for (let i=0; i<4; i++) { const a=V(...J[i]), b=V(...J[i+1]), g=new THREE.CylinderGeometry(R[i+1]*1.12,R[i],a.distanceTo(b),6,1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())).translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2); L.push([g,['#a89c96','#b8aca2','#c6b9aa','#8d7f7a'][i],{ gloss:.4 }]); if (i) L.push([orb(...J[i],R[i]*1.12,R[i]*1.12,R[i]*1.12,[0,0,0],8),'#7d7480',{ gloss:.4 }]); }
  return join(L);
}
function head() {
  const c=new Clay(GREY,.10); c.ball([.10,.54,0],[.36,.33,.74]).ball([.28,.44,0],[.22,.23,.54]).ball([.12,.57,.60],[.19,.18,.17],{ both:true,k:.08 }).ball([.46,.28,0],[.14,.14,.26],{ c:'#8f8490',k:.08 }).ball([-.26,.50,0],[.40,.30,.60],{ c:'#474d5d',k:.10 }).paint([.18,.86,0],[.4,.2,.5],'#4c5262',{ soft:.6,power:.6 }).paint([.48,.52,0],[.12,.10,.34],'#b9af98',{ soft:.6,power:.6 });
  const L=[[c.build({ cell:.045,box:[-.75,.0,-.85,.8,1.0,.85],shade:.6 }),null,{ gloss:.5 }]];
  for (const s of [-1,1]) { L.push([orb(.22,.64,s*.685,.105,.115,.085,[0,0,0],16),'#0b0b12',{ gloss:1 }],[orb(.285,.705,s*.735,.022,.024,.02,[0,0,0],8),[1.6,1.6,1.5]]); for (const q of [0,1]) L.push([wire([[.50,.26,s*(.10+q*.09)],[.62,.20,s*(.09+q*.08)],[.66,.12,s*.06]],.022,5,6),'#8f8490']); }
  return join(L);
}
// Voelspriet met knieën, geworteld in de oorsprong.
function feeler(s) { const J=[[0,0,0],[.20,.13,s*.12],[.40,.30,s*.26],[.74,.22,s*.44],[1.04,-.02,s*.56],[1.30,-.20,s*.60]], L=[]; for (let i=0; i<5; i++) { const r=.060-.009*i; L.push([wire([J[i],J[i].map((v,k)=>(v+J[i+1][k])/2),J[i+1]],r,8,4),i%2?'#8d8790':'#5d6272',{ gloss:.4 }],[orb(...J[i+1],r*1.12,r*1.12,r*1.12,[0,0,0],8),i>3?'#d9cdb4':'#a79f98',{ gloss:.4 }]); } return join(L); }
// Achterlijf: vijf smalle plaatjes, een puntig staartstuk en twee stekeltjes.
function tail() {
  const L=[]; for (let i=0; i<5; i++) { const k=.80-.075*i, g=plate(20,4,i+3,.42).scale(1,.88-.05*i,k); g.translate(-.02-i*.18,.05-.012*i,0); L.push([g,null,{ gloss:.55 }]); }
  const tip=loft([[0,.33,.40],[-.12,.28,.36],[-.26,.16,.22],[-.40,.07,.07]].map(([x,h,w])=>Array.from({length:14},(_,j)=>{ const a=-j/14*tau; return [x-.88,.36+Math.max(-.08,Math.cos(a)*h),Math.sin(a)*w]; }))); L.push([tip,'#565d6e',{ gloss:.5 }]);
  for (const s of [-1,1]) L.push([wire([[-.92,.36,s*.26],[-1.14,.33,s*.33],[-1.42,.24,s*.40]],.050,7,8),'#a89c96',{ gloss:.4 }]); L.push([belly(14).scale(1.7,.8,.72).translate(-.36,.06,0),null]); return join(L);
}
// Opgerold: platen als dakpannen om een bol, met de ogen en ingevouwen sprieten aan de voorkant.
function ball() {
  const K=11, S=9, U=44, pos=[], idx=[], uv=[], W=K*(S+1); for (let i=0; i<=W; i++) { const q=i%(S+1), k=Math.floor(i/(S+1)), v=q/S, f=(k+v)/K*tau; for (let j=0; j<=U; j++) { const u=j/U*2-1, a=u*1.535, lobe=smooth(.70,1,Math.abs(u)), r=(1-.065*(1-v)**1.4-.02*smooth(.9,1,v))*(1-.10*lobe*Math.abs(2*v-1)**2.5), rr=Math.cos(a)*r; pos.push(Math.cos(f)*rr,Math.sin(f)*rr,Math.sin(a)*r*.93); uv.push(u,v,k); if (i<W&&j<U) { const p=i*(U+1)+j, n=p+U+1; idx.push(p,n,p+1,p+1,n,n+1); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); const L=[[tinted(g,(c,x,y,z,a,b,d,i)=>skin(c,uv[i*3],uv[i*3+1],uv[i*3+2])),null,{ gloss:.6 }]];
  for (const s of [-1,1]) L.push([new THREE.CircleGeometry(.075,20).rotateY(s>0?0:Math.PI).translate(0,0,s*.925),'#262a36']);
  return join(L);
}

/* ---------- bos in het klein ---------- */
let grit; // aarde: korrels en vezels
function humus() { if (grit) return grit; const N=256, d=new Uint8Array(N*N*4); for (let y=0; y<N; y++) for (let x=0; x<N; x++) { const a=x/N*tau, b=y/N*tau, q=noise(Math.cos(a)*5+9,Math.sin(a)*5+Math.cos(b)*5,Math.sin(b)*5+3), f=noise(Math.cos(a)*14+9,Math.sin(a)*14+Math.cos(b)*14,Math.sin(b)*14+3), v=.30+.42*q+.36*f+.16*(rnd(x*7.1+y*131.7)-.5); d.fill(clamp(v)*255,(y*N+x)*4,(y*N+x)*4+4); } grit=new THREE.DataTexture(d,N,N); grit.wrapS=grit.wrapT=THREE.RepeatWrapping; grit.magFilter=THREE.LinearFilter; grit.minFilter=THREE.LinearMipmapLinearFilter; grit.generateMipmaps=true; grit.anisotropy=8; grit.needsUpdate=true; return grit; }
const TREES=[[4.7,-7.4,1.05],[-3.1,-14.6,1.15],[-8.4,-4.2,1.3],[10.6,-10.5,1.2],[-12.5,-16,1.5],[1.8,-25.5,1.3],[13.5,-22,1.5],[-8,-33,1.6],[-20,-27,1.9],[7,-41,1.7],[22,-36,2],[-17,-44,2]];
function trunks() {
  return join(TREES.map(([X,Z,R],t)=>{ const n=40, h=17, g=new THREE.CylinderGeometry(1,1,1,n,14,true), P=g.attributes.position, w=[]; for (let i=0; i<P.count; i++) { const y=(P.getY(i)+.5)*h, a=Math.atan2(P.getZ(i),P.getX(i)), ridge=Math.abs(noise(Math.cos(a)*5.2+t*7,y*.55,Math.sin(a)*5.2)-.5)*2, r=R*(.90+.16*smooth(0,.35,ridge)+.75*Math.exp(-y*1.9)*(1+.45*Math.sin(a*5+t))); w.push(smooth(0,.4,ridge),y); P.setXYZ(i,X+Math.cos(a)*r,y-.5,Z+Math.sin(a)*r); } g.computeVertexNormals();
    return [tinted(g,(c,x,y,z,a,b,d,i)=>{ c.set('#3a2a22').lerp(col('#9b7858'),w[i*2]*(.55+.5*noise(x*4,y*2,z*4))); c.lerp(col('#6f9a3c'),smooth(.45,.75,noise(x*1.6,y*.7,z*1.6)+.6*Math.exp(-w[i*2+1]*.8))*.9); }),null]; }));
}
// Omgevallen stammetje: schors met groeven, mos bovenop en bleke kopse kanten.
function log() {
  const n=36, R=.44, H=3.0, g=new THREE.CylinderGeometry(1,1,H,n,16,true), P=g.attributes.position, w=[]; for (let i=0; i<P.count; i++) { const y=P.getY(i), a=Math.atan2(P.getZ(i),P.getX(i)), ridge=Math.abs(noise(Math.cos(a)*3.4+7,y*1.1,Math.sin(a)*3.4)-.5)*2, r=R*(.90+.13*smooth(0,.35,ridge)+.05*Math.sin(y*2.1)); w.push(ridge); P.setXYZ(i,y,Math.sin(a)*r,Math.cos(a)*r); } g.computeVertexNormals();
  const ends=[-1,1].map(s=>[tinted(new THREE.CircleGeometry(R*.93,30).rotateY(s*Math.PI/2).translate(s*(H/2-.03),0,0),c=>c.set('#d8b27c')),null]);
  for (const s of [-1,1]) for (const r of [.13,.24,.33]) ends.push([new THREE.TorusGeometry(R*r*2.4,.010,5,30).rotateY(Math.PI/2).translate(s*(H/2-.03),0,0),'#8a5c36']);
  return join([[tinted(g,(c,x,y,z,a,b,d,i)=>{ c.set('#33241e').lerp(col('#94714f'),smooth(0,.4,w[i])*(.6+.5*noise(x*5,y*4,z*4))); c.lerp(col('#7d9f3c'),.95*smooth(.40,.62,.55*b+.55*noise(x*1.9,y*2,z*2.2+4))); }),null],...ends]);
}
function tuft() { const pos=[], nor=[], C=[], idx=[], a0=col('#4a7a22'), a1=col('#acca50'), c=new THREE.Color(); for (let k=0; k<17; k++) { const tier=k<7?0:k<13?1:2, a=k*2.4, out=[.62,.42,.16][tier]*(.8+.4*rnd(k)), up=[.30,.62,.92][tier]*(.85+.3*rnd(k+9)), w=.085, X=Math.cos(a), Z=Math.sin(a), y0=tier*.16, b=pos.length/3; for (const [p,q] of [[[0,y0,0],0],[[X*out*.5-Z*w,y0+(up-y0)*.62,Z*out*.5+X*w],.5],[[X*out*.5+Z*w,y0+(up-y0)*.62,Z*out*.5-X*w],.5],[[X*out,up,Z*out],1]]) { pos.push(...p); nor.push(X*.35,.94,Z*.35); c.copy(a0).lerp(a1,q); C.push(c.r,c.g,c.b); } idx.push(b,b+1,b+2,b+1,b+3,b+2); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(idx); return g; }
function mushroom() { const cap=new THREE.LatheGeometry([[0,1.0],[.10,.99],[.24,.93],[.35,.80],[.40,.66],[.385,.635],[.30,.68],[.06,.74]].map(p=>new THREE.Vector2(...p).multiplyScalar(1)).reverse(),30), stem=wire([[.05,-.1,0],[.02,.25,.01],[-.01,.5,0],[0,.76,0]],.045,9,10); return join([[tinted(cap,(c,x,y,z,nx,ny)=>{ const a=Math.atan2(z,x); ny>0?c.set('#c9682a').lerp(col('#ffd58c'),smooth(.86,.64,y)*.8).multiplyScalar(.9+.1*Math.cos(a*24)*smooth(.86,.68,y)):c.set('#f3d9a8').multiplyScalar(.72+.2*Math.cos(a*30)); }),null,{ gloss:.45 }],[tinted(stem,(c,x,y)=>c.set('#8a5a34').lerp(col('#f6e3bd'),smooth(.0,.6,y))),null]]); }
function frond() { const pos=[], idx=[], C=[], nor=[], c=new THREE.Color(), at=k=>[k*1.9,1.75*Math.sin(k*1.9),0], N=17; for (let i=1; i<N; i++) for (const s of [-1,1]) { const k=i/N, [x,y]=at(k), l=.62*Math.sin(Math.min(1,k*1.25+.12)*Math.PI)**.8+.05, w=.062, b=pos.length/3; pos.push(x-w,y-.02,0,x+w*1.2,y,0,x+.16+w,y-.10*l,s*l*.6,x+.24,y-.34*l,s*l); for (let q=0; q<4; q++) nor.push(-.3,.9,s*.2); c.set('#2f6a2a').lerp(col('#a5cf4a'),.3+.6*k); for (const m of [.6,.7,1,1.1]) C.push(c.r*m,c.g*m,c.b*m); idx.push(...(s>0?[b,b+2,b+1,b,b+3,b+2]:[b,b+1,b+2,b,b+2,b+3])); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(idx); return g; }
function leaf() { const n=10, pos=[], idx=[]; for (let i=0; i<=n; i++) for (const s of [-1,0,1]) { const k=i/n, w=.30*Math.sin(Math.PI*k**.8)*(1+.12*Math.sin(k*22)); pos.push((k-.5)*1.3,.10*Math.sin(k*2.6)+(s?.10*w*3:.0)+.05,s*w); if (i<n&&s<1) { const a=i*3+s+1, b=a+3; idx.push(a,a+1,b,b,a+1,b+1); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return tinted(g,(c,x,y,z)=>c.set('#ffffff').multiplyScalar(.7+.5*Math.min(1,Math.abs(z)*5))); }

/* ---------- het pad: kop linksvoor, dan slingerend het bos in, en daarna om twee stammen omhoog ---------- */
const WAY=[[-1.75,1.95],[.12,.45],[2.1,-.95],[3.6,-2.5],[2.4,-4.3],[-1.2,-5.0],[-4.4,-6.1],[-5.6,-8.8],[-2.4,-10.9],[2.4,-11.2],[6.8,-12.4],[7.8,-15.8],[4.0,-18.7],[-2.6,-20.0],[-8.6,-22.4],[-9.8,-27],[-3.4,-30],[5.5,-32],[12,-36],[6,-46],[-10,-50]];
const height=(x,z)=>.34*(noise(x*.28+4,2,z*.28)-.5)+.10*(noise(x*.9,7,z*.9)-.5)+.02*Math.max(0,-z-8);
let track;
function path() {
  if (track) return track;
  const c=new THREE.CatmullRomCurve3(WAY.map(([x,z])=>V(x,0,z)),false,'centripetal'), len=c.getLength(), D=.06, list=[], n=Math.floor(len/D), S=c.getSpacedPoints(n);
  for (const p of S) list.push({ p:p.setY(height(p.x,p.z)),up:V(0,1,0) }); const ground=list.length;
  for (const [i,turns,dir] of [[0,5,1],[1,6,-1]]) { const [X,Z,R]=TREES[i], r=R*1.05+.02, step=1.42, around=tau*r, m=Math.floor(Math.hypot(around,step)*turns/D); for (let k=0; k<m; k++) { const a=dir*(k/m*turns*tau)-Math.PI/2, y=.55+k/m*turns*step, fat=.75*R*Math.exp(-(y+.5)*1.9); list.push({ p:V(X+Math.cos(a)*(r+fat),y,Z+Math.sin(a)*(r+fat)),up:V(Math.cos(a),0,Math.sin(a)),cut:!k }); } }
  return track={ list,D,ground };
}

let shapes;
export function woodlouse(root,kit) {
  const { group,mesh,batch }=kit, scene=root.parent, { list,D,ground }=path();
  shapes??={ seg:[segment(true),segment(false)],leg:[leg(true),leg(false)],head:head(),feel:[feeler(-1),feeler(1)],tail:tail(),ball:ball(),trunks:trunks(),log:log(),tuft:tuft(),shroom:mushroom(),frond:frond(),leaf:leaf() };
  mood(root,{ sky:1.15,key:4.6,rim:1.5,skyColor:'#dff0c8',groundColor:'#4a5a2c',keyColor:'#ffd896',rimColor:'#e8f6ff',from:[-6,6.6,-3.6] });
  const [,sun,fill]=scene.children.filter(o=>o.isLight); fill.position.set(3.5,5,9); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{ left:-8,right:8,top:7,bottom:-7,near:.5,far:24 }); sun.shadow.bias=-.0008; sun.shadow.normalBias=.03; sun.shadow.radius=4; sun.target.position.set(.6,0,-1.5); root.add(sun.target);
  const FOG=col('#6b9a5c'); scene.fog=new THREE.Fog(FOG,11,48); retreat(scene,9.5);

  /* ---------- lucht: warm licht tussen de stammen, met onscherpe lichtvlekken ---------- */
  const clock={ value:0 }, sky=new THREE.ShaderMaterial({ side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:{ fog:{ value:FOG } },vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:'varying vec3 dir; uniform vec3 fog; void main(){ vec3 d=normalize(dir); float a=length(vec2(atan(d.x,-d.z)+.34,(d.y-.10)*1.5)); vec3 c=mix(fog,vec3(.03,.17,.15),smoothstep(-.02,.55,d.y+abs(d.x)*.25)); c+=vec3(1.,.80,.36)*(.42*exp(-a*4.)+.22*exp(-a*1.6)); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }' });
  sky.onBeforeCompile=(_,r)=>{ if (r?.shadowMap) { r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; } };
  const dome=mesh(root,new THREE.SphereGeometry(1,24,16),sky); dome.frustumCulled=false; dome.renderOrder=-10;
  const BOKEH=46, blobs=new THREE.InstancedMesh(new THREE.CircleGeometry(1,28),new THREE.MeshBasicMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false }),BOKEH); { const o=new THREE.Object3D(), c=new THREE.Color(); for (let i=0; i<BOKEH; i++) { const x=(rnd(i)-.5)*84; o.position.set(x,1+rnd(i+40)*17,-58); o.scale.setScalar(.6+1.7*rnd(i+80)); o.updateMatrix(); blobs.setMatrixAt(i,o.matrix); blobs.setColorAt(i,c.set(['#ffe08a','#d6f08a','#8fd8a0'][i%3]).multiplyScalar(.03+.12*rnd(i+7)*Math.exp(-Math.abs(x+18)*.02))); } } blobs.renderOrder=-8; blobs.frustumCulled=false; root.add(blobs);

  /* ---------- grond en begroeiing ---------- */
  const marks=list.slice(0,ground).filter((_,i)=>i%9===0).map(q=>q.p), away=(x,z)=>{ let d=1e9; for (const p of marks) { const e=(p.x-x)**2+(p.z-z)**2; if (e<d) d=e; } return Math.sqrt(d); };
  const soil=(()=>{ const W=70, H=56, pos=[], idx=[]; for (let j=0; j<=H; j++) for (let i=0; i<=W; i++) { const q=j/H, z=8-72*q**1.75, x=(i/W-.5)*(20+(8-z)*1.5); pos.push(x,height(x,z),z); if (i<W&&j<H) { const a=j*(W+1)+i, b=a+W+1; idx.push(a,a+1,b,b,a+1,b+1); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return tinted(g,(c,x,y,z)=>c.set('#7a5638').lerp(col('#6f9a34'),smooth(.75,1.7,away(x,z)+.9*(noise(x*.8,3,z*.8)-.5)))); })();
  const earth=matte({ roughness:.95 }), was=earth.onBeforeCompile; earth.onBeforeCompile=sh=>{ was(sh); sh.uniforms.grit={ value:humus() }; sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vXZ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvXZ=position.xz;'); sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vXZ; uniform sampler2D grit;').replace('#include <color_fragment>','#include <color_fragment>\nfloat g1=texture2D(grit,vXZ*.23).r, g2=texture2D(grit,vXZ.yx*.071).r; diffuseColor.rgb*=.35+1.35*g1*g1+.45*g2;'); }; earth.customProgramCacheKey=()=>'bosgrond';
  const soilMesh=mesh(root,soil,earth); soilMesh.receiveShadow=true;
  // Voor een hoge smalle strook loopt de bosgrond naar voren door.
  { const g=new THREE.PlaneGeometry(90,40,60,30).rotateX(-Math.PI/2).translate(0,0,27.8), p=g.attributes.position; for (let i=0; i<p.count; i++) p.setY(i,height(p.getX(i),p.getZ(i))-.04); g.computeVertexNormals(); mesh(root,tinted(g,c=>c.set('#6f9a34')),earth); }
  const wood=mesh(root,shapes.trunks,matte({ roughness:.95 })); wood.receiveShadow=true;
  const nearTree=(x,z,m)=>TREES.some(([X,Z,R])=>Math.hypot(x-X,z-Z)<R*m);
  const sow=(n,seed,{ x=9,front=5.2,back=-17,free=()=>0,power=1.35 }={})=>{ const out=[]; for (let i=0; out.length<n&&i<n*14; i++) { const z=front+(back-front)*rnd(i*3.7+seed)**power, X=(rnd(i*7.1+seed)-.5)*2*(x+Math.max(0,-z)*.55); if (away(X,z)<free(X,z)||nearTree(X,z,1.25)) continue; out.push([X,height(X,z),z,rnd(i+seed),rnd(i*1.9+seed)]); } return out; };
  const near=(x,z)=>x>-4.2&&x<3.6&&z>-2.4?1:0;
  const LOG=[2.75,2.0], lean=.60, stump=mesh(root,shapes.log,wood.material,LOG[0],height(...LOG)+.34,LOG[1]); stump.rotation.y=lean; stump.castShadow=stump.receiveShadow=true;
  const onLog=(x,z,m)=>{ const X=x-LOG[0], Z=z-LOG[1], a=X*Math.cos(lean)-Z*Math.sin(lean), b=X*Math.sin(lean)+Z*Math.cos(lean); return Math.abs(a)<1.5+m&&Math.abs(b)<.42+m; };
  const litter=sow(40,210,{ x:5,front:4.4,back:-13,free:(x,z)=>onLog(x,z,.6)?99:near(x,z)?1.9:.95 }), clear=(x,z,m)=>onLog(x,z,m*.2)||litter.some(q=>Math.hypot(q[0]-x,q[2]-z)<m);
  const plant=(geo,spots,pose,mat,cast=false)=>{ const b=batch(root,geo,mat,spots.length); b.update(spots.length,(o,i)=>pose(o,spots[i],i)); b.mesh.receiveShadow=true; b.mesh.castShadow=cast; return b; };
  const soft=(o={})=>{ const m=matte({ roughness:.85,side:THREE.DoubleSide,...o }), was=m.onBeforeCompile; m.onBeforeCompile=sh=>{ was(sh); sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0')).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.23,.26,.09);'); }; m.customProgramCacheKey=()=>'blad'; return m; };
  const MOSS=['#ffffff','#e4f0a8','#c8e08a','#fff2b8'];
  plant(shapes.tuft,sow(1120,5,{ free:(x,z)=>clear(x,z,.62)?99:near(x,z)?1.75:.85 }),(o,[x,y,z,a,b])=>{ o.position.set(x,y-.05,z); o.rotation.set((a-.5)*.5,b*tau,(b-.5)*.5); const s=.24+.26*a+.02*Math.max(0,-z); o.scale.set(s,s*(.8+.7*b),s); return MOSS[Math.floor(b*97)%4]; },soft());
  plant(shapes.tuft,sow(520,77,{ x:4.2,front:4.2,back:-6,free:(x,z)=>clear(x,z,.55)?99:0 }),(o,[x,y,z,a,b])=>{ o.position.set(x,y-.03,z); o.rotation.set(0,b*tau,0); o.scale.set(.17+.09*a,.09+.05*b,.17+.09*a); return MOSS[Math.floor(b*97)%4]; },soft());
  const SHROOMS=[[2.75,-2.55,1.55,.1],[3.35,-3.1,1.05,.6],[2.35,-3.3,.85,2],[-3.75,-1.9,1.35,1],[-4.35,-1.4,.85,2.4],[-3.3,-2.6,.7,3],[5.6,-4.6,1.7,4],[-6.2,-3.3,1.6,.7]].filter(([x,z])=>away(x,z)>.75);
  const glowcap=matte({ roughness:.55,emissive:'#7a3208',emissiveIntensity:.55 }); plant(shapes.shroom,SHROOMS,(o,[x,z,s,r])=>{ o.position.set(x,height(x,z)-.03,z); o.rotation.set(.08*Math.sin(r*3),r*2,.10*Math.cos(r*5)); o.scale.setScalar(s); },glowcap,true);
  plant(shapes.frond,[[-5.0,-3.2],[4.9,-3.4],[-6.6,-7],[8.6,-6.5],[-1.2,-7.8],[1.4,-14.5],[-9.5,-11],[10,-15]].flatMap(([x,z],i)=>Array.from({length:6},(_,k)=>[x,z,k/6*tau+i,1+.35*rnd(i*6+k)])),(o,[x,z,r,s],i)=>{ o.position.set(x,height(x,z)-.1,z); o.rotation.y=r; o.scale.setScalar(s*1.05); },soft({ roughness:.7 }));
  plant(shapes.leaf,litter,(o,[x,y,z,a,b])=>{ o.position.set(x,y+.12,z); o.rotation.set((a-.5)*.3,b*tau,(b-.5)*.25); o.scale.setScalar(.55+.6*a); return ['#d9862e','#b5532a','#e0b04a','#8f5a34'][Math.floor(a*97)%4]; },soft({ roughness:.6 }));
  // Zwevend stof in het tegenlicht.
  const motes=(()=>{ const n=70, g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(Array.from({length:n},(_,i)=>[(rnd(i)-.5)*11,.4+rnd(i+30)*4.4,3.2-9*rnd(i+60)]).flat(),3)); const u={ clock,px:{ value:700 } }, m=new THREE.Points(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,vertexShader:'uniform float clock,px; varying float k; void main(){ vec3 p=position; float s=position.x*7.; p+=vec3(.35*sin(clock*.21+s),.25*sin(clock*.17+s*2.),.3*cos(clock*.19+s)); k=.35+.65*fract(s); vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=px*(.018+.03*fract(s*3.))/-q.z; }',fragmentShader:'varying float k; void main(){ float r=max(0.,1.-length(gl_PointCoord-.5)*2.); gl_FragColor=vec4(vec3(1.,.88,.52)*r*r*k*.75,1.); }' })); m.frustumCulled=false; m.renderOrder=6; m.onBeforeRender=r=>{ u.px.value=r.domElement.height*1.55; }; root.add(m); return m; })();

  /* ---------- het dier ---------- */
  const hide=matte({ roughness:.62 }), beast=group(root), step={ value:0 };
  const legPaint=matte({ roughness:.6 },{ key:'poot',uniforms:{ step },head:'attribute vec2 gait; uniform float step;\n',body:'float q=smoothstep(.45,1.65,position.z), w=step+gait.x; transformed.x+=gait.y*sin(w)*.26*q; transformed.y+=max(0.,cos(w))*.20*q;\n' });
  const many=(geo,mat,cap,cast=true)=>{ const g=geo.clone(), m=new THREE.InstancedMesh(g,mat,cap); m.frustumCulled=false; m.count=0; m.castShadow=cast; m.receiveShadow=true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (mat===legPaint) g.setAttribute('gait',new THREE.InstancedBufferAttribute(new Float32Array(cap*2),2)); beast.add(m); return m; };
  const segs=[many(shapes.seg[0],hide,FINE),many(shapes.seg[1],matte({ roughness:.62,side:THREE.DoubleSide }),SEGS,false)], legs=[many(shapes.leg[0],legPaint,FINE*2),many(shapes.leg[1],legPaint,SEGS*2,false)];
  const face=mesh(beast,shapes.head,hide), rear=mesh(beast,shapes.tail,hide), feel=shapes.feel.map((g,i)=>mesh(face,g,hide,.46,.42,(i?1:-1)*.24)); for (const m of [face,rear,...feel]) { m.castShadow=m.receiveShadow=true; }
  const curl=group(root), orbit=mesh(curl,shapes.ball,matte({ roughness:.62 })); orbit.castShadow=orbit.receiveShadow=true;

  const o=new THREE.Object3D(), M=new THREE.Matrix4(), X=V(), Y=V(), Z=V(), P=V(), Q=V(), tint=new THREE.Color();
  // Plek en stand op het pad, s wereldmaten achter het begin.
  function frame(s,scale,into) { const f=clamp(s/D,0,list.length-2), i=Math.floor(f), a=list[i], b=list[i+1], prev=list[Math.max(0,i-2)], next=list[Math.min(list.length-1,i+3)]; P.copy(a.p); if (!b.cut) P.lerp(b.p,f-i); if (s<0) P.addScaledVector(X.subVectors(list[0].p,list[6].p).normalize(),-s); X.subVectors(a.cut||prev.cut?a.p:prev.p,next.cut?b.p:next.p).normalize(); Y.copy(a.up); Y.addScaledVector(X,-Y.dot(X)).normalize(); Z.crossVectors(X,Y); into.makeBasis(X,Y,Z).setPosition(P); into.scale(Q.set(scale,scale,scale)); return into; }
  let raw=0, now=0, size=0, open=0, one=0, slow=1, shown='', pool, first=true, began=false; const bank=new THREE.Matrix4(), local=new THREE.Matrix4(), turn=new THREE.Matrix4();
  const legsOf=n=>n<=EXACT?n:Math.min(MOST,Math.round(EXACT+(MOST-EXACT)*Math.log10(n/EXACT)/Math.log10(999999999/EXACT)));
  // Meer poten: smallere ringen dichter op elkaar, zodat het lijf lang een gewone pissebed blijft en pas ver weg een trein wordt.
  const snug=k=>clamp(1.6/(1+k/8),.5,1), sizeOf=n=>mix(.37,1.42,1/(1+(Math.max(3,n/2)/8)**1.1));

  return {
    width:5.2,height:5.5,dir:[0,.36,1],look:[.05,.98,0],halo:'#6b9a5c',
    set(n) { raw=n||0; },
    update(t,dt) {
      if (first) { first=false; pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      clock.value=t; const k=glide(dt&&began?dt:0,8), want=legsOf(raw); began=true;
      if (raw) { if (!now||!dt) now=want; else { now*=(want/now)**k; if (Math.abs(now-want)<.5||Math.abs(now/want-1)<.004) now=want; } }
      const n=raw?Math.max(1,Math.round(now)):Math.max(1,Math.round(now||2)), aim=sizeOf(now||want||2); size=size&&dt?size+(aim-size)*k:aim;
      open+=((raw?1:0)-open)*glide(dt,9); if (Math.abs(open-(raw?1:0))<.004) open=raw?1:0; one+=((n===1&&raw?1:0)-one)*k; if (one<.004) one=0; if (one>.996) one=1;
      beast.visible=open>.01; curl.visible=open<.99;
      // Opgerold wiebelt hij zachtjes heen en weer.
      if (curl.visible) { const r=1.42*(1-open)+.001, roll=.13*Math.sin(t*.7); curl.position.set(.05-roll*r,height(.05,.55)+r*.97,.55); curl.rotation.y=-1.08; orbit.rotation.z=.30+roll; curl.scale.setScalar(r); }
      if (!beast.visible) return;
      const count=Math.max(3,Math.ceil(n/2)), c=size*mix(.55,1,open), q0=snug(count), p=PITCH*c*q0, len=count*p+1.9*PITCH*c, stroll=count<40?.16*Math.sin(t*.42)*(1-one):0, s0=Math.max(.25,2.55-len*.5)+stroll;
      step.value=t*(count<40?3.4*(1-one):4.2);
      // Eén poot: het hele lijf hangt erboven en hinkelt, met een zucht tussen elke sprong.
      const beat=dt?(t*.95)%1:.0, air=beat<.42?Math.sin(beat/.42*Math.PI):0, squash=one*(beat>=.42&&beat<.62?Math.sin((beat-.42)/.2*Math.PI)*.09:0); beast.position.y=one*c*(1.02+.55*air-squash); beast.rotation.set(one*.10*Math.sin(t*1.1),0,0);
      const key=[n,c.toFixed(4),s0.toFixed(4),one.toFixed(3)].join(); if (key===shown&&count>=40) return; shown=key;
      const fine=Math.min(count,FINE), low=count-fine; segs[0].count=fine; segs[1].count=low; let a=0, b=0;
      const wide=i=>1-.27*Math.exp(-i/1.15)-.20*Math.exp(-(count-1-i)/1.0), droop=one*.16;
      for (let i=0; i<count; i++) {
        frame(s0+(i+1)*p,c,M); if (one) { local.makeRotationZ(-droop*(1-i)); M.multiply(local); }
        const w=wide(i), seg=segs[i<FINE?0:1], j=i<FINE?i:i-FINE; local.makeScale(q0,.80+.20*w,w); turn.multiplyMatrices(M,local); seg.setMatrixAt(j,turn); seg.setColorAt(j,tint.setScalar(.92+.16*rnd(i*3+1)));
        // Eerst de paren van voren naar achteren; de laatste poot kan alleen staan. Bij één of twee poten zitten ze in het midden.
        const mine=n<=2?(i===1?n:0):Math.min(2,Math.max(0,n-i*2)), fan=.55*Math.exp(-i/1.6)-.60*Math.exp(-(Math.ceil(n/2)-1-i)/1.6);
        for (let q=0; q<mine; q++) { const side=q?-1:1, set=legs[i<FINE?0:1], at=i<FINE?a++:b++; local.makeRotationY(side>0?0:Math.PI); if (one&&n===1) { bank.makeRotationX(one*Math.PI*.5).scale(Q.set(1.5,1,1.5)); bank.setPosition(0,one*.86,-one*.40); local.multiply(bank); } else { bank.makeRotationY(fan*side); local.premultiply(bank); } bank.makeScale(.35+.65*q0,1,.90+.10*w); local.multiply(bank); turn.multiplyMatrices(M,local); set.setMatrixAt(at,turn); set.geometry.attributes.gait.setXY(at,-i*.95+(q?Math.PI:0),side); }
      }
      legs[0].count=a; legs[1].count=b; for (const m of [...segs,...legs]) { m.instanceMatrix.needsUpdate=true; if (m.instanceColor) m.instanceColor.needsUpdate=true; } for (const m of legs) m.geometry.attributes.gait.needsUpdate=true;
      const put=(m,s,rot)=>{ frame(s,c,M); if (rot) M.multiply(local.makeRotationZ(rot)); m.matrixAutoUpdate=false; m.matrix.copy(M); };
      put(face,s0+p-.54*PITCH*c,-one*.55); face.matrix.multiply(local.makeScale(.90,.92,.90)); put(rear,s0+count*p+.55*PITCH*c,one*.42);
      feel.forEach((m,i)=>{ const s=i?1:-1; m.rotation.set(0,s*(.10*Math.sin(t*1.3+i*1.7)),.14*Math.sin(t*1.7+i*2)*(1-one)-one*1.0); });
    },
  };
}
