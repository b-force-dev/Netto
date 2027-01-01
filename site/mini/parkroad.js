/* Een weg door een Engels landgoed op een heldere dag, in meters. De weg loopt langs x; de auto staat stil en de wereld schuift voorbij.
   Lucht, dampkring, de aarde en de sterren zitten in één koepel, zodat een veel te harde auto zo het heelal in kan. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { bake } from '../craft.js';
import { HEX, dome, grit } from './optics.js';
import { bricks, stone } from './masonry.js';
import { tau } from './kit.js';

export const SUN=V(.42,.62,.66).normalize(), PERIOD=96;
export const shared=()=>({ uT:{ value:0 },uRun:{ value:0 },uSmear:{ value:0 },uAlt:{ value:0 },uFar:{ value:0 },uWarp:{ value:0 },uDrop:{ value:0 } });
// uAlt: 0 op de grond, 1 boven de dampkring. uFar: 0 vlak boven de aarde, 1 ver weg. uWarp: sterren worden strepen.
export const SKY=HEX+`uniform float uT,uAlt,uFar,uWarp; uniform sampler2D uGrit;
  float h1(float n){ return fract(sin(n*91.73)*43758.5453); }
  vec3 heaven(vec3 d){ float y=max(d.y,0.), az=atan(d.x,-d.z); vec3 c=mix(hex(206.,228.,240.),hex(122.,184.,232.),smoothstep(0.,.16,y)); c=mix(c,hex(44.,112.,200.),smoothstep(.12,.62,y));
    vec2 q=vec2(az*.42+uT*.0012,y*1.7); float n=texture2D(uGrit,q).r*.55+texture2D(uGrit,q*2.7+.3).g*.30+texture2D(uGrit,q*6.1).r*.15, m=texture2D(uGrit,q+vec2(.012,.018)).r*.55+texture2D(uGrit,q*2.7+.3+vec2(.02,.03)).g*.30+.075; float puff=smoothstep(.505,.565,n)*smoothstep(.015,.07,y)*smoothstep(.75,.35,y); c=mix(c,mix(hex(176.,198.,222.),vec3(1.),clamp((n-m)*9.+.62,0.,1.)),puff*.94*(1.-uAlt));
    float hill=.020+.040*texture2D(uGrit,vec2(az*.21+.2,.3)).r+.004*texture2D(uGrit,vec2(az*2.9,.6)).g; c=mix(c,mix(hex(120.,158.,150.),hex(166.,196.,204.),.5),smoothstep(.0025,-.0025,d.y-hill)*(1.-smoothstep(0.,.25,uAlt)));
    if (uAlt>.001) { // steeds donkerder, met sterren die tot strepen uitlopen
      vec3 up=mix(hex(24.,74.,170.),hex(4.,6.,20.),smoothstep(.15,.85,uAlt)); c=mix(c,up,smoothstep(0.,.55,uAlt)*mix(smoothstep(-.1,.5,d.y+uAlt*.7),1.,smoothstep(.6,1.,uAlt)));
      float ahead=acos(clamp(d.x,-1.,1.)), roll=atan(d.y,d.z); for (int j=0; j<3; j++) { float J=float(j), dens=mix(150.,84.+58.*J,uWarp), R=(roll+J*.9)*dens/6.28318, id=floor(R)+J*400., fr=fract(R)-.5, len=mix(.007,1.5,uWarp*uWarp), step_=mix(.30,1.7,uWarp), w=ahead/step_+h1(id)*9.+uT*uWarp*(1.2+1.3*h1(id+7.)), cell=floor(w), f=fract(w)-.5, s=h1(id*3.1+cell*17.7), wide=sin(ahead)*6.28318/dens; float star=step(.42,s)*smoothstep(mix(.0034,.0052+.004*s,uWarp),.0,abs(fr)*wide)*smoothstep(len*.5/step_+.001,.0,abs(f)); vec3 tint=mix(vec3(1.),mix(hex(140.,196.,255.),hex(255.,150.,190.),smoothstep(.5,2.3,ahead+.5*(h1(id+3.)-.5))),.2+.7*uWarp); c+=tint*star*(.5+1.1*s)*smoothstep(.45,.9,uAlt); }
      c+=mix(hex(60.,90.,220.),hex(170.,60.,190.),smoothstep(.2,1.6,ahead))*uWarp*.62*exp(-ahead*.85); }
    if (uAlt>.02) { // de aarde: eerst een kromme horizon onder de auto, dan een bal achter hem
      vec3 P=normalize(mix(vec3(0.,-1.,0.),vec3(-.70,.035,-.71),smoothstep(0.,.34,uFar))); float A=mix(mix(1.56,1.40,uAlt),.034,1.-pow(1.-uFar,4.)), th=acos(clamp(dot(d,P),-1.,1.)), g=th-A; vec3 e1=normalize(cross(P,vec3(.2,.9,.3))), e2=cross(P,e1); float r=clamp(sin(min(th,1.57))/sin(min(A,1.57)),0.,1.), a=atan(dot(d,e1),dot(d,e2)); vec2 s=vec2(cos(a),sin(a))*asin(r)*.42+vec2(uT*.002,0.);
      float land=smoothstep(.50,.55,texture2D(uGrit,s*.9+.2).r*.75+texture2D(uGrit,s*4.).g*.25), cl=smoothstep(.50,.66,texture2D(uGrit,s*1.6+.6).g*.6+texture2D(uGrit,s*5.+.1).r*.4); vec3 w=mix(hex(18.,72.,150.),mix(hex(84.,124.,66.),hex(196.,168.,112.),texture2D(uGrit,s*2.).r),land); w=mix(w,vec3(.95,.97,1.),cl*.88); w=mix(w,hex(130.,190.,245.),pow(r,5.)*.75); float lit=mix(1.,smoothstep(-.75,.55,dot(vec3(cos(a)*r,sin(a)*r,0.),vec3(.75,-.35,0.))+.35),smoothstep(.2,.6,uFar)); float k=smoothstep(.004,-.004,g)*smoothstep(.02,.35,uAlt); c=mix(c,w*(.06+.94*lit),k); c+=hex(110.,180.,255.)*exp(-max(g,0.)/(A*.045+.004))*(1.-k)*.9*smoothstep(.1,.5,uAlt)*(.2+.8*lit); }
    return c; }\n`;
export const sky=(root,u)=>dome(root,SKY,{ ...u,uGrit:{ value:grit() } });
const AIR=SKY.replace(HEX,'').replace('uniform sampler2D uGrit;',''), FADE='{ vec3 v=vW-cameraPosition; float t=length(v); v/=t; float f=1.-exp(-max(0.,t-30.)/260.); f=max(f,smoothstep(.06,.30,uAlt)); outgoingLight=mix(outgoingLight,heaven(vec3(v.x,mix(max(v.y,.004),v.y,step(.02,uAlt)),v.z)),f); }';

/* ---------- grond ---------- : asfalt met grind, rood-witte stoeprand, maaibanen. Bij snelheid vloeit alles uit in de rijrichting. */
export function ground(root,u) {
  const g=new THREE.PlaneGeometry(1,1,90,60), P=g.attributes.position; for (let i=0; i<P.count; i++) { const a=P.getX(i)*2, b=P.getY(i)*2; P.setXY(i,Math.sign(a)*Math.abs(a)**3*900+a*14,Math.sign(b)*Math.abs(b)**3*900+b*8); } g.rotateX(-Math.PI/2);
  const glsl=`float x=vW.x+uRun, z=vW.z, sm=1.+uSmear*9., px=length(fwidth(vW.xz)); vec4 n1=texture2D(uGrit,vec2(x*.23/sm,z*.23)), n2=texture2D(uGrit,vec2(x*1.9/sm,z*1.9)), n3=texture2D(uGrit,vec2(x*6./sm,z*6.));
    vec3 tar=mix(hex(74.,78.,88.),hex(112.,114.,120.),n1.r*.4+n2.g*.3+n3.a*.3); tar*=1.-.20*smoothstep(.34,.0,abs(abs(z)-.82))*smoothstep(.3,.7,n1.g+.2); tar=mix(tar,hex(176.,170.,150.),smoothstep(.70,.80,n3.r*.5+n2.a*.5)*.35);
    float soft=smoothstep(.0,1.1,uSmear), dash=mix(smoothstep(.0,.05,abs(fract(x/3.2)-.5)-.22),.45,soft); tar=mix(tar,hex(238.,236.,226.),smoothstep(.055+px,.045,abs(z-2.55))*.9); tar=mix(tar,hex(238.,236.,226.),smoothstep(.055+px,.045,abs(z+2.55))*.9);
    float kerb=smoothstep(.0,.02+px,z+3.22)*smoothstep(.0,.02+px,-2.80-z); float red=mix(step(.5,fract(x/1.6)),.5,soft); vec3 kc=mix(hex(236.,232.,222.),hex(204.,44.,40.),red)*(.85+.25*n2.r);
    float mow=mix(step(.5,fract((x*.55+z)/7.)),.5,smoothstep(.4,1.2,uSmear)*smoothstep(40.,10.,abs(z))); vec3 grass=mix(hex(88.,132.,48.),hex(142.,176.,72.),n1.r*.5+n2.g*.35+n3.a*.15)*(.92+.16*mow)*(.78+.44*n3.r); grass=mix(grass,hex(178.,176.,96.),smoothstep(.56,.72,n1.g)*.35); grass=mix(grass,grass*vec3(.42,.50,.62),smoothstep(-8.2,-10.,z)*smoothstep(-17.,-14.,z)*(.55+.45*smoothstep(.40,.55,n1.r))); grass=mix(grass,grass*vec3(.5,.56,.66),smoothstep(-4.3,-4.6,z)*smoothstep(-5.6,-4.9,z)*.7);
    vec3 c=grass; float road=smoothstep(3.0+px,3.0-.02,abs(z+.0)+.12*(n2.r-.5)*step(0.,z)); c=mix(c,tar,road); c=mix(c,kc,kerb); tall+=mix(.012*n3.r+.01*n2.g,.05*n2.r+.05*n3.r,1.-road)*(1.-kerb)/sm; diffuseColor.rgb=c;`;
  const m=new THREE.Mesh(g,stone({ roughness:.92 },{ bump:.0001,scale:.2,key:'parkweg',uniforms:u,head:AIR+'uniform float uRun,uSmear;',glsl,light:FADE })); m.frustumCulled=false; m.receiveShadow=true; root.add(m); return m;
}

