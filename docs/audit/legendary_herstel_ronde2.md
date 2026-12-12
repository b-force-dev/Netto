# Herstel legendary-puzzels ronde 2 (12-12-2026)

Aanleiding: de blinde spelersreview `sonnet_legendary_r1_r2.md` (12-12-2026) markeerde in ronde 2 negentien puzzels als "vervangen" en vijf als "schrappen". Alle 24 zijn hersteld. De zes puzzels die de review hield (2, 3, 6, 15, 24, 28) zijn niet aangeraakt.

## Samenvatting

- 24 van 30 puzzels hebben nieuwe vragen. Het puzzel-id (`legendary-r2-…`), het nummer en de Daily-datum blijven gelijk.
- De tier per puzzel is gelijk gebleven (8 legendary, 12 near-legendary, 10 normal).
- Elk antwoord is het getal uit de bron. Alleen decimalen zijn op een heel getal gezet (bijvoorbeeld 55,86 m wordt 56). Er is geen bronwaarde aangepast om een som te laten kloppen; waar een som niet werkte is een andere combinatie gekozen.
- De vraagtekst heeft geen hulpwoorden (ongeveer, circa, about, at least, rounded) en noemt geen bron of telwijze. De nuance staat in `evidence_nl` (bijvoorbeeld "bronwaarde 55,86 m; op hele meters 56").
- Bestaande vragen die in een herstelde puzzel blijven (bijvoorbeeld Blokhus, Venus, Sherman) hebben ook de hulpwoorden verloren; het id en de bron zijn gelijk.
- Vaste bekende getallen die de som verklapten (24 karaat, 333 m, 452 m, 3 tunnels, 2 eieren, 135 missies, 165 jaar) zijn weg. Herhaling in alle 30 puzzels (vragen over dit onderwerp, vooraf naar nu): Golden Gate 6 naar 2, giraf 5 naar 2, Vrijheidsbeeld 5 naar 2, struisvogel 5 naar 1, Big Ben 4 naar 0, Gateway Arch 4 naar 2, planeetfeiten 17 naar 3. Nieuw is dat de Eiffeltoren 2 keer voorkomt (treden en verf).
- Technische aanpassing: `tools/controleer_legendary.py` eiste dat elke "verified_rounded"-vraag met "About " begint. Die regel is vervallen (alleen `rounding_nl` blijft verplicht), omdat de nieuwe vragen geen hulpwoord meer hebben.
- Nieuwe feiten zijn gecontroleerd op 12-12-2026 (Wikipedia, NASA, Guinness, NPS en andere bronnen in `source_url`).

## Waar ik het niet eens ben met de review

- **Leeuw 63 kg per maaltijd (puzzel 8):** de bron (San Diego Zoo) noemt tot circa 63 kg per maaltijd. Het antwoord is dus niet fout ten opzichte van die bron. Andere bronnen geven 20 tot 40 kg, dus het is een zwak schattingsgetal. De vraag is daarom vervangen, maar niet omdat het antwoord onjuist was.
- **Licht naar Neptunus 240 minuten (puzzel 5):** NASA noemt vier uur bij de gemiddelde afstand, dat is 240 minuten. Het antwoord is niet fout. De vraag is vervangen omdat de som met Venus en een struisvogelei zwak was, niet vanwege het getal.
- Alle andere punten van de review heb ik nagelezen en klopten: de vervangen vragen waren obscuur, te bekend, dubbelzinnig of betwist. Er is geen puzzel behouden waar de review "vervangen" of "schrappen" zei.
- Waar ik zelf een aanvulling heb: de review noemt de productsom van 9,2 miljoen in puzzel 29 absurd. Puzzel 29 is nu 92 + 180 = 272 (Golden Gate-kabel, Gherkin, giraffenek).

## Per puzzel: oud naar nieuw

### Puzzel 1 (legendary, 2026-12-16)

Review: Slinger Great Clock 440 cm: obscuur.

Oud: `348 + 92 = 440`
- Hoeveel meter steekt Uluru boven de vlakte uit? = 348
- Ongeveer hoeveel centimeter dik is een hoofdkabel van de Golden Gate Bridge? = 92
- Ongeveer hoeveel centimeter lang is de slinger van de Great Clock in Londen? = 440

Nieuw: `55 + 102 = 157`
- Hoeveel kilometer lang is het brug-tunnelstelsel Hongkong–Zhuhai–Macau? = **55** (strong). Bron: https://en.wikipedia.org/wiki/Hong_Kong%E2%80%93Zhuhai%E2%80%93Macau_Bridge. Wikipedia: een brug-tunnelstelsel van 55 kilometer.
- Hoeveel meter hoog is het Atomium in Brussel? = **102** (strong). Bron: https://en.wikipedia.org/wiki/Atomium. Wikipedia: hoogte 102 m (335 ft).
- Hoeveel meter hoog is de Kölner Dom? = **157** (strong). Bron: https://en.wikipedia.org/wiki/Cologne_Cathedral. Wikipedia: hoogte met spits 157,4 m; op hele meters 157.

### Puzzel 4 (legendary, 2026-12-19)

Review: Doorvaarthoogte Golden Gate 67 m: obscuur.

Oud: `443 + 67 = 510`
- Ongeveer hoeveel meter hoog is het Empire State Building inclusief antenne? = 443
- Hoeveel meter doorvaarthoogte heeft de Golden Gate Bridge bij hoogwater? = 67
- Ongeveer hoeveel miljoen vierkante kilometer bedraagt het totale aardoppervlak, inclusief oceanen? = 510

Nieuw: `443 + 243 = 686`
- Hoeveel meter hoog is het Empire State Building inclusief antenne? = **443** (strong). Bron: https://www.esbnyc.com/about/facts-figures. De exploitant geeft 1454 voet / 443 meter inclusief antenne.
- Hoeveel centimeter hoog hangt het net boven het midden van het veld bij volleybal voor mannen? = **243** (strong). Bron: https://en.wikipedia.org/wiki/Volleyball. Wikipedia (regels volleybal): bovenkant van het net 2,43 m voor mannen = 243 cm.
- Hoeveel kilometer gangenstelsel is er in Mammoth Cave in kaart gebracht? = **686** (strong). Bron: https://www.nps.gov/articles/000/exploring-the-worlds-longest-known-cave.htm. NPS: 426 mijl (686 km) in kaart gebracht tot nu toe; het stelsel groeit nog.

### Puzzel 5 (normal, 2026-12-20)

Review: Licht naar Neptunus 240 min: review noemt dit fout afgerond (30,07 AU is ruim 250 min).

Oud: `225 + 15 = 240`
- Ongeveer hoeveel aardse dagen duurt een jaar op Venus? = 225
- Ongeveer hoeveel centimeter lang is een struisvogelei? = 15
- Ongeveer hoeveel minuten doet zonlicht erover om Neptunus te bereiken? = 240

Nieuw: `225 + 2300 = 2525`
- Hoeveel aardse dagen duurt een jaar op Venus? = **225** (normal). Bron: https://science.nasa.gov/venus/venus-facts/. NASA beschrijft 225 aardse dagen per omloop van Venus.
- Hoeveel kilometer lang strekt het Great Barrier Reef Marine Park zich uit langs de kust van Queensland? = **2300** (strong). Bron: https://www.gbrmpa.gov.au/learn/reef-facts. Great Barrier Reef Marine Park Authority: het park strekt zich uit over 2300 km langs de kust.
- Hoeveel kilometer lang is de Ganges? = **2525** (normal). Bron: https://nmcg.nic.in/courseofganga.aspx. National Mission for Clean Ganga: een loop van 2525 km tot de Golf van Bengalen.

### Puzzel 7 (near-legendary, 2026-12-22)

Review: Kameel 145 liter: betwist (100 tot 150); Neptunus 165 jaar: te bekend.

Oud: `20 + 145 = 165`
- Ongeveer hoeveel uur per dag kan een koala slapen? = 20
- Ongeveer hoeveel liter kan een dorstige kameel in één keer drinken? = 145
- Ongeveer hoeveel aardse jaren duurt een jaar op Neptunus? = 165

Nieuw: `20 + 57 = 77`
- Hoeveel uur per dag kan een koala slapen? = **20** (normal). Bron: https://animals.sandiegozoo.org/animals/koala. San Diego Zoo beschrijft dat koala’s tot twintig uur per dag slapen.
- Hoeveel kilometer lang is de Gotthard-basistunnel? = **57** (strong). Bron: https://en.wikipedia.org/wiki/Gotthard_Base_Tunnel. Wikipedia: lengte 57,09 km; op hele kilometers 57.
- Hoeveel centimeter hoog is de Mona Lisa? = **77** (strong). Bron: https://en.wikipedia.org/wiki/Mona_Lisa. Wikipedia: afmetingen 77 cm × 53 cm.

