// Een hart rust uit in een roeiboot op een bergmeer, vlak na zonsondergang. Achter de boot loopt zijn hartslag als een lichtende lijn over het meer.
// Hoe hoger de gok, hoe meer pieken er staan en hoe dichter ze op elkaar komen. Leeg: het hart slaapt, er is geen lijn.
import * as THREE from 'three';
import { Clay, join, orb, wire, place } from '../clay.js';
import { matte } from '../studio.js';
import { V, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { lacquer } from './lacquer.js';
import { lens } from './viewpoint.js';
import { ruis, RUIS } from '../ruis.js';

const FAST=480, SPEED=1.75;        // sneller dan acht slagen per seconde kun je niet meer volgen; zo snel lopen de kringen
const ROOM=11, DENSE=9, REACH=27; // zo breed is het beeld bij de lijn; hoogstens zoveel pieken per meter; zo ver loopt de lijn door
const mix=(a,b,k)=>a+(b-a)*k;

// De bekende hartformule in drie richtingen, met een derdemachtswortel; delen door de helling maakt er een afstand van.
function heartGeo() {
  const f=(x,y,z)=>x*x+2.05*z*z+y*y-1-Math.cbrt(x*x+.11*z*z+.0015)*y, e=.01;
  const c=new Clay('#ffffff',.05).add((x,y,z)=>{ const v=f(x,y,z); return v/Math.max(.25,Math.hypot(f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e))/2/e); },[0,.1,0,1.4]);
  return c.build({cell:.05,box:[-1.25,-1.1,-.8,1.25,1.35,.8],shade:.25});
}

