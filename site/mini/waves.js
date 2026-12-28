// Water dat aan de randen oplost in de kleur van de pagina. Golfjes en glinstering rekent de videokaart uit.
import * as THREE from 'three';

export function sea(parent, { size=[140,90], at=[0,-30], deep='#0d5f86', clear='#2fc3c4', shine='#d8fff6', sun=null, round=null }) {
  const clock={value:0}, col=c=>({value:new THREE.Color(c)});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(...size).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    transparent:true,
    uniforms:{clock,deep:col(deep),clear:col(clear),shine:col(shine),warm:col(sun||'#000000'),sunny:{value:sun?1:0},round:{value:new THREE.Vector3(...(round||[0,0,0]))}},
    vertexShader:'varying vec3 w; varying float far; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; p=viewMatrix*p; far=-p.z; gl_Position=projectionMatrix*p; }',
    fragmentShader:`varying vec3 w; varying float far; uniform float clock,sunny; uniform vec3 deep,clear,shine,warm,round;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec2 p=w.xz; float soft=clamp(1.35-far/42.,.12,1.);
        float swell=n(p*vec2(.33,.8)+vec2(clock*.12,clock*.2)), small=n(p*vec2(1.3,4.2)+vec2(-clock*.25,clock*.5)+swell*2.);
        float t=smoothstep(.15,.95,swell*.6+small*.4*soft+.18);
        vec3 c=mix(deep,clear,t*.85);
        c=mix(c,shine,smoothstep(.79,.86,small)*.42*soft);
        float path=exp(-pow(abs(w.x)/(.8+far*.036),2.))*sunny;
        c+=warm*path*(.12+.55*smoothstep(.5,.75,small+swell*.2))*smoothstep(6.,40.,far);
        float a;
        if(round.x>0.) a=1.-smoothstep(.72,1.,length((p-vec2(0.,round.z))/round.xy)+.05*swell);
        else a=(1.-smoothstep(.36,.56,abs(w.x)/far))*smoothstep(7.2,8.6,far);
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }`,
  }));
  m.position.set(at[0],0,at[1]); m.renderOrder=-2; m.frustumCulled=false;
  parent.add(m);
  return t=>{clock.value=t;};
}
