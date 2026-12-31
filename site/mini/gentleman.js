/* Een heer uit de jaren dertig in een licht linnen pak: gewicht op één been, een hand in de jaszak en de andere aan de rand van zijn hoed.
   In meters voor iemand van 1,80, voorkant naar +z. Zijn gezicht blijft in de schaduw van de hoed. */
import * as THREE from 'three';
import { join, orb } from '../clay.js';
import { Body, frame, place, noise, egg, bar } from './anatomy.js';
import { person, around } from './tailor.js';
import { loft } from '../craft.js';

export const TALL=1.785;                                         // kruin van het hoofd, zonder hoed
const LINEN='#d9c7a3', HAT='#8a6a4a', BAND='#33221c', SKIN='#d9a27c', CLOTH=10, FELT=11;
const crease=u=>{ const q=1-Math.abs(Math.sin(u)); return q*q; }, bump=(d,w)=>Math.exp(-d*d/(w*w)), sub=(a,b)=>a.map((v,i)=>v-b[i]);

const POSE={
  P:frame([-.03,.97,0],[.085,1,0],[.04,0,1]), T:frame([-.012,1.28,-.01],[-.06,1,-.03],[-.04,0,1]), H:[-.018,1.667,.016], look:[-.07,1,.05], face:[-.2,-.1,1],
  legs:[{ knee:[.112,.508,.085],ankle:[.18,.085,.07],front:[.5,0,1] },{ knee:[-.108,.505,.01],ankle:[-.1,.085,-.03],front:[-.28,0,1] }],
  arms:[{ elbow:[.432,1.4,.09],wrist:[.222,1.592,.175],front:[-.2,.8,.5],down:[-.66,.72,-.12],palm:[-.5,-.45,-.75],hand:{ curl:[.34,.36,.4,.46],thumb:[.3,.62],spread:.09 } },
    { elbow:[-.335,1.195,-.085],wrist:[-.2,.992,.075],front:[-.2,0,1],hidden:true }],
};
// Plooien trekken van de knoop naar de schouder en de zak, en zakken in de broek tot op de schoen.
const BUTTON=[-.01,1.15,.13], ELBOWS=[[POSE.arms[0].elbow,1],[POSE.arms[1].elbow,-1]];
const drape={
  coat(x,y,z) {
    const dx=x-BUTTON[0], dy=y-BUTTON[1], r=Math.hypot(dx,dy), a=Math.atan2(dy,Math.abs(dx)), front=z>.02?1:.25; let w=0;
    if (y<1.42&&r<.3) w+=.0075*front*crease(a*4.6+.5*noise(x*8,y*8,2)+(x>0?.4:1.1))*bump(r-.11,.085);
    if (x>0&&x<.28&&y>1.08) w+=.0085*crease((y-1.5*x)*21+noise(x*7,y*7,z*7)*1.4)*bump(x-.135,.075)*bump(y-1.3,.1);                       // opgetrokken door de geheven arm
    if (x<-.05&&y<1.22) w+=.006*crease((y+.8*x)*26+noise(x*9,y*9,5)*1.2)*bump(x+.17,.06)*bump(y-1.03,.09);                           // boven de hand in de zak
    if (y<1.06) w+=.007*Math.sin(Math.atan2(x,z)*9+1+noise(x*5,1,z*5)*2)*Math.min(1,(1.06-y)/.2);                 // de panden vallen los
    // Mouwen: ringen die schuin om de elleboog lopen.
    for (const [E,s] of ELBOWS) { if ((x-E[0])*s<-.19) continue; const d=Math.hypot(x-E[0],y-E[1],z-E[2]); if (d<.19) w+=.0105*(1-d/.19)*crease(s>0?(x*28-y*16+z*14):(y*27-x*12+z*18)); }
    return w;
  },
  pants(x,y,z) {
    const l=POSE.legs[x>.03?0:1], K=l.knee, A=l.ankle, side=x-(A[0]+(K[0]-A[0])*Math.min(1,Math.max(0,(y-A[1])/(K[1]-A[1])))), bent=x>.03; let w=0;
    if (y<.34) w+=.009*crease(y*36+side*(bent?16:-9)+z*8+2*noise(x*6,y*3,z*6))*bump(y-.155,.075);                             // breekt op de schoen
    if (y>.24&&y<.74) w+=(bent?.0085:.004)*crease(y*24-side*20-z*10+noise(x*8,y*4,z*8))*bump(y-.49,.1);                              // knie
    if (y>.58) w+=.0065*crease((y-1.1*Math.abs(side))*19+(bent?.8:2)+noise(x*6,y*5,z*6))*bump(y-.77,.08);                    // lies
    if (y<.66) w+=.0045*Math.sin(side*46+noise(x*5,y*2,z*5)*3)*bump(y-.33,.14);
    return w;
  },
};

