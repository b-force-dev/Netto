// Een haven op een mistige ochtend rond 1885: lucht, een stenen kade, stil water, een driemaster met stoompijp, een houten kraan en de stad aan de overkant.
// Alles in meters. De kade ligt op y=0 en loopt langs x, van z=EDGE tot de voorrand (front); daarbuiten staat het water op y=WATER.
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { join, noise } from '../clay.js';
import { bake, shine, loft } from '../craft.js';
import { tau } from './kit.js';
import { SPECK, speckles } from './speckle.js';

export const EDGE=-11, WATER=-2.4;
export const SUN=V(-.74,.40,.54).normalize();
export const GLSL=`float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
  // De kleur van de nevel hangt af van de kant waar je naar kijkt: goud naar de zon toe, koel en roze ervan af.
  vec3 hazeOf(vec3 d){ float s=pow(max(dot(normalize(d.xz+1e-5),vec2(-.93,-.37))*.5+.5,0.),2.6); return mix(hex(176.,168.,196.),hex(255.,214.,158.),s); }`;
// Korrel voor hout, stenen, golven en wolken. Vraagt de uniform speckles.
export const NOISE=SPECK+`  float fbm(vec2 p){ return speck(p)*.53+speck(p*2.1+7.)*.28+speck(p*4.3+3.)*.19; }`;

