# Tellen zonder bezoekersnummer

`js/usage.js` telt bezoeken, begonnen en afgemaakte Dailies, gedeelde uitslagen en installaties. De server
(`netto_count` in `supabase/news.sql`) bewaart alleen dagtotalen per soort, telefoon of computer en, bij een
bezoek, de naam van de site waar iemand vandaan kwam. Er staat hiervoor niets in de browser.

- Een bezoek begint buiten Netto. Doorklikken, herladen en teruggaan tellen niet.
- Do Not Track, Global Privacy Control, localhost en offline tellen niet mee.
- **Spelers** in Admin komt uit de uitslagen (`daily_results`): zoveel verschillende spelers maakten de Daily
  op de dag zelf af. Hoeveel mensen de volgende dag terugkomen, meten we niet.
- Een fout stopt het tellen op die pagina. Spelen gaat altijd door.

De oude meting (`supabase/usage_events.sql`, `netto_track`) gaf elke browser een nummer. De functie blijft op de
server staan tot de nieuwe site live is; daarna kan hij met de oude gegevens weg, na toestemming van de eigenaar.

Controle: `node tests/usage.cjs` en `tests/accounts-db.mjs`.
