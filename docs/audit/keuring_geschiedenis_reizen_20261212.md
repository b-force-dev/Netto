# Keuring kandidaatvragen geschiedenis en reizen — 12 december 2026

Onafhankelijke keuring van `feiten/kandidaten/geschiedenis_reizen.json`: 60 vragen en 8 puzzels over
ontdekkingsreizen, luchtvaart, treinen en wegen, kanalen en bruggen, oude bouwwerken en geschiedenis.
Dit is het vervolg op `docs/audit/keuring_wereld_techniek_20261212.md`; de werkwijze, de statussen en de
vorm van het veld `keuring` zijn gelijk. Er is niets naar `main` gegaan en niets in Supabase gewijzigd.

## Werkwijze

- Elke bron-URL is echt opgehaald en de tekst van de pagina is doorzocht op het antwoordgetal.
  Een vraag is alleen goedgekeurd als het getal op de geopende pagina is gezien. Het letterlijke
  brongetal staat per vraag in `keuring.brongetal`.
- Daarna is elke vraag getoetst aan de vraagregels van de eigenaar: geen hulpwoorden, geen bron of telwijze
  in de vraag, antwoord gelijk aan het brongetal (alleen decimalen afgerond), geen heelal van miljoenen jaren,
  geen duplicaat.
- Duplicaten zijn gezocht in `data/`, `puzzels/`, `puzzels/legendary/`, `feiten/feitenbank.json` en de andere
  bestanden in `feiten/kandidaten/` (bijna 27.000 unieke teksten doorzocht op naam en onderwerp). Tijdens de
  keuring kwamen er op `develop` twee kandidaatbestanden bij (`dagelijks_leven.json` en `nieuws_2025_2026.json`)
  en het puzzelvoorstel `puzzels/legendary/voorstel_ronde3.json`; die zijn daarna ook doorzocht.
- Plezier is 1 tot 5: voorstelbaar, onzekere schaal, geen weggever, geen saaie statistiek. 5 is legendary-waardig.
- Bij een aangepaste vraag staat de oude tekst in `keuring.oud`.

## Tellingen

| Oordeel | Aantal |
|---|---:|
| Goedgekeurd | 42 |
| Goedgekeurd na aanpassing | 10 |
| Afgekeurd | 8 |
| **Totaal** | **60** |

Per categorie:

| Categorie | Vragen | Goedgekeurd | Na aanpassing | Afgekeurd |
|---|---:|---:|---:|---:|
| Ontdekkingsreizen | 11 | 6 | 4 | 1 |
| Luchtvaart | 9 | 5 | 2 | 2 |
| Treinen en wegen | 10 | 7 | 1 | 2 |
| Kanalen en bruggen | 6 | 4 | 1 | 1 |
| Oude bouwwerken | 9 | 7 | 1 | 1 |
| Geschiedenis | 10 | 8 | 1 | 1 |
| Steden en landen | 5 | 5 | 0 | 0 |

Plezier van de 52 bruikbare vragen (goedgekeurd, met of zonder aanpassing):

| Plezier | 5 | 4 | 3 | 2 | 1 |
|---|---:|---:|---:|---:|---:|
| Aantal | 4 | 23 | 24 | 1 | 0 |

Geen enkele vraag is op `onbevestigd` blijven staan. Er zit geen enkele jaartalvraag in dit bestand en geen
vraag die de christelijke regel raakt.

## Bronnen

- De 60 vragen verwijzen naar 56 verschillende pagina's, allemaal op de Engelse Wikipedia. 55 gingen
  rechtstreeks open (HTTP 200) en zijn op 12 december 2026 doorzocht.
- **Eén bron-URL bestond niet:** `magellan-voyage-survivors` verwees naar
  `Magellán–Elcano_circumnavigation` (met accent); die pagina geeft HTTP 404. De juiste pagina is
  `Magellan_expedition`. Daar staat het getal (18) drie keer. De URL is verbeterd. De bronnotitie
  ("bronpagina geopend") klopte voor deze vraag dus niet.
- **Bij 4 vragen noemt de pagina twee verschillende getallen voor hetzelfde.** Deze vier zijn afgekeurd:
  `grand-canal-china-km` (1.776 en 1.794 km), `trans-canada-highway-km` (7.821 km in de tekst, 7.476 km in de
  infobox), `antonine-wall-forts` (16 en 19 forten) en `bayeux-tapestry-scenes` (58 of 70 taferelen).
