// Het kinderkoor van Bach: zes geboetseerde kinderen in kleren van rond 1740, en vader Bach op de rug gezien. Maten in meters, voorkant naar +z.
import * as THREE from 'three';
import { Clay, join, orb, wire, place } from '../clay.js';

const tau=Math.PI*2;
/* Kinderen worden geboetseerd in merkkleuren. De shader maakt daar per kind een eigen kleur van, zo is geen kind gelijk.
   jas, haar, huid, linnen, tweede stof, schoen (op het hoofd: mond) en zwart. */
const COAT=[1,0,0], HAIR=[0,1,0], SKIN=[0,0,1], LINEN=[1,1,1], SECOND=[1,1,0], SHOE=[1,0,1], LIP=SHOE, INK=[.012,.010,.008];
const BODY=0, HEAD=1, EYE=2, MOUTH=3, NECK=.972;
// Hangt een hele huid aan één bot of onderdeel.
const hang=(g,bone)=>{ const a=g.attributes.skinIndex.array; for (let i=0;i<a.length;i+=4) a[i]=bone; return g; };
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);

// Rok of jaspand: een kegel met plooien, open van onderen afgesneden.
function flare(c,[x0,y0,z0],[y1],r0,r1,{ folds=0,count=9,deep=1,bow=1,...o }={}) {
  const h=y0-y1, R=Math.max(r0,r1)*(1+folds);
  return c.add((x,y,z)=>{ x-=x0; z=(z-z0)/deep; const t=Math.min(1,Math.max(0,(y0-y)/h)), a=Math.atan2(x,z), r=r0+(r1-r0)*t**bow;
    return Math.max((Math.sqrt(x*x+z*z)-r*(1+folds*t*Math.cos(a*count+.7*Math.sin(a*2))))*.82,y1-y,y-y0); },[x0,(y0+y1)/2,z0,Math.hypot(h/2,R)],o);
}
// Omslag van een mouw: een kort stuk kegel van a naar b met platte kanten; wave geeft kant een golvende rand.
function cuff(c,a,b,r0,r1,o,wave=0) {
  const A=new THREE.Vector3(...a), d=new THREE.Vector3(...b).sub(A), h=d.length(); d.divideScalar(h); const u=new THREE.Vector3(1,0,0).cross(d).normalize(), v=d.clone().cross(u), R=Math.max(r0,r1)+wave;
  c.add((x,y,z)=>{ x-=A.x; y-=A.y; z-=A.z; const t=x*d.x+y*d.y+z*d.z, p=x*u.x+y*u.y+z*u.z, q=x*v.x+y*v.y+z*v.z, k=Math.min(1,Math.max(0,t/h)), f=wave?wave*k*Math.cos(9*Math.atan2(p,q)):0; return Math.max((Math.sqrt(p*p+q*q)-r0-(r1-r0)*k-f)*.85,-t,t-h); },[A.x+d.x*h/2,A.y+d.y*h/2,A.z+d.z*h/2,Math.hypot(h/2,R)],o);
}
// Voorste punt van de huid op plek x, y.
function front(c,x,y) { let z=.16; for (let i=0;i<60;i++) { const d=c.distance(x,y,z); if (d<.0004) break; z-=d*.8; } return z; }

/* ---------- hoofd ----------
   Nul ligt bij de kin op de nek. */
