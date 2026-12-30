// Glanzend gelakt materiaal. Er is geen omgeving om te spiegelen; een zachte lamp en een horizon rekent de shader er zelf bij.
import * as THREE from 'three';

/* grain: houtnerf langs y (x en z lopen erdwars op). glow: extra licht van binnenuit. */
export function lacquer({ color='#ffffff', dark='#000000', grain=0, lamp='#fff1dc', sky='#7d86c8', shine=1, roughness=.42, glow=null, key='' }={}, extra) {
  const m=new THREE.MeshStandardMaterial({ color,roughness,vertexColors:extra?.colors||false });
  if (glow) m.emissive.set(glow);
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{ dark:{value:new THREE.Color(dark)},lamp:{value:new THREE.Color(lamp)},heaven:{value:new THREE.Color(sky)},shine:{value:shine} },extra?.uniforms);
    sh.vertexShader='varying vec3 vSpot;\n'+(extra?.head||'')+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSpot=position;\n'+(extra?.body||''));
    sh.fragmentShader=`varying vec3 vSpot; uniform vec3 dark,lamp,heaven; uniform float shine;
      float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
    `+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        ${grain?`{ vec3 q=vSpot; q.x+=.22*n3(vec3(q.x*1.1,q.y*.7,q.z+4.)); float wide=n3(vec3(q.x*3.2,q.y*.35,q.z*2.)), ring=.5+.5*sin((q.x*5.+wide*7.+q.z*3.)*2.2), fine=n3(vec3(q.x*42.,q.y*1.6,q.z*30.));
          diffuseColor.rgb=mix(diffuseColor.rgb,dark,clamp((ring*.42+wide*.38+fine*.42-.28)*${grain.toFixed(2)},0.,1.)); }`:''}`)
      .replace('#include <opaque_fragment>',`{ vec3 eye=normalize(vViewPosition), r=reflect(-eye,normal); float edge=pow(1.-max(dot(eye,normal),0.),5.), f=.045+.6*edge;
          vec2 b=abs(r.xy-vec2(-.5,.52))-vec2(.17,.2); float box=1.-smoothstep(-.05,.07,max(b.x,b.y));
          vec2 c=abs(r.xy-vec2(.62,.3))-vec2(.05,.3); float side=1.-smoothstep(-.04,.09,max(c.x,c.y));
          outgoingLight+=shine*f*(lamp*(box*5.5*step(0.,r.z+.6)+side*1.6)+heaven*(.35+1.3*smoothstep(-.1,.9,r.y))); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'lak'+grain+key;
  return m;
}
