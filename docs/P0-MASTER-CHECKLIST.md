# Ploeg B Planning · P0 · 14 december 2026

Deelrapport. Eerstvolgende taak is de laatste stagingbuild controleren en daarna #96 publiceren zodra de controles slagen. Controleer vervolgens alle API-methoden met bestaande accounts per rol. De onderstaande resultaten horen bij het vermelde meetmoment.

## Verificatie op 14 december

- [GitHub Actions 49302825608](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49302825608) voor c7f68acecc73128736b0e1d4ada93af59623f08e slaagde met 422 tests, nul overgeslagen, 2 D1-migratieproeven en beide audits.
- D1 quick_check en foreign_key_check geslaagd. Alle 77 gedeelde tabellen, indexen en triggers komen overeen na normalisatie. Alleen staging heeft pb_test_events en pb_test_meta.
- Twaalf aanvullende controles per omgeving gaven nul afwijkingen. De gebruikte query staat hieronder.
- Alle 14 productiearchieven en 9 testarchieven met een externe registratie hebben overeenkomende SHA-256 voor de gegevens in D1 en R2. Beide bestanden uit de nieuwste productiekopie zijn ook op grootte en SHA-256 gecontroleerd. De nieuwe D1-export meldde complete.
- 58 sessiecontroles, 20 geweigerde operatorhandelingen en gescheiden prognoserechten voor drie rollen. De planner sluit een gekwalificeerde supervisor met maximum nul uit bij Centrifuges, combineert vier uur Autoclaaf en Leiding en telt geen dubbele uren.
- Extern fictief archief naar lege SQLite teruggezet. 57 tabellen, vijf records en drie bestanden gecontroleerd. Geen productieherstel uitgevoerd.

Op 14 december is de versiewisseling in Cloudflare getest op ploeg-b-checkpoint-test-20261211 zonder publieke route, cron, geheimen of opslagbindingen. Versie 20 naar 17 op 100% via deployment 6cf45e17-f34e-4e5c-b777-22028ee494cd. Daarna terug naar versie 20 op 100% via d405492e-b031-45af-b9b2-3a8faae0920d. Beide versies hebben dezelfde codehash. Dit controleert het terugzetten van een versie, geen functionele rollback van een gewijzigde applicatie of database.

## Open controles

Verifieer afzonderlijk de fysieke apparaten, biometrie, ontvangst van berichten, visuele rapportages, resterende routes per rol en directe controle na deployment. De volledige gegevensintegriteit van iedere mogelijke bedrijfsinvoer volgt niet uit deze gerichte proeven.

```sql
select
(select count(*) from planner_data where not json_valid(value)) invalid_json,
(select count(*) from pb_shift_locks l left join planner_data d on d.key=l.key where d.key is null) orphan_lock,
(select count(*) from pb_document_versions v left join pb_documents d on d.id=v.document_id where d.id is null) orphan_version,
(select count(*) from pb_document_reads r left join pb_document_versions v on r.version_id=v.id where v.id is null) orphan_read,
(select count(*) from pb_backup_values v left join pb_backups b on b.id=v.id where b.id is null) orphan_backup,
(select count(*) from pb_backups b where not exists(select 1 from pb_backup_values v where v.id=b.id)) empty_backup,
(select count(*) from (select username from user_accounts group by lower(trim(username)) having count(*)>1)) duplicate_username,
(select count(*) from pb_devices d left join user_accounts u on u.id=d.user_id where d.revoked_at is null and (u.id is null or u.active=0)) invalid_device,
(select count(*) from pb_external_overtime where net_minutes<=0 or net_minutes>1440 or break_minutes<0) invalid_overtime,
(select count(*) from (select person_id,work_date,start_time,end_time from pb_external_overtime group by 1,2,3,4 having count(*)>1)) duplicate_overtime,
(select count(*) from pb_right_exceptions x left join user_accounts u on x.user_id=u.id where u.id is null) orphan_exception,
(select count(*) from (select permission from pb_role_rights group by permission having count(distinct role)<>3)) incomplete_role
```

## Eerdere testresultaten

[GitHub Actions 49302214754](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49302214754) op ff19552. 421 geslaagd. Voor supervisor, tweede man en operator zijn lezen, genereren en afdrukken apart toegekend en ingetrokken binnen bestaande sessies. Een verouderde afdrukversie geeft 409. Zonder kijkrecht worden ook genereren en afdrukken geweigerd. De simulatie wijzigt geen live rechten.

