# Ploeg B Planning

Werk op een nieuwe branch vanaf de actuele origin/staging. Gebruik alleen PR's naar staging. Laat main, productie, abonnementen, echte berichten en bestaande gegevens ongemoeid. Geen force-push. Zie STAGING.md voor de testbindings. Basisgegevens aanvullen behoudt bestaande gegevens. De scenariolader vervangt de gekozen open oefendienst. Gebruik daarvoor uitsluitend lokale fictieve data.

Lees docs/PROGRESS.md en docs/KNOWN-ISSUES.md. Controleer open PR's en de laatste deployment. Node 24, npm ci in de root en npm ci --prefix tests --ignore-scripts. Voer npm run check en python -m unittest discover -s tests -p 'test_d1*.py' uit. Gebruik tests/qa-browser.mjs met PB_CHROMIUM voor schermproeven. Bewaar browser- en serverpariteit van de planner in worker.js. Controleer ook de gedecodeerde PAGE_TEMPLATE.

Controleer actuele rechten op de server. Plaats gevoelige nieuwe rechten standaard uitsluitend bij de hoofdbeheerder. Houd operationele functies los van accountrechten. Controleer wijzigingen met dezelfde actieve sessie. Bescherm gesloten diensten en versieconflicten.

Beoordeel diff, tests en alle PR-checks vóór samenvoegen. Controleer daarna Workers Builds op de merge-SHA, de actieve versie, bindings, health, login en anonieme weigering. Registreer resultaten, praktijkproeven, open punten en vervolgstap in docs. Houd de productie-integratie apart tot na volledige acceptatie en expliciete toestemming.
