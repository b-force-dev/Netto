// Een houten televisie uit 1941 met een polshorloge in beeld. Ieder dollarbiljet is één dollar; honderd biljetten vormen een bundel.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { mood, ground } from './growth.js';
import { framing } from './diorama.js';
import { glide, tamed } from './flow.js';
import { lacquer } from './lacquer.js';

const W=4.3, H=4.75, D=2.3, NOTE=[.98,.42], BUNDLES=1300;

// Afgeronde rechthoek; top = straal van de bovenhoeken, low = straal van de onderhoeken.
function panel(w,h,top,low=top) {
  const s=new THREE.Shape(), x=w/2, y=h/2;
  s.moveTo(-x+low,-y); s.lineTo(x-low,-y); s.absarc(x-low,-y+low,low,-Math.PI/2,0); s.lineTo(x,y-top); s.absarc(x-top,y-top,top,0,Math.PI/2);
  s.lineTo(-x+top,y); s.absarc(-x+top,y-top,top,Math.PI/2,Math.PI); s.lineTo(-x,-y+low); s.absarc(-x+low,-y+low,low,Math.PI,Math.PI*1.5);
  return s;
}
const thick=(shape,depth,edge=.03,seg=3)=>new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:edge,bevelThickness:edge,bevelSegments:seg,curveSegments:18});
function frameOf(w,h,r,rim,depth,edge=.02) { const s=panel(w+rim*2,h+rim*2,r+rim); s.holes.push(new THREE.Path(panel(w,h,r).getPoints(14).reverse())); return thick(s,depth,edge); }

// Een algemeen dollarbiljet: krullen, een ovaal met $ en geen portret. Rechts ernaast de papieren rand en de wikkel van een bundel.
let sheet;
function noteTexture() {
  if (sheet) return sheet;
  const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=640; c.height=220;
  const g=x.createLinearGradient(0,0,512,220); g.addColorStop(0,'#dbe6c4'); g.addColorStop(.5,'#eef2d8'); g.addColorStop(1,'#cfdfba'); x.fillStyle=g; x.fillRect(0,0,512,220);
  x.strokeStyle='#3f7a50'; x.lineWidth=7; x.strokeRect(14,14,484,192); x.lineWidth=2; x.strokeRect(25,25,462,170);
  x.globalAlpha=.5; x.lineWidth=1.6;
  for (let k=0; k<9; k++) { x.beginPath(); for (let i=0; i<=220; i++) { const a=i/220, px=30+a*452, py=110+Math.sin(a*tau*5+k*.7)*(26+k*5)*(1-.5*Math.cos(a*tau)); i?x.lineTo(px,py):x.moveTo(px,py); } x.stroke(); }
  x.globalAlpha=1;
  x.fillStyle='#e9f0d2'; x.beginPath(); x.ellipse(256,110,66,78,0,0,tau); x.fill(); x.lineWidth=6; x.stroke(); x.lineWidth=2; x.beginPath(); x.ellipse(256,110,56,68,0,0,tau); x.stroke();
  x.fillStyle='#2f6b43'; x.textAlign='center'; x.textBaseline='middle'; x.font='bold 112px Georgia, serif'; x.fillText('$',256,116);
  for (const [px,py] of [[62,60],[450,60],[62,162],[450,162]]) { x.beginPath(); x.arc(px,py,27,0,tau); x.fill(); x.fillStyle='#eef2d8'; x.font='bold 36px Georgia, serif'; x.fillText('$',px,py+2); x.fillStyle='#2f6b43'; }
  x.fillStyle='#e8ead3'; x.fillRect(516,0,60,220); x.fillStyle='#a9bf9b'; for (let y=2; y<220; y+=11) x.fillRect(516,y,60,4);
  x.fillStyle='#f3e6c6'; x.fillRect(580,0,60,220);
  sheet=new THREE.CanvasTexture(c); sheet.colorSpace=THREE.SRGBColorSpace; sheet.anisotropy=4;
  return sheet;
}
function noteGeo() {
  const g=new THREE.PlaneGeometry(...NOTE,12,3).rotateX(-Math.PI/2), p=g.attributes.position, uv=g.attributes.uv;
  for (let i=0; i<p.count; i++) { const q=p.getX(i)/NOTE[0]*2; p.setY(i,.03*q*q+.012*Math.sin(q*3+1)); uv.setXY(i,uv.getX(i)*.8,uv.getY(i)); }
  g.computeVertexNormals(); return g;
}
function bundleGeo() {
  const h=.17, g=new THREE.BoxGeometry(NOTE[0],h,NOTE[1]), uv=g.attributes.uv; // vlakken: +x -x +y -y +z -z, elk vier punten
  for (let i=0; i<24; i++) { const f=i>>2; if (f===2||f===3) uv.setXY(i,uv.getX(i)*.8,uv.getY(i)); else uv.setXY(i,.83+uv.getX(i)*.05,uv.getY(i)*.95); }
  const b=new THREE.BoxGeometry(.2,h+.012,NOTE[1]+.012), q=b.attributes.uv; for (let i=0; i<24; i++) q.setXY(i,.95,.5);
  const out=new THREE.BufferGeometry(), idx=[...g.index.array,...Array.from(b.index.array,i=>i+24)];
  for (const [name,n] of [['position',3],['normal',3],['uv',2]]) out.setAttribute(name,new THREE.Float32BufferAttribute([...g.attributes[name].array,...b.attributes[name].array],n));
  out.setIndex(idx); return out.translate(0,h/2,0);
}

