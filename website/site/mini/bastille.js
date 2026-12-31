// De Bastille met haar acht ronde torens. De ophaalbrug gaat open en iedere gevangene loopt naar buiten.
import * as THREE from 'three';
import { noise } from '../clay.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';
import { ground, mood } from './growth.js';
import { smooth } from './diorama.js';

const STONE='#d9c3a0', LIGHT='#ecdcbd', DARK='#a98f70', SLIT='#3b2f33', H=2.75, MAX=620, EXACT=260;
// Twee rijen van vier torens; de voorgevel is de lange kant.
const TOWERS=[-1.95,-.66,.66,1.95].flatMap(x=>[[x,.72],[x,-.72]]);

const castle = () => bake((g,{group,box,disc})=>{
  // Muren even hoog als de torens, met een lichte omloop en kantelen.
  box(g,STONE,0,H/2,.62,4.1,H,.34); box(g,STONE,0,H/2,-.62,4.1,H,.34);
  for (const s of [-1,1]) box(g,STONE,s*1.95,H/2,0,.34,H,1.3);
  box(g,'#8d7a66',0,H-.22,0,3.8,.1,1.1);
  const crown=(x,z,w,d)=>{ box(g,LIGHT,x,H-.12,z,w,.09,d); };
  crown(0,.66,4.1,.46); crown(0,-.66,4.1,.46); for (const s of [-1,1]) crown(s*2,0,.46,1.3);
  for (const z of [-.86,.86]) for (let i=0; i<21; i++) box(g,LIGHT,-1.95+i*.195,H+.03,z,.115,.2,.075);
  for (const s of [-1,1]) for (let i=0; i<6; i++) box(g,LIGHT,s*2.2,H+.03,-.49+i*.196,.075,.2,.115);
  for (const [x,z] of TOWERS) {
    const t=group(g,x,0,z);
    disc(t,DARK,0,.1,0,.52,.24,.47,28); disc(t,STONE,0,H/2,0,.455,H,.43,28);
    // Kraagstenen onder de omloop.
    for (let i=0; i<18; i++) { const a=i/18*tau, b=box(t,DARK,Math.sin(a)*.465,H-.25,Math.cos(a)*.465,.055,.13,.09); b.rotation.y=a; }
    disc(t,LIGHT,0,H-.13,0,.5,.11,.525,28); disc(t,LIGHT,0,H-.04,0,.515,.09,.515,28); disc(t,'#8d7a66',0,H+.012,0,.43,.03,.43,24);
    for (let i=0; i<11; i++) { const a=(i+.5)/11*tau, b=box(t,LIGHT,Math.sin(a)*.475,H+.1,Math.cos(a)*.475,.17,.2,.08); b.rotation.y=a; }
    for (const [y,off] of [[.75,0],[1.3,.5],[1.85,-.4],[2.25,.3]]) for (const q of [-1,0,1]) {
      const a=(z>0?0:Math.PI)+q*.95+off*.5, b=box(t,SLIT,Math.sin(a)*.445,y,Math.cos(a)*.445,.035,.2,.03); b.rotation.y=a;
    }
  }
  // Losse stenen geven de vlakke muur korrel.
  for (let i=0; i<230; i++) {
    const t=rnd(i)*4-2, y=.15+rnd(i+50)*(H-.5);
    if (Math.abs(t)<.36&&y<1.2) continue;
    box(g,[LIGHT,DARK,'#cdb48e'][i%3],t,y,.792,.1+.07*rnd(i+7),.05,.012);
  }
  for (const [x,z] of TOWERS) if (z>0) for (let i=0; i<40; i++) {
    const a=(rnd(i+x*9)-.5)*2.6, y=.25+rnd(i*3+x)*(H-.65), r=.455-.025*y/H+.002;
    const b=box(g,[LIGHT,DARK,'#cdb48e'][i%3],x+Math.sin(a)*r,y,z+Math.cos(a)*r,.09,.045,.012); b.rotation.y=a;
  }
  // Poort: een boog met een donkere doorgang en een valhek dat omhoog staat.
  box(g,LIGHT,0,.5,.82,.84,1.0,.1,.01); disc(g,LIGHT,0,1.0,.82,.42,.1,.42,32).rotation.x=Math.PI/2;
  box(g,'#241b22',0,.45,.875,.56,.9,.02); disc(g,'#241b22',0,.9,.875,.28,.02,.28,32).rotation.x=Math.PI/2;
  for (let i=0; i<5; i++) box(g,'#6a5440',-.2+i*.1,1.02,.89,.022,.3,.02); box(g,'#6a5440',0,1.0,.892,.5,.022,.02);
  for (const s of [-1,1]) { box(g,DARK,s*.36,1.42,.84,.06,.3,.06); }
  for (const x of [-1.3,1.3]) for (const y of [1.55,2.1]) { box(g,SLIT,x,y,.796,.1,.2,.02); box(g,LIGHT,x,y-.13,.8,.16,.035,.03); }
});

