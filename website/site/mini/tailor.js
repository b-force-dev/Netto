// Mensen in echte kleren: broek met vouw, jas met revers en zakken, trui, rok, schoenen met zool en haar. Maten in meters, iemand van 1,80.
import * as THREE from 'three';
import { join, orb, wire } from '../clay.js';
import { whole } from '../slow.js';
import { Body, noise, frame, neck, hand, skull, headParts, eyes, place, lerp, egg, bar } from './anatomy.js';

const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), sub=(a,b)=>a.map((v,i)=>v-b[i]), len=a=>Math.hypot(...a);
// Afstand tot een veelhoek op de voorkant (x, y), negatief erbinnen.
function poly(points) {
  const E=points.map(([ax,ay],i)=>{ const [bx,by]=points[(i||points.length)-1], ex=bx-ax, ey=by-ay; return [ax,ay,ex,ey,1/(ex*ex+ey*ey),by]; });
  const f=(x,y)=>{
    let d=1e9, inside=false;
    for (const [ax,ay,ex,ey,n,by] of E) {
      const wx=x-ax, wy=y-ay, h=(wx*ex+wy*ey)*n, k=h<0?0:h>1?1:h, u=wx-ex*k, v=wy-ey*k, q=u*u+v*v;
      if (q<d) d=q; if (ay>y!==by>y&&wx<ex*wy/ey) inside=!inside;
    }
    return inside?-Math.sqrt(d):Math.sqrt(d);
  };
  f.points=points; return f;
}
/* Een laag stof die bovenop een ander kledingstuk ligt, met een scherpe rand. near en far: hoe diep de laag voor F ligt. */
function* layer(on,F,shape,thick,color,cell,[near,far]) {
  const c=new Body(color,.003), I=new THREE.Matrix4().copy(F.matrix()).invert().elements, box=[1e3,1e3,1e3,-1e3,-1e3,-1e3];
  for (const [x,y] of shape.points) for (const z of [near,far]) F.p(x,y,z).forEach((v,i)=>{ box[i]=Math.min(box[i],v-.012); box[i+3]=Math.max(box[i+3],v+.012); });
  c.add((x,y,z)=>{ const u=I[0]*x+I[4]*y+I[8]*z+I[12], v=I[1]*x+I[5]*y+I[9]*z+I[13], e=shape(u,v); return e>.05?e:Math.max(on.distance(x,y,z)-thick,e,near-(I[2]*x+I[6]*y+I[10]*z+I[14])); },[(box[0]+box[3])/2,(box[1]+box[4])/2,(box[2]+box[5])/2,1],{ k:.003 });
  return yield* c.sculpt({ cell,box,shade:.7 });
}
// Punt op de stof, gezien langs een richting.
export function onCloth(c,p,dir=[0,0,1],off=0) { let t=.5; for (let i=0;i<60;i++) { const d=c.distance(p[0]+dir[0]*t,p[1]+dir[1]*t,p[2]+dir[2]*t)-off; if (d<.0004) break; t-=d*.9; } return p.map((v,i)=>v+dir[i]*t); }

/* Houding. Benen en armen: eerst zijn linkerkant (+x), dan rechts. */
export const STAND={
  P:frame([0,.975,0],[0,1,0],[0,0,1]), T:frame([0,1.28,-.005],[0,1,-.02],[0,0,1]), H:[0,1.668,.012], look:[0,1,.03], face:[0,0,1],
  legs:[{ knee:[.105,.505,.018],ankle:[.112,.085,-.015],front:[.15,0,1] },{ knee:[-.105,.505,.018],ankle:[-.112,.085,-.015],front:[-.15,0,1] }],
  arms:[{ elbow:[.268,1.175,-.03],wrist:[.262,.925,.04],front:[.1,0,1] },{ elbow:[-.268,1.175,-.03],wrist:[-.262,.925,.04],front:[-.1,0,1] }],
};
// Doos om een rij punten heen.
export const around=(pts,room)=>[0,1,2].map(i=>Math.min(...pts.map(q=>q[i]))-room).concat([0,1,2].map(i=>Math.max(...pts.map(q=>q[i]))+room));
export const pose=o=>({ ...STAND,...o });

