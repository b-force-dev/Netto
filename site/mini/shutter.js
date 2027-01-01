/* Meetrekken met de camera: de wereld wordt eerst getekend en dan in de rijrichting (x) uitgeveegd, daarna komt het onderwerp er scherp overheen.
   Dichtbij veegt verder dan ver weg: elk beeldpunt zoekt zijn plek op de grond of in de bomenrij en schuift daar zoveel meter. */
import * as THREE from 'three';

export function shutter(world) {
  world.traverse(o=>{ if (o.isMesh) o.renderOrder=-5; });
  const u={ uShot:{ value:null },uLong:{ value:0 },uCam:{ value:new THREE.Matrix4() } }, box=new THREE.Vector4(), at=new THREE.Vector2(); let shot=null;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ depthTest:false,depthWrite:false,uniforms:u,
    vertexShader:'varying vec2 q; varying vec3 ray; void main(){ q=uv; vec4 e=inverse(projectionMatrix)*vec4(position.xy,1.,1.); ray=transpose(mat3(viewMatrix))*(e.xyz/e.w); gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader:`varying vec2 q; varying vec3 ray; uniform sampler2D uShot; uniform float uLong; uniform mat4 uCam;
      vec2 spot(vec3 p){ vec4 c=uCam*vec4(p,1.); return c.xy/c.w*.5+.5; }
      void main(){ vec3 d=normalize(ray), C=cameraPosition; float t=(-11.-C.z)/min(d.z,-.02); if (d.y<-.001) t=min(t,-C.y/d.y); vec3 P=C+d*t;
        vec2 go=(spot(P+vec3(.02,0.,0.))-spot(P))*50.*uLong; go*=min(1.,.36/max(length(go),1e-5)); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; vec3 c=vec3(0.); float n=0.;
        for (int i=0; i<22; i++) { float k=(float(i)+.5+j)/22.-.5; vec2 s=q+go*k; float w=step(0.,s.x)*step(s.x,1.)*step(0.,s.y)*step(s.y,1.)+.001; vec3 a=texture2D(uShot,clamp(s,.001,.999)).rgb; c+=a*a*w; n+=w; }
        gl_FragColor=vec4(sqrt(c/n),1.); }` }));
  m.frustumCulled=false; m.renderOrder=-3; m.visible=false; world.add(m);
  m.onBeforeRender=(r,s,cam)=>{ r.getCurrentViewport(box); const w=Math.round(box.z), h=Math.round(box.w);
    if (!shot||shot.image.width!==w||shot.image.height!==h) { shot?.dispose(); shot=u.uShot.value=new THREE.FramebufferTexture(w,h); shot.minFilter=shot.magFilter=THREE.LinearFilter; }
    r.copyFramebufferToTexture(shot,at.set(box.x,box.y)); u.uCam.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse); };
  return { set(metres) { u.uLong.value=metres; m.visible=metres>.01; } };
}
