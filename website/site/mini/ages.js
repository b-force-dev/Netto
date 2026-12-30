// Leeftijd = een taart met zoveel kaarsjes. Jaren op Neptunus = zoveel rondjes van de aarde op zijn baan.
import * as THREE from 'three';
import { V, calm } from '../worlds.js';
import { tau } from './kit.js';

const TOP = 1.92, LEDGE = 2.68, FLOOR = -2.45, MID = FLOOR + .98, DECK = MID + .8;

// Ringen op de bovenkant en op de rand eronder. Hoe meer kaarsjes, hoe dichter ze op elkaar staan.
function slots(n, front) {
  // Bij kleine aantallen staat de helft op de bovenkant en de helft op de rand eronder.
  const above = n < 3 ? n : Math.ceil(n / 2);
  // Op een taart met een breed voorwerp achterop blijven kleine aantallen vooraan zichtbaar.
  if (front && n <= 10) {
    const arc=(count,r,y,step)=>Array.from({length:count},(_,i)=>{
      const a=.16+(i-(count-1)/2)*step;
      return [Math.sin(a)*r,y,Math.cos(a)*r];
    });
    return {size:1,list:[...arc(above,TOP-.2,DECK,.5),...arc(n-above,LEDGE-.36,MID,.42)]};
  }
  for (const gap of [.46,.38,.31,.25,.2,.16,.13]) {
    const rings = [];
    for (let r = TOP - .2; r > 1.16; r -= gap) rings.push([r, DECK]);
    for (let r = LEDGE - .18; r > TOP + .16; r -= gap) rings.push([r, MID]);
    const room = rings.map(([r]) => Math.floor(tau * r / gap));
    const total = room.reduce((a, b) => a + b, 0);
    if (total < n && gap > .13) continue;
    let left = Math.min(n, total), space = total;
    const list = [], few = left <= room[0], rim = rings.findIndex(([, y]) => y === MID);
    rings.forEach(([r, y], k) => {
      // Weinig kaarsjes staan in één ring per laag; meer worden eerlijk over de ringen verdeeld.
      const here = few ? (k ? k === rim ? left - above : 0 : above) : Math.round(left * room[k] / space);
      if (!few) { left -= here; space -= room[k]; }
      for (let i = 0; i < here; i++) {
        const a = tau * i / here + k * 1.3 + .35;
        list.push([Math.sin(a) * r, y, Math.cos(a) * r]);
      }
    });
    return { list, size:gap / .46 };
  }
}

export function cake(root, kit, { cream, sponge, accent, front=false }) {
  const { group, lathe, ball, disc, batch, solid } = kit;
  const body = group(root);
  lathe(body, '#f3f6ff', [[0,FLOOR-.28],[1.1,FLOOR-.28],[1.25,FLOOR-.14],[3.2,FLOOR-.1],[3.28,FLOOR-.02],[3.2,FLOOR+.02],[0,FLOOR+.02]], 72);
  const tier = (r, y, h) => {
    lathe(body, sponge, [[0,y],[r-.03,y],[r,y+.05],[r,y+h-.1],[0,y+h-.1]], 72);
    lathe(body, cream, [[r-.05,y+h-.26],[r+.05,y+h-.22],[r+.07,y+h-.1],[r+.02,y+h-.02],[r-.09,y+h],[0,y+h]], 72);
    // Glazuur dat ongelijk over de rand loopt.
    const drops = Math.round(r * 13);
    for (let i = 0; i < drops; i++) {
      const a = tau * i / drops, long = .16 + .15 * Math.sin(i * 2.1) * Math.cos(i * 1.3);
      ball(body, cream, Math.sin(a) * (r + .012), y + h - .23 - long * .6, Math.cos(a) * (r + .012), .085, .1 + long, .06);
    }
    const pearls = Math.round(r * 17);
    for (let i = 0; i < pearls; i++) {
      const a = tau * i / pearls;
      ball(body, i % 2 ? '#fffaf0' : accent, Math.sin(a) * (r + .05), y + .05, Math.cos(a) * (r + .05), .085);
    }
  };
  tier(LEDGE, FLOOR, MID - FLOOR);
  tier(TOP, MID, DECK - MID);
  solid(body);

  const stick = new THREE.CylinderGeometry(.052, .052, .56, 8).translate(0, .28, 0);
  const wick = new THREE.CylinderGeometry(.008, .008, .09, 4).translate(0, .6, 0);
  const fire = new THREE.LatheGeometry([[0,0],[.045,.05],[.058,.1],[.04,.18],[.014,.25],[0,.29]].map(p => new THREE.Vector2(...p)), 10).translate(0, .6, 0);
  const sticks = batch(root, stick, '#ffffff', 700), wicks = batch(root, wick, '#38304a', 700);
  const flames = batch(root, fire, new THREE.MeshBasicMaterial({ color:'#ffffff' }), 700);
  const paint = ['#ff6d6d','#ffd34d','#62d6c3','#7ea6ff','#ffffff'];
  let want = 0, now = 0, plan = slots(0), laid = 0;
  return {
    set(n) { want = Math.max(0, n || 0); plan = slots(want,front); laid = plan.list.length; now = Math.min(now, laid); if (calm()) now = laid; },
    update(t, dt) {
      now += (laid - now) * (1 - Math.exp(-dt * 5));
      if (laid - now < .02 || !dt) now = laid;
      const n = Math.ceil(now), size = .4 + .6 * plan.size;
      const pose = extra => (o, i) => {
        const [x, y, z] = plan.list[i], grow = Math.min(1, Math.max(.05, (now - i) * .5 + .05));
        o.position.set(x, y - .01, z);
        o.scale.set(size, size * grow, size);
        return extra(o, i);
      };
      sticks.update(n, pose((o, i) => paint[i % paint.length]));
      wicks.update(n, pose(() => null));
      flames.update(n, pose((o, i) => {
        const f = Math.sin(t * 9 + i * 4.7) * .5 + Math.sin(t * 5.3 + i) * .5;
        o.scale.y *= 1 + .1 * f;
        o.rotation.z = .05 * f;
        // Bij verticaal rekken moet de vlam op de lont blijven staan.
        o.position.y -= .6 * size * .1 * f;
        return i % 3 ? '#ffb52e' : '#ffcf55';
      }));
    },
  };
}

