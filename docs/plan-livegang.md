# Ronde 3 — plan voor domein, hosting en eerste spelers

**Peildatum bronnen en beschikbaarheidscheck: 12 december 2026.** Bedragen zijn in USD, vóór eventuele lokale btw, tenzij anders vermeld. Prijzen en domeinstatus veranderen; controleer ze bij bestelling. Dit plan doet geen aankoop, koppeling of accountinstelling.

## 1. Domeinnaam

De namen zijn kort en Engelstalig of houden Netto in de naam. Ik controleerde de .com-namen op 12 december 2026 via de [Verisign RDAP-lookup](https://rdap.verisign.com/com/v1/domain/). Antwoord 404 betekent dat RDAP op dat moment geen geregistreerd domeinobject vond. Dat wijst erop dat de naam vrij is, maar garandeert niet dat een registrar hem als normale registratie aanbiedt. Controleer dit dus ook in de winkelmand. De namen kunnen ook een merknaamconflict hebben; doe die controle vóór aankoop.

| Naam | RDAP op 12-12-2026 | Korte indruk |
|---|---|---|
| [playnetto.com](https://rdap.verisign.com/com/v1/domain/playnetto.com) | Geen object (404) | Houdt de bestaande naam en zegt dat het een spel is. |
| [nettopuzzle.com](https://rdap.verisign.com/com/v1/domain/nettopuzzle.com) | Geen object (404) | Duidelijk, maar wat langer. |
| [nettoplay.com](https://rdap.verisign.com/com/v1/domain/nettoplay.com) | Geen object (404) | Kort en merkgebonden; zegt weinig over de quiz. |
| [nettodaily.com](https://rdap.verisign.com/com/v1/domain/nettodaily.com) | Geen object (404) | Benadrukt het dagelijkse ritme. |
| [numberhint.com](https://rdap.verisign.com/com/v1/domain/numberhint.com) | Geen object (404) | Kort, maar klinkt als een hulpmiddel. |
| [numberlinker.com](https://rdap.verisign.com/com/v1/domain/numberlinker.com) | Geen object (404) | Past bij het verband tussen schattingen. |
| [factguess.com](https://rdap.verisign.com/com/v1/domain/factguess.com) | Geen object (404) | Kort en beschrijvend; klinkt wat minder natuurlijk Engels. |
| [numbernudge.com](https://rdap.verisign.com/com/v1/domain/numbernudge.com) | Geen object (404) | Speels, maar het verband is niet direct duidelijk. |
| [dailyinfer.com](https://rdap.verisign.com/com/v1/domain/dailyinfer.com) | Geen object (404) | Kort; “infer” kan voor sommigen onbekend zijn. |
| [guesssignal.com](https://rdap.verisign.com/com/v1/domain/guesssignal.com) | Geen object (404) | Kort Engels, maar legt de spelvorm niet uit. |

**Advies:** houd de merknaam Netto en controleer eerst playnetto.com; nettodaily.com is een reserve. De huidige openbare URL blijft werken totdat de eigenaar zelf een domein instelt.

### .com-prijsvergelijking

Publieke standaardprijzen op 12 december 2026. Hosting is niet inbegrepen. Cloudflare Registrar verkoopt tegen kostprijs; Porkbun toont standaardprijzen inclusief ICANN/andere kosten; Namecheap vermeldt de getoonde aanbieding en normale verlenging. Aanbiedingen kunnen aflopen.

| Registrar | Eerste jaar | Verlenging per jaar | Opmerking |
|---|---:|---:|---|
| [Cloudflare Registrar](https://pricing.registrar.cloudflare.com/?q=com) | $11.17 | $11.17 | Kostprijs; domeinbeheer gebruikt Cloudflare DNS. |
| [Porkbun](https://porkbun.com/products/domains) | $11.81 | $11.81 | Huidige standaardprijs voor .com; geen kortingscode meegerekend. |
| [Namecheap](https://www.namecheap.com/domains/) | $12.08 aanbieding (normaal $15.98) | $19.98 | Controleer toepasselijke kosten en prijs in het afrekenscherm. |

## 2. Hosting

Netto is een statische site met client-side JavaScript en gebruikt Supabase voor login en scores. Een andere host verandert de hosting- en publicatieroute; de app blijft Supabase gebruiken. Dit plan heeft niets gewijzigd of gekoppeld in Supabase.

| Host | Jaarprijs | Limieten en HTTPS/eigen domein | Publicatie terugdraaien | Wat verandert aan main = live? |
|---|---:|---|---|---|
| [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) | $0, domein apart | Voor openbare repository op GitHub Free; gepubliceerde site max. 1 GB, zachte limiet 100 GB verkeer/maand en 10 builds/uur. Eigen domein en HTTPS beschikbaar. | Geen apart knopje voor eerdere versie. Zet foutieve wijziging terug via git revert/commit en publiceer die opnieuw. | Geen verandering als Pages al vanaf main publiceert. |
| [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) | $0 voor statische bestanden, domein apart | Gratis: 500 builds/maand, één gelijktijdige build, tot 20.000 bestanden, 100 eigen domeinnamen per project. Statische bestanden hebben gratis ongelimiteerd aantal verzoeken. Eigen domein en HTTPS. | Vanuit het dashboard kun je naar een eerdere geslaagde productiepublicatie terugrollen. Die publicatie moet nog bewaard zijn; deploys ouder dan 30 dagen worden verwijderd, behalve de 100 nieuwste en de huidige productieversie. | Koppel GitHub. Stel main in als productiebranch; PR's/andere branches kunnen previews krijgen. Merge naar main blijft de livegang. |
| [Netlify](https://www.netlify.com/pricing/) | $0 Free; Personal $9/maand ($108/jaar) | Free: 300 credits/maand met harde stop; verzoeken, dataverkeer en productiepublicaties verbruiken credits. Eigen domein met SSL en deploy previews inbegrepen. | Eerdere deploy kan vanuit dashboard direct opnieuw live. Een nieuwe Git-publicatie kan daarna de teruggezette versie overschrijven. | Koppel GitHub en stel main in als productiebranch; PR's krijgen previews. |
| [Vercel](https://vercel.com/pricing) | Hobby $0; Pro vanaf $20/maand ($240/jaar) | Hobby alleen voor persoonlijk, niet-commercieel gebruik. Pro begint bij $20/maand en extra gebruik kan bijkomende kosten geven. Eigen domein, HTTPS en automatische Git-publicaties. | Dashboard ondersteunt eerdere deployments als productie publiceren; exacte opties hangen van project/plan af. | Koppel GitHub en stel main in als productiebranch; PR's krijgen previews. |

Bronnen: [GitHub Pages-limieten](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), [GitHub-eigen domein en HTTPS](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site), [Cloudflare Pages-limieten](https://developers.cloudflare.com/pages/platform/limits/), [Cloudflare rollback](https://developers.cloudflare.com/pages/configuration/rollbacks/), [Netlify-prijzen en credits](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/), [Netlify rollback](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/), [Vercel Hobby-voorwaarden](https://vercel.com/docs/plans/hobby).

**Mijn advies is Cloudflare Pages + Cloudflare Registrar.** Bij Git-integratie wordt main de productiebranch en gaan wijzigingen op main live. Pull requests en andere branches kunnen als previews worden bekeken. De eigenaar verbindt de GitHub-repository met Pages en voegt daarna het domein toe; vervolgens maakt Cloudflare de publicaties en TLS-certificaten aan. Alleen de hostingroute verandert. Een mislukte build laat de vorige productieversie staan. GitHub Pages kan ook, maar GitHub zegt expliciet dat Pages niet bedoeld is voor een online bedrijf of een site die primair commerciële diensten aanbiedt. Omdat Netto inkomsten als doel heeft, moet die gebruiksregel eerst worden gecontroleerd als de site daar blijft. Vercel Hobby valt af: de gratis variant is niet-commercieel.

## 3. Eerste spelers: gratis meldplekken

Rangorde is een inschatting van relevante spelers gedeeld door benodigde moeite, geen verkeersbelofte. Vóór melden moet de site mobiel goed laden, de regels uitleggen, de huidige Daily tonen en geen account vóór de eerste puzzel eisen. Gebruik na livegang de definitieve domeinnaam. Voeg een screenshot toe als de plek daarom vraagt.

**Voorbeeldtekst A** (formulieren en korte beschrijvingen):

> Netto is a free daily estimation puzzle. Make three number guesses, spot the connection between them, then reveal the answers and sources. One shared challenge each day; playable in your browser: [LINK].

**Voorbeeldtekst B** (gemeenschapsbericht met feedbackvraag):

> I made Netto, a free daily estimation quiz. You make three number guesses, then use the connection between them to think through the answers. The reveal includes the sources. It takes a few minutes and works in a browser: [LINK]. I’d especially value feedback on whether the connection clue feels fair.

Vervang [LINK] door de definitieve URL en pas elke tekst aan de regels en toon van de plek aan. Geen nepreviews, herhaalde linkposts of upvote-verzoek.

| # / plek | Regels en ritme | Wat aanleveren | Engelse tekst / aanpak |
|---|---|---|---|
| **1. Daily Games to Play** — [submit](https://dailygamestoplay.com/submit) | Gratis. Accepteert gratis, werkende Engelstalige dagelijkse browsergames met dezelfde puzzel voor iedereen. Geen betaalde rangschikking. Formulier; geen herhaalritme vermeld. | Spel-URL, titel, wat dagelijks verandert; naam/e-mail optioneel. | A. Voeg toe: “Three estimates and one connection clue; answers and sources are revealed after play.” |
| **2. DleGamesHub** — [submit](https://dlegameshub.com/submit/) | Gratis browsergame, dagelijks dezelfde puzzel, geen betaling/account vóór de eerste puzzel. Gemodereerd; geen frequentie vermeld. | Naam, directe link en formulierdetails over categorie/dagelijks spel. | A. Voeg toe: “A number-estimation daily puzzle, rather than a word grid.” |
| **3. Everdle** — [submit](https://everdle.com/submit) | Dagelijkse puzzel in browser. Afwijzing mogelijk bij gebroken links, verplichte download/account, veel advertenties of bijna-kopieën. | Link en korte beschrijving van wat anders is. | A. Voeg toe: “Players estimate three real-world quantities and use a shared connection to reason about them.” |
| **4. Daily Game Hub** — [suggest](https://dailygamehub.com/suggest) | Gratis daily; spel moet dagelijks blijven verschijnen. Ze linken of embedden afhankelijk van toestemming; geen betaalroute vermeld. | Link en antwoorden op de geschiktheidsvragen in het formulier. | A. Benoem “daily challenge, playable in a browser, free to start, with sources on reveal.” |
| **5. All Daily Games** — [for makers](https://alldailygames.com/for-makers) | Alleen gratis dagelijkse browserpuzzels, mobiel/desktop. Geen frequentie vermeld. | Originele link, maker, wat verandert per dag en resetmoment. | A. Gebruik dezelfde tekst en geef de reset in een duidelijke tijdzone. |
| **6. Dledir** — [submit](https://dledir.com/submit) | Formulier voor gratis daily games. Geen openbare frequentielimiet gevonden; controleer formulier vóór verzending. | Spelnaam en directe speelbare browserlink. | A. “One new shared estimation challenge each day; no download needed.” |
| **7. Playlin** — [submit](https://playlin.io/submit/) | Gratis browser daily, doorgaans geen account nodig. Wekelijkse “Playlin 40”; nieuwsbriefoptie is los. | Link, titel, genre/korte pitch. | A. Benoem daily estimation/number puzzle; voeg alleen de site-URL toe. |
| **8. Qorble** — [submit](https://qorble.com/submit) | Directory voor Wordle-achtige games. Browser/daily-modus ondersteunt brede onderwerpen; inzendingen worden beoordeeld. | Browser, daily, taal en genre/tags, titel en link; naam/e-mail optioneel. | A. Gebruik categorie “daily / trivia / number”; licht toe dat het geen woordraadspel is. |
| **9. Krillionverse** — [submit](https://krillionverse.com/submit) | Gratis browser daily, geen download of verplicht account. Directory gericht op trivia en puzzels; gratis aanmelden. | Titel, link, genre, korte beschrijving. | A. Focus op de drie getalschattingen en het redeneerverband. |
| **10. Uniquedle** — [submit](https://uniquedle.com/submit) | Gratis browser-based dagelijkse trivia/puzzel; beheerder bepaalt of Netto past. | Link, naam, eenregelige beschrijving, screenshot als gevraagd. | A. Beschrijf het als “daily estimation and reasoning puzzle”, niet als woordspel. |
| **11. r/wordgames** — [subreddit](https://www.reddit.com/r/wordgames/), [zelfpromotieregel](https://www.reddit.com/r/wordgames/comments/1ob0x6h/meta_updated_rules_self_promotion_policy/) | Af en toe zelfpromotie kan als maker ook echt aan gesprekken meedoet. Geen linkdump of herhaalde promo; vraag moderators bij twijfel. Spoilers afschermen. | Eerlijke makerspost met gerichte feedbackvraag; niet alleen een link. | B. Zeg dat dit een getallenpuzzel is, geen woordspel. Alleen posten als moderators de fit bevestigen. |
| **12. r/indiegames** — [promotieregel](https://www.reddit.com/r/indiegames/comments/1esd7yf/new-rule-no-more-developer-self-promotion-posts/) | Promotie kan, maar niet vermomd als feedbackvraag. Geen vaste frequentie aangetroffen; houd het incidenteel. | Eerlijke makerspost met één beeld/gif en feitelijke beschrijving. | B. Beschrijvende titel “I made a free daily estimation puzzle”; stel de feedbackvraag na de beschrijving. |
| **13. r/SideProject** — [subreddit](https://www.reddit.com/r/SideProject/) | **Al gedaan** volgens de taaknotitie (gefilterd). Niet opnieuw posten. Volg eerst de filter-/mod-reactie. | Geen nieuwe inzending tot duidelijk is wat de filter betekent. | Niet opnieuw gebruiken; B kan later worden aangepast als posten is toegestaan. |
| **14. r/WebGames** — [subreddit](https://www.reddit.com/r/WebGames/) | **Al gedaan** volgens de taaknotitie. Niet opnieuw plaatsen. Controleer pinned regels voor een volgende post. | Geen nieuwe inzending nu. | Niet opnieuw gebruiken. |
| **15. r/playmygame** — [subreddit](https://www.reddit.com/r/playmygame/) | **Al gedaan** volgens de taaknotitie; volgende post pas vanaf half december toegestaan. Plan één nieuwe post vanaf circa 15 december 2026, als de regels nog passen. | Titel, game-link, 1–2 screenshots en concrete vraag om eerste indruk. | B past; laat reageren vrijwillig en vraag niet om stemmen. |
| **16. Hacker News — Show HN** — [Show HN-regels](https://news.ycombinator.com/showhn.html), [algemene richtlijnen](https://news.ycombinator.com/newsguidelines.html), [tijdelijke beperking](https://news.ycombinator.com/showlim) | Eigen werk af en toe delen, niet voornamelijk promoten. Show HN is tijdelijk beperkt voor gebruikers die de community nog niet kennen. **HN verbiedt gegenereerde tekst** voor posts/comments; de eigenaar moet zelf schrijven en posten. Geen upvote-verzoek. | Werkende URL, zelfgeschreven korte intro; maker moet vragen kunnen beantwoorden. | Gebruik geen gegenereerde tekst. Zelf te schrijven idee: “Show HN: Netto — a daily number-estimation puzzle about connecting facts.” Beschrijf wat echt gebouwd is en vraag naar de hint. |
| **17. Product Hunt** — [launch FAQ](https://help.producthunt.com/en/articles/17734646-8-launch-faq-myths), [pagina-eisen](https://help.producthunt.com/en/articles/17834537-4-build-your-product-page) | Gratis. Persoonlijk account met bevestigd e-mailadres; maker mag zelf lanceren. Geen gekochte stemafspraken. Beter voor een launch dan dagelijks verkeer; pas doen als domein live is. | URL, naam, tagline, beschrijving, logo, galerijbeeld, launch tags en rol maker/hunter. | “Netto — A daily estimation puzzle: Guess three numbers, find their connection, and reveal the sourced answers.” Eerste comment kan B zijn, zonder stemverzoek. |
| **18. Discord: Perceptle-puzzelcommunity** — [communitypagina](https://perceptle.net/discord/) | Gemeenschap rond een ander dagelijks puzzelspel. Openbare promotie/frequentieregels zijn niet bevestigd. Vraag eerst een moderator; geen ongevraagde DM of bulkpost. | Eén korte uitleg, link en eventueel screenshot; eerst mod-toestemming. | B ingekort: “I made a free daily number-estimation puzzle. Would it fit this community? [LINK]” Alleen posten na toestemming. |
| **19. Free Indie Games** — [submit](https://www.freeindiegames.org/submit-game/) | Gratis formulier om browsergame voor review te overwegen; opname niet gegarandeerd. Geen openbare frequentiegrens gezien. | Website, korte omschrijving en contactgegevens; eventueel beeld via het formulier. | A, met verzoek ter beoordeling: “Netto is a free daily browser puzzle about estimating numbers and finding a connection. It needs no download. [LINK]” |
| **20. Nieuwsbrief: Pixelog** — [indie picks en indieningsoverzicht](https://manalens.dev/blog/indie-game-newsletters) | Genoemde gratis inzending accepteert volgens de gids een Steam- of itch.io-link; Netto heeft een website-game, geen winkelpagina. **Niet passend tenzij** later een passende itch.io-pagina bestaat. Geen misleidende link gebruiken. | Alleen indien passend: live Steam/itch-link en een duidelijke zin. | Niet inzenden met alleen de Netto-site. Een inzending garandeert geen plek in de nieuwsbrief. |

**Aanpak:** begin met directoryformulieren 1–10. Plaats daarna één toegestane communitypost. Product Hunt en HN zijn optioneel en vragen voorbereiding. Bij HN wacht tot het account de community kent en de maker zelf kan meedoen. Discord alleen na toestemming. Geen betaalde plaatsing, gekochte stemmen of massaberichten.

## 4. Meetplan en privacy

### Minimale signalen

| Signaal | Definitie | Gebruik |
|---|---|---|
| Bezoek | Unieke bezoeken en paginaweergaven op de spelpagina | Hoeveel mensen komen aan, en via welke verwijzing/campagne? |
| Daily gestart | daily_started één keer bij de eerste geldige schatting | Bezoek → beginnen met spelen. |
| Daily afgerond | daily_completed wanneer de speler de drie schattingen heeft afgerond | Gestart → afgerond. |
| Onthulling bekeken | reveal_viewed wanneer antwoord en bron zichtbaar worden | Afronding → antwoord/bron. |
| Gedeeld | share_clicked wanneer speler de deelknop kiest; bewijst niet dat een post geplaatst is | Hoe vaak start een deelactie? |
| Teruggekomen | Geaggregeerd aandeel anonieme bezoekers dat op een volgende dag/sessie terugkomt; toon maandgrenzen | Eerste teken van gewoontevorming, geen exacte persoonstelling. |

Koppel geen antwoord, account, score, e-mail, naam of gebruikers-ID aan een meetevent. Gebruik hoogstens een grof eventtype, dag (geen uniek puzzel-/spelers-ID), brede host/referrer of campagnebron. Als de Daily geen eigen pagina laadt, houd automatische pageviews aan en verstuur de vier spelacties als events.

### Toolvergelijking

| Tool | Kosten | Pluspunt | Kanttekening |
|---|---:|---|---|
| [Umami Cloud Hobby](https://umami.is/pricing) | $0; tot 100.000 events/maand, één site, 6 maanden historie | Cookieless, anonieme bezoekersstatistiek en events; eenvoudige dashboards. Een event/pageview telt als event. | Maakt standaard een anonieme sessiecode op basis van IP en browserkenmerken met een maandelijks wisselende salt; IP is geen opgeslagen sessieveld. Dit blijft verwerking die in privacy-uitleg moet staan. Geen persoonlijke velden naar events sturen. |
| [Plausible Starter](https://plausible.io/pricing) | Vanaf $9/maand bij 10.000 pageviews (circa $108/jaar; belasting kan bijkomen) | Geen cookies, eenvoudige rapportage; events zijn te meten. | Betaald; pageviews en events tellen voor gebruik. Cookieless is geen automatische vrijstelling van alle privacy-/informatieplichten. |
| [Matomo On-Premise](https://matomo.org/pricing/) | Software $0; eigen server apart (dus totaal niet gratis) | Zelf beheren; veel aanpasbare rapporten/events. | Hosting, updates, beveiliging en backups moeten geregeld worden. Cookies staan standaard aan; configuratie zonder cookies/consent ligt bij de beheerder. |

**Voorstel:** begin met Umami Hobby, één website en alleen de vaste events plus terugkeer als maandelijkse grove trend. Gebruik geen identify() en geen eigen ID. Umami zegt dat de anonieme identifier een wisselende salt gebruikt; tel terugkeer daarom alleen als benadering. Zet analytics in de privacytekst en leg de dataverwerking/verwerkersvoorwaarden vast.

Een cookie-vrije analytics-tool kan de noodzaak voor een cookiebanner verlagen, maar geen aanbieder garandeert zonder de precieze instellingen, jurisdictie en gegevensstromen dat alle wettelijke meldings- of toestemmingsplichten vervallen. Europese regels voor opslag/toegang op apparaten en de AVG zijn afzonderlijke vragen; toets de actuele situatie vóór installatie. De [EDPB verwijst voor niet-noodzakelijke tracking naar actieve toestemming](https://www.edpb.europa.eu/system/files/documents/2023-12/edpb_letter_out2023-0099_donottrack_en.pdf).

### Bewust niet verzamelen

- Exact IP-adres, locatie op stad/postcode, GPS of apparaatvingerafdruk.
- Naam, e-mail, account-ID, Supabase-ID, score, streak, antwoord of vrije tekst in analytics.
- Advertentie-ID, cross-site tracking, retargetingpixel, heatmap of sessie-opname.
- Bezoekerslijsten of individuele speelhistorie; geen koppeling tussen analytics en login/scores.
- URL-querywaarden of verwijzings-URL's met tokens/unieke gegevens. Campagnetags alleen met vaste, niet-persoonlijke labels.

## 5. Aanbevolen pakket en stappen voor de eigenaar

### Pakket

- **Naam:** playnetto.com (RDAP gaf op peildatum geen object terug; bestelbaarheid eerst zelf bevestigen).
- **Registrar:** Cloudflare Registrar, .com getoond op **$11.17 per jaar**.
- **Host:** Cloudflare Pages Free, statische bestanden **$0 per jaar**.
- **Meting:** Umami Cloud Hobby, **$0 per jaar** tot 100.000 events/maand.
- **Eerste vijf meldplekken:** Daily Games to Play, DleGamesHub, Everdle, Daily Game Hub en All Daily Games.

**Totaal terugkerend: $11.17 per jaar vóór eventuele btw en toekomstige prijswijzigingen.** Het eerste jaar is op basis van de huidige vaste registrarprijs ook $11.17. Geen e-mailhosting, betaalde advertentieplaatsing of Supabase-kosten inbegrepen; bestaande Supabase-uitgaven veranderen niet door deze keuze.

### Stappen die de eigenaar zelf doet

1. Kies een naam; controleer bestelbaarheid, merkgebruik en prijs in de registrarwinkel. Registreer niets voordat de keuze vaststaat. Zet waar mogelijk domeinvergrendeling en tweestapsverificatie aan.
2. Maak in Cloudflare een Pages-project vanuit de Netto GitHub-repository. Stel main als productiebranch in en laat pull requests/andere branches previewdeploys opleveren. Bouw de bestaande publicatiemap zoals de repo die nu levert; controleer vooral de website-mirrorinstelling vóór live zetten.
3. Voeg het gekozen domein in Pages toe, stel DNS in volgens de Cloudflare-instructies en wacht tot HTTPS actief is. Laat de hoofd- en www-variant zo nodig naar één voorkeursadres verwijzen.
4. Controleer zelf op mobiel en desktop: start, inzenden van schattingen, onthulling/bronnen, share-knop, login en scores via de bestaande Supabase-route. Deze controle hoort bij bouw/livegang; dit plan heeft niets gewijzigd.
5. Maak een testpull request, controleer de Preview URL en merge daarna via de normale route. Behoud de regel: alleen merge naar main maakt live. Noteer hoe het Pages-dashboard een eerdere geslaagde productieversie terugzet.
6. Maak Umami-account/site aan als de eigenaar dat besluit. Configureer alleen pageviews en de events hierboven; plaats tracking pas na besluit over privacytekst en wettelijke grondslag. Bekijk na vier weken alleen geaggregeerde verhoudingen; bij weinig verkeer geen conclusies over spelkwaliteit trekken.
7. Na livegang: dien de definitieve URL in bij de eerste vijf directories. Werk beschrijvingen bij zodat ze de echte Daily, brononthulling en eventuele accountstap correct uitleggen. Publiceer hooguit één passende communitypost tegelijk en kijk of reacties relevant zijn.

## Bronnenlijst (controle 12 december 2026)

- Roadmap en scope: [docs/roadmap.md](roadmap.md).
- Domeinstatus: [Verisign .com RDAP](https://rdap.verisign.com/com/v1/domain/); registrarprijzen: [Cloudflare](https://pricing.registrar.cloudflare.com/?q=com), [Porkbun](https://porkbun.com/products/domains), [Namecheap](https://www.namecheap.com/domains/).
- Hosting: [GitHub Pages-limieten](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), [GitHub Pages eigen domein/HTTPS](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site), [Cloudflare Pages-limieten](https://developers.cloudflare.com/pages/platform/limits/), [rollback](https://developers.cloudflare.com/pages/configuration/rollbacks/), [Netlify pricing](https://www.netlify.com/pricing/), [credits](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/), [deploy rollback](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/), [Vercel pricing](https://vercel.com/pricing) en [Hobby-use](https://vercel.com/docs/plans/hobby).
- Analytics: [Umami prijzen](https://umami.is/pricing), [event tracking](https://docs.umami.is/docs/track-events), [metrics/identifiers](https://docs.umami.is/docs/metric-definitions), [Plausible prijzen](https://plausible.io/pricing), [Matomo prijzen](https://matomo.org/pricing/), [Matomo cookiegedrag](https://matomo.org/faq/general/faq_146/), [EDPB trackingrichtlijn](https://www.edpb.europa.eu/system/files/documents/2023-12/edpb_letter_out2023-0099_donottrack_en.pdf).
- Promotie: indieningspagina's en regels staan rechtstreeks in de tabel. Aanvullende richtlijnen: [HN guidelines](https://news.ycombinator.com/newsguidelines.html), [HN Show HN](https://news.ycombinator.com/showhn.html), [HN-beperking](https://news.ycombinator.com/showlim), [Product Hunt FAQ](https://help.producthunt.com/en/articles/17734646-8-launch-faq-myths), [Product Hunt launchpagina](https://help.producthunt.com/en/articles/17834537-4-build-your-product-page), [r/wordgames beleid](https://www.reddit.com/r/wordgames/comments/1ob0x6h/meta_updated_rules_self_promotion_policy/), [r/indiegames regel](https://www.reddit.com/r/indiegames/comments/1esd7yf/new-rule-no-more-developer-self-promotion-posts/).

