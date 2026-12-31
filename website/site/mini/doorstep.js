// Een huisje op Venus. Elke dag valt er een krant op de mat, en de zon kruipt ondertussen nauwelijks verder.
// Tot een paar honderd dagen ligt er een stapel, daarna een berg en op het laatst steekt alleen de antenne er nog bovenuit.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { noise } from '../clay.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { rnd } from '../worlds.js';
import { glide } from './flow.js';
import { ground, mood, follow } from './growth.js';
import { tau } from './kit.js';

const CREAM='#efe5cf', TEAL='#2f7274', DEEP='#1f4f55', BRASS='#d9a24c', IRON='#5b4c49', LIT='#ffdf94';
const at=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r];
const HOME=[-.72,-1.25], TURN=.2, BODY=1.36, DOOR=[HOME[0]+Math.sin(TURN)*2.05,HOME[1]+Math.cos(TURN)*2.05], POST=[1.72,-.2];

// Drukvast huisje: een ketel met een koepel, een rond raam en een deur als van een duikboot.
const cabin=()=>bake((g,{ lathe,disc,ball,rod,ring,box,curve,group,plate })=>{
  const s=(m,k=.45)=>shine(m,k);
  s(lathe(g,CREAM,[[1.3,.2],[BODY,.34],[BODY,1.98],[1.31,2.14],[1.13,2.48],[.82,2.74],[.42,2.9],[0,2.94]],72),.3);
  s(lathe(g,TEAL,[[1.34,.12],[1.52,.12],[1.55,.2],[1.52,.3],[1.41,.36],[1.4,.62],[BODY,.66]],72),.3);
  for (const [y,r] of [[.66,1.37],[1.99,1.365]]) { s(ring(g,TEAL,0,y,0,r,.045),.4).rotation.x=Math.PI/2; for (let i=0;i<40;i++) s(ball(g,BRASS,...at(i/40*tau,r+.035,y),.02),.6); }
  for (let i=0;i<8;i++) { const a=i/8*tau+.2; s(curve(g,'#dccfb4',[at(a,1.345,2.02),at(a,1.16,2.5),at(a,.83,2.77),at(a,.42,2.92)],.022),.3); }
  for (let i=0;i<6;i++) { const a=i/6*tau+.3; s(rod(g,IRON,at(a,1.42,.24),at(a,1.66,-.12),.06)); s(disc(g,IRON,...at(a,1.68,-.1),.16,.07,.13,18)); }
  // Deur in een koperen lijst, met een patrijspoort en een draaiwiel.
  const arch=(w,h)=>[[-w,0],[w,0],[w,h-w],...Array.from({ length:11 },(_,i)=>{ const a=(i+1)/12*Math.PI; return [Math.cos(a)*w,h-w+Math.sin(a)*w]; }),[-w,h-w]];
  const door=group(g,0,.36,1.3);
  s(plate(door,BRASS,arch(.6,1.72),.24,.03),.5).position.z=.04; plate(door,TEAL,arch(.5,1.6),.1,.03).position.set(0,.05,.18);
  s(ring(door,BRASS,0,1.16,.25,.2,.04),.6); s(disc(door,'#c98d3f',0,1.16,.24,.2,.03,.2,28),.7).rotation.x=Math.PI/2;
  s(ring(door,BRASS,0,.68,.3,.15,.024),.7); s(rod(door,BRASS,[0,.68,.2],[0,.68,.32],.035)); for (let i=0;i<4;i++) s(rod(door,BRASS,[0,.68,.3],[Math.cos(i*tau/4+.4)*.15,.68+Math.sin(i*tau/4+.4)*.15,.3],.015));
  s(box(door,BRASS,0,.36,.245,.4,.1,.03,.02),.6); box(door,DEEP,0,.36,.262,.31,.03,.01); for (const y of [.42,1.24]) s(box(door,BRASS,-.5,y,.22,.16,.1,.08,.02),.6);
  // Afdakje, stoep en mat.
  const roof=group(g,0,2.36,1.6); for (let i=0;i<9;i++) { const b=box(roof,i%2?CREAM:'#c4513a',(i-4)*.176,0,0,.178,.05,.78,.015); b.rotation.x=.42; box(roof,i%2?CREAM:'#c4513a',(i-4)*.176,-.19,.36,.178,.11,.035,.015); }
  for (const x of [-.7,.7]) s(rod(g,IRON,[x,2.2,1.88],[x,1.72,1.16],.022));
  box(g,'#8d8078',0,.09,1.98,1.7,.2,.98,.05); box(g,'#9b8c81',0,-.05,2.6,1.9,.16,.5,.05);
  box(g,'#7c4a2c',0,.205,2.02,1.12,.045,.62,.02); for (const z of [-.2,.2]) box(g,'#a9713f',0,.232,2.02+z,1.02,.01,.045);
  // Rond raam met gordijntjes.
  const w=group(g,...at(.86,1.36,1.32)); w.rotation.y=.86; s(ring(w,BRASS,0,0,.03,.33,.06),.6); disc(w,LIT,0,0,.02,.32,.03,.32,32).rotation.x=Math.PI/2; for (const q of [-1,1]) { const c=plate(w,'#c4513a',[[0,.3],[q*.13,.29],[q*.27,.15],[q*.3,-.05],[q*.17,-.02],[q*.06,.14]],.02,.006); c.position.z=.05; } box(w,BRASS,0,0,.05,.6,.03,.03); box(w,BRASS,0,0,.05,.03,.6,.03);
  for (let i=0;i<10;i++) s(ball(w,BRASS,Math.cos(i/10*tau)*.33,Math.sin(i/10*tau)*.33,.08,.018),.6);
  // Lamp naast de deur.
  s(curve(g,BRASS,[[-.82,1.72,1.06],[-.88,1.86,1.3],[-.9,1.84,1.46],[-.9,1.74,1.5]],.022),.6); s(lathe(g,TEAL,[[.03,0],[.06,-.03],[.15,-.12],[.13,-.12],[.0,-.04]],24)).position.set(-.9,1.75,1.5);
  // Schoorsteen, antenne en periscoop.
  s(disc(g,TEAL,0,2.98,0,.3,.14,.24,32)); for (const [x,z] of [[-.62,-.35]]) { s(disc(g,IRON,x,3.0,z,.13,.7,.13,20)); s(disc(g,IRON,x,3.42,z,.24,.12,.05,20)); }
  s(rod(g,'#8f8a92',[0,3,0],[0,5.05,0],.035)); for (const [y,l] of [[4.86,.26],[4.62,.38],[4.38,.5]]) s(rod(g,'#8f8a92',[-l,y,0],[l,y,0],.018)); s(ball(g,'#d8503d',0,5.1,0,.075),.7);
  s(curve(g,BRASS,[[.42,2.8,.1],[.42,3.5,.1],[.42,3.72,.14],[.42,3.8,.34]],.075),.6); s(disc(g,BRASS,.42,3.8,.4,.13,.14,.1,24),.6).rotation.x=Math.PI/2; s(disc(g,'#20303c',.42,3.8,.475,.095,.02,.095,24),1).rotation.x=Math.PI/2;
});
const mailbox=()=>bake((g,{ box,disc,rod,ring })=>{
  box(g,'#7a5136',0,.5,0,.13,1.25,.13,.02); box(g,'#7a5136',0,.94,.02,.12,.1,.6,.02);
  const s=(m,k=.45)=>shine(m,k); s(box(g,TEAL,0,1.12,0,.4,.26,.72,.02)); const top=s(disc(g,TEAL,0,1.24,0,.2,.72,.2,32)); top.rotation.x=Math.PI/2;
  s(disc(g,DEEP,0,1.24,.355,.17,.03,.17,28)).rotation.x=Math.PI/2; box(g,DEEP,0,1.12,.355,.34,.24,.03); s(rod(g,'#d8503d',[.215,1.2,.1],[.215,1.62,.1],.018)); s(box(g,'#d8503d',.215,1.56,.19,.02,.14,.2,.01));
});