- **Bij 4 goedgekeurde vragen staat er een tweede, grover getal op de pagina.** Het antwoord is steeds het
  precieze getal van de pagina; het verschil staat in de opmerking:
  `mallard-record-mph` (126 mph is het aanvaarde record; destijds is 125 gepubliceerd),
  `oregon-trail-miles` (2.170 mijl; verderop "about 2,000 miles"),
  `corinth-canal-metres` (6.343 meter; de inleiding rondt af op 6,4 km) en
  `nullarbor-straight-rail-km` (478,193 km; een oude meting geeft 478,147, ook 478).
- Bij `hms-victory-guns` wisselde de bewapening in de loop van de tijd; 104 is het aantal bij Trafalgar.

De aandachtspunten van de zoeker:

| Punt | Oordeel |
|---|---|
| Lindbergh (2.010 minuten) | **Blijft in minuten.** De bron zegt 33 uur en 30 minuten. In uren is dat 33,5: geen heel getal, en 33 en 34 zijn dan allebei aanvechtbaar. Minuten geeft een exact antwoord. Wel minder plezier (3): je schat eerst uren en moet dan nog met 60 vermenigvuldigen. |
| Earhart (896 minuten) | **Omgezet naar uren, antwoord 15.** De bron zegt 14 uur en 56 minuten; dat is 14,93 uur en rondt gewoon af op 15. Hier was de minuut alleen gekozen om een heel getal te krijgen. |
| Ibn Battuta (117.000 km) | **Goedgekeurd.** De bron zegt "around", maar noemt maar één getal. De vraag bevat geen hulpwoord en het antwoord is precies het brongetal. Dat het een schatting is, staat in de uitleg. |
| Grote Kanaal (1.776 km) | **Afgekeurd.** Niet om "thought to", maar omdat dezelfde pagina verderop 1.794 km noemt voor hetzelfde traject. |
| Kon-Tiki (twee afstanden) | **Goedgekeurd.** De vraag gaat over de dagen (101) en die staan drie keer gelijk op de pagina. Een vraag naar de afstand zou niet kunnen. |
| Forbidden City (980 gebouwen) | **Goedgekeurd.** De bestaande vragen gaan over kamers ("in honderden", alleen nog in `data/netto_translations_en.js`). Gebouwen is een ander feit. Wel niet samen plannen. |

## De 10 beste vragen

| # | Id | Vraag (Engels) | Antwoord | Plezier |
|---:|---|---|---:|---:|
| 1 | `brooklyn-bridge-elephants` | How many elephants did circus owner P. T. Barnum parade over the Brooklyn Bridge in 1884? | 21 | 5 |
| 2 | `abu-simbel-blocks` | Into how many blocks were the Abu Simbel temples cut to move them to higher ground in the 1960s? | 1.036 | 5 |
| 3 | `tutankhamun-tomb-items` | How many items were found in the tomb of Tutankhamun? | 5.398 | 5 |
| 4 | `magellan-voyage-survivors` | Five ships left Spain with Magellan in 1519 to sail round the world. How many men completed the voyage? | 18 | 5 |
| 5 | `berlin-airlift-flights` | How many flights did the American and British air forces make to supply West Berlin during the airlift of 1948 and 1949? | 278.228 | 4 |
| 6 | `kontiki-days` | How many days did Thor Heyerdahl's raft Kon-Tiki take to cross the Pacific Ocean in 1947? | 101 | 4 |
| 7 | `nellie-bly-days` | How many days did the journalist Nellie Bly need for her record trip round the world? | 72 | 4 |
| 8 | `zheng-he-first-fleet-ships` | How many ships sailed on the first voyage of the Chinese admiral Zheng He in 1405? | 317 | 4 |
| 9 | `nullarbor-straight-rail-km` | How long is the longest straight stretch of railway track in the world, across Australia's Nullarbor Plain, in kilometres? | 478 | 4 |
| 10 | `ellis-island-busiest-day` | How many immigrants arrived at Ellis Island on 17 April 1907, the busiest day in its history? | 11.747 | 4 |

Ook sterk (plezier 4): `montgolfier-flight-minutes`, `mallard-record-mph`, `endurance-crew`, `amundsen-dogs`,
`grand-bazaar-streets`, `sphinx-length-m`, `tianmen-road-bends`, `brasilia-build-months`,
`segovia-aqueduct-arches`, `hms-victory-guns`, `ibn-battuta-km`, `metropolitan-railway-opening-passengers`,
`stelvio-north-hairpins`, `brooklyn-bridge-opening-day-people`, `bayeux-tapestry-human-figures`,
`forbidden-city-buildings`, `transatlantic-cable-victoria-words`.

