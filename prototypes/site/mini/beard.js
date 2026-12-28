// De langste hikaanval: een man die blijft hikken terwijl zijn baard elk jaar langer wordt.
// Om de tien jaar zit er een strik in de baard.
import * as THREE from 'three';
import { Clay, join, orb, place, wire, noise } from '../clay.js';
import { matte, blot } from '../studio.js';
import { bake, shine } from '../craft.js';
import { V } from '../worlds.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';

const FLOOR = -2.3, YEAR = .155, LONG = 92;

function sculptMan() {
  const skin='#e9a57c', knit='#e8a02c', trousers='#2f3f78', shoe='#5a2d23';
  const c = new Clay(knit, .12);
  c.ball([0,.42,0],[.9,.98,.72]).ball([0,-.28,.05],[.88,.5,.74])
    .limb([-.62,1.02,0],[.62,1.02,0],.33,.33)
    .limb([-.86,.98,0],[-1.22,.2,.3],.27,.23).limb([-1.22,.2,.3],[-.8,-.18,1.02],.23,.17,{k:.06})
    .limb([.86,.98,0],[1.42,.35,.28],.27,.23).limb([1.42,.35,.28],[1.42,.98,.86],.23,.17,{k:.06})
    .ball([-.76,-.2,1.13],[.19,.15,.2],{c:skin,k:.04,edge:.02}).ball([1.42,1.12,.98],[.2,.2,.19],{c:skin,k:.04,edge:.02})
    .limb([.4,-.5,.15],[.52,-.46,1.2],.36,.3,{both:true,c:trousers,k:.07,edge:.02})
    .limb([.52,-.46,1.2],[.56,FLOOR+.3,1.12],.29,.22,{both:true,c:trousers,k:.07,edge:.02})
    .ball([.57,FLOOR+.16,1.3],[.24,.19,.42],{both:true,c:shoe,k:.04,edge:.02})
    .limb([0,1.1,.02],[0,1.5,.08],.3,.28,{c:skin,k:.06,edge:.02})
    .limb([.13,1.2,.3],[.05,.75,.62],.05,.05,{both:true,c:'#fff3da',k:.05,edge:.02});
  const h = new Clay(skin, .1);
  h.ball([0,2.3,.08],[.84,.86,.8]).ball([0,1.86,.22],[.66,.5,.6]).ball([.42,1.98,.46],[.3,.27,.26],{both:true,c:'#f0a284',edge:.12})
    .ball([.86,2.16,0],[.14,.24,.17],{both:true,k:.06}).ball([0,2.1,.95],[.22,.21,.24],{c:'#ee9477',k:.06,edge:.08})
    .ball([.33,2.5,.66],[.25,.09,.14],{both:true,k:.09})
    .ball([0,1.77,.82],[.14,.13,.12],{cut:true,k:.05});
  const parts = [[c.build({cell:.06,box:[-1.6,FLOOR-.05,-.9,1.75,1.75,1.85],floor:FLOOR,shade:.7})],
    [h.build({cell:.048,box:[-1.1,1.2,-.85,1.1,3.25,1.3],shade:.55})],
    [orb(0,1.78,.73,.13,.12,.05),'#5b1f29']];
  for (const s of [-1,1]) {
    parts.push([orb(s*.31,2.3,.745,.165,.185,.12,undefined,18),'#ffffff',{gloss:.7}],
      [orb(s*.29,2.3,.85,.075,.09,.04,undefined,12),'#2a1c24',{gloss:.9}],
      [orb(s*.29+.03,2.34,.885,.022),[4,4,4]]);
  }
  for (const y of [.55,.15,-.22]) parts.push([orb(.02,y,.74-.04*Math.abs(y),.07,.07,.04),'#8c4a1c',{gloss:.4}]);
  return join(parts);
}

