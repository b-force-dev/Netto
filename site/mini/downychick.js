/* Een keizerspinguïn met zijn pasgeboren kuiken op de voeten. Het kuiken weegt de gok: een pluisje op een teen, een mus, een echt kuiken,
   zo groot als pa, en daarna staat pa op háár voeten, tot ze boven de ijsbergen uitkomt en de aarde uitbroedt.
   Zonder gok hangt de buikplooi dicht en piept er alleen wat dons onderuit. Maten in decimeters. */
import * as THREE from 'three';
import { V, clamp } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { dome, grit, lens } from './optics.js';
import { SKY, SUN, crowd, drift, polarAir, shore } from './polarshore.js';
import { chick, colony, emperor, emperorPieces, tuft } from './emperor.js';
import { earthBall } from './planets.js';

const mix=(a,b,k)=>a+(b-a)*k, SPACE=7.35;
// Hoe lang het kuiken is bij log10 van het gewicht. Tussen ruwweg vijftig gram en vijf kilo loopt het rustig op: overal een geloofwaardig kuiken.
const TALL=[[0,.20],[.7,.42],[1.3,.63],[1.78,1.02],[2.5,2.15],[3.2,3.60],[3.65,4.7],[4.0,6.6],[4.3,10.5],[4.6,17],[5,32],[5.5,60],[6.2,190],[7,600],[7.4,1000]];
const tall=(()=>{ const X=TALL.map(p=>p[0]), Y=TALL.map(p=>Math.log(p[1])), d=X.slice(1).map((x,i)=>(Y[i+1]-Y[i])/(x-X[i])), m=X.map((_,i)=>i?i<d.length?2/(1/d[i-1]+1/d[i]):d.at(-1):d[0]); return l=>{ l=clamp(l,0,X.at(-1)); let i=0; while (i<d.length-1&&l>X[i+1]) i++; const h=X[i+1]-X[i], t=(l-X[i])/h, a=t*t*t, b=t*t; return Math.exp((2*a-3*b+1)*Y[i]+(a-2*b+t)*h*m[i]+(3*b-2*a)*Y[i+1]+(a-b)*h*m[i+1]); }; })();

