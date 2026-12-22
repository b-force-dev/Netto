-- Vragenbank keuren.html, tabblad Inbox:
-- 1. nieuwe tabel netto_private.vraag_inbox: conceptvragen van de eigenaar, en
--    zijn status/notitie/gesprek bij inzendingen van spelers;
-- 2. vier functies voor de pagina, alleen voor admins;
-- 3. public.question_submissions (het bestaande formulier "Submit a question"):
--    maximumlengtes, rem tegen spam, en spelers kunnen niets meer teruglezen.
-- Vereist netto_private, public.is_admin() en public.question_submissions.
-- Er wordt geen enkele bestaande rij gewijzigd of verwijderd.
-- Draai dit één keer; alles gaat samen door of helemaal niet.
begin;

-- ---------- 1. tabel ----------
-- inzending_id leeg = concept van de eigenaar. Gevuld = hoort bij die inzending;
-- de tekst van de speler blijft in question_submissions staan. Een inzending
-- krijgt hier pas een rij als de eigenaar er iets mee doet.
create table netto_private.vraag_inbox (
  id uuid primary key default gen_random_uuid(),
  inzending_id uuid unique references public.question_submissions(id) on delete cascade,
  idee text not null default '' check (length(idee) <= 2000),
  antwoord text not null default '' check (length(antwoord) <= 200),
  eenheid text not null default '' check (length(eenheid) <= 60),
  bron text not null default '' check (length(bron) <= 500),
  notitie text not null default '' check (length(notitie) <= 2000),
  status text not null default 'nieuw' check (status in ('nieuw', 'bespreken', 'verwerkt', 'weg')),
  claude_antwoord text not null default '' check (length(claude_antwoord) <= 4000),
  claude_antwoord_op timestamptz,
  gemaakt_op timestamptz not null default now(),
  -- Laatste keer dat de eigenaar de tekst wijzigde of op 'bespreken' zette.
  gewijzigd_op timestamptz not null default now(),
  constraint vraag_inbox_idee_verplicht check (inzending_id is not null or btrim(idee) <> '')
);
alter table netto_private.vraag_inbox enable row level security;
revoke all on netto_private.vraag_inbox from public, anon, authenticated, service_role;

-- ---------- 2. functies voor de pagina ----------
-- Alles in één keer: { concepten: [...], spelers: [...], spelers_totaal: n }.
-- Van spelers komen er hoogstens 300 mee, open inzendingen eerst.
create function public.netto_inbox_lijst()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Alleen admins' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'concepten', coalesce((
      select jsonb_agg(to_jsonb(i) - 'inzending_id' order by i.gemaakt_op desc)
      from netto_private.vraag_inbox i where i.inzending_id is null), '[]'::jsonb),
    'spelers', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.open desc, x.gemaakt_op desc)
      from (
        select y.*, y.status in ('nieuw', 'bespreken') as open
        from (
          select s.id, s.type, s.q1, s.a1, s.q2, s.a2, s.q3, s.a3, s.operator, s.note,
            s.status as beoordeling, s.created_at as gemaakt_op,
            -- Al beoordeeld in Admin? Dan hoeft hij hier niet meer als nieuw te staan.
            coalesce(i.status, case s.status when 'geaccepteerd' then 'verwerkt' when 'geweigerd' then 'weg' else 'nieuw' end) as status,
            coalesce(i.notitie, '') as notitie, coalesce(i.claude_antwoord, '') as claude_antwoord,
            i.claude_antwoord_op, i.gewijzigd_op
          from public.question_submissions s
          left join netto_private.vraag_inbox i on i.inzending_id = s.id
        ) y
        order by open desc, y.gemaakt_op desc limit 300
      ) x), '[]'::jsonb),
    'spelers_totaal', (select count(*) from public.question_submissions)
  );
end $$;

