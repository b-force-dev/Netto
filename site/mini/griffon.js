/* Vale gier in meters, kop naar +z, rug naar +y. Elke veer is een los blaadje met schacht en baarden, en kent twee houdingen:
   zwevend met gespreide vleugels en zittend met de vleugels langs het lijf. fold (0..1) schuift daartussen. */
import * as THREE from 'three';
import { Clay, orb } from '../clay.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { noise } from './anatomy.js';
import { shadows } from './optics.js';

const rgb=c=>new THREE.Color(c).toArray(), PITCH=-.80, { sin,cos,sqrt,max,min,abs }=Math;
const TAWNY=rgb('#a87f50'), SAND=rgb('#c39a66'), UMBER=rgb('#7a5838'), QUILL=rgb('#2d231d'), CREAM=rgb('#f6efe0'), GREY=rgb('#83807b');
const sit=new THREE.Matrix4().makeRotationX(PITCH);
export const PERCH=.47; // hoogte van de heup boven de steen als hij zit

/* Verzamelbak: vorm in twee houdingen. feat = [dwars -1..1, langs 0..1, soort, toeval], size = [halve breedte, lengte], limb = [deel, plek op de vleugel]. */
class Plumage {
  p=[]; q=[]; n=[]; m=[]; c=[]; f=[]; s=[]; l=[]; i=[]; fluff=[];
  /* fly en sit: [plek, normaal, richting van de punt]. soort 0 dekveer, 1 slagpen, 2 dons. */
  feather({ long,wide,color,kind=0,fly,rest=fly,limb=[0,0],rows=5,cols=2,point=.7,foot=.5,dome=.16,bend=0,sag=0,seed=0 }) {
    const base=this.p.length/3, F=[fly,rest].map(([o,n,d])=>{ const D=d.clone().normalize(), N=n.clone().addScaledVector(D,-n.dot(D)).normalize(); return [o,N,D,D.clone().cross(N)]; }), k=.90+.2*rnd(seed*3+1), r=rnd(seed*7+2), I=kind!==1&&long<.105?this.fluff:this.i;
    for (let i=0; i<=rows; i++) { const t=1-(1-i/rows)**1.5, tip=t<point?1:sqrt(max(0,1-((t-point)/(1-point))**2)), w=wide/2*(foot+(1-foot)*min(1,t*3.2)**.7)*(i===rows?.10:tip);
      for (let j=0; j<=cols; j++) { const u=j/cols*2-1; F.forEach(([o,N,D,X],h)=>{ const b=h?sag:bend, y=dome*wide*(1-u*u)*(1-.4*t)+b*t*t*long; const P=h?this.q:this.p, M=h?this.m:this.n; P.push(o.x+X.x*u*w+N.x*y+D.x*t*long,o.y+X.y*u*w+N.y*y+D.y*t*long,o.z+X.z*u*w+N.z*y+D.z*t*long); const e=u*dome*2.4, c=-2*b*t, vx=N.x+X.x*e+D.x*c, vy=N.y+X.y*e+D.y*c, vz=N.z+X.z*e+D.z*c, l=1/(sqrt(vx*vx+vy*vy+vz*vz)||1); M.push(vx*l,vy*l,vz*l); });
        this.c.push(color[0]*k,color[1]*k,color[2]*k); this.f.push(u,t,kind,r); this.s.push(w,long); this.l.push(...limb); if (i<rows&&j<cols) { const a=base+i*(cols+1)+j, b=a+cols+1; I.push(a,a+1,b,a+1,b+1,b); } } }
    return this;
  }
  // Een vaste vorm met een plek voor elke houding. soort 3 = huid en hoorn, 4 = donzig vel.
  solid(g,color,fly,rest=fly,{ kind=3,limb=[0,0],gloss=0 }={}) {
    const base=this.p.length/3, P=g.attributes.position, N=g.attributes.normal, C=g.attributes.color, G=g.attributes.aGloss, col=color&&(Array.isArray(color)?color:rgb(color)), a=V();
    for (let i=0; i<P.count; i++) { for (const [M,p,n] of [[fly,this.p,this.n],[rest,this.q,this.m]]) { a.fromBufferAttribute(P,i).applyMatrix4(M); p.push(a.x,a.y,a.z); a.fromBufferAttribute(N,i).transformDirection(M); n.push(a.x,a.y,a.z); } this.c.push(...(col||[C.getX(i),C.getY(i),C.getZ(i)])); this.f.push(0,0,kind,G?G.getX(i):gloss); this.s.push(1,1); this.l.push(...limb); }
    if (g.index) for (const i of g.index.array) this.i.push(base+i); else for (let i=0; i<P.count; i++) this.i.push(base+i); return this;
  }
  // Kleine veertjes staan vooraan in de lijst: de schaduw slaat ze over. Huid over ringen; at(i,j) geeft voor beide houdingen een punt.
  skin(A,B,at,color,{ kind=4,limb=()=>[0,0] }={}) {
    const base=this.p.length/3, g=[0,1].map(h=>{ const pos=[], idx=[]; for (let i=0; i<=A; i++) for (let j=0; j<=B; j++) { const v=at(i/A,j/B)[h]; pos.push(v.x,v.y,v.z); if (i<A&&j<B) { const a=i*(B+1)+j, b=a+B+1; idx.push(a,b,a+1,a+1,b,b+1); } } const q=new THREE.BufferGeometry(); q.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); q.setIndex(idx); q.computeVertexNormals(); return q; });
    this.p.push(...g[0].attributes.position.array); this.q.push(...g[1].attributes.position.array); this.n.push(...g[0].attributes.normal.array); this.m.push(...g[1].attributes.normal.array);
    for (let i=0; i<=A; i++) for (let j=0; j<=B; j++) { this.c.push(...(typeof color==='function'?color(i/A,j/B):color)); this.f.push(0,0,kind,0); this.s.push(1,1); this.l.push(...limb(i/A,j/B)); } for (const i of g[0].index.array) this.i.push(base+i); return this;
  }
  done() { const g=new THREE.BufferGeometry(); for (const [k,a,n] of [['position',this.p,3],['normal',this.n,3],['pos2',this.q,3],['nor2',this.m,3],['color',this.c,3],['feat',this.f,4],['size',this.s,2],['limb',this.l,2]]) g.setAttribute(k,new THREE.Float32BufferAttribute(a,n)); g.setIndex([...this.fluff,...this.i]); g.userData.fluff=this.fluff.length; return g; }
}