const frame = { height:7.7, width:8, dir:[1.6,3.7,10], look:[0,-.35,0], halo:'#ffb978' };
export { DECK, frame as cakeFrame };

// De oudste mens: een schommelstoel met een plaid, boven op de taart.
function oldest(root, kit) {
  const { group, rod, box, ball, curve, solid } = kit;
  const all = group(root), top = cake(all, kit, { cream:'#fff3df', sponge:'#d96c7c', accent:'#ffd36b' });
  const chair = group(all, 0, DECK, 0), wood = '#9a5426', dark = '#7a3d1c';
  for (const s of [-1, 1]) {
    curve(chair, dark, [[s*.56,.28,-1.02],[s*.56,.09,-.55],[s*.56,.05,0],[s*.56,.11,.55],[s*.56,.29,.98]], .055);
    rod(chair, wood, [s*.56,.08,.42], [s*.56,1.13,.5], .05);
    rod(chair, wood, [s*.56,.08,-.4], [s*.5,2.25,-.82], .055);
    curve(chair, wood, [[s*.55,1.2,-.58],[s*.6,1.2,0],[s*.6,1.17,.5],[s*.6,1.08,.66]], .06);
    ball(chair, dark, s*.5, 2.29, -.83, .09);
  }
  for (const [y, z] of [[.36,.44],[.36,-.45]]) rod(chair, dark, [-.55,y,z], [.55,y,z], .035);
  box(chair, wood, 0, .73, 0, 1.2, .11, 1.12, .05);
  for (let i = 0; i < 5; i++) rod(chair, wood, [-.36+i*.18,.78,-.53], [-.34+i*.17,2.05,-.77], .032);
  box(chair, dark, 0, 2.1, -.79, 1.08, .3, .085, .04).rotation.x = -.19;
  box(chair, '#4f8f8b', 0, .84, .02, .98, .17, .94, .08);
  // Plaid over de armleuning.
  const plaid = group(chair, .61, 1.27, -.02);
  for (let i = 0; i < 6; i++) box(plaid, i % 2 ? '#f6d9a8' : '#d9503f', .055, -.34, -.32 + i * .13, .05, .76, .132, .02);
  for (let i = 0; i < 6; i++) box(plaid, i % 2 ? '#f6d9a8' : '#d9503f', -.04, .03, -.32 + i * .13, .2, .055, .132, .02);
  for (let i = 0; i < 12; i++) box(plaid, '#f6d9a8', .06, -.76, -.35 + i * .064, .02, .1, .02);
  solid(chair);
  return {
    ...frame,
    set(n) { top.set(n); },
    update(t, dt) {
      top.update(t, dt);
      chair.rotation.x = .055 * Math.sin(t * 1.3);
      all.rotation.y = -.5 + .16 * Math.sin(t * .4);
    },
  };
}

