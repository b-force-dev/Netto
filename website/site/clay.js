// Boetseren in code. Losse bollen en buizen vloeien samen tot één huid, met kleur, plooien en zachte schaduw per punt.
// Zo krijgen dieren en mensen een doorlopend lijf in plaats van een stapel losse bollen.
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, { sqrt } = Math; // Math.hypot is veel trager
const paintOf = c => Array.isArray(c) ? c : new THREE.Color(c).toArray();

// Buurpunten vragen steeds dezelfde hoeken op, dus die blijven even bewaard.
const known = new Float64Array(8192), whose = new Int32Array(8192 * 3).fill(1 << 30);
function hash(x, y, z) {
  const q = (x * 73 ^ y * 1021 ^ z * 4099) & 8191, o = q * 3;
  if (whose[o] === x && whose[o+1] === y && whose[o+2] === z) return known[q];
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  whose[o] = x; whose[o+1] = y; whose[o+2] = z;
  return known[q] = s - Math.floor(s);
}
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const a = row(i, j, k, u), b = row(i, j, k + 1, u), c = a + (row(i, j + 1, k, u) - a) * v, d = b + (row(i, j + 1, k + 1, u) - b) * v;
  return c + (d - c) * w;
}
function row(i, j, k, u) {
  const a = hash(i, j, k);
  return a + (hash(i + 1, j, k) - a) * u;
}

/* k = hoe zacht een deel in de rest overgaat, c = kleur, bone = welk gewricht het deel beweegt.
   both: het deel staat ook gespiegeld aan de andere kant; bone mag dan [links, rechts] zijn. */
