# Geïsoleerde testomgeving

Testsite: https://ploeg-b-planning-test.planningb.workers.dev/.

Deze branch is uitsluitend voor ploeg-b-planning-test. Basis van de app: main 24eae37a71787d5fed568446855dafc0a176ec6c. Merge staging niet rechtstreeks naar productie: de fixture-import en testentry zijn bewust alleen voor staging.

- D1: ploeg-b-planning-test, e7c1ea96-dd27-496d-998b-49c35bb603b4.
- Eigen LOGIN_PIN en SESSION_SECRET worden in Cloudflare als secrets beheerd. Er staan geen codes in de repository.
- Entry: staging-worker.js. Onjuiste host, ontbrekende isolatiemodus of afwijkende databaseverklaring wordt geweigerd.
- De configuratie koppelt geen productiedatabase, R2-bucket, pushsleutels of mailsecrets. Alleen de beheerde Browser-binding is beschikbaar voor PDF-rendering. Controleer óók de daadwerkelijke D1-binding in Cloudflare; runtimecode kan de identiteit van een verkeerd geconfigureerde binding niet zelfstandig bewijzen.
- Open /test-centre als hoofdbeheerder of als supervisor met testcentrum.bekijken. De hoofdbeheerder kan ontbrekende oefengegevens aanvullen. De bestaande planning, vergrendelingen en rapportinstellingen blijven behouden. Alleen de hoofdbeheerder kan de dagcontrole handmatig starten.
- Voor supervisors zijn het simulatieboek inclusief bijlagen, het simuleren van berichten en rapportagecontrole en het laden van scenario's losse bevoegdheden. Zie testcentrum.logboek, testcentrum.simuleren en testcentrum.scenario. Een scenario vraagt ook dienst.bewerken en voor eerdere dagen dienst.historisch_wijzigen. Het vervangt de gekozen open oefendienst. Gebruik uitsluitend een daarvoor gereserveerde fictieve dienst. Afgesloten diensten blijven beschermd.
- De testhost geeft een lege Android App Links-lijst terug. De release-app verwijst naar de productiehost en is ongeschikt voor staging. Test voorlopig met de browser op de testhost.
- E-mail en push worden vóór externe verzending afgevangen en uitsluitend in pb_test_events bewaard. Niets wordt naar echte ontvangers verstuurd. Browsertoestemming/pushprovideraflevering kan met deze simulatie niet worden getest.
- De dagelijkse taak om 02.00 UTC maakt een echt herstelpunt in de afzonderlijke testdatabase en testbucket. De rapportagecontrole is ook handmatig vanuit het testcentrum te starten met gesimuleerde verzending.
- npm run check voert syntaxis-, regressie- en lokale D1-integratietests uit. De gepinde lokale workerd ondersteunt compatibility date 2026-08-06; wrangler behoudt 2026-11-24. Controleer nieuwere platformdetails daarnaast op de gepubliceerde testsite.
- Gebruik uitsluitend fictieve gegevens. Deze omgeving is geen kopie van de productiedatabase.

Synchronisatie: alle productiecode overgenomen met aparte testentry, fictieve seed, gesimuleerde verzending en atomaire vakantieopslag. De daadwerkelijke Cloudflare-bindingen blijven onafhankelijk te controleren.

## Dependencies
Cloudflare gebruikt `npm ci` in de repositoryroot, uitsluitend voor de applicatieafhankelijkheden. De staging-testtools zijn apart vastgelegd in `tests/package.json` en worden geïnstalleerd met `npm ci --prefix tests --ignore-scripts --no-audit --no-fund` vóór `npm run check`. De testversies zijn vastgelegd in tests/package-lock.json.

## Technische bewaking (4 december 2026)

De monitoringcron draait iedere vijf minuten. Deze start uitsluitend systeemcontroles, geen rapportage-, bericht- of back-uptaken. STAGING_BACKUPS koppelt uitsluitend ploeg-b-backups-test; productie BACKUPS wordt nog altijd weggefilterd. E-mail en push blijven simulaties. Het dashboard staat onder Beheer & beveiliging > Systeemstatus en is uitsluitend voor de eigenaar. Tests zijn reproduceerbaar met tests/package-lock.json. De releasecontrole vereist Node.js 24.

