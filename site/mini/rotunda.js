/* Een ronde museumzaal met een koepel en daglicht van boven, in meters. Het beeld staat in het midden, je kijkt naar -z.
   Van buiten kijk je door de voorste wand naar binnen tot het gebouw dichtgaat (shut). Waar het beeld door het dak groeit, is een gat (hole). */
import * as THREE from 'three';
import { wire } from '../clay.js';
import { baking, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { noise } from './anatomy.js';
import { herds, sectors, slicesOf } from './sectors.js';
import { portions } from './portions.js';

export const HALL=10, WALL=12, APEX=22, EYE=2.1;
export const KEY=V(-.34,1,.40).normalize();
const f=v=>v.toFixed(4), glf=v=>typeof v==='string'?v:f(v), on=(a,r,y)=>[Math.sin(a)*r,y,-Math.cos(a)*r];

/* Marmer en stuc. kind: extra kleur in de shader; inside: de zon komt alleen door het oog van de koepel. */
export const hallUniforms=()=>({ tall:{ value:1 },plinth:{ value:1 },shut:{ value:0 },burst:{ value:0 } });
export const BODY=`uniform float tall, plinth, shut, burst;
  // Hoe breed het beeld is op hoogte y (0 = voet, 1 = kruin), met een rafelrand.
  float girth(float y){ float w=mix(.24,.16,smoothstep(.0,.12,y)); w=mix(w,.185,smoothstep(.35,.62,y)); w=mix(w,.205,smoothstep(.62,.74,y)); w=mix(w,.095,smoothstep(.80,.90,y)); return w*smoothstep(1.06,.98,y); }
  float torn(vec3 p,sampler2D g){ if (burst<=0.) return 1.; float y=(p.y-plinth)/tall; vec2 q=vec2(atan(p.x,p.z)*.9,p.y*.07); float r=max(girth(y),step(y,.8)*.0)*tall*1.10+(.5+.018*tall)*(texture2D(g,q).r*1.6+texture2D(g,q*3.1).g*.6-.75); return length(p.xz)-r*burst; }\n`;
export function stone(u,{ roughness=.5,kind='',inside=true,side=THREE.FrontSide,veins=.5,key='',ambient=1,vary='',move='' }={}) {
  const m=matte({ roughness,side }), base=m.onBeforeCompile;
  m.onBeforeCompile=s=>{ base(s); Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vM, vF;\n'+vary+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      ${move} vM=transformed; vF=normal;
      #ifdef USE_INSTANCING
        vM=(instanceMatrix*vec4(transformed,1.)).xyz; vF=mat3(instanceMatrix)*normal;
      #endif`);
    s.fragmentShader=`varying vec3 vM, vF; uniform sampler2D grain; uniform float time; ${BODY}
      vec4 tri(vec3 p,vec3 n){ n=pow(abs(n),vec3(4.)); n/=n.x+n.y+n.z+1e-4; return texture2D(grain,p.zy)*n.x+texture2D(grain,p.xz)*n.y+texture2D(grain,p.xy)*n.z; }
      float shaft(vec3 p){ float t=(${f(APEX-.2)}-p.y)/${f(KEY.y)}; return smoothstep(${f(EYE*1.12)},${f(EYE*.72)},length(p.xz+vec2(${f(KEY.x)},${f(KEY.z)})*t)); }\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 at=vM; vec4 cloud=tri(at*.17,vF), fineg=tri(at*1.7,vF); { vec4 bend=tri(at*.41+.3,vF); vec4 v=tri(at*.33+(bend.rgb-.5)*.62,vF); float line=1.-smoothstep(.0,.045,abs(v.r-.5)), hair=1.-smoothstep(.0,.022,abs(v.g-.47)); diffuseColor.rgb*=1.-${glf(veins)}*(.34*line*smoothstep(.42,.62,cloud.g)+.20*hair*smoothstep(.40,.60,cloud.r)); diffuseColor.rgb*=.95+.10*cloud.r+.05*(fineg.g-.5); }
      ${kind}`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      ${inside?`${inside===true?'':'if ('+inside+'>.5) '}{ float s=shaft(vM), near=.42*exp(-dot(vM.xz,vM.xz)*.035)*smoothstep(3.,.5,vM.y); reflectedLight.directDiffuse*=max(s,near); reflectedLight.directSpecular*=max(s,near); reflectedLight.indirectDiffuse*=${glf(ambient)}*(1.34+.022*vM.y); }`:''}`);
  }; m.customProgramCacheKey=()=>'steen'+key+kind.length+inside+side+veins+move.length+ambient; return m;
}
/* Alles wat in de eerste zaal staat, deelt één shader: dat scheelt seconden wachten bij het openen. which zegt welk materiaal het is.
   Daarvoor is elk stuk een rij van één (lone) en kijkt elke vorm naar voren (inward keert de binnenkant om). */
const PLAIN=['wand','koepel','lijst','vak','vloer','beeld','ruw','sokkel'];
export function marble(u,{ which,roughness,veins=.5,ambient=1,inside=true }) {
  const m=matte({ roughness }), all=stone(u,{ veins:'uVeins',ambient:'uAmbient',inside:'uInside',kind:MARBLE }), base=all.onBeforeCompile, own={ uKind:{ value:PLAIN.indexOf(which) },uVeins:{ value:veins },uAmbient:{ value:ambient },uInside:{ value:inside?1:0 } };
  m.onBeforeCompile=s=>{ base(s); Object.assign(s.uniforms,own); if (!s.uniforms.plinthR) s.uniforms.plinthR={ value:1 }; s.fragmentShader='uniform float uKind, uVeins, uAmbient, uInside, plinthR;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`if (uKind>4.5&&uKind<5.5) { /* glad wit marmer met een zachte gloed waar het dun is */ float g=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.); outgoingLight+=diffuseColor.rgb*vec3(.20,.150,.105)*pow(g,2.4); float l=dot(outgoingLight,vec3(.33)); outgoingLight=mix(outgoingLight,outgoingLight*vec3(1.05,.99,.93),smoothstep(.55,.12,l)); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'zaal'; return m;
}
export const lone=(geo,m)=>{ const q=new THREE.InstancedMesh(geo,m,1); q.setMatrixAt(0,new THREE.Matrix4()); return q; };
const inward=g=>{ const i=g.index.array, N=g.attributes.normal.array; for (let k=0; k<i.length; k+=3) { const t=i[k]; i[k]=i[k+1]; i[k+1]=t; } for (let k=0; k<N.length; k++) N[k]=-N[k]; return g; };
const flipped=g=>{ const i=g.index.array; for (let k=0; k<i.length; k+=3) { const t=i[k]; i[k]=i[k+1]; i[k+1]=t; } g.computeVertexNormals(); return g; };
const color=(g,fn)=>{ const P=g.attributes.position, c=new Float32Array(P.count*3), q=new THREE.Color(); for (let i=0; i<P.count; i++) { q.set(fn(P.getX(i),P.getY(i),P.getZ(i),i)); c.set([q.r,q.g,q.b],i*3); } g.setAttribute('color',new THREE.BufferAttribute(c,3)); g.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(P.count),1)); return g; };

