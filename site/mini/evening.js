/* Laat middaglicht voor een straat op ware grootte (1 = 1 meter): lucht, zon met echte schaduw, nevel en één materiaal voor alles.
   Elk punt draagt in aGloss een soort: 0..1 glans, -1 baksteen, 2 bovenraam, 3 winkelruit, 4 steen of beton, 5 blad, 10 linnen, 11 vilt, 12 vacht, 20 autolak, 21 kapperspaal. */
import * as THREE from 'three';

export const SUN=new THREE.Vector3(-.56,.47,.7).normalize();
const hex=c=>`vec3(${new THREE.Color(c).toArray().map(v=>v.toFixed(4))})`;
const LIB=`
  float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  uniform sampler2D uGrain; float n2(vec2 p){ vec2 i=floor(p),f=p-i; return textureLod(uGrain,(i+f*f*(3.-2.*f)+.5)/256.,0.).x; }
  float fbm(vec2 p){ return n2(p)*.53+n2(p*2.1+7.)*.28+n2(p*4.3+3.)*.19; }
  uniform vec3 uSun; uniform float uTime;
  vec3 heaven(vec3 d){
    float h=max(d.y,0.), s=dot(normalize(d.xz+1e-5),normalize(uSun.xz-vec2(.9,.3)))*.5+.5, near=pow(s,3.);
    vec3 c=mix(mix(${hex('#c9b3bd')},${hex('#ffd193')},near),mix(${hex('#a9b6cf')},${hex('#f7c9a0')},near),smoothstep(0.,.1,h));
    c=mix(c,mix(${hex('#6c9ed2')},${hex('#9db9d4')},near),smoothstep(.05,.24,h)); c=mix(c,${hex('#3473bd')},smoothstep(.16,.42,h)); return mix(c,${hex('#124891')},smoothstep(.36,.85,h));
  }`;
// Ruis komt uit een klein plaatje: dat rekent en compileert veel sneller dan een formule.
function grain() { const n=256, a=new Uint8Array(n*n); let s=7; for (let i=0;i<a.length;i++) { s=Math.imul(s^s>>>15,2246822519)+i|0; a[i]=(s>>>13)&255; } const t=new THREE.DataTexture(a,n,n,THREE.RedFormat); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.minFilter=t.magFilter=THREE.LinearFilter; t.unpackAlignment=1; t.needsUpdate=true; return t; }
const HAZE=`uniform vec3 uHaze; vec3 mist(vec3 c,vec3 at){ vec3 d=at-cameraPosition; float l=length(d); d/=l; float k=1.-exp(-max(0.,l-uHaze.x)/uHaze.y); float s=dot(normalize(d.xz+1e-5),normalize(uSun.xz-vec2(.9,.3)))*.5+.5; return mix(c,mix(${hex('#c3b3c1')},${hex('#fdce98')},s*s*s),k*uHaze.z); }`;
const SHADE=`uniform sampler2D uDepth; uniform mat4 uFrom; uniform vec2 uTexel;
  float sunlit(vec3 at,vec3 n){ vec3 p=(uFrom*vec4(at+n*uTexel.y*1.6,1.)).xyz; if(p.x<.004||p.y<.004||p.x>.996||p.y>.996||p.z>1.) return 1.;
    float a=h2(gl_FragCoord.xy)*6.2832, lit=0.; mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));
    for(int i=0;i<10;i++){ float f=float(i)+.5, r=sqrt(f/10.)*2.1, w=f*2.39996; lit+=step(p.z-.0011,textureLod(uDepth,p.xy+m*vec2(cos(w),sin(w))*r*uTexel.x,0.).x); } return lit/10.; }`;

