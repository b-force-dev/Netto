import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { join, orb, wire, noise } from '../clay.js';
import { blotGeo, blotMaterial } from '../studio.js';
import { framing } from './diorama.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { tamed } from './flow.js';
import { hull, mix, paint, surface } from './contour.js';
import { opportunity } from './opportunity.js';
import { eiffel } from './eiffel.js';

function piglet() {
  const hide='#f3a18a',nose='#e27473',hoof='#86504a';
  const skin=hull([[-.921,.493,.081,.099],[-.845,.511,.123,.15],[-.782,.563,.222,.236],[-.668,.62,.289,.294],[-.485,.622,.314,.298],[-.269,.557,.283,.277],[-.047,.54,.343,.332],[.29,.547,.359,.349],[.544,.551,.319,.316],[.719,.562,.203,.203],[.78,.578,.014,.025]],
    u=>mix(hide,'#ffcab0',.18+.36*Math.cos((u-.5)*Math.PI*2)),36,18);
  const parts=[[skin],[orb(-.919,.503,0,.076,.116,.173,[0,0,-.17],14),nose]];
  for(const s of [-1,1]) {
    // De oren plooien naar voren, met een donkere binnenkant.
    parts.push([surface(12,7,(u,v)=>{
      const w=(.143+.036*Math.sin(v*4))*(1-v**3.4),a=tau*u;
      return [-.53-.026*v-.027*v**4+w*(.284*Math.cos(a)+.291*Math.sin(a)),
        .799+.386*v+.036*Math.cos(a)*(1-v),s*(.136+.152*v+.914*Math.cos(a)*w)];
    },(u,v)=>mix('#e1736f','#ffa994',u<.5?1:.5+Math.abs(4*u-3)**2*.47))]);
    parts.push([orb(-.982,.511,s*.066,.011,.039,.024,[0,.15*s,-.17],8),'#6b3232'],
      [orb(-.754,.658,.218*s,.047,.049,.043,[0,0,0],10),'#3a1d1b'],
      [orb(-.779,.676,.246*s,.012,.013,.011,[0,0,0],6),'#fffbe6']);
    for(const x of [-.213,.456]) {
      const knee=x+(x>0?.083:-.016);
      parts.push([surface(9,5,(u,v)=>{
        const r=[.069,.077,.093,.149,.158,.068][Math.round(5*v)];
        return [x+(knee-x)*Math.sin(v*Math.PI)+r*Math.sin(tau*u),.062+.449*v,s*(.228-.034*v)+r*.847*Math.cos(tau*u)];
      }),hide],[orb(x-.035,.052,s*.228,.098,.054,.072,[0,0,.08],8),hoof]);
    }
  }
  const curl=[[.682,.658,0]];
  for(let i=0;i<18;i++){
    const a=7.8*i/17;
    curl.push([.806-.078*Math.cos(a)+i*.005,.741+.073*Math.sin(a),.058*i/17]);
  }
  parts.push([wire(curl,.022,6,24),hide]);
  return join(parts);
}

function litter(root,kit) {
  mood(root,{keyColor:'#ffe8bd',skyColor:'#fff2dd',rimColor:'#ffd9b1',sky:1.04,key:2.28,rim:1.83});
  const dir=[.65,6.53,10],fit=framing(root,dir,7,6.4);
  const sty=kit.group(root),piglets=kit.batch(sty,piglet(),paint(),64);
  const shadows=kit.batch(sty,blotGeo(),blotMaterial('#451d20',.88),64);
  const straw=kit.batch(sty,new THREE.BoxGeometry(1,.012,.029),'#ffffff',2100);
  const pen=kit.group(sty);
  kit.mesh(sty,surface(80,60,(u,v)=>[86*u-43,-.007,37-108*v],
    (u,v,x,y,z)=>mix('#996431','#eeb764',noise(2*x,3,3*z))),paint());
  for(let i=0;i<17;i++)kit.box(pen,i%2?'#84503a':'#995942',0,.314+i*.696,0,40,.681,.191,.035);
  for(let i=-5;i<=5;i++)kit.box(pen,'#66352a',i*3.4,.986,.173,.221,23.8,.261,.031);
  kit.solid(pen);
  const spots=[];
  return {width:7,height:6.4,dir,halo:'#000000',
    set(n) {
      const count=Math.round(tamed(n||3,40,64)),cols=Math.ceil(Math.sqrt(count*.93)),rows=Math.ceil(count/cols);
      const width=cols*1.852,depth=rows*1.54;
      pen.position.z=-depth/2-1;
      fit([[-width*.5,width*.5,0,1.14,-depth*.5,depth*.5]]);
      sty.scale.setScalar(count>8?1.055:1);
      straw.update(Math.min(2100,180+count*55),(o,i)=>{
        o.position.set((rnd(i)-.5)*(width+5),.004+.013*rnd(i+5),(rnd(i+22)-.5)*(depth+4));
        o.rotation.y=i*2.39;
        o.scale.x=.119+rnd(i+78)*.474;
        return ['#d28b37','#ffe197','#e9ae4a','#a5672c'][i%4];
      });
      spots.length=0;
      shadows.update(count,(o,i)=>{
        const row=Math.floor(i/cols),col=i%cols-(Math.min(cols,count-row*cols)-1)*.5;
        const x=col*1.861+(rnd(i+7)-.5)*.18,z=(row-(rows-1)*.5)*1.578+.29*(rnd(i)-.5);
        const left=col<0 || (col===0&&row%2);
        const angle=count===1 ? .752:(left?Math.PI-.658:.658)+(rnd(i+49)-.5)*.839;
        const size=count===1?1:.803+.161*rnd(i+3);
        spots.push([x,z,angle,size]);
        o.position.set(x,.023,z);o.rotation.y=angle;o.scale.set(1.17*size,1,.67*size);
      });
    },
    update(t) {
      piglets.update(spots.length,(o,i)=>{
        const [x,z,a,s]=spots[i];
        o.position.set(x,0,z);o.rotation.y=a+.046*Math.sin(i*3+t*1.29);
        o.scale.set(s,s*(1+.013*Math.sin(i*4+t*2.46)),s);
        return ['#fff8f1','#ffe0d2','#ffffff','#f4dac8'][i%4];
      });
    }};
}
export default [litter,opportunity,eiffel];
