# Voortgang op staging · 16 december 2026

## P1.1 en P1.2 · Gepubliceerd op staging

Basis 3c2b1e0, PR #120. Geen open PR's bij start. De instellingen staan onder Intelligente personeelsplanning → Planningsinstellingen, achter planning.leidinggevende_instellingen. Controleer volledige en gedeeltelijke afwezigheid afzonderlijk.

[PR #121](https://github.com/emiellotharverhagen-cpu/b-planning/pull/121), 69dc712ac08f85bad324a22deebca68a76a51034, merge 933fcec6176441355233f5684c159fb15da84867. Gewijzigd in worker.js en tests/personnel-planning, forecast-server-parity en planning-policy-api (.test.mjs). Nieuwe operatorgrens, reserve voor resterende vraag en meerdere nevenverantwoordelijkheden. Zie [praktijkproeven](TEST-RESULTS.md). Volgende stap is toetsing met combinaties van norm, werkelijke beschikbaarheid en gekwalificeerde reserve.

## P5 · Gepubliceerd op staging

[PR #122](https://github.com/emiellotharverhagen-cpu/b-planning/pull/122) · 79c714b5b0713897445ba47d2e68d59cc91dcd9b. Zie STAGING-DEPLOYMENTS.md.

3c4150e64879469bd1be2da2bf41ab3c6f40aee7 wijzigt worker.js, system-status.js, production-plan.js en tests/sync-revision.test.mjs. De browser stuurt bij herhaling X-PB-Sync. De server controleert de sessie en actuele rechten, daarna de revisie. Bij gelijk resultaat komt alleen unchanged terug. De eerste volledige aanvraag initialiseert de revisietabel en triggers. Iedere relevante wijziging kost een extra revisieschrijving. Vergelijk na ingebruikname rijen per dag bij vergelijkbare belasting.

De token is gebonden aan sessie, dag, rol, tijdelijke functie en rechten. Geen planning in gedeelde cache. Een nieuwe gegevensbron voor bootstrap vereist een bijbehorende revisietrigger of expliciete invalidatie. Gebruik RETURNING voor aantallen direct gewijzigde records. D1 telt triggeracties mee in meta.changes. Bij terugkeer naar code van vóór deze migratie eerst de oude schrijfcontroles compatibel maken. Voer geen blinde rollback uit.

## P1.3 · Gebouwd

15990d00c024c69d102bf66086039369d3064844 wijzigt worker.js en tests/personnel-planning, forecast-server-parity en planning-policy-api (.test.mjs). Bezettingsmaximum, gewenst als bovengrens en één tijdelijk venster per proces met einddatum, dienst en verplichte reden. Het venster kan ook de activiteit uitschakelen. Productievraag blijft dan als tekort staan. De bronregistraties en basisnormen blijven bewaard. Controleer na publicatie een bestaande en een nieuwe prognose naast elkaar.
