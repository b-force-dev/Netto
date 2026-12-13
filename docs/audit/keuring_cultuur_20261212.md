# Keuring kandidaatvragen cultuur — 12 december 2026

Onafhankelijke keuring van `feiten/kandidaten/cultuur.json`: 60 vragen en 8 puzzels over
"muziek, film, kunst en boeken". Dit is het vervolg op `docs/audit/keuring_wereld_techniek_20261212.md`;
de werkwijze, de statussen en de vorm van het veld `keuring` zijn gelijk. Er is niets naar `main` gegaan
en niets in Supabase gewijzigd.

## Werkwijze

- Elke bron-URL is echt opgehaald en de tekst van de pagina is doorzocht op het antwoordgetal en op andere
  getallen voor hetzelfde feit. Een vraag is alleen goedgekeurd als het getal op de geopende pagina is gezien.
  Het letterlijke brongetal staat per vraag in `keuring.brongetal`.
- Daarna is elke vraag getoetst aan de vraagregels van de eigenaar: geen hulpwoorden, geen bron of telwijze
  in de vraag, antwoord gelijk aan het brongetal, eenheid in de vraag, geen snel veranderende waarde,
  geen aarde of heelal van miljoenen jaren, geen duplicaat.
- Duplicaten zijn gezocht in `data/`, `puzzels/`, `puzzels/legendary/`, `feiten/feitenbank.json` en de
  andere bestanden in `feiten/kandidaten/`, op naam en onderwerp van elke vraag.
- Plezier is 1 tot 5: voorstelbaar, onzekere schaal, geen weggever, geen saaie statistiek. 5 is legendary-waardig.
- Bij een aangepaste vraag staat de oude tekst in `keuring.oud`.

## Tellingen

| Oordeel | Aantal |
|---|---:|
| Goedgekeurd | 39 |
| Goedgekeurd na aanpassing | 11 |
| Afgekeurd | 10 |
| **Totaal** | **60** |

Per categorie:

| Categorie | Vragen | Goedgekeurd | Na aanpassing | Afgekeurd |
|---|---:|---:|---:|---:|
| Muziek | 15 | 11 | 4 | 0 |
| Film | 10 | 5 | 2 | 3 |
| Boeken | 26 | 17 | 3 | 6 |
| Kunst | 9 | 6 | 2 | 1 |

Plezier van de 50 bruikbare vragen (goedgekeurd, met of zonder aanpassing):

| Plezier | 5 | 4 | 3 | 2 | 1 |
|---|---:|---:|---:|---:|---:|
| Aantal | 2 | 18 | 20 | 10 | 0 |

Geen enkele vraag is op `onbevestigd` blijven staan.

## Bronnen

- De 60 vragen verwijzen naar 55 verschillende pagina's, allemaal op de Engelse Wikipedia.
  Alle pagina's gingen rechtstreeks open (HTTP 200) en zijn op 12 december 2026 doorzocht. Er was geen
  archiefkopie of andere bron nodig; `bron_geopend` is daarom overal `true`.
- Elk antwoordgetal is op de pagina gevonden. Bij 8 vragen klopte de bewering "gecontroleerd op de bronpagina"
  toch niet met wat de pagina als geheel zegt (de punten hieronder).
- **Bij 5 vragen noemt de pagina twee of meer verschillende getallen voor hetzelfde:**
  `russian-ark-take-minutes` (87, 90 en 96 minuten), `oed-second-edition-entries` (291.500 en 290.500),
  `kangxi-characters` (47.043, 47.035 en 49.030), `british-museum-collection` (8 miljoen, meer dan 13 miljoen en
  8 plus 6 miljoen) en `psycho-1960-budget` (806.947 en 807.000 dollar). De eerste vier zijn afgekeurd; bij Psycho
  is het antwoord het exacte getal geworden.
- **Bij 3 vragen paste het getal niet goed bij de vraag:** `hollywood-sign-length-feet` (450 voet hoort in de tekst
  bij het oude bord HOLLYWOODLAND; afgekeurd), `albert-hall-seats` (5.272 is het toegestane aantal mensen, met de
  staanplaatsen erbij; vraag aangepast) en `faberge-imperial-eggs` (50 geleverd, 52 gemaakt; vraag aangepast).