export class Clay {
  constructor(color = [1, 1, 1], k = .08) {
    this.color = color;
    this.k = k;
    this.parts = [];
    this.paints = [];
    this.bin = 0; // zijde van een blokje ruimte, zie near()
  }
  // f = afstand tot het deel, [x, y, z, r] = een bol eromheen; delen die ver weg liggen slaan we over.
  add(f, [bx, by, bz, br], { c = this.color, k = this.k, bone = 0, both = false, cut = false, edge = .05 } = {}) {
    const color = paintOf(c), one = i => Array.isArray(bone) ? bone[i] : bone;
    this.bins = null;
    this.parts.push({ f, bx, by, bz, br, color, k, cut, edge, bone:one(0) });
    if (both) this.parts.push({ f:(x, y, z) => f(-x, y, z), bx:-bx, by, bz, br, color, k, cut, edge, bone:one(1) });
    return this;
  }
  // Eivorm; rot draait hem om x, y en z.
  ball([px, py, pz], r, o = {}) {
    const [a, b, c] = Array.isArray(r) ? r : [r, r, r], A = 1 / a, B = 1 / b, C = 1 / c;
    const m = o.rot ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.rot)).transpose().elements : null;
    return this.add((x, y, z) => {
      x -= px; y -= py; z -= pz;
      if (m) { const u = m[0]*x + m[4]*y + m[8]*z, v = m[1]*x + m[5]*y + m[9]*z; z = m[2]*x + m[6]*y + m[10]*z; x = u; y = v; }
      x *= A; y *= B; z *= C;
      const k0 = sqrt(x*x + y*y + z*z);
      x *= A; y *= B; z *= C;
      const k1 = sqrt(x*x + y*y + z*z);
      return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1;
    }, [px, py, pz, Math.max(a, b, c)], o);
  }
  // Een taps lopende buis van a naar b.
  limb(a, b, ra, rb = ra, o = {}) {
    const [ax, ay, az] = a, dx = b[0] - ax, dy = b[1] - ay, dz = b[2] - az, len = dx*dx + dy*dy + dz*dz;
    return this.add((x, y, z) => {
      x -= ax; y -= ay; z -= az;
      const h = clamp((x*dx + y*dy + z*dz) / len);
      x -= dx*h; y -= dy*h; z -= dz*h;
      return sqrt(x*x + y*y + z*z) - ra - (rb - ra) * h;
    }, [ax + dx/2, ay + dy/2, az + dz/2, Math.sqrt(len) / 2 + Math.max(ra, rb)], o);
  }
  tube(points, radii, o = {}) {
    for (let i = 1; i < points.length; i++) {
      this.limb(points[i-1], points[i], radii[i-1] ?? radii.at(-1), radii[i] ?? radii.at(-1),
        { ...o, bone:o.bones ? o.bones[i-1] : o.bone });
    }
    return this;
  }
  // Doos met ronde hoeken.
  slab([px, py, pz], [w, h, d], r = .03, o = {}) {
    const m = o.rot ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.rot)).transpose().elements : null;
    return this.add((x, y, z) => {
      x -= px; y -= py; z -= pz;
      if (m) { const u = m[0]*x + m[4]*y + m[8]*z, v = m[1]*x + m[5]*y + m[9]*z; z = m[2]*x + m[6]*y + m[10]*z; x = u; y = v; }
      const a = Math.abs(x) - w/2 + r, b = Math.abs(y) - h/2 + r, c = Math.abs(z) - d/2 + r, i = Math.max(a, 0), j = Math.max(b, 0), k = Math.max(c, 0);
      return sqrt(i*i + j*j + k*k) + Math.min(Math.max(a, b, c), 0) - r;
    }, [px, py, pz, Math.hypot(w, h, d) / 2], o);
  }
  // Alleen kleur: een vlek op de huid, zonder vorm.
  paint([x, y, z], r, color, { soft = .25, both = false, power = 1 } = {}) {
    const [a, b, c] = Array.isArray(r) ? r : [r, r, r];
    for (const s of both ? [1, -1] : [1]) this.paints.push({ x:x*s, y, z, a, b, c, color:paintOf(color), soft, power });
    return this;
  }
  // Kleine haarplukken of plooien: fn geeft per plek een uitwijking.
  rough(fn) { this.bump = fn; return this; }

  // De delen die ertoe doen in het blokje rond dit punt. De vorm blijft gelijk, het bouwen gaat veel sneller.
  near(x, y, z) {
    const s = this.bin;
    if (!s) return this.parts;
    const i = Math.floor(x / s), j = Math.floor(y / s), k = Math.floor(z / s), key = ((i + 512) * 1024 + j + 512) * 1024 + k + 512;
    if (this.bins && key === this.last) return this.list;
    const bins = this.bins ??= new Map();
    let list = bins.get(key);
    if (!list) {
      const X = (i + .5) * s, Y = (j + .5) * s, Z = (k + .5) * s, d = this.sum(this.parts, X, Y, Z), room = 1.7322 * s;
      list = this.parts.filter(p => sqrt((X - p.bx) ** 2 + (Y - p.by) ** 2 + (Z - p.bz) ** 2) - p.br - p.k - room < (p.cut ? -d : d));
      bins.set(key, list);
    }
    this.last = key;
    return this.list = list;
  }
  distance(x, y, z) {
    const d = this.sum(this.near(x, y, z), x, y, z);
    return this.bump ? d - this.bump(x, y, z) : d;
  }
  sum(parts, x, y, z) {
    let d = 1e3;
    for (const p of parts) {
      const k = p.k, u = x - p.bx, v = y - p.by, w = z - p.bz, room = p.br + k + (p.cut ? -d : d);
      if (room < 0 || u*u + v*v + w*w > room * room) continue;
      const e = p.f(x, y, z);
      if (p.cut) {
        const h = clamp(.5 - .5 * (d + e) / k);
        d = d + (-e - d) * h + k * h * (1 - h);
      } else {
        const h = clamp(.5 + .5 * (d - e) / k);
        d = d + (e - d) * h - k * h * (1 - h);
      }
    }
    return d;
  }
  colorAt(x, y, z, out) {
    if (this.plain) { out[0] = this.plain[0]; out[1] = this.plain[1]; out[2] = this.plain[2]; return; }
    let d = 1e3, r = 1, g = 1, b = 1;
    for (const p of this.near(x, y, z)) {
      if (p.cut) continue;
      const u = x - p.bx, v = y - p.by, w = z - p.bz, room = p.br + p.k + d;
      if (room < 0 || u*u + v*v + w*w > room * room) continue;
      const e = p.f(x, y, z);
      const h = clamp(.5 + .5 * (d - e) / p.k), q = clamp(.5 + .5 * (d - e) / Math.min(p.k, p.edge));
      d = d + (e - d) * h - p.k * h * (1 - h);
      r += (p.color[0] - r) * q; g += (p.color[1] - g) * q; b += (p.color[2] - b) * q;
    }
    for (const p of this.paints) {
      const u = (x - p.x) / p.a, v = (y - p.y) / p.b, w = (z - p.z) / p.c, q = sqrt(u*u + v*v + w*w);
      const h = clamp((1 + p.soft - q) / (2 * p.soft)) * p.power;
      r += (p.color[0] - r) * h; g += (p.color[1] - g) * h; b += (p.color[2] - b) * h;
    }
    out[0] = r; out[1] = g; out[2] = b;
  }
  // De vier gewrichten die het dichtst bij zijn, met hun aandeel. Komt in this.joint en this.share; geeft het aantal terug.
  bonesAt(x, y, z, soft) {
    const { joint, share, reach } = this;
    if (this.lone ??= this.parts.every(p => p.bone === this.parts[0].bone)) { joint[0] = this.parts[0].bone; share[0] = 1; return 1; }
    let least = 1e3, n = 0;
    reach.fill(1e3);
    for (const p of this.parts) {
      if (p.cut) continue;
      // Wat verder weg ligt dan twintig keer de zachte rand telt voor niets mee.
      const u = x - p.bx, v = y - p.by, w = z - p.bz, room = least + p.br + soft * 20;
      if (u*u + v*v + w*w > room * room) continue;
      const d = p.f(x, y, z);
      if (d < reach[p.bone]) reach[p.bone] = d;
      if (d < least) least = d;
    }
    for (const b of this.order) {
      const d = reach[b];
      if (d >= 1e3) continue;
      let k = n < 4 ? n++ : 4;
      while (k > 0 && share[k - 1] > d) { if (k < 4) { share[k] = share[k - 1]; joint[k] = joint[k - 1]; } k--; }
      if (k < 4) { share[k] = d; joint[k] = b; }
    }
    const first = share[0];
    let sum = 0;
    for (let k = 0; k < n; k++) sum += share[k] = Math.exp((first - share[k]) / soft);
    for (let k = 0; k < n; k++) share[k] /= sum;
    return n;
  }

  // cell = maaswijdte, box = ruimte om het model, floor = hoogte van de grond (voor schaduw onderaan).
  build(o) {
    const job = this.sculpt(o);
    for (;;) { const bit = job.next(); if (bit.done) return bit.value; }
  }
  // Hetzelfde in hapjes, zie slow.js.
  *sculpt({ cell = .03, box, floor = null, shade = .85, reach = 6, soft = cell * 1.5 }) {
    const [x0, y0, z0, x1, y1, z1] = box, B = 4;
    this.bin ||= cell * B;
    this.lone = null;
    // Alles in één kleur: dan hoeft de kleur niet per punt gezocht te worden.
    const solids = this.parts.filter(p => !p.cut), tint = solids[0]?.color;
    this.plain = tint && !this.paints.length && solids.every(p => p.color[0] === tint[0] && p.color[1] === tint[1] && p.color[2] === tint[2]) ? tint.map(v => 1 + (v - 1)) : null;
    this.order = [...new Set(this.parts.filter(p => !p.cut).map(p => p.bone))]; // op volgorde van toevoegen
    this.joint = [0, 0, 0, 0]; this.share = [0, 0, 0, 0]; this.reach = new Float64Array(Math.max(0, ...this.order) + 1);
    const nx = Math.ceil((x1 - x0) / cell / B) * B, ny = Math.ceil((y1 - y0) / cell / B) * B, nz = Math.ceil((z1 - z0) / cell / B) * B;
    const X = nx + 1, Y = ny + 1, at = (i, j, k) => i + X * (j + Y * k);
    const grid = new Float32Array(X * Y * (nz + 1)).fill(1), seen = new Uint8Array(grid.length);
    // Alleen blokken bij de huid, met hun buren, kunnen vlakken opleveren.
    const bx = nx / B, by = ny / B, live = new Uint8Array(bx * by * nz / B), block = (i, j, k) => (i >> 2) + bx * ((j >> 2) + by * (k >> 2));
    const half = cell * B / 2, far = half * 1.733 * 1.45 + (this.bump ? cell : 0), close = cell * 1.733 * 1.45;
    const fill = (a, b, c) => {
      const d = this.distance(x0 + a*cell + half, y0 + b*cell + half, z0 + c*cell + half);
      const skip = Math.abs(d) > far;
      if (skip && d > 0) return;
      if (!skip) for (let k = Math.max(0, c - B); k <= c + B && k < nz; k += B) for (let j = Math.max(0, b - B); j <= b + B && j < ny; j += B) for (let i = Math.max(0, a - B); i <= a + B && i < nx; i += B) live[block(i, j, k)] = 1;
      if (skip || this.bump) { nodes(a, b, c, B, skip); return; }
      // Binnen een blok bij een gladde huid liggen vaak achtsten die er toch ver genoeg vanaf zijn: daar telt alleen binnen of buiten.
      for (let k = c; k < c + B; k += 2) for (let j = b; j < b + B; j += 2) for (let i = a; i < a + B; i += 2) {
        const e = this.distance(x0 + (i+1)*cell, y0 + (j+1)*cell, z0 + (k+1)*cell);
        if (e <= close) nodes(i, j, k, 2, e < -close);
      }
    };
    const nodes = (a, b, c, n, inside) => {
      for (let k = c; k <= c + n; k++) for (let j = b; j <= b + n; j++) for (let i = a; i <= a + n; i++) {
        const q = at(i, j, k);
        if (seen[q]) continue;
        if (inside) { grid[q] = -1; continue; }
        seen[q] = 1;
        grid[q] = this.distance(x0 + i*cell, y0 + j*cell, z0 + k*cell);
      }
    };
    for (let c = 0; c < nz; c += B) for (let b = 0; b < ny; b += B) {
      for (let a = 0; a < nx; a += B) fill(a, b, c);
      if (!(b / B % 4)) yield;
    }
    const verts = [], id = new Int32Array(grid.length).fill(-1), index = [];
    // De twaalf randen van een vakje, als paren van zijn acht hoeken.
    const from = [0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3], to = [1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7], value = new Float32Array(8);
    const point = (i, j, k) => {
      let mask = 0;
      const o = at(i, j, k);
      for (let q = 0; q < 8; q++) if ((value[q] = grid[o + (q&1) + X * ((q>>1&1) + Y * (q>>2))]) < 0) mask |= 1 << q;
      if (!mask || mask === 255) return;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (let q = 0; q < 12; q++) {
        const a = from[q], b = to[q], u = value[a], v = value[b];
        if (u < 0 === v < 0) continue;
        const t = u / (u - v);
        sx += (a&1) + ((b&1) - (a&1))*t; sy += (a>>1&1) + ((b>>1&1) - (a>>1&1))*t; sz += (a>>2) + ((b>>2) - (a>>2))*t; n++;
      }
      id[o] = verts.length / 3;
      verts.push(x0 + (i + sx/n)*cell, y0 + (j + sy/n)*cell, z0 + (k + sz/n)*cell);
    };
    for (let k = 0; k < nz; k++) {
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (live[block(i, j, k)]) point(i, j, k); else i |= 3;
      if (k % 8 === 7) yield;
    }
    const quad = (a, b, c, d, flip) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      flip ? index.push(a, c, b, a, d, c) : index.push(a, b, c, a, c, d);
    };
    const face = (i, j, k) => {
      const v = grid[at(i, j, k)] < 0;
      if (v !== grid[at(i+1, j, k)] < 0) quad(id[at(i,j-1,k-1)], id[at(i,j,k-1)], id[at(i,j,k)], id[at(i,j-1,k)], !v);
      if (v !== grid[at(i, j+1, k)] < 0) quad(id[at(i-1,j,k-1)], id[at(i-1,j,k)], id[at(i,j,k)], id[at(i,j,k-1)], !v);
      if (v !== grid[at(i, j, k+1)] < 0) quad(id[at(i-1,j-1,k)], id[at(i,j-1,k)], id[at(i,j,k)], id[at(i-1,j,k)], !v);
    };
    for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) if (live[block(i, j, k)]) face(i, j, k); else i |= 3;
    yield;
    const count = verts.length / 3, normals = new Float32Array(count*3), colors = new Float32Array(count*3);
    const skinIndex = new Uint16Array(count*4), skinWeight = new Float32Array(count*4), rgb = [0, 0, 0], e = cell * .45;
    const solid = floor === null ? (x, y, z) => this.distance(x, y, z) : (x, y, z) => Math.min(y - floor, this.distance(x, y, z));
    const taps = [.8, 1.9, 3.4].map(q => q * cell * reach / 6 * Math.max(1, .035 / cell));
    const polish = i => {
      let x = verts[i*3], y = verts[i*3+1], z = verts[i*3+2], gx, gy, gz;
      const a = this.distance(x+e, y-e, z-e), b = this.distance(x-e, y-e, z+e), c = this.distance(x-e, y+e, z-e), d = this.distance(x+e, y+e, z+e);
      gx = a - b - c + d; gy = c + d - a - b; gz = b + d - a - c;
      const l = sqrt(gx*gx + gy*gy + gz*gz) || 1, off = clamp((a + b + c + d) / 4, -cell * .6, cell * .6);
      gx /= l; gy /= l; gz /= l;
      // Schuif het punt precies op de huid.
      x -= gx*off; y -= gy*off; z -= gz*off;
      verts[i*3] = x; verts[i*3+1] = y; verts[i*3+2] = z;
      normals[i*3] = gx; normals[i*3+1] = gy; normals[i*3+2] = gz;
      this.colorAt(x, y, z, rgb);
      let dark = 0, w = 1;
      for (let q = 0; q < 3; q++) { const h = taps[q]; dark += Math.max(0, h - solid(x + gx*h, y + gy*h, z + gz*h)) / h * w; w *= .75; }
      const lit = 1 - clamp(dark / 2.3 * shade);
      // Schaduw wordt donkerder én iets warmer, nooit vlak grijs.
      colors[i*3] = rgb[0] * Math.pow(lit, .92); colors[i*3+1] = rgb[1] * Math.pow(lit, 1.06); colors[i*3+2] = rgb[2] * Math.pow(lit, 1.02);
      const near = this.bonesAt(x, y, z, soft);
      if (Array.isArray(near)) near.forEach(([bone, weight], q) => { skinIndex[i*4+q] = bone; skinWeight[i*4+q] = weight; }); // een figuur met een eigen verdeling geeft een lijst
      else for (let q = near; q--;) { skinIndex[i*4+q] = this.joint[q]; skinWeight[i*4+q] = this.share[q]; }
    };
    for (let i = 0; i < count; i++) { polish(i); if (i % 256 === 255) yield; }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    out.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    out.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
    out.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
    out.setIndex(index);
    return out;
  }
}

