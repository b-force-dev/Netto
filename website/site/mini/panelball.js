/* Een bal van losse leren vlakken. Elk aantal witte vlakken geeft een dichte bal; de zwarte komen er naar verhouding tussen.
   De vlakken worden per punt opgezocht: een kaartje zegt welke vier vlakken dichtbij liggen, de shader kiest het goede en vindt de naad. */
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { shadows } from './optics.js';

const WIDE=128;
/* De middelpunten van de vlakken. Ze duwen elkaar weg tot ze mooi verdeeld liggen. De eerste n in de lijst zijn wit. */
function seeds(n) {
  const m=Math.max(1,Math.round(n*.6)), N=n+m, p=new Float64Array(N*3), small=N<700;
  for (let i=0; i<N; i++) { const y=1-2*(i+.5)/N, r=Math.sqrt(1-y*y), a=i*2.399963+n*.7+(rnd(i*3.1+n)-.5)*.25; p.set([Math.cos(a)*r,y,Math.sin(a)*r],i*3); }
  const black=new Uint8Array(N);
  { const d=new Float64Array(N).fill(9); let k=0; for (let q=0; q<m; q++) { black[k]=1; let far=-1, next=0; const x=p[k*3], y=p[k*3+1], z=p[k*3+2]; for (let i=0; i<N; i++) { const a=p[i*3]-x, b=p[i*3+1]-y, c=p[i*3+2]-z, e=a*a+b*b+c*c; if (e<d[i]) d[i]=e; if (!black[i]&&d[i]>far) { far=d[i]; next=i; } } k=next; } } // zwart steeds zo ver mogelijk van de andere zwarte
  if (small)
    for (let turn=0, turns=N<120?26:8; turn<turns; turn++) for (let i=0; i<N; i++) { let x=0, y=0, z=0; const a=i*3; for (let j=0; j<N; j++) { if (j===i) continue; const b=j*3, u=p[a]-p[b], v=p[a+1]-p[b+1], w=p[a+2]-p[b+2], q=u*u+v*v+w*w+1e-5, k=(black[i]&&black[j]?1.9:1)/(q*Math.sqrt(q)); x+=u*k; y+=v*k; z+=w*k; } const s=.36/(N*Math.sqrt(N)); p[a]+=x*s; p[a+1]+=y*s; p[a+2]+=z*s; const l=Math.hypot(p[a],p[a+1],p[a+2]); p[a]/=l; p[a+1]/=l; p[a+2]/=l; }
  return { p,black,N };
}
// De echte bal uit 1970: twaalf zwarte vijfhoeken en twintig witte zeshoeken. Alleen bij de onthulling.
function classic() {
  const f=(1+Math.sqrt(5))/2, A=[], W=[]; for (const a of [-1,1]) for (const b of [-f,f]) A.push([0,a,b],[a,b,0],[b,0,a]); for (let i=0; i<12; i++) for (let j=0; j<i; j++) for (let k=0; k<j; k++) { const near=(a,b)=>Math.hypot(A[a][0]-A[b][0],A[a][1]-A[b][1],A[a][2]-A[b][2])<2.1; if (near(i,j)&&near(j,k)&&near(i,k)) W.push([0,1,2].map(q=>A[i][q]+A[j][q]+A[k][q])); }
  const all=[...W,...A], p=new Float64Array(96), black=new Uint8Array(32).fill(1,20); all.forEach((v,i)=>{ const l=Math.hypot(...v); p.set(v.map(x=>x/l),i*3); }); return { p,black,N:32,step:-.026 };
}
const octo=(u,v)=>{ let x=u*2-1, z=v*2-1; const y=1-Math.abs(x)-Math.abs(z); if (y<0) { const a=x; x=(1-Math.abs(z))*(a<0?-1:1); z=(1-Math.abs(a))*(z<0?-1:1); } const l=Math.hypot(x,y,z); return [x/l,y/l,z/l]; };
function lookup(data) {
  const { p,black,N }=data;
  const S=N<=70?64:N<=700?128:256, out=new Float32Array(S*S*4), near=3.55/Math.sqrt(N), h=Math.min(2,near*1.05), G=Math.ceil(2/h)+1, cells=Array.from({ length:G**3 },()=>[]), at=v=>Math.min(G-1,Math.floor((v+1)/h)), step=data.step??-Math.min(.09,.16*near*near); // zwart is iets kleiner
  for (let i=0; i<N; i++) cells[at(p[i*3])+G*(at(p[i*3+1])+G*at(p[i*3+2]))].push(i);
  const id=[0,0,0,0], val=[0,0,0,0];
  for (let j=0; j<S; j++) for (let i=0; i<S; i++) { const [x,y,z]=octo((i+.5)/S,(j+.5)/S), a=at(x), b=at(y), c=at(z); val.fill(-9); id.fill(-1);
    const see=k=>{ const d=x*p[k*3]+y*p[k*3+1]+z*p[k*3+2]+(black[k]?step:0); let q=4; while (q>0&&val[q-1]<d) q--; if (q<4) { for (let e=3; e>q; e--) { val[e]=val[e-1]; id[e]=id[e-1]; } val[q]=d; id[q]=k; } };
    if (N<40) for (let k=0; k<N; k++) see(k); else for (let w=Math.max(0,c-1); w<=c+1&&w<G; w++) for (let v=Math.max(0,b-1); v<=b+1&&v<G; v++) for (let u=Math.max(0,a-1); u<=a+1&&u<G; u++) for (const k of cells[u+G*(v+G*w)]) see(k);
    for (let q=0; q<4; q++) out[(j*S+i)*4+q]=id[q]<0?id[0]:id[q]; }
  const H=Math.ceil(N/WIDE), s=new Float32Array(WIDE*H*4); for (let i=0; i<N; i++) s.set([p[i*3],p[i*3+1],p[i*3+2],black[i]?step:0],i*4);
  const tex=(d,w,h)=>{ const t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat,THREE.FloatType); t.needsUpdate=true; return t; }; return { map:tex(out,S,S),seed:tex(s,WIDE,H),S };
}

