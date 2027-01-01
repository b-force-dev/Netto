-- Spelersaccounts en de ranglijst (site/session.js, site/account.js, site/board.js).
-- Draaien in de SQL Editor van Supabase, NA daily_compare.sql. Nog een keer draaien kan geen kwaad en wist niets.
-- Een account is een naam en een wachtwoord, zonder e-mail. Het staat los van Supabase Auth: daar zit de admin in.
-- Een speler van de ranglijst halen: update netto_private.accounts set hidden = true where lower(name) = lower('…');
-- Een golf nepaccounts verbergen (eerst met select bekijken): update netto_private.accounts set hidden = true where created_at between '…' and '…';
--
-- Iedere functie antwoordt met een status en geeft bij een fout wachtwoord of te veel pogingen GEEN databasefout:
-- een fout draait de hele aanroep terug, en dan telt de poging niet mee.
begin;

create table if not exists netto_private.accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  password text not null, -- bcrypt
  -- Onder dit nummer staan de uitslagen in daily_results. Wie het kent, kan uitslagen insturen: nooit aan anderen geven.
  player uuid not null unique,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  -- Het gekozen beeld: het nummer van een puzzel, of niets. De site toont het alleen als die puzzel al een Daily was.
  picture smallint check (picture between 1 and 9999)
);
-- Stond de tabel er al zonder beeld, dan komt de kolom er hier bij.
alter table netto_private.accounts add column if not exists picture smallint check (picture between 1 and 9999);
create unique index if not exists accounts_name on netto_private.accounts (lower(name));

-- Een ingelogde browser. De sleutel zelf staat alleen in die browser; hier staat de sha256 ervan.
create table if not exists netto_private.account_sessions (
  token_hash bytea primary key,
  account uuid not null references netto_private.accounts(id) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists account_sessions_account on netto_private.account_sessions (account, expires_at desc);
create index if not exists account_sessions_expires on netto_private.account_sessions (expires_at);

-- Pogingen per kwartier. Internetadres en naam staan er als code in en gaan weg bij de eerste poging in een later kwartier.
create table if not exists netto_private.account_tries (
  slot timestamptz not null,
  kind text not null,
  who text not null,
  tries integer not null,
  part integer not null default 0,
  primary key (slot, kind, who, part)
);

alter table netto_private.accounts enable row level security;
alter table netto_private.account_sessions enable row level security;
alter table netto_private.account_tries enable row level security;
revoke all on netto_private.accounts, netto_private.account_sessions, netto_private.account_tries from public, anon, authenticated;

-- ---------- Hulpfuncties, niet bereikbaar voor de browser ----------

create or replace function netto_private.tidy_name(p_name text)
returns text language sql stable set search_path = '' as $$
  select normalize(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), NFKC);
$$;

-- De nette naam, of null als die niet mag.
create or replace function netto_private.good_name(p_name text)
returns text language plpgsql stable set search_path = '' as $$
declare
  clean text := netto_private.tidy_name(p_name);
  plain text := regexp_replace(translate(normalize(lower(clean), NFD), '013457', 'oieast'), '[^[:alpha:]]', '', 'g');
begin
  if clean !~ '^[[:alnum:]][[:alnum:] _.-]{0,14}[[:alnum:]]$'
    -- Letters die niemand ziet, zoals de lege Koreaanse.
    or clean ~ '[\u115F\u1160\u17B4\u17B5\u3164\uFFA0]'
    or (clean ~ '[A-Za-z]' and clean ~ '[\u0370-\u03FF\u0400-\u052F]')
    or plain ~ '(^nazi|siegheil|gasthe|mongool|^pedo|fuck|(^|bull|holy|eat)shit|cunt|bitch|nazis?$|hitler|nigg|fagg|rapist|^rape|porn|penis|vagina|whore|slut|pussy|retard|tranny|asshole|^cock|^kkk|kanker|^hoer|neuk|kutwijf)'
    or plain in ('admin', 'netto', 'moderator', 'bforce', 'nettoteam', 'nettoadmin') then
    return null;
  end if;
  return clean;