/* ---------- lijf ---------- */
const PROFILE=[[-.44,.020,.016],[-.38,.062,.045],[-.28,.112,.088],[-.14,.150,.128],[.02,.168,.150],[.16,.160,.150],[.27,.122,.122],[.35,.074,.078],[.40,.052,.052]];
const girth=(z,k)=>{ let i=1; while (i<PROFILE.length-1&&PROFILE[i][0]<z) i++; const a=PROFILE[i-1], b=PROFILE[i], t=max(0,min(1,(z-a[0])/(b[0]-a[0]))); return a[k]+(b[k]-a[k])*(t*t*(3-2*t)*.4+t*.6); };
const hull=(a,z,o=0)=>V(sin(a)*(girth(z,1)+o),cos(a)*(girth(z,2)+o)-.012,z), out=(a,z)=>V(sin(a)/max(.03,girth(z,1)),cos(a)/max(.03,girth(z,2)),(girth(z-.03,1)-girth(z+.03,1))/.06/max(.03,girth(z,1))).normalize();
const both=([o,n,d],M=sit)=>[o.clone().applyMatrix4(M),n.clone().transformDirection(M),d.clone().transformDirection(M)];
const NECK=[[[0,.012,.27],[0,.018,.36],[0,.034,.44],[0,.044,.54]],[[0,.19,.16],[0,.265,.272],[0,.335,.300],[0,.415,.300]]].map(l=>new THREE.CatmullRomCurve3(l.map(p=>V(...p))));
export const HEAD=[new THREE.Vector3(0,.052,.555),new THREE.Vector3(0,.448,.332)];

