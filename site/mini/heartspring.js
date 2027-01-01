/* Een blauwkeelkolibrie boven een stille poel in het regenwoud. Je ziet zijn hart door de veren heen kloppen; elke slag stuurt één kring door de lucht en over het water:
   hoe sneller het hart, hoe dichter de kringen. Onder de vijftig slagen slaapt hij op de tak, zoals kolibries in een koude nacht echt doen.
   Bij een razend hart danst het water in druppels omhoog. */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { bake } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { lens } from './optics.js';
import { FOREST, POND, SUN, bead, dewForest, perch, pieces as woods, shared, wet } from './dewforest.js';

const clamp01=v=>Math.min(1,Math.max(0,v)), GREEN='#1f8f4e', BRONZE='#7f9a34', GREY='#c9ccd0', BLUE='#1236c8', DARK='#1d2230', WHITE='#fbf7ef', HEART=[0,.10,.34], BIG=1.5, HOME=V(.88,.47,.02), mix=(a,b,k)=>a+(b-a)*k;
// Snavel naar +z, staart omlaag en naar achteren.
function body() {
  const c=new Clay(GREEN,.12); c.limb([0,-.62,-.5],[0,.2,-.02],.25,.4).ball([0,.1,.1],[.4,.47,.4],{ k:.14 }).limb([0,.2,.02],[0,.74,.26],.33,.25,{ k:.12 }).ball([0,.83,.31],[.295,.27,.33],{ k:.09 }).ball([0,.79,.55],[.13,.105,.17],{ k:.1 }).limb([0,-.62,-.5],[0,-.95,-.72],.22,.1,{ k:.1 }).ball([.3,.24,-.12],[.15,.21,.24],{ both:true,k:.1 }).ball([.11,-.52,-.08],[.09,.1,.1],{ both:true,k:.05,c:WHITE,edge:.05 })
    .paint([0,-.16,.3],[.34,.60,.36],GREY,{ soft:.42 }).paint([0,-.62,-.2],[.2,.3,.24],WHITE,{ soft:.5,power:.8 }).paint([0,.50,.49],[.28,.29,.26],BLUE,{ soft:.14 }).paint([.27,.94,.30],[.09,.030,.2],WHITE,{ both:true,soft:.3 }).paint([.25,.69,.44],[.08,.026,.16],WHITE,{ both:true,soft:.3 }).paint([.27,.81,.42],[.09,.07,.17],'#1d3a38',{ both:true,soft:.5,power:.85 }).paint([0,.3,-.36],[.26,.5,.16],BRONZE,{ soft:.8,power:.5 })
    .rough((x,y,z)=>(noise(x*16,y*9,z*13)-.5)*.018*Math.min(1,Math.max(0,.5-z)*3));
  const L=[[c.build({ cell:.031,box:[-.62,-1.12,-.95,.62,1.18,.86],shade:.55 })]]; L.push([wire([[0,.8,.62],[0,.785,1.0],[0,.755,1.45],[0,.71,1.92]],.031,9,30),DARK,{ gloss:.75 }],[wire([[0,.772,.62],[0,.757,1.0],[0,.732,1.42],[0,.7,1.84]],.026,8,24),'#343a4c',{ gloss:.6 }]);
  for (const s of [-1,1]) L.push([wire([[s*.1,-.6,-.05],[s*.11,-.72,.02],[s*.1,-.75,.1]],.018,6,8),'#4a4550'],...[-1,0,1].map(k=>[wire([[s*.1,-.74,.08],[s*.1+k*.035,-.79,.12],[s*.1+k*.04,-.83,.09]],.01,5,6),'#4a4550'])); return join(L);
}
const eyes=()=>join([-1,1].flatMap(s=>[[orb(s*.226,.868,.475,.066,.074,.072,[0,s*.35,0],18),'#0b0a10',{ gloss:1 }],[orb(s*.262,.899,.515,.017,.019,.015,undefined,10),[4,4,4]],[orb(s*.268,.846,.500,.009,.009,.009,undefined,8),[1.1,1.3,.9]]]));
const lids=()=>join([-1,1].flatMap(s=>[[orb(s*.231,.868,.476,.071,.079,.077,[0,s*.35,0],16),'#3c6b52'],[wire([[s*.262,.862,.412],[s*.300,.846,.478],[s*.262,.858,.546]],.008,5,12),'#12201c']]));
function feather(L,W,bend,droop,tip) { // gebogen pen met baarden: smal bij de schacht, rond aan de punt
  const pos=[], idx=[], col=[], N=12, a=new THREE.Color(), b=new THREE.Color(tip[1]||tip[0]); for (let i=0; i<=N; i++) { const k=i/N, w=W*(.42+.58*Math.sin(Math.min(1,k*1.25)*Math.PI/2))*Math.sqrt(Math.max(0,1-k**7))+.002, x=k*L, z=-bend*k*k*L, y=-droop*k*k*L; pos.push(x,y,z-w*.72,x,y+.012,z,x,y,z+w*.28); a.set(tip[0]); if (k>.74) a.lerp(b,Math.min(1,(k-.74)*6)); const bar=i%2?.93:1.05; for (const q of [.62,1.12,.80]) col.push(a.r*q*bar,a.g*q*bar,a.b*q*bar); if (i<N) for (const q of [0,1]) { const p=i*3+q; idx.push(p,p+1,p+3,p+1,p+4,p+3); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function wing() { const L=[], tone=['#4a536c','#3e475f','#56607a']; for (let i=0; i<10; i++) { const k=i/9; L.push([feather(1.90-1.02*k**1.15,.17+.05*k,.2+.1*k,.05,[tone[i%3]]).rotateY(.06+1.12*k**1.1).translate(.16+.05*(1-k),-.012*i,.05-.1*k),null,{ gloss:.5 }]); } for (let i=0; i<9; i++) L.push([feather(.70-.04*i,.12,.1,.04,['#2f8f60','#4fae6c']).rotateY(.06+i*.14).translate(.02,.034-.004*i,.07-.02*i),null,{ gloss:.6 }]); for (let i=0; i<6; i++) L.push([feather(.40-.03*i,.10,.1,.03,['#38a266','#6fc06a']).rotateY(.02+i*.2).translate(.0,.050-.003*i,.07-.02*i),null,{ gloss:.6 }]); L.push([wire([[-.06,0,.02],[.2,.03,.1],[.40,.012,.09],[.56,.004,.06]],.024,8,16),GREEN],[orb(-.02,.01,.03,.13,.07,.11),GREEN]); for (let i=0; i<9; i++) L.push([feather(.62-.035*i,.13,.1,.0,['#2f8f60','#4fae6c']).rotateY(.04+i*.15).translate(.0,-.030-.004*i,.09-.02*i),null,{ gloss:.6 }]); return join(L); }
function tail() { const L=[]; for (let i=0; i<8; i++) { const u=(i-3.5)/3.5; L.push([feather(1.02+.1*(1-u*u),.15,0,.04,['#26304a',Math.abs(u)>.5?WHITE:'#2f5a5a']).rotateY(Math.PI/2+u*.42).translate(u*.055,-.012*Math.abs(i-3.5),0),null,{ gloss:.6 }]); } return join(L); }
// Dichtgevouwen vleugel langs het lijf, voor als hij slaapt.
function folded() { const L=[], lay=(g,x,y,z,fan,out)=>{ const d=V(-.17+out,-.86,-.50+fan).normalize(), up=V(1,.05,-.22), w=V().crossVectors(d,up).normalize(); up.crossVectors(w,d); return g.applyMatrix4(new THREE.Matrix4().makeBasis(d,up,w).setPosition(x,y,z)); }; for (let i=0; i<8; i++) L.push([lay(feather(1.60-.13*i,.15,.03,.02,[['#59617a','#4d5570','#67708a'][i%3]]),.40+.010*i,.30-.02*i,-.20+.035*i,-.10+.045*i,0),null,{ gloss:.4 }]); for (let r=0; r<4; r++) for (let i=0; i<5; i++) L.push([lay(feather(.52-.07*r,.13,.03,.06,[['#2c8a55','#38a064','#4fb06c'][(i+r)%3]]),.415+.018*r-.02*Math.abs(i-2),.44-.10*r+.1*(3-r)*.3,-.26+.10*i-.03*r,-.12+.10*i,-.03),null,{ gloss:.5 }]); return join(L); }
function trumpet() { // hart in de oorsprong, opening naar +z; vijf lobben krullen terug
  const Rr=30, S=90, pos=[], col=[], idx=[], c=new THREE.Color(), deep=new THREE.Color('#d8321f'), mid=new THREE.Color('#ff6a2e'), pale=new THREE.Color('#ffd06e'); for (let i=0; i<=Rr; i++) for (let j=0; j<S; j++) { const k=i/Rr, a=j/S*tau, lobe=Math.abs(Math.cos(a*2.5)), rim=Math.max(0,(k-.62)/.38), r=.1+.2*k**1.2+.66*rim**1.35*(.58+.42*lobe**.55), z=1.5*Math.min(k,.8)/.8-.46*Math.max(0,rim-.45)**1.5+.07*rim*Math.sin(a*5+1)+.022*rim*Math.sin(a*15+k*9); pos.push(Math.sin(a)*r,Math.cos(a)*r,z); c.copy(mid).lerp(deep,Math.min(1,.10+rim*1.0)).lerp(pale,k>.52?Math.max(0,.85-Math.abs(k-.62)*5):0); const v=1-.24*Math.max(0,Math.cos(a*15))**8*rim-.10*noise(Math.sin(a)*6+9,k*8,Math.cos(a)*6+9); col.push(c.r*v,c.g*v,c.b*v); if (i<Rr) { const p=i*S+j, q=i*S+(j+1)%S; idx.push(p,q,p+S,q,q+S,p+S); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); const L=[[g,null,{ gloss:.45 }]]; for (let i=0; i<5; i++) { const a=i/5*tau+.3; L.push([wire([[0,0,.55],[Math.sin(a)*.06,Math.cos(a)*.06,1.1],[Math.sin(a)*.11,Math.cos(a)*.11,1.52]],.014,6,12),'#fff0b8'],[orb(Math.sin(a)*.11,Math.cos(a)*.11,1.54,.036,.036,.05,undefined,8),'#ffcf4a']); } L.push([orb(0,0,-.02,.135,.135,.2),'#5f8f3c']); for (let i=0; i<5; i++) { const a=i/5*tau; L.push([orb(Math.sin(a)*.1,Math.cos(a)*.1,.17,.045,.045,.17,undefined,8),'#6fa046']); } return join(L);
}
const vine=()=>bake((g,{ curve,ball })=>{ curve(g,'#4f7a3a',[[-4.6,4.6,-1.6],[-4.2,3.5,-.9],[-3.75,2.6,-.2],[-3.25,1.95,.35],[-2.62,1.60,.66]],.062); curve(g,'#4f7a3a',[[-4.0,3.1,-.6],[-4.1,2.3,-.1],[-3.95,1.5,.3]],.038); ball(g,'#6fa046',-3.94,1.42,.32,.10,.13,.10); ball(g,'#d8402a',-3.92,1.18,.34,.13,.27,.13); curve(g,'#4f7a3a',[[-4.3,3.9,-1.1],[-3.6,3.9,-.7],[-3.1,3.6,-.3]],.032); ball(g,'#6fa046',-3.05,3.56,-.27,.09,.09,.09); ball(g,'#e25a34',-2.86,3.42,-.18,.21,.11,.11).rotation.z=-.6; });
/* Elk veertje is een spiegeltje met een eigen stand: van opzij kleurt het groen naar goud en blauw. Het hart gloeit van binnenuit. */
function plumage(u) {
  const m=wet(u,{ key:'veren',through:0,shine:.8,options:{ roughness:.55,side:0 } }), old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      float along=vL.y*.86+vL.z*.5, about=atan(vL.x,vL.z*.86-vL.y*.5+.12), row=along*(30.-7.*smoothstep(.2,-.6,vL.y)), line=floor(row); vec2 cell=vec2(about*11.5+mod(line,2.)*.5,line), at=vec2(fract(cell.x)-.5,fract(row)); float who=fh(floor(cell)), who2=fh(floor(cell)+9.1), edge=length(vec2(at.x*1.1,(1.-at.y)*.55)), barb=.5+.5*sin(at.x*46.+(at.y-.5)*9.*sign(at.x)), scale1=mix(.62,1.,smoothstep(.70,.28,edge))*(.90+.14*barb)*(.86+.28*who), coat1=(1.-step(.1,vGloss))*step(vL.z,.8);
      normal=normalize(normal+coat1*(.34*(vec3(who,who2,.5)-.5)+vec3(at.x*.24,(at.y-.5)*-.26,0.)));`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      { vec3 v=normalize(vViewPosition); float f=clamp(dot(normal,v),0.,1.), green=smoothstep(.03,.20,vColor.g-vColor.r)*coat1, blue=smoothstep(.10,.42,vColor.b-vColor.r)*coat1; diffuseColor.rgb*=mix(1.,.55+.62*scale1,coat1);
        vec3 iris=mix(hex(18.,96.,150.),mix(hex(214.,196.,40.),hex(24.,188.,92.),smoothstep(.45,.88,f)),smoothstep(.10,.48,f)), gem=mix(hex(120.,30.,210.),mix(hex(20.,196.,236.),hex(24.,76.,255.),smoothstep(.5,.9,f)),smoothstep(.15,.55,f)); vec3 L=normalize((viewMatrix*vec4(${SUN.toArray().map(v=>v.toFixed(4))},0.)).xyz), h=normalize(L+v); float glint=pow(max(dot(normal,h),0.),22.);
        diffuseColor.rgb=mix(diffuseColor.rgb,iris*(.45+.6*scale1),green*.78); totalEmissiveRadiance+=iris*green*(.10+1.25*glint+.22*pow(1.-f,2.))*scale1; diffuseColor.rgb=mix(diffuseColor.rgb,gem*.6,blue*.8); totalEmissiveRadiance+=gem*blue*(.16+1.9*glint+.30*pow(1.-f,2.))*(.4+.6*scale1);
        float near1=length((vL-vec3(${HEART.map(v=>v.toFixed(2))}))*vec3(1.,.9,1.)); totalEmissiveRadiance+=(vec3(1.,.10,.05)*exp(-near1*near1*11.)+vec3(1.,.55,.20)*exp(-near1*near1*42.)*.8)*uGlow*(1.-step(.1,vGloss)); }`); };
  m.customProgramCacheKey=()=>'kolibrie'; return m;
}

/* Het hart zelf, dwars door de veren zichtbaar. Eén vlak naar de kijker: een bol rood hart, zijn gloed, en per slag een hartvormige kring. */
function pulse() {
  const u={ uBeat:{ value:0 },uPower:{ value:0 },uGap:{ value:1 },uPhase:{ value:0 },uRing:{ value:0 },uSize:{ value:1 } }, m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ uniforms:u,transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    vertexShader:'varying vec2 p; void main(){ p=position.xy*3.2; vec4 e=modelViewMatrix*vec4(0.,0.,0.,1.); e.xy+=position.xy*1.72; gl_Position=projectionMatrix*e; }',
    fragmentShader:`varying vec2 p; uniform float uBeat,uPower,uGap,uPhase,uRing,uSize; float q2(vec2 v){ return dot(v,v); } float heart(vec2 v){ v.x=abs(v.x); return v.y+v.x>1.?sqrt(q2(v-vec2(.25,.75)))-.35355:sqrt(min(q2(v-vec2(0.,1.)),q2(v-.5*max(v.x+v.y,0.))))*sign(v.x-v.y); }
      void main(){ float s=uSize*(1.+.24*uBeat), a=-.16; vec2 v=mat2(cos(a),sin(a),-sin(a),cos(a))*p/s+vec2(0.,.56); float d=heart(v), px=fwidth(d), core=smoothstep(px,-px,d), deep=clamp(-d*3.4,0.,1.);
        vec3 n=normalize(vec3(-vec2(dFdx(d),dFdy(d))/max(px,1e-5)*-(1.-deep),.35+deep)); float lit=max(dot(n,normalize(vec3(-.45,.75,.6))),0.), hot=clamp(uPower*.7+uBeat*.3,0.,1.);
        vec3 red=mix(vec3(.50,.004,.020),vec3(1.,.035,.030),.25+.75*lit); red=mix(red,vec3(1.,.30,.06),hot*deep*.85); red=mix(red,vec3(1.,.86,.50),smoothstep(.55,1.,hot)*deep); red*=.72+.5*uBeat+.5*uPower; red+=vec3(1.,.80,.70)*pow(lit,18.)*.75;
        float aura=exp(-max(d,0.)*mix(7.,3.4,hot))*(.30+.50*uBeat+.35*uPower); vec3 glow=vec3(1.,.10,.05)*aura; float o=length(p), ring=0.; if (uRing>0.) { float w=fract(uPhase-max(d,0.)*s/uGap); ring=(smoothstep(.0,.10,w)*smoothstep(.34,.12,w))*smoothstep(3.1,1.2,o)*smoothstep(.02,.16,d)*exp(-d*.55); }
        ring*=uRing; glow+=vec3(1.,.15,.10)*ring*.80; float fade=smoothstep(3.15,1.9,o)*(1.-core); gl_FragColor=vec4(glow*fade+red*core*.95,core*.95+fade*clamp(ring*.55+aura*.60,0.,.85));
        #include <colorspace_fragment>
      }` })); m.frustumCulled=false; m.renderOrder=12; return { m,u };
}