## Alle afgekeurde vragen

8 vragen zijn afgekeurd.

| Id | Vraag (Nederlands) | Antwoord | Brongetal | Reden |
|---|---|---:|---|---|
| `wright-first-flight-seconds` | Hoeveel seconden duurde de eerste vlucht van de gebroeders Wright? | 12 | of 120 feet (37 m) in 12 seconds | Duplicaat: 'How many seconds did the first successful powered flight last?' (N38, antwoord 12) staat al in `data/netto_frontend_puzzles.js` en in `puzzels/connection_selectie_20260927.json`. |
| `a380-max-passengers` | Hoeveel passagiers mag de Airbus A380 maximaal vervoeren? | 853 | a maximum certified capacity for 853 passengers | Duplicaat: 'Hoeveel zitplaatsen heeft een Airbus A380 in de dichtste indeling (alleen economyklasse)?' met antwoord 853 staat al in de vragenbank (`data/netto_breinkrakers.js`, `data/netto_frontend_puzzles.js`). |
| `tour-de-france-1903-km` | Hoe lang was de route van de eerste Tour de France in 1903, in kilometer? | 2.428 | in six stages over 2,428 km (1,509 mi) | Duplicaat: dezelfde vraag met hetzelfde antwoord staat al in `feiten/kandidaten/sport.json` (`tour1903-km`) en is daar goedgekeurd. Daar hoort hij thuis. |
| `grand-canal-china-km` | Hoe lang is het hoofdtraject van het Chinese Grote Kanaal tussen Peking en Hangzhou, in kilometer? | 1.776 | is thought to extend for 1,776 km; verderop: a total length of 1,794 km | De bron noemt twee lengtes voor hetzelfde traject: 1.776 km in de inleiding en 1.794 km verderop. 'Hoofdtraject' is bovendien een telwijze in de vraag. |
| `trans-canada-highway-km` | Hoe lang is de hoofdroute van de Trans-Canada Highway tussen Victoria en St. John's, in kilometer? | 7.821 | tekst: the main route travels 7,821 kilometres; infobox: Length 7,476 km, Main route | De bron spreekt zichzelf tegen: 7.821 km in de tekst en 7.476 km in de infobox, allebei voor de hoofdroute. 'Hoofdroute' is bovendien een telwijze in de vraag. |
| `antonine-wall-forts` | Hoeveel forten beschermden de Antoninusmuur? | 16 | protected by 16 forts; verderop: a total of nineteen forts along the wall | De bron spreekt zichzelf tegen: 16 forten in de inleiding en 19 verderop. Ook weinig plezier: bijna niemand kent deze muur. |
| `bayeux-tapestry-scenes` | In hoeveel taferelen is het Tapijt van Bayeux verdeeld? | 58 | now consists of 58 scenes; voetnoot: The exact number of scenes is not clearly defined ... 70 scenes | De bron zegt zelf dat het aantal niet vastligt: het museum telt 58 taferelen, anderen 70. De vraag over de 627 mensenfiguren is beter. |
| `flying-scotsman-1934-mph` | Hoeveel mijl per uur haalde de Flying Scotsman in 1934, een première voor een stoomlocomotief? | 100 | the first steam locomotive to reach the officially authenticated speed of 100 mph | Weggever: bij 'een primeur in mijl per uur' gokt iedereen het ronde mijlpaalgetal 100. Lijkt bovendien sterk op de betere Mallard-vraag. |

Samengevat naar reden:

- **Duplicaat van een bestaande vraag (3):** `wright-first-flight-seconds` en `a380-max-passengers` (vragenbank),
  `tour-de-france-1903-km` (kandidaatbestand sport).
- **De bron noemt twee getallen (4):** `grand-canal-china-km`, `trans-canada-highway-km`, `antonine-wall-forts`,
  `bayeux-tapestry-scenes`.
- **Weggever (1):** `flying-scotsman-1934-mph`.

## Aanpassingen

10 vragen zijn goedgekeurd na aanpassing. De oude tekst staat per vraag in `keuring.oud`.

Antwoord gewijzigd:

| Id | Oud antwoord | Nieuw antwoord | Waarom |
|---|---:|---:|---|
| `earhart-solo-atlantic-minutes` | 896 minuten | 15 uur | De bron zegt 14 uur en 56 minuten. Een vlucht van een halve dag in minuten vragen is gekunsteld; in uren rondt 14,93 gewoon af op 15. |

