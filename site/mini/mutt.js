// Een straathondje dat zit en omhoog kijkt. In meters, voorkant naar +z. Kop en staart zijn los.
import { join, orb, wire } from '../clay.js';
import { Body, noise } from './anatomy.js';

const FUR='#efe3cf', TAN='#a4693c', DARK='#2a1c18', KIND=12;
const hairs=(x,y,z)=>.0035*Math.sin(y*150+noise(x*30,y*18,z*30)*7+x*60)*.5+.004*(noise(x*70,y*45,z*70)-.5);
export function mutt() {
  const b=new Body(FUR,.045);
  b.ball([0,.13,-.12],[.092,.105,.11]).ball([0,.215,-.045],[.079,.11,.092]).ball([0,.3,.03],[.071,.088,.074]).limb([0,.33,.035],[0,.42,.062],.058,.047,{ k:.04 }).ball([0,.27,.075],[.05,.07,.04]);
  b.limb([.05,.265,.06],[.053,.14,.095],.031,.0215,{ both:true,k:.03 }).limb([.053,.14,.095],[.054,.03,.1],.02,.0185,{ both:true,k:.02 }).ball([.055,.02,.118],[.024,.02,.034],{ both:true,k:.014 });
  b.ball([.082,.115,-.085],[.042,.088,.094],{ both:true,k:.03,rot:[.5,0,0] }).limb([.092,.055,-.03],[.098,.026,.03],.026,.021,{ both:true,k:.02 }).ball([.1,.019,.058],[.023,.019,.034],{ both:true,k:.014 });
  b.paint([.045,.2,-.12],[.09,.11,.1],TAN,{ soft:.18 }).paint([0,.005,.12],[.2,.012,.05],'#d8c5a8',{ soft:.6,power:.5 }).rough(hairs);
  const h=new Body(FUR,.03);
  h.ball([0,.045,.0],[.063,.06,.066]).limb([0,.028,.05],[0,.018,.118],.034,.0225,{ k:.03 }).ball([0,.066,.034],[.04,.028,.034]).ball([.032,.024,.032],[.03,.03,.034],{ both:true });
  h.limb([.046,.09,-.008],[.066,.113,.008],.022,.018,{ both:true,k:.016,c:TAN }).limb([.066,.113,.01],[.079,.083,.04],.018,.0085,{ both:true,k:.01,c:TAN }).limb([0,.004,.052],[0,-.004,.1],.016,.012,{ k:.012 });
  h.limb([.016,.0085,.116],[.026,.004,.07],.003,.003,{ both:true,cut:true,k:.005 }).paint([.05,.065,.01],[.036,.06,.07],TAN,{ both:true,soft:.2 }).rough((x,y,z)=>hairs(x,y,z)*.7);
  const head=[[h.build({ cell:.0085,box:[-.11,-.045,-.09,.11,.15,.16],shade:.75 }),null,{ gloss:KIND }],[orb(0,.034,.137,.0135,.0105,.0095),DARK,{ gloss:.8 }]];
  for (const s of [-1,1]) head.push([orb(s*.0275,.055,.0605,.0095,.01,.008),DARK,{ gloss:1 }],[orb(s*.0265-.003,.0595,.068,.0024),'#ffffff',{ gloss:1 }],[wire([[s*.016,.0665,.0665],[s*.028,.0695,.064],[s*.038,.063,.057]],.0022,5,8),'#7d5532',{ gloss:0 }]);
  const collar=[]; for (let i=0;i<=24;i++) { const a=i/24*6.2832; collar.push([Math.sin(a)*.0525,.385+.012*Math.cos(a+.3)*-1,.052+Math.cos(a)*.054]); }
  const t=new Body(FUR,.02).tube([[0,0,0],[0,.03,-.05],[0,.085,-.075],[0,.135,-.06]],[.017,.017,.014,.006]).rough(hairs);
  return { body:join([[b.build({ cell:.0105,box:[-.15,-.005,-.26,.15,.46,.18],floor:0,shade:.8 }),null,{ gloss:KIND }],[wire(collar,.0075,7,40),'#a8322c',{ gloss:.4 }],[orb(0,.352,.107,.011,.012,.004),'#e0b050',{ gloss:.9 }]]),
    head:join(head),tail:join([[t.build({ cell:.0085,box:[-.03,-.03,-.11,.03,.16,.03],shade:.6 }),null,{ gloss:KIND }]]) };
}
