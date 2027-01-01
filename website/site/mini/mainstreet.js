/* Een Amerikaanse winkelstraat rond 1935, laat op de middag, met één man op ware grootte. De gok is zijn lengte in centimeters.
   Alles staat in meters. Niet de wereld maar de camera past zich aan: van een kroonkurk in de goot tot het hele stadje aan zijn schoenen.
   De stoeprand ligt op z = 0, de winkels op z = FRONT, de rijweg loopt tot z = 11. De camera kijkt langs de straat naar -x. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { join } from '../clay.js';
import { V, rnd, clamp } from '../worlds.js';
import { blot } from '../studio.js';
import { mood } from './growth.js';
import { follow, smooth } from './diorama.js';
import { gently } from './flow.js';
import { tau } from './kit.js';
import { evening, SUN } from './evening.js';
import { gentleman, TALL } from './gentleman.js';
import { mutt } from './mutt.js';
import { sedan } from './sedan.js';

const FRONT=-4.2, CURB=.15, BRICK=-1, UP=2, SHOP=3, STONE=4, LEAF=5, LACK=20, POLE=21, YAW=1.36, IDLE=172;
const kind=(m,k)=>shine(m,k);

/* ---------- winkels ---------- */
// x = linkerkant, w = breedte, h = hoogte, n = verdiepingen, tone = steen, wood = pui, cloth = luifel.
const SHOPS=[
  { x:-21,w:6.2,h:11.4,n:2,tone:'#94503b',trim:'#d9c6a4',wood:'#4a2f26',cloth:'#7c2f33',name:'HOTEL',blade:'HOTEL' },
  { x:-14.8,w:6.1,h:7.7,n:1,tone:'#b58a5c',trim:'#e4d6b8',wood:'#2f5a4e',cloth:'#c98b3a',name:'HARDWARE',blade:'TOOLS' },
  { x:-8.7,w:6.3,h:8.5,n:1,tone:'#a3533b',trim:'#e0cfae',wood:'#6d2a26',cloth:'#2f6b57',name:'BARBER SHOP',pole:true },
  { x:-2.4,w:7.6,h:7.9,n:1,tone:'#8b4a3b',trim:'#d6c3a0',wood:'#5b2e25',cloth:'#a8382f',name:'DRUGS & SODA',blade:'DRUGS' },
  { x:5.2,w:7,h:9.1,n:1,tone:'#b27e55',trim:'#ead9b8',wood:'#2d4960',cloth:'#33597a',name:'DRY GOODS' },
  { x:12.2,w:8,h:8.2,n:1,tone:'#9a4d38',trim:'#dccaa6',wood:'#4a2f26',cloth:'#7d6a34',name:'LUNCH' },
  { x:20.2,w:9.6,h:10.8,n:2,tone:'#cdbb98',trim:'#efe5cd',wood:'#3a3230',cloth:null,name:'FIRST BANK' },
  { x:42.5,w:9,h:8,n:1,tone:'#9c553f',trim:'#dccaa6',wood:'#2f5a4e',cloth:'#2f6b57',name:'GROCERY' },
  { x:51.5,w:8,h:7.4,n:1,tone:'#b58a5c',trim:'#e4d6b8',wood:'#5b2e25',cloth:'#a8382f',name:'SHOES' },
  { x:-44,w:10,h:7.2,n:1,tone:'#a8765a',trim:'#e4d6b8',wood:'#2d4960',cloth:'#c98b3a',name:'FEED & SEED' },
];
function shop(g,{ box,disc,rod,plate,group },{ x,w,h,n,tone,trim,wood,cloth,blade },flags) {
  const z=FRONT, mid=x+w/2, base=3.95, brick=(X,Y,Z,W,H,D)=>kind(box(g,tone,X,Y,Z,W,H,D),BRICK), cut=(c,X,Y,Z,W,H,D,r=0)=>kind(box(g,c,X,Y,Z,W,H,D,r),STONE);
  brick(mid,h/2+1.95,z-7.2,w,h-3.9,13.9); brick(mid,1.96,z-7.4,w,3.92,13.4); kind(box(g,'#6d625c',mid,h+.02,z-7.2,w-.5,.06,13.4),STONE);
  // Verdiepingen: metselwerk tussen de ramen ligt voor het glas, zodat de ramen echt diep liggen.
  const step=(h-.9-base)/n, k=Math.max(2,Math.round(w/2.15)), gap=w/k, ww=1.06, wh=Math.min(1.95,step-1.25);
  for (let f=0;f<n;f++) { const y=base+f*step, sill=y+.72, top=sill+wh;
    brick(mid,(y+sill)/2,z-.125,w,sill-y,.25); brick(mid,(top+y+step)/2,z-.125,w,y+step-top,.25);
    for (let i=0;i<=k;i++) { const a=i?x+(i-.5)*gap+ww/2:x, b=i<k?x+(i+.5)*gap-ww/2:x+w; brick((a+b)/2,(sill+top)/2,z-.125,b-a,wh,.25); }
    for (let i=0;i<k;i++) { const X=x+(i+.5)*gap, shut=rnd(i*3+x+f*7); kind(box(g,'#33414f',X,(sill+top)/2,z-.215,ww,wh,.03),UP);
      if (shut>.25) box(g,'#e6d7b4',X,top-wh*(.12+.32*shut),z-.19,ww-.12,wh*(.24+.64*shut),.012);
      for (const s of [-1,1]) box(g,'#f0e6d0',X+s*(ww/2-.04),(sill+top)/2,z-.165,.08,wh,.07); for (const Y of [sill+.04,(sill+top)/2,top-.04]) box(g,'#f0e6d0',X,Y,z-.16,ww,.075,.07); box(g,'#f0e6d0',X,(sill+top)/2,z-.175,.035,wh,.04);
      cut(trim,X,sill-.06,z+.03,ww+.26,.13,.3); cut(trim,X,top+.13,z+.015,ww+.3,.26,.24); cut(trim,X,top+.15,z+.03,.22,.34,.26); } }
  // Kroonlijst met klossen.
  brick(mid,h-.45,z-.12,w,.92,.26); for (const [Y,H,O] of [[h-.86,.12,.08],[h-.3,.16,.22],[h-.14,.18,.36],[h+.02,.14,.42]]) cut(trim,mid,Y,z+O/2-.05,w+(Y>h-.5?.06:0),H,O+.1); for (let i=0,m=Math.round(w/.62);i<=m;i++) cut(trim,x+.16+i*(w-.32)/m,h-.56,z+.1,.15,.42,.22,.02);
  if (n>1&&!cloth) for (let i=0;i<4;i++) cut(trim,x+.8+i*(w-1.6)/3,2.05,z+.12,.62,3.6,.4,.12);
  // Pui: penanten, borstwering, etalage, bovenlicht en een lijst met de naam.
  for (const X of [x+.2,x+w-.2]) { brick(X,1.95,z-.1,.4,3.9,.3); cut(trim,X,.35,z+.02,.46,.42,.34); cut(trim,X,3.72,z+.03,.48,.2,.36); }
  box(g,wood,mid,3.52,z-.02,w-.8,.66,.16); box(g,trim,mid,3.9,z+.04,w-.1,.1,.34); box(g,wood,mid,3.16,z+.0,w-.8,.07,.2);
  const door=x+w*.5, open=.62; kind(box(g,'#ffffff',mid,1.95,z-.3,w-.8,3.2,.03),SHOP); box(g,wood,door,.18,z-.2,1.4,.08,.4);
  for (const [a,b] of [[x+.4,door-open],[door+open,x+w-.4]]) { const m=(a+b)/2, W=b-a; box(g,wood,m,.5,z-.1,W,.72,.3); for (let i=0,q=Math.max(1,Math.round(W/.9));i<q;i++) box(g,'#00000000'.length&&wood,a+(i+.5)*W/q,.5,z+.06,W/q-.16,.42,.04,.015); box(g,trim,m,.89,z-.06,W,.06,.36); box(g,wood,m,2.72,z-.1,W,.08,.2); for (const X of [a+.04,b-.04]) box(g,wood,X,1.9,z-.1,.1,2.5,.2); }
  box(g,wood,door,1.12,z-.24,1.02,.06,.07); for (const s of [-1,1]) box(g,wood,door+s*.47,1.45,z-.24,.12,2.55,.08); box(g,wood,door,.5,z-.24,1.0,.75,.06); box(g,wood,door,2.68,z-.24,1.02,.12,.08); shine(disc(g,'#d9a645',door+.4,1.18,z-.15,.035,.05),1).rotation.x=Math.PI/2;
  // Luifel van gestreept doek, met een schulprand.
  if (cloth) { const W=w-.5, m=Math.round(W/.29), s=W/m, run=1.55, fall=.66, tilt=Math.atan2(fall,run); for (let i=0;i<m;i++) { const c=i%2?'#f2e8d2':cloth, X=x+.25+(i+.5)*s; const p=box(g,c,X,3.05-fall/2,z+.12+run/2,s+.002,.022,Math.hypot(run,fall)); p.rotation.x=tilt; const v=plate(g,c,[[-s/2,0],[s/2,0],[s/2,-.15],[s*.32,-.205],[0,-.225],[-s*.32,-.205],[-s/2,-.15]],.012,0); v.position.set(X,3.05-fall+.005,z+.12+run); }
    for (const X of [x+.3,x+w-.3]) rod(g,'#4c4a4b',[X,2.36,z+1.6],[X,2.36,z+.05],.014); }
  // Uithangbord dwars op de gevel, leesbaar vanuit de straat.
  if (blade) { const X=x+w-.75, tall=blade==='HOTEL', H=tall?3.3:.78, Y=tall?6.6:4.65, W=tall?.74:1.75; box(g,'#2b2523',X,Y,z+.35+W/2,.17,H,W,.03); for (const q of [-1,1]) box(g,trim,X+q*.088,Y,z+.35+W/2,.012,H-.1,W-.1); for (const q of [-1,1]) box(g,tall?'#7c2f33':wood,X+q*.095,Y,z+.35+W/2,.012,H-.2,W-.2); for (const q of [-.4,.4]) rod(g,'#2b2523',[X,Y+q*H,z],[X,Y+q*H,z+.4],.025); flags.push([blade,X+.108,Y,z+.35+W/2,W-.26,H-.3,Math.PI/2,tall]); }
  if (!blade||blade!=='HOTEL') flags.push([SHOPS.find(q=>q.x===x).name,mid,3.52,z+.07,Math.min(w-1.4,5),.5,0]);
}
const pole=V(-3.05,2.05,FRONT+.42);
function row() {
  const flags=[], g=bake((g,k)=>{
    const { box,disc,ball,rod,lathe,plate }=k; for (const s of SHOPS) shop(g,k,s,flags);
    // Stoepen met een hardstenen band, per blok.
    for (const [a,b] of [[-21,30],[42,64],[-97,-33.5]]) { kind(box(g,'#b3aca3',(a+b)/2,CURB/2-.02,FRONT/2-.09,b-a,CURB+.04,-FRONT-.18),STONE); for (let i=0,n=Math.round((b-a)/1.8),s=(b-a)/n;i<n;i++) { kind(box(g,i%3?'#a5a19b':'#999590',a+(i+.5)*s,CURB/2-.05,-.09,s-.012,CURB+.1,.18,.018),STONE); if (Math.abs(a+i*s)<32) for (let j=1;j<3;j++) box(g,'#8f8373',a+i*s,CURB+.001,-.18-j*1.34,1.8,.003,.012); if (a+i*s>-21&&a+i*s<30) box(g,'#8f8373',a+i*s,CURB+.001,FRONT/2-.09,.012,.003,-FRONT-.18); } }
    kind(box(g,'#aca69e',-14,.05,12.2,166,.14,2.2),STONE);
    // Kapperspaal: glazen koker met een draaiende streep, tussen twee koperen kappen.
    const [px,py,pz]=pole.toArray(); kind(disc(g,'#ffffff',px,py,pz,.105,.86,.105,28),POLE); for (const s of [-1,1]) { shine(disc(g,'#d8b46a',px,py+s*.47,pz,.13,.1,.13,28),.9); shine(ball(g,s>0?'#fbf3e0':'#d8b46a',px,py+s*.56,pz,.105,.1,.105),.7); rod(g,'#d8b46a',[px,py+s*.47,pz],[px,py+s*.47,FRONT],.03); }
    // Straatlantaarns van gietijzer.
    for (const [X,Z,turn] of [[-.3,-.5,0],[-17.5,-.55,0],[18,-.55,0]]) { const s=(m,q=.35)=>shine(m,q), c='#26382f'; const l=k.group(g,X,CURB,Z); s(lathe(l,c,[[0,0],[.2,0],[.2,.09],[.165,.13],[.15,.5],[.11,.62],[.115,.68],[.072,.76],[.058,1.6],[.075,1.64],[.058,1.7],[.045,3.15],[.085,3.2],[.05,3.27],[.09,3.4],[.13,3.46],[0,3.47]],24)); for (let i=0;i<8;i++) { const a=i/8*tau; s(box(l,c,Math.sin(a)*.155,.3,Math.cos(a)*.155,.03,.34,.03,.01)); } s(lathe(l,'#fdf1d6',[[.1,3.46],[.17,3.58],[.185,3.7],[.15,3.86],[.09,3.96],[0,3.98]],26),.85); s(lathe(l,c,[[.1,3.95],[.06,4.0],[.02,4.06],[0,4.12]],16)); }
    // Kleine dingen in de goot, voor wie heel klein gokt: een kroonkurk, een cent en een eikel.
    const cap=k.group(g,-.075,.002,.088); cap.rotation.z=.1; for (let i=0;i<21;i++) { const a=i/21*tau; shine(ball(cap,'#b9362d',Math.sin(a)*.0142,.0028,Math.cos(a)*.0142,.0021,.0032,.0021),.6); } shine(disc(cap,'#c93d32',0,.0045,0,.0142,.004,.0125,30),.6); shine(disc(cap,'#f3e6c8',0,.0067,0,.0075,.0004,.0075,24),.5);
    const cent=shine(disc(g,'#b5713c',.012,.0016,.105,.0095,.0015,.0095,40),.75); cent.rotation.z=.05; shine(k.ring(g,'#c98650',.012,.0026,.105,.0089,.0005),.8).rotation.x=Math.PI/2;
    const nut=k.group(g,-.03,.0068,.022); nut.rotation.set(1.35,.7,0); shine(lathe(nut,'#b07a3e',[[0,-.0125],[.0015,-.0118],[.0055,-.006],[.0066,0],[.0062,.004],[0,.005]],20),.6); lathe(nut,'#6b4a2c',[[.0074,.0015],[.0078,.004],[.0055,.0078],[.001,.0092],[.001,.0125],[0,.0125]],20);
  });
  return { geo:g,flags };
}
// Namen in bladgoud op één blad; elk bord krijgt een stukje.
function names(flags) {
  const c=document.createElement('canvas'), H=64; c.width=1024; c.height=H*flags.length*2; const x=c.getContext('2d'), pos=[], nor=[], uv=[], clr=[], idx=[]; let y=0; x.fillStyle='#ffe3a1'; x.textAlign='center'; x.textBaseline='middle';
  for (const [text,X,Y,Z,w,h,turn,down] of flags) {
    let W=1020; const rows=down?[...text]:[text];
    x.font='900 88px Georgia, "Times New Roman", serif'; if (down) { rows.forEach((q,i)=>x.fillText(q,60+i*120,y+66)); } else { W=Math.min(1000,x.measureText(text).width+8); x.fillText(text,W/2,y+66,W); }
    const put=(u0,u1,cx,cy,pw,ph)=>{ const n=pos.length/3; for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { pos.push(X+(turn?0:a*pw/2+cx),Y+b*ph/2+cy,Z+(turn?-a*pw/2-cx:0)); nor.push(turn?1:0,0,turn?0:1); uv.push((a<0?u0:u1)/1024,1-(y+(b<0?124:8))/c.height); clr.push(1,1,1); } idx.push(n,n+1,n+2,n,n+2,n+3); };
    if (down) rows.forEach((q,i)=>{ const s=h/rows.length; put(6+i*120,114+i*120,0,h/2-(i+.5)*s,Math.min(w,s*.95),s*.95); }); else { const s=Math.min(w/W,h/100); put(0,W,0,0,W*s,116*s); }
    y+=128;
  }
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8;
  const g=new THREE.BufferGeometry(); for (const [n,l,s] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',clr,3]]) g.setAttribute(n,new THREE.Float32BufferAttribute(l,s)); g.setIndex(idx); return { g,map };
}

/* ---------- de rest van het stadje ---------- */
const free=(x,z)=>z<13||Math.abs(x)>1.7*z+22;                       // hier komen de schoenen van een reus
const HOMES=[]; for (let i=0;i<150;i++) { const c=i%15, r=Math.floor(i/15), x=(c-7)*17.5+(rnd(i)-.5)*5, z=-30-r*21-(rnd(i+3)-.5)*5; if (Math.abs(x+27)<11||Math.abs(x-36)<11||Math.hypot(x-60,z+75)<13||(z>-34&&x>-24&&x<32)||rnd(i+9)>1.02-r*.045) continue; HOMES.push([x,z,i]); }
const town=()=>bake((g,{ box,plate,rod,disc,lathe,mesh })=>{
  for (const [x,z,i] of HOMES) { const w=7+3*rnd(i+1), d=7.5+3*rnd(i+2), h=3.6+(rnd(i+4)>.5?2.6:0), roof=['#5b4b48','#6f4b3d','#4d565c','#7a5a45'][i%4], c=['#f1e9d8','#e6d5b0','#f4efe4','#cfd8d0','#d9b48f'][i%5];
    box(g,c,x,h/2,z,w,h,d); const p=plate(g,roof,[[-w/2-.45,0],[w/2+.45,0],[0,w*.42]],d+.8,0); p.position.set(x,h,z); plate(g,c,[[-w/2,0],[w/2,0],[0,w*.38]],d+.02,0).position.set(x,h,z); box(g,'#8c5441',x+w*.22,h+w*.36,z-d*.2,.7,1.7,.7);
    for (const y of h>5?[1.6,4.4]:[1.6]) for (const q of [-.28,.28]) { kind(box(g,'#33414f',x+q*w,y,z+d/2,1,1.4,.06),UP); for (const s of [-1,1]) kind(box(g,'#33414f',x+s*w/2,y,z+q*d,.06,1.4,1),UP); } box(g,'#f7f1e4',x,2.55,z+d/2+.9,w*.8,.16,1.9); for (const s of [-1,1]) rod(g,'#f7f1e4',[x+s*w*.36,0,z+d/2+1.7],[x+s*w*.36,2.5,z+d/2+1.7],.08); }
  // Witte houten kerk aan het eind van de straat.
  const X=-112, Z=5.4; box(g,'#f6f0e3',X-9,3.6,Z,20,7.2,10); const nave=plate(g,'#5d5450',[[-5.6,0],[5.6,0],[0,5.2]],20.8,0); nave.rotation.y=Math.PI/2; nave.position.set(X-9,7.2,Z); const gable=plate(g,'#f6f0e3',[[-5,0],[5,0],[0,4.7]],20.1,0); gable.rotation.y=Math.PI/2; gable.position.set(X-9,7.2,Z);
  box(g,'#faf5ea',X+1.6,7,Z,4.4,14,4.4); box(g,'#e9dfcc',X+1.6,14.1,Z,5,.4,5); box(g,'#faf5ea',X+1.6,16,Z,3.5,3.6,3.5); box(g,'#e9dfcc',X+1.6,17.9,Z,4.1,.35,4.1); mesh(g,new THREE.ConeGeometry(2.5,10.5,4).rotateY(Math.PI/4),'#5b5a62',X+1.6,23.3,Z); rod(g,'#d9b35c',[X+1.6,28.4,Z],[X+1.6,30.2,Z],.09); rod(g,'#d9b35c',[X+1.6,29.6,Z-.5],[X+1.6,29.6,Z+.5],.08);
  box(g,'#5b3427',X+3.82,1.7,Z,.08,3.4,2); disc(g,'#3a4a58',X+3.84,9,Z,.85,.08,.85,24).rotation.z=Math.PI/2; for (const s of [-1,1]) box(g,'#53433c',X+3.4,16,Z+s*.55,.1,2.2,.7); for (let i=0;i<4;i++) kind(box(g,'#33414f',X-2.5-i*4.4,3.7,Z+5.02,1.3,3.4,.06),UP);
  // Watertoren op poten.
  const wx=60, wz=-75; for (let i=0;i<4;i++) { const a=i*tau/4+.785; rod(g,'#7d8587',[wx+Math.sin(a)*5,0,wz+Math.cos(a)*5],[wx+Math.sin(a)*3.2,22,wz+Math.cos(a)*3.2],.28); for (const y of [7,14]) { const r=q=>5-1.8*q/22, b=a+tau/4; rod(g,'#7d8587',[wx+Math.sin(a)*r(y),y,wz+Math.cos(a)*r(y)],[wx+Math.sin(b)*r(y),y,wz+Math.cos(b)*r(y)],.14); } } rod(g,'#7d8587',[wx,0,wz],[wx,22,wz],.4); lathe(g,'#c9cfca',[[0,19.6],[2.6,20.6],[4.4,22.6],[4.4,28.6],[4.7,28.7],[0,32]],32).position.set(wx,0,wz);
  // Twee graansilo's bij de akkers.
  for (const [x,z] of [[-150,-95],[-138,-99]]) { lathe(g,'#cfc4b0',[[4.6,0],[4.6,24],[3,26.5],[0,27.3]],24).position.set(x,0,z); } box(g,'#a2452f',-165,5,-88,16,10,24); const barn=plate(g,'#5d5450',[[-8.8,0],[8.8,0],[5.4,5],[0,7.4],[-5.4,5]],25,0); barn.position.set(-165,10,-88);
});
function treeGeo(fine=2) {
  const L=[], ball=(x,y,z,r,c)=>{ const g=new THREE.IcosahedronGeometry(r,fine), P=g.attributes.position, d=V(); for (let i=0;i<P.count;i++) { d.fromBufferAttribute(P,i); const k=1+.16*Math.sin(d.x*5/r+x*9)*Math.sin(d.y*6/r+y*7)*Math.sin(d.z*5/r+z*5)+.05*Math.sin(d.x*14/r)*Math.sin(d.z*13/r+d.y*9/r); P.setXYZ(i,d.x*k+x,d.y*k*.86+y,d.z*k+z); } g.computeVertexNormals(); const N=g.attributes.normal; for (let i=0;i<P.count;i++) { d.fromBufferAttribute(P,i).sub(V(x,y,z)).normalize(); N.setXYZ(i,...V(N.getX(i),N.getY(i),N.getZ(i)).lerp(d,.75).normalize().toArray()); } L.push([g,c,{ gloss:LEAF }]); };
  for (const [x,y,z,r,c] of [[0,5.6,0,2.2,'#7f8f3d'],[1.5,4.6,.6,1.6,'#8d9440'],[-1.5,4.7,-.3,1.7,'#74863a'],[.2,4.4,-1.5,1.5,'#6d8038'],[-.2,4.3,1.5,1.5,'#93963f'],[.4,7,.1,1.3,'#98a048']]) ball(x,y,z,r,c);
  L.push([new THREE.CylinderGeometry(.2,.34,4,9).translate(0,2,0),'#6b5140',{ gloss:STONE }]); return join(L);
}
const TREES=[]; for (let i=0;i<700&&TREES.length<330;i++) { const near=i<330, R=near?170:520, x=(rnd(i*1.7)-.5)*2*R-10, z=near?-22-150*rnd(i*2.3+1):(rnd(i*2.3+1)-.55)*2*R; if (!free(x,z)||(z>-20&&z<14)||Math.abs(x+27)<8||Math.abs(x-36)<8||(z>-26&&x>-24&&x<62)||HOMES.some(h=>Math.hypot(h[0]-x,h[1]-z)<8)||Math.hypot(x+120,z-5)<19||Math.hypot(x-60,z+75)<8||Math.hypot(x+152,z+92)<24) continue; TREES.push([x,z,.75+.6*rnd(i+5),i]); }
for (let i=0;i<14;i++) TREES.push([-56-i*13,17.5,1+.3*rnd(i),i],[56+i*13,17.5,1+.3*rnd(i+50),i]);
for (let i=0;i<8;i++) TREES.push([-70-i*12,-6.5,1+.25*rnd(i+70),i]);

// Eén wolk met een lichte linkerkant en een zachte, gekleurde onderkant.
function puff() {
  const n=192, c=document.createElement('canvas'); c.width=c.height=n; const x=c.getContext('2d'), im=x.createImageData(n,n), B=[]; for (let i=0;i<22;i++) { const a=rnd(i)*tau, r=Math.sqrt(rnd(i+40)); B.push([.5+Math.cos(a)*r*.27,.52+Math.sin(a)*r*.13-(rnd(i+7)>.6?.05:0),.09+.11*rnd(i+20)]); }
  const dens=(u,v)=>{ let d=0; for (const [a,b,r] of B) { const q=((u-a)**2+(v-b)**2)/(r*r); if (q<1) d+=(1-q)**2; } return d; }, warm=[255,243,226], cool=[206,193,206];
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) { const u=i/n, v=j/n, w=.010*(Math.sin(u*31+v*17+2*Math.sin(v*23))+Math.sin(v*47-u*13)+.6*Math.sin(u*83+v*71)), d=dens(u+w,v+w*.7), away=dens(u+w-.055,v+w*.7-.05), k=clamp(.62+(d-away)*.55+(.5-v)*.9), p=4*(j*n+i); for (let q=0;q<3;q++) im.data[p+q]=cool[q]+(warm[q]-cool[q])*k; im.data[p+3]=245*smooth(.0,1.7,d)*smooth(.98,.62,v); }
  x.putImageData(im,0,0); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}