function head(style,{ cell,fine }) {
  const c=new Clay(SKIN,.03), h={ c:HAIR,k:.012,edge:.004 }, w={ c:LINEN,k:.012,edge:.004 }, B={ both:true };
  c.ball([0,.136,-.008],[.083,.086,.090]).ball([0,.078,.014],[.068,.068,.070],{k:.04}).ball([.037,.066,.048],.029,{...B,k:.03}).ball([0,.024,.050],[.024,.018,.020],{k:.028})
    .ball([0,.088,.0885],[.0115,.0105,.012],{k:.012}).ball([0,.105,.083],[.006,.016,.008],{k:.014}).ball([.084,.098,-.008],[.010,.022,.015],{...B,k:.008}).limb([0,.05,-.012],[0,-.085,-.016],.034,.040,{k:.02});
  const bare=new Clay(SKIN,.03); bare.parts=c.parts.slice();
  c.ball([0,.150,-.019],[.0925,.088,.0985],h).ball([0,.105,-.050],[.078,.075,.058],{...h,k:.02});
  if (style==='curls') for (let i=0;i<46;i++) { const y=1-i/45*1.5, r=Math.sqrt(Math.max(0,1-y*y)), a=i*2.4, z=Math.cos(a)*r, q=.019+.006*Math.sin(i*5.1); if (z>.34&&y<.24||z>.05&&y<-.1) continue; c.ball([Math.sin(a)*r*.090,.150+y*.083,z*.092-.016],[q,q*.9,q],{...h,k:.006}); }
  if (style==='page') { c.tube([[.055,.20,.020],[.090,.15,.016],[.096,.09,.004],[.084,.035,-.004]],[.022,.027,.027,.021],{...h,...B,k:.018}).ball([0,.055,-.060],[.082,.060,.040],{...h,k:.02}); for (let i=-3;i<4;i++) c.limb([i*.014,.212,.030],[i*.0190,.150-.005*Math.abs(i%2),.084-.0016*i*i],.015,.0085,{...h,k:.008}); }
  if (style==='queue') { for (const y of [.118,.086]) c.limb([.088,y,-.030],[.090,y,.014],.0165,.0155,{...h,...B,k:.005}); c.ball([0,.196,.034],[.066,.026,.044],{...h,rot:[.55,0,0],k:.02}).tube([[0,.10,-.098],[0,.05,-.118],[.006,-.05,-.112],[.0,-.10,-.10]],[.026,.022,.017,.007],{...h,k:.01}).ball([.026,.074,-.126],[.027,.016,.010],{ c:SECOND,k:.005,edge:.003,both:true,rot:[0,0,.35] }); }
  if (style==='cap') { c.ball([0,.176,-.024],[.099,.078,.100],{...w,k:.008}).ball([.050,.196,.046],[.044,.018,.024],{...h,...B,rot:[.6,0,-.35],k:.01}).ball([.084,.112,.022],[.015,.034,.018],{...h,...B}).ball([.086,.075,.014],[.012,.020,.014],{...h,...B,k:.006}); for (let i=0;i<22;i++) { const a=i/22*tau, s=Math.sin(a), q=Math.cos(a); c.ball([s*.101,.166+.026*q,q*.099-.020],[.016,.0155,.016],{...w,k:.006}); } for (let i=0;i<12;i++) { const a=i/12*tau, s=Math.sin(a), q=Math.cos(a); c.ball([s*.1,.185+.027*q,q*.094-.022],.0095,{ c:SECOND,k:.008,edge:.003 }); } }
  if (style==='braids') { c.ball([.040,.184,.040],[.050,.030,.042],{...h,...B,rot:[.55,0,-.42],k:.006}); for (let i=0;i<7;i++) c.ball([.094+.004*i-.0006*i*i,.088-.030*i,-.014+.008*i],[.0195-.0012*i,.0205,.0185-.001*i],{...h,...B,k:.004}); c.ball([.111,-.120,.032],[.020,.011,.010],{ c:SECOND,k:.004,edge:.003,both:true,rot:[0,0,.5] }).ball([.112,-.142,.034],[.011,.016,.010],{...h,...B,k:.005}); }
  if (style==='ringlets') { c.ball([0,.243,-.052],[.047,.041,.045],{...h,k:.01}).ball([0,.192,.036],[.068,.029,.044],{...h,rot:[.5,0,0],k:.02}); for (let j=0;j<3;j++) for (let i=0;i<6;i++) c.ball([.093+.004*Math.sin(i*2.6+j)-.008*j,.098-.021*i,.020-.030*j+.005*Math.cos(i*2.6)],[.0145,.0145,.0145],{...h,...B,k:.004}); for (let i=0;i<14;i++) { const a=i/14*tau; c.ball([Math.sin(a)*.046,.224,Math.cos(a)*.044-.050],.0095,{ c:SECOND,k:.006,edge:.003 }); } }
  if (fine>0) c.paint([.042,.064,.076],[.021,.016,.03],mix(SKIN,LIP,.30),{both:true,soft:.9}).paint([0,.086,.103],[.012,.010,.010],mix(SKIN,LIP,.16),{soft:.9});
  const bone=HEAD, L=[[hang(c.build({ cell,box:[-.145,style==='braids'?-.17:-.09,-.155,.145,.295,.125],shade:.75 }),HEAD),null]];
  const s=fine>1?12:fine?8:5, ey=.095, my=.0455, zm=front(bare,0,my);
  for (const q of [-1,1]) { const x=q*.0315, z=front(bare,x,ey);
    L.push([orb(x,ey,z-.0012,.0125,.0166,.0056,[0,q*.28,0],s),INK,{ bone:EYE,gloss:1 }]);
    if (fine) { L.push([orb(x+.0038,ey+.0062,z+.0034,.0040,.0043,.0018,undefined,6),[1,1,1],{ bone:EYE,gloss:1 }],[wire([-1,-.35,.35,1].map((u,i)=>[x+u*.0148,ey+[.0100,.0180,.0180,.0100][i],front(bare,x+u*.0148,ey+.014)+.0006]),.0016,4,8),[.0,.16,.0],{ bone:EYE }]);
      L.push([wire([-1,-.3,.4,1].map((u,i)=>[x+u*.0165,ey+(q>0?[.030,.0350,.0345,.0285]:[.0285,.0345,.0350,.030])[i],front(bare,x+u*.0165,ey+.032)+.0006]),fine>1?.0026:.0032,5,8),[0,.62,0],{bone}]); } }
  const m={ bone:MOUTH }; L.push([orb(0,my,zm-.0015,.0185,.0168,.0054,undefined,s+2),[.30,0,.30],m]);
  if (fine) { L.push([place(new THREE.TorusGeometry(1,.17,6,fine>1?22:12),0,my,zm+.0004,.0188,.0172,.010),mix(SKIN,LIP,.55),m],[orb(0,my-.0070,zm+.0018,.0102,.0062,.0034,undefined,8),mix(SKIN,LIP,.72),m],[orb(0,my+.0094,zm+.0016,.0108,.0036,.0030,undefined,8),[.93,.93,.93],m]); }
  return L;
}

