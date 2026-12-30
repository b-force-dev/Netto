// Een tuinstoel aan weerballonnen. Elke ballon telt; hoe meer het er zijn, hoe kleiner de woonwijk onder hem wordt.
import * as THREE from 'three';
import { join, orb, wire, place } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot, blotTexture } from '../studio.js';
import { V, rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { tamed, glide } from './flow.js';

const EXACT=500, MOST=760, KNOT=V(0,1.02,-.1);
const SKINS=['#f6f1e4','#e8413a','#f6f1e4','#f7b52c','#f3ede0','#2fb5b0','#f6f1e4','#ef7d3c','#f1ecdf','#4f86e8','#f6f1e4','#e95f86'];

// Aluminium klapstoel met een gevlochten zitting, zoals ze in de jaren tachtig in elke achtertuin stonden.
const chair=()=>bake((g,{box,rod,curve,group,ball,disc})=>{
  const tube='#dfe7ee', arm='#8a5a34';
  const pipe=(pts,r=.036)=>shine(curve(g,tube,pts,r),.55);
  for (const s of [-1,1]) {
    const x=s*.62;
    pipe([[x,-.74,.52],[x,-.36,.34],[x,.18,.06],[x,.3,-.02]]); pipe([[x,-.74,-.56],[x,-.3,-.3],[x,.12,.2],[x,.42,.42]]);
    pipe([[x,-.1,.55],[x,-.1,-.36],[x,-.02,-.46],[x,.5,-.62],[x,1.02,-.78]]); pipe([[x,.36,.44],[x,.44,.38],[x,.44,-.5],[x,.36,-.58]],.03);
    shine(box(g,arm,x,.485,-.05,.13,.055,.86,.026),.35);
    for (const [y,z] of [[-.76,.535],[-.76,-.575]]) box(g,'#2d3340',x,y,z,.1,.09,.12,.03);
    for (const [y,z] of [[.02,.17],[-.1,-.32]]) shine(disc(g,'#aeb9c4',x+s*.04,y,z,.035,.03),.6).rotation.z=Math.PI/2;
  }
  for (const [y,z] of [[-.1,.56],[-.1,-.36],[1.03,-.785],[-.74,.52],[-.74,-.56]]) shine(rod(g,tube,[-.62,y,z],[.62,y,z],.036),.55);
  // Banden om en om over en onder elkaar door.
  const GREEN='#2f9d63', WHITE='#fbf7ea';
  const lay=(o,len,rows,cols,wide)=>{ // o = vlak met y omhoog
    const cw=wide/cols, rh=len/rows;
    for (let i=0; i<cols; i++) for (let j=0; j<rows; j++) { const up=(i+j)%2, x=-wide/2+cw*(i+.5), z=-len/2+rh*(j+.5);
      box(o,GREEN,x,up?.012:-.008,z,cw*.86,.016,rh*1.02,.006); box(o,WHITE,x,up?-.008:.012,z,cw*1.02,.016,rh*.86,.006); }
  };
  const seat=group(g,0,-.085,.1); lay(seat,.92,6,8,1.2);
  const back=group(g,0,.5,-.6); back.rotation.x=-Math.PI/2-.3+Math.PI; back.rotation.x=Math.PI/2-.31; lay(back,1.08,7,8,1.2);
  // Jerrycans met water als ballast en een kaasbroodje voor onderweg.
  for (const [x,z] of [[-.78,.3],[.78,.3],[-.78,-.28],[.78,-.28]]) {
    const jug=group(g,x,-.42,z); shine(box(jug,'#bfe3f0',0,0,0,.2,.3,.26,.07),.7); shine(box(jug,'#5fb2d6',0,-.05,0,.205,.2,.265,.06),.7); disc(jug,'#e8413a',0,.18,.05,.045,.06); curve(jug,'#bfe3f0',[[0,.13,-.09],[0,.23,-.07],[0,.23,.0],[0,.14,.02]],.018); rod(jug,'#e9dcc0',[0,.2,-.02],[-x*.13,.62,0],.009);
  }
});
// Een ballon met een tuitje; de mond zit op (0,-1.2,0).
const skin=(rows,sides)=>{ const g=new THREE.LatheGeometry(new THREE.SplineCurve([[0,-1.2],[.055,-1.21],[.075,-1.17],[.035,-1.12],[.06,-1.06],[.2,-.98],[.45,-.82],[.72,-.55],[.92,-.18],[.985,.15],[.95,.45],[.82,.7],[.58,.9],[.3,1.0],[0,1.03]].map(p=>new THREE.Vector2(...p))).getPoints(rows),sides); g.computeVertexNormals(); return g; };
const latex=()=>new THREE.ShaderMaterial({
  vertexShader:`varying vec3 n,e,c; varying float y; void main(){ mat4 m=modelViewMatrix*instanceMatrix; vec4 p=m*vec4(position,1.); e=-p.xyz; n=mat3(m)*normal; y=position.y;
    #ifdef USE_INSTANCING_COLOR
      c=instanceColor;
    #else
      c=vec3(1.);
    #endif
     gl_Position=projectionMatrix*p; }`,
  fragmentShader:`varying vec3 n,e,c; varying float y;
    void main(){ vec3 N=normalize(n),E=normalize(e); float f=1.-max(dot(N,E),0.); vec3 sun=normalize(vec3(-.5,.75,.45)); float d=dot(N,sun);
      vec3 deep=c*c*.55+c*.18, col=mix(deep,c,smoothstep(-.7,.75,d)); 
      col+=c*.55*pow(max(0.,dot(-N,sun)*.5+.5),3.)*(1.-f)*.6; // licht dat erdoorheen schijnt
      col=mix(col,vec3(.62,.82,1.)*(.35+.65*c),pow(f,2.6)*.55);
      col*=1.-.45*smoothstep(-.75,-1.1,y);
      vec3 r=reflect(-E,N); vec2 q=r.xy/max(.2,r.z+.9); vec2 b=abs(q-vec2(-.40,.52))-vec2(.17,.21); float win=(1.-smoothstep(-.02,.05,max(b.x,b.y)))*(.25+.75*smoothstep(.012,.03,abs(q.x+.40)))*(.25+.75*smoothstep(.012,.03,abs(q.y-.52)));
      col+=vec3(1.,.98,.94)*win*.8+vec3(1.)*pow(max(0.,dot(r,normalize(vec3(.6,-.35,.7)))),24.)*.16;
      gl_FragColor=vec4(col,1.); #include <colorspace_fragment>
    }`.replace('; #include',';\n#include') });
// Vaste plekken in een dichte tros: elke volgende ballon komt er aan de buitenkant bij.
const slots=(()=>{ const list=[], s=1.93; for (let i=-9; i<=9; i++) for (let j=-9; j<=9; j++) for (let k=-9; k<=9; k++) { const q=i*31+j*7+k*131, x=s*(i+.5*(j&1)+.25*(k&1))+.16*(rnd(q)-.5), z=s*(j*.866+.29*(k&1))+.16*(rnd(q+3)-.5), y=s*k*.86+.4*(rnd(q+7)-.5); const wide=1+.09*clamp(y/6,-1,1); list.push([x,y,z,Math.hypot(x/wide,z/wide,y*.8)+.25*rnd(q+11)]); } return list.sort((a,b)=>a[3]-b[3]).slice(0,MOST+1); })();

// Een ronde graszode met madeliefjes.
function sod(parent,kit) {
  const { batch,lathe }=kit, g=kit.group(parent), R=2.05;
  lathe(g,'#4a9a45',[[0,0],[R-.04,0],[R,-.05],[R,-.16]],64); lathe(g,'#6a4632',[[R-.01,-.15],[R-.03,-.3],[R-.3,-.52],[R-.9,-.66],[0,-.7]],64);
  const blade=new THREE.BufferGeometry(); blade.setAttribute('position',new THREE.Float32BufferAttribute([-.018,0,0,.018,0,0,-.011,.08,.012,.011,.08,.012,0,.15,.04],3)); blade.setAttribute('normal',new THREE.Float32BufferAttribute(Array(5).fill([0,1,.3]).flat(),3)); blade.setAttribute('color',new THREE.Float32BufferAttribute([.45,.45,.45,.45,.45,.45,.8,.8,.8,.8,.8,.8,1.15,1.15,1.15],3)); blade.setIndex([0,1,2,1,3,2,2,3,4]);
  batch(g,blade,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide}),4200).update(4200,(o,i)=>{ const a=i*2.399963, r=R*Math.sqrt((i+.5)/4200)-.01; o.position.set(Math.sin(a)*r+.05*(rnd(i)-.5),-.02,Math.cos(a)*r+.05*(rnd(i+2)-.5)); o.rotation.set(.6*(rnd(i+5)-.5),rnd(i+6)*tau,0,'YXZ'); o.scale.set(1.2,.8+.7*rnd(i+3),1.2); return rnd(i+1)>.5?'#79c653':'#58ad49'; });
  const daisy=join([[wire([[0,0,0],[.01,.12,0],[0,.22,.02]],.008,4,5),'#4f9a43'],...Array.from({length:9},(_,i)=>[orb(Math.sin(i/9*tau)*.055,.225,.02+Math.cos(i/9*tau)*.055,.034,.008,.015,[0,i/9*tau+Math.PI/2,0],7),'#fffdf4']),[orb(0,.232,.02,.026,.016,.026,[0,0,0],9),'#ffc531']]);
  batch(g,daisy,matte(),16).update(16,(o,i)=>{ const a=i*2.4+.4, r=1.25+.6*rnd(i+3); o.position.set(Math.sin(a)*r,0,Math.cos(a)*r); o.rotation.y=i; o.scale.setScalar(.9+.4*rnd(i)); });
  blot(g,1.1,1.0,'#0f3014',.6,.03);
  return g;
}
// De buitenwijk van boven: straten, daken, tuinen en zwembaden. Hoe hoger, hoe fijner, tot alles vervaagt.
function suburb(parent,kit) {
  const u={zoom:{value:1},drift:{value:0},haze:{value:0}};
  const m=kit.mesh(parent,new THREE.PlaneGeometry(80,60).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
    vertexShader:'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec2 p; uniform float zoom,drift,haze;
      float h(vec2 q){ q=fract(q*vec2(123.34,456.21)); q+=dot(q,q+45.32); return fract(q.x*q.y); }
      float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float bx(vec2 q,vec2 b,float w){ vec2 d=abs(q)-b; return 1.-smoothstep(-w,w,max(d.x,d.y)); }
      void main(){ vec2 q=(p+vec2(0.,6.))*zoom; q=mat2(.93,-.37,.37,.93)*q+vec2(drift,drift*.3); float w=length(fwidth(q))*.6;
        vec3 lawn=mix(vec3(.17,.42,.14),vec3(.33,.57,.2),n(q*1.7)); lawn=mix(lawn,vec3(.55,.55,.27),smoothstep(.6,.8,n(q*.8+9.))*.5);
        // Blokken van 7 bij 3,4: twee rijen kavels met de achtertuinen tegen elkaar.
        vec2 B=vec2(7.,3.4), id=floor(q/B), s=(fract(q/B)-.5)*B; float far=smoothstep(.12,.7,w);
        float road=max(smoothstep(-w,w,abs(s.x)-3.12),smoothstep(-w,w,abs(s.y)-1.36)), walk=max(smoothstep(-w,w,abs(s.x)-3.02),smoothstep(-w,w,abs(s.y)-1.26));
        float row=s.y>0.?1.:0.; vec2 L=vec2(1.2,1.26), k=vec2(floor((s.x+3.)/L.x),row); vec2 c=vec2(mod(s.x+3.,L.x)-.6,abs(s.y)-.78); float r=h(id*7.1+k*3.3), r2=h(id*3.7+k*9.1+4.);
        vec3 col=lawn; 
        float house=bx(c-vec2(.04*(r-.5),.06),vec2(.34+.07*r,.2+.05*r2),w), wing=bx(c-vec2(.22*(r2>.5?1.:-1.),-.1),vec2(.15,.2),w);
        vec3 roof=r<.3?vec3(.62,.26,.17):r<.55?vec3(.42,.36,.34):r<.8?vec3(.68,.45,.29):vec3(.3,.34,.42); float lit=.82+.3*step(0.,-(c.y-.06)); lit=mix(lit,.95,far);
        float shade=bx(c-vec2(.07,.0),vec2(.42,.27),w+.03); col=mix(col,col*.55,shade*(1.-house)*(1.-far));
        col=mix(col,roof*lit,max(house,wing));
        float path=bx(c-vec2(.36*(r2>.5?-1.:1.),.36),vec2(.07,.18),w); col=mix(col,vec3(.72,.7,.64),path);
        vec2 pc=c-vec2(.18*(r-.5)*2.,-.5); float pool=bx(pc,vec2(.17,.1),w+.02)*step(.52,r2); col=mix(col,vec3(.9,.9,.85),bx(pc,vec2(.2,.13),w)*step(.52,r2)); col=mix(col,vec3(.16,.68,.82),pool);
        float tree=1.-smoothstep(.09,.13+w,length(c-vec2(.45*(r>.5?1.:-1.),-.36+.3*r2))); col=mix(col,vec3(.08,.28,.11),tree*.9);
        col=mix(col,vec3(.7,.69,.64),walk); col=mix(col,vec3(.27,.29,.33),road);
        col=mix(col,vec3(.86,.84,.7),road*(1.-far)*max(step(abs(abs(s.y)-1.7),.018)*step(.5,fract(q.x*1.5)),step(abs(abs(s.x)-3.5),.018)*step(.5,fract(q.y*1.5))));
        vec3 city=mix(vec3(.31,.41,.25),vec3(.5,.45,.38),smoothstep(.3,.7,n(q*.035))); col=mix(col,city,far*.55);
        col=pow(col,vec3(1.75))*1.12; col=mix(col,vec3(.08,.25,.55),haze); float a=1.-.8*haze-(1.-.8*haze)*smoothstep(.28,1.,length((p-vec2(-1.,2.))/vec2(27.,20.)));
        gl_FragColor=vec4(col,a);
        #include <colorspace_fragment>
      }`}));
  m.renderOrder=-6; return { mesh:m,u };
}

let shapes;
export function balloons(root,kit) {
  shapes ??= { chair:chair(),skin:skin(34,40),small:skin(15,16) };
  const { group,mesh,batch }=kit;
  mood(root,{sky:1.5,key:3.1,rim:2.0,skyColor:'#eef7ff',groundColor:'#6d8f63',keyColor:'#fff0d2',from:[-5,9,6]});
  const land=suburb(root,kit), puff=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:blotTexture(),transparent:true,depthWrite:false,opacity:.5}),150); puff.frustumCulled=false; puff.renderOrder=-4; root.add(puff);
  const bits=Array.from({length:150},(_,i)=>{ const b=i%10, k=rnd(i+50)*2-1, h=rnd(i+90)*(1-k*k*.7), s=.9+.9*rnd(b+60); return { x:-13+b*2.9+k*1.7*s, z:-9-5*rnd(b+7)+(rnd(i+8)-.5), y:(h-.3)*1.0*s, s:s*(.7+.7*rnd(i+70))*(1-.4*k*k), v:(rnd(b+13)-.5)*5, lit:.74+.26*Math.min(1,h*1.6) }; });
  const all=group(root), lawn=sod(all,kit), air=group(all), seat=group(air); mesh(seat,shapes.chair,matte({roughness:.6}));
  const orbs=batch(air,shapes.skin,latex(),MOST), cord=new THREE.MeshBasicMaterial({color:'#f3ecdc'}), lines=batch(air,new THREE.CylinderGeometry(1,1,1,4,1,true),cord,MOST), ropes=group(air);
  for (const [x,y,z] of [[-.62,.5,.36],[.62,.5,.36],[-.62,1.02,-.78],[.62,1.02,-.78]]) kit.rod(ropes,'#e9dcc0',[x,y,z],[0,1.95,-.12],.013);
  kit.solid(ropes); shine(ropes);
  const hub=V(0,1.95,-.12), up=V(0,1,0), o=new THREE.Object3D(), tone=new THREE.Color();
  let n=0, count=0, seen=-1, rise=0, high=0, size=1;
  function hang(k) {
    const N=Math.ceil(k), wide=(Math.max(1,k)/.74)**(1/3), r=Math.min(.8,1.98/(wide+.35)), mid=3.72+.0*wide;
    const spot=i=>{ const s=slots[i]; const dense=smooth(6,14,k), row=N<4?N:i<N/2?Math.ceil(N/2):Math.floor(N/2), j=N<4?i:i<N/2?i:i-Math.ceil(N/2), side=(j-(row-1)/2)*r*1.75, upper=N<4||i<N/2?0:1;
      // Een handvol hangt netjes naast elkaar; vanaf een stuk of tien wordt het een dichte tros.
      const x=side*.93+(upper?.3*r:0), z=-side*.37-upper*.5*r, y=mid-.12*side*side+upper*r*1.7-(N>3?.15*r:0); return [x+(s[0]*r-x)*dense,y+(mid+s[1]*r*.93-y)*dense,z+(s[2]*r*.94-z)*dense]; };
    orbs.mesh.geometry=N>90?shapes.small:shapes.skin;
    orbs.update(N,(q,i)=>{ const [x,y,z]=spot(i), grown=Math.min(1,.25+(k-i)*.75), s=r*.985*(.93+.12*rnd(i+4))*grown; q.position.set(x,y,z); const lean=V(x-hub.x,y-hub.y+1.2,z-hub.z).normalize(); q.quaternion.setFromUnitVectors(up,lean); q.scale.setScalar(s); q.userData.s=s; return SKINS[(i*5+(i/7|0))%SKINS.length]; });
    const from=V(), way=V();
    lines.update(N,(q,i)=>{ const [x,y,z]=spot(i), s=r*.985*(.93+.12*rnd(i+4))*Math.min(1,.25+(k-i)*.75); const lean=V(x-hub.x,y-hub.y+1.2,z-hub.z).normalize(); from.set(x,y,z).addScaledVector(lean,-1.17*s); way.copy(from).sub(hub); q.position.copy(hub).addScaledVector(way,.5); q.scale.set(.0065,way.length(),.0065); q.quaternion.setFromUnitVectors(up,way.normalize()); });
  }
  return {
    width:6.4,height:7.3,dir:[3.6,2.5,9],look:[0,0,0],halo:'#9eeaff',
    set(v) { n=v; if (v&&!count) count=.3; if (!v) count=0; },
    update(t,dt) {
      const k=glide(dt,5), want=tamed(n,EXACT,MOST); count+=(want-count)*k; if (Math.abs(want-count)<.03) count=want;
      if (count!==seen) { seen=count; hang(count); }
      const fly=n?1:0, L=Math.log10(1+n); rise+=(fly-rise)*glide(dt,4); high+=(L-high)*glide(dt,3);
      lawn.visible=rise<.6; lawn.position.y=-rise*6; lawn.scale.setScalar(1-rise*.5);
      size=1.95-.97*rise; air.scale.setScalar(size);
      const sway=rise*Math.sin(t*.7);
      air.position.set(.05*sway,(rise?-2.7+.08*Math.sin(t*1.1)*rise:-2.0)+(1-rise)*1.55,0); lawn.position.y+=-1.87+(.0); 
      air.rotation.set(.02*Math.sin(t*.53)*rise,-.12+.12*rise*Math.sin(t*.31),.035*sway); ropes.visible=lines.mesh.visible=rise>.02;
      // Land eronder: bij één ballon hangt hij vlak boven de daken, bij duizenden verdwijnt de stad in de nevel.
      land.mesh.visible=rise>.02; land.u.zoom.value=(.16+.42*high**2.1)*1.0; land.u.drift.value=t*.12; land.u.haze.value=.72*smooth(1.6,6,high)+(1-rise); land.mesh.position.set(0,-4.6-5*smooth(0,3,high),-6);
      puff.visible=high>.6; if (puff.visible) { const deck=smooth(.6,2.6,high); puff.material.opacity=.42*deck; bits.forEach((p,i)=>{ const x=((p.x+t*.12+14)%29+29)%29-14.5; o.position.set(x,p.y+p.v-1.2-2.2*smooth(1.5,5,high),p.z); o.scale.set(p.s*2.1,p.s*1.4,1); o.scale.multiplyScalar(clamp((14.5-Math.abs(x))/3)+.001); o.updateMatrix(); puff.setMatrixAt(i,o.matrix); puff.setColorAt(i,tone.setRGB(p.lit*.94,p.lit*.98,1)); }); puff.instanceMatrix.needsUpdate=true; puff.instanceColor.needsUpdate=true; }
    },
  };
}
