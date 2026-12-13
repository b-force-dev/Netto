# Ronde 2 — keuzevoorstel

## Advies in één zin

Maak van de Daily de vaste start, houd solo speelbare modi dichtbij, zet het archief en de volledige puzzelcatalogus achter een duidelijke menuknop en verberg Live Rounds tijdelijk van de startpagina totdat er genoeg spelers of geplande kamers zijn.

## 1. Library-puzzelbank

De selectie van 27 september 2026 bevat 112 puzzels met 336 vraag-ID’s. De ID’s staan per puzzel in [`puzzelbank_status.json`](audit/puzzelbank_status.json). De aantallen hieronder volgen een strenge regel: een puzzel krijgt pas **goedgekeurd** als alle drie de antwoorden een vastgelegde broncontrole hebben. Een oude `APPROVED`-markering of bronlink telt niet als hercontrole.

| Status | Aantal | Keuze |
|---|---:|---|
| Goedgekeurd | 4 | Behouden. Alle drie de vraag-ID’s hebben een gedocumenteerde bronsteekproef. |
| Herstellen | 0 | Geen bewezen antwoordfout gevonden die nu al een reparatie rechtvaardigt. |
| Reserve | 108 | Nog niet publiceren als nieuw goedgekeurde inhoud. Eerst bronnen, afbakening en antwoorden nalopen. Reserve betekent niet dat het antwoord fout is. |
| Afwijzen (geloof) | 0 | In deze Library-selectie vond ik geen vraag over de leeftijd van aarde, zon of heelal, of over miljoenen jaren. Als zo’n vraag elders in de bank opduikt, afwijzen met deze reden. |

De vraagbank heeft brede onderwerpnamen, maar de oude moeilijkheidscontrole waarschuwt dat de niveaus redactionele inschattingen zijn en niet met spelers zijn gekalibreerd. De audit telt bovendien herhalende onderwerpclusters in de bredere bank. Houd bij selectie drie verschillende onderwerpen per puzzel aan; gebruik niveaus voorlopig als richtlijn.

Ik controleerde in deze ronde drie feiten opnieuw: Grand Canyon-lengte, aantal sterrenbeelden en de omlooptijd van Neptunus. De IAU bevestigt 88 sterrenbeelden en NASA circa 165 aardse jaren voor een Neptunusjaar. De Grand Canyon-bronnen geven een aandachtspunt: NPS FAQ noemt 277 mijl/446 km langs de rivier, terwijl de NPS-statistieken uit 2025 278 mijl/447 km melden. Kies één actuele afbakening vóór gebruik. Dit voorstel telt daarnaast 12 eerder gedocumenteerde controles mee; 11 waren rechtstreeks op de genoemde bronpagina gelezen, één via indexpassages. Dat zijn samen 15 broncontroles, geen controle van de hele bank. De drie nieuwe controles staan met links en uitkomst in de JSON.

## 2. Rol van de spelmodi

De code bevat alle zes gevraagde modi. De startpagina toont nu de Daily als grote hoofdkaart en daarnaast Puzzles, Puzzle Race, Find the Connection en Live Rounds. Daily Archive staat achter de Daily-knop en in het menu.

| Modus | Rol voor speler | Werkt met weinig spelers? | Advies voor startpagina |
|---|---|---|---|
| **Daily** | Eén gezamenlijke dagelijkse schattingspuzzel met drie vragen en een verband. | Ja; solo en zonder account. | **Hoofdkeuze** en eerste knop. |
| **Daily Archive** | Eerdere Dailies opnieuw spelen en voortgang bekijken. | Ja; solo. Archive-data komt uit de Daily-dienst en kan tijdelijk niet laden. | **Achter Daily/menu**; presenteer als vervolgstap, niet als tweede hoofdspel. |
| **Puzzles met niveaus** | Vrij oefenen in de Library, gefilterd op vier niveaus. Er zijn 112 puzzels. | Ja; solo/offline speelbaar. | **Secundaire kaart** onder “Meer manieren om te spelen”; uitleg dat niveaus voorlopig redactioneel zijn. |
| **Find the Connection** | Losse puzzels oplossen door de som achter drie vragen te vinden. | Ja; de selectie werkt solo. | **Secundaire kaart** op de startpagina. Dit sluit inhoudelijk aan op de hoofdgedachte van Netto. |
| **Puzzle Race** | Tegen de klok spelen; solo, online of met vrienden. | Solo wel; open online lobby alleen als er rooms/spelers zijn. De code heeft een lege-lobbytekst. | **Secundaire kaart** met “Solo of met vrienden”; niet de online lobby als standaardstart. |
| **Live Rounds** | Een host organiseert meerdere gelijktijdige rondes voor een groep. | Nee, niet als solo-ervaring; vraagt deelnemers en een account. | **Tijdelijk van startpagina verbergen**, bereikbaar via menu/uitnodigingslink. Toon het weer als er een actieve kamer of genoeg spelers zijn. |

## 3. Kleine bouwlijst na goedkeuring

1. **Startpagina en navigatie:** in `index.html`, `js/routes.js` en `js/library.js` Daily als hoofdroute houden; Daily Archive bij de Daily-vervolgstap; Library en Find the Connection onder “Meer manieren”; Live Rounds uit de zichtbare startkaarten halen en in het menu laten staan.
2. **Heldere verwachtingen:** in `index.html` en `js/live-rounds.js` de groepsbehoefte en accountgrens van Live Rounds uitleggen; lege lobby’s en tijdelijk ontbrekende archive-data een duidelijke volgende stap geven.
3. **Inhoud vrijgeven:** per reserve-item in `docs/audit/puzzelbank_status.json` de bronwaarde, definitie, datum en vertaling controleren; alleen volledig gecontroleerde puzzels toevoegen aan `puzzels/library_selectie_20260927.json` en via de bestaande generator bijwerken naar `data/netto_frontend_puzzels.js`.
4. **Levels en herhaling:** niveau alleen aanpassen met een korte redactionele reden; bij selectie dubbele onderwerpen en herhaalde sompatronen beperken. Werk alleen de geselecteerde Library-records bij in de Library-selectie en genereer de frontenddata opnieuw.
5. **Controle en publicatievoorbereiding:** validator, voorgeschreven dagelijkse tests en website-mirror uitvoeren; wijzigingslijst tonen en pas daarna een PR naar `develop` maken.

Geen van deze bouwstappen is in deze planronde uitgevoerd. Er is niets aan spelcode, database of Supabase gewijzigd.
