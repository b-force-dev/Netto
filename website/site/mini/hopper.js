// Een eilandhopper tussen twee groene eilanden. Hoe langer de vlucht, hoe verder ze uit elkaar liggen en hoe langer hij erover doet.
import * as THREE from 'three';
import { noise } from '../clay.js';
import { bake, loft, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { sea } from './waves.js';

const WHITE='#fbfaf4', NAVY='#1d3a6b', RED='#e5483a', GREY='#aebccb', GLASS='#17304c';

/* Hoogdekker met twee zuigermotoren, een rechte vleugel boven op de romp en een vast onderstel. Neus naar +x. */
function islander() {
  const N=84, side=(x,y,w,h,q)=>Array.from({length:N},(_,i)=>{ const a=i/N*tau, c=Math.cos(a), s=Math.sin(a), k=(Math.abs(c)**q+Math.abs(s)**q)**(-1/q); return [x,y+c*k*h,s*k*w]; });
  const hull=loft([[-1.42,.2,.015,.05,2],[-1.36,.19,.035,.085,2],[-1.0,.13,.085,.15,2.6],[-.55,.05,.165,.215,3.2],[-.2,.01,.2,.24,3.6],[.62,.0,.2,.245,3.6],[.8,-.015,.196,.225,3.3],[.93,-.055,.182,.175,2.8],[1.1,-.085,.15,.13,2.4],[1.24,-.1,.1,.09,2.1],[1.32,-.105,.035,.035,2]]
    .map(r=>side(...r)),{color:(x,y)=>new THREE.Color(y<-.1-.02*x?NAVY:y<-.062-.02*x?RED:WHITE).toArray()});
  const foil=[[0,.0],[.04,.45],[.14,.9],[.32,1],[.6,.7],[1,.05]];
  const wing=(span,chord,thick,tint='#eef2f4')=>loft([-1,0,1].map(u=>{
    const z=u*span/2, c=chord, top=foil.map(([a,b])=>[c*(.35-a),b*thick*.62,z]), low=foil.slice(1,-1).reverse().map(([a,b])=>[c*(.35-a),-b*thick*.3,z]);
    return [...top,...low];
  }),{color:()=>new THREE.Color(tint).toArray()});
  return bake((g,{group,box,ball,disc,rod,plate})=>{
    // Ramen: een doorlopende rij per kant en een schuine voorruit.
    for (const s of [-1,1]) {
      for (let i=0; i<5; i++) shine(box(g,GLASS,-.36+i*.225,.085,s*.199,.165,.135,.014,.03),.9);
      const pane=shine(box(g,GLASS,.8,.075,s*.184,.13,.13,.018,.025),.9); pane.rotation.y=s*.16;
      box(g,GREY,.6,-.06,s*.2,.006,.3,.008);
      // Motorgondel met propellernaaf onder de vleugel.
      const m=group(g,.32,.215,s*.62);
      const pod=ball(m,WHITE,-.03,0,0,.34,.095,.09); pod.rotation.z=-.03;
      disc(m,NAVY,.25,0,0,.082,.07,.07,20).rotation.z=-Math.PI/2; shine(ball(m,RED,.315,0,0,.06,.036,.036));
      box(m,'#26344a',.285,-.03,0,.02,.03,.11,.008);
      // Poot met twee wielen achter elke motor.
      rod(g,GREY,[.17,.15,s*.62],[.12,-.36,s*.62],.026);
      for (const d of [-.05,.05]) { const w=disc(g,'#1c2430',.12,-.41,s*.62+d,.085,.05,.085,22); w.rotation.x=Math.PI/2; const h=disc(g,GREY,.12,-.41,s*.62+d*1.3,.035,.05,.035,14); h.rotation.x=Math.PI/2; }
    }
    const front=shine(box(g,GLASS,.945,.085,0,.02,.155,.3,.012),.9); front.rotation.z=1.02;
    box(g,WHITE,.945,.092,0,.03,.17,.014).rotation.z=1.02;
    rod(g,GREY,[.98,-.2,0],[1.03,-.38,0],.02); const w=disc(g,'#1c2430',1.03,-.42,0,.07,.05,.07,20); w.rotation.x=Math.PI/2;
    // Kielvlak met een ronde rugvin.
    plate(g,NAVY,[[-1.42,.2],[-1.5,.78],[-1.25,.8],[-1.02,.42],[-.62,.235]],.035,.012);
    plate(g,RED,[[-1.485,.665],[-1.5,.78],[-1.25,.8],[-1.165,.665]],.05,.01);
    box(g,WHITE,.1,.255,0,.5,.07,.3,.03);
  },[[hull,null,{gloss:.45}],[wing(3.1,.52,.075).translate(.13,.3,0),null,{gloss:.3}],[wing(1.15,.3,.045).translate(-1.24,.235,0),null,{gloss:.3}],
    ...[-1,1].flatMap(s=>[[wing(.2,.5,.07,RED).translate(.13,.3,s*1.65),null,{gloss:.3}],[wing(.05,.28,.04,NAVY).translate(-1.24,.235,s*.6),null]])]);
}

const TOP=.252; // bovenkant van de landingsbaan
/* Een laag eiland met akkers, een strandje en een landingsbaan langs de x-as. Alles wat omhoogsteekt staat buiten de spanwijdte, ook als het toestel omdraait. */
function island(seed, rx, rz) {
  const rings=58, sides=150, pos=[], clr=[], idx=[], c=new THREE.Color(), d=new THREE.Color();
  const shore=a=>.88+.2*(noise(Math.cos(a)*1.4+seed,Math.sin(a)*1.4+seed*2,3)-.4)+.08*(noise(Math.cos(a)*5+seed,Math.sin(a)*5,7)-.5);
  const height=(x,z)=>{
    const e=1-Math.hypot(x/rx,z/rz)/shore(Math.atan2(x/rx,z/rz)), flat=smooth(1.35,.85,Math.abs(z));
    const y=-.12+.34*smooth(-.08,.13,e)+.34*smooth(.12,.7,e)*Math.max(0,noise(x*1.1+seed,2,z*1.1)-.22);
    return y+(.235-y)*flat*smooth(.0,.12,e);
  };
  const FIELD=['#5fae4d','#74bd52','#4c9d4d','#8cc65a','#c9c65a','#69b356'];
  for (let i=0; i<=rings; i++) for (let j=0; j<sides; j++) {
    const a=j/sides*tau, q=(i/rings)**.8*1.12, s=shore(a), x=Math.sin(a)*q*s*rx, z=Math.cos(a)*q*s*rz, e=1-q;
    pos.push(x,height(x,z),z);
    const p=x*.8+z*.5+seed, k=z*.85-x*.45, cell=Math.floor(p/.5)*7+Math.floor(k/.6+.5*(Math.floor(p/.5)&1))*13;
    c.set(FIELD[Math.floor(rnd(cell+seed)*6)]);
    d.set('#f2e2b4'); c.lerp(d,smooth(.085,.05,e)); d.set('#7e8a86'); c.lerp(d,.75*smooth(.13,.09,e)*smooth(.05,.08,e)*smooth(.45,.6,noise(a*3+seed,1,1)));
    clr.push(c.r,c.g,c.b);
    if (i<rings) { const A=i*sides+j, B=i*sides+(j+1)%sides; idx.push(A,A+sides,B,B,A+sides,B+sides); }
  }
  const land=new THREE.BufferGeometry();
  land.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); land.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); land.setIndex(idx); land.computeVertexNormals();
  return bake((g,{group,box,plate,rod,disc})=>{
    // Verharde baan met middenstreep en drempels.
    box(g,'#d9cfae',0,TOP-.062,0,3.5,.12,1.12,.02);
    for (let i=0; i<9; i++) box(g,'#fffdf2',-1.12+i*.28,TOP-.003,0,.15,.004,.026);
    for (const q of [-1,1]) for (let i=0; i<6; i++) box(g,'#fffdf2',q*1.56,TOP-.003,(i-2.5)*.16,.22,.004,.06);
    // Huisjes van witte kalk met een leien dak.
    const house=(x,z,turn,w)=>{ const h=group(g,x,height(x,z)-.01,z); h.rotation.y=turn; h.scale.setScalar(1.2); box(h,'#fbf6ea',0,.07,0,w,.16,.15,.006);
      const roof=plate(h,'#5b6573',[[-.1,0],[0,.095],[.1,0]],w+.03,.004); roof.rotation.y=Math.PI/2; roof.position.y=.15;
      for (const s of [-1,1]) box(h,'#fbf6ea',s*(w/2-.03),.24,0,.035,.07,.05); for (let i=-1; i<2; i++) box(h,'#35506b',i*w*.28,.08,.077,.035,.05,.006); };
    if (seed<5) { house(-.62,1.58,.12,.32); house(-.08,1.66,-.06,.26); house(.3,-1.58,.1,.3); }
    else {
      house(-.5,1.58,.1,.32); house(.06,1.66,-.08,.26);
      const t=group(g,.35,height(.35,-1.58)-.02,-1.58); t.scale.setScalar(1.2); disc(t,'#fbf6ea',0,.34,0,.095,.68,.065,20); disc(t,RED,0,.36,0,.09,.14,.078,20); disc(t,NAVY,0,.69,0,.09,.03,.09,20); shine(disc(t,'#ffe28a',0,.755,0,.05,.1,.05,14)); disc(t,RED,0,.84,0,.07,.07,.005,20);
    }
    // Windzak naast de baan.
    const pole=group(g,.72,height(.72,1.5)-.01,1.5); rod(pole,'#f4f4ee',[0,0,0],[0,.4,0],.012);
    for (let i=0; i<4; i++) { const k=disc(pole,i%2?'#fff':'#f0702f',.035+i*.065,.37-.014*i,0,.042-.006*i,.066,.036-.006*i,12); k.rotation.z=-Math.PI/2-.2; }
  },[[land,null]]);
}

