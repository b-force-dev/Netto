import { $, setupPage, action, href, names, icon, params, esc } from './ui.js';
import { t } from './taal.js';
import { collection, levelName, selection, picture } from './catalog.js';
import { gameLink } from './game.js';
import { drawing } from './art.js';
import { results, read } from './store.js';
import { shuffled } from './rules.js';

export function equationArt(p, hidden = false) {
  return `<span class="mini-equation" aria-hidden="true">${p.items.map((it, i) => {
    const sign = hidden ? '·' : i === p.items.length - 1 ? '=' : i === 1 ? p.op : p.op2;
    return (i ? '<b>' + sign + '</b>' : '') + '<span>' + drawing(it.art) + '</span>';
  }).join('')}</span>`;
}

const photos = p => `<span class="photos" aria-hidden="true">${p.items.map((it, i) =>
  `<img src="${picture(p.id, i)}" alt="" width="390" height="520" loading="lazy" decoding="async">`).join('')}
  <b>${p.op}</b><b>=</b></span>`;

export async function libraryPage(mode) {
  const page = setupPage(mode);
  const list = await collection(mode);
  const connection = mode === 'connection', chain = mode === 'chain';
  const previews = connection ? list.map(p => ({ ...p, items:shuffled(p.items) })) : list;
  const played = new Map(results(mode).map(r => [r.key, r]));
  const levels = ['easy','intermediate','hard','extremely-hard'].filter(level => list.some(p => p.level === level));
  const filters = [
    ['', t('Alles','All')], 
    ...levels.map(level => [level, levelName(level)]), ['unplayed', t('Nog te spelen', 'Unplayed')],
  ];
  let filter = filters.some(([id]) => id === params.get('filter')) ? params.get('filter') : '';
  let visible = list;
  const view = () => ({ filter, q:$('#search').value.trim() });
  const link = (id,extra) => gameLink(mode,id,{ from:'list',...view(),...extra });
  const intro = connection
    ? t('Drie vragen. Zet ze op hun plek en kies het teken.', 'Three questions. Put each one in its place and pick the sign.')
    : chain ? t('Vier vragen, twee stappen. Begin met de som onder de boog.', 'Four questions, two steps. Start with the sum under the bracket.') : '';
  page.innerHTML = `<div class="overview">
    <div class="overview-top">
      <div><h1>${names[mode]} <small title="${played.size} / ${list.length} ${t('gespeeld','played')}">${played.size}/${list.length}</small></h1>
      ${intro ? `<p>${intro}</p>` : ''}</div>
      <span id="start"></span>
    </div>
    <div class="library-tools">
      <div class="filters" role="group" aria-label="${t('Filter puzzels','Filter puzzles')}">
        ${filters.map(([id,text])=>`<button data-filter="${id}" aria-pressed="${id === filter}">${text}</button>`).join('')}
      </div>
      <button id="random" class="subtle">${icon('shuffle')}${t('Verras me','Surprise me')}</button>
      <label class="search">${icon('search')}<input type="search" id="search" maxlength="100" placeholder="${t('Zoeken','Search')}" aria-label="${t('Zoek op nummer of onderwerp','Search by number or topic')}" autocomplete="off"></label>
    </div>
    <div id="grid" class="${mode === 'library' ? 'gallery' : 'question-list'}"></div></div>`;
  $('#search').value = (params.get('q') || '').slice(0,100);
  function show() {
    visible = selection(previews,view(),played);
    const next = visible.find(p => !played.has(String(p.id)));
    $('#start').hidden = !next;
    $('#start').innerHTML = next ? action(link(next.id), (played.size ? t('Verder met #', 'Continue #') : t('Begin bij #', 'Start with #')) + next.id, 'play') : '';
    $('#random').disabled = visible.length === 0;
    let level;
    $('#grid').innerHTML = visible.map(p => {
      const result = played.get(String(p.id)), started = read('draft.' + mode + '.' + p.id);
      const text = mode === 'library' ? p.items.map(it => it.name).join(' · ') : p.items[0].q;
      const note = result ? `<b>${result.score}/100</b>` : started ? t('Verder','Continue') : mode === 'library' ? levelName(p.level) : '';
      // Kettingen staan op niveau. Eén kop per niveau is genoeg.
      const heading = chain && !filter && p.level !== level ? `<h2>${levelName(p.level)}</h2>` : '';
      level = p.level;
      return `${heading}<article id="puzzle-${p.id}" class="puzzle">
        <a class="open-puzzle" href="${link(p.id)}">${p.hasWorld ? photos(p) : ''}
          <b>${p.id}</b><span>${esc(text)}</span></a>
        ${note ? `<p class="puzzle-note">${note}${result ? `<a href="${link(p.id,{review:1})}">${t('Uitslag','Result')}</a><a href="${link(p.id)}">${t('Oefenen','Practise')}</a>` : ''}</p>` : ''}
      </article>`;
    }).join('') || `<div class="empty"><p>${t('Geen puzzel gevonden.', 'No puzzles found.')}</p>
      <button class="subtle" id="clear">${t('Alle puzzels tonen','Show all puzzles')}</button></div>`;
    if ($('#clear')) $('#clear').onclick = () => { $('#search').value = ''; select(''); };
  }
  function select(id) {
    filter = id;
    document.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === id));
    history.replaceState(null, '', href(mode,view()));
    show();
  }
  document.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => select(b.dataset.filter));
  $('#search').oninput = () => select(filter);
  $('#random').onclick = () => {
    const pool = visible.filter(p => !played.has(String(p.id)));
    const [p] = shuffled(pool.length ? pool : visible);
    if (p) location.assign(link(p.id));
  };
  show();
  const anchor = /^#puzzle-(\d+)$/.exec(location.hash);
  if (anchor && visible.length) {
    // Onder 'Nog te spelen' is de voltooide puzzel verdwenen. Pak dan de volgende.
    const near = visible.find(p => p.id >= Number(anchor[1])) || visible.at(-1);
    const tile = $('#puzzle-' + near.id);
    requestAnimationFrame(() => tile.scrollIntoView({ block:'nearest' }));
  }
}
