/* De langste hondentong. Een boxer zit op de veranda en steekt zijn tong precies zo ver uit als de gok, op ware grootte zolang hij nog in de buurt is:
   een puntje op de lip, een lap voor zijn borst, over de treden, als rode loper door de tuin, de heuvel op, en wie heel gek gokt krijgt een tong die
   door de lucht terugkomt en hem zelf over zijn kop likt. Zijn ogen volgen het puntje. Zonder gok: bek dicht. */
import * as THREE from 'three';
import { V, clamp } from '../worlds.js';
import { matte } from '../studio.js';
import { slow } from '../slow.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { dome, grit, shadows } from './optics.js';
import { viewfinder } from './viewfinder.js';
import { SKY, shared } from './backgarden.js';
import { BASE, EYE, GARDEN_PARTS, PORCH, SIDE, SUN, TURN, dogGarden, local, way } from './doggarden.js';
import { DOG_PARTS, LIP, boxer } from './boxer.js';

const mix=(a,b,k)=>a+(b-a)*k, UP=V(0,1,0);
/* Het hele pad met per punt de afgelegde weg S en de weg zoals je die ziet A (in radialen). Een stap van × 2 is voorbij één meter altijd even groot in beeld. */
const route=slow(function*() {
  while (!way.step()) yield; const { pts:low,stairs }=way(), pts=[...low], ground=pts.length, last=pts[ground-1], to=p=>{ const v=p.clone().sub(EYE), d=v.length(); return V(Math.atan2(v.x,-v.z),Math.asin(v.y/d),Math.log(d)); };
  // Door de lucht: in kijkhoek en afstand, zodat de lus mooi in beeld hangt en boven op zijn kop eindigt.
  const a=to(last), top=to(local(.0,PORCH+.945,.02)), end=to(local(-.03,PORCH+.885,.205)), air=new THREE.CatmullRomCurve3([a.clone().add(V(.02,-.012,-.02)),V(a.x+.045,a.y+.035,a.z+.02),V(.205,.165,5.35),V(.175,.212,5.25),V(.115,.222,5.15),V(.066,.190,5.0),V(.078,.150,4.8),V(.122,.146,4.6),V(.140,.185,4.3),V(.100,.232,3.8),V(.010,.245,3.1),V(-.075,.225,2.45),V(-.128,.165,1.95),V(-.138,.085,1.62),top,end],false,'centripetal');
  for (let i=1; i<=620; i++) { const q=air.getPoint(i/620), d=Math.exp(q.z); pts.push(V(Math.sin(q.x)*Math.cos(q.y)*d,Math.sin(q.y)*d,-Math.cos(q.x)*Math.cos(q.y)*d).add(EYE)); if (i%200===0) yield; }
  const n=pts.length, S=new Float64Array(n), A=new Float64Array(n), P=new Float32Array(n*3), B=new Float32Array(n*3), N=new Float32Array(n*3), W=new Float32Array(n), t=V(), b=V(), h=V(), u=V(), v=V();
  for (let i=0; i<n; i++) { if (i%300===299) yield; const p=pts[i]; t.copy(pts[Math.min(n-1,i+1)]).sub(pts[Math.max(0,i-1)]).normalize(); if (i) { S[i]=S[i-1]+p.distanceTo(pts[i-1]); A[i]=A[i-1]+u.copy(p).sub(EYE).normalize().angleTo(v.copy(pts[i-1]).sub(EYE).normalize()); }
    const sky=smooth(ground-8,ground+60,i); if (i<stairs-4) b.copy(SIDE); else { h.copy(UP).lerp(u.copy(EYE).sub(p).normalize(),sky*(1-.55*smooth(n-90,n-20,i))).normalize(); b.crossVectors(h,t).normalize(); } u.crossVectors(t,b).normalize(); P.set(p.toArray(),i*3); B.set(b.toArray(),i*3); N.set(u.toArray(),i*3); W[i]=.035+.0125*Math.max(0,p.distanceTo(BASE)-.95)*(1-.12*smooth(3,40,p.distanceTo(BASE)))+.022*smooth(.9,1.6,p.distanceTo(BASE))*(1-smooth(n-160,n-60,i)); }
  return { n,S,A,P,B,N,W,one:A[S.findIndex(s=>s>=1)],all:A[n-1],far:S[n-1],ground };
});
const find=(T,x)=>{ let a=0, b=T.length-1; while (b-a>1) { const m=(a+b)>>1; T[m]<x?a=m:b=m; } return a+clamp((x-T[a])/((T[b]-T[a])||1)); };