// De oudste goudvis: zijn kom staat op de taart.
function goldfish(root, kit) {
  const { group, ball, plate, lathe, ring, curve, solid, gloss } = kit;
  const all = group(root), top = cake(all, kit, { cream:'#e9fbff', sponge:'#3fa7b8', accent:'#ffab4d' });
  const bowl = group(all, 0, DECK + 1.06, 0);
  const inside = group(bowl);
  lathe(inside, '#e8c68d', [[0,-.99],[.5,-.94],[.78,-.7],[.72,-.64],[.3,-.6],[0,-.62]]);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = Math.sqrt(i / 26) * .7;
    ball(inside, ['#ffffff','#f59c7a','#8fd8d2','#ffd98c'][i % 4], Math.sin(a)*r, -.63 + .02 * (i % 3), Math.cos(a)*r, .06, .045, .06);
  }
  for (const [x, z, h] of [[-.42,-.3,.95],[-.3,-.42,.7],[.46,-.34,.62]])
    curve(inside, '#2f9d5a', [[x,-.66,z],[x+.07,-.66+h*.35,z],[x-.05,-.66+h*.7,z],[x+.05,-.66+h,z]], .035);
  solid(inside);
  const glass = new THREE.MeshPhongMaterial({ color:'#cdf3ff', transparent:true, opacity:.13, shininess:120, specular:'#ffffff', depthWrite:false });
  const water = new THREE.MeshPhongMaterial({ color:'#5fd2f5', transparent:true, opacity:.15, shininess:60, specular:'#bfefff', depthWrite:false, side:THREE.DoubleSide });
  const profile = (r, to) => Array.from({ length:19 }, (_, i) => { const a = -Math.PI/2 + (to + Math.PI/2) * i / 18; return [Math.max(0, Math.cos(a) * r), Math.sin(a) * r]; });
  lathe(bowl, water, [...profile(1.02, .5), [0, 1.02 * Math.sin(.5)]], 48);
  lathe(bowl, glass, profile(1.09, .92), 48);
  ring(bowl, '#e6fbff', 0, 1.09 * Math.sin(.92), 0, 1.09 * Math.cos(.92), .045).rotation.x = Math.PI / 2;
  const fish = group(bowl), swim = group(fish, 0, 0, .34), shine = gloss('#ff7a10', 50);
  shine.emissive.set('#c23c00');
  ball(swim, shine, 0, 0, 0, .46, .29, .18);
  ball(swim, gloss('#ffc06a', 40), .02, -.09, 0, .31, .16, .135);
  const fin = (pts, x, y, z) => plate(swim, '#ff6a13', pts, .025, .008).position.set(x, y, z);
  fin([[-.2,0],[-.02,.2],[.2,.17],[.17,0]], -.02, .19, 0);
  fin([[-.12,0],[-.16,-.15],[.05,0]], -.08, -.2, 0);
  const tail = group(swim, -.36, 0, 0);
  plate(tail, '#ff6a13', [[.05,0],[-.12,.13],[-.4,.27],[-.34,.05],[-.36,-.04],[-.42,-.25],[-.12,-.12]], .025, .01);
  for (const s of [-1, 1]) {
    ball(swim, '#ffffff', .24, .06, s*.125, .062, .062, .035);
    ball(swim, '#141a33', .255, .06, s*.152, .034, .036, .018);
    const side = plate(swim, '#ff6a13', [[0,0],[-.18,.05],[-.2,-.09]], .02, .006);
    side.position.set(.04, -.06, s*.16);
    side.rotation.y = s*.6;
  }
  const bubbles = [0,1,2,3].map(i => ball(bowl, glass, 0, 0, 0, .035 + .012 * (i % 3)));
  return {
    ...frame, halo:'#6fe0ff',
    set(n) { top.set(n); },
    update(t, dt) {
      top.update(t, dt);
      all.rotation.y = .15 * Math.sin(t * .35);
      fish.rotation.y = .1 + .55 * Math.sin(t * .5);
      fish.position.y = -.02 + .07 * Math.sin(t * 1.1);
      tail.rotation.y = .45 * Math.sin(t * 6);
      swim.rotation.y = .1 * Math.sin(t * 6 + 1);
      bubbles.forEach((b, i) => { const k = (t * .33 + i * .27) % 1; b.position.set(.42 + .05 * Math.sin(t * 3 + i * 2), -.5 + k, .18 + i * .05); b.visible = k < .97; });
    },
  };
}

