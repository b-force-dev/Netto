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

// De eerste Daily. Op de dag van de lancering begint de kalender opnieuw: de proefdagen ervoor verklappen anders antwoorden van later.
const trial = '2026-12-27', launch = '2027-01-11';
export const firstDay = dateKey() >= launch ? launch : trial;
// Een nieuwe volgorde krijgt een eigen begindag, zodat gespeelde dagen niet veranderen.
const orders = [
  // Vanaf de lancering: de sterkste eerst, en hetzelfde onderwerp of rekenteken niet te vaak na elkaar.
  [launch, [50, 9, 16, 21, 3, 6, 48, 2, 52, 44, 53, 19, 22, 54, 17, 30, 25, 33, 39, 42, 20, 5, 32, 58, 7, 34, 45, 14, 55, 57, 47, 12, 40, 1, 43, 46, 11, 60, 27, 26, 35, 56, 13, 36, 10, 18, 59, 51, 4, 15]],
  [trial, [1, 5, 13, 2, 6, 14, 3, 10, 17, 4, 15, 35, 11, 18, 12]],
];
export function dailyId(key) {
  const [start, ids] = orders.find(([day]) => key >= day) || orders.at(-1);
  const d = dayIndex(key) - dayIndex(start);
  return ids[((d % ids.length) + ids.length) % ids.length];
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
