// Neptunus met een boompje op zijn kop. Aan het begin van zijn rondje om de zon is het geplant; je gok is hoe oud de boom ondertussen is.
// Een paar jaar is een sprietje, een eeuw een volle eik, en bij duizenden jaren houden de wortels de hele planeet vast.
import * as THREE from 'three';
import { noise } from '../clay.js';
import { glowTexture } from '../models.js';
import { rnd } from '../worlds.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { tau } from './kit.js';

const R=1.72, step=(a,b,x)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); };

// Diepblauwe banden met witte wolkenslierten en de donkere vlek; op het startscherm zijn een paar slierten rekentekens.
function skin(signs){
  const tone=q=>new THREE.Color(q).convertLinearToSRGB();
  const c=document.createElement('canvas'), w=c.width=480, h=c.height=240, x=c.getContext('2d'), image=x.createImageData(w,h), stops=['#1b3fb8','#2a62df','#4a92f2','#3576e6','#2450c8','#3d86ee','#1d43b4'].map(tone), k=new THREE.Color(), white=tone('#e9f4ff'), dark=tone('#16309a');
  for (let j=0;j<h;j++) { const lat=(j+.5)/h*Math.PI, y=Math.cos(lat), r=Math.sin(lat); for (let i=0;i<w;i++) { const lon=i/w*tau, X=r*Math.sin(lon), Z=r*Math.cos(lon), warp=noise(X*2+7,y*5+3,Z*2+9)-.5, f=Math.max(0,Math.min(5.999,(j/h*.86+.07+warp*.07+(noise(X*4,y*26,Z*4)-.5)*.05)*6)), s=Math.floor(f), p=4*(j*w+i);
    k.copy(stops[s]).lerp(stops[s+1],f-s); const place=step(.45,.7,noise(X*2+3,y*3+8,Z*2+1)); if (place) k.lerp(white,place*step(.64,.92,noise(X*2.4+20,y*30+warp*7,Z*2.4+4))*.62);
    const a=(i-264)/30, b=(j-150)/10.5; const spot=step(1.15,.72,Math.hypot(a,b+a*.12)); k.lerp(dark,spot*.85); const under=step(1,.4,Math.hypot((i-262)/28,(j-163)/2.6)); k.lerp(white,under*.75);
    image.data[p]=k.r*255; image.data[p+1]=k.g*255; image.data[p+2]=k.b*255; image.data[p+3]=255; } }
  x.putImageData(image,0,0);
  if (signs) { x.scale(.75,.75); x.strokeStyle='#e4f1ff'; x.globalAlpha=.6; x.shadowColor='#e4f1ff'; x.shadowBlur=9; x.lineCap='round'; x.lineWidth=5; const bar=(a,b,u,v)=>{ x.beginPath(); x.moveTo(a-u,b-v); x.lineTo(a+u,b+v); x.stroke(); }; bar(300,98,12,0); bar(300,98,0,11); bar(258,170,11,0); bar(258,181,11,0); bar(384,140,8,8); bar(384,140,8,-8); }
  const m=new THREE.CanvasTexture(c); m.colorSpace=THREE.SRGBColorSpace; m.anisotropy=4; return m;
}

