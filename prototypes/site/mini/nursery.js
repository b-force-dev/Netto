import { join, orb } from '../clay.js';
import { matte, blot } from '../studio.js';
import { counted } from './counted.js';
import { tau } from './kit.js';
import { microphone } from './microphone.js';
import { storm } from './empire.js';

function cradle(parent,kit){
  const {group,box,ball,rod,curve,plate,solid}=kit;
  const maple='#ba6938',cream='#ffda91',pine='#ffecbf',iron='#5f3552';
  const frame=group(parent);
  for(const s of [-1,1]){
    const x=s*1.891;
    curve(frame,maple,[[x,-.913,-1.371],[x,-1.18,-.783],[x,-1.267,.034],[x,-1.156,.717],[x,-.917,1.389]],.109);
    for(const z of [-.797,.797]){
      rod(frame,cream,[x,-1.157,z],[x,1.293,z],.081);
      ball(frame,maple,x,1.366,z,.159);
      ball(frame,pine,x,1.443,z,.091);
    }
    const panel=plate(frame,cream,[[-.814,-.569],[-.814,1.18],[-.644,1.311],[-.352,1.446],[0,1.513],[.343,1.459],[.673,1.339],[.813,1.214],[.813,-.569]],.113,.048);
    panel.position.x=x;
    panel.rotation.y=Math.PI/2;
    const z=.841*s;
    box(frame,maple,0,-.377,z,3.966,.264,.17,.041);
    box(frame,cream,0,.739,z,3.999,.201,.166,.064);
    for(let i=0;i<11;i++)rod(frame,cream,[(i-5)*.323,-.273,z],[(i-5)*.323,.717,z],.044);
    for(const end of [-1,1])ball(frame,iron,end*1.876,-.375,z*1.114,.061);
  }
  box(frame,maple,0,-.443,0,3.871,.23,1.804,.073);
  box(frame,'#fff4d8',0,-.146,0,3.711,.403,1.58,.133);
  box(frame,'#bde7ea',1.208,.128,0,.811,.211,1.226,.099);
  box(frame,'#5097ae',-.659,.078,0,2.29,.125,1.545,.044);
  curve(frame,maple,[[-1.708,.568,-.828],[-1.708,2.242,-.787],[-1.347,2.844,-.65],[-.431,2.916,-.328],[.003,2.813,.017]],.051);
  rod(frame,pine,[0,2.867,.018],[0,2.446,0],.021);
  solid(frame);
  const mobile=group(parent,0,2.427,0);
  for(let i=0;i<4;i++){
    const a=i/4*tau,x=1.169*Math.sin(a),z=.793*Math.cos(a),y=-.638-(i%3)*.131;
    rod(mobile,pine,[0,0,0],[x,0,z],.029);
    rod(mobile,pine,[x,0,z],[x,y,z],.012);
    const star=Array.from({length:10},(_,j)=>{
      const r=j%2?.089:.219;
      return [r*Math.sin(j/10*tau),r*Math.cos(j/10*tau)];
    });
    const charm=plate(mobile,['#ffdb54','#f58967','#7ae4dc','#ffdc51'][i],star,.046,.017);
    charm.position.set(x,y,z);
  }
  ball(mobile,'#ffb247',0,0,0,.169);
  solid(mobile);
  return t=>{mobile.rotation.y=.371+.56*Math.sin(.63*t);};
}

// Slapend in een omslagdoek, met een mutsje. Eenvoudige vormen houden ook grote aantallen licht.
function swaddle(){
  const ivory='#fff7e8',fabric='#e2f2ff',face='#ffdfbc',ink='#543746';
  const parts=[
    [orb(0,-.111,-.061,.274,.421,.214,undefined,10),fabric],
    [orb(0,.154,-.016,.299,.282,.237,undefined,11),ivory],
    [orb(0,.168,.104,.222,.207,.161,undefined,11),face],
    [orb(0,.337,.096,.226,.139,.161,undefined,10),fabric],
    [orb(0,.295,.176,.24,.059,.113,undefined,9),ivory],
    [orb(.028,.471,.106,.064,.067,.067,undefined,8),ivory],
    [orb(.016,-.182,.107,.301,.104,.133,[0,0,.531],9),'#88c3e7'],
    [orb(-.018,-.217,.107,.277,.104,.103,[0,0,-.407],9),ivory],
    [orb(0,.097,.261,.033,.024,.021,undefined,6),'#ba7667'],
  ];
  for(const s of [-1,1]){
    parts.push([orb(s*.088,.184,.259,.041,.013,.012,[0,0,s*.081],6),ink],
      [orb(s*.127,.118,.232,.034,.023,.013,undefined,6),'#ef9581']);
  }
  return join(parts);
}

function babies(root,kit){
  const cot=kit.group(root),rock=cradle(cot,kit);
  const row=kit.group(root,0,-1.559,.392);
  row.rotation.set(-.219,.289,0,'YXZ');
  const blankets=['#ffc4c6','#ffe4a8','#9aeee1','#e0c3ff','#bcdefc'];
  // De kleur per exemplaar hoort alleen op de stof. Behoud de warme tinten van het gezicht.
  const cloth=matte({},{
    key:'swaddle',
    body:'#ifdef USE_INSTANCING_COLOR\nif(color.r>color.b)vColor.rgb=color.rgb;\n#endif\n',
  });
  const count=counted(row,kit,{
    geo:swaddle(),material:cloth,maxSize:1.381,wide:.65,limit:180,
    tint:i=>blankets[(i*3+Math.floor(i/5))%blankets.length],
    draw(x){
      x.fillStyle='#ffe2c1';x.beginPath();x.arc(48,28,21,0,tau);x.fill();
      x.fillStyle='#96e2e4';x.beginPath();x.ellipse(48,62,28,33,0,0,tau);x.fill();
      x.fillStyle='#fff7e3';x.fillRect(22,9,52,13);x.fillRect(22,49,52,11);
    },
  });
  const shadow=blot(root,3.641,2.627,'#351842',.447,-2.631);
  let progress=0,aim=0;
  return {
    height:8.439,width:8.563,dir:[3.289,2.569,10],halo:'#ffdf9a',
    set(n){count(n,6.562,3.614);aim=n?1:0;},
    update(t,dt){
      progress+=(aim-progress)*(dt?1-Math.exp(-dt*8):1);
      cot.position.set(.112,-.982+2.361*progress,-.068);
      cot.scale.setScalar(1.256-.559*progress);
      cot.rotation.x=.066*Math.sin(t*1.379);
      rock(t);
      shadow.material.opacity=.447*(1-progress);
    },
  };
}

export default [microphone,storm,babies];
