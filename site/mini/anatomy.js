// Lichamen met spieren, botten en vingers, geboetseerd in code. In meters voor iemand van 1,80, voorkant naar +z, zijn linkerkant naar +x.
import * as THREE from 'three';
import { Clay, orb, wire } from '../clay.js';

/* Klei voor grote figuren. Per blokje ruimte onthoudt hij welke delen ertoe doen; de vorm blijft precies gelijk, het bouwen gaat veel sneller. */
const BIN=.06, HALF=BIN*.8661, sqrt=Math.sqrt;
// Zachte ruis van 0 tot 1, zonder sinussen en daardoor snel.
const chip=(i,j,k)=>{ let h=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,2147483647-1000003)|0; h=Math.imul(h^h>>>13,1274126177); return ((h^h>>>16)>>>0)/4294967296; };
export function noise(x,y,z) {
  const i=Math.floor(x), j=Math.floor(y), k=Math.floor(z); let u=x-i, v=y-j, w=z-k; u*=u*(3-2*u); v*=v*(3-2*v); w*=w*(3-2*w);
  const row=(b,c)=>{ const a=chip(i,b,c); return a+(chip(i+1,b,c)-a)*u; }, a=row(j,k), b=row(j,k+1), p=a+(row(j+1,k)-a)*v, q=b+(row(j+1,k+1)-b)*v;
  return p+(q-p)*w;
}
export class Body extends Clay {
  // Dezelfde vormen als in klei, zonder het trage Math.hypot.
  ball([px,py,pz],r,o={}) {
    const [a,b,c]=Array.isArray(r)?r:[r,r,r], m=o.rot?new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.rot)).elements:null, low=-Math.min(a,b,c), A=1/a, B=1/b, C=1/c;
    return this.add((x,y,z)=>{
      x-=px; y-=py; z-=pz;
      if (m) { const u=m[0]*x+m[1]*y+m[2]*z, v=m[4]*x+m[5]*y+m[6]*z; z=m[8]*x+m[9]*y+m[10]*z; x=u; y=v; }
      x*=A; y*=B; z*=C; const k0=sqrt(x*x+y*y+z*z); x*=A; y*=B; z*=C; const k1=sqrt(x*x+y*y+z*z);
      return k1<1e-9?low:k0*(k0-1)/k1;
    },[px,py,pz,Math.max(a,b,c)],o);
  }
  limb([ax,ay,az],b,ra,rb=ra,o={}) {
    const dx=b[0]-ax, dy=b[1]-ay, dz=b[2]-az, n=dx*dx+dy*dy+dz*dz, w=rb-ra;
    return this.add((x,y,z)=>{ x-=ax; y-=ay; z-=az; let h=(x*dx+y*dy+z*dz)/n; h=h<0?0:h>1?1:h; x-=dx*h; y-=dy*h; z-=dz*h; return sqrt(x*x+y*y+z*z)-ra-w*h; },
      [ax+dx/2,ay+dy/2,az+dz/2,sqrt(n)/2+Math.max(ra,rb)],o);
  }
  add(...a) { this.bins=null; return super.add(...a); }
  near(x,y,z) {
    const i=Math.floor(x/BIN)+512, j=Math.floor(y/BIN)+512, k=Math.floor(z/BIN)+512, key=(i*1024+j)*1024+k, bins=this.bins??=new Map();
    let list=bins.get(key);
    if (!list) {
      const X=(i-511.5)*BIN, Y=(j-511.5)*BIN, Z=(k-511.5)*BIN, d=this.sum(this.parts,X,Y,Z);
      list=this.parts.filter(p=>Math.hypot(X-p.bx,Y-p.by,Z-p.bz)-p.br-p.k-2*HALF<(p.cut?-d:d));
      bins.set(key,list);
    }
    return list;
  }
  sum(parts,x,y,z) { const all=this.parts, bump=this.bump; this.parts=parts; this.bump=null; const d=super.distance(x,y,z); this.parts=all; this.bump=bump; return d; }
  distance(x,y,z) { const d=this.sum(this.near(x,y,z),x,y,z); return this.bump?d-this.bump(x,y,z):d; }
  colorAt(x,y,z,out) { const all=this.parts; this.parts=this.near(x,y,z); super.colorAt(x,y,z,out); this.parts=all; }
  bonesAt() { return [[0,1]]; }
}
const vec=a=>new THREE.Vector3(...a), E=new THREE.Euler();
/* Een assenstelsel op een bot: Y loopt langs het bot omhoog, Z is de voorkant. */
export function frame(o,up,front) {
  const Y=vec(up).normalize(), Z=vec(front).addScaledVector(Y,-vec(front).dot(Y)).normalize(), X=Y.clone().cross(Z), base=new THREE.Matrix4().makeBasis(X,Y,Z);
  return { o,X,Y,Z,
    p:(x,y,z)=>[0,1,2].map(i=>o[i]+X.getComponent(i)*x+Y.getComponent(i)*y+Z.getComponent(i)*z),
    rot(tilt) { const m=base.clone(); if (tilt) m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt))); E.setFromRotationMatrix(m); return [E.x,E.y,E.z]; },
    matrix:()=>base.clone().setPosition(...o) };
}
export const lerp=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const sub=(a,b)=>a.map((v,i)=>v-b[i]), dist=(a,b)=>Math.hypot(...sub(a,b));
// Klei in een assenstelsel: eivorm en taps buisje.
const egg=(c,F,at,r,k,o={})=>c.ball(F.p(...at),r,{ k,...o,rot:F.rot(o.tilt) });
const bar=(c,F,a,b,ra,rb,k,o={})=>c.limb(F.p(...a),F.p(...b),ra,rb,{ k,...o });

