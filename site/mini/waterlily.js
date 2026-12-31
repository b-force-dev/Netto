// Een blad van de reuzenwaterlelie op een donkere vijver, in centimeters. Het blad wordt zo breed als de gok; wie erop past, komt erop zitten.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise, mirror } from '../clay.js';
import { bake, loft, shine } from '../craft.js';
import { matte } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { follow, framing, smooth } from './diorama.js';
import { farGlow } from './backdrop.js';
import { glide } from './flow.js';

/* Straal 1. Vlak vanbinnen, met een opstaande rand en twee inkepingen waar regenwater uit kan lopen. */
function padGeo(lip=.1) {
  const pos=[], idx=[], N=200, ring=[...Array.from({ length:26 },(_,i)=>[i/25*.955,0]),[.972,.12],[.985,.36],[.992,.7],[1,1],[1.012,.98],[1.01,.6],[1.0,.2],[.985,-.12],[.9,-.2]];
  for (const [r,h] of ring) for (let j=0; j<N; j++) {
    const a=j/N*tau, gap=Math.min(Math.abs(Math.sin(a/2)),Math.abs(Math.cos(a/2))), notch=1-.93*Math.exp(-((gap/.035)**2)), wave=1+.012*Math.sin(a*7)+.008*Math.sin(a*17+1), rr=r*(1-.03*Math.exp(-((gap/.03)**2))*(r>.9?1:0))*(r>.9?wave:1);
    pos.push(Math.sin(a)*rr,h*lip*(h>0?notch*(1+.1*Math.sin(a*9)):1)+(h===0?.004*Math.sin(r*40)*r:0),Math.cos(a)*rr);
  }
  for (let i=0; i<ring.length-1; i++) for (let j=0; j<N; j++) { const a=i*N+j, b=i*N+(j+1)%N, c=a+N, d=b+N; idx.push(a,c,b,b,c,d); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Nerven vertakken naar buiten toe; daartussen bolt het blad een beetje op.
function leafSkin() {
  const m=new THREE.MeshStandardMaterial({ roughness:.5,side:THREE.DoubleSide });
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vAt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;');
    sh.fragmentShader=`varying vec3 vAt;
      float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      float spoke(float a,float k,float r){ float f=abs(fract(a*k+.5)-.5)/k*6.2832*r; return f; }
      float relief(vec2 p){ float r=length(p), a=atan(p.x,p.y)/6.2832+.012*(n2(p*5.)-.5)*(1.-r);
        float d=spoke(a,14.,r); d=min(d,mix(9.,spoke(a+.5/14.,14.,r),smoothstep(.2,.24,r))); d=min(d,mix(9.,spoke(a+.25/14.,28.,r),smoothstep(.46,.5,r)));
        float c=abs(fract(r*11.+.35*sin(a*6.2832*14.)+.5)-.5)/11.; float w=.0065*(1.25-r);
        return max(1.-smoothstep(w*.4,w*2.6,d),.55*(1.-smoothstep(.002,.011,c))*smoothstep(.12,.3,r)); }\n`+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float r=length(vAt.xz), vein=relief(vAt.xz)*step(r,.965), lip=smoothstep(.958,.99,r), out_=smoothstep(.0,.006,length(vAt.xz)-1.-.0)*0.+(gl_FrontFacing?0.:1.);
        vec3 leaf=mix(vec3(.07,.22,.055),vec3(.15,.34,.08),n2(vAt.xz*3.2)*.6+.4*n2(vAt.xz*11.)); leaf=mix(leaf,vec3(.34,.5,.16),vein*.6); leaf=mix(leaf,vec3(.3,.42,.1),smoothstep(.55,.95,r)*.35);
        leaf=mix(leaf,vec3(.46,.6,.2),lip*.75); leaf=mix(leaf,vec3(.42,.1,.13),step(1.0005,r)*.0+smoothstep(.0,.08,vAt.y)*smoothstep(.985,1.004,r)*.8);
        diffuseColor.rgb=leaf*(.86+.2*n2(vAt.xz*40.));`)
      .replace('#include <normal_fragment_maps>',`{ float hh=(1.-vein)*.02+.002*n2(vAt.xz*30.); vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),ra=cross(py,normal),rb=cross(normal,px); float dt=dot(px,ra), sc=1./max(length(px)/max(length(dFdx(vAt)),1e-6),1e-6);
        normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(hh)*ra+dFdy(hh)*rb)/sc); }`);
  };
  return m;
}

/* Kikker van 1 lang, zittend, met de kop naar +z. */
function frogGeo() {
  const G='#5aa23a', D='#3f7f2c', P='#e8e6b4', c=new Clay(G,.06);
  c.ball([0,.27,-.1],[.27,.2,.36],{ rot:[-.42,0,0] }).ball([0,.42,.24],[.245,.13,.24],{ k:.1,rot:[.05,0,0] }).ball([0,.35,.34],[.2,.07,.17],{ c:P,k:.05,edge:.03 }).ball([0,.22,.1],[.2,.16,.22],{ c:P,k:.08,edge:.03 })
    .ball([.145,.545,.26],[.082,.08,.082],{ both:true,k:.04 })
    // Achterpoten opgevouwen, voorpoten recht.
    .limb([.2,.2,-.3],[.42,.24,.08],.12,.095,{ both:true,k:.05 }).limb([.42,.22,.08],[.3,.07,-.26],.07,.045,{ both:true,k:.03 }).limb([.3,.045,-.26],[.44,.03,.06],.04,.03,{ both:true,k:.03 })
    .limb([.19,.3,.16],[.25,.14,.28],.065,.05,{ both:true,k:.04 }).limb([.25,.14,.28],[.21,.03,.37],.045,.032,{ both:true,k:.03 });
  for (const [x,z] of [[.32,.17],[.44,.2],[.54,.14]]) c.limb([.44,.025,.05],[x+.04,.018,z],.022,.02,{ both:true,k:.015 }).ball([x+.04,.02,z],[.03,.018,.03],{ both:true,k:.01 });
  for (const [x,z] of [[.12,.45],[.2,.49],[.29,.46]]) c.limb([.21,.025,.37],[x,.016,z],.018,.016,{ both:true,k:.012 }).ball([x,.018,z],[.024,.016,.024],{ both:true,k:.01 });
  for (const [x,y,z,r] of [[.12,.44,-.05,.05],[-.1,.4,-.16,.06],[.05,.3,-.36,.05],[-.16,.33,-.02,.045],[.17,.3,-.22,.045],[0,.5,.1,.04]]) c.paint([x,y,z],[r,r*1.4,r],D,{ soft:.4 });
  c.paint([.2,.36,.4],[.1,.02,.16],D,{ both:true,soft:.5 }).rough((x,y,z)=>.004*noise(x*40,y*40,z*40));
  const list=[[c.build({ cell:.023,box:[-.62,-.01,-.52,.62,.68,.6],floor:0,shade:.8 }),null,{ gloss:.4 }]];
  for (const s of [-1,1]) list.push([orb(s*.182,.565,.283,.05,.056,.056,[0,s*.5,0],16),'#e2a72e',{ gloss:.9 }],[orb(s*.205,.567,.303,.037,.024,.043,[0,s*.55,0],14),'#0d0a08',{ gloss:1 }],[orb(s*.224,.59,.325,.011,.011,.011,[0,0,0],8),[3,3,3]]);
  list.push([wire([[-.21,.375,.36],[-.13,.385,.45],[0,.39,.485],[.13,.385,.45],[.21,.375,.36]],.007,5,24),'#2f5a22']);
  return join(list);
}
/* Blauwe reiger, 1 hoog, van opzij: de snavel wijst naar +x. */
function heronGeo() {
  const G='#8fa3b8', W='#eef2f4', K='#232a3a', c=new Clay(G,.035);
  c.ball([-.03,.49,0],[.155,.092,.078],{ rot:[0,0,.42] }).ball([-.13,.425,0],[.12,.05,.055],{ rot:[0,0,.62] }).ball([.055,.53,0],[.075,.075,.06],{ c:W,k:.05 })
    .tube([[.075,.55,0],[.135,.62,0],[.11,.7,0],[.06,.77,0],[.065,.855,0],[.1,.905,0]],[.045,.034,.026,.023,.023,.026],{ c:W,k:.02 }).ball([.118,.915,0],[.045,.029,.026],{ c:W,k:.015 })
    .paint([.1,.945,0],[.055,.016,.03],K,{ soft:.4 }).paint([-.11,.44,.06],[.12,.05,.05],'#4d5c73',{ both:false,soft:.5 }).paint([-.11,.44,-.06],[.12,.05,.05],'#4d5c73',{ soft:.5 });
  for (let i=0; i<4; i++) c.paint([.13-.012*i,.62+.045*i,.02],[.01,.018,.03],K,{ soft:.4 });
  c.rough((x,y,z)=>x<.03&&y<.56?.003*Math.sin((x*.9+y)*110)*(Math.abs(z)>.03?1:0):0);
  const list=[[c.build({ cell:.0115,box:[-.27,.33,-.1,.19,.97,.1],shade:.7 })]];
  const beak=new THREE.ConeGeometry(.0165,.155,10).rotateZ(-Math.PI/2).scale(1,1,.8).translate(.232,.908,0); list.push([beak,'#e0a83c',{ gloss:.4 }]);
  list.push([wire([[.085,.94,0],[.02,.93,0],[-.05,.9,.004]],.0055,5,12),K]);
  for (const s of [-1,1]) list.push([orb(.128,.922,s*.022,.0075,.0075,.005,[0,0,0],8),'#f2c53a'],[orb(.13,.922,s*.0255,.004,.004,.003,[0,0,0],8),'#0d0a08']);
  const leg=(z,dx)=>{ const L='#a38a5c'; list.push([wire([[.0,.45,z],[.005+dx*.3,.33,z]],.016,7,3),G],[wire([[.005+dx*.3,.34,z],[-.012+dx*.6,.2,z],[.0+dx,.012,z]],.0068,6,12),L],[orb(-.012+dx*.6,.2,z,.0105,.013,.0105,[0,0,0],8),L]); for (const a of [-.45,0,.45,Math.PI]) list.push([wire([[dx,.01,z],[dx+Math.cos(a)*(a>3?.035:.062),.005,z+Math.sin(a)*.05]],.005,5,3),L]); };
  leg(.026,.02); leg(-.026,-.03);
  return join(list);
}
/* Houten roeiboot van 1 lang, met twee bankjes en de riemen binnenboord. */
function boatGeo() {
  const S=19, half=x=>.175*Math.sqrt(Math.max(0,1-Math.abs(x*2)**(x>0?2.3:5)))*(x<-.42?.84:1)+.004, rail=x=>.155+.1*x*x*(x>0?1.7:.7), keel=x=>.012+.42*Math.max(0,x-.26)**1.7;
  const hull=(d)=>loft(Array.from({ length:S },(_,i)=>{ const x=-.485+.97*i/(S-1), w=half(x)-d, t=rail(x), k=keel(x)+d*.9, U=[]; for (let j=0; j<=14; j++) { const a=(j/14*2-1)*Math.PI/2, q=Math.sin(a); U.push([x,k+(t-k)*Math.abs(q)**2.4,Math.max(.002,w)*Math.sign(q)*Math.abs(q)**.62]); } return U.concat(d?[]:[]); }),{ caps:false });
  const out=hull(0), inn=hull(.012); const flip=g=>{ const q=g.index.array; for (let i=0; i<q.length; i+=3) [q[i],q[i+1]]=[q[i+1],q[i]]; const n=g.attributes.normal.array; for (let i=0; i<n.length; i++) n[i]=-n[i]; return g; };
  // De lus is open aan de bovenkant: haal het laatste vlak (van boord naar boord) weg.
  for (const g of [out,inn]) { const q=[...g.index.array], n=15, keep=[]; for (let i=0; i<q.length; i+=6) if ((i/6)%n!==n-1) keep.push(...q.slice(i,i+6)); g.setIndex(keep); g.computeVertexNormals(); }
  return join([[out,'#b8492f'],[inn,'#d9a468'],[bake((g,{ curve,box,rod,ball })=>{
    for (const s of [-1,1]) { curve(g,'#f3e4c4',Array.from({ length:S },(_,i)=>{ const x=-.485+.97*i/(S-1); return [x,rail(x)+.004,s*half(x)]; }),.0095); curve(g,'#8e3322',Array.from({ length:15 },(_,i)=>{ const x=-.47+.88*i/14; return [x,rail(x)*.72+keel(x)*.3,s*(half(x)*.985+.001)]; }),.0035); }
    box(g,'#c98d52',-.483,.1,0,.014,.15,.27,.004); for (const x of [-.27,.02,.27]) box(g,'#e7bd85',x,.125,0,.075,.014,half(x)*1.86,.004); box(g,'#a97442',-.05,.03,0,.62,.012,.13,.004);
    for (const s of [-1,1]) { rod(g,'#e9cf9c',[-.42,.16,s*.05],[.36,.185,s*.085],.0075); box(g,'#e9cf9c',-.44,.158,s*.045,.13,.008,.042,.003); shine(ball(g,'#5d6472',-.02,rail(0)+.02,s*half(0),.011),.6); }
  })]]);
}
/* Houten huisje op palen, 1 breed. */
const cabinGeo=()=>bake((g,{ box,plate,disc,rod })=>{
  const W='#b5482f', T='#f3e7d0';
  box(g,'#8a6242',0,.05,.1,1.15,.05,1.12,.01); for (let i=0; i<9; i++) box(g,i%2?W:'#a84029',-.44+i*.11,.4,0,.108,.66,.78,.006);
  for (const z of [-.4,.4]) plate(g,W,[[-.49,.72],[.49,.72],[0,1.12]],.03,0).position.z=z*.95;
  for (const s of [-1,1]) { const r=box(g,'#4a4e63',s*.29,.93,0,.76,.045,1.0,.01); r.rotation.z=-s*.685; box(g,T,s*.49,.4,.4,.05,.66,.03,.005); }
  box(g,T,-.2,.34,.4,.26,.54,.02,.004); box(g,'#3f6d78',-.2,.34,.412,.2,.48,.02,.004); box(g,T,.22,.44,.4,.28,.28,.02,.004); box(g,'#ffd98a',.22,.44,.412,.22,.22,.02); box(g,T,.22,.44,.425,.014,.22,.01); box(g,T,.22,.44,.425,.22,.014,.01);
  box(g,'#c77a5a',.26,1.12,-.15,.11,.3,.11,.01); for (const x of [-.52,.52]) rod(g,T,[x,.07,.62],[x,.32,.62],.014); 
});
const flowerGeo=()=>{ const list=[]; for (const [n,r,up,size,c] of [[13,.2,.32,.62,'#ffd6e4'],[12,.16,.72,.56,'#ffe7ee'],[9,.1,1.08,.46,'#fff3f4']]) for (let i=0; i<n; i++) { const a=(i+n*.13)/n*tau, g=new THREE.SphereGeometry(1,10,8); g.scale(size*.24,size*.05,size*.5).translate(0,0,size*.46).rotateX(-up).translate(0,.04,r*.4).rotateY(a); list.push([g,c]); } list.push([orb(0,.16,0,.12,.1,.12),'#f0b8c8']); return join(list); };

let shapes;
export function waterLily(root,kit) {
  shapes??={ pad:padGeo(),frog:frogGeo(),heron:heronGeo(),boat:boatGeo(),cabin:cabinGeo(),flower:flowerGeo() };
  mood(root,{ sky:1.25,key:3.0,rim:2.2,skyColor:'#d9fff0',groundColor:'#1d5a56',keyColor:'#fff0c9',rimColor:'#9af0e0',from:[-6,8,5] });
  const { group,mesh }=kit, night=root.parent.background, glow=farGlow(root), dir=[.7,4.6,9], frame=framing(group(root),dir,7.4,6.6), all=root.children[0], paint=matte(), walk=follow(6);
  const u={ time:{ value:0 },size:{ value:1 },mid:{ value:new THREE.Vector3() },ring:{ value:9 },night:{ value:night } };
  const pond=mesh(root,new THREE.PlaneGeometry(60,46).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:u,
    vertexShader:'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`varying vec3 w; uniform float time,size,ring; uniform vec3 mid,night;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float wave(vec2 p){ float d=length(p-mid.xz)-size; return .3*n(p*vec2(.55,1.1)+time*.1)+.085*n(p*vec2(1.6,3.4)-time*.15)+.09*sin((d-ring)*9.)*exp(-pow((d-ring)*1.5,2.))*exp(-ring*.6); }
      void main(){
        vec2 p=w.xz; float e=.05, a=wave(p); vec3 N=normalize(vec3(a-wave(p+vec2(e,0.)),e*2.6,a-wave(p+vec2(0.,e)))), V=normalize(cameraPosition-w), R=reflect(-V,N);
        float fres=.05+.95*pow(1.-max(dot(V,N),0.),4.), d=length(p-mid.xz)-size; vec3 deep=mix(vec3(.004,.035,.045),vec3(.01,.1,.095),n(p*.3+4.));
        vec3 sky=mix(vec3(.5,.85,.62),vec3(.05,.33,.36),smoothstep(.1,.85,R.y)); vec3 c=deep+sky*fres*1.6; c+=vec3(1.,.95,.75)*pow(max(dot(R,normalize(vec3(-.42,.62,-.5))),0.),90.)*.9;
        c*=1.-.6*exp(-max(d,0.)*5./max(size,.4)); c+=vec3(.5,.8,.7)*.1*smoothstep(.05,0.,abs(d-.04));
        float f=1.-smoothstep(.35,1.,length((p-vec2(0.,-1.))/vec2(15.,11.))); gl_FragColor=vec4(mix(night,c,f),f);
        #include <colorspace_fragment>
      }` }));
  pond.renderOrder=-1;
  const leaf=group(all), pad=mesh(leaf,shapes.pad,leafSkin());
  // Een paar kleinere bladeren en een bloem horen bij dezelfde plant en groeien dus mee.
  const kin=[[-1.55,-1.05,.5,.6],[1.62,-.95,.62,2.1],[1.28,1.2,.3,4]].map(([x,z,s,a])=>{ const m=mesh(leaf,shapes.pad,pad.material,x,.006,z); m.scale.setScalar(s); m.rotation.y=a; return m; }), flower=mesh(leaf,shapes.flower,paint,-1.12,.02,.72); flower.scale.setScalar(.3);
  // [vorm, lengte in cm, vanaf welke breedte, plek (in delen van de straal), draai]
  const cast=[[shapes.frog,9,0,.12,.3,.5],[shapes.heron,95,72,-.36,-.3,-.25],[shapes.boat,380,680,.14,.34,.42],[shapes.cabin,520,1700,-.3,-.42,-.32]].map(([geo,cm,from,x,z,turn])=>{ const m=mesh(all,geo,paint); m.rotation.y=turn; return { m,cm,from,x,z,k:0 }; });
  let n=0, first=true, last=0, ring=9;
  return {
    height:6.9,width:7.8,dir,look:[0,-.1,0],halo:'#3fd0b0',
    set(v) { if (v&&v!==n) ring=0; n=v; walk.set(Math.max(4,v>2600?2600+1900*(v-2600)/(v-2600+9000):v)); if (!v) walk.set(120); },
    update(t,dt) {
      glow(); const k=first?1:glide(dt,6), wide=walk.step(dt), r=wide/2; ring=Math.min(9,ring+dt*1.6);
      leaf.scale.set(r,r*Math.min(1,.55+r/220),r); leaf.position.y=0;
      const boxes=[[-r*1.02,r*1.02,0,r*.1,-r,r]];
      for (const c of cast) {
        const on=n>0&&n>=c.from; c.k+=((on?1:0)-c.k)*k; if (c.k<.004) c.k=on?.01:0; c.m.visible=c.k>0; const s=c.cm*(first?1:.25+.75*c.k);
        const near=c.cm===9?Math.min(1,Math.max(0,(wide-14)/30)):1; c.m.scale.setScalar(s); c.m.position.set(c.x*r*near,(c.cm===380?-.4:0)+.004*r,c.z*r*near);
        if (on) boxes.push([c.x*r*near-c.cm*.5,c.x*r*near+c.cm*.5,0,c.cm*(c.cm===380?.3:c.cm===9?.62:1),c.z*r*near-c.cm*.4,c.z*r*near+c.cm*.4]);
      }
      cast[0].m.rotation.y=.5+.06*Math.sin(t*.7); cast[0].m.scale.y*=1+.018*Math.sin(t*2.6);
      const scale=frame(boxes); u.size.value=r*scale; u.mid.value.copy(all.position); pond.position.y=all.position.y-.03; u.time.value=t; u.ring.value=ring; all.rotation.y=.02*Math.sin(t*.3); first=false; last=wide;
    },
  };
}
