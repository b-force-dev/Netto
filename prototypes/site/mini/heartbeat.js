import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { blot } from '../studio.js';
import { counted } from './counted.js';

// Een lege ruimtehelm met een goudkleurig zonnevizier. Geen portret.
function helmet(root,kit){
  const {group,ball,box,rod,disc,ring,curve,solid,gloss}=kit;
  const suit=group(root),hull=group(suit);
  const chalk='#f4f4ef',rim='#b8c5d6',ink='#1b2944',red='#e94932';
  ball(hull,chalk,0,.159,-.13,1.795,1.739,1.714);
  for(const [color,y,r,h] of [[ink,-1.47,1.478,.197],[rim,-1.612,1.556,.168],[chalk,-1.739,1.446,.176],[ink,-1.848,1.221,.105]]){
    disc(hull,color,0,y,-.041,r,h,r,48);
  }
  for(const s of [-1,1]){
    const radio=group(hull,s*1.656,.076,-.139);
    for(const [c,x,r,d] of [[rim,.018,.614,.294],[ink,.136,.545,.208],[chalk,.224,.461,.191],[red,.345,.192,.076]]){
      disc(radio,c,x*s,0,0,r,d).rotation.z=Math.PI/2;
    }
    for(let i=0;i<4;i++)box(hull,ink,s*1.22,-.848+i*.116,.899,.292,.059,.346,.027);
    box(hull,rim,s*1.497,.921,-.022,.407,.323,.863,.131);
    for(const [z,r,c] of [[.428,.198,ink],[.453,.138,'#fff2ae']]){
      disc(hull,c,s*1.496,.949,z,r,.118).rotation.x=Math.PI/2;
    }
    rod(hull,rim,[s*1.345,.518,.874],[s*1.438,1.046,.23],.062);
  }
  for(const [c,z,r,t] of [[ink,.849,1.493,.158],[rim,.964,1.444,.095],['#64432b',1.031,1.363,.084]]){
    const border=ring(hull,c,0,.123,z,r,t);
    border.scale.y=.873;
  }
  box(hull,rim,0,1.563,.588,.76,.288,.475,.076);
  box(hull,'#bbc7d1',0,-1.282,.831,.828,.315,.312,.107);
  box(hull,ink,0,-1.282,.976,.687,.176,.156,.036);
  for(let i=0;i<5;i++)box(hull,rim,(i-2)*.116,-1.282,1.084,.034,.165,.097);
  solid(hull);
  const visor=gloss('#d28021',52);
  visor.specular.set('#ffdda5');
  ball(suit,visor,0,.162,1.041,1.392,1.208,.999);
  curve(suit,'#ffe196',[[-1.126,.378,1.621],[-.918,.713,1.67],[-.664,.963,1.64],[-.362,1.112,1.587]],.061);
  ball(suit,'#ffecbd',-.831,.569,1.789,.061,.083,.061);
  const tag=group(suit,0,1.657,.884);
  box(tag,ink,0,0,0,.681,.191,.116,.039);
  for(let i=0;i<3;i++)box(tag,[red,chalk,rim][i],(i-1)*.172,0,.071,.129,.061,.051);
  solid(tag);
  return suit;
}

export function pulse(root,kit){
  const {group,batch,flat,plate}=kit;
  const suit=helmet(root,kit);
  const stars=batch(root,new THREE.SphereGeometry(1,6,4),flat('#f6f7ff'),80);
  stars.update(80,(o,i)=>{
    const a=2.4*i,r=2.725+rnd(i*72)*3.193;
    o.position.set(r*Math.cos(a),r*Math.sin(a),-2-rnd(i*131));
    o.scale.setScalar(.009+.029*rnd(i+3));
  });
  const piece=group(root);
  const symbol=plate(piece,'#ff5358',[[0,-.418],[-.366,-.06],[-.451,.113],[-.397,.278],[-.269,.378],[-.139,.358],[0,.237],[.13,.358],[.257,.378],[.398,.278],[.448,.113],[.37,-.06]],.147,.035);
  piece.remove(symbol);
  root.remove(piece);
  const strip=group(root,0,-1.806,.563);
  strip.rotation.set(-.131,.218,0,'YXZ');
  const hearts=counted(strip,kit,{
    geo:symbol.geometry,material:kit.gloss('#ff4a59',24),maxSize:1.591,wide:1.083,limit:490,
    draw(x){
      x.fillStyle='#ff5460';x.beginPath();x.moveTo(48,86);x.bezierCurveTo(-40,31,24,-15,48,21);
      x.bezierCurveTo(71,-15,136,31,48,86);x.fill();
    },
  });
  const signal=group(suit,0,.146,2.067);
  const trace=[[-.811,0],[-.451,0],[-.316,.099],[-.213,0],[-.088,0],[.022,.361],[.134,-.259],[.243,0],[.466,0],[.56,.084],[.639,0],[.823,0]];
  const teal=flat('#a4fff2');
  for(let i=1;i<trace.length;i++)kit.rod(signal,teal,[...trace[i-1],0],[...trace[i],0],.028);
  const floor=blot(root,3.719,1.797,'#170f3a',.39,-2.62);
  let progress=0,bpm=0,start=0;
  return {
    height:7.896,width:8.939,dir:[2.209,1.822,10],halo:'#9fb2ff',
    set(n){
      bpm=n;start=performance.now();
      hearts(n,7.092,2.973);
      signal.visible=n>0;
    },
    update(t,dt){
      progress+=((bpm?1:0)-progress)*(dt?1-Math.exp(-dt*8):1);
      const phase=t&&bpm?((performance.now()-start)*bpm/60000)%1:.4;
      // Bij een te snelle schatting wordt het hart stil, alle slagen blijven telbaar.
      const beat=bpm>216?0:Math.pow(1-Math.min(1,phase*2.83),3);
      signal.scale.y=.74+.691*beat;
      strip.scale.setScalar(1+beat*.041);
      suit.position.set(.163,-.079+1.519*progress+.041*Math.sin(t*1.259),-.196);
      suit.scale.setScalar(1.439-.619*progress);
      suit.rotation.y=-.156+.094*Math.sin(t*.51);
      floor.material.opacity=.39*(1-progress);
    },
  };
}
