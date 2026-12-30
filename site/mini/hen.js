// Een kip met echte, losse veertjes: elk veertje is een blaadje dat met de groeirichting mee op de huid ligt. Voorkant naar +z.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { V, rnd } from '../worlds.js';

const rgb = c => new THREE.Color(c).toArray();
const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/* Eén veer van de voet (0,0,0) naar de punt (0,0,-long). edge = kleur van de rand, shaft = streep in het midden. */
function plume(wide, long, color, { edge, shaft, point=.5, bend=0, dome=.2, rows=6, cols=4 }={}) {
  const pos=[], clr=[], idx=[], base=rgb(color), rim=edge&&rgb(edge), mid=shaft&&rgb(shaft);
  for (let i=0; i<=rows; i++) for (let j=0; j<=cols; j++) {
    const s=Math.sin(i/rows*Math.PI/2), u=j/cols*2-1, tip=Math.sqrt(Math.max(0,1-((s-.52)/.48)**2)), w=wide/2*(s<.52?.55+.45*Math.sin(s/.52*Math.PI/2):tip**(1.5-point)), a=Math.abs(u);
    pos.push(u*w,dome*wide*(1-u*u)*(1-.5*s)+bend*s*s*long,-s*long);
    let c=base;
    if (rim) c=blend(c,rim,Math.min(1,Math.max(0,(Math.max(a,s*1.02)-.68)*5)));
    if (mid && a<.2) c=mid;
    const lit=.62+.38*Math.min(1,s*1.5);
    clr.push(...c.map(v=>v*lit));
    if (i<rows && j<cols) { const p=i*(cols+1)+j, q=p+cols+1; idx.push(p,p+1,q,p+1,q+1,q); }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const X=V(), Y=V(), Z=V(), M=new THREE.Matrix4();
// Zet een veer op plek p, met n naar buiten en de punt richting flow.
function lay(g, p, n, flow, lift=.12, size=1) {
  Y.copy(n).normalize();
  Z.copy(flow).addScaledVector(Y,-flow.dot(Y)).normalize().addScaledVector(Y,lift).normalize().negate();
  X.crossVectors(Y,Z).normalize(); Y.crossVectors(Z,X);
  return g.clone().applyMatrix4(M.makeBasis(X,Y,Z).scale(V(size,size,size)).setPosition(p));
}
// Zoek de huid vanaf een punt buiten het lijf, recht naar binnen.
function skinAt(clay, from, to) {
  const d=to.clone().sub(from), far=d.length(), p=from.clone();
  d.normalize();
  for (let i=0, gone=0; i<40 && gone<far; i++) { const r=clay.distance(p.x,p.y,p.z); if (r<.002) break; p.addScaledVector(d,r*.9); gone+=r*.9; }
  const e=.02, f=(x,y,z)=>clay.distance(p.x+x,p.y+y,p.z+z);
  return [p,V(f(e,0,0)-f(-e,0,0),f(0,e,0)-f(0,-e,0),f(0,0,e)-f(0,0,-e)).normalize()];
}

/* look: coat = kleur van het lijf, edge = rand van elke veer, hackle = halsveren, tail = staartveren.
   sit = op het nest, headless = zonder kop, met een nette kraag van veertjes. */
export function henShapes({ coat='#f1e9da', edge=null, hackle=coat, hackleEdge=null, tail=coat, under=coat, sit=true, headless=false }={}) {
  const top=sit?V(0,.87,.37):V(0,.98,.41); // hier begint de kop
  const c=new Clay(under,.12);
  c.ball([0,.5,-.06],[.375,.37,.52]).ball([0,.5,.26],[.3,.32,.27]).ball([0,.68,-.42],[.21,.2,.26],{rot:[.5,0,0]})
    .limb([0,.6,.27],[0,top.y,top.z],.23,.135,{k:.14});
  if (sit) c.ball([0,.22,-.02],[.44,.25,.53],{k:.16}).ball([.2,.3,.22],[.2,.22,.24],{both:true});
  else c.ball([.17,.3,-.04],[.15,.2,.18],{both:true,k:.1}).limb([.17,.24,-.02],[.17,.1,.0],.1,.055,{both:true,k:.06});
  c.rough((x,y,z)=>(noise(x*16,y*16,z*9)-.5)*.018);
  const list=[[c.build({cell:.05,box:[-.58,-.08,-.82,.58,1.22,.7],shade:.7,floor:sit?-.05:null})]];
  // Rijen veren van achter naar voren, zodat elke rij over de volgende heen valt.
  const body=plume(.135,.18,coat,{edge,point:.9}), small=plume(.11,.14,coat,{edge,point:.9}), neck=plume(.062,.23,hackle,{edge:hackleEdge,point:.45});
  for (let r=0; r<13; r++) {
    const z=-.54+r*.072, n=sit?23:27;
    for (let i=0; i<n; i++) {
      const a=((i+(r%2)*.5)/n*2-1)*(sit?2.1:2.7), dir=V(Math.sin(a),Math.cos(a),0), mid=V(0,.48,z);
      const [p,out]=skinAt(c,mid.clone().addScaledVector(dir,.75),mid);
      if (p.y>.74&&z>.22) continue;
      list.push([lay(z>.15?small:body,p,out,V(0,-.32,-1),.05,.92+.16*rnd(r*31+i))]);
    }
  }
  // Borst: hier wijzen de veren naar beneden.
  for (let r=0; r<9; r++) for (let i=0; i<15; i++) {
    const a=((i+(r%2)*.5)/14-.5)*2.5, y=(sit?.1:.24)+r*.068, dir=V(Math.sin(a),0,Math.cos(a)), mid=V(0,y,.18);
    const [p,out]=skinAt(c,mid.clone().addScaledVector(dir,.8),mid);
    list.push([lay(small,p,out,V(Math.sin(a)*.25,-1,-.25),.05,.9+.15*rnd(r*7+i))]);
  }
  // Halskraag van smalle, lange veren die over de schouders vallen.
  for (let r=0; r<11; r++) for (let i=0; i<21; i++) {
    const k=r/10, a=(i+(r%2)*.5)/21*Math.PI*2, mid=V(0,.64+k*(top.y-.6),.27+k*(top.z-.27)), dir=V(Math.sin(a),0,Math.cos(a));
    const [p,out]=skinAt(c,mid.clone().addScaledVector(dir,.6),mid);
    list.push([lay(neck,p,out,V(Math.sin(a)*.42,-1,Math.cos(a)*.35-.2),.03,1.12-.3*k+.12*rnd(r*13+i))]);
  }
  // Vleugels: een schouder met drie rijen dekveren en daarachter lange slagpennen.
  for (const s of [-1,1]) {
    const out=V(s,.22,.05).normalize();
    const row=(n,g,[x,y,z],step,flow,lift)=>{ for (let i=n-1; i>=0; i--) list.push([lay(g,V(s*(x+step[0]*i),y+step[1]*i,z+step[2]*i),out,flow,lift,1-.03*i)]); };
    row(6,plume(.15,.52,coat,{edge,bend:.05}),[.395,.43,-.1],[-.004,.045,-.012],V(-s*.12,.12,-1),.02);
    row(6,plume(.16,.33,coat,{edge}),[.415,.42,.05],[-.006,.05,-.015],V(-s*.05,-.02,-1),.03);
    row(6,plume(.15,.24,coat,{edge}),[.425,.42,.17],[-.008,.053,-.02],V(0,-.08,-1),.05);
    row(5,plume(.13,.18,coat,{edge}),[.405,.46,.27],[-.01,.052,-.02],V(0,-.12,-1),.07);
  }
  // Staart: twee waaiers die als een dak tegen elkaar staan, de binnenste veren het steilst.
  const long=plume(.19,.74,tail,{point:.85,edge,bend:-.05}), short=plume(.17,.46,tail,{point:.85,edge});
  for (const s of [-1,1]) {
    for (let i=0; i<8; i++) {
      const a=1.24-i*.15;
      list.push([lay(long,V(s*(.012+.017*i),.76-.022*i,-.46-.006*i),V(s,.24,.1),V(s*.05*i,Math.sin(a),-Math.cos(a)),0,1-.03*i)]);
    }
    for (let i=0; i<7; i++) { const a=1.12-i*.19; list.push([lay(short,V(s*(.06+.024*i),.74-.034*i,-.4),V(s,.42,.12),V(s*.06*i,Math.sin(a),-Math.cos(a)),.03,1-.02*i)]); }
  }
  const shapes={ body:join(list),neck:top };
  if (headless) {
    // De hals eindigt in een dicht, rond toefje veren.
    const tuft=[], leaf=plume(.085,.16,hackle,{edge:hackleEdge,point:.3,bend:-.25});
    const cap=new Clay(hackle,.05).ball([0,top.y+.04,top.z],[.135,.1,.13]);
    tuft.push([cap.build({cell:.03,box:[-.2,.86,.2,.2,1.2,.62],shade:.3})]);
    for (let r=0; r<5; r++) for (let i=0; i<13-r*2; i++) {
      const a=(i+r*.5)/(13-r*2)*Math.PI*2, k=r/5, q=.13*Math.cos(k*1.5), out=V(Math.sin(a)*Math.cos(k*1.4),.15+k,Math.cos(a)*Math.cos(k*1.4));
      tuft.push([lay(leaf,V(top.x+Math.sin(a)*q,top.y+.09*Math.sin(k*1.5)-.02,top.z+Math.cos(a)*q),out,V(Math.sin(a),-.6+.3*k,Math.cos(a)),.12,1-.1*k)]);
    }
    shapes.tuft=join(tuft);
  } else shapes.head=henHead(hackle,neck);
  return shapes;
}

// Kop met draaipunt in de hals (0,0,0): grote rode kam, lellen, witte oorlel, gele snavel.
function henHead(coat, neck) {
  const red='#dc2a2c', c=new Clay(coat,.05);
  c.limb([0,-.12,-.03],[0,.1,.03],.15,.115).ball([0,.2,.07],[.112,.118,.135],{k:.07})
    .ball([.066,.185,.13],[.055,.075,.075],{both:true,k:.02,c:red,edge:.02})
    .ball([.098,.13,.06],[.022,.05,.036],{both:true,k:.012,c:'#fff3df',edge:.008});
  const list=[[c.build({cell:.021,box:[-.2,-.3,-.24,.2,.36,.3],shade:.6})]];
  // Een enkele kam met vijf punten: dik geboetseerd en daarna plat gedrukt.
  const comb=new Clay(red,.05);
  comb.tube([[0,.24,.2],[0,.31,.12],[0,.33,-.02],[0,.28,-.16]],[.035,.055,.06,.045]);
  [[.17,.4,.225,.036],[.105,.47,.135,.042],[.02,.505,.01,.046],[-.07,.475,-.13,.043],[-.13,.38,-.235,.036]].forEach(([z,y,tz,r],i)=>comb.limb([0,.32-.02*Math.abs(i-1.5),z],[.05*i*(y-.28),y,tz],.06,r*.5));
  list.push([comb.build({cell:.021,box:[-.12,.14,-.33,.2,.6,.32],shade:.45}).scale(.52,1,1)]);
  const k=new Clay(red,.016);
  k.limb([.03,.1,.18],[.046,.02,.195],.02,.03,{both:true}).ball([.047,.01,.197],[.021,.045,.036],{both:true,k:.015});
  list.push([k.build({cell:.0155,box:[-.1,-.13,.1,.1,.16,.29],shade:.55})]);
  const beak=new Clay('#f4b13c',.02);
  beak.limb([0,.185,.17],[0,.155,.31],.048,.012).limb([0,.15,.17],[0,.133,.275],.034,.012);
  list.push([beak.build({cell:.0125,box:[-.07,.08,.12,.07,.25,.34],shade:.5}),null,{gloss:.3}]);
  for (const s of [-1,1]) list.push([orb(s*.108,.215,.13,.013,.034,.034,[0,s*.25,0],16),'#ffa62b',{gloss:.9}],[orb(s*.115,.215,.133,.0125,.021,.021,[0,s*.25,0],14),[.01,.008,.012],{gloss:1}],
    [orb(s*.126,.225,.142,.004,.006,.006,[0,0,0],8),[4,4,4]], [wire([[s*.05,.166,.19],[s*.036,.156,.235],[s*.014,.146,.295]],.0032,5,8),'#a8641c']);
  for (let r=0; r<5; r++) for (let i=0; i<13; i++) {
    const a=(i+(r%2)*.5)/13*Math.PI*2, q=r/4, z=-.02+q*.05, y=-.1+q*.2;
    if (Math.cos(a)>.35&&r>2) continue;
    list.push([lay(neck,V(Math.sin(a)*(.145-.03*q),y+.03,z+Math.cos(a)*(.145-.035*q)),V(Math.sin(a),.12,Math.cos(a)),V(Math.sin(a)*.25,-1,Math.cos(a)*.15-.12),.05,.86-.25*q)]);
  }
  return join(list);
}

// Een gele poot met het draaipunt in de knie; de voet staat op y = -.3.
export function henLeg() {
  const c=new Clay('#f2ad35',.03);
  c.limb([0,.04,0],[0,-.27,.01],.034,.026).ball([0,-.275,.01],[.04,.03,.04]);
  for (const [a,l] of [[0,.24],[.55,.2],[-.55,.2],[Math.PI,.11]]) {
    const x=Math.sin(a), z=Math.cos(a);
    c.tube([[0,-.275,.01],[x*l*.5,-.268,.01+z*l*.5],[x*l,-.285,.01+z*l]],[.023,.02,.015]).limb([x*l,-.285,.01+z*l],[x*(l+.035),-.297,.01+z*(l+.035)],.011,.005,{c:'#e9d9b6',k:.008,edge:.006});
  }
  for (let i=0; i<7; i++) c.ball([0,-.02-i*.036,.03],[.028,.012,.01],{k:.012});
  return c.build({cell:.0165,box:[-.24,-.33,-.18,.24,.1,.34],shade:.5});
}
