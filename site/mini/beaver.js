/* Een bedaarde bever: in een open houten kistje onder een parachute, of rechtop op de grond met een tak. Eén eenheid is een meter, hij kijkt naar +z.
   aGloss zegt wat iets is: 0 vacht, 1 doek van de parachute (kleur per stuk), 2 hout, 3 koord, 4 glanzend zwart, 5 huid. */
import * as THREE from 'three';
import { Clay, noise, orb, wire } from '../clay.js';
import { bake } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { mason } from './spires.js';

const COAT='#8d5733', DARK='#54301d', WARM='#b87d4c', PALE='#dbb285', SKIN='#3b2c28', TAIL='#4d3c36';
export const HANG=2.86, MIDDLE=1.43, CLOTH=['#e2632c','#f0e6cf','#c8372d','#e8b53a','#3d8796','#f3ead8','#7d9048','#e58a3c'];

/* ---------- kop ---------- : breed, met bolle wangen, ronde oortjes en een flinke neus. */
const face=(c,y,z,fine)=>{ c.ball([0,y,z],[.268,.222,.262],{ k:.09 }).ball([0,y-.05,z+.20],[.158,.128,.150],{ k:.07,c:WARM,edge:.10 }).ball([.135,y-.075,z+.11],[.140,.122,.140],{ both:true,k:.06,c:WARM,edge:.12 }).ball([0,y-.135,z+.21],[.095,.065,.10],{ k:.04,c:PALE,edge:.05 })
    .ball([.208,y+.170,z-.055],[.066,.070,.036],{ both:true,k:.03,c:DARK,edge:.05,rot:[0,.25,-.35] }); if (fine) c.ball([.215,y+.176,z-.022],[.036,.042,.024],{ both:true,cut:true,k:.02 }).ball([.148,y+.052,z+.206],[.045,.040,.034],{ both:true,cut:true,k:.03 }).ball([.156,y+.108,z+.186],[.056,.016,.034],{ both:true,k:.03,c:WARM,edge:.03,rot:[0,.45,-.22] });
    return c.paint([0,y+.16,z-.02],[.25,.14,.26],COAT,{ soft:.9,power:.8 }).paint([0,y-.02,z+.33],[.11,.05,.07],DARK,{ soft:.7,power:.55 }).paint([.150,y+.05,z+.2],[.07,.06,.07],DARK,{ both:true,soft:.6,power:.55 }); };
const details=(y,z,seg)=>{ const L=[[orb(0,y+.002,z+.352,.074,.050,.040,[-.25,0,0],seg+2),'#1d1312',4],[orb(-.013,y-.142,z+.318,.0135,.044,.012,[.12,0,0],6),'#ef9a3a',5],[orb(.015,y-.142,z+.318,.0135,.044,.012,[.12,0,0],6),'#ef9a3a',5]]; for (const k of [-1,1]) { L.push([orb(k*.150,y+.050,z+.200,.042,.043,.036,[0,k*.5,0],seg),'#0b0706',4]); if (seg>7) L.push([orb(k*.156-.008,y+.068,z+.232,.0105,.0105,.006,[0,k*.4,0],6),[3.2,3.1,3.0],6]); if (seg>9) for (let i=0; i<6; i++) L.push([wire([[k*(.085+.012*(i%3)),y-.045-.014*(i%3),z+.325-.012*(i>>1)],[k*.22,y-.055-.014*i,z+.345],[k*(.36+.02*(i%3)),y-.11-.022*i,z+.27]],.0022,3,6),'#f6ead4',3]); } return L; };
const lock=k=>(x,y,z)=>k*((noise(x*22+3,y*11,z*22)-.5)*.022+(noise(x*9,y*5,z*9+4)-.5)*.026);

