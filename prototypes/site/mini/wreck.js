// De boeg van het wrak rijst op uit de zeebodem. Voor elk jaar groeit er één dier of plant.
import * as THREE from 'three';
import { rnd, V, clamp } from '../worlds.js';
import { noise, join } from '../clay.js';
import { tau } from './kit.js';
import { mood, ground, follow, species, tick } from './growth.js';

const LONG=13, MAX=1500;
const mix=(a,b,k)=>a+(b-a)*k;
// Plek op de scheepshuid: s = meters achter de boeg, v = 0 kiel tot 1 dek.
const top=s=>4.35+.62*Math.exp(-s/2.6);
function skin(s,v,side) {
  const deck=.07+2.12*(1-Math.exp(-s/2.5)), low=.04+1.75*(1-Math.exp(-s/4.4));
  return [-s-.16*(1-v)*Math.exp(-s), v*top(s), side*mix(low,deck,v**1.25)];
}
const bed=(x,z)=>.55*noise(x*.33+9,2,z*.33+4)+.13*noise(x*1.4,7,z*1.4)-.28;

function hull(ship,kit) {
  const { group,mesh,rod,box,ball,disc,curve,solid }=kit;
  const pos=[], colors=[], index=[], c=new THREE.Color(), far=new THREE.Color('#1c2c70');
  const S=64, H=22;
  for (const side of [-1,1]) for (let i=0; i<=S; i++) for (let j=0; j<=H; j++) {
    const s=LONG*(i/S)**1.5, v=j/H, p=skin(s,v,side);
    const start=pos.length/3;
    // Roest loopt in lange strepen naar beneden.
    const streak=noise(s*3.4,v*1.1,side+3), patch=noise(s*.9+5,v*3,side*7), plates=(Math.floor(s/.62)+Math.floor(v*7))%2;
    p[2]+=side*(.035*patch+.02*streak);
    c.set('#3b2b35').lerp(new THREE.Color('#a8532b'),clamp(streak*1.35-.28+patch*.35))
      .lerp(new THREE.Color('#e08a45'),clamp(streak*patch*2.6-.78)).multiplyScalar(plates?.92:1.05);
    if (v>.93) c.lerp(new THREE.Color('#c98a5c'),.5);
    c.lerp(far,clamp((s-3)/9)*.86);
    pos.push(...p); colors.push(c.r,c.g,c.b,1-clamp((s-7)/5.5));
    if (i<S && j<H) {
      const a=start, b=start+H+1;
      side>0 ? index.push(a,b,a+1,a+1,b,b+1) : index.push(a,a+1,b,a+1,b+1,b);
    }
  }
  // Het dek ligt net onder de rand.
  for (let i=0; i<=S; i++) for (const side of [-1,1]) {
    const s=LONG*(i/S)**1.5, p=skin(s,.965,side), start=pos.length/3;
    c.set(i%2?'#6d5a58':'#7b6660').lerp(far,clamp((s-3)/9)*.86);
    pos.push(...p); colors.push(c.r,c.g,c.b,1-clamp((s-7)/5.5));
    if (i<S && side<0) index.push(start,start+1,start+2,start+1,start+3,start+2);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  geo.setIndex(index);
  geo.computeVertexNormals();
  mesh(ship,geo,new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,roughness:.86,side:THREE.DoubleSide}));

  const parts=group(ship), dim=(color,s)=>'#'+new THREE.Color(color).lerp(far,clamp((s-3)/9)*.86).getHexString();
  rod(parts,'#8a4a2f',[-.15,-.2,0],[.01,top(0)+.12,0],.1);
  for (const side of [-1,1]) {
    // Reling met knikken; hier en daar mist een stuk.
    let last=[];
    for (let i=0; i<30; i++) {
      const s=.05+i*.36, [x,y,z]=skin(s,1,side), lean=.09*(rnd(i+side*40)-.3), gone=[13,14,21].includes(i+(side<0?0:3));
      const heads=[.27,.5].map(h=>[x,y+h-(gone?.2:0),z+side*lean*h*2]);
      const color=dim('#d9915c',s);
      if (!gone) {
        rod(parts,color,[x,y-.05,z],heads[1],.021);
        if (last.length) heads.forEach((p,k)=>rod(parts,color,last[k],p,.018));
      }
      last=gone?[]:heads;
    }
    for (let i=0; i<17; i++) for (const v of [.76,.6]) {
      const s=1.15+i*.56, [x,y,z]=skin(s,v,side);
      const hole=group(parts,x,y,z);
      hole.rotation.y=side>0?-.5*Math.exp(-s/2.5):Math.PI+.5*Math.exp(-s/2.5);
      disc(hole,dim('#c07a4a',s),0,0,.02,.105,.05).rotation.x=Math.PI/2;
      disc(hole,dim('#11152e',s),0,0,.035,.07,.05).rotation.x=Math.PI/2;
    }
    // Anker.
    const [x,y,z]=skin(1.05,.8,side), anchor=group(parts,x,y,z+side*.13);
    anchor.rotation.y=side*-.72; if(side<0)anchor.rotation.y+=Math.PI;
    disc(anchor,'#241f2e',0,.05,-.03,.24,.1).rotation.x=Math.PI/2;
    rod(anchor,'#b56a3f',[0,.05,.1],[0,-.86,.14],.075);
    curve(anchor,'#b56a3f',[[-.42,-.52,.17],[-.3,-.83,.15],[0,-.95,.14],[.3,-.83,.15],[.42,-.52,.17]],.085);
    for (const q of [-1,1]) ball(anchor,'#b56a3f',q*.42,-.5,.17,.14,.18,.07);
  }
  // Ankerlieren, luik en de brug die in het donker verdwijnt.
  for (const s of [2.5,3.5]) for (const side of [-1,1]) {
    disc(parts,'#8f5236',-s,top(s)+.12,side*.5,.2,.5,.15);
    disc(parts,'#c07a4a',-s,top(s)+.4,side*.5,.25,.08);
  }
  curve(parts,'#7a4632',[[-2.3,top(2)+.05,.5],[-1.6,top(1)+.05,.42],[-.9,top(1)+.05,.36]],.055);
  curve(parts,'#7a4632',[[-2.3,top(2)+.05,-.5],[-1.6,top(1)+.05,-.42],[-.9,top(1)+.05,-.36]],.055);
  box(parts,dim('#8b5a46',6),-5.2,top(5)+.12,0,1.3,.5,1.5,.05);
  for (let k=0; k<3; k++) {
    box(parts,dim('#a4705a',8.5),-9.6-k*.2,top(8)+.35+k*.72,0,3,.72,3.9-k*.35,.05);
    for (let i=0; i<9; i++) box(parts,'#141a45',-8.08-k*.2,top(8)+.42+k*.72,(i-4)*(.4-k*.03),.06,.3,.2);
  }
  // De voormast is achterover gevallen.
  rod(parts,dim('#a2623f',5),[-4.5,top(4)+.1,.2],[-9,top(8)+2.4,.1],.14);
  solid(parts);

  // Roestpegels onder de rand en onder de patrijspoorten.
  const cone=new THREE.ConeGeometry(.06,1,5).translate(0,-.5,0);
  const drips=kit.batch(ship,cone,'#ffffff',240);
  drips.update(240,(o,i)=>{
    const side=i%2?1:-1, s=.1+(i/240)**1.4*9, v=i%3?.955:.72;
    const [x,y,z]=skin(s,v,side), long=(.12+.8*rnd(i*3)**3)*(i%3?1:.6);
    o.position.set(x,y,z+side*.05);
    o.rotation.x=side*-.05;
    o.scale.set(.45+.7*rnd(i),long,.45+.7*rnd(i+9));
    return dim(['#b9683c','#9c4c2c','#cf8650','#7e3f2c'][i%4],s);
  });
}

