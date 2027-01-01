// De ark van Noach op de werf, in een weiland. Zes el is één eenheid. Zonder gok is alleen de boeg af; daarna loopt het schip zo ver door als je denkt.
import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { noise } from '../clay.js';
import { makeElephant } from '../animals.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { mood, ground } from './growth.js';
import { glide, tamed } from './flow.js';
import { giraffe, tortoise } from './herd.js';
import { retreat } from './haze.js';

const DOOR=3.55, DECK=2.3, WALL=1.12, PEAK=.86, HALF=1.27, FIRST=2.25;
const round=t=>{ t=clamp(t); return Math.sqrt(1-(1-t)**2); };
// Vorm van de romp op s vanaf de boeg, bij een totale lengte van `long`.
const rail=(s,long)=>2.72+1.0*Math.exp(-s/.95)+.72*Math.exp(-(long-s)/.8);
const wide=(s,long)=>Math.max(.05,1.8*round(s/2.7)**.92*(.30+.70*round((long-s)/1.9)));
const rake=(s,y,long)=>-.8*(y/3)**1.7*Math.exp(-s/1.1)+.45*(y/3)**1.5*Math.exp(-(long-s)/1.0);
const side=(s,t,long)=>{ // t = 0 kiel tot 1 reling
  const w=wide(s,long), top=rail(s,long), low=.95; let y,z;
  if (t<.42) { const a=t/.42*Math.PI/2; z=w*Math.sin(a)**.62; y=low*(1-Math.cos(a)); } else { const k=(t-.42)/.58; y=low+(top-low)*k; z=w*(1+.045*k); }
  return [y,z];
};

