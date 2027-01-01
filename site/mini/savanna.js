// De savanne aan het eind van de dag. De gok is de maaltijd: één kilo is één treurig takje, de hoop groeit sneller dan echt en komt boven hem uit.
import * as THREE from 'three';
import { makeTusker, tuskerPieces, tuskerSkin } from '../elephant.js';
import { V, rnd, clamp } from '../worlds.js';
import { noise } from '../clay.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { herds, sectors, slicesOf } from './sectors.js';
import { air, heaven, plain, grasses, trees, earth, leafy, sprig, branch, tuft, hills, veldPieces } from './bushveld.js';

const SPOT=V(.35,0,-.35), YAW=-.92, WAY=V(Math.sin(YAW),0,Math.cos(YAW));
const SUNLIT=V(-.90,.40,-.06).normalize();
const FEW=12, HIGH=4000;          // tot hier losse takken; hierboven staat hij erop
const mix=(a,b,k)=>a+(b-a)*k;

/* Straal en hoogte van de hoop in meters. Hij groeit sneller dan echt, tot ver boven de olifant; daarna steeds langzamer door. */
function heapOf(n) {
  if (n<=FEW) return [0,0];
  const h=.34*(Math.min(n,HIGH)/FEW)**.53, k=smooth(3.5,9,Math.log10(n));
  return [h*1.42+18*k,h+5*k];
}

// Bobbels uit een tabel die zich herhaalt: de hoop verandert soms elk beeldje, dan is echte ruis te traag.
const GRID=64, bumps=new Float32Array(GRID*GRID);
function bump(x,z) {
  if (!bumps[0]) for (let j=0; j<GRID; j++) for (let i=0; i<GRID; i++) {
    const at=(a,b)=>noise(a*.5,3,b*.5), u=i/GRID, v=j/GRID; // de randen lopen in elkaar over
    bumps[j*GRID+i]=(at(i,j)*(1-u)+at(i-GRID,j)*u)*(1-v)+(at(i,j-GRID)*(1-u)+at(i-GRID,j-GRID)*u)*v-.5||1e-6;
  }
  x*=2; z*=2; const i=Math.floor(x), j=Math.floor(z), u=x-i, v=z-j, M=GRID-1, a=(j&M)*GRID, b=(j+1&M)*GRID, p=i&M, q=i+1&M;
  return (bumps[a+p]*(1-u)+bumps[a+q]*u)*(1-v)+(bumps[b+p]*(1-u)+bumps[b+q]*u)*v;
}

// Buik: dezelfde huid, met een tweede stand waarin het lijf ronder is. Onder nul wordt hij juist slank.
let round;
function rounded() {
  if (round) return round;
  const g=tuskerSkin().clone(), P=g.attributes.position, B=g.attributes.skinIndex, W=g.attributes.skinWeight, to=new Float32Array(P.count*3);
  for (let i=0; i<P.count; i++) {
    let leg=0; for (let k=0; k<4; k++) { const b=B.array[i*4+k]; if (b) leg+=W.array[i*4+k]; }
    const x=P.getX(i), y=P.getY(i), z=P.getZ(i), k=(1-clamp(leg))*smooth(1.0,.25,z)*smooth(-1.75,-.75,z)*smooth(2.95,2.1,y);
    to[i*3]=x*.46*k; to[i*3+1]=Math.min(0,y-2.0)*.52*k; to[i*3+2]=0;
  }
  const full=g.clone(), Q=full.attributes.position; for (let i=0; i<P.count; i++) Q.setXYZ(i,P.getX(i)+to[i*3],P.getY(i)+to[i*3+1],P.getZ(i));
  const flat=g.clone(); flat.computeVertexNormals(); full.computeVertexNormals();
  const n=full.attributes.normal.array.map((v,i)=>v-flat.attributes.normal.array[i]);
  g.morphAttributes.position=[new THREE.BufferAttribute(to,3)]; g.morphAttributes.normal=[new THREE.BufferAttribute(n,3)]; g.morphTargetsRelative=true;
  return round=g;
}
function belly(skin) {
  skin.geometry=rounded(); skin.updateMorphTargets();
  return v=>{ skin.morphTargetInfluences[0]=v; };
}

