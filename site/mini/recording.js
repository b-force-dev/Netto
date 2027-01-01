/* Een gouden microfoon in een donkere studio. De woorden lopen er als een lint omheen, regel onder regel, zodat je ze kunt lezen: hoe meer woorden,
   hoe meer regels en hoe sneller. Bij één woord is het zo stil dat er een spin intrekt; bij duizenden raakt het lint los en waait de bladmuziek weg, daarna het schuim van de
   wand en de hele studio, tot de woorden een sterrenstelsel zijn. Eén eenheid is ongeveer vier centimeter. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { tau } from './kit.js';
import { HEX, dome, grit, lens } from './optics.js';

const mix=(a,b,k)=>a+(b-a)*k, WALL=-9.5, FLOOR=-7.2, MOST=1900, TIP=.41, GOLD='#ffc163', INK='#1a1526', STEEL='#a9adbd', LACQUER='#2a1f45';

// Wat er in blank metaal spiegelt: een grote warme lamp, een roze strook en een paarse kamer. Glans per punt (vGloss) is hier hoe metaalachtig het is.
const ROOM=`${HEX} uniform float uHeat; float strip(float a,float c,float w){ float d=abs(mod(a-c+3.14159,6.28318)-3.14159); return smoothstep(w,w*.45,d); }
  vec3 gleam(vec3 r){ float a=atan(r.x,r.z); vec3 c=mix(hex(26.,10.,30.),hex(120.,46.,96.),smoothstep(-.5,1.,r.y)); c+=hex(255.,60.,120.)*.35*smoothstep(.3,-.9,r.y);
    c+=hex(255.,228.,184.)*3.4*strip(a,-.80,.26)*smoothstep(-.25,.0,r.y)*smoothstep(.95,.72,r.y); c+=hex(255.,70.,140.)*1.5*strip(a,1.75,.30)*smoothstep(-.7,-.3,r.y)*smoothstep(.9,.5,r.y); c+=hex(120.,90.,255.)*1.1*strip(a,-2.3,.35)*smoothstep(-.8,-.2,r.y); return c; }\n`;
function metal(u,{ key='',glsl='',options={} }={}) {
  const m=matte({ roughness:.55,...options }), base=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ base(s,r); Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vL; varying vec2 vU;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position; vU=uv;'); 
    s.fragmentShader=`varying vec3 vL; varying vec2 vU; ${ROOM}`+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float shiny=vGloss; vec3 lift=vec3(0.); ${glsl}
      vec3 back=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix); float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
      totalEmissiveRadiance+=gleam(back)*mix(vec3(.05+.35*rim),diffuseColor.rgb*(1.+.6*rim),shiny)+lift; diffuseColor.rgb*=1.-.86*shiny;`); };
  m.customProgramCacheKey=()=>'studio'+key; return m;
}

/* ---------- de microfoon ---------- */
const flat=g=>{ if (!g.attributes.uv) g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2)); return g; };
const body=signs=>flat(bake((g,{ lathe,disc,ring,box,ball,sign,rod })=>{
  shine(lathe(g,LACQUER,[[0,-2.62],[.36,-2.62],[.47,-2.58],[.55,-2.44],[.70,-1.80],[.735,-1.60],[.735,.05],[.76,.10],[0,.10]],64),.10);
  for (const [y,r,h,c] of [[.16,.875,.14,GOLD],[.27,.90,.07,'#ffd98a'],[.05,.80,.08,GOLD],[-1.72,.748,.06,GOLD],[-2.44,.60,.07,GOLD]]) shine(disc(g,c,0,y,0,r,h,r,64),1);
  shine(disc(g,STEEL,0,-2.76,0,.27,.30,.30,32),1); shine(disc(g,INK,0,-3.02,0,.20,.40,.24,24),.3);
  // Een rond plaatje met een schakelaar aan de voorkant.
  const front=.735; for (const [x,y,w] of [[0,-.28,.17]]) { const d=shine(disc(g,GOLD,x,y,front,w,.05,w,36),1); d.rotation.x=Math.PI/2; const e=shine(disc(g,INK,x,y,front+.03,w*.74,.02,w*.74,36),.2); e.rotation.x=Math.PI/2; const v=shine(disc(g,GOLD,x,y,front+.045,.045,.02,.045,20),1); v.rotation.x=Math.PI/2; }
  shine(box(g,INK,0,-1.36,front-.01,.26,.10,.05,.02),.2); shine(ball(g,GOLD,.05,-1.36,front+.03,.035),1);
  if (signs) for (const [m,x,y] of [['+',-.36,-2.06],['×',0,-2.08],['=',.36,-2.06]]) { const a=x/.66, s=sign(g,GOLD,m,.665*Math.sin(a),y,.665*Math.cos(a)+.005,.25,.05); s.rotation.set(.22,a,0,'YXZ'); s.traverse(q=>q.isMesh&&shine(q,1)); }
}));
// De kooi: een geweven rooster met gouden banden eromheen en eroverheen.
const R=.86, DOME=1.62, cage=()=>{ const p=[]; for (let i=0; i<=10; i++) p.push(new THREE.Vector2(R,.30+i/10*(DOME-.30))); for (let i=1; i<=16; i++) { const a=i/16*Math.PI/2; p.push(new THREE.Vector2(Math.max(.0001,R*Math.cos(a)),DOME+.92*Math.sin(a))); } const g=new THREE.LatheGeometry(p,72); g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1),1)); return g; };
const bands=()=>flat(bake((g,{ ring,curve })=>{ shine(ring(g,GOLD,0,DOME,0,R+.012,.045),1).rotation.x=Math.PI/2; const arc=[]; for (let i=0; i<=18; i++) { const a=i/18*Math.PI; arc.push([(R+.012)*Math.cos(a),DOME+.93*Math.sin(a),0]); } shine(curve(g,GOLD,arc,.05),1); for (const s of [-1,1]) shine(curve(g,GOLD,[[s*(R+.012),DOME,0],[s*(R+.012),1,0],[s*(R+.012),.3,0]],.05),1); }));
const MESH=`{ vec2 q=vL.y>${(DOME+.02).toFixed(2)}?vL.xz*15.5+.5:vec2(vU.x*84.,vL.y*15.5); vec2 e=abs(fract(q)-.5), w=fwidth(q); float fine=clamp(1.35-max(w.x,w.y)*2.1,0.,1.); vec2 wire=smoothstep(vec2(.255),vec2(.255)+w+.03,e); float k=max(wire.x,wire.y);
    float over=step(.5,fract((floor(q.x+.5)+floor(q.y+.5))*.5+.01)); float lit=mix(wire.x,wire.y,over); vec2 round=(fract(q+.5)-.5)*2.; vec3 bend=vec3(wire.x>wire.y?round.x:0.,wire.y>=wire.x?round.y:0.,0.); normal=normalize(normal+fine*bend*.75*k);
    float hole=(1.-k)*fine+(1.-fine)*.42; vec3 eye=normalize(vViewPosition); float inner=smoothstep(.45,1.,abs(dot(normal,eye))); diffuseColor.rgb=mix(hex(255.,190.,92.),hex(20.,8.,22.),hole*.97); shiny=1.-hole*.95;
    vec3 hot=mix(hex(255.,64.,10.),hex(255.,236.,190.),smoothstep(.55,1.,uHeat)); lift+=hot*uHeat*(hole*3.4+.55*(1.-hole))*(.35+inner); lift+=hex(255.,120.,50.)*hole*.05*inner; }`;
