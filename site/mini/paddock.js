/* Een wei met bomen onder een open lucht, als rustige plek om een groot onderwerp heen. Het licht kiest elk beeld zelf.
   De lucht is een koepel, het gras loopt door tot de horizon en de bomen zijn platte kaartjes die als bollen worden getekend. */
import * as THREE from 'three';
import { HEX, dome, grit, shadows } from './optics.js';
import { crowns } from './crowns.js';
import { plain, vec } from './openair.js';

const rgb=c=>{ const k=new THREE.Color(c); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; };
/* top, mid, low: lucht van boven naar de horizon. cloud, shade: wolken aan de zon- en schaduwkant. hills: de verre heuvels en de bosrand. haze: hoe ver je kijkt. uNear: tot zo ver is er geen nevel. */
export function paddock({ sun,top,mid,low,cloud='#fffdf6',shade='#b9cbe4',hills=['#9dc0c8','#7fa983'],cover=.5,haze=260 }) {
  const u={ uTime:{ value:0 },uGrit:{ value:grit() },uHaze:{ value:haze },uNear:{ value:0 } };
  const AIR=`uniform float uTime, uHaze, uNear; uniform sampler2D uGrit; ${HEX} const vec3 SUN=${vec(sun.clone().normalize())};
    vec3 day(vec3 d){ float h=max(d.y,0.); vec3 c=mix(${rgb(low)},${rgb(mid)},smoothstep(.0,.20,h)); return mix(c,${rgb(top)},smoothstep(.14,.62,h)); }
    vec3 haze(vec3 c, vec3 p){ vec3 d=p-cameraPosition; float t=length(d); d/=t; t=max(0.,t-uNear); return mix(c,day(vec3(d.x,max(d.y,.01),d.z))*.98,1.-exp(-t*t/(uHaze*uHaze))); }\n`;
  const SKY=`${AIR} float puff(vec2 q){ return texture2D(uGrit,q).r*.56+texture2D(uGrit,q*vec2(2.3,2.6)+.3).g*.28+texture2D(uGrit,q*5.1+.6).r*.16; }
    vec3 heaven(vec3 d){ vec3 c=day(d); float h=d.y, az=atan(d.x,-d.z); vec2 w=vec2(az*.40+uTime*.0009+.21,h*1.5+.1); float n=puff(w), m=puff(w+vec2(-.014,.026));
      float a=smoothstep(${cover.toFixed(2)},${(cover+.09).toFixed(2)},n)*smoothstep(.05,.13,h), lit=clamp((n-m)*7.+.6,0.,1.); c=mix(c,mix(${rgb(shade)},${rgb(cloud)},lit),a*.94);
      float A=.020+.060*texture2D(uGrit,vec2(az*.13+.1,.3)).r, B=.004+.040*texture2D(uGrit,vec2(az*.23+.45,.8)).g+.010*texture2D(uGrit,vec2(az*3.1,.2)).r;
      c=mix(c,mix(day(d),${rgb(hills[0])},.75),smoothstep(.0016,-.0016,h-A)); return mix(c,${rgb(hills[1])},smoothstep(.0016,-.0016,h-B)*.9); }\n`;
  function dress({ options={},glsl='',key='' }={}) {
    const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95,...options }); shadows(m); const old=m.onBeforeCompile;
    m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u);
      s.vertexShader='uniform float uTime; varying vec3 vW, vL;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vW=(modelMatrix*q).xyz; vL=position; }');
      s.fragmentShader='varying vec3 vW, vL;\n'+AIR+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${glsl} }`).replace('#include <opaque_fragment>','outgoingLight=haze(outgoingLight,vW);\n#include <opaque_fragment>'); };
    m.customProgramCacheKey=()=>['wei',key,low,mid,hills[1]].join('|'); return m;
  }
  return { u,dress,
    sky:root=>dome(root,SKY,u),
    // grass: donker en licht gras. bare: eigen kleur van de grond, met p = de plek en c = het gras tot nu toe.
    land(parent,{ grass=['#4f8a35','#93bd55'],bare='',key='land',size=420 }={}) {
      const m=dress({ key,options:{ vertexColors:false,roughness:1 },glsl:`vec2 p=vL.xz; float w=length(fwidth(p)); vec4 a=texture2D(uGrit,p*.021), b=texture2D(uGrit,p*.13), e=texture2D(uGrit,p*vec2(.83,.67)); float fine=smoothstep(.5,.05,w);
        vec3 c=mix(${rgb(grass[0])},${rgb(grass[1])},clamp(a.r*.55+b.g*.45+(e.a-.5)*.7*fine,0.,1.)); c*=.90+.22*mix(.5,e.r,fine); ${bare} diffuseColor.rgb=c;` });
      const g=new THREE.Mesh(plain(size,3.2,46,56),m); g.receiveShadow=true; parent.add(g); return g;
    },
    // spots: [x,y,z,draai,maat]. Een boom van maat 1 is ruim vijf eenheden hoog.
    trees:(parent,spots,o)=>crowns(parent,spots,dress,o),
  };
}
// Echte schaduwen van de hoofdlamp, scherp genoeg voor een onderwerp van deze breedte.
export function sunlit(root,from,span,size=1024) {
  const sun=root.parent.children.filter(o=>o.isLight)[1]; sun.position.copy(from).normalize().multiplyScalar(span*3); sun.castShadow=true; sun.shadow.mapSize.set(size,size); sun.shadow.bias=-.0008; sun.shadow.normalBias=.03; sun.shadow.radius=3.5;
  Object.assign(sun.shadow.camera,{ left:-span,right:span,top:span,bottom:-span,near:.5,far:span*7 }); return sun;
}