// Neptunus op zijn baan om de zon. Elke aarde op die baan is één jaar bij ons.
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { blotTexture } from '../studio.js';
import { follow, mood } from './growth.js';
import { tamed } from './flow.js';
import { farGlow } from './backdrop.js';
import { tau } from './kit.js';

const SUN=new THREE.Vector3(-.72,.42,.56).normalize();
const RX=5.1, RZ=6.6, START=.86, BIG=2.05, MOST=900;
const at=(a,out=0,y=0)=>[Math.sin(a)*(RX+out),y,Math.cos(a)*(RZ+out)-1.2];
// Wolkenkaart: alleen op het startscherm, met rekentekens als witte wolkjes.
function marks() {
  const c=document.createElement('canvas'); c.width=1024; c.height=512; const x=c.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,1024,512);
  x.strokeStyle='#fff'; x.lineCap='round'; x.lineWidth=15; x.filter='blur(3px)';
  const bar=(a,b,u,v)=>{ x.beginPath(); x.moveTo(a-u,b-v); x.lineTo(a+u,b+v); x.stroke(); };
  for (const o of [0,512]) { bar(o+90,214,30,0); bar(o+90,214,0,30); bar(o+225,318,27,27); bar(o+225,318,27,-27); bar(o+372,226,30,0); bar(o+452,330,30,-11); bar(o+452,358,30,-11); }
  const m=new THREE.CanvasTexture(c); m.wrapS=THREE.RepeatWrapping; m.anisotropy=4; return m;
}
const NOISE=`float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fbm(vec3 p){ return .5*n3(p)+.27*n3(p*2.1+3.)+.15*n3(p*4.3+7.)+.08*n3(p*8.7+1.); }`;
// De kaart van de planeet wordt één keer getekend; daarna kost hij bijna niets meer.
function planetMap(signs) {
  const target=new THREE.WebGLRenderTarget(1536,768,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,wrapS:THREE.RepeatWrapping,colorSpace:THREE.SRGBColorSpace,depthBuffer:false,anisotropy:4});
  const paint=new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, uniforms:{ map:{value:signs?marks():null} },
    vertexShader:'varying vec2 vUv2; void main(){ vUv2=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader:`varying vec2 vUv2; uniform sampler2D map; ${NOISE}
      void main(){
        float u=vUv2.x*6.2831853, v=(1.-vUv2.y)*3.14159265; vec3 p=vec3(-cos(u)*sin(v),cos(v),sin(u)*sin(v));
        float lat=p.y, turb=fbm(vec3(p.x*2.2,p.y*7.,p.z*2.2)+20.), fine=fbm(vec3(p.x*4.,p.y*26.,p.z*4.)+50.), band=lat+.09*(turb-.5);
        // Van diep kobalt bij de polen naar helder azuur, met zachte banden.
        vec3 c=mix(vec3(.008,.06,.42),vec3(.02,.17,.78),.5+.5*sin(band*11.+.8)); c=mix(c,vec3(.07,.40,.96),smoothstep(.25,.95,.5+.5*sin(band*6.3-1.2))*.62); c=mix(c,vec3(.006,.035,.26),smoothstep(.6,.98,abs(lat))*.8);
        c*=.86+.3*fine;
        // De donkere vlek met een witte wolkenrand.
        vec3 s=normalize(vec3(-.16,-.20,.95)), d=p-s; float e=length(vec2(d.x*.95+d.z*.3,d.y*2.1))+.05*(turb-.5), on=step(0.,dot(p,s));
        c=mix(c,vec3(.004,.022,.17),on*smoothstep(.40,.25,e)*.9);
        float rim=on*smoothstep(.07,.0,abs(e-.44))*smoothstep(-.02,-.16,d.y)*smoothstep(.3,.62,fbm(p*vec3(5.,9.,5.)+4.));
        // Sliertige cirruswolken, langs de breedtegraad getrokken.
        float wisp=fbm(vec3(p.x*2.6,p.y*30.,p.z*2.6)+9.), where=smoothstep(.13,.0,abs(lat-.34))+smoothstep(.09,.0,abs(lat+.58))+.8*smoothstep(.06,.0,abs(lat-.08));
        float cloud=smoothstep(.53,.68,wisp)*where*smoothstep(.42,.62,fbm(p*vec3(2.4,3.,2.4)+31.))+rim;
        ${signs?'cloud=max(cloud,texture2D(map,vUv2).r*.92*(.72+.5*fine));':''}
        gl_FragColor=vec4(mix(c,vec3(.86,.94,1.),clamp(cloud,0.,1.)*.88),1.);
      }` });
  const scene=new THREE.Scene(), quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),paint); quad.frustumCulled=false; scene.add(quad);
  return { texture:target.texture, draw(gl) { const old=gl.getRenderTarget(); gl.setRenderTarget(target); gl.render(scene,new THREE.Camera()); gl.setRenderTarget(old); } };
}
function planet(map) {
  return new THREE.ShaderMaterial({ uniforms:{ sun:{value:SUN}, map:{value:map} },
    vertexShader:'varying vec3 vN,vV; varying vec2 vUv2; void main(){ vUv2=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:`varying vec3 vN,vV; varying vec2 vUv2; uniform vec3 sun; uniform sampler2D map;
      void main(){ vec3 n=normalize(vN), c=texture2D(map,vUv2).rgb; float l=dot(n,sun), light=smoothstep(-.28,.75,l), f=pow(1.-max(0.,dot(n,normalize(vV))),2.6);
        gl_FragColor=vec4(c*(.035+1.35*light)+vec3(.06,.26,.95)*f*(.1+.95*smoothstep(-.35,.6,l)),1.);
        #include <colorspace_fragment>
      }` });
}
const haze=()=>new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.BackSide, blending:THREE.AdditiveBlending, uniforms:{sun:{value:SUN}},
  vertexShader:'varying vec3 vN,vV; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader:'varying vec3 vN,vV; uniform vec3 sun; void main(){ float f=pow(max(0.,-dot(vN,vV))*2.4,2.2); gl_FragColor=vec4(vec3(.05,.2,.8)*f*(.1+.8*smoothstep(-.4,.7,dot(vN,sun))),1.); }' });
function earthSkin() {
  const c=document.createElement('canvas'); c.width=256; c.height=128; const x=c.getContext('2d'); x.fillStyle='#1f62d8'; x.fillRect(0,0,256,128);
  const blob=(a,b,r,s,q)=>{ x.beginPath(); x.ellipse(a,b,r,r*s,q,0,tau); x.fill(); };
  x.fillStyle='#4fae62'; for (const q of [[52,40,22,.75,.4],[70,80,13,1.7,.2],[140,56,17,1.4,0],[176,36,34,.55,.1],[214,88,14,.7,0]]) blob(...q);
  x.fillStyle='#d8bd77'; blob(138,46,11,.6,0); x.fillStyle='#ffffff'; x.fillRect(0,0,256,8); x.fillRect(0,119,256,9); x.globalAlpha=.75; for (let i=0; i<26; i++) blob(rnd(i)*256,14+rnd(i+9)*100,9+rnd(i+4)*14,.22,(rnd(i+2)-.5)*.5);
  const m=new THREE.CanvasTexture(c); m.colorSpace=THREE.SRGBColorSpace; return m;
}
export function neptune(root,kit,item) {
  mood(root,{sky:.75,key:3.4,rim:1.2,skyColor:'#b9c6ff',groundColor:'#20285c',keyColor:'#fff0cf',from:[-7,5,6]});
  const { group,mesh,batch,flat }=kit, glow=farGlow(root), all=group(root), walk=follow(4);
  // Sterren ver weg.
  const stars=new THREE.BufferGeometry(), sp=[], sc=[]; for (let i=0; i<260; i++) { sp.push((rnd(i)-.5)*74,(rnd(i+500)-.5)*52,-24-rnd(i+900)*8); const v=.25+.75*rnd(i+77)**3; sc.push(v,v*.96,v*(.9+.2*rnd(i+3))); }
  stars.setAttribute('position',new THREE.Float32BufferAttribute(sp,3)); stars.setAttribute('color',new THREE.Float32BufferAttribute(sc,3));
  root.add(new THREE.Points(stars,new THREE.PointsMaterial({size:2.1,sizeAttenuation:false,vertexColors:true,transparent:true,depthWrite:false})));
  const line=new THREE.CatmullRomCurve3(Array.from({length:90},(_,i)=>new THREE.Vector3(...at(i/90*tau))),true);
  mesh(all,new THREE.TubeGeometry(line,260,.012,5,true),new THREE.MeshBasicMaterial({color:'#8f9cf0',transparent:true,opacity:.6}));
  const shine=(size,color,opacity)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:blotTexture(),color,opacity,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); s.scale.setScalar(size); s.position.set(0,0,-1.2); all.add(s); return s; };
  mesh(all,new THREE.SphereGeometry(.46,32,22),flat('#fff3c4'),0,0,-1.2); const halo=shine(5.2,'#ff9d2e',.62); shine(2.1,'#ffdf85',.95);
  const skin=new THREE.MeshStandardMaterial({map:earthSkin(),roughness:.55,emissive:'#1b3f86',emissiveIntensity:.35}), home=mesh(all,new THREE.SphereGeometry(1,24,16),skin); home.scale.setScalar(.13);
  // De reus zelf, met zijn ijle ringen.
  const giant=group(all,...at(START)), tilt=group(giant); tilt.rotation.set(-.17,0,-.36);
  const chart=planetMap(item.signs), face=mesh(tilt,new THREE.SphereGeometry(BIG,96,64),planet(chart.texture)); let drawn=null;
  face.onBeforeRender=gl=>{ if (drawn!==gl) { drawn=gl; chart.draw(gl); } }; mesh(giant,new THREE.SphereGeometry(BIG*1.09,64,40),haze());
  for (const [r,w,o] of [[1.3,.01,.45],[1.38,.03,.14],[1.45,.013,.6]]) { const m=mesh(tilt,new THREE.RingGeometry(BIG*r-w,BIG*r+w,160).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#a9bcff',transparent:true,opacity:o*.75,side:THREE.DoubleSide,depthWrite:false})); m.renderOrder=2; }
  const beads=batch(all,new THREE.SphereGeometry(1,16,11),skin,MOST);
  return {
    width:12.2,height:9.2,dir:[1.0,4.1,10],look:[.75,-.35,0],halo:'#6f7cff',
    set(n) { walk.set(tamed(n,420,MOST)); },
    update(t,dt) {
      glow();
      const n=walk.step(dt), total=Math.max(1,walk.want), rows=Math.min(6,Math.ceil(total/190)), gap=.47, size=Math.max(.062,Math.min(.2,30*rows/total*.36));
      face.rotation.y=.12+.3*Math.sin(t*.1);
      const e=t*1.1; home.position.set(Math.sin(e)*1.45,0,Math.cos(e)*1.8-1.2); home.rotation.y=t;
      halo.scale.setScalar(5.2+.12*Math.sin(t*1.3));
      // De eerste aarde ligt vlak na Neptunus, de laatste er vlak voor: één hele ronde.
      beads.update(Math.ceil(n),(o,i)=>{ const a=START+gap+(tau-2*gap)*(total>1?i/(total-1):.5), row=i%rows-(rows-1)/2; o.position.set(...at(a,row*size*2.3,rows>1?(rnd(i)-.5)*size*1.4:0)); o.scale.setScalar(size*Math.min(1,Math.max(.01,n-i))); o.rotation.set(.3,t*.5+i*1.3,.2); return '#ffffff'; });
      all.rotation.y=.02*Math.sin(t*.25);
    },
  };
}
