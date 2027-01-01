/* De smiley op de tekentafel van een ontwerper, een avond in de jaren zestig. Hoeveel minuten er ook gegokt worden, zo ver is hij gekomen:
   van een druipende kring tot een schilderij in een gouden lijst en een marmeren borstbeeld. Wie nog gekker gokt, komt buiten: in de berg en in de maan. */
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { Clay, join, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { glowTexture } from '../models.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { grit, lens, shadows } from './optics.js';
import { W, H, easel, studies } from './smileys.js';
import { colossus } from './colossus.js';

// Eén eenheid is een decimeter; het tafelblad ligt op y = 0.
const PH=4.25, PW=PH*W/H, MID=3.0, LEAN=.42, WALL=-6.6, OUT=4.82, mix=(a,b,k)=>a+(b-a)*k, col=c=>new THREE.Color(c);
const picture=(w,h,draw,srgb=true)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); if (srgb) t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; };

/* ---------- hout en uitzicht ---------- */
const walnut=(rows,tones,gap)=>picture(1024,512,(x,w,h)=>{ const s=h/rows; for (let j=0; j<rows; j++) { x.fillStyle=tones[j%tones.length]; x.fillRect(0,j*s,w,s); x.save(); x.beginPath(); x.rect(0,j*s,w,s); x.clip();
  for (let i=0; i<70; i++) { const y=j*s+rnd(i*7+j)*s, k=rnd(i+j*9)*w, a=5+16*rnd(i*3+j); x.strokeStyle=`rgba(${rnd(i)<.7?'26,10,6':'190,120,70'},${.06+.13*rnd(i+j)})`; x.lineWidth=.7+2*rnd(i*3); x.beginPath(); x.moveTo(-10,y); x.bezierCurveTo(k*.6,y+a,k,y-a,w+10,y+a*.4); x.stroke(); }
  x.restore(); if (gap) { x.fillStyle='rgba(16,6,4,.6)'; x.fillRect(0,j*s,w,gap); } } });
const dusk=()=>picture(512,560,(x,w,h)=>{ const g=x.createLinearGradient(0,0,0,h); for (const [q,c] of [[0,'#17265c'],[.34,'#374a92'],[.6,'#8a6aa6'],[.78,'#e08a86'],[1,'#ffc08a']]) g.addColorStop(q,c); x.fillStyle=g; x.fillRect(0,0,w,h);
  for (const [base,c,n,s] of [[400,'#5a4a86',9,1],[440,'#3a3468',7,2],[490,'#211f48',5,3]]) for (let i=0; i<n; i++) { const X=i/n*w-8, B=w/n+4, y=base-150*rnd(i*s*3+s)**1.6; x.fillStyle=c; x.fillRect(X,y,B,h-y); if (rnd(i+s)<.4) x.fillRect(X+B*.42,y-34,4,36); for (let r=0; r<13; r++) for (let q=0; q<5; q++) if (rnd(i*91+r*7+q*3+s*11)<.36) { x.fillStyle=rnd(r+q+i)<.75?'#ffd68a':'#ffeec4'; x.fillRect(X+B*(.12+q*.17),y+12+r*17,4+s*1.6,6+s*1.5); } } });

