import { Clay, join, orb, wire, noise } from '../clay.js';
import { matte, blot } from '../studio.js';

const amber = '#e5863d', dark = '#a84922', cream = '#fff1cb', ink = '#221825';
const fur = (x,y,z) => (noise(x*32,y*35,z*31)-.5)*.009;
let tabby;

// Een zittende rood-witte kat. Pootjes, borst, staart en achterpoten lopen in elkaar over.
function sculptCat() {
  const cat = new Clay(amber,.089);
  cat.ball([0,.44,-.095],[.457,.461,.493])
    .limb([0,.405,.06],[0,.919,.132],.366,.285)
    .ball([.342,.301,-.059],[.205,.287,.283],{both:true,rot:[.42,0,-.1]})
    .limb([.156,.647,.274],[.158,.095,.341],.128,.103,{both:true,k:.061})
    .ball([.16,.077,.397],[.129,.085,.157],{both:true,c:cream,k:.044})
    .ball([.371,.077,.184],[.133,.079,.18],{both:true,c:cream,k:.044})
    .tube([[0,.154,-.4],[.314,.11,-.592],[.635,.099,-.437],[.674,.097,-.15],[.607,.13,.106]],[.117,.102,.091,.092,.073],{k:.05})
    .paint([0,.661,.396],[.18,.39,.148],cream)
    .paint([0,.906,.41],[.236,.182,.199],cream)
    .paint([.583,.104,.116],.134,cream)
    .paint([.46,.28,-.01],[.153,.035,.28],dark,{both:true})
    .paint([.412,.396,-.082],[.13,.029,.255],dark,{both:true})
    .rough(fur);
  const legs=cat.build({cell:.038,box:[-.62,-.09,-.77,.868,1.3,.636],floor:0,shade:.71});
  const head = new Clay(amber,.07);
  head.ball([0,.052,0],[.462,.407,.4])
    .ball([.172,-.058,.132],[.264,.238,.247],{both:true})
    .ball([.094,-.093,.361],[.154,.13,.112],{both:true,c:cream,k:.064,edge:.024})
    .ball([0,-.175,.28],[.168,.104,.127],{c:cream})
    .limb([.297,.257,-.059],[.402,.609,-.144],.185,.03,{both:true,k:.058})
    .limb([.288,.265,.022],[.395,.568,-.092],.117,.013,{both:true,k:.024,c:'#ee926c',edge:.008})
    .paint([0,.245,.35],[.052,.124,.082],dark,{soft:.18})
    .paint([.122,.284,.293],[.035,.13,.089],dark,{both:true,soft:.17})
    .paint([.362,-.009,.276],[.127,.026,.067],dark,{both:true})
    .paint([.336,-.094,.254],[.142,.022,.085],dark,{both:true})
    .rough(fur);
  const face=[[head.build({cell:.026,box:[-.53,-.42,-.49,.53,.694,.564],shade:.62})]];
  face.push([orb(0,-.068,.474,.068,.04,.034),'#813836',{gloss:.72}]);
  for (const sign of [-1,1]) {
    const x=sign*.197;
    face.push([orb(x,.063,.361,.078,.092,.054),'#473122'],
      [orb(x,.064,.378,.072,.077,.052),'#90bb6a',{gloss:.53}],
      [orb(x,.069,.419,.03,.068,.023),ink,{gloss:.84}],
      [orb(x-.01,.105,.438,.015),[3,3,3]],
      [wire([[0,-.082,.481],[.016*sign,-.143,.464],[.068*sign,-.156,.458],[.108*sign,-.145,.456]],.008),ink]);
    for (let i=0;i<3;i++) {
      const y=-.086-.036*i;
      face.push([wire([[.135*sign,y,.454],[.304*sign,y+.018,.469],[.574*sign,y+.065-.041*i,.44]],.005,4,8),cream]);
    }
  }
  return { body:join([[legs]]), head:join(face) };
}

export function sittingCat(root,kit) {
  tabby ??= sculptCat();
  const material=matte(),group=kit.group(root);
  kit.mesh(group,tabby.body,material);
  const head=kit.mesh(group,tabby.head,material,0,1.121,.158);
  blot(group,.795,.689,'#491e28',.39,.011);
  return {
    group,
    pose(t) {
      head.rotation.y=.118+.24*Math.sin(t*.86);
      head.rotation.z=.049*Math.sin(t*.641)-.034;
      head.rotation.x=-.116+.036*Math.cos(t*1.336);
      head.position.y=1.121+.007*Math.sin(t*2.35);
    },
  };
}