// De makers met -ing geven onderweg pauze (zie slow.js); de andere doen het in één keer.
export const shoe=(...a)=>whole(shoeing(...a));
export function* shoeing(ankle,dir,color,sole='#241a18',q=1,up=[0,1,0],pump=false) {
  const n=len(up), F=frame(ankle.map((v,i)=>v-up[i]/n*.085),up,dir), c=new Body(color,.02), out=[];
  egg(c,F,[0,.04,-.04],[.035,.042,.044],.02); bar(c,F,[0,.075,.0],[0,.045,.11],.036,.026,.03); egg(c,F,[0,.032,.135],[.043,.032,.062],.02); bar(c,F,[0,.088,-.014],[0,.055,-.014],.033,.038,.02);
  if (pump) c.ball(F.p(0,.108,.012),[.037,.062,.072],{ cut:true,k:.004,rot:F.rot([-.1,0,0]) });
  c.slab(F.p(0,-.02,.05),[.2,.06,.4],.004,{ cut:true,k:.003,rot:F.rot() });
  for (const z of [.165]) c.limb(F.p(-.05,.03,z-.055),F.p(.05,.03,z-.055),.0018,.0018,{ cut:true,k:.004 });
  const g=yield* c.sculpt({ cell:.0085*q,box:around([[-.06,0,-.1],[.06,0,-.1],[-.06,0,.21],[.06,0,.21],[-.06,.145,-.08],[.06,.145,-.08],[-.06,.1,.2],[.06,.1,.2]].map(q=>F.p(...q)),.01),shade:.7 });
  out.push([g,null,{ gloss:.55 }]);
  const s=new THREE.Shape(); for (let i=0;i<=40;i++) { const a=i/40*6.283, z=Math.cos(a), w=(z>0?.046:.0385)*(1-.12*Math.exp(-(((z*.115+.05)-.03)**2)/.0016)); s[i?'lineTo':'moveTo'](Math.sin(a)*w,-(z*.123+.052)); }
  const plate=new THREE.ExtrudeGeometry(s,{ depth:.008,bevelEnabled:true,bevelSize:.0025,bevelThickness:.0025,bevelSegments:2 }).rotateX(-Math.PI/2);
  out.push([place(plate.translate(0,.005,0),F),sole,{ gloss:.2 }]);
  if (!pump) for (let i=0;i<3;i++) out.push([place(wire([[-.015,.079-.011*i,.03+.022*i],[0,.0855-.011*i,.034+.022*i],[.015,.079-.011*i,.03+.022*i]],.0022,5,6),F),sole,{}]);
  return out;
}

