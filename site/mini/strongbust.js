/* De gespierde tong: een marmeren buste met zweetband, een grijns en een geopende mond. Meters; het midden van het hoofd is de oorsprong, voorkant naar +z.
   De sokkel begint op y = BASE, de vloer ligt op y = FLOOR. */
import * as THREE from 'three';
import { join, orb, wire } from '../clay.js';
import { Body, frame, noise, torso, neck, skull, eyes } from './anatomy.js';
import { bake } from '../craft.js';
import { tau } from './kit.js';

export const BASE=-.435, FLOOR=-1.60;
const STONE='#fbf6ee', DEEP='#efe8dc', o={ gloss:.2 };
function* headOf() {
  const c=skull(new Body(STONE,.02),{ nose:1.06,jaw:1.02,brow:1.25 });
  // De kaak zakt open, de wangen komen omhoog in een lach.
  c.ball([0,-.104,.052],[.024,.018,.022],{ k:.022 }).limb([.048,-.052,-.004],[.028,-.094,.040],.020,.018,{ both:true,k:.026 }).ball([.041,-.030,.064],[.020,.015,.017],{ both:true,k:.016 }).limb([.018,.030,.083],[.046,.034,.070],.0050,.0036,{ both:true,k:.008 });
  c.ball([0,-.0675,.092],[.0275,.0155,.036],{ cut:true,k:.003 }).limb([.014,-.0620,.094],[.0300,-.0535,.082],.0070,.0035,{ both:true,cut:true,k:.003 });
  c.paint([0,-.0675,.070],[.030,.0155,.027],'#7a2c38',{ soft:.16 });
  const shade=.85; return [yield* c.sculpt({ cell:.0085,box:[-.105,-.16,-.13,.105,.14,.045],shade }),yield* c.sculpt({ cell:.0041,box:[-.082,-.134,.034,.082,.075,.124],shade })];
}
// Lippen: één gesloten rand om de open mond.
const LIPS=[[0,-.0505,.0985],[.015,-.0500,.0945],[.0285,-.0505,.0835],[.0345,-.0530,.0755],[.0280,-.0695,.0835],[.0150,-.0815,.0905],[0,-.0848,.0930]], lips=()=>{ const all=[...LIPS,...LIPS.slice(1,-1).reverse().map(([x,y,z])=>[-x,y,z])]; return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(all.map(p=>new THREE.Vector3(...p)),true),60,.0050,8,true); };
/* Baard en snor: krullen die in rijen langs de kaak vallen. */
function beard() {
  const c=new Body(STONE,.008); c.ball([0,-.116,.050],[.047,.030,.040],{ k:.02 }).limb([.068,-.020,-.002],[.052,-.080,.030],.014,.022,{ both:true,k:.02 }).limb([.052,-.080,.030],[.018,-.112,.062],.022,.024,{ both:true,k:.02 }).ball([0,-.145,.046],[.030,.026,.028],{ k:.02 });
  for (let v=0; v<5; v++) { const m=[11,12,10,7,4][v]; for (let i=0; i<m; i++) { const a=((i+.5)/m*2-1)*[1.55,1.40,1.15,.95,.7][v], up=Math.abs(a)/1.55, front=Math.cos(a), x=Math.sin(a)*[.073,.070,.061,.047,.028][v], y=[-.098,-.116,-.137,-.156,-.172][v]+.088*up**1.7*[1,.85,.7,.5,.3][v], z=.010+front*[.082,.082,.076,.066,.056][v]-.012*up; if (v===0&&Math.abs(x)<.034&&y>-.103+.0) { if (Math.abs(x)>.030) continue; }
      const F=frame([x,y-(v===0&&Math.abs(x)<.036?.008:0),z],[0,1,0],[x*1.1,-.02-.012*v,front*.09]), s=(i+v)%2?1:-1, R=.0125+.003*rndOf(i*7+v*31), t=1.4+rndOf(i*3+v*17)*1.4, pts=[]; for (let j=0; j<=6; j++) { const q=t+s*j*.92, w=R*(1-j*.13); pts.push(F.p(Math.cos(q)*w,Math.sin(q)*w*1.15,.001+.0017*j)); } c.tube(pts,[.0062,.0086,.0094,.0090,.0082,.0074,.0066],{ k:.0018 }); } }
  for (const k of [0,1,2]) c.tube([[.003+.001*k,-.0385-.0030*k,.1060-.001*k],[.018,-.0395-.0034*k,.1010-.001*k],[.034,-.0450-.0036*k,.0880],[.0455,-.0515-.0030*k,.0740],[.0520,-.0470-.0010*k,.0680]],[.0030,.0048,.0050,.0038,.0020],{ both:true,k:.0016 });
  return c.rough((x,y,z)=>.0010*Math.sin(x*210+Math.sin(z*90)*2)*Math.sin(y*190+z*120));
}
const rndOf=i=>{ const s=Math.sin(i*127.1+11.7)*43758.5453; return s-Math.floor(s); };
/* Krullen: korte lokken in lagen; onder de band liggen ze plat tegen het hoofd. */
function curls() {
  const c=new Body(STONE,.007), N=104; c.ball([0,.046,-.022],[.082,.080,.094],{ k:.01 }).ball([0,-.02,-.072],[.062,.06,.045],{ k:.03 });
  for (let i=0; i<N; i++) { const y=1-i/(N-1)*1.55, r=Math.sqrt(Math.max(0,1-y*y)), a=i*2.39996+.7, x=Math.sin(a)*r, z=Math.cos(a)*r; if (y<.24&&z>(Math.abs(x)>.60&&y>-.10?.50:.30)||y<-.10&&z>-.16) continue;
    const band=Math.abs(y-.22+.16*z)<.13, lift=(band?.97:1.06)+.07*noise(i*1.7,2,5), at=[x*.090*lift,.046+y*.090*lift,z*.104*lift-.02], F=frame(at,Math.abs(y)>.9?[0,0,-1]:[0,1,0],[x/.8,y,z/1.1]), s=i%2?1:-1, R=.0185+.006*noise(i*3.1,1,2), t=i*1.7, pts=[]; for (let j=0; j<=6; j++) { const q=t+s*j*.9, w=R*(1-j*.13); pts.push(F.p(Math.cos(q)*w,Math.sin(q)*w,.001+.002*j)); } c.tube(pts,[.0075,.0105,.0118,.0112,.0100,.0090,.0080],{ k:.0018 }); }
  return c.rough((x,y,z)=>.0012*Math.sin(x*210+Math.sin(z*90)*2)*Math.sin(y*190+z*120));
}
export function* bust() {
  const L=(yield* headOf()).map(g=>[g,null,o]); yield; L.push([yield* curls().sculpt({ cell:.0064,box:[-.135,-.09,-.155,.135,.178,.125],shade:.85,reach:7 }),null,o]); yield;
  L.push([lips(),STONE,{ gloss:.35 }],[yield* beard().sculpt({ cell:.0060,box:[-.100,-.200,-.040,.100,.005,.125],shade:.85,reach:7 }),null,o]); yield; L.push(...eyes({ lid:'#f3ece0',white:'#fbf7f0',iris:null,ball:.0146,open:1.25 })); for (const s of [-1,1]) L.push([orb(s*.0295,.0008,.0797,.0046,.0052,.0018,undefined,12),'#7d7062']); // kijkt naar zijn eigen tong
  const T=frame([0,-.362,-.012],[0,1,-.04],[0,0,1]), P=frame([0,-.66,-.01],[0,1,0],[0,0,1]), c=new Body(STONE,.03); torso(c,P,T); for (const s of [-1,1]) c.ball([s*.172,-.205,-.015],[.056,.060,.058],{ k:.03 });
  neck(c,T,{ p:(x,y,z)=>[x*1.05,y*1.05,z*1.05] },{ thick:1.16 }); c.ball([0,-.72,.0],[.40,.345,.40],{ cut:true,k:.016 }); for (const s of [-1,1]) c.slab([s*.315,-.30,0],[.24,.7,.6],.02,{ cut:true,k:.014,rot:[0,0,s*-.10] });
  L.push([yield* c.sculpt({ cell:.0098,box:[-.215,-.44,-.16,.215,-.07,.16],shade:.75 }),null,o]); yield;
  // Gedraaide voet onder de buste.
  L.push([new THREE.LatheGeometry([[0,BASE],[.088,BASE],[.092,BASE+.012],[.088,BASE+.024],[.072,BASE+.032],[.056,BASE+.046],[.050,BASE+.066],[.058,BASE+.080],[.074,BASE+.090],[.078,BASE+.102],[.0,BASE+.112]].map(p=>new THREE.Vector2(...p)),48),STONE,{ gloss:.3 }]);
  // Boventanden, één voor één.
  for (let i=0; i<8; i++) { const a=(i-3.5)*.285; L.push([orb(Math.sin(a)*.0255,-.0570,.0665+Math.cos(a)*.0220,.0040,.0062,.0030,[0,a,0],8),'#fffdf6',{ gloss:.7 }]); }
  yield; return join(L);
}
// Badstoffen zweetband, schuin om het voorhoofd.
export function band() { const A=96, B=10, pos=[], col=[], idx=[], c=new THREE.Color(), d=new THREE.Color('#e8453c'), w=new THREE.Color('#fff3e0'); for (let i=0; i<=B; i++) for (let j=0; j<=A; j++) { const v=i/B*2-1, a=j/A*tau, puff=.0070*Math.sqrt(Math.max(0,1-v**4)); const x=Math.sin(a)*(.0915+puff), z=Math.cos(a)*(.1045+puff)-.0165; pos.push(x,.063-.020*Math.cos(a)+v*.0150,z); c.copy(Math.abs(Math.abs(v)-.42)<.13?w:d); col.push(c.r,c.g,c.b); if (i<B&&j<A) { const p=i*(A+1)+j, q=p+A+1; idx.push(p,p+1,q,p+1,q+1,q); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
export const plinth=()=>bake((g,{ box })=>{ const c='#f3ece2', h=BASE-FLOOR; box(g,c,0,BASE-.014,0,.400,.028,.400,.006); box(g,c,0,BASE-.040,0,.372,.026,.372,.008); box(g,c,0,BASE-h/2-.02,0,.330,h-.12,.330,.004); for (let i=0; i<4; i++) { const a=i*Math.PI/2, X=Math.sin(a), Z=Math.cos(a), q=(u,v,w,t)=>{ const m=box(g,'#e6ddd0',X*.166+Z*u,BASE-h/2-.02+v,Z*.166-X*u,w,t,.008,.002); m.rotation.y=a; }; q(0,h*.36,.25,.010); q(0,-h*.36,.25,.010); q(.125,0,.010,h*.73); q(-.125,0,.010,h*.73); } box(g,c,0,FLOOR+.065,0,.372,.026,.372,.008); box(g,c,0,FLOOR+.026,0,.410,.052,.410,.006); });
// Gewichtschijf met de as langs x, straal en dikte 1: eerst mooi, daarna eenvoudig voor een hele rij.
const turned=(rows,n)=>{ const g=new THREE.LatheGeometry(rows.map(([r,x])=>new THREE.Vector2(r,x)),n).rotateZ(-Math.PI/2), p=g.attributes.position, c=[]; for (let i=0; i<p.count; i++) { const r=Math.hypot(p.getY(i),p.getZ(i)), k=r<.215?[.62,.60,.58]:r>.60&&r<.70?[1.5,1.45,1.35]:[1,1,1]; c.push(...k); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g; };
export const disc=()=>turned([[.10,-.5],[.20,-.5],[.215,-.42],[.24,-.34],[.66,-.36],[.73,-.5],[.95,-.5],[1,-.36],[1,.36],[.95,.5],[.73,.5],[.66,.36],[.24,.34],[.215,.42],[.20,.5],[.10,.5]],32);
export const wheel=()=>turned([[.10,-.5],[.96,-.5],[1,-.3],[1,.3],[.96,.5],[.10,.5]],24);
export { wire };
