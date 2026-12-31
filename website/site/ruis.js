// Eén ruisplaatje voor zand, zee, wolken en hout. De videokaart leest het af in plaats van het per beeldpunt uit te rekenen:
// dat scheelt het meeste rekenwerk én het meeste laadtijd van de shaders. Rood = ruis, groen en blauw = de helling ervan.
import * as THREE from 'three';

const CELLS = 64, FINE = 8, N = CELLS * FINE, f = Math.fround, part = x => f(x - Math.floor(x));
let tile;
function make() {
  const spots = new Float32Array(CELLS * CELLS), data = new Uint8Array(N * N * 4), half = CELLS / 2;
  // Dezelfde som als in de shaders. Rond nul liggen de vlekken dus waar ze altijd lagen; na 64 stappen herhaalt het zich.
  for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
    const x = part(f((i < half ? i : i - CELLS) * f(123.34))), y = part(f((j < half ? j : j - CELLS) * f(456.21))), d = f(x * (x + 45.32) + y * (y + 45.32));
    spots[j * CELLS + i] = part(f(f(x + d) * f(y + d)));
  }
  const step = Array.from({ length:FINE }, (_, i) => { const t = (i + .5) / FINE; return [t * t * (3 - 2 * t), 6 * t * (1 - t)]; });
  for (let y = 0, o = 0; y < N; y++) {
    const j = y >> 3, [v, dv] = step[y & 7], row = j * CELLS, next = (j + 1) % CELLS * CELLS;
    for (let x = 0; x < N; x++, o += 4) {
      const i = x >> 3, i2 = (i + 1) % CELLS, [u, du] = step[x & 7], a = spots[row + i], b = spots[row + i2], c = spots[next + i], d = spots[next + i2], low = a + (b - a) * u, high = c + (d - c) * u;
      data[o] = (low + (high - low) * v) * 255 + .5;
      data[o + 1] = 128.5 + ((b - a) + (d - c - b + a) * v) * du * 84;
      data[o + 2] = 128.5 + (high - low) * dv * 84;
      data[o + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true;
  return t;
}
// Zet dit bij de uniforms; het plaatje ontstaat pas als een shader het gebruikt.
export const ruis = { get value() { return tile ??= make(); } };
/* n2 = ruis, n2d = ruis met helling, n2s = zonder verkleinde versies: voor plekken met een sprong, in een if of in een vertexshader. */
export const RUIS = `uniform sampler2D ruis;
  float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n2(vec2 p){ return texture2D(ruis, p / 64.).r; }
  float n2s(vec2 p){ return textureLod(ruis, p / 64., 0.).r; }
  vec3 n2d(vec2 p){ vec3 q = texture2D(ruis, p / 64.).rgb; return vec3(q.r, (q.gb - .50196) * 3.0357); }
  float fbm(vec2 p){ return n2(p) * .53 + n2(p * 2.1 + 7.) * .28 + n2(p * 4.3 + 3.) * .19; }`;