Bron gewijzigd:

| Id | Waarom |
|---|---|
| `magellan-voyage-survivors` | De opgegeven URL gaf HTTP 404. Nu `https://en.wikipedia.org/wiki/Magellan_expedition`; het getal staat daar drie keer. De uitleg noemt nu ook de ongeveer 270 man bij vertrek. |

Tekst gewijzigd, antwoord gelijk:

| Id | Nieuwe vraag (Nederlands) | Waarom |
|---|---|---|
| `endurance-crew` | Hoeveel mannen waren er aan boord van Ernest Shackletons schip Endurance tijdens de laatste reis? | 'Ernest Shackleton meegerekend' is een telwijze in de vraag. Nu telt hij vanzelf mee; de telwijze staat in de uitleg. |
| `marco-polo-years-away` | Hoeveel jaar was Marco Polo weg uit Venetië op zijn reis door Azië? | Alleen de Nederlandse zin was dubbelop ('van huis, weg uit Venetië'). |
| `amundsen-dogs` | Hoeveel sledehonden namen Roald Amundsen en zijn vier metgezellen mee toen ze in 1911 naar de Zuidpool vertrokken? | 'De vijf mannen van Amundsen' las alsof het er vijf plus Amundsen waren. |
| `brooklyn-bridge-elephants` | Hoeveel olifanten liet circusbaas P.T. Barnum in 1884 over de Brooklyn Bridge lopen? | De precieze dag is uit de vraag gehaald en het circus is erbij gezet; zo is het beeld meteen duidelijk. |
| `persian-royal-road-stations` | Hoeveel posthuizen met verse paarden stonden er langs de 2.699 kilometer lange Koninklijke Weg van het Perzische Rijk? | Bijna niemand kent deze weg. Met de lengte uit de bron in de vraag kun je wel schatten. |
| `airboat-line-passengers` | Hoeveel passagiers vervoerde de eerste lijndienst per vliegtuig in de Verenigde Staten tussen januari en mei 1914? | Niemand kent de naam van de lijn; de vraag beschrijft nu wat het was. De '172 vluchten' zijn uit de uitleg gehaald: dat aantal lijkt niet te kloppen met 1.205 passagiers in zulke kleine toestellen. |
| `stelvio-north-hairpins` | Hoeveel haarspeldbochten telt de 28 kilometer lange weg aan de noordkant van de Stelviopas in de Alpen? | De Nederlandse zin liep krom. De noordkant blijft in de vraag, want de zuidkant heeft 34 bochten. |
| `erie-canal-miles` | Hoe lang was het Eriekanaal tussen Albany en Buffalo toen het in 1825 klaar was, in mijl? | 'Oorspronkelijke/original' is een hulpwoord. Het jaartal doet hetzelfde werk: het huidige kanaal is 351 mijl. |

## Puzzels

Alle acht sommen kloppen rekenkundig, en in elke puzzel is C een echte vraag met een eigen bron (geen
afgeleide rekenvraag). Dat is goed. Drie puzzels vallen af omdat er een afgekeurde vraag in zit.

Sterk = een goedgekeurde vraag met plezier 4 of 5. Drie sterk = legendary, twee = bijna, één = normaal.

| Puzzel | Som | Klopt | Sterke vragen | Tier | Oordeel | Opmerking |
|---|---|---|---:|---|---|---|
| `geschiedenis-reizen-puzzel-01` | 25 + 101 = 126 | ja | 3 | legendary | goedgekeurd | Ballonvlucht, Kon-Tiki en Mallard: alle drie sterk, elk een eigen bron. |
| `geschiedenis-reizen-puzzel-02` | 98 + 72 = 170 | ja | 1 | normaal | goedgekeurd | Eén sterke vraag (Nellie Bly); Kielkanaal en Da Gama zijn gewoon. |
| `geschiedenis-reizen-puzzel-03` | 28 + 24 = 52 | ja | 2 | bijna | goedgekeurd_na_aanpassing | Twee sterke vragen (Endurance, honden van Amundsen); Marco Polo is gewoon. Tekst van alle drie de vragen bijgewerkt. |
| `geschiedenis-reizen-puzzel-04` | 61 + 12 = 73 | ja | 2 | geen | afgekeurd | De Wright-vraag bestaat al in de vragenbank. Grote Bazaar en Sfinx zijn wel sterk. |
| `geschiedenis-reizen-puzzel-05` | 8 + 13 = 21 | ja | 1 | normaal | goedgekeurd_na_aanpassing | De uitkomst (olifanten) is sterk; tijdzones en metrostations zijn zwak tot gewoon. De olifanten verdienen een betere som. |
| `geschiedenis-reizen-puzzel-06` | 99 − 58 = 41 | ja | 2 | geen | afgekeurd | De taferelen van Bayeux liggen niet vast (58 of 70). Tianmen en Brasília zijn wel sterk. |
| `geschiedenis-reizen-puzzel-07` | 16 × 111 = 1776 | ja | 0 | geen | afgekeurd | De uitkomst ligt niet vast: de bron noemt voor het Grote Kanaal ook 1.794 km. Geen sterke vraag. |
| `geschiedenis-reizen-puzzel-08` | 167 − 63 = 104 | ja | 2 | bijna | goedgekeurd | Twee sterke vragen (Segovia, HMS Victory); de Antoninusmuur is gewoon. |

