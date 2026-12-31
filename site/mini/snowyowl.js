/* Een sneeuwuil, veer voor veer. Eén eenheid is twintig centimeter; hij staat op y=0 en kijkt naar +z.
   Elke veer is een gebogen blaadje met baarden en een rafelrand; de kleine donsveren op kop en poten zijn echte vacht. */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { coat, pelt } from './fur.js';
import { smooth } from './diorama.js';
import { tau } from './kit.js';
import { paint } from './viewpoint.js';

/* ---------- plaatje ---------- : vier veren naast elkaar: wit, met één band, met drie banden, en een lange slagpen. */
const TILES=4;
const plumes=()=>paint(1024,384,(x,W,H)=>{ const w=W/TILES;
  for (let k=0; k<TILES; k++) { const c=w*(k+.5), long=k===3, wide=t=>w*.46*(long?.80*Math.min(1,.45+t*3)*(1-Math.max(0,t-.86)**1.5*9):Math.sqrt(Math.max(0,1-(1-Math.min(1,t*1.7+.16))**2))*Math.sqrt(Math.max(0,1-Math.max(0,(t-.45)/.55)**2.6)));
    for (let s=-1; s<=1; s+=2) for (let i=0; i<560; i++) { const t=i/560, r=wide(t), gap=long?(rnd(Math.floor(i/21)*7+k*31+s)>.80?.80:1):.70+.30*rnd(Math.floor(i/9)*7+k*31+s), len=r*(.80+.20*rnd(i*3+k+s))*gap; if (r<2) continue; const y0=H*(.015+.955*t), y1=y0+len*(long?.40:.62)*(1-.4*t), root=smooth(.02,.62,t); let q=long?[176+74*root,172+76*root,184+62*root]:[222+33*root,219+35*root,226+29*root];
        const bars=k===1?[[.80,.045]]:k===2?[[.84,.05],[.62,.05],[.42,.045]]:k===3?[.16,.30,.44,.58,.72,.86].map(v=>[v,.030]):[]; let d=0; for (const [b,h] of bars) d=Math.max(d,1-smooth(h*.72,h*1.25,Math.abs(t+.03*Math.sin(i*.7)-b))); q=q.map((v,j)=>v+([84,68,62][j]-v)*d*.90); const f=.86+.17*rnd(i*5+s);
        x.strokeStyle=`rgb(${q.map(v=>Math.min(255,v*f)|0)})`; x.lineWidth=2.0; x.beginPath(); x.moveTo(c,y0); x.quadraticCurveTo(c+s*len*.6,y0+(y1-y0)*.35,c+s*len,Math.min(H-2,y1)); x.stroke(); }
    x.strokeStyle='rgba(226,214,196,.9)'; x.lineWidth=long?4:2.6; x.beginPath(); x.moveTo(c,2); x.lineTo(c,H*.93); x.stroke(); }
});
/* ---------- veren op het lijf ---------- */
const PROFILE=[[0,.44],[.3,.68],[.7,.80],[1.1,.81],[1.5,.73],[1.85,.60],[2.15,.47]];
const girth=y=>{ let i=0; while (i<PROFILE.length-2&&y>PROFILE[i+1][0]) i++; const [a,r]=PROFILE[i], [b,q]=PROFILE[i+1], k=Math.min(1,Math.max(0,(y-a)/(b-a))); return r+(q-r)*k*k*(3-2*k); };
function plumage() {
  const pos=[], nor=[], uv=[], col=[], idx=[], M=new THREE.Matrix4(), X=V(), D=V(), N=V(), P=V(), Q=V(), T=new THREE.Matrix4(), O=V();
  // Een veer: wortel p, huidrichting n, hangt langs d. tip tilt de punt op, soft mengt de huidrichting door het licht.
  const add=(p,n,d,L,W,tile,{ tip=.10,tone=1,bend=.10,cup=.14,rows=3 }={})=>{ N.copy(n).normalize(); D.copy(d).addScaledVector(N,-d.dot(N)).normalize(); X.crossVectors(D,N).normalize(); M.makeBasis(X,D,N); const base=pos.length/3;
    for (let i=0; i<=rows; i++) for (let j=-1; j<=1; j++) { const k=i/rows, v=j; P.set(v*W/2,k*L*Math.cos(tip),k*L*Math.sin(tip)+bend*L*Math.sin(k*2.6)*.5-cup*W*v*v).applyMatrix4(M).add(p); pos.push(P.x,P.y,P.z); Q.set(v*.55,-.12+.3*k,1).normalize().applyMatrix4(M).lerp(N,.30).normalize(); nor.push(Q.x,Q.y,Q.z); uv.push((tile+.5+v*.485)/TILES,1-k); const s=tone*(.88+.12*Math.min(1,k*1.6)); col.push(s,s,s*1.01); if (i<rows&&j<1) { const a=base+i*3+j+1, b=a+3; idx.push(a,a+1,b,a+1,b+1,b); } } };
  const skin=(y,a,out=0)=>{ const r=girth(y)+out, slope=(girth(y+.06)-girth(y-.10))/.16; O.set(Math.sin(a)*r,y,Math.cos(a)*r*.92-.10*(y-.8)*.6); return [O.clone(),V(Math.sin(a),-slope,Math.cos(a)).normalize()]; };
  const down=V(0,-1,0);
  for (let k=0; k<27; k++) { const y=.30+k*.0745, n=Math.round(tau*girth(y)/.128); for (let i=0; i<n; i++) { const a=(i+(k%2)*.5+.55*(rnd(i+k*17)-.5))/n*tau; if (Math.cos(a)<-.62) continue; const c=Math.cos(a), [p,q]=skin(y+.035*(rnd(i*11+k*5)-.5),a), front=c>.45, dots=rnd(i*7+k*31), tile=k>22?0:front?(dots<.20&&k>3?1:0):dots<.55?1:2; add(p,q,V(.10*(rnd(i*3+k)-.5),-1,0),.33+.09*rnd(i+k*3),.235+.05*rnd(i*5+k),tile,{ tip:.07+.10*rnd(i*9+k),cup:.08,tone:.93+.09*rnd(i*13+k*7) }); } }
  // Vleugels: korte dekveren op de schouder, daaronder steeds langere, en de slagpennen langs de staart.
  for (const s of [-1,1]) { const lay=(y,a,out,L,W,tile,o)=>{ const [p,q]=skin(y,s*a,out); add(p,q,V(-s*.10*(o.back||0),-1,-.12*(o.back||0)),L,W,tile,o); };
    for (let i=0; i<8; i++) lay(1.02-.030*i,1.02+i*.15,.13+.014*i,1.18+.05*i,.27,3,{ tip:-.05,back:1.2,rows:6,tone:.95,bend:.03 });
    for (let i=0; i<9; i++) lay(1.20-.018*i,.90+i*.145,.165+.010*i,.74,.25,3,{ tip:-.02,back:.8,rows:4,tone:.98,bend:.05 });
    for (let k=0; k<9; k++) for (let i=0; i<10; i++) lay(1.12+k*.088,.80+i*.142+(k%2)*.07,.225-.020*k-.03*Math.max(0,1-i*.6),.34-.012*k,.20,rnd(i*3+k*11)<.62?2:1,{ tip:.10,back:.4,tone:.95+.08*rnd(i+k*5) }); }
  for (let i=-3; i<=3; i++) add(V(i*.10,.55,-.60-.02*Math.abs(i)),V(i*.10,.35,-1),V(i*.05,-1,-.45),1.10,.30,3,{ rows:4,tip:0,bend:.02 });
  const g=new THREE.BufferGeometry(); for (const [n,l,s] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]]) g.setAttribute(n,new THREE.Float32BufferAttribute(l,s)); g.setIndex(idx); return g;
}
const trunk=()=>{ const g=new THREE.LatheGeometry([[0,-.02],[.36,0],...Array.from({ length:15 },(_,i)=>[girth(i*.15+.02)*.93,i*.15+.02]),[0,2.2]].map(p=>new THREE.Vector2(...p)),40), P=g.attributes.position; for (let i=0; i<P.count; i++) P.setZ(i,P.getZ(i)*.92-.06*(P.getY(i)-.8)); g.computeVertexNormals(); return g; };
/* ---------- kop en poten ---------- */
function headShape() {
  const c=new Clay('#fbf7f0',.09);
  c.ball([0,.05,-.02],[.585,.515,.54]).ball([.20,-.03,.27],[.300,.330,.25],{ both:true }).ball([0,-.28,.10],[.42,.26,.37]).limb([0,.16,.47],[0,-.06,.565],.060,.070,{ k:.07 })
    .limb([.07,.135,.525],[.40,.205,.33],.062,.050,{ both:true,k:.07 }).ball([.225,.035,.545],[.112,.100,.085],{ both:true,cut:true,k:.055 })
    .paint([.225,.03,.50],[.155,.140,.16],'#8d8078',{ both:true,soft:.5,power:.75 }).paint([0,-.10,.58],[.13,.16,.12],'#d8cec4',{ soft:.6 });
  c.rough((x,y,z)=>(noise(x*14,y*9,z*14)-.5)*.014); return c.build({ cell:.036,box:[-.76,-.62,-.68,.76,.74,.78],shade:.62 });
}
function feet() {
  const c=new Clay('#f4eee6',.06); for (const s of [-1,1]) { c.limb([s*.27,.42,.16],[s*.29,.13,.33],.22,.165).ball([s*.29,.11,.38],[.19,.12,.20]); for (const t of [-1,0,1]) c.limb([s*.29+t*.07,.085,.44],[s*.29+t*.165,.065,.66-.05*Math.abs(t)],.088,.068,{ k:.03 }); }
  return c.rough((x,y,z)=>(noise(x*16,y*16,z*16)-.5)*.03).build({ cell:.036,box:[-.72,-.05,-.1,.72,.70,.82],shade:.6 });
}
const claws=()=>join([-1,1].flatMap(s=>[-1,0,1].map(t=>[wire([[s*.29+t*.17,.085,.70-.05*Math.abs(t)],[s*.29+t*.185,.085,.785-.05*Math.abs(t)],[s*.29+t*.19,.004,.835-.05*Math.abs(t)]],.022,7,9),'#1b181e',{ gloss:.85 }])));
function features() {
  const L=[]; const beak=new Clay('#26222a',.03); beak.limb([0,-.075,.60],[0,-.175,.675],.066,.052).limb([0,-.175,.675],[0,-.275,.655],.050,.014); L.push([beak.build({ cell:.022,box:[-.14,-.34,.48,.14,.04,.80],shade:.4 }),null,{ gloss:.55 }]);
  for (const s of [-1,1]) { const R=[-.03,s*.30,0], at=(d,h,k)=>[s*.232+Math.sin(s*.30)*k+d,.030+h,.455+Math.cos(.30)*k]; L.push([orb(...at(0,0,0),.128,.118,.100,R,26),'#0e0a0c',{ gloss:.3 }],[orb(...at(0,0,.030),.113,.103,.086,R,30),'#f0a90c',{ gloss:.9 }],[orb(...at(0,0,.050),.098,.090,.072,R,28),'#ffd02e',{ gloss:.95 }],[orb(...at(0,0,.088),.056,.056,.036,R,22),'#070509',{ gloss:1 }],[orb(...at(-.034,.034,.108),.017,.017,.010,undefined,8),[4,4,4]],[orb(...at(.030,-.030,.108),.009,.009,.006,undefined,6),[1.4,1.5,2.0]]); }
  return join(L);
}
// Bovenste ooglid met een donkere rand; het hangt altijd een beetje, dat geeft hem zijn strenge blik.
function lid() { const g=new THREE.SphereGeometry(.136,22,10,0,tau,0,Math.PI*.5), rim=wire(Array.from({ length:15 },(_,i)=>{ const a=-1.5+i*3/14; return [Math.sin(a)*.137,0,Math.cos(a)*.137]; }),.0095,5,28); return join([[g,'#efe8de'],[rim,'#1a1416']]).scale(1,.93,.80); }