function* trunk(P) {
  const back=(a,z)=>{ const k=noise(sin(a)*4,z*9,3); return [TAWNY,UMBER,SAND].reduce((s,c,i)=>s.map((v,j)=>v+c[j]*[.5,.5-.5*k,.5*k][i]),[0,0,0]); };
  P.skin(26,24,(s,j)=>{ const p=hull(j*tau,-.44+.76*s); return [p,p.clone().applyMatrix4(sit)]; },UMBER);
  let q=0; for (let r=0; r<25; r++) { const z=-.375+r*.0300, n=Math.round(15+17*girth(z,1)/.168); for (let i=0; i<n; i++) { q++; const a=((i+(r%2)*.5)/n*2-1)*Math.PI+.06*(rnd(q)-.5), low=smooth(1.2,2.4,abs(a)), long=(.078-.018*max(0,z)/.35)*(1+.25*low)*(.9+.25*rnd(q*3)), fly=[hull(a,z,.001),out(a,z),hull(a,z-.05).sub(hull(a,z)).multiplyScalar(20).add(V(0,-.05*low,0)).addScaledVector(out(a,z),.13)]; P.feather({ long,wide:.050*(1-.25*low),color:back(a,z).map((v,k)=>v*(1-.10*low)+SAND[k]*.10*low),kind:low>.5?5:0,fly,rest:both(fly),rows:4,cols:2,point:.55,seed:q }); } }
  yield;
  // Staart: twaalf brede, donkere pennen met dekveren erover.
  for (let i=0; i<12; i++) { const k=i/11*2-1, y=.012-.0035*abs(k)*6, fly=[V(k*.045,y+.002*(i%2),-.36),V(k*.22,1,0),V(k*.74,-.02,-1)], rest=both([V(k*.030,y+.0025*i-.01,-.35),V(k*.6,1,0),V(k*.13,.06,-1)]); P.feather({ long:.33-.035*k*k,wide:.074,color:QUILL,kind:1,fly,rest,rows:7,cols:2,point:.86,seed:900+i }); }
  for (let r=0; r<3; r++) for (let i=0; i<9; i++) { const k=i/8*2-1, fly=[V(k*.050,.030-.012*k*k+.006*r,-.315+.035*r),V(k*.4,1,0),V(k*.42,-.02,-1)], rest=both([V(k*.044,.032-.016*k*k+.006*r,-.315+.035*r),V(k*.6,1,0),V(k*.12,-.02,-1)]); P.feather({ long:.13-.018*r,wide:.056,color:r?TAWNY:UMBER,fly,rest,rows:4,point:.6,seed:930+r*9+i }); }
  yield;
  // Hals: wit dons, en onderaan de kraag.
  const ring=(h,s,a,r)=>{ const c=NECK[h].getPoint(s), t=NECK[h].getTangent(s), X=V(1,0,0), U=t.clone().cross(X).normalize(), d=X.multiplyScalar(sin(a)).addScaledVector(U,-cos(a)); return [c.addScaledVector(d,r),d,t]; };
  const thick=s=>.060-.030*smooth(0,.72,s);
  P.skin(14,18,(s,j)=>[0,1].map(h=>ring(h,s,-j*tau,thick(s))[0]),CREAM.map(v=>v*.86));
  for (let r=0; r<15; r++) for (let i=0; i<19; i++) { const s=.97-r*.056, a=(i+(r%2)*.5)/19*tau; q++; const [A,B]=[0,1].map(h=>{ const [p,d,t]=ring(h,s,a,thick(s)-.004); return [p,d,t.clone().negate().addScaledVector(d,.32)]; }); P.feather({ long:.034+.014*rnd(q),wide:.021,color:CREAM,kind:2,fly:A,rest:B,rows:3,point:.4,seed:q }); }
  yield;
  for (let r=0; r<9; r++) for (let i=0; i<34; i++) { const a=(i+(r%2)*.5+.5*rnd(i+r*31))/34*tau; q++; const e=1.10-.10*r, [A,B]=[0,1].map(h=>{ const [p,d,t]=ring(h,.36-.034*r,a,.034+.0055*r); return [p,d.clone().addScaledVector(t,.8),d.clone().multiplyScalar(e*(h?.72:.85)).addScaledVector(t,-(.40+.05*r))]; }); P.feather({ long:(.070+.052*rnd(q*5))*(1+.03*r),wide:.036,color:CREAM.map((v,k)=>v*(1-.05*rnd(q)*(k+1)*.6)),kind:2,fly:A,rest:B,rows:5,point:.30,bend:.16,sag:-.18,seed:q }); }
  yield;
  // Schouderveren: lang en licht, over de aanzet van de vleugels.
  for (const s of [-1,1]) for (let r=0; r<5; r++) for (let i=0; i<7; i++) { q++; const a=s*(.42+.105*i), z=.185-.052*r-.010*i, fly=[hull(a,z,.006+.002*(4-r)),out(a,z),V(s*.13,-.02,-1)], rest=both([hull(s*(.30+.11*i),z,.034+.004*(4-r)),out(s*(.30+.11*i),z),V(-s*.06,.03,-1)]); P.feather({ long:.115+.020*r,wide:.056,color:r>2?UMBER:TAWNY,fly,rest,rows:5,cols:2,point:.62,bend:-.10,sag:-.04,seed:q }); }
}
const smooth=(a,b,x)=>{ const t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t); };

