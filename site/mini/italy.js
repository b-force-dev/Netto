import { bake } from '../craft.js';
import { matte } from '../studio.js';
import { counted } from './counted.js';
import { wreck } from './wreck.js';
import { pisa } from './pisa.js';

function facade(parent,kit,x,z,n,color){
  const {group,box,plate}=kit;
  const g=group(parent,x,0,z);
  const height=n*.491+.461;
  box(g,color,0,height*.5,0,1.267,height,1.176,.044);
  box(g,'#fbedc9',0,.142,0,1.326,.181,1.234,.033);
  for(const s of [-1,1]){
    box(g,'#bb5333',s*.368,height+.122,0,.852,.116,1.429,.043).rotation.z=-s*.392;
    box(g,'#fff2bb',s*.624,height-.093,0,.105,.093,1.239);
  }
  plate(g,color,[[-.633,height],[0,height+.23],[.633,height]],1.139,.018);
  for(let j=0;j<n;j++){
    const y=.661+j*.491;
    for(const a of [-1,0,1]){
      box(g,'#1c4560',a*.388,y,.599,.212,.303,.063,.024);
      box(g,'#fff2cb',a*.388,y-.165,.64,.294,.058,.103);
      for(const s of [-1,1])box(g,'#146e68',a*.388+s*.125,y,.637,.053,.31,.043);
      if(j===0&&a===0)box(g,'#50403c',0,.364,.617,.232,.521,.063);
    }
  }
}

function canal(root,kit){
  const {group,box,disc,plate,rod,curve,solid}=kit;
  const scenery=group(root);
  box(scenery,'#06718d',0,-.224,-.22,6.419,.409,3.813,.173);
  box(scenery,'#2fb8c8',0,-.032,-.22,6.458,.149,3.837,.077);
  facade(scenery,kit,2.369,-1.288,4,'#e59359');
  facade(scenery,kit,1.072,-1.288,3,'#cf7059');
  facade(scenery,kit,-2.381,-1.241,3,'#f3bf6b');
  const bridge=group(scenery,-.466,0,-.317);
  const outer=[[-2.23,0],[-2.23,.385],[-1.077,.944],[-.65,1.009],[.65,1.009],[1.077,.944],[2.23,.385],[2.23,0]];
  const inner=Array.from({length:23},(_,i)=>[1.664*Math.cos(i*Math.PI/22),.811*Math.sin(i*Math.PI/22)]);
  plate(bridge,'#f1cb95',[...outer,...inner],1.242,.026);
  for(const z of [-.559,.557]){
    const points=[];
    for(let i=0;i<19;i++){
      const x=(i-9)*.237,y=1.008-Math.max(0,Math.abs(x)-.849)*.431;
      box(bridge,'#fff0c9',x,y+.131,z,.079,.311,.087,.014);
      points.push([x,y+.326,z]);
    }
    curve(bridge,'#fff2ce',points,.064);
    curve(bridge,'#ffe9b7',inner.map(([x,y])=>[x,y,z*1.168]),.066);
  }
  for(const x of [-2.706,2.324]){
    for(let i=0;i<8;i++)disc(scenery,i%2?'#faf0d3':'#d64036',x,.105+i*.198,.844,.091,.199);
    disc(scenery,'#264e73',x,1.618,.844,.123,.23,.017);
  }
  for(let i=0;i<14;i++)box(scenery,'#a8f4e3',-2.683+((i*1.491)%5.365),.048,.394+(i%4)*.343,.189+(i%3)*.10,.017,.041);
  solid(scenery);
  const boat=group(root,0,.046,1.21);
  plate(boat,'#17243c',[[-1.612,.404],[-1.298,.263],[-.622,.18],[.896,.18],[1.406,.277],[1.687,.618],[1.524,.134],[.912,-.008],[-.733,-.021],[-1.467,.131]],.381,.034);
  curve(boat,'#dca748',[[-1.597,.397,.184],[-1.026,.226,.194],[.042,.193,.196],[1.324,.257,.185],[1.689,.606,.177]],.026);
  rod(boat,'#d5e0e5',[1.628,.407,.013],[1.742,.933,.013],.039);
  for(let j=0;j<4;j++)box(boat,'#f4f3e8',1.751,.574+.078*j,0,.177,.034,.056);
  box(boat,'#ad2844',-.193,.269,0,.76,.176,.463,.051);
  rod(boat,'#87542b',[-1.107,.604,.174],[.501,-.016,.401],.028);
  solid(boat);
  return t=>{boat.position.x=.142+.344*Math.sin(t*.519);boat.rotation.z=.022*Math.sin(t*1.46);};
}

function venice(root,kit){
  const city=kit.group(root),gondola=canal(city,kit);
  const islands=kit.group(root,0,-1.656,.124);
  islands.rotation.set(-.549,.188,0,'YXZ');
  const mini=bake((g,{box,disc,plate})=>{
    for(const [color,r,y,h] of [['#158fbc',.543,-.246,.118],['#70eff4',.531,-.187,.054],['#f5c486',.453,-.15,.079],['#ffe9b6',.448,-.107,.046]]){
      disc(g,color,0,y,0,r,h,r,14).scale.z=.864;
    }
    box(g,'#ffffe9',.116,.096,0,.456,.416,.392);
    box(g,'#fee3a7',-.179,.038,.057,.21,.286,.303);
    plate(g,'#c24e34',[[-.168,.288],[.117,.488],[.395,.288]],.467,.004);
    box(g,'#ba5342',-.179,.197,.041,.271,.075,.366);
    disc(g,'#338147',-.344,.144,-.037,.101,.493,.012,6);
    for(const s of [-1,1])box(g,'#16416a',.121+s*.111,.127,.208,.093,.149,.032);
    box(g,'#284355',-.177,-.016,.212,.089,.147,.031);
  });
  const laid=counted(islands,kit,{
    geo:mini,material:matte(),maxSize:1.877,wide:1.017,limit:350,
    tint:i=>['#ffbb94','#fff3cf','#f3d9d4','#ffcb72','#c5f1ed'][i%5],
    draw(x){
      x.fillStyle='#ffde99';x.fillRect(22,31,53,44);
      x.fillStyle='#d75935';x.beginPath();x.moveTo(12,33);x.lineTo(47,4);x.lineTo(85,33);x.fill();
      x.fillStyle='#ece7c6';x.fillRect(5,72,86,17);
      x.fillStyle='#122f45';x.fillRect(32,43,12,16);x.fillRect(56,43,12,16);
    },
  });
  let active=0,progress=0;
  return {
    height:7.457,width:8.946,dir:[2.033,3.291,10],halo:'#ffdaa8',
    set(n){active=n?1:0;laid(n,7.114,3.013);},
    update(t,dt){
      progress+=(active-progress)*(dt?1-Math.exp(-dt*8):1);
      city.position.y=-1.047+1.972*progress;
      city.scale.setScalar(1.109-.392*progress);
      city.rotation.y=.046*Math.sin(t*.519);
      gondola(t);
    },
  };
}

export default [wreck,pisa,venice];
