import { t } from './taal.js';
import { dailyId, dateKey, firstDay, isDate } from './rules.js';
import { read, settings } from './store.js';
import { byNumber, library, loadScenes } from './catalog.js';
import { worldColours } from './puzzles.js';
import { asset } from './address.js';
import { resend } from './others.js';
import { href, icon, names, dateText, params, setupPage } from './ui.js';

// Het startscherm toont elke dag het mooiste beeld uit de Daily: per puzzel het nummer van de vraag.
const covers = { 1:2, 2:2, 3:1, 4:0, 5:0, 6:0, 7:2, 8:2, 9:1, 10:1, 11:1, 12:2, 13:2, 14:2, 15:2, 16:2, 17:2, 18:1,
  19:0, 20:2, 21:2, 22:1, 23:2, 24:1, 25:1, 26:2, 27:0, 28:2, 29:1, 30:0 };

// Een uitdaging van een vriend: ?vs=<score>.<dag>. Een dag die hier nog niet begonnen is, telt niet.
function challenge(today) {
  const [, score, day] = /^(\d{1,3})\.([\d-]{10})$/.exec(params.get('vs')) || [];
  return score >= 1 && score <= 100 && isDate(day) && day >= firstDay && day <= today ? { score:Number(score), day } : null;
}

export function home() {
  const page = setupPage('');
  const today = dateKey();
  const friend = challenge(today), day = friend?.day || today;
  const result = read('result.daily.' + day);
  const started = read('draft.daily.' + day);
  const cta = result ? t('Bekijk je score', 'View your score') : started ? t('Speel verder', 'Continue') : t('Speel', 'Play');
  const puzzle = byNumber(library, dailyId(day)), at = covers[puzzle.id];
  document.body.insertAdjacentHTML('afterbegin', `<div class="day" aria-hidden="true">
    <picture><source media="(max-width:859px)" srcset="${asset(`pics/cover-${puzzle.id}-tall.webp`)}">
    <img src="${asset(`pics/cover-${puzzle.id}.webp`)}" alt="" width="1600" height="750"></picture><canvas></canvas><div id="labels" hidden></div></div>`);
  page.innerHTML = `
    <section class="intro-day">
      <a class="day-link" href="${href('calendar')}" title="${names.calendar}">
        <span>${dateText(day, { weekday: 'long', month: 'long', day: 'numeric' })}</span>${icon('next')}</a>
      <h1>${t('De Daily', 'The Daily')}</h1>
      <p>${friend ? t(`Je vriend haalde ${friend.score} van de 100. Kun jij dat ${friend.score < 100 ? 'beter' : 'ook'}?`,
        `Your friend scored ${friend.score} out of 100. Can you ${friend.score < 100 ? 'beat' : 'match'} that?`)
        : t('Schat drie getallen die samen één som vormen.', 'Guess three numbers that make one sum.')}</p>
      <div class="start"><a class="play" href="${href('', { daily: day, vs: friend?.score })}">
        ${icon(result ? 'check' : 'play')}${cta}${result ? '<b>' + result.score + '/100</b>' : ''}</a>
        <a class="how-link" href="${href('how', { vs:friend && params.get('vs') })}">${names.how}</a></div>
    </section>`;
  resend();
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
