// Samenvoegen van uitslagen en de reeks, met een nagemaakte browser en server. Uitvoeren met node --test site/tests/account.test.js.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const kept = new Map();
// Net als in een browser zijn de sleutels van localStorage gewone eigenschappen.
globalThis.localStorage = new Proxy({
  getItem:key => kept.get(key) ?? null, setItem:(key, value) => kept.set(key, value), removeItem:key => kept.delete(key),
}, { ownKeys:() => [...kept.keys()], getOwnPropertyDescriptor:(_, key) => ({ value:kept.get(key), enumerable:true, configurable:true }) });
globalThis.window = {};
globalThis.location = { hostname:'netto.example', search:'' };
globalThis.document = { querySelector:() => null, documentElement:{ dataset:{} } };
const { dailyDays, dailyStreak, read, record, results, write } = await import('../store.js');
const { dateKey, dailyId, firstDay, shiftDay } = await import('../rules.js');
const session = await import('../session.js');
const { covers, face, maybePortrait, myPortraits } = await import('../catalog.js');

const RealDate = Date;
const at = text => { globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [text])); } static now() { return new RealDate(text).getTime(); } }; };
const day = n => shiftDay(firstDay, n);
const play = (on, score = 80) => record('daily', on, { id:dailyId(on), score, guesses:[44, 24, 20] });

// Een server met één account, zoals supabase/accounts.sql.
let server;
function makeServer() {
  server = { days:new Map(), token:null, player:'speler-account', id:'nummer-1', down:false, calls:[] };
  window.nettoUsageClient = { ask:async (name, body) => {
    server.calls.push(name);
    if (server.down) throw Error('offline');
    const save = list => list.forEach(r => {
      const had = server.days.get(r.day);
      if (!had) server.days.set(r.day, { day:r.day, puzzle:r.puzzle, guesses:[r.g1, r.g2, r.g3], score:r.score, own:r.own });
      else had.own ||= r.own;
    });
    const inside = body.p_token && body.p_token === server.token;
    if (name === 'netto_account_login') {
      if (body.p_account && body.p_account !== server.id) return { status:'other' };
      if (body.p_password !== 'lang genoeg') return { status:'ok', token:'werkt nergens' };
      return { status:'ok', token:server.token = 'sleutel-' + server.calls.length };
    }
    if (name === 'netto_account_create') { save(body.p_results); server.player = body.p_player; return { status:'ok', token:server.token = 'sleutel' }; }
    if (!inside) return { status:'expired' };
    if (name === 'netto_account_progress') { save(body.p_results ?? []); return { status:'ok', id:server.id, name:'Mila', picture:server.picture, player:server.player, results:[...server.days.values()].map(r => ({ ...r })) }; }
    if (name === 'netto_account_picture') return { status:'ok', picture:server.picture = body.p_picture };
    if (name === 'netto_account_logout' || name === 'netto_account_delete') { server.token = null; return { status:'ok' }; }
  } };
}
beforeEach(() => { kept.clear(); makeServer(); at(day(3) + 'T20:00:00'); });

test('Een dag van een ander apparaat telt mee voor de reeks, een ingehaalde dag niet', async () => {
  for (const [n, own] of [[0, true], [1, true], [2, false]]) server.days.set(day(n), { day:day(n), puzzle:dailyId(day(n)), guesses:[1, 2, 3], score:50, own });
  play(day(3));
  assert.equal(await session.login('Mila', 'lang genoeg'), 'ok');
  assert.equal(results('daily').length, 4);
  assert.deepEqual(dailyDays().sort(), [day(0), day(1), day(3)]);
  assert.deepEqual(dailyStreak(), { current:1, best:2 });
  assert.equal(server.days.get(day(3)).own, true);
  assert.equal(read('player'), 'speler-account');
});

test('Een fout wachtwoord laat de browser zoals hij was', async () => {
  play(day(3));
  const had = new Map(kept);
  assert.equal(await session.login('Mila', 'fout wachtwoord'), 'wrong');
  assert.deepEqual(kept, new Map([...had, ['netto.site.1.player', JSON.stringify(session.player())]]));
  assert.equal(session.loggedIn(), false);
});

