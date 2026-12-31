// Dezelfde spelregels voor het speelbord, de uitslag en de statistieken.
export const operations = {
  '−': { calc: (a, b) => a - b, solve: (i, [a, b, c]) => [b + c, a - c, a - b][i] },
  '+': { calc: (a, b) => a + b, solve: (i, [a, b, c]) => [c - b, c - a, a + b][i] },
  '×': { calc: (a, b) => a * b, solve: (i, [a, b, c]) => [c / b, c / a, a * b][i] },
  '÷': { calc: (a, b) => a / b, solve: (i, [a, b, c]) => [b * c, a / c, a / b][i] },
};
export const limit = p => p.items.some(it => it.truth > 999999) ? 999999999 : 999999;
export const valid = (x, max) => Number.isInteger(x) && x > 0 && x <= max;

export function fits({ op }, values) {
  const [a, b, c] = values;
  return values.every(x => valid(x, 999999999)) && operations[op].calc(a, b) === c;
}

// Bij ingedrukt houden stoppen zodra het antwoord de som laat kloppen.
export function target({ op }, values, i) {
  return values.some((v, k) => !v && i !== k) ? null : operations[op].solve(i, values);
}

export const near = (a, b) => Math.min(a, b) / Math.max(a, b);
export const heat = (a, b) => a === b ? 2 : near(a, b) >= .8 ? 1 : 0;
export const squares = (v, truth) => v.map((x, i) => ['⬛', '🟨', '🟩'][heat(x, truth[i])]).join('');
export function score(v, truth) {
  const ratio = v.reduce((sum, x, i) => sum + near(x, truth[i]), 0) / truth.length;
  return ratio === 1 ? 100 : Math.min(99, Math.round(100 * ratio));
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

// De eerste Daily. Nieuwe puzzels komen achteraan, zodat gespeelde dagen niet veranderen.
export const firstDay = '2026-12-27';
const dailyOrder = [1, 5, 13, 2, 6, 14, 3, 10, 17, 7, 4, 15, 8, 11, 18, 12, 9, 16, 19, 26, 23, 20, 25, 22, 27, 24, 21, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42];
export function dailyId(key) {
  const d = dayIndex(key) - dayIndex(firstDay);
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
