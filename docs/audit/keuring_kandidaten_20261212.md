# Keuring kandidaatvragen — 12 december 2026

Onafhankelijke keuring van alle kandidaatvragen in `feiten/kandidaten/huis_spullen.json`,
`feiten/kandidaten/eten_lichaam_dieren.json` en `feiten/kandidaten/natuur_wetenschap.json`:
132 vragen en 10 puzzels. Er is niets naar `main` gegaan en niets in Supabase gewijzigd.

## Werkwijze

- Elke bron-URL is echt opgehaald en de tekst van de pagina (of pdf) is doorzocht op het antwoordgetal.
  Een vraag is alleen goedgekeurd als het getal op een geopende pagina is gezien.
- Kon de opgegeven pagina niet worden geopend, dan is een archiefkopie van dezelfde pagina of één andere
  gezaghebbende bron gebruikt. Dat staat per vraag in `keuring.bron_gezien_via`.
- Daarna is elke vraag getoetst aan de vraagregels van de eigenaar: geen hulpwoorden, geen bron of telwijze in
  de vraag, antwoord gelijk aan het brongetal, geen heelal van miljoenen jaren, geen duplicaat.
- Duplicaten zijn gezocht in `data/`, `puzzels/`, `puzzels/legendary/` en `feiten/feitenbank.json`
  (ruim 7.000 bestaande vraagteksten), ook nog een keer na het bijwerken van `develop` op 12 december.
- De vragen in de app hebben geen los eenheidsveld. Een vraag als "How high is the Matterhorn?" is daarom
  aangepast: de eenheid staat nu in de vraag.

Betekenis van de velden in `keuring`:

| Veld | Betekenis |
|---|---|
| `oordeel` | `goedgekeurd`, `goedgekeurd_na_aanpassing` of `afgekeurd` |
| `brongetal` | wat er letterlijk op de bronpagina staat |
| `bron_geopend` | `true` als het getal op een geopende pagina van de bron is gezien (rechtstreeks of via een kopie van dezelfde pagina); `false` als de opgegeven pagina niet bestaat en een andere pagina is gebruikt |
| `bron_gezien_via` | de pagina waarop het getal echt is gezien, als dat niet de opgegeven URL was |
| `plezier` | 1 tot 5; 5 is legendary-waardig |
| `oud` | de oude tekst, het oude antwoord of de oude bron bij een aanpassing |

Bij een aangepaste vraag staat de korte uitleg bij het antwoord in `explanation_nl` en `explanation_en`.

## Tellingen per oordeel en per bestand

| Bestand | Vragen | Goedgekeurd | Goedgekeurd na aanpassing | Afgekeurd |
|---|---:|---:|---:|---:|
| `huis_spullen.json` | 25 | 9 | 15 | 1 |
| `eten_lichaam_dieren.json` | 25 | 20 | 4 | 1 |
| `natuur_wetenschap.json` | 82 | 33 | 27 | 22 |
| **Totaal** | **132** | **62** | **46** | **24** |

Geen enkele vraag is op `onbevestigd` blijven staan: voor elke pagina die niet openging is een kopie of een
andere bron gevonden.

Plezier van de 108 bruikbare vragen (goedgekeurd, met of zonder aanpassing):

| Plezier | 5 | 4 | 3 | 2 | 1 |
|---|---:|---:|---:|---:|---:|
| Aantal | 14 | 47 | 37 | 10 | 0 |

## Bronnen

- 122 van de 132 vragen: de opgegeven pagina ging open en is doorzocht.
- **10 vragen (9 verschillende adressen): de opgegeven bron-URL was niet rechtstreeks te openen.**
  Voor alle tien is het getal toch gezien, via een kopie of een andere pagina:

