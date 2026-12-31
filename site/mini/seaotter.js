// Een zeeotter drijft op zijn rug in het kelpwoud, in gouden licht. Elke procent van de gok is één schelpdier van dat gewicht op zijn buik.
// Tot ruim zijn eigen gewicht ligt alles echt op hem en zakt hij dieper weg. Daarna ligt hij boven op een berg schelpen.
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { coat, pelt } from './fur.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, dome, grit, lens, ripples } from './optics.js';

// Eén eenheid is dertig centimeter. De otter ligt langs z, met zijn kop aan de kant van +z en zijn buik omhoog.
const LOAD=150, SHELL=.0168, PACK=.6;          // zoveel past er op zijn buik; de maat van één schelp: één honderdste van zijn lijf
const SUN=V(.30,.112,-1).normalize(), KEY=V(.62,.62,.42).normalize();
const DARK='#2a1a14', COAT='#4a2d1e', WARM='#7a5237', PALE='#cfae84', CREAM='#efdcbc';
const mix=(a,b,k)=>a+(b-a)*k;

/* ---------- de otter ---------- */
let model;
function sculpt() {
  // Lokken die met een lichte draai naar de staart lopen.
  const lock=(x,y,z)=>{ const w=(noise(x*3+5,y*3,z*2.2)-.5)*1.4, a=x+w*.16+z*.12, c=y-w*.14+z*.07; return (noise(a*19+3,c*19,z*4.4+w)-.5)*.040+(noise(a*41,c*41,z*9)-.5)*.018; };
  const b=new Clay(COAT,.12);
  b.limb([0,.03,1.0],[0,-.02,.1],.45,.55).limb([0,-.02,.1],[0,-.05,-.80],.55,.49).ball([0,.06,1.02],[.54,.46,.44]).ball([0,-.05,-.80],[.53,.47,.46])
    .limb([0,.12,1.18],[0,.46,1.62],.39,.30,{ c:PALE,edge:.40 })
    .limb([.44,.18,1.12],[.60,.42,.98],.18,.145,{ both:true,k:.08 }).limb([.60,.42,.98],[.36,.63,.76],.135,.105,{ both:true,k:.045 })
    .ball([.27,.70,.69],[.115,.085,.135],{ both:true,k:.03,c:DARK,edge:.07,rot:[0,.55,.35] })
    .limb([.29,.04,-1.02],[.42,.30,-1.36],.25,.14,{ both:true,k:.12 })
    .limb([0,-.05,-1.15],[0,-.02,-1.70],.24,.17,{ k:.12 }).limb([0,-.02,-1.70],[0,.05,-2.35],.17,.06,{ k:.06 })
    .paint([0,.52,.35],[.40,.26,.95],WARM,{ soft:.8,power:.8 }).paint([0,.42,1.18],[.46,.34,.36],PALE,{ soft:.9,power:.75 }).paint([.52,.40,.98],[.26,.36,.28],COAT,{ both:true,soft:.5,power:.7 });
  for (let i=0; i<4; i++) b.limb([.30-i*.045,.715+i*.012,.62+i*.012],[.235-i*.052,.70+i*.018,.505+i*.022],.036,.028,{ both:true,k:.014,c:DARK,edge:.05 });
  // De achterpoten zijn brede zwemvliezen: vijf tenen met huid ertussen, uitgespreid opzij gezien.
  for (let i=0; i<5; i++) { const q=i-2; b.limb([.43,.36,-1.40-q*.03],[.50+.02*q,.86-Math.abs(q-.4)*.07,-1.53-q*.145],.078,.046,{ both:true,k:.04,c:DARK,edge:.1 }); }
  b.ball([.465,.60,-1.47],[.045,.23,.24],{ both:true,k:.045,c:DARK,edge:.08,rot:[.12,0,-.14] });
  b.rough((x,y,z)=>lock(x,y,z)*smooth(-1.45,-1.25,z)*(1-smooth(.60,.66,y)*smooth(.45,.55,z)));
  const body=b.build({ cell:.055,box:[-.95,-.75,-2.5,.95,1.05,2.0],shade:.8 });

  // De kop kijkt in het eigen stelsel naar +z. Breed en plat, met een dikke snorhaarsnuit.
  const h=new Clay(PALE,.07);
  h.ball([0,.02,0],[.37,.315,.35]).ball([.185,-.085,.10],[.205,.19,.21],{ both:true }).ball([0,-.06,.24],[.185,.135,.17],{ k:.06,c:CREAM,edge:.10 })
    .ball([.083,-.095,.345],[.108,.088,.092],{ both:true,k:.028,c:'#f7e9d0',edge:.06 }).ball([0,-.185,.26],[.105,.07,.105],{ k:.035,c:CREAM,edge:.05 })
    .ball([.335,.075,-.05],[.062,.082,.045],{ both:true,k:.03,c:WARM,edge:.05,rot:[0,.3,-.35] }).ball([.355,.075,-.015],[.032,.05,.03],{ both:true,cut:true,k:.02 })
    .ball([.150,.062,.312],[.050,.046,.04],{ both:true,cut:true,k:.04 })
    .paint([0,.25,-.06],[.36,.20,.36],WARM,{ soft:.9,power:.85 }).paint([.33,-.02,-.10],[.12,.26,.26],WARM,{ both:true,soft:.9,power:.6 }).paint([.150,.062,.30],[.085,.07,.08],'#6d4a32',{ both:true,soft:.6,power:.75 }).paint([0,-.03,.40],[.05,.10,.10],WARM,{ soft:.7,power:.45 });
  h.rough((x,y,z)=>((noise(x*21+3,y*21,z*8)-.5)*.013+(noise(x*40,y*40,z*20)-.5)*.007)*smooth(.33,.16,z));
  const head=h.build({ cell:.0285,box:[-.5,-.42,-.46,.5,.46,.54],shade:.75 }), parts=[];
  parts.push([orb(0,-.012,.418,.074,.047,.045,[-.25,0,0],18),'#1a1213',{ gloss:.75 }],[orb(.034,-.028,.452,.014,.009,.010,[0,.3,-.4],8),'#050304'],[orb(-.034,-.028,.452,.014,.009,.010,[0,-.3,.4],8),'#050304'],
    [orb(0,.006,.446,.028,.007,.008,[-.5,0,0],8),[.55,.5,.48]],[wire([[0,-.055,.452],[0,-.108,.436]],.006,5,6),'#3b2119'],[wire([[-.115,-.128,.395],[-.062,-.150,.428],[0,-.112,.440],[.062,-.150,.428],[.115,-.128,.395]],.0068,6,26),'#3b2119']);
  for (const k of [-1,1]) for (let i=0; i<7; i++) { const y=-.062-.017*(i%4), z=.40-.012*(i>>2); parts.push([wire([[k*(.10+.016*(i%3)),y,z],[k*.29,y-.02-i*.012,z+.03],[k*(.50+.03*(i%3)),y-.10-.035*i,z-.06]],.0027,4,9),'#fff6e2']); }
  const eyes=[]; for (const k of [-1,1]) eyes.push([orb(k*.150,0,.312,.050,.050,.043,[0,k*.35,0],20),'#0d0809',{ gloss:1 }],[orb(k*.150-.012,.019,.351,.013,.013,.007,[0,0,0],10),[3.4,3.3,3.1]],[orb(k*.150+.018,-.016,.349,.006,.006,.004,[0,0,0],8),[1.5,1.4,1.2]]);
  return { body:join([[body]]),head:join([[head]]),face:join(parts),eyes:join(eyes) };
}

