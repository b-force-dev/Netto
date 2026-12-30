import * as THREE from 'three';
import { trainer } from './shoe.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { tau } from './kit.js';
import { distanceRows } from './counted.js';
import { roadster } from './roadster.js';

// Afdruk van de zool. De hak komt los van de bal van de voet.
function footprint(){
  return bake((g,{disc,box})=>{
    const pad=(x,y,w,h)=>{
      const part=disc(g,'#fff6d8',x,y,0,1,.062,1,13);
      part.rotation.x=Math.PI/2;
      part.scale.set(w,1,h);
    };
    pad(-.343,0,.139,.154);
    pad(.219,.048,.247,.213);
    pad(.064,.094,.194,.126);
    for(const x of [-.365,-.298,.162,.249,.336]){
      box(g,'#d26848',x,.04,0,.021,x<0?.153:.261,.077).rotation.z=x<0?.2:-.163;
    }
  });
}

function track(root,kit) {
  const {group,box,solid}=kit;
  const shoe=trainer(root,kit,{upper:'#e54e21',stripe:'#ffd343',trim:'#4a2473'});
  const road=group(root,0,-1.59,.204);
  road.rotation.set(-.295,.114,0,'YXZ');
  const paint=group(road);
  box(paint,'#8e2a35',0,0,-.17,6.905,2.712,.379,.114);
  box(paint,'#c64936',0,0,0,6.888,2.677,.139,.062);
  for(const s of [-1,1]){
    box(paint,'#ffe9c9',0,s*1.186,.071,6.791,.056,.019);
    box(paint,'#ffe9c9',s*3.153,0,.073,.065,2.342,.021);
  }
  for(let i=0;i<16;i++){
    box(paint,i%2?'#36294b':'#ffedd4',3.263,(i-7.5)*.148,.074,.139,.149,.019);
  }
  solid(paint);
  const stencil=group(road,0,0,.119);
  const soles=kit.batch(stencil,footprint(),matte(),520);
  const vast=group(stencil);
  const horizon=distanceRows(vast,kit,x=>{
    x.fillStyle='#ffedb9';
    for(const [a,r,h] of [[21,14,24],[63,25,32]]){
      x.beginPath();x.ellipse(a,48,r,h,0,0,tau);x.fill();
    }
  });
  const marks=kit.batch(road,new THREE.BoxGeometry(6.26,.033,.016),'#ffdfb6',18);
  let progress=0,aim=0;
  return {
    height:7.128,width:8.83,dir:[.926,2.623,10],halo:'#ffcf69',
    set(n){
      aim=n?1:0;
      const cols=Math.max(1,Math.ceil(Math.sqrt(Math.min(520,n)*2.595*.735)));
      const rows=Math.max(1,Math.ceil(n/cols));
      const size=Math.min(1.69,5.878/cols,2.135/(rows*.746));
      marks.update(n>520?0:Math.min(rows-1,18),(o,i)=>{o.position.set(0,1.142-(i+1)*2.284/rows,.085);});
      vast.visible=n>520;
      soles.mesh.visible=!vast.visible;
      if(vast.visible)return horizon(n,5.997,2.206,34,1.35);
      soles.update(n,(o,i)=>{
        const row=Math.floor(i/cols),pos=i-row*cols,count=Math.min(cols,n-row*cols);
        const dir=i%2?1:-1;
        o.position.set((pos-(count-1)*.5)*size,1.142-(row+.5)*2.284/rows+dir*size*.071,0);
        o.rotation.z=dir*.13;
        o.rotation.x=dir<0?Math.PI:0;
        o.scale.set(size*.893,size*.83,.612);
      });
    },
    update(t,dt){
      progress+=(aim-progress)*(dt?1-Math.exp(-dt*8):1);
      const pulse=Math.sin(t*2.7);
      road.rotation.z=.061+.022*Math.sin(t*.568);
      shoe.position.set(-.051,-.622+1.253*progress+.102*pulse,-.174);
      shoe.rotation.set(.16,-.319+.104*Math.sin(t*.71),-.233+.039*pulse,'YXZ');
      shoe.scale.setScalar(1.171-progress*.203);
    },
  };
}

