/* Een houten huisje in een groene vallei op Hawaï waar het maar blijft regenen. Hoe meer dagen, hoe weelderiger de vallei:
   er komen watervallen langs de bergwand, de kuilen lopen vol, en bij een gekke gok drijft het huis weg. */
import * as THREE from 'three';
import { join } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blotGeo, blotMaterial } from '../studio.js';
import { glowTexture } from '../models.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { framing, smooth } from './diorama.js';
import { mood, species, tick } from './growth.js';
import { Body, noise } from './anatomy.js';
import { figure } from './people.js';

const DIR=[.42,.27,1], DROPS=1500;
const HOLES=[[1.9,5.6,3.7,1.75,.85],[-5.6,4.1,2.2,1.5,.62],[7.6,2.4,2.0,1.7,.6],[-9.6,-.6,2.4,2.2,.6],[11.5,-2.5,2.8,2,.6]];
// Hoe hoog het water staat bij een aantal dagen.
const LEVEL=[[1,-1],[25,-.8],[100,-.5],[300,-.26],[1000,.1],[3000,.5],[12000,1.15],[1e6,2.1],[1e9,2.6]];
function level(n) { let i=1; while (i<LEVEL.length-1&&LEVEL[i][0]<n) i++; const [a,p]=LEVEL[i-1], [b,q]=LEVEL[i], t=Math.min(1,Math.max(0,Math.log(n/a)/Math.log(b/a))); return p+(q-p)*t; }