/* ---------- wand ---------- : acht vakken met een halfronde nis; van binnen gezien. */
const HALF=1.72, SPRING=4.7, FOOT=.95, DEEP=1.55;
function shell() {
  const pos=[], idx=[], tone=[], us=[...Array(7).keys()].map(i=>-1-(6-i)/6*((Math.PI/8*HALL-HALF)/HALF)).concat([...Array(25).keys()].map(i=>-1+i/12),[...Array(7).keys()].map(i=>1+i/6*((Math.PI/8*HALL-HALF)/HALF))), ys=[0,.5,FOOT,FOOT+.001];
  for (let i=1; i<=8; i++) ys.push(FOOT+(SPRING-FOOT)*i/8); for (let i=1; i<=14; i++) ys.push(SPRING+HALF*Math.sin(i/14*Math.PI/2)); ys.push(6.8,8.2,9.6,10.2,WALL+.02);
  const w=us.length*8, h=ys.length; for (let j=0; j<h; j++) for (let b=0; b<8; b++) us.forEach((u,i)=>{ const y=ys[j], a=b*Math.PI/4+u*HALF/HALL; let d=0; const inner=i>=7&&i<32&&(b<2||b>6); if (inner&&j>2) { const v=Math.max(0,y-SPRING)/HALF, q=1-u*u-v*v; d=q>0?DEEP*Math.sqrt(q)+.10:(v<=0?.10:0); if (Math.abs(u)>=1) d=v<=0?.10:0; }
    pos.push(...on(a,HALL+d,y)); tone.push(inner&&d>0?1:0); });
  for (let j=0; j<h-1; j++) for (let i=0; i<w; i++) { const n=(i+1)%w, a=j*w+i, b=j*w+n, c=a+w, d=b+w; idx.push(a,c,b,b,c,d); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return inward(color(g,(x,y,z,i)=>tone[i]?'#b4c6ca':y>9.5?'#efe6d2':'#e6dac2'));
}
/* Versiering van één vak, recht achter het beeld gemaakt en daarna rondgedraaid. */
const GOLD='#cfa24e', CREAM='#f3ead8';
function bay(plain) {
  return baking((g,{ box,rod,lathe,curve,ball,group,mesh })=>{ const arc=(r,out,y0=SPRING)=>[...Array(25).keys()].map(i=>{ const a=i/24*Math.PI, u=Math.cos(a)*r, p=on(u/HALL,HALL-out,y0+Math.sin(a)*r); return p; });
    if (!plain) { for (const [r,out,t,c] of [[HALF+.02,.02,.075,GOLD],[HALF+.22,.05,.13,CREAM],[HALF+.40,.03,.05,CREAM]]) { curve(g,c,arc(r,out),t); for (const s of [-1,1]) rod(g,c,on(s*r/HALL,HALL-out,FOOT),on(s*r/HALL,HALL-out,SPRING),t); }
    // Schelp boven in de nis, sluitsteen en vensterbank.
    for (let i=-4; i<=4; i++) { const a=i/4.5*1.35; curve(g,'#b9c5c4',[.12,.4,.68,.94].map(q=>{ const u=Math.sin(a)*q, v=Math.cos(a)*q; return on(u*HALF/HALL,HALL+DEEP*Math.sqrt(Math.max(0,1-u*u-v*v))+.09,SPRING+v*HALF); }),.045); }
    box(g,CREAM,0,SPRING+HALF+.22,-HALL+.10,.42,.62,.34,.05); box(g,CREAM,0,FOOT-.09,-HALL+.05,HALF*2+.7,.18,.62,.04); box(g,'#d9ccb4',0,.22,-HALL+.03,HALF*2+.9,.44,.30,.03);
    // Marmeren vaas in de nis.
    const v=group(g,0,FOOT,-HALL-.42); lathe(v,'#e8e4da',[[0,0],[.40,0],[.40,.10],[.30,.16],[.13,.30],[.12,.44],[.22,.52],[.46,.86],[.56,1.24],[.54,1.52],[.38,1.74],[.30,1.84],[.36,1.98],[.50,2.06],[.50,2.12],[.0,2.10]],20); for (const s of [-1,1]) curve(v,'#e8e4da',[[s*.52,1.28,0],[s*.78,1.52,0],[s*.72,1.86,0],[s*.40,1.92,0]],.045);
    }
    // Raam in de bovenrand met daglicht.
    box(g,CREAM,0,10.75,-HALL+.05,2.5,1.75,.22,.04); shine(box(g,'#dfeefa',0,10.75,-HALL+.17,2.06,1.34,.03),1); for (const x of [-.34,.34]) box(g,CREAM,x,10.75,-HALL+.20,.07,1.34,.05); box(g,CREAM,0,10.75,-HALL+.20,2.06,.07,.05);
    // Paneel met guirlande onder de kroonlijst.
    curve(g,GOLD,[...Array(13).keys()].map(i=>{ const u=(i/6-1)*1.2; return on(u/HALL,HALL-.06,7.55-.42*(1-(u/1.2)**2)); }),.075); for (const s of [-1.2,0,1.2]) ball(g,GOLD,...on(s/HALL,HALL-.06,s?7.62:7.06),.13);
    // Twee zuilen van groen gevlekt marmer op een voet, met een verguld kapiteel.
    for (const s of [-1,1]) { const a=s*.3010, [x,,z]=on(a,HALL-.95,0), c=group(g,x,0,z); c.rotation.y=-a; box(c,'#d9ccb4',0,.30,0,1.02,.60,1.02,.04); lathe(c,CREAM,[[.0,.60],[.48,.60],[.48,.70],[.44,.78],[.47,.84],[.42,.92],[.40,.98]],20); lathe(c,'#7f9c8b',[[.385,.97],[.39,2.6],[.365,5.0],[.330,7.15],[.335,7.22]],20); lathe(c,GOLD,[[.34,7.18],[.37,7.22],[.34,7.28],[.36,7.55],[.44,7.86],[.52,7.98]],20);
      for (let i=0; i<16; i++) { const q=i/16*tau, up=i%2; mesh(c,wire([[Math.sin(q)*.35,7.26,Math.cos(q)*.35],[Math.sin(q)*.40,7.46+.18*up,Math.cos(q)*.40],[Math.sin(q)*.52,7.58+.22*up,Math.cos(q)*.52],[Math.sin(q)*.54,7.52+.22*up,Math.cos(q)*.54]],.042,5,9),GOLD); } box(c,CREAM,0,8.06,0,1.06,.16,1.06,.03); }
  });
}
const ring=(pts,c,seg=96)=>color(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),seg),(x,y)=>typeof c==='function'?c(y):c);

