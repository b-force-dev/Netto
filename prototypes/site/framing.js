// Een schijf op de grond wordt in perspectief breder als hij dichterbij ligt.
// Reken per dier de vereiste ruimte aan alle vier de beeldranden uit.
export function frameDogs(slots, count, mother, tanX, tanY) {
  const slope = .51 + Math.min(.38, count / 160) + (tanX < tanY * 1.05 ? .21 : 0);
  const cos = 1 / Math.hypot(1, slope), sin = slope * cos;
  let wide = 0, top = 0, bottom = 0;
  function disc(x, y, z, rx, rz = rx) {
    const height = y * cos - z * sin, depth = y * sin + z * cos;
    wide = Math.max(wide, Math.abs(x) + depth * tanX + Math.hypot(rx, cos * tanX * rz));
    top = Math.max(top, height + depth * tanY + rz * Math.abs(sin - cos * tanY));
    bottom = Math.max(bottom, -height + depth * tanY + rz * (sin + cos * tanY));
  }
  if (mother) {
    disc(0, -.28, -.35, 2.64, 2.84);
    disc(0, 1.87, -.9, 1.3, 1.8);
    disc(0, 2.65, .85, 1);
  } else {
    disc(0, -.28, -.35, 3.08);
    disc(0, 1.2, .3, .42);
    if (count < 6) disc(.35, 1.4, -2, 1.1, .3); // de reiskoffer achter het kussen
  }
  for (let i = 0; i < count; i++) {
    const x = slots[i*3], z = slots[i*3+1];
    disc(x, -.04, z, .8, .97);
    disc(x, 1.76, z, .83);
  }
  const center = (top - bottom) / 2;
  return { y:center * cos, z:-center * sin, slope, d:Math.max(wide / tanX, (top + bottom) / (2 * tanY)) };
}
