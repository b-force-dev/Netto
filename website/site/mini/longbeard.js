/* De langste baard. Een oude visser is ingedut bij het vuur en zijn baard is zo lang als de gok in centimeters:
   stoppels, over zijn knieën, over de vloer, de deur uit (fjord.js), door het dorp, over de berg en als een bol wol om de planeet. */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { coat, pelt } from './fur.js';
import { grit, lens, shadows } from './optics.js';
import { bird, fjord } from './fjord.js';
import { refit } from './narrow.js';
import { onHead, beardNear, hairy, knitwear, rocker, sailor, stubbled, tau } from './sailor.js';

// Eén eenheid is een meter. De achterwand staat op z = WALL, de deur op x = DOOR. Zonder gok hangt de baard tot halverwege zijn borst.
const WALL=-1.95, DOOR=2.10, SEAT=[-.58,0,-.42], TURN=.16, IDLE=34, SC=1.1, OUT=3.22, FIRE=-2.32;
const mix=(a,b,k)=>a+(b-a)*k;
const plaatje=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; };
const lit=(c,k)=>new THREE.MeshBasicMaterial({ color:new THREE.Color(c).multiplyScalar(k) });
const co=Math.cos(TURN), si=Math.sin(TURN), seat=p=>V(SEAT[0]+(p.x*co+p.z*si)*SC,p.y*SC,SEAT[2]+(-p.x*si+p.z*co)*SC), at=(x,y,z)=>seat(V(x,y,z));

/* ---------- de weg van de baard door de kamer ---------- */
function path() {
  const Y=[0,1,0], P=[[[0,1.165,.215],[0,.2,1]],[[0,1.08,.235],[0,.15,1]],[[0,.97,.240],[0,.05,1]],[[0,.85,.268],[0,.05,1]],[[0,.760,.300],[0,.6,.8]],[[0,.722,.38],Y],[[0,.708,.47],[0,1,.25]],[[0,.635,.555],[0,.5,1]],[[0,.48,.590],[0,.05,1]],[[0,.28,.605],[0,.05,1]],[[0,.12,.650],[0,.6,1]],[[.01,.056,.78],Y]].map(([p,n])=>[at(...p),V(n[0]*co+n[2]*si,n[1],-n[0]*si+n[2]*co)]);
  for (const [x,z] of [[-.62,.78],[-1.15,.98],[-1.75,.72],[-2.35,.78],[-2.42,1.16],[-1.80,1.34],[-.95,1.22],[-.10,1.30],[.80,1.24],[1.62,1.30],[2.12,1.02],[1.80,.66],[1.12,.78],[.52,.62],[.56,.22],[1.10,.10],[1.75,.18],[2.10,-.25],[2.06,-.95],[2.12,-1.75],[2.10,-2.5],[2.35,-3.4],[1.90,-4.4],[2.45,-5.6],[2.2,-7.0]]) P.push([V(x,z<-1.8?.02:.056,z),V(0,1,0)]);
  const line=new THREE.CatmullRomCurve3(P.map(p=>p[0]),false,'centripetal'), n=P.length-1, out=[]; let s=0, last=null; for (let i=0; i<=n*30; i++) { const t=i/(n*30), p=line.getPoint(t), k=t*n, a=Math.min(n-1,Math.floor(k)); if (last) s+=p.distanceTo(last); last=p; out.push({ s,p,n:P[a][1].clone().lerp(P[a+1][1],k-a).normalize() }); }
  out.forEach((o,i)=>{ const t=out[Math.min(out.length-1,i+1)].p.clone().sub(out[Math.max(0,i-1)].p).normalize(); o.t=t; o.side=t.clone().cross(o.n).normalize(); o.up=o.side.clone().cross(t); });
  const way=s=>{ let a=0, b=out.length-1; if (s>=out[b].s) return out[b]; while (b-a>1) { const m=a+b>>1; out[m].s<s?a=m:b=m; } const k=clamp((s-out[a].s)/(out[b].s-out[a].s||1)), A=out[a], B=out[b]; return { p:A.p.clone().lerp(B.p,k),side:A.side.clone().lerp(B.side,k).normalize(),up:A.up.clone().lerp(B.up,k).normalize(),t:A.t }; };
  return { way,total:out[out.length-1].s };
}