/* De boom als één geraamte. Elke tak kent zijn begin, zijn hartlijn en wanneer hij uitloopt; de shader laat hem op tijd groeien. */
function skeleton(){
  const pos=[], nor=[], clr=[], root=[], axis=[], birth=[], idx=[], tips=[], up=new THREE.Vector3(0,1,0), bark=new THREE.Color('#6d4a34'), pale=new THREE.Color('#94704f'), c=new THREE.Color(); let seed=393; const rand=()=>rnd(seed++*1.37);
  function limb(from,dir,long,r0,r1,b,sides,level){
    const segs=level?6:9, pts=[from.clone()], d=dir.clone(), side=new THREE.Vector3(), way=new THREE.Vector3();
    for (let i=1;i<=segs;i++) { d.x+=(rand()-.5)*(level?.34:.13); d.z+=(rand()-.5)*(level?.34:.13); d.y+=level?(level<3?.06:.0):.05; d.normalize(); pts.push(pts[i-1].clone().addScaledVector(d,long/segs)); }
    const base=pos.length/3; for (let i=0;i<=segs;i++) { const p=pts[i], q=i/segs; way.subVectors(pts[Math.min(segs,i+1)],pts[Math.max(0,i-1)]).normalize(); side.crossVectors(way,Math.abs(way.y)>.9?new THREE.Vector3(1,0,0):up).normalize(); const other=way.clone().cross(side); let r=r0+(r1-r0)*q; if (!level) r*=1+.95*(1-q)**7;
      for (let j=0;j<=sides;j++) { const a=j/sides*tau, ridge=level?1:1+.09*Math.sin(a*5+q*2)+(1-q)**6*.32*Math.sin(a*5), n=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other,Math.sin(a)); pos.push(p.x+n.x*r*ridge,p.y+n.y*r*ridge,p.z+n.z*r*ridge); nor.push(n.x,n.y,n.z); axis.push(p.x,p.y,p.z); root.push(from.x,from.y,from.z); birth.push(b); c.copy(bark).lerp(pale,.25+.5*noise(a*2+p.x*3,p.y*6,p.z*3)).toArray(clr,clr.length); } }
    for (let i=0;i<segs;i++) for (let j=0;j<sides;j++) { const p=base+i*(sides+1)+j; idx.push(p,p+1,p+sides+1,p+1,p+sides+2,p+sides+1); } return pts;
  }
  const trunk=limb(new THREE.Vector3(0,-.12,0),up,1.3,.17,.05,0,14,0);
  const at=(pts,q)=>{ const f=q*(pts.length-1), i=Math.min(pts.length-2,Math.floor(f)); return pts[i].clone().lerp(pts[i+1],f-i); };
  tips.push([trunk[9],0],[at(trunk,.8),0],[at(trunk,.62),0]);
  const mains=11; for (let i=0;i<mains;i++) { const q=.42+.58*(i+.5)/mains, a=i*2.4+.4, lift=.3+1.5*(i/mains)**1.6, dir=new THREE.Vector3(Math.sin(a),lift,Math.cos(a)).normalize(), b=.1+.16*(i%3)/3, l1=limb(at(trunk,q),dir,.98-.42*(i/mains),.07-.026*(i/mains),.032,b,8,1);
    tips.push([l1[6],b,l1[0]],[l1[4],b,l1[0]]);
    for (let j=0;j<5;j++) { const s=.34+.66*(j+.6)/5, e=a+(j%2?1:-1)*(.65+.4*rand()), d2=new THREE.Vector3(Math.sin(e),.38+.5*rand(),Math.cos(e)).normalize(), b2=b+.2+.05*j, l2=limb(at(l1,s),d2,.52-.05*j,.03,.013,b2,5,2); tips.push([l2[6],b2,l2[0]],[l2[4],b2,l2[0]]);
      for (let k=0;k<2;k++) { const g=e+(k?1:-1)*(.7+.4*rand()), d3=new THREE.Vector3(Math.sin(g),.25+.7*rand(),Math.cos(g)).normalize(), b3=b2+.16, l3=limb(at(l2,.5+.35*k),d3,.3,.014,.006,b3,4,3); tips.push([l3[6],b3,l3[0]]); } } }
  const g=new THREE.BufferGeometry(); for (const [n,v,s] of [['position',pos,3],['normal',nor,3],['color',clr,3],['aRoot',root,3],['aAxis',axis,3],['aBirth',birth,1]]) g.setAttribute(n,new THREE.Float32BufferAttribute(v,s)); g.setIndex(idx); return { g,tips };
}
// Wortels die vanaf de pool over de bol kruipen en zich vertakken. aAlong zegt hoe ver ze al moeten zijn.
function roots(){
  const pos=[], nor=[], clr=[], axis=[], along=[], idx=[], bark=new THREE.Color('#5f4030'), pale=new THREE.Color('#8d6a4b'), c=new THREE.Color(); let seed=900; const rand=()=>rnd(seed++*1.61), on=(p,a,h)=>new THREE.Vector3(Math.sin(p)*Math.sin(a)*(R+h),Math.cos(p)*(R+h),Math.sin(p)*Math.cos(a)*(R+h));
  function creep(p,a,start,len,thick,depth){
    const segs=Math.round(len*10)+3, sides=depth?4:6, pts=[]; let turn=(rand()-.5)*.35; for (let i=0;i<=segs;i++) { pts.push([p,a,start+i/segs*len]); turn=turn*.86+(rand()-.5)*.55; p+=len/segs*Math.cos(turn); a+=len/segs*Math.sin(turn)/Math.max(.25,Math.sin(p)); if (p>Math.PI-.12) break; if (depth<2&&i>2&&i%(depth?6:3)===0) creep(p,a,start+i/segs*len,(len-i/segs*len)*.8,thick*(1-.6*i/segs)*.68,depth+1); }
    const last=pts.length-1; if (last<2) return; const base=pos.length/3; for (let i=0;i<=last;i++) { const [q,b,s]=pts[i], r=thick*(1-.86*i/last)*(1+.12*noise(i,seed,2)), m=on(q,b,r*.25), out=m.clone().normalize(), n1=on(pts[Math.min(last,i+1)][0],pts[Math.min(last,i+1)][1],0), n0=on(pts[Math.max(0,i-1)][0],pts[Math.max(0,i-1)][1],0), way=n1.sub(n0).normalize(), side=way.clone().cross(out).normalize();
      for (let j=0;j<=sides;j++) { const w=j/sides*tau, n=side.clone().multiplyScalar(Math.cos(w)).addScaledVector(out,Math.sin(w)); pos.push(m.x+n.x*r,m.y+n.y*r,m.z+n.z*r); nor.push(n.x,n.y,n.z); axis.push(m.x,m.y,m.z); along.push(s); c.copy(bark).lerp(pale,.2+.55*noise(w*2,i*.7,seed)).toArray(clr,clr.length); } }
    for (let i=0;i<last;i++) for (let j=0;j<sides;j++) { const k=base+i*(sides+1)+j; idx.push(k,k+sides+1,k+1,k+1,k+sides+1,k+sides+2); }
  }
  for (let i=0;i<15;i++) creep(.05,i/15*tau+rand()*.16,0,2.2+rand()*.8,.075,0);
  const g=new THREE.BufferGeometry(); for (const [n,v,s] of [['position',pos,3],['normal',nor,3],['color',clr,3],['aAxis',axis,3],['aAlong',along,1]]) g.setAttribute(n,new THREE.Float32BufferAttribute(v,s)); g.setIndex(idx); return g;
}
const bark=(uniforms,head,body,key)=>{ const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.92 }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,uniforms); s.vertexShader=head+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+body); }; m.customProgramCacheKey=()=>key; return m; };
// Trosje eikenblad: gevouwen blaadjes rond een twijgpunt.
function leaves(){
  const pos=[], clr=[], nor=[], c=new THREE.Color(); for (let i=0;i<18;i++) { const y=1-1.75*(i+.5)/18, a=i*2.4, r=Math.sqrt(Math.max(0,1-y*y)), out=new THREE.Vector3(Math.sin(a)*r,y,Math.cos(a)*r), side=out.clone().cross(new THREE.Vector3(.3,1,.1)).normalize(), tip=out.clone().multiplyScalar(1).add(new THREE.Vector3(0,-.12,0)), foot=out.clone().multiplyScalar(.28), mid=out.clone().multiplyScalar(.66), L=mid.clone().addScaledVector(side,.31), M=mid.clone().addScaledVector(side,-.31); mid.addScaledVector(out.clone().cross(side),.07);
    c.set(['#5f9f46','#76b551','#4c8a40','#8cc35e'][i%4]); for (const t of [[foot,L,mid],[mid,L,tip],[foot,mid,M],[mid,tip,M]]) for (const v of t) { pos.push(v.x,v.y,v.z); nor.push(out.x,out.y,out.z); clr.push(c.r,c.g,c.b); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); return g;
}

export function neptune(root,kit,item) {
  mood(root,{ sky:1.05,key:3.1,rim:2.4,skyColor:'#dfe8ff',groundColor:'#3a4aa8',keyColor:'#fff0d2',rimColor:'#8fb4ff',from:[-6,6,7] });
  const all=kit.group(root), ball=kit.group(all,0,-1.42,0), soft=(p,x,y,z,s,color,o)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color,transparent:true,opacity:o,depthWrite:false,blending:THREE.AdditiveBlending })); m.position.set(x,y,z); m.scale.set(s,s,1); p.add(m); return m; };
  const stars=kit.batch(root,new THREE.SphereGeometry(1,6,5),kit.flat('#ffffff'),170); stars.update(170,(o,i)=>{ const a=i*2.399963, r=2.6+7*Math.sqrt(rnd(i*3+1)); o.position.set(Math.sin(a)*r*1.25,Math.cos(a)*r,-7-3*rnd(i)); o.scale.setScalar(.01+.022*rnd(i*7+2)**3); return i%5?'#dfe6ff':'#ffe9c4'; });
  // De zon is hier maar een heldere ster.
  const sun=kit.group(root,-3.0,2.75,-6); kit.ball(sun,kit.flat('#fffaf0'),0,0,0,.075); soft(sun,0,0,0,1.6,'#ffd58a',.3); soft(sun,0,0,0,.5,'#ffffff',.9);
  const globe=kit.mesh(ball,new THREE.SphereGeometry(R,72,48),new THREE.MeshStandardMaterial({ map:skin(item.signs),roughness:.72 })); globe.rotation.y=-Math.PI/2-.16;
  const air=new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',fragmentShader:'varying vec3 n,v; void main(){ float k=pow(clamp(-dot(n,v)*2.05,0.,1.),2.6); gl_FragColor=vec4(vec3(.32,.55,1.)*k*.42,1.); }' }); kit.mesh(ball,new THREE.SphereGeometry(R*1.12,48,32),air);

  const uGrow={ value:0 }, uThick={ value:1 }, uBend={ value:.3 }, uCreep={ value:0 }, uBold={ value:1 }, tree=kit.group(ball,0,R-.02,0), { g,tips }=skeleton();
  kit.mesh(tree,g,bark({ uGrow,uThick,uBend },'attribute vec3 aRoot,aAxis; attribute float aBirth; uniform float uGrow,uThick,uBend;\n','float out1=aBirth<=0.?1.:smoothstep(aBirth,aBirth+.2,uGrow); vec3 line=mix(aRoot,aAxis,out1); transformed=line+(position-aAxis)*uThick*out1; if (aBirth<=0.) transformed.y-=dot(transformed.xz,transformed.xz)*uBend;','boom'));
  const web=kit.mesh(ball,roots(),bark({ uCreep,uBold },'attribute vec3 aAxis; attribute float aAlong; uniform float uCreep,uBold;\n','transformed=aAxis+(position-aAxis)*uBold*clamp((uCreep-aAlong)*3.2,0.,1.); if (uCreep<=aAlong) transformed=aAxis*.97;','wortel'));
  const green=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.72,side:THREE.DoubleSide }), crown=kit.batch(tree,leaves(),green,tips.length*2), heart=new THREE.Vector3(0,1.2,0), P=new THREE.Vector3(), Q=new THREE.Quaternion(), Y=new THREE.Vector3(0,1,0), tint=new THREE.Color();
  green.onBeforeCompile=s=>{ s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nif (!gl_FrontFacing) normal=-normal;'); };
  let want=0, now=0, first=true, shown=-1;
  function grow(k){
    const g=1-Math.exp(-k/70), old=k>250?Math.min(1,Math.log(k/250)/Math.log(400)):0, tall=(.27+.91*g**.8)*(1+.3*old); uGrow.value=.02+.98*g**.85; tree.scale.setScalar(tall*(k<4?.35+.65*step(0,4,k):1)); uThick.value=.3+.74*g**.7+.75*old; uBend.value=.62*tall/R; tree.scale.x*=1+.16*old; tree.scale.z*=1+.16*old;
    uCreep.value=k<15?0:.62*step(15,260,k)+2.75*old; uBold.value=.55+.45*step(15,260,k)+1.5*old; web.visible=k>=15; all.scale.setScalar(1-.2*old); all.position.y=-.28*old;
    const leaf=.115/(tall*.62+.12)+.02;
    crown.update(tips.length*2,(o,m)=>{ const i=m>>1, twin=m&1, [p,b,from]=tips[i], big=i<3?1-step(.2,.45,uGrow.value)*.5:step(b,b+.2,uGrow.value); P.copy(p).sub(heart).normalize(); Q.setFromUnitVectors(Y,P.y>-.95?P:Y); const size=(twin?(i<3?0:.86):1)*.82*(i<3?.12:.165+.05*rnd(i))*(i<3?1.1+1.7*Math.exp(-k/9):.8+1.1*Math.exp(-k/28)+.37*g)*Math.sqrt(big)*Math.min(1.5,.85+leaf*.6); o.position.copy(p); if (from) o.position.sub(from).multiplyScalar(big).add(from); if (twin) { o.position.x+=(rnd(m)-.5)*.3; o.position.y+=(rnd(m+.3)-.4)*.22; o.position.z+=(rnd(m+.6)-.5)*.3; } if (i<3) o.position.y+=.02; o.quaternion.copy(Q); o.rotateY(m*1.9); o.scale.setScalar(Math.max(.0001,size)); const q=p.distanceTo(heart); return tint.setScalar(.62+.42*Math.min(1,q*.95)+.12*(rnd(m*3)-.5)); });
  }
  const base=item.signs?120:3;
  return {
    height:7.1,width:6.2,dir:[0,.9,10],look:[0,0,0],halo:'#6f8dff',
    set(n) { want=Math.min(n||base,3e5); },
    update(t,dt) {
      const g=first?1:glide(dt,4.5); first=false; now+=(Math.log1p(want)-now)*g; if (Math.abs(Math.log1p(want)-now)<.002) now=Math.log1p(want); if (now!==shown) { grow(Math.expm1(now)); shown=now; }
      ball.rotation.set(.05,.32*Math.sin(t*.11),-.07); tree.rotation.set(.012*Math.sin(t*.9),0,.014*Math.sin(t*.7+1));
    },
  };
}
