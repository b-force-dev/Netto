/* Een filmende bezoeker, door diens ogen: een zilveren zakcamera uit 2005 tussen twee duimen, met op het schermpje wat erachter gebeurt.
   Het toestel ligt als een vlak over het beeld; alleen de duimen zijn echt geboetseerd. Geen klok en geen balk: het schermpje zegt niets over de duur. */
import * as THREE from 'three';
import { Clay, join } from '../clay.js';
import { clamp } from '../worlds.js';
import { slow } from '../slow.js';

const SKIN='#c98a63';
export const thumbPiece=slow(function* () {
  const c=new Clay(SKIN,.09);
  c.tube([[.34,-1.75,-.05],[.16,-.95,0],[.03,-.42,.04],[0,0,.02]],[.34,.29,.235,.215]).ball([.015,-.10,.06],[.225,.27,.19]).ball([.10,-.72,.02],[.27,.2,.25]);
  c.ball([0,.035,.235],[.145,.185,.055],{ k:.02,c:'#e9b79c' }).paint([0,.12,.24],[.15,.05,.08],'#f6dccb',{ soft:.5,power:.8 }).paint([.05,-.5,.24],[.2,.04,.1],'#a9694a',{ soft:.8,power:.5 }).paint([.07,-.60,.24],[.18,.03,.1],'#a9694a',{ soft:.8,power:.4 });
  return join([[yield* c.sculpt({ cell:.035,box:[-.4,-2.1,-.5,.8,.35,.5],shade:.5 })]]);
});

export function camcorder(scene) {
  const g=new THREE.Group(), flat=(c,o)=>new THREE.MeshBasicMaterial({ color:c,transparent:true,depthTest:false,fog:false,...o });
  const u={ area:{ value:new THREE.Vector2(1,1) },screen:{ value:new THREE.Vector2(1,1) },rim:{ value:1 } };
  const body=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:u,
    vertexShader:'uniform vec2 area; varying vec2 p; void main(){ p=position.xy*area; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec2 p; uniform vec2 screen; uniform float rim; float box(vec2 q, vec2 b, float r){ q=abs(q)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      void main(){ vec2 mid=vec2(0.,-rim*.28), half2=screen+vec2(rim*1.12,rim*1.32); float d=box(p-mid,half2,rim*1.1), s=box(p,screen,rim*.22), frame=box(p,screen+rim*.34,rim*.5), w=fwidth(d);
        vec2 n=normalize(vec2(box(p-mid+vec2(1.,0.),half2,rim*1.1)-d,box(p-mid+vec2(0.,1.),half2,rim*1.1)-d)+1e-5); float edge=smoothstep(-rim*.34,0.,d), lit=dot(n,normalize(vec2(-.5,.86)));
        vec3 c=mix(vec3(.47,.49,.53),vec3(.63,.65,.69),clamp(.5+p.y/(2.*half2.y),0.,1.)); c*=.985+.03*fract(sin(floor(p.y*1.7)*91.7)*437.5); c+=edge*lit*.34;
        vec3 black=vec3(.012,.012,.018)+.10*smoothstep(rim*.10,0.,abs(frame+rim*.08))*(.5+.5*p.y/half2.y); c=mix(c,black,smoothstep(w,-w,frame)); c*=1.-.35*smoothstep(rim*.16,0.,frame)*step(0.,frame);
        // Onder het schermpje: een rode opnameknop en twee grijze knopjes.
        float y=-screen.y-rim*.95; for (int i=0; i<3; i++) { float x=i==0?0.:i==1?-1.:1.; vec2 q=p-vec2(x*rim*1.5,y); float r=rim*(i==0?.27:.19), k=length(q)-r; vec3 b=i==0?vec3(.72,.05,.04):vec3(.30,.31,.35); c=mix(c,vec3(.12),smoothstep(rim*.09,0.,k)*.7); c=mix(c,b*(1.+.55*q.y/r),smoothstep(w,-w,k)); }
        float inside=smoothstep(w,-w,s), on=smoothstep(w,-w,d); float shade=.30*smoothstep(rim*1.6,0.,box(p-mid-vec2(rim*.3,-rim*.5),half2,rim*1.1)); gl_FragColor=mix(vec4(0.,0.,.02,.16+shade),vec4(c,1.),on);
        float gleam=smoothstep(.02,0.,abs(fract((p.x+p.y*.55)/(screen.x*3.1)+.18)-.5)-.055)*.045; gl_FragColor=mix(gl_FragColor,vec4(1.,1.,1.,gleam),inside);
        #include <colorspace_fragment>
      }` })); body.renderOrder=5; g.add(body);
  const white=flat('#ffffff',{ opacity:.85 }), unit=new THREE.PlaneGeometry(1,1), bars=Array.from({ length:8 },()=>{ const m=new THREE.Mesh(unit,white); m.renderOrder=6; g.add(m); return m; });
  const lamp=new THREE.Mesh(new THREE.CircleGeometry(1,28),flat('#ff3b30')); lamp.renderOrder=6; g.add(lamp);
  const skin=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.62,depthTest:false,transparent:true }), thumbs=[1,-1].map(s=>{ const m=new THREE.Mesh(thumbPiece(),skin); m.renderOrder=7; m.userData.side=s; g.add(m); return m; }); g.traverse(m=>{ m.frustumCulled=false; });
  // De linkerduim is de gespiegelde rechter.
  const left=thumbs[1].geometry=thumbPiece().clone(); { const P=left.attributes.position, N=left.attributes.normal; for (let i=0; i<P.count; i++) { P.setX(i,-P.getX(i)); N.setX(i,-N.getX(i)); } const I=left.index.array; for (let i=0; i<I.length; i+=3) { const t=I[i]; I[i]=I[i+1]; I[i+1]=t; } }
  scene.add(g);
  return (stage,cam,look,on)=>{
    const { rect:r,W,H }=stage, d=cam.position.distanceTo(look), px=2*d*Math.tan(cam.fov*Math.PI/360)/H;
    let w=r.w*.86, h=Math.min(r.h*.84,w*1.04); w=Math.min(w,h*1.34); const rim=clamp(Math.min(w,h)*.085,9,40), x=w/2, y=h/2;
    g.position.copy(look); g.quaternion.copy(cam.quaternion); g.scale.setScalar(px);
    u.area.value.set(W*2.1,H*2.1); body.scale.set(W*2.1,H*2.1,1); u.screen.value.set(x,y); u.rim.value=rim;
    const l=clamp(Math.min(w,h)*.08,12,42), t=clamp(w*.0045,1.4,3.2), X=x-rim*.55, Y=y-rim*.55; let i=0;
    for (const a of [-1,1]) for (const b of [-1,1]) { bars[i].position.set(a*(X-l/2),b*Y,0); bars[i++].scale.set(l,t,1); bars[i].position.set(a*X,b*(Y-l/2+t/2),0); bars[i++].scale.set(t,l,1); }
    lamp.position.set(-X+l*.72,Y-l*.72,0); lamp.scale.setScalar(t*2.6); lamp.visible=on;
    const size=rim*3.3; thumbs.forEach(m=>{ const s=m.userData.side; m.position.set(s*(x+rim*.62),-y+rim*1.75,0); m.rotation.z=s*.42; m.scale.set(size*.62,size*.72,size*.1); });
  };
}