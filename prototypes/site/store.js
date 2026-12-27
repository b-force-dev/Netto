import { dateKey, isDate, streak } from './rules.js';

// Een eigen sleutel per ronde, zodat twee tabbladen elkaars scores niet overschrijven.
const prefix = 'netto.site.1.';
const memory = new Map();
let available = true;
function offline() {
  available = false;
  document.documentElement.dataset.storage = 'off';
}
export const canSave = () => available;
export function read(key, fallback = null) {
  let raw;
  try { raw = available ? localStorage.getItem(prefix + key) : memory.get(key); }
  catch { offline(); raw = memory.get(key); }
  if (raw == null) return fallback;
  try { return JSON.parse(raw) ?? fallback; } catch { return fallback; }
}
export function write(key, value) {
  const raw = JSON.stringify(value);
  if (value == null) memory.delete(key);
  else memory.set(key, raw);
  if (!available) return;
  try {
    if (value == null) localStorage.removeItem(prefix + key);
    else localStorage.setItem(prefix + key, raw);
  } catch { offline(); }
}
function keys() {
  try {
    if (available) return Object.keys(localStorage).filter(k => k.startsWith(prefix)).map(k => k.slice(prefix.length));
  } catch { offline(); }
  return [...memory.keys()];
}
export const settings = () => ({
  sound: true,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  worlds: true,
  ...read('options', {}),
});
export const configure = change => write('options', { ...settings(), ...change });
export function clearProgress() {
  for (const k of keys()) if (k !== 'options') write(k, null);
}
export function record(mode, key, result) {
  const path = 'result.' + mode + '.' + key;
  if (!read(path)) write(path, { ...result, when: Date.now() });
  write('draft.' + mode + '.' + key, null);
}
export function results(mode) {
  const start = 'result.' + mode + '.';
  return keys().filter(k => k.startsWith(start)).map(k => ({
    ...read(k), key: k.slice(start.length),
  })).filter(r => Number.isFinite(r.when) && (mode === 'race' || Number.isFinite(r.score)))
    .sort((a, b) => b.when - a.when);
}
export const dailyDays = () => results('daily').filter(r => isDate(r.key) && r.key === dateKey(new Date(r.when))).map(r => r.key);
export const dailyStreak = () => streak(dailyDays());
