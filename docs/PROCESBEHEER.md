# Procesbeheer

In Procesbeheer stelt de hoofdbeheerder (of wie daar het recht voor heeft) zelf de hele productieketen in: processtappen, installaties, routes, producten, eenheden en omzettingen. Uit een dagorder berekent de app per stap de benodigde hoeveelheden, batches, machine-uren en personeelsuren. Die personeelsuren gaan naar de intelligente personeelsplanning en de prognose.

**Status:** staging. De functie staat aan waar `PB_TEST_MODE` actief is (testomgeving) of waar de variabele `PB_PROCESS_ENABLED=1` is gezet. Op productie staat hij pas aan na jouw toestemming. Code: `process-plan.js` (rekenkern en API `/api/process`) en `process-ui.js` (scherm). Tests: `tests/process-plan.test.mjs`, `tests/process-api.test.mjs`, browserproef `node tests/qa-browser.mjs --process`.

## Waar te vinden

- Menu **Werkzaamheden → Procesbeheer** (alleen zichtbaar met het recht `productie.proces_bekijken`).
- In **Intelligente planning** staat bij een dag de knop **Procesplanning voor deze dag**, die direct naar de dagorder van die dag gaat.

Tabbladen: Overzicht, Processtappen, Installaties, Routes, Producten, Eenheden en Dagorder.

## Beginnen: het startproces van Ploeg B

In een leeg procesbeheer staat op Overzicht de knop **Startproces Ploeg B laden**. Die maakt alleen aan wat de ploeg heeft opgegeven:

| Onderdeel | Ingevuld | Nog zelf invullen |
|---|---|---|
| Autoclaven | 3 installaties: Autoclaaf groot, klein 1, klein 2 (klein 2 met storing "Buiten werking"); werkwijze batch | invoer- en uitvoereenheid, invoer en uitvoer per batch (per installatie), batchduur, personeelsuren per batch, verlies |
| Centrifuges | 4 installaties; continu; uitvoer in bigbags; **0,7 BB per centrifuge-uur** (7 BB in 2,5 uur met 4 centrifuges) | vloeibare invoereenheid, invoer per bigbag, personeelsuren per machine-uur, verlies |
| Mengtanks | Mengtank A, C en E; batch; **7 BB in, circa 2,5 m³ uit** per tankje | batchduur, personeelsuren per batch, verlies |
| Jackering | twee stappen met dezelfde werkzaamheid: **na mengtanks** en **direct** (de invoer verschilt) | werkwijze, eenheden, snelheid, personeelsuren |
| Eenheden | kg, Bigbag (BB), m³; omzetting **1 BB = 650 kg** | eenheid van het vloeibare product |
| Routes | **Via mengtanks**: autoclaven → centrifuges → mengtanks → jackering (optioneel). **Direct naar jackering**: autoclaven → centrifuges → jackering (direct) | of stappen gelijktijdig mogen lopen |
| Producten | geen | producten met hun routes |

Overzicht toont daarna onder **Ontbrekende gegevens** precies wat per stap nog ontbreekt. Er worden geen waarden aangenomen: een stap met ontbrekende gegevens wordt niet doorgerekend en de dagorder kan dan niet worden toegepast.

## Begrippen

- **Processtap**: een bewerking met een werkwijze, een invoer- en uitvoereenheid en een werkzaamheid uit Werkzaamheden beheren (daar komen de personeelsuren terecht).
  - *Batchgewijs*: invoer en uitvoer per batch, batchduur, personeelsuren per batch. Een installatie kan afwijkende batchgegevens hebben (bijvoorbeeld grote en kleine autoclaaf).
  - *Continu*: uitvoer per installatie-uur, invoer per eenheid uitvoer, personeelsuren per machine-uur.
  - *Handwerk*: uitvoer per personeelsuur en invoer per eenheid uitvoer, zonder installatie.
  - *Productieverlies (%)*: het deel dat verloren gaat; de berekening vraagt daardoor meer invoer.
  - *Voorbereiding en reiniging*: vaste personeelsuren per order per stap.