### Puzzel 8 (legendary, 2026-12-23)

Review: Mannetjesleeuw 63 kg per maaltijd: review noemt dit fout (andere bronnen 20 tot 40 kg).

Oud: `21 + 63 = 84`
- Ongeveer hoeveel meter hoog was het zandkasteel in Blokhus in 2021? = 21
- Ongeveer hoeveel kilogram kan een mannetjesleeuw in één maaltijd eten? = 63
- Ongeveer hoeveel aardse jaren duurt een jaar op Uranus? = 84

Nieuw: `21 + 421 = 442`
- Hoeveel meter hoog was het zandkasteel in Blokhus in 2021? = **21** (strong). Bron: https://www.guinnessworldrecords.com/world-records/tallest-sandcastle. Guinness registreert het zandkasteel in Blokhus op 2 juli 2021 met 21,16 m; op hele meters 21.
- Hoeveel meter hoog is de Kuala Lumpur Tower inclusief antenne? = **421** (strong). Bron: https://en.wikipedia.org/wiki/Kuala_Lumpur_Tower. Wikipedia: hoogte met antenne 421 m (1381 ft); het dak van de kapsel ligt op 336,5 m.
- Hoeveel meter hoog is de Willis Tower in Chicago tot aan het dak? = **442** (strong). Bron: https://en.wikipedia.org/wiki/Willis_Tower. Wikipedia: architectonische hoogte 1451 ft (442 m); met antennes 527 m. 1451 ft is 442,3 m.

### Puzzel 9 (near-legendary, 2026-12-24)

Review: Leeuwin 4 maanden dracht: te makkelijk; Eiffeltoren 10.100 ton: dubbelzinnig (7300 ton ijzer).

Oud: `2525 × 4 = 10100`
- Ongeveer hoeveel kilometer lang is de Ganges? = 2525
- Ongeveer hoeveel maanden is een leeuwin drachtig? = 4
- Hoeveel ton weegt de Eiffeltoren in totaal? = 10100

Nieuw: `32 × 12 = 384`
- Hoeveel kilometer lang is de Afsluitdijk? = **32** (strong). Bron: https://en.wikipedia.org/wiki/Afsluitdijk. Wikipedia: lengte 32 km.
- Wat is de minimale rijpingstijd van Parmigiano Reggiano, in maanden? = **12** (normal). Bron: https://en.wikipedia.org/wiki/Parmigiano-Reggiano. Wikipedia: rijpingstijd minimaal 12 maanden (vecchio 18–24, stravecchio 24–36).
- Hoeveel duizend kilometer is de Maan gemiddeld van de Aarde verwijderd? = **384** (strong). Bron: https://science.nasa.gov/moon/facts/. NASA: gemiddelde afstand 238.855 mijl (384.400 km) = 384,4 duizend km; op hele duizendtallen 384.

### Puzzel 10 (near-legendary, 2026-12-25)

Review: Mercurius rotatie 59 dagen: obscuur.

Oud: `27 + 59 = 86`
- Hoeveel meter breed is de Golden Gate Bridge? = 27
- Ongeveer hoeveel aardse dagen duurt één draai van Mercurius? = 59
- Ongeveer hoeveel miljard zenuwcellen bevat het menselijk brein? = 86

Nieuw: `86 + 22 = 108`
- Hoeveel miljard zenuwcellen bevat het menselijk brein? = **86** (strong). Bron: https://www.nih.gov/news-events/nih-research-matters/scientists-build-largest-maps-date-cells-human-brain. NIH beschrijft circa 86 miljard zenuwcellen; dit is een biologisch gemiddelde, geen vast aantal per persoon.
- Hoeveel maanden duurt de dracht van een Afrikaanse olifant? = **22** (normal). Bron: https://en.wikipedia.org/wiki/African_elephant. Wikipedia: kalveren worden geboren na een draagtijd van 22 maanden.
- Hoeveel millimeter breed is een golfhole? = **108** (strong). Bron: https://www.usga.org/etc/designs/usga/content/rule-book/rule-14253.html. USGA-regelboek: de hole is 4¼ inch (108 mm) breed; 4¼ inch is 107,95 mm.

### Puzzel 11 (near-legendary, 2026-12-26)

Review: Uranus 17 uur: obscuur.

Oud: `227 + 17 = 244`
- Hoeveel meter boven het water zijn de torens van de Golden Gate Bridge? = 227
- Ongeveer hoeveel uur duurt één draai van Uranus? = 17
- Ongeveer hoeveel centimeter lang is de wijsvinger van het Vrijheidsbeeld? = 244

Nieuw: `184 + 43 = 227`
- Hoeveel meter hoog is de Space Needle in Seattle? = **184** (strong). Bron: https://en.wikipedia.org/wiki/Space_Needle. Wikipedia: hoogte 184,404 m (605 ft); op hele meters 184.
- Hoeveel meter breed is de binnenkant van de koepel van het Pantheon in Rome? = **43** (normal). Bron: https://en.wikipedia.org/wiki/Pantheon,_Rome. Wikipedia: de hoogte tot het oculus en de diameter van de binnencirkel zijn allebei 43 meter.
- Hoeveel meter boven het water zijn de torens van de Golden Gate Bridge? = **227** (strong). Bron: https://www.goldengate.org/bridge/history-research/statistics-data/design-construction-stats/. Torens boven water: 227 m.

### Puzzel 12 (near-legendary, 2026-12-27)

Review: Tokyo Tower 333 m: te bekend.

Oud: `61 + 272 = 333`
- Hoeveel draadbundels vormen één hoofdkabel van de Golden Gate Bridge? = 61
- Ongeveer hoeveel kilogram weegt de nek van een giraffe? = 272
- Hoeveel meter hoog is de Tokyo Tower? = 333

Nieuw: `221 + 48 = 269`
- Hoeveel meter hoog is de Hoover Dam? = **221** (strong). Bron: https://en.wikipedia.org/wiki/Hoover_Dam. Wikipedia: hoogte 726,4 ft (221,4 m); op hele meters 221.
- Hoeveel meter hoog is de buitenmuur van het Colosseum in Rome? = **48** (normal). Bron: https://en.wikipedia.org/wiki/Colosseum. Wikipedia: de buitenmuur is 48 meter (157 ft) hoog.
- Hoeveel meter lang was de Titanic? = **269** (strong). Bron: https://en.wikipedia.org/wiki/RMS_Titanic. Wikipedia: lengte 882 ft 9 in (269,1 m); op hele meters 269.

### Puzzel 13 (legendary, 2026-12-28)

Review: Paren ophangkabels 250: obscuur.

Oud: `250 + 84 = 334`
- Hoeveel paren verticale hangkabels heeft de Golden Gate Bridge? = 250
- Ongeveer hoeveel meter hoog is de General Sherman-boom? = 84
- Hoeveel treden leiden naar de klokkenkamer van Big Ben? = 334

Nieuw: `84 + 50 = 134`
- Hoeveel meter hoog is de General Sherman-boom? = **84** (strong). Bron: https://home.nps.gov/seki/learn/nature/sherman.htm. NPS: 83,8 m, afgerond 84.
- Hoeveel kilometer lang is de Kanaaltunnel? = **50** (strong). Bron: https://www.orr.gov.uk/monitoring-regulation/rail/networks/channel-tunnel. De Britse spoorwegtoezichthouder geeft 50 km.
- Hoeveel meter hoog is de Sydney Harbour Bridge? = **134** (strong). Bron: https://en.wikipedia.org/wiki/Sydney_Harbour_Bridge. Wikipedia: hoogte 134 m (440 ft).

### Puzzel 14 (near-legendary, 2026-12-29)

Review: Kanaaltunnel 3 tunnels: te makkelijk.

Oud: `500 × 3 = 1500`
- Ongeveer hoeveel centimeter lang is de hand van het Vrijheidsbeeld? = 500
- Hoeveel tunnels vormen de Kanaalverbinding, inclusief de diensttunnel? = 3
- Ongeveer hoeveel gram weegt een struisvogelei? = 1500

