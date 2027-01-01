/* Eigen auto's zonder merk, in meters, met de voorkant naar +z en de wielen op y = 0.
   Eén vorm per soort: lak krijgt de kleur van het exemplaar, lampen geven zelf licht, en de lak spiegelt de avondlucht. */
import * as THREE from 'three';
import { join } from '../clay.js';
import { shine } from '../craft.js';
import { lean } from './leanparts.js';

const bake=lean({ round:.05,ball:[16,10,10,7],rod:6 }), COAT=2, LAMP=-1; // staan in aGloss: 2+glans = lak, -1 = lamp
const coat=m=>shine(m,COAT+.75), lamp=m=>shine(m,LAMP);

// Een huid over halve doorsneden [x,y] langs z; de andere kant is het spiegelbeeld.
function hull(rows) {
  const n=rows[0][1].length, pos=[], idx=[], w=2*n-2;
  for (const [z,half] of rows) { for (let i=0; i<n; i++) pos.push(half[i][0],half[i][1],z); for (let i=n-2; i>0; i--) pos.push(-half[i][0],half[i][1],z); }
  for (let j=0; j<rows.length-1; j++) for (let i=0; i<w; i++) { const a=j*w+i, b=j*w+(i+1)%w, c=a+w, d=b+w; idx.push(a,b,c,b,d,c); }
  for (const [j,flip] of [[0,1],[rows.length-1,0]]) for (let i=1; i<w-1; i++) { const a=j*w; flip?idx.push(a,a+i+1,a+i):idx.push(a,a+i,a+i+1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx);
  // Naar buiten gericht, welke kant de rijen ook op lopen.
  if (rows[0][0]>rows.at(-1)[0]) for (let i=0; i<idx.length; i+=3) [idx[i],idx[i+1]]=[idx[i+1],idx[i]]; g.setIndex(idx); g.computeVertexNormals(); return g;
}
const lower=(w,y0,y1,soft=.10)=>[[0,y0],[w*.82,y0],[w*.965,y0+.09],[w,y0+(y1-y0)*.48],[w*.985,y1-soft*1.2],[w*.94,y1-soft*.35],[w*.80,y1],[w*.40,y1+.018],[0,y1+.024]];
const upper=(w,t,y0,y1)=>{ const h=y1-y0, r=Math.min(.10,h*.4); return [[0,y0],[w,y0],[w+(t-w)*.5,y0+h*.5],[t,y1-r],[t*.955,y1-r*.35],[t*.82,y1],[0,y1+Math.min(.03,h*.1)]]; };

/* body: [z, bovenkant, halve breedte] van voor naar achter. cab: [z, hoogte, voet, dak]. */
const KINDS={
  hatch:{ body:[[1.98,.58,.62],[1.95,.70,.72],[1.82,.80,.80],[1.45,.88,.845],[.95,.955,.86],[.2,.98,.865],[-1.2,.99,.86],[-1.72,.96,.83],[-1.93,.86,.77],[-1.97,.66,.70]], cab:[[1.02,.97,.76,.72],[.28,1.41,.79,.62],[-.2,1.47,.79,.615],[-1.05,1.43,.78,.60],[-1.48,1.32,.76,.57],[-1.80,.97,.72,.68]], roof:[.30,-1.42], posts:[[.98,.26],[-.28,-.26],[-1.25,-1.06]], wheels:[1.27,-1.24], r:.30 },
  wagon:{ body:[[2.28,.56,.62],[2.25,.68,.74],[2.10,.78,.83],[1.65,.86,.875],[1.05,.93,.89],[.2,.96,.895],[-1.5,.97,.89],[-2.05,.95,.86],[-2.27,.84,.80],[-2.31,.62,.74]], cab:[[1.12,.95,.79,.75],[.30,1.38,.82,.645],[-.2,1.44,.82,.64],[-1.45,1.43,.81,.63],[-1.88,1.38,.79,.61],[-2.20,.95,.76,.72]], roof:[.32,-1.88], posts:[[1.08,.28],[-.22,-.20],[-1.12,-1.02],[-2.0,-1.80]], wheels:[1.42,-1.40], r:.315 },
  suv:{ body:[[2.18,.66,.68],[2.15,.86,.80],[2.0,.98,.88],[1.55,1.05,.92],[1.0,1.10,.935],[.2,1.12,.94],[-1.4,1.13,.935],[-1.95,1.10,.90],[-2.15,.98,.85],[-2.18,.72,.80]], cab:[[1.02,1.11,.83,.79],[.38,1.62,.86,.70],[-.2,1.70,.86,.695],[-1.35,1.68,.85,.685],[-1.78,1.60,.83,.66],[-2.05,1.11,.80,.76]], roof:[.40,-1.78], posts:[[1.0,.36],[-.24,-.22],[-1.15,-1.05]], wheels:[1.36,-1.34], r:.375, y0:.38 },
  round:{ body:[[1.80,.46,.46],[1.76,.62,.58],[1.60,.78,.66],[1.20,.90,.70],[.78,.95,.74],[0,.96,.765],[-.9,.95,.76],[-1.35,.88,.70],[-1.66,.72,.60],[-1.78,.50,.48]], cab:[[.80,.94,.66,.62],[.40,1.31,.68,.55],[.0,1.42,.69,.54],[-.55,1.40,.68,.53],[-1.0,1.22,.65,.50],[-1.35,.92,.58,.52]], roof:[.40,-1.0], posts:[[.78,.38],[-.36,-.34]], wheels:[1.12,-1.12], r:.31 },
};
const WHEEL='#17171b', RIM='#b4bac4', DARK='#14151b', GLASS='#141c2a';

const CASES=(g,box,top)=>{ // koffers met een riem erover
  for (const z of [.15,-.95]) box(g,'#2b2d35',0,top+.06,z,1.30,.05,.05,.01); let k=0;
  for (const [x,z,w,h,d,c] of [[-.32,-.12,.56,.24,.66,'#8a5a34'],[.30,-.20,.58,.30,.78,'#3c5a68'],[-.28,-.84,.62,.30,.58,'#a34a34'],[.34,-.90,.52,.22,.54,'#c49a4c'],[-.02,-.42,.70,.20,.46,'#5f6b46']]) { const y=top+.09+(k++===4?.40:h/2); box(g,c,x,y,z,w,h,d); for (const s of [-1,1]) box(g,'#3b2a20',x+s*w*.28,y,z,.045,h+.012,d+.012); } };

export function car(kind,fine=true,load='') {
  const K=KINDS[kind], y0=K.y0??.27, front=K.body[0][0], back=K.body.at(-1)[0], [,,W]=K.body[5], side=fine?16:6, few=(rows,...keep)=>fine?rows:rows.filter((_,i)=>keep.includes(i)||i===rows.length-1);
  const parts=[[hull(few(K.body.map(([z,y,w],i)=>[z,lower(w,y0+(i<1||i>K.body.length-2?.12:0),y)]),0,2,4,7)),'#ffffff',{ gloss:COAT+.75 }],
    [hull(few(K.cab.map(([z,y,w,t],i)=>[z,upper(w,i===0||i===K.cab.length-1?w:t,K.body[5][1]-.10,y)]),0,1,3,4)),GLASS,{ gloss:1 }]];
  // Dakplaat: dezelfde lijn als de ruiten, een slag groter en alleen het bovenste stuk.
  const at=z=>{ let i=1; while (i<K.cab.length-1&&K.cab[i][0]>z) i++; const a=K.cab[i-1], b=K.cab[i], k=(a[0]-z)/(a[0]-b[0]); return a.map((v,q)=>v+(b[q]-v)*k); };
  const [r0,r1]=K.roof, rows=[]; const steps=fine?5:2; for (let i=0; i<=steps; i++) { const z=r0+(r1-r0)*i/steps, [,y,,t]=at(z); rows.push([z,[[0,y-.05],[t*.98,y-.115],[t+.014,y-.105],[t+.004,y-.055],[t*.955,y-.012],[t*.82,y+.018],[0,y+.045]]]); } parts.push([hull(rows),'#ffffff',{ gloss:COAT+.75 }]);
  parts.push([bake((g,{ box:soft,disc,rod,ball })=>{ const box=fine?soft:(...a)=>soft(...a.slice(0,8));
    const belt=K.body[5][1], F=K.body[1], R=K.body.at(-2);
    if (fine) for (const [za,zb] of K.posts) { const [,ya,wa]=at(za), [,yb,,tb]=at(zb); for (const s of [-1,1]) coat(rod(g,'#ffffff',[s*(wa+.002),belt-.06,za],[s*(tb+.004),yb-.10,zb],.030)); }
    for (const z of K.wheels) for (const s of [-1,1]) {
      const w=W-.035; if (fine) disc(g,DARK,s*(w-.02),K.r+.02,z,K.r+.075,.10,K.r+.075,side).rotation.z=Math.PI/2;
      disc(g,WHEEL,s*(w-.06),K.r,z,K.r,.22,K.r,side).rotation.z=Math.PI/2; shine(disc(g,RIM,s*(w+.043),K.r,z,K.r*.66,.02,K.r*.66,fine?16:5),.6).rotation.z=Math.PI/2;
      if (fine) { disc(g,'#5a5f6a',s*(w+.054),K.r,z,K.r*.20,.012,K.r*.20,10).rotation.z=Math.PI/2; for (let i=0; i<5; i++) { const a=i/5*Math.PI*2; const b=box(g,'#33363e',s*(w+.052),K.r+Math.cos(a+.63)*K.r*.44,z+Math.sin(a+.63)*K.r*.44,.008,K.r*.22,K.r*.20); b.rotation.x=a+.63; } } }
    const hy=F[1]-.07, hx=F[2]*.74;
    for (const s of [-1,1]) {
      if (kind==='round') { lamp(ball(g,'#fff3d2',s*.50,.72,1.60,.115,.125,.07)); if (fine) shine(disc(g,'#c8ccd4',s*.50,.72,1.585,.14,.05,.14,18),.7).rotation.x=Math.PI/2; }
      else { const l=lamp(box(g,'#fff3d2',s*hx,hy,F[0]-.02,.30,.105,.12,fine?.03:0)); l.rotation.y=s*.30; }
      const t=lamp(box(g,'#c01a16',s*R[2]*.84,R[1]-.09,R[0]-.015,.24,.14,.08)); t.rotation.y=-s*.25;
    }
    shine(box(g,DARK,0,hy-.02,front-.015,F[2]*(kind==='round'?.5:.86),.10,.06),.3); box(g,DARK,0,y0+.19,front-.02,F[2]*1.5,.12,.07); box(g,DARK,0,y0+.10,back+.03,R[2]*1.5,.12,.07);
    if (fine) {
      box(g,'#e8e6dc',0,y0+.30,front+.012,.46,.10,.015); box(g,'#e8e6dc',0,R[1]-.22,back-.012,.46,.10,.015);
      const zm=K.cab[0][0]-.18; for (const s of [-1,1]) { coat(box(g,'#ffffff',s*(W+.085),belt+.06,zm,.17,.115,.09,.03)); shine(box(g,'#8fa0b8',s*(W+.085),belt+.06,zm-.048,.135,.085,.004),1); }
      for (const s of [-1,1]) for (const z of [zm-.16,K.posts[1][0],K.posts[1][0]-.92]) if (z>back+.55) box(g,'#16171d',s*(W*.992),(y0+belt)/2+.03,z,.012,belt-y0-.20,.014);
      for (const s of [-1,1]) for (const z of [K.posts[1][0]+.16,K.posts[1][0]-.78]) if (z>back+.7) shine(box(g,'#d3d7de',s*(W+.006),belt-.13,z,.024,.028,.17),.7);
      for (const s of [-1,1]) { const [,ya]=K.cab[0]; const wi=rod(g,DARK,[s*.12,ya+.03,K.cab[0][0]-.02],[s*.12+.40,ya+.13,K.cab[0][0]-.20],.010); wi; }
    }
    const top=at(-.3)[1]+.03;
    if (load==='cases') CASES(g,box,top);
    if (load==='pod') { shine(box(g,'#30343e',0,top+.27,-.35,.86,.32,1.9,.14),.5); for (const z of [.2,-.95]) box(g,'#2b2d35',0,top+.07,z,1.25,.05,.06,.01); }
    if (load==='board') { for (const z of [.2,-.75]) box(g,'#2b2d35',0,top+.06,z,1.1,.05,.05,.01); const b=shine(ball(g,'#f3ead2',.05,top+.13,-.30,.29,.045,1.32),.5); b.rotation.y=.06; const c=ball(g,'#d8573a',.05,top+.136,-.30,.07,.045,1.30); c.rotation.y=.06; }
    if (load==='rails') for (const s of [-1,1]) shine(rod(g,'#a5abb5',[s*.60,top+.05,.15],[s*.60,top+.05,-1.55],.022),.7);
  })]);
  return join(parts);
}

// Een kampeerbus met hefdak, een bestelbus en een bakwagen.
export function van(kind,fine=true) {
  const long=kind==='truck'?7.2:4.9, H=kind==='truck'?2.45:kind==='camper'?2.02:2.06, f=long/2, side=fine?16:6, W=kind==='truck'?1.12:.95, end=kind==='truck'?f-1.95:-f;
  const nose=kind==='camper'?[[f,.62,.70],[f-.03,.95,.84],[f-.12,1.12,.90],[f-.30,1.22,.93]]:[[f,.70,.74],[f-.05,.98,.88],[f-.22,1.10,W*.97],[f-.50,1.24,W]];
  const body=[...nose,[f-.9,1.25,W],[end+.12,1.25,W],[end,1.18,W*.95]], parts=[[hull(body.map(([z,y,w],i)=>[z,lower(w,i<1?.46:.34,y,.05)])),'#ffffff',{ gloss:COAT+.7 }]];
  const b0=f-(kind==='camper'?.26:.46), slant=kind==='camper'?.42:kind==='truck'?.34:.66;
  parts.push([hull([[b0,upper(W*.92,W*.92,1.14,1.24)],[b0-slant,upper(W*.95,W*.84,1.14,H-.03)],[end+.22,upper(W*.95,W*.85,1.14,H-.03)],[end+.03,upper(W*.93,W*.92,1.14,1.26)]]),GLASS,{ gloss:1 }]);
  const cap=(z,o=0)=>[z,[[0,H-.10],[W*.85,H-.17],[W*.875,H-.13],[W*.86,H-.05],[W*.80,H-.005],[W*.5,H+.03+o],[0,H+.045+o]]]; parts.push([hull([cap(b0-slant+.06),cap(b0-slant-.3,.02),cap(end+.4,.02),cap(end+.12)]),kind==='camper'?'#f4efe2':'#ffffff',{ gloss:kind==='camper'?.6:COAT+.7 }]);
  parts.push([bake((g,{ box:soft,disc,rod,ball })=>{ const box=fine?soft:(...a)=>soft(...a.slice(0,8));
    const zs=kind==='camper'?[b0-slant-.05,b0-1.55,b0-2.7,end+.25]:kind==='truck'?[b0-slant-.05,end+.2]:[b0-slant-.05,b0-1.65];
    for (const z of zs) for (const s of [-1,1]) coat(box(g,'#ffffff',s*W*.90,(1.2+H)/2-.06,z,.10,H-1.22,.12,.02)).rotation.z=s*.09;
    for (const s of [-1,1]) coat(rod(g,'#ffffff',[s*W*.91,1.20,b0-.02],[s*W*.84,H-.12,b0-slant],.042));
    if (kind==='van') for (const s of [-1,1]) coat(box(g,'#ffffff',s*W*.905,1.60,(b0-1.6+end)/2,.10,.82,b0-1.6-end-.05,.02)).rotation.z=s*.09;
    if (kind==='truck') { shine(box(g,'#ece6d8',0,1.98,(end-f)/2-.06,2.36,2.42,end+f-.12,.05),.15); box(g,'#33363e',0,.70,(end-f)/2,1.9,.18,end+f,.02); for (const z of [end-.2,-f+.05]) box(g,'#b9b2a4',0,1.98,z,2.40,2.46,.07,.02); coat(box(g,'#ffffff',0,1.12,(end-f)/2-.06,2.385,.32,end+f-.2,.01)); }
    if (kind==='camper') { coat(box(g,'#ffffff',0,H+.10,-.55,1.36,.10,2.5,.04)); for (const s of [-1,1]) box(g,'#e2d6bd',s*.60,H+.28,-.60,.02,.28,2.1); const l=box(g,'#f4efe2',0,H+.42,-.70,1.36,.07,2.5,.03); l.rotation.x=0; box(g,'#e2d6bd',0,H+.27,.44,1.2,.26,.02); shine(box(g,'#f4efe2',0,1.20,f-.17,W*1.60,.10,.10,.03),.5); }
    for (const z of kind==='truck'?[f-1.0,-f+1.1,-f+1.95]:[f-.98,end+1.02]) for (const s of [-1,1]) { const r=kind==='truck'?.43:.335; if (fine) disc(g,DARK,s*(W-.055),r+.02,z,r+.08,.10,r+.08,side).rotation.z=Math.PI/2; disc(g,WHEEL,s*(W-.10),r,z,r,.24,r,side).rotation.z=Math.PI/2; shine(disc(g,RIM,s*(W+.028),r,z,r*.6,.02,r*.6,fine?16:5),.6).rotation.z=Math.PI/2; }
    for (const s of [-1,1]) { if (kind==='camper') { if (fine) shine(disc(g,'#d5d8dd',s*.62,.86,f-.045,.165,.06,.165,20),.7).rotation.x=Math.PI/2; lamp(ball(g,'#fff3d2',s*.62,.86,f-.02,.13,.13,.06)); } else lamp(box(g,'#fff3d2',s*W*.72,.86,f-.045,.32,.16,.12,.04)); lamp(box(g,'#c01a16',s*W*.84,.95,kind==='truck'?-f-.03:end-.005,.14,.34,.06,.02)); if (fine) { coat(box(g,'#ffffff',s*(W+.16),1.42,b0-.12,.10,.24,.10,.03)); rod(g,DARK,[s*W*.93,1.36,b0-.14],[s*(W+.13),1.40,b0-.12],.014); } }
    box(g,DARK,0,.52,f-.02,W*1.62,.15,.09,.03); if (kind!=='camper') shine(box(g,DARK,0,.86,f-.03,W*.84,.14,.07,.02),.3); if (fine) box(g,'#e8e6dc',0,.52,f+.03,.46,.10,.012);
  })]);
  return join(parts);
}

export const caravan=()=>join([[hull([[1.95,.95,.72],[1.90,1.30,.90],[1.60,2.02,1.02],[1.2,2.32,1.05],[-1.5,2.34,1.05],[-1.85,2.10,1.02],[-1.95,1.2,.92],[-1.97,.95,.80]].map(([z,y,w],i)=>[z,lower(w,i<1||i>6?.62:.42,y,.14)])),'#efe9db',{ gloss:.4 }],[bake((g,{ box,disc,rod })=>{
  for (const s of [-1,1]) { box(g,'#c9793f',s*1.045,1.02,-.1,.03,.12,3.5); lamp(box(g,'#ffcf86',s*1.05,1.62,-.75,.02,.50,.95,.01)); box(g,'#f7f3ea',s*1.045,1.62,-.75,.02,.60,1.06,.01); disc(g,DARK,s*1.0,.38,-.1,.42,.10,.42,20).rotation.z=Math.PI/2; disc(g,WHEEL,s*.98,.33,-.1,.33,.2,.33,20).rotation.z=Math.PI/2; shine(disc(g,RIM,s*1.085,.33,-.1,.20,.02,.20,14),.6).rotation.z=Math.PI/2; lamp(box(g,'#c01a16',s*.78,.95,-1.96,.14,.28,.05,.02)); rod(g,'#5a5f6a',[s*.5,.48,1.7],[0,.50,3.0],.04); }
  box(g,'#26303f',0,1.62,1.74,1.3,.52,.04,.02).rotation.x=-.42; lamp(box(g,'#ffcf86',0,1.62,-1.915,1.2,.46,.03,.01)).rotation.x=.16; box(g,'#f7f3ea',1.05,1.30,.62,.03,1.45,.62,.02); disc(g,'#33363e',0,.46,3.0,.07,.12,.07,10); box(g,'#d9d2c2',0,2.40,-.2,.7,.09,.7,.03); })]]);

/* Lak, glas en lampen. sky: kleuren van de lucht die erin spiegelt, sun: richting naar de zon. */
export const air={ uHigh:{ value:new THREE.Color('#5a6fb0') },uLow:{ value:new THREE.Color('#ffb27a') },uSun:{ value:new THREE.Vector3(-.86,.26,-.44).normalize() },uGold:{ value:new THREE.Color('#ffc487') },uLamp:{ value:1.6 } };
export function enamel() {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.8 });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,air);
    s.vertexShader='attribute float aGloss; varying float vGloss, vLamp;\n'+s.vertexShader.replace('#include <color_vertex>',`float coat=step(1.5,aGloss); vLamp=step(aGloss,-.5); vGloss=max(0.,aGloss-2.*coat); vColor=color;
      #ifdef USE_INSTANCING_COLOR
        vColor*=mix(vec3(1.),instanceColor,coat);
      #endif`);
    s.fragmentShader='uniform vec3 uHigh, uLow, uSun, uGold; uniform float uLamp; varying float vGloss, vLamp;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.30,vGloss);')
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        { vec3 V=normalize(vViewPosition), r=inverseTransformDirection(reflect(-V,normal),viewMatrix); float f=vGloss*(.07+.60*pow(1.-clamp(dot(normal,V),0.,1.),3.)), up=clamp(r.y,-1.,1.);
          vec3 q=mix(uLow,uHigh,smoothstep(-.02,.55,up)); q=mix(uLow*.16,q,smoothstep(-.10,.02,up)); q+=uGold*pow(max(0.,dot(r,uSun)),24.)*2.2; totalEmissiveRadiance+=q*f+diffuseColor.rgb*vLamp*uLamp; }`); };
  m.customProgramCacheKey=()=>'enamel'; return m;
}
