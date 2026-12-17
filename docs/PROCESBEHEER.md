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

## Procesbeheer 2.0 (P7.4, 16 december 2026)

### Configuratiehulp
Het tabblad **Configuratiehulp** loopt zes stappen door: eenheden en omzettingen, processtappen, installaties, routes, producten en een eindcontrole. Elke stap krijgt de status *Gereed* of *Aandacht nodig*, met precies wat ontbreekt en een knop naar het juiste tabblad. Daaronder staat een tabel met uitleg bij ieder veld van een processtap: wat het betekent, een voorbeeld en of het verplicht is (altijd, alleen bij batch/continu/handwerk, of optioneel). In het bewerkvenster van een stap staan dezelfde uitleg en labels (*verplicht*, *verplicht bij …*, *optioneel*) bij elk veld. Is alles ingevuld, dan staat er ook een **voorbeeldberekening met de eigen waarden**, bijvoorbeeld "4 installaties × 2 uur × 0,7 = 5,6 BB".

### Controles
- **Ontbrekende gegevens** blokkeren de berekening en worden per stap en route gemeld. Er worden nooit waarden aangenomen.
- **Volledigheid per route**: Volledig of Onvolledig, met de reden en de producten die de route gebruiken.
- **Mogelijk tegenstrijdige of overbodige gegevens** worden apart gemeld en blokkeren niet. Het gaat om:
  - omzettingen die via een tussenstap een andere uitkomst geven;
  - batchwaarden bij een continue stap;
  - een installatie die aan een handwerkstap hangt;
  - een batch die langer duurt dan een dienst;
  - een verlies van 50% of meer;
  - een stap die in geen enkele route voorkomt;
  - minder invoer dan uitvoer in dezelfde eenheid.

### Visuele procesketens en route-editor
Een route is nu een **graaf**. Per stap legt u vast waar hij op volgt:
- één voorganger: de stappen lopen na elkaar;
- meerdere voorgangers: **samenkomende stromen** met een aandeel in %, samen 100%;
- één stap met meerdere opvolgers: een **vertakking**;
- geen voorganger: een **beginstap**, waarvan de invoer als grondstof wordt geteld.

Daarnaast kan een stap *gelijktijdig* zijn (start na de eerste batch van de voorganger) of *optioneel* (per order over te slaan; de opvolgers nemen dan de voorgangers over, met dezelfde verdeling).

Een route heeft precies één eindstap. **Kringlopen** worden geweigerd, met de keten erbij, bijvoorbeeld "Autoclaven → Mengtanks → Autoclaven".

De editor toont tijdens het bewerken een **live tekening van de keten**. Een groene stap is volledig ingesteld, een oranje stap mist gegevens. Een stippelrand betekent optioneel, een gestreepte pijl gelijktijdig. De rode markering bij een installatie betekent een storing. Alternatieve installaties zijn de installaties die aan dezelfde stap hangen: valt er een uit, dan nemen de andere het werk over. Tussenvoorraden worden per stap in de dagorder opgegeven.

Bestaande routes zonder graafgegevens blijven werken als rechte keten in de bestaande volgorde. Een test bewaakt dit voor het startproces van Ploeg B.

### Berekeningen
De berekening rekent per order terug vanaf de eindstap door de graaf. Per stap staat onder **"Hoe is dit berekend?"** de berekening uitgeschreven:
- de benodigde hoeveelheid min de tussenvoorraad;
- het verlies en het rendement;
- de batches per installatie, of de machine-uren;
- de invoer en de verdeling over de invoerstromen;
- de personeelsuren, en de voorbereiding en reiniging.

| Onderdeel | Wat het toont |
|---|---|
| Benodigde grondstoffen | De invoer van de beginstappen, opgeteld over alle orders |
| Theoretische minimale doorlooptijd | Per order, alsof die order de installaties alleen gebruikt. Een stap start als alle voorgangers klaar zijn, of na hun eerste batch bij *gelijktijdig*. Voorbereiding vertraagt de start, reiniging verlengt de stap. |
| Uitvoerbaar schema | Alle orders samen, in volgorde van invoer. Een installatie doet **nooit twee dingen tegelijk**; dat bewaakt een test. De tabel per installatie toont van en tot (uren vanaf de start van de dienst). Een waarschuwing volgt als het schema langer is dan de dienst. |
| Personeel niet dubbel tellen | Nieuw veld **Telling personeelsuren** bij continue stappen. *Per installatie-uur* (standaard, zoals het was): iedere draaiende installatie vraagt personeel. *Per uur dat de stap loopt*: één bezetting voor alle gelijktijdige installaties samen. Bij handwerk bepaalt **Aantal personen tegelijk** de doorlooptijd; zonder die waarde meldt de berekening dat de doorlooptijd onbekend is. |
| Capaciteit en knelpunt | Machinebelasting per stap ten opzichte van de beschikbare installaties, rekening houdend met storingen. Het knelpunt is de stap met de hoogste bezetting. |