/* ---------- spullen ---------- */
const decor=()=>bake((g,{ box,rod,disc,ball,group,lathe })=>{
  // Raam met lamellen, een lage kast met boeken en een radio.
  const wx=7.5, wy=6.1, ww=6.2, wh=6.6; for (const s of [-1,1]) { box(g,'#d8b48a',wx+s*(ww/2+.17),wy,WALL+.2,.36,wh+.7,.5); box(g,'#d8b48a',wx,wy+s*(wh/2+.17),WALL+.2,ww+.7,.36,.5); } box(g,'#e4c298',wx,wy-wh/2-.4,WALL+.45,ww+1.1,.2,1.0); box(g,'#b98f66',wx+.7,wy,WALL+.12,.16,wh,.2);
  for (let i=0; i<13; i++) box(g,'#f0ddc0',wx,wy+wh/2-.18-i*.21,WALL+.52,ww-.1,.03,.27).rotation.x=.62; box(g,'#e6cfae',wx,wy+wh/2-.10,WALL+.52,ww,.2,.34); box(g,'#e6cfae',wx,wy+wh/2-2.95,WALL+.52,ww-.05,.09,.3); for (const s of [-1,1]) rod(g,'#cdb797',[wx+s*2.2,wy+wh/2,WALL+.68],[wx+s*2.2,wy+wh/2-2.95,WALL+.68],.014);
  const y0=5.9; box(g,'#7a4527',-8.6,y0,WALL+.75,5.6,.2,1.5); for (const q of [-10.6,-6.6]) box(g,'#4a2a1c',q,y0-.32,WALL+.5,.1,.5,.9);
  let x=-11.1; for (let i=0; i<15; i++) { const w=.2+.22*rnd(i+3), h=1.35+.75*rnd(i*3+1); const b=box(g,['#c9552f','#e6b04a','#2f5b66','#efe0c2','#7b2f36','#4c7350','#d98a4a'][Math.floor(rnd(i*5+2)*7)],x+w/2,y0+.1+h/2,WALL+.75+.1*rnd(i),w*.94,h,1.05); if (i===11) { b.rotation.z=-.14; x+=.16; } x+=w; }
  const r=group(g,-6.75,y0+.1,WALL+.85); box(r,'#c65d38',0,.5,0,1.5,1.0,.55,.12); box(r,'#f0dcb4',0,.5,.28,1.34,.84,.05,.02); for (let i=0; i<9; i++) box(r,'#8c5b3c',-.52+i*.09,.5,.31,.035,.62,.02); shine(disc(r,'#e8c070',.4,.56,.32,.22,.05),.8).rotation.x=Math.PI/2; rod(r,'#d8d0c0',[.6,1,0],[1.1,2.05,-.1],.014);
});
const plank=()=>bake((g,{ box })=>{
  // De schuine tekenplank op zijn poten, met een gootje en papiertape.
  const b=g; box(b,'#d3a56a',0,2.95,-.11,7.3,5.9,.2,.05); box(b,'#a87443',0,.02,.10,7.42,.16,.52,.04); box(b,'#a87443',0,.13,.34,7.42,.16,.06,.02); for (const s of [-1,1]) box(b,'#b98350',s*3.62,2.95,-.10,.12,5.92,.24,.03)
});
const props=()=>bake((g,{ box,rod,disc,ball,group,lathe,curve })=>{
  for (const s of [-1,1]) { rod(g,'#8a5a34',[s*2.9,4.7,-1.95],[s*2.9,.05,-3.6],.11); } rod(g,'#8a5a34',[-2.9,.7,-3.3],[2.9,.7,-3.3],.08); box(g,'#8a5a34',0,.13,.45,6.6,.26,.5,.04);
  // Blik gele verf, met een rand vol druipers. De kwast ligt er vol verf overheen.
  const p=group(g,3.75,0,2.15); shine(lathe(p,'#cfd3cf',[[0,.01],[.60,.01],[.62,.04],[.60,.08],[.60,1.02],[.635,1.05],[.635,1.10],[.585,1.10],[.575,.95],[.575,.80],[0,.80]],40),.75); lathe(p,'#2f6470',[[.606,.16],[.606,.92]],40); lathe(p,'#f2e3c0',[[.610,.34],[.610,.74]],40); shine(disc(p,'#ffc81a',0,.86,0,.574,.03,.574,40),1);
  for (let i=0; i<9; i++) { const a=-1.5+i*.36+.2*rnd(i), l=.16+.62*rnd(i*3), s=Math.sin(a), c=Math.cos(a); shine(ball(p,'#ffc81a',s*.62,1.08,c*.62,.075,.06,.075),1); shine(rod(p,'#ffc81a',[s*.628,1.08,c*.628],[s*.622,1.08-l,c*.622],.036),1); shine(ball(p,'#ffc81a',s*.628,1.07-l,c*.628,.052,.075,.045),1); }
  // De volle kwast, dwars over het blik; er hangt een druppel aan.
  const q0=V(2.42,1.05,2.80), q1=V(5.0,1.27,1.56), on=q=>q0.clone().lerp(q1,q).toArray(), hairs=(c,q,l,r,y=0)=>{ const m=ball(g,c,...on(q),r,l,r); m.position.y+=y; m.quaternion.setFromUnitVectors(V(0,1,0),q1.clone().sub(q0).normalize()); return m; }; shine(rod(g,'#a5342a',on(.36),on(.70),.066),.7); shine(rod(g,'#a5342a',on(.70),on(1),.046),.7); shine(ball(g,'#a5342a',...on(1),.05),.7); shine(rod(g,'#dcd8cc',on(.20),on(.37),.092),.9); hairs('#3a2a20',.17,.20,.105); shine(hairs('#ffc81a',.075,.31,.135),1); shine(hairs('#ffc81a',.0,.20,.085),1); shine(ball(g,'#ffc81a',2.44,.90,2.78,.055,.085,.055),1);
  shine(disc(g,'#f9be12',2.55,.012,2.62,.30,.02,.27,26),1); shine(disc(g,'#f9be12',2.98,.012,2.72,.08,.018,.07,16),1);
  // Pot met kwasten en een fles inkt.
  const j=group(g,-4.25,0,1.75); shine(lathe(j,'#e9dcc4',[[0,.01],[.46,.01],[.52,.06],[.54,.9],[.50,1.12],[.55,1.2],[.50,1.21],[.45,1.12],[.45,.3],[0,.3]],36),.55); lathe(j,'#3c6e78',[[.543,.42],[.548,.66]],36);
  [[-.25,.1,2.5,.05,'#b5452f','#3a2a22'],[.12,-.2,2.9,.06,'#d9a24e','#c9b48c'],[.28,.12,2.3,.045,'#2f5b66','#3a2a22'],[-.05,.26,2.65,.055,'#7a4527','#d8c8a4'],[-.3,-.18,2.95,.04,'#e6d8b8','#2a201e']].forEach(([a,b,h,r,c,tip])=>{ const at=q=>[a*(.5+q*1.1),.35+h*q,b*(.5+q*1.1)]; rod(j,c,at(0),at(.76),r); shine(rod(j,'#d9d4c4',at(.76),at(.88),r*1.25),.8); const m=ball(j,tip,...at(.95),r*1.5,h*.085,r*1.5); m.rotation.set(b*.5,0,-a*.5); });
  const k=group(g,-2.75,0,2.45); shine(box(k,'#16131c',0,.27,0,.62,.52,.62,.12),.95); shine(disc(k,'#16131c',0,.60,0,.17,.16,.17,20),.9); disc(k,'#c9552f',0,.74,0,.21,.2,.2,20); box(k,'#f0e2c2',0,.27,.315,.42,.26,.012);
  // Tubes en een potlood.
  for (const [x,z,a,c] of [[1.55,3.05,.5,'#d94a2e'],[.75,3.35,-.35,'#2f6fae']]) { const u=group(g,x,.13,z); u.rotation.y=a; const n=[]; for (let i=0; i<=8; i++) { const q=i/8; n.push(Array.from({ length:16 },(_,s)=>{ const v=s/16*tau; return [mix(-.62,.34,q),Math.sin(v)*mix(.02,.125,smooth(0,.8,q)),Math.cos(v)*mix(.17,.125,q)]; })); } for (let i=0; i<8; i++) { const q=(i+.5)/8, m=disc(u,i>1&&i<6?c:'#d5d6d2',mix(-.62,.34,q),0,0,mix(.165,.125,q),.125,mix(.165,.125,q),18); m.rotation.z=Math.PI/2; m.scale.x=mix(.18,1,smooth(0,.8,q)); shine(m,.7); } const cap=disc(u,'#2a2422',.46,0,0,.075,.2,.06,14); cap.rotation.z=-Math.PI/2; }
  const e=group(g,-.95,.05,3.25); e.rotation.y=.24; rod(e,'#e3a52c',[-.9,0,0],[.75,0,0],.048); shine(rod(e,'#c9c4b4',[-.98,0,0],[-.88,0,0],.052),.8); ball(e,'#d9705c',-1.03,0,0,.06,.05,.05); const tip=disc(e,'#e8caa0',.84,0,0,.048,.2,.008,10); tip.rotation.z=-Math.PI/2;
});
const lampShape=()=>{ const head=V(-3.55,6.15,1.55), aim=V(0,2.75,-.8).sub(head).normalize(); return { head,aim,geo:bake((g,{ rod,disc,ball,group,lathe })=>{ const C='#b8402a', B='#d9b36a';
  shine(lathe(g,C,[[0,0],[.82,0],[.86,.05],[.80,.16],[.24,.26],[.12,.4],[0,.4]],40),.7).position.set(-6.1,0,-1.3); const a=[-6.1,.35,-1.3], b=[-7.0,3.7,-1.6], c=[-4.1,6.55,1.2]; for (const s of [-.1,.1]) { shine(rod(g,B,[a[0]+s,a[1],a[2]],[b[0]+s,b[1],b[2]],.045),.8); shine(rod(g,B,[b[0]+s*.7,b[1],b[2]-s],[c[0]+s*.7,c[1],c[2]-s],.045),.8); } for (const p of [b,c]) shine(ball(g,C,...p,.2),.7);
  const h=group(g,head.x,head.y,head.z); h.quaternion.setFromUnitVectors(V(0,-1,0),aim); shine(lathe(h,C,[[.16,.72],[.30,.70],[.34,.52],[.44,.40],[.78,.02],[.92,-.34]],44),.75); lathe(h,'#ffe9c0',[[.90,-.33],[.76,.02],[.42,.38],[0,.5]],44); shine(lathe(h,B,[[.93,-.33],[.945,-.36],[.90,-.37]],44),.8); }) }; };
