/* Het gewicht van de Eiffeltoren, af te lezen aan de grond. Heel licht: ballonnen tillen hem op. Licht: hij wiebelt op het gras. Zwaar: hij zakt
   de grond in, bij elke zwaardere gok een stuk dieper, en duwt de aarde om zich heen omhoog. Bij een gekke gok buigt de hele aarde mee. De toren zelf blijft altijd even groot. Maten in meters. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { dome, grit, HEX, lens } from './optics.js';
import { tower } from './irontower.js';

const mix=(a,b,k)=>a+(b-a)*k, SUN=V(-.70,.10,-.70).normalize(), WAVE=300;
const curve=list=>x=>{ let i=1; while (i<list.length-1&&list[i][0]<x) i++; const [a,p]=list[i-1], [b,q]=list[i], s=k=>k<=0||k>=list.length-1?0:(list[k+1][1]-list[k-1][1])/(list[k+1][0]-list[k-1][0]), h=b-a, t=clamp((x-a)/h), u=t*t, w=u*t; return (2*w-3*u+1)*p+(w-2*u+t)*h*s(i-1)+(3*u-2*w)*q+(w-u)*h*s(i); };
// Hoeveel meter toren er onder de grond zit, en hoe breed hij is waar hij de grond in gaat (zelfde maten als in irontower.js).
const SUNK=curve([[2,0],[2.5,18],[3,42],[3.5,70],[4,100],[4.5,132],[5,164],[5.5,190],[6,205],[9,240]]), SIDE=curve([[0,50],[20,39],[57,27.5],[80,21],[115,14.5],[150,9],[190,5],[276,2.5]]), THICK=curve([[0,15.5],[57,10.5],[115,8],[190,6.5],[276,4]]), BEND=l=>smooth(5.1,6.02,l)**1.5/mix(330,300,smooth(6,9,l));

const SKY=`${HEX} uniform sampler2D grain; uniform float uFar, time; const vec3 SUN=vec3(${SUN.toArray().map(q=>q.toFixed(4))});
  vec3 dusk(vec3 d){ float e=max(d.y,0.), s=dot(normalize(d.xz+1e-5),normalize(SUN.xz))*.5+.5; vec3 low=mix(hex(196.,172.,204.),hex(250.,196.,164.),pow(s,3.)), mid=mix(hex(118.,136.,198.),hex(198.,158.,190.),s*s*.75); vec3 c=mix(low,mid,smoothstep(.0,.20,e)); c=mix(c,hex(64.,88.,160.),smoothstep(.10,.52,e)); c+=hex(255.,190.,130.)*.20*pow(s,14.)*exp(-e*9.); return mix(c,mix(hex(158.,112.,146.),hex(20.,25.,68.),smoothstep(-.55,.42,d.y)),uFar*.93); }
  vec3 heaven(vec3 d){ vec3 c=dusk(d); vec2 q=d.xz/(max(d.y,0.)+.16)*vec2(.055,.16); vec4 a=texture2D(grain,q+vec2(.13,.4)+time*.0004), b=texture2D(grain,q*3.1+.2); float k=smoothstep(.50,.74,a.r*.72+b.g*.34)*smoothstep(.015,.12,d.y)*(1.-uFar); float s=dot(normalize(d.xz+1e-5),normalize(SUN.xz))*.5+.5; c=mix(c,mix(hex(150.,140.,190.),hex(250.,186.,176.),s*.8+.2*b.r),k*.72); if (uFar>.01) { vec3 g=floor(d*170.), f=fract(sin(vec3(dot(g,vec3(12.9,78.2,37.7)),dot(g,vec3(39.3,11.1,83.1)),dot(g,vec3(73.1,52.2,9.1))))*43758.5); vec3 h=(g+.5)/170.; c+=vec3(1.,.95,.85)*step(.9965,f.x)*smoothstep(.0026,.0006,length(h-d))*uFar*(.3+f.y); } return c; }
  vec3 misty(vec3 c,vec3 v){ float t=length(v), k=1.-exp(-max(0.,t-420.)/3600.); return mix(c,dusk(normalize(vec3(v.x,max(v.y,0.)+.02*t,v.z))),k*(1.-.75*uFar)); }\n`;
// Hoe diep de grond ligt, en hoe die om de aarde gebogen is. Gelijk in js (voor de toren) en in de shaders.
const LAND=`uniform float uS, uW, uK, uSquash; uniform vec2 uLeg;
  float foot(vec2 p){ vec2 q=abs(p)-uLeg.x; return max(abs(q.x),abs(q.y))-uLeg.y+(sin(p.x*.61+p.y*.47)+sin(p.y*.83-p.x*.29))*min(1.,uS*.15); }
  float sag(vec2 p){ float r=length(p), m=foot(p), w=r+(5.*sin(p.x*.093+.7)+4.*sin(p.y*.117+2.1)+2.4*sin((p.x+p.y)*.23)); return exp(-pow((m-6.)/5.,2.))*uS*.75-uS*.5*(1.-smoothstep(-1.,3.,m))+exp(-pow((w-96.)/20.,2.))*uS*.45-uW*exp(-r*r/52000.); }
  vec3 wrap(vec2 p,float h){ float r=length(p); if (uK<1e-6) return vec3(p.x,h,p.y); r=min(r,3.1/uK); vec2 d=normalize(p+1e-5); float a=r*uK, s=sin(a), c=cos(a), R=1./uK; vec3 w=vec3(d.x*s*(R+h),(c-1.)*R+c*h,d.y*s*(R+h)); w.y=(w.y+R)*uSquash-R*uSquash; w.xz*=1.+(1.-uSquash)*.5*min(1.,r*uK); return w; }
  vec3 land(vec2 p){ return wrap(p,sag(p)); }
  vec3 upward(vec2 p,float e){ vec3 a=land(p+vec2(e,0.))-land(p-vec2(e,0.)), b=land(p+vec2(0.,e))-land(p-vec2(0.,e)); return normalize(cross(b,a)); }
  float river(float x){ return -268.-x*x*.00010+18.*sin(x*.0042+.5); }\n`;
const LIGHT=`vec3 soft(vec3 c,vec3 n,vec3 up){ float s=dot(n,SUN); return c*(mix(hex(112.,104.,140.),hex(160.,162.,206.),dot(n,up)*.5+.5)*1.02+hex(255.,186.,142.)*max(s*.8+.25,0.)*.62); }\n`;

/* ---------- vormen ---------- */
// Een Parijs' bouwblok om een binnenplaats: muren, zinken kap, schoorstenen. soort: 0 muur, 1 kap, 2 plat, 3 schoorsteen.
function block() {
  const P=[], N=[], K=[], Q=[], I=[], face=(p,kind,uv)=>{ const k=P.length/3, a=V(...p[0]), n=V(...p[1]).sub(a).cross(V(...p[2]).sub(a)).normalize(); p.forEach((e,i)=>{ P.push(...e); N.push(n.x,n.y,n.z); K.push(kind); Q.push(...(uv?uv[i]:[0,0])); }); I.push(k,k+1,k+2,k,k+2,k+3); };
  const ring=(o0,y0,o1,y1,kind,inward)=>{ const c=(o,y)=>[[-o,y,o],[o,y,o],[o,y,-o],[-o,y,-o]], a=c(o0,y0), b=c(o1,y1); for (let i=0; i<4; i++) { const j=(i+1)%4, f=[a[i],a[j],b[j],b[i]], u=[[i*100,y0],[i*100+o0*2,y0],[i*100+o1*2,y1],[i*100,y1]]; face(inward?[f[1],f[0],f[3],f[2]]:f,kind,inward?[u[1],u[0],u[3],u[2]]:u); } };
  ring(41,-6,41,19,0); ring(41,19,37.5,25.5,1); ring(37.5,25.5,31,27.5,2); ring(31,27.5,24.5,25.5,2); ring(24.5,25.5,21.5,19,1,true); ring(21.5,19,21.5,-6,0,true);
  for (let i=0; i<10; i++) { const s=i%4, t=(rnd(i*7+3)-.5)*56, [x,z]=[[t,31],[31,t],[t,-31],[-31,t]][s], [w,d]=s%2?[1.6,6]:[6,1.6], y0=25, y1=30.5; const c=(a,b,y)=>[x+a*w/2,y,z+b*d/2]; for (const f of [[[-1,1],[1,1]],[[1,1],[1,-1]],[[1,-1],[-1,-1]],[[-1,-1],[-1,1]]]) face([c(...f[0],y0),c(...f[1],y0),c(...f[1],y1),c(...f[0],y1)],3); face([c(-1,1,y1),c(1,1,y1),c(1,-1,y1),c(-1,-1,y1)],3); }
  const g=new THREE.InstancedBufferGeometry(); for (const [k,a,s] of [['position',P,3],['normal',N,3],['kind',K,1],['spot',Q,2]]) g.setAttribute(k,new THREE.Float32BufferAttribute(a,s)); g.setIndex(I); return g;
}
function crown() { const g=new THREE.IcosahedronGeometry(1,1), p=g.attributes.position, o=new THREE.InstancedBufferGeometry(); for (let i=0; i<p.count; i++) { const v=V().fromBufferAttribute(p,i), k=1+.16*Math.sin(v.x*7+v.y*3)*Math.cos(v.z*6); p.setXYZ(i,v.x*k,v.y*k,v.z*k); } o.setAttribute('position',p); o.setAttribute('normal',new THREE.Float32BufferAttribute(Array.from(p.array),3)); return o; }

