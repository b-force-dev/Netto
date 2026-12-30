/* Eén klimmer op de top van de Everest, bij laag zonlicht met de andere toppen onder zich. Hoe hoger de gok, hoe ouder hij is.
   Alles wordt één keer gebouwd: het gezicht vervormt tussen vier leeftijden, een skelet regelt de houding, en haar en baard veranderen van maat en kleur. */
import * as THREE from 'three';
import { Clay, join, orb, wire } from '../clay.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { glowTexture } from '../models.js';
import { V, rnd, clamp } from '../worlds.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { Body, noise, skull, frame, hand } from './anatomy.js';
import { onCloth } from './tailor.js';
import { massif, peak, alpine } from './summit.js';

const SUIT='#e4572e', DARK='#2b3350', TRIM='#ffc247', SKIN='#dda27c';

/* ---------- gezicht ---------- */
const FACES=[
  { nose:.55,jaw:.8,brow:.0,puff:1.15 },                       // kind
  { nose:1,jaw:1,brow:.9 },                                   // volwassen, de basisvorm
  { nose:1.1,jaw:1.02,brow:1.05,line:1,sag:.8 },              // tachtig
  { nose:1.16,jaw:.96,brow:1.05,line:1.35,sag:1,hollow:1 },   // honderd en ouder
];
function faceClay({ puff=0,line=0,sag=0,hollow=0,...f }) {
  const c=skull(new Body(SKIN,.02),f), both={ both:true };
  c.paint([.044,-.03,.062],[.028,.024,.03],'#e07a5f',{ soft:.8,both:true,power:.26+.16*puff }).paint([0,-.03,.105],[.016,.014,.016],'#e07a5f',{ soft:.8,power:.3+.1*line });
  c.paint([0,-.0615,.092],[.019,.0085,.02],'#a85a4b',{ soft:.55,power:.55 });
  if (puff) c.ball([.036,-.036,.05],[.031,.031,.029],{ ...both,k:.026 }).ball([0,.05,.045],[.056,.045,.04],{ k:.03 });
  if (sag) c.ball([.039,-.072,.036],[.02*sag,.024,.025],{ ...both,k:.022 }).ball([.031,-.0125,.076],[.014,.0062,.006],{ ...both,k:.007 }).ball([.0775,-.022,-.006],[.0075,.02,.014],{ ...both,k:.008 });
  if (hollow) c.ball([.064,-.035,.052],[.016,.022,.02],{ ...both,cut:true,k:.022 });
  if (line) {
    const at=(x,y)=>onCloth(c,[x,y,0]), draw=(pts,r)=>{ const P=pts.map(([x,y])=>at(x,y)); const n=P.length-1, w=i=>r*line*1.3*(i%n?1:.45); P.slice(1).forEach((q,i)=>c.limb(P[i],q,w(i),w(i+1),{ cut:true,k:.0065 })); };
    const lines=[]; for (const [y,w,o] of [[.046,.027,.004],[.0615,.041,-.003],[.0765,.03,.003]]) lines.push([[[o-w,y-.0055],[o-w*.5,y],[o,y-.0025],[o+w*.5,y+.0005],[o+w,y-.005]],.0015]);
    for (const s of [-1,1]) lines.push([[[s*.0165,-.029],[s*.026,-.043],[s*.0315,-.06]],.0021],[[[s*.0285,-.068],[s*.0295,-.086]],.0015],[[[s*.02,-.0185],[s*.033,-.0215],[s*.045,-.016]],.0013],[[[s*.0525,.0075],[s*.0605,.0145]],.0012],[[[s*.053,.001],[s*.0625,.0005]],.0012]);
    for (const [p,r] of lines) draw(p,r);
  }
  return c;
}
// Zet de punten van het basisgezicht op de huid van een andere leeftijd, met bijpassend licht en kleur.
function settle(c,base) {
  const n=base.count, P=new Float32Array(n*3), N=new Float32Array(n*3), K=new Float32Array(n*3), rgb=[0,0,0], e=.0018;
  for (let i=0;i<n;i++) {
    let x=base.getX(i), y=base.getY(i), z=base.getZ(i), gx=0, gy=0, gz=1;
    for (let j=0;j<4;j++) {
      const a=c.distance(x+e,y-e,z-e), b=c.distance(x-e,y-e,z+e), q=c.distance(x-e,y+e,z-e), d=c.distance(x+e,y+e,z+e), off=(a+b+q+d)/4;
      gx=a-b-q+d; gy=q+d-a-b; gz=b+d-a-q; const l=Math.hypot(gx,gy,gz)||1; gx/=l; gy/=l; gz/=l; if (j<3) { x-=gx*off; y-=gy*off; z-=gz*off; }
    }
    let dark=0, w=1; for (const h of [.006,.02,.05]) { dark+=Math.max(0,h-c.distance(x+gx*h,y+gy*h,z+gz*h))/h*w; w*=.75; }
    const lit=1-clamp(dark/2.3*.95); c.colorAt(x,y,z,rgb); P.set([x,y,z],i*3); N.set([gx,gy,gz],i*3); K.set([rgb[0]*lit**.92,rgb[1]*lit**1.06,rgb[2]*lit**1.02],i*3);
  }
  return [P,N,K];
}
function headGeo() {
  const clays=FACES.map(faceClay), c=clays[1], g=join([[c.build({ cell:.0105,box:[-.105,-.15,-.13,.105,.14,.045],shade:0 })],[c.build({ cell:.0044,box:[-.082,-.12,.033,.082,.095,.125],shade:0 })]]), base=g.attributes.position.clone();
  const keys=clays.map(q=>settle(q,base)), names=['position','normal','color'];
  names.forEach((name,j)=>{ g.setAttribute(name,new THREE.BufferAttribute(keys[1][j],3)); g.morphAttributes[name]=[0,2,3].map(k=>new THREE.BufferAttribute(keys[k][j].map((v,i)=>v-keys[1][j][i]),3)); });
  g.morphTargetsRelative=true; g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g;
}

