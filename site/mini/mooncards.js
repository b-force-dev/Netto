/* Een menigte op kaartjes. De plaatjes komen van het echte model: zestien houdingen, één keer getekend in hetzelfde licht. Elk kaartje werpt een lange maanschaduw. */
import * as THREE from 'three';
import { HEX } from './optics.js';
import { POSES, troupe, suit } from './spacesuit.js';
import { SUN } from './moonplain.js';

const SIZE=1536, SIDE=2.9, FOOT=.30, TILT=.20; // kaartje van SIDE bij SIDE meter; de voeten staan FOOT boven de onderrand
export const CELLS=POSES.length;
const F=v=>v.toFixed(4);
export function crowdCards(root,most) {
  const g=new THREE.InstancedBufferGeometry(), at=new THREE.InstancedBufferAttribute(new Float32Array(most*4),4).setUsage(THREE.DynamicDrawUsage), look=new THREE.InstancedBufferAttribute(new Float32Array(most*2),2).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('aAt',at); g.setAttribute('aLook',look); g.instanceCount=0;
  const u={ uSheet:{ value:null },uGlobe:{ value:0 },uTurn:{ value:new THREE.Vector4(0,0,0,1) } }, CELL='vec2 cell(float k,vec2 q){ return (vec2(mod(k,4.),floor(k/4.))+clamp(q,.004,.996))*.25; }', HEAD=`attribute vec4 aAt; attribute vec2 aLook; varying vec2 vQ; varying float vL; uniform float uGlobe; uniform vec4 uTurn; ${CELL} vec3 turn(vec4 k,vec3 v){ return v+2.*cross(k.xyz,cross(k.xyz,v)+k.w*v); }`;
  const face=new THREE.ShaderMaterial({ uniforms:u,alphaToCoverage:true,vertexShader:`${HEAD} void main(){ vec2 c=vec2(position.x-.5,position.y-${F(FOOT/SIDE)})*${F(SIDE)}; vec3 p=aAt.xyz; float s=aAt.w; vL=aLook.y; vQ=cell(aLook.x,position.xy); vec4 e;
      if (uGlobe<.5) { e=viewMatrix*modelMatrix*vec4(p,1.); e.xy+=vec2(c.x,c.y)*s; e.z+=.25*c.y*s; }
      else { p=turn(uTurn,p); vec3 n=normalize(p); e=viewMatrix*modelMatrix*vec4(p,1.); vec3 v=(viewMatrix*vec4(n,0.)).xyz; vec2 up=normalize(mix(vec2(.25*v.x,1.),v.xy*1.2,smoothstep(.62,.93,length(v.xy)))+vec2(.18*sin(aAt.x*91.),.02)); vec2 side=vec2(up.y,-up.x); e.xy+=(side*c.x+up*c.y)*s; e.z+=.02+.5*c.y*s*max(0.,v.z); float lit=dot(n,vec3(${F(-.58)},${F(.46)},${F(.67)})); vL*=length(p)>1.38?1.:smoothstep(-.35,.55,lit)*.95+.07; if (v.z<-.35&&length(p)<1.38) e=vec4(0.,0.,10.,1.); }
      gl_Position=projectionMatrix*e; }`,
    fragmentShader:'varying vec2 vQ; varying float vL; uniform sampler2D uSheet; void main(){ vec4 c=texture2D(uSheet,vQ); float a=clamp((c.a-.45)/max(fwidth(c.a),.02)+.5,0.,1.); if (a<.02) discard; vec3 k=c.rgb/max(c.a,.02); gl_FragColor=vec4(k*k*vL,a);\n#include <colorspace_fragment>\n}' });
  const w=Math.hypot(SUN.x,SUN.z), long=w/SUN.y, D=[-SUN.x/w,-SUN.z/w], dark=new THREE.ShaderMaterial({ uniforms:u,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:`${HEAD} void main(){ vec2 c=vec2(position.x-.5,position.y-${F(FOOT/SIDE)})*${F(SIDE)}*aAt.w; vQ=cell(aLook.x,position.xy); vL=position.y; vec2 d=vec2(${F(D[0])},${F(D[1])}), p=aAt.xz+d*max(c.y,-.2)*${F(long)}+vec2(-d.y,d.x)*c.x*.85; gl_Position=projectionMatrix*viewMatrix*vec4(p.x,aAt.y+.05,p.y,1.); }`,
    fragmentShader:'varying vec2 vQ; varying float vL; uniform sampler2D uSheet; void main(){ float a=texture2D(uSheet,vQ).a; if (vL<.09||a<.02) discard; gl_FragColor=vec4(.020,.024,.060,a*.70); }' });
  const shadow=new THREE.Mesh(g,dark), mesh=new THREE.Mesh(g,face); for (const m of [shadow,mesh]) { m.frustumCulled=false; m.visible=false; root.add(m); } shadow.renderOrder=1;
  return { mesh,
    // Tekent het vel met houdingen. Gebeurt één keer, vlak voor het eerste beeld.
    async bake(r,tints) {
      if (u.uSheet.value) return; const t=new THREE.WebGLRenderTarget(SIZE,SIZE,{ samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter }), s=new THREE.Scene(), cam=new THREE.OrthographicCamera(-SIDE/2,SIDE/2,SIDE/2,-SIDE/2,.1,20), one=troupe(s,1,{ cast:false,material:suit({ bake:true }) }); t.texture.anisotropy=4; u.uSheet.value=t.texture;
      const sky=new THREE.HemisphereLight('#8fa2e8','#8b8798',.75), key=new THREE.DirectionalLight('#fff4e2',4.1), rim=new THREE.DirectionalLight('#7fa6ff',.9); key.position.copy(SUN).multiplyScalar(5); rim.position.set(6,4,-6); s.add(sky,key,rim); const mid=SIDE/2-FOOT; cam.position.set(0,mid+Math.sin(TILT)*8,Math.cos(TILT)*8); cam.lookAt(0,mid,0); cam.updateMatrixWorld(); one.show(1);
      const old=r.getRenderTarget(), clear=r.getClearColor(new THREE.Color()).clone(), alpha=r.getClearAlpha(); await r.compileAsync(s,cam); r.setRenderTarget(t); r.setClearColor(0,0); r.clear(); const auto=r.autoClear; r.autoClear=false; t.scissorTest=true; const c=SIZE/4, YAW=[.2,.7,-.5,-1.05,.55,-.35,.2,-.6,.5,1.0,1.25,-1.1,.3,-2.5,.2,-.95];
      for (let i=0; i<CELLS; i++) { const x=(i%4)*c, y=Math.floor(i/4)*c; t.viewport.set(x,y,c,c); t.scissor.set(x,y,c,c); r.setRenderTarget(t); one.put(0,0,0,0,YAW[i],POSES[i](i*1.3+.4),tints[i*3%8]); one.show(1); r.render(s,cam); }
      r.autoClear=auto; r.setRenderTarget(old); r.setClearColor(clear,alpha); one.kit.forEach(m=>m.dispose());
    },
    put(i,x,y,z,s,k,l) { at.setXYZW(i,x,y,z,s); look.setXY(i,k,l); },
    mode(parent,globe) { u.uGlobe.value=globe?1:0; parent.add(shadow,mesh); shadow.userData.off=!!globe; },
    turn(q) { u.uTurn.value.copy(q); },
    show(n) { g.instanceCount=n; mesh.visible=n>0; shadow.visible=n>0&&!shadow.userData.off; at.needsUpdate=look.needsUpdate=true; } };
}