end $$;

-- bcrypt kijkt niet verder dan 72 bytes.
create or replace function netto_private.good_password(p_password text, p_name text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(octet_length(p_password) between 8 and 72 and lower(p_password) <> lower(p_name), false);
$$;

-- Eén poging erbij. Waar zolang het maximum niet voorbij is.
create or replace function netto_private.count_try(p_kind text, p_who text, p_max integer)
returns boolean language plpgsql set search_path = '' as $$
declare
  this_slot timestamptz := date_bin('15 minutes', now(), timestamptz '2026-01-01 00:00:00+00');
  so_far integer;
begin
  insert into netto_private.account_tries as t (slot, kind, who, tries, part)
    values (this_slot, p_kind, md5(this_slot::text || p_who), 1, pg_backend_pid())
    on conflict (slot, kind, who, part) do update set tries = t.tries + 1;
  select sum(t.tries) into so_far from netto_private.account_tries t
    where t.slot = this_slot and t.kind = p_kind and t.who = md5(this_slot::text || p_who);
  return so_far <= p_max;
end $$;

-- De rem, VOOR het zware rekenwerk van bcrypt. Volgorde is belangrijk: wie zelf al geremd is, telt niet meer mee
-- voor de naam. Zo kan één aansluiting een ander niet buitensluiten. Wie al is ingelogd, merkt nooit iets van deze rem.
create or replace function netto_private.may_try(p_name text)
returns boolean language plpgsql set search_path = '' as $$
declare
  address text := netto_private.visitor();
  this_slot timestamptz := date_bin('15 minutes', now(), timestamptz '2026-01-01 00:00:00+00');
begin
  delete from netto_private.account_tries t using (
    select o.slot, o.kind, o.who, o.part from netto_private.account_tries o
    where o.slot < this_slot order by o.slot limit 500 for update skip locked) old
    where t.slot = old.slot and t.kind = old.kind and t.who = old.who and t.part = old.part;
  -- Eén aansluiting: genoeg voor een klas die tegelijk begint.
  if not netto_private.count_try('work', address, 60) then return false; end if;
  -- Iedereen samen. Eén aansluiting telt hierin voor hooguit 60.
  if (select sum(least(n, 60)) from (select sum(tries) as n from netto_private.account_tries where slot = this_slot and kind = 'work' group by who) w) > 5000 then
    return false;
  end if;
  if p_name is null then return true; end if;
  if not netto_private.count_try('pair', address || ' ' || p_name, 8) then return false; end if;
  return netto_private.count_try('name', p_name, 40);
end $$;

-- Een goed wachtwoord telt niet als misser.
create or replace function netto_private.was_right(p_name text)
returns void language sql set search_path = '' as $$
  update netto_private.account_tries t set tries = t.tries - 1
  from (select date_bin('15 minutes', now(), timestamptz '2026-01-01 00:00:00+00') as slot) s
  where t.slot = s.slot and t.part = pg_backend_pid() and t.tries > 0
    and (t.kind, t.who) in (('pair', md5(s.slot::text || netto_private.visitor() || ' ' || p_name)), ('name', md5(s.slot::text || p_name)));
$$;

create or replace function netto_private.new_session(p_account uuid)
returns text language plpgsql set search_path = '' as $$
declare token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  insert into netto_private.account_sessions (token_hash, account, expires_at)
    values (extensions.digest(token, 'sha256'), p_account, now() + interval '180 days');
  -- Hooguit 20 browsers per account; de langst niet gebruikte valt af.
  delete from netto_private.account_sessions where token_hash in (
    select s.token_hash from netto_private.account_sessions s where s.account = p_account order by s.expires_at desc, s.token_hash offset 20);
  delete from netto_private.account_sessions where expires_at < now();
  return token;
end $$;

-- Het account bij een sleutel, of een lege rij. Met p_lock blijft het account tot het einde van de aanroep gelijk.
create or replace function netto_private.account_of(p_token text, p_lock boolean)
returns netto_private.accounts language plpgsql set search_path = '' as $$
declare
  hash bytea := extensions.digest(coalesce(p_token, ''), 'sha256');
  found_account netto_private.accounts;
begin
  if p_lock then
    select a.* into found_account from netto_private.accounts a
      where a.id = (select s.account from netto_private.account_sessions s where s.token_hash = hash) for no key update;
  else
    select a.* into found_account from netto_private.accounts a
      where a.id = (select s.account from netto_private.account_sessions s where s.token_hash = hash);
  end if;
  -- Pas hier, na het wachten op een eventuele wachtwoordwijziging: bestaat deze sessie nog?
  if not exists (select 1 from netto_private.account_sessions s where s.token_hash = hash and s.expires_at > now()) then
    return null;
  end if;
  -- Alleen met het account op slot, anders wachten twee aanroepen van dezelfde speler op elkaar (deadlock).
  if p_lock then
    update netto_private.account_sessions s set expires_at = now() + interval '180 days'
      where s.token_hash = hash and s.expires_at < now() + interval '179 days';
  end if;
  return found_account;
end $$;

-- Uitslagen uit een browser: [{ day, puzzle, g1, g2, g3, score, own }]. Wat niet klopt, valt weg.
create or replace function netto_private.good_results(p_results jsonb, p_offset integer)
returns table (day date, puzzle smallint, g1 integer, g2 integer, g3 integer, score smallint, on_time boolean, own_day boolean)
language sql stable set search_path = '' as $$
  select distinct on (r.day) r.day, r.puzzle::smallint, r.g1, r.g2, r.g3, r.score::smallint,
    -- Net als bij netto_daily_compare: alleen wat vandaag binnenkomt, telt voor de ranglijst.
    r.day = today.here, r.day = today.here or coalesce(r.own, false)
  from jsonb_to_recordset(case when jsonb_typeof(p_results) <> 'array' then '[]' when jsonb_array_length(p_results) > 4000 then '[]' else p_results end)
      as r(day date, puzzle integer, g1 integer, g2 integer, g3 integer, score integer, own boolean),
    (select (now() at time zone 'utc' + make_interval(mins => greatest(-720, least(840, coalesce(p_offset, 0)))))::date as here) today
  where r.day between date '2026-12-27' and (now() at time zone 'utc')::date + 1
    and r.puzzle between 1 and 9999 and r.score between 0 and 100
    and r.g1 between 1 and 999999999 and r.g2 between 1 and 999999999 and r.g3 between 1 and 999999999
  order by r.day;
$$;

-- Alleen dagen die er nog niet zijn; de eerste uitslag wint.
create or replace function netto_private.save_results(p_player uuid, p_results jsonb, p_offset integer)
returns void language sql set search_path = '' as $$
  insert into netto_private.daily_results as d (day, player, puzzle, g1, g2, g3, score, on_time, own_day)
    select r.day, p_player, r.puzzle, r.g1, r.g2, r.g3, r.score, r.on_time, r.own_day
    from netto_private.good_results(p_results, p_offset) r
    -- Zelfde rem voor iedereen samen als in netto_daily_compare.
    where (select count(*) from (select from netto_private.daily_results where created_at > now() - interval '1 hour' limit 20000) recent) < 20000
    on conflict (day, player) do update set own_day = true where excluded.own_day and not d.own_day;
$$;

-- ---------- Functies voor de browser ----------

-- ok, wrong (kan nooit kloppen), busy, of other: dit is een ander account dan dat waarvan de voortgang nog in deze browser staat (p_account).
-- LET OP: 'ok' zegt niet dat het wachtwoord klopt. Er komt altijd een sleutel terug, en pas netto_account_progress laat zien of die werkt.
-- Anders kan iemand PostgREST de aanroep laten terugdraaien zodra er 'wrong' in het antwoord staat, en dan telt een misser niet mee.
create or replace function public.netto_account_login(p_name text, p_password text, p_player uuid, p_account uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  asked text := lower(netto_private.tidy_name(p_name));
  who netto_private.accounts;
  useless jsonb := jsonb_build_object('status', 'ok', 'token', encode(extensions.gen_random_bytes(32), 'hex'));
begin
  if p_player is null or length(asked) not between 1 and 64 or coalesce(octet_length(p_password), 0) not between 8 and 72 then
    return jsonb_build_object('status', 'wrong');
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_player::text, 11));
  if not netto_private.may_try(asked) then return jsonb_build_object('status', 'busy'); end if;
  select a.* into who from netto_private.accounts a where lower(a.name) = asked;
  if p_account <> who.id then return jsonb_build_object('status', 'other'); end if;
  -- Bestaat de naam niet, dan rekenen we even lang aan een wachtwoord dat nergens bij hoort.
  if (extensions.crypt(p_password, coalesce(who.password, '$2a$10$NettoNettoNettoNettoNeOJ8v1n1cQx3rYt5mH7dK9sWbZfGqLuA')) = who.password) is not true then
    return useless;
  end if;
  perform netto_private.was_right(asked);
  -- Het wachtwoord mag intussen niet gewijzigd zijn.
  select a.* into who from netto_private.accounts a where a.id = who.id and a.password = who.password for share;
  if who.id is null then return useless; end if;
  -- Wat deze browser zonder account speelde gaat mee, behalve op dagen die het account al heeft.
  -- Hoort het spelernummer bij een ander account, dan blijft alles daar staan.
  if not exists (select 1 from netto_private.accounts a where a.player = p_player) then
    insert into netto_private.daily_results (day, player, puzzle, g1, g2, g3, score, on_time, created_at, own_day)
      select r.day, who.player, r.puzzle, r.g1, r.g2, r.g3, r.score, r.on_time, r.created_at, r.own_day
      from netto_private.daily_results r where r.player = p_player
      on conflict (day, player) do nothing;
    delete from netto_private.daily_results where player = p_player;
  end if;
  return jsonb_build_object('status', 'ok', 'token', netto_private.new_session(who.id));
