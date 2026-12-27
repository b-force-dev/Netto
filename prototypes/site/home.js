import { t } from './taal.js';
import { dateKey } from './rules.js';
import { read, settings, results } from './store.js';
import { library } from './catalog.js';
import { href, icon, names, dateText, setupPage } from './ui.js';
import { badge } from './badges.js';

export function home() {
  const page = setupPage('');
  const today = dateKey();
  const result = read('result.daily.' + today);
  const started = read('draft.daily.' + today);
  const cta = result ? t('Bekijk je score', 'View your score') : started ? t('Speel verder', 'Continue') : t('Speel de Daily', 'Play today’s Daily');
  const played = results('library').length;
  const games = [
    ['library', played ? played + '/' + library.length + t(' gespeeld',' played') : t('Drie niveaus', 'Three levels')],
    ['connection', t('Vind de som', 'Find the sum')],
    ['race', t('Tegen de klok', 'Beat the clock')],
    ['live', t('Lokale demo', 'Local demo')],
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
      <div class="space" aria-hidden="true">
        <div class="twinkles">${Array.from({ length: 10 }, () => '<i></i>').join('')}</div>
        <canvas id="planet"></canvas>
        <div class="flat-globe">${icon('globe')}<b>+</b><b>×</b><b>=</b></div>
      </div>
    </section>
    <section class="modes" aria-labelledby="more">
      <h2 id="more">${t('Meer spelen', 'More ways to play')}</h2>
      <div class="choices">
        ${games.map(([mode, sub]) => `<a class="choice ${mode}" href="${href(mode)}">
          ${badge(mode)}<span class="choice-text"><b>${mode === 'connection' ? t('Verbanden', 'Connections') : names[mode]}</b><small>${sub}</small></span>${icon('next')}
        </a>`).join('')}
      </div>
    </section>
    <footer><a href="${href('about')}">${names.about}</a><a href="${href('submit')}">${names.submit}</a>
      <a href="${href('calendar')}">${t('Daily-archief', 'Daily archive')}</a></footer>`;
  const options = settings();
  if (options.worlds) {
    import('./planet.js').then(({ planet }) => planet(document.querySelector('#planet'), options.motion))
      .catch(() => document.querySelector('#planet').remove());
  }
  // Een open startscherm volgt de lokale daggrens ook na slaapstand.
  const checkDate = () => { if (!document.hidden && dateKey() !== today) location.reload(); };
  document.addEventListener('visibilitychange', checkDate);
  setInterval(checkDate, 15000);
}