- **Installatie**: gekoppeld aan één stap. *In gebruik* uitzetten haalt hem uit de capaciteit. Een **storing** met reden en eventueel einddatum haalt hem tot en met die datum uit de capaciteit.
- **Route**: de volgorde van stappen. Een stap kan *optioneel* zijn (per order over te slaan) en *gelijktijdig* lopen (start zodra de vorige stap de eerste batch heeft afgerond) of *na de vorige stap* (afhankelijk).
- **Eenheden en omzettingen**: 1 eenheid A = factor × eenheid B. De omgekeerde richting en één tussenstap worden automatisch berekend. Ontbreekt een omzetting tussen twee opeenvolgende stappen, dan meldt de app dat.

## Berekening van een dagorder

Per orderregel (product, route, hoeveelheid, eenheid, eventueel overgeslagen optionele stappen en beschikbare voorraad per stap) rekent de app van de laatste stap terug naar de eerste:

1. De gevraagde hoeveelheid wordt omgerekend naar de uitvoereenheid van de laatste stap.
2. Per stap gaat beschikbare voorraad eraf. Batchstappen gebruiken hele batches; iedere batch gaat naar de installatie die het eerst vrij is (bij gelijke stand de grootste). Batches die niet meer binnen de dienst passen worden gemeld. Continue stappen verdelen de machine-uren over de beschikbare installaties.
3. Verlies verhoogt de benodigde invoer. De invoer wordt omgerekend naar de uitvoereenheid van de vorige stap.
4. Personeelsuren worden per werkzaamheid opgeteld.
5. De minimale doorlooptijd is een optimistische ondergrens: afhankelijke stappen na elkaar, gelijktijdige stappen na de eerste batch van de vorige.
6. De capaciteit per stap wordt vergeleken met de beschikbare installaties. De drukst bezette stap staat als **knelpunt** vermeld.

**Toepassen** zet de personeelsuren per werkzaamheid voor die dag in de intelligente personeelsplanning en de prognose (genereer die daarna opnieuw). Procesbeheer gaat op dezelfde dag voor de oude productieplanning. Een afgesloten dienst kan niet worden gewijzigd. **Orders voor deze dag verwijderen** zet de standaardnormen terug.

## Bevoegdheden

Ieder beheeronderdeel heeft een eigen recht ([overzicht](ROLLEN-EN-RECHTEN.md), groep *Procesbeheer en productie*):

| Recht | Standaard |
|---|---|
| `productie.proces_bekijken` | supervisor, 2e man |
| `productie.stappen_beheren`, `productie.stappen_verwijderen` | alleen hoofdbeheerder |
| `productie.installaties_beheren`, `productie.installaties_verwijderen` | alleen hoofdbeheerder |
| `productie.storingen` (storing melden en opheffen) | supervisor, 2e man |
| `productie.routes_beheren`, `productie.routes_verwijderen` | alleen hoofdbeheerder |
| `productie.producten_beheren`, `productie.producten_verwijderen` | alleen hoofdbeheerder |
| `productie.eenheden_beheren`, `productie.eenheden_verwijderen` | alleen hoofdbeheerder |
| `productie.orders_berekenen` | supervisor, 2e man |
| `productie.orders_toepassen` | supervisor |

Het startproces laden vereist de beheerrechten voor stappen, installaties, routes en eenheden. Verwijderen lukt alleen als een onderdeel nergens meer wordt gebruikt (een stap in een route, een route bij een product, een eenheid bij een stap). Alle wijzigingen gebruiken een versiecontrole: bij een gelijktijdige wijziging volgt een melding.

## Verhouding tot de oude productieplanning

De bestaande Productieplanning (vaste vier stappen, zie [PRODUCTIEPLANNING.md](PRODUCTIEPLANNING.md)) blijft werken met haar opgeslagen gegevens. Voor nieuwe instellingen is Procesbeheer bedoeld. Als beide voor dezelfde dag orders hebben, telt Procesbeheer.
