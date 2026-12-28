// Gerichte controles van de spelregels en puzzels. Uitvoeren met node --test tests/site.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { dailyId, shiftDay, isDate, streak, target, fits, limit, score, squares, racePoint, heat, secondsToMidnight } from '../rules.js';
import { course, startMatch, addEntry, advance, themes } from '../course.js';
import { PUZZLES } from '../puzzles.js';
import { frameDogs } from '../framing.js';
import library from '../bank/library.js';
import connection from '../bank/connection.js';
import race from '../bank/race.js';
import chain from '../bank/chain.js';

const all = [library.map(p => p.items ? p : PUZZLES.find(w => w.id === p.id)), connection, chain, race];
test('Alle lokale reeksen volgen de nummers, vragen en antwoorden van de bron', () => {
  const context = { window:{} };
  const names = ['frontend_puzzles','puzzels_definitief','breinkrakers','race_pool'];
  for (const name of names) {
    const file = new URL('../../data/netto_' + name + '.js', import.meta.url);
    runInNewContext(readFileSync(file, 'utf8'), context);
  }
  const { NETTO_REBUILT_PUZZLES:p, NETTO_BREINKRAKERS, NETTO_RACE_POOL } = context.window;
  const originals = [p.library,p.connection,NETTO_BREINKRAKERS,NETTO_RACE_POOL];
  all.forEach((list,k) => {
    const source = originals[k];
    assert.equal(list.length,source.length);
    assert.equal(new Set(list.map(p => p.id)).size,list.length);
    for (const puzzle of list) {
      const row = source.find(p => p.number === puzzle.id);
      assert.ok(row);
      assert.equal(puzzle.op,row.op1 ?? row.operator);
      assert.equal(puzzle.op2,row.op2);
      puzzle.items.forEach((item,i) => {
        const q = 'q'+(i+1), field = row[q];
        assert.equal(item.truth,field ? field.answer : row[q+'_answer']);
        assert.ok(item.q);
        if (!puzzle.finale) {
          const label = row[q+'_label'];
          const nl = field?.label || row[q+'_label_nl'] || p.connection_review[label]?.original || label;
          assert.equal(item.q[0],nl);
          assert.ok(item.q[1]);
          if (k < 2) assert.equal(item.q[1],label);
        }
        if (item.src) assert.match(item.src,/^https?:\/\//);
      });
    }
  });
  assert.deepEqual(PUZZLES.map(p=>p.id).sort((a,b)=>a-b), [1,5,13]);
});

test('Elk antwoord past in het bord en kan uit de andere antwoorden worden berekend', () => {
  for (const puzzle of all.flat()) {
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

test('Volgorde, inverse verbanden en kettingen worden exact beoordeeld', () => {
  assert.equal(fits({op:'÷'},[30,10,3]),true);
  assert.equal(fits({op:'×'},[3,10,30]),true);
  assert.equal(fits({op:'×'},[10,3,30]),true);
  assert.equal(fits({op:'×'},[30,10,3]),false);
  assert.equal(fits({op:''},[30,10,3]),false);
  assert.equal(fits({op:'÷'},[5,2,2]),false);
  assert.equal(fits({op:'+',op2:'×'},[2,2,5,20]),true);
  assert.equal(fits({op:'+',op2:'×'},[2,2,5,12]),false);
  assert.equal(target({op:'−'},[44,0,20],1),24);
});

test('Bestaande score, kleurgrenzen en speling voor de race', () => {
  assert.equal(score([50,28,22],[44,24,20]),88);
  assert.equal(score([1000,1,1001],[1001,1,1002]),99);
  assert.equal(heat(4,5),1);
  assert.equal(heat(5,4),1);
  assert.equal(heat(2,5),0);
  assert.equal(squares([40,24,16],[44,24,20]),'🟨🟩🟨');
  assert.equal(racePoint([5,5,10],[4,4,8],1.25),true);
  assert.equal(racePoint([5,5,10],[4,4,8],1),false);
});

test('De Daily roteert zonder herhaling en de kalender verwerkt maand- en jaargrenzen', () => {
  for (const start of ['2024-02-25','2026-03-20','2026-10-23','2026-12-27']) {
    const ids = library.map((_,i)=>dailyId(shiftDay(start,i))).sort((a,b)=>a-b);
    assert.deepEqual(ids,library.map(p=>p.id));
    assert.equal(dailyId(start),dailyId(shiftDay(start,18)));
  }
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

test('Thema’s leveren speelbare rondes zonder herhaling', () => {
  for (const [theme,arts] of Object.entries(themes)) {
    const queue = course(race,theme);
    assert.ok(queue.length>0);
    assert.equal(queue.length,new Set(queue).size);
    for (const id of queue) {
      const p = race.find(p=>p.id===id);
      assert.ok(!arts.length || p.items.some(it=>arts.includes(it.art)));
    }
  }
});

test('Een ronde telt één keer. Een race behoudt zijn eindtijd en een live-ronde krijgt een nieuwe', () => {
  for (const type of ['solo','duel','live']) {
    const state = startMatch(race,{type,duration:30,tolerance:1,theme:'all',rounds:2},100);
    const [first,second] = state.queue.map(id => race.find(p=>p.id===id));
    const exact = puzzle => ({guesses:puzzle.items.map(it=>it.truth),score:100});
    assert.equal(advance(state),false);
    assert.equal(addEntry(state,second,exact(second)),false);
    assert.equal(addEntry(state,first,exact(first)),true);
    assert.equal(addEntry(state,first,exact(first)),false);
    assert.equal(state.points,type==='live'?100:1);
    assert.equal(advance(state,5000),true);
    assert.equal(state.until,type==='live'?35000:30100);
    assert.equal(addEntry(state,second,exact(second),true),true);
    assert.equal(state.points,type==='live'?100:1);
    assert.equal(state.run,0);
    assert.equal(state.streak,1);
    if(type==='live') assert.equal(advance(state),false);
  }
});
