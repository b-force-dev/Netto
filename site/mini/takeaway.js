// Twee dampende pizza's op een tafel in een pizzeria, laat op de avond. Elke bitcoin van de gok is één zware gouden munt.
// Eerst stapels op de open klep, dan een berg die de tafel laat doorbuigen en een tapijt dat gelijkmatig over de vloer groeit, ver daarboven een drakenschat, en ten slotte een gouden planeet met de dozen bovenop.
import * as THREE from 'three';
import { matte } from '../studio.js';
import { V, rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, dome, grit, lens } from './optics.js';
import { BACK, COIN, FLOOR, FRONT, SIDE, THICK, WIDE, coinChip, coinShape, gold, hoardSkin, kitchen, lid, pie, props, stamp, steam, table, tray } from './pizzeria.js';

const MAX=12000, NEAT=480, K=.50, HEART=8, LAST=66, KEY=V(-.42,1,.46).normalize(), mix=(a,b,k)=>a+(b-a)*k;
const wide=n=>2.72*Math.cbrt(Math.max(0,n)+.3), hill=q=>{ const t=q<1?(1-q*q)**1.6:0; return (t<.55?t:.55+.2*(1-Math.exp((.55-t)/.2)))/.729; }; // straal van een losse hoop met zoveel munten, en zijn vorm: afgeplat van boven
const BOX=[[-20.5,-9.6,-.035],[20.5,-10.4,.045]], LID=[0,1].map(k=>{ const [x,z,a]=BOX[k], d=SIDE; return [x+Math.sin(a)*d,z+Math.cos(a)*d,a]; });

/* ---------- de hoop op tafel ----------
   Hoogte van het goud op een plek bij een hoop met straal s. Rond de bakken blijft een kuil open, zodat je de pizza's altijd ziet; -1 is verboden terrein. */
const heart=s=>HEART+22*Math.exp(-s/18), away=(x,z,k=1,pad=0)=>Math.hypot(Math.max(0,Math.abs(x)-40.8*k-pad),Math.max(0,Math.abs(z+10)-19.8*k-pad)), lift=(x,z,d)=>3.2+d*(.34+.26*smooth(14,-6,z));
const field=(x,z,s)=>{ const d=away(x,z), e=Math.min(WIDE-Math.abs(x),FRONT-z,z-BACK,Math.hypot(x+62,z+33)-6.4,Math.hypot(x-62,z+34)-12); if (d<=0||e<=.8) return -1; return Math.min(s*K*hill(Math.hypot(x/1.12,(z-heart(s))/.95)/s),lift(x,z,d),.3+.8*e); };

/* ---------- plek van elke munt ----------
   De eerste 480 staan in stapels van tien: op de kleppen, daarna op tafel. De rest wordt erop gestort; wat naast de tafel valt, rolt over de vloer. */
const SLOTS=(()=>{ const on=[]; for (const [u,v] of [[-1,2],[9,3],[-10,1],[4,-5],[-5,-6.5],[12,-6],[2,10.5],[-7,10],[-12.5,-9],[10.5,11.5],[0,-13],[-14,10.5]]) for (const k of [0,1]) { const [x,z,a]=LID[k], s=k?-1:1; on.push([x+u*s*Math.cos(a)+v*Math.sin(a),z+v*Math.cos(a)-u*s*Math.sin(a),.66]); }
  for (let i=0; i<24; i++) { const s=i%2?1:-1, r=i>>1; on.push(r<8?[s*(45+6.4*(r%2)+.8*rnd(i)),40-(r>>1)*8.4+2*rnd(i+5),.27]:[s*(6+(r-8)*8.5),52.5+1.6*rnd(i),.27]); } return on; })();