/* ---------- de tong ---------- : doorsnede met een gleuf in het midden en randen die iets omhoog krullen */
const COLS=13, UNDER=5, RING=COLS+UNDER, ROWS=470, TIP=20, BACK=.052;
function ribbon(parent,skin) {
  const R=route(), g=new THREE.BufferGeometry(), pos=new Float32Array(ROWS*RING*3), nor=new Float32Array(ROWS*RING*3), at=new Float32Array(ROWS*RING*3), idx=[]; for (let i=0; i<ROWS-1; i++) for (let j=0; j<RING; j++) { const a=i*RING+j, b=i*RING+(j+1)%RING; idx.push(a,a+RING,b,b,a+RING,b+RING); } { const q=(ROWS-1)*RING; for (let j=1; j<RING-1; j++) idx.push(q,q+j+1,q+j); }
  g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.BufferAttribute(nor,3)); g.setAttribute('vlees',new THREE.BufferAttribute(at,3)); g.setIndex(idx);
  const m=new THREE.Mesh(g,skin); m.frustumCulled=false; m.castShadow=m.receiveShadow=true; parent.add(m);
  const cut=Array.from({ length:RING },(_,j)=>{ if (j<COLS) { const u=j/(COLS-1)*2-1, e=Math.sign(u)*Math.abs(u)**.88; return [e,Math.sqrt(1-Math.abs(e)**4)*.9-.42*Math.exp(-((e/.15)**2))+.55*e*e,1]; } const u=1-(j-COLS+1)/(UNDER+1)*2; return [u*.92,-.62*Math.sqrt(1-u*u)+.45*u*u,0]; });
  const flat=cut.map(([x,y],j)=>{ const [a,b]=cut[(j+RING-1)%RING], [c,d]=cut[(j+1)%RING]; let p=-(d-b)*.22, q=c-a; const l=Math.hypot(p,q)||1; return [p/l,q/l]; });
  const p=V(), b=V(), n=V(), o=V(), take=(T,k,out)=>{ const i=Math.floor(k), f=k-i, a=i*3, c=Math.min(R.n-1,i+1)*3; return out.set(T[a]+(T[c]-T[a])*f,T[a+1]+(T[c+1]-T[a+1])*f,T[a+2]+(T[c+2]-T[a+2])*f); };
  const angle=s=>{ const i=find(R.S,s), a=Math.floor(i); return mix(R.A[a],R.A[Math.min(R.n-1,a+1)],i%1); }, arc=x=>{ const i=find(R.A,x), a=Math.floor(i); return mix(R.S[a],R.S[Math.min(R.n-1,a+1)],i%1); };
  return { mesh:m,R,tip:V(),angle,arc,
    // L: lengte in meters. shift: hoeveel de lip verschoven is door het bewegen van de kop. inner: de plek achter in de bek.
    draw(L,t,shift,inner,lively) {
      const kt=find(R.S,L), wEnd=mix(R.W[Math.floor(kt)],R.W[Math.min(R.n-1,Math.ceil(kt))],kt%1), cap=Math.min(L*.9+.004,wEnd*1.55), body=L-cap, hang=1-smooth(.75,1.1,L), root=7, main=ROWS-TIP-root, near1=Math.max(0,Math.min(body,1)), close=body>1?110:main, a0=R.one, a1=body>1?angle(body):0;
      for (let i=0; i<ROWS; i++) { let s, e=1, w; if (i<root) s=-BACK*(1-i/root); else if (i<ROWS-TIP) { const j=i-root; s=j<close?near1*j/close:arc(mix(a0,a1,(j-close)/(main-close))); } else { const q=(i-ROWS+TIP+1)/TIP, c=Math.sin(q*Math.PI/2); s=body+cap*c; e=Math.sqrt(Math.max(.0004,1-c*c)); }
        const k=find(R.S,Math.max(0,s)), at3=i*RING*3; take(R.P,k,p); take(R.B,k,b).normalize(); take(R.N,k,n).normalize(); const near=Math.max(0,s), lo=Math.floor(k); w=mix(R.W[lo],R.W[Math.min(R.n-1,lo+1)],k%1); w*=(1+.20*smooth(.05,.30,near)*(1-smooth(.9,2,near)))*(L<.07?mix(.72,1,L/.07):1);
        const u=L-near, hold=1-smooth(.0,.55,near); p.addScaledVector(shift,hold); if (s<0) { const f=-s/BACK; p.lerp(inner,f); }
        // Zachtjes slingeren als hij vrij hangt, en een levendig puntje.
        const sway=hang*near*near*lively; p.addScaledVector(b,.16*Math.sin(t*2.1-near*2)*sway); p.addScaledVector(n,(.07+.10*Math.sin(t*1.5+.6))*sway+w*(.30+.30*lively*Math.sin(t*3.1))*smooth(wEnd*2.6,0,u)*(.35+.65*(1-hang)));
        const thick=(.0035+.13*w)*mix(.55,1,e), half=w*e; if (i===ROWS-1) this.tip.copy(p);
        for (let j=0; j<RING; j++) { const [x,y,top]=cut[j], [nx,ny]=flat[j], a=at3+j*3, X=x*half, Y=y*thick; pos[a]=p.x+b.x*X+n.x*Y; pos[a+1]=p.y+b.y*X+n.y*Y; pos[a+2]=p.z+b.z*X+n.z*Y; o.set(b.x*nx+n.x*ny,b.y*nx+n.y*ny,b.z*nx+n.z*ny).normalize(); nor[a]=o.x; nor[a+1]=o.y; nor[a+2]=o.z; at[a]=x; at[a+1]=s/w; at[a+2]=top; } }
      for (const k of ['position','normal','vlees']) g.attributes[k].needsUpdate=true;
    } };
}
// Nat en roze: lichte randen, een donkere gleuf, korreltjes, en licht dat er zacht doorheen schijnt.
function flesh(u) {
  const m=new THREE.MeshPhysicalMaterial({ color:'#ffffff',roughness:.46,clearcoat:.55,clearcoatRoughness:.28,side:2 }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); s.uniforms.uGrit=u.uGrit; s.vertexShader='attribute vec3 vlees; varying vec3 vT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvT=vlees;');
    s.fragmentShader='varying vec3 vT; uniform sampler2D uGrit; vec3 pink(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }\n'+s.fragmentShader.replace('#include <color_fragment>',`{ float x=abs(vT.x); vec4 a=texture2D(uGrit,vT.xy*vec2(.9,.45)), b=texture2D(uGrit,vT.xy*vec2(.33,.16)); float fine=smoothstep(.06,.01,length(fwidth(vT.xy))); vec3 c=mix(pink(226.,84.,104.),pink(242.,118.,132.),smoothstep(.15,.95,x)); c=mix(c,pink(176.,48.,72.),exp(-x*x*70.)*.75); c*=.90+.20*b.r+.34*(a.a-.5)*fine; c=mix(pink(196.,92.,108.),c,clamp(vT.z*1.5,0.,1.)); diffuseColor.rgb=c; }`)
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vec3(.16,.05,.06);'); }; m.customProgramCacheKey=()=>'hondentong'; return m;
}

