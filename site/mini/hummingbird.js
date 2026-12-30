// Een blauwkeelkolibrie bij een trompetbloem. Zijn hart gloeit door de borst; elke slag stuurt één kring de lucht in.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { bake } from '../craft.js';
import { matte } from '../studio.js';
import { glide } from './flow.js';
import { tau } from './kit.js';

const GREEN='#2f9a58', BRONZE='#7d9a3c', GREY='#c3c6cf', BLUE='#0828a4', DARK='#1d2230', WHITE='#fbf7ef';
const YAW=.2, BIG=1.52, HEART=[0,.08,.34];
let shapes;

// Bek naar +z, staart omlaag en naar achteren. De beide helften zijn gelijk.
function body() {
  const c=new Clay(GREEN,.12);
  c.limb([0,-.62,-.5],[0,.2,-.02],.25,.4)
    .ball([0,.1,.1],[.4,.47,.4],{k:.14})
    .limb([0,.2,.02],[0,.74,.26],.33,.25,{k:.12})
    .ball([0,.83,.31],[.295,.27,.33],{k:.09})
    .ball([0,.79,.55],[.13,.105,.17],{k:.1})
    .limb([0,-.62,-.5],[0,-.95,-.72],.22,.1,{k:.1})
    .ball([.3,.24,-.12],[.15,.21,.24],{both:true,k:.1})
    .ball([.11,-.52,-.08],[.09,.1,.1],{both:true,k:.05,c:WHITE,edge:.05})
    .paint([0,-.16,.3],[.36,.62,.4],GREY,{soft:.42})
    .paint([0,-.62,-.2],[.2,.3,.24],WHITE,{soft:.5,power:.8})
    .paint([0,.52,.49],[.27,.27,.25],BLUE,{soft:.14})
    .paint([.27,.93,.3],[.09,.035,.2],WHITE,{both:true,soft:.3})
    .paint([.25,.69,.44],[.08,.026,.16],WHITE,{both:true,soft:.3})
    .paint([.27,.81,.42],[.09,.07,.17],'#28433d',{both:true,soft:.5,power:.8})
    .paint([0,.3,-.36],[.26,.5,.16],BRONZE,{soft:.8,power:.5})
    .rough((x,y,z)=>(noise(x*16,y*9,z*13)-.5)*.018*Math.min(1,Math.max(0,.5-z)*3));
  const list=[[c.build({cell:.029,box:[-.62,-1.12,-.95,.62,1.18,.86],shade:.55})]];
  // Lange, dunne snavel met een heel lichte bocht.
  list.push([wire([[0,.8,.62],[0,.785,1.0],[0,.755,1.45],[0,.71,1.92]],.033,9,30),DARK,{gloss:.75}],
    [wire([[0,.772,.62],[0,.757,1.0],[0,.732,1.42],[0,.7,1.84]],.027,8,24),'#343a4c',{gloss:.6}]);
  for (const s of [-1,1]) list.push([orb(s*.226,.868,.475,.066,.074,.072,[0,s*.35,0],18),'#0d0d14',{gloss:1}],
    [orb(s*.262,.899,.515,.017,.019,.015,[0,0,0],10),[4,4,4]],
    [wire([[s*.1,-.6,-.05],[s*.11,-.72,.02],[s*.1,-.75,.1]],.018,6,8),'#4a4550'],
    ...[-1,0,1].map(k=>[wire([[s*.1,-.74,.08],[s*.1+k*.035,-.79,.12],[s*.1+k*.04,-.83,.09]],.01,5,6),'#4a4550']));
  return join(list);
}

