// De levensgrote auto van bouwstenen. Elke kilometer per uur trekt één los steentje mee in de slipstroom.
import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { Clay, join } from '../clay.js';
import { matte, blot } from '../studio.js';
import { tau } from './kit.js';
import { mood, follow } from './growth.js';
import { smooth } from './diorama.js';
import { tamed } from './flow.js';

const col=c=>new THREE.Color(c), P=.092, H=.0552; // noppenmaat en hoogte van een platte steen, in de echte verhouding
const AXLE=[-1.40,1.36], WHEEL=.345;
// De vorm eerst glad boetseren, daarna in steentjes hakken.
function body() {
  const f=new Clay('#ffffff',.10);
  f.slab([-.02,.36,0],[4.35,.34,1.84],.16).ball([1.35,.43,0],[1.0,.25,.90]).ball([-1.35,.52,0],[.95,.28,.93]).ball([1.30,.56,.70],[.66,.23,.23],{both:true}).ball([-1.35,.56,.72],[.66,.24,.23],{both:true});
  f.ball([-.18,.74,0],[1.12,.42,.66],{k:.06}).ball([-1.05,.72,0],[.95,.23,.50],{k:.08});
  f.ball([AXLE[0],WHEEL,.80],[.43,.43,.40],{both:true,cut:true,k:.02}).ball([AXLE[1],WHEEL,.80],[.42,.42,.40],{both:true,cut:true,k:.02});
  f.ball([-.55,.46,.95],[.34,.15,.10],{both:true,cut:true,k:.03}).ball([2.25,.30,0],[.18,.10,.55],{cut:true,k:.03});
  return f;
}
const BODY='#f0641e', HOT='#ff7f2d', DARK='#20242f', GLASS='#24384f', SILVER='#c9d0d8';
function shade(x,y,z) {
  const w=Math.abs(z);
  if (y<.215) return DARK;
  if (x>1.86&&y>.42&&y<.58&&w>.52&&w<.84) return '#fff4cf';
  if (x<-2.02&&y>.42&&y<.56&&w>.45) return '#e3202b';
  if (x>1.75&&y<.36&&w<.58) return DARK;
  if (x<-1.98&&y<.40) return DARK;
  const cabin=Math.hypot((x+.18)/1.12,(y-.74)/.42,z/.66)<1.13&&y>.70;
  if (cabin&&y<1.10&&!(x<-.62&&x>-.74)&&!(w>.50&&x>-.70&&x<-.60)) return GLASS;
  if (x<-.72&&w<.32&&y>.62) return x%.28>-.10?DARK:'#343a48';
  if (w<.095&&y>.40) return '#fff1dc';
  if (x>-1.0&&x<-.30&&w>.82&&y>.30&&y<.58) return DARK;
  return BODY;
}
function build() {
  const f=body(), X=50, Y=22, Z=22, at=(i,j,k)=>[(i-(X-1)/2)*P,.115+j*H+H/2,(k-(Z-1)/2)*P], solid=new Uint8Array(X*Y*Z), id=(i,j,k)=>i+X*(j+Y*k), full=(i,j,k)=>i>=0&&j>=0&&k>=0&&i<X&&j<Y&&k<Z&&solid[id(i,j,k)];
  for (let k=0; k<Z; k++) for (let j=0; j<Y; j++) for (let i=0; i<X; i++) solid[id(i,j,k)]=f.distance(...at(i,j,k))<.012?1:0;
  const bricks=[], studs=[], used=new Uint8Array(solid.length);
  const skin=(i,j,k)=>full(i,j,k)&&!(full(i+1,j,k)&&full(i-1,j,k)&&full(i,j+1,k)&&full(i,j-1,k)&&full(i,j,k+1)&&full(i,j,k-1));
  for (let j=0; j<Y; j++) for (let k=0; k<Z; k++) for (let i=0; i<X; i++) {
    if (used[id(i,j,k)]||!skin(i,j,k)) continue; const c=shade(...at(i,j,k)), most=1+Math.floor(rnd(i*3+j*17+k*31)*4); let n=1; while (n<most&&i+n<X&&skin(i+n,j,k)&&!used[id(i+n,j,k)]&&shade(...at(i+n,j,k))===c) n++;
    for (let q=0; q<n; q++) { used[id(i+q,j,k)]=1; if (!full(i+q,j+1,k)) { const [x,y,z]=at(i+q,j,k); studs.push([x,y+H/2,z,c]); } } const [x,y,z]=at(i,j,k); bricks.push([x+(n-1)*P/2,y,z,n,c]);
  }
  return { bricks,studs };
}
const jitter=(c,i)=>{ const k=.90+.18*rnd(i*7+3); return new THREE.Color(c).multiplyScalar(k); };
// Achtervleugel, spiegels en de losse onderdelen die niet in het raster passen.
function extras() {
  const L=[], box=(w,h,d,x,y,z,c,o)=>L.push([new THREE.BoxGeometry(w-.006,h-.004,d-.006).translate(x,y,z),c,o]), stud=(x,y,z,c)=>L.push([new THREE.CylinderGeometry(.028,.028,.02,8).translate(x,y+.01,z),c]);
  for (let i=0; i<11; i++) { const z=(i-5)*P*1.82; box(P*3,H,P*1.82,-1.92,1.115,z,i%2?'#262b38':'#2f3545'); for (const a of [-1,0,1]) for (const b of [-.5,.5]) stud(-1.92+a*P,1.115+H/2,z+b*P*.91,'#2a2f3d'); }
  for (const s of [-1,1]) { for (let j=0; j<5; j++) box(P*1.6,H,P*.8,-1.82-.012*j,.84+j*H,s*.52,DARK); box(P*3.4,H*3,P*.5,-1.92,1.14,s*.95,BODY); for (let j=0; j<2; j++) box(P,H,P*1.4,.52-.0*j,.80+j*H,s*(.80+j*.07),j?BODY:DARK); }
  for (const s of [-1,1]) box(P*1.2,H*.8,P*5,2.12,.20,s*.62,DARK); box(P*2,H*.7,P*17,2.10,.125,0,DARK); return join(L);
}
function wheel() {
  const L=[], tyre=new THREE.LatheGeometry([[.235,-.13],[.31,-.135],[.338,-.115],[.345,-.06],[.345,.06],[.338,.115],[.31,.135],[.235,.13]].map(p=>new THREE.Vector2(...p)),48).rotateX(Math.PI/2); L.push([tyre,'#171a22']);
  L.push([new THREE.CylinderGeometry(.238,.238,.16,40,1,true).rotateX(Math.PI/2),'#8d96a3'],[new THREE.CircleGeometry(.236,40).translate(0,0,.02),'#1d212b'],[new THREE.TorusGeometry(.232,.014,8,44).translate(0,0,.118),SILVER,{gloss:.6}]);
  for (let i=0; i<5; i++) for (const s of [-1,1]) L.push([new THREE.BoxGeometry(.030,.205,.035).translate(0,.125,.095).rotateZ(i*tau/5+s*.13),SILVER,{gloss:.6}]); for (let i=0; i<5; i++) L.push([new THREE.CylinderGeometry(.020,.020,.03,10).rotateX(Math.PI/2).translate(0,.075,.12).rotateZ(i*tau/5+.3),'#8d96a3']);
  L.push([new THREE.CylinderGeometry(.052,.060,.05,20).rotateX(Math.PI/2).translate(0,0,.115),'#f2b430',{gloss:.6}]); return join(L);
}
// Los steentje van twee bij drie noppen.
const loose=()=>{ const L=[[new THREE.BoxGeometry(P*3,H*2.6,P*2),'#ffffff']]; for (const x of [-1,0,1]) for (const z of [-.5,.5]) L.push([new THREE.CylinderGeometry(.029,.029,.024,8).translate(x*P,H*1.3+.012,z*P),'#ffffff']); return join(L); };
const LOOSE=[BODY,HOT,'#fff1dc','#262b38',BODY,'#f2b430'];

