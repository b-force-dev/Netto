// Een gymzaal in de avond met één sterke lamp. De shuttle vliegt zo hard als de gok, alsof een heel snelle camera meevliegt.
// Leeg: hij ligt op het racket. 1: een slak haalt hem in. Hard: veren klappen dicht en laten los. Veel te hard: dwars door de muur, en ten slotte weg uit het zonnestelsel.
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { Clay, join, wire, orb } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blotTexture } from '../studio.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { lens, paint } from './viewpoint.js';
import { HEX, grit, shadows } from './optics.js';
import { earthMap } from './sealife.js';
import { softfocus } from './softfocus.js';

const mix=(a,b,k)=>a+(b-a)*k, S=.0405, WALL=Math.log10(6500), ESCAPE=Math.log10(40000), KEY=V(-.30,.86,-.42).normalize(), LAMP=V(4.6,3.75,-4.4), AIRY=-1.24; // S: meters per eenheid van de shuttle; hij vliegt naar +z
let shapes;

/* ---------- vormen ---------- */
// Kurk naar +z, zestien overlappende ganzenveren naar achteren, twee ringen draad en een groen lint.
const line=s=>[.2+.5*s**1.15,-.12-1.62*s];
function vane(turn,R=11,C=6) {
  const pos=[], clr=[], idx=[];
  for (let r=0; r<=R; r++) for (let c=0; c<=C; c++) { const s=.4+.62*r/R, u=c/C*2-1, [q,z]=line(s), k=(s-.4)/.62, w=.035+.155*Math.sin(Math.min(1,k*1.35)*Math.PI/2)*(k>.8?Math.sqrt(Math.max(0,1-((k-.8)/.215)**2)):1);
    pos.push(u*w,q+u*w*.17+.012*(1-u*u),z-.035*u*k); const shade=(.72+.25*Math.min(1,k*1.3))*(1-.16*Math.max(0,-u)); clr.push(shade,shade*.985,shade*.95); if (r<R&&c<C) { const p=r*(C+1)+c, n=p+C+1; idx.push(p,p+1,n,p+1,n+1,n); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); g.computeVertexNormals(); return g.applyMatrix4(turn);
}
const quill=turn=>wire([0,.3,.65,.98].map(s=>{ const [r,z]=line(s); return [0,r+.012,z]; }),.013,6,10).applyMatrix4(turn);
function shuttle() {
  const L=[], cork=new THREE.LatheGeometry([[0,-.18],[.285,-.17],[.302,-.08],[.305,.02],[.30,.11],[.282,.20],[.25,.28],[.205,.34],[.155,.38],[.10,.405],[.05,.418],[0,.42]].map(([x,y])=>new THREE.Vector2(x,y)),44).rotateX(Math.PI/2);
  L.push([cork,'#fbf1dc',{ gloss:.35 }],[new THREE.CylinderGeometry(.3075,.306,.10,44,1,true).rotateX(Math.PI/2).translate(0,0,-.05),'#1f8f62',{ gloss:.3 }]);
  for (let i=0; i<16; i++) { const turn=new THREE.Matrix4().makeRotationZ(-i/16*tau); L.push([quill(turn),'#f1dcae'],[vane(turn),null]); }
  for (const s of [.2,.225,.37]) { const [r,z]=line(s); L.push([new THREE.TorusGeometry(r+.016,.010,6,64).translate(0,0,z),'#e8f4ee']); }
  return join(L);
}
// Racket in meters, plat op de vloer: het blad om de oorsprong, de steel naar +x.
const racket=()=>bake((g,{ curve,rod,disc })=>{
  const a=.103,b=.128, oval=(k,q)=>Array.from({ length:48 },(_,i)=>{ const t=i/48*tau; return [Math.cos(t)*b*k,q,Math.sin(t)*a*k*(1-.05*Math.cos(t))]; });
  shine(curve(g,'#d8452c',oval(1,0),.0052,true),.9); shine(curve(g,'#f3e6cf',oval(.965,.001),.0026,true),.5);
  for (let i=-10; i<=10; i++) { const z=i*.0094, l=b*.965*Math.sqrt(Math.max(0,1-(z/(a*.965))**2)); if (l>.012) rod(g,'#fffdf4',[-l,.0006,z],[l,.0006,z],.00042); }
  for (let i=-13; i<=13; i++) { const x=i*.0094, l=a*.965*Math.sqrt(Math.max(0,1-(x/(b*.965))**2)); if (l>.012) rod(g,'#fffdf4',[x,-.0004,-l],[x,-.0004,l],.00042); }
  const part=(gloss,c,x,r,h,top=r,sides=20)=>{ const m=disc(g,c,x,0,0,r,h,top,sides); m.rotation.z=-Math.PI/2; return shine(m,gloss); };
  part(.9,'#d8452c',b+.012,.0062,.028); part(.9,'#20283c',b+.115,.0036,.19); part(.6,'#f3e6cf',b+.215,.0072,.016,.011); part(.15,'#20283c',b+.305,.0145,.168,.0135,8); for (let i=0; i<11; i++) part(.1,i%2?'#33405f':'#262f49',b+.232+i*.0145,.0152,.0118,.0146,8); part(.4,'#f3e6cf',b+.392,.0165,.007,.0165);
});
// Een slak van een paar centimeter, kruipt naar +z.
function snail() {
  const spiral=Array.from({ length:26 },(_,i)=>{ const k=i/25, a=-.5+k*tau*2.1, r=.52*(1-k)**1.15; return [[.16*k,.70+Math.sin(a)*r,-.10-Math.cos(a)*r],.36*(1-k)**.9+.05]; });
  const shell=new Clay('#b9783e',.03); for (const s of [1,-1]) shell.tube(spiral.map(([p])=>[s*p[0],p[1],p[2]]),spiral.map(p=>p[1])); spiral.forEach(([p,r],i)=>{ if (i%3===0) shell.paint(p,[r*1.7,r*.34,r*1.2],'#5f3318',{ soft:.8,power:.55 }); }); shell.paint([0,1.2,-.2],[.5,.3,.7],'#e7b878',{ soft:.8,power:.6 });
  const body=new Clay('#c9a77c',.10); body.tube([[0,.09,-1.25],[0,.13,-.6],[0,.17,.1],[0,.22,.72],[0,.40,1.02]],[.03,.19,.25,.22,.17]).ball([0,.46,1.10],[.17,.16,.19]).slab([0,.045,-.1],[.62,.09,1.9],.04); body.rough((x,y,z)=>.010*Math.sin(x*23+Math.sin(z*11)*2)*Math.sin(z*19+x*7)); body.paint([0,0,0],[.6,.1,1.5],'#8a6544',{ soft:.6,power:.6 });
  const L=[[shell.build({ cell:.05,box:[-.6,.05,-1.1,.6,1.6,.9],shade:.6 }),null,{ gloss:.55 }],[body.build({ cell:.05,box:[-.5,-.06,-1.4,.5,.8,1.45],shade:.6,floor:0 }),null,{ gloss:.45 }]];
  for (const s of [-1,1]) L.push([wire([[s*.08,.55,1.14],[s*.15,.80,1.24],[s*.21,1.03,1.30]],.034,7),'#c9a77c',{ gloss:.4 }],[orb(s*.21,1.06,1.31,.062),'#2b1c14',{ gloss:1 }],[wire([[s*.07,.40,1.24],[s*.10,.34,1.42]],.028,6),'#c9a77c',{ gloss:.4 }]);
  return join(L).scale(.0185,.0185,.0185);
}
// Alles langs de wanden: klimrekken, bank, basket, scheidsrechtersstoel, netpalen en de lampenkap.
const X1=8.6, Z0=-10.5, HIGH=7.4;
const hall=()=>bake((g,{ box,rod,ring,disc })=>{
  const W='#b07a45', D='#7c4f2b', P='#d6c6a4', IRON='#2b3a44';
  box(g,'#8d6038',X1+.1,1.35,1,.2,2.7,24); box(g,'#8d6038',0,1.35,Z0-.1,24,2.7,.2); for (let i=0; i<30; i++) { box(g,'#6a4425',X1-.012,1.35,Z0+.4+i*.8,.02,2.7,.03); box(g,'#6a4425',-11+i*.8,1.35,Z0+.012,.03,2.7,.02); }
  box(g,D,X1-.03,2.74,1,.1,.09,24); box(g,D,0,2.74,Z0+.03,24,.09,.1); box(g,P,X1+.1,5.1,1,.2,4.7,24); box(g,P,0,5.1,Z0-.1,24,4.7,.2);
  const bars=(x,z,along)=>{ for (let q=0; q<4; q++) { const o=q*.98, at=(d,y,s)=>along?[x-s,y,z+o+d]:[x+o+d,y,z+s]; for (const d of [-.47,.47]) { const p=at(d,1.55,.12); box(g,W,p[0],p[1],p[2],along?.14:.05,3.0,along?.05:.14); } for (let y=0; y<13; y++) rod(g,y%2?'#dcb079':'#cf9f66',at(-.46,.22+y*.215,.16),at(.46,.22+y*.215,.16),.021); } };
  bars(X1,-7.6,true); bars(X1,.4,true); bars(-3.4,Z0,false);
  const x=X1-.8, z=-6.1, RED='#c43e2a'; box(g,'#f4efe2',x,3.75,z,.05,1.05,1.8,.02); for (const s of [-1,1]) { box(g,RED,x-.03,3.55+s*.225,z,.02,.05,.60); box(g,RED,x-.03,3.55,z+s*.3,.02,.45,.05); rod(g,IRON,[x,3.9,z+s*.5],[X1,3.9,z+s*.5],.03); }
  ring(g,'#e2602f',x-.42,3.28,z,.23,.02).rotation.x=Math.PI/2; for (let i=0; i<12; i++) { const a=i/12*tau; rod(g,'#f2eee2',[x-.42+.23*Math.cos(a),3.27,z+.23*Math.sin(a)],[x-.42+.13*Math.cos(a+.4),2.86,z+.13*Math.sin(a+.4)],.010); }
  for (const z of [-3.2,-1.2]) { box(g,'#c99459',X1-.55,.42,z,.30,.05,1.85,.02); for (const s of [-1,1]) box(g,D,X1-.55,.2,z+s*.75,.24,.4,.07); } box(g,'#b43a32',X1-.55,.58,-3.6,.28,.27,.55,.09); box(g,'#ece7da',X1-.55,.48,-1.0,.31,.05,.42,.02); box(g,'#ece7da',X1-.72,.33,-1.0,.03,.30,.42,.012);
  const u=5.3, C='#e9e4d6'; for (const [a,b] of [[-.32,-.3],[.32,-.3],[-.32,.3],[.32,.3]]) rod(g,C,[u+a*1.35,0,b*1.5],[u+a*.8,1.55,b*.8],.026); for (let i=1; i<5; i++) rod(g,C,[u-.32*(1.35-.13*i),i*.31,-.3*(1.5-.17*i)],[u-.32*(1.35-.13*i),i*.31,.3*(1.5-.17*i)],.02); box(g,'#2f7f86',u,1.58,0,.54,.06,.50,.02); box(g,'#2f7f86',u+.26,1.95,0,.05,.66,.48,.02); for (const s of [-1,1]) rod(g,C,[u-.26,1.85,s*.27],[u+.26,1.85,s*.27],.022);
  for (const s of [-1,1]) { rod(g,'#e2e6e2',[s*3.05,0,0],[s*3.05,1.55,0],.022); disc(g,'#38484e',s*3.05,.06,0,.17,.12,.12); }
  rod(g,'#1d262c',[LAMP.x,LAMP.y+.3,LAMP.z],[LAMP.x,HIGH,LAMP.z],.025); disc(g,'#27424a',LAMP.x,LAMP.y+.16,LAMP.z,.46,.34,.12,28);
});
const windows=()=>{ const L=[]; for (let i=0; i<6; i++) for (const side of [0,1]) { const c=side?V(X1-.02,5,-8.6+i*2.3):V(-8.4+i*2.3,5,Z0+.02), w=(a,b,u,v)=>{ const g=new THREE.BoxGeometry(...(side?[.06,b,a]:[a,b,.06])); g.translate(c.x+(side?0:u),c.y+v,c.z+(side?u:0)); L.push([g,'#efe8d6']); }; for (const q of [-.75,0,.75]) w(.055,1.95,q,0); for (const q of [-.95,-.32,.32,.95]) w(1.55,.055,0,q); const p=new THREE.PlaneGeometry(1.5,1.9); if (side) p.rotateY(-Math.PI/2); L.push([p.translate(c.x,c.y,c.z),'#0f2c55']); } return join(L); };

/* ---------- glsl ---------- */
const PLAIN='varying vec2 v; varying vec3 q; void main(){ v=uv; q=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', OUT='\n#include <colorspace_fragment>\n';
const SHELL='varying vec3 n,e; varying vec2 v; void main(){ v=uv; vec4 p=modelViewMatrix*vec4(position,1.); e=-p.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*p; }';
const light=(fragmentShader,uniforms={},vertexShader=SHELL,more={})=>new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms,vertexShader,fragmentShader,...more });
// Vloer: parket met een groene mat en badmintonlijnen.
const FLOOR=`varying vec2 vQ; uniform sampler2D tex; uniform vec3 focus; float seg(float a,float w,float p){ float f=fwidth(p)*.8; return smoothstep(w+f,w-f,abs(p-a)); }
  vec3 court(vec2 q,out float gloss){ vec2 a=abs(q); vec4 n=texture2D(tex,q*.31), f=texture2D(tex,q*3.1), h=texture2D(tex,q*11.); float mat=step(a.x,4.)*step(a.y,7.6), board=floor(q.x/.09), end=q.y*.55+fract(sin(board*91.7)*437.);
    vec3 wood=mix(vec3(.30,.155,.062),vec3(.47,.27,.12),fract(sin(board*17.3+floor(end)*7.7)*913.7))*(.8+.4*texture2D(tex,vec2(q.x*9.,q.y*.6)).r); wood*=1.-.55*smoothstep(.47,.5,abs(fract(q.x/.09)-.5));
    vec3 green=vec3(.016,.135,.118)*(.82+.30*n.r+.24*(f.a-.5)+.30*(h.a-.5)); green=mix(green,green*1.5+.012,smoothstep(.60,.78,n.g)*.35); gloss=mix(.36,.60+.16*f.r,mat);
    float l=max(max(seg(3.03,.02,a.x),seg(2.57,.02,a.x)),max(seg(6.68,.02,a.y),seg(1.98,.02,a.y))); l=max(l,max(seg(5.92,.02,a.y),seg(0.,.02,q.x)*step(1.96,a.y)))*step(a.x,3.07)*step(a.y,6.72); l*=.86+.2*n.b-.35*smoothstep(.62,.8,f.g); return mix(mix(wood,green,mat),vec3(.80,.86,.80),clamp(l,0.,1.)); }`;
