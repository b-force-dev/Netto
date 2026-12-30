// De lichtvlek achter het onderwerp staat standaard vlak achter het midden. Bij een brede vloer moet hij verder weg,
// anders snijdt hij door de grond heen.
export function farGlow(root) {
  let done=false;
  return () => {
    if (done) return;
    done=true;
    const glow=root.parent.children.find(o=>o.isSprite);
    if (!glow) return;
    glow.position.multiplyScalar(11); glow.scale.multiplyScalar(4.4); glow.renderOrder=-3;
  };
}
