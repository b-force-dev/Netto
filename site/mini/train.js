/* Een rode bergtrein die over een stenen viaduct rijdt. Elk rijtuig telt voor één; hoe meer rijtuigen, hoe verder de trein
   in lussen de berg op ligt. Boven verdwijnt het spoor in een tunnel, dus bij gekke gokken komt er gewoon geen einde aan. */
import * as THREE from 'three';
import { join } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { glide } from './flow.js';
import { framing, smooth } from './diorama.js';
import { mood } from './growth.js';
import { noise } from './anatomy.js';
import { peak, alpine } from './summit.js';

// Alles in rijtuiglengtes. PITCH is een rijtuig met zijn koppeling.
const DIR=[-.66,.36,1], PITCH=1.05, HEAD=5.2, ROWS=7, IDLE=9, FINE=24, SHRINK=190, RISE=.075, FLOOR=-4.3;
const wide=i=>8-.35*i, rowZ=(i,x)=>i?-5.3-3.3*(i-1)+.008*x*x:1.2-2.7*Math.sin(x*Math.PI/16)**2, gully=z=>1.7+.9*Math.sin(z*.33);

function layout() {
  const P=[[-11.6,-1.75],[-9.7,-1.55]];
  for (let i=0;i<ROWS;i++) {
    const s=i%2?-1:1, X=wide(i), N=10; for (let k=0;k<=N;k++) { const x=s*X*(k/N*2-1); P.push([x,rowZ(i,x)]); }
    const a=rowZ(i,s*X); if (i<ROWS-1) { const b=rowZ(i+1,s*X), r=(a-b)/2; for (let k=1;k<6;k++) { const w=k/6*Math.PI; P.push([s*(X+Math.sin(w)*r*1.05),(a+b)/2+Math.cos(w)*r]); } }
    else P.push([s*(X+1.3),a-.7],[s*(X+1.8),a-2.1],[s*(X+1.7),a-4],[s*(X+1.2),a-7],[s*(X+1.2),a-24]);
  }
  const line=new THREE.CatmullRomCurve3(P.map(([x,z])=>V(x,0,z)),false,'centripetal'); line.arcLengthDivisions=1600; const L=line.getLength(), N=Math.round(L/.1), pts=line.getSpacedPoints(N), step=L/N;
  pts.forEach((p,i)=>{ p.y=RISE*Math.max(0,i*step-3); });
  const at=(s,o=V())=>{ const k=Math.max(0,Math.min(N-1.001,s/step)), i=Math.floor(k); return o.copy(pts[i]).lerp(pts[i+1],k-i); };
  const n=pts.length, side=pts.map((p,i)=>{ const a=pts[Math.max(0,i-1)], b=pts[Math.min(n-1,i+1)]; return V(-(b.z-a.z),0,b.x-a.x).normalize(); });
  // Bruggen: het grote viaduct voor en kleine waar het spoor de kloof kruist.
  const span=[], over=pts.map((p,i)=>{ const s=i*step; if (s<30) return Math.abs(p.x)<6.9&&p.z>-1.2; return p.z<-3&&Math.abs(p.x-gully(p.z))<1.55; });
  for (let i=1;i<n;i++) { if (over[i]&&!over[i-1]) span.push([i*step]); if (!over[i]&&over[i-1]&&span.length) span.at(-1)[1]=i*step; }
  return { pts,side,step,L,N,at,over,span:span.filter(s=>s[1]) };
}
let way;
const natural=(x,z)=>{ const k=(-z-1.6)/3.3, up=k<0?.1:1.62*k; return up+(z<-23?.62*(-z-23)*(.75+.5*noise(x*.22,3,z*.22)):0)+3.4*Math.exp(-(((x+10.6)/2.3)**2+((z+1.9)/1.8)**2)*1.1); };
function land(x,z) {
  const out=Math.max(0,z), valley=smooth(-3.6,-1.5,z)*(1-smooth(6.3+out*1.1,9.2+out*1.6,Math.abs(x-.3)+2.6*(noise(z*.34,x*.12+(x>0?5:0),2)-.5)*smooth(1,4,z)));
  let near=1e9, y=0; for (let i=30;i<way.N-170;i+=4) { if (way.over[i]) continue; const p=way.pts[i], d=(p.x-x)**2+(p.z-z)**2; if (d<near) { near=d; y=p.y; } } near=Math.sqrt(near);
  const far=smooth(.6,2.2,near), rough=noise(x*.45,2,z*.45)*1.2+noise(x*1.3,5,z*1.3)*.5+noise(x*3.4,7,z*3.4)*.18-.95;
  const hi=natural(x,z)+rough*far*(1+Math.max(0,-z-20)*.09); let h=hi+(FLOOR+.55*noise(x*.4,1,z*.4)-hi)*valley;
  if (z<-1.5) h-=2.1*Math.exp(-(((x-gully(z))/.72)**2))*smooth(-2,-4.5,z)*(1-smooth(-25,-31,z));
  const bed=1-smooth(.34,1.25,near); return h+(y-.09-h)*bed-.5*valley*Math.exp(-(((x-gully(Math.min(z,2))-.25*out)/(.8+.05*out))**2));
}
// Gras op de vlakke stukken en gelaagde rots waar het steil is, per beeldpunt zodat de overgang scherp blijft.
function meadow() {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95 });
  m.onBeforeCompile=sh=>{ sh.vertexShader='varying vec3 vAt,vUp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position; vUp=normal;');
    sh.fragmentShader=`varying vec3 vAt,vUp; float hh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
      float hn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
      `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float px=length(fwidth(vAt)), fine=1.-smoothstep(.02,.09,px), mid=1.-smoothstep(.06,.2,px);
        float a=hn(vAt*vec3(1.6,1.1,1.6)), b=mix(.5,hn(vAt*vec3(3.,6.,3.)+a),mid), c=mix(.5,hn(vAt*vec3(8.,17.,8.)+b*2.),fine), crag=.5*a+.3*b+.2*c;
        float bare=smoothstep(-.02-px,.1+px,(1.-normalize(vUp).y)*.8+(crag-.5)*.7-.27); float layer=mix(.5,hn(vec3(vAt.x*.7,vAt.y*7.+crag*4.,vAt.z*.7)),mid);
        vec3 stone=mix(vec3(.15,.145,.17),vec3(.5,.45,.41),smoothstep(.2,.8,layer*.55+crag*.5)); stone*=.45+.6*smoothstep(.28,.6,b*.5+c*.5)+.12*a; float tuft=mix(.5,hn(vAt*vec3(7.,2.,7.)),mid);
        diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.28*tuft),stone,bare);`); }; return m;
}
function terrain(A=230,B=200,row=v=>24-63*v**.94,half=v=>23+20*v,mid=v=>-7+27*v) {
  const pos=[], col=[], idx=[], c=new THREE.Color(), T=['#4d8748','#7dab55','#7c7a80','#b3aca6','#f7fbff','#5f8f4a'].map(k=>new THREE.Color(k));
  for (let i=0;i<=B;i++) for (let j=0;j<=A;j++) { const v=i/B, z=row(v), x=(j/A*2-1)*half(v)+mid(v); pos.push(x,land(x,z),z); if (i<B&&j<A) { const p=i*(A+1)+j, q=p+A+1; idx.push(p,p+1,q,p+1,q+1,q); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); const N=g.attributes.normal;
  for (let i=0;i<pos.length/3;i++) { const [x,y,z]=[pos[i*3],pos[i*3+1],pos[i*3+2]], k=noise(x*.8,3,z*.8)*.6+.4*noise(x*3,1,z*3), s=N.getY(i)+(k-.5)*.16;
    c.copy(T[0]).lerp(T[1],smooth(.25,.75,k)).lerp(T[5],.6*smooth(6,11,y)); c.lerp(T[4],smooth(12.6,14,y+k*2.4)*smooth(.42,.6,s)); col.push(c.r,c.g,c.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); return g;
}
// Een doorsnede (u opzij, v omhoog) langs een stuk spoor trekken.
function sweep(s0,s1,cut,every=3) {
  const a=Math.max(0,Math.round(s0/way.step)), b=Math.min(way.N,Math.round(s1/way.step)), pos=[], idx=[], n=cut.length; let m=0;
  for (let i=a;;i=Math.min(b,i+every)) { const p=way.pts[i], q=way.side[i]; for (const [u,v] of cut) pos.push(p.x+q.x*u,p.y+v,p.z+q.z*u); m++; if (i>=b) break; }
  for (let i=0;i<m-1;i++) for (let j=0;j<n;j++) { const p=i*n+j, q=i*n+(j+1)%n; idx.push(p,q,p+n,q,q+n,p+n); }
  let g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g=g.toNonIndexed(); g.computeVertexNormals(); return g;
}
const slab=(u0,u1,v0,v1)=>[[u0,v0],[u0,v1],[u1,v1],[u1,v0]];
/* Metselwerk met bogen: een plat silhouet dat langs het spoor gebogen wordt. */
function arches(s0,s1,n,low,thick,pier) {
  const w=(s1-s0)/n, r=(w-pier)/2, top=-.1, spring=top-.3-r, shape=new THREE.Shape(), lean=.035, K=Math.ceil((s1-s0)/.22);
  shape.moveTo(s0,low); shape.lineTo(s0,top); for (let i=1;i<=K;i++) shape.lineTo(s0+(s1-s0)*i/K,top); shape.lineTo(s1,low);
  for (let i=n-1;i>=0;i--) { const c=s0+w*(i+.5), foot=r-lean*(spring-low); if (i===n-1) shape.lineTo(c+foot,low); else shape.lineTo(c+foot,low); shape.lineTo(c+r,spring); for (let k=1;k<=14;k++) { const a=k/14*Math.PI; shape.lineTo(c+Math.cos(a)*r,spring+Math.sin(a)*r); } shape.lineTo(c-foot,low); }
  const g=new THREE.ExtrudeGeometry(shape,{ depth:thick,bevelEnabled:false,steps:1 }), p=g.attributes.position, mark=new Float32Array(p.count*3), o=V();
  for (let i=0;i<p.count;i++) { const s=p.getX(i), y=p.getY(i), d=p.getZ(i)-thick/2, k=Math.min(way.N,Math.round(s/way.step)), q=way.side[k], flare=1+.09*Math.max(0,spring-y)/Math.max(.1,spring-low); way.at(s,o); mark.set([s,y,d],i*3); p.setXYZ(i,o.x+q.x*d*flare,o.y+y,o.z+q.z*d*flare); }
  g.setAttribute('mark',new THREE.BufferAttribute(mark,3)); g.computeVertexNormals(); return g;
}
function masonry() {
  const m=new THREE.MeshStandardMaterial({ color:'#cfc3ae',roughness:.9 });
  m.onBeforeCompile=sh=>{ sh.vertexShader='attribute vec3 mark; varying vec3 vMark; varying vec3 vFace;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMark=mark; vFace=normal;');
    sh.fragmentShader='varying vec3 vMark; varying vec3 vFace; float hb(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 b=vec2((vMark.x+vMark.z)/.27,vMark.y/.125); float row=floor(b.y); b.x+=row*.5+.3*hb(vec2(row,3.)); vec2 id=vec2(floor(b.x),row), f=fract(b), e=fwidth(b)*.8+.045; float line=smoothstep(0.,e.x,min(f.x,1.-f.x))*smoothstep(0.,e.y*1.6,min(f.y,1.-f.y)), soft=clamp(1.-max(fwidth(b.x),fwidth(b.y))*1.3,0.,1.);
      diffuseColor.rgb*=mix(1.,(.8+.36*hb(id))*mix(.62,1.,line),soft)*mix(vec3(1.),vec3(1.04,.99,.9),hb(id+7.)*soft); diffuseColor.rgb*=1.-.22*smoothstep(-2.,-4.6,vMark.y);`); }; return m;
}
function carriage(kind) {
  const RED='#d3202a', W=.265, base=.085, tall=.285;
  return bake((g,{ box,disc,group,plate })=>{
    const nose=kind==='kop'?.1:0; shine(box(g,RED,0,base+tall/2,-nose/2,W,tall,1-nose,.035),.55); shine(box(g,'#c9ced6',0,base+tall-.008,-nose/2,W*.86,.03,.95-nose,.014),.4);
    box(g,'#ffffff',0,base+.07,-nose/2,W+.004,.012,.965-nose);
    for (const s of [-1,1]) { const n=7; shine(box(g,'#1c2233',s*W/2,base+.175,-nose*.6,.008,.1,.88-nose,.003),1); for (let i=1;i<n;i++) box(g,i===2||i===5?RED:'#39425a',s*(W/2+.003),base+.175,-.44+.88*i/n,.006,.102,i===2||i===5?.05:.012); }
    box(g,'#2b2b33',0,.066,0,W*.8,.04,.9,.01); for (const z of [-.33,.33]) { box(g,'#3a3a44',0,.04,z,W*.86,.035,.2,.01); for (const q of [-.06,.06]) for (const s of [-1,1]) { const w=disc(g,'#6d6f7a',s*W*.36,.034,z+q,.034,.018,.034,12); w.rotation.z=Math.PI/2; } }
    box(g,'#26262e',0,base+tall*.42,.51,W*.62,tall*.66,.05); box(g,'#8f949e',0,base+tall+.018,-.2,.09,.024,.24,.008); box(g,'#8f949e',0,base+tall+.015,.18,.1,.018,.16,.006);
    if (kind==='kop') { // Schuine voorruit, lampen en een sneeuwploeg.
      const c=[[.4,base],[.52,base+.005],[.53,base+.09],[.485,base+.225],[.42,base+tall-.006],[.4,base+tall-.006]].map(([z,y])=>[z,y]); const f=plate(g,RED,c,W-.03,.014); f.rotation.y=-Math.PI/2; shine(f,.55);
      const v=shine(box(g,'#141a2a',0,base+.17,.508,W*.84,.122,.012,.005),1); v.rotation.x=-.46; for (const s of [-1,1]) shine(box(g,'#fff6d8',s*.088,base+.058,.541,.042,.018,.012,.005),1); shine(box(g,'#fff6d8',0,base+tall-.03,.465,.03,.014,.02,.004),1); const p=box(g,'#3a3a44',0,.05,.5,W*.84,.04,.05,.01); p.rotation.x=.4;
      const a=group(g,0,base+tall+.02,-.12); for (const s of [-1,1]) { const l=box(a,'#4a4d57',s*.03,.035,.02,.007,.007,.15); l.rotation.x=-.5; } box(a,'#4a4d57',0,.075,.085,.13,.008,.014); }
  });
}
// Hetzelfde rijtuig voor verderop, in een paar vlakken.
const distant=()=>join([['#d3202a',.265,.285,.93,.2275],['#c9ced6',.23,.03,.90,.383],['#ffffff',.269,.014,.93,.155],['#1c2233',.273,.1,.86,.26],['#d3202a',.279,.102,.05,.26,-.19],['#d3202a',.279,.102,.05,.26,.19],['#2b2b33',.21,.07,.86,.05],['#26262e',.16,.18,1.05,.2]].map(([c,w,h,d,y,z=0])=>[new THREE.BoxGeometry(w,h,d).translate(0,y,z),c]));
const conifer=()=>{ const L=[[new THREE.CylinderGeometry(.035,.05,.22,5).translate(0,.1,0),'#6a4c38']]; for (const [y,r,h,c] of [[.36,.27,.46,'#2f6b4a'],[.62,.21,.42,'#38794f'],[.88,.14,.4,'#468a58']]) { const g=new THREE.ConeGeometry(r,h,8,1).translate(0,y,0), p=g.attributes.position; for (let i=0;i<p.count;i++) if (p.getY(i)<y-h*.3) p.setY(i,p.getY(i)+(i%2?.04:-.03)); L.push([g,c]); } return join(L); };
const chalet=()=>bake((g,{ box,plate })=>{ box(g,'#f3ead8',0,.12,0,.56,.26,.44); box(g,'#8a5a3a',0,.33,0,.58,.2,.46); const r=plate(g,'#5b4a4a',[[-.42,.4],[0,.66],[.42,.4],[.42,.45],[0,.72],[-.42,.45]],.62,.005); const gable=plate(g,'#7a4d31',[[-.29,.42],[0,.63],[.29,.42]],.44,0); for (const x of [-.16,0,.16]) box(g,'#3b4256',x,.33,.235,.07,.08,.01); box(g,'#3b4256',-.12,.13,.225,.08,.08,.01); box(g,'#7a4d31',.12,.1,.225,.09,.19,.01); box(g,'#c1884f',0,.26,.29,.6,.03,.12); });
function portal() {
  const a=new THREE.Shape(); a.moveTo(-.5,-.2); a.lineTo(-.5,.72); a.lineTo(.5,.72); a.lineTo(.5,-.2); a.lineTo(.21,-.2); a.lineTo(.21,.3); a.absarc(0,.3,.21,0,Math.PI,false); a.lineTo(-.21,-.2);
  return join([[new THREE.ExtrudeGeometry(a,{ depth:.16,bevelEnabled:false }).translate(0,0,-.08),'#c9bda9'],[new THREE.BoxGeometry(1.1,.08,.24).translate(0,.75,0),'#ddd2bf'],[new THREE.PlaneGeometry(.44,.9).translate(0,.15,-.05),'#15131c'],[new THREE.TorusGeometry(.245,.035,6,16,Math.PI).translate(0,.3,.085),'#e2d8c6']]);
}

