/* Badkuipen op het gazon van het Witte Huis: precies zoveel als de gok, in nette rijen, met schuim en hier en daar een badeendje.
   Bij honderden staat het gras vol; daarna loopt het schuim over en drijven huis, kuipen en een steeds grotere eend in één groot bubbelbad. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { noise } from '../clay.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { lens } from './optics.js';
import { paddock, sunlit } from './paddock.js';
import { borders, flag, mansion } from './whitehouse.js';
import { duck, towel, tubs } from './bathtub.js';

const mix=(a,b,k)=>a+(b-a)*k, BACK=-62, DX=3.1, DZ=2.45, SIZE=1.25, ROWS=22, MOST=770, NEAR=12, MID=70, DUCKS=90, SUN=V(-.55,.62,.62).normalize();
const WARM=['#ff5f57','#ffb52e','#2f9be0','#f06aa8','#27b596','#8a63e0'];
// Kolommen bij n kuipen, tot de rijen bij het huis komen. De achterste rij is nooit vol, anders lijkt één getal precies te passen.
const cols=(n,wide=1)=>{ if (n<4) return n===3&&wide<.8?2:n; let c=Math.max(Math.ceil(Math.sqrt(n*mix(.8,1.7,smooth(.6,1.3,wide)))),Math.ceil(n/ROWS)); while (n>6&&n%c===0) c++; return c; };
// Hoogte van het schuim op het gras, in meters.
const LEVEL=[[2.85,-4.6],[3.0,-2.9],[3.3,-1.0],[4,1.2],[5,4.5],[6,9],[7.5,13.5],[9,17.5]], foamy=l=>{ let i=1; while (i<LEVEL.length-1&&LEVEL[i][0]<l) i++; const [a,p]=LEVEL[i-1],[b,q]=LEVEL[i]; return mix(p,q,clamp((l-a)/(b-a))); };
// Bulten van bol schuim: grote en kleine halve bollen door elkaar.
function bumps(x,z) { let h=0; for (const [s,r,k] of [[6.4,1.0,3.0],[2.7,1.0,1.5]]) { const i=Math.floor(x/s), j=Math.floor(z/s); let best=0; for (let a=-1; a<2; a++) for (let b=-1; b<2; b++) { const q=(i+a)*57+(j+b)*131+s, u=(i+a+.2+.6*rnd(q))*s-x, v=(j+b+.2+.6*rnd(q+9))*s-z, R=s*r*(.55+.45*rnd(q+4)); best=Math.max(best,Math.sqrt(Math.max(0,1-(u*u+v*v)/(R*R)))*(.45+.55*rnd(q+2))); } h+=best*k; } return h; }
function sea() {
  const A=128, B=96, P=[], C=[], I=[]; for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const u=i/A*2-1, v=j/B, x=Math.sign(u)*(Math.abs(u)*62+Math.abs(u)**5*260), z=84-v*150-v**6*240, h=bumps(x,z)+1.6*(noise(x*.06,2,z*.06)-.5); P.push(x,h,z); const d=clamp(h/2.9), q=noise(x*.13+4,1,z*.13); C.push(mix(.40,.90,d)+.05*q,mix(.52,.90,d),mix(.78,.97,d)-.03*q); if (i<A&&j<B) { const a=j*(A+1)+i, b=a+A+1; I.push(a,a+1,b,a+1,b+1,b); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
let foam;
export function bathLawn(root,kit,item) {
  const scene=root.parent, { group,mesh,sign }=kit; scene.background=null; scene.fog=null;
  const P=paddock({ sun:SUN,top:'#2f7fd6',mid:'#8cc4f0',low:'#dff0fb',cloud:'#ffffff',shade:'#b4cdea',hills:['#d3e8f2','#c6e0e4'],cover:.52,haze:620 }), { u,dress }=P; P.sky(root);
  // Gemaaid in banen die naar het huis lopen, met een oprijlaan langs de trap.
  P.land(root,{ grass:['#3f8a2c','#7cb944'],key:'gazon',size:900,bare:`float mow=smoothstep(-.10-w*.2,.10+w*.2,sin(p.x*.785)); c*=mix(.84,1.13,mow); c=mix(c,hex(128.,178.,72.),smoothstep(.6,.8,b.g)*.18); float road=abs(length(vec2(p.x*.62,p.y+70.))-25.5); c=mix(c,hex(196.,190.,178.)*(.9+.2*e.r),smoothstep(2.6+w,2.4,road)*step(p.y,-38.));` });
  const near=[[-37,-66,2.6],[-45,-52,2.9],[-34,-82,2.5],[38,-66,2.7],[46,-50,3.0],[35,-84,2.4],[-58,-62,3.2],[59,-64,3.3]], far=Array.from({ length:30 },(_,i)=>[-116+i*8+3*rnd(i*3),-108-16*rnd(i*7),3.0+1.2*rnd(i*5)]);
  P.trees(root,near.map(([x,z,s],i)=>[x,0,z,i*1.7,s,s*(.95+.15*rnd(i)),s]),{ tone:.95,seed:4,leaves:620 }); P.trees(root,far.map(([x,z,s],i)=>[x,0,z,i*2.1,s]),{ tone:.9,seed:2 });
  const home=group(root,0,0,BACK), stone=dress({ key:'huis',options:{ roughness:.7 } }); for (const g of [mansion(),borders()]) { const m=mesh(home,g,stone); m.castShadow=m.receiveShadow=true; } flag(home,u);
  // Kuipen in drie maten, handdoeken en eenden.
  const T=tubs(), enamel=dress({ key:'email',options:{ roughness:.38 } }), many=(g,m,n,cast=true)=>{ const q=new THREE.InstancedMesh(g,m,n); q.count=0; q.frustumCulled=false; q.castShadow=cast; q.receiveShadow=true; root.add(q); return q; };
  const fleet=[many(T.near,enamel,NEAR,false),many(T.mid,enamel,MID,false),many(T.far,enamel,MOST,false)], ghost=many(T.far,new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false }),MOST), linen=many(towel(),dress({ key:'doek',options:{ side:2 } }),MOST,false), D=duck(), rubber=dress({ key:'eend',options:{ roughness:.30 } }), ducks=[many(D.near,rubber,6),many(D.far,rubber,DUCKS,false)], big=mesh(root,D.near,rubber); big.castShadow=true; big.visible=false;
  P.trees(root,Array.from({ length:76 },(_,i)=>{ const r=Math.floor(i/26); return [(i%26-12.5)*(15+r*7)+7*rnd(i*3),0,-170-r*75-22*rnd(i*7),i*2.1,3.3+r*.5+1.1*rnd(i*5)]; }),{ tone:.9,seed:3 }); foam??=sea(); const bath=mesh(root,foam,dress({ key:'schuim',options:{ roughness:.55 },glsl:'vec2 a=p3.xz+p3.y*vec2(.55,.35); float w=length(fwidth(a)); vec4 q=texture2D(uGrit,a*.24), r=texture2D(uGrit,a*.61+.3), h=texture2D(uGrit,a*.03); float big=smoothstep(.02,.30,q.b), small=smoothstep(.02,.34,r.b), near=smoothstep(.5,.05,w); vec3 film=.93+.09*cos(6.283*(vec3(0.,.33,.67)+h.r*3.2+h.g*2.+q.b*.35)); diffuseColor.rgb*=mix(vec3(.93),mix(vec3(.87,.90,.97),vec3(1.04),big)*mix(vec3(.86,.89,.96),vec3(1.),small),.35+.65*near)*film;'.replaceAll('p3','vL') })); bath.receiveShadow=true; bath.frustumCulled=false;
  // Zeepbellen die langzaam opstijgen.
  const BUB=90, seed=new Float32Array(BUB*3).map((_,i)=>rnd(i*3.7+1)), bg=new THREE.BufferGeometry(); bg.setAttribute('position',new THREE.BufferAttribute(seed,3));
  const bubbles=new THREE.Points(bg,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ uTime:u.uTime,uBox:{ value:new THREE.Vector4(1,2,1,0) },uSize:{ value:.1 },uPix:{ value:800 } },vertexShader:`uniform vec4 uBox; uniform float uTime, uSize, uPix; varying float s, k; void main(){ vec3 q=position; s=fract(q.x*7.31+q.z*3.17); float v=fract(q.y+uTime*(.035+.04*s)); k=smoothstep(0.,.08,v)*smoothstep(1.,.8,v); vec3 w=vec3((q.x*2.-1.)*uBox.x+.3*uSize*8.*sin(uTime*.7+s*40.),uBox.w+v*uBox.y,-q.z*uBox.z+.4); vec4 e=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*e; gl_PointSize=uSize*(.35+s*s)*uPix*projectionMatrix[1][1]/-e.z; }`,
    fragmentShader:`varying float s, k; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q); if (d>1.) discard; float rim=pow(d,5.); vec3 c=.72+.28*cos(6.283*(vec3(0.,.33,.67)+d*.9+q.y*.35+s)); float shine=smoothstep(.20,.05,length(q-vec2(-.42,-.46)))+.5*smoothstep(.12,.03,length(q-vec2(.4,.45))); gl_FragColor=vec4(mix(c,vec3(1.),shine),k*(.07+.70*rim*smoothstep(1.,.94,d)+shine)); }` })); bubbles.frustumCulled=false; root.add(bubbles);
  if (item.signs) for (const [q,x] of [['+',-4.1],['=',4.1]]) sign(home,'#b3b9c6',q,x,14.75,10.85,1.15,.2);
  const sun=sunlit(root,SUN,58,2048); scene.add(sun.target);
  const view=lens(scene,item,{ near:.3,far:1600,room:.95,after:(c,r)=>{ bubbles.material.uniforms.uPix.value=r.domElement.height/2; } }), o=new THREE.Object3D(), c=new THREE.Color();
  /* Elke kuip schuift naar zijn nieuwe plek; een nieuwe valt uit de lucht. */
  const X=new Float32Array(MOST), Z=new Float32Array(MOST), Y=new Float32Array(MOST).fill(-1), st={ l:-1,w:0,d:0,on:0 }; ghost.onBeforeShadow=()=>{ ghost.count=shade; }; ghost.onAfterShadow=()=>{ ghost.count=0; }; let shade=0, n=0, first=true, settled=false; const age=new Float32Array(MOST);
  const spot=(i,m,C,q)=>{ const r=Math.floor(i/C), R=Math.ceil(m/C), inRow=r===R-1?m-r*C:C; const k=1+.35*q; return [((i-r*C-(inRow-1)/2)*DX+2.2*q*(rnd(i*3)-.5))*k,-r*DZ*k+30*q+2.4*q*(rnd(i*7)-.5)]; };
  return { width:6,height:4,dir:[0,.15,1],look:[0,.5,0],halo:'#ffffff',
    set(v) { n=v; settled=false; },
    update(t,dt) {
      if (first) { for (const q of scene.children) if (q.isSprite) q.visible=false; mood(root,{ sky:1.35,skyColor:'#d6e8ff',groundColor:'#8fae78',key:3.6,keyColor:'#fff6e8',rim:.5,rimColor:'#cfe4ff' }); }
      u.uTime.value=t; const lg=n?Math.log10(n):0, k=first?1:glide(dt,3.2); st.l+=(lg-st.l)*(first?1:glide(dt,2.8)); if (Math.abs(lg-st.l)<.001) st.l=lg; const l=st.l, m=Math.min(n,MOST), C=cols(m,view.wide||1.4), R=Math.ceil(m/Math.max(1,C));
      st.on+=((n?1:0)-st.on)*k; st.w+=(Math.max(0,C-1)*DX/2-st.w)*k; st.d+=(Math.max(0,R-1)*DZ-st.d)*k; const level=foamy(l), sea=level>-4.55; bath.visible=sea; bath.position.y=level-.9+.05*Math.sin(t*.5);
      const high=smooth(3.2,4.6,l), wet=(x,z)=>sea?Math.max(0,bath.position.y+bumps(x,z)*.8+.75):0, moving=!settled||sea;
      if (moving) { let a=0, b=0, f=0, g=0, d=0, e=0, busy=false; const slide=first||!dt?1:glide(dt,7);
        for (let i=0; i<MOST; i++) { if (i>=m) { Y[i]=-1; continue; } const [x,z]=spot(i,m,C,high); if (Y[i]<0) { X[i]=x; Z[i]=z; age[i]=first||!dt?9:-.5*Math.min(1,i/Math.max(1,m)); Y[i]=1; } age[i]+=dt||9; X[i]+=(x-X[i])*slide; Z[i]+=(z-Z[i])*slide; if (age[i]<1.1||Math.abs(x-X[i])+Math.abs(z-Z[i])>.003) busy=true;
          const q=clamp(age[i]/.5), fall=(1-q*q)*7, squash=age[i]>.5?Math.exp(-(age[i]-.5)*7)*Math.sin((age[i]-.5)*26)*.14:0, y=wet(X[i],Z[i]), bob=y>0?.10*Math.sin(t*.9+i):0; if (q<=0) continue;
          o.position.set(X[i],fall+y+bob,Z[i]); o.rotation.set(y>0?.10*Math.sin(t*.7+i*2):0,-.42+(y>0?.5*Math.sin(i*3.3):0),y>0?.10*Math.sin(t*.6+i):0); o.scale.set((1+squash*.6)*SIZE,(1-squash)*SIZE,(1+squash*.6)*SIZE); o.updateMatrix(); ghost.setMatrixAt(g++,o.matrix); const lod=i<NEAR?0:b<MID&&i<MID+NEAR?1:2; if (lod===0) fleet[0].setMatrixAt(a++,o.matrix); else if (lod===1) fleet[1].setMatrixAt(b++,o.matrix); else fleet[2].setMatrixAt(f++,o.matrix);
          if (i%5===1||i%7===3) { linen.setMatrixAt(d,o.matrix); linen.setColorAt(d++,c.set(WARM[Math.floor(rnd(i*3+1)*6)])); }
          if ((i===0||i%(m>300?9:6)===4)&&e<DUCKS) { const kk=.92, lx=(i?.25:.22)*SIZE; o.translateX(lx); o.translateY(.80+.02*Math.sin(t*1.7+i)); o.rotateY(i?rnd(i*9)*2.4-.9:.55); o.scale.multiplyScalar(kk); o.updateMatrix(); if (e<6) ducks[0].setMatrixAt(e,o.matrix); else ducks[1].setMatrixAt(e-6,o.matrix); e++; } }
        fleet[0].count=a; fleet[1].count=b; fleet[2].count=f; shade=g; linen.count=d; ducks[0].count=Math.min(6,e); ducks[1].count=Math.max(0,e-6); for (const q of [...fleet,ghost,linen,...ducks]) { q.visible=q===ghost?g>0:q.count>0; q.instanceMatrix.needsUpdate=true; } if (linen.instanceColor) linen.instanceColor.needsUpdate=true; settled=!busy; }
      // Zonder gok staat er één eend op het gras; bij een bubbelbad komt er een reus aandrijven.
      const giant=smooth(3.6,4.4,l)*mix(3.5,30,smooth(3.9,9,l)); big.visible=giant>.05||st.on<.5; if (giant>.05) { const gx=mix(-9,-17,smooth(4,9,l)), gz=mix(-4,-26,smooth(4,9,l)); big.position.set(gx,wet(gx,gz)*.5+Math.max(0,level)*.5-.12*giant+.12*Math.sin(t*.8),gz); big.scale.setScalar(giant); big.rotation.set(.04*Math.sin(t*.6),.62+.10*Math.sin(t*.25),.05*Math.sin(t*.8),'YXZ'); } else { big.position.set(0,0,0); big.scale.setScalar(1.9*(1-st.on)); big.rotation.set(0,.42+.15*Math.sin(t*.5),.03*Math.sin(t*2)); }
      const wide=view.wide||1.4, flood=Math.max(0,level), half=mix(11,mix(19,27,smooth(0,1.1,Math.max(0,l))),smooth(.60,1.35,wide)), w=st.w+1.6, grow=clamp(Math.log10(1+st.d)/1.7); view.turn=.05; view.tilt=mix(mix(-.040,.27,grow),.24,high); view.used=0;
      const edge=Math.min(w,mix(34,13,high)), front=.7+27*high; view.put(-edge,flood,front); view.put(edge,flood,front); view.put(-edge*.96,flood,front-st.d); view.put(edge*.96,flood,front-st.d); view.put(0,flood-.45-.02*st.w,front+.6); view.put(-half,0,BACK); view.put(half,0,BACK); view.put(0,mix(25.2,25.5,grow),BACK); if (high>0) { view.put(-26*high,flood+6*high,-20); }
      sun.target.position.set(0,4,-30); sun.position.copy(SUN).multiplyScalar(130).add(sun.target.position);
      const B=bubbles.material.uniforms; B.uBox.value.set(Math.max(1.3,st.w*1.1),mix(2.6,15,grow),Math.max(1.5,st.d),flood+.7); B.uSize.value=mix(.16,1.1,grow)*(1+1.6*high); bubbles.visible=st.on>.3;
      first=false;
    } };
}
bathLawn.pieces=[mansion,borders,tubs,towel,duck,{ step:()=>{ foam??=sea(); return true; } }];