function* trousers(p,color,{ wide=1,hem=.032,cell=.0125,crease=true,under=0,drape }) {
  const c=new Body(color,.03), P=p.P;
  egg(c,P,[0,-.01,-.004],[.158*wide,.12,.108],.04); egg(c,P,[0,-.07,-.05],[.14*wide,.09,.08],.04);
  p.legs.forEach((l,i)=>{
    const s=i?-1:1, hip=P.p(s*.084,-.045,0), U=frame(l.knee,sub(hip,l.knee),l.front), L=frame(l.ankle,sub(l.knee,l.ankle),l.front), u=len(sub(hip,l.knee)), k=len(sub(l.knee,l.ankle));
    bar(c,U,[0,u,0],[0,0,0],.094*wide,.074*wide,.04); bar(c,L,[0,k,0],[0,-.06,.006],.074*wide,.069*wide,.03); bar(c,L,[0,.1,.03],[0,-.05,.045],.05,.05,.03);
    if (crease) { bar(c,U,[0,u-.08,.092*wide],[0,0,.071*wide],.004,.006,.02); bar(c,L,[0,k,.071*wide],[0,.02,.072*wide],.006,.006,.02); }
    c.add((x,y)=>y-(l.ankle[1]-.085+hem),[l.ankle[0],l.ankle[1]-.2,l.ankle[2],.26],{ cut:true,k:.004 });
  });
  // Plooien: bij de knie, de lies en vlak boven de schoen.
  c.rough((x,y,z)=>{
    const l=p.legs[x>P.o[0]?0:1], near=Math.exp(-(((y-l.ankle[1]-.06)/.055)**2)), knee=Math.exp(-(((y-l.knee[1])/.07)**2));
    const a=x*30+z*22;
    return .005*near*Math.sin(y*82+a*.9+3.4*noise(x*12,y*7,z*12))+.0035*knee*Math.sin(y*60-a*1.6)+.004*(noise(x*13+4,y*5,z*13)-.5)+(drape?drape.pants(x,y,z):0); // drape: eigen plooien van een figuur
  });
  const top=under?under+.05:P.o[1]+.14, xs=p.legs.flatMap(l=>[l.knee[0],l.ankle[0]]).concat(P.o[0]), zs=p.legs.flatMap(l=>[l.knee[2],l.ankle[2]]).concat(P.o[2]), ys=p.legs.map(l=>l.ankle[1]);
  return [c,yield* c.sculpt({ cell,box:[Math.min(...xs)-.19,Math.min(...ys)-.09,Math.min(...zs)-.18,Math.max(...xs)+.19,top,Math.max(...zs)+.18],shade:.9 })];
}

/* Bovenstuk. kind: 'jacket' (colbert) of 'sweater'. */
function top(p,o) {
  const { coat,kind='jacket',cell=.0125,belly=1,hem=kind==='jacket'?.8:.915,cuff=kind==='jacket'?.045:.02 }=o, big=kind==='jacket'?1:.93, c=new Body(coat,.04), { P,T }=p, A=frame(lerp(P.o,T.o,.4),sub(T.o,P.o),[0,0,1]);
  const f=o.female, wide=f?.85:1; if (f) {
    egg(c,T,[0,.02,-.006],[.14,.19,.098],.05); egg(c,T,[0,.12,-.012],[.15,.09,.082],.05); egg(c,A,[0,0,0],[.112,.17,.085],.05); egg(c,P,[0,.0,-.004],[.14,.1,.1],.05);
    for (const s of [-1,1]) egg(c,T,[s*.062,.012,.07],[.066,.066,.052],.035);
  } else {
    egg(c,T,[0,.02,-.004],[.176*big,.2,.122*big],.05); egg(c,T,[0,.12,-.012],[.18*big,.1,.1*big],.05); egg(c,A,[0,0,0],[.158*big*belly,.17,.112*big*belly],.05); egg(c,P,[0,-.02,-.002],[.181*big*belly,.13,.126*big*belly],.05);
  }
  if (kind==='jacket') bar(c,P,[-.05,-.16,0],[.05,-.16,0],.138,.138,.06); else if (!f) bar(c,P,[-.05,-.01,0],[.05,-.01,0],.122*belly,.122*belly,.03);
  const wrists=[];
  p.arms.forEach((a,i)=>{
    const s=i?-1:1, sh=T.p(s*.182*big*wide,.17,-.012), k=kind==='jacket'?1:f?.68:.86, d=sub(a.wrist,a.elbow), n=d.map(v=>v/len(d)), end=a.wrist.map((v,q)=>v-n[q]*cuff);
    bar(c,T,[s*.05,.215,-.02],[s*.168*big*wide,.178,-.014],.056*(f?.8:1),.053*k,.045); c.limb(sh,a.elbow,.0645*k,.056*k,{ k:.035 }).limb(a.elbow,a.wrist,.058*k,.047*k,{ k:.02 });
    // De mouw stopt recht af voor de hand.
    if (!a.tucked) c.add((x,y,z)=>-((x-end[0])*n[0]+(y-end[1])*n[1]+(z-end[2])*n[2]),[a.wrist[0]+n[0]*.02,a.wrist[1]+n[1]*.02,a.wrist[2]+n[2]*.02,.085],{ cut:true,k:.004 });
    wrists.push([end,n]);
  });
  if (!f) { const E=p.P; c.add((x,y,z)=>y-hem-.012*Math.cos(clamp((x-E.o[0])*8,-1.5,1.5)),[E.o[0],hem-.2,E.o[2],.31],{ cut:true,k:.004 }); }
  c.limb(T.p(0,.215,.026),T.p(0,.36,.04),kind==='sweater'?.052:.052,.07,{ cut:true,k:.012 });
  c.rough((x,y,z)=>{
    let w=0;
    for (const a of p.arms) { const d=Math.hypot(x-a.elbow[0],y-a.elbow[1],z-a.elbow[2]); if (d<.14) w+=.006*(1-d/.14)*Math.sin(y*88+z*50+x*30); }
    const waist=Math.exp(-(((y-A.o[1]-.02)/.09)**2));
    return w+.004*waist*Math.sin(y*60+Math.abs(x)*55)*(z>0?.6:1)+.005*(noise(x*11,y*6,z*11)-.5)+(o.drape?o.drape.coat(x,y,z):0);
  });
  return [c,wrists];
}
const boxOf=(p,low)=>{ const pts=[...p.arms.flatMap(a=>[a.elbow,a.wrist]),p.T.p(.2,.2,0),p.T.p(-.2,.2,0),p.P.o], lo=[0,1,2].map(i=>Math.min(...pts.map(q=>q[i]))-.15), hi=[0,1,2].map(i=>Math.max(...pts.map(q=>q[i]))+.15); return [lo[0],Math.min(low,lo[1]+.06),lo[2]-.02,hi[0],hi[1]-.04,hi[2]]; };