export function evening() {
  const SIZE=2048, target=new THREE.WebGLRenderTarget(SIZE,SIZE,{ depthTexture:new THREE.DepthTexture(SIZE,SIZE) }), eye=new THREE.OrthographicCamera(-1,1,1,-1,.1,10), bias=new THREE.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1);
  const u={ uSun:{ value:SUN },uTime:{ value:0 },uGrain:{ value:grain() },uHaze:{ value:new THREE.Vector3(9,150,.93) },uDepth:{ value:target.depthTexture },uFrom:{ value:new THREE.Matrix4() },uTexel:{ value:new THREE.Vector2(1/SIZE,.01) },uPole:{ value:new THREE.Vector2() } };
  const cast=new THREE.MeshBasicMaterial({ colorWrite:false,side:THREE.DoubleSide }); let stale=true, key='';
  // Licht, schaduw en nevel voor een gewoon materiaal; paint bepaalt kleur, ruwheid en eigen licht per punt.
  function lit(options,paint,name,head='') {
    const m=new THREE.MeshLambertMaterial({ vertexColors:true,...options });
    m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u);
      s.vertexShader='attribute float aGloss; varying float vKind; varying vec3 vObj,vAt,vWay,vTurn;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        vKind=aGloss; vObj=position; vTurn=normal; vec4 atW=vec4(transformed,1.); vec3 nW=objectNormal;
        #ifdef USE_INSTANCING
          atW=instanceMatrix*atW; nW=mat3(instanceMatrix)*nW;
        #endif
        vAt=(modelMatrix*atW).xyz; vWay=mat3(modelMatrix)*nW;`);
      s.fragmentShader=`varying float vKind; varying vec3 vObj,vAt,vWay,vTurn; ${LIB} ${HAZE} ${SHADE} uniform vec2 uPole; ${head}\n`+s.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>\n vec3 col=diffuseColor.rgb, own=vec3(0.), N=normalize(vWay), look=normalize(vAt-cameraPosition); if(dot(N,look)>0.) N=-N;\n${paint}\n diffuseColor.rgb=col; float sunShade=sunlit(vAt,normalize(vWay));`)
        .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=own;')
        .replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight ); if(UNROLLED_LOOP_INDEX==0) directLight.color*=sunShade;'))
        .replace('#include <opaque_fragment>','#include <opaque_fragment>\n gl_FragColor.rgb=mist(gl_FragColor.rgb,vAt);'); };
    m.customProgramCacheKey=()=>'evening'+name; return m;
  }
  const solid=lit({},`
    float k=vKind; bool wall=abs(vTurn.z)>.6; vec2 q=abs(vTurn.y)>.6?vObj.xz:wall?vObj.xy:vObj.zy, fw=fwidth(q)+1e-6, tall=fwidth(vObj.xy); float blur=fbm(k<-.5?q*vec2(.5,.35)+9.:k<5.?q*1.3:vObj.xy*vec2(9.,5.)+vObj.z*6.), edge=1.-max(dot(-look,N),0.), sheen=0., tint2=0.; vec3 R=reflect(look,N), inside=vec3(0.);
    if(k<-.5){ // baksteen: elke steen een eigen tint, voegen die in de verte verdwijnen
      vec2 b=q/vec2(.215,.075); float row=floor(b.y); b.x+=.5*mod(row,2.); vec2 id=floor(b), f=fract(b), e=fw/vec2(.215,.075); float seen=clamp(1.5-e.y*1.7,0.,1.), t=h2(id);
      float joint=max(smoothstep(.1+e.y,.1-e.y*.2,min(f.y,1.-f.y)*1.6),smoothstep(.035+e.x,.035-e.x*.2,min(f.x,1.-f.x)));
      vec3 stone=col*mix(1.,.72+.5*t,seen); stone=mix(stone,stone*vec3(.55,.5,.52),step(.93,t)*seen*.8); stone*=.86+.3*blur;
      col=mix(stone,mix(stone,${hex('#a08f7f')},.55),joint*mix(.35,1.,seen)); }
    else if(k<1.5){ sheen=k*(.05+.5*pow(edge,4.)); tint2=1.; inside=${hex('#fff0cc')}*k*k*.7*pow(max(dot(R,uSun),0.),70.); }
    else if(k<3.5){ // glas: bovenin spiegelt de lucht, beneden kijk je de verlichte winkel in
      R=reflect(look,normalize(N+vec3(.025*(n2(q*1.7)-.5),.05*(n2(q*1.3+4.)-.5),.0))); R.y=abs(R.y); sheen=min(.9,.10+.9*pow(edge,4.)); inside=col*.16;
      if(k>2.5){ vec3 v=look; v.z=min(v.z,-.04); float t=2.6/-v.z; vec3 p=vObj+v*t; float ceil_=step(3.05,p.y); if(ceil_>.5){ t=(3.05-vObj.y)/max(v.y,.001); p=vObj+v*t; } float floor_=step(p.y,.2);
        vec2 s=vec2(p.x/.3,p.y/.56), id=floor(s), f=fract(s); float high=.24+.5*h2(id), slim=.1+.2*h2(id+11.), good=smoothstep(high+.03,high-.03,f.y)*smoothstep(slim-.03,slim+.03,f.x)*smoothstep(1.-slim+.03,1.-slim-.03,f.x)*step(.42,h2(id+7.)); vec3 ware=mix(mix(${hex('#c2492f')},${hex('#e6c46a')},h2(id+3.)),mix(${hex('#3f7d6c')},${hex('#efe2c4')},h2(id+5.)),step(.5,h2(id+1.)));
        vec3 back_=mix(${hex('#6d3f22')},ware*.9,good*(1.-ceil_)*(1.-floor_)); back_=mix(back_,${hex('#e8c795')},ceil_*.8); back_*=.30+.75*exp(-pow((p.y-2.45)*1.05,2.)); inside=back_*vec3(1.3,.9,.52)*.5*exp(-t*.06); }
      col*=.05; }
    else if(k<4.5){ float f1=clamp(1.2-fw.x*60.,0.,1.); col*=.86+.24*blur+f1*.2*(n2(q*70.)-.5); }
    else if(k<5.5){ col*=.78+.5*n2(vObj.xy*9.+vObj.z*7.); own=col*.05*vec3(1.2,1.,.4); }
    else if(k<10.5){ // linnen: onregelmatige draden in twee richtingen, met een zachte glans langs de rand
      float seen=clamp(1.3-tall.y*420.,0.,1.), a=n2(vec2(vObj.y*760.,(vObj.x+vObj.z)*34.)), b=n2(vec2((vObj.x-vObj.z)*760.,vObj.y*30.)); col*=1.+seen*.26*(a+b-1.)+.10*(blur-.5); col+=col*.22*edge*edge*edge; }
    else if(k<11.5){ col*=.92+.16*n2(vObj.xz*300.+vObj.y*200.); col+=col*.5*edge*edge; }
    else if(k<12.5){ col*=.8+.42*n2(vec2(vObj.y*52.+vObj.z*30.,(vObj.x*1.4+vObj.z)*190.)); col+=col*.2*edge*edge; }
    else if(k<20.5){ sheen=.05+.62*pow(edge,4.); tint2=1.; inside=${hex('#fff0cc')}*1.6*pow(max(dot(R,uSun),0.),260.); }
    else { float a=atan(vObj.x-uPole.x,vObj.z-uPole.y)/6.2832, s=fract(a+vObj.y*2.3-uTime*.16)*3.; col=mix(mix(${hex('#c8312c')},${hex('#fbf5e8')},smoothstep(.95,1.,s)),mix(${hex('#22479a')},${hex('#fbf5e8')},smoothstep(1.45,1.5,s)),step(1.25,s)); own=col*.10; }
    if(sheen>0.){ vec3 e=heaven(normalize(R)); if(tint2>.5) e=mix(mix(${hex('#5b4c46')},${hex('#c3a184')},smoothstep(-.5,0.,R.y)),e,step(0.,R.y)); own=tint2>.5?inside+e*sheen:mix(inside,e,sheen); }
  `,'solid');
  const letters=map=>lit({ map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2 },'','letters');
  const earth=lit({ vertexColors:false },`
    vec2 q=vAt.xz, fw=fwidth(q)+1e-6; float w=max(fw.x,fw.y), town=smoothstep(300.,240.,abs(q.x));
    float side=max(smoothstep(6.+w,6.-w,abs(q.x+27.)),smoothstep(5.5+w,5.5-w,abs(q.x-36.)))*smoothstep(-230.,-225.,q.y)*step(q.y,1.), road=max(smoothstep(-w,w,q.y)*smoothstep(11.+w,11.-w,q.y)*smoothstep(-97.-w,-97.+w,q.x),side);
    // Akkers en weiden rond het stadje.
    vec2 g=mat2(.96,.28,-.28,.96)*q/vec2(210.,150.); vec2 id=floor(g), f=fract(g); float t=h2(id); vec3 land=mix(mix(${hex('#7f8f45')},${hex('#d1ac57')},smoothstep(.35,.6,t)),mix(${hex('#5f7f3c')},${hex('#b98f52')},smoothstep(.7,.9,t)),step(.62,t));
    land*=.93+.1*sin(g.x*(60.+40.*t))*clamp(1.2-w*.4,0.,1.); land=mix(land,${hex('#4c6430')},smoothstep(.035,.02,min(min(f.x,1.-f.x),min(f.y,1.-f.y)))); float yard=smoothstep(330.,270.,length(q*vec2(1.,1.15)+vec2(0.,70.)));
    vec3 grass=mix(${hex('#71853f')},${hex('#8f9a4a')},fbm(q*.35))*(.82+.36*fbm(q*3.)); land=mix(land*(.9+.2*fbm(q*.02)),grass,yard);
    // Asfalt met grof grind, sporen en teernaden; langs de stoep een betonnen goot.
    float gr=0.; for(int i=0;i<4;i++){ float s=pow(4.,float(i))*9.; gr+=(n2(q*s+float(i)*7.)-.5)*clamp(1.4-w*s*1.4,0.,1.); }
    vec3 tar=mix(${hex('#6d6a6b')},${hex('#85807c')},fbm(q*vec2(.16,.7)+3.))*(1.+.30*gr); tar*=1.-.16*exp(-pow((abs(abs(q.y-5.5)-2.7)-.75)*2.4,2.)); float seam=abs(q.y-5.5+.5*(n2(vec2(q.x*.5,3.))-.5)); tar=mix(tar,${hex('#3f3a3b')},.55*smoothstep(.03+w,.02,seam));
    float gut=smoothstep(.46+w,.45,q.y)*step(0.,q.y); tar=mix(tar,${hex('#a19c95')}*(.86+.22*fbm(q*3.)+.22*gr)*(1.-.3*smoothstep(.014+w,.01,abs(fract(q.x/3.)-.5)*3.)),gut);
    col=mix(land,tar,road*town); float edge=exp(-max(0.,q.y)*9.)*step(-.05,q.y)*step(abs(q.x-4.),26.); col*=1.-.32*edge*clamp(1.-w*3.,0.,1.);
  `,'earth');
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),new THREE.ShaderMaterial({ side:THREE.BackSide,depthWrite:false,uniforms:u,
    vertexShader:'varying vec3 vDir; void main(){ vDir=position; gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww; }',
    fragmentShader:`varying vec3 vDir; ${LIB} void main(){ vec3 d=normalize(vDir); vec3 c=heaven(d); float h=max(d.y,0.), a=atan(d.x,-d.z);
      vec2 q=vec2(a*2.6,h*9.+d.x*.6)+vec2(uTime*.003,2.); float body=fbm(q)*.75+fbm(q*2.7+4.)*.3, s=smoothstep(.55,.78,body)*smoothstep(.02,.1,h)*smoothstep(.75,.3,h), under=smoothstep(.52,.8,fbm(q+vec2(-.05,.16))*.75+fbm(q*2.7+vec2(3.9,4.35))*.3);
      c=mix(c,mix(${hex('#ffe9cf')},${hex('#b9a3b8')},under*.8),s*.82);
      float hill=.012+.017*n2(vec2(a*5.,1.))+.006*n2(vec2(a*19.,5.)); c=mix(c,mix(heaven(vec3(d.x,.03,d.z)),${hex('#8792a8')},.5),smoothstep(hill+.0015,hill-.0015,d.y)); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(h2(gl_FragCoord.xy*.013)-.5)/255.; }` })); dome.frustumCulled=false; dome.renderOrder=1; // na de straat: dan rekent de videokaart alleen de lucht die je ziet
  return { u,solid,earth,letters,dome,
    // Tekent de schaduwkaart opnieuw zodra er iets van plaats of maat veranderde.
    touch() { stale=true; },
    shadow(r,scene,at,half,hidden) {
      const k=[at.x,at.y,at.z,half].map(v=>v.toPrecision(5)).join(); if (!stale&&k===key) return; stale=false; key=k;
      eye.left=eye.bottom=-half; eye.right=eye.top=half; eye.near=half*.1; eye.far=half*7; eye.position.copy(at).addScaledVector(SUN,half*3.5); eye.up.set(0,1,0); eye.lookAt(at); eye.updateProjectionMatrix(); eye.updateMatrixWorld(true);
      u.uFrom.value.copy(bias).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse); u.uTexel.value.y=2*half/SIZE;
      const seen=hidden.map(o=>o.visible), before=r.getRenderTarget(), bg=scene.background; hidden.forEach(o=>{ o.visible=false; }); scene.overrideMaterial=cast; scene.background=null;
      r.setRenderTarget(target); r.clear(); r.render(scene,eye); r.setRenderTarget(before); scene.overrideMaterial=null; scene.background=bg; hidden.forEach((o,i)=>{ o.visible=seen[i]; });
    } };
}
