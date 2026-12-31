-- Andere spelers: vergelijken na de Daily en de ranglijst (site/others.js, site/board.js).
-- Draaien in de SQL Editor van Supabase. Nog een keer draaien kan geen kwaad.
-- Bewaart per dag en willekeurig spelernummer één uitslag: drie gokken en de score.
-- Een naam staat er alleen bij als de speler die zelf voor de ranglijst invult.
begin;
create schema if not exists netto_private;
create table if not exists netto_private.daily_results (
  day date not null,
  player uuid not null,
  puzzle smallint not null,
  g1 integer not null, g2 integer not null, g3 integer not null,
  score smallint not null check (score between 0 and 100),
  -- Gespeeld op de dag zelf, volgens de klok van de speler. Ingehaalde dagen tellen niet voor de ranglijst.
  on_time boolean not null,
  created_at timestamptz not null default now(),
  primary key (day, player)
);
create index if not exists daily_results_player on netto_private.daily_results (player, day);
create index if not exists daily_results_created on netto_private.daily_results (created_at);
alter table netto_private.daily_results enable row level security;
revoke all on netto_private.daily_results from anon, authenticated;
-- Hoeveel nieuwe uitslagen één internetadres dit uur stuurde. Het adres staat er als code in, en gaat weg
-- bij de eerste nieuwe uitslag in een later uur.
create table if not exists netto_private.daily_senders (
  hour timestamptz not null,
  sender text not null,
  results integer not null,
  primary key (hour, sender)
);
alter table netto_private.daily_senders enable row level security;
revoke all on netto_private.daily_senders from anon, authenticated;

