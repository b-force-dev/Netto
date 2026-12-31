/* Een woestijnstad aan de Golf in het blauwe uur. Eén eenheid is tien meter; de toren staat op de oorsprong en kijkt over het meer naar +z.
   Wordt de toren breder, dan schuift de hele stad mee naar buiten (uPush), zodat er niets door elkaar staat. */
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { HEX, grit } from './optics.js';
import { smooth } from './diorama.js';
import { tau } from './kit.js';
import { PLANTS, trunk } from './hawaii.js';

export const shared=()=>({ uTime:{ value:0 },uPush:{ value:0 },uHaze:{ value:300 },uNear:{ value:20 },uHigh:{ value:0 },uSpace:{ value:0 },uBall:{ value:6000 },uFoot:{ value:324 },uZoom:{ value:6 },uYard:{ value:0 },uGrit:{ value:grit() } });
export const LAKE=[1,21,21,12.5]; // midden x en z, en de halve maten
export const AIR=`uniform float uTime, uHaze, uNear, uHigh; uniform sampler2D uGrit; ${HEX}
  const vec2 WEST=vec2(-.80,-.60);
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  vec3 dusk(vec3 d){ float h=max(d.y,0.), s=pow(clamp(dot(normalize(d.xz+1e-5),WEST)*.5+.5,0.,1.),5.); vec3 c=mix(mix(hex(150.,124.,186.),hex(255.,158.,88.),s),mix(hex(98.,102.,188.),hex(224.,126.,132.),s),smoothstep(.0,.085,h));
    c=mix(c,mix(hex(52.,82.,176.),hex(112.,100.,184.),s),smoothstep(.06,.20,h)); c=mix(c,hex(24.,56.,150.),smoothstep(.16,.42,h)); return mix(c,hex(9.,24.,88.),smoothstep(.36,.95,h)); }
  vec3 haze(vec3 c, vec3 p){ vec3 d=p-cameraPosition; float t=length(d); d/=t; float fog=1.-exp(-max(0.,t-uNear)/uHaze); return mix(c,dusk(vec3(d.x,max(d.y,.004),d.z))*mix(.74,1.,smoothstep(.55,1.,fog)),fog); }
  // Verlichte ramen: worden de vakjes te klein om te zien, dan gaan ze samen tot grotere. Zo blijft een gevel ver weg ook fonkelen.
  vec4 panes(vec2 c, float seed, float fill){ vec2 w=fwidth(c); float lod=max(0.,log2(max(w.x,w.y)*2.3+1e-4)), k=fract(lod); vec4 L=vec4(0.);
    for (int i=0; i<2; i++) { float s=exp2(floor(lod)+float(i)); vec2 q=c/s, id=floor(q), f=q-id, a=w/s*.7+.02, m=smoothstep(vec2(.14)-a,vec2(.14)+a,f)*smoothstep(vec2(.86)+a,vec2(.86)-a,f); float r=h21(id+seed), b=h21(id*1.7+seed+4.), on=smoothstep(1.-fill-.03,1.-fill+.03,r); vec3 warm=mix(mix(vec3(1.,.52,.18),vec3(1.,.82,.50),b),vec3(.74,.88,1.),step(.88,b)); L+=vec4(warm*(.35+1.5*b*b)*on,1.)*m.x*m.y*(i==0?1.-k:k); }
    return L; }\n`;
export const PUSH='uniform float uPush; vec2 pushed(vec2 p){ float r=length(p); return p*(1.+uPush/max(r,.001)); }\n';
export const paint=(u,vertexShader,fragmentShader,more={})=>new THREE.ShaderMaterial({ uniforms:{ ...u,...more.uniforms },vertexShader,fragmentShader:`${AIR}
${fragmentShader}`.replace(/\}\s*$/,'\n#include <colorspace_fragment>\n}'),...Object.fromEntries(Object.entries(more).filter(([k])=>k!=='uniforms')) });

