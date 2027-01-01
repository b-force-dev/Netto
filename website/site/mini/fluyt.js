/* Een Hollands fluitschip van rond 1625 in meters: bol onder, smal boven, een hoge smalle spiegel en opgedoekte zeilen.
   Boeg naar +x, waterlijn (leeg) op y = 0. En een meeuw, want die hoort erbij. */
import * as THREE from 'three';
import { Clay, join, orb } from '../clay.js';
import { loft, shine } from '../craft.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { lean } from './leanparts.js';

const bake=lean({ round:1.1,ball:[12,8,10,7],rod:5 }), tau=Math.PI*2, LEN=23, mix=(a,b,k)=>a+(b-a)*k;
const bar=(a,b,r,color,sides=6,top=r)=>{ const p=V(...a), d=V(...b).sub(p), l=d.length(); return [new THREE.CylinderGeometry(top,r,l,sides).applyMatrix4(new THREE.Matrix4().compose(p.addScaledVector(d,.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1))),color]; };
const beam=u=>u<.16?1.35+1.75*Math.sin(u/.16*Math.PI/2):u<.66?3.1:3.1*Math.sqrt(Math.max(0,1-((u-.66)/.34)**2.3));
export const sheer=u=>2.15+(u<.42?2.75*((.42-u)/.42)**1.9:1.45*((u-.42)/.58)**2);
const KEEL=-1.75, wide=f=>f<.12?.30+f*4:f<.40?.78+.22*Math.sin((f-.12)/.28*Math.PI/2):1-.30*smooth(.42,1,f);
const longOf=(u,y)=>-LEN/2+LEN*u+(u>.72?((u-.72)/.28)**2*Math.max(-.6,y)*.42:0)-(u<.10?(1-u/.10)*Math.max(0,y)*.20:0);
export const place=(u,f)=>{ const top=sheer(u), y=KEEL+(top-KEEL)*f; return [longOf(u,y),y,beam(u)*wide(f)]; };

