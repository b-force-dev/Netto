// Boetseren in code. Losse bollen en buizen vloeien samen tot één huid, met kleur, plooien en zachte schaduw per punt.
// Zo krijgen dieren en mensen een doorlopend lijf in plaats van een stapel losse bollen.
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const paintOf = c => Array.isArray(c) ? c : new THREE.Color(c).toArray();

function hash(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k);
  const mix = (a, b, t) => a + (b - a) * t;
  const row = (b, c) => mix(hash(i, b, c), hash(i + 1, b, c), u);
  return mix(mix(row(j, k), row(j + 1, k), v), mix(row(j, k + 1), row(j + 1, k + 1), v), w);
}

/* k = hoe zacht een deel in de rest overgaat, c = kleur, bone = welk gewricht het deel beweegt.
   both: het deel staat ook gespiegeld aan de andere kant; bone mag dan [links, rechts] zijn. */
export class Clay {
  constructor(color = [1, 1, 1], k = .08) {
    this.color = color;
    this.k = k;
    this.parts = [];
    this.paints = [];
  }
  // f = afstand tot het deel, [x, y, z, r] = een bol eromheen; delen die ver weg liggen slaan we over.
  add(f, [bx, by, bz, br], { c = this.color, k = this.k, bone = 0, both = false, cut = false, edge = .05 } = {}) {
    const color = paintOf(c), one = i => Array.isArray(bone) ? bone[i] : bone;
    this.parts.push({ f, bx, by, bz, br, color, k, cut, edge, bone:one(0) });
    if (both) this.parts.push({ f:(x, y, z) => f(-x, y, z), bx:-bx, by, bz, br, color, k, cut, edge, bone:one(1) });
    return this;
  }
  // Eivorm; rot draait hem om x, y en z.
  ball([px, py, pz], r, o = {}) {
    const [a, b, c] = Array.isArray(r) ? r : [r, r, r];
    const m = o.rot ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.rot)).transpose().elements : null;
    return this.add((x, y, z) => {
      x -= px; y -= py; z -= pz;
      if (m) [x, y, z] = [m[0]*x + m[4]*y + m[8]*z, m[1]*x + m[5]*y + m[9]*z, m[2]*x + m[6]*y + m[10]*z];
      const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a*a), y / (b*b), z / (c*c));
      return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1;
    }, [px, py, pz, Math.max(a, b, c)], o);
  }
  // Een taps lopende buis van a naar b.
  limb(a, b, ra, rb = ra, o = {}) {
    const [ax, ay, az] = a, dx = b[0] - ax, dy = b[1] - ay, dz = b[2] - az, len = dx*dx + dy*dy + dz*dz;
    return this.add((x, y, z) => {
      x -= ax; y -= ay; z -= az;
      const h = clamp((x*dx + y*dy + z*dz) / len);
      return Math.hypot(x - dx*h, y - dy*h, z - dz*h) - ra - (rb - ra) * h;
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
      if (m) [x, y, z] = [m[0]*x + m[4]*y + m[8]*z, m[1]*x + m[5]*y + m[9]*z, m[2]*x + m[6]*y + m[10]*z];
      const a = Math.abs(x) - w/2 + r, b = Math.abs(y) - h/2 + r, c = Math.abs(z) - d/2 + r;
      return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r;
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

  distance(x, y, z) {
    let d = 1e3;
    for (const p of this.parts) {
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
    return this.bump ? d - this.bump(x, y, z) : d;
  }
  colorAt(x, y, z, out) {
    let d = 1e3, r = 1, g = 1, b = 1;
    for (const p of this.parts) {
      if (p.cut) continue;
      const u = x - p.bx, v = y - p.by, w = z - p.bz, room = p.br + p.k + d;
      if (room < 0 || u*u + v*v + w*w > room * room) continue;
      const e = p.f(x, y, z);
      const h = clamp(.5 + .5 * (d - e) / p.k), q = clamp(.5 + .5 * (d - e) / Math.min(p.k, p.edge));
      d = d + (e - d) * h - p.k * h * (1 - h);
      r += (p.color[0] - r) * q; g += (p.color[1] - g) * q; b += (p.color[2] - b) * q;
    }
    for (const p of this.paints) {
      const q = Math.hypot((x - p.x) / p.a, (y - p.y) / p.b, (z - p.z) / p.c);
      const h = clamp((1 + p.soft - q) / (2 * p.soft)) * p.power;
      r += (p.color[0] - r) * h; g += (p.color[1] - g) * h; b += (p.color[2] - b) * h;
    }
    out[0] = r; out[1] = g; out[2] = b;
  }
  bonesAt(x, y, z, soft) {
    if (this.parts.every(p => p.bone === this.parts[0].bone)) return [[this.parts[0].bone, 1]];
    const near = new Map();
    for (const p of this.parts) if (!p.cut) near.set(p.bone, Math.min(near.get(p.bone) ?? 1e3, p.f(x, y, z)));
    const list = [...near].sort((a, b) => a[1] - b[1]).slice(0, 4), first = list[0][1];
    const w = list.map(([, d]) => Math.exp((first - d) / soft)), sum = w.reduce((a, b) => a + b, 0);
    return list.map(([bone], i) => [bone, w[i] / sum]);
  }

  // cell = maaswijdte, box = ruimte om het model, floor = hoogte van de grond (voor schaduw onderaan).
  build({ cell = .03, box, floor = null, shade = .85, reach = 6, soft = cell * 1.5 }) {
    const [x0, y0, z0, x1, y1, z1] = box, B = 4;
    const nx = Math.ceil((x1 - x0) / cell / B) * B, ny = Math.ceil((y1 - y0) / cell / B) * B, nz = Math.ceil((z1 - z0) / cell / B) * B;
    const X = nx + 1, Y = ny + 1, at = (i, j, k) => i + X * (j + Y * k);
    const grid = new Float32Array(X * Y * (nz + 1)).fill(1), seen = new Uint8Array(grid.length);
    const half = cell * B / 2, far = half * 1.733 * 1.45 + (this.bump ? cell : 0);
    for (let c = 0; c < nz; c += B) for (let b = 0; b < ny; b += B) for (let a = 0; a < nx; a += B) {
      const d = this.distance(x0 + a*cell + half, y0 + b*cell + half, z0 + c*cell + half);
      const skip = Math.abs(d) > far;
      if (skip && d > 0) continue;
      for (let k = c; k <= c + B; k++) for (let j = b; j <= b + B; j++) for (let i = a; i <= a + B; i++) {
        const q = at(i, j, k);
        if (seen[q]) continue;
        if (skip) { grid[q] = -1; continue; }
        seen[q] = 1;
        grid[q] = this.distance(x0 + i*cell, y0 + j*cell, z0 + k*cell);
      }
    }
    const verts = [], id = new Int32Array(grid.length).fill(-1), index = [];
    const corners = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
    const edges = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
    const value = new Float32Array(8);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      let mask = 0;
      for (let q = 0; q < 8; q++) {
        value[q] = grid[at(i + (q&1), j + (q>>1&1), k + (q>>2))];
        if (value[q] < 0) mask |= 1 << q;
      }
      if (!mask || mask === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [a, b] of edges) {
        if (value[a] < 0 === value[b] < 0) continue;
        const t = value[a] / (value[a] - value[b]), A = corners[a], C = corners[b];
        sx += A[0] + (C[0] - A[0])*t; sy += A[1] + (C[1] - A[1])*t; sz += A[2] + (C[2] - A[2])*t; n++;
      }
      id[at(i, j, k)] = verts.length / 3;
      verts.push(x0 + (i + sx/n)*cell, y0 + (j + sy/n)*cell, z0 + (k + sz/n)*cell);
    }
    const quad = (a, b, c, d, flip) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      flip ? index.push(a, c, b, a, d, c) : index.push(a, b, c, a, c, d);
    };
    for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
      const v = grid[at(i, j, k)] < 0;
      if (v !== grid[at(i+1, j, k)] < 0) quad(id[at(i,j-1,k-1)], id[at(i,j,k-1)], id[at(i,j,k)], id[at(i,j-1,k)], !v);
      if (v !== grid[at(i, j+1, k)] < 0) quad(id[at(i-1,j,k-1)], id[at(i-1,j,k)], id[at(i,j,k)], id[at(i,j,k-1)], !v);
      if (v !== grid[at(i, j, k+1)] < 0) quad(id[at(i-1,j-1,k)], id[at(i,j-1,k)], id[at(i,j,k)], id[at(i-1,j,k)], !v);
    }
    const count = verts.length / 3, normals = new Float32Array(count*3), colors = new Float32Array(count*3);
    const skinIndex = new Uint16Array(count*4), skinWeight = new Float32Array(count*4), rgb = [0, 0, 0], e = cell * .45;
    const solid = floor === null ? (x, y, z) => this.distance(x, y, z) : (x, y, z) => Math.min(y - floor, this.distance(x, y, z));
    const taps = [.8, 1.9, 3.4].map(q => q * cell * reach / 6 * Math.max(1, .035 / cell));
    for (let i = 0; i < count; i++) {
      let x = verts[i*3], y = verts[i*3+1], z = verts[i*3+2], gx, gy, gz;
      const a = this.distance(x+e, y-e, z-e), b = this.distance(x-e, y-e, z+e), c = this.distance(x-e, y+e, z-e), d = this.distance(x+e, y+e, z+e);
      gx = a - b - c + d; gy = c + d - a - b; gz = b + d - a - c;
      const l = Math.hypot(gx, gy, gz) || 1, off = clamp((a + b + c + d) / 4, -cell * .6, cell * .6);
      gx /= l; gy /= l; gz /= l;
      // Schuif het punt precies op de huid.
      x -= gx*off; y -= gy*off; z -= gz*off;
      verts[i*3] = x; verts[i*3+1] = y; verts[i*3+2] = z;
      normals.set([gx, gy, gz], i*3);
      this.colorAt(x, y, z, rgb);
      let dark = 0, w = 1;
      for (const h of taps) { dark += Math.max(0, h - solid(x + gx*h, y + gy*h, z + gz*h)) / h * w; w *= .75; }
      const lit = 1 - clamp(dark / 2.3 * shade);
      // Schaduw wordt donkerder én iets warmer, nooit vlak grijs.
      colors[i*3] = rgb[0] * Math.pow(lit, .92); colors[i*3+1] = rgb[1] * Math.pow(lit, 1.06); colors[i*3+2] = rgb[2] * Math.pow(lit, 1.02);
      this.bonesAt(x, y, z, soft).forEach(([bone, weight], q) => { skinIndex[i*4+q] = bone; skinWeight[i*4+q] = weight; });
    }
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
  const pos = [], nor = [], clr = [], glo = [], si = [], sw = [], idx = [];
  for (const [g, color, { bone = 0, gloss = 0 } = {}] of list) {
    const { position:P, normal:N, color:K, skinIndex:I, skinWeight:W, aGloss:L } = g.attributes;
    const base = pos.length / 3, c = color == null ? null : paintOf(color);
    for (let i = 0; i < P.count; i++) {
      pos.push(P.getX(i), P.getY(i), P.getZ(i));
      nor.push(N.getX(i), N.getY(i), N.getZ(i));
      if (c) clr.push(...c); else clr.push(K.getX(i), K.getY(i), K.getZ(i));
      glo.push(L ? L.getX(i) : gloss);
      if (I) { si.push(I.getX(i), I.getY(i), I.getZ(i), I.getW(i)); sw.push(W.getX(i), W.getY(i), W.getZ(i), W.getW(i)); }
      else { si.push(bone, 0, 0, 0); sw.push(1, 0, 0, 0); }
    }
    if (g.index) for (const i of g.index.array) idx.push(base + i);
    else for (let i = 0; i < P.count; i++) idx.push(base + i);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
  out.setAttribute('aGloss', new THREE.Float32BufferAttribute(glo, 1));
  out.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  out.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  out.setIndex(idx);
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