/* ---------- bomen en balen ---------- */
function oak(seed,small=false) {
  const list=[[wire([[0,-.2,0],[.06,1.2,.03],[-.05,2.4,0]],.24,6,3),'#6b5138']]; if (!small) for (let i=0; i<4; i++) { const a=i*tau/4+seed; list.push([wire([[0,1.9,0],[Math.sin(a)*.7,2.8,Math.cos(a)*.7],[Math.sin(a)*1.2,3.5,Math.cos(a)*1.2]],.10,4,2),'#6b5138']); }
  for (let i=0; i<(small?4:9); i++) { const a=i*(small?2.1:2.4)+seed, up=small?i>2:i>4, r=i===8||small&&up?0:up?.75:1.45, q=(small?1.55:1.15)+.35*rnd(i+seed*9), cx=Math.sin(a)*r, cy=(up?4.7:3.55)+.4*rnd(i+seed)+(i===8?.7:0), cz=Math.cos(a)*r, g=new THREE.SphereGeometry(1,small?8:10,small?5:7), P=g.attributes.position, col=[]; for (let j=0; j<P.count; j++) { const v=V().fromBufferAttribute(P,j), n=noise(v.x*2.6+cx+9,v.y*2.6+cy,v.z*2.6+cz+9), f=noise(v.x*7+cx+9,v.y*7+cy,v.z*7+cz+9), k=q*(.72+.36*n+.22*f); P.setXYZ(j,cx+v.x*k,cy+v.y*k*.86,cz+v.z*k); const l=.40+.42*(v.y*.5+.5)+.55*(f-.35)+.10*(cy-3.5); col.push(.17*l,.30*l,.065*l); } g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals(); list.push([g]); }
  return join(list);
}
export function scenery(root,u) {
  const near=new THREE.Group(), far=new THREE.Group(); root.add(near,far); const leaf=stone({ vertexColors:true,roughness:1 },{ bump:.16,scale:.62,key:'eik',uniforms:u,head:AIR,light:FADE,glsl:'float s=texture2D(uGrit,(vW.xy+vW.z)*.55).a; if (vW.y>1.) diffuseColor.rgb*=.62+.80*s;' });
  // Twee keer hetzelfde stuk van 96 meter achter elkaar, dan schuift het zonder naad door.
  const oaks=[[],[]], row=(x,z,s,i)=>{ for (const k of [-1,0,1]) oaks[i%2].push([x+k*PERIOD,-.1,z,s,s*(.92+.2*rnd(i)),s,rnd(i*3)*6,0,['#ffffff','#f3ffd8','#fff2c8','#e4f4d4'][i%4]]); }; for (let i=0; i<9; i++) row(-46+i*10.6+3*rnd(i*7),-11.5-3*rnd(i*5),1.0+.35*rnd(i+3),i); for (let i=0; i<9; i++) row(-44+i*10.7+4*rnd(i*9+1),-27-9*rnd(i*5+2),1.25+.4*rnd(i+8),i+9);
  oaks.forEach((l,i)=>bricks(near,oak(i*1.3+.4),leaf,l));
  const bale=(()=>{ const G=new THREE.BoxGeometry(1.5,.56,.72,6,2,3).translate(0,.28,0), P=G.attributes.position, N=G.attributes.normal, col=[]; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), e=(Math.abs(x)>.7)+(Math.abs(y-.28)>.27)+(Math.abs(z)>.35), k=e>1?.95:1+.03*Math.sin(x*9+z*7); P.setXYZ(i,x*k,.28+(y-.28)*k,z*k); const l=.62+.38*Math.min(1,y/.4); col.push(.72*l,.46*l,.115*l); N.setXYZ(i,N.getX(i)+x*.25,N.getY(i)+(y-.28)*.5,N.getZ(i)+z*.4); } G.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); return G; })(), hay=stone({ vertexColors:true,roughness:1 },{ bump:.03,scale:1.6,key:'stro',uniforms:u,head:AIR,light:FADE,glsl:'float s=texture2D(uGrit,vec2(vW.x*.7-vW.z,vW.y*5.)).a; diffuseColor.rgb*=.66+.62*s; diffuseColor.rgb=mix(diffuseColor.rgb,hex(176.,60.,44.),smoothstep(.03,.015,abs(abs(vW.y-.30)-.14))*.0);' }), list=[];
  for (let i=0; i<60; i++) { const x=-48+i*1.6; if (i%20>13) continue; for (const k of [-1,0,1]) { list.push([x+k*PERIOD,0,-4.15+.08*rnd(i),1,1,1,(rnd(i*3)-.5)*.10+(rnd(i)<.5?Math.PI:0),0,'#ffffff']); if (i%2&&i%20<13) list.push([x+.8+k*PERIOD,.56,-4.18+.08*rnd(i+4),1,1,1,(rnd(i*5)-.5)*.12,0,'#fff4dc']); } } bricks(near,bale,hay,list);
  // Houten hek achter de balen.
  const rail=bake((g,{ box,rod })=>{ box(g,'#f2eee2',0,.58,0,.12,1.16,.12); for (const y of [.42,.92]) box(g,'#f2eee2',1.2,y,.0,2.4,.13,.05); }), posts=[]; for (let i=0; i<40; i++) for (const k of [-1,0,1]) posts.push([-48+i*2.4+k*PERIOD,0,-6.6,1,1,1,0,0,'#ffffff']); bricks(near,rail,stone({ vertexColors:true,roughness:.7 },{ bump:.004,scale:.8,key:'hek',uniforms:u,head:AIR,light:FADE }),posts);
  // Ver weg een landhuis van lichte steen en de rand van het bos; die schuiven bijna niet.
  const C='#efe2c6', hall=bake((g,{ box,plate,disc })=>{ box(g,C,0,5,0,46,10,12); box(g,'#d8c8a6',0,10.2,0,47,.8,13); box(g,'#8b93a0',0,11.4,0,44,1.8,10); box(g,C,0,6,1.5,13,12,14); plate(g,C,[[-7,0],[7,0],[0,3.2]],14,.1).position.set(0,12.2,1.5); for (let i=0; i<6; i++) disc(g,'#fff6e2',-5.4+i*2.16,5.6,9.3,.5,10.6,.42,12); box(g,'#d8c8a6',0,11.4,9,13.6,1.3,2.4); for (const s of [-1,1]) for (let i=0; i<6; i++) for (const y of [2.6,7]) box(g,'#5b7288',s*(8.6+i*2.7),y,6.05,1.3,2.4,.12); for (let i=0; i<8; i++) box(g,'#c9b893',-20+i*5.7,13.2,0,1.2,2.6,1.2); box(g,'#b9a985',0,.4,11,16,.8,6); });
  const house=new THREE.Mesh(hall,stone({ vertexColors:true,roughness:.9 },{ bump:0,key:'huis',uniforms:u,head:AIR,light:FADE })); house.position.set(-66,1.5,-150); house.rotation.y=.30; far.add(house); const edge=[]; for (let i=0; i<54; i++) { const x=-230+i*7.2+4*rnd(i); if (Math.abs(x+78)<27) continue; edge.push([x,-.5,-128-34*rnd(i*3)-.10*Math.abs(x),2.2+1.2*rnd(i+2),1.8+1.1*rnd(i+5),2.2,rnd(i)*6,0,['#f3ffd8','#ffffff','#fff2c8'][i%3]]); } bricks(far,oak(2.2,true),leaf,edge,{ cast:false });
  return { near,far };
}

