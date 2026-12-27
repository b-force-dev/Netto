# Netto, versie A: jouw getal gebeurt

Invalshoek: het antwoord zelf als belevenis.

## Drie ideeën

1. **Jouw getal gebeurt echt.** Je tikt 80 en er vallen 80 puppy's uit de lucht. Daarna laat de werkelijkheid zien hoeveel het er echt waren, een voor een, dwars door jouw gok heen.
2. **De rechtbank.** Jij bent getuige, een droogkomische rechter legt je gok naast het bewijsstuk (een kist met 24 puppy's). Grappig, maar vooral tekst; na vijf puzzels ken je de grap.
3. **De val.** Je antwoord is een hoogte waar je van afspringt en onderweg passeer je het echte getal. Spannend, maar elk feit wordt dan dezelfde val. De puppy's en Concordes doen er niet meer toe.

**Keuze: idee 1.** Het feit is hier geen beloning onder een knopje, het feit is het spel. Je ziet bovendien meteen of je gok kan kloppen: 80 puppy's om een hond ziet er anders uit dan het getal 80. En ver ernaast zitten is juist leuk.

## Wat de speler meemaakt

**Eerste 10 seconden.** Geen menu. Je ziet de aarde, de vraag en cijfertoetsen, met "Type any number. It will happen." Je tikt een getal en de aarde krijgt zoveel bliksemflitsen per seconde. Bij de derde vraag staat je eigen som er al: "Your own sum: 100 − 8. Do you buy it?", met 92 Concordes in de lucht. Je mag dat getal houden, vervangen, of teruggaan.

**De onthulling.** Jouw versie verdwijnt en het echte aantal komt een voor een binnen.
- Te laag gegokt: het telt tot jouw getal en stopt. "8. Just like you said." Stilte. "Oh. There are more."
- Te hoog gegokt: jouw getal blijft als donkere spoken staan. Er komen 24 echte puppy's, en dan niets meer. "Your other 4,976 were never there."
- Bij de bliksem wordt een seconde uitgerekt. Bij jouw getal staat de tijd stil: "Your 10. Only 22% of the second is gone." Daarna zie je het op echte snelheid.

**Het topmoment.** De dingen doen zelf de som. Er staan 44 flitsen op de aarde. 24 puppy's komen uit de lucht en pakken er elk een, als een stok. De 20 flitsen die overblijven stijgen op en worden 20 Concordes. 44 − 24 = 20. Daarna kun je ook je eigen som zo laten uitvoeren.

## De andere 17 puzzels

Niet elke puzzel krijgt een eigen spel. Een feit bestaat uit een **ding** (een vorm in code) en een **manier van gebeuren**. Er zijn vier manieren nodig:

| Manier | Voor | Status |
|---|---|---|
| Een voor een binnenkomen | aantallen: puppy's, ballonnen, honden, kittens | gebouwd |
| Per seconde of per minuut | snelheid en ritme: bliksem, hartslag | gebouwd voor de bliksem |
| Groeien langs een lat | lengte en hoogte: Mona Lisa, konijn, raket | nog te maken |
| Tijd die doorloopt | leeftijd en duur: kat, hik, papieren vliegtuigje | nog te maken |

De finale hangt aan het rekenteken. **−** : het tweede pakt het eerste weg (gebouwd). **+** : twee groepen worden samen het derde. **×** : elk ding brengt zijn eigen groep mee. **÷** : de groep verdeelt zich, en elk groepje wordt er een.

Als de vier manieren en vier finales er zijn, is een nieuwe puzzel vooral: drie dingen vormgeven, drie kleuren kiezen en ongeveer tien korte zinnen schrijven.

### Drie voorbeelden

- **42 + 38 = 80** (ballonnen, Kanaaltunnel, oudste mens op de Everest). Ballonnen komen een voor een aan de tuinstoel van Larry Walters, tot hij opstijgt. De tunnel groeit per kilometer onder zee door. Finale: 42 ballonnen en 38 stukken tunnel stapelen zich op tot een berg van 80 treden, met Yuichiro Miura op de top.
- **35 × 12 = 420** (Nike-logo, Harry Potter, kittens). Dollarbiljetten vallen op een tekentafel. Bij de uitgevers vallen afwijzingsbrieven door de bus. Finale: 12 brieven, op elke brief komen 35 biljetten te liggen, en uit elk biljet kruipt een kitten.
- **225 ÷ 25 = 9** (Eminem, Empire State Building, negenling). Woorden schieten in een halve minuut voorbij. De bliksem slaat 25 keer in, een heel jaar in een paar tellen. Finale: 225 woorden vormen groepjes van 25, en elk van de 9 groepjes wordt een baby.

### Waar het lastig wordt

- Gevoelige feiten, zoals de 27 jaar gevangenis van Nelson Mandela, vragen een rustige vorm zonder grappen.
- Grote getallen, zoals 10.000 bitcoins, passen niet een voor een. Dan komt het binnen in stapels.
- Er worden hooguit 5.000 dingen getekend. Bij een hogere gok zegt het spel dat eerlijk.

## Techniek en bronnen

- three.js 0.180 via jsDelivr (MIT). Verder geen diensten en geen lettertypen van buiten.
- Alle vormen en geluiden worden in code gemaakt. De landgrenzen in `land.js` komen van Natural Earth (publiek domein, naturalearthdata.com).
- De feiten en bronnen komen uit `data/netto_puzzels_definitief.js`. "Flashes since you opened this page" is 44 keer het aantal seconden, dus een schatting ("about").
- `index.html#test` zet een klein testhaakje aan; spelers merken daar niets van.
- Openen kan alleen via een server (bijvoorbeeld `python -m http.server`), niet door te dubbelklikken.