- **De drie twijfelgevallen die de zoeker zelf noemde:**
  - `stradivari-instruments` (1.116): de bron zegt "It is estimated". Goedgekeurd, want de pagina noemt geen ander
    totaal en de uitleg zegt dat het een schatting is.
  - `rosetta-stone-kg` (760): de bron zegt "approximately 760 kilograms". Goedgekeurd, met een zin in de uitleg
    dat het een benadering is. Een speler schat hier in honderden kilo's; de vraag blijft eerlijk.
  - `british-museum-collection` (8 miljoen): afgekeurd. Niet omdat het getal rond is, maar omdat dezelfde pagina
    verderop meer dan 13 miljoen noemt.
- Ook met een voorbehoud in de bron, maar goedgekeurd: `rijksmuseum-objects-on-display` ("Around 8,000" op de tweede
  plek), `satie-vexations-repeats` ("may not have been Satie's intention") en `iliad-lines` ("in its standard edition").
- Drie getallen staan alleen in de infobox en niet in de lopende tekst: `hollywood-bowl-capacity`,
  `school-of-athens-width-cm` en `las-meninas-width-cm`. Ze zijn goedgekeurd, met een opmerking.
- **Duplicaten: geen.** De vragenbank heeft wel andere vragen over dezelfde onderwerpen: de 24 boeken van de Ilias
  en de Odyssee, de 34 zangen van Dantes Inferno, de dakpanelen en de hoogte van het Sydney Opera House, de 88 toetsen
  van een piano, de hoofdstukken van The Hobbit en Alice, de maten van de Mona Lisa en de Rembrandts van het Rijksmuseum.
  Dat zijn andere feiten, maar plan ze niet samen met de nieuwe vraag.
- **Christelijke regel:** geen enkele vraag gaat over de ouderdom van de aarde of het heelal.

## De 10 beste vragen

| # | Id | Vraag (Engels) | Antwoord | Plezier |
|---:|---|---|---:|---:|
| 1 | `cage-aslsp-years` | For how many years is John Cage's organ piece Organ²/ASLSP planned to be performed in Halberstadt, Germany? | 639 | 5 |
| 2 | `peanuts-strips` | How many Peanuts comic strips did Charles M. Schulz draw? | 17.897 | 5 |
| 3 | `toy-story-frames` | How many frames of animation did the first Toy Story (1995) need? | 114.240 | 4 |
| 4 | `albert-hall-organ-pipes` | How many pipes does the Grand Organ of the Royal Albert Hall in London have? | 9.997 | 4 |
| 5 | `harry-potter-first-print-run` | How many copies were in the first print run of Harry Potter and the Philosopher's Stone (1997)? | 500 | 4 |
| 6 | `last-supper-width-cm` | How wide is Leonardo da Vinci's wall painting The Last Supper in Milan, in centimetres? | 880 | 4 |
| 7 | `logistics-film-hours` | How many hours long is Logistics (2012), the longest film ever made? | 857 | 4 |
| 8 | `first-oscars-attendees` | How many people attended the very first Academy Awards dinner in 1929? | 270 | 4 |
| 9 | `klencke-atlas-height-cm` | How tall is the Klencke Atlas, one of the world's largest atlases, in centimetres? | 175 | 4 |
| 10 | `bohemian-rhapsody-overdubs` | How many separate vocal recordings were layered to create the choir effect in Queen's Bohemian Rhapsody? | 180 | 4 |

Ook sterk (plezier 4): `octobass-length-cm`, `stalacpipe-stalactites`, `satie-vexations-repeats`, `stradivari-instruments`, `tsar-bell-kg`, `star-wars-1977-budget`, `codex-gigas-length-cm`, `hobbit-first-print-run`, `rosetta-stone-kg`, `faberge-imperial-eggs`.

## Alle afgekeurde vragen

10 vragen zijn afgekeurd.