create or replace function public.netto_daily_compare(
  p_day date, p_player uuid, p_puzzle integer, p_g1 integer, p_g2 integer, p_g3 integer, p_score integer, p_offset integer
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  mine smallint;
  headers jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  address text := coalesce(headers ->> 'cf-connecting-ip', headers ->> 'x-forwarded-for');
  this_hour timestamptz := date_trunc('hour', now());
  sent integer;
begin
  -- Een dag begint ergens op aarde al eerder of later dan hier.
  if p_day is null or p_player is null or p_day < date '2026-12-27' or p_day > (now() at time zone 'utc')::date + 1
    or p_puzzle not between 1 and 9999 or p_score not between 0 and 100
    or least(p_g1, p_g2, p_g3) < 1 or greatest(p_g1, p_g2, p_g3) > 999999999
    -- Minuten die de klok van de speler voorloopt op UTC.
    or p_offset not between -720 and 840
    or num_nulls(p_puzzle, p_g1, p_g2, p_g3, p_score, p_offset) > 0 then
    raise exception 'Invalid result.' using errcode = '22023';
  end if;
  -- Rem per internetadres. Ruim genoeg voor een hele school achter één adres.
  if address is not null and not exists (select 1 from netto_private.daily_results where day = p_day and player = p_player) then
    delete from netto_private.daily_senders where hour < this_hour;
    insert into netto_private.daily_senders as s (hour, sender, results)
      values (this_hour, md5(this_hour::text || address), 1)
      on conflict (hour, sender) do update set results = s.results + 1
      returning results into sent;
    if sent > 300 then return null; end if;
  end if;
  -- Alleen de eerste uitslag telt.
  insert into netto_private.daily_results(day, player, puzzle, g1, g2, g3, score, on_time)
    select p_day, p_player, p_puzzle, p_g1, p_g2, p_g3, p_score,
      (now() at time zone 'utc' + make_interval(mins => p_offset))::date = p_day
    -- En een rem voor iedereen samen, zodat de database niet zomaar volloopt.
    where (select count(*) from (select from netto_private.daily_results where created_at > now() - interval '1 hour' limit 20000) recent) < 20000
    on conflict do nothing;
  select score into mine from netto_private.daily_results where day = p_day and player = p_player;
  if mine is null then return null; end if;
  return (
    select jsonb_build_object(
      'players', count(*),
      'lower', count(*) filter (where score < mine),
      'average', round(avg(score)),
      -- 0–9, 10–19, … 90–100
      'bands', (select jsonb_agg((select count(*) from netto_private.daily_results b
        where b.day = p_day and b.puzzle = p_puzzle and least(b.score / 10, 9) = n) order by n) from generate_series(0, 9) n),
      -- Het middelste antwoord van alle spelers, per vraag.
      'middle', jsonb_build_array(
        percentile_disc(.5) within group (order by g1),
        percentile_disc(.5) within group (order by g2),
        percentile_disc(.5) within group (order by g3)))
    from netto_private.daily_results where day = p_day and puzzle = p_puzzle);
end $$;
revoke all on function public.netto_daily_compare(date,uuid,integer,integer,integer,integer,integer,integer) from public;
grant execute on function public.netto_daily_compare(date,uuid,integer,integer,integer,integer,integer,integer) to anon, authenticated;

-- De ranglijst. Een naam weghalen: update netto_private.daily_names set hidden = true where name = '…';
create table if not exists netto_private.daily_names (
  player uuid primary key,
  name text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists daily_names_name on netto_private.daily_names (lower(name));
alter table netto_private.daily_names enable row level security;
revoke all on netto_private.daily_names from anon, authenticated;

create or replace function public.netto_leaderboard_name(p_player uuid, p_name text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  clean text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  plain text := regexp_replace(translate(lower(clean), '013457', 'oieast'), '[^[:alpha:]]', '', 'g');
begin
  if p_player is null then raise exception 'Invalid player.' using errcode = '22023'; end if;
  if clean = '' then
    -- Een verborgen speler blijft verborgen.
    delete from netto_private.daily_names where player = p_player and not hidden;
    return 'ok';
  end if;
  if clean !~ '^[[:alnum:]][[:alnum:] _.-]{0,14}[[:alnum:]]$'
    or plain ~ '(fuck|(^|bull|holy|eat)shit|cunt|bitch|nazis?$|hitler|nigg|fagg|rapist|^rape|porn|penis|vagina|whore|slut|pussy|retard|tranny|asshole|^cock|^kkk|kanker|^hoer|neuk|kutwijf)'
    or plain in ('admin', 'netto', 'moderator')
    -- Alleen wie een Daily heeft gespeeld, kan een naam kiezen.
    or not exists (select 1 from netto_private.daily_results where player = p_player) then
    return 'invalid';
  end if;
  insert into netto_private.daily_names(player, name) values (p_player, clean)
    on conflict (player) do update set name = excluded.name;
  return 'ok';
exception when unique_violation then return 'taken';
end $$;

create or replace function public.netto_leaderboard(p_day date, p_player uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  with played as (
    select r.day, r.player, r.score, r.created_at, n.name
    from netto_private.daily_results r join netto_private.daily_names n using (player)
    where not n.hidden and r.on_time and r.day between p_day - 400 and p_day
  ), today as (
    select rank() over (order by score desc) as place, row_number() over (order by score desc, created_at, player) as line,
      name, score::integer as value, player = p_player as you
    from played where day = p_day
  ), runs as (
    -- Dagen op rij krijgen dezelfde start: de datum min het volgnummer.
    select player, name, count(*)::integer as value, max(day) as last
    from (select player, name, day, day - (row_number() over (partition by player order by day))::integer as start from played) d
    group by player, name, start
  ), streaks as (
    select rank() over (order by value desc) as place, row_number() over (order by value desc, name) as line,
      name, value, player = p_player as you
    from runs where last >= p_day - 1
  )
  select jsonb_build_object(
    'today', (select coalesce(jsonb_agg(jsonb_build_object('place', place, 'name', name, 'value', value, 'you', you) order by line), '[]')
      from today where line <= 50 or you),
    'streaks', (select coalesce(jsonb_agg(jsonb_build_object('place', place, 'name', name, 'value', value, 'you', you) order by line), '[]')
      from streaks where line <= 50 or you));
$$;
revoke all on function public.netto_leaderboard_name(uuid,text), public.netto_leaderboard(date,uuid) from public;
grant execute on function public.netto_leaderboard_name(uuid,text), public.netto_leaderboard(date,uuid) to anon, authenticated;
commit;
