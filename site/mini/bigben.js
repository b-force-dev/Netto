// De grote klok in de klokkenzolder, met Londen in het avondlicht. Hoe hoger de gok, hoe vaker de hamer slaat:
// de slagplek slijt blank en deukt in, stof valt van de balk, de klok begint te zwaaien en bij elke slag komt er één duif bij,
// tot de hele zolder vol duiven zit en ze langs de muren omhoog klimmen. De klok en de hamer blijven altijd vrij.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { dove } from './pisa.js';
import { belfry, flock, roost } from './belfry.js';
import { tau } from './kit.js';

const W=4.35, H=7.1, BACK=-3.1, T=.5;            // halve breedte, hoogte, plek en dikte van de achterwand
const HANG=6.0, FOOT=-3.6, BIG=1.12;             // ophangpunt, vloer, maat van de klok
const SIDE=.42;                                  // hoek waaronder de hamer slaat, iets naar de kijker
const HIT=.42;                                   // hoogte van de slagplek boven de rand
const DROP=5.25;                                 // van ophangpunt tot de rand van de klok

/* ---------- Londen ---------- */
// Lucht, Theems en silhouetten in drie lagen nevel. Eén keer getekend.
function city() {
  const c=document.createElement('canvas'), w=c.width=1024, h=c.height=768, x=c.getContext('2d'), hor=470;
  const sky=x.createLinearGradient(0,0,0,hor);
  for (const [k,q] of [[0,'#4a5fa6'],[.35,'#9a86b5'],[.62,'#f0a083'],[.85,'#ffc477'],[1,'#ffe0a0']]) sky.addColorStop(k,q);
  x.fillStyle=sky; x.fillRect(0,0,w,h);
  const sun=x.createRadialGradient(690,430,10,690,430,330); sun.addColorStop(0,'rgba(255,248,214,.95)'); sun.addColorStop(.12,'rgba(255,226,150,.7)'); sun.addColorStop(1,'rgba(255,190,110,0)');
  x.fillStyle=sun; x.fillRect(0,0,w,h);
  x.fillStyle='rgba(255,214,176,.5)';
  for (const [a,b,l] of [[90,120,210],[180,136,150],[560,86,240],[700,100,150],[330,214,190],[800,236,170],[60,276,150]]) { x.beginPath(); x.ellipse(a+l/2,b,l/2,7,0,0,tau); x.fill(); }
  const row=(color,base,low,high,seed,step)=>{ x.fillStyle=color; for (let i=0,p=-10; p<w; i++) { const b=step*(.6+rnd(i+seed)), t=low+(high-low)*rnd(i*3.1+seed)**2; x.fillRect(p,base-t,b+1,t+4); if (rnd(i+seed*7)>.7) x.fillRect(p+b*.4,base-t-9,3,10); p+=b; } };
  row('#d99a86',hor,14,58,3,26);
  // St Paul's in de verte.
  x.fillStyle='#c07f7c'; x.fillRect(150,hor-52,112,52); x.fillRect(182,hor-82,48,32); x.beginPath(); x.ellipse(206,hor-82,25,34,0,Math.PI,tau); x.fill(); x.fillRect(202,hor-132,8,20); x.fillRect(205,hor-144,2,14);
  x.fillRect(150,hor-84,14,34); x.fillRect(248,hor-84,14,34); x.beginPath(); x.moveTo(148,hor-83); x.lineTo(157,hor-102); x.lineTo(166,hor-83); x.moveTo(246,hor-83); x.lineTo(255,hor-102); x.lineTo(264,hor-83); x.fill();
  // The Shard.
  x.beginPath(); x.moveTo(852,hor); x.lineTo(880,hor-232); x.lineTo(886,hor-226); x.lineTo(915,hor); x.fill();
  row('#a86a78',hor+4,10,46,11,34);
  // Het reuzenrad aan de overkant.
  const [ex,ey,er]=[118,hor-112,104]; x.strokeStyle='#7a4a68'; x.lineWidth=5; x.beginPath(); x.arc(ex,ey,er,0,tau); x.stroke(); x.lineWidth=1.2;
  for (let i=0; i<26; i++) { const a=i*tau/26; x.beginPath(); x.moveTo(ex,ey); x.lineTo(ex+Math.cos(a)*er,ey+Math.sin(a)*er); x.stroke(); x.fillStyle='#7a4a68'; x.beginPath(); x.ellipse(ex+Math.cos(a)*(er+5),ey+Math.sin(a)*(er+5),5,4,a,0,tau); x.fill(); }
  x.lineWidth=6; x.beginPath(); x.moveTo(ex-46,hor+6); x.lineTo(ex,ey); x.lineTo(ex+46,hor+6); x.stroke();
  // Water met de zon erop en een brug.
  const water=x.createLinearGradient(0,hor,0,h); water.addColorStop(0,'#f2b283'); water.addColorStop(.3,'#b97c86'); water.addColorStop(1,'#54457c'); x.fillStyle=water; x.fillRect(0,hor+3,w,h-hor);
  for (let i=0; i<150; i++) { const y=hor+8+(h-hor)*rnd(i)**1.4, k=(y-hor)/(h-hor), near=rnd(i+400)<.5, px=near?690+(rnd(i+90)-.5)*(50+170*k):rnd(i+90)*w; x.fillStyle=near?`rgba(255,236,178,${.75-.4*k})`:`rgba(255,196,160,${.3-.15*k})`; x.fillRect(px-18-20*k,y,36+46*k,1.6+2.6*k); }
  const by=hor+62; x.fillStyle='#5f3f63'; x.fillRect(0,by-16,w,14);
  for (let i=0; i<9; i++) { const a=i*128-30; x.fillRect(a-9,by-8,18,40); x.beginPath(); x.moveTo(a,by+16); x.quadraticCurveTo(a+64,by-26,a+128,by+16); x.lineTo(a+128,by-6); x.lineTo(a,by-6); x.fill(); }
  // Donkere daken dichtbij, met een paar warme ramen.
  row('#46325c',h+4,70,150,29,62); x.fillStyle='#ffcf7a'; for (let i=0; i<70; i++) if (rnd(i+5)>.35) x.fillRect(rnd(i+31)*w,h-14-70*rnd(i+77),4,6);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t;
}

