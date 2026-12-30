// De eerste magnetron, zo hoog als een mens, op een wip. Aan de andere kant ligt je gok in kilo's: zakken maïs van 50, 10 en 1 kilo.
// Popcorn was een van de eerste dingen die ermee gemaakt werden. Elke gok brengt de wip in balans, dus hij verraadt niets.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { framing } from './diorama.js';
import { glide, tamed } from './flow.js';
import { mood } from './growth.js';
import { farGlow } from './backdrop.js';
import { tau } from './kit.js';

const PIVOT=.98, LEFT=-3.0, OPEN=.2;      // 1 eenheid = 40 centimeter
let shapes;

// Glad metaal weerkaatst een lichte studio.
function metal() {
  const m=matte({roughness:.5}), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base(sh); if (!sh.fragmentShader.includes('vGloss')) return;
    sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec3 rv=reflect(-normalize(vViewPosition),normalize(vNormal)); float lamp=smoothstep(.12,.3,rv.y)*smoothstep(.75,.5,rv.y)*smoothstep(-.9,-.2,rv.x+rv.y*.4)*(1.-.8*smoothstep(.02,.0,abs(rv.x-.05)));
      vec3 room=mix(vec3(.05,.08,.14),vec3(.42,.52,.62),smoothstep(-.5,.7,rv.y))+vec3(1.,.97,.9)*lamp*.75; totalEmissiveRadiance+=room*diffuseColor.rgb*smoothstep(.35,1.,vGloss)*.85;`); };
  m.customProgramCacheKey=()=>'staal'; return m;
}
const machine=()=>bake((g,{ box,disc,ball,rod,ring,curve,group })=>{
  const steel='#b9c5cd', light='#dfe7ea', dark='#39434e', ink='#161c24', copper='#c9743c', S=(m,k=.72)=>shine(m,k), W=1.62, D=1.5;
  for (const s of [-1,1]) for (const z of [-.5,.5]) S(disc(g,dark,s*.6,.07,z,.1,.14),.4);
  box(g,ink,0,.24,0,W-.1,.24,D-.1,.03);
  S(box(g,steel,0,1.36,0,W,2.02,D,.09)); S(box(g,steel,0,4.14,0,W,.98,D,.13));
  // Rond de oven: zijwanden en achterwand, met een donkere holte ertussen.
  for (const s of [-1,1]) S(box(g,steel,s*.7,3.02,0,.22,1.38,D,.05)); S(box(g,steel,0,3.02,-.62,W-.1,1.38,.26,.03));
  box(g,'#6d5230',0,3.02,-.44,1.3,1.32,.06,.01); for (const y of [2.4,3.64]) box(g,'#8a6a3c',0,y,.0,1.3,.05,1.2,.01);
  for (const s of [-1,1]) box(g,'#d99a3e',s*.575,3.02,-.02,.03,1.3,1.4,.01);
  // Ovendeur: chromen lijst om een ruit, met een stevige hendel.
  const door=(y,w,h,r,z,color,k)=>S(box(g,color,0,y,z,w,h,.07,r),k);
  for (const s of [-1,1]) { S(box(g,light,s*.62,3.02,.77,.2,1.36,.12,.05),.95); S(box(g,light,0,3.02+s*.6,.77,1.42,.2,.12,.05),.95); }
  for (const s of [-1,1]) { box(g,ink,s*.515,3.02,.8,.03,1.03,.09,.01); box(g,ink,0,3.02+s*.505,.8,1.05,.03,.09,.01); }
  S(rod(g,light,[.64,2.62,.98],[.64,3.42,.98],.045),1); for (const y of [2.68,3.36]) S(rod(g,steel,[.64,y,.8],[.64,y,.98],.035),.9);
  for (const y of [2.6,3.44]) S(box(g,steel,-.74,y,.8,.1,.2,.1,.03),.8);
  // Bedieningspaneel: twee grote draaiknoppen, een schakelaar en een lampje.
  S(box(g,dark,0,4.12,.75,1.34,.6,.05,.05),.35);
  for (const x of [-.4,.14]) { const k=group(g,x,4.12,.8); k.rotation.x=Math.PI/2; S(disc(k,light,0,0,0,.2,.05),1); disc(k,ink,0,.05,0,.145,.12); S(box(k,light,0,.115,-.05,.03,.02,.16,.006),.8); for (let i=0; i<9; i++) { const a=(i/8-.5)*4.4; box(g,'#e8e2d0',x+Math.sin(a)*.245,4.12+Math.cos(a)*.245,.785,.018,.018,.01,.003); } }
  S(ball(g,'#ff4a36',.5,4.24,.8,.055,.055,.04),.9); S(rod(g,light,[.5,4.02,.78],[.5,3.94,.92],.022),1); S(disc(g,light,.5,4.02,.78,.055,.04),.9).rotation.x=Math.PI/2;
  // Rooster onderin, klinknagels, dakje.
  S(box(g,dark,0,1.32,.745,1.3,1.5,.03,.05),.3); for (let i=0; i<11; i++) { const l=S(box(g,light,0,.7+i*.125,.775,1.16,.075,.05,.015),.7); l.rotation.x=.5; }
  for (const s of [-1,1]) for (const y of [.5,2.22,3.78,4.46]) S(ball(g,light,s*.72,y,.755,.03,.03,.02),1);
  S(box(g,light,0,4.66,0,W-.3,.08,D-.3,.03),.6); for (let i=0; i<7; i++) box(g,ink,-.48+i*.16,4.71,0,.07,.02,.9,.005);
  // Waterleidingen: dit apparaat moest met water gekoeld worden.
  for (const [z,y] of [[-.3,3.9],[.08,3.55]]) { S(curve(g,copper,[[.8,y,z],[.94,y,z],[.98,y-.08,z],[.98,2,z],[.98,.55,z],[.96,.45,z],[.8,.45,z]],.05),.9); for (const h of [1.2,2.7]) S(box(g,steel,.93,h,z,.14,.07,.2,.02),.7); }
  const v=group(g,1.07,2.05,.08); v.rotation.z=Math.PI/2; S(ring(v,'#c8332b',0,0,0,.14,.025),.6).rotation.x=Math.PI/2; for (const a of [0,Math.PI/2]) S(box(v,'#c8332b',0,0,0,.26,.02,.03,.005),.5).rotation.y=a;
  for (let i=0; i<6; i++) box(g,ink,.815,3.9+i*.09,-.35+.0*i,.01,.04,.5,.004);
});
const weave=(x,y,z)=>.006*Math.sin(x*62)*Math.sin(z*62)+(noise(x*5,y*7,z*5)-.5)*.06;
function sacks() {
  const jute='#c9a06a', big=new Clay(jute,.1), mid=new Clay(jute,.05), small=new Clay('#efe6d2',.03);
  // 50 kilo: een plat liggende zak met puntige hoeken en twee blauwe banen.
  big.ball([0,.25,0],[.98,.27,.56]).ball([.5,.25,0],[.46,.25,.54],{both:true}).slab([0,.23,0],[1.86,.22,.98],.1,{k:.12});
  for (const z of [-1,1]) big.limb([.88,.2,z*.44],[1.03,.23,z*.55],.09,.035,{both:true,k:.06});
  big.paint([0,.3,-.14],[1.2,.5,.045],'#2f5f9e',{soft:.15,power:.85}).paint([0,.3,.14],[1.2,.5,.045],'#2f5f9e',{soft:.15,power:.85}).rough((x,y,z)=>weave(x,y,z)-.02*Math.exp(-((Math.abs(x)-.93)**2)/.001));
  // 10 kilo: een open zak met een omgerolde rand, vol korrels.
  mid.ball([0,.26,0],[.32,.28,.3]).ball([0,.1,0],[.31,.13,.3]).limb([0,.3,0],[0,.52,0],.27,.24);
  for (let i=0; i<14; i++) { const a=i/14*tau, b=(i+1)/14*tau, q=a=>[Math.sin(a)*.25,.55+.018*Math.sin(a*3),Math.cos(a)*.24]; mid.limb(q(a),q(b),.06,.06,{k:.02,c:'#d9b27c'}); }
  mid.ball([0,.62,0],[.2,.1,.19],{cut:true,k:.02}).rough(weave);
  // 1 kilo: een linnen zakje met een rood touwtje.
  small.ball([0,.12,0],[.145,.135,.12]).limb([0,.2,0],[0,.27,0],.07,.035).ball([0,.32,0],[.075,.05,.06]).rough((x,y,z)=>.008*Math.sin(Math.atan2(x,z)*9)*Math.max(0,y-.14)*8);
  const corn=[]; for (let i=0; i<62; i++) { const r=.2*Math.sqrt((i+.5)/62), a=i*2.4; corn.push([orb(Math.sin(a)*r,.655-1.1*r*r+.012*rnd(i),Math.cos(a)*r*.95,.03,.024,.036,[rnd(i)*2,rnd(i+5)*6,rnd(i+8)*2],7),['#ffc93a','#f7b01e','#ffdb6a'][i%3],{gloss:.45}]); }
  return { big:join([[big.build({cell:.052,box:[-1.15,-.05,-.72,1.15,.62,.72],shade:.6})]]), mid:join([[mid.build({cell:.034,box:[-.42,-.05,-.4,.42,.72,.4],shade:.6})],[orb(0,.54,0,.225,.105,.215),'#e8a020'],...corn]), small:join([[small.build({cell:.022,box:[-.19,-.03,-.17,.19,.4,.17],shade:.6})],[new THREE.TorusGeometry(.045,.013,6,14).rotateX(Math.PI/2).translate(0,.262,0),'#c8332b']]) };
}
// Een gepofte korrel: een paar witte wolkjes met een bruin velletje.
const popped=()=>join([[orb(0,0,0,.05,.045,.05,undefined,8),'#fff6dd'],[orb(.045,.02,.01,.04,.036,.038,undefined,8),'#fffbef'],[orb(-.035,.03,.02,.042,.038,.036,undefined,8),'#fff3cf'],[orb(0,.04,-.035,.038,.035,.036,undefined,8),'#ffe9b4'],[orb(.0,-.035,.025,.022,.016,.02,undefined,6),'#c98a34']]);
const seesaw=()=>bake((g,{ box,disc,ring })=>{ // de voet: een half boomblok
  const log=shine(disc(g,'#7a4a28',0,PIVOT*.5-.06,0,.62,1.7,.62,28),.1); log.rotation.x=Math.PI/2; log.scale.y=1;
  for (const z of [-.86,.86]) for (const [r,c] of [[.56,'#e0b27a'],[.4,'#cf9c62'],[.38,'#e0b27a'],[.22,'#cf9c62'],[.2,'#e0b27a']]) { const d=disc(g,c,0,PIVOT*.5-.06,z+Math.sign(z)*(.6-r)*.02,r,.02,r,26); d.rotation.x=Math.PI/2; }
  for (const s of [-1,1]) { const w=box(g,'#8d5a31',s*.72,.13,0,.34,.24,1.5,.04); w.rotation.z=s*-.5; }
});
function tiles() {
  const c=document.createElement('canvas'); c.width=c.height=512; const x=c.getContext('2d'), k=32;
  for (let i=0; i<16; i++) for (let j=0; j<16; j++) { const v=(i+j)%2, q=.94+.08*rnd(i*17+j); x.fillStyle=v?`rgb(${214*q},${222*q},${222*q})`:`rgb(${52*q},${112*q},${150*q})`; x.fillRect(i*k,j*k,k,k); x.fillStyle='#ffffff18'; x.fillRect(i*k+1,j*k+1,k-2,2); x.fillStyle='#0b1f3055'; x.fillRect(i*k,j*k,k,1); x.fillRect(i*k,j*k,1,k); }
  const m=new THREE.CanvasTexture(c); m.colorSpace=THREE.SRGBColorSpace; m.wrapS=m.wrapT=THREE.RepeatWrapping; m.anisotropy=8; return m;
}
function floor() {
  const g=new THREE.CircleGeometry(15,72).rotateX(-Math.PI/2), p=g.attributes.position, u=g.attributes.uv; for (let i=0; i<p.count; i++) u.setXY(i,p.getX(i)/15.2,p.getZ(i)/15.2);
  const m=new THREE.MeshStandardMaterial({map:tiles(),roughness:.4,transparent:true}), wide={value:6};
  m.onBeforeCompile=sh=>{ sh.uniforms.wide=wide; sh.vertexShader='varying vec2 vG;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvG=position.xz;'); sh.fragmentShader='varying vec2 vG; uniform float wide;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat far=length(vG)/wide; diffuseColor.a*=1.-smoothstep(.45,1.,far);'); };
  return { g, m, wide };
}
/* Verdeelt de kilo's over zakken en stapelt ze netjes: grote zakken in lagen, kleine op de eerste vrije plek. */
function load(kilo) {
  const n=Math.floor(kilo/50), tens=Math.floor(kilo%50/10), ones=kilo%10, big=[], mid=[], small=[], X=1.12, Z=2.06, H=.45;
  let cols=1, rows=1; while (Math.ceil(n/(cols*rows))>2.4+cols*1.15) { if (cols>rows*2.2) rows++; else cols++; }
  const per=cols*rows, spot=i=>{ const l=Math.floor(i/per), k=i%per; return [(k%cols-(cols-1)/2)*X,l*H,((rows-1)/2-Math.floor(k/cols))*Z]; };
  for (let i=0; i<n; i++) { const [x,y,z]=spot(i); big.push([x+(rnd(i)-.5)*.09,y,z+(rnd(i+40)-.5)*.12,Math.PI/2+(rnd(i+80)-.5)*.14+(i%2)*Math.PI]); }
  const [x0,y0,z0]=spot(n);
  for (let i=0; i<tens; i++) mid.push([x0+(tens===1?0:(i%2-.5)*.66),y0,z0-(ones?.3:0)+(tens<3?0:(Math.floor(i/2)-.5)*.62),rnd(i)*6]);
  for (let i=0; i<ones; i++) { const w=Math.min(3,ones), r=Math.floor(i/3); small.push([x0+(i%3-(Math.min(w,ones-r*3)-1)/2)*.32,y0,z0+(tens?.5:0)+(r-(Math.ceil(ones/3)-1)/2)*(tens?.24:.3),(rnd(i+3)-.5)*.8]); }
  return { big, mid, small, half:Math.max(.62,cols*X/2+.04), deep:Math.max(1.05,rows*Z/2+.05), top:Math.max(n?Math.ceil(n/per)*H+.1:0,(tens||ones)?y0+(tens?.72:.4):0) };
}

export function oven(root,kit) {
  shapes??={ machine:machine(), ...sacks(), popped:popped(), log:seesaw(), floor:floor() };
  mood(root,{sky:1.3,key:2.8,rim:2.9,keyColor:'#fff2dc',rimColor:'#cfe6ff'});
  const { group,mesh,box,batch,rod }=kit, view={height:7.4,width:7.7,dir:[1.6,2.9,10],look:[0,0,0],halo:'#8fd6ff'}, glow=farGlow(root), skin=matte(), steel=metal();
  const all=group(root), frame=framing(all,view.dir,7.5,6.5), base=mesh(all,shapes.floor.g,shapes.floor.m,0,-.01,0); base.renderOrder=-2;
  mesh(all,shapes.log,skin); const under=blot(all,1,1,'#04142c',.55,.004);
  const plank=group(all,0,PIVOT,0), beam=box(plank,'#b9793f',0,.02,0,1,.17,.72,.02), grain=[-.2,.06,.24].map(z=>box(plank,'#8f5729',0,.108,z,1,.006,.018,.002)), plates=[0,1].map(()=>{ const g=group(plank); for (let i=0; i<5; i++) box(g,i%2?'#c98a4d':'#bd7c42',0,.155,(i-2)*.4,2,.09,.37,.02); return g; });
  const cab=group(plank,LEFT,.2,0); mesh(cab,shapes.machine,steel);
  // In de oven: warm licht, een schaal en ploppende popcorn.
  const lit=mesh(cab,new THREE.PlaneGeometry(1.24,1.22),new THREE.MeshBasicMaterial({color:'#ffb545'}),0,3.02,-.4); mesh(cab,new THREE.CylinderGeometry(.42,.27,.3,28,1,true),new THREE.MeshPhongMaterial({color:'#e8f7ff',transparent:true,opacity:.4,side:THREE.DoubleSide,shininess:120,depthWrite:false}),0,2.6,.2);
  const pops=batch(cab,shapes.popped,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,emissive:'#7a4a10',emissiveIntensity:.5}),70), pane=mesh(cab,new THREE.PlaneGeometry(1.03,1.0),new THREE.MeshPhongMaterial({color:'#fff0cf',transparent:true,opacity:.12,shininess:160,specular:'#ffffff',depthWrite:false}),0,3.02,.8); pane.renderOrder=3;
  const heap=group(plank), lots=[batch(heap,shapes.big,skin,320),batch(heap,shapes.mid,skin,6),batch(heap,shapes.small,skin,10)];
  let want=0, now=0, tilt=OPEN, speed=0, plan=load(0), shown='', half=1, reach=2;
  return {
    ...view,
    set(n) { want=Math.round(tamed(n,3000,15000)); plan=load(want); shown=''; if (!n) now=0; },
    update(t,dt) {
      glow();
      const total=plan.big.length+plan.mid.length+plan.small.length, k=glide(dt,6), down=total*1.12+4; now=Math.min(now,down); now+=(down-now)*glide(dt,4.5); if (down-now<.05) now=down;
      half+=(plan.half-half)*k; reach+=((1.75+plan.half)-reach)*k; const X=Math.max(3.0,reach), H=Math.max(1,half);
      // Zakken vallen één voor één op hun plek; wat er al ligt blijft liggen.
      if (shown!==now) { shown=now; let i=0; [plan.big,plan.mid,plan.small].forEach((l,q)=>{ const from=i; lots[q].update(l.length,(o,j)=>{ const [x,y,z,r]=l[j], f=Math.min(1,Math.max(0,(now-from-j)/(3+total*.1))); o.position.set(x,.2+y+(1-f)**2*2.2,z); o.rotation.y=r; o.scale.setScalar(Math.min(1,.2+f)); return '#ffffff'; }); i+=l.length; }); }
      // De wip veert na als er iets op komt.
      const goal=want?0:OPEN; if (dt) { speed+=((goal-tilt)*42-speed*7)*Math.min(dt,.03); tilt+=speed*Math.min(dt,.03); } else { tilt=goal; speed=0; }
      plank.rotation.z=tilt+(want?.006*Math.sin(t*.9):0);
      const a=LEFT-1.05, b=X+H; beam.scale.x=b-a; beam.position.x=(a+b)/2; grain.forEach(m=>{ m.scale.x=b-a-.02; m.position.x=(a+b)/2; });
      plates[0].position.x=LEFT; heap.position.x=X; plates[1].position.x=X; plates[1].scale.set(H,1,plan.deep);
      under.scale.set((b-a)/2*1.02,1,1.25+plan.deep*.25); under.position.x=(a+b)/2; shapes.floor.wide.value=Math.max(6.4,b*1.55);
      lit.material.color.setRGB(1,.56+.05*Math.sin(t*3.1),.14);
      pops.update(62,(o,i)=>{ if (i<46) { const r=.36*Math.sqrt((i%23+.5)/23), g=i*2.4; o.position.set(Math.sin(g)*r,2.62+(i<23?0:.1)+.08*rnd(i),.2+Math.cos(g)*r); } else { const q=(t*(.55+.3*rnd(i))+rnd(i+9))%1, s=(rnd(i+30)-.5)*.75; o.position.set(s*(.4+q),2.75+3.0*q*(1-q)*(.6+.5*rnd(i+4)),.2+(rnd(i+60)-.5)*.4); } o.rotation.set(i+t*(i<46?0:2),i*2,i*3); o.scale.setScalar(1.15); return '#ffffff'; });
      const c=Math.cos(plank.rotation.z), s=Math.sin(plank.rotation.z), top=PIVOT+c*4.95+s*(LEFT-1);
      frame([[a-.15,LEFT+1.3-(want?0:.6),0,top,-1.1,1.1],[X-H,b+.1,0,PIVOT+.35+plan.top-(want?0:.3)+(want?0:s*b),-plan.deep,plan.deep]]);
    },
  };
}
