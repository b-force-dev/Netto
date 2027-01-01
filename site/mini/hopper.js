/* De kortste lijnvlucht: van Westray naar Papa Westray. De gok is de vluchttijd, en dus de afstand. Bij 1 passen de eilanden bijna
   in elkaar en springt het toestel over een kier; bij onzin ligt de overkant voorbij de horizon, in de ruimte. */
import * as THREE from 'three';
import { V, rnd, clamp, calm } from '../worlds.js';
import { bake, loft, shine } from '../craft.js';
import { matte } from '../studio.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { lens, mix } from './lens.js';
import * as O from './orkney.js';

const WHITE='#fbfaf4', NAVY='#1d3a6b', RED='#e5483a', GREY='#aebccb', GLASS='#17304c';

/* Hoogdekker met twee zuigermotoren, een rechte vleugel boven op de romp en een vast onderstel. Neus naar +x. */
function islander() {
  const N=84, side=(x,y,w,h,q)=>Array.from({length:N},(_,i)=>{ const a=i/N*tau, c=Math.cos(a), s=Math.sin(a), k=(Math.abs(c)**q+Math.abs(s)**q)**(-1/q); return [x,y+c*k*h,s*k*w]; });
  const hull=loft([[-1.42,.2,.015,.05,2],[-1.36,.19,.035,.085,2],[-1.0,.13,.085,.15,2.6],[-.55,.05,.165,.215,3.2],[-.2,.01,.2,.24,3.6],[.62,.0,.2,.245,3.6],[.8,-.015,.196,.225,3.3],[.93,-.055,.182,.175,2.8],[1.1,-.085,.15,.13,2.4],[1.24,-.1,.1,.09,2.1],[1.32,-.105,.035,.035,2]]
    .map(r=>side(...r)),{color:(x,y)=>new THREE.Color(y<-.1-.02*x?NAVY:y<-.062-.02*x?RED:WHITE).toArray()});
  const foil=[[0,.0],[.04,.45],[.14,.9],[.32,1],[.6,.7],[1,.05]];
  const wing=(span,chord,thick,tint='#eef2f4')=>loft([-1,0,1].map(u=>{
    const z=u*span/2, c=chord, top=foil.map(([a,b])=>[c*(.35-a),b*thick*.62,z]), low=foil.slice(1,-1).reverse().map(([a,b])=>[c*(.35-a),-b*thick*.3,z]);
    return [...top,...low];
  }),{color:()=>new THREE.Color(tint).toArray()});
  return bake((g,{group,box,ball,disc,rod,plate})=>{
    // Ramen: een doorlopende rij per kant en een schuine voorruit.
    for (const s of [-1,1]) {
      for (let i=0; i<5; i++) shine(box(g,GLASS,-.36+i*.225,.085,s*.199,.165,.135,.014,.03),.9);
      const pane=shine(box(g,GLASS,.8,.075,s*.184,.13,.13,.018,.025),.9); pane.rotation.y=s*.16;
      box(g,GREY,.6,-.06,s*.2,.006,.3,.008);
      // Motorgondel met propellernaaf onder de vleugel.
      const m=group(g,.32,.215,s*.62);
      const pod=ball(m,WHITE,-.03,0,0,.34,.095,.09); pod.rotation.z=-.03;
      disc(m,NAVY,.25,0,0,.082,.07,.07,20).rotation.z=-Math.PI/2; shine(ball(m,RED,.315,0,0,.06,.036,.036));
      box(m,'#26344a',.285,-.03,0,.02,.03,.11,.008);
      // Poot met twee wielen achter elke motor.
      rod(g,GREY,[.17,.15,s*.62],[.12,-.36,s*.62],.026);
      for (const d of [-.05,.05]) { const w=disc(g,'#1c2430',.12,-.41,s*.62+d,.085,.05,.085,22); w.rotation.x=Math.PI/2; const h=disc(g,GREY,.12,-.41,s*.62+d*1.3,.035,.05,.035,14); h.rotation.x=Math.PI/2; }
    }
    const front=shine(box(g,GLASS,.945,.085,0,.02,.155,.3,.012),.9); front.rotation.z=1.02;
    box(g,WHITE,.945,.092,0,.03,.17,.014).rotation.z=1.02;
    rod(g,GREY,[.98,-.2,0],[1.03,-.38,0],.02); const w=disc(g,'#1c2430',1.03,-.42,0,.07,.05,.07,20); w.rotation.x=Math.PI/2;
    // Kielvlak met een ronde rugvin.
    plate(g,NAVY,[[-1.42,.2],[-1.5,.78],[-1.25,.8],[-1.02,.42],[-.62,.235]],.035,.012);
    plate(g,RED,[[-1.485,.665],[-1.5,.78],[-1.25,.8],[-1.165,.665]],.05,.01);
    box(g,WHITE,.1,.255,0,.5,.07,.3,.03);
  },[[hull,null,{gloss:.45}],[wing(3.1,.52,.075).translate(.13,.3,0),null,{gloss:.3}],[wing(1.15,.3,.045).translate(-1.24,.235,0),null,{gloss:.3}],
    ...[-1,1].flatMap(s=>[[wing(.2,.5,.07,RED).translate(.13,.3,s*1.65),null,{gloss:.3}],[wing(.05,.28,.04,NAVY).translate(-1.24,.235,s*.6),null]])]);
}