/* ---------- haar: wit geboetseerd, de kleur komt per leeftijd ---------- */
const strands=(c,a)=>c.rough((x,y,z)=>a*Math.sin(Math.atan2(x,z+.03)*24+Math.sin(y*55)*1.5+4*noise(x*22,y*22,z*22)));
function mop() {
  const c=new Body('#ffffff',.018); c.ball([0,.047,-.018],[.082,.084,.095]).ball([0,.0,-.055],[.071,.07,.06],{ k:.03 });
  c.ball([0,-.018,.096],[.071,.09,.082],{ cut:true,k:.008 }).ball([.085,-.02,.022],[.03,.043,.04],{ both:true,cut:true,k:.008 }).ball([0,-.12,-.03],[.11,.068,.13],{ cut:true,k:.012 });
  // Losse lokken over het voorhoofd en op de kruin.
  for (let i=0;i<9;i++) { const a=-1.05+i*.26, x=Math.sin(a)*.068; c.limb([x*.72-.016,.112,.026],[x+.014,.083-.011*Math.abs(Math.sin(i*2.3))-.012*Math.abs(a),.05+.031*Math.cos(a)],.0175,.0075,{ k:.008 }); }
  for (let i=0;i<6;i++) c.limb([Math.sin(i*1.05)*.02,.12,-.03+Math.cos(i*1.05)*.02],[Math.sin(i*1.05)*.055,.123,-.02+Math.cos(i*1.05)*.055],.017,.008,{ k:.014 });
  return strands(c,.0016).build({ cell:.0068,box:[-.115,-.08,-.135,.115,.165,.105],shade:.85 });
}
function wisps() {
  const c=new Body('#ffffff',.012);
  for (let i=0;i<15;i++) { const a=1.35+i/14*3.58, x=Math.sin(a), z=Math.cos(a); for (const [y,r] of [[.03,.0185],[-.004,.02],[-.034,.016]]) c.ball([x*.078,y+.006*Math.sin(i*2.7),z*.088-.012],[r,r*1.05,r],{ k:.01 }); c.limb([x*.08,-.03,z*.09-.012],[x*.096,-.062-.012*rnd(i),z*.106-.012],.013,.004,{ k:.008 }); }
  return strands(c,.0018).build({ cell:.0072,box:[-.13,-.095,-.145,.13,.075,.035],shade:.85 });
}
// Baard: draaipunt bij de kin, punt omlaag. Snor apart, zodat die altijd onder de neus blijft.
function beard() {
  const c=new Body('#ffffff',.02);
  c.limb([0,.0,.004],[0,-.09,.016],.043,.03,{ k:.03 }).limb([0,-.085,.016],[.006,-.17,.012],.029,.006,{ k:.02 }).limb([.052,.03,-.03],[.026,-.03,.0],.0165,.026,{ both:true,k:.02 }).limb([.058,.068,-.048],[.053,.03,-.03],.008,.0165,{ both:true,k:.015 });
  for (const s of [-1,1]) for (let i=0;i<3;i++) c.limb([s*(.012+.012*i),-.03,.022-.004*i],[s*(.006+.012*i),-.115+.018*i,.022-.004*i],.014,.005,{ k:.008 });
  c.rough((x,y,z)=>.0022*Math.sin(x*230+Math.sin(y*46)*2.2+z*90)); return c.build({ cell:.0068,box:[-.085,-.19,-.075,.085,.085,.07],shade:.8 });
}
const tash=()=>{ const c=new Body('#ffffff',.008); c.limb([.004,-.0465,.1],[.024,-.054,.09],.0085,.0075,{ both:true }).limb([.024,-.054,.09],[.04,-.068,.073],.0075,.003,{ both:true }); return c.rough((x,y,z)=>.0009*Math.sin(x*420+y*260)).build({ cell:.0045,box:[-.055,-.085,.055,.055,-.03,.118],shade:.6 }); };
const brow=()=>{ const c=new Body('#ffffff',.006); c.limb([-.0165,-.003,.0035],[-.001,.0035,.003],.0042,.005).limb([-.001,.0035,.003],[.0175,-.0035,-.0085],.005,.0028); return c.rough((x,y)=>.0005*Math.sin(x*420+y*500)).build({ cell:.003,box:[-.027,-.014,-.02,.027,.014,.015],shade:.4 }); };