| Vraag | Probleem met de opgegeven URL | Getal gezien via |
|---|---|---|
| `hs-003` | 404, pagina bestaat niet meer | https://web.archive.org/web/20231231063015/https://consumer.ftc.gov/articles/shopping-light-bulbs |
| `hs-016` | 404, pdf bestaat niet meer | https://web.archive.org/web/20251114093551/https://data.energizer.com/pdfs/E91_Max_NA.pdf |
| `eld-001` | JavaScript-app, toont zonder browser geen inhoud | https://fdc.nal.usda.gov/portal-data/external/171009 |
| `eld-002` | JavaScript-app, toont zonder browser geen inhoud | https://fdc.nal.usda.gov/portal-data/external/171705 |
| `eld-003` | JavaScript-app, toont zonder browser geen inhoud | https://fdc.nal.usda.gov/portal-data/external/170273 |
| `eld-004` | JavaScript-app, toont zonder browser geen inhoud | https://fdc.nal.usda.gov/portal-data/external/170848 |
| `eld-011` | 403, WUR blokkeert automatisch ophalen | https://web.archive.org/web/20260101011212/https://edepot.wur.nl/672943 |
| `eld-012` | 403, WUR blokkeert automatisch ophalen | https://web.archive.org/web/20251226034251/https://edepot.wur.nl/632307 |
| `eld-013` | 403, WUR blokkeert automatisch ophalen | https://web.archive.org/web/20251226034251/https://edepot.wur.nl/632307 |
| `ocean_water_share` | 404, pagina bestaat niet | https://oceanservice.noaa.gov/facts/oceanwater.html |

- **3 vragen: de pagina ging open, maar het getal stond er niet (meer) op.**
  - `hs-017` (Tetra Pak): de pagina toont nu het jaar 2025 (174 miljard). Het getal 179 miljard over 2023 staat in de archiefkopie van december 2024.
  - `hs-021` (supermarkt): de pagina toont nu 2025 (33.248 artikelen). Het getal 31.795 over 2024 staat in de archiefkopie van januari 2026.
  - `eld-021` (recordkip): de Guinness-pagina noemt alleen 322 eieren (gemiddelde van een koppel). Het getal 371 staat op Wikipedia 'Chicken'.
- De eerdere bronnotities bij `huis_spullen.json` zeggen 14 keer "confirmed via search snippet" of "not opened directly".
  Al die pagina's zijn nu wel echt geopend.
- Wikipedia weigerde eerst 20 pagina's (te veel verzoeken achter elkaar). Bij rustig, één voor één ophalen gingen ze allemaal open.

## De 15 beste vragen

| # | Id | Vraag (Engels) | Antwoord | Plezier |
|---:|---|---|---:|---:|
| 1 | `kola_depth` | How many meters deep is the Kola Superdeep Borehole? | 12.262 | 5 |
| 2 | `hail_weight` | How many grams did the heaviest hailstone ever measured weigh? | 1.020 | 5 |
| 3 | `spearfish_rise` | How many degrees Celsius did the temperature rise in two minutes in Spearfish, South Dakota, on 22 January 1943? | 27 | 5 |
| 4 | `cloud_weight` | How many kilograms of water droplets does a typical one-cubic-kilometer cumulus cloud hold? | 500.000 | 5 |
| 5 | `lightning_rate` | How many lightning flashes occur on Earth on average per second? | 44 | 5 |
| 6 | `kidney_filtration` | How many liters of fluid do the kidneys filter per day? | 180 | 5 |
| 7 | `trees` | How many billion trees are there on Earth? | 3.040 | 5 |
| 8 | `wind_gust` | How many kilometers per hour was the strongest wind gust ever measured outside a tornado? | 408 | 5 |
| 9 | `eld-017` | How many new red blood cells does the bone marrow of an adult produce every second? | 2.400.000 | 5 |
| 10 | `eld-019` | How many years did Old Billy, the longest-lived horse on record, live? | 62 | 5 |
| 11 | `eld-022` | How many toys could the border collie Chaser identify by name? | 1.022 | 5 |
| 12 | `eld-024` | How far, in kilometres, did a satellite-tagged bar-tailed godwit fly non-stop from Alaska to Tasmania (record non-stop distance for a bird)? | 13.560 | 5 |
| 13 | `eld-014` | How many Scoville heat units does Pepper X, the world's hottest chilli pepper, average? | 2.693.000 | 5 |
| 14 | `hs-018` | How many litres of fresh water does it take to make one cotton T-shirt? | 2.700 | 5 |
| 15 | `oak_transpiration` | How many liters of water does a large oak tree transpire in a year? | 151.000 | 4 |

