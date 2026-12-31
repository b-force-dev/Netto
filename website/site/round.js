// Wat er met een ronde gebeurt buiten het speelbord: bewaren, tellen en vergelijken. Een oefenronde doet daar niets van.
import { read, record, write } from './store.js';
import { dateKey } from './rules.js';
import { compare } from './others.js';

// Een open spel hoort bij één puzzel. Zonder nummer is het van vóór januari 2027; toen lag de volgorde vast.
export function openGame(key, id) {
  const draft = read('draft.daily.' + key);
  return (draft?.id ?? id) === id ? draft : null;
}
export const dailyRound = (key, id) => ({
  saved:read('result.daily.' + key),
  draft:openGame(key, id),
  keep:draft => write('draft.daily.' + key, { id, ...draft }),
  // Al ingeleverd in een ander tabblad? Dan telt die uitslag.
  finish(result) {
    if (read('result.daily.' + key)) return false;
    record('daily', key, result);
    return true;
  },
  compare:result => compare(key, result),
  track:event => window.nettoTrack?.('daily_' + event, { mode:key === dateKey() ? 'daily' : 'archive', once:key }),
});

// Alleen de getallen van dit moment blijven in dit tabblad staan, voor als iemand halverwege ververst.
const spot = 'netto.practice';
export function practiceRound() {
  const keep = draft => {
    try { draft ? sessionStorage.setItem(spot, JSON.stringify(draft)) : sessionStorage.removeItem(spot); } catch { /* opslag staat uit */ }
  };
  let draft = null;
  try { draft = JSON.parse(sessionStorage.getItem(spot)); } catch { /* opslag staat uit */ }
  return { saved:null, draft, keep, finish() { keep(null); return true; }, compare:async () => null, track() {} };
}
