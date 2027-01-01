/* Het vliegtuig ligt veilig op de Hudson, met de ganzen ernaast. Iedereen in een geel vest is één mens: eerst op de vleugels en het dak, dan in vlotten en op veerboten, dan op de pieren.
   Tot een paar honderd blijft de camera dichtbij en raakt het toestel steeds voller. De mensen zijn wat groter dan echt, zodat je ze goed ziet.
   Bij een gekke gok vriest de rivier dicht en staat hij vol met een juichende menigte tot aan Manhattan. */
import * as THREE from 'three';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { lens } from './optics.js';
import { KEY, SKY, dome, floes, manhattan, river, shared } from './gotham.js';
import { FIN, FLOAT, SLIDE, liner, onWing, slides } from './liner.js';
import { PIER, RAFT, aboard, ferry, inRaft, pier, raft } from './ferry.js';
import { goose } from './goose.js';
import { CLUMP, HEROCELL, KINDS, SITS, TINTS, YAWS, cellOf, crowd, people, photograph } from './passengers.js';

const mix=(a,b,k)=>a+(b-a)*k, YAW=.55, PITCH=.022, C=Math.cos(YAW), S=Math.sin(YAW), world=(x,z)=>[x*C+z*S,-x*S+z*C];
const BIG=1.42, FERRIES=[[41,-9],[-37,-23],[9,-45],[-53,15],[64,22],[60,-52]], PIERS=[[-138,-120],[158,-150]], RAFTS=13, GEESE=[[-9.6,23.6,3.0,.8],[-2.4,28.5,3.5,-.35]]; // ganzen: x, z, maat en draai
const seg=(x,z,a,b)=>{ const u=b[0]-a[0], v=b[1]-a[1], k=clamp(((x-a[0])*u+(z-a[1])*v)/(u*u+v*v)); return Math.hypot(x-a[0]-u*k,z-a[1]-v*k); };
const PLANE=[[[-18,0],[19,0],2.2],[[-3,0],[2.6,17],3.0],[[-3,0],[2.6,-17],3.0],[[SLIDE[0],-9.6],[SLIDE[0],9.6],1.4],[[16,-6],[16,6],2]].map(([a,b,r])=>[world(...a),world(...b),r]);
const clear=(x,z)=>Math.min(...PLANE.map(([a,b,r])=>seg(x,z,a,b)-r));
const facing=([x,z])=>Math.atan2(-z,x);

