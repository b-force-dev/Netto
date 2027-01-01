/* Een ringmuur van travertijn met precies zoveel bogen als je vraagt. De muur is één gladde ring; de bogen, gangen, zuilen en voegen
   worden per beeldpunt uitgerekend, met echte diepte. Zo blijft hij scherp en licht, van één deurtje tot kant van steen.
   Staand op de grond (een ovaal), of rechtop om een planeet (uWrap = de straal). */
import * as THREE from 'three';
import { AIR } from './oldrome.js';
import { shadows } from './optics.js';
import { tau } from './kit.js';

export const COLS=512, PROF=30;
export function wall(parent,u) {
  const ring=new THREE.DataTexture(new Float32Array((COLS+1)*4),COLS+1,1,THREE.RGBAFormat,THREE.FloatType); ring.minFilter=ring.magFilter=THREE.NearestFilter;
  const v={ uRing:{ value:ring },uProf:{ value:Array.from({ length:PROF },()=>new THREE.Vector2()) },uWrap:{ value:0 },uN:{ value:1 },uP:{ value:60 },uTh:{ value:2 },uTop:{ value:6 },uA:{ value:.6 },uSpr:{ value:1 },uUp:{ value:1 },uLace:{ value:0 },uCol:{ value:.12 },uG:{ value:1 },uGlow:{ value:1 },uBend:{ value:1 },uStreet:{ value:1 },uLift:{ value:0 } }; // uLift: zoveel hoger is de verdieping aan de straat
  const pos=[], idx=[]; for (let k=0; k<PROF-1; k++) for (let e=0; e<2; e++) for (let i=0; i<=COLS; i++) pos.push(i,k+e,k);
  const W=COLS+1; for (let k=0; k<PROF-1; k++) for (let i=0; i<COLS; i++) { const a=k*2*W+i, b=a+W; idx.push(a,a+1,b,b,a+1,b+1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx);
  const HEAD=`uniform sampler2D uRing; uniform vec2 uProf[${PROF}]; uniform float uWrap, uBend;
    vec4 stand(out vec3 wT, out vec3 wU, out vec3 wN, out vec3 wP, out vec2 n2){ vec4 R=texelFetch(uRing,ivec2(int(position.x+.5),0),0); int k=int(position.z+.5); vec2 p=uProf[int(position.y+.5)], d=uProf[k+1]-uProf[k]; n2=length(d)>1e-5?normalize(vec2(d.y,-d.x)):vec2(1.,0.);
      if (uWrap>0.) { wU=vec3(R.x,0.,R.y); wN=vec3(0.,1.,0.); wT=cross(wU,wN); wP=wU*(uWrap+p.y)+wN*p.x; } else { wU=vec3(0.,1.,0.); wN=vec3(R.z,0.,R.w); wT=vec3(R.w,0.,-R.z); wP=vec3(R.x+R.z*p.x,p.y,R.y+R.w*p.x); } float sq=position.x/${COLS}.-.5; return vec4(sq*mix(4.*sq*sq,1.,uBend),p.y,p.x,0.); }\n`;
  const m=new THREE.MeshStandardMaterial({ roughness:.9 }); m.alphaToCoverage=true; m.blending=THREE.CustomBlending; m.blendSrc=THREE.OneFactor; m.blendDst=THREE.ZeroFactor; m.blendSrcAlpha=THREE.OneFactor; m.blendDstAlpha=THREE.OneFactor; shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u,v);
    s.vertexShader=`varying vec3 vT, vU, vN, vW; varying vec4 vC; varying vec2 vF;\n${HEAD}`+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 aT,aU,aN,aP; vec2 aF; vC=stand(aT,aU,aN,aP,aF); vF=aF; vec3 objectNormal=normalize(aN*aF.x+aU*aF.y);').replace('#include <begin_vertex>','vec3 transformed=aP; mat3 M3=mat3(modelMatrix); vT=M3*aT; vU=M3*aU; vN=M3*aN; vW=(modelMatrix*vec4(aP,1.)).xyz;');
    s.fragmentShader=`varying vec3 vT, vU, vN, vW; varying vec4 vC; varying vec2 vF; uniform float uN, uP, uTh, uTop, uA, uSpr, uUp, uLace, uCol, uG, uGlow, uStreet, uLift; vec3 gN, gLight; float gLit;\n${AIR}
      float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float arch(vec2 p, float w, float sill, float spr){ return p.y>spr?length(vec2(p.x,p.y-spr))-w:max(abs(p.x)-w,sill-p.y); }
      void masonry(inout vec4 col){
        float side=vF.x<-.5?-1.:1.; vec3 T=normalize(vT)*side, U=normalize(vU), N=normalize(vN)*side, e=normalize(vW-cameraPosition), r=vec3(dot(e,T),dot(e,U),dot(e,N)), S=vec3(dot(SUN,T),dot(SUN,U),dot(SUN,N));
        float y=vC.y, b=uP/uN, c=vC.x*uN, id=floor(c+.5), x=(c-id)*b*side, floors=(uTop-uLift)/uTh, k=min(max(0.,floor((y-uLift)/uTh)),floor(floors+.999)), th=k<.5?uTh+uLift:uTh, v=k<.5?y:y-uLift-k*uTh, run=vC.x*uP; vec2 px=vec2(fwidth(vC.x)*uP,fwidth(y)); float pix=max(length(px)*.7,1e-4), pb=px.x/b, dist=length(vW-cameraPosition);
        // Travertijn: warme blokken met gaatjes, regenstrepen en stof onderaan.
        vec3 a=texture2D(uGrit,vec2(run,y)*.047).rgb, g=texture2D(uGrit,vec2(run*.55,y*.9)).rga, st=texture2D(uGrit,vec2(run*.83,y*.045+.3)).rgb; float rowH=.29*uG, row=floor(y/rowH), len=.78*uG, bx=run/len+.5*mod(row,2.)+.3*h1(vec2(row,3.)), fine=smoothstep(rowH*.34,rowH*.08,pix);
        vec2 q=vec2(fract(bx)*len,fract(y/rowH)*rowH), ed=min(q,vec2(len,rowH)-q); float tone=h1(vec2(floor(bx),row)), joint=smoothstep(.022*uG+pix*.7,.004,min(ed.x,ed.y))*fine;
        vec3 stone=mix(hex(214.,184.,142.),hex(246.,226.,190.),clamp(.25+.5*a.r+.42*(tone-.5)*fine+.35*(g.y-.5),0.,1.)); stone*=mix(vec3(1.),vec3(.78,.68,.62),smoothstep(.52,.80,st.r*.7+st.g*.4)*.75); stone*=.90+.2*g.z; vec3 bare=stone; stone*=1.-.40*joint; stone*=1.-.22*smoothstep(.62,.8,g.x)*fine;
        vec3 n=vec3((tone-.5)*.10*fine,(h1(vec2(tone,row))-.5)*.08*fine,1.); float lit=1.; vec3 light=vec3(0.); float alpha=1.;
        // Alleen de ingangen aan de straat zijn verlicht; de bogen erboven blijven donker.
        float lamp=mix(1.,k<.5?2.1:.10,uStreet);
        bool face=abs(vF.x)>.9&&(side<0.||vC.z<.05);
        if (face) {
          float on=k<.5?1.:uUp*clamp(floors-k,0.,1.), w=uA*.5*on, sill=k<.5?-9.:.17*uTh, spr=k<.5?uSpr+uLift:sill+uSpr*.80*mix(.6,1.,on), lace=k<.5?step(.96,uLace):step(1.-uLace*1.02,(k+.5)/floors);
          float d=on>.14&&y<uTop+.001?arch(vec2(x,v),w,sill,spr):9., aa=pix*.6, hole=smoothstep(aa,-aa,d);
          // Halfzuilen tussen de bogen, met hun eigen slagschaduw.
          float ox=(abs(x)-b*.5)*sign(x), rc=uCol*(1.+.28*smoothstep(th-.34*uG,th-.30*uG,v)+.28*smoothstep(.15*uG,.11*uG,v)), fc=smoothstep(uCol*.9,uCol*.25,pix)*step(1.5,uN);
          if (abs(ox)<rc) { n.x+=ox/rc*1.35*fc; stone*=1.+.05*fc; } else { float way=ox*-sign(S.x), sh=rc*abs(S.x)/max(S.z,.12); lit*=1.-fc*.85*smoothstep(rc+sh+pix,rc+sh-pix-.02,way)*step(0.,way); stone*=1.-.25*fc*exp(-(abs(ox)-rc)*9./uG); }
          if (uStreet>.5&&k<.5) stone*=mix(.72,.40,clamp(uLift/uTh,0.,1.));
          // De boog van losse stenen.
          float mo=min(.115*uG*min(1.,w/.3),mix(9.,(b*.5-w)*.8,uStreet)); if (d>0.&&d<mo) { vec2 o=v>spr?normalize(vec2(x,v-spr)):vec2(sign(x),0.); float fa=smoothstep(mo*.8,mo*.2,pix), t=d/mo; n.xy+=o*(smoothstep(.65,1.,t)*1.1-smoothstep(.35,.0,t)*.5)*fa; float an=v>spr?atan(x,v-spr)*3.8:v/(.22*uG); stone=mix(stone,stone*1.12*(1.-.3*smoothstep(.40,.5,abs(fract(an)-.5))),fa); }
          // Lijst boven elke verdieping: glans, en schaduw eronder.
          float cy=th-v, band=.14*uG, fb=smoothstep(band*1.2,band*.3,pix)*step(y,uTop+.02); if (cy<band) n.y+=mix(-.55,.7,smoothstep(.2,.9,1.-cy/band))*fb; float drop=.15*uG*clamp(S.y/max(S.z,.15),0.,3.); lit*=1.-.8*fb*smoothstep(band+drop+pix,band+drop-pix,cy)*step(band,cy); stone*=1.-.28*fb*exp(-max(cy-band,0.)*7./uG)*step(band,cy);
          if (d<aa) {
            // Kijk naar binnen: dagkant, gewelf, vloer of de gang erachter.
            vec2 p=vec2(clamp(x,-w*.999,w*.999),v); float deep=.72*uG, tm=deep/max(-r.z,1e-3), tj=((r.x>0.?w:-w)-p.x)/(abs(r.x)<1e-4?1e-4:r.x); vec3 nn=vec3(0.,0.,1.); float kind=0.;
            if (tj<tm&&tj>0.&&p.y+r.y*tj<spr) { tm=tj; nn=vec3(-sign(r.x),0.,0.); kind=1.; }
            vec2 pv=vec2(p.x,p.y-spr); float A=dot(r.xy,r.xy), B=dot(pv,r.xy), Q=B*B-A*(dot(pv,pv)-w*w); if (Q>0.) { float tv=(-B+sqrt(Q))/max(A,1e-5); if (tv>0.&&tv<tm&&p.y+r.y*tv>=spr) { tm=tv; nn=vec3(-normalize(pv+r.xy*tv),0.); kind=1.; } }
            float fl=max(sill,0.); if (r.y<0.) { float tf=(fl-p.y)/r.y; if (tf>0.&&tf<tm) { tm=tf; nn=vec3(0.,1.,0.); kind=1.; } }
            vec3 h=vec3(p,0.)+r*tm; float sun=0.; if (S.z>.02&&kind>.5) { vec2 o=h.xy-S.xy*(h.z/S.z); sun=smoothstep(.03,-.03,arch(o,w,sill,spr))*step(0.,dot(nn,S)); }
            float in2=-h.z/deep, seed=h1(vec2(id,k)+7.), fl2=.8+.2*sin(uTime*(3.+3.*seed)+seed*50.); vec3 warm=vec3(1.,.47,.15)*uGlow*lamp*(.45+.75*seed)*fl2; vec3 rs=bare*mix(.96,.40,in2)*(kind>.5?1.:.0), rl; rl=warm*.26*in2*in2*mix(.4,1.,max(0.,dot(nn,normalize(vec3(0.,.2,-1.)))+.6));
            if (kind<.5) { float up=(h.y-fl)/(spr+w-fl); rs=hex(44.,24.,20.); rl=warm*(.035+.42*exp(-dot(vec2((h.x)/w,(up-.12)*2.1),vec2((h.x)/w,(up-.12)*2.1))*1.5)); }
            if (uStreet>.5&&k<.5) { rs*=.45; rl=rl*.6+vec3(1.,.33,.045)*(.42+.50*uGlow*exp(-2.2*max(0.,(h.y-fl)/(spr+w-fl)-.25)))*(.85+.15*fl2); sun*=.15; } else if (uStreet>.5) { rs*=.42; sun*=.5; } stone=mix(stone,rs,hole); n=mix(n,nn,hole); lit=mix(lit,sun,hole); light=rl*hole; if (kind<.5) alpha=1.-hole*lace;
          }
          // Te klein om te zien: het gemiddelde van muur en gat.
          float full=clamp(2.*w*(spr-max(sill,0.)+.78*w)/(b*th),0.,1.)*step(y,uTop), far=smoothstep(mix(.15,k<.5?.26:.10,uStreet),mix(.42,k<.5?.52:.27,uStreet),max(pb,px.y/uTh)); full=mix(full,min(.85,full*1.75),uStreet); float open=full*clamp(1.15-.36*uG*length(r.xy)/max(abs(r.z),.05)/max(w,.01),.12,1.); if (far>0.) { vec3 mean=mix(stone,mix(hex(74.,46.,36.),stone*vec3(.40,.33,.34),lace),full); stone=mix(stone,mean,far); light=mix(light,uStreet>.5?(k<.5?vec3(1.,.33,.045)*mix(1.15,.62,clamp(uLift/uTh,0.,1.))*full:vec3(0.)):vec3(1.,.47,.15)*uGlow*.07*open*(1.-lace),far); n=mix(n,vec3(0.,0.,1.),far); alpha=mix(alpha,1.-open*lace*.9,far); lit=mix(lit,1.-.35*full,far); }
        } else if (abs(vF.x)>.9) { float t=abs(fract(run/(.17*uG))-.5), f=smoothstep(.09*uG,.02*uG,pix); stone*=1.-.35*smoothstep(.22,.30,t)*f; }
        col=vec4(stone*1.02,alpha); gN=normalize(T*n.x+U*n.y+N*n.z); if (!face) gN=normalize(normalize(vN)*vF.x+U*vF.y); gLit=lit; gLight=light; }\n`+s.fragmentShader
      .replace('#include <color_fragment>','masonry(diffuseColor);').replace('#include <normal_fragment_maps>','normal=normalize(mat3(viewMatrix)*gN);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gLight;')
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse*=gLit; reflectedLight.directSpecular*=gLit;').replace('#include <opaque_fragment>','outgoingLight=haze(outgoingLight,vW);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey=()=>'arcade';
  const depth=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking }); depth.onBeforeCompile=s=>{ Object.assign(s.uniforms,v); s.vertexShader=HEAD+s.vertexShader.replace('#include <begin_vertex>','vec3 aT,aU,aN,aP; vec2 aF; stand(aT,aU,aN,aP,aF); vec3 transformed=aP;'); }; depth.customProgramCacheKey=()=>'arcadediepte';
  const mesh=new THREE.Mesh(g,m); mesh.customDepthMaterial=depth; mesh.frustumCulled=false; mesh.castShadow=mesh.receiveShadow=true; parent.add(mesh);
  return { mesh,v,ring,
    // De doorsnede: plint, muur, lijsten op de eerste verdiepingen, kroonlijst en de binnenkant.
    profile(H,th,g,thick) { const P=v.uProf.value; let i=0; const put=(o,y)=>P[i++].set(o,Math.min(y,H)); put(.20*g,0); put(.20*g,.16*g); put(.05*g,.24*g); put(0,.26*g);
      for (let k=1; k<=4; k++) { const y=k*th+v.uLift.value, on=y<v.uTop.value+.02?1:0, q=on?y:H-.62*g; put(0,q-.13*g*on); put(.15*g*on,q-.05*g*on); put(.15*g*on,q); put(0,q+.03*g*on); }
      put(0,H-.5*g); put(.14*g,H-.36*g); put(.14*g,H-.24*g); put(.30*g,H-.12*g); put(.30*g,H); put(-thick,H); put(-thick,0); while (i<PROF) put(-thick,0); } };
}
/* Vult de ring van een ovaal: punt en richting naar buiten, op gelijke afstanden langs de muur. De telling begint bij de plek die op (0,0) ligt. */
const M=1440, sum=new Float64Array(M+1);
export function oval(w,A,B,D,near) { // D: richting van de lange as (weg van de kijker); near: hoe ver de voorste punt van (0,0) ligt
  const front=D[0]>0?[-D[1],D[0]]:[D[1],-D[0]], cos0=-Math.max(0,A-near)/A, f0=Math.acos(cos0), cx=-A*cos0, cy=-B*Math.sin(f0), C=[D[0]*cx+front[0]*cy,D[1]*cx+front[1]*cy]; sum[0]=0;
  const at=f=>[A*Math.cos(f),B*Math.sin(f)]; let [px,py]=at(f0); for (let i=1; i<=M; i++) { const [x,y]=at(f0+i/M*tau); sum[i]=sum[i-1]+Math.hypot(x-px,y-py); px=x; py=y; }
  const P=sum[M], d=w.ring.image.data, bend=1; w.v.uBend.value=bend; let j=0; const half=COLS/2; for (let q=0; q<COLS; q++) { const q0=((q+half)%COLS)/COLS-.5, q1=q0*(bend+(1-bend)*4*q0*q0), s=(q1<0?q1+1:q1)*P; while (j<M-1&&sum[j+1]<s) j++; const f=f0+(j+(s-sum[j])/Math.max(1e-9,sum[j+1]-sum[j]))/M*tau, [x,y]=at(f), nx=Math.cos(f)/A, ny=Math.sin(f)/B, l=Math.hypot(nx,ny), k=(q+half)%COLS;
    const v=[C[0]+D[0]*x+front[0]*y,C[1]+D[1]*x+front[1]*y,(D[0]*nx+front[0]*ny)/l,(D[1]*nx+front[1]*ny)/l]; d.set(v,k*4); if (k===0) d.set(v,COLS*4); }
  w.ring.needsUpdate=true; w.v.uP.value=P; return { P,C,D,front };
}
// De plek bij deel s (-.5 .. .5) van de omtrek, o naar buiten.
export function spot(w,s,o,out) { const q=(s-Math.floor(s+.5)+.5)*COLS, i=Math.min(COLS-1,Math.floor(q)), f=q-i, d=w.ring.image.data, a=i*4, m=k=>d[a+k]+(d[a+4+k]-d[a+k])*f; out.nx=m(2); out.nz=m(3); out.x=m(0)+out.nx*o; out.z=m(1)+out.nz*o; return out; }
export function circle(w,R,H) { const d=w.ring.image.data; for (let q=0; q<=COLS; q++) { const a=(.5-q/COLS)*tau; d.set([Math.sin(a),Math.cos(a),0,0],q*4); } w.ring.needsUpdate=true; w.v.uWrap.value=R; w.v.uP.value=tau*(R+H*.3); }