/* Romp: P = bekken (midden op 0,975), T = borstkas (midden op 1,28). */
export function torso(c,P,T,{ cut=1 }={}) {
  const mid=lerp(P.o,T.o,.5), A=frame(mid,sub(T.o,P.o),[P.Z.x+T.Z.x,P.Z.y+T.Z.y,P.Z.z+T.Z.z]);
  egg(c,T,[0,.0,-.008],[.148,.2,.106],.05); egg(c,T,[0,.115,-.012],[.172,.085,.086],.05);
  egg(c,A,[0,0,-.004],[.126,.17,.088],.05); egg(c,P,[0,-.03,-.004],[.155,.105,.1],.05);
  for (const s of [-1,1]) {
    egg(c,T,[s*.122,.0,-.032],[.05,.155,.066],.04,{ tilt:[0,0,-s*.17] });                      // brede rugspier
    egg(c,T,[s*.082,.075,.07],[.092,.066,.036],.02*cut,{ tilt:[-.16,s*.36,s*.2] });               // borstspier
    bar(c,T,[s*.115,.09,.062],[s*.178,.15,.02],.036,.036,.04);                                    // en zijn aanhechting bij de schouder
    egg(c,T,[s*.075,.06,-.08],[.062,.095,.03],.035,{ tilt:[0,0,s*.2] });                          // schouderblad
    bar(c,T,[s*.03,.3,-.032],[s*.165,.2,-.018],.036,.036,.06);                                    // monnikskap
    bar(c,T,[s*.016,.198,.058],[s*.165,.215,.012],.0075,.0085,.024);                              // sleutelbeen
    for (let i=0;i<3;i++) egg(c,A,[s*.0325,.1-i*.052,.079-.003*i],[.032,.026,.016],.013*cut);      // buikspieren
    for (let i=0;i<3;i++) egg(c,T,[s*(.12-.007*i),-.045-i*.034,.048-.003*i],[.03,.0125,.0165],.026,{ tilt:[0,s*.6,s*.5] }); // zaagspieren
    egg(c,A,[s*.104,-.055,.012],[.041,.078,.066],.035);                                           // schuine buikspier
    egg(c,P,[s*.078,-.07,-.058],[.086,.095,.07],.035);                                            // bil
    bar(c,P,[s*.142,.035,.035],[s*.05,-.065,.076],.017,.012,.05);                                  // liesplooi
  }
  egg(c,A,[0,-.085,.07],[.06,.064,.024],.035);
  c.limb(T.p(0,.1,-.122),A.p(0,-.06,-.102),.012,.012,{ cut:true,k:.035 });
  c.limb(T.p(0,.13,.122),T.p(0,.0,.116),.006,.006,{ cut:true,k:.022 });
  c.ball(A.p(0,-.066,.1),[.006,.009,.012],{ cut:true,k:.008 });
  return A;
}

