// Het hart van een blauwe vinvis in een houten takel. Hoe zwaarder je gokt, hoe groter het hart en hoe verder de balk doorbuigt.
import * as THREE from 'three';
import { Clay, join, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { tau } from './kit.js';
import { mood, ground } from './growth.js';
import { farGlow } from './backdrop.js';
import { glide } from './flow.js';
import { lacquer } from './lacquer.js';

const FLESH='#b8454a', DEEP='#8d2c3a', FAT='#f0c98f', PALE='#eab6a0', BLUE='#8b86b8';
/* Kamers, grote vaten en kransslagaders vloeien samen tot één huid. De punt wijst naar onderen. */
function heartGeo() {
  const c=new Clay(FLESH,.16), ends=[]; // ends: doorgesneden vaten, met een dikke rand en een donkere opening
  c.ball([.16,-.42,.02],[.86,.98,.74],{ k:.2 }).ball([-.42,-.24,.16],[.68,.86,.62],{ k:.2 }).limb([.05,-.7,.02],[.2,-1.36,.05],.62,.3,{ k:.2 });
  // Hartoren: donkerder en gerimpeld, links en rechts van de vaten.
  c.ball([-.78,.52,.12],[.42,.4,.44],{ c:DEEP,k:.1 }).ball([-.62,.36,.44],[.3,.24,.2],{ c:DEEP,k:.1 }).ball([.74,.48,-.06],[.38,.34,.42],{ c:DEEP,k:.1 }).ball([.7,.3,.34],[.24,.2,.22],{ c:DEEP,k:.08 });
  // Aorta met een brede boog en drie aftakkingen, longslagader ervoor en de holle ader rechts ernaast.
  c.tube([[-.08,.3,-.02],[-.1,.98,-.06],[.02,1.38,-.12],[.32,1.52,-.22],[.62,1.38,-.34],[.74,1.02,-.4]],[.35,.33,.32,.31,.29,.27],{ c:PALE,k:.07 });
  for (const [x,y,z,X,r] of [[-.06,1.5,-.12,-.2,.135],[.24,1.66,-.2,.2,.12],[.5,1.6,-.28,.6,.12]]) { c.limb([x,y-.1,z],[X,y+.4,z-.02],r,r*.94,{ c:PALE,k:.06 }); ends.push([[X-(x-X)*.05,y+.42,z-.02],[X-x,.5,0],r*.98,PALE]); }
  c.tube([[.2,.28,.36],[.3,.72,.34],[.5,1.0,.2],[.86,1.12,.04],[1.12,1.14,-.04]],[.3,.28,.26,.22,.2],{ c:'#c9a3bb',k:.07 }); ends.push([[1.18,1.145,-.06],[1,.04,-.3],.205,'#c9a3bb']);
  c.limb([-.66,.5,-.16],[-.62,1.62,-.2],.235,.215,{ c:BLUE,k:.08 }); ends.push([[-.62,1.72,-.2],[.02,1,0],.215,BLUE]);
  // Vet in de groeve en vlekkerig vlees.
  const groove=[[.34,.3,.62],[.2,-.08,.76],[.13,-.5,.76],[.2,-.92,.62],[.3,-1.3,.34]];
  for (const [i,p] of groove.entries()) c.paint(p,[.16-.02*i,.3,.3],FAT,{ soft:.8,power:.95 });
  for (let i=0; i<9; i++) { const u=i/8; c.paint([-.82+1.6*u,.16+.1*Math.sin(u*3.1),.52+.16*Math.sin(u*3.1)],[.2,.13,.34],FAT,{ soft:.7,power:.85 }); }
  c.paint([.3,-1.35,.1],[.6,.5,.6],'#d8716a',{ soft:1,power:.5 }).paint([-.5,-.3,.7],[.5,.6,.4],'#cd5a55',{ soft:1,power:.6 });
  c.rough((x,y,z)=>{ const low=Math.min(1,Math.max(0,(.35-y)*3)); return .022*low*(noise(x*3.1+5,y*2.2+9,z*3.1+2)-.5)+.012*low*Math.sin(x*15-y*11+6*noise(x*2,y*2+4,z*2))+(y>.1&&y<.95&&Math.abs(x)>.45?.02*Math.sin(y*26+x*9)*Math.min(1,(Math.abs(x)-.45)*4):0); });
  const skin=c.build({ cell:.047,box:[-1.35,-1.85,-1.0,1.5,2.3,1.05],shade:.85,reach:5 });
  // Kransvaten liggen als koordjes op de huid.
  const lay=(points,r,color)=>{
    const on=points.map(([x,y,s=1])=>{ let z=1.1*s; for (let i=0; i<50; i++) { const d=c.distance(x,y,z); if (d<.004) break; z-=s*d*.8; } return new THREE.Vector3(x,y,z+s*r*.35); });
    return [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(on),on.length*7,r*.74,7),color,{ gloss:.4 }];
  };
  const RED='#c93a37', V='#6a5f9c', veins=[
    lay([[.36,.28],[.22,-.05],[.13,-.45],[.17,-.85],[.27,-1.25],[.22,-1.52]],.05,RED), lay([[.2,-.1],[.42,-.3],[.6,-.62],[.62,-.95]],.034,RED), lay([[.13,-.5],[.34,-.72],[.46,-1.05]],.028,RED), lay([[.14,-.4],[-.12,-.62],[-.3,-.98]],.028,RED),
    lay([[.3,.18],[.02,.1],[-.36,.12],[-.76,.16]],.04,RED), lay([[-.3,.11],[-.42,-.25],[-.38,-.6]],.03,RED), lay([[-.62,.14],[-.78,-.2],[-.72,-.55]],.028,RED),
    lay([[.46,.2],[.32,-.1],[.24,-.5],[.3,-.95],[.36,-1.25]],.036,V), lay([[.3,-.2],[.58,-.4],[.76,-.7]],.026,V), lay([[-.12,.02],[-.18,-.35],[-.1,-.72]],.026,V), lay([[-.52,.05],[-.6,-.35],[-.52,-.75]],.026,V),
  ];
  for (const [at,dir,r,color] of ends) {
    const turn=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...dir).normalize()), put=g=>g.applyQuaternion(turn).translate(...at);
    veins.push([put(new THREE.CylinderGeometry(r,r*1.02,.24,24,1,true).translate(0,-.03,0)),color,{ gloss:.3 }],[put(new THREE.TorusGeometry(r*.84,r*.17,8,26).rotateX(Math.PI/2).translate(0,.09,0)),new THREE.Color(color).lerp(new THREE.Color('#ffffff'),.25).toArray()],[put(new THREE.CircleGeometry(r*.8,22).rotateX(-Math.PI/2).translate(0,.06,0)),'#4a1526']);
  }
  return join([[skin],...veins]);
}

