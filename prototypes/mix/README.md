# Netto, mix van A en B

Openen via een webserver (geen build nodig), bijvoorbeeld `prototypes/mix/index.html?p=13`. Zonder `?p=` begint puzzel 1. Volgorde: 1, 13, 5 en dan weer 1.

Verloop: drie keer gokken → eerste echte antwoord → jouw som kloppend maken → finale → uitslag.

## Een puzzel toevoegen
Een puzzel is een blok in `puzzles.js`: de vragen, de antwoorden, de droge zinnetjes en welke bouwstenen hij gebruikt. Schrijf vragen, feiten en bronnen letterlijk over uit `data/netto_puzzels_definitief.js`.

| Keuze | Mogelijkheden | Bestand |
|---|---|---|
| `world` per vraag | `rate`, `litter`, `dogs`, `fleet`, `flight`, `tower`, `time-elephant`, `time-flyer`, `time-paper` | `worlds.js`, `lengths.js`, `time.js` |
| `fix` | `tray` (aantallen, −) of `stack` (lengtes, ×) of `lanes` (stukken achter elkaar, +) | `sums.js`, `lengths.js`, `time.js` |
| `finale` | `fetch` (−) of `stack` (×) of `relay` (estafette, +) | `sums.js`, `lengths.js`, `time.js` |

Een nieuw ding (dier, voertuig) maak je in `models.js` en zet je in `THINGS` in `sums.js`. Een nieuwe wereld heeft `scene`, `reset()`, `set(n)`, `freeze()`, `add(i)`, `poof()`, `update()` en `view()` nodig en komt in `WORLD` in `game.js`.

## Tijd en optellen (`time.js`)
- De tijdwereld is een grote stopwatch waar iets op rondloopt, één vakje per tel. `time: { lap, rate, unit }` in de puzzel zegt hoeveel er in een rondje past, hoe snel het loopt en welke eenheid erachter staat. Meer dan een rondje wordt een toren.
- `lanes` en `relay` werken met elke eenheid: seconden, jaren (122 + 43 = 165) of aantallen (41 + 70 = 111). De finale duurt altijd ongeveer even lang; het tempo past zich aan en staat in beeld.
- `acts` zegt wie er meedoet: het eerste stuk, het tweede stuk en het totaal. Een nieuwe deelnemer zet je in `ACTORS`.

`gap` is de eenheid achter "Your sum is off by". `name` en `many` per vraag zijn voor de zin over je keuze op het eindscherm.

Let op: een feitje mag nooit het antwoord van een andere puzzel verklappen.

Het rekenen (−, +, ×, ÷) staat in `OP` in `game.js` en werkt al voor alle vier. Kies bij × en ÷ in `open` een factor, zodat het totaal altijd in hele stappen past.
