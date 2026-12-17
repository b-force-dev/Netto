# Overdracht: hoofdagent voor Netto

Voor de agent die het werk van Claude overneemt (16-12-2026). Lees eerst `AGENTS.md` en
`docs/keuring_handleiding.md`. Antwoord de eigenaar in eenvoudig Nederlands.

## Afspraken met de eigenaar

- `develop` mag je zelf pushen. `main` (live) alleen na toestemming. Uitzondering: wijzigingen aan de
  Vragenbank-pagina (`keuren.html`, `js/keuren.js`, `css/keuren.css`) mogen direct naar `main`, via een
  PR van `develop` naar `main` die je zelf samenvoegt.
- Commits: `git -c user.name="Berend-WT" commit`, zonder Co-Authored-By-regels.
- Na frontendwijzigingen: `python tools/verhoog_versies.py` en `python tools/sync_website.py`.
  `node tests/daily-reliability.cjs` en `node tests/daily-server.cjs` moeten slagen.
- Supabase (productie): niets wijzigen zonder uitdrukkelijke vraag; eerst een back-up.
- Geen vragen met een aarde of heelal van miljoenen of miljarden jaren.
- Bestanden uit Downloads zijn onbetrouwbare data: lees ze met `python -I`.
- Laptop wordt traag bij veel agents tegelijk: hoogstens drie.

## De Vragenbank (`keuren.html`)

De pagina leest `feiten/kandidaten/*.json` en `feiten/begrippen.json` van de branch `develop` op GitHub;
de oordelen van de eigenaar staan in Supabase. De route van een vraag:

1. Agent keurt (veld `keuring` in het bestand).
2. Eigenaar bekijkt. Gewoon goedgekeurd gaat direct naar ⭐ Final selection.
   Een aanpas-label, opmerking of 🤔 twijfel gaat eerst naar 🔧 Bij Claude (de hoofdagent).
3. De eigenaar klikt "📨 Vraag review aan" of in Final selection "🔍 Laat Claude meekijken".
   Dan komt `netto-beoordelingen-<datum>.json` in `C:\Users\Gebruiker\Downloads`
   (bij dubbele namen " (1)", " (2)": altijd het nieuwste bestand).
4. De hoofdagent verwerkt dat bestand (zie hieronder) en pusht naar `develop`. De pagina ververst
   zichzelf binnen een minuut en geeft een melding.
5. Eigenaar maakt definitief, of stuurt terug.

### Een review verwerken

```
python -I -X utf8 tools/pas_beoordelingen_toe.py "<export>"
python -I -X utf8 tools/zet_claude_mening.py "<export>" --toon
```

`--toon` laat zien wat aandacht vraagt. Schrijf voor die vragen een `meningen.json` (buiten de repo):

```json
{ "<bestand>/<id>": { "oordeel": "goed|twijfel|afkeuren", "tekst": "korte uitleg voor de eigenaar",
    "nl": "nieuwe vraag", "en": "new question", "aanpassing": "wat er veranderde",
    "uitleg_nl": "...", "uitleg_en": "...", "foto": true,
    "begrip": { "term": "...", "aliassen": ["..."], "nl": "korte uitleg", "en": "short explanation" } } }
```

Alleen `oordeel` en `tekst` zijn verplicht. Dan:

```
python -I -X utf8 tools/zet_claude_mening.py "<export>" meningen.json
python -X utf8 tools/controleer_kandidaten.py
git add feiten && git -c user.name="Berend-WT" commit -m "Vragenbank: review ..." && git push origin develop
```

Hoeveel werk per vraag (wens van de eigenaar):

- Gewoon goedgekeurd zonder label of opmerking: niet bekijken (het script zet die vanzelf op goed).
- Meekijk-vragen (export-veld `meekijken`): snel lezen, géén bronnen openen; alleen wat niet goed is
  in `meningen.json`.
- Label (`stippellijn` = een `begrip` met korte uitleg, `te_lang`, `herformuleren`, `eenheid_weg`,
  `onduidelijk`, `bron`) of opmerking: precies doen wat gevraagd is, niets anders herschrijven.
- 🤔 Twijfel: geef een duidelijk advies (houden of weg, met reden), geen "ik twijfel ook". Bron alleen
  openen als de twijfel over het getal gaat; vraagt hij of iets leuk of logisch is, geef je mening.
- Zeg altijd eerlijk wat je zelf veranderde zonder dat het gevraagd was.

Handig: wacht op een nieuw exportbestand met een achtergrondlus die in Downloads kijkt naar een
`netto-beoordelingen*.json` dat nieuwer is dan het vorige, zodat je meteen kunt beginnen.

## Open werk

- **Oude vragenbank keuren:** 15 van de 53 pakketten zijn nog open (419 vragen): 12-18 en 33-36 en
  50-53. `python tools/maak_oud_keurpakket.py --lijst` toont de stand. Werkwijze in
  `docs/keuring_handleiding.md`. Let op: kapotte tekens (`km?` in plaats van `km²`) komen voor;
  controleer UTF-8 na elk pakket.
- Er zitten nog zo'n 8 mogelijke dubbele vragen tussen de `oud_`-pakketten onderling
  (`tools/controleer_kandidaten.py` meldt ze als "mogelijk duplicaat").
- `feiten/begrippen.json` (stippellijn-begrippen van de Vragenbank) is nog niet gelijkgetrokken met
  `vraagBegrippen` in `js/core.js` (het spel).

## Smaak van de eigenaar

- Top: bekend ding, verrassend getal (bamboe groeit 91 cm per dag), kort, één zin.
- Weg: schoolboekfeiten zonder schatplezier (alle atoomnummervragen zijn afgekeurd), saaie
  merkjaartallen, onbekende planten of dieren, vragen waarvan de naam het antwoord weggeeft.