Nieuw: `16 × 7 = 112`
- Hoeveel meter bedraagt het gemiddelde verschil tussen eb en vloed in de Fundybaai? = **16** (strong). Bron: https://en.wikipedia.org/wiki/Bay_of_Fundy. Wikipedia: gemiddeld ongeveer 16 m (52 ft) getijverschil, het hoogste ter wereld.
- Hoeveel miljoen bloembollen worden er elk jaar in Keukenhof geplant? = **7** (normal). Bron: https://en.wikipedia.org/wiki/Keukenhof. Wikipedia (volgens de officiële website): jaarlijks worden 7 miljoen bloembollen geplant.
- Hoeveel centimeter hoog was de Duitse dog Zeus aan de schouder? = **112** (strong). Bron: https://www.guinnessworldrecords.com/world-records/tallest-dog-ever. Guinness: 111,8 cm (44 inch) op 4 oktober 2011; op hele centimeters 112.

### Puzzel 16 (normal, 2026-12-31)

Review: Mercurius 47 km/s en Saturnus 11 uur: obscuur (review: schrappen).

Oud: `47 × 11 = 517`
- Ongeveer hoeveel kilometer per seconde beweegt Mercurius om de zon? = 47
- Ongeveer hoeveel uur duurt één draai van Saturnus? = 11
- Hoeveel centimeter hoog is Michelangelo’s David inclusief gebeeldhouwde basis? = 517

Nieuw: `30 × 14 = 420`
- Hoeveel meter lang kan een blauwe vinvis worden? = **30** (normal). Bron: https://en.wikipedia.org/wiki/Blue_whale. Wikipedia: grootste bevestigde lengte 29,9–30,5 m; we rekenen met 30.
- Hoeveel miljoen vierkante kilometer groot is Antarctica? = **14** (normal). Bron: https://en.wikipedia.org/wiki/Antarctica. Wikipedia: oppervlakte 14.200.000 km²; op hele miljoenen 14.
- Hoeveel ton weegt het internationale ruimtestation? = **420** (strong). Bron: https://www.nasa.gov/international-space-station/space-station-facts-and-figures/. NASA: massa 925.335 pond (419.725 kg) = 419,7 ton; op hele tonnen 420.

### Puzzel 17 (normal, 2027-01-01)

Review: Glasdikte Gateway Arch 19 mm: obscuur; panda 99% bamboe: bekend (review: schrappen).

Oud: `80 + 19 = 99`
- Ongeveer hoeveel minuten doet zonlicht erover om Saturnus te bereiken? = 80
- Ongeveer hoeveel millimeter dik is het glas van de uitkijkramen van de Gateway Arch? = 19
- Ongeveer hoeveel procent van het voedsel van een reuzenpanda is bamboe? = 99

Nieuw: `210 + 111 = 321`
- Hoeveel meter breed is elke deur van de Maeslantkering? = **210** (strong). Bron: https://www.rijkswaterstaat.nl/en/projects/iconic-structures/maeslant-barrier. Rijkswaterstaat: 210 m is de breedte van elke deur van de Maeslantkering.
- Hoeveel meter hoog is St Paul's Cathedral in Londen? = **111** (normal). Bron: https://en.wikipedia.org/wiki/St_Paul%27s_Cathedral. Wikipedia: hoogte 365 ft (111 m).
- Hoeveel meter hoog is het Burj Al Arab-hotel in Dubai? = **321** (normal). Bron: https://en.wikipedia.org/wiki/Burj_Al_Arab. Wikipedia: architectonische hoogte 321 m (1053 ft).

### Puzzel 18 (normal, 2027-01-02)

Review: 24 karaat: kapot, het maximum is raadbaar (review: schrappen).

Oud: `10 + 14 = 24`
- Ongeveer hoeveel meter dik zijn de hoofdringen van Saturnus doorgaans? = 10
- Hoeveel maanden is een giraffe drachtig? = 14
- Hoeveel karaat is het bladgoud op de fakkel van het Vrijheidsbeeld? = 24

Nieuw: `44 + 65 = 109`
- Hoeveel perrons heeft Grand Central Terminal in New York? = **44** (normal). Bron: https://en.wikipedia.org/wiki/Grand_Central_Terminal. Wikipedia: 44 perrons, meer dan elk ander station ter wereld.
- Hoeveel meter hoog is Tower Bridge in Londen? = **65** (normal). Bron: https://en.wikipedia.org/wiki/Tower_Bridge. Wikipedia: hoogte 213 ft (65 m).
- Hoeveel meter lang is het internationale ruimtestation van begin tot eind? = **109** (strong). Bron: https://www.nasa.gov/international-space-station/space-station-facts-and-figures/. NASA: 356 voet (109 meter) van uiteinde tot uiteinde.

### Puzzel 19 (near-legendary, 2027-01-03)

Review: Pinguïneieren 2: triviaal; TGV 320: bekend.

Oud: `160 × 2 = 320`
- Ongeveer hoeveel minuten doet zonlicht erover om Uranus te bereiken? = 160
- Hoeveel eieren legt een Afrikaanse pinguïn gewoonlijk per legsel? = 2
- Hoeveel kilometer per uur rijdt een hogesnelheidstrein zoals de TGV maximaal in reguliere dienst? = 320

Nieuw: `18 × 26 = 468`
- Hoeveel meter hoog is elk presidentenhoofd op Mount Rushmore? = **18** (strong). Bron: https://en.wikipedia.org/wiki/Mount_Rushmore. Wikipedia: de hoofden zijn 60 voet (18 m) hoog.
- Hoeveel meter hoog is de Brandenburger Tor in Berlijn? = **26** (normal). Bron: https://en.wikipedia.org/wiki/Brandenburg_Gate. Wikipedia: hoogte 26 m (85 ft).
- Hoeveel meter hoog is de Oriental Pearl Tower in Shanghai inclusief antenne? = **468** (strong). Bron: https://en.wikipedia.org/wiki/Oriental_Pearl_Tower. Wikipedia: hoogte met antenne 468 m (1535 ft).

### Puzzel 20 (near-legendary, 2027-01-04)

Review: Ringen van Uranus 13: trivia.

Oud: `13 + 45 = 58`
- Hoeveel ringen heeft Uranus? = 13
- Hoeveel centimeter was Thumbelina ongeveer op schofthoogte? = 45
- Ongeveer hoeveel miljoen kilometer is Mercurius gemiddeld van de zon verwijderd? = 58

Nieuw: `45 + 13 = 58`
- Hoeveel centimeter hoog was Thumbelina op schofthoogte? = **45** (strong). Bron: https://www.guinnessworldrecords.com/news/2019/9/meet-the-smallest-horse-in-the-world-thats-shorter-than-a-greyhound-588674. Guinness geeft 44,5 cm schofthoogte voor Thumbelina; op hele centimeters 45.
- Hoeveel meter lang is de Hubble-ruimtetelescoop? = **13** (normal). Bron: https://en.wikipedia.org/wiki/Hubble_Space_Telescope. Wikipedia: afmetingen 13,2 m × 4,2 m; op hele meters 13.
- Hoeveel miljoen kilometer is Mercurius gemiddeld van de zon verwijderd? = **58** (strong). Bron: https://science.nasa.gov/mercury/facts/. NASA: gemiddelde afstand 58 miljoen km.

### Puzzel 21 (near-legendary, 2027-01-05)

Review: Neptunus 16 uur: obscuur.

Oud: `16 × 11 = 176`
- Ongeveer hoeveel uur duurt één draai van Neptunus? = 16
- Ongeveer hoeveel kilogram weegt het hart van een giraffe? = 11
- Ongeveer hoeveel aardse dagen zitten tussen twee zonsopkomsten op Mercurius? = 176

Nieuw: `9 × 185 = 1665`
- Hoeveel meter lang waren de langste vingernagels aan één hand, alle vijf de nagels bij elkaar? = **9** (normal). Bron: https://www.guinnessworldrecords.com/world-records/67701-longest-fingernails-single-hand-ever. Guinness: 909,6 cm samen (Shridhar Chillal); op hele meters 9.
- Hoeveel meter hoog is de Euromast in Rotterdam inclusief antenne? = **185** (strong). Bron: https://en.wikipedia.org/wiki/Euromast. Wikipedia: hoogte met antenne 184,6 m; op hele meters 185.
- Hoeveel treden heeft de Eiffeltoren van de grond tot de top? = **1665** (strong). Bron: https://sete.toureiffel.paris/sites/default/files/2024-07/The%20Eiffel%20Tower%20Press%20Kit%20-%20July%202024.pdf. Persmap Eiffeltoren (juli 2024): 1665 treden van de esplanade tot de top; bezoekers mogen er 674 beklimmen.

### Puzzel 22 (normal, 2027-01-06)

Review: Triton 17 dagen: trivia.

Oud: `17 + 14 = 31`
- Hoeveel dagen na de ontdekking van Neptunus werd Triton ontdekt? = 17
- Ongeveer hoeveel meter lang zijn de darmen van een struisvogel? = 14
- Ongeveer hoeveel meter is de omtrek van de General Sherman-boom op grondniveau? = 31

