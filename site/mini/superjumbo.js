// Een dubbeldekker op kruishoogte. Zodra je typt gaat de zijkant open en zie je iedereen zitten; past het niet meer, dan gaat de rest op de vleugels.
import * as THREE from 'three';
import { bake, loft, shine } from '../craft.js';
import { join, mirror } from '../clay.js';
import { matte } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';

const M=1/8, WHITE='#f5f7fb', NAVY='#173a73', GREY='#c3cfdf', DARK='#14233f', CREAM='#fbf0da';
// Alle maten in meters vanaf de neus: boven- en onderkant en halve breedte van de romp.
const TOP=[[0,-1.75],[.25,-1.2],[.8,-.55],[1.6,.2],[2.6,1.05],[3.8,2.0],[5.2,2.85],[7,3.55],[9.5,4.03],[13,4.2],[52,4.2],[58,4.05],[64,3.7],[69,3.2],[72.4,2.75]];
const LOW=[[0,-1.85],[.25,-2.35],[.8,-2.8],[1.6,-3.2],[2.6,-3.52],[3.8,-3.8],[5.2,-4.0],[7,-4.14],[9.5,-4.2],[44,-4.2],[48,-3.95],[53,-3.1],[58,-1.9],[64,-.2],[69,1.3],[72.4,2.25]];
const WIDE=[[0,.05],[.25,.7],[.8,1.25],[1.6,1.8],[2.6,2.32],[3.8,2.78],[5.2,3.12],[7,3.38],[9.5,3.55],[12,3.57],[48,3.57],[53,3.3],[58,2.7],[64,1.8],[69,.98],[72.4,.3]];
const read=(list,x)=>{ let i=1; while (i<list.length-1&&list[i][0]<x) i++; const [a,b]=[list[i-1],list[i]]; return a[1]+(b[1]-a[1])*Math.min(1,Math.max(0,(x-a[0])/(b[0]-a[0]))); };
const TAIL=57, X0=11.5, X1=51.5, MAIN=-1.55, UPPER=1.28, OPEN=[-.36,1.36]; // het open stuk: van x0 tot x1, tussen twee hoeken boven de horizon
// Punt op de romp; a = 0 is opzij naar de kijker, een kwartslag verder is boven.
const hull=(x,a,off=0)=>{ const t=read(TOP,x), l=read(LOW,x), w=read(WIDE,x)+off, h=(t-l)/2+off; return [x,(t+l)/2+Math.sin(a)*h,Math.cos(a)*w]; };
function skin(xs,as,color,{ off=0,inside=false,skip }={}) {
  const pos=[], clr=[], idx=[], n=as.length, c=new THREE.Color();
  // Achteraan staan de doorsneden schuin, zodat de staartkleur een strakke schuine rand heeft.
  for (const x of xs) for (const a of as) { let p=hull(x,a,off); const lean=smooth(52,TAIL,x)*(1-smooth(TAIL,70,x)); if (lean) p=hull(x+lean*.95*p[1],a,off); pos.push(...p); c.set(color(x,p[1])); clr.push(c.r,c.g,c.b); }
  for (let i=0; i<xs.length-1; i++) for (let j=0; j<n-1; j++) {
    if (skip?.((xs[i]+xs[i+1])/2,(as[j]+as[j+1])/2)) continue;
    const a=i*n+j, b=a+1, d=a+n, e=d+1; inside?idx.push(a,b,d,b,e,d):idx.push(a,d,b,b,d,e);
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// Legt een vorm plat op de romp, met zijn +z naar buiten en zijn x naar achteren.
function onHull(g,x,a,s=1,off=.02,roll=0) {
  const p=new THREE.Vector3(...hull(x,a,off)), dx=new THREE.Vector3(...hull(x+.15,a)).sub(new THREE.Vector3(...hull(x-.15,a))).normalize(), up=new THREE.Vector3(...hull(x,a+.03)).sub(new THREE.Vector3(...hull(x,a-.03))).normalize(), n=new THREE.Vector3().crossVectors(dx,up).normalize();
  up.crossVectors(n,dx); g.rotateZ(roll).applyMatrix4(new THREE.Matrix4().makeBasis(dx,up,n).setPosition(p)); return s>0?g:mirrorZ(g);
}
const range=(a,b,n)=>Array.from({ length:n+1 },(_,i)=>a+(b-a)*i/n);
const outward=g=>{ const p=g.attributes.position, q=g.index.array, [a,b,c]=[0,1,2].map(()=>new THREE.Vector3()); let v=0; for (let i=0; i<q.length; i+=3) { a.fromBufferAttribute(p,q[i]); b.fromBufferAttribute(p,q[i+1]); c.fromBufferAttribute(p,q[i+2]); v+=a.dot(b.cross(c)); } if (v<0) { for (let i=0; i<q.length; i+=3) [q[i],q[i+1]]=[q[i+1],q[i]]; g.computeVertexNormals(); } return g; };
const FOIL=[0,.02,.08,.2,.38,.6,.82,1];
// Vleugelprofielen achter elkaar: [z, voorrand, achterrand, y, dikte].
const wing=(list,color)=>outward(loft(list.map(([z,le,te,y,t])=>{ const c=te-le, h=u=>t*2.9*Math.sqrt(u)*(1-u)**.8+.012; return [...FOIL.map(u=>[le+u*c,y+h(u),z]),...FOIL.slice(1,-1).reverse().map(u=>[le+u*c,y-h(u)*.6,z])]; }),{ color }));
const SPAN=[[2.4,21.2,43.6,-2.7,1.05],[6,25,43.9,-2.45,.8],[12.5,31.4,45.2,-1.6,.5],[20,36.9,48.2,-.65,.34],[28,42.6,51.2,.6,.24],[35,47.6,53.6,2.0,.17],[39.2,50.9,55.0,3.0,.1]];
const onWing=z=>{ let i=1; while (i<SPAN.length-1&&SPAN[i][0]<z) i++; const a=SPAN[i-1], b=SPAN[i], k=(z-a[0])/(b[0]-a[0]); return a.map((v,q)=>v+(b[q]-v)*k); };

function parts() {
  const rgb=c=>new THREE.Color(c).toArray(), W=rgb(WHITE), G=rgb(GREY), L=rgb('#e3e9f2'), N=rgb(NAVY);
  const coat=(x,y)=>x>TAIL?NAVY:y<-2.35?'#cfd9e6':WHITE;
  const xs=[0,.12,.25,.5,.8,1.2,1.6,2.1,2.6,3.2,3.8,4.5,5.2,6,7,8.2,9.5,X0,...range(X0,X1,24).slice(1),...range(X1,TAIL,9).slice(1),TAIL+.01,...range(TAIL,72.4,20).slice(1)], as=[...range(OPEN[0],OPEN[1],14),...range(OPEN[1],OPEN[0]+tau,42).slice(1)];
  const gap=(x,a)=>x>X0&&x<X1&&a>OPEN[0]&&a<OPEN[1];
  const shell=skin(xs,as,coat,{ skip:gap }), lid=skin(range(X0,X1,24),range(...OPEN,14),coat), lining=skin(range(X0,X1,12),range(OPEN[1],OPEN[0]+tau,36),(x,y)=>y<MAIN?'#8b98ad':CREAM,{ off:-.14,inside:true });
  const right=wing(SPAN,(x,y,z,nx,ny)=>ny<-.1?rgb('#a9b8cc'):x<onWing(Math.min(39.2,Math.max(2.4,z)))[1]+.5?W:G);
  const tailplane=wing([[.6,58.6,69.2,2.5,.34],[6,62.8,71,2.95,.24],[14.8,69.6,73.4,3.7,.1]],(x,y,z,nx,ny)=>ny<-.1?G:L);
  const fin=wing([[3.4,50.5,69,0,.3],[5.2,54.6,69.4,0,.42],[11,60.4,71.4,0,.32],[17.6,66.6,73.2,0,.16]],()=>N).rotateX(-Math.PI/2);
  fin.computeVertexNormals();
  // Ramen als kleine donkere ruitjes, precies op de ronding.
  const panes=[], openPanes=[];
  for (const s of [1,-1]) for (const [y,from,to] of [[MAIN+1.35,10.6,53.5],[UPPER+1.3,11.7,53.5]]) for (let x=from; x<to; x+=1.05) {
    if ([14.5,24,33,43,50].some(d=>Math.abs(x-d)<.62)) continue;
    const t=read(TOP,x), l=read(LOW,x), a=Math.asin(Math.max(-1,Math.min(1,(y-(t+l)/2)/((t-l)/2)))), q=onHull(new THREE.BoxGeometry(.34,.52,.05),x,a,s,.005);
    (s>0&&gap(x,a)?openPanes:panes).push([q,DARK,{ gloss:.8 }]);
  }
  // Cockpit: een band van zes ruiten die om de neus heen loopt, met de deuren als dunne lijnen.
  const noseAt=(y,z)=>{ let a=.3, b=8; for (let i=0; i<30; i++) { const x=(a+b)/2, t=read(TOP,x), l=read(LOW,x), h=(t-l)/2, w=read(WIDE,x), q=((y-(t+l)/2)/h)**2+(z/w)**2; q<1?b=x:a=x; } return b; };
  for (const s of [1,-1]) for (const [z0,z1,y0,y1] of [[.08,.98,.72,1.5],[1.1,1.86,.7,1.5],[1.96,2.44,.72,1.42]]) {
    const pos=[], idx=[], N=6; for (let i=0; i<=N; i++) for (let j=0; j<=N; j++) { const z=z0+(z1-z0)*i/N, y=y0+(y1-y0)*j/N; pos.push(noseAt(y,z*1.012)-.035,y+.03,s*(z+.02)); if (i<N&&j<N) { const a=i*(N+1)+j, b=a+1, c=a+N+1, d=c+1; s>0?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c); } }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); panes.push([g,DARK,{ gloss:.9 }]);
  }
  for (const s of [1,-1]) {
    for (const [x,y] of [[9.0,-.1],[54.6,.2],[10.3,2.5]]) { const t=read(TOP,x), l=read(LOW,x), a=Math.asin((y-(t+l)/2)/((t-l)/2)), h=new THREE.Shape([[-.62,-1.05],[.62,-1.05],[.62,1.05],[-.62,1.05]].map(p=>new THREE.Vector2(...p))); h.holes.push(new THREE.Path([[-.55,-.98],[-.55,.98],[.55,.98],[.55,-.98]].map(p=>new THREE.Vector2(...p)))); panes.push([onHull(new THREE.ExtrudeGeometry(h,{ depth:.03,bevelEnabled:false }),x,a,s,.05),'#93a3ba']); }
  }
  const cabin=bake((g,{ curve,box })=>{
    const strip=(list,c,r)=>curve(g,c,list,r);
    // Nette rand om de opening.
    for (const a of OPEN) strip(range(X0,X1,16).map(x=>hull(x,a,-.03)),NAVY,.13);
    for (const x of [X0,X1]) strip(range(...OPEN,12).map(a=>hull(x,a,-.03)),NAVY,.13);
    // Twee dekken met een dunne vloer, tapijt en een wand voor en achter.
    for (const [y,c] of [[MAIN,'#5673a8'],[UPPER,'#7c6aa6']]) { const w=Math.sqrt(1-((y)/4.2)**2)*3.57-.2; box(g,CREAM,(X0+X1)/2,y-.14,0,X1-X0,.2,w*2); box(g,c,(X0+X1)/2,y-.025,0,X1-X0,.03,w*2-.1); }
    for (const x of [X0+.05,X1-.05]) { const s=new THREE.Shape(range(0,tau,40).slice(1).map(a=>{ const [,y,z]=hull(x,a,-.12); return new THREE.Vector2(-z,y); })), m=new THREE.Mesh(new THREE.ShapeGeometry(s).rotateY(Math.PI/2),new THREE.MeshBasicMaterial({ color:'#ecdcc0' })); if (x>30) m.geometry.rotateY(Math.PI); m.position.set(x,0,0); g.add(m); }
  });
  const frame=bake((g,{ box,ball,disc,lathe,ring,group,plate })=>{
    // Buik tussen de vleugels.
    shine(ball(g,'#cfd9e6',33,-3.3,0,14.5,1.75,3.75),.3);
    // Vier motoren met pyloon, inlaatring en schoepen.
    for (const s of [-1,1]) for (const [z,x,y,k] of [[14.9,29.3,-3.55,1],[25.7,37.6,-2.05,1]]) {
      const e=group(g,x,y,s*z); e.scale.setScalar(k);
      const hood=shine(lathe(e,WHITE,[[1.42,-2.5],[1.62,-2.66],[1.8,-2.5],[1.98,-1.6],[2.0,-.2],[1.86,1.2],[1.5,2.3],[1.38,2.3],[1.3,1.2],[1.42,-1.8],[1.42,-2.5]],40),.5); hood.rotation.z=-Math.PI/2;
      shine(ring(e,GREY,-2.56,0,0,1.61,.13),.8).rotation.y=Math.PI/2;
      disc(e,DARK,-1.5,0,0,1.42,.1,1.42,32).rotation.z=Math.PI/2;
      for (let i=0; i<18; i++) { const a=i/18*tau, b=box(e,'#7f8da3',-1.62,Math.cos(a)*.86,Math.sin(a)*.86,.06,1.06,.2); b.rotation.x=a; b.rotation.y=.35; }
      const cone=lathe(e,WHITE,[[0,-2.25],[.2,-2.1],[.42,-1.62]],20); cone.rotation.z=-Math.PI/2; cone.position.x=.0;
      shine(lathe(e,'#8a93a3',[[1.02,1.0],[.95,2.6],[.62,3.4],[.34,3.4],[.1,4.2],[0,4.25]],28),.5).rotation.z=-Math.PI/2;
      const at=onWing(z), p=plate(e,WHITE,[[-1.6,1.7],[at[1]+4.6-x,at[3]-y+.1],[at[1]+5.6-x,at[3]-y-.4],[1.9,1.15]],.42,.08); p.position.z=0;
    }
    // Vleugelpunten met een opstaand schot, en de kappen van de kleppen.
    for (const s of [-1,1]) { plate(g,NAVY,[[50.8,2.4],[53.2,4.7],[55.4,4.7],[55.2,2.9],[55.4,1.3],[53.4,1.3]],.12,.04).position.z=s*39.3; for (const z of [8.5,16.8,23,30]) { const w=onWing(z); shine(ball(g,GREY,w[2]-.8,w[3]-.35,s*z,2.6-z*.03,.42,.34),.2); } }
  });
  return { shell:join([[shell,null,{ gloss:.55 }],[right,null,{ gloss:.35 }],[mirrorZ(right),null,{ gloss:.35 }],[tailplane,null,{ gloss:.35 }],[mirrorZ(tailplane),null,{ gloss:.35 }],[fin,null,{ gloss:.4 }],[frame],...panes]),cabin:join([[lining],[cabin]]),lid:join([[lid,null,{ gloss:.55 }],...openPanes]) };
}
function mirrorZ(g) { return mirror(g.clone().rotateY(Math.PI/2)).rotateY(-Math.PI/2); }