/* Vloer: grote rozet van ingelegd marmer. */
const FLOOR=`{ float r=length(at.xz), a=atan(at.x,at.z)/6.28318, w=fwidth(r)*1.2+.004; vec3 cream=vec3(.78,.71,.60), red=vec3(.42,.20,.145), green=vec3(.155,.225,.195), grey=vec3(.36,.38,.41), c=cream;
  float n=32., s=fract(a*n)-.5; float row=floor(r/.92), tw=fract(a*n+row*.5)-.5, rr=fract(r/.92); float lozenge=abs(tw)*2.+abs(rr-.5)*2.; float e=fwidth(lozenge)*1.2+.01; vec3 field=mix(mod(row,2.)<.5?green:red,cream,smoothstep(1.-e,1.+e,lozenge)); field=mix(field,cream*1.05,1.-smoothstep(.34-e,.34+e,lozenge)); c=field;
  float b1=smoothstep(w,0.,abs(r-3.05)-.17), b2=smoothstep(w,0.,abs(r-7.35)-.22), b3=smoothstep(w,0.,abs(r-9.4)-.5); c=mix(c,grey,max(b1,max(b2,b3))); c=mix(c,vec3(.74,.60,.36),smoothstep(w,0.,abs(abs(r-3.05)-.19)-.018)+smoothstep(w,0.,abs(abs(r-7.35)-.25)-.02));
  float star=abs(fract(a*8.)-.5)*2.; float sr=mix(2.75,1.35,star); c=mix(c,mix(cream*1.05,red,step(.5,fract(a*8.))),step(r,2.86)*smoothstep(sr+w,sr-w,r)); c=mix(c,green,step(r,2.86)*smoothstep(sr-w,sr+w,r)); diffuseColor.rgb*=c*(.9+.2*cloud.g)*1.02; diffuseColor.rgb*=1.-.55*exp(-max(0.,r-plinthR*.72)*2.6)*step(plinthR*.5,r); }`;
