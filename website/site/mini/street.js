// De kortste straat: de smalle kop van een hoekhuis met één voordeur. Er leunt een gewone fiets tegen de gevel.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { follow, framing, smooth } from './diorama.js';

const HIGH = 1.4, DEEP = 1.02, WIDE = .84; // gevel is 1 breed; het huis wordt naar achteren breder
const STONE = '#f0c48a', LIGHT = '#ffe9c4', SHADE = '#c98d5b', SLATE = '#33456f', DOOR = '#cf3f33', GOLD = '#ffcf5c', GLOW = '#ffd988';

// Een blok met een smalle voorkant en een brede achterkant.
function wedge(front, back, y0, y1, z0, z1) {
  const s = new THREE.Shape([[-front, -z0], [front, -z0], [back, -z1], [-back, -z1]].map(p => new THREE.Vector2(...p)));
  return new THREE.ExtrudeGeometry(s, { depth:y1 - y0, bevelEnabled:false }).rotateX(-Math.PI / 2).translate(0, y0, 0);
}

const house = signs => bake((g, { group, mesh, box, ball, rod, disc, ring, curve, sign }) => {
  mesh(g, wedge(.5, WIDE, 0, HIGH, 0, -DEEP), STONE);
  // Plint, tussenlijst en daklijst lopen om het huis heen.
  for (const [y0, y1, out, color] of [[0, .1, .022, SHADE], [1, 1.035, .02, LIGHT], [HIGH - .07, HIGH, .035, LIGHT], [HIGH, HIGH + .035, .065, SHADE]]) {
    mesh(g, wedge(.5 + out, WIDE + out, y0, y1, out, -DEEP - out), color);
  }
  // Schuin leien dak met een schoorsteen.
  for (let i = 0; i < 5; i++) {
    const k = i * .055;
    mesh(g, wedge(.525 - k, WIDE + .025 - k, HIGH + .035 + i * .052, HIGH + .09 + i * .052, .025 - k, -DEEP + k), i % 2 ? '#3d5180' : SLATE);
  }
  box(g, SHADE, .36, HIGH + .3, -.62, .2, .36, .17, .012);
  box(g, LIGHT, .36, HIGH + .48, -.62, .235, .05, .2, .01);
  for (const x of [.31, .41]) disc(g, '#b5542f', x, HIGH + .54, -.62, .032, .1, .027, 14);
  // Hoekstenen.
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
    const w = i % 2 ? .1 : .145;
    box(g, i % 3 ? LIGHT : '#e2ad74', s * (.503 - w / 2), .147 + i * .1035, .008, w, .094, .04, .012);
  }

  // De ene voordeur: diep in een stenen lijst, met drie treden licht erboven.
  const d = group(g, .17, 0, 0);
  box(d, LIGHT, 0, .47, .012, .45, .94, .06, .014);
  box(d, LIGHT, 0, .955, .03, .52, .055, .11, .014);
  box(d, '#5b2320', 0, .44, .03, .35, .86, .04);
  box(d, DOOR, 0, .385, .052, .315, .73, .035, .008);
  for (const s of [-1, 1]) for (const [y, h] of [[.55, .3], [.2, .24]]) {
    box(d, '#a52d27', s * .073, y, .071, .112, h, .012, .004);
    box(d, '#e35a48', s * .073, y, .078, .082, h - .035, .012, .005);
    // Op het startscherm is in elk deurpaneel een rekenteken gesneden.
    if (signs) sign(d, '#a52d27', h > .25 ? s < 0 ? '+' : '×' : s < 0 ? '÷' : '−', s * .073, y, .085, .062, .008);
  }
  shine(box(d, GLOW, 0, .815, .056, .3, .085, .02), .7);
  for (const x of [-.05, .05]) box(d, LIGHT, x, .815, .068, .012, .09, .014);
  shine(ball(d, GOLD, -.115, .385, .09, .017), .9);
  shine(box(d, GOLD, 0, .385, .075, .11, .026, .012, .005), .8);
  shine(ring(d, GOLD, 0, .635, .09, .024, .006), .9);
  box(d, '#d9d4c6', 0, .025, .105, .44, .05, .17, .012);

  // Bovenraam met een warme gloed, luiken en een bloembak.
  const w = group(g, 0, 1.2, 0);
  box(w, LIGHT, 0, 0, .01, .38, .3, .05, .012);
  shine(box(w, GLOW, 0, 0, .03, .3, .23, .025), .8);
  box(w, LIGHT, 0, 0, .046, .018, .235, .02);
  box(w, LIGHT, 0, .03, .046, .3, .016, .02);
  for (const s of [-1, 1]) {
    box(w, '#2f8f86', s * .262, 0, .03, .125, .275, .03, .008);
    for (let i = 0; i < 5; i++) box(w, '#55b5a8', s * .262, -.095 + i * .046, .048, .092, .018, .012, .004);
  }
  box(w, '#8d4b2c', 0, -.155, .095, .42, .08, .11, .014);

  // Muurlamp links van de deur.
  curve(g, SLATE, [[-.3, .93, .01], [-.3, .985, .06], [-.3, .985, .11], [-.3, .955, .125]], .009);

  // Zijgevels: blinde muren met vensters langs de andere straten.
  for (const s of [-1, 1]) {
    const side = group(g, s * .5, 0, 0);
    side.rotation.y = s * (Math.PI / 2 - Math.atan2(WIDE - .5, DEEP));
    for (const x of [.3, .74]) for (const [y, h] of [[.5, .42], [1.19, .25]]) {
      box(side, LIGHT, s * x, y, .006, .27, h + .07, .035, .01);
      shine(box(side, '#6fa3cf', s * x, y, .02, .2, h, .02), .9);
      box(side, LIGHT, s * x, y, .032, .014, h, .014);
      box(side, LIGHT, s * x, y + .03, .032, .2, .014, .014);
    }
  }
});