// Mannen van 1789: hemd, vest, kniebroek en witte kousen. Allemaal opgelucht.
const man = (shirt, vest, breeches, hair, skin, pose, extra) => bake((g,{ball,rod,box,disc})=>{
  const up=pose===1, step=pose===2?.09:.05;
  for (const s of [-1,1]) {
    rod(g,breeches,[s*.06,.46,0],[s*.07,.25,s*step*.6],.062); rod(g,'#f6f0e2',[s*.07,.25,s*step*.6],[s*.07,.05,s*step],.036);
    ball(g,'#2c2329',s*.07,.032,s*step+.03,.042,.034,.075);
  }
  ball(g,vest,0,.6,0,.125,.19,.095); box(g,shirt,0,.63,.082,.075,.24,.03,.012); disc(g,shirt,0,.775,0,.075,.05,.055,14);
  const arm=(s,a,b)=>{ rod(g,shirt,[s*.115,.72,0],a,.045); rod(g,shirt,a,b,.038); ball(g,skin,...b,.042); };
  if (up) { arm(-1,[-.22,.83,.02],[-.23,1.04,.03]); arm(1,[.23,.82,.02],[.26,1.02,.04]); }
  else if (pose===2) { arm(-1,[-.2,.58,.05],[-.17,.46,.14]); arm(1,[.23,.8,.04],[.22,.99,.1]); }
  else { arm(-1,[-.19,.56,0],[-.15,.42,.08]); arm(1,[.19,.56,.02],[.15,.42,.1]); }
  ball(g,skin,0,.9,.012,.082,.095,.085); ball(g,skin,0,.89,.098,.018,.02,.02); ball(g,hair,0,.93,-.022,.093,.09,.087); rod(g,hair,[0,.9,-.09],[0,.76,-.1],.028);
  if (extra==='beard') ball(g,hair,0,.835,.052,.065,.075,.05);
  if (extra==='cap') { ball(g,'#d63a35',0,.985,-.005,.098,.065,.098); ball(g,'#d63a35',.03,1.05,.03,.05,.045,.05); }
  for (const s of [-1,1]) ball(g,'#231a1e',s*.032,.912,.088,.011,.014,.008);
});

/* De route: over de brug, dan in ruime bochten over het plein naar voren. Geeft plek en looprichting. */
const ROWS=[1.5,1.8,2.0,2.1,2.1,2.0,1.85], LANE=[]; {
  const push=(x,z)=>{ const l=LANE.at(-1); LANE.push([x,z,l?l[2]+Math.hypot(x-l[0],z-l[1]):0]); };
  for (let i=0; i<=16; i++) push(0,1.0+i*.1);
  let side=1;
  for (let row=0; row<ROWS.length; row++) {
    const w=ROWS[row], z=2.62+row*.27, from=row?-side*ROWS[row-1]:0;
    for (let i=1; i<=30; i++) push(from+(side*w-from)*i/30,z+.27*smooth(.86,1,i/30));
    side=-side;
  }
}
const along = (d,o) => {
  let i=1; while (i<LANE.length-1&&LANE[i][2]<d) i++;
  const a=LANE[i-1], b=LANE[i], k=Math.min(1,(d-a[2])/(b[2]-a[2]||1));
  o.position.set(a[0]+(b[0]-a[0])*k,0,a[1]+(b[1]-a[1])*k); return Math.atan2(b[0]-a[0],b[1]-a[1]);
};
const LONG=LANE.at(-1)[2];

