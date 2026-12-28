import { compare } from './compare.js';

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

function panel(root,kit,axis) {
  return compare(root,kit,art=>{
    paintedFrame(art,kit);
    kit.solid(art);
    art.rotation.y=-.135;
  },{axis,halo:'#ffc096',tilt:1.034});
}

export function panelHeight(root,kit) {return panel(root,kit,'y');}
export function gallery(root,kit) {return panel(root,kit,'x');}
