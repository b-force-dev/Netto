# Netto, mix van A en B

Openen via een webserver (geen build nodig), bijvoorbeeld `prototypes/mix/index.html?p=13`. Zonder `?p=` begint puzzel 1.

Verloop: drie keer gokken → eerste echte antwoord → jouw som kloppend maken → finale → uitslag.

## Een puzzel toevoegen
Een puzzel is een blok in `puzzles.js`: de vragen, de antwoorden, de droge zinnetjes en welke bouwstenen hij gebruikt. Schrijf vragen, feiten en bronnen letterlijk over uit `data/netto_puzzels_definitief.js`.

| Keuze | Mogelijkheden | Bestand |
|---|---|---|
| `world` per vraag | `rate`, `litter`, `dogs`, `fleet`, `flight`, `tower` | `worlds.js`, `lengths.js` |
| `fix` | `tray` (aantallen, −) of `stack` (lengtes, ×) | `sums.js`, `lengths.js` |
| `finale` | `fetch` (−) of `stack` (×) | `sums.js`, `lengths.js` |

Een nieuw ding (dier, voertuig) maak je in `models.js` en zet je in `THINGS` in `sums.js`. Een nieuwe wereld heeft `scene`, `reset()`, `set(n)`, `freeze()`, `add(i)`, `poof()`, `update()` en `view()` nodig en komt in `WORLD` in `game.js`.

Het rekenen (−, +, ×, ÷) staat in `OP` in `game.js` en werkt al voor alle vier. Kies bij × en ÷ in `open` een factor, zodat het totaal altijd in hele stappen past.
