// De bar van een Amerikaans eethuis rond 1967, op een zomeravond: glanzend blad met chroom, een lange ruit met neon eromheen, rode banken en buiten de laatste zon. Maten in centimeters, het blad ligt op nul.
import * as THREE from 'three';
import { join, orb, place, wire } from '../clay.js';
import { NEON, tasty } from './cheeseburger.js';
import { rgb, turned } from './confection.js';

export const GROUND=-105, REAR=-330, TIP=-36;
/* De avond buiten: lucht, tafelbergen, een weg en een lichtmast. d is een richting; dezelfde lucht hangt later boven de parkeerplaats. */
export const DUSK=`vec3 dusk(vec3 d){ float h=max(d.y,0.); vec3 c=mix(hex(255.,150.,78.),hex(238.,84.,104.),smoothstep(0.,.07,h)); c=mix(c,hex(126.,58.,140.),smoothstep(.04,.18,h)); c=mix(c,hex(44.,38.,112.),smoothstep(.14,.36,h)); c=mix(c,hex(14.,16.,52.),smoothstep(.32,.90,h));
    float a=atan(d.x,-d.z), w=texture2D(uGrit,vec2(a*.35,h*2.6+.1)).r*.6+texture2D(uGrit,vec2(a*.9,h*7.)).g*.4; c=mix(c,hex(255.,128.,120.),smoothstep(.50,.72,w)*smoothstep(.30,.05,h)*.75); return c; }
  float mesa(float a,float s){ float b=floor(a*3.1+s), f=fract(a*3.1+s), r=fract(sin(b*12.98+s)*437.5), w=.16+.22*fract(r*7.3); return (.022+.075*r)*step(.28,r)*smoothstep(w+.16,w,abs(f-.5))*(1.-.10*texture2D(uGrit,vec2(a*2.,s)).b)+.008*texture2D(uGrit,vec2(a*.6,s*.3)).r; }\n`;
const plain=(U,body,o={},head='')=>{ const m=new THREE.MeshStandardMaterial({ roughness:.5,...o }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U); s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader='varying vec3 vP; uniform sampler2D uGrit;\n'+NEON+head+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 more=vec3(0.);\n'+body).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=more;'); }; m.customProgramCacheKey=()=>'eethuis'+body.length; return m; };