// Een rekenteken van opgedroogde modder dat de ronding van zijn huid volgt. Alleen voor het startscherm.
function mud(skin,mark,y,z,size,turn) {
  const P=skin.attributes.position, near=[]; for (let i=0; i<P.count; i++) if (P.getX(i)>.2&&Math.hypot(P.getY(i)-y,P.getZ(i)-z)<size) near.push([P.getX(i),P.getY(i),P.getZ(i)]);
  // De buitenste huid op deze plek, zacht gemiddeld.
  const out=(Y,Z)=>{ let a=0,b=0; for (const p of near) { const w=Math.exp(-((p[1]-Y)**2+(p[2]-Z)**2)/.0032+p[0]*9); a+=w*p[0]; b+=w; } return a/b+.012; };
  const pos=[], idx=[], shape=(cx,cy,w,h,spin)=>{ // een staaf met ronde, wat rafelige uiteinden
    const at=pos.length/3, N=14, M=4;
    for (let i=0; i<=N; i++) for (let j=0; j<=M; j++) { const u=i/N*2-1, v=j/M*2-1, k=Math.sqrt(1-Math.abs(u)**7)*(.9+.2*rnd(i*3+j+w*50)), X=cx+u*w/2, Y=cy+v*h/2*k, c=Math.cos(spin+turn), s=Math.sin(spin+turn), Q=y+X*s+Y*c, R=z-(X*c-Y*s); pos.push(out(Q,R),Q,R); if (i<N&&j<M) { const a=at+i*(M+1)+j; idx.push(a,a+M+1,a+1,a+1,a+M+1,a+M+2); } }
  }, t=size*.21;
  if (mark!=='÷') { shape(0,0,size,t,mark==='×'?Math.PI/4:0); shape(0,0,size,t,mark==='×'?-Math.PI/4:Math.PI/2); }
  else { shape(0,0,size,t,0); shape(0,size*.34,t*1.15,t*1.15,0); shape(0,-size*.34,t*1.15,t*1.15,0); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g,new THREE.MeshStandardMaterial({ color:'#c9a681',roughness:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4 }));
}

