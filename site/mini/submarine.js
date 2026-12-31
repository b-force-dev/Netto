// Een klein onderzoeksduikbootje met een glazen koepel, een warme lamp en al zijn gerei. De neus wijst naar -x, de lengte is ruim vier.
import * as THREE from 'three';
import { place } from '../clay.js';
import { bake, shine } from '../craft.js';
import { tau } from './kit.js';

const YELLOW='#ffb21a', DEEP='#e8780c', CREAM='#fff1d6', DARK='#23303f', STEEL='#8b9bab', RUBBER='#161d28', RED='#d8452c';
export const DOME=[-1.18,.06,0], ROUND=.94;
export const LAMPS=[[-1.62,-.98,.44],[-1.62,-.98,-.44],[-.62,1.32,.0]];

const across=(g,x,y,z)=>g.rotateZ(Math.PI/2).translate(x,y,z); // draaias van y naar x
// Romp als draaivorm langs x: [x, straal].
const PROFILE=[[-.80,.90],[-.72,.95],[-.45,.985],[0,1.0],[.45,.985],[.9,.92],[1.35,.79],[1.75,.62],[2.08,.45],[2.3,.31]];
export const radius=x=>{ let i=1; while (i<PROFILE.length-1&&PROFILE[i][0]<x) i++; const [a,r]=PROFILE[i-1],[b,s]=PROFILE[i],k=(x-a)/(b-a); return r+(s-r)*Math.min(1,Math.max(0,k)); };