/* ---------- plekken ---------- : elke plek heeft een beurt; de volgorde ligt vast, dus een getal is gewoon hoeveel plekken er gevuld zijn. */
function plan() {
  const boats=FERRIES.map((p,i)=>{ const a=facing(p)+[.10,-.14,.12,.10,-.1,.1][i]; return { at:p,turn:a,ends:[[p[0]-10*Math.cos(a),p[1]+10*Math.sin(a)],[p[0]+10*Math.cos(a),p[1]-10*Math.sin(a)]] }; });
  const rafts=[]; for (let i=0; rafts.length<RAFTS&&i<4000; i++) { const a=i*2.39996, r=17+22*Math.sqrt(i/900), x=Math.sin(a)*r*1.15, z=Math.cos(a)*r*.9; if (clear(x,z)<RAFT+1.0||GEESE.some(q=>Math.hypot(q[0]-x,q[1]-z)<RAFT+2.6)||boats.some(b=>seg(x,z,...b.ends)<RAFT+5.2)||rafts.some(q=>Math.hypot(q[0]-x,q[1]-z)<RAFT*2+1.6)) continue; rafts.push([x,z]); }
  rafts.sort((a,b)=>b[1]-a[1]); // de vlotten vooraan het eerst
  const never=(x,z)=>Math.min(clear(x,z),...rafts.map(q=>Math.hypot(q[0]-x,q[1]-z)-RAFT),...boats.map(b=>seg(x,z,...b.ends)-4),...PIERS.map(([a,b])=>Math.hypot(Math.max(0,Math.abs(x-a)-PIER.w/2),Math.max(0,z-b)))), ice=floes(never);
  const all=[]; let s=0; const add=(at,host,turn,o={})=>{ s++; const sit=o.sit, f=Math.floor(rnd(s*3)*(sit?SITS:KINDS)), y=rnd(s*7), yaw=sit?Math.floor(y*2):y<.38?0:y<.72?1:y<.87?2:3, kid=!sit&&rnd(s*13)>.955; all.push({ at,host,turn,cell:cellOf(f,yaw%YAWS,sit),size:BIG*(kid?.70:.93+.13*rnd(s*5))*(rnd(s*11)>.5?1:-1),tint:TINTS[Math.floor(rnd(s*17)*TINTS.length)],k:0,...o }); };
  // Vleugels: om te beginnen ruim uit elkaar, later vol. De eerste staat alleen, met koffer.
  const wings=[]; for (let i=0; i<3600; i++) { const z=(2.7+13.2*rnd(i*3+1)**1.15)*(rnd(i*5)>.5?1:-1), x=-7+9.6*rnd(i*7+2), y=onWing(x,z); if (y===null||Math.abs(z)<4&&x<-5.4) continue; if (wings.every(q=>Math.hypot(q[0]-x,q[2]-z)>.80)) wings.push([x,y,z]); }
  const first=[-1.1,onWing(-1.1,7.4),7.4]; all.push({ at:first,host:1,turn:-1,cell:HEROCELL,size:BIG,tint:TINTS[4],k:0 });
  const left=wings.filter(q=>Math.hypot(q[0]-first[0],q[2]-first[2])>1.1), order=[first]; while (left.length) { let best=0, top=-1e9; for (let i=0; i<Math.min(left.length,26); i++) { const q=left[Math.floor(rnd(order.length*31+i)*left.length)], room=Math.min(...order.slice(-60).map(p=>Math.hypot(p[0]-q[0],p[2]-q[2]))), v=Math.min(room,3.2)-.10*Math.abs(q[2])+(q[2]>0?.35:0); if (v>top) { top=v; best=left.indexOf(q); } } order.push(left.splice(best,1)[0]); }
  order.slice(1).forEach((p,i,a)=>add(p,1,2+290*(i/a.length)**1.15));
  // Het dak: drie rijen op de ronding van de romp, van het midden naar buiten.
  const roof=[]; for (let i=0; i<29; i++) for (const q of [-1,0,1]) { const z=q*.78+.14*(rnd(i*3+q)-.5); roof.push([-12+i*.82+(q?.4:0)+.16*(rnd(i*5+q)-.5),2.07*Math.sqrt(1-(z/1.975)**2)-.02,z]); }
  roof.map((p,i)=>[p,rnd(i*13+4)]).sort((a,b)=>a[1]-b[1]).forEach(([p],i,a)=>add(p,1,5+330*(i/a.length)**1.1));
  slides().forEach(([x,y,z],i)=>add([x,y+.09,z],1,z>0?9+i*9+rnd(i)*5:46+(i-22)*10+rnd(i)*6,{ sit:true }));
  rafts.forEach((r,j)=>inRaft().forEach((p,i)=>add([p[0],p[1]+.04,p[2]],2+j,62+j*46+i*3.2,{ sit:true })));
  const deck=aboard(); FERRIES.forEach((f,j)=>deck.map((p,i)=>[p,rnd(i*3+j)]).sort((a,b)=>a[1]-b[1]).forEach(([p],i)=>add([p[0]+.2*(rnd(i+j)-.5),p[1],p[2]+.2*(rnd(i*2+j)-.5)],2+RAFTS+j,[330,400,520,660,840,1040][j]+i*(2.2+.2*j))));
  PIERS.forEach(([x,z],j)=>{ let c=0; for (let r=0; r<95; r++) for (let q=0; q<17; q++) { if (rnd(r*19+q*7+j)<.06) continue; const a=x+(q-8)*.87+.42*(rnd(r*7+q)-.5), b=z-1.3-r*(.92+.006*r)-.42*rnd(r*5+q*3); add([a,PIER.y,b],0,900+300*j+(c++)*2.6+260*rnd(c)); } });
  for (const [x,z] of PIERS) for (let r=0; r<150; r++) for (const e of [-3.3,3.3]) add([x+e+(rnd(r*3+e)-.5)*2,PIER.y,z-4-r*2.6],0,1e5+r*300,{ cell:CLUMP,size:(rnd(r+e)>.5?1:-1)*.8 }); let count=0; for (const f of ice.list) { const m=f.z<-190?2:3; for (let q=0; q<m; q++) add([f.x+(rnd(q+f.i*5)-.5)*3,.04,f.z+(q-(m-1)/2)*8.2/m+(rnd(q*3+f.j)-.5)*1.2],0,1e5+f.k*1e5+q,{ cell:CLUMP,k:f.k,size:rnd(q+f.i)>.5?1:-1 }); if (count>7600) continue; for (let a=-5; a<=5; a++) for (let b=-5; b<=5; b++) { const h=f.i*131+f.j*17+a*7+b, x=f.x+a*1.02+.5*(rnd(h)-.5), z=f.z+b*1.02+.5*(rnd(h*3)-.5); if (ice.room(f,x,z)<1.0) continue; count++; add([x,.05,z],0,3600+count*1.3,{ k:f.k }); } }
  all.sort((a,b)=>a.turn-b.turn); let most=0; for (const q of all) most=q.most=Math.max(most,q.k);
  const start=h=>all.findIndex(q=>q.host===h);
  return { all,ice,boats:boats.map((b,j)=>({ ...b,first:start(2+RAFTS+j) })),rafts:rafts.map((at,j)=>({ at,first:start(2+j) })),exact:all.findIndex(q=>q.cell===CLUMP),first:new THREE.Vector3(...first).applyMatrix4(new THREE.Matrix4().makeRotationY(YAW)) };
}