/* ---------- lijf ---------- */
function body(kind,{ cell,fine }) {
  const girl=kind==='apron'||kind==='gown', c=new Clay(COAT,.03), B={ both:true }, sleeve=kind==='vest'?LINEN:COAT;
  // Schoenen met een hak, kousen en kniebroek.
  c.limb([.062,.036,-.012],[.072,.030,.074],.031,.027,{...B,c:SHOE,k:.008,edge:.004}).ball([.060,.018,-.026],[.020,.018,.018],{...B,c:SHOE,k:.006}).limb([.060,.33,.002],[.061,.20,-.010],.039,.040,{...B,c:LINEN,k:.012,edge:.004}).limb([.061,.20,-.010],[.062,.065,-.006],.040,.0265,{...B,c:LINEN,k:.02,edge:.010});
  if (!girl) c.limb([.052,.56,0],[.061,.345,.006],.066,.053,{...B,c:SECOND,k:.014,edge:.004}).ball([.061,.325,.004],[.050,.014,.050],{...B,c:SECOND,k:.006,edge:.003});
  // Romp en schouders.
  c.limb([0,.64,0],[0,.80,-.004],.083,.094,{k:.05}).limb([-.070,.878,-.008],[.070,.878,-.008],.049,.049,{k:.05}).limb([0,.88,-.01],[0,.945,-.012],.050,.040,{k:.03});
  if (kind==='coat') flare(c,[0,.68,-.004],[.375],.088,.158,{folds:.055,count:8,deep:.90,bow:1.2,k:.035});
  if (kind==='vest') flare(c,[0,.66,0],[.50],.088,.116,{folds:.03,count:7,deep:.92,k:.03});
  if (girl) { flare(c,[0,.690,-.004],[.085],.074,.205,{folds:.062,count:11,deep:.95,bow:.62,k:.03}); for (let i=0;i<30;i++) { const a=i/30*tau; c.ball([Math.sin(a)*.196,.098,Math.cos(a)*.187-.004],[.019,.013,.019],{ c:kind==='gown'?SECOND:COAT,k:.008,edge:.004 }); } }
  // Armen naar voren, handen om het zangblad.
  const S=[.112,.862,-.008], E=[.158,.706,.022], W=[.104,.716,.150];
  if (girl) { c.limb(S,E,.038,.041,{...B,c:sleeve,k:.02}).limb(E,[.143,.709,.066],.041,.037,{...B,c:sleeve,k:.012}); for (let i=0;i<9;i++) { const a=i/9*tau; c.ball([.138+.036*Math.cos(a),.706+.036*Math.sin(a),.074],[.015,.015,.014],{...B,c:LINEN,k:.010,edge:.007}); } c.limb([.143,.709,.066],W,.024,.0185,{...B,c:SKIN,k:.006,edge:.003}); }
  else { c.limb(S,E,.040,.038,{...B,c:sleeve,k:.02}).limb(E,[.118,.713,.118],.038,.034,{...B,c:sleeve,k:.014}); if (kind==='coat') c.limb([.131,.711,.088],[.117,.713,.122],.0445,.0455,{...B,c:SECOND,k:.005,edge:.003}); c.ball([.112,.714,.136],[.030,.030,.016],{...B,c:LINEN,k:.010,edge:.007}); }
  c.ball([.096,.722,.172],[.0185,.0225,.022],{...B,c:SKIN,k:.008,edge:.003}).limb([.084,.728,.180],[.070,.742,.190],.0078,.0066,{...B,c:SKIN,k:.005});
  // Kraag: een strik van kant, of een omslagdoek.
  if (girl) { c.tube([[-.098,.886,-.012],[-.060,.868,.056],[0,.800,.094],[.060,.868,.056],[.098,.886,-.012]],[.032,.030,.016,.030,.032],{ c:LINEN,k:.014,edge:.010 }).limb([-.085,.90,-.040],[.085,.90,-.040],.034,.034,{ c:LINEN,k:.02,edge:.010 }); c.ball([.026,.790,.096],[.026,.014,.011],{...B,c:SECOND,k:.005,edge:.003,rot:[0,0,.3]}); }
  else { c.tube([[0,.945,-.052],[.046,.944,-.012],[0,.940,.034],[-.046,.944,-.012],[0,.945,-.052]],[.019,.019,.019,.019],{ c:LINEN,k:.008,edge:.003 }); for (let i=0;i<4;i++) c.ball([(i%2-.5)*.012,.910-.026*i,.064+.009*i],[.028-.002*i,.018,.015],{ c:LINEN,k:.010,edge:.007 }); }
  const P=(at,r,color,soft=.10)=>c.paint(at,r,color,{soft});
  if (kind==='apron') for (const [y,w,h] of [[.52,.066,.13],[.40,.092,.13],[.29,.112,.12],[.235,.120,.085]]) P([0,y,.22],[w,h,.17],LINEN,.12); // schort
  if (kind==='coat') P([0,.62,.125],[.036,.27,.075],SECOND,.12); // vest onder de open jas
  // Rok en benen zijn glad en mogen grover; in de taille overlappen de twee helften.
  const low=cell*(girl?1.5:1.15), half=(cell,y0,y1)=>{ const g=c.build({ cell,box:[-.235,y0,-.23,.235,y1,.235],floor:0,shade:.85 }); c.bin=0; return g; }, L=[[half(cell,.60-cell*1.6,1.0),null],[half(low,-.005-low*.5,.60+low*1.6),null]];
  if (fine) { const dot=(x,y,z,r=.0068)=>L.push([orb(x,y,z,r,r,r*.5,undefined,6),[.95,.80,.22],{gloss:.9}]);
    if (kind==='coat') for (let i=0;i<6;i++) for (const s of [-1,1]) { const y=.80-.062*i, x=s*(.046+.004*i); dot(x,y,front(c,x,y)+.001); }
    if (kind==='vest') for (let i=0;i<5;i++) { const y=.79-.056*i; dot(0,y,front(c,0,y)+.001); }
    for (const s of [-1,1]) { L.push([place(new THREE.TorusGeometry(.014,.0032,4,10),s*.0705,.0570,.050,1.1,.85,1,[-1.15,0,0]),[.95,.80,.22],{gloss:.9}]); } }
  // Het zangblad; de merkkleur is hier de plek op het papier, de notenbalken tekent de shader.
  const sheet=new THREE.PlaneGeometry(.230,.172,fine?10:2,fine?4:1), Q=sheet.attributes.position, col=new Float32Array(Q.count*3);
  for (let i=0;i<Q.count;i++) { const u=Q.getX(i)/.230+.5, v=Q.getY(i)/.172+.5; col.set([u,v,0],i*3); Q.setZ(i,.018*Math.cos((u-.5)*tau*1.0)*(.4+.6*v)+.022*v*v); }
  sheet.computeVertexNormals(); sheet.setAttribute('color',new THREE.BufferAttribute(col,3)); L.push([sheet.rotateX(.30).translate(0,.768,.186),null,{gloss:2}]);
  return L;
}
export const KINDS=[['coat','curls'],['apron','cap'],['vest','page'],['gown','braids'],['coat','queue'],['gown','ringlets']];
const GIRLS=[1,3,5];
export const DETAIL=[{ cell:.0158,head:.0098,fine:2 },{ cell:.0205,head:.0130,fine:2 },{ cell:.0305,head:.0212,fine:1 },{ cell:.0385,head:.0290,fine:0 }];
// Hele hoofd omhoog naar de nek gebeurt in de shader, zodat kleine kinderen een naar verhouding groter hoofd krijgen.
export function child(kind,level) {
  const [dress,hair]=KINDS[kind], at=DETAIL[level];
  const g=join([...body(dress,at),...head(hair,{ cell:at.head,fine:at.fine })]); return coded(g);
}
// Van ver: een jas of rok, een hoofd met haar, een wit blad. Hooguit honderd vlakken.
export function speck(girl) {
  const rows=girl?[[.195,.08],[.150,.36],[.074,.66],[.125,.84],[.045,.96]]:[[.060,.02],[.060,.36],[.150,.37],[.090,.68],[.128,.84],[.045,.96]], cone=new THREE.LatheGeometry(rows.map(p=>new THREE.Vector2(...p)),5), L=[[cone,null]], P=cone.attributes.position, col=[];
  for (let i=0;i<P.count;i++) { const y=P.getY(i); col.push(...(y>.9||!girl&&y<.365?LINEN:COAT)); } cone.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  L.push([new THREE.PlaneGeometry(.24,.17).rotateX(.3).translate(0,.75,.19),[.5,.99,0],{gloss:2}],[orb(0,.100,.006,.084,.100,.090,undefined,6),SKIN,{bone:HEAD}],[orb(0,.158,-.026,.098,.088,.098,undefined,5),HAIR,{bone:HEAD}],[new THREE.CircleGeometry(.020,4).translate(0,.046,.090),[.3,0,.3],{bone:MOUTH}]);
  for (const s of [-1,1]) L.push([new THREE.CircleGeometry(.015,3).translate(s*.032,.098,.095),INK,{bone:EYE}]);
  return coded(join(L));
}
function coded(g) { const n=g.attributes.position.count, part=new Float32Array(n), from=g.attributes.skinIndex.array; for (let i=0;i<n;i++) part[i]=from[i*4]; g.setAttribute('part',new THREE.BufferAttribute(part,1)); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g; }

