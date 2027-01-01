/* Een astronaut in losse gewrichten: romp met helm, bovenarm, onderarm, dijbeen en onderbeen. Zo kan iedereen iets anders doen en kost een hele groep toch maar vijf tekenopdrachten.
   De voorkant is +z, +x is zijn linkerkant, de oorsprong ligt op de heupen. Maat: 1 is een meter. */
import * as THREE from 'three';
import { shine } from '../craft.js';
import { casting, lean, size } from './leanparts.js';
import { Clay, join, noise, orb } from '../clay.js';
import { slow } from '../slow.js';
import { HEX, shadows } from './optics.js';

const bake=lean({ round:.06,ball:[12,8,8,6],ring:[5,20],tube:5 });
const WHITE='#f3f1f4', GREY='#a9abb8', DARK='#3a3d4b', TINT=-1; // gloss -1: dit stuk krijgt de eigen kleur van de astronaut
const ARM=.285, FORE=.26, THIGH=.33, SHIN=.40, SHOULDER=V(.262,.47,0), HIP=V(.118,-.02,0);
function V(x=0,y=0,z=0) { return new THREE.Vector3(x,y,z); }
const fold=(f,a)=>(x,y,z)=>a*Math.sin(y*f+2.2*noise(x*7+3,y*4,z*7))*(.35+.65*noise(x*6,y*6+9,z*6));
const band=(r,y,h,c=WHITE)=>[new THREE.CylinderGeometry(r,r,h,16,1,true).translate(0,y,0),c,{ gloss:TINT }];

const torso=slow(function* () {
  const c=new Clay(WHITE,.07); c.ball([0,.02,-.005],[.205,.15,.17]).limb([0,.06,0],[0,.34,0],.178,.212).ball([0,.38,0],[.246,.19,.19]);
  for (const s of [-1,1]) c.ball([s*.222,.455,0],[.115,.115,.118],{ k:.06 }).ball([s*.115,-.03,0],[.13,.12,.14],{ k:.05 });
  c.rough(fold(62,.006)); yield; const skin=yield* c.sculpt({ cell:.056,box:[-.40,-.22,-.26,.40,.66,.26],shade:.7 }); yield;
  const kit=bake((g,{ box,disc,ring,curve,rod })=>{
    const n=shine(ring(g,GREY,0,.585,.005,.168,.026),.5); n.rotation.x=Math.PI/2; const m=ring(g,'#d6d6df',0,.625,.008,.176,.020); m.rotation.x=Math.PI/2;
    box(g,'#e9e7ec',0,.37,-.275,.42,.56,.20,.05); box(g,'#d4d3dc',0,.685,-.265,.36,.09,.17,.03); box(g,GREY,0,.22,-.382,.28,.16,.014,.006); for (const s of [-1,1]) box(g,GREY,s*.10,.47,-.382,.11,.14,.014,.006);
    box(g,'#e3e1e8',0,.345,.215,.235,.155,.085,.026); box(g,DARK,0,.375,.262,.17,.05,.012,.004); for (const [x,k] of [[-.06,'#e8483c'],[0,'#f2b93a'],[.06,'#3f8ae0']]) { const b=shine(disc(g,k,x,.312,.260,.017,.016,.017,8),.6); b.rotation.x=Math.PI/2; }
    for (const s of [-1,1]) { curve(g,s>0?'#7f9fd6':'#c8c9d4',[[s*.08,.30,.225],[s*.20,.20,.20],[s*.262,.26,.02],[s*.20,.33,-.19]],.019); const e=shine(disc(g,'#dcdbe3',s*.222,.815,.005,.052,.036,.046,12),.3); e.rotation.z=Math.PI/2; }
    const b=ring(g,GREY,0,.105,-.002,.197,.016); b.rotation.x=Math.PI/2; b.scale.set(1.03,.95,1);
  });
  yield; const visor=new THREE.SphereGeometry(1,20,14), frame=new THREE.TorusGeometry(.168,.020,5,26).scale(1.03,.93,1).translate(0,.812,.122);
  return join([[skin,null],[kit,null],[orb(0,.812,-.005,.229,.226,.226,undefined,20),'#f7f6f9',{ gloss:.45 }],[visor.scale(.183,.166,.170).translate(0,.812,.078),'#ffffff',{ gloss:1.5 }],[frame,'#dddce4',{ gloss:.3 }],
    [new THREE.BoxGeometry(.425,.05,.205).translate(0,.585,-.275),WHITE,{ gloss:TINT }]]);
});
const limb=(len,a,b,box,cell,more,f=70)=>slow(function* () { const c=new Clay(WHITE,.04); c.limb([0,0,0],[0,-len,0],a,b).ball([0,0,0],a*1.03); const extra=more(c)||[]; c.rough(fold(f,.0062)); yield; const g=yield* c.sculpt({ cell,box,shade:.6 }); return join([[g,null],...extra]); });
const upper=limb(ARM,.102,.090,[-.14,-.40,-.14,.14,.13,.14],.050,()=>[band(.107,-.135,.046)]);
const fore=limb(FORE-.05,.092,.074,[-.16,-.46,-.14,.16,.12,.17],.035,c=>{ const G={ c:'#6d7183',k:.022,edge:.012 }; c.ball([0,-FORE-.035,.008],[.046,.064,.062],G); for (let i=0; i<3; i++) c.limb([0,-FORE-.065,.040-i*.036],[-.0,-FORE-.128,.036-i*.030],.023,.020,{ ...G,k:.010 }); c.limb([0,-FORE-.01,.05],[0,-FORE-.060,.098],.023,.020,{ ...G,k:.014 });
  return [[new THREE.CylinderGeometry(.083,.083,.040,14).translate(0,-FORE+.030,0),GREY,{ gloss:.5 }],band(.086,-FORE+.062,.026)]; });
