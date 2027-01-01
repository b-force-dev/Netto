// De honderd meter bij avond. Een onzichtbare sprinter: alleen zijn spikes staan klaar naast de blokken.
// Typ je een getal, dan rennen ze in precies zoveel passen naar de finish. Elke pas laat een gloeiende afdruk achter.
import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { Clay, join, wire } from '../clay.js';
import { matte, blot } from '../studio.js';
import { mist } from '../daybreak.js';
import { glowTexture } from '../models.js';
import { mood } from './growth.js';
import { tamed } from './flow.js';
import { smooth, follow } from './diorama.js';
import { stadium, LONG } from './stadium.js';

const EXACT=3600, MOST=4000, RUN=6.4, REST=1.5, WAIT=1.1, READY=1.42; // tijden in seconden; READY: schoenmaat in de blokken
// Voetzool van een sprintschoen, van hiel (x=-1) tot teen (x=1).
const SOLE=[[-1,0],[-.97,.12],[-.85,.20],[-.6,.215],[-.25,.18],[.05,.20],[.35,.285],[.62,.30],[.84,.23],[.97,.09],[1,-.02],[.95,-.13],[.78,-.235],[.5,-.275],[.2,-.235],[-.2,-.185],[-.6,-.205],[-.85,-.19],[-.97,-.11]];
const PINS=[[.86,.02],[.70,.16],[.68,-.13],[.48,.19],[.44,-.17],[.26,.12],[.22,-.12]];
const curve=()=>new THREE.CatmullRomCurve3(SOLE.map(([x,z])=>new THREE.Vector3(x,z,0)),true).getPoints(70);
const rise=x=>.16*Math.max(0,x-.45)**1.6+.10*Math.max(0,-x-.1)**1.3;

// Sprintspike: van felroze hak naar gele neus, met een witte bliksemflits, donkere kraag, dunne zool en stalen noppen.
function spike() {
  const f=new Clay('#e9a51c',.12), list=[], dark='#1c1830';
  f.ball([-.76,.25,0],[.20,.24,.165]).ball([-.46,.24,0],[.40,.22,.155]).ball([.02,.20,0],[.46,.20,.195]).ball([.46,.145,0],[.42,.135,.245]).ball([.76,.115,-.01],[.20,.095,.17]);
  f.ball([-.68,.42,0],[.215,.17,.135],{k:.07}).ball([-.34,.38,0],[.26,.13,.10],{k:.09}).ball([-.38,.47,0],[.10,.13,.075],{k:.05,rot:[0,0,.5]});
  f.ball([-.665,.64,0],[.185,.34,.100],{cut:true,k:.025});
  f.paint([-.665,.42,0],[.185,.20,.103],dark,{soft:.10}).paint([-.16,.40,0],[.30,.13,.074],dark,{soft:.14}).paint([-.98,.30,0],[.13,.26,.10],'#fff0c4',{soft:.12}).paint([.95,.10,0],[.15,.20,.30],'#b9720c',{soft:.3});
  const g=f.build({cell:.019,box:[-1.08,-.02,-.33,1.04,.68,.33],shade:.6}), P=g.attributes.position; for (let i=0; i<P.count; i++) P.setY(i,Math.max(P.getY(i),.012)+rise(P.getX(i)));
  const C=g.attributes.color, base=new THREE.Color('#e9a51c'), heel=new THREE.Color('#ff1f5a'), toe=new THREE.Color('#ffd21c'), white=new THREE.Color('#ffffff'), c=new THREE.Color();
  for (let i=0; i<P.count; i++) {
    const x=P.getX(i), y=P.getY(i)-rise(x), z=Math.abs(P.getZ(i)); if (C.getX(i)<.12&&C.getZ(i)>C.getX(i)*.8) continue; // de kraag blijft donker
    const shade=clamp(C.getX(i)/base.r,.25,1.1); c.copy(heel).lerp(toe,smooth(-.55,.75,x+y*.35));
    const v=clamp((y-.08)/.28), up=v>.5, wide=.03+.13*(up?1-v:v), line=smooth(wide+.02,wide-.02,Math.abs(x+.16-1.3*(y-.22)-(up?-.05:.05)))*smooth(.07,.11,z)*smooth(.06,.09,y)*smooth(.38,.34,y); c.lerp(white,line); // een bliksemflits op de zijkant
    c.lerp(white,smooth(.075,.055,y)).multiplyScalar(shade); C.setXYZ(i,c.r,c.g,c.b);
  }
  list.push([g,null,{gloss:.7}]);
  const plate=new THREE.ExtrudeGeometry(new THREE.Shape(curve().map(p=>new THREE.Vector2(p.x*.965,p.y*.965))),{depth:.03,bevelEnabled:true,bevelSize:.014,bevelThickness:.012,bevelSegments:2}).rotateX(Math.PI/2).translate(0,.022,0), Q=plate.attributes.position; for (let i=0; i<Q.count; i++) Q.setY(i,Q.getY(i)+rise(Q.getX(i))); plate.computeVertexNormals(); list.push([plate,'#f4f2ff',{gloss:.7}]);
  for (const [x,z] of PINS) list.push([new THREE.ConeGeometry(.024,.12,7).rotateX(Math.PI).translate(x,-.085+rise(x),z),'#e8edf2',{gloss:1}]);
  const top=x=>.475-.36*(x+.30)+.06*Math.max(0,x); for (let i=0; i<6; i++) { const x=-.29+i*.082, w=.098+.004*i; list.push([wire([[x,top(x)-.030,w],[x+.020,top(x)+.018,w*.45],[x+.045,top(x+.045)+.020,-w*.45],[x+.062,top(x+.06)-.030,-w]],.015,6,12),'#fffdf5']); }
  for (const s of [-1,1]) list.push([wire([[-.30,.53,0],[-.36,.60,s*.06],[-.33,.58,s*.14],[-.25,.50,s*.09],[-.29,.52,0]],.013,5,18),'#fffdf5']);
  // Teen naar -z, midden op de grond, lengte 1.
  return join(list).rotateY(Math.PI/2).scale(.5,.5,.5);
}

