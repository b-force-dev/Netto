// Gerichte controles van de spelregels en puzzels. Uitvoeren met node --test tests/site.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { dailyId, firstDay, shiftDay, isDate, streak, target, fits, limit, score, secondsToMidnight } from '../rules.js';
import { PUZZLES } from '../puzzles.js';
import { frameDogs } from '../framing.js';
import library from '../bank/library.js';

const puzzles = library.map(p => p.items ? p : PUZZLES.find(w => w.id === p.id));
test('De puzzels volgen de nummers, vragen en antwoorden van de bron', () => {
  const context = { window:{} };
  for (const name of ['frontend_puzzles','puzzels_definitief']) {
    runInNewContext(readFileSync(new URL('../../data/netto_' + name + '.js', import.meta.url), 'utf8'), context);
  }
  const source = context.window.NETTO_REBUILT_PUZZLES.library;
  assert.equal(puzzles.length,source.length);
  assert.equal(new Set(puzzles.map(p => p.id)).size,puzzles.length);
  for (const puzzle of puzzles) {
    const row = source.find(p => p.number === puzzle.id);
    assert.ok(row);
    assert.equal(puzzle.op,row.op1 ?? row.operator);
    puzzle.items.forEach((item,i) => {
      const q = 'q'+(i+1), field = row[q], label = row[q+'_label'];
      assert.equal(item.truth,field ? field.answer : row[q+'_answer']);
      assert.ok(item.q);
      if (puzzle.loadModels) assert.deepEqual([...item.q],[field?.label || row[q+'_label_nl'] || label,label]);
      if (item.src) assert.match(item.src,/^https?:\/\//);
    });
  }
  assert.deepEqual(PUZZLES.map(p=>p.id).sort((a,b)=>a-b), [1,5,13]);
});

test('Elk antwoord past in het bord en kan uit de andere antwoorden worden berekend', () => {
  for (const puzzle of puzzles) {
    const answers = puzzle.items.map(it => it.truth);
    assert.ok(answers.every(n => Number.isInteger(n) && n > 0 && n <= limit(puzzle)));
    assert.ok(fits(puzzle,answers));
    assert.equal(score(answers,answers),100);
    for (let i=0; i<answers.length; i++) {
      const partial = answers.slice();
      partial[i] = 0;
      assert.equal(fits(puzzle,partial),false);
      assert.equal(target(puzzle,partial,i),answers[i]);
    }
  }
});

test('De som wordt exact beoordeeld', () => {
  assert.equal(fits({op:'÷'},[30,10,3]),true);
  assert.equal(fits({op:'×'},[3,10,30]),true);
  assert.equal(fits({op:'×'},[30,10,3]),false);
  assert.equal(fits({op:'÷'},[5,2,2]),false);
  assert.equal(target({op:'−'},[44,0,20],1),24);
});

test('Score en kleurgrenzen', () => {
  assert.equal(score([50,28,22],[44,24,20]),88);
  assert.equal(score([1000,1,1001],[1001,1,1002]),99);
});

test('De Daily roteert zonder herhaling en de kalender verwerkt maand- en jaargrenzen', () => {
  // Deze staan in de bibliotheek, maar komen niet als Daily. Vanaf 45 wachten ze nog op hun beelden.
  const used = library.filter(p => p.id < 45 && ![8,29,31,38,41].includes(p.id));
  for (const start of ['2027-01-11','2027-03-20','2027-10-23','2028-02-25']) {
    const ids = used.map((_,i)=>dailyId(shiftDay(start,i))).sort((a,b)=>a-b);
    assert.deepEqual(ids,used.map(p=>p.id));
    assert.equal(dailyId(start),dailyId(shiftDay(start,used.length)));
  }
  // Al gespeelde dagen mogen niet veranderen als er puzzels bij komen.
  assert.deepEqual([0,1,2,3,4,5].map(i => dailyId(shiftDay('2026-12-27',i))),[1,5,13,2,6,14]);
  assert.equal(isDate('2026-02-29'),false);
  assert.equal(isDate('2024-02-29'),true);
  assert.equal(isDate('2026-12-00'),false);
  assert.equal(shiftDay('2026-12-31',1),'2027-01-01');
  assert.equal(shiftDay('2024-03-01',-1),'2024-02-29');
});

test('De volgende Daily begint om lokale middernacht, ook bij de jaar- en zomerwisseling', () => {
  assert.equal(secondsToMidnight(new Date(2026, 11, 31, 23, 59, 59, 950)), 1);
  assert.equal(secondsToMidnight(new Date(2027, 0, 1, 0, 0, 0)), 86400);
  for (const month of [2, 9]) {
    const start = new Date(2026, month, month === 2 ? 29 : 25);
    const midnight = new Date(start.getTime() + secondsToMidnight(start) * 1000);
    assert.equal(midnight.getDate(), start.getDate() + 1);
    assert.equal(midnight.getHours(), 0);
    assert.equal(midnight.getMinutes(), 0);
  }
});

test('De huidige reeks blijft tot lokale middernacht geldig, ook bij dubbelingen', () => {
  const keys = ['2026-12-30','2026-12-29','2026-12-31','2026-12-30','2027-01-03','bad date'];
  assert.deepEqual(streak(keys,'2027-01-01'),{current:3,best:3});
  assert.deepEqual(streak(keys,'2027-01-02'),{current:0,best:3});
  assert.deepEqual(streak(keys,'2027-01-03'),{current:1,best:3});
  assert.deepEqual(streak([],'2027-01-01'),{current:0,best:0});
});

test('Het beeldkader houdt de honden in beeld als de laatste niet de buitenste is', () => {
  const slots = [6.4, 1, 0, -4.1, 2.5, 0, 0, 6, 0, .5, .2, 0];
  for (const [w, h] of [[764,549], [1164,544], [1364,1044], [332,252], [354,420]]) {
    const ty = Math.tan(Math.PI / 10) * .9, tx = ty * w / h;
    const { y, z, slope, d } = frameDogs(slots, slots.length / 3, true, tx, ty);
    const cos = 1 / Math.hypot(slope, 1), sin = slope * cos;
    for (let i=0; i<slots.length; i+=3) {
      for (const height of [0,1.7]) {
        const dy = height - y, dz = slots[i+1] - z;
        const depth = d - dy * sin - dz * cos;
        assert.ok(depth > 0);
        assert.ok(Math.abs(slots[i]) + .72 < depth * tx);
        assert.ok(Math.abs(dy * cos - dz * sin) < depth * ty);
      }
    }
  }
});

test('De lijst met gedeelde 3D-bestanden is precies wat elk beeld nodig heeft', () => {
  const site = new URL('../', import.meta.url), found = new Set();
  function collect(file) {
    if (found.has(file)) return;
    found.add(file);
    for (const [, name] of readFileSync(new URL(file, site), 'utf8').matchAll(/(?:^|[;\n])\s*import[^'"()]*['"]([^'"]+)['"]/g)) {
      collect(name === 'three' ? 'vendor/three.module.min.js' : new URL(name, new URL(file, site)).href.slice(site.href.length));
    }
  }
  collect('mini/scenes.js');
  found.add('vendor/three.core.min.js'); // geladen door three.module.min.js
  const [, list] = /shared = (\[[^\]]+\])/.exec(readFileSync(new URL('catalog.js', site), 'utf8'));
  const page = [...readFileSync(new URL('../index.html', site), 'utf8').matchAll(/modulepreload" href="site\/([^"]+)/g)].map(match => match[1]);
  assert.deepEqual([...found].filter(file => file !== 'mini/scenes.js' && !page.includes(file)).sort(), [...runInNewContext(list)].sort());
});

// Een namaakbrowser met opslag en een server die alles onthoudt wat hij krijgt.
test('De oefenpuzzel klopt, maar telt nergens mee', async () => {
  const storage = () => { const box = new Map(); return { box, getItem:k => box.get(k) ?? null, setItem:(k,v) => box.set(k,String(v)), removeItem:k => box.delete(k) }; };
  const saved = storage(), tab = storage(), sent = [], events = [];
  const fake = { localStorage:saved, sessionStorage:tab, window:globalThis, location:{ hostname:'example.org', search:'' },
    document:{ querySelector:() => null, documentElement:{ dataset:{} } }, nettoTrack:name => events.push(name), addEventListener() {},
    fetch:async url => { sent.push(url); return { ok:true, json:async () => ({ players:1 }) }; } };
  for (const [name,value] of Object.entries(fake)) Object.defineProperty(globalThis,name,{ value, configurable:true, writable:true });
  const { practice } = await import('../practice.js'), { practiceRound, dailyRound } = await import('../round.js');
  const answers = practice.items.map(item => item.truth);
  assert.ok(fits(practice,answers));
  assert.ok(practice.items.every(item => item.q && /^https:/.test(item.src)));
  assert.ok(!library.some(p => p.id === practice.id));

  saved.box.clear();
  const result = { id:practice.id, score:100, guesses:answers }, round = practiceRound();
  round.track('start');
  round.keep({ guesses:answers, at:2 });
  assert.deepEqual(practiceRound().draft,{ guesses:answers, at:2 }); // na verversen ga je verder
  assert.equal(round.finish(result),true);
  assert.equal(await round.compare(result),null);
  round.track('finish');
  assert.equal(practiceRound().saved,null);
  assert.equal(practiceRound().draft,null);
  assert.deepEqual([saved.box.size,tab.box.size,sent.length,events.length],[0,0,0,0]);

  // Ter controle: een Daily doet dit allemaal wel.
  const daily = dailyRound(firstDay);
  daily.track('finish');
  assert.equal(daily.finish({ ...result, id:1 }),true);
  await daily.compare({ ...result, id:1 });
  assert.ok(saved.box.has('netto.site.1.result.daily.'+firstDay));
  assert.deepEqual([sent.length,events.length],[1,1]);
});

test('Een gespeelde dag en een open spel houden hun eigen puzzel als de volgorde verandert', async () => {
  const { puzzleOf } = await import('../catalog.js'), { dailyRound } = await import('../round.js'), { record, write } = await import('../store.js');
  const played = shiftDay(firstDay,1), open = shiftDay(firstDay,2), other = dailyId(open);
  assert.equal(puzzleOf(played).id,dailyId(played));
  record('daily',played,{ id:other, score:80, guesses:[3,37,111] });
  assert.equal(puzzleOf(played).id,other);
  dailyRound(open,other).keep({ guesses:[3,0,0], at:1 });
  assert.deepEqual(dailyRound(open,other).draft.guesses,[3,0,0]);
  assert.equal(dailyRound(open,dailyId(played)).draft,null);
  write('draft.daily.'+open,{ guesses:[3,0,0], at:1 }); // uit een oudere versie
  assert.deepEqual(dailyRound(open,other).draft.guesses,[3,0,0]);
});
