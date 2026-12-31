// De Empire State Building in aanbouw: hoe meer dagen, hoe hoger het staal en de gevel. Pas bij het antwoord komt de spits erop.
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { bake, shine } from '../craft.js';
import { blot, matte } from '../studio.js';
import { glide } from './flow.js';

const TIERS=[[2.708,.391,1.763,0],[2.335,.526,1.579,.39],[1.949,.641,1.387,.915],[1.461,2.573,1.162,1.556],[1.139,.387,.964,4.129],[.839,.327,.763,4.516],[.587,.331,.61,4.843]];
const ROOF=5.174, FLOOR=.143, SIZE=1.13;
const tier=y=>TIERS.findLast(t=>y>=t[3]-.001)||TIERS[0];
const stone='#a8adb9', pale='#dcd6c9', steel='#8a98b4';
const walls=()=>bake((g,{ box,group })=>{
  for (const [w,h,d,y] of TIERS) {
    box(g,stone,0,y+h/2,0,w,h,d); box(g,pale,0,y+h-.03,0,w+.05,.06,d+.05,.013);
    for (const s of [0,1]) {
      const side=group(g), width=s?d:w, depth=s?w:d, count=Math.max(3,Math.floor(width/.196)), step=width/(count+.127); side.rotation.y=s?Math.PI/2:0;
      for (const f of [1,-1]) for (let j=0;j<=count;j++) box(side,pale,(j-count/2)*step,y+h/2,f*(depth/2+.02),step*.3,h-.02,.05);
      for (const f of [1,-1]) for (let l=0;l<Math.floor(h/FLOOR);l++) box(side,steel,0,y+.02+l*FLOOR,f*(depth/2+.008),width-.04,.045,.018);
    }
  }
});
const panes=lit=>bake((g,{ mesh,group })=>{
  const pane=new THREE.PlaneGeometry(1,1);
  for (const [w,h,d,y] of TIERS) for (let s=0;s<4;s++) {
    const side=group(g), width=s%2?d:w, depth=s%2?w:d, count=Math.max(3,Math.floor(width/.196)), step=width/(count+.127); side.rotation.y=s*Math.PI/2;
    for (let j=0;j<count;j++) for (let l=0;l<Math.floor(h/FLOOR);l++) { const on=lit&&rnd(j*67+l*33+y*9+s*5)>.42; mesh(side,pane,on?'#ffdf8c':'#2a4675',(j-(count-1)/2)*step,y+.095+l*FLOOR,depth/2+.013).scale.set(step*.62,.088,1); }
  }
});
const crown=()=>bake((g,{ disc,rod,box })=>{
  for (const [y,r,h,c] of [[5.21,.3,.1,pale],[5.33,.22,.18,stone],[5.6,.165,.42,'#c7d2e2'],[5.84,.125,.1,pale],[5.93,.085,.1,'#ffd97e'],[6.03,.05,.12,'#c7d2e2']]) shine(disc(g,c,0,y,0,r,h,r*.94,16),.4);
  for (let i=0;i<4;i++) { const a=i*Math.PI/2+Math.PI/4; box(g,pale,Math.sin(a)*.17,5.55,Math.cos(a)*.17,.07,.5,.07,.01).rotation.y=a; }
  for (let i=0;i<8;i++) { const a=i/8*Math.PI*2; box(g,'#ffe7a3',Math.sin(a)*.164,5.62,Math.cos(a)*.164,.035,.3,.012).rotation.y=a; }
  rod(g,'#d7e2f2',[0,6.05,0],[0,6.72,0],.02);
});
// Het skelet: kolommen en balken op elke verdieping, in de vorm van het hele gebouw.
const frame=()=>bake((g,{ box })=>{
  for (const [w,h,d,y] of TIERS) {
    const nx=Math.round(w/.33), nz=Math.round(d/.36);
    for (let i=0;i<=nx;i++) for (let k=0;k<=nz;k++) if (i%nx===0||k%nz===0||(i+k)%2) box(g,'#d4562f',(i/nx-.5)*(w-.06),y+h/2,(k/nz-.5)*(d-.06),.036,h,.036);
    for (let l=0;l<Math.round(h/FLOOR);l++) { const at=y+(l+1)*FLOOR-.02; for (let i=0;i<=nx;i++) box(g,'#b94526',(i/nx-.5)*(w-.06),at,0,.026,.03,d-.06); for (let k=0;k<=nz;k++) box(g,'#b94526',0,at,(k/nz-.5)*(d-.06),w-.06,.03,.026); if (l%2) box(g,'#8d6a52',(rnd(l+y)-.5)*w*.4,at+.02,(rnd(l*3+y)-.5)*d*.3,w*.42,.014,d*.5); }
  }
});
// Hijsmast met schuine giek, zoals in 1930.
const crane=()=>bake((g,{ rod,box,disc })=>{
  const y='#ffc23f', d='#5a4a3a';
  disc(g,d,0,.03,0,.13,.06,.13,14); box(g,d,-.14,.1,0,.16,.14,.16,.02);
  for (const [x,z] of [[-.028,-.028],[.028,-.028],[-.028,.028],[.028,.028]]) { rod(g,y,[x,0,z],[x*.5,.92,z*.5],.0085); rod(g,y,[x,.14,z],[.86+x*.4,.98+x*.4,z*.4],.0085); }
  for (let i=0;i<8;i++) { const a=i/8, b=(i+1)/8, s=i%2?1:-1; rod(g,y,[0,a*.9,s*.026],[0,b*.9,-s*.026],.006); rod(g,y,[.86*a,.14+.84*a,s*.022],[.86*b,.14+.84*b,-s*.022],.006); }
  rod(g,'#e9edf5',[0,.92,0],[.86,.98,0],.006); rod(g,'#e9edf5',[0,.92,0],[-.2,.1,0],.006);
});
const block=()=>bake((g,{ box,mesh })=>{
  box(g,'#46559f',0,.5,0,1,1,1); box(g,'#5968b4',0,1,0,1.04,.03,1.04);
  for (let j=0;j<6;j++) for (let k=0;k<4;k++) if (rnd(j*5+k)>.45) { mesh(g,new THREE.PlaneGeometry(.12,.07),'#ffdf9a',-.36+k*.24,.14+j*.14,.506); mesh(g,new THREE.PlaneGeometry(.12,.07),'#ffdf9a',.506,.14+j*.14,-.36+k*.24).rotation.y=Math.PI/2; }
});
// Alles boven de bouwhoogte is er nog niet.
const upto=(value,key,options)=>{
  const m=matte(options,{ key,uniforms:{ uTop:value },head:'uniform float uTop; varying float vTall;\n',body:'vTall=position.y;' }), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base(sh); sh.uniforms.uTop=value; sh.fragmentShader='uniform float uTop; varying float vTall;\n'+sh.fragmentShader.replace('#include <color_fragment>','if(vTall>uTop) discard;\n#include <color_fragment>'); };
  return m;
};
// Het bouwbord telt de dagen van je gok. Zo zie je dat het om de bouwtijd gaat.
const board=()=>{
  const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=640; c.height=400;
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8;
  let shown;
  return { map,show(n) {
    const text=n?n.toLocaleString('en-US',{ useGrouping:'always' }):'?'; if (text===shown) return; shown=text;
    x.fillStyle='#fff7e6'; x.fillRect(0,0,640,400); x.fillStyle='#d4562f'; x.fillRect(0,0,640,128);
    x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#fff7e6'; x.font='78px "Archivo Black",sans-serif'; x.fillText('DAY',320,70);
    x.fillStyle='#1b2a5c'; let size=210; do { x.font=size+'px "Archivo Black",sans-serif'; size-=8; } while (x.measureText(text).width>570);
    x.fillText(text,320,272); map.needsUpdate=true;
  } };
};
let shapes;
export function girders(root,kit) {
  shapes??={ walls:walls(),dark:panes(false),lit:panes(true),crown:crown(),frame:frame(),crane:crane(),block:block() };
  const city=kit.group(root,0,-3.72,0), tower=kit.group(city); tower.scale.setScalar(SIZE);
  const skin={ value:9 }, bones={ value:9 }, stoneSkin=upto(skin,'gevel'), glass=upto(skin,'gevel',{ roughness:.4 });
  kit.mesh(tower,shapes.walls,stoneSkin); const dark=kit.mesh(tower,shapes.dark,glass), glowing=upto(skin,'gevel',{ emissive:'#ffcf73',emissiveIntensity:0 }), lit=kit.mesh(tower,shapes.lit,glowing);
  kit.mesh(tower,shapes.frame,upto(bones,'staal',{ side:THREE.DoubleSide }));
  const top=kit.mesh(tower,shapes.crown,matte());
  const site=kit.group(tower), deck=kit.box(site,'#8d6a52',0,0,0,1,.03,1), plain=matte();
  const cranes=[[-.3,.16],[.32,-.2]].map(([x,z])=>{ const g=kit.group(site,x,0,z); kit.mesh(g,shapes.crane,plain); const load=kit.group(g,.86,.98,0); kit.rod(load,'#e9edf5',[0,0,0],[0,-.42,0],.006); kit.box(load,'#d4562f',0,-.44,0,.05,.045,.46); return { g,x,z,load }; });
  blot(city,3.1,2.3,'#070f3f',.65,.01);
  kit.batch(city,shapes.block,plain,54).update(54,(o,i)=>{
    const a=i*2.399963, r=2.35+.37*Math.sqrt(i), x=Math.sin(a)*r*1.12, z=Math.cos(a)*r*.92;
    o.position.set(x,0,z); o.scale.set(.52+.2*rnd(i),(.35+.95*rnd(i+8))*(z>1?.42:1),.5+.2*rnd(i+3)); return ['#ffffff','#d5dcff','#b9c6f6'][i%3];
  });
  const days=board(), sign=kit.group(city,-.95,0,2.72); sign.rotation.y=.3;
  for (const x of [-.72,.72]) kit.box(sign,'#5a4a3a',x,.55,-.05,.09,1.1,.09);
  kit.box(sign,'#8d3a20',0,1.25,-.03,1.94,1.24,.07); const face=new THREE.Mesh(new THREE.PlaneGeometry(1.84,1.15),new THREE.MeshBasicMaterial({ map:days.map,toneMapped:false })); face.position.set(0,1.25,.012); sign.add(face);
  let want=ROOF, now=ROOF, done=1, whole=true, first=true;
  return {
    height:8.5,width:6.4,dir:[3.4,1.75,10],look:[0,0,0],halo:'#9aa8ff',
    // Zonder getal en bij het antwoord staat het gebouw er helemaal. Daartussen blijft het altijd in aanbouw.
    set(n,real) { days.show(n); whole=!n||real; want=whole?ROOF:.32+4.55*n/(n+300); if (!whole&&done>.99&&now>=ROOF-.01) now=want; },
    update(t,dt) {
      const k=first?1:glide(dt,4); first=false;
      now+=(want-now)*k; done+=((whole&&now>ROOF-.12?1:0)-done)*(whole?k:1);
      const [w,,d]=tier(now-.06), high=Math.round(now/FLOOR)*FLOOR, closed=done>.02;
      bones.value=closed?-1:high+.012; skin.value=closed?9:Math.max(.02,high-(.34+.1*high));
      dark.visible=!closed; lit.visible=closed; glowing.emissiveIntensity=.35*done; stoneSkin.emissive.set('#8fa0ff'); stoneSkin.emissiveIntensity=.05*done;
      top.visible=closed; top.scale.setScalar(Math.max(.01,done)); top.position.y=5.17*(1-done);
      site.visible=!closed; site.position.y=high; deck.scale.set(w-.02,1,d-.02);
      cranes.forEach(({ g,x,z,load },i)=>{ g.position.set(x*w*.8,.015,z*d*1.1); g.rotation.y=(i?.35:2.7)+.45*Math.sin(t*.35+i*2); load.rotation.set(.05*Math.sin(t*1.1+i),t?.4*Math.sin(t*.5+i):0,.04*Math.sin(t*1.3+i)); g.scale.setScalar(.78+.2*Math.min(1,w/1.4)); });
      city.rotation.y=.03*Math.sin(t*.25);
    },
  };
}
