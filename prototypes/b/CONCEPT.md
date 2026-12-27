# Netto, versie B: "Make it true"

Invalshoek: het spelen zelf. De som is geen versiering meer, maar het ding waar je mee speelt.

## Wat er nu mis is

In Netto vul je drie losse vakken in. De `−` en de `=` staan ertussen, maar je hoeft er niets mee.
Je kunt 30 − 10 = 50 insturen en niemand zegt er iets van. Na één druk op de knop is het voorbij.

## Drie ideeën

1. **De brug.** A en B zijn planken, C is de overkant. Schat je goed, dan loopt een hond droog over.
   *Goed:* spannend. *Slecht:* je ziet het feit niet terug, en bij × en ÷ wordt een brug raar.
2. **Tot hier en niet verder.** Een teller loopt op en jij roept stop. Hoe langer je wacht, hoe meer punten.
   *Goed:* durf. *Slecht:* de som doet nog steeds niet mee, en het voelt snel als gokken.
3. **De som breekt.** Je schat drie feiten. Dan komen ze samen en blijkt je som niet te kloppen.
   Jij repareert hem: welk getal geeft toe? Daarna open je één echt antwoord, en dat breekt je som opnieuw.

## Keuze: nummer 3

- De som is hier het speelgoed. Hij is kapot, je ziet waarom, en jij kiest wat er verandert.
- Eén regel, en die kent iedereen al: **de som moet kloppen.**
- De tweede keer repareren is echt slim spelen: met één waarheid op tafel weet je ineens veel meer.
- Slechte schatters hebben een comeback. Goede schatters moeten durven blijven staan.

## Wat maakt de speler mee?

**De eerste 10 seconden.** Geen startscherm. Het onweert op een heuvel, er zit een enorme, rimpelige,
onverstoorbare hond in de regen. Boven haar staat de vraag, onder haar een grote knop: *Hold*.
Je houdt vast, de bliksem slaat in, het getal loopt op. Je laat los als het goed voelt. Dat is alles.

**Daarna.** Puppy's rollen de heuvel op zolang je vasthoudt. Dan de Concordes. Dan komt alles samen:
elke puppy pikt een bliksemflits, en elke flits die overblijft start één Concorde. Vrijwel altijd gaat dat mis:
flitsen zonder vliegtuig, of puppy's zonder flits. Kies wat er toegeeft, tot het klopt.

**De durf.** Je opent één van de drie echte antwoorden. Welke, dat kies jij. De teller loopt op naar jouw vlag, en eroverheen,
of stopt er ver voor. Je som breekt. Eén laatste reparatie.

**Het topmoment.** Je laat los en de echte som speelt zich af: de flitsen slaan in, de puppy's komen aangerend en
happen er elk één weg, en wat overblijft springt in de Concordes, die samen opstijgen. Dan pas staat er `44 − 24 = 20`.
Je hebt de som niet gelezen, je hebt hem zien gebeuren.

## Werkt dit voor de andere 17 puzzels?

Ja. Elke som is te lezen als: **een totaal bestaat uit twee delen** (+ en −) of **uit gelijke stapels** (× en ÷).
Er zijn maar twee toneelstukken nodig:

| Toneel | Voor | Kapot ziet eruit als |
|---|---|---|
| **De heuvel** | kleine − en + | dingen die overblijven of tekortkomen |
| **De torens** | × en ÷, en alle grotere getallen | twee torens die niet even hoog zijn |

De torens werken met lengte in plaats van losse dingen, dus 10.000 is niet moeilijker dan 10.
Vasthouden gaat steeds sneller; het getal kun je ook gewoon intikken.

Voorbeelden:

- **3 × 37 = 111** (honden die de Titanic overleefden × meters van de eerste vlucht van de Wright Flyer = hoogte van de maanraket).
  Drie vluchten op elkaar zijn precies zo hoog als de raket. Deze zit speelbaar in het prototype.
- **225 ÷ 25 = 9** (woorden van Eminem ÷ bliksem op het Empire State Building = baby's in één geboorte).
  Links de woordentoren, rechts 25 blokken van 9. Te hoge schatting? Dan steekt de rechtertoren erbovenuit.
- **500 × 20 = 10.000** (Harry Potters × kinderen van Bach = bitcoins voor twee pizza's).
  Twintig stapels van 500 naast de bitcointoren.

**Werk per puzzel:** drie kleine tekeningen in code en een paar zinnen. De hond, de puppy's, het geluid, de regels en
de torens blijven hetzelfde. Ik schat het op een klein stukje werk per puzzel, geen weken. De heuvel met eigen verhaal
(puppy's die flitsen eten) is een extraatje voor de mooiste puzzels.

## Kun je het antwoord wegrekenen?

- Je schat eerst alle drie zonder iets te zien. Er is geen balk met een einde of andere hint.
- Dat de som klopt, verraadt niets: er zijn eindeloos veel kloppende sommen.
- Met één antwoord open weet je bij + en − alleen hoe de andere twee samenhangen. Dat is de bedoeling: dat is het spel.
- Bij × en ÷ gaat het totaal altijd als laatste open. Anders kun je het delen (111 = 3 × 37) en is de spanning weg.
- Het geopende feit telt met je schatting van vóór het openen.

## Wat zit er echt in dit prototype?

- Speelbaar: puzzel 1 (44 − 24 = 20, de heuvel) en puzzel 13 (3 × 37 = 111, de torens). Direct openen kan met `?p=13`.
- Nog niet gebouwd: de + op de heuvel, de ÷ bij de torens, en de tekeningen voor de andere 16 puzzels.
- Score: per feit hoe dicht je zat (kleinste gedeeld door grootste getal), daarvan het gemiddelde. Je ziet ook wat je
  eerste gok waard was, zodat je merkt of het repareren je hielp.
- Tik tijdens de finale om sneller te gaan. Tik op de hond of op een puppy voor de lol.

## Bronnen

- Feiten: overgenomen uit `data/netto_puzzels_definitief.js` (met de bronlinks die daar staan).
- Alle beeld en geluid: zelf gemaakt in code. Er zijn geen plaatjes of geluidsbestanden.
- Lettertypes: Dela Gothic One en Figtree, via Google Fonts, beide onder de SIL Open Font License 1.1. Ze staan in deze map.
- De puppy's die flitsen eten zijn natuurlijk verzonnen toneel; de getallen en de feiten erbij zijn echt.