/* ---------- maat en camera ---------- */
// Rond mensenmaat groeit de straat een beetje mee, zodat stoep, hond en auto zijn lengte niet verklappen. Heel klein en heel groot klopt precies; boven tweehonderd meter groeit hij steeds trager door, met alleen nog broekspijpen in beeld.
// De grond is een schijf met steeds wijdere ringen: fijn bij zijn schoenen, grof aan de horizon.
function plain() { const g=new THREE.RingGeometry(0,1,72,40), p=g.attributes.position; for (let i=0;i<p.count;i++) { const x=p.getX(i), y=p.getY(i), r=Math.hypot(x,y); if (r>0) { const k=(Math.exp(r*13.7)-1)/r*.0101; p.setXY(i,x*k,y*k); } } return g.rotateX(-Math.PI/2); }
const drawn=cm=>{ const h=gently(cm/100,1.72); return h<=200?h:200*6**(1-Math.exp(-.62*Math.log10(h/200))); };
// Beeldhoogte in meters bij zijn lengte in meters: het deel dat hij vult groeit vloeiend mee.
const SHOTS=[[.01,.17],[.05,.42],[.2,1.32],[.6,2.55],[1,3.15],[1.72,4.3],[2.6,5.2],[4,6.5],[8,10.4],[30,35.5],[100,116],[200,226],[400,320],[1200,600]].map(p=>p.map(Math.log));
function shot(h) { const x=clamp(Math.log(h),SHOTS[0][0],SHOTS.at(-1)[0]), n=SHOTS.length; let i=0; while (i<n-2&&x>SHOTS[i+1][0]) i++; const [a,b]=[SHOTS[i],SHOTS[i+1]], s=j=>j<1||j>n-2?0:(SHOTS[j+1][1]-SHOTS[j-1][1])/(SHOTS[j+1][0]-SHOTS[j-1][0]), w=b[0]-a[0], t=(x-a[0])/w, u=t*t, v=u*t; return Math.exp((2*v-3*u+1)*a[1]+(v-2*u+t)*(i?s(i):.55)*w+(3*u-2*v)*b[1]+(v-u)*(i<n-2?s(i+1):.35)*w); }