// Kapsel, wenkbrauwen en snor hebben de kleur van de baard.
function sculptHair() {
  const c = new Clay('#ffffff',.08);
  for (const s of [-1,1]) {
    c.ball([s*.76,2.42,-.12],[.2,.36,.42]).ball([s*.62,2.5,-.5],[.3,.36,.3]).ball([s*.8,2.12,-.3],[.17,.26,.3]);
    c.tube([[s*.15,2.7,.8],[s*.34,2.8,.74],[s*.56,2.72,.6]],[.05,.075,.035]);
  }
  c.ball([0,2.42,-.66],[.55,.42,.22]);
  c.rough((x,y,z)=>(noise(x*11,y*4,z*11)-.5)*.06);
  return join([[c.build({cell:.045,box:[-1.1,1.7,-1.05,1.1,3,1.1],shade:.6})]]);
}
function sculptWhiskers() {
  const c = new Clay('#ffffff',.09);
  c.tube([[.03,1.93,1.02],[.3,1.88,.96],[.52,1.74,.78],[.62,1.86,.68]],[.12,.14,.09,.03],{both:true})
    .tube([[.76,2.2,.18],[.68,1.86,.42],[.42,1.6,.62],[0,1.52,.74]],[.09,.17,.21,.24],{both:true});
  c.rough((x,y,z)=>(noise(x*13,y*5,z*13)-.5)*.06);
  return join([[c.build({cell:.045,box:[-1,1.15,-.05,1,2.4,1.3],shade:.6})]]);
}

// De weg van de baard: van de kin over de knieën, dan in lussen om de kruk. Later komt er een laag bovenop.
function route() {
  const list = [V(0,1.62,.74),V(0,1.2,1.0),V(0,.5,1.24),V(0,-.05,1.62),V(0,-.62,1.86),V(.02,-1.4,1.92),V(.06,FLOOR+.42,2.02),V(.3,FLOOR+.2,2.2)];
  for (let layer=0; layer<2; layer++) for (let i=2; i<72; i++) {
    const a=i/24*tau+.1, u=layer ? 1-i/72 : i/72;
    const r=2.42+.9*u, turn=layer*18.3+a;
    list.push(V(Math.sin(turn)*r,FLOOR+.2+layer*.36,Math.cos(turn)*r));
  }
  return new THREE.CatmullRomCurve3(list,false,'centripetal');
}
function makeBeard() {
  const path=route(), steps=1150, sides=12, total=Math.min(LONG,path.getLength());
  path.arcLengthDivisions=1600; path.updateArcLengths();
  const pos=[],nor=[],clr=[],mid=[],along=[],idx=[],frames=[];
  const T=V(),O=V(),B=V(),N=V();
  for (let i=0;i<=steps;i++) {
    const s=total*i/steps, u=Math.min(1,s/path.getLength()), p=path.getPointAt(u);
    path.getTangentAt(u,T);
    const k=Math.min(1,Math.max(0,(p.y-FLOOR-.3)/.9));
    O.set(0,1-k,k); O.addScaledVector(T,-O.dot(T)).normalize();
    B.crossVectors(T,O).normalize();
    const wide=s<3.4 ? .6-.2*s/3.4 : .4, thick=wide*(s<3.4?.5:.52);
    frames.push([p.clone(),O.clone(),B.clone(),T.clone(),thick]);
    for (let j=0;j<=sides*2;j++) {
      const a=j/(sides*2)*tau, groove=Math.abs(Math.sin(a*4+s*1.9+.5*Math.sin(s*2.7)));
      const r=.86+.17*Math.sqrt(groove), x=Math.cos(a)*wide*r, y=Math.sin(a)*thick*r;
      pos.push(p.x+B.x*x+O.x*y,p.y+B.y*x+O.y*y,p.z+B.z*x+O.z*y);
      N.set(0,0,0).addScaledVector(B,Math.cos(a)/wide-.9*Math.cos(a*4+s*1.9)*Math.sin(a)).addScaledVector(O,Math.sin(a)/thick).normalize();
      nor.push(N.x,N.y,N.z);
      const v=(.68+.36*Math.sqrt(groove))*(.96+.08*noise(j,s*3,2)); clr.push(v,v*.985,v*.96);
      mid.push(p.x,p.y,p.z); along.push(s);
    }
  }
  const row=sides*2+1;
  for (let i=0;i<steps;i++) for (let j=0;j<sides*2;j++) { const a=i*row+j,b=a+1,c=a+row,d=c+1; idx.push(a,c,b,b,c,d); }
  const g=new THREE.BufferGeometry(), put=(name,list,size)=>g.setAttribute(name,new THREE.Float32BufferAttribute(list,size));
  put('position',pos,3); put('normal',nor,3); put('color',clr,3); put('aMid',mid,3); put('aAlong',along,1); put('aGloss',along.map(()=>0),1);
  g.setIndex(idx);
  return { g, frames, steps, total, perStep:sides*12 };
}

