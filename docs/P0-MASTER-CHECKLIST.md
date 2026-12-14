# Ploeg B Planning · P0 · 14 december 2026

Deelrapport. Eerstvolgende taak is per API-route de vereiste rol en negatieve test vastleggen, inclusief productieprocessen, capaciteit en prognose. Praktijkproef met een extern R2-archief uitsluitend in een aparte herstelomgeving.

[Systeemtests 733](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49298639074) op fc1e434. Staging a2c9577 draait als ea5300aa-b440-4964-ac94-71f14aa01596. Main cb52098. Cloudflare productie 49637bc8-d3dd-4d6f-8728-c30a114ae907 op 100% sinds 14.39 CET. Build 334db391-ad1c-4933-8625-d2331e9f5406 geslaagd. 413/413 en 2 D1-tests. Productiebindings bevestigd. De commitkolom noemt het controlepunt. CI betekent een geslaagde geautomatiseerde proef met testgegevens. Een streep betekent geen afzonderlijk bewijs.

|Nr|Prioriteit|Onderdeel|Status|Probleem, wijziging, test en open punt|Commit|Staging|Productie|
|---|---|---|---|---|---|---|---|
|1|P0|Alle verschillen tussen staging en main inventariseren.|Getest|5 commits voor, 0 achter bij aanvang. Na integratie alleen wrangler.jsonc|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|2|P0|Openstaande pull requests controleren en afhandelen.|Getest|#92 en #91 samengevoegd|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|3|P0|Alle bestaande functionaliteiten uit beide branches behouden.|In uitvoering|413 regressietests. Volledige functionele dekking open|a2c9577 / cb52098|—|—|
|4|P0|Productie- en testconfiguraties gescheiden houden.|Getest|Live bindings nagezien, aparte D1 en twee R2-buckets per omgeving|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|5|P0|Mergeconflicten structureel oplossen.|Getest|Beide ouders behouden in fc1e434, productieconfiguratie behouden|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|6|P0|Overbodige branches en bestanden veilig opruimen.|In uitvoering|Geen verwijdering zonder aantoonbaar overbodige inhoud|a2c9577 / cb52098|—|—|
|7|P0|Automatische systeemtesten verplicht stellen vóór publicatie.|Getest|release-check.mjs stopt bij fouten vóór deploy|a2c9577 / cb52098|—|—|
|8|P0|Automatische controles na iedere deployment uitvoeren.|In uitvoering|Monitor draait elke vijf minuten. Directe controle per versie open|a2c9577 / cb52098|—|—|
|9|P0|Rollbackprocedure controleren en testen.|In uitvoering|Vorige productieversie 2c1e5dcc-eeaa-445c-b539-64d1365a1583. Oefening open|a2c9577 / cb52098|—|—|
|10|P0|Staging en main functioneel gelijk houden.|In uitvoering|Zelfde applicatiecode. Controleer functieverschillen door omgevingsvlaggen|a2c9577 / cb52098|—|—|
|11|P0|D1-databases controleren op integriteit.|Getest|quick_check ok en foreign_key_check leeg. Volledige integrity_check geweigerd door D1|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|12|P0|Alle databasemigraties verifiëren.|In uitvoering|2 migratieproeven geslaagd. Schemahistorie open|a2c9577 / cb52098|—|—|
|13|P0|Ontbrekende of dubbele gegevens detecteren.|In uitvoering|Geen dubbele gebruikersnamen, verweesde uitzonderingen of ongeldige booleans. Zie 27|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|14|P0|Automatische R2-back-ups controleren.|Getest|Automatische kopieën om 03.00 CET. Monitor bevestigt SHA-256 inclusief documenten|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|15|P0|Handmatige back-ups testen.|In uitvoering|D1-export in twee delen voltooid. Handmatige R2-proef open|a2c9577 / cb52098|—|—|
|16|P0|Volledige herstelprocedure praktisch testen.|In uitvoering|383|a2c9577 / cb52098|—|—|
|17|P0|Automatische waarschuwingen bij mislukte back-ups testen.|In uitvoering|Eerdere lokale proef in AUDIT-2026-12-14.md. Ontvangst open|a2c9577 / cb52098|—|—|
|18|P0|Veilige bewaartermijnen voor back-ups instellen.|In uitvoering|Lokale retentietest beschreven in audit. Bewaarbeleid nog toetsen|a2c9577 / cb52098|—|—|
|19|P0|Back-upgeschiedenis inzichtelijk maken.|In uitvoering|354|a2c9577 / cb52098|—|—|
|20|P0|Herstelpunten beveiligen tegen onbevoegd verwijderen.|In uitvoering|371,375|a2c9577 / cb52098|—|—|
|21|P0|Productiegegevens beschermen tegen testacties.|Getest|393,394|a2c9577 / cb52098|—|—|
|22|P0|Alle functionaliteiten en bijbehorende bevoegdheden inventariseren.|In uitvoering|166,233,235|a2c9577 / cb52098|—|—|
|23|P0|Supervisorrechten controleren.|In uitvoering|160,270|a2c9577 / cb52098|—|—|
|24|P0|Rechten van de tweede man controleren.|In uitvoering|160,270|a2c9577 / cb52098|—|—|
|25|P0|Operatorrechten controleren.|In uitvoering|74,369|a2c9577 / cb52098|—|—|
|26|P0|Beheerdersrechten controleren.|In uitvoering|165,396|a2c9577 / cb52098|—|—|
|27|P0|Alle nieuwe functionaliteiten opnemen in de rechtenmatrix.|In uitvoering|Drie ontbrekende stagingregels toegevoegd via INSERT OR IGNORE. Vroegtijdig afsluiten 1/0/0 bevestigd. Oud dienst.afsluiten alleen op productie uitgeschakeld. Nieuwe functies verder vergelijken Prognose bekijken, afdrukken en genereren op productie voor geen van de drie basisrollen aangevinkt. Staging voor supervisor en tweede man. Bestaande keuzes behouden.|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|28|P0|Persoonlijke uitzonderingen testen.|Getest|165,167,265|a2c9577 / cb52098|—|—|
|29|P0|Tijdelijke bevoegdheden en vervaldatums testen.|Getest|267,268|a2c9577 / cb52098|—|—|
|30|P0|Verwijderrechten afzonderlijk instelbaar maken.|Getest|151,163|a2c9577 / cb52098|—|—|
|31|P0|Server-side autorisatie voor iedere beveiligde API-handeling implementeren en testen.|In uitvoering|162,164,381|a2c9577 / cb52098|—|—|
|32|P0|Voorkomen dat gebruikers via directe API-aanroepen rechten omzeilen.|In uitvoering|266,375,396|a2c9577 / cb52098|—|—|
|33|P0|Inloggen met activatiecode en PIN testen.|In uitvoering|20,386|a2c9577 / cb52098|—|—|
|34|P0|Biometrische beveiliging controleren.|Geblokkeerd|Fysieke telefoon met biometrie nodig|a2c9577 / cb52098|—|—|
|35|P0|Automatische schermvergrendeling testen.|In uitvoering|390|a2c9577 / cb52098|—|—|
|36|P0|Apparaatbeheer en afmelden op afstand testen.|In uitvoering|386,387|a2c9577 / cb52098|—|—|
|37|P0|Beveiligingslogboek verbeteren.|In uitvoering|161|a2c9577 / cb52098|—|—|
|38|P0|Inactieve accounts automatisch blokkeren.|Getest|389|a2c9577 / cb52098|—|—|
|39|P0|Productie- en stagingbereikbaarheid controleren.|In uitvoering|Na uitrol 14.41 CET beide Workers ok volgens monitor. Productie is https://ploeg-b-planning.planningb.workers.dev. Het opgegeven https://planningb.workers.dev gaf ERR_HTTP2_PROTOCOL_ERROR.|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|40|P0|D1- en R2-status controleren.|Getest|D1 en R2 op beide omgevingen ok|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|41|P0|GitHub-deploymentstatus weergeven.|In uitvoering|Monitor meldt GitHub-resultaat. Cloudflare apart gecontroleerd|a2c9577 / cb52098|—|—|
|42|P0|Centraal technisch foutenlogboek controleren.|In uitvoering|61 historische JOB_FAILED op productie. Geen historische meldingen gewist|a2c9577 / cb52098|—|—|
|43|P0|Terugkerende foutmeldingen daadwerkelijk oplossen.|In uitvoering|Nieuwe foutcategorieën gepubliceerd via #91. Oude oorzaken onbekend|a2c9577 / cb52098|—|—|
|44|P0|Automatische foutdetectie verbeteren.|In uitvoering|398,400|a2c9577 / cb52098|—|—|
|45|P0|Waarschuwingen bij systeemstoringen instellen.|In uitvoering|Externe ontvangst onbewezen|a2c9577 / cb52098|—|—|
|46|P0|Laadtijden meten en optimaliseren.|In uitvoering|HTTP-monitor 160 ms productie en 275 ms test in eerste meting. Volledige laadtijd open|a2c9577 / cb52098|—|—|
|47|P0|Node.js en afhankelijkheden actueel en veilig houden.|Getest|Node 24. Beide audits in run 733 geslaagd|a2c9577 / cb52098|—|—|
|48|P0|Alle systeemtesten betrouwbaar laten functioneren.|Getest|413 geslaagd, 0 overgeslagen en 2 D1-tests|a2c9577 / cb52098|—|—|
|49|P0|Onterechte negatieve systeemtestresultaten voorkomen.|In uitvoering|400|a2c9577 / cb52098|—|—|
|50|P0|Alle API-endpoints testen.|In uitvoering|45 statische API-paden of voorvoegsels aangetroffen in worker.js. Dynamische routes, overige modules en negatieve tests nog koppelen.|a2c9577 / cb52098|—|—|
|51|P0|Alle gebruikersrollen afzonderlijk testen.|In uitvoering|160,270,396|a2c9577 / cb52098|—|—|
|52|P0|Persoonlijke en tijdelijke rechten testen.|Getest|267,268|a2c9577 / cb52098|—|—|
|53|P0|Volledige dienstregistratie van begin tot eind testen.|In uitvoering|408,409|a2c9577 / cb52098|—|—|
|54|P0|Intelligente planning met normale bezetting testen.|Getest|208|a2c9577 / cb52098|—|—|
|55|P0|Intelligente planning met personeelstekort testen.|Getest|207,211|a2c9577 / cb52098|—|—|
|56|P0|Intelligente planning met gedeeltelijke aanwezigheid testen.|Getest|210,217|a2c9577 / cb52098|—|—|
|57|P0|Supervisorbeperkingen en gecombineerde werkzaamheden testen.|In uitvoering|Supervisor uitsluiten bij centrifuges en combineren met leiding nog apart bewijzen|a2c9577 / cb52098|—|—|
|58|P0|Productieberekeningen met bekende praktijkuitkomsten testen.|In uitvoering|229,230,236,240|a2c9577 / cb52098|—|—|
|59|P0|Vakantie, ziekte en overwerk gezamenlijk testen.|In uitvoering|385,76|a2c9577 / cb52098|—|—|
|60|P0|Dienstafsluiting en heropening testen.|Getest|288,291,299|a2c9577 / cb52098|—|—|
|61|P0|Automatische e-mails en pushmeldingen testen.|Geblokkeerd|Test simuleert verzending. Productierapport wacht op afsluiting 5 december. Geen echte ontvangst bevestigd|a2c9577 / cb52098|—|—|
|62|P0|Alle rapportages genereren en visueel controleren.|In uitvoering|241,251|a2c9577 / cb52098|—|—|
|63|P0|Mobiele praktijktesten uitvoeren.|Geblokkeerd|Fysieke iPhone en Android nodig|a2c9577 / cb52098|—|—|
|64|P0|Back-up daadwerkelijk terugzetten in een veilige testomgeving.|Getest|382,383|a2c9577 / cb52098|—|—|
|65|P0|Volledige regressietesten uitvoeren.|In uitvoering|413 tests geslaagd. Praktijkscenario’s open|a2c9577 / cb52098|—|—|
|66|P0|Beveiligingstesten uitvoeren.|In uitvoering|270,273,396|a2c9577 / cb52098|—|—|
|67|P0|Productiepublicatie valideren.|Gepubliceerd|Cloudflare productie 49637bc8-d3dd-4d6f-8728-c30a114ae907 op 100% sinds 14.39 CET. Build 334db391-ad1c-4933-8625-d2331e9f5406 geslaagd. 413/413 en 2 D1-tests. Productiebindings bevestigd.|a2c9577 / cb52098|—|Live|
|68|P0|Eindrapport met aantoonbare testresultaten opstellen.|In uitvoering|Tussenstand. Eindrapport volgt na bewijs per onderdeel|a2c9577 / cb52098|—|—|

