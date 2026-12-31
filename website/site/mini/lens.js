// Camera die precies om een stel punten past, ook smal, naast het paneel of als strook in de uitslag.
import { V } from '../worlds.js';
import { smooth } from './diorama.js';

const mix=(a,b,k)=>a+(b-a)*k;
/* fit(high) geeft { dir, pts:[[x,y,z],...], used, room, lift } terug; dir wijst van het onderwerp naar de camera;
   lift (0..1) geeft ruimte die over is aan de bovenkant, dus aan de lucht.
   high loopt van 0 (breed) naar 1 (telefoon). after(camera, X, Y) krijgt de helft van het beeldvlak op afstand 1. */
export function lens(scene, { near=.3,far=900,fit,after }) {
  const F=V(), U=V(), R=V(), look=V(), p=V();
  scene.onBeforeRender=(_,s,c)=>{
    if (!c.isPerspectiveCamera||c.userData.own) return;
    const tan=Math.tan(c.fov*Math.PI/360), v=c.view?.enabled&&c.view; let w=c.aspect, tall=1;
    if (v) { const H=v.fullHeight, px=v.fullWidth/2-v.offsetX, py=H/2-v.offsetY; w=(2*Math.min(px,v.fullWidth-px)-16)/H; tall=(2*Math.min(py,H-py)-16)/H; }
    const X=tan*w, Y=tan*tall, { dir,pts,used=pts.length,room=1,lift=0 }=fit(smooth(1.15,.7,w/tall));
    F.set(...dir).normalize(); R.set(F.z,0,-F.x).normalize(); U.crossVectors(F,R);
    let l=-1e9,q=-1e9,b=-1e9,t=-1e9;
    for (let i=0; i<used; i++) { p.set(...pts[i]); const x=p.dot(R), y=p.dot(U), f=p.dot(F); q=Math.max(q,x+X*f); l=Math.max(l,-x+X*f); t=Math.max(t,y+Y*f); b=Math.max(b,-y+Y*f); }
    const d=Math.max((q+l)/(2*X),(t+b)/(2*Y))*room;
    look.set(0,0,0).addScaledVector(R,(q-l)/2).addScaledVector(U,(t-b)/2+lift*Math.max(0,d*Y-(t+b)/2));
    c.position.copy(look).addScaledVector(F,d); c.up.set(0,1,0); c.lookAt(look); c.near=near; c.far=far; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    after?.(c,X,Y,d);
  };
}
export { mix };