// Eén reiziger in een stoel, met het gezicht naar de neus (-x). Maten in meters.
// Een hoofd is in beeld hooguit een paar pixels breed en er zitten er honderden, dus met weinig vlakken.
const LOOK=[['#e2574c','#5a3322','#efc19b'],['#ffc248','#2a1c1a','#8f5a3b'],['#3fa79a','#d9a04a','#f3cdaa'],['#f4f1ea','#38241d','#c98f66'],['#5a7be0','#8f8b8b','#edbd98'],['#ef8a5a','#1f1716','#a86f4b']];
const sitting=([coat,hair,face],seat)=>bake((g,{ box,mesh })=>{
  const ball=(g,color,x,y,z,...size)=>mesh(g,new THREE.SphereGeometry(1,10,7),color,x,y,z).scale.set(...size);
  if (seat) { box(g,'#33508c',.3,.62,0,.16,1.12,.5); box(g,'#33508c',.02,.36,0,.56,.16,.5); box(g,'#f3ead6',.2,1.08,0,.05,.2,.34); }
  ball(g,coat,.08,.72,0,.2,.36,.25); ball(g,'#33405f',-.16,.47,0,.32,.12,.22);
  ball(g,face,.05,1.24,0,.19,.21,.18); ball(g,hair,.1,1.3,0,.19,.19,.2);
});

