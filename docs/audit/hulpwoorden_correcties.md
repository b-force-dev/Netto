# Hulpwoorden: correctielijst voor alle vragen

Datum: 12 december 2026. Dit is een onderzoeksverslag. **Er is geen enkel speelbaar bestand aangepast**, niets naar `main`, niets in Supabase. Een bouwagent verwerkt de lijst in `docs/audit/hulpwoorden_correcties.json` daarna.

Regels (eigenaar): vraag zonder hulpwoorden en zonder bron of telwijze; antwoord is exact het getal uit de bron (alleen decimalen worden naar een heel getal afgerond); nuance staat in de uitleg; vage-grens-vragen mogen blijven met één bron; kan het niet eerlijk, dan `schrappen`. De 30 proefresultaten zijn hergebruikt (in de kolom `reden` staat 'Proefresultaat nrXXX').

## Tellingen

Totaal **124** unieke vragen (een vraag in meerdere bestanden is één keer geteld, met alle vindplaatsen; 239 vindplaatsen).

| Status | Aantal | Betekenis |
|---|---|---|
| `tekst` | 78 | Alleen de vraag- en uitlegtekst verandert; het antwoord blijft. |
| `antwoord_wijzigt` | 36 | Het antwoord wordt het brongetal; sommen met deze vraag kloppen niet meer. |
| `schrappen` | 6 | Geen eerlijke bron of geen eerlijke vraag. |
| `onbevestigd` | 4 | Bron niet te openen of geen bevestiging gevonden; niet aanraken tot er meer bekend is. |

Per groep: hulpwoord: 85, bron_in_vraag: 24, afgerond_antwoord: 6, meer_dan: 5, proef_zonder_hulpwoord: 3, ronde2_keuring: 1.

- `hulpwoord`: hulpwoord in de vraagtekst (ongeveer, afgerond, ruim, minstens, naar schatting, ...).
- `bron_in_vraag`: 'volgens ...' of 'according to ...' in de vraag.
- `meer_dan`: 'Meer dan hoeveel ...' (drempelvragen; zelfde behandeling als in de proef).
- `afgerond_antwoord`: geen hulpwoord in de vraag, maar het antwoord is afgerond terwijl de bron een exacter getal geeft.
- `proef_zonder_hulpwoord`: proefvragen zonder hulpwoord (nr258, nr1489, nr1378), voor volledigheid.
- `ronde2_keuring`: extra geval uit de keuring van PR #38.

Niet aangepast, wel beoordeeld: 'gemiddeld', 'maximaal', 'minimaal', 'op het diepste punt' e.d. zijn definities en blijven. Ook 'meestal'/'doorgaans'/'typisch' (wielen van een tuk-tuk, poten van een insect, windturbinebladen, stadsbus, Titanen, kever, Bengaalse tijger) zijn niet als hulpwoord behandeld: ze staan niet in de lijst van de eigenaar en de vraag is zonder die woorden niet eerlijker. De eigenaar kan dat anders willen.

## Vragen waarvan het antwoord wijzigt