export const PANEL=`uniform highp sampler2D uMap, uSeed; uniform float uRound, uPuff, uRows, uCell;
  vec4 seedAt(float i){ int k=int(i+.5); return texelFetch(uSeed,ivec2(k%${WIDE},k/${WIDE}),0); }
  vec2 octo(vec3 p){ p/=abs(p.x)+abs(p.y)+abs(p.z); vec2 q=p.y>=0.?p.xz:(1.-abs(p.zx))*vec2(p.x>=0.?1.:-1.,p.z>=0.?1.:-1.); return q*.5+.5; }
  // a: dit vlak, b: het vlak aan de andere kant van de dichtste naad, e: afstand tot die naad.
  void panel(vec3 p,out vec4 a,out vec4 b,out float e){ vec2 size=vec2(textureSize(uMap,0)); vec4 k=texelFetch(uMap,ivec2(clamp(octo(p)*size,vec2(0.),size-1.)),0), s[4]; s[0]=seedAt(k.x); s[1]=seedAt(k.y); s[2]=seedAt(k.z); s[3]=seedAt(k.w); float best=-9.; int w=0; for (int i=0; i<4; i++) { float d=dot(p,s[i].xyz)+s[i].w; if (d>best) { best=d; w=i; } } a=s[w]; b=a; e=9.; for (int i=0; i<4; i++) { float l=length(a.xyz-s[i].xyz); if (l<1e-4) continue; float d=(dot(p,a.xyz-s[i].xyz)+a.w-s[i].w)/l; if (d<e) { e=d; b=s[i]; } } }
  // Straal van de bal in richting p: platte vlakken die bol opgepompt zijn.
  float reach(vec3 p){ if (uRows>0.) return 1.; vec4 a, b; float e; panel(p,a,b,e); float flatR=.90/max(dot(p,a.xyz)+a.w,.66), q=clamp(e/uCell,0.,1.); return mix(flatR,1.,uRound)*(1.+uPuff*(smoothstep(0.,.62,q)-.8)); }\n`;