// De straat zelf: precies zo lang als de gevel, van stoeprand tot stoeprand, met kinderkopjes.
const cobbles = () => bake((g, { box }) => {
  const tone = ['#aeb9d6', '#93a1c4', '#c3cce2', '#8492b8'];
  box(g, '#5d6b94', 0, -.006, .41, 1, .03, .82);
  box(g, '#e9e2d0', 0, .008, .805, 1, .028, .035, .008);
  box(g, '#e9e2d0', 0, .012, .085, 1, .034, .17, .008);
  for (let i = 0; i < 5; i++) box(g, i % 2 ? '#d6cfbd' : '#dfd8c7', -.4 + i * .2, .0135, .085, .19, .034, .166, .006);
  for (let r = 0; r < 7; r++) for (let i = 0; i < 9 + r % 2; i++) {
    const w = r % 2 ? .1 : 1 / 9, x = -.5 + w * (i + .5);
    box(g, tone[(i * 5 + r * 3) % 4], x, .004, .218 + r * .084, w - .01, .03, .074, .012);
  }
});

const flowers = () => bake((g, { ball }) => {
  for (let i = 0; i < 26; i++) {
    const x = -.19 + .38 * ((i * .618) % 1), y = .02 + .055 * ((i * .37) % 1), z = -.045 + .1 * ((i * .73) % 1);
    ball(g, i % 2 ? '#3f9d58' : '#2f8049', x, y - .02, z, .03, .024, .028);
    if (i % 3) ball(g, ['#ff5f7e', '#fff1f4', '#ffb23e'][i % 3 + (i % 2)] || '#ff5f7e', x, y + .015, z + .012, .02, .017, .02);
  }
});
const lantern = () => bake((g, { box, ball, rod }) => {
  rod(g, SLATE, [0, 0, 0], [0, -.03, 0], .005);
  box(g, SLATE, 0, -.04, 0, .075, .018, .075, .006);
  shine(box(g, '#ffe28c', 0, -.095, 0, .055, .095, .055, .008), .6);
  for (const x of [-.03, .03]) for (const z of [-.03, .03]) rod(g, SLATE, [x, -.045, z], [x, -.145, z], .005);
  box(g, SLATE, 0, -.148, 0, .075, .014, .075, .005);
  ball(g, SLATE, 0, -.164, 0, .012);
});