| Id | Vraag (Nederlands) | Antwoord | Brongetal | Reden |
|---|---|---:|---|---|
| `russian-ark-take-minutes` | Hoeveel minuten duurt de ene ononderbroken opname van de film Russian Ark (2002)? | 87 | a one-take single 87-minute Steadicam sequence shot; verderop: the film was completed at 90 minutes; infobox: Running time 96 minutes | De bron noemt drie getallen voor bijna hetzelfde: een opname van 87 minuten, een film die na 90 minuten klaar was en een speelduur van 96 minuten. Niet eenduidig. Het is bovendien gewoon de lengte van een film die weinig spelers kennen. |
| `titanic-film-tank-gallons` | Hoeveel Amerikaanse gallons water bevatte de horizontank die voor de film Titanic (1997) werd gebouwd? | 17.000.000 | A horizon tank of 17 million US gallons (64 million litres) was built | Getal staat op de pagina, maar niet voorstelbaar: bijna geen speler buiten de Verenigde Staten heeft een beeld bij Amerikaanse gallons, en ook in liters (64 miljoen) kan niemand zo'n tank schatten. Het is bovendien een rond getal. |
| `hollywood-sign-length-feet` | Hoe lang is het Hollywood-bord in Los Angeles, in voet? | 450 | infobox: Size 45 ft (13.7 m) tall, 450 ft (137.2 m) long; tekst: spelled out "HOLLYWOODLAND" in 50-foot-tall (15.2 m) white uppercase letters in a word 450 feet (137.2 m) long | Het antwoord past niet bij de vraag: in de tekst hoort 450 voet bij het oude bord HOLLYWOODLAND van dertien letters uit 1923. Het bord van nu heeft negen letters; de infobox noemt toch 450 voet, en de tekst bevestigt dat nergens voor het huidige bord. Niet eenduidig, en de eenheid voet zegt de meeste spelers weinig. |
| `aeneid-lines` | Hoeveel regels heeft de Aeneis van Vergilius? | 9.896 | the Aeneid comprises 9,896 lines in dactylic hexameter; infobox: Lines 9,896 | Getal staat op de pagina, maar niet voorstelbaar: de meeste spelers kennen de Aeneis niet en hebben geen houvast voor een aantal versregels. Het is bovendien de vierde vraag van precies dit soort. |
| `kalevala-verses` | Hoeveel verzen heeft de versie uit 1849 van het Finse epos Kalevala? | 22.795 | The version most commonly known today was first published in 1849 and consists of 22,795 verses; Old Kalevala (1835): 12,078 verses; verkorte uitgave (1862): 9,732 verses | Niet voorstelbaar: bijna geen speler buiten Finland kent de Kalevala. De vraag kan ook niet zonder 'de versie uit 1849', want de pagina noemt drie versies met elk een ander aantal verzen (12.078, 22.795 en 9.732). |
| `beowulf-lines` | Hoeveel regels heeft het Oudengelse gedicht Beowulf? | 3.182 | consisting of 3,182 alliterative lines; infobox: Length c. 3182 lines | Niet voorstelbaar: weinig spelers kennen Beowulf en een aantal versregels zegt hun niets. De infobox zet er zelf "c." (ongeveer) voor. |
| `artamene-words` | Hoeveel woorden telt de zeventiende-eeuwse Franse roman Artamène ofwel Cyrus de Grote? | 1.954.300 | At 1,954,300 words, it is considered one of the longest novels ever published; infobox: Pages 13,095 | Niet voorstelbaar: niemand kent deze roman en bijna niemand heeft een beeld bij een aantal woorden. Het getal is één telling uit één bron en ziet er nauwkeuriger uit dan het is. Het aantal bladzijden uit de infobox (13.095) zou een betere vraag zijn, maar dat is een nieuwe vraag. |
| `kangxi-characters` | Hoeveel verschillende tekenvermeldingen bevat het Kangxi-woordenboek van Chinese tekens? | 47.035 | The supplemented dictionary contains 47,035 distinct character entries, in addition to 1,995 graphical variants, giving a total of 49,030 different characters; inleiding: containing 47,043 character entries | De bron noemt drie getallen: 47.043 in de inleiding, 47.035 'distinct character entries' verderop en 49.030 tekens in totaal. De vraag kan niet zonder de telwijze 'verschillende tekenvermeldingen'. Niet eenduidig. |
| `oed-second-edition-entries` | Hoeveel trefwoorden bevatte de gedrukte tweede uitgave (1989) van de Oxford English Dictionary? | 291.500 | printed in 20 volumes, comprising 291,500 entries in 21,730 pages; verderop: with 21,730 pages, 290,500 entries, and 59 million words of text | De bron spreekt zichzelf tegen: 291.500 trefwoorden in de inleiding en 290.500 trefwoorden verderop, voor dezelfde uitgave. De vraag heeft ook veel uitleg nodig (gedrukt, tweede uitgave, 1989). |
| `british-museum-collection` | Hoeveel voorwerpen telt de vaste collectie van het British Museum in Londen? | 8.000.000 | Its permanent collection of eight million artefacts; infobox: Approx. 8 million objects; verderop: has grown to over 13 million objects at the British Museum; the eight million objects ... were further expanded by the addition of six million objects | De bron spreekt zichzelf tegen: acht miljoen in de inleiding, "ongeveer 8 miljoen" in de infobox, maar verderop meer dan 13 miljoen en acht plus zes miljoen. Een collectie van miljoenen voorwerpen is ook niet voorstelbaar. |