test('Wie een dag nog eens speelt en dan inlogt, ziet overal zijn eerste uitslag', async () => {
  server.days.set(day(3), { day:day(3), puzzle:dailyId(day(3)), guesses:[1, 2, 3], score:50, own:true });
  play(day(3), 91);
  await session.login('Mila', 'lang genoeg');
  assert.equal(server.days.get(day(3)).score, 50);
  const { score, guesses, onTime } = read('result.daily.' + day(3));
  assert.deepEqual({ score, guesses, onTime }, { score:50, guesses:[1, 2, 3], onTime:true });
  assert.deepEqual((await session.sync(true)).added, []); // daarna verandert er niets meer, anders blijft de pagina herladen
});

test('Een oude uitslag met alleen een tijdstip houdt zijn reeks na uitloggen en weer inloggen', async () => {
  for (const n of [0, 1, 2]) write('result.daily.' + day(n), { id:dailyId(day(n)), score:70, guesses:[44, 24, 20], when:new RealDate(day(n) + 'T21:00:00').getTime() });
  write('result.daily.' + day(3), { id:dailyId(day(3)), score:70, guesses:[44, 24, 20], when:new RealDate(day(3) + 'T19:00:00').getTime() });
  const had = dailyStreak();
  assert.deepEqual(had, { current:4, best:4 });
  assert.equal(await session.create('Mila', 'lang genoeg'), 'ok');
  server.player = read('player');
  assert.equal(await session.logout(), 'ok');
  assert.equal(results('daily').length, 0);
  assert.equal(read('account'), null);
  assert.notEqual(session.player(), server.player);
  await session.login('Mila', 'lang genoeg');
  assert.deepEqual(dailyStreak(), had);
});

test('De reeks hangt niet van de tijdzone af waarin je later kijkt', () => {
  play(day(3));
  const saved = read('result.daily.' + day(3));
  write('result.daily.' + day(3), { ...saved, when:saved.when + 14 * 3600000 });
  assert.deepEqual(dailyDays(), [day(3)]);
});

test('Een kapotte uitslag telt als niet gespeeld en kan opnieuw', () => {
  for (const raw of ['5', '[]', '"tekst"', '{"score":"x","when":1}', '{stuk']) {
    kept.set('netto.site.1.result.daily.' + day(3), raw);
    assert.equal(read('result.daily.' + day(3)), null);
    assert.equal(results('daily').length, 0);
    play(day(3), 91);
    assert.equal(read('result.daily.' + day(3)).score, 91);
  }
});

test('Uitloggen zonder verbinding laat staan wat nog niet op de server staat', async () => {
  play(day(3));
  await session.login('Mila', 'lang genoeg');
  play(day(2));
  server.down = true;
  assert.equal(await session.logout(), null);
  assert.equal(results('daily').length, 2);
  assert.ok(session.loggedIn());
  // Alles staat op de server en alleen het laatste antwoord valt weg: dan blijft er niets achter op een gedeelde computer.
  server.down = false;
  const ask = window.nettoUsageClient.ask;
  window.nettoUsageClient.ask = (name, body) => name === 'netto_account_logout' ? null : ask(name, body);
  assert.equal(await session.logout(), 'ok');
  assert.equal(results('daily').length, 0);
  assert.equal(session.account(), null);
  assert.ok(server.days.has(day(2)));
});

test('Een server die een dag niet bewaart, houdt uitloggen tegen', async () => {
  play(day(3));
  await session.login('Mila', 'lang genoeg');
  play(day(2));
  const ask = window.nettoUsageClient.ask;
  window.nettoUsageClient.ask = async (name, body) => {
    const data = await ask(name, body);
    return data?.results ? { ...data, results:data.results.filter(r => r.day !== day(2)) } : data;
  };
  assert.equal(await session.logout(), null);
  assert.equal(results('daily').length, 2);
});

test('Een verlopen sessie: voortgang blijft, en een ander account komt er niet bij', async () => {
  play(day(3));
  await session.login('Mila', 'lang genoeg');
  server.token = 'elders gewijzigd';
  assert.deepEqual(await session.sync(true), { status:'expired' });
  assert.equal(results('daily').length, 1);
  assert.equal(read('account').name, 'Mila');
  server.id = 'nummer-2';
  assert.equal(await session.login('Jonas', 'lang genoeg'), 'other');
  assert.equal(session.loggedIn(), false);
});