/* Een stadsfiets op ware grootte: wielen van 28 inch, 178 cm lang. Voorwiel naar +x. */
const bicycle = () => bake((g, { ring, rod, disc, ball, box, curve, group }) => {
  const frame = '#1fc2a4', dark = '#23294a', steel = '#e6ecf8', tan = '#a4562c', R = 34;
  for (const x of [-55, 55]) {
    ring(g, dark, x, R, 0, R - 1.8, 2.1);
    ring(g, steel, x, R, 0, R - 4.6, .9);
    const hub = disc(g, steel, x, R, 0, 2.4, 9, 2.4, 14);
    hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2;
      rod(g, steel, [x, R, i % 2 ? 2 : -2], [x + Math.cos(a) * (R - 5), R + Math.sin(a) * (R - 5), 0], .32);
    }
    curve(g, frame, Array.from({ length:9 }, (_, i) => { const a = (x < 0 ? .1 : .42) + i / 8 * 2.35; return [x + Math.cos(a) * (R + 3.6), R + Math.sin(a) * (R + 3.6), 0]; }), 1.7);
  }
  const crank = [-8, 29, 0], seat = [-24, 84, 0], head = [38, 86, 0], low = [43, 71, 0];
  for (const [a, b, r] of [[crank, seat, 2.2], [crank, low, 2.5], [[-17, 62, 0], head, 2.2], [head, low, 2.7]]) rod(g, frame, a, b, r);
  for (const z of [-4.5, 4.5]) {
    rod(g, frame, [-55, R, z], [crank[0], crank[1], z * .5], 1.4);
    rod(g, frame, [-55, R, z], [-20, 73, z * .4], 1.2);
    rod(g, frame, [55, R, z], [low[0], low[1], z * .7], 1.6);
  }
  // Zadel, stuur, pedalen, kettingkast, bagagedrager en lamp.
  rod(g, steel, seat, [-26, 92, 0], 1.6);
  ball(g, tan, -31, 95, 0, 11, 4.2, 9.5);
  ball(g, tan, -19, 95, 0, 11, 3.2, 4);
  rod(g, steel, head, [35, 101, 0], 1.6);
  for (const s of [-1, 1]) {
    curve(g, steel, [[35, 101, 0], [37, 104, s * 10], [32, 106, s * 23], [18, 104, s * 28]], 1.35);
    rod(g, tan, [24, 105.2, s * 26.6], [12, 102.6, s * 28.6], 2.1);
  }
  box(g, frame, -31, 31.5, 5, 52, 9, 3, 1.5);
  disc(g, dark, crank[0], crank[1], 6, 9, 1.5, 9, 24).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    rod(g, steel, [crank[0], crank[1], s * 7.5], [crank[0] + s * 13, crank[1] - s * 10, s * 8.5], 1.2);
    box(g, dark, crank[0] + s * 13, crank[1] - s * 10, s * 13, 9, 2.6, 8, 1);
  }
  for (const z of [-6, 6]) rod(g, dark, [-80, 74, z], [-34, 74, z], .9);
  for (let i = 0; i < 4; i++) rod(g, dark, [-78 + i * 13, 74, -6], [-78 + i * 13, 74, 6], .8);
  for (const z of [-6, 6]) rod(g, dark, [-55, R, z * .8], [-68, 74, z], .8);
  shine(ball(g, '#fff0b8', 48, 84, 0, 4.4, 5, 5), .9);
  shine(ball(g, '#ff4a3d', -86.5, 59, 0, 2.6, 3.4, 3), .8);
  // Rieten mand voorop.
  const basket = group(g, 55, 90, 0);
  for (let i = 0; i < 6; i++) box(basket, i % 2 ? '#d99a51' : '#b97532', 0, -9 + i * 3.8, 0, 20 + i * 1.3, 4.1, 28 + i * 1.5, 2);
  ball(basket, '#7a4a20', 0, 11.5, 0, 12, 2, 15);
});

