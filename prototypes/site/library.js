import { $, setupPage, title, action, href, names, icon, params, esc } from './ui.js';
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
    ? t('Zet de vragen op de goede plek, kies het rekenteken en laat je drie schattingen kloppen.', 'Swap the questions, pick the sign and make your three estimates fit.')
    : t('Vier vragen. Reken eerst de twee getallen onder de boog uit. Gebruik die uitkomst voor de tweede stap.', 'Four questions. Start with the two numbers under the bracket. Use that result in the second step.');
  page.innerHTML = title(names[mode], `
    <div class="page-actions">
      ${connection ? action(href('chain'), names.chain, 'link', 'quiet') : ''}
      <span id="start"></span>
    </div>`) +
    (connection || chain ? `<p class="intro">${intro}</p>` : '') +
    `<div class="library-tools">
      <div class="filters" role="group" aria-label="${t('Filter puzzels','Filter puzzles')}">
        ${filters.map(([id,text])=>`<button data-filter="${id}" aria-pressed="${id === filter}">${text}</button>`).join('')}
      </div>
      <button id="random" class="subtle">${icon('shuffle')}${t('Verras me','Surprise me')}</button>
    </div>
    <div class="library-meta">
      <label class="search">${icon('search')}<input type="search" id="search" maxlength="100" placeholder="${t('Nummer of onderwerp','Number or topic')}" aria-label="${t('Zoeken','Search')}" autocomplete="off"></label>
      <span class="progress-label">${played.size} / ${list.length} ${t('gespeeld','played')} <progress max="${list.length}" value="${played.size}"></progress></span>
    </div>
    <div id="grid" class="puzzle-grid"></div>`;
  $('#search').value = (params.get('q') || '').slice(0,100);
  function show() {
    visible = selection(previews,view(),played);
    const next = visible.find(p => !played.has(String(p.id)));
    $('#start').hidden = !next;
    $('#start').innerHTML = next ? action(link(next.id), (played.size ? t('Verder met #', 'Continue #') : t('Begin bij #', 'Start with #')) + next.id, 'play') : '';
    $('#random').disabled = visible.length === 0;
    $('#grid').innerHTML = visible.map(p => {
      const result = played.get(String(p.id)), started = read('draft.' + mode + '.' + p.id);
      const short = mode === 'library' ? p.items.map(it => it.name).join(' · ') : p.items[0].q;
      const status = result ? icon('check') + result.score + '/100' : started ? t('Verder','Continue') : levelName(p.level);
      return `<article id="puzzle-${p.id}" class="puzzle ${p.level} ${chain ? 'long' : ''}">
        <a class="open-puzzle" href="${link(p.id)}">
          <span class="puzzle-head"><b>#${p.id}</b>
          <span class="puzzle-status ${result ? 'played' : ''}">${status}</span></span>
          ${p.hasWorld ? photos(p) : equationArt(p,connection)}
          <span class="puzzle-name">${esc(short)}</span>
        </a>
        ${result ? `<div class="puzzle-bottom"><a href="${link(p.id,{review:1})}">${t('Uitslag','Result')}</a><a href="${link(p.id)}">${t('Oefenen','Practise')}${icon('next')}</a></div>` : ''}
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
