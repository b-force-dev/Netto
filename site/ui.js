import { LOCALE, fmt, t } from './taal.js';
import { asDate, dateKey, firstDay, secondsToMidnight, shiftDay } from './rules.js';
import { dailyStreak, read } from './store.js';
import { face } from './catalog.js';

export const $ = selector => document.querySelector(selector);
import { params } from './address.js';
// Wie een touchpad hard indrukt, schuift vaak een paar pixels. Zonder dit verplaatst de browser dan de link en gaat de klik verloren.
globalThis.document?.addEventListener('dragstart', event => event.preventDefault());
export { params };
export const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
export function href(page = '', args = {}) {
  const url = new URLSearchParams();
  if (page) url.set('page', page);
  for (const [k, v] of Object.entries(args)) if (v != null && v !== '') url.set(k, v);
  return String(url) ? './?' + url : './';
}
export const dateText = (key = dateKey(), options = { day: 'numeric', month: 'long' }) =>
  asDate(key).toLocaleDateString(LOCALE, options);
export const clock = seconds => [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');

// Staat het paneel van Account of Instellingen open? Dan wacht iets wat de pagina ververst tot het dicht is.
export function afterFloat(run) {
  const open = $('#float');
  if (open) open.addEventListener('close', () => run(), { once:true });
  else run();
}
// Achter een open venster schuift de pagina niet, en ze springt ook niet als haar schuifbalk verdwijnt.
export function steady() {
  const root = document.documentElement;
  if (innerWidth > root.clientWidth) root.style.scrollbarGutter = 'stable';
}
export function nextDaily(timer, onNewDay) {
  const today = dateKey();
  function update() {
    if (!timer.isConnected) return;
    const now = new Date();
    if (dateKey(now) !== today) return afterFloat(onNewDay);
    const seconds = secondsToMidnight(now);
    timer.textContent = String(Math.floor(seconds / 3600)).padStart(2, '0') + ':' + clock(seconds % 3600);
    setTimeout(update, 1000 - now.getMilliseconds());
  }
  update();
}
export const names = {
  stats: t('Statistieken', 'Statistics'), settings: t('Instellingen', 'Settings'), calendar: t('Daily-kalender', 'Daily calendar'),
  leaderboard: t('Ranglijst', 'Leaderboard'), how: t('Zo speel je', 'How to play'), about: t('Over Netto', 'About Netto'),
  submit: t('Stuur een vraag in', 'Suggest a question'), account: 'Account', privacy: 'Privacy',
};
const paths = {
  menu: '<path d="M3 5.5h18M3 12h18M3 18.5h18"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  next: '<path d="m9 6 6 6-6 6"/>', prev: '<path d="m15 6-6 6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  play: '<path d="M6 4.8a1.6 1.6 0 0 1 2.4-1.4l12 7.2a1.63 1.63 0 0 1 0 2.8l-12 7.2A1.6 1.6 0 0 1 6 19.2Z" fill="currentColor" stroke="none"/>',
  how: '<circle cx="12" cy="12" r="9.25"/><path d="M9 9a3 3 0 1 1 4.4 2.65c-1 .55-1.4.95-1.4 2M12 17h.01"/>',
  stats: '<rect x="3" y="10" width="3.5" height="10" rx="1"/><rect x="10.25" y="4" width="3.5" height="16" rx="1"/><rect x="17.5" y="13" width="3.5" height="7" rx="1"/>',
  settings: '<path d="m10 2-.55 2.2-2 .95-2.16-.62-2.23 3.8 1.6 1.53V14l-1.6 1.61 2.2 3.84 2.23-.62 1.9.94L10 22h4l.61-2.23 1.9-.94 2.23.62 2.2-3.84-1.6-1.61V9.86l1.6-1.53-2.23-3.8-2.16.62-2-.95L14 2Z"/><circle cx="12" cy="12" r="3.25"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18M8 14h.1m3.9 0h.1m3.9 0h.1M8 17.5h.1m3.9 0h.1"/>',
  flame: '<path d="M12.4 2.6c.5 4 6.4 5.9 6.4 11.9a6.8 6.8 0 0 1-13.6 0c0-2.5 1.1-4.4 2.7-5.8.3 1.7 1 2.7 2.1 3.1-.3-3.5.5-6.8 2.4-9.2Z"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  exit: '<path d="m6 6 12 12M6 18 18 6"/>',
  erase: '<path d="M9 5h11v14H9l-6-7zM12 9.5l5 5M12 14.5l5-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  home: '<path d="M3 10 12 3l9 7v11h-7v-7h-4v7H3z"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v13h1"/>',
  pen: '<path d="m4 16 12-12a2.83 2.83 0 1 1 4 4L8 20l-5 1Z"/>',
  calculator: '<rect x="4.5" y="2.5" width="15" height="19" rx="2.5"/><path d="M8.5 7h7M8.5 12h.1m3.35 0h.1m3.35 0h.1M8.5 16.8h.1m3.35 0h.1m3.35 0h.1"/>',
  person: '<circle cx="12" cy="8" r="4.25"/><path d="M4 20.5c.6-4 3.8-6 8-6s7.4 2 8 6"/>',
  info: '<circle cx="12" cy="12" r="9.25"/><path d="M12 11v6M12 7.2h.01"/>',
  trophy: '<path d="M7 3h10v6a5 5 0 1 1-10 0zM7 5H3c0 4 1 7 5 7m9-7h4c0 4-1 7-5 7m-4 2v6m-5 1h10"/>',
};
export const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;

const glyphs = { leaderboard:'trophy', submit:'pen', account:'person', about:'info' };
const label = id => id === 'about' ? t('Over', 'About') : names[id];

// Rechtsboven alleen je reeks en je account; de rest staat in het menu. Zonder reeks staat daar de uitleg.
function tools(page) {
  const days = dailyStreak().current, me = read('account');
  const login = t('Inloggen', 'Log in');
  const tool = (id, label = names[id], content = icon(id), extra = '') =>
    `<a class="tool ${id} ${extra}" href="${href(id)}" aria-label="${label}" title="${label}" ${page === id ? 'aria-current="page"' : ''} ${id === 'account' ? 'aria-haspopup="dialog" data-mode="login"' : ''}>${content}</a>`;
  return `<nav aria-label="${t('Snel naar', 'Shortcuts')}">
    ${days ? tool('calendar', names.calendar + ' · ' + days + t(' op rij', ' in a row'), icon('flame') + days, 'streak') : tool('how')}${
      me?.token ? tool('account', esc(me.name), face(me.name, me.picture)) : tool('account', login, icon('person'))}</nav>`;
}
export const header = page => `<header class="topbar"><a class="wordmark" href="${href()}" aria-label="Netto · Home">Netto</a>
    ${tools(page)}</header>`;
// Na in- of uitloggen: je beeld en je reeks rechtsboven, zonder de rest van de pagina aan te raken.
export function renewTools() {
  const nav = $('.topbar nav');
  if (!nav) return;
  const how = nav.querySelector('.how')?.getAttribute('href'); // kan een uitdaging van een vriend bevatten
  nav.outerHTML = tools(document.body.dataset.page.replace('home', ''));
  if (how) $('.topbar .how')?.setAttribute('href', how);
}
// Het menu laat meteen iets zien: de Daily van vandaag, deze week en de top drie.
function menuContent(page) {
  const today = dateKey(), days = dailyStreak().current, score = read('result.daily.' + today)?.score;
  const here = id => page === id ? 'aria-current="page"' : '';
  const monday = shiftDay(today, -((asDate(today).getDay() + 6) % 7));
  const week = Array.from({ length:7 }, (_, i) => {
    const key = shiftDay(monday, i), result = read('result.daily.' + key), letter = dateText(key, { weekday:'narrow' });
    const body = `<small>${letter}</small><b>${asDate(key).getDate()}</b>`;
    if (key > today || key < firstDay && !result) return `<span>${body}</span>`;
    return `<a href="${href('', { daily:key })}" ${result ? 'class="done"' : ''} ${key === today ? 'data-today' : ''} aria-label="${dateText(key, { weekday:'long', month:'long', day:'numeric' })}${result ? ', ' + result.score + '/100' : ''}">${body}</a>`;
  }).join('');
  const link = id => `<a href="${href(id)}" ${here(id)} ${id === 'settings' ? 'aria-haspopup="dialog"' : ''}>${icon(glyphs[id] || id)}${label(id)}</a>`;
  return `<div class="drawer-head">
      <button class="nav-key" aria-label="${t('Menu sluiten','Close menu')}" autofocus>${icon('exit')}</button>
      <a href="${href()}" aria-label="Netto · Home">Netto</a>
    </div>
    <nav aria-label="${t('Hoofdmenu','Main menu')}">
      <a class="today" href="${href('', { daily:today })}">
        <span><small>${dateText(today, { weekday:'long', month:'long', day:'numeric' })}</small>${t('De Daily', 'The Daily')}</span>
        ${score == null ? `<b>${icon('play')}</b>` : `<b>${score}<small>/100</small></b>`}</a>
      <section>
        <a class="more" href="${href('calendar')}" ${here('calendar')}>${icon('calendar')}${t('Deze week', 'This week')}
          <span>${days ? icon('flame') + days : t('Kalender', 'Calendar')}${icon('next')}</span></a>
        <div class="week">${week}</div>
      </section>
      <section>
        <a class="more" href="${href('leaderboard')}" ${here('leaderboard')}>${icon('trophy')}${names.leaderboard}
          <span>${t('Bekijk alles', 'See all')}${icon('next')}</span></a>
        <ol class="top" aria-busy="true"><li>&nbsp;</li><li>&nbsp;</li><li>&nbsp;</li></ol>
      </section>
      <div class="tiles">${['stats', 'submit', 'settings', 'about', 'how'].map(link).join('')}</div>
    </nav>`;
}
// De top drie van vandaag. Zonder server of zonder namen blijft alleen de link naar de ranglijst over.
async function menuTop(list) {
  const { board } = await import('./others.js');
  const rows = (await board(dateKey()).catch(() => null))?.today?.slice(0, 3);
  if (!rows?.length) return list.remove();
  list.removeAttribute('aria-busy');
  list.innerHTML = rows.map(row => `<li ${row.you ? 'class="you"' : ''}><span>${fmt(row.place)}</span><b>${esc(row.name)}</b><strong>${fmt(row.value)}</strong></li>`).join('');
}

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
      const box = drawer.getBoundingClientRect();
      if (event.target === drawer && (event.clientX > box.right || event.clientX < box.left || event.clientY > box.bottom || event.clientY < box.top)) drawer.close();
    };
    drawer.onclose = () => {
      trigger.setAttribute('aria-expanded', 'false');
      drawer.remove();
      if (!$('#float')) document.documentElement.style.scrollbarGutter = '';
      trigger.focus({ preventScroll:true });
    };
    trigger.setAttribute('aria-expanded', 'true');
    steady();
    drawer.showModal();
    menuTop(drawer.querySelector('.top'));
  };
}
export const action = (url, label, glyph = 'arrow', cls = 'primary') =>
  `<a class="action ${cls}" href="${url}">${label}${icon(glyph)}</a>`;
