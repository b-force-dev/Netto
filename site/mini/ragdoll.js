/* Een ragdoll: roomwit met een bruin masker, blauwe ogen en witte wanten. Hij ligt als een brood op zijn kussen, met de neus naar +z.
   Poten, zolen en tenen zijn losse vormen, zodat er zoveel tenen kunnen komen als je wilt. */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { clamp } from '../worlds.js';
import { tau } from './kit.js';

const CREAM='#f1dfc2', WHITE='#fffaf0', SEAL='#6d4838', PINK='#ee9a98', NOSE='#e58f8c';
const mix=(a,b,k)=>a+(b-a)*k;
const rough=(x,y,z)=>(noise(x*9,y*6,z*9)-.5)*.05+(noise(x*22,y*13,z*22)-.5)*.02;
const body=()=>{ const c=new Clay(CREAM,.14);
  c.ball([0,.52,-.55],[.70,.52,.80]).ball([0,.46,.12],[.50,.44,.40],{ c:WHITE,edge:.12 }).ball([.38,.36,.05],[.25,.32,.36],{ both:true }).ball([.60,.34,-.62],[.30,.36,.48],{ both:true,rot:[.1,0,-.1] })
    .ball([0,.70,.30],[.40,.36,.27],{ c:WHITE,edge:.14 }).ball([.24,.55,.36],[.20,.26,.18],{ both:true,c:WHITE,edge:.12 }).ball([.21,.12,.40],[.22,.13,.20],{ both:true,k:.07 }).limb([0,.7,.05],[0,1.05,.22],.36,.30).slab([0,-.30,-.4],[3,.6,4],.02,{ cut:true,k:.05 })
    .paint([0,1.0,-.45],[.42,.3,.9],'#d9b993',{ soft:.8,power:.5 }).rough((x,y,z)=>rough(x,y,z)*clamp(y*9));
  return join([[c.build({ cell:.052,box:[-1.05,-.05,-1.5,1.05,1.45,.75],floor:0,shade:.72 })]]); };
