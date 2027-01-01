/* Een Italiaans ijsje op de balustrade van een boulevard, met een meeuw die meekijkt. Elk bolletje van de gok ligt er echt op, tot duizend toe.
   Eerst een wiebelende toren, dan een krul als softijs, dan een ijsberg op één hoorntje die boven het dorp uit komt en in zee smelt. Zonder gok: drie bolletjes. */
import * as THREE from 'three';
import { Clay, join, orb, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blotTexture } from '../studio.js';
import { V, rnd, clamp } from '../worlds.js';
import { slow } from '../slow.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { Body, noise } from './anatomy.js';
import { HEX, grit, lens, shadows } from './optics.js';
import { SEA, SUN, coast, pieces as shoreline, promenade, sea, shared, shore, sky } from './riviera.js';

const IDLE=3, FINE=7, MID=30, LIGHT=420, EXACT=1000, MOST=1700, STEP=.74, ROW=.80, RIM=1.92, mix=(a,b,k)=>a+(b-a)*k;
// Aardbei, vanille, pistache, dan de rest van de vitrine.
const FLAVOURS=['#f58a96','#fff0cf','#a9cf86','#b07850','#ffbb6a','#f7f2ea','#e2566c','#cbaee0','#ecc18e','#97d6d0'];

/* ---------- vormen ---------- */
function* scoop(cell) {
  const c=new Body('#ffffff',.06); c.ball([0,.04,0],[.5,.47,.5]);
  // Rafelige kraag waar de lepel losliet, met hier en daar een druppel.
  for (let i=0;i<13;i++) { const a=i/13*tau+.3*rnd(i), r=.445+.04*rnd(i*3); c.ball([Math.sin(a)*r,-.215-.05*rnd(i*5),Math.cos(a)*r],[.115+.04*rnd(i*7),.075+.03*rnd(i*11),.115],{ k:.075 }); }
  c.limb([.16,-.2,.45],[.19,-.4,.44],.062,.05,{ k:.05 }).limb([-.4,-.2,-.25],[-.4,-.36,-.24],.055,.045,{ k:.05 }).ball([0,-.26,0],[.4,.13,.4],{ k:.08 });
  c.rough((x,y,z)=>{ const e=noise(x*7+3,y*13,z*7), f=noise(x*19,y*24+5,z*19); return .035*(e-.55)+.024*(f-.5)-.012*Math.max(0,.36-noise(x*11+9,y*30,z*11))*2; });
  return join([[yield* c.sculpt({ cell,box:[-.68,-.52,-.68,.68,.6,.68],shade:.5,reach:7 }),null,{ gloss:.22 }]]);
}
// Voor een hele berg: een bol met een kraagje, een paar honderd vlakjes.
function crumb(seg,rows) {
  const g=new THREE.SphereGeometry(.5,seg,rows), p=g.attributes.position, c=[], o=[]; for (let i=0; i<p.count; i++) { const x=p.getX(i), y=p.getY(i), z=p.getZ(i), a=Math.atan2(x,z), low=smooth(-.05,-.24,y)*smooth(-.5,-.3,y), k=1+.13*low*(1+.5*Math.sin(a*5+1))+.05*Math.sin(a*3+y*9); p.setXYZ(i,x*k,Math.max(y,-.34)*.95+.03,z*k); const s=.5+.5*smooth(-.4,.25,y); c.push(s,s,s); o.push(.2); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(o,1)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
}
// Wafel: schuin rooster van ribbels op een kegel, met een dikkere rand en de naad waar hij is opgerold.
function cone() {
  const A=91, B=54, H=2.0, pos=[], col=[], idx=[], hi=new THREE.Color('#eeb164'), lo=new THREE.Color('#a8622a'), c=new THREE.Color();
  for (let i=0;i<=B;i++) for (let j=0;j<A;j++) {
    const v=i/B, a=j/A*tau, y=v*H, R=.035+.455*v+.012*Math.sin(a*2), g=q=>Math.abs(((q%1)+1)%1-.5)*2, u=a/tau*13, k=Math.max(smooth(.62,.95,g(u+v*5.4)),smooth(.62,.95,g(u-v*5.4))), seam=smooth(.0,.06,((a+v*.5)/tau+.72)%1), lip=smooth(.93,.965,v), r=R+.026*k*(1-lip)*smooth(.02,.2,v)+.03*lip+.018*seam, n=noise(Math.sin(a)*6,y*5,Math.cos(a)*6);
    pos.push(Math.sin(a)*r,y,Math.cos(a)*r); c.copy(lo).lerp(hi,.30+.70*Math.max(k,lip)).multiplyScalar(.80+.30*n); col.push(c.r,c.g,c.b);
    if (i<B) { const p=i*A+j, q=i*A+(j+1)%A; idx.push(p,q,p+A,q,q+A,p+A); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals();
  return join([[g],[new THREE.CylinderGeometry(.485,.44,.12,48).translate(0,1.9,0),'#a5672d']]);
}
// Standaardje van messing op een voet van marmer. De onderkant ligt op -.62.
const stand=()=>bake((g,{ ring,rod,ball,lathe })=>{
  const s=(m,k=.75)=>shine(m,k), B='#e2ab48'; s(lathe(g,'#fbf7f0',[[0,-.62],[.98,-.62],[1.03,-.58],[1.03,-.5],[.97,-.44],[0,-.44]],64),.6); s(lathe(g,B,[[0,-.44],[.3,-.44],[.3,-.4],[.14,-.36],[.07,-.32],[.055,-.1],[.09,-.04],[.05,0],[0,.0]],40),.9);
  const r=ring(g,B,0,.86,0,.275,.03); r.rotation.x=Math.PI/2; s(r,.9); for (let i=0;i<3;i++) { const a=i/3*tau+.5; s(rod(g,B,[Math.sin(a)*.62,-.4,Math.cos(a)*.62],[Math.sin(a)*.285,.86,Math.cos(a)*.285],.024),.9); s(ball(g,B,Math.sin(a)*.62,-.4,Math.cos(a)*.62,.045),.9); }
});
const cherry=()=>join([[orb(0,.17,0,.2,.185,.2,[0,0,0],26),'#b81526',{ gloss:1 }],[orb(0,.335,0,.05,.02,.05),'#7c121b',{ gloss:.4 }],[wire([[0,.32,0],[.03,.5,0],[.13,.72,.02],[.28,.86,.03]],.016,7,18),'#6f8a3a',{ gloss:.3 }]]);

/* Een zilvermeeuw, kijkt naar +x. Het lijf en de kop zijn los, zodat hij de toren na kan kijken. */
const W='#fbfaf6', GREY='#a3b1c2', DARK='#23252e';
function* gullBody() {
  const c=new Clay(W,.16); c.ball([.12,2.35,0],[1.28,.80,.76],{ rot:[0,0,.30] }).ball([.72,2.78,0],[.66,.72,.60],{ rot:[0,0,.55] }).limb([.86,3.05,0],[1.0,3.62,0],.47,.36,{ k:.22 }).limb([-.9,2.0,0],[-1.75,1.68,0],.36,.13,{ k:.22 });
  c.limb([.0,1.85,.27],[.02,1.42,.27],.25,.10,{ k:.12 }).limb([.0,1.85,-.27],[.02,1.42,-.27],.25,.10,{ k:.12 });
  // Gevouwen vleugels: grijs, met witte rand en zwarte punten die boven de staart kruisen.
  for (const s of [-1,1]) { c.ball([.02,2.62,s*.55],[1.12,.52,.26],{ rot:[s*.10,s*.08,.34],k:.05,c:GREY,edge:.03 }).limb([-.55,2.38,s*.56],[-1.75,1.98,s*.24],.25,.13,{ k:.06,c:GREY,edge:.03 }).limb([-1.45,2.10,s*.34],[-2.55,1.80,-s*.10],.13,.035,{ k:.04,c:DARK,edge:.02 }); }
  c.rough((x,y,z)=>{ const wing=Math.abs(z)>.5?1:0; return .018*(noise(x*4,y*9,z*9)-.5)+wing*.020*Math.sin((x*1.0+y*2.6)*5.2)*(x<.7?1:0); });
  const body=yield* c.sculpt({ cell:.062,box:[-2.75,1.2,-1.05,1.7,4.15,1.05],shade:.55 }), leg='#eb9a8c', L=[[body,null,{ gloss:.05 }]];
  for (const s of [-1,1]) { L.push([wire([[.02,1.5,s*.27],[.00,.95,s*.28],[.10,.10,s*.29]],.055,8,12),leg]); for (const a of [-.45,0,.45]) L.push([wire([[.08,.08,s*.29],[.08+.52*Math.cos(a),.045,s*.29+.52*Math.sin(a)]],.035,6,4),leg]); L.push([new THREE.CircleGeometry(.50,7,-.45,.9).rotateX(-Math.PI/2).translate(.08,.05,s*.29),leg]); }
  return join(L);
}
function* gullHead() { // draait om de hals
  const c=new Clay(W,.10); c.ball([.05,.10,0],[.46,.42,.39]).ball([.26,.06,0],[.32,.28,.28]).limb([-.04,-.40,0],[.02,.0,0],.36,.36,{ k:.14 });
  c.limb([.45,.05,0],[.98,.02,0],.125,.085,{ k:.05,c:'#f5b52e',edge:.015 }).limb([.98,.02,0],[1.12,-.09,0],.085,.030,{ k:.03,c:'#f5b52e' }).limb([.45,-.04,0],[.94,-.10,0],.085,.05,{ k:.02,c:'#eda41f',edge:.01 }).paint([.95,-.10,0],[.075,.06,.10],'#d8372a');
  const L=[[yield* c.sculpt({ cell:.036,box:[-.5,-.86,-.5,1.25,.62,.5],shade:.45 }),null,{ gloss:.12 }]]; for (const s of [-1,1]) L.push([orb(.26,.17,s*.285,.085,.085,.05),'#e8862c'],[orb(.265,.17,s*.30,.068,.068,.05),'#f8ecb0',{ gloss:.8 }],[orb(.27,.17,s*.325,.036,.036,.035),'#15131a',{ gloss:1 }],[orb(.24,.225,s*.31,.10,.022,.04,[0,0,-.12]),W]); return join(L);
}
const shapes={ fine:slow(()=>scoop(.045)),mid:slow(()=>scoop(.078)),light:slow(()=>scoop(.13)),crumb:slow(function*(){ return crumb(9,6); }),cone:slow(function*(){ return cone(); }),stand:slow(function*(){ return stand(); }),cherry:slow(function*(){ return cherry(); }),body:slow(gullBody),head:slow(gullHead) };

/* ---------- de vorm van de berg ----------
   Bolletjes liggen op één lange draad om een druppelvorm. w = hoe breed, H = hoe hoog; H volgt uit het aantal. */
const plump=n=>.2*Math.sqrt(Math.max(0,n-9));
const BANDS=[0,1,2,4,9,7,3]; // volgorde van de banden in een krul
const curve=t=>{ const u=Math.min(1,t/.30), v=clamp((t-.30)/.70); return (1-(1-u)**2)*(1-v**1.6); };
// Een grote berg krijgt de dikke winding van softijs; elke winding is één smaak, de naad ligt achteraan.
const coil=(t,a,L)=>t*L-((((a+Math.PI/2)/tau)%1)+1)%1, swell=(q,k)=>1+k*(.30*Math.sqrt(Math.max(0,1-(2*(((q%1)+1)%1)-1)**2))-.20);
function wind(w,H,most,out) {
  let t=0, a=.6, i=0; for (; i<most&&t<1; i++) { const r=w*curve(t); out?.(i,t,a,r); const e=1e-3, d=w*(curve(Math.min(1,t+e))-curve(t))/e, len=Math.hypot(d,H), turn=STEP/Math.hypot(r,ROW/tau); a+=turn; t+=ROW/tau*turn/len; } return i+Math.max(0,1-t);
}
function height(n,w) { let lo=.2, hi=n*STEP+1; for (let k=0; k<18; k++) { const m=(lo+hi)/2; wind(w,m,n+40)<n+.5?lo=m:hi=m; } return hi; }

// IJs: zacht licht dat er een beetje doorheen schijnt, met ijskristallen en hier en daar een pitje.
function creamy() {
  const m=matte({ roughness:.62 }), old=m.onBeforeCompile; m.onBeforeCompile=(sh,r)=>{ old(sh,r); sh.uniforms.uGrit={ value:grit() }; sh.vertexShader='varying vec3 vP, vF;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position; vF=vec3(0.);\n#ifdef USE_INSTANCING\nvF=instanceMatrix[3].xyz;\n#endif');
    sh.fragmentShader=`uniform sampler2D uGrit; varying vec3 vP, vF; ${HEX}\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float px=length(fwidth(vP)); { vec3 b=abs(normalize(vP)); b/=b.x+b.y+b.z; vec3 q=vP+fract(vF*.37); vec4 g=texture2D(uGrit,q.zy*.9)*b.x+texture2D(uGrit,q.xz*.9)*b.y+texture2D(uGrit,q.xy*.9)*b.z; diffuseColor.rgb*=.90+.22*g.r; vec2 c=(b.z>.4?q.xy:b.x>.4?q.zy:q.xz)*8.; vec2 id=floor(c); float h=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5), s=smoothstep(.20,.13,length((fract(c)-.3-.4*vec2(h,fract(h*7.)))*vec2(1.,1.+h)))*step(.80,h)*smoothstep(.05,.01,px); diffuseColor.rgb*=1.-.50*s; }`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=pow(diffuseColor.rgb,vec3(1.25))*.20;'); };
  m.customProgramCacheKey=()=>'gelato'; shadows(m); return m;
}

export function gelato(root,kit,item) {
  const scene=root.parent, { group,mesh,batch }=kit, S=Object.fromEntries(Object.entries(shapes).map(([k,f])=>[k,f()])), u=shared();
  sky(root,u); mood(root,{ sky:1.55,skyColor:'#d3e8ff',groundColor:'#d9b98e',key:3.3,keyColor:'#fff0d2',rim:1.3,rimColor:'#bfe6ff' });
  const [hemi,sun,back]=scene.children.filter(o=>o.isLight); back.position.set(5,4,-7); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0005; sun.shadow.normalBias=.03; sun.shadow.radius=3; scene.add(sun.target); hemi.position.set(0,1,0);
  sea(root,u); const bay=coast(root,u); promenade(root,u);

  const skin=matte({ roughness:.62 }), ice=creamy(), whole=group(root), foot=group(whole,0,.62,0), real=(m,c=true)=>{ m.castShadow=c; m.receiveShadow=true; return m; }; real(mesh(foot,S.stand,skin)); real(mesh(foot,S.cone,skin));
  const piles=[[S.fine,FINE],[S.mid,MID],[S.light,LIGHT],[S.crumb,MOST]].map(([g,n])=>{ const b=batch(foot,g,ice,n); real(b.mesh); return b; }); const top=real(mesh(foot,S.cherry,skin));
  // Binnenkant van de krul, zodat je nergens doorheen kijkt.
  const RINGS=30, SIDES=28, P=new THREE.BufferAttribute(new Float32Array((RINGS+1)*(SIDES+1)*3),3), core=new THREE.BufferGeometry(), idx=[]; for (let i=0; i<RINGS; i++) for (let j=0; j<SIDES; j++) { const p=i*(SIDES+1)+j, q=p+SIDES+1; idx.push(p,p+1,q,q,p+1,q+1); } core.setAttribute('position',P); core.setIndex(idx); const heart=real(new THREE.Mesh(core,new THREE.MeshStandardMaterial({ color:'#c98f86',roughness:.9 }))); heart.frustumCulled=false; foot.add(heart);
  if (item.signs) { for (const [m,y,a] of [['+',1.5,-.3],['×',1.16,.34]]) { const g=group(foot); g.rotation.y=a+.12; kit.sign(g,'#ffe3ad',m,0,y,.035+.455*y/2+.04,y<1.2?.19:.22,.04).rotation.x=-.22; } for (const [m,x] of [['−',-1.7],['÷',1.7]]) kit.sign(root,'#c9b797',m,x,-.52,2.62,.56,.08); }

  const gull=group(root), neck=group(gull,.98,3.74,0); real(mesh(gull,S.body,skin)); real(mesh(neck,S.head,skin)); gull.scale.setScalar(.80);
  // Smeltende bollen in zee en wolkjes om de top, alleen bij een echte berg.
  const floes=Array.from({ length:44 },(_,i)=>{ const a=-1.15+1.75*rnd(i*3+1), r=900+5200*rnd(i*5+2)**1.3; return [Math.sin(a)*r,-Math.cos(a)*r-500,26+58*rnd(i*7)]; }).filter(([x,z])=>x/14<shore(z/14)-12), drift=batch(root,S.crumb,ice,floes.length); drift.mesh.receiveShadow=false;
  const puffs=Array.from({ length:11 },(_,i)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({ map:blotTexture(),color:'#ffffff',transparent:true,depthWrite:false,opacity:0 })); m.renderOrder=6; root.add(m); return m; });

  const spot=[], X=V(), Y=V(), Z=V(), M=new THREE.Matrix4(), Q=new THREE.Quaternion(), UP=V(0,1,0), C=new THREE.Color(); for (let i=0; i<=MOST+44; i++) spot.push({ p:V(),up:V(0,1,0),t:0,f:0 });
  let laid=-1, W=0, H=1, tall=1, wide=0, seen=[];
  function lay(n) { // n bolletjes op de draad
    W=plump(n)*smooth(9,40,n); H=W<.02?Math.max(.5,(n-1)*STEP):height(n,W); const y0=RIM+.12, k=smooth(.5,1.6,W), fold=smooth(4.3,7,W), L=Math.max(3,H/(W*.62));
    if (W<.02) for (let i=0; i<n; i++) { spot[i].p.set(0,y0+i*STEP,0); spot[i].up.set(0,1,0); spot[i].t=i/Math.max(1,n); }
    else { let put=0; wind(W,H,n,(i,t,a,q)=>{ const s=spot[i], turn=coil(t,a,L), r=q*swell(turn,fold); s.coil=turn; s.t=t; s.p.set(Math.cos(a)*r,y0+t*H,Math.sin(a)*r*.98); s.up.set(Math.cos(a)*.62*k*Math.min(1,r*1.4),1,Math.sin(a)*.62*k*Math.min(1,r*1.4)).normalize(); put=i+1; }); for (let i=put; i<n; i++) { spot[i].p.set(0,y0+H+(i-put)*.3,0); spot[i].up.set(0,1,0); spot[i].t=1; } }
    // Smaak: eerst bol voor bol, in een grote krul in banden die meedraaien.
    for (let i=0; i<n; i++) { const band=Math.floor(W<4.3?spot[i].t*H/2.1:spot[i].coil+.02); spot[i].f=W<.9?(i<3?i:(i*7+Math.floor(i/10)*3)%10):BANDS[((band+(rnd(i*3)<.05?4:0))%7+7)%7]; }
    tall=H+y0; wide=W; seen=[]; for (let i=0; i<n; i++) if (W<1.5||spot[i].p.z>-.30*Math.hypot(spot[i].p.x,spot[i].p.z)) seen.push(i);
    heart.visible=W>.9; if (heart.visible) { for (let i=0; i<=RINGS; i++) for (let j=0; j<=SIDES; j++) { const t=i/RINGS, a=j/SIDES*tau, r=Math.max(0,W*curve(t)*swell(coil(t,Math.PI/2-a,L),fold)-.24); P.setXYZ(i*(SIDES+1)+j,Math.sin(a)*r,y0+t*H-.1,Math.cos(a)*r); } P.needsUpdate=true; core.computeVertexNormals(); }
  }
  const view=lens(scene,item,{ near:1,far:2e5,room:.95 }), look=V(); let want=IDLE, n=IDLE, big=0, aim=0, first=true, high=0, broad=0, perch=0;
  return { width:6,height:7,dir:[0,.1,1],look:[0,0,0],
    set(v) { want=v?Math.min(v,EXACT)+(MOST-EXACT)*smooth(3,6,Math.log10(Math.max(1,v))):IDLE; aim=v>EXACT?Math.min(1,(Math.log10(v)-3)/6):0; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      n+=(want-n)*(first?1:glide(dt,7)); if (Math.abs(want-n)<.02) n=want; big+=(aim-big)*(first?1:glide(dt,3.5)); if (Math.abs(aim-big)<.001) big=aim;
      const N=Math.min(MOST,Math.ceil(n-1e-4)); if (N!==laid) { laid=N; lay(N); } const s=36**smooth(0,1,big)*1, k=first?1:glide(dt,6); first=false;
      whole.scale.setScalar(s); high+=(tall-high)*k; broad+=(wide-broad)*k;
      // Hoe langer en dunner, hoe meer hij wiebelt.
      const slack=.55*smooth(4,30,N)*(1-smooth(.8,2.4,W)), bend=q=>{ const h=Math.max(0,q.y-RIM)/Math.max(6,tall-RIM), w=slack*h*h; q.x+=w*(1.1*Math.sin(t*.9+h*1.4)+.9*Math.sin(h*4.2)); q.z+=w*.5*Math.sin(t*.7+1+h); return q; };
      const place=(o,i)=>{ const { p,up,f }=spot[i], born=i===N-1?Math.max(.05,1-(N-n)):1; bend(o.position.copy(p)); Y.copy(up); X.set(Math.cos(i*2.4),0,Math.sin(i*2.4)); Z.crossVectors(X,Y).normalize(); X.crossVectors(Y,Z); Q.setFromRotationMatrix(M.makeBasis(X,Y,Z)); o.quaternion.copy(Q); o.scale.setScalar(born*(.99+.08*rnd(i*3))); return C.set(FLAVOURS[f]).multiplyScalar(.94+.10*rnd(i*5)); };
      const kind=N<=FINE?0:N<=MID?1:N<=LIGHT?2:3; piles.forEach((b,i)=>{ b.mesh.visible=i===kind; b.mesh.castShadow=W<1.5; }); piles[kind].update(seen.length,(o,i)=>place(o,seen[i]));
      const last=spot[N-1]; bend(top.position.copy(last.p)).addScaledVector(last.up,.47); top.quaternion.setFromUnitVectors(UP,last.up); top.scale.setScalar(1+.8*smooth(1.5,7,W));

      const total=(high+1.4)*s+.62, girth=(broad+.6)*s;
      const slim=smooth(1.05,.72,view.wide), small=1-smooth(6,16,total);
      // De meeuw staat vlak naast een klein ijsje; wordt het groter, dan hipt hij op de balustrade en kijkt naar de top; bij een echte berg vliegt hij weg.
      const gone=smooth(1.6,5,s); gull.visible=gone<1; perch+=((N>10?1:0)-perch)*k; gull.position.set(mix(-2.95-3.2*slim,-4.55,perch)-2.5*smooth(.62,.42,view.wide)-broad*.9*smooth(2.4,6,broad)-gone*40,mix(0,-1.92,smooth(.35,1,perch))+.9*Math.sin(perch*Math.PI)+gone*30,-.25); gull.rotation.y=-.16; neck.rotation.set(.10*Math.sin(t*.43),.20*Math.sin(t*.31),Math.min(1.05,.10+.55*smooth(4,14,high)+.42*smooth(8,30,high))+.04*Math.sin(t*.9));
      const melt=smooth(.28,.75,big); u.uMelt.value=melt; drift.mesh.visible=melt>0; if (melt) drift.update(floes.length,(o,i)=>{ const [x,z,r]=floes[i]; o.position.set(x,SEA+r*(.10+.03*Math.sin(t*.8+i)),z); o.rotation.set(.12*Math.sin(t*.6+i),i,.10*Math.sin(t*.7+i*2)); o.scale.setScalar(r*2*smooth(i/60,i/60+.3,melt)+.001); return FLAVOURS[i%10]; });
      const cloud=smooth(.62,.95,big); puffs.forEach((m,i)=>{ m.visible=cloud>0; const a=(i/9+.004*t)*tau, r=girth*(1.0+.25*rnd(i)); m.position.set(Math.sin(a)*r,total*(.52+.10*rnd(i+4)),Math.cos(a)*r); m.scale.set(girth*(1.5+.7*rnd(i*3)),girth*(.46+.2*rnd(i*5)),1); m.material.opacity=.40*cloud*(.6+.4*rnd(i*7)); });
      u.uTime.value=t; bay.update(t);

      view.used=0; view.turn=.03*Math.sin(t*.17); view.tilt=mix(.10,.07,smooth(5,30,total))+.03*smooth(200,900,total);
      view.put(0,total+.25*small+total*.03,0); view.put(0,mix(-.95,-1.5-total*.05,smooth(5,40,total)),2.6+girth*.2); const side=Math.max(girth+.5,mix(mix(2.9,1.6,slim),.2*total,smooth(5,16,total)))*1.04; for (const e of [-1,1]) { view.put(e*side,total*.62,0); if (small>0) view.put(e*mix(2.6,1.4,slim),0,0); }
      if (small>0&&slim<1) view.put(-mix(3.6,1.5,slim),1,0);
      view.near=Math.max(1,view.dist*.04); view.far=Math.max(9e4,view.dist*3);
      const reach=Math.max(9,total*.75,girth*1.5); if (Math.abs(sun.shadow.camera.right/reach-1)>.02) { Object.assign(sun.shadow.camera,{ left:-reach,right:reach,top:reach,bottom:-reach,near:1,far:reach*8 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias=reach*.0035; } sun.target.position.set(0,total*.45,0); sun.position.copy(sun.target.position).addScaledVector(SUN,reach*4);
    } };
}
gelato.pieces=[...Object.values(shapes),...shoreline];