/* ---------- slak ---------- : zo groot als een schoenendoos, neus naar +x */
export function* snail() {
  const b=new Clay('#d9b48a',.04); b.limb([-.42,.03,0],[.22,.06,0],.035,.085).ball([-.05,.05,0],[.34,.07,.12],{ k:.05 }).limb([.20,.07,0],[.36,.24,0],.085,.062,{ k:.06 }).ball([.39,.27,0],[.085,.070,.070],{ k:.05 }).rough((x,y,z)=>.006*Math.sin(x*50)*Math.sin(z*50+y*40)); const body=yield* b.sculpt({ cell:.032,box:[-.52,-.04,-.20,.54,.40,.20],floor:0,shade:.7 });
  const list=[[body]]; for (const s of [-1,1]) { list.push([wire([[.42,.31,s*.03],[.46,.40,s*.06],[.48,.48,s*.085]],.013,7,8),'#d9b48a'],[orb(.482,.495,s*.088,.026,.026,.026,undefined,12),'#fdf8ee',{ gloss:.8 }],[orb(.500,.500,s*.094,.014,.015,.013,undefined,10),'#17130f',{ gloss:1 }],[wire([[.46,.25,s*.03],[.51,.22,s*.05]],.010,6,5),'#d9b48a']); }
  list.push([wire([[.462,.245,-.030],[.474,.232,0],[.462,.245,.030]],.006,6,8),'#7a4a34']);
  // Huisje: een buis die in een spiraal steeds dikker wordt.
  const pos=[], col=[], idx=[], N=110, S=12; for (let i=0; i<=N; i++) { const t=i/N, a=t*tau*2.6+.62, r=.022+.205*t**1.35, w=.016+.115*t**1.2, cx=-.10-Math.cos(a)*r*.98, cy=.285+Math.sin(a)*r, out=(1-t)*.085; for (let j=0; j<S; j++) { const q=j/S*tau, d=r+Math.cos(q)*w; pos.push(-.10-Math.cos(a)*d*.98,.285+Math.sin(a)*d,Math.sin(q)*w*1.15); const band=.55+.45*Math.sin(a*11+j*.2), k=.55+.45*(Math.cos(q)*.5+.5); col.push(.50*k*(.72+.28*band),.20*k*(.6+.4*band),.07*k); if (i<N) { const p=i*S+j, o=i*S+(j+1)%S; idx.push(p,o,p+S,o,o+S,p+S); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); list.push([g,null,{ gloss:.45 }]); return join(list);
}
