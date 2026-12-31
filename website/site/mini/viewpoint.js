// Eigen camera en eigen licht voor een scène met een echte plek eromheen.
import * as THREE from 'three';
import { V } from '../worlds.js';

/* Zet de camera zo neer dat een vlak van w bij h meter rond look precies in het vrije stuk beeld past, breed en smal.
   shot: { look, turn, up, w, h }. De scène verandert die waarden zelf. frame(verhouding, r) mag vlak voor het tekenen nog bijsturen. */
export function lens(scene, shot, frame) {
  const P=V(), B=V(), R=V(), U=V();
  scene.onBeforeRender=(r,_,cam)=>{
    const v=cam.view?.enabled&&cam.view, tan=Math.tan(cam.fov*Math.PI/360); let w=tan*cam.aspect, h=tan;
    if (v) { const H=v.fullHeight, cx=v.fullWidth/2-v.offsetX, cy=H/2-v.offsetY; w=tan*2*Math.min(cx,v.fullWidth-cx)/H; h=tan*2*Math.min(cy,H-cy)/H; }
    frame?.(w/h,r,cam);
    const { look,turn,up }=shot, D=Math.max(shot.w/2/w,shot.h/2/h);
    B.set(Math.sin(turn)*Math.cos(up),Math.sin(up),Math.cos(turn)*Math.cos(up)); R.set(Math.cos(turn),0,-Math.sin(turn)); U.crossVectors(B,R);
    P.copy(look).addScaledVector(B,D); shot.D=D;
    cam.matrixWorld.makeBasis(R,U,B).setPosition(P); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  };
  return shot;
}
// Schuift de camera rustig naar een nieuw standpunt; k = 1 is meteen.
export function pan(shot, to, k) {
  shot.look.lerp(to.look,k);
  for (const q of ['turn','up','w','h']) shot[q]+=(to[q]-shot[q])*k;
}
// Zet het standaardlicht uit. Het eerste materiaal dat wordt voorbereid, zet de echte schaduw aan.
export function dark(root) {
  for (const o of root.parent.children) if (o.isLight) { o.intensity=0; o.visible=false; }
  const m=new THREE.MeshBasicMaterial(); m.onBeforeCompile=(_,r)=>{ r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; };
  const first=new THREE.Mesh(new THREE.PlaneGeometry(1e-6,1e-6),m); first.frustumCulled=false; root.children.unshift(first); first.parent=root;
}
// Tekent een plaatje op een canvas van hooguit 512 punten.
export function paint(w,h,draw,{ repeat,color=true }={}) {
  const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c); if (color) t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4;
  if (repeat) { t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
