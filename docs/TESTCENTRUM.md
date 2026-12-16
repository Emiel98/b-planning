# Testcentrum (P7.3)

**Alleen op staging.** De module `test-centre.js` wordt uitsluitend geladen door `staging-worker.js`. De productie-Worker (`worker.js`) bevat haar niet. Een test (`production-bundle.test.mjs`) bewaakt dat het testcentrum nooit in de productiebundel komt. Daardoor is geen enkele testfunctie op productie bereikbaar, ook niet via een directe API-aanvraag.

Openen: **Beheer & beveiliging → Testcentrum**, of `/test-centre` op de testsite. Toegang heeft de hoofdbeheerder, plus supervisors met het recht `testcentrum.bekijken`.

## Onderdelen

| Onderdeel | Wat het doet | Wie |
|---|---|---|
| Testdashboard | Aantal praktijktesten per status, de laatste run van de automatische controles en de laatste testactiviteit | Iedereen met toegang |
| Automatische controles | 10 controles die echt worden uitgevoerd op de testdatabase. Elke run wordt met resultaat bewaard (`pb_test_runs`). | Hoofdbeheerder, supervisor met `testcentrum.simuleren` |
| Praktijktesten en acceptatie | 22 proeven: T, D, E, P, R en H uit [PRAKTIJKTESTEN.md](PRAKTIJKTESTEN.md), plus N1–N3 voor P7. Per proef: Geslaagd, Mislukt of Geblokkeerd, met toelichting. Elke vastlegging blijft bewaard (`pb_test_results`). | Hoofdbeheerder, supervisor met `testcentrum.bekijken` |
| Testrapport (PDF) | `/test-centre/report.pdf` met de samenvatting, de controles en alle praktijktesten | Iedereen met toegang |
| Fictieve gegevensgenerator | 1–60 medewerkers ("Fictief 001", id `gen-…`) met kwalificaties en een planningsrol. Met dezelfde startwaarde ontstaan dezelfde gegevens. "Verwijderen" haalt alleen `gen-`-gegevens weg die in geen enkele dienst voorkomen. | Alleen hoofdbeheerder |
| Bestaande functies | Basisgegevens, praktijkscenario's (10 soorten), berichtsimulatie, dagcontrole, schermformaten, simulatieboek | Ongewijzigd |

De 10 automatische controles zijn:
- isolatie van productie;
- integriteit van de database;
- verplichte tabellen;
- beveiliging van afgesloten diensten;
- geldige JSON;
- gevoelige rechten niet standaard bij supervisors;
- consistentie van de synchronisatielog;
- een recent herstelpunt;
- actuele systeemcontroles;
- berichtsimulatie.

Er worden nooit resultaten verzonnen. Een proef zonder vastlegging blijft "Niet uitgevoerd". In het beheerdersdashboard staan dezelfde aantallen, uit dezelfde tabellen.

## Tests

- `tests/staging-integration.test.mjs`: een echte staging-Worker in Miniflare. Getest worden de controles, het vastleggen van resultaten (inclusief weigering van ongeldige invoer), de PDF, en de generator heen en terug.
- `tests/production-bundle.test.mjs`: het testcentrum zit niet in de productiebundel.
- Browser: `node tests/qa-browser.mjs --admin` doorloopt menu → Testcentrum → controles uitvoeren, op 390 en 1440 px.