/* De hele romp is één vorm die bij elke lengte opnieuw wordt uitgerekend. Vellen van rijen punten: [x, y, z, plek langs, plek dwars]. */
const NOSE=22, MID=14, TAIL=20, ROWS=NOSE+MID+TAIL;
function station(i,long) {
  if (i<=NOSE) return 2.9*(i/NOSE)**1.5;
  if (i<=NOSE+MID) return 2.9+(long-2.1-2.9)*(i-NOSE)/MID;
  return long-2.1*(1-(i-NOSE-MID)/TAIL)**1.4;
}
function sheets() {
  const list=[], add=(rows,cols,kind,tint,at,flip=false)=>list.push({ rows,cols,kind,tint,at,flip });
  const J=22;
  for (const q of [1,-1]) {
    add(ROWS,J,0,'#ffffff',(i,j,L)=>{ const s=station(i,L), [y,z]=side(s,j/J,L); return [s+rake(s,y,L),y,q*z,s,j/J*4.1]; },q<0);
    add(ROWS,J,0,'#8f7a66',(i,j,L)=>{ const s=station(i,L), [y,z]=side(s,j/J,L); return [s+rake(s,y,L)+.02,y+.02,q*Math.max(0,z-.07),s,j/J*4.1]; },q>0);
    // Berghouten: dikke balken langs de romp, en de reling.
    for (const [base,out,h] of [[1.06,.075,.11],[1.80,.06,.085],[9,.085,.10]]) add(ROWS,3,3,'#b98a5c',(i,j,L)=>{
      const s=station(i,L), top=rail(s,L), y0=base>5?top:base+(top-2.72)*(base-.6)*.45, y=y0+[-h,-h*.8,h*.8,h][j], w=wide(s,L);
      const t=.42+.58*(y0-.95)/(top-.95), z=side(s,Math.min(1,t),L)[1]+(j===1||j===2?out:base>5&&j===3?-.12:-.01); return [s+rake(s,y0,L)-(s<.05?out:0),y,q*Math.max(z,.05),s*.6+base,j*.1]; },q<0);
  }
  add(ROWS,2,2,'#c9a274',(i,j,L)=>{ const s=station(i,L); return [s+rake(s,DECK,L),DECK,(1-j)*wide(s,L)*.97,s,j]; },false);
  const end=L=>L-1.55, u=(i,n,L)=>FIRST+(end(L)-FIRST)*i/n;
  for (const q of [1,-1]) {
    add(4,1,0,'#ffe9c8',(i,j,L)=>{ const s=u(i,4,L); return [s,DECK+WALL*j,q*HALF,s+7,4+j*WALL]; },q<0);
    // Dak met overstek; de onderkant heeft een dikke rand.
    add(4,2,1,'#ffffff',(i,j,L)=>{ const s=u(i,4,L)+(i/4-.5)*.56, k=[1.17,1.17,0][j]; return [s,DECK+WALL+PEAK*(1-k)+(j?.10:.0),q*HALF*k,s,j<1?0:(j-1)*1.55]; },q<0);
  }
  for (const [e,sgn] of [[0,-1],[1,1]]) {
    add(2,1,0,'#f1d5ad',(i,j,L)=>{ const y=[0,WALL,WALL+PEAK][i], h=[HALF,HALF,0][i]; return [e?end(L):FIRST,DECK+y,(j?1:-1)*h,(j?1:-1)*h+(e?L:3),7+y]; },sgn>0);
    add(2,1,3,'#b98a5c',(i,j,L)=>{ const k=[-1.17,0,1.17][i], x=(e?end(L):FIRST)+sgn*.285; return [x,DECK+WALL+PEAK*(1-Math.abs(k))+(j?.11:-.05),HALF*k,k*1.4+(e?L:0),j*.1]; },sgn<0);
  }
  return list;
}
function wood(cut) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.8,side:THREE.DoubleSide });
  m.onBeforeCompile=sh=>{ sh.uniforms.cut=cut;
    sh.vertexShader='attribute vec3 at;varying vec3 vAt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=at;');
    sh.fragmentShader=`varying vec3 vAt;uniform float cut;
      float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
      `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { float s=vAt.x, r=vAt.y, kind=floor(vAt.z+.5), high=kind==1.?.2:kind==2.?.16:kind==3.?9.:.187, wide=kind==1.?.21:kind==3.?2.6:2.1;
        float row=floor(r/high), off=h1(vec2(row,kind+3.)), k=s/wide+off*(kind==1.?1.:4.), one=floor(k), id=h1(vec2(one,row+kind*17.));
        if (s>cut+1.5*h1(vec2(row,5.))-(kind==1.?.5:0.)) discard;
        float fx=fract(k)*wide, fy=fract(r/high)*high, wx=fwidth(s), wy=fwidth(r), ax=smoothstep(.16,.03,wx), ay=smoothstep(.10,.03,wy);
        float seam=kind==3.?0.:(1.-smoothstep(.008,.014+wy,min(fy,high-fy)))*ay; float butt=(1.-smoothstep(.007,.013+wx,min(fx,wide-fx)))*ax*ay;
        float far=ax*ay, grain=n2(vec2(s*2.2+id*40.,r*46.))*.6+n2(vec2(s*7.+id*9.,r*110.))*.4;
        vec3 c=kind==1.?mix(vec3(.24,.115,.055),vec3(.44,.24,.115),mix(.5,id,max(far,.35))):mix(vec3(.40,.185,.070),vec3(.66,.36,.155),mix(.5,id,max(far,.25)));
        if (kind==3.) c=vec3(.30,.135,.055)*(.8+.4*id);
        c*=mix(1.,.80+.38*grain,smoothstep(.06,.012,wy)); c*=1.-.62*max(seam,butt*.9);
        if (kind==0.||kind==2.) { float peg=length(vec2(min(fx,wide-fx)-.07,abs(fy-high*.5)-.045)); c*=1.-.5*(1.-smoothstep(.012,.02,peg))*smoothstep(.03,.012,wx); }
        if (kind==1.) c*=mix(1.,.62+.5*smoothstep(0.,.8,fy/high),ay);
        diffuseColor.rgb*=c; }`); };
  m.customProgramCacheKey=()=>'arkhout'; return m;
}
function hull(parent,cut) {
  const list=sheets(), pos=[], at=[], clr=[], idx=[], c=new THREE.Color();
  for (const q of list) { const base=pos.length/3; c.set(q.tint); q.base=base;
    for (let i=0;i<=q.rows;i++) for (let j=0;j<=q.cols;j++) { pos.push(0,0,0); at.push(0,0,q.kind); clr.push(c.r,c.g,c.b); if (i<q.rows&&j<q.cols) { const a=base+i*(q.cols+1)+j, b=a+q.cols+1; q.flip?idx.push(a,a+1,b,a+1,b+1,b):idx.push(a,b,a+1,a+1,b,b+1); } } }
  const g=new THREE.BufferGeometry(), P=new THREE.Float32BufferAttribute(pos,3), A=new THREE.Float32BufferAttribute(at,3);
  g.setAttribute('position',P); g.setAttribute('at',A); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx);
  const m=new THREE.Mesh(g,wood(cut)); m.frustumCulled=false; parent.add(m);
  return long=>{ for (const q of list) for (let i=0,v=q.base;i<=q.rows;i++) for (let j=0;j<=q.cols;j++,v++) { const p=q.at(i,j,long); P.setXYZ(v,p[0],p[1],p[2]); A.setXY(v,p[3],p[4]); } P.needsUpdate=A.needsUpdate=true; g.computeVertexNormals(); };
}

// Kiel en spanten van het deel dat nog niet af is; verderop lossen ze op.
function frames() {
  const list=[], far=60, tone=new THREE.Color('#c98d52'), pos=[], nor=[], clr=[], idx=[];
  for (let s=1.2;s<10.4;s+=.62) for (const q of [-1,1]) { const pts=[]; for (let j=0;j<=12;j++) { const [y,z]=side(s,j/12,far); pts.push(new THREE.Vector3(s,y+.05,q*Math.max(0,z-.12))); } list.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),18,.062,5)); }
  list.push(new THREE.BoxGeometry(10.2,.2,.26,40,1,1).translate(5.3,-.02,0));
  for (const g of list) { const P=g.attributes.position, N=g.attributes.normal, b=pos.length/3; for (let i=0;i<P.count;i++) { pos.push(P.getX(i),P.getY(i),P.getZ(i)); nor.push(N.getX(i),N.getY(i),N.getZ(i)); const k=clamp((9.6-P.getX(i))/3.4); clr.push(tone.r,tone.g,tone.b,k*k*(3-2*k)); } for (const i of g.index.array) idx.push(b+i); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,4)); g.setIndex(idx); return g;
}
const stem=()=>bake((g,{ curve,ball })=>{
  const p=[]; for (let i=0;i<=8;i++) { const y=-.05+i/8*4.15; p.push([rake(0,Math.max(0,y),60)-.02,y,0]); }
  curve(g,'#8a4f27',p,.13); ball(g,'#a8683a',p[8][0],p[8][1]+.06,0,.16,.145,.145);
});
const sternpost=()=>bake((g,{ curve })=>{ const p=[]; for (let i=0;i<=6;i++) { const y=-.05+i/6*3.75; p.push([.45*(Math.max(0,y)/3)**1.5,y,0]); } curve(g,'#8a4f27',p,.12); });
// Deuropening met een zware omlijsting, en de loopplank naar het gras.
const LIFT=.34, RUN=2.1;
const gate=()=>bake((g,{ box,rod })=>{
  const z=1.94, y0=.92, w=1.3, h=1.42;
  box(g,'#1d100c',0,y0+h/2,z-.04,w,h,.12);
  for (const s of [-1,1]) box(g,'#8a4f27',s*(w/2+.07),y0+h/2,z+.03,.15,h+.14,.17,.02);
  box(g,'#8a4f27',0,y0+h+.08,z+.03,w+.42,.17,.20,.02); box(g,'#8a4f27',0,y0-.05,z+.03,w+.3,.12,.18,.02);
  const a=[y0,z+.08], b=[-LIFT+.05,z+RUN], len=Math.hypot(b[1]-a[1],a[0]-b[0]), tilt=Math.atan2(a[0]-b[0],b[1]-a[1]);
  const at=(k,up=0)=>[a[0]+(b[0]-a[0])*k+up*Math.cos(tilt),a[1]+(b[1]-a[1])*k+up*Math.sin(tilt)];
  for (let i=0;i<6;i++) { const [y,q]=at(.5); box(g,['#c08a52','#b47c45','#cb9862'][i%3],(i-2.5)*.205,y,q,.196,.075,len,.012).rotation.x=tilt; }
  for (let i=1;i<11;i++) { const [y,q]=at(i/11,.055); box(g,'#8a4f27',0,y,q,1.16,.045,.06).rotation.x=tilt; }
  for (const s of [-1,1]) rod(g,'#7a4422',[s*.5,at(.45)[0]-.04,at(.45)[1]],[s*.5,-LIFT,at(.45)[1]],.055);
});

// Lichte nevel boven de horizon, die naar boven oplost in de kleur van de pagina.
function sky(scene,haze) {
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ haze:{ value:haze } },
    vertexShader:'varying float up;void main(){up=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying float up;uniform vec3 haze;void main(){float k=1.-smoothstep(.555,1.,up);gl_FragColor=vec4(haze,k*k);
      #include <colorspace_fragment>
    }` }));
  m.scale.set(900,110,1); m.position.set(0,0,-230); m.renderOrder=-5; m.frustumCulled=false; scene.add(m);
}