/* ---------- schelpen ---------- */
// Twee bolle kleppen op elkaar, met groeiringen. Middelpunt in het hart, scharnier aan de kant van -z.
function clam(sides,steps) {
  const pos=[], clr=[], idx=[], add=(top)=>{
    const at=pos.length/3; for (let i=0; i<=steps; i++) for (let j=0; j<=sides; j++) {
      const q=i/steps, a=j/sides*tau, s=Math.sin(a), c=Math.cos(a), R=.92+.10*s*s-.10*Math.max(0,-c)**3, lip=.014*Math.cos(j*2.1)*(q>.95?1:0);
      const y=.108*(1-q**2.3)**.62+(i===steps?.004:0), x=s*R*.212*q, z=c*R*.178*q-.075*(1-q)**1.4;
      pos.push(x,top*(y+lip*.2),z); const band=.80+.20*Math.sin(q*steps*2.1+.6), v=mix(.62,1,q**.6)*band; clr.push(v,v*mix(.90,1,q),v*mix(.78,1,q));
      if (i<steps&&j<sides) { const p=at+i*(sides+1)+j, o=p+sides+1; top>0?idx.push(p,o,p+1,p+1,o,o+1):idx.push(p,p+1,o,p+1,o+1,o); }
    } };
  add(1); add(-1); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function urchin() {
  const list=[[new THREE.SphereGeometry(.105,8,6).scale(1,.78,1),'#3b2350']];
  for (let i=0; i<64; i++) { const y=1-2*(i+.5)/64, a=i*2.39996, r=Math.sqrt(1-y*y), n=V(Math.sin(a)*r,y*.9,Math.cos(a)*r).normalize(), g=new THREE.ConeGeometry(.0125,.115,3,1,true).translate(0,.145,0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),n)); list.push([g,i%3?'#6b3f8a':'#8f5bb0']); }
  return join(list);
}
const TINTS=['#f3e3c8','#dcbd94','#fff4e2','#c9b7a6','#e9cfa6','#b9a08a','#f0d7c4'];

