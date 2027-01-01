/* Binnen in een kale cel op een eiland, 's ochtends: de zon valt door de tralies op de vloer. Per jaar staat er één kras in de verf.
   Na duizenden jaren zijn alle muren vol; daarna groeit klimop door het raam, brokkelt de muur af en neemt een bloeiende wei de cel over. */
import * as THREE from 'three';
import { Clay, join, noise, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide, tamed } from './flow.js';
import { tau } from './kit.js';
import { refit } from './narrow.js';
import { HEX, dome, grit, lens } from './optics.js';

// Halve breedte, hoogte, plek van de achterwand, hoogte van de groene verf en het raam. De zon valt per stap naar voren RAY.x opzij en RAY.y omlaag.
const W=3.55, H=6.2, BACK=-3.7, THICK=.42, DADO=3.62, LONG=46, WIN={ x:-1.30,y:4.62,w:1.86,h:1.80 }, RAY=[-.17,-.98], BRICK=[.62,.27], EXACT=2500;
const fx=v=>v.toFixed(4), mix=(a,b,k)=>a+(b-a)*k, edge=a=>1+.13*Math.sin(3*a+1)+.10*Math.sin(7*a+2)+.05*Math.sin(17*a)+.03*Math.sin(31*a);
// Hoe ver een plek op de muur buiten het gat ligt; onder nul is hij weg. Dezelfde som staat in de shader.
const outside=(x,y,grow)=>{ const u=x-WIN.x, v=(y-WIN.y)*1.5; return Math.hypot(u,v)-grow*edge(Math.atan2(u,v)); };
const COMMON=`varying vec3 vP; uniform sampler2D uGrit; uniform float uCount,uSide,uHole,uGreen,uT; uniform vec2 uGrid; uniform vec4 uArea; float relief=0.;
  float h1(float i){ return fract(sin(i*48.15+1.62)*4781.39); }
  float edge(float a){ return 1.+.13*sin(3.*a+1.)+.10*sin(7.*a+2.)+.05*sin(17.*a)+.03*sin(31.*a); }
  float outside(vec2 p,float g){ vec2 q=(p-vec2(${fx(WIN.x)},${fx(WIN.y)}))*vec2(1.,1.5); return length(q)-g*edge(atan(q.x,q.y)); }
  vec2 brick(vec2 p,out vec2 f){ vec2 g=p/vec2(${BRICK}); g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g); f=g-id; id+=.5; id.x-=.5*mod(floor(g.y),2.); return id*vec2(${BRICK}); }
  float stroke(vec2 p,vec2 a,vec2 b,float w,float aa){ vec2 d=b-a; float k=clamp(dot(p-a,d)/dot(d,d),0.,1.), r=length(p-a-d*k); w*=1.-.55*k*k; return 1.-smoothstep(w-aa,w+aa,r); }
  float tally(vec2 p,float id,float left,float aa){ float ink=0.; if (left<.5) return 0.; p.y+=.06*(h1(id)-.5); // vier krassen en een schuine vijfde
    for (int i=0;i<4;i++) { float k=float(i), j=h1(id*8.+k); if (left>k+.5) ink=max(ink,stroke(p,vec2(.2+.18*k+.05*j,.13+.07*j),vec2(.175+.18*k,.83+.06*h1(k+id)),.026,aa)); }
    if (left>4.5) ink=max(ink,stroke(p,vec2(.06,.72),vec2(.9,.25),.028,aa)); return mix(ink,.42,smoothstep(.09,.2,aa)); }
  float sunlit(vec3 p){ float s=p.z-(${fx(BACK-THICK)}); vec2 q=p.xy-vec2(${RAY})*s-vec2(${fx(WIN.x)},${fx(WIN.y)}); float soft=.02+.022*s; vec2 e=vec2(${fx(WIN.w/2)},${fx(WIN.h/2)}), k=smoothstep(-soft,soft,e-abs(q));
    float u=q.x/${fx(WIN.w/5)}, bars=smoothstep(.14-soft*.5,.14+soft*1.9,abs(fract(u)-.5))*smoothstep(.03-soft*.3,.03+soft,abs(q.y-.02)); float all=k.x*k.y*mix(bars,1.,smoothstep(.7,1.1,uHole)); q+=vec2(${fx(WIN.x)},${fx(WIN.y)}); return max(all,uHole>.6?smoothstep(.10,-.25,outside(q,uHole)):0.); }\n`;