let shapes;
export function bastille(root,kit) {
  shapes ??= { fort:castle(), men:[
    man('#fbf3e2','#a8583a','#5a6b86','#5b3a26','#efbb94',1), man('#f4ead6','#5f7f63','#7b5b44','#c9c2b8','#e9b28b',2,'beard'),
    man('#fbf3e2','#3f5f8f','#b99f74','#2e2226','#c98f68',0,'cap'), man('#efe3cc','#c79a45','#4d4a5e','#8a4c2a','#f2c39f',2),
  ], moat:bake((g,{box})=>{
    for (const s of [-1,1]) { box(g,'#b8a07c',0,.04,s*1.95,6.6,.12,.17,.02); box(g,'#b8a07c',s*3.22,.04,0,.17,.12,3.9,.02); box(g,DARK,0,.04,s*1.24,5.1,.14,.1,.02); box(g,DARK,s*2.52,.04,0,.1,.14,2.5,.02); }
    box(g,'#c4aa84',0,.03,0,5.05,.14,2.45,.02);
    for (let i=0; i<26; i++) box(g,'#7fd0d6',(rnd(i)-.5)*5.8,.034,(i%2?1:-1)*(1.4+.42*rnd(i+4)),.25+.3*rnd(i+8),.006,.022,.003);
  }), bridge:bake((g,{box,rod})=>{ for (let i=0; i<9; i++) box(g,i%2?'#8b5f3c':'#9c6c45',0,.02,.06+i*.115,.6,.05,.108,.008); for (const s of [-1,1]) box(g,'#6f4a30',s*.29,.06,.52,.05,.06,1.06,.01); }) };
  mood(root,{sky:1.45,key:3.1,rim:2.2,skyColor:'#ffeedd',groundColor:'#6b5a8c',keyColor:'#ffe0b4',from:[-6,8,7]});
  const { group,mesh,batch,rod }=kit, all=group(root,0,-1.55,-.6);
  // Een plein van zand met een gracht rondom de muren.
  const c=new THREE.Color(), pale=new THREE.Color('#e3cda4');
  ground(all,{rx:6.4,rz:6.2,rings:50,sides:110,fade:.55,material:{depthWrite:false},color:(x,z)=>c.set('#c9ae86').lerp(pale,noise(x*5,2,z*5))});
  mesh(all,shapes.moat,matte({roughness:.8})); mesh(all,new THREE.PlaneGeometry(6.3,3.75).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:'#2f8fa8',roughness:.25}),0,.03,.0);
  blot(all,2.75,1.35,'#3a2745',.6,.115);
  mesh(all,shapes.fort,matte({roughness:.9}));
  const bridge=group(all,0,.08,.99), wood=matte({roughness:.85}); mesh(bridge,shapes.bridge,wood);
  const chains=[-1,1].map(s=>rod(all,'#4a4350',[s*.27,1.5,.86],[s*.27,.1,1.95],.013));
  const skin=matte(), crowd=shapes.men.map(g=>batch(all,g,skin,Math.ceil(MAX/4))), feet=[];
  let want=0, now=0, open=0, clock=0;
  const up=new THREE.Vector3(0,1,0), v=new THREE.Vector3();
  return {
    height:6.9,width:6.8,dir:[2.7,3.4,10],look:[0,-.25,0],halo:'#ffbf8a',
    set(n) { want=tamed(n,EXACT,MAX); if (!n) now=0; },
    update(t,dt) {
      open+=((want?1:0)-open)*glide(dt,5); if (Math.abs((want?1:0)-open)<.002) open=want?1:0;
      now+=(want-now)*glide(dt,open>.8?5:.6); if (Math.abs(want-now)<.04) now=want;
      const tilt=-(1-open)*1.5; bridge.rotation.x=tilt;
      chains.forEach((m,i)=>{ const x=(i?1:-1)*.27, y=.06-Math.sin(tilt)*1.0, z=.99+Math.cos(tilt)*1.0; v.set(0,y-1.5,z-.86); const l=v.length(); m.position.set(x,(y+1.5)/2,(z+.86)/2); m.scale.y=l; m.quaternion.setFromUnitVectors(up,v.normalize()); });
      clock+=dt;
      const count=Math.ceil(now-1e-6), size=count<=30?.62:.62-.24*smooth(30,300,count);
      // Bij weinig mensen ruim uit elkaar; hoe meer, hoe dichter de stoet en hoe breder.
      const wide=count>120?count>300?3:2:1, gap=Math.min(.52,LONG*wide/Math.max(1,count+2));
      crowd.forEach((b,k)=>b.update(Math.max(0,Math.ceil((count-k)/4)),(o,j)=>{
        const i=j*4+k, row=Math.floor(i/wide), off=(i%wide-(wide-1)/2)*.16;
        const lead=Math.min(LONG-.15,1.45+count/wide*gap), d=Math.max(.05,lead-row*gap);
        const turn=along(d,o), born=Math.min(1,Math.max(.05,(now-i)*.5+(now===want?1:.1)));
        o.position.x+=Math.cos(turn)*off+(rnd(i)-.5)*.06; o.position.z+=-Math.sin(turn)*off+(rnd(i+9)-.5)*.05;
        o.position.y=.035*Math.abs(Math.sin(clock*4.2+i*1.7))+(o.position.z<2.05?.1:0);
        o.rotation.set(0,turn*.55+(rnd(i+3)-.5)*.5,.05*Math.sin(clock*4.2+i*1.7)); o.scale.setScalar(size*born*(.94+.12*rnd(i+4)));
      }));
    },
  };
}
