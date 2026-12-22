# Nieuwe vragen maken (agents)

Netto is een dagelijkse schatquiz: drie vragen met een heel getal als antwoord vormen samen A op B = C.
Engelstalig, internationaal. Je maakt alleen vragen, geen puzzels. **Kwaliteit boven kwantiteit:** liever
20 topvragen dan 50 matige. Lees ook `docs/review_agent.md` ("Vraagregels" en "Smaak van de eigenaar").

## Wat een topvraag is

Een bekend ding + een getal dat verrast + je kunt redeneren naar een schatting. Voorbeelden die de
eigenaar en testspelers top vonden: "Hoeveel cm groeit bamboe op één dag?" (91); "Hoeveel olifanten
liepen in 1884 over de Brooklyn Bridge?" (21); "Hoeveel zanglagen nam Queen op voor Bohemian
Rhapsody?" (180); "Hoe groot was de eerste oplage van Harry Potter?" (500); "Hoeveel jaar duurde de
langste hikaanval?" (68). Een klein verhaal in een paar woorden mag; een onbekende naam krijgt een
soortwoord ("de Japanse loper").

Niet: schoolboek- of atlasfeiten (lengte van rivieren, oppervlakte van landen, atoomnummers),
vakjargon, onbekende dingen zonder haak, saaie merkjaartallen, losse wedstrijdstatistieken, erg
Nederlandse onderwerpen, rekensommen, kleine gokgetallen zonder verrassing. Ook niet: getallen die
snel verouderen (aantal manen "in 2026", inwoners, prijzen, "tot nu toe" gewonnen); kies liever iets
dat vastligt, zoals een record dat al jaren staat of een gebeurtenis uit het verleden. Er zijn al veel
"in welk jaar"-vragen: maak die alleen als het jaartal echt verrast.