const mug=()=>bake((g,{ lathe,disc,curve })=>{ shine(lathe(g,'#efe6d4',[[0,.02],[.40,.02],[.62,.08],[.64,.11],[.38,.07],[0,.06]],36),.6); shine(lathe(g,'#efe6d4',[[0,.08],[.24,.08],[.30,.12],[.37,.34],[.385,.58],[.355,.58],[.34,.36],[.27,.15],[0,.14]],36),.6); shine(lathe(g,'#c65d38',[[.388,.46],[.392,.53]],36),.6); shine(disc(g,'#2e1810',0,.42,0,.345,.02,.345,30),.7); shine(curve(g,'#efe6d4',[[.36,.50,0],[.53,.50,0],[.55,.34,0],[.36,.24,0]],.035),.6); });
const tack=()=>bake((g,{ disc,ball })=>{ shine(ball(g,'#d83a2a',0,0,.05,.085,.085,.045),.9); disc(g,'#d83a2a',0,0,.03,.06,.06,.05,14).rotation.x=Math.PI/2; });
// Een prop papier met scherpe vouwen, hier en daar een stukje mislukte smiley.
function wad(seed) {
  const g=new THREE.IcosahedronGeometry(1,6), P=g.attributes.position, v=V(), cuts=Array.from({ length:38 },(_,i)=>{ const h=1-2*(i+.5)/38, a=i*2.39996+seed, q=Math.sqrt(1-h*h); return [V(Math.sin(a)*q+.5*(rnd(i+seed*40)-.5),h+.5*(rnd(i+seed*50)-.5),Math.cos(a)*q+.5*(rnd(i+seed*60)-.5)).normalize(),.70+.30*rnd(i+seed*70)]; }), c=[], white=col('#fdf6e8'), dim=col('#c9b9a4'), yellow=col('#ffcf2a'), ink=col('#2a201e');
  for (let i=0; i<P.count; i++) { v.fromBufferAttribute(P,i).normalize(); let r=2, next=2; for (const [n,d] of cuts) { const k=v.dot(n); if (k>.15) { const q=d/k; if (q<r) { next=r; r=q; } else if (q<next) next=q; } } const edge=smooth(.10,0,next-r); r=Math.min(r,1.12)+.05*edge+.05*(noise(v.x*5+seed*9+9,v.y*5+9,v.z*5+9)-.5); const q=noise(v.x*1.3+seed*11,v.y*1.3+4,v.z*1.3+7), t=dim.clone().lerp(white,.35+.65*edge); if (q>.58) t.lerp(yellow,.8); else if (q>.555) t.lerp(ink,.7); c.push(t.r,t.g,t.b); v.multiplyScalar(r); P.setXYZ(i,v.x,v.y,v.z); }
  g.computeVertexNormals(); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g;
}
/* Gouden lijst: één profiel rond de rechthoek, met een blad om de zoveel centimeter. out groeit mee met de dikte. */
function moulding(w,h) {
  const PROFILE=[[0,.02],[.03,.10],[.08,.12],[.12,.07],[.20,.09],[.34,.22],[.46,.33],[.54,.35],[.60,.30],[.64,.31],[.72,.40],[.82,.42],[.90,.36],[.94,.20],[.96,0]], base=[], push=[], idx=[], uv=[], M=PROFILE.length, side=(n,at,dir,out,len)=>{ const N=Math.round(len*56); for (let i=0; i<=N; i++) { const q=i/N*2-1, first=base.length/3; PROFILE.forEach(([o,z],k)=>{ const s=q*len/2, end=1-smooth(.78,1,Math.abs(q))*.0, leaf=k>3&&k<9?.075*(Math.abs(Math.sin(s*8.5+(k-6)*.22))**.6-.6)*Math.sin((k-3)/6*Math.PI)*end:k>=10&&k<13?.022*Math.sin(s*34):k<3?.020*Math.sin(s*46):0; base.push(at[0]+dir[0]*s,at[1]+dir[1]*s,0); push.push(out[0]*(o+leaf*.3)+dir[0]*q*o,out[1]*(o+leaf*.3)+dir[1]*q*o,z+leaf); uv.push(k/(M-1),s); }); if (i<N) for (let k=0; k<M-1; k++) idx.push(first+k,first+k+1,first+k+M,first+k+1,first+k+M+1,first+k+M); } };
  side(0,[0,h/2],[1,0],[0,1],w); side(1,[w/2,0],[0,-1],[1,0],h); side(2,[0,-h/2],[-1,0],[0,-1],w); side(3,[-w/2,0],[0,1],[-1,0],h);
  const g=new THREE.BufferGeometry(), pos=new Float32Array(base.length), c=[]; for (let i=0; i<push.length; i+=3) { const k=clamp(.25+push[i+2]*2.0+.35*(noise(base[i]*9+push[i]*9,base[i+1]*9+push[i+1]*9,3)-.5)), t=col('#6e3f10').lerp(col('#e9ae3c'),k).lerp(col('#fff0b0'),smooth(.75,1.15,k)*.5); c.push(t.r,t.g,t.b); }
  g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setIndex(idx); const grow=t=>{ for (let i=0; i<pos.length; i++) pos[i]=base[i]+push[i]*t; g.attributes.position.needsUpdate=true; g.computeVertexNormals(); }; grow(1); return { geo:g,grow };
}
/* Borstbeeld: een bol hoofd met een lauwerkrans op geplooide schouders. Eerst een ruw blok; de beitel werkt van boven naar beneden. */
function bust() {
  const c=new Clay('#ffffff',.10); c.ball([0,2.52,0],[1.0,1.0,.95]).limb([0,.95,-.02],[0,1.75,0],.44,.42,{ k:.22 }).ball([0,.70,-.03],[1.22,.52,.60],{ k:.18 }).ball([.86,.62,-.02],[.42,.42,.44],{ k:.2 }).ball([-.86,.62,-.02],[.42,.42,.44],{ k:.2 });
  // Een toga in plooien van de ene schouder naar de andere heup, en een zoom om de hals.
  for (let i=0; i<6; i++) { const d=i*.135; c.tube([[-.98+d*.55,1.04-d*.9,.24+d*.18],[-.42+d*.5,.98-d*1.0,.52],[.12+d*.35,.80-d*.95,.60],[.62+d*.2,.62-d*.8,.50],[1.06,.52-d*.5,.24]],[.040,.052,.055,.052,.040],{ k:.045 }); } c.tube([[-.36,1.12,.34],[-.12,1.0,.46],[.14,1.0,.46],[.38,1.12,.34]],[.04,.05,.05,.04],{ k:.05 });
  for (const s of [-1,1]) c.ball([s*.32,2.72,.93],[.115,.205,.20],{ cut:true,k:.03 }).paint([s*.32,2.72,.84],[.105,.19,.14],'#8d8078',{ soft:.3 });
  const grin=Array.from({ length:9 },(_,i)=>{ const a=(i/8*2-1)*1.05, x=Math.sin(a)*.66, y=2.52+.10-Math.cos(a)*.66; return [x,y,Math.sqrt(Math.max(0,1-x*x-(y-2.52)**2))*.95]; }); c.tube(grin,[.05,.075,.095,.105,.11,.105,.095,.075,.05],{ cut:true,k:.03 }); for (const p of grin) c.paint([p[0],p[1],p[2]-.05],.085,'#8d8078',{ soft:.4,power:.7 });
  c.add((x,y)=>y-.24,[0,0,0,2],{ cut:true,k:.03 }); 
  const skin=c.build({ cell:.056,box:[-1.4,.14,-1.02,1.4,3.6,1.04],shade:.55 }), L=[[skin,null]];
  L.push([new THREE.CylinderGeometry(.62,.62,.10,40).translate(0,.05,0),'#fff'],[new THREE.CylinderGeometry(.42,.56,.16,40).translate(0,.17,0),'#ffffff']);
  // Lauwerkrans: paren blaadjes die plat op het hoofd liggen en naar voren wijzen.
  for (const s of [-1,1]) for (let i=0; i<13; i++) for (const q of [-1,1]) { const a=s*(.16+i*.225), el=.66-.018*i, n=V(Math.sin(a)*Math.cos(el),Math.sin(el),Math.cos(a)*Math.cos(el)), t=V(-s*Math.cos(a),0,s*Math.sin(a)), up=n.clone().cross(t).multiplyScalar(-s), far=t.clone().multiplyScalar(Math.cos(.62)).addScaledVector(up,q*Math.sin(.62)).addScaledVector(n,.16).normalize(), side=far.clone().cross(n).normalize(), flat=side.clone().cross(far), M=new THREE.Matrix4().makeBasis(side,far,flat); M.setPosition(n.clone().multiply(V(1,1,.95)).multiplyScalar(1.02).addScaledVector(far,.12).add(V(0,2.52,0))); L.push([new THREE.SphereGeometry(1,10,6).scale(.075,.175,.026).applyMatrix4(M),i%2?'#ffffff':'#efe8dc']); }
  const g=join(L); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); const P=g.attributes.position, end=P.array.slice(), rough=new Float32Array(end.length), w=new Float32Array(P.count), mid=V(0,1.86,0), half=V(1.12,1.86,.92), v=V(), b=V();
  for (let i=0; i<P.count; i++) { v.fromBufferAttribute(P,i); b.copy(v).sub(mid); if (b.y<-1.5) b.y=-1.86; const m=Math.max(Math.abs(b.x)/half.x,Math.abs(b.y)/half.y,Math.abs(b.z)/half.z)||1; b.multiplyScalar(1/m); const n=noise(b.x*4+9,b.y*4+9,b.z*4+9); b.multiplyScalar(.93+.10*Math.round(n*4)/4).add(mid); rough.set([b.x,Math.max(0,b.y),b.z],i*3); w[i]=clamp((1-v.y/3.75)*.70+.12*(n-.5)); }
  return { geo:g,carve(k) { for (let i=0; i<w.length; i++) { const q=smooth(w[i],w[i]+.30,k); for (let a=0; a<3; a++) P.array[i*3+a]=mix(rough[i*3+a],end[i*3+a],q); } P.needsUpdate=true; g.computeVertexNormals(); } };
}