/* ---------- lucht ---------- : overdag-blauw uur, en van heel hoog de aarde bij nacht */
export const SKY=`uniform float uSpace, uBall, uFoot, uZoom; ${AIR}
  vec3 heaven(vec3 d){
    vec3 sp=d*34., id=floor(sp); float b=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453), e=fract(b*91.7), star=smoothstep(.085,.0,length(fract(sp)-.3-.4*vec3(e,fract(e*37.),fract(e*71.)))/(.5+b*b))*step(.55,b)*(.75+.25*sin(uTime*1.4+b*60.));
    vec3 sky; if (uSpace<.5) { vec3 c=dusk(d); c=mix(c,hex(10.,14.,52.),uHigh*smoothstep(-.05,.35,d.y)); vec2 q=vec2(atan(d.x,-d.z)*.42,d.y*2.4); float w=texture2D(uGrit,q+uTime*.0005).r*.6+texture2D(uGrit,q*vec2(2.1,3.2)+.3).g*.4; float s=clamp(dot(normalize(d.xz+1e-5),WEST)*.5+.5,0.,1.);
      c=mix(c,mix(hex(120.,104.,176.),hex(255.,150.,120.),s*s),smoothstep(.47,.70,w)*smoothstep(.015,.07,d.y)*smoothstep(.42,.12,d.y)*.50); sky=c+vec3(.8,.85,1.)*star*smoothstep(.22,.6,d.y)*(.35+uHigh)*.8; }
    else { sky=hex(5.,6.,24.)+vec3(1.,.95,.9)*star; vec3 eye=vec3(cameraPosition.x,cameraPosition.y+uFoot+uBall,cameraPosition.z)/uBall; float k=-dot(eye,d), miss=sqrt(max(0.,dot(eye,eye)-k*k)); vec2 way=normalize(d.xz+1e-5); float west=pow(clamp(dot(way,WEST)*.5+.5,0.,1.),5.);
    if (k>0.) { float off=max(miss-1.,0.)/max(.10,min(length(eye)-1.,.9)); sky+=mix(hex(66.,120.,236.),hex(255.,140.,74.),west*.85)*exp(-off*9.)*.95; sky+=hex(90.,130.,255.)*exp(-off*2.6)*.20;
      if (miss<1.) { vec3 n=eye+d*(k-sqrt(1.-miss*miss)); vec2 flat2=n.xz*2./(1.02+n.y)*uZoom, p=flat2+.137;
        vec4 A=texture2D(uGrit,p*.24), B=texture2D(uGrit,p*.95+.4), C=texture2D(uGrit,p*.55+vec2(uTime*.00025,.6)+(A.rg-.5)*.16), D=texture2D(uGrit,p*3.4+(B.rg-.5)*.1); float near=length(flat2);
        float land=smoothstep(.47,.51,A.r*.70+B.g*.30+.10*exp(-near*4.)), town=smoothstep(.52,.74,B.r*.6+D.g*.4)*land, web=pow(1.-abs(D.r*2.-1.),9.)+.6*pow(1.-abs(texture2D(uGrit,p*7.).g*2.-1.),12.);
        float spark=smoothstep(.50,.74,texture2D(uGrit,p*23.).a*.6+texture2D(uGrit,p*9.+.4).a*.4), city=smoothstep(.50,.66,B.r*.62+A.g*.38), road=pow(1.-abs(D.r*2.-1.),16.)*smoothstep(.42,.56,B.r);
        vec3 e2=mix(hex(12.,34.,92.),hex(34.,42.,74.),land)*(.8+.5*D.r); e2+=vec3(1.,.66,.32)*land*(city*(.07+2.1*spark*spark)+road*.42*(.35+spark)); e2+=vec3(1.,.70,.38)*(exp(-near*11.)*(.5+1.6*spark)); float cloud=smoothstep(.55,.76,C.g*.62+D.r*.38); e2=mix(e2,hex(84.,104.,168.)*(.7+.6*D.g),cloud*.72*(1.-exp(-near*9.)));
        float edge=pow(1.-clamp(dot(n,-d),0.,1.),4.2); e2+=mix(hex(60.,116.,236.),hex(255.,138.,80.),west)*edge*1.05; sky=mix(sky,e2,smoothstep(0.,.006,1.-miss)); } } }
    return sky; }\n`;

