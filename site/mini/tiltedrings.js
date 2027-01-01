/* Uranus op zijn kant, met precies zoveel losse ringen als de gok. Alle ringen staan op één vlak en worden per pixel uitgerekend,
   zodat ze scherp en telbaar blijven zolang het beeld het toelaat. Elke ring heeft zijn eigen breedte en kleur, en bij veel ringen komt de camera dichterbij.
   Eén ring danst als een hoepel, duizenden vullen de hemel. */
import * as THREE from 'three';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { noise } from '../clay.js';
import { join } from '../clay.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { refit } from './narrow.js';
import { HEX, dome, grit, lens, shadows } from './optics.js';

const mix=(a,b,k)=>a+(b-a)*k, POLE=V(.80,.22,.56).normalize(), SUN=V(-.38,.70,.62).normalize();
const SKY=HEX+`uniform float uT,uFade; uniform sampler2D uGrit; float h2(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  vec3 stars(vec2 p,float f,float some,float big){ vec2 q=p*f, c=floor(q); float r=h2(c), s=h2(c+7.3), m=pow(h2(c+3.1),6.); vec2 at=vec2(.25+.5*h2(c+1.7),.25+.5*h2(c+5.9)); float d=length(fract(q)-at), tw=.82+.18*sin(uT*(.6+s)+r*40.); vec3 k=mix(vec3(.62,.76,1.),vec3(1.,.80,.60),smoothstep(.55,.95,s)); k=mix(k,vec3(1.),.45); return step(1.-some,r)*tw*k*(smoothstep(big*(.45+m),0.,d)*(.35+1.5*m)+m*.16*exp(-d*9.)*step(d,.45)); }
  vec3 heaven(vec3 d){ vec2 p=d.xy/max(.25,-d.z), b=vec2(p.x*.82+p.y*.57,-p.x*.57+p.y*.82); float n=texture2D(uGrit,b*.42+.11).r, m=texture2D(uGrit,b*1.1+.4).g, o=texture2D(uGrit,b*2.6).r, y=b.y+.10*(n-.5)+.02;
    float way=exp(-y*y*26.), lane=smoothstep(.44,.62,m*.62+o*.38+.16*exp(-y*y*240.)-.05); vec3 c=mix(hex(5.,8.,28.),hex(14.,12.,48.),smoothstep(-.6,.6,p.y+.4*n));
    c+=hex(40.,62.,140.)*way*(.30+1.1*n)+hex(150.,74.,150.)*pow(way,2.)*smoothstep(.42,.75,n)*.85+hex(236.,170.,128.)*pow(way,5.)*smoothstep(.40,.8,m)*.55+hex(20.,110.,130.)*smoothstep(.52,.80,texture2D(uGrit,p*.33+.6).r)*.55; c*=1.-.62*lane*way;
    float dust=.45+1.4*way*(1.-.6*lane); return c*uFade+(stars(p,26.,.42,.075)+stars(p+3.7,58.,.42,.10)*.8+(stars(p+9.1,120.,.55,.16)*.5+stars(p+5.3,210.,.6,.22)*.35)*dust)*mix(.6,1.,uFade); }\n`;
/* Dekking van de ringen op straal r: het gemiddelde van de strepen over de breedte van één pixel. */
const RINGS=`uniform float uN,uIn,uStep,uDuty,uShow; float hr(float x){ return fract(sin(x*127.1+3.7)*43758.5); } float F(float x){ return floor(x)*uDuty+clamp(fract(x)-.5+uDuty*.5,0.,uDuty); }
  float cover(float r,float fw){ float u=(r-uIn)/uStep, w=max(fw/uStep,1e-4); if (uN>20000.) return uDuty*smoothstep(-w,w,u)*smoothstep(uN+w,uN-w,u); float a=clamp(u-w*.5,0.,uN), b=clamp(u+w*.5,0.,uN), even=clamp((F(b)-F(a))/w,0.,1.); if (w>1.||u<0.||u>uN) return even; float h=uDuty*.5*(.35+1.3*pow(hr(floor(u)+41.),1.5)), own=clamp((h-abs(fract(u)-.5))/w+.5,0.,1.)*min(1.,2.*h/w); return mix(own,even,smoothstep(.45,1.,w)); }\n`;
