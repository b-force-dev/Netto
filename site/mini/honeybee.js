// Een honingbij van heel dichtbij, op een bloem. Zij krijgt precies zoveel ogen als je gokt.
// Leeg: ze zit met haar kop in de bloem, dus er is niets te tellen.
import * as THREE from 'three';
import { Clay, join, orb, wire } from '../clay.js';
import { loft } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide, tamed } from './flow.js';
import { mood } from './growth.js';
import { farGlow } from './backdrop.js';
import { pelt, coat } from './fur.js';
import { tau } from './kit.js';

const V=(...a)=>new THREE.Vector3(...a);
const INK='#2a1b17', LEG='#3a251b';
const FACE=[.64,.6,.4];              // halve maten van de kop
const TRUNK=[.8,.76,.86], ABDOMEN=[.82,.76,1.36];
let shapes;

// Buis met een eigen dikte per punt.
function taper(points,radii,sides=9,steps=22) {
  const path=new THREE.CatmullRomCurve3(points.map(p=>V(...p))), g=new THREE.TubeGeometry(path,steps,1,sides), p=g.attributes.position, c=V(), q=V();
  for (let i=0; i<=steps; i++) {
    const f=i/steps*(radii.length-1), k=Math.min(radii.length-2,Math.floor(f)), r=radii[k]+(radii[k+1]-radii[k])*(f-k); path.getPointAt(i/steps,c); const shut=i&&i<steps?1:.001;
    for (let j=0; j<=sides; j++) { const n=i*(sides+1)+j; q.fromBufferAttribute(p,n).sub(c).multiplyScalar(r*shut).add(c); p.setXYZ(n,q.x,q.y,q.z); }
  }
  g.computeVertexNormals(); return g;
}
const trunk=()=>join([[new Clay('#dca14b',.14).ball([0,0,0],TRUNK).ball([0,.2,-.42],[.6,.5,.45]).ball([.5,-.1,.1],[.3,.42,.5],{both:true})
  .paint([0,-.75,0],[.7,.35,.8],'#8a5a2c',{soft:.7,power:.7}).paint([0,.8,.12],[.34,.2,.42],'#7a4a22',{soft:.6,power:.75}).build({cell:.07,box:[-1.1,-1,-1.2,1.1,1,1.1],shade:.4})]]);
const girth=k=>Math.max(.015,Math.sin(Math.PI*Math.min(1,.1+k*.9)**.8)**.62*(1-.2*k)), LONG=2.72;
// Achterlijf: zes ringen die als dakpannen over elkaar vallen.
function abdomen() {
  const rows=[], N=72, S=40;
  for (let i=0; i<=N; i++) {
    const k=i/N, seg=k*6%1, r=girth(k)*(1+.045*Math.min(1,seg*1.12)), row=[];
    for (let j=0; j<S; j++) { const a=j/S*tau; row.push([Math.sin(a)*r*ABDOMEN[0],Math.cos(a)*r*ABDOMEN[1]-.5*k*k,-k*LONG]); }
    rows.push(row);
  }
  return join([[loft(rows,{}),'#ffffff']]);
}
const head=()=>join([[new Clay('#3a261c',.1).ball([0,0,0],FACE).ball([0,-.36,.08],[.38,.36,.3]).ball([0,.36,-.04],[.42,.26,.3]).ball([0,-.18,.24],[.3,.34,.2])
  .paint([0,.02,.36],[.32,.42,.3],'#c79a56',{soft:.6,power:.95}).paint([0,.56,.0],[.4,.2,.34],'#d9a553',{soft:.6,power:.9})
  .build({cell:.045,box:[-.85,-.95,-.6,.85,.8,.65],shade:.5})]]);