| Vraag (oud) | Antwoord oud → nieuw | Bron | Puzzels |
|---|---|---|---|
| Hoeveel piramides telt Egypte ongeveer? (nr770) | 120 → **138** | https://en.wikipedia.org/wiki/Egyptian_pyramids | 1 |
| Ruim hoeveel miljoen passagiers verwerkte Atlanta Airport, de drukste luchthaven ter werel (nr1317) | 104 → **105** | https://en.wikipedia.org/wiki/Hartsfield%E2%80%93Jackson_Atlanta_Inter | 2 |
| Hoeveel meter bedroeg Felix Baumgartners spronghoogte op 14 oktober 2012 volgens de FAI, a (nr264) | 39000 → **38969** | https://www.fai.org/news/baumgartner%E2%80%99s-records-ratified-fai | 2 |
| Hoeveel meter ligt de Dode Zee ongeveer onder zeeniveau? (nr944) | 430 → **431** | https://nl.wikipedia.org/wiki/Dode_Zee | 3 |
| Hoeveel miljard kilometer legt licht af in één lichtjaar, afgerond? (nr525) | 9460 → **9461** | https://en.wikipedia.org/wiki/Light-year | 5 |
| Hoeveel kilogram aluminium zit er ongeveer in een gemiddelde auto? (nr359) | 200 → **205** | https://www.automotiveworld.com/analysis/will-aluminium-shape-the-futu | 3 |
| Hoeveel liter water is volgens de gangbare berekening nodig om één kilogram rundvlees te p (nr371) | 15000 → **15415** | https://en.wikipedia.org/wiki/Water_footprint | 1 |
| Uit hoeveel eilanden bestaat Indonesië, afgerond op duizendtallen? (nr843) | 17000 → **17508** | https://en.wikipedia.org/wiki/Geography_of_Indonesia | 3 |
| Hoeveel soorten worst kent de Duitse keuken ongeveer? (nr723) | 300 → **1500** | https://en.wikipedia.org/wiki/Cuisine_of_Germany | 1 |
| Hoeveel push-ups deed Charles Servizio in 24 uur in april 1993, afgerond op duizendtallen? (nr1314) | 46000 → **46001** | https://www.guinnessworldrecords.com/world-records/most-push-ups-in-24 | 5 |
| Hoeveel kilometer lang was de historische Zijderoute ongeveer? (nr1006) | 7000 → **6400** | https://en.wikipedia.org/wiki/Silk_Road | 1 |
| Hoeveel vierkante kilometer is de oppervlakte van Japan ongeveer? (nr301) | 378000 → **377974** | https://en.wikipedia.org/wiki/Geography_of_Japan | 2 |
| Hoeveel kilogram woog de zwaarste schildpad ooit, volgens het National Museum Wales? (nr1309) | 916 → **914** | http://web.archive.org/web/2024/https://museum.wales/articles/1009/The | 3 |
| Hoeveel verkeerslichten zijn er ongeveer in New York City? (nr1494) | 13500 → **13543** | https://www.nyc.gov/html/dot/html/infrastructure/signals.shtml | 3 |
| Hoeveel kilometer breed is de Sahara van noord naar zuid ongeveer op het breedste punt? (nr849) | 2000 → **1800** | https://en.wikipedia.org/wiki/Sahara | 1 |
| Hoeveel kilometer per uur is de baansnelheid van het ISS ongeveer? (nr1439) | 27600 → **28200** | https://en.wikipedia.org/wiki/International_Space_Station | 5 |
| Hoeveel meter diep is het Victoriameer op het diepste punt ongeveer? (nr289) | 84 → **81** | https://en.wikipedia.org/wiki/Lake_Victoria | 1 |
| Hoeveel tegels bedekken ongeveer het dak van het Sydney Opera House? (nr816) | 1000000 → **1056006** | https://en.wikipedia.org/wiki/Sydney_Opera_House | 1 |
| Hoeveel kilometer lang is de kustlijn van Noorwegen ongeveer, inclusief eilanden? (nr270) | 25000 → **28953** | https://en.wikipedia.org/wiki/Coastline_of_Norway | 2 |
| Ruim hoeveel meter lang was de recordhotdog van Novex in Paraguay in 2011? (nr444) | 203 → **204** | https://www.guinnessworldrecords.com/world-records/longest-hot-dog | 2 |
| Ruim hoeveel duizend inwoners had Luxemburg op 1 januari 2023? (nr838) | 660 → **660809** | https://statistiques.public.lu/en/actualites/2023/stn21-population-202 | 2 |
| Hoeveel kilometer breed is de Kalahariwoestijn ongeveer? (nr859) | 900 → **1600** | https://www.britannica.com/place/Kalahari-Desert | 1 |
| Hoeveel kilometer lang is het Victoriameer ongeveer? (nr274) | 337 → **359** | https://en.wikipedia.org/wiki/Lake_Victoria | 1 |
| Hoeveel kilometer lang is de kustlijn van Japan ongeveer? (nr269) | 29750 → **29751** | https://en.wikipedia.org/wiki/Geography_of_Japan | 1 |
| Hoeveel vierkante kilometer is de oppervlakte van het Baikalmeer ongeveer? (nr978) | 31700 → **31722** | https://en.wikipedia.org/wiki/Lake_Baikal | 3 |
| Hoeveel filialen heeft Decathlon wereldwijd ongeveer? (nr47) | 1700 → **1902** | https://en.wikipedia.org/wiki/Decathlon_(retailer) | 4 |
| Hoeveel kilometer lang is de kustlijn van Canada ongeveer? (nr868) | 202080 → **243042** | https://en.wikipedia.org/wiki/Geography_of_Canada | 3 |
| Hoeveel vierkante kilometer is het Victoriameer ongeveer? (nr979) | 69500 → **59947** | https://en.wikipedia.org/wiki/Lake_Victoria | 2 |
| Hoeveel kilometer is de diameter van Jupiter ongeveer? (nr1426) | 139820 → **139822** | https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html | 2 |
| Hoeveel meter diep is de Grand Canyon op het diepste punt? (nr930) | 1857 → **1829** | https://www.nps.gov/grca/faqs.htm | 1 |
| Hoeveel Starbucks-winkels waren er eind boekjaar 2024? (nr368) | 40000 → **40199** | https://investor.starbucks.com/news/financial-releases/news-details/20 | 1 |
| Hoeveel kilogram kan een mannelijke Amerikaanse bizon wegen? (nr690, q690) | 900 → **907** | https://www.nps.gov/articles/15-facts-about-bison.htm | 4 |
| Hoeveel kilogram weegt een volwassen mannelijke giraffe gemiddeld? (nr650) | 1200 → **1192** | https://en.wikipedia.org/wiki/Giraffe | 1 |
| Hoeveel vogelsoorten zijn er geteld in het Amazoneregenwoud? (nr680) | 1300 → **1294** | https://en.wikipedia.org/wiki/Amazon_rainforest | 2 |
| Hoeveel ton goud werd in 2020 wereldwijd gewonnen? (nr45) | 3000 → **3030** | https://pubs.usgs.gov/myb/vol1/2020/myb1-2020-gold.pdf | 3 |
| Hoeveel keer per minuut klopt het hart van een kolibrie tijdens het vliegen maximaal? (nr155) | 1200 → **1260** | https://en.wikipedia.org/wiki/Hummingbird | 0 |

