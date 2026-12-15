# Herbruikbare begripsuitleg

De goedgekeurde proef gebruikt een stippellijn onder een begrip in de vraag.
Hover, toetsenbordfocus of een klik/tik opent een korte uitleg. Escape, buiten
de uitleg klikken of het antwoordveld selecteren sluit de uitleg. De vraagtekst
en het antwoord blijven ongewijzigd. Dezelfde CSS volgt het lichte/donkere thema.

## Een begrip toevoegen

Voeg in `js/core.js` één item toe aan `vraagBegrippen`:

```js
{
  term: 'Parthenon',
  nl: 'Een oude Griekse tempel op de Akropolis in Athene.',
  en: 'An ancient Greek temple on the Acropolis in Athens.'
}
```

Optioneel: `aliassen: ['Andere schrijfwijze', 'English name']`.
De herkenning gebruikt de weergegeven, vertaalde vraag, negeert hoofdletters
en herkent alleen hele begrippen. Langere namen gaan voor kortere namen.
Leestekens in een begrip worden letterlijk behandeld, niet als zoekexpressie.
Gebruik unieke namen en aliassen, met een korte uitleg in beide talen.

Geen aparte markup, CSS of eventhandlers per woord nodig:
`verrijkVraagBegrippen(label, vraag)` verzorgt de koppeling,
`toonBegripUitleg(knop, uitleg)` de gedeelde tooltip.
De CSS-klassen zijn `.vraag-begrip` en `.vraag-begrip-uitleg`.

## Huidige afbakening

De stippellijn werkt in de Daily (`#dailyQuestionView`) en in Puzzels
(`#libraryQuestionList`, `#catalogusQuestionList`). Race, Live Rounds en Find
the Connection blijven zonder (eigenaar, 13-12-2026). Puzzels tonen hun eigen
Nederlandse vraagtekst (`q1_label_nl` enz.); die wordt dan doorzocht.

Gebruik zo weinig mogelijk stippellijnen, zeker in de Daily: liefst hoogstens
één per puzzel. Volgorde bij een onbekend ding (eigenaar, 13-12-2026):

1. Bekend ding: niets nodig.
2. Eén soortwoord in de vraag ("de oceaanlijner Queen Mary 2", "een Vitamix
   5200-blender"). Dit gaat altijd voor.
3. De puzzelfoto (één per puzzel).
4. Stippellijn: vooral voor begrippen of dingen zonder passend soortwoord
   (gaffelbok, Kármánlijn).
5. Lukt niets: alleen Race en Live Rounds.

Geen ondertitels (`subtitle`) meer bij nieuwe vragen: ze maken de kaart
drukker. Wat nodig is, gaat in de vraag, de foto, de stippellijn of de uitleg
na het antwoord.

Kandidaatvragen met `"uitleg_of_foto": true` mogen alleen in de Daily of
Puzzels als hun begrip in `vraagBegrippen` staat of als de puzzelfoto erbij
hoort. Anders gaan ze alleen naar Race en Live Rounds.

Uitleg beschrijft wat iets is, nooit het gevraagde aantal, jaartal of een hint
naar het antwoord. Vraag en antwoord mogen niet door deze voorziening wijzigen.
