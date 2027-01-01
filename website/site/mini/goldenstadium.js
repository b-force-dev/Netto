/* Een stadion op het gouden uur, met de springbak langs de baan en daarbuiten de stad, de kust en de zee. Eén eenheid is een meter.
   De afzetbalk eindigt op x = 0; het zand loopt van daar naar +x. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { HEX, grit, shadows } from './optics.js';
import { smooth } from './diorama.js';
import { tau } from './kit.js';

export const SUN=V(-.80,.205,-.56).normalize(), PIT=40, HALF=1.5;
const OVAL={ x:14,z:-31,a:98,b:60 }, F=v=>v.toFixed(4);
export const shared=()=>({ uTime:{ value:0 },uGrit:{ value:grit() },uHaze:{ value:900 },uSpace:{ value:0 } });
export const AIR=`uniform float uTime, uHaze, uSpace; uniform sampler2D uGrit; ${HEX} const vec3 SUN=vec3(${F(SUN.x)},${F(SUN.y)},${F(SUN.z)});
  float toSun(vec3 d){ return pow(clamp(dot(normalize(d.xz+1e-5),normalize(SUN.xz))*.5+.5,0.,1.),3.); }
  vec3 gold(vec3 d){ float h=max(d.y,0.), s=toSun(d); vec3 c=mix(hex(214.,168.,160.),hex(255.,222.,150.),s); c=mix(c,mix(hex(190.,156.,176.),hex(255.,190.,112.),s),smoothstep(.0,.12,h)); c=mix(c,mix(hex(118.,136.,184.),hex(222.,172.,140.),s),smoothstep(.09,.32,h)); return mix(c,hex(62.,98.,158.),smoothstep(.28,.80,h)); }
  vec3 haze(vec3 c, vec3 p){ vec3 d=p-cameraPosition; float t=length(d); d/=t; float fog=(1.-exp(-t/uHaze))*(1.-uSpace), a=max(0.,dot(d,SUN)); return mix(c,gold(vec3(d.x,max(d.y,.01),d.z))*.96,fog)+vec3(1.,.66,.30)*pow(a,8.)*.10*smoothstep(8.,120.,t)*(1.-uSpace); }\n`;
export const SKY=`${AIR} float puff(vec2 q){ return texture2D(uGrit,q).r*.56+texture2D(uGrit,q*vec2(2.3,2.6)+.3).g*.28+texture2D(uGrit,q*5.1+.6).r*.16; }
  vec3 heaven(vec3 d){
    if (uSpace>.5) { vec3 sp=d*34., id=floor(sp); float b=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453), e=fract(b*91.7), star=smoothstep(.085,.0,length(fract(sp)-.3-.4*vec3(e,fract(e*37.),fract(e*71.)))/(.25+.6*b*b*b))*step(.40,b); return hex(7.,9.,26.)+hex(70.,54.,110.)*.30*smoothstep(.4,.8,texture2D(uGrit,vec2(atan(d.x,-d.z)*.3,d.y*.8)+.2).r)+vec3(1.,.96,.90)*star*(.75+.25*sin(uTime+b*60.)); }
    vec3 c=gold(d); float h=d.y, az=atan(d.x,-d.z), s=toSun(d), o=acos(clamp(dot(d,SUN),-1.,1.));
    vec2 w=vec2(az*.42+uTime*.0006+.13,h*1.9+.32); float base=.10+.05*texture2D(uGrit,vec2(az*.19,.4)).g, lift=smoothstep(base+.40,base,h), n=puff(w), m=puff(w+vec2(.014,-.018)); float a=smoothstep(.50,.60,n*(.62+.52*lift)+.05*lift)*smoothstep(base-.02,base+.05,h), lit=clamp((n-m)*7.+.5,0.,1.);
    vec3 cl=mix(mix(hex(150.,128.,160.),hex(224.,146.,112.),s),mix(hex(248.,196.,170.),vec3(1.25,1.02,.70),s),lit*.8+.2*exp(-o*3.)); c=mix(c,cl,a*.86);
    vec2 q=vec2(az*.5,h*4.2); float veil=texture2D(uGrit,q*vec2(.8,2.2)+vec2(uTime*.0004,.1)).r*.6+texture2D(uGrit,q*vec2(2.1,5.)+.5).g*.4; c=mix(c,mix(hex(226.,176.,176.),hex(255.,226.,168.),s),smoothstep(.52,.76,veil)*smoothstep(.24,.40,h)*.5);
    float H1=.012+.045*texture2D(uGrit,vec2(az*.13+.1,.3)).r, H2=.002+.030*texture2D(uGrit,vec2(az*.23+.45,.8)).g; float up=1./(1.+max(0.,cameraPosition.y)*.004); H1*=.4+.6*up; H2*=up; c=mix(c,mix(hex(160.,132.,160.),hex(250.,186.,120.),s),smoothstep(.0014,-.0014,h-H1)*.75*up); c=mix(c,mix(hex(136.,114.,146.),hex(236.,164.,100.),s),smoothstep(.0014,-.0014,h-H2)*.85*up);
    return c+vec3(1.,.74,.38)*exp(-o*5.5)*.55+vec3(1.,.86,.56)*exp(-o*26.)*1.2+vec3(3.,2.6,1.9)*smoothstep(.034,.028,o); }\n`;

/* Verf met de gouden nevel erin. edge: randlicht van de lage zon, voor huid en stof. bump: glsl die normal aanpast. */
export function gilt(u,{ options={},glsl='',key='',edge=0,extra={},vert='',head='',bump='' }={}) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.82,...options }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u,extra);
    s.vertexShader='uniform float uTime; varying vec3 vW, vL;\n'+head+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vert).replace('#include <project_vertex>','#include <project_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vW=(modelMatrix*q).xyz; vL=position; }');
    s.fragmentShader='varying vec3 vW, vL;\n'+AIR+head+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${glsl} }`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+bump).replace('#include <opaque_fragment>',`${edge?`{ float ndv=clamp(dot(normal,normalize(vViewPosition)),0.,1.), f=pow(1.-ndv,2.6); vec3 sv=normalize((viewMatrix*vec4(SUN,0.)).xyz); outgoingLight+=vec3(1.,.62,.27)*f*smoothstep(-.35,.75,dot(normal,sv))*${edge.toFixed(2)}; }`:''} outgoingLight=haze(outgoingLight,vW);\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'goud'+key; return m;
}
const O=new THREE.Object3D(), C=new THREE.Color();
export function many(parent,geo,mat,spots,cast=false) { const m=new THREE.InstancedMesh(geo,mat,spots.length); m.frustumCulled=false; m.castShadow=cast; m.receiveShadow=true; spots.forEach(([x,y,z,a,sx,sy,sz,c],i)=>{ O.position.set(x,y,z); O.rotation.set(0,a,0); O.scale.set(sx,sy,sz); O.updateMatrix(); m.setMatrixAt(i,O.matrix); if (c) m.setColorAt(i,C.set(c)); }); parent.add(m); return m; }
const RING=`float ring(vec2 p){ vec2 q=abs(p-vec2(${F(OVAL.x)},${F(OVAL.z)})), r=vec2(${F(OVAL.a)},${F(OVAL.b)}); float s=max(q.x-(r.x-r.y),0.); return length(vec2(s,q.y))-r.y; }\n`; // afstand tot de binnenmuur