/* ---------- donspak: rechte stand, elk deel hoort bij een bot ---------- */
const BONES=[['hip',[0,.95,0],[0,1.12,0]],['chest',[0,1.12,0],[0,1.5,0]]];
for (const s of [1,-1]) BONES.push(['up'+s,[s*.19,1.41,0],[s*.44,1.295,0]],['low'+s,[s*.44,1.295,0],[s*.678,1.185,0]],['thigh'+s,[s*.1,.93,0],[s*.115,.52,0]],['shin'+s,[s*.115,.52,0],[s*.12,.12,0]],['foot'+s,[s*.12,.12,0],[s*.12,.02,0]]);
const ID=Object.fromEntries(BONES.map(([n],i)=>[n,i]));
class Suit extends Body {
  bonesAt(x,y,z,soft) {
    let first=9; const near=new Map(); for (const p of this.near(x,y,z)) if (!p.cut) { const d=p.f(x,y,z); near.set(p.bone,Math.min(near.get(p.bone)??9,d)); if (d<first) first=d; }
    const list=[...near].sort((a,b)=>a[1]-b[1]).slice(0,4).map(([b,d])=>[b,Math.exp((first-d)/soft)]), sum=list.reduce((a,q)=>a+q[1],0); return list.map(([b,w])=>[b,w/sum]);
  }
}
function suit() {
  const c=new Suit(SUIT,.045), b=n=>({ bone:ID[n] }), two=n=>({ both:true,bone:[ID[n+1],ID[n+-1]] }), dark={ c:DARK,edge:.004,k:.012 };
  c.ball([0,1.32,.0],[.2,.19,.155],b('chest')).ball([0,1.17,.008],[.185,.13,.15],b('chest')).ball([0,1.0,0],[.18,.14,.145],b('hip')).limb([-.1,1.42,-.005],[.1,1.42,-.005],.093,.093,b('chest'));
  c.limb([.2,1.405,0],[.43,1.3,0],.088,.078,two('up')).limb([.45,1.29,0],[.66,1.193,0],.078,.064,two('low'));
  c.limb([.098,.9,0],[.113,.54,0],.118,.1,two('thigh')).limb([.115,.5,0],[.12,.2,0],.1,.083,two('shin'));
  // Gamaschen en dikke dubbele schoenen.
  c.limb([.12,.2,0],[.12,.12,.0],.084,.076,{ ...two('shin'),...dark });
  c.limb([.12,.075,-.035],[.135,.062,.115],.07,.062,{ ...two('foot'),c:TRIM,edge:.004,k:.02 }).limb([.12,.13,0],[.12,.08,0],.077,.07,{ ...two('foot'),c:TRIM,edge:.004,k:.02 }).slab([0,-.03,0],[.6,.06,.6],.003,{ cut:true,k:.004 });
  // Opgezette kraag met de capuchon op de rug.
  for (let i=0;i<14;i++) { const a=i/14*6.283, r=.088+.012*Math.cos(a); c.ball([Math.sin(a)*r,1.503-.026*Math.cos(a),Math.cos(a)*r*.95-.004],[.041,.045,.041],{ ...b('chest'),k:.02 }); }
  c.ball([0,1.485,-.125],[.105,.085,.06],{ ...b('chest'),k:.03 });
  // Klimgordel om de heupen en de dijen.
  c.paint([0,1.045,0],[.3,.03,.3],DARK,{ soft:.08 }).paint([.11,.79,0],[.16,.022,.2],DARK,{ soft:.1,both:true }).paint([0,1.47,0],[.36,.088,.3],DARK,{ soft:.05 }).paint([0,1.2,.17],[.0075,.2,.09],DARK,{ soft:.08 });
  // Doorgestikte banen: bol tussen de naden.
  const seam=(y,h)=>{ const q=(y/h)%1; return Math.sqrt(Math.max(0,1-(2*q-1)**2)); };
  c.rough((x,y,z)=>{ const o=Math.abs(x), arm=(o-.2)*.91+(1.41-y)*.42; return y<.2?0:.0105*(seam(o>.225&&y>1.05?arm+1+.004*Math.sin(z*22):y+.006*Math.sin(x*18+z*9),o>.225&&y>1.05?.064:.078)-.6)+.004*(noise(x*26,y*12,z*26)-.5); });
  const g=join([[c.build({ cell:.0155,box:[-.76,-.01,-.24,.76,1.6,.24],shade:.9,soft:.035 }),null]]); return g;
}
const mitt=s=>{ const c=new Body(DARK,.012), W=frame([0,0,0],[0,-1,0],[0,0,1]); hand(c,W,s,{ size:1.32,curl:[.86,.88,.9,.92],thumb:[.75,.35],stub:[0,.05,0] }); c.limb([0,.05,0],[0,.012,0],.058,.05,{ c:DARK,edge:.004,k:.006 }); return join([[c.build({ cell:.0088,box:[-.11,-.2,-.08,.11,.11,.16],shade:.8 })]]); };
const pack=()=>bake((g,{ box,disc,ball,curve })=>{
  box(g,DARK,0,1.27,-.215,.27,.4,.13,.045); box(g,TRIM,0,1.44,-.22,.25,.07,.145,.03); box(g,'#39446b',0,1.17,-.285,.2,.15,.05,.02);
  disc(g,'#7fb4c9',.17,1.27,-.22,.05,.38,.05,18); ball(g,'#7fb4c9',.17,1.46,-.22,.05,.035,.05); disc(g,'#d9dee6',.17,1.5,-.22,.016,.05,.016,10);
  for (const s of [-1,1]) curve(g,DARK,[[s*.105,1.44,-.16],[s*.118,1.525,-.03],[s*.118,1.45,.135],[s*.13,1.25,.165],[s*.15,1.08,.05]],.017);
});
const goggles=()=>{ const L=[], ring=[]; for (let i=0;i<=28;i++) { const a=i/28*6.283; ring.push([Math.sin(a)*.0585*(1-.1*Math.cos(a)),.006+Math.cos(a)*.0265-.012*Math.exp(-((Math.sin(a)*.0585/.012)**2))*(Math.cos(a)<0?-1:0),.099-.55*(Math.sin(a)*.0585)**2*12]); }
  L.push([wire(ring,.0068,8,56),DARK,{ gloss:.3 }],[orb(0,.007,.066,.056,.027,.036,[0,0,0],24),'#ff9d3c',{ gloss:1 }],[orb(-.024,.017,.0935,.011,.0045,.004,[0,-.3,.3],10),[1.8,1.7,1.5],{ gloss:1 }]);
  const strap=[]; for (let i=0;i<=20;i++) { const a=.72+i/20*4.84; strap.push([Math.sin(a)*.0855,.006+.012*Math.cos(a+3.14),Math.cos(a)*.1-.014]); } L.push([wire(strap,.0095,6,40),TRIM]); return join(L); };
