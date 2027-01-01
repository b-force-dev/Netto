// Draait de SQL voor spelers tegen een echte Postgres in het geheugen (PGlite), zonder server of internet.
//   node tests/accounts-db.mjs <map met node_modules/@electric-sql/pglite> [bestand voor een lege database]
// Met dat tweede bestand hoeft een volgende keer de lege database niet opnieuw gemaakt te worden (dat is het langzame deel).
// Er is één verbinding, dus gelijktijdige aanroepen test dit niet.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [,, root, empty] = process.argv;
if (!root) { console.error('Geef de map met node_modules/@electric-sql/pglite mee.'); process.exit(2); }
const load = path => import(pathToFileURL(resolve(root, 'node_modules/@electric-sql/pglite/dist', path)).href);
const [{ PGlite }, { pgcrypto }] = await Promise.all([load('index.js'), load('contrib/pgcrypto.js')]);
const started = performance.now(), seconds = () => ((performance.now() - started) / 1000).toFixed(1) + ' s';
const db = await PGlite.create({ extensions:{ pgcrypto }, ...(empty && existsSync(empty) ? { loadDataDir:new Blob([readFileSync(empty)]) } : {}) });
if (empty && !existsSync(empty)) writeFileSync(empty, Buffer.from(await (await db.dumpDataDir('none')).arrayBuffer()));
console.log('database klaar na ' + seconds());
const file = name => readFileSync(new URL('../supabase/' + name + '.sql', import.meta.url), 'utf8');
// bcrypt met 4 in plaats van 10 rondes, anders duurt dit minuten. Alleen de laatste test gebruikt de echte zwaarte.
let light = true;
function sql(name) {
  const text = file(name);
  if (name !== 'accounts' || !light) return text;
  assert.equal(text.split("'bf', 10").length, 3);
  assert.equal(text.split('$2a$10$').length, 2);
  return text.replaceAll("'bf', 10", "'bf', 4").replace('$2a$10$', '$2a$04$');
}
const rows = async (text, values) => (await db.query(text, values)).rows;
const one = async (text, values) => Object.values((await rows(text, values))[0] ?? {})[0];

