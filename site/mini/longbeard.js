/* Een heer in zijn leunstoel. Zijn baard loopt over zijn vest en het kleed, de deur uit en bij grote gokken de heuvel op.
   De hele baard ligt één keer klaar langs zijn weg; de videokaart laat alleen het stuk zien dat bij de gok hoort. */
import * as THREE from 'three';
import { join, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blotGeo, blotMaterial } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';
import { framing, smooth } from './diorama.js';
import { mood } from './growth.js';
import { farGlow } from './backdrop.js';
import { Body, frame, noise } from './anatomy.js';
import { person } from './tailor.js';

const TURN=.42, SEAT=[-.95,0,-.75], WALL=-1.95, DOOR=1.5, EXACT=1200, MOST=6200, IDLE=62;
const POSE={
  P:frame([0,.505,-.02],[0,1,-.16],[0,.16,1]), T:frame([0,.81,-.07],[0,1,-.1],[0,.1,1]), H:[0,1.2,-.035], look:[0,1,-.02], face:[0,-.06,1],
  legs:[{ knee:[.15,.535,.44],ankle:[.17,.085,.5],front:[.25,.4,1] },{ knee:[-.15,.535,.44],ankle:[-.17,.085,.47],front:[-.25,.4,1] }],
  arms:[{ elbow:[.325,.735,.02],wrist:[.335,.7,.275],front:[.1,1,.2],down:[-.12,-.12,1],palm:[0,-1,-.1],hand:{ curl:[.3,.33,.36,.4],thumb:[.3,.4] } },
    { elbow:[-.325,.735,.02],wrist:[-.335,.7,.275],front:[-.1,1,.2],down:[.12,-.12,1],palm:[0,-1,-.1],hand:{ curl:[.3,.33,.36,.4],thumb:[.3,.4] } }],
};
const HAIRS=['#f4efe6','#d3cabd','#fffaf0','#a89c8e'].map(c=>new THREE.Color(c));
function gentleman() {
  const p=person({ pose:POSE,kind:'jacket',hem:.44,coat:'#4a4f6b',shirt:'#f7f1e4',tie:'#a33f45',pants:'#5d5a68',shoes:'#33231d',skin:'#e0ae90',hair:'#d8d1c6',brows:'#e9e2d6',style:'parted',glasses:'#b48b42',iris:'#40566e',smile:.6,rough:1.35,under:.72 });
  // Volle bakkebaarden en kin, met een snor die over de mond hangt.
  const c=new Body('#efe9de',.02); c.tube([[.074,.0,.012],[.07,-.05,.022],[.056,-.09,.045],[.026,-.118,.07],[0,-.125,.076]],[.012,.022,.03,.036,.04],{ both:true,k:.02 }).ball([0,-.105,.08],[.05,.045,.035],{ k:.02 }).ball([.038,-.075,.066],[.026,.032,.026],{ both:true,k:.02 }).limb([0,-.12,.075],[0,-.19,.095],.05,.062,{ k:.03 });
  c.rough((x,y,z)=>.0042*Math.sin(Math.atan2(x,z+.02)*30+Math.sin(y*40)*2)+.004*(noise(x*50,y*22,z*50)-.5));
  const m=new Body('#fffaf0',.006); m.tube([[.002,-.043,.104],[.018,-.05,.101],[.036,-.062,.09],[.052,-.07,.076],[.064,-.062,.066]],[.009,.0135,.0115,.007,.0025],{ both:true }); m.rough((x,y,z)=>.0012*Math.sin(x*230+y*160));
  const M=p.at.matrix(), top=[...p.head,[c.build({ cell:.0082,box:[-.105,-.27,-.03,.105,.03,.17],shade:.7 }),null],[m.build({ cell:.0052,box:[-.08,-.09,.05,.08,-.025,.13],shade:.45 }),null]];
  return join([...p.body,...top.map(([g,k,x])=>[g.applyMatrix4(M),k,x])]);
}
function armchair() {
  const c=new Body('#8a4a35',.05), o={ k:.03 };
  c.slab([0,.3,.02],[.72,.27,.78],.06,o).slab([0,.4,.06],[.6,.14,.72],.07,{ k:.012,c:'#9a553d' });
  c.slab([0,.78,-.31],[.78,1.0,.2],.09,{ k:.03,rot:[-.14,0,0] }).limb([-.3,1.25,-.41],[.3,1.25,-.41],.085,.085,o);
  for (const s of [-1,1]) { c.slab([s*.4,.4,.04],[.16,.5,.74],.06,o).limb([s*.41,.625,-.28],[s*.42,.625,.37],.082,.09,{ k:.02 }).slab([s*.4,.95,-.2],[.1,.5,.3],.05,{ k:.04,rot:[-.14,s*.25,0] }); }
  for (let j=0;j<4;j++) for (let i=0;i<5;i++) { const x=(i-2+(j%2?.5:0))*.135; if (Math.abs(x)<.3) c.ball([x,.68+j*.15,-.2-.021*j-.02],.017,{ cut:true,k:.05 }); }
  c.rough((x,y,z)=>.004*(noise(x*16,y*16,z*16)-.5));
  const L=[[c.build({ cell:.029,box:[-.56,.12,-.6,.56,1.4,.5],shade:.95 }),null,{ gloss:.42 }]];
  for (const x of [-.31,.31]) for (const z of [-.3,.36]) L.push([new THREE.CylinderGeometry(.03,.02,.17,10).translate(x,.085,z),'#4a2c1f',{ gloss:.5 }]);
  for (const s of [-1,1]) for (let i=0;i<9;i++) { const a=i/9*tau; L.push([new THREE.SphereGeometry(.0085,6,5).translate(s*.42+Math.cos(a)*.066,.625+Math.sin(a)*.066,.455),'#d9a95a',{ gloss:.8 }]); }
  return join(L);
}
const hill=(x,z)=>{ const d=Math.max(0,WALL-1.6-z); return .34*d*(1-.012*d)+.35*noise(x*.35+9,1,z*.35)*Math.min(1,d*.3)-.05; };
// De weg van de baard: over het vest, over het kleed, door de deur en dan in lussen de heuvel op. Per punt ook waar 'boven' is.
function route() {
  const co=Math.cos(TURN), si=Math.sin(TURN), chair=([x,y,z],[nx,ny,nz])=>[V(SEAT[0]+x*co+z*si,y,SEAT[2]-x*si+z*co),V(nx*co+nz*si,ny,-nx*si+nz*co)];
  const P=[[[0,1.1,.075],[0,.15,1]],[[0,1.0,.115],[0,.1,1]],[[.004,.86,.125],[0,.05,1]],[[.006,.73,.15],[0,.25,1]],[[0,.665,.24],[0,.9,.5]],[[0,.64,.38],[0,1,.2]],[[0,.6,.5],[0,.8,.7]],[[.004,.46,.6],[0,.2,1]],[[.01,.26,.64],[0,.1,1]],[[.02,.1,.7],[0,.6,.8]],[[.05,.05,.86],[0,1,.1]]].map(a=>chair(...a));
  const Y=V(0,1,0), floor=[[-.2,.62],[.35,.88],[.95,.62],[1.05,.1],[.6,-.28],[.42,-.72],[.82,-1.12],[1.36,-1.35],[DOOR,-1.78],[DOOR,-2.3]].map(([x,z])=>[V(x,.045,z),Y]); P.push(...floor);
  for (let i=1;i<=64;i++) { const u=i/64, z=-2.3-1.5*Math.min(1,i/5)-17*u, x=DOOR+(4.8+1.6*u)*Math.sin((u*6.6)*Math.PI)*smooth(0,.09,u); P.push([V(x,hill(x,z)+.07+.05*u,z),V(0,1,.25).normalize()]); }
  const line=new THREE.CatmullRomCurve3(P.map(p=>p[0]),false,'centripetal'), n=P.length-1, out=[]; let s=0, last=null;
  for (let i=0;i<=n*24;i++) { const t=i/(n*24), q=line.getPoint(t); if (last) { const d=q.distanceTo(last); if (d+0<(s>9?.12:.03)&&i<n*24) continue; s+=d; } last=q; const k=t*n, a=Math.min(n-1,Math.floor(k)); out.push({ q,s,n:P[a][1].clone().lerp(P[a+1][1],k-a).normalize() }); }
  out.forEach((o,i)=>{ o.t=out[Math.min(out.length-1,i+1)].q.clone().sub(out[Math.max(0,i-1)].q).normalize(); o.side=o.t.clone().cross(o.n).normalize(); o.up=o.side.clone().cross(o.t); });
  return out;
}
function tress(way) {
  const N=30, pos=[], core=[], col=[], at=[], idx=[], c=new THREE.Color();
  way.forEach(({ q,s,side,up },i)=>{
    const far=smooth(8,60,s), wide=(.085+.075*smooth(.05,.6,s)+.025*Math.sin(s*2.1))*(1+1.5*far), high=(.05+.012*Math.sin(s*3.3+1))*(1+1.9*far), swirl=.9*Math.sin(s*1.7)+.5*Math.sin(s*4.1);
    for (let j=0;j<N;j++) {
      const a=j/N*tau, lock=Math.cos(a*6+swirl*2.4)*.11+Math.cos(a*13-swirl*3+s*2)*.075, r=1+lock, x=Math.cos(a)*wide*r, y=Math.sin(a)*high*r*(Math.sin(a)<0?.75:1);
      core.push(q.x,q.y,q.z); pos.push(q.x+side.x*x+up.x*y,q.y+side.y*x+up.y*y,q.z+side.z*x+up.z*y); at.push(s);
      const k=noise(j*1.9+swirl*2,s*.8,3), m=noise(j*7.7,s*.35,8); c.copy(HAIRS[1]).lerp(HAIRS[2],smooth(.25,.75,k)).lerp(HAIRS[3],.7*smooth(.5,.85,m)); const sh=1+1.7*Math.min(0,lock)-.22*Math.max(0,-Math.sin(a)); col.push(c.r*sh,c.g*sh,c.b*sh);
      if (i<way.length-1) { const p=i*N+j, b=i*N+(j+1)%N; idx.push(p,p+N,b,b,p+N,b+N); }
    }
  });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('core',new THREE.Float32BufferAttribute(core,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setAttribute('at',new THREE.Float32BufferAttribute(at,1)); g.setIndex(idx); g.computeVertexNormals();
  return { g,N };
}
const room=()=>bake((g,{ box,rod,ball,disc,group,plate,mesh })=>{
  // Vloer van brede planken, lambrisering, behang met smalle strepen en een open deur.
  box(g,'#6f4c38',.1,-.1,-.35,5.2,.14,3.36,.02); for (let i=0;i<14;i++) for (let j=0;j<2;j++) { const w=5.16/2; shine(box(g,['#b98255','#a97348','#c08d60','#b07a4f'][(i*3+j*2+(i>>2))%4],.1-w/2+j*w+(i%2?.3:-.3)*0,-.02,-1.92+i*.24+.0,w-.008,.04,.232,.004),.3); }
  const L=-2.5, R=2.7, a=DOOR-.5, b=DOOR+.5, H=2.55, wall=(x0,x1,y0,y1)=>{ box(g,'#d8b981',(x0+x1)/2,(y0+y1)/2,WALL-.08,x1-x0,y1-y0,.14); for (let x=x0+.07;x<x1-.04;x+=.17) box(g,'#cfa968',x,(Math.max(y0,.95)+y1)/2,WALL-.008,.045,y1-Math.max(y0,.95),.006); };
  wall(L,a,0,H); wall(b,R,0,H); wall(a,b,2.12,H);
  for (const [x0,x1] of [[L,a-.09],[b+.09,R]]) { const n=Math.round((x1-x0)/.46), w=(x1-x0)/n; box(g,'#f2e6cd',(x0+x1)/2,.47,WALL+.005,x1-x0,.94,.03); box(g,'#fbf2de',(x0+x1)/2,.96,WALL+.03,x1-x0,.05,.07,.012); box(g,'#fbf2de',(x0+x1)/2,.07,WALL+.025,x1-x0,.14,.05,.012); for (let i=0;i<n;i++) { box(g,'#e2d2b3',x0+w*(i+.5),.52,WALL+.016,w-.1,.68,.02); box(g,'#f6ecd6',x0+w*(i+.5),.52,WALL+.024,w-.16,.62,.02,.008); } }
  box(g,'#f2e6cd',(L+R)/2,H+.02,WALL-.07,R-L+.06,.07,.24,.02);
  for (const x of [a-.04,b+.04]) box(g,'#fbf2de',x,1.08,WALL-.03,.1,2.16,.22,.015); box(g,'#fbf2de',DOOR,2.17,WALL-.03,1.2,.12,.24,.015); box(g,'#8a6a50',DOOR,.0,WALL-.1,1,.05,.3,.01);
  const d=group(g,b,0,WALL-.14); d.rotation.y=1.95; box(d,'#3f7466',-.48,1.06,0,.96,2.08,.05,.01); for (const [y,h] of [[.52,.7],[1.45,.96]]) for (const x of [-.7,-.27]) for (const z of [-.028,.028]) box(d,'#54917f',x,y,z,.32,h,.012,.006); shine(ball(d,'#e0b45c',-.88,1.0,.055,.03),.9); shine(ball(d,'#e0b45c',-.88,1.0,-.055,.03),.9);
  // Schilderij van een zeilschip op zee.
  const s=group(g,-.98,1.78,WALL+.03); box(s,'#b98a3f',0,0,0,.92,.66,.05,.02); box(s,'#e3bd6c',0,0,.02,.84,.58,.03,.015); box(s,'#bfdbe0',0,.06,.03,.74,.36,.02); box(s,'#4f8fa3',0,-.15,.034,.74,.18,.02); box(s,'#6b4430',0,-.075,.046,.2,.035,.01,.005); rod(s,'#6b4430',[0,-.06,.048],[0,.16,.048],.005); plate(s,'#fffaf0',[[.01,-.04],[.01,.15],[.12,-.03]],.006,0).position.z=.05; plate(s,'#f3e6cd',[[-.012,-.04],[-.012,.12],[-.1,-.03]],.006,0).position.z=.05;
});
function rug() {
  const out=[], rings=[[1,'#9e3b45'],[.93,'#ecd9b0'],[.88,'#3f5f7c'],[.72,'#ecd9b0'],[.68,'#9e3b45'],[.36,'#e2b565'],[.31,'#3f5f7c']];
  rings.forEach(([k,c],i)=>out.push([new THREE.CylinderGeometry(1,1,.012,72).scale(1.52*k,1,.95*k).translate(-.15,.006+i*.0012,.12),c]));
  for (let i=0;i<30;i++) { const a=i/30*tau; out.push([new THREE.CylinderGeometry(.05,.05,.004,4).translate(-.15+Math.cos(a)*1.52*.8,.0135,.12+Math.sin(a)*.95*.8),'#e2b565']); }
  return join(out);
}
function garden() {
  const W=31, D=30, A=84, B=78, pos=[], col=[], idx=[], c=new THREE.Color(), lo=new THREE.Color('#5c9a55'), hi=new THREE.Color('#a4c86a');
  for (let i=0;i<=B;i++) for (let j=0;j<=A;j++) { const v=i/B, u=j/A*2-1, z=3.6-v*D, x=.6+u*W/2*(.36+.64*Math.min(1,v*2.2)), k=noise(x*.6,2,z*.6)*.7+.3*noise(x*2.3,5,z*2.3); pos.push(x,hill(x,z)-.12*smooth(-2.6,-2,z),z); c.copy(lo).lerp(hi,k); col.push(c.r,c.g,c.b,(1-smooth(.62,1,Math.abs(u)))*(1-smooth(.86,1,v))*smooth(0,.09,v)); if (i<B&&j<A) { const p=i*(A+1)+j, q=p+A+1; idx.push(p,p+1,q,p+1,q+1,q); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,4)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const tree=()=>{ const c=new Body('#6fa95a',.35); c.ball([0,2,0],[1,.95,1]).ball([.6,1.6,.2],[.7,.6,.7],{ c:'#7fb863' }).ball([-.55,1.7,-.1],[.75,.65,.7],{ c:'#5f9a50' }).ball([.1,2.7,0],[.65,.6,.65],{ c:'#88c069' }).rough((x,y,z)=>.35*(noise(x*2.6,y*2.6,z*2.6)-.5)); return join([[c.build({ cell:.2,box:[-1.7,.6,-1.5,1.7,3.7,1.5],shade:1 })],[new THREE.CylinderGeometry(.11,.17,1.3,8).translate(0,.6,0),'#8a6a50']]); };

let shapes;
export function longBeard(root,kit) {
  mood(root,{ sky:1.35,key:3,rim:2.2,skyColor:'#fff6ea',groundColor:'#8a7a86',keyColor:'#ffe6bf',from:[-5,7,8] });
  shapes??=(()=>{ const way=route(); return { way,man:gentleman(),chair:armchair(),room:room(),rug:rug(),garden:garden(),tree:tree(),tress:tress(way) }; })();
  const { group,mesh,batch }=kit, S=shapes, skin=matte({ roughness:.72 }), world=group(root), glow=farGlow(root), long={ value:.5 };
  mesh(world,S.garden,new THREE.MeshStandardMaterial({ vertexColors:true,transparent:true,roughness:.95 })).renderOrder=-2;
  mesh(world,S.room,skin); mesh(world,S.rug,skin);
  const seat=group(world,...SEAT); seat.rotation.y=TURN; const chair=mesh(seat,S.chair,skin,0,0,-.03); chair.scale.setScalar(1.02); const man=mesh(seat,S.man,skin);
  const spots=[[-3.6,-6.4],[4.9,-5.2],[-6.8,-9.5],[7.8,-9.8],[-2.2,-15.5],[-8.5,-15],[9.6,-15.5]];
  batch(world,S.tree,skin,spots.length).update(spots.length,(o,i)=>{ const [x,z]=spots[i]; o.position.set(x,hill(x,z)-.1,z); o.rotation.y=i*2.1; o.scale.setScalar(.8+.35*rnd(i*5)); });
  const shade=batch(world,blotGeo(),blotMaterial('#2a1a20',.45),2+spots.length); shade.update(2+spots.length,(o,i)=>{ if (i>1) { const [x,z]=spots[i-2]; o.position.set(x+.4,hill(x,z)+.1,z); o.scale.set(1.6,1,1.1); } else { o.position.set(SEAT[0]+.06,.028,SEAT[2]+.05+i*.25); o.scale.set(i?.62:.85,1,i?.5:.75); } });
  const hair=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.8 }), breeze={ value:0 };
  hair.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,{ reach:long,breeze }); sh.vertexShader='attribute vec3 core; attribute float at; uniform float reach,breeze;\n'+sh.vertexShader.replace('#include <begin_vertex>',`float tip=clamp((reach-at)/min(.55,reach*.62),0.,1.), full=pow(tip,.62);
    vec3 transformed=mix(core,position,full); transformed.x+=.007*sin(at*5.-breeze*1.3)*smoothstep(1.6,3.,at);`); };
  const beard=mesh(world,S.tress.g,hair); beard.frustumCulled=false;
  // Zachte schaduw onder de baard op de vloer.
  const way=S.way, soft=way.filter((w,i)=>w.s>1.25&&(w.s<9?i%4===0:i%3===0)), under=batch(world,blotGeo(),blotMaterial('#2a1a20',.34),soft.length);
  const box=framing(world,DIR,5.6,5.9), mix=(a,b,k)=>a+(b-a)*k;
  let want=IDLE, now=IDLE, first=true, was=-1;
  return {
    height:6.1,width:5.7,dir:DIR,look:[0,0,0],halo:'#d8dcff',
    set(n) { want=n?tamed(Math.max(4,n),EXACT,MOST):IDLE; },
    update(t,dt) {
      glow();
      now=now*(want/now)**(first?1:glide(dt,5)); if (Math.abs(now/want-1)<.002) now=want; first=false;
      const L=now/100; long.value=Math.max(.12,L+.06); breeze.value=t;
      if (now!==was) {
        was=now; let k=0; while (k<way.length-1&&way[k].s<long.value) k++; S.tress.g.setDrawRange(0,Math.min(way.length-1,k+1)*S.tress.N*6);
        let m=0; while (m<soft.length&&soft[m].s<long.value-.12) m++; under.update(m,(o,i)=>{ const w=soft[i], q=w.s>9?.42:.24; o.position.set(w.q.x+.02,w.q.y-(w.s<6?.02:.0),w.q.z-.02); o.scale.set(q,1,q*.8); });
        // Eerst de heer van dichtbij, dan de kamer, dan de heuvel.
        const a=smooth(60,330,now), b=smooth(650,2600,now), f=(p,q,r)=>mix(mix(p,q,a),r,b);
        box([[f(-1.72,-1.95,-4.6),f(-.12,2.35,5.8),f(.02,-.05,-.1),f(1.62,2.3,4.6),f(-1.2,-1.6,-13),f(.1,.75,.5)]]);
      }
      man.scale.y=1+.0025*Math.sin(t*1.5);
    },
  };
}
const DIR=[.9,3.3,9];
