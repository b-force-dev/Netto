/* De hongerige happer: een zelfbedacht rond beest in koraalrood, met tandjes, twee ronde ogen, een kuifje en voetjes. In het plat voor het scherm, en rond voor in de stad en de ruimte. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { HEX } from './optics.js';

export function flatHapper() {
  const u={ uBite:{ value:.5 },uOn:{ value:1 } }, m=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:u,vertexShader:'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec2 q; uniform float uBite, uOn; ${HEX} float cov(float d){ float w=fwidth(d); return clamp(.5-d/max(w,1e-4),0.,1.); }
      void main(){ vec2 p=q; p.y+=.02; float r=length(p), a=atan(p.x,p.y), open=.18+.62*uBite; vec4 c=vec4(hex(255.,90.,84.),0.); c.a=exp(-max(0.,r-.86)*7.)*.34*step(.86,r);
        // voetjes, kuif, lijf
        vec2 f=vec2(abs(p.x)-.42,p.y+.90); float foot=cov(length(f*vec2(.72,1.1))-.20); c=mix(c,vec4(hex(255.,170.,70.),1.),foot); float tuft=min(length((p-vec2(.60,.88))*vec2(1.,.8))-.11,min(length((p-vec2(.80,.72))*vec2(1.,1.))-.10,length((p-vec2(.38,.98))*vec2(1.,1.))-.09)); c=mix(c,vec4(hex(255.,190.,80.),1.),cov(tuft));
        float body=cov(r-.90); vec3 skin=mix(hex(255.,112.,96.),hex(226.,48.,78.),smoothstep(.25,.95,length(p-vec2(-.25,.30)))); skin=mix(skin,hex(255.,176.,150.),smoothstep(.20,.05,length((p-vec2(.52,.40))*vec2(1.,1.4)))*.5); c=mix(c,vec4(skin,1.),body);
        // mond naar boven, met tandjes langs de rand
        vec2 k=p-vec2(0.,-.18); float ang=abs(atan(k.x,k.y)), edge=(ang-open)*length(k); float inside=cov(edge)*step(-.2,k.y+.3)*body; c=mix(c,vec4(hex(70.,10.,40.),1.),inside); float along=length(k); float tooth=edge+.15*(1.-abs(fract(along*4.2)-.5)*2.); float teeth=cov(-tooth+.0)*inside*step(.22,along)*step(along,1.02); c=mix(c,vec4(hex(255.,250.,238.),1.),teeth); float tongue=cov(length((k-vec2(0.,.34+.1*uBite))*vec2(1.,.8))-.19)*inside*(1.-teeth); c=mix(c,vec4(hex(255.,120.,150.),1.),tongue);
        for (int i=0; i<2; i++) { float s=i==0?-1.:1.; vec2 e=p-vec2(s*(.50+.06*uBite),-.16); c=mix(c,vec4(1.),cov(length(e)-.235)); vec2 g=e-vec2(-s*.05,.085); c=mix(c,vec4(hex(40.,16.,50.),1.),cov(length(g)-.135)); c=mix(c,vec4(1.),cov(length(g-vec2(-.045,.05))-.045)); }
        gl_FragColor=vec4(c.rgb,c.a*uOn);\n#include <colorspace_fragment>\n}` })); m.renderOrder=4; return { mesh:m,u };
}

export function roundHapper(parent) {
  const skin=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.42,side:2 }); skin.onBeforeCompile=s=>{ s.vertexShader='attribute float aGloss; varying float vG;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvG=aGloss;'); s.fragmentShader='varying float vG;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.55,.12,clamp(vG,0.,1.));').replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*(.16+.5*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.5));\n#include <opaque_fragment>'); }; skin.customProgramCacheKey=()=>'happer';
  const all=new THREE.Group(), up=new THREE.Group(), low=new THREE.Group(); all.add(up,low); parent.add(all); const R='#f2504f', half=(g,T,s)=>{ T.mesh(g,new THREE.SphereGeometry(1,40,16,0,Math.PI*2,s>0?0:Math.PI/2,Math.PI/2),R); const d=T.mesh(g,new THREE.CircleGeometry(.995,40).rotateX(s>0?Math.PI/2:-Math.PI/2),'#5a0f2c'); d.position.y=s*.004; const N=s>0?7:4; for (let i=0; i<N; i++) { const a=(i-(N-1)/2)*.36, t=shine(T.mesh(g,new THREE.CapsuleGeometry(.070,.055,4,9),'#fff6e6'),.6); t.position.set(Math.sin(a)*.85,-s*.055,Math.cos(a)*.85); t.scale.set(1.15,1,.8); } };
  const A=bake((g,T)=>{ half(g,T,1); const { ball }=T; for (const s of [-1,1]) { shine(ball(g,'#fffaf0',s*.38,.80,.50,.27,.29,.25),.8); shine(ball(g,'#2a1030',s*.36,.82,.68,.145,.165,.10),1); ball(g,'#ffffff',s*.36-.05,.89,.765,.045,.045,.03); } for (const [x,y,z,r] of [[0,1.10,-.05,.16],[-.14,1.05,-.22,.13],[.15,1.05,-.20,.13]]) { const b=ball(g,'#ffb347',x,y,z,r*.7,r*1.5,r*.7); b.rotation.z=-x*2.4; } for (const [x,y,z] of [[.80,.50,-.2],[-.72,.58,-.3],[.55,.55,-.60],[-.3,.75,-.58],[.1,.45,-.87]]) { const b=ball(g,'#ff8a72',x*.985,y*.985,z*.985,.13,.13,.13); } });
  const B=bake((g,T)=>{ half(g,T,-1); const { ball }=T; const t=ball(g,'#ff7f9c',0,.02,.42,.34,.09,.46); for (const s of [-1,1]) ball(g,'#ffb347',s*.42,-.98,.16,.27,.16,.38); }); for (const [q,g] of [[up,A],[low,B]]) { const m=new THREE.Mesh(g,skin); m.castShadow=m.receiveShadow=true; q.add(m); }
  return { all,bite(k) { up.rotation.x=-.12-.52*k; low.rotation.x=.03+.10*k; } };
}
