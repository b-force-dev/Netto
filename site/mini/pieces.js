import { bake } from '../craft.js';
import { matte } from '../studio.js';
import { counted } from './counted.js';
import { tau } from './kit.js';

// Een kalenderblad met twaalf maanden telt als één jaar.
export function calendars(parent,kit) {
  const geo=bake((page,{box,disc})=>{
    box(page,'#c4cce1',0,-.041,-.052,.904,.734,.12);
    box(page,'#fffae5',0,-.013,.018,.909,.721,.052);
    box(page,'#ee513e',0,.273,.046,.927,.204,.082);
    for(const s of [-1,1])disc(page,'#263452',s*.27,.341,.094,.035,.194,.035,6);
    for(let i=0;i<12;i++){
      box(page,i%4===0?'#ec6847':'#4a6083',((i%4)-1.5)*.177,.066-Math.floor(i/4)*.142,.052,.115,.071,.02);
    }
  });
  return counted(parent,kit,{
    geo,material:matte(),wide:1.04,maxSize:1.481,limit:390,
    draw(x){
      x.fillStyle='#fffae5';x.fillRect(6,7,84,82);
      x.fillStyle='#f24f36';x.fillRect(6,7,84,25);
      x.fillStyle='#565e8d';
      for(let i=0;i<12;i++)x.fillRect(16+i%4*17,41+Math.floor(i/4)*14,11,8);
    },
  });
}

// De koperen standaardgewichten staan met hun knop naar boven.
export function weights(parent,kit) {
  const geo=bake((group,{disc})=>{
    disc(group,'#a45a27',0,-.333,0,.395,.126,.389,12);
    disc(group,'#efa83a',0,-.065,0,.389,.464,.297,12);
    disc(group,'#ffd472',0,.155,0,.297,.068,.302,12);
    disc(group,'#9b5422',0,.226,0,.103,.139,.11,10);
    disc(group,'#ffb64f',0,.347,0,.176,.138,.169,12);
  });
  return counted(parent,kit,{
    geo,material:matte(),wide:1.0,maxSize:1.273,limit:525,
    draw(x){
      x.fillStyle='#f9b436'; x.fillRect(30,8,36,14);
      x.fillRect(42,19,12,16);
      x.beginPath();x.moveTo(22,31);x.lineTo(72,31);x.lineTo(86,83);x.lineTo(10,83);x.fill();
      x.fillStyle='#985129';x.fillRect(10,80,76,8);
    },
  });
}

export function lenses(parent,kit) {
  const geo=bake((group,{ball,ring})=>{
    ball(group,'#221936',0,0,0,.362,.396,.309);
    ring(group,'#ffbe39',0,0,.006,.367,.046);
    ball(group,'#b3edff',-.109,.113,.277,.083,.086,.029);
  });
  return counted(parent,kit,{
    geo,material:matte(),wide:1,maxSize:1.069,limit:96,
    draw(x){
      x.fillStyle='#ffc649';x.beginPath();x.arc(48,48,42,0,tau);x.fill();
      x.fillStyle='#29143f';x.beginPath();x.arc(48,48,35,0,tau);x.fill();
      x.fillStyle='#ffffff';x.beginPath();x.arc(39,35,11,0,tau);x.fill();
    },
  });
}