[GitHub Actions 49301692792](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49301692792) op ba065bd, opgenomen in staging 8770621. 420 geslaagd, geen fouten of overgeslagen tests. De tests voeren 58 verzoeken zonder sessie en 20 geweigerde operatorhandelingen uit. De bestaande automatische back-upproef draait voortaan bij elke release.

## Herstelproef van 14 december

Het externe [oefenarchief](evidence/2026-12-12-closed-shift-restore.json) en alle drie de bestanden zijn opnieuw uit Cloudflare R2 gelezen. SHA-256 kwam overeen met het eerder vastgelegde controlegetal en met alle bestandscontrolesommen. In een lege SQLite-database zijn 57 tabellen aangemaakt en 5 records teruggezet. Alle rijen zijn daarna opnieuw vergeleken. Eén dienstvergrendeling bleef aanwezig. integrity_check gaf ok en foreign_key_check gaf geen rijen. De drie bestanden zijn in geheugen hersteld. De afzonderlijke D1-oefendatabase bevat eveneens 57 tabellen, één vergrendeling en nul gebruikers. Deze proef gebruikt fictieve gegevens. Een volledige Worker-rollback blijft open.

## Eerdere publicatie

[Systeemtests 733](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49298639074) op fc1e434. Staging a2c9577 draait als ea5300aa-b440-4964-ac94-71f14aa01596. Main cb52098. Cloudflare productie 49637bc8-d3dd-4d6f-8728-c30a114ae907 op 100% sinds 14.39 CET. Build 334db391-ad1c-4933-8625-d2331e9f5406 geslaagd. 413/413 en 2 D1-tests. Productiebindings bevestigd. De commitkolom noemt het controlepunt. CI betekent een geslaagde geautomatiseerde proef met testgegevens. Een streep betekent geen afzonderlijk bewijs.

