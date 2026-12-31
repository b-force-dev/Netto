import * as THREE from 'three';
import { blot } from '../studio.js';
import { tau } from './kit.js';
import { strides } from './sprint.js';
import { brickCar } from './brickcar.js';
import { tamed, glide } from './flow.js';

// Voor elk jaar op de troon brandt er één kaars rond de kroon: eerst vooraan, dan de kring rond, dan de volgende kring.
const EXACT=1500, MOST=2600, GAP=.36, INNER=2.5;
let places;
function around() {
  if(places)return places;
  places=[];
  for(let r=INNER;places.length<MOST;r+=GAP){
    const room=Math.floor(tau*r/GAP);
    for(let i=0;i<room&&places.length<MOST;i++){
      const a=.12+Math.ceil(i/2)*(i%2?1:-1)*tau/room;
      places.push([Math.sin(a)*r,Math.cos(a)*r]);
    }
  }
  return places;
}
const reach=n=>.42+Math.sqrt((INNER-.18)**2+n*GAP*GAP/Math.PI);
function candles(parent,kit) {
  const time={value:0}, spots=around(), wax=['#fff4dc','#e8445a','#fff4dc','#4f7fe0','#fff4dc','#f0b63a'];
  const fire=new THREE.LatheGeometry([[0,0],[.05,.06],[.056,.12],[.03,.23],[0,.34]].map(p=>new THREE.Vector2(...p)),7);
  const glow=new THREE.MeshBasicMaterial({color:'#ffffff'});
  glow.onBeforeCompile=s=>{ // de vlammen wiegen in de shader, dat kost niets per kaars
    s.uniforms.time=time;
    s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float seed=instanceMatrix[3].x*7.3+instanceMatrix[3].z*4.1, up=position.y*position.y*3.;
      transformed.x+=up*.09*sin(time*5.+seed); transformed.y*=1.+.09*sin(time*8.+seed*1.7);`);
  };
  const sticks=kit.batch(parent,new THREE.CylinderGeometry(.062,.066,1,7).translate(0,.5,0),new THREE.MeshStandardMaterial({color:'#fff',roughness:.6}),MOST);
  const feet=kit.batch(parent,new THREE.CylinderGeometry(.1,.125,.07,8).translate(0,.035,0),'#e9ab35',MOST);
  const flames=kit.batch(parent,fire,glow,MOST);
  const tall=i=>.74+.15*Math.sin(Math.ceil(i/2)*2.3+i%2);
  return {
    time,
    lay(n){
      const count=Math.ceil(n), grow=i=>Math.max(.02,Math.min(1,n-i));
      const at=(o,i,y,w,h)=>{ const [x,z]=spots[i]; o.position.set(x,y,z); o.scale.set(w,h,w); };
      sticks.update(count,(o,i)=>{ at(o,i,0,1,tall(i)*grow(i)); return wax[Math.ceil(i/2)%6]; });
      feet.update(count,(o,i)=>at(o,i,0,grow(i),1));
      flames.update(count,(o,i)=>{ at(o,i,tall(i)*grow(i)+.03,grow(i),grow(i)); return i%3?'#ffb52e':'#ffd05a'; });
    },
  };
}
function crown(root,kit,item) {
  const {sign,group,ball,rod,disc,lathe,ring,curve,plate,solid}=kit;
  const all=group(root),display=group(all,0,1.86,0),body=group(display);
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
  else for(let i=0;i<8;i++){
    const a=tau*(i+.5)/8,gem=group(body,Math.sin(a)*1.9,-.79,Math.cos(a)*1.9);
    gem.rotation.y=a;
    disc(gem,bright,0,0,0,.33,.1).rotation.x=Math.PI/2;
    ball(gem,i%2?'#2f6fe0':'#d8243f',0,0,.05,.25,.25,.13);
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
  // Een fluwelen plateau dat met de kaarsen meegroeit.
  const cloth=group(all),row=candles(all,kit);
  disc(cloth,'#4b1a4d',0,-.06,0,1,.12,1,96);
  const hem=ring(cloth,gold,0,-.05,0,1,.022);
  hem.rotation.x=Math.PI/2;
  blot(all,3,3,'#1c0b24',.5,.012);
  blot(root,4,2.6,'#221534',.45,-2.42);
  let want=0,now=0,seen=-1;
  return {
    height:6.7,width:7.3,dir:[.363,3.5,10],look:[0,-.1,0],halo:'#ffce7e',
    set(n){want=tamed(n,EXACT,MOST);},
    update(t,dt){
      now+=(want-now)*glide(dt,5);
      if(Math.abs(want-now)<.03)now=want;
      if(now!==seen){
        seen=now;row.lay(now);
        const R=reach(now),fit=3.08/R;
        cloth.scale.set(R,1,R);all.scale.setScalar(fit);all.position.y=-2.25+.5*(1-Math.min(1,fit));
      }
      row.time.value=t;
      all.rotation.y=.05+.09*Math.sin(t*.4);
    },
  };
}

export default [strides,crown,brickCar];