### Puzzels met een kapotte som

Per puzzel de huidige som en welke vraag verandert. De som moet opnieuw worden samengesteld of de puzzel valt af; een brongetal wordt nooit aangepast om een som te laten kloppen. Zie ook de bijzondere gevallen onderaan.

- **race** `pool-009`, som `120 + 859 = 979`: q1: 120→138 (nr770)
- **race** `pool-011`, som `50 × 800 = 40000`: q3: 40000→40199 (nr368)
- **race** `pool-014`, som `1956 − 1852 = 104`: q3: 104→105 (nr1317)
- **race** `pool-029`, som `39000 + 11000 = 50000`: q1: 39000→38969 (nr264)
- **race** `pool-031`, som `430 × 22 = 9460`: q1: 430→431 (nr944); q3: 9460→9461 (nr525)
- **race** `pool-043`, som `65 × 200 = 13000`: q2: 200→205 (nr359)
- **race** `pool-044`, som `15000 ÷ 2500 = 6`: q1: 15000→15415 (nr371)
- **race** `pool-057`, som `90 + 1857 = 1947`: q2: 1857→1829 (nr930)
- **race** `pool-060`, som `17000 ÷ 170 = 100`: q1: 17000→17508 (nr843)
- **race** `pool-062`, som `2008 − 300 = 1708`: q2: 300→1500 (nr723)
- **race** `pool-074`, som `2300 − 900 = 1400`: q2: 900→907 (nr690, q690)
- **race** `pool-079`, som `50 × 46000 = 2300000`: q2: 46000→46001 (nr1314)
- **race** `pool-095`, som `7000 × 54 = 378000`: q1: 7000→6400 (nr1006); q3: 378000→377974 (nr301)
- **race** `pool-105`, som `150 + 916 = 1066`: q2: 916→914 (nr1309)
- **race** `pool-107`, som `90 × 150 = 13500`: q3: 13500→13543 (nr1494)
- **race** `pool-112`, som `156000 ÷ 1300 = 120`: q2: 1300→1294 (nr680)
- **race** `pool-143`, som `95 × 2000 = 190000`: q2: 2000→1800 (nr849)
- **race** `pool-144`, som `27600 ÷ 9200 = 3`: q1: 27600→28200 (nr1439)
- **race** `pool-147`, som `28 × 3 = 84`: q3: 84→81 (nr289)
- **race** `pool-159`, som `22 × 1000000 = 22000000`: q2: 1000000→1056006 (nr816)
- **race** `pool-187`, som `50 × 500 = 25000`: q3: 25000→28953 (nr270)
- **race** `pool-197`, som `118 + 85 = 203`: q3: 203→204 (nr444)
- **race** `pool-211`, som `12 × 55 = 660`: q3: 660→660809 (nr838)
- **race** `pool-221`, som `900 ÷ 45 = 20`: q1: 900→1600 (nr859)
- **breinkrakers** `bk-103`, som `38 × 425 + 850 = 17000`: q4: 17000→17508 (nr843)
- **breinkrakers** `bk-104`, som `425 × 38 + 850 = 17000`: q4: 17000→17508 (nr843)
- **breinkrakers** `bk-107`, som `9460 − 168 ÷ 92 = 101`: q1: 9460→9461 (nr525)
- **breinkrakers** `bk-110`, som `7 × 630 + 5050 = 9460`: q4: 9460→9461 (nr525)
- **breinkrakers** `bk-113`, som `29750 ÷ 34 − 16 = 859`: q1: 29750→29751 (nr269)
- **breinkrakers** `bk-115`, som `31700 ÷ 4 + 75 = 8000`: q1: 31700→31722 (nr978)
- **breinkrakers** `bk-117`, som `13500 ÷ 27 − 100 = 400`: q1: 13500→13543 (nr1494)
- **breinkrakers** `bk-118`, som `40075 ÷ 35 + 55 = 1200`: q4: 1200→1192 (nr650)
- **breinkrakers** `bk-119`, som `1305 + 280 × 20 = 31700`: q4: 31700→31722 (nr978)
- **breinkrakers** `bk-123`, som `9460 ÷ 11 − 650 = 210`: q1: 9460→9461 (nr525)
- **breinkrakers** `bk-126`, som `39000 ÷ 125 + 54 = 366`: q1: 39000→38969 (nr264)
- **breinkrakers** `bk-129`, som `449 − 430 × 104 = 1976`: q2: 430→431 (nr944)
- **breinkrakers** `bk-130`, som `21196 ÷ 14 + 186 = 1700`: q4: 1700→1902 (nr47)
- **breinkrakers** `bk-144`, som `60 + 1300 × 50 = 68000`: q2: 1300→1294 (nr680)
- **breinkrakers** `bk-146`, som `1700 − 1449 × 8 = 2008`: q1: 1700→1902 (nr47)
- **breinkrakers** `bk-152`, som `828 + 440 × 25 = 31700`: q4: 31700→31722 (nr978)
- **breinkrakers** `bk-161`, som `46000 − 280 ÷ 120 = 381`: q1: 46000→46001 (nr1314)
- **breinkrakers** `bk-163`, som `46000 + 1650 ÷ 1906 = 25`: q1: 46000→46001 (nr1314)
- **breinkrakers** `bk-164`, som `1700 + 46000 ÷ 212 = 225`: q2: 46000→46001 (nr1314); q1: 1700→1902 (nr47)
- **breinkrakers** `bk-165`, som `46000 + 1700 ÷ 225 = 212`: q1: 46000→46001 (nr1314); q2: 1700→1902 (nr47)
- **breinkrakers** `bk-167`, som `25000 − 916 ÷ 2007 = 12`: q2: 916→914 (nr1309); q1: 25000→28953 (nr270)
- **breinkrakers** `bk-171`, som `27600 − 800 ÷ 200 = 134`: q3: 200→205 (nr359)
- **breinkrakers** `bk-172`, som `1835 × 110 + 230 = 202080`: q4: 202080→243042 (nr868)
- **breinkrakers** `bk-175`, som `1825 × 37 + 1975 = 69500`: q4: 69500→59947 (nr979)
- **breinkrakers** `bk-176`, som `37 × 1825 + 1975 = 69500`: q4: 69500→59947 (nr979)
- **breinkrakers** `bk-181`, som `630 − 115 × 200 = 103000`: q3: 200→205 (nr359)
- **breinkrakers** `bk-183`, som `202080 ÷ 480 + 79 = 500`: q1: 202080→243042 (nr868)
- **breinkrakers** `bk-186`, som `139820 ÷ 20 − 6961 = 30`: q1: 139820→139822 (nr1426)
- **breinkrakers** `bk-187`, som `139820 ÷ 20 − 30 = 6961`: q1: 139820→139822 (nr1426)
- **breinkrakers** `bk-188`, som `283 + 1822 × 96 = 202080`: q4: 202080→243042 (nr868)
- **breinkrakers** `bk-192`, som `452 + 88 × 700 = 378000`: q4: 378000→377974 (nr301)
- **breinkrakers** `bk-21`, som `3000 − 88 ÷ 104 = 28`: q1: 3000→3030 (nr45)
- **breinkrakers** `bk-22`, som `440 + 3000 ÷ 430 = 8`: q3: 430→431 (nr944); q2: 3000→3030 (nr45)
- **breinkrakers** `bk-24`, som `3000 − 88 ÷ 112 = 26`: q1: 3000→3030 (nr45)
- **breinkrakers** `bk-30`, som `227 × 48 + 104 = 11000`: q3: 104→105 (nr1317)
- **breinkrakers** `bk-49`, som `830 − 203 × 4 = 2508`: q2: 203→204 (nr444)
- **breinkrakers** `bk-5`, som `1938 ÷ 3 − 337 = 309`: q3: 337→359 (nr274)
- **breinkrakers** `bk-54`, som `9460 ÷ 55 − 9 = 163`: q1: 9460→9461 (nr525)
- **breinkrakers** `bk-56`, som `31 + 38 × 400 = 27600`: q4: 27600→28200 (nr1439)
- **breinkrakers** `bk-66`, som `216 × 128 − 27600 = 48`: q3: 27600→28200 (nr1439)
- **breinkrakers** `bk-68`, som `256 × 108 − 27600 = 48`: q3: 27600→28200 (nr1439)
- **breinkrakers** `bk-72`, som `144 × 192 − 48 = 27600`: q4: 27600→28200 (nr1439)
- **breinkrakers** `bk-8`, som `900 + 1914 ÷ 21 = 134`: q1: 900→907 (nr690, q690)
- **breinkrakers** `bk-93`, som `60 × 201 + 1440 = 13500`: q4: 13500→13543 (nr1494)
- **library** `a09f0c33-1f65-55b5-be39-7056bbed31f2` #32, som `900 ÷ 150 = 6`: q1: 900→907 (nr690, q690)
- **legendary-ronde1** `legendary-2e397a2a490b` #55, som `1576 − 660 = 916`: nr1309: 916→914 (nr1309); nr838: 660→660809 (nr838)
- **legendary-ronde1** `legendary-e29537b7072c` #96, som `900 + 2574 = 3474`: nr690: 900→907 (nr690, q690)