|Nr|Prioriteit|Onderdeel|Status|Probleem, wijziging, test en open punt|Commit|Staging|Productie|
|---|---|---|---|---|---|---|---|
|1|P0|Alle verschillen tussen staging en main inventariseren.|Getest|5 commits voor, 0 achter bij aanvang. Na integratie alleen wrangler.jsonc|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|2|P0|Openstaande pull requests controleren en afhandelen.|Getest|#92 en #91 samengevoegd|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|3|P0|Alle bestaande functionaliteiten uit beide branches behouden.|In uitvoering|422 regressietests. Volledige functionele dekking open|a2c9577 / cb52098|—|—|
|4|P0|Productie- en testconfiguraties gescheiden houden.|Getest|Live bindings nagezien, aparte D1 en twee R2-buckets per omgeving|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|5|P0|Mergeconflicten structureel oplossen.|Getest|Beide ouders behouden in fc1e434, productieconfiguratie behouden|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|6|P0|Overbodige branches en bestanden veilig opruimen.|In uitvoering|Geen verwijdering zonder aantoonbaar overbodige inhoud|a2c9577 / cb52098|—|—|
|7|P0|Automatische systeemtesten verplicht stellen vóór publicatie.|Getest|release-check.mjs stopt bij fouten vóór deploy|a2c9577 / cb52098|—|—|
|8|P0|Automatische controles na iedere deployment uitvoeren.|In uitvoering|Monitor draait elke vijf minuten. Directe controle per versie open|a2c9577 / cb52098|—|—|
|9|P0|Rollbackprocedure controleren en testen.|Getest|Versie 20 naar 17 en terug op afgeschermde Worker. Functionele rollback met gewijzigde code open.|PR #96|Proefomgeving|—|
|10|P0|Staging en main functioneel gelijk houden.|In uitvoering|Zelfde applicatiecode. Controleer functieverschillen door omgevingsvlaggen|a2c9577 / cb52098|—|—|
|11|P0|D1-databases controleren op integriteit.|Getest|quick_check ok en foreign_key_check leeg. Volledige integrity_check geweigerd door D1|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|12|P0|Alle databasemigraties verifiëren.|In uitvoering|2 migratieproeven geslaagd. Schemahistorie open|a2c9577 / cb52098|—|—|
|13|P0|Ontbrekende of dubbele gegevens detecteren.|In uitvoering|Geen dubbele gebruikersnamen, verweesde uitzonderingen of ongeldige booleans. Zie 27|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|14|P0|Automatische R2-back-ups controleren.|Getest|Automatische kopieën om 03.00 CET. Monitor bevestigt SHA-256 inclusief documenten|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|15|P0|Handmatige back-ups testen.|In uitvoering|D1-export in twee delen voltooid. Handmatige R2-proef open|a2c9577 / cb52098|—|—|
|16|P0|Volledige herstelprocedure praktisch testen.|In uitvoering|Herstelronde met fictieve gegevens via de echte download- en herstel-API|a2c9577 / cb52098|—|—|
|17|P0|Automatische waarschuwingen bij mislukte back-ups testen.|Getest|Twee mislukte kopieën, één waarschuwing, eerdere kopie intact. Ontvangst extern open.|ba065bd|CI|—|
|18|P0|Veilige bewaartermijnen voor back-ups instellen.|In uitvoering|Lokale retentietest beschreven in audit. Bewaarbeleid nog toetsen|a2c9577 / cb52098|—|—|
|19|P0|Back-upgeschiedenis inzichtelijk maken.|In uitvoering|Supervisor GET /backups|a2c9577 / cb52098|—|—|
|20|P0|Herstelpunten beveiligen tegen onbevoegd verwijderen.|In uitvoering|Operator POST beheer geweigerd /backups/create · Operator POST beheer geweigerd /api/restore|a2c9577 / cb52098|—|—|
|21|P0|Productiegegevens beschermen tegen testacties.|Getest|Testentry weigert onjuiste databaseverklaring, host of modus · Werkelijke push- en mailsecrets en backupbindings worden niet doorgegeven|a2c9577 / cb52098|—|—|
|22|P0|Alle functionaliteiten en bijbehorende bevoegdheden inventariseren.|In uitvoering|Nieuwe planningsrechten zijn afzonderlijk geregistreerd · Alleen staging, afgeschermde API, versiecontrole, preview, dagplanning en opgeslagen prognose · Machinebeheer alleen voor eigenaar, versiecontrole en behoud opgeslagen orders|a2c9577 / cb52098|—|—|
|23|P0|Supervisorrechten controleren.|In uitvoering|Supervisor, 2e man en Operator krijgen de afgesproken standaardrechten · All role matrix cells can be switched on and off, existing sessions see the effective rights immediately|a2c9577 / cb52098|—|—|
|24|P0|Rechten van de tweede man controleren.|In uitvoering|Supervisor, 2e man en Operator krijgen de afgesproken standaardrechten · All role matrix cells can be switched on and off, existing sessions see the effective rights immediately|a2c9577 / cb52098|—|—|
|25|P0|Operatorrechten controleren.|In uitvoering|Operators zien uitsluitend eigen extern-overwerkregistraties met de aparte kijkbevoegdheid · Operator POST beheer geweigerd /security/session|a2c9577 / cb52098|—|—|
|26|P0|Beheerdersrechten controleren.|In uitvoering|Effectieve rechten respecteren toekenning, intrekking en hoofdbeheerder · System status requires owner and same-origin POST; health exposes no identity|a2c9577 / cb52098|—|—|
|27|P0|Alle nieuwe functionaliteiten opnemen in de rechtenmatrix.|In uitvoering|Drie ontbrekende stagingregels toegevoegd via INSERT OR IGNORE. Vroegtijdig afsluiten 1/0/0 bevestigd. Oud dienst.afsluiten alleen op productie uitgeschakeld. Nieuwe functies verder vergelijken Prognose bekijken, afdrukken en genereren op productie voor geen van de drie basisrollen aangevinkt. Staging voor supervisor en tweede man. Bestaande keuzes behouden.|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|28|P0|Persoonlijke uitzonderingen testen.|Getest|Effectieve rechten respecteren toekenning, intrekking en hoofdbeheerder · Persoonlijke uitzonderingen blijven werken voor gewone rechten · An unrelated personal grant cannot unmask colleagues or internal notes|a2c9577 / cb52098|—|—|
|29|P0|Tijdelijke bevoegdheden en vervaldatums testen.|Getest|The owner can grant, expire and remove a right without relogin, with exactly one expiry event · Invalid calendar dates never grant an exception|a2c9577 / cb52098|—|—|
|30|P0|Verwijderrechten afzonderlijk instelbaar maken.|Getest|Operator verwijderen vereist het expliciete verwijderrecht · Operatorbeheer is opgesplitst en verwijderen is expliciet instelbaar|a2c9577 / cb52098|—|—|
|31|P0|Server-side autorisatie voor iedere beveiligde API-handeling implementeren en testen.|In uitvoering|Historische diensten, uren en ziekmeldingen hebben aparte servercontroles · Eigen en alle vakanties, catalogi en eigen uren worden serverzijdig gefilterd · Werkzaamheidskleuren: server blokkeert duplicaten, onbevoegden en verouderde versies|a2c9577 / cb52098|—|—|
|32|P0|Voorkomen dat gebruikers via directe API-aanroepen rechten omzeilen.|In uitvoering|Denying shift and vacation access affects existing sessions and keeps own hours separate · Operator POST beheer geweigerd /api/restore · System status requires owner and same-origin POST; health exposes no identity|a2c9577 / cb52098|—|—|
|33|P0|Inloggen met activatiecode en PIN testen.|In uitvoering|Invalid PIN attempts are counted even without a paired device · Meerdere apparaten vereisen ieder een code en blokkeren accountwissel|a2c9577 / cb52098|—|—|
|34|P0|Biometrische beveiliging controleren.|Geblokkeerd|Fysieke telefoon met biometrie nodig|a2c9577 / cb52098|—|—|
|35|P0|Automatische schermvergrendeling testen.|In uitvoering|Testcentrum handhaaft dezelfde sessievervaldatum als de echte app|a2c9577 / cb52098|—|—|
|36|P0|Apparaatbeheer en afmelden op afstand testen.|In uitvoering|Meerdere apparaten vereisen ieder een code en blokkeren accountwissel · Reset trekt alle apparaten en sessies in en vereist nieuwe activatie|a2c9577 / cb52098|—|—|
|37|P0|Beveiligingslogboek verbeteren.|In uitvoering|Rechtenwijzigingen, uitzonderingen en automatische vervaldatum worden geaudit|a2c9577 / cb52098|—|—|
|38|P0|Inactieve accounts automatisch blokkeren.|Getest|Uit dienst zetten blokkeert toegang zonder historische regels te verwijderen|a2c9577 / cb52098|—|—|
|39|P0|Productie- en stagingbereikbaarheid controleren.|In uitvoering|Na uitrol 14.41 CET beide Workers ok volgens monitor. Productie is https://ploeg-b-planning.planningb.workers.dev. Het opgegeven https://planningb.workers.dev gaf ERR_HTTP2_PROTOCOL_ERROR.|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|40|P0|D1- en R2-status controleren.|Getest|D1 en R2 op beide omgevingen ok|a2c9577 / cb52098|Gecontroleerd|Gecontroleerd|
|41|P0|GitHub-deploymentstatus weergeven.|In uitvoering|Monitor meldt GitHub-resultaat. Cloudflare apart gecontroleerd|a2c9577 / cb52098|—|—|
|42|P0|Centraal technisch foutenlogboek controleren.|In uitvoering|61 historische JOB_FAILED op productie. Geen historische meldingen gewist|a2c9577 / cb52098|—|—|
|43|P0|Terugkerende foutmeldingen daadwerkelijk oplossen.|In uitvoering|Nieuwe foutcategorieën gepubliceerd via #91. Oude oorzaken onbekend|a2c9577 / cb52098|—|—|
|44|P0|Automatische foutdetectie verbeteren.|In uitvoering|Monitoring isolates failing dependencies, deduplicates concurrent checks and does not invent delivery · Historische monitorgebeurtenissen tellen niet als actuele fouten; mislukte actuele controles blijven rood|a2c9577 / cb52098|—|—|
|45|P0|Waarschuwingen bij systeemstoringen instellen.|In uitvoering|Externe ontvangst onbewezen|a2c9577 / cb52098|—|—|
|46|P0|Laadtijden meten en optimaliseren.|In uitvoering|HTTP-monitor 160 ms productie en 275 ms test in eerste meting. Volledige laadtijd open|a2c9577 / cb52098|—|—|
|47|P0|Node.js en afhankelijkheden actueel en veilig houden.|Getest|Node 24. Beide audits in run 733 geslaagd|a2c9577 / cb52098|—|—|
|48|P0|Alle systeemtesten betrouwbaar laten functioneren.|Getest|422 geslaagd, 0 overgeslagen en 2 D1-tests|PR #96|—|—|
|49|P0|Onterechte negatieve systeemtestresultaten voorkomen.|In uitvoering|Historische monitorgebeurtenissen tellen niet als actuele fouten; mislukte actuele controles blijven rood|a2c9577 / cb52098|—|—|
|50|P0|Alle API-endpoints testen.|In uitvoering|45 statische API-paden of voorvoegsels aangetroffen in worker.js. 58 sessiecontroles en 20 operatorcontroles geslaagd in ba065bd. Positieve dekking per rol nog onvolledig.|a2c9577 / cb52098|—|—|
|51|P0|Alle gebruikersrollen afzonderlijk testen.|In uitvoering|Supervisor, 2e man en Operator krijgen de afgesproken standaardrechten · All role matrix cells can be switched on and off, existing sessions see the effective rights immediately · System status requires owner and same-origin POST; health exposes no identity|a2c9577 / cb52098|—|—|
|52|P0|Persoonlijke en tijdelijke rechten testen.|Getest|The owner can grant, expire and remove a right without relogin, with exactly one expiry event · Invalid calendar dates never grant an exception|a2c9577 / cb52098|—|—|
|53|P0|Volledige dienstregistratie van begin tot eind testen.|In uitvoering|Worker saves and closes machine instruction within normal attendance · Worker saves and closes separate training status|a2c9577 / cb52098|—|—|
|54|P0|Intelligente planning met normale bezetting testen.|Getest|Twee zelfstandige medewerkers leveren voldoende uren zonder tijdschema|a2c9577 / cb52098|—|—|
|55|P0|Intelligente planning met personeelstekort testen.|Getest|Een onoplosbaar tekort blokkeert geen andere gewenste inzet · Een bevoegde reserve kan flexibele uren verschuiven naar een tekort|a2c9577 / cb52098|—|—|
|56|P0|Intelligente planning met gedeeltelijke aanwezigheid testen.|Getest|Deeltijd met bestaande uren blijft zichtbaar en telt nooit als volledige kracht · Deeltijd zonder kloktijden is mogelijk na bevestigde aanwezigheid|a2c9577 / cb52098|—|—|
|57|P0|Supervisorbeperkingen en gecombineerde werkzaamheden testen.|Getest|57 lokale planningstests geslaagd. Autoclaaf plus 4 uur parallel Leiding, geen Centrifuges, tekort zichtbaar en maximaal 8 uur.|PR #95|Lokale test|—|
|58|P0|Productieberekeningen met bekende praktijkuitkomsten testen.|In uitvoering|Jackering slaat de mengtanks over en heeft een eigen verhouding · Twee routes, volle tank naar boven afgerond en voorraad precies eenmaal gebruikt · BB-meting gebruikt de gemeten groep en het actuele aantal apart · Autoclaafmeting gebruikt de verwerkte fracties en de meetgroep, ook bij minder actieve machines|a2c9577 / cb52098|—|—|
|59|P0|Vakantie, ziekte en overwerk gezamenlijk testen.|In uitvoering|Vakantieplanner maakt en verwijdert samenhangende dienstregels · Extern overwerk is opgenomen in urenrapportage en automatische managementrapporten|a2c9577 / cb52098|—|—|
|60|P0|Dienstafsluiting en heropening testen.|Getest|Server-side afsluiten gebruikt controle en versiecontrole · Heropenen vereist een betekenisvolle reden en Supervisor-recht · Voortijdig afsluiten vereist recht en bevestiging en blokkeert onvolledige of toekomstige diensten|a2c9577 / cb52098|—|—|
|61|P0|Automatische e-mails en pushmeldingen testen.|Geblokkeerd|Test simuleert verzending. Productierapport wacht op afsluiting 5 december. Geen echte ontvangst bevestigd|a2c9577 / cb52098|—|—|
|62|P0|Alle rapportages genereren en visueel controleren.|In uitvoering|Rapportfuncties werken in een afzonderlijke browsercontext met bundlernaamhelper · Afdruk van werkzaamheden per operator vereist ureninzage, ook als enige keuze|a2c9577 / cb52098|—|—|
|63|P0|Mobiele praktijktesten uitvoeren.|Geblokkeerd|Fysieke iPhone en Android nodig|a2c9577 / cb52098|—|—|
|64|P0|Back-up daadwerkelijk terugzetten in een veilige testomgeving.|Getest|R2-archief naar lege SQLite teruggezet, zie herstelproef.|8770621|Geïsoleerd|Geen productiegegevens|
|65|P0|Volledige regressietesten uitvoeren.|In uitvoering|422 tests geslaagd. Praktijkscenario’s open|a2c9577 / cb52098|—|—|
|66|P0|Beveiligingstesten uitvoeren.|In uitvoering|All role matrix cells can be switched on and off, existing sessions see the effective rights immediately · Encrypted MFA secret is bound to the subject and cannot be substituted · System status requires owner and same-origin POST; health exposes no identity|a2c9577 / cb52098|—|—|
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
