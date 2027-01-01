import { afterFloat, href, params, renewTools, setupPage } from './ui.js';
import { NL, t } from './taal.js';
import { canSave, read, settings } from './store.js';
import { dateKey, firstDay, isDate } from './rules.js';
import { puzzleOf } from './catalog.js';
import { practice } from './practice.js';
import { sync } from './session.js';
import { move } from './ahead.js';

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
// Het spel begint op de pagina van het startscherm. Terug en vooruit gaan daarna tussen die twee adressen.
let shown = location.search;
addEventListener('popstate', () => { if (location.search !== shown) location.reload(); });

// In een ander tabblad uitgelogd of een ander account: deze pagina laat dan niets van de vorige speler meer zien.
addEventListener('storage', ({ key, oldValue, newValue }) => {
  const id = value => JSON.parse(value)?.id;
  if (key === 'netto.site.1.account' && oldValue && id(oldValue) !== id(newValue)) location.reload();
});

// Deze twee zweven over de pagina waar je bent. Hun eigen adres toont ze boven het startscherm.
const floats = ['account', 'settings'];
const home = async () => (await import('./home.js')).home();

// Een vraag van een vriend (?ask=) opent meteen die Daily.
const asked = () => params.get('daily') || params.get('ask')?.split('.')[2] || params.has('daily') && dateKey();

const page = params.get('page');
async function route() {
  const day = asked();
  if (day) {
    if (!isDate(day) || day > dateKey() || day < firstDay && !read('result.daily.' + day)) return home();
    const { play } = await import('./game.js');
    return play(day, puzzleOf(day));
  }
  if (params.has('practice')) {
    // Van oefenen gaat niets naar de server, ook geen bezoekersmeting. js/usage.js staat klaar zodra de pagina gelezen is.
    addEventListener('DOMContentLoaded', () => { window.nettoTrack = () => {}; });
    return (await import('./game.js')).play(null, practice);
  }
  if (page === 'leaderboard') return (await import('./board.js')).showBoard();
  if (['calendar','stats'].includes(page)) return (await import('./stats.js')).showProgress(page);
  if (['how','about','privacy'].includes(page)) return (await import('./pages.js')).showPage(page);
  if (page === 'submit') return (await import('./submit.js')).showSubmit();
  return home();
}

const float = async (id, from) => (await import('./float.js')).open(id, from);
document.addEventListener('click', event => {
  const link = event.target.closest?.('a[href]');
  if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const url = new URL(link.href), id = url.searchParams.get('page');
  if (link.matches('.start .play') && document.body.dataset.page === 'home') {
    event.preventDefault();
    move(link.href);
    shown = location.search;
    scrollTo(0, 0);
    return route().catch(error => { console.error(error); location.reload(); });
  }
  if (!floats.includes(id) || url.origin + url.pathname !== new URL('./', document.baseURI).href) return;
  event.preventDefault();
  float(id, link).catch(() => location.assign(link.href));
});

// Na in- of uitloggen, of een andere instelling: de pagina achter het paneel klopt meteen. Het speelscherm doet zijn instellingen zelf (game.js).
document.addEventListener('netto:change', async ({ detail:what }) => {
  const { page:here, phase } = document.body.dataset, account = what === 'account';
  if (document.body.classList.contains('playing')) {
    // Deze dag blijkt al gespeeld op een ander apparaat: dan volgt die uitslag.
    if (account && phase === 'play' && asked() && read('result.daily.' + asked())) afterFloat(() => location.reload());
    return;
  }
  if (account) renewTools();
  if (account && here === 'home') return (await import('./home.js')).renewHome();
  if (!(account ? ['calendar', 'stats', 'leaderboard'] : what === 'worlds' ? ['home', 'about', 'how', 'stats'] : what === 'keys' ? ['how'] : []).includes(here)) return;
  const top = scrollY;
  await route();
  scrollTo(0, top);
});

route().then(() => {
  if (floats.includes(page) && !asked() && !params.has('practice')) return float(page);
  // Vast ophalen, zodat het paneel bij de eerste klik meteen opent.
  (window.requestIdleCallback || setTimeout)(() => { for (const file of ['float', ...floats]) import(`./${file}.js`).catch(() => {}); });
}).catch(error => {
  console.error(error);
  const el = setupPage('error', 'Netto');
  el.innerHTML = `<div class="empty"><p>${t('Deze pagina kon niet laden.', 'This page couldn’t load. Your scores are safe on this device.')}</p>
    <button class="action primary">${t('Opnieuw proberen', 'Try again')}</button>
    <a class="action" href="${href()}">Home</a></div>`;
  el.querySelector('button').onclick = () => location.reload();
});

// Ingelogd? Dan komen dagen van een ander apparaat erbij. Alleen een pagina die ze laat zien, laadt opnieuw.
sync().then(state => {
  if (!state?.added?.length || !canSave()) return;
  const page = document.body.dataset.page;
  const waiting = document.body.dataset.phase === 'play' && state.added.includes(asked());
  if (waiting || document.body.classList.contains('portal') && ['home', 'calendar', 'stats', 'leaderboard'].includes(page)) afterFloat(() => location.reload());
});
