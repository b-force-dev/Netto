# Herkeuring van bestaande vragen (agents)

Voor agents die vragen nalopen die al door een agent zijn goedgekeurd, maar die de eigenaar nog niet
zag. Lees ook `docs/review_agent.md` ("Vraagregels" en "Smaak van de eigenaar") en de sectie "Plezier"
in `docs/keuring_handleiding.md`. Kwaliteit boven kwantiteit.

## Welke vragen

Alleen vragen in de bestanden die je opdracht noemt, met `keuring.oordeel` die begint met
`goedgekeurd` **en zonder `keuring.eigenaar`**. Een vraag met `keuring.eigenaar` raak je NOOIT aan.
Gebruik bij twijfel ook `keuring.speler` (cijfers 1-5 van twee testspelers: `a` casual, `b` quizfan).

## Per vraag één van vier uitkomsten

1. **Afkeuren** (zwak): een gewone speler kan niet naar een schatting redeneren én het antwoord
   verrast niet; schoolboek- of toetsfeit; vakjargon; onbekend ding zonder haak; erg Nederlands
   zonder internationale haak; bijna-dubbel met een andere vraag; vage of omslachtige vraag die niet
   te redden is. Twijfel tussen houden en afkeuren: afkeuren.
   Velden: `keuring.oordeel = "afgekeurd"`, `keuring.oordeel_voor_opruimen` = oud oordeel,
   `keuring.opruim_reden` = één korte Nederlandse zin, `keuring.opgeruimd_op = "2026-12-17"`.
2. **Zin aanpassen** (goede vraag, slechte zin): te lang (meer dan ±115 tekens), hulpwoorden
   (ongeveer, minstens, circa), eenheid die al in `unit` staat, naam zonder soortwoord, NL en EN
   zeggen niet hetzelfde. Bewaar eerst de oude zinnen:
   `vorige_vraag = {"nl": <oud>, "en": <oud>, "herschreven_op": "2026-12-17"}`, zet dan nieuwe
   `question_nl` en `question_en`, en `keuring.aanpassing` = wat er veranderde (kort).
   Het antwoord en de betekenis veranderen NIET. Zet géén `keuring.aangepast_op` (dat veld is voor
   wijzigingen die de eigenaar vroeg).
3. **Voordragen** (echt sterk): bekend ding, verrassend getal, je kunt redeneren, korte heldere zin,
   bron geopend (`keuring.bron_geopend` true), plezier 4 of 5, en als `keuring.speler` er is: beide ≥ 4.
   Velden: `keuring.voorgedragen = {"door": "<model>", "op": "2026-12-17", "reden": "<korte zin>"}`.
   De vraag komt dan in de Vragenbank direct in ⭐ Final selection, waar de eigenaar hem in één klik
   definitief maakt. Wees zuinig: alleen echte toppers (richtlijn: hooguit 1 op de 6).
   Een aangepaste zin (uitkomst 2) mag je ook voordragen als hij daarna echt sterk is.
4. **Laten staan**: prima vraag, niets te doen.

Bronnen open je alleen als het getal je verdacht lijkt. Is het getal fout of niet exact het brongetal
(bijv. 300 terwijl de bron 299,79 zegt): afkeuren met die reden.
Let op: alleen decimalen wegronden mag wél (bron 58,5 m → 59; 1164,2 kg → 1164). Afkeuren alleen als
het antwoord echt afwijkt: hele getallen veranderd (299,79 → 300), een grovere eenheid (7,353 km → 7),
of de bron zegt "meer dan" of "ongeveer" bij een rond getal.

## Techniek

- JSON als UTF-8 schrijven (`ensure_ascii=False`, `indent=2`), regeleinden behouden (CRLF blijft
  CRLF). Na afloop controleren dat er geen `?` op de plek van speciale tekens is gekomen (km², é, ë, ×).
- `python -X utf8 tools/controleer_kandidaten.py` moet 0 FOUT geven; `node tests/daily-reliability.cjs`
  moet slagen.
- Commit op je eigen branch (`git -c user.name="Berend-WT" commit`, zonder Co-Authored-By) en push
  die branch naar origin. Niet naar develop of main, geen PR.
- Meld aan het eind: aantallen per uitkomst, 5 voorbeelden van afgekeurd, alle aangepaste zinnen
  (oud → nieuw), alle voorgedragen vragen, en de commit-hash.