/* ---------- in het kistje ---------- */
function rider(cell) {
  const fine=cell<.05, c=new Clay(COAT,.10); c.bin=cell*3; c.ball([0,.42,-.07],[.355,.37,.255]).ball([0,.66,-.02],[.275,.27,.225],{ k:.12 }); face(c,1.0,.05,fine);
  c.limb([.235,.72,.05],[.325,.575,.17],.092,.074,{ both:true,k:.06 }).limb([.325,.575,.17],[.175,.485,.335],.070,.050,{ both:true,k:.04 }).ball([.165,.476,.350],[.066,.034,.046],{ both:true,k:.02,c:SKIN,edge:.03 });
  if (cell<.08) for (let i=0; i<4; i++) c.limb([.118+.032*i,.482,.372],[.112+.036*i,.440,.412],.0165,.013,{ both:true,k:.008,c:SKIN,edge:.02 });
  // De platte staart ligt over de zijkant van de kist.
  c.limb([.14,.40,-.16],[.43,.545,-.13],.13,.070,{ k:.07 }).limb([.43,.545,-.13],[.60,.500,-.12],.066,.050,{ k:.03,c:TAIL,edge:.06 }).ball([.715,.325,-.115],[.040,.230,.140],{ k:.035,c:TAIL,edge:.05,rot:[0,0,.36] });
  c.paint([0,.62,.20],[.20,.26,.16],PALE,{ soft:.9,power:.75 }).paint([0,.30,-.30],[.4,.4,.16],DARK,{ soft:.9,power:.5 }).rough(lock(fine?1:.5));
  return [c.build({ cell,box:[-.52,.03,-.42,.90,1.36,.56],shade:.75,reach:7 }),1.0,.05];
}
/* ---------- aan het werk ---------- : rechtop, met een tak tussen de voorpoten. */
export function builder(cell) {
  const c=new Clay(COAT,.10); c.bin=cell*3; c.ball([0,.36,-.06],[.36,.36,.31]).ball([0,.66,-.01],[.285,.29,.235],{ k:.12 }); face(c,1.02,.06,false);
  c.limb([.235,.74,.06],[.33,.60,.20],.092,.074,{ both:true,k:.06 }).limb([.33,.60,.20],[.235,.625,.360],.070,.050,{ both:true,k:.04 }).ball([.235,.632,.380],[.060,.052,.056],{ both:true,k:.02,c:SKIN,edge:.03 })
    .ball([.215,.055,.16],[.105,.055,.215],{ both:true,k:.05,c:SKIN,edge:.04 }).limb([0,.20,-.28],[0,.085,-.50],.15,.075,{ k:.08 }).ball([0,.060,-.80],[.165,.040,.32],{ k:.04,c:TAIL,edge:.05 })
    .paint([0,.52,.24],[.22,.34,.16],PALE,{ soft:.9,power:.75 }).rough(lock(.6));
  const L=[[c.build({ cell,box:[-.52,-.02,-1.18,.52,1.42,.60],shade:.75,floor:0,reach:7 }),null,0],...details(1.02,.06,7),[wire([[-.95,.60,.40],[-.3,.655,.405],[.4,.64,.405],[1.05,.70,.38]],.040,6,8),'#8a5f3c',2],[wire([[.62,.65,.40],[.80,.86,.44],[.92,1.02,.42]],.020,4,4),'#8a5f3c',2]];
  for (let i=0; i<9; i++) L.push([orb(.70+.055*i-.02*(i%2),.74+.045*i*(i%3?1:.4),.41+.05*((i%3)-1),.060,.020,.036,[i,i*2,i*.7],5),i%2?'#6f9440':'#88a94e',5]);
  return merge(L);
}