// Hoed: bol met een deuk en twee knepen, een geribd lint en een rand die vooraan omlaag gaat.
function hat(q=1) {
  const c=new Body(HAT,.02);
  c.limb([0,.055,-.014],[0,.128,-.02],.0905,.079,{ k:.03 }).ball([0,.1,-.012],[.086,.07,.104],{ k:.03 }).ball([0,.152,-.024],[.066,.03,.086],{ k:.025 });
  c.ball([0,.196,-.03],[.0215,.032,.088],{ cut:true,k:.024 }).ball([.078,.158,.073],[.03,.04,.036],{ both:true,cut:true,k:.028 }).slab([0,-.045,0],[.5,.2,.5],.002,{ cut:true,k:.003 });
  const L=[[c.build({ cell:.0062*q,box:[-.12,.045,-.14,.12,.2,.12],shade:.55 }),null,{ gloss:FELT }]];
  // Het lint volgt de bol, een haar ruimer.
  const ring=(y,out,inner)=>Array.from({ length:56 },(_,i)=>{ const a=-i/56*6.2832, dir=[Math.sin(a),0,Math.cos(a)]; let t=.2; for (let k=0;k<24;k++) t-=c.distance(dir[0]*t,y,dir[2]*t-.014)*.9; t+=out; return [dir[0]*t,y,dir[2]*t-.014]; });
  L.push([loft([ring(.056,.0008),ring(.0575,.0035),ring(.084,.0033),ring(.0855,.0005)],{ caps:false }),BAND,{ gloss:.12 }]);
  for (const [y,h] of [[.071,.026]]) L.push([place(new THREE.BoxGeometry(.006,h,.034),frame([.0925,y,-.008],[0,1,0],[0,0,1])),BAND,{ gloss:.12 }]);
  const brim=[], N=72, at=(a,k,up)=>{ const s=Math.sin(a), f=Math.cos(a), rx=.084+.068*k, rz=.1+.066*k, y=.052+k*k*(.02*s*s-.026*Math.max(0,f)**1.5+.026*Math.max(0,-f)**1.3)-.004*k; return [s*rx,y+up,f*rz-.012]; };
  for (const [k,up] of [[-.12,.0025],[.25,.0025],[.55,.0025],[.8,.0025],[.96,.0028],[1,0],[.96,-.0028],[.6,-.0025],[.25,-.0025],[-.12,-.0025]]) brim.push(Array.from({ length:N },(_,i)=>at(-i/N*6.2832,k,up)));
  L.push([loft(brim,{ caps:false }),HAT,{ gloss:FELT }]);
  return L;
}
// Omslag onderaan de broekspijp.
function turnup(l,q) {
  const c=new Body(LINEN,.02), L=frame(l.ankle,sub(l.knee,l.ankle),l.front), y=l.ankle[1]-.085+.03;
  bar(c,L,[0,.12,0],[0,-.08,.006],.0835,.0835,.03); bar(c,L,[0,.1,.036],[0,-.06,.052],.058,.058,.03);
  c.add((X,Y)=>Math.max(Y-(y+.047),y-Y),[l.ankle[0],y,l.ankle[2],1],{ k:.004 }); const d=c.parts.pop(); // doorsnede in plaats van som
  const body=c.distance.bind(c), out=new Body(LINEN,.004); out.add((x,Y,z)=>Math.max(body(x,Y,z)-.0025*Math.sin(Y*40+x*30),d.f(x,Y,z)),[l.ankle[0],y,l.ankle[2],.3],{ k:.004 });
  return [out.build({ cell:.0095*q,box:around([[l.ankle[0],y,l.ankle[2]-.02],[l.ankle[0],y+.05,l.ankle[2]+.06]],.115),shade:.7 }),null,{ gloss:CLOTH }];
}
// Opgestikte zak waar de hand in zit: een bol stuk stof met een open bovenrand.
function pocket(q) {
  const c=new Body(LINEN,.02), F=frame([-.152,.93,.108],[.1,1,.02],[-.62,0,1]);
  egg(c,F,[0,-.005,-.012],[.072,.088,.042],.02); bar(c,F,[-.045,.05,-.006],[.05,.046,-.006],.024,.024,.02); c.limb(F.p(-.06,.078,.03),F.p(.062,.074,.03),.005,.005,{ cut:true,k:.008 });
  c.rough((x,y,z)=>.004*crease(y*60+x*24));
  return [c.build({ cell:.0095*q,box:around([F.p(0,-.02,0)],.13),shade:.75 }),null,{ gloss:CLOTH }];
}

export function gentleman(q=1.12) {
  const p=person({ style:'crop',hair:'#4a3020',coat:LINEN,pants:LINEN,wide:1.12,tie:'#7d2430',shirt:'#f7f2e6',shoes:'#5a321d',sole:'#2a1812',buttons:'#5b4026',skin:SKIN,lips:'#b06a57',head:.98,rough:q,trim:q*1.15,smile:1.6,hem:.79,pose:POSE,drape });
  const linen=new THREE.Color(LINEN).toArray(), near=g=>{ const a=g.attributes.color.array; let d=0; for (let i=0;i<a.length;i+=3) d+=Math.abs(a[i]/(a[i+2]+.02)-linen[0]/(linen[2]+.02)); return d/(a.length/3)<.35; };
  const body=p.body.map(([g,c,o])=>[g,c,g.attributes.color&&!o?.gloss&&near(g)?{ gloss:CLOTH }:o]);
  const head=p.head.map(([g,c,o])=>[place(g,p.at,p.big),c,o]), cap=hat(q).map(([g,c,o])=>[place(g.rotateZ(-.05).rotateX(.13).translate(0,.004,.006),p.at,p.big*1.03),c,o]);
  return join([...body,...head,...cap,...POSE.legs.map(l=>turnup(l,q)),pocket(q)]);
}
