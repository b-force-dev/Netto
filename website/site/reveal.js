// De onthulling, voor elke puzzel hetzelfde: elk beeld loopt van je gok naar het echte getal,
// daarna staan de drie dingen naast elkaar, elk in hun eigen kleur, met de som ertussen.
import * as THREE from 'three';
import { calm, ease } from './worlds.js';
import { portions } from './slow.js';

// show(item, getal, echt) zet een beeld op het toneel en geeft de wereld terug; made(item) is een wereld die er al is.
export function reveals(stage, canvas, show, made) {
  // Alle beelden gebruiken deze schaduw. Wisselt de soort halverwege, dan maakt three elke shader opnieuw en staat de pagina ruim een seconde stil.
  stage.r.shadowMap.type = THREE.PCFSoftShadowMap;
  portions(stage);
  const sum = {
    still:true, labels:[], parts:[], chosen:-1,
    draw(stage, dt) {
      const { r, W, H, rect } = stage, { parts, chosen } = this;
      const left = matchMedia('(min-width:860px)').matches ? document.querySelector('#board').offsetWidth : 0;
      const k = calm() ? 1 : 1 - Math.exp(-dt * 7), room = W - left;
      for (const [i,part] of parts.entries()) part.size += ((chosen < 0 ? 1 : i === chosen ? 2.6 : .8) - part.size) * k;
      const total = parts.reduce((all,part) => all + part.size, 0);
      let x = left;
      r.setScissorTest(true);
      for (const [i,part] of parts.entries()) {
        const width = i === parts.length - 1 ? W - x : Math.round(room * part.size / total);
        if (this.signs[i]) Object.assign(this.signs[i].style, { transform:`translate(${x + width}px,${H / 2}px) translate(-50%,-50%)`, visibility:'' });
        if (width > 1) {
          const { world, cam } = part, tan = Math.tan(cam.fov * Math.PI / 360);
          // Een wereld die naar de maat van het beeld kijkt, ziet hier alleen haar eigen strook.
          if (part.rect.w !== width || part.rect.h !== H) part.rect = { x:0, y:0, w:width, h:H };
          stage.rect = part.rect;
          world.high = H > width * .95;
          world.update(stage.now, dt, cam);
          const { look, dir, d, fitH, fitW, R, tall = 1 } = world.view();
          const far = d || (fitH ? Math.max(fitH / (2 * tan * .8), fitW / (2 * tan * 1.1 * width / H)) : R / (tan * Math.min(width / H, tall)));
          cam.aspect = width / H;
          cam.far = Math.max(300, far * 6);
          cam.position.copy(look).addScaledVector(dir.clone().normalize(), far);
          cam.lookAt(look);
          cam.updateProjectionMatrix();
          r.setViewport(x, 0, width, H);
          r.setScissor(x, 0, width, H);
          r.render(world.scene, cam);
        }
        part.from = x;
        x += width;
      }
      stage.rect = rect;
      r.setScissorTest(false);
      r.setViewport(0, 0, W, H);
    },
  };
  function together({ items, truth, op }, chosen = -1, opening = false) {
    let ready;
    if (stage.world !== sum) {
      sum.parts = items.map((item,i) => {
        show(item, truth[i], true);
        made(item).rest?.(); // een grapje is hier klaar
        return { world:made(item), size:opening && i < items.length - 1 ? 0 : 1, rect:{}, cam:new THREE.PerspectiveCamera(36, 1, .1, 900) };
      });
      document.querySelector('#signs')?.remove();
      const box = document.createElement('div');
      box.id = 'signs';
      box.innerHTML = [op, '='].map(sign => `<b style="visibility:hidden">${sign}</b>`).join('');
      canvas.parentElement.append(box);
      sum.signs = [...box.children];
      stage.names([]);
      ready = stage.show(sum);
    }
    sum.chosen = chosen;
    stage.dirty = true;
    return ready;
  }
  const partAt = x => sum.parts.findLastIndex(part => x >= part.from);

  // Eerst je gok, dan telt het beeld door naar het echte getal.
  async function reveal(game) {
    const { items, guesses, truth, on, set, land, done } = game;
    for (const [i,item] of items.entries()) {
      const from = guesses[i] || 1, to = truth[i];
      on(i);
      show(item, from);
      set(i, from);
      await stage.wait(i ? .45 : .7);
      const start = stage.now, time = from === to ? .3 : i === items.length - 1 ? 1.3 : 1;
      for (let k = 0; k < 1;) {
        await stage.wait(.05);
        k = Math.min(1, (stage.now - start) / time);
        const n = k < 1 ? Math.round(from + (to - from) * ease(k)) : to;
        if (k < 1 && n !== to) { show(item, n); set(i, n); }
      }
      show(item, to, true);
      land(i);
      await stage.wait(calm() ? .9 : made(item).party || .9); // een beeld met een grapje krijgt er even de tijd voor
    }
    game.close();
    together(game, -1, true);
    await stage.wait(1);
    done();
  }
  function skip(game) {
    stage.clearTimers();
    return together(game);
  }
  // Dit beeld komt niet meer terug: wat er nog voor klaarstond, hoeft niet meer.
  const forget = item => { const world = made(item); if (world) world.scene.userData.gone = true; };
  return { together, partAt, reveal, skip, forget };
}