/* ---------- vleugel ---------- : EDGE is de voorrand van schouder tot vingertop, q de afstand naar achteren. */
const EDGE=new THREE.CatmullRomCurve3([V(.085,.045,.200),V(.26,.066,.225),V(.46,.086,.262),V(.66,.100,.300),V(.82,.106,.292),V(.96,.108,.232),V(1.03,.108,.168)]);
const thick=t=>.040*(1-.62*t), over=(t,q)=>thick(t)*(sqrt(min(1,q/.045))*max(0,1-q/.34)**1.3);
function* wing(P,s) {
  const M=v=>V(v.x*s,v.y,v.z), T=t=>EDGE.getTangent(t), B=t=>{ const d=T(t); return V(d.z*.55,0,-abs(d.x)-.35).normalize(); }, limb=x=>[1,s*max(.001,(x-.085)/1.35)];
  const top=(t,q,o=0)=>EDGE.getPoint(t).addScaledVector(B(t),q).add(V(0,over(t,q)+o,0)), hide=V(s*.05,.02,.02).applyMatrix4(sit);
  // Huid van de arm: bol van boven, plat en licht van onder.
  P.skin(18,12,(t,j)=>{ const a=j*tau, q=.105*(1-cos(a))*(1-.35*t), p=EDGE.getPoint(t*.985).addScaledVector(B(t),q); p.y+=j<.5?over(t,q)*sin(a)**.4*.62-.006*sin(a):-thick(t)*.38*abs(sin(a))**.6; return [M(p),hide]; },(t,j)=>j<.5?UMBER:SAND,{ limb:(t,j)=>limb(EDGE.getPoint(t*.985).addScaledVector(B(t),.105*(1-cos(j*tau))*(1-.35*t)).x) });
  // Gevouwen paneel langs het lijf: k loopt van de rug (0) naar de flank (1).
  const tuck=(k,z,o,lean=-.10,turn=0)=>{ const a=.30+1.42*k, w=.166+o-max(0,z-.14)**2*4.6, h=.150+o-max(0,z-.14)**2*4.4, p=V(sin(a)*w,cos(a)*h-.012,z), n=V(sin(a)/w,cos(a)/h,max(0,z-.13)*9+turn).normalize(), d=V(-cos(a)*lean*-1,sin(a)*lean*1.0,-1); return both([M(p),M(n),M(d)]); };
  const put=(o,p,n,d,rest,x)=>P.feather({ ...o,fly:[M(p),M(n),M(d)],rest,limb:limb(x??p.x) });
  yield;
  // Tien handpennen; de buitenste zes staan als losse vingers en buigen omhoog.
  for (let i=0; i<10; i++) { const k=i/9, t=.70+.295*k, a=.24+1.18*k**.92, p=top(t,.030+.018*(1-k),-.010-.0022*i), long=.405+.125*sin(k*2.5)-.05*max(0,k-.75)*4; put({ long,wide:.074-.021*smooth(.2,.75,k),color:QUILL,kind:1,rows:11,cols:4,point:.80,foot:.55,dome:.10,bend:.045+.13*k,sag:-.02,seed:s*50+400+i },p,V(.10,1,.05),V(sin(a),.015+.035*k,-cos(a)),tuck(.93-.10*k,-.075-.020*i,.004+.0014*i,-.24),p.x+.1); }
  // Armpennen en de korte pennen bij het lijf.
  for (let i=0; i<23; i++) { const k=i/22, t=.03+.665*k, p=top(t,.075,-.018-.0008*i), a=.03+.25*k; put({ long:.350+.040*k-.05*(1-k)**3,wide:.078,color:QUILL.map((v,j)=>v+(UMBER[j]-v)*.35*(1-k)**2),kind:1,rows:8,cols:3,point:.84,dome:.10,bend:-.03,seed:s*50+430+i },p,V(.12,1,0),V(sin(a),-.02,-cos(a)),tuck(.06+.86*k,.035-.03*k,.016+.0009*(22-i),-.16)); }
  yield;
  // Dekveren: grote, middelste en daarna steeds kleinere rijen tot op de voorrand.
  const row=(n,from,to,q,long,wide,color,o,z,sit,r)=>{ for (let i=0; i<n; i++) { const k=i/(n-1), t=from+(to-from)*k, p=top(t,q*(1-.32*smooth(.55,1,t)),o+.0012*(i%2)), a=.05+.30*k+.75*smooth(.72,1,t); const c=typeof color==='function'?color(k,i):color; put({ long:long*(1-.30*smooth(.70,1,t))*(.94+.14*rnd(i*3+r)),wide,color:c,rows:5,cols:2,point:.60,dome:.17,bend:.02,seed:s*50+500+r*40+i },p,V(.07,1,-.05),V(sin(a),-.035,-cos(a)),tuck(.03+.93*k,z-.035*k,sit+.0010*(i%2),-.10)); } };
  const tone=(a,b)=>(k,i)=>a.map((v,j)=>v+(b[j]-v)*(.65*rnd(i*13+a[0]*99)));
  row(27,.0,.965,.066,.170,.066,(k,i)=>UMBER.map((v,j)=>v*.92+(TAWNY[j]-v)*.35*rnd(i*5)),-.004,.100,.040,0);
  row(29,.0,.975,.050,.112,.056,tone(TAWNY,UMBER),.002,.150,.049,1); row(31,.0,.98,.041,.084,.049,tone(TAWNY,SAND),.005,.185,.056,2); row(33,.0,.985,.033,.068,.043,tone(SAND,TAWNY),.0065,.212,.061,3); row(35,.0,.99,.025,.056,.038,tone(SAND,TAWNY),.008,.236,.064,4); row(37,.0,.99,.017,.046,.034,tone(SAND,TAWNY),.0085,.256,.065,5); row(39,.0,.99,.009,.038,.030,tone(SAND,CREAM),.0085,.272,.064,6); row(41,.0,.99,.002,.030,.026,tone(SAND,CREAM),.0065,.286,.060,7);
  yield;
  // Voorrand: veertjes die eromheen krullen en naar de top wijzen.
  for (let r=0; r<3; r++) for (let i=0; i<46; i++) { const t=.01+.975*(i+r*.33)/46, y=.55-.75*r, n=V(0,y,1).normalize(), p=EDGE.getPoint(t).add(V(0,.004-.010*r*(1-.5*t),.003-.004*r)), d=T(t).addScaledVector(B(t),.55+.15*r).addScaledVector(n,.10); put({ long:.050,wide:.030,color:tone(SAND,r>1?SAND:TAWNY)(0,i+r*50),rows:4,cols:2,point:.55,seed:s*50+1000+r*50+i },p,n,d,tuck(.05+.9*i/45,.292+.006*r,.052-.006*r)); }
  // Onderkant: twee lichte rijen, te zien als hij klappert.
  for (let r=0; r<3; r++) for (let i=0; i<24; i++) { const k=i/23, t=.02+.95*k, p=EDGE.getPoint(t).addScaledVector(B(t),.115-.030*r).add(V(0,-thick(t)*.32-.003*r,0)), a=.05+.30*k+.75*smooth(.72,1,t); put({ long:.125-.028*r,wide:.055,color:r?SAND:TAWNY,rows:4,cols:2,point:.6,seed:s*50+800+r*30+i },p,V(0,-1,0),V(sin(a),-.05,-cos(a)),[hide,V(0,1,0),V(0,.2,-1).multiplyScalar(.01)]); }
}

