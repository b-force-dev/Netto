// Een feesttaart van dichtbij: botercrème, glanzende chocolade die over de rand loopt, gespoten slingers, fruit, gedraaide kaarsjes en een lakzwart vleugeltje.
// Het bovenvlak ligt op nul. Verdieping i ligt i keer TALL lager en is steeds STEP breder; één eenheid is ruim vijf centimeter.
import * as THREE from 'three';
import { join, noise, orb } from '../clay.js';
import { bake, shine } from '../craft.js';
import { rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { HEX } from './optics.js';

export const TALL=1.16, STEP=.80, STAGE=1.46, radius=i=>2.12+STEP*i;
export const rgb=c=>new THREE.Color(c).toArray(), blend=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);

/* Zoet en glanzend spul: aGloss is de glans. gleam(richting) is wat er in de zaal te spiegelen valt; uFire is het licht van de kaarsjes. */
export const GLEAM=`${HEX} uniform float uFire, uTime; uniform vec3 uTint;
  float spark(vec3 r,vec3 d,float k){ return pow(max(dot(r,normalize(d)),0.),k); }
  vec3 gleam(vec3 r){ vec3 e=mix(hex(40.,20.,30.),hex(120.,72.,64.),smoothstep(-.4,.9,r.y))*.8;
    e+=vec3(2.6,1.75,.95)*(spark(r,vec3(-.52,.78,.42),420.)+spark(r,vec3(-.40,.82,.42),420.)+spark(r,vec3(-.46,.74,.52),420.)+spark(r,vec3(-.60,.72,.36),420.))*2.; e+=vec3(.95,.58,.28)*spark(r,vec3(-.48,.77,.42),26.);
    vec2 q=r.xz/max(.12,r.y)-vec2(.75,.95); float pane=smoothstep(.34,.28,abs(q.x))*smoothstep(.55,.48,abs(q.y))*step(.05,r.y)*step(.03,abs(q.x))*step(.03,abs(fract(q.y*2.2)-.5)); e+=hex(120.,160.,255.)*.85*pane;
    e+=vec3(1.0,.42,.12)*spark(r,vec3(.8,-.05,.6),9.)*.55+hex(110.,130.,220.)*.5*spark(r,vec3(-.5,.15,-1.),7.); return e*uTint+vec3(1.2,.62,.22)*uFire*(.10+.55*spark(r,vec3(0.,.55,.75),5.)); }\n`;