let shapes;
export function ironWeight(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent; shapes??={ tower:tower(),block:block(),crown:crown() }; scene.fog=null;
  const u={ grain:{ value:grit() },time:{ value:0 },uFar:{ value:0 },uS:{ value:0 },uW:{ value:0 },uK:{ value:0 },uSquash:{ value:1 },uLeg:{ value:new THREE.Vector2(49.5,15.5) } };
  dome(root,SKY,u); const out=`
    #include <colorspace_fragment>`;

  /* ---------- grond ---------- : een rond net, fijn bij de voeten en grof in de verte */
  { const A=190, rows=[0]; let r=0; while (r<150) rows.push(r+=r<20?6:r<34?3:r<104?1.9:3); while (r<1500) rows.push(r*=1.075); for (const q of [2100,3200,5200,9000,16000]) rows.push(q); const pos=[], idx=[]; rows.forEach(q=>{ for (let i=0; i<A; i++) { const a=i/A*tau; pos.push(Math.cos(a)*q,0,Math.sin(a)*q); } }); for (let j=0; j<rows.length-1; j++) for (let i=0; i<A; i++) { const a=j*A+i, b=j*A+(i+1)%A; idx.push(a,a+A,b,b,a+A,b+A); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx);
    const m=mesh(root,g,new THREE.ShaderMaterial({ side:2,uniforms:u,vertexShader:`${LAND} varying vec2 p; varying vec3 w, n; varying float h; void main(){ p=position.xz; if (uK>1e-6) p*=min(1.,3.1/uK/max(1.,length(p))); h=sag(p); w=land(p); n=upward(p,1.6); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader:`${SKY} ${LIGHT} ${LAND} varying vec2 p; varying vec3 w, n; varying float h;
      void main(){ vec3 v=w-cameraPosition, N=normalize(n), up=normalize(w+vec3(0.,1./max(uK,1e-5),0.)); float far=length(v), px=far*.0011, r=length(p); vec4 a=texture2D(grain,p*.0061), b=texture2D(grain,p*.031+.4), c=texture2D(grain,p*.13); float fine=smoothstep(3.,.4,px);
        vec3 lawn=mix(hex(88.,122.,84.),hex(116.,146.,92.),a.r*.6+b.g*.5)*(.90+.2*c.r*fine), gravel=mix(hex(196.,176.,160.),hex(222.,204.,184.),b.r), stone=mix(hex(168.,160.,170.),hex(196.,186.,190.),a.g), street=mix(hex(112.,108.,128.),hex(134.,128.,146.),b.r);
        vec2 e=abs(fract(p/6.)-.5)*6.; stone*=1.-.24*smoothstep(.10+px,.02,min(3.-e.x,3.-e.y))*fine;
        // Het veld voor de toren, het plein eronder, de straten en de overkant.
        float ax=abs(p.x), field=step(-180.,p.y)*step(p.y,640.)*step(ax,178.); vec3 k=street; k=mix(k,gravel,field*smoothstep(176.,174.,ax)); float grass=field*max(max(smoothstep(37.,38.5,ax)*0.+smoothstep(38.5,37.,ax)*step(104.,p.y),smoothstep(60.,61.,ax)*smoothstep(150.,149.,ax)*step(-150.,p.y)*step(abs(p.y-20.)*0.+1.,1.)),0.); grass*=1.-smoothstep(5.,4.,abs(p.y-104.))-smoothstep(6.,5.,abs(p.y-262.))-smoothstep(6.,5.,abs(p.y-420.)); grass=clamp(grass,0.,1.); float square=smoothstep(94.,93.,max(ax,abs(p.y))); grass*=1.-square; k=mix(k,lawn,grass); k=mix(k,stone,square);
        float garden=step(p.y,-352.)*step(-520.,p.y)*step(ax,130.); k=mix(k,lawn,garden*smoothstep(26.,28.,ax));
        // Lange vegen licht van de lantaarns in de straten en het goud van de toren op het plein.
        k=soft(k,N,up); k+=hex(255.,178.,96.)*(.40*exp(-r*r/9000.)+.10*exp(-r*r/52000.))*(.5+.5*N.y); k*=1.-.42*smoothstep(26.,12.,max(abs(ax-uLeg.x),abs(abs(p.y)-uLeg.x))-uLeg.y+15.5);
        // Barsten in plein en gazon rond de kuil, en de aarde eronder.
        float steep=1.-dot(N,up), hurt=smoothstep(.35,.9,-dFdx(0.)+uS*.075*exp(-pow((r-80.)/46.,2.))); float crack=smoothstep(.13+.10*hurt,.02,texture2D(grain,p*.0135+.17).b)*hurt+smoothstep(.10,.02,texture2D(grain,p*.031).b)*hurt*.7*fine; k*=1.-.72*clamp(crack,0.,1.)*step(p.y,1e4);
        float dug=smoothstep(1.,5.,uS)*max(smoothstep(13.,8.,foot(p)+(b.g-.5)*9.),smoothstep(.12,.30,steep)*smoothstep(140.,110.,r)*.9); float layer=h-uS+3.*a.r+1.6*b.g; vec3 earth=mix(hex(126.,92.,74.),hex(158.,120.,92.),b.r); earth=mix(earth,hex(186.,160.,128.),smoothstep(-9.,-11.,layer)); earth=mix(earth,hex(142.,122.,116.),smoothstep(-24.,-27.,layer)); earth=mix(earth,hex(108.,98.,108.),smoothstep(-46.,-50.,layer)); earth*=.80+.34*c.r; earth=soft(earth,N,up)+hex(255.,170.,96.)*earth*.55*exp(-r*r/16000.); k=mix(k,earth,dug);
        // De Seine.
        float d=abs(p.y-river(p.x))-68.; if (d<9.) { float quay=smoothstep(9.,8.,d); k=mix(k,soft(hex(206.,192.,184.),N,up),quay); vec4 q=texture2D(grain,p*vec2(.006,.021)+time*vec2(.0022,.0011)), q2=texture2D(grain,p*vec2(.021,.07)-time*vec2(.003,.002)); vec3 nn=normalize(up+vec3((q.r-.5)*.07+(q2.g-.5)*.07,0.,(q.g-.5)*.12+(q2.r-.5)*.10)*smoothstep(12.,2.,px)); vec3 f=normalize(v), R=reflect(f,nn); R.y=abs(R.y); float fr=.30+.68*pow(1.-max(dot(-f,nn),0.),2.); vec3 s=dusk(R); float t=(river(p.x)-80.-p.y)/min(R.z,-.02), hh=R.y*t; s=mix(s,hex(112.,100.,140.)+hex(255.,176.,92.)*.30*smoothstep(.45,.6,texture2D(grain,vec2((p.x+R.x*t)*.021,.3)).r),smoothstep(34.,12.,hh)*.7*(1.-uFar)*step(R.z,-.02)); vec3 water=mix(hex(58.,72.,112.),s,fr); water*=1.-.35*smoothstep(-14.,-1.,d); k=mix(k,water,smoothstep(1.,-1.,d/(1.+px))); }
        // Ver weg: daken als een zacht patroon.
        float town=smoothstep(1250.,1500.,r); if (town>0.) { vec2 g=p/92., f=abs(fract(g)-.5); vec3 roof=mix(hex(104.,110.,146.),hex(150.,140.,166.),fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.)); k=mix(k,mix(mix(roof,hex(214.,170.,150.),smoothstep(.40,.46,max(f.x,f.y))*.35),hex(140.,128.,160.)*(.8+.4*a.r),smoothstep(1.4,2.6,px)),town); }
        gl_FragColor=vec4(misty(k,v),1.);${out} }` })); m.frustumCulled=false; }

  /* ---------- stad ---------- : elk blok staat vast op zijn eigen plek grond en kantelt daarmee mee */
  const stand=`attribute vec4 at; attribute vec3 more; vec3 stand(vec3 o,out vec3 up,out vec3 X,out vec3 Z){ vec2 q=at.xy; float r=length(q); up=upward(q,6.); float c=cos(at.z), s=sin(at.z); X=normalize(vec3(c,0.,-s)-up*dot(vec3(c,0.,-s),up)); Z=cross(X,up); float ok=uK<1e-6?1.:smoothstep(3.0,2.8,r*uK); return land(q)+(X*o.x+up*o.y+Z*o.z)*ok; }`;
  const many=(geo,at,more,vertex,fragment)=>{ const g=geo.clone(); g.setAttribute('at',new THREE.InstancedBufferAttribute(new Float32Array(at),4)); g.setAttribute('more',new THREE.InstancedBufferAttribute(new Float32Array(more),3)); g.instanceCount=at.length/4; const m=mesh(root,g,new THREE.ShaderMaterial({ side:2,uniforms:u,vertexShader:`${LAND} ${stand} varying vec3 w, n, top, m; ${vertex}`,fragmentShader:`${SKY} ${LIGHT} varying vec3 w, n, top, m; ${fragment}` })); m.frustumCulled=false; return m; };
  { const at=[], more=[], T=-.0; for (let i=-17; i<=17; i++) for (let j=-17; j<=17; j++) { const s=i*13+j*71+500, x=(i+.5)*91.6+(rnd(s)-.5)*3, z=j*91.6+38+(rnd(s+1)-.5)*3, r=Math.hypot(x,z), zr=-268-x*x*.00010+18*Math.sin(x*.0042+.5); if (r>1480||Math.abs(z-zr)<120||Math.abs(x)<226&&z>-240&&z<690||Math.abs(x)<178&&z<-340&&z>-560) continue; at.push(x,z,(rnd(s+2)-.5)*.05,.93+.07*rnd(s+3)); more.push(.86+.34*rnd(s+4),rnd(s+5),rnd(s+6)); }
    many(shapes.block,at,more,`attribute float kind; attribute vec2 spot; varying float k; varying vec2 q; void main(){ vec3 X, Z; m=more; k=kind; q=spot*vec2(1.,more.x); w=stand(position*vec3(at.w,more.x,at.w),top,X,Z); n=normalize(X*normal.x+top*normal.y+Z*normal.z); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      `varying float k; varying vec2 q; void main(){ vec3 v=w-cameraPosition, N=normalize(n); float px=length(v)*.0011; vec3 wall=mix(hex(206.,186.,176.),hex(232.,212.,194.),m.y), zinc=mix(hex(124.,128.,150.),hex(158.,156.,172.),m.z), c; vec3 glow=vec3(0.);
        if (k<.5) { vec2 g=q/vec2(4.0,3.7), f=abs(fract(g)-.5); vec2 id=floor(g); float win=smoothstep(.27+px*.2,.23,f.x)*smoothstep(.36+px*.2,.31,f.y)*step(0.,q.y), on=step(.76,fract(sin(dot(id,vec2(12.99,78.23))+m.y*91.)*43758.5)), vis=smoothstep(2.6,.8,px); c=soft(wall,N,top); c*=1.-.10*smoothstep(.46,.5,f.y)*vis; vec3 dark=hex(70.,74.,112.); c=mix(c,mix(dark,hex(255.,196.,126.)*1.02,on),win*vis+(1.-vis)*.20); c*=.62+.38*smoothstep(-2.,12.,q.y); }
        else if (k<1.5) { vec2 g=vec2(q.x/4.,(q.y-19.*m.x)/(6.5*m.x)); float f=abs(fract(g.x)-.5), win=smoothstep(.22+px*.2,.18,f)*smoothstep(.16,.24,g.y)*smoothstep(.78,.70,g.y), on=step(.74,fract(sin(floor(g.x)*17.3+m.z*77.)*4375.)), vis=smoothstep(2.6,.8,px); c=soft(zinc,N,top); c=mix(c,mix(hex(84.,90.,128.),hex(255.,200.,136.),on),win*vis); }
        else if (k<2.5) c=soft(zinc*1.10,N,top); else c=soft(hex(196.,136.,112.),N,top);
        gl_FragColor=vec4(misty(c,v),1.);${out} }`);
  }
  { const at=[], more=[]; let s=0; const tree=(x,z,k=1)=>{ s++; at.push(x+(rnd(s*3)-.5)*3,z+(rnd(s*3+1)-.5)*3,rnd(s)*6,k*(.88+.26*rnd(s+77))); more.push(rnd(s+31),rnd(s+11),0); };
    for (let z=118; z<620; z+=17) for (const x of [160,144]) if (Math.abs(z-262)>12&&Math.abs(z-420)>12) for (const t of [-1,1]) tree(t*x,z); for (let z=126; z<620; z+=24) for (const t of [-1,1]) if (Math.abs(z-262)>14&&Math.abs(z-420)>14) tree(t*52,z,.72); for (let z=-140; z<100; z+=19) for (const t of [-1,1]) for (const x of [158,140]) tree(t*x,z); for (let x=-900; x<900; x+=26) for (const t of [-1,1]) if (Math.abs(x)>24) tree(x,-268-x*x*.0001+18*Math.sin(x*.0042+.5)+t*86,.8);
    many(shapes.crown,at,more,`void main(){ vec3 X, Z; m=more; vec3 o=position*vec3(6.6,7.4,6.6)*at.w; o.y+=9.6*at.w; w=stand(o,top,X,Z); n=normalize(X*normal.x+top*normal.y+Z*normal.z); m.z=position.y; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      `void main(){ vec3 v=w-cameraPosition; vec3 c=mix(hex(66.,96.,80.),hex(104.,126.,80.),m.x); c=soft(c,normalize(n),top)*(.62+.42*smoothstep(-1.,.8,m.z)); gl_FragColor=vec4(misty(c,v),1.);${out} }`); }
  // De brug over de Seine en twee rondvaartboten.
  { const bar=new THREE.InstancedBufferGeometry().copy(new THREE.BoxGeometry(1,1,1).toNonIndexed()), at=[], more=[], add=(x,y,z,w,h,l)=>{ at.push(x,z,0,y); more.push(w,h,l); }; for (let i=0; i<12; i++) { const z=-181-i*14; add(0,4.4,z,26,2,14.2); for (const s of [-1,1]) add(s*12.4,6,z,1.2,1.4,14.2); } for (const z of [-206,-235,-264,-293,-322]) add(0,1.5,z,24,5,5);
    const body=c=>`void main(){ vec3 v=w-cameraPosition; vec3 c=${c}; gl_FragColor=vec4(misty(c,v),1.);${out} }`, vert=`uniform float ride; void main(){ vec3 X, Z; m=position*more; vec3 o=position*more+vec3(0.,at.w,0.); w=stand(o,top,X,Z); n=normalize(X*normal.x+top*normal.y+Z*normal.z); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`; many(bar,at,more,vert,body('soft(hex(206.,192.,186.),normalize(n),top)'));
    const hull=[[],[]], lit=[[],[]]; for (const [x,k] of [[150,1],[-210,-1],[420,1]]) { const z=-268-x*x*.0001+18*Math.sin(x*.0042+.5)+k*24; hull[0].push(x,z,-.05,1.4, x+k*24,z,-.05,1.6, x,z,-.05,7.2); hull[1].push(44,3.4,9.5, 7,2.8,6, 34,.6,9.6); lit[0].push(x,z,-.05,4.9); lit[1].push(33,4,8.6); } many(bar,hull[0],hull[1],vert,body('soft(hex(232.,226.,224.),normalize(n),top)')); many(bar,lit[0],lit[1],vert,body('mix(hex(255.,206.,140.),hex(120.,110.,140.),step(.40,abs(fract(m.x/3.3)-.5)))')); }
  // Losgeraakte tegels rond de kuil.
  { const at=[], more=[]; for (let i=0; i<150; i++) { const f=i%2, a=rnd(i)*tau, r=f?66+rnd(i+9)*70:21+rnd(i+4)*13, cx=f?0:(i%4<2?-49.5:49.5), cz=f?0:(i%8<4?-49.5:49.5), x=cx+Math.cos(a)*r, z=cz+Math.sin(a)*r; at.push(x,z,rnd(i+3)*6,3.4+4.4*rnd(i+5)); more.push(rnd(i+8),rnd(i+12),f); } const g=new THREE.InstancedBufferGeometry().copy(new THREE.BoxGeometry(1,.24,.8).toNonIndexed());
    many(g,at,more,`void main(){ vec3 X, Z; m=more; float on=smoothstep(m.z>.5?2.:1.,m.z>.5?16.:6.,uS*(.6+.8*m.x)); vec3 o=position; float t=(m.y-.5)*1.5*on; o.xy=vec2(o.x*cos(t)-o.y*sin(t),o.x*sin(t)+o.y*cos(t)); vec3 nn=vec3(normal.x*cos(t)-normal.y*sin(t),normal.x*sin(t)+normal.y*cos(t),normal.z); o*=at.w*on; o.y+=on*at.w*(.10+.32*abs(sin(t)))-.4; w=stand(o,top,X,Z); n=normalize(X*nn.x+top*nn.y+Z*nn.z); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      `void main(){ vec3 v=w-cameraPosition; vec3 c=mix(hex(176.,166.,172.),hex(206.,194.,192.),m.y); gl_FragColor=vec4(misty(soft(c,normalize(n),top)+c*hex(255.,170.,96.)*.4,v),1.);${out} }`); }

  /* ---------- toren en ballonnen ---------- */
  const plain=(extra,frag)=>new THREE.ShaderMaterial({ side:2,uniforms:{ ...u,...extra },vertexShader:'varying vec3 w, n, o; varying vec3 tint; void main(){ o=position; tint=vec3(1.); vec4 p=vec4(position,1.); vec3 q=normal;\n#ifdef USE_INSTANCING\n p=instanceMatrix*p; q=mat3(instanceMatrix)*q;\n#endif\n#ifdef USE_INSTANCING_COLOR\n tint=instanceColor;\n#endif\n#ifdef USE_COLOR\n tint=color;\n#endif\n p=modelMatrix*p; w=p.xyz; n=normalize(mat3(modelMatrix)*q); gl_Position=projectionMatrix*viewMatrix*p; }',fragmentShader:`${SKY} ${LIGHT} varying vec3 w, n, o, tint; ${frag}` });
  const lift=group(root), sway=group(lift), iron=mesh(sway,shapes.tower,plain({},`void main(){ vec3 v=w-cameraPosition, N=normalize(n); if (dot(N,v)>0.) N=-N; float y=o.y, stone=step(y,5.01)*step(33.,max(abs(o.x),abs(o.z))); vec3 c=mix(hex(140.,112.,90.),hex(204.,190.,180.),stone); vec3 k=soft(c,N,vec3(0.,1.,0.)); float inside=smoothstep(66.,20.,length(o.xz)+y*.12); k+=c*hex(255.,184.,104.)*(1.25*max(-N.y*.6+.45,0.)+.75*inside)*mix(1.25,.72,smoothstep(0.,300.,y)); gl_FragColor=vec4(misty(k,v*.6),1.);${out} }`)); iron.frustumCulled=false;
  const COLORS=['#e2574c','#f2a541','#f6d66b','#f4ece0','#e98aa0','#7fb7d6','#8a7fc4'], B=56, air=group(sway), balls=new THREE.InstancedMesh(new THREE.SphereGeometry(1,18,13),plain({},`void main(){ vec3 v=normalize(w-cameraPosition), N=normalize(n); vec3 k=soft(tint,N,vec3(0.,1.,0.))*1.05+tint*.16; float rim=pow(1.-max(dot(-v,N),0.),2.5); k+=dusk(reflect(v,N))*(.10+.35*rim); k+=vec3(1.,.9,.8)*pow(max(dot(reflect(v,N),SUN),0.),60.)*.7; gl_FragColor=vec4(misty(k,w-cameraPosition),1.);${out} }`),B), o3=new THREE.Object3D(); balls.frustumCulled=false; air.add(balls);
  const bunch=Array.from({ length:B },(_,i)=>{ const y=1-(i+.5)/B*1.72, a=i*2.39996, q=Math.sqrt(Math.max(0,1-y*y)); return { p:V(Math.cos(a)*q*62,430+y*56,Math.sin(a)*q*62),r:15.5+4*rnd(i+4),k:rnd(i+20) }; }); bunch.forEach((b,i)=>balls.setColorAt(i,new THREE.Color(COLORS[Math.floor(rnd(i*3+1)*COLORS.length)])));
  const strings=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(B*6),3)),new THREE.LineBasicMaterial({ color:'#6d5a72',transparent:true,opacity:.75 })); strings.frustumCulled=false; air.add(strings);

  /* ---------- camera en beweging ---------- */
  const view=lens(scene,item,{ near:4,far:20000,room:.95 }), s={ l:0,on:0 }; let n=0, first=true, go=0;
  return { width:6,height:4,dir:[0,.15,1],look:[0,.5,0],
    set(v) { n=v||0; },
    update(t,dt) {
      if (first) { const glow=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; for (const q of scene.children) if (q.isLight) q.visible=true; }
      const L=n?Math.log10(Math.max(1,n)):null, k=first?1:glide(dt,3.4), want=L??2.15; s.l+=(want-s.l)*k; if (Math.abs(want-s.l)<.0008) s.l=want; const l=s.l; go+=dt; u.time.value=t;
      // De grond. D: zo diep zit de toren erin.
      const D=l<=2?0:Math.max(0,SUNK(l)), S=16*(1-Math.exp(-D/45)), W=D*.16, K=BEND(l), far=smooth(5.2,6,l); u.uS.value=S; u.uW.value=W; u.uK.value=K<1e-5?0:K; u.uLeg.value.set(SIDE(D),THICK(D)); u.uFar.value=far; u.uSquash.value=1-.24*smooth(5.9,8.6,l);
      // De toren: hangt, wiebelt, staat, zakt.
      const hang=1-smooth(0,1,l), up=hang*34, still=L===null?1-s.on*0:0, A=still?0:.19*smooth(.55,1.05,l)*(1-smooth(1.15,2.75,l)), ph=1.05+go*mix(1.5,1.05,smooth(1,2.5,l)), a=A*Math.sin(ph)+(still?0:.045*hang*Math.sin(go*.8+.9)); lift.position.set(hang*7*Math.sin(go*.43),up-D-W,0); sway.rotation.set(0,0,a);
      if (hang<.02) { const e=Math.abs(a); lift.position.y+=Math.sin(e)*62; lift.position.x+=Math.sign(a)*-(1-Math.cos(e))*62; } else lift.position.y+=Math.sin(Math.abs(a))*62*smooth(.6,1,l);
      // Ballonnen: laten bij genoeg gewicht los en verdwijnen omhoog.
      const loose=smooth(.92,1.5,l), some=!still&&loose<1; air.visible=some; if (some) { const pos=strings.geometry.attributes.position; bunch.forEach((b,i)=>{ const f=loose*(1+b.k), x=b.p.x*(1+f*1.2)+Math.sin(go*.7+i)*1.6, y=b.p.y+f*f*520+f*60+Math.sin(go*.9+i*2)*2, z=b.p.z*(1+f*.8); o3.position.set(x,y,z); o3.scale.set(b.r,b.r*1.12,b.r).multiplyScalar(1-loose*.55); o3.updateMatrix(); balls.setMatrixAt(i,o3.matrix); pos.setXYZ(i*2,x,y-b.r*1.1,z); pos.setXYZ(i*2+1,x*(f>.02?1:0),f>.02?y-b.r*1.1-70*(1-loose):322,z*(f>.02?1:0)); }); balls.instanceMatrix.needsUpdate=true; pos.needsUpdate=true; }
      // Kader.
      const tall=smooth(1.05,.62,view.wide||1), bal=smooth(1.35,.9,l)*(still?0:1), G=K>1e-5?1/K:1e5, q=smooth(5.4,5.99,l), sq=u.uSquash.value; view.tilt=mix(mix(.05,.17,smooth(2,5,l)),.16,q); view.turn=mix(.34,.30,q); view.used=0; const y0=0;
      const top=mix(330,502+up,bal); view.put(-70,y0-10,60); view.put(70,y0-10,60); view.put(-96,-20,90); view.put(96,-20,90); view.put(-18,Math.max(top+y0,mix(top,250,q)),0); view.put(18,Math.max(top+y0,mix(top,250,q)),0); if (bal>.01) { view.put(-78*bal,420+up,0); view.put(78*bal,420+up,0); }
      if (q>0) for (let i=0; i<10; i++) { const e=i/10*tau, wide=1+(1-sq)*.5; view.put(mix(0,Math.cos(e)*Math.min(G,900)*wide*1.10,q),mix(y0,-Math.min(G,900)*sq+Math.sin(e)*Math.min(G,900)*sq*1.10,q),0); }
      view.near=Math.max(4,view.dist*.02); s.on=n?1:0; first=false;
    } };
}
