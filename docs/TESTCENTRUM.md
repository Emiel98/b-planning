# Testcentrum (P7.3)

**Alleen op staging.** De module `test-centre.js` wordt uitsluitend geladen door `staging-worker.js`. De productie-Worker (`worker.js`) bevat haar niet, en `production-bundle.test.mjs` bewaakt dat het testcentrum nooit in de productiebundel komt. Geen enkele testfunctie is dus op productie bereikbaar, ook niet via een directe API-aanvraag.

Openen: **Beheer & beveiliging → Testcentrum**. Het testcentrum is ingebed in de app, met dezelfde navigatie, huisstijl, licht/donker en mobiele weergave. Het menu-item staat alleen op staging, voor de hoofdbeheerder en voor supervisors met `testcentrum.bekijken`.

## Testdashboard
- Voortgangsbalk met het percentage uitgevoerde en geslaagde tests.
- Tegels: Geslaagd, Mislukt, Geblokkeerd en Niet uitgevoerd. Daarnaast de laatste run van de automatische controles en van de storingsscenario's.
- **PDF-testrapport** (`/test-centre/report.pdf`) met voortgang, controles, storingsscenario's en alle praktijktesten (instructie, verwacht, werkelijk, wie en wanneer, of er een screenshot is).

## Praktijktesten en acceptatie (27)
- Stap-voor-stapinstructies per proef: [ACCEPTATIEHANDLEIDING.md](ACCEPTATIEHANDLEIDING.md).
- Gegroepeerd per categorie: testsite, toestellen, e-mail en rapporten, planning, procesbeheer, herstel, nieuw in P7.
- Per proef: **"Zo test je"** (welk menu, welke handelingen) en het **verwachte resultaat**.
- Vastleggen per proef:
  - status: Geslaagd, Mislukt of Geblokkeerd;
  - werkelijk resultaat;
  - opmerking;
  - optioneel een **screenshot als bewijs** (PNG/JPEG/WebP, max 2 MB). Wordt opgeslagen in `ploeg-b-documents-test` onder `testcentrum/` en alleen getoond aan wie het testcentrum mag zien.
- De volledige geschiedenis blijft bewaard (`pb_test_results`). Zonder vastlegging blijft een proef "Niet uitgevoerd"; er worden nooit resultaten verzonnen.

## Automatische controles (10) en storingsscenario's (4)
- **Controles:**
  - isolatie van productie en integriteit van de database;
  - verplichte tabellen en geldige JSON;
  - bescherming van afgesloten diensten;
  - gevoelige rechten alleen bij de hoofdbeheerder;
  - synchronisatielog, herstelpunt, systeemcontroles en berichtsimulatie.
- **Storingsscenario's (geïsoleerd)** gaan via de echte app-routes met de eigen sessie en wijzigen niets:
  - **Gelijktijdige wijziging:** opslaan met een verouderde versie wordt geweigerd (409).
  - **Afgesloten dienst:** een wijziging wordt geweigerd. Zonder afgesloten dienst is de status "Geblokkeerd".
  - **Verbroken databaseverbinding:** een nep-database die alleen in die ene aanvraag bestaat. Het antwoord is een nette 5xx zonder technische details.
  - **Mislukte deltasynchronisatie:** ongeldige basis, de app valt terug op volledig laden.
- Iedere run wordt met resultaten bewaard (`pb_test_runs`).

## Fictieve gegevens
Alles is herkenbaar fictief: id `gen-…`, naam "Fictief 001", accounts `gen-acc-…` met gebruikersnaam `gen-…`.

| Functie | Wat het doet |
|---|---|
| Ontbrekende fictieve gegevens aanvullen | Bestaande knop "Fictieve basisgegevens": medewerkers, werkzaamheden, kwalificaties, minimale bezetting, instellingen, vraag, dienstchecklists en oefendiensten. Alleen wat ontbreekt; bestaande gegevens en afgesloten diensten blijven. |
| Afzonderlijke testgegevens genereren | Kies onderdelen: medewerkers (met kwalificaties, rollen operator/2e man/supervisor en "liever niet"-voorkeuren), accounts (zonder pincode, dus niet bruikbaar om in te loggen), vakanties (via de echte vakantieplanner), startproces in Procesbeheer, machinestoring, extern overwerk (via de echte overwerkregistratie). |
| Voorbeeld vóór uitvoeren | Eerst een overzicht van precies wat wordt toegevoegd. Toevoegen vraagt een bevestigingsvinkje. |
| Complete fictieve testomgeving | Alle onderdelen in één keer, ook eerst als voorbeeld. |
| Testscenario laden | 14 dienstscenario's: volledig, onvoldoende bezetting, ontbrekende regel, uren, ziek, verlof, gedeeltelijk afwezig, opleiding, andere ploeg, NOKD, te laat, overwerk, onvoldoende kwalificatie, leidinggevende afwezig. Afgesloten diensten zijn beschermd. |
| Alleen fictieve gegevens verwijderen | Verwijdert `gen-`-medewerkers, hun kwalificaties, accounts en vakanties (vakanties via de echte route, zodat de diensten worden teruggezet). Medewerkers die in een dienst voorkomen blijven staan. |
| Testset herstellen | Verwijdert de gegenereerde gegevens en maakt ze opnieuw met dezelfde startwaarde en onderdelen (`pb_test_sets`). |
| Simulaties | Simulatieboek, e-mail- en pushsimulatie, rapportage-automatisering en dagelijkse systeemcontrole. Er wordt nooit iets echt verzonden. |

### Wat (nog) niet als aparte generatoronderdelen bestaat
- Productieorders en ziekmeldingen. Ziekte zit in de dienstscenario's. Productieorders vragen een volledig ingesteld proces (praktijktest R1/R2) en worden daarom niet verzonnen.
- **Extern overwerk** is sinds 17-12-2026 wel een generatoronderdeel (*overwerk*). Het gaat via de echte overwerkregistratie, met een eigen startwaardereeks zodat bestaande testsets gelijk blijven. *Gegenereerde gegevens verwijderen* haalt het weer weg.
- Een verlopen tijdelijke bevoegdheid en een mislukte rapportage. Die worden gedekt door de bestaande automatische tests (`tests/temporary-functions.test.mjs` en de rapportagetests) en de rapportagesimulatie.

## Tests
- `tests/staging-integration.test.mjs`: een echte staging-Worker in Miniflare. Getest worden de controles, de storingsscenario's (en dat die niets wijzigen), het voorbeeld, de volledige testset, het herstel, het verwijderen, de screenshot-upload en het inbedden.
- `tests/staging-access.test.mjs`: rechten in het testcentrum.
- `tests/production-bundle.test.mjs`: het testcentrum zit niet in de productiebundel.
- Browser: `node tests/qa-browser.mjs --admin` doorloopt menu → Testcentrum → controles, storingsscenario's en het voorbeeld, op 390 en 1440 px.
