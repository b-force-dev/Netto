// De Kanaaltunnel als uitgesneden blok: krijt, zee en een trein eronderdoor. In de tunnel hangt een lamp per kilometer onder zee.
import * as THREE from 'three';
import { Clay, join, orb, noise } from '../clay.js';
import { bake, loft, shine } from '../craft.js';
import { matte, blot, blotTexture } from '../studio.js';
import { rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { mood, follow } from './growth.js';
import { framing } from './diorama.js';
import { tamed } from './flow.js';

const W=3.1, FRONT=3, SHORE=.7, TOP=.75, LOW=-4.55, TY=-2.95, R=1.02, FAR=3.4, MOST=700; // halve breedte, voorkant, strand, hoogte van het land, onderkant, tunnel
const GLSL=`float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  vec3 rock(vec2 q){ // krijt met rijen vuursteen, daaronder mergel en klei
    float y=q.y+.10*sin(q.x*.55+1.)+.10*(n(q*vec2(.7,.4))-.5), a=n(q*vec2(2.2,7.)), b=n(q*vec2(9.,30.));
    vec3 c=mix(vec3(.80,.77,.67),vec3(.95,.93,.85),a*.65+b*.35);
    c=mix(c,vec3(.55,.56,.52)*(.85+.3*a),smoothstep(-1.62,-1.72,y)*.55); c=mix(c,vec3(.40,.44,.43)*(.8+.4*a),smoothstep(-2.55,-2.68,y)*.75); c=mix(c,vec3(.17,.24,.30)*(.8+.45*a),smoothstep(-4.02,-4.1,y));
    float row=abs(fract(y*1.55)-.5)/1.55, flint=smoothstep(.0,.03,.055*smoothstep(.45,.85,n(vec2(q.x*6.5,floor(y*1.55)*9.)))*(.6+.8*n(q*14.))-row)*step(-1.6,y); c=mix(c,vec3(.20,.21,.24),flint*.85);
    c*=1.-.14*smoothstep(.75,.9,n(q*vec2(.8,14.))); return c; }`;

/* Eén snijvlak. q = plek langs het vlak en hoogte; side telt van het strand af de zee in. */
function cut(side,u) {
  return new THREE.ShaderMaterial({uniforms:u,vertexShader:`varying vec3 p;uniform float reach;void main(){p=position;${side?'p.z*=reach;':''}vec4 w=vec4(p,1.);w.z+=${side?FRONT.toFixed(2):'0.'};p=w.xyz;gl_Position=projectionMatrix*modelViewMatrix*w;}`,
    fragmentShader:`varying vec3 p;uniform float len,t;uniform vec3 mist;${GLSL}
      void main(){ vec2 q=vec2(${side?'p.z':'p.x*1.0+20.'},p.y); vec3 c;
        ${side?`float d=${SHORE.toFixed(2)}-p.z, e=len-d; // afstand tot de ene en de andere kust
        if(length(vec2(0.,p.y-(${TY.toFixed(2)})))<${R.toFixed(2)})discard;
        float shore=min(d,e), bed=-1.45+.16*sin(p.z*.9)+.12*n(vec2(p.z*1.7,3.)); bed=mix(${TOP.toFixed(2)},bed,smoothstep(-.02,.26,shore)*.62+.38*smoothstep(.0,1.5,shore));
        if(shore<0.)bed=${TOP.toFixed(2)}+(e<0.?.55:0.)+.03*n(vec2(p.z*3.,1.)); if(p.y>max(bed,.0))discard;
        if(p.y>bed){ float k=clamp(-p.y/1.6,0.,1.); c=mix(vec3(.12,.58,.68),vec3(.015,.17,.33),pow(k,.75)); c+=vec3(.25,.5,.45)*(1.-k)*.35*smoothstep(.45,.9,n(vec2(p.z*1.4+p.y*.8+t*.12,p.y*.35-t*.05))); c=mix(c,vec3(.85,1.,.98),smoothstep(-.05,-.01,p.y)*.8); c=mix(c,vec3(.5,.62,.55),smoothstep(.16,0.,p.y-bed)*.35); }
        else { c=rock(q); if(shore>0.)c=mix(c,vec3(.72,.62,.42),smoothstep(-.13,-.08,p.y-bed)); else c=mix(c,vec3(.20,.36,.10),smoothstep(-.13,-.1,p.y-bed)*step(0.,p.y)); }
        c*=1.06;`
        :`if(length(vec2(p.x-${W.toFixed(2)},p.y-(${TY.toFixed(2)})))<${R.toFixed(2)})discard; float bed=${TOP.toFixed(2)}+.03*n(vec2(p.x*3.,8.)); if(p.y>bed)discard; c=rock(q); c=mix(c,vec3(.20,.36,.10),smoothstep(-.13,-.1,p.y-bed)); c*=.80;`}
        float ring=length(vec2(${side?'0.':`p.x-${W.toFixed(2)}`},p.y-(${TY.toFixed(2)})))-${R.toFixed(2)}; c=mix(vec3(.46,.48,.52),c,smoothstep(.10,.115,ring)); c*=.72+.28*smoothstep(.0,.5,ring);
        c=mix(c,mist,smoothstep(12.,46.,${FRONT.toFixed(1)}-p.z)*.45); gl_FragColor=vec4(c*c*.35+c*.68,1.);
        #include <colorspace_fragment>
      }`});
}
const surface=u=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:u,vertexShader:`varying vec3 p,e;uniform float len;void main(){p=position;p.z=${SHORE.toFixed(2)}+.12-p.z*(len+.24);vec4 v=modelViewMatrix*vec4(p,1.);e=(vec4(-v.xyz,0.)*viewMatrix).xyz;gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying vec3 p,e;uniform float len,t;uniform vec3 mist;${GLSL}
    float wave(vec2 q){return n(q*vec2(1.5,2.6)+vec2(t*.22,t*.34))*.6+n(q*vec2(3.6,6.5)+vec2(-t*.4,t*.5))*.3+n(q*vec2(9.,15.)+t*.6)*.1;}
    void main(){ vec2 q=p.xz; float w=wave(q),s=.08; vec3 N=normalize(vec3((w-wave(q+vec2(s,0.)))*1.6,1.,(w-wave(q+vec2(0.,s)))*1.6)), E=normalize(e); float f=pow(1.-max(dot(N,E),0.),3.);
      float d=${SHORE.toFixed(2)}-p.z, shore=min(d,len-d); vec3 c=mix(vec3(.02,.26,.42),vec3(.05,.46,.56),w); c=mix(c,vec3(.20,.72,.70),smoothstep(1.3,0.,shore)*.75); c=mix(c,vec3(.62,.86,.96),f*.6);
      c+=vec3(1.,.95,.8)*pow(max(0.,dot(reflect(-E,N),normalize(vec3(-.35,.55,-.75)))),40.)*.7;
      c=mix(c,vec3(.95,1.,1.),smoothstep(.75,.82,w)*.4+.85*smoothstep(.26,.1,shore+.25*(n(q*vec2(5.,3.)+t*.3)-.5)-.04*sin(t*.8)));
      c=mix(c,mist,smoothstep(12.,46.,${FRONT.toFixed(1)}-p.z)*.45); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`});