/* ---------- kist ---------- : planken met kieren, van boven open. */
const slab=(x,y,z,w,h,d)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z), W=.5, D=.37, WOOD=['#c08c55','#b17d49','#cf9e66'];
function crate(rang) { const L=[]; const rows=rang<2?3:1, h=.42/rows; for (let i=0; i<rows; i++) { const y=h*(i+.5), g=rows>1?.018:0, t=WOOD[i%3]; for (const s of [-1,1]) L.push([slab(0,y,s*(D-.0175),W*2,h-g,.035),t,2],[slab(s*(W-.0175),y,0,.035,h-g,D*2-.07),WOOD[(i+1)%3],2]); } L.push([slab(0,.018,0,W*2-.07,.03,D*2-.07),'#7c5836',2]); if (rang<2) for (const s of [-1,1]) for (const q of [-1,1]) L.push([slab(s*(W-.055),.21,q*(D+.012),.075,.43,.024),WOOD[2],2],[slab(s*(W+.012),.21,q*(D-.055),.024,.43,.075),WOOD[0],2]); return L; }

/* ---------- parachute ---------- : banen die bol staan, een geschulpte rand en koorden naar de vier hoeken. */
function chute(rang) {
  const N=[14,14,10,8,8,8][rang], S=[6,4,2,2,2,1][rang], R=[9,6,5,3,3,2][rang], pos=[], col=[], idx=[], A=N*S, c=[1,1,1], w=[-1,-1,-1];
  for (let j=0; j<=R; j++) { const q=j/R, a=.10+q*1.62; for (let i=0; i<=A; i++) { const t=i/A*tau, f=(i/S)%1, bulge=Math.sin(f*Math.PI), r=1.12*Math.sin(a)*(1+.055*bulge*Math.sin(a)), y=1.98+.86*Math.max(0,Math.cos(a))**.92-.86*Math.max(0,-Math.cos(a))+.075*(bulge-1)*q**3+.03*bulge*Math.sin(a); pos.push(Math.sin(t)*r,y,Math.cos(t)*r); } }
  // Elke baan heeft een eigen kleur: om en om doekkleur en wit.
  const P=[], C=[]; for (let j=0; j<R; j++) for (let i=0; i<A; i++) { const p=j*(A+1)+i, n=p+A+1; for (const v of [p,n,p+1,p+1,n,n+1]) { P.push(pos[v*3],pos[v*3+1],pos[v*3+2]); C.push(...(Math.floor(i/S)%2?w:c)); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.computeVertexNormals();
  // Zachte normalen: van het midden van de koepel naar buiten.
  const n=g.attributes.normal, q=V(); for (let i=0; i<n.count; i++) { q.set(P[i*3],(P[i*3+1]-1.75)*1.15,P[i*3+2]).normalize().multiplyScalar(5).add(V(n.getX(i),n.getY(i),n.getZ(i))).normalize(); n.setXYZ(i,q.x,q.y,q.z); }
  const L=[[g,null,1]], T=[14,14,10,8,4,4][rang], th=[.0065,.008,.012,.016,.022,.026][rang]; for (let i=0; i<T; i++) { const t=(i+(rang>3?.5:0))/T*tau; if (Math.cos(t)>0&&Math.abs(Math.sin(t))<.7) continue; const a=V(Math.sin(t)*1.105,rang<3?1.80:1.86,Math.cos(t)*1.105), b=V(Math.sin(t)>=0?W-.02:-W+.02,.43,Math.cos(t)>=0?D-.02:-D+.02), d=b.clone().sub(a), m=new THREE.CylinderGeometry(th,th,d.length(),3,1,true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize())); m.translate(...a.addScaledVector(d,.5).toArray()); L.push([m,'#efe6d2',3]); }
  return L;
}
export function merge(list) {
  const total=list.reduce((n,[g])=>n+g.attributes.position.count,0), out={ position:new Float32Array(total*3),normal:new Float32Array(total*3),color:new Float32Array(total*3),aGloss:new Float32Array(total) }, idx=[]; let b=0;
  for (const [g,c,part] of list) { const n=g.attributes.position.count; out.position.set(g.attributes.position.array,b*3); out.normal.set(g.attributes.normal.array,b*3); if (c==null) out.color.set(g.attributes.color.array,b*3); else { const k=Array.isArray(c)?c:new THREE.Color(c).toArray(); for (let i=0; i<n; i++) out.color.set(k,(b+i)*3); } out.aGloss.fill(part,b,b+n); if (g.index) for (const i of g.index.array) idx.push(b+i); else for (let i=0; i<n; i++) idx.push(b+i); b+=n; }
  const g=new THREE.BufferGeometry(); for (const k in out) g.setAttribute(k,new THREE.BufferAttribute(out[k],k==='aGloss'?1:3)); g.setIndex(idx); return g;
}
/* Vijf keer hetzelfde, steeds eenvoudiger. fur = alleen de vacht, voor de losse haarlagen. */
export const LAYERS=[8,4,2,0,0,0];
export const drop=rang=>{ const [g,y,z]=rider([.027,.043,.066,.088,.135,.18][rang]), face=details(y,z,[12,9,7,6,5,4][rang]); return { whole:merge([[g,null,0],...(rang>4?face.slice(0,1):rang>3?face.filter(q=>q[2]===4):face),...crate(rang),...chute(rang)]),fur:LAYERS[rang]?merge([[g,null,0]]):null }; };

/* ---------- stof ---------- */
const SWING=`\n#ifdef USE_INSTANCING
  { vec3 at=instanceMatrix[3].xyz; float w=dot(at,vec3(1.7,.9,.6)), s=sway*(.045*sin(time*.85+w)+.018*sin(time*1.9+w*2.)), f=sway*.035*sin(time*.7+w*1.3), h=position.y-2.4; transformed.x-=h*s; transformed.z-=h*f; transformed.y+=sway*.05*sin(time*.6+w*.7); }
#endif\n`;
const HAIR=`vec3 fq=vL*vec3(1.,.42,1.); float s1=texture2D(grain,vec2(fq.x+fq.z*.73,fq.y+fq.z*.31)*2.6).r, s2=texture2D(grain,vec2(fq.x-fq.z*.61,fq.y*1.3)*7.1).a;`;
const SKINS=`if (part>.5&&part<1.5) { float white=step(diffuseColor.r,0.); vec3 c=mix(tint,vec3(.93,.90,.82),white); float a=atan(vL.x,vL.z)*2.2282, seam=abs(fract(a)-.5); diffuseColor.rgb=c*(.90+.14*texture2D(grain,vL.xz*.9).r)*(1.-.30*smoothstep(.465,.49,seam)*smoothstep(60.,8.,far)); float in1=gl_FrontFacing?0.:1.; float back=max(dot(normalize(vQ),-SUN),0.); glow+=c*mix(.05,.26,in1); diffuseColor.rgb*=mix(1.,.80,in1); }
    else if (part>1.5&&part<2.5) { float g=texture2D(grain,vec2(vL.x+vL.z,vL.y*9.)*.8).r, h=texture2D(grain,vec2(vL.x+vL.z,vL.y*14.)*2.7).g; diffuseColor.rgb*=.66+.42*g+.28*h; }
    else if (part>3.5&&part<4.5) { shine=.22; diffuseColor.rgb*=.8; } else if (part>5.5) glow+=vec3(.75);
    else if (part>4.5) { vec2 q=vec2(vL.y+vL.z*.6,vL.z-vL.x*.4)*46.; q.x+=.5*floor(q.y); vec2 f=fract(q)-.5; diffuseColor.rgb*=.82+.32*smoothstep(.55,.2,length(f)); }`;
const FURRY=`${HAIR} float grey=smoothstep(.10,.04,diffuseColor.r-diffuseColor.b); vec3 coat=diffuseColor.rgb*(.62+.44*s1+.40*s2); vec2 q=vec2(vL.y*.9+vL.z*.2,vL.z+vL.x*.3)*52.; q.x+=.5*floor(q.y); vec3 scale=diffuseColor.rgb*(.72+.5*smoothstep(.6,.15,length(fract(q)-.5))); diffuseColor.rgb=mix(coat,scale,grey);`;
export const stuff=(u,glsl,sway)=>{ const m=mason(u,glsl,`vec3 tint=vTone; if (part<.5) { ${FURRY} } else { ${SKINS} }`,{ key:'bever',side:THREE.DoubleSide,extra:{ sway },move:'vTone=tone; '+SWING,rough:.82 }), old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); s.vertexShader='attribute vec3 tone; varying vec3 vTone;\n'+s.vertexShader; s.fragmentShader='varying vec3 vTone;\n'+s.fragmentShader; }; return m; };
/* Haarlagen: elke bever staat er lay keer in, telkens iets ruimer; wat geen haar is valt weg. */
export const hair=(u,glsl,sway,lay,fluff)=>{ const m=mason(u,glsl,`float grey=smoothstep(.10,.04,diffuseColor.r-diffuseColor.b); if (grey>.4) discard; vec3 p=vL*vec3(62.,24.,62.)+vec3(0.,vLay*.9,-vLay*.5), i=floor(p), f=fract(p)-.5; i.xz+=0.; float r=fract(sin(dot(i,vec3(12.9898,78.233,37.719)))*43758.5453), r2=fract(r*57.31); vec2 o=(vec2(r,r2)-.5)*.5; if (length(f.xz-o)>.52*(1.-vLay*.82)||r2<vLay*.45) discard; ${HAIR} diffuseColor.rgb*=(.58+.62*vLay)*(.70+.5*r)*(.8+.4*s1);`,{ key:'haar'+lay+fluff,extra:{ sway },move:`vLay=(mod(float(gl_InstanceID),${lay}.)+1.)/${lay}.; transformed+=normalize(objectNormal+vec3(0.,-.75,-.12)*vLay)*vLay*${fluff.toFixed(4)}; `+SWING,rough:.9 }), old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); s.vertexShader='varying float vLay;\n'+s.vertexShader; s.fragmentShader='varying float vLay;\n'+s.fragmentShader; }; return m; };

