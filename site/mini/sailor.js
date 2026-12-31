// Een oude Noorse visser die in zijn schommelstoel is ingedut, en zijn baard: losse lokken die op de kaak beginnen en samen verder groeien.
import * as THREE from 'three';
import { join, noise, orb, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { Body, frame, hand } from './anatomy.js';
import { smooth } from './diorama.js';
import { grit, shadows } from './optics.js';

export const tau=Math.PI*2, HEAD=[0,1.325,.050], BIG=1.30;
// Zijn hoofd is op zijn borst gezakt: groter, iets voorover en een tikje scheef.
const NOD=new THREE.Matrix4().compose(V(...HEAD),new THREE.Quaternion().setFromEuler(new THREE.Euler(.13,.02,-.075)),V(BIG,BIG,BIG)), BACK=NOD.clone().invert();
const mix=(a,b,k)=>a+(b-a)*k, up3=([x,y,z])=>V(x,y,z).applyMatrix4(NOD).toArray();
export const onHead=(x,y,z)=>V(x,y,z).applyMatrix4(NOD);

/* ---------- de man, met de zitting op zijn plek en de voorkant naar +z ---------- */
const SHOULDER=[.232,.975,-.085], ELBOW=[.375,.745,-.035], WRIST=[.345,.715,.245];
export function sailor() {
  const wool='#ffffff', O={ k:.05 };
  const t=new Body(wool,.05); t.ball([0,.76,-.05],[.262,.30,.20]).ball([0,.665,.065],[.245,.195,.185],{ k:.08 }).limb([-.15,.975,-.085],[.15,.975,-.085],.108,.108,{ k:.09 }).limb([0,1.00,-.07],[0,1.13,-.015],.135,.118,{ k:.05 }).limb([0,.56,-.03],[0,.50,-.03],.25,.235,{ k:.05 }); t.rough((x,y,z)=>.007*(noise(x*13,y*13,z*13)-.5));
  const arm=s=>{ const a=new Body(wool,.04), q=p=>[p[0]*s,p[1],p[2]]; a.limb(q([.17,.985,-.085]),q(SHOULDER),.098,.094).limb(q(SHOULDER),q(ELBOW),.090,.074).limb(q(ELBOW),q(WRIST),.074,.054).limb(q([.347,.716,.215]),q([.343,.712,.262]),.060,.058,{ k:.008 }); a.rough((x,y,z)=>.008*(noise(x*15,y*15,z*15)-.5)); return a.build({ cell:.0135,box:[s>0?.08:-.47,.60,-.24,s>0?.47:-.08,1.15,.34],shade:.85 }); };
  const parts=[t.build({ cell:.016,box:[-.36,.40,-.32,.36,1.27,.32],shade:.8 }),arm(1),arm(-1)], uv=[];
  // Het breipatroon loopt om de romp en om elke mouw.
  parts.forEach((g,i)=>{ const p=g.attributes.position; for (let j=0; j<p.count; j++) { const x=p.getX(j), y=p.getY(j), z=p.getZ(j); if (!i) uv.push(Math.atan2(x,z+.05)*.235,y); else { const s=i===1?1:-1, a=V(SHOULDER[0]*s,SHOULDER[1],SHOULDER[2]), e=V(ELBOW[0]*s,ELBOW[1],ELBOW[2]), w=V(WRIST[0]*s,WRIST[1],WRIST[2]), q=V(x,y,z), one=(A,B)=>{ const d=B.clone().sub(A), L=d.length(); d.divideScalar(L); const k=clamp(q.clone().sub(A).dot(d)/L,0,1); return [q.distanceTo(A.clone().addScaledVector(d,k*L)),k*L,d,A]; }, A=one(a,e), B=one(e,w), far=B[0]<A[0], [,k,d,o]=far?B:A, r=q.clone().sub(o); r.addScaledVector(d,-r.dot(d)); const X=V(0,0,1).cross(d).normalize(), Z=d.clone().cross(X); uv.push(Math.atan2(r.dot(X),r.dot(Z))*.075,1.02-k-(far?.30:0)); } } });
  const sweater=join(parts.map(g=>[g])); sweater.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  // Broek, dikke sokken en klompen.
  const b=new Body('#4b4238',.03), K=[.185,.555,.40], A=[.205,.17,.435]; b.ball([0,.53,-.04],[.215,.13,.18]).limb([.10,.545,.02],K,.108,.084,{ both:true }).limb(K,A,.082,.066,{ both:true }).rough((x,y,z)=>.010*(noise(x*12,y*10,z*12)-.5)+.004*Math.sin(y*70+noise(x*20,y*8,z*20)*9)*smooth(.42,.25,y));
  const s=new Body('#d9d0bf',.015); s.limb([.205,.25,.43],[.207,.10,.45],.062,.052,{ both:true }).limb([.205,.255,.43],[.205,.215,.432],.069,.069,{ both:true,k:.006,c:'#9c3b34',edge:.004 }).ball([.21,.075,.50],[.05,.045,.09],{ both:true }).rough((x,y,z)=>.0025*Math.sin(Math.atan2(Math.abs(x)-.206,z-.44)*22));
  const c=new Body('#c99a5c',.02); c.ball([.21,.055,.545],[.063,.060,.135],{ both:true }).ball([.21,.075,.675],[.040,.038,.040],{ both:true,k:.05 }).ball([.21,.045,.43],[.054,.052,.060],{ both:true }).ball([.21,.155,.47],[.058,.075,.095],{ both:true,cut:true,k:.015 });
  const skin='#eab092', H=new Body(skin,.01), h=s=>hand(H,frame([s*.342,.722,.268],[-s*.10,-.10,1],[0,-1,-.1]),s===1?-1:1,{ curl:[.34,.38,.42,.46],thumb:[.35,.45],size:1.08,stub:[s*.345,.716,.235] }); h(1); h(-1);
  // Het hoofd: een flinke neus, rode wangen en dichte ogen die lachen.
  const f=new Body(skin,.022), red='#d9795f'; f.ball([0,.01,0],[.118,.140,.128]).ball([0,-.085,.045],[.082,.062,.078],{ k:.03 }).ball([.068,-.030,.088],[.047,.040,.040],{ both:true,k:.02,c:'#e08d74',edge:.02 }).limb([.018,.050,.122],[.088,.040,.092],.021,.016,{ both:true,k:.018 }).ball([.055,.012,.124],[.028,.017,.018],{ both:true,cut:true,k:.012 }).ball([.053,.014,.104],[.029,.021,.022],{ both:true,k:.004,c:'#d8937a',edge:.004 })
    .limb([0,.032,.126],[0,-.016,.165],.019,.030,{ k:.014 }).ball([0,-.024,.176],[.036,.033,.033],{ k:.012,c:red,edge:.018 }).ball([.026,-.030,.155],[.020,.018,.022],{ both:true,k:.008,c:red,edge:.012 }).ball([.012,-.050,.168],[.008,.006,.008],{ both:true,cut:true,k:.004 }).ball([.122,-.015,-.012],[.020,.044,.030],{ both:true,k:.008,c:'#dc8f76',edge:.01 }).ball([.134,-.013,.004],[.010,.026,.014],{ both:true,cut:true,k:.008 })
    .ball([0,-.074,.115],[.036,.013,.018],{ k:.008,c:'#c96f5f',edge:.006 }).limb([.030,-.036,.140],[.062,-.072,.112],.0035,.003,{ both:true,cut:true,k:.012 }).limb([.092,.020,.092],[.112,.034,.066],.0022,.0015,{ both:true,cut:true,k:.006 }).limb([.092,.008,.092],[.114,.006,.064],.0022,.0015,{ both:true,cut:true,k:.006 }).rough((x,y,z)=>.0016*(noise(x*60,y*60,z*60)-.5));
  const head=[f.build({ cell:.0056,box:[-.165,-.165,-.145,.165,.165,.215],shade:.8 }).applyMatrix4(NOD)], lash=[-1,1].map(q=>[wire([[q*.027,.006,.1275],[q*.040,-.003,.1300],[q*.055,-.006,.1290],[q*.070,-.002,.1225],[q*.081,.008,.1130]].map(up3),.0026,6,20),'#4a2a22']);
  const mouth=[wire([[-.036,-.070,.128],[-.018,-.0765,.1345],[0,-.078,.1365],[.018,-.0765,.1345],[.036,-.070,.128]].map(up3),.0024,6,18),'#6e302a'];
  // De gebreide muts: omgeslagen rand, slap topje en een kwast.
  const m=new Body('#d79a35',.03); m.ball([0,.084,-.012],[.138,.118,.146]).limb([0,.15,-.03],[.075,.215,-.085],.095,.058,{ k:.05 }).limb([.075,.215,-.085],[.150,.165,-.115],.058,.034,{ k:.03 }).ball([0,-.055,-.01],[.21,.105,.21],{ cut:true,k:.008 }); m.rough((x,y,z)=>.0032*Math.sin(Math.atan2(x,z+.01)*44)+.0016*Math.sin(y*330));
  const brim=new Body('#2f5d6b',.015); for (let i=0; i<26; i++) { const a=i/26*tau, e=(i+1)/26*tau, q=a=>[Math.sin(a)*.137,.082-.012*Math.cos(a),-.010+Math.cos(a)*.146]; brim.limb(q(a),q(e),.030,.030,{ k:.006 }); } brim.rough((x,y,z)=>.0042*Math.sin(Math.atan2(x,z+.01)*52));
  const pom=new Body('#efe5d0',.01); pom.ball([.172,.125,-.118],[.042,.042,.042]); pom.rough((x,y,z)=>.013*(noise(x*95,y*95,z*95)-.35));
  const rest=join([[b.build({ cell:.0155,box:[-.32,.08,-.26,.32,.72,.54],shade:.8 })],[s.build({ cell:.0105,box:[-.30,.02,.33,.30,.34,.62],shade:.8 })],[c.build({ cell:.0115,box:[-.30,-.02,.34,.30,.20,.74],floor:0,shade:.8 }),null,{ gloss:.25 }],[H.build({ cell:.0078,box:[-.46,.62,.19,.46,.80,.50],shade:.85 })],...head.map(g=>[g,null,{ gloss:.12 }]),...lash,mouth,[m.build({ cell:.0088,box:[-.17,.02,-.18,.21,.30,.16],shade:.8 }).applyMatrix4(NOD)],[brim.build({ cell:.0082,box:[-.20,-.0,-.20,.20,.15,.20],shade:.8 }).applyMatrix4(NOD)],[pom.build({ cell:.0072,box:[.10,.06,-.19,.24,.19,-.04],shade:.7 }).applyMatrix4(NOD)]]);
  return { sweater,rest };
}
// Setesdal: luisjes op donkerblauw, met een sterrenrand over de borst.
export function knitwear() {
  const c=document.createElement('canvas'), W=384, H=768; c.width=W; c.height=H; const x=c.getContext('2d'), n=48, m=96, s=W/n, star=['1...1...1','.1..1..1.','..1.1.1..','...111...','111111111','...111...','..1.1.1..','.1..1..1.','1...1...1'];
  const on=(i,j)=>{ const u=i%12, v=j%12; if (j>=17&&j<=33) { if (j===17||j===33) return 2; if (j===18||j===32) return i%2?0:1; if (j===19||j===31) return 3; const q=j-21; return q>=0&&q<9&&u<9&&star[q][u]==='1'?1:u===10&&q%3===1?3:0; } if (j>78) return j%4<2?1:0; return (i%6===(j%8<4?0:3)&&j%4===0)?1:0; };
  for (let j=0; j<m; j++) for (let i=0; i<n; i++) { const k=on(i,j), q=.88+.12*rnd(i*31+j*7), C=[[36,56,82],[238,230,210],[190,70,56],[214,160,66]][k].map(v=>v*q|0); x.fillStyle=`rgb(${C.map(v=>v*.55|0)})`; x.fillRect(i*s,j*s,s,s); x.fillStyle=`rgb(${C})`; for (const e of [-1,1]) { x.beginPath(); x.ellipse(i*s+s/2+e*s*.22,j*s+s*.46,s*.24,s*.60,e*-.42,0,tau); x.fill(); } }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; t.repeat.set(1/.246,1/.492); t.offset.set(0,.16); return t;
}
export const rocker=()=>bake((g,{ rod,ball,box })=>{
  const w='#8a5632', d='#6d4023', S=(m,k=.35)=>shine(m,k), bend=(pts,r,c=w)=>S(g.add(new THREE.Mesh(wire(pts,r,9,pts.length*7),new THREE.MeshStandardMaterial({ color:c })))&&g.children[g.children.length-1]);
  for (const s of [-1,1]) { bend([[s*.30,.105,-.72],[s*.30,.045,-.45],[s*.30,.022,-.10],[s*.30,.030,.22],[s*.30,.080,.50]],.024); for (const [z0,z1,y] of [[-.30,-.22,.42],[.24,.20,.42]]) S(rod(g,d,[s*.30,.045,z0],[s*.27,y,z1],.022)); bend([[s*.30,.44,-.24],[s*.34,.66,-.30],[s*.32,.90,-.33],[s*.27,1.22,-.41],[s*.24,1.42,-.46]],.024,d); bend([[s*.335,.655,-.30],[s*.350,.672,-.05],[s*.350,.668,.18],[s*.345,.650,.31],[s*.345,.60,.345]],.026); S(rod(g,d,[s*.29,.44,.21],[s*.345,.645,.23],.018)); for (const z of [-.12,.05]) S(rod(g,d,[s*.29,.44,z],[s*.347,.655,z],.012)); }
  S(box(g,w,0,.425,-.02,.62,.045,.54,.03)); for (const y of [.18]) for (const z of [-.26,.22]) S(rod(g,d,[-.29,y,z],[.29,y,z],.014)); for (let i=0; i<7; i++) { const x=(i-3)*.072; S(rod(g,w,[x,.45,-.27],[x*.92,1.32,-.435],.010)); }
  bend([[-.27,1.40,-.455],[-.14,1.475,-.48],[0,1.50,-.485],[.14,1.475,-.48],[.27,1.40,-.455]],.042); bend([[-.27,1.32,-.44],[0,1.36,-.45],[.27,1.32,-.44]],.028); box(g,'#8f3a35',0,.468,-.02,.52,.05,.46,.024);
});

/* ---------- haar ----------
   Elke lok kent zijn hart (aCore), hoe ver hij langs de baard ligt (aAt) en waar hij ophoudt (aEnd). uReach is de lengte van de baard. */
export function tresses() {
  const pos=[], core=[], nor=[], col=[], at=[], end=[], tan=[], ang=[], own=[], idx=[];
  return {
    // path(k) geeft { p, s } voor k = 0..n; radius(s) de dikte; tone de kleur.
    lock(n,path,radius,tone,{ sides=5,stop=1e3,flat=1,vary=1 }={}) {
      const P=Array.from({ length:n+1 },(_,k)=>path(k)), T=V(), X=V(0,0,1), Y=V(), first=pos.length/3;
      for (let k=0; k<=n; k++) { T.copy(P[Math.min(n,k+1)].p).sub(P[Math.max(0,k-1)].p).normalize(); X.addScaledVector(T,-X.dot(T)); if (X.lengthSq()<1e-6) X.set(1,0,0).addScaledVector(T,-T.x); X.normalize(); Y.crossVectors(T,X); const { p,s }=P[k], r=radius(s,k/n);
        for (let j=0; j<sides; j++) { const a=j/sides*tau, c=Math.cos(a), q=Math.sin(a); pos.push(p.x+(X.x*c+Y.x*q)*r,p.y+(X.y*c+Y.y*q)*r*flat,p.z+(X.z*c+Y.z*q)*r); core.push(p.x,p.y,p.z); nor.push(X.x*c+Y.x*q,X.y*c+Y.y*q,X.z*c+Y.z*q); const t=tone(s,k/n); col.push(...t); at.push(s); end.push(stop); tan.push(T.x,T.y,T.z); ang.push(a); own.push(vary); if (k<n) { const u=first+k*sides+j, v=first+k*sides+(j+1)%sides; idx.push(u,v,u+sides,v,v+sides,u+sides); } } }
    },
    done() { const g=new THREE.BufferGeometry(), put=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n)); put('position',pos,3); put('normal',nor,3); put('color',col,3); put('aCore',core,3); put('aTan',tan,3); put('aAt',at,1); put('aEnd',end,1); put('aAng',ang,1); put('aOwn',own,1); g.setIndex(idx); return g; },
  };
}
const HAIR=`uniform float uReach,uTip; attribute vec3 aCore,aTan; attribute float aAt,aEnd,aAng,aOwn;
  // Dikke lokken komen pas als er een paar centimeter baard is; daarvoor zijn er alleen stoppels.
  float fullness(){ float lim=min(uReach*aOwn,aEnd), tap=min(uTip,max(.004,lim*.45)); return aAt<-.5?1.:sqrt(clamp((lim-aAt)/tap,0.,1.))*(aEnd>.1?smoothstep(.012,.075,uReach):1.); }\n`;