const spot=(i,o)=>{ // zet het hulpvoorwerp op zijn plek; geeft terug hoe licht de munt is
  if (i<NEAT) { const s=Math.floor(i/10), l=i%10, [x,z,y]=SLOTS[s]; o.position.set(x+(rnd(i)-.5)*.34,y+THICK*(l+.5)+.02,z+(rnd(i+9)-.5)*.34); o.rotation.set(0,rnd(i+2)*tau*(l?1:.02)+(l?0:.12),0); return .92+.10*rnd(i+4); }
  const k=i-NEAT, s=Math.min(LAST,wide(k)*1.15); let x=0, z=0, y=-1; if (rnd(i+61)>.30*smooth(300,9000,k)) for (let t=0; t<6&&y<0; t++) { const q=Math.sqrt((i*.7548776662+.02+t*.381)%1)*.99, a=i*2.39996+.6*rnd(i)+t*1.3; x=Math.sin(a)*q*s*1.12; z=heart(s)+Math.cos(a)*q*s*.95; y=field(x,z,s); }
  if (y<0) { const side=rnd(i+3), far=rnd(i+6)**1.3*(1+1.1*rnd(i+8)**4); if (side<.66) { x=(rnd(i)-.5)*2*(66+60*far); z=30+110*far; } else { x=(side<.83?-1:1)*(WIDE+4+60*far); z=-40+150*rnd(i); } for (const u of [-74,74]) for (const v of [-37,55]) if (Math.max(Math.abs(x-u),Math.abs(z-v))<7.6) z=v+(z<v?-1:1)*(7.8+2*rnd(i+2)); o.position.set(x,FLOOR+THICK*(.5+rnd(i+8)*Math.min(3,k/4000)*(1-far)),z); o.rotation.set((rnd(i+5)-.5)*.30,rnd(i)*tau,(rnd(i+7)-.5)*.30); return .72+.2*rnd(i); }
  lean(x,z,s,.62,i); o.position.set(x,Math.max(.62,y+(rnd(i+3)-.35)*.5),z); o.quaternion.setFromUnitVectors(UP,N).multiply(TURN.setFromAxisAngle(UP,i*1.7)); return .80+.24*rnd(i+13);
}, UP=V(0,1,0), N=V(), TURN=new THREE.Quaternion();
const lean=(x,z,s,wild,i)=>{ const y=Math.max(0,field(x,z,s)), d=v=>Math.max(-1.2,Math.min(1.2,(y-(v<0?y:v))/2)); return N.set(d(field(x+2,z,s))+(rnd(i+5)-.5)*wild,1,d(field(x,z+2,s))+(rnd(i+9)-.5)*wild).normalize(); };

/* ---------- schat en planeet ----------
   Boven de twaalfduizend tekenen we alleen de buitenste laag. Tot honderdduizend ligt het goud op en om de tafel; pas daarna rijst er een berg onder. u loopt van 0 bovenop tot 1 aan de rand of de zuidpool. */
const BALL=230, DESK=3700;
// Hoeveel lagen munten er op een plek van de vloer liggen; onder het blad kruipt het langzaam naar binnen.
const carpet=(x,z,l)=>{ const k=clamp((l-4.08)/.92), side=Math.max(0,Math.abs(x)-WIDE), out=Math.max(0,z-46), deep=Math.min(46-z,WIDE-Math.abs(x),z+110), rough=.75+.5*Math.sin(x*.071+1.3*Math.sin(z*.053))*Math.sin(z*.083+x*.021); return mix(1.25,4.6,k)*rough*Math.exp(-(out/95+side/75)*mix(1.25,.55,k))*(deep>0?mix(Math.exp(-deep/16),1,k*k*.8):1); };
function hoard(n,l) {
  const S=wide(n-10500)*1.18, R=Math.max(1,wide(n-1e5)*1.18*smooth(4.95,5.5,l)), H=R*K*1.1, g=smooth(5.7,6.7,l), grow=mix(1,2.7,smooth(5,6.7,l)), RR=Math.max(R,170), layer=(x,z)=>carpet(x,z,l), floor=(x,z)=>FLOOR+Math.max(H*hill(Math.hypot(x,z-HEART)/R),(layer(x,z)-.9)*2.3), box=Math.max(0,floor(0,-10)-1.5), top=Math.max(box,FLOOR+H), out=floor(WIDE,FRONT)>1;
  const high=(x,z,pad=0)=>{ const f=pad?floor(x,z):Math.max(FLOOR+.4,floor(x,z)); if (f<=0&&!out) return f; const d=away(x,z,grow,pad); return Math.min(f,box+(d<=0?-1.2-pad*.3:lift(x,z,d))); };
  const at=(u,a,v,pad=0)=>{ const r=RR*Math.sqrt(u), x=Math.sin(a)*r, z=HEART+Math.cos(a)*r, y=high(x,z,pad); if (!g) return v.set(x,y,z); const b=Math.acos(1-2*u), s=Math.sin(b)*BALL; return v.set(mix(x,Math.sin(a)*s,g),mix(y,top-BALL+Math.cos(b)*BALL,g),mix(z,HEART+Math.cos(a)*s,g)); };
  return { R,H,S,layer,g,top,at,high,grow,box,out,floor };
}

