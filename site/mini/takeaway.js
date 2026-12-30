// Twee afhaalpizza's in hun kartonnen doos, betaald met een berg bitcoins. Alle maten zijn echte centimeters.
import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { join, noise } from '../clay.js';
import { matte, blot } from '../studio.js';
import { tau } from './kit.js';
import { mood, follow } from './growth.js';
import { smooth } from './diorama.js';
import { tamed } from './flow.js';

const col=c=>new THREE.Color(c), mix=(a,b,k)=>a.clone().lerp(b,clamp(k));
// Rond vlak uit ringen: at(straal,hoek) geeft hoogte, kleur en glans.
function round(R,rings,sides,at) {
  const pos=[], clr=[], glo=[], idx=[];
  for (let i=0; i<=rings; i++) for (let j=0; j<sides; j++) {
    const k=i/rings, a=tau*j/sides, r=R*k, [y,c,g,w=1]=at(r,a,Math.sin(a)*r,Math.cos(a)*r);
    pos.push(Math.sin(a)*r*w,y,Math.cos(a)*r*w); clr.push(c.r,c.g,c.b); glo.push(g);
    if (i<rings) { const p=i*sides+j, q=i*sides+(j+1)%sides; idx.push(p,p+sides,q,q,p+sides,q+sides); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(glo,1));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
const n3=(x,z,f,s)=>noise(x*f+s,s*1.7,z*f+9);
const DOUGH=col('#e7ad5c'), PALE=col('#f7dba4'), BAKED=col('#b8692a'), CHAR=col('#4a2412'), SAUCE=col('#c22c12'), CHEESE=col('#fbd878'), MILK=col('#fff7e4'), TOAST=col('#e08f35');
function pie(kind) {
  const s=kind*31+3, pools=kind?[]:Array.from({length:13},(_,i)=>{ const a=i*2.4+.4, r=Math.sqrt((i+.4)/13)*11.4; return [Math.sin(a)*r,Math.cos(a)*r,1.7+1.2*rnd(i+4)]; });
  const base=round(17,92,190,(r,a,x,z)=>{
    const rim=15.0+.5*(noise(Math.sin(a)*2.2+s,1,Math.cos(a)*2.2)-.5), q=(r-rim)/1.95, puff=.75+.75*noise(Math.sin(a)*5+s,4,Math.cos(a)*5), n1=n3(x,z,.35,s), n2=n3(x,z,1.3,s+3), n4=n3(x,z,3.2,s+5);
    if (r>rim-1.5) {
      const k=Math.max(0,1-q*q), y=.35+2.2*puff*Math.sqrt(k)*(r>rim?1:1)+.16*n4*k+(q<0?(1-Math.sqrt(k))*.75:0), up=Math.sqrt(k);
      let c=mix(PALE,DOUGH,up*1.3); c=mix(c,BAKED,smooth(.35,.85,up*(.45+.8*n2))); c=mix(c,CHAR,.85*smooth(.66,.8,n2*.7+n4*.35)*smooth(.5,.9,up)); c=mix(c,SAUCE,smooth(-.45,-.75,q+.35*(n2-.5)));
      return [Math.max(q>.98?.0:.1,y),c,q<-.6?.6:.16];
    }
    let y=1.05+.32*n1+.16*n2, c=mix(SAUCE,col('#e04a1c'),n4), g=.75;
    const melt=smooth(.30,.42,n1*.5+n2*.35+(kind?.20:.0)-.55*smooth(11.6,13.6,r+1.6*(n2-.5))+.06); c=mix(c,CHEESE,melt); y+=.22*melt; g=g+(.5-g)*melt;
    for (const [px,pz,pr] of pools) { const d=Math.hypot(x-px,z-pz)/pr+.55*(n2-.5)+.2*(n4-.5), k=smooth(1.05,.72,d); c=mix(c,MILK,k); y+=.38*k*(1-.35*d); g+=(.55-g)*k; }
    c=mix(c,TOAST,.75*smooth(.60,.74,n3(x,z,.8,s+11)*.75+n4*.3)*Math.max(melt,.2)); c=mix(c,CHAR,.35*smooth(.76,.84,n3(x,z,1.1,s+19)));
    return [y,c,g];
  });
  const list=[[base],[new THREE.CylinderGeometry(16.6,15.8,.8,60,1,true).translate(0,.4,0),'#d9a25a']];
  const slice=round(1.95,9,26,(r,a,x,z)=>{ const k=r/1.95, f=noise(x*3.2+5,2,z*3.2), c=mix(col('#c8371f'),col('#8e1f12'),smooth(.72,1,k)); return [.10+.42*k**4+.03*f,mix(c,col('#f0916a'),.8*smooth(.62,.75,f)*(k<.9?1:0)),k<.75?.85:.4]; });
  const leaf=()=>{ const g=new THREE.PlaneGeometry(1,1,10,16).rotateY(Math.PI).toNonIndexed(), P=g.attributes.position, c=[], o=[]; for (let i=0; i<P.count; i++) { const u=P.getX(i)*2, v=P.getY(i)+.5, w=1.15*Math.sin(Math.PI*Math.min(1,v**.8*1.0))**.8*(1-.25*v); P.setXYZ(i,u*w,.18+.35*Math.abs(u)*w+.55*Math.sin(v*2.6)-.05*Math.cos(v*36-Math.abs(u)*5)*Math.abs(u),(v-.5)*3.9); const t=mix(col('#2c7a2e'),col('#7dbb4a'),Math.exp(-Math.abs(u)*14)+.25*noise(u*3,v*9,2)); c.push(t.r,t.g,t.b); o.push(.45); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(o,1)); g.computeVertexNormals(); return g; };
  if (kind) for (let i=0; i<17; i++) { const a=i*2.39996+.3, r=Math.sqrt((i+.35)/17)*12.1; list.push([slice.clone().rotateX((rnd(i+3)-.5)*.2).rotateY(i*1.7).translate(Math.sin(a)*r,1.55+.1*rnd(i),Math.cos(a)*r)]); }
  else for (const [x,z,a,k] of [[-1.4,-.8,.5,1.15],[.9,.9,2.5,1],[1.2,-1.6,4.1,.8],[-7.2,4.6,1.9,1],[6.8,5.4,5.3,1.05],[6.2,-6.6,.9,.95],[-6.4,-6.4,3.7,1]]) { const l=leaf(); list.push([l.scale(k,k,k).rotateY(a).translate(x,1.75,z)]); }
  return join(list);
}

// Karton: licht gevlekt bruin, met een lichtere snijrand.
function card(w,h,d,tone='#cf9f63') {
  const g=new THREE.BoxGeometry(w,h,d,Math.ceil(w/1.2),Math.ceil(h/2.4),Math.ceil(d/2.4)), P=g.attributes.position, c=[], a=col(tone), b=col('#a8763f');
  for (let i=0; i<P.count; i++) { const t=mix(a,b,.30*noise(P.getX(i)*.12+4,P.getY(i)*.12,P.getZ(i)*.12+1)+.10*rnd(i)+.10*(Math.round(P.getX(i)/1.2)%2)); c.push(t.r,t.g,t.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g;
}
const SIDE=37, DEEP=4.6, T=.35;
const tray=()=>{ const s=SIDE/2, list=[[card(SIDE,T,SIDE).translate(0,T/2,0)]];
  for (const k of [-1,1]) list.push([card(T,DEEP,SIDE,'#c99759').translate(k*s,DEEP/2,0)],[card(SIDE,DEEP,T,'#d3a569').translate(0,DEEP/2,k*s)]);
  // Vetvrij papier waar de pizza op ligt.
  const paper=new THREE.PlaneGeometry(34.5,34.5,24,24).rotateX(-Math.PI/2), P=paper.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), z=P.getZ(i), e=Math.max(Math.abs(x),Math.abs(z))/17.2; P.setY(i,.5+.5*noise(x*.4,2,z*.4)+1.5*Math.max(0,e-.86)*7*noise(x*.3+3,5,z*.3)); } paper.computeVertexNormals(); list.push([paper,'#fbf3e2']);
  return join(list); };
const lid=()=>{ const s=SIDE/2+.2, list=[[card(SIDE+.6,T,SIDE+.6,'#d6a96d').translate(0,0,s)]], h=3.4;
  for (const k of [-1,1]) list.push([card(T,h,SIDE,'#c99759').translate(k*s,-h/2,s)]);
  list.push([card(SIDE+.6,h,T,'#d3a569').rotateX(.18).translate(0,-h/2,SIDE+.5)]); return join(list); };

// De munt: goud met een opstaande rand en het bitcointeken.
function gold() {
  const n=192, c=document.createElement('canvas'), x=c.getContext('2d'), h=n/2; c.width=c.height=n;
  x.fillStyle='#f7b733'; x.fillRect(0,0,n,n);
  const ring=(r,w,s)=>{ x.strokeStyle=s; x.lineWidth=w; x.beginPath(); x.arc(h,h,r,0,tau); x.stroke(); };
  ring(h*.93,n*.075,'#ffdf82'); ring(h*.82,n*.03,'#b9741a'); ring(h*.77,n*.018,'#ffd873');
  x.translate(h,h); x.rotate(.24); x.font=`900 ${n*.6}px Arial, Helvetica, sans-serif`; x.textAlign='center'; x.textBaseline='middle';
  const mark=(dx,dy,s)=>{ x.fillStyle=s; x.fillText('B',dx,dy+n*.02); for (const k of [-.085,.045]) for (const v of [-1,1]) x.fillRect(dx+n*(k-.0),dy+(v<0?-n*.285:n*.195),n*.052,n*.09); };
  mark(3,3,'#a9650f'); mark(-2,-2,'#ffeaa0'); mark(0,0,'#e08f1c');
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4; return map;
}
// Een echte berg munten: per munt 2,1 cm³, los gestort. Zo hoort bij elk aantal een berg van de juiste grootte.
const SHELL=4600, K=.62, wide=n=>1.72*Math.cbrt(n+.3), hill=q=>q<1?(1-q*q)**1.7:0;
function heap(parent,kit) {
  const lidm=new THREE.MeshPhongMaterial({map:gold(),shininess:45,specular:'#4a3a20',emissive:'#5a3000',emissiveIntensity:.25}), edge=new THREE.MeshPhongMaterial({color:'#eba42c',shininess:40,specular:'#4a3a20',emissive:'#4a2400',emissiveIntensity:.3});
  const coins=new THREE.InstancedMesh(new THREE.CylinderGeometry(1.5,1.5,.32,16),[edge,lidm,lidm],SHELL); coins.frustumCulled=false; coins.count=0; parent.add(coins);
  const core=kit.mesh(parent,new THREE.LatheGeometry(Array.from({length:25},(_,i)=>new THREE.Vector2(i/24+1e-4,K*hill(i/24))),48),new THREE.MeshStandardMaterial({color:'#d8952b',roughness:.7,side:THREE.DoubleSide})); core.visible=false;
  const O=new THREE.Object3D(), up=new THREE.Vector3(0,1,0), nn=new THREE.Vector3(), turn=new THREE.Quaternion(), tint=new THREE.Color(); let from=0, to=0;
  const lay=i=>{
    const q=Math.sqrt((i*.7548776662+.02)%1)*.99, a=i*2.39996+.6*rnd(i), s=wide(i), y=s*K*hill(q), slope=K*3.4*q*(1-q*q)**.7, wild=i<20?.05:.55;
    const few=Math.max(0,1-i/14), out=q*s+few*(1.1+1.1*Math.sqrt(i));
    O.position.set(Math.sin(a)*out,Math.max(.17,(y-.1+.5*rnd(i+3)*Math.min(1,i/60))*(1-few)),Math.cos(a)*out);
    nn.set(Math.sin(a)*slope*.9*(1-few)+(rnd(i+5)-.5)*wild,1,Math.cos(a)*slope*.9*(1-few)+(rnd(i+9)-.5)*wild).normalize(); turn.setFromUnitVectors(up,nn);
    O.quaternion.setFromAxisAngle(up,i*1.7).premultiply(turn); O.scale.setScalar(1+.7*clamp((i-14000)/60000)); O.updateMatrix(); coins.setMatrixAt(i%SHELL,O.matrix);
    const b=.80+.26*rnd(i+13); coins.setColorAt(i%SHELL,tint.setRGB(b,b*(.95+.05*rnd(i)),b*.93));
  };
  return n=>{
    const end=Math.ceil(n), start=Math.max(0,end-SHELL); if (end===to) return;
    if (end>to) for (let i=Math.max(start,to); i<end; i++) lay(i); else for (let i=start; i<Math.min(from,end); i++) lay(i);
    from=start; to=end; coins.count=Math.min(end,SHELL); coins.instanceMatrix.needsUpdate=true; if (coins.instanceColor) coins.instanceColor.needsUpdate=true;
    core.visible=start>0; if (start) core.scale.setScalar(wide(start)*.985);
  };
}
// Geruit tafelkleed dat aan de rand oplost.
const cloth=u=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,0.,p.y,1.);}',
  fragmentShader:`varying vec2 p;uniform float fit;uniform vec2 room;
    float band(float x){float w=fwidth(x)*1.2+.02;x=abs(fract(x)-.5);return smoothstep(.25-w,.25+w,x);}
    void main(){ vec2 q=p/(fit*13.); q=mat2(.92,-.39,.39,.92)*q; float far=clamp(fwidth(q.x)*1.6,0.,1.), k=mix(band(q.x)+band(q.y),1.,far)*.5; float weave=.5+.5*sin(q.x*200.)*sin(q.y*200.);
      vec3 c=mix(vec3(.80,.60,.50),vec3(.42,.045,.06),k)*(1.-.04*weave*(1.-far)); float r=length(p/room), a=1.-smoothstep(.45,1.,r); c*=1.-.28*r; gl_FragColor=vec4(pow(c,vec3(1.)),a);
      #include <colorspace_fragment>
    }`});