/* ---------- huizen en torens ---------- */
const SKIN=u=>paint(u,`${PUSH} attribute vec3 at, size; attribute vec4 kind; varying vec2 q; varying vec3 n, p, s; varying vec4 k; varying vec2 edge; varying float face;
    void main(){ float a=kind.x*.9, c=cos(a), d=sin(a); vec3 o=position*size; o.xz=mat2(c,-d,d,c)*o.xz; n=normal; n.xz=mat2(c,-d,d,c)*n.xz; p=vec3(pushed(at.xz)+o.xz,at.y+o.y).xzy; float round=step(.5,fract(kind.w)), side=abs(normal.x)>abs(normal.z)?position.z*size.z:position.x*size.x; if (round>.5) side=atan(position.x,position.z)*size.x*.5;
      face=round>.5?0.:normal.x*3.+normal.z*5.; q=vec2(side/.34,o.y/.36); s=vec3(size.x,size.y,at.y); k=kind; edge=(.5-abs(position.xz))*size.xz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  `varying vec2 q; varying vec3 n, p, s; varying vec4 k; varying vec2 edge; varying float face;
    void main(){ vec3 N=normalize(n), v=normalize(p-cameraPosition); float seed=k.x*91.7, r=fract(seed*3.1); vec3 stone=mix(mix(hex(196.,164.,138.),hex(224.,206.,190.),r),hex(92.,118.,160.),step(.62,k.z)), up=dusk(vec3(N.x,.42,N.z)), c;
      if (N.y>.5) { float e=min(edge.x,edge.y); c=stone*(dusk(vec3(0.,1.,0.))*1.6+.03)+vec3(1.,.6,.3)*.10*smoothstep(.10,.0,e)+stone*.05; }
      else { vec3 mirror=dusk(reflect(v,N)); float glass=step(.62,k.z); c=stone*up*mix(.42,.20,glass)+mirror*mix(.05,.38,glass); vec4 L=panes(q*vec2(r<.3?1.7:r<.7?1.:.62,1.),seed+floor(face+.5),k.y); c*=mix(1.,.86+.28*smoothstep(.0,.5,abs(fract(q.x*.5)-.5)),1.-smoothstep(.2,.9,fwidth(q.x))); c*=1.-.35*L.a*(1.-glass); c+=L.rgb*.95; c+=stone*vec3(1.,.56,.24)*.55*exp(-(p.y)/.55); // straatlicht onderaan
        float crown=floor(k.w); c+=mix(vec3(1.,.74,.42),vec3(.55,.80,1.),step(.5,fract(seed*5.3)))*crown*(.06+.85*exp(-(s.y+s.z-p.y)*2.2)); }
      gl_FragColor=vec4(haze(c,p),1.); }`);
const lakeAt=(x,z,grow=0)=>Math.hypot((x-LAKE[0])/(LAKE[2]+grow),(z-LAKE[1])/(LAKE[3]+grow));
function plan() {
  const list=[], round=[], lamps=[], add=(x,z,w,h,d,seed,lit,tone,crown,y=0,r=0)=>(r?round:list).push([x,y,z,w,h,d,seed,lit,tone,crown+(r?.6:0)]);
  const tower=(x,z,h,i)=>{ const w=1.7+1.5*rnd(i+2), d=1.7+1.3*rnd(i+3), seed=rnd(i*7+1), lit=.20+.32*rnd(i+5), tone=rnd(i+6), crown=rnd(i+8)<.4?1:0, r=rnd(i+9)<.26; if (rnd(i+4)<.45&&h>7) { const a=h*(.55+.25*rnd(i+11)); add(x,z,w,a,d,seed,lit,tone,0,0,r); add(x,z,w*.74,h-a,d*.74,seed,lit,tone,crown,a,r); } else add(x,z,w,h,d,seed,lit,tone,crown,0,r); add(x,z,w*1.7,.7+.5*rnd(i),d*1.7,seed,.4,.2,0); if (h>13) lamps.push(x,h+.12,z); };
  // Het park en de lijn van de camera naar de toren blijven vrij.
  const free=(x,z)=>Math.hypot(x,z)>10.5&&lakeAt(x,z,3)>1&&!(z>0&&Math.abs(x)<17+z*.45);
  const spots=[]; for (let i=0; i<900&&spots.length<150; i++) { const a=rnd(i*3+1)*tau, r=13+58*rnd(i*5+2)**1.25, x=Math.sin(a)*r*1.35, z=Math.cos(a)*r-7; if (!free(x,z)||spots.some(([u,v])=>Math.hypot(u-x,v-z)<4.6)) continue; spots.push([x,z]); tower(x,z,(z>8?1.2:1)*(3+5*rnd(i*7)+13*rnd(i*9)**2.2)*(1-.35*r/75),i); }
  // Langs de snelweg een dubbele rij, en verder weg nog een tweede hart aan het water.
  for (let i=0; i<96; i++) { const x=-190+i*4+1.6*rnd(i), s=i%2?1:-1, z=-52+x*.10+s*(4.2+1.5*rnd(i+3)); tower(x,z,5+16*rnd(i*3)**1.4,i+500); }
  for (let i=0; i<70; i++) tower(-150+38*(rnd(i*3+400)-.5)*2,-150+26*(rnd(i*5+400)-.5)*2,7+19*rnd(i*7+400)**1.3,i+900);
  for (let i=0; i<5200&&list.length<3000; i++) { const a=rnd(i*3+5)*tau, r=16+300*rnd(i*5+7)**1.35, x=Math.sin(a)*r*1.3, z=Math.cos(a)*r; if (!free(x,z)||x<-215-20*Math.sin(z*.02)||Math.abs(z+52-x*.10)<3) continue; const far=r>120?1.8:1; add(x,z,(1+1.5*rnd(i))*far,(.35+.8*rnd(i+1)**1.5+(rnd(i+2)>.95?2.6:0)),(1+1.5*rnd(i+4))*far,rnd(i*11),.28+.3*rnd(i+6),.55*rnd(i+8),0); }
  return { list,round,lamps };
}
const instanced=(shape,rows)=>{ const g=new THREE.InstancedBufferGeometry().copy(shape); g.instanceCount=rows.length; for (const [name,from,n] of [['at',0,3],['size',3,3],['kind',6,4]]) { const a=new Float32Array(rows.length*n); rows.forEach((r,i)=>{ for (let k=0; k<n; k++) a[i*n+k]=r[from+k]; }); g.setAttribute(name,new THREE.InstancedBufferAttribute(a,n)); } return g; };

/* ---------- grond ---------- : plein, park, straten vol licht, snelweg, zee en woestijn in één vlak */
const GROUND=u=>paint(u,`${PUSH} varying vec3 p; varying vec2 q; void main(){ q=position.xz; p=vec3(pushed(q),0.).xzy; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  `varying vec3 p; varying vec2 q; uniform float uYard;
    #define WET(q) smoothstep(.635,.655,texture2D(uGrit,(q)*.16+.2).r*.8+texture2D(uGrit,(q)*.7).g*.2)*smoothstep(5.2,4.6,length(q))
    float cars(float along, float across, float seed, float way){ float at=along*.55-way*uTime*.35, id=floor(at), f=fract(at)-.5; return step(.42,h21(vec2(id,seed)))*exp(-f*f*60.)*exp(-across*across); }
    void main(){ float r=length(q), px=length(fwidth(q)); float wide=smoothstep(.4,6.,px); vec3 a=mix(texture2D(uGrit,q*.021).rgb,texture2D(uGrit,q*.0017+.3).rgb,wide), b=texture2D(uGrit,q*.17).rgb, up=dusk(vec3(0.,1.,.0))*1.9+dusk(vec3(WEST.x,.1,WEST.y))*.16; vec3 sand=mix(hex(150.,112.,92.),hex(206.,164.,128.),a.r)*(.75+.5*b.g); vec3 c=sand*up*vec3(.62,.66,.80);
      float town=smoothstep(330.,170.,r+60.*(a.g-.5)), lake=length((q-vec2(${LAKE[0].toFixed(1)},${LAKE[1].toFixed(1)}))/vec2(${LAKE[2].toFixed(1)},${LAKE[3].toFixed(1)}))+.05*(a.b-.5), park=smoothstep(1.9,1.5,lake)*smoothstep(7.,9.,r); c=mix(c,hex(62.,104.,84.)*(.5+.9*b.r)*up+vec3(1.,.62,.30)*.09*smoothstep(.55,.75,b.g),park*.85);
      { vec2 cg=q*mat2(.94,-.34,.34,.94)/6.2, id=floor(cg*2.), fl=fract(cg*7.)-.5; float kind=h21(id+3.), out2=(1.-park)*town*step(9.6,r)*(1.-smoothstep(.15,.6,px)); vec3 plot=mix(hex(58.,98.,74.)*(.6+.8*b.r),hex(150.,128.,116.)*(.7+.4*b.g),step(.62,kind)); c=mix(c,plot*up*.85,out2*.85); c+=vec3(1.,.62,.30)*exp(-dot(fl,fl)*26.)*step(.55,h21(floor(cg*7.)+9.))*out2*.55; }
      // Straten: een raster van lichtlijnen dat op afstand een gloed wordt.
      vec2 g=q*mat2(.94,-.34,.34,.94)/6.2, l=abs(fract(g)-.5), w=fwidth(g)*.8; float road=max(smoothstep(.045+w.x,.02,.5-l.x)/(1.+w.x*14.),smoothstep(.045+w.y,.02,.5-l.y)/(1.+w.y*14.)); 
      float close=1.-smoothstep(.06,.45,px), along=l.x>l.y?g.y:g.x, pool=exp(-pow((abs(fract(along*5.)-.5))*4.2,2.)), open=town*(1.-park)*step(9.5,r)*smoothstep(1.02,1.25,lake); c=mix(c,vec3(.020,.022,.045)+vec3(1.,.58,.26)*(.05+.42*pool),road*open*close*.9); c+=vec3(1.,.55,.22)*road*open*(1.-close)*.62; vec4 glow=panes(q*1.7,3.,.16); c+=glow.rgb*town*(1.-park)*step(11.,r)*.40*smoothstep(.18,.6,px); c+=vec3(1.,.52,.24)*town*(1.-park)*(.05+.10*a.g)*smoothstep(12.,30.,r);
      float hw=q.y+52.-q.x*.10; if (abs(hw)<2.4&&r<1200.) { c=mix(c,vec3(.03,.03,.06)+vec3(1.,.55,.25)*.10,smoothstep(2.4,2.2,abs(hw))); for (int i=0; i<6; i++) { float y=(float(i)-2.5)*.66, way=i<3?-1.:1.; c+=(way>0.?vec3(1.,.90,.72):vec3(1.,.13,.06))*(cars(q.x,(hw-y)*5.,float(i),way)*1.6+.20*exp(-pow((hw-y)*3.,2.))); } }
      // Plein: ringen van steen met lijnen van licht, en een oever met lampjes.
      if (r<9.6) { float ring=abs(fract(r*1.25)-.5), an=atan(q.x,q.y), petal=abs(fract(an*36./6.2832+.5*step(6.4,r))-.5); vec3 tile=mix(hex(176.,160.,156.),hex(226.,212.,200.),step(.5,fract(r*1.25))*.6+.4*b.r)*(1.-.30*smoothstep(.485,.5,petal)); c=mix(c,tile*(up*.85+vec3(1.,.62,.32)*.34*exp(-r*.24))+vec3(1.,.72,.40)*smoothstep(.022+px,.0,abs(r-9.1))*.9+vec3(1.,.72,.40)*smoothstep(.02+px,.0,abs(r-6.4))*.6,smoothstep(9.6,9.4,r)); }
      c+=vec3(1.,.66,.34)*smoothstep(.030,.0,abs(lake-1.045))*(.35+.65*step(.5,fract(atan(q.x,q.y-21.)*40.)))*.9; c+=vec3(1.,.55,.25)*exp(-abs(lake-1.05)*9.)*.10;
      if (lake<1.) c=mix(c,mix(hex(12.,52.,92.),dusk(vec3(0.,.12,-1.)),.45),smoothstep(1.,.985,lake));
      if (uYard>.5&&r<5.5) { float tr=abs(fract(q.x*.9+.5*sin(q.y*.8)+.3*q.y)-.5), wet=WET(q); vec3 dirt=mix(hex(116.,82.,64.),hex(176.,134.,104.),b.r*.7+b.g*.3)*(.8+.4*texture2D(uGrit,q*.9).g)*(1.-.22*smoothstep(.07,.03,abs(tr-.2))*smoothstep(.35,.6,a.g+.2*b.r)); float pool=0.; vec2 L[4]; L[0]=vec2(-3.4,.2); L[1]=vec2(2.9,2.3); L[2]=vec2(.2,-3.5); L[3]=vec2(-1.0,3.5); for (int i=0; i<4; i++) pool+=exp(-dot(q-L[i],q-L[i])*.62); vec3 g2=dirt*(up*.80+vec3(1.,.74,.42)*pool*.95); g2=mix(g2,dusk(normalize(vec3(p.x-cameraPosition.x,1.2,p.z-cameraPosition.z)))*.9+vec3(1.,.74,.42)*pool*.35,wet*.35)*(1.-.35*wet); c=mix(c,g2,smoothstep(5.45,5.3,r)); }
      float sea=smoothstep(-218.,-222.,q.x+20.*sin(q.y*.02)*smoothstep(900.,300.,r)+(texture2D(uGrit,vec2(q.y*.00009+.2,.37)).r-.5)*2600.*smoothstep(350.,4000.,r)); if (sea>0.) { vec3 v=normalize(p-cameraPosition); c=mix(c,dusk(vec3(v.x,.06+.10*mix(a.r,.5,wide),v.z))*mix(.55+.35*b.g,.68,wide)*vec3(.72,.80,1.),sea); }
      c*=1.-.35*smoothstep(260.,420.,r);  gl_FragColor=vec4(haze(c,p),1.); }`);

/* ---------- het meer ---------- : een echte spiegeling, met rimpels en fonteinen die dansen */
export function lake(parent,scene,u) {
  const target=new THREE.WebGLRenderTarget(512,512,{ type:THREE.HalfFloatType }), eye=new THREE.PerspectiveCamera(), place=new THREE.Matrix4();
  const m=new THREE.Mesh(new THREE.PlaneGeometry(50,47,40,40).rotateX(-Math.PI/2).translate(1,0,13.4),paint(u,`${PUSH} uniform mat4 place; varying vec3 p; varying vec2 q; varying vec4 g; void main(){ q=position.xz; p=vec3(pushed(q),.006).xzy; g=place*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    `#define WET(q) smoothstep(.635,.655,texture2D(uGrit,(q)*.16+.2).r*.8+texture2D(uGrit,(q)*.7).g*.2)*smoothstep(5.2,4.6,length(q))
    varying vec3 p; varying vec2 q; varying vec4 g; uniform sampler2D glass; uniform float uYard; void main(){ float e=length((q-vec2(${LAKE[0].toFixed(1)},${LAKE[1].toFixed(1)}))/vec2(${LAKE[2].toFixed(1)},${LAKE[3].toFixed(1)}))+.05*(texture2D(uGrit,q*.021).b-.5); float R=length(q); if (e>1.&&R>9.0) discard; vec3 v=p-cameraPosition; float t=length(v); v/=t; if (e>1.) { vec2 w=(texture2D(uGrit,q*vec2(.5,.9)).rg-.5)*.010; vec3 r=texture2D(glass,clamp(g.xy/g.w+w,.003,.997)).rgb; float ring=step(.5,fract(R*1.25)); gl_FragColor=vec4(r,(.16+.62*pow(1.-clamp(-v.y,0.,1.),3.))*(.62+.38*ring)*smoothstep(9.,8.8,R)); if (uYard>.5&&R<5.5) gl_FragColor.a=.52*WET(q); } else { vec2 n=(texture2D(uGrit,p.xz*vec2(.11,.24)+uTime*vec2(.008,.012)).rg-.5)*.8+(texture2D(uGrit,p.xz*vec2(.42,.9)-uTime*vec2(.014,.02)).rg-.5)*.5; float near=1./(1.+t*.02);
      vec2 uv=g.xy/g.w+n*vec2(.022,.075)*near; vec3 r=texture2D(glass,clamp(uv,.003,.997)).rgb; float F=.42+.58*pow(1.-clamp(-v.y,0.,1.),2.); vec3 c=mix(hex(10.,62.,96.)*(.8+.5*n.x),r,F); c+=hex(30.,150.,170.)*.18*smoothstep(.86,1.,e)+vec3(1.,.62,.3)*.25*smoothstep(.96,1.,e); gl_FragColor=vec4(haze(c,p),1.); } }`,{ transparent:true,uniforms:{ glass:{ value:target.texture },place:{ value:place } } })); m.renderOrder=1;
  m.frustumCulled=false; const pos=V(), look=V(), rot=new THREE.Matrix4(), size=new THREE.Vector2(); let busy=false;
  m.onBeforeRender=(r,s,cam)=>{ if (busy) return; busy=true; r.getDrawingBufferSize(size); const f=Math.min(1,640/Math.max(size.x,size.y)); target.setSize(Math.max(8,Math.round(size.x*f)),Math.max(8,Math.round(size.y*f)));
    rot.extractRotation(cam.matrixWorld); pos.setFromMatrixPosition(cam.matrixWorld); look.set(0,0,-1).applyMatrix4(rot).add(pos); eye.position.set(pos.x,.06-pos.y,pos.z); eye.up.set(0,1,0).applyMatrix4(rot); eye.up.y*=-1; eye.up.negate(); eye.lookAt(look.x,.06-look.y,look.z); eye.updateMatrixWorld(); eye.matrixWorldInverse.copy(eye.matrixWorld).invert(); eye.projectionMatrix.copy(cam.projectionMatrix); eye.projectionMatrixInverse.copy(cam.projectionMatrixInverse); place.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    // Vooraf instellen (passend kader) mag bij de spiegeling niet nog eens; de grond ligt onder water en doet niet mee.
    const old=r.getRenderTarget(), before=scene.onBeforeRender, away=m.userData.away.filter(o=>o.visible); scene.onBeforeRender=()=>{}; m.visible=false; for (const o of away) o.visible=false; const auto=r.shadowMap.autoUpdate, vp=new THREE.Vector4(), sc=new THREE.Vector4(), on=r.getScissorTest(); r.getViewport(vp); r.getScissor(sc); r.shadowMap.autoUpdate=false; r.setRenderTarget(target); r.setScissorTest(false); r.clear(); r.render(scene,eye); r.setRenderTarget(old); r.setViewport(vp); r.setScissor(sc); r.setScissorTest(on); r.shadowMap.autoUpdate=auto; for (const o of away) o.visible=true; m.visible=true; scene.onBeforeRender=before; busy=false; };
  m.userData.away=[]; parent.add(m);
  // Fonteinen: twee bogen links en rechts, het midden blijft open.
  const jets=[]; for (const s of [-1,1]) for (let i=0; i<26; i++) { const q=i/25; jets.push([LAKE[0]+s*(6.5+9.5*q),LAKE[1]-5.2+4.4*Math.sin(q*Math.PI)*(1)+3*q,s*q,1.6+1.5*Math.sin(q*Math.PI)]); } for (let i=0; i<18; i++) { const a=i/18*tau; for (const s of [-1,1]) jets.push([LAKE[0]+s*11.5+Math.sin(a)*1.7,LAKE[1]+2.2+Math.cos(a)*1.3,i/18+s,1.1]); }
  const pos2=[], at=[], idx=[]; jets.forEach(([x,z,k,h],i)=>{ for (const a of [-1,1]) for (let b=0; b<=6; b++) { pos2.push(a,b/6,0); at.push(x,z,k,h); } const p=i*14; for (let b=0; b<6; b++) idx.push(p+b,p+7+b,p+b+1,p+b+1,p+7+b,p+8+b); }); const jg=new THREE.BufferGeometry(); jg.setAttribute('position',new THREE.Float32BufferAttribute(pos2,3)); jg.setAttribute('at',new THREE.Float32BufferAttribute(at,4)); jg.setIndex(idx);
  const spray=new THREE.Mesh(jg,paint(u,`${PUSH} attribute vec4 at; varying vec2 q; varying vec3 p; varying float k; uniform float uTime; void main(){ q=vec2(position.x,position.y); k=at.z; float beat=.62+.38*sin(uTime*.9+at.z*5.)*sin(uTime*.37+at.z*2.); float h=at.w*beat; vec2 c=pushed(at.xy); vec3 side=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); p=vec3(c.x,q.y*h,c.y)+side*position.x*(.05+.22*q.y*q.y); p.x+=.25*q.y*q.y*sin(at.z*3.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    `varying vec2 q; varying vec3 p; varying float k; void main(){ float n=texture2D(uGrit,vec2(q.x*.12+k*3.,q.y*.5-uTime*.32)).g, a=(1.-smoothstep(.15,1.,abs(q.x)+.6*(n-.4)))*smoothstep(1.,.62,q.y+.25*(n-.5))*(.95-.45*q.y); gl_FragColor=vec4(mix(vec3(1.,.80,.50),vec3(.86,.94,1.),smoothstep(.0,.7,q.y))*1.05,a*.80); }`,{ transparent:true,depthWrite:false,side:2 })); spray.frustumCulled=false; spray.renderOrder=3; parent.add(spray);
  return { water:m,spray };
}

/* ---------- wolken ---------- : zachte pluimen die nooit door de toren snijden, alleen ervoor of erachter */
export function clouds(parent,u) {
  const rows=[]; for (let i=0; i<104; i++) { const near=i<14, a=rnd(i*3+1)*tau, r=near?0:80+620*rnd(i*5+2)**.8, s=near?26+22*rnd(i*7):40+70*rnd(i*7), z=near?(i%2?1:-1)*(17+16*rnd(i*9)):Math.cos(a)*r, x=near?(rnd(i*11)*2-1)*58:Math.sin(a)*r*1.3; rows.push([x,(i%5===4?300:142)+34*(rnd(i*13)-.5),z,s,rnd(i*17)]); }
  const g=new THREE.InstancedBufferGeometry(), base=new THREE.PlaneGeometry(1,1); g.index=base.index; g.attributes.position=base.attributes.position; g.attributes.uv=base.attributes.uv; g.instanceCount=rows.length; g.setAttribute('at',new THREE.InstancedBufferAttribute(new Float32Array(rows.flat().filter((_,i)=>i%5!==4)),4)); g.setAttribute('seed',new THREE.InstancedBufferAttribute(new Float32Array(rows.map(r=>r[4])),1));
  const show={ value:1 }, m=new THREE.Mesh(g,paint(u,`${PUSH} attribute vec4 at; attribute float seed; varying vec2 q; varying float k; varying vec3 p; uniform float uTime; void main(){ q=uv*2.-1.; k=seed; vec3 side=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); vec2 c=pushed(at.xz); p=vec3(c.x+2.5*sin(uTime*.05+seed*9.),at.y,c.y)+side*position.x*at.w*1.9+vec3(0.,position.y*at.w*.62,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    `varying vec2 q; varying float k; varying vec3 p; uniform float show; void main(){ vec2 w=vec2(q.x*.22+k*7.,q.y*.13+k*3.); float n=texture2D(uGrit,w).r*.55+texture2D(uGrit,w*2.6+.3).g*.32+texture2D(uGrit,w*6.).r*.13, e=length(vec2(q.x,q.y*1.12+.12)), a=smoothstep(.10,.42,n-.42+(1.-e)*.62)*smoothstep(1.,.72,e); vec3 v=normalize(p-cameraPosition); float s=pow(clamp(dot(normalize(v.xz),WEST)*.5+.5,0.,1.),4.); vec3 top=mix(hex(136.,138.,206.),hex(255.,186.,164.),s), low=mix(hex(66.,68.,136.),hex(186.,104.,122.),s); vec3 c=mix(low,top,smoothstep(-.45,.55,q.y+1.4*(n-.5)))+vec3(1.,.55,.25)*.10*smoothstep(.1,-.6,q.y); gl_FragColor=vec4(haze(c,p),a*show*.92); }`,{ transparent:true,depthWrite:false,uniforms:{ show } })); m.frustumCulled=false; m.renderOrder=6; parent.add(m); return { mesh:m,show };
}

let made;
export function gulf(parent,scene,u) {
  made??={ ...plan(),box:(()=>{ const g=new THREE.BoxGeometry(1,1,1).translate(0,.5,0), i=[...g.index.array]; i.splice(18,6); g.setIndex(i); return g; })(),drum:new THREE.CylinderGeometry(.5,.5,1,22,1).translate(0,.5,0),stem:trunk(),crown:PLANTS.palm() };
  const all=new THREE.Group(); parent.add(all); const still=m=>{ m.frustumCulled=false; all.add(m); return m; }, skin=SKIN(u);
  const ground=still(new THREE.Mesh((()=>{ const g=new THREE.RingGeometry(.2,24000,96,70), P=g.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), r=Math.hypot(x,y), k=(.2+24000*(r/24000)**4.4)/r; P.setXY(i,x*k,y*k); } return g.rotateX(-Math.PI/2); })(),GROUND(u))); ground.renderOrder=-2;
  const blocks=still(new THREE.Mesh(instanced(made.box,made.list),skin)), drums=still(new THREE.Mesh(instanced(made.drum,made.round),skin));
  const lp=new THREE.BufferGeometry(); lp.setAttribute('position',new THREE.Float32BufferAttribute(made.lamps,3)); const beacons=still(new THREE.Points(lp,paint(u,`${PUSH} varying float D; void main(){ vec2 c=pushed(position.xz); vec4 m=viewMatrix*vec4(c.x,position.y,c.y,1.); D=-m.z; gl_PointSize=clamp(260./D,2.,9.); gl_Position=projectionMatrix*m; }`,'varying float D; void main(){ float k=max(0.,1.-length(gl_PointCoord-.5)*2.); gl_FragColor=vec4(vec3(1.,.10,.05)*k*k*(.8+.5*sin(uTime*2.)),1.); }',{ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending }))); beacons.renderOrder=4;
  // Palmen langs het plein en de oever, van onderen verlicht.
  const trees=[]; for (let i=0; i<30; i++) { const a=.42+(i/29)*(tau-.84), r=8.1+.6*(i%2); trees.push([Math.sin(a)*r,Math.cos(a)*r,i]); } for (let i=0; i<34; i++) { const a=i/34*tau, x=LAKE[0]+Math.sin(a)*(LAKE[2]+2), z=LAKE[1]+Math.cos(a)*(LAKE[3]+1.8); if (Math.hypot(x,z)>10&&z<30) trees.push([x,z,i+40]); }
  const leaf=new THREE.ShaderMaterial({ uniforms:u,side:2,vertexColors:true,vertexShader:`${PUSH} varying vec3 c, p; varying float up; void main(){ c=color; vec3 o=position; mat4 m=instanceMatrix; vec2 at=pushed(m[3].xz); vec3 w=mat3(m)*o; p=vec3(at.x,m[3].y,at.y)+w; up=p.y; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,fragmentShader:`${AIR} varying vec3 c, p; varying float up; void main(){ vec3 k=c*(dusk(vec3(0.,.9,0.))*2.4+dusk(vec3(WEST.x,.15,WEST.y))*.25+vec3(1.,.62,.28)*(.9*exp(-up*1.9)+.16)); gl_FragColor=vec4(haze(k,p),1.);\n#include <colorspace_fragment>\n}` }), o=new THREE.Object3D(), palms=[];
  for (const [g,top] of [[made.stem,0],[made.crown,1]]) { const m=still(new THREE.InstancedMesh(g,leaf,trees.length)); trees.forEach(([x,z,i],k)=>{ const s=.135+.045*rnd(i*3), a=i*2.4; o.position.set(x+(top?.9*s*Math.cos(a):0),top?5.95*s:0,z-(top?.9*s*Math.sin(a):0)); o.rotation.set(0,a,0); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(k,o.matrix); }); palms.push(m); }
  const pond=lake(all,scene,u), sky=clouds(all,u); pond.water.userData.away.push(ground,pond.water,sky.mesh); return { all,ground,palms,pond,sky,beacons };
}
