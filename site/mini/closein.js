// Camera die een verzameling punten precies in het vrije stuk beeld zet, breed, op de telefoon en in de smalle strook.
import { V } from '../worlds.js';

/* plan(wide,h) geeft { points,turn,up,pad,min,far }: punten [x,y,z] die in beeld moeten blijven en de kijkrichting; wide = breedte gedeeld door hoogte, h = halve hoogte op afstand 1.
   step(k) schuift de camera een stukje naar dat doel (1 = meteen). */
export function closein(scene, plan, after, near=.6) {
  let was=.1;
  const B=V(), R=V(), U=V(), P=V(), now={ turn:0,up:0,u:0,v:0,d:0 }; let k=1, seen=-1, fresh=true;
  scene.onBeforeRender=(r,_,cam)=>{
    const view=cam.view?.enabled&&cam.view, tan=Math.tan(cam.fov*Math.PI/360); let w=tan*cam.aspect, h=tan;
    if (view) { const H=view.fullHeight, cx=view.fullWidth/2-view.offsetX, cy=H/2-view.offsetY; w=tan*2*Math.min(cx,view.fullWidth-cx)/H; h=tan*2*Math.min(cy,H-cy)/H; }
    const wide=w/h, goal=plan(wide,h), q=fresh||Math.abs(wide-seen)>.01?1:k; seen=wide; fresh=false; k=0;
    now.turn+=(goal.turn-now.turn)*q; now.up+=(goal.up-now.up)*q;
    B.set(Math.sin(now.turn)*Math.cos(now.up),Math.sin(now.up),Math.cos(now.turn)*Math.cos(now.up)); R.set(Math.cos(now.turn),0,-Math.sin(now.turn)); U.crossVectors(B,R);
    // De dichtste plek waar elk punt nog binnen de rand valt, is precies uit te rekenen.
    let a=-1e9, b=-1e9, c=-1e9, e=-1e9; const W=w*(goal.pad??.92), H=h*(goal.pad??.92);
    for (const p of goal.points) { P.set(...p); const x=P.dot(R), y=P.dot(U), z=P.dot(B); a=Math.max(a,x+W*z); b=Math.max(b,-x+W*z); c=Math.max(c,y+H*z); e=Math.max(e,-y+H*z); }
    const d=Math.min(goal.far??1e9,Math.max(goal.min??0,(a+b)/2/W,(c+e)/2/H)), aim={ u:(a-b)/2,v:(c-e)/2+(goal.rise||0)*d*h,d };
    // Bij het wisselen van beeldmaat staat alles meteen goed; anders loopt de camera in gelijke verhoudingen mee.
    for (const n of ['u','v','d']) now[n]+=(aim[n]-now[n])*q;
    P.set(0,0,0).addScaledVector(R,now.u).addScaledVector(U,now.v).addScaledVector(B,now.d); after?.(P,wide,cam);
    cam.matrixWorld.makeBasis(R,U,B).setPosition(P); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    if (cam.far<900||cam.near<near) { was=cam.near; cam.near=near; cam.far=900; cam.updateProjectionMatrix(); }
  };
  scene.onAfterRender=(r,_,cam)=>{ cam.near=was; }; // het volgende beeld deelt deze camera
  return { step:v=>{ k=v; },now };
}