Samengevat naar reden:

- **De bron spreekt zichzelf tegen of het getal past niet bij de vraag (5):** `russian-ark-take-minutes`,
  `hollywood-sign-length-feet`, `kangxi-characters`, `oed-second-edition-entries`, `british-museum-collection`.
- **Niet voorstelbaar (5):** `aeneid-lines`, `kalevala-verses`, `beowulf-lines` (versregels van een werk dat weinig
  spelers kennen), `artamene-words` (woorden in een onbekende roman) en `titanic-film-tank-gallons` (Amerikaanse gallons).

### De boekvragen

Er zitten 26 boekvragen in het bestand; 6 zijn afgekeurd. Bij de zes vragen over versregels is deze lijn getrokken:

- **Afgekeurd:** Aeneis, Kalevala en Beowulf. De meeste spelers kennen het werk niet en hebben dan geen enkel houvast.
- **Goedgekeurd met plezier 2:** Ilias, Odyssee en Goddelijke Komedie. Bijna iedereen kent de titel en weet dat het een
  heel lang gedicht is. Het blijven droge vragen: niet voor legendary, en hooguit één van de drie gebruiken.

De sterke boekvragen gaan niet over tekst maar over dingen die je voor je ziet: de Peanuts-stripjes, de eerste oplages
van The Hobbit en Harry Potter, de atlas zo groot als een mens en het handschrift van bijna een meter.

## Aanpassingen

11 vragen zijn goedgekeurd na aanpassing. De oude tekst staat per vraag in `keuring.oud`.

Antwoord gewijzigd:

| Id | Oud antwoord | Nieuw antwoord | Waarom |
|---|---:|---:|---|
| `psycho-1960-budget` | 807.000 | 806.947 | De pagina noemt twee getallen: 806.947 dollar in de inleiding en het afgeronde 807.000 dollar verderop. Het antwoord moet het exacte brongetal zijn. Antwoord gewijzigd van 807.000 naar 806.947; uitleg toegevoegd. |

Tekst gewijzigd, antwoord gelijk:

| Id | Nieuwe vraag (Nederlands) | Waarom |
|---|---|---|
| `octobass-length-cm` | Hoe lang is de octobas, de reuzencontrabas in het Musée de la Musique in Parijs, in centimeter? | Getal staat op de pagina (3,48 meter; centimeters zijn hier een gewone eenheid). Weinig spelers weten wat een octobas is. Daarom staat nu in de vraag dat het een reuzencontrabas is; 'van Vuillaume' staat in de uitleg. |
| `albert-hall-seats` | Hoeveel mensen mogen er tegelijk in de Royal Albert Hall in Londen? | Getal staat op de pagina, maar die noemt het op de ene plek 'seating capacity' en op de andere 'maximum permitted capacity ... including standing in the Gallery'. Het zijn dus niet alleen zitplaatsen. Vraag omgezet naar het aantal mensen dat erin mag; uitleg toegevoegd. |
| `cage-aslsp-years` | Hoeveel jaar moet de uitvoering van John Cages orgelstuk Organ²/ASLSP in Halberstadt in Duitsland duren? | Getal staat op de pagina; de uitvoering begon in 2001 en eindigt in 2640. Alleen de Nederlandse zin verbeterd ('is ... gepland' liep niet). Beste vraag van het bestand. |
| `bohemian-rhapsody-overdubs` | Hoeveel losse zangopnames zijn over elkaar gelegd voor het kooreffect in Bohemian Rhapsody van Queen? | Getal staat twee keer op de pagina. 'Overdubs in sommige delen' is vaktaal en vaag. De pagina zegt ook dat het kooreffect uit 180 losse zangopnames bestaat; daar is de vraag op omgezet. |
| `logistics-film-hours` | Hoeveel uur duurt Logistics (2012), de langste film ooit gemaakt? | Getal staat op de pagina. Zonder hint denkt een speler aan een gewone film van twee uur. Daarom staat nu in de vraag dat het de langste film ooit is; 'Zweedse' staat in de uitleg. |
| `johnson-dictionary-words` | Hoeveel trefwoorden telt het Engelse woordenboek van Samuel Johnson uit 1755? | Getal staat op de pagina. 'Word list of the first edition' is een telwijze in de vraag. De uitgave is nu aangeduid met het jaartal 1755; de rest staat in de uitleg. Samuel Johnson is buiten Engeland weinig bekend, maar woorden in een woordenboek zijn goed voorstelbaar. |
| `codex-gigas-length-cm` | Hoe lang is de Codex Gigas ('duivelsbijbel'), het grootste middeleeuwse handschrift ter wereld, in centimeter? | Getal staat twee keer op de pagina. Wie het boek niet kent, schat de maat van een gewoon boek. Daarom staat nu in de vraag dat het het grootste middeleeuwse handschrift ter wereld is. |
| `faberge-imperial-eggs` | Hoeveel keizerlijke paaseieren leverde Fabergé aan de Russische tsaren? | De pagina noemt 50 geleverde keizerlijke eieren, maar ook 52 eieren 'made for the imperial family' (twee zijn nooit afgeleverd) en 69 eieren in totaal. 'Maakte' is dus niet eenduidig; vraag omgezet naar 'leverde'. |

Alleen de uitleg aangevuld, vraag gelijk:

| Id | Vraag (Nederlands) | Waarom |
|---|---|---|
| `tintin-albums` | Uit hoeveel albums bestaat de reeks De avonturen van Kuifje van Hergé? | Getal staat op de pagina. Die noemt ook 23 voltooide albums: het 24e is onvoltooid en verscheen na de dood van Hergé. Daarom een uitleg toegevoegd; de vraag zelf is niet gewijzigd. Kennisvraag voor stripliefhebbers, weinig plezier. |
| `rosetta-stone-kg` | Hoe zwaar is de Steen van Rosetta in het British Museum, in kilogram? | Getal staat op de pagina, met "approximately" ervoor. Toch eerlijk: 760 is het enige gewicht dat de bron noemt en een speler schat hier in honderden kilo's. De vraag is niet gewijzigd; in de uitleg staat nu dat het een benadering is. |

## Puzzels

Alle acht sommen kloppen rekenkundig en in elke puzzel is de uitkomst een echte vraag met een eigen bron;
er zit geen afgeleide rekenvraag tussen. Dat is goed. Maar in drie puzzels is juist de uitkomst afgekeurd,
en één puzzel heeft geen enkele sterke vraag. **Geen enkele puzzel haalt de tier legendary.**

Sterk = een goedgekeurde vraag met plezier 4 of 5. Drie sterk = legendary, twee = bijna, één = normaal.

