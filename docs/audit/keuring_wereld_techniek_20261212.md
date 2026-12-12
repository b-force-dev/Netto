# Keuring kandidaatvragen wereld en techniek — 12 december 2026

Onafhankelijke keuring van `feiten/kandidaten/wereld_techniek.json`: 80 vragen en 10 puzzels over
"de gebouwde en bewegende wereld". Dit is het vervolg op `docs/audit/keuring_kandidaten_20261212.md`;
de werkwijze, de statussen en de vorm van het veld `keuring` zijn gelijk. Er is niets naar `main` gegaan
en niets in Supabase gewijzigd.

## Werkwijze

- Elke bron-URL is echt opgehaald en de tekst van de pagina is doorzocht op het antwoordgetal.
  Een vraag is alleen goedgekeurd als het getal op de geopende pagina is gezien. Het letterlijke
  brongetal staat per vraag in `keuring.brongetal`.
- Daarna is elke vraag getoetst aan de vraagregels van de eigenaar: geen hulpwoorden, geen bron of telwijze
  in de vraag, antwoord gelijk aan het brongetal, eenheid in de vraag, geen snel veranderende waarde zonder
  peildatum, geen heelal van miljoenen jaren, geen duplicaat.
- Duplicaten zijn gezocht in `data/`, `puzzels/`, `puzzels/legendary/`, `feiten/feitenbank.json` en de drie
  andere bestanden in `feiten/kandidaten/` (ruim 76.000 teksten doorzocht op naam en onderwerp).
  Hetzelfde feit in een andere eenheid (voet in plaats van meter, kilogram in plaats van ton) telt ook als duplicaat.
- Plezier is 1 tot 5: voorstelbaar, onzekere schaal, geen weggever, geen saaie statistiek. 5 is legendary-waardig.
- Bij een aangepaste vraag staat de oude tekst in `keuring.oud` en een korte uitleg in `explanation_nl` en `explanation_en`.

## Tellingen

| Oordeel | Aantal |
|---|---:|
| Goedgekeurd | 42 |
| Goedgekeurd na aanpassing | 19 |
| Afgekeurd | 19 |
| **Totaal** | **80** |

Per categorie:

| Categorie | Vragen | Goedgekeurd | Na aanpassing | Afgekeurd |
|---|---:|---:|---:|---:|
| Bouwwerken | 31 | 20 | 3 | 8 |
| Transport | 18 | 4 | 7 | 7 |
| Technologie | 14 | 6 | 4 | 4 |
| Geschiedenis | 1 | 1 | 0 | 0 |
| Sport | 12 | 9 | 3 | 0 |
| Geografie | 4 | 2 | 2 | 0 |

Plezier van de 61 bruikbare vragen (goedgekeurd, met of zonder aanpassing):

| Plezier | 5 | 4 | 3 | 2 | 1 |
|---|---:|---:|---:|---:|---:|
| Aantal | 6 | 21 | 25 | 9 | 0 |

Geen enkele vraag is op `onbevestigd` blijven staan.

## Bronnen

- De 80 vragen verwijzen naar 60 verschillende pagina's, allemaal op de Engelse Wikipedia.
  Alle pagina's gingen rechtstreeks open (HTTP 200) en zijn op 12 december 2026 doorzocht. Er was geen
  archiefkopie of andere bron nodig; `bron_geopend` is daarom overal `true`.
- **Bij 1 vraag stond het antwoord niet in de tekst van de pagina:** `versailles-rooms`. De pagina noemt
  ongeveer 2.300 kamers; 700 komt alleen in een voetnoot voor.
- **Bij 6 vragen noemt de pagina twee of meer verschillende getallen voor hetzelfde:** `louvre-works`
  (35.000 en 38.000), `spaceneedle-topfloor` (158 en 160 meter), `panama-length` (82 en 80 kilometer),
  `oasis-passengers` (5.606, 6.699 en 6.669), `modelt-production` (meer dan 15 miljoen en 14.689.525) en
  `pisa-height-cm` (55,86 en 56,67 meter). Deze zes zijn afgekeurd.
