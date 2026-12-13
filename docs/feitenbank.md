# Feitenbank

De aparte map `feiten/` bevat `feitenbank.json`: een eerste brongebonden voorraad schaalvragen. De JSON is bedoeld als redactionele input voor puzzels en wordt niet door de website ingeladen. De bestaande Excel-vragenbank en de gegenereerde inhoudscatalogus blijven hun eigen rol houden.

## Inhoud en broncontrole

De bank bevat 376 feiten: landbevolking en landoppervlak in 2024, voor landen waarvoor de World Bank API een waarde publiceerde. Per feit staan een blijvende ID, Engelse vraag, Nederlandse vraag, afgerond geheel getal, eenheid, categorie, sterkte, directe API-bronlink, peildatum en bronnotitie. De bronwaarden zijn opgehaald uit de indicatorreeksen `SP.POP.TOTL` en `AG.LND.TOTL.K2`. De API-documentatie beschrijft de indicator- en land-endpoints: [World Bank Indicators API](https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-documentation).

Bevolking is weergegeven in miljoenen inwoners en afgerond op het dichtstbijzijnde miljoen; landoppervlak is afgerond op hele km². De notitie bewaart telkens de oorspronkelijke bronwaarde. Een puzzelsom is dus exact voor de gehele getallen die in het spel staan; het is geen bewering dat ruwe demografische bronwaarden onderling exact optellen. Waarden zijn gecontroleerd op 12 december 2026. Landen met een vraag in de twee geselecteerde legendary-edities zijn uit deze set weggelaten.

`sterk` markeert bevolkingsschalen vanaf tien miljoen: veel spelers zullen de orde van grootte lastig inschatten. `normaal` is gebruikt voor de overige bevolkingswaarden en de landoppervlakken. Dit is een redactionele eerste inschatting; speeldata kan die later bijstellen.

## Puzzels bouwen

1. Kies drie feiten met dezelfde eenheid en vergelijkbare vraagvorm. Combineer geen inwoners met km².
2. Gebruik de afgeronde `antwoord`-waarden om paren te vinden waarvoor `A + B = C` exact geldt.
3. Houd de drie landen verschillend en vermijd dat een puzzel alleen herkenbare grote landen gebruikt. Een minder bekend land kan de schattingsvraag sterker maken.
4. Neem de vraagtekst en eenheid ongewijzigd over. Houd in de puzzelregistratie de drie feit-ID's bij, zodat bron, peildatum en afrondingsnotitie terug te vinden zijn.
5. Draai `python tools/controleer_feitenbank.py` na wijzigingen. Die controle toetst het schema, gehele antwoorden, unieke IDs en vraagteksten, URL's, ISO-datums, het geloofsfilter en exacte vraagoverlap met de geselecteerde legendary-edities.

## Tien voorbeeldcombinaties

De uitkomsten hieronder gebruiken de op hele miljoenen afgeronde spelantwoorden. Elke som klopt exact op die antwoorden; de drie landen verschillen per puzzel.

1. **32 + 69 = 101 miljoen**
   - Hoeveel miljoen inwoners had Ivoorkust in 2024, afgerond? **32**
   - Hoeveel miljoen inwoners had Frankrijk in 2024, afgerond? **69**
   - Hoeveel miljoen inwoners had Vietnam in 2024, afgerond? **101**

2. **43 + 49 = 92 miljoen**
   - Hoeveel miljoen inwoners had Afghanistan in 2024, afgerond? **43**
   - Hoeveel miljoen inwoners had Spanje in 2024, afgerond? **49**
   - Hoeveel miljoen inwoners had Iran in 2024, afgerond? **92**

3. **53 + 56 = 109 miljoen**
   - Hoeveel miljoen inwoners had Colombia in 2024, afgerond? **53**
   - Hoeveel miljoen inwoners had Kenia in 2024, afgerond? **56**
   - Hoeveel miljoen inwoners had de Democratische Republiek Congo in 2024, afgerond? **109**

4. **14 + 72 = 86 miljoen**
   - Hoeveel miljoen inwoners had Burundi in 2024, afgerond? **14**
   - Hoeveel miljoen inwoners had Thailand in 2024, afgerond? **72**
   - Hoeveel miljoen inwoners had Turkije in 2024, afgerond? **86**

5. **38 + 46 = 84 miljoen**
   - Hoeveel miljoen inwoners had Angola in 2024, afgerond? **38**
   - Hoeveel miljoen inwoners had Irak in 2024, afgerond? **46**
   - Hoeveel miljoen inwoners had Duitsland in 2024, afgerond? **84**

6. **47 + 69 = 116 miljoen**
   - Hoeveel miljoen inwoners had Algerije in 2024, afgerond? **47**
   - Hoeveel miljoen inwoners had het Verenigd Koninkrijk in 2024, afgerond? **69**
   - Hoeveel miljoen inwoners hadden de Filipijnen in 2024, afgerond? **116**

7. **55 + 69 = 124 miljoen**
   - Hoeveel miljoen inwoners had Myanmar in 2024, afgerond? **55**
   - Hoeveel miljoen inwoners had Tanzania in 2024, afgerond? **69**
   - Hoeveel miljoen inwoners had Japan in 2024, afgerond? **124**

8. **14 + 117 = 131 miljoen**
   - Hoeveel miljoen inwoners had Benin in 2024, afgerond? **14**
   - Hoeveel miljoen inwoners had Egypte in 2024, afgerond? **117**
   - Hoeveel miljoen inwoners had Mexico in 2024, afgerond? **131**

9. **12 + 52 = 64 miljoen**
   - Hoeveel miljoen inwoners had België in 2024, afgerond? **12**
   - Hoeveel miljoen inwoners had Zuid-Korea in 2024, afgerond? **52**
   - Hoeveel miljoen inwoners had Zuid-Afrika in 2024, afgerond? **64**

10. **24 + 35 = 59 miljoen**
    - Hoeveel miljoen inwoners had Burkina Faso in 2024, afgerond? **24**
    - Hoeveel miljoen inwoners had Mozambique in 2024, afgerond? **35**
    - Hoeveel miljoen inwoners had Italië in 2024, afgerond? **59**