## Alle afgekeurde vragen

24 vragen zijn afgekeurd.

| Id | Vraag (Nederlands) | Antwoord | Brongetal | Reden |
|---|---|---:|---|---|
| `hs-022` | Eén vel A4-papier (210 x 297 mm) van 80 g/m2: hoeveel gram weegt een riem van 500 vellen? (berekend uit het nominale gewicht, afgerond op hele grammen) | 2.495 | geen brongetal: de pagina geeft alleen 210 × 297 mm | Het antwoord is een eigen berekening (2494,8 afgerond tot 2495) en geen brongetal. De telwijze en 'afgerond' staan in de vraag. Met de nominale maat van A4 (1/16 m²) kom je op 2500 gram, dus het antwoord is ook nog betwistbaar. |
| `eld-020` | Hoeveel hartslagen per minuut is de hoogste hartslag die ooit bij een kolibrie is gemeten? | 1.260 | 1,260 beats per minute | Het getal klopt, maar de vraag bestaat al: 'Hoeveel keer per minuut klopt het hart van een kolibrie tijdens het vliegen maximaal?' (antwoord 1200, zelfde bron). Advies: het antwoord van de bestaande vraag verbeteren naar 1260 in plaats van een tweede vraag toevoegen. |
| `ocean_surface` | Hoeveel procent van het aardoppervlak is bedekt met oceanen? | 71 | 70.8% (tekst ook: approximately 71%) | Duplicaat: de vraag 'Welk percentage van het aardoppervlak bestaat uit oceanen en zeeën?' bestaat al met antwoord 71. |
| `tanganyika_depth` | Hoe diep is het Tanganyikameer maximaal? | 1.470 | 1,470 m | Duplicaat: 'Hoeveel meter diep is het Tanganyikameer op het diepste punt?' bestaat al met antwoord 1470. |
| `fundy_tide` | Hoeveel meter verschil zit er bij springtij tussen hoog- en laagwater in de Baai van Fundy? | 16 | averaging about 16 metres | Het getal klopt, maar de vraag bestaat sinds legendary ronde 2 al: r2-136 'Hoeveel meter bedraagt het gemiddelde verschil tussen eb en vloed in de Fundybaai?' met antwoord 16. De kandidaat zei bovendien 'bij springtij'; daar zegt de bron niets over. |
| `antarctic_thickness` | Hoe dik is de Antarctische ijskap gemiddeld? | 2 | 2.2 km on average (tekst: over 2 kilometres) | Antwoord 2 is te grof om te schatten en de eenheid ontbreekt in de vraag. De bron geeft geen exact getal in meters om er een betere vraag van te maken. |
| `niagara_height` | Hoe hoog is de Niagara Falls? | 51 | infobox: 167 ft (51 m); tekst: Horseshoe Falls about 57 m | De bron spreekt zichzelf tegen: 51 meter in de infobox, 57 meter voor de Horseshoe Falls in de tekst. De uitleg bij de kandidaat ('hoogte van de Horseshoe-waterval') klopt daardoor niet. Ook ontbreekt de eenheid en is niet duidelijk welke van de drie watervallen bedoeld is. |
| `sun_mass` | Hoeveel keer zo zwaar is de zon als de aarde? | 330.000 | around 330,000 times (infobox: 332,950) | Duplicaat: 'Hoeveel aardmassa's zijn ongeveer nodig om de massa van de zon te evenaren?' bestaat al met antwoord 330000. |
| `iss_altitude` | Hoeveel kilometer boven het aardoppervlak vliegt het ISS? | 400 | about 400 km | Duplicaat: 'Op hoeveel kilometer hoogte boven de aarde draait het ISS gemiddeld?' bestaat al met antwoord 400. |
| `mars_gravity` | Hoeveel centimeter per seconde kwadraat is de zwaartekracht op Mars? | 372 | 3.72076 m/s2 | Gekunstelde eenheid (centimeter per seconde kwadraat) om een heel getal te krijgen; niemand kan zich daar iets bij voorstellen. |
| `moon_gravity` | Hoeveel centimeter per seconde kwadraat is de zwaartekracht op de maan? | 162 | 1.622 m/s2 | Gekunstelde eenheid (centimeter per seconde kwadraat) om een heel getal te krijgen; niemand kan zich daar iets bij voorstellen. |
| `escape_velocity` | Hoeveel kilometer per seconde moet een raket halen om aan de aarde te ontsnappen? | 11 | 11.186 km/s | Zelfde feit als de bestaande vraag over de ontsnappingssnelheid van de aarde in meter per seconde (antwoord 11200). Met antwoord 11 valt er ook weinig te schatten. |
| `proxima` | Hoeveel biljoen kilometer is Proxima Centauri van ons verwijderd? | 40 | 4.25 light-years (ook 4.24647) | Het antwoord 40 staat niet op de bronpagina; het is een eigen omrekening van lichtjaren naar kilometers. Bovendien betekent 'trillion' in het Engels iets anders dan 'triljoen' in het Nederlands, wat verwarring geeft. |
| `andromeda` | Hoeveel lichtjaar is het Andromedastelsel van ons verwijderd? | 2.500.000 | 2.5 million light-years | Getal staat op de pagina, maar een afstand van miljoenen lichtjaren houdt in dat het licht miljoenen jaren onderweg is. Dat botst met de regel van de eigenaar over een heelal van miljoenen jaren. De uitleg bevat ook 'ongeveer'. |
| `venus_diameter` | Hoeveel kilometer is de diameter van Venus? | 12.104 | 12,103.6 km | Duplicaat: staat al in puzzels/legendary/nieuwe_feiten_b.json met antwoord 12104. |
| `mercury_diameter` | Hoeveel kilometer is de diameter van Mercurius? | 4.879 | mean diameter 4,878.8 km | Duplicaat: staat al in puzzels/legendary/nieuwe_feiten_b.json met antwoord 4879. |
| `pluto_diameter` | Hoeveel kilometer is de diameter van Pluto? | 2.377 | 2,376.6 ± 1.6 km | Duplicaat: staat al in puzzels/legendary/nieuwe_feiten_b.json met antwoord 2376 (NASA). Twee versies van dezelfde vraag met 2376 en 2377 geeft alleen verwarring. |
| `brain_weight` | Hoeveel gram weegt een menselijk brein gemiddeld? | 1.300 | about 1.2–1.4 kg | Het antwoord 1300 staat niet in de bron; het is het zelfgekozen midden van een bereik (1,2–1,4 kilogram). |
| `body_temp` | Hoeveel graden Celsius is de normale lichaamstemperatuur? | 37 | widely cited as 37 °C | Weggeefantwoord: vrijwel iedereen weet dit. |
| `heart_weight` | Hoeveel gram weegt een menselijk hart gemiddeld? | 300 | 250–350 grams | Het antwoord 300 staat niet in de bron; het is het zelfgekozen midden van een bereik (250–350 gram). |
| `veryovkina_depth` | Hoeveel meter diep is de diepste bekende grot, Veryovkina? | 2.212 | known depth of 2,209 meters as of 2025; in de tijdlijn ook 2,212 m | De bron spreekt de vraag tegen: volgens de pagina is de grot 2.209 meter diep en de op één na diepste ter wereld, na de Krubera-grot. De pagina noemt elders ook 2.212 meter. Eerst opnieuw uitzoeken. |
| `water_density` | Hoeveel kilogram weegt een kubieke meter water bij 4 graden? | 1.000 | 0.99997495 g/mL bij 3,98 °C | Weggeefantwoord: dat een kubieke meter water 1000 kilogram weegt is basiskennis. Het exacte brongetal is bovendien 999,97. |
| `earth_gravity` | Hoeveel centimeter per seconde kwadraat is de zwaartekracht op aarde? | 981 | 9.80665 m/s2 (980.665 cm/s2) | Gekunstelde eenheid (centimeter per seconde kwadraat) en schoolkennis (9,81). |
| `absolute_zero` | Hoeveel graden Celsius is het absolute nulpunt? | -273 | −273.15 °C | Kennisvraag zonder schatruimte: je weet het of je weet het niet. Het antwoord is ook negatief, en dat komt in de vragenbank nergens voor. |