- **Bij 3 vragen is het antwoord volgens de eigen bron verouderd:** `corolla-sales` (50 miljoen in 2021, nu meer
  dan 54 miljoen), `indy-seats` (257.325 in 2004, nu ongeveer 235.000) en `birdsnest-capacity` (91.000 tijdens
  de Spelen, nu 80.000). De eerste is afgekeurd, de andere twee zijn omgezet naar een vraag met jaartal.
- Bij `concorde-speed` paste het getal niet bij de vraag: 2.179 km/u is in de bron de maximumsnelheid,
  niet de kruissnelheid (2.158).
- Vier getallen staan alleen in de infobox en niet in de lopende tekst: `eiffel-elevators`, `sagrada-capacity`,
  `monaco-turns` en `emma-length`. Ze zijn goedgekeurd, met een opmerking.
- De bronnotitie in het bestand zegt dat alles "op de genoemde bronpagina is gecontroleerd". Bij 11 van de 80
  vragen klopte dat niet met wat er op de pagina staat (de punten hierboven).

## De 10 beste vragen

| # | Id | Vraag (Engels) | Antwoord | Plezier |
|---:|---|---|---:|---:|
| 1 | `versailles-windows` | How many windows does the Palace of Versailles have? | 2.143 | 5 |
| 2 | `empire-windows` | How many windows does the Empire State Building have? | 6.514 | 5 |
| 3 | `louvre-panes` | How many glass panes make up the Louvre Pyramid? | 673 | 5 |
| 4 | `eiffel-parts` | How many individual iron parts make up the Eiffel Tower? | 18.038 | 5 |
| 5 | `indy-seats` | How many seats did a journalist count at the Indianapolis Motor Speedway in 2004? | 257.325 | 5 |
| 6 | `ingenuity-mass-g` | How much does the Ingenuity helicopter weigh, in grams? | 1.800 | 5 |
| 7 | `burj-manhours` | How many man-hours did the construction of the Burj Khalifa take? | 22.000.000 | 4 |
| 8 | `hindenburg-length` | How long was the Hindenburg airship, in metres? | 245 | 4 |
| 9 | `ulm-steps` | How many steps lead to the top of Ulm Minster? | 768 | 4 |
| 10 | `badminton-feathers` | How many feathers are on a standard badminton shuttlecock? | 16 | 4 |

Ook sterk (plezier 4): `burj-concrete`, `cologne-steps`, `eiffel-bulbs`, `versailles-chimneys`, `versailles-staircases`, `christ-weight`, `pyramid-base-cm`, `stpauls-steps`, `titanic-people`, `evergiven-teu`, `an225-mtow`, `a380-wingspan-cm`, `jwst-mirror-cm`, `curiosity-mass`, `sputnik-mass-g`, `hadrian-length`, `londoneye-capsules`.

## Alle afgekeurde vragen

19 vragen zijn afgekeurd.

