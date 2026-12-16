-- Twee extra labels voor keuren.html: 'herformuleren' (zin onduidelijk) en
-- 'eenheid_weg' (eenheid staat in de vraag en kan eruit).
-- Vervangt alleen de check op vraag_beoordelingen.labels; verder niets.
-- Draai dit één keer, na keuren_labels.sql.
begin;

do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'netto_private.vraag_beoordelingen'::regclass
      and contype = 'c' and pg_get_constraintdef(oid) like '%labels%'
  loop
    execute format('alter table netto_private.vraag_beoordelingen drop constraint %I', c.conname);
  end loop;
end $$;

alter table netto_private.vraag_beoordelingen
  add constraint vraag_beoordelingen_labels_check
  check (labels <@ array['foto', 'stippellijn', 'te_lang', 'herformuleren', 'eenheid_weg', 'onduidelijk', 'bron']::text[]);

commit;
