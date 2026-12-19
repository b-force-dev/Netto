# Puzzels maken

Open Vragenbank → Puzzels. Alleen vragen in het bakje Definitief doen mee.
De maker zoekt drie verschillende vragen met hele antwoorden die exact kloppen.
Klik op een vraag voor andere combinaties. De regels blijven daarbij gelden.

Standaard vallen × 1, ÷ 1 en sommen met drie getallen onder 20 af. Bij optellen en
aftrekken is het kleinste getal minstens 10% van het grootste. De drie categorieën
verschillen en de vragen delen geen belangrijk Engels woord van minstens vijf letters.
Er mag hoogstens één jaartal (1000–2100) en één begrip of foto in zitten.
Verouderende vragen vallen af, en vragen met "alleen NL" ook: het spel is eerst
Engels (eigenaar, 19-12-2026; regel `engels` in `tools/puzzel_kandidaten.py`).
Geen twee vragen van hetzelfde soort in één puzzel, zoals twee dieren of twee keer
fruit wegen. Minstens één vraag heeft goed of fantastisch van de
eigenaar of gemiddeld minstens 3,5 van spelers. Je kunt elke regel uitzetten.

Dezelfde drie vragen staan op één kaart. A + B = C, C − A = B en C − B = A zijn
vormen van dezelfde puzzel; onder "Andere vorm" kies je er een. Zonder keuze toont de
maker de bewerking die het minst in je definitieve puzzels zit. De drie vragen komen
ook uit drie verschillende onderwerpen van de Vragenbank (behalve Gemengd).

De score telt plezier, eigenaar (3, 4 of 5) en spelersgemiddelde per vraag op.
Een ontbrekende score telt als nul. Drie categorieën en een bruikbaar rekenverband
(de eerste twee regels) leveren elk vijf extra punten op.

**Definitief** reserveert alle drie vragen. Ook als je gebruikte vragen toont,
kun je ze niet dubbel goedkeuren. **Niet** sluit die combinatie uit.
Verdwijnt een vraag, is die niet meer definitief of klopt de som niet meer,
dan zie je de reden bij Ongeldig. De overige vragen zijn weer vrij. Bij herstel
krijgt een nieuwere definitieve puzzel voorrang als een vraag al bezet is.

## Opslag

De sleutel is `puzzel:<A>|<teken>|<B>|<C>`. Elke letter staat voor
`bestandsnaam-zonder-extensie/id`. Het teken is +, −, × of ÷.
Bij + en × staat de alfabetisch kleinste sleutel vooraan (JavaScript-stringvolgorde).
De bestaande keuring bewaart bestand `puzzels`, oordeel `goed` met
`✅ definitief` of `afgekeurd`. Zonder inlog blijft dit in de browser.

Gebruik Exporteer en voer in de repo de volgende opdrachten uit.

```
python tools/pas_beoordelingen_toe.py export.json --droog
python tools/pas_beoordelingen_toe.py export.json
python tools/controleer_puzzels_definitief.py
```

Puzzeloordelen gaan naar `puzzels/definitief.json`. Alleen gewone vraagoordelen
werken de kandidaatbestanden bij. De controle gebruikt de actuele antwoorden
en de opgeslagen stap van de eigenaar. ONGELDIG vraagt om nakijken in de
Vragenbank. FOUT betekent een verkeerde bestandsstructuur en geeft exitcode 1.

## Per vraag en wisselen

**📋 Per vraag** toont links alle vrije definitieve vragen met het aantal puzzels waarin
ze nog passen (sorteer op minste of meeste puzzels, leukste vraag of onderwerp). Rechts
staan de puzzels met de gekozen vraag. Begin bij "minste puzzels eerst": die vragen zijn
het lastigst te plaatsen.

Hebben meerdere vragen hetzelfde antwoord, dan staat er bij een vraag 🔁 met het aantal
andere vragen. Klik om te wisselen; de som blijft gelijk.

## Voorstellen van Claude

`puzzels/claude_voorstel.json` bevat puzzels die Claude voordraagt (sleutel, som, waarom).
In de Vragenbank staan ze in het bakje **🤖 Claude stelt voor**, zolang alle drie de vragen
definitief en vrij zijn en de eigenaar er nog niet over besliste. Voor agents:

```
python tools/puzzel_kandidaten.py --top 60          beste kandidaten, met alle gegevens
python tools/puzzel_kandidaten.py --met "Titanic"   puzzels met een bepaalde vraag
python tools/puzzel_kandidaten.py --json uit.json   alles, om zelf te filteren
python tools/puzzel_kandidaten.py --controleer      toets claude_voorstel.json
```

Een voorstel kan een definitieve puzzel vervangen met `"vervangt": "<oude sleutel>"` (bijvoorbeeld om een dubbel feit weg te halen). Keurt de eigenaar het goed, dan gaat de oude puzzel naar 👎 Afgekeurd.

Een goed voorstel: één bekend getal als houvast (pianotoetsen, Mandela, de cheeta), twee
verrassende schattingen, drie heel verschillende werelden, een verhouding waarbij het verband
echt helpt, en over de hele reeks ongeveer evenveel +, −, × en ÷. Geen vragen die alleen
voor Nederlanders leuk zijn.