/* ---------- grond ---------- : gras met banen, de atletiekbaan, de aanloop, en buiten de muren stad, akkers en zee */
export function ground(parent,u) {
  const g=new THREE.RingGeometry(.05,400000,48,64), P=g.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), r=Math.hypot(x,y), k=(.05+400000*(r/400000)**6)/r; P.setXY(i,x*k,y*k); } g.rotateX(-Math.PI/2); g.deleteAttribute('uv');
  const m=gilt(u,{ key:'grond',head:RING,options:{ vertexColors:false,roughness:.92 },glsl:`vec2 p=vW.xz; float t=length(vW-cameraPosition), w=max(length(fwidth(p)),1e-4), D=ring(p); vec4 a=texture2D(uGrit,p*.031), b=texture2D(uGrit,p*.43), c=texture2D(uGrit,p*vec2(2.9,2.6)); float fine=smoothstep(.12,.01,w); if (p.x>.0&&p.x<${F(PIT)}&&abs(p.y)<1.52) discard;
      float mow=smoothstep(-.1,.1,sin(p.x*.52+p.y*.10)); vec3 grass=mix(hex(74.,104.,40.),hex(118.,146.,60.),mow*.6+.4*a.r)*(.66+.40*b.g+.8*(c.a-.45)*fine);
      // Baan: rood kunststof met witte lijnen. Aanloop met de balk.
      vec3 rubber=mix(hex(150.,66.,44.),hex(184.,88.,58.),a.g*.5+b.r*.5)*(.82+.5*(c.a-.3)*fine); float line=abs(fract((D+3.2)/1.22)-.5)*1.22, track=step(D,-3.2)*step(-12.96,D); vec3 oval=mix(rubber,hex(240.,232.,214.),smoothstep(.61-.05-w,.61-.05+w*.2,line)*min(1.,.06/w)); vec3 col=mix(grass,oval,track);
      float run=step(abs(p.y),.86)*step(p.x,.0)*step(-46.,p.x), rl=smoothstep(.055+w,.055-w,abs(abs(p.y)-.66)); vec3 lane=mix(rubber,hex(240.,232.,214.),rl*(.85+.2*b.g)); float bx=p.x+.10; lane=mix(lane,mix(hex(246.,242.,230.),hex(206.,190.,160.),smoothstep(.55,.75,b.r*.6+c.g*.4)*.6),smoothstep(.10+w,.10-w,abs(bx))*step(abs(p.y),.61)); lane*=1.-.6*smoothstep(.012+w,.012-w,abs(abs(bx)-.106))*step(abs(p.y),.62); col=mix(col,lane,run);
      float apron=step(abs(p.y),2.1)*step(-.0,p.x)*step(p.x,${F(PIT+.6)}); col=mix(col,grass*.92,apron*0.);
      // Zandkorrels die naast de bak zijn beland.
      float spill=smoothstep(2.6,1.55,abs(p.y))*smoothstep(-1.2,.0,p.x)*step(p.x,${F(PIT+1.5)}); col=mix(col,hex(214.,176.,118.)*(.8+.4*c.a),smoothstep(.62,.72,c.g*.5+b.r*.3+.24*spill)*spill*.8*fine);
      if (D>16.) { // de stad: blokken, straten, parken, en verderop het land
        vec2 f=p*mat2(.96,-.28,.28,.96)/vec2(120.,84.); vec2 id=floor(f), q=(fract(f)-.5)*vec2(120.,84.); float k=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5), street=smoothstep(6.+w,6.-w,min(60.-abs(q.x),42.-abs(q.y))); vec2 h=floor(q/vec2(15.,14.)); float hk=fract(sin(dot(h+id*17.,vec2(41.3,289.1)))*43758.5);
        vec3 roofs=mix(hex(176.,104.,72.),hex(214.,184.,150.),hk)*(.62+.5*a.r); vec3 park=mix(hex(60.,86.,40.),hex(98.,118.,56.),a.g)*(.6+.8*b.r); vec3 town=mix(k<.22?park:roofs,hex(150.,132.,118.),street*.8); float edge=smoothstep(3400.,5600.,length(p*vec2(.8,1.))+1800.*(texture2D(uGrit,p*.00009).r-.5)); vec3 field=mix(hex(122.,130.,62.),hex(206.,170.,92.),fract(sin(dot(floor(p/vec2(420.,310.)),vec2(12.9,78.2)))*43758.5))*(.8+.4*texture2D(uGrit,p*.0017).r); town=mix(town,field,edge);
        float shore=p.x+.22*p.y+700.*(texture2D(uGrit,p*.00016+.3).r-.5)+160.*(texture2D(uGrit,p*.0009).g-.5)-1900.; vec3 v=normalize(vW-cameraPosition); float isle=smoothstep(.70,.72,texture2D(uGrit,p*.0000125+.12).r*.7+texture2D(uGrit,p*.00007).g*.3+.03); float sea=smoothstep(-20.-w,20.+w,shore)*(1.-isle*step(4200.,shore)); vec2 n2=(texture2D(uGrit,p*.0011+uTime*.0006).rg-.5)+(texture2D(uGrit,p*.0067-uTime*.0011).rg-.5)*.7; vec3 r=reflect(v,normalize(vec3(n2.x*.42,1.,n2.y*.42))); r.y=abs(r.y); vec3 water=mix(hex(34.,72.,96.),gold(r),.30+.60*pow(1.-max(-v.y,0.),4.))+vec3(1.4,1.05,.62)*pow(max(0.,dot(r,SUN)),90.)*1.6; vec3 sand=hex(232.,200.,146.); town=mix(town,sand,smoothstep(-70.,-30.,shore)*(1.-sea)); col=mix(town,water,sea); emit=sea; }
      diffuseColor.rgb=col;` });
  const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); s.fragmentShader=s.fragmentShader.replace('void main() {','float emit=0.; void main() {').replace('outgoingLight=haze(','if (emit>0.) outgoingLight=mix(outgoingLight,diffuseColor.rgb,emit); outgoingLight=haze('); };
  const mesh=new THREE.Mesh(g,m); mesh.position.y=-.002; mesh.frustumCulled=false; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}