const GREENERY='float moss=texture2D(uGrit,vP.xz*.11+vP.yy*.13).r*.6+texture2D(uGrit,vP.xz*.5+vP.y*.4).g*.4;';
const PAINT={
  back:`vec2 at=vP.xy; float a=texture2D(uGrit,at*.05).r, b=texture2D(uGrit,at*.19).g, c=texture2D(uGrit,at*.7).a; vec3 up=mix(hex(196.,184.,158.),hex(226.,214.,188.),a*.6+b*.4), low=mix(hex(66.,112.,100.),hex(92.,142.,126.),a*.6+b*.4);
    float line=at.y-${fx(DADO)}-.03*(b-.5); vec3 paint=mix(low,up,smoothstep(-.012,.012,line)); relief=b*.02+c*.008+.012*smoothstep(-.02,.02,-line);
    float chip=smoothstep(.62,.66,b*.5+a*.3+c*.2+.22*smoothstep(1.3,0.,at.y)-.02)*(1.-.94*smoothstep(-.75,-.45,at.x)*smoothstep(1.0,1.25,at.y)*smoothstep(3.62,3.52,at.y)); paint=mix(paint,hex(196.,184.,162.)*(.85+.2*c),chip); relief-=chip*.012; paint*=1.-.32*smoothstep(1.1,0.,at.y)*(.4+.6*a);
    vec2 v=(at-vec2(uArea.x,uArea.y))*vec2(1.,-1.)/uArea.zw; if (uCount>.5&&v.x>=0.&&v.y>=0.&&v.x<1.&&v.y<1.) { vec2 g=v*uGrid, cell=floor(g); float id=cell.y*uGrid.x+cell.x, s=tally(fract(g),id,uCount-id*5.,clamp(.6*length(fwidth(at))*uGrid.x/uArea.z,.008,.2)); paint=mix(paint,hex(244.,238.,222.),s*.96); relief-=s*.010; }
    vec2 f, m=brick(at,f); if (uHole>.05) { float o=outside(at,uHole+.30)+.35*(b-.5); if (uHole>.3&&outside(m,uHole)<0.) discard; if (o<0.) { vec3 k=mix(hex(142.,78.,62.),hex(186.,112.,84.),h1(m.x*3.+m.y*7.)); float j=min(min(f.x,1.-f.x)*2.3,min(f.y,1.-f.y)); paint=mix(hex(188.,178.,160.),k*(.8+.4*c),smoothstep(.05,.11,j)); relief=.03*smoothstep(.04,.12,j)+.02*c; } else paint*=1.-.35*smoothstep(.16,.0,o); }`,
  core:`vec2 at=vP.xy, f, m=brick(at+vec2(.2,.13),f)-vec2(.2,.13); float c=texture2D(uGrit,at*.7).a; if (uHole<.3||outside(m,uHole-.34)<0.) discard; vec3 k=mix(hex(118.,66.,56.),hex(160.,94.,74.),h1(m.x*5.+m.y*3.)); float j=min(min(f.x,1.-f.x)*2.3,min(f.y,1.-f.y)); vec3 paint=mix(hex(150.,142.,130.),k*(.8+.4*c),smoothstep(.05,.11,j))*.8; relief=.03*smoothstep(.04,.12,j);`,
  side:`vec2 at=vP.zy; float a=texture2D(uGrit,at*.05+.4).r, b=texture2D(uGrit,at*.19+.2).g, c=texture2D(uGrit,at*.7).a; vec3 up=mix(hex(196.,184.,158.),hex(226.,214.,188.),a*.6+b*.4), low=mix(hex(66.,112.,100.),hex(92.,142.,126.),a*.6+b*.4);
    float line=at.y-${fx(DADO)}-.03*(b-.5); vec3 paint=mix(low,up,smoothstep(-.012,.012,line)); relief=b*.02+c*.008+.012*smoothstep(-.02,.02,-line); float chip=smoothstep(.63,.67,b*.5+a*.3+c*.2+.2*smoothstep(1.3,0.,at.y)-.02); paint=mix(paint,hex(196.,184.,162.)*(.85+.2*c),chip); paint*=1.-.32*smoothstep(1.1,0.,at.y)*(.4+.6*a);
    vec2 g=vec2(at.x-(${fx(BACK+.12)}),${fx(DADO-.08)}-at.y)/vec2(.206,.19); if (uSide>.5&&g.x>0.&&g.y>0.&&g.y<16.) { vec2 cell=floor(g); float id=cell.x*16.+cell.y, s=tally(fract(g),id+vP.x,uSide-id*5.,clamp(.6*length(fwidth(at))/.206,.008,.2)); paint=mix(paint,hex(244.,238.,222.),s*.9); }
    vec2 f, m=brick(at,f); float top=${fx(H)}-(uHole-2.2)*1.25*(1.+.4*edge(m.x*1.7))*max(0.,1.-(m.x-(${fx(BACK)}))/8.); if (uHole>2.2) { if (m.y>top) discard; if (m.y>top-.5-.4*b) { vec3 k=mix(hex(142.,78.,62.),hex(186.,112.,84.),h1(m.x*3.+m.y*7.)); float j=min(min(f.x,1.-f.x)*2.3,min(f.y,1.-f.y)); paint=mix(hex(188.,178.,160.),k*(.8+.4*c),smoothstep(.05,.11,j)); } }`,
  floor:`vec2 at=vP.xz; float a=texture2D(uGrit,at*.06).r, b=texture2D(uGrit,at*.23).g, c=texture2D(uGrit,at*.8).a; vec3 paint=mix(hex(104.,104.,112.),hex(146.,142.,142.),a*.6+b*.4)*(.84+.3*c); paint*=1.-.4*smoothstep(.45,.3,abs(texture2D(uGrit,at*.05+.3).b-.0)*3.); relief=c*.012+b*.02;`,
  lawn:`float a=texture2D(uGrit,vP.xz*.06).r, c=texture2D(uGrit,vP.xz*vec2(.9,.35)).a, away=smoothstep(-16.,-40.,vP.z); vec3 paint=mix(hex(96.,132.,58.),hex(168.,186.,98.),a*.6+c*.5); paint=mix(paint,hex(206.,192.,150.),smoothstep(.35,.75,away+.4*(a-.5)));`,
  ceil:`vec2 at=vP.xz; float a=texture2D(uGrit,at*.05).r, b=texture2D(uGrit,at*.2).g; vec3 paint=mix(hex(178.,170.,150.),hex(208.,200.,178.),a*.6+b*.4); vec2 f, m=brick(at*.6,f)/.6; if (uHole>2.&&m.y<${fx(BACK)}+(uHole-2.)*2.3*(1.+.5*(edge(m.x*.9)-1.)*3.)) discard;`,
};
function skin(kind,U) {
  const m=new THREE.MeshStandardMaterial({ roughness:.93,side:kind==='ceil'||kind==='side'?THREE.DoubleSide:THREE.FrontSide,...(kind==='thing'?{ vertexColors:true }:{}) });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U); s.vertexShader='attribute float aGloss; varying vec3 vP; varying float vGloss;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;'+(kind==='thing'?' vGloss=aGloss;':' vGloss=0.;'));
    // Hoeken vangen minder licht; rond het raam en bij de zonnevlek is het lichter.
    s.fragmentShader='varying float vGloss;\n'+HEX+COMMON+s.fragmentShader.replace('#include <color_fragment>',kind==='thing'?`#include <color_fragment>\ndiffuseColor.rgb*=.86+.24*texture2D(uGrit,vP.xy*.6+vP.z).a; float sun=sunlit(vP)*max(0.,dot(normalize(cross(dFdx(vP),dFdy(vP))),normalize(vec3(${-RAY[0]},${-RAY[1]},-1.))))*1.4;`:`${PAINT[kind]}
        float open=smoothstep(1.,5.,uHole), corner=(1.-.42*exp(-vP.y*1.5))*(1.-.42*exp(-(${fx(H)}-vP.y)*1.3)*(1.-open))*(1.-.40*exp(-(${fx(W)}-abs(vP.x))*1.5))*(1.-.30*exp(-abs(vP.z-(${fx(BACK)}))*1.5)*(1.-open)); ${kind==='floor'||kind==='ceil'?'corner/=(1.-.42);':kind==='lawn'?'corner=1.;':''}${kind==='side'?'corner/=.60;':''}${kind==='back'||kind==='core'?'corner/=.70;':''}
        ${kind==='ceil'||kind==='lawn'?'':`{ ${GREENERY} float low=${kind==='floor'?'.42':'.55*smoothstep(2.6,.0,vP.y)'}; float k=smoothstep(1.02-uGreen*low*1.35,1.10-uGreen*low*1.35,moss+.35); paint=mix(paint,mix(hex(58.,92.,44.),hex(122.,150.,70.),texture2D(uGrit,vP.xz*.9+vP.y).a),k*step(.01,uGreen)); }`}
        diffuseColor.rgb=paint*corner; float sun=sunlit(vP)*${kind==='floor'?'1.':kind==='ceil'||kind==='lawn'?'0.':kind==='side'?'(vP.x<0.?.55:0.)':'0.'};`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.3,vGloss);')
      .replace('#include <normal_fragment_maps>',kind==='thing'?'':'{ vec3 sx=dFdx(vViewPosition), sy=dFdy(vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1); vec3 g=sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2); normal=normalize(abs(det)*normal+g*.8); }')
      .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.84,.58)*sun*2.5+vec3(.62,.76,1.)*.30*smoothstep(1.5,5.,uHole));`); };
  m.customProgramCacheKey=()=>'celmuur'+kind; return m;
}

// Buiten: een heldere ochtend boven zee, met de Tafelberg aan de overkant. Alles hangt aan de kijkrichting.
const SKY=HEX+`uniform float uT; uniform sampler2D uGrit;
  vec3 heaven(vec3 d){ float az=atan(d.x,-d.z), y=d.y-.035; vec3 c=mix(hex(244.,232.,208.),hex(150.,198.,232.),smoothstep(-.01,.16,y)); c=mix(c,hex(84.,146.,212.),smoothstep(.12,.55,y)); float k=texture2D(uGrit,vec2(az*.22+uT*.0016,y*1.5)).r*.62+texture2D(uGrit,vec2(az*.7,y*3.4)).g*.38; c=mix(c,vec3(1.,.985,.95),smoothstep(.47,.66,k)*smoothstep(.02,.16,y)*.85);
    float n=texture2D(uGrit,vec2(az*1.1,.3)).r-.5, m=texture2D(uGrit,vec2(az*3.,.7)).g-.5, x=az+.10; float top=.108*smoothstep(-.31,-.20,x)*smoothstep(.27,.17,x)+.006*m; top=max(top,.092*max(0.,1.-abs(x+.36)/.13)+.010*m); top=max(top,.062*max(0.,1.-abs(x-.40)/.13)+.008*m); top=max(top,.020+.02*n-.02*smoothstep(.5,1.2,abs(x)));
    if (y<top) { float g=texture2D(uGrit,vec2(az*2.4,y*5.)).r; c=mix(hex(112.,136.,164.),hex(160.,168.,184.),smoothstep(0.,.11,y)*.7+g*.5); c=mix(c,hex(196.,206.,214.),smoothstep(.03,.0,y)*.6); } c=mix(c,vec3(1.,.99,.96),smoothstep(.40,.62,k*.6+.4*texture2D(uGrit,vec2(az*1.4+uT*.003,y*9.)).g)*exp(-pow((y-.108)/.016,2.))*smoothstep(.30,.12,abs(x+.02)));
    if (y<0.) { float D=-1./min(y,-.004); vec2 w=vec2(az*D,D); float r=texture2D(uGrit,w*vec2(.10,.028)+uT*.004).a*.5+texture2D(uGrit,w*vec2(.03,.010)-uT*.002).r*.5; c=mix(hex(150.,190.,206.),hex(38.,104.,138.),smoothstep(0.,-.20,y)); c*=.86+.30*r; c+=vec3(1.,.95,.82)*smoothstep(.60,.74,r)*exp(-pow((az+.28)*3.,2.))*.5; } return c; }\n`;

/* ---------- wat er in de cel staat ---------- */
const stool=()=>bake((q,{ box,rod,curve,lathe,group })=>{ const g=group(q,-2.45,0,-2.15), S=shine; g.rotation.y=.42; g.scale.setScalar(1.12);
  box(g,'#9a6a40',0,.98,0,1.12,.1,.82,.04); for (const x of [-1,1]) for (const z of [-1,1]) rod(g,'#7f5433',[x*.38,.95,z*.26],[x*.46,0,z*.32],.05); box(g,'#7f5433',0,.42,0,.8,.07,.06);
  S(lathe(g,'#e8ecec',[[0,1.045],[.2,1.045],[.3,1.1],[.31,1.11],[.29,1.115],[.19,1.065],[0,1.062]],32),.7).position.set(-.18,0,.06); lathe(g,'#2b4f8c',[[.3,1.1],[.315,1.112],[.295,1.12]],32).position.set(-.18,0,.06);
  S(lathe(g,'#e8ecec',[[0,1.04],[.125,1.04],[.135,1.06],[.135,1.31],[.12,1.31],[.12,1.07],[0,1.07]],26),.7).position.set(.32,0,-.10); lathe(g,'#2b4f8c',[[.119,1.3],[.128,1.325],[.139,1.3]],26).position.set(.32,0,-.10); S(curve(g,'#e8ecec',[[.45,1.25,-.10],[.54,1.23,-.10],[.54,1.12,-.10],[.45,1.1,-.10]],.018),.7); });
// De slaapmat en de grijze dekens, strak opgerold en gevouwen zoals het moest.
function bedding() {
  const c=new Clay('#8d8a86',.03); for (let i=0; i<3; i++) c.slab([1.75+.03*(i%2),.11+.2*i,-2.55],[2.1-.05*i,.19,1.15],.09,{ c:['#77767c','#8b8a8f','#6d6c74'][i],k:.012 });
  c.rough((x,y,z)=>.03*(noise(x*3,y*5,z*3)-.5)+.012*Math.sin(x*4+z*2+y*9)).paint([1.05,.3,-2.55],[.09,.5,.9],'#c9b9a2',{ soft:.12,power:.85 }).paint([2.45,.3,-2.55],[.09,.5,.9],'#c9b9a2',{ soft:.12,power:.85 });
  const list=[[c.build({ cell:.055,box:[.55,-.02,-3.3,2.95,.8,-1.85],floor:0,shade:.7 })]], roll=new Clay('#c9a469',.02); roll.limb([.98,.9,-2.55],[2.5,.9,-2.5],.27,.27).rough((x,y,z)=>{ const a=Math.atan2(y-.9,z+2.53), r=Math.hypot(y-.9,z+2.53); return x<.8||x>2.68?.018*Math.sin(r*30-a):.009*Math.sin(a*18); });
  for (const x of [1.25,2.22]) list.push([new THREE.TorusGeometry(.285,.018,8,32).rotateY(Math.PI/2).translate(x,.9,-2.53),'#7a4a2c']); list.push([roll.build({ cell:.04,box:[.55,.5,-2.95,2.95,1.3,-2.1],shade:.6 })]); return join(list);
}
const barsUp=()=>join([...Array.from({ length:5 },(_,i)=>{ const x=WIN.x-WIN.w/2+WIN.w*(i+.5)/5; return [new THREE.CylinderGeometry(.052,.052,WIN.h+.1,10).translate(x,WIN.y,BACK-.2),'#30343f',{ gloss:.6 }]; }),[new THREE.CylinderGeometry(.036,.036,WIN.w,8).rotateZ(Math.PI/2).translate(WIN.x,WIN.y+.02,BACK-.2),'#30343f',{ gloss:.6 }]]);
const barsDown=()=>join([[-1.9,-1.2,.5],[-1.2,-1.75,-.35],[-.3,-1.35,.9],[.1,-.55,-.7],[-2.3,-.35,.15]].map(([x,z,a])=>[new THREE.CylinderGeometry(.052,.052,WIN.h,8).rotateZ(Math.PI/2).rotateY(a).translate(x,.06,z),'#8a4a2c']));
const leafShape=()=>{ const s=new THREE.Shape([[0,-.5],[.20,-.44],[.50,-.30],[.36,-.02],[.44,.22],[.18,.20],[0,.55],[-.18,.20],[-.44,.22],[-.36,-.02],[-.50,-.30],[-.20,-.44]].map(p=>new THREE.Vector2(...p))), g=new THREE.ShapeGeometry(s), P=g.attributes.position; for (let i=0; i<P.count; i++) P.setZ(i,.32*Math.abs(P.getX(i))-.10*P.getY(i)); g.computeVertexNormals(); return g; };
const tuft=()=>{ const pos=[], col=[], idx=[], a=new THREE.Color('#3f6b2c'), b=new THREE.Color('#a4c25c'); for (let i=0; i<7; i++) { const t=i/7*tau+.3*(i%3), r=.05+.05*(i%2), h=.42+.38*rnd(i+2), bend=.16+.16*rnd(i+5), n=pos.length/3, x=Math.sin(t)*r, z=Math.cos(t)*r, u=Math.cos(t)*.028, v=-Math.sin(t)*.028; pos.push(x-u,0,z-v,x+u,0,z+v,x+Math.sin(t)*bend*.35-u*.7,h*.6,z+Math.cos(t)*bend*.35-v*.7,x+Math.sin(t)*bend*.35+u*.7,h*.6,z+Math.cos(t)*bend*.35+v*.7,x+Math.sin(t)*bend,h,z+Math.cos(t)*bend); for (const q of [a,a,b,b,b]) col.push(q.r,q.g,q.b); idx.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+3,n+4); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); return g; };
const daisy=()=>{ const L=[[wire([[0,0,0],[.03,.3,.01],[0,.56,.03]],.012,3,4),'#5d8a3c']]; for (let i=0; i<9; i++) L.push([new THREE.CircleGeometry(.5,5).scale(.085,.20,1).translate(0,.13,0).rotateX(-1.15).rotateY(i/9*tau).translate(0,.56,.03),'#ffffff']); L.push([new THREE.SphereGeometry(.062,8,5).scale(1,.6,1).translate(0,.58,.03),'#f0b429']); return join(L); };

/* Klimop: ranken die bij het raam beginnen en over de muren kruipen. Per blad: plek, richting, volgorde. */
function vines() {
  const out=[]; for (let v=0; v<30; v++) { let a=v/30*tau+.2*rnd(v), u=WIN.x+Math.sin(a)*WIN.w*.52, y=WIN.y+Math.cos(a)*WIN.h*.52, dir=a+(rnd(v+3)-.5)*.7, side=0, z=0; const long=60+Math.floor(50*rnd(v*3+1));
    for (let k=0; k<long; k++) { dir+=(rnd(v*97+k)-.5)*.55; const down=.05; if (!side) { u+=Math.sin(dir)*.125; y+=Math.cos(dir)*.115-down*(.4+.6*rnd(k)); if (Math.abs(u)>W-.06) { side=Math.sign(u); z=.05; } } else { z+=.10+.05*rnd(k+v); y+=Math.cos(dir)*.06-down*.5; } if (y<.06||y>H-.08) { dir=Math.PI/2*Math.sign(Math.sin(dir)||1); y=clamp(y,.06,H-.08); }
      for (let j=0; j<2; j++) out.push({ s:side,u:side?z:u,y,j,o:k/long+.15*rnd(v),r:rnd(v*31+k*7+j*3),q:rnd(v*13+k*3+j*17) }); } }
  return out.sort((a,b)=>a.o-b.o).map(l=>({ ...l,p:l.s?V(l.s*(W-.05-.05*l.q),l.y+(l.r-.5)*.24,BACK+l.u+(l.q-.5)*.2):V(clamp(l.u+(l.q-.5)*.26,-W+.05,W-.05),l.y+(l.r-.5)*.24,BACK+.05+.06*l.q) }));
}
let made; const part=(k,f)=>()=>{ made??={}; return made[k]??=f(); }, PARTS=[part('stool',stool),part('bed',bedding),part('up',barsUp),part('down',barsDown),part('leaf',leafShape),part('tuft',tuft),part('daisy',daisy),part('vines',vines)];
export function prisonCell(root,kit,item) {
  PARTS.forEach(f=>f()); const scene=root.parent, { mesh,batch }=kit, [hemi,sun,rim]=scene.children.filter(o=>o.isLight), num=v=>({ value:v });
  const U={ uGrit:num(grit()),uCount:num(0),uSide:num(0),uHole:num(0),uGreen:num(0),uT:num(0),uGrid:num(new THREE.Vector2(1,1)),uArea:num(new THREE.Vector4(0,0,1,1)) };
  hemi.color.set('#dbe8ff'); hemi.groundColor.set('#b59a7c'); hemi.intensity=1.15; sun.color.set('#e6eeff'); sun.intensity=.55; sun.position.set(-2,4,9); rim.color.set('#cfe2ff'); rim.intensity=.5; rim.position.set(3,5,6);
  const pane=new THREE.PointLight('#cfe4ff',11,11,1.5), warm=new THREE.PointLight('#ffcf94',9,8,1.4); pane.position.set(WIN.x,WIN.y-.2,BACK+1.0); warm.position.set(-2.2,.55,.6); root.add(pane,warm);
  dome(root,SKY,{ uT:U.uT,uGrit:U.uGrit });
  // Achterwand met een echt gat, zodat de dikte van de muur te zien is; erachter een kern van baksteen.
  const [a,b,c,d]=[WIN.x-WIN.w/2,WIN.x+WIN.w/2,WIN.y-WIN.h/2,WIN.y+WIN.h/2], outline=()=>{ const s=new THREE.Shape([[-W,0],[W,0],[W,H],[-W,H]].map(p=>new THREE.Vector2(...p))); s.holes.push(new THREE.Path([[a,c],[a,d],[b,d],[b,c]].map(p=>new THREE.Vector2(...p)))); return s; };
  mesh(root,new THREE.ExtrudeGeometry(outline(),{ depth:THICK,bevelEnabled:false }).translate(0,0,BACK-THICK),skin('back',U)); const core=mesh(root,new THREE.ShapeGeometry(outline()).translate(0,0,BACK-.30),skin('core',U));
  const side=skin('side',U), planks=(s,o=0)=>new THREE.PlaneGeometry(LONG,H).rotateY(-s*Math.PI/2).translate(s*(W+o),H/2,BACK+LONG/2); mesh(root,join([[planks(-1),'#fff'],[planks(1),'#fff']]),side);
  mesh(root,new THREE.PlaneGeometry(2*W,LONG).rotateX(-Math.PI/2).translate(0,0,BACK+LONG/2),skin('floor',U)); mesh(root,new THREE.PlaneGeometry(2*W,LONG).rotateX(Math.PI/2).translate(0,H,BACK+LONG/2),skin('ceil',U));
  const lawn=mesh(root,new THREE.PlaneGeometry(90,40).rotateX(-Math.PI/2).translate(0,-.12,BACK-THICK-20),skin('lawn',U));
  const thing=skin('thing',U), sill=mesh(root,new THREE.BoxGeometry(WIN.w+.2,.07,.30).translate(WIN.x,c-.03,BACK+.06),new THREE.MeshStandardMaterial({ color:'#cfc3a6',roughness:.9 })); mesh(root,made.stool,thing); mesh(root,made.bed,thing);
  // Zachte schaduw onder de spullen.
  const metal=matte({ roughness:.5 }), up=mesh(root,made.up,metal), down=mesh(root,made.down,matte({ roughness:.85 }));
  // Tussen elke twee tralies een baan van stof in de zon.
  const dust=new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{ t:U.uT,power:num(1) },vertexShader:'attribute vec2 way; varying vec2 v; varying vec3 q; void main(){ v=way; q=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec2 v; varying vec3 q; uniform float t,power; void main(){ float a=smoothstep(0.,.14,v.x)*smoothstep(1.,.86,v.x)*(1.-.60*v.y)*smoothstep(.0,.35,v.y); a*=.84+.16*sin(q.x*3.+q.z*2.-t*.3)*sin(q.y*2.3+t*.21); gl_FragColor=vec4(vec3(1.,.86,.62)*a*.085*power,1.); }' });
  { const pos=[], way=[], idx=[], z0=BACK-THICK+.3; for (let i=0; i<25; i++) { const x=a+WIN.w*(Math.floor(i/5)+.22+.14*(i%5))/5; for (const [y,k] of [[c,0],[d,1]]) { const s=y/-RAY[1]; pos.push(x,y,z0,x+RAY[0]*s,0,z0+s); way.push(k,0,k,1); } const p=i*4; idx.push(p,p+1,p+2,p+1,p+3,p+2); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('way',new THREE.Float32BufferAttribute(way,2)); g.setIndex(idx); mesh(root,g,dust).renderOrder=4; }
  // Alles wat later groeit of valt.
  const VINE=made.vines, green=batch(root,made.leaf,new THREE.MeshStandardMaterial({ side:THREE.DoubleSide,roughness:.6 }),2200), grass=batch(root,made.tuft,new THREE.MeshStandardMaterial({ vertexColors:true,side:THREE.DoubleSide,roughness:.9 }),760), flowers=batch(root,made.daisy,matte({ roughness:.8,side:THREE.DoubleSide }),130), rubble=batch(root,new THREE.BoxGeometry(BRICK[0]*.62,.20,.27),new THREE.MeshStandardMaterial({ roughness:.95 }),150);
  const PLOT=Array.from({ length:520 },(_,i)=>{ const z=BACK+.15+Math.pow(rnd(i*3+2),1.5)*9, x=(rnd(i*5+1)*2-1)*(W-.12); return { x,z,k:rnd(i*7)*.7+Math.max(0,(z-BACK)/9)*.5,s:.7+.8*rnd(i+4) }; }).filter(p=>!(p.x>.6&&p.x<2.95&&p.z<-1.85)&&!(p.x<-1.8&&p.x>-3.2&&p.z<-1.6)).concat(Array.from({ length:230 },(_,i)=>{ const d=rnd(i*3+7)**1.6*13; return { x:(rnd(i*5+3)*2-1)*(5+d*.8)-.5,z:BACK-.7-d,k:.25+.5*rnd(i*9),s:.8+.6*rnd(i+8) }; })).sort((p,q)=>p.k-q.k);
  const HEAP=Array.from({ length:150 },(_,i)=>{ const x=(rnd(i*3)*2-1)*(W-.35), r=rnd(i*7+2); return { x,z:BACK+.28+r*r*2.6,y:.10+.18*Math.floor(rnd(i*11)*2.2*(1-r)),a:rnd(i*5)*tau,b:(rnd(i+9)-.5)*.7,c:rnd(i*13) }; }).filter(p=>!(p.x>.5&&p.z<-1.8));
  const O=new THREE.Object3D(), see=lens(scene,item,{ near:.1,far:400,room:.97 }); let n=0, first=true, seen='', grown=-1, aim=()=>{}; const s={ l:0,on:0 }; refit(scene,see,()=>aim()); void O;
  return { width:8,height:6,dir:[0,.05,1],look:[0,3,-2],
    set(v) { n=v||0; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), k=glide(dt,7); s.on+=((n?1:0)-s.on)*k; if (Math.abs((n?1:0)-s.on)<.004) s.on=n?1:0; s.l+=(lg-s.l)*(n&&s.on>.02?k:1); if (Math.abs(lg-s.l)<.0015) s.l=lg; U.uT.value=t;
      const l=s.l, count=n?(l===lg?n:Math.round(10**l)):0, age=clamp((l-3.5)/5.5), hole=Math.max(0,age-.16)/.84*5.6;
      // Krassen: rijen op de groene verf naast de baan zonlicht, waar de verf heel is, steeds fijner; daarna de zijmuren tot voorbij de kijker.
      const back=Math.round(tamed(count,EXACT,EXACT+1)), lay=()=>{ const slim=smooth(1.05,.55,see.wide), key=back+'/'+count+'/'+slim.toFixed(2); if (key===seen) return; seen=key; const groups=Math.max(1,Math.ceil(back/5)), x0=mix(-.34,-.30,slim), w=mix(W-.12,2.0,slim)-x0, h=2.25, wide=back>260, A=wide?[mix(-W+.12,-2.4,slim),DADO-.08,mix(2*W-.24,4.4,slim),DADO-1.25]:[x0,DADO-.20,w,h]; let q=mix(.96,.80,slim); while (Math.floor(A[2]/q)*Math.floor(A[3]/(q*.92))<groups) q*=.98; const cols=Math.floor(A[2]/q), rows=Math.ceil(groups/cols); U.uCount.value=back; U.uGrid.value.set(cols,rows); U.uArea.value.set(A[0],A[1],cols*q,rows*q*.92); U.uSide.value=Math.max(0,Math.min(18000,(count-EXACT)*.5)); };
      U.uHole.value=hole; U.uGreen.value=smooth(0,.7,age); const broken=hole>.9; up.visible=sill.visible=!broken; down.visible=broken; core.visible=hole>.3; lawn.visible=hole>.3; dust.uniforms.power.value=1-.75*smooth(.6,3,hole); hemi.intensity=mix(1.15,1.7,smooth(1,5,hole)); warm.intensity=mix(9,3,smooth(1,4,hole)); sun.intensity=mix(.55,.9,smooth(1,5,hole));
      if (Math.abs(age-grown)>.004||(age===0||age===1)&&age!==grown) { grown=age; const reach=smooth(0,.55,age)*1.2; let m=0; green.update(age?VINE.length:0,(o,i)=>{ const v=VINE[i], z=clamp((reach-v.o)*9)*((v.s?true:outside(v.p.x,v.p.y,hole+.34)>0)&&!(v.s&&hole>2.2&&v.p.y>H-(hole-2.2)*2.0*Math.max(0,1-v.u/8)-.3)?1:0); m++; o.position.copy(v.p); o.rotation.set((v.r-.5)*1.1-.25,(v.s?-v.s*Math.PI/2:0)+(v.q-.5)*1.2,Math.PI+(v.r*7%1-.5)*2.2); o.scale.setScalar(z*(.15+.13*v.q)+1e-5); return ['#3f6d35','#4f8240','#6c9a4a','#2f5a30'][Math.floor(v.r*4)]; }); void m;
        const g=smooth(.12,1,age); grass.update(age>.1?PLOT.length:0,(o,i)=>{ const p=PLOT[i], z=clamp((g*1.35-p.k)*4)*p.s; o.position.set(p.x,0,p.z); o.rotation.y=i*2.1; o.scale.setScalar(z+1e-5); return ['#ffffff','#e6f0c8','#cfe6b0'][i%3]; }); flowers.update(age>.3?Math.min(130,PLOT.length>>2):0,(o,i)=>{ const p=PLOT[i*4+1], z=clamp((g*1.25-p.k-.12)*4); o.position.set(p.x+.1,0,p.z+.05); o.rotation.set((rnd(i)-.5)*.3,i*1.3,(rnd(i+7)-.5)*.3); o.scale.setScalar(z*(.75+.5*rnd(i+3))+1e-5); return ['#ffffff','#ffffff','#ffe9a0','#f3c1d8'][i%4]; });
        const fall=smooth(.18,.75,age); rubble.update(broken?HEAP.length:0,(o,i)=>{ const p=HEAP[i], z=p.c<fall?1:0; o.position.set(p.x,p.y,p.z); o.rotation.set(p.b,p.a,p.b*.6); o.scale.set(z*(.7+.5*rnd(i))+1e-5,z+1e-5,z+1e-5); return ['#b0705a','#9c5c4a','#cbbfa6','#a8654f'][i%4]; }); }
      aim=()=>{ lay(); see.used=0; const slim=smooth(1.05,.55,see.wide), thin=smooth(.62,.36,see.wide), R=mix(3.5,2.15,slim), L=mix(3.5,2.55,slim); see.turn=mix(.13,.05,slim)+.015*Math.sin(t*.12); see.tilt=mix(.045,.02,slim); see.put(-L,.35,BACK); see.put(R,.35,BACK); see.put(-L,mix(5.7,5.9,thin),BACK); see.put(R,5.7,BACK); see.put(.6,-.05,mix(1.2,2.0,slim)); }; aim();
    } };
}
prisonCell.pieces=PARTS;