| Id | Vraag (Nederlands) | Antwoord | Brongetal | Reden |
|---|---|---:|---|---|
| `pisa-height-cm` | Hoe hoog is de Scheve Toren van Pisa, in centimeter? | 5.586 | 55.86 metres (183 feet 3 inches) on the low side and 56.67 m on the high side | Duplicaat: in puzzels/legendary/selectie_ronde2.json staat al 'Hoeveel meter hoog is de Scheve Toren van Pisa?' met antwoord 56. Dit is hetzelfde feit in een andere eenheid. De bron noemt bovendien twee hoogtes (55,86 meter aan de lage en 56,67 meter aan de hoge kant), dus zonder 'aan de lage kant' is de vraag niet eenduidig. |
| `willis-height` | Hoe hoog is de Willis Tower ongeveer, in meter? | 442 | 1,451 ft (442 m); tekst: 1,451-foot (442.3 m) | Duplicaat: in puzzels/legendary/selectie_ronde2.json staat al 'Hoeveel meter hoog is de Willis Tower in Chicago tot aan het dak?' met antwoord 442. De vraag bevatte ook het hulpwoord 'about/ongeveer'. |
| `cologne-height` | Hoe hoog zijn de torens van de Dom van Keulen, in meter? | 157 | 157 m (515 ft); infobox 157.4 m | Duplicaat: in puzzels/legendary/selectie_ronde2.json staat al 'How tall is Cologne Cathedral, in metres?' met antwoord 157. |
| `versailles-rooms` | Hoeveel kamers heeft het Paleis van Versailles? | 700 | contains roughly 2,300 rooms; 700 staat alleen in een voetnoot (Ayers 2004, also includes 700 rooms) | Het antwoord klopt niet met de bron: de pagina noemt in de tekst ongeveer 2.300 kamers. Het getal 700 komt alleen voor in een voetnoot. Twee zo verschillende tellingen maken de vraag onbruikbaar. |
| `louvre-works` | Hoeveel kunstwerken zijn er tentoongesteld in het Louvre? | 35.000 | displays 35,000 works of art (twee keer); elders: approximately 38,000 objects ... are being exhibited | De bron spreekt zichzelf tegen: 35.000 tentoongestelde kunstwerken in de ene alinea en ongeveer 38.000 tentoongestelde objecten in de andere. Het aantal wisselt bovendien per jaar. |
| `rushmore-face-ft` | Hoe hoog zijn de gebeeldhouwde gezichten op Mount Rushmore, in voet? | 60 | 60-foot-tall (18 m) depictions of the heads | Duplicaat: in puzzels/legendary/selectie_ronde2.json staat al 'Hoeveel meter hoog is elk presidentenhoofd op Mount Rushmore?' met antwoord 18. Dit is hetzelfde feit in voet. |
| `spaceneedle-topfloor` | Hoe hoog ligt het uitkijkplatform van de Space Needle, in meter? | 158 | infobox: Top floor 518 ft (158 m); tekst: observation deck 520 ft (160 m) above ground | Het antwoord past niet bij de vraag: 158 meter is in de bron de 'top floor', terwijl de pagina voor het uitkijkplatform 520 voet (160 meter) noemt. Twee getallen voor bijna hetzelfde; niet eenduidig. |
| `chrysler-height-ft` | Hoe hoog is het Chrysler Building, inclusief de spits, in voet? | 1.046 | 1,046 ft (319 m) | Duplicaat: in puzzels/legendary/selectie_ronde2.json staat al 'Hoeveel meter hoog is het Chrysler Building inclusief spits?' met antwoord 319. Dit is hetzelfde feit in voet. |
| `titanic-lifeboats` | Hoeveel reddingsboten had de Titanic? | 20 | the ship was equipped with twenty lifeboats; infobox: Lifeboats: 20 | Duplicaat: 'How many lifeboats did the Titanic carry?' met antwoord 20 staat al in puzzels/daily_selectie_20260927.json. |
| `oasis-gt` | Wat is de bruto tonnage van de Oasis of the Seas? | 226.838 | Tonnage: 226,838 GT; at launch 225,282 | Getal staat op de pagina, maar bruto tonnage is een rekenmaat voor de inhoud van een schip en geen gewicht. Geen speler kan zich er iets bij voorstellen; de eenheid staat ook niet in de vraag. Het getal is in 2019 nog veranderd (was 225.282). |
| `oasis-passengers` | Hoeveel passagiers kan de Oasis of the Seas vervoeren bij dubbele bezetting? | 5.606 | Capacity: 5,606 passengers at double occupancy, 6,699 maximum; tekst: capacity record of carrying 6,669 passengers | De vraag kan niet zonder de telwijze 'bij dubbele bezetting'. De bron geeft drie verschillende aantallen (5.606, 6.699 en 6.669). |
| `evergiven-gt` | Wat is de bruto tonnage van de Ever Given? | 220.940 | gross tonnage of 220,940 | Getal staat op de pagina, maar bruto tonnage is een rekenmaat en geen gewicht. Niet voorstelbaar; de eenheid staat ook niet in de vraag. |
| `concorde-speed` | Hoe hoog was de maximale kruissnelheid van de Concorde, in kilometer per uur? | 2.179 | Maximum speed: 1,177 kn (2,179 km/h); Cruise speed: 1,165 kn (2,158 km/h) | Duplicaat: 'Hoeveel kilometer per uur kon de Concorde halen?' met antwoord 2179 staat al in puzzels/library_selectie_20260927.json. De kandidaat noemde 2.179 bovendien 'maximale kruissnelheid', terwijl de bron dat de maximumsnelheid noemt (kruissnelheid 2.158). |
| `hubble-length-cm` | Hoe lang is de Hubble-ruimtetelescoop, in centimeter? | 1.320 | Dimensions: 13.2 m × 4.2 m (43 ft × 14 ft) | Duplicaat: in puzzels/legendary/selectie_ronde2.json staat al 'Hoeveel meter lang is de Hubble-ruimtetelescoop?' met antwoord 13. Dit is hetzelfde feit in centimeters. |
| `iss-mass` | Wat is de lege massa van het internationale ruimtestation ISS, in kilogram? | 419.725 | Mass: 419,725 kg (925,335 lb) empty; 450,000 kg with docked spacecraft and propellant | Duplicaat: in puzzels/legendary/selectie_ronde2.json staat al 'Hoeveel ton weegt het internationale ruimtestation?' met antwoord 420. Dit is hetzelfde feit in kilogram. 'Lege massa' is bovendien een telwijze en het getal verandert als er modules bij komen. |
| `gps-satellites` | Hoeveel satellieten telt de operationele gps-constellatie? | 31 | infobox: Current usable satellites: 31 operational (last update April 25, 2026); tekst: As of February 2019, there are 31 satellites; nominal 24 | Snel veranderende waarde: het aantal werkende gps-satellieten wisselt bij elke lancering en buitengebruikstelling. De pagina noemt zelf drie peildata en ook het ontwerpaantal 24. Niet geschikt als vaste vraag. |
| `panama-length` | Hoe lang is het Panamakanaal, in kilometer? | 82 | artificial 82-kilometer (51-mile) waterway; verderop: the total length of the canal is 80 km (50 mi) | Duplicaat: 'How many kilometres long is the Panama Canal?' met antwoord 82 staat al in puzzels/daily_selectie_20260927.json. De bron noemt bovendien twee lengtes: 82 kilometer in de inleiding en 80 kilometer verderop. |
| `corolla-sales` | Hoeveel Toyota Corolla's zijn er wereldwijd verkocht? | 50.000.000 | Toyota reached the milestone of 50 million Corollas sold ... in 2021, and has sold over 54 million units as of early 2026 | Snel veranderende waarde: 50 miljoen was de mijlpaal van 2021; dezelfde pagina noemt al meer dan 54 miljoen begin 2026. Het antwoord is dus verouderd en er is geen vast brongetal. |
| `modelt-production` | Hoeveel Ford Model T's zijn er geproduceerd? | 15.000.000 | over 15 million sold; More than 15 million Model Ts were manufactured; The above tally includes a total of 14,689,525 vehicles | Geen exact brongetal: de pagina zegt 'meer dan 15 miljoen', maar telt in de eigen tabel 14.689.525 auto's. Het ronde antwoord 15.000.000 staat zo nergens als totaal. |