// Kaken, tong en geknikte sprieten horen bij de kop.
const mouth=()=>join([
  ...[-1,1].flatMap(s=>[[taper([[s*.2,-.56,.26],[s*.17,-.74,.36],[s*.03,-.83,.4]],[.09,.085,.04]),'#5a2f1a',{gloss:.6}],
    [taper([[s*.15,.0,.44],[s*.31,.16,.64],[s*.52,.34,.72]],[.05,.036,.045]),INK,{gloss:.5}],
    [taper([[s*.52,.34,.72],[s*.7,.5,.86],[s*.9,.6,.98],[s*1.08,.6,1.06]],[.05,.058,.056,.04]),INK,{gloss:.35}],
    [orb(s*.52,.345,.72,.06,.06,.06,undefined,10),INK,{gloss:.5}]]),
  [taper([[0,-.7,.3],[0,-.95,.42],[0,-1.12,.36]],[.075,.055,.03]),'#8a4a24',{gloss:.5}],
  [orb(0,-.42,.46,.2,.13,.06),'#4a2f20',{gloss:.35}]]);
function legs() {
  const list=[], hair=(a,b,n,l)=>{ const A=V(...a), B=V(...b), d=B.clone().sub(A).normalize(); for (let i=0; i<n; i++) { const p=A.clone().lerp(B,(i+.5)/n), q=V(rnd(i*3+a[0]*9)-.5,rnd(i*5+2)-.5,rnd(i*7+4)-.5).normalize().addScaledVector(d,.5).normalize(), g=new THREE.ConeGeometry(.012,l,4).translate(0,l/2,0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),q)).translate(p.x,p.y,p.z); list.push([g,'#c08a48']); } };
  for (const s of [-1,1]) for (const [z,rx,kz,fz,kh] of [[.5,1.02,.95,1.45,.34],[0,1.3,.1,.05,.42],[-.4,1.18,-.75,-1.35,.52]]) {
    const hip=[s*.45,-.5,z], knee=[s*rx,-.28+kh*.5,kz], ankle=[s*(rx+.22),-1.02,(kz+fz)/2], toe=[s*(rx+.36),-1.4,fz], back=z<-.1;
    list.push([taper([hip,[s*(.5+rx*.35),-.42,(z+kz)/2],knee],[.12,.13,.085]),LEG,{gloss:.35}],[taper([knee,[(knee[0]+ankle[0])/2+s*.04,(knee[1]+ankle[1])/2,(knee[2]+ankle[2])/2],ankle],[.085,back?.15:.1,back?.12:.075]),LEG,{gloss:.4}],
      [taper([ankle,[(ankle[0]+toe[0])/2,(ankle[1]+toe[1])/2-.02,(ankle[2]+toe[2])/2],toe,[toe[0]+s*.12,toe[1]-.03,toe[2]+.08*Math.sign(fz||1)]],[.07,.05,.045,.03]),INK,{gloss:.4}]);
    hair(hip,knee,12,.17); hair(knee,ankle,16,.15); hair(ankle,toe,7,.08);
  }
  return join(list);
}
// Het gele stuifmeelklompje aan de achterpoot.
const pollen=()=>{ const c=new Clay('#ffab1f',.06); c.ball([0,0,0],[.2,.27,.2]); return join([[c.rough((x,y,z)=>.03*Math.sin(x*31)*Math.sin(y*27)*Math.sin(z*33)).build({cell:.035,box:[-.3,-.36,-.3,.3,.36,.3]})]]); };

