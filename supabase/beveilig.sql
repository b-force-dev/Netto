-- Netto Classic dicht en de database op slot. Draaien in de SQL Editor van Supabase,
-- NADAT de nieuwe site live staat. Nog een keer draaien kan geen kwaad.
-- Er worden geen gegevens gewist; alleen de rechten veranderen.
begin;

-- 1. Admin: staat inloggen in twee stappen aan, dan telt alleen een sessie mét de code.
--    Staat het nog niet aan, dan verandert er niets en kun je jezelf dus niet buitensluiten.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()))
    and (coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
      or not exists (select 1 from auth.mfa_factors where user_id = (select auth.uid()) and status = 'verified'));
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 2. Functies die alleen Netto Classic gebruikte, of die nooit voor de browser bedoeld waren.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
    'live_rounds', 'live_rounds_results', 'netto_submit_daily', 'netto_daily_questions', 'leaderboard_dag', 'leaderboard_streaks',
    'username_beschikbaar', 'admin_review_submission', 'netto_admin_daily_schedule', 'handle_new_user', 'rls_auto_enable')
  loop execute format('revoke all on function %s from public, anon, authenticated', f); end loop;
end $$;

-- 3. Tabellen van Netto Classic. De Vragenbank leest inzendingen via netto_inbox_lijst, niet via de tabel.
revoke all on public.question_submissions, public.profiles, public.user_plays, public.library_plays, public.archive_plays,
  public.user_notifications, public.scores, public.library_puzzles from anon, authenticated;
revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated; -- iedereen ziet daar alleen zijn eigen rij

-- 4. Regels die op een e-mailadres controleerden in plaats van op is_admin(), en open inzenden.
drop policy if exists "alleen admin leest inzendingen" on public.question_submissions;
drop policy if exists "alleen admin keurt goed of af" on public.question_submissions;
drop policy if exists "iedereen mag vragen insturen" on public.question_submissions;

-- 5. Nieuwe tabellen en functies beginnen zonder rechten voor de browser. Wat de browser nodig heeft, krijgt een eigen grant.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres revoke execute on functions from public;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;

-- 6. Gebruikscijfers: netto_track remt per bezoekersnummer, maar dat nummer kan iemand steeds nieuw verzinnen.
--    Daarom ook een plafond voor iedereen samen. Daarboven telt die dag niets meer mee; spelen blijft gewoon werken.
create or replace function netto_private.usage_cap()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from (select from netto_private.usage_events where day = new.day limit 20000) today) >= 20000 then return null; end if;
  return new;
end $$;
drop trigger if exists usage_cap on netto_private.usage_events;
create trigger usage_cap before insert on netto_private.usage_events for each row execute function netto_private.usage_cap();

commit;

-- Controle: deze lijst hoort alleen is_admin, netto_account_*, netto_admin_*, netto_daily_compare, netto_inbox_*, netto_keur_*,
-- netto_leaderboard, netto_submit_question, netto_count, netto_news en netto_track te tonen.
select p.proname as functie, has_function_privilege('anon', p.oid, 'execute') as zonder_inloggen
from pg_proc p where p.pronamespace = 'public'::regnamespace
  and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))
order by 1;