Samengevat naar reden:

- **Duplicaat van een bestaande vraag (10):** `pisa-height-cm`, `willis-height`, `cologne-height`, `rushmore-face-ft`,
  `chrysler-height-ft`, `hubble-length-cm` en `iss-mass` (alle zeven staan al in legendary ronde 2),
  `titanic-lifeboats` en `panama-length` (daily-selectie) en `concorde-speed` (library-selectie).
- **Antwoord klopt niet met de bron of de bron spreekt zichzelf tegen (5):** `versailles-rooms`, `louvre-works`,
  `spaceneedle-topfloor`, `oasis-passengers`, `modelt-production`.
- **Snel veranderende waarde (2):** `gps-satellites`, `corolla-sales`.
- **Niet voorstelbaar (2):** `oasis-gt`, `evergiven-gt` (bruto tonnage).

## Aanpassingen

19 vragen zijn goedgekeurd na aanpassing. De oude tekst staat per vraag in `keuring.oud`.

Antwoord gewijzigd:

| Id | Oud antwoord | Nieuw antwoord | Waarom |
|---|---:|---:|---|
| `pyramid-base-cm` | 23.033 | 230 | De vier zijden verschillen onderling 20 centimeter en de bron zegt zelf "about 230.3 metres". Een antwoord van 23.033 centimeter suggereert een precisie die er niet is. Vraag omgezet naar meters; antwoord 230. |
| `a380-wingspan-cm` | 7.975 | 80 | Getal staat op de pagina. Een spanwijdte in centimeters is gekunsteld; vraag omgezet naar meters, antwoord 80 (79,75). Dat past bij de bestaande vraag over de lengte van de A380 (72,72 wordt 73). |
| `concorde-length-cm` | 6.166 | 62 | Getal staat op de pagina. Een vliegtuiglengte in centimeters is gekunsteld; vraag omgezet naar meters, antwoord 62 (61,66). |
| `sputnik-mass-g` | 83.600 | 84 | Getal staat op de pagina. Een satelliet van ruim 80 kilo in grammen vragen is gekunsteld; vraag omgezet naar kilogram, antwoord 84 (83,6). |