let shapes;
export function train(root,kit,item={}) {
  mood(root,{ sky:1.5,key:3.1,rim:1.9,skyColor:'#e6f1ff',groundColor:'#7c8f86',keyColor:'#fff0d2',rimColor:'#a9ccff',from:[-6,9,6] });
  way??=layout(); const reach=(way.L-10-HEAD)/PITCH, most=Math.floor(reach/(1-reach/SHRINK)); // zoveel rijtuigen passen er tot de tunnel boven
  const { group,mesh,batch }=kit, home=!!item.signs, B=way.span, first=B[0];
  shapes??=(()=>{
    const stone=B.map(([a,b],i)=>i?arches(a-.2,b+.2,3,-2.9,.44,.26):arches(a-.35,b+.35,7,-5.6,.54,.44)), bed=[], S0=2.2, S1=way.L-20;
    bed.push([sweep(S0,S1,[[-.32,-.12],[-.2,-.005],[.2,-.005],[.32,-.12]],4),'#8d8377']); for (const u of [-.09,.09]) bed.push([sweep(S0,S1,slab(u-.013,u+.013,-.01,.026),4),'#5b5560',{ gloss:.5 }]);
    B.forEach(([a,b],i)=>{ const u=i?.22:.27, o=i?.2:.35; for (const s of [-1,1]) { bed.push([sweep(a-o,b+o,slab(s*u-.05,s*u+.05,-.13,-.05),3),'#e4dac6'],[sweep(a-o,b+o,slab(s*u-.028,s*u+.028,-.05,i?.03:.055),3),'#cfc3ae']); } });
    const ties=[]; for (let s=S0;s<S1;s+=.17) ties.push(s);
    return { stone,bed:join(bed),land:terrain(),front:terrain(70,24,v=>110-88*v**.6,v=>120-60*v,()=>-20),cars:[carriage('kop'),carriage('mid'),distant()],tree:conifer(),chalet:chalet(),portal:portal(),ties,peaks:[peak(3),peak(11)] };
  })();
  const S=shapes, skin=matte({ roughness:.72 }), world=group(root), scene=root.parent, o3=new THREE.Object3D(), p0=V(), p1=V();
  const fog=scene.fog=new THREE.Fog(scene.background,10,60); let size=1;
  // De mist begint achter de trein, hoe ver de camera ook staat: in de smalle strook van de uitslag is dat een heel eind.
  scene.onBeforeRender=(r,s,cam)=>{ if (cam.far<260) { cam.far=260; cam.updateProjectionMatrix(); } const d=Math.max(9.5,cam.position.length()); fog.near=d+size*8; fog.far=d+size*95; };
  const grass=meadow(); mesh(world,S.land,grass); mesh(world,S.front,grass,0,-.12,0); mesh(world,S.bed,skin); const wall=masonry(); for (const g of S.stone) mesh(world,g,wall);
  const face=(o,s,back)=>{ way.at(s,p0); way.at(s+(back?-.1:.1),p1); o.position.copy(p0); o.rotation.set(0,Math.atan2(p1.x-p0.x,p1.z-p0.z),0); };
  const tie=batch(world,new THREE.BoxGeometry(.3,.02,.05),'#6b5145',S.ties.length); tie.update(S.ties.length,(o,i)=>{ face(o,S.ties[i]); });
  // Tunnels: links in de rots en helemaal boven.
  let end=way.L-19; for (let s=way.L-26;s<way.L-8;s+=.15) { way.at(s,p0); if (land(p0.x,p0.z)>p0.y+.55) { end=s; break; } }
  for (const [s,back] of [[2.35,false],[end,true]]) { const g=mesh(world,S.portal,skin); face(g,s,back); }

  /* ---------- omgeving ---------- */
  const free=(x,z)=>{ let d=1e9; for (let i=0;i<way.N-170;i+=5) { const p=way.pts[i]; d=Math.min(d,(p.x-x)**2+(p.z-z)**2); } return Math.sqrt(d); };
  const woods=[]; for (let i=0;i<2600&&woods.length<560;i++) { const z=9-37*rnd(i*3+1), x=(rnd(i*7+2)*2-1)*(15+.3*(9-z)); if (noise(x*.28+3,4,z*.28)<.47||Math.abs(x-gully(z))<1.3||free(x,z)<.62) continue; const y=land(x,z); if (y>11.5||Math.abs(land(x+.3,z)-y)>.34||y<FLOOR+.12&&Math.abs(x-gully(2))<2.2) continue; woods.push([x,y,z]); }
  batch(world,S.tree,matte({ roughness:.9 }),woods.length).update(woods.length,(o,i)=>{ const [x,y,z]=woods[i], s=.75+.75*rnd(i*5); o.position.set(x,y-.03,z); o.rotation.y=i*2.1; o.scale.set(s,s*(1+.25*rnd(i*9)),s); return ['#ffffff','#d9ecc9','#c6dfd6'][i%3]; });
  for (const [x,z,r,s] of [[-4.6,5.6,.5,1.25],[-3.1,6.7,.2,1.1],[5.9,4.6,-.4,1.2],[9.9,-7.6,-.3,1.15],[-10.9,-8.6,.6,1.15]]) { const h=mesh(world,S.chalet,skin,x,land(x,z)-.03,z); h.rotation.y=r; h.scale.setScalar(s); }
  const flow={ value:0 }, river=(()=>{ const pos=[], uv=[], idx=[]; let m=0; for (let z=-27;z<13;z+=.3) { const out=Math.max(0,z), x=gully(Math.min(z,2))+.25*out, w=z<-3?.2:.34+.05*out, y=Math.max(land(x,z),land(x-w*.6,z),land(x+w*.6,z))+.07; for (const s of [-1,1]) { pos.push(x+s*w,y,z); uv.push(s,z); } if (m) { const p=m*2; idx.push(p-2,p,p-1,p-1,p,p+1); } m++; } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const wet=new THREE.MeshStandardMaterial({ color:'#3fa3b8',roughness:.75,side:THREE.DoubleSide }); wet.onBeforeCompile=sh=>{ sh.uniforms.flow=flow; sh.vertexShader='varying vec2 vR; varying float vN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=uv; vN=normal.y;'); sh.fragmentShader='varying vec2 vR; varying float vN; uniform float flow; float hw(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float nw(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hw(i),hw(i+vec2(1,0)),f.x),mix(hw(i+vec2(0,1)),hw(i+vec2(1,1)),f.x),f.y); }\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat w=nw(vec2(vR.x*2.5,vR.y*2.2-flow*1.6))*.6+nw(vec2(vR.x*6.,vR.y*5.-flow*2.6))*.4; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.98,1.),max(smoothstep(.62,.74,w)*.7,(1.-smoothstep(.7,.93,abs(vN)))*(.45+.55*w)));'); };
  mesh(world,river,wet);
  const snow=alpine('.16'); for (const [k,x,y,z,s,r] of [[0,-19,3,-54,6.5,.4],[1,4,5,-62,8.5,2.2],[0,27,2,-56,7,3.6],[1,-40,0,-58,6.5,1]]) { const m=mesh(world,S.peaks[k],snow,x,y,z); m.scale.set(s,s*1.15,s); m.rotation.y=r; }
  if (home) { const g=group(world), w=(first[1]-first[0]+.7)/7; for (const [m,k,y] of [['+',2,-.7],['×',3,-.7],['÷',4,-.7],['=',5,-.7]]) { const s=first[0]-.35+w*k, q=group(g); face(q,s); q.rotation.y-=Math.PI/2; const out=way.side[Math.round(s/way.step)]; const f=Math.sign(out.z)*.285; q.position.x+=out.x*f; q.position.z+=out.z*f; kit.sign(q,'#7a6c5a',m,0,y,0,.4,.06); } }

  /* ---------- de trein ---------- */
  const red=matte({ roughness:.5 }), heads=batch(world,S.cars[0],red,2), mids=batch(world,S.cars[1],red,FINE), rear=batch(world,S.cars[2],red,most);
  // Hoe langer de trein, hoe kleiner elk rijtuig naast de berg: het aantal blijft precies kloppen en er is geen lengte waarbij hij opeens niet meer groeit.
  let small=1; const seat=(o,s,flip)=>{ way.at(s-.33*small,p0); way.at(s+.33*small,p1); o.scale.set(small**.6,small**.6,small); o.position.copy(p0).add(p1).multiplyScalar(.5); o.position.y+=.024; const d=p0.sub(p1); if (flip) d.negate(); o.rotation.set(-Math.atan2(d.y,Math.hypot(d.x,d.z)),Math.atan2(d.x,d.z),0,'YXZ'); };
  const box=framing(world,DIR,6.8,5.6), mix=(a,b,k)=>a+(b-a)*k, idle=home?26:IDLE;
  let want=idle, now=idle, start=true, was=-1;
  return {
    height:5.8,width:6.9,dir:DIR,look:[0,0,0],halo:'#cfe3ff',
    set(n) { want=n?Math.max(1,Math.min(most,n)):idle; },
    update(t,dt) {
      now+=(want-now)*(start?1:glide(dt,3.4)); if (Math.abs(want-now)<.04) now=want; start=false; flow.value=t;
      const n=Math.max(1,Math.round(now)); small=1/(1+now/SHRINK); const step=PITCH*small, s0=HEAD-.9*Math.sin(t*.13), tail=n>1&&HEAD+n*step<end, middle=Math.max(0,n-1-(tail?1:0));
      heads.update(tail?2:1,(o,i)=>seat(o,s0+(i?(n-1)*step:0),!!i)); mids.update(Math.min(FINE,middle),(o,i)=>seat(o,s0+(i+1)*step)); rear.update(Math.max(0,middle-FINE),(o,i)=>seat(o,s0+(i+1+FINE)*step));
      if (now!==was) {
        was=now; // Eerst het viaduct van dichtbij, daarna steeds meer van de berg.
        const long=now*small, a=smooth(4,22,long), b=smooth(16,reach*.92,long), f=(p,q,r)=>mix(mix(p,q,a),r,b), top=RISE*(HEAD+long*PITCH);
        const s=box([[f(-8.2,-9.3,-10),f(.6,8.4,10),f(-2.7,-3.6,-3.6),f(1.1,2.0,top+1.6),f(-1,-3,-2-.155*long),f(1.6,2,2.4)]]);
        size=s;
      }
    },
  };
}
