// Een vliegende vis boven de oceaan. Hoe langer de vlucht, hoe hoger en verder hij komt: net los van het water, langs een zeilboot,
// over eilanden, door de wolken en tenslotte de ruimte in. Zijn spoor van druppels loopt altijd terug naar de plons waar hij begon.
// Leeg: een portret tegen de lucht, zonder spoor en zonder water dichtbij.
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { bake } from '../craft.js';
import { matte } from '../studio.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { hull, surface, paint, mix } from './contour.js';
import { ruis, RUIS } from '../ruis.js';

// De stralen waaieren uit vanaf één gewricht. De onderste staartlob steekt het verst uit.
function fin(kit,parent,outline,base,number,shade) {
  const edge=new THREE.CatmullRomCurve3(outline.map(p=>new THREE.Vector3(...p)));
  const g=surface(number*6,16,(u,v)=>{
    const tip=edge.getPoint(u),a=Math.cos(u*number*Math.PI*2);
    const p=new THREE.Vector3(...base).lerp(tip,v*(.985+.015*a));
    p.y+=Math.sin(Math.PI*v)*(.096+.015*a);
    return p.toArray();
  },(u,v)=>{
    const rib=Math.cos(u*number*2*Math.PI);
    const c=mix(shade,'#51d6da',.17+.54*v-.12*rib);
    return mix(c,'#f8da91',v>.94?.92:rib>.8?.55:0);
  });
  kit.mesh(parent,g,paint({roughness:.36}));
}

/* ---------- lucht, wolken, zee en eilanden ---------- : één koepel. De vis hangt in het nulpunt, de zee ligt `alt` lager.
   De aarde is rond, dus van heel hoog zakt de horizon weg en wordt hij krom. Een vis is vier eenheden lang, een wolk hangt op 9000. */