/* Koepel van binnen: cassettes met een vergulde roos; het licht valt van links op de randen. */
const DOME=`{ vec3 q=normalize(vec3(at.x,at.y-${f(WALL)},at.z)); float lat=asin(clamp(q.y,0.,1.)), a=atan(at.x,-at.z); const float N=28.; float rows=5.; float t=log(tan(lat*.5+.785398))/${f(tau/28)}; float row=floor(t), ry=fract(t)-.5, rx=fract(a/${f(tau/28)})-.5; float m=max(abs(rx),abs(ry)); float inb=step(.0,t)*step(row,8.5); vec3 cr=vec3(.86,.80,.69); float px=fwidth(t)+fwidth(a/${f(tau/28)})+.004; float d=.40; float lvl=0.; vec3 c=cr;
   for (int i=0; i<3; i++) { float e=.40-.085*float(i); float k=smoothstep(e+px,e-px,m)*inb; float edge=smoothstep(.028+px,.028-px,abs(m-e+.028))*inb; float dirl=abs(rx)>abs(ry)?sign(rx)*.45:-sign(ry)*.75; c=mix(c,cr*(.80-.11*float(i)),k); c=mix(c,c*(1.+.34*dirl)+.05*dirl,edge); }
   c=mix(c,vec3(.36,.47,.50),smoothstep(.225+px,.225-px,m)*inb); float pet=length(vec2(rx,ry)), an=atan(ry,rx); float rose=.115+.030*cos(an*8.); c=mix(c,vec3(.80,.55,.20)*(1.+.5*(ry-rx*.6)/.1*.4),smoothstep(rose+px,rose-px,pet)*inb); diffuseColor.rgb*=c; diffuseColor.rgb*=mix(.80,1.35,smoothstep(.2,1.5,lat)); }`;

