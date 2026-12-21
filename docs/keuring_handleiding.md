# Handleiding: vragen keuren voor Netto

Voor agents (Codex, OpenCode en andere) die vragen keuren. Lees ook `AGENTS.md`.

## Wat is Netto

Netto is een dagelijkse schatquiz. Een puzzel bestaat uit drie vragen met elk een heel getal als
antwoord; samen vormen ze een som A op B = C. De speler schat de getallen. Engels is de hoofdtaal,
Nederlands de tweede taal. Elke vraag heeft daarom een Engelse en een Nederlandse zin.

Nieuwe vragen staan in `feiten/kandidaten/*.json`. De eigenaar bekijkt ze daarna in de Vragenbank
(`keuren.html`) en maakt ze definitief. Jouw keuring is dus de eerste zeef: streng op juistheid,
eerlijk over plezier. De eigenaar keurt alles daarna nog zelf.

## Opdracht: de oude vragenbank keuren

De oude vragenbank (Excel, Library, Connection, Race, Breinkrakers; 1.539 vragen) is nooit door
deze keuring gegaan. `tools/maak_oud_keurpakket.py` knipt hem in 53 pakketten van 20 tot 40 vragen.

Per pakket:

1. `python tools/maak_oud_keurpakket.py --pakket N`
   Dit maakt `feiten/kandidaten/oud_NN_<categorie>.json`, zonder keuring. `--lijst` toont alle
   pakketten. Vragen die al in de vragenbank staan, laat het script vanzelf weg.
2. Keur elke vraag in dat bestand (zie hieronder) en vul de lege velden in.
3. `python -X utf8 tools/controleer_kandidaten.py` en los de FOUT-regels van jouw bestand op.
   De waarschuwing "mogelijk duplicaat met speelbank" is bij `oud_`-bestanden normaal: daar komen
   ze vandaan. Een duplicaat met een ander bestand in `feiten/kandidaten/` is wel een probleem: keur
   jouw vraag dan af met de opmerking "dubbel met <bestand>/<id>".
4. Commit alleen dat ene bestand (`git add feiten/kandidaten/oud_NN_*.json`) en push je eigen branch.
   Daarna het volgende pakket. Zo gaat er geen werk verloren als je limiet op is.

## Herkeuring op plezier (al gekeurde `oud_`-pakketten)

De eerste ronde keurde te mild op plezier. Loop daarom in een al gekeurd `oud_`-bestand elke vraag na
met `keuring.oordeel` = `goedgekeurd` of `goedgekeurd_na_aanpassing`, **zonder** `keuring.eigenaar`
(daar heeft de eigenaar al over beslist: niet aanraken).

- Geen bronnen openen; dat is al gedaan. Alleen het plezier opnieuw beoordelen (zie "Plezier").
- Zet `keuring.plezier_herkeurd` op de datum van vandaag.
- Valt hij af: `keuring.oordeel` wordt `afgekeurd`, bewaar het oude oordeel in
  `keuring.oordeel_voor_herkeuring`, en zet de reden voor in `keuring.opmerking`:
  "Herkeuring plezier: <reden>. " gevolgd door de oude opmerking.
- Blijft hij: pas `keuring.plezier` aan als het eerder te hoog of te laag was.
- Verander geen vraagzinnen, antwoorden of bronnen.

## Per vraag

1. Open de bron (`source_url`). Lukt dat niet, gebruik een archiefkopie (web.archive.org) of één
   andere gezaghebbende bron, en zet die in `keuring.bron_gezien_via`.
2. Zoek het antwoordgetal letterlijk op de pagina. Alleen goedkeuren als je het getal zelf zag.
   Zet het letterlijke stuk tekst in `keuring.brongetal`.
3. Toets de vraag aan de vraagregels hieronder. Pas de vraag aan als dat nodig is.
4. Vul in: `unit` (Nederlands, meervoud, bijvoorbeeld "kilometer", "inwoners", "jaar"),
   `why_uncertain` (één Nederlandse zin: waarom is dit lastig te schatten?), `checked_on`
   (vandaag, JJJJ-MM-DD), `explanation_nl` en `explanation_en` (één of twee korte zinnen bij het
   antwoord; daar horen de nuance, de precieze bronwaarde en de bron).