Samengevat naar reden:

- **Duplicaat van een bestaande vraag (10):** `eld-020`, `ocean_surface`, `tanganyika_depth`, `fundy_tide`, `sun_mass`, `iss_altitude`, `venus_diameter`, `mercury_diameter`, `pluto_diameter`, `escape_velocity`.
- **Antwoord staat niet in de bron (5):** `hs-022` (eigen berekening), `proxima` (eigen omrekening), `brain_weight` en `heart_weight` (zelfgekozen midden van een bereik), `veryovkina_depth` (bron noemt 2.209 meter en 'op één na diepste').
- **Bron spreekt zichzelf tegen (1):** `niagara_height`.
- **Weggeefantwoord of kennisvraag zonder schatruimte (4):** `body_temp`, `water_density`, `absolute_zero`, `antarctic_thickness`.
- **Gekunstelde eenheid (3):** `mars_gravity`, `moon_gravity`, `earth_gravity`.
- **Regel over een heelal van miljoenen jaren (1):** `andromeda`.

## Aanpassingen

46 vragen zijn goedgekeurd na aanpassing. De oude tekst staat per vraag in `keuring.oud`.

Antwoord gewijzigd (6):

| Id | Oud antwoord | Nieuw antwoord | Waarom |
|---|---:|---:|---|
| `eld-008` | 5.870 | 5.870.000 | De zin over 2022 noemt 5.87 million tonnes. De tabel ernaast toont 5.2 als wereldtotaal en spreekt dat tegen; 5,87 past wel bij het genoemde aandeel van 38 procent. Eenheid 'duizend ton' vervangen door ton. |
| `antarctic_volume` | 26.500 | 26.500.000 | Getal staat op de pagina. De eenheid 'duizend kubieke kilometer' is gekunsteld; nu gewoon in kubieke kilometer. |
| `colorado_length` | 2.334 | 2.330 | Het antwoord 2334 staat niet op de pagina; de bron noemt 1.450 mijl (2.330 km). Antwoord aangepast naar het brongetal; eenheid toegevoegd. |
| `coldest` | -89 | 89 | Getal staat op de pagina; 89,2 wordt 89. De vragenbank heeft nergens een negatief antwoord, daarom is de vraag omgezet naar 'graden onder nul' met antwoord 89. |
| `trees` | 3 | 3.040 | De bron noemt 3,04 biljoen. Met antwoord 3 valt er niets te schatten en 'trillion'/'biljoen' geeft verwarring. Vraag omgezet naar miljarden: 3040. |
| `great_white` | 6 | 602 | De pagina noemt 6,02 meter als langste betrouwbaar gemeten dier. Met antwoord 6 valt er weinig te schatten; vraag omgezet naar centimeters (602) en eenheid toegevoegd. |

