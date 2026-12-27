import { $, setupPage, title, action, href, names, icon, params, esc } from './ui.js';
import { t } from './taal.js';
import { collection, levelName } from './catalog.js';
import { gameLink, nextPuzzle } from './game.js';
import { drawing } from './art.js';
import { results, read } from './store.js';
import { shuffled } from './rules.js';

export function equationArt(p, hidden = false) {
  return `<span class="mini-equation" aria-hidden="true">${p.items.map((it, i) => {
    const sign = hidden ? '·' : i === p.items.length - 1 ? '=' : i === 1 ? p.op : p.op2;
    return (i ? '<b>' + sign + '</b>' : '') + '<span>' + drawing(it.art) + '</span>';
  }).join('')}</span>`;
}

export async function libraryPage(mode) {
  const page = setupPage(mode);
  const list = await collection(mode);
  const connection = mode === 'connection', chain = mode === 'chain';
  const previews = connection ? list.map(p => ({ ...p, items:shuffled(p.items) })) : list;
  const played = new Map(results(mode).map(r => [r.key, r]));
  const levels = [...new Set(list.map(p => p.level))];
  const filters = [
    ['', t('Alles','All')], ...(mode === 'library' ? [['world', t('3D-werelden', '3D worlds')]] : []),
    ...levels.map(level => [level, levelName(level)]), ['unplayed', t('Nog te spelen', 'Unplayed')],
  ];
  const next = nextPuzzle(mode, list);
  let filter = filters.some(([id]) => id === params.get('filter')) ? params.get('filter') : '';
  let visible = list;
  const intro = connection
    ? t('Zet de vragen op de goede plek, kies het rekenteken en laat je drie schattingen kloppen.', 'Swap the questions, pick the sign and make your three estimates fit.')
    : t('Vier vragen. Reken eerst de twee getallen onder de boog uit. Gebruik die uitkomst voor de tweede stap.', 'Four questions. Start with the two numbers under the bracket. Use that result in the second step.');
  page.innerHTML = title(names[mode], chain ? 'connection' : '', `
    <div class="page-actions">
      ${connection ? action(href('chain'), names.chain, 'link', 'quiet') : ''}
      ${next ? action(gameLink(mode, next.id), (played.size ? t('Verder met #', 'Continue #') : t('Begin bij #', 'Start with #')) + next.id, 'play') : ''}
    </div>`) +
    (connection || chain ? `<p class="intro">${intro}</p>` : '') +
    `<div class="library-tools">
      <div class="filters" role="group" aria-label="${t('Filter puzzels','Filter puzzles')}">
        ${filters.map(([id,text])=>`<button data-filter="${id}" aria-pressed="${id === filter}">${text}</button>`).join('')}
      </div>
      <button id="random" class="subtle">${icon('shuffle')}${t('Verras me','Surprise me')}</button>
    </div>
    <div class="library-meta">
      <label class="search">${icon('search')}<input type="search" id="search" placeholder="${t('Nummer of onderwerp','Number or topic')}" aria-label="${t('Zoeken','Search')}" autocomplete="off"></label>
      <span class="progress-label">${played.size} / ${list.length} ${t('gespeeld','played')} <progress max="${list.length}" value="${played.size}"></progress></span>
    </div>
    <div id="grid" class="puzzle-grid"></div>`;
  function show() {
    const term = $('#search').value.toLocaleLowerCase().trim().replace(/^#/, '');
    visible = previews.filter(p => {
      const match = !filter || p.level === filter || (filter === 'world' && p.finale) || (filter === 'unplayed' && !played.has(String(p.id)));
      return match && (!term || (/^\d+$/.test(term) ? String(p.id) === term :
        p.items.some(it => (it.name + ' ' + it.q).toLocaleLowerCase().includes(term))));
    });
    $('#random').disabled = visible.length === 0;
    $('#grid').innerHTML = visible.map(p => {
      const result = played.get(String(p.id)), started = read('draft.' + mode + '.' + p.id);
      const short = mode === 'library' ? p.items.map(it => it.name).join(' · ') : p.items[0].q;
      const status = result ? icon('check') + result.score + '/100' : started ? t('Verder','Continue') : levelName(p.level);
      return `<article class="puzzle ${p.level} ${chain ? 'long' : ''}">
        <a class="open-puzzle" href="${gameLink(mode,p.id)}">
          <span class="puzzle-head"><b>#${p.id}</b>${p.finale ? '<span class="world-tag">' + icon('cube') + '3D</span>' : ''}
          <span class="puzzle-status ${result ? 'played' : ''}">${status}</span></span>
          ${equationArt(p,connection)}
          <span class="puzzle-name">${esc(short)}</span>
        </a>
        ${result ? `<div class="puzzle-bottom"><a href="${gameLink(mode,p.id,{review:1})}">${t('Uitslag','Result')}</a><a href="${gameLink(mode,p.id)}">${t('Oefenen','Practise')}${icon('next')}</a></div>` : ''}
      </article>`;
    }).join('') || `<div class="empty"><p>${t('Geen puzzel gevonden.', 'No puzzles found.')}</p>
      <button class="subtle" id="clear">${t('Alle puzzels tonen','Show all puzzles')}</button></div>`;
    if ($('#clear')) $('#clear').onclick = () => { $('#search').value = ''; select(''); };
  }
  function select(id) {
    filter = id;
    document.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === id));
    history.replaceState(null, '', href(mode, { filter }));
    show();
  }
  document.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => select(b.dataset.filter));
  $('#search').oninput = show;
  $('#random').onclick = () => {
    const pool = visible.filter(p => !played.has(String(p.id)));
    const [p] = shuffled(pool.length ? pool : visible);
    if (p) location.assign(gameLink(mode,p.id));
  };
  show();
}