/* ---------- de hut ---------- */
const planks=()=>plaatje(1024,512,(x,W,H)=>{ const rows=6, h=H/rows, T=['#a5703f','#b27c48','#96643a','#bb8853']; for (let j=0; j<rows; j++) { const cut=rnd(j+2)*W; for (const q of [0,1]) { x.fillStyle=T[Math.floor(rnd(j*2+q+5)*4)]; for (const s of [0,-W]) x.fillRect(cut+q*W*.5+s,j*h,W*.5,h); } for (let i=0; i<80; i++) { x.strokeStyle=`rgba(64,30,10,${.05+.13*rnd(i+j)})`; x.lineWidth=.8+1.8*rnd(i*3); const y=j*h+rnd(i*7+j)*h, X=rnd(i+j*9)*W; for (const s of [X,X-W]) { x.beginPath(); x.moveTo(s,y); x.bezierCurveTo(s+90,y+6*(rnd(i)-.5),s+170,y+6*(rnd(i+1)-.5),s+240+200*rnd(i+4),y); x.stroke(); } } x.fillStyle='rgba(28,10,4,.62)'; x.fillRect(0,j*h,W,3); for (const s of [0,-W]) for (const q of [0,.5]) x.fillRect(cut+q*W+s,j*h,3,h); } });
const rag=()=>plaatje(768,512,(x,W,H)=>{ const C=['#a8443c','#e6d3a6','#33606b','#d59b3c','#e6d3a6','#7a3a48','#33606b','#e6d3a6']; let X=0, i=0; while (X<W) { const w=10+22*rnd(i*3+1); x.fillStyle=C[i%8]; x.fillRect(X,0,w,H); X+=w; i++; } for (let j=0; j<H; j+=5) { x.fillStyle=j%10?'#00000020':'#ffffff18'; x.fillRect(0,j,W,2.4); } for (let k=0; k<5000; k++) { x.fillStyle=k%2?'#0000001c':'#ffffff16'; x.fillRect(rnd(k)*W,rnd(k+3)*H,5*rnd(k+7)+2,2); } });
function outside(w,h,low) { return plaatje(w,h,(x)=>{ const g=x.createLinearGradient(0,0,0,h); for (const [q,c] of [[0,'#14255a'],[.45,'#3f5f9c'],[.72,'#9a93bd'],[.86,'#ecc0b0']]) g.addColorStop(q*low,c); g.addColorStop(1,'#e4ebf8'); x.fillStyle=g; x.fillRect(0,0,w,h); for (let i=0; i<70; i++) { x.fillStyle=`rgba(255,250,235,${.3+.7*rnd(i)})`; x.fillRect(rnd(i+3)*w,rnd(i+9)*h*.45,2,2); }
  x.globalCompositeOperation='lighter'; for (let i=0; i<w; i+=2) { const y=h*(.16+.05*Math.sin(i/w*7)+.03*Math.sin(i/w*17+1)), q=h*(.20+.05*Math.sin(i*.09)), a=x.createLinearGradient(0,y,0,y+q); a.addColorStop(0,'rgba(90,60,170,0)'); a.addColorStop(.7,'rgba(50,190,130,.34)'); a.addColorStop(1,'rgba(60,230,160,0)'); x.fillStyle=a; x.fillRect(i,y,2,q); } x.globalCompositeOperation='source-over';
  for (const [base,c,s,k] of [[.74*low,'#8f9cc4',1,90],[.82*low,'#6d7eab',2,64]]) { x.fillStyle=c; x.beginPath(); x.moveTo(0,h); for (let i=0; i<=12; i++) x.lineTo(i/12*w,h*base-(i%2?k:k*.2)*(.6+.6*rnd(i*s+s))*h/512); x.lineTo(w,h); x.fill(); } x.fillStyle='#e4ebf8'; x.beginPath(); x.moveTo(0,h*.90*low); x.quadraticCurveTo(w*.4,h*.82*low,w,h*.91*low); x.lineTo(w,h); x.lineTo(0,h); x.fill();
  for (let i=0; i<6; i++) { const X=w*(.04+.17*i), y=h*(.875+.01*rnd(i))*low, q=w*.062; x.fillStyle=['#9c3f36','#c08a3c','#5f8590'][i%3]; x.fillRect(X,y-q*.7,q,q*.7); x.fillStyle='#f4f7ff'; x.beginPath(); x.moveTo(X-q*.14,y-q*.66); x.lineTo(X+q/2,y-q*1.22); x.lineTo(X+q*1.14,y-q*.66); x.fill(); x.fillStyle='#ffd27a'; x.fillRect(X+q*.2,y-q*.45,q*.2,q*.24); x.fillRect(X+q*.6,y-q*.45,q*.2,q*.24); } }); }