const SIZE=4.3, FEET=.495*SIZE, { TOP, EDGE, SUN, NEAR, NEARZ, FAR, FARZ }=O;
const SPEED=14, HIDE=3.2;   // meter per seconde in dit beeld; vanaf 10^HIDE seconden ligt de overkant achter de horizon
export function hopper(root) {
  const scene=root.parent, u=O.northern();
  O.sky(root,u);
  mood(root,{ sky:1.3,skyColor:'#cfe2fb',groundColor:'#71874e',key:3.7,keyColor:'#ffe9c2',rim:.7,rimColor:'#cfe6ff' });
  const [,sun]=scene.children.filter(o=>o.isLight), S=sun.shadow.camera; sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.05; sun.shadow.radius=3; Object.assign(S,{ left:-46,right:46,top:46,bottom:-46,near:10,far:260 }); S.updateProjectionMatrix(); scene.add(sun.target); sun.target.position.set(0,TOP,12); sun.position.copy(sun.target.position).addScaledVector(SUN,120);
  O.sea(root,u);
  const grass=O.clear(new THREE.MeshLambertMaterial({ vertexColors:true }),u,{ colour:`{ float d=length(vWorld-cameraPosition), a=texture2D(tex,vRest.xz/3.1).b, b=texture2D(tex,vRest.xz/11.).r; float up=smoothstep(10.,13.5,vRest.y); diffuseColor.rgb*=mix(1.,.80+.26*a+.18*b,clamp(1.5-d/260.,.0,1.)*up); diffuseColor.rgb*=mix(.52+.55*texture2D(tex,vec2(vRest.x*.9+vRest.z*.4,vRest.y*2.6)/17.).r+.45*texture2D(tex,vec2((vRest.x+vRest.z)*1.6,vRest.y)/6.).b,1.,up); diffuseColor.rgb*=1.+.07*smoothstep(-.3,.3,sin(vRest.x*1.15))*step(abs(vRest.x),8.4)*up; diffuseColor.rgb*=mix(.62,1.06,smoothstep(.38,.55,texture2D(tex,vWorld.xz/210.+vec2(time*.0035,.12)).r)); }` }), skin=O.clear(matte(),u);
  const put=(parent,g,m=skin,shadow=true)=>{ const q=new THREE.Mesh(g,m); q.castShadow=shadow; q.receiveShadow=true; q.frustumCulled=false; parent.add(q); return q; };
  put(root,O.island(1,NEAR[0],NEAR[1],NEARZ),grass,false); put(root,O.nearThings(NEARZ)); O.meadow(root,u,NEARZ);
  const over=new THREE.Group(); root.add(over); put(over,O.island(-1,FAR[0],FAR[1],FARZ),grass,false); put(over,O.farThings(FARZ),skin,false); const keel=put(over,O.keel(FAR[0],FAR[1],FARZ),new THREE.MeshLambertMaterial({ vertexColors:true,flatShading:true }),false); keel.visible=false;
  const post=O.signpost(root,u); post.position.set(11.6,TOP-.1,6.5); post.rotation.y=.16;

  // Schapen op vaste plekken, met de neus naar het toestel of in het gras.
  const FLOCK=[[-12.6,13,1.1,1],[-15.2,9.4,2.3,1.06],[-22,19,.4,.95],[-13.4,20.5,2.0,.92],[14.6,14.5,-1.7,1],[25.5,16,-.7,1.05],[-33,13,1.0,1],[-37,17,2.6,.96],[40,2,-2.2,1],[-12.2,3.5,1.9,1.02]], ram=O.sheep(), flock=new THREE.InstancedMesh(ram,skin,FLOCK.length+12), o=new THREE.Object3D(); flock.castShadow=true; flock.frustumCulled=false; root.add(flock);
  FLOCK.forEach(([x,z,a,s],i)=>{ o.position.set(x,O.heightOf(1,x,z,NEARZ)-.02,z); o.rotation.set(0,a,0); o.scale.setScalar(s*1.75); o.updateMatrix(); flock.setMatrixAt(i,o.matrix); }); flock.count=FLOCK.length;
  const away=new THREE.InstancedMesh(ram,skin,7); away.frustumCulled=false; over.add(away); for (let i=0; i<7; i++) { const x=(i%2?1:-1)*(13+30*rnd(i+3)), z=-27-22*rnd(i+8); o.position.set(x,O.heightOf(-1,x,z,FARZ)-.02,z); o.rotation.set(0,rnd(i)*6,0); o.scale.setScalar(1.75); o.updateMatrix(); away.setMatrixAt(i,o.matrix); }
  const jumper=put(root,ram);

  const plane=new THREE.Group(); root.add(plane); put(plane,islander()); const blade=bake((g,{ box })=>{ for (const s of [-1,1]) { const b=box(g,'#26344a',0,s*.135,0,.014,.25,.035,.006); b.rotation.y=s*.4; box(g,'#ffd45c',0,s*.25,0,.015,.03,.034,.005); } });
  const props=[-1,1].map(s=>{ const m=put(plane,blade); m.position.set(.65,.215,s*.62); return m; }), blur=new THREE.MeshBasicMaterial({ color:'#eef6ff',transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide }); for (const s of [-1,1]) { const d=new THREE.Mesh(new THREE.CircleGeometry(.27,32),blur); d.position.set(.655,.215,s*.62); d.rotation.y=Math.PI/2; plane.add(d); }

  // Condensspoor van de startbaan tot het toestel.
  const SEG=72, trail=new THREE.BufferGeometry(), tp=new Float32Array((SEG+1)*6), ta=new Float32Array((SEG+1)*2*2), ti=[]; for (let i=0; i<=SEG; i++) { ta.set([i/SEG,-1,i/SEG,1],i*4); if (i<SEG) ti.push(i*2,i*2+2,i*2+1,i*2+1,i*2+2,i*2+3); } trail.setAttribute('position',new THREE.BufferAttribute(tp,3)); trail.setAttribute('at',new THREE.BufferAttribute(ta,2)); trail.setIndex(ti);
  const streak={ value:0 }, smoke=new THREE.Mesh(trail,new THREE.ShaderMaterial({ uniforms:{ ...u,streak },transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'attribute vec2 at; varying vec2 q; varying vec3 w; void main(){ q=at; w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',fragmentShader:`varying vec2 q; varying vec3 w; uniform float streak; ${O.GLSL} void main(){ float k=texture2D(tex,vec2(q.x*7.,q.y*.12+.3)).r, a=(1.-q.y*q.y)*smoothstep(0.,.12,q.x)*smoothstep(1.,.985,q.x)*(.35+.9*smoothstep(.3,.7,k))*streak; gl_FragColor=vec4(vec3(1.),clamp(a,0.,.9));
    #include <colorspace_fragment>
  }` })); smoke.frustumCulled=false; smoke.renderOrder=7; root.add(smoke);
  // Zeemist: zonder gok verbergt een bank hoe ver de overkant ligt.
  const bank=new THREE.Mesh(new THREE.PlaneGeometry(2600,150),new THREE.ShaderMaterial({ uniforms:u,transparent:true,depthWrite:false,vertexShader:'varying vec2 p; varying vec3 w; void main(){ p=uv; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',fragmentShader:`varying vec2 p; varying vec3 w; ${O.GLSL} void main(){ vec2 q=w.xy/vec2(520.,210.); float k=texture2D(tex,q+vec2(time*.004,0.)).r*.6+texture2D(tex,q*vec2(2.2,2.6)-vec2(time*.006,.3)).r*.4; float a=smoothstep(1.,.05,p.y+(.5-k)*1.1)*smoothstep(0.,.12,p.y); vec3 c=mix(haze(w-cameraPosition),vec3(.96,.97,.98),.35+.5*smoothstep(.35,.65,k)); gl_FragColor=vec4(c,clamp(a*1.35,0.,.97)*veil);
    #include <colorspace_fragment>
  }` })); bank.position.set(0,66,-430); bank.renderOrder=6; bank.frustumCulled=false; root.add(bank);

  const s={ l:0,on:0,fog:1,pos:0 }; let n=0, first=true, p=0, way=1, wait=0, fresh=false, gap=0, slim=0;
  const at=V(), ahead=V(), q=V(), eye=V(0,40,80), A=V(), B=V(), M=V();
  /* De vlucht duurt echt zo lang als de gok, tot ruim drie minuten. Daarboven gaat hij sneller, anders zie je hem nooit aankomen. */
  const time=()=>n<=200?Math.max(1,n):200-150*(1-Math.exp(-Math.log10(n/200)*3));
  const path=(k,out)=>{ // van strook naar strook, met een boog; hoog en ver bij een lange vlucht
    A.set(0,TOP,EDGE+9); B.set(0,TOP,EDGE-9).applyMatrix4(over.matrixWorld); const far=A.distanceTo(B), top=mix(Math.min(170,2.4+far*.085),far*.03,u.space.value); M.lerpVectors(A,B,k); const e=smooth(0,1,Math.min(1,k/.42))*smooth(0,1,Math.min(1,(1-k)/.42)); return out.copy(M).setY(M.y+top*(far<60?Math.sin(Math.PI*k):e)); };
  lens(scene,{ near:.8,far:120000,
    fit:h=>{ slim=h; const l=s.l*s.on, low=smooth(0,1.4,l), up=smooth(HIDE,4.6,l), a=s.on, W=mix(mix(17.5,14.5,h),mix(23,15.5,h),a), pts=[[-W,TOP,6],[W,TOP,6],[0,TOP-.5,mix(17,19,a)],[0,TOP+mix(mix(8.5,11,h),mix(11,15,h),a),-8],[-W*.7,TOP+5,3]];
      return { dir:[mix(mix(.20,.12,h),mix(.16,.035,h),low*a),mix(.135,mix(.40,mix(.19,.12,up),low),a),1],pts,lift:mix(.8,mix(.45,.8,low),a) }; },
    after:c=>{ eye.copy(c.position); } });

  return { width:50,height:34,dir:[.2,.3,1],look:[0,TOP,0],
    set(v,real) { if (n!==v||real) fresh=true; n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(m=>m.isSprite); if (pool) pool.visible=false; }
      const want=n?Math.log10(n):0, k=glide(dt,4.5), go=(key,to,f=k)=>{ s[key]+=(to-s[key])*f; if (Math.abs(to-s[key])<.0008) s[key]=to; };
      go('l',want); go('on',n?1:0); go('fog',n?0:1); u.veil.value=s.fog; bank.visible=s.fog>.01;
      const l=s.l, secs=10**l, up=smooth(HIDE+.15,8.2,l), gone=l>HIDE+.12;
      u.space.value=smooth(HIDE,5.6,l); u.ball.value=10**mix(6.3,3.95,smooth(2.6,5.2,l)); u.time.value=t;
      // De overkant: eerst eerlijk verder weg en achter de kim, daarna komt hij als een eigen wereldje boven de horizon uit.
      keel.visible=gone;
      if (!gone) { gap=n||s.on>.02?SPEED*secs-3:620; gap=mix(620,gap,s.on); const drop=gap*gap/(2*u.ball.value); over.position.set(gap*.045*(1-.8*slim),-drop,-gap); over.rotation.set(0,0,0); over.scale.setScalar(1); u.far.value.set(over.position.x,FARZ-gap,1); }
      else { const e=smooth(HIDE+.12,4.7,l), lift=mix(-.13,.075+.055*smooth(4.7,9,l),e), size=mix(.34,.21,smooth(4.4,9,l)), D=2600, w=size*D/(FAR[0]*2), dip=Math.sqrt(2*Math.max(5,eye.y)/u.ball.value); over.scale.setScalar(w); over.rotation.set(.30,.16*Math.sin(t*.13)-.25,.05*Math.sin(t*.21)-.06); q.set(0,30,FARZ).multiplyScalar(w).applyEuler(over.rotation); over.position.set(eye.x+D*mix(.09,.035,slim),eye.y+(lift-dip*(1-e))*D,eye.z-D).sub(q); u.far.value.set(0,1e6,1); }
      over.visible=s.on>.02; over.updateMatrixWorld(true);

      // Taxiën, opstijgen, overvliegen, landen, keren en weer terug.
      if (fresh) { fresh=false; p=-.3; way=1; wait=0; }
      if (n&&dt) { if (wait>0) { wait-=dt; if (wait<=0) { way=-way; p=-.6; } } else { p+=p<0||p>1?dt*.9:dt/time(); if (p>1.6) { wait=1.1; p=1.6; } } }
      const still=!dt||calm(), run=n?(still?.36:p):-2, k2=clamp(run), f=way>0?k2:1-k2;
      if (run<0||run>1) { // rollen over het gras
        const off=run<0?-run*22:(run-1)*22, side=(run<0)===(way>0); if (side) at.set(0,TOP,EDGE+9+off*(1-.1)); else at.set(0,TOP,EDGE-9-off*.9).applyMatrix4(over.matrixWorld); ahead.set(0,0,-1); if (!side) ahead.transformDirection(over.matrixWorld); if (way<0) ahead.negate();
        if (wait>0&&wait<1) { const a=Math.PI*smooth(1,0,wait); ahead.applyAxisAngle(V(0,1,0),a); }
      } else { path(f,at); path(clamp(f+.004*way),ahead); if (f+.004*way>1||f+.004*way<0) { path(clamp(f-.004*way),q); ahead.copy(at).sub(q); } else ahead.sub(at); ahead.normalize(); }
      const dist=at.distanceTo(eye), big=Math.max(1,Math.min(5.5,.55+dist/150),dist>1200?dist/420:0)*(1-.55*smooth(.75,1,f)*smooth(60,300,dist)), air=run>=0&&run<=1?Math.sin(Math.PI*k2):0;
      // Zonder gok staat hij schuin geparkeerd naast de baan.
      const park=1-smooth(0,1,s.on), yaw=Math.atan2(-ahead.z,ahead.x), pitch=Math.asin(clamp(ahead.y,-1,1))*.6; q.set(-.5,TOP,3.5); plane.position.copy(at).setY(at.y+FEET*big).lerp(q.setY(TOP+FEET),park); plane.rotation.set(.05*Math.sin(t*1.2)*air,mix(yaw,-2.42+(yaw<-1?0:tau),park),mix(pitch,0,park),'YXZ'); plane.scale.setScalar(SIZE*mix(big,1,park));
      props.forEach((b,i)=>{ b.rotation.x=n?t*34+i:.5+i*.8; }); blur.opacity=.22*s.on;
      // Spoor: alleen als de vlucht ver genoeg is.
      streak.value=.75*smooth(1.9,2.8,l)*s.on; smoke.visible=streak.value>.01&&k2>.01; if (smoke.visible) { for (let i=0; i<=SEG; i++) { const e=way>0?f*(i/SEG)**1.6:1-(1-f)*(i/SEG)**1.6; path(e,q); const d=q.distanceTo(eye), w=Math.max(.35,d*.0021)*(1.6-.9*i/SEG); q.y+=FEET*Math.max(1,Math.min(5.5,.55+d/150)); tp.set([q.x-w,q.y,q.z,q.x+w*.7,q.y+w,q.z],i*6); } trail.attributes.position.needsUpdate=true; }
      // Bij een kier springt er een schaap mee.
      const hop=s.on*smooth(1.0,.7,l); jumper.visible=hop>.01; if (jumper.visible) { const c=still?.5:(t*.42)%1, e=smooth(.30,.70,c), back=Math.floor(t*.42)%2&&!still, z0=EDGE+5.5, z1=EDGE-6.5-Math.max(0,gap), z=mix(z0,z1,back?1-e:e); jumper.position.set(-9.6,TOP+(2.2+gap*.12)*Math.sin(Math.PI*e)+.0,z); jumper.rotation.set((back?1:1)*-.5*Math.cos(Math.PI*e)*Math.sin(Math.PI*e)*2*.6,back?0:Math.PI,0); jumper.scale.setScalar(1.75*hop); }
    } };
}