// Startblok: aluminium rail met gaten, twee schuine steunen met geribbeld rubber en pennen in de baan.
function blocks() {
  const L=[], alu='#7f8aa8', dark='#262c4a', box=(w,h,d,x,y,z,c,gloss=.5,rx=0)=>L.push([new THREE.BoxGeometry(w,h,d).rotateX(rx).translate(x,y,z),c,{gloss}]);
  box(.17,.085,2.2,0,.085,1.2,alu,.8); box(.10,.03,2.2,0,.138,1.2,'#55607f',.5); for (let i=0; i<17; i++) box(.062,.012,.05,0,.156,.28+i*.12,'#171c38',.1);
  for (const [z,w] of [[.16,.62],[2.2,.5]]) { box(w,.05,.2,0,.035,z,alu,.7); for (const s of [-1,1]) L.push([new THREE.CylinderGeometry(.034,.034,.05,10).translate(s*w*.4,.07,z),dark,{gloss:.6}]); }
  for (const [s,z,tilt] of [[1,1.0,.78],[-1,1.78,.60]]) {
    const x=s*.30, h=.62, cz=z+.24, cy=.33, a=tilt-Math.PI/2; // vlak leunt naar achteren
    const g=new THREE.BoxGeometry(.40,h,.05), M=new THREE.Matrix4().makeTranslation(x,cy,cz).multiply(new THREE.Matrix4().makeRotationX(tilt)), put=(geo,c,gloss)=>L.push([geo.applyMatrix4(M),c,{gloss}]);
    put(g,'#e23b30',.55); put(new THREE.BoxGeometry(.43,.05,.075).translate(0,h/2,0),'#aab4cc',.8); for (const q of [-.12,0,.12]) put(new THREE.BoxGeometry(.03,h-.1,.03).translate(q,-.02,.035),'#a81d22',.4); put(new THREE.BoxGeometry(.36,h-.05,.035).translate(0,0,-.04),'#ff4a3a',.25); for (let i=0; i<9; i++) put(new THREE.BoxGeometry(.36,.018,.02).translate(0,-.24+i*.06,-.062),'#a81d22',.2);
    box(.05,.05,.62,x+s*.13,.075,z+.36,alu,.8); box(.05,.05,.62,x-s*.13,.075,z+.36,alu,.8); box(.045,.52,.045,x,.27,z+.60,'#55607f',.7,-.34); box(.44,.05,.09,s*.2,.11,z+.32,alu,.7);
  }
  return join(L);
}

