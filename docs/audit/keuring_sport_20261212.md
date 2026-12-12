# Keuring kandidaatvragen sport en spel — 12 december 2026

Onafhankelijke keuring van `feiten/kandidaten/sport.json`: 60 vragen en 8 puzzels over "sport en spel".
Dit is het vervolg op `docs/audit/keuring_wereld_techniek_20261212.md`; de werkwijze, de statussen en de vorm
van het veld `keuring` zijn gelijk. Er is niets naar `main` gegaan en niets in Supabase gewijzigd.

## Werkwijze

- Elke bron-URL is echt opgehaald en de tekst van de pagina is doorzocht op het antwoordgetal.
  Een vraag is alleen goedgekeurd als het getal op de geopende pagina is gezien. Het letterlijke
  brongetal staat per vraag in `keuring.brongetal`.
- Daarna is elke vraag getoetst aan de vraagregels van de eigenaar: geen hulpwoorden, geen bron of telwijze
  in de vraag, antwoord gelijk aan het brongetal, geen snel veranderende waarde zonder jaartal, geen heelal
  van miljoenen jaren, geen duplicaat, voorstelbaar onderwerp met een onzekere schaal.
- Duplicaten zijn gezocht in `data/`, `puzzels/`, `puzzels/legendary/`, `feiten/feitenbank.json` en de vier
  andere bestanden in `feiten/kandidaten/` (35 bestanden, ruim 61.000 teksten, doorzocht op naam en onderwerp).
  Hetzelfde feit in een andere eenheid telt ook als duplicaat.
- Plezier is 1 tot 5: voorstelbaar, onzekere schaal, geen weggever, geen saaie statistiek. 5 is legendary-waardig.
- Bij een aangepaste vraag staat de oude tekst in `keuring.oud`.

## Tellingen

| Oordeel | Aantal |
|---|---:|
| Goedgekeurd | 50 |
| Goedgekeurd na aanpassing | 5 |
| Afgekeurd | 5 |
| **Totaal** | **60** |

Per categorie:

| Categorie | Vragen | Goedgekeurd | Na aanpassing | Afgekeurd |
|---|---:|---:|---:|---:|
| Spellen | 16 | 14 | 0 | 2 |
| Sport | 44 | 36 | 5 | 3 |

Plezier van de 55 bruikbare vragen (goedgekeurd, met of zonder aanpassing):

| Plezier | 5 | 4 | 3 | 2 | 1 |
|---|---:|---:|---:|---:|---:|
| Aantal | 3 | 14 | 29 | 9 | 0 |

Geen enkele vraag is op `onbevestigd` blijven staan.

## Bronnen

- De 60 vragen verwijzen naar 56 verschillende pagina's: 55 op de Engelse Wikipedia en 1 op de Nederlandse
  (`sjoelen-pucks`). Alle pagina's gingen rechtstreeks open (HTTP 200) en zijn op 12 december 2026 doorzocht.
  `bron_geopend` is daarom overal `true`.
- **Alle 60 antwoorden staan op de genoemde pagina.** Dit bestand is op dat punt beter dan het vorige: er is
  geen vraag waarvan het antwoord niet klopt met de bron.
- **Bij 3 vragen noemt de pagina een tweede getal voor hetzelfde:** `uno-cards` (108, en 112 voor sets vanaf
  2015 en in de infobox), `baseball-stitches` (108 dubbele steken of 216 losse steken) en `pool-litres`
  (2.500.000 liter bij 2 meter diepte, terwijl 3 meter wordt aanbevolen). De eerste en de derde zijn afgekeurd,
  de tweede is aangepast.
- Bij vier vragen noemt de pagina ook andere getallen, maar is duidelijk welk getal bij de vraag hoort:
  `yahtzee-max` (1.575 met jokerregels; ook 1.480 en 1.275 voor andere telwijzen), `dobble-cards` (55; wiskundig
  maximum 57, juniorversie 30), `carcassonne-tiles` (72 landschapstegels; de huidige doos heeft ook 12
  riviertegels) en `grandnational-fences` (30 sprongen over 16 hindernissen). Ze zijn goedgekeurd met een opmerking.
- Drie getallen staan alleen in de infobox en niet in de lopende tekst: `centrecourt-seats` (de tekst zegt
  15.000), `monaco-laps` en `wc1930-goals`. Ze zijn goedgekeurd, met een opmerking.
- Bij `wust-medals` en `laker-19` staat het getal in letters op de pagina (thirteen, nineteen).

## De 10 beste vragen