export function hairy(u,{ fine=1,key='haar' }={}) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.62 });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u,{ uGrit:{ value:grit() } });
    s.vertexShader=HAIR+'varying vec3 vTan; varying vec2 vLie; varying float vOut;\n'+s.vertexShader.replace('#include <begin_vertex>','float full=fullness(); vec3 transformed=mix(aCore,position,full); vTan=normalize(normalMatrix*aTan); vLie=vec2(aAng,aAt); vOut=full;');
    s.fragmentShader='uniform sampler2D uGrit; varying vec3 vTan; varying vec2 vLie; varying float vOut;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        if (vOut<.02) discard; vec2 w=vec2(vLie.x*.60,vLie.y*${(.55*fine).toFixed(3)}); vec4 a=texture2D(uGrit,w*vec2(1.,.55)), b=texture2D(uGrit,w*vec2(3.1,.8)+.37); float str=a.a*.45+b.g*.55; diffuseColor.rgb*=.62+.72*smoothstep(.28,.72,str); float strand=smoothstep(.35,.75,b.a*.5+a.g*.5);`)
      .replace('#include <emissivemap_fragment>',`vec3 tn=normalize(vTan+.25*(b.rgb-.5)), eye=normalize(vViewPosition); vec3 sunny=normalize((viewMatrix*vec4(.45,.75,.55,0.)).xyz), hv=normalize(sunny+eye); float th=dot(tn,hv), sheen=pow(max(0.,1.-th*th),40.)*(.35+.9*strand); float rimmy=pow(1.-abs(dot(normal,eye)),3.); totalEmissiveRadiance+=diffuseColor.rgb*(sheen*.42+rimmy*.12);`); };
  shadows(m); m.customProgramCacheKey=()=>key;
  const d=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking }); d.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader=HAIR+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=mix(aCore,position,fullness());'); }; d.customProgramCacheKey=()=>key+'schaduw';
  return [m,d];
}
const TONE=['#efe6d6','#cdbfa8','#fbf5e8','#a8967c'].map(c=>new THREE.Color(c)), tint=new THREE.Color();
export const shadeOf=(i,s,scale=1)=>{ tint.copy(TONE[0]).lerp(TONE[1],smooth(.35,.75,noise(i*3.7,s*.9/scale,2))).lerp(TONE[2],smooth(.5,.8,noise(i*1.9,s*1.7/scale,8))).lerp(TONE[3],(i%7===3?.55:.18)*smooth(.45,.8,noise(i*5.1,s*.5/scale,5))); return [tint.r,tint.g,tint.b]; };

