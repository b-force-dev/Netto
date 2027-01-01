/* De ark van Noach op de werf, onder zware wolken. Zes el is één eenheid. Het schip ligt zo ver door als je denkt, en wordt daarbij ook breder en hoger:
   geen enkele gok heeft dus als enige de goede verhouding. Zonder gok kijk je recht op de boeg, en is de lengte niet te zien. */
import * as THREE from 'three';
import { calm, clamp } from '../worlds.js';
import { elephant, makeElephant } from '../animals.js';
import { baking } from '../craft.js';
import { blot } from '../studio.js';
import { yard, yardPieces } from './arkyard.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { giraffe, tortoise } from './herd.js';
import { refit } from './narrow.js';
import { outdoors } from './openfield.js';
import { lens } from './optics.js';
import { portions } from './portions.js';

const DOOR=3.55, DECK=2.3, WALL=1.12, PEAK=.86, HALF=1.27, FIRST=2.25;
const round=t=>{ t=clamp(t); return Math.sqrt(1-(1-t)**2); };
// Vorm van de romp op s vanaf de boeg, bij een totale lengte van `long`.
const rail=(s,long)=>2.72+1.0*Math.exp(-s/.95)+.72*Math.exp(-(long-s)/.8);
const wide=(s,long)=>Math.max(.05,1.8*round(s/2.7)**.92*(.30+.70*round((long-s)/1.9)));
const rake=(s,y,long)=>-.8*(y/3)**1.7*Math.exp(-s/1.1)+.45*(y/3)**1.5*Math.exp(-(long-s)/1.0);
const side=(s,t,long)=>{ // t = 0 kiel tot 1 reling
  const w=wide(s,long), top=rail(s,long), low=.95; let y,z;
  if (t<.42) { const a=t/.42*Math.PI/2; z=w*Math.sin(a)**.62; y=low*(1-Math.cos(a)); } else { const k=(t-.42)/.58; y=low+(top-low)*k; z=w*(1+.045*k); }
  return [y,z];
};