const CUT=`{ if (torn(vM,grain)<0.) discard; }`, EDGE='if (vM.z>3.4) discard;'+CUT;
const MARBLE=`if (uKind<.5) { ${CUT} { float a=atan(at.x,-at.z)/.7853982, b=fract(a+.5)-.5; if (at.y<9.5) { float pier=smoothstep(.30,.31,abs(b)); vec3 rose=mix(vec3(1.),vec3(.86,.66,.58),pier*step(.65,at.y)*step(at.y,8.1)); diffuseColor.rgb*=rose; } float line=min(min(abs(at.y-.62),abs(at.y-6.95)),abs(at.y-8.1)); diffuseColor.rgb*=1.-.30*smoothstep(.035,.0,line); } }
  else if (uKind<1.5) { ${CUT} ${DOME} }
  else if (uKind<2.5) { ${EDGE} }
  else if (uKind<3.5) { ${CUT} if (vGloss>.5) diffuseColor.rgb=vec3(.72,.86,1.)*1.5; }
  else if (uKind<4.5) { ${FLOOR} }
  else if (uKind<5.5) diffuseColor.rgb*=vec3(1.,1.005,1.005);
  else if (uKind<6.5) diffuseColor.rgb*=.90+.22*fineg.g;
  else diffuseColor.rgb*=vec3(.90,.90,.89);`;

