// Volle opslag in de browser. Een eigen bestand, want de stand 'opslag doet het niet' blijft staan. Uitvoeren met node --test site/tests/storage.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const kept = new Map();
let full = false;
globalThis.localStorage = new Proxy({
  getItem:key => kept.get(key) ?? null, removeItem:key => kept.delete(key),
  setItem(key, value) { if (full) throw new Error('vol'); kept.set(key, value); },
}, { ownKeys:() => [...kept.keys()], getOwnPropertyDescriptor:(_, key) => ({ value:kept.get(key), enumerable:true, configurable:true }) });
globalThis.document = { documentElement:{ dataset:{} } };
const { canSave, clearProgress, read, record, results, write } = await import('../store.js');

test('Bij volle opslag blijven eerdere uitslagen zichtbaar en gaat het spel door', () => {
  const result = { id:1, score:80, guesses:[44, 24, 20] };
  record('daily', '2026-12-27', result);
  write('draft.daily.2026-12-28', { guesses:[1, 0, 0], at:0 });
  full = true;
  record('daily', '2026-12-28', { ...result, score:90 });
  assert.equal(canSave(), false);
  assert.deepEqual(results('daily').map(r => r.score).sort(), [80, 90]);
  assert.equal(read('result.daily.2026-12-27').score, 80);
  assert.equal(read('draft.daily.2026-12-28'), null);
  clearProgress();
  assert.equal(results('daily').length, 0);
});