/* ---------- zolder ---------- */
const noise3=`float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
// Zandsteen in blokken, met voegen en wat verwering.
function stone() {
  const m=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.92});
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vP;varying vec3 vN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vN=normal;');
    sh.fragmentShader='varying vec3 vP;varying vec3 vN;\n'+noise3+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 q=abs(vN.y)>.7?vP.xz:abs(vN.x)>.7?vP.zy:vP.xy; vec2 s=vec2(1.24,.56); float row=floor(q.y/s.y); vec2 b=vec2(q.x/s.x+.5*mod(row,2.),q.y/s.y); vec2 f=fract(b);
      float e=min(min(f.x,1.-f.x)*s.x,min(f.y,1.-f.y)*s.y), joint=1.-smoothstep(.012,.03,e), tone=h3(vec3(floor(b),3.));
      vec3 col=mix(vec3(.40,.315,.27),vec3(.56,.455,.36),.45*tone+.55*ns(vP*1.7)); col*=.86+.22*ns(vP*11.); col*=1.-.42*joint;
      diffuseColor.rgb=col*(1.-.25*smoothstep(1.4,0.,vP.y));`);
  };
  m.customProgramCacheKey=()=>'zandsteen';
  return m;
}
// Spitsboog: twee cirkelbogen die elkaar bovenaan raken.
function gothic(path,x,half,sill,spring) {
  const r=half*2.1, top=Math.sqrt(r*r-(r-half)**2), N=14, a1=Math.acos((r-half)/r);
  path.moveTo(x-half,sill); path.lineTo(x-half,spring);
  for (let i=1; i<=N; i++) { const a=a1*i/N; path.lineTo(x-half+r-r*Math.cos(a),spring+r*Math.sin(a)); }
  for (let i=N-1; i>=0; i--) { const a=a1*i/N; path.lineTo(x+half-r+r*Math.cos(a),spring+r*Math.sin(a)); }
  path.lineTo(x+half,sill); path.lineTo(x-half,sill);
  return spring+top;
}
const ARCHES=[-5.5,-2.75,0,2.75,5.5].map(x=>[x,1.12]), WIDE=7.4, TALL=12.5, SILL=1.05, SPRING=3.72;
function wall() {
  const s=new THREE.Shape(); s.moveTo(-WIDE,0); s.lineTo(WIDE,0); s.lineTo(WIDE,TALL); s.lineTo(-WIDE,TALL); s.lineTo(-WIDE,0);
  for (const [x,half] of ARCHES) { const p=new THREE.Path(); gothic(p,x,half,SILL,SPRING); s.holes.push(p); }
  return new THREE.ExtrudeGeometry(s,{depth:T,bevelEnabled:false}).translate(0,0,BACK-T);
}
const trim=()=>bake((g,{ mesh,box })=>{
  const light='#c9ad8c', rim='#a98a6c';
  for (const [x,half] of ARCHES) {
    const outer=new THREE.Shape(), inner=new THREE.Path(); gothic(outer,x,half+.17,SILL-.02,SPRING); gothic(inner,x,half-.02,SILL+.02,SPRING); outer.holes.push(inner);
    mesh(g,new THREE.ExtrudeGeometry(outer,{depth:.13,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2}).translate(0,0,BACK),light);
    box(g,light,x,SILL-.09,BACK+.13,half*2+.6,.2,.6,.05);
  }
  box(g,light,0,H+.06,BACK+.1,2*WIDE,.22,.4,.05);
  box(g,rim,0,H-.42,BACK+.05,2*WIDE,.14,.2,.04);
});
// Geklonken ijzeren stoel waar de klok in hangt.
const frame=()=>bake((g,{ box,ball,disc })=>{
  const iron='#2f5a5c', edge='#3f7472', rivet='#6b9a92';
  const post=x=>{ box(g,iron,x,3.02,.2,.34,6.04,.5,.03); for (const z of [-.09,.49]) box(g,edge,x,3.02,z,.6,6.04,.09,.02); box(g,edge,x,.12,.2,.95,.24,.95,.04);
    for (let i=0; i<15; i++) for (const s of [-1,1]) ball(g,rivet,x+s*.22,.5+i*.37,.545,.035,.035,.025); };
  post(-W+.15); post(W-.15);
  box(g,iron,0,6.4,.2,2*W+.2,.62,.34,.03); for (const y of [6.07,6.73]) box(g,edge,0,y,.2,2*W+.5,.1,.78,.03);
  for (let i=0; i<21; i++) for (const y of [6.21,6.59]) ball(g,rivet,-W+.35+i*(2*W-.7)/20,y,.385,.035,.035,.025);
  for (const s of [-1,1]) { const b=box(g,edge,s*(W-.72),5.5,.2,1.5,.17,.3,.03); b.rotation.z=s*-.78; }
  for (const x of [-.42,.42]) disc(g,rivet,x*BIG,6.85,.2,.16,.16,.16,6);
});

