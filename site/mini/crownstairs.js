// De wenteltrap in het Vrijheidsbeeld, met precies zoveel treden als de gok. Haar koperen kleed staat open, binnen branden lampen.
// Eén trede is een krukje; honderden komen de kroon uit; duizenden gaan door de wolken en ten slotte sta je op de maan.
// Maat: het beeld is tien hoog, van voet tot vlam. De aarde eronder is klein en rond, zodat alles één wereld blijft.
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { matte, blotTexture } from '../studio.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { gull, pedestal } from './copperhand.js';
import { earthSkin } from './grand.js';
import { HEX, dome, grit, lens, ripples } from './optics.js';

const mix=(a,b,k)=>a+(b-a)*k, U=10, TURN=-.60, EARTH=600, GROUND=-6.2, MOON=2000, ORB=165, MOST=2400, GREEN='#74bba3', DEEP='#3f8674';
const RIGHT=V(Math.cos(TURN),0,-Math.sin(TURN)), BACK=V(-Math.sin(TURN),0,-Math.cos(TURN));
const LAMPS=[[-1.55,.085,.074],[.32,.185,.070],[-1.50,.290,.066],[.28,.385,.062],[-1.35,.470,.050],[2.6,.728,.020]].map(([a,y,r])=>[Math.sin(a)*r,y,Math.cos(a)*r]);

// Schemer boven de haven; hoog erboven de sterren.
const SKY=`uniform float uTime, uHigh; ${HEX}
  vec3 heaven(vec3 d){ float y=d.y, w=dot(normalize(d.xz+1e-5),vec2(${(BACK.x*.94+RIGHT.x*.34).toFixed(3)},${(BACK.z*.94+RIGHT.z*.34).toFixed(3)}))*.5+.5; vec3 c=mix(hex(44.,128.,152.),hex(9.,32.,74.),smoothstep(.0,.50,y)); c=mix(c,hex(250.,176.,122.),exp(-max(y+.03,0.)*15.)*(.22+.66*w*w)); c+=hex(255.,120.,80.)*exp(-abs(y+.02)*16.)*w*w*w*.45; c=mix(c,hex(28.,62.,84.),smoothstep(-.02,-.30,y));
    vec3 A=abs(d); vec2 g=(A.y>max(A.x,A.z)?d.xz/A.y:A.x>A.z?d.yz/A.x:d.xy/A.z)*34., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), e=fract(b*91.7), st=smoothstep(.09,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.35+b*b*b))*step(.70,b)*(.8+.2*sin(uTime+b*60.));
    c=mix(c,mix(hex(16.,40.,66.),hex(5.,12.,32.),smoothstep(-.6,.5,y)),uHigh); return c+vec3(1.,.95,.86)*st*max(uHigh,smoothstep(.22,.6,y)*.75); }\n`;