/* sky: glsl met vec3 heaven(vec3), voor de weerspiegeling in spiegeltjes. */
export function panelBall(parent,sky,shared) {
  const own={ uMap:{ value:null },uSeed:{ value:null },uRound:{ value:1 },uPuff:{ value:0 },uRows:{ value:0 },uCell:{ value:.3 },uMirror:{ value:0 },uGlit:{ value:0 } }, u={ ...shared,...own }, m=new THREE.MeshStandardMaterial({ roughness:.5 }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u);
    s.vertexShader=`varying vec3 vP; varying vec3 vWp; ${PANEL}\n`+s.vertexShader.replace('#include <beginnormal_vertex>',`vec3 dirP=normalize(position); float R0=reach(dirP); vec3 objectNormal=dirP; { float h=.022; vec3 t=normalize(cross(dirP,abs(dirP.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))), w=cross(dirP,t); vec3 a=normalize(dirP+t*h), b=normalize(dirP+w*h), c=normalize(dirP-t*h), d=normalize(dirP-w*h); objectNormal=normalize(cross(a*reach(a)-c*reach(c),b*reach(b)-d*reach(d))); if (dot(objectNormal,dirP)<0.) objectNormal=-objectNormal; }`)
      .replace('#include <begin_vertex>','vec3 transformed=dirP*R0; vP=dirP; vWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=`varying vec3 vP, vWp; uniform float uMirror, uGlit; uniform mat4 modelMatrix; ${sky} ${PANEL} float h3(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }\n vec3 face; float shine, tileId, seamK;\n`+s.fragmentShader
      .replace('#include <color_fragment>',`vec3 pp=normalize(vP); float px=length(fwidth(pp))*.75; vec4 A, B; float e, dark, darkB; 
        if (uRows<.5) { panel(pp,A,B,e); dark=step(A.w,-1e-7); darkB=step(B.w,-1e-7); tileId=h3(A.xyz*7.); }
        else { float lat=asin(clamp(pp.y,-1.,1.))/3.14159265+.5, row=min(floor(lat*uRows),uRows-1.), mid=((row+.5)/uRows-.5)*3.14159265, cols=max(3.,floor(2.*uRows*cos(mid)+.5)), lon=(atan(pp.x,pp.z)/6.2831853+.5)*cols, col=floor(lon), a=((col+.5)/cols-.5)*6.2831853; A=vec4(sin(a)*cos(mid),sin(mid),cos(a)*cos(mid),0.); vec2 q=.5-abs(vec2(fract(lon),fract(lat*uRows))-.5); e=min(q.x,q.y)*3.14159/uRows; tileId=h3(vec3(row,col,3.)); dark=step(.625,tileId); darkB=dark; B=A; }
        float blend=(1.-smoothstep(0.,px,e))*.5; seamK=(1.-smoothstep(uCell*.035,uCell*.035+.012*(1.-uMirror)+px,e))*(1.-smoothstep(uCell*.25,uCell*.9,px)); face=A.xyz;
        vec4 g1=texture2D(uGrit,pp.xy*1.3+pp.z), g2=texture2D(uGrit,pp.zy*5.+pp.x*2.); vec3 white=mix(hex(246.,242.,232.),hex(214.,204.,184.),smoothstep(.52,.78,g1.r*.7+g2.g*.3)*.55), ink=mix(hex(24.,24.,30.),hex(52.,50.,56.),smoothstep(.5,.8,g1.g)*.6); white*=.96+.05*tileId; diffuseColor.rgb=mix(mix(white,ink,dark),mix(white,ink,darkB),blend); diffuseColor.rgb*=1.-.72*seamK; shine=uMirror*(1.-seamK*.8);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.48+.12*g2.a,.22,shine);')
      .replace('#include <normal_fragment_maps>',`{ mat3 nm=mat3(viewMatrix)*mat3(modelMatrix); if (uRows<.5&&length(A.xyz-B.xyz)>1e-4) { vec3 t=B.xyz-A.xyz; t-=pp*dot(t,pp); float w=uCell*.16; normal=normalize(normal+nm*normalize(t)*(1.-smoothstep(0.,w,e))*.55*(1.-uMirror)); }
        float k=.010*(1.-uMirror)*smoothstep(.012,.002,px); vec2 q=pp.xy*9.+pp.z*3.; float a=texture2D(uGrit,q).a; normal=normalize(normal+nm*vec3(a-texture2D(uGrit,q+vec2(.012,0.)).a,a-texture2D(uGrit,q+vec2(0.,.012)).a,0.)*k*60.);
        vec3 jig=(vec3(h3(face*3.1),h3(face*5.3),h3(face*8.7))-.5)*.16; normal=normalize(mix(normal,nm*normalize(face+jig),uMirror*(1.-seamK))); }`)
      .replace('#include <opaque_fragment>',`{ vec3 nw=inverseTransformDirection(normal,viewMatrix), v=normalize(vWp-cameraPosition), q=reflect(v,nw); vec3 sky=heaven(q); if (q.y<0.) sky=mix(hex(74.,96.,44.)*.7,sky,uSpace); float fr=pow(1.-max(0.,dot(nw,-v)),4.); vec3 tint=mix(vec3(1.),hex(70.,74.,96.),dark); outgoingLight=mix(outgoingLight+sky*fr*.18,sky*tint*1.1+outgoingLight*.18,shine*.86);
          float tw=pow(.5+.5*sin(uTime*(1.2+2.*tileId)+tileId*411.),26.)*(1.-dark); vec3 hue=.55+.45*cos(6.283*(tileId*3.+vec3(0.,.33,.67))); outgoingLight+=mix(vec3(1.,.95,.84),hue*1.6,uGlit*.75)*tw*shine*(.9+3.*uGlit)*(1.-seamK)*smoothstep(-.3,.4,dot(nw,uSun)+uGlit*.3); outgoingLight+=uSpace*(1.-dark*.8)*(.5+.5*cos(6.283*(face.y*1.1+.12*sin(atan(face.x,face.z)*3.)+vec3(.02,.30,.62))))*(.10+.42*uGlit)*(.35+.65*smoothstep(-.3,.8,dot(nw,uSun)))*(1.-seamK*.6); outgoingLight+=mix(hex(90.,120.,255.),hex(255.,120.,220.),nw.y*.5+.5)*pow(1.-max(0.,dot(nw,-v)),2.5)*uGlit*.9; }
        #include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'vlakkenbal'; const ball=new THREE.Mesh(new THREE.SphereGeometry(1,170,112),m); ball.frustumCulled=false; ball.receiveShadow=true; parent.add(ball);
  const shade=new THREE.Mesh(new THREE.SphereGeometry(.985,28,18),new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false })); shade.castShadow=true; ball.add(shade);
  const SIDES=Array.from({ length:260 },(_,i)=>{ const y=1-2*(i+.5)/260, r=Math.sqrt(1-y*y), a=i*2.399963; return new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r); }), q=new THREE.Vector3(); let made=-1, data=null;
  return { ball,u:own,
    sew(n,true1970) { const key=true1970?-20:n; if (made===key) return; made=key; data=true1970?classic():seeds(n); own.uMap.value?.dispose(); own.uSeed.value?.dispose(); const t=lookup(data); own.uMap.value=t.map; own.uSeed.value=t.seed; own.uCell.value=1.45/Math.sqrt(data.N); own.uRound.value=.30+.62*smooth(3,60,data.N); own.uPuff.value=.20*(1-smooth(2,90,data.N))+.03*(1-smooth(40,600,data.N)); },
    // Hoe hoog het midden ligt als de bal net de grond raakt.
    lift() { if (!data||data.N>120||own.uRows.value) return 1; let low=0; for (const d of SIDES) { q.copy(d).applyQuaternion(ball.quaternion); if (q.y>-.35) continue; let best=-9; for (let i=0; i<data.N; i++) { const v=d.x*data.p[i*3]+d.y*data.p[i*3+1]+d.z*data.p[i*3+2]-(data.black[i]?.05:0); if (v>best) best=v; } const r=.90/Math.max(best,.66)*(1-own.uRound.value)+own.uRound.value; low=Math.max(low,-q.y*r); } return low; } };
}
