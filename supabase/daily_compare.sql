-- Uitslagen van de Daily vergelijken met andere spelers (site/others.js).
-- Eén keer draaien in de SQL Editor van Supabase. Bewaart per dag en willekeurig
-- spelernummer één uitslag: drie gokken en de score. Geen naam, account of adres.
begin;
create schema if not exists netto_private;
create table if not exists netto_private.daily_results (
  day date not null,
  player uuid not null,
  puzzle smallint not null,
  g1 integer not null, g2 integer not null, g3 integer not null,
  score smallint not null check (score between 0 and 100),
  created_at timestamptz not null default now(),
  primary key (day, player)
);
alter table netto_private.daily_results enable row level security;
revoke all on netto_private.daily_results from anon, authenticated;

create or replace function public.netto_daily_compare(
  p_day date, p_player uuid, p_puzzle integer, p_g1 integer, p_g2 integer, p_g3 integer, p_score integer
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare mine smallint;
begin
  -- Een dag begint ergens op aarde al eerder of later dan hier.
  if p_day is null or p_player is null or p_day < date '2026-12-27' or p_day > (now() at time zone 'utc')::date + 1
    or p_puzzle not between 1 and 9999 or p_score not between 0 and 100
    or least(p_g1, p_g2, p_g3) < 1 or greatest(p_g1, p_g2, p_g3) > 999999999
    or num_nulls(p_puzzle, p_g1, p_g2, p_g3, p_score) > 0 then
    raise exception 'Invalid result.' using errcode = '22023';
  end if;
  -- Alleen de eerste uitslag telt.
  insert into netto_private.daily_results(day, player, puzzle, g1, g2, g3, score)
    values (p_day, p_player, p_puzzle, p_g1, p_g2, p_g3, p_score) on conflict do nothing;
  select score into mine from netto_private.daily_results where day = p_day and player = p_player;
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
revoke all on function public.netto_daily_compare(date,uuid,integer,integer,integer,integer,integer) from public;
grant execute on function public.netto_daily_compare(date,uuid,integer,integer,integer,integer,integer) to anon, authenticated;
commit;
