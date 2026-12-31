# Netto ontwikkelen

De [README](../README.md) laat het spel zien. Hier staat hoe het in elkaar zit.

## Wat staat waar

| Adres | Bestanden | Wat |
|---|---|---|
| `/` | `index.html` + `site/` | Het spel: elke dag één Daily, met kalender, statistieken en ranglijst |
| `/admin.html` | `js/admin.js`, `js/usage-admin.js`, `js/news-admin.js`, `css/admin.css` | Inloggen, beveiliging, berichten aan spelers en cijfers |
| `/keuren.html` | `js/keuren.js`, `js/keuren-inbox.js`, `css/keuren.css` | De Vragenbank |

Netto Classic is dicht sinds december 2026. Oude links openen de startpagina (`tools/bouw_routes.py`), en de link
uit een wachtwoordmail gaat naar `admin.html`. De oude bestanden in `js/`, `css/` en `data/` gaan niet meer online;
de generatoren en tests gebruiken er nog een paar. `classic.html` staat in de git-geschiedenis.

## Het spel (`site/`)

Gewone ES-modules, geen bouwstap. three.js staat in `site/vendor/`.

- `site.js` — kiest de pagina; `address.js` — leest het adres; `ui.js` — kop, menu, iconen;
- `home.js`, `stats.js` (kalender en statistieken), `pages.js` — de pagina's;
- `float.js` — het zwevende paneel van Account en Instellingen, over de pagina waar je bent; `settings.js` — de instellingen.
  Een wijziging gaat als `netto:change` naar de pagina erachter: `site.js` ververst die, `game.js` past het speelbord zelf aan;
- `game.js` — het speelbord: vraag voor vraag, som kloppend maken, onthulling, uitslag;
- `practice.js` — de oefenpuzzel van How to play (`?practice=1`); `round.js` — wat een ronde bewaart en meetelt: de Daily wel, oefenen niet;
- `tryout.js` — het stukje spel op How to play; `lost.js` — het kaartenhuis van `404.html`;
- `rules.js` — som, score, datums en de volgorde van de Dailies;
- `others.js` — vergelijken met andere spelers en de ranglijst (server: `supabase/daily_compare.sql`);
- `board.js` — de pagina met de ranglijst;
- `session.js` — accounts: inloggen, uitslagen samenvoegen, uitloggen (server: `supabase/accounts.sql`);
- `account.js` — Account in het paneel, en het formulier voor aanmaken en inloggen (ook op de ranglijst);
- `bank/library.js` — alle puzzels; `puzzles.js` — de tekst en scènes van puzzel 1, 5 en 13;
- `worlds.js` — het 3D-toneel; `scenes.js` — puzzel 1, 5 en 13; `mini/` — alle andere;
- `pics/` — foto's van de 3D-scènes: `cover-N` voor de homepage, `N-i` voor wie 3D uitzet, `about` (zonder
  rekentekens), `submit` voor Suggest a question,
  `how` en `lost` voor How to play en `404.html`;
- `taal.js` — het spel is Engels; de Nederlandse teksten staan uit; `store.js` — localStorage; `live.js` — alleen online.

**De Daily** wordt in de browser gekozen: vanaf 27 december 2026 (`firstDay`) komen de puzzels uit
`dailyOrder` om de beurt langs. Is de lijst op, dan begint hij opnieuw. Zet nieuwe puzzels achteraan,
dan blijven gespeelde dagen gelijk. De antwoorden staan dus in de broncode.

**Score:** per vraag `kleinste / grootste` van gok en antwoord, gemiddeld over de drie vragen,
keer 100. Alleen drie precies goede antwoorden geven 100.

## Mappen

```
├── index.html      ← het spel
├── site/           ← alles van het spel
├── admin.html · keuren.html   ← beheer
├── css/ · js/      ← van het beheer, plus oude bestanden van Classic
├── data/           ← puzzeldata voor de generatoren en tests
├── vragen/         ← vragenbank (xlsx) + reviewbladen
├── puzzels/        ← puzzelgeneratoren (maak_*.py) + hun xlsx-uitvoer
├── fotos/          ← Commons-foto's + de scripts eromheen
├── supabase/       ← SQL-migraties, met de hand te draaien in de SQL Editor
├── tools/          ← hulpscripts (sync_website.py, bouw_routes.py, seo.py, …)
├── docs/           ← handleidingen en werkafspraken
└── website/        ← gegenereerde kopie; nooit met de hand wijzigen
```

## Lokaal draaien

```bash
python -m http.server 8765
# open http://127.0.0.1:8765
```

## Testen

```bash
node --test site/tests/site.test.js
node tests/daily-reliability.cjs
node tests/daily-server.cjs
node tests/accounts-db.mjs <map met node_modules/@electric-sql/pglite>   # alle SQL voor spelers, in een echte Postgres
```

## Website-kopie synchroniseren

Werk alleen in de project-root. Werk daarna de cacheversies en de zelfstandige kopie bij en controleer hem:

```bash
python tools/verhoog_versies.py
python tools/sync_website.py
python tools/sync_website.py --check
```

## Online zetten

De site draait op GitHub Pages en wordt gepubliceerd door
`.github/workflows/pages.yml` bij elke push naar `main`. Wat online gaat is
`website/`, niet de project-root: dezelfde frontend, zonder de vragenbank, de
generatoren en de fotominiaturen. De workflow draait eerst
`sync_website.py --check`, dus een vergeten synchronisatie laat de bouw falen in
plaats van stilletjes een oude versie te publiceren.

