// De lens weet pas bij het tekenen hoe smal het vlak is. Is dat anders dan bij de vorige keer, dan kadert de scène meteen opnieuw,
// zodat het ook klopt als er maar één beeld getekend wordt (minder beweging, de stroken van de uitslag).
export function refit(scene, see, frame) {
  const draw=scene.onBeforeRender;
  scene.onBeforeRender=(...a)=>{ const was=see.wide; draw(...a); if (Math.abs(see.wide-was)>1e-3) { frame(); draw(...a); } };
}