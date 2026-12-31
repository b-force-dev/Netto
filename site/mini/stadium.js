// Een atletiekstadion op een zomeravond: avondlucht, tribunes vol lampjes, lichtmasten in lichte nevel en een blauwe baan.
// De renner loopt van z = 0 naar z = -LONG over de baan met x = 0 als midden. De lengte is ingekort, zodat je de hele honderd meter ziet.
import * as THREE from 'three';
import { join } from '../clay.js';
import { rnd } from '../worlds.js';
import { beams, mist } from '../daybreak.js';
import { matte } from '../studio.js';
import { SPECK, speckles } from './speckle.js';

export const LONG=36, LANE=2.06;
const LEFT=-3.5*LANE, RIGHT=4.5*LANE, SIDE=12.4, FAR=-55, WEST=-46, BEND=15;
const NOISE=SPECK+`float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n2(vec2 p){ return speck(p); }
  float fbm(vec2 p){ return n2(p)*.53+n2(p*2.1+7.)*.28+n2(p*4.3+3.)*.19; }`;
const END=`
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(h2(gl_FragCoord.xy*.013)-.5)/255.;`;
const HAZE='vec3(.052,.075,.30)';

// Masten: plek en hoogte. De lampen kijken naar het veld en spiegelen in de vochtige baan.
export const MASTS=[[2.6,-68,15.2],[-17,-70,15.6],[-41,-62,16],[25,-46,16.5]];