export const title = (heading, right = '') =>
  `<div class="page-heading"><h1>${heading}</h1>${right}</div>`;
export function setupPage(page, titleText = names[page], backLink = page ? href() : null) {
  document.title = titleText ? titleText + ' · Netto' : 'Netto';
  for (const attr of ['world','phase','mode']) delete document.body.dataset[attr];
  document.querySelector('meta[name=theme-color]').content = '#124891';
  document.body.className = 'portal';
  document.body.dataset.page = page || 'home';
  for (const node of [...document.body.childNodes]) if (node.id !== 'float') node.remove(); // een open paneel blijft staan
  document.body.insertAdjacentHTML('afterbegin', `<div class="shell">${header(page)}<main id="content"></main></div>
    <p class="storage-warning" role="status">${t('Opslag staat uit. Voortgang kan verloren gaan.', 'Your browser is blocking storage, so your progress won’t be saved.')}</p>`);
  navigation(page, backLink);
  return $('#content');
}
export async function copy(button, text) {
  const old = button.dataset.text ??= button.innerHTML; // bij een tweede klik staat er al 'Gekopieerd'
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = t('Gekopieerd', 'Copied');
  } catch {
    button.textContent = t('Kopiëren lukt niet', 'Couldn’t copy');
  }
  setTimeout(() => { button.innerHTML = old; }, 1800);
}

// De grote knop na het spelen: eerst je score, dan waar je heen gaat.
export const seeResult = score => `<b>${score}<small>/100</small></b>${t('Bekijk je uitslag', 'See your result')}${icon('next')}`;
