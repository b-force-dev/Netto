// Een houten televisietoestel uit 1941 met een polshorloge in beeld: de knipoog naar de eerste betaalde reclame.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { slow } from '../slow.js';
import { tau } from './kit.js';
import { lacquer } from './lacquer.js';

export const TV={ w:4.3,h:4.75,d:2.3 };
const W=TV.w, H=TV.h, D=TV.d;
// Afgeronde rechthoek; top = straal van de bovenhoeken, low = straal van de onderhoeken.
function panel(w,h,top,low=top) {
  const s=new THREE.Shape(), x=w/2, y=h/2;
  s.moveTo(-x+low,-y); s.lineTo(x-low,-y); s.absarc(x-low,-y+low,low,-Math.PI/2,0); s.lineTo(x,y-top); s.absarc(x-top,y-top,top,0,Math.PI/2);
  s.lineTo(-x+top,y); s.absarc(-x+top,y-top,top,Math.PI/2,Math.PI); s.lineTo(-x,-y+low); s.absarc(-x+low,-y+low,low,Math.PI,Math.PI*1.5);
  return s;
}
const thick=(shape,depth,edge=.03,seg=3)=>new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:edge,bevelThickness:edge,bevelSegments:seg,curveSegments:18});
function frameOf(w,h,r,rim,depth,edge=.02) { const s=panel(w+rim*2,h+rim*2,r+rim); s.holes.push(new THREE.Path(panel(w,h,r).getPoints(14).reverse())); return thick(s,depth,edge); }