let shapes, map;
export function hudson(root,kit,item) {
  const { group,mesh,sign }=kit, scene=root.parent; shapes??={ jet:liner(),ferry:ferry(),raft:raft(),pier:pier(),goose:goose() }; map??=plan();
  const u=shared(); dome(root,SKY,u); mood(root,{ sky:1.55,skyColor:'#b9cdec',groundColor:'#6f8296',key:3.7,keyColor:'#ffdcae',rim:1.3,rimColor:'#cfe0ff' });
  const [,sun,back]=scene.children.filter(o=>o.isLight); back.position.set(6,5,-9); sun.position.copy(KEY).multiplyScalar(60); scene.add(sun.target); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.05; sun.shadow.radius=2.5; Object.assign(sun.shadow.camera,{ left:-21,right:21,top:16,bottom:-16,near:20,far:100 });
  manhattan(root,u); const water=river(root,u,map.ice), paint=matte(), plane=group(root,0,FLOAT,0); plane.rotation.set(0,YAW,0);
  const hull=mesh(plane,shapes.jet,paint); hull.castShadow=hull.receiveShadow=true;
  for (const [x,z] of PIERS) mesh(root,shapes.pier,paint,x,0,z);
  if (item.signs) { for (const s of [1,-1]) sign(plane,'#ee7a5c','+',FIN[0],FIN[1],s*.17,2.3,.12); for (const s of [1,-1]) sign(plane,'#b9c8d8','=',-8.3,-.62,s*1.93,1.5,.14).rotation.x=s*.32; const q=sign(plane,'#aab8c6','−',0,onWing(-.2,12.4)+.02,12.4,2.1,.06); q.position.x=-.2; q.rotation.set(-Math.PI/2+.02,0,-.33); }
  // De ganzen: twee dobberen vooraan, één is op de neus van het toestel geland.
  const flock=GEESE.map(([x,z,s,a])=>{ const g=mesh(root,shapes.goose,paint,x,0,z); g.scale.setScalar(s); g.rotation.y=a; return g; }), perched=mesh(plane,shapes.goose,paint,-14.2,1.86,0); perched.scale.setScalar(2.1); perched.rotation.set(0,-1.1,0); perched.castShadow=true;
  const fleet=new THREE.InstancedMesh(shapes.ferry,paint,FERRIES.length), floats=new THREE.InstancedMesh(shapes.raft,paint,RAFTS); for (const m of [fleet,floats]) { m.frustumCulled=false; root.add(m); }
  const hosts=Array.from({ length:2+RAFTS+FERRIES.length },()=>new THREE.Matrix4()), folk=crowd(root,map.all,hosts,{ sun:KEY,haze:{ uniforms:u,head:SKY,body:'c=mix(c,haze(vec3(0.,0.,-1.)),.62*(1.-exp(-max(far-140.,0.)*.0014)));' } });
  water.hide.push(folk.flat);
  const wake=foam(root,u); water.hide.push(wake.mesh);

  /* ---------- camera ---------- */
  const at=V(), pts=Array.from({ length:9 },()=>V()), goal=Array.from({ length:9 },()=>V()), o=new THREE.Object3D(), s={ turn:0,tilt:.1,l:0,ice:0 }; let n=0, first=true, photo=false, gala=-1;
  const view=lens(scene,item,{ near:.5,far:3200,room:.95,after:(c,r)=>{ if (!photo) { photo=true; folk.u.sheet.value=photograph(r,V(-.62,.46,.70),{ sky:'#c4d6f2',ground:'#8d8a8c',fill:1.75,key:'#ffdcae',power:3.3 }); } } });
  const spot=(x,y,z)=>at.set(x,y,z).applyAxisAngle(V(0,1,0),YAW).add(V(0,FLOAT,0)).toArray(), BASE=[spot(-18.6,0,0),spot(19.3,3,0),spot(2.8,-.4,17),spot(-2,-1.2,-9),spot(17.5,7.9,0)], h=map.first, top=spot(3,5.2,0);
  function aim(l,tall) {
    const near=n?smooth(.95,.0,l):0, out=smooth(2.35,3.05,l)*(1-.75*smooth(.75,.42,view.wide||1)), far=smooth(3.05,4.3,l), all=smooth(4.2,7,l), cover=item.signs?1:0;
    const P=[...BASE,top.map((v,i)=>mix(v,[-92,150,-750][i],out)),[mix(-17,-62,out),0,mix(10,20,out)],[mix(17,66,out),0,mix(6,14,out)],[0,-.4-cover*(1-tall)*3,mix(20.5,30,out)]];
    const N=[[h.x-5.6,1.2,h.z],[h.x+5.4,1.2,h.z],[h.x,6.2,h.z],[h.x,-.3,h.z+1.6],[h.x-3,2,h.z],[h.x,3,h.z],[h.x,1,h.z],[h.x,1,h.z],[h.x,0,h.z+1]];
    const F=[[mix(-118,-92,all),0,-20],[mix(128,98,all),0,-30],[0,0,mix(44,34,all)],[0,0,20],[0,8,0],[mix(-92,140,tall),150,-750],[-70,0,30],[76,0,24],[0,0,mix(40,34,all)]];
    // Het startscherm op de telefoon heeft boven en onder ruimte over: daar horen de stad en het water.
    if (cover) { P[5]=[0,mix(P[5][1],11,tall),0]; P[8][2]=mix(P[8][2],26,tall); }
    P.forEach((p,i)=>{ goal[i].set(...p).lerp(at.set(...F[i]),far*mix(1,.62,tall)); goal[i].lerp(at.set(...N[i]),near); });
    return [mix(mix(-.02,-.34,tall),mix(-.02,-.20,tall),far),mix(mix(.135,.15,out),.24,far)+.05*all+.03*tall-.06*near];
  }
  return { width:6,height:4,dir:[0,.15,1],look:[0,.5,0],
    party:2.2,set(v,real) { n=v; gala=real&&v?0:-1; },rest() { gala=-1; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      u.uTime.value=folk.u.time.value=t; if (gala>=0) { gala+=dt; if (!dt||gala>2.3) gala=-1; } const k=first?1:glide(dt,4), L=Math.log10(Math.max(1,n)), tall=smooth(1.05,.62,view.wide||1); s.l+=(L-s.l)*(first?1:glide(dt,4.5)); if (Math.abs(L-s.l)<.001) s.l=L;
      // Zoveel mensen als het getal; pas voorbij alle losse plekken loopt de verte vol.
      const real=n?s.l===L?n:10**s.l:0, E=map.exact, c=real<=E?real:E+(folk.total-E)*clamp((Math.log10(real)-Math.log10(E))/(7.3-Math.log10(E))); folk.show(c,s.l===L?.001:Math.max(1,real*.12)); folk.u.party.value=gala; folk.u.joy.value=smooth(3.2,4,s.l);
      const last=c?map.all[Math.min(map.all.length,Math.ceil(c))-1].most:0, cold=last?last+.075+.1*smooth(6,7.3,s.l):0; s.ice+=(cold-s.ice)*(first?1:glide(dt,cold>s.ice?9:3)); water.ice.value=s.ice; const solid=s.ice>.45; for (const q of [folk.people,plane,fleet,floats,...flock]) { const i=water.hide.indexOf(q), off=solid||q===folk.people&&s.l>2.6||q!==plane&&s.l>3.1; if (off&&i<0) water.hide.push(q); if (!off&&i>=0) water.hide.splice(i,1); } // in ijs spiegelt niets
      const [turn,tilt]=aim(s.l,tall); goal.forEach((g,i)=>pts[i].lerp(g,k)); s.turn=mix(s.turn,turn,k); s.tilt=mix(s.tilt,tilt,k); view.turn=s.turn; view.tilt=s.tilt; view.used=0; for (const p of pts) view.put(p.x,p.y,p.z); first=false;

      plane.position.y=FLOAT+.05*Math.sin(t*.8); plane.rotation.set(.010*Math.sin(t*.62),YAW,-PITCH+.005*Math.sin(t*.7),'YXZ'); plane.updateMatrix(); hosts[1].copy(plane.matrix);
      flock.forEach((g,i)=>{ g.position.y=.05*Math.sin(t*1.3+i*2); g.rotation.y=GEESE[i][3]+.25*Math.sin(t*.22+i); g.rotation.z=.03*Math.sin(t*1.1+i); }); perched.rotation.y=-1.1+.35*Math.sin(t*.5)*Math.sin(t*.17);
      map.rafts.forEach((r,i)=>{ const q=n?clamp((c-r.first)/3+1):0, g=q*(2-q); o.position.set(r.at[0]+.12*Math.sin(t*.5+i),.03*Math.sin(t*1.1+i*2)-.7*(1-g),r.at[1]+.12*Math.cos(t*.4+i)); o.rotation.set(.02*Math.sin(t*.9+i),i*1.3+.05*Math.sin(t*.3+i),.02*Math.cos(t*.8+i),'YXZ'); o.scale.setScalar(Math.max(.001,g)); o.updateMatrix(); floats.setMatrixAt(i,o.matrix); hosts[2+i].copy(o.matrix); }); floats.instanceMatrix.needsUpdate=true; floats.count=map.rafts.filter(r=>c>=r.first-3).length; floats.visible=c>=map.rafts[0].first;
      // De boten zijn al onderweg voor er iemand aan boord gaat.
      map.boats.forEach((b,i)=>{ const a=Math.log10(b.first+1), q=n?smooth(a-1.0,a+.02,s.l):0, reach=mix(6.2,1,1-(1-q)**1.6), x=b.at[0]*reach, z=b.at[1]*mix(reach,1,.25)-(reach-1)*26, on=n&&s.l>a-1.0; o.position.set(x,.06*Math.sin(t*.9+i)-(on?0:60),z); o.rotation.set(.012*Math.sin(t*.7+i),b.turn+.25*(1-q),.010*Math.sin(t*.8+i*2),'YXZ'); o.scale.setScalar(1); o.updateMatrix(); fleet.setMatrixAt(i,o.matrix); hosts[2+RAFTS+i].copy(o.matrix); wake.put(i,x,z,b.turn+.25*(1-q),on?.45+.55*(1-q):0); }); fleet.instanceMatrix.needsUpdate=true; fleet.count=n?map.boats.filter(b=>s.l>Math.log10(b.first+1)-1).length:0; fleet.visible=fleet.count>0; wake.done(n>0&&s.ice<.5);
    } };
}

