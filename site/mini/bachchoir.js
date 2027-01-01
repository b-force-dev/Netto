// Bach op de rug gezien, met pruik en dirigeerstok, voor een koor van zijn eigen kinderen. Elk kind van de gok staat er echt.
// Het podium groeit met elke gok mee. Past het niet meer in de kamer, dan zingen ze op het orgel, uit de ramen, op het dak en over het hele plein.
import * as THREE from 'three';
import { V, rnd, clamp, calm } from '../worlds.js';
import { join, orb, wire, noise } from '../clay.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { slow, gently } from '../slow.js';
import { smooth } from './diorama.js';
import { lens, pan, dark, paint } from './viewpoint.js';
import { KINDS, DETAIL, child, speck, looks, isGirl, kidSkin, bachShape, bachFigure } from './choirkids.js';
import { FRONT, DROP, PITCH, GOLD, WINDOWS, PANES, BALCONY, LOFT, parquet, cobbles, view, room, drapes, facade, town, moonlit, petals, organ } from './bachroom.js';

const INDOORS=138, EXACT=1300, SEA=1020, LEVELS=[6,16,46,INDOORS], MOST=[6,16,32,76], STEP=.27, tau=Math.PI*2, TEMPO=3.1;
const mix=(a,b,k)=>a+(b-a)*k;

/* ---------- plekken ----------
   Rijen in een boog om Bach heen. Alle rijen worden bij elke gok opnieuw even vol, zodat geen enkel getal precies past. */
const LOOKS=Array.from({length:EXACT},(_,i)=>looks(i));
function stand(n) {
  const sight=-(.22+.20/Math.sqrt(Math.max(1,n))); // daar staat vader voor: in de voorste rijen blijft die plek vrij, zodat elk kind te zien is
  const skew=.26*(1-clamp((Math.sqrt(Math.max(1,n))-1)/5));
  const R=clamp(Math.round(Math.sqrt(n*.5)),1,8), zb=mix(.55,4.55,(R-1)/7), inner=1.95+.27*(R-1), rows=[], spots=[];
  let sum=0, done=0; for (let r=0;r<R;r++) sum+=inner+r*.58;
  for (let r=0,acc=0;r<R;r++) { const rad=inner+r*.58; acc+=rad; const last=Math.round(n*acc/sum), count=last-done; rows.push({ rad,y:.30+STEP*r,count,half:(count*.50+.34+.60*clamp(1.5-.5*r))/2/rad }); done=last; }
  // Kleintjes vooraan, lange slungels achteraan, binnen de rij door elkaar.
  const order=Array.from({length:n},(_,i)=>i).sort((a,b)=>LOOKS[a].size+.16*LOOKS[a].seed-LOOKS[b].size-.16*LOOKS[b].seed); let k=0;
  for (const { rad,y,count } of rows) { const line=order.slice(k,k+count).sort((a,b)=>rnd(a*7+3)-rnd(b*7+3)); k+=count;
    line.forEach((i,j)=>{ const b=skew+(j-(count-1)/2)*.50/rad, hide=(.30+.15*(1-clamp((n-4)/12)))*clamp(1.5-.5*rows.findIndex(q=>q.y===y))/rad, a=b+(b<sight?-1:1)*hide+.07*(rnd(i*3)-.5)/rad, d=rad+.06*(rnd(i*5)-.5); spots[i]=[Math.sin(a)*d,y,zb-Math.cos(a)*d]; }); }
  return { zb,rows,spots,skew };
}
// Buiten: eerst de stoep, dan balkons en dakrand tussen het plein door.
const OUT=(()=>{
  const steps=[], high=[], square=[], out=[];
  for (let i=0;i<5;i++) for (let k=0;k<12;k++) steps.push([(k-5.5)*.56+(i%2?.14:-.14),-.14*(i+1)+.0,FRONT+.5+PITCH*(i+.55)]);
  for (const [x,y] of BALCONY) for (const s of [-1,0,1]) high.push([x+s*.55,y+.02,FRONT+.84]);
  for (let i=0;i<17;i++) high.push([(i-8)*.86+.2*(rnd(i)-.5),9.34,FRONT+.62]);
  for (let j=0;j<34;j++) for (let i=-32;i<=32;i++) { const x=(i+(j%2)*.5)*.64+.14*(rnd(i*7+j*31)-.5), z=FRONT+3.35+j*.60+.14*(rnd(i*13+j*17)-.5); square.push([x,DROP,z,Math.hypot(x*.80,z-FRONT-2.6)]); }
  square.sort((a,b)=>a[3]-b[3]); steps.sort((a,b)=>Math.hypot(a[0],(a[2]-FRONT)*1.3)-Math.hypot(b[0],(b[2]-FRONT)*1.3)); high.sort((a,b)=>rnd(a[0]*9+a[1])-rnd(b[0]*9+b[1]));
  while (out.length<EXACT-INDOORS) { const i=out.length; out.push(steps.length&&i%4!==3?steps.shift():high.length&&i%4===3?high.shift():square.shift()); }
  return out;
})();
const REACH=[]; { let far=FRONT+2.6; for (const [, ,z] of OUT) REACH.push(far=Math.max(far,z)); }

