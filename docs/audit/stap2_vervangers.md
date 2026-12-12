# Stap 2: vervangende vragen zoeken

Voorstel gemaakt door `tools/zoek_vervangers_stap2.py` (geen spelbestanden aangepast).

## Tellingen

- Aantal plekken (`antwoord_wijzigt`, `schrappen`, `onbevestigd`): 89
- Met vervanger: 13
- Zonder vervanger: 76

| Modus | Plekken | Met vervanger | Zonder vervanger |
|---|---:|---:|---:|
| breinkrakers | 51 | 5 | 46 |
| legendary-ronde1 | 3 | 0 | 3 |
| legendary-ronde2 | 1 | 1 | 0 |
| library | 1 | 0 | 1 |
| race | 33 | 7 | 26 |

## Vervangers

| Modus | Puzzel | Plek | Oude vraag (ids) | Antwoord | Gekozen vervanger (NL) | Plezier | Ronde 3 | Andere opties |
|---|---|---|---|---:|---|---:|---|---:|
| race | `pool-009` | `q1` | Hoeveel piramides telt Egypte ongeveer? (nr770) | 120 | Wat is de diameter van het wiel van het London Eye, in meter? (`londoneye-diameter`) | 2 | ja | 0 |
| race | `pool-014` | `q3` | Ruim hoeveel miljoen passagiers verwerkte Atlanta Airport, de drukste luchthaven ter wereld, in 2023? (nr1317) | 104 | Hoeveel kanonnen had Nelsons vlaggenschip HMS Victory? (`hms-victory-guns`) | 4 | ja | 0 |
| breinkrakers | `bk-30` | `q3` | Ruim hoeveel miljoen passagiers verwerkte Atlanta Airport, de drukste luchthaven ter wereld, in 2023? (nr1317) | 104 | Hoeveel kanonnen had Nelsons vlaggenschip HMS Victory? (`hms-victory-guns`) | 4 | ja | 0 |
| race | `pool-043` | `q2` | Hoeveel kilogram aluminium zit er ongeveer in een gemiddelde auto? (nr359) | 200 | Wat was het budget van de film Titanic (1997) van James Cameron, in miljoenen Amerikaanse dollars? (`titanic-film-budget`) | 3 | ja | 0 |
| breinkrakers | `bk-171` | `q3` | Hoeveel kilogram aluminium zit er ongeveer in een gemiddelde auto? (nr359) | 200 | Wat was het budget van de film Titanic (1997) van James Cameron, in miljoenen Amerikaanse dollars? (`titanic-film-budget`) | 3 | ja | 0 |
| breinkrakers | `bk-181` | `q3` | Hoeveel kilogram aluminium zit er ongeveer in een gemiddelde auto? (nr359) | 200 | Wat was het budget van de film Titanic (1997) van James Cameron, in miljoenen Amerikaanse dollars? (`titanic-film-budget`) | 3 | ja | 0 |
| race | `pool-143` | `q2` | Hoeveel kilometer breed is de Sahara van noord naar zuid ongeveer op het breedste punt? (nr849) | 2000 | Hoeveel exemplaren van Alice's Adventures in Wonderland werden er in 1865 in de eerste drukgang gedrukt? (`alice-1865-first-printing`) | 3 | ja | 1 |
| race | `pool-147` | `q3` | Hoeveel meter diep is het Victoriameer op het diepste punt ongeveer? (nr289) | 84 | Hoeveel kilogram woog de Spoetnik 1? (`sputnik-mass-g`) | 4 | ja | 0 |
| race | `pool-168` | `q2` | Hoeveel apensoorten telt het Amazonegebied ongeveer? (nr672) | 100 | Hoeveel trappen heeft het Paleis van Westminster in Londen? (`palace-of-westminster-staircases`) | 3 | ja | 0 |
| race | `pool-201` | `q2` | Hoeveel stenen staan er in de Stonehenge-hoofdstructuur ongeveer overeind? (nr815) | 80 | Hoe groot is de spanwijdte van de Airbus A380, in meter? (`a380-wingspan-cm`) | 4 | ja | 0 |
| breinkrakers | `bk-195` | `q2` | Hoeveel miljoen mensen namen gemiddeld per jaar deel aan de hadj in de periode 2000–2019? (nr766) | 2 | Hoeveel meter DNA zit er in één menselijke cel? (`dna_length`) | 3 | ja | 0 |
| breinkrakers | `bk-118` | `q4` | Hoeveel kilogram weegt een volwassen mannelijke giraffe gemiddeld? (nr650) | 1200 | Hoeveel kilometer lang is het Alpengebergte? (`alps_length`) | 3 | ja | 0 |
| legendary-ronde2 | `legendary-r2-a76084e1bac3` | `r2-159` | Hoeveel meter lang kan een walvishaai worden? (r2-159) | 12 | Hoeveel hotels zitten er in een standaard Monopoly-spel? (`monopoly-hotels`) | 3 | ja | 1 |