const WORLD='varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const END=`
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;`;
const PLANET=HEX+RINGS+`varying vec3 vP; uniform vec3 uA,uS,uOff; uniform sampler2D uGrit; uniform float uT;
  void main(){ vec3 N=normalize(vP), E=normalize(cameraPosition-vP), s=normalize(cross(uA,vec3(0.,0.,1.))), q=cross(uA,s); float lat=dot(N,uA), lon=atan(dot(N,s),dot(N,q))/6.28318, day=dot(N,uS), face=dot(N,E);
    vec2 g=vec2(lon+uT*.0012*(1.+lat),lat); vec4 t=texture2D(uGrit,vec2(cos(g.x*6.28318)*.10,lat*1.4+sin(g.x*6.28318)*.10));
    vec3 c=mix(hex(96.,186.,206.),hex(150.,222.,224.),smoothstep(-.75,.35,lat)); c=mix(c,hex(206.,244.,236.),smoothstep(.35,.97,lat)*.85); c*=1.+.045*sin(lat*17.+t.r*2.)*(1.-lat*lat)+.10*(t.r-.5); c=mix(c,hex(120.,206.,216.),.45*exp(-pow((lat-.60)*13.,2.))); c+=.16*smoothstep(.62,.80,texture2D(uGrit,vec2(cos(g.x*6.28318)*.05+.3,lat*3.2+sin(g.x*6.28318)*.05)).g)*smoothstep(.7,.2,abs(lat-.30));
    float k=dot(uS,uA), far=-dot(N-uOff,uA)/k; if (far>0.) { float r=length(N+uS*far-uOff); c*=1.-.60*uShow*cover(r,fwidth(r)+.012); }
    float lit=pow(clamp((day+.10)/1.10,0.,1.),.85), rim=pow(1.-clamp(face,0.,1.),3.); vec3 o=c*(lit*1.12+.012)+hex(10.,26.,66.)*(1.-lit)*.55; o*=mix(1.06,.66,pow(1.-clamp(face,0.,1.),1.5)); o+=hex(150.,236.,255.)*rim*(.75*smoothstep(-.15,.7,day)+.05);
    gl_FragColor=vec4(o,1.);${END} }`;
const AIR=HEX+`varying vec3 vP; uniform vec3 uS; void main(){ vec3 d=normalize(vP-cameraPosition), c=cameraPosition-d*dot(cameraPosition,d); float b=length(c), day=smoothstep(-.35,.8,dot(c/b,uS)); gl_FragColor=vec4(hex(120.,220.,250.)*(exp(-max(0.,b-1.)*30.)*.40+exp(-max(0.,b-1.)*8.)*.07)*(day+.04)*smoothstep(1.42,1.2,b),1.);${END} }`;
const DISC=HEX+RINGS+`varying vec3 vP; uniform vec3 uA,uS,uOff; uniform sampler2D uGrit; uniform float uT,uOut,uDense,uGal,uFew;
  float h1(float x){ return fract(sin(x*127.1+3.7)*43758.5); }
  vec3 hue(float q){ q*=6.; vec3 c=hex(120.,196.,255.); c=mix(c,hex(255.,232.,196.),step(1.,q)); c=mix(c,hex(255.,150.,140.),step(2.,q)); c=mix(c,hex(132.,232.,204.),step(3.,q)); c=mix(c,hex(196.,158.,255.),step(4.,q)); return mix(c,hex(255.,198.,104.),step(5.,q)); }
  void main(){ vec3 P=vP-uOff; float r=length(P), fw=max(fwidth(r),1e-5), a=cover(r,fw); if (a<.002) discard; float i=floor((r-uIn)/uStep), w=fw/uStep;
    vec3 T=normalize(cross(uA,P)), E=normalize(cameraPosition-vP), H=normalize(E+uS), s=normalize(cross(uA,vec3(0.,0.,1.))), q=cross(uA,s); vec2 at=vec2(dot(P,s),dot(P,q)); float an=uT*.010; at=mat2(cos(an),-sin(an),sin(an),cos(an))*at;
    // Elke ring heeft zijn eigen tint en helderheid; zijn ze te fijn, dan blijven de banden over.
    float own=smoothstep(1.2,.35,w), v=mix(.5,h1(i),own), k=mix(.5,h1(i+91.),own); float lb=log(r)*9.+1.3*texture2D(uGrit,vec2(log(r)*.9,.5)).r, e0=h1(floor(lb)+5.), e1=h1(floor(lb)+6.); vec3 wide=mix(hue(e0),hue(e1),smoothstep(.72,.98,fract(lb))), c=mix(wide*(.62+.55*h1(floor(lb*3.)+2.)),hue(fract(i*.618+.07)),own); float bright=.74+.42*v;
    float lr=log(r), band=texture2D(uGrit,vec2(lr*.55,.31)).r*.45+texture2D(uGrit,vec2(lr*2.1,.67)).g*.30+texture2D(uGrit,vec2(lr*7.,.13)).r*.25, fine=texture2D(uGrit,vec2(lr*6.,.83)).a; bright*=mix(1.,.42+1.25*smoothstep(.30,.70,band),uDense); bright*=mix(1.,.55+.9*smoothstep(.3,.7,fine),smoothstep(.6,2.,w)*uDense); 
    // Glans dwars op de groeven, zoals bij een grammofoonplaat.
    float th=dot(T,H), groove=pow(max(0.,1.-th*th),70.)+.35*pow(max(0.,1.-th*th),12.); c=c*bright*(.62+.20*texture2D(uGrit,at*.07).r)+vec3(.95,.97,1.)*groove*mix(.20,.34,uDense)*(1.-.75*uGal)*bright;
    // Het melkwegstelsel van ringen: warme kern, blauwe armen, roze wolkjes en losse sterren.
    float ang=atan(at.y,at.x), rr=r/uOut, arm=.5+.5*cos(2.*ang+3.4*lr+1.6*(texture2D(uGrit,at*.018).r-.5)*3.); arm=mix(arm,.6,smoothstep(.16,.03,rr)); float puff=texture2D(uGrit,at*.030).r*.62+texture2D(uGrit,at*.11).g*.38, core=exp(-r*.105); vec3 gal=hex(120.,150.,255.)*(.07+1.7*pow(arm,2.6)*(.35+1.2*puff))*exp(-rr*1.5)+hex(255.,124.,176.)*smoothstep(.50,.78,puff)*pow(arm,1.5)*.80*smoothstep(.12,.3,rr)+hex(255.,206.,138.)*core*1.9; gal*=(.45+.85*smoothstep(.28,.72,band))*(.72+.56*smoothstep(.35,.65,fine));
    vec2 cell=floor(at*2.6), f=fract(at*2.6)-.5; float st=fract(sin(dot(cell,vec2(41.3,289.1)))*43758.5); gal+=step(.80,st)*smoothstep(.20,.02,length(f))*vec3(1.,.95,.88)*(.4+arm)*(1.-core); c=mix(c,gal,uGal);
    // De schaduw van de planeet valt over de ringen.
    float d=dot(vP,uS), m=length(vP-uS*d), sh=d<0.?smoothstep(.96,1.04,m):1.; c*=mix(.05,1.,sh); float al=a*mix(1.,.92,uDense); al=mix(al,clamp(.35+.6*arm+core,0.,.96)*smoothstep(1.,.72,rr),uGal);
    gl_FragColor=vec4(c*uFew,al*uShow);${END} }`;
// Een klein maantje vol kraters: elke krater een kom met een lichte rand.
function moon() {
  const g=new THREE.IcosahedronGeometry(1,28), p=g.attributes.position, c=[], n=V(), pits=Array.from({ length:64 },(_,i)=>{ const y=1-2*rnd(i*3+1), a=rnd(i*5+2)*tau, r=Math.sqrt(1-y*y); return { d:V(Math.sin(a)*r,y,Math.cos(a)*r),s:.05+.26*rnd(i*7+3)**3.2 }; }), q=new THREE.Color(), A=new THREE.Color('#a9a2a6'), B=new THREE.Color('#d8d0cc'), D=new THREE.Color('#7c7682');
  for (let i=0; i<p.count; i++) { n.fromBufferAttribute(p,i).normalize(); const big=noise(n.x*2+4,n.y*2,n.z*2+7), small=noise(n.x*9,n.y*9+3,n.z*9); let h=1+.05*(big-.5)+.022*(small-.5), k=big*.9+(small-.5)*.5; for (const o of pits) { const e=Math.acos(clamp(o.d.dot(n),-1,1))/o.s; if (e<1.6) { h+=o.s*(e<1?.34*(e*e-1)+.10:.10*Math.exp(-(e-1)*(e-1)*18)); k+=e<.85?-.22:e<1.25?.38:0; } } q.copy(D).lerp(A,clamp(k*1.6)).lerp(B,clamp(k*1.7-.75)); p.setXYZ(i,n.x*h,n.y*h,n.z*h); c.push(q.r,q.g,q.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g.computeVertexNormals();
  // Gedeelde hoekpunten krijgen dezelfde richting, anders zie je de driehoekjes.
  const sum={}, N=g.attributes.normal, id=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*4000)).join(); for (let i=0; i<p.count; i++) (sum[id(i)]??=V()).add(n.fromBufferAttribute(N,i)); for (let i=0; i<p.count; i++) { n.copy(sum[id(i)]).normalize(); N.setXYZ(i,n.x,n.y,n.z); } return join([[g,null]]);
}
let made;
export function tiltedRings(root,kit,item) {
  const scene=root.parent, { group,mesh }=kit; made??=moon(); mood(root,{ sky:.10,skyColor:'#7d9cff',groundColor:'#1d2a55',key:3.4,keyColor:'#fff3df',rim:.35,rimColor:'#7fe0f0' }); const [,sun,rim]=scene.children.filter(o=>o.isLight); sun.position.copy(SUN).multiplyScalar(50); rim.position.set(6,-3,-4);
  const u={ uT:{ value:0 },uFade:{ value:1 },uGrit:{ value:grit() },uA:{ value:POLE.clone() },uS:{ value:SUN },uOff:{ value:V() },uN:{ value:0 },uIn:{ value:1.5 },uStep:{ value:1 },uDuty:{ value:.2 },uShow:{ value:0 },uOut:{ value:2 },uDense:{ value:0 },uGal:{ value:0 },uFew:{ value:1 } }, paint=(fragmentShader,o)=>new THREE.ShaderMaterial({ uniforms:u,vertexShader:WORLD,fragmentShader,...o });
  dome(root,SKY,u); mesh(root,new THREE.SphereGeometry(1,96,64),paint(PLANET)); const air=mesh(root,new THREE.SphereGeometry(1.45,40,28),paint(AIR,{ side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending })); air.renderOrder=1;
  const disc=mesh(root,new THREE.CircleGeometry(1,96),paint(DISC,{ side:THREE.DoubleSide,transparent:true,depthWrite:false })); disc.renderOrder=2; disc.frustumCulled=false; const skin=matte({ roughness:.95 }); shadows(skin); const luna=mesh(root,made,skin); luna.frustumCulled=false;
  // Het maantje hangt altijd vóór het ringvlak, op een vaste plek in het kader.
  const R=V(), U=V(), F=V(), see=lens(scene,item,{ near:.05,far:2000,room:.95,after:c=>{ const tan=Math.tan(c.fov*Math.PI/360), z=see.dist*.42, wide=see.wide; F.set(0,0,-1).applyQuaternion(c.quaternion); R.set(1,0,0).applyQuaternion(c.quaternion); U.set(0,1,0).applyQuaternion(c.quaternion); const size=tan*z*.105*Math.min(1,.35+.65*wide); luna.position.copy(c.position).addScaledVector(F,z).addScaledVector(R,tan*z*Math.min(.50*wide,.52)).addScaledVector(U,-tan*z*(wide<1?.54:.50)); luna.scale.setScalar(size); luna.updateMatrixWorld(true); } });
  let aim=()=>{}, n=0, first=true; refit(scene,see,()=>aim()); const s={ l:0,on:0 }, A=V(), X=V(), Y=V(), Z=V(0,0,1), Q=V(); X.crossVectors(V(0,1,0),POLE).normalize(); Y.crossVectors(POLE,X); const side=Y.y>0?1:-1; // de lange kant van het ringvlak die omhoog wijst
  return { width:4,height:4,dir:[0,.2,1],look:[0,0,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), k=glide(dt,5); if (n) { s.l+=(lg-s.l)*(s.on<.02?1:k); if (Math.abs(lg-s.l)<.0015) s.l=lg; } s.on+=((n?1:0)-s.on)*glide(dt,4.5); if (Math.abs((n?1:0)-s.on)<.004) s.on=n?1:0; const l=s.l, on=s.on;
      const N=l===lg&&n?n:Math.max(1,Math.round(10**l)), e=mix(Math.min(.30,-.30+.45*l)+.10*smooth(1.2,2.2,l),1.65,smooth(3.6,6.4,l)), inner=mix(1.5,1.36,smooth(.3,2,l)), out=inner+10**e, step=(out-inner)/N, hoop=smooth(.34,0,l)*on; u.uT.value=t; u.uN.value=N; u.uIn.value=inner; u.uStep.value=step; u.uOut.value=out; u.uShow.value=on; u.uDuty.value=clamp(mix(.050,.070,hoop)/step,.05,mix(.56,.74,smooth(2.3,3.2,l))); u.uDense.value=smooth(1.5,2.5,l); u.uGal.value=smooth(3.5,6.6,l); u.uFew.value=mix(1.25,1,smooth(1,2.2,l)); u.uFade.value=mix(1,.55,smooth(3.5,6.6,l));
      // Eén ring heupwiegt om de planeet heen, net als een hoepel.
      const a=t*1.5; u.uOff.value.set(0,0,0).addScaledVector(X,.40*hoop*Math.cos(a)).addScaledVector(Y,.40*hoop*Math.sin(a)); A.copy(POLE).addScaledVector(X,-.17*hoop*Math.sin(a)).addScaledVector(Y,.17*hoop*Math.cos(a)).normalize(); u.uA.value.copy(A); disc.visible=on>0; disc.position.copy(u.uOff.value); disc.quaternion.setFromUnitVectors(Z,A); disc.scale.setScalar(out*1.02);
      aim=()=>{ see.used=0; see.turn=.05*Math.sin(t*.09); see.tilt=.02+.02*Math.sin(t*.07+1); const near=clamp((l-1.25)/2.4)*(1-smooth(3.7,5.6,l)), f=mix(1.10,.66,smooth(4.4,6,l))*out*.20**near, r=mix(1.62,f,on), cx=on*Math.min(1+.62*f,Math.max(0,out-f*.90))*smooth(0,.12,near); if (near<.02||on<.5) for (const [x,y] of [[-1.62,0],[1.62,0],[0,1.62],[0,-1.62]]) see.put(x,y,0); if (on>0) for (let i=0; i<16; i++) { const b=i/16*tau; Q.set(0,0,0).addScaledVector(X,Math.cos(b)*r).addScaledVector(Y,side*cx+Math.sin(b)*r); see.put(Q.x,Q.y,Q.z); } }; aim();
    }};
}