/* ---------- poten ---------- : voet op y=0, heup op y=.33. */
function* foot() {
  const c=new Clay(GREY,.012); c.limb([0,.03,0],[0,.155,-.015],.0135,.0125).ball([0,.028,0],[.020,.016,.020]);
  for (const [a,l,r] of [[0,.082,.0095],[.62,.066,.0085],[-.62,.066,.0085],[Math.PI-.25,.045,.0085]]) { const x=sin(a), z=cos(a), e=l+.004; c.tube([[0,.026,0],[x*l*.5,.022,z*l*.5],[x*l,.012,z*l]],[r*1.15,r,r*.85],{ k:.008 }).tube([[x*e,.013,z*e],[x*(l+.020),.012,z*(l+.020)],[x*(l+.031),-.002,z*(l+.031)]],[r*.62,r*.45,.0014],{ c:'#1e1a19',k:.004,edge:.003 }); }
  for (let i=0; i<7; i++) c.ball([0,.045+i*.015,.010],[.0125,.0052,.006],{ k:.004 });
  return yield* c.sculpt({ cell:.0052,box:[-.10,-.012,-.10,.10,.18,.125],shade:.6 });
}
function* legs(P) {
  const g=yield* foot();
  for (const s of [-1,1]) { const hip=V(s*.072,-.085,-.13), F=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(1.50,0,s*.05)).setPosition(hip).multiply(new THREE.Matrix4().makeTranslation(0,-.31,0)), R=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0,s*.22,0)).setPosition(s*.085,-PERCH,.055);
    P.solid(g,null,F,R,{ limb:[2,0] });
    P.solid(orb(s*.066,-.205,.012,.050,.112,.066,[0,0,0],16),TAWNY,new THREE.Matrix4().makeTranslation(-s*.02,.10,-.10).multiply(new THREE.Matrix4().makeScale(.8,.4,.8)),new THREE.Matrix4(),{ kind:4,limb:[2,0] });
    // Broek van lange, zachte veren over het scheenbeen.
    for (let r=0; r<10; r++) for (let i=0; i<14; i++) { const a=(i+(r%2)*.5)/14*tau, y=.110+.021*r, w=.020+.0072*min(r,7), o=V(sin(a)*w,y+.045,cos(a)*w*1.15-.018-.004*r), n=V(sin(a),.25,cos(a)), d=V(sin(a)*.16,-1,cos(a)*.16); P.feather({ long:.062,wide:.027,color:r%2?SAND:TAWNY,kind:5,fly:both([o,n,d],F),rest:both([o,n,d],R),limb:[2,0],rows:4,point:.5,seed:s*77+1300+r*11+i }); } }
}

