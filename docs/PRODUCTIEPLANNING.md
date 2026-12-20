# Productieplanning uitgelegd

De productieplanning rekent een dagorder om naar machine-uren en personeelsuren per processtap. Het resultaat kan als procesvraag worden overgenomen in de intelligente personeelsplanning en de personeelsprognose.

**Status:** alleen beschikbaar op staging (`PB_TEST_MODE`). Op productie geeft `/api/production-plan` 404. Er staan geen echte productprofielen of bedrijfsgegevens in de repository. Gebruik op staging alleen duidelijk fictieve waarden, totdat de ploeg een bekende order heeft vergeleken met de werkelijke opbrengst.

Code: `production-plan.js` (berekening en API), `production-ui.js` (scherm). Tests: `tests/production-plan.test.mjs`, browserproef `scripts/qa/production-browser.py`.

## Waar te vinden en welke rechten

Intelligente personeelsplanning → kies een dag → **Productieplanning**.

| Handeling | Benodigde rechten |
|---|---|
| Openen en bekijken | `planning.intelligent`, `werkzaamheden.bekijken`, `operators.minimum_bekijken`, `dienst.bekijken`, `operators.bekijken`, `kwalificaties.bekijken`, `vakantie.alle_bekijken` (allemaal tegelijk) |
| Productprofielen en BB-profielen wijzigen | daarnaast `planning.procesuren` en `planning.genereren` |
| Dagorder berekenen, toepassen of herstellen | daarnaast `planning.genereren` en `dienst.bewerken` |
| Machines toevoegen, uitzetten, van type wisselen of verwijderen | alleen de hoofdbeheerder |

Alle schrijfacties controleren de herkomst van het verzoek en een versienummer. Bij een gelijktijdige wijziging volgt een melding en moet het venster opnieuw worden geopend. Een afgesloten dienst of een vrije dag kan geen dagberekening krijgen.

## Installaties

Vier machinetypen tellen mee voor capaciteit: grote autoclaaf, kleine autoclaaf, centrifuge en mengtank. De standaardlijst bij een lege configuratie bevat 1 grote autoclaaf, 2 kleine autoclaven (waarvan 1 uit), 4 centrifuges en 3 mengtanks. De hoofdbeheerder past dit aan het werkelijke machinepark aan. Eigen typen worden geregistreerd maar leveren geen capaciteit op zonder eigen rekenregels.

Alleen actieve installaties tellen mee. Een uitgevallen installatie zet je uit; de berekening gebruikt dan minder capaciteit.

## Productprofiel

Per product legt de beheerder vast:

- **Route**: via mengtank (tankorder), direct naar de jackering, of beide.
- **Eenheden**: tankorders in kg of m³ eindproduct; vloeibare voorraad in de eenheid van het profiel.
- **Mengtank**: poeder per tankvulling (`tankIn`), eindproduct per tankvulling (`tankOut`), duur per tank en arbeidsuren per tank.
- **Centrifuge**: kg droog poeder per machine-uur (`rate`), kg vloeibaar product per kg poeder (`feedRate`) en arbeidsuren per machine-uur.
- **Autoclaaf**: kg vloeibaar product per batch voor groot en klein, batchduur en arbeidsuren per batch.
- **Voorbereiding en reiniging**: vaste uren die eenmaal per order worden toegevoegd aan de eerste en laatste processtap met werk.

Een BB-meting kan per product worden opgeslagen en in het productformulier worden overgenomen. Een KPI-doel is optioneel en maakt geen order aan.

## Berekening per dagorder

Per productregel, in de ingevoerde volgorde:

1. **Tankvullingen** = tankorder gedeeld door eindproduct per tank, naar boven afgerond. Het overschot wordt getoond als extra eindproduct.
2. **Benodigd poeder** = tankvullingen × poeder per tank + directe order. Beschikbare kant-en-klare voorraad gaat daar vanaf.
3. **Centrifuge-uren** = benodigd poeder gedeeld door de opbrengst per machine-uur.
4. **Vloeibaar product** = centrifuge-uren × vloeistof per uur. Beschikbare vloeibare voorraad gaat daar vanaf; het restant moet uit de autoclaven komen.
5. **Autoclaafbatches**: de berekening zoekt de combinatie van grote en kleine batches die het tekort dekt, met zo min mogelijk overschrijding van de beschikbare batches en zo min mogelijk overschot. Een batch is ondeelbaar en wordt op één installatie gepland.
6. **Arbeidsuren** per processtap (Autoclaven, Centrifuges, Mengtanks, Jackering), plus voorbereiding en reiniging.

## Uitkomsten en waarschuwingen

- **Machine-uren per type**: benodigd, beschikbaar (aantal actieve installaties × dienstduur) en bezettingsgraad, plus de verdeling per installatie.
- **Minimale doorlooptijd**: een optimistische ondergrens. Hij houdt rekening met de eerste batch die klaar moet zijn voor de centrifuge, en met mengtanks die op poeder wachten. Hij garandeert geen haalbare tijdlijn voor alle afhankelijke stappen.
- **Waarschuwingen** bij: geen geschikte autoclaaf, machine-urentekort, bewerkingen die niet meer op één installatie passen, en een doorlooptijd langer dan de dienst. Bij een blokkerend probleem kan de berekening niet worden toegepast.

## Koppeling met personeelsplanning

**Toepassen** slaat de arbeidsuren per processtap op als procesvraag voor die ene dag. De intelligente planning gebruikt die vraag in plaats van de vaste minimale bezetting voor die vier werkzaamheden. **Herstel naar standaard** verwijdert de dagberekening. Genereer daarna de personeelsprognose opnieuw; opgeslagen prognoses veranderen niet vanzelf.

## Bekende beperkingen

Zie ook `docs/KNOWN-ISSUES.md` (P3).

- Batches volgen de ordervolgorde; er is geen optimalisatie van de volgorde.
- De doorlooptijd is een ondergrens, geen rooster.
- Handmatige correcties zijn beperkt tot de profielwaarden en de dagorder.
- Voorraad wordt handmatig opgegeven.
- Vóór gebruik op productie: vergelijk minstens één bekende order met de werkelijke opbrengst en personeelsinzet.