| # | Id | Vraag (Engels) | Antwoord | Plezier |
|---:|---|---|---:|---:|
| 1 | `isner-games` | How many games were played in the 2010 Wimbledon match between John Isner and Nicolas Mahut? | 183 | 5 |
| 2 | `arbroath-36` | How many goals did Arbroath score against Bon Accord in a Scottish Cup match in 1885? | 36 | 5 |
| 3 | `wc-trophy-g` | How much does the FIFA World Cup trophy weigh, in grams? | 6.175 | 5 |
| 4 | `dominoday-2009` | How many dominoes fell at Domino Day in Leeuwarden in 2009? | 4.491.863 | 4 |
| 5 | `yahtzee-max` | What is the highest possible score in a game of Yahtzee? | 1.575 | 4 |
| 6 | `lemans-km` | How many kilometres did the winning car drive in the record 24 Hours of Le Mans of 2010? | 5.410 | 4 |
| 7 | `oldcourse-bunkers` | How many bunkers are on the Old Course at St Andrews? | 112 | 4 |
| 8 | `monopoly-houses` | How many houses come in a standard Monopoly set? | 32 | 4 |
| 9 | `ripken-streak` | How many games in a row did baseball player Cal Ripken Jr. play for the Baltimore Orioles? | 2.632 | 4 |
| 10 | `tour1903-km` | How many kilometres long was the first Tour de France in 1903? | 2.428 | 4 |

Ook sterk (plezier 4): `poker-hands`, `rubik-god`, `fontaine-goals`, `australia-31`, `baseball-stitches`,
`wimbledon1877`, `paris-events`.

## Alle afgekeurde vragen

5 vragen zijn afgekeurd.

| Id | Vraag (Nederlands) | Antwoord | Brongetal | Reden |
|---|---|---:|---|---|
| `uno-cards` | Hoeveel kaarten zitten er in een standaard Uno-spel? | 108 | Uno includes 108 cards: 25 in each of four color suits; Sets manufactured since 2015 include 112 cards; infobox: Cards 112 | Duplicaat: 'How many cards are in a standard Uno deck?' staat al in data/netto_practice_puzzles.js (practice-01, antwoord 108), en 'Hoeveel kaarten bevat een standaard UNO-deck?' staat in de vragenbank met 112 als bronfeit. De bron noemt bovendien twee getallen: 108 en, voor sets vanaf 2015, 112 (ook in de infobox). |
| `scrabble-tiles` | Hoeveel lettertegels zitten er in een Engelse Scrabble-set? | 100 | An English-language set contains 100 tiles, 98 of which are marked with a letter and a point value | Duplicaat: 'How many tiles are in an English Scrabble set?' staat letterlijk al in data/netto_practice_puzzles.js (antwoord 100). Het is daar een makkelijke oefenvraag; rond getal. |
| `rice-yards` | Hoeveel yards won Jerry Rice met vangballen in zijn loopbaan in het American football? | 22.895 | Career receiving yards: 22,895; Career all-purpose yards: 23,546 | Getal staat in de infobox, maar de vraag is voor bijna niemand voorstelbaar: een loopbaantotaal in yards uit het American football. Buiten de Verenigde Staten is het een pure gok. De pagina noemt daarnaast 23.546 'all-purpose yards'; de vraag kan dus niet zonder de telwijze 'met vangballen'. |
| `shuttle-feathers` | Hoeveel veren heeft een badmintonshuttle voor wedstrijden? | 16 | It has 16 feathers with each feather 62 to 70 mm in length | Duplicaat: hetzelfde feit staat al als badminton-feathers in feiten/kandidaten/wereld_techniek.json en is daar goedgekeurd (antwoord 16). Eén van de twee is genoeg. |
| `pool-litres` | Hoeveel liter water past er in een olympisch zwembad als het 2 meter diep is? | 2.500.000 | Volume: 2,500,000 L (2,500 m3; 660,000 US gal), assuming a nominal depth of 2 m; Depth: 2 m minimum, 3 m recommended | De vraag kan niet zonder de aanname 'als het 2 meter diep is'; dat is een telwijze in de vraag. Met die aanname is het een rekensom (50 × 25 × 2 meter), en de bank vraagt al hoe lang een olympisch zwembad is (50). Volgens dezelfde bron is 2 meter het minimum en wordt 3 meter aanbevolen; een echt olympisch bad bevat dus vaak meer. |

Samengevat naar reden:

- **Duplicaat van een bestaande vraag (3):** `uno-cards` en `scrabble-tiles` (beide staan al in de oefenpuzzels)
  en `shuttle-feathers` (staat al in het kandidaatbestand wereld en techniek).
- **Telwijze nodig in de vraag (1):** `pool-litres`.
- **Niet voorstelbaar (1):** `rice-yards`.

### Domino Day: geen duplicaat

De zoeker meldde dat dominostenen al in de bank stonden, maar nam toch `dominoday-2009` op. Dat is nagekeken.
De bank heeft drie soorten dominovragen: het aantal stenen in een dubbelzes-spel (28), het aantal stippen in
zo'n spel (168) en dezelfde vragen in de oefenpuzzels. Over Domino Day zelf staat er niets, ook niet in een
andere eenheid. `dominoday-2009` is dus een ander feit en is goedgekeurd (plezier 4).

## Aanpassingen

5 vragen zijn goedgekeurd na aanpassing. De oude tekst staat per vraag in `keuring.oud`. Geen enkel antwoord is gewijzigd.

| Id | Nieuwe vraag (Nederlands) | Nieuwe vraag (Engels) | Waarom |
|---|---|---|---|
| `lara-400` | Hoeveel runs maakte Brian Lara in 2004 in zijn recordinnings in de Testwedstrijd tegen Engeland? | How many runs did Brian Lara score in his record Test innings against England in 2004? | 'Famous/beroemde' is vaag: Lara speelde in 2004 meer innings tegen Engeland. Vraag toegespitst op zijn recordinnings. |
| `ryan-strikeouts` | Hoeveel slagmensen gooide werper Nolan Ryan met drie slag uit in zijn loopbaan in de Major League Baseball? | (ongewijzigd) | 'Strikete' is geen goed Nederlands; de Nederlandse vraag is herschreven. |
| `bonds-73` | (ongewijzigd) | How many home runs did baseball player Barry Bonds hit in the 2001 season? | Alleen de Engelse zin verbeterd ('in a single season in 2001' was dubbelop). |
| `baseball-stitches` | Hoeveel dubbele steken houden een honkbal bij elkaar? | How many double stitches hold a regulation baseball together? | De bron noemt 108 dubbele steken of 216 losse steken. De vraag is toegespitst op dubbele steken; de nieuwe uitleg noemt beide getallen. |
| `paris-events` | Op hoeveel onderdelen waren er medailles te winnen bij de Olympische Zomerspelen van 2024 in Parijs? | (ongewijzigd) | 'Onderdelen' was niet eenduidig: de pagina noemt ook 32 sporten en 48 disciplines. Nederlandse vraag aangepast aan de Engelse ('medal events'). |

De omrekeningen naar een heel getal zijn ongewijzigd goedgekeurd, omdat ze exact en natuurlijk zijn:
`sotomayor-cm` (2,45 meter is 245 centimeter), `powell-cm` (8,95 meter is 895 centimeter), `barbell-cm`
(2,2 meter is 220 centimeter) en `wc-trophy-g` (6,175 kilogram is 6.175 gram).

## Puzzels

Alle acht sommen kloppen rekenkundig. Geen enkele puzzel bevat een afgeleide rekenvraag: elke puzzel bestaat
uit drie losse feiten met een eigen bron, en de uitkomst is steeds een echte vraag.

Sterk = een goedgekeurde vraag met plezier 4 of 5. Drie sterk = legendary, twee = bijna, één = normaal.
Een puzzel is goed met minstens één sterke vraag en twee gewone vragen.