// Vijf soorten diepzeeleven, elk ongeveer één eenheid hoog met de voet op nul. Achteraan volstaat een eenvoudige vorm.
function life(fine) {
  const sides=fine?6:3, up=V(0,1,0);
  const stick=(list,color,points,radii)=>{
    for (let i=1; i<points.length; i++) {
      const a=V(...points[i-1]), d=V(...points[i]).sub(a), r=radii[i]??radii.at(-1);
      const geo=new THREE.CylinderGeometry(r,radii[i-1],d.length(),sides,1,true);
      geo.applyMatrix4(new THREE.Matrix4().compose(a.addScaledVector(d,.5),new THREE.Quaternion().setFromUnitVectors(up,d.clone().normalize()),V(1,1,1)));
      list.push([geo,color]);
    }
  };
  const turned=(list,color,profile,x=0,y=0,z=0,lean=0)=>{
    const geo=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),fine?10:5);
    list.push([geo.rotateZ(lean).translate(x,y,z),color]);
  };
  const cup=l=>{
    turned(l,'#e9857c',fine?[[.2,0],[.12,.14],[.13,.42],[.22,.56],[.19,.62],[0,.56]]:[[.17,0],[.12,.3],[.2,.58],[0,.56]]);
    const arms=fine?14:8;
    for (let i=0; i<arms; i++) {
      const a=tau*i/arms, r=i%2?.32:.45, at=(q,y)=>[Math.sin(a)*q,y,Math.cos(a)*q];
      stick(l,'#ffe6d8',fine?[at(.16,.56),at(r*.8,.8),at(r,1-(i%2)*.05)]:[at(.16,.56),at(r,.97)],[.038,.032,.018]);
    }
  };
  const fan=l=>{
    const branch=(x,y,a,long,r,d)=>{
      const X=x+Math.sin(a)*long, Y=y+Math.cos(a)*long;
      stick(l,d>1?'#e8718c':d?'#f493a5':'#ffd0d3',[[x,y,.05*Math.sin(x*9)],[X,Y,.05*Math.sin(X*9)]],[r,r*.75]);
      if (d) for (const q of d>2?[-.62,0,.62]:[-.42,.4]) branch(X,Y,a+q,long*.74,r*.75,d-1);
    };
    fine ? branch(0,0,0,.31,.055,3) : [-.62,0,.62].forEach(q=>branch(0,.05,q,.42,.07,1));
  };
  const tubes=l=>{
    for (const [x,z,h,r] of [[0,0,1,.15],[-.2,.08,.68,.12],[.2,.1,.76,.125],[.04,.2,.46,.1],[-.1,-.17,.84,.11]].slice(0,fine?5:3)) {
      turned(l,'#f2cf85',[[r*.6,0],[r*.85,h*.5],[r,h*.95],[r*.7,h]],x*.8,0,z*.8,-x*.7);
      turned(l,'#8d5f3a',[[r*.72,h*.985],[0,h*.8]],x*.8,0,z*.8,-x*.7);
    }
  };
  const feather=l=>{
    stick(l,'#eef8ff',[[0,0,0],[.03,.45,0],[0,1.05,0]],[.035,.03,.012]);
    const rows=fine?9:5;
    for (let i=0; i<rows; i++) for (const s of [-1,1]) {
      const k=i/(rows-1), y=.28+k*.68, w=.36*Math.sin(.5+k*2.35);
      stick(l,i%2?'#a9cdf7':'#d3e9ff',[[0,y,0],[s*w,y+.2,0]],[fine?.034:.05,.02]);
    }
  };
  const star=l=>{
    for (let i=0; i<5; i++) {
      const geo=new THREE.ConeGeometry(.15,.52,fine?6:4,1,true).translate(0,.26,0).rotateX(Math.PI/2).scale(1,.55,1).rotateY(tau*i/5);
      l.push([geo.translate(0,.06,0),i%2?'#ffb070':'#f99a5e']);
    }
    l.push([new THREE.SphereGeometry(.15,fine?8:5,4).scale(1,.6,1).translate(0,.08,0),'#ffd3a0']);
  };
  return [cup,fan,tubes,feather,star].map(f=>{ const list=[]; f(list); return join(list); });
}