// Kranten: gevouwen met een kop en een foto, of opgerold met een elastiekje.
const INK='#4a4650', PALE='#8f8a8a', PAGE='#f3ead8';
const folded=()=>bake((g,{ box,mesh })=>{
  box(g,PAGE,0,0,0,.44,.026,.32); box(g,'#dfd3bd',.005,-.018,.005,.43,.014,.31);
  const p=(c,x,z,w,d)=>mesh(g,new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),c,x,.0138,z); p(INK,0,-.128,.36,.03); p(PALE,0,-.1,.38,.006); p('#7c7c86',-.095,-.03,.17,.1); p(INK,.1,-.07,.17,.014);
  for (let i=0;i<4;i++) p(PALE,.1,-.045+i*.022,.17,.007); for (const x of [-.137,0,.137]) for (let i=0;i<4;i++) p(PALE,x,.045+i*.025,.115,.007);
});
const rolled=()=>bake((g,{ mesh })=>{
  const tube=(c,r,w,x,n,from=0,arc=tau)=>{ mesh(g,new THREE.CylinderGeometry(r,r,w,n,1,true,from,arc),c,x,0,0).rotation.z=Math.PI/2; }; tube(PAGE,.052,.42,0,12); tube('#c9503c',.0545,.018,.02,12);
  for (const s of [-1,1]) { mesh(g,new THREE.RingGeometry(.014,.052,12),'#d8ccb6',s*.21,0,0).rotation.y=s*Math.PI/2; mesh(g,new THREE.CircleGeometry(.014,8),'#6d6264',s*.2095,0,0).rotation.y=s*Math.PI/2; }
  // drukregels lopen in de lengte
  for (let k=0;k<9;k++) { const a=k/9*tau+.2; for (const x of [-.105,.115]) tube(k%4?PALE:INK,.0526,k%4?.13:.15,x,1,a,k%4?.09:.2); }
});