const mask=()=>{ const c=new Body('#39415c',.012); c.ball([0,0,0],[.037,.043,.034]).limb([0,-.02,.02],[0,-.04,.034],.018,.015).ball([0,.002,.03],[.017,.017,.012]); const L=[[c.build({ cell:.0065,box:[-.05,-.065,-.045,.05,.055,.06],shade:.6 }),null,{ gloss:.3 }]]; L.push([orb(0,.002,.04,.012,.012,.005,[0,0,0],14),TRIM,{ gloss:.4 }]); return join(L); };
const axe=()=>bake((g,{ rod,box,mesh })=>{ rod(g,'#a9764a',[0,.02,0],[0,.93,0],.0165); rod(g,'#a7b2c2',[0,-.2,0],[0,.03,0],.011); box(g,'#a7b2c2',0,.95,0,.045,.055,.04,.01); const p=mesh(g,new THREE.ConeGeometry(.022,.21,8),'#a7b2c2',-.115,.945,0); p.rotation.z=1.82; box(g,'#a7b2c2',.075,.95,0,.12,.016,.07,.006); box(g,TRIM,0,.72,0,.038,.05,.038,.012); });

const prayer=()=>bake((g,{ curve,mesh })=>{
  const at=t=>[.47+1.0*t,.8-1.02*t-.5*t*(1-t),.1-.25*t]; curve(g,'#f0e4cf',[0,.2,.4,.6,.8,1].map(at),.006);
  ['#3f7fd0','#fff6e6','#e4483a','#3fae74','#ffc93c','#3f7fd0','#fff6e6'].forEach((c,i)=>{ const [x,y,z]=at(.1+i*.118), f=new THREE.PlaneGeometry(.1,.125,5,5).translate(0,-.0625,0), q=f.attributes.position; for (let j=0;j<q.count;j++) q.setZ(j,.016*Math.sin(q.getX(j)*40+i*2)*(-q.getY(j)/.125)); f.computeVertexNormals(); mesh(g,f,c,x,y,z).rotation.set(.12,.1,-.3+.22*Math.sin(i*2)); });
});

