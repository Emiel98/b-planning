# Geïsoleerde testomgeving

Testsite: https://ploeg-b-planning-test.planningb.workers.dev/.

Deze branch is uitsluitend voor ploeg-b-planning-test. Basis van de app: main 24eae37a71787d5fed568446855dafc0a176ec6c. Merge staging niet rechtstreeks naar productie: de fixture-import en testentry zijn bewust alleen voor staging.

- D1: ploeg-b-planning-test, e7c1ea96-dd27-496d-998b-49c35bb603b4.
- Eigen LOGIN_PIN en SESSION_SECRET worden in Cloudflare als secrets beheerd. Er staan geen codes in de repository.
- Entry: staging-worker.js. Onjuiste host, ontbrekende isolatiemodus of afwijkende databaseverklaring wordt geweigerd.
- De configuratie koppelt geen productiedatabase, R2-bucket, pushsleutels of mailsecrets. Alleen de beheerde Browser-binding is beschikbaar voor PDF-rendering. Controleer óók de daadwerkelijke D1-binding in Cloudflare; runtimecode kan de identiteit van een verkeerd geconfigureerde binding niet zelfstandig bewijzen.
- Supervisor-testcentrum: /test-centre, alleen na een echte Supervisor-aanmelding. Laad de fictieve basisgegevens via de bevestiging. Dit vervangt oefenplanning, maar behoudt accounts en apparaatkoppelingen.
- Scenario’s gebruiken echte dienstregistraties in de testdatabase. Afgesloten diensten blijven ook voor de scenariolader vergrendeld.
- E-mail en push worden vóór externe verzending afgevangen en uitsluitend in pb_test_events bewaard. Niets wordt naar echte ontvangers verstuurd. Browsertoestemming/pushprovideraflevering kan met deze simulatie niet worden getest.
- Automatische cronjobs zijn uitgeschakeld. De rapportagecontrole is handmatig vanuit het testcentrum te starten met dezelfde serverfunctie en gesimuleerde verzending.
- npm run check voert syntaxis-, regressie- en lokale D1-integratietests uit. De gepinde lokale workerd ondersteunt compatibility date 2026-08-06; wrangler behoudt 2026-11-24. Controleer nieuwere platformdetails daarnaast op de gepubliceerde testsite.
- Gebruik uitsluitend fictieve gegevens. Deze omgeving is geen kopie van de productiedatabase.

Synchronisatie: alle productiecode overgenomen met aparte testentry, fictieve seed, gesimuleerde verzending en atomaire vakantieopslag. De daadwerkelijke Cloudflare-bindingen blijven onafhankelijk te controleren.

## Dependencies
Cloudflare gebruikt `npm ci` in de repositoryroot, uitsluitend voor de applicatieafhankelijkheden. De staging-testtools zijn apart vastgelegd in `tests/package.json` en worden geïnstalleerd met `npm install --prefix tests --no-package-lock --ignore-scripts --no-audit --no-fund` vóór `npm run check`. Dit houdt testtools buiten de productiebuild; transitieve testdependencies hebben nog geen eigen lockbestand.

## Technische bewaking (4 december 2026)

De monitoringcron draait iedere vijf minuten. Deze start uitsluitend systeemcontroles, geen rapportage-, bericht- of back-uptaken. STAGING_BACKUPS koppelt uitsluitend ploeg-b-backups-test; productie BACKUPS wordt nog altijd weggefilterd. E-mail en push blijven simulaties. Het dashboard staat onder Beheer & beveiliging > Systeemstatus en is uitsluitend voor de eigenaar. Tests zijn reproduceerbaar met tests/package-lock.json. De releasecontrole vereist Node.js 24.