Overige aanpassingen:

- **Bron of telwijze uit de vraag gehaald (15):** `hs-001`, `hs-002`, `hs-005`, `hs-006`, `hs-014`, `hs-016`, `hs-017`, `hs-018`, `hs-020`, `hs-021`, `hs-023`, `hs-024`, `hs-025`, `eld-014`, `eld-021`. Ook `hs-019` had de telwijze in de vraag.
- **Hulpwoord uit de vraag gehaald:** `hs-003` en `hs-024` (ongeveer), `hs-014` (meer dan, afgerond), `hs-018` (schatting), `hs-023` (afgerond).
- **Eenheid ontbrak in de vraag (15):** `tsunami_speed`, `mariana_length`, `iguazu_height`, `matterhorn`, `fuji`, `denali`, `crater_lake`, `alps_length`, `colorado_length`, `yosemite_falls`, `iguazu_width`, `hyperion`, `whale_shark`, `great_white`, `ojos_height`.
- **Vraag scherper gemaakt:** `wind_gust` (buiten een tornado), `rain_24h` en `rain_year` ('natste plek ooit' was onduidelijk), `rain_global` (neerslag in plaats van regen), `earth_rotation`, `peregrine_speed`, `spearfish_rise`, `sound_air`.
- **Bron-URL vervangen (6):** `hs-003`, `hs-016`, `hs-017`, `hs-021`, `eld-021`, `ocean_water_share`.
- **Nederlandse naam verbeterd:** `eld-023` (dolfijn van Cuvier), `fuji`, `iguazu_height`, `iguazu_width`.