const thigh=limb(THIGH,.132,.112,[-.17,-.46,-.17,.17,.16,.17],.056,()=>[band(.134,-.205,.044)],60);
const shin=limb(SHIN-.14,.112,.098,[-.17,-.46,-.18,.17,.14,.28],.049,c=>{ c.ball([0,-.005,.045],[.088,.095,.085],{ c:'#dedde5',k:.03,edge:.02 }); const B={ c:'#8f93a6',k:.03,edge:.014 }; c.limb([0,-SHIN+.13,0],[0,-SHIN+.08,.01],.098,.098,B).ball([0,-SHIN+.070,.085],[.096,.068,.128],B); c.slab([0,-SHIN+.022,.045],[.185,.046,.325],.02,{ c:'#565a6c',k:.012,edge:.006 }); return []; },66);
// De schaduw komt van een handvol simpele vormen; die zijn onzichtbaar en kosten bijna niets.
const pipe=(len,a,b)=>new THREE.CylinderGeometry(a,b,len,7).translate(0,-len/2,0), ROUGH=[()=>[orb(0,.03,0,.20,.15,.17,undefined,8),orb(0,.34,0,.27,.24,.20,undefined,8),orb(0,.81,0,.225,.225,.225,undefined,12),new THREE.BoxGeometry(.42,.60,.20).translate(0,.39,-.275)],()=>[pipe(ARM,.10,.088)],()=>[pipe(FORE+.11,.09,.055)],()=>[pipe(THIGH,.13,.11)],()=>[pipe(SHIN,.11,.10),new THREE.BoxGeometry(.18,.13,.31).translate(0,-SHIN+.065,.05)]];
const shapes=[], shape=i=>shapes[i]??=(()=>{ const g=PARTS[i](), from=size(g); return { g:join([[g,null],...ROUGH[i]().map(q=>[q,WHITE])]),from }; })();
export const PARTS=[torso,upper,fore,thigh,shin];

/* Wit pak met kreukels en een gouden vizier waarin de maan, de zwarte lucht en de zon spiegelen. */
export function suit({ bake=false }={}) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.72 }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r);
    s.vertexShader='attribute float aGloss; varying float vG; varying vec3 vLp;\n'+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
      #ifdef USE_INSTANCING_COLOR
      if (aGloss>-.5) vColor.rgb=color.rgb; else vColor.rgb=instanceColor.rgb;
      #endif
      vG=aGloss; vLp=position;`);
    s.fragmentShader=`varying float vG; varying vec3 vLp; ${HEX}\n`+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.74,.26,clamp(vG,0.,1.)); float visor=step(1.2,vG); if (visor>.5) { roughnessFactor=.12; diffuseColor.rgb=vec3(.10,.055,.012); }')
      .replace('#include <opaque_fragment>',`if (visor>.5) { vec3 nw=inverseTransformDirection(normal,viewMatrix), vw=inverseTransformDirection(normalize(vViewPosition),viewMatrix), q=reflect(-vw,nw); float h=q.y;
          vec3 land=mix(hex(214.,160.,84.),hex(120.,70.,26.),smoothstep(0.,-.75,h)), dark=mix(hex(96.,48.,16.),hex(24.,12.,10.),smoothstep(.0,.35,h)), g=mix(dark,land,smoothstep(.025,-.025,h+.03*sin(q.x*9.)));
          vec3 e=normalize(vec3(.50,.52,.72)); g+=hex(92.,170.,235.)*smoothstep(.975,.982,dot(q,e))*.8; float s1=dot(q,normalize(vec3(-.62,.55,.56))); g+=vec3(1.,.90,.66)*(smoothstep(.986,.993,s1)*2.2+.45*pow(max(s1,0.),14.)); float fr=pow(1.-max(0.,dot(nw,vw)),3.); outgoingLight=g*1.15+hex(255.,190.,90.)*fr*.55+outgoingLight*.25; }
        else { float fr=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.); outgoingLight+=vec3(.20,.30,.62)*fr*.22; }
        #include <opaque_fragment>`);
    if (bake) s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','gl_FragColor.rgb=sqrt(clamp(gl_FragColor.rgb,0.,1.));'); };
  m.customProgramCacheKey=()=>'ruimtepak'+bake; return m;
}