Totaal 71 puzzels raken een veranderd antwoord (race 24, breinkrakers 44, library 1, connection 0, legendary ronde 1 2).

Let op: bij `race` en `breinkrakers` staat de som als tekst in `calculation`/`formula` naast de losse antwoorden; die moeten samen worden bijgewerkt. Breinkrakers-sommen rekenen van links naar rechts (zie `data/netto_breinkrakers.js`).

## Schrappen

- **Hoeveel kaassoorten produceert Frankrijk ongeveer?** (nr725; 1 vindplaats(en)): Geen enkel exact brongetal: Wikipedia noemt 1.000 tot 1.600 soorten, De Gaulle 246. 300 staat nergens. Alternatief: een afgebakend feit (bv. aantal AOP-kazen, niet gecontroleerd). Proefresultaat nr725.
- **Wat is de totale geschatte lengte van alle bloedvaten in een volwassen menselijk lichaam in kilometers?** (nr128; 1 vindplaats(en)): De 100.000 km komt uit een oude, niet-onderbouwde berekening (Krogh); geen primaire bron. Recente schattingen voor capillairen: 9.000 tot 19.000 km. Wikipedia Circulatory system noemt het getal niet.
- **Hoeveel stenen staan er in de Stonehenge-hoofdstructuur ongeveer overeind?** (nr815; 1 vindplaats(en)): Wikipedia: de Q- en R-gaten 'hielden tot 80 staande stenen', waarvan nog maar 43 te herleiden. Er is geen bron voor 80 stenen die nu overeind staan. Alternatief: een afgebakend feit (bijv. 43 terug te vinden stenen).
- **Hoeveel kilometer lang is de kust van de Nederlandse Waddeneilanden ongeveer?** (nr1193; 1 vindplaats(en)): Geen bron voor de totale kustlengte van de Waddeneilanden; alleen strandlengtes per eiland die elkaar tegenspreken. Vage grens, maar geen enkele goede bron. Proefresultaat nr1193.
- **Hoeveel musea telt Amsterdam ongeveer?** (nr1224; 1 vindplaats(en)): nl-Wikipedia: 'bijna honderd musea'; toeristische bronnen noemen 47 tot 85. 80 staat in geen gezaghebbende bron. Telling hangt af van wat een museum is.
- **Hoeveel meter lang kan een walvishaai worden?** (r2-159; 1 vindplaats(en)): Ronde 2, r2-159 (puzzel 23, Daily 07-01-2027: 29 × 12 = 348). Wikipedia noemt 18,8 m als grootste betrouwbaar gemeten exemplaar; een groeistudie schat vrouwtjes gemiddeld op 14,5 m (12,1 m als aquariumdieren worden meegeteld). 12 volgt alleen uit die vermenging en is dus geen eerlijk antwoord op 'hoe lang kan een walvishaai worden'. Voor puzzel 23 is een andere vraag met antwoord 12 nodig, of een nieuwe som.