// Krijtrots van de overkant: steile witte wand met groeven, een groene rand en wat puin aan de voet.
function cliff() {
  const c=new Clay('#fbf8ef',.12);
  c.slab([0,-.1,-1.75],[2*W-.02,2.8,3.3],.06);
  for (let i=0; i<11; i++) { const x=-W+.25+i*.57; c.ball([x,-.1+.25*rnd(i),-.12+.1*rnd(i+4)],[.22+.14*rnd(i+8),.85+.5*rnd(i+2),.2],{k:.2}).ball([x+.2,-.02,.05],[.2,.12,.16],{c:'#e7dfcc',k:.1}); }
  c.rough((x,y,z)=>z>-.5&&y<1.24?.10*(noise(x*4.2,y*.35,3)-.5)+.06*(noise(x*10,y*.6,7)-.5):.05*(noise(x*2,1,z*2)-.5));
  
  return c.build({cell:.075,box:[-W,-.5,-3.42,W,1.62,.4],shade:.6});
}
// Vuurtoren van het beginland, met een echt lampenhuis.
const beacon=()=>bake((g,{lathe,disc,rod,box})=>{
  lathe(g,'#f6f1e6',[[0,0],[.52,0],[.52,.1],[.46,.13],[.44,.13]],40);
  for (let i=0; i<6; i++) { const y=.13+i*.32, r=t=>.40-.028*t*1.0; lathe(g,i%2?'#f8f4ea':'#d8392f',[[.40-.03*i,y],[.40-.03*(i+1),y+.32]],40); }
  shine(lathe(g,'#273246',[[.2,2.05],[.36,2.07],[.36,2.13],[0,2.13]],36),.3);
  for (let i=0; i<12; i++) { const a=i/12*tau; rod(g,'#273246',[Math.sin(a)*.34,2.12,Math.cos(a)*.34],[Math.sin(a)*.34,2.3,Math.cos(a)*.34],.011); }
  lathe(g,'#273246',[[.335,2.29],[.35,2.3],[.335,2.31]],36);
  shine(disc(g,'#fff0b8',0,2.33,0,.17,.4,.17,24),1); for (let i=0; i<8; i++) { const a=i/8*tau; rod(g,'#273246',[Math.sin(a)*.18,2.12,Math.cos(a)*.18],[Math.sin(a)*.18,2.54,Math.cos(a)*.18],.012); }
  shine(lathe(g,'#d8392f',[[.25,2.52],[.24,2.56],[.14,2.7],[.03,2.77],[.03,2.86],[0,2.88]],36),.4);
  box(g,'#5a3a2a',0,.28,.41,.17,.32,.05,.02); for (const y of [.95,1.55]) box(g,'#2f4156',0,y,.36-.09*(y-.95)/.6*1.0,.1,.15,.05,.02);
});
const ferry=()=>bake((g,{plate,box,rod,disc,group})=>{
  const hull=(y,h,color,s,edge=.03)=>{ const m=plate(g,color,[[-.36*s,-1.25],[.36*s,-1.25],[.4*s,-.9],[.4*s,.7],[.26*s,1.15],[0,1.45],[-.26*s,1.15],[-.4*s,.7],[-.4*s,-.9]],h,edge); m.rotation.x=-Math.PI/2; m.rotation.z=Math.PI; m.position.y=y; m.scale.y=-1; return m; };
  hull(.06,.2,'#b5302a',.92); hull(.24,.16,'#1f3354',1); hull(.36,.05,'#f7f4ec',1.03,.01);
  box(g,'#fbf8f0',0,.52,-.18,.7,.26,1.75,.05); box(g,'#fbf8f0',0,.75,-.12,.6,.2,1.35,.05); box(g,'#fbf8f0',0,.93,.32,.52,.16,.34,.05); shine(box(g,'#26405f',0,.94,.485,.46,.08,.03,.01),.8);
  for (const s of [-1,1]) { shine(box(g,'#26405f',s*.35,.54,-.18,.02,.07,1.55,.008),.8); shine(box(g,'#26405f',s*.3,.77,-.12,.02,.06,1.15,.008),.8); for (let i=0; i<3; i++) box(g,'#f0762e',s*.34,.92,-.55+i*.28,.09,.08,.2,.035); }
  const pipe=group(g,0,1.0,-.38); box(pipe,'#d8392f',0,.05,0,.26,.34,.32,.08); box(pipe,'#1f3354',0,.2,0,.25,.09,.31,.05); rod(g,'#e8eef2',[0,1,.25],[0,1.42,.2],.016); rod(g,'#e8eef2',[-.13,1.28,.21],[.13,1.28,.21],.01);
});
// Hogesnelheidstrein: een gladde huid over een reeks doorsneden. Neus naar +z.
const SHELL=(w,h,y)=>Array.from({length:36},(_,i)=>{ const a=i/36*tau, c=Math.cos(a), s=Math.sin(a), p=.62; return [Math.sign(c)*Math.abs(c)**p*w,y+Math.sign(s)*Math.abs(s)**p*h]; });
function carShape(nose,L) {
  const cuts=nose?[[0,1],[1.4,1],[1.9,.985],[2.3,.93],[2.65,.83],[2.95,.69],[3.2,.52],[3.36,.36],[3.45,.2],[3.48,.06]]:[[0,1],[L,1]];
  const rings=cuts.map(([z,k])=>SHELL(.56*(.42+.58*k),.55*(.2+.8*k),-.02-.42*(1-k)*.55-.0).map(([x,y])=>[x,y,z]));
  const list=[[loft(rings,{color:(x,y,z,nx,ny)=>{ const top=-.02+.5, belt=y<-.24&&y>-.34; const w=nose&&z>2.02&&z<2.72&&y>.02+.0&&y>.36-.62*(z-2.02); if (w) return [.012,.02,.035]; if (belt) return [.55,.02,.03]; if (y<-.42) return [.06,.075,.1]; return ny>.93?[.42,.45,.5]:[.60,.62,.64]; }}),null,{gloss:.55}]];
  return list;
}
const cars=()=>{
  const dress=(list,from,to)=>{ for (const s of [-1,1]) { list.push([new THREE.BoxGeometry(.02,.235,to-from).translate(s*.556,.14,(from+to)/2),'#141d2c',{gloss:.9}]); } for (const z of [from+.25,to-.35]) for (const s of [-1,1]) list.push([orb(s*.38,-.56,z,.06,.12,.12,[0,0,0],14),'#20242c',{gloss:.4}]); return join(list); };
  return { nose:dress(carShape(true),.1,1.7), car:dress(carShape(false,2.7),.12,2.58) };
};

