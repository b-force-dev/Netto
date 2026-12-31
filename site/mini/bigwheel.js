/* Het grote reuzenrad boven de rivier, met precies zoveel glazen cabines als de gok, op gelijke afstanden. Eén cabine hangt eenzaam onderaan
   te slingeren; bij honderden is het een parelsnoer, bij duizenden dragen de wielen weer wielen, en daarna loopt het rad om de aarde.
   Zonder gok draait het kale wiel. Alle plekken worden in de shader berekend; staven zijn linten die altijd naar de kijker staan. */
import * as THREE from 'three';
import { bake } from '../craft.js';
import { V, clamp } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { tau } from './kit.js';
import { dome, lens } from './optics.js';
import { AIR, SKY, paint, shared } from './gulf.js';
import { town } from './thames.js';
import { earthBall } from './planets.js';

const mix=(a,b,k)=>a+(b-a)*k, W1=14, W2=11, PER=250, ORBIT=4.45, IDLE=1.05, GLOBE=30, SUN=V(-.80,.10,-.60).normalize();
/* De maten volgen de gok zonder sprongen: straal R, cabine w, en hoe ver de kleine wielen (k2) en nog kleinere (k3) zijn uitgeklapt. */
function plan(c) {
  const l=Math.log10(Math.max(1,c)), x=Math.max(0,l-1), R=10**(.70+.075*l+.21*x*x/(x+.8)), k2=smooth(2.70,2.86,l), k3=smooth(3.40,3.58,l), S=R/6/(1+(R/8.5)**2)**.34*1.12;
  const loop=mix(mix(tau*R,W1*tau*.196*R,k2),W1*W2*tau*.040*R,k3), fit=loop/(c*1.22), w=(1.75**-3+fit**-3)**(-1/3), off=w*.5+mix(.21*S,.13*Math.min(w,S),k2);
  const R2=mix(.2136*R-off*1.15,.166*R,k3), R3=.262*R2-off, out=R+mix(off+w*.5,.216*R,k2);
  return { l,R,S,w,off,k2,k3,R2,R3,out,H:out+.34+.12*S };
}
const SEAT=`uniform float uN, uR, uS, uH, uA, uA2, uA3, uD, uOff, uK2, uK3, uR2, uR3, uRows, uPix, uFoot2, uPearl; const float TAU=6.2831853, W1=${W1}., W2=${W2}., PER=${PER}.;
  vec2 dir(float a){ return vec2(sin(a),-cos(a)); }
  vec3 P2(float f, float g, float rho, float off){ float m=(g+.5)/W1*TAU; vec2 d=dir(m+uA); vec3 ring=vec3(dir((g+f)/W1*TAU+uA)*(uR+off),.55*uS*smoothstep(0.,.25,uK2)), hub=vec3(d*uR,.55*uS), q=hub+vec3(dir(m+3.14159+f*TAU+uA2)*(uR2+off),0.); return mix(mix(vec3(d*uR,0.),hub,uK2),mix(ring,q,uK2),rho); }
  vec3 P3(float e, float g, float h, float rho, float off){ float m=(g+.5)/W1*TAU+3.14159+(h+.5)/W2*TAU; vec3 c=P2((h+.5)/W2,g,1.,0.), hub=c+vec3(0.,0.,.22*uS*uK3), ring=P2((h+e)/W2,g,1.,off)+vec3(0.,0.,.22*uS*smoothstep(0.,.25,uK3)), q=c+vec3(dir(m+uA2+3.14159+e*TAU+uA3)*(uR3+off),.22*uS); return mix(hub,mix(ring,q,uK3),rho); }
  vec3 seat(float i, float off){ if (uRows>0.) { float r=floor(i/PER), a=(i-r*PER+.5*mod(r,2.))/PER*TAU+uA*(1.-.25*r); return vec3(dir(a)*(uR*(1.+.062*r)+off),0.); }
    float x=min((i+.5)/uN,.999999)*W1, g=floor(x), f=x-g; vec3 p; if (uK3>0.) { float y=f*W2, h=floor(y); p=P3(y-h,g,h,1.,off); } else p=P2(f,g,1.,off); p.y+=uH; return p; }\n`;

