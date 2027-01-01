// De dieren bij de ark: giraffe en schildpad, geboetseerd. Voorkant naar +z, voeten op y = 0.
import { Clay, join, orb, wire, noise } from '../clay.js';
import { tau } from './kit.js';

const hash=(i,j,k)=>{ const s=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453; return s-Math.floor(s); };
// Afstand tot de rand tussen twee vlekken: 0 op de rand, groter in het midden van een vlek.
function patch(x,y,z) {
  const a=Math.floor(x), b=Math.floor(y), c=Math.floor(z); let one=9, two=9, id=0;
  for (let i=-1;i<2;i++) for (let j=-1;j<2;j++) for (let k=-1;k<2;k++) {
    const u=a+i, v=b+j, w=c+k, d=Math.hypot(u+.2+.6*hash(u,v,w)-x,v+.2+.6*hash(v,w,u+9)-y,w+.2+.6*hash(w,u,v+5)-z);
    if (d<one) { two=one; one=d; id=hash(u,w,v+3); } else if (d<two) two=d;
  }
  return [two-one,id];
}
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*Math.min(1,Math.max(0,k)));
const lin=h=>[1,3,5].map(i=>{ const v=parseInt(h.slice(i,i+2),16)/255; return v<=.04045?v/12.92:((v+.055)/1.055)**2.4; });

// Giraffe van 2,6 hoog (de helft van een echte in meters).
export function* giraffe() {
  const c=new Clay('#ffffff',.07);
  c.ball([0,1.40,-.02],[.225,.27,.46],{rot:[-.16,0,0],k:.1}).ball([0,1.50,.27],[.20,.29,.25],{k:.1}).ball([0,1.32,-.36],[.205,.25,.21],{k:.1})
    .limb([0,1.52,.34],[0,2.02,.60],.175,.105,{k:.1}).limb([0,2.02,.60],[0,2.40,.76],.105,.075,{k:.07});
  // Kop: lang en smal, met een zachte snuit.
  c.ball([0,2.47,.83],[.082,.085,.125],{rot:[.35,0,0],k:.05}).limb([0,2.45,.88],[0,2.355,1.09],.066,.048,{k:.05}).ball([0,2.34,1.12],[.056,.045,.06],{k:.03});
  for (const [z,top,knee,front] of [[.33,1.32,.74,1],[-.42,1.20,.72,0]]) {
    c.limb([.125,top,z],[.12,knee,z+(front?.0:-.05)],front?.095:.115,.048,{both:true,k:.07}).ball([.12,knee,z+(front?.012:-.05)],[.056,.075,.058],{both:true,k:.04})
      .limb([.12,knee,z+(front?0:-.05)],[.12,.13,z],.042,.036,{both:true,k:.03}).ball([.12,.15,z],[.046,.05,.048],{both:true,k:.03}).limb([.12,.10,z+.005],[.12,.03,z+.02],.042,.055,{both:true,k:.02});
  }
  c.limb([0,1.42,-.56],[0,1.02,-.64],.03,.016,{k:.05});
  const g=yield* c.sculpt({ cell:.041,box:[-.4,-.02,-.8,.4,2.65,1.3],floor:0,shade:.6 }), P=g.attributes.position, C=g.attributes.color;
  const tan=lin('#8f4a1f'), dark=lin('#6d3415'), cream=lin('#f3dcae'), hoof=lin('#2f211d');
  for (let i=0;i<P.count;i++) { if (i%1000===999) yield;
    const x=P.getX(i), y=P.getY(i), z=P.getZ(i), lit=C.getX(i), [e,id]=patch(x*5.2+3,y*4.6,z*5.2+7), leg=y<1.05&&z>-.62;
    let on=Math.min(1,Math.max(0,(e-.10)/.07)); if (leg) on*=Math.max(0,(y-.55)/.5); if (y>2.40) on*=.35*(z<.86?1:0);
    if (Math.abs(x)<.09&&y<1.25&&y>1.0) on*=.3;
    let q=mix(cream,mix(tan,dark,id),on); if (y<.075) q=hoof; if (z>1.10) q=mix(q,lin('#8a6a55'),(z-1.10)/.06);
    C.setXYZ(i,q[0]*lit,q[1]*lit,q[2]*lit);
  }
  const L=[[g]], mane='#5a2a14';
  // Manen: korte pluk na pluk langs de nek.
  for (let i=0;i<30;i++) { const u=i/29, y=1.62+.88*u, z=u<.45?.21+.27*(u/.45):.48+.24*((u-.45)/.55); L.push([orb(0,y,z-.0,.013,.045,.045,[-.9,0,0],7),mane]); }
  L.push([orb(0,.98,-.645,.032,.10,.032,[.1,0,0],10),'#2d1a14']);
  for (const s of [-1,1]) {
    L.push([wire([[s*.035,2.52,.80],[s*.042,2.60,.785],[s*.044,2.645,.78]],.017,8,6),'#b98a55'],[orb(s*.044,2.655,.779,.024,.022,.024,[0,0,0],10),'#2d1a14']);
    L.push([orb(s*.128,2.50,.765,.062,.024,.032,[0,s*.5,s*.25],10),'#e6c896'],[orb(s*.072,2.475,.895,.02,.021,.025,[0,0,0],10),'#1d1210',{ gloss:1 }],[orb(s*.026,2.355,1.165,.010,.007,.006,[0,0,0],7),'#3b2620']);
  }
  return join(L);
}