export function* downyChick(root,kit,item) {
  const scene=root.parent, u=polarAir(); dome(root,SKY,{ uTime:u.uTime,uGrit:u.uGrit,uSpace:u.uSpace }); scene.fog=null;
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight), land=kit.group(root), space=kit.group(root); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0005; sun.shadow.radius=4; scene.add(sun.target);
  yield* shore(land,u); yield; colony(land,u,crowd()); yield; const snow=drift(land,u), dad=emperor(root,u); yield; const kid=chick(root,u), puff=tuft(dad.all), time=u.uTime, ball=earthBall(space,1.62,SUN,time); yield;
  const see=lens(scene,item,{ near:.2,far:90000,room:.94 }), put=(x,y,z)=>see.put(x,y,z), D=V(), K=V(); let n=0, first=true, out=null, range=0; const s={ l:2.6,open:0 };
  return { width:7,height:6,dir:[.5,.1,1],look:[0,5,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=n?Math.log10(Math.max(1,n)):Math.min(s.l,2.6), k=glide(dt,3.8); s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0008) s.l=lg; s.open+=clamp((n?1:0)-s.open,-(dt||9)/.9,(dt||9)/.9);
      const l=s.l, o=smooth(0,1,s.open), orbit=l>SPACE&&s.open>.5, L=orbit?10:tall(l)*mix(.25,1,smooth(.35,1,s.open)); time.value=t; see.used=0;
      if (orbit!==out) { out=orbit; land.visible=!orbit; space.visible=orbit; u.uSpace.value=orbit?1:0; hemi.color.set(orbit?'#7a8ce0':'#a9bcf0'); hemi.groundColor.set(orbit?'#3a4a66':'#c9b4d2'); hemi.intensity=orbit?1.1:1.55; sun.color.set(orbit?'#ffe6dc':'#ffb7a0'); sun.intensity=orbit?3.6:3.7; rim.color.set(orbit?'#7ff0c8':'#ff9fb6'); rim.intensity=orbit?1.1:1.5; rim.position.set(5,2.6,-6); }
      kid.all.visible=s.open>.12; puff.visible=s.open<.5&&!orbit; const v=dad.v, sway=Math.sin(t*.8);
      if (!orbit) {
        /* Waar staat het kuiken ten opzichte van pa? Op zijn tenen, dan naast hem, dan achter hem; dan stapt pa op háár voeten. */
        const beside=smooth(3.62,4.08,l), behind=smooth(4.30,4.56,l), climb=smooth(4.36,4.50,l), w=.36*L, phi=beside*1.38+behind*(Math.PI-1.38);
        const sp=Math.sin(phi), cp=Math.cos(phi), body=1/Math.sqrt((sp/2.75)**2+(cp/2.1)**2), room=mix(mix(1.62+.12*L,0,beside),w+body+.15,beside); K.set(sp*room+.66*smooth(1.1,.45,L)*(1-beside),mix(mix(.30,.40,smooth(.3,1.1,L)),0,smooth(3.62,3.74,l)),cp*room+mix(.42,0,smooth(.3,1.4,L))*(1-beside));
        D.set(0,.053*L*climb,0); if (climb>0) K.set(mix(sp*room,-.098*L*smooth(5.0,5.5,l),behind),0,cp*mix(room,.30*L+2.0,behind)); kid.foot.value=1+smooth(4.33,4.46,l)*mix(1.0,.15,smooth(5,5.6,l));
        dad.all.position.copy(D); kid.all.position.copy(K); kid.all.scale.setScalar(L); const face=smooth(3.8,4.2,l)*(1-behind); kid.all.rotation.set(0,mix(.10*Math.sin(t*.6),-.22,face),0); kid.all.rotation.x=.02*Math.sin(t*1.3)*(1-climb);
        // Pa: diep gebogen naar een pluisje, tevreden bij een kuiken, verbaasd naast een reus, en dan omhoog kijkend.
        const awe=smooth(4.36,4.75,l), puzzled=beside*(1-awe), low=1-smooth(.4,3.3,l), bow=mix(mix(mix(1.66,2.12,low),.30,beside),-.62,awe); v.uBow.value=mix(.72,bow,o)+.025*sway; v.uYaw.value=mix(.12*Math.sin(t*.33),mix(.10*Math.sin(t*.5)*(1-low),.75,puzzled),o); v.uRoll.value=mix(.03*sway,mix(.06*Math.sin(t*.7)*(1-low),.46+.05*Math.sin(t*.9),puzzled),o);
        v.uBrood.value=1-smooth(0,.55,s.open); const nest=(1-smooth(3.74,3.82,l))*smooth(.12,.3,s.open); v.uNest.value.set(K.x,K.y+.50*L,K.z+.02*L); v.uGirth.value.set(.345*L*nest,.57*L*nest,.335*L*nest);
        puff.position.set(.03,.52+.02*Math.sin(t*1.1),2.36); puff.scale.set(1.25,.85,.8);
        const huge=smooth(4.2,4.7,l), slim=smooth(1.0,.7,see.wide), tiny=(1-smooth(.9,3.3,l))*o; see.turn=mix(mix(.62,.50,slim),.36,huge)+.015*Math.sin(t*.15); see.tilt=mix(.075,.045,huge)+.10*tiny; see.near=.2; see.far=90000;
        put(mix(-2.5,-1.7,tiny),3,-.6); put(mix(2.6,1.8,tiny),3,-.6); put(0,mix(mix(11.2,9.35,o*(1-beside)),4.6,tiny),0); put(0,-.35,2.7); put(0,2,3.6); { const a=v.uBow.value, k=a/5.6, w=1-behind; if (a>.2) for (const q of [0,1.9]) for (const x of [-.8,.8]) put(x*w*mix(1,.6,tiny),mix(1,.52,tiny)*mix(3,3.6+Math.sin(a)/k+Math.cos(a)*(q?.2:1.75)-Math.sin(a)*q,w),((1-Math.cos(a))/k+Math.sin(a)*(q?.2:1.75)+Math.cos(a)*q)*w); }
        if (l>3.6&&o>.5) { const q=smooth(3.6,3.9,l); put(K.x+.34*L*q,.5*L*q,K.z*q); put(K.x*q,1.04*L*q,K.z*q); put(K.x-.34*L*q,.4*L*q,K.z*q); put(K.x*q,-.02*L*q,(K.z+.4*L)*q); }
        snow.v.uMid.value.set(0,0,0); snow.v.uBox.value.set(12+L*.8,9+L*.8,9+L*.8); const r=Math.max(7.5,.85*L), c=sun.shadow.camera; sun.target.position.set(K.x*.5,.4*Math.max(8,L),K.z*.5); sun.position.copy(sun.target.position).addScaledVector(SUN,r*6); if (Math.abs(range-r)>r*.01) { range=r; Object.assign(c,{ left:-r,right:r,top:r,bottom:-r,near:r*2,far:r*14 }); c.updateProjectionMatrix(); sun.shadow.normalBias=.01+r*.0016; }
      } else {
        // De aarde als ei op haar voeten, met pa op de noordpool.
        kid.foot.value=1.55; kid.all.position.set(0,0,0); kid.all.scale.setScalar(10); kid.all.rotation.set(0,.05*Math.sin(t*.3),0); ball.all.position.set(0,.62+1.62,4.35); ball.all.rotation.set(.25,t*.05,.2); ball.sync(); dad.all.position.set(0,.62+3.24-.012,4.35); dad.all.scale.setScalar(.085); v.uBow.value=-.75; v.uYaw.value=.2*Math.sin(t*.4); v.uRoll.value=0; v.uBrood.value=0; v.uGirth.value.set(0,0,0);
        const q=smooth(SPACE,8.9,l), R=mix(3.0,5.6,q); see.turn=.42+.03*Math.sin(t*.12); see.tilt=.06; put(-R,4.6,0); put(R,4.6,0); put(0,mix(9.9,11.3,q),0); put(0,-.4*q-.2,3); sun.target.position.set(0,5,0); sun.position.copy(sun.target.position).addScaledVector(SUN,60); const c=sun.shadow.camera; if (range!==7.7) { range=7.7; Object.assign(c,{ left:-7.7,right:7.7,top:7.7,bottom:-7.7,near:20,far:110 }); c.updateProjectionMatrix(); sun.shadow.normalBias=.02; }
      }
      if (!orbit) dad.all.scale.setScalar(1);
    }};
}
downyChick.pieces=[grit,...emperorPieces];