const OAK='#9a6338', DARK='#5e3821', LIGHT='#c08a55', IRON='#4b4f63', HALF=2.5, BEAM=3.45, FLOOR=-3.45, ROPE=4.55;
const frame=()=>bake((g,{ box,rod,ball,disc })=>{
  for (const s of [-1,1]) {
    // Schragen: twee poten, een dwarshout en een voet.
    for (const z of [-1,1]) { rod(g,OAK,[s*HALF,BEAM-.05,z*.1],[s*(HALF+.12),FLOOR+.1,z*1.05],.125); box(g,DARK,s*(HALF+.12),FLOOR+.1,z*1.05,.5,.16,.5,.04); }
    box(g,OAK,s*(HALF+.05),-.95,0,.17,.2,1.35,.04); box(g,OAK,s*(HALF+.1),-2.6,0,.15,.18,1.85,.04);
    shine(box(g,IRON,s*HALF,BEAM-.1,0,.42,.16,.66,.03),.5);
  }
});
const tray=()=>bake((g,{ box,ball,ring,mesh })=>{
  for (let i=0; i<6; i++) box(g,[LIGHT,'#b57f4b','#c9955f'][i%3],0,0,-.8+i*.32,3.7,.13,.3,.025);
  for (const x of [-1.25,1.25]) box(g,DARK,x,-.13,0,.22,.16,2.0,.03);
  for (const x of [-1.68,1.68]) for (const z of [-.62,.62]) shine(ball(g,IRON,x,.09,z,.085,.07,.085),.6);
  // Fluwelen kussen met een kuil in het midden, zodat het hart niet omrolt.
  const s=mesh(g,new THREE.LatheGeometry([[0,.3],[.3,.33],[.55,.46],[.8,.52],[1.0,.42],[1.08,.27],[1.0,.12],[.8,.06],[0,.06]].map(p=>new THREE.Vector2(...p)).reverse(),48),'#5a3a9e'); s.scale.set(1.12,.92,.84);
  const cord=ring(g,'#e6b54a',0,.25,0,1.085,.035); cord.rotation.x=Math.PI/2; cord.scale.set(1.12,.84,1);
});