let shapes; const make={ body,eyes,lids,wing,tail,folded,trumpet,vine };
// Hoe dicht de kringen op elkaar zitten en hoe vaak ze komen. Tot acht slagen per seconde klopt het tempo precies; daarna ziet een oog het niet meer.
const gap=n=>n<=60?84/n:Math.max(.13,1.4*(60/n)**.46), pace=n=>{ const f=n/60; return f<8?f:8+3*(1-8/f); };
export function heartSpring(root,kit,item) {
  shapes??={}; for (const k in make) shapes[k]??=make[k]();
  const scene=root.parent, { group,sign }=kit, u=shared(); scene.fog=null; const [hemi,sun,rim]=scene.children.filter(o=>o.isLight); hemi.color.set('#cfe8c4'); hemi.groundColor.set('#22463a'); hemi.intensity=1.15; sun.color.set('#fff3cc'); sun.intensity=3.1; sun.position.copy(SUN).multiplyScalar(14); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.001; sun.shadow.normalBias=.03; Object.assign(sun.shadow.camera,{ left:-7,right:7,top:6,bottom:-6,near:1,far:30 }); rim.color.set('#d8f0a0'); rim.intensity=2.6; rim.position.set(3,5,-6);
  dewForest(root,u);
  const put=(p,g,m,cast=true)=>{ const q=new THREE.Mesh(g,m); q.castShadow=cast; q.receiveShadow=true; p.add(q); return q; }, silk=wet(u,{ key:'zacht',shine:.5,through:.8 }), pen=wet(u,{ key:'pen',shine:.45,through:.06 }), glass=wet(u,{ key:'oog',shine:2.4,through:0,options:{ side:0 } });
  const plant=group(root); put(plant,shapes.vine,silk); const flower=group(plant,-2.55,1.62,.70); flower.scale.setScalar(1.12); put(flower,shapes.trumpet,silk);
  const bird=group(root), lean=group(bird), feathers=plumage(u); put(lean,shapes.body,feathers); const open=put(lean,shapes.eyes,glass,false), shut=put(lean,shapes.lids,pen,false), rudder=group(lean,0,-.86,-.66); put(rudder,shapes.tail,pen).rotation.z=.75;
  const rest=[-1,1].map(s=>{ const g=group(lean); g.scale.x=s; put(g,shapes.folded,pen); return g; }), wings=[-1,1].map(s=>{ const hold=group(lean,s*.27,.36,-.06); hold.scale.x=s; return Array.from({ length:6 },(_,i)=>{ const b=group(hold); const paint=i?new THREE.MeshStandardMaterial({ vertexColors:true,transparent:true,opacity:.17-.022*i,depthWrite:false,side:2,roughness:.6 }):pen; put(b,shapes.wing,paint,!i); return b; }); });
  const heart=pulse(); root.add(heart.m);
  // Dauw op de bloem en de bladeren; de grote druppels aan de lobben beven mee met het hart.
  const drop=new THREE.SphereGeometry(1,10,8), beads=new THREE.InstancedMesh(drop,bead(u),64), o=new THREE.Object3D(), spots=[]; beads.frustumCulled=false; flower.add(beads); for (let i=0; i<64; i++) { const a=rnd(i*3)*tau, lobe=Math.abs(Math.cos(a*2.5)), k=.66+.32*rnd(i*5+1), q=(k-.62)/.38, r=.1+.2*k**1.2+.66*q**1.35*(.58+.42*lobe**.55), z=1.5-.46*Math.max(0,q-.45)**1.5+.07*q*Math.sin(a*5+1); spots.push([Math.sin(a)*r,Math.cos(a)*r,z+.012,.012+.030*rnd(i*7)**2.4]); }
  const spray=new THREE.InstancedMesh(drop,beads.material,420); spray.count=0; spray.frustumCulled=false; root.add(spray);
  if (item.signs) for (const [m,x,y,z,s,ry] of [['+',2.94,-1.55,-.54,.30,.1],['×',1.22,-1.64,-.40,.28,.0],['÷',.50,-1.60,-.46,.24,-.1]]) { const g=sign(root,'#9cc455',m,x,y,z,s,.05); g.rotation.set(-.35,ry,0); }

  const view=lens(scene,item,{ near:.1,far:200,room:.95 }), sit=perch(1.95), P=V(), Q=V(); let n=0, begin=true, phase=.6, was=0; const s={ l:2.3,on:0,nap:0 };
  return { width:6,height:5,dir:[0,.1,1],look:[0,0,0],
    set(v) { if (v&&v!==n) phase=Math.min(phase%1,.0); n=v; },
    update(t,dt) {
      if (begin) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const go=(key,to,speed)=>{ s[key]+=(to-s[key])*(begin?1:glide(dt,speed)); if (Math.abs(to-s[key])<.002) s[key]=to; }; if (n) go('l',Math.log10(n),6); go('on',n?1:0,4); go('nap',n&&n<50?1:0,3); const f0=10**s.l, l=s.l; begin=false;
      const G=gap(f0), f=n?pace(f0):.55, boil=n?smooth(4.3,7.8,l):0, nap=s.nap, up=1-nap; if (dt) phase+=dt*f; else phase=n?(G>4?2.2/G:9.7):.2;
      // Kringen die net begonnen zijn, lopen vanaf de vogel naar buiten; eerdere slagen tellen mee zodra het tempo hoog ligt.
      u.uTime.value=t; u.uGap.value=G; u.uPhase.value=n?phase+(G<4?9/G:0):0; u.uWave.value=s.on*mix(1,.5,smooth(1.5,6,l)); u.uBoil.value=boil;
      const q=((phase%1)+1)%1, knock=Math.exp(-q*Math.min(9,5/Math.max(f,.4)+1.5)*1.2)+.5*Math.exp(-(((q-.3)/.09)**2)), hum=1/(1+(f/6)**2), beat=mix(.62,knock,mix(.45,1,hum)); u.uGlow.value=n?(.30+1.05*smooth(0,3.5,l)+2.2*boil)*(.25+beat):.16+.10*Math.sin(t*1.4);
      const jit=boil*.022*(dt?1:0), hover=Math.sin(t*1.9)*.05*up; P.copy(HOME); P.y+=hover; P.x+=.05*Math.sin(t*1.1)*up+5.2*nap*up; Q.set(sit.x+.10,sit.y+.86*BIG+.13,sit.z+.05); bird.position.lerpVectors(P,Q,nap).add(P.set(jit*Math.sin(t*61),jit*Math.sin(t*73+1),0)); bird.rotation.set(0,mix(-Math.PI/2+.22,-Math.PI/2+.80,nap),0); u.uWho.value.set(bird.position.x-.1,bird.position.y,bird.position.z+.2);
      const puff=1+.012*knock*hum+.012*Math.sin(t*1.3)*nap; bird.scale.setScalar(BIG*puff); lean.scale.set(1+.13*nap,1-.02*nap,1+.09*nap); lean.rotation.set(mix(-.02+.025*Math.sin(t*1.3),-.20+.02*Math.sin(t*.9),nap),0,0); rudder.rotation.set(mix(-.95+.09*Math.sin(t*1.9+.8),-.62,nap),0,0); rudder.scale.x=mix(1,.55,nap); shut.visible=nap>.5||(t%4.3<.12&&dt>0); open.visible=!shut.visible; rest.forEach(g=>{ g.visible=nap>.5; });
      lean.updateWorldMatrix(true,false); heart.m.position.set(.22,mix(.08,.16,nap),mix(.20,.16,nap)).applyMatrix4(lean.matrixWorld); { const v=heart.u, warm=clamp01((l-.3)/5.2); v.uBeat.value=n?beat:.5+.5*Math.sin(t*1.4); v.uPower.value=n?warm:.12; v.uSize.value=mix(.62,1.18,n?warm:.25)*mix(1,.86,nap); v.uGap.value=Math.max(.11,Math.min(2.4,1.1*G**.72)); v.uPhase.value=phase+.25; v.uRing.value=s.on*mix(1,.55,smooth(3.6,6.5,l)); }
      // De slag gaat zo snel dat je naast de vleugel zijn eigen spoor ziet.
      const sweep=.27+.27*Math.sin(t*23); for (const set of wings) set.forEach((b,i)=>{ b.visible=nap<=.5; const k=dt?Math.min(1,Math.max(0,i?(i-.5)/5:sweep)):i/5; b.rotation.set(.35-.5*k,.55-.75*k,1.05-1.35*k-.5*nap,'ZYX'); });
      flower.position.y=1.62+hover*.9;
      plant.rotation.z=.010*Math.sin(t*.8); flower.scale.setScalar(1.12*(1+.10*boil));
      // De bloem richt zich naar de snavelpunt, zodat die altijd midden in de kelk zit.
      lean.updateWorldMatrix(true,false); Q.set(0,.71,1.92).applyMatrix4(lean.matrixWorld); flower.lookAt(P.set(-1.97,1.60+hover*.9,.57).lerp(Q,1-smooth(0,.10,nap)));
      spots.forEach(([x,y,z,r],i)=>{ const w=n?.010*knock*hum:0; o.position.set(x+w*Math.sin(i),y-w,z); o.scale.set(r*(1+w*4),r,r*.72); o.updateMatrix(); beads.setMatrixAt(i,o.matrix); }); beads.instanceMatrix.needsUpdate=true;
      // Dansende druppels: eerst een handvol op het water, op het laatst hangt de hele poel in de lucht.
      const many=n?Math.round(420*Math.min(1,Math.max(0,(l-3.75)/4.2))**1.3):0; spray.count=many; const T=dt?t:1.7; for (let i=0; i<many; i++) { const a=i*2.399963, r=.35+4.6*Math.sqrt((i+.5)/420)*(.4+.6*smooth(3.75,7,l)), e=rnd(i*3+1), h=mix(.25,1.1,smooth(3.75,6.4,l))*(.3+e)+boil*boil*5.2*rnd(i*5+2)**1.4, sp=1.1+1.9*rnd(i*7), k=((T*sp/Math.sqrt(1+h)+rnd(i*11))%1), y=4*k*(1-k)*h*(1-.45*boil)+boil*boil*.45*h, z=(.022+.058*rnd(i*13)**2)*(1+.5*boil); o.position.set(u.uWho.value.x+Math.sin(a)*r*1.35,POND+y,.1+Math.cos(a)*r*.95); const d=Math.hypot(o.position.x-bird.position.x,(o.position.y-bird.position.y)*.8,o.position.z); if (d<1.7&&o.position.z>-.8) o.scale.setScalar(1e-4); else o.scale.set(z*(1-.15*k),z*(1+.25*k),z*(1-.15*k)); o.updateMatrix(); spray.setMatrixAt(i,o.matrix); } spray.instanceMatrix.needsUpdate=true;
      // Kader: vogel, bloem en een stuk water; in een smalle strook vooral de vogel.
      const slim=smooth(.95,.42,view.wide), wide=smooth(1.15,1.6,view.wide); view.turn=.03*Math.sin(t*.17)-.42*slim; view.tilt=mix(.25,.27,boil); view.used=0; view.put(mix(-3.3,mix(-1.25,.1,nap),slim),1.6,.7); view.put(mix(mix(3.0,4.0,nap),mix(2.05,3.4,nap),slim),.3,0); view.put(0,mix(2.75,2.35,wide),0); view.put(0,-3.15,mix(1.3,.6,slim)); was=n;
    } };
}
heartSpring.pieces=[...woods,...Object.keys(make).map(k=>()=>{ (shapes??={})[k]??=make[k](); })];