/* ---------- roeiboot ---------- : van achter (s=-1) naar de boeg (s=1), de waterlijn op y=0. */
const LONG=3.15, half=s=>s>0?1.3*(1-s**2.5)**.72:1.3*(1-.4*(-s)**2.2), sheer=s=>.80+(s>0?.46*s*s:.16*s*s), keel=s=>-.26+(s>0?.55*s**5:0);
const side=(s,v,inner=0)=>{ const a=v*Math.PI/2, b=Math.max(0,half(s)-inner), k=keel(s)+inner; return [s*LONG+(s>.0?.22*s**6*v:0),k+(sheer(s)-k)*(1-Math.cos(a))**.8,b*Math.sin(a)**.8]; };
function skin(inner) {
  const pos=[], col=[], idx=[], c=new THREE.Color(), N=46, M=36, LAPS=6;
  for (const z of [-1,1]) { const at=pos.length/3; for (let i=0; i<=N; i++) for (let j=0; j<=M; j++) {
    const s=-1+2*i/N, v=j/M, lap=(v*LAPS)%1, p=side(s,v,inner), out=inner?0:.035*(1-lap); pos.push(p[0],p[1],z*(p[2]+out*Math.min(1,p[2]*4)));
    if (inner) c.set(lap<.14?'#4f2f1c':'#a8703f'); else c.set(v>.86?'#1f5a63':'#efe3cc').multiplyScalar(lap<.14&&v>.05?.58:1);
    col.push(c.r,c.g,c.b);
    if (i<N&&j<M) { const q=at+i*(M+1)+j, r=q+M+1; (z>0)!==!!inner?idx.push(q,r,q+1,q+1,r,r+1):idx.push(q,q+1,r,q+1,r+1,r); }
  } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const slab=(x,y,z,w,h,d)=>place(new THREE.BoxGeometry(1,1,1),x,y,z,w,h,d);
function boatGeo() {
  const list=[[skin(0)],[skin(.06)]], rim=z=>Array.from({length:25},(_,i)=>{ const p=side(-1+i/12,1); return [p[0],p[1]+.015,z*(p[2]-.02)]; });
  for (const z of [-1,1]) list.push([wire(rim(z),.062,8,90),'#8a5228',{gloss:.5}]);
  // Spiegel achter, voorsteven, banken en vloerdelen.
  const back=new THREE.Shape(Array.from({length:41},(_,i)=>{ const v=i<=20?1-i/20:i/20-1, p=side(-1,v); return new THREE.Vector2((i<=20?-1:1)*p[2],p[1]); }));
  list.push([new THREE.ExtrudeGeometry(back,{depth:.07,bevelEnabled:false}).rotateY(Math.PI/2).translate(-LONG-.035,0,0),'#8a5228',{gloss:.4}]);
  list.push([wire([[LONG-.05,-.1,0],[LONG+.12,.45,0],[LONG+.24,1.38,0]],.07,8,16),'#8a5228',{gloss:.5}]);
  for (const s of [-.66,.56]) { const w=half(s)*1.84; list.push([slab(s*LONG,sheer(s)-.24,0,.62,.07,w),'#b67b45',{gloss:.4}],[slab(s*LONG,sheer(s)-.29,0,.5,.06,w*.94),'#6b4023']); }
  for (let i=-3; i<=3; i++) list.push([slab(-.2,.14,i*.24,3.5-.2*i*i,.05,.21),i%2?'#8f5d33':'#9c683a']);
  for (let i=0; i<7; i++) { const s=-.84+i*.25; for (const z of [-1,1]) list.push([wire(Array.from({length:7},(_,j)=>{ const p=side(s,.25+j*.12,.12); return [p[0],p[1],z*p[2]]; }),.026,5,12),'#7d4d2a']); }
  // Riemen, binnenboord gelegd: het blad steekt achter over de spiegel.
  for (const z of [-1,1]) {
    const a=[2.3,.93,z*.50], b=[-2.5,1.03,z*.72]; list.push([wire([a,[-.4,.97,z*.66],b],.042,8,10),'#c99a60',{gloss:.4}],[place(new THREE.SphereGeometry(1,16,8),-3.0,1.05,z*.74,.58,.03,.16,[0,0,-.02]),'#c99a60',{gloss:.4}]);
  }
  return join(list);
}
// Een dik kussen waar het hart in wegzakt, met een bies langs de naad.
function pillowGeo() {
  const g=new THREE.SphereGeometry(1,40,24), p=g.attributes.position, f=q=>Math.sign(q)*Math.abs(q)**.62;
  for (let i=0; i<p.count; i++) { const x=f(p.getX(i)), z=f(p.getZ(i)), y=p.getY(i), d=Math.hypot(p.getX(i),p.getZ(i)); p.setXYZ(i,x*1.42,y*.44*(1-.25*d**6)-(y>0?.17*Math.exp(-d*d*3.2):0),z*.98); }
  g.computeVertexNormals();
  const edge=Array.from({length:48},(_,i)=>{ const a=i/48*tau; return [f(Math.sin(a))*1.43,0,f(Math.cos(a))*.99]; }); edge.push(edge[0]);
  return join([[g,'#efe0cf'],[wire(edge,.035,6,140),'#c98a5a']]);
}

/* ---------- lucht, bergen en water ---------- : één koepel. Onder de horizon ligt het meer, met dezelfde lucht erin gespiegeld. */
const AIR=`${RUIS} uniform float time, chop, glow; float star=1.;
  vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
  float ridge(float a,float s){ float q=n2s(vec2(a*2.2+s,s)), w=n2s(vec2(a*6.3+s,s+3.)), e=n2s(vec2(a*17.+s,s+6.)), f=n2s(vec2(a*52.,s+9.)); return 1.15*q*q+.36*(1.-abs(2.*w-1.))+.13*(1.-abs(2.*e-1.))+.045*f; }
  vec3 heaven(vec3 d){
    float h=max(d.y,0.), az=atan(d.x,-d.z), side=exp(-pow(az+.28,2.)*3.2);
    vec3 c=mix(hex(214.,148.,150.),hex(255.,186.,128.),side);
    c=mix(c,mix(hex(140.,128.,176.),hex(214.,148.,160.),side),smoothstep(.02,.13,h)); c=mix(c,hex(70.,98.,160.),smoothstep(.08,.27,h)); c=mix(c,hex(28.,50.,108.),smoothstep(.20,.50,h)); c=mix(c,hex(13.,26.,68.),smoothstep(.42,.95,h));
    float band=smoothstep(.52,.78,n2s(vec2(az*3.4,h*26.))*.6+n2s(vec2(az*9.,h*70.+4.))*.4)*smoothstep(.04,.10,h)*smoothstep(.34,.16,h); c=mix(c,mix(hex(150.,118.,160.),hex(246.,160.,140.),side),band*.5);
    vec2 g=vec2(az*34.,d.y*40.), id=floor(g); float b=h2(id+3.), r=length(fract(g)-.25-.5*vec2(h2(id+7.),h2(id+11.)));
    c+=star*vec3(.85,.9,1.)*smoothstep(.07,.0,r)*step(.80,b)*smoothstep(.16,.42,h)*(.55+.35*sin(time*.9+b*90.));
    // Drie rijen bergen, elk dichterbij en donkerder, met nevel aan de voet.
    float m=.055+.155*ridge(az,1.3), e=max(fwidth(d.y)*1.2,.0008); c=mix(c,mix(mix(hex(150.,130.,172.),hex(226.,160.,160.),side),hex(74.,84.,138.),smoothstep(.0,.13,h)),smoothstep(m+e,m-e,h));
    m=.022+.105*ridge(az+.7,5.1); c=mix(c,mix(mix(hex(122.,118.,166.),hex(190.,142.,160.),side),hex(40.,58.,108.),smoothstep(-.01,.075,h)),smoothstep(m+e,m-e,h));
    m=.006+.030*ridge(az*1.6+2.,8.7)+.007*abs(2.*n2s(vec2(az*190.,2.))-1.); c=mix(c,mix(hex(58.,72.,118.),hex(16.,34.,66.),smoothstep(-.004,.026,h)),smoothstep(m+e,m-e,h));
    return c;
  }`;
function dome(parent,u) {
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.ShaderMaterial({ side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:{ ...u,ruis },
    vertexShader:'varying vec3 dir; void main(){ dir=position; gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww; }',
    fragmentShader:`varying vec3 dir; ${AIR}
      void main(){
        vec3 d=normalize(dir), c;
        if (d.y>0.) c=heaven(d);
        else {
          star=.2; float t=cameraPosition.y/max(-d.y,.0008), near=1./(1.+t*.05); vec2 p=cameraPosition.xz+d.xz*t;
          vec2 g=(n2d(p*vec2(.5,1.1)+vec2(time*.10,time*.05)).yz*.55+n2d(p*vec2(1.3,2.6)-vec2(time*.14,-time*.09)).yz*.30)*.045*near;
          g+=(n2d(p*vec2(1.4,2.2)+vec2(time*.9,time*.6)).yz+n2d(p.yx*3.1-vec2(time*1.3,0.)).yz*.6)*.11*chop*near;
          vec3 r=normalize(vec3(d.x+g.x*.8,-d.y+abs(g.y)*.5+.004,d.z+g.y)); r.y=max(r.y,.002);
          float F=.16+.84*pow(1.-clamp(-d.y,0.,1.),3.2);
          c=mix(hex(12.,38.,72.),heaven(r)*.94,clamp(F,0.,1.)); c+=vec3(1.,.72,.62)*max(g.y,0.)*near*(1.2+2.*chop);
          float q=length(p*vec2(.75,1.)); c+=hex(255.,92.,70.)*glow*.16*exp(-q*.55)*(1.+6.*g.y);
          c=mix(c,hex(150.,126.,166.),smoothstep(60.,700.,t)*.35);
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(h2(gl_FragCoord.xy*.013)-.5)/255.;
      }` }));
  m.frustumCulled=false; m.renderOrder=-20; parent.add(m); return m;
}

/* ---------- de hartslag als lijn ---------- : elke slag is dezelfde rij punten; de shader zet ze op hun plek en maakt de lijn overal even dik. */
const BEAT=[[-.5,0],[-.37,0],[-.30,.09],[-.235,0],[-.11,0],[-.065,-.13],[0,1],[.07,-.30],[.12,0],[.20,.01],[.31,.20],[.42,0],[.5,0]];
function trace(parent,u,veil) {
  const most=Math.ceil(REACH*DENSE), at=[], g=new THREE.InstancedBufferGeometry();
  // Van het midden naar buiten, zodat een rustige hartslag maar een paar slagen hoeft te tekenen.
  for (let k=0; k<=2*most; k++) { const i=k%2?(k+1)/2:-k/2; for (let j=0; j<BEAT.length; j++) { const a=BEAT[j], b=BEAT[j+1]||[.5,0]; at.push(i+(j===BEAT.length-1?1e4:0),a[0],a[1],b[0],b[1]); } }
  const own=new Float32Array(at.length/5*4), num=new Float32Array(at.length/5); for (let i=0; i<num.length; i++) { num[i]=at[i*5]; own.set(at.slice(i*5+1,i*5+5),i*4); }
  g.setAttribute('position',new THREE.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('seg',new THREE.InstancedBufferAttribute(own,4)); g.setAttribute('num',new THREE.InstancedBufferAttribute(num,1)); g.instanceCount=0;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:u,blending:THREE.CustomBlending,blendEquation:veil?THREE.AddEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
    vertexShader:`attribute vec4 seg; attribute float num; uniform float dens, beats, tall, mad, time, thick; varying vec2 q; varying float len, high;
      void main(){
        float i=num>5e3?num-1e4:num, w=min(1.5,1./dens), k=1.-mad*.75*fract(sin(floor(num>5e3?num-1e4:num)*78.233+3.)*43758.5453); bool gap=num>5e3; // het rechte stuk tot de volgende slag
        vec2 a=vec2((i-beats)/dens+seg.x*w,seg.y*tall*k), b=gap?vec2((i+1.-beats)/dens-.5*w,0.):vec2((i-beats)/dens+seg.z*w,seg.w*tall*k);
        vec2 d=b-a; len=length(d); vec2 e=d/max(len,1e-5), n=vec2(-e.y,e.x), p;
        ${veil?'p=mix(a,b,position.x); q=vec2(0.,position.y*.5+.5); p.y+=q.y*(1.1+.9*tall); high=q.y;'
             :'float r=.34*thick; p=mix(a-e*r,b+e*r,position.x)+n*position.y*r; q=vec2(mix(-r,len+r,position.x),position.y*r)/thick; len/=thick; high=0.;'}
        p.y+=.05*sin(p.x*.5+time*.5); vec3 at=vec3(p.x,3.95+p.y,-6.);
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragmentShader:`varying vec2 q; varying float len, high; uniform float power, veil, mad; void main(){
        ${veil?'float k=(1.-high); gl_FragColor=vec4(vec3(1.,.20,.24)*k*k*veil,1.);'
              :'float d=length(vec2(max(max(-q.x,q.x-len),0.),q.y)), core=smoothstep(.050,.022,d), halo=pow(clamp(1.-d/.34,0.,1.),2.6); gl_FragColor=vec4((mix(vec3(1.,.78,.68),vec3(1.,.36,.22),mad)*core+vec3(1.,.16,.15)*halo*.62)*power,1.);'}
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled=false; m.renderOrder=2; m.visible=false; parent.add(m);
  return n=>{ g.instanceCount=Math.min(num.length,n*BEAT.length); m.visible=n>0; };
}

let shapes;
export function restingHeart(root,kit) {
  shapes??={ heart:heartGeo(),boat:boatGeo(),pillow:pillowGeo() };
  const { group,mesh }=kit, scene=root.parent;
  mood(root,{ sky:1.5,key:1.5,rim:2.4,skyColor:'#a9bdf0',groundColor:'#4a3c66',keyColor:'#ffd3c0',rimColor:'#ffb08c',from:[-5,6,7] });
  const u={ time:{value:0},chop:{value:0},glow:{value:0},dens:{value:1},beats:{value:0},tall:{value:1},thick:{value:1},power:{value:1},mad:{value:0},veil:{value:.1} };
  dome(root,u);
  const lines=[trace(root,u,false),trace(root,u,true)];
  // Spiegelbeeld: dezelfde boot ondersteboven, licht golvend en half doorzichtig.
  const wob={ key:'meer',uniforms:{ clock:u.time,wild:u.chop },head:'uniform float clock,wild;\n',body:'transformed.x+=(.014+.07*wild)*sin(position.y*11.+clock*1.9);\n' };
  const wood=matte({ roughness:.6 }), wet=matte({ roughness:.7,transparent:true,opacity:.80,color:'#7f90bc' },wob);
  const paint={ color:'#e3122f',dark:'#5c0217',lamp:'#ffe9df',sky:'#7f8fe0',roughness:.34,shine:1.1 }, red=lacquer(paint), glass=lacquer({ ...paint,shine:.3,key:'meer' },wob);
  red.emissive.set('#a3061c'); glass.emissive.set('#7a0418'); glass.transparent=true; glass.opacity=.78;
  const make=(parent,a,b)=>{ const boat=group(parent), rest=group(boat,-.1,0,0); mesh(boat,shapes.boat,a); mesh(rest,shapes.pillow,a,0,.70,0); return { boat,heart:mesh(rest,shapes.heart,b) }; };
  const real=make(root,wood,red), under=group(root), twin=make(under,wet,glass); under.scale.y=-1; under.traverse(o=>{ o.renderOrder=-10; });
  wet.side=glass.side=THREE.FrontSide;
  const lamp=new THREE.PointLight('#ff6a48',10,9,1.6); real.heart.add(lamp);
  // Kringen: bij elke slag loopt er één van de boot af.
  const wave={ phase:{value:0},pace:{value:0},age:{value:0} };
  const rings=mesh(root,new THREE.PlaneGeometry(44,26).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:wave,
    vertexShader:'varying vec2 w; void main(){ w=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec2 w; uniform float phase,pace,age;
      float up(float d){ if(pace<=0.) return 0.; float back=d/${SPEED.toFixed(2)}, f=fract(phase-back*pace), x=(f>.5?f-1.:f)/pace*${SPEED.toFixed(2)}, k=min(.24,.3*${SPEED.toFixed(2)}/pace); return smoothstep(0.,.12,age-back)*exp(-x*x/k/k)*exp(-d*.22)*min(1.,k*6.); }
      void main(){ vec2 q=vec2(max(abs(w.x)-2.2,0.),w.y*.95); float d=max(0.,length(q)-.85), s=(up(d+.03)-up(d-.03))/.06, a=clamp(abs(s)*.16+up(d)*.16,0.,.7)*smoothstep(12.,7.,length(w*vec2(.6,1.))); gl_FragColor=vec4(s>0.?vec3(1.,.66,.58):vec3(.05,.08,.20),a); }` }),0,.01,0);
  rings.renderOrder=-5;
  const shot=lens(scene,{ look:V(-.1,2.25,0),turn:.0,up:.05,w:7.9,h:7.5 },(_,__,cam)=>{ cam.near=.5; cam.far=200; cam.updateProjectionMatrix(); });
  scene.onAfterRender=(_,__,cam)=>{ cam.near=.1; cam.far=900; };
  let n=0, want=1, dens=1, first=true;
  return { width:8,height:7.5,dir:[0,.05,1],look:[0,2.25,0],halo:'#000000',
    set(v) {
      if (v===n) return;
      const fresh=!n; n=v; const pace=Math.min(n,FAST)/60; want=Math.min(DENSE,Math.max(1,n)**.72*.72/ROOM); if (fresh) dens=want;
      wave.pace.value=pace; wave.age.value=0; wave.phase.value=-.2*pace; // de eerste slag komt meteen na het typen
    },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(o=>o.isSprite); if (pool) pool.visible=false; }
      const pace=wave.pace.value, l=Math.log10(Math.max(1,n)), k=glide(dt,6), wild=n?clamp((l-2.2)/3.4):0; u.time.value=t;
      if (dt) { wave.phase.value+=dt*pace; wave.age.value=Math.max(0,wave.phase.value)/Math.max(pace,1e-6); } else { wave.phase.value=.08; wave.age.value=99; }
      const go=(q,to)=>{ q.value+=(to-q.value)*k; };
      dens*=(want/dens)**k; u.dens.value=dens; u.beats.value=((wave.phase.value%1)+1)%1; go(u.chop,wild); go(u.mad,n?clamp((l-2.6)/2.4):0); go(u.tall,1.45+.17*Math.min(l,8)); go(u.thick,1-.5*clamp((dens-.8)/4)); go(u.veil,n?.05+.045*Math.min(l,8):0);
      const shown=n?Math.min(2*Math.ceil(REACH*dens)+3,2*Math.ceil(REACH*DENSE)+1):0; lines.forEach(f=>f(shown));
      const p=((wave.phase.value%1)+1)%1, on=pace&&wave.phase.value>=-.05/Math.max(pace,1)?1:0, s=Math.min(p,1-p)/Math.max(pace,.001), late=(p+(p<.5?0:-1))/Math.max(pace,.001)-.3;
      const thump=on*(Math.exp(-s*s*130)+.42*Math.exp(-late*late*150)*(pace<2.2?1:0))*(pace>5?.7:1), hot=n?clamp(l/5):0;
      const size=1.3*(1+.12*thump), rock=.016*Math.sin(t*.7)+.045*wild*Math.sin(t*5.3), bob=.02*Math.sin(t*.9)+.05*wild*Math.sin(t*7.1);
      for (const q of [real,twin]) {
        q.boat.rotation.set(rock,.30,.3*rock); q.boat.position.y=bob*(q===twin?-1:1); q.heart.position.set(.0,1.99+.05*thump,.05);
        q.heart.scale.set(size*(1+.03*thump),size*(1-.02*thump),size*(1+.12*thump)); q.heart.rotation.set(-.16,-.22,-.10+.02*Math.sin(t*.6)+.02*wild*Math.sin(t*47));
      }
      red.emissiveIntensity=.34+.35*hot+.5*thump; glass.emissiveIntensity=.3+.3*hot+.3*thump; lamp.intensity=9+10*hot+16*thump; u.glow.value=.55+.6*hot+.9*thump;
    },
  };
}
