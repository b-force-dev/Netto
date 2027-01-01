// Hoe breed is de Mona Lisa? Het doek is zo breed als de gok. Klein als een postzegel verdringt iedereen zich ervoor; groot hangt hij aan een paleis, staat hij over de stad, en ten slotte naast de aarde.
// Tussen ongeveer 14 centimeter en 4,5 meter staat er niets naast waar je een maat aan kunt aflezen: alleen een lege zaal die zelf een beetje meegroeit.
import * as THREE from 'three';
import { V, clamp } from '../worlds.js';
import { slow } from '../slow.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { grit, lens } from './optics.js';
import { dark } from './viewpoint.js';
import { earthBall } from './planets.js';
import { HIGH, OUT, TALL, daylit, frames, masterpiece } from './masterpiece.js';
import { MIDDLE, longhall } from './longhall.js';
import { bend, lookers } from './lookers.js';
import { bigcity, crowd, morning } from './bigcity.js';

const lg=Math.log10, NEAR=lg(8), ALONE=lg(14), DOOR=lg(480), GLOBE=7.3, mix=(a,b,k)=>a+(b-a)*k, W3=3, EARTH=6.371e8;
// De breedte in beeld, op een beeld van ongeveer tien hoog.
const inside=l=>l<=NEAR?mix(.36,.52,l/NEAR):l<ALONE?.52:.52*10**((l-ALONE)*.67);
export function painting(root,kit,item) {
  dark(root); const scene=root.parent, { group }=kit, num=v=>({ value:v }), sun=V(-.5,.62,.6).normalize(), U={ uGrit:num(grit()),uTime:num(0),uOpen:num(0),uSpace:num(0),uZoom:num(1) }; scene.background=new THREE.Color('#0e2a33');
  const hemi=new THREE.HemisphereLight('#dfeef4','#8d9a96',1.1), key=new THREE.DirectionalLight('#fff6e6',2.2); scene.add(hemi,key,key.target); key.castShadow=true; key.shadow.mapSize.set(2048,2048); key.shadow.bias=-.0004; key.shadow.normalBias=.03; key.shadow.radius=4;
  const art=masterpiece(U,kit,item.signs); root.add(art.all); const hall=longhall(U); root.add(hall.all); let folk=null, out=null, globe=null; const skin=daylit(U);
  const guests=()=>folk??=(()=>{ const f=lookers(skin), g=group(root); g.add(f.all); return { ...f,g }; })(), city=()=>out??=(()=>{ const c=bigcity(U), sky=morning(root,U); root.add(c.all,c.ground); return { ...c,sky }; })(), planet=()=>globe??=(()=>{ const g=group(root), b=earthBall(g,1,sun,U.uTime,.52); return { g,b }; })();
  const see=lens(scene,item,{ near:.5,far:3000,room:.96 }), s={ l:lg(120),on:0 }; let n=0, first=true;
  return { width:6,height:8,dir:[0,0,1],look:[0,MIDDLE,0],
    set(v) { n=v||0; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; if (n) s.l=lg(Math.max(1,n)); }
      const go=(k,to,speed,e=.002)=>{ s[k]+=(to-s[k])*glide(dt,speed); if (Math.abs(to-s[k])<e) s[k]=to; }; go('l',n?lg(Math.max(1,n)):lg(120),4.2); go('on',n?1:0,4.5); U.uTime.value=t; const l=s.l, slim=smooth(1.0,.5,see.wide), outside=l>DOOR+1e-4&&n>0;
      hall.all.visible=!outside; if (out||outside) { city().all.visible=out.ground.visible=outside&&l<GLOBE; out.sky.visible=outside; } U.uOpen.value=outside?1:0; const close=!outside&&n>0?smooth(ALONE,NEAR,l):0; if (folk||close>0) guests().g.visible=close>0; if (globe||outside&&l>=GLOBE) planet().g.visible=outside&&l>=GLOBE; see.used=0; const put=see.put, c=key.shadow.camera;
      if (!outside) {
        const w=mix(4.4,inside(l),s.on), y=MIDDLE; art.all.scale.setScalar(w); art.all.position.set(0,y,.05+.03*w+.24*smooth(2.2,3.2,w)*s.on); art.rim.scale.z=1; hall.all.position.set(0,0,0); const zoom=10**(close*1.12); hall.all.scale.setScalar(zoom); hall.all.position.y=y*(1-zoom); hall.beams.visible=close<.5; U.uZoom.value=zoom; U.uPic.value.set(0,y,w/2,w*HIGH/2);
        if (close>0) { const S=w/10**l; folk.g.scale.setScalar(S*10); folk.g.position.set(0,y,0); folk.move(t,1-smooth(0,.8,close),smooth(NEAR,0,l)); }
        hemi.intensity=1.05; hemi.color.set('#dfeef4'); hemi.groundColor.set('#8d9a96'); key.color.set('#fdf8ee'); key.intensity=2.0; key.position.set(-7,y+13,11); key.target.position.set(0,y-.6,0); const q=mix(1,.5,close); Object.assign(c,{ left:-13*q,right:13*q,top:11*q,bottom:-9*q,near:1,far:40 });
        see.turn=.05*Math.sin(t*.13)+.02; see.tilt=mix(.035,.055,s.on)*(1-close); const hold=mix(TALL*w*1.05,Math.max(4.55,TALL*w*1.05),s.on), side=mix((.5+OUT)*w*1.04,Math.max(mix(5.2,mix(1.95,4.3,close),slim),(.5+OUT)*w*1.04),s.on); put(-side,y,0); put(side,y,0); put(0,mix(y-hold,-.7,s.on*(1-close)),mix(.2,2,s.on*(1-close))); put(0,mix(y+hold,Math.max(y+hold,10),s.on*(1-close)),.2); see.near=1; see.far=300;
      } else {
        const w=W3, S=w/10**l, m=S*100, height=TALL*2*w, high=clamp(20.5-height/m,0,99)*m, y=high+TALL*w; art.all.scale.setScalar(w); art.rim.scale.z=mix(1,.4,smooth(3.2,4.2,l)); art.all.position.set(0,y,.10+(l<3.4?-.9*m*0:0)); const g=smooth(5.9,GLOBE,l), h=smooth(GLOBE,8.6,l); U.uSpace.value=smooth(6.4,7.1,l); U.uPic.value.set(0,y,w/2,w*HIGH/2);
        if (l<GLOBE) { out.people(); out.all.scale.setScalar(m); out.near.visible=l<5; out.town.visible=l<5.9; out.folk.visible=l<4.3; for (const f of out.folk.children) f.castShadow=l<3.4; out.blocks.castShadow=l>3.5; U.uMetre.value=m; U.uFoot.value.set((.5+OUT)*w/m*1.02+50,-46,.10*w/m*art.rim.scale.z+46,0); if (l<3.6) U.uFoot.value.x=0; }
        else { const R=EARTH*S; planet().g.scale.setScalar(R); globe.g.position.set(0,-R*(1-.004*h),0); globe.b.sync(); globe.b.all.rotation.set(1.5,0,t*.004); }
        hemi.intensity=mix(1.15,.55,h); hemi.color.set('#cfe4f6'); hemi.groundColor.set('#b8a98c'); key.color.set('#fff0d6'); key.intensity=mix(3.1,2.8,h); key.position.set(-14,y+18,17); key.target.position.set(0,y*.4,0); const r=mix(12,16,g); Object.assign(c,{ left:-r,right:r,top:r,bottom:-r,near:1,far:70 });
        see.turn=mix(-.20,-.12,h)+.03*Math.sin(t*.11); see.tilt=mix(mix(.045,.13,smooth(2.9,4.6,l)),mix(.16,.05,h),g); const side=Math.max((.5+OUT)*w*1.05,mix(3.6,2.4,slim)*(1-h),l<3.4?mix(17*m,7*m,slim):0); put(-side,y,0); put(side,y,0); put(0,Math.max(y+TALL*w*1.04,l<3.6?42*m:0),l<3.6&&42*m>y+TALL*w?-8*m:0); put(0,mix(-.35,-.8,g),1.5); if (l<3.4) put(0,0,Math.min(6,17*m)); if (l>=GLOBE) { const R=EARTH*S; if (R<14) { put(-R*1.05,-R,0); put(R*1.05,-R,0); put(0,-2*R*mix(.5,1.03,smooth(10,3,R)),0); } } see.near=.4; see.far=6000;
      }
      c.updateProjectionMatrix();
    } };
}
painting.pieces=[frames,...bend,...crowd];