const FULL=2600; // pas ver boven elk echt aantal is er binnen geen plek meer
let hullParts;
export const jumbo=()=>hullParts??=parts(); // ook voor de landing op de baan
let shapes;
export function superjumbo(root,kit,item) {
  shapes??={ ...jumbo(),seated:LOOK.map(l=>sitting(l,true)),loose:LOOK.map(l=>sitting(l,false)) };
  const { group,mesh,batch,clouds,sign }=kit;
  mood(root,{ sky:1.55,key:2.9,rim:2.5,keyColor:'#fff0d2',rimColor:'#bfe2ff',groundColor:'#6f93cf',from:[-5,9,8] });
  const float=group(root), plane=group(float); plane.scale.setScalar(M); plane.position.set(0,0,0);
  const inner=group(plane,-36.5,-3,0), paint=matte(), cover=matte({ transparent:true });
  mesh(inner,shapes.shell,paint); const rooms=mesh(inner,shapes.cabin,paint), lid=mesh(inner,shapes.lid,cover); lid.renderOrder=2;
  float.rotation.set(.0,.7,.035,'YXZ');
  if (item.signs) for (const [m,x,y,s] of [['+',63.6,8.2,2.5],['×',67.2,12.9,1.9]]) sign(inner,'#7fb2ef',m,x,y,.62,s,.1);
  const kinds=LOOK.length, crowd=shapes.seated.map(g=>batch(inner,g,paint,440)), outside=shapes.loose.map(g=>batch(inner,g,paint,170));
  const drift=clouds(root,'#e9f3ff',[[-3.4,2.9,-6,1.05],[-1.2,-3.5,-4,1.25],[4.6,3.3,-6,.75]]);
  // Iedereen verdeelt zich over beide dekken: weinig mensen zitten ruim, veel mensen zitten krap.
  function seats(n) {
    const inside=Math.min(n,FULL), out=[]; if (!inside) return out;
    const up=inside<3?0:Math.round(inside*.37), space=Math.sqrt(1400/inside);
    for (const [count,y,half,most] of [[inside-up,MAIN,2.86,13],[up,UPPER,2.55,10.4]]) {
      if (!count) continue;
      const abreast=Math.max(1,Math.round(most/space**.9)), rows=Math.ceil(count/abreast), pitch=Math.min(3.4,(X1-X0-2.6)/rows), start=(X0+X1)/2-pitch*(rows-1)/2;
      for (let i=0; i<count; i++) { const r=Math.floor(i/abreast), q=i%abreast, u=abreast===1?.75:1-q/(abreast-1)*2, aisle=abreast>5?Math.sign(u)*(Math.abs(u)>.42?.16:-.12):0; out.push([start+r*pitch,y,Math.max(-half,Math.min(half,u*(half-.16)+aisle))]); }
    }
    return out;
  }
  // Wie er niet meer in past, zoekt een plek op de vleugels.
  const spare=[]; for (let k=0; spare.length<1000; k++) { const z=5.2+(k%46)*.72, w=onWing(z), lane=Math.floor(k/92), x=w[1]+1.6+lane*1.05; if (lane>16) break; if (x<w[2]-2.2) spare.push([x,w[3]+.28+.55*(1-lane/17)*(1-z/60),k%92<46?z:-z]); }
  let want=0, shown=-1, open=0, load=0, first=true;
  const heavy=n=>n/(n+2600);
  const tall=innerWidth<860;
  return {
    height:6.6,width:tall?8.7:9.5,dir:[-.6,2.6,10],look:[.5,.2,0],halo:'#9fd4ff',
    set(n) {
      want=n; if (n===shown) return; shown=n;
      const list=seats(n), more=Math.max(0,Math.min(spare.length,Math.round(1000*Math.max(0,n-FULL)/(Math.max(0,n-FULL)+2200))));
      crowd.forEach((b,k)=>b.update(Math.ceil((list.length-k)/kinds),(o,j)=>{ const i=j*kinds+k; o.position.set(...list[i]); o.rotation.y=(rnd(i+3)-.5)*.3; o.scale.setScalar(.94+.14*rnd(i*7)); }));
      outside.forEach((b,k)=>b.update(Math.ceil((more-k)/kinds),(o,j)=>{ const i=j*kinds+k; o.position.set(...spare[i]); o.position.y-=.3; o.rotation.y=(rnd(i+3)-.5)*1.4; o.scale.setScalar(1.1); }));
    },
    update(t,dt) {
      const k=first?1:glide(dt,6); first=false; open+=((want?1:0)-open)*k; load+=(heavy(want)-load)*k;
      cover.opacity=1-smooth(0,.8,open); lid.visible=cover.opacity>.01; rooms.visible=open>.004; cover.depthWrite=open<.05; lid.position.y=5*open; lid.position.z=4*open;
      float.position.y=.07*Math.sin(t*.7)-.35*load; float.rotation.x=.012*Math.sin(t*.5); float.rotation.z=.035+.012*Math.sin(t*.6);
      drift(t);
    },
  };
}