5. Zet het object `keuring`.

### Het object `keuring`

| Veld | Betekenis |
|---|---|
| `oordeel` | `goedgekeurd`, `goedgekeurd_na_aanpassing` of `afgekeurd` |
| `brongetal` | wat er letterlijk op de bronpagina staat |
| `bron_geopend` | `true` als je het getal op een geopende pagina zag |
| `bron_gezien_via` | de pagina waar je het getal echt zag, als dat niet `source_url` was |
| `plezier` | 1 tot 5 (zie hieronder); verplicht bij goedgekeurd |
| `opmerking` | korte Nederlandse uitleg van je oordeel |
| `gekeurd_op` | vandaag, JJJJ-MM-DD |
| `oud` | bij een aanpassing: de oude `question_en`, `question_nl`, en zo nodig `answer`, `unit` |
| `alleen_nl` | `true` als de vraag alleen voor Nederlanders leuk is (Elfstedentocht, Nederlandse tv) |

Zet `uitleg_of_foto: true` op de vraag zelf (niet in `keuring`) als het ding niet bij een gewone
Nederlander of Europeaan bekend is en een foto of uitleg nodig heeft.

### Plezier

- 5: legendary; iedereen kent het onderwerp, het getal verrast enorm.
- 4: sterk; bekend onderwerp, je zit er echt naast.
- 3: prima vraag.
- 2 of lager: keur af. "Goedgekeurd met plezier 2" bestaat niet.

Top: een bekend ding met een verrassend getal ("Hoeveel centimeter groeit bamboe per dag?").
Ook kleine antwoorden en bekende merken mogen (Toblerone, aantal Haribo-smaken).

**Een idee hebben is goed, geen reden om af te keuren** (eigenaar, 21-12-2026). Kan een speler het begrenzen (Malala was een schoolmeisje, dus 15 à 17; een cd duurt ruim een uur; Titanic 1912 en gevonden in de jaren 80), dan is dat juist het spel. Keur af op wat de speler ziet, niet op de bron: hij kent de bron, de slogan of het verhaal erachter niet. "Gok tussen 15 en 20" of "rekensom" is dus geen afkeurreden; wel: getal klopt niet met de bron, of de speler heeft echt geen enkel houvast.