// Waar de proppen, de koppen en de studies komen, op volgorde. Alles ligt vrij van de rest.
const WADS=[[-5.2,.36,3.55,.38],[-4.2,.34,3.95,.36],[-6.0,.36,2.7,.38],[-4.75,.33,4.7,.35],[-3.3,.31,4.2,.33],[-5.95,.37,4.2,.39],[-4.9,.92,3.95,.35],[-2.4,.30,4.6,.32],[-6.6,.36,3.45,.38],[-3.75,.33,4.95,.35],[-5.6,.95,3.4,.36],[-5.5,.36,5.0,.38],[-4.1,.90,4.5,.34],[-6.8,.36,4.6,.38],[-5.75,.94,4.55,.36],[-5.05,1.45,4.2,.35],[-6.7,.36,2.1,.37],[-6.35,.95,3.9,.36],[-1.5,.28,4.9,.30],[2.9,.29,5.0,.31],[-5.65,1.5,3.85,.34],[.6,.28,5.2,.30]];
const MUGS=[[5.1,0,3.3,.5],[6.45,0,2.7,2.2],[1.9,0,4.15,-.6],[6.4,0,4.1,1.1],[4.0,0,4.4,-1.4],[7.8,0,3.4,3.0],[7.75,0,1.95,.2]];
const PAGES=[[-3.3,7.35,.03],[-1.1,7.75,-.05],[1.1,7.35,.04],[3.2,7.7,-.03],[-5.0,4.7,-.06],[-2.2,9.75,.05],[-5.4,8.2,-.02],[.2,9.7,-.05],[2.4,9.8,.06],[-4.4,10.3,-.07],[-7.2,3.4,.07],[-7.9,10.4,.04]];
const between=(L,a,b,n)=>clamp((L-a)/(b-a))*n;