/* Hekgolf achter elke boot en een randje schuim eromheen. */
function foam(parent,u) {
  const g=new THREE.InstancedBufferGeometry(), at=new THREE.InstancedBufferAttribute(new Float32Array(FERRIES.length*4),4); g.setAttribute('position',new THREE.Float32BufferAttribute([-16,0,-9,-16,0,9,46,0,9,46,0,-9],3)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('at',at); g.instanceCount=FERRIES.length; const power=new THREE.InstancedBufferAttribute(new Float32Array(FERRIES.length),1); g.setAttribute('power',power);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:u,vertexShader:'attribute vec4 at; attribute float power; varying vec2 q; varying float a; void main(){ q=position.xz; a=power; float s=sin(at.z), c=cos(at.z); gl_Position=projectionMatrix*viewMatrix*vec4(at.x+q.x*c+q.y*s,.0,at.y-q.x*s+q.y*c,1.); }',
    fragmentShader:`varying vec2 q; varying float a; ${SKY} void main(){ float n=texture2D(uGrit,q*.055-vec2(uTime*.05,0.)).r*.6+texture2D(uGrit,q*.21-vec2(uTime*.12,0.)).g*.5; float back=smoothstep(10.,14.,q.x)*smoothstep(46.,14.,q.x)*smoothstep(1.,.2,abs(q.y)/(3.+.10*(q.x-12.))), v=smoothstep(1.1,0.,abs(abs(q.y)-(3.2+.115*(q.x+11.))))*smoothstep(-13.,-9.,q.x)*smoothstep(44.,0.,q.x)*.8; float k=max(back*.95,v)*smoothstep(.40,.70,n)*a; if (k<.01) discard; gl_FragColor=vec4(hex(244.,246.,250.),k*.9);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; m.renderOrder=2; parent.add(m);
  return { mesh:m,put(i,x,z,turn,p) { at.setXYZW(i,x,z,turn,0); power.setX(i,p); },done(on) { m.visible=on; at.needsUpdate=power.needsUpdate=true; } };
}
export { tau };
hudson.pieces=people;