const LONG=2.4, WIDE=2.3, TURN=Math.atan2(.5,.84), DX=Math.cos(TURN), DZ=Math.sin(TURN);
const GROUND=.74, STOP=.7, ROLL=1; // schaal op de baan, stopplek voorbij het midden, lengte van de aanloop
const WHEELS=[[1.03,-.49,.025],[.12,-.495,.695]]; // laagste punt van neuswiel en hoofdwielen: x, y, halve breedte
let shapes;
export function hopper(root,kit) {
  shapes ??= { jet:islander(), west:island(2.3,LONG,WIDE), east:island(8.1,LONG,WIDE),
    blade:bake((g,{box})=>{ for (const s of [-1,1]) { const b=box(g,'#26344a',0,s*.135,0,.014,.25,.035,.006); b.rotation.y=s*.4; box(g,'#ffd45c',0,s*.25,0,.015,.03,.034,.005); } }) };
  const { group,mesh }=kit, all=group(root,0,-.8,0), swell=sea(all,{size:[60,44],at:[0,-5],deep:'#0b6285',clear:'#2fb7c6',shine:'#d6fbff',round:[9.5,9,-1.5]});
  all.children.at(-1).material.depthWrite=false; // de lichtkring schijnt zo zonder rand over het water
  const map=group(all), skin=matte({roughness:.8}), west=mesh(map,shapes.west,skin), east=mesh(map,shapes.east,skin);
  west.rotation.y=east.rotation.y=-TURN;
  const foam=[west,east].map(()=>blot(map,2.95,2.75,'#bff5f2',.6,.012));
  const plane=group(map); mesh(plane,shapes.jet,matte());
  const props=[-1,1].map(s=>mesh(plane,shapes.blade,matte(),.65,.215,s*.62));
  const disk=new THREE.MeshBasicMaterial({color:'#dff2ff',transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide});
  for (const s of [-1,1]) mesh(plane,new THREE.CircleGeometry(.27,32),disk,.655,.215,s*.62).rotation.y=Math.PI/2;
  const under=blot(map,.9,.9,'#06304a',.5,.03);
  let n=0, gap=1.2, p=.5, way=1, turned=0;
  // De eerste minuut klopt de vluchttijd echt; daarna loopt hij steeds langzamer op.
  const time=()=>Math.max(1,Math.min(n,60)+9*Math.log10(Math.max(1,n/60)));
  // Rustig optrekken en uitrollen, daartussen een vaste snelheid.
  const Q=.12, ease=p=>(p<Q?p*p/2/Q:p>1-Q?1-Q-(1-p)**2/2/Q:p-Q/2)/(1-Q);
  return {
    height:7.2,width:8,dir:[0,5.4,10],look:[0,0,0],halo:'#8ff0ff',
    set(v,real) { if (!n!==!v||real) { p=.5; turned=0; } n=v; },
    update(t,dt) {
      swell(t);
      const goal=n?.1+2.8*Math.log10(1+n/3.6):1.2;
      gap+=(Math.min(13,goal)-gap)*glide(dt,5);
      const far=LONG*.96+gap/2, scale=3.8/(far*DX+LONG*.86);
      map.scale.setScalar(scale); map.position.set(-.4,0,-.1);
      west.position.set(-far*DX,0,-far*DZ); east.position.set(far*DX,0,far*DZ);
      foam[0].position.set(-far*DX,.012,-far*DZ); foam[1].position.set(far*DX,.012,far*DZ);
      if (n&&dt) {
        if (p<1) p=Math.min(1,p+dt/time());
        else { turned+=dt/1.4; if (turned>=1) { turned=0; p=0; way=-way; } }
      }
      // Afgelegde weg over de baan, het water en de volgende baan; de hoogte hangt alleen af van de afstand tot de banen.
      const whole=2*(far+STOP), gone=ease(p)*whole, climb=Math.min(far+STOP-ROLL,3.4), top=1.4+.13*gap;
      const up=x=>smooth(0,climb,Math.min(x,whole-x)-ROLL), lift=up(gone), s=way*(gone-whole/2);
      const big=GROUND+(1.36/scale**.75-GROUND)*lift, nose=Math.atan((up(gone+.02)-up(gone-.02))/.04*top)*.45, roll=.05*Math.sin(t*1.1)*lift;
      const low=Math.min(...WHEELS.map(([x,y,w])=>x*Math.sin(nose)+(y*Math.cos(roll)-w*Math.abs(Math.sin(roll)))*Math.cos(nose)));
      plane.position.set(s*DX,TOP+top*lift-low*big+.03*Math.sin(t*1.7)*lift,s*DZ);
      plane.rotation.set(roll,(way>0?-TURN:Math.PI-TURN)+(turned?Math.PI*smooth(0,1,turned)*(way>0?-1:1):0),nose,'YXZ');
      plane.scale.setScalar(big);
      under.position.set(plane.position.x,Math.abs(Math.abs(s)-far)<LONG*.8?TOP+.02:.03,plane.position.z); under.scale.set(1.25*big,1,.8*big); under.material.opacity=.5-.2*lift;
      props.forEach((b,i)=>{ b.rotation.x=t*31+i; });
    },
  };
}