Nieuw: `90 + 65 = 155`
- Hoeveel duizend toeschouwers passen er in Wembley Stadium? = **90** (normal). Bron: https://en.wikipedia.org/wiki/Wembley_Stadium. Wikipedia: capaciteit 90.000 (voetbal, rugby, boksen); bij concerten 75.000 tot 90.000 zittend plus 25.000 staand.
- Hoeveel meter hoog is het Sydney Opera House? = **65** (normal). Bron: https://en.wikipedia.org/wiki/Sydney_Opera_House. Wikipedia: hoogte 65 m (213 ft).
- Hoeveel kilometer lang was de Berlijnse Muur rond West-Berlijn? = **155** (strong). Bron: https://berlin.de/mauer/en/history/construction-of-the-berlin-wall/the-wall-in-numbers. Berlin.de: totale lengte van de grens rond West-Berlijn 155 km (43 km binnenstad, 112 km buitenring).

### Puzzel 23 (near-legendary, 2027-01-07)

Review: Olifantskies 2300 g: betwist (1,8 tot 5 kg).

Oud: `50 × 46 = 2300`
- Ongeveer hoeveel kilometer lang is de Kanaaltunnel? = 50
- Ongeveer hoeveel centimeter lang is de tong van een giraffe? = 46
- Ongeveer hoeveel gram weegt één kies van een olifant? = 2300

Nieuw: `29 × 12 = 348`
- Hoeveel volledige jaren leefde Bluey, de oudste hond ooit? = **29** (strong). Bron: https://en.wikipedia.org/wiki/Bluey_(long-lived_dog). Guinness registreert Bluey met 29 jaar en 5 maanden (1910–1939); gevraagd zijn volledige jaren.
- Hoeveel meter lang kan een walvishaai worden? = **12** (normal). Bron: https://en.wikipedia.org/wiki/Whale_shark. Wikipedia: gemeten exemplaar van 12,1 m; op hele meters 12.
- Hoeveel meter steekt Uluru boven de vlakte uit? = **348** (strong). Bron: https://uluru.gov.au/discover/highlights/amazing-facts/. Parks Australia: Uluru steekt 348 m boven de omringende vlakte uit.

### Puzzel 25 (normal, 2027-01-09)

Review: Kameel 90 kg: vaag; shuttlemissies 135: bekend.

Oud: `45 + 90 = 135`
- Ongeveer hoeveel kilogram kan een pasgeboren nijlpaard wegen? = 45
- Ongeveer hoeveel extra kilogram kan een kameel gemakkelijk dragen? = 90
- Hoeveel missies vlogen NASA's spaceshuttles van 1981 tot 2011? = 135

Nieuw: `45 + 274 = 319`
- Hoeveel kilogram kan een pasgeboren nijlpaard wegen? = **45** (normal). Bron: https://animals.sandiegozoo.org/animals/hippo. San Diego Zoo geeft een geboortegewicht van 25 tot 45 kg; bovengrens 45.
- Hoeveel centimeter lang is het speelvlak van een tafeltennistafel? = **274** (strong). Bron: https://en.wikipedia.org/wiki/Table_tennis. Wikipedia (regels tafeltennis): tafel 2,74 m lang = 274 cm.
- Hoeveel meter hoog is het Chrysler Building inclusief spits? = **319** (normal). Bron: https://en.wikipedia.org/wiki/Chrysler_Building. Wikipedia: hoogte met spits 1046 ft (319 m).

### Puzzel 26 (normal, 2027-01-10)

Review: Kameelveulen loopt na 30 min: obscuur.

Oud: `70 × 30 = 2100`
- Ongeveer hoeveel kilometer per uur kan een struisvogel sprinten? = 70
- Ongeveer hoeveel minuten na de geboorte kan een kamelenjong lopen? = 30
- Ongeveer hoeveel kilometer per uur kunnen de sterkste winden op Neptunus bereiken? = 2100

Nieuw: `35 × 60 = 2100`
- Hoeveel gram suiker zit er in een blikje Coca-Cola van 330 ml? = **35** (normal). Bron: https://www.coca-cola.com/ng/en/about-us/faq/how-much-sugar-is-in-cocacola-original-taste. Coca-Cola: 35 g suiker in een blikje van 330 ml (10,6 g per 100 ml).
- Hoeveel ton verf wordt er elke zeven jaar op de Eiffeltoren aangebracht? = **60** (normal). Bron: https://en.wikipedia.org/wiki/Eiffel_Tower. Wikipedia: onderhoud bestaat uit 60 ton verf elke 7 jaar.
- Hoeveel kilometer per uur kunnen de sterkste winden op Neptunus bereiken? = **2100** (strong). Bron: https://cnes.fr/en/folders/planet-neptune. CNES beschrijft windsnelheden tot 2100 km/u op Neptunus.

### Puzzel 27 (normal, 2027-01-11)

Review: Pinguïn eet 14%: obscuur; shuttle 30 jaar af te leiden uit puzzel 25 (review: schrappen).

Oud: `14 + 16 = 30`
- Ongeveer hoeveel procent van zijn lichaamsgewicht kan een Afrikaanse pinguïn per dag eten? = 14
- Ongeveer hoeveel uur per dag eet een olifant gemiddeld? = 16
- Hoeveel jaar liep NASA's spaceshuttleprogramma met vluchten? = 30

Nieuw: `40 + 56 = 96`
- Hoeveel meter hoog spuit Old Faithful gemiddeld? = **40** (normal). Bron: https://www.nps.gov/yell/planyourvisit/exploreoldfaithful.htm. NPS: gemiddelde hoogte 130 ft (40 m); bereik 106 tot 180 ft.
- Hoeveel meter hoog is de Scheve Toren van Pisa? = **56** (normal). Bron: https://en.wikipedia.org/wiki/Leaning_Tower_of_Pisa. Wikipedia: hoogte 55,86 m aan de lage kant en 56,67 m aan de hoge kant; op hele meters 56.
- Hoeveel meter hoog is de herbouwde torenspits van Notre-Dame in Parijs? = **96** (strong). Bron: https://rebatirnotredamedeparis.fr/en/news/the-spire-of-notre-dame-de-paris-is-reborn. Rebâtir Notre-Dame de Paris: de haan staat op zo’n 96 meter boven de grond; Wikipedia noemt 96 m.

### Puzzel 29 (legendary, 2027-01-13)

Review: Hamer Big Ben 200 kg: obscuur; productsom van 9,2 miljoen is absurd.

Oud: `200 × 46000 = 9200000`
- Hoeveel kilogram weegt de hamer van Big Ben? = 200
- Hoeveel push-ups deed Charles Servizio ongeveer in 24 uur in april 1993? = 46000
- Hoeveel vierkante kilometer besloeg de Sahara ongeveer in NASA’s overzicht van 2024? = 9200000

Nieuw: `92 + 180 = 272` (operator was ×)
- Hoeveel centimeter dik is een hoofdkabel van de Golden Gate Bridge? = **92** (strong). Bron: https://www.goldengate.org/bridge/history-research/statistics-data/design-construction-stats/. Diameter inclusief omwikkeling 0,92 m = 92 cm.
- Hoeveel meter hoog is The Gherkin in Londen? = **180** (strong). Bron: https://en.wikipedia.org/wiki/30_St_Mary_Axe. Wikipedia: dakhoogte 180 m (591 ft).
- Hoeveel kilogram weegt de nek van een giraffe? = **272** (strong). Bron: https://animals.sandiegozoo.org/animals/giraffe. San Diego Zoo: circa 272 kg.

### Puzzel 30 (near-legendary, 2027-01-14)

Review: Gateway Arch 142 secties: obscuur; Petronas 452 m: bekend (review: schrappen).

Oud: `310 + 142 = 452`
- Hoeveel kilogram weegt de slinger van de Great Clock in Londen? = 310
- Hoeveel secties vormen de Gateway Arch? = 142
- Ongeveer hoeveel meter hoog is de Petronas Twin Tower? = 452

Nieuw: `16 + 501 = 517`
- Hoe vaak draait het internationale ruimtestation in 24 uur om de Aarde? = **16** (normal). Bron: https://www.nasa.gov/international-space-station/space-station-facts-and-figures/. NASA: in 24 uur maakt het ruimtestation 16 omlopen en ziet 16 zonsopgangen en zonsondergangen.
- Hoeveel meter diep is Lake Tahoe op het diepste punt? = **501** (strong). Bron: https://en.wikipedia.org/wiki/Lake_Tahoe. Wikipedia: maximale diepte 1645 ft (501 m).
- Hoeveel centimeter hoog is Michelangelo’s David inclusief gebeeldhouwde basis? = **517** (strong). Bron: https://www.galleriaaccademiafirenze.it/en/artworks/david-michelangelo/. Het museum geeft 517 cm inclusief de gebeeldhouwde basis.