/* ---------- een klein plaatje voor heel ver weg ---------- */
let art;
export function stamp() {
  if (art) return art; const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'), X=v=>64+v*42, Y=v=>126-v*42; x.lineCap='round';
  x.strokeStyle='#d8cfba'; x.lineWidth=1.6; for (const s of [-1,1]) for (const k of [1.05,.55]) { x.beginPath(); x.moveTo(X(s*k),Y(1.95)); x.lineTo(X(s*.48),Y(.42)); x.stroke(); }
  const top=()=>{ x.beginPath(); x.moveTo(X(-1.12),Y(1.93)); x.bezierCurveTo(X(-1.12),Y(3.15),X(1.12),Y(3.15),X(1.12),Y(1.93)); for (let i=0; i<6; i++) x.quadraticCurveTo(X(1.12-.373*(i+.5)),Y(2.06),X(1.12-.373*(i+1)),Y(1.93)); x.closePath(); }; top(); x.fillStyle='#ffffff'; x.fill(); x.save(); x.clip(); x.fillStyle='#c4c4c4'; for (const k of [-.78,0,.78]) { x.beginPath(); x.moveTo(X(k-.2),Y(1.9)); x.quadraticCurveTo(X(k*.8-.16),Y(2.6),X(0),Y(2.9)); x.quadraticCurveTo(X(k*.8+.16),Y(2.6),X(k+.2),Y(1.9)); x.fill(); } const g=x.createLinearGradient(X(-1),0,X(1.1),0); g.addColorStop(0,'rgba(255,255,255,.25)'); g.addColorStop(1,'rgba(40,40,60,.38)'); x.fillStyle=g; x.fillRect(0,0,128,128); x.restore();
  x.fillStyle='#75452a'; x.beginPath(); x.ellipse(X(0),Y(.62),13,14,0,0,7); x.fill(); x.fillStyle='#86512f'; x.beginPath(); x.ellipse(X(0),Y(1.0),12,10,0,0,7); x.fill(); x.fillStyle='#4b2a19'; for (const s of [-1,1]) { x.beginPath(); x.arc(X(s*.21),Y(1.19),3.2,0,7); x.fill(); } x.fillStyle='#b98455'; x.beginPath(); x.ellipse(X(0),Y(.93),8,5.5,0,0,7); x.fill(); x.fillStyle='#1c1210'; x.beginPath(); x.ellipse(X(0),Y(1.0),3.2,2.2,0,0,7); x.fill(); for (const s of [-1,1]) { x.beginPath(); x.arc(X(s*.15),Y(1.06),1.6,0,7); x.fill(); }
  x.fillStyle='#b9854f'; x.fillRect(X(-.5),Y(.43),42,18); x.fillStyle='#8a5f38'; x.fillRect(X(-.5),Y(.29),42,1.6); x.fillRect(X(-.5),Y(.14),42,1.6);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return art=t;
}

