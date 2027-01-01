/* Een houten huisje op Hawaï waar het maar blijft regenen. Eén dag is een buitje met een regenboog; daarna lopen de kuilen vol, groeit de tuin dicht,
   wordt het grasveld een vijver en de veranda een steiger, gaat het huis drijven en neemt de jungle het over. Wie heel gek gokt, ziet alleen nog een dak met een schildpad.
   Alles verloopt geleidelijk op één schaal van dagen. */
import * as THREE from 'three';
import { join } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { Body, noise } from './anatomy.js';
import { SUN, shared, sky, rainbow, pali, land, ground, water, rain, kind, PLANTS, trunk, thicket } from './hawaii.js';

const FL=1.05, UP=FL-.62, mix=(a,b,k)=>a+(b-a)*k;
// Stand van het water en diepgang van het huis, bij het aantal dagen (als macht van tien).
const LEVEL=[[0,-.60],[.7,-.36],[1.2,-.22],[1.7,-.06],[2.1,.20],[2.5,.52],[3,.93],[3.5,1.35],[4,2.3],[5,6],[6,16],[7,40],[9,150]], DRAFT=[[0,.97],[3.9,1.0],[4.6,1.5],[5.3,2.5],[6.2,3.25],[9,3.45]];
const read=(T,x)=>{ let i=1; while (i<T.length-1&&T[i][0]<x) i++; const [a,p]=T[i-1], [b,q]=T[i]; return mix(p,q,clamp((x-a)/(b-a))); };