## Database bijwerken

Voor een database-agent: werk de ingeplande Dailies bij op het puzzel-id. De puzzels 2, 3, 6, 15, 24 en 28 blijven zoals ze zijn. Per onderstaande puzzel vervangt de lijst de drie vragen (in deze volgorde) en de som. De datum en het puzzel-id veranderen niet. Er is in deze PR geen database aangeraakt.

| Nr | Puzzel-id | Datum | Operator | Som |
|---|---|---|---|---|
| 1 | `legendary-r2-670bd48c22b6` | 2026-12-16 | + | 55 + 102 = 157 |
| 4 | `legendary-r2-08363a79b651` | 2026-12-19 | + | 443 + 243 = 686 |
| 5 | `legendary-r2-a766b18b1a78` | 2026-12-20 | + | 225 + 2300 = 2525 |
| 7 | `legendary-r2-41a91393d3fd` | 2026-12-22 | + | 20 + 57 = 77 |
| 8 | `legendary-r2-cca7a8defb5e` | 2026-12-23 | + | 21 + 421 = 442 |
| 9 | `legendary-r2-5803c713480a` | 2026-12-24 | × | 32 × 12 = 384 |
| 10 | `legendary-r2-377c54ea65e2` | 2026-12-25 | + | 86 + 22 = 108 |
| 11 | `legendary-r2-f9ce7359e236` | 2026-12-26 | + | 184 + 43 = 227 |
| 12 | `legendary-r2-0c83a7aaea22` | 2026-12-27 | + | 221 + 48 = 269 |
| 13 | `legendary-r2-a5f18963443a` | 2026-12-28 | + | 84 + 50 = 134 |
| 14 | `legendary-r2-be8818175a30` | 2026-12-29 | × | 16 × 7 = 112 |
| 16 | `legendary-r2-d635081b0158` | 2026-12-31 | × | 30 × 14 = 420 |
| 17 | `legendary-r2-0c662d2c12e5` | 2027-01-01 | + | 210 + 111 = 321 |
| 18 | `legendary-r2-8a5b35addb1a` | 2027-01-02 | + | 44 + 65 = 109 |
| 19 | `legendary-r2-eed66e319331` | 2027-01-03 | × | 18 × 26 = 468 |
| 20 | `legendary-r2-327222ce48c0` | 2027-01-04 | + | 45 + 13 = 58 |
| 21 | `legendary-r2-c3a5511d194e` | 2027-01-05 | × | 9 × 185 = 1665 |
| 22 | `legendary-r2-0fafd7e49822` | 2027-01-06 | + | 90 + 65 = 155 |
| 23 | `legendary-r2-a76084e1bac3` | 2027-01-07 | × | 29 × 12 = 348 |
| 25 | `legendary-r2-e3a351ddda18` | 2027-01-09 | + | 45 + 274 = 319 |
| 26 | `legendary-r2-2876e14608bb` | 2027-01-10 | × | 35 × 60 = 2100 |
| 27 | `legendary-r2-7f6938c0a768` | 2027-01-11 | + | 40 + 56 = 96 |
| 29 | `legendary-r2-efb3a70c0e7d` | 2027-01-13 | + | 92 + 180 = 272 |
| 30 | `legendary-r2-8569cf61b8fd` | 2027-01-14 | + | 16 + 501 = 517 |

### 1. `legendary-r2-670bd48c22b6` (2026-12-16): 55 + 102 = 157

1. NL: Hoeveel kilometer lang is het brug-tunnelstelsel Hongkong–Zhuhai–Macau?
   EN: How long is the Hong Kong–Zhuhai–Macau Bridge system, in kilometres?
   Antwoord: 55. Vraag-id: `r2-115`. Bron: https://en.wikipedia.org/wiki/Hong_Kong%E2%80%93Zhuhai%E2%80%93Macau_Bridge
   Uitleg: Wikipedia: een brug-tunnelstelsel van 55 kilometer.
2. NL: Hoeveel meter hoog is het Atomium in Brussel?
   EN: How tall is the Atomium in Brussels, in metres?
   Antwoord: 102. Vraag-id: `r2-116`. Bron: https://en.wikipedia.org/wiki/Atomium
   Uitleg: Wikipedia: hoogte 102 m (335 ft).
3. NL: Hoeveel meter hoog is de Kölner Dom?
   EN: How tall is Cologne Cathedral, in metres?
   Antwoord: 157. Vraag-id: `r2-117`. Bron: https://en.wikipedia.org/wiki/Cologne_Cathedral
   Uitleg: Wikipedia: hoogte met spits 157,4 m; op hele meters 157.

### 4. `legendary-r2-08363a79b651` (2026-12-19): 443 + 243 = 686

1. NL: Hoeveel meter hoog is het Empire State Building inclusief antenne?
   EN: How tall is the Empire State Building including its antenna, in metres?
   Antwoord: 443. Vraag-id: `nr232`. Bron: https://www.esbnyc.com/about/facts-figures
   Uitleg: De exploitant geeft 1454 voet / 443 meter inclusief antenne.
2. NL: Hoeveel centimeter hoog hangt het net boven het midden van het veld bij volleybal voor mannen?
   EN: How high is the net above the centre of the court in men's volleyball, in centimetres?
   Antwoord: 243. Vraag-id: `r2-118`. Bron: https://en.wikipedia.org/wiki/Volleyball
   Uitleg: Wikipedia (regels volleybal): bovenkant van het net 2,43 m voor mannen = 243 cm.
3. NL: Hoeveel kilometer gangenstelsel is er in Mammoth Cave in kaart gebracht?
   EN: How many kilometres of passages are mapped in Mammoth Cave?
   Antwoord: 686. Vraag-id: `r2-119`. Bron: https://www.nps.gov/articles/000/exploring-the-worlds-longest-known-cave.htm
   Uitleg: NPS: 426 mijl (686 km) in kaart gebracht tot nu toe; het stelsel groeit nog.

### 5. `legendary-r2-a766b18b1a78` (2026-12-20): 225 + 2300 = 2525

1. NL: Hoeveel aardse dagen duurt een jaar op Venus?
   EN: How many Earth days does Venus take to orbit the Sun?
   Antwoord: 225. Vraag-id: `nr510`. Bron: https://science.nasa.gov/venus/venus-facts/
   Uitleg: NASA beschrijft 225 aardse dagen per omloop van Venus.
2. NL: Hoeveel kilometer lang strekt het Great Barrier Reef Marine Park zich uit langs de kust van Queensland?
   EN: How long is the Great Barrier Reef Marine Park along the Queensland coast, in kilometres?
   Antwoord: 2300. Vraag-id: `r2-120`. Bron: https://www.gbrmpa.gov.au/learn/reef-facts
   Uitleg: Great Barrier Reef Marine Park Authority: het park strekt zich uit over 2300 km langs de kust.
3. NL: Hoeveel kilometer lang is de Ganges?
   EN: How long is the Ganges, in kilometres?
   Antwoord: 2525. Vraag-id: `nr855`. Bron: https://nmcg.nic.in/courseofganga.aspx
   Uitleg: National Mission for Clean Ganga: een loop van 2525 km tot de Golf van Bengalen.

### 7. `legendary-r2-41a91393d3fd` (2026-12-22): 20 + 57 = 77

1. NL: Hoeveel uur per dag kan een koala slapen?
   EN: How many hours per day can a koala sleep?
   Antwoord: 20. Vraag-id: `nr686`. Bron: https://animals.sandiegozoo.org/animals/koala
   Uitleg: San Diego Zoo beschrijft dat koala’s tot twintig uur per dag slapen.
2. NL: Hoeveel kilometer lang is de Gotthard-basistunnel?
   EN: How long is the Gotthard Base Tunnel, in kilometres?
   Antwoord: 57. Vraag-id: `r2-121`. Bron: https://en.wikipedia.org/wiki/Gotthard_Base_Tunnel
   Uitleg: Wikipedia: lengte 57,09 km; op hele kilometers 57.
3. NL: Hoeveel centimeter hoog is de Mona Lisa?
   EN: How tall is the Mona Lisa, in centimetres?
   Antwoord: 77. Vraag-id: `r2-122`. Bron: https://en.wikipedia.org/wiki/Mona_Lisa
   Uitleg: Wikipedia: afmetingen 77 cm × 53 cm.

### 8. `legendary-r2-cca7a8defb5e` (2026-12-23): 21 + 421 = 442