// Voor iedere regeringsjaargang komt één steen in de voorste band.
function stones(parent,kit) {
  const capacity=540;
  const setting=kit.batch(parent,new THREE.CylinderGeometry(1,1,.28,10),'#ffc849',capacity);
  const gems=kit.batch(parent,new THREE.OctahedronGeometry(1,1),kit.gloss('#ffffff',47),capacity);
  const tint=['#ff3959','#62caff','#32e0ac','#f5efff','#f74255'];
  const distant=kit.group(parent,0,-.789,0);
  const surface=new THREE.CylinderGeometry(1.913,1.913,.961,64,1,true,-1.233,2.466);
  const rows=distanceRows(distant,kit,x=>{
    x.fillStyle='#ffcb48';x.beginPath();x.arc(48,48,44,0,tau);x.fill();
    x.fillStyle='#42deff';x.beginPath();x.arc(48,48,34,0,tau);x.fill();
  },{surface});
  return n=>{
    distant.visible=n>capacity;
    setting.mesh.visible=gems.mesh.visible=!distant.visible;
    if(distant.visible)return rows(n,4.717,.961,51,1);
    const cols=Math.max(1,Math.min(n,Math.ceil(Math.sqrt(n*4.52))));
    const lines=Math.max(1,Math.ceil(n/cols));
    const s=Math.min(.755,4.291/cols,.939/lines);
    const pose=(o,i,base)=>{
      const row=Math.floor(i/cols),num=Math.min(cols,n-row*cols);
      const a=(i%cols-(num-1)/2)*s/1.803;
      const r=base?1.884:1.961;
      o.position.set(Math.sin(a)*r,-.788+((lines-1)*.5-row)*s,Math.cos(a)*r);
      o.rotation.set(base?Math.PI/2:.026,a,.067,'YXZ');
      o.scale.setScalar(s*(base?.458:.395));
    };
    setting.update(n,(o,i)=>pose(o,i,true));
    gems.update(n,(o,i)=>{pose(o,i,false);return tint[(i+2*Math.floor(i/cols))%5];});
  };
}
function crown(root,kit,item) {
  const {sign,group,ball,rod,disc,lathe,ring,curve,plate,solid}=kit;
  const display=group(root,0,-.316,0),body=group(display);
  const gold='#eca725',bright='#ffd66b',red='#a82148',wine='#680d2f',ink='#301f46';
  lathe(body,red,[[0,-.474],[1.813,-.423],[2.013,-.179],[2.146,.23],[2.081,.614],[1.896,.962],[1.478,1.253],[.949,1.362],[.41,1.225],[0,1.166]],72);
  for(let i=0;i<8;i++){
    const a=tau*i/8;
    const rib=group(body);
    rib.rotation.y=a;
    const path=[[0,-.116,2.117],[0,.514,2.138],[0,1.137,1.865],[0,1.578,1.232],[0,1.661,.63],[0,1.517,.007]];
    curve(rib,gold,path,.111);
    for(const s of [-1,1]){
      curve(rib,bright,path.map(([x,y,z])=>[x+s*.094,y,z]),.027);
      const scroll=plate(rib,gold,[[.034,0],[.318,.245],[.434,.411],[.39,.573],[.222,.592],[.116,.439],[.231,.372],[.033,.207]],.107,.018);
      scroll.position.set(s*.025,-.143,2.1);
      if(s<0)scroll.rotation.y=Math.PI;
    }
    const tip=plate(rib,bright,[[0,.121],[-.157,.445],[0,.766],[.157,.445]],.128,.041);
    tip.position.z=2.208;
    tip.position.y=-.068;
    ball(rib,bright,0,.068,2.218,.16);
  }
  disc(body,gold,0,-.788,0,1.883,1.176,1.893,72);
  disc(body,ink,0,-.788,0,1.894,.996,1.898,72);
  // Op het startscherm sieren rekentekens de band, tussen de bogen in.
  if(item.signs)for(let i=0;i<8;i++){
    const a=tau*(i+.5)/8;
    sign(body,bright,'×÷+−'[i%4],Math.sin(a)*1.9,-.79,Math.cos(a)*1.9,.42,.07).rotation.y=a;
  }
  for(const y of [-1.367,-.219]){
    ring(body,bright,0,y,0,1.896,.092).rotation.x=Math.PI/2;
    ring(body,gold,0,y-.078,0,1.864,.049).rotation.x=Math.PI/2;
  }
  lathe(body,wine,[[0,-1.849],[1.688,-1.836],[1.947,-1.778],[2.029,-1.649],[2.012,-1.547],[1.86,-1.481],[0,-1.408]]);
  ring(body,bright,0,-1.803,0,1.817,.041).rotation.x=Math.PI/2;
  ball(body,gold,0,1.806,0,.354);
  ring(body,bright,0,1.806,0,.355,.043).rotation.x=Math.PI/2;
  rod(body,bright,[0,1.935,0],[0,2.747,0],.083);
  rod(body,bright,[-.252,2.453,0],[.252,2.453,0],.079);
  for(const [x,y] of [[-.277,2.453],[.277,2.453],[0,2.754]])ball(body,gold,x,y,0,.096);
  solid(body);
  const add=stones(display,kit);
  blot(root,3.814,2.751,'#221534',.41,-2.337);
  return {
    height:6.37,width:6.92,dir:[.363,1.699,10],halo:'#ffce7e',
    set:add,
    update(t){display.rotation.y=.048+.111*Math.sin(t*.658);display.position.y=-.366+.049*Math.sin(t*1.216);},
  };
}

export default [track,crown,roadster];
