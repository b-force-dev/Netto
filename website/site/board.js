import { $, setupPage, href, icon, names, dateText, esc, params } from './ui.js';
import { t, fmt } from './taal.js';
import { dateKey } from './rules.js';
import { read } from './store.js';
import { board } from './others.js';
import { account } from './session.js';
import { signForm } from './account.js';
import { gameLink } from './game.js';
import { face } from './catalog.js';

const first = 10;

export async function showBoard() {
  // Wie van de uitslag komt, gaat met de terugknop daar ook weer heen.
  const fromResult = params.get('from') === 'daily' && read('result.daily.' + dateKey());
  const page = setupPage('leaderboard', names.leaderboard, fromResult ? gameLink(dateKey()) : href()), today = dateKey(), result = read('result.daily.' + today);
  let data = null, tab = 'today', all = false, latest = 0;
  page.innerHTML = `<div class="stage ranking">
    <section class="lead">
      <p class="date">${dateText(today, { weekday:'long', month:'long', day:'numeric' })}</p>
      <h1>${names.leaderboard}</h1>
      <div id="mine"></div>
    </section>
    <section class="panel ranks">
      <div class="tabs">
        <button data-tab="today" aria-pressed="true">${t('Vandaag', 'Today')}</button>
        <button data-tab="streaks" aria-pressed="false">${t('Reeksen', 'Streaks')}</button>
      </div>
      <div id="ranks" aria-live="polite"></div>
    </section></div>`;

  // Net ingelogd: de hele pagina opnieuw, want ook de reeks bovenin kan veranderd zijn.
  function inside() {
    showBoard();
    const me = $('#mine .me');
    if (!me) return;
    me.tabIndex = -1;
    me.focus({ preventScroll:true });
  }
  function mine() {
    const me = account(), box = $('#mine');
    if (me?.token) box.innerHTML = `<p class="me">${face(me.name, me.picture)}<span>${esc(me.name)}</span><a class="subtle" href="${href('account')}" aria-label="${names.account}" title="${names.account}">${icon('settings')}</a></p>
        ${read('result.daily.' + today) ? '<dl class="figures"></dl>' : playLink()}`;
    else if (me || result) signForm(box, 'create', inside);
    else {
      box.innerHTML = playLink() + `<button class="subtle" id="log-in">${t('Inloggen', 'Log in')}</button>`;
      $('#log-in').onclick = () => signForm(box, 'login', inside, true);
    }
  }
  const playLink = () => `<a class="play" href="${gameLink(today, { from:'leaderboard' })}">${icon('play')}${t('Speel de Daily', 'Play the Daily')}</a>`;

  // Mijn plek van vandaag en mijn reeks, onder mijn naam.
  function place() {
    const box = $('#mine .figures'), row = kind => data?.[kind]?.find(r => r.you);
    const spot = row('today'), run = row('streaks');
    if (box && spot) box.innerHTML = `<div><dt>${t('Vandaag', 'Today')}</dt><dd>#${fmt(spot.place)}</dd></div>`
      + (run ? `<div><dt>${t('Op rij', 'Day streak')}</dt><dd>${fmt(run.value)}</dd></div>` : '');
  }
  function list() {
    const box = $('#ranks'), rows = data?.[tab];
    box.removeAttribute('aria-busy');
    if (!rows?.length) {
      box.innerHTML = `<p class="nobody">${data ? t('Nog niemand. Word de eerste.', 'Nobody here yet. Be the first.')
        : t('De ranglijst is nu niet bereikbaar.', 'The leaderboard isn’t available right now.')}</p>${data ? '' : `<button class="subtle" id="again">${t('Probeer opnieuw', 'Try again')}</button>`}`;
      if ($('#again')) $('#again').onclick = load;
      return;
    }
    const shown = all ? rows : rows.filter((row, i) => i < first || row.you);
    box.innerHTML = `<ol>${shown.map((row, i) => `<li ${row.you ? 'class="you" aria-current="true"' : ''} ${rows.indexOf(row) > i ? 'data-gap' : ''}>
      <span>${fmt(row.place)}</span>${face(row.name, row.picture)}<b>${esc(row.name)}</b>
      <strong>${fmt(row.value)}${tab === 'streaks' ? `<small> ${row.value === 1 ? t('dag', 'day') : t('dagen', 'days')}</small>` : ''}</strong></li>`).join('')}</ol>
      ${rows.length > shown.length ? `<button class="subtle" id="all-ranks">${t('Toon de top 50', 'Show top 50')}${icon('down')}</button>` : ''}`;
    if ($('#all-ranks')) $('#all-ranks').onclick = () => { all = true; list(); };
  }
  async function load() {
    const nr = ++latest;
    $('#ranks').ariaBusy = 'true';
    $('#ranks').innerHTML = `<p class="nobody">${t('Laden…', 'Loading…')}</p>`;
    const answer = await board(today);
    if (nr !== latest || !page.isConnected) return;
    data = answer;
    if ($('#mine .me') && !account()?.token) mine(); // de sessie bleek verlopen
    list();
    place();
  }
  page.querySelectorAll('.tabs button').forEach(button => {
    button.onclick = () => {
      tab = button.dataset.tab;
      all = false;
      page.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', b === button));
      if (!$('#ranks').hasAttribute('aria-busy')) list();
    };
  });
  mine();
  await load();
}