/* De hele romp is één vorm die bij elke lengte opnieuw wordt uitgerekend. Vellen van rijen punten: [x, y, z, plek langs, plek dwars]. */
const NOSE=22, MID=10, TAIL=20, ROWS=NOSE+MID+TAIL;
function station(i,long) {
  if (i<=NOSE) return 2.9*(i/NOSE)**1.5;
  if (i<=NOSE+MID) return 2.9+(long-2.1-2.9)*(i-NOSE)/MID;
  return long-2.1*(1-(i-NOSE-MID)/TAIL)**1.4;
}
function sheets() {
  const list=[], add=(rows,cols,kind,tint,at,flip=false)=>list.push({ rows,cols,kind,tint,at,flip });
  const J=18;
  for (const q of [1,-1]) {
    add(ROWS,J,0,'#ffffff',(i,j,L)=>{ const s=station(i,L), [y,z]=side(s,j/J,L); return [s+rake(s,y,L),y,q*z,s,j/J*4.1]; },q<0);
    add(ROWS,J,0,'#8f7a66',(i,j,L)=>{ const s=station(i,L), [y,z]=side(s,j/J,L); return [s+rake(s,y,L)+.02,y+.02,q*Math.max(0,z-.07),s,j/J*4.1]; },q>0);
    // Berghouten: dikke balken langs de romp, en de reling.
    for (const [base,out,h] of [[1.06,.075,.11],[1.80,.06,.085],[9,.085,.10]]) add(ROWS,3,3,'#b98a5c',(i,j,L)=>{
      const s=station(i,L), top=rail(s,L), y0=base>5?top:base+(top-2.72)*(base-.6)*.45, y=y0+[-h,-h*.8,h*.8,h][j], w=wide(s,L);
      const t=.42+.58*(y0-.95)/(top-.95), z=side(s,Math.min(1,t),L)[1]+(j===1||j===2?out:base>5&&j===3?-.12:-.01); return [s+rake(s,y0,L)-(s<.05?out:0),y,q*Math.max(z,.05),s*.6+base,j*.1]; },q<0);
  }
  add(ROWS,2,2,'#c9a274',(i,j,L)=>{ const s=station(i,L); return [s+rake(s,DECK,L),DECK,(1-j)*wide(s,L)*.97,s,j]; },false);
  const end=L=>L-1.55, u=(i,n,L)=>FIRST+(end(L)-FIRST)*i/n;
  for (const q of [1,-1]) {
    add(4,1,0,'#ffe9c8',(i,j,L)=>{ const s=u(i,4,L); return [s,DECK+WALL*j,q*HALF,s+7,4+j*WALL]; },q<0);
    // Dak met overstek; de onderkant heeft een dikke rand.
    add(4,2,1,'#ffffff',(i,j,L)=>{ const s=u(i,4,L)+(i/4-.5)*.56, k=[1.17,1.17,0][j]; return [s,DECK+WALL+PEAK*(1-k)+(j?.10:.0),q*HALF*k,s,j<1?0:(j-1)*1.55]; },q<0);
  }
  for (const [e,sgn] of [[0,-1],[1,1]]) {
    add(2,1,0,'#f1d5ad',(i,j,L)=>{ const y=[0,WALL,WALL+PEAK][i], h=[HALF,HALF,0][i]; return [e?end(L):FIRST,DECK+y,(j?1:-1)*h,(j?1:-1)*h+(e?L:3),7+y]; },sgn>0);
    add(2,1,3,'#b98a5c',(i,j,L)=>{ const k=[-1.17,0,1.17][i], x=(e?end(L):FIRST)+sgn*.285; return [x,DECK+WALL+PEAK*(1-Math.abs(k))+(j?.11:-.05),HALF*k,k*1.4+(e?L:0),j*.1]; },sgn<0);
  }
  return list;
}
function wood() {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.8,side:THREE.DoubleSide });
  m.onBeforeCompile=sh=>{ 
    sh.vertexShader='attribute vec3 at;varying vec3 vPlank;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPlank=at;');
    sh.fragmentShader=`varying vec3 vPlank;
      float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
      `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { float s=vPlank.x, r=vPlank.y, kind=floor(vPlank.z+.5), high=kind==1.?.2:kind==2.?.16:kind==3.?9.:.187, wide=kind==1.?.21:kind==3.?2.6:2.1;
        float row=floor(r/high), off=h1(vec2(row,kind+3.)), k=s/wide+off*(kind==1.?1.:4.), one=floor(k), id=h1(vec2(one,row+kind*17.));
        float fx=fract(k)*wide, fy=fract(r/high)*high, wx=fwidth(s), wy=fwidth(r), ax=smoothstep(.16,.03,wx), ay=smoothstep(.10,.03,wy);
        float seam=kind==3.?0.:(1.-smoothstep(.008,.014+wy,min(fy,high-fy)))*ay; float butt=(1.-smoothstep(.007,.013+wx,min(fx,wide-fx)))*ax*ay;
        float far=ax*ay, grain=n2(vec2(s*2.2+id*40.,r*46.))*.6+n2(vec2(s*7.+id*9.,r*110.))*.4;
        vec3 c=kind==1.?mix(vec3(.24,.115,.055),vec3(.44,.24,.115),mix(.5,id,max(far,.35))):mix(vec3(.40,.185,.070),vec3(.66,.36,.155),mix(.5,id,max(far,.25)));
        if (kind==3.) c=vec3(.30,.135,.055)*(.8+.4*id);
        c*=mix(1.,.80+.38*grain,smoothstep(.06,.012,wy)); c*=1.-.62*max(seam,butt*.9);
        if (kind==0.||kind==2.) { float peg=length(vec2(min(fx,wide-fx)-.07,abs(fy-high*.5)-.045)); c*=1.-.5*(1.-smoothstep(.012,.02,peg))*smoothstep(.03,.012,wx); }
        if (kind==1.) c*=mix(1.,.62+.5*smoothstep(0.,.8,fy/high),ay);
        diffuseColor.rgb*=c; }`); };
  m.customProgramCacheKey=()=>'arkhout'; return m;
}
function hull(parent,w) {
  const list=sheets(), pos=[], at=[], clr=[], idx=[], c=new THREE.Color();
  for (const q of list) { const base=pos.length/3; c.set(q.tint); q.base=base;
    for (let i=0;i<=q.rows;i++) for (let j=0;j<=q.cols;j++) { pos.push(0,0,0); at.push(0,0,q.kind); clr.push(c.r,c.g,c.b); if (i<q.rows&&j<q.cols) { const a=base+i*(q.cols+1)+j, b=a+q.cols+1; q.flip?idx.push(a,a+1,b,a+1,b+1,b):idx.push(a,b,a+1,a+1,b,b+1); } } }
  const g=new THREE.BufferGeometry(), P=new THREE.Float32BufferAttribute(pos,3), A=new THREE.Float32BufferAttribute(at,3);
  g.setAttribute('position',P); g.setAttribute('at',A); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx);
  const m=new THREE.Mesh(g,outdoors(wood(),w,{ key:'romp' })); m.frustumCulled=false; m.castShadow=m.receiveShadow=true; parent.add(m);
  return long=>{ for (const q of list) for (let i=0,v=q.base;i<=q.rows;i++) for (let j=0;j<=q.cols;j++,v++) { const p=q.at(i,j,long); P.setXYZ(v,p[0],p[1],p[2]); A.setXY(v,p[3],p[4]); } P.needsUpdate=A.needsUpdate=true; g.computeVertexNormals(); };
}

const stem=()=>baking((g,{ curve,ball })=>{
  const p=[]; for (let i=0;i<=8;i++) { const y=-.05+i/8*4.15; p.push([rake(0,Math.max(0,y),60)-.02,y,0]); }
  curve(g,'#8a4f27',p,.13); ball(g,'#a8683a',p[8][0],p[8][1]+.06,0,.16,.145,.145);
});
const sternpost=()=>baking((g,{ curve })=>{ const p=[]; for (let i=0;i<=6;i++) { const y=-.05+i/6*3.75; p.push([.45*(Math.max(0,y)/3)**1.5,y,0]); } curve(g,'#8a4f27',p,.12); });
// Deuropening met een zware omlijsting, en de loopplank naar het gras.
const LIFT=.34, RUN=2.1;
const gate=()=>baking((g,{ box,rod })=>{
  const z=1.94, y0=.92, w=1.3, h=1.42;
  box(g,'#1d100c',0,y0+h/2,z-.04,w,h,.12);
  for (const s of [-1,1]) box(g,'#8a4f27',s*(w/2+.07),y0+h/2,z+.03,.15,h+.14,.17,.02);
  box(g,'#8a4f27',0,y0+h+.08,z+.03,w+.42,.17,.20,.02); box(g,'#8a4f27',0,y0-.05,z+.03,w+.3,.12,.18,.02);
  const a=[y0,z+.08], b=[-LIFT+.05,z+RUN], len=Math.hypot(b[1]-a[1],a[0]-b[0]), tilt=Math.atan2(a[0]-b[0],b[1]-a[1]);
  const at=(k,up=0)=>[a[0]+(b[0]-a[0])*k+up*Math.cos(tilt),a[1]+(b[1]-a[1])*k+up*Math.sin(tilt)];
  for (let i=0;i<6;i++) { const [y,q]=at(.5); box(g,['#c08a52','#b47c45','#cb9862'][i%3],(i-2.5)*.205,y,q,.196,.075,len,.012).rotation.x=tilt; }
  for (let i=1;i<11;i++) { const [y,q]=at(i/11,.055); box(g,'#8a4f27',0,y,q,1.16,.045,.06).rotation.x=tilt; }
  for (const s of [-1,1]) rod(g,'#7a4422',[s*.5,at(.45)[0]-.04,at(.45)[1]],[s*.5,-LIFT,at(.45)[1]],.055);
});

// Lengte van het schip in eenheden. Heel kleine gokken blijven net zichtbaar, heel grote lopen steeds trager de horizon tegemoet.
const length=n=>{ const m=n<=2400?n:n<=8000?2400*(n/2400)**.75:5922*(1+.21*Math.min(4,Math.log(n/8000))); return m/6+.75*Math.exp(-m/40); };
const stock=portions({ stem,back:sternpost,gate,sash:()=>baking((g,{ box })=>{ for (const s of [-1,1]) { box(g,'#8a4f27',s*.19,0,0,.06,.46,.08); box(g,'#8a4f27',0,s*.20,0,.44,.06,.08); } box(g,'#d6a566',-.40,0,.0,.30,.42,.04); box(g,'#1d100c',0,0,-.01,.34,.36,.03); }),giraffe,tortoise });
export function* ark(root,kit,item) {
  const shapes=stock();
  const scene=root.parent, { group,mesh,batch }=kit, { w,aim,skin }=yield* yard(root), cast=o=>{ o.castShadow=o.receiveShadow=true; return o; };
  // De ark draait en schaalt om de voet van de loopplank; daar staan de dieren.
  const spot=group(root,1.15,0,-.6), ship=group(spot), form=hull(ship,w); yield;
  cast(mesh(ship,shapes.stem,skin)); const back=cast(mesh(ship,shapes.back,skin)); cast(mesh(ship,shapes.gate,skin,DOOR,0,0));
  const sash=batch(ship,shapes.sash,skin,420), logs=batch(ship,new THREE.CylinderGeometry(.17,.17,3.0,8).rotateX(Math.PI/2),outdoors(new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.9 }),w,{ key:'stam' }),210); cast(logs.mesh); sash.mesh.receiveShadow=true;
  const shade=blot(ship,1,1,'#1c140c',.62,-LIFT+.02);

  yield; const herd=[], put=(m,x,z,turn,size,wide,d)=>{ const g=group(spot,x,0,z); g.rotation.y=turn; g.add(m); m.scale.setScalar(size); m.traverse(o=>{ if (o.isMesh) { o.receiveShadow=true; o.castShadow=size>=.8; } }); blot(g,wide,d,'#1c140c',.5,.03); herd.push(g); return g; };
  const el=[makeElephant(),makeElephant()]; el.forEach(e=>e.g.traverse(o=>{ if (o.isMesh&&!o.material.userData.out) { o.material=o.material.clone(); o.material.userData.out=true; o.material.color.set('#e6d6c0'); outdoors(o.material,w,{ key:'olifant' }); } }));
  put(el[0].g,2.5,-.2,-1.72,.80,.62,1.0); put(el[1].g,3.2,-1.6,-1.80,.74,.6,.95);
  yield; const necks=[[4.15,-.75,-1.62,.86],[4.6,-2.4,-1.9,.80]].map(([x,z,r,s])=>put(new THREE.Mesh(shapes.giraffe,skin),x,z,r,s,.42,.75));
  const pair=[[1.75,2.0,-1.95,.66],[2.8,2.25,-1.75,.56]].map(([x,z,r,s])=>put(new THREE.Mesh(shapes.tortoise,skin),x,z,r,s,.32,.40));

  const BARE=46, FRONT=-.17, TURN=.29; let high=0, len=BARE, goal=BARE, turn=FRONT, bare=true, shown='', first=true, k=1;
  const end=V3(), bow=V3(); function V3() { return new THREE.Vector3(); }
  function lay() {
    const long=8+48*(len/50)**.70; k=len/long; form(long); back.position.x=long; ship.scale.setScalar(k); ship.position.y=LIFT*k;
    ship.rotation.y=Math.PI/2-turn; const reach=1.94+RUN, s=Math.sin(turn), c=Math.cos(turn); // voet van de plank blijft op zijn plek
    ship.position.x=-k*(DOOR*s+reach*c); ship.position.z=-k*(-DOOR*c+reach*s);
    bow.copy(ship.position).add(spot.position); end.set(bow.x+k*long*s,0,bow.z-k*long*c);
    sash.update(Math.max(0,Math.floor((long-1.9-FIRST-.55)/.95)+1),(o,i)=>{ o.position.set(FIRST+.75+i*.95,DECK+.62,HALF+.02); });
    logs.update(Math.floor((long-.7)/1.9)+1,(o,i)=>{ o.position.set(.8+i*1.9,-.17,0); return i%2?'#8a5c36':'#9c6b41'; });
    shade.scale.set(long/2+.9,1,3.0); shade.position.x=long/2;
  }
  const see=lens(scene,item,{ near:.1,far:4200,room:.95,after:()=>{ w.u.thick.value=.0034*Math.min(1,26/see.dist); } }); let aims=()=>{}; refit(scene,see,()=>aims());
  return {
    height:8.7,width:10.2,dir:[0,3.05,10],look:[.05,.3,0],
    set(n) { bare=!n; goal=n?length(n):BARE; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(o=>o.isSprite); if (pool) pool.visible=false; }
      const q=first||calm()?1:glide(dt,4.5), to=bare?FRONT:TURN+.34*high; high=bare?0:smooth(70,620,goal); first=false; len*=(goal/len)**q; if (Math.abs(goal/len-1)<.002) len=goal; turn+=(to-turn)*q; if (Math.abs(to-turn)<.002) turn=to;
      const key=len.toFixed(3)+turn.toFixed(3); if (key!==shown) { shown=key; lay(); } w.u.time.value=t;
      // Het beeld volgt dieren en schip samen; het verre eind telt maar voor een deel mee, zodat een langer schip ook echt langer wordt.
      aims=()=>{ see.used=0; see.turn=.02*Math.sin(t*.1); see.tilt=bare?.15:.19+.14*smooth(70,620,len); const top=3.9*k, thin=Math.min(1,Math.max(0,(.62-see.wide)/.3)), far=Math.min(1,85/len), slim=see.wide<.95; see.put((slim?4.9:6.0)-1.6*thin,0,1.9); see.put(5.4-2.0*thin,2.3,-2.6); see.tilt+=.16*thin*(bare?.3:1); if (thin<1) see.put(-.9,0,4.3); see.put(-1.6,0,1.5); see.put(bow.x-.9*k,0,bow.z+1.0*k); see.put(bow.x,top+.3,bow.z); if (!bare) see.put(end.x+1.5*k,top*.8,end.z); else see.put(bow.x,5.6*k,bow.z-3); };
      aims(); const S=Math.min(70,11+.55*len); aim(bare?0:.10*len,0,bare?-2:-.26*len,bare?13:S);
      el.forEach((e,i)=>e.pose(0,0,.05+.05*Math.sin(t*.6+i*2),t+i*3));
      necks.forEach((g,i)=>{ g.children[0].rotation.z=.012*Math.sin(t*.7+i*2); g.children[0].rotation.x=.014*Math.sin(t*.5+i); });
      pair.forEach((g,i)=>{ g.children[0].rotation.y=.05*Math.sin(t*.5+i*2); });
    },
  };
}
ark.pieces=[...yardPieces,elephant,...stock.pieces];
