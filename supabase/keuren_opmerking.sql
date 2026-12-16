-- Vragenbank keuren.html:
-- 1. opmerking of labels bewaren zonder oordeel: oordeel mag nu ook 'opmerking' zijn;
-- 2. nieuw label 'alleen_nl' (vraag is alleen leuk voor Nederlanders).
-- Vervangt alleen de checks op vraag_beoordelingen.oordeel en .labels; verder niets.
-- Draai dit één keer, na keuren_labels_2.sql.
begin;

do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'netto_private.vraag_beoordelingen'::regclass
      and contype = 'c' and (pg_get_constraintdef(oid) like '%oordeel%' or pg_get_constraintdef(oid) like '%labels%')
  loop
    execute format('alter table netto_private.vraag_beoordelingen drop constraint %I', c.conname);
  end loop;
end $$;

alter table netto_private.vraag_beoordelingen
  add constraint vraag_beoordelingen_oordeel_check
  check (oordeel in ('afgekeurd', 'oke', 'goed', 'fantastisch', 'opmerking'));

alter table netto_private.vraag_beoordelingen
  add constraint vraag_beoordelingen_labels_check
  check (labels <@ array['foto', 'stippellijn', 'te_lang', 'herformuleren', 'eenheid_weg', 'onduidelijk', 'bron', 'alleen_nl']::text[]);

commit;