// Echte sprietjes langs de bak; het veldje schuift met de camera mee en blijft toch op zijn plek staan.
export function turf(parent,u) {
  const pos=[], nor=[], rgb=[]; for (let i=0; i<8; i++) { const a=i*2.4, r=.10*Math.sqrt((i+.5)/8), x=Math.sin(a)*r, z=Math.cos(a)*r, h=.030+.036*rnd(i+2), b=a+1.2+rnd(i), wx=Math.cos(b)*.0045, wz=-Math.sin(b)*.0045; for (const [p,t] of [[[x-wx,0,z-wz],.62],[[x+wx,0,z+wz],.62],[[x+Math.sin(b)*h*.5,h,z+Math.cos(b)*h*.5],1.45]]) { pos.push(...p); nor.push(0,1,0); rgb.push(.40*t,.47*t,.085*t); } }
  const g=new THREE.BufferGeometry(); for (const [k,d] of [['position',pos],['normal',nor],['color',rgb]]) g.setAttribute(k,new THREE.Float32BufferAttribute(d,3));
  const spots=[]; for (let i=0; i<5200; i++) { const q=rnd(i*5+2)**1.5, z=(rnd(i*7+1)<.72?1:-1)*(1.70+6.5*q), s=.75+.7*rnd(i+7); spots.push([rnd(i*3+1)*14,0,z,rnd(i+9)*tau,s,s*(.7+.6*rnd(i+4)),s,['#ffffff','#f4ecc0','#dfe8b4'][i%3]]); }
  const WRAP='{ float X=instanceMatrix[3].x, c=cameraPosition.x-3., k=c+mod(X-c,14.)-7.; float d=abs(k-c)/7.; transformed*=smoothstep(1.,.7,d); vec3 a0=vec3(instanceMatrix[0].xyz), a2=vec3(instanceMatrix[2].xyz); transformed+=vec3(a0.x,0.,a2.x)/dot(a0,a0)*(k-X); transformed.xz+=position.y*position.y*3.*vec2(sin(uTime*1.7+X*2.),cos(uTime*1.3+X)); }';
  const m=many(parent,g,gilt(u,{ key:'spriet',options:{ side:2,roughness:1 },vert:WRAP }),spots); return m;
}

