import { t } from './taal.js';
import { dateKey, firstDay, isDate } from './rules.js';
import { read, settings } from './store.js';
import { covers, loadScenes, photoOf, puzzleOf } from './catalog.js';
import { worldColours } from './puzzles.js';
import { asset } from './address.js';
import { resend } from './others.js';
import { news } from './news.js';
import { openGame } from './round.js';
import { calmly, keep } from './ahead.js';
import { $, afterFloat, href, icon, names, dateText, params, seeResult, setupPage } from './ui.js';

// Een uitdaging van een vriend: ?vs=<score>.<dag>. Een dag die hier nog niet begonnen is, telt niet.
function challenge(today) {
  const [, score, day] = /^(\d{1,3})\.([\d-]{10})$/.exec(params.get('vs')) || [];
  return score >= 1 && score <= 100 && isDate(day) && day >= firstDay && day <= today ? { score:Number(score), day } : null;
}

// De tekst naast het beeld. Na inloggen verandert alleen die, het beeld loopt door.
function words() {
  const today = dateKey();
  const friend = challenge(today), day = friend?.day || today;
  const result = read('result.daily.' + day);
  const started = read('draft.daily.' + day);
  const cta = started ? t('Speel verder', 'Continue') : t('Speel', 'Play');
  $('.intro-day').innerHTML = `
      <a class="day-link" href="${href('calendar')}" title="${names.calendar}">
        <span>${dateText(day, { weekday: 'long', month: 'long', day: 'numeric' })}</span>${icon('next')}</a>
      <h1>${t('De Daily', 'The Daily').replace(/[A-Z]/g, '<span class="cap">$&</span>')}</h1>
      <p>${friend && result ? t(`Je vriend haalde ${friend.score}, jij ${result.score}.`, `Your friend scored ${friend.score}. You scored ${result.score}.`)
        : friend ? t(`Je vriend haalde ${friend.score} van de 100. Kun jij dat ${friend.score < 100 ? 'beter' : 'ook'}?`,
        `Your friend scored ${friend.score} out of 100. Can you ${friend.score < 100 ? 'beat' : 'match'} that?`)
        : t('Drie vragen.<br>Jouw antwoorden moeten samen één som vormen.', 'Three questions.<br>Your answers must fit one sum.')}</p>
      <div class="start"><a class="play" href="${href('', { daily: day, vs: friend?.score })}">
        ${result ? seeResult(result.score) : icon('play') + cta}</a></div>`;
  // De uitleg brengt je daarna terug naar de uitdaging van je vriend.
  const how = document.querySelector('.tool.how');
  if (friend && how) how.href = href('how', { vs:params.get('vs') });
  return day;
}
export { words as renewHome };

let watching = false;
export function home() {
  setupPage('').innerHTML = '<section class="intro-day"></section>';
  const today = dateKey(), day = words(), puzzle = puzzleOf(day);
  resend();
  news();
  // Na het beeld van vandaag staat de vraag klaar waar je straks begint.
  backdrop(puzzle, covers[puzzle.id], { signs:true, next:read('result.daily.' + day) ? -1 : openGame(day, puzzle.id)?.at ?? 0 });
  if (watching) return;
  watching = true;
  // Een open startscherm volgt de lokale daggrens ook na slaapstand.
  const checkDate = () => { if (!document.hidden && dateKey() !== today && document.body.dataset.page === 'home') afterFloat(() => location.reload()); };
  document.addEventListener('visibilitychange', checkDate);
  setInterval(checkDate, 15000);
}

// Eén vraag van een puzzel vult de pagina, achter de tekst in .intro-day. Alleen het startscherm verstopt er rekentekens in.
export function backdrop(puzzle, at, { photo = 'cover-' + puzzle.id, signs = false, next } = {}) {
  poster(photo).insertAdjacentHTML('beforeend', '<canvas></canvas><div id="labels" hidden></div>');
  showDay(document.querySelector('.day'), puzzle, at, signs, next);
}
// Alleen een foto op die plek, zonder 3D.
export function poster(photo) {
  document.body.insertAdjacentHTML('afterbegin', `<div class="day" aria-hidden="true">
    <picture><source media="(max-width:859px)" srcset="${asset(`pics/${photo}-tall.webp`)}">
    <img src="${asset(`pics/${photo}.webp`)}" alt="" width="1600" height="750"></picture></div>`);
  return document.querySelector('.day');
}
// De pagina krijgt de kleur van een beeld.
export function setColour(colour) {
  document.body.dataset.world = colour;
  const tint = getComputedStyle(document.body).getPropertyValue('--bg').trim();
  document.querySelector('meta[name=theme-color]').content = document.documentElement.style.background = tint;
}

// Alleen de kleuren en het licht van een puzzel, zonder dat je het beeld herkent.
export function glow(puzzle) {
  const item = puzzle.items[covers[puzzle.id]];
  document.body.insertAdjacentHTML('afterbegin', `<div class="glow" aria-hidden="true">
    <img src="${asset(`pics/cover-${puzzle.id}.webp`)}" alt="" width="1600" height="750"></div>`);
  setColour(item.palette || worldColours[item.world]);
}

// Eerst een foto van het beeld, daarna hetzelfde beeld in 3D. Met next gaat het toneel straks mee het spel in, en staat die vraag vooraan.
async function showDay(box, puzzle, at, signs, next) {
  const photo = box.querySelector('img'), canvas = box.querySelector('canvas');
  const item = puzzle.items[at], ours = () => canvas.isConnected && canvas.id !== 'c';
  setColour(item.palette || worldColours[item.world]);
  if (!settings().worlds) return;
  // Wie data spaart, laat zijn toestel ook niet vooruit werken.
  const first = next >= 0 && !navigator.connection?.saveData;
  // Het startscherm heeft zijn eigen lijst: daarin krijgt één vraag rekentekens, het spel krijgt hem zonder.
  const own = { ...puzzle, items:[...puzzle.items] };
  const stage = { puzzle, box, side:document.querySelector('.intro-day'), colour:setColour, done:new Set() };
  stage.opening = photo.decode().catch(() => {}).then(() => {
    if (first) new Image().src = photoOf(puzzle.id, next); // staat er meteen als iemand snel op Play drukt
    return loadScenes(puzzle);
  }).then(open => stage.scene = open(canvas, colour => stage.colour(colour), own));
  if (next != null) keep(stage);
  async function prepare(i) {
    await calmly();
    if (!ours()) return;
    await stage.scene.prepare(puzzle.items[i % 3]);
    stage.done.add(i % 3);
  }
  try {
    const scene = await stage.opening;
    canvas.addEventListener('webglcontextlost', () => { box.classList.remove('ready'); stage.puzzle = null; }, { once:true }); // dan begint het spel met een nieuw toneel
    if (first) await prepare(next);
    if (!ours()) return;
    const cover = stage.cover = own.items[at] = { ...item, signs }, look = scene.look(cover, 0);
    own.items[at] = item;
    await look;
    if (!ours()) return;
    // Uit beeld gescrold staat het beeld stil.
    new IntersectionObserver(([{ isIntersecting }]) => { if (isIntersecting) delete canvas.dataset.away; else canvas.dataset.away = 1; }).observe(canvas);
    requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('ready')));
    if (first) for (const i of [next + 1, next + 2]) await prepare(i);
  } catch { /* De foto blijft staan. */ }
}