const beams=()=>bake((g,{ box })=>{ for (let i=0; i<4; i++) shine(box(g,'#7d4f2d',-2.6+i*1.72,2.78,1.6,.17,.20,7.2,.02),.1); });
const shell=()=>bake((g,{ box,rod,disc,ball,group })=>{
  const T=['#a87142','#9a6439','#b47c4b','#8f5c34'], S=shine, log=(x0,x1,j)=>{ if (x1-x0<.05) return; S(rod(g,T[(j*3+(x0>0?1:0))%4],[x0,.13+j*.245,WALL-.02],[x1,.13+j*.245,WALL-.02],.135),.08); box(g,'#dcc8a0',(x0+x1)/2,.253+j*.245,WALL+.055,x1-x0,.035,.05); };
  const win=[.30,1.16,1.02,1.86]; for (let j=0; j<12; j++) { const y=.13+j*.245, hole=y>win[2]-.05&&y<win[3]+.05, door=y<2.06; log(-3.6,hole?win[0]-.08:door?DOOR-.56:4,j); if (hole) log(win[1]+.08,door?DOOR-.56:4,j); if (door) log(DOOR+.56,4,j); }
  // Zijwanden, zoldering en balken.
  for (let j=0; j<12; j++) for (const s of [-1,1]) S(rod(g,T[(j+s+1)%4],[s*3.42,.13+j*.245,WALL-.1],[s*3.42,.13+j*.245,1.5],.135),.08); 
  for (const s of [-1,1]) box(g,'#6b4226',DOOR+s*.53,1.02,WALL+.06,.12,2.08,.26,.01); box(g,'#6b4226',DOOR,2.10,WALL+.06,1.18,.13,.26,.01); box(g,'#8d6a48',DOOR,.012,WALL,1.0,.05,.32,.01);
  // De deur staat open tegen de zijmuur aan, met een ijzeren ring.
  { const d=group(g,DOOR+.60,0,WALL+.14); d.rotation.y=-.30; for (let i=0; i<5; i++) S(box(d,i%2?'#2f6d72':'#327479',0,1.03,.10+i*.182,.055,1.98,.176,.006),.2); for (const y of [.42,1.62]) { box(d,'#265a5f',-.04,y,.46,.035,.13,.86,.008); S(box(d,'#3a3a42',-.062,y,.30,.012,.045,.56,.004),.5); } const b=box(d,'#265a5f',-.04,1.02,.46,.030,.12,1.28,.008); b.rotation.x=.90; S(ball(d,'#3a3a42',-.065,1.04,.84,.022),.6); const q=S(new THREE.Mesh(new THREE.TorusGeometry(.045,.009,7,20),new THREE.MeshStandardMaterial({ color:'#3a3a42' })),.6); q.position.set(-.072,.99,.84); q.rotation.y=Math.PI/2; d.add(q); }
  for (const s of [-1,1]) { box(g,'#efe3cb',(win[0]+win[1])/2+s*.47,1.44,WALL+.10,.09,1.02,.12,.01); box(g,'#efe3cb',.73,1.44+s*.465,WALL+.10,1.03,.09,.12,.01); } box(g,'#efe3cb',.73,1.44,WALL+.08,.035,.86,.05); box(g,'#efe3cb',.73,1.54,WALL+.08,.86,.035,.05); S(box(g,'#b98652',.73,.955,WALL+.17,1.18,.045,.26,.01),.2); for (const s of [-1,1]) for (let i=0; i<7; i++) { const c=disc(g,i%2?'#b5473d':'#c4574a',.73+s*(.43+i*.028),1.47,WALL+.175+.014*(i%2),.020,.94,.016,8); c.scale.z=.6; } S(rod(g,'#7d4f2d',[.05,1.95,WALL+.18],[1.41,1.95,WALL+.18],.016),.3);
  // Stenen haard.
  const stones=['#8e8782','#a09890','#7b7470','#b0a69a','#918071'], stone=(x,y,z,w,h,d,i)=>{ const m=box(g,stones[(i*7)%5],x,y,z,w,h,d,.045); m.rotation.z=(rnd(i)-.5)*.05; }; let k=0; for (let j=0; j<12; j++) { const y=.11+j*.215, W=j<6?1.40:mix(1.36,.92,(j-6)/5), n=j<6?5:4; for (let i=0; i<n; i++) { const w=W/n, x=FIRE-W/2+w*(i+.5)+(j%2?.03:-.03); k++; if (j<4&&Math.abs(x-FIRE)<.44) continue; stone(x,y,WALL+.30,w*1.02,.225,.62+.05*rnd(k),k); } }
  box(g,'#1d1412',FIRE,.45,WALL+.12,.94,.90,.04); for (const s of [-1,1]) box(g,'#2a1d19',FIRE+s*.45,.45,WALL+.30,.04,.90,.40); S(box(g,'#6b4226',FIRE,1.40,WALL+.40,1.62,.11,.62,.02),.2); for (let i=0; i<5; i++) stone(FIRE-.64+i*.32,.03,WALL+.82,.33,.10,.40,i+60); for (const [x,y,z,r] of [[-.02,.12,.30,.10],[.05,.12,.42,-.15],[-.02,.21,.36,.24]]) rod(g,'#4a2e1e',[FIRE+x-.24,y-r*.1,WALL+z],[FIRE+x+.24,y+r*.1,WALL+z+.04],.050);
  // Op de schouw: een scheepje, een lantaarn, kannen. Aan de haak een ketel.
  const my=1.455, mz=WALL+.44; const hull=new THREE.Mesh(new THREE.SphereGeometry(1,18,8,0,tau,Math.PI/2,Math.PI/2).scale(.19,.075,.055),new THREE.MeshStandardMaterial({ color:'#a5432f' })); hull.position.set(FIRE-.30,my+.105,mz); g.add(hull); box(g,'#d9b07a',FIRE-.30,my+.105,mz,.35,.012,.085); rod(g,'#6b4226',[FIRE-.30,my+.10,mz],[FIRE-.30,my+.46,mz],.006); const sail=(p,c)=>{ g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q=>new THREE.Vector2(...q))),{ depth:.006,bevelEnabled:false }).translate(FIRE-.30,my,mz),new THREE.MeshStandardMaterial({ color:c }))); }; sail([[.012,.14],[.18,.14],[.012,.42]],'#f3e8cf'); sail([[-.012,.14],[-.16,.14],[-.012,.37]],'#e6d3a6');
  S(disc(g,'#2f6b6e',FIRE+.10,my+.075,mz,.050,.15,.058,20),.6); S(disc(g,'#e6d3a6',FIRE+.24,my+.055,mz,.042,.11,.046,20),.6); box(g,'#33343c',FIRE+.52,my+.012,mz,.15,.024,.15,.005); box(g,lit('#ffc478',2.2),FIRE+.52,my+.11,mz,.085,.15,.085); for (const a of [-1,1]) for (const b of [-1,1]) box(g,'#33343c',FIRE+.52+a*.058,my+.11,mz+b*.058,.013,.18,.013); disc(g,'#33343c',FIRE+.52,my+.225,mz,.10,.07,.03,4).rotation.y=Math.PI/4;
  // Kapstok met een gele oliejas, een zuidwester, een visnet en ski's.
  S(box(g,'#6b4226',1.33,1.92,WALL+.13,.44,.07,.05,.01),.2);
  // Tafeltje met koffie rechts van de stoel, een mand met wol en een ton.
  const tx=.42, tz=-1.18; S(disc(g,'#94602f',tx,.56,tz,.25,.04,.25,30),.3); S(disc(g,'#6b4226',tx,.28,tz,.045,.54,.045,12),.2); disc(g,'#6b4226',tx,.03,tz,.17,.05,.12,20); S(disc(g,'#3f6f80',tx-.06,.66,tz+.02,.070,.17,.052,22),.8); S(disc(g,'#3f6f80',tx-.06,.755,tz+.02,.055,.02,.03,22),.8); S(ball(g,'#24303a',tx-.06,.775,tz+.02,.013),.6); g.add(new THREE.Mesh(wire([[tx-.12,.72,tz+.02],[tx-.18,.71,tz+.02],[tx-.17,.62,tz+.02],[tx-.125,.60,tz+.02]],.008,6,14),new THREE.MeshStandardMaterial({ color:'#24303a' }))); S(rod(g,'#3f6f80',[tx-.01,.65,tz+.03],[tx+.06,.73,tz+.05],.011),.8); S(disc(g,'#efe6d2',tx+.12,.612,tz+.08,.034,.065,.038,20),.6);
  const barrel=(x,z,r,h)=>{ S(disc(g,'#94602f',x,h*.25,z,r*.86,h*.5,r,24),.15); S(disc(g,'#94602f',x,h*.75,z,r,h*.5,r*.86,24),.15); for (const [y,q] of [[.12,.92],[.38,1.0],[.62,1.0],[.88,.92]]) S(disc(g,'#4c4f58',x,h*y,z,r*q+.006,.03,r*q+.006,24),.5); disc(g,'#a87445',x,h+.004,z,r*.8,.01,r*.8,22); }; barrel(-3.02,.02,.24,.62); for (let i=0; i<9; i++) { const f=ball(g,i%2?'#9fb4bd':'#b7c7cc',-3.02+.12*Math.sin(i*2.4)*Math.sqrt(i/9)*1.3,.655+.012*(i%3),.02+.12*Math.cos(i*2.4)*Math.sqrt(i/9),.024,.020,.085); f.rotation.y=i*1.7; f.userData.gloss=.7; }
});
function coats() { // oliejas en zuidwester aan de haak
  const c=new Clay('#e0ac34',.04); c.limb([-.10,1.74,0],[.10,1.74,0],.055,.055).limb([0,1.72,.01],[0,1.18,.03],.105,.165).limb([.15,1.70,0],[.215,1.28,.03],.050,.046,{ both:true }).slab([0,1.45,.13],[.012,.60,.10],.004,{ cut:true,k:.008 }); c.rough((x,y,z)=>.012*(noise(x*16,y*7,z*16)-.5)); const h=new Clay('#e0ac34',.03); h.ball([.0,1.90,.05],[.095,.085,.095]).ball([0,1.865,.03],[.16,.020,.17]);
  return join([[c.build({ cell:.019,box:[-.30,.95,-.10,.30,1.85,.22],shade:.7 }),null,{ gloss:.55 }],[h.build({ cell:.014,box:[-.19,1.81,-.16,.19,2.01,.22],shade:.8 }),null,{ gloss:.55 }]]).translate(1.33,0,WALL+.20);
}
function kitten() { // een opgerolde kat die de baard voor een kussen aanziet
  const c=new Clay('#d98f45',.05), W='#f8efe0'; c.ball([0,.085,0],[.155,.090,.120]).ball([-.08,.10,-.01],[.095,.085,.10]).ball([.115,.085,.055],[.066,.058,.060],{ k:.02 }).limb([.090,.125,.075],[.082,.178,.082],.026,.007,{ k:.012 }).limb([.150,.125,.055],[.163,.175,.052],.026,.007,{ k:.012 }).ball([.125,.066,.105],[.028,.022,.024],{ k:.015,c:W,edge:.01 }).tube([[-.15,.06,.02],[-.14,.045,.11],[-.04,.04,.150],[.06,.04,.150]],[.036,.036,.032,.022],{ k:.02 }).paint([.06,.04,.15],[.045,.04,.04],W,{ soft:.4 });
  for (let i=0; i<6; i++) c.paint([-.14+i*.048,.16,-.01],[.010,.07,.12],'#b56a2c',{ soft:.5,power:.8 }); c.rough((x,y,z)=>(noise(x*45,y*45,z*45)-.5)*.008); return join([[c.build({ cell:.0105,box:[-.21,-.02,-.15,.21,.20,.20],floor:0,shade:.7 })],[wire([[.099,.093,.112],[.107,.087,.116],[.115,.090,.116]],.0025,5,8),'#4a2a1c'],[wire([[.136,.088,.110],[.144,.084,.106],[.151,.088,.101]],.0025,5,8),'#4a2a1c'],[orb(.127,.078,.129,.006,.0045,.004),'#c56a5c']]);
}
const nest=()=>bake((g,{ ball })=>{ for (let i=0; i<34; i++) { const a=i*2.4, r=.062+.012*rnd(i), y=.012+.034*rnd(i+3); g.add(new THREE.Mesh(wire([[Math.sin(a)*r,y,Math.cos(a)*r],[Math.sin(a+.5)*(r+.006),y+.012*rnd(i+6),Math.cos(a+.5)*(r+.006)],[Math.sin(a+1.1)*r,y+.004,Math.cos(a+1.1)*r]],.0042,4,7),new THREE.MeshStandardMaterial({ color:['#8a6238','#a87a48','#6d4a2c'][i%3] }))); } ball(g,'#5d4026',0,.014,0,.060,.016,.060); for (const [x,z] of [[-.024,.012],[.026,.010],[.0,-.024]]) shine(ball(g,'#9cc7cf',x,.034,z,.019,.024,.019),.5); });
const knitting=()=>bake((g,{ rod,ball })=>{ for (const s of [-1,1]) { shine(rod(g,'#c8935a',[s*.02,.02,.02],[s*.17,.27,-.05],.0065),.5); shine(ball(g,'#b5473d',s*.172,.274,-.051,.016),.6); } const c=new THREE.Color('#d59b3c'), q=new THREE.Color('#33606b'); for (let j=0; j<9; j++) g.add(new THREE.Mesh(wire(Array.from({ length:19 },(_,i)=>[-.085+i*.0094,.085-j*.0165+.004*Math.sin(i*2.2),.035+.045*Math.sin(j*.2)+.003*Math.cos(i*2.2)]),.0092,6,40),new THREE.MeshStandardMaterial({ color:(j>>1)%2?c:q }))); });