// Neptunus loopt één keer rond de zon. Elk aardje op zijn baan is één jaar bij ons.
function neptune(root, kit, item) {
  const { group, ball, flat, batch, mesh } = kit;
  const all = group(root);
  all.rotation.x = .1;
  const A = 3.75, B = 3.35;
  const at = (a, out = 0) => [Math.sin(a) * (A + out), 0, Math.cos(a) * (B + out)];
  const path = (rx, rz, color, thick) => mesh(all, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length:64 }, (_, i) => V(Math.sin(tau*i/64)*rx, 0, Math.cos(tau*i/64)*rz)), true), 160, thick, 6, true), flat(color));
  path(A, B, '#8d74d8', .018);
  path(1.35, 1.2, '#7aa2ff', .013);
  ball(all, flat('#ffc83d'), 0, 0, 0, .62);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map:disc(), color:'#ffb33a', transparent:true, blending:THREE.AdditiveBlending, depthWrite:false }));
  glow.scale.setScalar(3.4);
  all.add(glow);
  const earth = group(all);
  const small = new THREE.SphereGeometry(1, 16, 12);
  mesh(earth, small, new THREE.MeshStandardMaterial({ map:planetSkin(['#2b6df0','#2b6df0'], true), roughness:.7 })).scale.setScalar(.17);
  const giant = group(all);
  const skin = mesh(giant, new THREE.SphereGeometry(.88, 48, 32), new THREE.MeshStandardMaterial({ map:planetSkin(['#2749c9','#3f74ee','#5d98ff','#3a6be6','#2f58d8','#4c86f7','#274bc4'], false, item.signs), roughness:.62 }));
  giant.rotation.z = .42;
  const beads = batch(all, new THREE.SphereGeometry(1, 12, 9), new THREE.MeshStandardMaterial({ map:planetSkin(['#2b6df0','#2b6df0'], true), roughness:.7 }), 900);
  const start = .62;
  let want = 0, now = 0;
  return {
    height:7.5, width:9.4, dir:[0,6.2,10], look:[0,0,0], halo:'#9a7bff',
    set(n) { want = Math.min(900, Math.max(0, n || 0)); now = Math.min(now, want); if (calm()) now = want; },
    update(t, dt) {
      now += (want - now) * (1 - Math.exp(-dt * 4));
      if (want - now < .05 || !dt) now = want;
      // Veel aardjes komen in meer rijen naast elkaar, zodat je ze blijft zien.
      const rows = Math.min(5, Math.ceil(want / 130)), size = Math.max(.055, Math.min(.17, tau * 3.5 * rows / Math.max(want, 1) * .42));
      const p = at(start);
      giant.position.set(...p);
      skin.rotation.y = t * .25;
      const e = t * 1.1;
      earth.position.set(Math.sin(e) * 1.35, 0, Math.cos(e) * 1.2);
      earth.rotation.y = t;
      beads.update(Math.ceil(now), (o, i) => {
        o.position.set(...at(start + tau * (i + .5) / Math.max(want, 1), (i % rows - (rows - 1) / 2) * size * 2.15));
        o.scale.setScalar(size * Math.min(1, now - i + .001));
        o.rotation.y = t * .6 + i;
      });
    },
  };
}

function disc() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 14, 64, 64, 64);
  g.addColorStop(0, '#fffd'); g.addColorStop(.3, '#fff5'); g.addColorStop(1, '#fff0');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
function planetSkin(bands, land, signs) {
  const c = document.createElement('canvas');
  const k = signs ? 4 : 1;
  c.width = 256 * k; c.height = 128 * k;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
  x.scale(k, k);
  bands.forEach((color, i) => g.addColorStop(i / (bands.length - 1), color));
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 128);
  if (land) {
    x.fillStyle = '#62c47c';
    for (const [a, b, r, s] of [[52,42,20,.8],[72,78,13,1.5],[142,50,17,1.4],[176,36,30,.6],[214,88,14,.7]]) { x.beginPath(); x.ellipse(a, b, r, r * s, .3, 0, tau); x.fill(); }
    x.fillStyle = '#f4faff';
    x.fillRect(0, 0, 256, 9); x.fillRect(0, 118, 256, 10);
  } else {
    x.globalAlpha = .2; x.fillStyle = '#dcebff';
    for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse((i * 67) % 256, 20 + (i * 37) % 90, 26, 1.8, 0, 0, tau); x.fill(); }
    x.globalAlpha = .55; x.fillStyle = '#1c36a0';
    x.beginPath(); x.ellipse(96, 78, 17, 8, 0, 0, tau); x.fill();
  }
  // Op het startscherm drijven de witte wolken van Neptunus als rekentekens voorbij.
  if (signs) {
    x.globalAlpha = .5; x.strokeStyle = '#dcebff'; x.lineCap = 'round'; x.lineWidth = 3.4;
    const bar = (a, b, u, v) => { x.beginPath(); x.moveTo(a - u, b - v); x.lineTo(a + u, b + v); x.stroke(); };
    for (const a of [0, 128]) {
      bar(a + 22, 60, 8, 0); bar(a + 22, 60, 0, 8);
      bar(a + 64, 46, 8, 0); bar(a + 64, 54, 8, 0);
      bar(a + 106, 62, 6, 6); bar(a + 106, 62, 6, -6);
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export default [oldest, goldfish, neptune];
