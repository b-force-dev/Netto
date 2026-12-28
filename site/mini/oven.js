// De eerste magnetron, zo groot als een mens, bovenop halterschijven. De dikte van elke schijf volgt zijn gewicht.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';

const THICK=.0142, COLUMN=1000, WIDE=1.86, TALL=4.75;
const PLATES=[[25,WIDE,'#ef3f3a'],[20,1.74,'#2f7df0'],[15,1.6,'#ffc52e'],[10,1.42,'#35b86b'],[5,1.2,'#f5f7fb'],[2,1.0,'#ff8a3d'],[1,.86,'#c4cfdd']];

function cabinet() {
  return bake((g,{box,disc,ball,rod,ring,group})=>{
    const steel='#d5e2e8',mid='#9fb4c2',dark='#33445f',ink='#17233c',red='#ef4f3c',cream='#fff1cb';
    for (const s of [-1,1]) for (const z of [-.72,.72]) box(g,ink,s*.98,.1,z,.34,.2,.34,.05);
    box(g,dark,0,.29,0,2.5,.24,2.1,.07);
    shine(box(g,steel,0,2.5,0,2.62,4.3,2.16,.16),.35);
    box(g,mid,0,4.69,0,2.3,.13,1.84,.06);
    for (let i=0;i<6;i++) box(g,dark,-.75+i*.3,4.76,0,.12,.03,1.3,.014);
    // Bovenste helft: ovendeur. Onderste helft: de techniek achter een rooster.
    box(g,ink,-.32,3.36,1.08,1.82,1.98,.1,.1);
    shine(box(g,'#f0f6f8',-.32,3.36,1.12,1.68,1.84,.14,.1),.4);
    box(g,ink,-.38,3.38,1.17,1.36,1.46,.1,.08);
    shine(rod(g,mid,[.4,2.72,1.37],[.4,4.02,1.37],.07),.8);
    for (const y of [2.78,3.96]) rod(g,mid,[.4,y,1.15],[.4,y,1.37],.055);
    box(g,dark,.92,3.36,1.1,.58,1.98,.08,.07);
    for (const [y,a] of [[3.98,-.6],[3.42,.8]]) {
      disc(g,ink,.92,y,1.16,.23,.06).rotation.x=Math.PI/2;
      shine(disc(g,steel,.92,y,1.21,.18,.12),.6).rotation.x=Math.PI/2;
      const mark=box(g,red,.92,y,1.29,.045,.28,.03,.01); mark.rotation.z=a;
    }
    shine(ball(g,red,.8,2.94,1.15,.085,.085,.06),.8); shine(ball(g,'#57e08c',1.04,2.94,1.15,.085,.085,.06),.8);
    box(g,mid,0,1.36,1.08,2.34,1.66,.07,.08);
    box(g,dark,0,1.36,1.1,2.1,1.42,.07,.05);
    for (let i=0;i<7;i++) box(g,steel,0,.78+i*.193,1.14,2.0,.085,.07,.025);
    // Leidingen voor de waterkoeling opzij.
    for (const z of [-.45,.05]) { rod(g,'#c87941',[1.36,.6,z],[1.36,3.9,z],.07); for (const y of [.6,2.2,3.9]) { const c=ring(g,'#8b4f2a',1.36,y,z,.085,.03); c.rotation.x=Math.PI/2; } }
    for (let i=0;i<4;i++) for (const s of [-1,1]) box(g,dark,s*1.31,3.1+i*.2,-.72,.03,.09,.5,.012);
    for (const s of [-1,1]) for (const y of [.52,2.32]) shine(ball(g,mid,s*1.16,y,1.11,.045,.045,.03),.6);
  });
}
const plate = rich => bake((g,{disc,lathe,ring})=>{
  if (!rich) return void disc(g,'#ffffff',0,.5,0,1,.94,1,18);
  lathe(g,'#ffffff',[[0,0],[.93,0],[1,.1],[1,.36],[.985,.4],[.985,.6],[1,.64],[1,.9],[.93,1],[.76,1],[.72,.8],[.34,.8],[.3,1],[0,1]],52);
});

// Plekken voor extra stapels: rond de middelste, steeds verder naar buiten.
const spots=[[0,0]];
for (let r=1;r<5;r++) for (let i=0;i<6*r;i++) {
  const a=i/(6*r)*tau+.52; spots.push([Math.sin(a)*r*WIDE*2.03,Math.cos(a)*r*WIDE*2.03]);
}