const fold=x=>x*.62+.9*noise(x*.13,3,1)+.4, crease=x=>1-Math.abs(Math.sin(fold(x)));
const steep=(x,z)=>-z-11.5-3.2*noise(x*.09+4,1,2)+3.4*crease(x)+1.5*(1-Math.abs(Math.sin(x*1.55+2.2*noise(x*.3,z*.12,5))))+1.5*(noise(x*.8,2,z*.45)-.5);
function land(x,z) {
  let h=.16*(noise(x*.35,1,z*.35)-.5)*smooth(3,7,Math.hypot(x*.8,z))+.05*smooth(4,12,Math.abs(x));
  for (const [a,b,r,s,d] of HOLES) { const q=Math.hypot((x-a)/r,(z-b)/s)+.22*(noise(x*.8+a,2,z*.8)-.5); h-=d*(1-smooth(.25,1.12,q)); }
  const d=Math.max(0,steep(x,z)); return h+15*(1-Math.exp(-d*d*.032))+Math.min(d,1.5)*(.5*noise(x*1.7,h*.6,z*1.7)+.35*noise(x*3.9,h*1.3,z*3.9)-.4)-.62*smooth(8.2,10.6,z+.9*Math.sin(x*.32))*(1-smooth(12.6,15.4,z+.9*Math.sin(x*.32+.5)));
}
function valley() {
  const A=250, B=150, pos=[], col=[], idx=[], c=new THREE.Color(), tone=['#4f8a47','#82b75a','#2d6a48','#6fae62','#7a6a4c'].map(k=>new THREE.Color(k));
  for (let i=0;i<=B;i++) for (let j=0;j<=A;j++) {
    const v=i/B, z=24-51*v, x=(j/A*2-1)*(16+42*v), h=land(x,z), d=steep(x,z), k=noise(x*.7,2,z*.7)*.65+.35*noise(x*2.7,6,z*2.7);
    pos.push(x,h,z); c.copy(tone[0]).lerp(tone[1],k);
    if (d>0) c.lerp(tone[2].clone().lerp(tone[3],smooth(.2,.95,crease(x))*.45+.9*(noise(x*2.1,h*1.1,z*2.1)-.25)),smooth(0,1.2,d));
    c.lerp(tone[4],.75*smooth(-.22,-.6,h)); col.push(c.r,c.g,c.b,1-smooth(9.5,13.6,h));
    if (i<B&&j<A) { const p=i*(A+1)+j, q=p+A+1; idx.push(p,p+1,q,p+1,q+1,q); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,4)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Watervallen zoeken de plooien in de bergwand op.
function falls() {
  const at=[]; for (let x=-17;x<17;x+=.05) if (crease(x)<crease(x-.05)&&crease(x)<=crease(x+.05)) at.push(x);
  const order=at.map((x,i)=>[rnd(i*3+2),x]).sort((a,b)=>a[0]-b[0]), pos=[], uv=[], num=[], idx=[];
  order.forEach(([r,x0],i)=>{
    const w=.13+.13*r, line=[]; for (let z=-28;z<-6;z+=.16) { const h=land(x0,z); if (h>.12&&h<12.6) line.push([z,h]); }
    line.forEach(([z,h],k)=>{ const x=x0+.12*Math.sin(h*1.1+i), wide=w*(1.7-h*.07); for (const s of [-1,1]) { pos.push(x+s*wide,Math.max(land(x-wide,z),land(x+wide,z),h)+.1,z+.12); uv.push(s,h); num.push(i/order.length); } if (k<line.length-1) { const p=pos.length/3-2; idx.push(p,p+2,p+1,p+1,p+2,p+3); } });
  });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('num',new THREE.Float32BufferAttribute(num,1)); g.setIndex(idx); return g;
}
// Een dakvlak van golfplaat tussen dakrand (a,b) en nok (c,d).
function tin(a,b,c,d,n) {
  const A=V(...a),B=V(...b),C=V(...c),D=V(...d), N=B.clone().sub(A).cross(C.clone().sub(A)).normalize(), pos=[], idx=[], S=n*4, p=V(), q=V();
  for (let i=0;i<=S;i++) { const u=i/S, w=.024*Math.cos(i*Math.PI/2); p.lerpVectors(A,B,u); q.lerpVectors(C,D,u); for (const o of [p,q]) { o.addScaledVector(N,w); pos.push(o.x,o.y,o.z); } if (i<S) { const k=i*2; idx.push(k,k+2,k+1,k+1,k+2,k+3); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function cottage() {
  const RED='#a5483c', WALL='#efe5cb', TRIM='#3f7a63', F=.62, T=3.12;
  const roof=[[[-3.75,T,1.5],[3.75,T,1.5],[-1.5,4.75,-.75],[1.5,4.75,-.75]],[[3.75,T,1.5],[3.75,T,-3],[1.5,4.75,-.75],[1.5,4.75,-.75]],[[3.75,T,-3],[-3.75,T,-3],[1.5,4.75,-.75],[-1.5,4.75,-.75]],[[-3.75,T,-3],[-3.75,T,1.5],[-1.5,4.75,-.75],[-1.5,4.75,-.75]],
    [[-3.6,2.62,3.35],[3.6,2.62,3.35],[-3.6,T+.03,1.28],[3.6,T+.03,1.28]]].map(([a,b,c,d],i)=>[tin(a,b,c,d,[44,27,44,27,42][i]),RED,{ gloss:.25 }]);
  return bake((g,{ box,rod,ball,group,ring,disc,plate })=>{
    for (const x of [-3.1,-1.05,1.05,3.1]) for (const z of [-2.5,-.6,1.1,2.95]) box(g,'#8d8478',x,.15,z,.2,.95,.2,.02);
    box(g,'#6f5a48',0,F-.1,.25,6.7,.16,5.9,.02);
    for (let i=0;i<11;i++) shine(box(g,i%2?'#a98a68':'#b69874',0,F+.0,1.28+i*.172,6.7,.05,.16,.01),.35);
    // Wanden van staande planken met latten, deur en ramen met luiken.
    box(g,WALL,0,(F+T)/2,-.75,6.4,T-F,3.9); for (let x=-3.1;x<3.15;x+=.31) box(g,'#ddd0b0',x,(F+T)/2,1.21,.045,T-F,.03); for (let z=-2.6;z<1.2;z+=.31) for (const s of [-1,1]) box(g,'#ddd0b0',s*3.21,(F+T)/2,z,.03,T-F,.045);
    for (const s of [-1,1]) box(g,TRIM,s*3.2,(F+T)/2,1.2,.14,T-F,.14,.01); box(g,TRIM,0,F+.12,1.215,6.4,.2,.05,.01);
    const pane=(x,z,turn,w,h,y=1.95)=>{ const f=group(g,x,y,z); f.rotation.y=turn; box(f,TRIM,0,0,.02,w+.18,h+.18,.07,.02); shine(box(f,'#ffd98a',0,0,.045,w,h,.05),.4); box(f,'#fdf6e3',0,0,.08,.05,h,.03); box(f,'#fdf6e3',0,.1,.08,w,.05,.03); box(f,'#fdf6e3',0,-h/2-.07,.09,w+.26,.06,.12,.01);
      for (const s of [-1,1]) { box(f,'#eccf9a',s*w*.36,.05,.066,w*.24,h*.9,.02,.01); } };
    pane(-1.95,1.2,0,1.15,1.05); pane(1.95,1.2,0,1.15,1.05); pane(3.2,-.1,Math.PI/2,.95,1.0); pane(3.2,-1.9,Math.PI/2,.8,1.0); pane(-3.2,-.8,-Math.PI/2,.95,1.0);
    box(g,TRIM,0,1.68,1.22,1.12,2.2,.07,.02); box(g,'#4f8f74',0,1.66,1.25,.92,2.06,.06,.01); for (const y of [1.15,2.1]) box(g,'#3f7a63',0,y,1.285,.68,.72,.02,.01); shine(ball(g,'#e0b45c',.36,1.62,1.31,.04),.9);
    // Veranda met stijlen, leuning en trap.
    for (const x of [-3.2,-1.15,1.15,3.2]) { box(g,'#fbf4e2',x,1.62,3.12,.13,2.0,.13,.015); for (const s of [-1,1]) if (Math.abs(x+s)<3.4) rod(g,'#fbf4e2',[x,2.26,3.12],[x+s*.32,2.56,3.12],.03); }
    box(g,'#fbf4e2',0,2.6,3.12,6.75,.14,.12,.01); box(g,'#fbf4e2',0,T-.1,1.40,7.3,.12,.06); for (const s of [-1,1]) { rod(g,'#fbf4e2',[s*3.4,2.53,3.1],[s*3.4,T-.1,1.3],.04); box(g,'#fbf4e2',s*3.66,T-.1,-.75,.06,.1,4.4); }
    const rail=(x0,x1)=>{ box(g,'#fbf4e2',(x0+x1)/2,1.45,3.12,x1-x0,.07,.1,.015); box(g,'#fbf4e2',(x0+x1)/2,.84,3.12,x1-x0,.05,.06); const n=Math.round((x1-x0)/.17); for (let i=1;i<n;i++) box(g,'#fbf4e2',x0+(x1-x0)*i/n,1.14,3.12,.035,.58,.035); };
    rail(-3.2,-1.15); rail(1.15,3.2); for (const s of [-1,1]) { box(g,'#fbf4e2',s*3.2,1.45,2.2,.1,.07,1.85,.015); for (let i=0;i<10;i++) box(g,'#fbf4e2',s*3.2,1.12,1.4+i*.17,.035,.62,.035); }
    for (let i=0;i<4;i++) box(g,'#a98a68',0,F-.12-i*.17,3.42+i*.24,1.9,.06,.3,.01); for (const s of [-1,1]) { rod(g,'#8a6d52',[s*.95,F-.1,3.25],[s*.95,-.05,4.3],.06); }
    // Een plant op de veranda.
    disc(g,'#b8623f',-.98,F+.17,2.75,.12,.3,.17,16); for (let i=0;i<9;i++) { const a=i*2.4; const l=ball(g,i%2?'#4f9f58':'#6cb866',-.98+Math.cos(a)*.13,F+.46+.03*(i%4),2.75+Math.sin(a)*.13,.035,.2,.02); l.rotation.set(Math.sin(a)*.7,-a,-Math.cos(a)*.7); }
  },roof);
}
// Een vakantieganger met zijn surfplank, wachtend op droog weer. Eén kokosnoot per dag; ondertussen groeien zijn baard en het mos op de plank.
const TALL=1.78, COCO=.086;
const surfer=()=>figure({ skin:'#dba07a',hair:'#6b4024',mouth:'calm',coat:'#e8506e',sleeve:'#dba07a',trousers:'#dba07a',shoe:'#dba07a',cell:.0125,turn:[-.12,.12,0],
  arms:[[[.2,.62,.03],[.31,.7,.05]],[[-.215,.61,-.03],[-.1,.5,.06]]],legs:[[[.055,.27,.015],[.065,.05,0]],[[-.055,.27,.02],[-.075,.05,.02]]],toes:[[.3,1],[-.4,1]],
  extra:c=>{ const o=x=>({ c:x,k:.012,edge:.005 }); for (const s of [-1,1]) { c.limb([s*.046,.46,0],[s*.055,.3,.015],.066,.064,o('#2f7fc4')); c.limb([s*.1,.745,0],[s*.175,.655,.018*s],.05,.047,o('#e8506e')); } for (let i=0;i<26;i++) { const a=i*2.4, y=.52+.24*((i*.618)%1); c.paint([Math.sin(a)*.09,y,Math.cos(a)*.09],[.022,.02,.03],i%2?'#ffe9b8':'#ffc04a',{ soft:.3 }); } } });
function whiskers() { const c=new Body('#7a4a2a',.02); c.ball([0,.01,-.01],[.045,.045,.035]).limb([0,-.08,0],[0,-.72,.0],.046,.04,{ k:.05 }).limb([0,-.72,0],[0,-1,0],.038,.006,{ k:.04 }); c.rough((x,y,z)=>.006*Math.sin(x*170+Math.sin(y*15)*2)); return join([[c.build({ cell:.0095,box:[-.08,-1.04,-.07,.08,.08,.07],shade:.7 }),null]]); }
const coconut=()=>join([[new THREE.SphereGeometry(COCO,9,6),'#7b4c2c'],[new THREE.CylinderGeometry(.044,.052,.012,9).translate(0,.073,0),'#fff6e2'],[new THREE.CylinderGeometry(.006,.006,.12,4).rotateZ(-.35).translate(.03,.12,0),'#ff7f9a']]);
const HEAP=(()=>{ const out=[]; for (const s of [-1,1]) { const L=[]; for (let k=0;k<8;k++) for (let i=0;i<11-k;i++) for (let j=0;j<8-k;j++) L.push([s*(1.36+(i+k/2)*COCO*1.98),.655+COCO+k*COCO*1.44,2.95-(j+k/2)*COCO*1.98,k+.02*i+.09*j]); out.push(L.sort((a,b)=>a[3]-b[3])); } return out[1].flatMap((p,i)=>[out[0][i],p]); })();
// Een haan op de leuning. Die lopen op Hawaï overal los rond.
function rooster() {
  const b=new Body('#b5532c',.04); b.ball([0,.25,0],[.105,.115,.16]).limb([0,.29,.08],[0,.47,.13],.075,.045,{ k:.05,c:'#e08a35' }).ball([0,.5,.145],[.045,.045,.05],{ c:'#d9782f' });
  for (let i=0;i<6;i++) { const s=(i-2.5)*.018; b.tube([[s,.29,-.1],[s*1.6,.44+.02*(i%3),-.2],[s*2.2,.42+.03*(i%3),-.32],[s*2.6,.28+.05*(i%3),-.38-.02*(i%2)]],[.035,.028,.022,.008],{ c:i%2?'#1f5a52':'#27403f',k:.015 }); }
  const L=[[b.build({ cell:.017,box:[-.2,.08,-.46,.2,.6,.26],shade:.6 }),null,{ gloss:.35 }]];
  for (let i=0;i<4;i++) L.push([new THREE.SphereGeometry(.021,8,6).translate(0,.555-.004*i*i,.185-i*.028),'#d8352f']);
  L.push([new THREE.SphereGeometry(.02,8,6).scale(.8,1.4,.8).translate(0,.462,.185),'#d8352f'],[new THREE.ConeGeometry(.017,.055,8).rotateX(1.6).translate(0,.498,.212),'#f0c04c']);
  for (const s of [-1,1]) L.push([new THREE.SphereGeometry(.0085,8,6).translate(s*.034,.512,.172),'#1a1210',{ gloss:1 }],[new THREE.CylinderGeometry(.009,.009,.16,6).translate(s*.045,.08,.01),'#e0a83c'],[new THREE.BoxGeometry(.045,.014,.09).translate(s*.045,.005,.02),'#e0a83c']);
  return join(L);
}

/* ---------- planten: smalle bladeren als geknikte stroken ---------- */
function leaves(list) {
  const pos=[], col=[], idx=[], c=new THREE.Color(), d=new THREE.Color();
  for (const { turn,reach,rise,drop,wide,color,dark,split=0,at=[0,0,0] } of list) {
    const co=Math.cos(turn), si=Math.sin(turn), N=split||7; c.set(color); d.set(dark||color);
    const point=u=>[reach*u,rise*Math.sin(u*1.75)-drop*u*u], put=(r,y,s,k)=>{ pos.push(at[0]+r*co-s*si,at[1]+y,at[2]+r*si+s*co); col.push(d.r+(c.r-d.r)*k,d.g+(c.g-d.g)*k,d.b+(c.b-d.b)*k); };
    if (split) for (let i=1;i<=N;i++) { const u=i/N, [r,y]=point(u), [r0,y0]=point(u-.6/N), l=wide*Math.sin(Math.PI*Math.min(1,.12+u*.86))**.7; for (const s of [-1,1]) { const p=pos.length/3; put(r0,y0,0,.25); put(r,y,0,.55); put(r+l*.5,y-l*.42,s*l,1); idx.push(p,p+1,p+2); } }
    if (split) { const p=pos.length/3; for (let i=0;i<=8;i++) { const [r,y]=point(i/8); put(r,y+.015,-.02,.9); put(r,y+.015,.02,.9); if (i<8) idx.push(p+i*2,p+i*2+1,p+i*2+2,p+i*2+1,p+i*2+3,p+i*2+2); } }
    else { const p=pos.length/3; for (let i=0;i<=N;i++) { const u=i/N, [r,y]=point(u), l=wide*Math.sin(Math.PI*Math.min(.985,.1+u*.9))**.8; put(r,y+l*.35,-l,.75+.25*u); put(r,y,0,.15+.4*u); put(r,y+l*.35,l,1); if (i<N) for (const q of [0,1]) { const k=p+i*3+q; idx.push(k,k+1,k+3,k+1,k+4,k+3); } } }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const ring=(n,f)=>Array.from({ length:n },(_,i)=>f(i,i/n*tau+.3*rnd(i*7)));
const palmTop=()=>leaves(ring(17,(i,a)=>({ turn:a*(i%2?1:1.05),reach:2.1+.5*rnd(i),rise:[1.25,.75,.3][i%3],drop:[1.15,1.7,2.1][i%3],wide:.44,split:22,color:['#7dbf5a','#64ab52','#8fca62'][i%3],dark:'#2f7044' })));
const fern=()=>leaves(ring(9,(i,a)=>({ turn:a,reach:.62+.2*rnd(i*3),rise:.62,drop:.5,wide:.17,split:9,color:i%2?'#74bf5a':'#8fd067',dark:'#2c7a45' })));
const taro=()=>leaves(ring(7,(i,a)=>({ turn:a,reach:.75+.25*rnd(i*5),rise:1.25+.35*rnd(i*9),drop:.75,wide:.27,color:i%2?'#5fb464':'#7cc973',dark:'#256a4a' })));
const ti=()=>leaves(ring(11,(i,a)=>({ turn:a*2.4,reach:.42+.12*rnd(i),rise:.85-.3*(i%3)/2,drop:.35,wide:.075,color:i%2?'#c2446a':'#dd6d7f',dark:'#6d2a52' })));
const tuft=()=>leaves(ring(6,(i,a)=>({ turn:a,reach:.12+.08*rnd(i),rise:.24+.1*rnd(i*4),drop:.05,wide:.02,color:'#a5d76d',dark:'#4b9a4d' })).map(q=>q));
const hibiscus=()=>{ const c=new Body('#3f8f4f',.2); c.ball([0,.42,0],[.5,.42,.46]).ball([.32,.3,.16],[.32,.28,.3],{ c:'#57a659' }).ball([-.3,.36,.1],[.33,.3,.3],{ c:'#4a9b54' }).rough((x,y,z)=>.2*(noise(x*9,y*9,z*9)-.5)); const L=[[c.build({ cell:.075,box:[-.95,-.05,-.8,.95,1.05,.8],shade:1 })]];
  for (let i=0;i<9;i++) { const a=i*2.4, e=.35+.8*rnd(i*3), x=Math.cos(a)*Math.cos(e)*.55, y=.42+Math.sin(e)*.42, z=Math.sin(a)*Math.cos(e)*.5; for (let k=0;k<5;k++) { const b=k/5*tau; L.push([new THREE.SphereGeometry(.06,6,4).scale(1,.75,.6).translate(x+Math.cos(b)*.055,y+Math.sin(b)*.055,z+.06),i%3?'#f2554f':'#ff8f63']); } L.push([new THREE.SphereGeometry(.022,6,4).translate(x,y,z+.12),'#ffe08a']); } return join(L); };
const trunk=()=>{ const g=new THREE.CylinderGeometry(.13,.21,6,10,40,true).translate(0,3,0), p=g.attributes.position; for (let i=0;i<p.count;i++) { const y=p.getY(i), k=1+.09*Math.cos(y*20); p.setXYZ(i,p.getX(i)*k+.9*(y/6)**2,y,p.getZ(i)*k); } g.computeVertexNormals(); const L=[[g,'#94765a']]; for (let i=0;i<5;i++) L.push([new THREE.SphereGeometry(.15,10,8).translate(.9+Math.cos(i*1.26)*.2,5.86,Math.sin(i*1.26)*.2),i%2?'#8a9a45':'#7a6236']); return join(L); };

// Bos aan de voet van de bergwand.
const canopy=()=>{ const c=new Body('#2f7a4d',.3); c.ball([0,1.3,0],[1.1,.95,1]).ball([.8,.9,.35],[.8,.7,.75],{ c:'#3f9156' }).ball([-.8,1.0,.2],[.85,.75,.8],{ c:'#28704a' }).ball([.15,1.9,-.1],[.7,.6,.65],{ c:'#5aa862' }).rough((x,y,z)=>.34*(noise(x*3,y*3,z*3)-.5)); return join([[c.build({ cell:.2,box:[-2,-.1,-1.4,2,2.8,1.6],shade:1 })]]); };

let shapes;
export function ranch(root,kit) {
  mood(root,{ sky:1.75,key:2.1,rim:1.6,skyColor:'#eaf7f4',groundColor:'#5d7f77',keyColor:'#fff0d6',rimColor:'#a8efe4',from:[5,8,6] });
  shapes??={ valley:valley(),falls:falls(),house:cottage(),rooster:rooster(),trunk:trunk(),palm:palmTop(),fern:fern(),taro:taro(),ti:ti(),tuft:tuft(),bush:hibiscus(),canopy:canopy(),surfer:surfer(),beard:whiskers(),coconut:coconut() };
  const { group,mesh,batch }=kit, S=shapes, skin=matte({ roughness:.7 }), world=group(root), scene=root.parent, both=THREE.DoubleSide;
  const fog=scene.fog=new THREE.Fog(scene.background,8,20), clock={ value:0 }, lush={ value:0 }, flood={ value:-1 }, lift={ value:0 };
  const soil=new THREE.MeshStandardMaterial({ vertexColors:true,transparent:true,roughness:.95 });
  soil.onBeforeCompile=sh=>{ sh.uniforms.lush=lush; sh.fragmentShader='uniform float lush;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat dull=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(mix(vec3(dull)*vec3(1.35,1.12,.62),diffuseColor.rgb,.45),diffuseColor.rgb*vec3(.86,1.08,.9),lush);'); };
  mesh(world,S.valley,soil).renderOrder=-3;

  /* ---------- watervallen, water en regen ---------- */
  const shader=(o,vertexShader,fragmentShader)=>new THREE.ShaderMaterial({ transparent:true,depthWrite:false,fog:true,uniforms:Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog),o),vertexShader:'#include <fog_pars_vertex>\n'+vertexShader,fragmentShader:'#include <fog_pars_fragment>\nfloat h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }\nfloat n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }\n'+fragmentShader });
  const chute=mesh(world,S.falls,shader({ clock,lush },'attribute float num; varying vec2 u; varying float k; varying vec3 w; void main(){ u=uv; k=num; vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    `varying vec2 u; varying float k; uniform float clock,lush; void main(){ float open=smoothstep(k*.8+.12,k*.8+.42,lush); float s=n2(vec2(u.x*3.+k*40.,u.y*1.1+clock*2.6))*.6+n2(vec2(u.x*7.,u.y*3.+clock*4.4))*.4;
      float a=(1.-smoothstep(.35,1.,abs(u.x)+.35*(s-.5)))*open*(.55+.45*s)*(1.-smoothstep(9.,12.4,u.y)); gl_FragColor=vec4(mix(vec3(.62,.85,.86),vec3(.97,1.,.99),s),a);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`)); chute.renderOrder=-2;
  const water=mesh(world,new THREE.PlaneGeometry(90,60).rotateX(-Math.PI/2).translate(0,0,-2),shader({ clock,flood },'varying vec3 w; varying float far; void main(){ w=position; vec4 mvPosition=modelViewMatrix*vec4(position,1.); far=-mvPosition.z; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    `varying vec3 w; varying float far; uniform float clock,flood;
     float drop(vec2 p,float s){ vec2 q=p*s, id=floor(q); float r=h2(id), t=fract(clock*(.7+.5*r)+r*7.), n=floor(clock*(.7+.5*r)+r*7.); vec2 c=vec2(h2(id+n*.37),h2(id-n*.71))*.5+.25; float d=length(fract(q)-c); return smoothstep(.055,.0,abs(d-t*.24))*(1.-t); }
     void main(){ vec2 p=w.xz; float a=n2(p*.55+clock*.12), b=n2(p*vec2(1.5,3.6)-clock*.3+a*2.); vec3 c=mix(vec3(.04,.31,.33),vec3(.2,.55,.52),smoothstep(.15,1.,a*.5+b*.5));
      c=mix(c,vec3(.72,.92,.88),smoothstep(-2.,-16.,p.y)*.35); c+=vec3(.75,.95,.92)*smoothstep(.62,.95,b)*.13; c+=vec3(.85,1.,.97)*(drop(p,1.3)+drop(p+3.7,1.9)+drop(p-1.3,2.7)*.7)*.55*(1.-smoothstep(-3.,-12.,p.y)); gl_FragColor=vec4(c,.9);
      #include <colorspace_fragment>
      #include <fog_fragment>
     }`)); water.renderOrder=-1;
  const rain=(()=>{
    const pos=[], seed=[], idx=[]; for (let i=0;i<DROPS;i++) { const z=9.5-17*rnd(i*3+1), x=(rnd(i*7+2)*2-1)*(8+.8*(9-z)), on=Math.abs(x)<3.7&&z>-3&&z<3.35, base=on?(z>1.4?2.7:4.75-Math.max(0,Math.abs(z+.75)-.05)*.72-.0):-.2; for (const s of [-1,1]) for (const e of [0,1]) { pos.push(x+s*.0085,e*(.42+.3*rnd(i*5)),z); seed.push(rnd(i*11+4),on?Math.max(3.1*(z<1.4),base):base,on?1:0); } idx.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('seed',new THREE.Float32BufferAttribute(seed,3)); g.setIndex(idx); return g;
  })();
  const wet=mesh(world,rain,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:both,uniforms:{ clock,lift,flood },vertexShader:`attribute vec3 seed; varying float a; varying float k; uniform float clock,lift,flood; void main(){ float low=mix(max(-.2,flood),seed.y+lift,seed.z), y=mod(seed.x*18.-clock*(8.5+2.*seed.x),18.); vec3 p=vec3(position.x-(y+position.y)*.09,low+y+position.y,position.z); k=position.y*1.6; a=smoothstep(0.,.5,y)*(1.-smoothstep(8.,18.,y)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,fragmentShader:'varying float a; varying float k; void main(){ gl_FragColor=vec4(.86,.97,.96,a*.42*(1.-k*.6)); }' })); wet.frustumCulled=false; wet.renderOrder=6;
  // Lage wolken langs de toppen.
  const puff=glowTexture(), mist=Array.from({ length:16 },(_,i)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({ map:puff,color:i%3?'#d9f1ea':'#b6dcd6',transparent:true,opacity:.5,depthWrite:false,fog:false })); s.scale.set(9+5*rnd(i*3),3.4+2*rnd(i*5),1); s.position.set(-19+i*2.5,9.6+2.2*rnd(i*7),-13.5-4*rnd(i*9)); s.renderOrder=-2; world.add(s); return s; });

  /* ---------- huis en planten ---------- */
  const home=group(world), house=mesh(home,S.house,skin), bird=mesh(home,S.rooster,skin,-2.3,1.485,3.12); bird.rotation.y=-.75; bird.scale.setScalar(1.15);
  const man=group(home,.12,.645,2.92); man.rotation.y=.32; man.scale.setScalar(TALL); mesh(man,S.surfer,skin); const beard=mesh(man,S.beard,skin,.006,.842,.066);
  const plank=group(man,.35,.565,.04); plank.rotation.set(-.03,.1,-.05); kit.ball(plank,'#f7c64f',0,0,0,.15,.565,.026); kit.ball(plank,'#e9654a',0,0,.004,.028,.55,.026); const moss=batch(plank,new THREE.SphereGeometry(1,10,7),matte({ vertexColors:false,roughness:.95 }),46), nuts=batch(home,S.coconut,skin,HEAP.length); let eaten=-1;
  const leaf=new THREE.MeshStandardMaterial({ vertexColors:true,side:both,roughness:.7 });
  const palms=[[-5.7,-1.6,1.0,2.7],[-7.5,-3.9,1.22,.4],[6.6,-3.2,1.16,-.5],[9.4,-5.4,1.0,2.9]].map(([x,z,s,r])=>{ const g=group(world,x,land(x,z)-.1,z); g.scale.setScalar(s); g.rotation.y=r; mesh(g,S.trunk,skin); const top=mesh(g,S.palm,leaf,.9,6,0); return { g,top }; });
  const spots=(n,seed,pick)=>{ const o=new THREE.Object3D(), out=[]; for (let i=0;out.length<n&&i<n*12;i++) { const f=k=>rnd(i*13.7+seed*91+k*5.3), x=(f(1)*2-1)*15, z=8.5-18*f(2)**.8; if (Math.abs(x)<3.95&&z>-3.4&&z<3.9) continue; if (Math.abs(x)<1.25&&z>3&&z<5) continue; const h=land(x,z); if (!pick(x,z,h,f(3))) continue; o.position.set(x,h-.03,z); o.rotation.y=f(4)*tau; o.scale.setScalar(.7+.6*f(5)); o.updateMatrix(); out.push([out.length,o.matrix.clone(),new THREE.Color().setHSL(.3,.1,.86+.14*f(6))]); } return out; };
  const near=(x,z)=>Math.hypot((x-1.9)/4.4,(z-5.6)/2.4), side={ side:both,roughness:.7 };
  const kinds=[[S.tuft,1500,1,(x,z,h)=>h>-.45&&h<.5&&z>-7,.35,0],[S.fern,150,2,(x,z,h,r)=>h>-.3&&h<3.2&&(z<-2||Math.abs(x)>5.5||near(x,z)>1&&near(x,z)<1.3)&&r<.8,.03,0],[S.taro,74,3,(x,z,h)=>h>-.55&&h<1.2&&(z<-4.2||HOLES.some(([a,b,r,s])=>{ const q=Math.hypot((x-a)/r,(z-b)/s); return q>.78&&q<1.1&&z<6.2; })),.02,0],[S.ti,46,4,(x,z,h)=>h>-.1&&h<.6&&z<4.6&&z>-4.2&&Math.abs(x)<8,.03,0]]
    .map(([g,n,s,pick,sway])=>({ s:species(world,g,spots(n,s,pick),{ sway,material:side }),n }));
  const bush=species(world,S.bush,[[-3.9,3.0],[4.15,2.9],[4.5,.6],[-4.3,.4],[-6.6,1.2],[6.6,.2],[-2.3,4.0],[8.8,-1.4],[-8.2,2.2],[-3.2,6.9]].map(([x,z],i)=>{ const o=new THREE.Object3D(); o.position.set(x,land(x,z)-.04,z); o.rotation.y=i*1.9; o.scale.setScalar(.85+.35*rnd(i*3)); o.updateMatrix(); return [i,o.matrix]; }));
  const wood=[]; for (let i=0;i<150&&wood.length<62;i++) { const x=(rnd(i*3+5)*2-1)*24, z=-8.5-7*rnd(i*7+1), d=steep(x,z); if (d>-1.6&&d<1.4&&crease(x)<.86) wood.push([x,z]); }
  batch(world,S.canopy,matte({ roughness:.85 }),wood.length).update(wood.length,(o,i)=>{ const [x,z]=wood[i]; o.position.set(x,land(x,z)-.35,z); o.rotation.y=i*2.3; o.scale.setScalar(.6+.65*rnd(i*5)); return ['#ffffff','#dff0c8','#c9e6d8'][i%3]; });
  const shade=batch(world,blotGeo(),blotMaterial('#0c2b26',.5),5); shade.update(5,(o,i)=>{ if (!i) { o.position.set(.1,.05,.3); o.scale.set(4.6,1,3.9); } else { const p=palms[i-1].g; o.position.set(p.position.x,p.position.y+.16,p.position.z); o.scale.set(1.3,1,.9); } });

  const box=framing(world,DIR,6.6,5.6);
  let want=1.4, now=1.4, first=true, was=-1, glow;
  return {
    height:5.8,width:6.6,dir:DIR,look:[0,0,0],halo:'#9fe8da',
    set(n) { want=n?Math.max(1.4,n):1.4; },
    update(t,dt) {
      glow??=scene.children.find(o=>o.isSprite); if (glow) glow.visible=false;
      now=now*(want/now)**(first?1:glide(dt,3.2)); if (Math.abs(now/want-1)<.002) now=want; first=false;
      clock.value=t; const y=level(now), up=Math.max(0,y-.55), free=smooth(0,.35,up);
      if (now!==was) {
        was=now; flood.value=water.position.y=y; water.visible=y>-.95; shade.mesh.material.opacity=.5*(1-smooth(-.1,.4,y)); lush.value=Math.min(1,Math.log(now/1.4)/Math.log(900/1.4))**1.15; const k=lush.value;
        [[.16,1],[.05,1],[.03,1],[.1,1]].forEach(([base,top],i)=>kinds[i].s.show(kinds[i].n*(base+(top-base)*k),.72+.4*k)); bush.show(2+8*k,.75+.4*k);
        const days=Math.min(HEAP.length,Math.floor(now+.001)); if (days!==eaten) { eaten=days; nuts.update(days,(o,i)=>{ const [x,y,z]=HEAP[i]; o.position.set(x,y,z); o.rotation.set(.5*(rnd(i*3)-.5),i*2.4,.5*(rnd(i*5)-.5)); return i%3?'#ffffff':'#e6d3c4'; }); }
        const long=.8*(1-Math.exp(-now/1300)), green=smooth(1.1,3.1,Math.log10(now)); beard.visible=now>6; beard.scale.set(.7+.5*Math.min(1,long*4),Math.max(.04,long),1);
        moss.update(green>.01?46:0,(o,i)=>{ const y=(rnd(i*3+1)*2-1)*.52, x=(rnd(i*5+2)*2-1)*.13*Math.sqrt(Math.max(0,1-(y/.56)**2)), r=Math.max(.001,smooth(.7*rnd(i*7),.35+.65*rnd(i*7),green))*(.022+.03*rnd(i*9)); o.position.set(x,y,.02*Math.sqrt(Math.max(0,1-(y/.565)**2-(x/.15)**2))+.004); o.scale.set(r*1.2,r*1.5,Math.max(.001,r*.28)); return ['#4f8f3e','#6aa848','#3d7a3c'][i%3]; });
        for (const p of palms) p.top.scale.setScalar(.84+.24*k); mist.forEach(s=>{ s.material.opacity=.34+.22*k; });
        const s=box([[-2.7,2.7,.1+up*.85,3.4+up*.85,.4,3.9]]); fog.near=s*8+5.5; fog.far=s*46+10;
      }
      lift.value=up; home.position.set(.35*free*Math.sin(t*.23),up+free*.07*Math.sin(t*1.1),0); home.rotation.set(free*.022*Math.sin(t*.9+1),free*.09*Math.sin(t*.19),free*(.03+.028*Math.sin(t*.8)));
      palms.forEach((p,i)=>{ p.top.rotation.set(.03*Math.sin(t*.9+i),0,.035*Math.sin(t*.7+i*2)); });
      bird.rotation.x=.06*Math.max(0,Math.sin(t*1.7)); mist.forEach((s,i)=>{ s.position.x=-19+i*2.5+.8*Math.sin(t*.07+i); });
      tick(t);
    },
  };
}
