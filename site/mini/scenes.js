import * as THREE from 'three';
import { Stage, V, calm, ease, lights } from '../worlds.js';
import { glowTexture } from '../models.js';
import { tools } from './kit.js';

// Eén renderer per puzzel. Alleen een vraag die de speler opent krijgt een model.
export function scenes(puzzle, canvas, setColour, subjects) {
  const stage = new Stage(canvas, 30);
  const made = new Map(), kit = tools(), glow = glowTexture();

  function create(item, coloured = canvas.closest('#tomorrow, #tryout') || document.body) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(getComputedStyle(coloured).getPropertyValue('--bg').trim());
    lights(scene, '#f4f9ff', '#7b8dbc', 2.85);
    const rim = new THREE.DirectionalLight('#a1dcff', 2.35);
    rim.position.set(6,4,-6);
    scene.add(rim);
    const root = kit.group(scene);
    const model = subjects[puzzle.items.indexOf(item)](root, kit, item);
    const dir = V(...(model.dir || [2.4,1.8,9]));
    const look = V(...(model.look || [0,0,0]));
    const pool = new THREE.Sprite(new THREE.SpriteMaterial({
      map:glow, color:model.halo || '#72bdff', opacity:.4, transparent:true,
      blending:THREE.AdditiveBlending, depthWrite:false,
    }));
    pool.position.copy(look).addScaledVector(dir.clone().normalize(),-6);
    pool.scale.set(18,18,1);
    scene.add(pool);
    const view = { look,dir,fitW:model.width || 8,fitH:model.height || 8,snap:6 };
    let shown = null, revealed = false;
    return {
      scene, labels:[], still:true,
      view:() => view,
      set(n, real) {
        if (shown === n && revealed === real) return;
        shown = n;
        revealed = real;
        stage.dirty = true;
        model.set?.(n,real);
      },
      update(now,dt) {
        const still = calm();
        model.update?.(still ? 0 : now, still ? 0 : dt);
      },
    };
  }
  // Het resultaat is klaar zodra een nieuw beeld er staat.
  function show(item, n, real=false) {
    let world = made.get(item);
    const fresh = !world || world !== stage.world;
    if (fresh) setColour(item.palette);
    if (!world) { world = create(item); made.set(item,world); }
    world.set(n,real);
    if (fresh) return stage.show(world);
  }
  // Bouwt een beeld dat straks pas aan de beurt is, in zijn eigen kleur.
  function prepare(item) {
    if (made.has(item)) return;
    const colour = document.body.appendChild(document.createElement('i'));
    colour.dataset.world = item.palette;
    const world = create(item, colour);
    colour.remove();
    made.set(item,world);
    world.set(0,false);
    stage.prepare(world);
  }
  function answer(item) { show(item,item.truth,true); }
  // Aan het eind staan de drie dingen naast elkaar, elk in hun eigen kleur, met de som ertussen.
  const sum = {
    still:true, labels:[], cam:new THREE.PerspectiveCamera(36,1,.1,900), parts:[], chosen:-1,
    draw(stage, dt) {
      const { r, W, H } = stage, { cam, parts, chosen } = this;
      const left = matchMedia('(min-width:860px)').matches ? document.querySelector('#board').offsetWidth : 0;
      const k = calm() ? 1 : 1 - Math.exp(-dt * 7), room = W - left, tan = Math.tan(cam.fov * Math.PI / 360);
      for (const [i,part] of parts.entries()) part.size += ((chosen < 0 ? 1 : i === chosen ? 2.6 : .8) - part.size) * k;
      const total = parts.reduce((all,part) => all + part.size, 0);
      let x = left;
      r.setScissorTest(true);
      for (const [i,part] of parts.entries()) {
        const width = i === parts.length - 1 ? W - x : Math.round(room * part.size / total);
        if (this.signs[i]) this.signs[i].style.transform = `translate(${x + width}px,${H / 2}px) translate(-50%,-50%)`;
        if (width > 1) {
          const { world } = part, { look, dir, fitW, fitH } = world.view();
          world.update(stage.now, dt);
          const far = Math.max(fitH / (2 * tan * .8), fitW / (2 * tan * 1.1 * width / H));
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
      r.setScissorTest(false);
      r.setViewport(0, 0, W, H);
    },
  };
  function together({ items, truth, op }, chosen = -1, opening = false) {
    let ready;
    if (stage.world !== sum) {
      sum.parts = items.map((item,i) => {
        show(item, truth[i], true);
        return { world:made.get(item), size:opening && i < items.length - 1 ? 0 : 1 };
      });
      document.querySelector('#signs')?.remove();
      const box = document.createElement('div');
      box.id = 'signs';
      box.innerHTML = [op, '='].map(sign => `<b>${sign}</b>`).join('');
      canvas.parentElement.append(box);
      sum.signs = [...box.children];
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
      answer(item);
      land(i);
      await stage.wait(.9);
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
  return { look:show, prepare, together, partAt, reveal, skip };
}