| Puzzel | Som | Klopt | Sterke vragen | Tier | Oordeel | Opmerking |
|---|---|---|---:|---|---|---|
| `sport-puzzel-01` | 112 − 92 = 20 | ja | 2 | bijna | goedgekeurd | Som klopt. Drie losse feiten met elk een eigen bron. Twee sterke vragen (bunkers van de Old Course en de Rubiks kubus); Gretzky is gewoon. |
| `sport-puzzel-02` | 73 × 7 = 511 | ja | 0 | geen | afgekeurd | Som klopt, maar geen enkele sterke vraag, en twee van de drie zijn honkbalstatistieken. De uitkomst (overwinningen van Cy Young) is voor de meeste spelers niet voorstelbaar. Engelse tekst van de Bonds-vraag bijgewerkt. |
| `sport-puzzel-03` | 10 × 22 = 220 | ja | 1 | normaal | goedgekeurd | Som klopt. Drie losse feiten met elk een eigen bron. Eén sterke vraag (eerste Wimbledon); turnbalk en halterstang zijn gewoon. |
| `sport-puzzel-04` | 36 + 72 = 108 | ja | 2 | bijna | goedgekeurd_na_aanpassing | Som klopt. Drie losse feiten met elk een eigen bron. Twee sterke vragen (Arbroath en de steken van de honkbal); Carcassonne is gewoon. Tekst van de honkbalvraag bijgewerkt (dubbele steken). |
| `sport-puzzel-05` | 32 − 19 = 13 | ja | 1 | normaal | goedgekeurd | Som klopt. Drie losse feiten met elk een eigen bron. Eén sterke vraag (huisjes van Monopoly); Wüst is gewoon en de cricketvraag over Laker scoort laag. |
| `sport-puzzel-06` | 30 − 13 = 17 | ja | 1 | normaal | goedgekeurd | Som klopt. Drie losse feiten met elk een eigen bron. Eén sterke vraag (Fontaine); Grand National en sudoku zijn gewoon. |
| `sport-puzzel-07` | 1575 ÷ 45 = 35 | ja | 1 | normaal | goedgekeurd | Som klopt (1575 ÷ 45 = 35). Drie losse feiten met elk een eigen bron. Eén sterke vraag (Yahtzee); Hakuhō en Cavendish zijn gewoon. |
| `sport-puzzel-08` | 15 + 16 = 31 | ja | 2 | bijna | goedgekeurd_na_aanpassing | Som klopt. De shuttlevraag was een duplicaat van badminton-feathers in wereld_techniek.json; ze is vervangen door die goedgekeurde vraag (zelfde feit, zelfde antwoord). Twee sterke vragen (shuttle en Australië); Bjørgen is gewoon. Let op: badminton-feathers zit ook in wereld-techniek-puzzel-10; gebruik maar één van de twee puzzels. |

Uitkomst: 0 legendary, 3 bijna, 4 normaal, 1 afgekeurd.

### Betere sommen

Met alleen goedgekeurde vragen van plezier 4 of hoger, elk uit een andere bron, kloppen deze sommen. Ze
combineren sportvragen met goedgekeurde vragen uit de andere kandidaatbestanden. Geen enkele vraag komt in
deze tabel twee keer voor. Ze zijn niet aan het bestand toegevoegd; dat is aan de puzzelmaker.

| Som | Vraag A | Vraag B | Vraag C | Tier |
|---|---|---|---|---|
| 62 + 183 = 245 | `eld-019` (leeftijd van het oudste paard, eten_lichaam_dieren) | `isner-games` (games Isner–Mahut) | `hindenburg-length` (meter Hindenburg, wereld_techniek) | legendary |
| 20 + 16 = 36 | `rubik-god` (zetten Rubiks kubus) | `badminton-feathers` (veren shuttle, wereld_techniek) | `arbroath-36` (doelpunten Arbroath) | legendary |
| 13 + 31 = 44 | `fontaine-goals` (doelpunten Fontaine) | `australia-31` (doelpunten Australië) | `lightning_rate` (bliksemflitsen per seconde, natuur_wetenschap) | legendary |
| 32 + 80 = 112 | `monopoly-houses` (huisjes Monopoly) | `a380-wingspan-cm` (meter spanwijdte A380, wereld_techniek) | `oldcourse-bunkers` (bunkers Old Course) | legendary |
| 408 + 2632 = 3040 | `wind_gust` (km/u sterkste windstoot, natuur_wetenschap) | `ripken-streak` (wedstrijden op rij) | `trees` (miljard bomen op aarde, natuur_wetenschap) | legendary |

Nog twee sommen die kloppen, maar een vraag uit de tabel hergebruiken: 75 × 36 = 2700 (`eld-011` kilo vlees per
Nederlander × `arbroath-36` = `hs-018` liter water voor een T-shirt) en 75 + 108 = 183 (`eld-011` +
`baseball-stitches` = `isner-games`).

De grote getallen (`wc-trophy-g`, `lemans-km`, `tour1903-km`, `yahtzee-max`, `dominoday-2009`, `poker-hands`)
passen nu in geen enkele som met drie sterke vragen. Daar zijn nieuwe partnervragen voor nodig.

## Controles