/* ---------- huis ---------- */
function tin(a,b,c,d,n) { // golfplaat tussen dakrand (a,b) en nok (c,d)
  const A=V(...a),B=V(...b),C=V(...c),D=V(...d), N=B.clone().sub(A).cross(C.clone().sub(A)).normalize(), pos=[], col=[], idx=[], S=n*4, R=4, p=V(), q=V(), k=new THREE.Color(), t0=new THREE.Color('#8f3f33'), t1=new THREE.Color('#c0604a'), t2=new THREE.Color('#6f4a3c');
  for (let i=0; i<=S; i++) for (let j=0; j<=R; j++) { const u=i/S; p.lerpVectors(A,B,u); q.lerpVectors(C,D,u); p.lerp(q,j/R).addScaledVector(N,.026*Math.cos(i*Math.PI/2)); pos.push(p.x,p.y,p.z); k.copy(t0).lerp(t1,.25+.5*(i%4<2?1:0)*.6+.5*noise(p.x*.9,j,p.z)).lerp(t2,.7*smooth(.56,.8,noise(p.x*1.7+3,p.y*2,p.z*1.7))); col.push(k.r,k.g,k.b); if (i<S&&j<R) { const o=i*(R+1)+j; idx.push(o,o+R+1,o+1,o+1,o+R+1,o+R+2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const ROOF=[[[-3.75,3.12,1.5],[3.75,3.12,1.5],[-1.5,4.75,-.75],[1.5,4.75,-.75]],[[3.75,3.12,1.5],[3.75,3.12,-3],[1.5,4.75,-.75],[1.5,4.75,-.75]],[[3.75,3.12,-3],[-3.75,3.12,-3],[1.5,4.75,-.75],[-1.5,4.75,-.75]],[[-3.75,3.12,-3],[-3.75,3.12,1.5],[-1.5,4.75,-.75],[-1.5,4.75,-.75]],[[-3.6,2.62,3.45],[3.6,2.62,3.45],[-3.6,3.15,1.28],[3.6,3.15,1.28]]];
function cottage() {
  const WALL='#e9dcbd', SLAT='#cdbd99', TRIM='#2f6b58', WHITE='#fbf3e0', F=.62, T=3.12;
  const roof=ROOF.map(([a,b,c,d],i)=>[tin(a,b,c,d,[44,27,40,27,42][i]),null,{ gloss:.4 }]);
  return bake((g,{ box,rod,ball,group,disc })=>{
    for (const x of [-3.1,-1.05,1.05,3.1]) for (const z of [-2.5,-.6,1.1,3.0]) { box(g,'#6b5746',x,-.05,z,.19,1.15,.19); box(g,'#9a9086',x,-.42,z,.36,.24,.36); }
    for (const z of [-2.5,-.6,1.1,3.0]) box(g,'#5d4a3b',0,.47,z,6.6,.16,.14); box(g,'#6f5a48',0,F-.07,.25,6.7,.1,5.9);
    for (let i=0; i<12; i++) shine(box(g,i%3===1?'#94714f':i%2?'#a98460':'#b8936c',0,F,1.27+i*.172,6.72,.05,.158),.45);
    // Wanden van staande planken met latten.
    box(g,WALL,0,(F+T)/2,-.75,6.4,T-F,3.9); for (let x=-3.1; x<3.15; x+=.31) box(g,SLAT,x,(F+T)/2,1.21,.045,T-F,.035); for (let z=-2.6; z<1.2; z+=.31) for (const s of [-1,1]) box(g,SLAT,s*3.21,(F+T)/2,z,.035,T-F,.045);
    for (const s of [-1,1]) { box(g,TRIM,s*3.2,(F+T)/2,1.2,.14,T-F,.14); box(g,TRIM,s*3.2,(F+T)/2,-2.7,.14,T-F,.14); box(g,TRIM,s*3.215,F+.12,-.75,.05,.2,3.9); } box(g,TRIM,0,F+.12,1.225,6.4,.2,.05);
    const pane=(x,z,turn,w,h,y=1.95)=>{ const f=group(g,x,y,z); f.rotation.y=turn; box(f,TRIM,0,0,.02,w+.2,h+.2,.08); box(f,WHITE,0,h/2+.06,.07,w+.3,.08,.07); box(f,WHITE,0,-h/2-.08,.09,w+.3,.06,.13); for (const s of [-1,1]) { box(f,TRIM,s*(w/2+.27),0,.045,.34,h+.12,.05); for (let i=0; i<8; i++) box(f,'#3f8068',s*(w/2+.27),-h/2+.08+i*(h-.1)/7.6,.075,.27,.05,.02).rotation.x=.4; } };
    pane(-1.98,1.2,0,1.05,1.05); pane(1.98,1.2,0,1.05,1.05); pane(3.2,-.1,Math.PI/2,.85,1.0); pane(3.2,-1.9,Math.PI/2,.7,1.0); pane(-3.2,-.8,-Math.PI/2,.95,1.0);
    box(g,WHITE,0,1.68,1.22,1.16,2.24,.07); box(g,TRIM,0,1.66,1.25,.94,2.08,.06); box(g,'#3f8068',0,1.14,1.285,.66,.62,.02); shine(ball(g,'#e0b45c',.37,1.62,1.31,.038),.9);
    // Veranda met stijlen, hoekschoren, leuning en trap.
    for (const x of [-3.2,-1.15,1.15,3.2]) { box(g,WHITE,x,1.62,3.12,.12,2.0,.12); box(g,WHITE,x,.72,3.12,.18,.16,.18); box(g,WHITE,x,2.5,3.12,.18,.08,.18); for (const s of [-1,1]) if (Math.abs(x+s)<3.4) { const b=box(g,WHITE,x+s*.19,2.38,3.12,.42,.05,.05); b.rotation.z=s*.8; } }
    box(g,WHITE,0,2.6,3.12,6.75,.13,.1); box(g,WHITE,0,T-.1,1.40,7.3,.12,.06); for (const s of [-1,1]) { rod(g,WHITE,[s*3.4,2.55,3.35],[s*3.4,T-.02,1.3],.045); box(g,WHITE,s*3.66,T-.1,-.75,.06,.1,4.4); box(g,WHITE,s*1.5*0,2.55,3.44,.01,.01,.01); } box(g,WHITE,0,2.555,3.43,7.24,.1,.035); box(g,'#c9b48f',0,2.80,2.36,6.9,.03,2.0).rotation.x=.24;
    const rail=(x0,x1)=>{ box(g,WHITE,(x0+x1)/2,1.45,3.12,x1-x0,.06,.1); box(g,WHITE,(x0+x1)/2,.84,3.12,x1-x0,.05,.06); const n=Math.round((x1-x0)/.16); for (let i=1; i<n; i++) box(g,WHITE,x0+(x1-x0)*i/n,1.14,3.12,.034,.58,.034); }; rail(-3.2,-1.15); rail(1.15,3.2); for (const s of [-1,1]) { box(g,WHITE,s*3.2,1.45,2.2,.1,.06,1.85); box(g,WHITE,s*3.2,.84,2.2,.06,.05,1.85); for (let i=0; i<11; i++) box(g,WHITE,s*3.2,1.14,1.38+i*.16,.034,.58,.034); }
    for (let i=0; i<6; i++) shine(box(g,i%2?'#a07b58':'#b18a63',0,F-.14-i*.165,3.42+i*.25,1.95,.05,.29),.4); for (const s of [-1,1]) { const b=box(g,'#7d6048',s*1.0,F-.60,4.08,.07,.2,1.86); b.rotation.x=.585; rod(g,WHITE,[s*1.0,F-.95,4.62],[s*1.0,.55,4.62],.04); rod(g,WHITE,[s*1.0,.55,4.62],[s*1.1,1.45,3.2],.035); }
    // Schommelstoel, een pot met plant en slippers voor de deur: binnen lopen ze op blote voeten.
    const c=group(g,2.15,F+.03,2.25); c.rotation.y=-.42; for (const s of [-1,1]) { const ro=[]; for (let i=0; i<=6; i++) { const a=-.62+i*.207; ro.push([s*.25,.62-.6*Math.cos(a),.62*Math.sin(a)]); } for (let i=0; i<6; i++) rod(c,'#7a4a2c',ro[i],ro[i+1],.022); rod(c,'#7a4a2c',[s*.25,.05,.22],[s*.25,.66,.24],.022); rod(c,'#7a4a2c',[s*.25,.06,-.2],[s*.23,1.12,-.36],.022); box(c,'#8b5735',s*.26,.67,-.02,.06,.03,.56); } box(c,'#a2683f',0,.4,.02,.5,.04,.48); for (let i=0; i<5; i++) { const b=box(c,'#a2683f',-.16+i*.08,.76,-.29,.045,.62,.02); b.rotation.x=-.2; } box(c,'#8b5735',0,1.1,-.36,.5,.09,.03);
    disc(g,'#b8623f',-1.45,F+.2,2.62,.13,.34,.19,16); for (const [x,c] of [[-.3,'#e8553c'],[-.17,'#e8553c']]) { box(g,c,x,F+.045,1.62,.09,.025,.24); box(g,'#2b2b33',x,F+.075,1.58,.08,.015,.02); }
  },roof);
}
// Ruiten apart, omdat ze gloeien.
const glass=()=>{ const L=[], add=(x,z,turn,w,h)=>{ const M=new THREE.Matrix4().makeRotationY(turn).setPosition(x,1.95,z), put=(g,c)=>L.push([g.applyMatrix4(M),c]); put(new THREE.BoxGeometry(w,h,.02).translate(0,0,.075),'#ffd48a'); for (const s of [-1,1]) put(new THREE.BoxGeometry(w*.22,h*.95,.012).translate(s*w*.37,0,.092),'#e8a45c'); put(new THREE.BoxGeometry(.045,h,.02).translate(0,0,.1),'#5a4a34'); put(new THREE.BoxGeometry(w,.045,.02).translate(0,.08,.1),'#5a4a34'); }; add(-1.98,1.2,0,1.05,1.05); add(1.98,1.2,0,1.05,1.05); add(3.2,-.1,Math.PI/2,.85,1.0); add(3.2,-1.9,Math.PI/2,.7,1.0); add(-3.2,-.8,-Math.PI/2,.95,1.0); L.push([new THREE.BoxGeometry(.7,.86,.02).translate(0,2.12,1.285),'#ffd48a'],[new THREE.BoxGeometry(.04,.86,.02).translate(0,2.12,1.30),'#5a4a34']); return join(L); };
/* Een longboard, 2,8 meter: smal van punt, met een lichte kromming en een streep. */
function longboard() {
  const N=30, M=14, pos=[], col=[], idx=[], c=new THREE.Color(); for (let i=0; i<=N; i++) for (let j=0; j<M; j++) { const u=i/N, a=j/M*tau, w=.285*Math.pow(Math.sin(Math.PI*clamp(.02+.97*u**.86)),.52), y=1.4*(u*2-1), rock=.10*Math.max(0,u-.6)**2*6+.03*Math.max(0,.25-u)**2*16, x=Math.sin(a)*w, z=Math.cos(a)*.034*Math.min(1,w/.12)+rock; pos.push(x,y,z); c.set(Math.abs(x)<.022?'#8a5a34':u>.80&&u<.835||u<.30&&u>.265?'#fff3da':u>.835?'#e9573f':u<.265?'#1f8f8c':'#f7dfa8'); if (Math.abs(Math.abs(x)-.13)<.014&&u<.8&&u>.3) c.set('#e9573f'); col.push(c.r,c.g,c.b); if (i<N) { const p=i*M+j, q=i*M+(j+1)%M; idx.push(p,q,p+M,q,q+M,p+M); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); const f=new THREE.ExtrudeGeometry(new THREE.Shape([[0,0],[.18,0],[.10,.2],[.02,.24]].map(p=>new THREE.Vector2(...p))),{ depth:.012,bevelEnabled:false }).rotateY(-Math.PI/2).rotateX(-Math.PI/2).translate(0,-1.05,-.03); return join([[g,null,{ gloss:.9 }],[f,'#23303a',{ gloss:.5 }]]);
}
/* Zeeschildpad: schild met hoornplaten, vier vinnen en een kop met een snavel. Kijkt naar +z, ongeveer een meter lang. */
function turtle() {
  const L=[], c=new THREE.Color(), dark=new THREE.Color('#3b3a22'), mid=new THREE.Color('#86743a'), pale=new THREE.Color('#d9bd72'), n=44, m=18, pos=[], col=[], idx=[];
  const plates=[]; for (let i=0; i<5; i++) plates.push([0,.34-i*.165]); for (let i=0; i<4; i++) for (const s of [-1,1]) plates.push([s*.215,.27-i*.175]); 
  for (let j=0; j<=m; j++) for (let i=0; i<n; i++) { const a=i/n*tau, q=j/m, r=Math.sin(q*Math.PI/2), wide=.36*(1+.10*Math.cos(a)), long=Math.cos(a)>0?.45:.52, x=Math.sin(a)*r*wide, z=Math.cos(a)*r*long; let d=9, e=9; for (const [u,v] of plates) { const k=Math.hypot((x-u)*1.02,z-v); if (k<d) { e=d; d=k; } else if (k<e) e=k; } const edge=smooth(.055,.012,e-d), rim=q>.86; pos.push(x,.27*Math.cos(q*Math.PI/2)**.8-.012*edge+(rim?.0:0),z); c.copy(mid).lerp(pale,.55*noise(x*26,2,z*26)*smooth(.13,.02,d)+.15).lerp(dark,rim?.35+.6*smooth(.2,.0,Math.abs(Math.sin(a*12.5))):edge*.85); col.push(c.r,c.g,c.b); if (j<m) { const p=j*n+i, o=j*n+(i+1)%n; idx.push(p,p+n,o,o,p+n,o+n); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); L.push([g,null,{ gloss:.55 }]);
  const b=new Body('#7f8a55',.03); b.ball([0,-.02,-.02],[.33,.07,.45],{ c:'#d9cd98' }).limb([0,.02,.38],[0,.07,.56],.075,.07).ball([0,.095,.63],[.078,.074,.105]).ball([0,.075,.715],[.045,.042,.045],{ c:'#a9a86c' }); b.ball([0,.045,.70],[.05,.02,.06],{ c:'#d9cd98',k:.015 });
  for (const s of [-1,1]) { b.tube([[s*.24,.0,.27],[s*.44,-.01,.30],[s*.62,-.045,.14],[s*.72,-.07,-.06]],[.06,.052,.038,.014]); b.ball([s*.5,-.03,.19],[.17,.018,.085],{ rot:[0,s*.75,0],k:.02 }); b.ball([s*.3,-.03,-.44],[.13,.02,.075],{ rot:[0,s*-.7,0],k:.03 }); } b.limb([0,-.01,-.5],[0,-.03,-.62],.03,.008);
  b.rough((x,y,z)=>.006*(noise(x*42,y*42,z*42)-.5)); const skin=b.build({ cell:.025,box:[-.80,-.13,-.70,.80,.24,.82],shade:.6 }), K=skin.attributes.color, P=skin.attributes.position; for (let i=0; i<K.count; i++) { const k=.62+.65*smooth(.40,.62,noise(P.getX(i)*24,P.getY(i)*24,P.getZ(i)*24)); if (P.getY(i)>-.05) K.setXYZ(i,K.getX(i)*k,K.getY(i)*k,K.getZ(i)*k); } L.push([skin,null,{ gloss:.4 }]);
  for (const s of [-1,1]) L.push([new THREE.SphereGeometry(.017,10,8).translate(s*.066,.115,.665),'#14120e',{ gloss:1 }]); return join(L);
}
function rooster() {
  const b=new Body('#b5532c',.04); b.ball([0,.25,0],[.105,.115,.16]).limb([0,.29,.08],[0,.47,.13],.075,.045,{ k:.05,c:'#e08a35' }).ball([0,.5,.145],[.045,.045,.05],{ c:'#d9782f' });
  for (let i=0; i<6; i++) { const s=(i-2.5)*.018; b.tube([[s,.29,-.1],[s*1.6,.44+.02*(i%3),-.2],[s*2.2,.42+.03*(i%3),-.32],[s*2.6,.28+.05*(i%3),-.38-.02*(i%2)]],[.035,.028,.022,.008],{ c:i%2?'#1f5a52':'#27403f',k:.015 }); }
  const L=[[b.build({ cell:.022,box:[-.2,.08,-.46,.2,.6,.26],shade:.6 }),null,{ gloss:.35 }]]; for (let i=0; i<4; i++) L.push([new THREE.SphereGeometry(.021,8,6).translate(0,.555-.004*i*i,.185-i*.028),'#d8352f']);
  L.push([new THREE.SphereGeometry(.02,8,6).scale(.8,1.4,.8).translate(0,.462,.185),'#d8352f'],[new THREE.ConeGeometry(.017,.055,8).rotateX(1.6).translate(0,.498,.212),'#f0c04c']); for (const s of [-1,1]) L.push([new THREE.SphereGeometry(.0085,8,6).translate(s*.034,.512,.172),'#1a1210',{ gloss:1 }],[new THREE.CylinderGeometry(.009,.009,.16,6).translate(s*.045,.08,.01),'#e0a83c'],[new THREE.BoxGeometry(.045,.014,.09).translate(s*.045,.005,.02),'#e0a83c']); return join(L);
}
// Klimop en een waterlelie.
const ivy=()=>{ const s=new THREE.Shape(); s.moveTo(0,0); s.bezierCurveTo(.09,-.03,.13,.05,.085,.11); s.bezierCurveTo(.07,.15,.02,.17,0,.21); s.bezierCurveTo(-.02,.17,-.07,.15,-.085,.11); s.bezierCurveTo(-.13,.05,-.09,-.03,0,0); const g=new THREE.ShapeGeometry(s,3), p=g.attributes.position, col=[]; for (let i=0; i<p.count; i++) { p.setZ(i,.05*Math.sin(p.getY(i)*14)-1.6*p.getX(i)**2); const k=.62+.38*Math.min(1,Math.abs(p.getX(i))*14); col.push(k,k,k); } g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals(); return g; };
const lily=()=>{ const L=[[new THREE.CircleGeometry(.36,22,.2,tau-.5).rotateX(-Math.PI/2).translate(0,.02,0),'#5fae57'],[new THREE.RingGeometry(.33,.365,22,1,.2,tau-.5).rotateX(-Math.PI/2).translate(0,.026,0),'#a5cf6a']]; for (let k=0; k<12; k++) { const a=k/6*tau+(k>5?.45:0), up=k>5?.95:.45; L.push([new THREE.SphereGeometry(1,5,3).scale(.035,.018,.10).translate(0,0,.09).rotateX(-up).rotateY(a).translate(.05,.05,0),k>5?'#ffe3ea':'#f59ab8']); } L.push([new THREE.SphereGeometry(.03,7,5).translate(.05,.08,0),'#ffd24a']); return join(L); };

let shapes;
export function ranch(root,kit) {
  const { group,mesh }=kit, scene=root.parent, u=shared(); for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o);
  const hemi=new THREE.HemisphereLight('#d8f1ea','#4d6b45',1.6), sun=new THREE.DirectionalLight('#fff0cf',3.4), lamp=new THREE.PointLight('#ffb25e',9,7,1.7); scene.add(hemi,sun,sun.target);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0008; sun.shadow.normalBias=.04; sun.shadow.radius=4; Object.assign(sun.shadow.camera,{ left:-9.5,right:9.5,top:8.5,bottom:-7,near:1,far:45 }); sun.shadow.autoUpdate=false;
  shapes??={ house:cottage(),glass:glass(),board:longboard(),turtle:turtle(),rooster:rooster(),ivy:ivy(),lily:lily(),trunk:trunk(),...Object.fromEntries(Object.entries(PLANTS).map(([k,f])=>[k,f()])) };
  const S=shapes, world=group(root), skin=matte({ roughness:.62 }); let renderer; scene.onBeforeRender=(r,s,cam)=>{ if (!renderer) { renderer=r; r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; } if (cam.far<1600) { cam.far=1600; cam.updateProjectionMatrix(); } };
  sky(root,u); const cliffs=pali(world,u), bow=rainbow(world,u); bow.mesh.position.set(-19,-14,-52); bow.mesh.rotation.y=.3; bow.mesh.scale.setScalar(1.0); const soil=ground(world,u), pond=water(root,u), shower=rain(world,u);

  /* ---------- huis, met mos dat van bovenaf groeit ---------- */
  const home=group(world), base=group(home,0,UP,0), moss={ value:0 }, old=matte({ roughness:.62,side:2 }), bend=old.onBeforeCompile; old.onBeforeCompile=s=>{ bend(s); s.uniforms.moss=moss; s.uniforms.grain=u.grain; s.vertexShader='varying vec3 vAt, vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position; vUp=normal;'); s.fragmentShader='varying vec3 vAt, vUp; uniform float moss; uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n { float n=texture2D(grain,vAt.xz*.13+vAt.y*.05).b*.6+texture2D(grain,vAt.xz*.5+vAt.y*.3).r*.4, k=smoothstep(.0,.16,moss*1.05-n*.95+.10*vUp.y-.10+(vAt.y<1.?.12:0.)); vec3 g=mix(vec3(.045,.13,.03),vec3(.20,.36,.06),texture2D(grain,vAt.xz*1.7+vAt.y).g); diffuseColor.rgb=mix(diffuseColor.rgb,g,k*(.35+.65*clamp(vUp.y*1.6,0.,1.))); }'); }; old.customProgramCacheKey=()=>'mos';
  const house=mesh(base,S.house,old); house.castShadow=house.receiveShadow=true; const pane=new THREE.MeshBasicMaterial({ vertexColors:true }); mesh(base,S.glass,pane); base.add(lamp); lamp.position.set(0,2.35,2.2);
  const bird=mesh(base,S.rooster,skin); bird.castShadow=true; const board=mesh(world,S.board,matte({ roughness:.5 })); board.castShadow=true; const honu=mesh(world,S.turtle,skin); honu.castShadow=honu.receiveShadow=true;

  /* ---------- begroeiing ---------- */
  const spots=(n,seed,pick,size=[.7,.6],reach=15,deep=22)=>{ const out=[]; for (let i=0; out.length<n&&i<n*30; i++) { const f=k=>rnd(i*13.7+seed*91+k*5.3), z=10.2-deep*f(2)**.85, x=(f(1)*2-1)*(reach*.62+.38*(10-z)); if (Math.abs(x)<4.0&&z>-3.5&&z<3.8||Math.abs(x)<1.5&&z>=3.8&&z<6.2) continue; const h=land(x,z); if (!pick(x,z,h,f(3))) continue; out.push([x,h-.03,z,f(4)*tau,size[0]+size[1]*f(5),new THREE.Color().setHSL(.24+.1*f(7),.25,.80+.16*f(6)).getStyle()]); } return out; };
  const near=(x,z)=>z>4.4&&Math.abs(x)<5.5;
  const P={ tuft:kind(world,u,S.tuft,spots(900,1,(x,z,h)=>h>-.22&&z>-5,[.8,.7],11,15),{ sway:.2 }), fern:kind(world,u,S.fern,spots(84,2,(x,z,h,r)=>h>-.12&&!near(x,z)&&(z<4||z>8.6||Math.abs(x)>5)),{ sway:.03 }), taro:kind(world,u,S.taro,spots(34,3,(x,z,h)=>(z<-3.6||Math.abs(x)>5.4)&&z<7),{ sway:.02,shadow:true }), ti:kind(world,u,S.ti,spots(26,4,(x,z)=>Math.abs(x)>3.9&&Math.abs(x)<8&&z<3.4&&z>-3.6,[.8,.5]),{ sway:.03,shadow:true }), banana:kind(world,u,S.banana,[[-5.6,0,-2.6,.4,1.15],[5.3,0,-3.4,1.7,1.2],[-8.2,0,-4.6,2.6,1.35],[8.8,0,-3.0,.9,1.2],[6.8,0,-6.5,2.2,1.4]].map(([x,,z,a,s])=>[x,land(x,z)-.05,z,a,s]),{ sway:.012,shadow:true }) };
  const wood=[]; for (let i=0; i<900&&wood.length<130; i++) { const z=-6.2-30*rnd(i*7+1)**1.2, x=(rnd(i*3+5)*2-1)*(12-z*.75); if (z>-9.5&&Math.abs(x)<5.2) continue; wood.push([x,land(x,z)-.35,z,2.9+2.3*rnd(i*5)-z*.085,Math.floor(3*rnd(i*11)),.82+.34*rnd(i*13)]); } wood.sort((p,q)=>q[2]-p[2]); const jungle=thicket(world,u,wood);
  const PALM=[[-6.3,-1.5,1.05,2.8],[-8.6,-5.2,1.35,.5],[6.7,-1.9,1.0,-.35],[9.6,-6.6,1.4,2.6],[3.4,-7.5,1.5,1.2]].map(([x,z,s,a])=>[x,land(x,z)-.1,z,a,s]); const stems=kind(world,u,S.trunk,PALM,{ sway:0,shadow:true }), tops=kind(world,u,S.palm,PALM.map(([x,y,z,a,s])=>[x+.9*s*Math.cos(a),y+5.95*s,z-.9*s*Math.sin(a),a,s]),{ sway:.012,shadow:true });
  // Klimop: eerst langs de stijlen, dan over de leuning en de dakrand, ten slotte over de wanden.
  const vines=[]; for (let i=0; i<520; i++) { const q=rnd(i*3+1), a=rnd(i*5+2), b=rnd(i*7+3), leaf=['#3f8a3a','#5aa345','#2f7038','#79b64c'][i%4]; if (i%4===0) { const x=[-3.2,-1.15,1.15,3.2][Math.floor(a*4)]; vines.push([x+.09*Math.cos(b*tau),.7+1.8*q,3.12+.09*Math.sin(b*tau),b*tau,.9+.5*a,leaf,.3-b,q]); } else if (i%4===1) vines.push([(a*2-1)*3.55,2.66-.62*b*b,3.47+.03*q,(b-.5)*1.2,1+.6*q,leaf,Math.PI-.25,.35+.4*q]); else if (i%4===2) { const s=a>.5?1:-1; vines.push([s*3.27,.7+2.3*b*b,-2.7+3.9*q,s*Math.PI/2,1+.6*a,leaf,-.1,.4+.5*b]); } else vines.push([(a*2-1)*3.4,2.7+.42*b,3.42-1.9*b,(q-.5)*2,1+.6*q,leaf,-1.2,.45+.5*q]); } vines.sort((p,q)=>p[7]-q[7]); const vine=kind(base,u,S.ivy,vines,{ sway:0 });
  const roofs=[]; for (let i=0; i<60; i++) { const [a,b,c,d]=ROOF[i%5===4?1:i%3?0:4], q=rnd(i*3+7), w=.08+.84*rnd(i*5+3), p=V(...a).lerp(V(...b),w).lerp(V(...c).lerp(V(...d),w),q*.94+.03); if (p.z>-.4&&Math.abs(p.x-.35)<1.35) continue; roofs.push([p.x,p.y+.01,p.z,i*2.4,.45+.55*rnd(i*9)]); } const sprout=kind(base,u,S.fern,roofs,{ sway:.04 }), shoot=kind(base,u,S.banana,[[-1.2,4.55,-.55,.6,.72]],{ sway:.02 });
  const pads=[]; for (let i=0; i<400&&pads.length<30; i++) { const z=9.6-7.5*rnd(i*3+2), x=(rnd(i*7+4)*2-1)*(6+.4*(10-z)); if (Math.abs(x)<4.4&&z<4.9||Math.abs(x)<1.4&&z<7||Math.hypot(x+1.15,z-6.55)<1.75||pads.some(p=>Math.hypot(p[0]-x,p[2]-z)<.72)) continue; pads.push([x,0,z,i*1.9,.8+.6*rnd(i*5)]); } const floats=group(world), lilies=kind(floats,u,S.lily,pads,{ sway:0 });
  // Water dat van de dakrand druipt.
  const drip={ value:0 }, eave=(()=>{ const pos=[], seed=[], idx=[], n=150; for (let i=0; i<n; i++) { const x=(i/n*2-1)*3.6; for (const s of [-1,1]) for (const e of [0,1]) { pos.push(x+s*.009,e*.2,3.47); seed.push(rnd(i*3),rnd(i*7)); } const p=i*4; idx.push(p,p+1,p+2,p+1,p+3,p+2); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('seed',new THREE.Float32BufferAttribute(seed,2)); g.setIndex(idx); return mesh(base,g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,uniforms:{ time:u.time,drip },vertexShader:'attribute vec2 seed; uniform float time, drip; varying float a; void main(){ float t=fract(time*(.9+.5*seed.x)+seed.y*9.); vec3 p=position; p.y=2.58-t*t*2.6+position.y*(.3+1.4*t); a=step(seed.x,drip)*(1.-.4*t); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',fragmentShader:'varying float a; void main(){ gl_FragColor=vec4(.92,1.,.98,a*.55); }' })); })(); eave.frustumCulled=false; eave.renderOrder=5;
  pond.hide.push(P.tuft.mesh,P.ti.mesh,P.fern.mesh,P.taro.mesh,vine.mesh,shower.mesh,eave,bow.mesh,lilies.mesh);

  let want=.12, now=.12, first=true, was=-1, beat=0, idle=true, glow; const flat=new THREE.Quaternion(), stand=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.30,.12,-.05)), lie=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,1.15));
  return {
    height:9.9,width:9.5,dir:[.44,.17,1],look:[.1,2.95,.6],halo:'#9fe8da',
    set(n) { idle=!n; want=n?Math.log10(n):.32; if (first) now=want; },
    update(t,dt) {
      glow??=scene.children.find(o=>o.isSprite); if (glow) glow.visible=false;
      now+=(want-now)*(first?1:glide(dt,3)); if (Math.abs(want-now)<.002) now=want; u.time.value=t; const x=now, W=read(LEVEL,x), lift=Math.max(0,W-read(DRAFT,x)), free=smooth(0,.4,lift), down=-lift-1.75*smooth(4.5,6.2,x);
      world.position.y=down; pond.mesh.position.y=W+down; u.level.value=W; pond.mesh.visible=W>-.5; pond.deep.value=W>12?3:0;
      if (now!==was||first) {
        was=now; u.gloom.value=smooth(.3,3.4,x)*(1-.35*smooth(5,7,x)); u.sea.value=smooth(3.6,5.6,x); hemi.intensity=mix(1.7,1.75,u.gloom.value); sun.intensity=mix(3.6,1.5,u.gloom.value); bow.show.value=(1-smooth(.35,1.3,x))*(idle&&want===now?.0:1); bow.mesh.visible=bow.show.value>.01;
        shower.much.value=pond.pour.value=mix(.10,1,smooth(-.2,3.2,x)); shower.floor.value=Math.max(-.15,W); drip.value=smooth(.1,3.6,x); cliffs.open.value=mix(.12,1,smooth(.4,3.3,x)); lamp.intensity=pane.color.r=1; const lit=1-smooth(4.3,5.3,x); lamp.intensity=mix(4,13,u.gloom.value)*lit; pane.color.setScalar(mix(.16,mix(.85,1.15,u.gloom.value),lit));
        const g=smooth(.2,3.5,x), big=.74+.62*g, gone=x<4.6; P.tuft.show(gone?mix(.72,1,g):0,.8+.6*g); P.fern.show(gone?mix(.22,1,g):0,big); P.taro.show(gone?mix(.25,1,g):0,big); P.ti.show(gone?mix(.4,1,g):0,big); P.banana.show(gone?mix(.65,1,smooth(.2,3.6,x)):0,.72+.5*g); jungle.show(x<6.3,.86+.34*g); stems.show(x<6?1:0); tops.show(x<6?1:0,.86+.24*g);
        moss.value=smooth(1.3,4.8,x)*.95; vine.show(smooth(1.3,4.0,x),.55+.35*smooth(1.3,5,x)); sprout.show(smooth(1.6,4.6,x),.6+.7*smooth(2,6,x)); shoot.show(smooth(3.4,5.2,x)>0?1:0,Math.max(.001,smooth(3.4,6.2,x))); lilies.show(smooth(1.4,3.6,x)*(1-smooth(5.2,6.0,x)),.5+.6*smooth(1.4,4.2,x)); cliffs.group.visible=x<8.6; soil.visible=x<5.9;
        const roost=x>3.05; bird.position.set(roost?.85:-2.3,roost?4.76:1.48,roost?-.75:3.12); bird.rotation.y=roost?.9:.5; bird.scale.setScalar(roost?1.25:1.15);
        sun.target.position.set(0,1.6,.5); sun.position.copy(sun.target.position).addScaledVector(SUN,22); sun.shadow.needsUpdate=true;
      }
      const roll=free*(1-.6*smooth(5,6.5,x)); home.position.y=lift+roll*.05*Math.sin(t*1.0); home.rotation.set(roll*(.02+.016*Math.sin(t*.8+1)),roll*.10*Math.sin(t*.17),roll*(.035+.022*Math.sin(t*.7))); shower.lift.value=lift+UP; floats.position.y=W+.012*Math.sin(t*1.1);
      // De plank staat tegen de leuning en gaat drijven zodra er genoeg water staat; daarna dobbert hij naast het huis.
      const f=smooth(-.22,.06,W), gy=land(-2.35,3.95); board.position.set(mix(-2.35,-1.15,f),mix(gy+1.36,W+.05+.02*Math.sin(t*1.2),f)+.35*Math.sin(f*Math.PI)*0,mix(3.92,6.55,f)); board.quaternion.copy(stand).slerp(lie,f); if (f>.9) { flat.setFromEuler(new THREE.Euler(.03*Math.sin(t*1.1),.12*Math.sin(t*.23),.03*Math.sin(t*.9))); board.quaternion.premultiply(flat); } board.visible=x<6.4;
      // De schildpad komt aanzwemmen en klimt bij heel gekke gokken op het dak.
      const s=smooth(3.05,4.7,x), climb=smooth(5.5,6.5,x); honu.visible=x>3.05; honu.position.set(mix(mix(11,3.4,s),.35,climb),mix(W-.06+.03*Math.sin(t*.9),lift+UP+3.74,climb),mix(mix(4.6,5.4,s),.78,climb)); honu.rotation.set(mix(.04*Math.sin(t*.9),.62,climb),mix(-1.15+.15*Math.sin(t*.31),.35,climb),0); honu.scale.setScalar(mix(1.15,1.85,climb));
      if (free>0&&dt&&++beat%4===0) sun.shadow.needsUpdate=true; first=false;
    },
  };
}