export function sweet(U,options={}) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.72,...options });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U); s.vertexShader='attribute float aGloss; varying float vGloss;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGloss=aGloss;');
    s.fragmentShader='varying float vGloss;\n'+GLEAM+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.22,vGloss);').replace('#include <emissivemap_fragment>',`{ vec3 v=normalize(vViewPosition), r=inverseTransformDirection(reflect(-v,normal),viewMatrix); float f=pow(1.-clamp(dot(v,normal),0.,1.),4.);
      totalEmissiveRadiance+=gleam(r)*vGloss*(.06+.62*f+.16*vGloss*vGloss)+diffuseColor.rgb*vec3(1.,.50,.20)*(.05+.11*uFire)*(1.-vGloss*.7)*(.35+.65*sqrt(f)); }`); };
  m.customProgramCacheKey=()=>'zoet'; return m;
}

// Een rond vlak uit banen: at(baan,hoek) geeft [straal, hoogte, kleur, glans].
export function turned(rows,sides,at,down=false) {
  const P=[], C=[], G=[], I=[]; for (let j=0; j<rows; j++) for (let i=0; i<sides; i++) { const a=i/sides*tau, [r,y,c,g=0]=at(j,a); P.push(Math.sin(a)*r,y,Math.cos(a)*r); C.push(...c); G.push(g); if (j<rows-1) { const p=j*sides+i, q=j*sides+(i+1)%sides; down?I.push(p,p+sides,q,q,p+sides,q+sides):I.push(p,q,p+sides,q,q+sides,p+sides); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(G,1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const CREAM=rgb('#fff0d4'), IVORY=rgb('#fff8e8'), SHADE=rgb('#ecc391'), CHOC=rgb('#3a170b'), MILK=rgb('#6b3216'), ROSE=rgb('#f3b9b4');
// De achterkant ziet niemand: die driehoeken gaan eruit. far is de eenvoudige vorm voor een taart zo hoog als een berg.
export function tier(i,far=false) {
  const R=radius(i), list=[], rough=far||i>4, fine=far?.17:rough?.26:i<2?1:.60-.06*i, n=(x,y,z)=>noise(x+i*7,y,z);
  // De zijkant: met een paletmes gladgestreken crème, iets donkerder waar er iets boven of onder hangt.
  list.push([turned(rough?4:9,Math.round(110*Math.sqrt(R/2)*(rough?.6:1)),(j,a)=>{ const k=j/(rough?3:8), y=-TALL+.02+k*(TALL-.10), w=n(Math.sin(a)*3,y*7,Math.cos(a)*3)-.5; return [R-.015+.016*Math.sin(y*30)+.03*w,y,blend(CREAM,SHADE,clamp(.34*smooth(-.86,-TALL,y)+.16*smooth(-.45,-.05,y)+.25*w)),.10]; })]);
  // De slingers: twee gespoten draden crème die in bogen hangen, met een toef waar ze samenkomen.
  const K=Math.round(R*2.6), SR=rough?5:8, swag=(deep,top,thick,out,c)=>turned(SR,K*(fine>.7?26:rough?8:14),(j,a)=>{ const f=(a/tau*K)%1, u=2*f-1, y=top-deep*(1-u*u), b=j/(SR-1)*tau, q=thick*(1-.45*u*u*u*u)*(1+.26*Math.sin((f*13+b/tau)*tau)); return [R+out+Math.cos(b)*q,y+Math.sin(b)*q,blend(c,SHADE,.32*(Math.sin(b)<-.3?1:0)),.16]; });
  list.push([swag(.27,-.50,.056,.030,IVORY)],[swag(.15,-.50,.036,.045,ROSE)]);
  const toef=new THREE.SphereGeometry(1,rough?6:14,rough?4:9), T=toef.attributes.position; for (let q=0; q<T.count; q++) { const a=Math.atan2(T.getX(q),T.getY(q)), h=T.getZ(q), k=1+.16*Math.sin(a*6+h*5); T.setXYZ(q,T.getX(q)*k,T.getY(q)*k,h); } toef.computeVertexNormals();
  for (let k=0; k<K; k++) { const a=k/K*tau; list.push([toef.clone().scale(.092,.092,.085).translate(0,-.485,R+.05).rotateY(a),IVORY,{ gloss:.16 }],[new THREE.SphereGeometry(.034,rough?5:10,rough?3:7).translate(0,-.485,R+.145).rotateY(a),'#e6ad42',{ gloss:.95 }]); }
  // Onderaan een rand van gespoten schelpen.
  const S=Math.round(R*21); list.push([turned(SR,S*(fine>.7?8:rough?3:5),(j,a)=>{ const f=(a/tau*S)%1, b=j/(SR-1)*Math.PI*1.15-.35, q=.155*(.52+.62*Math.sin(Math.min(1,f*1.25)*Math.PI)**.7)*(1+.09*Math.sin(b*9)); return [R-.03+Math.cos(b)*q*1.05,-TALL+.02+Math.max(0,Math.sin(b))*q*1.12,blend(IVORY,SHADE,.55*smooth(.2,0,Math.min(f,1-f))+.3*(Math.sin(b)<.15?1:0)),.16]; })]);
  // De chocolade: één huid van het midden over de rand, met druipers van ongelijke lengte.
  const D=Math.round(R*14), drips=Array.from({ length:D },(_,k)=>[(k+.55*(rnd(k*3+i*17)-.5))/D*tau,.12+.40*rnd(k*7+i*5+2)**1.5,.060+.030*rnd(k*5+i)]), inner=i?radius(i-1)-.06:0, bead=[], N=Math.round(R*tau/(.028/fine));
  for (let k=0; k<N; k++) { const a=k/N*tau; let L=.085+.02*Math.sin(a*9+i), w=0; for (const [b,l,s] of drips) { let d=Math.abs(a-b); d=Math.min(d,tau-d)*R; if (d<s*1.7) { const q=1-(d/(s*1.7))**2, v=l*Math.min(1,q*1.9)**.55; if (v>L) L=v; w=Math.max(w,q); } } bead.push([L,w]); }
  const top=.055, turns=[0,.5,.8,.94,1], RD=far?3:rough?4:9, rows=turns.length+RD; list.push([turned(rows,N,(j,a)=>{ const [L,w]=bead[Math.round(a/tau*N)%N]; if (j<turns.length) { const r=inner+(R-.07-inner)*turns[j], q=n(Math.sin(a)*r*1.4,2,Math.cos(a)*r*1.4)-.5; return [r,top+.018*q,blend(CHOC,MILK,.35+q),.92]; }
    const v=(j-turns.length+1)/RD, bend=Math.min(1,v/.28)*Math.PI/2, down=Math.max(0,(v-.28)/.72), t=.055+.030*w*Math.sin(Math.min(1,down*1.12)*Math.PI*.62), r=R-.07+Math.sin(bend)*(.07+t), y=top-.07*(1-Math.cos(bend))-down*L; return [down>=1?R-.02:r-(down>.86?t*((down-.86)/.14)**2*.8:0),y,blend(CHOC,MILK,.25+.35*w),.92]; },true)]);
  const g=join(list), P=g.attributes.position, I=g.index.array, keep=[]; for (let q=0; q<I.length; q+=3) { const a=I[q], b=I[q+1], c=I[q+2]; if (P.getY(a)>-.06||P.getZ(a)+P.getZ(b)+P.getZ(c)>-.9*R) keep.push(a,b,c); } g.setIndex(keep); return g;
}
// Het podium van room waar de vleugel op staat, met een parelrandje van goud.
export const stage=()=>join([[turned(9,120,(j,a)=>{ const k=[[0,.20],[.7,.20],[STAGE-.13,.20],[STAGE-.06,.19],[STAGE,.15],[STAGE+.015,.10],[STAGE,.05],[STAGE,0],[STAGE,-.02]][j]; return [k[0]*(1+.006*Math.sin(a*40)*(j>3?1:0)),k[1],blend(IVORY,SHADE,j>5?.4:.02),.14]; },true)],...Array.from({ length:52 },(_,i)=>[orb(Math.sin(i/52*tau)*(STAGE+.05),.095,Math.cos(i/52*tau)*(STAGE+.05),.052,.052,.052,undefined,9),i%2?'#e6ad42':'#fff3da',{ gloss:i%2?.95:.35 }])]);

/* ---------- de vleugel ---------- : 1,5 breed en 2,05 diep, klavier naar voren */
const PLAN=(()=>{ const c=new THREE.CatmullRomCurve3([[1,0],[1,.10],[1,.20],[.965,.32],[.83,.44],[.66,.57],[.55,.72],[.485,.86],[.38,.965],[.22,1],[.08,.965],[.005,.86],[0,.70],[0,.35],[0,0]].map(([x,y])=>new THREE.Vector3(x,y,0)),false,'centripetal'); return c.getSpacedPoints(64); })();
const outline=(W,D,z,o=0)=>{ const s=new THREE.Shape(), cx=.40, cy=.42; PLAN.forEach((p,i)=>{ const x=(p.x-.5)*W, y=z+(D-z)*p.y, k=1+o; s[i?'lineTo':'moveTo']((x-(cx-.5)*W)*k+(cx-.5)*W,(y-(z+(D-z)*cy))*k+z+(D-z)*cy); }); return s; };
export function piano(far=false) {
  const W=1.50, D=2.02, F=.40, black='#0c090b', gold='#e2ab4a', slab=(shape,y,h,b=.012)=>new THREE.ExtrudeGeometry(shape,{ depth:h-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:2 }).rotateX(-Math.PI/2).translate(0,y+b,0), list=[];
  list.push([slab(outline(W,D,F-.02),.60,.31),black,{ gloss:1 }],[slab(outline(W,D,F+.02,-.055),.905,.014,0),'#8a5526',{ gloss:.4 }],[slab(outline(W,D,F-.02,.012),.625,.018,.003),gold,{ gloss:.95 }]);
  if (!far) list.push([bake((g,{ box,rod,disc,lathe,ball })=>{ const S=shine;
    // Gouden frame met snaren.
    for (let i=0; i<30; i++) { const x=-.68+i*.046, u=clamp((x/W+.5)), far=D-.16-(u<.2?.02:1.32*Math.max(0,u-.24)**.9); S(rod(g,'#f7dc9a',[x,.926,-F-.10],[x*.93-.03,.926,-Math.max(F+.22,far)],.0045),.9); } S(box(g,gold,0,.928,-F-.09,W-.14,.018,.10,.006),.95); for (const [x,l] of [[-.36,1.36],[.02,1.05],[.36,.68]]) S(box(g,gold,x,.936,-F-.05-l/2,.036,.016,l,.005),.95); for (let i=0; i<24; i++) S(ball(g,'#fff0c4',-.62+i*.054,.945,-F-.07-.02*(i%2),.010),1);
    // Klavier, wangen en lessenaar.
    S(box(g,black,0,.655,-.17,W-.02,.10,.50,.015),1); for (const s of [-1,1]) S(box(g,black,s*(W/2-.05),.765,-.17,.10,.20,.50,.03),1); S(box(g,black,0,.845,-.33,W-.04,.17,.05,.01),1); box(g,'#b3242c',0,.735,-.300,W-.22,.012,.012); const w=(W-.22)/29; for (let i=0; i<29; i++) S(box(g,'#fff8e6',-(W-.22)/2+(i+.5)*w,.722,-.155,w-.005,.032,.27,.004),.55); for (let i=0; i<28; i++) if (![2,6].includes(i%7)) S(box(g,'#120d10',-(W-.22)/2+(i+1)*w,.748,-.205,w*.55,.034,.165,.004),.9);
    S(box(g,black,0,1.07,-.52,.74,.30,.022,.02),1).rotation.x=-.26; S(box(g,black,0,.935,-.47,.76,.022,.07,.006),1);
    // Poten op gouden wieltjes, pedalen en de stok onder de klep.
    for (const [x,z] of [[-W/2+.14,-.30],[W/2-.14,-.30],[-W/2+.40,-D+.36]]) { S(lathe(g,black,[[.0,.05],[.040,.05],[.034,.10],[.045,.13],[.040,.18],[.062,.42],[.075,.50],[.062,.54],[.078,.57],[.078,.62],[0,.62]],20),1).position.set(x,0,z); S(ball(g,gold,x,.028,z,.032),.95); } for (const s of [-1,1]) S(rod(g,black,[s*.07,.62,-.42],[s*.05,.10,-.42],.014),1); S(box(g,black,0,.09,-.40,.24,.05,.12,.01),1); for (const x of [-.06,0,.06]) S(box(g,gold,x,.075,-.30,.026,.012,.12,.004),.95);
    S(rod(g,black,[W/2-.10,.90,-F-.32],[.30,1.60,-F-.34],.014),1);
  }),null]);
  // De klep scharniert links; de binnenkant kaatst het goud van de snaren.
  const lid=new THREE.Matrix4().makeTranslation(-W/2,.935,0).multiply(new THREE.Matrix4().makeRotationZ(.60)).multiply(new THREE.Matrix4().makeTranslation(W/2,0,0)); list.push([slab(outline(W,D,F+.16,.012),.004,.034).applyMatrix4(lid),black,{ gloss:1 }],[slab(outline(W,D,F+.16,-.03),-.004,.006,0).applyMatrix4(lid),'#5b3414',{ gloss:.9 }]);
  const flap=new THREE.Matrix4().makeTranslation(-W/2,.935,0).multiply(new THREE.Matrix4().makeRotationZ(.60)).multiply(new THREE.Matrix4().makeTranslation(W/2,.055,-F-.30)); list.push([new THREE.BoxGeometry(W+.02,.026,.27).applyMatrix4(flap),black,{ gloss:1 }]);
  return join(list);
}
// Het blad op de lessenaar: een paar balken noten, met de hand geschreven.
export function notes(w,h,lines,seed=1) {
  const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=w; c.height=h; x.fillStyle='#f4e6c4'; x.fillRect(0,0,w,h); const v=x.createRadialGradient(w/2,h/2,h*.2,w/2,h/2,h*.75); v.addColorStop(0,'#a8702000'); v.addColorStop(1,'#a8702066'); x.fillStyle=v; x.fillRect(0,0,w,h);
  const s=h/(lines*1.42+.7), e=s/5; for (let j=0; j<lines; j++) { const y=s*.75+j*s*1.42; x.strokeStyle='#5a3a24'; x.lineWidth=Math.max(1,e*.13); for (let k=0; k<5; k++) { x.beginPath(); x.moveTo(w*.05,y+k*e); x.lineTo(w*.95,y+k*e); x.stroke(); } x.fillStyle='#2a170e'; let px=0,py=0; const N=Math.round(w*.84/(e*2.5)); for (let i=0; i<N; i++) { const X=w*.10+i*e*2.5, Y=y+e*(2.2+2.6*Math.sin(i*.7+j*2+seed)*rnd(i*3+j*11+seed)); if (rnd(i*7+j+seed)<.12) { px=0; continue; } x.beginPath(); x.ellipse(X,Y,e*.66,e*.48,-.4,0,tau); x.fill(); x.fillRect(X+e*.5,Y-e*3,e*.16,e*3); if (px&&i%4) { x.lineWidth=e*.5; x.strokeStyle='#2a170e'; x.beginPath(); x.moveTo(px+e*.56,py-e*2.9); x.lineTo(X+e*.6,Y-e*2.9); x.stroke(); } px=X; py=Y; } }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}

/* ---------- fruit ---------- */
export function berries() {
  const lump=(seg,rings,f)=>{ const g=new THREE.SphereGeometry(1,seg,rings), P=g.attributes.position, C=[], O=[]; for (let i=0; i<P.count; i++) { const [k,c,s]=f(P.getX(i),P.getY(i),P.getZ(i)); P.setXYZ(i,P.getX(i)*k[0],P.getY(i)*k[1],P.getZ(i)*k[0]); C.push(...c); O.push(s); } g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(O,1)); g.computeVertexNormals(); return g; };
  const cells=(x,y,z,n)=>{ const j=Math.floor((Math.asin(clamp(y,-1,1))/Math.PI+.5)*n), v=((Math.asin(clamp(y,-1,1))/Math.PI+.5)*n)%1-.5, m=Math.max(3,Math.round(n*2*Math.cos((j+.5)/n*Math.PI-Math.PI/2))), u=((Math.atan2(x,z)/tau+.5+j*.37)*m)%1-.5; return Math.max(0,1-(u*u+v*v)*3.4); };
  const red=rgb('#c3122f'), deep=rgb('#6e0820'), straw=rgb('#d81f26'), pale=rgb('#ffd0a0'), blue=rgb('#33406f'), bloom=rgb('#8a9ac8');
  const rasp=lump(20,13,(x,y,z)=>{ const q=cells(x,y,z,7), s=y>.86?.72:1; return [[(.80+.20*q)*s*(1-.12*y),(.86+.18*q)*(y>.8?.86:1)],blend(deep,red,q),.75]; });
  const berry=lump(22,16,(x,y,z)=>{ const q=cells(x,y,z,9), w=(1-.42*Math.max(0,-y))*(y<-.6?1-(-.6-y)*.9:1), seed=q>.82; return [[w*(seed?.985:1),1.22],seed?rgb('#f2cf7a'):blend(straw,pale,.7*smooth(.72,1,y)),seed?.3:.85]; });
  const sepal=[]; for (let k=0; k<6; k++) { const a=k/6*tau, g=new THREE.ConeGeometry(.20,.75,4).scale(1,1,.3).translate(0,.34,0).rotateX(1.32).translate(0,1.17,.10).rotateY(a); sepal.push([g,k%2?'#5f9a34':'#79b445',{ gloss:.2 }]); }
  const round=lump(14,9,(x,y,z)=>{ const crown=smooth(.86,.93,y); return [[1,.92-.16*smooth(.88,1,y)],blend(blend(blue,bloom,.4*noise(x*3,y*3,z*3)),rgb('#1c2444'),crown*(y<.97?1:.5)),.45]; });
  const leaf=new THREE.PlaneGeometry(1,1,6,8).rotateX(-Math.PI/2), P=leaf.attributes.position, C=[]; for (let i=0; i<P.count; i++) { const v=P.getZ(i)+.5, u=P.getX(i)*2, w=.46*Math.sin(Math.PI*Math.min(1,v**.8))**.7; P.setXYZ(i,u*w,.16*Math.abs(u)*w+.30*Math.sin(v*2.4)-.02*Math.cos(v*30-Math.abs(u)*5),v*1.5); C.push(...blend(rgb('#3f8f45'),rgb('#a6d873'),Math.exp(-Math.abs(u)*6)*.7)); } leaf.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); leaf.computeVertexNormals();
  return { rasp:join([[rasp]]),straw:join([[berry],...sepal]),blue:join([[round]]),leaf:join([[leaf,null,{ gloss:.3 }]]) };
}
// De schaal: wit porselein met een gouden rand, op een voet.
export const plate=()=>join([[turned(12,96,(j,a)=>{ const p=[[0,-.14],[.80,-.14],[.955,-.10],[1.0,-.035],[1.0,-.005],[.975,0],[.92,-.035],[.80,-.06],[0,-.06],[0,-.06],[0,-.06],[0,-.06]][j], k=1+(j>1&&j<7?.012*Math.sin(a*16):0); return [p[0]*k,p[1],rgb(j>2&&j<6?'#dfa548':'#fbf6ee'),j>2&&j<6?.95:.7]; })]]);
export const foot=()=>join([[turned(12,56,(j)=>{ const p=[[1.5,0],[1.52,.05],[1.35,.12],[.70,.22],[.42,.42],[.40,.55],[.52,.62],[.40,.69],[.48,.80],[.95,.94],[1.4,.98],[1.4,1.0]][j]; return [p[0],p[1],rgb(j===6||j<2?'#dfa548':'#f8f2e8'),j===6||j<2?.95:.7]; })]]);

/* ---------- kaarsjes ---------- : gedraaid, met een lont; de vlam is een plaatje dat naar de kijker draait */
export const CANDLE=.98;
export function sticks(U,cap,fine=true) {
  const g=new THREE.CylinderGeometry(.050,.054,.90,fine?12:6,fine?10:1,!fine).translate(0,.45,0), P=g.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), z=P.getZ(i), y=P.getY(i), a=Math.atan2(x,z), k=fine?1+.13*Math.cos(a*3-y*16):1; P.setX(i,x*k); P.setZ(i,z*k); } g.computeVertexNormals();
  const wick=new THREE.CylinderGeometry(.007,.009,.09,fine?5:3,1,!fine).translate(0,.94,0), geo=join(fine?[[g,'#ffffff'],[wick,'#2a1a18']]:[[g,'#ffffff']]), m=new THREE.MeshStandardMaterial({ roughness:.42 }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U); s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    s.fragmentShader='varying vec3 vP; uniform float uFire;\n'+s.fragmentShader.replace('#include <color_fragment>','vec3 dye=vColor; float a=atan(vP.x,vP.z), w=cos(a*3.-vP.y*16.); diffuseColor.rgb=vP.y>.905?vec3(.03):mix(vec3(1.,.93,.80),dye,smoothstep(-.25,.25,w))*(.80+.2*w);').replace('#include <emissivemap_fragment>','if (vP.y<.905) totalEmissiveRadiance+=mix(vec3(1.,.72,.42),dye,.45)*vec3(1.,.62,.30)*(.06+.62*exp((vP.y-.90)*6.));'); }; m.customProgramCacheKey=()=>'kaarsje';
  const mesh=new THREE.InstancedMesh(geo,m,cap); mesh.setColorAt(0,new THREE.Color()); mesh.count=0; mesh.frustumCulled=false; mesh.castShadow=fine; return mesh;
}
export function fires(U,cap) {
  const g=new THREE.InstancedBufferGeometry(), q=new THREE.PlaneGeometry(2,2), at=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4); g.index=q.index; g.attributes.position=q.attributes.position; g.setAttribute('at',at); g.instanceCount=0;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute vec4 at; varying vec2 q; varying float seed; void main(){ q=position.xy; seed=fract(sin(dot(at.xz,vec2(12.98,78.23)))*4375.8); vec4 p=modelViewMatrix*vec4(at.xyz,1.); float s=length(modelMatrix[1].xyz)*at.w; p.xy+=q*vec2(.62,.62)*s+vec2(0.,.12)*s; p.z+=.06*s; gl_Position=projectionMatrix*p; }',
    fragmentShader:`varying vec2 q; varying float seed; uniform float uTime, uHalo; void main(){ vec2 p=q*vec2(.62,.62)/.13+vec2(0.,.92); float t=uTime*(6.+3.*seed)+seed*40., w=.10*sin(t)+.07*sin(t*1.7+1.); p.x-=w*max(0.,p.y+.4)*.5; p.y*=1.-.07*sin(t*1.3); float y=(p.y+.62)/2.5, r=y<0.||y>1.?-1.:.62*pow(y,.42)*pow(1.-y,.78)*1.35, f=smoothstep(r+.05,r-.16,abs(p.x))*step(0.,y)*step(y,1.), core=smoothstep(r*.62,r*.1,abs(p.x))*smoothstep(1.,.35,y)*step(0.,y);
      float d=length(q), glow=pow(max(0.,1.-d),2.6)*uHalo; vec3 c=vec3(1.,.52,.13)*f+vec3(.55,.55,.38)*core+vec3(.10,.16,.50)*f*smoothstep(.22,0.,y)+vec3(1.,.46,.13)*glow; gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; m.renderOrder=8; return { mesh:m,put(i,x,y,z,s) { at.setXYZW(i,x,y,z,s); },done(n) { g.instanceCount=n; at.needsUpdate=true; } };
}