let shapes;
export function whaleHeart(root,kit) {
  shapes??={ heart:heartGeo(),frame:frame(),tray:tray() };
  mood(root,{ sky:1.05,key:2.75,rim:2.6,skyColor:'#ffe6f2',groundColor:'#6a3a86',keyColor:'#ffeccf',rimColor:'#d9a2ff',from:[-5,8,8] });
  const { group,mesh }=kit, glow=farGlow(root), paint=matte(), tone=new THREE.Color(), a=new THREE.Color('#6f3f86'), b=new THREE.Color('#8d5a9c');
  const hall=group(root,0,FLOOR,0); ground(hall,{ rx:9,rz:6,fade:.75,color:(x,z)=>tone.copy(a).lerp(b,Math.exp(-(x*x+z*z)/12)) });
  blot(hall,4.4,2.2,'#220a38',.45,.03); const under=blot(hall,2,1.4,'#1b0630',.6,.05);
  mesh(root,shapes.frame,paint);
  // De balk buigt; de punten worden per beeld opnieuw gelegd.
  const wood=new THREE.BoxGeometry(HALF*2+.8,.36,.4,36,1,1), rest=wood.attributes.position.clone(), beam=mesh(root,wood,lacquer({ color:OAK,dark:DARK,shine:.25,roughness:.7 }),0,BEAM+.18,0);
  const lift=group(root), hook=mesh(lift,bake((g,{ curve,box,ball,ring })=>{ shine(box(g,IRON,0,.12,0,.36,.5,.56,.05),.5); shine(ring(g,IRON,0,-.28,0,.13,.045),.6); shine(box(g,IRON,0,-.5,0,3.62,.12,.16,.05),.5); for (const s of [-1,1]) shine(box(g,IRON,s*1.68,-.5,0,.13,.14,1.4,.05),.5); }),paint);
  const cradle=group(lift), board=mesh(cradle,shapes.tray,paint), rope=new THREE.MeshStandardMaterial({ color:'#e8cf9d',roughness:.95 });
  const lines=[-1,1].flatMap(x=>[-1,1].map(z=>({ x:x*1.68,z:z*.62,m:mesh(lift,new THREE.CylinderGeometry(.032,.032,1,8),rope) })));
  const beat={ value:0 }, flow={ value:0 };
  const flesh=lacquer({ color:'#ffffff',lamp:'#ffe9df',sky:'#b678c9',roughness:.5,shine:.55,key:'walvishart' },{ colors:true,uniforms:{ beat,flow },head:'uniform float beat,flow;\n',body:`
    float low=1.-smoothstep(-.1,.75,position.y); transformed.xz*=1.-.075*beat*low; transformed.y+=.07*beat*low*smoothstep(-1.7,.2,position.y)*-1.+.09*beat*low;
    transformed+=normal*.035*flow*smoothstep(.5,1.1,position.y);` });
  const pump=group(cradle), heart=mesh(pump,shapes.heart,flesh); heart.rotation.set(-.1,-.28,.16);
  const up=new THREE.Vector3(0,1,0), d=new THREE.Vector3(); let want=0, size=.8, sag=0, goal=.8, first=true, wob=0, last=0;
  return {
    height:8.1,width:6.7,dir:[1.5,1.0,10],look:[0,-.02,0],halo:'#ff9ac2',
    // Zolang het in de takel past, klopt de grootte met het gewicht: acht keer zo zwaar is twee keer zo groot.
    set(n) { want=n?1.72*n/(n+520):0; const s=Math.cbrt(n/180); goal=n?Math.max(.17,s<1?s:1+.1*(s-1)/(s-1+.7)):.76; },
    update(t,dt) {
      glow(); const k=first?1:glide(dt,5); first=false; size+=(goal-size)*k; const v=(want-sag)*k; sag+=v; wob+=Math.abs(v)*1.5; wob*=1-.2*k; last=sag+.05*wob*Math.sin(t*17);
      const p=wood.attributes.position; for (let i=0; i<p.count; i++) { const u=rest.getX(i)/HALF, bend=last*(Math.abs(u)<1?1-u*u:1.1-1.1*Math.abs(u)); const tilt=Math.atan((Math.abs(u)<1?2*u:1.1*Math.sign(u))*last/HALF); p.setXY(i,rest.getX(i)-rest.getY(i)*Math.sin(tilt),rest.getY(i)*Math.cos(tilt)-bend); } p.needsUpdate=true; wood.computeVertexNormals();
      const high=BEAM-last-.05; lift.position.set(0,high,0); lift.rotation.z=.006*Math.sin(t*.9);
      const s=size*.98, deep=-ROPE-.5; cradle.position.y=deep; pump.position.y=.2+1.76*s; pump.scale.setScalar(s);
      for (const { x,z,m } of lines) { d.set(x,-.55,z).sub(m.position.set(x,deep+.1,z)); m.scale.set(1,d.length(),1); m.quaternion.setFromUnitVectors(up,d.clone().normalize()); m.position.addScaledVector(d,.5); }
      // Een trage slag: eerst knijpen de kamers, daarna zwelt de aorta.
      const f=t%3.4, q=(a,w)=>Math.exp(-(((f-a)/w)**2)); beat.value=q(.9,.2); flow.value=q(1.2,.22);
      under.material.opacity=.25+.45*size*(.5+.25*sag); under.scale.set(1.75,1,1.25);
    },
  };
}
