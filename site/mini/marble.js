// David van Michelangelo: contrapost, slinger over de schouder, hoofd opzij. Eén stuk marmer.
import * as THREE from 'three';
import { join, orb, wire } from '../clay.js';
import { Body, noise, frame, neck, torso, leg, arm, hand, skull, headShape, eyes, place, lerp } from './anatomy.js';

const STONE='#fdf8ee', DEEP='#f0e9dc', o={ gloss:.22 };
/* Krullen: dikke kronkels in lagen over de schedel. */
function curls() {
  const c=new Body(STONE,.007), N=88;
  c.ball([0,.05,-.022],[.083,.079,.094],{ k:.01 }).ball([.07,.032,.0],[.02,.045,.045],{ both:true,k:.02 }).ball([0,-.02,-.075],[.062,.06,.045],{ k:.03 });
  for (let i=0;i<N;i++) {
    const y=1-i/(N-1)*1.5, r=Math.sqrt(Math.max(0,1-y*y)), a=i*2.39996, x=Math.sin(a)*r, z=Math.cos(a)*r;
    if (y<.36&&z>(Math.abs(x)>.6&&y>.02?.62:.3)||y<-.06&&z>-.16) continue;
    const lift=1+.07*noise(i*1.7,2,5), at=[x*.092*lift,.05+y*.092*lift,z*.105*lift-.02], F=frame(at,Math.abs(y)>.9?[0,0,-1]:[0,1,0],[x/.8,y,z/1.1]);
    const s=i%2?1:-1, R=.0195+.006*noise(i*3.1,1,2), t=i*1.7, pts=[];
    for (let j=0;j<=6;j++) { const q=t+s*j*.85, w=R*(1-j*.125); pts.push(F.p(Math.cos(q)*w,Math.sin(q)*w,.001+.0018*j)); }
    c.tube(pts,[.0075,.0105,.0118,.0114,.0105,.0095,.0085,.0075],{ k:.0018 });
  }
  return c.rough((x,y,z)=>.0012*Math.sin(x*210+Math.sin(z*90)*2)*Math.sin(y*190+z*120));
}
function davidHead() {
  const c=skull(new Body(STONE,.02),{ nose:1.1,jaw:1.08,brow:1.2 });
  return [...headShape(c).map(g=>[g,null,o]),[curls().build({ cell:.0074,box:[-.135,-.09,-.155,.135,.178,.125],shade:.85,reach:7 }),null,o],...eyes({ lid:'#ece6da',white:DEEP,iris:null }),
    ...[-1,1].map(s=>[orb(s*.0315+.002,.0035,.0793,.0035,.004,.002,[0,0,0],10),'#a89c8a'])];
}
/* Een doek om de heupen, geknoopt op zijn linkerheup, met een punt die langs het dijbeen valt. Hoort bij hetzelfde blok. */
function drape(P) {
  const c=new Body(STONE,.035), F=P, rows=[[.052,.150,.112],[.018,.158,.120],[-.020,.163,.125],[-.060,.165,.126],[-.100,.166,.124]];
  rows.forEach(([y,a,b],i)=>c.ball(F.p(0,y,-.002),[a+.012,.040,b+.012],{ k:.035,rot:F.rot([.0,.0,-.10+.03*i]) }));
  c.limb(F.p(-.02,-.10,.02),F.p(-.03,-.20,.03),.135,.115,{ k:.06 }).limb(F.p(.085,-.06,.02),F.p(.112,-.22,.055),.098,.088,{ k:.05 }).limb(F.p(-.088,-.06,.0),F.p(-.096,-.215,.012),.096,.090,{ k:.05 });
  // Knoop en vallende punt.
  c.ball(F.p(.165,.035,.045),[.032,.030,.030],{ k:.012 }).tube([F.p(.172,.03,.06),F.p(.196,-.05,.075),F.p(.204,-.15,.085),F.p(.210,-.27,.092)],[.022,.030,.036,.030],{ k:.02 }).tube([F.p(.158,.02,.07),F.p(.160,-.06,.105),F.p(.172,-.17,.118)],[.016,.022,.020],{ k:.018 });
  const inv=F.matrix().invert(), q=new THREE.Vector3();
  // Plooien waaieren uit vanaf de knoop.
  return c.rough((x,y,z)=>{ q.set(x,y,z).applyMatrix4(inv); const dx=q.x-.20, dy=q.y-.05, a=Math.atan2(dy,dx*(q.z>-.02?1:-1)), r=Math.hypot(dx,dy), side=q.z>-.02?1:0; const fan=Math.sin(a*17+r*9+2.2*noise(q.x*9,q.y*7,q.z*7)), fall=Math.sin(q.x*74+q.z*40+q.y*7+2*noise(q.x*11,q.y*5,4)); const k=side*Math.min(1,r*7)*Math.max(0,Math.min(1,(q.y+.16)*9)); const hem=-.215+.030*Math.sin(q.x*11+1)+.010*Math.sin(q.x*74+q.z*40)-(q.x>.14&&q.z>.03?.06:0); return (.0105*fan*k+.0085*fall*(1-k*.8))*(1+.3*noise(x*8,y*8,z*8))-Math.max(0,Math.min(.14,(hem-q.y)*2.4)); }).build({ cell:.0098,box:[-.26,.64,-.20,.27,1.08,.24],shade:.85 });
}
/* Vijgenblad van steen, zoals het gipsen afgietsel in Londen er een kreeg. */
function leaf(P) {
  const c=new Body(STONE,.01), F=frame(P.p(0,-.092,.112),P.Y.toArray(),P.Z.toArray()), tip=[[0,-.108,.021],[.062,-.066,.019],[-.062,-.066,.019],[.066,.014,.017],[-.066,.014,.017]], back=l=>-.02*(l/.1)**2;
  c.ball(F.p(0,-.026,-.004),[.042,.05,.014],{ k:.01,rot:F.rot() });
  for (const [x,y,r] of tip) { const l=Math.hypot(x,y); c.ball(F.p(x*.55,y*.55,back(l*.5)),[r,l*.42,.0105],{ rot:F.rot([0,0,Math.atan2(-x,y)]),k:.009 }).limb(F.p(x*.75,y*.75,back(l*.75)),F.p(x*1.06,y*1.06,back(l)-.004),.0105,.004,{ k:.009 }); }
  c.limb(F.p(0,.0,.004),F.p(.006,.038,-.006),.0065,.005,{ k:.006 });
  for (const [x,y] of tip) c.limb(F.p(0,.004,.0115),F.p(x*.9,y*.9,back(Math.hypot(x,y)*.9)+.0105),.0018,.0012,{ cut:true,k:.005 });
  return c.build({ cell:.0062,box:[-.14,.72,.02,.1,.95,.17],shade:.8 });
}
/* De slinger loopt van de linkerhand over de schouder en de rug naar de rechterhand. */
function sling(T,WL,WR) {
  const strap=(pts,w)=>[wire(pts,w,8,44),STONE,o];
  return [strap([[WL[0]-.07,WL[1]+.06,WL[2]-.0],T.p(.15,.262,.035),T.p(.13,.272,-.03),T.p(.09,.2,-.118),T.p(-.02,.04,-.128),T.p(-.12,-.13,-.1),[-.2,.98,-.1],[WR[0]-.01,WR[1]-.06,WR[2]-.03]],.0105),
    [orb(WL[0]-.07,WL[1]+.042,WL[2]+.004,.024,.033,.02,[.2,.3,.5],16),STONE,o]];
}
/* Ruwe sokkel van hetzelfde blok, met de boomstronk achter zijn standbeen. */
function rock() {
  const c=new Body(DEEP,.03);
  c.slab([0,-.012,-.02],[.68,.075,.46],.03).slab([.13,-.01,.07],[.42,.07,.38],.03,{ rot:[0,.35,0] });
  c.tube([[-.15,.0,-.13],[-.165,.2,-.125],[-.145,.42,-.105],[-.135,.6,-.085]],[.092,.066,.056,.04],{ k:.05 }).limb([-.17,.36,-.12],[-.235,.5,-.15],.034,.024,{ k:.03 }).limb([-.16,.2,-.13],[-.27,.27,-.09],.032,.022,{ k:.03 }).limb([-.2,.02,-.1],[-.27,.0,.0],.05,.03,{ k:.04 });
  return c.rough((x,y,z)=>y>.05?.007*Math.sin(Math.atan2(x+.15,z+.12)*9+y*7)+(noise(x*24,y*9,z*24)-.5)*.012:(noise(x*15,y*22,z*15)-.5)*.026);
}
export function david() {
  const P=frame([-.026,.975,0],[.1,.995,.0],[-.04,0,1]), T=frame([-.004,1.275,-.004],[-.085,.99,-.03],[.06,.02,1]), c=new Body(STONE,.03);
  torso(c,P,T);
  leg(c,P.p(-.088,-.035,0),[-.112,.503,.02],[-.094,.105,-.022],[-.16,0,1],-1,{ toes:[-.22,0,1] });
  leg(c,P.p(.088,-.035,0),[.148,.512,.108],[.214,.112,.004],[.42,0,1],1,{ toes:[.62,-.12,1] });
  const HF=frame(T.p(-.006,.418,.012),[.03,1,.02],[1.0,-.02,.72],1);
  const SR=T.p(-.198,.18,-.012), SL=T.p(.198,.19,-.008), ER=[-.262,1.152,-.045], WR=[-.243,.898,.02], EL=[.292,1.2,.012], WL=[.222,1.43,.106];
  arm(c,SR,ER,WR,[-.25,0,1],-1,{ fat:1.12 }); arm(c,SL,EL,WL,[.1,.2,1],1,{ fat:1.12 });
  neck(c,T,{ p:(x,y,z)=>HF.p(x*1.16,y*1.16,z*1.16) },{ thick:1.08 });
  const list=[[c.build({ cell:.0115,box:[-.36,.135,-.2,.4,1.62,.26],shade:.75 }),null,o],[c.build({ cell:.0092,box:[-.21,.0,-.13,.36,.166,.27],shade:.8 }),null,o]];
  // Zijn rechterhand is groot en hangt ontspannen; de linker houdt de slinger vast.
  const h=new Body(STONE,.01), WF=frame(WR,[.03,-1,.1],[.95,.1,-.25]); hand(h,WF,1,{ size:1.16,stub:lerp(WR,ER,.2),curl:[.34,.42,.5,.55],thumb:[.35,.32],o:{} });
  list.push([h.build({ cell:.0074,box:[-.33,.66,-.09,-.14,.95,.15],shade:.9 }),null,o]);
  const g=new Body(STONE,.01); hand(g,frame(WL,[-.42,.72,-.32],[-.35,-.45,-.7]),-1,{ size:1.14,stub:lerp(WL,EL,.2),curl:[.62,.66,.7,.74],thumb:[.5,.4] });
  list.push([g.build({ cell:.0074,box:[.06,1.38,-.02,.32,1.62,.2],shade:.9 }),null,o]);
  for (const [q,clr,k] of davidHead()) list.push([place(q,HF,1.16),clr,k]);
  list.push([drape(P),null,o],...sling(T,WL,WR),[rock().build({ cell:.019,box:[-.42,-.06,-.34,.4,.72,.3],shade:.9 }),null,{ gloss:.1 }]);
  return join(list);
}