export function ark(root,kit) {
  mood(root,{ sky:1.35,key:3.1,rim:1.9,skyColor:'#fff6e2',groundColor:'#5d7f4e',keyColor:'#ffe2b0',rimColor:'#ffd79a',from:[2,8,9] });
  const scene=root.parent, FLOOR=-2.75, all=kit.group(root,0,FLOOR,0), haze=scene.background.clone().lerp(new THREE.Color('#a9dcbb'),.42);
  scene.fog=new THREE.FogExp2(haze,.0135); retreat(scene,16);
  sky(scene,haze);
  const { group,mesh,batch }=kit, skin=matte();
  const mead=ground(all,{ rx:120,rz:120,rings:70,sides:110,fade:.3,height:()=>0,color:(x,z)=>{ const k=noise(x*.24+5,1,(z-60)*.24)*.75+noise(x*.8,4,z*.8)*.25; return new THREE.Color('#5c8a3c').lerp(new THREE.Color('#a9ae4e'),k*.9); } }); mead.position.z=-60;
  const blade=new THREE.BufferGeometry(); blade.setAttribute('position',new THREE.Float32BufferAttribute([-.02,0,0,.02,0,0,-.012,.08,.01,.012,.08,.01,0,.16,.04],3)); blade.setAttribute('normal',new THREE.Float32BufferAttribute(Array(5).fill([0,1,.3]).flat(),3)); blade.setAttribute('color',new THREE.Float32BufferAttribute([.55,.55,.55,.55,.55,.55,.85,.85,.85,.85,.85,.85,1.15,1.15,1.15],3)); blade.setIndex([0,1,2,1,3,2,2,3,4,2,1,0,2,3,1,4,3,2]);
  batch(all,blade,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.9 }),3000).update(3000,(o,i)=>{ const j=Math.floor(i/12), z=5.5-24*rnd(j*1.7)**1.4, a=rnd(i+9)*6.3, w=.17*Math.sqrt(rnd(i+50)); o.position.set((rnd(j*2.3+4)-.5)*(12+(5.5-z)*.9)+w*Math.sin(a),-.01,z+w*Math.cos(a)); o.rotation.set(.5*(rnd(i+5)-.2),a,0,'YXZ'); o.scale.set(1.1,.35+.6*rnd(i+3),1); return ['#8aa94a','#7c9f45','#a3ac50','#6f9a45'][j%4]; });

  // De ark draait en schaalt om de voet van de loopplank; daar staan de dieren.
  // Hoe langer het schip, hoe verder we achteruit lopen: alles samen wordt kleiner.
  const lot=group(all), yard=group(lot,1.15,0,-.6), ship=group(yard), cut={ value:5 }, form=hull(ship,cut);
  mesh(ship,stem(),skin); const back=mesh(ship,sternpost(),skin), door=mesh(ship,gate(),skin,DOOR,0,0);
  const ribs=mesh(ship,frames(),new THREE.MeshStandardMaterial({ vertexColors:true,transparent:true,roughness:.8 })); ribs.renderOrder=2;
  const pane=batch(ship,new THREE.BoxGeometry(.34,.36,.03),'#1d100c',240), sash=batch(ship,bake((g,{ box })=>{ for (const s of [-1,1]) { box(g,'#8a4f27',s*.19,0,0,.06,.46,.08); box(g,'#8a4f27',0,s*.20,0,.44,.06,.08); } box(g,'#d6a566',-.40,0,.0,.30,.42,.04); }),skin,240);
  const logs=batch(ship,new THREE.CylinderGeometry(.17,.17,3.0,12).rotateX(Math.PI/2),'#8a5c36',150);
  const shade=blot(ship,1,1,'#14301c',.62,-LIFT+.012);

  const herd=[], put=(m,x,z,turn,size,w,d)=>{ const g=group(lot,x,0,z); g.rotation.y=turn; g.add(m); m.scale.setScalar(size); blot(g,w,d,'#17301a',.55,.012); herd.push(g); return g; };
  const el=[makeElephant(),makeElephant()], tall=giraffe(), slow=tortoise();
  put(el[0].g,2.5,-.2,-1.72,.80,.62,1.0); put(el[1].g,3.2,-1.6,-1.80,.74,.6,.95);
  const necks=[[4.15,-.75,-1.62,.86],[4.6,-2.4,-1.9,.80]].map(([x,z,r,s])=>put(new THREE.Mesh(tall,skin),x,z,r,s,.42,.75));
  const pair=[[1.75,2.35,-1.95,.66],[2.8,2.6,-1.75,.56]].map(([x,z,r,s])=>put(new THREE.Mesh(slow,skin),x,z,r,s,.32,.40));

  let len=36, goal=36, back2=1, away=1, open=5, wide1=5, shown='', first=true, bare=true;
  function lay() {
    const long=len+6, k=len/long, turn=.225+.75*(6/(len+6)); // korte ark meer van opzij, lange loopt weg naar de horizon
    form(long); back.position.x=long; ship.scale.setScalar(k); ship.position.y=LIFT*k;
    ship.rotation.y=Math.PI/2-turn; const reach=1.94+RUN; // voet van de plank blijft op zijn plek
    ship.position.x=-k*(DOOR*Math.sin(turn)+reach*Math.cos(turn)); ship.position.z=-k*(-DOOR*Math.cos(turn)+reach*Math.sin(turn));
    const last=Math.min(long-1.9,wide1), n=Math.max(0,Math.floor((last-FIRST-.55)/.95)+1), spot=(o,i)=>{ o.position.set(FIRST+.75+i*.95,DECK+.62,HALF+.02); };
    pane.update(n,spot); sash.update(n,spot);
    logs.update(Math.floor((Math.min(long,bare?9:1e9)-.7)/1.9)+1,(o,i)=>{ o.position.set(.8+i*1.9,-.17,0); return i%2?'#8a5c36':'#9c6b41'; });
    const l=bare?8:long; shade.scale.set(l/2+1.1,1,3.7); shade.position.x=l/2;
  }
  return {
    height:8.7,width:10.2,dir:[0,3.05,10],look:[.05,.3,0],halo:'#ffd98a',
    set(n) { bare=!n; goal=n?tamed(n/6,170,330):36; away=n?clamp((n/54)**-.34,.16,1):1; },
    update(t,dt) {
      if (first) { const glow=scene.children.find(o=>o.isSprite); if (glow) glow.visible=false; }
      const k=first?1:glide(dt,5); len*=(goal/len)**k; if (Math.abs(goal/len-1)<.002) len=goal;
      back2+=(away-back2)*k; if (Math.abs(away-back2)<.001) back2=away; lot.scale.setScalar(back2); lot.position.set(.9*(1-back2),0,1.6*(1-back2));
      const end=bare?3.9:len+9; wide1+=(end-wide1)*(first?1:glide(dt,6)); if (Math.abs(end-wide1)<.03) wide1=end;
      cut.value=wide1; ribs.visible=wide1<11; back.visible=wide1>len+6; first=false;
      const key=len.toFixed(3)+wide1.toFixed(2)+bare; if (key!==shown) { shown=key; lay(); }
      el.forEach((e,i)=>e.pose(0,0,.05+.05*Math.sin(t*.6+i*2),t+i*3));
      necks.forEach((g,i)=>{ g.children[0].rotation.z=.012*Math.sin(t*.7+i*2); g.children[0].rotation.x=.014*Math.sin(t*.5+i); });
      pair.forEach((g,i)=>{ g.children[0].rotation.y=.05*Math.sin(t*.5+i*2); });
    },
  };
}