/* ---------- houdingen ---------- : armen [naar voren, opzij, draai, elleboog], benen [naar voren, opzij, knie]. lean: [voorover, opzij]. w loopt met de tijd mee. */
const S=Math.sin;
export const POSES=[
  w=>({ lean:[-.05,-.04],R:[.10,2.55+.10*S(w*3),-1.57,.55+.35*S(w*6)],L:[.18,.28,0,.35],r:[.05,.10,.05],l:[-.05,.12,.05] }),                                       // zwaaien
  w=>{ const k=Math.abs(S(w*1.1)); return { up:.55*k+.10,lean:[.10,0],R:[.5,1.15+.5*k,0,.5],L:[.5,1.15+.5*k,0,.5],r:[.9-.5*k,.16,1.35-.5*k],l:[.35-.2*k,.14,1.05-.4*k] }; },  // springen
  w=>({ lean:[.50+.10*S(w*1.6),0],R:[1.05,-.10,0,.95+.2*S(w*1.6)],L:[1.25,.02,0,.25],r:[.25,.20,.55],l:[1.00,.20,.90],hold:'shovel' }),                            // scheppen
  w=>({ lean:[-.55,0],R:[-.75,.35,0,.05],L:[-.75,.35,0,.05],r:[.95,.10,.15],l:[1.25,.08,1.10+.08*S(w*2)],sit:1 }),                                                     // zonnebaden
  ()=>({ lean:[.06,0],R:[1.35,-.20,.3,1.25],L:[1.35,-.20,.3,1.25],r:[.30,.16,.25],l:[-.12,.16,.10],hold:'camera' }),                                               // een foto maken
  w=>({ lean:[.12,.03*S(w*2)],R:[.55*S(w*2),.24,0,.55],L:[-.55*S(w*2),.24,0,.55],r:[-.42*S(w*2)+.1,.07,.35+.3*S(w*2)],l:[.42*S(w*2)+.1,.07,.35-.3*S(w*2)] }),         // wandelen
  w=>({ up:0,lean:[3.14+.07*S(w*2.2),.05*S(w*1.7)],R:[.02,2.95,0,.05],L:[.02,2.95,0,.05],r:[.45+.1*S(w*2),.25,.5],l:[-.25-.1*S(w*2),.25,.35] }),                      // op zijn handen staan
  w=>({ lean:[-.10,0],R:[.0,2.45+.12*S(w*5),0,.25],L:[.0,2.45-.12*S(w*5),0,.25],r:[.05,.30,.10],l:[.05,.30,.10],up:.05+.05*S(w*5) }),                                   // juichen
  w=>({ lean:[.42,0],R:[1.15,.05,0,.55+.12*S(w*2)],L:[.55,.25,0,.95],r:[1.45,.16,1.75],l:[.05,.12,1.62],hold:'rock' }),                                            // een steen bekijken
  w=>({ lean:[-.04,.02],yaw:.5,R:[.05,1.72+.05*S(w*2),0,.06],L:[.2,.55,-.9,1.35],r:[.0,.12,.05],l:[.06,.14,.08] }),                                                  // kijk, de aarde
  w=>({ lean:[-1.50,0],R:[-.1,2.35,0,1.2],L:[-.1,2.35,0,1.2],r:[.05,.16,.1],l:[.75,.10,1.35+.1*S(w*1.5)],sit:1 }),                                                  // languit liggen
  w=>({ up:.55+.10*S(w*1.3),lean:[1.25,.1*S(w)],R:[2.9,.25,0,.1],L:[2.9,.25,0,.1],r:[-.15,.10,.3+.1*S(w*2)],l:[.10,.10,.15] }),                                       // zweven als een held
  w=>({ lean:[.02,.16*S(w*3)],R:[.5,1.1+.5*S(w*3),0,1.3],L:[.5,1.1-.5*S(w*3),0,1.3],r:[.15,.20,.45+.2*S(w*3)],l:[.15,.20,.45-.2*S(w*3)] }),                         // dansen
  w=>({ lean:[1.05,0],R:[.95,.28,0,.1],L:[.95,.28,0,.1],r:[.90,.34,.10],l:[.90,.34,.10],up:0,yaw:.4*S(w) }),                                                          // bukken
  w=>({ lean:[.0,-.55+.06*S(w*2)],R:[.0,1.45,0,.1],L:[.0,1.45,0,.1],r:[.0,-.45,.05],l:[.15,1.15,.1] }),                                                                // op één been
  w=>({ lean:[.20,0],R:[1.45,.05,0,.15],L:[-.55,.45,0,.45],r:[1.0,.05,.35],l:[-.55,.08,.45],up:.10+.06*S(w*2) }),                                                      // een grote stap
];