1. NL: Hoeveel meter hoog was het zandkasteel in Blokhus in 2021?
   EN: How tall was the Blokhus sandcastle in 2021, in metres?
   Antwoord: 21. Vraag-id: `nr436`. Bron: https://www.guinnessworldrecords.com/world-records/tallest-sandcastle
   Uitleg: Guinness registreert het zandkasteel in Blokhus op 2 juli 2021 met 21,16 m; op hele meters 21.
2. NL: Hoeveel meter hoog is de Kuala Lumpur Tower inclusief antenne?
   EN: How tall is the Kuala Lumpur Tower including its antenna, in metres?
   Antwoord: 421. Vraag-id: `r2-123`. Bron: https://en.wikipedia.org/wiki/Kuala_Lumpur_Tower
   Uitleg: Wikipedia: hoogte met antenne 421 m (1381 ft); het dak van de kapsel ligt op 336,5 m.
3. NL: Hoeveel meter hoog is de Willis Tower in Chicago tot aan het dak?
   EN: How tall is the Willis Tower in Chicago to its roof, in metres?
   Antwoord: 442. Vraag-id: `r2-124`. Bron: https://en.wikipedia.org/wiki/Willis_Tower
   Uitleg: Wikipedia: architectonische hoogte 1451 ft (442 m); met antennes 527 m. 1451 ft is 442,3 m.

### 9. `legendary-r2-5803c713480a` (2026-12-24): 32 × 12 = 384

1. NL: Hoeveel kilometer lang is de Afsluitdijk?
   EN: How long is the Afsluitdijk, in kilometres?
   Antwoord: 32. Vraag-id: `r2-125`. Bron: https://en.wikipedia.org/wiki/Afsluitdijk
   Uitleg: Wikipedia: lengte 32 km.
2. NL: Wat is de minimale rijpingstijd van Parmigiano Reggiano, in maanden?
   EN: What is the minimum ageing time of Parmigiano Reggiano, in months?
   Antwoord: 12. Vraag-id: `r2-126`. Bron: https://en.wikipedia.org/wiki/Parmigiano-Reggiano
   Uitleg: Wikipedia: rijpingstijd minimaal 12 maanden (vecchio 18–24, stravecchio 24–36).
3. NL: Hoeveel duizend kilometer is de Maan gemiddeld van de Aarde verwijderd?
   EN: How many thousand kilometres is the Moon from Earth on average?
   Antwoord: 384. Vraag-id: `r2-127`. Bron: https://science.nasa.gov/moon/facts/
   Uitleg: NASA: gemiddelde afstand 238.855 mijl (384.400 km) = 384,4 duizend km; op hele duizendtallen 384.

### 10. `legendary-r2-377c54ea65e2` (2026-12-25): 86 + 22 = 108

1. NL: Hoeveel miljard zenuwcellen bevat het menselijk brein?
   EN: How many billion neurons are in the human brain?
   Antwoord: 86. Vraag-id: `nr3`. Bron: https://www.nih.gov/news-events/nih-research-matters/scientists-build-largest-maps-date-cells-human-brain
   Uitleg: NIH beschrijft circa 86 miljard zenuwcellen; dit is een biologisch gemiddelde, geen vast aantal per persoon.
2. NL: Hoeveel maanden duurt de dracht van een Afrikaanse olifant?
   EN: How many months is an African elephant pregnant?
   Antwoord: 22. Vraag-id: `r2-128`. Bron: https://en.wikipedia.org/wiki/African_elephant
   Uitleg: Wikipedia: kalveren worden geboren na een draagtijd van 22 maanden.
3. NL: Hoeveel millimeter breed is een golfhole?
   EN: How wide is a golf hole, in millimetres?
   Antwoord: 108. Vraag-id: `r2-129`. Bron: https://www.usga.org/etc/designs/usga/content/rule-book/rule-14253.html
   Uitleg: USGA-regelboek: de hole is 4¼ inch (108 mm) breed; 4¼ inch is 107,95 mm.

### 11. `legendary-r2-f9ce7359e236` (2026-12-26): 184 + 43 = 227

1. NL: Hoeveel meter hoog is de Space Needle in Seattle?
   EN: How tall is the Space Needle in Seattle, in metres?
   Antwoord: 184. Vraag-id: `r2-130`. Bron: https://en.wikipedia.org/wiki/Space_Needle
   Uitleg: Wikipedia: hoogte 184,404 m (605 ft); op hele meters 184.
2. NL: Hoeveel meter breed is de binnenkant van de koepel van het Pantheon in Rome?
   EN: How wide is the interior of the Pantheon's dome in Rome, in metres?
   Antwoord: 43. Vraag-id: `r2-131`. Bron: https://en.wikipedia.org/wiki/Pantheon,_Rome
   Uitleg: Wikipedia: de hoogte tot het oculus en de diameter van de binnencirkel zijn allebei 43 meter.
3. NL: Hoeveel meter boven het water zijn de torens van de Golden Gate Bridge?
   EN: How high above the water are the Golden Gate Bridge's towers, in metres?
   Antwoord: 227. Vraag-id: `r2-033`. Bron: https://www.goldengate.org/bridge/history-research/statistics-data/design-construction-stats/
   Uitleg: Torens boven water: 227 m.

### 12. `legendary-r2-0c83a7aaea22` (2026-12-27): 221 + 48 = 269

1. NL: Hoeveel meter hoog is de Hoover Dam?
   EN: How tall is the Hoover Dam, in metres?
   Antwoord: 221. Vraag-id: `r2-132`. Bron: https://en.wikipedia.org/wiki/Hoover_Dam
   Uitleg: Wikipedia: hoogte 726,4 ft (221,4 m); op hele meters 221.
2. NL: Hoeveel meter hoog is de buitenmuur van het Colosseum in Rome?
   EN: How high is the outer wall of the Colosseum in Rome, in metres?
   Antwoord: 48. Vraag-id: `r2-133`. Bron: https://en.wikipedia.org/wiki/Colosseum
   Uitleg: Wikipedia: de buitenmuur is 48 meter (157 ft) hoog.
3. NL: Hoeveel meter lang was de Titanic?
   EN: How long was the Titanic, in metres?
   Antwoord: 269. Vraag-id: `r2-134`. Bron: https://en.wikipedia.org/wiki/RMS_Titanic
   Uitleg: Wikipedia: lengte 882 ft 9 in (269,1 m); op hele meters 269.

### 13. `legendary-r2-a5f18963443a` (2026-12-28): 84 + 50 = 134

1. NL: Hoeveel meter hoog is de General Sherman-boom?
   EN: How tall is the General Sherman tree, in metres?
   Antwoord: 84. Vraag-id: `r2-066`. Bron: https://home.nps.gov/seki/learn/nature/sherman.htm
   Uitleg: NPS: 83,8 m, afgerond 84.
2. NL: Hoeveel kilometer lang is de Kanaaltunnel?
   EN: How long is the Channel Tunnel, in kilometres?
   Antwoord: 50. Vraag-id: `r2-069`. Bron: https://www.orr.gov.uk/monitoring-regulation/rail/networks/channel-tunnel
   Uitleg: De Britse spoorwegtoezichthouder geeft 50 km.
3. NL: Hoeveel meter hoog is de Sydney Harbour Bridge?
   EN: How high is the Sydney Harbour Bridge, in metres?
   Antwoord: 134. Vraag-id: `r2-135`. Bron: https://en.wikipedia.org/wiki/Sydney_Harbour_Bridge
   Uitleg: Wikipedia: hoogte 134 m (440 ft).

### 14. `legendary-r2-be8818175a30` (2026-12-29): 16 × 7 = 112

1. NL: Hoeveel meter bedraagt het gemiddelde verschil tussen eb en vloed in de Fundybaai?
   EN: How many metres is the average tidal range in the Bay of Fundy?
   Antwoord: 16. Vraag-id: `r2-136`. Bron: https://en.wikipedia.org/wiki/Bay_of_Fundy
   Uitleg: Wikipedia: gemiddeld ongeveer 16 m (52 ft) getijverschil, het hoogste ter wereld.
2. NL: Hoeveel miljoen bloembollen worden er elk jaar in Keukenhof geplant?
   EN: How many million flower bulbs are planted at Keukenhof every year?
   Antwoord: 7. Vraag-id: `r2-137`. Bron: https://en.wikipedia.org/wiki/Keukenhof
   Uitleg: Wikipedia (volgens de officiële website): jaarlijks worden 7 miljoen bloembollen geplant.