/* ---------- kop ---------- : midden van de schedel op 0, tien keer zo groot gemodelleerd. */
function* face(P,scale) {
  const S=new THREE.Matrix4().makeScale(scale,scale,scale), c=new Clay('#efe6d6',.10), HORN='#cdb98e', CERE='#5e6a78';
  c.ball([0,.06,-.06],[.30,.29,.40]).ball([0,.02,.22],[.24,.23,.28]).ball([0,-.04,-.24],[.25,.27,.26]).ball([0,-.10,.10],[.22,.18,.34]);
  c.limb([.10,.19,.36],[.235,.215,.04],.050,.066,{ both:true,k:.05 }).ball([.225,.075,.170],[.085,.090,.105],{ both:true,cut:true,k:.05 });
  c.limb([0,.075,.38],[0,.060,.60],.180,.150,{ c:CERE,k:.05,edge:.03 }).ball([.112,.110,.575],[.022,.040,.050],{ both:true,cut:true,k:.02 });
  c.tube([[0,.055,.58],[0,.045,.78],[0,-.020,.91],[0,-.150,.965],[0,-.245,.950]],[.150,.138,.105,.055,.012],{ c:HORN,k:.035,edge:.03 }).limb([0,-.10,.30],[0,-.115,.78],.105,.052,{ c:'#a8946f',k:.03,edge:.03 });
  c.limb([.15,-.045,.34],[.075,-.055,.83],.014,.010,{ both:true,cut:true,k:.022 }).paint([0,-.20,.95],[.12,.10,.10],'#5a4c3c',{ soft:.8 }).paint([.24,.07,.18],[.10,.11,.13],'#a9a4a0',{ both:true,soft:.6 }).paint([0,.0,.40],[.4,.4,.10],'#b9bcc0',{ soft:.8,power:.6 });
  P.solid(yield* c.sculpt({ cell:.030,box:[-.62,-1.0,-1.1,.62,.45,1.08],shade:.7 }),null,S,S,{ kind:4 });
  for (const s of [-1,1]) { P.solid(orb(s*.176,.085,.180,.074,.074,.074,[0,0,0],20),'#8a5a26',S,S,{ gloss:1 }); P.solid(orb(s*.214,.087,.198,.040,.044,.044,[0,s*.6,0],16),'#0c0807',S,S,{ gloss:1 });
    P.solid(orb(s*.176,.100,.180,.081,.079,.080,[0,0,0],20).translate(0,.012,-.006),'#c7bfb5',S,S,{ kind:6 }); }
  // Kort dons op schedel en wangen.
  let q=5000; const T=v=>v.multiplyScalar(scale); for (let r=0; r<9; r++) for (let i=0; i<22; i++) { q++; const a=(i+(r%2)*.5)/22*tau, z=.20-r*.075, w=.285*sqrt(max(.1,1-((z+.06)/.46)**2)), n=V(sin(a),cos(a),.1); if (z>.02&&abs(sin(a))>.45&&cos(a)<.75) continue; const f=[T(V(sin(a)*w,.055+cos(a)*w*.97,z)),n,V(sin(a)*.1,-.22,-1).addScaledVector(n,.16)]; P.feather({ long:.115*scale,wide:.062*scale,color:CREAM,kind:2,fly:f,rows:3,point:.4,seed:q }); }
}

