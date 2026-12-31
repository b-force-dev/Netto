-- De pagina "Submit a question" (site/submit.js): een speler stuurt zonder account een vraag in.
-- Draaien in de SQL Editor van Supabase, NA daily_compare.sql. Nog een keer draaien kan geen kwaad.
-- De vraag komt in public.question_submissions en staat daarna in de Vragenbank bij Inbox.
-- Er wordt niets gewist. Rechtstreeks in de tabel schrijven zonder inloggen blijft verboden.
begin;

-- De bestaande controle eiste altijd een account. Nu mag het ook via de functie hieronder.
create or replace function netto_private.controleer_inzending()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_getal numeric;
begin
  if auth.uid() is null and coalesce(current_setting('netto.vraag_van_speler', true), '') <> 'ja' then
    raise exception 'Login required' using errcode = '42501';
  end if;
  new.id := gen_random_uuid();
  new.user_id := auth.uid();
  new.status := 'nieuw';
  new.created_at := now();
  new.reviewed_at := null;
  new.email := null;
  if new.type = 'vraag' then
    new.q2 := null; new.a2 := null; new.q3 := null; new.a3 := null; new.operator := null;
  elsif new.type is distinct from 'puzzel' then
    raise exception 'Invalid submission' using errcode = '22023';
  end if;
  if length(btrim(coalesce(new.q1, ''))) not between 1 and 200 or length(new.q1) > 200
    or length(new.q2) > 200 or length(new.q3) > 200
    or length(new.note) > 300 or length(new.username) > 20 then
    raise exception 'Submission too long or empty' using errcode = '22023';
  end if;
  foreach v_getal in array array[new.a1, new.a2, new.a3] loop
    if v_getal is not null and not (v_getal between 0 and 9007199254740991 and v_getal = trunc(v_getal)) then
      raise exception 'Invalid answer' using errcode = '22023';
    end if;
  end loop;
  new.a1 := trunc(new.a1); new.a2 := trunc(new.a2); new.a3 := trunc(new.a3);
  perform pg_advisory_xact_lock(hashtext('netto_question_submissions'));
  if (select count(*) from public.question_submissions s
        where s.user_id = new.user_id and s.created_at > now() - interval '1 hour') >= 10
    or (select count(*) from public.question_submissions s
        where s.created_at > now() - interval '1 hour') >= 100 then
    raise exception 'Submission rate limit reached' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function netto_private.controleer_inzending() from public, anon, authenticated;

-- Geeft de code van de vraag terug, of 'busy' (te veel in een uur) of 'invalid'. Met die code hoort alleen deze
-- browser later of de vraag is goedgekeurd (news.sql).
create or replace function public.netto_submit_question(p_question text, p_answer numeric default null, p_source text default '')
returns text language plpgsql security definer set search_path = '' as $$
declare
  question text := btrim(regexp_replace(coalesce(p_question, ''), '\s+', ' ', 'g'));
  address text := netto_private.visitor();
  this_hour timestamptz := date_trunc('hour', now());
  sent integer;
  code uuid;
begin
  if length(question) not between 8 and 200 or length(coalesce(p_source, '')) > 300
    or (p_answer is not null and not (p_answer between 0 and 999999999999999 and p_answer = trunc(p_answer))) then
    return 'invalid';
  end if;
  -- Hoogstens 10 per uur per internetadres, bewaard als code die elk uur verandert.
  delete from netto_private.daily_senders where hour < this_hour;
  insert into netto_private.daily_senders as s (hour, sender, results)
    values (this_hour, md5('question' || this_hour::text || address), 1)
    on conflict (hour, sender) do update set results = s.results + 1
    returning results into sent;
  if sent > 10 then return 'busy'; end if;
  perform set_config('netto.vraag_van_speler', 'ja', true);
  insert into public.question_submissions (type, q1, a1, note)
    values ('vraag', question, p_answer, nullif(btrim(coalesce(p_source, '')), ''))
    returning id into code;
  perform set_config('netto.vraag_van_speler', '', true);
  return code::text;
exception when sqlstate 'P0001' then return 'busy';
end $$;
revoke all on function public.netto_submit_question(text, numeric, text) from public;
grant execute on function public.netto_submit_question(text, numeric, text) to anon, authenticated;

commit;