/* Haar als één vorm met kamstrepen. */
export const hairdo=(...a)=>whole(combing(...a));
export function* combing(style,color,q=1) {
  const c=new Body(color,.02), o={ k:.018 };
  if (style==='parted'||style==='short') {
    c.ball([0,.045,-.02],[.08,.082,.0935],o).ball([0,.0,-.055],[.07,.07,.06],{ k:.03 }).ball([-.022,.105,.03],[.052,.026,.045],{ k:.02,rot:[.25,0,.18] }).ball([.045,.09,.02],[.028,.026,.05],{ k:.02 });
    // Gezicht, oren en nek blijven vrij.
    c.ball([0,-.015,.092],[.075,.087,.085],{ cut:true,k:.008 }).ball([.085,-.02,.022],[.03,.045,.04],{ both:true,cut:true,k:.008 }).ball([0,-.12,-.03],[.11,.075,.13],{ cut:true,k:.012 });
    if (style==='parted') c.limb([.032,.14,.07],[.036,.135,-.06],.004,.003,{ cut:true,k:.006 });
    c.rough((x,y,z)=>.0016*Math.sin((style==='parted'?(x-.034)*30+z*170+y*60:x*160+z*60)+3*noise(x*20,y*20,z*20)));
  }
  if (style==='bun') {
    c.ball([0,.048,-.018],[.085,.085,.097],o).ball([0,-.015,-.055],[.074,.072,.052],{ k:.03 }).ball([-.026,.1,.035],[.056,.032,.044],{ k:.012,rot:[.2,0,.25] }).ball([.04,.095,.03],[.034,.03,.04],{ k:.012 }).ball([0,-.045,-.105],[.052,.04,.036],{ k:.01 }).ball([0,-.02,.1],[.068,.092,.085],{ cut:true,k:.01 }).ball([0,-.135,-.03],[.11,.08,.13],{ cut:true,k:.012 });
    c.rough((x,y,z)=>.0018*Math.sin(x*190+Math.sin(z*40)*2+y*60));
  }
  if (style==='crop') { c.ball([0,.043,-.017],[.0775,.0795,.0925],o).ball([0,-.005,-.05],[.068,.07,.058],{ k:.03 }).ball([0,-.012,.094],[.076,.086,.083],{ cut:true,k:.006 }).ball([.085,-.02,.022],[.03,.045,.04],{ both:true,cut:true,k:.006 }).ball([0,-.12,-.03],[.11,.07,.13],{ cut:true,k:.012 }); c.rough((x,y,z)=>.0022*(noise(x*190,y*190,z*190)-.5)); }
  return yield* c.sculpt({ cell:.0072*q,box:[-.115,-.14,-.175,.115,.155,.1],shade:.8 });
}
export const face=o=>whole(facing(o));
export function* facing(o) {
  const { skin='#dba886',lips='#b9705f',hair='#4a3226',style='short',glasses,brows=hair,iris='#33231f',features=o.female?{ jaw:.8,nose:.82,brow:.55 }:{},gaze=[0,0],smile=.4 }=o, q=o.rough||1;
  const c=skull(new Body(skin,.02),features);
  c.paint([0,-.0615,.092],[.017,.0085,.02],lips,{ soft:.55,power:.55 });
  c.paint([.045,-.03,.06],[.026,.022,.03],'#d98b74',{ soft:.8,both:true,power:.28 });
  const L=(yield* headParts(c,{ fine:.0042*q,rough:.0085*q })).map(g=>[g,null]);
  L.push(...eyes({ lid:skin,iris,look:gaze }));
  L.push([wire([[-.0225,-.0585+.004*smile,.0835],[-.011,-.0612,.0925],[0,-.0606,.0955],[.011,-.0612,.0925],[.0225,-.0585+.004*smile,.0835]],.0014,5,16),'#7a3f38']);
  if (brows) for (const s of [-1,1]) L.push([wire([[s*.0145,.0265,.092],[s*.03,.0325,.0885],[s*.047,.0265,.0745]],.0036,6,12),brows]);
  if (style!=='bald') L.push([yield* combing(style,hair,o.rough||1),null,{ gloss:.18 }]);
  if (glasses) {
    for (const s of [-1,1]) { L.push([new THREE.TorusGeometry(.0205,.0019,7,32).rotateY(s*.12).translate(s*.032,.002,.0965),glasses,{ gloss:.8 }],[wire([[s*.052,.006,.093],[s*.07,.01,.06],[s*.078,.012,.0]],.0018,5,10),glasses,{ gloss:.8 }]); }
    L.push([wire([[-.012,.006,.099],[0,.0105,.1015],[.012,.006,.099]],.0018,5,8),glasses,{ gloss:.8 }]);
  }
  return L;
}