let shapes;
export function takeaway(root,kit,item) {
  shapes ??= { pies:[pie(0),pie(1)],tray:tray(),lid:lid() };
  const home=item.signs, { group,mesh }=kit;
  mood(root,{sky:1.35,key:2.9,rim:1.7,skyColor:'#fff0dc',groundColor:'#a04a3a',keyColor:'#fff0d2',from:[-5,9,6]});
  const floor=group(root,0,-2.2,0), u={fit:{value:.1},room:{value:new THREE.Vector2(home?13:9.5,home?11:8)}}, table=mesh(floor,new THREE.PlaneGeometry(27,23).rotateX(-Math.PI/2),cloth(u)); table.renderOrder=-2; table.position.y=-.01;
  const world=group(floor), pile=group(world), fill=heap(pile,kit), skin=matte({roughness:.82});
  const boxes=[-1,1].map((s,k)=>{
    const g=group(world), turn=group(g); mesh(turn,shapes.tray,skin); mesh(turn,shapes.pies[k],matte({roughness:.8}),0,.9,0);
    const flap=group(turn,0,DEEP,-SIDE/2); flap.rotation.x=home?-2.42:-2.2; mesh(flap,shapes.lid,skin);
    if (home) for (const [m,x,z] of k?[['×',0,19]]:[['+',0,19]]) { const q=kit.sign(flap,'#9a6a35',m,x,-.25,z,11,.5); q.rotation.x=Math.PI/2; }
    const shade=blot(g,29,29,'#3a0710',.6,.06); turn.rotation.y=-s*(home?.12:.16);
    return { g,s,turn,shade };
  });
  const glints=kit.batch(world,new THREE.OctahedronGeometry(1,0),kit.flat('#fff8d8'),18);
  const up=new THREE.Vector3(0,1,0), lean=new THREE.Vector3(), goal=new THREE.Quaternion(), amount=follow(5); let first=true, fit=.1;
  return {
    ...(home?{height:8,width:7.9,dir:[.4,8.6,9],look:[0,-.95,0]}:{height:7.6,width:8.4,dir:[.4,5.6,10],look:[0,-.75,0]}),halo:'#ffcf7e',
    set:n=>amount.set(tamed(n,100000,420000)),
    update(t,dt) {
      const n=amount.step(dt), k=dt&&!first?1-Math.exp(-dt*7):1; first=false; fill(n);
      const s=n>0?wide(n):0, front=26*(1-smooth(12,46,s)); pile.position.z=front;
      const span=(84**3+(s*2.25)**3)**(1/3); fit+=((home?7.1:8.6)/span-fit)*k; world.scale.setScalar(fit); u.fit.value=fit;
      for (const { g,turn,shade,s:side } of boxes) {
        // De dozen staan op tafel tot de berg eronder komt en ze optilt.
        const x=side*(home?19:20.5), z=home?side*14:-8, d=Math.hypot(x,z-front), q=s?d/s:2, h=s*K*hill(q), lift=smooth(0,9,h), slope=q<1?Math.min(.42,K*3.4*q*(1-q*q)**.7):0;
        lean.set(x/Math.max(1,d)*slope*lift,1,((z-front)/Math.max(1,d)*slope+.16)*lift).normalize(); goal.setFromUnitVectors(up,lean); g.quaternion.slerp(goal,k); g.position.set(x,h+lift*(1.2+slope*7),z); shade.visible=h<1;
      }
      glints.update(n>0?18:0,(o,i)=>{ const beat=t*.45+rnd(i)*7, r=Math.floor(beat), q=beat-r, e=i*13+r*7, a=(rnd(e)-.5)*2.6, w=Math.sqrt(rnd(e+3)); o.position.set(Math.sin(a)*w*s,s*K*hill(w)+.6,front+Math.cos(a)*w*s); o.rotation.z=t; o.scale.setScalar(Math.sin(Math.PI*q)**4*.055/fit*Math.min(1,s/8)); });
      floor.rotation.y=.06*Math.sin(t*.32);
    },
  };
}