## API-inventaris voor vervolgcontrole

Letterlijke paden uit worker.js. Een vermelding in een testnaam geeft geen garantie voor alle methoden of rollen.

- `/api/activity`
- `/api/bootstrap`
- `/api/business-restore`
- `/api/documents`
- `/api/documents/`
- `/api/documents/upload`
- `/api/duty-tasks`
- `/api/external-overtime`
- `/api/external-overtime/`
- `/api/health`
- `/api/mobile-navigation`
- `/api/native-push/`
- `/api/native-push/claim`
- `/api/native-push/pair`
- `/api/native-push/refresh`
- `/api/native-push/remove`
- `/api/native-push/status`
- `/api/native-push/test`
- `/api/notifications/read`
- `/api/notifications/unread`
- `/api/operators/delete`
- `/api/personnel-forecast`
- `/api/personnel-forecast/print`
- `/api/personnel-planning/print`
- `/api/production-plan`
- `/api/push/config`
- `/api/push/deliveries`
- `/api/push/receipt`
- `/api/push/status`
- `/api/push/subscribe`
- `/api/push/test`
- `/api/push/unsubscribe`
- `/api/release-history`
- `/api/report-history`
- `/api/report-print-authorize`
- `/api/report-validation`
- `/api/restore` — genoemd in geslaagde test
- `/api/session-idle`
- `/api/shift-draft-review/`
- `/api/shift-draft/`
- `/api/supervisor-dashboard`
- `/api/system-status`
- `/api/tasks/rename` — genoemd in geslaagde test
- `/api/vacations` — genoemd in geslaagde test
- `/api/vacations/`