/* ---------- staven ---------- : begin en eind per lint; [x,y,z,soort] [x,y,z,dikte] [r,g,b,licht] [dikte bij het eind] */
const WHEEL=0, LEG=1, SUB=2, SUBSUB=3, ARM=4, ROW=5;
function wires(parent,u,v,rows) {
  const g=new THREE.InstancedBufferGeometry(), n=rows.length; g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); g.instanceCount=n;
  const A=new Float32Array(n*4), B=new Float32Array(n*4), C=new Float32Array(n*4); rows.forEach(([kind,a,b,t0,t1,c,glow],i)=>{ A.set([...a,kind],i*4); B.set([...b,t0],i*4); C.set([c,glow,t1,0],i*4); }); g.setAttribute('from',new THREE.InstancedBufferAttribute(A,4)); g.setAttribute('to',new THREE.InstancedBufferAttribute(B,4)); g.setAttribute('look',new THREE.InstancedBufferAttribute(C,4));
  const m=new THREE.Mesh(g,paint(u,`${SEAT} attribute vec4 from, to, look; varying vec3 p, side, face; varying vec2 q; varying float thin, tone, glow, near;
    vec3 at(vec3 a, int k, out float r){ r=1.; if (k==0) { r=a.y; vec3 o=vec3(dir(a.x+uA)*a.y*uR,a.z*uS); o.y+=uH; return o; } if (k==1) { r=.35; return vec3(a.x*uH,a.y*uH,mix(-1.15*uS,-uFoot2,a.z)); }
      if (k==2) { vec3 o=P2(a.x,a.y,a.z,0.); o.y+=uH; return o; } if (k==3) { float g=floor(a.y/W2); vec3 o=P3(a.x,g,a.y-g*W2,a.z,0.); o.y+=uH; return o; } if (k==5) return vec3(dir(a.x)*uR*(1.+.062*a.y),a.z*.25);
      vec3 c=seat(a.x,uOff), d=normalize(vec3(c.xy-vec2(0.,uH),0.)); if (a.z<.5) { float an=atan(d.x,-d.y)+a.y*.30*uD/uR; return vec3(dir(an)*uR,sign(a.y)*.28*uS)+vec3(0.,uH,0.); } return c-d*uD*.5+vec3(d.y,-d.x,0.)*0.+vec3(0.,0.,sign(a.y)*.42*.95*uD); }
    void main(){ int k=int(from.w+.5); float ra, rb; vec3 a=at(from.xyz,k,ra), b=at(to.xyz,k,rb); float T=k==1?uH:k==0?uS:k==2?uS*.42*uK2:k==3?uS*.13*uK3:k==4?min(uD,uS)*step(from.x,uN-.999+.5):clamp(uRows-from.y,0.,1.);
      float w=mix(to.w,look.z,position.y)*T; vec3 o=(modelMatrix*vec4(mix(a,b,position.y),1.)).xyz, along=mat3(modelMatrix)*(b-a); vec3 e=normalize(cameraPosition-o), s=cross(along,e); float L=length(s); s=L>1e-6?s/L:vec3(1.,0.,0.); float D=-(viewMatrix*vec4(o,1.)).z, px=uPix*max(D,.01)*.55; thin=clamp(w/px,0.,1.); w=w>1e-5?max(w,px):0.;
      p=o+s*position.x*w; side=s; face=e; q=vec2(position.x,position.y); tone=look.x; glow=look.y; near=mix(ra,rb,position.y); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    `varying vec3 p, side, face; varying vec2 q; varying float thin, tone, glow, near; uniform vec3 uLed; uniform float uLit; void main(){ vec3 n=normalize(side*q.x+face*sqrt(max(0.,1.-q.x*q.x))); vec3 base=vec3(.80,.84,.92)*tone, sky=dusk(vec3(n.x,max(n.y,-.1)*.6+.25,n.z))*1.15; float west=max(0.,dot(n.xz,WEST))*.8; vec3 c=base*(sky+vec3(1.,.55,.35)*west*.55); c+=base*uLed*(.10+.75*smoothstep(.55,1.,near))*uLit; vec3 led=uLed*(1.1+.9*pow(max(0.,n.y*.3+dot(n,face)),4.)); c=mix(c,led,clamp(glow,0.,1.)*uLit); gl_FragColor=vec4(haze(c,p),thin); }`,{ uniforms:v }));
  m.material.alphaToCoverage=true; m.material.side=2; m.frustumCulled=false; parent.add(m); return m;
}
const chord=(rows,kind,N,make,t,c,glow)=>{ for (let i=0; i<N; i++) rows.push([kind,make(i/N),make((i+1)/N),t,t,c,glow]); };
function wheelRows() {
  const r=[], CELLS=117; for (const s of [-1,1]) chord(r,WHEEL,220,q=>[q*tau,1,s*.28],.055,1,.9); chord(r,WHEEL,200,q=>[q*tau,.925,0],.060,1,.0);
  for (let i=0; i<CELLS; i++) { const a=i/CELLS*tau, b=(i+.5)/CELLS*tau, c=(i+1)/CELLS*tau; for (const s of [-1,1]) r.push([WHEEL,[a,1,s*.28],[b,.925,0],.021,.021,.85,.0],[WHEEL,[b,.925,0],[c,1,s*.28],.021,.021,.85,.0]); r.push([WHEEL,[a,1,-.28],[c,1,.28],.019,.019,.85,.25]); }
  // Kabels, dicht op elkaar en licht gekruist.
  for (let i=0; i<67; i++) for (const s of [-1,1]) { const a=(i+(s>0?.5:0))/67*tau, d=(i%2?1:-1)*.42; r.push([WHEEL,[a+d,.070,s*.62],[a,.925,0],.0085,.0085,1.1,0]); }
  // Eén schuin onderstel achter het wiel, met twee poten en een dwarsbalk; de poten zijn in het midden dikker.
  const legs=[[-.40,0,1],[.40,0,1]], hub=[0,1,0], fat=q=>.011+.017*Math.sin(Math.PI*Math.min(1,q*1.02))**.8; for (const f of legs) for (let i=0; i<14; i++) { const P=q=>[mix(f[0],hub[0],q),mix(f[1],hub[1],q),mix(f[2],hub[2],q)]; r.push([LEG,P(i/14),P((i+1)/14),fat(i/14),fat((i+1)/14),.95,0]); }
  r.push([LEG,[-.264,.34,.66],[.264,.34,.66],.0085,.0085,.9,0]); return r;
}
function subRows() {
  const r=[]; for (let g=0; g<W1; g++) { chord(r,SUB,60,q=>[q,g,1],.060,.8,.16); chord(r,SUB,60,q=>[q,g,.90],.045,1,0); chord(r,SUB,12,q=>[q,g,.07],.11,1,.2); for (let i=0; i<19; i++) r.push([SUB,[i/19,g,.05],[i/19,g,.90],.018,.018,.9,0]); }
  for (let g=0; g<W1*W2; g++) { chord(r,SUBSUB,26,q=>[q,g,1],.060,.7,.10); for (let i=0; i<9; i++) r.push([SUBSUB,[i/9,g,0],[i/9,g,1],.032,.032,1,0]); } return r;
}
const armRows=()=>{ const r=[]; for (let i=0; i<700; i++) for (const s of [-1,1]) for (const d of [.55,1.35]) r.push([ARM,[i,s*d,0],[i,s*d,1],.034,.034,1,.0]); return r; };
function farRows() { const r=[]; for (let k=0; k<8; k++) chord(r,ROW,240,q=>[q*tau,k,k%2?-1:1],.13,1,.85); for (let i=0; i<150; i++) r.push([WHEEL,[i/150*tau,.836,0],[(i+.5)/150*tau,1,0],.03,.03,1,.1]); return r; }

/* ---------- cabines ---------- : een vlakje per stuk, waarin de bol van glas echt wordt doorgerekend: vloer, bank, beugels en lamp */
function pods(parent,u,v) {
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); g.instanceCount=0;
  const m=new THREE.Mesh(g,paint(u,`${SEAT} varying vec3 vP, vC, vU, vZ; varying vec4 k; void main(){ float i=float(gl_InstanceID), s=uRows>0.?clamp((uRows-floor(i/PER)),0.,1.):clamp(uN-i,0.,1.); vec3 c=seat(i,uOff), C=(modelMatrix*vec4(c,1.)).xyz; vU=uRows>0.?normalize(mat3(modelMatrix)*vec3(c.xy,0.)):vec3(0.,1.,0.); vZ=normalize(mat3(modelMatrix)*vec3(0.,0.,1.)); vC=C; float R=.5*uD*s, D=distance(C,cameraPosition), px=uPix*D; float big=max(1.,.62*px/max(R,1e-6)); k=vec4(R*big,1./(big*big),px/max(R*big,1e-6),fract(sin(i*12.98)*4375.5)); float half_=R*big*1.9*1.05/sqrt(max(.2,1.-pow(R*1.9/D,2.))); vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
      vP=C+(X*position.x+Y*position.y)*half_; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    `varying vec3 vP, vC, vU, vZ; varying vec4 k; uniform vec3 uLed; uniform float uLit, uPearl; void main(){ float R=k.x; vec3 X=normalize(cross(vU,vZ)), ax=vec3(R,R,R*1.9), e=normalize(vP-cameraPosition), w=cameraPosition-vC; vec3 o=vec3(dot(w,X),dot(w,vU),dot(w,vZ))/ax, d=vec3(dot(e,X),dot(e,vU),dot(e,vZ))/ax; float A=dot(d,d), B=dot(o,d), M=dot(o,o)-B*B/A, edge=1.-sqrt(max(M,0.)), aa=max(fwidth(edge),1e-4), cover=smoothstep(-.3*aa,1.1*aa,edge); if (cover<.01) discard;
      float h=sqrt(max(0.,1.-M)/A), t=-B/A-h, t2=-B/A+h; vec3 a=o+d*t, b=o+d*t2, nl=normalize(a/ax*R), N=normalize(X*nl.x+vU*nl.y+vZ*nl.z); float cs=clamp(-dot(N,e),0.,1.), F=.05+.95*pow(1.-cs,4.); vec3 mir=dusk(reflect(e,N)); if (reflect(e,N).y<0.) mir*=.55; vec3 warm=vec3(1.,.68,.34);
      float fine=smoothstep(.16,.05,k.z), FL=-.40; vec3 in3=vec3(0.); float al=.16; // door het glas: vloer, bank, achterwand, lamp
      float tf=(FL-o.y)/min(d.y,-1e-4); vec3 f=o+d*tf; if (d.y<0.&&tf>t&&dot(f.xz,f.xz)<1.-FL*FL) { float r=length(f.xz/vec2(.30,.40)); in3=vec3(.50,.40,.34)*warm*(.55+.9*exp(-dot(f.xz,f.xz)*2.)); in3=mix(in3,vec3(.20,.10,.07)*(1.+1.2*smoothstep(.5,.9,r)),smoothstep(1.06,.98,r)*fine); al=1.; } else if (b.y<FL) { in3=vec3(.42,.30,.22)*warm*.9; al=1.; }
      float lamp=smoothstep(.80,.90,b.y)*smoothstep(.30,.22,abs(b.x)); in3=mix(in3,vec3(1.9,1.55,1.05),lamp); al=max(al,lamp); float hb=smoothstep(.055,.035,abs(abs(b.z)-.42)); in3=mix(in3,vec3(.30,.26,.28),hb*step(FL,b.y)*fine*.8); al=max(al,hb*.8*fine);
      vec3 c=in3*al+warm*(.09+.10*(t2-t)/R*.0)+warm*.30; al=max(al,.36); c=c*(1.-F)+mir*F*1.15; al=mix(al,1.,F*.8);
      // Buiten: witte schaal onderaan, twee beugels en dunne ramen.
      float an=atan(a.y,a.x)*2.5465, fa=fwidth(an), ln=smoothstep(.07+fa,.07-.5*fa,min(fract(an),1.-fract(an)))*(1.-smoothstep(.10,.30,fa))*smoothstep(.96,.80,abs(a.z))*step(FL,a.y)*.55, seam=smoothstep(.022,.012,abs(a.z))*step(FL,a.y)*.6; float rib=max(ln,seam)*fine; vec3 steel=vec3(.72,.76,.84)*(dusk(vec3(N.x,.3+.6*N.y,N.z))*1.2+uLed*.10*uLit+vec3(1.,.55,.35)*max(0.,dot(N.xz,WEST))*.5); c=mix(c,steel*.7,rib); al=mix(al,1.,rib);
      float sh=smoothstep(FL+.02,FL-.02,a.y); vec3 shell=vec3(.90,.92,.97)*(dusk(vec3(N.x,.2+.5*max(N.y,0.),N.z))*1.05+uLed*.22*uLit+warm*.10*smoothstep(-.9,FL,a.y)+vec3(1.,.55,.35)*max(0.,dot(N.xz,WEST))*.45)+mir*F; c=mix(c,shell,sh); al=mix(al,1.,sh); float line=smoothstep(.05,.02,abs(a.y-FL))*fine; c=mix(c,vec3(1.6,1.15,.62),line*.8); al=mix(al,1.,line);
      float hoop=smoothstep(.060,.042,abs(abs(a.z)-.42)); c=mix(c,steel*1.15+mir*F*.5,hoop*fine); al=mix(al,1.,hoop*fine);
      // Heel klein: één warm lichtpuntje.
      float far=max(uPearl,smoothstep(.13,.42,k.z)); c=mix(c,mix(vec3(1.15,.60,.20),vec3(1.5,1.02,.48),pow(cs,2.))*mix(.55,1.,smoothstep(-.7,.3,a.y)),far*.94); al=mix(al,1.,far); al*=cover*mix(1.,k.y,.6); gl_FragColor=vec4(haze(c,vC)*cover*mix(1.,k.y,.6),al); }`,{ uniforms:v,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor }));
  m.frustumCulled=false; m.renderOrder=3; parent.add(m); return m;
}
// De gloed van de lampen om de velg.
const halo=(parent,u,v)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),paint(u,`${SEAT} varying vec2 q; varying vec3 p; void main(){ q=position.xy*1.45; p=(modelMatrix*vec4(q.x*uR,q.y*uR+uH,-.3*uS,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,`varying vec2 q; varying vec3 p; uniform vec3 uLed; uniform float uLit, uK2; void main(){ if (p.y<0.) discard; float r=abs(length(q)-1.); gl_FragColor=vec4(uLed*uLit*(.13*exp(-r*24.)+.030*exp(-r*7.))*(1.-.7*uK2)*smoothstep(.45,.25,r)*smoothstep(0.,2.5,p.y),1.); }`,{ uniforms:v,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:2 })); m.frustumCulled=false; m.renderOrder=2; parent.add(m); return m; };
const NIGHT=`void main(){ vec4 a=tri(n*.62+.13), b=tri(n*2.3+.4), c=tri(n*8.7+.2), f=tri(n*31.), d=tri(n*1.35+vec3(uTime*.0006,.3,.7)+(a.rgb-.5)*.22); float m=a.r*.62+b.g*.26+c.r*.12, land=smoothstep(.485,.515,m); vec3 N=normalize(p-uMid), v=normalize(p-cameraPosition); float l=dot(N,uSun), day=smoothstep(-.10,.45,l), city=smoothstep(.42,.60,b.r*.6+a.g*.4)*land, spark=smoothstep(.46,.66,f.a*.6+c.a*.4);
  vec3 col=mix(hex(14.,38.,96.),hex(26.,34.,66.),land)*(.75+.5*c.g); col+=vec3(1.,.62,.28)*city*(.16+2.6*spark*spark)*(1.-day); col=mix(col,mix(hex(40.,104.,160.),hex(150.,140.,104.),land)*vec3(1.1,.85,.7)*1.1,day); float cl=smoothstep(.52,.72,d.g*.5+b.r*.26+c.r*.24); col=mix(col,mix(hex(70.,86.,146.),vec3(1.,.80,.66),day),cl*.62); float e=pow(1.-clamp(dot(N,-v),0.,1.),3.); col+=mix(hex(54.,104.,230.),hex(255.,150.,96.),day)*e*.9; gl_FragColor=vec4(col,1.);`;

export function bigWheel(root,kit,item) {
  const scene=root.parent, u=shared(); u.uHaze.value=420; u.uNear.value=30; dome(root,SKY,u); scene.fog=null; for (const o of scene.children) if (o.isLight) o.intensity=0;
  const river=kit.group(root), space=kit.group(root), uni=()=>Object.fromEntries(['uN','uR','uS','uH','uA','uA2','uA3','uD','uOff','uK2','uK3','uR2','uR3','uRows','uPix','uFoot2','uPearl','uLit'].map(k=>[k,{ value:0 }])), v=uni(), w=uni(); for (const q of [v,w]) { q.uLed={ value:new THREE.Color().setRGB(1.0,.22,.46) }; q.uLit.value=1; }
  town(river,scene,u); wires(river,u,v,wheelRows()); const subs=wires(river,u,v,subRows()), arms=wires(river,u,v,armRows()), glass=pods(river,u,v), ring=halo(river,u,v); void ring;
  // De naaf en de voeten van het onderstel.
  const steel=new THREE.ShaderMaterial({ uniforms:u,vertexColors:true,vertexShader:'varying vec3 c, n, p; void main(){ c=color; vec4 o=modelMatrix*vec4(position,1.); p=o.xyz; n=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*o; }',fragmentShader:`${AIR} varying vec3 c, n, p; void main(){ vec3 N=normalize(n), v=normalize(p-cameraPosition); vec3 s=c*(dusk(vec3(N.x,.25+.6*max(N.y,0.),N.z))*1.3+vec3(1.,.55,.35)*max(0.,dot(N.xz,WEST))*.5+vec3(1.,.25,.5)*.05)+dusk(reflect(v,N))*(.04+.4*pow(1.-clamp(-dot(N,v),0.,1.),4.)); gl_FragColor=vec4(haze(s,p),1.);\n#include <colorspace_fragment>\n}` });
  const hub=new THREE.Mesh(bake((g,{ lathe })=>{ const m=lathe(g,'#dfe5f0',[[0,-1.30],[.20,-1.28],[.27,-1.20],[.27,-.78],[.23,-.74],[.23,-.70],[.46,-.68],[.46,-.56],[.25,-.52],[.25,.52],[.46,.56],[.46,.68],[.27,.72],[.24,.86],[.12,.92],[0,.93]],40); m.rotation.x=Math.PI/2; }),steel); river.add(hub);
  const foot=bake((g,{ lathe })=>lathe(g,'#c3c6cf',[[1.10,0],[1.10,.50],[1.02,.60],[.98,.60],[.96,.54],[.56,.54],[.50,.74],[.32,.90],[.0,.96]],32)), feet=[-1,1].map(()=>{ const m=new THREE.Mesh(foot,steel); river.add(m); return m; });

  /* Hoog boven alles: het rad om de aarde bij nacht. */
  const globe=earthBall(space,GLOBE,SUN,u.uTime), gm=globe.ball.material; gm.fragmentShader=gm.fragmentShader.slice(0,gm.fragmentShader.indexOf('void main(){'))+NIGHT+'\n#include <colorspace_fragment>\n}'; wires(space,u,w,farRows()); const beads=pods(space,u,w);
  const see=lens(scene,item,{ near:.3,far:12000,room:.95,after:(c,r)=>{ const h=c.view?.enabled?c.view.fullHeight*r.getPixelRatio():r.domElement.height; v.uPix.value=w.uPix.value=2*Math.tan(c.fov*Math.PI/360)/Math.max(1,h); } }), P=V();
  let n=0, first=true, out=null, spin=0; const s={ l:IDLE,idle:1 };
  return { width:14,height:14,dir:[.5,.1,1],look:[0,6,0],
    set(q) { n=q; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=n?Math.log10(Math.max(1,n)):IDLE, k=glide(dt,4.4); s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0008) s.l=lg; s.idle+=((n?0:1)-s.idle)*glide(dt,4.5); if (s.idle<.004) s.idle=0; if (s.idle>.996) s.idle=1;
      const l=s.l, c=l===lg&&n?n:10**l, orbit=l>ORBIT; u.uTime.value=t; see.used=0; if (orbit!==out) { out=orbit; river.visible=!orbit; space.visible=orbit; u.uSpace.value=orbit?1:0; u.uBall.value=orbit?1:6000; u.uFoot.value=orbit?1e6:324; }
      if (!orbit) {
        const p=plan(c), alone=smooth(1.9,1,c)*(1-s.idle); spin+=dt*.055*(1-alone); if (alone>0) spin-=spin*glide(dt,3)*alone; if (spin>tau) spin-=tau;
        const A=mix(spin,.46*Math.sin(t*.85+.75),alone); Object.assign(P,{}); for (const [key,x] of Object.entries({ uN:c,uR:p.R,uS:p.S,uH:p.H,uA:A-Math.PI/c,uA2:A*-2.2,uA3:A*5,uD:p.w*(1-s.idle),uOff:p.off,uK2:p.k2,uK3:p.k3,uR2:p.R2,uR3:p.R3,uFoot2:1.9+.12*p.H,uPearl:.75*smooth(1.7,2.45,l) })) v[key].value=x;
        glass.geometry.instanceCount=s.idle<1?Math.ceil(c-1e-6):0; arms.visible=s.idle<1&&c<=700; arms.geometry.instanceCount=4*Math.min(700,Math.ceil(c-1e-6)); subs.visible=p.k2>0;
        hub.position.set(0,p.H,0); hub.scale.setScalar(p.S); feet.forEach((m,i)=>{ m.position.set((i?1:-1)*.40*p.H,0,-v.uFoot2.value); m.scale.setScalar(.45+.55*p.S); });
        const high=smooth(2.2,4.2,l); see.turn=mix(.52,.36,high)+.02*Math.sin(t*.11); see.tilt=mix(.045,.17,high); see.near=.3; see.far=14000; u.uHigh.value=.5*high; u.uHaze.value=420+p.R*22; u.uNear.value=30+p.R*2.4;
        for (let i=0; i<12; i++) { const a=i/12*tau, r=mix(p.out,p.R*1.04,s.idle); see.put(Math.sin(a)*r,p.H-Math.cos(a)*r,0); } see.put(0,p.H+mix(p.out*1.04,p.R*1.10,s.idle),0); see.put(0,-.30*p.H*(1-.5*high),0);
      } else {
        const q=smooth(ORBIT,9,l), rows=mix(1,7,(l-ORBIT)/(9-ORBIT)), R=GLOBE*1.20, D=tau*R/PER/1.30; spin+=dt*.02; for (const [key,x] of Object.entries({ uN:1e6,uR:R,uS:1.6,uH:0,uA:spin,uD:D,uOff:D*.62,uRows:rows,uPearl:.75 })) w[key].value=x; beads.geometry.instanceCount=Math.ceil(rows-1e-6)*PER;
        space.rotation.set(-1.12+.05*q,.30,0); space.updateMatrixWorld(); globe.sync(); see.turn=.02*Math.sin(t*.1); see.tilt=.08; see.near=1; see.far=1200; const far=R*(1+.062*(rows-1))+D*1.2; for (let i=0; i<16; i++) { const a=i/16*tau; P.set(Math.sin(a)*far,-Math.cos(a)*far,0).applyMatrix4(space.matrixWorld); see.put(P.x,P.y,P.z); } for (const y of [-1,1]) see.put(0,y*GLOBE*1.05,0);
      }
    }};
}