// Voorvleugel en achtervleugel, met aders op een doorschijnend vlies.
const OUT=[[[0,.02],[.25,.1],[.6,.135],[.88,.1],[1,-.03],[.96,-.17],[.78,-.27],[.5,-.24],[.22,-.12],[0,-.03]],[[0,.03],[.3,.1],[.7,.09],[.97,-.02],[.94,-.18],[.68,-.29],[.35,-.24],[.1,-.09],[0,-.02]]];
function wingMap(which) {
  const c=document.createElement('canvas'); c.width=512; c.height=256; const x=c.getContext('2d'), P=([a,b])=>[a*500+6,(.16-b)*560], line=(l,w,color='#4d3424')=>{ x.strokeStyle=color; x.lineWidth=w; x.beginPath(); new THREE.SplineCurve(l.map(p=>new THREE.Vector2(...P(p)))).getPoints(40).forEach((p,i)=>i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y)); x.stroke(); };
  x.fillStyle='rgba(214,232,246,.34)'; x.fillRect(0,0,512,256); x.lineCap='round';
  line(OUT[which].slice(0,5),9); line([...OUT[which].slice(4),OUT[which][0]],2.5);
  if (!which) { for (const [l,w] of [[[[0,0],[.3,.055],[.62,.075],[.8,.09]],6],[[[.02,-.01],[.3,-.0],[.52,-.01],[.72,.0],[.93,-.05]],4.5],[[[.03,-.02],[.24,-.065],[.5,-.12],[.74,-.17],[.9,-.2]],4],[[[.05,-.03],[.24,-.11],[.42,-.2]],3.5],
    [[[.3,.05],[.36,0]],4],[[[.62,.075],[.56,.03],[.52,-.01]],4],[[[.7,.08],[.68,.03],[.72,0]],3.5],[[[.36,0],[.38,-.05],[.46,-.11]],3.5],[[[.56,-.01],[.58,-.08],[.62,-.145]],3.5],[[[.72,0],[.75,-.09],[.74,-.17]],3],[[[.28,-.07],[.31,-.15]],3]]) line(l,w); x.fillStyle='#6b4a2c'; x.beginPath(); x.ellipse(...P([.66,.09]),22,7,-.1,0,tau); x.fill(); }
  else for (const [l,w] of [[[[0,0],[.35,.02],[.7,-.02],[.92,-.06]],4],[[[.02,0],[.3,-.08],[.6,-.17]],3.5],[[[.38,.02],[.42,-.1]],3]]) line(l,w);
  const m=new THREE.CanvasTexture(c); m.colorSpace=THREE.SRGBColorSpace; m.anisotropy=4; return m;
}
function blade(which,L) {
  const pts=new THREE.SplineCurve([...OUT[which],OUT[which][0]].map(p=>new THREE.Vector2(...p))).getPoints(70), g=new THREE.ShapeGeometry(new THREE.Shape(pts)), p=g.attributes.position, u=g.attributes.uv;
  for (let i=0; i<p.count; i++) { const a=p.getX(i), b=p.getY(i); u.setXY(i,(a*500+6)/512,1-(.16-b)*560/256); p.setXYZ(i,a*L,.1*L*Math.sin(a*2.2)-.06*L*a*a,b*L*1.25); }
  g.computeVertexNormals(); return g;
}
function wingSkin(which) {
  const m=new THREE.MeshStandardMaterial({map:wingMap(which),transparent:true,side:THREE.DoubleSide,depthWrite:false,roughness:.3});
  m.onBeforeCompile=sh=>{ sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    // Regenboogglans, zoals bij een zeepbel.
    float vein=smoothstep(.5,.9,diffuseColor.a); vec3 hue=.5+.5*cos(6.283*(vMapUv.x*1.3+vMapUv.y*1.7+dot(normalize(vViewPosition),normalize(vNormal))*.8+vec3(0.,.33,.67)));
    diffuseColor.rgb=mix(mix(diffuseColor.rgb,hue,.38),diffuseColor.rgb,vein); diffuseColor.a+=(1.-vein)*.05;`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.28;'); };
  return m;
}
/* Facetoog: duizenden zeshoekjes op een glanzende bol. */
function facets(density) {
  const m=new THREE.MeshPhongMaterial({color:'#ffffff',shininess:70,specular:'#9db4e8'});
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vE;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvE=position;');
    sh.fragmentShader='varying vec3 vE;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=vE.xy/(.62+.38*abs(vE.z))*${density.toFixed(1)}; vec2 s=vec2(1.,1.732), a=mod(p,s)-s*.5, b=mod(p-s*.5,s)-s*.5, g=dot(a,a)<dot(b,b)?a:b; vec2 h=abs(g); float d=max(dot(h,vec2(.5,.866)),h.x);
      float seen=clamp(1.5-length(fwidth(p))*2.2,0.,1.); diffuseColor.rgb*=mix(1.,1.25-.85*smoothstep(.36,.5,d),seen);`)
      .replace('#include <emissivemap_fragment>',`vec3 n2=normalize(vNormal), v2=normalize(vViewPosition); totalEmissiveRadiance+=diffuseColor.rgb*.25+vec3(.10,.16,.42)*pow(1.-max(0.,dot(n2,v2)),2.2);
      // Weerspiegeling van een raam.
      vec2 w=n2.xy-vec2(-.34,.46); float pane=smoothstep(.17,.13,abs(w.x))*smoothstep(.2,.16,abs(w.y)); totalEmissiveRadiance+=vec3(.75,.85,1.)*pane*.75;`); };
  m.customProgramCacheKey=()=>'facet'+density; return m;
}
// Randje om een los oog, zodat het in de vacht goed te tellen is.
const lid=()=>join([[new THREE.TorusGeometry(1,.17,8,26),'#ffb84a',{gloss:.3}]]);