3. NL: Hoeveel centimeter hoog was de Duitse dog Zeus aan de schouder?
   EN: How tall was Zeus the Great Dane at the shoulder, in centimetres?
   Antwoord: 112. Vraag-id: `r2-138`. Bron: https://www.guinnessworldrecords.com/world-records/tallest-dog-ever
   Uitleg: Guinness: 111,8 cm (44 inch) op 4 oktober 2011; op hele centimeters 112.

### 16. `legendary-r2-d635081b0158` (2026-12-31): 30 × 14 = 420

1. NL: Hoeveel meter lang kan een blauwe vinvis worden?
   EN: How long can a blue whale grow, in metres?
   Antwoord: 30. Vraag-id: `r2-139`. Bron: https://en.wikipedia.org/wiki/Blue_whale
   Uitleg: Wikipedia: grootste bevestigde lengte 29,9–30,5 m; we rekenen met 30.
2. NL: Hoeveel miljoen vierkante kilometer groot is Antarctica?
   EN: How many million square kilometres is Antarctica?
   Antwoord: 14. Vraag-id: `r2-140`. Bron: https://en.wikipedia.org/wiki/Antarctica
   Uitleg: Wikipedia: oppervlakte 14.200.000 km²; op hele miljoenen 14.
3. NL: Hoeveel ton weegt het internationale ruimtestation?
   EN: How many tonnes does the International Space Station weigh?
   Antwoord: 420. Vraag-id: `r2-141`. Bron: https://www.nasa.gov/international-space-station/space-station-facts-and-figures/
   Uitleg: NASA: massa 925.335 pond (419.725 kg) = 419,7 ton; op hele tonnen 420.

### 17. `legendary-r2-0c662d2c12e5` (2027-01-01): 210 + 111 = 321

1. NL: Hoeveel meter breed is elke deur van de Maeslantkering?
   EN: How wide is each gate of the Maeslant storm surge barrier, in metres?
   Antwoord: 210. Vraag-id: `r2-142`. Bron: https://www.rijkswaterstaat.nl/en/projects/iconic-structures/maeslant-barrier
   Uitleg: Rijkswaterstaat: 210 m is de breedte van elke deur van de Maeslantkering.
2. NL: Hoeveel meter hoog is St Paul's Cathedral in Londen?
   EN: How tall is St Paul's Cathedral in London, in metres?
   Antwoord: 111. Vraag-id: `r2-143`. Bron: https://en.wikipedia.org/wiki/St_Paul%27s_Cathedral
   Uitleg: Wikipedia: hoogte 365 ft (111 m).
3. NL: Hoeveel meter hoog is het Burj Al Arab-hotel in Dubai?
   EN: How tall is the Burj Al Arab hotel in Dubai, in metres?
   Antwoord: 321. Vraag-id: `r2-144`. Bron: https://en.wikipedia.org/wiki/Burj_Al_Arab
   Uitleg: Wikipedia: architectonische hoogte 321 m (1053 ft).

### 18. `legendary-r2-8a5b35addb1a` (2027-01-02): 44 + 65 = 109

1. NL: Hoeveel perrons heeft Grand Central Terminal in New York?
   EN: How many platforms does Grand Central Terminal in New York have?
   Antwoord: 44. Vraag-id: `r2-145`. Bron: https://en.wikipedia.org/wiki/Grand_Central_Terminal
   Uitleg: Wikipedia: 44 perrons, meer dan elk ander station ter wereld.
2. NL: Hoeveel meter hoog is Tower Bridge in Londen?
   EN: How tall is Tower Bridge in London, in metres?
   Antwoord: 65. Vraag-id: `r2-146`. Bron: https://en.wikipedia.org/wiki/Tower_Bridge
   Uitleg: Wikipedia: hoogte 213 ft (65 m).
3. NL: Hoeveel meter lang is het internationale ruimtestation van begin tot eind?
   EN: How long is the International Space Station from end to end, in metres?
   Antwoord: 109. Vraag-id: `r2-147`. Bron: https://www.nasa.gov/international-space-station/space-station-facts-and-figures/
   Uitleg: NASA: 356 voet (109 meter) van uiteinde tot uiteinde.

### 19. `legendary-r2-eed66e319331` (2027-01-03): 18 × 26 = 468

1. NL: Hoeveel meter hoog is elk presidentenhoofd op Mount Rushmore?
   EN: How tall is each president's head on Mount Rushmore, in metres?
   Antwoord: 18. Vraag-id: `r2-148`. Bron: https://en.wikipedia.org/wiki/Mount_Rushmore
   Uitleg: Wikipedia: de hoofden zijn 60 voet (18 m) hoog.
2. NL: Hoeveel meter hoog is de Brandenburger Tor in Berlijn?
   EN: How tall is the Brandenburg Gate in Berlin, in metres?
   Antwoord: 26. Vraag-id: `r2-149`. Bron: https://en.wikipedia.org/wiki/Brandenburg_Gate
   Uitleg: Wikipedia: hoogte 26 m (85 ft).
3. NL: Hoeveel meter hoog is de Oriental Pearl Tower in Shanghai inclusief antenne?
   EN: How tall is the Oriental Pearl Tower in Shanghai including its antenna, in metres?
   Antwoord: 468. Vraag-id: `r2-150`. Bron: https://en.wikipedia.org/wiki/Oriental_Pearl_Tower
   Uitleg: Wikipedia: hoogte met antenne 468 m (1535 ft).

### 20. `legendary-r2-327222ce48c0` (2027-01-04): 45 + 13 = 58

1. NL: Hoeveel centimeter hoog was Thumbelina op schofthoogte?
   EN: How tall was Thumbelina at the shoulder, in centimetres?
   Antwoord: 45. Vraag-id: `nr438`. Bron: https://www.guinnessworldrecords.com/news/2019/9/meet-the-smallest-horse-in-the-world-thats-shorter-than-a-greyhound-588674
   Uitleg: Guinness geeft 44,5 cm schofthoogte voor Thumbelina; op hele centimeters 45.
2. NL: Hoeveel meter lang is de Hubble-ruimtetelescoop?
   EN: How long is the Hubble Space Telescope, in metres?
   Antwoord: 13. Vraag-id: `r2-151`. Bron: https://en.wikipedia.org/wiki/Hubble_Space_Telescope
   Uitleg: Wikipedia: afmetingen 13,2 m × 4,2 m; op hele meters 13.
3. NL: Hoeveel miljoen kilometer is Mercurius gemiddeld van de zon verwijderd?
   EN: How many million kilometres is Mercury from the Sun on average?
   Antwoord: 58. Vraag-id: `r2-052`. Bron: https://science.nasa.gov/mercury/facts/
   Uitleg: NASA: gemiddelde afstand 58 miljoen km.

### 21. `legendary-r2-c3a5511d194e` (2027-01-05): 9 × 185 = 1665

1. NL: Hoeveel meter lang waren de langste vingernagels aan één hand, alle vijf de nagels bij elkaar?
   EN: How long were the longest fingernails on a single hand, in metres, with all five nails added together?
   Antwoord: 9. Vraag-id: `r2-152`. Bron: https://www.guinnessworldrecords.com/world-records/67701-longest-fingernails-single-hand-ever
   Uitleg: Guinness: 909,6 cm samen (Shridhar Chillal); op hele meters 9.
2. NL: Hoeveel meter hoog is de Euromast in Rotterdam inclusief antenne?
   EN: How tall is the Euromast in Rotterdam including its antenna, in metres?
   Antwoord: 185. Vraag-id: `r2-153`. Bron: https://en.wikipedia.org/wiki/Euromast
   Uitleg: Wikipedia: hoogte met antenne 184,6 m; op hele meters 185.
3. NL: Hoeveel treden heeft de Eiffeltoren van de grond tot de top?
   EN: How many steps does the Eiffel Tower have from the ground to the top?
   Antwoord: 1665. Vraag-id: `r2-154`. Bron: https://sete.toureiffel.paris/sites/default/files/2024-07/The%20Eiffel%20Tower%20Press%20Kit%20-%20July%202024.pdf
   Uitleg: Persmap Eiffeltoren (juli 2024): 1665 treden van de esplanade tot de top; bezoekers mogen er 674 beklimmen.

### 22. `legendary-r2-0fafd7e49822` (2027-01-06): 90 + 65 = 155

1. NL: Hoeveel duizend toeschouwers passen er in Wembley Stadium?
   EN: How many thousand spectators fit in Wembley Stadium?
   Antwoord: 90. Vraag-id: `r2-155`. Bron: https://en.wikipedia.org/wiki/Wembley_Stadium
   Uitleg: Wikipedia: capaciteit 90.000 (voetbal, rugby, boksen); bij concerten 75.000 tot 90.000 zittend plus 25.000 staand.