// Schildpad van 1 lang: hoog schild met platen, dikke poten en een gerimpelde hals.
export function* tortoise() {
  const plates=[]; // plek op het schild: rij over de rug en twee rijen opzij
  for (let i=0;i<5;i++) plates.push([0,.36-.36*i*.5]);
  for (let i=0;i<4;i++) for (const s of [-1,1]) plates.push([s*.23,.285-.19*i]);
  const c=new Clay('#6f6034',.03);
  c.ball([0,.25,-.02],[.33,.33,.42],{k:.03}).ball([0,-.12,0],[.6,.28,.7],{cut:true,k:.04});
  c.rough((x,y,z)=>{
    if (y<.24) return .012*Math.sin(Math.atan2(x,z)*22)*(y>.17?1:0);
    let a=9,b=9; for (const [u,v] of plates) { const d=Math.hypot((x-u*1.0)*1.05,z-v); if (d<a) { b=a; a=d; } else if (d<b) b=d; }
    const e=b-a; return -.020*Math.max(0,1-e/.03)+.018*Math.max(0,1-a/.13)+.0028*Math.sin(a*150);
  });
  const shell=yield* c.sculpt({ cell:.032,box:[-.42,.08,-.52,.42,.66,.48],shade:.75 }), P=shell.attributes.position, C=shell.attributes.color, pale=lin('#c39a4e'), deep=lin('#4b3a20');
  for (let i=0;i<P.count;i++) { if (i%2000===1999) yield; const x=P.getX(i), z=P.getZ(i), y=P.getY(i); let a=9; for (const [u,v] of plates) a=Math.min(a,Math.hypot((x-u)*1.05,z-v)); const lit=Math.min(1.25,C.getX(i)/lin('#6f6034')[0]), q=mix(pale,deep,y<.24?.6:(a-.02)/.13); C.setXYZ(i,q[0]*lit,q[1]*lit,q[2]*lit); }
  const f=new Clay('#8b8250',.04);
  f.limb([0,.21,.30],[0,.31,.50],.075,.058).ball([0,.345,.555],[.066,.062,.088]).ball([0,.33,.615],[.045,.04,.04]).limb([0,.17,-.36],[0,.11,-.47],.035,.012);
  for (const [z,out] of [[.23,.26],[-.25,.25]]) f.limb([out-.03,.20,z],[out+.03,.05,z+.03],.09,.075,{ both:true }).ball([out+.03,.03,z+.05],[.078,.032,.085],{ both:true });
  f.rough((x,y,z)=>(noise(x*42,y*42,z*42)-.5)*.012+(z>.36&&z<.5?.004*Math.sin(z*150):0));
  const L=[[shell],[yield* f.sculpt({ cell:.022,box:[-.4,-.01,-.52,.4,.45,.7],floor:0,shade:.7 })]];
  for (const s of [-1,1]) { L.push([orb(s*.052,.365,.585,.013,.015,.017,[0,0,0],10),'#17110f',{ gloss:1 }]); for (const [z,out] of [[.23,.26],[-.25,.25]]) for (let k=-1;k<2;k++) L.push([orb(s*(out+.03)+k*.036,.018,z+.125,.012,.014,.02,[0,0,0],6),'#e0d2a4']); }
  return join(L);
}