Bij deze vier was de eenheid gekozen om een heel getal te krijgen (een piramide, twee vliegtuigen en een satelliet
in centimeters of grammen). Ze staan nu in de gewone eenheid; het exacte brongetal staat in de uitleg.
Waar de omrekening wel natuurlijk is (spiegel van 240 centimeter, helikopter van 1.800 gram, kogel van 7.260 gram)
is de vraag ongewijzigd goedgekeurd.

Tekst gewijzigd, antwoord gelijk:

| Id | Nieuwe vraag (Nederlands) | Waarom |
|---|---|---|
| `eiffel-bulbs` | Hoeveel flitslampen laten de Eiffeltoren 's nachts fonkelen? | Getal staat op de pagina, maar het gaat om de flitslampen van het fonkeleffect, niet om de gewone verlichting. 'Gloeilampen die de toren verlichten' klopte dus niet; vraag aangepast. |
| `louvre-panes` | Uit hoeveel glaspanelen bestaat de glazen piramide van het Louvre? | Getal staat op de pagina (twee keer: 603 + 70). De pagina noemt ook het hardnekkige gerucht van 666 panelen en een telling van 689 door het bureau van de architect; het Louvre zelf bevestigt 673. Alleen de Nederlandse spelfout 'glaspyramide' verbeterd. |
| `qm2-length` | Hoe lang is de Queen Mary 2, in meter? | Getal staat op de pagina. Hulpwoord 'about/ongeveer' uit de vraag gehaald. |
| `qm2-passengers` | Hoeveel passagiers had de Queen Mary 2 aan boord op haar eerste reis? | Getal staat op de pagina. 'Volgens het oorspronkelijke ontwerp' is een telwijze in de vraag. De pagina noemt hetzelfde getal ook als het aantal passagiers op de eerste reis; daar is de vraag op omgezet. |
| `evergiven-teu` | Hoeveel containers van twintig voet kan de Ever Given vervoeren? | Getal staat op de pagina. 'TEU' zegt de meeste spelers niets; vraag omgezet naar containers van twintig voet (dat is wat TEU betekent). |
| `an225-mtow` | Wat was het maximale startgewicht van de Antonov An-225, in ton? | Getal staat op de pagina. Het enige toestel is in 2022 vernield; de vraag staat nu in de verleden tijd. |
| `iridium-satellites` | Hoeveel actieve satellieten heeft het Iridium-netwerk nodig om de hele aarde te dekken? | Getal staat op de pagina, maar 'de oorspronkelijke constellatie' klopt niet: het oorspronkelijke plan was 77 satellieten (vandaar de naam Iridium). Vraag omgezet naar het aantal dat nodig is voor wereldwijde dekking; dat ligt vast door het ontwerp. |
| `ascii-characters` | Hoeveel tekens telt de ASCII-tekenset? | Getal staat op de pagina. 'Oorspronkelijke' uit de vraag gehaald. Weinig plezier: kennisvraag (2 tot de macht 7); wie het niet weet, kan nauwelijks schatten. |
| `qr-modules` | Hoeveel blokjes breed is de grootste QR-code? | Getal staat op de pagina. 'Modules' en '(versie 40)' zijn vaktaal; vraag omgezet naar blokjes, de versie staat nu in de uitleg. |
| `indy-seats` | Hoeveel zitplaatsen telde een journalist in 2004 op de Indianapolis Motor Speedway? | Getal staat op de pagina, maar volgens dezelfde pagina zijn er sinds 2013 nog naar schatting 235.000 zitplaatsen. 'Hoeveel zitplaatsen heeft' klopt dus niet meer. Vraag omgezet naar de telling van 2004; dat getal ligt vast en het verhaal is leuker. |
| `birdsnest-capacity` | Hoeveel toeschouwers konden er tijdens de Olympische Spelen van 2008 in het Nationaal Stadion van Peking (Vogelnest)? | Het antwoord 91.000 geldt alleen met de tijdelijke stoelen van de Spelen van 2008; nu is de capaciteit 80.000. Vraag omgezet naar de Spelen van 2008. |
| `berlubahn-stations` | Hoeveel stations heeft de Berlijnse U-Bahn? | Getal staat op de pagina. Het aantal kan veranderen als het net wordt uitgebreid; daarom een uitleg met peildatum toegevoegd. De vraag zelf is niet gewijzigd. |
| `basketball-court-length` | Hoe lang is een basketbalveld bij internationale wedstrijden, in meter? | 'Standaard basketbalveld' is niet eenduidig: internationaal is het veld 28 meter, in de NBA 28,65 meter (afgerond 29). Vraag toegespitst op internationale wedstrijden. |
| `berlin-districts` | Hoeveel stadsdelen heeft Berlijn? | Getal staat op de pagina. Het dubbele 'stadsdelen (districten)' uit de vraag gehaald. Weinig plezier: bestuurlijke indeling, kennisvraag. |
| `london-boroughs` | Hoeveel stadsdelen (boroughs) telt Londen, de City of London niet meegerekend? | Getal staat op de pagina. 'Hoeveel London boroughs zijn er?' was geen Nederlands, en zonder de City of London te noemen kan 33 ook goed zijn. Vraag aangepast. Weinig plezier: bestuurlijke indeling. Zelfde antwoord als de capsules van het London Eye. |