let shapes;
export function sketch(root,kit,item) {
  const scene=root.parent, { group,mesh }=kit; shapes??={ decor:decor(),plank:plank(),props:props(),lamp:lampShape(),mug:mug(),tack:tack(),wads:[1,2,3].map(wad) }; const S=shapes;
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight), room=group(root), skin=matte({ roughness:.68 }), see=lens(scene,item,{ near:.3,far:400,room:.95 });
  const lit=(m,cast=true)=>{ m.castShadow=cast; m.receiveShadow=true; return m; };

  /* ---------- de kamer ---------- */
  const spot=new THREE.SpotLight('#ffd09a',20,26,.88,.85,.8), bulb=new THREE.PointLight('#ff9b52',15,17,1.35); spot.position.copy(S.lamp.head).addScaledVector(S.lamp.aim,.25); spot.target.position.set(.5,2.1,-.2); spot.castShadow=true; spot.shadow.mapSize.set(1024,1024); spot.shadow.camera.near=.8; spot.shadow.camera.far=17; spot.shadow.bias=-.0006; spot.shadow.normalBias=.02; spot.shadow.radius=5; bulb.position.copy(S.lamp.head).addScaledVector(S.lamp.aim,.9); room.add(spot,spot.target,bulb);
  const wood=walnut(5,['#6b3b22','#76442a','#633520','#7d4a2c'],2); wood.wrapS=wood.wrapT=THREE.RepeatWrapping; wood.repeat.set(2,1.7); const top=new THREE.MeshStandardMaterial({ map:wood,roughness:.42 }); shadows(top); lit(mesh(room,new THREE.PlaneGeometry(34,26).rotateX(-Math.PI/2),top,0,0,7.6),false);
  const plaster=new THREE.MeshStandardMaterial({ color:'#3d777a',roughness:.95 }); plaster.onBeforeCompile=s=>{ s.uniforms.grit={ value:grit() }; s.vertexShader='varying vec2 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position.xy;'); s.fragmentShader='varying vec2 vAt; uniform sampler2D grit;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=.84+.32*(texture2D(grit,vAt*.045).r*.6+texture2D(grit,vAt*.3).a*.4);'); };
  lit(mesh(room,new THREE.PlaneGeometry(60,60),plaster,0,14,WALL),false); lit(mesh(room,S.decor,skin)); const view=mesh(room,new THREE.PlaneGeometry(6.2,6.6),new THREE.MeshBasicMaterial({ map:dusk() }),7.5,6.1,WALL+.06); view.renderOrder=0;
  lit(mesh(room,S.props,skin)); mesh(room,S.lamp.geo,matte({ roughness:.6,side:THREE.DoubleSide }));
  const glow=glowTexture(), halo=(x,y,z,s,c,o)=>{ const p=new THREE.Sprite(new THREE.SpriteMaterial({ map:glow,color:c,opacity:o,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending })); p.position.set(x,y,z); p.scale.setScalar(s); room.add(p); return p; }; const at=S.lamp.head.clone().addScaledVector(S.lamp.aim,.42); mesh(room,new THREE.SphereGeometry(.30,20,14),new THREE.MeshBasicMaterial({ color:'#fff0cc' }),...at.toArray()); halo(at.x,at.y,at.z,3.4,'#ffb060',.75); halo(at.x,at.y,WALL+1.2,13,'#ff9048',.20); blot(room,3.4,1.5,'#1c0a08',.55,.006).position.z=-.9;

  /* ---------- plank, papier en lijst ---------- */
  const lean=group(room,0,.30,.42); lean.rotation.x=-LEAN; const oak=lit(mesh(lean,S.plank,skin)); oak.position.y=.02; const art=easel(), colour=new THREE.CanvasTexture(art.colour), relief=new THREE.CanvasTexture(art.relief); colour.colorSpace=THREE.SRGBColorSpace; colour.anisotropy=relief.anisotropy=8;
  const paint=new THREE.MeshStandardMaterial({ map:colour,bumpMap:relief,bumpScale:2.2,roughnessMap:relief,roughness:1 }), sheet=group(lean,0,MID,0), paper=lit(mesh(sheet,new THREE.PlaneGeometry(PW,PH,1,1),paint,0,0,.012),false), edge=mesh(sheet,new THREE.BoxGeometry(PW-.01,PH-.01,1),'#d9c8a8'); edge.castShadow=true;
  const tape=group(sheet); for (const [x,y,a] of [[-1,1,.7],[1,1,-.7],[-1,-1,-.75],[1,-1,.75]]) { const t=mesh(tape,new THREE.PlaneGeometry(.78,.26),new THREE.MeshStandardMaterial({ color:'#e8d3a0',roughness:.8,transparent:true,opacity:.82 }),x*(PW/2-.05),y*(PH/2-.05),.02); t.rotation.z=a; }
  const pins=kit.batch(sheet,S.tack,skin,4), rail=moulding(PW-.10,PH-.10), gilt=lit(mesh(sheet,rail.geo,new THREE.MeshPhysicalMaterial({ vertexColors:true,roughness:.36,metalness:.35,side:THREE.DoubleSide,emissive:'#4a2406',emissiveIntensity:.3 })));
  // Druppels die van de natte kring naar beneden lopen.
  const wet=new THREE.MeshPhysicalMaterial({ color:'#ffc714',roughness:.16,clearcoat:.8,clearcoatRoughness:.2 }), drips=[[-.62,-1.03,1.15,.050],[.17,-1.24,.62,.040],[.78,-.93,.84,.045]].map(([x,y,l,r])=>{ const g=group(sheet,x,y+.06,.02), run=mesh(g,new THREE.CylinderGeometry(r*.72,r*.9,1,10).translate(0,-.5,0),wet), drop=mesh(g,new THREE.SphereGeometry(1,16,12),wet); run.castShadow=drop.castShadow=true; return { g,run,drop,l,r }; });

  /* ---------- wat zich ophoopt ---------- */
  const crumple=matte({ roughness:.9,flatShading:true }), heaps=S.wads.map(g=>lit(new THREE.InstancedMesh(g,crumple,12))); for (const m of heaps) { m.count=0; m.frustumCulled=false; room.add(m); } const cups=kit.batch(room,S.mug,skin,MUGS.length); lit(cups.mesh);
  const atlas=picture(1024,614,x=>studies(x,256)), leaves=PAGES.map(([x,y,a],i)=>{ const g=new THREE.PlaneGeometry(1.7,2.04,1,4), uv=g.attributes.uv, P=g.attributes.position; for (let k=0; k<uv.count; k++) { uv.setXY(k,(i%4+uv.getX(k))/4,1-(Math.floor(i/4)%2+1-uv.getY(k))/2); P.setZ(k,.10*Math.max(0,-P.getY(k))**2); } const m=lit(mesh(room,g,i?null:new THREE.MeshStandardMaterial({ map:atlas,roughness:.9,side:THREE.DoubleSide }),x,y,WALL+.06)); m.rotation.z=a; return m; }); leaves.forEach(m=>{ m.material=leaves[0].material; }); const wallPins=kit.batch(room,S.tack,skin,PAGES.length);
  // Gouache-bakjes en een plank met verfkledders horen bij het grotere werk.
  const palette=lit(mesh(room,bake((g,{ mesh:put,ball,disc })=>{ const s=new THREE.Shape(); for (let i=0; i<=40; i++) { const a=i/40*tau, r=1+.10*Math.sin(a*2+.5)-.16*Math.exp(-((a-4.4)**2)*6); s[i?'lineTo':'moveTo'](Math.cos(a)*r*1.15,Math.sin(a)*r*.80); } const h=new THREE.Path(); h.absellipse(-.62,-.18,.17,.13,0,tau); s.holes.push(h); put(g,new THREE.ExtrudeGeometry(s,{ depth:.06,bevelSize:.02,bevelThickness:.02,bevelSegments:2 }).rotateX(-Math.PI/2),'#9a6236'); [['#ffc81a',-.1,.45],['#f08a1c',.32,.42],['#c8402a',.68,.22],['#7a3d18',.80,-.10],['#2d4d44',.62,-.38],['#e9ddc0',.25,-.48],['#5e86a0',-.15,-.46],['#ffe58a',-.55,.36]].forEach(([c,x,z],i)=>{ shine(ball(g,c,x*1.1,.10,-z,.15,.07,.12),1); shine(ball(g,c,x*1.1+.05,.15,-z+.02,.07,.05,.06),1); }); }),skin,.15,.02,2.15)); palette.rotation.y=.2; palette.scale.setScalar(.92);

  /* ---------- het borstbeeld ---------- */
  let stone; const statue=()=>{ if (stone) return stone; const s=bust(), m=new THREE.MeshPhysicalMaterial({ vertexColors:true,color:'#f3ece0',roughness:.42,clearcoat:.25,clearcoatRoughness:.4 }); m.onBeforeCompile=q=>{ q.uniforms.grit={ value:grit() }; q.vertexShader='varying vec3 vAt;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;'); q.fragmentShader='varying vec3 vAt; uniform sampler2D grit;\n'+q.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n { vec2 p=vAt.xy*.16+vAt.z*vec2(.07,.11); float n=texture2D(grit,p+(texture2D(grit,p*2.3).rg-.5)*.10).r, vein=smoothstep(.030,.0,abs(n-.5))*texture2D(grit,p*1.7+.3).g; diffuseColor.rgb*=mix(vec3(1.),vec3(.50,.52,.58),vein); }'); }; const g=group(room,5.75,0,.35); g.rotation.y=-.20; const body=lit(mesh(g,s.geo,m)), chips=lit(mesh(g,bake((h,{ box,rod,ball })=>{ for (let i=0; i<34; i++) { const a=i*2.4, r=1.25+.75*rnd(i), q=.05+.12*rnd(i+4)**2; if (Math.sin(a)<-.35||Math.cos(a)<-.2) continue; box(h,'#efe8da',Math.sin(a)*r,q*.4,Math.cos(a)*r,q*1.6,q,q).rotation.set(rnd(i),a,rnd(i+2)); } }),skin)); return stone={ g,body,chips,carve:s.carve,was:-1 }; };

  const out=colossus(root,kit), o=new THREE.Object3D(); if (item.signs) for (const [i,m] of ['+','−','×'].entries()) kit.sign(room,'#8a5a34',m,-1.2+i*1.2,.16,.72,.2,.05);
  let want=0, L=0, first=true, was=null, idle=true, drawn=-1, key='', wait=0, since=0, light=null;
  const s={ on:0 };
  function pile(L) {
    const n=between(L,1.55,3.25,WADS.length), used=[0,0,0]; WADS.forEach(([x,y,z,r],i)=>{ const k=i%3, b=smooth(0,1,clamp(n-i)); if (!b) return; o.position.set(x,y+.6*(1-b),z); o.rotation.set(rnd(i+1)*6,rnd(i+2)*6,rnd(i+3)*6); o.scale.setScalar(r*b); o.updateMatrix(); heaps[k].setMatrixAt(used[k]++,o.matrix); }); heaps.forEach((m,k)=>{ m.count=used[k]; m.instanceMatrix.needsUpdate=true; });
    const c=between(L,1.75,3.05,MUGS.length); cups.update(Math.ceil(c),(q,i)=>{ const [x,y,z,a]=MUGS[i], b=smooth(0,1,clamp(c-i)); q.position.set(x,y+.5*(1-b),z); q.rotation.y=a; q.scale.setScalar(Math.max(.001,b)*1.05); });
    const p=between(L,1.65,3.15,PAGES.length); leaves.forEach((m,i)=>{ const b=smooth(0,1,clamp(p-i)); m.visible=b>0; m.scale.setScalar(Math.max(.001,b)); }); wallPins.update(Math.ceil(p),(q,i)=>{ const [x,y,a]=PAGES[i]; q.position.set(x-Math.sin(a)*.9,y+Math.cos(a)*.9,WALL+.08); q.scale.setScalar(clamp(p-i)+.001); });
    const t=between(L,1.55,1.88,4), frame=smooth(2.75,3.75,L); pins.update(frame>.12?0:Math.ceil(t),(q,i)=>{ q.position.set((i%2?1:-1)*(PW/2-.17),(i>1?-1:1)*(PH/2-.17),.02); q.scale.setScalar(clamp(t-i)*1.1+.001); }); tape.visible=L<1.9; const pal=smooth(1.9,2.3,L); palette.visible=pal>0; palette.scale.setScalar(.92*pal+.001);
    gilt.visible=frame>0; if (gilt.visible) rail.grow(mix(.12,.86,frame)); const thick=mix(.02,.14,smooth(2.6,3.4,L)); sheet.position.z=thick; edge.scale.z=thick; edge.position.z=-thick/2;
    const b=smooth(3.02,3.22,L); if (b>0) { const q=statue(); q.g.visible=true; q.g.scale.setScalar(b); const k=clamp((L-3.2)/1.15); if (k!==q.was) { q.was=k; q.carve(k*1.02); } q.chips.visible=k>0; } else if (stone) stone.g.visible=false;
  }
  return { width:4,height:4,dir:[0,.2,1],look:[0,2,0],halo:'#ffb060',
    set(n) { const fresh=idle!==!n||Math.abs((n?Math.log10(n):0)-want)>.001; idle=!n; want=n?Math.log10(n):0; if (fresh) since=-1; },
    update(t,dt) {
      if (light===null) { light=scene.children.find(q=>q.isSprite); if (light) light.visible=false; }
      if (since<0) since=t; L+=(want-L)*(first?1:glide(dt,4)); if (Math.abs(want-L)<.0015) L=want; s.on+=((idle?0:1)-s.on)*(first?1:glide(dt,8)); if (s.on<.02) s.on=0; if (s.on>.98) s.on=1; first=false;
      const far=!idle&&L>OUT; if (far!==was) { was=far; room.visible=!far; out.group.visible=far; if (!far) { mood(root,{ sky:.62,skyColor:'#7f8fd0',groundColor:'#6a3a2c',key:.55,keyColor:'#ffcf9a',rim:.75,rimColor:'#6f86e0',from:[4,7,9] }); rim.position.set(7,6,-3); sun.castShadow=false; } }
      see.used=0; if (far) { out.update(L,t,dt,{ hemi,sun,rim },see); return; }
      // Tekenen kost tijd: tijdens het tellen hooguit een paar keer per seconde.
      wait-=dt; const now=(s.on>.5?1:0)+'/'+L.toFixed(3); if (now!==key&&(wait<=0||L===want||!dt)) { key=now; wait=.07; art.draw(L,s.on>.5); colour.needsUpdate=relief.needsUpdate=true; paint.roughness=mix(1,.78,smooth(2.5,3.6,L)); }
      if (L!==drawn||s.on<1) { drawn=L; pile(idle?0:L); }
      const run=s.on>.5?1-smooth(.12,1.6,L):0; for (const [i,d] of drips.entries()) { d.g.visible=run>.02; if (!d.g.visible) continue; const age=t?1-Math.exp(-(t-since)*(.55+.2*i)-.15):1, l=d.l*run*age+.02; d.run.scale.set(1,l,.55); d.drop.position.y=-l; d.drop.scale.set(d.r*1.15*run,d.r*1.75*run,d.r*.9*run); d.g.scale.set(mix(.4,1,run),1,1); }
      const wide=smooth(1.6,2.9,L), big=smooth(3.0,3.3,L), slim=1-.30*smooth(.75,.42,see.wide); // in een smalle strook telt vooral het papier
      see.turn=.17+.018*Math.sin(t*.17); see.tilt=.17+.008*Math.sin(t*.13);
      see.put(mix(-4.3,-5.3,wide)*slim,.0,2.4); see.put(mix(4.5,6.1,Math.max(wide*.6,big))*slim,.0,2.4); see.put(0,-.1,mix(3.2,4.4,wide)); see.put(-3.4*slim,mix(6.75,7.6,wide),1.0); see.put(2.0,mix(5.85,6.2,big),-1.9); if (big) see.put(mix(4.2,6.9,big),3.8*big,.3);
    } };
}