// Het beeld: een polshorloge, helemaal in de shader, met beeldlijnen en een zachte bolling.
const picture = time => new THREE.ShaderMaterial({
  uniforms:{time},
  vertexShader:'varying vec2 p; varying vec3 e,n; void main(){ p=(uv-.5)*vec2(2.7,2.); vec4 q=modelViewMatrix*vec4(position,1.); e=-q.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*q; }',
  fragmentShader:`varying vec2 p; varying vec3 e,n; uniform float time;
    float box(vec2 q,vec2 b,float r){ vec2 d=abs(q)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
    float hand(vec2 q,float a,float l,float w){ float s=sin(a),c=cos(a); q=vec2(q.x*c-q.y*s,q.x*s+q.y*c); return box(q-vec2(0.,l*.5-.05),vec2(w*(1.-.35*clamp(q.y/l,0.,1.)),l*.5+.05),w*.6); }
    float in_(float d){ return 1.-smoothstep(-.007,.012,d); }
    void main(){
      vec2 q=p*1.0; q.x+=.0035*sin(p.y*40.+time*3.)*step(.985,fract(time*.13)); float r=length(q), a=atan(q.x,q.y), g=.2+.3*exp(-r*r*.9);
      float strap=box(vec2(q.x,abs(q.y)-.98),vec2(.33-.05*clamp(abs(q.y)-.6,0.,1.),.44),.05);
      g=mix(g,.13+.07*q.x+.05*smoothstep(.02,.0,abs(abs(q.x)-.25)),in_(strap));
      for(int i=0;i<4;i++){ vec2 l=q-vec2(i<2?.28:-.28,mod(float(i),2.)<1.?.62:-.62); g=mix(g,.72,in_(box(l,vec2(.055,.13),.04))); }
      g=mix(g,.66,in_(box(q-vec2(.745,0.),vec2(.055,.075),.02)));
      float rim=.62+.33*sin(a*2.+1.1)*sin(a*1.+.4); g=mix(g,.1,in_(r-.70)); g=mix(g,rim,in_(r-.685)); g=mix(g,.2,in_(r-.585)); g=mix(g,.93-.12*r,in_(r-.565));
      float k=a/6.28318*12., big=abs(fract(k+.5)-.5)*6.28318/12.*r; g=mix(g,.12,in_(max(big-.017,abs(r-.475)-.055)));
      float s=a/6.28318*60., small=abs(fract(s+.5)-.5)*6.28318/60.*r; g=mix(g,.4,in_(max(small-.005,abs(r-.53)-.014)));
      g=mix(g,.1,in_(hand(q,-1.047,.3,.03))); g=mix(g,.1,in_(hand(q,1.047,.43,.022)));
      float tik=floor(time)+smoothstep(0.,.12,fract(time)); g=mix(g,.3,in_(hand(q,tik*.10472+3.4,.46,.008))); g=mix(g,.1,in_(r-.036));
      g*=1.-.16*(.5-.5*sin(p.y*230.))*(1.-smoothstep(.25,1.1,fwidth(p.y)*230.)); g*=1.+.05*sin(p.y*2.2-time*2.6)+.02*sin(time*37.);
      g*=1.-.42*pow(clamp(length(p*vec2(.62,.82)),0.,1.3),3.);
      vec3 c=mix(vec3(.02,.05,.07),vec3(.80,.96,1.),g)*1.3;
      vec3 N=normalize(n), R=reflect(-normalize(e),N); vec2 b=abs(R.xy-vec2(-.42,.42))-vec2(.1,.13);
      c+=vec3(1.,.95,.85)*(1.-smoothstep(-.03,.08,max(b.x,b.y)))*.28;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
});
function glassGeo(w,h) {
  const s=panel(w,h,.42), g=new THREE.ShapeGeometry(s,18); // fijner net voor de bolling
  const flat=new THREE.PlaneGeometry(w,h,40,30), p=flat.attributes.position;
  for (let i=0; i<p.count; i++) { // duw het vierkante net in de ronde vorm
    const x=p.getX(i)/(w/2), y=p.getY(i)/(h/2), r=.42, cx=w/2-r, cy=h/2-r; let X=x*w/2, Y=y*h/2; const dx=Math.abs(X)-cx, dy=Math.abs(Y)-cy;
    if (dx>0&&dy>0) { const l=Math.hypot(dx,dy), m=Math.max(dx,dy); X=Math.sign(X)*(cx+dx*m/l); Y=Math.sign(Y)*(cy+dy*m/l); }
    p.setXYZ(i,X,Y,.2*(1-x*x)*(1-y*y));
  }
  g.dispose(); flat.computeVertexNormals(); return flat;
}

export const tvParts=slow(function* () {
  const out={ box:thick(panel(W-.16,H-.16,.72,.08),D-.16,.08,5).translate(0,0,-D/2+.08),face:thick(panel(W-.5,H-.46,.58,.1),.05,.035,3) }; yield;
  Object.assign(out,{ mask:thick(panel(3.4,2.54,.5),.05,.03,3),rim:frameOf(2.72,2.02,.42,.1,.1,.035),glass:glassGeo(2.74,2.04),grill:frameOf(2.76,1.04,.16,.09,.09,.03) }); yield;
  out.trim=bake((g,{ box,disc,ball,rod })=>{
    box(g,'#2c1410',0,.13,0,W-.25,.28,D-.2,.05);
    for (const s of [-1,1]) for (let i=0; i<3; i++) shine(box(g,'#d9a24e',s*(W/2+.012),1.0+i*.13,-.0,.03,.035,D-.5,.01),.8);
    // Sprietantenne op een voetje.
    shine(disc(g,'#2a1c1c',0,H+.17,-.25,.36,.14,.26,28),.7); shine(ball(g,'#3a2624',0,H+.26,-.25,.14),.7);
    for (const s of [-1,1]) { shine(rod(g,'#e8e2d6',[s*.03,H+.28,-.25],[s*1.02,H+1.45,-.4],.017),.9); shine(ball(g,'#e8e2d6',s*1.02,H+1.45,-.4,.04),.9); }
  });
  out.knobs=bake((g,{ disc,ring })=>{ for (const x of [-1.35,-.45,.45,1.35]) { shine(ring(g,'#e0aa55',x,0,.03,.185,.028),.85); shine(disc(g,'#3a1f19',x,0,.08,.165,.17,.145,30),.75).rotation.x=tau/4; } });
  out.slats=Array.from({ length:5 },(_,i)=>thick(panel(.13,1.13,.05),.1,.025,3).translate((i-2)*.52,0,0));
  return out;
});

// Zet het toestel neer met zijn voet op nul. signs: rekentekens tussen de knoppen, alleen op het startscherm.
export function tvSet(parent,kit,{ sky='#c9a27a',signs=false }={}) {
  const { group,mesh,sign }=kit, P=tvParts(), set=group(parent), time={ value:0 }, both=m=>{ m.castShadow=m.receiveShadow=true; return m; };
  const walnut=lacquer({ color:'#8a4a22',dark:'#3a170b',grain:1,sky,key:'kamer' }), burl=lacquer({ color:'#b56a30',dark:'#5a270f',grain:1.15,sky,key:'kamer2' }), black=lacquer({ color:'#1b1212',shine:.7,key:'zwart' });
  both(mesh(set,P.box,walnut,0,H/2+.1,0)); mesh(set,P.face,burl,0,H/2+.13,D/2).receiveShadow=true;
  const front=group(set,0,.1,D/2+.08); mesh(front,P.mask,black,0,3.12,0); mesh(front,P.rim,lacquer({ color:'#c98f3f',dark:'#6b3d12',shine:2.2,roughness:.3,key:'koper' }),0,3.12,.06); const screen=mesh(front,P.glass,picture(time),0,3.12,.1);
  const cloth=new THREE.MeshStandardMaterial({ color:'#e2b56a',roughness:.95 }); cloth.onBeforeCompile=sh=>{ sh.vertexShader='varying vec3 vS;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS=position;'); sh.fragmentShader='varying vec3 vS;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat wv=sin(vS.x*95.)*sin(vS.y*95.),fd=smoothstep(.02,.12,fwidth(vS.x)*20.); diffuseColor.rgb*=.74+.26*mix(wv,0.,fd)+.05*sin(vS.x*17.);'); };
  mesh(front,new THREE.PlaneGeometry(2.86,1.14),cloth,0,.78,.045); mesh(front,P.grill,walnut,0,.78,.03); for (const s of P.slats) mesh(front,s,walnut,0,.78,.05);
  mesh(front,P.knobs,matte({ roughness:.5 }),0,1.62,0); mesh(set,P.trim,matte({ roughness:.55 }),0,-.01,0).castShadow=true;
  if (signs) ['+','−','×','÷'].forEach((m,i)=>sign(front,'#e7c07a',m,-1.35+i*.9,1.62,.17,.19,.035));
  return { set,screen,time };
}