// Kleuren van het kind met nummer i: jas, tweede stof, haar, huid. Warme, geverfde stoffen uit die tijd.
const CLOTH=['#3a7f9e','#b5483f','#d99a2b','#5a8a42','#8a4f8c','#c9693e','#4463ad','#d8a79a','#2f8a7a','#a8446a','#86a3c8','#c9a552'], OTHER=['#e9c46a','#f1dcb0','#31466e','#d8c9a8','#6c3430','#e7a796','#5f6f4a','#f0d9c0'];
const LOCKS=['#5a3018','#c48a3c','#2c1a12','#8a4a22','#e0b566','#a8501f','#3f2416'], FLESH=['#f2b78f','#eaa57c','#f5c29c','#e29a70'];
export const looks=i=>{ const q=k=>{ const s=Math.sin(i*12.9898+k*78.233)*43758.5453; return s-Math.floor(s); };
  return { kind:[1,0,3,2,5,4][i%6], size:[.90,1.00,.76,1.04,.95,.70,1.08,.84][i%8]+.07*(q(1)-.5), coat:CLOTH[(i*5+Math.floor(q(2)*3))%12], other:OTHER[Math.floor(q(3)*8)], hair:LOCKS[(i*3+Math.floor(q(4)*2))%7], skin:FLESH[Math.floor(q(5)*4)], phase:q(6)*tau, seed:q(7) }; };
