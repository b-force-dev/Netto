/* Een rode bergtrein die over een stenen viaduct rijdt. Elk rijtuig telt voor één; hoe meer rijtuigen, hoe verder de trein
   in lussen de berg op ligt. De berg houdt niet op: de lussen worden breder, het viaduct wordt kleiner en bij duizenden rijtuigen ligt de trein in de sneeuw. */
import * as THREE from 'three';
import { join } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { glide } from './flow.js';
import { framing, smooth } from './diorama.js';
import { mood } from './growth.js';
import { noise } from './anatomy.js';
import { slow } from '../slow.js';
import { herds, sectors, slicesOf } from './sectors.js';

// Alles in rijtuiglengtes. PITCH is een rijtuig met zijn koppeling.
const DIR=[-.66,.36,1], PITCH=1.05, HEAD=5.2, IDLE=9, FINE=14, RISE=.075, FLOOR=-4.3, EXACT=420, DEEP=760;
// De lussen: eerst net zo ver uit elkaar, hogerop steeds ruimer. big(z) = hoeveel ruimer dan bij het viaduct.
const big=z=>Math.sqrt(Math.max(1,-z/12)), gully=z=>1.7+.9*Math.sin(z*.33)*Math.min(1,20/Math.max(20,-z))+.10*Math.max(0,-z-24)*Math.sin(1.9*Math.log(Math.max(1,-z/24)));
const ROW=[{ z:1.2,X:8,d:3.3 }]; for (let z=-5.3; z>-DEEP;) { const i=ROW.length, d=3.3*big(z); ROW.push({ z,X:i<4?8-.35*i:6.8*(-z/12)**.93,d }); z-=d; }
const rowZ=(i,x)=>i?ROW[i].z+.155*ROW[i].d*(x/ROW[i].X)**2:1.2-2.7*Math.sin(x*Math.PI/16)**2;