/* Voegt een geboetseerde huid en losse vormen samen tot één tekenopdracht.
   Elk onderdeel: [vorm, kleur of null, { bone, gloss }]. Een vorm met eigen kleuren houdt die. */
export function join(list) {
  const sizes = { position:3, normal:3, color:3, aGloss:1, skinIndex:4, skinWeight:4 }, out = new THREE.BufferGeometry();
  const count = list.reduce((n, [g]) => n + g.attributes.position.count, 0);
  const idx = new (count > 65535 ? Uint32Array : Uint16Array)(list.reduce((n, [g]) => n + (g.index || g.attributes.position).count, 0));
  for (const [name, n] of Object.entries(sizes)) out.setAttribute(name, new THREE.BufferAttribute(new (name === 'skinIndex' ? Uint16Array : Float32Array)(count * n), n));
  let base = 0, at3 = 0;
  for (const [g, color, { bone = 0, gloss = 0 } = {}] of list) {
    const n = g.attributes.position.count, plain = { aGloss:[gloss], skinIndex:[bone, 0, 0, 0], skinWeight:[1, 0, 0, 0] };
    if (color != null) plain.color = paintOf(color);
    for (const [name, size] of Object.entries(sizes)) {
      const from = name === 'color' && plain.color ? null : g.attributes[name], to = out.attributes[name].array, at = base * size;
      if (from) to.set(from.array, at);
      else for (let i = 0; i < n * size; i++) to[at + i] = plain[name][i % size];
    }
    if (g.index) for (let i = 0, from = g.index.array; i < from.length; i++) idx[at3++] = base + from[i];
    else for (let i = 0; i < n; i++) idx[at3++] = base + i;
    base += n;
  }
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

// Kleine losse vormen voor ogen, neuzen en details.
export function orb(x, y, z, a, b = a, c = a, rot, seg = 14) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * .7));
  return place(g, x, y, z, a, b, c, rot);
}
export function place(g, x, y, z, a = 1, b = a, c = a, rot = [0, 0, 0]) {
  return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(a, b, c)));
}
export function wire(points, r = .01, sides = 6, steps = points.length * 5) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), steps, r, sides);
}
// Zelfde vorm aan de andere kant; de vlakken worden omgedraaid zodat ze naar buiten blijven wijzen.
export function mirror(g) {
  const out = g.clone().scale(-1, 1, 1), i = out.index;
  const list = i ? Array.from(i.array) : Array.from({ length:out.attributes.position.count }, (_, k) => k);
  for (let k = 0; k < list.length; k += 3) [list[k], list[k+1]] = [list[k+1], list[k]];
  out.setIndex(list);
  return out;
}