export function* griffon() { const B=new Plumage(), H=new Plumage(); yield* trunk(B); yield; yield* wing(B,1); yield; yield* wing(B,-1); yield; yield* legs(B); yield; yield* face(H,.140); yield; const body=B.done(); yield; return { body,head:H.done() }; }

/* ---------- verenkleed ---------- */
export const coat=()=>({ fold:{ value:0 },dangle:{ value:0 },flap:{ value:0 },curl:{ value:0 },blink:{ value:0 },frost:{ value:0 },breeze:{ value:0 },time:{ value:0 } });
const HEADER='attribute vec3 pos2, nor2; attribute vec4 feat; attribute vec2 size, limb; uniform float fold, dangle, flap, curl, blink, breeze, time; varying vec4 vF; varying vec2 vS;\n';
const POSE=`float fo=limb.x>1.5?max(fold,dangle):fold, wi=abs(limb.y), si=sign(limb.y), an=si*(1.-fo)*(flap+curl*wi+breeze*wi*wi*.05*sin(time*7.+feat.w*6.+wi*3.)); mat2 tw=mat2(cos(an),sin(an),-sin(an),cos(an)); vec3 posed=mix(position,pos2,fo), nosed=normalize(mix(normal,nor2,fo)+1e-5);
  if (wi>0.) { vec2 hub=vec2(si*.085,.045); posed.xy=hub+tw*(posed.xy-hub); nosed.xy=tw*nosed.xy; } if (feat.z>5.5) posed.y+=(1.-blink)*.0052; vF=feat; vS=size;`;
