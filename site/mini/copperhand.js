// De wijsvinger van het Vrijheidsbeeld. Zonder getal staat het hele beeld er; met een getal alleen haar koperen hand,
// met ernaast wat er op die maat bij hoort: lieveheersbeestje, souvenir, meeuw, bezoeker, boom en ten slotte het beeld zelf.
import * as THREE from 'three';
import { rnd, V, clamp } from '../worlds.js';
import { Clay, join, orb, noise, wire } from '../clay.js';
import { matte, blot, blotTexture } from '../studio.js';
import { figure } from './people.js';
import { tau } from './kit.js';
import { ground, mood } from './growth.js';
import { follow, smooth } from './diorama.js';

const col=c=>new THREE.Color(c);
const GREEN='#6fb79f', DEEP='#3f8674', GRANITE=col('#cdb18a'), GRANITE2=col('#a88c68');
function tint(geo,fn) { const g=geo.index?geo.toNonIndexed():geo, P=g.attributes.position, c=[]; for (let i=0; i<P.count; i++) { const t=fn(P.getX(i),P.getY(i),P.getZ(i)); c.push(t.r,t.g,t.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g; }

/* Oud koper: groene aanslag met strepen van de regen, en naden met klinknagels tussen de platen. grain = hoe groot één plaat is. */
function copper(grain,seams=1) {
  const m=matte({roughness:.58,metalness:.12}), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base(sh);
    sh.vertexShader='varying vec3 vAt,vN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;vN=normal;');
    sh.fragmentShader=`varying vec3 vAt,vN;
      float hh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
      `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { vec3 p=vAt/${grain.toFixed(4)}; float streak=nn(vec3(p.x*7.,p.y*.8,p.z*7.))*.6+nn(vec3(p.x*17.,p.y*2.,p.z*17.))*.4, spot=nn(p*2.3+4.), fine=nn(p*24.);
        vec3 c=diffuseColor.rgb; c*=mix(.74,1.22,streak); c=mix(c,c*vec3(1.25,1.12,1.05)+vec3(.05,.07,.06),smoothstep(.55,.8,spot)*.55); c=mix(c,vec3(.20,.105,.06),smoothstep(.62,.80,nn(p*1.7+11.)*.7+streak*.3)*.42*smoothstep(.5,-.3,vN.y)); c*=.93+.14*fine;
        ${seams?`float row=p.y+.12*sin(p.x*2.+1.), w=fwidth(row)*1.1+.012, k=floor(row), d=abs(fract(row)-.5); float line=smoothstep(.5-w,.5,d); float a=atan(vN.x,vN.z)*1.6+k*.8, wa=fwidth(a)*1.1+.012, e=abs(fract(a)-.5); line=max(line,smoothstep(.5-wa,.5,e)*step(wa,.2));
        float riv=smoothstep(.05,.02,length(vec2(fract(row*1.)-.09,(fract(a*9.)-.5)*.22)))*smoothstep(.12,.04,fwidth(row)); c*=1.-.42*line; c=mix(c,c*1.35+.03,riv*.7);`:''}
        diffuseColor.rgb=c; }`); };
  m.customProgramCacheKey=()=>'koper'+grain+seams; return m;
}

// Een rechterhand van koper; de wijsvinger is precies één eenheid lang, van knokkel (y=.98) tot top.
function hand() {
  const f=new Clay(GREEN,.05);
  f.slab([-.03,.52,-.03],[.86,.86,.36],.17).ball([.25,.27,.09],[.22,.30,.21]).ball([-.26,.28,.05],[.20,.30,.19]).limb([0,.12,-.02],[0,-.45,-.03],.285,.30,{k:.12});
  f.tube([[.285,.90,-.05],[.29,1.36,-.065],[.292,1.70,-.05],[.290,1.885,-.02]],[.138,.122,.110,.094]).ball([.29,1.37,-.062],[.122,.17,.124],{k:.10}).ball([.292,1.70,-.05],[.109,.12,.110],{k:.09}).ball([.290,1.86,.01],[.088,.115,.085]);
  for (let i=0; i<3; i++) { const x=.04-i*.232, y=-.035*i-(i===2?.03:0), r=.128-.007*i; f.tube([[x,.92+y,-.06],[x-.004,1.03+y,.24],[x-.012,.77+y,.42],[x-.012,.60+y,.27]],[r,r*1.02,r*.95,r*.86],{k:.03}).ball([x-.006,1.01+y,.27],[r*1.06,r*.98,r*1.05],{k:.03}); }
  f.tube([[.36,.26,.08],[.47,.50,.27],[.27,.63,.49],[.00,.625,.555]],[.165,.148,.130,.098],{k:.06}).ball([.27,.635,.50],[.135,.125,.12],{k:.04});
  f.ball([-.035,.645,.652],[.072,.056,.014],{c:'#a3dcc4',k:.012,rot:[-.15,-.18,.05]});
  // Plooien waar de vinger buigt.
  f.rough((x,y,z)=>{ let d=0; if (y>1.1&&z>.0) for (const [h,a] of [[1.345,.011],[1.385,.007],[1.69,.009]]) d-=a*Math.exp(-(((y-h)/.013)**2)); if (y<.10&&y>-.1) d-=.010*Math.exp(-(((y-.03-.03*Math.cos(x*4))/.016)**2))*(z>0?1:0); return d; });
  const skin=f.build({cell:.021,box:[-.60,-.46,-.42,.68,2.04,.74],shade:.72});
  // De mouw: zware plooien met een omgeslagen zoom.
  const M=150, N=40, pos=[], clr=[], idx=[], a1=col(GREEN), a2=col(DEEP), t=new THREE.Color();
  for (let i=0; i<=N; i++) for (let j=0; j<M; j++) {
    const v=i/N, a=tau*j/M, inner=v<.12, k=inner?0:(v-.12)/.88, w=1-Math.abs(Math.sin(a*4.5+.9*Math.sin(a*2)+k*.7)), fold=(.018+.10*k)*w**1.5+.03*k*Math.sin(a*3+1), r=inner?.33+.07*Math.sin(v/.12*Math.PI/2):.40+.21*k**1.2+fold+(k<.09?.022:0);
    pos.push(Math.sin(a)*r,inner?-.20+.05*(v/.12)+.03*Math.sin(a*2):-.15-.42*k+.03*Math.sin(a*2)*(1-k),Math.cos(a)*r*.88-.02); t.copy(a2).lerp(a1,.35+.75*w).multiplyScalar(inner?.55:1); clr.push(t.r,t.g,t.b); if (i<N) { const p=i*M+j, q=i*M+(j+1)%M; idx.push(p,p+M,q,q,p+M,q+M); }
  }
  const s=new THREE.BufferGeometry(); s.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); s.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); s.setIndex(idx); s.computeVertexNormals();
  return join([[skin],[s]]);
}
const stone=(w,h,d,y,x=0,z=0)=>tint(new THREE.BoxGeometry(w,h,d,Math.ceil(w*14),Math.ceil(h*14),Math.ceil(d*14)).translate(x,y,z),(X,Y,Z)=>GRANITE.clone().lerp(GRANITE2,.8*noise(X*5+3,Y*5,Z*5)*.7+.3*noise(X*31,Y*31,Z*31)));
const plinth=()=>join([[stone(1.44,.12,1.22,-.63)],[stone(1.62,.14,1.40,-.76)],[stone(1.36,.04,1.14,-.575)]]);

/* Het hele beeld; 1 = 46 meter, van voet tot vlam. De voet staat op y=0, de sokkel zit eronder. */
function lady() {
  const f=new Clay(GREEN,.03);
  f.limb([0,-.01,0],[0,.30,0],.128,.108).limb([0,.30,0],[0,.52,0],.108,.088).ball([0,.555,.004],[.102,.072,.072]).ball([-.045,.20,.062],[.048,.15,.052],{k:.05}).ball([.05,.33,.05],[.06,.10,.05],{k:.05});
  f.limb([0,.61,0],[0,.665,.006],.028,.025,{k:.014}).ball([0,.700,.012],[.0335,.046,.036],{k:.006}).ball([0,.712,-.008],[.039,.040,.040],{k:.008}).ball([0,.690,-.040],[.022,.022,.02],{k:.012});
  f.ball([0,.697,.047],[.0065,.013,.010],{k:.006}).ball([0,.671,.040],[.013,.009,.009],{k:.006}).ball([.0135,.706,.0465],[.0080,.0032,.006],{both:true,cut:true,k:.004}).ball([0,.681,.0475],[.010,.0025,.004],{cut:true,k:.003});
  // Haar rechterarm houdt de fakkel omhoog; de wijde mouw valt terug op de schouder.
  f.limb([-.072,.590,0],[-.128,.690,.004],.046,.041).limb([-.128,.690,.004],[-.142,.745,.006],.036,.028).limb([-.142,.745,.006],[-.150,.840,.010],.021,.0165,{k:.008}).ball([-.150,.850,.012],[.0205,.019,.020],{k:.006}).ball([-.112,.590,-.010],[.034,.070,.036]);
  // Links klemt ze de tafel tegen zich aan.
  f.limb([.076,.580,0],[.132,.465,.012],.047,.042).limb([.132,.465,.012],[.105,.415,.090],.036,.022,{k:.015}).ball([.098,.412,.104],[.020,.016,.018],{k:.008}).ball([.138,.395,.0],[.040,.110,.050]);
  // Mantel schuin over de borst, daaronder de rechte plooien van het kleed.
  f.rough((x,y,z)=>{ const a=Math.atan2(x,z), arm=Math.abs(x)>.112&&y>.60; if (y>.645&&!arm) return y>.70&&z<.02?.0022*Math.sin(y*300+a*8):0; if (arm) return y<.745?.0045*(1-Math.abs(Math.sin((y*1.0+x*.8)*62)))-.002:0;
    const hem=.255+.55*(x+.02)*(z>0?1:-.6)+.02*Math.sin(a*5), top=smooth(-.012,.006,y-hem), low=1-Math.abs(Math.sin(a*6.5+1.1*Math.sin(y*7+a)+.5)), up=1-Math.abs(Math.sin((y*.9-x*1.15+.22*Math.sin(x*9)*.2)*33+1.2*Math.sin(a*2)));
    return (1-top)*(.016*low**1.6-.004)+top*(.007+.0125*up**1.5*smooth(.64,.56,y)); });
  const list=[[f.build({cell:.0062,box:[-.20,-.03,-.19,.21,.88,.20],shade:.7})]];
  const slate=new THREE.Matrix4().compose(V(.135,.475,.088),new THREE.Quaternion().setFromEuler(new THREE.Euler(-.22,.38,-.16)),V(1,1,1)); list.push([new THREE.BoxGeometry(.088,.150,.020).applyMatrix4(slate),'#5fa68f'],[new THREE.BoxGeometry(.072,.132,.0225).applyMatrix4(slate),'#7cc2aa']);
  // Diadeem met zeven stralen.
  list.push([new THREE.CylinderGeometry(.0445,.0405,.017,30,1).translate(0,.735,.002),GREEN],[new THREE.TorusGeometry(.0445,.003,6,30).rotateX(Math.PI/2).translate(0,.744,.002),GREEN]);
  for (let i=-7; i<=7; i++) { const a=i*.155; list.push([orb(Math.sin(a)*.0435,.7355,.002+Math.cos(a)*.0435,.0024,.0042,.0024,undefined,6),'#234b42']); }
  for (let i=0; i<7; i++) { const a=(i-3)*.46, q=new THREE.ConeGeometry(.0056,.078,4).translate(0,.039,0).rotateZ(-a).translate(Math.sin(a)*.036,.742+Math.cos(a)*.010,-.004); list.push([q,'#7fc4ad']); }
  // Fakkel met omloop en vergulde vlam.
  const tx=-.151, tz=.013, lathe=(p,c,o)=>list.push([new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),24).translate(tx,0,tz),c,o]);
  lathe([[.004,.812],[.009,.822],[.0105,.860],[.017,.876],[.031,.884],[.034,.890],[.034,.896],[.018,.896],[.018,.906],[.023,.912],[.0,.913]],'#69b099'); list.push([new THREE.TorusGeometry(.033,.0018,5,26).rotateX(Math.PI/2).translate(tx,.909,tz),'#69b099']); for (let i=0; i<16; i++) { const a=tau*i/16; list.push([new THREE.CylinderGeometry(.0011,.0011,.014,4).translate(tx+Math.sin(a)*.033,.902,tz+Math.cos(a)*.033),'#69b099']); }
  const fire=new Clay('#ffc23a',.012); fire.ball([tx,.934,tz],[.021,.024,.021]).limb([tx,.945,tz],[tx+.004,.985,tz-.002],.014,.003).limb([tx-.008,.94,tz+.006],[tx-.014,.967,tz+.008],.009,.002).limb([tx+.010,.94,tz-.002],[tx+.017,.962,tz],.009,.002); list.push([fire.build({cell:.0042,box:[tx-.035,.905,tz-.03,tx+.035,.998,tz+.03],shade:.2}),null,{gloss:.9}]);
  return join(list);
}
const BASE=.62;
function pedestal() {
  const g=(w,h,y,d=w,x=0,z=0)=>[tint(new THREE.BoxGeometry(w,h,d,Math.ceil(w*60),Math.ceil(h*60),Math.ceil(d*60)).translate(x,y,z),(X,Y,Z)=>{ const r=Math.floor((Y+5)/.026), c=noise(Math.floor((X+Z)/.05+r*.5)*3.1,r*1.7,1), l=((Y+5)/.026)%1; return GRANITE.clone().lerp(GRANITE2,.55*c+.18*noise(X*90,Y*90,Z*90)).multiplyScalar(l<.14?.80:1); })];
  const list=[g(.30,.018,-.009),g(.335,.016,-.026),g(.29,.040,-.054),g(.35,.014,-.081)];
  const shaft=new THREE.BoxGeometry(1,.40,1,24,30,24).translate(0,-.288,0), P=shaft.attributes.position; for (let i=0; i<P.count; i++) { const k=.275+.075*(-.088-P.getY(i))/.40; P.setX(i,P.getX(i)*k); P.setZ(i,P.getZ(i)*k); } shaft.computeVertexNormals();
  list.push([tint(shaft,(X,Y,Z)=>{ const r=Math.floor((Y+5)/.034), l=((Y+5)/.034)%1; return GRANITE.clone().lerp(GRANITE2,.5*noise(Math.floor((X+Z)/.06+r*.5)*3.1,r*1.7,1)+.2*noise(X*70,Y*70,Z*70)).multiplyScalar(l<.12?.82:1); })]);
  // Open galerij met zuilen aan elke kant.
  for (let s=0; s<4; s++) { const turn=q=>q.rotateY(s*Math.PI/2), z=.1445; list.push([turn(new THREE.BoxGeometry(.150,.120,.012).translate(0,-.180,z)),'#4a3a35']); for (let i=0; i<4; i++) list.push([turn(new THREE.CylinderGeometry(.0085,.0095,.120,10).translate(-.0675+i*.045,-.180,z+.010)),'#e3cba5']); list.push([turn(new THREE.BoxGeometry(.178,.014,.034).translate(0,-.114,z+.006)),'#dcc29a'],[turn(new THREE.BoxGeometry(.178,.012,.036).translate(0,-.246,z+.010)),'#dcc29a']); }
  list.push(g(.40,.026,-.500),g(.46,.030,-.528),g(.56,.078,-.582)); return join(list);
}

// ---- Wat ernaast staat, op ware grootte ----
const beetle=()=>{ const f=new Clay('#d8261c',.05); f.ball([0,.42,-.05],[.50,.40,.60]); const g=f.build({cell:.045,box:[-.6,-.05,-.75,.6,.95,.7],shade:.5}), P=g.attributes.position, C=g.attributes.color, dots=[[.27,.12],[.33,-.28],[.14,-.52],[0,.40]]; for (let i=0; i<P.count; i++) { const x=Math.abs(P.getX(i)), z=P.getZ(i), d=Math.min(...dots.map(([a,b])=>Math.hypot(x-a,z-b)/.12)); if (d<1||x<.018) C.setXYZ(i,.02,.015,.02); }
  return join([[g,null,{gloss:.85}],[orb(0,.33,.56,.27,.22,.20),'#15121a',{gloss:.7}],[orb(0,.28,.74,.15,.13,.10),'#15121a',{gloss:.7}],...[-1,1].flatMap(s=>[[orb(s*.17,.42,.66,.07,.06,.05),'#fff5e6'],[wire([[s*.07,.34,.80],[s*.15,.42,.95],[s*.22,.40,1.02]],.014,5),'#15121a'],...[-.35,.0,.32].map(z=>[wire([[s*.36,.22,z],[s*.58,.20,z*1.15],[s*.68,.0,z*1.3]],.028,5),'#15121a'])])]); };
function gull() {
  const f=new Clay('#fbfaf5',.05); f.ball([0,.52,-.02],[.155,.165,.30],{rot:[-.20,0,0]}).limb([0,.60,.17],[0,.80,.24],.10,.072).ball([0,.86,.26],[.082,.080,.098]).limb([0,.48,-.25],[0,.45,-.52],.075,.03);
  f.ball([.128,.56,-.10],[.05,.12,.31],{both:true,c:'#a4adb9',k:.02,rot:[-.16,.05,0]}).limb([.09,.52,-.33],[.03,.49,-.66],.045,.012,{both:true,c:'#23242c',k:.02});
  const list=[[f.build({cell:.021,box:[-.26,.28,-.72,.26,1.0,.42],shade:.6})]]; const b=new Clay('#f2b22c',.02); b.limb([0,.85,.34],[0,.845,.44],.030,.022).limb([0,.845,.44],[0,.815,.468],.020,.009).ball([0,.822,.435],[.012,.012,.02],{c:'#cf3b25'}); list.push([b.build({cell:.011,box:[-.06,.77,.30,.06,.91,.50],shade:.3}),null,{gloss:.4}]);
  for (const s of [-1,1]) list.push([orb(s*.070,.885,.285,.013,.015,.015),'#15120f',{gloss:1}],[wire([[s*.065,.38,.0],[s*.07,.20,-.02],[s*.07,.01,.02]],.014,6),'#e89a7e'],[orb(s*.07,.012,.06,.055,.010,.07),'#e89a7e']); return join(list);
}
const visitor=()=>figure({ coat:'#ef6a4c',trousers:'#2f3a5c',style:'bun',hair:'#4a2a1e',skin:'#cf9670',shoe:'#f3ece0',turn:[-.34,.55,0],arms:[[[.19,.82,.06],[.13,1.0,.17]],[[-.2,.70,.02],[-.21,.55,.05]]] });
function tree() {
  const f=new Clay('#4d8a3a',.10), list=[], balls=[]; for (let i=0; i<26; i++) { const h=(i+.5)/26, a=i*2.4, r=.30*Math.sin(Math.PI*(.12+.80*h))**.8; balls.push([Math.sin(a)*r,.38+.56*h,Math.cos(a)*r,.105+.045*rnd(i)]); f.ball(balls[i].slice(0,3),balls[i][3]); }
  list.push([f.build({cell:.034,box:[-.56,.18,-.56,.56,1.14,.56],shade:1})]);
  // Losse blaadjes over de kroon, bovenop lichter dan onderin.
  const pos=[], nor=[], clr=[], c=new THREE.Color(), dark=col('#3c7a33'), pale=col('#a9d160'), n=V(), u=V(), v=V(), p=V();
  for (let i=0; i<5200; i++) { const [x,y,z,r]=balls[i%26], h=rnd(i*1.3)*2-1, a=tau*rnd(i*2.7+1), q=Math.sqrt(1-h*h); n.set(Math.sin(a)*q,h,Math.cos(a)*q); p.set(x,y,z).addScaledVector(n,r*(1.02+.16*rnd(i+3)));
    if (balls.some(([X,Y,Z,R],k)=>k!==i%26&&Math.hypot(p.x-X,p.y-Y,p.z-Z)<R*.98)) continue; u.set(rnd(i+5)-.5,rnd(i+6)-.5,rnd(i+7)-.5).cross(n).normalize(); v.crossVectors(n,u).addScaledVector(n,.55*(rnd(i+8)-.2)).normalize(); const s=.027+.013*rnd(i+9); c.copy(dark).lerp(pale,clamp(.30+.42*h+.45*(p.y-.6)+.35*(rnd(i+4)-.5)));
    for (const [A,B] of [[-.45,0],[.45,0],[0,1.2],[.45,0],[-.45,0],[0,-1.0]]) { pos.push(p.x+(u.x*A+v.x*B)*s,p.y+(u.y*A+v.y*B)*s,p.z+(u.z*A+v.z*B)*s); nor.push(n.x,n.y,n.z); clr.push(c.r,c.g,c.b); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); list.push([g]);
  list.push([wire([[0,0,0],[.01,.2,0],[0,.45,0]],.034,9),'#6d4c39']); for (const a of [.6,2.7,4.6]) list.push([wire([[0,.22,0],[Math.sin(a)*.12,.36,Math.cos(a)*.12]],.016,6),'#6d4c39']); return join(list);
}
const LADY=1+BASE;
const statue=()=>join([[shapes.lady],[shapes.base]]);
// cm = echte hoogte, half = halve breedte t.o.v. de hoogte, side = links of rechts, y = draaiing.
const ROW=[{cm:.7,make:beetle,half:.75,side:1,y:-.9},{cm:10,make:()=>statue().scale(1/LADY,1/LADY,1/LADY).translate(0,BASE/LADY,0),half:.20,side:-1,y:.1,metal:.4},{cm:42,make:gull,half:.35,side:1,y:-.85},{cm:170,make:visitor,half:.20,side:-1,y:.45},{cm:1200,make:tree,half:.46,side:1,y:0,both:true},{cm:4600*LADY,make:()=>statue().scale(1/LADY,1/LADY,1/LADY).translate(0,BASE/LADY,0),half:.20,side:-1,y:.25,metal:.4}];

let shapes;
export function finger(root,kit,item) {
  shapes ??= { lady:lady(),base:pedestal() };
  mood(root,{sky:1.3,key:2.9,rim:2.6,keyColor:'#fff0d6',from:[-5,8,8]});
  const { group,mesh,sign }=kit, floor=group(root,0,-3.25,0), shade=col('#6d3f92'), light=col('#9a62b8'), tone=col('#000');
  ground(floor,{rx:7.5,rz:5,fade:.85,color:(x,z)=>tone.copy(shade).lerp(light,noise(x*.7,1,z*.7))}).position.y=-.01;
  // Het hele beeld: alleen zolang er nog niets is ingevuld.
  const BIG=4.12, whole=group(floor), figureAt=group(whole,0,BASE*BIG,0); figureAt.scale.setScalar(BIG); mesh(figureAt,shapes.lady,copper(.115,1)); mesh(figureAt,shapes.base,matte({roughness:.9})); blot(whole,1.9,1.5,'#1d0a35',.6,.01);
  if (item.signs) { for (const [m,x] of [['+',-.085],['×',0],['=',.085]]) { const q=sign(figureAt,'#8d7350',m,x,-.375,.166,.050,.012); q.rotation.x=-.09; } }
  const world=group(floor), stand=group(world,0,.83,0); let made=false; const items=ROW.map(r=>({...r}));
  const make=()=>{ made=true; shapes.hand??=hand(); shapes.plinth??=plinth(); mesh(stand,shapes.hand,copper(.36)); mesh(stand,shapes.plinth,matte({roughness:.9})); blot(world,1.45,1.2,'#1d0a35',.65,.006); };
  // Wolken hangen op een echte hoogte van zeshonderd meter.
  const mist=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:blotTexture(),color:'#f6eaff',transparent:true,depthWrite:false,opacity:.5}),84); mist.frustumCulled=false; world.add(mist); const O=new THREE.Object3D();
  const size=follow(6); let some=false, fit=0, mid=0;
  return {
    height:7.4,width:5.7,dir:[-.5,1.5,10],look:[0,.05,0],halo:'#d79bff',
    set(n) { some=!!n; if (some&&!made) make(); whole.visible=!some; world.visible=some; size.set(n?Math.min(n,400000):0); },
    update(t,dt) {
      whole.rotation.y=.10+.13*Math.sin(t*.4); if (!some) { fit=0; return; }
      const n=size.step(dt), k=dt&&fit?1-Math.exp(-dt*8):1; let l=-.84, r=.84, tall=2.86;
      for (const q of items) {
        const ratio=q.cm/n, on=ratio>.022&&ratio<2.3; if (on&&!q.g) { q.g=group(world); const g=q.make(); g.computeBoundingBox(); q.h=g.boundingBox.max.y-Math.max(0,g.boundingBox.min.y); mesh(q.g,g,matte({roughness:q.metal?.62:.78,side:q.both?THREE.DoubleSide:THREE.FrontSide})).rotation.y=q.y; blot(q.g,q.half*1.3,q.half*1.0,'#1d0a35',.5,.004); }
        if (!q.g) continue; q.g.visible=on; if (!on) continue;
        // Wat te groot is, schuift opzij het beeld uit; het wordt nooit kleiner dan echt.
        const away=smooth(2.0,2.3,ratio), x=1.0+q.half*ratio*1.05+away*5, z=.60+.10*Math.min(1,ratio); q.g.position.set(q.side*x,0,z); q.g.scale.setScalar(ratio/q.h); q.g.rotation.y=.04*Math.sin(t*.8+q.cm);
        const w=1-away, edge=x+q.half*ratio; if (q.side>0) r=Math.max(r,.84+(edge-.84)*w); else l=Math.min(l,-.84-(edge-.84)*w); tall=Math.max(tall,ratio*1.03*w);
      }
      const goal=Math.min(5.95/tall,5.2/(r-l)), at=-(l+r)/2; fit+=(goal-fit)*k; mid+=(at-mid)*k; world.scale.setScalar(fit); world.position.x=mid*fit; world.position.y=.22+Math.max(0,(5.95-tall*fit)*.32);
      stand.rotation.y=-.16+.12*Math.sin(t*.4);
      const high=60000/n, see=smooth(2.7,1.9,high); mist.count=see>.01?84:0; mist.material.opacity=.5*see;
      for (let i=0; i<mist.count; i++) { const c=i%7, j=(i/7|0), a=Math.PI+(c-3)*.62+.12*Math.sin(t*.1+c), R=1.0+.45*rnd(c+2), q=rnd(i+40)*2-1; O.position.set(Math.sin(a)*R+q*.55,high+.12+.55*rnd(c+9)+.16*rnd(j+3+c)-.05*q*q,Math.cos(a)*R*.8); O.scale.set(.75*(1.1-.6*q*q),.34*(1.1-.6*q*q),1); O.updateMatrix(); mist.setMatrixAt(i,O.matrix); } mist.instanceMatrix.needsUpdate=true;
    },
  };
}