function layout() {
  const P=[[-11.6,-1.75],[-9.7,-1.55]], ROWS=ROW.length;
  for (let i=0;i<ROWS;i++) {
    const s=i%2?-1:1, X=ROW[i].X, N=10; for (let k=0;k<=N;k++) { const x=s*X*(k/N*2-1); P.push([x,rowZ(i,x)]); }
    if (i===ROWS-1) break; const a=rowZ(i,s*X), Y=ROW[i+1].X, b=rowZ(i+1,s*Y), r=(a-b)/2; for (let k=1;k<6;k++) { const w=k/6*Math.PI; P.push([s*(X+(Y-X)*k/6+Math.sin(w)*r*1.05),(a+b)/2+Math.cos(w)*r]); }
  }
  // Punten langs het spoor: dicht bij het viaduct elke decimeter, hogerop steeds verder uit elkaar.
  const line=new THREE.CatmullRomCurve3(P.map(([x,z])=>V(x,0,z)),false,'centripetal'), pts=[], S=[], row=[], M=P.length-1, a=V(), b=V(); let run=0, from=0, y=0;
  for (let k=0;k<M;k++) { line.getPoint(k/M,a); line.getPoint((k+1)/M,b); const g=big(a.z), n=Math.max(2,Math.round(a.distanceTo(b)*1.02/(.1*g))); for (let j=0;j<n;j++) { const p=line.getPoint((k+j/n)/M), o=pts.at(-1); if (o) { const l=Math.hypot(p.x-o.x,p.z-o.z), e=big(p.z), w=e>1.0001?.495*3.3*e/(2.13*6.8*(-p.z/12)**.93+3.3*e*1.6):RISE; run+=l; if (run>3) y+=l*Math.max(.05,w); } p.y=y; if (k>1&&(k-2)%16===0&&!j) row.push(pts.length); pts.push(p); S.push(run); } }
  const N=pts.length-1, L=run, find=s=>{ let p=0, q=N; while (q-p>1) { const m=p+q>>1; if (S[m]<=s) p=m; else q=m; } return p; };
  const at=(s,o=V())=>{ const i=find(s); return o.copy(pts[i]).lerp(pts[i+1],Math.min(1,Math.max(0,(s-S[i])/(S[i+1]-S[i])))); };
  const n=pts.length, side=pts.map((p,i)=>{ const a=pts[Math.max(0,i-1)], b=pts[Math.min(n-1,i+1)]; return V(-(b.z-a.z),0,b.x-a.x).normalize(); });
  // Bruggen: het grote viaduct voor en kleine waar het spoor de kloof kruist.
  const span=[], over=pts.map((p,i)=>{ if (S[i]<30) return Math.abs(p.x)<6.9&&p.z>-1.2; return p.z<-3&&Math.abs(p.x-gully(p.z))<1.55*big(p.z); });
  for (let i=1;i<n;i++) { if (over[i]&&!over[i-1]) span.push([S[i]]); if (!over[i]&&over[i-1]&&span.length) span.at(-1)[1]=S[i]; }
  // Per lus: waar hij in de lijst staat, en de hoogte van het spoor op elke diepte.
  const tall=ROW.map((q,i)=>pts[Math.min(N,row[i]+Math.round(((row[i+1]??N)-row[i])*.42))].y);
  const level=z=>{ if (z>=ROW[1].z) return tall[1]+.49*(ROW[1].z-z); let i=1; while (i<ROWS-2&&ROW[i+1].z>z) i++; const k=(ROW[i].z-z)/(ROW[i].z-ROW[i+1].z); return tall[i]+(tall[i+1]-tall[i])*k; };
  // Dichtstbijzijnde punt van het spoor: alleen de lussen in de buurt tellen.
  const close=(x,z)=>{ let d=1e9, w=-1; for (let i=0;i<ROWS;i++) { const q=ROW[i]; if (q.z-z>q.d*3) continue; if (z-q.z>q.d*3.2) break; const a=row[i], b=row[i+1]??N, step=i<1?3:5; for (let j=a;j<b;j+=step) { const p=pts[j], e=Math.abs(p.x-x); if (e>4*q.d) { j+=Math.max(0,Math.floor((e-3*q.d)/(.14*big(p.z)))-step); continue; } const f=(p.x-x)**2+(p.z-z)**2; if (f<d) { d=f; w=j; } } } return { d:Math.sqrt(d),i:w }; };
  return { pts,side,S,L,N,at,over,find,level,close,span:span.filter(s=>s[1]) };
}
let way;
const natural=(x,z)=>{ const k=(-z-1.6)/3.3, near=k<0?.1:1.62*k, k2=smooth(-6,-12,z); return near*(1-k2)+(k2?way.level(z):0)*k2+3.4*Math.exp(-(((x+10.6)/2.3)**2+((z+1.9)/1.8)**2)*1.1); };
function land(x,z) {
  const out=Math.max(0,z), g=big(z), valley=smooth(-3.6,-1.5,z)*(1-smooth(6.3+out*1.1,9.2+out*1.6,Math.abs(x-.3)+2.6*(noise(z*.34,x*.12+(x>0?5:0),2)-.5)*smooth(1,4,z)));
  const c=way.close(x,z), free=c.i<0||way.over[c.i], near=free?1e9:c.d/g, y=free?0:way.pts[c.i].y;
  const far=smooth(.6,1.7,near), R=Math.hypot(x,z), G=big(-R), q=1/G, far2=smooth(60,110,R), rough=noise(x*.45*q,2,z*.45*q)*1.2+noise(x*1.3*q,5,z*1.3*q)*(.5-.3*far2)+(R<40?noise(x*3.4*q,7,z*3.4*q)*.18*(1-smooth(20,40,R)):0)-.95, wild=z<-20?smooth(1,1.5,Math.abs(x)/(7+.57*-z))*(noise(x*2.2/-z+5,3,z*2.2/-z+Math.log(-z)*3)-.38)*.42*-z:0;
  const hi=natural(x,z)+rough*far*G*1.15+wild; let h=hi+(FLOOR+.55*noise(x*.4,1,z*.4)-hi)*valley;
  if (z<-1.5) h-=2.1*g*Math.exp(-(((x-gully(z))/(.72*g))**2))*smooth(-2,-4.5,z);
  const bed=1-smooth(.34,1.25,near); return h+(y-.09*g-h)*bed-.5*valley*Math.exp(-(((x-gully(Math.min(z,2))-.25*out)/(.8+.05*out))**2));
}
const forest=(x,z)=>{ const q=1/big(-Math.hypot(x,z)); return smooth(.50,.56,noise(x*.16*q,8,z*.16*q)*.7+.3*noise(x*.9*q,4,z*.9*q)); };
// Gras op de vlakke stukken en gelaagde rots waar het steil is, per beeldpunt zodat de overgang scherp blijft.
function meadow() {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95 });
  m.onBeforeCompile=sh=>{ sh.vertexShader='varying vec3 vAt,vUp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position; vUp=normal;');
    // De korrel van rots en gras wordt grover naarmate de berg verder weg is. Zo is hij van dichtbij én van ver scherp.
    sh.fragmentShader=`varying vec3 vAt,vUp; float hh(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      float hn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
      vec4 rock(vec3 p){ float a=hn(p*vec3(1.6,1.1,1.6)), b=hn(p*vec3(3.,6.,3.)+a), c=hn(p*vec3(8.,17.,8.)+b*2.), k=.5*a+.3*b+.2*c; return vec4(k,hn(vec3(p.x*.7,p.y*7.+k*4.,p.z*.7)),b*.5+c*.5,hn(p*vec3(7.,2.,7.))); }
      float gCrag, gBare, gSize;
      `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float px=max(length(dFdx(vAt)),length(dFdy(vAt))), o=max(0.,log2(px/.022)), lo=floor(o), mixer=smoothstep(.25,.75,o-lo); gSize=exp2(o); vec4 k=rock(vAt/exp2(lo)); if (mixer>0.) k=mix(k,rock(vAt/exp2(lo+1.)+7.3),mixer); gCrag=k.x*.5+k.y*.25+k.z*.25;
        gBare=smoothstep(-.02,.06,(1.-normalize(vUp).y)*.8+(k.x-.5)*.8-.30); vec3 stone=mix(vec3(.13,.13,.16),vec3(.52,.47,.43),smoothstep(.25,.75,k.y*.55+k.x*.5)); stone*=.5+.65*smoothstep(.3,.62,k.z)+.12*k.x;
        diffuseColor.rgb=mix(diffuseColor.rgb*(.84+.32*k.w),stone,gBare);`).replace('#include <normal_fragment_maps>',`{ float hgt=gCrag*gSize*mix(.06,.34,gBare)*length(dFdx(-vViewPosition))/max(1e-6,length(dFdx(vAt))); vec3 ex=dFdx(-vViewPosition), ey=dFdy(-vViewPosition), ra=cross(ey,normal), rb=cross(normal,ex); float dt=dot(ex,ra); normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(hgt)*ra+dFdy(hgt)*rb)); }`); }; return m;
}
// Een net in ringen, met de meeste punten bij het viaduct en langs de lussen. Zo loopt het dal door tot achter de kijker.
function* terrain(A=172) {
  const pos=[], col=[], idx=[], c=new THREE.Color(), T=['#4d8748','#7dab55','#5f8f4a','#f7fbff','#2f5f3c'].map(k=>new THREE.Color(k)), R=[]; for (let r=.2; r<DEEP*1.9; r+=r<16?.38:(r<100?.5:1.05)*big(-r)) R.push(r);
  for (const [i,r] of R.entries()) { if (i%3===2) yield; for (let j=0;j<A;j++) { const u=j/A*2-1, a=Math.PI*u*(.45+.55*u*u), x=Math.sin(a)*r, z=-Math.cos(a)*r; pos.push(x,land(x,z),z); if (i) { const p=(i-1)*A+j, q=(i-1)*A+(j+1)%A; idx.push(p,q,p+A,q,q+A,p+A); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); const N=g.attributes.normal; yield;
  for (let i=0;i<pos.length/3;i++) { if (i%4000===3999) yield; const [x,y,z]=[pos[i*3],pos[i*3+1],pos[i*3+2]], r=Math.hypot(x,z), q=1/big(-r), k=noise(x*.8*q,3,z*.8*q)*.6+.4*noise(x*3*q,1,z*3*q), s=N.getY(i)+(k-.5)*.16;
    c.copy(T[0]).lerp(T[1],smooth(.25,.75,k)).lerp(T[2],.6*smooth(6,11,y)); c.lerp(T[4],.85*forest(x,z)*smooth(26,60,r)*(1-smooth(95,150,y))); c.lerp(T[3],smooth(115,165,y+k*55)*smooth(.42,.6,s)); col.push(c.r,c.g,c.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); return g;
}
// Een doorsnede (u opzij, v omhoog) langs een stuk spoor trekken.
function sweep(s0,s1,cut,every=3) {
  const a=way.find(Math.max(0,s0)), b=Math.min(way.N,way.find(s1)+1), pos=[], idx=[], n=cut.length; let m=0;
  for (let i=a;;i=Math.min(b,i+every*(way.S[i]>160?3:1))) { const p=way.pts[i], q=way.side[i], g=big(p.z); for (const [u,v] of cut) pos.push(p.x+q.x*u*g,p.y+v*g,p.z+q.z*u*g); m++; if (i>=b) break; }
  for (let i=0;i<m-1;i++) for (let j=0;j<n;j++) { const p=i*n+j, q=i*n+(j+1)%n; idx.push(p,q,p+n,q,q+n,p+n); }
  let g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g=g.toNonIndexed(); g.computeVertexNormals(); return g;
}
const slab=(u0,u1,v0,v1)=>[[u0,v0],[u0,v1],[u1,v1],[u1,v0]];
/* Metselwerk met bogen: een plat silhouet dat langs het spoor gebogen wordt. */
function arches(s0,s1,n,low,thick,pier,size=1) {
  const w=(s1-s0)/n, r=(w-pier)/2, top=-.1*size, spring=top-.3*size-r, shape=new THREE.Shape(), lean=.035, K=Math.ceil((s1-s0)/.22/size);
  shape.moveTo(s0,low); shape.lineTo(s0,top); for (let i=1;i<=K;i++) shape.lineTo(s0+(s1-s0)*i/K,top); shape.lineTo(s1,low);
  for (let i=n-1;i>=0;i--) { const c=s0+w*(i+.5), foot=r-lean*(spring-low); if (i===n-1) shape.lineTo(c+foot,low); else shape.lineTo(c+foot,low); shape.lineTo(c+r,spring); for (let k=1;k<=14;k++) { const a=k/14*Math.PI; shape.lineTo(c+Math.cos(a)*r,spring+Math.sin(a)*r); } shape.lineTo(c-foot,low); }
  const g=new THREE.ExtrudeGeometry(shape,{ depth:thick,bevelEnabled:false,steps:1 }), p=g.attributes.position, mark=new Float32Array(p.count*3), o=V();
  for (let i=0;i<p.count;i++) { const s=p.getX(i), y=p.getY(i), d=p.getZ(i)-thick/2, q=way.side[way.find(s)], flare=1+.09*Math.max(0,spring-y)/Math.max(.1,spring-low); way.at(s,o); mark.set([s/size,y/size,d/size],i*3); p.setXYZ(i,o.x+q.x*d*flare,o.y+y,o.z+q.z*d*flare); }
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

// Rijtuigen heel ver weg: rood met een donkere raamband en een licht dak.
const speck=()=>join([['#ee2630',.265,.32,.96,.23],['#8f1a26',.275,.08,.84,.25]].map(([c,w,h,d,y])=>[new THREE.BoxGeometry(w,h,d).translate(0,y,0),c]));
const fir=()=>join([[new THREE.ConeGeometry(.30,1.25,6,1).translate(0,.66,0),'#35724c']]);
function fuse(list) { // losse bogen in één tekening
  const g=new THREE.BufferGeometry(); list=list.map(q=>q.index?q.toNonIndexed():q); for (const k of ['position','normal','mark']) { const a=new Float32Array(list.reduce((n,q)=>n+q.attributes[k].array.length,0)); let at=0; for (const q of list) { a.set(q.attributes[k].array,at); at+=q.attributes[k].array.length; } g.setAttribute(k,new THREE.BufferAttribute(a,3)); } return g;
}
const shapes=slow(function*() {
  way??=layout(); yield; const B=way.span, stone=[];
  for (const [i,[a,b]] of B.entries()) { const g=big(way.at((a+b)/2).z); stone.push(i?arches(a-.2*g,b+.2*g,3,-2.9*g,.44*g,.26*g,g):arches(a-.35,b+.35,7,-5.6,.54,.44)); } yield;
  const bed=[], S0=2.2, S1=way.L-1; bed.push([sweep(S0,S1,[[-.32,-.12],[-.2,-.005],[.2,-.005],[.32,-.12]],4),'#8d8377']); yield; for (const u of [-.09,.09]) bed.push([sweep(S0,260,slab(u-.013,u+.013,-.01,.026),4),'#5b5560',{ gloss:.5 }]);
  B.slice(0,9).forEach(([a,b],i)=>{ const g=big(way.at((a+b)/2).z), u=i?.22:.27, o=(i?.2:.35)*g; for (const s of [-1,1]) { bed.push([sweep(a-o,b+o,slab(s*u-.05,s*u+.05,-.13,-.05),3),'#e4dac6'],[sweep(a-o,b+o,slab(s*u-.028,s*u+.028,-.05,i?.03:.055),3),'#cfc3ae']); } }); yield;
  const ties=[]; for (let s=S0;s<150;s+=.17) ties.push(s);
  const ground=yield* terrain();
  const cars=[carriage('kop')]; yield; cars.push(carriage('mid'),distant(),speck()); yield;
  const woods=[], far=[]; for (let i=0;i<2600&&woods.length<520;i++) { if (i%60===59) yield; const z=9-37*rnd(i*3+1), x=(rnd(i*7+2)*2-1)*(15+.3*(9-z)); if (noise(x*.28+3,4,z*.28)<.47||Math.abs(x-gully(z))<1.3*big(z)||way.close(x,z).d<.62*big(z)) continue; const y=land(x,z); if (Math.abs(land(x+.3,z)-y)>.34||y<FLOOR+.12&&Math.abs(x-gully(2))<2.2) continue; woods.push([x,y,z]); }
  for (let i=0;i<9000&&far.length<1700;i++) { if (i%60===59) yield; const z=-27*(13)**(rnd(i*3+5)), q=1/big(z), x=(rnd(i*7+3)*2-1)*(8+.95*-z); if (forest(x,z)<.4||Math.abs(x-gully(z))<1.3/q||way.close(x,z).d<.55/q) continue; const y=land(x,z); if (y>185||Math.abs(land(x+.4/q,z)-y)>.5/q) continue; far.push([x,y,z]); }
  return { stone:fuse(stone),bed:join(bed),land:ground,cars,tree:conifer(),fir:fir(),chalet:chalet(),portal:portal(),ties,woods,far };
});

export function* train(root,kit,item={}) {
  const S=shapes(), { group,mesh,batch }=kit, home=!!item.signs, first=way.span[0], most=(way.L-HEAD-6)/PITCH;
  mood(root,{ sky:1.5,key:3.1,rim:1.9,skyColor:'#e6f1ff',groundColor:'#7c8f86',keyColor:'#fff0d2',rimColor:'#a9ccff',from:[-6,9,6] });
  const skin=matte({ roughness:.72 }), world=group(root), scene=root.parent, o3=new THREE.Object3D(), p0=V(), p1=V();
  const fog=scene.fog=new THREE.Fog('#bfdcf3',10,60), tip=V(); scene.background=fog.color; let haze=40;
  // De mist begint achter de laatste wagen, hoe ver de camera ook staat: in de smalle strook van de uitslag is dat een heel eind.
  scene.onBeforeRender=(r,s,cam)=>{ if (cam.far<260) { cam.far=260; cam.updateProjectionMatrix(); } fog.near=cam.position.distanceTo(tip)+.5;
    const tall=smooth(1.15,.75,cam.aspect); if (tall) { cam.rotateX(.065*tall); cam.updateMatrixWorld(true); } // in een hoog beeld minder gras en meer lucht
    fog.far=fog.near+haze; };
  const grass=meadow(); yield; sectors(mesh(world,S.land,grass),slicesOf(24)); yield; sectors(mesh(world,S.bed,skin),slicesOf(12)); const wall=masonry(); mesh(world,S.stone,wall);
  const face=(o,s,back)=>{ way.at(s,p0); way.at(s+(back?-.1:.1),p1); o.position.copy(p0); o.rotation.set(0,Math.atan2(p1.x-p0.x,p1.z-p0.z),0); };
  yield; const tie=batch(world,new THREE.BoxGeometry(.3,.02,.05),'#6b5145',S.ties.length); tie.update(S.ties.length,(o,i)=>{ face(o,S.ties[i]); });
  face(mesh(world,S.portal,skin),2.35,false); // de tunnel links in de rots

  yield;
  /* ---------- omgeving ---------- */
  const wood=matte({ roughness:.9 }), tint=['#ffffff','#d9ecc9','#c6dfd6'];
  const woods=batch(world,S.tree,wood,S.woods.length), firs=batch(world,S.fir,wood,S.far.length); woods.update(S.woods.length,(o,i)=>{ const [x,y,z]=S.woods[i], s=.75+.75*rnd(i*5); o.position.set(x,y-.03,z); o.rotation.y=i*2.1; o.scale.set(s,s*(1+.25*rnd(i*9)),s); return tint[i%3]; });
  firs.update(S.far.length,(o,i)=>{ const [x,y,z]=S.far[i], s=(.8+.8*rnd(i*5))*big(z)**.8; o.position.set(x,y-.05*s,z); o.rotation.y=i*2.1; o.scale.set(s,s*(1+.25*rnd(i*9)),s); return tint[i%3]; });
  yield; herds(woods.mesh,slicesOf(10)); herds(firs.mesh,slicesOf(20));
  for (const [x,z,r,s] of [[-4.6,5.6,.5,1.25],[-3.1,6.7,.2,1.1],[5.9,4.6,-.4,1.2],[9.9,-7.6,-.3,1.15],[-10.9,-8.6,.6,1.15]]) { const h=mesh(world,S.chalet,skin,x,land(x,z)-.03,z); h.rotation.y=r; h.scale.setScalar(s); }
  yield; const flow={ value:0 }, river=(()=>{ const pos=[], uv=[], idx=[]; let m=0; for (let z=-420;z<13;z+=.3*big(z)) { const g=big(z), out=Math.max(0,z), x=gully(Math.min(z,2))+.25*out, w=z<-3?.2*g:.34+.05*out, y=Math.max(land(x,z),land(x-w*.6,z),land(x+w*.6,z))+.07*g; for (const s of [-1,1]) { pos.push(x+s*w,y,z); uv.push(s,z/g); } if (m) { const p=m*2; idx.push(p-2,p,p-1,p-1,p,p+1); } m++; } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const wet=new THREE.MeshStandardMaterial({ color:'#3fa3b8',roughness:.75,side:THREE.DoubleSide }); wet.onBeforeCompile=sh=>{ sh.uniforms.flow=flow; sh.vertexShader='varying vec2 vR; varying float vN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=uv; vN=normal.y;'); sh.fragmentShader='varying vec2 vR; varying float vN; uniform float flow; float hw(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float nw(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hw(i),hw(i+vec2(1,0)),f.x),mix(hw(i+vec2(0,1)),hw(i+vec2(1,1)),f.x),f.y); }\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat w=nw(vec2(vR.x*2.5,vR.y*2.2-flow*1.6))*.6+nw(vec2(vR.x*6.,vR.y*5.-flow*2.6))*.4; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.98,1.),max(smoothstep(.62,.74,w)*.7,(1.-smoothstep(.7,.93,abs(vN)))*(.45+.55*w)));'); };
  mesh(world,river,wet);
  if (home) { const g=group(world), w=(first[1]-first[0]+.7)/7; for (const [m,k,y] of [['+',2,-.7],['×',3,-.7],['÷',4,-.7],['=',5,-.7]]) { const s=first[0]-.35+w*k, q=group(g); face(q,s); q.rotation.y-=Math.PI/2; const out=way.side[Math.round(s/way.step)]; const f=Math.sign(out.z)*.285; q.position.x+=out.x*f; q.position.z+=out.z*f; kit.sign(q,'#7a6c5a',m,0,y,0,.4,.06); } }

  yield;
  /* ---------- de trein ---------- */
  /* Elke wagen is er één, tot een paar honderd. Daarna staat een rood stuk hogerop voor steeds meer wagens, want ze zijn dan te klein om te tellen.
     Vanaf 1500 loopt de lengte iets langzamer op, zodat ook de gekste gok nog op de berg past. */
  const SEG=[]; for (let s=0,i=0; s<way.L-HEAD-4; i++) { const l=i<EXACT?PITCH:PITCH*1.5*big(way.at(HEAD+s).z); SEG.push([s,l]); s+=l; }
  const length=n=>{ const a=Math.min(n,1500)*Math.max(1,Math.min(n,6000)/1500)**.72; return PITCH*Math.min(most,n>6000?a*(most/a)**(Math.log(n/6000)/Math.log(1e9/6000)):a); };
  const red=matte({ roughness:.5 }), heads=batch(world,S.cars[0],red,2), mids=batch(world,S.cars[1],red,FINE), rear=batch(world,S.cars[2],red,160), dots=batch(world,S.cars[3],red,SEG.length);
  let thick=1; const seat=(o,s,flip,l=PITCH)=>{ way.at(s-.31*l,p0); way.at(s+.31*l,p1); const e=Math.min(thick,Math.max(1,1.1*big(p0.z)*3.3/.8)); o.scale.set(e,Math.min(e,1+.6*(e-1)),l/PITCH); o.position.copy(p0).add(p1).multiplyScalar(.5); o.position.y+=.024+.05*(e-1); const d=p0.sub(p1); if (flip) d.negate(); o.rotation.set(-Math.atan2(d.y,Math.hypot(d.x,d.z)),Math.atan2(d.x,d.z),0,'YXZ'); };
  const box=framing(world,DIR,6.8,5.6), mix=(a,b,k)=>a+(b-a)*k, idle=Math.log(home?26:IDLE);
  let want=idle, now=idle, start=true, was=-1;
  return {
    height:5.8,width:6.9,dir:DIR,look:[0,0,0],halo:'#000000',
    set(n) { want=n?Math.log(Math.max(1,Math.min(1e9,n))):idle; },
    update(t,dt) {
      if (start) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      now+=(want-now)*(start?1:glide(dt,3.4)); if (Math.abs(want-now)<.002) now=want; start=false; flow.value=t;
      const n=Math.max(1,Math.round(Math.exp(now))), long=length(Math.exp(now)), moved=now!==was;
      if (moved) {
        was=now; // Eerst het viaduct van dichtbij, daarna steeds meer van de berg.
        const a=smooth(4,24,long), b=smooth(18,70,long), f=(p,q,r)=>mix(mix(p,q,a),r,b), e=way.at(HEAD+long,p0), z=e.z, y=e.y, X=Math.max(8,6.95*(Math.max(12,-z)/12)**.93);
        const s=box([[f(-8.2,-9.3,-X-1.2),f(.6,8.4,X+1.6),f(-2.7,-3.6,-3.6),f(1.1,2.0,y+1.2+.03*X),f(-1,-3,z-.5*big(z)),f(1.6,2,2.4)]]);
        thick=Math.max(1,.052/s/.265); tip.set(0,y,z).applyMatrix4(world.updateWorldMatrix(true,false)||world.matrixWorld); haze=mix(40,7,b);
      }
      if (moved||long<200) {
        const s0=HEAD-.9*Math.sin(t*.13)*(1-smooth(60,190,long)), few=n<=EXACT, tail=n>1, cars=few?n:SEG.findIndex(([s,l])=>s+l>long)+1||SEG.length, middle=Math.max(0,cars-1-(tail?1:0)), fine=long>90?0:Math.min(FINE,middle), plain=thick>1.3?0:Math.min(160,middle-fine);
        const put=(o,i)=>{ const [s,l]=SEG[i]; seat(o,s0+s,false,l); };
        heads.update(tail?2:1,(o,i)=>{ if (!i) return seat(o,s0,false); const l=few?PITCH:SEG[cars-1][1]; seat(o,s0+(few?(n-1)*PITCH:long-l),true,l); });
        mids.update(fine,(o,i)=>put(o,i+1)); rear.update(plain,(o,i)=>put(o,i+1+fine)); dots.update(middle-fine-plain,(o,i)=>put(o,i+1+fine+plain));
      }
    },
  };
}
train.pieces=[shapes];