export function plumage(u) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.82,side:THREE.DoubleSide });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u);
    s.vertexShader=HEADER+s.vertexShader.replace('#include <beginnormal_vertex>',POSE+'\nvec3 objectNormal=nosed;').replace('#include <begin_vertex>','vec3 transformed=posed;');
    s.fragmentShader='varying vec4 vF; varying vec2 vS; uniform float frost; float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y); }\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float kind=vF.z, au=abs(vF.x), rim=0., sheen=0.; vec3 pale=vec3(.86,.70,.46);
      if (kind<2.5||(kind>4.5&&kind<5.5)) { // schacht, baarden en rafels
        float side=sign(vF.x), across=au*vS.x, along=vF.y*vS.y-across*1.25, px=max(fwidth(along),1e-5), fine=sin(along*2300.+vF.w*20.)*smoothstep(.0014,.0004,px), clump=ns(vec2(along*210.,side*3.+vF.w*40.));
        float slit=hs(vec2(floor(along*(kind>1.5?420.:46.)),side+vF.w*91.));
        if (kind>1.5&&kind<2.5) { if (au>.50+.60*slit&&vF.y>.12) discard; diffuseColor.rgb*=.86+.20*clump+.05*fine; diffuseColor.rgb*=mix(.74,1.04,smoothstep(.0,.55,vF.y)); }
        else { float gap=fract(along*46.); if (px<.0011&&slit>.80&&au>.62&&gap<.10*(au-.62)/.38+.02) discard;
          float edge=max(au,smoothstep(.55,1.,vF.y)*1.02), tipz=smoothstep(.25,.95,vF.y);
          if (kind<.5) { diffuseColor.rgb=mix(diffuseColor.rgb*(.80+.26*clump),diffuseColor.rgb*.62,smoothstep(.75,.1,au)*tipz*.55); diffuseColor.rgb=mix(diffuseColor.rgb,pale,smoothstep(.62,1.,edge)*(.30+.30*vF.w)); }
          else if (kind>4.5) { diffuseColor.rgb*=.84+.28*clump; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.76,.56),smoothstep(.45,.0,au)*.55*tipz); }
          else { diffuseColor.rgb*=.74+.34*clump+.10*ns(vec2(along*60.,3.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.245,.20),smoothstep(.70,1.,edge)*.45*(.4+.6*vF.w)); sheen=.25; }
          diffuseColor.rgb*=1.+.09*fine; float shaft=smoothstep(.0021*(1.15-.8*vF.y)+px*.4,.0009*(1.15-.8*vF.y),across); diffuseColor.rgb=mix(diffuseColor.rgb,kind>.5&&kind<1.5?vec3(.34,.25,.17):vec3(.17,.105,.06),shaft*(kind>4.5?.2:.72)); diffuseColor.rgb*=mix(.50,1.,smoothstep(.0,.42,vF.y)); }
        rim=max(au*au,vF.y*vF.y);
      } else if (kind>3.5&&kind<4.5) { rim=.35; }
      float ice=smoothstep(.25,.95,rim*.72+.42*ns(vF.xy*vec2(6.,14.)+vF.w*50.))*frost*.85; if (kind>2.5&&kind<3.5) ice=frost*.18*(1.-vF.w); if (kind>5.5) ice=0.; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.93,1.),ice*.82);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=kind>2.5&&kind<3.5?mix(.55,.12,vF.w):roughness-sheen; roughnessFactor=mix(roughnessFactor,.42,ice*.7);')
      .replace('#include <opaque_fragment>',`{ float gz=1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.); outgoingLight+=diffuseColor.rgb*vec3(.95,.92,.88)*pow(gz,3.)*.35; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'gier'; shadows(m);
  const d=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide }); d.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader=HEADER+s.vertexShader.replace('#include <begin_vertex>',POSE+'\nvec3 transformed=posed;'); }; d.customProgramCacheKey=()=>'gierschaduw';
  return { skin:m,shade:d };
}