// Goed verspreide, vaste plekken: eerst vooraan in beeld, op de bodem en op het schip.
function places(ship) {
  const list=[], free=V(), up=V(0,1,0), frame=ship.matrix;
  const draw=(k,wide)=>{
    const a=rnd(k*1.7), b=rnd(k*3.1+4), kind=rnd(k*5.3+8);
    if (kind<.56) {
      const x=(a-.5)*(6.6+wide*6), z=mix(4.3,-1.5-wide*2,b**1.15);
      return { p:V(x,bed(x,z)-.03,z), n:V(.2*(rnd(k)-.5),1,.2*(rnd(k+7)-.5)), floor:true };
    }
    const s=.35+a**1.2*(3.6+wide*5.5), side=list.length<100||rnd(k+77)<.72?1:-1;
    if (kind<.8) return { p:V(...skin(s,1.0,side)).applyMatrix4(frame), n:V(0,1,side*.5), rail:true };
    const v=.3+b*.62, p=V(...skin(s,v,side));
    return { p:p.applyMatrix4(frame), n:V(.4,.45,side).transformDirection(frame), side:true };
  };
  const inside=p=>{ // niet binnen in de romp
    const q=free.copy(p).applyMatrix4(back), s=-q.x;
    return s>-.25 && s<LONG && Math.abs(q.z)<Math.abs(skin(Math.max(0,s),clamp(q.y/4.6),1)[2])+.18;
  };
  const back=frame.clone().invert();
  let seed=1;
  for (let i=0; i<MAX; i++) {
    let best=null, far=-1;
    const wide=Math.min(1,i/500), tries=i<240?14:2;
    for (let k=0; k<tries; k++) {
      let q=draw(seed++,wide);
      if (q.floor && inside(q.p)) { k-=.5; continue; }
      let near=1e9;
      if (i<240) for (const o of list) near=Math.min(near,o.p.distanceToSquared(q.p));
      if (near>far) { far=near; best=q; }
    }
    if (!best) { i--; continue; }
    list.push(best);
  }
  const turn=new THREE.Quaternion(), spin=new THREE.Quaternion();
  return list.map((q,i)=>{
    const size=(q.floor?.86:.62)*(1+i/90)**-.27*(.8+.45*rnd(i+31));
    turn.setFromUnitVectors(up,q.n.normalize());
    spin.setFromAxisAngle(up,q.side||q.rail?rnd(i)*.8:(rnd(i)-.5)*1.4);
    return new THREE.Matrix4().compose(q.p,turn.clone().multiply(spin),V(size,size,size));
  });
}