/* Laat de kranten één keer op de mat vallen en onthoud waar ze terechtkomen.
   Elke krant kiest uit een paar plekken de laagste en gaat op de helling liggen. */
const MOST=1300;
function settle(){
  const N=110, W=8, H=new Float32Array(N*N), list=[], cell=v=>Math.max(0,Math.min(N-1,Math.floor((v/W+.5)*N)));
  const free=(x,z)=>{ const a=x-(HOME[0]), b=z-HOME[1]; if (Math.hypot(a,b)<BODY+.38) return false; const X=x-POST[0], Z=z-POST[1]; return Math.hypot(X,Z)>.34; };
  const step=(x,z)=>{ const a=x-HOME[0], b=z-HOME[1], u=a*Math.cos(TURN)-b*Math.sin(TURN), v=a*Math.sin(TURN)+b*Math.cos(TURN); return Math.abs(u)<.86&&v<2.47?.25:Math.abs(u)<.96&&v<2.85?.05:0; };
  const top=(x,z)=>{ let h=0; for (const [a,b] of [[0,0],[.14,0],[-.14,0],[0,.12],[0,-.12]]) h=Math.max(h,H[cell(x+a)*N+cell(z+b)]+step(x+a,z+b)); return h; };
  for (let i=0;i<MOST;i++) {
    const wide=.28+.118*Math.cbrt(i); let best=null;
    for (let k=0;k<4;k++) { const q=i*7.3+k*2.1, r=wide*Math.sqrt(-Math.log(1-.93*rnd(q))), a=rnd(q+51)*tau, x=DOOR[0]+.1+Math.sin(a)*r*1.12, z=DOOR[1]+.22+Math.cos(a)*r*.95; if (!free(x,z)) continue; const h=top(x,z), score=h+r*.42; if (!best||score<best.score) best={ x,z,h,score }; }
    if (!best) best={ x:DOOR[0]+(rnd(i)-.5)*.8,z:DOOR[1]+.6+rnd(i+3)*.5,h:0 }, best.h=top(best.x,best.z);
    const { x,z,h }=best, slope=(a,b)=>Math.max(-.6,Math.min(.6,(top(x+a,z+b)-top(x-a,z-b))/.5)), roll=i%5<2, turn=rnd(i+9)*tau;
    const up=new THREE.Vector3(-slope(.25,0),1,-slope(0,.25)).normalize(), q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),up).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),turn));
    list.push({ x,y:h+(roll?.052:.026),z,q,roll }); const t=roll?.06:.034;
    for (let a=-.18;a<=.18;a+=W/N) for (let b=-.15;b<=.15;b+=W/N) { const k=cell(x+a)*N+cell(z+b); H[k]=Math.max(H[k],h-step(x+a,z+b)+t*.9); }
  }
  return list;
}