end $$;

-- ok, name, password, play (nog geen Daily gespeeld), taken, player (deze browser hoort al bij een account) of busy.
create or replace function public.netto_account_create(p_name text, p_password text, p_player uuid, p_results jsonb default '[]', p_offset integer default 0)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  clean text := netto_private.good_name(p_name);
  owner text;
  hashed text;
  made uuid;
begin
  if clean is null then return jsonb_build_object('status', 'name'); end if;
  if p_player is null or not netto_private.good_password(p_password, clean) then return jsonb_build_object('status', 'password'); end if;
  select a.name into owner from netto_private.accounts a where a.player = p_player;
  if owner is not null then
    -- Het eerste antwoord kwam niet aan en de speler probeert het nog eens: dan is dit inloggen.
    if lower(owner) = lower(clean) then return public.netto_account_login(p_name, p_password, p_player); end if;
    return jsonb_build_object('status', 'player');
  end if;
  -- Alleen wie een Daily heeft gespeeld, kan een account maken.
  if not exists (select 1 from netto_private.good_results(p_results, p_offset))
    and not exists (select 1 from netto_private.daily_results where player = p_player) then
    return jsonb_build_object('status', 'play');
  end if;
  if exists (select 1 from netto_private.accounts a where lower(a.name) = lower(clean)) then return jsonb_build_object('status', 'taken'); end if;
  perform pg_advisory_xact_lock(hashtextextended(p_player::text, 11));
  -- Per aansluiting hooguit 35 nieuwe accounts per kwartier: genoeg voor een klas. De top 50 kan zo in twee kwartieren vol raken; zie bovenaan.
  if not netto_private.count_try('new', netto_private.visitor(), 35) then return jsonb_build_object('status', 'busy'); end if;
  if not netto_private.may_try(null) then return jsonb_build_object('status', 'busy'); end if;
  hashed := extensions.crypt(p_password, extensions.gen_salt('bf', 10));
  -- Twee tegelijk met dezelfde naam of uit dezelfde browser: één wint.
  insert into netto_private.accounts (name, password, player) values (clean, hashed, p_player)
    on conflict do nothing returning id into made;
  if made is null then
    return jsonb_build_object('status', case when exists (select 1 from netto_private.accounts a where a.player = p_player) then 'player' else 'taken' end);
  end if;
  perform netto_private.save_results(p_player, p_results, p_offset);
  return jsonb_build_object('status', 'ok', 'token', netto_private.new_session(made));
