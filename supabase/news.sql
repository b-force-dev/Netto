-- Tellen zonder bezoekersnummer (js/usage.js) en berichten aan spelers (site/news.js, js/news-admin.js).
-- Draaien in de SQL Editor van Supabase, na submit_question.sql en vóór beveilig.sql. Nog een keer draaien kan geen kwaad.
begin;

-- ---------- 1. Tellen ----------
-- Alleen dagtotalen: hoe vaak iets gebeurde, niet door wie.
create table if not exists netto_private.usage_counts (
  day date not null,
  event text not null,
  mode text not null,
  device text not null,
  referrer text not null,
  total integer not null,
  primary key (day, event, mode, device, referrer)
);
alter table netto_private.usage_counts enable row level security;
revoke all on netto_private.usage_counts from public, anon, authenticated;

create or replace function public.netto_count(p_event text, p_mode text default '', p_device text default 'desktop', p_referrer text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Europe/London')::date;
  site text := coalesce(p_referrer, '');
begin
  if p_event is null or p_event not in ('visit', 'daily_start', 'daily_finish', 'share', 'install')
    or p_mode is null or p_mode not in ('', 'daily', 'archive') or p_device is null or p_device not in ('mobile', 'desktop')
    or (p_mode = '' and p_event like 'daily%') or (p_mode <> '' and p_event in ('visit', 'install')) then
    raise exception 'Invalid count' using errcode = '22023';
  end if;
  -- Alleen een bezoek heeft een herkomst. Verzonnen sites mogen de tabel niet volschrijven.
  if p_event <> 'visit' or length(site) > 100 or site !~ '^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$'
    or not exists (select 1 from netto_private.usage_counts where day = today and referrer = site)
      and (select count(*) from netto_private.usage_counts where day = today) >= 500 then
    site := '';
  end if;
  insert into netto_private.usage_counts as c values (today, p_event, p_mode, p_device, site, 1)
    on conflict (day, event, mode, device, referrer) do update set total = least(c.total + 1, 1000000);
end $$;
revoke all on function public.netto_count(text, text, text, text) from public;
grant execute on function public.netto_count(text, text, text, text) to anon, authenticated;

-- Spelers = verschillende spelers met een uitslag van die dag. Die staan er al voor het vergelijken en de ranglijst.
create or replace function public.netto_admin_counts()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Europe/London')::date;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'Admin only' using errcode = '42501'; end if;
  return jsonb_build_object(
    'days', (select jsonb_agg(to_jsonb(d) order by d.day desc) from (
      select t.day::date as day,
        (select count(*) from netto_private.daily_results r where r.day = t.day::date and r.on_time) as players,
        coalesce(sum(c.total) filter (where c.event = 'visit'), 0) as visits,
        coalesce(sum(c.total) filter (where c.event = 'visit' and c.device = 'mobile'), 0) as mobile,
        coalesce(sum(c.total) filter (where c.event = 'daily_start' and c.mode = 'daily'), 0) as started,
        coalesce(sum(c.total) filter (where c.event = 'daily_finish' and c.mode = 'daily'), 0) as finished,
        coalesce(sum(c.total) filter (where c.event = 'daily_finish' and c.mode = 'archive'), 0) as archive,
        coalesce(sum(c.total) filter (where c.event = 'share'), 0) as shares,
        coalesce(sum(c.total) filter (where c.event = 'install'), 0) as installs
      from generate_series(today - 29, today, interval '1 day') t(day)
      left join netto_private.usage_counts c on c.day = t.day::date group by t.day) d),
    'referrers', coalesce((select jsonb_agg(to_jsonb(r)) from (
      select referrer as site, sum(total) as visits from netto_private.usage_counts
      where event = 'visit' and day > today - 30 group by referrer order by visits desc, site limit 20) r), '[]'::jsonb),
    'accounts', (select count(*) from netto_private.accounts));
end $$;
revoke all on function public.netto_admin_counts() from public, anon;
grant execute on function public.netto_admin_counts() to authenticated;

-- ---------- 2. Berichten ----------
create table if not exists netto_private.messages (
  id integer generated always as identity primary key,
  body text not null check (length(body) between 1 and 200),
  from_day date not null,
  until_day date not null,
  created_at timestamptz not null default now(),
  check (until_day between from_day and from_day + 60)
);
alter table netto_private.messages enable row level security;
revoke all on netto_private.messages from public, anon, authenticated;

-- Het bericht van vandaag, en wat er is besloten over de vragen die deze browser instuurde (Vragenbank, tabblad Inbox).
-- Een vraag vind je alleen met de code die je bij het insturen kreeg. Ontbreekt hij in het antwoord, dan wacht hij nog.
create or replace function public.netto_news(p_questions uuid[] default '{}')
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'message', (select jsonb_build_object('id', m.id, 'text', m.body) from netto_private.messages m
      where (now() at time zone 'Europe/London')::date between m.from_day and m.until_day order by m.from_day desc, m.id desc limit 1),
    'questions', coalesce((select jsonb_object_agg(q.id, q.answer) from (
      select asked.id, case when s.id is null then 'no'
          when coalesce(i.status, case s.status when 'geaccepteerd' then 'verwerkt' when 'geweigerd' then 'weg' end) = 'verwerkt' then 'yes'
          when coalesce(i.status, case s.status when 'geaccepteerd' then 'verwerkt' when 'geweigerd' then 'weg' end) = 'weg' then 'no' end as answer
      from (select distinct u.id from unnest(p_questions[1:20]) u(id) where u.id is not null) asked
      left join public.question_submissions s on s.id = asked.id
      left join netto_private.vraag_inbox i on i.inzending_id = s.id) q where q.answer is not null), '{}'::jsonb));
$$;
revoke all on function public.netto_news(uuid[]) from public;
grant execute on function public.netto_news(uuid[]) to anon, authenticated;

create or replace function public.netto_admin_messages()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not coalesce(public.is_admin(), false) then raise exception 'Admin only' using errcode = '42501'; end if;
  return jsonb_build_object('today', (now() at time zone 'Europe/London')::date, 'messages', coalesce((
    select jsonb_agg(jsonb_build_object('id', m.id, 'text', m.body, 'from', m.from_day, 'until', m.until_day) order by m.from_day desc, m.id desc)
    from (select * from netto_private.messages order by from_day desc, id desc limit 60) m), '[]'::jsonb));
end $$;
create or replace function public.netto_admin_message_add(p_text text, p_from date, p_until date)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_admin(), false) then raise exception 'Admin only' using errcode = '42501'; end if;
  insert into netto_private.messages (body, from_day, until_day) values (btrim(regexp_replace(p_text, '\s+', ' ', 'g')), p_from, p_until);
end $$;
create or replace function public.netto_admin_message_remove(p_id integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_admin(), false) then raise exception 'Admin only' using errcode = '42501'; end if;
  delete from netto_private.messages where id = p_id;
end $$;
revoke all on function public.netto_admin_messages(), public.netto_admin_message_add(text, date, date), public.netto_admin_message_remove(integer) from public, anon;
grant execute on function public.netto_admin_messages(), public.netto_admin_message_add(text, date, date), public.netto_admin_message_remove(integer) to authenticated;

commit;