export function hull() {
  const extra=[], gloss=.62;
  // De huid in stroken: geel boven, crème buik, met donkere naden ertussen.
  const N=72, M=40, pos=[], col=[], nor=[], idx=[], c=new THREE.Color(), yellow=new THREE.Color(YELLOW), cream=new THREE.Color(CREAM), deep=new THREE.Color(DEEP), dark=new THREE.Color('#7a4310');
  const curve=new THREE.CatmullRomCurve3(PROFILE.map(([x,r])=>new THREE.Vector3(x,r,0))).getSpacedPoints(N), seams=[-.52,.18,.88,1.5];
  for (let i=0; i<=N; i++) for (let j=0; j<=M; j++) {
    const { x,y:r }=curve[i], a=j/M*tau, up=Math.cos(a), next=curve[Math.min(N,i+1)], prev=curve[Math.max(0,i-1)], slope=-(next.y-prev.y)/(next.x-prev.x), l=Math.hypot(1,slope);
    pos.push(x,r*up*.98,r*Math.sin(a)); nor.push(slope/l,up/l,Math.sin(a)/l);
    const line=-.36+.05*x, y=r*up; c.copy(y<line?cream:yellow); if (Math.abs(y-line)<.055) c.copy(deep);
    if (seams.some(s=>Math.abs(x-s)<.02)) c.lerp(dark,.55);
    c.multiplyScalar(.80+.20*Math.min(1,(up+1.1)*.8)); col.push(c.r,c.g,c.b);
    if (i<N&&j<M) { const p=i*(M+1)+j, q=p+M+1; idx.push(p,p+1,q,q,p+1,q+1); }
  }
  const skin=new THREE.BufferGeometry(); for (const [name,list] of [['position',pos],['normal',nor],['color',col]]) skin.setAttribute(name,new THREE.Float32BufferAttribute(list,3)); skin.setIndex(idx); extra.push([skin,null,{ gloss }]);
  // Zware ring om de koepel, met bouten.
  extra.push([across(new THREE.TorusGeometry(.915,.085,12,64).rotateX(Math.PI/2),-.79,.0,0),STEEL,{ gloss:.9 }],[across(new THREE.TorusGeometry(.93,.05,10,64).rotateX(Math.PI/2),-.66,0,0),DARK,{ gloss:.5 }]);
  for (let i=0; i<20; i++) { const a=(i+.5)/20*tau; extra.push([new THREE.SphereGeometry(.028,8,6).translate(-.875,Math.cos(a)*.925,Math.sin(a)*.925),'#dfe7ee',{ gloss:1 }]); }

  return bake((g,{ box,ball,disc,rod,curve,ring,group,plate })=>{
    const S=(m,k)=>shine(m,k);
    // Toren met luik, reling en mast.
    const sail=S(plate(g,YELLOW,[[-.42,0],[.95,0],[.78,.44],[-.22,.44]],.50,.07),.6); sail.position.set(0,.88,0);
    S(box(g,CREAM,.22,1.36,0,.98,.05,.52,.02),.5); S(disc(g,STEEL,.10,1.42,0,.25,.09,.25,32),.8); S(disc(g,DARK,.10,1.475,0,.20,.03,.17,32),.6); S(ring(g,'#dfe7ee',.10,1.52,0,.11,.018),1).rotation.x=Math.PI/2;
    for (const s of [-1,1]) { S(curve(g,'#e8eef2',[[-.32,1.38,s*.25],[-.32,1.60,s*.25],[-.1,1.63,s*.25],[.5,1.63,s*.25],[.70,1.60,s*.25],[.70,1.38,s*.25]],.018),1); S(rod(g,'#e8eef2',[.2,1.38,s*.25],[.2,1.63,s*.25],.014),1); }
    S(rod(g,STEEL,[.60,1.38,0],[.66,2.12,0],.028),.8); S(ball(g,RED,.66,2.15,0,.06),1); S(box(g,CREAM,.64,1.86,0,.26,.07,.05,.02),.5);
    // Vaste lamp boven op de toren.
    S(disc(g,DARK,-.50,1.30,0,.13,.2,.10,24),.6).rotation.z=Math.PI/2+.25; S(rod(g,STEEL,[-.36,1.05,0],[-.46,1.24,0],.035),.6);
    // Patrijspoorten: dikke ring; het licht zit in een eigen vorm.
    for (const s of [1]) for (const x of [.02,.58,1.10]) { const r=radius(x), a=.20, p=group(g,x,Math.sin(a)*r,s*Math.cos(a)*r*1.0); p.rotation.x=s*(-a); S(ring(p,STEEL,0,0,s*.012,.165,.038),.95); }
    // Drijvers langs de flanken, met steunen.
    for (const s of [-1,1]) {
      const z=s*1.10, pod=group(g,.42,-.66,z); S(ball(pod,CREAM,-.86,0,0,.26,.26,.26),.6); S(ball(pod,CREAM,.98,0,0,.34,.25,.25),.6);
      const tube=S(disc(pod,CREAM,.06,0,0,.262,1.84,.262,32),.6); tube.rotation.z=Math.PI/2; for (const x of [-.6,.0,.62]) { const b=S(disc(pod,x?DARK:DEEP,x,0,0,.272,x?.05:.30,.272,32),.5); b.rotation.z=Math.PI/2; }
      for (const x of [-.1,.9]) S(box(g,STEEL,x,-.55,s*.90,.12,.16,.34,.03),.6);
      // Glijders waarop hij kan staan.
      S(curve(g,DARK,[[-1.32,-1.10,s*.66],[-1.22,-1.27,s*.66],[-.9,-1.32,s*.66],[.4,-1.32,s*.66],[1.35,-1.32,s*.66],[1.52,-1.27,s*.66]],.055),.4); for (const x of [-.75,.95]) S(rod(g,STEEL,[x,-1.30,s*.66],[x*.92,-.78,s*.56],.04),.6);
      // Zijschroeven in een koker.
      const t=group(g,1.62,.18,s*.98); S(rod(g,STEEL,[1.5,.12,s*.58],[1.6,.16,s*.86],.06),.6); S(ring(t,YELLOW,0,0,0,.27,.055),.7).rotation.y=Math.PI/2; S(ring(t,DEEP,.09,0,0,.265,.05),.6).rotation.y=Math.PI/2; S(ball(t,DARK,.02,0,0,.12,.07,.07),.7); for (let i=0; i<3; i++) rod(t,STEEL,[0,0,0],[0,Math.cos(i/3*tau)*.26,Math.sin(i/3*tau)*.26],.016);
    }
    // Staart: vier vinnen en een grote koker om de schroef.
    for (const [a,l] of [[0,.86],[Math.PI,.72],[Math.PI/2,.82],[-Math.PI/2,.82]]) { const f=group(g,1.98,0,0); f.rotation.x=a; const p=S(plate(f,YELLOW,[[-.34,.28],[.34,.16],[.56,l],[.12,l]],.05,.025),.6); p.position.z=0; const q=S(plate(f,DEEP,[[.35,.24],[.47,.24],[.70,l-.04],[.585,l-.04]],.045,.015),.5); q.position.z=0; }
    const duct=S(disc(g,DARK,2.62,0,0,.54,.34,.50,40),.4); duct.geometry=new THREE.CylinderGeometry(.50,.54,.34,40,1,true); duct.rotation.z=Math.PI/2; S(ring(g,STEEL,2.45,0,0,.545,.035),.8).rotation.y=Math.PI/2; S(ring(g,STEEL,2.79,0,0,.50,.035),.8).rotation.y=Math.PI/2; S(ball(g,STEEL,2.42,0,0,.26,.19,.19),.7);
    // Rek voor de neus: lampen, mandje en een grijparm.
    S(rod(g,STEEL,[-1.42,-.98,.72],[-1.42,-.98,-.72],.045),.7); for (const s of [-1,1]) { S(rod(g,STEEL,[-1.42,-.98,s*.5],[-.72,-.88,s*.5],.04),.7); const l=group(g,-1.50,-.98,s*.44); l.rotation.z=.42; const can=S(disc(l,YELLOW,-.02,0,0,.155,.26,.19,28),.7); can.rotation.z=Math.PI/2; S(ring(l,'#dfe7ee',-.15,0,0,.185,.024),1).rotation.y=Math.PI/2; S(ball(l,DARK,.13,0,0,.08,.15,.15),.5); }
    for (const s of [0,1,2,3]) S(rod(g,'#c9d3db',[-1.95+s*.15,-1.28,-.26],[-1.95+s*.15,-1.28,.26],.014),.7); for (const s of [-1,1]) for (const y of [-1.28,-1.12]) S(rod(g,'#c9d3db',[-2.0,y,s*.26],[-1.3,y,s*.26],.016),.7); for (const y of [-1.28,-1.12]) S(rod(g,'#c9d3db',[-2.0,y,-.26],[-2.0,y,.26],.016),.7);
    // Armen: schouder, elleboog, pols en een open grijper.
    for (const s of [-1,1]) { const A=[-1.02,-.86,s*.86], B=s>0?[-1.50,-.58,s*1.02]:[-1.40,-.70,s*1.0], C=s>0?[-2.02,-.82,s*.86]:[-1.96,-.98,s*.80];
      S(ball(g,DARK,...A,.11),.6); S(rod(g,CREAM,A,B,.062),.6); S(ball(g,DARK,...B,.09),.6); S(rod(g,CREAM,B,C,.05),.6); S(ball(g,DARK,...C,.07),.6);
      for (const q of [-1,1]) S(curve(g,'#dfe7ee',[C,[C[0]-.13,C[1]+q*.09-.02,C[2]],[C[0]-.27,C[1]+q*.075-.05,C[2]],[C[0]-.33,C[1]+q*.012-.06,C[2]]],.022),1); }
    rod(g,RUBBER,[-.7,-.95,0],[1.2,-1.02,0],.10);
  },extra);
}

