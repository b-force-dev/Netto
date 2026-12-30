import { t } from './taal.js';
import { dailyId, dateKey } from './rules.js';
import { read, results, settings } from './store.js';
import { byNumber, library, loadScenes } from './catalog.js';
import { worldColours } from './puzzles.js';
import { asset } from './address.js';
import { href, icon, names, dateText, setupPage } from './ui.js';

// Het startscherm toont elke dag het mooiste beeld uit de Daily: per puzzel het nummer van de vraag.
const covers = { 1:2, 2:2, 3:1, 4:0, 5:0, 6:0, 7:2, 8:2, 9:1, 10:1, 11:1, 12:2, 13:2, 14:2, 15:2, 16:2, 17:0, 18:1 };

export function home() {
  const page = setupPage('');
  const today = dateKey();
  const result = read('result.daily.' + today);
  const started = read('draft.daily.' + today);
  const cta = result ? t('Bekijk je score', 'View your score') : started ? t('Speel verder', 'Continue') : t('Speel', 'Play');
  const puzzle = byNumber(library, dailyId(today)), at = covers[puzzle.id];
  const played = results('library').length;
  const games = [
    ['library', names.library, played ? played + '/' + library.length : ''],
    ['connection', t('Verbanden', 'Connections')], ['race', names.race], ['chain', names.chain],
  ];
  document.body.insertAdjacentHTML('afterbegin', `<div class="day" aria-hidden="true">
    <picture><source media="(max-width:859px)" srcset="${asset(`pics/cover-${puzzle.id}-tall.webp`)}">
    <img src="${asset(`pics/cover-${puzzle.id}.webp`)}" alt="" width="1600" height="750"></picture><canvas></canvas><div id="labels" hidden></div></div>`);
  page.innerHTML = `
    <section class="intro-day">
      <a class="day-link" href="${href('calendar')}" title="${names.calendar}">
        <span>${dateText(today, { weekday: 'long', month: 'long', day: 'numeric' })}</span>${icon('next')}</a>
      <h1>${t('De Daily', 'The Daily')}</h1>
      <a class="play" href="${href('', { daily: today })}">
        ${icon(result ? 'check' : 'play')}${cta}${result ? '<b>' + result.score + '/100</b>' : ''}</a>
    </section>
    <nav class="games" aria-label="${t('Meer spelen', 'More ways to play')}">
      ${games.map(([mode, name, note]) => `<a href="${href(mode)}">${name}${note ? `<small>${note}</small>` : ''}${icon('arrow')}</a>`).join('')}
    </nav>`;
  showDay(document.querySelector('.day'), puzzle, puzzle.items[at]);
  // Een open startscherm volgt de lokale daggrens ook na slaapstand.
  const checkDate = () => { if (!document.hidden && dateKey() !== today) location.reload(); };
  document.addEventListener('visibilitychange', checkDate);
  setInterval(checkDate, 15000);
}

// Eerst een foto van het beeld, daarna hetzelfde beeld in 3D.
async function showDay(box, puzzle, item) {
  const photo = box.querySelector('img'), canvas = box.querySelector('canvas');
  const setColour = colour => {
    document.body.dataset.world = colour;
    const tint = getComputedStyle(document.body).getPropertyValue('--bg').trim();
    document.querySelector('meta[name=theme-color]').content = document.documentElement.style.background = tint;
  };
  setColour(item.palette || worldColours[item.world]);
  if (!settings().worlds) return;
  try {
    await photo.decode().catch(() => {});
    const open = await loadScenes(puzzle);
    const scene = open(canvas, setColour);
    canvas.addEventListener('webglcontextlost', () => box.classList.remove('ready'), { once:true });
    item.signs = true;
    scene.look(item, 0);
    requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('ready')));
  } catch { /* De foto blijft staan. */ }
}
