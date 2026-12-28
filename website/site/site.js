import { href, icon, params, setupPage } from './ui.js';
import { NL, t } from './taal.js';
import { settings } from './store.js';
import { dateKey, dailyId, isDate } from './rules.js';
import { byNumber, collection } from './catalog.js';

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
  if (params.has('p') || params.has('daily')) {
    const day = params.has('daily') ? params.get('daily') || dateKey() : null;
    const mode = day ? 'daily' : params.get('mode') || 'library';
    if (!['library', 'daily', 'connection', 'chain'].includes(mode)) return home();
    if (mode === 'daily' && (!isDate(day) || day > dateKey())) return home();
    const list = await collection(mode);
    const puzzle = byNumber(list, day ? dailyId(day) : params.get('p'));
    if (!puzzle) return home();
    const { play } = await import('./game.js');
    return play({ mode, key:day || puzzle.id, list, puzzle, review:params.get('review') === '1' });
  }
  if (['library','connection','chain'].includes(page)) {
    const { libraryPage } = await import('./library.js');
    return libraryPage(page);
  }
  if (['calendar','stats'].includes(page)) return (await import('./stats.js')).showProgress(page);
  if (['how','settings','about','submit'].includes(page)) return (await import('./pages.js')).showPage(page);
  if (['race','live'].includes(page)) return (await import('./match.js')).matchPage(page);
  return home();
}

route().catch(error => {
  console.error(error);
  const el = setupPage('error', 'Netto');
  el.innerHTML = `<div class="empty"><p>${t('Deze pagina kon niet laden.', 'This page could not load.')}</p>
    <a class="action primary" href="${href()}">${icon('home')} Home</a></div>`;
});
