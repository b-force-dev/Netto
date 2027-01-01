// Hoogspringer in de Fosbury-flop: rug naar de lat, heupen op het hoogste punt, hoofd en schouders er al overheen. Hij springt naar +x, buik naar boven.
import * as THREE from 'three';
import { join } from '../clay.js';
import { Body, frame, torso, neck, leg, arm, hand, place, lerp } from './anatomy.js';
import { around, facing, shoeing } from './tailor.js';

/* Strak hemd of losse broek: een laag rond het lijf, uitgesneden met bollen en vlakken. */
function* cloth(base,thick,color,cut,cell,box) {
  const c=new Body(color,.004); c.add((x,y,z)=>base.distance(x,y,z)-thick,[0,0,0,2]);
  cut(c); return yield* c.sculpt({ cell,box,shade:.8 });
}
const plane=(c,F,y,sign,reach)=>c.add((a,b,d)=>sign*((a-F.o[0])*F.Y.x+(b-F.o[1])*F.Y.y+(d-F.o[2])*F.Y.z-y),[...F.o,reach],{ cut:true,k:.004 });

export function* jumper({ skin='#9a5f41',vest='#ffcf3a',shorts='#f2553d',trim='#fff4df',hair='#1f1518' }={}) {
  const P=frame([0,0,0],[1,.06,0],[-.06,1,0]), T=frame([.285,-.052,0],[.84,-.55,.0],[.55,.84,0]), H=frame(T.p(.0,.405,-.045),[.5,-.87,.05],[.87,.5,.12]);
  const c=new Body(skin,.03), L=[];
  torso(c,P,T,{ cut:1.2 }); neck(c,T,H);
  const legs=[1,-1].map(s=>{
    const hip=P.p(s*.088,-.045,0), knee=[hip[0]-(s>0?.345:.325),hip[1]-(s>0?.235:.265),hip[2]+s*.07], ankle=[knee[0]+(s>0?.12:.17),knee[1]-(s>0?.4:.385),knee[2]-s*.015];
    leg(c,hip,knee,ankle,[-.75,.45,s*.1],s,{ foot:false,fat:.98 }); return { hip,knee,ankle,s };
  });
  // De ene arm ligt langs het lijf, de andere zwaait omhoog voor het evenwicht.
  const S=[T.p(.196,.17,-.02),T.p(-.196,.17,-.01)], E=[[S[0][0]-.19,S[0][1]-.17,S[0][2]+.15],[S[1][0]+.03,S[1][1]+.235,S[1][2]-.17]], W=[[E[0][0]-.235,E[0][1]+.0,E[0][2]+.095],[E[1][0]-.055,E[1][1]+.245,E[1][2]-.035]];
  arm(c,S[0],E[0],W[0],[.2,.9,.2],1,{ fat:1.02 }); arm(c,S[1],E[1],W[1],[-.9,.1,-.3],-1,{ fat:1.02 });
  L.push([yield* c.sculpt({ cell:.0155,box:around([...legs.flatMap(l=>[l.knee,l.ankle]),...E,...W,H.p(0,-.03,0),T.p(0,.1,.13),P.p(0,0,.1)],.085),shade:.9 }),null]);
  for (const [i,W0,up,palm] of [[0,W[0],[-.93,.12,.3],[.1,-.95,.2]],[1,W[1],[-.12,.97,-.1],[-.9,-.1,-.35]]]) { const h=new Body(skin,.01), F=frame(W0,up,palm); hand(h,F,i?1:-1,{ curl:[.18,.22,.28,.34],spread:.16,thumb:[.2,.62],stub:lerp(W0,E[i],.28) }); L.push([yield* h.sculpt({ cell:.0088,box:around([F.p(0,-.06,0),F.p(.05,.2,.06),F.p(-.05,.2,-.0),F.p(.1,.08,0),F.p(-.1,.08,0)],.035),shade:.85 }),null]); }
  // Kleding.
  const base=new Body(vest,.03); torso(base,P,T,{ cut:1.6 }); const room=around([P.p(-.17,-.12,-.13),P.p(.17,-.12,.13),T.p(-.2,.22,-.13),T.p(.2,.22,.13),P.p(0,.1,.16),T.p(0,0,.15)],.03);
  L.push([yield* cloth(base,.009,vest,q=>{ q.ball(T.p(0,.262,.05),[.094,.094,.1],{ cut:true,k:.005 }); for (const s of [-1,1]) q.ball(T.p(s*.226,.125,-.0),[.092,.105,.13],{ cut:true,k:.005 }); plane(q,P,-.02,1,.45); },.0125,room),null]);
  const loose=new Body(shorts,.03); loose.ball(P.p(0,.0,-.002),[.186,.16,.132],{ k:.03,rot:P.rot() }).ball(P.p(0,-.07,-.03),[.15,.1,.1],{ k:.03,rot:P.rot() });
  for (const l of legs) { const m=lerp(l.hip,l.knee,.52); loose.limb(lerp(l.hip,m,.0),m,.102,.093,{ k:.035 }); }
  const wrap=yield* cloth(loose,.0,shorts,q=>{ plane(q,P,.075,-1,.35); for (const l of legs) { const F=frame(lerp(l.hip,l.knee,.44),l.hip.map((v,i)=>v-l.knee[i]),[0,1,0]); q.add((a,b,d)=>Math.max((a-F.o[0])*F.Y.x+(b-F.o[1])*F.Y.y+(d-F.o[2])*F.Y.z,-l.s*d-.0),[...F.o,.3],{ cut:true,k:.004 }); }
    q.rough((a,b,d)=>.004*Math.sin(d*70+a*38+b*30)*Math.min(1,Math.max(0,(-a)/.14))); },.0135,around([P.p(-.17,.09,-.13),P.p(.17,.09,.13),...legs.map(l=>lerp(l.hip,l.knee,.42)),P.p(0,0,-.13)],.1));
  L.push([wrap,null],[yield* cloth(loose,.0105,trim,q=>{ plane(q,P,.082,-1,.35); plane(q,P,.05,1,.35); },.0095,around([P.p(-.18,.06,-.14),P.p(.18,.06,.14)],.03)),null]);
  for (const l of legs) { const up=l.knee.map((v,i)=>v-l.ankle[i]), F=frame(l.ankle,up,[-.75,.45,0]), dir=F.p(0,-.75,1).map((v,i)=>v-l.ankle[i]), tilt=F.p(0,1,.75).map((v,i)=>v-l.ankle[i]);
    L.push([yield* new Body('#fff8ec',.01).limb(F.p(0,-.005,.0),F.p(0,.055,-.002),.041,.0385).sculpt({ cell:.0095,box:around([l.ankle,F.p(0,.06,0)],.06),shade:.6 }),null],...yield* shoeing(l.ankle,dir,'#3fd0c0','#fff8ec',1.25,tilt)); }
  for (const [g,k,q] of yield* facing({ skin,hair,style:'crop',brows:hair,lips:'#7d4336',gaze:[0,.4],smile:0,rough:1.3 })) L.push([place(g,H),k,q]);
  return join(L);
}