/* Elke schelp komt terecht op de laagste plek die nog vrij is, dicht bij het midden van de buik. Zo ontstaat vanzelf een hoop. */
let heap;
function stack() {
  if (heap) return heap;
  const C=.05,W=44,L=76,X0=-W*C/2,Z0=-1.75, H=new Float32Array(W*L), out=[], at=(x,z)=>Math.round((z-Z0)/C)*W+Math.round((x-X0)/C);
  for (let j=0; j<L; j++) for (let i=0; i<W; i++) { const x=X0+i*C; const R=.565-.055*((Z0+j*C)/1.0)**2; H[j*W+i]=Math.abs(x)<R-.06?Math.sqrt(R*R-x*x)-.04:.22; }
  const foot=[]; for (let j=-3; j<=3; j++) for (let i=-4; i<=4; i++) { const d=Math.hypot(i/4.2,j/3.6); if (d<=1) foot.push([i+j*W,Math.sqrt(1-d*d)]); }
  let top=0;
  for (let k=0; k<LOAD; k++) {
    const g=Math.min(1,k/70), w=Math.min(1,k/90), ax=mix(.32,.62,w), az=mix(.52,.86,w), cz=mix(.18,-.24,Math.min(1,k/9)); let best=1e9, bx=0, bz=0, by=0;
    for (let q=0; q<110; q++) {
      const a=q*2.39996+k*1.7, r=Math.sqrt((q+.3)/110), x=k?Math.sin(a)*r*ax:0, z=cz+(k?Math.cos(a)*r*az:0), o=at(x,z); let m=-1e9, sum=0, held=0;
      for (const [d] of foot) { const v=H[o+d]; if (v>m) m=v; sum+=v; if (v>.3) held++; } if (held<foot.length*.62) continue; const y=m*.45+sum/foot.length*.55, cost=y+r**1.8*mix(.30,1.15,Math.min(1,k/60));
      if (cost<best) { best=cost; bx=x; bz=z; by=y; }
    }
    const o=at(bx,bz), y=by+.075, sx=(H[o+2]-H[o-2])/(4*C), sz=(H[o+2*W]-H[o-2*W])/(4*C);
    for (const [d,s] of foot) H[o+d]=Math.max(H[o+d],y+.095*s);
    top=Math.max(top,y+.12); out.push({ x:bx,y,z:bz,n:V(-clamp(sx,-.7,.7),1,-clamp(sz,-.7,.7)).normalize(),turn:rnd(k+3)*tau,top });
  }
  return heap=out;
}
const spiky=i=>i%6===4;

/* ---------- lucht en water ---------- */
const SKY=`uniform vec3 uSun; uniform float uTime; uniform sampler2D uGrit; ${HEX}
  float toward(vec3 d){ return pow(max(dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5,0.),6.); }
  vec3 haze(vec3 d){ return mix(hex(150.,196.,190.),hex(255.,186.,104.),toward(d)); }
  vec3 heaven(vec3 d){
    float h=max(d.y,0.), near=toward(d); vec3 c=haze(d);
    c=mix(c,mix(hex(74.,164.,180.),hex(250.,166.,110.),near),smoothstep(0.,.13,h)); c=mix(c,mix(hex(18.,112.,146.),hex(120.,146.,160.),near),smoothstep(.08,.34,h)); c=mix(c,hex(7.,82.,112.),smoothstep(.26,.8,h));
    vec2 q=vec2(atan(d.x,-d.z)*.36,h*1.7);
    float s=smoothstep(.50,.74,texture2D(uGrit,q+vec2(uTime*.0005,.2)).r*.62+texture2D(uGrit,q*vec2(2.2,3.)+.4).g*.38)*smoothstep(.02,.10,h)*smoothstep(.55,.2,h);
    c=mix(c,mix(hex(150.,206.,206.),hex(255.,226.,176.),near),s*.55);
    float o=acos(clamp(dot(d,uSun),-1.,1.)); c+=hex(255.,196.,110.)*(.42*exp(-o*8.)+.10*exp(-o*2.2)); c=mix(c,vec3(1.,.93,.72)*1.1,smoothstep(.040,.034,o));
    return c;
  }
  // Rotsige kust in de nevel, met dennen op de rand.
  vec3 coast(vec3 c,vec3 d){ float az=atan(d.x,-d.z), near=toward(d);
    float a=.018+.095*smoothstep(-.02,-.85,az)*texture2D(uGrit,vec2(az*.35+.13,.31)).r+.055*smoothstep(.62,1.2,az), t=texture2D(uGrit,vec2(az*5.,.7)).g, b=.004+.075*smoothstep(-.30,-1.05,az)*texture2D(uGrit,vec2(az*.6+.4,.12)).g+.05*smoothstep(.8,1.4,az);
    a+=(t-.35)*.020*smoothstep(.02,.06,a); b+=(texture2D(uGrit,vec2(az*8.,.2)).r-.35)*.016*smoothstep(.01,.04,b);
    c=mix(c,mix(hex(70.,138.,150.),hex(226.,156.,112.),near),smoothstep(.0018,-.0018,d.y-a)*.72); return mix(c,mix(hex(22.,84.,98.),hex(150.,108.,92.),near),smoothstep(.0016,-.0016,d.y-b)*.8); }\n`;