/* Nek van de romp naar het hoofd H, met de twee schuine spieren naar de halskuil. */
export function neck(c,T,H,{ thick=1 }={}) {
  c.limb(T.p(0,.17,-.03),H.p(0,-.045,-.022),.066*thick,.054*thick,{ k:.04 });
  for (const s of [-1,1]) c.limb(H.p(s*.056,-.03,-.026),T.p(s*.018,.215,.05),.014,.0105,{ k:.02 });
  c.ball(lerp(H.p(0,-.1,.03),T.p(0,.21,.05),.4),[.011,.015,.01],{ k:.03 });
  c.ball(T.p(0,.222,.068),[.012,.012,.012],{ cut:true,k:.018 });
}

/* Been: heup, knie, enkel; front = waar de knie heen wijst; s = +1 voor zijn linkerbeen. fat maakt de spieren dikker of dunner. */
export function leg(c,hip,knee,ankle,front,s,{ fat=1,foot=true,toes,o={} }={}) {
  const U=frame(knee,sub(hip,knee),front), L=frame(ankle,sub(knee,ankle),front), u=dist(hip,knee), l=dist(knee,ankle), f=fat, q={ ...o };
  bar(c,U,[0,u,0],[0,.02,0],.078*f,.046*f,.04,q);
  egg(c,U,[s*.004,u*.58,.03],[.05*f,.17,.05*f],.03,q);                                       // rechte dijspier
  egg(c,U,[s*.044,u*.5,.008],[.042*f,.165,.05*f],.025,q);                                     // buitenkant
  egg(c,U,[-s*.03,.085,.026],[.031*f,.06,.031*f],.02,{ ...q,tilt:[0,0,s*.22] });                // druppel boven de knie
  egg(c,U,[s*.03,.09,.026],[.024*f,.055,.026*f],.02,q);
  egg(c,U,[-s*.035,u*.78,-.012],[.045*f,.13,.058*f],.04,q);                                    // binnenkant
  egg(c,U,[0,u*.5,-.038],[.054*f,.17,.045*f],.03,q);                                           // achterkant
  c.ball(knee,[.045*f,.045*f,.046*f],{ k:.02,...q });
  egg(c,U,[0,.0,.04],[.024,.03,.017],.014,q);                                                // knieschijf
  bar(c,L,[0,l-.045,.034],[0,l-.07,.03],.013,.012,.02,q);
  bar(c,L,[0,l,0],[0,.03,0],.041*f,.026,.03,q);
  egg(c,L,[-s*.02,l*.7,-.032],[.034*f,.105,.036*f],.028,q); egg(c,L,[s*.022,l*.735,-.026],[.031*f,.09,.034*f],.028,q); // kuit
  egg(c,L,[s*.016,l*.6,.016],[.023*f,.13,.024*f],.02,q);                                      // scheenspier
  bar(c,L,[0,.12,-.03],[0,.0,-.042],.012,.013,.022,q);                                       // achillespees
  c.ball(L.p(-s*.024,.004,.004),.0145,{ k:.02,...q }); c.ball(L.p(s*.025,-.008,-.006),.0135,{ k:.02,...q });
  if (foot) bareFoot(c,ankle,toes||front,s,q);
}
/* Blote voet; dir = waar de tenen heen wijzen (mag schuin omlaag). De zool ligt 8 cm onder de enkel. */
export function bareFoot(c,ankle,dir,s,o={}) {
  const Z=vec(dir).normalize(), side=vec([0,1,0]).cross(Z).normalize(), Y=Z.clone().cross(side), up=[Y.x,Y.y,Y.z], F=frame(sub(ankle,up.map(v=>v*.08)),up,dir);
  egg(c,F,[0,.034,-.05],[.031,.034,.036],.02,o); bar(c,F,[0,.075,.0],[s*-.006,.036,.11],.034,.022,.03,o); bar(c,F,[s*.008,.028,-.03],[s*.02,.022,.1],.026,.019,.025,o);
  bar(c,F,[-s*.024,.024,.13],[s*.034,.017,.106],.0225,.017,.02,o);
  [[-.027,.182,.0135,.0135],[-.0055,.187,.0098,.0095],[.0105,.18,.0092,.0088],[.0255,.169,.0088,.0082],[.0395,.153,.0085,.008]].forEach(([x,z,r,r2])=>{
    bar(c,F,[s*x*.92,.022,z-.045],[s*x,.0185,z-.018],r,r,.008,o); c.limb(F.p(s*x,.0185,z-.018),F.p(s*x,.0115,z),r,r2,{ k:.005,...o });
  });
  return F;
}

