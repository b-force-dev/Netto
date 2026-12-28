// Dezelfde spelregels voor het speelbord, de uitslag en de statistieken.
export const operations = {
  '−': { calc: (a, b) => a - b, solve: (i, [a, b, c]) => [b + c, a - c, a - b][i] },
  '+': { calc: (a, b) => a + b, solve: (i, [a, b, c]) => [c - b, c - a, a + b][i] },
  '×': { calc: (a, b) => a * b, solve: (i, [a, b, c]) => [c / b, c / a, a * b][i] },
  '÷': { calc: (a, b) => a / b, solve: (i, [a, b, c]) => [b * c, a / c, a / b][i] },
};
export const ops = Object.keys(operations);
export const limit = p => p.op2 ? 999999 : p.items.some(it => it.truth > 99999) ? 999999999 : 99999;
export const valid = (x, max) => Number.isInteger(x) && x > 0 && x <= max;

export function fits({ op, op2 }, values) {
  if (!values.every(x => valid(x, 999999999)) || !ops.includes(op)) return false;
  const [a, b, c, d] = values;
  if (!op2) return operations[op].calc(a, b) === c;
  const left = operations[op].calc(a, b);
  return operations[op2].calc(left, c) === d;
}

// Bij ingedrukt houden stoppen zodra het antwoord de som laat kloppen.
export function target({ op, op2 }, values, i) {
  if (!ops.includes(op) || values.some((v, k) => !v && i !== k)) return null;
  if (!op2) return operations[op].solve(i, values);
  const [a, b, c, d] = values;
  const left = operations[op].calc(a, b);
  return i < 2
    ? operations[op].solve(i, [a, b, operations[op2].solve(0, [0, c, d])])
    : operations[op2].solve(i - 1, [left, c, d]);
}

export const near = (a, b) => Math.min(a, b) / Math.max(a, b);
export const heat = (a, b) => a === b ? 2 : near(a, b) >= .8 ? 1 : 0;
export const squares = (v, truth) => v.map((x, i) => ['⬛', '🟨', '🟩'][heat(x, truth[i])]).join('');
export function score(v, truth) {
  const ratio = v.reduce((sum, x, i) => sum + near(x, truth[i]), 0) / truth.length;
  return ratio === 1 ? 100 : Math.min(99, Math.round(100 * ratio));
}
export function racePoint(v, truth, tolerance) {
  return v.reduce((sum, x, i) => sum + 1 / near(x, truth[i]), 0) / truth.length <= tolerance;
}

export function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Reken met hele kalenderdagen. Zo heeft een overgang van zomer- naar wintertijd geen invloed.
export function dateKey(d = new Date()) {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
}
export const asDate = key => new Date(key + 'T12:00:00');
export const isDate = key => /^\d{4}-\d{2}-\d{2}$/.test(key) && dateKey(asDate(key)) === key;
export const dayIndex = key => Date.parse(key + 'T00:00:00Z') / 86400000;
export function secondsToMidnight(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.ceil((next - now) / 1000);
}
export function shiftDay(key, n) {
  const d = asDate(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

const dailyOrder = [1, 5, 13, 2, 6, 14, 3, 10, 17, 7, 4, 15, 8, 11, 18, 12, 9, 16];
export function dailyId(key) {
  const d = dayIndex(key) - dayIndex('2026-12-27');
  return dailyOrder[((d % dailyOrder.length) + dailyOrder.length) % dailyOrder.length];
}

export function streak(keys, today = dateKey()) {
  const days = [...new Set(keys.filter(k => isDate(k) && k <= today))].sort();
  let prev = -Infinity, length = 0, best = 0;
  for (const key of days) {
    const index = dayIndex(key);
    length = index === prev + 1 ? length + 1 : 1;
    prev = index;
    best = Math.max(best, length);
  }
  return { current: dayIndex(today) - prev <= 1 ? length : 0, best };
}