function sea(u) {
  const pos=[], idx=[], N=40, S=64; for (let i=0; i<=N; i++) for (let j=0; j<=S; j++) { const a=j/S*tau, r=.02+420*(i/N)**3.4; pos.push(Math.sin(a)*r,0,Math.cos(a)*r); if (i<N&&j<S) { const p=i*(S+1)+j, q=p+S+1; idx.push(p,q,p+1,p+1,q,q+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:u,transparent:true,
    vertexShader:'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:`uniform sampler2D uWave; uniform vec3 uEye; uniform vec4 uHill; uniform float uOn, uSink; ${SKY} varying vec3 vW;
      void main(){
        vec3 e=vW-uEye, d=normalize(e); float far=length(e); vec2 p=vW.xz; float l=log2(max(1.,far*.16)), f=fract(l), z=exp2(-floor(l));
        vec4 A=texture2D(uWave,p*z*.23+uTime*vec2(.009,.013)*z), B=texture2D(uWave,p*z*.115-uTime*vec2(.008,.004)*z), C=texture2D(uWave,p*z*.61+uTime*vec2(-.02,.016)*z);
        vec2 w=(mix(A.rg,B.rg,f)-.5)*2.+(C.rg-.5)*.7;
        // Kringen om de drijvende otter, en de donkere plek waar hij het water raakt.
        vec2 b=vec2(p.x+.12,p.y)/vec2(2.1,.68); float o=length(b), q=(o-1.)*1.5, ring=sin(q*11.-uTime*1.5)*exp(-max(q,0.)*1.1)*smoothstep(-.1,.15,q)*(1.-uOn); w+=normalize(b+1e-4)*ring*.34;
        float touch=smoothstep(1.55,.92,o)*(1.-uOn), hill=smoothstep(uHill.z*1.25+.2,uHill.z*.9,length(p-uHill.xy))*uOn;
        vec3 n=normalize(vec3(w.x*.20,1.,w.y*.20)), r=reflect(d,n); r.y=abs(r.y); r=normalize(r);
        float fres=.04+.96*pow(1.-max(dot(-d,n),0.),4.9);
        vec3 deep=mix(hex(0.,58.,84.),hex(6.,146.,150.),A.b*.95), sky=heaven(r); 
        vec3 c=mix(deep+hex(210.,150.,50.)*.18*pow(max(dot(d,vec3(uSun.x,0.,uSun.z)),0.),2.),min(sky,vec3(1.))*.84,fres);
        c*=1.-.42*touch-.4*hill;
        float glint=pow(max(dot(r,uSun),0.),90.); c+=vec3(1.,.80,.46)*(glint*.8+pow(max(dot(normalize(vec3(r.x,r.y*.55,r.z)),uSun),0.),22.)*.12);
        c=mix(c,haze(d)*.98,1.-exp(-pow(far/120.,1.5)));
        gl_FragColor=vec4(c,clamp(mix(.80,1.,fres*1.6)+smoothstep(6.,24.,far)*.3+uOn*.12,0.,1.));
        #include <colorspace_fragment>
      }` }));
  m.renderOrder=2; m.frustumCulled=false;
  return m;
}

/* ---------- kelp ----------
   Lange bladeren met gegolfde randen, elk met een luchtblaas, aan een stengel die op het water ligt. */
function frond(seed,leaves) {
  const pos=[], clr=[], idx=[], c=new THREE.Color(), quad=(P,C)=>{ const at=pos.length/3, n=P.length/2; P.forEach(p=>pos.push(...p)); C.forEach(k=>clr.push(k.r,k.g,k.b)); for (let i=0; i<n-1; i++) { const a=at+i*2; idx.push(a,a+2,a+1,a+1,a+2,a+3); } };
  const stem=t=>V(Math.sin(t*2.6+seed)*.20,.015+.012*Math.sin(t*9),t*2.5-1.25), list=[], gold=['#5d4a17','#7c6420','#4b4218','#8d7226'];
  for (let i=0; i<leaves; i++) {
    const t=(i+.5)/leaves, s=i%2?1:-1, o=stem(t), a=s*(1.05+.35*(rnd(seed*7+i)-.5))+.25, len=.60+.42*rnd(seed*3+i), wide=.066+.030*rnd(seed+i*3), dir=V(Math.sin(a),0,Math.cos(a)), side=V(dir.z,0,-dir.x), P=[], C=[];
    list.push([orb(o.x+dir.x*.07,.045,o.z+dir.z*.07,.030,.030,.048,[0,a,0],6),'#a88934',{ gloss:.8 }]);
    for (let k=0; k<=9; k++) { const u=k/9, w=wide*Math.sin(Math.PI*Math.min(1,.10+u*.92))**.7+.004, m=o.clone().addScaledVector(dir,.10+len*u).addScaledVector(side,Math.sin(u*4+i)*.05); for (const q of [-1,1]) { const p=m.clone().addScaledVector(side,w*q); p.y=.020+.010*Math.sin(u*17+q*1.6+i)*(.3+u)+.026*(1-u); P.push(p.toArray()); C.push(c.clone().set(gold[(i+seed)%4]).multiplyScalar(.75+.45*u+.12*q)); } }
    quad(P,C);
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); g.computeVertexNormals();
  list.push([g]); list.push([wire(Array.from({ length:9 },(_,i)=>stem(i/8).toArray()),.015,4,22),'#7a5f20',{ gloss:.4 }]);
  return join(list);
}
// Een sliert dwars over zijn heupen, zoals otters zich vastbinden om niet weg te drijven.
function sash() {
  const list=[], c=new THREE.Color(), over=t=>{ const a=mix(-1.9,1.9,t); return V(Math.sin(a)*.555,Math.cos(a)*.535-.04,-.96+.08*Math.sin(t*7)); };
  list.push([wire(Array.from({ length:15 },(_,i)=>over(i/14).toArray()),.022,6,48),'#93721f',{ gloss:.5 }]);
  for (let i=0; i<13; i++) {
    const t=.08+i*.07, o=over(t), up=V(o.x,o.y+.03,0).normalize(), run=over(t+.02).sub(o).normalize(), s=i%2?1:-1, pos=[], clr=[], idx=[], len=.34+.16*rnd(i+2); list.push([orb(...o.clone().addScaledVector(up,.03).toArray(),.032,.032,.045,[0,0,0],8),'#caa241',{ gloss:.8 }]);
    for (let k=0; k<=6; k++) { const u=k/6, w=.062*Math.sin(Math.PI*Math.min(1,.12+u*.9))**.7+.003, z=s*(.05+len*u), a=Math.atan2(o.x,o.y+.03)+u*.18, q=.568+.012*Math.sin(u*13+i)-.05*Math.max(0,-z-.28)*.6; for (const e of [-1,1]) { const b=a+e*w*1.7; pos.push(Math.sin(b)*q,Math.cos(b)*q*.955-.03,o.z+z); c.set(i%3?'#a47e25':'#7d631c').multiplyScalar(.8+.4*u+.1*e); clr.push(c.r,c.g,c.b); } if (k<6) { const p=k*2; idx.push(p,p+2,p+1,p+1,p+2,p+3); } }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); g.computeVertexNormals(); list.push([g]);
  }
  return join(list);
}

/* ---------- de schelpenberg ---------- */
// Straal en hoogte van de hoop. De inhoud klopt tot een paar duizend; daarna groeit hij steeds langzamer.
function hillOf(n) { if (n<=LOAD) return [0,0]; const r=Math.cbrt(n*SHELL*1.0/PACK/.50), R=r<6?r:6+30*(r-6)/(r+44); return [R,R*mix(.5,.36,smooth(5,20,R))]; }
function beach() { // een plaatje vol schelpen voor de huid van de berg
  const c=document.createElement('canvas'), S=c.width=c.height=512, x=c.getContext('2d'); x.fillStyle='#6d5a4c'; x.fillRect(0,0,S,S);
  for (let i=0; i<560; i++) { const X=rnd(i)*S,Y=rnd(i+700)*S,r=17+12*rnd(i+31),a=rnd(i+55)*tau, tint=new THREE.Color(TINTS[i%7]); for (const dx of [0,-S,S]) for (const dy of [0,-S,S]) { if (X+dx<-40||X+dx>S+40||Y+dy<-40||Y+dy>S+40) continue; x.save(); x.translate(X+dx,Y+dy); x.rotate(a); x.scale(1,.8);
    x.fillStyle='#33251f'; x.beginPath(); x.arc(1.5,3.5,r*1.05,0,tau); x.fill(); for (let k=0; k<6; k++) { const q=1-k/6; x.fillStyle='#'+tint.clone().multiplyScalar((.62+.42*(1-q))*(k%2?1:.86)).getHexString(); x.beginPath(); x.arc(0,-r*.34*(1-q),r*q,0,tau); x.fill(); } x.restore(); } }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; return t;
}

export function seaOtter(root,kit,item) {
  const scene=root.parent; model??=sculpt();
  const u={ uSun:{ value:SUN },uTime:{ value:0 },uGrit:{ value:grit() },uWave:{ value:ripples() },uEye:{ value:V() },uHill:{ value:new THREE.Vector4() },uOn:{ value:0 },uSink:{ value:0 } };
  dome(root,SKY.replace('return c;\n  }\n  // Rotsige','return coast2(c,d);\n  }\n  // Rotsige').replace('vec3 heaven(vec3 d){','vec3 coast(vec3 c,vec3 d);\n  vec3 coast2(vec3 c,vec3 d){ return coast(c,d); }\n  vec3 heaven(vec3 d){'),u);
  mood(root,{ sky:1.25,skyColor:'#bfe6e4',groundColor:'#5d5a34',key:3.6,keyColor:'#ffd091',rim:3.2,rimColor:'#ffcf86' });
  const [,sun,rim]=scene.children.filter(o=>o.isLight); rim.position.copy(SUN).multiplyScalar(10).setY(4.5);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.03; sun.shadow.radius=4; Object.assign(sun.shadow.camera,{ left:-3.6,right:3.6,top:3.6,bottom:-3.6,near:1,far:40 }); scene.add(sun.target);
  const face=new THREE.DirectionalLight('#ffe2b8',.95); face.position.set(-1.5,1.6,6); scene.add(face);

  const water=sea(u); root.add(water);
  const beast=new THREE.Group(), body=new THREE.Group(); beast.rotation.y=-Math.PI/2; root.add(beast); beast.add(body);
  // Nat haar: donkere, puntige lokken die naar de staart liggen, met een vette glans.
  const wet=(o)=>{ const m=pelt(o); m.roughness=.42; return m; };
  const fur=coat(body,model.body,wet({ fluff:.060,grain:[62,62,13],comb:[.10,-.10,-1.0],layers:5,bare:'smoothstep(-1.42,-1.22,position.z)*(1.-smoothstep(.60,.66,position.y)*smoothstep(.46,.54,position.z)*smoothstep(.95,.85,position.z))' }));
  const head=new THREE.Group(); head.position.set(0,.68,1.76); head.scale.setScalar(1.05); body.add(head);
  const skull=coat(head,model.head,wet({ fluff:.034,grain:[84,84,40],comb:[0,-.10,-1.0],layers:5,bare:'(1.-smoothstep(.20,.36,position.z))' }));
  const solid=matte({ roughness:.62 }), snout=new THREE.Mesh(model.face,solid), eyes=new THREE.Mesh(model.eyes,solid); eyes.position.y=.062; head.add(snout,eyes);
  const ghost=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false }); for (const [g,p] of [[model.body,body],[model.head,head]]) { const m=new THREE.Mesh(g,ghost); m.castShadow=true; p.add(m); }
  fur.receiveShadow=skull.receiveShadow=snout.receiveShadow=true;

  const kelp=matte({ roughness:.62,side:THREE.DoubleSide,emissive:'#4a3406',emissiveIntensity:.30 }), belt=new THREE.Mesh(sash(),kelp); belt.castShadow=belt.receiveShadow=true; body.add(belt);
  const rafts=[0,1,2].map(s=>{ const m=new THREE.InstancedMesh(frond(s+2,13),kelp,16); m.frustumCulled=false; root.add(m); return m; }), o=new THREE.Object3D();
  // Plekken voor de kelp: ruim om hem heen, en open water voor zijn buik langs.
  const beds=[]; for (let i=0; beds.length<36&&i<900; i++) { const a=rnd(i)*tau, r=1.9+13*rnd(i+400)**1.4, x=Math.sin(a)*r*1.35, z=Math.cos(a)*r*.95-.6; if ((x/3.9)**2+(z/1.95)**2<1||z>1.2&&(i%3||Math.abs(x)<.8)||z>3.3||beds.some(b=>Math.hypot(b[0]-x,(b[1]-z)*1.5)<1.05)) continue; beds.push([x,z,rnd(i+9)*.9-.45+(i%2?1.57:-1.57),.8+.5*rnd(i+5)]); }

  const shellMat=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.38 }), many=(g,m,n)=>{ const q=new THREE.InstancedMesh(g,m,n); q.count=0; q.frustumCulled=false; q.castShadow=q.receiveShadow=true; return q; };
  const pile=stack(), clams=many(clam(14,4),shellMat,LOAD), urchins=many(urchin(),matte({ roughness:.5 }),LOAD/5|0); urchins.castShadow=false; body.add(clams,urchins);
  const up=V(0,1,0), spin=new THREE.Quaternion(), tint=new THREE.Color(); let laid=-1;
  function lay(n) { // de schelpen op zijn buik; de laatste is nog aan het landen
    if (Math.abs(n-laid)<.004) return; laid=n; let a=0,b=0;
    for (let i=0; i<Math.min(LOAD,Math.ceil(n-1e-6)); i++) { const p=pile[i], k=clamp(n-i), m=spiky(i)?urchins:clams, at=spiky(i)?b++:a++; if (at>=m.instanceMatrix.count) continue;
      o.position.set(p.x,p.y+(1-k)**2*.5+(spiky(i)?.03:0),p.z); o.quaternion.setFromUnitVectors(up,p.n).multiply(spin.setFromAxisAngle(up,p.turn)); o.scale.setScalar((.90+.2*rnd(i+8))*Math.min(1,k*3)); o.updateMatrix(); m.setMatrixAt(at,o.matrix); if (m===clams) m.setColorAt(at,tint.set(TINTS[i*3%7])); }
    clams.count=a; urchins.count=Math.min(b,urchins.instanceMatrix.count); clams.instanceMatrix.needsUpdate=urchins.instanceMatrix.needsUpdate=true; if (clams.instanceColor) clams.instanceColor.needsUpdate=true;
  }
  if (item.signs) [['+',.03,.42,.08],['×',.10,-.01,-.06],['=',.03,-.44,.04]].forEach(([mark,x,z,turn],i)=>{ // alleen op het startscherm
    const g=kit.group(body,x,.565-x*x*.9+(i===1?.02:0),z), s=new THREE.Mesh(clam(28,9),shellMat.clone()); s.material.color.set(TINTS[[2,4,0][i]]); s.scale.setScalar(1.45); s.castShadow=s.receiveShadow=true; g.add(s); g.rotation.set(.0,Math.PI/2+turn,0); g.rotation.z=-x*1.4; g.rotateX(.34);
    const t=kit.sign(g,'#5a3a26',mark,0,.150,.02,.17,.03); t.rotation.x=-Math.PI/2;
  });

  /* De berg: een huid vol schelpen, met losse schelpen erop. */
  const RINGS=30, SPAN=64, geo=new THREE.BufferGeometry(), idx=[]; geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array((RINGS+1)*SPAN*3),3)); geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array((RINGS+1)*SPAN*2),2));
  for (let i=0; i<RINGS; i++) for (let j=0; j<SPAN; j++) { const p=i*SPAN+j, q=i*SPAN+(j+1)%SPAN; idx.push(p,p+SPAN,q,q,p+SPAN,q+SPAN); } geo.setIndex(idx);
  const hill=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({ map:beach(),roughness:.6 })); hill.frustumCulled=false; hill.receiveShadow=true; root.add(hill);
  const LOOSE=640, loose=many(clam(12,2),shellMat,LOOSE), spikes=many(urchin(),matte({ roughness:.5 }),24); loose.castShadow=spikes.castShadow=false; root.add(loose,spikes); for (let i=0; i<LOOSE; i++) loose.setColorAt(i,tint.set(TINTS[i*3%7]));
  let r=0, h=0, seen='';
  const high=(x,z)=>{ const a=Math.atan2(x,z), d=Math.hypot(x*.86,z*1.12), q=d/(r*(1+.12*Math.sin(a*3+1)+.07*Math.sin(a*5))||1); return q>=1?-.35*Math.min(1,(q-1)*4):(h+.3)*(1-q*q)**1.25-.3*q*q+(noise(x*.9+9,2,z*.9+9)-.5)*Math.min(.5,r*.07)*smooth(1.8,3.6,Math.hypot(x*.8,z)); };
  function raise() {
    const P=geo.attributes.position, T=geo.attributes.uv; for (let i=0,k=0; i<=RINGS; i++) for (let j=0; j<SPAN; j++,k++) { const d=r*1.34*(i/RINGS)**1.3, a=j/SPAN*tau, x=Math.sin(a)*d, z=Math.cos(a)*d; P.setXYZ(k,x,high(x,z),z); T.setXY(k,x*.40,z*.40); }
    P.needsUpdate=T.needsUpdate=true; geo.computeVertexNormals(); let c=0; const R=Math.min(r*1.1,14);
    for (let i=0; i<LOOSE+24; i++) { const spike=i>=LOOSE, a=i*2.39996, d=spike?1+(R*.9-1)*rnd(i+3):R*((i+.5)/LOOSE)**.62*(1+.25*(rnd(i+21)-.5)*smooth(6,14,r)), x=Math.sin(a)*d, z=Math.cos(a)*d, y=high(x,z), e=.2; if (spike&&Math.hypot(x/2.6,z/.9)<1) o.scale.setScalar(1e-4); else o.scale.setScalar(clamp(.95+d*.03,1,1.25)*(.85+.4*rnd(i+4)));
      o.position.set(x,y+(spike?.12:.05),z); o.quaternion.setFromUnitVectors(up,V(high(x-e,z)-high(x+e,z),2*e,high(x,z-e)-high(x,z+e)).normalize()).multiply(spin.setFromEuler(new THREE.Euler((rnd(i+6)-.5)*.9,rnd(i)*tau,(rnd(i+2)-.5)*.9))); o.updateMatrix(); spike?spikes.setMatrixAt(c++,o.matrix):loose.setMatrixAt(i,o.matrix); }
    spikes.count=24; loose.count=LOOSE; loose.instanceMatrix.needsUpdate=spikes.instanceMatrix.needsUpdate=true;
  }

  const view=lens(scene,item,{ near:.2,far:800,room:.92,after:c=>u.uEye.value.copy(c.position) });
  let n=0, first=true; const s={ n:0,on:0,r:0,h:0,sink:0,top:0,busy:0 };
  return { width:6,height:4,dir:[.2,.3,1],look:[0,.4,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const k=glide(dt,4.5), over=n>LOAD, [R,H]=hillOf(n), go=(key,to,q=k)=>{ s[key]+=(to-s[key])*q; if (Math.abs(to-s[key])<.002) s[key]=to; };
      go('n',over?14:n,glide(dt,6)); go('on',over?1:0); go('r',R); go('h',H); go('sink',over?0:.34*Math.min(1,n/110)); go('top',n?pile[clamp(Math.ceil(over?14:n),1,LOAD)-1].top:.55);
      lay(s.n); r=s.r; h=s.h; hill.visible=loose.visible=spikes.visible=r>.4; const key=r.toFixed(2)+h.toFixed(2); if (hill.visible&&key!==seen) { seen=key; raise(); }
      const lift=hill.visible?Math.max(0,h+.02)*s.on:0, float=1-s.on, bob=float*.022*Math.sin(t*.95);
      beast.position.y=mix(-.10-s.sink+bob,lift+.40,s.on); body.rotation.set(float*.012*Math.sin(t*.8+1),0,float*.030*Math.sin(t*.62));
      // Hij kijkt naar je, en af en toe naar zijn eten.
      const peek=n?smooth(.15,.75,Math.sin(t*.42+1.9)):0; head.rotation.set(-.10+.16*peek+.02*Math.sin(t*.95),mix(1.92,2.35,peek)+.05*Math.sin(t*.5),-.08+.05*Math.sin(t*.37),'YXZ');
      const wink=t%4.7; eyes.scale.y=dt&&wink<.16?Math.max(.08,Math.abs(wink-.08)/.08):1;
      rafts.forEach((m,q)=>{ const many=over&&s.on>.9?6:12; m.count=many; for (let i=0; i<many; i++) { const b=beds[i*3+q]; if (!b) { m.count=i; break; } const wash=1+s.on*Math.max(0,r*1.45/Math.hypot(b[0],b[1])-1); o.position.set(b[0]*wash,.0+.012*Math.sin(t*.8+i*2),b[1]*wash); o.rotation.set(0,b[2]+.04*Math.sin(t*.3+i),0); o.scale.setScalar(b[3]); o.updateMatrix(); m.setMatrixAt(i,o.matrix); } m.instanceMatrix.needsUpdate=true; });
      u.uTime.value=t; u.uOn.value=s.on; u.uHill.value.set(0,0,r,0);
      const slim=smooth(1.05,.72,view.wide); view.turn=mix(.16,-.30,slim); view.tilt=mix(.195-.065*slim,.17,s.on)+.10*smooth(1.2,4,s.top)*float; view.used=0; const y=beast.position.y, peak=smooth(4.5,9,r), wide=mix(0,r<6?r*1.02:mix(6,3.6,smooth(6,10,r))+Math.max(0,r-10)*.02,s.on);
      view.put(-2.30,y+1.08,0); view.put(-2.30,y,.3); view.put(2.45-.4*slim,y,0); view.put(1.8,y+.95,.4); view.put(.1,y+mix(1.25,s.top+.12,n?1:0),0); view.put(0,Math.min(y-.1,.0)*float+s.on*(y-1.75)*peak,mix(1.15,mix(wide*.55,1.5,peak),s.on)); view.put(-Math.max(2.3,wide),(y-1.0)*peak*s.on,0); view.put(Math.max(2.45-.4*slim,wide),(y-1.0)*peak*s.on,0);
      sun.target.position.set(0,y+.6,0); sun.position.copy(sun.target.position).addScaledVector(KEY,16);
    }};
}