// De ophanging: twee ringen met elastiek kruislings ertussen, aan een arm op een statief.
const hanger=()=>flat(bake((g,{ ring,rod,disc,curve,box,ball })=>{
  for (const y of [-.52,-1.62]) shine(ring(g,STEEL,0,y,0,1.22,.055),1).rotation.x=Math.PI/2;
  for (let i=0; i<4; i++) { const a=tau*(i+.5)/4; shine(rod(g,STEEL,[1.22*Math.sin(a),-.52,1.22*Math.cos(a)],[1.22*Math.sin(a),-1.62,1.22*Math.cos(a)],.035),1); }
  for (let i=0; i<12; i++) { const a=tau*i/12, b=a+tau/24, up=i%2; rod(g,'#d8405f',[1.22*Math.sin(a),-.52,1.22*Math.cos(a)],[.78*Math.sin(b),-1.0-.14*up,.78*Math.cos(b)],.02); rod(g,'#d8405f',[1.22*Math.sin(a+.26),-1.62,1.22*Math.cos(a+.26)],[.78*Math.sin(b),-1.0-.14*up,.78*Math.cos(b)],.02); }
  shine(ring(g,INK,0,-1.07,0,.76,.05),.3).rotation.x=Math.PI/2;
  const J=[1.95,-1.95,-1.05]; shine(rod(g,INK,[.92,-1.62,-.80],J,.09),.35); shine(ball(g,GOLD,...J,.17),1); const k=shine(disc(g,INK,J[0]+.02,J[1],J[2]+.22,.17,.16,.17,20),.4); k.rotation.x=Math.PI/2;
  shine(rod(g,STEEL,J,[J[0],FLOOR+.25,J[2]],.075),1); shine(rod(g,INK,[J[0],-4.4,J[2]],[J[0],FLOOR+.25,J[2]],.12),.4); shine(disc(g,GOLD,J[0],-4.4,J[2],.16,.18,.16,24),1);
  for (let i=0; i<3; i++) { const a=.4+i*tau/3; shine(rod(g,INK,[J[0],FLOOR+.75,J[2]],[J[0]+1.7*Math.sin(a),FLOOR+.08,J[2]+1.7*Math.cos(a)],.08),.4); }
  curve(g,'#120d1c',[[0,-3.15,0],[.12,-3.9,.05],[.9,-4.5,-.3],[1.75,-3.6,-.82],[2.12,-4.6,-1.0],[1.9,-5.8,-.9],[2.4,FLOOR+.1,.2],[4.6,FLOOR+.08,1.4],[9,FLOOR+.08,1.2]],.055);
}));