| Puzzel | Som | Klopt | Sterke vragen | Tier | Oordeel | Opmerking |
|---|---|---|---:|---|---|---|
| `cultuur-puzzel-01` | 840 + 276 = 1116 | ja | 2 | bijna | goedgekeurd | Som klopt. Drie losse feiten met elk een eigen bron. Twee sterke vragen (Satie en Stradivari); Las Meninas is gewoon. Let op: de uitkomst 1.116 is een schatting van onderzoekers. |
| `cultuur-puzzel-02` | 37 + 50 = 87 | ja | 1 | geen | afgekeurd | Som klopt, maar de uitkomst is afgekeurd: de bron noemt voor Russian Ark 87, 90 en 96 minuten. Eén sterke vraag (druipstenen). |
| `cultuur-puzzel-03` | 270 + 180 = 450 | ja | 2 | geen | afgekeurd | Som klopt, maar de uitkomst is afgekeurd: 450 voet hoort in de bron bij het oude bord HOLLYWOODLAND. Jammer, want de twee andere vragen zijn sterk (eerste Oscardiner en Bohemian Rhapsody). Tekst van de Queen-vraag bijgewerkt. |
| `cultuur-puzzel-04` | 1500 + 500 = 2000 | ja | 2 | bijna | goedgekeurd | Som klopt. Drie eerste oplages, elk met een eigen bron: een mooi thema. Twee sterke vragen (The Hobbit en Harry Potter); Alice is gewoon. Wel drie ronde getallen. |
| `cultuur-puzzel-05` | 97 + 760 = 857 | ja | 2 | bijna | goedgekeurd_na_aanpassing | Som klopt. Drie losse feiten met elk een eigen bron. Twee sterke vragen (Steen van Rosetta en Logistics); de vleugel is gewoon. Kwetsbaar: de bron noemt het gewicht van de steen 'approximately 760'. Tekst van de Logistics-vraag bijgewerkt. |
| `cultuur-puzzel-06` | 40 × 200000 = 8000000 | ja | 0 | geen | afgekeurd | Som klopt, maar de uitkomst is afgekeurd: de bron noemt voor het British Museum 8 miljoen, meer dan 13 miljoen en 8 plus 6 miljoen. Ook geen enkele sterke vraag. |
| `cultuur-puzzel-07` | 680 + 200 = 880 | ja | 1 | normaal | goedgekeurd | Som klopt. Drie losse feiten met elk een eigen bron. Eén sterke vraag (Het Laatste Avondmaal); het Book of Kells en het budget van Titanic zijn gewoon. |
| `cultuur-puzzel-08` | 66 − 56 = 10 | ja | 0 | geen | afgekeurd | Som klopt en alle drie de vragen zijn bruikbaar, maar er is geen enkele sterke vraag (drie keer normaal mag nooit). De uitkomst is bovendien een klein getal dat een onderdeel is van de andere Fabergé-vraag. |

Uitkomst: 0 legendary, 3 bijna, 1 normaal, 4 afgekeurd.

Advies voor nieuwe puzzels. Met alleen goedgekeurde vragen van plezier 4 of hoger, elk uit een andere bron,
kloppen deze sommen al. Elke vraag komt maar in één som voor. De vragen uit andere kandidaatbestanden zijn daar
al goedgekeurd (`wereld_techniek.json` en `natuur_wetenschap.json`). Niet toegevoegd aan het bestand; dat is aan
de puzzelmaker.

| Som | Vraag A | Vraag B | Vraag C | Tier |
|---|---|---|---|---|
| 639 + 11 = 650 | `cage-aslsp-years` (jaren orgelstuk van Cage) | `star-wars-1977-budget` (miljoen dollar Star Wars) | `jwst-mirror-cm` (centimeter Webb-spiegel, wereld_techniek) | legendary |
| 348 + 768 = 1116 | `octobass-length-cm` (centimeter octobas) | `ulm-steps` (treden Ulm, wereld_techniek) | `stradivari-instruments` (instrumenten van Stradivari) | legendary |
| 270 + 570 = 840 | `first-oscars-attendees` (gasten eerste Oscardiner) | `giraffe_height` (centimeter giraffe, natuur_wetenschap) | `satie-vexations-repeats` (herhalingen bij Satie) | legendary |
| 92 + 408 = 500 | `codex-gigas-length-cm` (centimeter Codex Gigas) | `wind_gust` (km/u sterkste windstoot, natuur_wetenschap) | `harry-potter-first-print-run` (eerste oplage Harry Potter) | legendary |
| 180 + 50 = 230 | `bohemian-rhapsody-overdubs` (zangopnames Queen) | `faberge-imperial-eggs` (keizerlijke paaseieren) | `pyramid-base-cm` (meter zijde piramide, wereld_techniek) | legendary |
| 175 + 585 = 760 | `klencke-atlas-height-cm` (centimeter Klencke Atlas) | `king_cobra` (centimeter koningscobra, natuur_wetenschap) | `rosetta-stone-kg` (kilogram Steen van Rosetta) | legendary |

Met alleen vragen uit dit bestand kunnen de twee sterke vragen van de afgekeurde puzzel 3 zo worden gered (tier bijna):