const tail=()=>{ const c=new Clay(SEAL,.08); c.tube([[0,0,0],[.36,.02,.06],[.58,.22,.12],[.60,.52,.12],[.50,.80,.10],[.58,1.04,.08]],[.12,.145,.16,.165,.15,.07],{ k:.07 }).rough((x,y,z)=>rough(x,y,z)*.9); return join([[c.build({ cell:.042,box:[-.2,-.22,-.22,.84,1.2,.36],shade:.5 })]]); };
function head() {
  const h=new Clay(CREAM,.06);
  h.ball([0,.05,.02],[.315,.262,.27]).ball([.185,-.06,.08],[.185,.165,.17],{ both:true }).ball([.27,-.13,.02],[.12,.13,.12],{ both:true,k:.08 }).limb([0,.09,.22],[0,-.015,.33],.078,.060,{ k:.07,c:WHITE,edge:.06 }).ball([.066,-.075,.305],[.088,.074,.078],{ both:true,k:.035,c:WHITE,edge:.05 }).ball([0,-.142,.255],[.085,.058,.078],{ k:.03,c:WHITE,edge:.04 })
    .limb([.185,.19,-.01],[.268,.410,-.03],.125,.026,{ both:true,k:.05,c:SEAL,edge:.07 }).limb([.12,.21,-.02],[.25,.39,-.03],.085,.024,{ both:true,k:.04,c:SEAL,edge:.07 }).ball([.212,.288,.078],[.066,.104,.05],{ both:true,cut:true,k:.03,rot:[-.1,0,-.28] })
    .paint([.165,.055,.21],[.155,.150,.16],SEAL,{ both:true,soft:.55,power:.92 }).paint([.25,-.06,.12],[.10,.12,.14],'#a57a5c',{ both:true,soft:.8,power:.6 }).paint([0,-.13,.27],[.19,.12,.2],WHITE,{ soft:.35 }).paint([0,.14,.28],[.05,.19,.13],WHITE,{ soft:.5 }).paint([.212,.285,.05],[.066,.112,.05],'#e2a096',{ both:true,soft:.45,power:.8 })
    .rough((x,y,z)=>rough(x*1.6,y*1.6+1,z*1.6)*.42*clamp((.27-z)*5));
  return join([[h.build({ cell:.0245,box:[-.48,-.36,-.32,.48,.46,.44],shade:.62 })]]);
}
function face() { // ogen, neus, tevreden mond en snorharen; de oogleden zijn een aparte vorm
  const f=[[orb(0,-.030,.383,.040,.026,.024,[-.25,0,0],16),NOSE,{ gloss:.55 }],[wire([[0,-.048,.392],[0,-.082,.389]],.0052),'#7a4a42'],[wire([[-.164,-.010,.350],[-.138,-.070,.370],[-.088,-.116,.382],[-.040,-.114,.394],[0,-.084,.396],[.040,-.114,.394],[.088,-.116,.382],[.138,-.070,.370],[.164,-.010,.350]],.0062,6,40),'#7a4a42']];
  for (const k of [-1,1]) { f.push([orb(k*.135,.075,.240,.071,.064,.052,[0,k*.3,k*.16],22),'#2b1d1a'],[orb(k*.137,.075,.253,.061,.056,.049,[0,k*.3,k*.12],22),'#4aa3e6',{ gloss:.95 }],[orb(k*.143,.072,.2925,.025,.036,.014,[0,k*.3,0],14),'#0b0d14',{ gloss:1 }],[orb(k*.143-.015,.090,.3035,.0115,.0115,.007,undefined,8),[4,4,4]]);
    for (let i=0; i<4; i++) f.push([wire([[k*.10,-.06-i*.013,.355],[k*.27,-.035-i*.028,.365],[k*.50,-.045-i*.062,.28-.02*i]],.0028,4,9),'#ffffff']); }
  return join(f);
}
// Bovenste en onderste oogleden: van plezier half dichtgeknepen.
const lids=()=>join([-1,1].flatMap(k=>[[new THREE.SphereGeometry(1,18,10,0,tau,0,1.16).scale(.0665,.0615,.0530).rotateX(.30).rotateZ(k*.03).translate(k*.137,.0765,.2535),'#7a5241'],[new THREE.SphereGeometry(1,18,10,0,tau,0,.74).scale(.0665,.0615,.0530).rotateX(Math.PI-.62).rotateZ(k*.10).translate(k*.137,.0735,.2535),'#8a6250']]));
// Een been van 0 tot 1 langs y, onderaan bruin en bij de want wit.
const leg=()=>{ const g=new THREE.CylinderGeometry(1,1,1,16,9,true).translate(0,.5,0), p=g.attributes.position, c=[], a=new THREE.Color(CREAM), b=new THREE.Color(SEAL), w=new THREE.Color(WHITE), q=new THREE.Color(); for (let i=0; i<p.count; i++) { const y=p.getY(i); q.copy(a).lerp(b,clamp((y-.02)*2.6)).lerp(w,clamp((y-.70)*9)); c.push(q.r,q.g,q.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return join([[g,null]]); };
const mitten=()=>{ const g=new THREE.SphereGeometry(1,28,18).rotateX(Math.PI/2), p=g.attributes.position, c=[], w=new THREE.Color(WHITE), s=new THREE.Color('#dcc6ac'), q=new THREE.Color(); for (let i=0; i<p.count; i++) { q.copy(w).lerp(s,.55*clamp(.5-p.getY(i)*.6-p.getZ(i)*.2)); c.push(q.r,q.g,q.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return join([[g,null]]); };
// Het grote kussentje midden in de zool, ongeveer 1 groot, met drie lobben onderaan.
const pad=()=>{ const c=new Clay(PINK,.22); c.ball([0,.28,0],[.62,.56,.34]).ball([-.52,-.22,0],[.42,.40,.30]).ball([.52,-.22,0],[.42,.40,.30]).ball([0,-.32,0],[.40,.38,.32]); return join([[c.build({ cell:.135,box:[-1.1,-1,-.5,1.1,1.1,.5],shade:.35 }),null,{ gloss:.22 }]]); };
/* Eén teen, 1 breed, met een roze kussentje aan de voorkant (+z). Drie maten: hoe meer tenen, hoe eenvoudiger. */
function toe(level) {
  if (level<2) { const n=level?9:13, m=level?6:8, g=new THREE.SphereGeometry(1,n,m).rotateX(Math.PI/2).scale(.52,.60,.46), p=g.attributes.position, c=[], a=new THREE.Color(WHITE), b=new THREE.Color('#d9bfa6'), q=new THREE.Color(); for (let i=0; i<p.count; i++) { q.copy(a).lerp(b,clamp(.5-p.getZ(i)*1.6)*.7); c.push(q.r,q.g,q.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return join([[g,null],[new THREE.SphereGeometry(1,level?8:12,level?2:4,0,tau,0,Math.PI/2).rotateX(Math.PI/2).scale(.29,.355,.20).translate(0,-.03,.355),PINK,{ gloss:.25 }]]); }
  const S=6, rows=[[0,.50,PINK],[.31,.43,PINK],[.33,.36,WHITE],[.47,.18,'#f7ead9'],[.52,-.10,'#b99f8a']], pos=[], col=[], nor=[], idx=[], q=new THREE.Color(); rows.forEach(([r,z,c],j)=>{ for (let i=0; i<S; i++) { const a=i/S*tau; pos.push(Math.sin(a)*r,Math.cos(a)*r*1.14,z); const l=Math.hypot(r,z*.8+.16); nor.push(Math.sin(a)*r/l,Math.cos(a)*r/l,(z*.8+.16)/l); q.set(c); col.push(q.r,q.g,q.b); if (j) { const p=(j-1)*S+i, n=(j-1)*S+(i+1)%S; if (j>1) idx.push(p,n,p+S); idx.push(n,n+S,p+S); } } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); return join([[g,null]]);
}
export const ragdoll=()=>({ body:body(),tail:tail(),head:head(),face:face(),lids:lids(),leg:leg(),mitten:mitten(),pad:pad(),toes:[toe(0),toe(1),toe(2)] });

/* Waar m tenen op één zool zitten. a en b: halve breedte en diepte van de zool; pad: maat van het grote kussentje.
   Een paar tenen vormen een waaier, dan komen er rijen bij, en daarna wordt de zool een bloemkool. Per teen: plek, richting en 'boven'. */
export const WIDE=.150;
export function sole(m) {
  const T=[], d=WIDE; if (!m) return { a:.17,b:.1,pad:.09,T };
  const on=(a,b,phi,th)=>{ const s=Math.sin(phi), c=Math.cos(phi), x=Math.sin(th), y=Math.cos(th), n=[s*x/a,s*y/a,c/b], l=Math.hypot(...n); T.push({ p:[a*s*x,a*s*y,b*c],n:n.map(v=>v/l),u:[x*c,y*c,-s] }); };
  if (m<=9) { const span=1.80, r=Math.max(.165,d*(m-1)/(2*span)), a=r/.92; for (let j=0; j<m; j++) on(a,a*.55,1.168,(j-(m-1)/2)*Math.min(d/r,.80)); return { a,b:a*.55,pad:r-.062,T }; }
  if (m<=18) {
    const k=clamp((m-9)/20), half=1.80+1.25*k; let r0=.27, K=2; const room=()=>{ let s=0; for (let i=0; i<K; i++) s+=2*half*(r0+i*d*.98)/d; return s; }; while (room()<m) { K++; } r0*=Math.max(.72,Math.min(1.3,m/room()));
    const R=Array.from({ length:K },(_,i)=>r0+i*d*.98), sum=R.reduce((q,r)=>q+r,0), a=R[K-1]/.96, b=a*(.55+.35*k); let left=m; R.forEach((r,i)=>{ const c=i===K-1?left:Math.min(left,Math.round(m*r/sum)); left-=c; for (let j=0; j<c; j++) on(a,b,Math.asin(r/a),(j-(c-1)/2)*2*half/Math.max(1,c-(half>3?0:1))); }); return { a,b,pad:Math.max(.1,r0-.07),T };
  }
  // Het grote kussentje groeit mee, zo blijft het een poot.
  const end=1.42+.80*clamp((m-18)/300), start=mix(.62,.40,clamp((m-18)/200)), a=Math.sqrt(m*d*d*1.02/(tau*(Math.cos(start)-Math.cos(end)))), pad=a*Math.sin(start)-.055;
  for (let j=0; j<m; j++) on(a,a*.94,Math.acos(Math.cos(start)-(j+.5)/m*(Math.cos(start)-Math.cos(end))),j*2.399963); return { a,b:a*.94,pad,T };
}
