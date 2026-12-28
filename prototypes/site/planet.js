import * as THREE from 'three';
import { makeGlobe } from './globe.js';

// De bol op de startpagina. Geen spel-loop, geluid of teller; hij draait langzaam.
export function planet(canvas, animate) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha:true, antialias:true, powerPreference:'low-power' });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, .1, 60);
  const R = 3;
  const { group, turn } = makeGlobe(R);
  group.rotation.set(.32, 0, -.2, 'ZXY');
  scene.add(group);
  camera.position.set(0, 0, 16.4);

  let visible = false, frame, last = 0;
  function paint(time) {
    turn.rotation.y = -1.75 + (animate ? time / 1000 * .045 : 0);
    renderer.render(scene, camera);
    canvas.classList.add('ready');
  }
  function tick(time) {
    if (time - last >= 1000 / 24) { paint(time); last = time; }
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && animate) frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.7, devicePixelRatio));
    renderer.setSize(width, height, false);
    paint(performance.now());
  }).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; resume(); }).observe(canvas);
  document.addEventListener('visibilitychange', resume);
  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(frame);
    canvas.classList.remove('ready');
  });
}
