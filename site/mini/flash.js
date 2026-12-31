/* De langste bliksemflits: een zomernacht boven een meer. Eén ontlading kruipt zo lang en zo ver door de lucht als de gok.
   Zonder gok gloeit het alleen diep in de wolken. Nergens geknipper: alles groeit en gloeit rustig. */
import * as THREE from 'three';
import { Water } from '../daybreak.js';
import { V, calm, clamp } from '../worlds.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { farmstead } from './farmstead.js';
import { thunder } from './thunder.js';

const mix=(a,b,k)=>a+(b-a)*k, SPACE=4.35; // vanaf hier (log10) zie je de aarde van buiten
const crawl=l=>.075*10**(.42*l), around=l=>.62*10**((l-SPACE)*.27);

export function flash(root,kit) {
  const scene=root.parent, ground=kit.group(root), space=kit.group(root); space.visible=false;
  scene.background=null; scene.fog=new THREE.Fog('#2c3568',70,1100);
  const storm=thunder(root,ground,space), farm=farmstead(ground), lake=new Water(ground); lake.scene=scene; lake.mesh.renderOrder=-1;
  const [hemi,moon,back]=scene.children.filter(o=>o.isLight); moon.position.set(-6.2,5.5,-1.5).multiplyScalar(6); moon.castShadow=false;
  back.castShadow=true; back.shadow.mapSize.set(1024,1024); back.shadow.bias=-.0006; back.shadow.normalBias=.02; back.shadow.radius=6; Object.assign(back.shadow.camera,{ left:-7,right:7,top:6,bottom:-6,near:1,far:60 }); back.target.position.set(0,.6,-10); back.position.set(2.5,14,-34); scene.add(back.target);
  // Een zachte overgang naar de ruimte, en terug.
  const veil=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:{ k:{ value:0 } },vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'uniform float k; void main(){ gl_FragColor=vec4(.055,.065,.20,k); }' })); veil.frustumCulled=false; veil.renderOrder=99; veil.visible=false; root.add(veil);
  lake.hide.push(veil,...farm.dry);

  const s={ l:-1.4,idle:1,read:0,sun:0,tempt:0,fade:0,far:0 }, P=V(), L=V(); let n=0, first=true, wide=1, warm=0, turn=0;
  scene.onBeforeRender=(r,q,c)=>{
    if (c===lake.eye) { r.shadowMap.autoUpdate=false; return; } // de spiegeling mist spullen en mag de schaduwen dus niet hertekenen
    if (!warm) { warm=1; if (!calm()) { lake.turn=1; lake.busy=true; lake.warm(r,c).then(()=>{ lake.busy=false; }); } }
    if (lake.busy) lake.turn=1;
    storm.cook(r);
    // Vaste plek aan de oever; hoe hoger het vrije stuk beeld, hoe meer lucht en water.
    const tan=Math.tan(c.fov*Math.PI/360), v=c.view?.enabled&&c.view; let w=c.aspect, tall=1; if (v) { const H=v.fullHeight, x=v.fullWidth/2-v.offsetX, y=H/2-v.offsetY; w=2*Math.min(x,v.fullWidth-x)/H; tall=2*Math.min(y,H-y)/H; }
    wide=smooth(.55,1.0,w); const X=tan*w, Y=tan*tall;
    if (!space.visible) { const up=Math.atan(.32*Y), step=mix(3.4,0,smooth(.15,.33,X)); c.position.set(0,1.72+.16*step,step); L.set(0,Math.sin(up),-Math.cos(up)).add(c.position); c.near=.3; c.far=4000; }
    else { const k=smooth(SPACE,6.6,s.l), fit=1/Math.sin(Math.atan(Math.min(X,Y)*.86)); c.position.set(0,mix(-1.05,0,k),mix(2.1,fit,k)); L.set(0,mix(-.02,0,k),mix(.72,0,k)); c.near=.05; c.far=100; }
    c.lookAt(L); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  };
  scene.onAfterRender=(r,q,c)=>{ if (c===lake.eye) r.shadowMap.autoUpdate=true; };
  return { width:4,height:4,dir:[0,.1,1],look:[0,1,0],halo:'#7f78ff',
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; for (const o of scene.children) if (o.isSprite) o.visible=false; }
      const lg=n?Math.log10(n):-1.4, k=glide(dt,2.6), go=(key,to,q=k)=>{ s[key]+=(to-s[key])*q; if (Math.abs(to-s[key])<.0006) s[key]=to; };
      go('l',lg); go('idle',n?0:1); const l=s.l, E=smooth(-.4,3.5,l);
      go('read',n?smooth(1.35,2.5,lg):0,glide(dt,1.8)); go('sun',n?smooth(.7,2.6,lg):0,glide(dt,1.8)); go('tempt',n?smooth(1.5,2.8,lg):0,glide(dt,1.5));
      // Van land naar ruimte gaat via donkerblauw.
      const out=lg>=SPACE&&n>0; if (out!==space.visible) { if (!dt) { space.visible=out; s.fade=0; } else { s.fade=Math.min(1,s.fade+dt*3.2); if (s.fade===1) space.visible=out; } } else if (s.fade) s.fade=Math.max(0,s.fade-dt*2.4); if (!dt) s.fade=0;
      ground.visible=!space.visible; veil.visible=s.fade>0; veil.material.uniforms.k.value=smooth(0,1,s.fade);
      const u=storm.u, front=l<=-1.39?0:crawl(l)*smooth(-1.4,-.4,l); u.uTime.value=t; u.uIdle.value=mix(.45,1,s.idle); u.uSpace.value=space.visible?1:0; u.uFront.value=front;
      if (ground.visible) {
        storm.sky.show(front); storm.sky.uniforms.uWide.value=mix(.020,.030,E); storm.sky.uniforms.uCore.value=mix(.0015,.0012,E); u.uPower.value=mix(1.5,.8,smooth(0,3.2,l)); lake.uniforms.time.value=t*.8; if (!dt) lake.turn=0;
        mood(root,{ sky:mix(.62,2.5,E),skyColor:new THREE.Color('#7f90dc').lerp(new THREE.Color('#d6ccff'),E),groundColor:new THREE.Color('#1b2146').lerp(new THREE.Color('#6d6a8c'),E),key:mix(1.25,.9,E),keyColor:'#b9c8ff',rim:mix(.25,3.6,E),rimColor:'#dcd0ff' });
        scene.fog.color.set('#333d72').lerp(new THREE.Color('#8d86c6'),E); farm.update({ t,glow:E,read:s.read,sun:s.sun,tempt:s.tempt,wide });
      } else {
        const p=storm.planet(), a=around(Math.max(SPACE,l)); p.u.uFront.value=a; p.u.uAll.value=smooth(5,8.6,l); p.net.show(a); p.net.uniforms.uWide.value=mix(.030,.020,smooth(SPACE,7,l)); p.net.uniforms.uCore.value=.0010;
        space.rotation.set(-.12,58*Math.PI/180-.10+(dt?t*.012%6.283:0),0,'XYZ');
      }
    } };
}