/* ---------- onderdelen, klaar in hapjes ---------- */
const S={}, piece=(key,make)=>slow(function*(){ S[key]??=make.constructor.name==='GeneratorFunction'?yield* make():make(); });
const HOUSE=[piece('bach',bachShape),piece('boy',()=>speck(false)),piece('girl',()=>speck(true)),
  piece('room',room),piece('drapes',drapes),piece('organ',organ),piece('town',()=>moonlit(town())),piece('facade',()=>moonlit(facade(),true)),piece('crowd',crowd),piece('parquet',parquet),piece('view',view),piece('cobbles',cobbles)];
// De kinderen zelf, van eenvoudig naar fijn. Wie heel snel is, ziet even een eenvoudiger kind; daarna komt het fijne.
const KIDS=[3,2,1,0].map(l=>KINDS.map((_,k)=>piece('kid'+l+k,()=>child(k,l)))), PIECES=[...HOUSE,...KIDS.flat()], ready=l=>KINDS.every((_,k)=>S['kid'+l+k]);
// Kinderen tot aan de horizon: van ver alleen nog hoofden, jassen en blaadjes muziek.
function crowd() {
  return paint(512,512,(c,w)=>{ c.fillStyle='#1d1420'; c.fillRect(0,0,w,w); const n=13, s=w/n, tint=new THREE.Color(), hex=(q,v)=>'#'+tint.set(q).multiplyScalar(v).getHexString();
    for (let j=0;j<=n;j++) for (let i=0;i<=n;i++) { const k=looks(i%n+(j%n)*n), x=(i+(j%2)*.5)*s-s*.25+(rnd(i%n*3+j%n*7)-.5)*13, y=j*s-4+(rnd(i%n*5+j%n)-.5)*11, r=s*.235;
      c.fillStyle=hex(k.coat,.95); c.beginPath(); c.moveTo(x-s*.36,y+s*.98); c.quadraticCurveTo(x-s*.36,y+s*.22,x,y+s*.20); c.quadraticCurveTo(x+s*.36,y+s*.22,x+s*.36,y+s*.98); c.fill();
      c.fillStyle='#e9dcc0'; c.fillRect(x-s*.20,y+s*.46,s*.40,s*.24); c.fillStyle=hex(k.hair,1); c.beginPath(); c.arc(x,y-r*.18,r*1.14,0,7); c.fill(); c.fillStyle=hex(k.skin,1); c.beginPath(); c.ellipse(x,y+r*.12,r*.84,r*.92,0,0,7); c.fill();
      c.fillStyle='#1c1210'; for (const q of [-1,1]) c.fillRect(x+q*r*.36-1,y+r*.02,2.2,3); c.fillStyle='#8a2420'; c.beginPath(); c.ellipse(x,y+r*.55,2.3,2.8,0,0,7); c.fill(); } },{repeat:[17,12]});
}