let shapes;
export function brickCar(root,kit) {
  shapes ??= { ...build(),extras:extras(),wheel:wheel(),loose:loose() };
  mood(root,{sky:1.35,key:2.9,rim:2.6,from:[4,9,7]});
  const { group,mesh }=kit, all=group(root,0,-1.05,0), car=group(all), O=new THREE.Object3D(), cube=new THREE.BoxGeometry(1,1,1), lac=()=>new THREE.MeshPhongMaterial({shininess:70,specular:'#4a4a4a'});
  const put=(geo,list,pose)=>{ const m=new THREE.InstancedMesh(geo,lac(),list.length); m.frustumCulled=false; list.forEach((q,i)=>{ O.rotation.set(0,0,0); O.scale.setScalar(1); pose(q); O.updateMatrix(); m.setMatrixAt(i,O.matrix); m.setColorAt(i,jitter(q.at(-1),i)); }); car.add(m); return m; };
  put(cube,shapes.bricks,([x,y,z,n])=>{ O.position.set(x,y,z); O.scale.set(n*P-.0065,H-.005,P-.0065); });
  put(new THREE.CylinderGeometry(.0285,.0285,.022,9),shapes.studs,([x,y,z])=>O.position.set(x,y+.010,z));
  const skin=matte({roughness:.5}); mesh(car,shapes.extras,skin); const wheels=[]; for (const x of AXLE) for (const s of [-1,1]) { const g=group(all,x,WHEEL,s*.80); if (s<0) g.rotation.y=Math.PI; wheels.push([mesh(g,shapes.wheel,skin),s]); }
  // De weg: een grondplaat met noppen die bij snelheid tot strepen uitvloeien.
  const RX=15, road=group(all), base=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{run:{value:0},speed:{value:0}},vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform float run,speed;
      float hh(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      void main(){ vec2 q=vec2(p.x+run,p.y)/.184; vec2 c=fract(q)-.5; float w=fwidth(q.y)*1.2, far=smoothstep(.25,.7,w);
        float dot0=1.-smoothstep(.29-w,.31+w,length(c)), rim=dot0*smoothstep(-.35,.35,c.y*.8-c.x*.5), line=1.-smoothstep(.27-w,.33+w,abs(c.y)); float k=speed; float s=mix(dot0,line,k);
        vec3 col=vec3(.066,.078,.112); col+=s*vec3(.030,.034,.044)*(1.-far)+(1.-k)*(dot0*.055-rim*.045)*(1.-far)+k*line*.035*hh(vec2(floor(q.y),3.))*(1.-far);
        float lane=smoothstep(.055+w*.1,.045,abs(abs(p.y)-1.42)); float dash=mix(step(fract((p.x+run)/2.2),.52),.55,smoothstep(.2,.9,k)); col=mix(col,vec3(.93,.91,.85),lane*dash);
        float a=(1.-smoothstep(.55,1.,length(p/vec2(${RX.toFixed(1)},4.2)))); gl_FragColor=vec4(col,a);
        #include <colorspace_fragment>
      }`}); mesh(road,new THREE.PlaneGeometry(2*RX,8.4).rotateX(-Math.PI/2),base).renderOrder=-2;
  const under=blot(all,2.75,1.25,'#05070f',.85,.008);
  const EXACT=1200, MOST=2600, swarm=new THREE.InstancedMesh(shapes.loose,new THREE.MeshPhongMaterial({vertexColors:true,shininess:70,specular:'#4a4a4a'}),MOST); swarm.count=0; swarm.frustumCulled=false; all.add(swarm); for (let i=0; i<MOST; i++) swarm.setColorAt(i,jitter(LOOSE[i%6],i));
  const count=follow(5); let run=0, spin=0, fit=0, mid=0;
  return {
    height:6.0,width:7.6,look:[0,.05,0],dir:[4.6,3.5,8.2],halo:'#91e7ff',
    set:n=>count.set(tamed(n,EXACT,MOST)),
    update(t,dt) {
      const n=count.step(dt), v=Math.min(n,420)/3.6, k=smooth(.7,2.7,Math.log10(1+n)), first=!fit, g=dt&&!first?1-Math.exp(-dt*6):1;
      run=(run+v*dt*.55)%1000; spin-=Math.min(v*dt/WHEEL,.9); base.uniforms.run.value=run%2.2*1; base.uniforms.speed.value=smooth(.9,2.6,Math.log10(1+n));
      for (const [w,s] of wheels) w.rotation.z=spin*s; car.position.y=(n?.006*Math.sin(t*41)*k:0)+.0; car.rotation.z=-.010*k;
      // De slipstroom: hoe harder, hoe langer en wijder de staart met steentjes.
      const long=1.1+4.6*smooth(0,2.9,Math.log10(1+n)), broad=.35+.95*smooth(.5,3,Math.log10(1+n)); swarm.count=Math.ceil(n);
      for (let i=0; i<swarm.count; i++) { const seed=(i*.61803+.13)%1, q=(seed+t*(.10+.16*k)*(.8+.4*rnd(i+3)))%1, a=i*2.4+t*(.5+.6*rnd(i+8)), r=broad*(.22+.78*q)*Math.sqrt(rnd(i+21)), born=smooth(0,.05,q)*smooth(1,.93,q)*clamp(n-i);
        O.position.set(-2.32-long*q**1.15,Math.max(.10,.62+.55*q*broad+Math.cos(a)*r*.75),Math.sin(a)*r*1.05); O.rotation.set(i+t*(1.2+rnd(i)),i*1.7+t*1.1,i*2.3+t*(.9+rnd(i+5))); O.scale.setScalar(born*(n>300?1-.35*smooth(300,2600,n):1.15)+1e-4); O.updateMatrix(); swarm.setMatrixAt(i,O.matrix); }
      swarm.instanceMatrix.needsUpdate=true;
      const back=n?long*.92:0, span=4.9+back*.80, goal=7.5/Math.max(5.9,span+.6), to=(back*.80)/2-.05; fit+=(goal-fit)*g; mid+=(to-mid)*g; all.scale.setScalar(fit); all.position.x=mid*fit*.92; all.position.z=0; all.rotation.y=.05*Math.sin(t*.4); under.visible=true;
    },
  };
}