end $$;

-- Alle uitslagen van dit account, nadat de meegestuurde ontbrekende dagen zijn bewaard.
create or replace function public.netto_account_progress(p_token text, p_results jsonb default '[]', p_offset integer default 0)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare who netto_private.accounts;
begin
  who := netto_private.account_of(p_token, true);
  if who.id is null then return jsonb_build_object('status', 'expired'); end if;
  perform netto_private.save_results(who.player, p_results, p_offset);
  return jsonb_build_object('status', 'ok', 'id', who.id, 'name', who.name, 'picture', who.picture, 'player', who.player, 'results', (
    select coalesce(jsonb_agg(jsonb_build_object('day', r.day, 'puzzle', r.puzzle, 'guesses', jsonb_build_array(r.g1, r.g2, r.g3),
      'score', r.score, 'own', r.own_day) order by r.day), '[]')
    from netto_private.daily_results r where r.player = who.player));
end $$;

create or replace function public.netto_account_logout(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  delete from netto_private.account_sessions where token_hash = extensions.digest(coalesce(p_token, ''), 'sha256');
  return jsonb_build_object('status', 'ok');
end $$;

-- ok, name, taken of expired.
create or replace function public.netto_account_rename(p_token text, p_name text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  clean text := netto_private.good_name(p_name);
  who netto_private.accounts;
begin
  who := netto_private.account_of(p_token, true);
  if who.id is null then return jsonb_build_object('status', 'expired'); end if;
  if clean is null then return jsonb_build_object('status', 'name'); end if;
  begin
    update netto_private.accounts set name = clean where id = who.id;
  exception when unique_violation then return jsonb_build_object('status', 'taken');
  end;
  return jsonb_build_object('status', 'ok', 'name', clean);
end $$;

-- ok, picture (geen geldig nummer) of expired. Zonder nummer verdwijnt het beeld.
-- Of de speler die puzzel echt heeft gespeeld, weet de server niet zeker. De site laat een onbekend of toekomstig nummer weg.
create or replace function public.netto_account_picture(p_token text, p_picture integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare who netto_private.accounts;
begin
  who := netto_private.account_of(p_token, true);
  if who.id is null then return jsonb_build_object('status', 'expired'); end if;
  if p_picture not between 1 and 9999 then return jsonb_build_object('status', 'picture'); end if;
  update netto_private.accounts set picture = p_picture where id = who.id;
  return jsonb_build_object('status', 'ok', 'picture', p_picture);
end $$;

-- ok, wrong (oude wachtwoord), password (nieuwe mag niet), busy of expired.
-- Andere browsers zijn hierna uitgelogd en kennen ook het nieuwe spelernummer niet.
create or replace function public.netto_account_password(p_token text, p_old text, p_new text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  who netto_private.accounts := netto_private.account_of(p_token, false);
  checked text;
  hashed text;
  fresh uuid := gen_random_uuid();
begin
  if who.id is null then return jsonb_build_object('status', 'expired'); end if;
  if not netto_private.good_password(p_new, who.name) then return jsonb_build_object('status', 'password'); end if;
  if coalesce(octet_length(p_old), 0) not between 8 and 72 then return jsonb_build_object('status', 'wrong'); end if;
  if not netto_private.may_try(lower(who.name)) then return jsonb_build_object('status', 'busy'); end if;
  if extensions.crypt(p_old, who.password) is distinct from who.password then return jsonb_build_object('status', 'wrong'); end if;
  perform netto_private.was_right(lower(who.name));
  checked := who.password;
  hashed := extensions.crypt(p_new, extensions.gen_salt('bf', 10));
  -- Pas hier op slot: zie de volgorde in netto_account_login.
  who := netto_private.account_of(p_token, true);
  if who.id is null then return jsonb_build_object('status', 'expired'); end if;
  if who.password <> checked then return jsonb_build_object('status', 'wrong'); end if;
  update netto_private.accounts set password = hashed, player = fresh where id = who.id;
  update netto_private.daily_results set player = fresh where player = who.player;
  delete from netto_private.account_sessions where account = who.id and token_hash <> extensions.digest(p_token, 'sha256');
  return jsonb_build_object('status', 'ok', 'player', fresh);
end $$;

-- ok, wrong, busy of expired. Account, sessies en alle uitslagen zijn daarna weg.
create or replace function public.netto_account_delete(p_token text, p_password text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  who netto_private.accounts := netto_private.account_of(p_token, false);
  checked text;
begin
  if who.id is null then return jsonb_build_object('status', 'expired'); end if;
  if coalesce(octet_length(p_password), 0) not between 8 and 72 then return jsonb_build_object('status', 'wrong'); end if;
  if not netto_private.may_try(lower(who.name)) then return jsonb_build_object('status', 'busy'); end if;
  if extensions.crypt(p_password, who.password) is distinct from who.password then return jsonb_build_object('status', 'wrong'); end if;
  perform netto_private.was_right(lower(who.name));
  checked := who.password;
  who := netto_private.account_of(p_token, true);
  if who.id is null then return jsonb_build_object('status', 'expired'); end if;
  if who.password <> checked then return jsonb_build_object('status', 'wrong'); end if;
  delete from netto_private.daily_results where player = who.player;
  delete from netto_private.accounts where id = who.id;
  return jsonb_build_object('status', 'ok');
end $$;

-- De ranglijst: alleen accounts. 'you' is de speler die het vraagt; een spelernummer staat er nooit in.
create or replace function public.netto_leaderboard(p_day date, p_player uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  with played as (
    select r.day, r.player, r.score, r.created_at, a.name, a.picture
    from netto_private.daily_results r join netto_private.accounts a using (player)
    where not a.hidden and r.on_time and r.day between p_day - 400 and p_day
  ), today as (
    select rank() over (order by score desc) as place, row_number() over (order by score desc, created_at, player) as line,
      name, picture, score::integer as value, player = p_player as you
    from played where day = p_day
  ), runs as (
    -- Dagen op rij krijgen dezelfde start: de datum min het volgnummer.
    select player, name, picture, count(*)::integer as value, max(day) as last
    from (select player, name, picture, day, day - (row_number() over (partition by player order by day))::integer as start from played) d
    group by player, name, picture, start
  ), streaks as (
    select rank() over (order by value desc) as place, row_number() over (order by value desc, name) as line,
      name, picture, value, player = p_player as you
    from runs where last >= p_day - 1
  )
  select jsonb_build_object(
    'today', (select coalesce(jsonb_agg(jsonb_build_object('place', place, 'name', name, 'picture', picture, 'value', value, 'you', you) order by line), '[]')
      from today where line <= 50 or you),
    'streaks', (select coalesce(jsonb_agg(jsonb_build_object('place', place, 'name', name, 'picture', picture, 'value', value, 'you', you) order by line), '[]')
      from streaks where line <= 50 or you));
$$;

-- ---------- Rechten ----------
-- Alles eerst dicht, dan alleen de functies voor de browser open. Dit werkt vóór en na beveilig.sql.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'netto_private'::regnamespace and p.proname in (
    'tidy_name', 'good_name', 'good_password', 'count_try', 'visitor', 'may_try', 'was_right', 'new_session', 'account_of', 'good_results', 'save_results')
  loop execute format('revoke all on function %s from public, anon, authenticated', f); end loop;
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
    'netto_account_login', 'netto_account_create', 'netto_account_progress', 'netto_account_logout', 'netto_account_rename',
    'netto_account_picture', 'netto_account_password', 'netto_account_delete', 'netto_leaderboard')
  loop
    execute format('revoke all on function %s from public', f);
    execute format('grant execute on function %s to anon, authenticated', f);
  end loop;
end $$;
commit;
