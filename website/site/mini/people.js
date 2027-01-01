// Mensen in elke houding, geboetseerd in code. Zonder gelijkenis met echte mensen. Hoogte ongeveer 1, voorkant naar +z.
import * as THREE from 'three';
import { Clay, join, orb, wire } from '../clay.js';

// turn: [omhoog of omlaag, opzij, scheef]. mouth: 'smile', 'sing' of 'calm'.
export function head({ skin='#d9a07a', hair='#4a2c22', style='short', mouth='smile', cell=.0115, eyes=true }={}) {
  const c=new Clay(skin,.014), h={c:hair,k:.012,edge:.004};
  c.ball([0,0,0],[.066,.076,.07]).ball([0,-.031,.014],[.05,.045,.052],{k:.02}).ball([0,-.008,.074],[.0115,.013,.013],{k:.01})
    .ball([.066,-.008,0],[.011,.02,.015],{both:true,k:.008});
  if (style!=='bald') c.ball([0,.031,-.014],[.073,.06,.071],h).ball([0,-.004,-.036],[.068,.062,.048],{...h,k:.02});
  if (style==='short') c.ball([.018,.064,.034],[.052,.021,.034],{...h,rot:[.3,0,-.2]});
  if (style==='bob') c.ball([.052,-.02,-.014],[.027,.062,.045],{...h,both:true}).ball([0,.06,.034],[.056,.021,.036],h);
  if (style==='bun') c.ball([0,.1,-.03],[.034,.03,.034],h).ball([0,.06,.03],[.055,.018,.036],h);
  if (style==='tails') c.ball([.095,-.01,-.02],[.026,.045,.026],{...h,both:true,rot:[0,0,.4]}).ball([0,.06,.034],[.056,.02,.036],h);
  if (style==='braid') c.tube([[0,-.02,-.075],[.012,-.09,-.092],[0,-.15,-.08]],[.028,.022,.012],h).ball([0,.06,.032],[.055,.019,.036],h);
  if (style==='curls') for (let i=0; i<26; i++) {
    const y=1-i/25*1.15, r=Math.sqrt(Math.max(0,1-y*y)), a=i*2.4, z=Math.cos(a)*r;
    if (y<.45&&z>.35) continue;
    c.ball([Math.sin(a)*r*.07,.016+y*.068,z*.068-.008],.0225,{...h,k:.007});
  }
  // Een witte pruik met rollen, zoals rond 1730.
  if (style==='wig') {
    c.ball([0,.05,.0],[.078,.05,.07],h);
    for (let i=0; i<4; i++) c.limb([.07,.03-i*.036,-.035],[.078+.004*i,.03-i*.036,.03],.024,.022,{...h,both:true,k:.006});
    c.ball([0,-.05,-.055],[.07,.075,.034],h);
  }
  const list=[[c.build({cell,box:[-.135,-.185,-.14,.135,.145,.11],shade:.8})]];
  if (eyes) for (const x of [-.0245,.0245]) list.push([orb(x,.006,.0665,.0073,.0098,.0045,[0,0,0],9),'#231820',{gloss:.8}],
    [wire([[x-.012,.028,.066],[x,.032,.0685],[x+.012,.028,.066]],.0024,5,5),style==='wig'?'#8d7a6a':hair]);
  if (mouth==='sing') list.push([orb(0,-.036,.0625,.013,.0165,.008,[0,0,0],10),'#6d1f2c'],[orb(0,-.043,.0665,.008,.006,.005,[0,0,0],8),'#f08a86']);
  else list.push([wire(mouth==='smile'?[[-.02,-.031,.065],[0,-.038,.0705],[.02,-.031,.065]]:[[-.014,-.035,.067],[0,-.036,.0695],[.014,-.035,.067]],.0024,5,7),'#94483c']);
  return join(list);
}

export function figure({
  hip=[0,.48,0], chest=[0,.71,0], neck=[0,.81,.002], face=[0,.905,.01], turn=[0,0,0], big=1,
  arms=[[[.168,.62,.0],[.15,.5,.04]],[[-.168,.62,0],[-.15,.5,.04]]],
  legs=[[[.05,.27,.012],[.052,.05,0]],[[-.05,.27,.012],[-.052,.05,0]]], toes=[[0,1],[0,1]],
  coat='#e4574c', sleeve=coat, trousers='#2f3b66', shoe='#5a3326', skin='#d9a07a', belly=1, skirt=null, thick=1,
  hands=skin, extra, cell=.014, headCell=.0115, box=[-.4,-.02,-.36,.4,1.02,.4], ...look
}={}) {
  const c=new Clay(coat,.03), o=x=>({c:x,k:.012,edge:.005}), mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
  const spine=chest.map((v,i)=>v-hip[i]), long=Math.hypot(...spine), T=thick;
  const shoulder=s=>[chest[0]+s*.108*belly,chest[1]+spine[1]/long*.052,chest[2]+spine[2]/long*.052];
  legs.forEach(([knee,foot],i)=>{
    const s=i?-1:1, top=[hip[0]+s*.045,hip[1]-.01,hip[2]], [tx,tz]=toes[i];
    c.limb(top,knee,.053*T,.042*T,{c:trousers,edge:.006}).limb(knee,foot,.042*T,.034*T,{c:trousers,edge:.006});
    const dir=Math.hypot(tx,tz,.0001);
    c.limb([foot[0]-tx/dir*.012,foot[1]-.022,foot[2]-tz/dir*.012],[foot[0]+tx/dir*.055,foot[1]-.024,foot[2]+tz/dir*.055],.03*T,.028*T,o(shoe));
  });
  const mid=mix(hip,chest,.5);
  c.limb([hip[0]-.035,hip[1],hip[2]],[hip[0]+.035,hip[1],hip[2]],.066*belly,.066*belly,{edge:.006})
    .limb(hip,mid,.078*belly,.084*belly).limb(mid,chest,.084*belly,.08)
    .limb(shoulder(-.72),shoulder(.72),.05,.05,{k:.045}).limb(chest,neck,.06,.036,{k:.03});
  if (skirt) c.limb([hip[0],hip[1]+.04,hip[2]],[hip[0],hip[1]-.2,hip[2]],.085*belly,.145,{c:skirt,edge:.006,k:.02});
  arms.forEach((arm,i)=>{
    if (!arm) return;
    const [elbow,hand]=arm;
    const s=i?-1:1, end=mix(elbow,hand,1.02), d=mix(elbow,hand,1.34);
    c.limb(shoulder(s),elbow,.041*T,.033*T,{c:sleeve,k:.022,edge:.006}).limb(elbow,end,.033*T,.027*T,{c:sleeve,k:.012,edge:.005})
      .limb(end,d,.02,.026,o(hands));
  });
  c.limb(neck,mix(neck,face,.7),.031,.031,o(skin));
  extra?.(c);
  const top=head({skin,cell:headCell,...look});
  top.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...face),new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn,'YXZ')),new THREE.Vector3(big,big,big)));
  return join([[c.build({cell,box,shade:.8})],[top]]);
}
