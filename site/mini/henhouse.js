/* Een oude houten schuur op een vroege ochtend, met de zon laag links door het luik en de grote deur open naar het erf en het land.
   Eén eenheid is ongeveer dertig centimeter, de maat van de kip; zij zit op (0,0). De voorkant (+z) is open. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { noise } from '../clay.js';
import { many, openair, plain } from './openair.js';
import { bush } from './suburbia.js';
import { smooth } from './diorama.js';
import { tau } from './kit.js';

export const SUN=V(-.82,.455,-.215).normalize(), SIDE=12.5, REAR=-9, EAVE=11;
const FAR=15, DOOR=[-10.2,-2.0,8.6], HATCH=[-5.9,1.7,3.5,9.0]; // deur: x van, tot, hoogte. luik links: z van, tot, y van, tot
export const morning=()=>openair('ochtend',SUN,`uniform float uDrop;
  float sunward(vec3 d){ return pow(clamp(dot(normalize(d.xz+1e-5),normalize(SUN.xz))*.5+.5,0.,1.),2.2); }
  vec3 day(vec3 d){ float h=max(d.y,0.), s=sunward(d); vec3 c=mix(hex(238.,206.,170.),hex(255.,226.,160.),s); c=mix(c,mix(hex(190.,206.,204.),hex(255.,214.,150.),s),smoothstep(.0,.14,h)); c=mix(c,mix(hex(112.,170.,204.),hex(206.,204.,180.),s),smoothstep(.10,.42,h)); return mix(c,hex(66.,128.,188.),smoothstep(.36,.95,h)); }
  vec3 haze(vec3 c, vec3 p){ vec3 d=p-cameraPosition; float t=length(d); d/=t; return mix(c,day(vec3(d.x,max(d.y,.01),d.z))*1.02,(1.-exp(-max(0.,t-24.)/(330.+uDrop*7.)))*.96); }
  vec3 heaven(vec3 d){ vec3 c=day(d); float h=d.y, az=atan(d.x,-d.z), s=sunward(d); vec2 q=vec2(az*.34+uTime*.0006,h*1.2); float n=texture2D(uGrit,q*vec2(1.,2.2)).r*.6+texture2D(uGrit,q*vec2(2.4,5.)+.3).g*.4, m=texture2D(uGrit,q*vec2(1.,2.2)+vec2(.02,.03)).r; c=mix(c,mix(hex(222.,200.,190.),hex(255.,242.,214.),clamp(.6+(n-m)*5.,0.,1.)),smoothstep(.50,.66,n)*smoothstep(.03,.12,h)*smoothstep(.8,.35,h)*.8);
    float A=.020+.060*texture2D(uGrit,vec2(az*.15+.3,.3)).r, B=.002+.050*texture2D(uGrit,vec2(az*.24+.1,.8)).g+.004*texture2D(uGrit,vec2(az*4.7,.2)).r; c=mix(c,mix(hex(186.,190.,186.),hex(250.,212.,150.),s),smoothstep(.002,-.002,h-A)*.7); c=mix(c,mix(hex(146.,160.,140.),hex(226.,186.,120.),s),smoothstep(.002,-.002,h-B)*.75); c+=vec3(1.,.82,.5)*pow(max(0.,dot(d,SUN)),40.)*.7; return c; }`,{ uDrop:{ value:0 } });

/* ---------- vloer en land ---------- */
let art;
function strawArt() {
  if (art) return art; const S=512, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d'); x.fillStyle='#6a4219'; x.fillRect(0,0,S,S); x.lineCap='round';
  for (let i=0; i<1900; i++) { const f=i/1900, X=S*rnd(i*3+1), Y=S*rnd(i*7+2), a=rnd(i*11)*tau, l=22+46*rnd(i*13), b=(rnd(i*5)-.5)*12, q=(.40+.62*f)*(.82+.3*rnd(i*17)), u=Math.cos(a)*l, v=Math.sin(a)*l, col=[240*q,192*q,108*q].map(w=>Math.min(255,Math.round(w))); for (const dx of X<50?[0,S]:X>S-50?[0,-S]:[0]) for (const dy of Y<50?[0,S]:Y>S-50?[0,-S]:[0]) { x.beginPath(); x.moveTo(X+dx-u/2,Y+dy-v/2); x.quadraticCurveTo(X+dx+b,Y+dy+b,X+dx+u/2,Y+dy+v/2); x.strokeStyle='rgba(52,26,6,.45)'; x.lineWidth=5; x.stroke(); x.strokeStyle=`rgb(${col})`; x.lineWidth=1.8+1.5*rnd(i*19); x.stroke(); } }
  art=new THREE.CanvasTexture(c); art.colorSpace=THREE.SRGBColorSpace; art.wrapS=art.wrapT=THREE.RepeatWrapping; art.anisotropy=8; return art;
}
function land(parent,W) {
  const m=W.paint({ key:'land',options:{ vertexColors:false,roughness:1 },own:{ uStraw:{ value:strawArt() } },head:'uniform sampler2D uStraw;',color:`vec2 p=vL.xz; float t=length(vW-cameraPosition), w=length(fwidth(p)); vec4 a=texture2D(uGrit,p*.006), b=texture2D(uGrit,p*.041), e=texture2D(uGrit,p*.0008); float c=mix(.5,texture2D(uGrit,p*.33).a,smoothstep(2.,.2,w));
      vec3 grass=mix(hex(84.,104.,40.),hex(164.,162.,70.),clamp(a.r*.5+b.g*.4+(c-.5)*.8,0.,1.)), dirt=mix(hex(132.,98.,66.),hex(196.,156.,108.),b.r*.6+c*.4); float yard=smoothstep(26.,12.,length((p-vec2(-6.,-18.))*vec2(1.,.8))+18.*(b.g-.5)); vec3 col=mix(grass,dirt,yard);
      // Akkers met heggen en bosjes.
      vec2 f=p*mat2(.90,-.44,.44,.90)/vec2(330.,240.)+(texture2D(uGrit,p*.00026).rg-.5)*1.1; f.x+=.37*floor(f.y); vec2 id=floor(f), q=fract(f); float k=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5453), rows=mix(.5,.5+.5*sin((k>.5?p.x:p.y)*.8),smoothstep(3.,.6,w)); vec3 field=k<.22?hex(226.,190.,96.):k<.4?hex(206.,170.,84.):k<.62?hex(122.,150.,62.):k<.82?hex(92.,126.,54.):hex(172.,176.,90.); field*=.78+.24*a.g+.16*rows+.1*e.g; vec2 ed=abs(q-.5); field=mix(field,hex(60.,76.,34.)*(.7+.6*b.r),smoothstep(.474,.484,max(ed.x,ed.y))); field=mix(field,hex(58.,78.,36.)*(.55+.9*b.g),smoothstep(.60,.64,texture2D(uGrit,p*.0007+.3).r*.7+a.g*.3)); float rv=abs(p.x-420.-260.*sin(p.y*.0021)-90.*sin(p.y*.006)); field=mix(field,hex(250.,222.,168.),smoothstep(17.+w,15.-w*.3,rv)); col=mix(col,field,smoothstep(90.,150.,length(p)));
      // Binnen ligt stro.
      float inn=smoothstep(.6,-.3,max(abs(p.x)-12.3,-8.9-p.y+1.6*(b.r-.5)-1.2*step(p.x,-2.)*step(-10.2,p.x))); vec3 s1=texture2D(uStraw,p*.21).rgb, s2=texture2D(uStraw,p*mat2(.6,.8,-.8,.6)*.13+.3).rgb; vec3 straw=mix(s1,s2,smoothstep(.4,.6,b.g))*(.72+.5*a.r)*1.12; straw*=1.-.35*smoothstep(3.,11.,length(p)); col=mix(col,straw,inn); diffuseColor.rgb=col;` });
  const g=plain(60000,4.2,72,72), P=g.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), z=P.getZ(i), r=Math.hypot(x,z); if (r<9) P.setY(i,.05*(noise(x*.8+3,1,z*.8+7)-.5)); } g.computeVertexNormals(); const o=new THREE.Mesh(g,m); o.frustumCulled=false; o.receiveShadow=true; parent.add(o); return o;
}
/* Losse halmen: een ring rond het nest en een strooisel op de vloer. ring(r) legt de ring om een berg met straal r. */
export function hay(parent,W) {
  const h=new THREE.PlaneGeometry(1,.022,2,1).rotateX(-Math.PI/2), P=h.attributes.position, N=5200, RING=2600; for (let i=0; i<P.count; i++) P.setY(i,.15*(.25-P.getX(i)**2)); h.computeVertexNormals(); const m=new THREE.InstancedMesh(h,W.paint({ key:'halm',options:{ vertexColors:false,roughness:.55,side:2 },glow:'diffuseColor.rgb*vec3(1.,.8,.5)*.10' }),N), O=new THREE.Object3D(), c=new THREE.Color(), tint=['#e8b456','#f8d68a','#cd9440','#fce5a8','#b37d32']; m.frustumCulled=false; m.receiveShadow=true; parent.add(m);
  const put=(i,x,y,z,rx,ry,rz,s)=>{ O.position.set(x,y,z); O.rotation.set(rx,ry,rz,'YXZ'); O.scale.set(s,1,1); O.updateMatrix(); m.setMatrixAt(i,O.matrix); }; for (let i=0; i<N; i++) m.setColorAt(i,c.set(tint[i%5]));
  for (let i=RING; i<N; i++) { const r=.7+7.5*rnd(i*3)**1.4, a=rnd(i*7)*tau; put(i,Math.sin(a)*r,.02+.03*rnd(i*21),Math.cos(a)*r,(rnd(i*31)-.5)*1.4,rnd(i*23)*tau,(rnd(i*11)-.5)*.3,.3+.5*rnd(i*29)); }
  let last=-1; return { mesh:m,ring(r,open) { if (Math.abs(r-last)<.004) return; last=r; for (let i=0; i<RING; i++) { const a=i*2.39996+rnd(i)*.4, k=rnd(i+5), w=.50*(1-.25*smooth(1.5,4,r)), q=open?r*Math.sqrt(k)*.98+(k>.62?w*(rnd(i+9)-.3)*.8:0):r-.05+w*(k-.12), fore=.5+.5*Math.cos(a-.10), lift=open?.03+.17*smooth(.62,.95,q/r)*rnd(i*3)+.05*rnd(i+4):.015+.24*(1-.72*fore**3)*rnd(i*3)*Math.max(0,1-Math.abs(k-.42)*1.5); put(i,Math.sin(a)*q,lift,Math.cos(a)*q,(rnd(i*7)-.5)*(open?1.2:1.2-.7*fore**3),a+(rnd(i+2)-.5)*1.5,(rnd(i*11)-.5)*(open?.75:.75-.55*fore**3),.32+.42*rnd(i+8)); } m.instanceMatrix.needsUpdate=true; } };
}