let shapes;
export function oven(root,kit) {
  shapes ??= { cabinet:cabinet(), rich:plate(true), plain:plate(false) };
  const {group,mesh,box,disc,ball,batch,lathe,flat,solid}=kit;
  const all=group(root,0,-3.62,0), stage=group(all);
  disc(stage,'#0f2f5e',0,.0,0,3.35,.16,3.35,64); disc(stage,'#d99a57',0,.1,0,3.2,.12,3.2,64);
  for (let i=0;i<9;i++) { const x=(i-4)*.7, z=Math.sqrt(Math.max(0,3.14**2-x*x)); box(stage,'#a86a34',x,.165,0,.03,.012,z*2); }
  disc(stage,'#253a5c',0,.17,0,2.25,.05,2.25,56);
  solid(stage);
  const ground=.2, shade=blot(all,2.6,2.2,'#071a38',.55,.21);
  const machine=group(all);
  mesh(machine,shapes.cabinet,matte());
  // Warm licht achter de ruit, met een draaiende kop.
  const glow=mesh(machine,new THREE.PlaneGeometry(1.22,1.32),flat('#ffb43c'),-.38,3.38,1.225);
  const cup=group(machine,-.38,2.98,1.32);
  disc(cup,'#fff4d6',0,-.18,0,.42,.05,.42,28).scale.z=.35;
  const mug=group(cup); mug.scale.z=.45;
  lathe(mug,'#e94f5c',[[0,-.14],[.2,-.14],[.24,.28],[.2,.28],[0,.2]],24);
  const ear=kit.ring(mug,'#e94f5c',.27,.07,0,.11,.035);
  const steam=[0,1,2].map(i=>ball(machine,flat('#fff3cf'),-.38,3.4,1.26,.05,.09,.01));
  const rich=batch(all,shapes.rich,matte(),90), plain=batch(all,shapes.plain,matte(),1700);
  let want=0, now=0, scale=1;
  const list=[];
  function stack() {
    list.length=0;
    let kilo=Math.round(now);
    for (let c=0;kilo>0&&c<spots.length;c++) {
      let here=Math.min(COLUMN,kilo), y=ground; kilo-=here;
      for (let i=0;here>0;i++) {
        const [weight,r,color]=PLATES.find(p=>p[0]<=here);
        // Elke honderd kilo sluit af met een blauwe schijf.
        const h=weight*THICK; list.push([spots[c][0],y,spots[c][1],r,h,weight===25&&i%4===3?'#2f7df0':color]);
        y+=h; here-=weight;
      }
    }
    const fine=list.length<=90, pose=(o,i)=>{ const [x,y,z,r,h,color]=list[i]; o.position.set(x,y,z); o.scale.set(r,h*.96,r); o.rotation.y=i*1.3; return color; };
    rich.update(fine?list.length:0,pose); plain.update(fine?0:list.length,pose);
  }
  return {
    height:8.2,width:6.9,dir:[3.6,2.5,10],look:[0,-.5,0],halo:'#7fd8ff',
    set(n) { want=tamed(n,1500,40000); if (!n) now=0; },
    update(t,dt) {
      const before=now;
      now+=(want-now)*glide(dt,10); if (Math.abs(want-now)<.5) now=want;
      if (before!==now||!list.length||!now) stack();
      const high=Math.min(COLUMN,now)*THICK, ring=now>COLUMN ? Math.sqrt((now/COLUMN-1)/3.1)+.35 : 0;
      scale=Math.min(1.32,6.95/(ground+high+TALL),6.2/(2*WIDE*(1+2.03*ring)));
      all.scale.setScalar(scale);
      stage.scale.set(Math.max(.8,.62/scale,(ring*2.03+1.4)*WIDE/3.2),1,Math.max(.8,.62/scale,(ring*2.03+1.4)*WIDE/3.2));
      machine.position.set(.012*Math.sin(t*31),ground+high,0);
      machine.rotation.set(0,.05*Math.sin(t*.5),.006*Math.sin(t*2.1));
      shade.material.opacity=now?.3:.55;
      glow.material.color.setRGB(1,.42+.05*Math.sin(t*3),.05+.02*Math.sin(t*3));
      mug.rotation.y=t*1.4;
      steam.forEach((m,i)=>{ const q=(t*.5+i/3+.2)%1; m.position.set(-.38+.1*Math.sin(q*6+i*2),3.36+q*.5,1.27); m.scale.set(.04*(1-q)+.005,.08*(1-q)+.01,.01); });
    },
  };
}