// Namaak van wat er in Supabase al staat, met dezelfde ruime standaardrechten in public.
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin;
  create schema extensions; create extension pgcrypto schema extensions;
  grant usage on schema extensions, public to anon, authenticated;
  alter default privileges for role postgres in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges for role postgres in schema public grant execute on functions to anon, authenticated, service_role;
  create schema netto_private; create schema auth;
  create table auth.users (id uuid primary key);
  create table auth.mfa_factors (id uuid default gen_random_uuid(), user_id uuid, status text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('test.jwt', true), ''), '{}')::jsonb $$;
  grant usage on schema auth to anon, authenticated;
  create table public.admin_users (user_id uuid primary key);
  alter table public.admin_users enable row level security;
  create policy eigen_rij on public.admin_users for select to authenticated using (user_id = auth.uid());
  create table public.question_submissions (
    id uuid not null default gen_random_uuid() primary key, operator text check (operator in ('×','÷','+','−','*','/','-')),
    status text not null default 'nieuw' check (status in ('nieuw','geaccepteerd','geweigerd')), created_at timestamptz not null default now(),
    type text not null default 'vraag', q1 text not null, a1 numeric, q2 text, a2 numeric, q3 text, a3 numeric, note text, username text, email text,
    user_id uuid references auth.users(id), reviewed_at timestamptz);
  alter table public.question_submissions enable row level security;
  create policy "iedereen mag vragen insturen" on public.question_submissions for insert with check (true);
  create function netto_private.controleer_inzending() returns trigger language plpgsql as $$ begin raise exception 'Login required'; end $$;
  create trigger controleer_inzending before insert on public.question_submissions for each row execute function netto_private.controleer_inzending();
  ${['puzzles','scores','user_plays','profiles','library_puzzles','library_plays','archive_plays','user_notifications','daily_replacement_history','daily_quality_history']
    .map(name => `create table public.${name} (id bigint);`).join('\n')}
  create table netto_private.vraag_inbox (id uuid primary key default gen_random_uuid(), inzending_id uuid unique references public.question_submissions(id) on delete cascade, status text not null default 'nieuw');
  create function public.is_admin() returns boolean language sql as $$ select false $$;
  create function public.leaderboard_dag() returns integer language sql as $$ select 1 $$;
  create function public.netto_daily_questions() returns integer language sql as $$ select 1 $$;`);
await db.exec(sql('usage_events'));
// Zo zag daily_results eruit vóór de accounts, met de oude functie voor een naam. Die database moet ook bijgewerkt kunnen worden.
await db.exec(`
  create table netto_private.daily_results (day date not null, player uuid not null, puzzle smallint not null, g1 integer not null, g2 integer not null,
    g3 integer not null, score smallint not null, on_time boolean not null, created_at timestamptz not null default now(), primary key (day, player));
  insert into netto_private.daily_results values ('2026-12-27', '00000000-0000-4000-8000-000000000001', 1, 1, 2, 3, 50, true), ('2026-12-27', '00000000-0000-4000-8000-000000000002', 1, 1, 2, 3, 50, false);
  create function public.netto_leaderboard_name(p_player uuid, p_name text) returns text language sql as $$ select 'ok' $$`);

const order = ['daily_compare', 'accounts', 'submit_question', 'news', 'beveilig'];
let allowed;
async function runAll() { for (const name of order) allowed = (await db.exec(sql(name))).at(-1).rows; }
await runAll();

// ---------- hulp ----------
const uuid = () => crypto.randomUUID();
const from = address => db.query(`select set_config('request.headers', $1, false)`, [JSON.stringify({ 'cf-connecting-ip':address })]);
// Alles wat een speler doet, gaat als rol anon.
async function call(name, args) {
  const keys = Object.keys(args);
  await db.exec('set role anon');
  try { return await one(`select public.${name}(${keys.map((key, i) => `${key} => $${i + 1}`).join(', ')}) as x`, keys.map(key => args[key])); }
  finally { await db.exec('reset role'); }
}
const account = (name, args) => call('netto_account_' + name, args);
const today = await one(`select (now() at time zone 'utc')::date::text`);
const day = n => one(`select ($1::date + $2::integer)::text`, [today, n]);
const result = (on, score = 80, own = true) => ({ day:on, puzzle:1, g1:44, g2:24, g3:20, score, own });
const play = (player, on, score = 80) => call('netto_daily_compare', { p_day:on, p_player:player, p_puzzle:1, p_g1:44, p_g2:24, p_g3:20, p_score:score, p_offset:0 });
const create = (name, password, player, results = [result(today)]) => account('create', { p_name:name, p_password:password, p_player:player, p_results:JSON.stringify(results), p_offset:0 });
const knock = (name, password, player = uuid(), expected = null) => account('login', { p_name:name, p_password:password, p_player:player, p_account:expected });
// Zoals site/session.js: of het wachtwoord klopte, blijkt pas als de sleutel werkt.
async function login(...args) {
  const answer = await knock(...args);
  if (!answer.token) return answer;
  const { results, ...me } = await progress(answer.token);
  return me.status === 'ok' ? { ...me, token:answer.token } : { status:'wrong' };
}
const progress = (token, results = []) => account('progress', { p_token:token, p_results:JSON.stringify(results), p_offset:0 });
const fresh = () => db.exec('delete from netto_private.account_tries');
const tests = [];
const test = (name, run) => tests.push([name, run]);
// De eerste speeldag is 27-12-2026. Zo vroeg na de start zijn er nog weinig eerdere dagen.
const [yesterday, before] = [await day(-1), await day(-2)];

test('Zonder rechten op tabellen en hulpfuncties', async () => {
  for (const role of ['anon', 'authenticated']) {
    for (const table of ['accounts', 'account_sessions', 'account_tries', 'daily_results', 'daily_senders', 'usage_events', 'usage_counts', 'messages']) {
      await db.exec('set role ' + role);
      await assert.rejects(db.query(`select * from netto_private.${table}`), /permission denied/);
      await db.exec('reset role');
      assert.equal(await one(`select has_table_privilege($1, $2, 'select,insert,update,delete')`, [role, 'netto_private.' + table]), false, table);
    }
    const inside = await rows(`select p.proname from pg_proc p where p.pronamespace = 'netto_private'::regnamespace and has_function_privilege($1, p.oid, 'execute')
      and p.proname <> 'usage_cap'`, [role]);
    assert.deepEqual(inside, []);
  }
  await db.exec('set role anon');
  await assert.rejects(db.query(`select netto_private.new_session(gen_random_uuid())`), /permission denied/);
  await db.exec('reset role');
});

test('Alleen de bedoelde functies staan open', async () => {
  const open = allowed.filter(row => row.zonder_inloggen).map(row => row.functie);
  assert.deepEqual(open, ['netto_account_create', 'netto_account_delete', 'netto_account_login', 'netto_account_logout', 'netto_account_password',
    'netto_account_picture', 'netto_account_progress', 'netto_account_rename', 'netto_count', 'netto_daily_compare', 'netto_leaderboard', 'netto_news', 'netto_submit_question']);
  assert.deepEqual(allowed.filter(row => !row.zonder_inloggen).map(row => row.functie), ['is_admin', 'netto_admin_counts', 'netto_admin_message_add', 'netto_admin_message_remove', 'netto_admin_messages', 'netto_admin_usage']);
  // Een nieuwe functie of tabel begint dicht, ook met de ruime standaardrechten van Supabase.
  await db.exec('create function public.later() returns integer language sql as $$ select 1 $$; create table public.later_table (id integer)');
  assert.equal(await one(`select has_function_privilege('anon', 'public.later()', 'execute')`), false);
  assert.equal(await one(`select has_table_privilege('anon', 'public.later_table', 'select')`), false);
  await db.exec('drop function public.later(); drop table public.later_table');
});

test('Uitslagen van vóór de accounts houden hun dag', async () => {
  assert.deepEqual(await rows(`select on_time, own_day from netto_private.daily_results where player::text like '00000000-%' order by player`),
    [{ on_time:true, own_day:true }, { on_time:false, own_day:false }]);
  await db.exec(`delete from netto_private.daily_results where player::text like '00000000-%'`);
});

test('Account maken: naam, wachtwoord en eerst spelen', async () => {
  await from('192.0.2.1');
  const mine = uuid();
  assert.equal((await create('Admin', 'lang genoeg', mine)).status, 'name');
  assert.equal((await create('x', 'lang genoeg', mine)).status, 'name');
  assert.equal((await create('Mila', 'kort', mine)).status, 'password');
  assert.equal((await create('Mila', 'x'.repeat(73), mine)).status, 'password');
  assert.equal((await create('MilaMilaMila', 'milamilamila', mine)).status, 'password');
  assert.equal((await create('Mila', null, mine)).status, 'password');
  assert.equal((await create('Mila', 'lang genoeg', mine, [])).status, 'play');
  assert.equal((await create('Mila', 'lang genoeg', mine, [{ ...result(today), score:101 }, { ...result(today), g1:0 }, result('2020-01-01')])).status, 'play');
  const made = await create('  Mila  ', 'lang genoeg', mine, [result(yesterday, 60), result(today, 90)]);
  assert.equal(made.status, 'ok');
  made.id = (await progress(made.token)).id;
  assert.equal((await progress(made.token)).name, 'Mila');
  assert.match(made.token, /^[0-9a-f]{64}$/);
  const row = (await rows(`select * from netto_private.accounts`))[0];
  assert.match(row.password, /^\$2a\$04\$/);
  assert.equal(await one(`select count(*)::integer from netto_private.account_sessions where encode(token_hash, 'hex') = $1`, [made.token]), 0);
  // Alleen vandaag telt voor de ranglijst; gisteren staat wel in de eigen kalender.
  assert.deepEqual(await rows(`select on_time, own_day from netto_private.daily_results where player = $1 order by day`, [mine]),
    [{ on_time:false, own_day:true }, { on_time:true, own_day:true }]);
  assert.equal((await create('MILA', 'iets anders', uuid())).status, 'taken');
  assert.equal((await create('Andere', 'iets anders', mine)).status, 'player');
  // Kwam het antwoord niet aan? Dan is nog eens proberen gewoon inloggen.
  assert.equal((await progress((await create('mila', 'lang genoeg', mine)).token)).id, made.id);
  assert.equal((await progress((await create('mila', 'fout wachtwoord', mine)).token)).status, 'expired');
});

test('Eerst gespeeld zonder account telt ook', async () => {
  const mine = uuid();
  await play(mine, today, 70);
  const made = await create('Jonas', 'lang genoeg', mine, []);
  assert.equal(made.status, 'ok');
  assert.equal((await progress(made.token)).results[0].score, 70);
});

test('Inloggen: zelfde antwoord bij een foute naam en een fout wachtwoord', async () => {
  await fresh();
  assert.deepEqual(await login('Mila', 'fout wachtwoord'), { status:'wrong' });
  assert.deepEqual(await login('Bestaatniet', 'fout wachtwoord'), { status:'wrong' });
  assert.deepEqual(await login('Mila', null), { status:'wrong' });
  assert.deepEqual(await login(null, 'lang genoeg'), { status:'wrong' });
  assert.equal((await login('mILA', 'lang genoeg')).status, 'ok');
});

// Via PostgREST kan iemand een aanroep laten terugdraaien als er 'wrong' in het antwoord staat (?select=…::int&…=eq.wrong).
// Dan telt die poging niet mee. Daarom mag het antwoord niets verraden, ook niet met een ander account erbij.
test('Inloggen verraadt zelf niet of het wachtwoord klopt', async () => {
  await fresh();
  const shape = ({ token, ...rest }) => ({ ...rest, token:/^[0-9a-f]{64}$/.test(token) });
  for (const expected of [null, await one(`select id from netto_private.accounts where name = 'Mila'`)]) {
    for (const password of ['lang genoeg', 'fout wachtwoord']) assert.deepEqual(shape(await knock('Mila', password, uuid(), expected)), { status:'ok', token:true });
  }
  for (const password of ['lang genoeg', 'fout wachtwoord']) assert.deepEqual(await knock('Mila', password, uuid(), uuid()), { status:'other' });
  assert.deepEqual(shape(await knock('Bestaatniet', 'fout wachtwoord')), { status:'ok', token:true });
});

test('Een naam die niemand kan zien, mag niet', async () => {
  for (const name of ['\u3164\u3164', '\uffa0\uffa0', '\u115f\u1160', 'Mi\u3164la', 'Mi\u200bla', 'Mi\u202ela', '<b>x</b>']) {
    assert.equal((await create(name, 'lang genoeg', uuid())).status, 'name', JSON.stringify(name));
  }
});

test('Grove en nagemaakte namen mogen niet, gewone namen uit andere talen wel', async () => {
  const good = name => one('select netto_private.good_name($1)', [name]);
  for (const name of ['\uff46\uff55\uff43\uff4b', 'fu\u0441k', '\u0430dmin', 'f\u00fcck', 'SiegHeil', 'GasTheJews', 'NaziParty', '\u041escar', 'N4zi']) assert.equal(await good(name), null, name);
  for (const name of ['Zo\u00eb', '\u0418\u0432\u0430\u043d', 'Benazir', '\u674e\u5c0f\u9f99', 'Ana-Mar\u00eda', 'Bj\u00f6rn 3']) assert.equal(await good(name), name);
});

// Wie een aanroep laat terugdraaien of zelf het slot van zijn spelernummer vasthoudt, mag aan de wachttijd niets zien.
test('Het slot van een spelernummer komt vóór het wachtwoord, bij goed en fout', async () => {
  await fresh();
  for (const password of ['lang genoeg', 'fout wachtwoord']) {
    await db.exec('begin');
    await knock('Mila', password);
    const locks = await one(`select count(*)::integer from pg_locks where locktype = 'advisory'`);
    await db.exec('rollback');
    assert.equal(locks, 1, password);
  }
});

test('Een berg uitslagen wordt niet uitgerekend', async () => {
  await fresh();
  const many = n => Array.from({ length:n }, () => result(today));
  assert.equal((await create('Grootbestand', 'lang genoeg', uuid(), many(4001))).status, 'play');
  assert.equal((await create('Grootbestand', 'lang genoeg', uuid(), many(4000))).status, 'ok');
});

test('Hooguit 35 nieuwe accounts per kwartier uit één aansluiting', async () => {
  await fresh();
  await from('192.0.2.77');
  for (let i = 0; i < 35; i++) assert.equal((await create('Klas ' + i, 'lang genoeg', uuid())).status, 'ok', String(i));
  assert.equal((await create('Klas 35', 'lang genoeg', uuid())).status, 'busy');
  await from('192.0.2.78');
  assert.equal((await create('Klas 35', 'lang genoeg', uuid())).status, 'ok');
  await db.exec(`delete from netto_private.daily_results where player in (select player from netto_private.accounts where name like 'Klas %' or name = 'Grootbestand');
    delete from netto_private.accounts where name like 'Klas %' or name = 'Grootbestand'`);
});

test('IPv6: een heel netwerk telt als één bij uitslagen en vragen', async () => {
  await db.exec('delete from netto_private.daily_senders');
  const before = await one('select count(*)::integer from netto_private.daily_results');
  for (let i = 0; i < 310; i++) { await from('2001:db8:5:6::' + (i + 1).toString(16)); await play(uuid(), today, 1); }
  assert.equal(await one('select count(*)::integer from netto_private.daily_results') - before, 300);
  await db.exec(`delete from netto_private.daily_results where score = 1; delete from netto_private.daily_senders`);
});

test('Een wachtwoord van 72 bytes werkt, een langere versie niet', async () => {
  const long = 'é'.repeat(36);
  assert.equal((await create('Lang', long, uuid())).status, 'ok');
  assert.equal((await login('Lang', long)).status, 'ok');
  assert.equal((await login('Lang', long + 'x')).status, 'wrong');
});

test('Rem per naam en aansluiting; een ander kan er nog in', async () => {
  await fresh();
  await from('192.0.2.2');
  for (let i = 0; i < 8; i++) assert.equal((await login('Mila', 'gok nummer ' + i)).status, 'wrong');
  assert.equal((await login('Mila', 'gok nummer 9')).status, 'busy');
  for (let i = 0; i < 40; i++) await login('Mila', 'gok nummer 9'); // geremde pogingen tellen niet voor de naam
  assert.equal((await login('Mila', 'lang genoeg')).status, 'busy');
  await from('192.0.2.3');
  assert.equal((await login('Mila', 'lang genoeg')).status, 'ok');
  assert.equal((await rows(`select tries from netto_private.account_tries where kind = 'name'`))[0].tries, 8); // de goede poging is teruggegeven
});

test('Rem per naam over veel aansluitingen, voorbij na een kwartier', async () => {
  await fresh();
  const mine = uuid(), inside = await create('Priya', 'lang genoeg', mine);
  for (let i = 0; i < 40; i++) { await from('198.51.100.' + (i >> 3)); await login('Priya', 'gok nummer ' + i); }
  await from('192.0.2.4');
  assert.equal((await login('Priya', 'lang genoeg')).status, 'busy');
  assert.equal((await progress(inside.token)).status, 'ok'); // wie al binnen is, merkt niets
  await db.exec(`update netto_private.account_tries set slot = slot - interval '15 minutes'`);
  assert.equal((await login('Priya', 'lang genoeg')).status, 'ok');
  assert.equal(await one(`select count(*)::integer from netto_private.account_tries where slot < now() - interval '15 minutes'`), 0);
});

test('Rem per aansluiting en voor iedereen samen', async () => {
  await fresh();
  await from('2001:db8:1:2:aaaa::1');
  await login('Mila', 'gok nummer 1');
  await from('2001:db8:1:ffff:bbbb::9'); // thuis krijg je vaak een heel /48
  await login('Mila', 'gok nummer 2');
  assert.deepEqual((await rows(`select tries from netto_private.account_tries where kind = 'work'`)).map(row => row.tries), [2]);
  await db.exec(`update netto_private.account_tries set tries = 60 where kind = 'work'`);
  assert.equal((await login('Mila', 'lang genoeg')).status, 'busy');
  assert.equal((await create('Nieuweling', 'lang genoeg', uuid())).status, 'busy');
  await fresh();
  await db.exec(`insert into netto_private.account_tries select date_bin('15 minutes', now(), timestamptz '2026-01-01 00:00:00+00'), 'work', n::text, 1000 from generate_series(1, 80) n`);
  assert.equal((await login('Mila', 'lang genoeg')).status, 'ok'); // 80 x hooguit 60 is nog onder het plafond
  await db.exec(`insert into netto_private.account_tries select date_bin('15 minutes', now(), timestamptz '2026-01-01 00:00:00+00'), 'work', n::text, 1000 from generate_series(81, 90) n`);
  assert.equal((await login('Mila', 'lang genoeg')).status, 'busy');
  await fresh();
  await from('geen adres');
  assert.equal((await login('Mila', 'lang genoeg')).status, 'ok');
  await db.exec(`select set_config('request.headers', '', false)`);
  assert.equal((await login('Mila', 'lang genoeg')).status, 'ok');
});

test('Samenvoegen bij inloggen: het account wint, on_time blijft', async () => {
  await fresh();
  const first = uuid(), second = uuid();
  const made = await create('Oscar', 'lang genoeg', first, [result(today, 88)]);
  await play(second, today, 100);
  await play(second, yesterday, 55);
  await db.query(`update netto_private.daily_results set on_time = true, own_day = true where player = $1 and day = $2`, [second, yesterday]);
  const other = await login('Oscar', 'lang genoeg', second);
  assert.equal(other.player, first);
  assert.notEqual(other.token, made.token);
  const all = await progress(other.token, [result(before, 40, false), result(today, 1)]);
  const expected = [[yesterday, 55, true], [today, 88, true]];
  if (before >= '2026-12-27') expected.unshift([before, 40, false]);
  assert.deepEqual(all.results.map(r => [r.day, r.score, r.own]), expected);
  assert.deepEqual(all.results[0].guesses, [44, 24, 20]);
  assert.equal(await one(`select on_time from netto_private.daily_results where player = $1 and day = $2`, [first, yesterday]), true);
  assert.equal(await one(`select count(*)::integer from netto_private.daily_results where player = $1`, [second]), 0);
  // De eigen kalender kan later alsnog horen dat een dag op tijd was. Andersom niet, en de ranglijst verandert niet.
  await progress(other.token, [result(before, 40, true)]);
  if (before >= '2026-12-27') assert.deepEqual(await rows(`select on_time, own_day from netto_private.daily_results where player = $1 and day = $2`, [first, before]), [{ on_time:false, own_day:true }]);
});

test('Uitslagen van een ander account gaan nooit mee', async () => {
  const mila = await one(`select player from netto_private.accounts where name = 'Mila'`);
  const id = await one(`select id from netto_private.accounts where name = 'Mila'`);
  const count = () => one(`select count(*)::integer from netto_private.daily_results where player = $1`, [mila]);
  const had = await count();
  assert.equal((await login('Oscar', 'lang genoeg', mila)).status, 'ok');
  assert.equal(await count(), had);
  // De browser heeft nog voortgang van Mila: dan geen nieuwe sessie voor Oscar.
  const sessions = () => one(`select count(*)::integer from netto_private.account_sessions`);
  const open = await sessions();
  assert.deepEqual(await login('Oscar', 'lang genoeg', mila, id), { status:'other' });
  assert.equal(await sessions(), open);
  assert.equal((await login('Mila', 'lang genoeg', mila, id)).status, 'ok');
});

test('Sessies: schuiven mee, verlopen en uitloggen', async () => {
  await fresh();
  const { token } = await login('Mila', 'lang genoeg');
  const left = () => one(`select round(extract(epoch from expires_at - now()) / 86400)::integer from netto_private.account_sessions where token_hash = extensions.digest($1, 'sha256')`, [token]);
  await db.query(`update netto_private.account_sessions set expires_at = now() + interval '3 days' where token_hash = extensions.digest($1, 'sha256')`, [token]);
  // Zonder slot op het account blijft de sessie ongemoeid: anders wachten twee aanroepen op elkaar (deadlock).
  assert.equal((await account('password', { p_token:token, p_old:'fout wachtwoord', p_new:'nog langer' })).status, 'wrong');
  assert.equal(await left(), 3);
  assert.equal((await progress(token)).status, 'ok');
  assert.equal(await left(), 180);
  await db.query(`update netto_private.account_sessions set expires_at = now() - interval '1 second' where token_hash = extensions.digest($1, 'sha256')`, [token]);
  assert.deepEqual(await progress(token), { status:'expired' });
  assert.equal((await account('rename', { p_token:token, p_name:'Anders' })).status, 'expired');
  assert.equal((await account('password', { p_token:token, p_old:'lang genoeg', p_new:'nog langer' })).status, 'expired');
  assert.equal((await account('delete', { p_token:token, p_password:'lang genoeg' })).status, 'expired');
  const again = await login('Mila', 'lang genoeg');
  assert.equal(await left(), undefined); // verlopen sessies zijn opgeruimd
  assert.equal((await account('logout', { p_token:again.token })).status, 'ok');
  assert.equal((await progress(again.token)).status, 'expired');
  for (const token of [null, '', 'x']) assert.equal((await progress(token)).status, 'expired');
  for (let i = 0; i < 23; i++) await login('Mila', 'lang genoeg');
  assert.equal(await one(`select count(*)::integer from netto_private.account_sessions s join netto_private.accounts a on a.id = s.account where a.name = 'Mila'`), 20);
});

test('Wachtwoord wijzigen: anderen eruit en een nieuw spelernummer', async () => {
  await fresh();
  const here = await login('Mila', 'lang genoeg'), there = await login('Mila', 'lang genoeg');
  const change = (p_old, p_new) => account('password', { p_token:here.token, p_old, p_new });
  assert.equal((await change('fout wachtwoord', 'nieuw wachtwoord')).status, 'wrong');
  assert.equal((await change('lang genoeg', 'kort')).status, 'password');
  const days = (await progress(here.token)).results.length;
  const changed = await change('lang genoeg', 'nieuw wachtwoord');
  assert.equal(changed.status, 'ok');
  assert.notEqual(changed.player, here.player);
  assert.equal((await progress(there.token)).status, 'expired');
  const mine = await progress(here.token);
  assert.equal(mine.player, changed.player);
  assert.equal(mine.results.length, days);
  assert.equal((await login('Mila', 'lang genoeg')).status, 'wrong');
  assert.equal((await login('Mila', 'nieuw wachtwoord')).status, 'ok');
  for (let i = 0; i < 9; i++) await change('fout wachtwoord', 'nieuw wachtwoord');
  assert.equal((await change('nieuw wachtwoord', 'nog een ander')).status, 'busy');
  await fresh();
});

test('Naam wijzigen', async () => {
  const { token } = await login('Mila', 'nieuw wachtwoord');
  const rename = p_name => account('rename', { p_token:token, p_name });
  assert.equal((await rename('oscar')).status, 'taken');
  assert.equal((await rename('N3tto')).status, 'name');
  assert.deepEqual(await rename('MILA'), { status:'ok', name:'MILA' });
  assert.deepEqual(await rename('Mila B.'), { status:'name' });
  assert.deepEqual(await rename('Mila B'), { status:'ok', name:'Mila B' });
  assert.equal((await login('Mila', 'nieuw wachtwoord')).status, 'wrong');
});

test('Ranglijst: alleen accounts, geen spelernummers', async () => {
  const loose = uuid();
  await play(loose, today, 99);
  const me = await one(`select player from netto_private.accounts where name = 'Oscar'`);
  const board = await call('netto_leaderboard', { p_day:today, p_player:me });
  const names = await rows(`select a.name, r.score::integer as score from netto_private.accounts a join netto_private.daily_results r using (player) where r.day = $1 and r.on_time order by r.score desc`, [today]);
  assert.deepEqual(board.today.map(row => row.value), names.map(row => row.score));
  assert.deepEqual(board.today.filter(row => row.you).map(row => row.name), ['Oscar']);
  assert.equal(board.streaks.find(row => row.you).value, 2);
  assert.ok(!/[0-9a-f]{8}-[0-9a-f]{4}/.test(JSON.stringify(board)));
  assert.deepEqual(Object.keys(board.today[0]).sort(), ['name', 'picture', 'place', 'value', 'you']);
  await db.exec(`update netto_private.accounts set hidden = true where name = 'Oscar'`);
  assert.ok(!(await call('netto_leaderboard', { p_day:today, p_player:me })).today.some(row => row.name === 'Oscar'));
});

test('Beeld kiezen: alleen met een sleutel en een geldig nummer', async () => {
  await fresh();
  const mine = await create('Fleur', 'lang genoeg', uuid(), [result(today, 77)]), other = await create('Willem', 'lang genoeg', uuid(), [result(today, 76)]);
  const pick = (p_picture, p_token = mine.token) => account('picture', { p_token, p_picture });
  const shown = async name => {
    const board = await call('netto_leaderboard', { p_day:today, p_player:uuid() });
    return ['today', 'streaks'].map(list => board[list].find(row => row.name === name).picture);
  };
  assert.equal((await progress(mine.token)).picture, null);
  assert.deepEqual(await shown('Fleur'), [null, null]);
  assert.deepEqual(await pick(13), { status:'ok', picture:13 });
  assert.equal((await progress(mine.token)).picture, 13);
  assert.deepEqual(await shown('Fleur'), [13, 13]);
  assert.deepEqual(await shown('Willem'), [null, null]);
  assert.equal((await progress(other.token)).picture, null);
  for (const wrong of [0, -1, 10000, 70000, 2147483647]) assert.deepEqual(await pick(wrong), { status:'picture' });
  for (const token of [null, '', 'x']) assert.deepEqual(await pick(5, token), { status:'expired' });
  assert.deepEqual(await shown('Fleur'), [13, 13]);
  await assert.rejects(db.query(`update netto_private.accounts set picture = 0 where name = 'Fleur'`), /check constraint/);
  // Het beeld blijft bij een andere naam of een nieuw wachtwoord, en een oude sleutel kan het daarna niet meer wijzigen.
  const there = await login('Fleur', 'lang genoeg');
  assert.equal(there.picture, 13);
  assert.equal((await account('password', { p_token:mine.token, p_old:'lang genoeg', p_new:'nieuw wachtwoord' })).status, 'ok');
  assert.deepEqual(await pick(5, there.token), { status:'expired' });
  assert.equal((await account('rename', { p_token:mine.token, p_name:'Fleur B' })).status, 'ok');
  assert.deepEqual(await shown('Fleur B'), [13, 13]);
  // Kiezen is geen inlogpoging: het telt niet mee voor de rem.
  const tries = () => one(`select coalesce(sum(tries), 0)::integer from netto_private.account_tries`), had = await tries();
  assert.deepEqual(await pick(null), { status:'ok', picture:null });
  assert.equal(await tries(), had);
  assert.deepEqual(await shown('Fleur B'), [null, null]);
  await pick(42);
});

test('Verwijderen: wachtwoord nodig, daarna is alles weg', async () => {
  await fresh();
  const { token, player, id } = await login('Mila B', 'nieuw wachtwoord');
  assert.equal((await account('delete', { p_token:token, p_password:'fout wachtwoord' })).status, 'wrong');
  assert.equal((await account('delete', { p_token:token, p_password:null })).status, 'wrong');
  assert.equal((await account('delete', { p_token:token, p_password:'nieuw wachtwoord' })).status, 'ok');
  assert.equal(await one(`select count(*)::integer from netto_private.daily_results where player = $1`, [player]), 0);
  assert.equal(await one(`select count(*)::integer from netto_private.account_sessions where account = $1`, [id]), 0);
  assert.equal((await progress(token)).status, 'expired');
  assert.equal((await create('Mila B', 'weer een ander', uuid())).status, 'ok');
});

test('Vraag insturen zonder account', async () => {
  await from('192.0.2.20');
  const send = (p_question, p_answer = null, p_source = '') => call('netto_submit_question', { p_question, p_answer, p_source });
  assert.equal(await send('kort'), 'invalid');
  assert.equal(await send('How many testing ducks are there?', 1.5), 'invalid');
  assert.equal(await send('How many  testing ducks are there?', 12, 'https://example.org'), await one('select id::text from public.question_submissions'));
  assert.deepEqual(await rows('select type, q1, a1::text, note, status, email, user_id from public.question_submissions'),
    [{ type:'vraag', q1:'How many testing ducks are there?', a1:'12', note:'https://example.org', status:'nieuw', email:null, user_id:null }]);
  for (let i = 0; i < 9; i++) assert.match(await send('How many testing ducks are there now?'), /^[0-9a-f-]{36}$/);
  assert.equal(await send('How many testing ducks are there now?'), 'busy');
  await from('192.0.2.21');
  await db.exec(`insert into netto_private.daily_senders select date_trunc('hour', now()) - interval '2 hours', 'oud', 1`);
  for (let i = 0; i < 90; i++) { await from('203.0.113.' + (i >> 3)); assert.match(await send('How many testing ducks are there now?'), /^[0-9a-f-]{36}$/, String(i)); }
  await from('203.0.113.99');
  assert.equal(await send('How many testing ducks are there now?'), 'busy'); // 100 per uur voor iedereen samen
  assert.equal(await one(`select count(*)::integer from netto_private.daily_senders where sender = 'oud'`), 0);
  // Rechtstreeks in de tabel blijft dicht.
  await db.exec('set role anon');
  await assert.rejects(db.exec(`insert into public.question_submissions (q1) values ('How many ducks?')`), /permission denied/);
  await db.exec('reset role');
  await assert.rejects(db.exec(`insert into public.question_submissions (q1) values ('How many ducks?')`), /Login required/);
});

test('Beheer: tabellen van Classic dicht, tweede stap verplicht zodra die aanstaat', async () => {
  const admin = uuid();
  await db.query('insert into public.admin_users values ($1)', [admin]);
  await db.query(`select set_config('test.uid', $1, false)`, [admin]);
  const isAdmin = async () => {
    await db.exec('set role authenticated');
    try { return await one('select public.is_admin()'); } finally { await db.exec('reset role'); }
  };
  assert.equal(await isAdmin(), true);
  await db.query(`insert into auth.mfa_factors (user_id, status) values ($1, 'verified')`, [admin]);
  assert.equal(await isAdmin(), false);
  await db.exec(`select set_config('test.jwt', '{"aal":"aal2"}', false)`);
  assert.equal(await isAdmin(), true);
  await db.exec(`select set_config('test.uid', '', false), set_config('test.jwt', '', false)`);
  assert.equal(await isAdmin(), false);
  for (const table of ['question_submissions', 'profiles', 'user_plays', 'library_plays', 'archive_plays', 'user_notifications', 'scores', 'library_puzzles']) {
    for (const role of ['anon', 'authenticated']) assert.equal(await one(`select has_table_privilege($1, $2, 'select,insert,update,delete')`, [role, 'public.' + table]), false, table);
  }
  assert.equal(await one(`select has_table_privilege('authenticated', 'public.admin_users', 'select')`), true);
  await assert.rejects(call('leaderboard_dag', {}), /permission denied/);
});

test('De oude bezoekersmeting is dicht, en het plafond per dag staat er nog', async () => {
  await assert.rejects(call('netto_track', { p_event:'visit', p_visitor_id:uuid() }), /permission denied/);
  const visit = () => db.query(`select public.netto_track('visit', gen_random_uuid())`);
  const count = () => one('select count(*)::integer from netto_private.usage_events');
  await visit();
  assert.equal(await count(), 1);
  // Zonder de trigger vullen: die telt bij elke rij opnieuw.
  await db.exec(`alter table netto_private.usage_events disable trigger usage_cap;
    insert into netto_private.usage_events (event_name, mode, language, device_class, referrer_host, visitor_id, first_visit, kind)
    select 'share', '', 'en', 'mobile', '', gen_random_uuid(), false, '' from generate_series(1, 19999);
    alter table netto_private.usage_events enable trigger usage_cap`);
  await visit();
  assert.equal(await count(), 20000);
});

async function asAdmin(run) {
  const admin = uuid();
  await db.query('insert into public.admin_users values ($1)', [admin]);
  await db.query(`select set_config('test.uid', $1, false)`, [admin]);
  await db.exec('set role authenticated');
  try { return await run((name, ...values) => one(`select public.${name}(${values.map((_, i) => '$' + (i + 1)).join(', ')})`, values)); }
  finally { await db.exec(`reset role; select set_config('test.uid', '', false)`); }
}

test('Tellen: alleen dagtotalen, en onzin komt er niet in', async () => {
  const count = (p_event, p_mode = '', p_referrer = '') => call('netto_count', { p_event, p_mode, p_device:'mobile', p_referrer });
  await count('visit', '', 'news.example');
  await count('visit', '', 'news.example');
  await count('visit', '', '<script>');
  await count('daily_finish', 'daily', 'news.example');
  await count('share', 'daily');
  for (const [event, mode] of [['visit', 'daily'], ['daily_start', ''], ['daily_start', null], ['race_start', ''], [null, '']]) await assert.rejects(count(event, mode), /Invalid count/);
  assert.deepEqual(await rows('select event, mode, referrer, total from netto_private.usage_counts order by 1, 2, 3'), [
    { event:'daily_finish', mode:'daily', referrer:'', total:1 }, { event:'share', mode:'daily', referrer:'', total:1 },
    { event:'visit', mode:'', referrer:'', total:1 }, { event:'visit', mode:'', referrer:'news.example', total:2 }]);
  // Duizenden verzonnen sites vullen de tabel niet.
  await db.exec(`insert into netto_private.usage_counts select (now() at time zone 'Europe/London')::date, 'visit', '', 'mobile', 'x' || i, 1 from generate_series(1, 500) i`);
  await count('visit', '', 'nieuw.example');
  await count('visit', '', 'news.example');
  assert.equal(await one(`select count(*)::integer from netto_private.usage_counts where referrer = 'nieuw.example'`), 0);
  assert.equal(await one(`select total from netto_private.usage_counts where referrer = 'news.example'`), 3);
  await assert.rejects(call('netto_admin_counts', {}), /permission denied/);
  const data = await asAdmin(run => run('netto_admin_counts'));
  assert.equal(data.days.length, 30);
  assert.equal(data.days[0].finished, 1);
  assert.equal(data.days[0].visits, 505);
  assert.equal(data.referrers.length, 20);
  await db.exec(`delete from netto_private.usage_counts where referrer like 'x%'`);
});

test('Berichten: alleen de beheerder plaatst ze, en je hoort alleen over je eigen vragen', async () => {
  const news = (p_questions = []) => call('netto_news', { p_questions });
  assert.deepEqual(await news(), { message:null, questions:{} });
  assert.deepEqual(await news(null), { message:null, questions:{} });
  for (const [name, args] of [['netto_admin_messages', {}], ['netto_admin_message_remove', { p_id:1 }], ['netto_admin_message_add', { p_text:'x', p_from:today, p_until:today }]]) await assert.rejects(call(name, args), /permission denied/);
  // Ingelogd bij Supabase, maar geen beheerder.
  await db.exec('set role authenticated');
  await assert.rejects(db.query(`select public.netto_admin_message_add('x', current_date, current_date)`), /Admin only/);
  await assert.rejects(db.query('select public.netto_admin_messages()'), /Admin only/);
  await assert.rejects(db.query('select public.netto_admin_counts()'), /Admin only/);
  await db.exec('reset role');
  const london = await one(`select (now() at time zone 'Europe/London')::date::text`);
  await asAdmin(async run => {
    await run('netto_admin_message_add', '  Thanks for   <b>playing</b>! ', london, london);
    await run('netto_admin_message_add', 'Later', await day(5), await day(6));
    await assert.rejects(run('netto_admin_message_add', ' ', london, london), /check/);
    await assert.rejects(run('netto_admin_message_add', 'Achterstevoren', await day(5), london), /check/);
  });
  const { message } = await news();
  assert.equal(message.text, 'Thanks for <b>playing</b>!');
  const [a, b, c, d] = (await rows('select id from public.question_submissions limit 4')).map(row => row.id);
  assert.deepEqual((await news([a, b, c, d])).questions, {});
  await db.query(`insert into netto_private.vraag_inbox (inzending_id, status) values ($1, 'verwerkt'), ($2, 'weg'), ($3, 'bespreken')`, [a, b, c]);
  await db.query(`update public.question_submissions set status = 'geaccepteerd' where id = $1`, [d]);
  const lost = uuid();
  assert.deepEqual((await news([a, b, c, d, lost, null])).questions, { [a]:'yes', [b]:'no', [d]:'yes', [lost]:'no' });
  await asAdmin(async run => {
    assert.equal((await run('netto_admin_messages')).messages.length, 2);
    await run('netto_admin_message_remove', message.id);
  });
  assert.equal((await news()).message, null);
});

test('Alles nog een keer draaien wist niets', async () => {
  const count = () => rows(`select (select count(*) from netto_private.accounts)::integer a, (select count(*) from netto_private.account_sessions)::integer s,
    (select count(*) from netto_private.daily_results)::integer r, (select count(*) from public.question_submissions)::integer q, (select count(*) from netto_private.usage_events)::integer u`);
  const pictures = () => rows('select name, picture from netto_private.accounts where picture is not null');
  const checks = () => one(`select count(*)::integer from pg_constraint where conrelid = 'netto_private.accounts'::regclass and contype = 'c'`);
  const had = await count(), open = allowed;
  await runAll();
  assert.deepEqual(await count(), had);
  assert.deepEqual(await pictures(), [{ name:'Fleur B', picture:42 }]);
  assert.equal(await checks(), 1);
  // Een tabel van vóór de beelden krijgt de kolom er alsnog bij.
  await db.exec('alter table netto_private.accounts drop column picture');
  await db.exec(sql('accounts'));
  assert.deepEqual(await count(), had);
  assert.equal(await checks(), 1);
  assert.deepEqual(await pictures(), []);
  assert.deepEqual(allowed, open);
  assert.equal((await login('Jonas', 'lang genoeg')).status, 'ok');
  // Ook als accounts.sql na beveilig.sql nog eens los wordt gedraaid.
  await db.exec(sql('accounts'));
  assert.equal((await login('Jonas', 'lang genoeg')).status, 'ok');
});

test('Rekentijd bij een bestaande en een onbekende naam', async () => {
  light = false;
  await db.exec(sql('accounts'));
  await fresh();
  assert.equal((await create('Zwaar', 'lang genoeg', uuid())).status, 'ok');
  assert.match(await one(`select password from netto_private.accounts where name = 'Zwaar'`), /^\$2a\$10\$/);
  // Om en om, anders telt een druk moment op de computer maar voor één van de twee mee.
  const times = { Zwaar:[], Bestaatniet:[] };
  for (let i = 0; i < 5; i++) for (const name of Object.keys(times)) {
    await fresh();
    const start = performance.now();
    await login(name, 'fout wachtwoord');
    times[name].push(performance.now() - start);
  }
  const [known, unknown] = Object.values(times).map(list => Math.min(...list));
  console.log(`  bestaande naam ${known.toFixed(0)} ms, onbekende naam ${unknown.toFixed(0)} ms (snelste van 5)`);
  assert.ok(Math.max(known, unknown) / Math.min(known, unknown) < 1.5);
});

let failed = 0;
for (const [name, run] of tests) {
  try { await run(); console.log(`ok   ${name} (${seconds()})`); }
  catch (error) { failed++; console.log('FOUT ' + name + '\n' + error.stack); await db.exec('rollback').catch(() => {}); await db.exec('reset role'); }
}
console.log(`${tests.length - failed} van ${tests.length} goed, ${(await one('select version()')).split(' ').slice(0, 2).join(' ')}`);
await db.close();
process.exit(failed ? 1 : 0);