// Wat er door de koepel te zien is: warm verlichte wand, twee stoelen en een paneel met lampjes.
export function cabin() {
  return bake((g,{ box,ball,disc,ring,rod })=>{
    const back=disc(g,'#ffb657',-.80,.05,0,.86,.03,.86,40); back.rotation.z=Math.PI/2; const inner=disc(g,'#ffd795',-.825,.10,0,.52,.03,.52,40); inner.rotation.z=Math.PI/2; ring(g,'#b36a26',-.85,.10,0,.53,.03).rotation.y=Math.PI/2;
    for (const s of [-1,1]) { box(g,'#8c2f22',-.98,-.10,s*.32,.15,.72,.42,.07); box(g,'#a53a2a',-1.17,-.44,s*.32,.44,.14,.42,.06); box(g,'#7a271c',-.99,.36,s*.32,.13,.20,.28,.06); }
    box(g,'#5b3a26',-1.55,-.52,0,.26,.24,.98,.05).rotation.z=.5; for (let i=0; i<7; i++) ball(g,['#ffe9a8','#ff7a4a','#9ff2d8'][i%3],-1.53,-.375,-.39+i*.13,.028);
    rod(g,'#5b3a26',[-1.42,-.40,.32],[-1.36,-.12,.32],.018); ball(g,'#ffe9c0',-1.36,-.10,.32,.045); ball(g,'#fff3d0',-.95,.74,0,.09); for (const s of [-1,1]) for (let i=0; i<3; i++) box(g,'#d98a3c',-.835,-.32+i*.16,s*.70,.03,.10,.16,.015);
  });
}
// Verlichte ruitjes achter de patrijspoorten en de lampen zelf.
export function lit() {
  const L=[]; for (const s of [-1,1]) for (const x of [.02,.58,1.10]) { const r=radius(x), a=.20; L.push([place(new THREE.CircleGeometry(.16,28),x,Math.sin(a)*(r+.012),s*Math.cos(a)*(r+.012),1,1,1,[s>0?-a:Math.PI+a,0,0]),'#ffc873']); }
  for (const s of [-1,1]) L.push([new THREE.SphereGeometry(.16,24,12,0,tau,0,Math.PI/2).scale(1,.42,1).rotateZ(Math.PI/2+.42).translate(-1.63,-1.045,s*.44),'#fff4d2']);
  L.push([new THREE.SphereGeometry(.10,20,10,0,tau,0,Math.PI/2).scale(1,.5,1).rotateZ(Math.PI/2+.25).translate(-.60,1.275,0),'#fff4d2']);
  return L;
}
export function propeller() { return bake((g,{ ball,box })=>{ shine(ball(g,'#c98b3a',0,0,0,.13,.10,.10),.9); for (let i=0; i<4; i++) { const p=shine(box(g,'#d99a44',0,0,0,.035,.42,.17,.015),.9); p.geometry=p.geometry.clone().translate(0,.24,0).rotateY(.6); p.rotation.x=i/4*tau; } }); }
// Eenvoudige vorm die alleen de schaduw werpt.
export function shade() { const L=[[new THREE.SphereGeometry(1,16,10).scale(2.2,.98,.98).translate(.25,0,0)],[new THREE.BoxGeometry(1.1,.5,.5).translate(.25,1.1,0)],[new THREE.CylinderGeometry(.54,.54,.36,14).rotateZ(Math.PI/2).translate(2.62,0,0)]]; for (const z of [-1.1,1.1]) L.push([new THREE.CylinderGeometry(.26,.26,2.4,10).rotateZ(Math.PI/2).translate(.45,-.66,z)]); return L; }