/* ---------- leeftijden ---------- */
const AGES=[   5,  12,  20,  32,  45,  58,  70,  80,  95, 110, 125];
const TABLE={
  leg:   [ .54, .83, 1,   1,   1,   .99, .975,.955,.92, .89, .87],
  trunk: [ .67, .84, 1,   1,   1,   1,   .985,.965,.93, .9,  .88],
  arm:   [ .62, .84, 1,   1,   1,   1,   .99, .98, .97, .96, .95],
  wide:  [ .74, .8,  .92, 1,   1.09,1.12,1.07,1,   .92, .87, .85],
  head:  [1.2,  1.16,1.13,1.13,1.14,1.15,1.16,1.17,1.18,1.18,1.18],
  low:   [ .93, .97, 1,   1,   1,   1,   1.01,1.02,1.02,1.02,1.02], // lengte van het gezicht
  stoop: [ 0,   0,   0,   .01, .05, .12, .24, .38, .62, .82, .9],
  knee:  [ 0,   0,   .01, .015,.03, .05, .085,.13, .2,  .26, .28],
  cheer: [ 1,   1,   1,   .75, .1,  0,   0,   0,   0,   0,   0],   // hand juichend omhoog
  lean:  [ 0,   0,   0,   0,   .0,  .55, 1,   1,   1,   1,   1],   // hand op de pikhouweel
  child: [ 1,   .5,  .04, 0,   0,   0,   0,   0,   0,   0,   0],
  old:   [ 0,   0,   0,   .08, .3,  .56, .82, 1,   .55, .1,  0],
  elder: [ 0,   0,   0,   0,   0,   0,   0,   0,   .45, .9,  1],
  eye:   [1.36, 1.2, 1.02,1,   .98, .95, .93, .9,  .88, .86, .86],
  lid:   [-.12, -.05,.08, .14, .2,  .26, .31, .35, .38, .4,  .4],
  mop:   [1.05, 1.03,1.02,1.0, .995,.99, .982,.972,.93, .85, .82],
  back:  [0,    0,   0,   .02, .07, .14, .22, .31, .5,  .68, .7],
  side:  [ .8,  .8,  .8,  .82, .88, .94, .98, 1.01,1.05,1.08,1.1],
  beard: [ 0,   0,   0,   0,   .16, .3,  .4,  .5,  .85, 1.3, 1.55],
  tash:  [ 0,   0,   0,   0,   .7,  .85, .95, 1.05,1.15,1.25,1.3],
  brow:  [.62,  .75, .95, 1,   1.05,1.1, 1.18,1.27,1.36,1.42,1.45],
  grey:  [ 0,   0,   0,   .03, .28, .58, .82, 1,   1,   1,   1],
};
const NAMES=Object.keys(TABLE);
// Vloeiend door de tabel, zonder knikken en zonder door te schieten.
function look(age,out) {
  const a=clamp(age,AGES[0],AGES.at(-1)); let i=0; while (i<AGES.length-2&&a>AGES[i+1]) i++;
  const h=AGES[i+1]-AGES[i], t=(a-AGES[i])/h;
  for (const n of NAMES) {
    const T=TABLE[n], slope=j=>{ if (j<=0||j>=T.length-1) return 0; const l=(T[j]-T[j-1])/(AGES[j]-AGES[j-1]), r=(T[j+1]-T[j])/(AGES[j+1]-AGES[j]); return l*r<=0?0:2*l*r/(l+r); };
    const m0=slope(i)*h, m1=slope(i+1)*h, t2=t*t, t3=t2*t; out[n]=(2*t3-3*t2+1)*T[i]+(t3-2*t2+t)*m0+(3*t2-2*t3)*T[i+1]+(t3-t2)*m1;
  }
  return out;
}