/* De baard binnen. way(s) geeft hart, opzij en omhoog van de streng; seat zet een punt van de man in de kamer. */
export function beardNear(way,seat,total) {
  const T=tresses(), jaw=(az,el)=>{ // een plek op de kaak: az opzij, el van de wang (0) naar onder de kin (1)
    const y=mix(-.028-.034*smooth(.75,.0,Math.abs(az)),-.150,el), a=az*(1-.25*el), r=Math.sqrt(Math.max(.02,1-(y/.150)**2)); const x=Math.sin(a)*(.119*r+.006), z=Math.cos(a)*(.130*r+.004)+.022*smooth(-.04,-.1,y)*Math.cos(a), n=V(Math.sin(a),-.25-.9*el,Math.cos(a)).normalize(); return [V(...up3([x,y,z])),n]; };   // de richting blijft die van de kamer
  const flow=(root,n,s,stiff)=>{ const o=.030*Math.sin(Math.min(1,s/.09)*1.57)*stiff; return V(root.x+n.x*(o+s*.10),root.y+n.y*o-Math.max(0,s-.012)*.86,root.z+n.z*o+s*.16); };
  const make=(i,az,el,len,rad,wide,sides,step)=>{ const [root,n]=jaw(az,el), a0=i*2.39996, r0=Math.sqrt((i*.618034)%1)*wide, ph=rnd(i)*tau, fr=10+7*rnd(i+4), grid=[0,.004,.010,.018,.034,.055,.085,.12,.16,.205,.25,.30]; while (grid[grid.length-1]<len) grid.push(grid[grid.length-1]+(grid[grid.length-1]<1.6?.05:step));
    const lead=az*.075;
    T.lock(grid.length-1,k=>{ const s=grid[k], c=way(s), W=.100+.070*smooth(.05,.6,s)+.016*Math.sin(s*2.3+1), H=.044+.016*smooth(.3,1.4,s), tw=.55*Math.sin(s*1.15)+.3*Math.sin(s*2.9+1), a=a0+tw, cu=.019*smooth(.03,.3,s), q=c.p.clone().addScaledVector(c.side,Math.cos(a)*r0*W+Math.sin(s*fr+ph)*cu).addScaledVector(c.up,Math.sin(a)*r0*H+Math.cos(s*fr*.93+ph)*cu*.8); const k1=smooth(0,.30,s); return { s,p:k1<1?seat(flow(root,n,s,1)).lerp(q.addScaledVector(c.side,lead*(1-k1)),k1):q }; },
      (s,k)=>rad*(.55+.45*smooth(0,.05,s))*(1+.22*Math.sin(s*9+ph))*(len<total-1?Math.sqrt(Math.max(.02,1-k**3)):1),s=>shadeOf(i,s),{ sides,stop:len,vary:i%5?.72+.28*rnd(i+13):1 }); };
  for (let i=0; i<22; i++) make(i,(i/21-.5)*1.7,.45+.5*rnd(i+5),total,.0285+.008*rnd(i+2),.98,5,.055);
  for (let i=0; i<120; i++) make(i+40,((i*.618034)%1-.5)*2.9,Math.pow(rnd(i+3),.8),.16+.50*rnd(i+9)*(1-.45*Math.abs((i*.618034)%1-.5)*2),.0125+.006*rnd(i+1),1.12,4,.05);
  for (let i=0; i<1300; i++) { const [r,n]=jaw(((i*.618034)%1-.5)*2.95,(i*.7548777)%1), e=.03+.06*rnd(i); T.lock(6,k=>{ const s=(k/6)**2*e; return { s,p:seat(flow(r,n,s,.8)) }; },(s,k)=>.0024*(1-.75*k*k),()=>shadeOf(i,1),{ sides:3,stop:e }); }
  // Snor, wenkbrauwen en wat haar onder de muts; die laatste twee groeien niet mee.
  for (const q of [-1,1]) for (let i=0; i<17; i++) { const v=(i%6)/5, h=(i/6|0)/2, A=V(...up3([q*(.004+.030*v),-.046-.012*h,.146-.018*v])), B=V(...up3([q*(.045+.022*v),-.060-.014*h,.146-.020*v])), C=V(...up3([q*(.080+.020*v),-.092-.018*h,.122-.010*v])), D=V(...up3([q*(.092+.030*rnd(i)),-.140-.03*rnd(i+3),.118])), L=new THREE.CatmullRomCurve3([A,B,C,D]), e=.13+.05*rnd(i+7); T.lock(9,k=>({ s:k/9*e,p:seat(L.getPoint(k/9)) }),(s,k)=>.0088*(.75+.5*Math.sin(k*2.6))*(1-.8*k*k),s=>shadeOf(i+3,s*3),{ sides:5,stop:e }); }
  for (const q of [-1,1]) for (let i=0; i<17; i++) { const v=i/16, A=V(...up3([q*(.014+.078*v),.040+.009*Math.sin(v*3),.146-.040*v*v])), D=A.clone().add(V(q*(.016+.024*v),.010-.022*v+.010*rnd(i),.012-.004*v)); T.lock(4,k=>({ s:-1,p:seat(A.clone().lerp(D,k/4).add(V(0,-.006*(k/4)**2,0))) }),(s,k)=>.0088*(1-.72*k*k),()=>shadeOf(i+11,2),{ sides:5 }); }
  for (const q of [-1,1]) for (let i=0; i<20; i++) { const v=i/19, a=q*(1.12+1.35*v), A=V(...up3([Math.sin(a)*.122,.045,Math.cos(a)*.128-.008])), e=.055+.05*rnd(i)+.03*v; T.lock(5,k=>{ const u=k/5; return { s:-1,p:seat(A.clone().add(V(Math.sin(a)*.030*Math.sin(u*2.2),-u*e,Math.cos(a)*.024*Math.sin(u*2.2)))) }; },(s,k)=>.0095*(1-.7*k*k),()=>shadeOf(i+23,1),{ sides:5 }); }
  return T.done();
}
// Zweem van een baard op de huid: bij een paar millimeter zie je vooral een grijze waas.
export function stubbled(u) {
  const m=matte({ roughness:.66 },{ uniforms:u,head:'varying vec3 vMe;\n',body:'vMe=position;',key:'visser' }), base=m.onBeforeCompile;
  m.onBeforeCompile=s=>{ base(s); s.uniforms.uBack={ value:BACK }; s.fragmentShader=`uniform mat4 uBack; uniform float uStub; varying vec3 vMe;\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 fc=(uBack*vec4(vMe,1.)).xyz; float line=-.022-.036*smoothstep(.062,.0,abs(fc.x)); float jaw=smoothstep(line+.012,line-.010,fc.y)*smoothstep(-.035,.01,fc.z)*step(-.17,fc.y)*step(abs(fc.x),.15); vec2 cell=fract(sin(dot(floor(fc.xy*640.),vec2(12.98,78.23)))*vec2(43758.5,22578.1)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.79,.80)+.02+.12*step(.62,cell.x),jaw*uStub*.8);`); };
  shadows(m); m.customProgramCacheKey=()=>'visser'; return m;
}
