// Een achtergrond die onscherp is, zoals door een echte lens. Wat in `far` staat wordt klein getekend, vervaagd en ligt als plaat achter het onderwerp.
// Felle puntjes worden daarbij vanzelf zachte schijven licht.
import * as THREE from 'three';

const quad='varying vec2 at; void main(){ at=position.xy*.5+.5; gl_Position=vec4(position.xy,1.,1.); }';
const plate=(fragmentShader,uniforms)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ depthTest:false,depthWrite:false,vertexShader:quad,fragmentShader,uniforms })); m.frustumCulled=false; return m; };

/* tall: hoogte van het kleine beeld in punten. radius: straal van de onscherpte als deel van de beeldhoogte. glow: hoeveel zwaarder felle punten tellen. */
export function softfocus(root,{ tall=400,glow=1.5 }={}) {
  const far=new THREE.Scene(), option={ type:THREE.HalfFloatType,generateMipmaps:false }, A=new THREE.WebGLRenderTarget(8,8,{ ...option,samples:2 }), B=new THREE.WebGLRenderTarget(8,8,{ ...option,depthBuffer:false }), C=B.clone();
  const u={ map:{ value:A.texture },aspect:{ value:1 },radius:{ value:.02 },smear:{ value:0 },glow:{ value:glow } }, pass=new THREE.Scene(), flat=new THREE.Camera();
  pass.add(plate(`varying vec2 at; uniform sampler2D map; uniform float aspect,radius,smear,glow; void main(){ vec3 sum=vec3(0.); float all=0.; for(int i=0;i<44;i++){ float r=sqrt((float(i)+.5)/44.), a=float(i)*2.39996; vec3 c=min(texture2D(map,at+radius*r*vec2(cos(a)/aspect,sin(a))+vec2(smear*((float(i)+.5)/44.-.5),0.)).rgb,vec3(6.)); float l=max(c.r,max(c.g,c.b)), w=1.+glow*l*l; sum+=c*w; all+=w; } gl_FragColor=vec4(sum/all,1.); }`,u));
  const shown=plate(`varying vec2 at; uniform sampler2D map; void main(){ gl_FragColor=vec4(texture2D(map,at).rgb,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }`,{ map:{ value:C.texture } }); shown.renderOrder=-10; root.add(shown);
  const soft={ far,plate:shown,radius:.02,smear:0, // smear: veeg opzij door de vaart, als deel van de breedte
    // Aanroepen vlak voor het echte beeld, met dezelfde camera.
    draw(r,cam) {
      if (!shown.visible) return;
      const wide=Math.max(8,Math.round(tall*cam.aspect)); if (A.width!==wide) for (const t of [A,B,C]) t.setSize(wide,tall);
      const old=r.getRenderTarget(), auto=cam.matrixWorldAutoUpdate; u.aspect.value=cam.aspect; cam.matrixWorldAutoUpdate=false; // een eigen camerastand blijft staan
      r.setRenderTarget(A); r.clear(); r.render(far,cam);
      u.map.value=A.texture; u.radius.value=soft.radius; u.smear.value=soft.smear; r.setRenderTarget(B); r.render(pass,flat);
      u.map.value=B.texture; u.radius.value=soft.radius*.24+.0012; u.smear.value=soft.smear*.06; r.setRenderTarget(C); r.render(pass,flat); r.setRenderTarget(old); cam.matrixWorldAutoUpdate=auto;
    },
    warm:(r,cam)=>Promise.all([r.compileAsync(far,cam),r.compileAsync(pass,flat)]) };
  return soft;
}