// Krater: opgebroken stukken baan. De binnenste ring loopt omhoog naar een rand, de buitenste weer af naar de grond. Straal 1.
function crater() {
  const L=[], N=17;
  for (const [ring,r0,r1,tilt] of [[0,.50,.78,-.62],[1,.72,1.04,.50]]) for (let i=0; i<N; i++) {
    const a=(i+ring*.5)/N*Math.PI*2, k=rnd(i*3.1+ring*40), in_=r0*(.92+.16*k), out=r1*(.86+.22*rnd(i*7.3+ring)), w=Math.PI/N*(.80+.16*k), pts=[[-w*in_,0],[-w*out*(.7+.3*k),out-in_],[w*out*.2,(out-in_)*(1.05+.14*k)],[w*out*.92,(out-in_)*.86],[w*in_*.9,.01]];
    const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))),{depth:.055,bevelEnabled:false}).rotateX(Math.PI/2), C=[], P=g.attributes.position, N3=g.attributes.normal;
    for (let q=0; q<P.count; q++) C.push(...(N3.getY(q)>.6?[.030+.02*k,.135+.05*k,.46+.1*k]:[.055,.04,.06]));
    g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.rotateX(tilt*(.8+.4*rnd(i*5.7+ring*9))).translate(0,ring?.165+.05*k:.02,in_).rotateY(a); L.push([g,null]);
  }
  return join(L);
}