## Onbevestigd

- **Hoeveel apensoorten telt het Amazonegebied ongeveer?** (nr672, antwoord 100): Geen bron geeft een totaal voor het Amazonegebied: een INPA-scriptie verwacht 122 soorten (verwachting, geen telling), Brazilië telt 151 soorten en ondersoorten. 100 staat nergens.
- **Hoeveel kilogram staal zit er ongeveer in een gemiddelde auto?** (nr1076, antwoord 900): Wikipedia Automotive industry noemt geen staalgewicht per auto. Zoekresultaten noemen worldsteel ('ongeveer 900 kg') maar die pagina is niet geopend; Statista noemt 554 kg gewoon staal (VS/Canada 2017). Regio en definitie onduidelijk.
- **Meer dan hoeveel winkels had Aldi wereldwijd in 2024?** (nr1088, antwoord 12500): De opgegeven pdf (Solomon Partners) is niet te openen. Wikipedia noemt nu 'over 13.800 winkels in 18 landen', zonder jaar 2024. 12500 staat nergens. Een jaargetal uit een Aldi-jaarverslag nodig.
- **Hoeveel miljoen mensen namen gemiddeld per jaar deel aan de hadj in de periode 2000–2019?** (nr766, antwoord 2): Vraag naar het gemiddelde aantal deelnemers 2000-2019 (2 miljoen) is een eigen berekening; de pagina noemt geen gemiddelde en de jaartabel is niet uit te lezen. De proef noemde 2.269.145 als bewijs, niet bevestigd. Zoek de jaartallen bij GASTAT of schrap.