Uitkomst: 1 legendary, 2 bijna, 2 normaal, 3 afgekeurd.

Advies voor nieuwe puzzels. Deze sommen kloppen met alleen goedgekeurde vragen, elk uit een andere bron.
Ze gebruiken de sterke vragen die door de afkeuringen zijn vrijgekomen. Ze zijn niet aan het bestand
toegevoegd; dat is aan de puzzelmaker.

| Som | Vraag A | Vraag B | Vraag C | Tier |
|---|---|---|---|---|
| 21 + 27 = 48 | `brooklyn-bridge-elephants` (olifanten, plezier 5) | `spearfish_rise` (graden in twee minuten, plezier 5, uit `natuur_wetenschap.json`) | `stelvio-north-hairpins` (haarspeldbochten) | legendary |
| 18 + 99 = 117 | `magellan-voyage-survivors` (mannen die thuiskwamen, plezier 5) | `tianmen-road-bends` (bochten) | `hadrian-length` (kilometer Muur van Hadrianus, uit `wereld_techniek.json`) | legendary |
| 41 + 32 = 73 | `brasilia-build-months` (maanden bouwtijd) | `londoneye-capsules` (capsules London Eye, uit `wereld_techniek.json`) | `sphinx-length-m` (meter Sfinx) | legendary |
| 41 + 20 = 61 | `brasilia-build-months` (maanden bouwtijd) | `hail_diameter` (centimeter grootste hagelsteen, uit `natuur_wetenschap.json`) | `grand-bazaar-streets` (straten Grote Bazaar) | legendary |
| 363 + 673 = 1036 | `erie-canal-miles` (mijl Eriekanaal, plezier 3) | `louvre-panes` (glaspanelen, plezier 5, uit `wereld_techniek.json`) | `abu-simbel-blocks` (blokken, plezier 5) | bijna |
| 52 + 21 = 73 | `amundsen-dogs` (sledehonden) | `brooklyn-bridge-elephants` (olifanten, plezier 5) | `sphinx-length-m` (meter Sfinx) | legendary |

Let op bij het kiezen: de eerste en de laatste som gebruiken allebei de olifanten, de derde en de vierde
allebei Brasília, en de derde en de laatste allebei de Sfinx. Kies er dus één per vraag. De laatste som
bestaat helemaal uit vragen van dit bestand, maar gebruikt de honden van Amundsen uit puzzel 03.

De vijf geleende vragen (`spearfish_rise`, `hadrian-length`, `londoneye-capsules`, `hail_diameter` en
`louvre-panes`) zitten elk al in één puzzel van `puzzels/legendary/voorstel_ronde3.json`. Dat voorstel kwam
tijdens deze keuring op `develop`. Gebruik zo'n vraag dus niet twee keer. Het makkelijkst is om
`tools/stel_puzzels_samen.py` opnieuw te draaien nu dit bestand gekeurd is: dan doen de 52 bruikbare vragen
van hier vanzelf mee. De som 52 + 21 = 73 heeft geen geleende vraag nodig.

## Controles