/* Arm tot aan de pols; front = kant van de biceps. */
export function arm(c,shoulder,elbow,wrist,front,s,{ fat=1,o={} }={}) {
  const U=frame(elbow,sub(shoulder,elbow),front), L=frame(wrist,sub(elbow,wrist),front), u=dist(shoulder,elbow), l=dist(elbow,wrist), f=fat, q={ ...o };
  egg(c,U,[s*.012,u-.03,0],[.055*f,.085,.058*f],.03,q); bar(c,U,[0,u-.01,0],[0,.02,0],.045*f,.033*f,.03,q);
  egg(c,U,[0,u*.47,.02],[.034*f,.088,.034*f],.016,q); egg(c,U,[0,u*.55,-.022],[.036*f,.1,.034*f],.02,q); egg(c,U,[s*.02,u*.4,-.012],[.024*f,.08,.028*f],.02,q);
  c.ball(U.p(0,.0,-.022),[.021,.022,.018],{ k:.02,...q });
  bar(c,L,[0,l,0],[0,.02,0],.035*f,.0215,.03,q);
  egg(c,L,[s*.013,l*.77,.012],[.029*f,.085,.029*f],.02,q); egg(c,L,[-s*.013,l*.75,-.004],[.029*f,.09,.03*f],.02,q);
  bar(c,L,[0,.03,0],[0,-.035,0],.022,.0165,.02,q); c.ball(L.p(0,.016,0),[.0245,.03,.0195],{ k:.022,...q });
}

/* Hand: W = assenstelsel op de pols, Y naar de vingers, Z = kant van de handpalm; s = +1 als de duim aan +X zit.
   curl = hoe ver elke vinger krult (0 recht, 1 vuist), thumb = [krul, spreiding]. */
export function hand(c,W,s,{ curl=[.3,.35,.4,.45],thumb=[.3,.5],spread=.06,size=1,stub,o={} }={}) {
  const z=size, q={ edge:.004,...o };
  c.limb(stub||W.p(0,-.05,0),W.p(0,.014,0),.013*z,.0215*z,{ k:.015,...q });
  c.slab(W.p(0,.052*z,.0),[.078*z,.085*z,.026*z],.013*z,{ k:.014,...q,rot:W.rot() });
  egg(c,W,[s*.024*z,.032*z,.011*z],[.018*z,.03*z,.015*z],.012,q); egg(c,W,[-s*.026*z,.036*z,.009*z],[.013*z,.03*z,.012*z],.012,q);
  [[.029,.092,.044,.0095],[.0095,.097,.048,.0098],[-.0105,.093,.045,.0093],[-.029,.084,.036,.0082]].forEach(([x,y,len,r],i)=>{
    const turn=(x/.03)*spread, up=[Math.sin(turn)*s,Math.cos(turn)]; let p=[s*x*z,y*z,-.001*z], a=0;
    const from=[s*x*.9*z,(y-.03)*z,-.002*z]; c.limb(W.p(...from),W.p(...p),r*z*1.05,r*z*1.04,{ k:.008,...q });
    [1,.68,.55].forEach((part,j)=>{ a+=curl[i]*[1.25,1.75,1.1][j]; const L=len*part*z, to=[p[0]+up[0]*Math.cos(a)*L,p[1]+up[1]*Math.cos(a)*L,p[2]+Math.sin(a)*L]; c.limb(W.p(...p),W.p(...to),r*z*(1-.04*j),r*z*(.95-.05*j),{ k:.0035,...q }); p=to; });
  });
  let p=[s*.026*z,.016*z,.008*z], a=thumb[1], b=.35;
  [.042,.034,.027].forEach((L,j)=>{ if (j) { a-=thumb[0]*.75; b+=thumb[0]*.5; } const to=[p[0]+s*Math.sin(a)*Math.cos(b*.6)*L*z,p[1]+Math.cos(a)*L*z,p[2]+Math.sin(b)*L*z*.8]; c.limb(W.p(...p),W.p(...to),(.0135-.0013*j)*z,(.0122-.0013*j)*z,{ k:.006,...q }); p=to; });
}