// fill() zet de zware vormen erbij: de wand met nissen en de zuilen.
export function hall(root,u) {
  const g=new THREE.Group(); root.add(g); const L=[], add=(geo,m,o={})=>{ const q=(m.isShaderMaterial||m.side?new THREE.Mesh(geo,m):lone(geo,m)); q.receiveShadow=o.catch!==false; g.add(q); L.push(q); return q; };
  // Lijsten lopen niet door aan de kant van de kijker.
  const cut=CUT;
  const dome=[]; for (let i=0; i<=26; i++) { const t=i/26*(Math.PI/2-.2116); dome.push([Math.cos(t)*HALL,WALL+Math.sin(t)*HALL]); }
  add(inward(ring(dome,'#ffffff',112)),marble(u,{ which:'koepel',roughness:.8,veins:.12,ambient:1.05 }));
  add(inward(ring([[HALL+.1,8.14],[HALL-1.52,8.14],[HALL-1.52,8.42],[HALL-1.46,8.46],[HALL-1.46,8.98],[HALL-1.54,9.04],[HALL-1.66,9.12],[HALL-1.72,9.30],[HALL-1.86,9.40],[HALL-1.88,9.56],[HALL-1.2,9.62],[HALL,9.64]],y=>y>9.02&&y<9.14||y<8.3?GOLD:CREAM)),marble(u,{ which:'lijst',roughness:.55,veins:.2,ambient:1.05 }));
  add(inward(ring([[HALL,WALL-.42],[HALL-.16,WALL-.38],[HALL-.30,WALL-.18],[HALL-.34,WALL-.02],[HALL-.10,WALL+.10],[HALL,WALL+.12]],y=>y>WALL-.1?GOLD:CREAM)),marble(u,{ which:'lijst',roughness:.55,veins:.2,ambient:1.05 }));
  // Het oog: een verguld kozijn met lucht erachter.
  const eye=add(ring([[EYE+.12,APEX-.42],[EYE-.06,APEX-.36],[EYE-.06,APEX+.1]],GOLD,64),stone(u,{ roughness:.4,side:THREE.DoubleSide,key:'oog',kind:cut })); const light=add(new THREE.CircleGeometry(EYE,48).rotateX(Math.PI/2).translate(0,APEX-.12,0),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 vM; void main(){ vM=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec3 vM; uniform sampler2D grain; ${BODY} void main(){ if (torn(vM,grain)<0.) discard; float r=length(vM.xz)/${f(EYE)}, a=abs(fract(atan(vM.x,vM.z)/6.28318*8.)-.5); float bar=smoothstep(.0,.05,a*r-.012)*smoothstep(.02,.05,abs(r-.5)); gl_FragColor=vec4(mix(vec3(.50,.42,.30),vec3(1.,1.,.98)*1.1,bar),1.);
    #include <colorspace_fragment>
    }` }));
  const wide={ value:1 }, floor=add(new THREE.CircleGeometry(HALL+1.6,96).rotateX(-Math.PI/2),marble({ ...u,plinthR:wide },{ which:'vloer',roughness:.24,veins:.6 })); color(floor.geometry,()=>'#ffffff');
  const fill=()=>{ const S=rotunda(); sectors(add(S.shell,marble(u,{ which:'wand',roughness:.62,ambient:1.02,veins:.35 })),slicesOf(12,1e9),0,lone);
    const trim=marble(u,{ which:'vak',roughness:.5,veins:.9,ambient:1.06 }), o=new THREE.Object3D(); for (const [plain,list] of [[false,[-1,0,1]],[true,[-2,2]]]) { const parts=new THREE.InstancedMesh(plain?S.plain:S.bay,trim,list.length); list.forEach((b,i)=>{ o.rotation.y=-b*Math.PI/4; o.updateMatrix(); parts.setMatrixAt(i,o.matrix); }); parts.receiveShadow=true; g.add(parts); let each=0; herds(parts,()=>each++); } };
  return { group:g,wide,floor,fill,eye:[eye,light] };
}
/* Lichtbundel uit het oog: een kegelmantel die van opzij zacht uitloopt, met stof erin. */
export function shaft(root,u) {
  const D=KEY.clone().negate(), g=new THREE.CylinderGeometry(EYE*.93,EYE*1.05,1,48,1,true).translate(0,-.5,0), show={ value:1 }, P=g.attributes.position, len=APEX/KEY.y; for (let i=0; i<P.count; i++) { const x=P.getX(i), z=P.getZ(i), t=-P.getY(i)*(len-.4); P.setXYZ(i,x+D.x*t,APEX-.3+D.y*t,z+D.z*t); }
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{ ...u,show },vertexShader:'varying vec3 v, w; varying vec2 q; uniform vec3 origin; uniform float unit; void main(){ q=uv; v=position; vec4 p=modelMatrix*vec4(position,1.); w=(cameraPosition-p.xyz)/unit; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`varying vec3 v, w; varying vec2 q; uniform sampler2D grain; uniform float time, show; void main(){ vec3 D=vec3(${f(D.x)},${f(D.y)},${f(D.z)}); vec3 c=v-vec3(0.,${f(APEX)},0.); c-=D*dot(c,D); vec3 n=normalize(c), e=normalize(w-D*dot(w,D)); float k=pow(abs(dot(n,e)),2.2); float d=texture2D(grain,vec2(atan(v.x,v.z)*.16,v.y*.030-time*.003)).r; float a=k*(.55+.8*d)*smoothstep(0.,.5,v.y)*mix(.35,1.,smoothstep(0.,20.,v.y)); gl_FragColor=vec4(vec3(1.,.93,.78)*a*.26*show,1.); }` })); m.frustumCulled=false; m.renderOrder=6; root.add(m);
  const N=130, A=new Float32Array(N*3), S=new Float32Array(N); for (let i=0; i<N; i++) { const t=rnd(i*3)*20, a=rnd(i*5)*tau, r=EYE*Math.sqrt(rnd(i*7)); A.set([D.x*t+Math.sin(a)*r,APEX+D.y*t,D.z*t+Math.cos(a)*r],i*3); S[i]=rnd(i*11); } const d=new THREE.BufferGeometry(); d.setAttribute('position',new THREE.BufferAttribute(A,3)); d.setAttribute('seed',new THREE.BufferAttribute(S,1));
  const dust=new THREE.Points(d,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ ...u,show },vertexShader:'attribute float seed; uniform float time, unit; varying float a; void main(){ vec3 p=position; p.x+=.3*sin(time*.17+seed*40.); p.y+=.25*sin(time*.13+seed*77.); a=.3+.7*fract(seed*9.); vec4 q=modelViewMatrix*vec4(p,1.); gl_PointSize=clamp(26.*unit*(1.+seed)/-q.z,1.,6.); gl_Position=projectionMatrix*q; }',fragmentShader:'varying float a; uniform float show; void main(){ gl_FragColor=vec4(vec3(1.,.93,.76)*smoothstep(.5,0.,length(gl_PointCoord-.5))*a*.55*show,1.); }' })); dust.frustumCulled=false; dust.renderOrder=7; root.add(dust);
  return { see(k) { show.value=k; m.visible=dust.visible=k>.01; } };
}

/* ---------- buitenkant ---------- : zandkleurige trommel met pilasters, zuilenportaal en een rode koepel met witte ribben. */
const O=HALL+.95, TILE='#b9603f';
function facade() {
  const W='#e9dcc0', T='#d8c8a8', Q=TILE;
  return baking((g,{ box,lathe,rod,curve,group,ball,plate })=>{
    lathe(g,T,[[O+.5,0],[O+.5,.5],[O+.25,.7],[O+.25,1.1]],96); lathe(g,W,[[O,1.0],[O,9.4],[O+.18,9.5],[O+.22,10.1],[O+.62,10.4],[O+.66,10.8],[O+.05,10.9],[O-.1,12.3],[O+.22,12.45],[O+.26,12.75],[O-.1,12.9]],96);
    for (let i=0; i<24; i++) { const a=(i+.5)/24*tau, p=group(g,Math.sin(a)*O,0,Math.cos(a)*O); p.rotation.y=a; box(p,T,0,5.2,.05,.62,8.5,.22,.02); box(p,T,0,9.3,.10,.86,.34,.34,.02); }
    for (let i=0; i<24; i++) { const a=i/24*tau, p=group(g,Math.sin(a)*O,0,Math.cos(a)*O); p.rotation.y=a; if (Math.cos(a)>.75) continue; box(p,'#8fa3b4',0,5.0,.02,1.2,3.0,.06); box(p,T,0,3.35,.14,1.7,.22,.36,.03); box(p,T,0,6.72,.14,1.7,.26,.40,.03); for (const s of [-1,1]) box(p,T,s*.72,5.0,.09,.20,3.2,.20,.02); }
    // Ribben en lantaarnring.
    for (let i=0; i<8; i++) { const a=(i+.5)/8*tau; curve(g,'#f3ead8',[...Array(9).keys()].map(j=>{ const t=j/8*(Math.PI/2-.23), r=Math.cos(t)*(O+.06); return [Math.sin(a)*r,12.7+Math.sin(t)*(O+.06),Math.cos(a)*r]; }),.22); }
    lathe(g,'#f3ead8',[[2.75,23.25],[2.80,23.75],[2.55,23.9],[2.30,23.9],[2.25,23.3]],48);
    // Portaal met zes zuilen en een driehoekig fronton.
    const p=group(g,0,0,O-.4); for (let i=0; i<4; i++) box(p,T,0,.12+i*.2,3.2-i*.35+.6,11.6-i*.7,.22,6.2-i*.7,.02); for (let i=0; i<6; i++) { const x=-4.4+i*1.76; lathe(group(p,x,.86,4.6),W,[[.52,0],[.52,.16],[.44,.24],[.42,.34],[.36,6.0],[.40,6.1],[.50,6.4],[.54,6.5]],20); if (i===0||i===5) lathe(group(p,x,.86,1.9),W,[[.52,0],[.42,.34],[.36,6.0],[.54,6.5]],20); }
    box(p,W,0,7.85,2.4,10.3,.95,5.6,.04); box(p,T,0,8.42,2.4,10.8,.22,6.1,.03); plate(p,W,[[-5.3,0],[5.3,0],[0,2.0]],5.5,.02).position.set(0,8.5,2.3); for (const s of [-1,1]) { const r=box(p,Q,s*2.75,9.62,2.35,5.95,.16,6.2,.02); r.rotation.z=-s*.362; } box(p,'#6b4a34',0,3.6,.55,2.4,5.2,.2,.03); box(p,T,0,6.4,.6,3.1,.4,.4,.03);
  });
}
export function outside(root,u,glsl) {
  const Q=TILE, body=gevel().facade;
  const cap=[]; for (let i=0; i<=24; i++) { const t=i/24*(Math.PI/2-.235); cap.push([Math.cos(t)*O,12.7+Math.sin(t)*O]); }
  const wear='diffuseColor.rgb*=.86+.24*cloud.r; diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,1.6,at.y));', gate='{ float k=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.99,78.23)))*43758.5); if (k>=shut||torn(vM,grain)<0.) discard; }', rim='{ float e=torn(vM,grain); diffuseColor.rgb=mix(vec3(.30,.17,.11),diffuseColor.rgb,smoothstep(.0,.55,e)); }';
  const g=new THREE.Group(); root.add(g); const walls=new THREE.Mesh(body,stone(u,{ roughness:.8,inside:false,key:'gevel',veins:.15,kind:gate+wear })), roof=new THREE.Mesh(color(new THREE.LatheGeometry(cap.map(p=>new THREE.Vector2(...p)),96),()=>Q),stone(u,{ roughness:.82,inside:false,key:'dak',veins:0,side:THREE.DoubleSide,kind:gate+'if (!gl_FrontFacing) diffuseColor.rgb*=.4; else { float a=atan(at.x,at.z)*34., y=(at.y-12.7)*2.6; float row=floor(y); float t=abs(fract(a+row*.5)-.5); diffuseColor.rgb*=(.80+.45*t)*(.80+.24*fract(y))*(.86+.30*fract(sin(dot(vec2(floor(a+row*.5),row),vec2(12.9,78.2)))*437.)); }'+wear+rim }));
  for (const o of [walls,roof]) { o.castShadow=o.receiveShadow=true; o.frustumCulled=false; g.add(o); } return g;
}
// Ronde sokkel in plaats van een blok: voet, dam, lijst. Hoogte en straal zijn 1.
const plinth=()=>baking((g,{ box })=>{ box(g,'#e4ddd0',0,.05,0,2.0,.10,2.0,.012); box(g,'#efe9de',0,.135,0,1.86,.07,1.86,.02); box(g,'#f1ece2',0,.50,0,1.70,.68,1.70,.006); for (const s of [0,1,2,3]) { const a=s*Math.PI/2, x=Math.sin(a), z=Math.cos(a); for (const [w,h,dy,dx] of [[1.36,.018,.27,0],[1.36,.018,-.27,0]]) box(g,'#d9d1c2',x*.853,.50+dy,z*.853,s%2?.02:w,h,s%2?w:.02,.004); for (const q of [-.68,.68]) box(g,'#d9d1c2',x*.853+z*q,.50,z*.853+x*q,.022,.55,.022,.004); } box(g,'#efe9de',0,.865,0,1.84,.05,1.84,.012); box(g,'#f5f1e8',0,.945,0,2.0,.11,2.0,.012); });
// Alle zware vormen van het gebouw, los te maken.
export const rotunda=portions({ shell,bay:()=>bay(false),plain:()=>bay(true),plinth }), gevel=portions({ facade });