// Eén plaatje: rood = de zool met profiel, groen = zachte gloed eromheen, blauw = scheuren rond een krater.
let sheet;
function prints() {
  if (sheet) return sheet;
  const N=256, make=()=>{ const c=document.createElement('canvas'); c.width=c.height=N; return c.getContext('2d',{willReadFrequently:true}); }, S=N*.31, px=(x,z)=>[N/2+z*S*1.16,N/2-x*S];
  const sole=(c,k)=>{ c.beginPath(); for (const p of curve()) c.lineTo(...px(p.x*k,p.y*k)); c.closePath(); };
  const a=make(); a.fillStyle='#fff'; sole(a,1); a.fill(); a.globalCompositeOperation='destination-out'; a.lineWidth=S*.045;
  for (let i=0; i<6; i++) { const x=-.86+i*.115; a.beginPath(); a.moveTo(...px(x,-.3)); a.lineTo(...px(x+.07,0)); a.lineTo(...px(x,.3)); a.stroke(); }
  a.beginPath(); a.ellipse(...px(-.12,.09),S*.13,S*.24,0,0,7); a.fill(); for (const [x,z] of PINS) { a.beginPath(); a.arc(...px(x-.02,z*.92),S*.052,0,7); a.fill(); } for (const x of [.36,.58,.78]) { a.beginPath(); a.moveTo(...px(x-.05,-.24)); a.quadraticCurveTo(...px(x+.05,0),...px(x-.05,.24)); a.stroke(); }
  const b=make(); b.shadowColor='#fff'; b.shadowBlur=N*.13; b.shadowOffsetX=N*2; b.translate(-N*2,0); b.fillStyle='#fff'; for (let i=0; i<2; i++) { sole(b,1); b.fill(); }
  const c=make(); c.strokeStyle='#fff'; c.lineCap='round'; for (let i=0; i<15; i++) { let an=i/15*6.283+rnd(i)*.3, r=N*.09, x=N/2+Math.cos(an)*r, y=N/2+Math.sin(an)*r; for (let q=0; q<9; q++) { an+=(rnd(i*9+q)-.5)*.75; r=N*.043; c.lineWidth=Math.max(.7,4.6-q*.5); c.beginPath(); c.moveTo(x,y); x+=Math.cos(an)*r; y+=Math.sin(an)*r; c.lineTo(x,y); c.stroke(); } }
  const [A,B,C]=[a,b,c].map(k=>k.getImageData(0,0,N,N).data), out=new Uint8Array(N*N*4); for (let i=0; i<N*N; i++) out.set([A[i*4+3],B[i*4+3],C[i*4+3],255],i*4);
  sheet=new THREE.DataTexture(out,N,N); sheet.flipY=true; sheet.magFilter=THREE.LinearFilter; sheet.minFilter=THREE.LinearMipmapLinearFilter; sheet.generateMipmaps=true; sheet.anisotropy=8; sheet.needsUpdate=true;
  return sheet;
}
// De plek van elke afdruk volgt in de shader uit het aantal; een nieuw getal kost daardoor niets.
function trail(root) {
  const g=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)); g.setAttribute('nr',new THREE.InstancedBufferAttribute(Float32Array.from({length:MOST},(_,i)=>i+1),1)); g.instanceCount=0;
  const uniforms={map:{value:prints()},n:{value:1},size:{value:new THREE.Vector2(1,1)},gap:{value:.2},run:{value:-1},hot:{value:1},big:{value:1}};
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,
    blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    vertexShader:`attribute float nr; uniform float n,gap,run; uniform vec2 size; varying vec2 at; varying float fresh,age,far,side;
      void main(){ float s=mod(nr,2.)<.5?1.:-1.; side=s; float  u=min(1.,nr/n); at=vec2(s>0.?uv.x:1.-uv.x,uv.y); age=clamp(n-nr+1.,0.,1.); float past=(run-u)*7.; fresh=run<0.?0.:past<0.?0.:exp(-past*2.2)*smoothstep(0.,.04,past+.04);
        vec3 p=position*vec3(size.x,1.,size.y)*1.61; float t=s*-.10; p.xz=mat2(cos(t),-sin(t),sin(t),cos(t))*p.xz; p.x+=s*gap; p.z-=u*${LONG.toFixed(1)}-size.y*.42; p.y+=.012;
        vec4 q=modelViewMatrix*vec4(p,1.); far=-q.z; gl_Position=projectionMatrix*q; }`,
    fragmentShader:`uniform sampler2D map; uniform float hot,big; varying vec2 at; varying float fresh,age,far,side;
      void main(){ vec3 k=min(vec3(1.),texture2D(map,at).rgb*big); float body=smoothstep(.25,.75,k.r), glow=k.g, heat=.62+.75*fresh;
        vec3 c=mix(vec3(1.,.30,.03),vec3(1.,.70,.20),smoothstep(.45,1.,glow)*(.55+.45*fresh))*heat*body*1.25+vec3(1.,.27,.025)*glow*glow*(.42+.75*fresh)*(1.-body*.6)+vec3(1.,.85,.6)*fresh*body*.5;
        // Links geel en rechts roze, net als de schoen: zo blijven de stappen los van elkaar.
        c=mix(c,side>0.?vec3(1.,.72,.10)*(.9+.6*fresh)*body:vec3(1.,.10,.30)*(.95+.6*fresh)*body,.78); c+=glow*glow*(1.-body)*vec3(.5,.14,.05)*.5;
        float a=clamp(body*.96+glow*.12,0.,1.); gl_FragColor=vec4(c,a)*age*hot;
        #include <colorspace_fragment>
        }`}));
  m.frustumCulled=false; m.renderOrder=1; root.add(m);
  return { m,g,uniforms };
}