// De omtrek van een shuttle met de kurk omhoog; min is binnen.
const HOLE='float gap(vec2 p){ p/=hole; float s=clamp((.55-p.y)/1.48,0.,1.), w=mix(.24,.82,pow(s,1.25)); float skirt=max(abs(p.x)-w,max(p.y-.62,-p.y-.93-.10*abs(sin(p.x*9.)))), cork=length((p-vec2(0.,.70))/vec2(1.,1.1))-.37; return min(skirt,cork)*hole; }';
const STARS=`float h(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5); }
  float stars(vec3 d,float n,float cut){ vec3 a=abs(d); vec3 q=a.x>a.y&&a.x>a.z?vec3(d.yz/a.x,sign(d.x)):a.y>a.z?vec3(d.xz/a.y,2.*sign(d.y)):vec3(d.xy/a.z,3.*sign(d.z)); vec2 g=q.xy*n, i=floor(g), f=fract(g)-.5; float r=h(vec3(i,q.z)), k=(r-cut)/(1.-cut); vec2 o=vec2(h(vec3(i,q.z+7.)),h(vec3(i,q.z+13.)))-.5; return step(cut,r)*smoothstep(.03+.13*k*k*k*k,0.,length(f-o*.6))*(.35+1.4*k*k*k); }`;
