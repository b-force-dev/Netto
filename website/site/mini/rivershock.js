// Ontladingen van een sidderaal: vertakte bliksem die uit zijn lijf schiet. Alles is licht: een witte kern met een blauwe gloed eromheen.
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { HEX, dome } from './optics.js';

const MOST=80, SMALL=46, PARTS=18, TWIG=6, TWIGS=3, CAP=MOST*(PARTS+TWIGS*TWIG)+SMALL*5;
// Donker rivierwater met een groene zweem van boven. uFlash: hoe hard de bliksem het water verlicht.
const WATER=`${HEX} uniform float uFlash, uTime; vec3 heaven(vec3 d){ float h=d.y*1.6+.5; vec3 c=mix(hex(4.,16.,40.),hex(10.,64.,104.),smoothstep(.1,1.05,h)); c+=hex(70.,190.,200.)*.35*smoothstep(.6,1.3,h)*(.7+.3*sin(d.x*19.+uTime*.3)*sin(d.x*7.-uTime*.2));
  float r=length(d.xy-vec2(.02,-.22)); return c+mix(hex(40.,120.,255.),hex(170.,150.,255.),smoothstep(.6,1.,uFlash))*uFlash*(.15+.9*exp(-r*r*6.)); }`;

/* spot(u,hoek,plek,richting) geeft een punt op het lijf met de richting naar buiten. */
export function discharge(parent,root,spot,away) {
  const u={ uFlash:{ value:0 },uTime:{ value:0 } }; dome(root,WATER,u);
  const g=new THREE.InstancedBufferGeometry(), q=new THREE.PlaneGeometry(2,2), from=new THREE.InstancedBufferAttribute(new Float32Array(CAP*4),4), to=new THREE.InstancedBufferAttribute(new Float32Array(CAP*4),4), tone=new THREE.InstancedBufferAttribute(new Float32Array(CAP*2),2);
  g.index=q.index; g.attributes.position=q.attributes.position; g.setAttribute('from',from); g.setAttribute('to',to); g.setAttribute('tone',tone); g.instanceCount=0;
  // Elk stukje is een streep die naar de kijker draait. De sterkste telt, zodat de knikken niet oplichten.
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,
    vertexShader:`attribute vec4 from, to; attribute vec2 tone; varying vec2 q; varying float len, thick; varying vec2 vTone; void main(){ vec3 a=(modelViewMatrix*vec4(from.xyz,1.)).xyz, b=(modelViewMatrix*vec4(to.xyz,1.)).xyz; vec2 d=b.xy-a.xy; len=max(length(d),1e-4); d/=len; float w=mix(from.w,to.w,position.y*.5+.5), r=w*11.;
      vec3 p=mix(a,b,position.y*.5+.5); p.xy+=vec2(-d.y,d.x)*position.x*r+d*position.y*r; q=vec2(position.x*r,(position.y*.5+.5)*len+position.y*r); thick=w; vTone=tone; gl_Position=projectionMatrix*vec4(p,1.); }`,
    fragmentShader:`varying vec2 q, vTone; varying float len, thick; ${HEX} void main(){ float d=length(vec2(q.x,q.y-clamp(q.y,0.,len)))/thick, core=smoothstep(1.25,.55,d), glow=pow(max(0.,1.-d/11.),2.4); vec3 c=mix(hex(60.,150.,255.),hex(176.,120.,255.),vTone.y)*glow*.95+vec3(.90,.97,1.)*core; gl_FragColor=vec4(c*vTone.x,1.);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; m.renderOrder=6; parent.add(m);
  const P=V(), D=V(), S=V(), A=V(), B=V(), T=V(), E=V(); let n=0;
  const piece=(a,b,wa,wb,light,hue)=>{ if (n>=CAP) return; from.setXYZW(n,a.x,a.y,a.z,wa); to.setXYZW(n,b.x,b.y,b.z,wb); tone.setXY(n++,light,hue); };
  // Een hoekige lijn: grote zwaaien met kleinere knikken erop. Onderweg splitsen zijtakken af.
  function bolt(seed,start,dir,long,thick,parts,light,hue,twigs) {
    S.crossVectors(away,dir).normalize(); const side=S.clone(), way=dir.clone(), jag=k=>{ const s=k/parts; return ((rnd(seed+k*1.7)-.5)*.13+(rnd(seed+Math.floor(k/3)*5.1+40)-.5)*.17*(.4+s))*Math.min(1,k*.6)*long; }, at=(k,out)=>out.copy(start).addScaledVector(way,long*k/parts).addScaledVector(side,jag(k)), w=k=>thick*(1-.72*k/parts), forks=[];
    for (let i=0; i<twigs; i++) forks.push(2+Math.floor(rnd(seed+i*9+3)*(parts-6)));
    at(0,A); for (let k=0; k<parts; k++) { at(k+1,B); piece(A,B,w(k),w(k+1),light,hue); A.copy(B); }
    forks.forEach((k,i)=>{ const s=at(k,V()), turn=(rnd(seed+i*13)<.5?-1:1)*(.45+.55*rnd(seed+i*7)); bolt(seed+i*31+200,s,way.clone().multiplyScalar(Math.cos(turn)).addScaledVector(side,Math.sin(turn)),long*(1-k/parts)*(.45+.35*rnd(seed+i)),w(k)*.62,TWIG,light*.8,hue,0); });
  }
  /* n volt: bij elke verdubbeling worden de schichten bijna anderhalf keer zo lang, en er komen er steeds een paar bij. */
  return { uniforms:u, strike(t,volt,on) {
    n=0; const lg=Math.log10(Math.max(1,volt)), long=Math.min(6.5,1.75*(volt/860)**.44), many=Math.min(MOST,7*(volt/860)**.30)*on, tiny=Math.min(SMALL,4+7*lg)*on, hue=clamp((lg-3.5)/4);
    const each=(i,pace)=>{ const c=t?t*pace*(.8+.4*rnd(i*3))+rnd(i*7)*9:0, b=Math.floor(c); return [b,t?c-b:.25]; };
    for (let i=0; i<tiny; i++) { const [b,life]=each(i+500,5), s=Math.min(1,tiny-i); spot(.05+.90*((i*.61803+b*.317)%1),((i*.7549+b*.219)%1)*6.2832,P,D); bolt(i*17+b*3,P,D,(.26+.06*lg)*(.6+.8*rnd(i+b))*s,.016+.0014*lg,5,1-.6*life,hue*rnd(i),0); }
    for (let i=0; i<many; i++) { const [b,life]=each(i,2.3), s=Math.min(1,many-i), w=(i*.61803+.30)%1, a=.55+5.35*w+1.1*(rnd(i*5+b*11)-.5)+(i%5===4&&i>10?Math.PI:0), // de schicht wijst van het midden af, een enkele steekt over
         L=long*(.72+.56*rnd(i*3+b*7))*s*Math.min(1,.35+life*6);
      spot(.05+.91*w,a,P,D); E.set(Math.cos(a),Math.sin(a),0); D.lerp(E,.8).addScaledVector(away,-D.dot(away)).normalize(); T.copy(P); bolt(i*91+b*57,T,D.clone(),L,.013+.0125*Math.sqrt(long)*Math.min(1,(24/many)**.4),PARTS,1-.55*life**2,hue*(.4+.6*rnd(i*5)),TWIGS); }
    g.instanceCount=n; from.needsUpdate=to.needsUpdate=tone.needsUpdate=true; u.uTime.value=t; u.uFlash.value=on*clamp(.02+.055*Math.max(0,lg-1))*(1+.10*Math.sin(t*11)*Math.sin(t*7.3));
  } };
}
