// Bij 404.html: een kaartenhuis dat één keer inzakt. Zonder beweging of zonder 3D ligt het er al.
import { settings } from './store.js';
// Zelfde als in ui.js: een klik met een schuivende vinger mag geen link verslepen.
document.addEventListener('dragstart', event => event.preventDefault());

const box = document.querySelector('.day'), canvas = box.querySelector('canvas'), { motion, worlds } = settings();
document.documentElement.dataset.motion = motion ? 'on' : 'off';
function fallen() {
  box.classList.remove('ready');
  box.querySelector('source').srcset = 'site/pics/lost-down-tall.webp';
  box.querySelector('img').src = 'site/pics/lost-down.webp';
}
async function collapse() {
  const [{ scenes }, model] = await Promise.all([import('./mini/scenes.js'), import('./mini/collapse.js')]);
  const item = { palette:'teal' }, scene = scenes({ items:[item] }, canvas, () => {}, [model.collapse]);
  canvas.addEventListener('webglcontextlost', fallen, { once:true });
  await scene.look(item, 0);
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('ready')));
  // Als alles ligt, hoeft de videokaart niets meer te doen, behalve als het venster verandert.
  let timer;
  const rest = () => { clearTimeout(timer); delete canvas.dataset.away; timer = setTimeout(() => { canvas.dataset.away = 1; }, 9000); };
  addEventListener('resize', rest);
  rest();
}
if (motion && worlds && !matchMedia('(prefers-reduced-motion: reduce)').matches) collapse().catch(fallen);
else fallen();