/* Een heel mens. Geeft losse delen terug, zodat het hoofd apart kan bewegen: { body, head, neckAt }. */
export const person=o=>whole(dressing(o));
export function* dressing(o={}) {
  const p=pose(o.pose||{}), { skin='#dba886',shirt='#f6f1e6',tie='#a8432f',pants='#3b3f52',shoes='#3a2620',coat='#7a5a44',kind='jacket',buttons='#2c201c',skirt }=o, L=[], { P,T }=p;
  const [c,cuffs]=top(p,{ ...o,coat,kind }), q=o.rough||1, cell=.0125*q;
  L.push([yield* c.sculpt({ cell,box:boxOf(p,(o.hem||(kind==='jacket'?.8:.88))-.03),shade:.9 }),null]);
  if (skirt) {
    // Rok: ovaal van boven, klokkend naar de zoom.
    const g=new Body(skirt,.03), low=o.length||.52, W=P.o[1]+.115, [ox,,oz]=P.o; g.add((x,y,z)=>{ const h=(W-y), r=h<.17?.106+.058*Math.sin(Math.max(0,h)/.17*1.57):.164+.075*(h-.17)/(W-.17-low); return Math.max((Math.hypot(x-ox,(z-oz)*(1.2-.18*clamp(h/.4)))-r)*.82,low-y,y-W); },[ox,(W+low)/2,oz,.45]);
    g.rough((x,y,z)=>.017*clamp((P.o[1]-.02-y)/.35)*Math.sin(Math.atan2(x-P.o[0],z-P.o[2])*13+Math.sin(y*9))); L.push([yield* g.sculpt({ cell,box:[P.o[0]-.29,low-.03,P.o[2]-.29,P.o[0]+.29,W+.03,P.o[2]+.31],shade:.95 }),null]);
    const b=new Body(o.stockings||skin,.03); p.legs.forEach((l,i)=>{ const s=i?-1:1, K=frame(l.ankle,sub(l.knee,l.ankle),l.front), k=len(sub(l.knee,l.ankle)); bar(b,K,[0,k+.12,-.0],[0,k,0],.052,.04,.03); bar(b,K,[0,k,0],[0,-.01,0],.04,.024,.03); bar(b,K,[0,-.01,0],[0,-.045,.07],.027,.024,.02); b.ball(K.p(0,-.03,-.022),[.024,.03,.026],{ k:.02 }); egg(b,K,[0,k*.7,-.02],[.037,.1,.034],.025); });
    const xs=p.legs.flatMap(l=>[l.knee[0],l.ankle[0]]), zs=p.legs.flatMap(l=>[l.knee[2],l.ankle[2]]); L.push([yield* b.sculpt({ cell,box:[Math.min(...xs)-.09,.03,Math.min(...zs)-.09,Math.max(...xs)+.09,.62,Math.max(...zs)+.09],shade:.8 }),null]);
  } else L.push([(yield* trousers(p,pants,{ under:o.hem||(kind==='jacket'?.8:.915),...o,hem:o.cuffs??o.hem,cell }))[1],null]);
  for (const l of p.legs) L.push(...yield* shoeing(l.ankle,l.toes||l.front,shoes,o.sole||(o.female?shoes:undefined),q,undefined,o.female));
  // Handen, met een randje overhemd uit de mouw.
  for (const [i,a] of p.arms.entries()) {
    if (a.hidden) continue;
    const s=i?-1:1, [end,n]=cuffs[i], h=new Body(skin,.01), W=frame(a.wrist,a.down||n,a.palm||[-s,0,.25]);
    hand(h,W,a.thumb||(i?1:-1),{ curl:[.3,.36,.42,.48],thumb:[.35,.3],stub:lerp(a.wrist,a.elbow,.3),...a.hand });
    const at=W.p(0,.06,.02); L.push([yield* h.sculpt({ cell:.0072*Math.min(q,1.22),box:[at[0]-.125,at[1]-.14,at[2]-.125,at[0]+.125,at[1]+.14,at[2]+.125],shade:.85 }),null]);
    if (kind==='jacket') { const g=new Body(shirt,.004).limb(lerp(end,a.elbow,.1),end.map((v,q)=>v+n[q]*.012),.036,.0345); g.add((x,y,z)=>-((x-end[0])*n[0]+(y-end[1])*n[1]+(z-end[2])*n[2]-.014),[end[0]+n[0]*.05,end[1]+n[1]*.05,end[2]+n[2]*.05,.06],{ cut:true,k:.003 }); L.push([yield* g.sculpt({ cell:.0085*q,box:[end[0]-.07,end[1]-.07,end[2]-.07,end[0]+.07,end[1]+.07,end[2]+.07],shade:.6 }),null]); }
  }
  const HF=frame(p.H,p.look,p.face), big=o.head||1, thin=o.female?.82:1, N=new Body(skin,.02); neck(N,T,{ p:(x,y,z)=>HF.p(x*big,y*big,z*big) },{ thick:.97*thin });
  L.push([yield* N.sculpt({ cell:.0105*q,box:[T.o[0]-.15,T.o[1]+.12,T.o[2]-.15,T.o[0]+.15,HF.o[1]-.02,T.o[2]+.15],shade:.8 }),null]);
  if (kind==='jacket') L.push(...yield* lapels(p,c,o,{ shirt,tie,coat,buttons,q:o.trim||q }));
  if (kind==='sweater') { const r=new Body(coat,.006); for (let i=0;i<18;i++) { const q=i/18*6.283, w=(i+1)/18*6.283, at=a=>T.p(Math.sin(a)*.064*thin,.222-.02*Math.cos(a),Math.cos(a)*.064*thin-.005); r.limb(at(q),at(w),.0145,.0145); } L.push([yield* r.sculpt({ cell:.0085*q,box:[T.o[0]-.12,T.o[1]+.14,T.o[2]-.12,T.o[0]+.12,T.o[1]+.31,T.o[2]+.12],shade:.7 }),null]); }
  return { body:L, head:yield* facing(o), at:HF, big };
}