test('Een antwoord dat na uitloggen in een ander tabblad binnenkomt, wordt niet gebruikt', async () => {
  await session.login('Mila', 'lang genoeg');
  server.days.set(day(1), { day:day(1), puzzle:1, guesses:[1, 2, 3], score:50, own:true });
  const busy = session.sync(true);
  write('account', null);
  assert.equal(await busy, null);
  assert.equal(results('daily').length, 0);
});

test('Hooguit eens per tien minuten ophalen, maar een nieuwe uitslag gaat meteen', async () => {
  await session.login('Mila', 'lang genoeg');
  const calls = server.calls.length;
  await session.sync();
  assert.equal(server.calls.length, calls);
  play(day(3));
  await session.sync();
  assert.ok(server.days.has(day(3)));
  assert.equal(read('sent'), dateKey());
});

test('Zonder server blijft alles speelbaar', async () => {
  window.nettoUsageClient = { ask:null };
  play(day(3));
  assert.equal(await session.create('Mila', 'lang genoeg'), null);
  assert.equal(await session.login('Mila', 'lang genoeg'), null);
  assert.equal(await session.sync(true), null);
  assert.equal(results('daily').length, 1);
});

test('Twee keer tegelijk ophalen geeft één verzoek, en beide horen welke dagen erbij kwamen', async () => {
  await session.login('Mila', 'lang genoeg');
  write('synced', null);
  server.days.set(day(1), { day:day(1), puzzle:1, guesses:[1, 2, 3], score:50, own:true });
  const calls = server.calls.length;
  const [one, two] = await Promise.all([session.sync(), session.sync()]);
  assert.equal(server.calls.length, calls + 1);
  assert.deepEqual([one.added, two.added], [[day(1)], [day(1)]]);
});

test('Bij een naam staat alleen een beeld van een Daily van vóór vandaag', () => {
  const ids = [0, 1, 2, 3, 4].map(n => dailyId(day(n)));
  assert.deepEqual(ids.map(id => maybePortrait(id)), [true, true, true, false, false]);
  for (const id of [null, undefined, 0, -1, 12345, '1', '<b>', {}, 'constructor']) assert.equal(maybePortrait(id), false, String(id));
  assert.match(face('Mila', ids[0]), new RegExp(`>M<img src="[^"]*/pics/${ids[0]}-${covers[ids[0]]}\\.webp"`));
  for (const id of [ids[3], ids[4], 12345, null]) assert.equal(face('mila', id), '<i class="face" aria-hidden="true">M</i>');
  assert.equal(face('<b>', null), '<i class="face" aria-hidden="true"></i>');
  // Morgen mag het beeld van vandaag wel.
  at(day(4) + 'T00:00:10');
  assert.equal(maybePortrait(ids[3]), true);
});

test('Komt een puzzel vandaag terug, dan ziet alleen wie hem al speelde het beeld', () => {
  let n = 1;
  while (dailyId(day(n)) !== dailyId(firstDay)) n++;
  at(day(n) + 'T12:00:00');
  assert.equal(maybePortrait(dailyId(firstDay)), false);
  play(firstDay);
  assert.equal(maybePortrait(dailyId(firstDay)), true);
});

test('Een beeld kiezen kan uit eigen gespeelde dagen, en het komt mee naar een ander apparaat', async () => {
  for (const n of [0, 2, 3]) play(day(n));
  assert.deepEqual(myPortraits().map(p => p.id), [dailyId(day(2)), dailyId(firstDay)]);
  await session.login('Mila', 'lang genoeg');
  assert.equal(session.account().picture, null);
  assert.equal(await session.choosePicture(dailyId(firstDay)), 'ok');
  assert.equal(session.account().picture, dailyId(firstDay));
  kept.clear();
  await session.login('Mila', 'lang genoeg');
  assert.equal(session.account().picture, dailyId(firstDay));
  assert.equal(await session.choosePicture(null), 'ok');
  assert.equal(session.account().picture, null);
});
