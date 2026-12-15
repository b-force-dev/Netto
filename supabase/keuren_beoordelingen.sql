-- Beoordelingen van kandidaatvragen (pagina keuren.html).
-- Alleen toevoegen: er wordt niets bestaands vervangen of gewijzigd.
-- Vereist het bestaande schema netto_private en de functie public.is_admin().
-- Draai dit één keer in de Supabase SQL-editor (eerst een back-up, zoals altijd).
begin;

create table netto_private.vraag_beoordelingen (
  vraag_id text primary key check (length(vraag_id) between 1 and 200),
  bestand text not null check (length(bestand) between 1 and 200),
  oordeel text not null check (oordeel in ('afgekeurd', 'oke', 'goed', 'fantastisch')),
  opmerking text not null default '' check (length(opmerking) <= 1000),
  gok numeric,
  beoordeeld_door uuid not null default auth.uid(),
  beoordeeld_op timestamptz not null default now()
);
alter table netto_private.vraag_beoordelingen enable row level security;
revoke all on netto_private.vraag_beoordelingen from public, anon, authenticated;

-- Opslaan of bijwerken. p_oordeel = 'wissen' haalt de beoordeling weg.
create function public.netto_keur_opslaan(
  p_vraag_id text, p_bestand text, p_oordeel text, p_opmerking text default '', p_gok numeric default null
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Alleen admins' using errcode = '42501';
  end if;
  if p_oordeel = 'wissen' then
    delete from netto_private.vraag_beoordelingen where vraag_id = p_vraag_id;
    return;
  end if;
  insert into netto_private.vraag_beoordelingen (vraag_id, bestand, oordeel, opmerking, gok, beoordeeld_door, beoordeeld_op)
  values (p_vraag_id, p_bestand, p_oordeel, coalesce(p_opmerking, ''), p_gok, auth.uid(), now())
  on conflict (vraag_id) do update
    set bestand = excluded.bestand, oordeel = excluded.oordeel, opmerking = excluded.opmerking, gok = excluded.gok,
        beoordeeld_door = excluded.beoordeeld_door, beoordeeld_op = excluded.beoordeeld_op;
end $$;

-- Alle beoordelingen ophalen (alleen admins).
create function public.netto_keur_lijst()
returns table (vraag_id text, bestand text, oordeel text, opmerking text, gok numeric, beoordeeld_op timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Alleen admins' using errcode = '42501';
  end if;
  return query select b.vraag_id, b.bestand, b.oordeel, b.opmerking, b.gok, b.beoordeeld_op
    from netto_private.vraag_beoordelingen b order by b.beoordeeld_op;
end $$;

revoke all on function public.netto_keur_opslaan(text, text, text, text, numeric) from public, anon;
revoke all on function public.netto_keur_lijst() from public, anon;
grant execute on function public.netto_keur_opslaan(text, text, text, text, numeric) to authenticated;
grant execute on function public.netto_keur_lijst() to authenticated;
commit;