/* ---------- het beeld ---------- : 1 = van voet tot vlam. */
const HS=1.18, up=y=>.655+(y-.655)*HS, H3=([x,y,z])=>[x*HS,up(y),z*HS], hs=r=>r.map(q=>q*HS);
function robe() {
  const f=new Clay(GREEN,.03);
  f.limb([0,-.01,0],[0,.30,0],.128,.108).limb([0,.30,0],[0,.52,0],.108,.088).ball([0,.555,.004],[.102,.072,.072]).ball([-.045,.20,.062],[.048,.15,.052],{k:.05}).ball([.05,.33,.05],[.06,.10,.05],{k:.05});
  f.limb([0,.60,0],[0,.672,.006],.036,.032,{k:.016}).ball(H3([0,.700,.012]),hs([.0335,.046,.036]),{k:.006}).ball(H3([0,.712,-.008]),hs([.039,.040,.040]),{k:.008}).ball(H3([0,.690,-.040]),hs([.022,.022,.02]),{k:.012});
  // Gezicht: neus, wenkbrauwen, lippen en kin.
  f.ball(H3([0,.697,.047]),hs([.0062,.014,.010]),{k:.006}).ball(H3([0,.671,.040]),hs([.013,.009,.009]),{k:.006}).ball(H3([.0140,.7135,.0445]),hs([.0105,.0026,.0055]),{both:true,k:.004,rot:[0,.25,-.10]}).ball(H3([.0138,.706,.0470]),hs([.0085,.0042,.0065]),{both:true,cut:true,k:.004}).ball(H3([.0135,.7055,.0415]),hs([.0070,.0036,.0050]),{both:true,k:.002}).ball(H3([0,.6852,.0462]),hs([.0092,.0024,.0040]),{k:.002}).ball(H3([0,.6806,.0457]),hs([.0078,.0025,.0040]),{k:.002});
  f.limb([-.072,.590,0],[-.128,.690,.004],.046,.041).limb([-.128,.690,.004],[-.142,.745,.006],.036,.028).limb([-.142,.745,.006],[-.150,.840,.010],.021,.0165,{k:.008}).ball([-.150,.850,.012],[.0205,.019,.020],{k:.006}).ball([-.112,.590,-.010],[.034,.070,.036]);
  f.limb([.076,.580,0],[.132,.465,.012],.047,.042).limb([.132,.465,.012],[.105,.415,.090],.036,.022,{k:.015}).ball([.098,.412,.104],[.020,.016,.018],{k:.008}).ball([.138,.395,.0],[.040,.110,.050]);
  f.rough((x,y,z)=>{ const a=Math.atan2(x,z), arm=Math.abs(x)>.112&&y>.60; if (y>.645&&!arm) return y>up(.70)&&z<.02?.0026*Math.sin(y*255+a*8):0; if (arm) return y<.745?.0045*(1-Math.abs(Math.sin((y*1.0+x*.8)*62)))-.002:0;
    const hem=.255+.55*(x+.02)*(z>0?1:-.6)+.02*Math.sin(a*5), top=smooth(-.012,.006,y-hem), low=1-Math.abs(Math.sin(a*6.5+1.1*Math.sin(y*7+a)+.5)), high=1-Math.abs(Math.sin((y*.9-x*1.15+.22*Math.sin(x*9)*.2)*33+1.2*Math.sin(a*2)));
    return (1-top)*(.016*low**1.6-.004)+top*(.007+.0125*high**1.5*smooth(.64,.56,y)); });
  return join([[f.build({cell:.0061,box:[-.20,-.03,-.19,.21,.88,.20],shade:.6})]]);
}
const TX=-.151, TZ=.013;
let shapeFire;
function regalia() {
  const list=[], slate=new THREE.Matrix4().compose(V(.135,.475,.088),new THREE.Quaternion().setFromEuler(new THREE.Euler(-.22,.38,-.16)),V(1,1,1)); list.push([new THREE.BoxGeometry(.088,.150,.020).applyMatrix4(slate),'#5fa68f'],[new THREE.BoxGeometry(.072,.132,.0225).applyMatrix4(slate),'#7cc2aa']);
  const Y=up(.735); list.push([new THREE.CylinderGeometry(.0525,.0478,.020,36,1,true).translate(0,Y,.002),GREEN],[new THREE.TorusGeometry(.0525,.0034,6,36).rotateX(Math.PI/2).translate(0,Y+.0105,.002),GREEN],[new THREE.TorusGeometry(.0480,.0026,6,36).rotateX(Math.PI/2).translate(0,Y-.0105,.002),GREEN]);
  for (let i=0; i<7; i++) { const a=(i-3)*.46; list.push([new THREE.ConeGeometry(.0066,.092,4).translate(0,.046,0).rotateZ(-a).translate(Math.sin(a)*.044,up(.742)+Math.cos(a)*.010,-.004),'#8ccfb8']); }
  const lathe=(p,c,o)=>list.push([new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),24).translate(TX,0,TZ),c,o]);
  lathe([[.004,.812],[.009,.822],[.0105,.860],[.017,.876],[.031,.884],[.034,.890],[.034,.896],[.018,.896],[.018,.906],[.023,.912],[.0,.913]],'#69b099'); list.push([new THREE.TorusGeometry(.033,.0018,5,26).rotateX(Math.PI/2).translate(TX,.909,TZ),'#69b099']); for (let i=0; i<16; i++) { const a=tau*i/16; list.push([new THREE.CylinderGeometry(.0011,.0011,.014,4).translate(TX+Math.sin(a)*.033,.902,TZ+Math.cos(a)*.033),'#69b099']); }
  const fire=new Clay('#ff9a24',.012); fire.paint([TX,.925,TZ],[.03,.030,.03],'#ffe89a',{soft:.8}); fire.ball([TX,.934,TZ],[.021,.024,.021]).limb([TX,.945,TZ],[TX+.004,.985,TZ-.002],.014,.003).limb([TX-.008,.94,TZ+.006],[TX-.014,.967,TZ+.008],.009,.002).limb([TX+.010,.94,TZ-.002],[TX+.017,.962,TZ],.009,.002); shapeFire=fire.build({cell:.0046,box:[TX-.035,.905,TZ-.03,TX+.035,.998,TZ+.03],shade:.9}); return join(list);
}
// Ramen in de kroon en de lampen binnen: geven zelf licht.
const lights=()=>join([[shapeFire],...Array.from({ length:15 },(_,i)=>{ const a=(i-7)*.155; return [orb(Math.sin(a)*.0512,up(.7355),.002+Math.cos(a)*.0512,.0030,.0056,.0030,undefined,6),'#ffd58a']; }),...LAMPS.map(([x,y,z])=>[orb(x,y,z,.0052,.0062,.0052,undefined,10),'#fff0c8'])]);
// Het ijzeren geraamte van Eiffel: vier poten met kruisen, en spanten naar het koper.
function frame() {
  const list=[], iron='#5b4247', bar=(a,b,r=.0016)=>list.push([wire([a,b],r,5,1),iron]), at=(s,y)=>{ const w=mix(.057,.043,y/.56)*Math.SQRT2, a=TURN+Math.PI*(1.25-(s&3)/2); return [Math.sin(a)*w,Math.cos(a)*w]; }, P=(s,y)=>{ const [x,z]=at(s,y); return [x,y,z]; }, L=8;
  for (let s=0; s<4; s++) { bar(P(s,0),P(s,.56),.0030); for (let i=0; i<L; i++) { const a=.56*i/L, b=.56*(i+1)/L; if (s!==2) { bar(P(s,b),P(s+1,b),.0016); bar(P(s,a),P(s+1,b),.0011); bar(P(s+1,a),P(s,b),.0011); } } }
  for (let i=1; i<L; i++) { const y=.56*i/L, r=mix(.122,.086,y/.56); for (let [s,a] of [[0,1.25],[1,.75]]) bar(P(s,y),[Math.sin(a=TURN+Math.PI*a)*r,y+.012,Math.cos(a)*r],.0013); }
  for (const [x,y,z] of LAMPS) list.push([wire([[x,y+.005,z],[x*.8,y+.016,z*.8]],.0010,5,2),iron]); return join(list);
}