De speler moet een aanknopingspunt hebben. Niet: een onbekend persoon als onderwerp ("hoe snel rende
Jan Jansen?"); vraag dan naar het record zelf ("hoe snel rende de snelste mens ooit?"). Ook niet:
willekeurige maakrecords (langste hotdog, grootste kerstbal, zwaarste kaas): die zijn zo groot als de
makers wilden, er valt niets aan te schatten. Wel goed: records met een gewone maat ernaast (langste
huiskat, oudste kat, meeste mensen in een Mini).

Toets: kan een speler het antwoord begrenzen met iets wat hij al weet? Goed: Mozart was een wonderkind
(dus zijn eerste symfonie schreef hij als kind), Wembley heeft 90.000 plaatsen (dus duizenden toiletten).
Niet: details tellen van een gebouw dat de meeste spelers nooit zagen (ramen, zuilen, kroonluchters,
palen, reliëfs): 40 of 4000 voelt dan even goed, en schatten wordt gokken.

## Laatste vragenronde (vanaf 20-12-2026): origineel én kort

Doel: verrassen met hoeken die nog niet in de bank zitten (geen nieuwe "hoe zwaar is fruit X" of "in welk
jaar"). Kort is de eis: **streef naar 8 tot 10 woorden, hooguit ±80 tekens**. Een vraag die je pas na twee
keer lezen snapt, valt af. Hoeken die werken:

- **Achter de schermen van iets wat iedereen kent:** hoe lang, hoe vaak, hoeveel opnames, hoe zwaar het
  echte ding was (een beroemd liedje, film, spel, speelgoed, merk).
- **Het menselijk lichaam en gewone dingen met een verrassend getal** (wel een exact getal uit de bron).
- **Dierenrecords met een gewone maat ernaast** (zo snel als een auto, zo zwaar als een mens).
- **De eerste versie van iets wat je nu in je zak of huis hebt** (eerste telefoon, eerste foto, eerste website).
- **Een bekend ding in de vraag dat helpt begrenzen** ("Wembley, waar 90.000 mensen in passen").
- **Beroemde momenten met een getal dat niemand kent maar wel kan schatten** (olifanten over de Brooklyn Bridge).

## Regels per vraag

- **Het antwoord is nooit 0 of 1** (een heel getal van minstens 2).
- Eén korte zin (zie hierboven; hooguit ±115 tekens is de harde grens), NL en EN die precies hetzelfde vragen. Geen "ongeveer, minstens,
  circa / about, roughly, approximately, at least".
- Formuleren: begin met "Hoe hoog / lang / zwaar / ver / hard" en laat de eenheid weg (die staat bij
  het antwoord). Geen vakwoorden (schoft, takes, sokkel, kiel) en geen meetdetails ("bij de snelste
  betrouwbare meting", "inclusief tegengewichten", "4 GB", "in 2011"): die horen in de uitleg. Kies
  liever een gewone maat ("tot de fakkel", "tot de top van de schoorstenen") dan een technische.
  Noem hetzelfde ding overal hetzelfde (Christusbeeld, Elizabeth Tower). Eenheden in het Nederlands.
- Antwoord = het exacte getal uit de bron; alleen decimalen mag je wegronden. Metrisch. Geen aarde of
  heelal van miljoenen of miljarden jaren.
- Open de bron echt en citeer de zin letterlijk in `evidence_nl`. Betrouwbare bron (officiële site,
  Guinness, Wikipedia met bron, encyclopedie).
- Zoek eerst of de vraag al bestaat in `feiten/kandidaten/*.json` (ook `oud_*`, ook afgekeurde): geen
  dubbele (zelfde vraag of zelfde getal). Een ander getal over hetzelfde ding mag wel (Concorde: snelheid,
  aantal gebouwd en lengte).

## Bestand

`feiten/kandidaten/nieuw_<thema>.json`:
`{"theme": "...", "checked_on": "2026-12-17", "source_note": "Gemaakt door <model> op 17-12-2026; nog niet gekeurd.", "puzzles": [], "questions": [...]}`

Velden per vraag: `id` (kort, kebab-case), `question_en`, `question_nl`, `answer` (heel getal),
`unit` (Nederlands), `category`, `why_uncertain`, `source_url`, `checked_on`, `evidence_nl`,
`explanation_en`, `explanation_nl` (één zin met de leuke context). **Geen** `keuring`: een andere agent
keurt later. UTF-8, `ensure_ascii=False`, `indent=2`. `python -X utf8 tools/controleer_kandidaten.py`
moet 0 FOUT geven.

Commit op je eigen branch (`git -c user.name="Berend-WT" commit`, zonder Co-Authored-By) en push die
branch naar origin. Niet naar develop of main, geen PR. Meld: aantal vragen, je 5 beste, commit-hash.

## Keuren van een nieuwe set (andere agent)

Werk op een lokale branch vanaf de branch van de maker (`git checkout -B review-<naam> origin/<branch>`).
Keur elke vraag volgens `docs/keuring_handleiding.md`: bron openen en het getal exact terugvinden,
vraagregels controleren, plezier streng (twijfel tussen 3 en afkeuren = afkeuren), dubbel met de rest
van de bank = afkeuren. Kleine zinsverbetering mag (`goedgekeurd_na_aanpassing`). Push terug met
`git push origin HEAD:<branch>`. Meld: aantallen, redenen van afkeuren, de 3 sterkste, commit-hash.

## Lessen uit de keuringen (18-12-2026)

Zo vielen de meeste vragen af; vermijd ze vooraf:

- **Bovengrens of bereik in de bron** ("up to 150", "between 5,000 and 7,000", "some 280 lb", "about 1,000"):
  geen exact getal, dus afkeuren. Zoek een bron met één vast, gemeten getal.
- **Ronde schattingen** (500 acteurs, 1.200 figuranten, 2.000 eitjes, 5.000 jaar): afkeuren.
- **Omgerekend uit mijl/acre/pond** terwijl de bron geen metrisch getal geeft: liever niet; dan is het antwoord
  een afronding die de speler niet kan raden.
- **Regelboekmaten en spelaantallen** (puck, golfbal, Stratego 40, Boggle 16): weet je of niet, niet te schatten.
- **"Hoeveel mensen werkten aan film X"**: saai en meestal rond. Kies liever een getal met een verhaal (Jaws:
  159 opnamedagen in plaats van 55).
- **Aantal inzittenden of deelnemers** waarbij de verrassing in "allemaal" zit en niet in het getal.
- **Bekende onderwerpen met een "wauw"** scoorden het best: vleermuisbom (1.040), tuinstoel met ballonnen (42),
  gier op vlieghoogte (11.300 meter), ijsbeer die 687 kilometer zwom, Schwarzenegger met 17 regels tekst.
- Tekens: schrijf UTF-8 (é, ë, ï, ’), geen `?` in plaats van een accent.

## Lessen van de eigenaar (21-12-2026)

- **Een idee hebben is goed.** De speler begrenst met wat hij al weet (de jongste Nobelprijswinnaar was een
  schoolmeisje, dus 15 à 17). Zonder enig houvast is het puur gokken.
- **Andere bronnen:** niet vooral Guinness of Wikipedia, ook sites van makers en musea, interviews, making-of-artikelen,
  oude kranten, instituten. Hooguit 3 Guinness-records per set. Alleen links die je echt opende en die werken.
- **Andere vraagvormen:** "Hoe oud was ... toen ...", "Na hoeveel pogingen ...", "In hoeveel stukken ...",
  "Hoeveel dagen duurde het voordat ...".
- Geen records per minuut of achter elkaar, geen records van onbekende personen of van een dier in een aquarium,
  geen getallen die niemand zich kan voorstellen (decibel).
- Geen onbekende naam, game of product in de vraag; de naam mag in de uitleg.
- Geen getal in de vraag dat het antwoord weggeeft ("van de 97 mensen aan boord", "de 155 kilometer lange muur").
- De vraag moet in het algemeen kloppen ("een gordeldier krijgt 4 jongen" geldt maar voor één soort).
- De uitleg bevat alleen feiten die in een geopende bron staan. Verzin geen bijzin.
- Toppers: 10.000 bitcoins voor twee pizza's, 15 minuten op de Everest-top, 37.112 keer LEGO klikken.

## Wat de eigenaar echt goedkeurt (22-12-2026, porties 5 en 6)

Van 39 vragen keurde hij er 13 goed en 26 af, ook veel vragen die maker en keurder "sterkst" noemden.

- **Goed:** iets wat iedereen kent, recht op en neer gevraagd. Prijs van de eerste Big Mac (45 cent), snelste LEGO-auto
  (111 km/u, fantastisch), batterijen in de eerste digitale camera (16), gewicht van de eerste draagbare computer (11 kg),
  kosten van de eerste tv-reclame (9 dollar), dagen na de eerste harttransplantatie (18), overlevenden van de Hindenburg (62),
  wachttorens langs de Berlijnse Muur (302), jongste Nobelprijswinnaar (17).
- **Afgekeurd:** weetjes achter de schermen van film, muziek en games (Babe, Wonka, Elvis, Old Town Road, Tom Cruise,
  Angry Birds, Mario-noten, Barbie-outfits); medische of andere curiosa over één onbekend persoon (vasten, pacemakers,
  kunsthart, vlot op zee); bedrijfsanekdotes (FedEx, IKEA, Galaxy Fold); een leuk verhaal waarvan het getal zelf niets zegt.
- **Toets:** laat het verhaal weg. Is "Hoeveel/hoe zwaar/hoe duur was <bekend ding>?" dan nog steeds leuk? Zo niet: weg.
  Vraag liever naar het ding zelf dan naar een voorval eromheen.
- **Zeg duidelijk dat het om een record gaat** met een gewone overtreffende trap ("de langste tijd dat iemand ...", "de zwaarste ... ooit"; EN "the longest anyone has ..."). Alleen "ooit" is te vaag ("hoeveel dagen overleefde iemand ooit ..."). Anders denkt de speler dat het om een willekeurig
  geval gaat ("het kan ook 2 dagen zijn"). Records van gewone mensen in extreme situaties mogen dan wel (133 dagen op een vlot).