-- Concept opslaan. De pagina kiest zelf het id: nog een keer opslaan na een
-- haperende verbinding geeft zo geen dubbel concept.
create function public.netto_inbox_concept_opslaan(
  p_id uuid, p_idee text, p_antwoord text default '', p_eenheid text default '', p_bron text default '', p_notitie text default ''
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Alleen admins' using errcode = '42501';
  end if;
  insert into netto_private.vraag_inbox as i (id, idee, antwoord, eenheid, bron, notitie)
  values (p_id, btrim(p_idee), btrim(coalesce(p_antwoord, '')), btrim(coalesce(p_eenheid, '')),
    btrim(coalesce(p_bron, '')), btrim(coalesce(p_notitie, '')))
  on conflict (id) do update
    set idee = excluded.idee, antwoord = excluded.antwoord, eenheid = excluded.eenheid,
        bron = excluded.bron, notitie = excluded.notitie, gewijzigd_op = now()
    where i.inzending_id is null;
  if not found then
    raise exception 'Concept niet gevonden' using errcode = 'P0002';
  end if;
end $$;

-- Status en/of notitie zetten; null = zo laten. p_soort 'concept': p_id is het
-- id in vraag_inbox. p_soort 'speler': p_id is het id van de inzending.
-- Dit stuurt de speler geen bericht en verandert question_submissions niet.
create function public.netto_inbox_zet(p_soort text, p_id uuid, p_status text default null, p_notitie text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Alleen admins' using errcode = '42501';
  end if;
  if p_soort = 'speler' then
    insert into netto_private.vraag_inbox (inzending_id, status)
    select s.id, case s.status when 'geaccepteerd' then 'verwerkt' when 'geweigerd' then 'weg' else 'nieuw' end
    from public.question_submissions s where s.id = p_id
    on conflict (inzending_id) do nothing;
  elsif p_soort is distinct from 'concept' then
    raise exception 'Onbekende soort' using errcode = '22023';
  end if;
  update netto_private.vraag_inbox i
    set status = coalesce(p_status, i.status),
        notitie = coalesce(btrim(p_notitie), i.notitie),
        gewijzigd_op = case
          when (p_status = 'bespreken' and i.status <> 'bespreken') or btrim(p_notitie) <> i.notitie then now()
          else i.gewijzigd_op end
    where case p_soort when 'speler' then i.inzending_id = p_id else i.id = p_id and i.inzending_id is null end;
  if not found then
    raise exception 'Niet gevonden' using errcode = 'P0002';
  end if;
end $$;

-- Concept echt verwijderen (inzendingen van spelers kun je alleen wegdoen).
create function public.netto_inbox_verwijderen(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Alleen admins' using errcode = '42501';
  end if;
  delete from netto_private.vraag_inbox where id = p_id and inzending_id is null;
end $$;

revoke all on function public.netto_inbox_lijst() from public, anon, service_role;
revoke all on function public.netto_inbox_concept_opslaan(uuid, text, text, text, text, text) from public, anon, service_role;
revoke all on function public.netto_inbox_zet(text, uuid, text, text) from public, anon, service_role;
revoke all on function public.netto_inbox_verwijderen(uuid) from public, anon, service_role;
grant execute on function public.netto_inbox_lijst() to authenticated;
grant execute on function public.netto_inbox_concept_opslaan(uuid, text, text, text, text, text) to authenticated;
grant execute on function public.netto_inbox_zet(text, uuid, text, text) to authenticated;
grant execute on function public.netto_inbox_verwijderen(uuid) to authenticated;

-- ---------- 3. inzendingen van spelers ----------
-- 3a. Elke nieuwe inzending gaat langs deze controle. Een trigger en geen
-- check-constraint, zodat oude rijen er geen last van hebben.
create function netto_private.controleer_inzending()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_getal numeric;
begin
  if auth.uid() is null then
    raise exception 'Login required' using errcode = '42501';
  end if;
  -- Wat de speler niet zelf mag bepalen, zet de server.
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
  -- Zelfde maxima als in het formulier.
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
  -- Nullen achter de komma weg (5.000… is ook een heel getal).
  new.a1 := trunc(new.a1); new.a2 := trunc(new.a2); new.a3 := trunc(new.a3);
  -- Rem tegen spam: 10 per uur per account, 100 per uur voor iedereen samen
  -- (een account maken is gratis). Het slot voorkomt dat gelijktijdige
  -- inzendingen langs de telling glippen.
  perform pg_advisory_xact_lock(hashtext('netto_question_submissions'));
  if (select count(*) from public.question_submissions s
        where s.user_id = new.user_id and s.created_at > now() - interval '1 hour') >= 10
    or (select count(*) from public.question_submissions s
        where s.created_at > now() - interval '1 hour') >= 100 then
    raise exception 'Submission rate limit reached' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function netto_private.controleer_inzending() from public, anon, authenticated, service_role;

create trigger controleer_inzending before insert on public.question_submissions
  for each row execute function netto_private.controleer_inzending();
create index if not exists question_submissions_created_idx on public.question_submissions (created_at desc);

-- 3b. Het formulier stuurt × ÷ + −, maar de oude check kende alleen + - * /.
-- Daardoor werd elke puzzel met ×, ÷ of − geweigerd.
alter table public.question_submissions drop constraint if exists question_submissions_operator_check;
alter table public.question_submissions add constraint question_submissions_operator_check
  check (operator in ('×', '÷', '+', '−', '*', '/', '-'));

-- 3c. Rechten. Insturen: alleen ingelogd en op eigen naam (insert_own blijft).
-- Lezen en beoordelen: alleen admins (select_admin en update_admin blijven).
-- Weg: teruglezen van eigen inzendingen (de site gebruikt dat nergens), de oude
-- insert-policy op status 'pending', en twee policies op een e-mailadres.
drop policy if exists question_submissions_select_own on public.question_submissions;
drop policy if exists "iedereen mag vragen insturen" on public.question_submissions;
drop policy if exists "alleen admin leest inzendingen" on public.question_submissions;
drop policy if exists "alleen admin keurt goed of af" on public.question_submissions;
revoke all on public.question_submissions from anon;
revoke truncate, references, trigger on public.question_submissions from authenticated;

commit;

-- Controle achteraf (verwacht: insert_own, select_admin, update_admin):
-- select policyname, cmd from pg_policies where tablename = 'question_submissions';