/* ---------- tribune ---------- : een ovaal van twee ringen vol publiek, met vlaggenmasten op de rand */
export function stands(parent,u) {
  const CUT=[[0,0,0],[0,1.25,0],[.5,1.25,0],[.5,1.3,1],[12.5,7.2,1],[12.5,7.2,0],[12.5,9.0,2],[13.0,9.0,2],[13.0,9.1,1],[23,15.2,1],[23,15.2,0],[23,16.6,0],[24.2,16.6,0],[24.2,0,0]], N=132, pos=[], info=[], idx=[], W=CUT.length, straight=OVAL.a-OVAL.b, len=2*Math.PI*OVAL.b+4*straight;
  for (let i=0; i<=N; i++) { let s=i/N*len, x, z, nx, nz; const h=Math.PI*OVAL.b; if (s<2*straight) { x=straight-s; z=OVAL.b; nx=0; nz=1; } else if ((s-=2*straight)<h) { const a=Math.PI/2+s/OVAL.b; nx=Math.cos(a); nz=Math.sin(a); x=-straight+nx*OVAL.b; z=nz*OVAL.b; } else if ((s-=h)<2*straight) { x=-straight+s; z=-OVAL.b; nx=0; nz=-1; } else { s-=2*straight; const a=-Math.PI/2+s/OVAL.b; nx=Math.cos(a); nz=Math.sin(a); x=straight+nx*OVAL.b; z=nz*OVAL.b; }
    CUT.forEach(([r,y,k],j)=>{ pos.push(OVAL.x+x+nx*r,y,OVAL.z+z+nz*r); info.push(i/N*len*(1+.18*r/OVAL.b),r,k); if (i<N&&j<W-1&&CUT[j+1][2]===k) { const a=i*W+j, b=a+W; idx.push(a,b,a+1,a+1,b,b+1); } }); }
  let g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('info',new THREE.Float32BufferAttribute(info,3)); g.setIndex(idx); g=g.toNonIndexed(); g.computeVertexNormals();
  const m=gilt(u,{ key:'tribune',options:{ vertexColors:false,side:2,roughness:.95 },head:'varying vec3 vI;\n',vert:'vI=info;',glsl:`vec3 c; float row=vW.y/.40, seat=vI.x/.52; vec2 f=vec2(fwidth(seat),fwidth(row)); float near=clamp(1.5-max(f.x,f.y)*1.2,0.,1.);
      if (vI.z<.5) c=mix(hex(188.,170.,150.),hex(150.,132.,122.),texture2D(uGrit,vec2(vI.x*.05,vW.y*.2)).r)*(vW.y<1.3?.9:.8);
      else if (vI.z<1.5) { vec2 id=vec2(floor(seat+.5*mod(floor(row),2.)),floor(row)), q=fract(vec2(seat+.5*mod(floor(row),2.),row))-.5; float a=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5), b=fract(a*37.7), hd=smoothstep(.26,.18,length((q-vec2(0.,.2))*vec2(1.,.9))), bd=smoothstep(.44,.36,abs(q.x))*smoothstep(.14,.0,q.y); vec3 cloth=a<.25?hex(240.,224.,196.):a<.5?hex(196.,74.,48.):a<.7?hex(56.,92.,140.):a<.86?hex(236.,170.,62.):hex(76.,60.,66.); vec3 crowd=mix(hex(74.,58.,56.),cloth*(.6+.5*b),bd*.9); crowd=mix(crowd,mix(hex(120.,78.,56.),hex(208.,160.,124.),b),hd)*step(.08,a)+hex(74.,58.,56.)*step(a,.08); vec3 blur=mix(hex(136.,94.,80.),hex(196.,142.,108.),texture2D(uGrit,vec2(vI.x*.09,vI.y*.12)).r*.7+.6*(texture2D(uGrit,vec2(vI.x*.7,vI.y*.9)).a-.3)); c=mix(blur,crowd,near); float stair=smoothstep(.62,.5,abs(mod(vI.x,13.)-6.5)); c=mix(c,hex(176.,160.,146.),stair*.7); }
      else c=1.15*mix(hex(214.,196.,168.),hex(196.,92.,58.),step(.5,fract(vI.x/26.)))*(.8+.3*texture2D(uGrit,vec2(vI.x*.03,.4)).r);
      diffuseColor.rgb=c*1.25; if (vI.z>.5&&vI.z<1.5) { vec2 fq=vec2(floor(vI.x/.8),floor(row*.5)); float fl=fract(sin(dot(fq,vec2(91.7,47.3)))*43758.5); glim=step(.9985,fract(fl+floor(uTime*3.+fl*9.)*.6180339))*smoothstep(.42,.05,length((fract(vec2(vI.x/.8,row*.5))-.5))); }` }), old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); s.vertexShader='attribute vec3 info;\n'+s.vertexShader; s.fragmentShader=s.fragmentShader.replace('void main() {','float glim=0.; void main() {').replace('outgoingLight=haze(','outgoingLight+=glim*vec3(2.4,2.3,2.1); outgoingLight=haze('); };
  const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; mesh.receiveShadow=true; parent.add(mesh);
  // Lichtmasten: vakwerk met een raam vol lampen, nog uit.
  const mast=bake((g,{ rod,box })=>{ const T='#8b7f86'; for (const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]]) rod(g,T,[x*1.5,0,z*1.5],[x*.5,34,z*.5],.16); for (let i=0; i<9; i++) { const y=i*3.8, r=1.5-y/34, q=1.5-(y+3.8)/34; for (const [a,b] of [[[-1,-1],[1,-1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]],[[1,-1],[1,1]]]) rod(g,T,[a[0]*r,y,a[1]*r],[b[0]*q,y+3.8,b[1]*q],.07); } box(g,'#5d555e',0,37,0,8.4,6,.5,.1); for (let i=0; i<4; i++) for (let j=0; j<6; j++) shine(box(g,'#efe2c8',(j-2.5)*1.34,35+i*1.34,.36,1.0,1.0,.22,.1),.8); });
  const steel=gilt(u,{ key:'staal',options:{ roughness:.6 } }), at=[[-52,-101],[62,-108],[128,-62],[120,14],[-88,-60],[-60,44]]; many(parent,mast,steel,at.map(([x,z])=>[x,0,z,Math.atan2(OVAL.x-x,OVAL.z-z),1,1,1]));
  // Wimpels op de bovenrand, zonder teken erop.
  const flag=new THREE.PlaneGeometry(4.2,1.5,8,1).translate(2.1,0,0); { const P=flag.attributes.position; for (let i=0; i<P.count; i++) P.setY(i,P.getY(i)*(1-P.getX(i)/4.2*.75)); flag.deleteAttribute('uv'); flag.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(P.count*3).fill(1),3)); }
  const poles=[], flags=[]; for (let i=0; i<44; i++) { const a=i/44*tau, c=Math.cos(a), s=Math.sin(a), k=1/Math.pow(Math.pow(Math.abs(c)/(OVAL.a+23.6),2.7)+Math.pow(Math.abs(s)/(OVAL.b+23.6),2.7),1/2.7), x=OVAL.x+c*k, z=OVAL.z+s*k; poles.push([x,14,z,0,1,1,1]); flags.push([x,22.3,z,.80,1.25,1.25,1,['#f2e4c6','#d9683a','#4d7390','#e2ae4c'][i%4]]); }
  many(parent,new THREE.CylinderGeometry(.09,.12,9.2,5).translate(0,4.6,0),gilt(u,{ key:'paal',options:{ vertexColors:false,color:'#d8c8b4' } }),poles);
  many(parent,flag,gilt(u,{ key:'vlag',options:{ side:2 },vert:'{ float k=transformed.x/4.2; transformed.z+=k*.45*sin(transformed.x*2.1-uTime*4.+instanceMatrix[3].x); transformed.y+=k*.18*sin(transformed.x*1.4-uTime*3.+instanceMatrix[3].z)-k*k*.4; }',head:'',glsl:'' }),flags);
}

