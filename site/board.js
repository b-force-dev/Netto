import { $, setupPage, href, icon, names, dateText, esc, params } from './ui.js';
import { t, fmt } from './taal.js';
import { dateKey } from './rules.js';
import { read } from './store.js';
import { board, join } from './others.js';
import { gameLink } from './game.js';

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

  function form(old = '') {
    $('#mine').innerHTML = `<form class="join">
      <label for="player-name">${t('Je naam op de ranglijst', 'Your name on the leaderboard')}</label>
      <div><input id="player-name" value="${esc(old)}" maxlength="16" autocomplete="nickname" autocapitalize="words" spellcheck="false" enterkeyhint="done">
        <button class="action primary">${old ? t('Opslaan', 'Save') : t('Doe mee', 'Join')}</button></div>
      <p role="status">${t('Iedereen kan je naam en score zien.', 'Everyone can see your name and score.')}</p>
      ${old ? `<button type="button" class="subtle" id="leave">${t('Haal mij van de lijst', 'Take me off the list')}</button>` : ''}
    </form>`;
    const input = $('#player-name'), say = $('.join [role=status]');
    async function save(name) {
      const buttons = $('#mine').querySelectorAll('button');
      buttons.forEach(b => { b.disabled = true; });
      const answer = await join(today, name);
      if (answer === 'ok') { mine(); return load(); }
      buttons.forEach(b => { b.disabled = false; });
      say.className = 'wrong';
      say.textContent = answer === 'taken' ? t('Die naam is al bezet.', 'That name is taken.')
        : answer === 'invalid' ? t('Kies een andere naam.', 'Choose a different name.')
          : t('Opslaan lukt niet. Probeer het later nog eens.', 'Could not save. Please try again later.');
      input.focus();
    }
    $('.join').onsubmit = event => {
      event.preventDefault();
      const name = input.value.trim().replace(/\s+/g, ' ');
      if (/^[\p{L}\p{N}][\p{L}\p{N} _.-]{0,14}[\p{L}\p{N}]$/u.test(name)) return save(name);
      say.className = 'wrong';
      say.textContent = t('Gebruik 2 tot 16 letters of cijfers.', 'Use 2 to 16 letters or numbers.');
      input.focus();
    };
    if (old) { $('#leave').onclick = () => save(''); input.select(); }
  }
  function mine() {
    const name = read('name');
    if (name) {
      $('#mine').innerHTML = `<p class="me">${esc(name)}<button class="subtle" aria-label="${t('Naam wijzigen', 'Change name')}">${icon('pen')}</button></p>
        ${result ? '<dl class="figures"></dl>' : playLink()}`;
      $('.me button').onclick = () => form(name);
    } else if (result) form();
    else $('#mine').innerHTML = playLink();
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
        : t('De ranglijst is nu niet bereikbaar.', 'The leaderboard is not available right now.')}</p>${data ? '' : `<button class="subtle" id="again">${t('Probeer opnieuw', 'Try again')}</button>`}`;
      if ($('#again')) $('#again').onclick = load;
      return;
    }
    const shown = all ? rows : rows.filter((row, i) => i < first || row.you);
    box.innerHTML = `<ol>${shown.map((row, i) => `<li ${row.you ? 'class="you" aria-current="true"' : ''} ${rows.indexOf(row) > i ? 'data-gap' : ''}>
      <span>${fmt(row.place)}</span><b>${esc(row.name)}</b>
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