let made;
export function longBeard(root,kit,item) {
  const scene=root.parent, u={ uReach:{ value:IDLE/100 },uTip:{ value:.2 },uStub:{ value:1 } }, { group,mesh,batch }=kit;
  if (!made) { const { way,total }=path(); made={ way,total,man:sailor(),chair:rocker(),hair:beardNear(way,seat,total),shell:shell(),beams:beams(),coats:coats(),kitten:kitten(),nest:nest(),knitting:knitting(),bird:bird('#7a5a48','#e07a3c'),tit:bird('#5f86a0','#eccb5a') }; }
  const { way }=made, room=group(root), yonder=fjord(root,kit), [hemi,sun,rim]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.radius=4; scene.add(sun.target);
  const skin=matte({ roughness:.76 }); shadows(skin); const put=(g,m=skin,cast=true,p=room)=>{ const o=mesh(p,g,m); o.castShadow=cast; o.receiveShadow=true; return o; }; put(made.shell); put(made.beams,skin,false); put(made.coats);
  const tex=planks(); tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.repeat.set(5,16); mesh(room,new THREE.PlaneGeometry(14,28).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:tex,roughness:.6 }),0,0,WALL+14).receiveShadow=true; mesh(room,new THREE.PlaneGeometry(14,28).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({ map:tex,color:'#d9a873',roughness:.9,emissive:'#8a5a36',emissiveMap:tex,emissiveIntensity:.42 }),0,2.92,WALL+14);
  const rug=mesh(room,new THREE.BoxGeometry(3.5,.014,1.75),new THREE.MeshStandardMaterial({ map:rag(),roughness:1 }),-.35,.008,.55); rug.receiveShadow=true;
  mesh(room,new THREE.PlaneGeometry(.88,.88),new THREE.MeshBasicMaterial({ map:outside(384,384,1.02) }),.73,1.44,WALL+.02); mesh(room,new THREE.PlaneGeometry(9,5.4),new THREE.MeshBasicMaterial({ map:outside(1024,614,.92) }),DOOR+.6,1.75,-9.2); const field=mesh(room,new THREE.PlaneGeometry(5,7.4,24,24).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ color:'#dfe8f8',roughness:.9,emissive:'#8fa6d0',emissiveIntensity:.35 }),DOOR+.3,-.045,-5.7); { const p=field.geometry.attributes.position; for (let i=0; i<p.count; i++) p.setY(i,.10*(noise(p.getX(i)*1.4+5,0,p.getZ(i)*1.4)-.5)*smooth(3.6,2.6,p.getZ(i))); field.geometry.computeVertexNormals(); field.receiveShadow=true; }

  const man=group(room,...SEAT); man.rotation.y=TURN; man.scale.setScalar(SC); put(made.man.sweater,(()=>{ const m=new THREE.MeshStandardMaterial({ map:knitwear(),vertexColors:true,roughness:.95 }); return m; })(),true,man); put(made.man.rest,stubbled(u),true,man); put(made.chair,skin,true,man);
  const [hm,hd]=hairy(u,{ key:'baardbinnen' }), hair=mesh(room,made.hair,hm); hair.customDepthMaterial=hd; hair.castShadow=hair.receiveShadow=true; hair.frustumCulled=false;
  // Wat er in de baard terechtkomt; s is de plek, born vanaf hoeveel meter.
  const on=(g,s,born,size,turn=0,lift=.03,m=skin)=>{ const o=group(room), c=way(s); if (m===skin) put(g,m,true,o); o.position.copy(c.p).addScaledVector(c.up,lift); o.rotation.y=turn; o.userData={ born,size }; return o; };
  const jokes=[on(made.nest,.62,.92,1.7,0,.050),on(made.bird,.62,1.12,1.25,.5,.060),on(made.knitting,2.18,2.70,1.25,.35,.03),on(made.kitten,3.30,3.75,1.25,.25,.035),on(made.tit,7.05,8.2,1.2,-.5,.045),on(made.bird,7.32,8.6,1.2,.3,.045),on(made.bird,11.2,12.4,1.2,-.9,.045)];
  jokes[0].position.x+=.0; jokes[1].position.add(V(.17,-.022,.0));
  const robin=group(man,...onHead(-.045,.189,-.020).toArray()); put(made.tit,skin,true,robin); robin.scale.setScalar(1.15); robin.rotation.y=.5;
  // Vuur en gloed.
  const spot=plaatje(128,128,x=>{ const g=x.createRadialGradient(64,64,0,64,64,64); for (let i=0; i<=8; i++) { const v=Math.round(255*(1-i/8)**2.2); g.addColorStop(i/8,`rgb(${v},${v},${v})`); } x.fillStyle=g; x.fillRect(0,0,128,128); }), warm=mesh(room,new THREE.PlaneGeometry(1.9,1.5),new THREE.MeshBasicMaterial({ map:spot,color:'#7a3212',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false }),FIRE,.42,WALL+.72); warm.renderOrder=4;
  const clock={ value:0 }, flame=mesh(room,new THREE.PlaneGeometry(.80,.74),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ t:clock,g:{ value:grit() } },vertexShader:'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec2 q; uniform float t; uniform sampler2D g; void main(){ vec2 p=vec2(q.x*.42,q.y*.30-t*.16); float a=texture2D(g,p).r*.6+texture2D(g,p*2.1+vec2(.3,-t*.10)).g*.4; float x=(q.x-.5)*2.+(a-.5)*.9*q.y, tall=.92-.55*x*x+.35*(texture2D(g,vec2(q.x*.8+t*.02,t*.05)).g-.5); float f=smoothstep(tall,tall*.2,q.y+(.5-a)*.8)*smoothstep(1.,.62,abs(x))*smoothstep(0.,.06,q.y); vec3 c=mix(vec3(.95,.16,.02),vec3(1.,.52,.10),smoothstep(.2,.75,f)); c=mix(c,vec3(1.,.90,.55),smoothstep(.72,1.,f*(1.25-q.y))); gl_FragColor=vec4(c*f,1.);
      #include <colorspace_fragment>
    }` }),FIRE,.45,WALL+.52); flame.renderOrder=3;
  const fire=new THREE.PointLight('#ff8a3c',7,5.5,1.5), lamp=new THREE.PointLight('#ffc07a',3,4,1.6); fire.position.set(FIRE+.25,.55,WALL+1.0); lamp.position.set(FIRE+.6,1.75,WALL+.75); room.add(fire,lamp);

  const see=lens(scene,item,{ near:.08,far:900,room:.96 }); let frame=()=>{}; refit(scene,see,()=>frame()); let n=0, first=true, was=null; const s={ l:Math.log10(IDLE),far:Math.log10(IDLE) };
  return { width:4,height:4,dir:[0,.2,1],look:[0,1,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n||IDLE)), k=glide(dt,5); s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0015) s.l=lg; const l=s.l, out=l>OUT;
      if (out!==was) { was=out; room.visible=!out; yonder.group.visible=out; if (out) yonder.light(hemi,sun,rim); else { mood(root,{ sky:.85,skyColor:'#c3cbe6',groundColor:'#7d5030',key:1.95,keyColor:'#ffdcb4',rim:1.0,rimColor:'#8fb4ff' }); rim.position.set(3,3,-2.2); sun.position.set(-1.9,4.3,5.2); sun.target.position.set(-.1,.5,-.4); Object.assign(sun.shadow.camera,{ left:-3.4,right:3.4,top:2.7,bottom:-2.5,near:.5,far:13 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias=-.0006; sun.shadow.normalBias=.014; } }
      see.used=0; if (out) { frame=()=>{}; yonder.update(l,t,see); return; }
      const L=10**l/100; u.uReach.value=L; u.uTip.value=mix(.12,.42,smooth(.3,2.5,L)); clock.value=t; fire.intensity=7+.7*Math.sin(t*2.1)+.5*Math.sin(t*3.7+1); warm.material.color.setRGB(.20+.015*Math.sin(t*2.1),.034,.006);
      jokes.forEach((o,i)=>{ const { born,size }=o.userData, g=smooth(born,born*1.12+.05,L); o.visible=g>.01; o.scale.setScalar(size*Math.max(.01,g)); }); robin.rotation.y=.45+.35*Math.sin(t*.45); jokes[1].rotation.y=.6+.3*Math.sin(t*.6); jokes[3].scale.y*=1+.022*Math.sin(t*1.5);
      // Van dichtbij bij stoppels naar de hele kamer als de baard over de vloer gaat.
      frame=()=>{ see.used=0;
      const slim=smooth(1.05,.70,see.wide), near=smooth(1.35,.25,l), wide=smooth(1.9,2.65,l), X0=mix(mix(-1.95,-1.05,near),-2.60,wide), X1=mix(mix(.95,.05,near),2.66,wide), Y0=mix(mix(-.02,1.02,near),-.02,wide), Y1=mix(mix(1.92,1.84,near),2.30,wide), cut=slim*wide, thin=smooth(.56,.24,see.wide);
      const far=smooth(6.4,9.5,L); see.turn=mix(mix(.14,.10,near),.03,wide); see.tilt=mix(mix(mix(.10,.04,near),mix(.20,mix(.13,.085,far),slim),wide),.05,thin); const x0=mix(mix(X0,mix(-2.62,-2.45,far),cut),-1.12,thin), x1=mix(mix(X1,mix(.80,2.35,far),cut),.12,thin); for (const x of [x0,x1]) { see.put(x,Y0,mix(mix(.35,-.25,near),1.22,wide)); see.put(x,Y1,mix(-.3,-1.1,wide)); } }; frame();
    }};
}