export function lunchcounter(U) {
  const all=new THREE.Group(), add=(g,m,x=0,y=0,z=0,cast=false)=>{ const o=new THREE.Mesh(g,m); o.position.set(x,y,z); o.castShadow=cast; o.receiveShadow=true; all.add(o); return o; };
  // Het blad: roomwit met boemerangetjes, en daarin wazig het neon van de ruit.
  const slab=plain(U,`{ vec2 p=vP.xz/5.6, id=floor(p), f=fract(p)-.5; float h=fract(sin(dot(id,vec2(12.98,78.23)))*4375.5), a=h*6.283; f=mat2(cos(a),-sin(a),sin(a),cos(a))*(f+.12*vec2(h-.5,fract(h*7.)-.5)); float e=fwidth(p.y)*.8+.006, k=smoothstep(e,-e,length(f)-.25)*smoothstep(-e,e,length(f-vec2(0.,.15))-.24); vec3 tone=h<.33?hex(238.,120.,130.):h<.66?hex(70.,176.,180.):hex(240.,186.,96.);
      diffuseColor.rgb=mix(hex(116.,168.,164.),tone,k*.85)*(.93+.10*texture2D(uGrit,vP.xz*.02).r); vec3 v=normalize(vP-cameraPosition), r=vec3(v.x,-v.y,v.z); float t=(${REAR}.-vP.z)/min(-.05,r.z), y=vP.y+r.y*t, x=vP.x+r.x*t, f0=.03+.50*pow(1.-clamp(-v.y,0.,1.),4.), s=6.+.02*t;
      vec3 w=mix(hex(255.,140.,90.),hex(84.,56.,140.),smoothstep(-20.,50.,y))*.75*smoothstep(-34.,-14.,y)*smoothstep(62.,46.,y); w+=hex(255.,54.,150.)*uBuzz*1.7*exp(-pow((y-62.)/s,2.))+hex(60.,214.,255.)*1.3*exp(-pow((y-72.)/s,2.)); w*=.75+.25*smoothstep(-.35,.35,sin(x*.052)); more+=w*f0; }`,{ roughness:.34 });
  add(new THREE.PlaneGeometry(620,90).rotateX(-Math.PI/2).translate(0,0,TIP+45),slab);
  // De verre rand in chroom met drie groeven, en eronder de zijkant.
  const steel=tasty(U,{ roughness:.35 }), chrome=(g)=>[g,'#8f93a6',{ gloss:1 }]; const edge=[]; for (const [y,z,r] of [[.12,TIP,.42],[-.9,TIP-.35,.55],[-2.1,TIP-.35,.55],[-3.3,TIP-.35,.55]]) edge.push(chrome(new THREE.CylinderGeometry(r,r,620,10,1).rotateZ(Math.PI/2).translate(0,y,z)));
  add(new THREE.PlaneGeometry(620,105).translate(0,GROUND/2,54.2),plain(U,`{ vec2 q=vec2(vP.x/21.,vP.y/21.); float a=abs(fract(q.x+q.y)-.5), b=abs(fract(q.x-q.y)-.5); diffuseColor.rgb=hex(120.,124.,150.)*(.45+.9*(a+b)); more+=hex(255.,60.,150.)*uBuzz*.55*exp(vP.y/16.)+hex(60.,200.,255.)*.30*exp(-(vP.y+105.)/14.); }`,{ roughness:.4 })); edge.push(chrome(new THREE.CylinderGeometry(1.5,1.5,620,10,1).rotateZ(Math.PI/2).translate(0,-1.3,54.2)));
  // Banken, tafels en krukken: rood leer met een witte bies.
  const seat=(x,z,w,h,d)=>[[new THREE.CapsuleGeometry(d/2,h-d,5,14).scale(w/d,1,1).translate(x,GROUND+h/2+20,z),'#c4182c',{ gloss:.62 }],[new THREE.CapsuleGeometry(4,h-d-8,4,10).scale(1,1,.5).translate(x,GROUND+h/2+20,z+d/2),'#ffe9d6',{ gloss:.4 }]];
  for (let i=-3; i<=3; i++) { const x=i*150+30; edge.push(...seat(x-46,-262,30,92,30),...seat(x+46,-262,30,92,30)); edge.push([new THREE.BoxGeometry(66,3,86).translate(x,-32,-268),'#e9e2d2',{ gloss:.7 }],chrome(new THREE.BoxGeometry(67,2.2,87).translate(x,-32.2,-268)),[new THREE.CylinderGeometry(4,5,70,10).translate(x,-68,-268),'#8f93a6',{ gloss:.9 }],
    [new THREE.CylinderGeometry(3,3.4,10,12).translate(x-9,-25.4,-292),'#b3202a',{ gloss:.7 }],[new THREE.CylinderGeometry(3,3.2,9,12).translate(x+4,-26,-296),'#f3c23c',{ gloss:.6 }]); }
  add(join(edge),steel,0,0,0,true);
  // De vloer: zwart en wit geblokt, met het neon erin.
  add(new THREE.PlaneGeometry(1500,560).rotateX(-Math.PI/2).translate(0,GROUND,REAR+278),plain(U,`{ vec2 q=vP.xz/30.; float k=mod(floor(q.x)+floor(q.y),2.); diffuseColor.rgb=mix(hex(24.,22.,34.),hex(226.,214.,206.),k)*.8; more+=(hex(255.,60.,150.)*uBuzz*(.5+.5*sin(vP.x*.02))+hex(70.,190.,255.)*(.5-.5*sin(vP.x*.02)))*.10*smoothstep(-60.,-300.,vP.z); }`,{ roughness:.4 }));
  // De achterwand met de lange ruit. Alles buiten staat in dezelfde tekening: lucht, bergen, weg en een lichtmast met pijl.
  const wall=new THREE.Mesh(new THREE.PlaneGeometry(1500,420),new THREE.ShaderMaterial({ uniforms:U,vertexShader:'varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',fragmentShader:`varying vec3 vP; uniform sampler2D uGrit; ${NEON} ${DUSK}
    float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
    void main(){ vec2 p=vec2(vP.x,vP.y-14.); vec3 v=normalize(vP-cameraPosition); float soft=1.6; vec3 c=mix(hex(58.,24.,56.),hex(34.,16.,48.),smoothstep(-60.,120.,vP.y)); float rib=abs(fract(vP.x/14.)-.5); if (vP.y<-34.) c=mix(hex(86.,88.,104.),hex(150.,150.,168.),smoothstep(.1,.5,rib))*.42; c+=hex(255.,60.,150.)*.10*uBuzz*exp(-abs(vP.y-70.)/40.);
      float in_=smoothstep(soft,-soft,box(p,vec2(640.,42.),12.)); { vec3 d=normalize(vec3(vP.x*.0022+v.x*.35,(vP.y+10.)*.0052,-1.)); vec3 o=dusk(d); float a=d.x*1.2, m=mesa(a,3.); o=mix(o,hex(92.,40.,92.),smoothstep(m+.006,m-.006,d.y)); m=mesa(a*1.6+2.,8.)*.55; o=mix(o,hex(48.,22.,62.),smoothstep(m+.006,m-.006,d.y)); vec3 g=mix(hex(104.,50.,76.),hex(36.,22.,50.),smoothstep(0.,-.10,d.y)); o=mix(o,g,smoothstep(.004,-.004,d.y));
        for (int i=0;i<9;i++){ float k=float(i), x=-330.+k*83.+20.*sin(k*3.), t=fract(.02*uTime*(mod(k,2.)*2.-1.)+k*.37)*900.-450.; o+=(mod(k,2.)<.5?hex(255.,220.,160.):hex(255.,60.,50.))*.9*exp(-(pow((vP.x-t)/2.6,2.)+pow((vP.y+15.)/2.2,2.))); o+=hex(255.,190.,120.)*.5*exp(-(pow((vP.x-x)/1.6,2.)+pow((vP.y+9.-3.*sin(k*5.))/1.6,2.))); } 
        vec2 s=vP.xy-vec2(118.,18.); float post=smoothstep(1.6,.4,abs(s.x-26.))*step(s.y,20.); o=mix(o,hex(30.,16.,44.),post); float b=box(s,vec2(27.,11.),4.); o=mix(o,hex(60.,20.,60.),smoothstep(1.,-1.,b)); o+=hex(255.,210.,120.)*1.5*smoothstep(1.7,.3,abs(b)); for (int i=0;i<4;i++){ float k=float(i), y=s.y-5.5+k*3.6; o+=hex(80.,220.,255.)*.9*smoothstep(1.,.2,abs(y))*step(abs(s.x+3.*k*.6),18.-k*3.); }
        o*=.96; float bar=smoothstep(2.2,1.2,abs(mod(vP.x+75.,150.)-75.)); o=mix(o,hex(150.,140.,160.)*.6,bar); c=mix(c,o,in_); }
      float e=box(p,vec2(650.,51.),18.), f=box(p,vec2(660.,61.),24.); c+=hex(255.,50.,145.)*uBuzz*(1.5*smoothstep(1.9,.8,abs(e))+.55*exp(-abs(e)/7.))+hex(255.,214.,236.)*.9*uBuzz*smoothstep(.9,.2,abs(e)); c+=hex(50.,200.,255.)*(1.4*smoothstep(1.9,.8,abs(f))+.45*exp(-abs(f)/7.))+hex(214.,246.,255.)*.9*smoothstep(.9,.2,abs(f));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })); wall.position.set(0,GROUND+210,REAR); all.add(wall);
  // Plafond met hanglampen, voor de smalle strook.
  add(new THREE.PlaneGeometry(1500,560).rotateX(Math.PI/2).translate(0,150,REAR+278),new THREE.MeshStandardMaterial({ color:'#4a2a50',roughness:.8 }));
  { const L=[], G=[]; for (let i=-3; i<=3; i++) { const x=i*150+30; L.push([place(turned(6,22,j=>{ const p=[[13,0],[12.6,3],[10,7.5],[6,10.5],[2,12],[0,12.4]][j]; return [...p,rgb('#d3283a'),.8]; }),x,84,-262),null],[new THREE.CylinderGeometry(.4,.4,56,6).translate(x,122,-262),'#2a1a30']); G.push([orb(x,86.5,-262,7,3.5,7),'#fff']); } add(join(L),steel); add(join(G),new THREE.MeshBasicMaterial({ color:new THREE.Color(1.5,1.05,.6) })); }

  /* ---------- wat er op de bar staat ---------- : servetten van chroom, ketchup en mosterd, en een milkshake met een kers. Ze schuiven opzij voor een hoop centen. */
  const left=new THREE.Group(), right=new THREE.Group(), stuff=(g,o,x,z,r=0)=>{ const m=new THREE.Mesh(g,steel); m.position.set(x,0,z); m.rotation.y=r; m.castShadow=m.receiveShadow=true; o.add(m); return m; }, spin=(P,sides,c,gl)=>turned(P.length,sides,j=>[P[j][0],P[j][1],rgb(P[j][2]||c),P[j][3]??gl]);
  stuff(join([[new THREE.BoxGeometry(9.6,13.4,7.2).translate(0,7.4,0),'#8f93a6',{ gloss:1 }],[new THREE.BoxGeometry(7,10.4,7.4).translate(0,7.4,0),'#f4ece0'],[new THREE.BoxGeometry(10.6,1.1,8.2).translate(0,.55,0),'#8f93a6',{ gloss:1 }],[new THREE.CylinderGeometry(3.6,3.6,9.7,20,1,false,0,Math.PI).rotateX(Math.PI/2).rotateY(Math.PI/2).translate(0,14,0),'#8f93a6',{ gloss:1 }]]),left,-3,-4,.35);
  const squeeze=c=>spin([[0,0],[3.1,0],[3.3,.5],[3.3,10.5],[3.0,12.2],[2.2,13.2],[2.3,13.5],[2.3,14.4],[1.1,15.4],[.55,18.2],[.3,19],[0,19.1]],28,c,.66); stuff(squeeze('#c81a1e'),left,8,-9); stuff(squeeze('#f2b21c'),left,14.6,-6);
  stuff(join([[spin([[0,0],[4.2,0],[4.3,.5],[1.5,1.6],[1.2,3],[2.4,4.4],[3.4,8],[4.1,14],[4.5,18.6],[4.7,19],[4.4,19.2]],30,'#f6a9b4',.8),null],...Array.from({ length:3 },(_,i)=>[turned(6,30,(j,a)=>{ const p=[[4.3-i*1.15,18.6+i*1.5],[4.5-i*1.2,19.3+i*1.5],[4.2-i*1.2,20.2+i*1.5],[3.2-i*1.0,20.6+i*1.5],[1.6-i*.5,20.7+i*1.5],[0,20.8+i*1.5]][j]; return [p[0]*(1+.06*Math.sin(a*8+i*2)),p[1],rgb('#fff6e6'),.35]; }),null]),[orb(.2,24.9,.2,1.25,1.2,1.25),'#c3132a',{ gloss:.95 }],[wire([[.2,26,.2],[.5,27.6,.1],[1.5,28.8,0]],.09,5,8),'#4a7a26'],[new THREE.CylinderGeometry(.36,.36,17,12).rotateZ(-.22).translate(3.2,23,1.2),'#e8f2f4',{ gloss:.4 }]]),right,2,-5);
  stuff(join([-1,1].map(s=>[place(spin([[0,0],[1.7,0],[1.8,.3],[1.45,5.4],[1.55,5.5,'#a0a4b6',1],[1.5,6.6,'#a0a4b6',1],[1.0,7.3,'#a0a4b6',1],[0,7.5,'#a0a4b6',1]],18,s<0?'#f4f1ea':'#5b4438',.6),s*2.1,0,0),null])),right,-8.4,1,.3);
  all.add(left,right);
  return { all,wall,left,right,slab };
}