const SKY=`uniform sampler2D uGrit; uniform float uSpace, uTime; ${HEX} vec3 heaven(vec3 d){
  vec3 room=mix(hex(34.,14.,12.),hex(70.,32.,22.),smoothstep(-.5,.3,d.y)); if (uSpace<.001) return room;
  vec3 c=mix(hex(14.,8.,34.),hex(58.,22.,58.),smoothstep(-.7,.8,d.y+.25*d.x)); vec2 m=vec2(atan(d.x,-d.z)*.3,d.y*.8); c+=hex(150.,60.,80.)*.35*smoothstep(.48,.75,texture2D(uGrit,m).r*.6+texture2D(uGrit,m*2.3).g*.4);
  vec3 a=abs(d); vec2 g=(a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z)*46., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), e=fract(b*91.7); c+=vec3(1.,.93,.82)*smoothstep(.09,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.35+b*b*b))*step(.70,b)*(.75+.25*sin(uTime*1.1+b*60.)); return mix(room,c,uSpace); }\n`;

let shapes;
export function takeaway(root,kit,item) {
  const scene=root.parent, { group,mesh }=kit, num=(v=0)=>({ value:v }), U={ uGrit:{ value:grit() },uTime:num(),uSag:num(),uSteam:num(1),uSpace:num() };
  shapes??={ pies:[pie(1),pie(0)],tray:tray(),lid:lid(),coins:[coinShape(36,true),coinShape(16,false),coinChip()] };
  dome(root,SKY,U); mood(root,{ sky:.62,skyColor:'#ffd9ae',groundColor:'#5a2a1c',key:2.9,keyColor:'#ffe2ba',rim:1.2,rimColor:'#ff8a3c' });
  const [hemi,sun,back]=scene.children.filter(o=>o.isLight); back.position.set(-3,3.2,-9); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.35; sun.shadow.radius=4; Object.assign(sun.shadow.camera,{ near:10,far:700 }); scene.add(sun.target);
  const ember=new THREE.PointLight('#ff7a2a',2600,300,1.7); ember.position.set(-34,16,-112); root.add(ember);

  const room=group(root), desk=group(room); desk.add(table(U),props(U)); room.add(kitchen(U));
  const puck=new THREE.CylinderGeometry(16.2,16.6,2.4,28), dim=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false });
  const skin=matte({ roughness:.82 }), crust=matte({ roughness:.62 }), boxes=BOX.map(([x,z,a],k)=>{
    const g=group(root), flap=group(g,0,.02,SIDE/2+.25), parts=[mesh(g,shapes.tray,skin),mesh(g,shapes.pies[k],crust,0,.75,0),mesh(flap,shapes.lid,skin)]; for (const m of parts) m.castShadow=m.receiveShadow=true; parts[1].castShadow=false; const hat=mesh(g,puck,dim,0,1.6,0); hat.castShadow=true; // een platte schijf werpt de schaduw van de pizza
    const mark=stamp(); mark.position.set(0,.40,SIDE/2+.4); mark.rotation.y=k?-.10:.12; flap.add(mark); if (item.signs) for (const [m,u,v] of k?[['÷',-12.6,7.5],['=',12.6,30]]:[['+',-12.6,30],['×',12.6,7.5]]) { const q=kit.sign(flap,'#96512a',m,u,.45,v,6.2,.5); q.rotation.x=-Math.PI/2; }
    const fume=steam(U,x,z); g.add(fume); return { g,flap,x,z,a,fume }; });

  /* ---------- munten ---------- */
  const metal=[gold(U),gold(U,true)], store=new THREE.InstancedBufferAttribute(new Float32Array(MAX*16),16), tones=new THREE.InstancedBufferAttribute(new Float32Array(MAX*3),3), piles=shapes.coins.map((geo,i)=>{ const m=new THREE.InstancedMesh(geo,metal[i>>1],1); m.instanceMatrix=store; m.instanceColor=tones; m.frustumCulled=false; m.receiveShadow=true; m.count=0; root.add(m); return m; });
  const o=new THREE.Object3D(), full=new Float32Array(MAX*16), hue=new Float32Array(MAX), put=(i,b)=>{ o.updateMatrix(); o.matrix.toArray(full,i*16); hue[i]=b; };
  // Alleen munten die je kunt zien gaan naar de grafische kaart; wat diep in de hoop ligt, telt wel mee maar wordt niet getekend.
  const flush=(count,buried)=>{ const to=store.array, tone=tones.array; let j=0; for (let i=0; i<count; i++) { const a=i*16; if (!hue[i]||buried?.(full[a+12],full[a+13],full[a+14])) continue; for (let q=0; q<16; q++) to[j*16+q]=full[a+q]; const b=hue[i]; tone[j*3]=b; tone[j*3+1]=b*(.95+.05*rnd(i)); tone[j*3+2]=b*.94; j++; } store.needsUpdate=tones.needsUpdate=true; show(count,j); };
  let laid=0, mode='', drawn=-1; o.scale.setScalar(1);
  function pour(n) { // precies zoveel munten; de laatste valt nog
    if (n===drawn) return; const end=Math.ceil(n-1e-6); if (mode!=='los') { mode='los'; laid=0; } o.scale.setScalar(1); const from=Math.max(0,Math.min(laid,end)-1); for (let i=from; i<end; i++) { const b=spot(i,o), k=clamp(n-i); if (k<1) o.position.y+=(1-k)**2*9; put(i,b); } laid=end; drawn=n; mode='los'; const s=Math.min(LAST,wide(end-NEAT)*1.15); bed.visible=end>NEAT+400; if (bed.visible) knead(s); flush(end,end>NEAT+400?(x,y,z)=>y>-1&&field(x,z,s)-y>3.2:null);
  }
  function show(count,seen) { const pick=count<=90?0:count<=1300?1:2; piles.forEach((m,i)=>{ m.visible=i===pick&&count>0; m.count=seen; m.castShadow=count<=3600; }); }
  // De kern onder de losse munten van een schat.
  const RINGS=44, SPAN=72, P=new THREE.BufferAttribute(new Float32Array((RINGS+1)*(SPAN+1)*3),3), Q=new THREE.BufferAttribute(new Float32Array((RINGS+1)*(SPAN+1)*2),2), core=new THREE.BufferGeometry(), idx=[]; core.setAttribute('position',P); core.setAttribute('uv',Q); for (let i=0; i<RINGS; i++) for (let j=0; j<SPAN; j++) { const p=i*(SPAN+1)+j, q=p+SPAN+1; idx.push(p,q,p+1,p+1,q,q+1); } core.setIndex(idx);
  const hide=hoardSkin();
  const lump=new THREE.Mesh(core,hide); lump.frustumCulled=false; lump.castShadow=lump.receiveShadow=true; lump.visible=false; root.add(lump);
  // Het goud op tafel krijgt zijn eigen kern.
  const slab=new THREE.PlaneGeometry(WIDE*2-3,FRONT-BACK-3,54,36).rotateX(-Math.PI/2).translate(0,0,(FRONT+BACK)/2), SP=slab.attributes.position, SU=slab.attributes.uv; for (let i=0; i<SP.count; i++) SU.setXY(i,SP.getX(i)*.016,SP.getZ(i)*.016);
  let kneaded=-1; const knead=s=>{ if (s===kneaded) return; kneaded=s; for (let i=0; i<SP.count; i++) { const x=SP.getX(i), z=SP.getZ(i); let y=9; for (const [u,v] of [[0,0],[3,0],[-3,0],[0,3],[0,-3]]) y=Math.min(y,field(x+u,z+v,s)); SP.setY(i,Math.max(-.6,y-1.1)); } SP.needsUpdate=true; slab.computeVertexNormals(); }; const bed=new THREE.Mesh(slab,hoardSkin(U)); bed.castShadow=bed.receiveShadow=true; bed.visible=false; desk.add(bed);
  const A=V(), B=V(), C=V(), D=V();
  function heap(n,l) {
    const key=l.toFixed(2); if (mode===key) return; mode=key; drawn=-1; const h=hoard(n,l), { g,at }=h, size=mix(1,2.05,smooth(4.3,6.7,l))*(h.out?1:1.07), sink=.9*size, total=h.out?11000:9000;
    for (let i=0; i<=RINGS; i++) for (let j=0; j<=SPAN; j++) { const u=(i/RINGS)**1.7, a=j/SPAN*tau; at(Math.min(1,u),a,A,5+h.R*.03); const q=i*(SPAN+1)+j; P.setXYZ(q,A.x,A.y-sink,A.z); Q.setXY(q,A.x*.016+A.y*.004,A.z*.016+A.y*.009); } P.needsUpdate=Q.needsUpdate=true; core.computeVertexNormals();
    for (let i=0; i<total; i++) { if (i<DESK&&!h.out) { let x=0, z=0, y=-1; for (let t=0; t<8&&y<0; t++) { x=(((i*.7548776662+t*.317)%1)*2-1)*(WIDE-1); z=BACK+1+((i*.5698402910+t*.531)%1)*(FRONT-BACK-2); y=field(x,z,LAST); } const f=h.high(x,z), rim=Math.hypot(x/1.12,(z-HEART)/.95)/LAST; if (y>=0&&f<y) { if (rnd(i+31)>mix(clamp((1.02-rim)/.22),1,smooth(4.08,5,l))) { hue[i]=0; continue; } lean(x,z,LAST,.62,i); o.scale.setScalar(1); o.position.set(x,Math.max(.62,y+(rnd(i+3)-.35)*.6),z); o.quaternion.setFromUnitVectors(UP,N).multiply(TURN.setFromAxisAngle(UP,i*1.7)); put(i,.80+.24*rnd(i+13)); continue; } }
      const u=(i*.7548776662+.01)%1, a=(i*.5698402910)%1*tau, e=.004; at(u,a,A); if (!g&&A.y<FLOOR+4&&rnd(i+21)>h.layer(A.x,A.z)&&Math.hypot(A.x,A.z-HEART)>h.R) { hue[i]=0; continue; } at(Math.min(1,u+e),a,B).sub(A); at(u,a+.03,C).sub(A); D.crossVectors(B,C); if (D.lengthSq()<1e-9) D.set(0,1,0); D.normalize(); if (h.box<=0&&g<=0&&away(A.x,A.z)<=0) A.y=Math.min(A.y,-9); if (g<.5?D.y<0:D.dot(C.set(A.x,A.y-(h.top-BALL),A.z-HEART))<0) D.negate(); if (D.y*.39+D.z*.92<-.12||!g&&A.z<-98&&A.y<-20) { hue[i]=0; continue; } D.x+=(rnd(i+5)-.5)*.75; D.y+=(rnd(i+7)-.5)*.35; D.z+=(rnd(i+9)-.5)*.75; D.normalize(); o.position.copy(A).addScaledVector(D,(rnd(i+3)-.45)*size); o.quaternion.setFromUnitVectors(UP,D).multiply(TURN.setFromAxisAngle(UP,i*1.7)); o.scale.setScalar(size); put(i,.80+.24*rnd(i+13)); }
    laid=0; flush(total); return h;
  }

  const view=lens(scene,item,{ near:5,far:4000,room:.95 });
  let n=0, first=true; const s={ n:0,l:0,on:0 };
  return { width:6,height:5,dir:[0,.6,1],look:[0,0,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), go=(key,to,speed)=>{ s[key]+=(to-s[key])*glide(dt,speed); if (Math.abs(to-s[key])<.002) s[key]=to; }; go('l',lg,4); go('on',n?1:0,4);
      const l=s.l, top4=Math.log10(MAX), big=l>top4+.001, calmly=Math.min(n,MAX); if (big) s.n=MAX; else { s.n+=(calmly-s.n)*glide(dt,5); if (Math.abs(s.n-calmly)<Math.max(.02,calmly*.0004)) s.n=calmly; }
      const now=10**l, h=big?hoard(now,l):null, g=h?h.g:0; if (big) heap(now,l); else pour(s.n);
      const sag=8.5*smooth(2.3,4,Math.log10(Math.max(1,s.n))); U.uSag.value=sag*(1-smooth(0,14,h?h.box:0)); U.uTime.value=t; U.uSpace.value=smooth(.0,.35,g);
      lump.visible=big; room.visible=g<.04; desk.visible=!h||!h.out; if (big) { bed.visible=true; knead(LAST); } ember.intensity=room.visible?2600*(.86+.10*Math.sin(t*9.1)+.08*Math.sin(t*14.7+1)):0;

      // De dozen staan op tafel tot de berg eronder komt en ze optilt.
      const grow=h?h.grow:1; boxes.forEach((b,k)=>{ const { g:G,flap }=b; const x=b.x*grow, z=-10+(b.z+10)*grow+34*(h?h.g:0), dip=U.uSag.value*(1-(b.x/82)**2); let y=.27-dip, nx=-2*U.uSag.value*b.x/6724, nz=0;
        if (big&&h.box>0) { y=mix(h.box,h.top+2.4-(x*x+(z-HEART)**2)/(2*BALL),g); nx=g*x/BALL*.55; nz=g*.24; y+=7*g; if (!h.out) { y=Math.max(y,.27-dip); } } flap.visible=!big;
        N.set(nx,1,nz).normalize(); G.position.set(x,y,z); G.quaternion.setFromUnitVectors(UP,N).multiply(TURN.setFromAxisAngle(UP,b.a)); G.scale.setScalar(grow); b.fume.rotation.y=-b.a; });
      U.uSteam.value=1-.6*g;

      // Kader: eerst de twee dozen, dan de tafel, dan de vloer, dan de berg, dan de planeet.
      const slim=smooth(1.05,.72,view.wide), thin=smooth(.82,.48,view.wide), out=smooth(3.05,3.95,l), far=smooth(4.05,4.6,l); view.tilt=mix(mix(.42,.60,slim),mix(.40,.56,thin),out)*(1-.2*g)+.06*far*(1-g); view.turn=.035*Math.sin(t*.16)+(g>.5?0:0); view.used=0;
      if (g<.999) { const w=mix(41+15*smooth(2.24,2.44,l),mix(mix(88,74,slim),47,thin),out), low=mix(0,FLOOR+27,out), y=boxes[0].g.position.y; view.put(-w,mix(4,-2,out),mix(-28,-20,out)); view.put(w,mix(4,-2,out),mix(-28,-20,out)); const v=mix(80,40,thin); view.put(-mix(38,v,out),low,mix(46,70,out)); view.put(mix(38,v,out),low,mix(46,70,out)); view.put(0,Math.max(mix(24,12,slim),y+22),-30);
        if (big) { const R=Math.min(h.S,300)*mix(.9,.78,far)*mix(1,.55,thin); view.put(-R,FLOOR+10,HEART+R*.25); view.put(R,FLOOR+10,HEART+R*.25); view.put(0,FLOOR,HEART+R*.8); view.put(0,Math.max(4,h.top)+32,-14); } }
      if (g>0) { const Cc=Math.cos(view.tilt), Ss=Math.sin(view.tilt), r=BALL*mix(.8,1.06,g), y0=h.top-BALL; for (let i=0; i<8; i++) { const a=i/8*tau; view.put(Math.cos(a)*r,y0+Math.sin(a)*r*Cc,HEART-Math.sin(a)*r*Ss); } view.put(0,h.top+30*grow,0); }
      const reach=big?mix(150,330,smooth(4.2,5.8,l)):mix(62,120,out); if (sun.shadow.camera.right!==reach) { Object.assign(sun.shadow.camera,{ left:-reach,right:reach,top:reach,bottom:-reach }); sun.shadow.camera.updateProjectionMatrix(); }
      sun.target.position.set(0,big?-30:-10,8); sun.position.copy(sun.target.position).addScaledVector(KEY,360); hemi.intensity=mix(.75,1.0,g); sun.intensity=mix(2.7,3.0,g);
    } };
}