export function* savanna(root,kit,item) {
  const scene=root.parent;
  heaven(root);
  mood(root,{ sky:1.35,skyColor:'#d9c9e6',groundColor:'#b98352',key:9.5,keyColor:'#ffb968',rim:1.25,rimColor:'#ffd9c2' });
  const [,sun,fill]=scene.children.filter(o=>o.isLight);
  fill.position.set(-3.5,5,9);
  sun.castShadow=true; sun.shadow.mapSize.set(1536,1536); sun.shadow.bias=-.0008; sun.shadow.normalBias=.03; sun.shadow.radius=4; scene.add(sun.target);

  yield; sectors(plain(root),slicesOf(12));
  yield; trees(root,[[-15,-27,1.1,.4],[12.5,-27,1.1,2],[-24,-40,1.05,1],[3,-52,1,3.1],[25,-46,1.2,.2],[-46,-66,1.1,2.4],[-13,-70,1,1.9],[44,-74,1.2,.9],[17,-88,1,2.7]]);
  yield; herds(grasses(root,7800,(x,z)=>{ const d=Math.hypot(x-SPOT.x,z-SPOT.z); return clamp(smooth(6.5,2.2,d)*.95+smooth(1.5,3.5,z)*smooth(9,4,Math.abs(x))*.55); }),slicesOf(14),.5);

  yield; const range=hills(root); yield;
  const beast=makeTusker(), body=beast.g, skins=body.children.filter(m=>m.isSkinnedMesh), swell=belly(skins[0]);
  body.position.copy(SPOT); body.rotation.y=YAW; root.add(body);
  body.traverse(m=>{ if (m.isMesh) m.castShadow=m.receiveShadow=true; });
  if (item.signs) for (const [mark,y,z,size,turn] of [['+',2.02,-.36,.3,.1],['÷',1.9,-1.08,.27,-.1],['×',1.47,.74,.2,.08]]) body.add(mud(skins[0].geometry,mark,y,z,size,turn));
  const green=leafy({ glow:.42,misty:.12 }), bite=new THREE.Mesh(tuft(),green); bite.castShadow=true; beast.trunk.tip.add(bite);
  bite.rotation.x=Math.PI/2; bite.position.set(0,-.02,.03);

  yield;
  /* De hoop: een vaste huid van blad met losse plukken en takken erop. */
  const RINGS=34, SPAN=72, geo=new THREE.BufferGeometry(), skin=new THREE.Mesh(geo,earth(true,.12)), idx=[];
  geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array((RINGS+1)*SPAN*3),3));
  for (let i=0; i<RINGS; i++) for (let j=0; j<SPAN; j++) { const p=i*SPAN+j,q=i*SPAN+(j+1)%SPAN; idx.push(p,p+SPAN,q,q,p+SPAN,q+SPAN); }
  geo.setIndex(idx); skin.frustumCulled=false; skin.castShadow=skin.receiveShadow=true; root.add(skin);
  const heap=(g,most,mat=green)=>{ const m=new THREE.InstancedMesh(g,mat,most); m.count=0; m.frustumCulled=false; m.castShadow=m.receiveShadow=true; root.add(m); return m; };
  const PLUKS=1500, STICKS=44, pluks=heap(sprig(),PLUKS,leafy({ glow:.42,quick:true,misty:.12 })), sticks=heap(branch(),STICKS), o=new THREE.Object3D(), tint=new THREE.Color(), up=V(0,1,0), nrm=V(), spin=new THREE.Quaternion();
  const TINTS=['#ffffff','#e9f5c4','#fff0b4','#cfe8b8','#f4ffd8','#ffe7a6'].map(c=>new THREE.Color(c));
  // De voorste plukken eerst: wat daarachter verdwijnt hoeft de videokaart dan niet te tekenen.
  let order=[];
  const depth=i=>Math.cos(i*2.39996)*Math.sqrt(i+.5), front=count=>{
    if (order.length===count) return;
    order=Array.from({ length:count },(_,i)=>i).sort((a,b)=>depth(b)-depth(a));
    order.forEach((i,slot)=>pluks.setColorAt(slot,TINTS[Math.floor(rnd(i+2)*6)])); pluks.instanceColor.needsUpdate=true;
  };
  front(PLUKS);
  for (let i=0; i<STICKS; i++) sticks.setColorAt(i,TINTS[i%6]);

  let n=0, r=0, h=0, top=0, seen='', cx=0, cz=0, first=true;
  const height=(x,z)=>{
    const dx=x-cx, dz=z-cz, d=Math.hypot(dx,dz)||1e-6, edge=r*(1+.26*bump(dx/d*1.3+5,dz/d*1.3+3)), q=d/edge;
    if (q>=1) return -.12*Math.min(1,(q-1)*4);
    const k=1-q*q; return h*k**1.5+bump(x*1.3,z*1.3)*Math.min(.55,r*.16)*Math.min(1,k*2.2)+bump(x*.33+7,z*.33+8)*Math.max(0,r-6)*.15*Math.min(1,k*1.6)*smooth(2.4,6,Math.hypot(x-SPOT.x,z-SPOT.z));
  };
  const slope=(x,z)=>{ const e=.12+r*.02; return nrm.set(height(x-e,z)-height(x+e,z),2*e,height(x,z-e)-height(x,z+e)).normalize(); };
  function pile(few) {
    skin.visible=pluks.visible=r>.05;
    if (r>.05) {
      const P=geo.attributes.position;
      for (let i=0,k=0; i<=RINGS; i++) for (let j=0; j<SPAN; j++,k++) { const d=r*1.14*(i/RINGS)**.9, a=j/SPAN*tau, x=cx+Math.sin(a)*d, z=cz+Math.cos(a)*d; P.setXYZ(k,x,height(x,z),z); }
      P.needsUpdate=true; geo.computeVertexNormals();
      const R=Math.min(r,17), mx=mix(cx,SPOT.x,r>17?1:0), mz=mix(cz,SPOT.z,r>17?1:0), area=Math.PI*R*R, count=Math.min(PLUKS,Math.round(60+area/.0135)), size=clamp(1.9*Math.sqrt(area/count),.2+.07*Math.min(1,r/2),1.0);
      pluks.count=count; front(count);
      for (let slot=0; slot<count; slot++) {
        const i=order[slot], a=i*2.39996, d=R*1.03*Math.sqrt((i+.5)/count), x=mx+Math.sin(a)*d, z=mz+Math.cos(a)*d;
        o.position.set(x,Math.max(-.01,height(x,z)-size*.16),z); o.quaternion.setFromUnitVectors(up,slope(x,z)).multiply(spin.setFromAxisAngle(up,rnd(i+4)*tau)); o.scale.setScalar(size*(.75+.6*rnd(i+11))); o.updateMatrix(); pluks.setMatrixAt(slot,o.matrix);
      }
      pluks.instanceMatrix.needsUpdate=true;
    }
    // Eerst is elke tak een kilo; op een hoop liggen er een stel bovenop.
    sticks.count=few?few:STICKS;
    for (let i=0; i<sticks.count; i++) {
      const a=i*2.39996+.5, d=few?(i?.17*Math.sqrt(i)+.06:0):Math.min(r,9)*.95*Math.sqrt((i+.5)/STICKS), x=cx+Math.sin(a)*d, z=cz+Math.cos(a)*d;
      o.position.set(x,few?.03+.026*i:Math.max(.02,height(x,z))+.05,z);
      if (few) o.quaternion.identity(); else o.quaternion.setFromUnitVectors(up,slope(x,z));
      // De kale steel wijst naar buiten, dan zie je dat het afgebroken takken zijn.
      o.quaternion.multiply(spin.setFromAxisAngle(up,few?(i?rnd(i+6)*tau:.5):a+1.57+(rnd(i+6)-.5)*1.5)); o.scale.setScalar((few?1.15:1.05+.05*Math.min(r,9))*(.85+.3*rnd(i+1))); o.updateMatrix(); sticks.setMatrixAt(i,o.matrix);
    }
    sticks.instanceMatrix.needsUpdate=true;
  }

  /* De camera staat laag en past zich precies om dier en maaltijd, ook smal of naast de tekst.
     Elk punt legt een grens op aan afstand en midden; de strengste telt. */
  const pts=Array.from({ length:12 },()=>V()), view={ tilt:.13,used:0 }, F=V(), U=V(), eye=V(), look=V();
  scene.onBeforeRender=(_,scene2,c)=>{
    const tan=Math.tan(c.fov*Math.PI/360), v=c.view?.enabled&&c.view; let w=c.aspect*mix(1.2,.93,smooth(.4,.9,c.aspect)), tall=.92;
    if (v) { const H=v.fullHeight, px=v.fullWidth/2-v.offsetX, py=H/2-v.offsetY; w=(2*Math.min(px,v.fullWidth-px)-20)/H; tall=(2*Math.min(py,H-py)-20)/H; if (item.signs) { w*=.96; tall*=.94; } else w*=mix(1,.93,smooth(.5,.8,w)); }
    const X=tan*w, Y=tan*tall; F.set(0,view.tilt,1).normalize(); U.set(0,1,0).addScaledVector(F,-F.y).normalize();
    let l=-1e9,q=-1e9,b=-1e9,t=-1e9;
    for (let i=0; i<view.used; i++) { const p=pts[i], u=p.dot(U), f=p.dot(F); q=Math.max(q,p.x+X*f); l=Math.max(l,-p.x+X*f); t=Math.max(t,u+Y*f); b=Math.max(b,-u+Y*f); }
    const d=Math.max((q+l)/(2*X),(t+b)/(2*Y));
    look.set((q-l)/2,0,0).addScaledVector(U,(t-b)/2); eye.copy(look).addScaledVector(F,d);
    c.position.copy(eye); c.lookAt(look); c.near=.2; c.far=420; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    // De zon hangt links achter hem, waar het vrije stuk beeld ook ligt.
    air.sun.value.set(-Math.min(.40,X*.7),.085+.03*smooth(.5,.2,X),-1).normalize();
  };

  const s={ r:0,h:0,on:0,few:0,sad:0,joy:0,fat:0,up:0,nod:0,wide:0,eat:0,sea:0 };
  return { width:6,height:5,dir:[0,.13,1],look:[0,1.6,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const k=glide(dt,4.5), [R,H]=heapOf(n), l=Math.log10(Math.max(1,n)), on=n>=HIGH?1:0, go=(key,to,q=k)=>{ s[key]+=(to-s[key])*q; if (Math.abs(to-s[key])<.0015) s[key]=to; };
      go('r',R); go('h',H); go('on',on);
      go('sad',n?1-smooth(.4,1.45,l):0); go('joy',n?smooth(1.5,4.2,l):0); go('fat',n?mix(-.5,1.5,smooth(0,5,l)):0); go('eat',n>5&&!on?1:0); go('up',on); go('sea',n?smooth(5,8,l):0);
      r=s.r; h=s.h;
      // De hoop ligt voor de slurf en groeit van hem af naar links achter. Wordt het een berg, dan staat hij op de top.
      const turn=smooth(.8,4,r), dx=mix(WAY.x,mix(-.93,-.82,smooth(2.5,6,r)),turn), dz=mix(WAY.z,mix(-.37,-.57,smooth(2.5,6,r)),turn), dl=Math.hypot(dx,dz), far=Math.max(r*(1+.07*smooth(2.5,6,r)),.5);
      cx=mix(SPOT.x+WAY.x*2.42+dx/dl*far,SPOT.x-.2,s.on); cz=mix(SPOT.z+WAY.z*2.42+dz/dl*far+.62*(1-smooth(.4,.9,r)),SPOT.z-.1,s.on);
      const few=n>0&&n<=FEW?n:0, key=[r.toFixed(3),h.toFixed(3),cx.toFixed(3),cz.toFixed(3),few].join();
      sticks.visible=n>0;
      if (key!==seen) { seen=key; pile(few); air.heap.value.set(cx,cz,r>.05?r:n?.5:0,0); }
      const ground=s.on>.001?Math.max(0,height(SPOT.x,SPOT.z)-.02):0; top=ground;
      body.position.y=ground;
      // Hap: slurf in de hoop, omhoog naar de mond, kauwen en weer terug. Stilstaand houdt hij de hap voor zijn mond.
      const beat=dt?(t*.135)%1:.5, tuck=s.eat*smooth(.26,.42,beat)*smooth(.8,.64,beat), held=s.eat*smooth(.2,.25,beat)*smooth(.62,.52,beat);
      bite.scale.setScalar(Math.max(1e-3,Math.max(held,s.on)*1.1)); bite.visible=held>.01||s.on>.4;
      air.green.value=s.sea; range.visible=s.sea>.01; range.scale.y=Math.max(.01,s.sea); range.position.y=-.4*(1-s.sea);
      swell(s.fat);
      beast.pose(0,0,s.up*.8,dt?t:.9,{ length:2.2,nod:s.sad*.27+s.eat*(.1-.12*tuck),look:mix(.17,-.06,s.sad),wide:mix(.32+s.joy*.5,-.6,s.sad),sway:1-.75*Math.max(s.sad,s.eat),tuck:tuck*.86 });
      // Wat er in beeld moet: kop, oor, rug, staart, slurf, poten en de maaltijd.
      let i=0; const put=(x,y,z)=>pts[i++].set(x,y,z), along=(f,y,side=0)=>put(SPOT.x+WAY.x*f+WAY.z*side,ground+y,SPOT.z+WAY.z*f-WAY.x*side), m=1.10*(1-s.on);
      along(1.7,3.45); along(2.95,1.7,.4); along(3.05,mix(.25,1.4,s.on),.2); along(-2.1,2.3); along(1.2,mix(0,.5,s.on),.6); along(-1.2,mix(0,.5,s.on),.6);
      put(mix(Math.min(-2.2,cx-r*m),-3.4-r*.13,s.on),ground*(1-s.on)+s.on*(ground-.5-h*.13),mix(cz+r*.3,0,s.on));
      put(mix(Math.min(-1.9,cx),SPOT.x,s.on),mix(h*1.06+.1,ground+4.3,s.on),mix(cz,0,s.on));
      put(mix(Math.min(-1.6,cx),SPOT.x,s.on),mix(-.05,ground-1.2-h*.13,s.on),mix(cz+Math.max(r*.95,.4),1.5,s.on));
      put(mix(2.6,3.6+r*.13,s.on),mix(1,ground,s.on),0);
      view.used=i; view.tilt=mix(.13,.09,s.on);
      // De schaduw volgt het dier en de hoop.
      const reach=clamp(6+r*.9,6,15), S=sun.shadow.camera; sun.target.position.set(mix(-r*.6,0,s.on),top*.6,0); sun.position.copy(sun.target.position).addScaledVector(SUNLIT,34);
      if (Math.abs(S.right-reach)>.05) { Object.assign(S,{ left:-reach,right:reach,top:reach,bottom:-reach,near:4,far:70 }); S.updateProjectionMatrix(); }
      air.time.value=dt?t:0;
    }};
}
savanna.pieces=[...tuskerPieces,rounded,...veldPieces];