Iedere uitkomst vermeldt dat procesbeheer een hulpmiddel is voor productie- en personeelsplanning, geen gevalideerde procesveiligheidsinstructie en geen machinebesturing.

### Koppeling met de personeelsplanning
Een toegepaste dagorder levert per werkzaamheid de benodigde uren (`needs`) aan `state.productionDays`. Dezelfde gegevens worden gebruikt door:
- de intelligente personeelsplanning en de personeelsprognose. Die gebruiken dezelfde planner in browser en server; pariteit is getest.
- de minimale en gewenste bezetting: voor werkzaamheden met een order vervangen de orderuren die dag de standaardnormen.
- tekorten en herverdelingsvoorstellen.
- rapportages: de berekening wordt bij de dag bewaard, met wie hem heeft toegepast.

Voor een afgesloten dienst kan geen order worden toegepast.

### Oudere opgeslagen gegevens (17 december 2026)
Gegevens uit het eerste formaat (P3, 16 december 2026) worden bij het lezen in het geheugen omgezet (`upgradeConfig`). Dat gaat zo:
- **Routes zonder `after`** worden een rechte keten in de opgeslagen volgorde. In een route die wél `after` gebruikt, is een stap zonder `after` een beginstap. Dit is dezelfde regel als bij opslaan.
- **Stappen zonder `laborBasis` of `crew`** krijgen *per installatie-uur* en *onbekend*.

Lezen schrijft niets weg. Alle routes, installaties, instellingen, de correctiegrens, opgeslagen dagorders en onbekende velden blijven behouden. Pas bij de volgende wijziging door een beheerder wordt het huidige formaat opgeslagen.

Berekeningen met omgezette routes geven exact dezelfde uitkomst als de P3-versie: personeelsuren, doorlooptijd, capaciteit en knelpunt (`tests/process-compat.test.mjs`).

Onleesbare werkzaamheden of dienstinstellingen van andere onderdelen blokkeren Procesbeheer niet meer. Het scherm gebruikt dan geen werkzaamhedencontrole en de standaarddiensttijden.

### Onderzoek: oude productieplanning en procesbeheer samenvoegen
| Aspect | Oude productieplanning (`pb_factory_v1`) | Procesbeheer (`pb_process_v2`) |
|---|---|---|
| Model | Vaste machines per werkzaamheid, eenvoudige orderuren | Volledig configureerbare stappen, routes, eenheden en omzettingen |
| Gebruik | Alleen staging / testmodus | Staging; productie na `PB_PROCESS_ENABLED=1` |
| Handmatige correctie | Ja, met een grens die alleen de hoofdbeheerder instelt | Ja (sinds 17-12-2026), dezelfde regels: grens 0–50% door de hoofdbeheerder, recht `planning.productie_correctie`, reden verplicht, berekende waarde bewaard |

`pbProductionDemand` voegt beide per dag samen. Procesbeheer gaat voor als beide voor dezelfde dag iets opgeven, dus er wordt niets dubbel geteld.

**Conclusie:** samenvoegen kan veilig. Daarvoor zijn drie stappen nodig:
1. ~~de handmatige correctie (met grens) toevoegen aan het procesbeheer~~ – gedaan op 17-12-2026 (`tests/process-api.test.mjs`);
2. bestaande `pb_factory_v1`-dagen als alleen-lezen geschiedenis tonen;
3. het menu-item Rekenmodule vervangen door Procesbeheer.

Tot de praktijktest R2 geslaagd is, blijven beide bestaan. Zo gaan geen gegevens verloren en blijft de bestaande werkwijze bruikbaar. Dit staat als open punt in het voortgangsdocument.