let shapes;
export function strides(root,kit) {
  shapes??={ spike:spike(),blocks:blocks(),crater:crater() };
  const { group,mesh }=kit, place=stadium(root);
  mood(root,{sky:.95,key:2.5,rim:3.2,skyColor:'#b9c8ff',groundColor:'#24409a',keyColor:'#fff0d8',rimColor:'#dbe8ff',from:[7,8,6]});
  root.parent.children.filter(o=>o.isLight)[2].position.set(-4,7,-12);
  // Startblokken met vier vage schaduwen, van elke mast één.
  const start=group(root,0,0,.2), solid=matte({roughness:.55}); mesh(start,shapes.blocks,solid).scale.setScalar(1.35);
  for (const [a,l,o] of [[.12,1.9,.55],[-.5,1.6,.34],[.75,1.5,.3]]) { const s=blot(start,.62,l*1.25,'#010414',o,.006); s.rotation.y=a; s.position.set(Math.sin(a)*.6,.006,1.25+Math.cos(a)*.6); }
  const feet=[0,1].map(()=>{ const g=group(root), shade=blot(root,.3,.6,'#010414',.7,.016); mesh(g,shapes.spike,matte({roughness:.42})); g.rotation.order='YXZ'; return {g,shade}; });
  const steps=trail(root), U=steps.uniforms;
  // Kraters en hun gloeiende scheuren, alleen bij een handvol passen.
  const HOLES=16, holes=kit.batch(root,shapes.crater,matte({roughness:.9}),HOLES), scorch=kit.batch(root,new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:prints()},heat:{value:1}},polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,
    vertexShader:'varying vec2 at; void main(){ at=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader:`uniform sampler2D map; uniform float heat; varying vec2 at; void main(){ float r=length(at-.5)*2., k=texture2D(map,at).b, hole=smoothstep(.62,.42,r); vec3 c=mix(vec3(.004,.006,.022),vec3(.035,.02,.02),smoothstep(.4,0.,r)); c=mix(c,vec3(1.,.33,.03)*(1.35-r*.8),k*smoothstep(1.,.6,r)); gl_FragColor=vec4(c,max(hole*.94,k*smoothstep(1.,.7,r)));
      #include <colorspace_fragment>
      }`}),HOLES); scorch.mesh.renderOrder=0;
  const smoke=mist(root,Array.from({length:26},(_,i)=>({from:[(rnd(i)-.5)*1.3,.1,-1-rnd(i*3+2)*(LONG-2)],go:[(rnd(i*5)-.3)*1.2,1.5+rnd(i*7),0],size:[.5,1.9],pace:.12+.06*rnd(i*9),soft:.34})),{color:'#ffb27a',shade:'#4a3a78',rise:.4}); smoke.uniforms.power.value=0;
  const comet=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color:'#ff7a1c',transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,opacity:0})); comet.renderOrder=2; root.add(comet); let pool;

  const count=follow(5), at={n:0,len:READY,gap:.2,wear:0}; let raw=0, begun=null, seen=-1;
  // Pasafstand bepaalt alles: weinig passen geven reuzensprongen en grote voeten, veel passen getrippel.
  function lay(real) {
    const n=tamed(real,EXACT,MOST), log=Math.log10(Math.max(1,real)), step=LONG/Math.max(1,n), len=2.2*(1-Math.exp(-step/2.3)), wear=smooth(3.55,4.5,log), deep=clamp((log-4)/5);
    Object.assign(at,{n,len,step,wear,gap:.50-.12*Math.min(1,len)});
    steps.g.instanceCount=Math.min(MOST,Math.ceil(n-.001)); U.n.value=Math.max(1,n); U.size.value.set(Math.max(len,.62*smooth(0,.12,len)+.06),Math.max(len,.012)); U.gap.value=at.gap; U.hot.value=1-wear; U.big.value=1+1.9*smooth(.32,.04,len); // piepkleine afdrukken vervagen anders
    // Tot vijf passen past de schoen in een echte krater; daarna alleen scheuren, die naar veertien toe verdwijnen.
    const m=n&&n<14?Math.ceil(n-.001):0, R=n<=5?3.4-.06*n:Math.min(3.1,step*.42)*clamp((14-n)/7), at_=(o,i,y)=>{ o.position.set(0,y,-LONG*Math.min(1,(i+1)/n)+len*.42); o.rotation.y=i*2.4; };
    holes.update(n<=5?m:0,(o,i)=>{ at_(o,i,0); o.scale.set(R,R*.9,R); });
    scorch.update(m,(o,i)=>{ at_(o,i,.008); o.scale.set(R*1.3,1,R*1.3); });
    if (!m) holes.mesh.count=scorch.mesh.count=0;
    place.floor.rut.value.set(wear*(.24+.58*deep),wear*(.10+.95*deep),wear*(.55+.45*deep)); smoke.uniforms.power.value=wear*(.35+.65*deep);
  }
  // Waar voet s (0 rechts, 1 links) is als de sprinter p passen ver is. De blokken tellen als pas 0 en -1.
  const spot=k=>k<=0?(k===0?.62:1.42):-LONG*Math.min(1,k/at.n)+at.len*.42*(k>at.n?1.9:1);
  function pose(s,p,u) {
    const {g,shade}=feet[s], side=s?-1:1, tiny=at.n>64, size=Math.max(.42,at.len*(1.3-.3*smooth(.8,1.7,at.len)))*(1-at.wear)+.001; let z, y=0, tip=0;
    if (tiny) { const q=(p+s)%2; z=-LONG*u+(q<1?at.step*(q-.5):at.step*(.5-(q-1))); y=q<1?0:Math.sin((q-1)*Math.PI)*size*.5; tip=q<1?-.1:-.7*Math.sin((q-1)*Math.PI); }
    else {
      const k=2*Math.floor((p+s)/2)-s, q=(p-k)/2, down=.24; // landt bij pas k, komt weer neer bij pas k+2
      const f=q<down?0:(q-down)/(1-down), e=f*f*(3-2*f), a=spot(k), b=spot(k+2), leap=Math.abs(b-a);
      z=a+(b-a)*(f*.35+e*.65); y=Math.sin(Math.PI*f**.8)*Math.min(5.6,.12+leap*.15); tip=f?-1.25*Math.sin(Math.PI*Math.min(1,f*1.25))**.8*(1-f)+.32*Math.sin(Math.PI*f)*f:-.5*Math.max(0,q/down-.45); if (k>=at.n) { z=spot(k); y=0; tip=0; }
    }
    g.position.set(side*at.gap,y+.075*size-Math.sin(tip)*size*.40,z); g.rotation.set(tip,side*-.08,0); g.scale.setScalar(size);
    shade.position.set(side*at.gap,.016,z); shade.rotation.y=0; shade.scale.set(size*.34,1,size*.62); shade.material.opacity=.7*Math.exp(-y*.9)*(1-at.wear);
  }
  // Klaar voor de start: het paar staat naast de blokken te blinken.
  function ready(size) { for (const [s,{g,shade}] of feet.entries()) { const x=s?1.42:2.12, z=s?1.42:.98, turn=1.02-.12*s; g.position.set(x,.075*size,z); g.rotation.set(0,turn,0); g.scale.setScalar(size); shade.position.set(x,.016,z); shade.rotation.y=turn; shade.scale.set(size*.34,1,size*.66); shade.material.opacity=.85*Math.min(1,size); } }

  return {
    width:4.8,height:12,dir:[.10,.345,1],look:[.35,.5,-5.2],halo:'#6f8dff',
    set(n) { if (n&&!raw) begun=null; raw=n||0; count.set(raw); },
    update(t,dt) {
      if (!pool) { pool=root.parent.children.find(o=>o.isSprite); if (pool) pool.visible=false; }
      const n=count.step(dt); if (n!==seen) { seen=n; lay(n); }
      let u=-1;
      if (n&&dt) {
        begun??=t+.35; const c=(t-begun)%(RUN+REST+WAIT);
        if (c>=0&&c<RUN+REST) { u=Math.min(1,c/RUN); const p=u*(at.n>64?RUN*9.5:at.n); pose(0,p,u); pose(1,p,u); const out=smooth(RUN+REST,RUN+REST-.3,c); for (const {g} of feet) g.scale.multiplyScalar(Math.max(.001,out)); U.run.value=c/RUN; }
        else { const k=c<0?1:smooth(RUN+REST,RUN+REST+.35,c); ready(Math.max(.001,READY*k)); U.run.value=-1; }
      } else { ready(READY); U.run.value=-1; }
      comet.material.opacity=u>=0&&u<1?.34:0; if (u>=0) { comet.position.set(0,.2,-LONG*u); comet.scale.setScalar(2.2+2.4*at.wear); }
      smoke.uniforms.time.value=t; place.step(t,u>=0?1:0);
    },
  };
}
