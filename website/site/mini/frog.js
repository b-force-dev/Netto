// Een kikker op een leliebad. Kop en lijf zijn los, zodat hij kan opkijken en knipperen. Lang ongeveer 1, kijkt naar +z.
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { tau } from './kit.js';

const G='#6aa53c', D='#3b7030', P='#ece6b8';
export function frog() {
  const b=new Clay(G,.06);
  b.ball([0,.26,-.12],[.275,.205,.37],{ rot:[-.46,0,0] }).ball([0,.38,.12],[.215,.155,.17],{ k:.09 }).ball([0,.23,.09],[.2,.16,.21],{ c:P,k:.08,edge:.03 })
    .limb([.2,.2,-.3],[.43,.25,.08],.125,.095,{ both:true,k:.05 }).limb([.43,.23,.08],[.30,.075,-.27],.07,.045,{ both:true,k:.03 }).limb([.30,.045,-.27],[.45,.03,.07],.04,.03,{ both:true,k:.03 })
    .limb([.18,.31,.14],[.265,.15,.27],.066,.05,{ both:true,k:.04 }).limb([.265,.15,.27],[.215,.03,.37],.045,.032,{ both:true,k:.03 });
  for (const [x,z] of [[.33,.18],[.45,.21],[.55,.15]]) b.limb([.45,.025,.06],[x+.04,.018,z],.022,.02,{ both:true,k:.015 }).ball([x+.04,.02,z],[.032,.018,.032],{ both:true,k:.01 });
  for (const [x,z] of [[.12,.45],[.2,.49],[.3,.46]]) b.limb([.215,.025,.37],[x,.016,z],.018,.016,{ both:true,k:.012 }).ball([x,.018,z],[.026,.016,.026],{ both:true,k:.01 });
  for (const [x,y,z,r] of [[.12,.42,-.08,.05],[-.1,.38,-.2,.06],[.05,.28,-.38,.05],[-.17,.32,-.05,.045],[.18,.29,-.24,.045]]) b.paint([x,y,z],[r,r*1.4,r],D,{ soft:.4 });
  for (const s of [-1,1]) for (let i=0; i<4; i++) b.paint([s*(.42-.04*i),.30-.03*i,-.02-.08*i],[.05,.03,.022],D,{ soft:.4 });
  b.rough((x,y,z)=>.005*noise(x*38,y*38,z*38));
  // De kop draait om de nek: het draaipunt ligt op nul.
  const h=new Clay(G,.05), y=-.36, z=-.14;
  h.ball([0,.415+y,.24+z],[.245,.125,.24]).ball([0,.35+y,.33+z],[.21,.075,.175],{ c:P,k:.05,edge:.025 }).ball([.143,.53+y,.25+z],[.088,.088,.088],{ both:true,k:.04 })
    .paint([.21,.40+y,.10+z],[.05,.05,.12],D,{ both:true,soft:.4 }).paint([0,.52+y,.18+z],[.05,.04,.08],D,{ soft:.4 }).paint([0,.47+y,.38+z],[.07,.03,.04],'#8cc255',{ soft:.6 }).rough((x,q,w)=>.004*noise(x*42,q*42,w*42));
  const eyes=[], lids=[]; for (const s of [-1,1]) { const e=[s*.176,.552+y,.278+z]; eyes.push([orb(...e,.056,.062,.060,[0,s*.5,0],18),'#e8b233',{ gloss:.9 }],[orb(s*.201,.556+y,.303+z,.038,.030,.045,[0,s*.55,0],14),'#0d0a08',{ gloss:1 }],[orb(s*.214,.582+y,.332+z,.012,.012,.010,[0,0,0],8),[3,3,3]],[orb(s*.197,.536+y,.340+z,.005,.005,.005,[0,0,0],6),[1.6,1.6,1.5]]); }
  const face=[[h.build({ cell:.021,box:[-.36,-.12,-.18,.36,.32,.42],shade:.7 }),null,{ gloss:.45 }],[wire([[-.215,.37+y,.33+z],[-.14,.374+y,.445+z],[0,.382+y,.487+z],[.14,.374+y,.445+z],[.215,.37+y,.33+z]],.0065,5,26),'#2b5420'],[orb(.035,.43+y,.468+z,.007,.007,.007,[0,0,0],6),'#24401c'],[orb(-.035,.43+y,.468+z,.007,.007,.007,[0,0,0],6),'#24401c']];
  return { body:join([[b.build({ cell:.024,box:[-.66,-.01,-.56,.66,.58,.58],floor:0,shade:.8 }),null,{ gloss:.4 }]]),head:join(face),eyes:join(eyes),neck:[0,.36,.14] };
}
// Een leliebad met een keep, aders en een opstaande rand; straal 1.
export function pad() {
  const pos=[], col=[], idx=[], S=64, N=9, c=new THREE.Color(), a0=new THREE.Color('#2c5c34'), a1=new THREE.Color('#58833a'), rim=new THREE.Color('#8a4a34');
  for (let i=0; i<=N; i++) for (let j=0; j<=S; j++) { const q=i/N, a=.16+(tau-.32)*j/S, vein=Math.abs(((a/tau*17)%1)-.5)*2, R=q*(1+.035*Math.sin(a*5)+.02*Math.sin(a*11)); pos.push(Math.sin(a)*R,.012+.055*Math.max(0,q-.8)**1.3*(1+.5*Math.sin(a*3))*3+.012*(1-vein)*q,Math.cos(a)*R); c.copy(a0).lerp(a1,.25+.55*(1-q)+.35*(vein>.86?1:0)).lerp(rim,q>.95?.7:0); const s=.82+.18*vein; col.push(c.r*s,c.g*s,c.b*s); if (i<N&&j<S) { const p=i*(S+1)+j, e=p+S+1; idx.push(p,e,p+1,p+1,e,e+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return join([[g]]);
}