**Wees streng op plezier** (eigenaar, 17-12-2026: "hoeveel atomen heeft magnesium ofzo, we zitten
niet in een scheikundetoets"). Bronnen checken blijft goed, maar een vraag die klopt is nog geen
goede vraag. Stel bij elke vraag twee vragen:

1. Kan een gewone speler hier naar redeneren en een schatting maken? (Bamboe: "een paar centimeter?
   een meter?" Ja. Atoomnummer van magnesium: je weet het of je gokt. Nee.)
2. Zegt hij bij het antwoord "wauw" of "dat had ik niet gedacht"?

Twee keer ja: plezier 4 of 5. Eén keer ja: plezier 3, alleen als het onderwerp echt bekend is.
Anders: afkeuren. Twijfel je tussen 3 en afkeuren, keur dan af; er zijn genoeg vragen.

Afkeuren, ook als de bron klopt (voorbeelden die de eigenaar zelf afkeurde):

- scheikunde en natuurkunde uit het schoolboek: atoomnummers, aantal elektronen, smeltpunten van
  stoffen die niemand kent;
- rekensommen en wiskunde (delers van 360, som van 1 tot 100);
- weetjes met een klein antwoord dat een gok is (Heathrow heeft 2 banen, 2 ijsreuzen);
- systemen uit één land die een Europeaan niet kent (Amerikaanse kiesmannen);
- aantal hoofdstukken of delen van een boek, aantal landen in een werelddeel;
- vragen waar de naam het antwoord al weggeeft (Big Five, trilogie).

Afkeuren: schoolboekfeiten die je weet of niet weet, maar niet kunt schatten. De eigenaar keurde op
16-12-2026 alle atoomnummervragen af ("Wat is het atoomnummer van koolstof?"). Hetzelfde geldt voor
vergelijkbare vragen: aantal landen in een werelddeel, aantal ribben, aantal hoofdstukken van een
boek. Netto is een schatspel; de speler moet kunnen redeneren naar een getal.

## Vraagregels van de eigenaar

- **Antwoord = het getal in de bron.** Bron zegt 1898, dan 1898 en nooit 1900. Alleen decimalen
  afronden naar een heel getal. Een som of antwoord nooit laten kloppen door een bronwaarde aan te
  passen.
- **Geen hulpwoorden:** ongeveer, minstens, circa, afgerond, ruwweg; Engels about, roughly,
  approximately, around, at least, rounded. De oude bank zit er vol mee: haal ze weg (dat is een
  aanpassing). Nuance hoort in de uitleg.
- **Een geschat getal uit de bron** mag blijven als het niet rond oogt (minstens twee significante
  cijfers, zoals 760 of 117.000). Een rond getal als 8.000 of 2.000: afkeuren.
- **Geen bron of telwijze in de vraag** ("volgens UNEP", "officieel"); dat gaat in de uitleg.
- **Kort:** één zin, hooguit ongeveer 115 tekens. Geen inleidende zin, geen ondertitel.
- **Onbekende namen:** staat er een naam in die de meeste mensen niet kennen, geef dan in een paar
  woorden houvast ("de oceaanlijner Queen Mary 2"), of keur af. De haak mag het antwoord niet
  weggeven. Planten, dieren of dingen die niemand kent: afkeuren, tenzij wereldberoemd.
- **Recordvragen** zonder jaartal of naam van het record: "Hoeveel gram woog de zwaarste peer ooit
  gemeten?", niet "de recordpeer uit 2011".
- **Jaartallen zuinig:** alleen in de vraag als het getal elk jaar verandert (bevolking, productie:
  "in 2025"). "In welk jaar ..."-vragen mogen gewoon; saaie merkjaartallen (Levi's 1873) niet.
- **Metrisch:** geen voet, mijl, inch, pond, ounce of mph. Geeft de bron ook een metrisch heel getal,
  gebruik dat; anders zelf omrekenen en afronden op een heel getal, met de precieze waarde in de
  uitleg. De eenheid hoeft niet in de vraag als hij vanzelf spreekt: het spel toont `unit`.
- **Geloof:** geen vragen met een aarde of heelal van miljoenen of miljarden jaren
  (ouderdom van gesteenten, sterren, fossielen in miljoenen jaren). Afkeuren.
- **Alleen hele getallen** als antwoord, geen negatieve getallen tenzij het echt niet anders kan.
- **Wat verandert:** prijzen, ranglijsten en "het huidige record" kunnen verouderen. Controleer
  ze extra goed, en zet een jaartal in de vraag als het getal elk jaar verandert.

## Vraagzinnen aanpassen

- Houd namen en het onderwerp; haal geen informatie weg die de vraag eenduidig maakt.
- Schrijf in echt UTF-8: ², é, ë, ø en – blijven die tekens, nooit `?`.
- Engelse en Nederlandse zin moeten hetzelfde vragen.
- Bewaar de oude zinnen in `keuring.oud` en zet `oordeel` op `goedgekeurd_na_aanpassing`.

## Git en grenzen

- Werk in je eigen worktree en branch. Commit alleen je eigen `oud_`-bestanden; geen `git add -A`.
- Nooit naar `main` pushen. Niets in Supabase wijzigen. Geen andere bestanden aanpassen.
- Commitberichten zonder Co-Authored-By-regels. Gebruik `git -c user.name="Berend-WT" commit`.
- Werk door tot je opdracht af is of je limiet op is. Meld aan het eind welke pakketten klaar zijn,
  hoeveel vragen goed, aangepast en afgekeurd zijn, en wat opviel.
