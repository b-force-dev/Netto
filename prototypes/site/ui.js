import { NL, LOCALE, t } from './taal.js';
import { asDate, dateKey, secondsToMidnight } from './rules.js';
import { dailyStreak } from './store.js';

export const $ = selector => document.querySelector(selector);
export const params = new URLSearchParams(location.search);
export const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
export function href(page = '', args = {}) {
  const url = new URLSearchParams();
  if (params.has('lang') || !NL) url.set('lang', NL ? 'nl' : 'en');
  if (page) url.set('page', page);
  for (const [k, v] of Object.entries(args)) if (v != null && v !== '') url.set(k, v);
  return url.size ? './?' + url : './';
}
export const dateText = (key = dateKey(), options = { day: 'numeric', month: 'long' }) =>
  asDate(key).toLocaleDateString(LOCALE, options);
export const clock = seconds => [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');

export function nextDaily(timer, onNewDay) {
  const today = dateKey();
  function update() {
    if (!timer.isConnected) return;
    const now = new Date();
    if (dateKey(now) !== today) return onNewDay();
    const seconds = secondsToMidnight(now);
    timer.textContent = String(Math.floor(seconds / 3600)).padStart(2, '0') + ':' + clock(seconds % 3600);
    setTimeout(update, 1000 - now.getMilliseconds());
  }
  update();
}
export const names = {
  library: t('Puzzels', 'Puzzles'), daily: 'Daily', connection: t('Zoek het verband', 'Find the connection'),
  chain: t('Kettingen', 'Chains'), race: t('Puzzelrace', 'Puzzle Race'), live: t('Live rondes', 'Live Rounds'),
  stats: t('Statistieken', 'Statistics'), settings: t('Instellingen', 'Settings'), calendar: t('Daily-kalender', 'Daily calendar'),
  how: t('Zo speel je', 'How to play'), about: t('Over Netto', 'About Netto'), submit: t('Vraag bedenken', 'Create a question'),
};
const paths = {
  menu: '<path d="M3 5.5h18M3 12h18M3 18.5h18"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  next: '<path d="m9 6 6 6-6 6"/>', prev: '<path d="m15 6-6 6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  play: '<path d="M6 4.8a1.6 1.6 0 0 1 2.4-1.4l12 7.2a1.63 1.63 0 0 1 0 2.8l-12 7.2A1.6 1.6 0 0 1 6 19.2Z" fill="currentColor" stroke="none"/>',
  how: '<circle cx="12" cy="12" r="9.25"/><path d="M9 9a3 3 0 1 1 4.4 2.65c-1 .55-1.4.95-1.4 2M12 17h.01"/>',
  stats: '<rect x="3" y="10" width="3.5" height="10" rx="1"/><rect x="10.25" y="4" width="3.5" height="16" rx="1"/><rect x="17.5" y="13" width="3.5" height="7" rx="1"/>',
  settings: '<path d="m10 2-.55 2.2-2 .95-2.16-.62-2.23 3.8 1.6 1.53V14l-1.6 1.61 2.2 3.84 2.23-.62 1.9.94L10 22h4l.61-2.23 1.9-.94 2.23.62 2.2-3.84-1.6-1.61V9.86l1.6-1.53-2.23-3.8-2.16.62-2-.95L14 2Z"/><circle cx="12" cy="12" r="3.25"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18M8 14h.1m3.9 0h.1m3.9 0h.1M8 17.5h.1m3.9 0h.1"/>',
  flame: '<g stroke="none"><path fill="#ff8048" d="M12 1C13.5 7 4 8.5 4 15a8 8 0 1 0 16 0c0-3.4-1.5-6.1-3.8-8.6.1 2.1-.1 3.4-1.4 4.4C15 7 14.8 3 12 1Z"/><path fill="#ffdd4b" d="M12 11c0 3-4 3.7-4 7a4 4 0 1 0 8 0c0-2.8-1.7-5-4-7Z"/></g>',
  check: '<path d="m4 12 5 5L20 6"/>',
  exit: '<path d="m6 6 12 12M6 18 18 6"/>',
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  shuffle: '<path d="M3 6h2c5.5 0 8 12 13 12h3m-3-3 3 3-3 3M3 18h2c2.4 0 4-2.3 5-4m4-5c1.2-2 2.2-3 4-3h3m-3-3 3 3-3 3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  motion: '<path d="M3 7h8m-9 5h6m-5 5h8M14 5l7 7-7 7"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><path d="M3 12h18M12 2.5a15 15 0 0 1 0 19 15 15 0 0 1 0-19Z"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
  link: '<path d="M10 14c-2-2-2-4 0-6l4-4a4.25 4.25 0 0 1 6 6l-2 2m-8 8a4.25 4.25 0 0 1-6-6l2-2m8-2c2 2 2 4 0 6l-4 4"/>',
  swap: '<path d="M3 8h17l-4-4M21 16H4l4 4"/>',
  home: '<path d="M3 10 12 3l9 7v11h-7v-7h-4v7H3z"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v13h1"/>',
  pen: '<path d="m4 16 12-12a2.83 2.83 0 1 1 4 4L8 20l-5 1Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9h.01"/>',
  trophy: '<path d="M7 3h10v6a5 5 0 1 1-10 0zM7 5H3c0 4 1 7 5 7m9-7h4c0 4-1 7-5 7m-4 2v6m-5 1h10"/>',
  person: '<circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  people: '<circle cx="9" cy="7" r="4"/><path d="M2 21a7 7 0 0 1 14 0m0-17a4 4 0 0 1 0 7m1 4c3 0 5 3 5 6"/>',
  star: '<path d="m12 2 3.15 6.4 7.06 1.03-5.1 4.99 1.2 7.03L12 18.13l-6.31 3.32 1.2-7.03-5.1-4.99L8.85 8.4Z" fill="currentColor" stroke="none"/>',
};
export const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;

export function header(page) {
  const days = dailyStreak().current;
  const tool = (id, label = names[id], content = icon(id), extra = '') =>
    `<a class="tool ${id} ${extra}" href="${href(id)}" aria-label="${label}" title="${label}" ${page === id ? 'aria-current="page"' : ''}>${content}</a>`;
  return `<header class="topbar"><a class="wordmark" href="${href()}" aria-label="Netto · Home">Netto</a>
    <nav aria-label="${t('Snel naar', 'Shortcuts')}">
    ${tool('how', names.how, icon('how') + '<span>' + names.how + '</span>')}
    ${tool('calendar', names.calendar + ' · ' + days + t(' op rij', ' in a row'), icon('flame') + days, 'streak')}
    ${tool('stats')}${tool('settings')}</nav></header>`;
}
function menuContent(page) {
  const entry = (id, glyph, label = names[id]) => {
    const url = id === 'daily' ? href('', { daily:dateKey() }) : href(id);
    return `<a href="${url}" ${id === page ? 'aria-current="page"' : ''}>
      ${icon(glyph)}${label}${id === 'live' ? '<small>Demo</small>' : ''}</a>`;
  };
  return `<div class="drawer-head">
      <a href="${href()}" aria-label="Netto · Home">Netto</a>
      <button class="nav-key" aria-label="${t('Menu sluiten','Close menu')}" autofocus>${icon('exit')}</button>
    </div>
    <nav aria-label="${t('Hoofdmenu','Main menu')}">
      ${entry('', 'home', 'Home')}
      ${entry('daily', 'play', t('Daily van vandaag', 'Today’s Daily'))}
      ${entry('calendar', 'calendar')}${entry('stats', 'stats')}
      <h2>${t('Spelen', 'Play')}</h2>
      ${entry('library', 'cube')}${entry('connection', 'link')}${entry('chain', 'swap')}
      ${entry('race','clock')}${entry('live','people')}
      <h2>${t('Meer', 'More')}</h2>
      ${entry('how','how')}${entry('submit','pen')}${entry('settings','settings')}${entry('about','info')}
    </nav>`;
}

// Ook op een speelbord gaat terug naar de bovenliggende pagina van de lopende ronde.
export function navigation(page, backLink) {
  const menu = t('Menu openen','Open menu'), back = t('Terug','Back');
  $('header').insertAdjacentHTML('afterbegin', `<div class="nav-keys">
    <button class="nav-key" id="nav-open" type="button" aria-label="${menu}" title="${menu}"
      aria-haspopup="dialog" aria-expanded="false">${icon('menu')}</button>
    ${backLink ? `<a class="nav-key" id="nav-back" href="${esc(backLink)}" aria-label="${back}" title="${back}">${icon('prev')}</a>` : ''}
  </div>`);
  const trigger = $('#nav-open');
  trigger.onclick = () => {
    const drawer = document.createElement('dialog');
    drawer.id = 'sidebar';
    drawer.setAttribute('aria-label', t('Hoofdmenu', 'Main menu'));
    drawer.innerHTML = menuContent(page);
    document.body.append(drawer);
    drawer.querySelector('button').onclick = () => drawer.close();
    drawer.onclick = event => {
      if (event.target === drawer && event.clientX >= drawer.getBoundingClientRect().right) drawer.close();
    };
    drawer.onclose = () => {
      trigger.setAttribute('aria-expanded', 'false');
      drawer.remove();
      trigger.focus({ preventScroll:true });
    };
    trigger.setAttribute('aria-expanded', 'true');
    drawer.showModal();
  };
}
export const action = (url, label, glyph = 'arrow', cls = 'primary') =>
  `<a class="action ${cls}" href="${url}">${label}${icon(glyph)}</a>`;
export const title = (heading, right = '') =>
  `<div class="page-heading"><h1>${heading}</h1>${right}</div>`;
export function setupPage(page, titleText = names[page], backLink = page ? href(page === 'chain' ? 'connection' : '') : null) {
  document.title = titleText ? titleText + ' · Netto' : 'Netto';
  for (const attr of ['world','phase','mode']) delete document.body.dataset[attr];
  document.querySelector('meta[name=theme-color]').content = '#0a1031';
  document.body.className = 'portal';
  document.body.dataset.page = page || 'home';
  document.body.innerHTML = `<div class="shell">${header(page)}<main id="content"></main></div>
    <p class="storage-warning" role="status">${t('Opslag staat uit. Voortgang kan verloren gaan.', 'Storage is off. Progress may be lost.')}</p>`;
  navigation(page, backLink);
  return $('#content');
}
export async function copy(button, text) {
  const old = button.innerHTML;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = t('Gekopieerd', 'Copied');
  } catch {
    button.textContent = t('Kopiëren lukt niet', 'Could not copy');
  }
  setTimeout(() => { button.innerHTML = old; }, 1800);
}