| Controle | Uitkomst |
|---|---|
| `node tests/daily-reliability.cjs` | geslaagd |
| `node tests/daily-server.cjs` | geslaagd |
| `python tools/controleer_feitenbank.py` | OK, 376 feiten. Dit script leest alleen `feiten/feitenbank.json`, niet de kandidaatbestanden. |
| `python tools/controleer_puzzels.py` | ALLES IN ORDE. Dit script leest de gegenereerde puzzels in `data/`, niet de kandidaatpuzzels. |
| `feiten/kandidaten/geschiedenis_reizen.json` | geldig JSON; alle 60 vragen en 8 puzzels hebben een veld `keuring` |
| Hulpwoorden | geen enkele bruikbare vraag bevat nog ongeveer, minstens, circa, afgerond, ruwweg, bijna, volgens, officieel, oorspronkelijk, about, roughly, approximately, around, at least, nearly, almost, rounded, according to of original |
| Sommen | alle acht opnieuw uitgerekend met de antwoorden uit het bestand; de vragen in de puzzels zijn gelijk aan de losse vragen |

## Aandachtspunten voor de eigenaar

1. **Kwaliteit van dit bestand:** duidelijk beter dan het vorige. Geen jaartallen, bijna geen hulpwoorden,
   losse feiten in de puzzels en maar 3 duplicaten (vorige keer 10). De zoeker had zijn eigen twijfelpunten
   goed benoemd.
2. **Bronnotitie klopte niet overal:** één URL bestond niet (Magellaan) en bij vier vragen staat er een tweede
   getal op dezelfde pagina. "Bronpagina geopend" is dus geen garantie; de keuring blijft nodig.
3. **Lindbergh en Earhart staan nu in verschillende eenheden** (minuten en uren). Dat is bewust: 33,5 uur is geen
   heel getal, 14,93 uur wel bijna. Wil je ze liever gelijk, dan is de keuze: Lindbergh ook in uren met antwoord 34,
   of Earhart terug naar 896 minuten (de oude versie staat in `keuring.oud`).
4. **Mijlen:** vier bruikbare vragen zijn in mijl of mijl per uur, zoals de bron (`mallard-record-mph`,
   `oregon-trail-miles`, `erie-canal-miles`, `alcock-brown-miles`). De bron geeft steeds ook kilometers. Voor
   Nederlandse spelers is mijl minder goed voor te stellen; beslis of je die wilt houden.
5. **Niet samen plannen:**
   - de twee vragen over de Brooklyn Bridge (olifanten en openingsdag) en de twee over Ellis Island (zelfde bronzin);
   - de vier bochtenvragen: `tianmen-road-bends`, `trollstigen-hairpin-bends`, `stelvio-north-hairpins` en
     `alpe-bends` in `sport.json`;
   - `antonine-wall-km` en `hadrian-length`; `palace-of-westminster-staircases` en `versailles-staircases`;
   - `hindenburg-people-aboard` en de twee Hindenburg-vragen in `wereld_techniek.json`;
   - `sydney-harbour-bridge-rivets` en de bestaande klinknagelvragen (Eiffeltoren, Titanic);
   - `dagama-crew` en `magellan-voyage-survivors`; `lindbergh`, `earhart` en `alcock-brown` (drie oceaanvluchten);
   - `forbidden-city-buildings` en de oude kamervraag over de Verboden Stad.
6. **Schattingen in de bron:** `ibn-battuta-km` ("around 117,000 km") en `sydney-harbour-bridge-rivets`
   ("six million") zijn ronde schattingen. Ze zijn goedgekeurd omdat de pagina maar één getal noemt; zet in de
   uitleg dat het een schatting is.
7. **Weinig plezier:** `trans-siberian-time-zones` (plezier 2: klein getal, en wie met het tijdsverschil rekent
   komt op 7), en verder de gewone lengte- en telvragen met plezier 3 (Kielkanaal, Karelsbrug, Antoninusmuur,
   Nauru, Trollstigen, metro van Moskou). Ze kloppen, maar zijn niet geschikt als sterke vraag in een puzzel.
8. **Eén soort bron:** alle 60 vragen leunen op de Engelse Wikipedia. De getallen zijn gezien, maar niet tegen een
   tweede bron gelegd.
9. **Kandidaatbestand sport:** `tour1903-km` staat daar ook en is daar goedgekeurd (PR #47). Hij is hier
   afgekeurd, zodat hij maar op één plek bestaat.
10. **Toetanchamon staat twee keer bij de kandidaten:** `tutankhamun-tomb-items` (hier, 5.398 voorwerpen in het
    graf) en `gem-tutankhamun` in `nieuws_2025_2026.json` (5.398 stukken in het Grand Egyptian Museum). Het is
    hetzelfde getal. Het nieuwsbestand is nog niet gekeurd. Houd er één; de vraag van dit bestand is tijdloos
    en is hier goedgekeurd met plezier 5.
