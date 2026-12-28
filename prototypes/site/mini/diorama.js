// Eén scène met een bekend ding op ware grootte. Alles staat in centimeters; de hele scène past zich aan het beeld aan.
import { V } from '../worlds.js';

export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Loopt rustig naar het nieuwe getal toe, in gelijke verhoudingen. Zonder beweging (dt = 0) staat het er meteen.
export function follow(speed = 10) {
  let aim = 0, now = 0;
  return {
    set(n) { n = n || 0; if (!n || !aim) now = n; aim = n; },
    step(dt) {
      if (!dt || !aim) now = aim;
      else if (now !== aim) {
        now *= (aim / now) ** (1 - Math.exp(-dt * speed));
        if (Math.abs(now / aim - 1) < .0015) now = aim;
      }
      return now;
    },
  };
}

/* Schaalt en verschuift root zo dat alle dozen [x0,x1,y0,y1,z0,z1] in beeld passen, met perspectief.
   close: [doos, k, max] haalt een heel klein onderwerp dichterbij (k = 0..1), hoogstens max keer.
   Zo blijft het bekende ding altijd herkenbaar. */
export function framing(root, dir, W, H) {
  const back = V(...dir).normalize(), right = V(0, 1, 0).cross(back).normalize(), up = back.clone().cross(right);
  const far = 1.62 * Math.max(H, W / 1.4), mid = V(), p = V();
  function spread(boxes, scale) {
    let l = 1e9, r = -1e9, b = 1e9, t = -1e9;
    for (const q of boxes) for (let i = 0; i < 8; i++) {
      p.set(q[i & 1], q[2 + (i >> 1 & 1)], q[4 + (i >> 2)]).sub(mid).multiplyScalar(scale);
      const near = Math.max(.35, 1 - p.dot(back) / far), u = p.dot(right) / near, v = p.dot(up) / near;
      l = Math.min(l, u); r = Math.max(r, u); b = Math.min(b, v); t = Math.max(t, v);
    }
    return [l, r, b, t];
  }
  function solve(boxes) {
    mid.set((boxes[0][0] + boxes[0][1]) / 2, (boxes[0][2] + boxes[0][3]) / 2, (boxes[0][4] + boxes[0][5]) / 2);
    let scale = 1e-4;
    for (let i = 0; i < 6; i++) {
      const [l, r, b, t] = spread(boxes, scale);
      mid.addScaledVector(right, (l + r) / 2 / scale).addScaledVector(up, (b + t) / 2 / scale);
      scale *= Math.min(W / (r - l), H / (t - b), 1e5);
    }
    return { scale, at:mid.clone() };
  }
  return (boxes, close) => {
    const all = solve(boxes);
    if (close?.[1] > 0) {
      const near = solve([close[0]]), k = close[1], scale = all.scale * Math.max(1, Math.min(near.scale / all.scale, close[2])) ** k;
      // Het midden schuift mee met de schaal, zodat het onderwerp tijdens het inzoomen in beeld blijft.
      const m = 1 - all.scale / scale;
      all.scale = scale;
      all.at.lerp(near.at, m);
    }
    root.scale.setScalar(all.scale);
    root.position.copy(all.at).multiplyScalar(-all.scale);
    return all.scale;
  };
}