// Koper: buiten groen uitgeslagen, binnen warm en kaal met strips erin. Een hap eruit laat de trap zien.
function copper(u) {
  const m=matte({ roughness:.56,metalness:.10,side:2 }), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base(sh); Object.assign(sh.uniforms,{ uGrit:u.uGrit,uGlow:u.uGlow }); sh.vertexShader='varying vec3 vAt,vN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;vN=normal;');
    sh.fragmentShader=`varying vec3 vAt,vN; uniform sampler2D uGrit; uniform float uGlow; float lampK; ${HEX}
      float hole(vec3 p){ float l=length(p.xz), x=dot(p.xz,vec2(${RIGHT.x.toFixed(4)},${RIGHT.z.toFixed(4)})), f=dot(p.xz,vec2(${(-BACK.x).toFixed(4)},${(-BACK.z).toFixed(4)})); vec2 q=abs(vec2(x+.004,p.y-.264))-vec2(.076,.252)+.076; float t=max(length(max(q,0.))+min(max(q.x,q.y),0.)-.076,-f); q=abs(vec2(x+.0245,p.y-.6985))-vec2(.0195,.0425)+.0195; float h=max(max(length(max(q,0.))+min(max(q.x,q.y),0.)-.0195,-f),l-.064); return min(t,min(h,max(l-.027,.772-p.y))); }
      `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float cut=hole(vAt); if (cut<0.) discard; { vec3 p=vAt*9.; vec2 q=vec2(atan(vAt.x,vAt.z)*.5,vAt.y); float streak=texture2D(uGrit,q*vec2(3.1,.55)).r*.6+texture2D(uGrit,q*vec2(7.,1.3)).g*.4, spot=texture2D(uGrit,q*1.9+.3).g; vec3 c=diffuseColor.rgb;
        if (gl_FrontFacing) { c*=mix(.62,1.36,streak); c=mix(c,c*vec3(1.2,1.12,1.05)+.05,smoothstep(.5,.66,spot)*.5); c=mix(c,vec3(.17,.10,.065),smoothstep(.50,.66,texture2D(uGrit,q*vec2(2.2,.8)+.6).r)*.42*smoothstep(.5,-.3,vN.y));
          float row=p.y+.10*sin(p.x*2.), w=fwidth(row)*1.1+.012, k=floor(row), d=abs(fract(row)-.5), line=smoothstep(.5-w,.5,d), a=atan(vAt.x,vAt.z)*2.6+k*.8, wa=fwidth(a)*1.1+.012; line=max(line,smoothstep(.5-wa,.5,abs(fract(a)-.5))*step(wa,.2)); c*=1.-.38*line; c=mix(c,hex(255.,156.,84.),smoothstep(.0042,.0016,cut)); lampK=smoothstep(.0042,.0,cut)*.35; }
        else { float a=atan(vAt.x,vAt.z); c=mix(hex(168.,92.,58.),hex(98.,50.,36.),smoothstep(.35,.65,streak)); float ry=abs(fract(vAt.y*21.)-.5), ra=abs(fract(a*2.55+.2)-.5), rib=max(smoothstep(.44,.46,ry),smoothstep(.455,.47,ra)); c=mix(c,hex(74.,44.,40.),rib*.85); c*=1.-.35*smoothstep(.36,.44,ry)*(1.-rib); lampK=0.; ${LAMPS.map(l=>`{ vec3 e=vAt-vec3(${l.map(x=>x.toFixed(4)).join()}); lampK+=1./(1.+dot(e,e)*${l[1]>.6?'5200.':'420.'}); }`).join(' ')} }
        diffuseColor.rgb=c; }`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.70,.40)*lampK*.80*uGlow;'); };
  m.customProgramCacheKey=()=>'kroontrapkoper'; return m;
}

/* ---------- trap ---------- */
const climb=n=>{ const h=.043*Math.min(n,1e5)**.796; return n>1e5?h*Math.min(1,Math.pow(Math.min(n,5e5)/1e5,Math.log(MOON/h)/Math.log(5))/(MOON/h))*(MOON/h):h; };
const radius=h=>{ const e=h-7.7; return mix(mix(.52,.225,smooth(4.9,6.0,h)),.235,smooth(6.9,7.5,h))+.045*(e>30?e:Math.log(1+Math.exp(e*1.6))/1.6); };
const EDGE=15, FINE=.03, GROW=Math.log(1.01), TABLE=(()=>{ const out=[0]; let h=0, a=0; for (let i=1; i<1010; i++) { const n=i<=500?i*FINE:EDGE*Math.exp((i-500)*GROW); a+=(n-h)*Math.PI/radius((n+h)/2); h=n; out.push(a); } return out; })();
const slot=h=>h<=EDGE?h/FINE:500+Math.log(h/EDGE)/GROW, turnAt=h=>{ const q=clamp(slot(h),0,1008), i=Math.floor(q); return mix(TABLE[i],TABLE[i+1],q-i); };
const heightAt=a=>{ let lo=0, hi=1009; while (hi-lo>1) { const m=lo+hi>>1; TABLE[m]<a?lo=m:hi=m; } const q=lo+(a-TABLE[lo])/(TABLE[hi]-TABLE[lo]); return q<=500?q*FINE:EDGE*Math.exp((q-500)*GROW); };
function tread() { const p=[], idx=[], S=[[.13,-.5],[1,-.5],[1,.5],[.13,.5]]; for (const y of [0,-1]) for (const [x,z] of S) p.push(x,y,z*x); idx.push(0,2,1,0,3,2,4,5,6,4,6,7); for (let i=0; i<4; i++) { const j=(i+1)%4; idx.push(i,j,j+4,i,j+4,i+4); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(idx); const q=g.toNonIndexed(); q.computeVertexNormals(); return q; }
const banister=()=>join([[new THREE.BoxGeometry(.045,.08,1.04).translate(.955,.96,0),'#fff'],[new THREE.BoxGeometry(.022,.95,.13).translate(.955,.46,0),'#fff']]);

/* ---------- haven ---------- */
const sink=r=>GROUND-(EARTH-Math.sqrt(EARTH*EARTH-r*r));
function sea(u) {
  const pos=[], idx=[], N=46, M=72; for (let i=0; i<=N; i++) { const r=190*(i/N)**2.2; for (let j=0; j<=M; j++) { const a=j/M*tau; pos.push(Math.sin(a)*r,sink(r)-GROUND,Math.cos(a)*r); if (i<N&&j<M) { const p=i*(M+1)+j; idx.push(p,p+M+1,p+1,p+1,p+M+1,p+M+2); } } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx);
  return new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,uniforms:u,vertexShader:'varying vec3 vW; varying float vR; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=length(position.xz); gl_Position=projectionMatrix*viewMatrix*w; }',fragmentShader:`varying vec3 vW; varying float vR; uniform sampler2D uWave; ${SKY} void main(){ vec3 e=vW-cameraPosition; float d=length(e); e/=d; vec2 a=texture2D(uWave,vW.xz*.055+uTime*vec2(.006,.004)).rg-.5, b=texture2D(uWave,vW.zx*.21+uTime*vec2(-.013,.010)).rg-.5; vec2 s=(a*.55+b*.45*exp(-d*.012))*.55; vec3 n=normalize(vec3(-s.x,1.,-s.y)); vec3 r=reflect(e,n); r.y=abs(r.y); float f=.04+.96*pow(1.-clamp(dot(-e,n),0.,1.),4.); vec3 c=mix(hex(16.,58.,78.),heaven(normalize(r))*.92,clamp(f*1.1+.16,0.,1.)); c+=hex(255.,186.,110.)*pow(max(dot(normalize(vec3(r.x,0.,r.z)),normalize(vec3(${BACK.x.toFixed(3)},0.,${BACK.z.toFixed(3)}))),0.),24.)*smoothstep(.10,.30,abs(s.x+s.y))*.35; gl_FragColor=vec4(c,(1.-uHigh)*smoothstep(190.,150.,vR));
    #include <colorspace_fragment>
    }` }));
}
function island() {
  const s=new THREE.Shape(); for (let i=0; i<22; i++) { const a=i/22*tau, r=i%2?4.6:6.4; i?s.lineTo(Math.sin(a)*r,Math.cos(a)*r):s.moveTo(Math.sin(a)*r,Math.cos(a)*r); } const wall=new THREE.ExtrudeGeometry(s,{ depth:.55,bevelEnabled:true,bevelThickness:.06,bevelSize:.06,bevelSegments:1 }).rotateX(-Math.PI/2), list=[[wall,'#b89c78'],[new THREE.CylinderGeometry(8.6,9.3,.34,44).translate(0,-.02,0),'#4f7a52'],[new THREE.CylinderGeometry(9.3,9.7,.30,44).translate(0,-.16,0),'#8d7f74']];
  const tree=new THREE.IcosahedronGeometry(1,1); for (let i=0; i<40; i++) { const a=i/40*tau+.1*rnd(i), r=7.4+.8*rnd(i+3), q=.30+.22*rnd(i+7); list.push([tree.clone().scale(q,q*1.2,q).translate(Math.sin(a)*r,.15+q*.9,Math.cos(a)*r),['#3f6b48','#4c7c4e','#5a8750'][i%3]]); } return join(list);
}

let shapes;
export function crownStairs(root,kit,item) {
  const { group,mesh,box,sign }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o);
  const S=shapes??={ robe:robe(),regalia:regalia(),lights:lights(),frame:frame(),base:pedestal(),gull:gull(),tread:tread(),rail:banister(),island:island() }, u={ uTime:{ value:0 },uHigh:{ value:0 },uGlow:{ value:1 },uGrit:{ value:grit() },uWave:{ value:ripples() } }; dome(root,SKY,u);
  const key=new THREE.DirectionalLight('#dff0ff',2.5), hemi=new THREE.HemisphereLight('#7fb4d6','#3d4a58',1.15), rim=new THREE.DirectionalLight('#ffb27a',2.6), inside=[1.5,4.2].map(y=>{ const l=new THREE.PointLight('#ffb050',2.6,5.5,1.1); l.position.set(-.50,y,.72); return l; }); scene.add(key,key.target,hemi,rim,...inside); key.position.set(-13,13,9); key.target.position.set(0,2,0); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.radius=3; key.shadow.bias=-.0008; key.shadow.normalBias=.03; Object.assign(key.shadow.camera,{ left:-10,right:10,top:10,bottom:-10,near:1,far:45 }); rim.position.copy(BACK).multiplyScalar(9).addScaledVector(RIGHT,7).setY(4);

  /* ---- beeld ---- */
  const lady=group(root); lady.scale.setScalar(U); const plain=matte({ roughness:.62 }), shine=new THREE.MeshBasicMaterial({ vertexColors:true }), shell=mesh(lady,S.robe,copper(u)), extra=mesh(lady,S.regalia,plain), iron=mesh(lady,S.frame,matte({ roughness:.6 })), lamps=mesh(lady,S.lights,shine), foot=group(lady); foot.rotation.y=TURN+.20; const base=mesh(foot,S.base,matte({ roughness:.92 })); for (const m of [shell,extra,base]) m.castShadow=m.receiveShadow=true;
  // Op het startscherm hangen er rekentekens waar straks de trap komt.
  if (item.signs) { const g=group(lady); g.rotation.y=TURN; for (const [m,y] of [['+',.415],['×',.285],['=',.155]]) { sign(g,'#ffd98f',m,-.004,y,0,.082,.022); mesh(g,new THREE.CylinderGeometry(.0009,.0009,.060,5),new THREE.MeshStandardMaterial({ color:'#5b4247' }),-.004,y+.066,0); } }
  { const q=new THREE.PlaneGeometry(.142,.112), g=[]; for (let s=0; s<4; s++) g.push([q.clone().translate(0,-.180,.1507).rotateY(s*Math.PI/2),'#ffb45c']); mesh(foot,join(g),shine); }
  const isle=mesh(root,S.island,matte({ roughness:.95 }),0,GROUND+.12,0); isle.receiveShadow=true;
  // Gloed om de lampen en de vlam.
  const halo=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#ff9a3a',transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false,fog:false }),LAMPS.length+1); halo.frustumCulled=false; halo.renderOrder=5; root.add(halo); const pose=new THREE.Object3D(); [...LAMPS,[TX,.945,TZ]].forEach(([x,y,z],i)=>{ const s=i===LAMPS.length?1.5:i===5?.30:.62; pose.position.set(x*U,y*U,z*U); pose.rotation.set(0,TURN,0); pose.scale.setScalar(s); pose.updateMatrix(); halo.setMatrixAt(i,pose.matrix); });

  /* ---- haven ---- */
  const water=sea(u); water.position.y=GROUND; water.renderOrder=1; root.add(water); const harbour=group(root);
  const towers=[], put=(a,r,w,h)=>towers.push([a,r,w,h]); for (let i=0; i<64; i++) { const a=(i/63-.5)*2.0+.03*rnd(i), r=74+16*rnd(i*3), c=Math.exp(-(((a-.30)/.22)**2))+.75*Math.exp(-(((a+.45)/.16)**2)); put(a,r,1.5+1.5*rnd(i*5),2.2+3.2*rnd(i*7)+c*(5+7*rnd(i*9))); }
  const city=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 vP, vS, vN; varying float vI; void main(){ vP=position; vN=normal; vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vI=float(gl_InstanceID); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',fragmentShader:`varying vec3 vP, vS, vN; varying float vI; ${SKY} void main(){ vec2 q=vec2((abs(vN.x)>.5?vP.z*vS.z:vP.x*vS.x)*3.4,vP.y*vS.y*3.0), id=floor(q), f=fract(q); float r=fract(sin(dot(id+vI*7.,vec2(12.9898,78.233)))*43758.5453), w=step(.25,f.x)*step(f.x,.75)*step(.3,f.y)*step(f.y,.8)*step(.62,r)*step(abs(vN.y),.5); vec3 c=mix(hex(208.,150.,128.),hex(52.,84.,112.),smoothstep(0.,7.,vP.y*vS.y))*.72; c=mix(c,hex(255.,206.,128.)*(.7+.5*fract(r*17.)),w*.9); gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` }),towers.length); towers.forEach(([a,r,w,h],i)=>{ const x=BACK.x*Math.cos(a)*r+RIGHT.x*Math.sin(a)*r, z=BACK.z*Math.cos(a)*r+RIGHT.z*Math.sin(a)*r; pose.position.set(x,sink(r)-.3,z); pose.rotation.set(0,TURN-a+.2*rnd(i),0); pose.scale.set(w,h,w); pose.updateMatrix(); city.setMatrixAt(i,pose.matrix); }); city.frustumCulled=false; harbour.add(city);
  // Veerboten met lichtjes.
  const hull=new THREE.Shape(); hull.moveTo(-1,0); hull.lineTo(.8,0); hull.quadraticCurveTo(1.35,.02,1.6,0); hull.lineTo(1.3,-.3); hull.lineTo(-.95,-.3); const boat=join([[new THREE.ExtrudeGeometry(hull,{ depth:.62,bevelEnabled:true,bevelSize:.03,bevelThickness:.05,bevelSegments:1 }).translate(0,.28,-.31),'#d9683c'],[new THREE.BoxGeometry(1.75,.26,.5).translate(.05,.42,0),'#f3ece0'],[new THREE.BoxGeometry(1.15,.22,.42).translate(0,.66,0),'#f3ece0'],[new THREE.CylinderGeometry(.07,.08,.3,10).translate(-.25,.9,0),'#d9683c']]), glim=join([0,1].flatMap(k=>Array.from({ length:k?4:7 },(_,i)=>[new THREE.BoxGeometry(.13,.11,k?.43:.51).translate(-.68+(k?.28:0)+i*.24,k?.67:.43,0),'#ffdf9a']))), boats=[[15,-.62,1.0,.3],[34,.50,1.25,2.9],[24,1.02,1.05,.15]].map(([r,a,q,yaw])=>{ const g=group(harbour), x=BACK.x*Math.cos(a)*r+RIGHT.x*Math.sin(a)*r, z=BACK.z*Math.cos(a)*r+RIGHT.z*Math.sin(a)*r; g.position.set(x,sink(r)+.06,z); g.scale.setScalar(q); g.rotation.y=TURN+yaw; mesh(g,boat,plain); mesh(g,glim,shine); return g; });
  const globe=mesh(root,new THREE.SphereGeometry(EARTH-.9,96,64),earthSkin(u),0,GROUND-EARTH,0); globe.rotation.set(.5,1.9,.3); const moon=group(root,RIGHT.x*(ORB+92),MOON-ORB,RIGHT.z*(ORB+92));
  { const g=new THREE.SphereGeometry(ORB,72,48), P=g.attributes.position, c=[], v=V(), pits=Array.from({ length:42 },(_,i)=>{ const y=1-2*(i+.5)/42, a=i*2.39996, r=Math.sqrt(1-y*y); return [V(Math.sin(a)*r,y,Math.cos(a)*r),.07+.17*rnd(i)**2]; }).filter(([p])=>p.y<.97); for (let i=0; i<P.count; i++) { v.fromBufferAttribute(P,i).normalize(); let h=.010*(noise(v.x*6+5,v.y*6,v.z*6)-.5), k=.80+.30*(noise(v.x*2.2+9,v.y*2.2,v.z*2.2)-.4); for (const [p,r] of pits) { const d=v.distanceTo(p)/r; if (d<1.5) { h+=r*(d<1?.16*(d*d-1)+.05:.05*(1-(d-1)/.5)); k*=d<.9?.86:1.06; } } v.multiplyScalar(ORB*(1+h)); P.setXYZ(i,v.x,v.y,v.z); c.push(.80*k,.79*k,.80*k); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.computeVertexNormals(); mesh(moon,g,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:1 })); }

  /* ---- trap en meeuw ---- */
  const stairs=group(root), wood=new THREE.MeshStandardMaterial({ color:'#ffe6b8',emissive:'#9a5a1e',emissiveIntensity:.45,roughness:.6 }), brass=new THREE.MeshStandardMaterial({ color:'#ffc272',emissive:'#7a3c12',emissiveIntensity:.4,roughness:.42 }), T=new THREE.InstancedMesh(S.tread,wood,MOST), B=new THREE.InstancedMesh(S.rail,brass,MOST), post=mesh(stairs,new THREE.CylinderGeometry(.040,.046,1,12).translate(0,.5,0),brass); T.setColorAt(0,new THREE.Color('#ffffff')); for (const m of [T,B]) { m.frustumCulled=false; m.receiveShadow=true; stairs.add(m); }
  const stool=group(stairs); { const A=[Math.sin(TURN+.1)*.18,Math.cos(TURN+.1)*.18]; stool.position.set(A[0],0,A[1]); stool.rotation.y=TURN+.35; box(stool,'#e8a35e',0,.150,0,.34,.030,.22,.012); for (const x of [-1,1]) for (const z of [-1,1]) { const q=box(stool,'#c47a40',x*.125,.070,z*.075,.026,.145,.026,.006); q.rotation.set(z*-.12,0,x*.12); } box(stool,'#c47a40',0,.065,.085,.22,.018,.018,.005); }
  const bird=group(root), hat='#6fd0a8'; mesh(bird,join([[S.gull],[new THREE.CylinderGeometry(.088,.078,.045,18,1,true).translate(0,.935,.262),hat],[new THREE.CylinderGeometry(.080,.080,.012,18).translate(0,.930,.262),hat],...Array.from({ length:7 },(_,i)=>{ const a=(i-3)*.46; return [new THREE.ConeGeometry(.014,.15,5).translate(0,.075,0).rotateZ(-a).translate(Math.sin(a)*.078,.950+Math.cos(a)*.012,.262),hat]; })]),matte({ roughness:.7 })).castShadow=true;
  const M=new THREE.Matrix4(), OFF=TURN+.95, /* de trap begint rechts en loopt achterlangs: zo staat de leuning niet vóór de eerste treden */ step=new THREE.Color(), build=(n,h)=>{
    const N=Math.min(n,MOST), far=turnAt(h), even=n>MOST; T.count=B.count=n<2?0:N; T.visible=B.visible=post.visible=n>1; stool.visible=n===1; if (n<2) return; let y0=0, a0=0;
    for (let i=0; i<N; i++) { const y=even?heightAt(far*(i+1)/N):h*(i+1)/n, a=turnAt(y), w=a-a0, m=OFF+(a+a0)/2, s=Math.sin(m), c=Math.cos(m), R=radius(y), rise=y-y0, z=2*R*Math.tan(Math.min(w,1.2)/2)*(even?1.02:1.10), k=Math.min(rise*.62,.10*R), r=Math.min(.42*R,.85*Math.PI*R/3); M.set(s*R,0,c*z,0, 0,k,0,y, c*R,0,-s*z,0, 0,0,0,1); T.setMatrixAt(i,M); T.setColorAt(i,step.set(i%2?'#d08a4e':'#ffffff')); M.set(s*R,0,c*z,0, 0,r,rise*(even?1.02:1.10),y, c*R,0,-s*z,0, 0,0,0,1); B.setMatrixAt(i,M); y0=y; a0=a; }
    T.instanceColor.needsUpdate=T.instanceMatrix.needsUpdate=B.instanceMatrix.needsUpdate=true; post.scale.y=Math.min(h+.12,7.35); };
  // Wolken waar de trap doorheen gaat.
  const puff=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({ map:blotTexture(),transparent:true,opacity:.5,depthWrite:false,fog:false }),150), warm=new THREE.Color('#ffd9c0'), cool=new THREE.Color('#9fc4d8'), tint=new THREE.Color(); puff.frustumCulled=false; puff.renderOrder=4; root.add(puff); for (let i=0; i<150; i++) puff.setColorAt(i,tint.copy(cool).lerp(warm,rnd(i*7)));

  const see=lens(scene,item,{ near:.3,far:9000,room:.97 }), s={ l:0,idle:1 }, spot=V(), want=V(); let n=0, first=true, was='';
  return { width:3,height:4,dir:[0,.1,1],look:[0,1,0],halo:'#8fd8e8',
    set(v) { n=v; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,Math.min(n,999999))), start=first; if (n) s.l+=(lg-s.l)*(first?1:glide(dt,3.6)); if (Math.abs(lg-s.l)<.0008) s.l=lg; s.idle+=((n?0:1)-s.idle)*(first?1:glide(dt,4)); if (s.idle<.002) s.idle=0; if (s.idle>.998) s.idle=1; first=false;
      const l=s.l, on=1-s.idle, now=n?(l===lg?Math.min(n,999999):Math.max(1,Math.round(10**l))):0, h=now?climb(now):0, tag=now+'/'+h; stairs.visible=now>0; if (tag!==was&&now) { was=tag; build(now,h); }
      u.uTime.value=t; const high=smooth(1.55,2.5,Math.log10(Math.max(1,h)))*on; u.uHigh.value=high; u.uGlow.value=1+.06*Math.sin(t*1.7)*Math.sin(t*.9);
      boats.forEach((g,i)=>{ g.rotation.z=.025*Math.sin(t*.9+i*2); g.rotation.x=.03*Math.sin(t*.7+i); });
      water.visible=high<.995; globe.visible=high>.01; harbour.visible=h<160; moon.visible=h>300; key.intensity=mix(2.5,3.1,high); rim.intensity=mix(2.6,1.0,high); wood.emissiveIntensity=mix(.62,1.0,high); brass.emissiveIntensity=mix(.5,.9,high);

      // Kader: van een krukje op de vloer tot de maan.
      // Kleine en gewone gokken: je kijkt schuin van boven naar de treden. Pas als de trap bij haar schouders komt, zie je weer het hele beeld.
      const wide=smooth(4.35,5.2,h), H=h, top0=mix(.85+H*1.18,10.05,wide), low0=mix(-.16,-1.7,wide), top=mix(10.2,Math.max(top0,H*1.035+.9),on), low=mix(-5.9,mix(low0,-4.6-.14*Math.max(0,H-9),smooth(9,22,H)),on), tall=top-low;
      see.used=0; see.turn=TURN+.05*Math.sin(t*.17)*(1-high); see.tilt=mix(.035,.10,high)+(1-wide)*on*mix(.50,.10,smooth(.1,2.6,h)); see.near=Math.max(.12,tall*.14); see.far=Math.max(700,tall*9);
      const side=mix(2.35,mix(.66,2.2,wide),on)+Math.max(0,H-9)*.09; const near=(1-wide)*on*(1-smooth(.08,.42,h)); // de eerste treden liggen rechts van de paal
      for (const y of [low,top-.18*near]) for (const x of [-side*mix(1,.42,near),side]) see.put(RIGHT.x*x,y,RIGHT.z*x); if (wide<1&&on>.5) for (const s of [-1,1]) { see.put(-BACK.x*.58*(1-wide)+RIGHT.x*(.35*s+.14*near),-.04,-BACK.z*.58*(1-wide)+RIGHT.z*(.35*s+.14*near)); } if (h>900) { const q=smooth(900,1500,h); see.put(RIGHT.x*(ORB*2+100)*q,mix(h,MOON,q),RIGHT.z*(ORB*2+100)*q); }

      // Meeuw met souvenirkroontje: altijd op de bovenste trede.
      const R=radius(h), a=OFF+(now>1?turnAt(h)-.5*(turnAt(h)-turnAt(h*(1-1/Math.min(now,MOST)))):0), arrive=smooth(1700,1990,h), size=now===0?.46:now===1?.23:h<7.2?Math.min(Math.max(.034*tall,.15),.80*R):.034*tall;
      if (!now) want.set(1.40,5.50,.70); else if (now===1) want.set(stool.position.x,.166,stool.position.z); else want.set(Math.sin(a)*R*.74,h,Math.cos(a)*R*.74); if (arrive>0) want.lerp(spot.set(moon.position.x,MOON+.5,moon.position.z),arrive); const k=start?1:glide(dt,7); bird.position.lerp(want,h>9?1:k); bird.scale.setScalar(mix(bird.scale.x,size,start||h>9?1:k)); bird.rotation.set(0,TURN-.75+.30*Math.sin(t*.45),0); bird.position.y+=0;
      const cloudy=smooth(8.5,14,h)*(1-smooth(700,1500,h)); puff.visible=cloudy>.01; if (puff.visible) { puff.material.opacity=.42*cloudy; for (let i=0; i<150; i++) { const c=Math.floor(i/10), j=i%10, g=1+Math.floor(c/5)*1.9, A=c*2.4+.03*t*(c%2?1:-1)/g, r=(1.2+3.4*rnd(c+2))*g, x=(rnd(i+40)*2-1), hgt=(13+9*rnd(c+9))*g**1.35; pose.position.set(Math.sin(A)*r+RIGHT.x*x*1.9*g,hgt+(.45*rnd(i+3)-.3*x*x)*g,Math.cos(A)*r+RIGHT.z*x*1.9*g); pose.rotation.set(0,TURN,0); const q=(2.5-1.2*x*x)*g; pose.scale.set(q*1.25,q*.72,1); pose.updateMatrix(); puff.setMatrixAt(i,pose.matrix); } puff.instanceMatrix.needsUpdate=true; }
    } };
}