/* ---------- vliegtuigje ---------- : een oud tweemotorig vrachttoestel, neus naar +x. */
export const plane=()=>bake((g,{ lathe,box,ball })=>{ const S='#c9ced2', body=lathe(g,S,[[.05,-7.2],[.5,-6.2],[.9,-3.5],[1.08,-.5],[1.08,2.8],[.95,4.6],[.55,5.8],[.05,6.4]],14); body.rotation.z=-Math.PI/2; box(g,'#bfc5ca',.6,-.25,0,2.6,.22,17,.1); box(g,'#bfc5ca',-6.2,.35,0,1.3,.14,5.6,.06); for (const s of [-1,1]) { box(g,S,-6.4,1.2,s*2.6,1.4,1.9,.12,.05); const e=lathe(g,'#aab1b6',[[.05,-1.6],[.5,-.6],[.62,.9],[.5,1.5],[.05,1.6]],10); e.rotation.z=-Math.PI/2; e.position.set(1.6,-.1,s*3); ball(g,'#5d6469',3.25,-.1,s*3,.05,1.15,1.15); } box(g,'#39434c',4.9,.62,0,.8,.34,1.1,.1); for (let i=0; i<5; i++) for (const s of [-1,1]) ball(g,'#39434c',-2.6+i*1.25,.25,s*1.04,.2,.2,.06); });