/* ---------- de stad ---------- */
export function town(parent,u) {
  const g=new THREE.BoxGeometry(1,1,1).translate(0,.5,0); g.deleteAttribute('uv'); g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(72).fill(1),3)); const spots=[], tones=['#e6cba6','#d8ab84','#efe0c4','#c98f6c','#dcc3a8','#b9a08e'];
  for (let i=0; i<16000&&spots.length<1700; i++) { const a=-1.75+3.4*rnd(i*3+5), r=130+4600*rnd(i*5+7)**1.7, X=Math.sin(a)*r+20, Z=-Math.cos(a)*r-20, fx=X*.96+Z*-.28, fz=X*.28+Z*.96; const cx=(fx/120-Math.floor(fx/120)-.5)*120, cz=(fz/84-Math.floor(fz/84)-.5)*84; if (60-Math.abs(cx)<17||42-Math.abs(cz)<15||X+.22*Z>1500) continue; const o=Math.hypot(Math.max(0,Math.abs(X-OVAL.x)-(OVAL.a-OVAL.b)),Z-OVAL.z)-OVAL.b; if (o<44) continue; const w=12+14*rnd(i+1), d=11+11*rnd(i+4), h=(r<420?.7:1)*(9+20*rnd(i+2)**2.2)*(1+2.6*Math.exp(-(((r-1500)/600)**2))*rnd(i+6)); if (spots.some(s=>Math.abs(s[0]-X)+Math.abs(s[2]-Z)<22)) continue; spots.push([X,0,Z,-.284,w,h,d,tones[Math.floor(rnd(i+8)*6)]]); }
  many(parent,g,gilt(u,{ key:'huis',head:'varying vec3 vB; varying vec3 vN;\n',vert:'vB=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vN=normal;',glsl:'float side=step(.5,abs(vN.x)), w=length(fwidth(vB)); if (vN.y<.5) { vec2 q=vec2(side>.5?vB.z:vB.x,vB.y)/vec2(2.6,3.1), f=abs(fract(q)-.5); float hole=smoothstep(.02,-.02,max(f.x-.24,f.y-.28))*smoothstep(1.6,.4,w)*step(.35,q.y); diffuseColor.rgb*=.86+.2*texture2D(uGrit,vB.xy*.02).r; diffuseColor.rgb=mix(diffuseColor.rgb,hex(96.,84.,92.),hole*.75); } else diffuseColor.rgb*=vec3(.86,.70,.60);' }),spots);
}