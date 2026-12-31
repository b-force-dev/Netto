-- Andere spelers: vergelijken na de Daily (site/others.js). Namen en de ranglijst staan in accounts.sql.
-- Draaien in de SQL Editor van Supabase, vóór accounts.sql. Nog een keer draaien kan geen kwaad.
-- Bewaart per dag en willekeurig spelernummer één uitslag: drie gokken en de score.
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
  -- Op de dag zelf gespeeld volgens de browser, ook als de uitslag pas later binnenkwam. Alleen voor de eigen kalender.
  own_day boolean not null default false,
  primary key (day, player)
);
-- Stond de tabel er al van vóór de accounts, dan komt de kolom er hier bij.
alter table netto_private.daily_results add column if not exists own_day boolean not null default false;
update netto_private.daily_results set own_day = true where on_time and not own_day;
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

-- Het internetadres. Bij IPv6 krijgt één aansluiting een heel netwerk, vaak een /48 of /56; daar telt de /48.
create or replace function netto_private.visitor()
returns text language plpgsql stable set search_path = '' as $$
declare
  headers jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  address text := btrim(coalesce(headers ->> 'cf-connecting-ip', headers ->> 'x-forwarded-for', ''));
begin
  return case when family(address::inet) = 6 then network(set_masklen(address::inet, 48))::text else host(address::inet) end;
exception when invalid_text_representation then return address;
end $$;

revoke all on function netto_private.visitor() from public, anon, authenticated;

create or replace function public.netto_daily_compare(
  p_day date, p_player uuid, p_puzzle integer, p_g1 integer, p_g2 integer, p_g3 integer, p_score integer, p_offset integer
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  mine smallint;
  address text := nullif(netto_private.visitor(), '');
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
  insert into netto_private.daily_results(day, player, puzzle, g1, g2, g3, score, on_time, own_day)
    select p_day, p_player, p_puzzle, p_g1, p_g2, p_g3, p_score, today.here = p_day, today.here = p_day
    from (select (now() at time zone 'utc' + make_interval(mins => p_offset))::date as here) today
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
-- De vorige versie: een naam op de ranglijst zonder account.
drop function if exists public.netto_leaderboard_name(uuid, text);
revoke all on function public.netto_daily_compare(date,uuid,integer,integer,integer,integer,integer,integer) from public;
grant execute on function public.netto_daily_compare(date,uuid,integer,integer,integer,integer,integer,integer) to anon, authenticated;
commit;
