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

// Een liggende Vlaamse reus, van staartpunt tot neus gemeten langs de lange as.
export function giantRabbit(root,kit) {
  const oat='#c38859',ivory='#fff0d6',tan='#a96640',smoke='#6c4539';
  const skin=new Clay(oat,.081);
  skin.ball([0,.374,-.103],[.393,.362,.768])
    .ball([0,.444,-.509],[.439,.424,.459])
    .ball([.296,.284,-.498],[.221,.275,.397],{both:true,c:tan,rot:[.32,.1,0]})
    .limb([.267,.085,-.499],[.296,.067,-.171],.104,.097,{both:true,c:ivory,k:.055})
    .ball([0,.362,.366],[.323,.35,.386])
    .limb([.176,.287,.481],[.187,.083,.796],.103,.084,{both:true})
    .ball([.185,.071,.809],[.106,.084,.162],{both:true,c:ivory,k:.041})
    .ball([0,.553,-.989],[.175,.161,.156],{c:ivory,k:.044})
    .limb([0,.449,.443],[0,.622,.661],.245,.264)
    .ball([0,.686,.716],[.298,.287,.345],{k:.068})
    .ball([0,.615,.907],[.24,.186,.234])
    .ball([.061,.554,1.063],[.111,.104,.112],{both:true,c:ivory,k:.057})
    .paint([0,.285,.675],[.244,.312,.149],ivory)
    .paint([0,.512,.893],[.177,.101,.277],ivory)
    .paint([.23,.694,.842],[.079,.083,.11],smoke,{both:true})
    .paint([.096,.797,.931],[.038,.134,.112],ivory,{both:true,power:.54})
    .rough(fur);
  const parts=[[skin.build({cell:.034,box:[-.594,-.094,-1.23,.594,1.064,1.239],floor:0,shade:.71})]];
  for(const s of [-1,1]){
    parts.push([orb(s*.249,.709,.86,.043,.061,.061),'#28191a',{gloss:.91}],
      [orb(s*.284,.732,.881,.014),[4,3.8,3.3]],
      [wire([[0,.57,1.169],[.043*s,.525,1.171],[.106*s,.517,1.154]],.006),smoke]);
    for(let i=0;i<3;i++){
      const y=.596-i*.028;
      parts.push([wire([[.1*s,y,1.152],[.244*s,y+.015,1.15],[.39*s,y+.051-i*.043,1.128]],.0046,4,8),ivory]);
    }
  }
  parts.push([orb(0,.614,1.169,.054,.03,.025),'#b6635f',{gloss:.38}]);
  const material=matte();
  const bunny=kit.group(root);
  kit.mesh(bunny,join(parts),material);
  const ears=[];
  for(const s of [-1,1]){
    const ear=kit.group(bunny,.116*s,.852,.557);
    const outer=orb(0,.364,0,.108,.437,.071,[0,0,0],24);
    const inner=orb(0,.393,.038,.076,.326,.047,[0,0,0],18);
    // Naar het puntje lopen de oren toe, aan de basis zijn ze wat smaller.
    for(const shape of [outer,inner]){
      const p=shape.attributes.position;
      for(let i=0;i<p.count;i++){
        const y=p.getY(i);
        p.setX(i,p.getX(i)*(.7+.5*y));
        p.setZ(i,p.getZ(i)+y*y*.142);
      }
      shape.computeVertexNormals();
    }
    kit.mesh(ear,join([[outer,tan],[inner,'#efaa92']]),material);
    ear.rotation.set(s<0?-.92:-.56,s*.579,-s*.121,'YXZ');
    ears.push(ear);
  }
  bunny.rotation.y=1.327;
  return t=>{
    ears[0].rotation.x=-.92+.044*Math.sin(t*1.67);
    ears[1].rotation.x=-.56+.083*Math.sin(t*2.091);
    bunny.scale.y=1+.016*Math.sin(t*2.61);
  };
}