// Dikke gele wolken in banen, zoals Venus ze altijd heeft.
function clouds(){
  const c=document.createElement('canvas'), w=c.width=300, h=c.height=190, x=c.getContext('2d'), image=x.createImageData(w,h), stops=['#a8622a','#cf8436','#eeb058','#ffd98f'].map(q=>new THREE.Color(q)), k=new THREE.Color(), soil=new THREE.Color('#a9692b');
  for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
    const v=j/h, bend=noise(i*.012+3,v*3,1)*.9, f=.6*noise(i*.013+2,v*15+bend*3,4)+.4*noise(i*.04+9,v*38+bend*6,8), u=Math.max(0,Math.min(2.999,v*4.4+(f-.5)*2.5*(1.15-v)-.05)), s=Math.floor(u), p=4*(j*w+i);
    k.copy(stops[s]).lerp(stops[s+1],u-s).lerp(soil,Math.max(0,Math.min(1,(v-.655)*14))).convertLinearToSRGB(); image.data[p]=k.r*255; image.data[p+1]=k.g*255; image.data[p+2]=k.b*255; image.data[p+3]=255;
  }
  x.putImageData(image,0,0); const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; return map;
}

export function doorstep(root,kit) {
  mood(root,{ sky:1.35,key:2.5,rim:1.7,skyColor:'#ffe2ac',groundColor:'#9a6430',keyColor:'#fff0cc',rimColor:'#ffc56a',from:[5,7,6] });
  const place=kit.group(root,0,-2.35,0), land=kit.group(place), yard=kit.group(place), low=new THREE.Color('#94551f'), high=new THREE.Color('#cf9240'), tone=new THREE.Color();
  // Lucht, vulkaan en zon achter een dikke nevel.
  const soft=(p,x,y,z,w,h,color,o)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color,transparent:true,opacity:o,depthWrite:false })); m.position.set(x,y,z); m.scale.set(w,h,1); p.add(m); return m; };
  const air=kit.mesh(root,new THREE.PlaneGeometry(64,40),new THREE.MeshBasicMaterial({ map:clouds(),depthWrite:false }),-1.5,2.2,-15); air.renderOrder=-7;
  kit.mesh(root,new THREE.PlaneGeometry(64,60),new THREE.MeshBasicMaterial({ color:'#a9692b',depthWrite:false }),-1.5,-47.7,-15).renderOrder=-7; // voor een hoge smalle strook
  const halo=soft(land,3,4.7,-8.6,11,8,'#ffeeb4',.75), disc=soft(land,3,4.7,-8.5,2.4,2.4,'#fffdf0',.95); halo.renderOrder=-5; disc.renderOrder=-5;
  const peak=(x,z,r,h,c,o)=>{ const g=new THREE.ConeGeometry(1,1,64,24,true), P=g.attributes.position; for (let i=0;i<P.count;i++) { const X=P.getX(i), Z=P.getZ(i), d=Math.hypot(X,Z), a=Math.atan2(X,Z), y=Math.max(0,1-d)**1.5*(1+.25*(noise(a*3+9,d*5,2)-.5)); P.setXYZ(i,X*(1+.1*(noise(a*4,2,7)-.5)),d<.12?.8-.55*(1-d/.12)**.6:Math.min(.8,y),Z); } g.computeVertexNormals(); const m=kit.mesh(land,g,new THREE.MeshStandardMaterial({ color:c,roughness:1,transparent:true,opacity:o }),x,-.1,z); m.scale.set(r,h,r*.7); m.renderOrder=-4; return m; };
  peak(-4.2,-8,7.4,3.3,'#d99a4c',.72); peak(5.2,-7.6,5,1.5,'#e0a758',.6); soft(land,0,.25,-6.4,24,2.6,'#ffd68c',.6).renderOrder=-3;
  ground(land,{ rx:8.4,rz:7,fade:.6,height:(x,z)=>{ const r=Math.hypot(x+.2,z); return .34*noise(x*.5+4,1,z*.5)*Math.min(1,Math.max(0,(r-3)/2))-.13; },color:(x,z)=>tone.copy(low).lerp(high,noise(x*1.1,4,z*1.1)*.8+.1) });
  const slab=k=>bake((g,{ plate })=>{ plate(g,'#ffffff',Array.from({ length:9 },(_,i)=>{ const a=i/9*tau+(rnd(k*9+i)-.5)*.4, r=.78+.36*rnd(k*31+i*3); return [Math.sin(a)*r,Math.cos(a)*r*.82]; }),.12,.045).rotation.x=-Math.PI/2; });
  const stone=matte({ roughness:.92 }), spots=[]; for (let i=0;i<110;i++) { const w=i*2.399963, r=.56*Math.sqrt(i+1.5); if (r<6) spots.push([Math.sin(w)*r*1.15,Math.cos(w)*r,i]); }
  [0,1,2].forEach(k=>{ const mine=spots.filter((_,i)=>i%3===k); kit.batch(land,slab(k),stone,40).update(mine.length,(o,j)=>{ const [x,z,i]=mine[j], s=.46+.34*rnd(i*3); o.position.set(x,-.19+.03*rnd(i*7),z); o.rotation.set((rnd(i)-.5)*.05,i*1.9,(rnd(i*5)-.5)*.05); o.scale.set(s,1,s); return tone.set(['#b9752f','#cb8c40','#a4632a','#d8a052'][i%4]).lerp(low,.35*rnd(i*9)); }); });

  const skin=matte({ metalness:.05 }), house=kit.group(yard,HOME[0],0,HOME[1]); house.rotation.y=TURN; kit.mesh(house,cabin(),skin); const box=kit.mesh(yard,mailbox(),skin,POST[0],-.1,POST[1]); box.rotation.y=.5;
  kit.ball(house,kit.flat('#fff0bd'),-.9,1.655,1.5,.075); kit.mesh(house,new THREE.CircleGeometry(.17,28),kit.flat(LIT),0,1.52,1.558); const lamp=soft(house,-.9,1.62,1.56,1.5,1.5,'#ffd27a',.75), pane=soft(house,.98,1.32,1.05,1.3,1.3,'#ffd27a',.35);
  const shade=(x,z,w,d,o)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:glowTexture(),color:'#3f1510',transparent:true,opacity:o,depthWrite:false })); m.position.set(x,.0,z); m.renderOrder=1; yard.add(m); return m; }; shade(HOME[0]-.3,HOME[1]+.2,5.6,5,.8); shade(POST[0]-.1,POST[1],1.3,1.2,.7); const under=shade(DOOR[0],DOOR[1]+.3,1,1,.75);

  const drop=settle(), paper=matte({ roughness:.88 }), kinds=[folded(),rolled()].map(g=>kit.batch(yard,g,paper,MOST)), sorts=[drop.filter(d=>!d.roll),drop.filter(d=>d.roll)]; drop.forEach((d,i)=>{ d.i=i; });
  // Berg: een bult onder een laag losse kranten, met de inhoud van alle kranten samen.
  const bump=(()=>{ const g=new THREE.CircleGeometry(1,64,0,tau), rings=22, pos=[], idx=[]; for (let i=0;i<=rings;i++) for (let j=0;j<64;j++) { const r=i/rings, a=j/64*tau; pos.push(Math.sin(a)*r,(1-r*r)**1.25,Math.cos(a)*r); if (i<rings) { const p=i*64+j, q=i*64+(j+1)%64; idx.push(p,p+64,q,q,p+64,q+64); } } g.dispose(); const b=new THREE.BufferGeometry(); b.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); b.setIndex(idx); b.computeVertexNormals(); return kit.mesh(yard,b,new THREE.MeshStandardMaterial({ color:'#b8ab93',roughness:1 })); })();
  const X=new THREE.Quaternion(), Y=new THREE.Vector3(0,1,0), U=new THREE.Vector3(), T=new THREE.Quaternion(), tints=['#ffffff','#f4ecdd','#fff6e4','#e9dfcd'];
  const count=follow(5); let size=1, last=-1, big=0;
  function lay(n) {
    const few=Math.min(MOST,n), far=n>MOST; big=far?Math.min(1,Math.log(n/MOST)/Math.log(160)):0;
    const R=2.75+5.5*big, H=2.35+2.4*big, cx=DOOR[0]+(HOME[0]-DOOR[0])*.5*big, cz=DOOR[1]+.2+(HOME[1]-DOOR[1])*.45*big; bump.visible=far; if (far) { bump.position.set(cx,-.12,cz); bump.scale.set(R,H,R*.92); }
    kinds.forEach((batch,k)=>{ const list=sorts[k]; let m=0; while (m<list.length&&list[m].i<few) m++;
      batch.update(m,(o,j)=>{ const d=list[j];
        if (far) { const r=Math.sqrt((d.i+.5)/MOST), a=d.i*2.399963, x=cx+Math.sin(a)*r*R, z=cz+Math.cos(a)*r*R*.92, y=-.12+H*(1-r*r)**1.25, s=-2.5*(1-r*r)**.25*r*H/R; U.set(-Math.sin(a)*s,1,-Math.cos(a)*s).normalize(); X.setFromUnitVectors(Y,U).multiply(T.setFromAxisAngle(Y,rnd(d.i+9)*tau)); o.position.set(x,y+.03+.05*rnd(d.i+4),z); o.quaternion.copy(X); o.scale.setScalar(1.12*(1+.9*big)); }
        else { const g=Math.min(1,Math.max(.02,n-d.i)); o.position.set(d.x,d.y+(1-g)*.8,d.z); o.quaternion.copy(d.q); o.scale.setScalar(1.12*(.4+.6*g)); }
        return tints[d.i%4]; }); });
    const w=far?R*2.5:Math.min(1,few/8)*(1.2+.34*Math.cbrt(few)); under.scale.set(w,1,w*.9); under.visible=few>0;
  }
  let sun=0, first=true;
  return {
    height:6.3,width:6.5,dir:[1.1,1.75,10],look:[.05,0,0],halo:'#ffb057',
    set(n) { count.set(n?Math.min(n,2.2e5):0); },
    update(t,dt) {
      const n=count.want>400||count.now>400?(count.step(dt),Math.round(count.now)):count.step(dt); if (n!==last) { lay(n); last=n; }
      const k=first?1:glide(dt,5); first=false; size+=((1-.5*big)-size)*k; yard.scale.setScalar(size);
      sun=.5-.5*Math.cos(t*.02); disc.position.x=halo.position.x=3.1-2.2*sun; lamp.material.opacity=.72+.05*Math.sin(t*2.3); pane.material.opacity=.35;
    },
  };
}
