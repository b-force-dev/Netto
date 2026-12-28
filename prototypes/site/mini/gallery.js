import { V } from '../worlds.js';
import { compact } from './kit.js';
import { compare } from './compare.js';

// Achterkant van een schilderij op een ezel, met een houten spieraam en een meetlat.
export function gallery(root,kit,item) {
  const {group,box,rod,disc,solid}=kit;
  const tall=item.measure==='height';
  const frame=group(root,0,.49,0),wood=group(frame);
  const gold='#eca336',umber='#773827',oak='#c78240';
  for(const s of [-1,1]){
    rod(wood,umber,[s*1.52,-3.39,-.27],[s*.27,2.19,-.52],.108);
    box(wood,gold,s*1.508,-3.322,-.283,.258,.147,.258,.03);
  }
  rod(wood,umber,[0,-3.41,-1.89],[0,2.57,-.56],.108);
  box(wood,oak,0,1.3,-.48,.315,2.82,.21,.025);
  box(wood,umber,0,-2.16,-.02,4.125,.197,.96,.04);
  box(wood,oak,0,-2.098,.39,4.232,.177,.17,.027);
  box(wood,umber,0,2.038,0,1.05,.26,.88,.067);
  disc(wood,gold,0,2.078,.471,.108,.167).rotation.x=Math.PI/2;
  paintedFrame(wood,kit);
  solid(wood);
  const ruler=group(frame,tall?1.978:0,tall?0:-2.531,.59);
  if(tall)ruler.rotation.z=Math.PI/2;
  const scale=group(ruler);
  box(scale,'#ffd144',0,0,0,3.8,.34,.155,.026);
  for(let i=-18;i<=18;i++){
    const length=i%5===0?.178:.093;
    box(scale,'#453032',i*.1,.164-length/2,.081,.017,length,.012);
  }
  box(scale,'#fffae6',-1.855,0,0,.15,.365,.162,.024);
  box(scale,'#c34732',1.852,0,0,.146,.35,.163,.024);
  solid(scale);
  return {
    height:7.82,width:6.42,dir:[2.93,1.87,10],marker:tall ? V(1.86,3.2,.56):V(0,-3.47,.77),
    set(n){scale.scale.x=n ? .5+compact(n,tall?55:76) : tall?1.15:.94;},
    update(t){frame.rotation.y=-.12+Math.sin(.53*t)*.127;},
  };
}

function paintedFrame(wood,kit){
  const {group,box,ball,rod,disc,ring}=kit;
  const gold='#eca336',bright='#ffe28b',umber='#773827',oak='#c78240',linen='#e6d3ac';
  box(wood,linen,0,0,-.013,2.93,3.98,.166,.024);
  for(const s of [-1,1]){
    const x=1.45*s,y=1.93*s;
    box(wood,umber,x,0,0,.251,4.074,.44,.037);
    box(wood,umber,0,y,0,3.12,.25,.449,.037);
    box(wood,gold,x,0,.213,.224,4.066,.138,.039);
    box(wood,gold,0,y,.213,3.07,.23,.139,.04);
    box(wood,bright,x,0,.29,.035,3.94,.04,.019);
    box(wood,bright,0,y,.29,2.96,.038,.04,.02);
    box(wood,oak,s*1.16,0,.145,.27,3.55,.14,.026);
    box(wood,oak,0,1.64*s,.145,2.12,.253,.14,.019);
    for(const sign of [-1,1]){
      const head=box(wood,bright,x,sign*1.94,.25,.264,.264,.127,.037);
      head.rotation.z=Math.PI/4;
      ball(wood,umber,x,sign*1.94,.317,.055);
      box(wood,umber,x*.78,sign*1.59,.22,.52,.094,.084,.013).rotation.z=-sign*s*.79;
    }
  }
  for(const s of [-1,1]){
    rod(wood,'#594031',[s*1.16,.52,.29],[0,1.19,.33],.025);
    ring(wood,bright,1.16*s,.539,.274,.087,.028);
  }
  const label=group(wood,-.51,-1.02,.09);
  label.rotation.z=-.055;
  box(label,'#fff4d5',0,0,0,.737,.478,.02);
  for(let i=0;i<3;i++)box(label,umber,-.039,.089-i*.104,.012,i===2?.32:.49,.019,.016);
  disc(label,'#d33a2d',.29,-.15,.077,.139,.085,.139,13).rotation.x=Math.PI/2;
  ring(label,'#ec5943',.29,-.15,.133,.087,.016);
}

export function panelHeight(root,kit) {
  return compare(root,kit,art=>{
    paintedFrame(art,kit);
    kit.solid(art);
    art.rotation.y=-.135;
  },{axis:'y',halo:'#ffc096',tilt:1.034});
}