const TRI='vec3 w=pow(abs(o),vec3(5.)); w/=w.x+w.y+w.z; vec4 a=texture2D(tex,o.yz*.9)*w.x+texture2D(tex,o.xz*.9)*w.y+texture2D(tex,o.xy*.9)*w.z;';

export function smash(root,kit) {
  shapes??={ shuttle:shuttle(),feather:join([[quill(new THREE.Matrix4()),'#f1dcae'],[vane(new THREE.Matrix4(),6,2),null]]).translate(0,-.45,1),racket:racket(),snail:snail(),hall:hall(),windows:windows() };
  const { group,mesh,batch }=kit, scene=root.parent, U={ uTime:{ value:0 } }, tex=grit(), map={ value:tex };
  mood(root,{ sky:.85,key:4.4,rim:1.1,skyColor:'#a9d6de',groundColor:'#235a58',keyColor:'#fff0d2',rimColor:'#8fc8ff' });
  const [hemi,sun,fill]=scene.children.filter(o=>o.isLight); fill.position.set(-6,2.2,5); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.0006; sun.shadow.radius=3; root.add(sun.target);
  let thin=0, wide=.2; const shot=lens(scene,{ look:V(),turn:-.93,up:.4,w:.2,h:.2 },(ratio,r,cam)=>{ cam.near=.03; cam.updateProjectionMatrix(); thin=clamp((1-ratio)/.7); shot.w=wide*(1-.24*thin); space.position.copy(RIGHT).multiplyScalar(1.15*thin); }), aim=scene.onBeforeRender, soft=softfocus(root,{ tall:430,glow:.8 }); let first=true;
  scene.onBeforeRender=(r,s,cam)=>{ aim(r,s,cam); if (first) { first=false; for (const o of scene.children) if (o.isSprite) o.visible=false; } soft.draw(r,cam); };

  /* ---------- de zaal, onscherp ---------- */
  const far=soft.far, focus={ value:V(0,0,.5) }, flat=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const spot=new THREE.SpotLight('#ffe9c0',135,0,1.02,.75,2); spot.position.copy(LAMP); spot.target.position.set(.9,0,.2); spot.castShadow=true; spot.shadow.mapSize.set(1024,1024); spot.shadow.bias=-.002; spot.shadow.autoUpdate=false; spot.shadow.needsUpdate=true; far.add(new THREE.HemisphereLight('#8fc0c6','#2a5a50',.95),spot,spot.target);
  far.background=new THREE.Color('#0a2328'); far.fog=new THREE.Fog('#12363c',9,34);
  const floor=near=>{ const m=new THREE.MeshStandardMaterial({ transparent:near,depthWrite:!near }); m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,{ tex:map,focus }); sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=(modelMatrix*vec4(position,1.)).xz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+FLOOR).replace('#include <color_fragment>',`float gloss; diffuseColor.rgb=court(vQ,gloss);${near?' diffuseColor.a=smoothstep(focus.z,focus.z*.35,length(vQ-focus.xy));':''}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=gloss;'); }; m.customProgramCacheKey=()=>'zaalvloer'+near; return m; };
  const base=mesh(far,flat,floor(false)); base.scale.set(40,1,40); base.receiveShadow=true; const gym=mesh(far,shapes.hall,matte({ roughness:.62 })); gym.castShadow=gym.receiveShadow=true; mesh(far,shapes.windows,matte({ roughness:.7,emissive:'#16365c',emissiveIntensity:.35 }));
  // Net: donker gaas met witte band; de zuiging achter de shuttle trekt eraan.
  const wake={ value:0 }, netting=opts=>{ const m=new THREE.MeshStandardMaterial({ side:THREE.DoubleSide,roughness:.9,...opts }); m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,{ wake,...U }); sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float wake,uTime;').replace('#include <begin_vertex>','#include <begin_vertex>\nfloat hold=1.-pow(abs(position.x)/3.05,4.); vec2 d=vec2(position.x+1.,(position.y-1.25)*1.3); transformed.y-=.03*hold; transformed.z+=hold*wake*(exp(-dot(d,d)*.9)*.95+.10*sin(position.x*5.-uTime*7.)*exp(-dot(d,d)*.25));'); }; m.customProgramCacheKey=()=>'badmintonnet'; return m; };
  const gauze=paint(64,64,x=>{ x.clearRect(0,0,64,64); x.strokeStyle='#fff'; x.lineWidth=7; x.strokeRect(0,0,64,64); },{ repeat:[6.1/.045,.76/.045] }); mesh(far,new THREE.PlaneGeometry(6.1,.72,70,8).translate(0,1.17,0),netting({ map:gauze,color:'#5b3a2c',transparent:true })).renderOrder=1; mesh(far,new THREE.PlaneGeometry(6.1,.075,70,1).translate(0,1.525,.004),netting({ color:'#ffffff',emissive:'#8a8a80',emissiveIntensity:.25 })).castShadow=true;
  const cone=mesh(far,new THREE.CylinderGeometry(.40,2.9,LAMP.y,48,1,true).translate(0,-LAMP.y/2,0),light('varying vec3 n,e; varying vec2 v; void main(){ float f=pow(abs(dot(normalize(n),normalize(e))),2.2); gl_FragColor=vec4(vec3(1.,.86,.60)*f*pow(max(0.,v.y),1.6)*.34,1.); }')); cone.position.copy(LAMP); cone.rotation.set(-.34,0,-.30,'ZXY');
  const bulb=mesh(far,new THREE.SphereGeometry(.30,20,12),new THREE.MeshBasicMaterial({ color:new THREE.Color(9,7.6,5.2),fog:false })); bulb.position.copy(LAMP); bulb.scale.y=.55;

  /* ---------- scherp: racket, slak en shuttle ---------- */
  const patch=mesh(root,flat,floor(true)); patch.scale.set(2.4,1,2.4); patch.receiveShadow=true; patch.renderOrder=-5;
  const things=group(root), REST=V(-1.02,0,2.33), bat=mesh(things,shapes.racket,matte({ roughness:.5 })); bat.position.set(REST.x+.03,.0062,REST.z-.03); bat.rotation.y=-.62; bat.castShadow=bat.receiveShadow=true;
  const slug=group(things), creep=mesh(slug,shapes.snail,matte({ roughness:.7 })); creep.castShadow=creep.receiveShadow=true;
  mesh(slug,new THREE.PlaneGeometry(.0085,.30).rotateX(-Math.PI/2).translate(0,.0009,-.165),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,vertexShader:PLAIN,fragmentShader:'varying vec2 v; void main(){ gl_FragColor=vec4(vec3(.72,.86,.82),.34*smoothstep(0.,.25,v.x)*smoothstep(1.,.75,v.x)*smoothstep(0.,.65,v.y)); }' }));
  const squeeze={ value:0 }, hot={ value:0 }, open={ value:0 }, lampAt={ value:KEY };
  const bend={ key:'zaalveren',uniforms:{ squeeze,open,...U },head:'uniform float squeeze,open,uTime;\n',body:'float back=clamp((-position.z-.12)/1.62,0.,1.), who=atan(position.x,position.y); float flap=1.+.05*open*back*sin(uTime*2.+who*3.)-squeeze*back*(.50+.05*sin(uTime*55.+who*5.)); float tw=squeeze*back*.55; transformed.xy=mat2(cos(tw),sin(tw),-sin(tw),cos(tw))*transformed.xy*flap;\n' };
  const feather=(options={},key='')=>{ const m=matte({ side:THREE.DoubleSide,roughness:.72,...options },bend), was=m.onBeforeCompile; m.onBeforeCompile=(sh,r)=>{ was(sh,r); Object.assign(sh.uniforms,{ lampAt,hot }); sh.vertexShader='varying vec3 vP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;'); sh.fragmentShader='varying vec3 vP; uniform vec3 lampAt; uniform float hot;\n'+sh.fragmentShader
    .replace('#include <color_fragment>','#include <color_fragment>\nfloat blade=step(vP.z,-.62), barb=sin(vP.z*150.+abs(sin(atan(vP.x,vP.y)*8.))*26.); diffuseColor.rgb*=1.+blade*.030*barb*clamp(1.2-fwidth(vP.z*150.)*.7,0.,1.); float burnt=smoothstep(-1.75,.45,vP.z); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.22,.13,.10),hot*(1.-burnt)*.75); diffuseColor.rgb*=1.-.62*hot*burnt;')
    .replace('#include <emissivemap_fragment>','vec3 Ls=normalize((viewMatrix*vec4(lampAt,0.)).xyz); float through=max(0.,-dot(normal,Ls)); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.90,.70)*through*(.30+.75*blade)+mix(vec3(1.,.16,.01),vec3(1.,.62,.18),burnt*burnt)*hot*(.12+.62*burnt*burnt);'); }; m.customProgramCacheKey=()=>'zaalveren'+key; return m; };
  const skin=feather(); shadows(skin); const fly=group(root), bird=mesh(fly,shapes.shuttle,skin); bird.scale.setScalar(S); bird.castShadow=bird.receiveShadow=true;
  const ghosts=[1,2,3].map(i=>{ const m=feather({ transparent:true,opacity:0,depthWrite:false },'geest'), g=mesh(fly,shapes.shuttle,m); g.renderOrder=4-i; return { g,m,i }; });
  const loose=batch(root,shapes.feather,matte({ side:THREE.DoubleSide,roughness:.8 }),14);
  const strip=(n,rows=1)=>{ const p=[], id=[]; for (let i=0; i<rows; i++) for (let j=0; j<=n; j++) for (const k of [-1,1]) { p.push(j/n,k,i); if (j<n&&k<0) { const q=(i*(n+1)+j)*2; id.push(q,q+1,q+2,q+1,q+3,q+2); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(id); return g; };
  // Strepen lucht, evenwijdig aan de vlucht.
  const u={ from:{ value:V() },power:{ value:0 },span:{ value:.5 },hot,rush:{ value:0 },wide:{ value:1 },...U }, ID='varying vec2 v; varying float id; float r(float n){ return fract(sin(n*127.1+11.7)*43758.5453); }', streaks=mesh(root,strip(20,46),light(`uniform float power,hot,rush,uTime; ${ID} void main(){ float fade=pow(1.-v.x,1.4)*smoothstep(0.,.05,v.x), dash=.6+.4*sin(v.x*(8.+r(id)*9.)+id*3.+uTime*rush); vec3 c=mix(mix(vec3(.45,.85,.90),vec3(1.,.97,.88),r(id+2.)),vec3(1.,.42,.10),hot); gl_FragColor=vec4(c*fade*dash*(1.-v.y*v.y)*power,1.); }`,u,`uniform vec3 from; uniform float span,wide; ${ID}
    vec3 at(float s){ float q=position.z*2.39996, w=(.10+sqrt(r(position.z+3.)))*mix(.030,.040,s)*wide; return from+vec3(sin(q)*w,cos(q)*w,.02*r(position.z+8.)-s*span*(.45+.55*r(position.z+21.))); }
    void main(){ float s=position.x; id=position.z; vec4 p=modelViewMatrix*vec4(at(s),1.), n=modelViewMatrix*vec4(at(s)-vec3(0.,0.,.01),1.); vec2 d=normalize(n.xy/n.z-p.xy/p.z+1e-6); p.xy+=vec2(-d.y,d.x)*position.y*(.00035+.0011*r(id+9.)*r(id+5.)); v=vec2(s,position.y); gl_Position=projectionMatrix*p; }`)); streaks.frustumCulled=false; streaks.renderOrder=5;
  const fire={ from:{ value:V() },heat:{ value:0 },span:{ value:.4 },fat:{ value:.05 },tex:map,...U }, flames=mesh(root,strip(40),light(`uniform float heat,uTime; uniform sampler2D tex; varying vec2 v; void main(){ float r=abs(v.y); float n=texture2D(tex,vec2(v.x*1.3+uTime*1.9,v.y*.33+.2)).r*.6+texture2D(tex,vec2(v.x*3.1+uTime*3.3,v.y*.8)).g*.4; float tip=sqrt(clamp(v.x/.10,0.,1.)), body=smoothstep(tip,tip*.12,r+(n-.42)*1.7*smoothstep(.02,.5,v.x)), k=body*pow(max(0.,1.-v.x),1.3), core=smoothstep(.62,1.1,k+n*.35-.12);
    vec3 c=mix(vec3(.75,.06,.005),vec3(1.,.36,.03),smoothstep(.05,.5,k)); c=mix(c,vec3(1.,.80,.36),core); gl_FragColor=vec4(c*k*heat*1.05,k*heat*.5);${OUT}}`,fire,'uniform vec3 from; uniform float span,fat; varying vec2 v; void main(){ float s=position.x; vec3 c=from+vec3(0.,0.,.030-s*span), e=normalize(cameraPosition-c), d=normalize(cross(vec3(0.,0.,1.),e)); v=vec2(s,position.y); gl_Position=projectionMatrix*viewMatrix*vec4(c+d*position.y*fat*(.45+.95*s),1.); }',{ blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor })); flames.frustumCulled=false; flames.renderOrder=6;
  const boom={ value:0 }, shock=mesh(root,new THREE.CylinderGeometry(.001,.088,.17,64,1,true).rotateX(Math.PI/2),light('varying vec3 n,e; varying vec2 v; uniform float power,hot; void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(e))),2.4); gl_FragColor=vec4(mix(vec3(.62,.94,1.),vec3(1.,.55,.22),hot)*f*power*.75*smoothstep(0.,.8,v.y),1.); }',{ power:boom,hot })); shock.renderOrder=7;
  const flare=color=>new THREE.Sprite(new THREE.SpriteMaterial({ map:blotTexture(),color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0 })), glow=flare('#ff6a1e'); glow.renderOrder=3; root.add(glow);

  /* ---------- buiten: een gat in de vorm van een shuttle ---------- */
  const yard=group(root), hole={ value:1 }, HY=1.55, outside=f=>new THREE.ShaderMaterial({ uniforms:{ hole,tex:map },vertexShader:PLAIN,fragmentShader:`varying vec3 q; uniform float hole; uniform sampler2D tex; ${HEX} ${HOLE} void main(){ ${f}${OUT}}` });
  mesh(yard,new THREE.PlaneGeometry(26,9).translate(0,4.5-HY,0),outside(`float up=q.y+${HY}; vec2 b=vec2(q.x/.26,up/.095); float row=floor(b.y), odd=.5*mod(row,2.); b.x+=odd; vec2 id=floor(b), f=fract(b), mid=(id+.5-vec2(odd,0.))*vec2(.26,.095)-vec2(0.,${HY}); float rn=fract(sin(dot(id,vec2(12.98,78.2)))*43758.5), d=gap(mid)+(rn-.5)*.10; if(d<0.) discard;
    vec4 n=texture2D(tex,q.xy*.7), m=texture2D(tex,q.xy*4.); vec2 e=min(f,1.-f)*vec2(.26,.095); vec3 c=mix(hex(118.,58.,48.),hex(168.,88.,64.),rn)*(.72+.45*n.r+.35*(m.a-.5)); c=mix(c,hex(150.,140.,132.)*(.6+.3*m.r),1.-smoothstep(.004,.010,min(e.x,e.y))); if(up<.28) c=hex(120.,124.,130.)*(.7+.4*n.r);
    float g=gap(q.xy); c*=hex(74.,92.,150.)*.85+hex(150.,140.,190.)*.25*smoothstep(-1.,6.,q.y)+vec3(1.,.62,.26)*(1.1*exp(-g*7.)+.30*exp(-g*1.4)); gl_FragColor=vec4(c,1.);`));
  mesh(yard,new THREE.PlaneGeometry(5,5),outside('float bars=step(.72,fract(q.y*5.))*step(abs(fract(q.x*.9)-.5),.42)*step(q.y,.9); vec3 c=mix(vec3(1.,.74,.38),vec3(1.,.90,.66),smoothstep(-1.,1.2,q.y))*(1.25-.18*length(q.xy)); gl_FragColor=vec4(c*(1.-.35*bars),1.);')).position.z=-.9;
  mesh(yard,new THREE.PlaneGeometry(26,9).rotateX(-Math.PI/2).translate(0,-HY,4.4),outside('vec4 a=texture2D(tex,q.xz*.5), b=texture2D(tex,q.xz*vec2(5.,2.)); vec3 c=mix(hex(24.,48.,58.),hex(52.,86.,78.),a.r*.6+b.a*.5); float l=exp(-pow(abs(q.x)/(.9+.45*q.z),2.)*1.3)*exp(-q.z*.38); gl_FragColor=vec4(c+vec3(1.,.62,.26)*l*(.35+.5*b.a),1.);'));
  const rubble=batch(yard,new THREE.BoxGeometry(.24,.085,.115),new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.9 }),90);
  mesh(yard,new THREE.CylinderGeometry(1.5,.62,3.4,40,1,true).rotateX(Math.PI/2).translate(0,0,1.7),light('varying vec3 n,e; varying vec2 v; void main(){ float f=pow(abs(dot(normalize(n),normalize(e))),1.8); gl_FragColor=vec4(vec3(1.,.62,.28)*f*pow(max(0.,1.-v.y),1.5)*.26,1.); }')).renderOrder=2;

  /* ---------- weg uit het zonnestelsel ---------- */
  const space=group(root), SUNNY=V(-.75,.45,.55).normalize(), TURN=-.62, RIGHT=V(Math.cos(TURN),0,-Math.sin(TURN)), DEEP=V(-Math.sin(TURN),0,-Math.cos(TURN));
  const night=mesh(space,new THREE.SphereGeometry(1,40,24),new THREE.ShaderMaterial({ side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:{ tex:map },vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',fragmentShader:`varying vec3 dir; uniform sampler2D tex; ${HEX} ${STARS}
    void main(){ vec3 d=normalize(dir); float b=dot(d,normalize(vec3(.55,.62,.35))), g=texture2D(tex,d.xy*.9+d.z*.4).r, g2=texture2D(tex,d.yz*2.1+d.x).g, band=exp(-b*b*16.)*(.45+.9*g); vec3 c=hex(9.,14.,38.)+hex(70.,74.,140.)*band*.35+hex(190.,120.,150.)*pow(band,3.)*.45*g2; c*=1.-.5*exp(-pow(b+.03,2.)*300.)*smoothstep(.45,.7,g2); c+=vec3(.9,.94,1.)*stars(d,70.,.86)+vec3(1.,.9,.8)*stars(d,34.,.93)*1.3+vec3(.7,.75,1.)*stars(d,150.,.80)*.55*(.3+band); gl_FragColor=vec4(c,1.);${OUT}}` })); night.frustumCulled=false; night.renderOrder=-9;
  const ball=(skin,more={})=>mesh(space,new THREE.SphereGeometry(1,64,44),new THREE.ShaderMaterial({ uniforms:{ sun:{ value:SUNNY },tex:map,...more },vertexShader:'varying vec3 n,o,p; void main(){ o=normalize(position); n=normalize(mat3(modelMatrix)*normal); p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',fragmentShader:`varying vec3 n,o,p; uniform vec3 sun; uniform sampler2D tex,world; ${HEX} vec3 skin(vec3 o){ ${skin} } void main(){ float l=smoothstep(-.10,.85,dot(normalize(n),sun)), e=pow(1.-abs(dot(normalize(n),normalize(cameraPosition-p))),3.); vec3 c=skin(normalize(o)); gl_FragColor=vec4(c*(.03+1.25*l)+c*e*l*.6,1.);${OUT}}` }));
  const world={ value:null }, earth=ball('vec3 c=textureLod(world,vec2(.5+atan(o.z,o.x)/6.2832,.5+asin(clamp(o.y,-1.,1.))/3.1416),0.).rgb; return c*1.15;',{ world }), moon=ball(`${TRI} return mix(hex(120.,120.,128.),hex(206.,202.,196.),smoothstep(.35,.6,a.r))*(.8+.4*a.b);`), mars=ball(`${TRI} return mix(hex(150.,66.,38.),hex(226.,140.,92.),smoothstep(.32,.66,a.r))*(1.-.35*smoothstep(.55,.7,a.g))+vec3(.7)*smoothstep(.93,.97,o.y);`),
    jove=ball('float y=o.y+.03*(texture2D(tex,vec2(atan(o.x,o.z)*.32,o.y*1.5)).r-.5); vec3 c=mix(hex(236.,214.,180.),hex(176.,112.,76.),smoothstep(-1.1,1.4,sin(y*15.)+.6*sin(y*37.+1.))); vec2 s=vec2(atan(o.x,o.z)+2.4,(o.y+.36)*2.); return mix(c,hex(196.,82.,52.),smoothstep(.30,.22,length(s)));'),
    ringed=ball('return mix(hex(236.,210.,160.),hex(204.,168.,116.),.5+.5*sin(o.y*20.+sin(o.y*47.)));'), blue=ball('return mix(hex(58.,96.,210.),hex(120.,176.,240.),.5+.5*sin(o.y*7.));');
  const rings=mesh(ringed,new THREE.RingGeometry(1.28,2.25,96,1),new THREE.ShaderMaterial({ side:THREE.DoubleSide,transparent:true,depthWrite:false,vertexShader:PLAIN,fragmentShader:`varying vec3 q; ${HEX} void main(){ float r=length(q.xy), b=.55+.45*sin(r*34.)*sin(r*13.), a=smoothstep(1.28,1.36,r)*smoothstep(2.25,2.18,r)*(1.-.9*smoothstep(.05,.02,abs(r-1.92))); gl_FragColor=vec4(hex(232.,206.,160.)*(.55+.6*b),a*(.45+.5*b));${OUT}}` })); rings.rotation.x=1.25; rings.renderOrder=1;
  const BODIES=[[earth,4.30,1.45,-.10,-.30],[moon,4.62,.36,.62,.16],[mars,5.25,.85,-.55,.10],[jove,6.0,1.5,.55,0],[ringed,6.85,1.05,-.40,.24],[blue,7.35,.75,.42,-.16]]; // vorm, vanaf welke gok, grootte, plek
  const star=flare('#ffe9b8'), heart=flare('#ffffff'); star.renderOrder=heart.renderOrder=2; space.add(star,heart);
  const paths=[]; for (const r of [.10,.16,.23,.31,.52,.74,.92,1.1]) for (let i=0; i<96; i++) for (const q of [i,i+1]) paths.push(Math.cos(q/96*tau)*r,0,Math.sin(q/96*tau)*r); const loops=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(paths,3)),new THREE.LineBasicMaterial({ color:'#9db4ff',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending })); space.add(loops); loops.scale.setScalar(1.35); loops.rotation.set(.42,0,-.22);
  const HOME=DEEP.clone().multiplyScalar(9.6).addScaledVector(RIGHT,-1.55).setY(.95); for (const o of [star,heart,loops]) o.position.copy(HOME);

  /* ---------- van getal naar beeld ---------- */
  let x=0, on=0, raw=0, goal=0, roll=0, since=0, began=true; const P=V();
  return {
    width:4,height:4,dir:[0,.1,1],look:[0,0,0],halo:'#0a2328',warm:soft.warm,
    set(n) { n=n||0; if (!!n!==!!raw) since=0; raw=n; goal=n?Math.log10(n):0; },
    update(t,dt) {
      U.uTime.value=t%600; since+=dt; const k=began?1:glide(dt,5), there=raw?1:0; began=false; x+=(goal-x)*k; if (Math.abs(goal-x)<.001) x=goal; on+=(there-on)*k; if (Math.abs(there-on)<.002) on=there;
      const zone=x>=ESCAPE?2:x>=WALL?1:0, fast=smooth(1.3,3.1,x), lift=smooth(.25,1.6,x)*on, heat=smooth(3.42,3.85,x)*on, ember=Math.max(heat,.60*smooth(2.22,3.55,x)*on); soft.plate.visible=patch.visible=things.visible=zone===0; yard.visible=zone===1; space.visible=zone===2;
      squeeze.value=on*(.10*smooth(.9,2,x)+.82*smooth(1.5,3.7,x)); open.value=on*(1-smooth(.8,1.6,x)); hot.value=Math.max(heat,1.0*smooth(1.9,3.5,x)*on); soft.smear=zone?0:on*.85*Math.max(0,Math.min(1,(x-1.2)/2.1))**1.5; wake.value=on*smooth(.9,3.3,x);
      // Plek: van het racket omhoog, de baan in.
      const calmly=1-smooth(1.2,2.2,x), shiver=.0009*smooth(2.6,3.4,x);
      if (zone) P.set(0,0,0); else { P.set(mix(REST.x,AIRY,on),mix(.0178,mix(.066,1.30,lift),on),mix(REST.z,mix(2.42,2.75,lift),on)); P.y+=on*.004*Math.sin(t*1.4)*calmly*(.3+lift); }
      P.y+=shiver*Math.sin(t*61); P.x+=shiver*Math.sin(t*53);
      fly.position.copy(P); fly.rotation.set(mix(.215,mix(-.06,.07,fast)+.05*Math.sin(t*1.1)*calmly,on),mix(.55,.04*Math.sin(t*.9)*calmly,on),0,'YXZ'); roll+=dt*on*mix(.35,9,fast); bird.rotation.z=on?roll%tau:.2; bird.scale.set(S,S,S*(1+.30*on*smooth(1.6,3.3,x)));
      // Slak: alleen bij een slakkengang.
      slug.visible=zone===0&&on>.5&&x<1; const go=dt?smooth(0,7,since):1; slug.position.set(P.x-.046,0,2.42+mix(-.022,.052,go)-.30*x); creep.scale.set(1,1+.02*Math.sin(t*2.6),1+.035*Math.sin(t*2.6));
      focus.value.set(P.x,P.z,.62); patch.position.set(P.x,.0002,P.z);
      // Lucht, vuur en losse veren.
      u.from.value.set(P.x,P.y,P.z-.06); u.span.value=mix(.10,.80,smooth(.8,3.3,x)); u.power.value=on*(.10*smooth(.3,.9,x)+.95*smooth(.9,3,x))*(zone===2?.6:1); u.rush.value=mix(4,34,fast); u.wide.value=1-.25*fast; streaks.visible=u.power.value>.01;
      ghosts.forEach(({ g,m,i })=>{ g.position.z=-i*mix(.012,.058,fast); g.rotation.z=bird.rotation.z-.35*i; g.scale.setScalar(S*(1-.03*i)); m.opacity=on*smooth(1.25,2.7,x)*(1-heat*.8)*[.26,.15,.08][i-1]; g.visible=m.opacity>.004; });
      const torn=on*smooth(3.32,3.7,x)*(zone<2?1:0); loose.mesh.visible=torn>.01; if (torn>.01) loose.update(14,(o,i)=>{ const q=(rnd(i)+t*.10*(.6+rnd(i+4)))%1, a=i*2.4, r=(.03+.085*q)*(.6+.8*rnd(i+7)); o.position.set(P.x+Math.cos(a)*r,P.y+Math.sin(a)*r,P.z-.09-.30*q); o.rotation.set(i+t*(1+rnd(i)),i*2.1+t*.8,i*.7); o.scale.setScalar(S*.72*torn*smooth(0,.12,q)*smooth(1,.8,q)); });
      fire.from.value.copy(P); fire.heat.value=ember*(zone===2?.85:1); fire.span.value=mix(.12,.42,smooth(3.4,4.4,x)); fire.fat.value=mix(.014,.036,ember); flames.visible=ember>.01;
      const bang=on*smooth(3.24,3.55,x)*(zone===2?0:1); shock.visible=bang>.01; shock.position.set(P.x,P.y,P.z-.055); boom.value=bang*(.85+.1*Math.sin(t*23)); glow.position.set(P.x,P.y,P.z+.01); glow.material.opacity=.34*ember; glow.scale.setScalar(.20+.01*Math.sin(t*19));

      if (zone===0) { soft.radius=mix(.012,.0085,lift); shot.look.set(P.x+mix(.016,.004,on),P.y+mix(.016,mix(-.022,.006,lift),on),P.z+mix(-.030,mix(-.020,-.022-.040*smooth(.8,2.6,x),lift),on)); shot.turn=mix(-.99,mix(-1.08,-.98,lift),on); shot.up=mix(.215,mix(.17,.03,lift),on); shot.w=mix(.225,mix(.185,.205,fast),on); shot.h=mix(.185,mix(.172,.155,lift),on); }
      if (zone===1) { const s=clamp((x-WALL)/(ESCAPE-WALL)), b=hole.value=mix(.62,1.05,s); yard.position.set(1.64+.38*s,.34,-4.57-.9*s); shot.look.set(0,.004,-.055); shot.turn=-.50; shot.up=.02; shot.w=.24; shot.h=.185;
        rubble.update(90,(o,i)=>{ if (i>50) { o.position.set((rnd(i)-.5)*4.2,-HY+.045,.2+1.6*rnd(i+8)); o.rotation.set(0,rnd(i+2)*3,rnd(i+4)>.8?.5:0); } else { const a=rnd(i)*tau, near=.15+rnd(i+3)*2.3, out=b*(1.0+.35*rnd(i+5))+near*.40; o.position.set(Math.cos(a)*out,Math.sin(a)*out*.95+.024*Math.sin(t*.5+i),near*(1+.05*Math.sin(t*.4+i*2))); o.rotation.set(i+t*.25*(rnd(i)-.5),i*1.7+t*.2,i*.6); } return ['#a5583f','#8f4a38','#b86b4c'][i%3]; }); }
      if (zone===2) { world.value??=earthMap(); shot.look.set(-.006,.006,-.045); shot.turn=TURN; shot.up=.06; shot.w=.24; shot.h=.20; const gone=smooth(7.2,9,x), f=smooth(4.8,8,x);
        // Linksboven achter de shuttle ligt het verdwijnpunt; elk rond ding glijdt daar kleiner wordend heen.
        BODIES.forEach(([m,start,size,sx,sy],i)=>{ const age=x-start, q=10**(-Math.max(-.2,age)*.62), spread=Math.max(q*1.25,(.02+.05*i)*gone); m.visible=age>-.05; m.position.copy(DEEP).multiplyScalar(9).addScaledVector(RIGHT,-1.55+sx*2.6*spread).setY(.95+sy*2.6*spread); m.scale.setScalar(size*Math.max(q,.012)*smooth(-.05,.12,age)); if (m===ringed) m.rotation.set(.25,.4,.35); else m.rotation.y=t*.03+i; });
        star.scale.setScalar(mix(.2,1.15,f)); star.material.opacity=heart.material.opacity=f; heart.scale.setScalar(mix(.05,.24,f)); loops.material.opacity=.55*gone; loops.visible=gone>.01; }
      // Licht en schaduw volgen de shuttle.
      wide=shot.w; const reach=on>.5?.30:.24, Z=sun.shadow.camera; sun.target.position.copy(P); sun.position.copy(P).addScaledVector(zone===2?SUNNY:KEY,2); if (Z.right!==reach) { Object.assign(Z,{ left:-reach,right:reach,top:reach,bottom:-reach,near:.5,far:4.5 }); Z.updateProjectionMatrix(); } hemi.intensity=zone===2?.45:zone===1?1:.85;
    },
  };
}
