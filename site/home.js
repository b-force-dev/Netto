import { t, fmt } from './taal.js';
import { dailyId, dateKey } from './rules.js';
import { read, results } from './store.js';
import { byNumber, library, picture } from './catalog.js';
import { href, icon, names, dateText, setupPage } from './ui.js';
import { badge } from './badges.js';

export function home() {
  const page = setupPage('');
  const today = dateKey();
  const result = read('result.daily.' + today);
  const started = read('draft.daily.' + today);
  const cta = result ? t('Bekijk je score', 'View your score') : started ? t('Speel verder', 'Continue') : t('Speel de Daily', 'Play today’s Daily');
  const puzzle = byNumber(library, dailyId(today));
  const played = results('library').length;
  const games = [
    ['library', played ? played + '/' + library.length + t(' gespeeld',' played') : t('Drie niveaus', 'Three levels')],
    ['connection', t('Vind de som', 'Find the sum')],
    ['race', t('Tegen de klok', 'Beat the clock')],
    ['chain', t('Vier vragen op rij', 'Four in a row')],
  ];
  page.innerHTML = `
    <section class="feature">
      <div class="copy">
        <a class="day-link" href="${href('calendar')}" title="${names.calendar}">${icon('calendar')}
          <span>${dateText(today, { weekday: 'long', month: 'long', day: 'numeric' })}</span>${icon('next')}</a>
        <h1>${t('Drie vragen.', 'Three questions.')}<br><em>${t('Eén som.', 'One sum.')}</em></h1>
        <a class="action primary daily-cta" href="${href('', { daily: today })}">
          ${icon(result ? 'check' : 'play')}${cta}${result ? '<strong>' + result.score + '/100</strong>' : ''}
        </a>
      </div>
      <a class="preview" href="${href('', { daily: today })}" aria-label="${cta}">
        ${puzzle.items.map((it, i) => `${i ? `<i>${i === 2 ? '=' : puzzle.op}</i>` : ''}<span class="part" data-world="${it.palette || it.world}">
          <img src="${picture(puzzle.id, i)}" alt="" width="390" height="520" decoding="async">
          <b>${result ? fmt(it.truth) : '?'}</b></span>`).join('')}
      </a>
    </section>
    <section class="modes" aria-labelledby="more">
      <h2 id="more">${t('Meer spelen', 'More ways to play')}</h2>
      <div class="choices">
        ${games.map(([mode, sub]) => `<a class="choice ${mode}" href="${href(mode)}">
          ${badge(mode)}<span class="choice-text"><b>${mode === 'connection' ? t('Verbanden', 'Connections') : names[mode]}</b><small>${sub}</small></span>${icon('next')}
        </a>`).join('')}
      </div>
    </section>
    <footer><a href="${href('about')}">${names.about}</a>
      <a href="${href('calendar')}">${t('Daily-archief', 'Daily archive')}</a></footer>`;
  animateCards(page.querySelector('.preview'), puzzle);
  // Een open startscherm volgt de lokale daggrens ook na slaapstand.
  const checkDate = () => { if (!document.hidden && dateKey() !== today) location.reload(); };
  document.addEventListener('visibilitychange', checkDate);
  setInterval(checkDate, 15000);
}

function animateCards(preview, puzzle) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || document.documentElement.dataset.motion === 'off') return;
  const controller = new AbortController();
  const { signal } = controller;
  const stop = () => controller.abort();
  window.addEventListener('pagehide', stop, { once:true, signal });
  reduced.addEventListener('change', stop, { once:true, signal });
  const reset = () => {
    preview.style.removeProperty('--turn');
    preview.style.removeProperty('--lift');
  };
  signal.addEventListener('abort', reset);
  // Horizontaal vegen draait de kaarten, een tik opent de Daily.
  let startX, swiped = false;
  preview.addEventListener('pointerdown', event => {
    startX = event.clientX;
    swiped = false;
    tilt(event);
  }, { signal });
  preview.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' && Math.abs(event.clientX-startX) > 10) swiped = true;
    tilt(event);
  }, { signal });
  preview.addEventListener('click', event => {
    if (swiped && event.detail) event.preventDefault();
  }, { signal });
  for (const event of ['pointerleave','pointercancel','pointerup']) {
    preview.addEventListener(event, reset, { signal });
  }
  function tilt(event) {
    const box = preview.getBoundingClientRect();
    preview.style.setProperty('--turn', ((event.clientX-box.left)/box.width-.5)*18 + 'deg');
    preview.style.setProperty('--lift', (.5-(event.clientY-box.top)/box.height)*14 + 'deg');
  }
  // Eerst de foto's en de knop. Laad de modellen na het uitdelen.
  if (puzzle.loadModels) {
    const timer = setTimeout(async () => {
      try {
        const { playCards } = await import('./cards.js');
        if (!signal.aborted) await playCards(preview, puzzle, signal);
      } catch { /* De foto's blijven beschikbaar. */ }
    }, 700);
    signal.addEventListener('abort', () => clearTimeout(timer));
  }
}