/* ---------- lucht ---------- */
export function sky(parent) {
  const uniforms={ time:{ value:0 },speckles:speckles() };
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),new THREE.ShaderMaterial({ side:THREE.BackSide,depthWrite:false,uniforms,
    vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 dir; uniform float time; ${GLSL} ${NOISE}
      void main(){ vec3 d=normalize(dir); float h=max(d.y,0.), s=pow(max(dot(normalize(d.xz+1e-5),vec2(-.93,-.37))*.5+.5,0.),2.6);
        vec3 c=hazeOf(d), mid=mix(hex(118.,140.,190.),hex(226.,178.,160.),s), high=mix(hex(52.,98.,166.),hex(96.,124.,178.),s);
        c=mix(c,mid,smoothstep(.03,.17,h)); c=mix(c,high,smoothstep(.12,.36,h)); c=mix(c,hex(20.,72.,142.),smoothstep(.28,.72,h));
        vec2 q=vec2(atan(d.x,-d.z)*2.4,h*13.+d.x*.8); float k=smoothstep(.48,.8,fbm(q+vec2(time*.003,2.)))*smoothstep(.04,.13,h)*smoothstep(.62,.22,h);
        c=mix(c,mix(hex(206.,190.,214.),hex(255.,222.,178.),s),k*.55);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(h2(gl_FragCoord.xy*.013)-.5)/255.; }` }));
  m.frustumCulled=false; m.renderOrder=3; parent.add(m); return uniforms; // het laatst: alleen de lucht die je ziet kost rekenwerk
}

/* ---------- spiegeling ----------
   Eén beeld van onder de kade gezien, voor de natte keien én het water. Alleen opnieuw getekend als er iets verandert.
   Het beeld is net zo gecodeerd als het scherm, zodat elk materiaal maar één shader nodig heeft; seenIn zet een kleur terug. */
const seenIn='vec3 seenIn(vec3 c){ c=min(c,1.353); return c*(c*(c*.305306+.682171)+.012523); }';
export function mirror(all) {
  const target=new THREE.WebGLRenderTarget(512,512,{ type:THREE.HalfFloatType,samples:0 }), eye=new THREE.PerspectiveCamera(), size=new THREE.Vector2(), flip=new THREE.Matrix4().makeScale(1,-1,1);
  target.texture.generateMipmaps=false; target.texture.colorSpace=THREE.SRGBColorSpace; target.isXRRenderTarget=true; eye.matrixAutoUpdate=eye.matrixWorldAutoUpdate=false;
  const uniforms={ glass:{ value:target.texture },place:{ value:new THREE.Matrix4() },seen:{ value:0 } }, api={ uniforms,target,hide:[],busy:false,
    draw(r,scene,cam) {
      r.getDrawingBufferSize(size); const f=Math.min(1,560/Math.max(size.x,size.y)); target.setSize(Math.round(size.x*f),Math.round(size.y*f));
      eye.matrixWorld.copy(flip).multiply(cam.matrixWorld).multiply(flip); eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
      eye.projectionMatrix.copy(cam.projectionMatrix).elements[9]*=-1; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      uniforms.place.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      const old=r.getRenderTarget(), away=api.hide.filter(m=>m.visible); for (const m of away) m.visible=false;
      api.busy=true; r.setRenderTarget(target); r.clear(); r.render(scene,eye); r.setRenderTarget(old); api.busy=false; for (const m of away) m.visible=true;
    } };
  return api;
}

/* ---------- kade ---------- */
const VARY='varying vec3 vAt; varying vec4 vGlass;';
export function quay(all,glass) {
  const front={ value:20 };
  const mat=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.62 });
  mat.onBeforeCompile=s=>{ Object.assign(s.uniforms,glass.uniforms,{ speckles:speckles(),front });
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\n${VARY} uniform mat4 place;`).replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position; vGlass=place*modelMatrix*vec4(position,1.);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\n${VARY} uniform sampler2D glass; uniform float seen, front; ${GLSL} ${NOISE} ${seenIn}
      // Grote stenen platen in halfsteensverband. xyz = helling en hoogte, w = nummer van de steen.
      vec4 cobble(vec2 p){ p+=.06*(vec2(speck(p*.5),speck(p*.5+9.))-.5); vec2 g=p/vec2(2.3,1.35); float row=floor(g.y); g.x+=h2(vec2(row,3.))*.5+mod(row,2.)*.5; vec2 id=floor(g), f=fract(g)-.5; vec2 e=pow(abs(f)*2.,vec2(22.,13.)); float high=1.-smoothstep(.22,.75,e.x+e.y); return vec4(-sign(f)*e*high*vec2(.7,1.),high,h2(id+.5)); }
      vec4 kei; float wet, fine;`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        { vec2 p=vAt.xz; if (p.y>front) discard; float px=length(fwidth(p)); fine=clamp(1.35-px*.75,0.,1.); kei=cobble(p); float back=p.y; p.y=min(p.y,front+${EDGE.toFixed(1)}-p.y);
          float band=step(p.y,${(EDGE+1.3).toFixed(2)}), slab=smoothstep(.03,.05,abs(fract(p.x/2.4)-.5)*2.4<1.17?.1:0.); kei=mix(kei,vec4(0.,0.,slab*smoothstep(${(EDGE+1.3).toFixed(2)},${(EDGE+1.26).toFixed(2)},p.y),h2(vec2(floor(p.x/2.4),7.))),band);
          p.y=back; vec3 a=mix(hex(150.,134.,118.),hex(196.,178.,154.),kei.w); a=mix(a,hex(206.,192.,172.),band*.8); a*=.80+.22*speck(p*vec2(3.,4.))+.18*speck(p*.9+4.);
          vec3 far=hex(168.,152.,134.); vec3 c=mix(hex(70.,58.,56.),a,kei.z); c=mix(far,c,max(fine,band*.6)); c*=.80+.34*speck(p*.06+2.);
          // Twee rails voor de kraan, langs de voorrand.
          float rail=min(abs(front-p.y-2.6),abs(front-p.y-4.1)); c=mix(c,hex(58.,50.,54.),smoothstep(.17+px,.12,rail)*.85); c+=hex(255.,226.,190.)*.30*smoothstep(.05+px*.5,.02,rail)*fine;
          wet=smoothstep(.60,.66,fbm(p*.085+vec2(3.,8.))+.05*speck(p*.8))*.8; wet*=(1.-band)*clamp(1.5-px*1.2,0.,1.);
          c*=mix(1.,.62,wet); diffuseColor.rgb=c; }`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.86,.32,wet);')
      .replace('#include <normal_fragment_maps>','normal=normalize(normal+(viewMatrix*vec4(kei.x,0.,kei.y,0.)).xyz*.5*fine*(1.-.8*wet));')
      .replace('#include <opaque_fragment>',`
        { vec3 v=normalize(cameraPosition-vAt*.1); float edge=pow(1.-clamp(v.y,0.,1.),4.); vec2 uv=vGlass.xy/vGlass.w+kei.xy*vec2(.004,.012)*fine*(1.-.7*wet)+(vec2(speck(vAt.xz*2.1),speck(vAt.xz*1.7+5.))-.5)*vec2(.004,.010)*(1.-wet);
          vec3 q=vec3(0.); float sum=0., wide=mix(.011,.0018,wet); for (int i=-3; i<=3; i++) { float f=float(i), a=1.-abs(f)*.22; q+=seenIn(texture2D(glass,clamp(uv+vec2(0.,f*wide),.002,.998)).rgb)*a; sum+=a; } q/=sum;
          outgoingLight=mix(outgoingLight,q,seen*mix(.10*edge,.24+.50*edge,wet)); }
        #include <opaque_fragment>`)
      .replace('#include <fog_fragment>',`#ifdef USE_FOG
        gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(hazeOf(vAt*.1-cameraPosition),1.)).rgb,smoothstep(fogNear,fogFar,vFogDepth)*.96);
        #endif`); };
  mat.customProgramCacheKey=()=>'kade';
  const g=new THREE.PlaneGeometry(6000,6000).rotateX(-Math.PI/2).translate(0,0,3000+EDGE), m=new THREE.Mesh(g,mat); m.receiveShadow=true; m.renderOrder=1; all.add(m);
  // De muur onder de rand, met natte stenen en houten stootpalen.
  const list=[[new THREE.BoxGeometry(900,.42,.5).translate(-250,-.215,EDGE-.02),'#a99c96'],[new THREE.BoxGeometry(900,3,.4).translate(-250,-1.9,EDGE+.02),'#5b5562']];
  for (let i=0; i<60; i++) list.push([new THREE.CylinderGeometry(.24,.26,3.1,8).translate(-190+i*4.6,-1.75,EDGE-.42),i%3?'#4b3a30':'#5a4637']);
  // Bolders.
  for (const x of [-52,-37,-22,-7,8,23]) list.push([new THREE.LatheGeometry([[.34,0],[.30,.12],[.25,.5],[.27,.66],[.42,.78],[.42,.92],[.3,1.02],[0,1.05]].map(p=>new THREE.Vector2(...p)),18).translate(x,0,EDGE+.75),'#2f3240',{ gloss:.55 }]);
  return { floor:m,wall:join(list),front };
}