/* ---------- dam ---------- : takken die tegen elkaar leunen, van onder naar boven gestapeld. */
export const DAM=300, SPAN=9.4, crest=x=>1.95*(1-Math.min(1,Math.abs(x)/SPAN)**3.2);
export function sticks(o,put) {
  const L=Array.from({ length:DAM },(_,i)=>{ const x=(rnd(i*3+1)*2-1)*SPAN*.97, h=crest(x), y=h*rnd(i*7+2)**.62; return { i,x,h,y,log:rnd(i*11)>.80 }; }).sort((a,b)=>a.y-b.y);
  L.forEach(({ i,x,h,y,log },k)=>{ const bow=1.3*(1-(x/SPAN)**2), z=bow+(h-y)*1.05-.15+.5*(rnd(i*13)-.5), len=log?2.6+2.2*rnd(i*5):1.5+1.5*rnd(i*5), r=log?.13+.07*rnd(i*9):.055+.065*rnd(i*9); o.position.set(x,Math.max(.02,y-.12),z); o.rotation.set(log?0:1.05+.45*(rnd(i*17)-.5),log?1.571+.35*(rnd(i*19)-.5):1.7*(rnd(i*19)-.5),log?1.571+.18*(rnd(i*23)-.5):0,'YXZ'); if (log) o.rotation.set(1.571+.14*(rnd(i*23)-.5),1.571+.4*(rnd(i*19)-.5),0,'YXZ'); o.scale.set(r,len,r); o.updateMatrix(); put(k,['#8c6a48','#6f5238','#a5835c','#7d6750','#5e4630'][i%5]); });
}
export const stick=()=>{ const g=new THREE.CylinderGeometry(.72,1,1,6,1); const n=g.attributes.position.count; g.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(n).fill(2),1)); g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3)); return g; };
export { smooth };