/* ---------- de studio ---------- */
const foam=()=>{ // een tegel met vijf bij vijf punten; de dalen zijn donker
  const N=5, W=2, H=.40, s=W/N, p=[], c=[], add=(a,b,d,ca,cb,cd)=>{ p.push(...a,...b,...d); for (const q of [ca,cb,cd]) c.push(q,q,q); };
  for (let i=0; i<N; i++) for (let j=0; j<N; j++) { const x=-W/2+i*s, y=-W/2+j*s, t=[x+s/2,y+s/2,H], q=[[x,y,.04],[x+s,y,.04],[x+s,y+s,.04],[x,y+s,.04]]; for (let k=0; k<4; k++) add(q[k],q[(k+1)%4],t,.16,.16,1); }
  const e=W/2, b=[[-e,-e,-.12],[e,-e,-.12],[e,e,-.12],[-e,e,-.12]], f=b.map(q=>[q[0],q[1],.04]); add(b[0],b[2],b[1],.5,.5,.5); add(b[0],b[3],b[2],.5,.5,.5); for (let k=0; k<4; k++) { const n=(k+1)%4; add(b[k],b[n],f[n],.3,.3,.4); add(b[k],f[n],f[k],.3,.4,.4); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.computeVertexNormals(); return g;
};
const BOOTH=[3.1,1.4,8.2,4.4]; // het raam van de regiekamer: midden en maten
const window_=()=>bake((g,{ box })=>{ const [x,y,w,h]=BOOTH; for (const s of [-1,1]) { box(g,'#3a2417',x,y+s*(h/2+.16),0,w+.9,.34,.6,.05); box(g,'#3a2417',x+s*(w/2+.16),y,0,.34,h+.1,.6,.05); } box(g,'#24160f',x,y-h/2-.38,.25,w+1.3,.16,.8,.04); box(g,'#2c1b16',x,y+.1,-.34,w+4.6,h+5.2,.1); for (let i=0; i<17; i++) for (const s of [-1,1]) box(g,i%2?'#3b241b':'#34201a',x+(i-8)*.76,y+s*(h/2+1.35),-.22,.73,2.1,.12,.03); });
const GLASS=`varying vec2 q; uniform float uTime, uDim; ${HEX} float h(float n){ return fract(sin(n*127.1+11.7)*43758.5453); }
  void main(){ vec2 p=q*vec2(${BOOTH[2]},${BOOTH[3]}); vec3 c=mix(hex(12.,66.,84.),hex(10.,22.,52.),smoothstep(-1.4,2.2,p.y)); c+=hex(60.,214.,206.)*.34*exp(-dot(p-vec2(.9,.6),p-vec2(.9,.6))*.40); c+=hex(255.,176.,96.)*.55*exp(-dot(p-vec2(3.3,.2),p-vec2(3.3,.2))*2.2);
    c*=mix(.35,1.,smoothstep(-.9,-.7,p.y)); 
    for (int i=0; i<46; i++) { float k=float(i), b=.5+.5*sin(uTime*(.6+h(k+7.)*1.7)+k*4.); vec2 m=vec2((h(k)-.5)*7.8,-1.9+h(k+40.)*1.5); float r=.09+.16*h(k+3.)*h(k+3.), d=length(p-m); vec3 t=h(k+9.)<.5?hex(255.,170.,70.):h(k+9.)<.72?hex(255.,64.,70.):h(k+9.)<.9?hex(90.,230.,190.):hex(255.,220.,190.); c+=t*(.24+.50*b)*(smoothstep(r,r*.82,d)*.7+.3*smoothstep(r*1.02,r*.9,d)*smoothstep(r*.7,r*.95,d)); }
    for (int i=0; i<2; i++) { vec2 m=vec2(float(i)*5.4-2.7,1.15), e=abs(p-m)-vec2(.62,.86); c*=mix(.25,1.,smoothstep(-.12,.10,max(e.x,e.y))); c+=hex(90.,220.,214.)*.12*smoothstep(.10,.0,abs(length(p-m+vec2(0.,.28))-.36)); }
    c+=hex(255.,130.,170.)*.07*smoothstep(.25,.0,abs(p.x*.7-p.y+1.8)-.35); gl_FragColor=vec4(c*uDim,1.);
    #include <colorspace_fragment>
  }`;
// Muziekstandaard met tekstvellen.
const stand=()=>bake((g,{ rod,box,disc })=>{ const c='#2a2436'; rod(g,c,[0,-.4,0],[0,FLOOR+4.0,0],.06); rod(g,c,[0,FLOOR+4.0,0],[0,FLOOR+.7,0],.09); for (let i=0; i<3; i++) { const a=i*tau/3; rod(g,c,[0,FLOOR+.9,0],[1.3*Math.sin(a),FLOOR+.06,1.3*Math.cos(a)],.06); } const t=box(g,c,0,.55,.05,3.0,2.0,.06,.02); t.rotation.x=-.30; const l=box(g,c,0,-.42,.42,3.0,.08,.34,.02); l.rotation.x=-.30; });
function scribble() { // regels die op handschrift lijken
  const c=document.createElement('canvas'); c.width=256; c.height=340; const x=c.getContext('2d'); x.fillStyle='#f8edda'; x.fillRect(0,0,256,340); x.strokeStyle='#3b2f55'; x.lineWidth=3; x.lineCap='round';
  for (let j=0; j<11; j++) { let a=26; const end=150+80*rnd(j*7); while (a<end) { const w=16+34*rnd(a+j*13); x.beginPath(); for (let i=0; i<=w; i+=2) { const y=38+j*26+Math.sin(i*.9+j)*4.5*(rnd(j*31+(i>>2)+a)+.25); i?x.lineTo(a+i,y):x.moveTo(a,y); } x.stroke(); a+=w+10; } }
  x.strokeStyle='#d8405f'; x.beginPath(); x.ellipse(110,92,62,16,-.03,0,tau); x.stroke(); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t;
}

/* ---------- de woorden ---------- : lichtletters op één plaatje; de plek van elk woord rekent de videokaart uit. */
const SAY=['yo','word','beat','flow','rhyme','fast','mic','loud','again','verse','hook','listen','bass','tongue','never','stop','quick','breath','hey','louder','rap','twist','spit','what','drop','more','keep up','snap','loop','line','uh','go'];
let glyphs, sheet;
function letters() {
  if (glyphs) return glyphs; const c=document.createElement('canvas'), W=256, H=80; c.width=W*4; c.height=H*8; const x=c.getContext('2d'), wide=[]; x.textAlign='center'; x.textBaseline='middle';
  SAY.forEach((w,i)=>{ const X=(i%4+.5)*W, Y=((i>>2)+.5)*H; x.font='italic 800 52px Archivo, "Segoe UI", system-ui, sans-serif'; const m=Math.min(1,224/x.measureText(w).width); wide.push(x.measureText(w).width*m/W); x.save(); x.translate(X,Y); x.scale(m,1); x.fillStyle='#fff'; x.shadowColor='rgba(255,255,255,.5)'; x.shadowBlur=9; x.fillText(w,0,0); x.restore(); });
  const t=new THREE.CanvasTexture(c); t.anisotropy=4; return glyphs={ map:t,wide };
}
const WIDE=2.65, LINE=1.42; // plaats voor één woord, in letterhoogtes
const PATH=`uniform float uFlow, uBase, uShow, uTurns, uSize, uTime, uStar, uOpen, uReach, uLoose, uRow, uMid, uRound; attribute vec3 aRnd; varying vec2 vQ; varying vec3 vC; varying float vA, vCell;
  // Het lint: regels die naar rechts aflopen, met het middelste woord recht voor de kijker.
  vec3 ribbon(float i){ float at=i-(uShow+1.)*.5, a=at*uRow/uRound; return vec3(sin(a)*uRound,uMid-a/6.2831853*uRow*${(LINE/WIDE).toFixed(4)},cos(a)*uRound); }
  // Los van het lint: van rechts vooraan, om de microfoon heen, steeds dichterbij en dan het rooster in. De schijf helt naar ons toe.
  vec3 along(float q, vec3 r){ float a=.55+uTurns*6.2831853*(1.-q); float out1=pow(1.-q,.86); float rad=.70+(uReach-.70)*out1; float wide=uOpen*rad; rad+=(r.y-.5)*wide*.55; a+=uStar*.9*sin(a*2.-rad*1.35+.6)*.42; float y=(r.x-.5)*wide*.30+.16*sin(a*2.+uTime*.7)*out1; return vec3(sin(a)*rad,y,cos(a)*rad); }\n`;
function stream(u,parent) {
  const { map,wide }=letters(), g=new THREE.InstancedBufferGeometry(), q=new THREE.PlaneGeometry(1,1,8,1), r=new Float32Array(MOST*3); g.index=q.index; g.attributes.position=q.attributes.position; g.attributes.uv=q.attributes.uv; g.attributes.normal=q.attributes.normal; for (let i=0; i<r.length; i++) r[i]=rnd(i*1.7+3); g.setAttribute('aRnd',new THREE.InstancedBufferAttribute(r,3)); g.instanceCount=0;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:{ ...u,uMap:{ value:map },uWide:{ value:wide } },transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,side:THREE.DoubleSide,
    vertexShader:`${HEX} ${PATH} uniform float uWide[32], uStreak, uGlow; float h(float n){ return fract(sin(n*12.9898+4.1)*43758.5453); }
      void main(){ float i=float(gl_InstanceID), q=(i+uFlow)/uShow, id=mod(i-uBase,1024.); vCell=id<.5?0.:floor(h(id)*31.99); float w=uWide[int(vCell)]; vec3 r=vec3(h(id+.3),h(id+.6),h(id+.9));
        float x=i+uFlow; vec3 a=mix(ribbon(x),along(q,r),uLoose); float size=uSize*mix(clamp(.56/max(w,.1),.68,1.35),.86+.28*r.z,uLoose), grow=mix(clamp(x,0.,1.)*clamp(uShow+1.-x,0.,1.),smoothstep(0.,.045,q)*smoothstep(1.,.955,q),uLoose); 
        // Het woord buigt mee met de baan.
        float along1=position.x*size*4.*max(w+.06,.2)*uStreak; vec3 o=normalize(vec3(a.x,0.,a.z)); float R=max(length(a.xz),.4), t=-along1/R; mat2 rot=mat2(cos(t),-sin(t),sin(t),cos(t)); vec3 p=vec3(rot*a.xz,a.y).xzy; p.y+=position.y*size*1.25*grow*mix(1.,.55,clamp(uStreak-1.,0.,1.));
        p.xz=mix(a.xz,p.xz,grow); vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float side=(modelViewMatrix*vec4(o,0.)).z; vQ=vec2((side>0.?-position.x:position.x)*(w+.06)+.5,position.y+.5); 
        float k=r.x; vC=k<.50?hex(255.,226.,170.):k<.72?hex(255.,150.,96.):k<.88?hex(255.,112.,168.):hex(176.,150.,255.); vA=grow*uGlow*mix(smoothstep(.22,.55,side),mix(1.,.62,step(side,0.)),uLoose); }`,
    fragmentShader:`uniform sampler2D uMap; uniform float uStreak, uLoose; varying vec2 vQ; varying vec3 vC; varying float vA, vCell; void main(){ vec2 c=vec2(mod(vCell,4.),floor(vCell/4.)); vec2 at=vec2((c.x+clamp(vQ.x,.0,1.))/4.,1.-(c.y+1.-vQ.y)/8.); float s=clamp((uStreak-1.)*.8,0.,1.), a=texture2D(uMap,at).a; vec2 e=(vQ-.5)*2.; float beam=exp(-e.y*e.y*9.)*max(0.,1.-e.x*e.x*1.4); a=mix(a,beam*.9,s); // Op het lint zijn het scherpe letters met een donkere rand, zodat ze ook voor het goud leesbaar blijven.
      float ink=smoothstep(.52,.72,a), rim=smoothstep(.02,.34,a); vec3 neon=mix(vC,vec3(1.),a*a*.22)*a*1.05, sharp=mix(vC*.10*rim,mix(vC,vec3(1.),.25),ink); gl_FragColor=vec4(mix(sharp,neon,uLoose),1.);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*vA,mix(max(ink,rim*.82),0.,uLoose)*vA); }` })); m.frustumCulled=false; m.renderOrder=6; parent.add(m); return m;
}
const HEAVEN=`${HEX} uniform float uTime, uStar; uniform sampler2D uGrit; vec3 heaven(vec3 d){ vec3 sp=d*30., id=floor(sp); float b=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453), e=fract(b*91.7), star=smoothstep(.09,.0,length(fract(sp)-.3-.4*vec3(e,fract(e*37.),fract(e*71.)))/(.5+b*b))*step(.5,b);
  vec2 q=vec2(atan(d.x,-d.z)*.3,d.y*.9); float n=texture2D(uGrit,q).r*.6+texture2D(uGrit,q*2.3+.3).g*.4, m=smoothstep(.45,.72,n); vec3 c=mix(hex(14.,6.,34.),hex(40.,12.,62.),smoothstep(-.6,.6,d.y)); c+=hex(190.,40.,120.)*m*.34+hex(90.,60.,220.)*smoothstep(.5,.75,texture2D(uGrit,q*1.4+.6).g)*.25; return c+vec3(1.,.92,.9)*star*.95; }`;

