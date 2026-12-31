// Manhattan rond 1626: een bebost eiland met een Nederlands schip ervoor. De guldens van de gok groeien er als wolkenkrabbers.
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { join, orb, noise } from '../clay.js';
import { bake, loft, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { sea } from './waves.js';
import { farGlow } from './backdrop.js';
import { tau } from './kit.js';

let shapes;
const mix=(list,x)=>{ let i=1; while (i<list.length-1&&list[i][0]<x) i++; const [a,b]=[list[i-1],list[i]], k=Math.min(1,Math.max(0,(x-a[0])/(b[0]-a[0]))); return a.slice(1).map((v,q)=>v+(b[q+1]-v)*k); };
const paint=c=>new THREE.Color(c).toArray();

/* ---------- eiland ---------- */
// Halve breedte langs de lengte: een smalle punt in het zuiden (links), breder in het midden.
const SHAPE=[[-3.75,0],[-3.6,.3],[-3.2,.58],[-2.5,.84],[-1.2,1.02],[.4,1.05],[1.7,.9],[2.7,.62],[3.45,.4],[3.8,.16],[3.9,0]];
const side=x=>mix(SHAPE,x)[0]*(1+.09*Math.sin(x*4.1)+.05*Math.sin(x*9.3+1));
const lift=(x,z)=>{
  const w=side(x)||.001, k=Math.abs(z)/w, dome=smooth(1.08,.62,k);
  return -.1+.2*smooth(1.12,.9,k)+dome*(.16+.3*noise(x*.9+4,1,z*1.1+7)+.2*Math.exp(-(((x-1.9)/1.1)**2)));
};
function island() {
  const N=150, M=34, pos=[], tint=[], index=[], c=new THREE.Color(), sand=new THREE.Color('#ecd6a0'), wet=new THREE.Color('#b99c68'), grass=new THREE.Color('#6fae4e'), deep=new THREE.Color('#3f8a45');
  for (let i=0; i<=N; i++) for (let j=0; j<=M; j++) {
    const x=-3.84+7.76*i/N, v=j/M*2-1, z=v*Math.max(.02,side(x))*1.1, y=lift(x,z);
    pos.push(x,y,z);
    c.copy(wet).lerp(sand,smooth(-.03,.05,y)).lerp(grass,smooth(.1,.17,y+.05*noise(x*6,2,z*6))).lerp(deep,smooth(.2,.42,y)*.8*noise(x*2,5,z*2)+smooth(.2,.42,y)*.25);
    tint.push(c.r,c.g,c.b);
    if (i<N&&j<M) { const p=i*(M+1)+j, q=p+M+1; index.push(p,p+1,q,p+1,q+1,q); }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(index); g.computeVertexNormals();
  return join([[g,null]]);
}
const oak=()=>join([[new THREE.CylinderGeometry(.045,.07,.4,6).translate(0,.2,0),'#6e4a2d'],...[[0,.72,0,.33],[.2,.58,.08,.23],[-.2,.6,-.04,.24],[.02,.56,.2,.22],[0,.6,-.2,.22]].map(([x,y,z,r],i)=>[orb(x,y,z,r,r*.86,r,[0,0,0],9),['#ffffff','#dfeccb','#eaf3d8','#cfe3bd','#c4d8b2'][i]])]);
const pine=()=>join([[new THREE.CylinderGeometry(.04,.06,.24,6).translate(0,.12,0),'#5e4028'],...[[.3,.3,.42],[.24,.52,.36],[.17,.74,.32]].map(([r,y,h],i)=>[new THREE.ConeGeometry(r,h,8).translate(0,y+.06,0),['#d2e2cf','#e6f1df','#ffffff'][i]])]);

/* ---------- schip ----------
   Drie lang, boeg naar -x, waterlijn op y = 0. */
const HULL=[[-1.62,.012,.6,.1],[-1.5,.12,.58,-.08],[-1.32,.24,.53,-.2],[-1,.36,.46,-.26],[-.5,.43,.38,-.28],[0,.45,.35,-.28],[.45,.44,.38,-.28],[.62,.43,.42,-.28],[.72,.42,.6,-.27],[1.1,.37,.66,-.22],[1.2,.36,.86,-.2],[1.55,.29,.98,-.06]];
const SECTION=[[1,.8],[.8,.9],[.62,.99],[.45,1.03],[.25,1.0],[.1,.82],[0,.42]];
function hull() {
  const rings=Array.from({length:56},(_,i)=>{
    const x=-1.62+3.17*i/55, [b,top,keel]=mix(HULL,x), out=[];
    const port=SECTION.map(([k,w])=>[x,keel+(top-keel)*k,-b*w]);
    out.push(...port,...port.slice().reverse().map(([a,y,z])=>[a,y,-z]),[x,top,b*.72],[x,top-.1,b*.7],[x,top-.1,-b*.7],[x,top,-b*.72]);
    return out.reverse();
  });
  const oakwood=paint('#9a5a2c'), dark=paint('#54301b'), light=paint('#d99a4e'), green=paint('#2f6f63'), deck=paint('#d8b278'), low=paint('#e9dfc6');
  const g=loft(rings,{color:(x,y,z,nx,ny)=>{
    const [b,top]=mix(HULL,x), sheer=mix([[-1.62,.6],[-1,.46],[-.4,.37],[.2,.35],[.7,.42],[1.55,.62]],x)[0];
    if (ny>.75&&Math.abs(z)<b*.75) return deck;
    if (y<.02) return low;
    for (const [d,h] of [[.0,.026],[.13,.02],[.25,.018]]) if (Math.abs(y-(sheer-d-.04))<h) return d?dark:light;
    if (y>sheer-.02) return green;
    return oakwood.map(v=>v*(1-.14*(Math.floor(y*26)%2)));
  }});
  return [g,null,{gloss:.15}];
}
// Bol zeil in het vlak dwars op het schip; de wind duwt het naar de boeg.
function sail(top,low,high,belly) {
  const N=14, M=12, pos=[], tint=[], index=[];
  for (let i=0; i<=N; i++) for (let j=0; j<=M; j++) {
    const v=i/N, u=j/M*2-1, w=top+(low-top)*v, puff=Math.sin(Math.PI*(.12+.8*v))*(1-u*u*.8);
    pos.push(-belly*puff,-high*v+.09*high*v*v*(1-u*u),u*w/2*(1-.05*Math.sin(v*Math.PI)));
    const seam=j%2?1:.93, q=seam*(.9+.1*puff); tint.push(.98*q,.92*q,.77*q);
    if (i<N&&j<M) { const p=i*(M+1)+j, q=p+M+1; index.push(p,p+1,q,p+1,q+1,q); }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(index); g.computeVertexNormals();
  return join([[g,null]]);
}
function flag(L,H) {
  const N=12, pos=[], tint=[], index=[], bands=['#f08a24','#fff6e6','#2b57a8'].map(paint);
  for (let b=0; b<3; b++) for (let i=0; i<=N; i++) for (const e of [0,1]) {
    const k=i/N; pos.push(-k*L,H*(.5-(b+e)/3)-.12*k*k*L,.07*Math.sin(k*7)*k); tint.push(...bands[b]);
    if (i<N&&!e) { const p=b*(N+1)*2+i*2; index.push(p,p+1,p+2,p+1,p+3,p+2); }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(index); g.computeVertexNormals();
  return join([[g,null]]);
}
const MASTS=[[-.86,2.25,[[.72,1.02,.74,.24],[1.52,.78,.62,.18]]],[.08,2.7,[[.72,1.18,.86,.28],[1.68,.9,.74,.22]]]];
const YARD=.34;
const timber=()=>bake((g,{ rod,box,disc,ball,plate,curve })=>{
  const spar='#7a4a26', rope='#4a3524', gold='#e6b04a', glass='#2a4668';
  for (const [x,h] of MASTS) {
    rod(g,spar,[x,.2,0],[x,h,0],.034); disc(g,'#5b371f',x,h*.62,0,.1,.06,.12,14); ball(g,gold,x,h+.02,0,.03);
    for (const s of [-1,1]) for (const d of [-.02,.1,.22]) rod(g,rope,[x,h*.62,0],[x+d,.42,s*.4],.0055);
    for (const s of [-1,1]) for (let i=1; i<5; i++) { const k=i/6; rod(g,rope,[x-.02*k,.42+(h*.62-.42)*k,s*.4*(1-k)],[x+.22*(1-k),.42+(h*.62-.42)*k,s*.4*(1-k)],.004); }
  }
  rod(g,spar,[1.02,.5,0],[1.02,1.95,0],.027); ball(g,gold,1.02,1.97,0,.024);
  rod(g,spar,[.62,.92,.1],[1.44,1.95,-.08],.018);
  rod(g,spar,[-1.5,.56,0],[-2.18,.92,0],.03);
  for (const [a,b] of [[[-2.14,.9,0],[-.86,2.1,0]],[[-1.7,.66,0],[-.86,1.42,0]],[[-.86,2.18,0],[.08,1.75,0]],[[.08,2.6,0],[1.02,1.3,0]]]) rod(g,rope,a,b,.006);
  // Galjoen, relingen, achterkasteel met ramen en een lantaarn.
  plate(g,'#8b4f27',[[-1.92,.62],[-1.5,.57],[-1.42,.34],[-1.56,.36]],.05,.012); ball(g,gold,-1.93,.64,0,.05,.045,.035);
  for (const s of [-1,1]) {
    for (let i=0; i<11; i++) { const x=-1.15+i*.17, [b,top]=mix(HULL,x); rod(g,'#e2ad62',[x,top-.02,s*b*.78],[x,top+.085,s*b*.77],.011); }
    curve(g,'#f0c27a',Array.from({length:7},(_,i)=>{ const x=-1.15+i*.284, [b,top]=mix(HULL,x); return [x,top+.09,s*b*.77]; }),.015);
    for (let i=0; i<3; i++) { const x=.86+i*.24, [b]=mix(HULL,x), w=i===2?.98:.93; shine(box(g,glass,x,.56+i*.05,s*b*w,.12,.11,.03,.008),.9); box(g,gold,x,.56+i*.05,s*b*w,.15,.14,.016,.005); }
    for (let i=0; i<5; i++) { const x=-.95+i*.34, [b]=mix(HULL,x); box(g,'#2b1a14',x,.12+.05*Math.abs(x),s*b*1.035,.085,.075,.02,.006); }
  }
  box(g,'#2f6f63',1.57,.72,0,.05,.42,.42,.02); box(g,gold,1.59,.94,0,.04,.05,.46,.015); box(g,gold,1.59,.52,0,.04,.04,.46,.015);
  for (const s of [-1,0,1]) shine(box(g,'#ffd98a',1.602,.72,s*.13,.02,.2,.09,.006),.9);
  rod(g,rope,[1.5,.98,0],[1.6,1.2,0],.014); ball(g,'#ffd36a',1.6,1.26,0,.055,.07,.055);
  rod(g,spar,[1.5,.98,0],[1.72,1.62,0],.015);
  for (const [x,,list] of MASTS) for (const [y,w,h] of list) for (const [yy,ww] of [[y+h,w*1.12]]) {
    const c=Math.cos(YARD), s=Math.sin(YARD); rod(g,spar,[x-.05-s*ww/2,yy,-c*ww/2],[x-.05+s*ww/2,yy,c*ww/2],.02);
  }
},[hull()]);
function ship(parent,kit,signs) {
  const { group,mesh }=kit, all=group(parent), wood=matte(), cloth=matte({side:THREE.DoubleSide,roughness:.9,emissive:'#5a4a2a',emissiveIntensity:.25}), sails=[];
  mesh(all,shapes.timber,wood);
  let k=0;
  for (const [x,,list] of MASTS) for (const [y,w,h,b] of list) {
    const s=group(all,x-.07,y+h,0); s.rotation.y=YARD; mesh(s,shapes.sails[k],cloth); sails.push(s);
    // Op het startscherm staat op elk groot zeil een verschoten rekenteken.
    const mark=signs&&['×','','+','−'][k];
    if (mark) for (const q of [1]) { const g=kit.sign(s,'#c98a4a',mark,-b*.86,-h*.5,0,h*.42,.05); g.rotation.y=-Math.PI/2; g.position.x=-b*1.0; }
    k++;
  }
  const lateen=group(all,1.02,1.42,0); mesh(lateen,shapes.lateen,cloth);
  const flags=[[-.86,2.25,.42,.24],[.08,2.7,.5,.28],[1.72,1.6,-.62,.36]].map(([x,y,L,H],i)=>{ const f=group(all,x,y-(i<2?.12:.06),0); mesh(f,shapes.flags[i],cloth); return f; });
  return t=>{
    all.position.y=.03*Math.sin(t*1.1); all.rotation.z=.022*Math.sin(t*.9); all.rotation.x=.02*Math.sin(t*.7+1);
    sails.forEach((s,i)=>{ s.scale.x=1+.06*Math.sin(t*1.3+i); });
    flags.forEach((f,i)=>{ f.rotation.y=.25*Math.sin(t*1.7+i); });
  };
}
// Een korenmolen, drie huisjes en de handelswaar op het strand.
const settlement=()=>bake((g,{ box,disc,rod,plate,ball })=>{
  const hut=(x,z,s,turn)=>{ const y=lift(x,z)-.02, h=new THREE.Group(); g.add(h); h.position.set(x,y,z); h.rotation.y=turn; h.scale.setScalar(s);
    box(h,'#b98350',0,.13,0,.42,.28,.3); box(h,'#5e3a22',.05,.1,.155,.08,.18,.01); const r=plate(h,'#b98350',[[-.15,0],[.15,0],[0,.16]],.41,.002); r.rotation.y=Math.PI/2; r.position.y=.27;
    for (const q of [-1,1]) box(h,'#d9b35f',0,.355,q*.095,.5,.04,.27,.015).rotation.x=q*.81; box(h,'#9a5b45',-.13,.46,0,.07,.16,.07); };
  hut(-3.0,.1,.78,.5); hut(-2.62,-.35,.72,-.2);
});
const goods=()=>bake((g,{ box,disc,rod,ball,curve })=>{
  const barrel=(x,y,z,flat)=>{ const b=new THREE.Group(); g.add(b); b.position.set(x,y,z); if (flat) b.rotation.z=Math.PI/2; disc(b,'#a8682f',0,.055,0,.075,.11,.092,16); disc(b,'#b9763a',0,.165,0,.092,.11,.075,16); for (const h of [.03,.11,.19]) disc(b,'#4a3a33',0,h,0,.084+.01*(h===.11),.016,.084+.01*(h===.11),16); };
  barrel(0,0,0); barrel(.2,0,.03); barrel(.1,.215,.01);
  const c=new THREE.Group(); g.add(c); c.position.set(-.34,0,.05); c.rotation.y=.35;
  box(c,'#8a4b25',0,.08,0,.32,.16,.2,.01); const lid=disc(c,'#9c5a2e',0,.16,0,.1,.32,.1,20); lid.rotation.z=Math.PI/2; for (const x of [-.12,0,.12]) { box(c,'#e0ae4a',x,.08,0,.025,.165,.207,.004); const h=disc(c,'#e0ae4a',x,.16,0,.104,.025,.104,20); h.rotation.z=Math.PI/2; }
  shine(box(c,'#ffd977',0,.13,.108,.05,.06,.02,.004),.8);
  for (const [x,y,z,k] of [[.46,.05,.06,'#c8433a'],[.46,.05,.17,'#3667a8'],[.46,.14,.11,'#e8dcc0']]) { const r=disc(g,k,x,y,z,.05,.26,.05,14); r.rotation.z=Math.PI/2; }
});
const canoe=()=>{ const rings=Array.from({length:15},(_,i)=>{ const u=i/14*2-1, b=.1*Math.sqrt(1-u*u*.98)+.003, up=.1+.09*u**4; return [[u*.55,up,b],[u*.55,.03+.09*u**4,b*.86],[u*.55,.0+.09*u**4,0],[u*.55,.03+.09*u**4,-b*.86],[u*.55,up,-b],[u*.55,up-.012,-b*.86],[u*.55,.035+.09*u**4,0],[u*.55,up-.012,b*.86]]; }); return join([[loft(rings,{color:(x,y)=>paint(y>.09?'#7a4b28':'#d8b27c')}),null]]); };

/* ---------- guldens ----------
   Vaste plekken met twee pieken, zoals de skyline van nu. */
const spots=[];
for (let i=0; i<1500&&spots.length<240; i++) {
  const x=-2.35+5.5*((i*.7548777+.31)%1), v=((i*.5698403+.63)%1)*2-1, z=v*side(x)*.62;
  if (Math.hypot(x+2.62,z+.35)<.45||spots.some(p=>Math.hypot(p.x-x,p.z-z)<.2)) continue;
  spots.push({ x,z,w:.2+1.0*Math.exp(-(((x-.55)/.62)**2))+.74*Math.exp(-(((x+1.65)/.42)**2))-.16*Math.abs(v),r:rnd(i) });
}
spots.sort((a,b)=>b.w-a.w);
function shared(n) {
  const wide=Math.min(.42,Math.max(.125,.158*(60/n)**.26)), many=Math.min(74,Math.max(1,Math.round(1.35*Math.sqrt(n)))), pick=[];
  for (const p of spots) { if (pick.length>=many) break; if (!pick.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<wide*2.75)) pick.push(p); }
  const weight=pick.map(p=>p.w**1.4*(.45+.9*p.r)), all=weight.reduce((a,b)=>a+b,0), left=n-pick.length;
  const coins=weight.map(w=>1+Math.floor(left*w/all));
  for (let i=0, rest=n-coins.reduce((a,b)=>a+b,0); rest>0; i++,rest--) coins[i%coins.length]++;
  const top=Math.max(...coins), high=Math.min(wide*.62*top,1.6+.38*Math.log10(n+1));
  return { wide,thick:high/top,list:pick.map((p,i)=>({ ...p,n:coins[i] })) };
}
function money(parent) {
  const thick={value:.1}, m=new THREE.MeshStandardMaterial({color:'#f2b632',roughness:.42,emissive:'#6a3d00',emissiveIntensity:.35});
  m.onBeforeCompile=sh=>{
    sh.uniforms.thick=thick;
    sh.vertexShader='varying vec3 vCoin; varying float vTop;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCoin=vec3(position.x,position.y*length(instanceMatrix[1].xyz),position.z); vTop=step(.5,normal.y);');
    sh.fragmentShader='varying vec3 vCoin; varying float vTop; uniform float thick;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float layer=vCoin.y/thick, fade=clamp(1.4-fwidth(layer)*2.2,0.,1.), groove=smoothstep(.3,.5,abs(fract(layer)-.5));
      float r=length(vCoin.xz), a=atan(vCoin.x,vCoin.z), mill=.5+.5*cos(a*46.);
      float rim=smoothstep(.8,.84,r)-smoothstep(.9,.94,r), crest=smoothstep(.5,.44,r*(1.+.22*cos(a*4.)));
      diffuseColor.rgb*=mix(mix(1.,.94+.1*mill,fade)*(1.-.52*groove*fade),1.-.28*rim+.0*a-.2*crest,vTop);`);
  };
  const mesh=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,30).translate(0,.5,0),m,80); mesh.count=0; mesh.frustumCulled=false; parent.add(mesh);
  return { mesh,thick };
}

export function manhattan(root,kit,item) {
  shapes??={ island:island(),oak:oak(),pine:pine(),timber:timber(),sails:MASTS.flatMap(m=>m[2]).map(([,w,h,b])=>sail(w*.86,w,h,b)),town:settlement(),goods:goods(),canoe:canoe(),
    flags:[flag(.42,.24),flag(.5,.28),flag(-.62,.36)],
    lateen:(()=>{ const s=new THREE.Shape([[-.38,-.48],[.4,.5],[.36,-.52]].map(p=>new THREE.Vector2(...p))), g=new THREE.ShapeGeometry(s,1); return join([[g,'#f3e6c2']]); })() };
  mood(root,{sky:1.5,key:2.9,rim:2.0,keyColor:'#fff0cf'});
  const { group,mesh,batch }=kit, all=group(root,0,-1.35,0), skin=matte({side:THREE.DoubleSide});
  const roll=sea(all,{size:[60,44],at:[0,-5],deep:'#0b6079',clear:'#2ba3b4',shine:'#d6fbff',round:[12.5,13,-3.5]});
  all.children[0].material.depthWrite=false;
  const land=group(all,.3,0,-1.2); land.rotation.y=.14; land.scale.setScalar(1.12);
  mesh(land,shapes.island,skin); mesh(land,shapes.town,skin);
  const foam=blot(land,4.6,1.75,'#c9f6ee',.42,.012); foam.renderOrder=-1;
  const wares=mesh(land,shapes.goods,skin,-2.32,.1,.86); wares.scale.setScalar(1.06);
  const boat=mesh(land,shapes.canoe,skin,1.55,.05,1.02); boat.rotation.y=.12;
  // Bos: elke boom op een vaste plek; onder een stapel munten wijkt hij.
  const forest=[];
  for (let i=0; i<900&&forest.length<330; i++) {
    const x=-2.5+6.1*((i*.6180339+.2)%1), v=((i*.4142135+.5)%1)*2-1, z=v*side(x)*.86;
    if (lift(x,z)<.13||forest.some(p=>Math.hypot(p.x-x,p.z-z)<.15)) continue;
    if (x<-2.2&&z>-.3) continue;
    forest.push({x,z,y:lift(x,z)-.02,s:.32+.2*rnd(i+3),kind:noise(x*1.3,4,z*1.3)>.56?1:0,i});
  }
  const kinds=[forest.filter(p=>!p.kind),forest.filter(p=>p.kind)], woods=[shapes.oak,shapes.pine].map((g,k)=>batch(land,g,matte(),kinds[k].length));
  const GREENS=[['#5da647','#72b84f','#4a9544','#8cbf4f','#3f8a49'],['#2f7a55','#3a8a5a','#276b50']];
  const { mesh:piles,thick }=money(land), o=new THREE.Object3D(), tint=new THREE.Color();
  const vessel=group(all,-1.2,.04,2.75); vessel.rotation.y=.55; vessel.scale.setScalar(1.05);
  const wake=blot(vessel,2.3,.8,'#dffaff',.5,.02); wake.position.x=.2;
  const sailing=ship(vessel,kit,item.signs);
  const drift=kit.clouds(root,'#dff3f4',[[-3.2,1.95,-5.2,.62],[3.7,2.15,-5.6,.5]]);
  const glow=farGlow(root);
  let plan=null, grown=0;
  function lay() {
    const list=plan?.list||[];
    list.forEach((p,i)=>{ const k=Math.min(1,Math.max(0,grown*1.6-.6*i/list.length)), y=lift(p.x,p.z)-.05;
      o.position.set(p.x,y,p.z); o.rotation.set(0,p.r*6,0); o.scale.set(plan.wide,Math.max(.001,p.n*plan.thick*k)+.05,plan.wide); o.updateMatrix(); piles.setMatrixAt(i,o.matrix); piles.setColorAt(i,tint.set(['#ffffff','#fff0d2','#ffe9c2'][i%3])); });
    piles.count=list.length; piles.instanceMatrix.needsUpdate=true; if (piles.instanceColor) piles.instanceColor.needsUpdate=true;
    if (plan) thick.value=plan.thick;
    kinds.forEach((set,k)=>woods[k].update(set.length,(o,i)=>{ const p=set[i], hide=list.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<plan.wide+.3*p.s);
      o.position.set(p.x,p.y,p.z); o.rotation.y=p.i; o.scale.setScalar(hide?.001:p.s); return GREENS[k][p.i%GREENS[k].length]; }));
  }
  lay();
  return {
    height:6.9,width:8.7,dir:[.35,3.7,10],look:[-.05,-.2,0],halo:'#7fe3e6',
    set(n) { const was=plan; plan=n?shared(n):null; grown=was&&plan?.8:0; if (!n) lay(); },
    update(t,dt) {
      glow();
      if (plan&&grown<1) { grown=dt?Math.min(1,grown+dt*1.6):1; lay(); }
      roll(t); sailing(t); drift(t);
      vessel.position.x=-1.2+.12*Math.sin(t*.21);
    },
  };
}