function petal() {
  const N=18, M=8, pos=[], tint=[], idx=[], c=new THREE.Color(), a=new THREE.Color('#c93f86'), b=new THREE.Color('#ff9cc4'), e=new THREE.Color('#ffe6ee');
  for (let i=0; i<=N; i++) for (let j=-M; j<=M; j++) {
    const k=i/N, v=j/M, w=.66*Math.sin(Math.min(1,k*1.04+.1)*Math.PI*.6)**1.1*(k>.82?Math.sqrt(Math.max(.05,1-((k-.82)/.18)**2*.9)):1), notch=k>.8?.05*Math.cos(v*Math.PI*3)*(k-.8)/.2:0;
    pos.push(v*w,.2*Math.sin(k*2.7)-.1*k*k+.05*Math.cos(v*9.4)*k+.1*v*v*k,k*2.05+notch);
    c.copy(a).lerp(b,smooth(0,.4,k)).lerp(e,smooth(.3,1,k)*.8).multiplyScalar(1-.1*Math.max(0,Math.cos(v*22))*(1-.4*k)); tint.push(c.r,c.g,c.b);
    if (i<N&&j<M) { const p=i*(2*M+1)+j+M, q=p+2*M+1; idx.push(p,q,p+1,p+1,q,q+1); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function flower() {
  const list=[], one=petal(), dome=r=>.34*Math.sqrt(Math.max(0,1-(r/1.3)**2));
  for (const [n,y,s,o] of [[8,-.08,1,0],[8,-.2,.97,.39]]) for (let i=0; i<n; i++) list.push([one.clone().rotateX(.02+.05*(rnd(i+n*o*9)-.5)).scale(s*(.96+.1*rnd(i+3)),1,s).translate(0,y,.75).rotateY(i/n*tau+o+.05*(rnd(i+20)-.5)),null]);
  list.push([orb(0,-.08,0,1.08,.36,1.08,undefined,30),'#c4761a']);
  for (let i=0; i<430; i++) { const r=1.24*Math.sqrt((i+.5)/430), a=i*2.39996, edge=smooth(.45,1.2,r), s=.052+.018*edge; list.push([new THREE.IcosahedronGeometry(1,1).scale(s,s*(1.3+.9*edge),s).translate(Math.sin(a)*r,dome(r)+.02+.05*edge,Math.cos(a)*r),i%5===0?'#fff0a0':edge>.5?'#ffc62e':'#e89a1c']); }
  list.push([taper([[0,-.3,0],[.05,-1.4,-.1],[.3,-3.2,-.35],[.8,-6.2,-.9]],[.2,.12,.11,.12]),'#5f9a48',{gloss:.2}],[orb(0,-.36,0,.5,.24,.5),'#5f9a48']);
  return join(list);
}

export function honeybee(root,kit,item) {
  shapes??={ trunk:trunk(), abdomen:abdomen(), head:head(), mouth:mouth(), legs:legs(), pollen:pollen(), fore:blade(0,2.75), hind:blade(1,1.95), flower:flower(), lid:lid(), ball:new THREE.SphereGeometry(1,28,20) };
  mood(root,{sky:1.35,key:2.9,rim:3.2,keyColor:'#fff1d6',rimColor:'#ffd6e8'});
  const { group,mesh,batch,sign }=kit, glow=farGlow(root), skin=matte(), petals=matte({side:THREE.DoubleSide});
  const all=group(root,0,-.95,0), bloom=mesh(group(all),shapes.flower,petals).parent; bloom.rotation.x=.1;
  if (item.signs) for (const [mark,a,r] of [['+',.32,2.55],['×',-.62,2.6],['−',1.5,2.5],['÷',-1.42,2.55]]) { const m=sign(bloom,'#e0619a',mark,Math.sin(a)*r*.8,.13,Math.cos(a)*r*.8,.46,.05); m.rotation.set(-Math.PI/2+.05,0,0); }
  const shade=blot(all,1.5,1.9,'#5a1530',.5,.36), turn=group(all,0,.34,0), bee=group(turn,0,1.42,0); bee.scale.setScalar(1.08);
  coat(bee,shapes.trunk,pelt({fluff:.26,grain:[34,34,12],comb:[0,.1,-.55],layers:11,tint:'diffuseColor.rgb*=mix(.42,1.12,vLayer);'}));
  const tail=group(bee,0,.02,-.72); tail.rotation.x=-.1;
  coat(tail,shapes.abdomen,pelt({fluff:.07,grain:[46,46,11],comb:[0,0,-.9],layers:6,tint:`float seg=-vFur.z/2.72*6., f=fract(seg), id=floor(seg);
    vec3 amber=mix(vec3(.80,.36,.045),vec3(.62,.23,.03),clamp(id/5.,0.,1.)), dark=vec3(.028,.014,.011);
    float d=smoothstep(.56-.05*id,.68-.05*id,f+.03*sin(atan(vFur.x,vFur.y)*3.)); if (id>4.5) d=1.;
    diffuseColor.rgb=mix(amber,dark,d); float pale=smoothstep(.14,.05,f)*step(.5,id); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.62,.30),pale*(.35+.6*vLayer));`}));
  mesh(bee,shapes.legs,skin); for (const s of [-1,1]) mesh(bee,shapes.pollen,skin,s*1.33,-.58,-.92).rotation.z=s*-.2;
  // Vleugels: schuin naar achteren opgestoken.
  const films=[wingSkin(0),wingSkin(1)], wings=[-1,1].map(s=>{ const w=group(bee,s*.42,.6,-.02), g=group(w); g.scale.x=s; for (const [i,geo,y,z,r] of [[1,shapes.hind,-.03,-.16,.42],[0,shapes.fore,.03,.04,.1]]) { const m=mesh(g,geo,films[i],0,y,z); m.rotation.y=r; m.renderOrder=3+(i?0:1); } return w; });
  // Kop met draaipunt in de nek.
  const neck=group(bee,0,-.02,.86), skull=group(neck,0,-.02,.46); skull.scale.setScalar(1.28);
  coat(skull,shapes.head,pelt({fluff:.1,grain:[52,52,20],comb:[0,.35,.2],layers:7,tint:'diffuseColor.rgb*=mix(.6,1.15,vLayer);'})); mesh(skull,shapes.mouth,skin);
  const big=facets(17), small=facets(6.5), front=V(0,0,1), dir=V(), at=V();
  const pair=[-1,1].map(s=>{ const m=mesh(skull,shapes.ball,big,s*.5,.08,.13); m.scale.set(.25,.47,.27); m.rotation.set(0,s*.95,-s*.2,'YXZ'); return m; });
  const one=group(skull,0,.12,.42); mesh(one,shapes.ball,big).scale.set(.4,.44,.2); mesh(one,shapes.lid,skin,0,0,-.02).scale.set(.41,.45,.3);
  for (const m of [...pair,one.children[0]]) m.material=big; big.color.set('#4a1f1c');
  // Losse ogen: eerst de drie puntogen op haar voorhoofd, daarna overal.
  const sets=[[skull,16+140],[bee,480]].map(([p,max])=>({ ball:batch(p,shapes.ball,small,max), lid:batch(p,shapes.lid,skin,max) }));
  const BROW=[[0,.4,.45],[-.17,.56,.33],[.17,.56,.33]], MORE=[[0,.12,.6],[-.2,.29,.5],[.2,.29,.5],[-.14,-.12,.6],[.14,-.12,.6],[0,-.33,.6]];
  function sow(list,set) {
    set.ball.update(list.length,(o,i)=>{ const [p,d,s]=list[i]; o.position.copy(p); o.quaternion.setFromUnitVectors(front,d); o.scale.set(s,s,s*.72); return '#3a1a1c'; });
    set.lid.update(list.length,(o,i)=>{ const [p,d,s]=list[i]; o.position.copy(p); o.quaternion.setFromUnitVectors(front,d); o.scale.setScalar(s*1.02); return '#ffffff'; });
  }
  const spot=(c,r,d,s,lift)=>[V(c[0]+d.x*(r[0]+lift),c[1]+d.y*(r[1]+lift),c[2]+d.z*(r[2]+lift)),V(d.x/r[0],d.y/r[1],d.z/r[2]).normalize(),s];
  function eyes(n) {
    one.visible=n===1; pair.forEach(m=>{ m.visible=n>1; });
    const heads=[], rest=[], extra=Math.max(0,n-2);
    if (extra<=9) [...BROW,...MORE].slice(0,extra).forEach(([x,y,z])=>{ dir.set(x/FACE[0],y/FACE[1],z/FACE[2]).normalize(); heads.push([V(x,y,z),V(dir.x*.7,dir.y,dir.z).normalize(),extra<=3?.115:.1]); });
    else {
      const total=Math.round(tamed(extra,260,600)), size=Math.min(.17,2.5/Math.sqrt(total+60)), top=Math.min(total,Math.round(9+(total-9)*.12));
      for (let i=0; i<top; i++) { const y=1-(i+.5)/top*1.5, w=Math.sqrt(1-y*y), a=((i*.618+.5)%1-.5)*2.6; dir.set(Math.sin(a)*w*.8,y,Math.cos(a)*w).normalize(); heads.push(spot([0,.02,.02],FACE,dir.clone(),size*.72,.09)); }
      for (let i=0; i<total-top; i++) {
        const u=(i*.7548777+.31)%1, a=(i*.5698403+.17)%1*tau, y=1-1.32*u, w=Math.sqrt(1-y*y), back=(i*.61803+.12)%1>.4; dir.set(Math.sin(a)*w,y,Math.cos(a)*w);
        if (back) { const q=.06+.84*((i*.4142+.2)%1), g=girth(q)*1.03; dir.set(Math.sin(a)*w,y,-.5*q*q).normalize(); const c=Math.sin(a)*w, h=Math.sqrt(c*c+y*y)||1; rest.push([V(c/h*g*ABDOMEN[0],y/h*g*ABDOMEN[1]-.5*q*q,-q*LONG).applyAxisAngle(V(1,0,0),-.1).add(V(0,.02,-.72)),dir.clone(),size*(1-.35*q)]); }
        else { if (dir.z>.72) dir.z*=-.6; dir.normalize(); rest.push(spot([0,.02,0],TRUNK,dir.clone(),size,.2)); }
      }
    }
    sow(heads,sets[0]); sow(rest,sets[1]);
  }
  let want=0, yaw=null, dip=0;
  return {
    width:item.signs?7.6:6.9,height:6.3,dir:[1.5,3.7,10],look:[0,.15,0],halo:'#ffc2dc',
    set(n) { want=n; eyes(n); },
    update(t,dt) {
      glow();
      // Leeg: van achteren, kop in de bloem. Met een gok kijkt ze je aan; met veel ogen zie je ook haar flank.
      const goal=want?.3+.5*smooth(9,40,want):2.35, k=glide(dt,5);
      yaw=yaw===null?goal:yaw+(goal-yaw)*k; dip+=((want?0:1)-dip)*k;
      turn.rotation.y=yaw+.05*Math.sin(t*.6); shade.rotation.y=turn.rotation.y; turn.position.set(0,.34,-.35+.6*smooth(1,2.2,yaw));
      bee.rotation.x=.12*dip+.012*Math.sin(t*2.1); bee.position.y=1.42+.02*Math.sin(t*2.1);
      neck.rotation.set(.12+.5*dip+.05*Math.sin(t*1.1),.12*Math.sin(t*.7)*(1-dip),.09*Math.sin(t*.53)*(1-dip));
      tail.rotation.x=-.1+.035*Math.sin(t*3.2);
      wings.forEach((w,i)=>{ const s=i?1:-1, buzz=t?.05*Math.sin(t*38)*smooth(.35,.8,Math.sin(t*.9)):0; w.rotation.set(-.1,s*.62,s*(.46+buzz),'YXZ'); });
      bloom.rotation.z=.015*Math.sin(t*.8);
    },
  };
}