function hull() {
  const N=40, M=34, pos=[], tint=[], idx=[], c=new THREE.Color(), d=new THREE.Color();
  for (const s of [1,-1]) { const base=pos.length/3; for (let i=0; i<=N; i++) for (let j=0; j<=M; j++) { const u=Math.min(.9994,i/N), f=j/M, [x,y,z]=place(u,f), under=sheer(u)-y; pos.push(x,y,z*s);
      const plank=j%2, grain=.86+.22*rnd(j*7.1+Math.floor(i/5.6+j*.37)*3.3); c.set(plank?'#8a5a34':'#7c4f2d').multiplyScalar(grain); if (y<.12) c.set('#d8cdb0').multiplyScalar(.82+.2*rnd(j+i*.1|0)); for (const [at,w] of [[.16,.09],[.95,.11],[1.55,.11]]) if (Math.abs(under-at)<w) c.set('#3b2519'); if (under>.27&&under<.82) c.set(u<.40?'#2f6358':'#a9793f').lerp(d.set('#c99a55'),u>=.40&&plank?.35:0); if (under<.08) c.set('#c99a55'); tint.push(c.r,c.g,c.b);
      if (i<N&&j<M) { const a=base+i*(M+1)+j, b=a+M+1; s>0?idx.push(a,b,a+1,a+1,b,b+1):idx.push(a,a+1,b,a+1,b+1,b); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const DECK=.95; // zo diep ligt het dek onder de rand
function deck() {
  const pos=[], idx=[], tint=[], N=50; for (let i=0; i<=N; i++) { const u=.012+.975*i/N, y=sheer(u)-(u<.30?.62:DECK), b=beam(u)*wide((y-KEEL)/(sheer(u)-KEEL))*.97, x=longOf(u,y), t=sheer(u), bt=beam(u)*wide(1)*.965; for (const [Y,Z] of [[t,bt],[y,b],[y,-b],[t,-bt]]) { pos.push(x,Y,Z); const l=.85+.2*rnd(i*3); tint.push(.36*l,.235*l,.13*l); } if (i) for (let k=0; k<3; k++) { const a=(i-1)*4+k, q=a+4; idx.push(a,a+1,q,a+1,q+1,q); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function fluyt() {
  const L=[[hull(),null,{ gloss:.18 }],[deck(),null]], WOOD='#9a6a3e', DARK='#4a3020', SAIL='#eadfc6', ROPE='#3b2d22', SAILS=[];
  // Hek achteraan: smal, met ramen, een lijst en een lantaarn.
  L.push([bake((g,{ box,plate,rod,ball,disc,curve })=>{
    const x0=longOf(0,3.5)-.02, w=place(0,1)[2], back=plate(g,'#7c4f2d',[[-1.33,.1],[-1.28,2.6],[-w-.02,4.9],[-w*.7,5.45],[0,5.7],[w*.7,5.45],[w+.02,4.9],[1.28,2.6],[1.33,.1]],.16,.02); back.rotation.y=-Math.PI/2; back.position.x=x0+.35; back.rotation.z=.0;
    for (const [y,q] of [[2.45,1.36],[3.35,1.26],[4.72,1.08]]) box(g,'#c99a55',x0+.24,y,0,.12,.12,q*2,.03); box(g,'#2f6358',x0+.25,4.08,0,.06,1.15,1.9,.02); for (const z of [-.55,0,.55]) { box(g,'#e2bd72',x0+.20,2.92,z,.05,.66,.44,.01); shine(box(g,'#33425a',x0+.17,2.92,z,.04,.52,.32,.01),.9); box(g,'#e2bd72',x0+.145,2.92,z,.02,.52,.03); box(g,'#e2bd72',x0+.145,2.92,z,.02,.03,.32); }
    const sun=disc(g,'#dba94c',x0+.20,4.08,0,.36,.05,.36,20); sun.rotation.z=Math.PI/2; for (let i=0; i<12; i++) { const a=i/12*tau, r=box(g,'#dba94c',x0+.20,4.08+Math.cos(a)*.44,Math.sin(a)*.44,.04,.16,.05); r.rotation.x=a; }
    rod(g,DARK,[x0+.35,5.5,0],[x0-.15,6.1,0],.05); shine(disc(g,'#f1c469',x0-.15,6.36,0,.19,.46,.23,8),.6); disc(g,'#8d6a34',x0-.15,6.66,0,.25,.16,.04,8); disc(g,'#8d6a34',x0-.15,6.10,0,.08,.08,.21,8);
    // Roer, luik, spil, boten en kanonpoorten.
    box(g,'#5a3a24',x0-.10,.55,0,.75,4.3,.16,.03); for (const y of [-.6,.6,1.8]) box(g,'#2b2523',x0+.12,y,0,.6,.10,.20);
    const dy=u=>sheer(u)-DECK; box(g,'#6a452a',2.0,dy(.58)+.14,0,2.6,.3,1.9,.04); for (let i=0; i<4; i++) box(g,'#8d5f38',1.1+i*.6,dy(.58)+.32,0,.54,.06,1.8,.01); disc(g,'#7c5232',7.6,dy(.83)+.5,0,.26,1.0,.2,12); for (let i=0; i<4; i++) rod(g,WOOD,[7.6+Math.cos(i*.79)*.8,dy(.83)+.75,Math.sin(i*.79)*.8],[7.6-Math.cos(i*.79)*.8,dy(.83)+.75,-Math.sin(i*.79)*.8],.035);
    box(g,'#7c4f2d',-7.9,3.05,0,4.6,.10,2.6); box(g,'#8a5a34',-6.0,2.95,0,.12,1.7,2.7,.02); box(g,DARK,-5.93,2.75,.5,.05,1.2,.6);
    for (const s of [-1,1]) { for (const u of [.36,.46,.56,.66]) { const [x,y,z]=place(u,.60); box(g,'#33211a',x,y,s*(z+.01),.52,.46,.10,.02); box(g,'#6a452a',x,y+.42,s*(z+.14),.56,.06,.36).rotation.x=s*.35; } for (let i=0; i<22; i++) { const u=.40+i*.026, [x,y,z]=place(Math.min(.97,u),1); rod(g,'#c99a55',[x,y-.02,s*z*.99],[x,y+.42,s*z*.97],.035); } const pts=[]; for (let i=0; i<12; i++) { const [x,y,z]=place(Math.min(.975,.40+i*.0525),1); pts.push([x,y+.45,s*z*.97]); } curve(g,'#c99a55',pts,.055); }
    // Galjoen met een krul, en het anker.
    const nose=longOf(1,3.4); plate(g,'#8a5a34',[[nose-1.5,2.2],[nose+1.9,3.75],[nose+2.1,4.15],[nose+1.7,4.2],[nose-.6,3.5],[nose-1.6,3.1]],.20,.03); shine(ball(g,'#dba94c',nose+2.0,4.12,0,.26,.24,.20),.5); for (const s of [-1,1]) curve(g,'#c99a55',[[nose-1.8,3.5,s*1.2],[nose-.2,3.5,s*.55],[nose+1.7,4.05,s*.12]],.06);
    for (const s of [-1,1]) { const [x,y,z]=place(.86,.80); rod(g,'#26262a',[x,y+.35,s*(z+.22)],[x,y-1.25,s*(z+.22)],.06); curve(g,'#26262a',[[x-.62,y-.75,s*(z+.22)],[x-.35,y-1.2,s*(z+.22)],[x,y-1.32,s*(z+.22)],[x+.35,y-1.2,s*(z+.22)],[x+.62,y-.75,s*(z+.22)]],.06); rod(g,WOOD,[x-.5,y+.28,s*(z+.05)],[x+.5,y+.28,s*(z+.4)],.07); }
  }),null]);
  // Masten, raas met opgerolde zeilen, want en stagen.
  const mast=(x,high,yards,rake)=>{ const at=y=>x-rake*y, f=1.2, mid=high*.60; L.push(bar([at(f),f,0],[at(mid+.8),mid+.8,0],.23,WOOD,12,.17),bar([at(mid-.4),mid-.4,0],[at(high),high,0],.13,'#b98650',10,.05)); L.push([new THREE.CylinderGeometry(.92,.62,.34,16).translate(at(mid),mid,0),'#7c5232'],[new THREE.TorusGeometry(.90,.05,6,20).rotateX(Math.PI/2).translate(at(mid),mid+.42,0),'#c99a55']); for (let i=0; i<8; i++) { const a=i/8*tau; L.push(bar([at(mid)+Math.cos(a)*.9,mid+.15,Math.sin(a)*.9],[at(mid)+Math.cos(a)*.9,mid+.42,Math.sin(a)*.9],.03,'#c99a55',4)); }
    for (const [y,w,fat] of yards) { const X=at(y)+.34; L.push(bar([X,y,-w/2],[X,y,0],.05,DARK,7,.11),bar([X,y,w/2],[X,y,0],.05,DARK,7,.11));
      const n=18, R=Array.from({ length:n+1 },(_,i)=>{ const q=i/n*2-1, r=fat*(.42+.58*(1-Math.abs(q)**1.6))*(1+.13*Math.sin(i*2.6)+.06*Math.sin(i*5.1)); return Array.from({ length:7 },(_,j)=>{ const a=j/7*tau; return [X+.10+Math.cos(a)*r*.9,y-.10-r*.35+Math.sin(a)*r-.10*fat*(1-q*q),q*w*.45]; }); }); L.push([loft(R),SAIL]);
      for (let i=1; i<9; i++) { const q=i/9*2-1, r=fat*(.42+.58*(1-Math.abs(q)**1.6))*1.12; L.push([new THREE.TorusGeometry(r,.025,3,9).translate(X+.10,y-.10-r*.35-.10*fat*(1-q*q),q*w*.45),'#8d7a5e']); }
      for (const s of [-1,1]) L.push(bar([at(y+1.9),y+1.9,0],[X,y+.05,s*w*.46],.018,ROPE,3)); }
    const u=clamp((x+LEN/2)/LEN), t=mid+.05; for (const s of [-1,1]) { const P=q=>{ const [a,b,z]=place(clamp(u-.045+q*.022),.93); return [a,b,s*(z+.12)]; }, T=[at(t),t,s*.35], lines=[]; for (let q=0; q<5; q++) { const p=P(q); L.push(bar(p,T,.026,ROPE,3)); lines.push(p); } for (let i=1; i<17; i++) { const k=i/18, m=p=>p.map((v,e)=>v+(T[e]-v)*k); L.push(bar(m(lines[0]),m(lines[4]),.013,ROPE,3)); } for (const q of [-.3,.3]) L.push(bar([at(mid)+q,mid+.3,s*.85],[at(high*.93),high*.93,0],.018,ROPE,3)); } };
  // Twee marszeilen hangen los te drogen.
  const cloth=(x,y,top,low,h,rake)=>{ for (const side of [0,1]) { const N=12, M=12, pos=[], tint=[], idx=[]; for (let i=0; i<=N; i++) for (let j=0; j<=M; j++) { const v=i/N, q=j/M*2-1, w=mix(top,low,v), puff=Math.sin(Math.PI*Math.min(1,v*1.08))*(1-q*q*.75); pos.push(x-rake*(y-h*v)+.42+.85*puff+.10*Math.sin(q*7+v*3)*v,y-h*v+.55*v*v*(1-q*q),q*w/2); const l=(j%3===0?.90:1)*(.93+.07*rnd(j*3+i)); tint.push(.84*l,.74*l,.55*l); if (i<N&&j<M) { const a=i*(M+1)+j, b=a+M+1; side?idx.push(a,b,a+1,a+1,b,b+1):idx.push(a,a+1,b,a+1,b+1,b); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); SAILS.push([g,null]); } };
  cloth(5.6,12.25,5.2,7.6,4.5,.015); cloth(-1.2,13.65,6.0,8.8,5.3,.03);
  mast(5.6,16.4,[[7.0,8.2,.42],[12.4,5.6,.12]],.015); mast(-1.2,18.6,[[7.6,9.4,.46],[13.8,6.4,.13]],.03); mast(-7.4,13.2,[],.05);
  // Bezaanroede, boegspriet met een blinde.
  L.push(bar([-4.4,5.6,.25],[-10.6,12.4,-.25],.09,WOOD,8,.05)); { const R=Array.from({ length:19 },(_,i)=>{ const q=i/18, r=.30*Math.sin(.25+q*2.6)*(1+.12*Math.sin(i*2.3)); return Array.from({ length:8 },(_,j)=>{ const a=j/8*tau; return [mix(-4.9,-10.2,q)-.12+Math.cos(a)*r*.6,mix(6.1,12.0,q)-.18+Math.sin(a)*r,mix(.22,-.22,q)+Math.sin(a+1.57)*r*.75]; }); }); L.push([loft(R),SAIL]); }
  L.push(bar([9.2,3.0,0],[16.6,7.0,0],.17,WOOD,10,.07),bar([14.3,5.6,-2.1],[14.3,5.6,2.1],.06,DARK,6));
  for (const [a,b] of [[[5.4,16,0],[16.3,6.9,0]],[[5.45,9.9,0],[13.2,5.2,0]],[[-1.7,18,0],[5.45,10.2,0]],[[-1.5,11.2,0],[5.5,3.2,0]],[[-8,12.8,0],[-1.5,11.3,0]]]) L.push(bar(a,b,.020,ROPE,3));
  for (const x of [5.36,-1.76,-8.06]) L.push([orb(x,{ '5.36':16.45,'-1.76':18.65,'-8.06':13.25 }[x],0,.11),'#dba94c']);
  return { ship:join(L),sails:join(SAILS.splice(0)) };
}
// Vlag van drie banen (oranje, wit, blauw); het wapperen gebeurt in de shader.
export function banner(w,h,bands) {
  const N=18, pos=[], tint=[], idx=[], c=new THREE.Color(); bands.forEach((b,k)=>{ const n=pos.length/3; for (let i=0; i<=N; i++) for (const e of [0,1]) { const q=i/N; pos.push(-q*w,h*(.5-(k+e)/bands.length)*(bands.length>1?1:1-q*.85),0); c.set(b); tint.push(c.r,c.g,c.b); if (i<N&&!e) { const a=n+i*2; idx.push(a,a+1,a+2,a+1,a+3,a+2); } } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const waving=time=>{ const m=new THREE.MeshStandardMaterial({ vertexColors:true,side:THREE.DoubleSide,roughness:.9 }); m.onBeforeCompile=s=>{ s.uniforms.uTime=time; s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position; { float k=-position.x; transformed.z+=sin(k*2.3-uTime*2.4)*.16*min(1.,k)+sin(k*4.1-uTime*3.1)*.05*min(1.,k); transformed.y-=k*k*.045+.05*sin(k*1.7-uTime*2.)*min(1.,k); }'); }; return m; };

/* ---------- meeuw ----------
   Kop los, zodat hij kan kijken. Voorkant naar +z, poten op y = 0, ongeveer 45 cm lang. */
export function gullParts() {
  const W='#f6f4ee', c=new Clay(W,.05); c.ball([0,.215,0],[.078,.080,.165],{ rot:[-.12,0,0] }); c.ball([0,.255,.095],[.058,.070,.070]); c.limb([0,.205,-.13],[0,.205,-.25],.034,.014); for (const s of [1]) c.ball([.062,.232,-.045],[.026,.052,.150],{ both:true,c:'#a9b3bf',rot:[-.10,0,0],k:.02 }); c.paint([0,.21,-.30],[.03,.03,.05],'#ffffff'); const body=c.build({ cell:.016,box:[-.14,.08,-.33,.14,.38,.22] });
  const h=new Clay(W,.04); h.limb([0,-.05,-.02],[0,.02,.015],.044,.040); h.ball([0,.045,.03],[.043,.043,.052]); const skull=h.build({ cell:.013,box:[-.08,-.12,-.08,.08,.12,.12] });
  const bill=new THREE.ConeGeometry(.0145,.080,10).rotateX(Math.PI/2).scale(.8,1,1).translate(0,.036,.110), head=join([[skull,null],[bill,'#efae2f',{ gloss:.4 }],[orb(0,.026,.128,.007,.006,.010),'#d4452c'],...[-1,1].flatMap(s=>[[orb(s*.0355,.054,.052,.0080),'#e9c74a',{ gloss:.6 }],[orb(s*.0385,.054,.053,.0055),'#17130f',{ gloss:1 }]])]);
  const rest=join([[body,null],...[-1,1].flatMap(s=>[[new THREE.ConeGeometry(.022,.17,8).rotateX(-Math.PI/2-.08).scale(.6,1,1).translate(s*.036,.232,-.235),'#2b2f36'],bar([s*.032,.15,.0],[s*.034,.01,.012],.0065,'#e8a58c',6),[new THREE.CylinderGeometry(.032,.034,.007,3).rotateY(Math.PI).translate(s*.034,.005,.030),'#e8a58c']])]); return { rest,head };
}
