/* Een eigen camera voor beelden met een echte plek. Het beeld past altijd in het vrije stuk van het scherm, naast of boven de tekst.
   pose(wide) geeft { eye,look,half,near?,far?,roll? }: half is de halve hoogte op één meter afstand, wide de verhouding van het vrije stuk. */
export function viewfinder(scene,pose,after) {
  let zoom=1; const free=c=>{ const tan=Math.tan(c.fov*Math.PI/360), v=c.view?.enabled&&c.view; let w=c.aspect, tall=1; if (v) { const H=v.fullHeight, x=v.fullWidth/2-v.offsetX, y=H/2-v.offsetY; w=2*Math.min(x,v.fullWidth-x)/H; tall=2*Math.min(y,H-y)/H; } return { tan,tall,wide:w/tall }; };
  scene.onBeforeRender=(r,s,c)=>{ const f=free(c), q=pose(f.wide); zoom=c.zoom; c.zoom=f.tan*f.tall/q.half; c.position.copy(q.eye); c.near=q.near??.1; c.far=q.far??400; c.up.set(Math.sin(q.roll??0),Math.cos(q.roll??0),0); c.lookAt(q.look); c.updateProjectionMatrix(); c.updateMatrixWorld(true); after?.(r,c,f); };
  scene.onAfterRender=(r,s,c)=>{ c.zoom=zoom; c.up.set(0,1,0); };
}
// Hoeveel beeldpunten één meter op één meter afstand is, voor lichtpuntjes.
export const pixels=(r,c)=>r.domElement.height*.5/Math.tan(c.fov*Math.PI/360)*c.zoom;
