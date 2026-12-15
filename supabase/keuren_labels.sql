-- Labels bij beoordelingen (keuren.html): foto nodig, stippellijn nodig,
-- vraag te lang, begrip onduidelijk, bron twijfelachtig.
-- Raakt alleen de eigen objecten van keuren_beoordelingen.sql; verder niets.
-- Draai dit één keer in de Supabase SQL-editor, na keuren_beoordelingen.sql.
begin;

alter table netto_private.vraag_beoordelingen
  add column labels text[] not null default '{}'
  check (labels <@ array['foto', 'stippellijn', 'te_lang', 'onduidelijk', 'bron']::text[]);

drop function public.netto_keur_opslaan(text, text, text, text, numeric);
drop function public.netto_keur_lijst();

create function public.netto_keur_opslaan(
  p_vraag_id text, p_bestand text, p_oordeel text, p_opmerking text default '',
  p_gok numeric default null, p_labels text[] default '{}'
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Alleen admins' using errcode = '42501';
  end if;
  if p_oordeel = 'wissen' then
    delete from netto_private.vraag_beoordelingen where vraag_id = p_vraag_id;
    return;
  end if;
  insert into netto_private.vraag_beoordelingen (vraag_id, bestand, oordeel, opmerking, gok, labels, beoordeeld_door, beoordeeld_op)
  values (p_vraag_id, p_bestand, p_oordeel, coalesce(p_opmerking, ''), p_gok, coalesce(p_labels, '{}'), auth.uid(), now())
  on conflict (vraag_id) do update
    set bestand = excluded.bestand, oordeel = excluded.oordeel, opmerking = excluded.opmerking, gok = excluded.gok,
        labels = excluded.labels, beoordeeld_door = excluded.beoordeeld_door, beoordeeld_op = excluded.beoordeeld_op;
end $$;

create function public.netto_keur_lijst()
returns table (vraag_id text, bestand text, oordeel text, opmerking text, gok numeric, labels text[], beoordeeld_op timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Alleen admins' using errcode = '42501';
  end if;
  return query select b.vraag_id, b.bestand, b.oordeel, b.opmerking, b.gok, b.labels, b.beoordeeld_op
    from netto_private.vraag_beoordelingen b order by b.beoordeeld_op;
end $$;

revoke all on function public.netto_keur_opslaan(text, text, text, text, numeric, text[]) from public, anon;
revoke all on function public.netto_keur_lijst() from public, anon;
grant execute on function public.netto_keur_opslaan(text, text, text, text, numeric, text[]) to authenticated;
grant execute on function public.netto_keur_lijst() to authenticated;
commit;
