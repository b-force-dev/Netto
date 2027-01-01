// Een Canadese gans op het water: bruin lijf, zwarte hals, witte wang. Lang ongeveer 1, kijkt naar +z, waterlijn op y = 0.
import { Clay, join, orb } from '../clay.js';

const BROWN='#8a6f58', PALE='#dccdb8', DARK='#4d3b30', BLACK='#1b1a1d', WHITE='#f4efe6';
export function goose() {
  const b=new Clay(BROWN,.05);
  b.ball([0,.10,-.06],[.205,.185,.40]).ball([0,.11,.20],[.165,.165,.17],{ c:PALE,k:.08,edge:.06 }).ball([0,.17,-.44],[.085,.045,.17],{ rot:[.35,0,0],c:BLACK,edge:.05 }).ball([0,.06,-.38],[.13,.10,.15],{ c:WHITE,edge:.05 })
    .ball([.150,.17,-.12],[.085,.125,.34],{ both:true,rot:[.10,0,-.25],k:.02,c:DARK,edge:.03 })
    .limb([0,.17,.27],[0,.36,.36],.088,.058,{ k:.06,c:BLACK,edge:.03 }).limb([0,.36,.36],[0,.56,.335],.058,.050,{ c:BLACK,k:.03 }).limb([0,.56,.335],[0,.655,.365],.050,.056,{ c:BLACK,k:.03 })
    .ball([0,.675,.395],[.062,.062,.085],{ c:BLACK,k:.03 }).limb([0,.665,.455],[0,.650,.545],.036,.020,{ c:BLACK,k:.02 })
    .paint([.060,.655,.375],[.030,.055,.040],WHITE,{ both:true,soft:.25 }).paint([0,.618,.40],[.045,.022,.035],WHITE,{ soft:.3 });
  for (let i=0; i<4; i++) b.paint([.19,.20-.045*i,-.10-.07*i],[.09,.010,.15],PALE,{ both:true,soft:.5,power:.5 });
  const list=[[b.build({ cell:.031,box:[-.32,-.12,-.68,.32,.78,.62],shade:.75 }),null,{ gloss:.12 }]];
  for (const s of [-1,1]) list.push([orb(s*.054,.694,.420,.011,.012,.012,[0,0,0],8),'#050505',{ gloss:1 }],[orb(s*.061,.699,.427,.0035,.0035,.0035,[0,0,0],5),[3,3,3]]);
  return join(list);
}
