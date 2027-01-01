import { baking, loft, shine } from '../craft.js';
import { whole } from '../slow.js';
import { tau } from './kit.js';

// Tweemotorig passagiersvliegtuig, met een gestroomlijnde neus en een hoge staart.
export const airliner=()=>whole(airlining());
export function airlining(){
  const ink='#133867',ice='#f3f6fc',grey='#b1c8de',red='#f4563f',dark='#13243c';
  const skin=loft([
    [-3.34,.274,.021],[-3.264,.254,.079],[-2.81,.172,.181],[-2.39,.071,.32],
    [-1.992,.025,.413],[-1.485,0,.444],[1.94,0,.444],[2.198,-.016,.428],
    [2.364,-.058,.389],[2.549,-.112,.314],[2.737,-.165,.228],[2.892,-.19,.114],[2.96,-.191,.023],
  ].map(([x,y,r])=>Array.from({length:28},(_,i)=>[x,y+Math.cos(i*tau/28)*r,Math.sin(i*tau/28)*r])));
  return baking((jet,{group,box,disc,plate,ball,ring,rod})=>{
    plate(jet,ink,[[-3.052,.24],[-3.341,1.623],[-3.004,1.632],[-2.322,.63],[-1.976,.301]],.113,.03);
    for(const s of [-1,1]){
      const tail=plate(jet,red,[[-3.174,.761],[-3.225,1.027],[-2.61,1.027],[-2.429,.761]],.014,.005);
      tail.position.z=.071*s;
      const side=group(jet);
      side.rotation.x=s*Math.PI/2;
      const fin=plate(side,grey,[[-3.201,.06],[-2.473,.12],[-3.099,1.359],[-3.373,1.407]],.051,.023);
      fin.position.z=-s*.293;
      const wing=plate(side,grey,[[-1.272,.122],[.853,.144],[-.81,3.073],[-1.219,3.146],[-.881,1.462]],.127,.026);
      wing.position.z=s*.178;
      rod(jet,'#e5f4fe',[.752,-.179,s*.349],[-.796,-.179,s*3.072],.042);
      const tip=plate(jet,ink,[[-1.245,-.202],[-.806,-.202],[-1.069,.148],[-1.252,.198]],.057,.011);
      tip.position.z=3.102*s;
      const lamps=ball(jet,s>0?'#ff3b22':'#36d58a',-.806,-.124,3.124*s,.056);
      shine(lamps);
      const nacelle=group(jet,.421,-.454,1.171*s);
      for(const [color,x,r,h] of [[ink,.015,.282,.899],[grey,.46,.274,.043],[dark,.491,.213,.042],['#6f8ea8',-.455,.218,.221]]){
        disc(nacelle,color,x,0,0,r,h,r,24).rotation.z=Math.PI/2;
      }
      ball(nacelle,grey,.517,0,0,.049);
      ring(nacelle,grey,.516,0,0,.251,.037).rotation.y=Math.PI/2;
      for(let i=0;i<19;i++){
        const x=-1.848+i*.196;
        box(jet,dark,x,.106,s*(i===0?.406:.431),.098,.124,.026,.026);
      }
      box(jet,grey,1.961,.018,s*.443,.247,.49,.032,.039);
      box(jet,ice,1.961,.018,s*.461,.184,.441,.023,.024);
      box(jet,dark,1.967,.109,s*.474,.107,.099,.013,.028);
      for(let j=0;j<3;j++){
        const pane=box(jet,ink,2.273+.113*j,.108,s*[.367,.304,.194][j],.166,.152,.057,.024);
        pane.rotation.set(-s*.453,s*[.348,.73,1.069][j],-.361,'ZYX');
      }
      box(jet,red,0,-.045,.446*s,3.762,.044,.019);
      box(jet,ink,.039,-.118,.43*s,3.8,.076,.026);
    }
    ball(jet,red,-.843,.445,0,.063,.041,.063);
  },[[skin,ice]]);
}