## Puzzels

Alle tien sommen kloppen rekenkundig. Anders dan bij de vorige keuring bevat geen enkele puzzel een afgeleide
rekenvraag: elke puzzel bestaat uit drie losse feiten met een eigen bron. Dat is goed. Maar in zes puzzels zit
een afgekeurde vraag (meestal een duplicaat), en de overige vier leunen op vragen met weinig plezier.
**Geen enkele puzzel haalt de tier legendary.**

Sterk = een goedgekeurde vraag met plezier 4 of 5. Drie sterk = legendary, twee = bijna, één = normaal.

| Puzzel | Som | Klopt | Sterke vragen | Tier | Oordeel | Opmerking |
|---|---|---|---:|---|---|---|
| `wereld-techniek-puzzel-01` | 177 + 82 = 259 | ja | 1 | geen | afgekeurd | Som klopt, maar de vraag over het Panamakanaal bestaat al in de vragenbank (antwoord 82) en de bron noemt ook 80 kilometer. Eén sterke vraag (St Paul's). Tekst van de QR-vraag bijgewerkt. |
| `wereld-techniek-puzzel-02` | 32 + 28 = 60 | ja | 1 | geen | afgekeurd | Som klopt, maar de Mount Rushmore-vraag is een duplicaat in voet van een bestaande vraag in meters (18). Eén sterke vraag (capsules van het London Eye). Tekst van de basketbalvraag bijgewerkt. |
| `wereld-techniek-puzzel-03` | 634 + 66 = 700 | ja | 0 | geen | afgekeurd | Som klopt alleen met 700 kamers, en dat getal klopt niet met de bron (ongeveer 2.300 kamers). Ook geen enkele sterke vraag. Tekst van de Iridium-vraag bijgewerkt. |
| `wereld-techniek-puzzel-04` | 768 + 32 = 800 | ja | 1 | normaal | goedgekeurd_na_aanpassing | Som klopt. Drie losse feiten met elk een eigen bron. Eén sterke vraag (treden in Ulm); de boroughs van Londen en de speer zijn gewoon. Tekst van de borough-vraag bijgewerkt. Tip: met de capsules van het London Eye (ook 32, plezier 4) in plaats van de boroughs wordt dit tier bijna. |
| `wereld-techniek-puzzel-05` | 20 + 5586 = 5606 | ja | 0 | geen | afgekeurd | Som klopt, maar twee van de drie vragen zijn afgekeurd: de hoogte van Pisa is een duplicaat en de passagiersvraag kan niet zonder telwijze. Geen sterke vraag. |
| `wereld-techniek-puzzel-06` | 40 + 117 = 157 | ja | 1 | geen | afgekeurd | Som klopt, maar de hoogte van de Dom van Keulen bestaat al in legendary ronde 2 (157). Eén sterke vraag (Muur van Hadrianus). |
| `wereld-techniek-puzzel-07` | 345 + 290 = 635 | ja | 1 | normaal | goedgekeurd_na_aanpassing | Som klopt. Drie losse feiten met elk een eigen bron. Eén sterke vraag (Christusbeeld). 'Ongeveer' uit de Queen Mary-vraag gehaald. |
| `wereld-techniek-puzzel-08` | 650 + 23 = 673 | ja | 2 | bijna | goedgekeurd_na_aanpassing | Som klopt. Drie losse feiten met elk een eigen bron. Twee sterke vragen (Webb-spiegel en glaspanelen); de districten van Wenen zijn gewoon. Alleen de spelling van de Louvre-vraag verbeterd. |
| `wereld-techniek-puzzel-09` | 12 × 20 = 240 | ja | 0 | geen | afgekeurd | Som klopt, maar de vraag over de reddingsboten van de Titanic bestaat al in de vragenbank (antwoord 20). Geen sterke vraag. Tekst van de Berlijn-vraag bijgewerkt. |
| `wereld-techniek-puzzel-10` | 8 × 16 = 128 | ja | 1 | normaal | goedgekeurd_na_aanpassing | Som klopt. Drie losse feiten met elk een eigen bron. Eén sterke vraag (veren van de shuttle); liften en ASCII scoren laag. 'Oorspronkelijke' uit de ASCII-vraag gehaald. |

Uitkomst: 0 legendary, 1 bijna, 3 normaal, 6 afgekeurd.

Advies voor nieuwe puzzels. Met alleen goedgekeurde vragen van plezier 4 of hoger, elk uit een andere bron,
kloppen deze sommen al (niet toegevoegd aan het bestand; dat is aan de puzzelmaker):

| Som | Vraag A | Vraag B | Vraag C | Tier |
|---|---|---|---|---|
| 533 + 117 = 650 | `cologne-steps` (treden Dom van Keulen) | `hadrian-length` (kilometer Muur van Hadrianus) | `jwst-mirror-cm` (centimeter Webb-spiegel) | legendary |
| 259 + 640 = 899 | `stpauls-steps` (treden St Paul's) | `an225-mtow` (ton startgewicht An-225) | `curiosity-mass` (kilogram Curiosity) | legendary |
| 768 + 32 = 800 | `ulm-steps` (treden Ulm) | `londoneye-capsules` (capsules London Eye) | `javelin-weight` (gram speer) | bijna |

## Controles

| Controle | Uitkomst |
|---|---|
| `node tests/daily-reliability.cjs` | geslaagd |
| `node tests/daily-server.cjs` | geslaagd |
| `python tools/controleer_feitenbank.py` | OK, 376 feiten. Dit script leest alleen `feiten/feitenbank.json`, niet de kandidaatbestanden. |
| `python tools/controleer_puzzels.py` | ALLES IN ORDE. Dit script leest de gegenereerde puzzels in `data/`, niet de kandidaatpuzzels. |
| `feiten/kandidaten/wereld_techniek.json` | geldig JSON; alle 80 vragen en 10 puzzels hebben een veld `keuring` |
| Hulpwoorden | geen enkele bruikbare vraag bevat nog ongeveer, minstens, circa, afgerond, ruwweg, volgens, officieel, oorspronkelijk, about, roughly, approximately, around, at least, rounded, according to of original |
| Sommen | alle tien opnieuw uitgerekend met de antwoorden uit het bestand |

## Aandachtspunten voor de eigenaar

1. **Duplicaten:** tien van de negentien afkeuringen zijn vragen die al in de vragenbank staan, vooral in
   legendary ronde 2 (hoogtes van bekende gebouwen). De maker van dit bestand heeft daar niet op gecontroleerd.
2. **Bestaande vraag nakijken:** de Panamakanaal-vraag in de daily-selectie heeft antwoord 82. De Wikipedia-pagina
   noemt 82 kilometer in de inleiding en 80 kilometer verderop.
3. **Eenheden:** bij `a380-wingspan-cm`, `concorde-length-cm`, `sputnik-mass-g` en `pyramid-base-cm` is de vraag
   omgezet naar meters of kilogram en is het antwoord een heel getal geworden (79,75 wordt 80). Wil je liever het
   exacte getal in centimeters of grammen houden, dan staat de oude versie in `keuring.oud`.
4. **Niet samen plannen:** `shotput-weight` en `hammer-weight` (beide 7.260); `londoneye-capsules` en
   `london-boroughs` (beide 32); `londoneye-height` en `londoneye-diameter`; de drie Versailles-vragen (zelfde zin
   in de bron); `eiffel-parts` en de bestaande vraag over de klinknagels.
5. **Kan veranderen:** `berlubahn-stations` (peildatum staat in de uitleg), `sagrada-capacity` (de kerk is nog in
   aanbouw), `eiffel-elevators` en `monaco-length` (het circuit is in 2015 drie meter korter geworden).
6. **Weinig plezier:** de vier stadsindelingen (Parijs, Berlijn, Wenen, Londen), ASCII, megawatt van de
   Drieklovendam, de diameter van het London Eye, de liften van de Eiffeltoren en het gewicht van de slingerkogel
   kloppen, maar zijn kennisvragen of bijna-herhalingen. Niet gebruiken voor legendary.
7. **Eén soort bron:** alle 80 vragen leunen op de Engelse Wikipedia. De getallen zijn gezien, maar niet tegen een
   tweede bron gelegd. Bij `titanic-people` (2.207) en `flatiron-floors` (22) noemen andere bronnen andere getallen;
   zet de telwijze daar in de uitleg.