// Eén slagpen of staartpen als gebogen blad: smal bij de schacht, rond aan de punt.
function feather(L,W,bend,droop,tip) {
  const pos=[], index=[], tint=[], N=12, a=new THREE.Color(), b=new THREE.Color(tip[1]||tip[0]);
  for (let i=0; i<=N; i++) {
    const k=i/N, w=W*(.42+.58*Math.sin(Math.min(1,k*1.25)*Math.PI/2))*Math.sqrt(Math.max(0,1-k**7))+.002;
    const x=k*L, z=-bend*k*k*L, y=-droop*k*k*L;
    pos.push(x,y,z-w*.72, x,y+.012,z, x,y,z+w*.28);
    a.set(tip[0]); if (k>.74) a.lerp(b,Math.min(1,(k-.74)*6));
    for (const q of [.82,1.25,1.02]) tint.push(a.r*q,a.g*q,a.b*q);
    if (i<N) for (const q of [0,1]) { const p=i*3+q; index.push(p,p+1,p+3,p+1,p+4,p+3); }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
  g.setIndex(index); g.computeVertexNormals();
  return g;
}
// Vleugel naar +x, voorrand naar +z.
function wing() {
  const list=[], tone=['#59617a','#4d5570','#67708a'];
  for (let i=0; i<10; i++) {
    const k=i/9, g=feather(1.86-1.02*k**1.15,.17+.05*k,.2+.1*k,.05,[tone[i%3]]);
    g.rotateY(.06+1.12*k**1.1).translate(.16+.05*(1-k),-.012*i,.05-.1*k);
    list.push([g,null,{gloss:.35}]);
  }
  for (let i=0; i<7; i++) list.push([feather(.66-.045*i,.13,.1,.04,['#3f8f63']).rotateY(.1+i*.17).translate(.02,.03-.004*i,.06-.02*i),null,{gloss:.4}]);
  list.push([wire([[-.06,0,.02],[.2,.03,.1],[.46,.03,.09],[.8,.012,.03]],.05,8,16),GREEN]);
  return join(list);
}
function tail() {
  const list=[];
  for (let i=0; i<8; i++) {
    const u=(i-3.5)/3.5, edge=Math.abs(u)>.5;
    const g=feather(1.02+.1*(1-u*u),.15,.0,.04,['#252b3d',edge?WHITE:'#2f4a4a']);
    g.rotateY(Math.PI/2+u*.42).translate(u*.055,-.012*Math.abs(i-3.5),0);
    list.push([g,null,{gloss:.4}]);
  }
  return join(list);
}

// Trompetbloem: hart in de oorsprong, opening naar +z. Vijf lobben krullen aan de rand terug.
function trumpet() {
  const R=26, S=80, pos=[], tint=[], index=[], c=new THREE.Color(), deep=new THREE.Color('#e2492f'), mid=new THREE.Color('#ff7d3c'), pale=new THREE.Color('#ffd06e');
  for (let i=0; i<=R; i++) for (let j=0; j<S; j++) {
    const k=i/R, a=j/S*tau, lobe=Math.abs(Math.cos(a*2.5)), rim=Math.max(0,(k-.62)/.38);
    const r=.1+.2*k**1.2+.62*rim**1.35*(.62+.38*lobe**.55), z=1.5*Math.min(k,.8)/.8-.42*Math.max(0,rim-.45)**1.5+.07*rim*Math.sin(a*5+1);
    pos.push(Math.sin(a)*r,Math.cos(a)*r,z);
    c.copy(mid).lerp(deep,Math.min(1,.15+rim*1.05)).lerp(pale,k>.55?Math.max(0,.75-Math.abs(k-.62)*5):0);
    const vein=1-.13*Math.max(0,Math.cos(a*15))**8*rim;
    tint.push(c.r*vein,c.g*vein,c.b*vein);
    if (i<R) { const p=i*S+j, q=i*S+(j+1)%S; index.push(p,q,p+S,q,q+S,p+S); }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
  g.setIndex(index); g.computeVertexNormals();
  const list=[[g,null,{gloss:.25}]];
  for (let i=0; i<5; i++) {
    const a=i/5*tau+.3;
    list.push([wire([[0,0,.55],[Math.sin(a)*.06,Math.cos(a)*.06,1.1],[Math.sin(a)*.11,Math.cos(a)*.11,1.52]],.014,6,12),'#fff0b8'],
      [orb(Math.sin(a)*.11,Math.cos(a)*.11,1.54,.036,.036,.05,[0,0,0],8),'#ffcf4a']);
  }
  list.push([orb(0,0,-.02,.135,.135,.2),'#5f8f3c']);
  for (let i=0; i<5; i++) { const a=i/5*tau; list.push([orb(Math.sin(a)*.1,Math.cos(a)*.1,.17,.045,.045,.17,[0,0,0],8),'#6fa046']); }
  return join(list);
}
// Blad naar +x met een vouw over de nerf en golvende randen.
function leaf(L=1.5,W=.42) {
  const N=20, M=6, pos=[], tint=[], index=[], c=new THREE.Color();
  for (let i=0; i<=N; i++) for (let j=-M; j<=M; j++) {
    const k=i/N, w=W*Math.sin(Math.PI*k**.8)**.85*(1-.25*k), v=j/M;
    pos.push(k*L,.24*Math.abs(v)*w-.5*k*k*L*.42+.03*Math.sin(k*20)*Math.abs(v)**3,v*w);
    c.set(j===0?'#a5cf72':'#3f9a50').multiplyScalar(1-.16*Math.abs(Math.sin((k*7-Math.abs(v)*1.1)*Math.PI))**6-.1*Math.abs(v));
    tint.push(c.r,c.g,c.b);
    if (i<N&&j<M) { const p=i*(2*M+1)+j+M, q=p+2*M+1; index.push(p,p+1,q,p+1,q+1,q); }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
  g.setIndex(index); g.computeVertexNormals();
  return join([[g,null,{gloss:.3}]]);
}

/* Veertjes als dakpannen over het lijf, met een metalen weerschijn. Rond het hart gloeit de huid van binnenuit. */
function plumage(beat) {
  const m=matte({roughness:.6}), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{
    base(sh);
    sh.uniforms.uBeat=beat;
    sh.vertexShader='varying vec3 vSkin;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSkin=position;');
    sh.fragmentShader='varying vec3 vSkin; uniform float uBeat;\n'+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float along=vSkin.y*.86+vSkin.z*.5, round1=atan(vSkin.x,vSkin.z*.86-vSkin.y*.5+.12);
        float row=along*15., id=floor(row); vec2 cell=vec2(fract(round1*5.6+mod(id,2.)*.5)-.5,fract(row));
        float edge=length(vec2(cell.x*1.05,(1.-cell.y)*.62)), scale1=smoothstep(.62,.3,edge)*.42+.72+.16*cell.y;
        float body1=(1.-step(.1,vGloss))*step(vSkin.z,.8);
        diffuseColor.rgb*=mix(1.,scale1,body1);`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float face1=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
        float green1=smoothstep(.02,.16,diffuseColor.g-diffuseColor.r)*body1, blue1=smoothstep(.1,.4,diffuseColor.b-diffuseColor.r)*body1;
        totalEmissiveRadiance+=vec3(.62,.62,.08)*green1*face1*.55+vec3(.05,.45,.9)*blue1*(.02+face1*.45);
        float near1=length(vSkin-vec3(${HEART.map(v=>v.toFixed(2)).join()}));
        totalEmissiveRadiance+=vec3(1.,.16,.2)*exp(-near1*near1*9.)*uBeat*body1;`);
  };
  m.customProgramCacheKey=()=>'veren';
  return m;
}
// Kringen in de lucht: één per hartslag, dus hoe sneller het hart, hoe dichter ze op elkaar zitten.
function waves(parent) {
  const u={gap:{value:3},phase:{value:0},power:{value:0}};
  const m=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,
    vertexShader:'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec2 p; uniform float gap,phase,power;
      void main(){
        float r=length(p), k=r/gap-phase, w=fwidth(r)/gap*1.5, d=abs(fract(k)-.5);
        float line=smoothstep(.5-min(.2,.022/gap+.05)-w,.5-w*.3,d);
        float fade=smoothstep(.5,1.1,r)*(1.-smoothstep(1.6,3.75,r));
        gl_FragColor=vec4(vec3(1.,.62,.74)*line*fade*power,1.);
        #include <colorspace_fragment>
      }`,
  }));
  m.renderOrder=-1;
  parent.add(m);
  return u;
}

export function hummingbird(root,kit,item) {
  shapes??={body:body(),wing:wing(),tail:tail(),trumpet:trumpet(),leaf:leaf()};
  const { group,mesh,sign }=kit, beat={value:0}, skin=plumage(beat), plain=matte({side:THREE.DoubleSide});
  const u=waves(root), all=group(root), bird=group(all,.75,.3,0), pose=group(bird);
  pose.rotation.set(0,-Math.PI/2+YAW,0);
  const lean=group(pose);
  mesh(lean,shapes.body,skin);
  const rudder=group(lean,0,-.86,-.66);
  mesh(rudder,shapes.tail,plain).rotation.z=.75;
  // De staart ligt eerst plat naar achteren; kantel hem omlaag.
  rudder.rotation.set(-.95,0,0);
  const wings=[-1,1].map(s=>{
    const hold=group(lean,s*.27,.36,-.06); hold.scale.x=s;
    const blades=Array.from({length:6},(_,i)=>{
      const paint=i?new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.2-.026*i,depthWrite:false,side:THREE.DoubleSide,roughness:.7}):plain;
      const b=group(hold); mesh(b,shapes.wing,paint); return b;
    });
    return { s,blades };
  });
  // De bloem hangt aan een boogvormige tak links in beeld.
  const plant=group(all), stem=bake((g,{curve,ball})=>{
    curve(g,'#4d7f3d',[[-3.3,-3.6,-.5],[-3.35,-2.2,-.4],[-3.15,-.9,-.2],[-2.95,.7,.3],[-2.55,1.28,.66]],.065);
    curve(g,'#4d7f3d',[[-3.28,-1.5,-.3],[-2.95,-1.2,.1],[-2.55,-1.1,.35]],.04);
    ball(g,'#6fa046',-2.5,-1.09,.38,.12,.1,.1);
    ball(g,'#e2583a',-2.28,-1.02,.44,.25,.13,.13).rotation.z=.25;
  });
  mesh(plant,stem,plain);
  const flower=group(plant,-2.5,1.33,.68); flower.rotation.set(-.03,Math.PI/2+YAW,0,'YXZ');
  mesh(flower,shapes.trumpet,plain); flower.scale.setScalar(1.05);
  const leaves=[[-3.3,-2.1,-.35,.42,-.1,1.05],[-3.33,-2.5,-.4,2.75,.35,.95],[-3.2,-.35,-.05,2.6,.55,.8]].map(([x,y,z,yaw,up,s])=>{
    const l=group(plant,x,y,z); l.rotation.set(yaw>1.6?-.85:.75,yaw>1.6?Math.PI:0,yaw>1.6?-up:up,'YZX'); l.scale.setScalar(s); mesh(l,shapes.leaf,plain); return l;
  });
  if (item.signs) [['+',leaves[0]],['×',leaves[1]],['−',leaves[2]]].forEach(([mark,l])=>{
    const g=sign(l,'#c9ec9a',mark,.72,-.02,0,.3,.05); g.rotation.x=-Math.PI/2; g.rotation.y=-.1;
  });
  let phase=.18, now=0, want=0;
  return {
    height:7.3,width:8.2,dir:[.4,.5,10],look:[-.05,.0,0],halo:'#ffa0c8',
    set(n) { want=n; if (!n) now=0; else if (!now) now=n; },
    update(t,dt) {
      now=now&&want?now*(want/now)**glide(dt,7):want;
      const n=now, gap=n?Math.min(7,Math.max(.15,2.6*(60/n)**.54)):0, rate=n?1.6/gap:.55;
      phase=dt?(phase+dt*rate)%1e4:.18;
      const f=phase%1, knock=Math.exp(-f*5)+.55*Math.exp(-(((f-.3)/.09)**2)), hum=1/(1+(rate/5)**2);
      const power=n?Math.min(1,.35+Math.log10(n+1)*.2):.3;
      beat.value=power*(1.1+(knock-.3)*1.1*hum);
      u.power.value+=((n?.1+.24*Math.min(1,gap/.6):0)-u.power.value)*glide(dt,6);
      if (gap) u.gap.value+=(gap-u.gap.value)*glide(dt,7);
      u.phase.value=phase;
      const hover=Math.sin(t*1.9)*.05;
      bird.position.set(.75+.05*Math.sin(t*1.1),.3+hover,0);
      root.children.at(-2).position.set(bird.position.x-.25,bird.position.y+.1,-1.2);
      lean.rotation.x=-.02+.025*Math.sin(t*1.3);
      pose.scale.setScalar(BIG*(1+.012*knock*hum));
      rudder.rotation.x=-.95+.09*Math.sin(t*1.9+.8);
      // De slag gaat zo snel dat je naast de vleugel zijn eigen spoor ziet.
      const sweep=.5+.5*Math.sin(t*23);
      for (const { blades } of wings) blades.forEach((b,i)=>{
        const k=dt?Math.min(1,Math.max(0,i?(i-.5)/5:sweep)):i/5;
        b.rotation.set(.35-.5*k,.55-.75*k,1.05-1.35*k,'ZYX');
      });
      plant.rotation.z=.012*Math.sin(t*.8);
      flower.rotation.x=-.03+.02*Math.sin(t*1.9);
    },
  };
}
