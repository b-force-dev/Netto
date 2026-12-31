// Leeftijd = een taart met zoveel kaarsjes.
import * as THREE from 'three';
import { calm } from '../worlds.js';
import { tau } from './kit.js';
import { goldfish } from './goldfish.js';
import { neptune } from './neptune.js';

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

export default [oldest, goldfish, neptune];