| Controle | Uitkomst |
|---|---|
| `node tests/daily-reliability.cjs` | geslaagd |
| `node tests/daily-server.cjs` | geslaagd |
| `python tools/controleer_feitenbank.py` | OK, 376 feiten. Dit script leest alleen `feiten/feitenbank.json`, niet de kandidaatbestanden. |
| `python tools/controleer_puzzels.py` | ALLES IN ORDE. Dit script leest de gegenereerde puzzels in `data/`, niet de kandidaatpuzzels. |
| `feiten/kandidaten/sport.json` | geldig JSON; alle 60 vragen en 8 puzzels hebben een veld `keuring` |
| Hulpwoorden | geen enkele bruikbare vraag bevat ongeveer, minstens, circa, afgerond, ruwweg, volgens, officieel, oorspronkelijk, about, roughly, approximately, around, at least, nearly, rounded, according to of original |
| Sommen | alle acht opnieuw uitgerekend met de antwoorden uit het bestand |

## Aandachtspunten voor de eigenaar

1. **Uno staat twee keer verschillend in de bestaande bank.** De oefenpuzzel `practice-01` geeft 108 kaarten als
   antwoord; de vragenbank (`data/netto_bronnen.js`) zegt bij "Hoeveel kaarten bevat een standaard UNO-deck?"
   112 kaarten. Beide getallen staan op Wikipedia (108 tot 2015, 112 daarna). Kies er één.
2. **Duplicaten:** de zoeker heeft niet in de oefenpuzzels (`data/netto_practice_puzzles.js`) en niet in de
   andere kandidaatbestanden gekeken. Daar kwamen alle drie de duplicaten vandaan.
3. **Veel Amerikaanse en Britse statistiek:** vier honkbalvragen (`ripken-streak`, `cyyoung-wins`,
   `ryan-strikeouts`, `bonds-73`) en drie cricketvragen (`murali-800`, `lara-400`, `laker-19`). Alleen
   `ripken-streak` is voor iedereen voorstelbaar. De rest klopt, maar scoort plezier 2 of 3: niet gebruiken
   voor legendary en liever niet als uitkomst van een puzzel.
4. **Weinig plezier (2):** `mastermind-codes` (rekensom met de gegevens in de vraag), `sjoelen-pucks` (alleen
   voor Nederlandse spelers), `basketball-year` en `volleyball-year` (bij een jaartal zit bijna iedereen binnen
   5 procent), `cyyoung-wins`, `ryan-strikeouts`, `murali-800`, `lara-400` en `laker-19`.
5. **Niet samen plannen:** `monopoly-houses` en `monopoly-hotels` (zelfde zin in de bron); de drie vragen over
   de Tour van 1903; `arbroath-36` en `australia-31`; `wc1930-goals` en `wc2022-goals`; `basketball-year` en
   `volleyball-year`; `sotomayor-cm` en `powell-cm`; `monaco-laps` met `monaco-turns` en `monaco-length` uit
   wereld en techniek.
6. **Zelfde antwoord:** `fontaine-goals`, `wust-medals` en `wc1930-teams` (13); `alpe-bends` en
   `tour1903-finish` (21); `baseball-stitches` en de bestaande vraag over de breedte van een golfhole (108).
7. **Kan veranderen:** `centrecourt-seats` en `mcg-capacity` (bij een verbouwing), `oldcourse-bunkers` (als de
   baan wordt aangepast) en `monaco-laps` (als de wedstrijdafstand wijzigt). De records in dit bestand
   (Sotomayor, Powell, Cavendish, Phelps, Bjørgen, Wüst, Hakuhō, Bonds, Ripken) staan met naam en vaak met
   jaartal in de vraag, dus die blijven kloppen als het record ooit sneuvelt.
8. **Eén soort bron:** alle 60 vragen leunen op Wikipedia. De getallen zijn gezien, maar niet tegen een tweede
   bron gelegd. Bij `oldcourse-bunkers` (een citaat van ESPN) en `centrecourt-seats` (alleen infobox) is een
   tweede bron het meest gewenst.
9. **Puzzel 8:** de vervangen shuttlevraag komt uit `wereld_techniek.json` en zit daar ook in
   `wereld-techniek-puzzel-10`. Wil je de vraag liever niet twee keer gebruiken, kies dan één van de twee puzzels.
10. **Nieuw duplicaat in een later bestand:** tijdens deze keuring kwamen `cultuur.json` en
    `geschiedenis_reizen.json` op `develop`. Die zijn hier niet gekeurd, maar bij een snelle vergelijking viel op
    dat `tour-de-france-1903-km` in `geschiedenis_reizen.json` hetzelfde feit is als `tour1903-km` in dit bestand
    (zelfde bron, antwoord 2.428). `tour1903-km` is hier goedgekeurd; keur de nieuwe af als duplicaat.
