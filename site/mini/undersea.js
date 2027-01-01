/* De Kanaaltunnel als museummodel, in de lengte opengesneden: twee kusten, de zee ertussen en diep onder de bodem een trein.
   De voorkant van het blok is z = 0. x = 0 is het strand van het beginland, x = len dat van de overkant. */
import * as THREE from 'three';
import { Clay, join, orb, noise } from '../clay.js';
import { bake, loft, shine } from '../craft.js';
import { matte, blot, blotTexture } from '../studio.js';
import { V, rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { mood, follow } from './growth.js';
import { smooth } from './diorama.js';
import { tamed, glide } from './flow.js';
import { farGlow } from './backdrop.js';
import { SPECK, speckles } from './speckle.js';

const A=2.15, B=2.5, D=3.3, LOW=-4.2, DEEP=1.35;        // breedte van beide kusten, diepte van het blok, onderkant, waterdiepte
const TY=-2.75, C=.42, R=.95, HEAD=1.75, MOST=320;       // tunnel: hoogte, afstand tot het snijvlak, straal; lengte van de kaap; meeste lampen
const RAIL=TY-.53, NOSE=2.3, CAR=2.5, STEP=CAR+.05;
const L=c=>`vec3(${new THREE.Color(c).toArray().map(v=>v.toFixed(4))})`, col=c=>new THREE.Color(c).toArray(), f=v=>v.toFixed(3);

/* ---------- vorm van land en bodem ---------- */
const cape=z=>smooth(.2,2.0,-z)*(1-.16*smooth(2.3,3.3,-z));
const topA=(x,z)=>1.02+.12*noise(x*.9+3,1,z*.9)+.24*smooth(-.4,1.1,x);
const coastB=z=>.22*Math.sin(z*1.7+.6)+.1*Math.sin(z*4.1);
const topB=(x,z)=>.62*(1-Math.exp(-x*1.25))+.42*smooth(.5,2.1,x)*smooth(-.2,-2.6,z)+.05*noise(x*2,4,z*2)*smooth(.1,.6,x);
const bed=(near,far,x,z)=>-DEEP*(1-Math.exp(-2.8*Math.max(0,near)))*(1-Math.exp(-.85*Math.max(0,far)))+.09*(noise(x*.8,2,z*.9)-.5)*smooth(.2,1,Math.min(near,far));

const GLSL=SPECK+`float n2(vec2 p){return speck(p);}
  float swell(vec2 q,float t){return .020*sin(q.x*1.9+t*.8)+.012*sin(q.x*3.7-t*1.1+q.y*2.);}
  float web(vec2 q,float t){vec2 w=q+.35*vec2(n2(q*1.3+t*.2),n2(q*1.3-t*.17+9.));float a=abs(n2(w*2.6+t*.25)-.5),b=abs(n2(w*3.4-t*.3+4.)-.5);return pow(1.-min(1.,min(a,b)*4.),3.)*.8;}
  vec3 drown(vec3 c,vec3 p){float d=max(0.,-p.y), k=d*.9+max(0.,-p.z)*.5*smoothstep(0.,.25,d); // water slikt eerst het rood in
    return c*exp(-k*vec3(1.5,.42,.20))+mix(${L('#1fb6c6')},${L('#0b57a4')},smoothstep(.1,1.35,d))*(1.-exp(-k*1.05))*.9;}
  vec3 rock(vec2 q){ // wit krijt met rijen vuursteen, grijze mergel en onderop donkere klei
    float y=q.y+.10*sin(q.x*.42+1.)+.05*sin(q.x*1.1)+.10*(n2(q*vec2(.8,.5))-.5), a=n2(q*vec2(1.7,8.)), b=n2(q*vec2(8.,34.));
    float lay=.5+.5*sin(y*21.+2.*n2(q*vec2(.7,1.)));
    vec3 c=mix(${L('#e6dcc4')},${L('#fffaf0')},a*.55+b*.25+lay*.2);
    vec3 marl=mix(${L('#7e9cb8')},${L('#b4cad8')},a*.5+b*.2+lay*.3), clay=mix(${L('#28456f')},${L('#46699a')},a*.6+b*.2+lay*.2);
    c=mix(c,marl,smoothstep(-1.36,-1.50,y)); c=mix(c,clay,smoothstep(-3.42,-3.52,y));
    float row=floor(y*2.3), at=abs(fract(y*2.3)-.5)/2.3, big=smoothstep(.62,.86,n2(vec2(q.x*3.4+row*7.3,row*9.)));
    c=mix(c,${L('#5a6073')},smoothstep(.0,.018,.046*big*(.7+.6*n2(q*13.))-at)*smoothstep(-1.36,-1.24,y)*.8);
    return c; }\n`;

/* Eén snijvlak. Boven ligt de huid van het land of de bodem, met de tunnel eruit gespaard. */
const cut=(u,side)=>new THREE.ShaderMaterial({ uniforms:u,side:THREE.DoubleSide,alphaToCoverage:true,
  vertexShader:'attribute vec4 skin;attribute float top;varying vec3 p;varying vec4 s;varying float h;void main(){p=position;s=skin;h=top;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  fragmentShader:`varying vec3 p;varying vec4 s;varying float h;uniform float lit;${GLSL}
    void main(){ float r=length(vec2(p.y-(${f(TY)}),p.z+${f(C)})); float aa=fwidth(r)+1e-4, solid=clamp((r-${f(R)})/aa+.5,0.,1.); if(solid<=0.)discard;
      float d=h-p.y, edge=s.w*(.75+.6*n2(vec2((p.x-p.z)*7.,3.)));
      vec3 c=rock(vec2(p.x-p.z*.9,p.y)); c=mix(c,${L('#a98a62')},smoothstep(edge+.09,edge,d)*step(.5,h)*.75); c=mix(c,s.rgb*(.85+.3*n2(p.xy*22.)),smoothstep(edge+.012,edge-.012,d));
      vec3 ring=mix(${L('#9aa6bb')},${L('#b9c3d3')},n2(vec2(p.x*3.,p.y*9.))); ring*=.8+.2*smoothstep(0.,.05,r-${f(R)});
      float rim=r-${f(R+.115)}; c*=.70+.30*smoothstep(0.,.42,rim); c+=${L('#ffb054')}*.07*exp(-max(0.,rim)*6.)*lit; c=mix(ring,c,smoothstep(-aa*.7,aa*.7,rim));
      c*=${side?'.66+.06*p.y':`1.02+.05*p.y`}; ${side?`c=mix(c,${L('#5b78c4')}*c*2.2,.35);`:''}
      gl_FragColor=vec4(c,solid);
      #include <colorspace_fragment>
    }` });
// Tunnelwand, warm verlicht. Zonder gok is het licht overal gelijk; met een gok hangt er een lamp per kilometer.
const bore=u=>new THREE.ShaderMaterial({ side:THREE.DoubleSide,uniforms:u,
  vertexShader:'varying vec3 p;uniform vec2 ends;void main(){p=position;p.x=mix(ends.x,ends.y,p.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  fragmentShader:`varying vec3 p;uniform float len,lamps,t;uniform vec4 train;${GLSL}
    void main(){ float a=atan(p.z+${f(C)},p.y-(${f(TY)})), y=(p.y-(${f(TY)}))/${f(R)}, w=fwidth(p.x)*1.5;
      vec3 c=mix(${L('#b9bcc6')},${L('#e4e6ea')},n2(vec2(p.x*2.,a*5.))*.6+.4*n2(vec2(p.x*14.,a*20.)));
      float seam=abs(fract(p.x/.24)-.5)*.24; c*=1.-.13*(1.-smoothstep(.0,.010+w,seam))*smoothstep(.16,.02,w); c*=1.-.14*(1.-smoothstep(0.,.02,abs(fract(a*.9)-.5)));
      float gap=len/max(1.,lamps), k=p.x/gap, x=(fract(k)-.5)*gap, on=step(.5,lamps)*step(0.,k)*step(k,lamps);
      float pool=mix(1.25*exp(-x*x/.34),.62,smoothstep(1.3,.35,gap)), even=mix(.72,mix(.62,pool,on),step(.5,lamps));
      float light=even*(.62+.5*smoothstep(-.7,.9,y));
      float ahead=max(exp(-pow((p.x-train.y-.55)/.7,2.))*train.w,exp(-pow((p.x-train.x+.55)/.7,2.))*train.z);
      c*=${L('#6a6590')}*.6+2.15*light*${L('#ffc877')}+ahead*.8*${L('#fff0cf')};
      c*=1.-.38*smoothstep(train.x-.25,train.x+.3,p.x)*smoothstep(train.y+.25,train.y-.3,p.x)*smoothstep(.35,-.6,y);
      c*=1.-.35*smoothstep(-.4,-.66,y);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` });
const surface=u=>new THREE.ShaderMaterial({ uniforms:u,
  vertexShader:`attribute vec2 shore;varying vec3 p;varying vec2 s;uniform float t;${GLSL}void main(){p=position;s=shore;p.y=swell(p.xz,t);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 p;varying vec2 s;uniform float t;uniform vec3 eye;uniform vec4 boat;uniform vec2 go;${GLSL}
    float wave(vec2 q){return n2(q*vec2(1.7,2.3)+vec2(t*.2,t*.3))*.55+n2(q*vec2(3.7,5.3)+vec2(-t*.35,t*.4))*.35+n2(q*vec2(9.,12.)+t*.5)*.10;}
    void main(){ vec2 q=p.xz; float w=wave(q),e=.06,calm=1.-.75*smoothstep(.012,.05,length(fwidth(q))); vec3 N=normalize(vec3((w-wave(q+vec2(e,0.)))*.95*calm,1.,(w-wave(q+vec2(0.,e)))*.95*calm)), E=normalize(eye-p);
      float d=min(s.x,s.y), f=pow(1.-max(dot(N,E),0.),3.);
      vec3 c=mix(${L('#0b62b4')},${L('#1c9fd0')},smoothstep(.25,.75,w)); c=mix(c,${L('#35d0c6')},smoothstep(1.5,0.,d)*.8); c=mix(c,${L('#a9e4ff')},f*.34);
      vec3 S=normalize(vec3(-E.x,.62,-E.z)); c+=${L('#fff1cf')}*pow(max(0.,dot(reflect(-E,N),S)),70.)*.42*calm;
      vec2 b=q-boat.xy; float back=-dot(b,go)-1.1*boat.z, across=abs(dot(b,vec2(-go.y,go.x))), z=boat.z; // kielzog
      float arm=.17*z+back*.26, foam=smoothstep(.10*z+.03*back,0.,abs(across-arm))*.9+smoothstep(.24*z,0.,across)*(.35+.65*n2(vec2(back*9.-t*3.,across*22.)));
      foam*=smoothstep(-.6*z,.1*z,back)*exp(-max(0.,back)/(2.2*z+.01));
      foam=max(foam,smoothstep(.62*z,.40*z,across+.12*z*n2(q*9.+t))*smoothstep(1.62*z,1.3*z,abs(back+1.1*z))*.75);
      float beach=smoothstep(.17,.05,d+.16*(n2(q*vec2(6.,4.)+t*.3)-.5)-.03*sin(t*.8+q.x))+.5*smoothstep(.05,.0,abs(d-.33-.05*sin(t*.7)-.13*(n2(q*4.)-.5)));
      c=mix(c,${L('#f4ffff')},clamp(foam*.9+beach*.9+smoothstep(.80,.86,w)*.2*calm,0.,1.));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` });
// Achterwand van het water met schuine lichtbundels, en het glasheldere snijvlak ervoor.
const deep=u=>new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 p;uniform vec2 sea;void main(){p=position;p.x=mix(sea.x-.4,sea.y+.5,p.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  fragmentShader:`varying vec3 p;uniform float t;${GLSL}
    void main(){ float k=clamp(-p.y/1.45,0.,1.); vec3 c=mix(${L('#22b4cc')},${L('#0a4a96')},pow(k,.7));
      float q=p.x+p.y*.55, ray=smoothstep(.45,.95,n2(vec2(q*1.3+t*.05,t*.09)))*.6+smoothstep(.5,.95,n2(vec2(q*3.6-t*.07,4.)))*.4; c+=${L('#8ff5e6')}*ray*.33*(1.-k)*(1.-k*.4);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` });
const pane=u=>new THREE.ShaderMaterial({ uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`attribute float top;varying vec3 p;varying float b;uniform float t;${GLSL}void main(){p=position;b=top;if(p.y>-.001)p.y=swell(p.xz,t);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 p;varying float b;uniform float t;${GLSL}
    void main(){ float k=clamp(-p.y/1.4,0.,1.), line=smoothstep(-.055,-.03,p.y-swell(p.xz,t));
      float q=p.x+p.y*.55, ray=smoothstep(.5,.95,n2(vec2(q*1.1+t*.06+7.,t*.08)));
      vec3 c=mix(mix(${L('#3fd0cf')},${L('#0a4a86')},k),${L('#dffff8')},line*.85); float a=.14+.10*k+.10*ray*(1.-k);
      gl_FragColor=vec4(c+ray*.12*(1.-k),max(a,line*.92));
      #include <colorspace_fragment>
    }` });
/* Mat land: gras waar het vlak is, krijt waar het steil is, en onder water steeds blauwer. */
function turf(chalk) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.92 }), jut={ value:1 };
  m.onBeforeCompile=sh=>{ sh.uniforms.jut=jut; sh.uniforms.speckles=speckles();
    sh.vertexShader='varying vec3 vAt,vUp;uniform float jut;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvAt=position;vUp=normal;${chalk?'if(transformed.x>0.)transformed.x*=jut;':''}`);
    sh.fragmentShader='varying vec3 vAt,vUp;\n'+GLSL+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 at=vAt; float up=normalize(vUp).y, s=at.x*.8-at.z*1.2, a=n2(at.xz*3.1), b=n2(at.xz*19.), g=n2(at.xz*vec2(46.,31.));
      vec3 green=mix(${L('#4f9a3a')},${L('#8fce55')},a*.7+b*.3)*(.80+.34*g); green=mix(green,${L('#c7d868')},smoothstep(.7,.95,n2(at.xz*1.4+5.))*.5);
      ${chalk?`vec3 wall=mix(${L('#d9cfb8')},${L('#ffffff')},n2(vec2(s*5.,at.y*1.1))*.6+.4*n2(vec2(s*14.,at.y*4.)));
      wall=mix(wall,${L('#8f9299')},.55*smoothstep(.62,.8,n2(vec2(s*6.,floor(at.y*5.)*3.)))*smoothstep(.12,.03,abs(fract(at.y*5.)-.5)));
      wall=mix(wall,${L('#cdb98f')},smoothstep(.95,1.2,at.y+.2*n2(vec2(s*7.,2.)))*.5); wall=mix(wall,${L('#7fa38a')},smoothstep(.16,.02,at.y)*.55);
      diffuseColor.rgb*=mix(wall,green,smoothstep(.55,.72,up+.12*(b-.5))*step(.6,at.y));`
      :`vec3 sand=mix(${L('#f0d9a0')},${L('#fff0c6')},b); sand=mix(${L('#c9a869')},sand,smoothstep(-.02,.07,at.y));
      diffuseColor.rgb*=mix(sand,green,smoothstep(.17,.25,at.y+.08*(a-.5)));`}
      diffuseColor.rgb=drown(diffuseColor.rgb,at);`); };
  m.customProgramCacheKey=()=>'turf'+chalk; m.jut=jut; return m;
}
function seabed(u) {
  const m=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:1 });
  m.onBeforeCompile=sh=>{ sh.uniforms.t=u.t; sh.uniforms.speckles=speckles(); sh.vertexShader='varying vec3 vAt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;');
    sh.fragmentShader='varying vec3 vAt;uniform float t;\n'+GLSL+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 q=vAt.xz; float rip=.5+.5*sin(q.x*17.+3.*n2(q*1.6)+q.y*4.); diffuseColor.rgb=mix(${L('#d9b877')},${L('#ffe9b4')},rip*.5+n2(q*9.)*.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,${L('#4e7a5c')},smoothstep(.66,.8,n2(q*1.7+3.))*.55); diffuseColor.rgb=drown(diffuseColor.rgb,vAt)*(1.+web(q*.8,t)*.9);`); };
  m.customProgramCacheKey=()=>'seabed'; return m;
}

/* ---------- vaste vormen ---------- */
const headland=()=>new Clay('#ffffff',.05).add((x,y,z)=>{
  const s=x*.8-z*1.2, edge=HEAD*cape(z)-.05*(y-.5)+.12*(noise(s*2.6,y*.35,4)-.5)*smooth(-.02,-.4,z)+.05*(noise(s*8,y*1.2,9)-.5)-.10*Math.exp(-(((y-.08)/.12)**2));
  const wall=(x-edge)*.68, roof=y-topA(x,z), h=clamp(.5+.5*(wall-roof)/.07), top=roof+(wall-roof)*h+.07*h*(1-h);
  return Math.max(top,z+.004,-D-z,-A+.03-x,-1.7-y);
},[0,0,-1.6,5]).build({ cell:.07,box:[-A-.14,-1.75,-D-.14,HEAD+.35,1.75,.14],shade:.75 });
function lowland() {
  const M=46, N=40, pos=[], idx=[], tint=[];
  for (let i=0; i<=M; i++) for (let j=0; j<=N; j++) { const z=-D*j/N, x=coastB(z)-.12+(B+.12-coastB(z))*i/M, d=x-coastB(z); pos.push(x,d<0?d*.8:topB(d,z),z); tint.push(1,1,1); if (i<M&&j<N) { const p=i*(N+1)+j, q=p+N+1; idx.push(p,q,p+1,p+1,q,q+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const beacon=()=>bake((g,{lathe,disc,rod,box})=>{
  lathe(g,'#e9e2d2',[[0,0],[.42,0],[.42,.07],[.36,.09],[0,.09]],40);
  const r=y=>.30-.055*y; for (let i=0; i<5; i++) lathe(g,i%2?'#fdf9f0':'#e0392f',Array.from({length:4},(_,k)=>{ const y=.09+(i+k/3)*.29; return [r(y),y]; }),40);
  shine(lathe(g,'#22304a',[[.2,1.53],[.31,1.56],[.31,1.6],[0,1.6]],36),.3);
  for (let i=0; i<14; i++) { const a=i/14*tau; rod(g,'#22304a',[Math.sin(a)*.295,1.6,Math.cos(a)*.295],[Math.sin(a)*.295,1.73,Math.cos(a)*.295],.008); }
  shine(lathe(g,'#22304a',[[.288,1.72],[.3,1.73],[.288,1.74]],36),.3); disc(g,'#22304a',0,1.62,0,.17,.05,.17,24);
  for (let i=0; i<8; i++) { const a=i/8*tau; rod(g,'#22304a',[Math.sin(a)*.155,1.62,Math.cos(a)*.155],[Math.sin(a)*.155,1.94,Math.cos(a)*.155],.009); }
  shine(disc(g,'#ffe9a6',0,1.77,0,.1,.28,.1,20),1);
  shine(lathe(g,'#e0392f',[[.215,1.93],[.2,1.97],[.11,2.07],[.03,2.12],[.03,2.17],[0,2.2]],36),.45);
  box(g,'#7a4630',0,.24,.283,.13,.25,.04,.015); for (const y of [.75,1.2]) box(g,'#2c3d58',0,y,r(y)-.005,.075,.12,.03,.015);
});
// Huisje met een zadeldak; de nok loopt langs x.
function cottage(k,g,x,y,z,turn,{ w=.52,h=.26,d=.34,rise=.2,wall='#fffaf0',roof='#5c6b84',lit=true }={}) {
  const { group,box,plate }=k, o=group(g,x,y,z); o.rotation.y=turn;
  box(o,wall,0,h/2-.1,0,w,h+.2,d); const gable=plate(o,wall,[[-d/2,0],[d/2,0],[0,rise]],w,0); gable.rotation.y=Math.PI/2; gable.position.y=h;
  const slope=Math.hypot(d/2,rise)+.06, a=Math.atan2(rise,d/2); for (const s of [-1,1]) { const m=box(o,roof,0,h+rise/2-.012,s*(d/4+.008),w+.07,.03,slope,.008); m.rotation.x=s*a; }
  box(o,'#b8644a',w*.3,h+rise*.95,-.02,.07,.2,.08,.008); box(o,'#8a4a34',0,.09,d/2,.085,.18,.02,.004);
  for (const s of [-1,1]) { shine(box(o,lit?'#ffd98a':'#3a5575',s*w*.3,.14,d/2,.09,.1,.02,.004),.7); shine(box(o,'#3a5575',s*(w/2),.14,0,.02,.1,.09,.004),.7); }
}
const farm=()=>bake((g,k)=>{ for (const [x,z,turn,o] of [[-1.55,-1.05,.12,{}],[-.86,-1.72,-.3,{ w:.44,roof:'#7b5a4c' }],[-1.62,-2.35,.35,{ w:.6,h:.28 }]]) cottage(k,g,x,topA(x,z)-.01,z,turn,o); });
const village=()=>bake((g,k)=>{
  const at=(x,z)=>topB(x-coastB(z),z)-.01, clay=['#d0593a','#c14d36','#db6a42'];
  for (const [i,[x,z,turn,w]] of [[.95,-.62,.1,.46],[1.72,-.72,-.15,.52],[.92,-1.42,.4,.42],[2.05,-1.62,.1,.44],[1.0,-2.5,-.2,.46],[1.95,-2.75,.2,.5]].entries()) cottage(k,g,x,at(x,z),z,turn,{ w,h:.24+.05*(i%2),roof:clay[i%3],wall:i%2?'#fff3da':'#fffaf0',lit:i%3!==1 });
  const { group,box,mesh,ball,rod }=k, y=at(1.5,-1.95), c=group(g,1.5,y,-1.95); c.rotation.y=-.12; // kerk
  cottage(k,c,.12,0,0,0,{ w:.78,h:.4,d:.4,rise:.28,wall:'#f3ead6',roof:'#53627c' }); box(c,'#f7efdd',-.36,.42,0,.3,1.05,.3,.01); box(c,'#d8ccb2',-.36,.95,0,.34,.05,.34,.01);
  mesh(c,new THREE.ConeGeometry(.235,.72,4).rotateY(Math.PI/4),'#53627c',-.36,1.33,0); rod(c,'#e9c260',[-.36,1.66,0],[-.36,1.84,0],.012); rod(c,'#e9c260',[-.41,1.78,0],[-.31,1.78,0],.012);
  for (const s of [0,1]) { const m=ball(c,'#2f4260',s?-.52:-.36,.76,s?0:.15,s?.012:.05,.09,s?.05:.012); m.castShadow=false; } shine(ball(c,'#ffd98a',-.36,.42,.152,.045,.09,.01),.6);
});
const tree=()=>{ const c=new Clay('#ffffff',.07); for (const [x,y,z,r] of [[0,.42,0,.2],[.13,.34,.06,.14],[-.14,.35,-.02,.15],[.02,.32,-.14,.14],[-.02,.31,.14,.13],[.03,.55,.02,.13]]) c.ball([x,y,z],[r,r*.9,r]); c.rough((x,y,z)=>.045*(noise(x*17,y*17,z*17)-.5));
  return join([[c.build({ cell:.036,box:[-.36,.1,-.36,.36,.76,.36],shade:.9 }),null],[new THREE.CylinderGeometry(.03,.045,.3,7).translate(0,.12,0),'#7a5236']]); };
const ferry=()=>bake((g,{plate,box,rod,group})=>{
  const hull=(y,h,color,s,edge=.03)=>{ const m=plate(g,color,[[-.36*s,-1.25],[.36*s,-1.25],[.4*s,-.9],[.4*s,.7],[.26*s,1.15],[0,1.45],[-.26*s,1.15],[-.4*s,.7],[-.4*s,-.9]],h,edge); m.rotation.x=-Math.PI/2; m.rotation.z=Math.PI; m.position.y=y; m.scale.y=-1; };
  hull(.03,.2,'#d8432f',.95); hull(.2,.2,'#1f3a66',1); hull(.35,.05,'#ffffff',1.03,.01);
  box(g,'#ffffff',0,.5,-.18,.7,.26,1.75,.05); box(g,'#ffffff',0,.73,-.12,.6,.2,1.35,.05); box(g,'#ffffff',0,.91,.32,.52,.16,.34,.05); shine(box(g,'#26405f',0,.92,.485,.46,.08,.03,.01),.8);
  for (const s of [-1,1]) { shine(box(g,'#26405f',s*.35,.52,-.18,.02,.07,1.55,.008),.8); shine(box(g,'#26405f',s*.3,.75,-.12,.02,.06,1.15,.008),.8); for (let i=0; i<3; i++) box(g,'#ff8a3a',s*.34,.9,-.55+i*.28,.09,.08,.2,.035); }
  const pipe=group(g,0,.98,-.38); box(pipe,'#e0392f',0,.05,0,.26,.34,.32,.08); box(pipe,'#1f3354',0,.2,0,.25,.09,.31,.05); rod(g,'#e8eef2',[0,1,.25],[0,1.4,.2],.016); rod(g,'#e8eef2',[-.13,1.26,.21],[.13,1.26,.21],.01);
});
const minnow=()=>join([[loft(Array.from({length:10},(_,i)=>{ const k=i/9, r=Math.sin(Math.PI*Math.min(1,.06+k*.9))**.8; return Array.from({length:10},(_,j)=>{ const a=j/10*tau; return [Math.cos(a)*r*.035,Math.sin(a)*r*.085,.2-.4*k]; }); }),{ color:(x,y)=>y>.03?col('#ff8a3d'):y<-.03?col('#ffe9c4'):col('#ffb050') }),null,{ gloss:.5 }],
  [new THREE.ConeGeometry(.09,.14,4).rotateX(Math.PI/2).scale(.12,1,1).translate(0,0,-.24),'#ff8a3d'],[orb(.028,.02,.13,.012),'#14202f'],[orb(-.028,.02,.13,.012),'#14202f']]);

/* Hogesnelheidstrein, neus naar +z, spoor op y = 0. Een gladde huid over een reeks doorsneden. */
const roof=k=>k<.16?1:1-.74*((k-.16)/.84)**1.75, broad=k=>k<.3?1:1-.62*((k-.3)/.7)**2.3;
function coach(nose,long) {
  const zs=nose?Array.from({length:60},(_,i)=>long*(i/59)**.8):[0,.012,.03,.1,.101,long-.101,long-.1,long-.03,long-.012,long], SIDES=84, foot=.1, high=1.02, half=.42;
  const shape=z=>{ const k=nose?z/long:0, end=nose?Math.sqrt(Math.max(0,1-(Math.max(0,k-.9)/.1)**2)):Math.min(1,.965+Math.min(z,long-z)*1.2), t=foot+high*roof(k), m=foot+(t-foot)*(nose?.5-.16*smooth(.4,1,k):.5), up=(t-m)*end, down=(m-foot)*(nose?.25+.75*end:1);
    return { k,m,up:up+.004,down,w:half*broad(k)*(.12+.88*end) }; };
  const rings=zs.map(z=>{ const s=shape(z); return Array.from({length:SIDES},(_,i)=>{ const a=i/SIDES*tau, c=Math.cos(a), q=Math.sin(a); return [Math.sign(c)*Math.abs(c)**.55*s.w,s.m+Math.sign(q)*Math.abs(q)**.72*(q>0?s.up:s.down),z]; }); });
  // De kleur onthoudt alleen de plek op de huid (lengte, hoogte, zijkant); de lak zelf komt per beeldpunt in livery().
  const body=loft(rings,{ color:(x,y,z,nx)=>{ const { k,m,up,down }=shape(z); return [nose?k:2+z/long,(y-(m-down))/(up+down),Math.abs(nx)]; } });
  const list=[], wheels=nose?[.45,1.05]:[.42,1.02-.2,long-.82,long-.42];
  list.push([new THREE.BoxGeometry(.6,.1,long*(nose?.72:.98)).translate(0,.1,long*(nose?.36:.5)),'#1c2434']);
  for (const z of wheels) for (const s of [-1,1]) list.push([new THREE.CylinderGeometry(.085,.085,.05,18).rotateZ(Math.PI/2).translate(s*.33,.085,z),'#8793a5',{ gloss:.5 }]);
  if (!nose) for (const z of [.24,long-.24]) for (const s of [-1,1]) for (const e of [-.085,.085]) list.push([new THREE.BoxGeometry(.006,.62,.008).translate(s*.419,.62,z+e),'#9fb0c6']);
  const panes=[]; for (const s of [-1,1]) for (let i=0; i<(nose?2:7); i++) panes.push([new THREE.BoxGeometry(.012,.155,nose?.17:.2).translate(s*.419,.765,nose?.14+i*.22:.36+i*.297),'#ffd489']);
  return [join(list),join(panes),body];
}
const livery=()=>{ const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.3 });
  m.onBeforeCompile=sh=>{ sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`float k=vColor.r,h=vColor.g,w=max(fwidth(h),.004),e=max(fwidth(k),.003); bool car=k>1.5; if(car)k-=2.;
    #define ON(a,b,x,w) smoothstep(a-w,a+w,x)*smoothstep(b+w,b-w,x)
    vec3 c=mix(${L('#fdfdff')},${L('#cdd8e6')},smoothstep(.93,.97,h)*(car?1.:smoothstep(.16,.1,k)));
    float sweep=car?0.:smoothstep(.45,1.,k); c=mix(c,${L('#ee3f2c')},ON(.17,.29+.42*sweep,h,w)); c=mix(c,${L('#33405a')},smoothstep(.11+w,.11-w,h));
    float side=smoothstep(.35,.45,vColor.b); c=mix(c,${L('#0f1a30')},ON(.50,.80,h,w)*side*(car?ON(.055,.945,k,e):smoothstep(.27-.18*(h-.5)+e,.27-.18*(h-.5)-e,k)));
    if(!car){ float top=1.10-1.9*max(0.,k-.30), low=.62+.55*max(0.,k-.40); c=mix(c,${L('#0f1a30')},ON(.335+.12*(1.-h),.60,k,e)*smoothstep(low-w,low+w,h)); }
    diffuseColor.rgb=c;`); }; m.customProgramCacheKey=()=>'livery'; return m; };
const lampOf=()=>join([[new THREE.SphereGeometry(1,12,8).scale(1,.7,1),'#ffe08a']]);

let shapes;
export function tunnel(root,kit,item) {
  shapes ??= { headland:headland(),lowland:lowland(),beacon:beacon(),farm:farm(),village:village(),tree:tree(),ferry:ferry(),fish:minnow(),nose:coach(true,NOSE),car:coach(false,CAR),lamp:lampOf() };
  const { group,mesh,batch,sign }=kit, scene=root.parent, view={ width:8,height:8,dir:[0,0,1],look:[0,0,0],halo:'#6d8cff' };
  mood(root,{ sky:1.6,key:2.75,rim:1.5,skyColor:'#f2faff',groundColor:'#6d86b4',keyColor:'#fff0d2',rimColor:'#a9d8ff',from:[-1.5,8,9] });
  const all=group(root), glowBack=farGlow(root), paint=matte(), lacquer=matte({ roughness:.42 });
  const u={ speckles:speckles(),t:{value:0},len:{value:7},lamps:{value:0},lit:{value:1},eye:{value:V(0,5,14)},ends:{value:new THREE.Vector2(-A,9)},sea:{value:new THREE.Vector2(0,7)},boat:{value:new THREE.Vector4()},go:{value:new THREE.Vector2(1,0)},train:{value:new THREE.Vector4()} };
  const still=m=>{ m.frustumCulled=false; return m; };
  // Vlakken die meerekken met de zee: een rij kolommen, opnieuw gevuld zodra de lengte verandert.
  function sheet(cols,rows,extra,material,order=0) { material.side=THREE.DoubleSide;
    const g=new THREE.BufferGeometry(), n=(cols+1)*(rows+1), idx=[]; for (const [name,size] of Object.entries({ position:3,...extra })) g.setAttribute(name,new THREE.BufferAttribute(new Float32Array(n*size),size));
    for (let i=0; i<cols; i++) for (let j=0; j<rows; j++) { const p=i*(rows+1)+j, q=p+rows+1; idx.push(p,p+1,q,p+1,q+1,q); } g.setIndex(idx); const m=still(mesh(all,g,material)); m.renderOrder=order;
    return { g,fill(fn) { const list=Object.keys(g.attributes).filter(k=>k==='position'||k in extra); for (let i=0,k=0; i<=cols; i++) for (let j=0; j<=rows; j++,k++) { const v=fn(i,j); list.forEach((name,q)=>g.attributes[name].array.set(v[q],k*g.attributes[name].itemSize)); } for (const name of list) g.attributes[name].needsUpdate=true; } };
  }
  const EA=26, SEA=110, EB=26, cross=sheet(EA+SEA+EB+2,1,{ skin:4,top:1 },cut(u,false)), end=sheet(24,1,{ skin:4,top:1 },cut(u,true)), glassy=sheet(SEA,1,{ top:1 },pane(u),5);
  const water=sheet(SEA,18,{ shore:2 },surface(u)), floor=sheet(SEA,16,{},seabed(u));
  still(mesh(all,new THREE.PlaneGeometry(1,1.8).translate(.5,-.9,-D+.01),deep(u)));
  const GRASS=[...col('#6fb344'),.07], SAND=[...col('#f0d596'),.10], skirtOf=(top,skin)=>j=>[j?top:LOW,skin];
  end.fill((i,j)=>{ const z=-D*(1-i/24), y=topA(-A,z); return [[-A,j?y:LOW,z],GRASS,[y]]; });
  // Tunnelbuis met vloer en spoor.
  const tilt=Math.asin(C/R), tube=[], tubeIdx=[], ARC=40; for (let i=0; i<=ARC; i++) { const a=-tilt+(Math.PI+2*tilt)*i/ARC; for (const x of [0,1]) tube.push(x,TY+R*Math.cos(a),-C-R*Math.sin(a)); if (i<ARC) tubeIdx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2); }
  const pipe=new THREE.BufferGeometry(); pipe.setAttribute('position',new THREE.Float32BufferAttribute(tube,3)); pipe.setIndex(tubeIdx); still(mesh(all,pipe,bore(u)));
  const track=group(all,0,0,0), slab=(c,y,z,h,d)=>still(mesh(track,new THREE.BoxGeometry(1,h,d).translate(.5,y,z),c));
  slab('#a3a6b4',(RAIL-.04+TY-.86)/2,-.55,RAIL-.04-TY+.86,1.09); for (const z of [-.2,-.76]) slab(new THREE.MeshStandardMaterial({ color:'#f2e2c4',roughness:.3 }),RAIL-.02,z,.045,.04);
  const lid=new THREE.Shape(Array.from({ length:ARC+1 },(_,i)=>{ const a=-tilt+(Math.PI+2*tilt)*i/ARC; return new THREE.Vector2(C+R*Math.sin(a),R*Math.cos(a)); }));
  const plug=mesh(all,new THREE.ShapeGeometry(lid).rotateY(Math.PI/2),new THREE.MeshBasicMaterial({ color:'#33261f',side:THREE.DoubleSide }),0,TY,0);

  // Beginland met vuurtoren op de kaap.
  const near=group(all), chalk=turf(true); mesh(near,shapes.headland,chalk); mesh(near,shapes.farm,paint);
  const tower=group(near), glow=(size,color,power)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({ map:blotTexture(),color,transparent:true,depthWrite:false,opacity:power,blending:THREE.AdditiveBlending })); s.scale.set(size,size,1); return s; };
  mesh(tower,shapes.beacon,paint).rotation.y=-.45; blot(tower,.62,.55,'#1d3a16',.5,.05); const beam=glow(1.3,'#ffe6a0',.6); beam.position.y=1.79; tower.add(beam);
  const over=group(all); mesh(over,shapes.lowland,turf(false)); mesh(over,shapes.village,paint);
  const TREES=[[-1.95,-1.75,1.05],[-1.1,-2.75,1.2],[-.72,-2.95,.95],[-.95,-.85,.75],[-1.9,-2.95,1.1],[-.35,-1.05,.7]], GROVE=[[1.45,-1.12,.8],[2.25,-.95,1],[2.3,-2.35,1.15],[1.35,-3.0,1.05],[.95,-1.95,.75],[2.3,-3.05,1.2],[1.3,-.4,.7],[2.2,-.35,.8]];
  const wood=(parent,list,y)=>batch(parent,shapes.tree,paint,list.length).update(list.length,(o,i)=>{ const [x,z,s]=list[i]; o.position.set(x,y(x,z)-.03,z); o.rotation.y=i*2.1; o.scale.setScalar(s*.8); return ['#5fae48','#7cc255','#4b9a4a'][i%3]; });
  wood(near,TREES,topA); wood(over,GROVE,(x,z)=>topB(x-coastB(z),z));
  const boat=group(all); mesh(boat,shapes.ferry,paint);
  const fish=batch(all,shapes.fish,matte({ emissive:'#ff7a26',emissiveIntensity:.4 }),7);

  // Trein met twee neuzen. Hij rijdt heen en weer en blijft altijd tussen de einden van het blok.
  const train=group(all,0,RAIL,-C-.03), shine0=new THREE.MeshBasicMaterial({ vertexColors:true }), front=group(train), tail=group(train); front.rotation.y=Math.PI/2; const skin=livery(); tail.rotation.y=-Math.PI/2;
  for (const g of [front,tail]) { mesh(g,shapes.nose[0],lacquer); mesh(g,shapes.nose[2],skin); mesh(g,shapes.nose[1],shine0); }
  const cars=batch(train,shapes.car[0],lacquer,6), panes=batch(train,shapes.car[1],shine0,6), hulls=batch(train,shapes.car[2],skin,6);
  const beams=[front,tail].map(g=>{ const s=glow(1.15,'#fff0c8',.0); s.position.set(-.1,.34,NOSE+.05); g.add(s); return s; });
  const bulbs=batch(all,shapes.lamp,shine0,MOST), halos=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#ffad4d',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.75 }),MOST); still(halos).count=0; halos.renderOrder=6; all.add(halos);
  const marks=[]; if (item.signs) for (const [m,x,y,s,c,far] of [['+',-1.42,.22,.54,'#d8caa8'],['×',-.72,-.72,.54,'#d8caa8'],['÷',1.3,-.42,.6,'#d8caa8',true]]) marks.push([sign(all,c,m,x,y,-.022,s,.07),x,far]);

  const walk=follow(5), o=new THREE.Object3D(); let n=0, len=3.8, seen='', phase=.35, boxes=[], count=0;
  function rebuild() {
    const jut=clamp(len*.27,.3,HEAD); chalk.jut.value=jut/HEAD;
    const west=z=>jut*cape(z), east=z=>len+coastB(z);
    const column=i=>{ if (i<=EA) { const x=-A+A*i/EA; return [x,topA(x,0),GRASS]; }
      if (i<=EA+SEA+1) { const k=(i-EA-1)/SEA, x=.01+(east(0)-.01)*k; return [x,Math.min(0,bed(x-west(0),east(0)-x,x,0)),SAND]; }
      const d=(B-coastB(0))*(i-EA-SEA-1)/(EB+1); return [east(0)+d,topB(d,0),d<.3?SAND:GRASS]; };
    cross.fill((i,j)=>{ const [x,y,skin]=column(i); return [[x,j?y:LOW,0],skin,[y]]; });
    glassy.fill((i,j)=>{ const [x,y]=column(EA+1+i); return [[x,j?0:y,0],[y]]; });
    const across=(i,z,a,b)=>west(z)-a+(east(z)-west(z)+a+b)*i/SEA;
    water.fill((i,j)=>{ const z=-D*(1-j/18), x=j===18?column(EA+1+i)[0]:across(i,z,.3,.06); return [[x,0,z],[x-west(z),east(z)-x]]; });
    floor.fill((i,j)=>{ const z=-D*(1-j/16), x=j===16?column(EA+1+i)[0]:across(i,z,.2,.02); return [[x,Math.min(.0,bed(x-west(z),east(z)-x,x,z)),z]]; }); floor.g.computeVertexNormals();
    over.position.x=len; tower.position.set(jut*.52,topA(HEAD*.52,-2.3)-.05,-2.3); for (const [m,x,far] of marks) m.position.x=x+(far?len:0);
    u.len.value=len; u.ends.value.set(-A,len+B); u.sea.value.set(0,len); track.position.x=-A; track.scale.x=A+len+B; plug.position.x=len+B-.01;
    boxes=[[-A,0,LOW,1.5,-D,0],[len,len+B,LOW,1.35,-D,0],[len+1.1,len+1.2,1,2.75,-2,-1.9],[jut*.52-.25,jut*.52+.25,1,3.35,-2.5,-2.1]];
  }
  /* Vult het vrije stuk beeld, ook smal of heel breed: dan draait het model verder van je af. */
  const spin=new THREE.Quaternion(), p=V(), mid=V(), euler=new THREE.Euler(0,0,0,'XYZ');
  scene.onBeforeRender=(r,s,cam)=>{
    const d=cam.position.length(), tall=2*Math.tan(cam.fov*Math.PI/360)*d, v=cam.view?.enabled&&cam.view;
    let w=tall*cam.aspect*.90, h=tall*.86, up=0, aside=0;
    if (v) { const H=v.fullHeight, cx=v.fullWidth/2-v.offsetX, cy=H/2-v.offsetY, wide=2*Math.min(cx,v.fullWidth-cx)-30, high=2*Math.min(cy,H-cy)-30; w=tall*wide/H; h=tall*high/H; if (item.signs) { if (cx>v.fullWidth*.55) { w*=.92; h*=.80; up=tall*.03; aside=tall*.018; } else { h*=.94; up=tall*.028; } } }
    const a=w/h, turn=.50+.48*smooth(1.5,.55,a)+.05*smooth(.6,.35,a)+.34*smooth(9,24,len)*smooth(.5,1.3,a), nod=.31+.14*smooth(1.3,.5,a)+.10*smooth(.6,.35,a);
    spin.setFromEuler(euler.set(nod,turn,0));
    mid.set(len/2,-1,-D/2); let scale=1e-3;
    for (let i=0; i<18; i++) { let l=1e9,q=-1e9,b=1e9,t=-1e9;
      for (const x of boxes) for (let c=0; c<8; c++) { p.set(x[c&1],x[2+(c>>1&1)],x[4+(c>>2)]).sub(mid).applyQuaternion(spin).multiplyScalar(scale); const near=Math.max(.3,1-p.z/d); l=Math.min(l,p.x/near); q=Math.max(q,p.x/near); b=Math.min(b,p.y/near); t=Math.max(t,p.y/near); }
      p.set((l+q)/2/scale,(b+t)/2/scale,0).applyQuaternion(o.quaternion.copy(spin).invert()); mid.add(p); scale*=Math.min(w/(q-l),h/(t-b),1e4); }
    all.quaternion.copy(spin); all.scale.setScalar(scale); all.position.copy(mid).applyQuaternion(spin).multiplyScalar(-scale); all.position.x+=aside; all.position.y+=up; all.updateMatrixWorld(true);
    u.eye.value.copy(cam.position); all.worldToLocal(u.eye.value);
  };
  rebuild();
  return {
    ...view,
    set(v) { n=v; walk.set(tamed(v,160,MOST)); },
    update(t,dt) {
      glowBack(); const now=walk.step(dt), big=n>160?n:now, want=n?1.05+26.5*big/(big+82):3.8, before=len; len+=(want-len)*glide(dt,5); if (Math.abs(want-len)<.004) len=want;
      if (len!==before) rebuild();
      u.t.value=t; count=n?Math.max(1,Math.round(now)):0; u.lamps.value=count;
      const jut=chalk.jut.value*HEAD, key=count+'/'+len.toFixed(3), T=A+len+B;
      if (key!==seen) { seen=key; const gap=len/Math.max(1,count), s=Math.min(.062,gap*.3), wide=Math.min(.62,.12+gap*.9);
        bulbs.update(count,(q,i)=>{ q.position.set(gap*(i+.5),TY+.895,.012); q.scale.setScalar(s); });
        halos.count=count; for (let i=0; i<count; i++) { o.position.set(gap*(i+.5),TY+.88,.06); o.rotation.set(0,0,0); o.scale.set(wide,wide,1); o.updateMatrix(); halos.setMatrixAt(i,o.matrix); } halos.instanceMatrix.needsUpdate=true; }
      // Trein.
      const more=clamp(Math.floor((T*.80-2*NOSE)/STEP),0,3), half=NOSE+more*STEP/2+.02, from=-A+half+.18, to=len+B-half-.18, room=Math.max(0,to-from);
      phase+=dt*Math.min(.42,1/(room+.1)); const x=from+room*(.5-.5*Math.cos(phase)), speed=dt?Math.sin(phase):1;
      train.position.x=x; front.position.x=more*STEP/2+.02; tail.position.x=-front.position.x;
      for (const b of [cars,panes,hulls]) b.update(more,(q,i)=>{ q.position.x=(i-more/2)*STEP+.025; q.rotation.y=Math.PI/2; });
      const ahead=smooth(0,.35,speed), behind=smooth(0,.35,-speed); beams[0].material.opacity=.85*ahead; beams[1].material.opacity=.85*behind; u.train.value.set(x-half,x+half,behind,ahead);
      // Veerboot vaart rustig een lang rondje.
      const size=clamp((len-.35)*.2,.16,.6)*(1-.35*smooth(12,24,len)), tight=1-smooth(3.2,5.6,len), a=clamp((len-.25-jut*.8)/2-1.5*size-.12,.03,2.6)*(1-.45*tight), b=Math.min(.42,a*.5), w=t*.16/Math.max(.6,a*.55)+1.9, sx=-a*Math.sin(w), sz=b*Math.cos(w), sl=Math.hypot(sx,sz)||1;
      // In een smalle zee vaart hij vooraan bij de overkant, anders staat de kaap ervoor.
      boat.position.set((len-.25+jut*.8)/2+.12*len*tight+a*Math.cos(w),.012*Math.sin(t*1.1)-.01,-1.25+.67*tight+b*Math.sin(w)); boat.rotation.set(.014*Math.sin(t*.9),Math.atan2(sx,sz),.02*Math.sin(t*1.3)); boat.scale.setScalar(size); u.boat.value.set(boat.position.x,boat.position.z,size,0); u.go.value.set(sx/sl,sz/sl);
      const free=len-2.9; fish.update(free>0?7:0,(q,i)=>{ const c=t*(.16+.05*rnd(i))+i*.5, g=Math.min(1,free/1.5), k=.30+.4*g; q.position.set(1.15+free*clamp(.34+.05*(i%4)+.03*rnd(i+3))+k*Math.cos(c),-.62-.09*(i%3)-.05*rnd(i+8),-.62-.1*(i%2)+.26*Math.sin(c)); q.rotation.set(0,Math.atan2(-k*Math.sin(c),.26*Math.cos(c))+.12*Math.sin(t*5+i),0); q.scale.setScalar((.55+.25*rnd(i+5))*g); });
      beam.material.opacity=.5+.25*Math.sin(t*.9);
    },
  };
}
