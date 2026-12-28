import { rnd } from '../worlds.js';
import { counted } from './counted.js';
import { blot } from '../studio.js';

function facade(parent,kit){
  const {group,box,rod,disc,solid}=kit;
  const stone='#9caaba',pale='#dbe4ec',steel='#5b7390',navy='#1b3f69',gold='#ffd97e';
  const base=group(parent);
  for(const [w,h,d,y] of [[2.708,.391,1.763,0],[2.335,.526,1.579,.39],[1.949,.641,1.387,.915],[1.461,2.573,1.162,1.556],[1.139,.387,.964,4.129],[.839,.327,.763,4.516],[.587,.331,.61,4.84]]){
    box(base,stone,0,y+h/2,0,w,h,d,.023);
    box(base,pale,0,y+h-.041,0,w+.071,.082,d+.069,.013);
    for(const s of [-1,1]){
      const flank=group(base);
      flank.rotation.y=s===1?0:Math.PI/2;
      const width=s===1?w:d,depth=s===1?d:w;
      const count=Math.max(3,Math.floor(width/.196));
      const step=width/(count+.127);
      for(let j=0;j<count;j++){
        const x=(j-(count-1)/2)*step;
        box(flank,steel,x,y+h*.494,depth/2+.011,step*.604,h-.113,.018);
        for(let l=0;l<Math.floor(h/.148);l++){
          const lit=rnd(j*67+l*33+y)>.721;
          box(flank,lit?gold:navy,x,y+.095+l*.143,depth/2+.029,step*.557,.086,.016);
        }
        if(j>0)box(flank,pale,x-step/2,y+h/2,depth/2+.031,step*.229,h-.076,.061);
      }
    }
  }
  for(const [y,r,h,c] of [[5.181,.376,.12,pale],[5.344,.223,.275,stone],[5.526,.202,.141,steel],[5.774,.096,.419,pale],[5.971,.129,.066,gold]]){
    disc(base,c,0,y,0,r,h,r,12);
  }
  rod(base,pale,[0,5.995,0],[0,6.653,0],.029);
  for(let i=0;i<4;i++)disc(base,i%2?gold:steel,0,6.07+i*.123,0,.048,.077,.048,8);
  solid(base);
}

export function storm(root,kit){
  const {group,plate,clouds}=kit;
  const city=group(root,0,-3.268,0);
  facade(city,kit);
  blot(city,2.667,1.874,'#172345',.54,-.003);
  const cloudsRoot=group(root,0,2.617,-.608);
  const breeze=clouds(cloudsRoot,'#838ab8',[[-2.402,-.19,0,1.168],[-1.077,.335,-.604,.928],[1.567,.356,-.183,1.277],[2.751,-.182,-.341,1.033]]);
  const charge=group(root,0,1.493,.289);
  charge.rotation.set(-.081,.214,0,'YXZ');
  const spark=plate(charge,'#ffec8c',[[.058,.48],[-.261,-.02],[-.034,-.02],[-.161,-.49],[.288,.12],[.054,.12],[.267,.48]],.099,.009);
  charge.remove(spark);
  const arcs=counted(charge,kit,{
    geo:spark.geometry,material:kit.flat('#ffed96'),wide:.613,maxSize:1.415,limit:350,
    tint:i=>i%5===0?'#ffe56f':'#ffffff',
    draw(x){
      x.fillStyle='#ffec85';x.beginPath();x.moveTo(52,1);x.lineTo(9,53);x.lineTo(41,53);
      x.lineTo(21,93);x.lineTo(87,39);x.lineTo(52,39);x.lineTo(84,1);x.fill();
    },
  });
  let active=0,progress=0;
  return {
    height:9.237,width:8.734,dir:[3.218,1.617,10],halo:'#b493ff',
    set(n){active=n?1:0;arcs(n,6.507,2.93);},
    update(t,dt){
      progress+=(active-progress)*(dt?1-Math.exp(-dt*8):1);
      breeze(t);
      city.scale.setScalar(1-.439*progress);
      city.position.y=-3.257-.364*progress;
      city.rotation.y=-.09+.137*Math.sin(.411*t);
      cloudsRoot.position.y=2.633+.498*progress+.041*Math.sin(.845*t);
    },
  };
}