/* Hoofd zonder haar, midden tussen de oren op 0; kin op -.115, kruin op +.12. De ogen zelf komen er los in, zie eyes(). */
export function skull(c,{ jaw=1,nose=1,lips,brow=1,cheek=1 }={}) {
  c.ball([0,.036,-.014],[.0745,.083,.091],{ k:.03 }).ball([0,-.02,.018],[.06,.08,.066],{ k:.03 }).ball([0,.034,.03],[.064,.058,.056],{ k:.03 });
  c.limb([.053*jaw,-.036,-.008],[.03*jaw,-.086,.046],.021,.019,{ both:true,k:.028 }).ball([0,-.093,.063],[.024*jaw,.0175,.018],{ k:.02 }).ball([.031,-.042,.052],[.027,.032,.026],{ both:true,k:.024 });
  c.ball([.043*cheek,-.012,.053],[.021,.015,.02],{ both:true,k:.024 }).limb([.047,.0225,.0615],[.013,.0225,.082],.0085*brow,.0095*brow,{ both:true,k:.014 });
  c.ball([.0315,.004,.0885],[.0175,.0095,.0115],{ both:true,cut:true,k:.013 });
  c.limb([0,.024,.0815],[0,-.022,.1035],.0072*nose,.0092*nose,{ k:.01 }).ball([0,-.0275,.1045],[.0105*nose,.0095,.0105],{ k:.007 }).ball([.0118*nose,-.0305,.0945],[.0068,.0065,.0092],{ both:true,k:.007 });
  c.ball([.0062,-.0375,.0985],[.003,.0025,.0045],{ both:true,cut:true,k:.003 });
  const l=lips?{ c:lips,edge:.0025 }:{};
  c.ball([0,-.057,.075],[.03,.021,.0175],{ k:.016 }).limb([0,-.04,.095],[0,-.05,.093],.0028,.004,{ cut:true,k:.007 });
  c.limb([.0205,-.0595,.0805],[.005,-.0545,.0925],.0032,.0058,{ both:true,k:.0055,...l }).limb([.0165,-.0645,.083],[0,-.0675,.0915],.004,.0072,{ both:true,k:.005,...l });
  c.limb([.0235,-.0598,.0865],[0,-.0605,.0995],.0012,.0016,{ both:true,cut:true,k:.004 }).ball([0,-.0785,.0925],[.014,.005,.0075],{ cut:true,k:.012 });
  c.ball([.0755,-.002,-.008],[.0085,.0305,.0185],{ both:true,k:.007,rot:[-.18,.42,.1] }).ball([.0845,.0015,-.003],[.0055,.0185,.0095],{ both:true,cut:true,k:.005,rot:[-.18,.42,.1] });
  return c.limb([0,-.03,-.024],[0,-.09,-.03],.052,.036,{ k:.02 });
}
// Het gezicht krijgt fijnere mazen dan de achterkant van het hoofd.
export const headShape=(c,{ fine=.0042,rough=.0085,shade=.85 }={})=>[c.build({ cell:rough,box:[-.105,-.16,-.13,.105,.14,.045],shade }),c.build({ cell:fine,box:[-.074,-.118,.034,.074,.075,.12],shade })];
/* Oogbol met een boven- en onderlid; look = [opzij, omhoog]. */
export function eyes({ lid,white='#fbf6ec',iris='#2a1b18',ball=.0132,look=[0,0],open=1 }) {
  const L=[];
  for (const s of [-1,1]) {
    const x=s*.0315, y=.0035, z=.0655, h=.0084*open;
    L.push([orb(x,y,z,ball,ball,ball,[0,0,0],18),white,{ gloss:iris?.7:.2 }]);
    if (iris) L.push([orb(x+look[0]*.006,y+look[1]*.005,z+ball*.62,.0066,.007,.006,[0,0,0],14),iris,{ gloss:1 }]);
    const arc=(up,r)=>[-1,-.6,-.2,.2,.6,1].map(q=>{ const X=q*.0142, Y=up*h*Math.sqrt(1-q*q*.98)-.0008*q*s; return [x+X,y+Y,z+Math.sqrt(Math.max(.00001,(ball+r*.35)**2-X*X*.8-Y*Y))]; });
    L.push([wire(arc(1,.0026),.0029,7,16),lid,{ gloss:0 }],[wire(arc(-.8,.0012),.002,7,16),lid]);
  }
  return L;
}
export const place=(g,F,scale=1)=>g.applyMatrix4(F.matrix().scale(new THREE.Vector3(scale,scale,scale)));
export { egg,bar };