let made;
export function recording(root,kit,item) {
  made??={ cage:cage(),bands:bands(),hanger:hanger(),foam:foam(),frame:window_(),stand:stand(),page:new THREE.PlaneGeometry(.92,1.22,6,8) };
  const scene=root.parent, { group }=kit, u={ uTime:{ value:0 },uHeat:{ value:0 },uGrit:{ value:grit() },uFlow:{ value:.4 },uBase:{ value:0 },uShow:{ value:1 },uTurns:{ value:1.2 },uSize:{ value:1 },uStar:{ value:0 },uOpen:{ value:0 },uReach:{ value:5 },uStreak:{ value:1 },uGlow:{ value:1 },uDim:{ value:1 },uRad:{ value:40 },uLoose:{ value:0 },uRow:{ value:1 },uMid:{ value:0 },uRound:{ value:1.5 } };
  dome(root,HEAVEN,u); scene.fog=null;
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight); sun.visible=false; sun.intensity=0;
  hemi.color.set('#8a5bd0'); hemi.groundColor.set('#6b1f4c'); hemi.intensity=.30; rim.color.set('#ff5a9a'); rim.intensity=2.6; rim.position.set(7,2.5,-5);
  const add=(color,power,[x,y,z],[tx,ty,tz],angle,far)=>{ const l=new THREE.SpotLight(color,power,far,angle,1,1.6); l.position.set(x,y,z); l.target.position.set(tx,ty,tz); root.add(l,l.target); return l; };
  const key=add('#ffd09a',760,[-6.5,7.5,8.5],[1.6,.2,-3],.46,60), pink=add('#ff2f74',760,[-13,-5.5,-3.5],[1,3,WALL],.95,60), blue=add('#6a3dff',420,[15,9,-3],[5,-1,WALL],.9,60), core=new THREE.PointLight('#ff9a4a',0,14,1.7); root.add(core);
  key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.bias=-.0006; key.shadow.normalBias=.03; key.shadow.radius=5; key.shadow.camera.near=4; key.shadow.camera.far=34;

  /* de kamer */
  const COLS=26, ROWS=11, tiles=[], room=group(root), O=new THREE.Object3D();
  for (let j=0; j<ROWS; j++) for (let i=0; i<COLS; i++) { const x=(i-COLS/2+.5)*2.02, y=FLOOR+1+j*2.02, [bx,by,bw,bh]=BOOTH; if (Math.abs(x-bx)<bw/2+.9&&Math.abs(y-by)<bh/2+.9) continue; const s=rnd(i*13+j*7+1); tiles.push({ x,y,turn:(i+j)%2,s,when:3.55+2.6*clamp(Math.hypot(x*.7,y)/22*.55+s*.5),a:Math.atan2(x,WALL) }); }
  const pads=new THREE.InstancedMesh(made.foam,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95 }),tiles.length); pads.receiveShadow=true; pads.frustumCulled=false; room.add(pads); { const c=new THREE.Color(); tiles.forEach((q,i)=>pads.setColorAt(i,c.set((Math.floor(q.x/4.04+50)+Math.floor(q.y/4.04+50))%2?'#6a5b78':'#4c4160').multiplyScalar(.85+.3*q.s))); }
  const booth=group(room,0,0,WALL+.1), wood=matte({ roughness:.6 }), frame=new THREE.Mesh(made.frame,wood), glass=new THREE.Mesh(new THREE.PlaneGeometry(BOOTH[2],BOOTH[3]),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec2 q; void main(){ q=position.xy/vec2('+BOOTH[2]+','+BOOTH[3]+'); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:GLASS })); glass.position.set(BOOTH[0],BOOTH[1],-.12); booth.add(frame,glass);
  const boards=new THREE.MeshStandardMaterial({ roughness:.42,color:'#6d4a3c' }); boards.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;'); s.fragmentShader='varying vec3 vP; uniform sampler2D uGrit; uniform float uRad;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat row=floor(vP.x/.9), cut=vP.z/7.+fract(row*.37)*3.; vec4 g=texture2D(uGrit,vec2(vP.x*.35,vP.z*.03+row*.17)); float id=fract(sin(row*12.7+floor(cut)*78.2)*43758.5); if (length(vec2(row*.9+.45-1.9,(floor(cut*2.)+.5)*3.5+1.))+id*3.>uRad+2.*step(9.,uRad)*uRad) discard; diffuseColor.rgb*=(.55+.5*g.r+.25*g.a)*(.75+.4*id)*smoothstep(.0,.03,abs(fract(vP.x/.9)-.5)<.47?1.:.25);'); }; const floor=new THREE.Mesh(new THREE.PlaneGeometry(60,34).rotateX(-Math.PI/2),boards); floor.position.set(0,FLOOR,4); floor.receiveShadow=true; root.add(floor);
  const desk=new THREE.Mesh(made.stand,wood); desk.position.set(-4.6,-1.6,-3.4); desk.rotation.y=.42; desk.castShadow=true; room.add(desk);
  const PAGES=22, sheets=new THREE.InstancedMesh(made.page,new THREE.MeshStandardMaterial({ map:sheet??=scribble(),side:2,roughness:.9 }),PAGES); sheets.castShadow=true; sheets.frustumCulled=false; root.add(sheets);

  /* de microfoon */
  const mic=group(root), tilt=group(mic), shell=metal(u), parts=[new THREE.Mesh(body(item.signs),shell),new THREE.Mesh(made.bands,shell),new THREE.Mesh(made.cage,metal(u,{ key:'rooster',glsl:MESH,options:{ roughness:.7 } }))], holder=new THREE.Mesh(made.hanger,shell); tilt.add(...parts); mic.add(holder); for (const m of [...parts,holder]) m.castShadow=m.receiveShadow=true;
  const ringed=group(root,0,1.1,0), words=stream(u,ringed), haze=new THREE.Mesh(new THREE.RingGeometry(.02,1,96,4).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ uniforms:{ ...u,uOn:{ value:0 } },transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`${HEX} varying vec3 p; uniform float uOn, uTime; uniform sampler2D uGrit; void main(){ float r=length(p.xz), a=atan(p.x,p.z), arm=.5+.5*sin(a*2.-r*8.+uTime*.25), n=texture2D(uGrit,vec2(a/6.2831853*3.,r*.9-a*.3)).r; float k=pow(1.-r,1.35)*smoothstep(0.,.06,r)*(.25+.95*arm)*(.4+1.1*n); gl_FragColor=vec4(mix(hex(255.,190.,120.),hex(206.,70.,190.),smoothstep(0.,.75,r))*k*uOn,1.);
    #include <colorspace_fragment>
  }` })); haze.renderOrder=5; ringed.add(haze);

  // Zo traag dat er een spin tijd heeft om een web te maken.
  const web=group(mic,1.02,-.02,-.10), lines=[], W0=[-.18,.42], SP=[[ -.20,.62],[.98,-1.05],[.92,-2.0],[.28,-1.55],[-.16,-.40]]; { const c=[.30,-.62]; const at=(k,f)=>{ const q=SP[(k+5)%5]; return [mix(c[0],q[0],f),mix(c[1],q[1],f)]; }; for (let k=0; k<5; k++) { lines.push([...c],[...SP[k]]); for (const f of [.22,.38,.54,.70,.86]) { const a=at(k,f), b=at(k+1,f), m=[mix((a[0]+b[0])/2,c[0],.12),mix((a[1]+b[1])/2,c[1],.12)]; lines.push(a,m,m,b); } } }
  const thread=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(lines.flatMap(([x,y])=>[x,y,0]),3)),new THREE.LineBasicMaterial({ color:'#ffd9e6',transparent:true,opacity:.6 })); web.add(thread);
  const spider=group(web,.30,-.62,.05), dark='#2b1a2c'; kit.ball(spider,dark,0,-.05,0,.085,.105,.075); kit.ball(spider,'#4a2b45',0,.075,.01,.05); for (const s of [-1,1]) { kit.ball(spider,'#fff2dc',s*.02,.095,.05,.012); for (let i=0; i<4; i++) kit.curve(spider,dark,[[0,.03,0],[s*(.10+.01*i),.12-.05*i,.05],[s*(.19-.012*i*i),.13-.085*i,0]],.0085); } kit.solid(spider);

  const see=lens(scene,item,{ near:.2,far:400,room:.95 }), T=V();
  let n=0, first=true, was=0; const s={ l:0,on:0,flow:0 };
  return { width:9,height:6,dir:[.2,.1,1],look:[0,0,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=n?Math.log10(Math.max(1,n)):0, k=glide(dt,4.2); if (n&&!was) { s.l=lg; s.flow=0; } was=n; s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0008) s.l=lg; s.on+=((n?1:0)-s.on)*glide(dt,5); if (s.on<.004) s.on=0; if (s.on>.996) s.on=1;
      const l=s.l, on=s.on, c=10**l, storm=on*smooth(2.85,5.2,l), star=smooth(6.2,8.6,l)*on, tau30=30;
      /* de stroom: zoveel woorden tegelijk in beeld (show), en elk seconde c/30 nieuwe */
      const loose=smooth(3.6,5.0,l), show=Math.min(MOST-2,c<8?c:8*(c/8)**.72), turns=1.18+.95*smooth(1.3,3.2,l)+3.2*smooth(2.8,5.6,l), reach=mix(4.6,5.6,smooth(1,3,l))+1.9*star, room1=turns*tau*(reach+.7)*.5/show;
      // Het lint: genoeg regels voor alle woorden. Een paar woorden blijven voor de microfoon hangen, meer woorden lopen steeds sneller rond.
      const round=mix(1.5,2.3,clamp((clamp(see.wide,.25,1.7)-.55)/.8)), high=mix(.9,5.0,clamp((l-.5)/2.8)), size=Math.min(mix(.66,.50,smooth(2,8,show)),Math.sqrt(high*tau*round/(WIDE*LINE*show))), row=WIDE*size, along=smooth(3,9,show);
      u.uLoose.value=loose; u.uRound.value=round; u.uRow.value=row; u.uMid.value=mix(-1.25,-2.55,clamp((l-.5)/2.8))+high/2-1.1;
      const tempo=mix((.10+.16*l)*round/row*along,Math.min(c/tau30,show/.95),loose); s.flow+=dt*tempo*on; if (!along) s.flow+=(Math.round(s.flow)-s.flow)*k; if (s.flow>1024*64) s.flow-=1024*64; const base=Math.floor(s.flow);
      u.uTime.value=t; u.uFlow.value=s.flow-base; u.uBase.value=base%1024; u.uShow.value=show; u.uTurns.value=turns; u.uReach.value=reach; u.uSize.value=mix(size,Math.min(.98,Math.max(.10,room1*.46)),loose); u.uOpen.value=mix(.10,.62,smooth(1.4,4.2,l)); u.uStreak.value=1+2.6*smooth(4.0,5.6,l); u.uGlow.value=on*mix(1.05,.62,smooth(3,5.5,l)); u.uStar.value=star; words.geometry.instanceCount=on?Math.ceil(show)+1:0; words.visible=on>0;
      ringed.rotation.set(.30*loose+.10*star,.10*(1-loose)+(1-along)*.22*Math.sin(t*.5),mix(.03,-.10,loose),'XYZ'); haze.scale.setScalar(reach*1.25); haze.material.uniforms.uOn.value=on*(.30*smooth(3.6,5.2,l)+.42*star); haze.visible=haze.material.uniforms.uOn.value>.003;
      u.uHeat.value=on*(.05*smooth(1,3,l)+.80*smooth(3.6,8.2,l)); core.intensity=on*(6*smooth(1,3,l)+60*smooth(3.8,7.5,l)); core.position.set(0,1.3,1.3); core.color.set(l>6?'#ffcf9a':'#ff8a3c');
      // De microfoon hangt achterover in de wind en trilt in zijn elastiek.
      tilt.position.y=.03*Math.sin(t*1.1)*(1-storm); tilt.rotation.set(-.05-.16*storm+.02*storm*Math.sin(t*31),.10*Math.sin(t*.35),-.06-.12*storm+.016*storm*Math.sin(t*37)); mic.rotation.set(0,-.12,0);
      const slowly=on*(1-smooth(.35,.95,l)); web.visible=slowly>.01; thread.material.opacity=.62*slowly; spider.scale.setScalar(Math.max(.001,slowly)*1.05); spider.position.set(.30+.05*Math.sin(t*.5),-.62+.10*Math.sin(t*.33),.05); spider.rotation.z=.3*Math.sin(t*.4);
      /* de studio waait weg */
      const gone=on*smooth(5.0,6.4,l); if (pads.userData.l!==l*on||storm&&dt||pads.userData.l===undefined) { pads.userData.l=l*on; tiles.forEach((q,i)=>{ const p=on*smooth(q.when,q.when+1.15,l); O.position.set(q.x,q.y,WALL); O.rotation.set(0,0,q.turn*Math.PI/2); O.scale.setScalar(1); if (p>0) { const a=q.a-p*2.2-t*(.10+.12*q.s)*p, r=mix(Math.hypot(q.x,WALL),8.5+13*q.s,smooth(0,.6,p)); T.set(Math.sin(a)*r,(q.s-.5)*7*p+Math.cos(a)*r*-.30*p,Math.cos(a)*r); T.y+=mix(q.y,0,p); if (T.z>-3) T.y-=4*smooth(-3,3,T.z)*p; O.position.lerp(T,smooth(0,.35,p)); O.rotation.set(p*(3+t*.6*(q.s+.3)),p*4*q.s+t*.3*p,q.turn*Math.PI/2+p*3); O.scale.setScalar(mix(1,.42,p)*(1-smooth(6.6,7.8,l)*(q.s>.25?1:.4)*on)); } O.updateMatrix(); pads.setMatrixAt(i,O.matrix); }); pads.instanceMatrix.needsUpdate=true; }
      booth.position.set(6*gone,-4*gone*gone,WALL+.1-60*gone*gone); booth.rotation.set(-1.0*gone,.4*gone,.5*gone); booth.visible=gone<.98; u.uDim.value=1-.8*gone; u.uRad.value=l*on>5.2?mix(26,0,smooth(5.2,7,l)):40;
      desk.position.set(-4.6-9*gone,-1.6+3*gone,-3.4-24*gone); desk.rotation.set(-1.4*gone,.42,.9*gone); desk.visible=gone<.98;
      const lift=on*smooth(2.95,4.7,l); for (let i=0; i<PAGES; i++) { const rest=i<2, w=clamp((lift*1.35-rnd(i*5)*.35)/1), f=rest?Math.min(1,w*2.2):w; if (rest||f>0) { const a=-2.4-f*5.2-t*(.35+.5*rnd(i))*f-i*1.3*f, r=mix(5.6,2.9+3.0*rnd(i*3+1),f); O.position.set(-4.6+(i?.74:-.74),-1.05,-3.13); if (f>0) { T.set(Math.sin(a)*r,1.1-Math.cos(a)*r*.32+(rnd(i*7)-.5)*2.6+.3*Math.sin(t*2+i),Math.cos(a)*r); O.position.lerp(T,smooth(0,.5,f)); } const flap=on*.10*smooth(.5,2.8,l)*Math.sin(t*(3+6*smooth(1,3,l))+i*2); O.rotation.set(-.30+flap+f*(2+t*1.7+i),.42*(1-f)+f*(i+t*1.1),f*(i*2+t*.8),'YXZ'); O.scale.setScalar((rest?1.25:.85*Math.min(1,f*3))*(1-star)); } else O.scale.setScalar(0); O.updateMatrix(); sheets.setMatrixAt(i,O.matrix); } sheets.instanceMatrix.needsUpdate=true;
      const lamp=1-.55*gone; key.intensity=760*(1-.25*gone); pink.intensity=760*lamp; blue.intensity=420*lamp;
      /* camera */
      see.used=0; const wide=clamp(see.wide,.25,1.7), span=clamp((wide-.55)/.8), out=on*mix(1,1.55,smooth(3,8.5,l)); see.turn=.10+.03*Math.sin(t*.16); see.tilt=.10+.05*star;
      const side=mix(1.30,3.6,span)+on*mix(.18,1.0,span)*mix(1,2.0,smooth(1,8.5,l)); see.put(-side,0,0); see.put(side,0,0); see.put(0,2.75*mix(1,out,.7),0); see.put(0,-2.85*mix(1,out,.7),0);
    }};
}