const ROUND=1e9, CLOUD=9000;
const AIR=`${RUIS} uniform float alt, time, space; uniform vec2 spot;
  vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
  const vec3 SUN=vec3(.452,.603,-.657);
  vec3 sky(vec3 d,float e){
    float h=max(e,0.); vec3 c=mix(hex(214.,238.,244.),hex(132.,202.,236.),smoothstep(.0,.13,h)); c=mix(c,hex(58.,146.,218.),smoothstep(.08,.42,h)); c=mix(c,hex(24.,92.,180.),smoothstep(.36,1.,h));
    vec3 dark=mix(hex(96.,176.,240.),hex(10.,30.,84.),smoothstep(.0,.07,h)); dark=mix(dark,hex(3.,6.,22.),smoothstep(.05,.24,h));
    vec2 g=vec2(atan(d.x,-d.z),d.y)*38., id=floor(g); float b=h2(id+3.); dark+=vec3(.9,.94,1.)*smoothstep(.09,.0,length(fract(g)-.25-.5*vec2(h2(id+7.),h2(id+11.))))*step(.72,b)*smoothstep(.06,.2,h)*(.3+.9*h2(id+5.));
    c=mix(c,dark,space); float s=max(dot(d,SUN),0.); return c+hex(255.,236.,196.)*(.35*pow(s,60.)+.16*pow(s,8.)*(1.-space)); }
  float puffs(vec2 p){ float a=n2(p/5200.)*.50+n2(p/1900.+5.)*.28+n2(p/620.+9.)*.15+n2(p/210.)*.07, b=n2(p/41000.+3.)*.6+n2(p/300000.+8.)*.4; float w=smoothstep(2e5,6e6,alt); a=mix(a,n2(p/2.4e6+vec2(n2(p/5.e6)*3.,0.))*.5+n2(p/7.e5+2.)*.3+n2(p/2.4e5)*.2,w*.8); return smoothstep(.48,.70,a+(b-.5)*.55); }
  vec3 sea(vec2 p,vec3 d,float t){
    float down=clamp(-d.y,0.,1.);
    vec2 g=(n2d(p/2.1+vec2(time*.5,time*.3)).yz*.30+n2d(p/6.5-vec2(time*.16,-time*.2)).yz*.40+n2d(p/27.+time*.03).yz*.42+n2d(p/140.).yz*.30)*.16;
    vec3 N=normalize(vec3(-g.x,1.,-g.y)), R=reflect(d,N); R.y=abs(R.y); float F=.03+.97*pow(1.-max(dot(-d,N),0.),5.);
    float big=n2(p/900.+2.)*.6+n2(p/230.)*.4, isle=n2(p/15000.+vec2(3.4,7.8))*.72+n2(p/4200.+4.)*.20+n2(p/1100.)*.08, cont=n2(p/2.1e7+vec2(5.3,2.6))*.62+n2(p/5.e6)*.28+n2(p/1.1e6)*.10;
    float land=max(smoothstep(.700,.708,isle),smoothstep(.53,.545,cont)*smoothstep(1e5,2e6,alt)), shoal=max(smoothstep(.60,.70,isle),smoothstep(.47,.53,cont)*smoothstep(1e5,2e6,alt)*.7);
    vec3 c=mix(hex(4.,68.,122.),hex(10.,122.,164.),.35*big+.75*pow(down,1.3)); c=mix(c,hex(70.,206.,198.),shoal*.85); c+=hex(20.,170.,170.)*max(g.y+g.x*.5,0.)*1.6;
    c=mix(c,sky(R,R.y),clamp(F,0.,.85)); c+=hex(255.,244.,214.)*pow(max(dot(reflect(d,normalize(vec3(-g.x*1.5,1.,-g.y*1.5))),SUN),0.),90.)*1.5;
    float crest=n2(p*vec2(.13,.30)+vec2(time*.05,0.))*.60+n2(p*vec2(.45,.95)-time*.06)*.30+n2(p*2.7)*.10, gust=n2(p/95.+6.); c=mix(c,vec3(.90,.97,1.),smoothstep(.66,.80,crest+.16*(gust-.5))*.9*smoothstep(2.,14.,alt)*(1.-shoal));
    vec3 ground=mix(hex(238.,220.,170.),mix(hex(70.,128.,62.),hex(122.,152.,80.),n2(p/380.)),max(smoothstep(.712,.735,isle),smoothstep(.55,.57,cont)*smoothstep(1e5,2e6,alt))); ground=mix(ground,hex(150.,136.,104.),smoothstep(.60,.72,cont)*smoothstep(1e5,2e6,alt)*.7);
    c=mix(c,ground,land);
    c*=1.-.55*exp(-dot((p-vec2(.5,-.3))/vec2(1.9,.75),(p-vec2(.5,-.3))/vec2(1.9,.75)))*smoothstep(9.,1.5,alt);
    // De plek van de plons: schuim en uitdijende kringen.
    float q=length((p-spot)*vec2(1.,1.)), w=1.+alt*.02, a=fract(time*.28); q/=w;
    c=mix(c,vec3(.95,1.,1.),(smoothstep(1.25,.35,q+.5*(n2(p*2.3/w+time)-.5))*.9+.55*(exp(-pow((q-1.2-3.*a)/.16,2.))*(1.-a)+exp(-pow((q-1.2-3.*fract(a+.5))/.16,2.))*(1.-fract(a+.5))))*step(.5,spot.y<900.?1.:0.));
    return c; }
  vec3 world(vec3 d,vec3 eye){
    float high=alt+eye.y, flatish=1.-d.y*d.y, disc=d.y*d.y-2.*high*flatish/${ROUND.toFixed(1)}, dip=sqrt(2.*high/${ROUND.toFixed(1)}); vec3 c;
    float e=d.y+dip, px=max(fwidth(d.y),.0004);
    vec3 up=sky(d,e), rimc=mix(hex(206.,234.,242.),hex(120.,196.,250.),space); c=up;
    float over=high-${CLOUD.toFixed(1)}, clear=smoothstep(.0,.30,abs(over)/${CLOUD.toFixed(1)});
    if (d.y<0.&&disc>0.) { float t=2.*high/(-d.y+sqrt(disc)); c=sea(eye.xz+d.xz*t,d,t); c=mix(c,rimc,(1.-exp(-t/(5200.+high*9.)))*.92);
      if (over>0.) { float u=over*t/high; float a=puffs(eye.xz+d.xz*u), b=puffs(eye.xz+d.xz*u+vec2(500.,-420.)); c=mix(c,mix(hex(176.,200.,226.),vec3(1.),clamp(.62+(a-b)*.9,0.,1.)),a*.94*clear*exp(-u/(high*40.))); } }
    else if (over<0.&&d.y>.004) { float u=-over/d.y; vec2 p=d.xz*u; float a=puffs(p), b=puffs(p+vec2(700.,-900.)); c=mix(c,mix(hex(206.,222.,238.),vec3(1.),clamp(.72+(a-b)*.7,0.,1.)),a*.92*clear*exp(-u/52000.)); }
    c=mix(c,rimc,exp(-pow(e/(.012+.03*space),2.))*.75);
    return c; }`;