/* De vormen kosten samen een seconde of meer. De videokaart begint alvast met de shaders, op lege vormen;
   intussen wordt de straat stuk voor stuk gebouwd. */
const MAKE={ row,names:()=>names(made.row.flags),man:gentleman,dog:mutt,car:sedan,town,tree:treeGeo,bush:()=>treeGeo(1),puff }, made={};
const blank=()=>{ const g=new THREE.BufferGeometry(); for (const [n,l] of [['position',3],['normal',3],['color',3],['aGloss',1],['uv',2]]) g.setAttribute(n,new THREE.BufferAttribute(new Float32Array(3*l),l)); return g.setIndex([0,1,2]); };
const pause=()=>new Promise(r=>setTimeout(r));
export function giant(root,kit) {
  const { group,mesh }=kit, scene=root.parent, sky=evening(), late=[], empty=blank();
  // Zet een vorm neer zodra hij klaar is.
  const fill=(name,use)=>{ if (made[name]) use(made[name]); else late.push(()=>use(made[name]??=MAKE[name]())); };
  const still=m=>{ m.frustumCulled=false; return m; }; mood(root,{ sky:1.75,key:4.1,rim:.9,skyColor:'#bcd0f2',groundColor:'#c08f68',keyColor:'#ffd6a0',rimColor:'#ffc48c',from:SUN.toArray() }); scene.children.find(o=>o.isLight&&o.position.x===6)?.position.set(-9,3.5,-1.5);
  // Alles is een herhaalde vorm, ook als er maar één van is: dan volstaat één programma op de videokaart.
  const O=new THREE.Object3D(), tint=new THREE.Color(), many=(parent,name,pick=q=>q,n=1)=>{ const m=still(new THREE.InstancedMesh(empty,sky.solid,n)); fill(name,q=>{ m.geometry=pick(q); }); O.position.set(0,0,0); O.rotation.set(0,0,0); O.scale.setScalar(1); O.updateMatrix(); for (let i=0;i<n;i++) { m.setMatrixAt(i,O.matrix); m.setColorAt(i,tint.set('#ffffff')); } parent.add(m); return m; };
  root.add(sky.dome); const ground=still(mesh(root,plain(),sky.earth));
  many(root,'row',q=>q.geo); many(root,'town'); const signs=still(mesh(root,empty,sky.letters(new THREE.Texture()))); fill('names',q=>{ signs.geometry=q.g; signs.material.map=q.map; }); signs.renderOrder=2;
  const trees=many(root,'tree',undefined,TREES.length), bushes=many(root,'bush',undefined,TREES.length), o=O; TREES.forEach(([x,z,s,i],j)=>{ o.position.set(x,-.05,z); o.rotation.y=i*2.1; o.scale.set(s,s*(.9+.25*rnd(i+8)),s); o.updateMatrix(); trees.setMatrixAt(j,o.matrix); trees.setColorAt(j,tint.set(['#ffffff','#f3d79a','#d8e0b4','#ffc987'][i%4])); });
  const cars=many(root,'car',undefined,4); [[-8.6,1.32,Math.PI/2,'#ffffff'],[-18.4,1.3,Math.PI/2,'#ffd9a8'],[12.5,1.3,Math.PI/2,'#e8b0a0'],[-37,9.7,-Math.PI/2,'#cfd6de']].forEach(([x,z,a,c],i)=>{ o.position.set(x,0,z); o.rotation.set(0,a,0); o.scale.setScalar(1); o.updateMatrix(); cars.setMatrixAt(i,o.matrix); cars.setColorAt(i,tint.set(c)); });
  // Alleen wat in beeld staat of er een schaduw in werpt, wordt getekend. Een boom die klein in beeld staat, krijgt minder vlakken.
  const flock=(m,ball)=>({ m,at:m.instanceMatrix.array.slice(),rgb:m.instanceColor.array.slice(),balls:ball }), woods=flock(trees,TREES.map(([x,z,s])=>[x,4*s,z,5*s+16,s])), lot=flock(cars,[[-8.6,1.32],[-18.4,1.3],[12.5,1.3],[-37,9.7]].map(([x,z])=>[x,1,z,7,1]));
  const eyes=new THREE.Frustum(), lens=new THREE.Matrix4(), orb=new THREE.Sphere();
  const cull=({ at,rgb,balls },[near,far],small)=>{ let a=0, b=0; balls.forEach(([x,y,z,R,s],i)=>{ orb.center.set(x,y,z); orb.radius=R; if (!eyes.intersectsSphere(orb)) return; const low=far&&small(x,y,z,s), to=low?far:near, k=low?b++:a++; for (let q=0;q<16;q++) to.instanceMatrix.array[k*16+q]=at[i*16+q]; for (let q=0;q<3;q++) to.instanceColor.array[k*3+q]=rgb[i*3+q]; });
    for (const [m,n] of [[near,a],[far,b]]) if (m) { m.count=n; m.visible=n>0; m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true; } };
  const ink='#2a1a1c', soft=(p,x,y,z,w,d,q)=>{ const m=blot(p,w,d,ink,q,y); m.position.x=x; m.position.z=z; m.renderOrder=3; return m; }, decals=[]; for (const [x,z] of [[-8.6,1.32],[-18.4,1.3],[12.5,1.3]]) decals.push(soft(root,x,.012,z,2.5,1.15,.75)); decals.push(soft(root,-.3,CURB+.006,-.5,.36,.36,.6));
  const dog=group(root,.66,CURB,-.44), head=group(dog,0,.425,.062); many(dog,'dog',q=>q.body); many(head,'dog',q=>q.head); const tail=many(dog,'dog',q=>q.tail); tail.position.set(0,.075,-.205); dog.rotation.y=-.52; decals.push(soft(dog,0,.004,-.02,.2,.24,.7));
  const man=group(root); many(man,'man'); decals.push(soft(man,-.1,.004,0,.17,.24,.75),soft(man,.2,.004,.12,.17,.24,.7));
  const haze=new THREE.Texture(), mist=group(root), P=[]; fill('puff',q=>{ for (const { m } of P) m.material.map=q; }); for (let i=0;i<34;i++) { const front=i%2===0, m=new THREE.Sprite(new THREE.SpriteMaterial({ map:haze,transparent:true,depthWrite:false,rotation:(rnd(i)-.5)*.4 })); m.renderOrder=front?9:4; mist.add(m); P.push({ m,front,x:(rnd(i*3)-.5)*2.5,y:rnd(i*5+1),s:.55+.5*rnd(i+2),pace:.3+.7*rnd(i+6) }); }
  scene.background=null; sky.u.uPole.value.set(pole.x,pole.z);

  const size=follow(6), look=V(), side=V(), way=V(), foot=V(), eye=V(); let first=true, h=IDLE/100, F=4.3, some=0;
  const mood1=(a,b)=>smooth(Math.log(a),Math.log(b),Math.log(h));
  /* De camera staat op ware afstand: het vrije stuk beeld toont F meter hoogte bij de man. Daarna krijgt het toneel zijn eigen camera terug. */
  let busy=false, kept, last='';
  scene.onBeforeRender=(r,s,cam)=>{
    if (busy||!cam.isPerspectiveCamera) return; kept={ near:cam.near,far:cam.far,p:cam.position.clone(),q:cam.quaternion.clone() };
    const v=cam.view?.enabled&&cam.view, tan=Math.tan(cam.fov*Math.PI/360); let high=1, aspect=cam.aspect;
    if (v) { const cx=v.fullWidth/2-v.offsetX, cy=v.fullHeight/2-v.offsetY, w=2*Math.min(cx,v.fullWidth-cx), q=2*Math.min(cy,v.fullHeight-cy); high=q/v.fullHeight; aspect=w/q; }
    const wide=Math.max(1,(.86/aspect)**.7), f=F*wide, d=f/(2*tan*high), giantly=mood1(12,90), yaw=YAW-.62*giantly, pitch=.045+.13*(1-mood1(.02,.6))-.045*mood1(1.2,2.4)*(1-mood1(4,12))+.05*mood1(6,40)+.13*mood1(60,500);
    side.set(Math.cos(yaw),0,-Math.sin(yaw)); look.copy(foot).addScaledVector(side,-f*(.035+.03*smooth(.7,1.2,aspect))); look.y=f*(.405-.02*giantly-.032*smooth(1.25,.95,aspect))-(wide-1)*f*.02; way.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    cam.position.copy(look).addScaledVector(way,d); cam.position.y=Math.max(cam.position.y,.02*f); cam.lookAt(look); cam.near=d*.03; cam.far=14000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    sky.u.uHaze.value.set(d*1.15,165+12*f,.92);
    const key=[...cam.position,...cam.quaternion,f].map(v=>v.toPrecision(5)).join();
    if (key!==last) { last=key; eyes.setFromProjectionMatrix(lens.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)); cull(woods,[trees,bushes],(x,y,z,s)=>s*8/Math.hypot(x-cam.position.x,y-cam.position.y,z-cam.position.z)*d/f<.09); cull(lot,[cars]); }
    busy=true; eye.copy(foot).addScaledVector(side,-f*.1); eye.y=f*.35; sky.shadow(r,scene,eye,f*(h>40?1.25:1.75)+1.5*Math.min(1,f),[sky.dome,ground,mist,signs,...decals]); busy=false;
  };
  scene.onAfterRender=(r,s,cam)=>{ if (busy||!kept||!cam.isPerspectiveCamera) return; cam.near=kept.near; cam.far=kept.far; cam.position.copy(kept.p); cam.quaternion.copy(kept.q); cam.updateProjectionMatrix(); kept=null; };
  return {
    height:7,width:7,dir:[0,0,1],look:[0,0,0],halo:'#000000',
    async warm(r,cam) { if (!late.length) return; const ready=r.compileAsync(scene,cam); for (const make of late.splice(0)) { await pause(); make(); } empty.dispose(); await ready; },
    set(n) { some=n; size.set(drawn(n||IDLE)*100); },
    update(t,dt) {
      if (first) { first=false; const glow=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; scene.background=null; }
      h=size.step(dt)/100; F=shot(h); sky.u.uTime.value=t;
      // Hij staat in de goot en stapt verder de straat op naarmate zijn schoenen groter worden.
      foot.set(0,0,.05+.3*smooth(0,1.2,h)+.14*h+2*smooth(2.4,7,h)); man.position.copy(foot); man.scale.setScalar(h/TALL); man.rotation.set(0,.92-.5*mood1(12,90),.003*Math.sin(t*.7)); 
      const sway=.05*Math.sin(t*.8); dog.visible=h<60; head.rotation.set(clamp(-Math.atan2(h*.93-.55,Math.hypot(foot.z+.45,.66)),-1.02,.62)+.02*Math.sin(t*1.3),sway,.06+.05*Math.sin(t*.55),'YXZ'); tail.rotation.set(-.25,0,.35*Math.sin(t*7)*(.4+.6*Math.max(0,Math.sin(t*.6))));
      // Wolken op de hoogte waar hij uit beeld verdwijnt.
      const up=smooth(Math.log(70),Math.log(260),Math.log(h)), over=smooth(Math.log(190),Math.log(420),Math.log(h)); mist.visible=up>.01; if (mist.visible) { const yaw=YAW-.62*mood1(12,90), f=F*1.15, a=V(Math.cos(yaw),0,-Math.sin(yaw)), b=V(Math.sin(yaw),0,Math.cos(yaw));
        for (const [i,{ m,front,x,y,s,pace }] of P.entries()) { const X=((x+t*.012*pace+1.5)%3)-1.5, near=front?.19*h:-.35*h-f*.3*y; m.position.copy(foot).addScaledVector(a,X*f*.62*(front?.8:1.5)).addScaledVector(b,near); m.position.y=front?f*(.68+.24*y+.16*(1-over)):f*(.62+.42*y); const w=f*s*(front?.62:.72); m.scale.set(w,w*.72,1); m.material.opacity=(front?over:up*.85)*smooth(1.5,1.2,Math.abs(X)); m.visible=m.material.opacity>.01; } }
    },
  };
}