| Som | Vraag A | Vraag B | Vraag C | Tier |
|---|---|---|---|---|
| 270 + 500 = 770 | `first-oscars-attendees` | `harry-potter-first-print-run` | `school-of-athens-width-cm` (plezier 3) | bijna |
| 180 + 500 = 680 | `bohemian-rhapsody-overdubs` | `harry-potter-first-print-run` | `book-of-kells-pages` (plezier 3) | bijna |

Deze twee gebruiken allebei de oplage van Harry Potter; kies er één.

## Controles

| Controle | Uitkomst |
|---|---|
| `node tests/daily-reliability.cjs` | geslaagd |
| `node tests/daily-server.cjs` | geslaagd |
| `python tools/controleer_feitenbank.py` | OK, 376 feiten. Dit script leest alleen `feiten/feitenbank.json`, niet de kandidaatbestanden. |
| `python tools/controleer_puzzels.py` | ALLES IN ORDE. Dit script leest de gegenereerde puzzels in `data/`, niet de kandidaatpuzzels. |
| `feiten/kandidaten/cultuur.json` | geldig JSON; alle 60 vragen en 8 puzzels hebben een veld `keuring`; de vragen in de puzzels zijn gelijk aan de vragen in de lijst |
| Hulpwoorden | geen enkele bruikbare vraag bevat ongeveer, minstens, circa, afgerond, ruwweg, volgens, officieel, oorspronkelijk, geschat, about, roughly, approximately, around, at least, nearly, rounded, according to, original of estimated |
| Sommen | alle acht opnieuw uitgerekend met de antwoorden uit het bestand; ook de acht voorgestelde sommen zijn nagerekend |

## Aandachtspunten voor de eigenaar

1. **Schattingen in de bron:** `stradivari-instruments`, `rosetta-stone-kg` en `rijksmuseum-objects-on-display` zijn
   goedgekeurd terwijl de bron "estimated", "approximately" of "around" zegt. Wil je zulke vragen liever niet, keur
   deze drie dan af. Puzzel 1 (uitkomst Stradivari) en puzzel 5 (Steen van Rosetta) vallen dan ook af.
2. **Antwoord gewijzigd:** bij `psycho-1960-budget` is het antwoord nu 806.947 in plaats van 807.000. Het ronde getal
   staat ook op de pagina, maar het exacte getal gaat voor.
3. **Versregels:** Ilias, Odyssee en Goddelijke Komedie zijn goedgekeurd met plezier 2. Vind je ook die te droog,
   keur ze dan af; er hangt geen puzzel aan.
4. **Niet samen plannen:** de drie versvragen; de drie eerste oplages (buiten puzzel 4); de drie schilderijbreedtes;
   de vier zalen met zitplaatsen (Albert Hall, Musikverein, Concertgebouw, Sydney) en de Hollywood Bowl;
   `long-room-oldest-books`, `long-room-length-m` en `admont-library-length-m`; de twee Fabergé-vragen;
   de twee vragen over de Royal Albert Hall; het budget van Titanic en de bestaande vraag over de Oscars van Titanic.
5. **Kan veranderen:** zitplaatsen en capaciteit (`albert-hall-seats`, `musikverein-seats`,
   `concertgebouw-main-hall-seats`, `sydney-concert-hall-seats`, `hollywood-bowl-capacity`) en
   `rijksmuseum-objects-on-display`. Het einde van `cage-aslsp-years` ligt vast (2640).
6. **Weinig plezier (2):** `spem-in-alium-parts`, `musikverein-seats`, `russian-ark-rooms`, `iliad-lines`, `odyssey-lines`, `divine-comedy-lines`, `admont-library-length-m`, `tintin-albums`, `faberge-eggs-alexander-iii`, `hermitage-buildings`.
   Ze kloppen, maar zijn kennisvragen, droge tellingen of bijna-herhalingen. Niet gebruiken voor legendary.
7. **Eén soort bron:** alle 60 vragen leunen op de Engelse Wikipedia. De getallen zijn gezien, maar niet tegen een
   tweede bron gelegd. Doe dat nog voor de vragen die je voor legendary wilt gebruiken.
8. **Bijnaam in de vraag:** `codex-gigas-length-cm` noemt de bijnaam 'duivelsbijbel' (zo heet het boek in de bron).
   Wil je die bijnaam niet in een vraag, dan kan hij weg zonder dat de vraag onduidelijk wordt.