export function longTongue(root,kit,item) {
  const scene=root.parent, u=shared(); scene.background=null; scene.fog=null; u.uHaze.value=520; u.uHigh.value=.05; const [,sun]=scene.children.filter(o=>o.isLight);
  sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0004; sun.shadow.normalBias=.012; sun.shadow.radius=3; Object.assign(sun.shadow.camera,{ left:-2.6,right:3.4,top:2.6,bottom:-2.6,near:.5,far:24 }); scene.add(sun.target); sun.target.position.set(.4,.5,-.3); sun.position.copy(sun.target.position).addScaledVector(SUN,12);
  dome(root,SKY,u); dogGarden(root,u); const skin=matte({ roughness:.80 }); shadows(skin); const dog=boxer(root,skin); dog.all.position.copy(BASE); dog.all.rotation.y=TURN; const tongue=ribbon(root,flesh(u)), { R }=tongue;
  if (item.signs) { const g=kit.group(root); g.position.set(BASE.x,0,BASE.z); g.rotation.y=TURN; for (const [m,x,y,z,a,c] of [['÷',.16,.27,.272,.085,'#d9ceb8'],['×',.40,.27,.272,.085,'#d9ceb8'],['+',-.62,PORCH+.10,-1.155,.085,'#b55c35'],['=',-.16,PORCH+1.17,-1.60,.13,'#e6c481']]) kit.sign(g,c,m,x,y,z,a,.012); }
  const st={ on:0,a:0,L:0 }, eye=V(), look=V(), shift=V(), inner=V(), lip=V(), rest=V(), q=V(), eyes=V(); let n=0, first=true, gx=0, gy=0;
  dog.pose({}); dog.head.updateMatrixWorld(true); rest.set(R.P[0],R.P[1],R.P[2]);
  // Waar het puntje hoort, als weg in beeld: tot een meter op ware grootte, daarna elke × 10 even ver.
  const want=v=>{ if (v<=100) return Math.max(.011,v/100); const k=clamp(Math.log10(v/100)/7); const i=find(R.A,mix(R.one,R.all,k)); return mix(R.S[Math.floor(i)],R.S[Math.min(R.n-1,Math.ceil(i))],i%1); };
  const { angle:seen,arc:back }=tongue;
  viewfinder(scene,w=>{ const slim=smooth(1.35,.75,w), sky=smooth(R.ground-120,R.ground+260,st.i||0); eye.copy(EYE); const far=st.far||0; look.set(mix(mix(.10,-.10,slim),mix(.44,.22,slim),far),mix(.87,.79,far)+.38*sky,0); return { eye,look,half:mix(mix(.172,.235,far),.262,sky)*mix(1,1.05,slim)*Math.max(1,.74/w),near:.25,far:1200 }; });
  return { width:4,height:4,dir:[0,.1,1],look:[0,1,0],halo:'#000000',
    set(v) { n=v||(item.signs?7:0); }, // op het startscherm hijgt hij gewoon een beetje
    update(t,dt) {
      if (first) { first=false; for (const o of scene.children) if (o.isSprite) o.visible=false; }
      u.uTime.value=t; const k=glide(dt,3.2), goal=n?seen(want(n)):0; st.a+=(goal-st.a)*k; if (Math.abs(goal-st.a)<1e-4) st.a=goal; st.on+=((n?1:0)-st.on)*glide(dt,7); if (Math.abs((n?1:0)-st.on)<.01) st.on=n?1:0; const L=Math.max(.0,back(st.a)); st.i=find(R.S,L); st.far=smooth(-1.6,1.3,Math.log10(Math.max(.001,L)));
      const wow=n?smooth(2.2,4.5,Math.log10(Math.max(1,n))):0, lick=smooth(R.n-40,R.n-2,st.i);
      // Hij kijkt zijn tong na.
      eyes.set(BASE.x,PORCH+.80,0).addScaledVector(q.set(Math.sin(TURN),0,Math.cos(TURN)),.17); q.copy(tongue.tip).sub(eyes); const yaw=Math.atan2(q.x,q.z)-TURN, flat=Math.hypot(q.x,q.z), y=Math.atan2(Math.sin(yaw),Math.cos(yaw)); const rests=!n||item.signs&&n===7, wantX=!rests?clamp(y*.35+.02,-.05,.30):-.24, wantY=!rests?clamp(Math.atan2(q.y,flat)*.55,-.30,.30):.02; gx+=(wantX-gx)*glide(dt,5); gy+=(wantY-gy)*glide(dt,5);
      const blink=Math.max(0,1-Math.abs((t%4.3)-4.1)*9), turn=-.34+.04*Math.sin(t*.5)+.10*wow; dog.pose({ turn,nod:.05-.05*wow+.014*Math.sin(t*1.7)-.05*lick,roll:-.07+.03*Math.sin(t*.37),open:st.on*(.80+.10*Math.sin(t*3.2)),gaze:[gx-turn*.55,gy],shut:Math.max(blink,mix(.34,.06,wow),lick*.8),breath:Math.sin(t*3.2)*.8,wagging:.55*Math.sin(t*7)*(.4+.6*st.on) });
      dog.head.localToWorld(lip.set(...LIP)); dog.head.localToWorld(inner.set(0,-.062,.050)); shift.copy(lip).sub(rest); tongue.mesh.visible=L>.004; if (tongue.mesh.visible) tongue.draw(L,t,shift,inner,dt?1:0);
      mood(root,{ sky:1.35,skyColor:'#dcecff',groundColor:'#9a9a62',key:3.5,keyColor:'#fff0d6',rim:.8,rimColor:'#bfe0ff' });
    } };
}
longTongue.pieces=[...DOG_PARTS,...GARDEN_PARTS,grit,route];
