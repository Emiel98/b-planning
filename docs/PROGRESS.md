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

## P1.3–4 en P1.8 · Gepubliceerd op staging

[PR #123](https://github.com/emiellotharverhagen-cpu/b-planning/pull/123) · 1285af4fe9f7135360e863c6857f69ac400e08f8. [PR #124](https://github.com/emiellotharverhagen-cpu/b-planning/pull/124) · 7f1f7611378081a0cfdd3699826510c1fb7998a3 · merge 4ae2b90f885fe3b5785166380e291c7baecfcded. Beide wijzigen worker.js en de drie plannertests die bij P1.3 genoemd zijn.

Onder Werkzaamheden beheren of Minimale bezetting kiest de bevoegde gebruiker met planning.intelligente_procesuren voor minimum of bereik. Minimum is de ondergrens per medewerker. Bij bereik geldt ook een bovengrens. De vraag per persoon gebruikt de ondergrens, een productieorder levert de totale vraag. Een kleinere restvraag kan ongedekt blijven. Handmatige standaarduren blijven apart. Bij ontbreken van een geldige positieve standaard geldt een half uur pauze en één uur schoonmaak. Controleer de geldende bedrijfsinstellingen vóór overname.

## P1.5–6 en P2 · Automatisch getest

bc14192d65aa23780edc4a189b3f098c6ea3a264 wijzigt worker.js en dezelfde drie plannertests. Een expliciet geregistreerde leerling of niet-inzetbare medewerker telt ook bij uitgeschakelde kwalificatieplicht niet als zelfstandige capaciteit. Kwalificaties → Per operator → Voorkeursvolgorde geeft één prioriteit en één tijdelijke keuze per zelfstandige kwalificatie. 1 is het hoogst. De bestaande voorkeursster weegt als 3. Liever vermijden is een voorkeur, geen verbod. De vaste keuze keert na de einddatum terug. Controleer verschil tussen rangschikking en de uiteindelijke urenverdeling met de ploeg.

## P1.5–6 en P2 · Gepubliceerd op staging

[PR #125](https://github.com/emiellotharverhagen-cpu/b-planning/pull/125) · merge 4c58f5f133cad5ff99e577949a046767f672441d. Nieuwe bevoegdheden in Rollen & rechten zijn planning.voorkeurbeleid, planning.voorkeur_intrekken en werkzaamheden.kwalificaties_verwijderen. Praktijktest met terugkeer naar vaste voorkeur blijft nodig.

## P3 · Gepubliceerd op staging

[PR #126](https://github.com/emiellotharverhagen-cpu/b-planning/pull/126) · cadab85c5387f3875c39ac60ca4be419189e6f50 · merge 09f2d1fa75f4c35605b4ca368276851ec793dd71. Gewijzigd in production-plan.js, production-ui.js, tests/production-plan.test.mjs en scripts/qa/production-browser.py. Controle op batches per installatie, uitval, doorlooptijd en waarschuwingen. Test via Intelligente personeelsplanning → Productieplanning. Vergelijk met de feitelijke volgorde van een bekende order zonder deze in de testdatabase over te nemen.

## P4 · Automatisch getest

2432bdc878c4603597b4a3120100d761417cef00 · worker.js en tests/overtime-api.test.mjs. Mijn extern overwerk toont een maandfilter en netto-uren. De eigen route vereist een actieve koppeling en extern_overwerk.eigen_bekijken. De nieuwe bevoegdheden voor eigen_toevoegen, eigen_wijzigen en eigen_verwijderen staan standaard uit voor medewerkers. Test twee gelijktijdige gebruikers en controleer het jaaroverzicht.

## P4 · Gepubliceerd op staging

[PR #127](https://github.com/emiellotharverhagen-cpu/b-planning/pull/127) · 402c250 · merge 650bcb43d62654bdbde9ace2063777bb64a7dbf9. Rechtstreekse toegang via [Mijn extern overwerk](https://ploeg-b-planning-test.planningb.workers.dev/?view=extern-overwerk) voor gekoppelde operators. Vergelijk de registratie met het eigen jaaroverzicht en het rapport van de beheerder.

## P2, P4 en P5 · Automatisch getest

a9e33d887c2b9ba9cdd4831e6f0209036e4780aa · staging-worker.js, worker.js, tests/staging-access.test.mjs en tests/staging-integration.test.mjs. De oude herstelfunctie kon de oefenplanning en alle vergrendelingen wissen. Vervangen door aanvullen van ontbrekende gegevens, zonder bestaande mailinstellingen aan te passen. Het testcentrum controleert de actuele sessie via access-status en heeft afzonderlijke bevoegdheden voor scenario’s, simulatie en inzage in de historie. De testhost verwijst niet meer naar productiecertificaten voor Android. Controleer de lege associatielijst op staging. Zie STAGING.md en AGENTS.md.

## P2, P4 en P5 · Gepubliceerd op staging

[PR #128](https://github.com/emiellotharverhagen-cpu/b-planning/pull/128) · a9e33d8 en f8f3e58 · merge c314fb5727c8bb918ce6052dcee018bdd3eff844. Via /test-centre heeft de supervisor met uitsluitend kijkrecht toegang tot de schermformaten. De hoofdbeheerder kan aanvullende rechten geven in Rollen & rechten → Testcentrum voor supervisors. Controleer in een bestaande sessie dat na intrekken ook bijlagen ontoegankelijk worden.

## P2, P4 en P6 · Automatisch getest

51258acd1fd2f69ab1fce50be92aa6a45539c8a0 · worker.js en tests/overtime-api.test.mjs. Mijn jaaroverzicht controleert de eigen bevoegdheden, berekent netto extern overwerk voor het startjaar en blokkeert onduidelijke naamkoppelingen. Volgende proef is dezelfde koppeling vergelijken met het medewerkersoverzicht en directierapport in een afgesloten jaar.

De [handleidingen voor operator, supervisor en hoofdbeheerder](GEBRUIK.md), [planning en rechten](PLANNING.md), [techniek en noodherstel](BEHEER.md) en [acceptatieproeven](ACCEPTATIE.md) horen bij deze versie. Zie ook BEDRIJFSHERSTEL.md, scripts/qa/sync-usage.mjs en tests/acceptance-docs.test.mjs. De praktijktesten en de eindacceptatie zijn open. De laatste publicatie is via de mergecommit en Workers Builds van de bijbehorende PR te controleren.

## P1.9 · Oorzaak bij personeelstekort · Automatisch getest

Branch feature/p1-shortage-causes. Wijzigt worker.js (planner in browser en server) en tests/forecast-server-parity.test.mjs. Bij een tekort toont dagplanning, personeelsprognose en afdruk nu ook waarom: niemand zelfstandig gekwalificeerd, gekwalificeerden afwezig of beperkt beschikbaar, zonder bevestigde aanwezigheid, uitgesloten door functiegrens, al ingezet bij andere werkzaamheden of tijdelijk uitgeschakeld met reden. Het is uitleg en verandert geen toewijzing, uren of rechten. Te vinden onder Intelligente personeelsplanning bij een dag met status Tekort, en in nieuw gegenereerde prognoses. Reeds opgeslagen prognoses tonen de oorzaak pas na opnieuw genereren. Geen nieuwe bevoegdheid nodig.

## P6 · Handleidingen en rechtenoverzicht · Automatisch getest

Branch feature/p6-docs-rights. Nieuw: docs/ROLLEN-EN-RECHTEN.md (gegenereerd met scripts/rights-doc.mjs uit de standaardrechten van een lege D1, 115 rechten), docs/PRODUCTIEPLANNING.md, docs/TECHNISCH.md en tests/rights-doc.test.mjs. README.md heeft een actueel overzicht met verwijzingen; de oude versiesecties blijven als historie. De test faalt als een rechtenwijziging niet in het overzicht is bijgewerkt, en controleert dat gevoelige planningsinstellingen en operators verwijderen standaard alleen bij de hoofdbeheerder liggen.

## P1.10 · Historie van personeelsprognoses · Automatisch getest

Branch feature/p1-forecast-history. Wijzigt worker.js (API en browser), tests/forecast-api.test.mjs en scripts/qa/planning-browser.py. Iedere gegenereerde prognose wordt naast de actuele versie bewaard in de nieuwe D1-tabel pb_forecast_history, met naam, tijdstip, periode, startdatum en lengte. De laatste 20 blijven bewaard; oudere historie wordt bij opslaan verwijderd. De bestaande actuele prognose wordt bij de eerste opvraag als eerste historie-item overgenomen en blijft zelf ongewijzigd. Personeelsprognose → Eerdere prognoses opent een oudere versie alleen ter inzage, met afdrukken; Terug naar actuele prognose keert terug. Rechten zijn ongewijzigd: inzien vereist dezelfde rechten als de prognose bekijken, afdrukken vereist planning.prognose_afdrukken. Bedrijfsherstel zet de historie niet terug; de tabel zit wel in de volledige back-ups.

## P2 en P5 · Routecontrole en logboekindexen · Automatisch getest

Branch feature/p2-route-access-matrix. Nieuw tests/route-access-matrix.test.mjs; worker.js krijgt twee indexen. De test vindt alle letterlijke API-routes in worker.js, document-centre.js en production-plan.js (minimaal 45) en roept ze aan met GET en POST zonder sessie. Alles moet 401 geven, behalve vier vastgelegde uitzonderingen met eigen controle: health, het pushontvangstbewijs met token, en de twee native-pushkoppelingen met token. Negentien beheerroutes worden ook als operator aangeroepen en moeten 403, 404 of 405 geven. Een POST van een ander domein wordt ook met een geldige supervisorsessie geweigerd. Een nieuwe route zonder sessiecontrole laat de test falen.

De indexen pb_change_log_recent en pb_shift_history_recent laten Wijzigingsgeschiedenis en Diensthistorie de nieuwste 501 regels via een index lezen in plaats van het hele logboek te sorteren. Dat beperkt gelezen D1-rijen naarmate de logboeken groeien. Ze worden bij de eerste aanvraag van een nieuwe Worker-instantie aangemaakt; bestaande gegevens veranderen niet. Bij de productie-integratie verschilt het schema met deze twee indexen.

Bevinding zonder wijziging: de bootstrap leest alle rijen van planner_data, inclusief alle diensten. De synchronisatierevisie van #122 beperkt herhaalde volledige aanvragen; meer besparing vraagt een gefaseerde bootstrap. Opgenomen in KNOWN-ISSUES.

## P5 · D1-leesverbruik van de cron · Automatisch getest

Branch fix/p5-cron-d1-reads. Wijzigt worker.js, system-status.js, tests/backup-monitoring.test.mjs, tests/system-status.test.mjs; nieuw tests/cron-d1-usage.test.mjs en scripts/qa/cron-usage.mjs.

**Oorzaak gevonden.** De cron van elke vijf minuten (288 keer per dag) las bij iedere run de volledige planner_data twee keer (diensttaken en e-mailrapportages, via getBootstrap), pb_shift_locks drie keer, en de systeemmonitor scande planner_data (json_valid), alle pb_backup_values (losse back-upregels) en las het volledige nieuwste archief uit D1 en R2. Lokale meting met 300 fictieve diensten: ongeveer 1.870 gelezen rijen per run, ruim 500.000 per dag, groeiend met iedere dienst en ieder herstelpunt. De pb_backup_values-scan en PRAGMA quick_check zijn daarin nog niet volledig meegeteld. Dit past bij de gemeten 500.000–790.000 rijen per dag op staging.

**Wijziging.**
- Diensttaakherinneringen lezen alleen settings, people, checklists, vacations en de diensten van vandaag en gisteren (pbPartialState).
- E-mailrapportages bepalen met alleen de diensttijden welke rapporten aan de beurt zijn. De volledige planning wordt alleen gelezen als een rapport moet worden gecontroleerd of verzonden. Een geblokkeerd rapport wordt opnieuw gecontroleerd zodra planning of dienstvergrendeling wijzigt (bestaande synchronisatierevisie), en anders hooguit elk uur. Nieuwe tabel pb_report_revalidation.
- Systeemstatus: database-integriteit en R2-verificatie elke zes uur, bij een afwijking elk uur, en direct via Controles uitvoeren. De overige controles blijven elke vijf minuten. Een controle geldt als verouderd 15 minuten na zijn eigen interval.

**Resultaat lokaal (300 diensten):** stabiele run van ongeveer 1.870 naar ongeveer 47 gelezen rijen. Met geblokkeerde rapporten zonder wijziging ongeveer 74. Na een wijziging eenmalig een volledige controle.

**Gedrag dat verandert:** een beschadigd of ontbrekend R2-archief wordt nu binnen zes uur gemeld in plaats van binnen vijf minuten, of direct met Controles uitvoeren. Twee bestaande R2-tests roepen daarom de handmatige controle aan. Beveiligingscontroles en sessierechten zijn niet gewijzigd.

## P1.6 · Vaste voorkeur "Liever niet" · Automatisch getest

Branch feature/p1-avoid-preference. Wijzigt worker.js (browser, server en validatie), tests/forecast-server-parity, tests/planning-policy-api en scripts/qa/planning-browser.py. Tot nu toe kon "liever vermijden" alleen tijdelijk. Kwalificaties → Per operator → Voorkeursvolgorde biedt nu ook een vaste keuze **Liever niet**. De planner zet die medewerker alleen op die werkzaamheid als de bezetting het vereist. Als meerdere medewerkers liever niet op dezelfde werkzaamheid staan, krijgt degene die er de afgelopen 30 dagen het minst op stond hem. Dat voorkomt dat steeds dezelfde persoon het ongewenste werk krijgt. De uitleg bij de toewijzing vermeldt "liever niet · ingezet omdat de bezetting dit vereist". Instellen vereist planning.voorkeurbeleid, verwijderen planning.voorkeur_intrekken, zoals bij de andere voorkeuren. Alleen bij zelfstandige kwalificaties. Een vaste werkzaamheid (rol van de medewerker) gaat nog altijd voor.
## P5 · Rolrechten per verzoek · Automatisch getest

Branch fix/p5-rights-read-cache. Wijzigt worker.js en tests/sync-revision.test.mjs; nieuw tests/rights-cache.test.mjs en scripts/qa/poll-usage.mjs.

**Oorzaak.** Ieder aangemeld verzoek las alle ingeschakelde rechten van de rol uit pb_role_rights, ongeveer 93 rijen. Een geopend scherm doet elke 15 seconden drie zulke verzoeken (synchronisatie, mobiele navigatie, controle op tijdelijke toegang), ook zonder activiteit. Dat is ongeveer 72.000 gelezen rijen per uur per open scherm.

**Wijziging.** De rolrechten worden per Worker-instantie bewaard achter een revisie in de nieuwe tabel pb_rights_revision. Triggers op pb_role_rights wijzigen die revisie bij iedere echte wijziging (toevoegen, verwijderen, aan of uit). Elk verzoek leest de revisie (één rij) en alleen bij een wijziging opnieuw de rechten. Een gewijzigd rolrecht geldt dus nog steeds direct bij het volgende verzoek van iedere actieve sessie, op iedere instantie. Persoonlijke uitzonderingen, tijdelijke functies en vervaldatums worden zoals voorheen per verzoek gelezen. Als de revisie niet leesbaar is, worden de rechten direct gelezen zoals voorheen.

**Resultaat lokaal:** een synchronisatie- of statusverzoek van ongeveer 99 naar 7 gelezen rijen.

## P6 · Handleidingen per rol · Automatisch getest

Branch feature/p6-role-manuals. Nieuw: docs/HANDLEIDING-OPERATOR.md, docs/HANDLEIDING-SUPERVISOR.md (supervisor en 2e man), docs/HANDLEIDING-HOOFDBEHEERDER.md, scripts/role-menus.mjs en tests/role-manuals.test.mjs. Het menu dat iedere rol standaard ziet, wordt gegenereerd uit de echte navigatiecode en de standaardrechten. Een test faalt als het menu verandert zonder dat de handleiding is bijgewerkt. README en GEBRUIK.md verwijzen naar de handleidingen. Geen wijziging aan applicatiecode.

## P3 · Handmatige correctie binnen grenzen · Automatisch getest

Branch feature/p3-manual-correction. Wijzigt production-plan.js, production-ui.js, worker.js (nieuw recht), tests/production-plan.test.mjs, scripts/qa/production-browser.py en docs/ROLLEN-EN-RECHTEN.md.

- De hoofdbeheerder stelt in **Machines beheren → Handmatige correctie van personeelsuren** een maximale afwijking in (0–50%, standaard 0 = uit).
- Wie mag corrigeren, regelt het nieuwe recht **planning.productie_correctie** ("Productieberekening handmatig corrigeren binnen de ingestelde grens"). Het staat standaard bij geen enkele rol.
- In de productieplanning verschijnt na Berekenen **Handmatig corrigeren**: per processtap de uren, alleen binnen de grens, met verplichte reden. De server controleert grens, recht en reden opnieuw.
- De gecorrigeerde uren gaan naar de personeelsplanning en prognose. De berekende waarde, de reden, de naam en het tijdstip blijven bewaard en zijn zichtbaar bij de opgeslagen dag ("Handmatig gecorrigeerd door …", "berekend … u").
- Toepassen zonder correctie werkt ongewijzigd. Machinebeheer en productprofielen behouden de ingestelde grens.
- Alleen staging (productieplanning bestaat niet op productie).
## P5 · Synchronisatie bij een inactief scherm · Automatisch getest

Branch fix/p5-idle-sync-backoff. Wijzigt worker.js (browsercode); nieuw tests/sync-idle.test.mjs. Een geopend scherm zonder invoer gedurende vijf minuten controleert nog één keer per minuut op wijzigingen in plaats van elke 15 seconden. Iedere controle blijft sessie en actuele rechten controleren. Bij invoer geldt direct weer de normale frequentie; een geopend menu controleert altijd. Verborgen tabbladen synchroniseerden al niet. Doel: na iedere wijziging laden passieve schermen de volledige planning hooguit één keer per minuut, in plaats van tot vier keer.

## P5 · Deltasynchronisatie · Automatisch getest

Branch feature/p5-delta-sync. Wijzigt worker.js (server en browser), backup-archive.js; nieuw tests/delta-sync.test.mjs, scripts/qa/delta-usage.mjs, scripts/qa/delta-browser.py (node tests/qa-browser.mjs --delta).

- Iedere schrijfactie op planner_data legt via triggers de gewijzigde sleutel vast in pb_sync_log. Wijzigingen in accounts, tijdelijke functies, dienstvergrendelingen, menuvolgorde en extern overwerk leggen '*' vast (volledige verversing), diensttaken 'duty' (aantallen open taken).
- Een volledige bootstrap geeft naast syncToken ook syncSeq en syncBase (hash van sessie, account, rol, rechten, tijdelijke functie en dag). Bij de volgende controle stuurt de browser die mee. Klopt de basis en is het logboek compleet, dan antwoordt de server met alleen de gewijzigde sleutels.
- De delta wordt berekend door dezelfde functie als de volledige bootstrap (pbClientBootstrap), op een toestand met alleen de gewijzigde sleutels plus medewerkers en diensttijden. Rechtenfiltering, verborgen verlofredenen, beperkte dienstinzage en de persoonlijke weergave van operators zijn daardoor gelijk.
- Volledige verversing bij: andere sessie, rol, rechten of dag; wijziging van medewerkers of diensttijden; '*'; onbekende sleutel; meer dan 150 wijzigingen; of als het logboek is ingekort. De dagelijkse taak bewaart de laatste 5000 regels. Het logboek wordt niet in back-ups opgenomen.
- Rechten- en sessiecontrole blijven bij ieder verzoek volledig; het bestaande "unchanged"-antwoord blijft.

**Meting (lokaal, 300 fictieve diensten, na één gewijzigde dienst):** supervisor 324 → 22 gelezen rijen en 114.646 → 2.770 bytes; operator 324 → 22 rijen en 178.464 → 908 bytes. Herhalen: node scripts/qa/delta-usage.mjs.

## P3 · Configureerbaar procesbeheer · Automatisch getest

Branch feature/p3-process-management. Nieuw: process-plan.js, process-ui.js, docs/PROCESBEHEER.md, tests/process-plan.test.mjs, tests/process-api.test.mjs, scripts/qa/process-browser.py. Wijzigt worker.js (route /api/process, 14 rechten, menu-item Procesbeheer, knop Procesplanning voor deze dag, koppeling met personeelsplanning en prognose, rechtengroep), tests/qa-browser.mjs, scripts/role-menus.mjs en de gegenereerde handleidingen en rechtenoverzicht.

Processtappen (batch, continu, handwerk) met eenheden, invoer en uitvoer per batch of per uur, verlies, voorbereiding, reiniging en personeelsuren; installaties per stap met afwijkende batchgegevens, in/uit gebruik en storingen met reden en einddatum; routes met volgorde, optionele en gelijktijdige stappen; producten met routes; eenheden en omzettingen (ook omgekeerd en via één tussenstap); dagorders met voorraad per stap, terugrekening, batches, machine-uren, knelpunt, doorlooptijd en personeelsuren per werkzaamheid; toepassen op de personeelsplanning; startproces met uitsluitend de door de ploeg opgegeven waarden. Ontbrekende gegevens worden per stap genoemd en blokkeren toepassen. Jackering is in het startproces gesplitst in twee stappen (na mengtanks en direct) omdat de invoer verschilt; beide gebruiken de werkzaamheid Jackering.

Gevonden en opgelost tijdens de browserproef: een stap waarvan de werkzaamheid niet in Werkzaamheden beheren stond, verloor die bij bewerken. Het keuzeveld toont nu de bestaande waarde met de melding "ontbreekt in Werkzaamheden beheren".
## P1.7 · Gedeeltelijke beschikbaarheid · Automatisch getest

Branch feature/p1-partial-availability. Wijzigt worker.js (planner in browser en server, identiek) en tests/forecast-server-parity.test.mjs.

Getoetst: verlof via de vakantieplanner, ziekte met uren, te laat met gemiste uren, alleen beschikbare uren en een beschikbaarheidstijdvak leveren precies de resterende uren als voorlopige inzet (ter bevestiging). Toegevoegd: (1) resterende deeltijduren gaan na de eigen werkzaamheid naar het volgende onvervulde proces in volgorde van prioriteit, in plaats van op een al gedekte werkzaamheid te blijven staan; vaste, volledige, vastgezette en begeleide inzet blijven ongemoeid; (2) een afwezigheid of te laat zonder aantal uren wordt nu als waarschuwing genoemd in plaats van de medewerker stil weg te laten. Voorstellen bevatten nergens begin- of eindtijden.

## Eindcontrole 16 december 2026

Alle oorspronkelijke opdrachtpunten opnieuw nagelopen; resultaat per punt in [EINDOVERZICHT.md](EINDOVERZICHT.md). Fysieke en praktijkproeven staan apart in [PRAKTIJKTESTEN.md](PRAKTIJKTESTEN.md). Eerstvolgende stap: praktijktesten T1–T3 en R1 door de ploeg, daarna toestemming voor een aparte productie-integratie.