const bow = () => bake((g,{box,ball,plate})=>{
  for (const s of [-1,1]) {
    const loop=plate(g,'#ffffff',[[0,-.07],[0,.07],[s*.34,.23],[s*.42,.12],[s*.42,-.12],[s*.34,-.23]],.13,.035);
    loop.rotation.y=-s*.25;
    plate(g,'#d9d9d9',[[s*.03,-.02],[s*.14,-.02],[s*.3,-.42],[s*.17,-.37],[s*.12,-.46]],.05,.015);
  }
  ball(g,'#ffffff',0,0,.05,.12,.13,.11);
});

let shapes;
export function hiccups(root,kit) {
  shapes ??= { man:sculptMan(), hair:sculptHair(), whiskers:sculptWhiskers(), beard:makeBeard(), bow:bow() };
  const { group,mesh,disc,rod,ball,ring,lathe,solid,batch,flat }=kit;
  const all=group(root), man=group(all), still=group(all);
  // Rond kleed en een houten kruk.
  for (const [r,h,c] of [[3.82,.1,'#ffd58a'],[3.72,.13,'#c23f63'],[2.85,.142,'#ffd58a'],[2.78,.15,'#8f2c62']]) disc(still,c,0,FLOOR-.07,0,r,h,r,72);
  for (let i=0;i<4;i++) { const a=(i+.5)/4*tau; rod(still,'#8a4a22',[Math.sin(a)*.62,-.82,Math.cos(a)*.62-.05],[Math.sin(a)*.86,FLOOR,Math.cos(a)*.86-.05],.085); }
  ring(still,'#a9602f',0,-1.65,-.05,.72,.05).rotation.x=Math.PI/2;
  disc(still,'#b56a35',0,-.84,-.05,.98,.2,1.02,40);
  solid(still);
  blot(all,2.1,1.9,'#3a0d35',.5,FLOOR+.03);
  mesh(man,shapes.man,matte());
  const tone=new THREE.Color(), dark=new THREE.Color('#7a3f1d'), grey=new THREE.Color('#fff8ec');
  const end={value:0}, shake={value:0}, clock={value:0};
  const hair=matte(), wool=matte({},{
    key:'baard', uniforms:{end,shake,clock}, head:'attribute vec3 aMid; attribute float aAlong; uniform float end,shake,clock;\n',
    body:`float left=end-aAlong;
      float thin=left<=0. ? 0. : sqrt(1.-pow(1.-clamp(left/min(1.5,end+.3),0.,1.),2.));
      transformed=aMid+(transformed-aMid)*thin;
      float loose=smoothstep(.3,2.4,aAlong)*(1.-smoothstep(3.2,4.6,aAlong));
      transformed.x+=loose*(.07*sin(clock*1.3+aAlong)+.12*shake*sin(aAlong*3.));
      transformed.y+=shake*.3*exp(-aAlong*.55);
      transformed.y+=shake*.1*max(0.,sin(aAlong*1.7-clock*4.))*smoothstep(4.5,5.5,aAlong);`,
  });
  mesh(man,shapes.hair,hair);
  const whiskers=mesh(man,shapes.whiskers,hair,0,0,0);
  const beard=mesh(all,shapes.beard.g,wool); beard.frustumCulled=false;
  const bows=batch(all,shapes.bow,matte(),40);
  // Een glas water: het bekendste middel.
  const glass=group(man,1.42,1.2,1.12);
  const clear=new THREE.MeshPhongMaterial({color:'#dff6ff',transparent:true,opacity:.34,shininess:120,specular:'#ffffff',depthWrite:false});
  const drink=lathe(glass,new THREE.MeshPhongMaterial({color:'#4cc4f5',shininess:80,transparent:true,opacity:.9}),[[0,-.3],[.2,-.3],[.235,.14],[0,.14]],24);
  lathe(glass,clear,[[0,-.34],[.22,-.34],[.29,.42]],28);
  ring(glass,'#f2fcff',0,.42,0,.29,.022).rotation.x=Math.PI/2;
  const drops=batch(man,new THREE.SphereGeometry(1,8,6),flat('#c9f3ff'),7);
  // Streepjes bij de mond op het moment van de hik.
  const burst=group(man,.62,1.86,1.12), ray=flat('#ffe169');
  for (let i=0;i<3;i++) { const a=-.35+i*.55; rod(burst,ray,[Math.cos(a)*.18,Math.sin(a)*.18,0],[Math.cos(a)*.62,Math.sin(a)*.62,.06],.05); }
  let want=0, years=0, size=0;
  const place=s=>shapes.beard.frames[Math.min(shapes.beard.steps,Math.max(0,Math.round(s/shapes.beard.total*shapes.beard.steps)))];
  const X=V(), basis=new THREE.Matrix4();
  const paints=['#ff5470','#ffd23f','#38d1c4'];
  function dress() {
    end.value=years ? size+.28 : 0;
    beard.visible=years>0;
    beard.geometry.setDrawRange(0,Math.min(shapes.beard.steps,Math.ceil(end.value/shapes.beard.total*shapes.beard.steps)+1)*shapes.beard.perStep);
    // Bij heel lange baarden staat een strik voor honderd of duizend jaar, anders passen ze niet.
    let step=10, big=0; while (years/step>=30) { step*=10; big++; }
    bows.update(Math.floor(years/step+1e-6),(o,i)=>{
      const s=(i+1)*step/years*size, [p,O,B,T,thick]=place(s);
      X.crossVectors(T,O);
      o.position.copy(p).addScaledVector(O,thick+.03);
      o.quaternion.setFromRotationMatrix(basis.makeBasis(X.negate(),T.clone().negate(),O));
      o.scale.setScalar(.95+.18*big);
      return paints[big%3];
    });
  }
  return {
    height:8,width:7.4,dir:[1.5,3.0,10],look:[0,-.5,0],halo:'#e7a4ff',
    set(n) {
      want=n;
      tone.copy(dark).lerp(grey,n/(n+22)); hair.color.copy(tone); wool.color.copy(tone);
      whiskers.visible=n>0; whiskers.scale.setScalar(1);
      if (!n) years=size=0;
    },
    update(t,dt) {
      const k=glide(dt,9), goal=tamed(want*YEAR,170*YEAR,LONG-2);
      years=want; size+=(goal-size)*k; if (Math.abs(goal-size)<.004) size=goal;
      if (size||!want) dress();
      const beat=(t*.52)%1, hic=t ? Math.exp(-(((beat-.5)/.045)**2)) : 0;
      shake.value=hic; clock.value=t;
      all.rotation.y=-.14+.07*Math.sin(t*.5); all.position.y=-.55;
      man.position.y=.3*hic; man.scale.set(1-.025*hic,1+.035*hic,1);
      burst.scale.setScalar(t ? Math.max(.001,Math.min(1,hic*1.5)) : 1); burst.visible=!t||hic>.06;
      drink.rotation.z=.16*hic; drink.position.y=.03*hic;
      drops.update(hic>.02||!t?0:beat>.5&&beat<.74?7:0,(o,i)=>{
        const q=(beat-.5)/.24, a=i/7*tau;
        o.position.set(1.42+Math.sin(a)*.34*q,1.66+1.5*q-2.3*q*q,1.12+Math.cos(a)*.3*q); o.scale.setScalar(.055*(1-q*.6));
      });
    },
  };
}