// Het beeld: een polshorloge, helemaal in de shader, met beeldlijnen en een zachte bolling.
const picture = time => new THREE.ShaderMaterial({
  uniforms:{time},
  vertexShader:'varying vec2 p; varying vec3 e,n; void main(){ p=(uv-.5)*vec2(2.7,2.); vec4 q=modelViewMatrix*vec4(position,1.); e=-q.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*q; }',
  fragmentShader:`varying vec2 p; varying vec3 e,n; uniform float time;
    float box(vec2 q,vec2 b,float r){ vec2 d=abs(q)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
    float hand(vec2 q,float a,float l,float w){ float s=sin(a),c=cos(a); q=vec2(q.x*c-q.y*s,q.x*s+q.y*c); return box(q-vec2(0.,l*.5-.05),vec2(w*(1.-.35*clamp(q.y/l,0.,1.)),l*.5+.05),w*.6); }
    float in_(float d){ return 1.-smoothstep(-.007,.012,d); }
    void main(){
      vec2 q=p*1.0; q.x+=.0035*sin(p.y*40.+time*3.)*step(.985,fract(time*.13)); float r=length(q), a=atan(q.x,q.y), g=.2+.3*exp(-r*r*.9);
      float strap=box(vec2(q.x,abs(q.y)-.98),vec2(.33-.05*clamp(abs(q.y)-.6,0.,1.),.44),.05);
      g=mix(g,.13+.07*q.x+.05*smoothstep(.02,.0,abs(abs(q.x)-.25)),in_(strap));
      for(int i=0;i<4;i++){ vec2 l=q-vec2(i<2?.28:-.28,mod(float(i),2.)<1.?.62:-.62); g=mix(g,.72,in_(box(l,vec2(.055,.13),.04))); }
      g=mix(g,.66,in_(box(q-vec2(.745,0.),vec2(.055,.075),.02)));
      float rim=.62+.33*sin(a*2.+1.1)*sin(a*1.+.4); g=mix(g,.1,in_(r-.70)); g=mix(g,rim,in_(r-.685)); g=mix(g,.2,in_(r-.585)); g=mix(g,.93-.12*r,in_(r-.565));
      float k=a/6.28318*12., big=abs(fract(k+.5)-.5)*6.28318/12.*r; g=mix(g,.12,in_(max(big-.017,abs(r-.475)-.055)));
      float s=a/6.28318*60., small=abs(fract(s+.5)-.5)*6.28318/60.*r; g=mix(g,.4,in_(max(small-.005,abs(r-.53)-.014)));
      g=mix(g,.1,in_(hand(q,-1.047,.3,.03))); g=mix(g,.1,in_(hand(q,1.047,.43,.022)));
      float tik=floor(time)+smoothstep(0.,.12,fract(time)); g=mix(g,.3,in_(hand(q,tik*.10472+3.4,.46,.008))); g=mix(g,.1,in_(r-.036));
      g*=1.-.16*(.5-.5*sin(p.y*230.))*(1.-smoothstep(.25,1.1,fwidth(p.y)*230.)); g*=1.+.05*sin(p.y*2.2-time*2.6)+.02*sin(time*37.);
      g*=1.-.42*pow(clamp(length(p*vec2(.62,.82)),0.,1.3),3.);
      vec3 c=mix(vec3(.02,.05,.07),vec3(.80,.96,1.),g)*1.3;
      vec3 N=normalize(n), R=reflect(-normalize(e),N); vec2 b=abs(R.xy-vec2(-.42,.42))-vec2(.1,.13);
      c+=vec3(1.,.95,.85)*(1.-smoothstep(-.03,.08,max(b.x,b.y)))*.28;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
});
function glassGeo(w,h) {
  const s=panel(w,h,.42), g=new THREE.ShapeGeometry(s,18); // fijner net voor de bolling
  const flat=new THREE.PlaneGeometry(w,h,40,30), p=flat.attributes.position;
  for (let i=0; i<p.count; i++) { // duw het vierkante net in de ronde vorm
    const x=p.getX(i)/(w/2), y=p.getY(i)/(h/2), r=.42, cx=w/2-r, cy=h/2-r; let X=x*w/2, Y=y*h/2; const dx=Math.abs(X)-cx, dy=Math.abs(Y)-cy;
    if (dx>0&&dy>0) { const l=Math.hypot(dx,dy), m=Math.max(dx,dy); X=Math.sign(X)*(cx+dx*m/l); Y=Math.sign(Y)*(cy+dy*m/l); }
    p.setXYZ(i,X,Y,.2*(1-x*x)*(1-y*y));
  }
  g.dispose(); flat.computeVertexNormals(); return flat;
}

/* Plekken voor bundels: stapels naast en achter het toestel, die samen een steeds hogere wal vormen. */
const heap=[];
for (let l=0; l<26; l++) for (let i=-7; i<=7; i++) for (let j=0; j<13; j++) {
  const x=i*(NOTE[0]+.05), z=1.75-j*(NOTE[1]+.05), inside=Math.abs(x)<W/2+NOTE[0]*.5+.12&&z<D/2+NOTE[1]*.5+.1&&z>-D/2-NOTE[1]*.5-.1, front=Math.abs(x)<2.9&&z>=D/2;
  if (inside||front) continue;
  heap.push({ x,z,y:l*.172,key:l*.3+Math.hypot(Math.abs(x)-3.1,(z-1.0)*.7)*1.25+rnd(i*13+j*7)*.9 });
}
{ // een bundel ligt nooit hoger dan zijn buurman eronder
  const top=new Map(); for (const q of heap) { const id=q.x+'/'+q.z, under=top.get(id)??-1; q.key=Math.max(q.key,under+.01); top.set(id,q.key); }
  heap.sort((a,b)=>a.key-b.key); heap.length=Math.min(heap.length,BUNDLES);
}

let shapes;
export function firstAd(root,kit,item) {
  shapes ??= {
    box:thick(panel(W-.16,H-.16,.72,.08),D-.16,.08,5).translate(0,0,-D/2+.08), face:thick(panel(W-.5,H-.46,.58,.1),.05,.035,3),
    mask:thick(panel(3.4,2.54,.5),.05,.03,3), rim:frameOf(2.72,2.02,.42,.1,.1,.035), glass:glassGeo(2.74,2.04),
    trim:bake((g,{box,disc,group,ring,rod,ball})=>{
      box(g,'#2c1410',0,.13,0,W-.25,.28,D-.2,.05);
      for (const s of [-1,1]) for (let i=0; i<3; i++) shine(box(g,'#d9a24e',s*(W/2+.012),1.0+i*.13,-.0,.03,.035,D-.5,.01),.8);
      // Sprietantenne op een voetje.
      shine(disc(g,'#2a1c1c',0,H+.34,-.25,.36,.14,.26,28),.7); shine(ball(g,'#3a2624',0,H+.43,-.25,.14),.7);
      for (const s of [-1,1]) { shine(rod(g,'#e8e2d6',[s*.03,H+.45,-.25],[s*1.02,H+1.62,-.4],.017),.9); shine(ball(g,'#e8e2d6',s*1.02,H+1.62,-.4,.04),.9); }
    }),
    knobs:bake((g,{disc,ring,box})=>{ for (const x of [-1.35,-.45,.45,1.35]) { shine(ring(g,'#e0aa55',x,0,.03,.185,.028),.85); shine(disc(g,'#3a1f19',x,0,.08,.165,.17,.145,30),.75).rotation.x=Math.PI/2; } }),
    slats:Array.from({length:5},(_,i)=>i).map(i=>thick(panel(.13,1.13,.05),.1,.025,3).translate((i-2)*.52,0,0)),
    note:noteGeo(),bundle:bundleGeo(),
  };
  const { group,mesh,sign }=kit, view={ width:8,height:7.4,dir:[-1.5,3.0,10],look:[0,0,0],halo:'#000000' };
  mood(root,{sky:.95,key:2.7,rim:2.4,skyColor:'#ffeeda',groundColor:'#2b5c5a',keyColor:'#ffe3bd',rimColor:'#7fe9e0',from:[-6,8,7]});
  const all=group(root), frame=framing(all,view.dir,7.7,6.9), time={value:0};
  const c1=new THREE.Color('#0f7f80'), c2=new THREE.Color('#0a6c70'), mix=new THREE.Color();
  ground(all,{rx:16,rz:12,fade:.85,color:(x,z)=>mix.copy(c2).lerp(c1,Math.exp(-(x*x+(z-2)**2)*.05))}).material.depthWrite=false;
  blot(all,3.5,2.3,'#01201f',.75,.01); const glow=blot(all,3.4,2.3,'#9fe8f2',.12,.02); glow.position.z=2.2; glow.material.blending=THREE.AdditiveBlending;
  const set=group(all,0,.22,0), walnut=lacquer({color:'#8a4a22',dark:'#3a170b',grain:1,sky:'#8fd0c8'}), burl=lacquer({color:'#b56a30',dark:'#5a270f',grain:1.15,sky:'#8fd0c8',key:'licht'}), black=lacquer({color:'#1b1212',shine:.7,key:'zwart'});
  mesh(set,shapes.box,walnut,0,H/2,0); mesh(set,shapes.face,burl,0,H/2+.03,D/2+.0);
  const front=group(set,0,0,D/2+.08); mesh(front,shapes.mask,black,0,3.12,0); mesh(front,shapes.rim,lacquer({color:'#c98f3f',dark:'#6b3d12',shine:2.2,roughness:.3,key:'koper'}),0,3.12,.06); mesh(front,shapes.glass,picture(time),0,3.12,.1);
  const cloth=new THREE.MeshStandardMaterial({color:'#e2b56a',roughness:.95}); cloth.onBeforeCompile=sh=>{ sh.vertexShader='varying vec3 vS;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS=position;'); sh.fragmentShader='varying vec3 vS;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat wv=sin(vS.x*95.)*sin(vS.y*95.),fd=smoothstep(.02,.12,fwidth(vS.x)*20.); diffuseColor.rgb*=.74+.26*mix(wv,0.,fd)+.05*sin(vS.x*17.);'); };
  mesh(front,new THREE.PlaneGeometry(2.86,1.14),cloth,0,.78,.045); mesh(front,(shapes.grill??=frameOf(2.76,1.04,.16,.09,.09,.03)),walnut,0,.78,.03);
  for (const s of shapes.slats) mesh(front,s,walnut,0,.78,.05);
  mesh(front,shapes.knobs,matte({roughness:.5}),0,1.62,0); mesh(set,shapes.trim,matte({roughness:.55}),0,-.12,0);
  if (item.signs) ['+','−','×','÷'].forEach((m,i)=>sign(front,'#e7c07a',m,-1.35+i*.9,1.62,.17,.19,.035));
  const paper=new THREE.MeshStandardMaterial({map:noteTexture(),roughness:.85,side:THREE.DoubleSide}), solid=new THREE.MeshStandardMaterial({map:noteTexture(),roughness:.85});
  const make=(geo,m,n)=>{ const q=new THREE.InstancedMesh(geo,m,n); q.count=0; q.frustumCulled=false; all.add(q); return q; }, notes=make(shapes.note,paper,100), packs=make(shapes.bundle,solid,BUNDLES), o=new THREE.Object3D(), tone=new THREE.Color();
  const under=blot(all,1,1,'#01201f',.5,.012);
  let want=0, now=0, drawn=-1, box=null;
  const put=(m,i)=>{ o.updateMatrix(); m.setMatrixAt(i,o.matrix); m.setColorAt(i,tone.setScalar(.88+.12*rnd(i*3+1))); };
  function lay() {
    const n=now?Math.max(1,Math.round(now)):0, loose=n%100, b=Math.floor(n/100), count=b>250?Math.round(tamed(b,250,BUNDLES)):b;
    // Losse biljetten liggen als dakpannen over elkaar, in rijen van tien voor het toestel.
    const rows=Math.ceil(loose/10), dz=rows>3?1.35/(rows-1):.5, first=Math.max(1.75,2.35-.25*(rows-1));
    notes.count=loose;
    for (let i=0; i<loose; i++) {
      const r=Math.floor(i/10), k=i%10, m=Math.min(10,loose-r*10), step=.47;
      o.position.set((k-(m-1)/2)*step+(rnd(i)-.5)*.06,.08+.012*k+.01*r,first+r*dz+(rnd(i+50)-.5)*.07); o.rotation.set(.3+.05*rnd(i+3),(rnd(i+20)-.5)*.3-(k-(m-1)/2)*.035,.13+.04*rnd(i+8),'YXZ'); o.scale.setScalar(1); put(notes,i);
    }
    let x=2.15, y=0, z0=-1.2;
    packs.count=count;
    for (let i=0; i<count; i++) { const q=heap[i]; o.position.set(q.x+(rnd(i+4)-.5)*.05,q.y,q.z+(rnd(i+9)-.5)*.04); o.rotation.set(0,(rnd(i+14)-.5)*.09,0); put(packs,i); x=Math.max(x,Math.abs(q.x)+.5); y=Math.max(y,q.y+.2); z0=Math.min(z0,q.z); }
    for (const m of [notes,packs]) { m.instanceMatrix.needsUpdate=true; if (m.instanceColor) m.instanceColor.needsUpdate=true; }
    under.visible=count>0; under.scale.set(x*1.25,1,3.2);
    box=[[-Math.max(2.5,x*.94),Math.max(2.5,x*.94),0,Math.max(H+.3,y),Math.max(-1.2,z0),1.2],[-1,1,0,H+1.7,-.4,-.2],[-1.6,1.6,0,.3,1,item.signs?1.3:3.2]];
  }
  lay();
  return {
    ...view,
    set(n) { if (item.signs) return; want=n; if (n<100||!now) now=n; },
    update(t,dt) {
      time.value=t+.4; now=want>0&&now>0&&dt?now*(want/now)**glide(dt,7):want; if (Math.abs(now/Math.max(want,1)-1)<.004) now=want;
      if (now!==drawn) { drawn=now; lay(); }
      frame(box); glow.material.opacity=.12+.015*Math.sin(t*7)*Math.sin(t*2.3);
    },
  };
}
