import { asDate, dateKey, firstDay, isDate, shiftDay, streak, valid } from './rules.js';

// Een eigen sleutel per ronde, zodat twee tabbladen elkaars scores niet overschrijven.
const prefix = 'netto.site.1.';
const memory = new Map();
let available = true;
function offline() {
  available = false;
  document.documentElement.dataset.storage = 'off';
}
// Is de opslag uit of vol? Dan staat dat al op het startscherm, vóór iemand een Daily speelt.
try { localStorage.setItem(prefix + 'test', ' '.repeat(500)); localStorage.removeItem(prefix + 'test'); } catch { if (globalThis.document) offline(); }
export const canSave = () => available;
// Een uitslag zonder score of tijdstip is kapot. Die dag telt dan als nog niet gespeeld.
const broken = (key, value) => key.startsWith('result.') && !(Number.isFinite(value?.when) && Number.isFinite(value.score));
export function read(key, fallback = null) {
  let raw;
  try { raw = localStorage.getItem(prefix + key); } catch { offline(); }
  // Volle opslag kun je nog wel lezen. Wat er niet meer in past, staat zolang in het geheugen.
  if (!available && memory.has(key)) raw = memory.get(key);
  if (raw == null) return fallback;
  try {
    const value = JSON.parse(raw) ?? fallback;
    return broken(key, value) ? fallback : value;
  } catch { return fallback; }
}
export function write(key, value) {
  const raw = JSON.stringify(value);
  memory.set(key, value == null ? null : raw);
  try {
    if (value == null) localStorage.removeItem(prefix + key);
    else localStorage.setItem(prefix + key, raw);
  } catch { offline(); }
}
function keys() {
  let all = [];
  try { all = Object.keys(localStorage).filter(k => k.startsWith(prefix)).map(k => k.slice(prefix.length)); } catch { offline(); }
  return available ? all : [...new Set([...all, ...memory.keys()])];
}
export const coarse = Boolean(globalThis.matchMedia?.('(pointer:coarse)').matches);
export const settings = () => ({
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  worlds: true,
  calculator: true,
  keys: coarse,
  ...read('options', {}),
});
export const configure = change => write('options', { ...settings(), ...change });
export function clearProgress() {
  for (const k of keys()) if (k !== 'options') write(k, null);
}
// Bij uitloggen: de voortgang van dat account weg uit deze browser, alleen voor dagen die veilig op de server staan.
export function forget(days) {
  const gone = new Set([...days.map(day => 'result.daily.' + day), 'account', 'player', 'sent', 'synced']);
  for (const k of keys()) if (gone.has(k) || k.startsWith('draft.')) write(k, null);
}
export function record(mode, key, result) {
  const path = 'result.' + mode + '.' + key;
  if (!read(path)) write(path, { ...result, when: Date.now(), onTime: key === dateKey() });
  write('draft.' + mode + '.' + key, null);
}
export function results(mode) {
  const start = 'result.' + mode + '.';
  return keys().filter(k => k.startsWith(start) && read(k)).map(k => ({ ...read(k), key: k.slice(start.length) }))
    .sort((a, b) => b.when - a.when);
}
// Op de dag zelf gespeeld. Oude uitslagen hebben alleen een tijdstip; onTime klopt ook na een reis of vanaf een ander apparaat.
const onTime = r => r.onTime ?? r.key === dateKey(new Date(r.when));
export const dailyDays = () => results('daily').filter(r => isDate(r.key) && onTime(r)).map(r => r.key);
export const dailyStreak = () => streak(dailyDays());

// Uitslagen die nog niet in het account staan, in de vorm die supabase/accounts.sql leest.
// Ook een dag die daar als ingehaald staat, maar hier op tijd is gespeeld: anders klopt de reeks elders niet.
export function unsaved(saved) {
  const known = new Map(saved.map(r => [r.day, r.own]));
  return results('daily').filter(r => isDate(r.key) && r.key >= firstDay && r.key <= dateKey() && valid(r.id, 9999)
    && r.guesses?.length === 3 && r.guesses.every(n => valid(n, 999999999)) && Number.isInteger(r.score) && r.score >= 0 && r.score <= 100
    && (!known.has(r.key) || !known.get(r.key) && onTime(r)))
    .map(({ key, id, guesses:[g1, g2, g3], score, ...r }) => ({ day:key, puzzle:id, g1, g2, g3, score, own:onTime({ key, ...r }) }));
}
// Uitslagen van de server erbij. Het account wint: daar staat je eerste uitslag van die dag, dezelfde als op de ranglijst.
// Geeft de dagen terug die hier nieuw of anders zijn.
export function fill(saved) {
  return saved.filter(({ day, puzzle, guesses, score, own }) => {
    const path = 'result.daily.' + day, here = read(path);
    if (!isDate(day) || !Number.isInteger(score) || !Array.isArray(guesses)) return false;
    if (here?.score === score && here.id === puzzle && String(here.guesses) === String(guesses)) return false;
    write(path, { id:puzzle, score, guesses, onTime:own, when:asDate(own ? day : shiftDay(day, 1)).getTime() });
    return true;
  }).map(r => r.day);
}