export function street(root, kit, item) {
  const view = { width:7.6, height:7.6, dir:[3, 4, 10], look:[0, 0, 0], halo:'#ffc87c' };
  const all = kit.group(root), frame = framing(all, view.dir, 7.2, 7.1), walk = follow(), skin = matte();
  const base = kit.group(all), home = kit.group(all);
  for (const [r, y, h, color] of [[1, -.055, .05, '#0c2f63'], [.985, -.02, .03, '#2b62ad']]) kit.disc(base, color, 0, y, 0, r, h, r * .995, 80);
  kit.mesh(home, house(item.signs), skin);
  kit.mesh(home, cobbles(), skin);
  const box = kit.mesh(home, flowers(), skin, 0, 1.095, .1), lamp = kit.mesh(home, lantern(), skin, -.3, .955, .125);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map:halo(), color:'#ffc45e', opacity:.75, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false }));
  glow.scale.setScalar(.42);
  glow.position.set(0, -.09, .06);
  lamp.add(glow);
  blot(home, .82, .72, '#071c42', .5, .001).position.z = -.4;
  const bike = kit.group(all), lean = kit.group(bike);
  kit.mesh(lean, bicycle(), skin);
  lean.rotation.x = -.1;
  const shade = blot(bike, 96, 15, '#0b1a3d', .5, .4);
  shade.position.z = 3;
  return {
    ...view,
    set(n) { walk.set(n); bike.visible = Boolean(n); },
    update(t, dt) {
      const now = walk.step(dt), n = now || 100;
      home.scale.setScalar(n);
      // De fiets staat aan het begin van de straat. Is de straat te kort, dan steekt hij uit en blijft het huis zichtbaar.
      const x = Math.min(-.46 * n + 89, -(89 - n * (.08 + .3 * smooth(60, 190, n)))), z = .06 * n + 37;
      bike.position.set(x, .031 * n, z);
      const left = now ? Math.min(-WIDE * n, x - 92) : -WIDE * n, right = now ? Math.max(WIDE * n, x + 92) : WIDE * n;
      const front = now ? Math.max(.82 * n, z + 34) : .82 * n, back = -1.06 * n;
      base.position.set((left + right) / 2, 0, (front + back) / 2);
      const grow = 1.13;
      base.scale.set((right - left) / 2 * grow, Math.max(n, 60), (front - back) / 2 * grow);
      // Drie krappe dozen: de brede achterkant, de smalle gevel en de straat ervoor.
      const own = [[-.55 * n, .55 * n, 0, 1.6 * n, -.4 * n, .05 * n], [-.86 * n, .86 * n, 0, 1.5 * n, -1.05 * n, -.9 * n],
        [.25 * n, .48 * n, HIGH * n, 2 * n, -.72 * n, -.5 * n], [-.5 * n, .5 * n, -.02 * n, .02 * n, 0, .83 * n]];
      const floor = [base.position.x - base.scale.x * .75, base.position.x + base.scale.x * .75, -.05 * n, 0, base.position.z - base.scale.z * .75, base.position.z + base.scale.z * .75];
      const near = [-.9 * n, 1.2 * n, -.1 * n, 2.1 * n, -n, .9 * n];
      frame(now ? [...own, floor, [x - 90, x + 90, 0, 110, z - 30, z + 30]] : [...own, floor], now && [near, .9 * (1 - smooth(6, 60, n)), 1.7]);
      lamp.rotation.z = .07 * Math.sin(t * 1.5);
      lamp.rotation.x = .05 * Math.sin(t * 1.1 + 1);
      glow.material.opacity = .7 + .08 * Math.sin(t * 5.3) * Math.sin(t * 2.1);
      box.rotation.z = .012 * Math.sin(t * 1.3);
      box.scale.y = 1 + .05 * Math.sin(t * 1.9);
      root.rotation.y = .05 * Math.sin(t * .42);
    },
  };
}

let soft;
function halo() {
  if (soft) return soft;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fffd'); g.addColorStop(.3, '#fff5'); g.addColorStop(1, '#fff0');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return soft = new THREE.CanvasTexture(c);
}