let shapes;
export function tunnel(root,kit,item) {
  shapes ??= { cliff:cliff(),beacon:beacon(),ferry:ferry(),...cars() };
  const { group,mesh,batch,sign,box }=kit, view={ width:9.6,height:6.9,dir:[4.9,5.0,10],look:[0,0,0],halo:'#000000' };
  mood(root,{sky:1.45,key:3.0,rim:1.7,skyColor:'#eafcff',groundColor:'#2c6474',keyColor:'#fff0d4',rimColor:'#9fe6ff',from:[2,9,7]});
  const all=group(root), u={len:{value:9},reach:{value:1},t:{value:0},mist:{value:new THREE.Color('#0a6c8a')}}, frame=framing(all,view.dir,11.3,7.9), paint=matte();
  // Snijvlakken: voorkant en rechterkant. De tunnel ligt precies op de hoek, zodat je er van opzij in kijkt.
  const quad=(a,b,c,d,nx,ny)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...d],3)); g.setIndex([0,1,2,0,2,3]); return g; };
  mesh(all,quad([-W,LOW,FRONT],[W,LOW,FRONT],[W,1,FRONT],[-W,1,FRONT]),cut(false,u)).frustumCulled=false;
  mesh(all,quad([W,LOW,0],[W,LOW,-1],[W,1.6,-1],[W,1.6,0]),cut(true,u)).frustumCulled=false;
  const sea=mesh(all,new THREE.PlaneGeometry(2*W,1).rotateX(-Math.PI/2).translate(0,0,.5),surface(u)); sea.frustumCulled=false;
  // Binnenkant van de tunnel: betonnen ringen, verlicht door de lampen.
  const bore=new THREE.CylinderGeometry(R,R,1,40,1,true,Math.PI,Math.PI).rotateX(-Math.PI/2).translate(0,0,-.5);
  const lamps={value:0}, inside=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...u,lamps},vertexShader:'varying vec3 p;uniform float reach;void main(){p=position;p.z*=reach;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader:`varying vec3 p;uniform float len,lamps;uniform vec3 mist;${GLSL}
      void main(){ float d=-p.z, a=atan(p.y,-p.x), w=fwidth(d)*1.2; vec3 c=vec3(.40,.43,.49)*(.86+.2*n(vec2(d*3.,a*4.))); c*=1.-.45*(1.-smoothstep(.02,.02+w,abs(fract(d/.62)-.5)*.62))*smoothstep(.6,.1,w); c*=1.-.3*(1.-smoothstep(.0,.03,abs(fract(a*1.6)-.5)));
        float under=d-${(FRONT-SHORE).toFixed(2)}, gap=len/max(1.,lamps), k=under/gap; float x=(fract(k)-.5)*gap, on=step(0.,k)*step(k,lamps)*step(.5,lamps);
        float light=on*mix(exp(-(x*x)/.28-(p.y-.62)*(p.y-.62)*.8),.55,smoothstep(1.1,.3,gap)); c*=.42+.25*smoothstep(-1.,1.,p.y); c+=vec3(1.,.72,.34)*light*.62;
        c=mix(c,mist,smoothstep(12.,46.,d)*.4); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`});
  mesh(all,bore,inside,W,TY,FRONT).frustumCulled=false;
  const rail=group(all,W,TY,FRONT); for (const [x,y,w,h,c] of [[-.28,-.83,.98,.16,'#6d727c'],[-.62,-.735,.05,.05,'#c9d3dc'],[.0,-.735,.05,.05,'#c9d3dc']]) { const m=box(rail,c,Math.min(x,.0),y,-.5,x>-.3&&w>.5?.98:w,h,1); m.position.x=x<-.5?-.62:w>.5?-.5:-.06; }
  // Land aan deze kant, met gras en de vuurtoren.
  const near=group(all), deep=FRONT-SHORE; box(near,'#4e8f3a',0,TOP-.06,(FRONT+SHORE)/2,2*W-.02,.13,deep-.02,.02); mesh(near,new THREE.PlaneGeometry(2*W,TOP+.1).rotateY(Math.PI).translate(0,TOP/2,SHORE+.01),'#eee8d8');
  const blade=new THREE.BufferGeometry(); blade.setAttribute('position',new THREE.Float32BufferAttribute([-.018,0,0,.018,0,0,-.011,.07,.01,.011,.07,.01,0,.13,.035],3)); blade.setAttribute('normal',new THREE.Float32BufferAttribute(Array(5).fill([0,1,.3]).flat(),3)); blade.setAttribute('color',new THREE.Float32BufferAttribute([.5,.5,.5,.5,.5,.5,.8,.8,.8,.8,.8,.8,1.1,1.1,1.1],3)); blade.setIndex([0,1,2,1,3,2,2,3,4]);
  batch(near,blade,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide}),3600).update(3600,(o,i)=>{ o.position.set((rnd(i*1.7)*2-1)*(W-.03),TOP-.01,SHORE+.04+(deep-.08)*rnd(i*2.3+9)); o.rotation.set(.7*(rnd(i+5)-.5),rnd(i+6)*6,0,'YXZ'); o.scale.set(1.2,.7+.7*rnd(i+3),1.2); return rnd(i+1)>.5?'#7cc454':'#5aab46'; });
  const tower=mesh(near,shapes.beacon,paint,-1.75,TOP,1.75); tower.rotation.y=.5; blot(near,.75,.62,'#12300f',.55,TOP+.04).position.set(-1.85,TOP+.04,1.72);
  const glow=(size,color,power)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:blotTexture(),color,transparent:true,depthWrite:false,opacity:power,blending:THREE.AdditiveBlending})); s.scale.set(size,size,1); return s; };
  const lamp=glow(1.5,'#ffe9a8',.6); lamp.position.set(-1.75,TOP+2.33,1.75); near.add(lamp);
  if (item.signs) for (const [m,x,y,s] of [['+',-2.05,-.45,.66],['×',-.55,-.95,.66],['=',.95,-.42,.66]]) sign(all,'#cbbf9d',m,x,y,FRONT+.0,s,.09);
  // Overkant.
  const over=group(all); mesh(over,shapes.cliff,paint);
  const back=group(over); box(back,'#5b9f42',0,1.33,-1.72,2*W-.01,.12,3.36,.05); 
  batch(back,blade,near.children.find(m=>m.isInstancedMesh).material,3000).update(3000,(o,i)=>{ o.position.set((rnd(i*1.3+4)*2-1)*(W-.05),1.38,-3.36+3.3*rnd(i*2.1+7)); o.rotation.set(.7*(rnd(i+5)-.5),rnd(i+6)*6,0,'YXZ'); o.scale.set(1.5,.8+.7*rnd(i+3),1.5); return rnd(i+1)>.5?'#7cc454':'#5aab46'; });
  const boat=group(all); mesh(boat,shapes.ferry,paint); const wake=blot(boat,.75,1.75,'#dffaff',.5,.02); wake.position.z=-.35;
  // De trein: kop buiten, rijtuigen de tunnel in.
  const train=group(all,W-.12,TY-.03,0), coat=matte({roughness:.42}); mesh(train,shapes.nose,coat);
  const row=batch(train,shapes.car,coat,14), glass=new THREE.BoxGeometry(.03,.15,.26), win=batch(train,glass,new THREE.MeshBasicMaterial({color:'#ffe2a0'}),200);
  const beams=[-1,1].map(s=>{ const g=glow(.75,'#fff3cc',.85); g.position.set(s*.2,-.3,3.34); train.add(g); return g; });
  const bulbs=batch(all,new THREE.SphereGeometry(1,10,8),new THREE.MeshBasicMaterial({color:'#ffe9b0'}),MOST);
  const halo=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:blotTexture(),color:'#ffb347',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.6}),MOST); halo.frustumCulled=false; halo.count=0; all.add(halo);
  const walk=follow(5), o=new THREE.Object3D(), turn=Math.atan2(view.dir[0],view.dir[2]); let n=0, len=9, seen='';
  return {
    ...view,
    set(v) { n=v; walk.set(tamed(v,400,MOST)); },
    update(t,dt) {
      const now=walk.step(dt), want=n?2.4+34*now/(now+50):9; len+=(want-len)*(dt?1-Math.exp(-dt*5):1); if (Math.abs(want-len)<.004) len=want;
      u.len.value=len; u.t.value=t; const reach=FRONT-SHORE+len+FAR; u.reach.value=reach; lamps.value=n?now:0; rail.scale.z=reach; bore.reach=reach;
      over.position.z=SHORE-len;
      // Precies één lamp per kilometer, gelijk verdeeld van kust tot kust.
      const count=n?Math.max(1,Math.round(now)):0, key=count+'/'+len.toFixed(3);
      if (key!==seen) { seen=key; const gap=len/Math.max(1,count), r=Math.min(.1,gap*.24);
        bulbs.update(count,(q,i)=>{ q.position.set(W+.05,TY+R+.03,SHORE-gap*(i+.5)); q.scale.set(r,r*.8,r*1.25); });
        halo.count=count; for (let i=0; i<count; i++) { o.position.set(W+.13,TY+R+.03,SHORE-gap*(i+.5)); o.rotation.set(0,turn,0); const s=Math.min(.9,.1+gap*.8); o.scale.set(s,s,1); o.updateMatrix(); halo.setMatrixAt(i,o.matrix); } halo.instanceMatrix.needsUpdate=true;
        const fits=Math.min(2,Math.floor((reach-2.4)/2.78)); row.update(fits,(q,i)=>{ q.position.z=-2.78*(i+1); }); win.update(Math.min(200,5+fits*8),(q,i)=>{ const nose=i<5, j=i-5; q.position.set(.557,.14,nose?.3+i*.3:-2.78*(1+(j/8|0))+.3+(j%8)*.3); });
      }
      train.position.z=.45+.55*Math.sin(t*.38);
      const y=.03*Math.sin(t*1.1); const go=Math.min(len-3,6)*.5; boat.position.set(-.35,y-.03,SHORE-len*.5+Math.max(0,go)*.4*Math.sin(t*.16)); boat.rotation.set(.012*Math.sin(t*.9),.75,.02*Math.sin(t*1.3)); const small=clamp(len/5,.45,1); boat.scale.setScalar(small);
      lamp.material.opacity=.45+.25*Math.sin(t*.9);
      frame([[-W,W,LOW,TOP+2.6,SHORE,FRONT+.6],[-W,W,-1,1.9,SHORE-len-FAR,SHORE-len]]);
    },
  };
}
