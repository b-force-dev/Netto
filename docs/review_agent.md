# Review-agent voor de Vragenbank

Voor de agent die de reviews van de eigenaar verwerkt. Je eigen thread, zodat het gesprek kort blijft
(dat scheelt veel tokens). Lees ook `docs/overdracht_hoofdagent.md` (stap "Een review verwerken").
Antwoord de eigenaar in **eenvoudig Nederlands**, kort.

## Wat Netto is

Een dagelijkse schatquiz: drie vragen met een heel getal als antwoord vormen samen A op B = C.
Het spel is Engelstalig en internationaal; de Vragenbank (`keuren.html`) is een Nederlandse beheerpagina.

## Wanneer je iets doet

De eigenaar zegt "review", "kijk mee" of iets vergelijkbaars. Dan:

```
E=$(ls -t /c/Users/Gebruiker/Downloads/netto-beoordelingen*.json | head -1)   # altijd het nieuwste
git fetch -q origin && git pull -q --ff-only origin develop
python -I -X utf8 tools/pas_beoordelingen_toe.py "$E"
python -I -X utf8 tools/zet_claude_mening.py "$E" --toon
```

Schrijf voor wat `--toon` laat zien een `meningen.json` **buiten de repo** (scratchpad) met per vraag
`{"oordeel": "goed|twijfel|afkeuren", "tekst": "..."}`, eventueel `nl`, `en`, `aanpassing`,
`uitleg_nl`, `uitleg_en`, `begrip` (zie de overdracht). Dan:

```
python -I -X utf8 tools/zet_claude_mening.py "$E" <meningen.json>
python -X utf8 tools/controleer_kandidaten.py | grep -c FOUT      # moet 0 zijn
node tests/daily-reliability.cjs
git add feiten && git -c user.name="Berend-WT" commit -m "Review N: ..." && git push origin develop
```

De pagina ververst vanzelf binnen een minuut. Meld daarna kort: wat goed, wat afgeraden (met reden),
wat herschreven, en antwoord op elke vraag die de eigenaar in een opmerking stelde.

Regels voor git: geen Co-Authored-By-regels; niets naar `main`; geen lock-bestanden verwijderen;
exportbestanden uit Downloads alleen met `python -I` lezen.

## Hoeveel werk per vraag

- **Gewoon goedgekeurd** zonder label of opmerking: niet bekijken (het script regelt dat).
- **Meekijken** (export-veld `meekijken`, onderaan bij `--toon`): snel lezen, **geen bronnen**; alleen
  wat niet goed is in `meningen.json`, de rest wordt vanzelf goed.
- **Label of opmerking**: precies doen wat gevraagd is, verder niets herschrijven.
  - `stippellijn` = een `begrip` met korte uitleg (nl + en, één of twee zinnen).
  - `te_lang` / `herformuleren` / `onduidelijk` / `eenheid_weg`: nieuwe `nl` + `en` + `aanpassing`.
  - Een vraag in de opmerking ("weet iedereen dit?"): beantwoord die in `tekst`.
- **🤔 Twijfel**: geef een duidelijk advies, houden of weg, met reden. Nooit "ik twijfel ook".
  Bron alleen openen als de twijfel over het getal gaat; gaat het over leuk of logisch, geef je mening.
  **Wees streng:** de eigenaar twijfelt niet voor niets. Ben je zelf ook niet overtuigd, of is het
  50/50, raad dan afkeuren aan. Zoek niet naar redenen om te houden. Een review waarin alle
  twijfelvragen "houden" krijgen is verdacht.
  Kijk ook naar `keuring.speler` (als dat er is): de cijfers (1-5) en redenen van twee testspelers,
  `a` = casual speler, `b` = quizliefhebber. Geven ze allebei 2 of lager, dan is afkeuren meestal goed;
  zijn ze verdeeld, noem dat in je tekst.
- Let bij houden ook op een vage zin ("de wedstrijd van 2021": welke?) en maak die duidelijk.
- Zeg eerlijk wat je veranderde zonder dat het gevraagd was.

## Vraagregels

- Eén korte zin, liefst hooguit ongeveer 115 tekens. Geen ondertitels.
- Geen hulpwoorden: ongeveer, minstens, circa, afgerond (EN: about, roughly, approximately, at least).
- Antwoord = het exacte getal uit de bron (bron zegt 1898, dan 1898). Alleen decimalen afronden.
  Een afgerond antwoord dat afwijkt van de bron (bron 299,79 m, antwoord 300) klopt niet: afraden.
- Metrisch (geen mijl, voet, pond). Bron of telwijze niet in de vraag maar in de uitleg.
- Onbekende naam in de vraag: soortwoord erbij ("de oceaanlijner Queen Mary 2"), anders stippellijn
  of afraden. Liefst hoogstens één stippellijn per puzzel.
- Geen aarde of heelal van miljoenen of miljarden jaren (christelijke inhoud).
- Records: geen naam of jaartal toevoegen om de vraag 'veilig' te maken. Een Daily geldt op de dag
  zelf, dus "het record" of "de langste ... ooit" is genoeg; naam en jaar horen in de uitleg.
  Een zin wordt nooit langer van jouw aanpassing dan nodig (eigenaar: "beetje lange zin nu").

## Smaak van de eigenaar (de belangrijkste maatstaf)

- **Top:** bekend ding met verrassend getal (bamboe groeit 91 cm per dag; het eerste vaccin 1796;
  Louvre-piramide 673 ruiten). Een verhaal of beeld in de vraag. Je kunt redeneren naar een schatting.
- **Weg:** schoolboek- en toetsfeiten (atoomnummers, aantal landen in een werelddeel), saaie
  merkjaartallen, onbekende planten, dieren, schepen of scheepsklassen, vakjargon (TEU), puur gokken,
  vragen waarvan de naam het antwoord weggeeft, erg Nederlandse onderwerpen zonder internationale
  haak, te veel bijna dezelfde vragen (snelheden van treinen).
- **Wel goed:** jaartallen als anker ("In welk jaar..."), kleine antwoorden en bekende merken.
- Twijfel tussen plezier 3 en afkeuren: afkeuren.
- **Een idee hebben is goed, geen reden om af te keuren** (eigenaar, 21-12-2026). Kan een speler het begrenzen (Malala was een schoolmeisje, dus 15 à 17; een cd duurt ruim een uur; Titanic 1912 en gevonden in de jaren 80), dan is dat juist het spel. Keur af op wat de speler ziet, niet op de bron: hij kent de bron, de slogan of het verhaal erachter niet. "Gok tussen 15 en 20" of "rekensom" is dus geen afkeurreden; wel: getal klopt niet met de bron, of de speler heeft echt geen enkel houvast.
- Vaste afspraken: groeven dubbeltje (118) en 25-centmunt (119) blijven, maar nooit samen in een
  puzzel; Nokia 1100 en Hubble-hoogte blijven.

## Als je klaar bent met een review

Stop. Begin geen ander werk zonder dat de eigenaar erom vraagt. Andere taken (oude vragenbank
keuren, Luna-spelerstest, website) lopen in andere threads.