function sky(root) { // na alles wat vast staat: dan rekent de videokaart alleen de lucht die je ziet
  const uniforms={time:{value:0},speckles:speckles()};
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms,
    vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 dir; uniform float time; ${NOISE}
      void main(){
        vec3 d=normalize(dir); float h=max(d.y,0.), west=pow(max(dot(normalize(d.xz+1e-5),normalize(vec2(.05,-1.)))*.5+.5,0.),5.);
        vec3 c=mix(mix(vec3(.05,.07,.27),vec3(.70,.20,.12),west),mix(vec3(.04,.055,.25),vec3(.24,.075,.24),west),smoothstep(.02,.085,h));
        c=mix(c,vec3(.040,.050,.27),smoothstep(.06,.17,h)); c=mix(c,vec3(.0085,.0145,.125),smoothstep(.13,.42,h));
        vec2 q=vec2(atan(d.x,-d.z)*3.,h*24.+d.x); float s=smoothstep(.48,.8,fbm(q+vec2(time*.004,2.)))*smoothstep(.03,.07,h)*smoothstep(.3,.12,h);
        c=mix(c,mix(vec3(.05,.045,.2),vec3(.62,.20,.24),west*smoothstep(.17,.05,h)),s*.55);
        vec2 g=d.xz/(1.+d.y)*60.,id=floor(g); vec2 p=fract(g)-.5-(vec2(h2(id),h2(id+9.))-.5)*.7; float b=h2(id+31.);
        c+=vec3(.7,.8,1.)*smoothstep(.055,0.,length(p)/(.35+b*b))*step(.72,b)*smoothstep(.11,.3,h)*.7*(.75+.25*sin(time*1.2+b*60.));
        gl_FragColor=vec4(c,1.); ${END}
      }`}));
  m.frustumCulled=false; m.renderOrder=2; root.add(m);
  return uniforms;
}

/* Grond: kunststof baan met lijnen, gras, en de sleuf die belachelijk veel passen erin slijten.
   sleuf: halve breedte, diepte, gloed. Je kijkt er echt in: de straal loopt door tot wand of bodem. */
function ground(root) {
  const lamps=MASTS.map(([x,z,y])=>new THREE.Vector3(x,y,z)), uniforms={time:{value:0},speckles:speckles(),lamps:{value:lamps},rut:{value:new THREE.Vector3()}};
  const m=new THREE.Mesh(new THREE.PlaneGeometry(170,150).rotateX(-Math.PI/2).translate(-15,0,-25),new THREE.ShaderMaterial({uniforms,
    vertexShader:'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`varying vec3 w; uniform float time; uniform vec3 lamps[${lamps.length}], rut; ${NOISE}
      float stripe(float d,float half_,float f){ return smoothstep(half_+f,half_-f,abs(d))*min(1.,half_*2.2/f); }
      void main(){
        vec3 v=normalize(w-cameraPosition); float far=length(w-cameraPosition); vec2 f=fwidth(w.xz)+1e-5; float fine=clamp(1.5-max(f.x,f.y)*26.,0.,1.), mid=clamp(1.5-max(f.x,f.y)*5.,0.,1.);
        float inside=smoothstep(${LEFT.toFixed(3)}-f.x,${LEFT.toFixed(3)}+f.x,w.x)*smoothstep(${RIGHT.toFixed(3)}+f.x,${RIGHT.toFixed(3)}-f.x,w.x);
        // Rubberkorrel: grof en fijn, met wat lichtere en donkere korrels.
        float g=(h2(floor(w.xz*46.))-.5)*fine+(n2(w.xz*17.)-.5)*mid*.55, worn=fbm(w.xz*vec2(1.5,.22)+4.);
        vec3 track=mix(vec3(.012,.072,.33),vec3(.020,.105,.43),worn)*(1.+.52*g); track+=vec3(.10,.16,.24)*step(.965,h2(floor(w.xz*46.)+3.))*fine;
        float lane=fract(w.x/${LANE.toFixed(3)})-.5, lines=stripe(lane*${LANE.toFixed(3)},.045,f.x*.7);
        lines=max(lines,stripe(w.z,.055,f.y*.7)); lines=max(lines,stripe(w.z+${LONG.toFixed(1)},.13,f.y*.6));
        track=mix(track,vec3(.74,.79,.90)*(.9+.22*g),lines*(.93-.18*n2(w.xz*9.)*mid));
        // Gras met maaibanen links, een donkere strook rechts.
        float mow=smoothstep(-.12,.12,sin(w.z*.62)); vec3 grass=mix(vec3(.018,.105,.045),vec3(.032,.165,.060),mow)*(.78+.5*n2(w.xz*vec2(9.,5.))*mid+.2*n2(w.xz*2.));
        vec3 apron=vec3(.045,.055,.13)*(1.+.3*g), c=mix(w.x<0.?grass:apron,track,inside);
        c=mix(c,vec3(.55,.6,.7),stripe(w.x+${(.07-LEFT).toFixed(3)},.09,f.x));
        // Licht van de masten: een helder veld, donkerder vlak voor de camera.
        float light=.20+.86*exp(-pow((w.z+17.)/15.,2.))+.50*exp(-pow((w.z-1.)/5.,2.))*exp(-pow(w.x/3.6,2.)); light*=.42+.58*exp(-pow((w.x-.5)/8.5,2.)); c*=light*vec3(1.02,1.05,1.14);
        vec3 r=reflect(v,normalize(vec3((n2(w.xz*vec2(7.,5.))-.5)*.05*mid+g*.03,1.,(n2(w.xz*vec2(6.,4.)+9.)-.5)*.05*mid+g*.03)));
        for(int i=0;i<${lamps.length};i++){ vec3 l=normalize(lamps[i]-w); float side=atan(l.x,-l.z)-atan(r.x,-r.z), up=l.y-r.y; c+=vec3(.62,.78,1.)*(.42*exp(-side*side*1100.-up*up*20.)+.10*exp(-side*side*110.-up*up*9.))*(inside*.8+.12)*(1.-.35*lines); }
        c+=vec3(.05,.09,.22)*pow(1.-clamp(-v.y,0.,1.),7.)*inside;
        if(rut.x>.001&&w.z<.05&&w.z>-${LONG.toFixed(1)}){
          float edge=rut.x*(.86+.26*n2(vec2(w.z*2.1,w.x>0.?1.:7.))+.03*(n2(vec2(w.z*9.,w.x>0.?3.:5.))-.5)), side=sign(w.x), x=abs(w.x), rim=smoothstep(edge+.18,edge,x);
          c=mix(c,c*.16+vec3(.30,.05,.004)*rut.z*rim*rim*.5,rim*.9);
          if(x<edge){
            float t=rut.y/max(.02,-v.y), xb=w.x+v.x*t, zb=w.z+v.z*t, tw=(sign(v.x)*edge-w.x)/(abs(v.x)<1e-4?1e-4:v.x), te=(-${LONG.toFixed(1)}-w.z)/min(v.z,-1e-3), hit=min(t,min(tw,te)), deep=clamp(hit/t,0.,1.);
            vec3 p=w+v*hit; vec3 wall=mix(vec3(.012,.05,.20),vec3(.040,.026,.030),smoothstep(.10,.16,deep*rut.y+.05*n2(p.xz*6.)))*(1.-.6*deep);
            float q=fbm(vec2(p.x*2.6,p.z*1.1+time*.05)), crack=smoothstep(.10,.0,abs(q-.5)), pool=smoothstep(.50,.72,fbm(vec2(p.x*1.4+5.,p.z*.5-time*.03)));
            vec3 bottom=mix(vec3(.035,.022,.028),vec3(1.,.24,.02),crack*rut.z)+vec3(1.,.42,.06)*pool*rut.z*(.8+.2*sin(time*1.4+p.z));
            c=deep>.995?bottom:wall+vec3(.80,.16,.012)*deep*deep*deep*rut.z*.42;
          }
        }
        c=mix(c,${HAZE}*.85,smoothstep(26.,95.,far)*.5);
        gl_FragColor=vec4(c,1.); ${END}
      }`}));
  m.renderOrder=1; root.add(m);
  return uniforms;
}

/* ---------- tribunes ---------- */
// De binnenrand: rechts langs de baan, met een bocht achter de finish langs en links weer terug.
const EDGE=(()=>{
  const out=[]; for (let z=36; z>FAR+BEND; z-=2) out.push([SIDE,z,1,0]);
  for (let i=0; i<=14; i++) { const a=i/14*Math.PI/2; out.push([SIDE-BEND+Math.cos(a)*BEND,FAR+BEND-Math.sin(a)*BEND,Math.cos(a),-Math.sin(a)]); }
  for (let x=SIDE-BEND-2; x>WEST+BEND; x-=2) out.push([x,FAR,0,-1]);
  for (let i=0; i<=14; i++) { const a=i/14*Math.PI/2; out.push([WEST+BEND-Math.sin(a)*BEND,FAR+BEND-Math.cos(a)*BEND,-Math.sin(a),-Math.cos(a)]); }
  for (let z=FAR+BEND+2; z<36; z+=2) out.push([WEST,z,-1,0]);
  let s=0; return out.map((p,i)=>{ if (i) s+=Math.hypot(p[0]-out[i-1][0],p[1]-out[i-1][1]); return [...p,s]; });
})();
// Doorsnede: naar buiten, omhoog, soort (0 muur, 1 publiek, 2 lichtband, 3 dak).
const CUT=[[0,0,0],[0,.95,0],[.35,.95,0],[.35,1.0,1],[5.6,3.7,1],[5.6,3.7,2],[5.6,4.35,2],[5.9,4.35,1],[11.4,7.9,1],[11.4,7.9,0],[11.5,8.6,0]];
function stands(root) {
  const pos=[], info=[], idx=[], w=CUT.length;
  EDGE.forEach(([x,z,nx,nz,s],i)=>CUT.forEach(([r,y,k],j)=>{
    pos.push(x+nx*r,y,z+nz*r); info.push(s,r,k);
    if (i<EDGE.length-1&&j<w-1&&CUT[j+1][2]===k) { const a=i*w+j, b=a+w; idx.push(a,b,a+1,a+1,b,b+1); }
  }));
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('info',new THREE.Float32BufferAttribute(info,3)); g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{speckles:speckles()},vertexShader:'attribute vec3 info; varying vec3 q,w; void main(){ q=info; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`varying vec3 q,w; ${NOISE}
      void main(){
        float far=length(w-cameraPosition), row=q.y/.42, seat=q.x/.30; vec2 f=vec2(fwidth(seat),fwidth(row)); float near=clamp(1.6-max(f.x,f.y)*1.1,0.,1.); vec3 c;
        if(q.z<.5) c=vec3(.018,.028,.115)*(w.y<1.?1.25:.6)+vec3(.12,.17,.34)*smoothstep(.86,.93,w.y)*step(w.y,1.);
        else if(q.z<1.5){
          // Publiek: hoofden en schouders per stoel, rij na rij iets verschoven, met trappen ertussen.
          vec2 id=floor(vec2(seat+.5*mod(floor(row),2.),row)), u=fract(vec2(seat+.5*mod(floor(row),2.),row))-.5; float a=h2(id), b=h2(id+17.);
          float head=smoothstep(.27,.17,length((u-vec2(0.,.16))*vec2(1.,1.15))), body=smoothstep(.46,.36,abs(u.x))*smoothstep(.1,-.02,u.y);
          vec3 cloth=mix(mix(vec3(.05,.07,.22),vec3(.20,.24,.42),a),mix(vec3(.34,.10,.12),vec3(.40,.32,.18),b),step(.72,h2(id+5.))), skin=mix(vec3(.16,.09,.07),vec3(.36,.23,.18),b);
          vec3 crowd=mix(vec3(.012,.016,.06),cloth,body*.8); crowd=mix(crowd,skin,head)*step(.1,a);
          vec3 blur=vec3(.030,.034,.105)*(.72+.56*n2(q.xy*vec2(2.2,3.)));
          c=mix(blur,crowd*.55,near)*(1.05-.045*q.y);
          float stair=smoothstep(.55,.42,abs(mod(q.x,9.)-4.5)); c=mix(c,vec3(.040,.050,.135),stair*.85);
        }
        else { float band=.5+.5*sin(q.x*.35); c=mix(vec3(.03,.10,.55),vec3(.08,.26,.85),band)*(.65+.35*smoothstep(3.7,4.0,w.y)); }
        c=mix(c,${HAZE}*.75,smoothstep(20.,100.,far)*.45);
        gl_FragColor=vec4(c,1.); ${END}
      }`}));
  root.add(m);
  // Duizenden telefoonlampjes. Af en toe flitst er een camera.
  const at=[], kind=[], N=4200, total=EDGE.at(-1)[4];
  for (let i=0; i<N; i++) {
    const s=rnd(i*1.31+2)*total, k=EDGE.findIndex(e=>e[4]>=s)||1, a=EDGE[k-1], b=EDGE[k], u=(s-a[4])/(b[4]-a[4]||1), upper=rnd(i*2.7+5)>.46, row=rnd(i*3.9+8), r=upper?5.95+row*5.3:.45+row*5, y=upper?4.4+row*3.42:1.05+row*2.57;
    const x=a[0]+(b[0]-a[0])*u, z=a[1]+(b[1]-a[1])*u, nx=a[2]+(b[2]-a[2])*u, nz=a[3]+(b[3]-a[3])*u;
    at.push(x+nx*r,y+.34,z+nz*r); kind.push(rnd(i*5.3+1),rnd(i*7.7+3));
  }
  const p=new THREE.BufferGeometry(); p.setAttribute('position',new THREE.Float32BufferAttribute(at,3)); p.setAttribute('kind',new THREE.Float32BufferAttribute(kind,2));
  const uniforms={time:{value:0},px:{value:900},cheer:{value:0}};
  const dots=new THREE.Points(p,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms,
    vertexShader:`attribute vec2 kind; uniform float time,px,cheer; varying vec3 c; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p;
      float beat=.62+.38*sin(time*(.6+kind.x*1.7)+kind.y*50.), flash=smoothstep(.9982-.003*cheer,1.,sin(time*(.35+kind.y*.5)+kind.x*400.));
      gl_PointSize=px*(.0030+.0028*kind.x*kind.x+.007*flash)*(1.+18./-p.z); c=mix(vec3(1.,.72,.42),vec3(.72,.84,1.),step(.62,kind.y))*(.34+.80*kind.x*kind.x)*beat+vec3(1.4)*flash; }`,
    fragmentShader:`varying vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c*(smoothstep(.5,.1,d)+.28*pow(max(0.,1.-d),2.)),1.);
      #include <colorspace_fragment>
      }`}));
  const size=new THREE.Vector2(), port=new THREE.Vector4(); dots.onBeforeRender=r=>{ r.getCurrentViewport(port); uniforms.px.value=port.w||r.getDrawingBufferSize(size).y; };
  dots.frustumCulled=false; dots.renderOrder=2; root.add(dots);
  return uniforms;
}

/* ---------- lichtmasten ---------- */
let flare;
function flareTexture() {
  if (flare) return flare;
  const n=128, data=new Uint16Array(n*n*4), half=THREE.DataUtils.toHalfFloat, one=half(1);
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) { const r=Math.hypot(x-63.5,y-63.5)/64, k=Math.max(0,1-r), v=half(.55*Math.exp(-r*r*120)+.40*Math.exp(-r*8.5)*k*k+.035*k*k*k); data.set([v,v,v,one],(y*n+x)*4); }
  flare=new THREE.DataTexture(data,n,n,THREE.RGBAFormat,THREE.HalfFloatType); flare.magFilter=flare.minFilter=THREE.LinearFilter; flare.needsUpdate=true;
  return flare;
}
function masts(root) {
  const L=[], steel='#39436b', bar=(a,b,w)=>{ const p=new THREE.Vector3(...a), d=new THREE.Vector3(...b).sub(p), g=new THREE.CylinderGeometry(w,w,d.length(),6); L.push([g.applyMatrix4(new THREE.Matrix4().compose(p.addScaledVector(d,.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()),new THREE.Vector3(1,1,1))),steel]); };
  for (const [x,z,h] of MASTS) {
    const half=y=>.62-.36*y/h; let up=0;
    while (up<h-1.4) { const to=Math.min(h-1.2,up+1.5), a=half(up), b=half(to); for (const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { bar([x+i*a,up,z+j*a],[x+i*b,to,z+j*b],.06); const [k,l]=[-j,i]; bar([x+i*a,up,z+j*a],[x+k*b,to,z+l*b],.035); } up=to; }
    // Paneel met vier rijen lampen, iets voorover gekanteld en naar het veld gedraaid.
    const turn=Math.atan2(-6-x,-10-z), M=new THREE.Matrix4().makeTranslation(x,h,z).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeRotationX(.24)), put=(g,c)=>L.push([g.applyMatrix4(M),c]);
    put(new THREE.BoxGeometry(3.5,2.5,.12).translate(0,0,-.16),'#1a2147');
    for (let r=0; r<4; r++) for (let c=0; c<6; c++) { put(new THREE.CylinderGeometry(.25,.18,.2,12).rotateX(Math.PI/2).translate((c-2.5)*.57,(r-1.5)*.6,0),'#59648f'); put(new THREE.CircleGeometry(.225,14).translate((c-2.5)*.57,(r-1.5)*.6,.105),[5,5.4,6]); }
  }
  const m=new THREE.Mesh(join(L),matte({roughness:.6})); root.add(m);
  const glows=MASTS.map(([x,z,h])=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:flareTexture(),color:'#a9c6ff',transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,opacity:.95})); s.position.set(x,h,z+.6); s.scale.setScalar(21); s.renderOrder=3; root.add(s); return s; });
  return glows;
}

// Finishpoort: slank vakwerk over de hele baan, met een verlicht bord.
function gate(root) {
  const L=[], z=-LONG-.55, steel='#aab4d0', box=(w,h,d,x,y,q,c)=>L.push([new THREE.BoxGeometry(w,h,d).translate(x,y,q),c]);
  for (const x of [LEFT-.75,RIGHT+.75]) { for (const s of [-.2,.2]) for (const t of [-.2,.2]) box(.08,4.5,.08,x+s,2.25,z+t,steel); for (let y=.3; y<4.4; y+=.55) { box(.42,.05,.05,x,y,z+.2,steel); box(.05,.05,.42,x+.2,y,z,steel); } box(.95,.16,.95,x,.08,z,'#2a3158'); }
  const from=LEFT-.95, wide=RIGHT-LEFT+1.9, mid=from+wide/2; for (const y of [3.72,4.88]) for (const s of [-.2,.2]) box(wide,.08,.08,mid,y,z+s,steel);
  box(wide-.3,1.0,.12,mid,4.3,z+.1,'#131b4a');
  root.add(new THREE.Mesh(join(L),matte({roughness:.5})));
  const c=document.createElement('canvas'); c.width=1024; c.height=96; const x=c.getContext('2d'); x.fillStyle='#fff'; x.textAlign='center'; x.textBaseline='middle'; x.font='900 84px Archivo, "Arial Black", Arial, sans-serif'; x.letterSpacing='26px'; x.fillText('FINISH',525,52);
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
  const board=new THREE.Mesh(new THREE.PlaneGeometry(wide-.5,(wide-.5)*96/1024),new THREE.MeshBasicMaterial({map,transparent:true,color:'#fff3d6',toneMapped:false})); board.scale.y=.62; board.position.set(mid,4.3,z+.17); board.renderOrder=1; root.add(board);
}

export function stadium(root) {
  const air=sky(root), floor=ground(root), crowd=stands(root), lamps=masts(root); gate(root);
  const cones=beams(root,MASTS.map(([x,z,h],i)=>({at:[x,h,z+.4],to:[[1,5,-20],[-9,5,-22],[-14,5,-18],[2,6,-24]][i],long:[33,33,33,24][i],wide:5.5,dim:[.6,.6,.6,.28][i]})));
  const fog=mist(root,[[-14,1.2,-52,9],[2,1.0,-54,8],[10,1.3,-50,7],[-28,1.4,-48,10],[-6,2.2,-60,11]].map(([x,y,z,s])=>({from:[x,y,z],go:[0,0,0],size:[s,s],pace:0,soft:.20})),{color:'#8fa4ea',shade:'#3b4aa8',rise:0});
  return { floor,crowd,step(t,cheer=0) { air.time.value=floor.time.value=crowd.time.value=fog.uniforms.time.value=t; crowd.cheer.value=cheer; cones.aim(t); lamps.forEach((s,i)=>s.material.opacity=.92+.03*Math.sin(t*.7+i)); } };
}