## Geen vervanger: de som moet opnieuw gemaakt worden

- **race** `pool-029` (`q1`, som `39000 + 11000 = 50000`): [nr264] Hoeveel meter bedroeg Felix Baumgartners spronghoogte op 14 oktober 2012 volgens de FAI, afgerond op duizendtallen? (oud antwoord `39000`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-126` (`q1`, som `39000 ÷ 125 + 54 = 366`): [nr264] Hoeveel meter bedroeg Felix Baumgartners spronghoogte op 14 oktober 2012 volgens de FAI, afgerond op duizendtallen? (oud antwoord `39000`, status `antwoord_wijzigt`)
- **race** `pool-031` (`q1`, som `430 × 22 = 9460`): [nr944] Hoeveel meter ligt de Dode Zee ongeveer onder zeeniveau? (oud antwoord `430`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-22` (`q3`, som `440 + 3000 ÷ 430 = 8`): [nr944] Hoeveel meter ligt de Dode Zee ongeveer onder zeeniveau? (oud antwoord `430`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-129` (`q2`, som `449 − 430 × 104 = 1976`): [nr944] Hoeveel meter ligt de Dode Zee ongeveer onder zeeniveau? (oud antwoord `430`, status `antwoord_wijzigt`)
- **race** `pool-031` (`q3`, som `430 × 22 = 9460`): [nr525] Hoeveel miljard kilometer legt licht af in één lichtjaar, afgerond? (oud antwoord `9460`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-54` (`q1`, som `9460 ÷ 55 − 9 = 163`): [nr525] Hoeveel miljard kilometer legt licht af in één lichtjaar, afgerond? (oud antwoord `9460`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-107` (`q1`, som `9460 − 168 ÷ 92 = 101`): [nr525] Hoeveel miljard kilometer legt licht af in één lichtjaar, afgerond? (oud antwoord `9460`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-110` (`q4`, som `7 × 630 + 5050 = 9460`): [nr525] Hoeveel miljard kilometer legt licht af in één lichtjaar, afgerond? (oud antwoord `9460`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-123` (`q1`, som `9460 ÷ 11 − 650 = 210`): [nr525] Hoeveel miljard kilometer legt licht af in één lichtjaar, afgerond? (oud antwoord `9460`, status `antwoord_wijzigt`)
- **race** `pool-044` (`q1`, som `15000 ÷ 2500 = 6`): [nr371] Hoeveel liter water is volgens de gangbare berekening nodig om één kilogram rundvlees te produceren? (oud antwoord `15000`, status `antwoord_wijzigt`)
- **race** `pool-060` (`q1`, som `17000 ÷ 170 = 100`): [nr843] Uit hoeveel eilanden bestaat Indonesië, afgerond op duizendtallen? (oud antwoord `17000`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-103` (`q4`, som `38 × 425 + 850 = 17000`): [nr843] Uit hoeveel eilanden bestaat Indonesië, afgerond op duizendtallen? (oud antwoord `17000`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-104` (`q4`, som `425 × 38 + 850 = 17000`): [nr843] Uit hoeveel eilanden bestaat Indonesië, afgerond op duizendtallen? (oud antwoord `17000`, status `antwoord_wijzigt`)
- **race** `pool-062` (`q2`, som `2008 − 300 = 1708`): [nr723] Hoeveel soorten worst kent de Duitse keuken ongeveer? (oud antwoord `300`, status `antwoord_wijzigt`)
- **race** `pool-079` (`q2`, som `50 × 46000 = 2300000`): [nr1314] Hoeveel push-ups deed Charles Servizio in 24 uur in april 1993, afgerond op duizendtallen? (oud antwoord `46000`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-161` (`q1`, som `46000 − 280 ÷ 120 = 381`): [nr1314] Hoeveel push-ups deed Charles Servizio in 24 uur in april 1993, afgerond op duizendtallen? (oud antwoord `46000`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-163` (`q1`, som `46000 + 1650 ÷ 1906 = 25`): [nr1314] Hoeveel push-ups deed Charles Servizio in 24 uur in april 1993, afgerond op duizendtallen? (oud antwoord `46000`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-164` (`q2`, som `1700 + 46000 ÷ 212 = 225`): [nr1314] Hoeveel push-ups deed Charles Servizio in 24 uur in april 1993, afgerond op duizendtallen? (oud antwoord `46000`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-165` (`q1`, som `46000 + 1700 ÷ 225 = 212`): [nr1314] Hoeveel push-ups deed Charles Servizio in 24 uur in april 1993, afgerond op duizendtallen? (oud antwoord `46000`, status `antwoord_wijzigt`)
- **race** `pool-095` (`q1`, som `7000 × 54 = 378000`): [nr1006] Hoeveel kilometer lang was de historische Zijderoute ongeveer? (oud antwoord `7000`, status `antwoord_wijzigt`)
- **race** `pool-095` (`q3`, som `7000 × 54 = 378000`): [nr301] Hoeveel vierkante kilometer is de oppervlakte van Japan ongeveer? (oud antwoord `378000`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-192` (`q4`, som `452 + 88 × 700 = 378000`): [nr301] Hoeveel vierkante kilometer is de oppervlakte van Japan ongeveer? (oud antwoord `378000`, status `antwoord_wijzigt`)
- **race** `pool-098` (`q1`, som `300 − 283 = 17`): [nr725] Hoeveel kaassoorten produceert Frankrijk ongeveer? (oud antwoord `300`, status `schrappen`)
- **race** `pool-105` (`q2`, som `150 + 916 = 1066`): [nr1309] Hoeveel kilogram woog de zwaarste schildpad ooit, volgens het National Museum Wales? (oud antwoord `916`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-167` (`q2`, som `25000 − 916 ÷ 2007 = 12`): [nr1309] Hoeveel kilogram woog de zwaarste schildpad ooit, volgens het National Museum Wales? (oud antwoord `916`, status `antwoord_wijzigt`)
- **legendary-ronde1** `legendary-2e397a2a490b` (`nr1309`, som `1576 − 660 = 916`): [nr1309] Hoeveel kilogram woog de zwaarste schildpad ooit, volgens het National Museum Wales? (oud antwoord `916`, status `antwoord_wijzigt`)
- **race** `pool-107` (`q3`, som `90 × 150 = 13500`): [nr1494] Hoeveel verkeerslichten zijn er ongeveer in New York City? (oud antwoord `13500`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-93` (`q4`, som `60 × 201 + 1440 = 13500`): [nr1494] Hoeveel verkeerslichten zijn er ongeveer in New York City? (oud antwoord `13500`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-117` (`q1`, som `13500 ÷ 27 − 100 = 400`): [nr1494] Hoeveel verkeerslichten zijn er ongeveer in New York City? (oud antwoord `13500`, status `antwoord_wijzigt`)
- **race** `pool-128` (`q3`, som `135000000 ÷ 1350 = 100000`): [nr128] Wat is de totale geschatte lengte van alle bloedvaten in een volwassen menselijk lichaam in kilometers? (oud antwoord `100000`, status `schrappen`)
- **race** `pool-144` (`q1`, som `27600 ÷ 9200 = 3`): [nr1439] Hoeveel kilometer per uur is de baansnelheid van het ISS ongeveer? (oud antwoord `27600`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-56` (`q4`, som `31 + 38 × 400 = 27600`): [nr1439] Hoeveel kilometer per uur is de baansnelheid van het ISS ongeveer? (oud antwoord `27600`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-66` (`q3`, som `216 × 128 − 27600 = 48`): [nr1439] Hoeveel kilometer per uur is de baansnelheid van het ISS ongeveer? (oud antwoord `27600`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-68` (`q3`, som `256 × 108 − 27600 = 48`): [nr1439] Hoeveel kilometer per uur is de baansnelheid van het ISS ongeveer? (oud antwoord `27600`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-72` (`q4`, som `144 × 192 − 48 = 27600`): [nr1439] Hoeveel kilometer per uur is de baansnelheid van het ISS ongeveer? (oud antwoord `27600`, status `antwoord_wijzigt`)
- **race** `pool-159` (`q2`, som `22 × 1000000 = 22000000`): [nr816] Hoeveel tegels bedekken ongeveer het dak van het Sydney Opera House? (oud antwoord `1000000`, status `antwoord_wijzigt`)
- **race** `pool-187` (`q3`, som `50 × 500 = 25000`): [nr270] Hoeveel kilometer lang is de kustlijn van Noorwegen ongeveer, inclusief eilanden? (oud antwoord `25000`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-167` (`q1`, som `25000 − 916 ÷ 2007 = 12`): [nr270] Hoeveel kilometer lang is de kustlijn van Noorwegen ongeveer, inclusief eilanden? (oud antwoord `25000`, status `antwoord_wijzigt`)
- **race** `pool-197` (`q3`, som `118 + 85 = 203`): [nr444] Ruim hoeveel meter lang was de recordhotdog van Novex in Paraguay in 2011? (oud antwoord `203`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-49` (`q2`, som `830 − 203 × 4 = 2508`): [nr444] Ruim hoeveel meter lang was de recordhotdog van Novex in Paraguay in 2011? (oud antwoord `203`, status `antwoord_wijzigt`)
- **race** `pool-211` (`q3`, som `12 × 55 = 660`): [nr838] Ruim hoeveel duizend inwoners had Luxemburg op 1 januari 2023? (oud antwoord `660`, status `antwoord_wijzigt`)
- **legendary-ronde1** `legendary-2e397a2a490b` (`nr838`, som `1576 − 660 = 916`): [nr838] Ruim hoeveel duizend inwoners had Luxemburg op 1 januari 2023? (oud antwoord `660`, status `antwoord_wijzigt`)
- **race** `pool-221` (`q1`, som `900 ÷ 45 = 20`): [nr859] Hoeveel kilometer breed is de Kalahariwoestijn ongeveer? (oud antwoord `900`, status `antwoord_wijzigt`)
- **race** `pool-228` (`q1`, som `900 ÷ 15 = 60`): [nr1076] Hoeveel kilogram staal zit er ongeveer in een gemiddelde auto? (oud antwoord `900`, status `onbevestigd`)
- **race** `pool-268` (`q1`, som `300 ÷ 100 = 3`): [nr1193] Hoeveel kilometer lang is de kust van de Nederlandse Waddeneilanden ongeveer? (oud antwoord `300`, status `schrappen`)
- **race** `pool-274` (`q1`, som `80 ÷ 16 = 5`): [nr1224] Hoeveel musea telt Amsterdam ongeveer? (oud antwoord `80`, status `schrappen`) — had 1 optie(s), maar limiet in `race` bereikt
- **breinkrakers** `bk-5` (`q3`, som `1938 ÷ 3 − 337 = 309`): [nr274] Hoeveel kilometer lang is het Victoriameer ongeveer? (oud antwoord `337`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-64` (`q1`, som `12500 − 92 ÷ 517 = 24`): [nr1088] Meer dan hoeveel winkels had Aldi wereldwijd in 2024? (oud antwoord `12500`, status `onbevestigd`)
- **breinkrakers** `bk-65` (`q1`, som `12500 − 92 ÷ 24 = 517`): [nr1088] Meer dan hoeveel winkels had Aldi wereldwijd in 2024? (oud antwoord `12500`, status `onbevestigd`)
- **breinkrakers** `bk-113` (`q1`, som `29750 ÷ 34 − 16 = 859`): [nr269] Hoeveel kilometer lang is de kustlijn van Japan ongeveer? (oud antwoord `29750`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-115` (`q1`, som `31700 ÷ 4 + 75 = 8000`): [nr978] Hoeveel vierkante kilometer is de oppervlakte van het Baikalmeer ongeveer? (oud antwoord `31700`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-119` (`q4`, som `1305 + 280 × 20 = 31700`): [nr978] Hoeveel vierkante kilometer is de oppervlakte van het Baikalmeer ongeveer? (oud antwoord `31700`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-152` (`q4`, som `828 + 440 × 25 = 31700`): [nr978] Hoeveel vierkante kilometer is de oppervlakte van het Baikalmeer ongeveer? (oud antwoord `31700`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-130` (`q4`, som `21196 ÷ 14 + 186 = 1700`): [nr47] Hoeveel filialen heeft Decathlon wereldwijd ongeveer? (oud antwoord `1700`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-146` (`q1`, som `1700 − 1449 × 8 = 2008`): [nr47] Hoeveel filialen heeft Decathlon wereldwijd ongeveer? (oud antwoord `1700`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-164` (`q1`, som `1700 + 46000 ÷ 212 = 225`): [nr47] Hoeveel filialen heeft Decathlon wereldwijd ongeveer? (oud antwoord `1700`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-165` (`q2`, som `46000 + 1700 ÷ 225 = 212`): [nr47] Hoeveel filialen heeft Decathlon wereldwijd ongeveer? (oud antwoord `1700`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-172` (`q4`, som `1835 × 110 + 230 = 202080`): [nr868] Hoeveel kilometer lang is de kustlijn van Canada ongeveer? (oud antwoord `202080`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-183` (`q1`, som `202080 ÷ 480 + 79 = 500`): [nr868] Hoeveel kilometer lang is de kustlijn van Canada ongeveer? (oud antwoord `202080`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-188` (`q4`, som `283 + 1822 × 96 = 202080`): [nr868] Hoeveel kilometer lang is de kustlijn van Canada ongeveer? (oud antwoord `202080`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-175` (`q4`, som `1825 × 37 + 1975 = 69500`): [nr979] Hoeveel vierkante kilometer is het Victoriameer ongeveer? (oud antwoord `69500`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-176` (`q4`, som `37 × 1825 + 1975 = 69500`): [nr979] Hoeveel vierkante kilometer is het Victoriameer ongeveer? (oud antwoord `69500`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-186` (`q1`, som `139820 ÷ 20 − 6961 = 30`): [nr1426] Hoeveel kilometer is de diameter van Jupiter ongeveer? (oud antwoord `139820`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-187` (`q1`, som `139820 ÷ 20 − 30 = 6961`): [nr1426] Hoeveel kilometer is de diameter van Jupiter ongeveer? (oud antwoord `139820`, status `antwoord_wijzigt`)
- **race** `pool-057` (`q2`, som `90 + 1857 = 1947`): [nr930] Hoeveel meter diep is de Grand Canyon op het diepste punt? (oud antwoord `1857`, status `antwoord_wijzigt`)
- **race** `pool-011` (`q3`, som `50 × 800 = 40000`): [nr368] Hoeveel Starbucks-winkels waren er eind boekjaar 2024? (oud antwoord `40000`, status `antwoord_wijzigt`)
- **race** `pool-074` (`q2`, som `2300 − 900 = 1400`): [nr690, q690] Hoeveel kilogram kan een mannelijke Amerikaanse bizon wegen? (oud antwoord `900`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-8` (`q1`, som `900 + 1914 ÷ 21 = 134`): [nr690, q690] Hoeveel kilogram kan een mannelijke Amerikaanse bizon wegen? (oud antwoord `900`, status `antwoord_wijzigt`)
- **library** `a09f0c33-1f65-55b5-be39-7056bbed31f2` (`q1`, som `900 ÷ 150 = 6`): [nr690, q690] Hoeveel kilogram kan een mannelijke Amerikaanse bizon wegen? (oud antwoord `900`, status `antwoord_wijzigt`)
- **legendary-ronde1** `legendary-e29537b7072c` (`nr690`, som `900 + 2574 = 3474`): [nr690, q690] Hoeveel kilogram kan een mannelijke Amerikaanse bizon wegen? (oud antwoord `900`, status `antwoord_wijzigt`)
- **race** `pool-112` (`q2`, som `156000 ÷ 1300 = 120`): [nr680] Hoeveel vogelsoorten zijn er geteld in het Amazoneregenwoud? (oud antwoord `1300`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-144` (`q2`, som `60 + 1300 × 50 = 68000`): [nr680] Hoeveel vogelsoorten zijn er geteld in het Amazoneregenwoud? (oud antwoord `1300`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-21` (`q1`, som `3000 − 88 ÷ 104 = 28`): [nr45] Hoeveel ton goud werd in 2020 wereldwijd gewonnen? (oud antwoord `3000`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-22` (`q2`, som `440 + 3000 ÷ 430 = 8`): [nr45] Hoeveel ton goud werd in 2020 wereldwijd gewonnen? (oud antwoord `3000`, status `antwoord_wijzigt`)
- **breinkrakers** `bk-24` (`q1`, som `3000 − 88 ÷ 112 = 26`): [nr45] Hoeveel ton goud werd in 2020 wereldwijd gewonnen? (oud antwoord `3000`, status `antwoord_wijzigt`)
