import { href, icon, params, setupPage } from './ui.js';
import { NL, t } from './taal.js';
import { canSave, read, settings } from './store.js';
import { dateKey, dailyId, firstDay, isDate } from './rules.js';
import { byNumber, library } from './catalog.js';
import { practice } from './practice.js';
import { sync } from './session.js';

document.documentElement.lang = NL ? 'nl' : 'en';
document.documentElement.dataset.motion = settings().motion ? 'on' : 'off';
// Ook als de browser de toetsenbordhoogte niet van 100dvh aftrekt.
if (window.visualViewport) {
  const fitScreen = () => {
    const h = Math.round(visualViewport.height);
    if (visualViewport.scale !== 1 || h >= innerHeight - 80) {
      document.body.style.removeProperty('--available-height');
      delete document.body.dataset.keyboard;
      return;
    }
    document.body.style.setProperty('--available-height', h + 'px');
    document.body.dataset.keyboard = h < 360 ? 'short' : 'open';
  };
  visualViewport.addEventListener('resize', fitScreen);
  fitScreen();
}
// Ook bij terugnavigeren moet de net gespeelde puzzel als gespeeld tellen.
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });

const home = async () => (await import('./home.js')).home();

async function route() {
  const page = params.get('page');
  // Een vraag van een vriend (?ask=) opent meteen die Daily.
  const ask = params.get('ask')?.split('.')[2];
  if (params.has('daily') || ask) {
    const day = params.get('daily') || ask || dateKey();
    if (!isDate(day) || day > dateKey() || day < firstDay && !read('result.daily.' + day)) return home();
    const { play } = await import('./game.js');
    return play(day, byNumber(library, dailyId(day)));
  }
  if (params.has('practice')) {
    // Van oefenen gaat niets naar de server, ook geen bezoekersmeting. js/usage.js staat klaar zodra de pagina gelezen is.
    addEventListener('DOMContentLoaded', () => { window.nettoTrack = () => {}; });
    return (await import('./game.js')).play(null, practice);
  }
  if (page === 'leaderboard') return (await import('./board.js')).showBoard();
  if (['calendar','stats'].includes(page)) return (await import('./stats.js')).showProgress(page);
  if (['how','settings','about','privacy'].includes(page)) return (await import('./pages.js')).showPage(page);
  if (page === 'account') return (await import('./account.js')).showAccount();
  if (page === 'submit') return (await import('./submit.js')).showSubmit();
  return home();
}

route().catch(error => {
  console.error(error);
  const el = setupPage('error', 'Netto');
  el.innerHTML = `<div class="empty"><p>${t('Deze pagina kon niet laden.', 'This page could not load. Your scores are safe on this device.')}</p>
    <button class="action primary">${t('Opnieuw proberen', 'Try again')}</button>
    <a class="action" href="${href()}">Home</a></div>`;
  el.querySelector('button').onclick = () => location.reload();
});

// Ingelogd? Dan komen dagen van een ander apparaat erbij. Alleen een pagina die ze laat zien, laadt opnieuw.
sync().then(state => {
  if (!state?.added?.length || !canSave()) return;
  const day = params.get('daily') || params.has('daily') && dateKey(), page = document.body.dataset.page;
  const waiting = document.body.dataset.phase === 'play' && state.added.includes(day);
  if (waiting || document.body.classList.contains('portal') && ['home', 'calendar', 'stats', 'leaderboard'].includes(page)) location.reload();
});