## Bijzonderheden voor de bouwagent

- **Dubbele feiten** (twee vragen, één feit): Indonesië nr843 en nr845 (beide 17508), Grote Muur nr858 en nr779 (beide 21196), Shakespeare nr627 en nr142 (beide 39), gemiddelde diameter aarde nr1443 en nr1441 (beide 12742). Houd één tekst per feit of laat ze samen staan; na het weghalen van 'volgens ...' zijn de teksten bijna gelijk.
- **Tekst als sleutel**: de vraagtekst is sleutel in `netto_bronnen.js`, `netto_fotos.js` en `netto_translations_en.js`; tekstwijzigingen horen via `tools/hernoem_vraag.py`, antwoordwijzigingen niet.
- **Legendary ronde 1** (`puzzels/legendary/selectie.json`): de kapotte sommen staan in de lijst hierboven onder `legendary-ronde1`; Luxemburg nr838 (660 → 660809) zit in puzzel 55.
- **Ronde 2 (r2-159, walvishaai)**: puzzel 23 (Daily 07-01-2027, 29 × 12 = 348) heeft een andere vraag met antwoord 12 nodig, of een nieuwe som.
- **Kolibrie nr155** (hartslag, 1200 → 1260) staat niet in de speelbare data; alleen de bank/vertaling hoeft te worden bijgewerkt.
- Bron-URL's: waar de live pagina niet openging (Britannica 403/503, FAI 403, BAS 202, museum.wales 403) is een archive.org-kopie gebruikt en dat staat in `bron_geopend`. Gebruik in de uitleg bij voorkeur een link die werkt.
- Sommige antwoorden wijzigen omdat de huidige Wikipedia-pagina een ander getal toont dan toen de vraag werd gemaakt (ISS-snelheid, Decathlon, Victoriameer, Canada, Japan). Het exacte brongetal en de datum staan in `brongetal_letterlijk`.