/* ---------- klok ---------- */
const OUT=[[2.12,0],[2.12,.1],[2.07,.26],[1.98,.44],[1.86,.66],[1.72,.95],[1.6,1.28],[1.49,1.7],[1.41,2.15],[1.36,2.6],[1.32,2.92],[1.26,3.12],[1.14,3.28],[.94,3.4],[.62,3.47],[.0,3.5]];
const outer=y=>{ let i=1; while (i<OUT.length-1&&OUT[i][1]<y) i++; const [a,b]=[OUT[i-1],OUT[i]]; return a[0]+(b[0]-a[0])*Math.min(1,Math.max(0,(y-a[1])/(b[1]-a[1]))); };
function bellShape() {
  const curve=new THREE.SplineCurve(OUT.slice(1).map(p=>new THREE.Vector2(...p))).getPoints(90);
  const skin=new THREE.LatheGeometry([new THREE.Vector2(1.98,.0),new THREE.Vector2(2.09,.0),...curve],160);
  const inner=new THREE.LatheGeometry([[0,3.2],[.9,3.1],[1.15,2.7],[1.3,1.9],[1.5,1.1],[1.75,.5],[1.98,.0]].map(p=>new THREE.Vector2(...p)),64);
  const ornament=bake((g,{ mesh,ring,disc,box,rod,ball,group,curve:wire })=>{
    const metal='#b7a184', bright='#cbb18a';
    for (const [y,t] of [[.72,.03],[.84,.02],[2.42,.022],[2.96,.035],[2.52,.016]]) { const m=mesh(g,new THREE.TorusGeometry(outer(y)+.004,t,8,128).rotateX(Math.PI/2),metal); m.position.y=y; }
    // Gotisch maaswerk rond de schouder.
    for (let i=0; i<44; i++) { const a=i*tau/44, q=group(g,Math.sin(a)*(outer(2.7)+.0),2.55,Math.cos(a)*(outer(2.7)+.0)); q.rotation.y=a; wire(q,bright,[[-.09,0,.015],[-.09,.18,.01],[0,.34,-.005],[.09,.18,.01],[.09,0,.015]],.016); }
    // Het valhek van Westminster op een schild.
    const r=outer(1.62)+.02, crest=group(g,-Math.sin(.18)*r,1.6,Math.cos(.18)*r); crest.rotation.set(-.24,-.18,0,'YXZ');
    wire(crest,bright,[[-.36,.38,-.03],[0,.4,.02],[.36,.38,-.03],[.36,-.02,-.02],[.2,-.32,.0],[0,-.46,.02],[-.2,-.32,.0],[-.36,-.02,-.02]],.026,true);
    for (const x of [-.18,0,.18]) rod(crest,bright,[x,.26,.02],[x,x?-.2:-.3,.03],.02); for (const y of [.18,.03,-.12]) rod(crest,bright,[-.25,y,.0],[.25,y,.0],.018);
    // De zware kop met bouten waar de klok aan hangt.
    disc(g,metal,0,3.62,0,.62,.3,.5,40); disc(g,metal,0,3.86,0,.72,.22,.66,40); for (const x of [-.42,.42]) { disc(g,'#5b5a55',x,4.02,0,.14,.16,.14,6); disc(g,'#5b5a55',x,4.4,0,.075,1.1,.075,14); }
  });
  skin.computeVertexNormals();
  // De binnenkant zelf omgekeerd: dan kan hij dezelfde shader gebruiken als de buitenkant.
  const turn=inner.index.array; for (let i=0; i<turn.length; i+=3) [turn[i],turn[i+1]]=[turn[i+1],turn[i]]; const N=inner.attributes.normal.array; for (let i=0; i<N.length; i++) N[i]=-N[i];
  return { skin, inner, ornament };
}
/* Donker brons met regenstrepen. De slagplek slijt blank en deukt in; spot = midden, wear = straal, dent = diepte. */
function bronze(u) {
  const m=matte({roughness:.5,metalness:.28}), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base(sh); Object.assign(sh.uniforms,u);
    const pit='float pit(vec3 p){vec3 d=(p-spot)/vec3(dentw,dentw*1.35,dentw);return exp(-dot(d,d));}\n';
    sh.vertexShader='uniform vec3 spot;uniform float dent,dentw;varying vec3 vP;varying vec3 vN;\n'+pit+sh.vertexShader
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        { float f=dent*pit(position); vec3 g=-2.*f*(position-spot)/(dentw*dentw); g-=objectNormal*dot(g,objectNormal); objectNormal=normalize(objectNormal+g); }`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vN=normal;transformed-=normalize(vec3(spot.x,.0,spot.z))*dent*pit(position);');
    sh.fragmentShader='uniform vec3 spot;uniform float wear,glow,skin;varying vec3 vP;varying vec3 vN;\n'+noise3+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float a=ns(vP*1.4+4.), b=ns(vP*6.), streak=ns(vec3(atan(vP.z,vP.x)*13.,vP.y*.7,2.));
        vec3 dark=mix(vec3(.105,.075,.05),vec3(.235,.155,.085),a*.6+b*.4), green=vec3(.17,.27,.215);
        float patina=smoothstep(.46,.86,streak*.62+a*.38)*.62; vec3 metal=mix(dark,green,patina)*(.85+.3*ns(vP*22.));
        float lift=max(diffuseColor.r-.3,0.)*1.1; metal=mix(metal,metal*1.7+vec3(.05,.035,.015),clamp(lift*2.,0.,1.));
        vec3 off=vP-spot; float d=length(off*vec3(1.,.8,1.))+.16*wear*(ns(vP*7.)-.5)+.05*wear*(ns(vP*24.)-.5), worn=wear>.001?1.-smoothstep(wear*.62,wear,d):0.;
        metal=mix(metal,vec3(.86,.56,.2)*(.85+.25*ns(vec3(vP.x*30.,vP.y*5.,vP.z*30.))),worn);
        diffuseColor.rgb=mix(vec3(.02,.012,.01),metal,skin); worn*=skin;`)
      .replace('float roughnessFactor = mix(roughness, .24, vGloss);','float roughnessFactor=mix(.5,.3,worn);')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        vec3 E=normalize(vViewPosition); float edge=pow(1.-clamp(dot(normal,E),0.,1.),3.);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.42)*edge*1.1+worn*vec3(.20,.10,.02)+glow*worn*worn*vec3(1.1,.22,.02);`);
  };
  m.customProgramCacheKey=()=>'bigben';
  return m;
}
// Hamer: het draaipunt ligt boven, de kop slaat naar -x.
const ARM=3.0;
const hammer=()=>bake((g,{ box,disc,ball,rod })=>{
  const steel='#5b6377', dark='#2c3140', brass='#c99a4c';
  box(g,dark,0,-ARM/2+.1,0,.2,ARM-.1,.17,.05);
  const pin=disc(g,brass,0,0,0,.2,.5,.2,24); pin.rotation.x=Math.PI/2; shine(pin,.8);
  const head=disc(g,steel,.05,-ARM,0,.4,.78,.4,36); head.rotation.z=Math.PI/2; shine(head,.6);
  for (const x of [-.29,.37]) { const r=disc(g,dark,x,-ARM,0,.43,.09,.43,36); r.rotation.z=Math.PI/2; shine(r,.4); }
  const face=disc(g,'#8f98ab',-.4,-ARM,0,.3,.14,.36,32); face.rotation.z=Math.PI/2; shine(face,.9);
  box(g,brass,.05,-ARM+.43,0,.34,.16,.3,.04);
});
const AIR=70;                                    // zoveel duiven vliegen er hoogstens
const FACE=.47;                                  // van het hart van de steel tot het slagvlak

let shapes;
export function bigben(root,kit) {
  shapes ??= { city:city(), wall:wall(), trim:trim(), frame:frame(), bell:bellShape(), hammer:hammer(), dove:dove(), tower:belfry({ WIDE,TALL,BACK,T }) };
  const { group,mesh,batch }=kit;
  mood(root,{sky:.8,key:3.1,rim:2.6,skyColor:'#b9b4ea',groundColor:'#7a5668',keyColor:'#ffd9a6',rimColor:'#ffb070',from:[-6,7,8]});
  const all=group(root,0,FOOT,0), sand=stone(), paint=matte();
  mesh(all,new THREE.PlaneGeometry(15.6,11.7),new THREE.MeshBasicMaterial({map:shapes.city}),0,4.03,BACK-T-.6);
  mesh(all,shapes.wall,sand); mesh(all,shapes.trim,paint);
  mesh(all,shapes.tower.stone,sand); mesh(all,shapes.tower.wood,paint); shapes.tower.beams(all);
  mesh(all,shapes.frame,paint);
  blot(all,2.9,1.7,'#1c0f26',.62,.02).position.set(0,.02,.3);
  for (const s of [-1,1]) blot(all,.9,.8,'#1c0f26',.55,.021).position.set(s*(W-.15),.021,.25);
  blot(all,WIDE,.8,'#1c0f26',.5,.015).position.set(0,.015,BACK+.15);

  const dir=new THREE.Vector3(Math.cos(SIDE),0,Math.sin(SIDE)), reach=outer(HIT);
  const u={skin:{value:1},spot:{value:new THREE.Vector3(dir.x*reach,HIT,dir.z*reach)},wear:{value:0},dent:{value:0},dentw:{value:.5},glow:{value:0}};
  const bell=group(all,0,HANG,.2), metal=bronze(u), body=group(bell,0,-DROP,0); body.scale.setScalar(BIG);
  mesh(body,shapes.bell.skin,metal); mesh(body,shapes.bell.ornament,metal);
  mesh(body,shapes.bell.inner,bronze({...u,skin:{value:0}}));
  // De hamer hangt aan een arm van de stoel, in het vlak van de slag.
  const side=group(all,0,0,.2); side.rotation.y=-SIDE;
  const PX=reach*BIG+FACE+.12, PY=HANG-DROP+HIT*BIG+ARM;
  mesh(side,bake((g,{ box })=>{ for (const z of [-.3,.3]) { box(g,'#3f7472',PX+.14,PY+.02,z,.34,.42,.12,.03); box(g,'#2f5a5c',PX+.14,(PY+6.1)/2,z,.24,6.1-PY,.12,.03); } }),matte({roughness:.74}));
  const swing=group(side,PX,PY,0), steel=matte({roughness:.55}); mesh(swing,shapes.hammer,steel);
  const sit=batch(all,shapes.dove,paint,5);
  // Wat je zonder gok nog niet ziet: de waas van de hamer, de vliegende en zittende duiven en het stof.
  let mist, ghosts=[], birds, sitters, dust;
  function* crowd() {
    mist=matte({roughness:.55,transparent:true,opacity:.16,depthWrite:false}); ghosts=[1,2,3].map(()=>{ const g=group(side,PX,PY,0); mesh(g,shapes.hammer,mist); return g; });
    yield; birds=flock(all,AIR); yield; sitters=roost(all,{ WIDE,BACK,SILL:SILL+.01,ledge:H+.17,frame:6.78,
      // Vrij van de klok, de poten van de stoel, de hamer, het luik en het touw. h = hoe hoog de duiven staan.
      keep:(x,z,h)=>{ const y=(h-HANG+DROP+.25)/BIG, r=Math.hypot(x,z-.2); return r>(h<.05?2.45:y>3.7?0:outer(Math.max(0,y))*BIG+.42)&&(h>6||Math.abs(Math.abs(x)-W+.15)>.62||Math.abs(z-.2)>.62)&&(h>3.2||Math.hypot(x-dir.x*3.15,z-.2-dir.z*3.15)>.95)&&(h>.3||Math.hypot(x+3.1,z-2.3)>1&&Math.hypot(x-5.5,z+.9)>.95); } });
    yield; dust=batch(all,new THREE.IcosahedronGeometry(.035,0),'#e8cfa4',260);
  }
  const perch=[[-3.35,SILL+.01],[-2.7,SILL+.01],[3.2,SILL+.01],[.75,6.78],[-1.7,6.78]];

  let want=0, wild=0, beat=0, since=9;
  return {
    width:10.9,height:8.6,dir:[1.1,1.15,10],look:[-.12,-.05,0],halo:'#ffb77a',later:[[Infinity,crowd]],
    set(n) { want=n?Math.log10(n)+.35:0; if (!n) since=9; },
    update(t,dt) {
      wild+=(want-wild)*glide(dt,4);
      // Alles loopt vloeiend op met de gok, nergens een grens.
      const on=smooth(0,.3,wild), rate=on*.13*10**(wild*.36)/(1+.0165*10**(wild*.36)), force=smooth(.4,6.2,wild);
      beat+=rate*dt; if (beat>=1) { beat%=1; since=0; } since+=dt;
      const period=rate>.01?1/rate:99, left=(1-beat)*period, gone=beat*period, out=Math.min(period*.5,.5), back=Math.min(period*.42,.26);
      // De klok zwaait steeds verder en trilt na elke slag.
      const sway=(.004+.2*force*force)*on, a=dt?Math.sin(t*(1.7+.9*force))*sway:-sway*.6, ring=dt?Math.exp(-since*7)*(.004+.012*force)*Math.sin(since*46):0;
      bell.rotation.z=a+ring; bell.rotation.x=.35*sway*Math.sin(t*1.3+1);
      u.wear.value=on*(.1+.2*wild+.015*wild*wild); u.dent.value=on*.62*smooth(1.2,6.6,wild)**1.5; u.dentw.value=.34+.42*force; u.glow.value=smooth(3.5,7.5,wild);
      // Waar zit de slagplek nu? Daar stopt de hamer, zodat hij nooit door het brons gaat.
      const x=(reach-u.dent.value)*BIG+Math.sin(bell.rotation.z)*(DROP-HIT*BIG)*dir.x, touch=Math.asin(Math.max(-.6,Math.min(.6,(x+FACE-PX)/ARM)));
      const wide=.3+.1*force;
      let open=wide;
      if (rate>.01&&dt) { if (left<back) open=wide*(1-(1-left/back)**2); else if (gone<out) open=wide*(1-(1-gone/out)**2); }
      swing.rotation.z=touch+open;
      const blur=smooth(2.2,5.2,wild); if (mist) mist.opacity=.2*blur;
      ghosts.forEach((g,i)=>{ g.visible=blur>.02; g.rotation.z=touch+wide*((i+.5)/3+.12*Math.sin(t*31+i*2)); });
      // Elke slag jaagt één duif op, op de gok af tot een paar honderd. De duiven die nog zitten, zijn die van het lege beeld.
      // Precies één duif per slag zolang er plek is; daarna stijgen ze, steeds iets hoger.
      const up=want?10**Math.max(0,wild-.35):0, count=want&&wild>.2?Math.max(1,Math.round(up)):0;
      sit.update(count?0:5,(o,i)=>{ const [px,py]=perch[i]; o.position.set(px,py,py>5?.25:BACK+.24); o.scale.setScalar(.62); o.rotation.y=.5*Math.sin(i*2.7+1)+.35*Math.sin(t*.6+i*1.9); return ['#ffffff','#e6e9ff','#ffeede'][i%3]; });
      if (!dust) return;
      const flying=Math.min(AIR,Math.ceil(count/4)), full=AIR+sitters.places, sea=up>full?6.4*(1-(full/up)**.39):0; birds(flying,t); sitters(count-flying,sea);
      // Stof en gruis dat bij elke dreun van de balk komt.
      dust.update(Math.round(250*smooth(.6,6.4,wild)),(o,i)=>{ const q=(t*(.22+.14*rnd(i+2))+rnd(i))%1, z=.2+1.1*(rnd(i+40)-.4); o.position.set((rnd(i+7)-.5)*2*(W-.75)+.12*Math.sin(t+i),5.95*(1-q*q)+.03,z<.2&&Math.abs(o.position.x)<9?z-1.2:z+1.0); o.scale.setScalar((.5+1.1*rnd(i+11))*Math.min(1,8*q)); o.rotation.set(i,t*2+i,0); });
      const quake=.03*force*force; all.position.set(quake*Math.sin(t*41),FOOT+quake*.7*Math.sin(t*37),0);
    },
  };
}
