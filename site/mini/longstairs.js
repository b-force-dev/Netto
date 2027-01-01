/* Een trap met zoveel treden als je gokt, naast het spoor van een kabelbaan tegen een steile Zwitserse berg. Tot MOST is elke trede er echt één.
   Tot een paar honderd treden zie je hem van opzij, daarna sta je onderaan en slingert hij de berg op (climb.js). Bij een gekke gok gaat hij tot aan de maan en eromheen. */
import * as THREE from 'three';
import { matte, blot } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { grit, lens } from './optics.js';
import { air, clouds, planet, shared } from './earthview.js';
import { BIG, coat, cowBody, cowHead, ear, tail } from './cow.js';
import { climb } from './climb.js';
import { goat } from './goat.js';
import { PADS, RISE, RUN, SLOPE, TOP, chalet, height, mountain, spruce, wagon } from './alp.js';

const mix=(a,b,k)=>a+(b-a)*k, F=v=>v.toFixed(5), R=6371000, SUN=V(-.42,.80,.42).normalize(), MOST=25000, FAR=2400, LONG=Math.hypot(RUN,RISE), UP=RISE/LONG, ON=RUN/LONG;
const MOON=.42*R, AT=2.5*R, LOOP=MOON*1.20, PITCH=MOON*.15, SIDE=MOON*.36;
const AIR=air(SUN,{ low:[186,214,238],warm:[236,240,238],mid:[92,164,232],top:[24,88,186] });
const SOIL=`vec3 soil(vec2 p,float px){ vec4 a=texture2D(grain,p/7400.), b=texture2D(grain,p/1300.+.2), c=texture2D(grain,p/260.); vec3 g=mix(hex(104.,156.,72.),hex(140.,178.,86.),b.r); g=mix(g,hex(52.,96.,58.),smoothstep(.48,.60,a.r*.6+b.g*.4)); return g*(.9+.2*c.r); }`;
const HERD=[[-7.7,-1.2,.5],[-11.5,3.4,-.7],[-15.5,-.5,2.5],[-21,-3,.9],[-30,9,-2.4],[-24,4,.2]], HOMES=[[-9.5,-15.5,.75,1],[-46,-64,.5,1.1],[-92,-38,.9,1.15],[-128,-150,.35,1.2],[62,96,-.4,1.2],[-150,72,1.1,1.25],[-210,120,.6,1.3],[-178,176,.2,1.3],[-262,190,.9,1.4],[-120,236,-.2,1.35],[-330,120,.7,1.4],[-250,300,.1,1.4]];