Eenmalig aanzetten: **Settings -> Pages -> Source: GitHub Actions**. Tot dat
gebeurd is faalt de publiceerstap met "Pages is not enabled".

### Eigen domein en repo op privé

GitHub Pages is niet bedoeld als gratis hosting voor een bedrijf, en publiceert een privérepo alleen op een betaald
plan. Verhuis daarom eerst de site en zet pas daarna de repo dicht. De map `website/` is een gewone statische site
en draait overal. Bouwstappen: `python3 tools/sync_website.py --check` en `python3 tools/bouw_routes.py`.

- Geef de nieuwe host bij het bouwen `NETTO_URL=https://<adres>/` mee. Alle titels, deelkaarten en de sitemap volgen dat adres.
  Is de verhuizing klaar, zet het adres dan ook als standaard in `tools/seo.py`.
- Scores en reeksen staan per adres in de browser. Verhuis dus voordat er veel spelers zijn.
- **De Vragenbank leest de vragen van de openbare repo** (`js/keuren.js`, GitHub zonder inloggen). Met een privérepo
  werkt hij niet meer, tot de vragen ergens anders vandaan komen.
- Privé zetten haalt niet weg wat al openbaar heeft gestaan.
- In Supabase: **Authentication -> URL Configuration**. Zet daar het nieuwe adres als *Site URL* en
  `<adres>admin.html` bij *Redirect URLs*. Anders komt de wachtwoordmail op de verkeerde plek uit.

## Installeerbare app (PWA)

Netto is te installeren op het beginscherm en onthoudt niets offline wat het
niet hoort te onthouden.

- `manifest.webmanifest` en `icons/` — naam, kleuren, snelkoppeling (Daily).
  De iconen worden gemaakt uit `favicon.svg` met `python tools/maak_pwa_iconen.py`.
- `sw.js` — service worker: HTML netwerk-eerst (offline: `offline.html`), Supabase
  nooit aangeraakt, `site/` netwerk-eerst, de rest stale-while-revalidate. Alleen `VERSION`
  ophogen als de logica verandert. `site/live.js` registreert hem, alleen op de echte site.

## Oude puzzelbanken opnieuw genereren

```bash
python puzzels/maak_unieke_puzzels.py --doel puzzels --schrijf   # library + daily
python puzzels/maak_unieke_puzzels.py --doel race --schrijf      # racepool
python puzzels/maak_breinkrakers.py                              # breinkrakers
python tools/controleer_puzzels.py                               # controle achteraf
```

`controleer_puzzels.py` leest de weggeschreven bestanden en niet wat de generator
bewéért: het controleert onder meer of `a op b = c` echt uitkomt, of elke vraag
maar in één puzzel staat en of geen puzzel twee vragen uit dezelfde kleurfamilie
heeft. Draai hem na elke wijziging aan de puzzeldata.

## Server en beveiliging

Spelen kan zonder account; de browser bewaart alles in localStorage. Supabase (`bqatnnouxkjdzvvhqbly`) doet drie dingen:

- de anonieme bezoekersmeting (`netto_track`);
- vergelijken en de ranglijst (`supabase/daily_compare.sql`);
- het beheer: alleen accounts in `admin_users`, gecontroleerd door `is_admin()` in elke functie.

De sleutel in `site/live.js` en `js/admin.js` is openbaar en hoort in de browser. Wat iemand ermee mag, staat in de
database. `supabase/beveilig.sql` haalt de rechten weg die alleen Classic nodig had, en laat `is_admin()` om de
tweede stap vragen zodra een admin die heeft aangezet.

Instellingen in het dashboard van Supabase, onder **Authentication**:

- *Sign In / Providers*: nieuwe aanmeldingen uit;
- *URL Configuration*: Site URL is het adres van de site, Redirect URLs bevat het adres van `admin.html`;
- *Email*: wachtwoord minstens 12 tekens. De ingebouwde mail gaat alleen naar leden van de Supabase-organisatie,
  hooguit 2 per uur. Voor andere adressen is een eigen SMTP-dienst nodig.

Telefoon met de codes kwijt? Voer de bewaarde sleutel in een nieuwe authenticator-app in. Is die ook weg, verwijder dan
de factor van dat account in het dashboard.

Elke pagina heeft een Content-Security-Policy: alleen eigen scripts. `tools/seo.py` rekent de controlegetallen uit van
de regels die in `index.html` zelf staan.

## Licentie

© 2026 Netto / B-Force. **Alle rechten voorbehouden.** Zie `LICENSE`.

De site bezoeken, spelen en links delen mag. Kopiëren, wijzigen, hergebruiken of
commercieel inzetten van de code, puzzels, vragen, antwoorden of vormgeving mag
niet zonder voorafgaande schriftelijke toestemming.

Twee dingen om te weten:

- Deze repo staat openbaar op GitHub. Volgens de GitHub-voorwaarden (D.5) mogen
  andere GitHub-gebruikers hem bekijken en er binnen GitHub een fork van maken.
  Dat recht kun je met een licentie niet wegnemen; alleen met een privérepo
  (zie hierboven).
- Een licentie is een juridisch slot, geen technisch slot. De frontend van een
  statische site blijft leesbaar in de browser. Bescherm dus vooral de dingen
  die echt geld waard zijn: de antwoorden van toekomstige Dailies horen niet in
  `data/` te staan, en RLS in Supabase moet dicht staan
  (`supabase/controleer_rls.sql`, `supabase/lekt_de_toekomst.sql`).

Afbeeldingen en bronnen van derden (bijvoorbeeld Wikimedia Commons) houden hun
eigen licentie; zie `data/netto_fotos.js` en `data/netto_bronnen.js`.