const A=new THREE.Matrix4(), B=new THREE.Matrix4(), C=new THREE.Matrix4(), M=new THREE.Matrix4(), BODY=new THREE.Matrix4(), E=new THREE.Euler(), p=V(), q=V();
const rot=(m,x,y,z,o='XYZ')=>m.makeRotationFromEuler(E.set(x,y,z,o)), at=(m,x,y,z)=>{ m.elements[12]=x; m.elements[13]=y; m.elements[14]=z; return m; };
/* Een groep van hooguit most astronauten. put() geeft de plekken van de handen terug, voor wat ze vasthouden. */
export function troupe(parent,most,{ cast=true,material=suit() }={}) {
  const kit=PARTS.map((_,i)=>{ const m=casting(new THREE.InstancedMesh(shape(i).g,material,i?most*2:most),shape(i).from); m.frustumCulled=false; m.castShadow=cast; m.receiveShadow=cast; m.count=0; for (let j=0; j<(i?most*2:most); j++) m.setColorAt(j,new THREE.Color('#ffffff')); parent.add(m); return m; }), local=Array.from({ length:5 },()=>[new THREE.Matrix4(),new THREE.Matrix4()]), hands=[V(),V()];
  const LOW=[[0,1,-.34,.30],[0,.66,-.34,.30],[0,.05,-.36,.03],[0,-.10,-.06,.09],[0,.812,.02,.235]];
  return { kit,hands,
    put(i,x,y,z,yaw,pose,tint,size=1) {
      rot(BODY,pose.lean[0],0,pose.lean[1]); let low=1e3; const dip=(m,a,b,c,r=0)=>{ p.set(a,b,c).applyMatrix4(m); low=Math.min(low,p.y-r); };
      for (const [k,s,arm,leg] of [[0,-1,pose.R,pose.r],[1,1,pose.L,pose.l]]) {
        rot(A,-arm[0],0,0).premultiply(rot(C,0,0,s*arm[1])).multiply(rot(C,0,s*arm[2],0)); at(A,s*SHOULDER.x,SHOULDER.y,0); A.premultiply(BODY); local[1][k].copy(A);
        B.copy(A).multiply(at(rot(C,-arm[3],0,0),0,-ARM,0)); local[2][k].copy(B); hands[k].set(0,-FORE-.06,.02).applyMatrix4(B); dip(B,0,-FORE-.06,0,.07);
        rot(A,-leg[0],0,0).premultiply(rot(C,0,0,s*leg[1])); at(A,s*HIP.x,HIP.y,0).premultiply(BODY); local[3][k].copy(A);
        B.copy(A).multiply(at(rot(C,leg[2],0,0),0,-THIGH,0)); local[4][k].copy(B); dip(B,0,-SHIN,-.11); dip(B,0,-SHIN,.20); dip(B,0,0,0,.11); }
      for (const [a,b,c,r] of LOW.slice(1)) dip(BODY,a,b,c,r);
      rot(M,0,yaw+(pose.yaw||0),0); M.scale(q.set(size,size,size)); at(M,x,y-low*size+(pose.up||0)*size,z); hands[0].applyMatrix4(M); hands[1].applyMatrix4(M);
      kit[0].setMatrixAt(i,A.multiplyMatrices(M,BODY)); kit[0].setColorAt(i,tint); for (let j=1; j<5; j++) for (let k=0; k<2; k++) { kit[j].setMatrixAt(i*2+k,A.multiplyMatrices(M,local[j][k])); kit[j].setColorAt(i*2+k,tint); }
      return -low; },
    show(n) { kit.forEach((m,i)=>{ m.count=i?n*2:n; m.visible=n>0; m.instanceMatrix.needsUpdate=true; if (m.instanceColor) m.instanceColor.needsUpdate=true; }); } };
}