let shapes; const PADDED=()=>{ if (PADS.length) return; PADS.push([.1,1.75,.6]); for (const [x,z] of HERD) PADS.push([x,z,1.8]); for (const [x,z,,s] of HOMES) PADS.push([x,z,4.6*s]); };
export function longStairs(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent; PADDED(); shapes??={ land:mountain(),goat:goat(),kid:goat(.05),cow:cowBody(.052),head:cowHead(.030),ear:ear(true),tail:tail(),house:chalet(),tree:spruce(),wagon:wagon() }; scene.fog=null;
  const u={ ...shared(),uW:{ value:1.5 },uLen:{ value:0 } }; const sky=planet(root,u,{ glsl:AIR,soil:SOIL,at:[46.6,7.6] }); mood(root,{ skyColor:'#d8ebff',groundColor:'#8fa86a',keyColor:'#fff6e2',rimColor:'#dbeaff',rim:.7 });
  const [hemi,sun]=scene.children.filter(o=>o.isLight); sun.position.copy(SUN); hemi.intensity=1.55; sun.intensity=3.5;
  const out=`
    #include <colorspace_fragment>`, LIT='vec3 noon(vec3 c,vec3 n){ return c*(mix(hex(150.,164.,132.),hex(176.,204.,238.),n.y*.5+.5)*.52+vec3(1.12,1.07,.96)*max(dot(n,SUN),0.)*.92); }';

  /* ---------- berg ---------- */
  const land=mesh(root,shapes.land,new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 w, n; void main(){ w=position; n=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',fragmentShader:`varying vec3 w, n; uniform float uW, uLen; ${AIR} ${SOIL} ${LIT}
    void main(){ vec3 v=w-cameraPosition; vec2 p=w.xz; float far=length(v), px=far*.0011, r=length(p); vec4 a=texture2D(grain,p/520.), b=texture2D(grain,p/71.+.3), c=texture2D(grain,p/9.3+.6), d=texture2D(grain,p/1.15), big=texture2D(grain,p/2900.+.1); float near=smoothstep(2.5,.1,px), mid=smoothstep(24.,2.,px);
      vec3 N=n; N=normalize(N+vec3((b.r-.5)*.30*mid+(a.r-.5)*.34,0.,(b.g-.5)*.30*mid+(a.g-.5)*.34)*smoothstep(4.,80.,r)); float steep=1.-n.y, high=w.y+(a.r-.5)*260.+(b.g-.5)*60.*mid;
      vec3 grass=mix(hex(94.,142.,66.),hex(148.,180.,90.),a.g*.5+b.r*.5); grass=mix(grass,hex(178.,190.,96.),smoothstep(.55,.75,c.r)*.45*smoothstep(.40,.06,px)); grass*=.84+.32*mix(.5,d.r,near)*mix(1.,.6+.8*c.g,smoothstep(.40,.06,px)); vec3 k=grass;
      float wood=smoothstep(.50,.57,big.r*.35+a.r*.40+b.g*.25)*smoothstep(110.,330.,r)*smoothstep(800.,560.,high)*step(-1e5,w.y); k=mix(k,mix(hex(38.,80.,48.),hex(72.,116.,62.),b.r*.6+.4*texture2D(grain,p/17.).r),wood);
      float stone=max(smoothstep(.34,.46,steep+(b.r-.5)*.16+(a.g-.5)*.10)*smoothstep(150.,420.,r),smoothstep(640.,1050.,high)); vec3 rock=mix(hex(126.,124.,126.),hex(190.,184.,174.),texture2D(grain,vec2(w.y/160.,(p.x+p.y)/900.)).r*.5+b.g*.5); rock*=.78+.36*texture2D(grain,vec2(w.y/34.,(p.x-p.y)/210.)).g; k=mix(k,rock,stone);
      float snow=smoothstep(1050.,1420.,high-steep*520.); k=mix(k,hex(244.,249.,255.),snow);
      // Smal platgetreden pad op de plek van de trap, en de schaduw van de treden.
      float s=-w.z, path=smoothstep(uW*.5+.35,uW*.5-.1,abs(p.x)+(c.r-.5)*.5)*smoothstep(-.5,.5,s)*smoothstep(${TOP}.,${TOP-80}.,s); k=mix(k,mix(hex(150.,140.,98.),hex(176.,160.,120.),d.g),path*.55); k*=1.-.45*smoothstep(uW*.5+.42,uW*.5+.04,p.x)*step(uW*.45,p.x)*smoothstep(-.1,.3,s)*smoothstep(uLen+.2,uLen-.3,s)*step(s,${TOP}.);
      k=noon(k,N); k=mix(k,soil(p,px),smoothstep(8500.,13500.,r)); gl_FragColor=vec4(misty(k,v,max(cameraPosition.y,0.)),1.);${out} }` })); land.frustumCulled=false;
  // Alles wat op de berg staat, met dezelfde nevel.
  const plain=()=>new THREE.ShaderMaterial({ side:2,uniforms:u,vertexShader:'varying vec3 w, n, k; void main(){ k=color; vec4 p=vec4(position,1.); vec3 q=normal;\n#ifdef USE_INSTANCING\n p=instanceMatrix*p; q=mat3(instanceMatrix)*q;\n#endif\n#ifdef USE_INSTANCING_COLOR\n k*=instanceColor;\n#endif\n p=modelMatrix*p; w=p.xyz; n=normalize(mat3(modelMatrix)*q); gl_Position=projectionMatrix*viewMatrix*p; }',vertexColors:true,fragmentShader:`varying vec3 w, n, k; ${AIR} ${LIT} void main(){ gl_FragColor=vec4(misty(noon(k,normalize(n)),w-cameraPosition,max(cameraPosition.y,0.)),1.);${out} }` });
  const o=new THREE.Object3D(), many=(geo,n,place,mat=plain())=>{ const m=new THREE.InstancedMesh(geo,mat,n), c=new THREE.Color(); m.frustumCulled=false; for (let i=0; i<n; i++) { o.rotation.set(0,0,0); o.scale.setScalar(1); const t=place(o,i); if (t) m.setColorAt(i,c.set(t)); o.updateMatrix(); m.setMatrixAt(i,o.matrix); } root.add(m); return m; };
  const wild=group(root), free=(x,z)=>x>1.05||x<-4.6||z>1.0, low=(x,z)=>x>-.9&&x<5.5&&z>-1.7&&z<3.1?.40:1; // voor de geit en de eerste treden is het gras kort
  { const spots=[]; for (let i=0; spots.length<1250&&i<9000; i++) { const r=48*Math.exp(rnd(i*3)*3.2), a=rnd(i*3+1)*tau, x=Math.cos(a)*r, z=Math.sin(a)*r, h=height(x,z); if (h>640||z<0&&(x>-14-.03*r&&x<30+.20*r)||x>-z*.4&&z>-20&&r<520||x<0&&z>-46&&r<230||HOMES.some(q=>Math.hypot(q[0]-x,q[1]-z)<15)) continue; if (rnd(Math.floor(x/(22+r*.12))*31+Math.floor(z/(22+r*.12))*17+400)<.52) continue; spots.push([x,h,z,r]); }
    many(shapes.tree,spots.length,(q,i)=>{ const [x,h,z,r]=spots[i], s=(9+12*rnd(i))*(1+r/2400); q.position.set(x,h-.6,z); q.rotation.y=rnd(i+5)*6; q.scale.set(s*(.9+.3*rnd(i+2)),s,s*(.9+.3*rnd(i+3))); return ['#ffffff','#e4f0d8','#d2e2d4'][i%3]; }); }
  many(shapes.house,HOMES.length,(q,i)=>{ const [x,z,a,s]=HOMES[i]; q.position.set(x,height(x,z)-.1,z); q.rotation.y=a; q.scale.setScalar(s); });
  // Gras en bloemen: dicht bij de trap veel, verderop minder.
  const blade=new THREE.BufferGeometry(); { const P=[], N=[], C=[], lo=new THREE.Color('#5f9a3a').toArray(), hi=new THREE.Color('#b4d468').toArray(); for (let i=0; i<4; i++) { const a=i*1.7, x=Math.cos(a), z=Math.sin(a), l=.16+.07*(i%3); P.push(-z*.022+x*.02,0,x*.022+z*.02, z*.022+x*.02,0,-x*.022+z*.02, x*(.05+.03*i),l,z*(.05+.03*i)); for (let k=0; k<3; k++) N.push(0,1,0); C.push(...lo,...lo,...hi); } blade.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); blade.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); blade.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); }
  const flower=new THREE.BufferGeometry(); { const P=[], N=[], C=[], tri=(a,b,c,k)=>{ P.push(...a,...b,...c); for (let i=0; i<3; i++) { N.push(0,1,0); C.push(...k); } }, st=[.18,.36,.10], w=[1,1,1]; tri([-.006,0,0],[.006,0,0],[0,.2,0],st); for (let i=0; i<6; i++) { const a=i/6*tau, p=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r]; tri([0,.2,0],p(a-.40,.030,.213),p(a,.044,.219),w); tri([0,.2,0],p(a,.044,.219),p(a+.40,.030,.213),w); } for (let i=0; i<4; i++) { const a=i/4*tau; tri([0,.222,0],[Math.cos(a)*.014,.216,Math.sin(a)*.014],[Math.cos(a+1.6)*.014,.216,Math.sin(a+1.6)*.014],[1,.62,.06]); } flower.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); flower.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); flower.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); }
  const sow=(i,q,a0,span)=>{ for (let k=0; k<9; k++) { const r=a0*Math.exp(rnd(i*7+q+k*91)*span), a=rnd(i*7+q+1+k*37)*tau, x=Math.cos(a)*r, z=Math.sin(a)*r; if (free(x,z)) return [x,height(x,z),z]; } return [3,height(3,3),3]; };
  const tufts=many(blade,3000,(q,i)=>{ const [x,h,z]=sow(i,0,.7,3.6); q.position.set(x,h-.01,z); q.rotation.y=i; q.scale.setScalar((.8+1.0*rnd(i+8))*low(x,z)); return ['#ffffff','#e6f2c8','#d4ecb8'][i%3]; }), blooms=many(flower,1100,(q,i)=>{ const g=rnd(Math.floor(i/6)+50), [x,h,z]=sow(i,300,1.0,3.4); q.position.set(x,h,z); q.rotation.set((rnd(i)-.5)*.5,i,(rnd(i+1)-.5)*.5); q.scale.setScalar((.9+.75*rnd(i+3))*(low(x,z)*.8+.2)); return g<.34?'#ffd63c':g<.62?'#ffffff':g<.80?'#f08ab4':'#4a63d8'; }); wild.add(tufts,blooms);

  /* ---------- spoor ---------- : ligt op de helling, met een rood wagentje dat rustig op en neer gaat */
  const line=group(root), slope=group(line), rail=mesh(slope,new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,0,-.5),new THREE.ShaderMaterial({ uniforms:u,side:2,vertexShader:'varying vec3 w; varying vec2 q; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; q=vec2(position.x*2.9,-position.z*1062.); gl_Position=projectionMatrix*viewMatrix*p; }',fragmentShader:`varying vec3 w; varying vec2 q; uniform float uW; ${AIR} ${LIT} void main(){ float G=uW/1.5, far=length(w-cameraPosition), px=far*.0011/G; float s=q.y/G, e=abs(fract(s/.75)-.5)*.75; vec4 a=texture2D(grain,vec2(q.x*.6,s*.6)); vec3 k=mix(hex(112.,100.,90.),hex(158.,144.,128.),a.r)*(.8+.4*a.g); float tie=smoothstep(.135,.11,e)*step(abs(q.x),1.05); k=mix(k,hex(112.,80.,58.),mix(.36,tie,smoothstep(.5,.12,px))); float r=abs(abs(q.x)-.62); k*=1.-.35*smoothstep(.16,.05,r); k=mix(k,hex(214.,222.,232.),smoothstep(.055+px*.4,.035,r)); k*=1.-.3*smoothstep(.04,.02,abs(q.x))*0.; k=noon(k,normalize(vec3(0.,1.,${F(SLOPE)}))); gl_FragColor=vec4(misty(k,w-cameraPosition,max(cameraPosition.y,0.)),1.);${out} }` })); slope.rotation.x=Math.atan(SLOPE); rail.scale.set(2.9,1,1062); rail.frustumCulled=false;
  const car=mesh(line,shapes.wagon,plain()); car.rotation.y=Math.PI; car.frustumCulled=false;

  /* ---------- trap ---------- : per trede een bovenkant, een voorkant en een zijkant; de plek volgt uit het nummer */
  const g=new THREE.InstancedBufferGeometry(); { const P=[], K=[], I=[]; [[[-1,1,0],[1,1,0],[1,1,1],[-1,1,1]],[[-1,0,0],[1,0,0],[1,1,0],[-1,1,0]],[[1,-1,0],[1,-1,1],[1,1,1],[1,1,0]]].forEach((f,k)=>{ const b=P.length/3; for (const q of f) { P.push(...q); K.push(k); } I.push(b,b+1,b+2,b,b+2,b+3); }); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('kind',new THREE.Float32BufferAttribute(K,1)); g.setIndex(I); } g.instanceCount=0;
  const su={ ...u,uStep:{ value:1 },uNow:{ value:0 },uSoft:{ value:.001 },uDeep:{ value:.4 },uWide:{ value:0 } };
  // Rechtdoor tot bij de maan en dan in kringen eromheen; de treden draaien mee.
  const PATH=`vec3 path(float s,out vec3 run,out vec3 rise){ run=vec3(0.,0.,-1.); rise=vec3(0.,1.,0.); vec3 t=vec3(0.,${F(UP)},${F(-ON)}), up=vec3(0.,${F(ON)},${F(UP)}); if (s<=${AT.toFixed(1)}) return t*s; float a=(s-${AT.toFixed(1)})/${LOOP.toFixed(1)}, c=cos(a), q=sin(a); mat3 m=mat3(1.,0.,0., 0.,c,q, 0.,-q,c); run=m*run; rise=m*rise; return t*${AT.toFixed(1)}+(up*(1.-c)+t*q)*${LOOP.toFixed(1)}+vec3(a*${(PITCH/tau).toFixed(1)},0.,0.); }`;
  const steps=new THREE.Mesh(g,new THREE.ShaderMaterial({ side:2,uniforms:su,vertexShader:`attribute float kind; uniform float uW, uStep, uNow, uSoft, uDeep, uWide, uLen; varying vec3 w, n; varying float k, id; varying vec2 q; ${PATH}
    void main(){ float i=float(gl_InstanceID), g=clamp((uNow-i)/uSoft,0.,1.); vec3 run, rise; float L=${F(LONG)}*uStep; vec3 b=path(i*L,run,rise); float wide=uW*(1.+uWide*i*${F(RUN)}*uStep), y=position.y>0.?${F(RISE)}*uStep*g:position.y<0.?-uDeep*uStep:0.; w=b+vec3(position.x*wide*.5,0.,0.)+rise*y+run*position.z*${F(RUN)}*uStep*(position.y<0.?1.:1.); if (kind<.5) w-=run*.02*uStep*(1.-position.z); if (g<=0.) w=b; n=kind<.5?rise:kind<1.5?-run:vec3(1.,0.,0.); k=kind; id=i; q=vec2(position.x*wide*.5,position.y>0.?1.:position.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader:`varying vec3 w, n; varying float k, id; varying vec2 q; uniform float uStep; ${AIR} ${LIT} void main(){ vec3 v=w-cameraPosition; vec4 a=texture2D(grain,vec2(q.x*.21+id*.37,id*.173+q.y*.1)); vec3 c=mix(hex(222.,215.,202.),hex(250.,245.,234.),a.r)*(.93+.14*fract(id*.618)); if (k>.5) c*=k<1.5?mix(.74,.92,smoothstep(.0,1.,q.y)):.86; float space=smoothstep(3e4,2e5,cameraPosition.y); c=noon(c,n); c=mix(c,c+vec3(.10,.11,.14),space); gl_FragColor=vec4(mix(misty(c,v,max(cameraPosition.y,0.)),c,space),1.);${out} }` })); steps.frustumCulled=false; root.add(steps);

  /* ---------- dieren ---------- */
  const skin=matte(), billy=group(root); mesh(billy,shapes.goat,skin); const spot=blot(billy,.34,.62,'#2c4a1c',.5,.012);
  const herd=group(root), hides=[coat(BIG),coat(BIG.map(([x,y,z,r],i)=>[x*(i%2?1:.4),y+(i%3-1)*.12,-z,r*.92]))], heads=[], tails=[], lug=matte({ side:2 }); HERD.forEach(([x,z,a],i)=>{ const c=group(herd,x,height(x,z)-.05,z); c.rotation.y=a; mesh(c,shapes.cow,hides[i%2]); const h=group(c,0,1.42,1.1); mesh(h,shapes.head,skin); for (const s of [-1,1]) { const e=group(h,s*.115,.085,0); e.rotation.y=s>0?0:Math.PI; const m=mesh(e,shapes.ear,lug); if (s<0) m.scale.z=-1; } heads.push(h); const q=group(c,0,1.27,-1.05); mesh(q,shapes.tail,skin); tails.push(q); blot(c,.75,1.3,'#2c4a1c',.6,.05); });

  /* ---------- wolken en maan ---------- */
  const puffs=clouds(root,u,AIR,Array.from({ length:25 },(_,i)=>{ const h=520*Math.exp(rnd(i*5+1)*2.75), s=i%2?1:-1; return [s*(h*(.16+.75*rnd(i*5+2)))-h*.1,h,-h*1.5*(.75+.6*rnd(i*5+3)),h*(.42+.42*rnd(i*5+4)),i%4]; }));
  const C=V(SIDE,UP*AT+ON*LOOP,-ON*AT+UP*LOOP), moon=mesh(root,new THREE.SphereGeometry(MOON,72,48),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 o; void main(){ o=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec3 o; ${AIR} void main(){ vec2 e=vec2(atan(o.x,o.z)*.5,o.y); float a=texture2D(grain,e*.31+.1).r, b=texture2D(grain,e*.8+.5).g, c=texture2D(grain,e*2.4).g; vec3 N=normalize(o+(vec3(texture2D(grain,e*1.3).r,texture2D(grain,e*1.3+.4).g,c)-.5)*.55); vec3 k=mix(hex(126.,126.,138.),hex(230.,224.,214.),a*.55+.35*b+.25*c)*mix(.72,1.,smoothstep(.36,.52,a)); k*=.10+1.12*smoothstep(-.15,.9,dot(N,SUN)); gl_FragColor=vec4(k,1.);${out} }` }),C.x,C.y,C.z); moon.frustumCulled=false;

  /* ---------- van dichtbij ---------- : bij het wisselen trekt er even een wolk voorbij */
  const near=climb(root,kit,{ u,air:AIR,lit:LIT,out,shapes:{ ...shapes,blade,flower },herd:herd.children }), white={ value:0 }, veil=mesh(root,new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:{ ...u,white },vertexShader:'varying vec2 q; void main(){ q=position.xy; gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:`varying vec2 q; uniform float white; uniform sampler2D grain; void main(){ float a=texture2D(grain,q*.16+vec2(white*.10,.3)).r*.7+texture2D(grain,q*.45).g*.3; gl_FragColor=vec4(mix(vec3(.80,.87,.95),vec3(1.),a),smoothstep(0.,.5,white*1.5-a));${out} }` })); veil.frustumCulled=false; veil.renderOrder=99;
  const kind=l=>l<2.7?0:l<5.25?1:2; let mode=0, cloud=0, eye=null;

  /* ---------- camera ---------- */
  const view=lens(scene,item,{ near:.05,far:3e4,room:.90 }), s={ l:0,on:0 }; let n=0, first=true;
  const wideShot=scene.onBeforeRender; scene.onBeforeRender=(r,q,c)=>{ if (mode!==1||!eye) return wideShot(r,q,c); const v=c.view?.enabled&&c.view, old=c.fov; let w=c.aspect, tall=1; if (v) { const H=v.fullHeight, x=v.fullWidth/2-v.offsetX, y=H/2-v.offsetY; w=2*Math.min(x,v.fullWidth-x)/H; tall=2*Math.min(y,H-y)/H; }
    view.wide=w/tall; c.fov=Math.atan(clamp(Math.max(.53/tall,.27/w),.3,1.25))*360/Math.PI; c.position.set(eye.x,eye.y,eye.z); c.lookAt(eye.x,eye.y+eye.up,eye.z-1); c.near=.3; c.far=eye.far; c.updateProjectionMatrix(); c.updateMatrixWorld(true); c.fov=old; };
  // Hoe lang de trap is: echt, en daarna in grote stappen tot de maan en eromheen.
  const span=l=>{ if (l<=4.9) return LONG*10**l; const a=Math.log10(LONG)+4.9, b=Math.log10(AT); return l<5.62?10**mix(a,b,smooth(4.9,5.62,l)*.45+.55*(l-4.9)/.72):AT+LOOP*tau*(1.9*clamp((l-5.62)/.38)**.9+5.0*smooth(6,9,l)); };
  const place=(q,t)=>{ if (t<=AT) return q.set(0,UP*t,-ON*t); const a=(t-AT)/LOOP, c=Math.cos(a), e=Math.sin(a); return q.set(a*PITCH/tau,UP*AT+(ON*(1-c)+UP*e)*LOOP,-ON*AT+(UP*(1-c)-ON*e)*LOOP); }, end=V(), half=V();
  return { width:6,height:4,dir:[0,.15,1],look:[0,.5,0],
    set(v) { n=v||0; },
    update(t,dt) {
      if (first) { const glow=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; } u.time.value=t;
      const k=first?1:glide(dt,3.2), L=Math.log10(Math.max(1,n)); s.l+=(L-s.l)*k; if (Math.abs(L-s.l)<.0008) s.l=L; s.on+=((n?1:0)-s.on)*k; if (Math.abs((n?1:0)-s.on)<.001) s.on=n?1:0; const l=s.l, real=(n?s.l===L?n:10**l:10**l)*s.on, still=s.l===L&&(s.on===1||s.on===0);
      const T=span(l)*(l<=4.9?s.on:1), exact=real<=MOST, M=exact?real:FAR*(1+smooth(5.62,6,l)*1.2+smooth(6,9,l)*2.4), unit=exact?1:T/M/LONG;
      const grow=smooth(1.6,4.2,l), space=smooth(5.3,5.62,l), D=Math.max(3,T);
      u.uW.value=space>0?Math.max(1.5+.0040*D,.050*R*space):1.5+.0040*Math.max(0,D-20)*smooth(1.3,2.2,l); u.uLen.value=ON*T; su.uWide.value=1.3/Math.max(60,ON*T)*grow*(1-space); su.uStep.value=unit; su.uNow.value=M; su.uSoft.value=still?.001:Math.max(1,M*.06); su.uDeep.value=exact?mix(.10,1.1*u.uW.value/1.5,smooth(1.5,3.5,l)):u.uW.value*.35/unit; g.instanceCount=s.on>0?Math.min(FAR*5,Math.ceil(M-1e-6)):0; if (exact) g.instanceCount=s.on>0?Math.ceil(real-1e-6):0; steps.visible=g.instanceCount>0;
      // Spoor en wagentje.
      const G=u.uW.value/1.5, x=-(u.uW.value*.5+1.95*G); line.visible=l<4.95; slope.position.set(x,.04-SLOPE*1.5,1.5); rail.scale.x=2.9*G; const reach=Math.min(TOP*.96,Math.max(62,ON*T*.92)), go=reach*(.55+.25*Math.sin(t*.12+.4)); car.position.set(x,SLOPE*go+.12*G,-go); car.scale.setScalar(G);
      // De geit staat op de bovenste trede; zonder gok gewoon in het gras.
      const top=place(end,exact?LONG*Math.max(0,Math.ceil(real)-1):T); billy.visible=l<3.4; const gy=s.on>0?top.y+RISE*Math.min(1,real):height(0,.25); billy.position.set(mix(.1,.10,s.on),mix(height(.1,1.75),gy,s.on)+.004,mix(1.75,top.z-RUN*.5,s.on)); billy.rotation.set(0,mix(1.05,1.32,s.on),0); billy.scale.setScalar((1+.012*Math.sin(t*1.7))*Math.max(.01,1-smooth(2.9,3.4,l))); spot.visible=true; billy.children[0].rotation.z=0;
      heads.forEach((h,i)=>h.rotation.set((i%3===0?.95:.12)+.05*Math.sin(t*.6+i),(rnd(i+3)-.5)*.9+.12*Math.sin(t*.37+i),0,'YXZ')); tails.forEach((q,i)=>q.rotation.set(.04,0,.22*Math.sin(t*.95+i)));
      // Kader: van opzij bij weinig treden, steeds meer van onderaf bij veel.
      const tall=smooth(1.05,.62,view.wide||1), few=1-smooth(.2,1.3,l), end2=T; view.used=0; view.turn=mix(mix(1.30,mix(1.16,.86,tall),smooth(.6,1.6,l)),mix(.44,.34,tall),smooth(1.8,3.5,l)); view.tilt=mix(mix(-.030,.035,smooth(.3,1.2,l)),-.115,smooth(1.5,3.5,l));
      if (space>0||l>4.9) { const q=smooth(4.9,5.5,l); view.turn=mix(view.turn,.84,q); view.tilt=mix(view.tilt,.16,q); }
      const W=u.uW.value; place(half,T*.5); if (s.on>.02) { view.put(-W*.6-.5*few,-.12,.5); view.put(W*.8+.4*few,-.12,.7); if (T<=AT) view.put(0,half.y,half.z); }
      if (s.on<1) { const p=billy.position, q=1-s.on; view.put(p.x,p.y+1.75,p.z-1.5*q); view.put(p.x,p.y-.42,p.z+1.0*q); view.put(p.x-.2,p.y+.6,p.z-mix(1.9,1.15,tall)*q); }
      if (space<1&&s.on>.02) { view.put(end.x,mix(end.y,UP*T,1)+1.75*(1-smooth(2.4,3.6,l))+.04*D*grow,end.z-.3); view.put(-1.5-.02*D,.9,.2); view.put(1.2+.02*D,.4,.2); view.put(0,-.30-.055*D,.6+.03*D); }
      if (space>0) for (let i=0; i<10; i++) { const e=i/10*tau, X=V(Math.cos(view.turn),0,-Math.sin(view.turn)); view.put(X.x*Math.cos(e)*R*1.06*space,-R*space+Math.sin(e)*R*1.06*space,X.z*Math.cos(e)*R*1.06*space); const m=smooth(5.40,5.70,l); view.put(mix(end.x,C.x+X.x*Math.cos(e)*LOOP*1.12,m),mix(end.y,C.y+Math.sin(e)*LOOP*1.12,m),mix(end.z,C.z+X.z*Math.cos(e)*LOOP*1.12,m)); }
      const d=view.dist; view.near=clamp(d*.02,.05,1e6); view.far=Math.max(3e4,d*12); const up=view.eye.y; land.visible=l<5.05; wild.visible=l<2.7; herd.visible=l<2.9; moon.visible=l>5.12; puffs.see(l<5.02?smooth(1.5,2.6,l)*.96+.0:0);
      for (const c of root.children) if (c.isInstancedMesh) c.visible=l<4.7;
      const goal=n?kind(L):0; if (first||!dt) { mode=goal; cloud=0; } else if ((goal===1)!==(mode===1)) { cloud=Math.min(1,cloud+dt/.34); if (cloud>=1) mode=goal; } else { mode=goal; cloud=Math.max(0,cloud-dt/.5); }
      white.value=cloud; veil.visible=cloud>0; near.all.visible=mode===1; if (mode===1) { for (const c of root.children) if (![sky,near.all,billy,herd,veil].includes(c)) c.visible=false; herd.visible=billy.visible=true; const a=clamp(l,2.7,5.25); eye=near.show(a===L?n:10**a,a,t,billy); } else herd.children.forEach((c,i)=>{ const [x,z,a]=HERD[i]; c.position.set(x,height(x,z)-.05,z); c.rotation.y=a; c.visible=true; });
      first=false;
    } };
}
