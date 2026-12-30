import * as THREE from 'three';
import { lights, V } from './worlds.js';
import { glowTexture } from './models.js';
import { tools } from './mini/kit.js';

// De kaarten delen een WebGL-context. De drie uitsneden volgen ieder de kanteling van hun kaart.
export async function playCards(preview, puzzle, signal) {
  const surface = document.createElement('canvas');
  const context = surface.getContext('webgl2', { antialias:true, powerPreference:'low-power' });
  if (!context) return;
  const renderer = new THREE.WebGLRenderer({ canvas:surface, context });
  const cards = [], kit = tools(), glow = glowTexture();
  const camera = new THREE.PerspectiveCamera(36, .75, .1, 900);
  const axis = V(0,1,0), offset = V();
  const width = Math.min(288, Math.ceil(preview.querySelector('.part').offsetWidth * Math.max(1.35,devicePixelRatio) / 3)*3);
  const height = width * 4/3;
  let frame, last = 0, time = 0, visible = false, closed = false;
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    resume();
  });
  function close() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener('visibilitychange', resume);
    signal.removeEventListener('abort', close);
    preview.classList.remove('ready');
    for (const { scene, canvas } of cards) {
      canvas.remove();
      scene.traverse(node => {
        node.geometry?.dispose();
        node.material?.dispose?.();
        if (node.isInstancedMesh) node.dispose();
      });
    }
    glow.dispose();
    renderer.dispose();
    if (!context.isContextLost()) renderer.forceContextLoss();
  }
  function resume() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!closed && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    if (closed || !visible || document.hidden) return;
    if (!preview.isConnected || context.isContextLost()) return close();
    frame = requestAnimationFrame(draw);
    if (last && now-last < 32) return;
    const dt = last ? Math.min((now-last)/1000,.08) : 0;
    time += dt;
    last = now;
    try {
      const turn = parseFloat(preview.style.getPropertyValue('--turn')) || 0;
      const lift = parseFloat(preview.style.getPropertyValue('--lift')) || 0;
      for (const [i,card] of cards.entries()) {
        const { model, scene, look, dir } = card;
        model.update?.(time,dt);
        card.yaw += (.13*Math.sin(time*.85+i*.8) + turn*.024-card.yaw)*dt*7;
        card.pitch += (lift*.018-card.pitch)*dt*7;
        offset.copy(dir).applyAxisAngle(axis,card.yaw);
        offset.y -= card.pitch;
        camera.position.copy(look).addScaledVector(offset.normalize(),card.distance);
        camera.lookAt(look);
        renderer.setViewport(i*width,0,width,height);
        renderer.setScissor(i*width,0,width,height);
        renderer.render(scene,camera);
      }
      for (const [i,card] of cards.entries()) {
        card.ctx.drawImage(surface,i*width,0,width,height,0,0,width,height);
      }
      preview.classList.add('ready');
    } catch { close(); }
  }
  signal.addEventListener('abort', close, { once:true });
  surface.addEventListener('webglcontextlost', close, { once:true });
  try {
    const { default:subjects } = await puzzle.loadModels();
    if (closed) return;
    renderer.setSize(width*3,height,false);
    renderer.setScissorTest(true);
    for (const [i,part] of preview.querySelectorAll('.part').entries()) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(getComputedStyle(part).getPropertyValue('--bg').trim());
      lights(scene,'#f4f9ff','#7b8dbc',2.85);
      const rim = new THREE.DirectionalLight('#a1dcff',2.35);
      rim.position.set(6,4,-6);
      scene.add(rim);
      const model = subjects[i](kit.group(scene),kit,puzzle.items[i]);
      model.set?.(0,false);
      const dir = V(...(model.dir || [2.4,1.8,9])).normalize();
      const look = V(...(model.look || [0,0,0]));
      const pool = new THREE.Sprite(new THREE.SpriteMaterial({
        map:glow, color:model.halo || '#72bdff', opacity:.4, transparent:true,
        blending:THREE.AdditiveBlending, depthWrite:false,
      }));
      pool.position.copy(look).addScaledVector(dir,-6);
      pool.scale.set(18,18,1);
      scene.add(pool);
      // Houd ook bij het draaien de vleugels, toetsen en pizzaborden vrij van de rand.
      const margin = { 7:[1,1.08,1], 11:[1,1.32,1], 15:[1.08,1.08,1], 17:[1,1.16,1.13] }[puzzle.id]?.[i] || 1;
      const span = Math.max(model.height || 8,(model.width || 8)/camera.aspect);
      const distance = margin * span / (2*Math.tan(camera.fov*Math.PI/360));
      cards.push({ canvas, ctx:canvas.getContext('2d',{alpha:false}), scene, model, dir, look, distance, yaw:0, pitch:0 });
      part.append(canvas);
    }
    document.addEventListener('visibilitychange',resume);
    observer.observe(preview);
  } catch { close(); }
}