const once=f=>{ let v; return ()=>v??=f(); }, parts=Object.fromEntries(Object.entries({ art:plumes,plumage,trunk,head:headShape,feet,claws,features,lid }).map(([k,f])=>[k,once(f)])); export const owlPieces=Object.values(parts);
export function snowyOwl(parent,{ rim='#a9bcff' }={}) {
  const shapes=Object.fromEntries(Object.entries(parts).map(([k,f])=>[k,f()]));
  const all=new THREE.Group(), body=new THREE.Group(), neck=new THREE.Group(); parent.add(all); all.add(body); body.add(neck); neck.position.set(0,2.30,.04);
  // Het maanlicht schijnt aan de randen door de veren heen.
  const edge=m=>{ const old=m.onBeforeCompile, key=(m.customProgramCacheKey?.()||'')+'uil'; m.onBeforeCompile=(s,r)=>{ old?.call(m,s,r); s.uniforms.uRim={ value:new THREE.Color(rim) }; s.fragmentShader='uniform vec3 uRim;\n'+s.fragmentShader.replace('#include <opaque_fragment>','{ float k=pow(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),3.); outgoingLight+=diffuseColor.rgb*uRim*k*.75; }\n#include <opaque_fragment>'); }; m.customProgramCacheKey=()=>key; return m; };
  const plume=edge(new THREE.MeshStandardMaterial({ map:shapes.art,vertexColors:true,side:THREE.DoubleSide,alphaTest:.42,alphaToCoverage:true,roughness:.88 })), down=edge(pelt({ fluff:.050,grain:[88,60,60],comb:[0,-.42,-.35],layers:7,tint:'vec2 e=vec2(abs(vFur.x)-.232,vFur.y-.03); float r=length(e*vec2(1.,.92)); if (vFur.z>.05) diffuseColor.rgb*=(1.-.16*smoothstep(.06,.0,abs(r-.335)))*(.90+.13*sin(atan(e.y,e.x)*36.+vFur.z*9.)*smoothstep(.13,.20,r)); float sp=fn(vFur*vec3(15.,11.,15.)+7.); diffuseColor.rgb*=1.-.55*smoothstep(.70,.78,sp)*smoothstep(.18,.34,vFur.y)*smoothstep(.45,.1,vFur.z);' })), socks=edge(pelt({ fluff:.075,grain:[70,34,70],comb:[0,-.7,.2],layers:6 }));
  const put=(p,g,m,cast=true)=>{ const o=new THREE.Mesh(g,m); o.castShadow=cast; o.receiveShadow=true; p.add(o); return o; }, plain=matte({ roughness:.7 });
  put(body,shapes.trunk,new THREE.MeshStandardMaterial({ color:'#d3ccd2',roughness:1 })); const fan=put(body,shapes.plumage,plume); const toes=coat(all,shapes.feet,socks); toes.receiveShadow=true; put(all,shapes.claws,matte({ roughness:.45 }));
  const skull=coat(neck,shapes.head,down); skull.receiveShadow=true; put(neck,shapes.features,plain); const ghost=put(neck,shapes.head,new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false })); ghost.receiveShadow=false;
  const lids=[-1,1].map(s=>{ const g=new THREE.Group(); g.position.set(s*.232,.030,.462); g.rotation.set(0,s*.30,s*.10); neck.add(g); const m=put(g,shapes.lid,plain,false); return m; });
  return { all,body,neck,fan,
    /* turn en nod: kop opzij en omlaag. shut: 0 open, 1 dicht. */
    pose({ turn=0,nod=0,roll=0,shut=.2,breath=0 }) { neck.rotation.set(nod,turn,roll,'YXZ'); body.scale.set(1+.010*breath,1+.006*breath,1+.014*breath); for (const m of lids) m.rotation.x=-.62+1.05*shut; } };
}