const mound=(x,z)=>{ const r=Math.hypot(x*.8,z), rough=Math.min(1,r/2.2); return -.72*Math.max(0,r-.72)**1.22*(1+.2*Math.sin(Math.atan2(x,z)*3+1))+rough*((noise(x*.9+3,2,z*.9)-.5)*.6+(noise(x*2.7,5,z*2.7)-.5)*.24)+.02*Math.sin(x*4+z*2); };
// Wolkendek: bolle koppen met smalle dalen ertussen.
const billow=(x,z)=>{ const f=(k,o)=>Math.abs(2*noise(x*k+o,o,z*k*1.25)-1); return 1.25*Math.sqrt(f(.34,3)+.02)+.55*Math.sqrt(f(.85,7)+.02)+.22*f(2.1,11); }, low=new THREE.Color('#8f7cc0'), high=new THREE.Color('#ffe9e2'), mixed=new THREE.Color();
let shapes;
export function mountain(root,kit) {
  shapes??={ head:headGeo(),mop:mop(),wisps:wisps(),beard:beard(),tash:tash(),brow:brow(),suit:suit(),mitts:[mitt(-1),mitt(1)],pack:pack(),goggles:goggles(),mask:mask(),axe:axe(),prayer:prayer(),clouds:massif(50,38,150,120,billow,(x,y)=>mixed.copy(low).lerp(high,smooth(.35,1.45,y))),snow:massif(15,15,120,120,mound,()=>'#ffffff'),peaks:[1.4,3.1].map(peak) };
  const { group,mesh }=kit, S=shapes, cloth=matte({ roughness:.62 }), skin=matte({ roughness:.68 }), SIZE=2.8, G=-2.85;
  mood(root,{ sky:1,key:2.9,rim:3.4,skyColor:'#cfe0ff',groundColor:'#8d7fb5',keyColor:'#ffd9ab',rimColor:'#ffb27a',from:[7.5,4.2,8] });
  const place=group(root,0,G,0); mesh(place,S.snow,alpine('.02'));
  const rock=alpine('(-.34)'); for (const [k,x,y,z,s] of [[0,-6.2,-2.2,-10,1.15],[1,6.4,-2.6,-12,1.3],[0,1.4,-3.2,-17,1.35],[1,-13,-3.2,-17,1.5]]) mesh(place,S.peaks[k],rock,x,y,z).scale.setScalar(s);
  // Laag zonnetje, warme lucht aan de horizon en een wolkendek ver onder de top.
  const soft=(w,h,x,y,z,color,opacity,add)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color,opacity,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending })); m.position.set(x,y,z); m.scale.set(w,h,1); root.add(m); return m; };
  soft(46,13,3,-1.6,-23,'#ff9a5c',.75); soft(24,7,7,-1.7,-22.5,'#ffd08a',.7); soft(6,6,7.6,-1.1,-21,'#ffe6b0',.75,true); mesh(root,new THREE.CircleGeometry(.62,40),kit.flat('#fff6da'),7.6,-1.1,-20.5);
  const clouds=mesh(root,S.clouds,matte({ roughness:1 }),0,-6.1,-9.5), sea=t=>{ clouds.position.x=1.6*Math.sin(t*.02); };
  sea(0);

  const man=group(place,-.12,mound(0,0)-.06,0); man.scale.setScalar(SIZE); man.rotation.y=-.4;
  const bones=BONES.map(([,a])=>{ const b=new THREE.Bone(); b.position.set(...a); man.add(b); return b; }), body=new THREE.SkinnedMesh(S.suit,cloth); man.add(body); man.updateMatrixWorld(true); body.bind(new THREE.Skeleton(bones),body.matrixWorld); body.frustumCulled=false;
  const rest=BONES.map(([,a,b])=>{ const d=V(...b).sub(V(...a)); return { len:d.length(),dir:d.normalize(),a:V(...a) }; });
  const chest=group(man), bag=mesh(chest,S.pack,cloth), mitts=S.mitts.map(g=>mesh(man,g,cloth));
  const neck=group(man), head=mesh(neck,S.head,skin,0,.115,.012); head.morphTargetInfluences=[0,0,0];
  const hairs=['mop','beard','brow'].map(()=>matte({ roughness:.8 })), top=mesh(head,S.mop,hairs[0]), side=mesh(head,S.wisps,hairs[0]), chin=mesh(head,S.beard,hairs[1],0,-.068,.052), lip=mesh(head,S.tash,hairs[1]), brows=[-1,1].map(s=>{ const m=mesh(head,S.brow,hairs[2],s*.0325,.0275,.0865); m.rotation.y=s*.32; return m; });
  // Ogen met een draaiend bovenlid: zo wordt de blik met de jaren smaller, en kan hij knipperen.
  const white=new THREE.SphereGeometry(1,18,12), half=new THREE.SphereGeometry(1,18,8,0,6.2832,0,1.5708), glossy=color=>new THREE.MeshStandardMaterial({ color,roughness:.25 }), lidSkin=new THREE.MeshStandardMaterial({ color:'#d2946f',roughness:.7 }), W=glossy('#fffaf0'), I=glossy('#2f1f1a'), D=kit.flat('#ffffff');
  const eyes=[-1,1].map(s=>{ const g=group(head,s*.0315,.0035,.0665); mesh(g,white,W).scale.setScalar(.0136); mesh(g,white,I,0,0,.0092).scale.set(.0068,.0072,.0056); mesh(g,white,D,-.0022,.0026,.0143).scale.setScalar(.0013); const lid=mesh(g,half,lidSkin), under=mesh(g,half,lidSkin); lid.scale.set(.0152,.0149,.0149); under.scale.set(.0146,.0143,.0143); return { g,lid,under }; });
  const smile=mesh(head,wire([[-.027,-.0515,.083],[-.0135,-.0602,.0945],[0,-.063,.098],[.0135,-.0602,.0945],[.027,-.0515,.083]],.0025,6,18),'#5d2a28');
  const shield=mesh(man,S.goggles,cloth), breath=mesh(man,S.mask,cloth);
  const stick=mesh(man,S.axe,cloth,-.4,0,.24), pole=group(man,.47,0,.1); stick.rotation.y=-.3; kit.rod(pole,'#f0e4cf',[0,-.15,0],[0,1.97,0],.013); kit.ball(pole,TRIM,0,1.98,0,.024);
  const sheet=new THREE.PlaneGeometry(.5,.31,18,6).translate(.25,0,0), flat=sheet.attributes.position.clone(), flag=mesh(pole,sheet,new THREE.MeshStandardMaterial({ color:'#35c2b4',roughness:.75,side:THREE.DoubleSide }),.012,1.79,0);
  // Gebedsvlaggetjes, zoals ze op de echte top hangen.
  mesh(man,S.prayer,matte({ roughness:.8,side:THREE.DoubleSide }));
  const ink='#3d4a86', shade=blot(place,1,1,ink,.55,0), long=blot(place,1,1,ink,.32,0), snowy=(m,x,z,w,d,turn=0)=>{ m.position.set(x,mound(x,z)+.03,z); m.scale.set(w,1,d); m.rotation.y=turn; };

  // Zet een bot tussen twee punten; dikte los van de lengte.
  const Q=new THREE.Quaternion(), d=V(), J={}, joint=(n,x,y,z)=>(J[n]??=V()).set(x,y,z);
  const bone=(n,a,b,wide)=>{ const i=ID[n], r=rest[i], o=bones[i]; d.copy(b).sub(a); const l=d.length(); o.position.copy(a); o.quaternion.setFromUnitVectors(r.dir,d.divideScalar(l)); o.scale.set(wide,l/r.len,wide); };
  // Twee botten naar een doel; bend = kant waar de elleboog heen gaat.
  const reach=(from,to,l1,l2,bend,out)=>{ d.copy(to).sub(from); const l=Math.min(d.length(),(l1+l2)*.995); d.normalize(); to.copy(from).addScaledVector(d,l); const c=(l1*l1-l2*l2+l*l)/(2*l), h=Math.sqrt(Math.max(0,l1*l1-c*c)); bend.addScaledVector(d,-bend.dot(d)).normalize(); return out.copy(from).addScaledVector(d,c).addScaledVector(bend,h); };
  const p={}, bend=V(), tmp=V(), hold=V(), X=V(), Y=V(), Z=V(), B=new THREE.Matrix4(), DOWN=V(0,-1,0), TILT=new THREE.Quaternion().setFromAxisAngle(V(1,0,0),-.25), YOUNG=new THREE.Color('#6b3a1f'), GREY=new THREE.Color('#8f8a88'), OLD=new THREE.Color('#ffffff'), white2=new THREE.Color();
  const tint=(m,k)=>k<.5?m.color.copy(YOUNG).lerp(GREY,k*2):m.color.copy(GREY).lerp(OLD,k*2-1);
  let aim=30, age=30, open=0, want=0, first=true;
  return {
    height:7.7,width:5.4,dir:[-.5,1.9,10],look:[.12,-.16,0],halo:'#ffb98a',
    set(n) { want=n?1:0; aim=n?clamp(n,AGES[0],AGES.at(-1)):30; },
    update(t,dt) {
      const k=first?1:glide(dt,8); first=false; age+=(aim-age)*k; open+=(want-open)*(k<1?glide(dt,5):1); look(age,p);
      const air=Math.sin(t*1.5)*.004, sway=.012*Math.sin(t*.7), hipY=.95*p.leg*(1-p.knee*.34), up=.55*p.trunk;
      // Rug: eerst een klein beetje, bovenaan steeds meer voorover.
      const a1=p.stoop*.55, a2=p.stoop*1.05, hz=-.13*p.stoop, hip=joint('hip',0,hipY,hz), waist=joint('waist',sway*.3,hipY+.31*up*Math.cos(a1),hz+.31*up*Math.sin(a1)), top0=joint('top',sway,waist.y+.69*up*Math.cos(a2)+air,waist.z+.69*up*Math.sin(a2));
      bone('hip',hip,waist,p.wide); bone('chest',waist,top0,p.wide); chest.position.copy(waist); chest.quaternion.copy(bones[ID.chest].quaternion); chest.scale.set(p.wide,p.trunk,p.wide); bag.position.set(0,-1.12,0);
      const cy=Math.cos(a2), sy=Math.sin(a2), drop=.07*p.trunk;
      for (const [i,s] of [1,-1].entries()) {
        const spread=1+.12*p.lean, foot=joint('foot'+s,s*.125*p.wide*spread,.115*(.5+.5*p.leg),s>0?.03:-.02), hj=joint('hj'+s,s*.1*p.wide,hipY-.02,hz); bend.set(s*.25,0,1);
        const knee=reach(hj,foot,.415*p.leg,.41*p.leg,bend,J['knee'+s]??=V()); bone('thigh'+s,hj,knee,p.wide); bone('shin'+s,knee,foot,p.wide); const f=bones[ID['foot'+s]], q=.55+.45*p.leg; f.position.copy(foot); f.scale.setScalar(q); f.position.y=.12*q; f.quaternion.setFromAxisAngle(tmp.set(0,1,0),s*.22);
        const sh=joint('sh'+s,top0.x+s*.205*p.wide,top0.y-drop*cy,top0.z-drop*sy), l1=.275*p.arm, l2=.262*p.arm, to=joint('to'+s,0,0,0);
        if (s>0) to.set(.4,Math.min(sh.y+.02,1.3)-.08*p.stoop,.06); // hand aan de vlaggenstok
        else {
          const wave=.05*Math.sin(t*2.2)*p.cheer; to.set(hip.x-.235*p.wide,hipY+.09,hz+.06);
          to.lerp(tmp.set(sh.x-.2*p.arm+wave,sh.y+.47*p.arm,sh.z+.07),smooth(0,1,p.cheer)); to.lerp(tmp.set(-.4,1.055-.24*p.stoop,.2),smooth(0,1,p.lean));
        }
        if (s>0) bend.set(.35,-1,-.25); else bend.set(-1.1+.5*p.lean,-.1-.35*p.lean,-.3-.7*p.lean); const el=reach(sh,to,l1,l2,bend,J['el'+s]??=V()); bone('up'+s,sh,el,p.wide*.97); bone('low'+s,el,to,p.wide*.97);
        const m=mitts[i], g=.78+.22*p.arm; m.position.copy(to); m.scale.setScalar(g); tmp.copy(to).sub(el).normalize(); if (s>0) hold.set(0,1,0); else { tmp.lerp(DOWN,.8*p.lean).normalize(); hold.set(-1,0,-.3*p.lean); }
        Y.copy(tmp).negate(); X.copy(hold).addScaledVector(Y,-hold.dot(Y)).normalize(); m.quaternion.setFromRotationMatrix(B.makeBasis(X,Y,Z.crossVectors(X,Y)));
      }
      stick.position.y=-.24*p.stoop-.3*p.child;
      // Het hoofd blijft de wereld in kijken, hoe krom de rug ook is.
      const nod=a2*.42-.05*p.cheer+.02*Math.sin(t*.9); neck.position.set(top0.x,top0.y-.005,top0.z+.012); neck.rotation.set(nod,.3-.1*p.stoop+.09*Math.sin(t*.45),.03*Math.sin(t*.6)); neck.scale.set(p.head,p.head*p.low,p.head);
      const f=head.morphTargetInfluences; f[0]=p.child; f[1]=p.old; f[2]=p.elder;
      tint(hairs[0],p.grey); tint(hairs[1],clamp(p.grey*1.25+.08)); tint(hairs[2],p.grey*.92);
      top.scale.setScalar(p.mop); top.position.set(0,-.004*p.back,-.022*p.back); top.rotation.x=-p.back; side.scale.setScalar(p.side);
      chin.visible=lip.visible=p.beard>.012; chin.scale.set(.72+.3*Math.min(1,p.beard*1.4),.16+.95*p.beard,.62+.4*Math.min(1,p.beard*1.5)); chin.rotation.x=-nod*.85-.3*Math.min(1,p.beard); lip.scale.set(.6+.4*p.tash,.35+.65*p.tash,.9+.1*p.tash);
      brows.forEach((b,i)=>{ const s=i?1:-1; b.scale.set(s*(.7+.3*p.brow),p.brow,p.brow); b.rotation.z=s*(-.12-.2*Math.min(1,p.old+p.elder)-.1*p.child); b.position.y=.0285+.005*p.child; });
      const blink=dt&&(t%4.3)<.13?1:0; for (const e of eyes) { e.g.scale.setScalar(p.eye); e.lid.rotation.x=-.62+1.0*Math.max(p.lid,blink*1.25); e.under.rotation.x=Math.PI+.42-.32*p.lid; }
      // Vóór de gok zit de bril nog op en het masker voor zijn mond; daarna zie je wie het is.
      const o=smooth(0,1,open); man.updateWorldMatrix(true,true); shield.position.set(0,0,0).applyMatrix4(head.matrixWorld); man.worldToLocal(shield.position); tmp.set(0,.285,.075).applyMatrix4(chest.matrixWorld); man.worldToLocal(tmp); shield.position.lerp(tmp,o);
      shield.quaternion.copy(neck.quaternion).slerp(Q.copy(chest.quaternion).multiply(TILT),o); shield.scale.setScalar(1.03*p.head*(1-o)+(.45+.65*p.wide)*o); tmp.set(0,-.05,.103).applyMatrix4(head.matrixWorld); man.worldToLocal(tmp); breath.position.copy(tmp); tmp.set(.075,.215,.185).applyMatrix4(chest.matrixWorld); man.worldToLocal(tmp); breath.position.lerp(tmp,o); breath.rotation.set(nod*(1-o)+.5*o,-.12*(1-o),.5*o);
      for (let i=0;i<flat.count;i++) { const x=flat.getX(i); sheet.attributes.position.setZ(i,.09*x/.5*Math.sin(x*13-t*4.6)-.12*x); sheet.attributes.position.setY(i,flat.getY(i)-.1*x*x+.016*Math.sin(x*8-t*3.8)); } sheet.attributes.position.needsUpdate=true; sheet.computeVertexNormals(); flag.rotation.y=.12*Math.sin(t*.5);
      const w=p.wide*SIZE; snowy(shade,-.15,.08,.36*w,.24*w); snowy(long,-1.35-.5*p.leg,-.5,1.75*p.leg+.2,.3*w,-.28); sea(t);
    },
  };
}
