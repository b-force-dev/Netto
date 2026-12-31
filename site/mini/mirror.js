// Water dat de scène echt spiegelt: een camera onder water tekent hetzelfde beeld nog eens, met het watervlak als snijvlak.
import * as THREE from 'three';
import { V, calm } from '../worlds.js';

/* shade: glsl die `c` vult; beschikbaar zijn w (plek), d (kijkrichting), far (afstand) en glass(verschuiving) voor het spiegelbeeld.
   hide: dingen die niet in de spiegel hoeven. Geef uniforms.glass en uniforms.place door aan andere vlakken die ook spiegelen. */
export function mirror(parent, { geometry, uniforms={}, head='', shade, size=1024, skip=.02, transparent=true, alpha='1.' }) {
  const target=new THREE.WebGLRenderTarget(16,16,{ type:THREE.HalfFloatType,samples:2 }), eye=new THREE.PerspectiveCamera(), place=new THREE.Matrix4();
  const own={ ...uniforms,glass:{ value:target.texture },place:{ value:place } };
  const m=new THREE.Mesh(geometry,new THREE.ShaderMaterial({ transparent,depthWrite:!transparent,uniforms:own,vertexShader:VERTEX,
    fragmentShader:`${head}\n${GLASS} varying vec3 w; varying vec4 g; void main(){ vec3 d=w-cameraPosition; float far=length(d); d/=far; vec3 c=vec3(0.); float a=${alpha}; ${shade} gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
    }` }));
  m.frustumCulled=false; m.renderOrder=1; parent.add(m);
  const hide=[], pos=V(), look=V(), rot=new THREE.Matrix4(), px=new THREE.Vector2(), plane=new THREE.Plane(), clip=new THREE.Vector4(), q=new THREE.Vector4(), none=()=>{};
  let busy=false, beat=0, seen=null; const out={ mesh:m,hide,uniforms:own,size };
  m.onBeforeRender=(r,scene,cam)=>{
    if (busy) return; if (seen===cam&&!calm()&&beat++%2) return; seen=cam;
    const y=m.getWorldPosition(pos).y; r.getDrawingBufferSize(px); const f=Math.min(1,out.size/Math.max(px.x,px.y)), W=Math.max(8,Math.round(px.x*f)), H=Math.max(8,Math.round(px.y*f)); if (target.width!==W||target.height!==H) target.setSize(W,H);
    rot.extractRotation(cam.matrixWorld); pos.setFromMatrixPosition(cam.matrixWorld); look.set(0,0,-1).applyMatrix4(rot).add(pos);
    eye.position.set(pos.x,2*y-pos.y,pos.z); eye.up.set(0,1,0).applyMatrix4(rot); eye.up.y*=-1; eye.up.negate(); eye.lookAt(look.x,2*y-look.y,look.z); eye.updateMatrixWorld(); eye.projectionMatrix.copy(cam.projectionMatrix); eye.projectionMatrix.elements[9]*=-1; eye.near=cam.near; eye.far=cam.far;
    place.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    plane.setFromNormalAndCoplanarPoint(V(0,1,0),V(0,y-skip,0)).applyMatrix4(eye.matrixWorldInverse); clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const e=eye.projectionMatrix.elements; q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]); clip.multiplyScalar(2/clip.dot(q)); e[2]=clip.x; e[6]=clip.y; e[10]=clip.z+1; e[14]=clip.w;
    // De scène zelf mag de spiegelcamera niet verzetten; schaduwen blijven zoals ze zijn.
    const old=r.getRenderTarget(), auto=r.shadowMap.autoUpdate, before=scene.onBeforeRender, away=hide.filter(o=>o.visible); for (const o of away) o.visible=false;
    m.visible=false; busy=true; r.shadowMap.autoUpdate=false; scene.onBeforeRender=none; r.setRenderTarget(target); r.clear(); r.render(scene,eye); r.setRenderTarget(old);
    scene.onBeforeRender=before; r.shadowMap.autoUpdate=auto; busy=false; m.visible=true; for (const o of away) o.visible=true;
  };
  return out;
}
export const VERTEX='varying vec3 w; varying vec4 g; uniform mat4 place; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; g=place*p; gl_Position=projectionMatrix*viewMatrix*p; }';
export const GLASS='uniform sampler2D glass; vec3 mirrored(vec4 g,vec2 o){ return texture2D(glass,clamp(g.xy/g.w+o,.002,.998)).rgb; }';
