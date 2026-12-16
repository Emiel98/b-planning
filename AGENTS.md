# Ploeg B Planning

Werk op een nieuwe branch vanaf de actuele origin/staging. Gebruik alleen PR's naar staging. Laat main, productie, abonnementen, echte berichten en bestaande gegevens ongemoeid. Geen force-push. Zie STAGING.md voor de testbindings. Basisgegevens aanvullen behoudt bestaande gegevens. De scenariolader vervangt de gekozen open oefendienst. Gebruik daarvoor uitsluitend lokale fictieve data.

Lees docs/PROGRESS.md en docs/KNOWN-ISSUES.md. Controleer open PR's en de laatste deployment. Node 24, npm ci in de root en npm ci --prefix tests --ignore-scripts. Voer npm run check en python -m unittest discover -s tests -p 'test_d1*.py' uit. Gebruik tests/qa-browser.mjs met PB_CHROMIUM voor schermproeven. Bewaar browser- en serverpariteit van de planner in worker.js. Controleer ook de gedecodeerde PAGE_TEMPLATE.

Controleer actuele rechten op de server. Plaats gevoelige nieuwe rechten standaard uitsluitend bij de hoofdbeheerder. Houd operationele functies los van accountrechten. Controleer wijzigingen met dezelfde actieve sessie. Bescherm gesloten diensten en versieconflicten.

Beoordeel diff, tests en alle PR-checks vóór samenvoegen. Controleer daarna Workers Builds op de merge-SHA, de actieve versie, bindings, health, login en anonieme weigering. Registreer resultaten, praktijkproeven, open punten en vervolgstap in docs. Houd de productie-integratie apart tot na volledige acceptatie en expliciete toestemming.

## Hervatten van lopend werk

Lees eerst docs/P7-VOORTGANG.md. Dit is het centrale voortgangsdocument met per opdrachtpunt de status, het bewijs en de volgende stap. Werk het bij in dezelfde PR als de wijziging.

## Architectuur in het kort

- worker.js is één Cloudflare Worker die de API levert en de UI als PAGE_TEMPLATE (JSON-string). Bewerk de template via JSON-gecodeerde vervanging en controleer na elke wijziging met `node --check worker.js`.
- Nieuwe functies komen in eigen modules naast worker.js, bijvoorbeeld process-plan.js, app-settings.js en admin-dashboard.js. Beheerschermen zijn server-gerenderde pagina's met `<main>`, ingebed via PB_MANAGEMENT_PATHS en `pbRenderManagement`.
- Instellingen hebben één bron. Registreer een nieuwe instelling in app-settings.js (REGISTRY). Maak geen tweede opslag.
- Rechten staan in de catalogus in worker.js. Daarna `node scripts/rights-doc.mjs > docs/ROLLEN-EN-RECHTEN.md` en `node scripts/role-menus.mjs`. Tests bewaken dat beide actueel blijven.

## Veilig opschonen

Volg docs/opschoning/OPSCHONINGSLOGBOEK.md met de indeling groen/oranje/rood. Verwijder nooit op naam, leeftijd of een vermoeden. Leg vooraf een herstelreferentie vast. Volledige D1-databases, R2-buckets, Workers, secrets en `main` zijn rood: daarvoor is toestemming van de eigenaar nodig. De Worker en D1 `prive-huishoudboekje` horen bij een ander project en blijven buiten beschouwing.

## Onderhoud

Zie docs/ONDERHOUD.md. Dependabot-PR's worden nooit automatisch samengevoegd.