/* Colbert: open hals met overhemd en das, revers, knopen, zakkleppen en een pochet. */
function* lapels(p,c,o,{ shirt,tie,coat,buttons,q }) {
  const { P,T }=p, L=[], F=frame(T.p(0,-.1,0),T.Y.toArray(),T.Z.toArray()), Z=T.Z.toArray(), fine=.0072*q, add=(g,gloss=0)=>L.push([g,null,{ gloss }]);
  add(yield* layer(c,F,poly([[0,-.005],[.052,.3],[.03,.34],[-.03,.34],[-.052,.3]]),.0025,shirt,fine,[.02,.15]));
  for (const s of [-1,1]) {
    const flip=pts=>poly(pts.map(([x,y])=>[x*s,y]));
    add(yield* layer(c,F,flip([[-.004,-.012],[.004,-.012],[.112,.205],[.066,.232],[.05,.3],[.036,.3]]),.0095,coat,fine,[.04,.16])); add(yield* layer(c,F,flip([[.04,.255],[.108,.24],[.1,.29],[.075,.345],[.03,.345],[.046,.3]]),.0125,coat,fine,[.0,.14]));
    add(yield* layer(c,F,flip([[.001,.302],[.034,.258],[.052,.3],[.045,.335],[.01,.325]]),.0165,shirt,fine,[.02,.14]));
    add(yield* layer(c,frame(P.p(s*.098,0,0),P.Y.toArray(),[s*.45,0,1]),poly([[-.062,-.02],[.06,-.024],[.062,.016],[-.06,.02]]),.0065,coat,fine*1.15,[.03,.16]));
  }
  add(yield* layer(c,F,poly([[-.014,.302],[.014,.302],[.0115,.265],[.021,.06],[0,-.02],[-.021,.06],[-.0115,.265]]),.0125,tie,fine,[.03,.17]),.15);
  L.push([orb(...onCloth(c,F.p(0,.283,0),Z,.012),.0175,.0165,.012,[0,0,0],14),tie,{ gloss:.15 }]);
  add(yield* layer(c,F,poly([[.092,.125],[.142,.133],[.14,.16],[.126,.152],[.115,.17],[.1,.153],[.09,.158]]),.006,shirt,fine*.9,[.03,.15]));
  add(yield* layer(c,frame(P.o,T.Y.toArray(),Z),poly([[-.012,-.2],[.05,-.2],[.03,.22],[-.012,.215]]),.0045,coat,fine*1.2,[.05,.17])); // de sluiting loopt van de V naar de zoom
  for (const y of [-.03,-.125]) L.push([orb(...onCloth(c,F.p(.004,y,0),Z,.0045),.0085,.0085,.004,[0,0,0],12),buttons,{ gloss:.5 }]);
  // Boord om de nek en de kraag van de jas erachter.
  const ring=function*(color,r,h,w,from,to,cell) { const g=new Body(color,.006), at=a=>T.p(Math.sin(a)*r,h-.022*Math.cos(a),Math.cos(a)*r*.94-.004), N=16; for (let i=0;i<N;i++) g.limb(at(from+(to-from)*i/N),at(from+(to-from)*(i+1)/N),w,w); const m=T.p(0,h,0); add(yield* g.sculpt({ cell,box:[m[0]-.11,m[1]-.07,m[2]-.11,m[0]+.11,m[1]+.07,m[2]+.11],shade:.6 })); };
  yield* ring(shirt,.0535,.262,.0125,.12,6.16,.0085*q); yield* ring(coat,.0655,.232,.02,1.35,4.93,.0095*q);
  return L;
}