const OUT='\n#include <colorspace_fragment>\n';
function heaven(root,u) {
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.ShaderMaterial({ side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:{ ...u,ruis },
    vertexShader:'varying vec3 dir; void main(){ dir=position; gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww; }',
    fragmentShader:`varying vec3 dir; ${AIR} void main(){ gl_FragColor=vec4(world(normalize(dir),cameraPosition),1.); ${OUT} gl_FragColor.rgb+=(h2(gl_FragCoord.xy*.013)-.5)/255.; }` }));
  m.frustumCulled=false; m.renderOrder=-20; root.add(m); return m;
}
// Vlak bij de vis ligt echt water, zodat zijn staart er nog in kan steken.
function pool(root,u) {
  const m=new THREE.Mesh(new THREE.CircleGeometry(9,40).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ uniforms:{ ...u,ruis },vertexShader:'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`varying vec3 w; ${AIR} void main(){ gl_FragColor=vec4(world(normalize(w-cameraPosition),cameraPosition),1.); ${OUT} }` }));
  m.frustumCulled=false; root.add(m); return m;
}
// Een zeiljacht met bolle zeilen. Er varen er twee: een klein bootje dichtbij en een groot jacht verder weg.
function yacht() {
  const sail=(a,b,c,belly,color)=>{ const A=V(...a),B=V(...b),C=V(...c); return [surface(14,16,(u,v)=>{ const p=A.clone().lerp(B,v), q=A.clone().lerp(C,v); p.lerp(q,u); p.z+=belly*Math.sin(Math.PI*u)*Math.sin(Math.PI*Math.min(1,v*.9+.1)); return p.toArray(); },(u,v)=>v*14%1<.10?'#dcd6c8':color),null]; };
  const shell=surface(30,12,(u,v)=>{ const s=u*2-1, b=(s>0?1-s**2.6:1-.35*s*s)*1.55, a=(v-.5)*Math.PI; return [s*5.2+(s>0?.5*Math.cos(a)*-1:0),1.25+.25*s*s-1.75*Math.cos(a)**.7,b*Math.sin(a)]; },(u,v,x,y)=>y<.12?'#8e2f2a':y>1.02?'#f4f1ea':'#1d4b78');
  return bake((g,{ box,rod })=>{ box(g,'#e6d3ae',-.2,1.32,0,9.0,.10,2.5,.05); box(g,'#f6f3ea',.5,1.65,0,3.4,.62,1.5,.2); rod(g,'#d8dde2',[.9,1.2,0],[.9,13.2,0],.09); rod(g,'#d8dde2',[.9,2.35,0],[-4.3,2.45,.5],.07); },
    [[shell,null],sail([.9,13.0,0],[.85,2.5,0],[-4.2,2.6,.5],.55,'#fffaf0'),sail([.95,12.2,0],[5.1,1.6,0],[1.1,2.0,.5],.5,'#fff3dc')]);
}
let boat;
const lerp=(a,b,k)=>a+(b-a)*k;
export function flyingFish(root,kit,item) {
  const {group,mesh,ball,curve,batch,solid,sign}=kit,scene=root.parent;
  mood(root,{sky:1.7,skyColor:'#dff1ff',groundColor:'#2f8fa8',key:3.5,keyColor:'#fff0cf',rim:2.2,rimColor:'#a8fff2',from:[-4,8,6]});
  const fish=group(root),head=group(fish);
  const profile=[[-1.95,.05,.01],[-1.81,.06,.18,.19],[-1.48,.08,.32,.3],[-1.05,.05,.415,.35],[-.54,0,.453,.367],[.2,-.035,.373,.31],[1.04,-.075,.23,.16],[1.62,-.09,.106,.08],[1.82,-.09,.125,.043],[1.92,-.09,.01]];
  mesh(fish,hull(profile,(u,v,x,y)=>{
    const back=Math.abs(u-.5)*2;
    const c=back<.46?mix('#fff9dc','#b1e6f4',back*2):back<.53?mix('#f7ecb0','#62e1e3',(back-.46)*14):mix('#0c8aa9','#132956',(back-.53)*2.1);
    const glint=Math.cos(x*61+Math.cos(u*104)*1.6);
    return mix(c,'#c7ffff',x>-1.02&&back>.27?.26*Math.max(0,glint):0);
  },195,96),paint({metalness:.18,roughness:.28}));
  for(const s of [-1,1]) {
    const eye=group(head,-1.545,.151,s*.263);
    eye.rotation.y=-s*.32;
    ball(eye,'#103756',0,0,0,.152,.152,.069);
    ball(eye,'#fbcc75',0,0,s*.029,.138,.138,.066);
    ball(eye,'#09162d',-.013,.012,s*.059,.109,.11,.053);
    ball(eye,'#f2ffff',-.05,.055,s*.106,.026);
    curve(head,'#256485',[[-1.946,.042,0],[-1.83,.009,s*.17],[-1.63,-.018,s*.239]],.015);
    curve(head,'#407c99',[[-1.26,.263,s*.26],[-1.134,.05,s*.349],[-1.16,-.12,s*.30],[-1.29,-.204,s*.2]],.017);
    fin(kit,fish,[[-.86,.13,s*.38],[-.49,.62,s*1.67],[.42,.97,s*2.39],[1.1,1.05,s*2.46],[1.45,.85,s*1.93],[1.39,.49,s*1.12],[.99,.23,s*.62],[-.12,.04,s*.39]],[-.91,.042,s*.339],17,'#123663');
    fin(kit,fish,[[.83,-.25,s*.31],[1.39,-.35,s*.74],[1.14,-.27,s*.26]],[.44,-.231,s*.175],6,'#20507a');
  }
  fin(kit,fish,[[1.65,.011,0],[2.22,.408,0],[2.006,-.093,0],[2.42,-.879,0],[1.67,-.208,0]],[1.59,-.094,0],12,'#143966');
  fin(kit,fish,[[.6,.24,0],[1.13,.486,0],[1.28,.177,0],[1.56,.038,0]],[.57,.14,0],7,'#125780');
  if(item.signs) {
    sign(head,'#b5eff1','+',-.53,-.115,.353,.115);
    sign(head,'#b5eff1','=',-.27,-.128,.345,.11);
  }
  solid(head);
  const u={alt:{value:6},time:{value:0},space:{value:0},spot:{value:new THREE.Vector2(0,1e9)}};
  heaven(root,u); const near=pool(root,u);
  boat??=yacht();
  const canvas=matte({roughness:.7,side:THREE.DoubleSide}),ships=[[2.6,-46,-262,.35],[20,265,-2500,-.3]].map(([size,x,z,turn])=>{const g=mesh(root,boat,canvas,x,0,z);g.scale.setScalar(size);g.rotation.y=turn;g.frustumCulled=false;return g;});
  // Druppels: het spoor van de vlucht en de plons waar hij begon.
  const wet=new THREE.MeshStandardMaterial({color:'#f4ffff',roughness:.2,emissive:'#9fdcec',emissiveIntensity:.55}),bead=new THREE.IcosahedronGeometry(1,1);
  const trail=batch(root,bead,wet,420),burst=batch(root,bead,wet,320);
  const moon=mesh(root,new THREE.SphereGeometry(1,40,28),new THREE.ShaderMaterial({uniforms:{ruis,on:u.space},transparent:true,depthWrite:false,vertexShader:'varying vec3 n; void main(){ n=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec3 n; uniform float on; ${RUIS} void main(){ vec3 q=normalize(n); float a=n2s(q.xy*5.+20.)*.6+n2s(q.yx*13.+4.)*.4, l=max(dot(q,normalize(vec3(.55,.5,.67))),0.); gl_FragColor=vec4(mix(vec3(.34,.35,.38),vec3(.86,.85,.80),smoothstep(.3,.62,a))*(l*1.15+.02),on); ${OUT} }`}));
  moon.renderOrder=-15;
  // Hoogte boven zee. Elke stap in de gok is overal bijna twee keer zo hoog.
  const height=n=>n<1e5?.75*n:7.5e4*(n/1e5)**.68, TAIL=V(1.62,-.62,-.75), start=V(),p=V(),eye=V(),aim=V();
  const s={l:0,on:0,w:5.6,h:4.9,tilt:-.19,rise:0};
  let n=0,first=true;
  scene.onBeforeRender=(_,__,c)=>{
    const v=c.view?.enabled&&c.view,tan=Math.tan(c.fov*Math.PI/360); let w=tan*c.aspect,h=tan;
    if(v){const H=v.fullHeight,cx=v.fullWidth/2-v.offsetX,cy=H/2-v.offsetY;w=tan*2*Math.min(cx,v.fullWidth-cx)/H;h=tan*2*Math.min(cy,H-cy)/H;}
    const D=Math.max(s.w*(w<h*.35?.86:1)/2/w,s.h/2/h),low=u.alt.value*.55; // nooit onder water, ook niet van ver in een smalle strook
    const up=Math.max(.18+s.rise+Math.sin(s.tilt)*Math.min(D,16),.35-low); eye.set(.1,up,Math.cos(s.tilt)*D); aim.set(.1,up-Math.sin(s.tilt)*Math.min(D,16),0); // hoger vliegen is ook hoger in beeld
    c.position.copy(eye); c.lookAt(aim); c.near=.5; c.far=9000; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    moon.position.set(eye.x-6.2*Math.min(1,w/h),eye.y+1.0,eye.z-40); moon.scale.setScalar(1.35);
  };
  scene.onAfterRender=(_,__,c)=>{c.near=.1;c.far=900;};
  return {width:5.6,height:4.9,dir:[0,.1,1],halo:'#000000',
    set(v){n=v;},
    update(t,dt){
      if(first){first=false;const glow=scene.children.find(o=>o.isSprite);if(glow)glow.visible=false;}
      const k=glide(dt,6),on=n?1:0,go=(key,to)=>{s[key]+=(to-s[key])*k;if(Math.abs(to-s[key])<1e-4)s[key]=to;};
      if(n){if(s.on<.02)s.l=Math.log10(n);go('l',Math.log10(n));} go('on',on); go('tilt',on?.05+.078*Math.min(s.l,3.2)-.05*smooth(5.5,7.5,s.l):-.19); go('w',on?5.8+.36*Math.min(s.l,4):5.6); go('rise',on?.65-.55*Math.min(s.l,3.2):0); go('h',on?4.7+.4*Math.min(s.l,4):4.9);
      const m=10**s.l,sea=height(m),alt=on?sea+(1-s.on)*4:sea*s.on+6*(1-s.on),young=on*smooth(.9,0,s.l); u.time.value=t; u.alt.value=alt; u.space.value=on?smooth(5.1,7.6,s.l):0;
      fish.position.set(0,.06*Math.sin(t*1.9)*(1-young),0); fish.rotation.set(-.096+.043*Math.sin(t*1.41),.50,-.15-.34*young,'ZYX');
      near.visible=!!on&&alt<9; near.position.y=-alt;
      // De plons ligt schuin achter en onder hem; hoe hoger hij vliegt, hoe kleiner je die ziet.
      const back=Math.max(0,alt-.75)/Math.tan(.13+Math.max(.1,s.tilt)); start.set(1.75+back*.075,-alt,-.85-back*.98); u.spot.value.set(start.x,on?start.z:1e9);
      const count=on?Math.round(Math.min(420,24+95*s.l)):0,far=Math.hypot(back,alt);
      trail.update(alt<1?0:count,(o,i)=>{
        const q=((i+rnd(i*3)*.8)/count+t*.012)%1,e=1-q; p.copy(start).lerp(TAIL,q); p.y=lerp(TAIL.y,-alt,e**1.05); p.x+=Math.sin(Math.PI*q)*(back*.042+.25);
        const d=Math.hypot(p.x-eye.x,p.y-eye.y,p.z-eye.z),j=.022*d*(.2+.8*Math.min(1,e*4)); o.position.set(p.x+(rnd(i+5)-.5)*j,p.y+(rnd(i+9)-.5)*j,p.z); o.scale.setScalar(d*(.0009+.0024*rnd(i+2)**3)*(1+.4*q));
      });
      const size=on*(1+alt*.02)*lerp(.75,1.35,young);
      burst.update(on&&alt<4000?320:0,(o,i)=>{
        const a=(rnd(i+91)+t*.55)%1,r=rnd(i+4),q=i*2.4,w=(.25+1.25*a)*(1.25-.8*r),d=Math.hypot(start.x,alt,start.z-12); o.position.set(start.x+w*Math.cos(q)*size,start.y+4*a*(1-a)*(.25+2.0*r*r)*size,start.z+w*.9*Math.sin(q)*size);
        o.scale.setScalar(Math.max((.014+.055*rnd(i+16)**3)*(1-a*.6)*size,d*.0009));
      });
      ships.forEach((g,i)=>{g.visible=!!on&&alt<(i?2500:400); g.position.y=-alt+(.04*Math.sin(t*.7+i)-.2)*g.scale.x; g.rotation.z=.05+.02*Math.sin(t*.8+i);});
      moon.visible=u.space.value>.01;
    }};
}