// De onbemande camera: een geel slee-tje met twee lampen.
function sled(root,kit) {
  const { group,box,ball,rod,disc,solid,flat,mesh }=kit;
  const camera=group(root), body=group(camera);
  box(body,'#ffc52f',0,.2,0,1.15,.3,.62,.1);
  for (const s of [-1,1]) for (const z of [-.24,.24]) {
    rod(body,'#e9eef7',[s*.5,-.32,z],[s*.5,.2,z],.035);
    rod(body,'#e9eef7',[-.5,-.32,z],[.5,-.32,z],.035);
  }
  box(body,'#22304f',0,-.08,0,.7,.28,.42,.06);
  disc(body,'#8fb2d4',0,-.1,.27,.12,.16).rotation.x=Math.PI/2;
  solid(body);
  for (const s of [-1,1]) ball(camera,flat('#fffbe0'),s*.36,-.12,.27,.09);
  return camera;
}

export function wreck(root,kit) {
  mood(root,{sky:.95,key:1.05,rim:1.5,skyColor:'#9fc4ff',groundColor:'#26357c',keyColor:'#cfe6ff',rimColor:'#5fb4ff',from:[-5,8,6]});
  const world=kit.group(root,0,-3.1,0);
  ground(world,{rx:13,rz:8,height:bed,fade:.55,color:(x,z)=>{
    const k=noise(x*1.1,3,z*1.1);
    return '#'+new THREE.Color('#3b5596').lerp(new THREE.Color('#8aa3c9'),clamp(k*1.3-.35)).getHexString();
  }});
  const ship=kit.group(world,.75,-.3,2.55);
  ship.rotation.set(.055,.0,.0);
  ship.rotation.y=-.88;
  ship.rotation.order='YXZ';
  ship.updateMatrix();
  hull(ship,kit);
  const camera=sled(world,kit);
  const lamp=new THREE.SpotLight('#ffe9bf',210,16,.52,.75,1.6);
  world.add(lamp,lamp.target);
  const ray=new THREE.ConeGeometry(1.5,5.4,32,1,true).translate(0,-2.7,0).rotateX(-Math.PI/2);
  const beam=kit.mesh(world,ray,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:'varying float k;varying vec3 n,e;void main(){k=length(position)/5.4;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying float k;varying vec3 n,e;void main(){float s=pow(abs(dot(normalize(n),normalize(e))),2.);gl_FragColor=vec4(vec3(1.,.93,.72)*s*pow(1.-k,1.4)*.42,1.);}',
  }));
  const spots=places(ship), tints=['#ffffff','#ffe9c4','#ffd3ea','#d3f0ff','#ffffff'];
  const reef=[true,false].flatMap(fine=>life(fine).map((geo,k)=>species(world,geo,
    spots.map((m,i)=>[i,m,tints[(i*7+(i>>2))%5]]).filter(([i])=>i<140===fine&&(i*3+Math.floor(i/5))%5===k),
    {sway:k===4?0:.16,glow:.34})));
  const dust=kit.batch(world,new THREE.SphereGeometry(1,5,4),kit.flat('#9cc8f5'),90);
  dust.update(90,(o,i)=>{
    o.position.set((rnd(i+51)-.5)*10,rnd(i+312)*7.5,(rnd(i)-.4)*6);
    o.scale.setScalar(.012+.02*rnd(i+16)**2);
  });
  const years=follow(5), at=V(), aim=V();
  return {
    height:7.6,width:7.6,dir:[.5,1.25,10],look:[0,-.3,0],halo:'#4f8dff',
    set:n=>years.set(n),
    update(t,dt) {
      tick(t);
      const n=years.step(dt), size=1+.3*Math.log10(Math.max(1,n/MAX));
      for (const kind of reef) kind.show(n,size);
      camera.position.set(2.35+.25*Math.sin(t*.31),4.95+.1*Math.sin(t*.9),4.3);
      at.set(.1+.6*Math.sin(t*.27),3.1+.3*Math.sin(t*.4),3);
      aim.copy(at).add(world.position);
      camera.lookAt(aim);
      lamp.position.copy(camera.position); lamp.target.position.copy(at);
      beam.position.copy(camera.position); beam.lookAt(aim);
      dust.mesh.position.y=.2*Math.sin(t*.3);
    },
  };
}
