// De eerste mobiele telefoon staat te laden op een bureau aan het raam. Hoe hoger de gok, hoe langer dat duurt:
// de koffie wordt koud, de nacht valt, de boterham beschimmelt, de klimop komt binnen en ten slotte staat er een museumstuk in een ruïne.
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { join, orb, wire, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { glowTexture } from '../models.js';
import { mist } from '../daybreak.js';
import { smooth, follow } from './diorama.js';
import { lens, pan, dark, paint } from './viewpoint.js';

const tau=Math.PI*2, mix=(a,b,k)=>a+(b-a)*k, T=(...p)=>new THREE.Vector3(...p);

/* ---------- telefoon en oplader, in centimeters ---------- */
const SHELL='#efe5d0', EDGE='#d8cbb2', DARK='#2b2a33', GREY='#4a4954';
const SIDE=[[-3.9,.4],[-3.5,0],[3.3,0],[4.2,.7],[4.35,2.9],[3.7,4.3],[2.75,5.4],[2.6,7],[2.6,16.4],[3.0,17.8],[3.35,19],[3.3,21.1],[2.7,22],[-2.9,22],[-3.7,21.4],[-3.9,20.4]];
const phone=()=>bake((g,{ plate,box,disc,rod,ball,lathe,ring })=>{
  const s=(m,k=.35)=>shine(m,k);
  s(plate(g,SHELL,SIDE,4.3,.28)).rotation.y=-Math.PI/2;
  // Donkere naad en achterkant met accu.
  const back=s(plate(g,GREY,[[-4.6,1.4],[-4.2,1],[-1.6,1],[-1.6,20.4],[-4.2,20.4],[-4.6,20]],4.45,.26)); back.rotation.y=-Math.PI/2;
  box(g,DARK,0,10.6,-1.55,4.98,19.8,.16,.05);
  for (let i=0;i<9;i++) for (const x of [-1,1]) box(g,DARK,x*2.5,8.2+i*.62,-3.1,.06,.24,1.7,.02);
  // Luisterdeel, scherm en toetsen.
  s(box(g,EDGE,0,20,3.42,3.4,2.3,.3,.14)); for (let i=0;i<5;i++) box(g,DARK,0,19.25+i*.38,3.58,2.2-.36*Math.abs(i-2),.15,.05,.03);
  s(box(g,'#1c1118',0,16.2,2.98,3.7,1.5,.3,.12),1);
  box(g,DARK,0,10.4,2.86,3.95,10.3,.16,.12);
  for (let r=0;r<7;r++) for (let c=0;c<3;c++) {
    const low=r<3, m=s(box(g,low?'#8b8792':'#f7f0e2',(c-1)*1.26,6.1+r*1.44,3.02,1.02,low?.78:1.02,.34,.14),.5);
    m.position.z+=.02; box(g,low?SHELL:DARK,(c-1)*1.26,6.1+r*1.44,3.22,.34,.1,.03,.01);
  }
  for (let i=0;i<4;i++) box(g,DARK,0,1.7+i*.42,4.62-.03*i,1.5,.15,.05,.03);
  // Dikke rubberen antenne.
  lathe(g,GREY,[[0,22.1],[1.02,22.1],[1.06,22.9],[.94,23.1],[.92,23.7],[0,23.7]],28).position.set(1.15,0,-1.7);
  s(lathe(g,DARK,[[.84,23.6],[.82,25],[.7,33.4],[.62,34.1],[.36,34.6],[0,34.7]],28),.3).position.set(1.15,0,-1.7);
  for (let i=0;i<4;i++) ring(g,GREY,1.15,24+i*.42,-1.7,.83,.07).rotation.x=Math.PI/2;
});
const dock=()=>bake((g,{ plate,box,ball,curve,disc })=>{
  const s=(m,k=.3)=>shine(m,k);
  s(plate(g,'#393743',[[-7.2,.2],[7.6,.2],[7.6,1.5],[6.2,3.1],[5.5,3.2],[5.5,1.2],[-5.4,1.2],[-5.4,7.4],[-6.2,7.6],[-7.2,6.6]],9.6,.3)).rotation.y=-Math.PI/2;
  for (const x of [-1,1]) s(plate(g,'#454350',[[-7,.4],[7,.4],[6.2,2.7],[-1.8,4.6],[-6.6,6.6]],2.0,.24)).rotation.y=-Math.PI/2, g.children.at(-1).position.x=x*3.95;
  box(g,'#23222a',0,.1,0,9.2,.3,14,.1);
  s(box(g,'#23222a',0,1.45,6.95,4.6,.9,.2,.08)).rotation.x=-.86;
  curve(g,'#23222a',[[0,1,-7.3],[.4,.45,-9.4],[-3.2,.32,-11.2],[-7.4,.32,-9.2],[-11.5,.32,-10.4],[-16.5,.32,-7.6]],.32);
});

/* ---------- bureau en raam, in decimeters ---------- */
const PANE=[-7.2,5.6,1.3,9.0], WALL=-4.6; // raam: links, rechts, onder, boven
const desk=()=>bake((g,{ box,disc })=>{ const s=(m,k=.45)=>shine(m,k);
  for (let i=0;i<5;i++) s(box(g,['#8a5128','#935a2d','#84491f','#8f552a','#874d25'][i],0,-.22,-3.6+i*1.72,30,.44,1.70,.03),.5); s(box(g,'#6b3a1a',0,-.24,4.72,30,.50,.16,.05));
  box(g,'#5b3016',0,-2.2,4.3,29.4,3.4,.2,.04); for (const x of [-9,0,9]) { s(box(g,'#7b4520',x,-1.95,4.44,8.2,2.5,.16,.05)); s(disc(g,'#d8a94e',x,-1.95,4.66,.28,.3,.2,20),1).rotation.x=Math.PI/2; } });
function wall() { // baksteen achter het pleister; de bovenste stenen vallen later weg
  const list=[], [l,r,b,t]=PANE; for (let j=0;j<38;j++) for (let i=-15;i<=15;i++) { const x=(i+(j%2)*.5)*1.5, y=-3+j*.56; if (x>l-.9&&x<r+.9&&y>b-.5&&y<t+.5) continue; list.push([x,y,rnd(i*7+j*13)]); } return list.sort((p,q)=>q[1]+q[2]*5-p[1]-p[2]*5);
}
const plaster=()=>{ const [l,r,b,t]=PANE, s=new THREE.Shape([[-24,-4],[24,-4],[24,19],[-24,19]].map(p=>new THREE.Vector2(...p))); s.holes.push(new THREE.Path([[l,b],[r,b],[r,t],[l,t]].map(p=>new THREE.Vector2(...p)))); return new THREE.ExtrudeGeometry(s,{ depth:.5,bevelEnabled:false }).translate(0,0,WALL-.5); };
const frame_=()=>bake((g,{ box,disc })=>{ const [l,r,b,t]=PANE, w=r-l, h=t-b, x=(l+r)/2, y=(b+t)/2, c='#f3ead8', s=m=>shine(m,.4);
  for (const [q,k] of [[l,1],[r,-1]]) { s(box(g,c,q+k*.05,y,WALL+.05,.7,h+.7,.5,.06)); s(box(g,c,q+k*.55,y,WALL-.2,.36,h-.5,.34,.05)); } s(box(g,c,x,t,WALL+.05,w+.7,.7,.5,.06)); s(box(g,c,x,b-.05,WALL+.55,w+1.6,.32,1.7,.08)); s(box(g,c,x,b+.42,WALL-.2,w-.8,.42,.34,.05)); s(box(g,c,x,t-.5,WALL-.2,w-.8,.36,.34,.05));
  s(box(g,c,x,y,WALL-.18,.62,h-.6,.42,.05)); for (const k of [-1,1]) s(box(g,c,x+k*w*.25,y+1.6,WALL-.22,w*.5-.7,.2,.22,.03)); s(disc(g,'#d8a94e',x+.0,y-1.2,WALL+.14,.11,.5,.11,12)); });

/* ---------- kleine dingen ---------- */
const mug=()=>bake((g,{ lathe,curve })=>{ shine(lathe(g,'#efe2c6',[[0,.05],[.62,.05],[.70,.0],[.76,.06],[.80,.3],[.82,1.62],[.79,1.68],[.75,1.62],[.72,.26],[0,.2]],40),.8); for (const [y,c] of [[.62,'#c9622a'],[.86,'#e19a35'],[1.10,'#7a3b20']]) shine(lathe(g,c,[[.812,y],[.826,y+.02],[.828,y+.17],[.818,y+.19]],40),.8); shine(curve(g,'#efe2c6',[[.78,1.34,0],[1.18,1.36,0],[1.36,1.0,0],[1.22,.58,0],[.78,.46,0]],.105),.8); });
const plate=()=>bake((g,{ lathe })=>{ shine(lathe(g,'#f5efe2',[[0,.08],[1.0,.08],[1.16,.12],[1.78,.30],[1.82,.27],[1.2,.03],[.9,0],[0,0]],52),.8); shine(lathe(g,'#c9622a',[[1.62,.262],[1.66,.279],[1.72,.296],[1.74,.300]],52),.7); });
/* Boterham: een halve driehoek met laagjes. over: hoeveel er nog ligt (1 = heel, .5 = hap eruit, .1 = korst). */
function sandwich(over) {
  const cut=(grow)=>{ const a=1.3+grow, s=new THREE.Shape(); s.moveTo(-a,-.62-grow); s.lineTo(a,-.62-grow); if (over>.9) s.lineTo(0,.74+grow); else { const n=over>.3?.30:.86, bites=over>.3?3:5; s.lineTo(mix(a,0,n*.35),mix(-.62,.74,n*.35)); let from=[mix(a,0,n*.35),mix(-.62,.74,n*.35)]; const to=over>.3?[-.42,.30]:[-a+.36,-.36]; for (let i=0;i<bites;i++) { const p=[mix(from[0],to[0],(i+1)/bites),mix(from[1],to[1],(i+1)/bites)-(i<bites-1?.0:0)], m=[mix(from[0],to[0],(i+.5)/bites)-.05,mix(from[1],to[1],(i+.5)/bites)-(over>.3?.42:.30)]; s.quadraticCurveTo(m[0],Math.max(-.5,m[1]),p[0],p[1]); } } s.closePath(); return s; };
  const layer=(y,h,c,grow,wave=0,gloss=0)=>{ const g=new THREE.ExtrudeGeometry(cut(grow),{ depth:h,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1,curveSegments:6 }).rotateX(-Math.PI/2).translate(0,y,0), P=g.attributes.position; if (wave) { for (let i=0;i<P.count;i++) P.setY(i,P.getY(i)+wave*Math.sin(P.getX(i)*9+P.getZ(i)*7)); g.computeVertexNormals(); } return [g,c,{ gloss }]; };
  return join([layer(0,.20,'#f0d3a0',-.05),layer(-.0,.19,'#b9743a',.0),layer(.26,.035,'#5fa53a',.09,.045,.2),layer(.33,.05,'#f3b52e',.05,0,.3),layer(.41,.05,'#e88a80',.03,.02,.3),layer(.49,.03,'#6fb545',.08,.04,.2),layer(.56,.20,'#f0d3a0',-.05),layer(.565,.19,'#b9743a',.0),[new THREE.ShapeGeometry(cut(-.06)).rotateX(-Math.PI/2).translate(0,.795,0),'#e2aa62']]);
}
const lamp=()=>{ const red='#c8372a'; return { arm:bake((g,{ disc,rod,ball })=>{ const s=(m,k=.8)=>shine(m,k); s(disc(g,red,0,.14,0,1.15,.28,1.05,40)); s(disc(g,'#d8b070',0,.36,0,.22,.2,.2,20),1); for (const z of [-.12,.12]) { s(rod(g,'#e6dcc4',[0,.4,z],[1.7,4.0,z],.07)); s(rod(g,'#e6dcc4',[1.7,4.0,z],[-.35,6.7,z],.07)); } s(ball(g,red,1.7,4.0,0,.22,.22,.26)); s(ball(g,red,-.35,6.7,0,.22,.22,.26)); }),
  head:bake((g,{ lathe })=>{ shine(lathe(g,red,[[.0,.9],[.34,.88],[.42,.55],[.5,.45],[1.12,-.55],[1.18,-.6],[1.10,-.55],[.46,.40],[0,.45]],40),.8); shine(lathe(g,'#fff3cf',[[.44,.36],[1.07,-.54],[1.05,-.55],[.40,.34]],40),.2); }) }; };
const pot=()=>bake((g,{ lathe })=>{ lathe(g,'#c26a3c',[[0,0],[.78,0],[1.06,1.35],[1.22,1.35],[1.25,1.72],[1.13,1.74],[1.08,1.5],[0,1.5]],40); lathe(g,'#3a2417',[[0,1.55],[1.08,1.52]],24); lathe(g,'#b05c33',[[0,-.0],[1.2,.02],[1.32,.2],[1.26,.2],[1.1,.06],[0,.05]],40); });
// Blad van lengte 1 langs +z, licht gevouwen om de nerf.
function leaf(kind) {
  const pos=[], col=[], idx=[], n=6, w=kind==='klimop'?[0,.36,.50,.34,.36,.16,0]:[0,.13,.21,.235,.20,.11,0];
  for (let i=0;i<=n;i++) for (const s of [-1,0,1]) { const u=i/n; pos.push(s*w[i],.09*Math.abs(s)*Math.sin(u*Math.PI)+.16*u*(1-u)-.20*u*u,u-(kind==='klimop'&&s&&i===2?.10:0)); const k=s?1:1.30; col.push(k*(.86+.2*u),k*(.86+.2*u),k*(.86+.2*u)); }
  for (let i=0;i<n;i++) for (const s of [0,1]) { const a=i*3+s, b=a+3; idx.push(a,b,a+1,a+1,b,b+1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return join([[g,null,{ gloss:kind==='klimop'?.35:.6 }]]);
}
// Klimop: ranken van buiten over de vensterbank, om de telefoon, langs lamp en kozijn.
const VINES=[
  [[-7.6,1.2,-5.4],[-6.4,1.75,-4.3],[-5.2,1.2,-3],[-4.2,0.1,-2.4],[-2.4,0.08,-1.2],[-1.6,0.08,0.9],[-0.2,0.1,1.9],[1.6,0.1,1.6],[2,0.5,0.3],[1.4,1.5,-0.6],[0.1,2,-0.75],[-0.9,2.6,-0.1],[-0.2,3.2,0.65],[0.75,3.5,0.1],[0.9,4.3,-0.35],[0.45,5,-0.1]],
  [[5.9,1.2,-5.3],[5,1.75,-4.2],[4.6,0.9,-3.4],[4,0.35,-2.6],[4.3,1.2,-2.3],[4.8,2.3,-2.4],[5.3,3.3,-2.4],[4.6,4.3,-2.3],[3.8,5.5,-2.3],[3.2,6.1,-2.1]],
  [[-7.5,1.4,-5],[-7.7,4,-4.2],[-7.3,5.04,-4.1],[-7.8,6.3,-4.2],[-6.6,9,-4.1],[-3.8,9.2,-4],[-1.2,8.8,-3.9],[1,9.3,-4],[3.2,9,-4],[5.5,9.1,-4.1]],
  [[5.8,1.4,-5],[6,3.6,-4.1],[5.6,4.61,-4.1],[6.1,5.9,-4.1],[5.7,8.7,-4.1],[8,9.7,-4.2]],
  [[-4.2,0.1,-2.2],[-5.4,0.1,0],[-4.6,0.1,2.2],[-2.6,0.1,3.5],[0.4,0.1,3.6],[3,0.1,3.9],[5.6,0.1,3],[7.4,0.1,3.6],[9.2,0.1,2]],
  [[-2.6,8.8,-3.9],[-2.8,7.6,-3.7],[-2.4,6.5,-3.7],[-2.9,5.4,-3.6]],[[2.6,9,-4],[2.9,7.5,-3.7],[2.5,6.2,-3.7]],[[-5.9,9,-4],[-5.6,7.2,-3.7],[-6,6.62,-3.6],[-5.5,5.47,-3.6]],
];
const web=()=>paint(256,256,(c,w)=>{ c.clearRect(0,0,w,w); c.strokeStyle='rgba(255,255,255,.9)'; const n=9, P=k=>[Math.cos(k/n*Math.PI/2),Math.sin(k/n*Math.PI/2)]; c.lineWidth=1.3; for (let k=0;k<=n;k++) { const [x,y]=P(k); c.beginPath(); c.moveTo(0,0); c.lineTo(x*w*(.86+.14*rnd(k)),y*w*(.86+.14*rnd(k))); c.stroke(); } c.lineWidth=.9; for (let r=24;r<w*.9;r+=15) { c.beginPath(); for (let k=0;k<=n;k++) { const [x,y]=P(k), q=r*(1+.05*rnd(k+r)); if (!k) c.moveTo(x*q,y*q); else { const [a,b]=P(k-.5); c.quadraticCurveTo(a*q*.90,b*q*.90,x*q,y*q); } } c.stroke(); } });

/* ---------- uren ---------- */
// Kleuren van de lucht door de dag: uur, boven, horizon, licht op het land, zonlicht, kracht van de zon.
const HOURS=[[0,'#081238','#1c2f6a','#26336a','#8fb0ff',.75],[4.6,'#0d1a48','#33457f','#303c70','#8fb0ff',.6],[6.2,'#3c5a9c','#f2a878','#8a7c92','#ffb37a',1.5],[8,'#5f9fdc','#f6dcae','#d8ceb0','#ffe0ae',3.6],[12,'#4d9ae6','#cfe8f6','#ffffff','#fff4dc',3.9],[15,'#5a9ede','#f0e2c0','#fff2d2','#ffe6b4',4.4],[17.5,'#6b8fc8','#ffc57c','#f2bf90','#ffbe72',5.0],[19.6,'#4a5298','#ff8a55','#b87888','#ff8a50',2.6],[21,'#1c2a68','#7a4f86','#4a4a80','#9a94e0',.7],[24,'#081238','#1c2f6a','#26336a','#8fb0ff',.75]].map(([h,...q])=>[h,...q.map(c=>typeof c==='string'?new THREE.Color(c):c)]);
const START=3, REST=16.4; // stekker erin om drie uur 's nachts; zonder gok, en na dagen, is het late middag


// Materiaal dat oud kan worden: stof op alles wat naar boven wijst, later mos, en pleister dat van de muur valt.
const age={ dust:{ value:0 },moss:{ value:0 },ruin:{ value:0 } };
// Ruis komt uit een klein plaatje; dat is veel sneller dan rekenen per beeldpunt.
let grain; const ruis=()=>grain??=(()=>{ const n=128, d=new Uint8Array(n*n*4), w=v=>Math.sin(v/n*tau)*3.2, q=v=>Math.cos(v/n*tau)*3.2; for (let y=0;y<n;y++) for (let x=0;x<n;x++) { const a=noise(w(x)+20,q(x)+w(y)+20,q(y)+20), b=noise(w(x)*3+50,q(x)*3+w(y)*3+50,q(y)*3+50); d.set([255*clamp((a*.65+b*.35-.5)*1.7+.5),255*b,0,255],(y*n+x)*4); } const t=new THREE.DataTexture(d,n,n); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.needsUpdate=true; return t; })();
function aged(options={},crumble=false,stuff='') {
  const m=matte(options), before=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{ before(sh,r); Object.assign(sh.uniforms,age,{ ruis:{ value:ruis() } });
    sh.vertexShader='varying vec3 oudP; varying float oudUp;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec4 oud=vec4(position,1.); vec3 oudN=normal;
      #ifdef USE_INSTANCING
        oud=instanceMatrix*oud; oudN=mat3(instanceMatrix)*oudN;
      #endif
      oudP=(modelMatrix*oud).xyz; oudUp=normalize(mat3(modelMatrix)*oudN).y;`);
    sh.fragmentShader='varying vec3 oudP; varying float oudUp; uniform float dust,moss,ruin; uniform sampler2D ruis;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      ${{ '':'',
        hout:`float langs=oudUp>.5?oudP.z:oudP.y*1.3+7., plank=floor((langs+4.45)/1.72), nerf=texture2D(ruis,vec2(oudP.x*.021+plank*.37,langs*.21+plank*.61)).r, fijn=texture2D(ruis,vec2(oudP.x*.09+plank*.23,langs*2.3)).g;
          diffuseColor.rgb*=.74+.30*smoothstep(.15,.85,.5+.5*sin(langs*15.+nerf*30.))*(.55+.45*fijn)+.30*fijn; diffuseColor.rgb*=1.-.30*smoothstep(.055,.0,abs(length(oudP.xz-vec2(-1.02,2.42))-.70))*step(.5,oudUp)*(.35+.65*fijn);`,
        brood:`float kruim=texture2D(ruis,oudP.xz*1.7+oudP.y*1.3).r, korrel=texture2D(ruis,oudP.xz*4.1+oudP.yy*3.).g; diffuseColor.rgb*=.80+.26*kruim+.16*korrel;` }[stuff]}
      ${crumble?'vec2 gat=texture2D(ruis,oudP.xy*.045).rg; if (ruin>.01&&oudP.y+gat.r*7.+gat.g*1.6>25.-ruin*24.) discard;':''}
      float up=smoothstep(.1,.85,oudUp), spot=texture2D(ruis,oudP.xz*.11+oudP.y*vec2(.13,.07)).r; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.41,.33),dust*(.16+.60*up)*(.72+.4*spot));
      float green=smoothstep(.0,.12,moss)*smoothstep(1.02-moss*.72,1.22-moss*.72,up*.62+spot*.62); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.045,.11,.025),vec3(.16,.26,.05),spot),green*.92);`);
  };
  m.customProgramCacheKey=()=>'oud'+crumble+stuff;
  return m;
}
function treeGeo() { const L=[], put=(a,b,r,d)=>{ L.push([wire([a,[(a[0]+b[0])/2+.3*(rnd(d+a[1])-.5),(a[1]+b[1])/2,(a[2]+b[2])/2],b],r,5,4),'#5b3d2a']); if (d>3) return; const n=d<1?4:3; for (let i=0;i<n;i++) { const q=i/n*tau+d*1.3+rnd(i+d*7+b[0])*.8, l=(3.3-d*.62)*(.8+.4*rnd(i*3+d+b[1])); put(b,[b[0]+Math.cos(q)*l*.72,b[1]+l*(.55+.3*rnd(i+d)),b[2]+Math.sin(q)*l*.5],r*.58,d+1.4); } }; put([0,-1,0],[.1,4.2,0],.42,0); return join(L); }
const crown=Array.from({ length:1300 },(_,i)=>{ const q=rnd(i)*tau, u=rnd(i*3+1)*2-1, r=Math.cbrt(rnd(i*7+2)), s=Math.sqrt(1-u*u); return [Math.cos(q)*s*r*4.3,8.4+u*r*3.3,Math.sin(q)*s*r*3.0,rnd(i*5)*tau,.7+.6*rnd(i*9),rnd(i*11)]; });
const tuftGeo=()=>{ const L=[]; for (let k=0;k<6;k++) L.push([new THREE.CircleGeometry(.36,5).scale(.60,1,1).rotateX(rnd(k*3)*3).rotateY(k*1.3).translate((rnd(k)-.5)*.7,(rnd(k+4)-.5)*.6,(rnd(k+8)-.5)*.7),[.72+.28*rnd(k*7),.72+.28*rnd(k*7),.72+.28*rnd(k*7)]]); return join(L); };
function land() { // tuin, heg en heuvels met een paar huizen
  const L=[], hill=(z,y,amp,c,f)=>{ const ridge=x=>y+amp*Math.sin(x*f+z)+amp*.5*Math.sin(x*f*2.3+z*2), s=new THREE.Shape(); s.moveTo(-70,-40); for (let x=-70;x<=70;x+=2.5) s.lineTo(x,y+amp*Math.sin(x*f+z)+amp*.5*Math.sin(x*f*2.3+z*2)); s.lineTo(70,-40); s.closePath(); const g=new THREE.ShapeGeometry(s).translate(0,0,z), P=g.attributes.position, k=[], C=new THREE.Color(c); for (let i=0;i<P.count;i++) { const f=P.getY(i)<-20?.45:1.12; k.push(C.r*f,C.g*f,C.b*f); } g.setAttribute('color',new THREE.Float32BufferAttribute(k,3)); L.push([g,null]);
    for (let i=0;i<26;i++) { const x=-46+92*rnd(i*3+z), r=(.5+.9*rnd(i*7+z))*(-z/42), base=ridge(x)-.1*r, tall=1+.45*rnd(i*13+z); L.push([new THREE.PlaneGeometry(r*.16,r*1.1).translate(x,base+r*.4,z+.08),C.clone().multiplyScalar(.34).toArray()]); tree(x,base+r*(.75+.35*tall),z+.1,r,tall,C,i*17+z); } return ridge; };
  // Een kroon van losse plukjes: donker van onderen, licht van boven.
  const tree=(x,y,z,r,tall,C,seed)=>{ for (let k=0;k<30;k++) { const q=rnd(seed+k*2.3)*tau, d=Math.sqrt(k/30), a=Math.cos(q)*d, b=Math.sin(q)*d, v=.50+.30*(b*.5+.5)+.12*a+.20*rnd(seed+k*5.1); L.push([new THREE.CircleGeometry(r*(.30+.14*rnd(seed+k)),5).scale(1.15,.85,1).rotateZ(rnd(seed+k*7)*tau).translate(x+a*r*.95,y+b*r*.80*tall,z+.004*(30-k)),[C.r*v,C.g*v,C.b*v]]); } };
  // Akkers en heggen die met de heuvel meelopen.
  const field=(ridge,x0,x1,d0,d1,z,c,lean)=>{ const g=new THREE.PlaneGeometry(1,1,8,1), P=g.attributes.position; for (let i=0;i<P.count;i++) { const u=P.getX(i)+.5, low=P.getY(i)<0, x=mix(x0,x1,u)+(low?lean:0); P.setXYZ(i,x,ridge(x)-(low?d1:d0),z+.03); } L.push([g,c]); };
  const hedge=(ridge,x0,x1,d,z,c,r)=>{ const C=new THREE.Color(c); for (let x=x0,i=0;x<x1;x+=r*1.1,i++) for (let k=0;k<3;k++) { const v=.55+.5*rnd(i*3+k+z); L.push([new THREE.CircleGeometry(r*(.7+.5*rnd(i+k*5)),5).rotateZ(rnd(i*7+k)*tau).translate(x+(rnd(i+k)-.5)*r,ridge(x)-d+k*r*.35,z+.06-.004*k),[C.r*v,C.g*v,C.b*v]]); } };
  hill(-78,5.5,2.6,'#7f9ab0',.075); const far=hill(-62,2.2,2.2,'#7da072',.09), near=hill(-46,-1.2,1.4,'#6b9a52',.08);
  field(far,-30,-17,.9,4.2,-62,'#a3b06a',-4); field(far,-16,-6,.7,3.4,-62,'#8fae78',-1); field(far,3,13,.9,3.6,-62,'#b6ad66',2); field(far,14,30,.8,4.4,-62,'#8cab70',5); hedge(far,-17,-5,3.6,-62,'#6c8f5c',.42); hedge(far,2,18,3.9,-62,'#6c8f5c',.42);
  field(near,-6,4,.8,3.2,-46,'#84ad5c',1); field(near,5,18,.9,3.4,-46,'#a3ad57',3); hedge(near,-7,19,.75,-46,'#567f41',.34); hill(-30,-4.6,.5,'#5b9142',.12);
  for (const [x,z,s,y] of [[-15,-45.5,1.5,-1.6],[-9.4,-45.5,1.25,-1.4],[21,-61.5,1.6,2.6]]) { L.push([new THREE.BoxGeometry(3*s,2.2*s,1).translate(x,y+1.1*s,z),'#f0e3cc'],[new THREE.PlaneGeometry(.9*s,2.2*s).translate(x+1.06*s,y+1.1*s,z+.52),'#c7b49c'],[new THREE.PlaneGeometry(.5*s,1.0*s).translate(x+.15*s,y+.5*s,z+.54),'#7a4a30'],...[-.95,-.3].map(q=>[new THREE.PlaneGeometry(.42*s,.55*s).translate(x+q*s,y+1.45*s,z+.54),'#51606e']));  L.push([new THREE.CylinderGeometry(.01,1,1,4).rotateY(Math.PI/4).scale(2.5*s,1.5*s,.8).translate(x,y+2.95*s,z),'#b5553c']); L.push([new THREE.BoxGeometry(.35*s,1*s,.4).translate(x+.8*s,y+3.2*s,z),'#8c4636']); }
  return join(L);
}
const LIT=[[-16.42,.575,-44.9],[-15.45,.575,-44.9],[-10.59,.41,-44.9],[19.48,4.92,-60.9]];

let shapes;
export function brick(root,kit) {
  shapes??={ phone:phone(),dock:dock(),desk:desk(),plaster:plaster(),frame:frame_(),mug:mug(),plate:plate(),bread:[1,.5,.1].map(sandwich),lamp:lamp(),pot:pot(),leaf:leaf('plant'),ivy:leaf('klimop'),tree:treeGeo(),tuft:tuftGeo(),land:land(),bricks:wall(),web:web() };
  const S=shapes, { group,mesh }=kit, scene=root.parent; dark(root); scene.background=new THREE.Color('#5a7fb8');
  const hemi=new THREE.HemisphereLight('#c9dcff','#8a6a4a',1), sun=new THREE.DirectionalLight('#ffbe72',4), fill=new THREE.DirectionalLight('#ffe9cf',.9), bulb=new THREE.SpotLight('#ffcf8a',0,0,.80,.7,1.4);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0008; sun.shadow.normalBias=.03; sun.shadow.radius=4; sun.shadow.autoUpdate=false; Object.assign(sun.shadow.camera,{ left:-10,right:10,top:10,bottom:-7,near:2,far:52 }); sun.target.position.set(0,1.5,0); fill.position.set(-5,6,12); scene.add(hemi,sun,sun.target,fill,bulb,bulb.target);
  const skin=aged({ roughness:.62 }), cast=(m,c=true)=>{ m.castShadow=c; m.receiveShadow=true; return m; };

  // Buiten: lucht, heuvels, een boom die meegroeit.
  const air={ top:{ value:new THREE.Color() },low:{ value:new THREE.Color() },orb:{ value:new THREE.Vector3() },shine:{ value:new THREE.Color() },night:{ value:0 } };
  const sky=mesh(root,new THREE.PlaneGeometry(260,150),new THREE.ShaderMaterial({ uniforms:air,depthWrite:false,vertexShader:'varying vec2 p; void main(){ p=(modelMatrix*vec4(position,1.)).xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec2 p; uniform vec3 top,low,orb,shine; uniform float night; float h(vec2 q){ q=fract(q*vec2(123.34,456.21)); q+=dot(q,q+45.32); return fract(q.x*q.y); }
      void main(){ vec3 c=mix(low,top,smoothstep(2.,46.,p.y)); float d=length(p-orb.xy); c+=shine*(.55*exp(-d*.075)+.30*exp(-d*.25)); c=mix(c,mix(vec3(1.,.93,.72)*1.1,vec3(.95,.95,.88),night),smoothstep(3.0,2.75,d)*orb.z);
        vec2 g=p*.42,i=floor(g); c+=night*step(.80,h(i))*smoothstep(.12,.0,length(fract(g)-.5-(vec2(h(i+3.),h(i+7.))-.5)*.6))*.8; gl_FragColor=vec4(c+(h(gl_FragCoord.xy*.013)-.5)/255.,1.);
        #include <colorspace_fragment>
      }` }),0,20,-92); sky.renderOrder=-5;
  const outside=new THREE.MeshBasicMaterial({ vertexColors:true }), winter={ value:0 }; outside.onBeforeCompile=s=>{ s.uniforms.winter=winter; s.fragmentShader='uniform float winter;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=mix(vColor.rgb,vec3(.86,.91,1.),winter*.86);'); };
  mesh(root,S.land,outside); const trees=[[8.2,-7.5,-25,1.0],[-20,-7,-29,.8]].map(([x,y,z,s])=>{ const g=group(root,x,y,z); g.scale.setScalar(s); mesh(g,S.tree,outside); return { g,s }; });
  const leafy=new THREE.MeshBasicMaterial({ vertexColors:true,side:THREE.DoubleSide }), crowns=trees.map(({ g })=>{ const m=new THREE.InstancedMesh(S.tuft,leafy,crown.length), O=new THREE.Object3D(), c=new THREE.Color(); crown.forEach(([x,y,z,a,s,q],i)=>{ O.position.set(x,y,z); O.rotation.set(a,a*2,0); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i,O.matrix); m.setColorAt(i,c.setScalar(.34+.62*clamp((y-5+x*-.5)/7)+.34*q)); }); m.frustumCulled=false; g.add(m); return m; });
  const lit=LIT.map(p=>mesh(root,new THREE.PlaneGeometry(.55,.7),new THREE.MeshBasicMaterial({ color:'#ffc765',transparent:true }),...p));

  // Kamer. Onder het pleister zit baksteen, die in een ruïne bloot komt en van boven af verdwijnt.
  cast(mesh(root,S.desk,aged({ roughness:.62 },false,'hout'))); const skinWall=aged({ roughness:.95 },true), plastered=join([[S.plaster.clone(),'#c9ad80']]); cast(mesh(root,plastered,skinWall));
  const high=mesh(root,join([[new THREE.PlaneGeometry(48,14).translate(0,25.9,WALL),'#c9ad80']]),skinWall); high.visible=false; // voor een hoge smalle strook loopt de muur door
  const O=new THREE.Object3D(), bricks=new THREE.InstancedMesh(join([[new THREE.BoxGeometry(1.44,.50,.62),'#ffffff']]),skin,S.bricks.length); { const c=new THREE.Color(); S.bricks.forEach(([x,y,q],i)=>{ const k=S.bricks.length-1-i; O.position.set(x,y,WALL-.36+.05*(q-.5)); O.rotation.set(0,0,(q-.5)*.03); O.scale.setScalar(1); O.updateMatrix(); bricks.setMatrixAt(k,O.matrix); bricks.setColorAt(k,c.set('#9c4f35').lerp(new THREE.Color('#c98a5e'),q)); }); } bricks.frustumCulled=false; root.add(cast(bricks));
  const frame=cast(mesh(root,S.frame,skin)); const glass=mesh(root,new THREE.PlaneGeometry(PANE[1]-PANE[0],PANE[3]-PANE[2]),new THREE.MeshBasicMaterial({ color:'#dfeaff',transparent:true,opacity:.045,depthWrite:false }),(PANE[0]+PANE[1])/2,(PANE[2]+PANE[3])/2,WALL-.3);

  // Telefoon in de oplader, met een rood lampje dat pas groen wordt als hij vol is.
  const set=group(root,.15,0,.1), handset=group(set,0,1.35,-.6); set.scale.setScalar(.128); set.rotation.y=-.34; handset.rotation.x=-.1; const shell=aged({ roughness:.55 }); cast(mesh(handset,S.phone,shell)); cast(mesh(set,S.dock,shell));
  const red=new THREE.MeshBasicMaterial(), led=new THREE.MeshBasicMaterial(), screen=group(handset,0,16.2,3.15); for (let i=0;i<7;i++) mesh(screen,new THREE.BoxGeometry(.3,.12,.02),red,(i-3)*.46,0,0); mesh(set,new THREE.SphereGeometry(.32,14,10),led,3.5,2.25,6.75);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false })); glow.position.set(3.5,2.4,7.4); set.add(glow); blot(root,1.15,1.25,'#1c0c06',.55,.015).position.set(.15,.015,.2);

  // Koffie, boterham, lamp en plant.
  const cup=group(root,-2.65,0,1.25); cup.rotation.y=2.7; cast(mesh(cup,S.mug,skin)); const coffee=mesh(cup,new THREE.CircleGeometry(.715,32).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({ color:'#3a1a0b' })); coffee.receiveShadow=true;
  const steam=mist(root,Array.from({ length:16 },(_,i)=>({ from:[-2.65+(rnd(i)-.5)*.6,1.6,1.25+(rnd(i+5)-.5)*.5],go:[.35*(rnd(i*3)-.4),2.5+rnd(i*7),0],size:[.20,.85],pace:.17+.05*rnd(i),soft:.62 })),{ color:'#fff6ea',shade:'#cfc6d8',rise:.3 });
  const dish=group(root,3.0,0,1.55); cast(mesh(dish,S.plate,skin)); const food=group(dish,0,.11,0); food.rotation.y=.42; const loaf=aged({ roughness:.8 },false,'brood'), bread=S.bread.map(g=>cast(mesh(food,g,loaf))); const second=cast(mesh(food,S.bread[0],loaf,.25,0,-.95)); second.rotation.y=Math.PI+.25; second.visible=false;
  const mould=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.075,0),new THREE.MeshStandardMaterial({ roughness:1 }),230); { const c=new THREE.Color(); for (let i=0;i<230;i++) { const u=rnd(i*3), x=-1.05+1.35*u; O.position.set(x,.10+.72*rnd(i*5)*(i%3?1:.3),mix(.52,-.28+.5*(1-u)-.2,rnd(i*7))); O.scale.set(.7+rnd(i),.5+.6*rnd(i*9),.7+rnd(i*11)); O.rotation.set(rnd(i)*6,0,0); O.updateMatrix(); mould.setMatrixAt(i,O.matrix); mould.setColorAt(i,c.set(['#6f9a86','#e9efe6','#4f7f78','#a9c4a0'][i%4])); } } mould.frustumCulled=false; food.add(mould);
  const crumbs=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.05),new THREE.MeshStandardMaterial({ color:'#c98d4c' }),22); for (let i=0;i<22;i++) { const q=rnd(i)*tau, r=.3+1.2*rnd(i*3); O.position.set(Math.cos(q)*r,.13+.12*Math.max(0,r-.9),Math.sin(q)*r); O.rotation.set(q,q*2,0); O.scale.setScalar(.6+rnd(i*7)); O.updateMatrix(); crumbs.setMatrixAt(i,O.matrix); } dish.add(crumbs);
  const spots=[]; for (const [x,z,r] of [[-2.65,1.25,.95],[2.7,1.55,1.9],[3.9,-2.5,1.1],[-4.6,-2.5,1.5]]) spots.push(blot(root,r,r,'#1c0c06',.5,.015)), spots.at(-1).position.set(x,.015,z);
  const light=group(root,3.9,0,-2.5); light.scale.setScalar(.80); cast(mesh(light,S.lamp.arm,skin)); const shadeSkin=aged({ roughness:.5,side:THREE.DoubleSide }), head=group(light,-.35,6.7,0); head.rotation.set(.35,0,-.62); cast(mesh(head,S.lamp.head,shadeSkin)); const bulbMesh=mesh(head,new THREE.SphereGeometry(.30,16,12),new THREE.MeshBasicMaterial(),0,-.10,0), haze=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#ffb860',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false })); haze.position.set(0,-.4,0); haze.scale.setScalar(5); head.add(haze); bulb.position.set(3.35,4.9,-2.2); bulb.target.position.set(.4,.4,.5);
  const plant=group(root,-4.6,0,-2.5); cast(mesh(plant,S.pot,skin)); const green=matte({ roughness:.55,side:THREE.DoubleSide }), LEAVES=74, foliage=new THREE.InstancedMesh(S.leaf,green,LEAVES); foliage.frustumCulled=false; plant.add(cast(foliage)); { const c=new THREE.Color(); for (let i=0;i<LEAVES;i++) foliage.setColorAt(i,c.setHSL(.29+.05*rnd(i*3),.45+.2*rnd(i),.23+.13*rnd(i*7))); }
  const stalk=mesh(plant,join([[new THREE.CylinderGeometry(.05,.12,1,8).translate(0,.5,0),'#5f7a35']]),green); stalk.position.y=1.5;
  function grow(k) { // van een sprietje naar een oerwoud
    const high=mix(.75,5.6,k**1.2), c=Math.round(mix(4,LEAVES,k**1.5)), size=mix(.80,2.15,k**.7); stalk.scale.set(.7+k*.6,high,.7+k*.6); foliage.count=c;
    for (let i=0;i<c;i++) { const u=c<9?.55+.45*i/c:.10+.90*((i*.618)%1), a=(((i*.7548+.31)%1)*1.5-.75)*Math.PI, y=1.5+high*u, lean=mix(-.35,.85,1-u)+.5*(rnd(i)-.5), s=size*(.7+.5*rnd(i*5))*(1.15-.35*u); O.position.set(0,y,0); O.rotation.set(lean-.45,a,0,'YXZ'); O.scale.setScalar(s); const out=.12+k*1.5*rnd(i*9)*(1.1-u); O.position.set(Math.sin(a)*out,y,Math.cos(a)*out*.75); O.updateMatrix(); foliage.setMatrixAt(i,O.matrix); } O.rotation.order='XYZ'; foliage.instanceMatrix.needsUpdate=true;
  }
  // Klimop: alle ranken groeien tegelijk; elk blad heeft zijn eigen beurt.
  const runners=VINES.map(p=>{ const c=new THREE.CatmullRomCurve3(p.map(q=>T(...q))), g=new THREE.TubeGeometry(c,p.length*9,.055,5); const m=cast(mesh(root,g,new THREE.MeshStandardMaterial({ color:'#5d4a2a',roughness:.9 }))); m.frustumCulled=false; return { c,m,total:g.index.count,len:c.getLength() }; });
  const leaves=[]; runners.forEach(({ c,len },v)=>{ const n=Math.round(len*4.6); for (let i=0;i<n;i++) { const u=(i+.5)/n, p=c.getPointAt(u), d=c.getTangentAt(u); leaves.push({ u:u+.04,p,a:Math.atan2(d.x,d.z)+(i%2?1:-1)*(.8+.6*rnd(i+v)),tip:rnd(i*7+v),s:.42+.38*rnd(i*3+v),wall:p.z<-3.3&&p.y>1.8 }); } }); leaves.sort((a,b)=>a.u-b.u);
  const ivy=new THREE.InstancedMesh(S.ivy,green,leaves.length); ivy.frustumCulled=false; root.add(cast(ivy)); { const c=new THREE.Color(); leaves.forEach((_,i)=>ivy.setColorAt(i,c.setHSL(.27+.06*rnd(i*3),.42+.2*rnd(i),.20+.15*rnd(i*7)))); }
  const near=p=>Math.hypot(p.x-.15,p.z-.1)<(p.z>1.2?4.3:3.2)&&p.y<6.9;
  function climb(k,museum) { for (const { m,total } of runners) { m.visible=k>.01; m.geometry.setDrawRange(0,Math.floor(total*k/6)*6); } runners[0].m.visible=runners[4].m.visible=k>.01&&!museum; let c=0; for (const { u,p,a,tip,s,wall:flat } of leaves) { if (u>k*1.05) break; if (museum&&near(p)) continue; O.position.copy(p); O.rotation.set(flat?1.15+tip*.5:-.25-tip*.5,flat?(rnd(tip*99)-.5)*1.6:a,flat?a:0,'YXZ'); O.position.y+=.05; O.scale.setScalar(s*smooth(0,.10,k*1.05-u)*(1+.5*age.ruin.value)+.001); O.updateMatrix(); ivy.setMatrixAt(c++,O.matrix); } O.rotation.order='XYZ'; ivy.count=c; ivy.instanceMatrix.needsUpdate=true; }
  // Spinnenwebben, museumstolp en het bordje.
  const silk=new THREE.MeshBasicMaterial({ map:S.web,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false }), webs=[[[-6.75,8.6,-4.0],[1,-1],3.4,0],[[5.15,8.6,-4.0],[-1,-1],3.0,0],[[5.2,3.2,-2.5],[-1,1],2.5,0],[[3.4,.28,-2.3],[-1,1],1.7,.4]].map(([p,[sx,sy],s,r])=>{ const m=mesh(root,new THREE.PlaneGeometry(1,1).translate(.5,-.5,0),silk,...p); m.scale.set(sx*s,-sy*-s,1); if (sy>0) m.scale.y=-s; m.rotation.y=r; if (s===2.5) m.rotation.z=.80; m.renderOrder=4; return m; });
  const show=group(root,.15,0,.1), shellGlass=new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*p; }',fragmentShader:'varying vec3 n,v; void main(){ vec3 N=normalize(n); float f=1.-abs(dot(N,normalize(v))); float s=smoothstep(.10,.0,abs(N.x+.62))*.30+smoothstep(.05,.0,abs(N.x-.70))*.22; gl_FragColor=vec4(vec3(.90,.95,1.),.035+.55*pow(f,3.2)+s); }' }); show.scale.set(.86,1,.86); cast(mesh(show,bake((g,{ lathe })=>{ shine(lathe(g,'#4a2414',[[0,0],[2.95,0],[2.98,.12],[2.80,.22],[2.76,.38],[2.68,.42],[0,.42]],64),.7); shine(lathe(g,'#d9a94a',[[2.70,.40],[2.72,.48],[2.62,.50],[2.55,.42]],64),1); }),matte({ roughness:.5 })));
  const dome=mesh(show,new THREE.LatheGeometry([[2.62,.42],[2.62,4.6],[2.55,5.3],[2.30,6.0],[1.85,6.55],[1.2,6.92],[.5,7.08],[0,7.1]].map(p=>new THREE.Vector2(...p)),56),shellGlass); dome.renderOrder=5; mesh(show,new THREE.SphereGeometry(.24,20,14),dome.material,0,7.3,0).renderOrder=5;
  const label=paint(512,128,(c,w,h)=>{ const g=c.createLinearGradient(0,0,w,h); g.addColorStop(0,'#c99a3e'); g.addColorStop(.5,'#f0cd7a'); g.addColorStop(1,'#b98630'); c.fillStyle=g; c.fillRect(0,0,w,h); c.strokeStyle='#5a3812'; c.lineWidth=4; c.strokeRect(9,9,w-18,h-18); c.fillStyle='#43260a'; c.textAlign='center'; c.textBaseline='middle'; c.font='700 45px Georgia, serif'; c.letterSpacing='2px'; c.fillText('DO NOT UNPLUG',w/2+2,h/2+3); }); const tag=group(show,0,.36,3.40); tag.rotation.x=-.42; cast(mesh(tag,new THREE.BoxGeometry(2.5,.64,.08),new THREE.MeshStandardMaterial({ color:'#8c6424',roughness:.5 }))); mesh(tag,new THREE.PlaneGeometry(2.44,.60),new THREE.MeshStandardMaterial({ map:label,roughness:.45 }),0,0,.045);

  const shot=lens(scene,{ look:V(0,3,0),turn:.1,up:.16,w:7,h:7 },wide=>{ high.visible=wide<.35; }), goal={ look:V(),turn:.1,up:.16,w:7,h:7 }, walk=follow(5), A=new THREE.Color(), B=new THREE.Color(), dir=V();
  let want=0, real=false, first=true, seen='', hour=REST, party=0;
  function daylight(h) {
    let i=0; while (HOURS[i+1][0]<h) i++; const a=HOURS[i], b=HOURS[i+1], k=smooth(0,1,(h-a[0])/(b[0]-a[0])), day=h>5.6&&h<20.3, night=1-smooth(4.8,6.6,h)*smooth(21,19.4,h);
    air.top.value.copy(a[1]).lerp(b[1],k); air.low.value.copy(a[2]).lerp(b[2],k); A.copy(a[3]).lerp(b[3],k); outside.color.copy(A).multiplyScalar(1.05); sun.color.copy(a[4]).lerp(b[4],k); const u=clamp((h-6)/14); sun.intensity=mix(a[5],b[5],k)*(day?smooth(5.6,6.6,h)*smooth(20.3,19.3,h):.9*Math.max(smooth(20.3,21.3,h),smooth(5.6,4.6,h)));
    if (day) dir.set(mix(.95,-.80,u),.10+.62*Math.sin(u*Math.PI)**1.2,-1); else dir.set(-.50,.62,-1); const far=92; air.orb.value.set(dir.x*far*(day?.55:.42),dir.y*far*(day?.62:.55)+2,1); sun.position.copy(dir.normalize()).multiplyScalar(26).add(sun.target.position);
    air.night.value=night; air.shine.value.copy(sun.color).multiplyScalar(mix(.75,.35,night)); hemi.intensity=mix(1.25,.42,night); hemi.color.copy(air.low.value).lerp(B.set('#dfe9ff'),.5); fill.intensity=mix(1.75,.34,night); return night;
  }
  return {
    height:8,width:8,dir:[0,0,1],look:[0,0,0],halo:'#ffc98a',party:1.6,
    set(n,r) { want=n||0; if (r&&n&&!real) party=1.6; real=!!(r&&n); walk.set(want); },
    rest() { party=0; },
    update(t,dt) {
      if (first) for (const c of scene.children) if (c.isSprite) c.visible=false;
      const n=walk.step(dt), L=Math.log10(Math.max(1,n)), few=n<=72;
      // Tot drie dagen klopt het uur van de dag. De zon draait nooit sneller dan een dag in anderhalve seconde, dus het flitst niet.
      const aim=want&&few?(START+n)%24:want?REST+.4:REST, gap=((aim-hour)%24+36)%24-12; hour=first||!dt?aim:(hour+Math.sign(gap)*Math.min(Math.abs(gap),dt*16)+24)%24;
      const key=n.toFixed(2)+hour.toFixed(2);
      if (key!==seen) { seen=key; const night=daylight(hour), museum=L>4.55, ruin=smooth(5.0,6.35,L);
        age.dust.value=smooth(2.5,4.1,L)*(museum?.75:1); age.moss.value=smooth(4.7,6.2,L); age.ruin.value=ruin;
        const level=n<=0?1:clamp(1/(1+Math.max(0,n-1)/9),.10,.96)*(1-smooth(2.0,2.9,L)*.9); coffee.position.y=mix(.24,1.50,level); coffee.scale.setScalar(mix(.93,1,level)); coffee.visible=L<3; steam.uniforms.power.value=smooth(4.2,.6,n)*.9; steam.mesh.visible=n<4.2;
        const state=n<.6?0:n<4.5?1:2; bread.forEach((m,i)=>m.visible=i===state); crumbs.visible=n>=.6&&L<4.5; const rot=smooth(.75,2.4,L); mould.count=Math.round(230*rot); mould.visible=rot>0; const eaten=smooth(3.9,3.3,L); food.visible=eaten>.02; food.scale.setScalar(Math.max(.02,eaten));
        const on=night*(L<3.3?1:0); bulb.intensity=150*on; bulbMesh.material.color.setRGB(.55+2*on,.5+1.6*on,.42+.9*on); haze.material.opacity=.75*on; lit.forEach(m=>m.material.opacity=night);
        grow(smooth(.5,3.6,L)*(museum?.8:1)); climb(smooth(3.35,4.9,L)*.85+.15*ruin,museum); light.visible=L<4.55; silk.opacity=.62*smooth(2.65,3.5,L); webs.forEach((w,i)=>w.visible=silk.opacity>.01&&(i<2?ruin<.4:!museum)); show.visible=museum; set.position.y=museum?.42:0; cup.position.x=museum?-3.75:-2.65; dish.position.x=museum?4.9:2.7; spots[0].position.x=cup.position.x; spots[1].position.x=dish.position.x; spots[2].visible=!museum;
        frame.visible=glass.visible=ruin<.42; bricks.visible=ruin>.02; bricks.count=Math.round(S.bricks.length*(1-.62*ruin));
        const autumn=smooth(3.15,3.35,L)*smooth(3.65,3.55,L), snow=smooth(3.55,3.68,L)*smooth(3.95,3.85,L); winter.value=snow; leafy.color.set('#5f9a3c').lerp(B.set('#e0762a'),autumn).multiply(A).multiplyScalar(1.25); crowns.forEach(m=>{ m.count=Math.round(crown.length*(1-snow*.97)); }); trees.forEach(({ g,s },i)=>g.scale.setScalar(s*(1+.75*smooth(3.9,5.6,L)+.5*ruin)));
        sun.shadow.needsUpdate=true; }
      const old=smooth(4.4,4.7,L), ruin=age.ruin.value; if (!want) { goal.look.set(.15,2.35,.2); Object.assign(goal,{ turn:.10,up:.16,w:8.3,h:6.1 }); } else { goal.look.set(.15,2.35+old*.62+ruin*.85,.2); Object.assign(goal,{ turn:mix(.10,-.06,old),up:mix(.16,.14,old),w:8.3+old*1.0+ruin*1.6,h:6.3+old*2.5+ruin*1.5 }); if (show.visible) { goal.look.y=Math.max(goal.look.y,3.72); goal.h=Math.max(goal.h,9.6); } }
      pan(shot,goal,first||!dt?1:1-Math.exp(-dt*4)); first=false; party=dt?Math.max(0,party-dt):0;
      const beat=.5+.5*Math.sin(t*2.1); if (real) led.color.setRGB(.25,1.6,.45); else led.color.setRGB(1.5,.25+.25*beat,.10+.1*beat); glow.material.color.set(real?'#4dff7a':'#ff5a30'); glow.scale.setScalar(4+3*beat); red.color.setRGB(real?.3:1,real?1:.2+.16*beat,real?.4:.12);
      handset.rotation.z=party?.07*Math.sin(party*46)*smooth(0,.4,party)*smooth(1.6,1.4,party):0; steam.uniforms.time.value=t; coffee.rotation.y=t*.1;
    },
  };
}