/* ---------- schuur ---------- */
const boards=()=>bake((g,{ box })=>{ const T=['#8f6a45','#a07a51','#7c5a3a','#b08a60','#886440'], tone=i=>T[Math.floor(5*rnd(i*7+3))];
  const run=(n,at,cut,i0)=>{ for (let i=0; i<n; i++) { const spans=cut(i); for (const [a,b] of spans) if (b-a>.02) at(i,a,b,tone(i+i0),.05*(rnd(i*5+i0)-.5)); } };
  const wb=2*SIDE/30; run(30,(i,a,b,c,o)=>box(g,c,-SIDE+wb*(i+.5),(a+b)/2,REAR+o,wb-.03-.07*rnd(i*9)**7,b-a,.16),i=>{ const x=-SIDE+wb*(i+.5); return x>DOOR[0]&&x<DOOR[1]?[[DOOR[2],EAVE]]:[[0,EAVE]]; },0);
  const wl=(FAR-REAR)/28; for (const s of [-1,1]) run(28,(i,a,b,c,o)=>box(g,c,s*SIDE+o,(a+b)/2,REAR+wl*(i+.5),.16,b-a,wl-.03-.07*rnd(i*9+s)**7),i=>{ const z=REAR+wl*(i+.5); return s<0&&z>HATCH[0]&&z<HATCH[1]?[[0,HATCH[2]],[HATCH[3],EAVE]]:[[0,EAVE]]; },60+s*20);
  for (let i=0; i<22; i++) box(g,'#5b432e',0,EAVE+.12,REAR+(FAR-REAR)*(i+.5)/22,2*SIDE+.6,.16,(FAR-REAR)/22-.004); // zolder
});
const frame=()=>bake((g,{ box,rod,group })=>{ const A='#6d4c32', B='#7d5a3c', C='#5c3f29', z=REAR+.24;
  for (const x of [-SIDE+.3,DOOR[0]-.35,DOOR[1]+.35,5.4,SIDE-.3]) box(g,A,x,EAVE/2,z,.62,EAVE,.5,.05); box(g,A,0,EAVE-.5,z+.1,2*SIDE,.75,.55,.05); box(g,B,3.2,5.2,z,18,.42,.32,.04); box(g,C,(DOOR[0]+DOOR[1])/2,DOOR[2]+.1,z+.1,DOOR[1]-DOOR[0]+.9,.55,.6,.05); rod(g,B,[5.4,5.4,z],[SIDE-.4,EAVE-.8,z],.16); rod(g,B,[-1.6,5.4,z],[5.2,EAVE-.8,z],.16);
  for (const s of [-1,1]) for (const q of [-2.6,4.2]) { const x=s*(SIDE-.35); if (s<0&&q<0) continue; box(g,A,x,EAVE/2,q,.6,EAVE,.6,.05); } for (const q of [-2.6,4.2]) box(g,B,0,EAVE-.4,q,2*SIDE,.7,.55,.05);
  for (const y of [HATCH[2],HATCH[3]]) box(g,C,-SIDE+.05,y,(HATCH[0]+HATCH[1])/2,.5,.36,HATCH[1]-HATCH[0]+.4,.04); for (const q of [HATCH[0],HATCH[1]]) box(g,C,-SIDE+.05,(HATCH[2]+HATCH[3])/2,q,.5,HATCH[3]-HATCH[2],.36,.04); box(g,C,-SIDE,(HATCH[2]+HATCH[3])/2,(HATCH[0]+HATCH[1])/2,.16,HATCH[3]-HATCH[2],.2);
  // De deur hangt opengeschoven aan een rail.
  const d=group(g,1.95,4.2,REAR+.62); for (let i=0; i<9; i++) box(d,i%2?'#a5432f':'#b04c36',-3.1+i*.775,0,0,.75,8.3,.14,.02); for (const y of [-3.6,0,3.6]) box(d,'#e2d3b8',0,y,.13,7.0,.55,.10,.02); for (const y of [-1.8,1.8]) { const b=box(d,'#e2d3b8',0,y,.12,.5,7.3,.09,.02); b.rotation.z=(y>0?1:-1)*1.10; } shine(rod(g,'#4a474a',[DOOR[0],DOOR[2]+.35,REAR+.66],[5.8,DOOR[2]+.35,REAR+.66],.07),.4);
});
const things=()=>bake((g,{ box,rod,disc,ring,group,lathe,curve,ball })=>{
  // Melkbus, lege draadmand, hooivork en een drinkklok.
  const m=group(g,4.6,0,-5.2); shine(lathe(m,'#a9b0b2',[[0,0],[.62,0],[.64,.06],[.64,1.35],[.60,1.5],[.36,1.86],[.34,2.05],[.42,2.12],[.42,2.2],[0,2.22]],36),.8); for (const y of [.12,1.3]) { const r=ring(m,'#8e9698',0,y,0,.65,.035); r.rotation.x=Math.PI/2; shine(r,.7); } for (const s of [-1,1]) shine(curve(m,'#8e9698',[[s*.36,1.95,0],[s*.62,1.9,0],[s*.60,1.62,0]],.04),.7);
  const w=group(g,2.75,0,-3.4); w.rotation.y=.4; for (let i=0; i<7; i++) { const y=.04+i*.12, r=ring(w,'#5c5650',0,y,0,.50+.10*Math.sin(i/6*1.6),.013); r.rotation.x=Math.PI/2; } for (let i=0; i<20; i++) { const a=i/20*tau; rod(w,'#5c5650',[Math.sin(a)*.50,.04,Math.cos(a)*.50],[Math.sin(a)*.60,.76,Math.cos(a)*.60],.010); } curve(w,'#5c5650',Array.from({ length:13 },(_,i)=>{ const a=i/12*Math.PI; return [Math.cos(a)*.60,.76+Math.sin(a)*.62,0]; }),.022); rod(w,'#9a6a40',[-.16,1.37,0],[.16,1.37,0],.05);
  const p=group(g,6.9,0,REAR+1.4); rod(p,'#b08a58',[0,.2,.1],[.3,5.2,-.7],.07); for (let i=0; i<4; i++) curve(p,'#5a5d62',[[.28+(i-1.5)*.06,5.1,-.66],[.30+(i-1.5)*.25,5.6,-.74],[.34+(i-1.5)*.26,6.7,-.74]],.028);
  void box; void disc; void ball;
});
export function henhouse(parent,W) {
  const all=new THREE.Group(), barn=new THREE.Group(), add=(p,g,m)=>{ const o=new THREE.Mesh(g,m); o.castShadow=o.receiveShadow=true; p.add(o); return o; }; parent.add(all); all.add(barn); land(all,W);
  const wood=(key,flat)=>W.paint({ key,mirror:.03,color:`vec2 p=${flat?'abs(vL.y-10.)<2.?vec2(vL.y+vL.z,vL.x*.06):vec2(vL.x+vL.z,vL.y*.07)':'vec2(vL.x+vL.z,vL.y*.06)'}; float a=texture2D(uGrit,p*.95).r, b=texture2D(uGrit,p*2.9+.3).g, k=texture2D(uGrit,vL.xy*.07+vL.z*.05).r; diffuseColor.rgb*=(.50+.62*a+.34*b)*mix(.78,1.14,k)*(.62+.38*smoothstep(0.,1.6,vL.y))*(1.-.45*smoothstep(5.,11.,vL.y));` });
  add(barn,boards(),wood('plank',false)); add(barn,frame(),wood('balk',true)); add(barn,things(),W.paint({ key:'ding',mirror:.25 }));
  // Strobalen rechtsachter.
  const cube=new THREE.BoxGeometry(3.5,1.7,1.8,6,3,4), P=cube.attributes.position, U=cube.attributes.uv; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), k=.10*(noise(x*3,y*3,z*3)-.5), t=Math.abs(Math.sin(x*1.8)); P.setXYZ(i,x+k,y*(1-.09*t)+k,z*(1-.07*t)+k); } for (let i=0; i<U.count; i++) U.setXY(i,U.getX(i)*.75,U.getY(i)*.36); cube.computeVertexNormals();
  const bales=many(barn,cube,W.paint({ key:'baal',options:{ vertexColors:false,map:strawArt(),roughness:.9 },color:'diffuseColor.rgb*=1.25;' }),[[8.6,.85,-6.6,.06],[8.9,2.52,-6.5,-.10],[10.2,.85,-4.3,1.45],[8.8,4.18,-6.7,.22]]);
  // Bomen, een hek en in de verte nog een boerderij.
  const leaf=W.paint({ key:'blad',leafy:true,options:{ roughness:1 },color:'float g=texture2D(uGrit,vL.xz*1.3+vL.y*vec2(.9,.6)).a; diffuseColor.rgb*=vec3(1.5,1.12,.8)*(.45+1.5*g*g*1.3);' }), L=[[-15.5,-.2,-34,1,6.4,6.4,6.4],[-1.5,-.2,-62,2,7.5,7,7.5]]; for (let i=0; i<600&&L.length<150; i++) { const a=Math.PI+(rnd(i*3+5)-.5)*4.4, r=80+900*rnd(i*7+1)**1.7, x=Math.sin(a)*r, z=Math.cos(a)*r; if (noise(x*.012,2,z*.012)<.5) continue; L.push([x,-.3,z,i,5+4*rnd(i*11),5+4*rnd(i*11),5+4*rnd(i*11)]); } many(all,bush(5,1,true),leaf,L.splice(0,2),false); many(all,bush(5,1),leaf,L,false);
  const rail=bake((g,{ box })=>{ for (let i=0; i<26; i++) { const x=-44+i*3.4; box(g,'#efe4cf',x,1.5,-25,.34,3,.34); if (i<25) for (const y of [1.1,2.3]) box(g,'#efe4cf',x+1.7,y,-25,3.4,.34,.14); } }); add(all,rail,W.paint({ key:'hek' })).castShadow=false;
  // Stralen door het luik, met zwevend stof.
  const D=SUN.clone().negate(), pos=[], uv=[], idx=[]; for (let k=0; k<5; k++) { const z=HATCH[0]+.9+k*1.45, y=HATCH[3]-.3, len=(y+.1)/-D.y; for (const e of [0,1]) for (const s of [-1,1]) { const o=V(-SIDE,y-(s>0?HATCH[3]-HATCH[2]-.6:0),z).addScaledVector(D,(s>0?len*(HATCH[2]+.4)/y:len)*e); pos.push(o.x,o.y,o.z); uv.push(s*.5+.5+k*2,e); } const q=k*4; idx.push(q,q+1,q+2,q+1,q+3,q+2); } const bg=new THREE.BufferGeometry(); bg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); bg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); bg.setIndex(idx);
  const rays=new THREE.Mesh(bg,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,uniforms:W.u,vertexShader:'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec2 q; ${W.AIR} void main(){ float i=floor(q.x*.5), x=q.x-i*2.; float a=smoothstep(0.,.25,x)*smoothstep(1.,.75,x)*smoothstep(0.,.08,q.y)*smoothstep(1.,.35,q.y), n=texture2D(uGrit,vec2(x*.25+i*.3,q.y*.12-uTime*.004)).r, k=texture2D(uGrit,vec2(x*.8+i*.17,.3)).g; gl_FragColor=vec4(hex(255.,214.,140.)*a*(.45+.8*n)*(.4+1.1*k)*.13,1.); }` })); rays.renderOrder=6; barn.add(rays);
  const N=150, dp=new Float32Array(N*3), ds=new Float32Array(N); for (let i=0; i<N; i++) { const e=rnd(i*3), o=V(-SIDE,HATCH[2]+.4+4.6*rnd(i*5),HATCH[0]+7*rnd(i*7)).addScaledVector(D,4+15*e); dp.set([o.x,Math.max(.4,o.y),o.z],i*3); ds[i]=rnd(i*11); } const dg=new THREE.BufferGeometry(); dg.setAttribute('position',new THREE.BufferAttribute(dp,3)); dg.setAttribute('seed',new THREE.BufferAttribute(ds,1)); const dust=new THREE.Points(dg,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:W.u,vertexShader:'attribute float seed; uniform float uTime; varying float a; void main(){ vec3 p=position; p+=vec3(.4*sin(uTime*.21+seed*40.),.3*sin(uTime*.17+seed*77.),.3*cos(uTime*.19+seed*23.)); a=.3+.7*fract(seed*9.)*(.6+.4*sin(uTime*.9+seed*60.)); vec4 q=modelViewMatrix*vec4(p,1.); gl_PointSize=clamp((26.+40.*seed)/-q.z,1.,8.); gl_Position=projectionMatrix*q; }',fragmentShader:'varying float a; void main(){ gl_FragColor=vec4(vec3(1.,.82,.5)*smoothstep(.5,.0,length(gl_PointCoord-.5))*a*.5,1.); }' })); dust.frustumCulled=false; dust.renderOrder=7; barn.add(dust);
  void bales; return { all,barn };
}