export function bachChoir(root,kit) {
  for (const p of HOUSE) p();
  const { group,mesh }=kit, scene=root.parent; dark(root); scene.background=new THREE.Color('#0d1a4a'); scene.fog=new THREE.Fog('#1c3070',45,130);
  const skin=matte({roughness:.8}), cast=m=>{ m.castShadow=m.receiveShadow=true; return m; }, O=new THREE.Object3D();
  // Warm kaarslicht van links voor valt op de gezichten en strijkt langs de rug van vader; maanlicht en orgelkaarsen geven randen.
  const hemi=new THREE.HemisphereLight('#98a2e0','#6a3c20',.62), key=new THREE.SpotLight('#ffbf78',110,0,.9,.9,1.5), warm=new THREE.PointLight('#ff9a48',10,10,1.5), moon=new THREE.DirectionalLight('#86a8ff',.9), door=new THREE.SpotLight('#ffa856',0,34,.75,.9,1.4), street=new THREE.DirectionalLight('#b6c4ff',0);
  key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.bias=-.0006; key.shadow.normalBias=.022; key.shadow.radius=5; key.shadow.camera.near=.8; key.shadow.camera.far=18; key.shadow.autoUpdate=false; key.shadow.needsUpdate=true;
  warm.position.set(0,3.2,-2.9); moon.position.set(4,6,-6); door.position.set(0,3.4,4.6); door.target.position.set(0,-.7,14); street.position.set(-7,10,16); scene.add(hemi,key,key.target,warm,moon,door,door.target,street);

  /* ---------- kamer ---------- */
  const inside=group(root), outside=group(root), annex=group(root), flat=new THREE.MeshBasicMaterial({vertexColors:true});
  const floor=mesh(inside,new THREE.PlaneGeometry(8.8,10.1).rotateX(-Math.PI/2).translate(0,0,.45),new THREE.MeshStandardMaterial({map:S.parquet,roughness:.5})); floor.receiveShadow=true;
  mesh(inside,S.room,skin).receiveShadow=true; mesh(inside,S.drapes,matte({roughness:.85,side:THREE.DoubleSide})); cast(mesh(inside,S.organ,matte({roughness:.6})));
  const glass=new THREE.MeshBasicMaterial({map:S.view,fog:false}); WINDOWS.forEach((x,i)=>{ const g=new THREE.PlaneGeometry(1.3,3.3), uv=g.attributes.uv; for (let k=0;k<4;k++) uv.setX(k,(i*2+uv.getX(k))/3); mesh(inside,g,glass,x,2.35,-4.72); });
  const wicks=[], brass=[], stick=(x,y,z,h=.17)=>{ brass.push([new THREE.LatheGeometry([[0,0],[.045,.0],[.05,.012],[.018,.03],[.018,.05]].map(p=>new THREE.Vector2(...p)),10).translate(x,y-.05,z),GOLD,{gloss:1}],[new THREE.CylinderGeometry(.016,.018,h,8).translate(x,y+h/2,z),'#fff0cf',{gloss:.4}]); wicks.push([x,y+h+.035,z]); };
  for (const q of [-1,1]) for (const y of [2.55]) for (const s of [-1,1]) { const x=q*1.02, z=-3.50; brass.push([wire([[x,y-.1,z-.2],[x+s*.06,y-.17,z-.08],[x+s*.12,y-.14,z],[x+s*.12,y-.04,z]],.011,6),GOLD,{gloss:1}]); stick(x+s*.12,y,z,.15); }
  for (const q of [-1,1]) for (const z of [-2.2,.6]) for (const s of [-1,1]) { const x=q*4.3; brass.push([wire([[x+q*.08,2.3,z],[x-q*.02,2.22,z+s*.07],[x-q*.07,2.24,z+s*.15],[x-q*.07,2.35,z+s*.15]],.012,6),GOLD,{gloss:1}]); stick(x-q*.07,2.4,z+s*.15,.16); }
  { const cz=-.6, y=.42; brass.push([new THREE.CylinderGeometry(.012,.012,1.4,6).translate(0,4.25+y*.5,cz),GOLD,{gloss:1}],[orb(0,3.3+y,cz,.13,.13,.13,undefined,14),GOLD,{gloss:1}],[orb(0,3.52+y,cz,.07,.09,.07,undefined,12),GOLD,{gloss:1}]); for (let i=0;i<8;i++) { const a=i/8*tau+.2, c=Math.cos(a), s=Math.sin(a), p=(r,h)=>[c*r,h+y,cz+s*r]; brass.push([wire([p(.08,3.34),p(.28,3.16),p(.52,3.24),p(.60,3.38)],.013,5,12),GOLD,{gloss:1}]); stick(c*.60,3.43+y,cz+s*.60,.18); } }
  mesh(inside,join(brass),matte({roughness:.5}));
  const flames=new THREE.InstancedMesh(petals(),new THREE.MeshBasicMaterial({color:'#fff1b8',fog:false}),wicks.length); flames.frustumCulled=false; inside.add(flames);
  const points=new THREE.BufferGeometry(); points.setAttribute('position',new THREE.Float32BufferAttribute(wicks.flat(),3));
  const halo=new THREE.Points(points,new THREE.PointsMaterial({map:glowTexture(),color:'#ff9c3e',size:.95,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); halo.frustumCulled=false; halo.renderOrder=3; inside.add(halo);
  // Binnen kijken we door de weggelaten voorgevel: vloer, wanden en plafond lopen door tot achter de camera.
  mesh(annex,join([...[-1,1].map(s=>[new THREE.PlaneGeometry(22,5).rotateY(-s*Math.PI/2).translate(s*4.4,2.5,16),'#3f7378'])]),skin);
  mesh(annex,join([[new THREE.PlaneGeometry(8.8,34).rotateX(Math.PI/2).translate(0,4.94,12.4),'#8a5f3c'],...Array.from({length:12},(_,i)=>[new THREE.BoxGeometry(8.8,.16,.22).translate(0,4.86,-3.1+i*2.2),'#54301c'])]),flat);
  for (const k of [1,2]) mesh(annex,floor.geometry,floor.material,0,0,10.1*k).receiveShadow=true;

  /* ---------- buiten ---------- */
  mesh(outside,S.facade,flat); mesh(outside,S.town,flat); mesh(outside,new THREE.PlaneGeometry(120,90).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:S.cobbles,roughness:.55}),0,DROP-.002,FRONT+45.5);
  const panes=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:paint(64,96,(c,w,h)=>{ const g=c.createRadialGradient(32,62,4,32,56,60); g.addColorStop(0,'#fff0b0'); g.addColorStop(1,'#e8842c'); c.fillStyle=g; c.fillRect(0,0,w,h); c.fillStyle='#5a3a2a'; c.fillRect(30,0,4,h); for (const y of [22,46,70]) c.fillRect(0,y,w,3); c.strokeStyle='#5a3a2a'; c.lineWidth=5; c.strokeRect(0,0,w,h); })}),PANES.length); panes.frustumCulled=false; PANES.forEach(([x,y,z,w,h,s],i)=>{ O.position.set(x,y,z); O.rotation.set(0,s?s*Math.PI/2:0,0); O.scale.set(w,h,1); O.updateMatrix(); panes.setMatrixAt(i,O.matrix); }); outside.add(panes);
  { const g=new THREE.SphereGeometry(180,24,16), P=g.attributes.position, c=[], a=new THREE.Color(), b=new THREE.Color('#27478f'), z=new THREE.Color('#070d33'); for (let i=0;i<P.count;i++) { a.copy(b).lerp(z,smooth(-.02,.62,P.getY(i)/180)); c.push(a.r,a.g,a.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); mesh(outside,g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false})).renderOrder=-5; }
  { const p=[]; for (let i=0;i<420;i++) { const q=rnd(i)*tau, y=.12+.85*rnd(i*3+1), r=Math.sqrt(1-y*y); p.push(Math.cos(q)*r*170,y*170,-Math.abs(Math.sin(q))*r*170); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); outside.add(new THREE.Points(g,new THREE.PointsMaterial({color:'#dfe8ff',size:1.7,sizeAttenuation:false,fog:false,transparent:true,opacity:.8}))); }
  mesh(outside,new THREE.SphereGeometry(5,24,16),new THREE.MeshBasicMaterial({color:'#fff4cf',fog:false}),-40,62,-150); { const ring=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color:'#8fb0ff',transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); ring.position.set(-40,62,-149); ring.scale.setScalar(60); outside.add(ring); }
  const sea=new THREE.PlaneGeometry(110,80,66,48).rotateX(-Math.PI/2).translate(0,0,-4), seaMesh=mesh(outside,sea,new THREE.MeshStandardMaterial({map:S.crowd,roughness:1})); seaMesh.frustumCulled=false; seaMesh.visible=false;

  /* ---------- podium en verhoging van vader ---------- */
  const wood=new THREE.BufferGeometry(), SEG=40, woodMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,side:THREE.DoubleSide}), stage=cast(mesh(root,wood,woodMat)); stage.frustumCulled=false;
  { const most=8*(SEG+1)*8+8*16; for (const k of ['position','normal','color']) wood.setAttribute(k,new THREE.BufferAttribute(new Float32Array(most*3),3)); }
  const tones=Object.fromEntries(Object.entries({ front:'#74421f',gold:GOLD,top:'#74202b',edge:'#8f2a33',side:'#56301c' }).map(([k,v])=>[k,new THREE.Color(v)]));
  function build(rows,zb,skew) { // rows: [straal, hoogte, halve hoek]
    const P=wood.attributes.position, N=wood.attributes.normal, C=wood.attributes.color, idx=[]; let n=0;
    const put=(x,y,z,a,b,c,t,k=1)=>{ P.setXYZ(n,x,y,z); N.setXYZ(n,a,b,c); C.setXYZ(n++,t.r*k,t.g*k,t.b*k); };
    rows.forEach(([rad,y,half],r)=>{ if (half<.01) return; const a0=rad-.29, a1=rad+.29, low=r?y-STEP-.02:0;
      const strip=(ra,ya,rb,yb,t,up)=>{ const s=n; for (let i=0;i<=SEG;i++) { const q=skew-half+2*half*i/SEG, S0=Math.sin(q), C0=Math.cos(q), seam=up||t===tones.gold?1:.82+.18*Math.abs(Math.sin(q*rad*3.2)); put(S0*ra,ya,zb-C0*ra,up?0:-S0,up?1:0,up?0:C0,t,seam); put(S0*rb,yb,zb-C0*rb,up?0:-S0,up?1:0,up?0:C0,t,seam); if (i<SEG) { const p=s+i*2; idx.push(p,p+2,p+1,p+1,p+2,p+3); } } };
      strip(a0,low,a0,y-.045,tones.front); strip(a0-.014,y-.045,a0-.014,y-.008,tones.gold); strip(a0-.014,y-.008,a0+.05,y,tones.edge,true); strip(a0+.05,y,a1,y,tones.top,true);
      for (const s of [-1,1]) { const q=skew+s*half, S0=Math.sin(q), C0=Math.cos(q), m=n; for (const [R,Y] of [[a0,0],[a1,0],[a0,y],[a1,y]]) put(S0*R,Y,zb-C0*R,s*C0,0,s*S0,tones.side); s>0?idx.push(m,m+1,m+2,m+1,m+3,m+2):idx.push(m,m+2,m+1,m+1,m+2,m+3); } });
    for (const A of [P,N,C]) A.needsUpdate=true; wood.setIndex(idx);
  }
  const box=cast(mesh(root,join([[new THREE.CylinderGeometry(.50,.56,1,8).translate(0,-.5,0),'#6b3a20'],[new THREE.CylinderGeometry(.58,.58,.05,8).translate(0,-.03,0),GOLD,{gloss:.8}],[new THREE.CylinderGeometry(.52,.52,.02,8).translate(0,0,0),'#8e2430']]),skin));
  const crates=new THREE.InstancedMesh(join([[new THREE.BoxGeometry(.90,.56,.90),'#7d4f2c'],...[-.2,.2].flatMap(y=>[[new THREE.BoxGeometry(.95,.09,.95).translate(0,y,0),'#a9753f']])]),skin,60); crates.count=0; crates.frustumCulled=false; root.add(crates);
  const father=bachFigure(S.bach,matte({roughness:.74})); father.castShadow=father.receiveShadow=true; const holder=group(root); holder.add(father); holder.rotation.y=Math.PI;

  /* ---------- kinderen ---------- */
  const clock={ time:{value:0},hop:{value:0},sing:{value:0} }, cloth=kidSkin(clock), tint=new THREE.Color();
  const choir=(geo,most,shade=true)=>{ const g=new THREE.BufferGeometry(); g.setIndex(geo.index); for (const k in geo.attributes) g.setAttribute(k,geo.attributes[k]); for (const k of ['other','hair','skin','life']) g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(most*3),3)); const m=new THREE.InstancedMesh(g,cloth,most); m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(most*3).fill(1),3); m.count=0; m.frustumCulled=false; m.castShadow=shade; m.receiveShadow=true; root.add(m); return m; };
  const casts=DETAIL.map(()=>null), far=[choir(S.boy,EXACT,false),choir(S.girl,EXACT,false)], all=[...far];
  const ranks=l=>{ if (!casts[l]&&(ready(l)||calm())) { for (const p of KIDS[3-l]) p(); casts[l]=KINDS.map((_,k)=>choir(S['kid'+l+k],Math.min(MOST[l],Math.ceil(MOST[l]/2)+6))); all.push(...casts[l]); } return casts[l]; };
  const dress=(m,i,k)=>{ m.setColorAt(i,tint.set(k.coat)); const A=m.geometry.attributes; for (const q of ['other','hair','skin']) { tint.set(k[q]); A[q].setXYZ(i,tint.r,tint.g,tint.b); } A.life.setXYZ(i,k.phase,mix(1.40,1.17,clamp((k.size-.66)/.5)),k.seed); };
  const place=(m,i,x,y,z,ry,s,rx=0)=>{ O.position.set(x,y,z); O.rotation.set(rx,ry,0,'YXZ'); O.scale.setScalar(Math.max(1e-4,s)); O.updateMatrix(); m.setMatrixAt(i,O.matrix); };
  const flush=()=>{ for (const m of all) { m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true; for (const k of ['other','hair','skin','life']) m.geometry.attributes[k].needsUpdate=true; } };

  let right=1, want=-1, kids=[], rows=[], goalRows=[], moving=0, sea0=0, aimBach=V(), atBach=V(0,.22,.6), zbNow=.55, zbGoal=.55, tilt=.3, tiltGoal=.3, light={ x:-3.2,y:4.3,z:3.4,tx:.1,ty:.8,tz:-.8,angle:.72,power:120 };
  const goal={ look:V(),turn:0,up:0,w:3,h:3 }, base={ look:V(0,1,-.4),turn:.2,up:.2,w:3,h:3 };
  const surge=(x,z,H)=>DROP+.55+H*smooth(23,-10,z)*(.34+.66*Math.exp(-((x-2)**2)/(2*19*19)))+Math.min(1.2,H*.12)*(noise(x*.14+3,1,z*.14)-.5)*2;
  function lay(n) {
    const count=Math.min(n,EXACT), old=kids, outdoors=n>INDOORS; sea0=0; seaMesh.visible=n>EXACT;
    // Af en toe klimt er een kind op het orgel; daarna is het huis vol.
    const loft=clamp(Math.floor((count-58)/8),0,10), home=Math.min(count,INDOORS)-loft, s=stand(home), at=i=>{
      if (i<home) return [...s.spots[i],LOOKS[i].size]; if (i<home+loft) { const j=i-home, [x,y]=LOFT[[0,1,3,2][j%4]], m=[-.15,.16,.0][Math.floor(j/4)]; // Op de hoge torens staat een kind achter de kroonlijst, anders raakt het hoofd het plafond.
        const tower=y>3.6; return [x+m*(j%4<2?1.4:1),tower?y-.44:y,tower?-4.12:-3.98,Math.min(.90,LOOKS[i].size)]; }
      const p=OUT[i-INDOORS]; return [p[0],p[1],p[2],p[2]===FRONT+.84||p[1]>6?Math.max(1,LOOKS[i].size):LOOKS[i].size]; };
    frame(n,s);
    const near=[]; kids=Array.from({length:count},(_,i)=>{ const [x,y,z,size]=at(i), ry=Math.atan2(aimBach.x-x,aimBach.z-z)*(outdoors?.5:.72)+.16*(LOOKS[i].seed-.5), k=old[i]||{ x,y,z,ry,s:0 }; Object.assign(k,{ gx:x,gy:y,gz:z,gr:ry,gs:size,wait:old[i]?0:.25*rnd(i*9+1)*Math.min(1,count/12) }); near.push([i,outdoors?-z+(z<FRONT?40:0)+.15*Math.abs(x):-z]); return k; });
    for (const m of all) m.count=0; near.sort((a,b)=>a[1]-b[1]); // Dichtbij de fijnste kinderen, daarachter een trap eenvoudiger.
    let level=outdoors?3:LEVELS.findIndex(q=>count<=q), left=outdoors?count>700?0:30:MOST[level]; while (level<3&&!ranks(level)) left=MOST[++level];
    for (const [i] of near) { const q=LOOKS[i], k=kids[i]; if (left<=0&&level===2&&ranks(3)) { level=3; left=20; } const list=left>0?ranks(level):null; let m=list?.[q.kind]; if (m&&m.count>=m.instanceMatrix.count) m=null; left--; m??=far[isGirl(q.kind)?1:0]; k.m=m; k.j=m.count++; dress(m,k.j,q); }
    goalRows=s.rows.map(r=>[r.rad,r.y,r.half]); zbGoal=s.zb; tiltGoal=s.skew; if (!n) goalRows=[[1.95,.30,.52]];
    if (n>EXACT) { // van 1300 tot een miljard: een berg van kinderen die boven het huis uit groeit
      const t=clamp((Math.log10(n)-Math.log10(EXACT))/(9-Math.log10(EXACT))), H=.8+46*t; sea0=H; const P=sea.attributes.position; for (let i=0;i<P.count;i++) P.setY(i,surge(P.getX(i),P.getZ(i),H)); P.needsUpdate=true; sea.computeVertexNormals();
      const house=kids.filter(k=>k.gz<FRONT+1).slice(0,175); for (const m of all) m.count=0; kids=[]; const c=[0,0];
      house.forEach((k,i)=>{ const q=looks(i+77), g=isGirl(q.kind)?1:0; place(far[g],c[g],k.gx,k.gy,k.gz,0,Math.max(.9,q.size)); dress(far[g],c[g]++,q); });
      for (let i=0;i<SEA;i++) { const u=(i+.5)/SEA, q=looks(i), g=isGirl(q.kind)?1:0, d=1.5+56*u**1.55, a=(rnd(i*2.9+7)-.5)*1.25, x=Math.sin(a)*(d+5), z=23.5-Math.cos(a)*d; const size=q.size*(1+d*.022), y=surge(x,z,H)-.25*size; place(far[g],c[g],x,y,z,Math.atan2(aimBach.x-x,aimBach.z-z)*.6+.3*(rnd(i*3)-.5),size,0); dress(far[g],c[g]++,q); } far.forEach((m,i)=>{ m.count=c[i]; }); }
    flush(); moving=1.1;
  }
  function frame(n,s) {
    const q=Math.sqrt(Math.max(1,Math.min(n,INDOORS)));
    if (n<=INDOORS) {
      if (!n) { goal.look.set(.28,1.24,-.5); Object.assign(goal,{ turn:.16,up:.17,w:2.2,h:2.8 }); }
      else {
        // Links hoort vader in beeld te blijven, rechts het laatste kind.
        const xs=s.spots.map(p=>p[0]), x0=Math.min(...xs)-.30, x1=Math.max(...xs)+.32, a=(x1+.24+.347*(s.rows[0].rad+.25*(s.rows.length-1)))/1.87, b=(x1-x0)/1.9, half=Math.max(a,b); goal.look.set(x1-.95*half,.95+.115*q-.85*clamp((q-6)/6),s.zb-s.rows[0].rad-.25*(s.rows.length-1)); Object.assign(goal,{ turn:.10,up:mix(.245,.135,clamp((q-1)/10)),w:2*half*mix(1,.90,clamp((q-6)/5)),h:2.35+.27*q+1.9*clamp((q-5)/7) }); right=x1; }
      aimBach.set(-.05,.06,s.zb); Object.assign(light,{ x:-2.7,y:4.55,z:s.zb+.9,tx:.1,ty:.7,tz:s.zb-2.6-.2*q*.5,angle:mix(.62,.92,clamp(q/9)),power:mix(118,205,clamp(q/10)) });
    } else {
      const r=n>EXACT?15.5:REACH[Math.min(n,EXACT)-INDOORS-1]-FRONT-2.6, t=n>EXACT?clamp((Math.log10(n)-Math.log10(EXACT))/(9-Math.log10(EXACT))):0;
      goal.look.set(0,2.5+.10*r+15*t,FRONT+.5+.30*r); Object.assign(goal,{ turn:.10,up:.20+.006*r-.12*t,w:5.8+.42*r+24*t,h:7.4+.46*r+34*t });
      // Buiten staat vader hoog op een stapel kisten, altijd vooraan in beeld.
      const D=goal.h/2/Math.tan(Math.PI/12), B=V(Math.sin(goal.turn)*Math.cos(goal.up),Math.sin(goal.up),Math.cos(goal.turn)*Math.cos(goal.up)), X=V(Math.cos(goal.turn),0,-Math.sin(goal.turn)), U=B.clone().cross(X), near=5.6;
      aimBach.copy(goal.look).addScaledVector(B,D-near).addScaledVector(X,-.62).addScaledVector(U,-.30); aimBach.y-=1.78;
      Object.assign(light,{ x:-2.2,y:4.4,z:3.9,tx:0,ty:.6,tz:-1.4,angle:1.0,power:125 });
    }
  }
  const shot=lens(scene,{ look:V(0,1,-.4),turn:.2,up:.2,w:3,h:3 },wide=>{ shot.look.copy(base.look); shot.turn=base.turn; shot.up=base.up; shot.h=base.h; // Een smalle strook toont bij een paar kinderen het laatste kind met de zwaaiende arm, bij veel kinderen het midden; en de camera blijft onder het plafond.
    const slim=1-smooth(.25,.75,wide), few=want>0?smooth(4,1.6,Math.sqrt(want)):0; shot.w=base.w*mix(1,mix(.50,.70,few),slim);
    if (!outside.visible) { shot.look.x=mix(shot.look.x,right-.95*shot.w/2,slim*few)-(want?0:.38*slim); shot.up=Math.min(shot.up,Math.asin(clamp((4.55-shot.look.y)/Math.max(.1,shot.w/2/(wide*.25),shot.h/2/.25),0,1))); } });
  // Buiten staat vader op een stapel kisten, op een vaste plek in beeld. Dat kan pas als de camera van dit beeldje vaststaat.
  const look=scene.onBeforeRender, B=V(), X=V(), U=V(), spot=V(); let abroad=0;
  const seat=()=>{ const ground=want>INDOORS?DROP:0, tall=holder.position.y-ground; box.visible=want<=INDOORS; box.position.copy(holder.position); box.scale.set(1,Math.max(.05,tall),1);
    crates.count=want>INDOORS?Math.min(60,Math.ceil(tall/.56)):0; for (let i=0;i<crates.count;i++) { O.position.set(holder.position.x+.06*(rnd(i)-.5),holder.position.y-.28-i*.56,holder.position.z+.06*(rnd(i+5)-.5)); O.rotation.set(0,.5*(rnd(i*3)-.5),0); O.scale.setScalar(1); O.updateMatrix(); crates.setMatrixAt(i,O.matrix); } crates.instanceMatrix.needsUpdate=true; };
  scene.onBeforeRender=(r,s,cam)=>{ look(r,s,cam); holder.position.copy(atBach);
    if (abroad>0) { const e=cam.matrixWorld.elements, near=5.6; X.set(e[0],e[1],e[2]); U.set(e[4],e[5],e[6]); B.set(e[8],e[9],e[10]); spot.setFromMatrixPosition(cam.matrixWorld).addScaledVector(B,-near).addScaledVector(X,-Math.min(.62,.36*near/cam.projectionMatrix.elements[0])).addScaledVector(U,-.30); spot.y-=1.78; holder.position.lerp(spot,abroad); }
    seat(); for (const o of [holder,box,crates]) o.updateMatrixWorld(true); };
  if (!ready(0)) gently(PIECES).then(()=>{ if (want>0) lay(want); });
  let tick=0, first=true, party=0, real=false, beat=0;
  return {
    height:8,width:8,dir:[0,0,1],look:[0,0,0],halo:'#ffb765',party:1.7,
    set(n,r) { n=Math.max(0,Math.round(n||0)); if (r&&n&&!real) party=1.7; real=!!r; if (n!==want) { want=n; lay(n); } },
    rest() { party=0; },
    update(t,dt) {
      if (first) for (const c of scene.children) if (c.isSprite) c.visible=false;
      if (want<0) { want=0; lay(0); }
      const jump=first||!dt, k=jump?1:1-Math.exp(-dt*6.5), out=want>INDOORS; first=false;
      pan(base,goal,jump?1:1-Math.exp(-dt*4.5)); if (jump) moving=Math.max(moving,.01);
      outside.visible=out||base.look.y+base.h>9.5; annex.visible=!outside.visible; scene.background.set('#0d1a4a');
      // Kinderen lopen naar hun nieuwe plek, nieuwe kinderen ploppen op.
      if (moving>0) { moving-=jump?9:dt; for (const q of kids) { if (!jump&&(q.wait-=dt)>0) { place(q.m,q.j,q.gx,q.gy,q.gz,q.gr,0); continue; } q.x+=(q.gx-q.x)*k; q.y+=(q.gy-q.y)*k; q.z+=(q.gz-q.z)*k; q.ry+=(q.gr-q.ry)*k; q.s+=(q.gs-q.s)*(jump?1:1-Math.exp(-dt*9)); const walk=Math.min(.10,.5*Math.hypot(q.gx-q.x,q.gz-q.z)); place(q.m,q.j,q.x,q.y+walk*Math.abs(Math.sin(t*14+q.gx*3)),q.z,q.ry,q.s); } for (const m of all) m.instanceMatrix.needsUpdate=true;
        while (rows.length<goalRows.length) { const g=goalRows[rows.length]; rows.push([g[0],g[1]-STEP,0]); } rows.forEach((r,i)=>{ const g=goalRows[i]||[r[0],r[1],0]; for (let j=0;j<3;j++) r[j]+=(g[j]-r[j])*k; }); if (jump) rows.length=goalRows.length; zbNow+=(zbGoal-zbNow)*k; tilt+=(tiltGoal-tilt)*k; build(rows,zbNow,tilt);
        if (!out) atBach.lerp(aimBach,k);
        const l=light; key.position.set(mix(key.position.x,l.x,k),mix(key.position.y,l.y,k),mix(key.position.z,l.z,k)); key.target.position.set(mix(key.target.position.x,l.tx,k),mix(key.target.position.y,l.ty,k),mix(key.target.position.z,l.tz,k)); key.angle=mix(key.angle,l.angle,k); key.userData.power=mix(key.userData.power||l.power,l.power,k); key.shadow.needsUpdate=moving<=0||++tick%3===0; }
      party=dt?Math.max(0,party-dt):0; const joy=real&&want?smooth(0,.3,party)*smooth(1.7,1.4,party):0;
      clock.time.value=t; clock.hop.value=joy; abroad+=((out?1:0)-abroad)*k; if (abroad<.002) abroad=0; clock.sing.value+=((want?1:0)-clock.sing.value)*k;
      beat=t*TEMPO/Math.PI; const wait=want?0:1; father.userData.wait=mix(father.userData.wait??wait,wait,k); father.userData.conduct(beat,1+.6*joy,father.userData.wait);
      if (!want&&dt) father.position.y=.004*Math.sin(t*1.6);
      street.color.set(out?'#cfcaf4':'#ffcf9a'); street.intensity=out?2.3+(sea0?.4:0):.62; door.intensity=out&&!sea0?130:0; hemi.intensity=out?.95:.62;
      wicks.forEach(([x,y,z],i)=>{ const f=1+.12*Math.sin(t*(7+i%3)+i*2)+.07*Math.sin(t*13+i); O.position.set(x+.003*Math.sin(t*4+i),y+.004,z); O.rotation.set(0,0,.06*Math.sin(t*3+i)); O.scale.set(.0125,.036*f,.0125); O.updateMatrix(); flames.setMatrixAt(i,O.matrix); }); flames.instanceMatrix.needsUpdate=true;
      const flick=1+.035*Math.sin(t*6.1)+.025*Math.sin(t*10.7+1); warm.intensity=9*flick; key.intensity=(key.userData.power||120)*(1+(flick-1)*.5); halo.material.opacity=.66*flick;
    },
  };
}
bachChoir.pieces=PIECES;