2. NL: Hoeveel meter hoog is het Sydney Opera House?
   EN: How tall is the Sydney Opera House, in metres?
   Antwoord: 65. Vraag-id: `r2-156`. Bron: https://en.wikipedia.org/wiki/Sydney_Opera_House
   Uitleg: Wikipedia: hoogte 65 m (213 ft).
3. NL: Hoeveel kilometer lang was de Berlijnse Muur rond West-Berlijn?
   EN: How long was the Berlin Wall around West Berlin, in kilometres?
   Antwoord: 155. Vraag-id: `r2-157`. Bron: https://berlin.de/mauer/en/history/construction-of-the-berlin-wall/the-wall-in-numbers
   Uitleg: Berlin.de: totale lengte van de grens rond West-Berlijn 155 km (43 km binnenstad, 112 km buitenring).

### 23. `legendary-r2-a76084e1bac3` (2027-01-07): 29 × 12 = 348

1. NL: Hoeveel volledige jaren leefde Bluey, de oudste hond ooit?
   EN: How many full years did Bluey, the oldest dog on record, live?
   Antwoord: 29. Vraag-id: `r2-158`. Bron: https://en.wikipedia.org/wiki/Bluey_(long-lived_dog)
   Uitleg: Guinness registreert Bluey met 29 jaar en 5 maanden (1910–1939); gevraagd zijn volledige jaren.
2. NL: Hoeveel meter lang kan een walvishaai worden?
   EN: How long can a whale shark grow, in metres?
   Antwoord: 12. Vraag-id: `r2-159`. Bron: https://en.wikipedia.org/wiki/Whale_shark
   Uitleg: Wikipedia: gemeten exemplaar van 12,1 m; op hele meters 12.
3. NL: Hoeveel meter steekt Uluru boven de vlakte uit?
   EN: How high does Uluru rise above the plain, in metres?
   Antwoord: 348. Vraag-id: `nr936`. Bron: https://uluru.gov.au/discover/highlights/amazing-facts/
   Uitleg: Parks Australia: Uluru steekt 348 m boven de omringende vlakte uit.

### 25. `legendary-r2-e3a351ddda18` (2027-01-09): 45 + 274 = 319

1. NL: Hoeveel kilogram kan een pasgeboren nijlpaard wegen?
   EN: How much can a newborn hippo weigh, in kilograms?
   Antwoord: 45. Vraag-id: `r2-078`. Bron: https://animals.sandiegozoo.org/animals/hippo
   Uitleg: San Diego Zoo geeft een geboortegewicht van 25 tot 45 kg; bovengrens 45.
2. NL: Hoeveel centimeter lang is het speelvlak van een tafeltennistafel?
   EN: How long is the playing surface of a table tennis table, in centimetres?
   Antwoord: 274. Vraag-id: `r2-160`. Bron: https://en.wikipedia.org/wiki/Table_tennis
   Uitleg: Wikipedia (regels tafeltennis): tafel 2,74 m lang = 274 cm.
3. NL: Hoeveel meter hoog is het Chrysler Building inclusief spits?
   EN: How tall is the Chrysler Building including its spire, in metres?
   Antwoord: 319. Vraag-id: `r2-161`. Bron: https://en.wikipedia.org/wiki/Chrysler_Building
   Uitleg: Wikipedia: hoogte met spits 1046 ft (319 m).

### 26. `legendary-r2-2876e14608bb` (2027-01-10): 35 × 60 = 2100

1. NL: Hoeveel gram suiker zit er in een blikje Coca-Cola van 330 ml?
   EN: How many grams of sugar are in a 330 ml can of Coca-Cola?
   Antwoord: 35. Vraag-id: `r2-162`. Bron: https://www.coca-cola.com/ng/en/about-us/faq/how-much-sugar-is-in-cocacola-original-taste
   Uitleg: Coca-Cola: 35 g suiker in een blikje van 330 ml (10,6 g per 100 ml).
2. NL: Hoeveel ton verf wordt er elke zeven jaar op de Eiffeltoren aangebracht?
   EN: How many tonnes of paint are applied to the Eiffel Tower every seven years?
   Antwoord: 60. Vraag-id: `r2-163`. Bron: https://en.wikipedia.org/wiki/Eiffel_Tower
   Uitleg: Wikipedia: onderhoud bestaat uit 60 ton verf elke 7 jaar.
3. NL: Hoeveel kilometer per uur kunnen de sterkste winden op Neptunus bereiken?
   EN: How fast can the strongest winds on Neptune blow, in kilometres per hour?
   Antwoord: 2100. Vraag-id: `nr523`. Bron: https://cnes.fr/en/folders/planet-neptune
   Uitleg: CNES beschrijft windsnelheden tot 2100 km/u op Neptunus.

### 27. `legendary-r2-7f6938c0a768` (2027-01-11): 40 + 56 = 96

1. NL: Hoeveel meter hoog spuit Old Faithful gemiddeld?
   EN: How high does Old Faithful erupt on average, in metres?
   Antwoord: 40. Vraag-id: `r2-164`. Bron: https://www.nps.gov/yell/planyourvisit/exploreoldfaithful.htm
   Uitleg: NPS: gemiddelde hoogte 130 ft (40 m); bereik 106 tot 180 ft.
2. NL: Hoeveel meter hoog is de Scheve Toren van Pisa?
   EN: How tall is the Leaning Tower of Pisa, in metres?
   Antwoord: 56. Vraag-id: `r2-165`. Bron: https://en.wikipedia.org/wiki/Leaning_Tower_of_Pisa
   Uitleg: Wikipedia: hoogte 55,86 m aan de lage kant en 56,67 m aan de hoge kant; op hele meters 56.
3. NL: Hoeveel meter hoog is de herbouwde torenspits van Notre-Dame in Parijs?
   EN: How tall is the rebuilt spire of Notre-Dame in Paris, in metres?
   Antwoord: 96. Vraag-id: `r2-166`. Bron: https://rebatirnotredamedeparis.fr/en/news/the-spire-of-notre-dame-de-paris-is-reborn
   Uitleg: Rebâtir Notre-Dame de Paris: de haan staat op zo’n 96 meter boven de grond; Wikipedia noemt 96 m.

### 29. `legendary-r2-efb3a70c0e7d` (2027-01-13): 92 + 180 = 272

1. NL: Hoeveel centimeter dik is een hoofdkabel van de Golden Gate Bridge?
   EN: How thick is a main cable of the Golden Gate Bridge, in centimetres?
   Antwoord: 92. Vraag-id: `r2-034`. Bron: https://www.goldengate.org/bridge/history-research/statistics-data/design-construction-stats/
   Uitleg: Diameter inclusief omwikkeling 0,92 m = 92 cm.
2. NL: Hoeveel meter hoog is The Gherkin in Londen?
   EN: How tall is the Gherkin in London, in metres?
   Antwoord: 180. Vraag-id: `r2-167`. Bron: https://en.wikipedia.org/wiki/30_St_Mary_Axe
   Uitleg: Wikipedia: dakhoogte 180 m (591 ft).
3. NL: Hoeveel kilogram weegt de nek van een giraffe?
   EN: How much does a giraffe's neck weigh, in kilograms?
   Antwoord: 272. Vraag-id: `r2-071`. Bron: https://animals.sandiegozoo.org/animals/giraffe
   Uitleg: San Diego Zoo: circa 272 kg.

### 30. `legendary-r2-8569cf61b8fd` (2027-01-14): 16 + 501 = 517

1. NL: Hoe vaak draait het internationale ruimtestation in 24 uur om de Aarde?
   EN: How many times does the International Space Station orbit Earth in 24 hours?
   Antwoord: 16. Vraag-id: `r2-168`. Bron: https://www.nasa.gov/international-space-station/space-station-facts-and-figures/
   Uitleg: NASA: in 24 uur maakt het ruimtestation 16 omlopen en ziet 16 zonsopgangen en zonsondergangen.
2. NL: Hoeveel meter diep is Lake Tahoe op het diepste punt?
   EN: How deep is Lake Tahoe at its deepest point, in metres?
   Antwoord: 501. Vraag-id: `r2-169`. Bron: https://en.wikipedia.org/wiki/Lake_Tahoe
   Uitleg: Wikipedia: maximale diepte 1645 ft (501 m).
3. NL: Hoeveel centimeter hoog is Michelangelo’s David inclusief gebeeldhouwde basis?
   EN: How tall is Michelangelo's David including its carved base, in centimetres?
   Antwoord: 517. Vraag-id: `nr345`. Bron: https://www.galleriaaccademiafirenze.it/en/artworks/david-michelangelo/
   Uitleg: Het museum geeft 517 cm inclusief de gebeeldhouwde basis.