export const isGirl=kind=>GIRLS.includes(kind);

/* Eén stof voor alle kinderen. clock: { time, hop, gust }. Per kind: kleur van de jas (instanceColor), other, hair, skin en life = fase, hoofdmaat, toeval. */
export function kidSkin(clock) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.78,side:THREE.DoubleSide });
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,clock);
    sh.vertexShader=`attribute float aGloss, part; attribute vec3 other,hair,skin,life; uniform float time,hop,sing; varying float vGloss,vPart; varying vec3 vCoat,vOther,vHair,vSkin,vAt;\n`+sh.vertexShader
      .replace('#include <color_vertex>','vColor=vec3(1.); vColor*=color; vCoat=instanceColor; vOther=other; vHair=hair; vSkin=skin;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vGloss=aGloss; vPart=part; vAt=position; float ph=life.x, beat=time*3.1, tall;
        float open=sing*(.22+.78*pow(.5+.5*sin(beat*1.5+ph*.35+1.3*sin(beat*.5+ph)),.8));
        if (part>.5) {
          if (part>2.5) { transformed.y=.0455+(transformed.y-.0455)*mix(.22,1.28,open)-.004*open; transformed.x*=mix(1.18,.90,open); }
          else if (part>1.5) { float lid=smoothstep(.965,1.,sin(time*1.1+life.z*40.)); transformed.y=.094+(transformed.y-.094)*(1.-.86*lid); }
          else transformed.y-=.007*open*smoothstep(.075,.03,transformed.y)*smoothstep(.0,.05,transformed.z);
          float q=.085*sin(beat*.5+ph)+.10*(life.z-.5), n=.05*sin(beat+ph*.5)-.10*hop, a=cos(q), b=sin(q); transformed.xy=vec2(a*transformed.x-b*transformed.y,b*transformed.x+a*transformed.y);
          a=cos(n); b=sin(n); transformed.yz=vec2(a*transformed.y-b*transformed.z,b*transformed.y+a*transformed.z); transformed=transformed*life.y+vec3(0.,${NECK.toFixed(3)},-.012);
        } else { float s=max(0.,transformed.z-.05)*smoothstep(.62,.74,transformed.y); transformed.y+=s*.07*sin(beat+ph*.5); }
        tall=transformed.y; transformed.x+=.042*tall*tall*sin(beat*.5+ph); transformed.z+=.014*tall*tall*sin(beat+ph); transformed.y+=.006*tall*abs(sin(beat*.5+ph))+hop*.26*abs(sin(time*6.+ph));`);
    sh.fragmentShader='varying float vGloss,vPart; varying vec3 vCoat,vOther,vHair,vSkin,vAt;\n'+sh.fragmentShader
      .replace('#include <color_fragment>',`float shine=0.; if (vGloss>1.5) { // notenbalken en noten
          vec2 uv=vColor.rg; vec3 paper=vec3(.93,.84,.66), dye=vec3(.13,.07,.035); float w=fwidth(uv.y)*1.2, far=smoothstep(.018,.006,w), rowv=uv.y*4.4, s=fract(rowv), k=(s-.28)*9., on=step(0.,k+.3)*step(k,4.3)*step(.05,uv.x)*step(uv.x,.95)*step(rowv,4.);
          float line=on*(1.-smoothstep(.10,.10+w*40.,abs(fract(k+.5)-.5))), cellx=floor(uv.x*13.), r=fract(sin(cellx*12.9+floor(rowv)*78.2)*437.5), y=.30+.42*r; vec2 d=vec2((fract(uv.x*13.)-.5)*.8,(s-y)*2.1); float dotty=step(.06,uv.x)*step(uv.x,.94)*step(rowv,4.)*step(.16,r)*max(1.-smoothstep(.22,.30,length(d)),step(abs(d.x-.20),.045)*step(0.,d.y)*step(d.y,.75));
          diffuseColor.rgb=mix(paper,dye,mix(.16*on,max(line*.55,dotty),far)); }
        else { vec3 q=vColor; float l=min(q.r,min(q.g,q.b)); q-=l; float y=min(q.r,q.g), m=min(q.r,q.b), c=min(q.g,q.b); q-=vec3(y+m,y+c,m+c); q=max(q,0.);
          float lock=1.; if (q.g>.2&&vPart>.5) { float a=atan(vAt.x,vAt.z+.02); lock=.90+.17*sin(a*44.+5.*sin(vAt.y*38.+a*3.))*sin(a*17.+vAt.y*30.)+.08*sin(vAt.y*60.+a*9.); }
          diffuseColor.rgb=vCoat*q.r+vHair*q.g*lock+vSkin*q.b+vec3(.94,.89,.80)*l+vOther*y+(vPart>.5?vec3(.62,.13,.12):vec3(.10,.055,.04))*m+(vHair*lock+vSkin)*c; shine=vGloss; if (q.g>.2) shine=.25; }`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.22,shine);')
      .replace('#include <emissivemap_fragment>','if (vPart>.5&&vGloss<1.5) totalEmissiveRadiance+=diffuseColor.rgb*vec3(.10,.055,.035);'); };
  m.customProgramCacheKey=()=>'kinderkoor';
  return m;
}

/* ---------- Bach ----------
   Zes botten: romp, hoofd, bovenarm en onderarm rechts, bovenarm en onderarm links. Rechts is -x. */
export const JOINTS=[[0,1.0,0],[0,1.50,0],[-.205,1.405,0],[-.395,1.300,.130],[.205,1.405,0],[.410,1.270,.120]], PARENT=[-1,0,0,2,0,4];
const WRIST=[[-.440,1.520,.270],[.560,1.420,.290]];
const PLUM='#54202f', TRIM='#d9a441', LACE='#f1e7d2', FLESHY='#e3a079', WIG='#e9dfcc';
export function* bachShape() {
  const c=new Clay(PLUM,.05), o=(color,k=.012)=>({ c:color,k,edge:.006 });
  c.limb([.10,.48,.0],[.105,.10,-.01],.066,.045,{...o(LACE),both:true}).limb([.105,.05,-.02],[.125,.045,.13],.050,.042,{...o('#1d1416'),both:true}).limb([.095,.72,0],[.10,.46,.01],.095,.072,{...o('#2a1a22'),both:true});
  c.limb([0,1.03,.018],[0,1.30,.0],.158,.160,{k:.08}).limb([-.135,1.408,-.012],[.135,1.408,-.012],.074,.074,{k:.08}).ball([0,1.12,.06],[.15,.17,.13],{k:.06});
  flare(c,[0,1.10,-.005],[.43],.150,.285,{folds:.060,count:10,deep:.86,bow:1.05,k:.05});
  c.slab([0,.66,-.30],[.030,.60,.26],.008,{cut:true,k:.030}); // split in het achterpand
  c.limb([0,1.48,-.01],[0,1.58,0],.056,.056,{...o(LACE),bone:0});
  for (const [s,a,b] of [[-1,2,3],[1,4,5]]) { const S=JOINTS[a], E=JOINTS[b], W=WRIST[s<0?0:1], at=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
    c.limb(S,E,.070,.061,{bone:a,k:.045}).limb(E,at(E,W,.60),.060,.055,{bone:b,k:.03}); cuff(c,at(E,W,.34),at(E,W,.80),.070,.086,{bone:b,k:.008}); cuff(c,at(E,W,.765),at(E,W,.825),.090,.091,{...o(TRIM,.003),bone:b}); cuff(c,at(E,W,.78),at(E,W,1.0),.030,.058,{...o(LACE,.010),bone:b},.010); }
  const coat=yield* c.sculpt({ cell:.0255,box:[-.68,-.01,-.34,.72,1.66,.44],floor:0,shade:.9 }); yield;
  // De pruik: rijen rollen, van de kruin tot over de schouders.
  const w=new Clay(WIG,.03); w.ball([0,1.655,-.010],[.104,.100,.118]).ball([0,1.56,-.030],[.124,.140,.112],{k:.05}).ball([0,1.455,-.056],[.146,.098,.104],{k:.05});
  for (let j=0;j<6;j++) { const y=1.668-.052*j, R=.103+.0095*j, n=j<2?8:9; for (let i=0;i<n;i++) { const a=Math.PI+(i-(n-1)/2)*(j<2?.52:.47)+(j%2?.12:-.06), b=a+.20, a0=a-.20, z=-.012-.006*j; w.limb([Math.sin(a0)*R,y+.004,Math.cos(a0)*R*(j>3?.85:1.02)+z],[Math.sin(b)*R,y-.006,Math.cos(b)*R*(j>3?.85:1.02)+z],.0275,.0275,{k:.013}); } }
  for (let i=0;i<4;i++) { const x=-.084+.056*i, z=-.150+.9*x*x; for (let j=0;j<4;j++) w.ball([x*(1+.03*j)+.004*(j%2),1.385-.034*j,z+.004*j],[.0320-.0028*j,.0235,.0300-.0026*j],{k:.010}); } // pijpenkrullen op de rug
  for (const s of [-1,1]) w.tube([[s*.048,1.712,.034],[s*.092,1.672,.046],[s*.114,1.60,.040],[s*.118,1.51,.034],[s*.108,1.43,.046]],[.027,.031,.031,.029,.020],{k:.014});
    const wig=yield* w.sculpt({ cell:.0108,box:[-.19,1.25,-.225,.19,1.79,.125],shade:1 }); yield;
  const f=new Clay(FLESHY,.014); f.ball([0,1.625,.018],[.078,.100,.090],{bone:1}).ball([0,1.60,.108],[.015,.018,.018],{bone:1});
  for (const [s,bone] of [[-1,3],[1,5]]) { const E=JOINTS[bone], W=WRIST[s<0?0:1], d=new THREE.Vector3(...W).sub(new THREE.Vector3(...E)).normalize(), side=new THREE.Vector3(-s,0,0).addScaledVector(d,d.x*s).normalize(), n=side.clone().cross(d), p=(a,b,e)=>[0,1,2].map(i=>W[i]+d.getComponent(i)*a+side.getComponent(i)*b+n.getComponent(i)*e);
    f.limb(p(-.02,0,0),p(.05,0,0),.026,.036,{bone}).ball(p(.060,0,0),.037,{bone}); for (let i=0;i<4;i++) { const b=-.030+.020*i; s<0?f.tube([p(.080,b,0),p(.112,b,.020),p(.100,b,.045)],[.0125,.0115,.010],{bone,k:.005}):f.tube([p(.080,b,0),p(.118,b*1.25,.006-.004*i),p(.148,b*1.45,.020-.006*i)],[.0125,.0112,.0088],{bone,k:.005}); } f.tube([p(.030,.032,.006),p(.066,.056,.022),p(.096,s<0?.030:.068,.036)],[.0135,.0125,.010],{bone,k:.007}); }
  const flesh=yield* f.sculpt({ cell:.0125,box:[-.62,1.38,-.10,.78,1.76,.48],shade:.7 });
  const L=[[coat,null],[flesh,null],[hang(wig,1),null,{gloss:.1}]], gold=(x,y,z,r,bone=0)=>L.push([orb(x,y,z,r,r,r*.6,undefined,10),TRIM,{gloss:1,bone}]);
  for (const s of [-1,1]) { gold(s*.062,1.045,-.166,.0155); gold(s*.082,.90,-.196,.0125); gold(s*.10,.76,-.218,.0125); }
  { const W=new THREE.Vector3(...WRIST[0]), E=new THREE.Vector3(...JOINTS[3]), d=W.clone().sub(E).normalize(), a=W.clone().addScaledVector(d,.085).add(new THREE.Vector3(.02,0,.03)), t=new THREE.Vector3(.20,.86,.26).normalize(), stick=new THREE.CylinderGeometry(.0032,.0072,.46,8).translate(0,.16,0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),t)).translate(a.x,a.y,a.z); L.push([stick,'#fff3d6',{bone:3,gloss:.4}],[orb(a.x-t.x*.07,a.y-t.y*.07,a.z-t.z*.07,.014,.018,.014,undefined,10),'#7a4424',{bone:3,gloss:.6}]); }
  const g=join(L), P=g.attributes.position, I=g.attributes.skinIndex, Q=g.attributes.skinWeight; for (const k of ['skinIndex','skinWeight']) g.attributes[k].needsUpdate=true;
  // De pruik en losse delen hangen aan één bot; join heeft dat al gezet.
  return g;
}
export function bachFigure(shape,material) {
  const bones=JOINTS.map(()=>new THREE.Bone()); JOINTS.forEach((p,i)=>{ const q=PARENT[i]; bones[i].position.set(...p); if (q>=0) { bones[i].position.sub(new THREE.Vector3(...JOINTS[q])); bones[q].add(bones[i]); } });
  const m=new THREE.SkinnedMesh(shape,material); m.add(bones[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones)); m.frustumCulled=false;
  /* De slag: t in tellen, big = hoe groot hij slaat, wait = stok in de lucht, klaar om te beginnen. */
  m.userData.conduct=(t,big,wait)=>{
    const a=t*Math.PI, down=Math.sin(a), side=Math.sin(a*.5), k=big*(1-wait); m.position.y=.012*Math.abs(down)*k; bones[0].rotation.set(.03+.03*down*k,.07*side*k,.022*side*k); bones[1].rotation.set(.06*down*k-.04*wait,.16*side*k,.05*side*k);
    bones[2].rotation.set(-.10-.20*wait+.26*down*k,.10*side*k,.10-.18*wait+.14*side*k); bones[3].rotation.set(-.06-.20*wait+.34*Math.sin(a+.5)*k,.22*side*k,.16*side*k);
    bones[4].rotation.set(.04-.06*wait+.22*Math.sin(a+.25)*k,.0,-.05+.12*wait+.12*Math.sin(a*.5+.6)*k); bones[5].rotation.set(.05+.28*Math.sin(a+.9)*k,-.15*side*k,.10*Math.sin(a*.5+1)*k);
  };
  return m;
}
