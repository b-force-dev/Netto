/* Een wasbeer op dievenpad, rechtop, kijkend naar +z en 1,25 hoog. Van nature al gemaskerd; muts, streepjestrui en zak maken het af.
   Benen, armen, kop en staart zijn losse stukken (skinIndex); de shader laat ze sluipen, zodat een hele stoet in een paar tekenopdrachten beweegt. */
import * as THREE from 'three';
import { join, orb, place, wire } from '../clay.js';
import { matte } from '../studio.js';
import { tau } from './kit.js';

export const GANG=[{ a:'#26232f',b:'#f4efe4',cap:'#26232f' },{ a:'#c8382f',b:'#f7ead2',cap:'#2f6f78' },{ a:'#23508c',b:'#f1f2ea',cap:'#d9a02c' },{ a:'#2f7a58',b:'#f6ecd0',cap:'#a8322e' }];
const GREY='#9b9aa6', DARK='#34303c', WHITE='#fdf8ee', MASK='#1c1924';
const LEG=1, HEAD=3, ARM=4, TAIL=6, HIP=.36, NECK=.86;

/* level 0: vlakbij, 1: in de stoet, 2: van ver. lift: armen omhoog, om iets boven het hoofd te dragen. */
export function* burglar(k,level,lift=false) {
  const L=[], S=[18,8,5][level], look=GANG[k], far=level===2, o=(x,y,z,a,b,c,color,bone=0,rot,gloss=0,s=S)=>L.push([orb(x,y,z,a,b,c,rot||[0,0,0],s),color,{ bone,gloss }]);
  const tube=(pts,r,color,bone,steps)=>L.push([wire(pts,r,[9,6,4][level],steps||[10,4,2][level]),color,{ bone }]);
  // Benen op de tenen.
  for (const s of [-1,1]) { const b=s>0?LEG:LEG+1; tube([[s*.12,HIP,0],[s*.14,.20,.05],[s*.13,.07,0]],.075,GREY,b); o(s*.13,.055,.07,.075,.055,.13,DARK,b,null,0,far?5:S); }
  // Trui met strepen: banen rond een ei.
  { const n=[22,10,6][level], rows=[20,9,7][level], g=new THREE.SphereGeometry(1,n,rows).toNonIndexed(), P=g.attributes.position, C=[], A=new THREE.Color(look.a), B=new THREE.Color(look.b), G=new THREE.Color(GREY); for (let i=0; i<P.count; i+=3) { const y=(P.getY(i)+P.getY(i+1)+P.getY(i+2))/3, row=Math.floor(Math.acos(Math.max(-1,Math.min(1,y)))/Math.PI*rows), c=y<-.72?G:(level?row%2:(row>>1)%2)?A:B; for (let j=0; j<3; j++) C.push(c.r,c.g,c.b); }
    const N=P.clone(); for (let i=0; i<N.count; i++) { const v=new THREE.Vector3().fromBufferAttribute(P,i).divide(new THREE.Vector3(.235,.29,.20)).normalize(); N.setXYZ(i,...v); } g.setAttribute('normal',N); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.scale(.235,.29,.20).translate(0,.60,0); L.push([g,null]); }
  if (!level) yield;
  // Kop: wit snuitje, zwart masker, grote ogen.
  const Y=1.03; o(0,Y,0,.265,.215,.215,GREY,HEAD); o(0,Y-.055,.15,.125,.095,.13,WHITE,HEAD); o(0,Y-.03,.275,.038,.032,.03,MASK,HEAD,null,.8,far?4:10);
  for (const s of [-1,1]) { o(s*.125,Y+.022,.140,.105,.068,.085,MASK,HEAD,[0,s*.45,s*-.32]); if (!far) o(s*.13,Y+.105,.135,.10,.030,.07,WHITE,HEAD,[0,s*.45,s*-.22]); o(s*.105,Y+.030,.203,.050,.054,.035,'#fffdf4',HEAD,[0,s*.4,0],.9,far?5:12); o(s*.108,Y+.028,.231,.025,.031,.016,'#120d14',HEAD,[0,s*.4,0],1,far?4:9);
    o(s*.215,Y+.16,-.02,.085,.095,.045,DARK,HEAD,[0,s*.2,s*-.45]); if (!far) o(s*.218,Y+.165,.012,.052,.062,.035,'#e8a9a4',HEAD,[0,s*.2,s*-.45]); if (!far) o(s*.235,Y-.06,.03,.085,.075,.10,WHITE,HEAD); }
  if (!level) { for (const s of [-1,1]) for (let i=0; i<3; i++) L.push([wire([[s*.07,Y-.05-.014*i,.24],[s*.22,Y-.03-.035*i,.26],[s*.34,Y-.05-.05*i,.19]],.0035,3,6),'#ffffff',{ bone:HEAD }]); L.push([wire([[-.06,Y-.09,.235],[0,Y-.105,.262],[.06,Y-.09,.235]],.006,4,8),MASK,{ bone:HEAD }]); }
  // Muts met een omslag.
  L.push([place(new THREE.SphereGeometry(1,S+4,Math.max(3,Math.round(S*.35)),0,tau,0,Math.PI/2),0,Y+.095,-.02,.215,.17,.19),look.cap,{ bone:HEAD }]); if (!far) { L.push([place(new THREE.TorusGeometry(1,.16,5,S+6).rotateX(Math.PI/2),0,Y+.105,-.02,.205,.20,.182),look.b,{ bone:HEAD }]); o(0,Y+.285,-.02,.05,.05,.05,look.b,HEAD,null,0,8); }
  if (!level) yield;
  // Armen: sluipend voor de borst, of hoog boven het hoofd.
  for (const s of [-1,1]) { const b=s>0?ARM:ARM+1, hand=lift?[s*.44,1.42,.02]:[s*.15,.70,.33]; tube(lift?[[s*.19,.76,0],[s*.40,.98,.02],hand]:[[s*.19,.75,.02],[s*.30,.62,.16],hand],.058,look.a,b); o(...hand,.062,.055,.06,DARK,b,null,0,far?5:S-2); if (!level) for (let i=0; i<4; i++) { const a=(i-1.5)*.35; L.push([wire(lift?[[hand[0]+a*.10,hand[1]+.02,.02],[hand[0]+a*.15,hand[1]+.10,.03]]:[[hand[0]+a*.10,hand[1],hand[2]+.03],[hand[0]+a*.16,hand[1]-.05,hand[2]+.10]],.016,5,3),DARK,{ bone:b }]); } }
  if (!level) yield;
  // Staart met ringen.
  { const n=far?4:8, c=new THREE.CatmullRomCurve3([[0,.34,-.14],[.10,.28,-.36],[.16,.50,-.56],[.08,.80,-.60]].map(p=>new THREE.Vector3(...p))); for (let i=0; i<n; i++) { const p=c.getPointAt(i/(n-1)), t=c.getTangentAt(i/(n-1)), r=.095*Math.sin(.6+2.1*i/(n-1)), g=orb(0,0,0,r,(far?.14:.075),r,undefined,far?5:S-1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),t)).translate(p.x,p.y,p.z); L.push([g,i%2?DARK:i===n-1?DARK:'#c9c7cf',{ bone:TAIL }]); } }
  if (!level) yield;
  // De helft heeft een zak op de rug, de rest een zaklamp.
  if (!lift&&k%2===0) { o(-.16,.70,-.24,.20,.24,.17,'#c99e62',0,[.2,0,.3]); if (!far) { o(.02,.90,-.19,.06,.05,.06,'#a87c44',0); tube([[.02,.90,-.17],[.13,.87,.02],[.13,.74,.17]],.016,'#8d6434',0); } }
  if (!lift&&k%2===1&&!far) { L.push([place(new THREE.CylinderGeometry(.045,.03,.17,8),.15,.735,.41,1,1,1,[1.45,0,0]),'#e8b23a',{ bone:ARM,gloss:.6 }]); o(.15,.745,.497,.044,.044,.014,'#fff7d0',ARM,null,1,8); }
  return join(L);
}
// seed: x = eigen ritme, y = 1 voor de drager; sneak = hoe ver de stoet al loopt, hush = 1 als iedereen verstijft.
export function sneaking(u) {
  return matte({ roughness:.78 },{ key:'dief',uniforms:u,head:`attribute vec4 skinIndex; attribute vec2 seed; uniform float sneak, hush, time;
    void tip(inout vec2 q,inout vec2 m,vec2 c,float a){ float s=sin(a), k=cos(a); q-=c; q=vec2(q.x*k-q.y*s,q.x*s+q.y*k)+c; m=vec2(m.x*k-m.y*s,m.x*s+m.y*k); }
    void creep(inout vec3 p,inout vec3 n){ float b=skinIndex.x+.5, a=sneak*5.2+seed.x*6.2832, up=abs(sin(a)), go=1.-hush; vec2 q,m;
      if (b>1.&&b<3.) { float s=b<2.?a:a+3.1416; q=p.yz; m=n.yz; tip(q,m,vec2(${HIP},0.),-.62*max(0.,sin(s))); p.yz=q; n.yz=m; p.y+=.07*max(0.,sin(s)); return; }
      if (b>3.&&b<4.) { q=p.xz; m=n.xz; float look=mix(.55*sin(time*.9+seed.x*40.)*(1.-seed.y),0.,hush); tip(q,m,vec2(0.),look); p.xz=q; n.xz=m; q=p.xy; m=n.xy; tip(q,m,vec2(0.,${NECK}),.10*sin(a)*go); p.xy=q; n.xy=m; }
      else if (b>4.&&b<6.) { p.y+=(1.-seed.y)*.045*sin(a+(b<5.?0.:3.1416)); p.z+=(1.-seed.y)*.05*sin(a+(b<5.?0.:3.1416)); }
      else if (b>6.) { q=p.xz; m=n.xz; tip(q,m,vec2(0.,-.14),.35*sin(a*.5+1.)); p.xz=q; n.xz=m; }
      q=p.xy; m=n.xy; tip(q,m,vec2(0.,.1),.075*sin(a)); p.xy=q; n.xy=m; p.y+=.035*up*go; p.z+=.10*max(0.,p.y-.3)*(1.-seed.y); }\n`,normal:'vec3 crept=position; creep(crept,objectNormal);',body:'transformed=crept;' });
}