## Puzzels

Alle tien sommen kloppen rekenkundig, ook met de aangepaste getallen. Maar in alle tien is één van de drie
vragen een afgeleide rekenvraag zonder eigen bron (bijvoorbeeld "hoeveel sneller was de tornado dan de
windstoot?"). Zo'n vraag telt niet als sterk. Daardoor haalt **geen enkele puzzel de tier legendary**.

Sterk = een goedgekeurde vraag met plezier 4 of 5. Drie sterk = legendary, twee = bijna, één = normaal.

| Puzzel | Som | Klopt | Sterke vragen | Tier | Oordeel | Opmerking |
|---|---|---|---:|---|---|---|
| `puzzle_temp` | 57 + 89 = 146 | ja | 2 | bijna | goedgekeurd_na_aanpassing | Som klopt ook met de brongetallen (56,7 + 89,2 = 145,9). Omdat de vragenbank geen negatieve antwoorden kent, is de koudste temperatuur nu 'graden onder nul' (89) en is de som 57 + 89 = 146 geworden. Twee sterke vragen; de derde is afgeleid. |
| `puzzle_wind` | 486 − 408 = 78 | ja | 2 | bijna | goedgekeurd_na_aanpassing | Som klopt. Twee sterke vragen; de derde is afgeleid. Kwetsbaar: voor de tornado noemen bronnen ook 484 en 516,6 km/h, dan klopt 78 niet meer. Tekst van de windstootvraag bijgewerkt. |
| `puzzle_altitude` | 400 + 540 = 940 | ja | 0 | geen | afgekeurd | Som klopt, maar de ISS-vraag is een duplicaat, geen van de vragen is sterk en 'samen 940 kilometer' betekent niets. |
| `puzzle_orbit` | 35786 − 20200 = 15586 | ja | 2 | bijna | goedgekeurd | Som klopt. Twee sterke vragen; de derde is afgeleid. |
| `puzzle_sound` | 1500 − 343 = 1157 | ja | 0 | geen | afgekeurd | Som klopt, maar geen enkele sterke vraag (drie keer normaal mag nooit). Tekst van de luchtvraag bijgewerkt. |
| `puzzle_gravity` | 372 + 609 = 981 | ja | 0 | geen | afgekeurd | Som klopt, maar alle drie de vragen zijn afgekeurd (gekunstelde eenheid). |
| `puzzle_liver_heart` | 1500 ÷ 300 = 5 | ja | 0 | geen | afgekeurd | Som klopt rekenkundig, maar het hartgewicht van 300 gram staat niet in de bron (die noemt 250–350 gram). De vraag is afgekeurd en daarmee de puzzel. |
| `puzzle_mountain` | 6190 − 4478 = 1712 | ja | 2 | bijna | goedgekeurd_na_aanpassing | Som klopt. Twee sterke vragen; de derde is afgeleid. Teksten bijgewerkt (eenheid toegevoegd). |
| `puzzle_lightning` | 44 × 60 = 2640 | ja | 1 | normaal | afgekeurd | Som klopt. Eén sterke vraag, maar 'Hoeveel seconden zitten er in één minuut?' is een weggeefvraag en de derde vraag is alleen een vermenigvuldiging. |
| `puzzle_rain` | 1825 + 24645 = 26470 | ja | 2 | bijna | goedgekeurd_na_aanpassing | Som klopt. Twee sterke vragen; de middelste is afgeleid. Teksten van de twee recordvragen bijgewerkt. |

Uitkomst: 5 puzzels bruikbaar als tier 'bijna' (1 ongewijzigd, 4 na aanpassing), 5 afgekeurd.

Advies: bouw nieuwe puzzels uit drie losse, sterke feiten. Met de goedgekeurde vragen kan dat, bijvoorbeeld
zeewater 35 gram zout per kilo en Dode Zee 342 gram, of de hagelsteen van 1020 gram.

## Controles

| Controle | Uitkomst |
|---|---|
| `python tools/controleer_feitenbank.py` | OK, 376 feiten. Dit script leest alleen `feiten/feitenbank.json`, niet de kandidaatbestanden. |
| `python tools/controleer_puzzels.py` | ALLES IN ORDE. Dit script leest de gegenereerde puzzels in `data/`, niet de kandidaatpuzzels. |
| `node tests/daily-reliability.cjs` | geslaagd |
| `node tests/daily-server.cjs` | geslaagd |
| De drie JSON-bestanden | geldig JSON; elke vraag en elke puzzel heeft een veld `keuring` |
| Hulpwoorden | geen enkele bruikbare vraag bevat nog ongeveer, minstens, circa, afgerond, ruwweg, volgens, officieel, about, roughly, approximately, around, at least, rounded of according to |

## Aandachtspunten voor de eigenaar

1. **Bestaande vraag verbeteren:** de kolibrievraag in de vragenbank heeft antwoord 1200, de bron zegt 1.260. Dat is de reden dat `eld-020` als duplicaat is afgekeurd.
2. **Tornado (`tornado_speed`, 486 km/h):** goedgekeurd omdat het getal op de opgegeven pagina staat, maar een andere Wikipedia-pagina noemt 484 km/h en een latere bijstelling naar 516,6 km/h. Zet dit in de uitleg of kies een andere vraag.
3. **Cacao (`eld-008`):** de tabel op de bronpagina (5,2) klopt niet met de zin eronder (5,87). De zin is gevolgd omdat die past bij het aandeel van Ivoorkust.
4. **Jaarcijfers verouderen:** Tetra Pak en de supermarktvraag verwijzen nu naar een archiefkopie, omdat de live pagina al een nieuw jaar toont.
5. **Overlap, niet samen plannen:** `eld-013` en `eld-018` lijken op bestaande melkvragen (ander jaar, ander antwoord); `hs-010` en `hs-012` hebben hetzelfde antwoord (399); `hs-001` en `hs-002` zijn van hetzelfde soort.
6. **Walvishaai:** `whale_shark` (19 meter, grootste betrouwbaar gemeten dier) botst met de bestaande vraag r2-159 uit legendary ronde 2 ("Hoeveel meter lang kan een walvishaai worden?", antwoord 12). Op de bronpagina is 12,1 meter alleen een voorbeelddier; kijk r2-159 na.
7. **Buiten deze keuring:** `feiten/kandidaten/wereld_techniek.json` kwam tijdens de keuring op `develop` en is niet gekeurd.
8. **Droge statistiek:** de wereldoogsten (`eld-005` tot en met `eld-010`) kloppen allemaal, maar scoren laag op plezier.