/* ---------- water ---------- */
export function water(all,glass) {
  const uniforms={ ...glass.uniforms,speckles:speckles(),time:{ value:0 },far:{ value:new THREE.Vector2(6,60) } };
  const m=new THREE.Mesh(new THREE.PlaneGeometry(6000,3600).rotateX(-Math.PI/2).translate(0,WATER,EDGE-800),new THREE.ShaderMaterial({ uniforms,
    vertexShader:`${VARY} uniform mat4 place; varying float deep; void main(){ vAt=position; vec4 w=modelMatrix*vec4(position,1.); vGlass=place*w; vec4 e=viewMatrix*w; deep=-e.z; gl_Position=projectionMatrix*e; }`,
    fragmentShader:`${VARY} uniform sampler2D glass; uniform float time, seen; uniform vec2 far; varying float deep; ${GLSL} ${NOISE} ${seenIn}
      void main(){ vec3 v=cameraPosition-vAt*.1; float k=1./(1.+length(v)*.05), edge=pow(1.-clamp(normalize(v).y,0.,1.),3.); vec2 p=vAt.xz*vec2(.32,.75);
        vec2 r=vec2(fbm(p+vec2(time*.10,time*.14)),fbm(p*1.7+vec2(9.-time*.12,time*.08)))-.5; vec2 uv=vGlass.xy/vGlass.w+r*vec2(.022,.055)*k;
        vec3 c=vec3(0.); float sum=0.; for (int i=-2; i<=2; i++) { float f=float(i), a=1.-abs(f)*.3; c+=seenIn(texture2D(glass,clamp(uv+vec2(0.,f*.008*(.4+k)),.002,.998)).rgb)*a; sum+=a; } c=mix(hazeOf(-v)*.8,c/sum,seen);
        c=mix(hex(22.,58.,78.),c,.36+.56*edge)+hex(255.,226.,180.)*.12*smoothstep(.56,.8,r.x+.5)*k;
        c=mix(c,hazeOf(-v),smoothstep(far.x,far.y,deep)*.94);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled=false; m.renderOrder=2; all.add(m); return { mesh:m,uniforms };
}

/* ---------- de stad aan de overkant, als platte lagen in de nevel ---------- */
export function town(all) {
  const layer=(z,seed,low,high,top,foot)=>{
    const pos=[], tone=[], idx=[], a=new THREE.Color(top), b=new THREE.Color(foot); let x=-1500;
    const put=(X,h)=>{ const n=pos.length/3; pos.push(X,WATER-2,z,X,h,z); const k=clamp(h/high); for (const c of [b,b.clone().lerp(a,.25+.75*k)]) tone.push(c.r,c.g,c.b); if (n) idx.push(n-2,n,n-1,n-1,n,n+1); };
    for (let i=0; x<500; i++) { const r=q=>rnd(seed+i*3.1+q), hill=low*(.6+.9*noise(x*.006+seed,1,3)), w=7+11*r(1), h=hill+high*.15*(.5+r(2)), roof=2.5+3.5*r(3);
      if (r(4)>.95) { const t=h+high*(.30+.22*r(5)), e=h+(t-h)*.5; put(x,h); put(x,e); put(x+w*.08,e+1); put(x+w*.32,t); put(x+w*.56,e+1); put(x+w*.64,e); put(x+w*.64,h); }
      else if (r(4)>.84) { put(x,h); put(x+w*.4,h); put(x+w*.42,h+high*.22); put(x+w*.54,h+high*.22); put(x+w*.55,h); }
      else if (r(6)>.5) { put(x,h); put(x+w*.5,h+roof); put(x+w,h); } else { put(x,h); put(x+w*.12,h+roof*.8); put(x+w*.88,h+roof*.8); put(x+w,h); }
      x+=w; }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tone,3)); g.setIndex(idx); return g;
  };
  const skin=new THREE.ShaderMaterial({ side:THREE.DoubleSide,vertexColors:true,uniforms:{ thin:{ value:0 } },
    vertexShader:'varying vec3 c, w; varying float up; void main(){ c=color; w=position; up=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec3 c, w; varying float up; ${GLSL} void main(){ vec3 q=mix(hazeOf(w*.1-cameraPosition),c,smoothstep(-6.,40.,up)*.62+.06); gl_FragColor=vec4(q,1.);
      #include <colorspace_fragment>
    }` });
  const group=new THREE.Group(); for (const [z,s,l,h,a,b] of [[-420,40,16,66,'#a9b0d2','#d3c3cc'],[-300,7,7,48,'#7f8cba','#c2b4c4']]) { const m=new THREE.Mesh(layer(z,s,l,h,a,b),skin); m.frustumCulled=false; group.add(m); }
  all.add(group); return group;
}

/* ---------- driemaster met stoompijp ----------
   Zo'n 64 meter lang, boeg naar +x, waterlijn op y=0. */
const bar=(a,b,r,color,extra,sides=6,top=r)=>{ const p=V(...a), d=V(...b).sub(p), l=d.length(); return [new THREE.CylinderGeometry(top,r,l,sides).applyMatrix4(new THREE.Matrix4().compose(p.addScaledVector(d,.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1))),color,extra]; };
const beamAt=u=>u<.12?2.2+2.3*Math.sin(u/.12*Math.PI/2):u<.62?4.5:4.5*Math.sqrt(Math.max(0,1-((u-.62)/.38)**2.1)), sheer=u=>3.1+1.5*(u-.45)**2*4*(u>.45?1:.62);
export function steamer() {
  const L=[], N=56, LEN=58, rows=[[-1.4],[-.5],[.10],[.14],[1.2],[2.1],[1.26,1],[1.22,1],[1.10,1],[1.06,1],[.16,1],[.12,1],[0,1]], col=new THREE.Color(), X=(u,y)=>-LEN/2+LEN*u+(u>.7?((u-.7)/.3)**2*(y*.75):0)-(u<.12?(1-u/.12)*Math.max(0,y)*.7:0);
  const rail=.95, ring=u=>{ const top=sheer(u)+rail, b=beamAt(u), side=s=>rows.map(([y,down])=>{ if (down) y=top-y; const f=clamp((y+2.6)/(top+2.6)); return [X(u,y),y,s*b*(.55+.45*Math.sqrt(f))]; }); return [...side(1),...side(-1).reverse()]; };
  const hull=loft(Array.from({ length:N },(_,i)=>ring(Math.min(.9995,i/(N-1)))),{ caps:false });
  // Kleur per rij: rode onderkant, zwarte romp, witte verschansing met twee gouden biezen.
  { const ROW=['#8e3b2c','#8e3b2c','#8e3b2c','#262b40','#262b40','#262b40','#262b40','#c99b52','#c99b52','#efe7d4','#efe7d4','#c99b52','#c99b52'], n=rows.length*2, c=new Float32Array(hull.attributes.position.count*3); for (let i=0; i<c.length/3; i++) { const j=i%n; col.set(ROW[j<rows.length?j:n-1-j]).toArray(c,i*3); } hull.setAttribute('color',new THREE.BufferAttribute(c,3)); }
  L.push([hull,null,{ gloss:.45 }]);
  // Dek binnen de verschansing.
  const deck=[], di=[]; for (let i=0; i<N; i++) { const u=Math.min(.995,i/(N-1)), y=sheer(u), b=beamAt(u)*.97; deck.push(X(u,y),y,b,X(u,y),y,-b); if (i) { const n=i*2; di.push(n-2,n,n-1,n-1,n,n+1); } }
  const dg=new THREE.BufferGeometry(); dg.setAttribute('position',new THREE.Float32BufferAttribute(deck,3)); dg.setIndex(di); dg.computeVertexNormals(); L.push([dg,'#b39a7e']);
  for (let i=0; i<17; i++) { const u=.17+i*.040, b=beamAt(u); for (const s of [1,-1]) L.push([new THREE.CylinderGeometry(.17,.17,.12,12).rotateX(Math.PI/2).translate(X(u,1.75),1.75,s*b*.955),'#d9b36a',{ gloss:.6 }],[new THREE.CylinderGeometry(.12,.12,.14,12).rotateX(Math.PI/2).translate(X(u,1.75),1.75,s*b*.955),'#0d1326',{ gloss:.9 }]); }
  L.push([bake((g,{ box,disc,lathe,rod,ball })=>{
    // Dekhuizen, schoorsteen en luchtkokers.
    const house=(x,w,d,h,y=3.05)=>{ box(g,'#efe6d3',x,y+h/2,0,w,h,d,.06); box(g,'#6d4a30',x,y+h+.07,0,w+.5,.14,d+.5,.05); const n=Math.floor(w/1.3); for (let i=0; i<n; i++) for (const s of [-1,1]) shine(box(g,'#2b3a55',x-w/2+(i+.5)*w/n,y+h*.58,s*(d/2+.02),.55,.62,.06,.02),.9); };
    house(-4.5,9,4.4,2.3); house(-19.5,6.5,4.6,2.1,3.5); house(14.5,4.6,3.6,1.9,3.2);
    const pipe=disc(g,'#c9773a',-2.6,8.0,0,.98,6.6,.94,28); pipe.rotation.z=.05; for (const [y,h] of [[11.0,1.5],[9.9,.16]]) disc(g,'#20222e',-2.6-.05*(y-8),y,0,1.02,h,1.0,28).rotation.z=.05; rod(g,'#8b8f9c',[-3.75,5.4,0],[-4.05,11.4,0],.09);
    for (const [x,z] of [[-6.8,1.3],[-6.8,-1.3],[1.6,1.5],[1.6,-1.5]]) { disc(g,'#efe6d3',x,5.6+.2,z,.22,2.2,.22,12); const c=ball(g,'#efe6d3',x+.12,6.95,z,.42,.40,.42); disc(g,'#b4432f',x+.44,6.98,z,.34,.05,.34,14).rotation.z=-Math.PI/2; }
    // Stuurwiel, lieren en boten in hun davits.
    for (const s of [-1,1]) for (const x of [-9.5,3.2]) { const b=ball(g,'#f4ecdc',x,5.55,s*3.6,2.2,.55,.72); box(g,'#8b5a36',x,5.98,s*3.6,3.8,.08,1.2,.03); for (const q of [-1.7,1.7]) { rod(g,'#e8dfcc',[x+q,3.1,s*4.2],[x+q,6.6,s*4.2],.07); rod(g,'#e8dfcc',[x+q,6.6,s*4.2],[x+q,6.9,s*3.6],.07); } }
    for (const x of [9.6,20.5]) { box(g,'#6d4a30',x,3.55,0,2.4,.7,2.4,.05); box(g,'#8b6844',x,3.95,0,2.6,.12,2.6,.03); }
  }),null]);
  // Masten met raas en opgedoekte zeilen, en het want aan beide kanten.
  const WOOD='#a9764a', SAIL='#efe5d0', LINE='#3a3440';
  const mast=(x,high,yards,rake)=>{ const at=y=>x-rake*y, foot=3; L.push(bar([at(foot),foot-.6,0],[at(high*.55),high*.55,0],.42,WOOD,undefined,12,.32),bar([at(high*.5),high*.5,.0],[at(high),high,0],.27,'#c08a58',undefined,10,.1)); L.push([new THREE.BoxGeometry(1.7,.14,2.6).translate(at(high*.53),high*.53,0),'#6d4a30']);
    for (const [y,w,fat] of yards) { L.push(bar([at(y)+.45,y,-w/2],[at(y)+.45,y,0],.09,'#6d4a30',undefined,7,.2),bar([at(y)+.45,y,w/2],[at(y)+.45,y,0],.09,'#6d4a30',undefined,7,.2));
      // Een opgerold zeil: dik in het midden, met touwtjes eromheen.
      const n=20, R=Array.from({ length:n+1 },(_,i)=>{ const q=i/n*2-1, r=fat*(.45+.55*(1-Math.abs(q)**1.7))*(1+.10*Math.sin(i*2.6)); return Array.from({ length:9 },(_,j)=>{ const a=j/9*tau; return [at(y)+.55+Math.cos(a)*r,y+.26+Math.sin(a)*r*.9-.12*fat*(1-q*q),q*w*.44]; }); }); L.push([loft(R),SAIL]);
      for (let i=1; i<8; i++) { const q=i/8*2-1, r=fat*(.45+.55*(1-Math.abs(q)**1.7))*1.1; L.push([new THREE.TorusGeometry(r,.035,4,12).translate(at(y)+.55,y+.26-.12*fat*(1-q*q),q*w*.44),'#8d7a5e']); }
      L.push(bar([at(y),y+3.1,0],[at(y)+.45,y+.05,w*.46],.03,LINE,undefined,3),bar([at(y),y+3.1,0],[at(y)+.45,y+.05,-w*.46],.03,LINE,undefined,3)); }
    for (const s of [-1,1]) { const u=clamp((x+LEN/2)/LEN), b=beamAt(u), P=q=>[x-1.7+q*.62-.4,sheer(u)+.9,s*(b*.98)], T=[at(high*.53),high*.53,s*.5]; const rope=[]; for (let q=0; q<6; q++) { const p=P(q); L.push(bar(p,T,.045,LINE,undefined,3)); rope.push([p,T]); }
      for (let i=1; i<15; i++) { const k=i/16, m=(p,t)=>p.map((v,e)=>v+(t[e]-v)*k); L.push(bar(m(...rope[0]),m(...rope[5]),.024,LINE,undefined,3)); } L.push(bar([at(high*.53),high*.53,s*1.3],[at(high*.86),high*.86,0],.035,LINE,undefined,3)); }
  };
  mast(15.5,29,[[10.6,15,.56],[15.4,12.6,.48],[20.2,9.6,.38],[24.4,6.6,.28]],.035); mast(-10.5,31,[[11.4,15.4,.56],[16.4,13,.48],[21.4,10,.38],[25.9,6.8,.28]],.05); mast(-22.5,24,[],.07);
  // Bezaan met gaffel, boegspriet en stagen.
  L.push(bar([-23.2,6.4,0],[-32.5,7.4,0],.17,WOOD,undefined,8,.1),bar([-23.8,15.4,0],[-30.6,20.4,0],.14,WOOD,undefined,8,.08),bar([27.4,4.6,0],[39.5,8.6,0],.30,WOOD,undefined,10,.12));
  { const R=Array.from({ length:15 },(_,i)=>{ const q=i/14, r=.34*(1-.4*q)*(1+.1*Math.sin(i*2.3)); return Array.from({ length:8 },(_,j)=>{ const a=j/8*tau; return [-23.7-8.2*q,6.95+.9*q+Math.sin(a)*r,Math.cos(a)*r]; }); }); L.push([loft(R),SAIL]); }
  for (const [a,b] of [[[14.5,28.4,0],[39.2,8.5,0]],[[14.7,24,0],[35.5,7.3,0]],[[15,15.4,0],[31,5.9,0]],[[-12.1,30.4,0],[15,15.5,0]],[[-11.3,16.4,0],[14.6,4.5,0]],[[-24.2,23.6,0],[-11.4,16.6,0]],[[-24.2,23.4,0],[-31.6,4.7,0]]]) L.push(bar(a,b,.032,LINE,undefined,3));
  // De naam draagt het schip niet; achterop wappert de Franse vlag.
  L.push(bar([-32.2,4.6,0],[-34.6,9.6,0],.07,WOOD,undefined,6));
  return join(L);
}
// Vlag van drie banen; de golf komt in de shader van de scène.
export function flag() {
  const g=new THREE.PlaneGeometry(4.2,2.7,30,10).translate(-2.1,0,0), n=g.toNonIndexed(), P=n.attributes.position, c=[], k=new THREE.Color(); for (let i=0; i<P.count; i+=3) { const x=(P.getX(i)+P.getX(i+1)+P.getX(i+2))/3; k.set(x>-1.4?'#24459a':x>-2.8?'#f3efe6':'#c8322f'); for (let j=0; j<3; j++) c.push(k.r,k.g,k.b); }
  n.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return n;
}

/* ---------- houten havenkraan ----------
   Een zware stijl met schoor en gieklat, windwerk onderin. De top van de giek hangt REACH meter voor de stijl, op TOP hoog. */
export const REACH=9.2, TOP=15.6;
export const crane=()=>bake((g,{ box,rod,disc,ring,group,ball })=>{
  const beam=(a,b,w,c='#8b5f3a',d=w)=>{ const A=V(...a), B=V(...b), v=B.clone().sub(A), m=box(g,c,0,0,0,w,v.length(),d,.03); m.position.copy(A).addScaledVector(v,.5); m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize()); return m; };
  // Voet van balken op de keien.
  for (const s of [-1,1]) { box(g,'#6b4a31',s*1.7,.22,0,.44,.44,5.2,.04); box(g,'#7a5638',0,.62,s*1.9,4.6,.40,.44,.04); beam([s*1.7,.5,1.9],[0,5.6,.2],.30); beam([s*1.7,.5,-1.9],[0,5.6,-.2],.30); }
  box(g,'#94683f',0,.92,0,4.0,.14,4.2,.03);
  beam([0,.4,0],[0,11.4,0],.72,'#96683f'); box(g,'#3a3d49',0,5.7,0,.95,.36,.95,.05); box(g,'#3a3d49',0,11.2,0,.86,.3,.86,.05); box(g,'#7a5638',0,11.55,0,1.1,.16,1.1,.04);
  for (const z of [-.32,.32]) { beam([.2,5.0,z],[REACH,TOP,z*.7],.34,'#a0713f'); beam([0,10.8,z],[REACH-.2,TOP-.1,z*.6],.13,'#7a5638'); }
  for (let i=1; i<7; i++) { const k=i/7; box(g,'#7a5638',.2+(REACH-.2)*k,5+(TOP-5)*k,0,.16,.16,.72,.02); }
  beam([-3.4,1.1,0],[-.2,11.0,0],.24,'#7a5638');
  const wheel=(x,y,z,r)=>{ const w=group(g,x,y,z); ring(w,'#33353f',0,0,0,r,.09); ring(w,'#33353f',0,0,.12,r*.98,.05); disc(w,'#33353f',0,0,0,.2,.5,.2,14).rotation.x=Math.PI/2; for (let i=0; i<6; i++) { const a=i*tau/6; rod(w,'#454854',[0,0,0],[Math.cos(a)*r,Math.sin(a)*r,0],.055); } };
  wheel(.1,2.5,.62,1.25); const drum=disc(g,'#c9a877',.1,2.5,-.1,.42,1.1,.42,18); drum.rotation.x=Math.PI/2; rod(g,'#8b8f9c',[.1,2.5,.6],[.1,2.5,1.15],.07); rod(g,'#c9a877',[1.35,2.5,.75],[1.35,2.5,1.35],.07);
  const sheave=disc(g,'#33353f',REACH,TOP+.05,0,.46,.26,.46,20); sheave.rotation.x=Math.PI/2; rod(g,'#d6bd8c',[.35,2.8,0],[.55,5.6,0],.045); rod(g,'#d6bd8c',[.55,5.6,0],[REACH-.1,TOP+.5,0],.045);
});

// Laat een materiaal oplossen in dezelfde nevel als de lucht erachter.
export function misty(m, key='') {
  const base=m.onBeforeCompile, old=m.customProgramCacheKey?.()||'';
  m.onBeforeCompile=(s,r)=>{ base?.(s,r);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFar;').replace('#include <project_vertex>',`#include <project_vertex>
      { vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vFar=(modelMatrix*q).xyz; }`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vFar; ${s.fragmentShader.includes('float h2(')?'':GLSL}`).replace('#include <fog_fragment>',`#ifdef USE_FOG
      gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(hazeOf(vFar-cameraPosition),1.)).rgb,smoothstep(fogNear,fogFar,vFogDepth)*.96);
      #endif`); };
  m.customProgramCacheKey=()=>'nevel'+key+old; return m;
}
