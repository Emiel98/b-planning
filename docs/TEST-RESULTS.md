# Testresultaten en reproduceerbare acceptatie

## P1.2 · 69dc712

Na een onderbroken eerste run tijdens bewerking slaagden op de vaste versie 446/446 Node-tests en 2/2 Python D1-tests. GitHub Actions 49686288439 en 49686501948 geslaagd. Lokaal met synthetische gegevens op 390 en 1440 px in Chromium de matrix en grenzen opgeslagen, herladen en gecontroleerd. De 30-daagse prognose telde 12 vrije dagen. Ook vervanging, leerling, deeltijd en heropenen getest. Geen ingelogde liveproef.

### Praktijktest vereist

1. Open als hoofdbeheerder Werkzaamheden beheren → Bewerken. Geef de operator een maximum van twee uur en kies twee toegestane combinaties. Heropen het venster. De keuzes moeten blijven staan. Controleer de aparte rechten planning.functiebeperkingen en planning.combineerbaarheid met een account dat al is aangemeld.
2. Kies Alleen bij tekort voor een gekwalificeerde reserve. Stel in een fictieve dienst drie gewenste procesuren per persoon in met één minimaal benodigde medewerker. Bij voldoende gewone bezetting geen reserve. Zonder gewone bezetting maximaal de open vraag. Zonder zelfstandige kwalificatie geen zelfstandige reserve.
3. Controleer de dagplanning en een nieuwe zevendaagse prognose. Extra verantwoordelijkheden staan apart. Tel procesuren, leiding, pauze en schoonmaak één keer. Een neventaak lost geen tekort aan zelfstandige capaciteit op. Controleer de tweede man bij volledig verlof, de waarschuwing bij gedeeltelijk verlof en de oorspronkelijke functie de volgende dienst.
4. Neem geen testvoorstel over in een afgesloten dienst. Controleer of een gelijktijdige wijziging wordt geweigerd. Gebruik alleen fictieve registraties.

## P5 · Meting vóór publicatie

Cloudflare D1 Analytics voor uitsluitend ploeg-b-planning-test, 10 t/m 15 december 2026 UTC. Gelezen rijen per dag respectievelijk 504573, 575064, 710565, 716600, 790232 en 774766. Op 15 december 26451 leesquery's en 3607 geschreven rijen. Deze meting bewijst geen oorzaak van een eerdere accountbrede overschrijding.

De oude leegtecontrole las 31 rijen, SELECT 1 met LIMIT 1 las er één. De client controleert iedere 15 seconden wanneer synchronisatie veilig is. Bij continu gebruik maximaal 240 periodieke verzoeken per uur per tabblad, plus gebeurtenissen. Test lokaal met twee sessies. Controleer een ongewijzigde respons, wijzig daarna een instelling in de andere sessie en controleer de volledige respons. Intrekken van rechten moet onmiddellijk doorwerken op de API. Geen testwaarden invoeren in productie.

3c4150e · Beide nieuwe API-tests, 105 gerichte tests en twee Python D1-tests geslaagd. Chromium 156 controleerde 41 schermen per breedte op 390 en 1440 px, zonder gemelde browserfouten. Lokale Miniflare-proef bij een insert met één schrijvende trigger gaf meta.changes 2. De versiecontroles gebruiken daarom de direct geretourneerde sleutels.

#122 · 448/448 Node-tests en 2/2 Python D1-tests geslaagd. GitHub Actions 49687512655 en 49687741910 geslaagd.

## P1.3 · 15990d0

87 gerichte tests geslaagd, inclusief gelijkheid van dagplanning en serverprognose, verval na einddatum, dienstfilter, uitgesloten en bestaande inzet, ordervraag en afzonderlijke rechten. Twee Python D1-tests geslaagd.

### Praktijktest vereist

Ga naar Minimale bezetting en open een proces. Kies maximum twee en vink de gewenste bezetting als grens aan. Controleer of bij één gewenst hoogstens één persoon wordt voorgesteld. Kies een tijdelijke afwijking voor één ochtend en vul een reden in. Vergelijk met de dag erna. Bij uitschakeling mag geen automatische toewijzing volgen. Vergelijk de open orderuren. Bestaande registraties blijven intact. Gebruik planning.bezettingsbeleid voor wijzigen en planning.bezetting_intrekken voor vervroegd intrekken. Beide zijn standaard alleen voor de hoofdbeheerder.

#123 · 451 Node-tests en twee D1-tests geslaagd. Actions 49688247517 en 49688431110. Aanmaken, teruglezen en intrekken in Chromium op 390 en 1440 px geslaagd.

#124 · 454 Node-tests en twee D1-tests geslaagd. Actions 49688755797 en 49689042362. Vijf tests gingen uit van de vroegere standaard schoonmaak van een half uur. Bij acht uur zonder ingestelde standaard resteert nu 6,5 uur na pauze en schoonmaak. De berekeningen zijn hierop aangepast en een aparte test bevestigt zeven procesuren bij expliciet een half uur schoonmaak. Op beide schermbreedtes een bereik van 2,5 tot 4 uur opgeslagen en via de andere editor in een minimum veranderd.

bc14192 · 458 Node-tests en twee D1-tests geslaagd. De knop Voorkeursvolgorde staat op Per operator. Na correctie van de browsernavigatie zijn vaste en tijdelijke voorkeuren opgeslagen en heropend op 390 en 1440 px. De 200 fictieve scenario’s van scripts/qa/forecast-coverage.cjs omvatten 1717 procestoewijzingen waarvan 54 begeleid. Dezelfde actieve supervisorsessie kon zonder toekenning geen rang instellen, verwijderen of kwalificaties wissen. De drie toekenningen zijn afzonderlijk getest.

#125 · Actions 49689830175 en 49690024815 geslaagd.

#126 · 461 Node-tests, waaronder 16 productietests, en twee D1-tests geslaagd. Actions 49690393494 en 49690647317 geslaagd. Chromium op 390 en 1440 px. De test selecteert een werkdag en een vrije dag expliciet zodat de kalenderdatum van de testrun de uitkomst niet bepaalt. Controle op ondeelbare batches, beschikbare installaties en minimale doorlooptijd.

P4 eigen overwerk · 463 Node-tests en 2 Python-tests geslaagd. Persoonsfilter, verval, ontbrekende koppeling, dubbele invoer, herkomst en versieconflict getest. Lokaal Chromium met een gekoppelde fictieve operator op 390 en 1440 px. Directe URL keerde aanvankelijk terug naar Mijn planning. Na herstel op beide breedtes de registratie 22.00–06.00 toegevoegd, van 30 naar 60 minuten pauze gewijzigd en weer verwijderd. Totaal achtereenvolgens 7,5 uur, 7 uur en 0 uur.

#127 · Actions 49691510692 en 49691712971 geslaagd.

## P6 · Geïsoleerde herstelproef en opslagcontrole

16 december 2026 UTC. D1 op staging gaf bij quick_check ok en bij foreign_key_check geen afwijkingen. De catalogus bevatte 14 herstelpunten, vier alleen lokaal en tien extern gemarkeerd. Voor alle tien is de datum en ID gekoppeld aan een niet-leeg object in ploeg-b-backups-test. Laatste automatische externe kopie op 15 december 02.00.42 UTC, 1.531.072 bytes. De vergelijking controleert alleen metadata. De inhoud van deze live archieven is niet gedownload of teruggezet.

Lokaal op 650bcb4 met fictieve gegevens. node tests/qa-cron.mjs maakte twee geldige kopieën met een document, simuleerde tweemaal hetzelfde ontbrekende document en registreerde één waarschuwing. De laatste geldige externe kopie bleef verifieerbaar. 17 lokale kopieën na de fout, 14 na de geslaagde herhaling. node tests/qa-browser.mjs --recovery doorliep het herstel in Chromium op 390 en 1440 px. Simulatie bewijst geen aflevering bij echte ontvangers.

P2, P4 en P5 · 466 Node-tests en twee D1-tests geslaagd. De gesloten dienst is met zijn vergrendeling, gegevensversies en mailinstellingen vergeleken vóór en na aanvullen in lokale Miniflare. Nieuwe tests voor weigeringen, verstrijken van bevoegdheden, het simulatieboek en de Android-associatie. Na indeling van de nieuwe groep slaagt ook de ingebouwde controle van de rechtenmatrix.

#128 · Actions 49692470965 en 49692677335 geslaagd. Aanvullend op de code van de PR zijn lokaal vier browserproeven met fictieve gegevens geslaagd.

| Proef | Uitkomst |
|---|---|
| --planning | Op 390 en 1440 px een periode van 30 dagen met 12 vrije dagen, vervanging, opleiding, gedeeltelijke beschikbaarheid en heropening |
| --forecast-pdf | Genereren en afdrukken 200. Staand 4 pagina’s en liggend 5. Geen browserfouten |
| --reports-pdf | 20 rapportkeuzes in beide standen, waaronder cyclus, management, medewerkeruren en anoniem. Geen browserfouten |
| --print-access | Op 390 en 1440 px afdrukken geblokkeerd bij gesimuleerde weigering en precies één afdruk na toestemming van de lokale server |

### P5 en P6 · Herhaalbare lokale meting

Voer node scripts/qa/sync-usage.mjs uit. Eén fictieve supervisor, vier medewerkers, 150 dienstregistraties, één opwarmverzoek en drie gelijke paren. Een volledige opvraag gaf 61.424 bytes en 265 teruggeleverde records via 22 first/all-aanroepen. Dezelfde ongewijzigde situatie met X-PB-Sync gaf 18 bytes en 100 records via 12 aanroepen. De controle van de sessie en rechten blijft actief. Dit meet teruggestuurde records en onbewerkte JSON in de lokale test. Cloudflare telt gelezen rijen anders. Een uitspraak over de accountlimiet vereist een vergelijkbare periode na publicatie.

P6 · 470 Node-tests en twee Python-tests geslaagd. Aanvullende contracttests controleren de rechten in de planningshandleiding en de verwijzingen van de vier handleidingen. De jaarproef controleert 31 december, een andere operator, intrekking van beide kijkrechten en dubbele namen. Lokale Chromium-proef op 390 en 1440 px met fictief operatoraccount. De 7,5 uur waren ook zichtbaar in Mijn jaaroverzicht. Daarna gewijzigd en verwijderd in de lokale database.

## P1.9 · Oorzaak bij tekort

473 Node-tests en twee D1-tests geslaagd (Node 22 lokaal; CI gebruikt Node 24). Twee nieuwe pariteitstests: oorzaak bij afwezigheid, bij ontbrekende kwalificatie en bij een tekort zonder vrije gekwalificeerden, en aanwezigheid van het veld in alle tekorten. Server en browser geven dezelfde uitkomst. Geen browserproef op 390 en 1440 px uitgevoerd voor deze wijziging.

### Praktijktest vereist

1. Zet in een fictieve dienst alle zelfstandig gekwalificeerde operators voor een werkzaamheid op ziek. Het tekort moet vermelden hoeveel gekwalificeerden afwezig zijn.
2. Verwijder voor een werkzaamheid alle zelfstandige kwalificaties. Verwacht: niemand is zelfstandig gekwalificeerd.
3. Genereer een nieuwe prognose en controleer dat de oorzaak ook in de afdruk staat.

## P6 · Rechtenoverzicht

475 Node-tests geslaagd. Nieuwe tests: het overzicht is gelijk aan de gegenereerde matrix, elk recht heeft een omschrijving, en planning.leidinggevende_instellingen, planning.combineerbaarheid, planning.functiebeperkingen, planning.bezettingsbeleid en operators.verwijderen staan standaard bij geen enkele rol. Documentatie bevat geen praktijktest.

## P1.10 · Prognosehistorie

477 Node-tests geslaagd. Nieuwe API-tests: twee versies bewaard en in volgorde, oudere versie heropenen, afdrukken van een oudere versie, 404 bij onbekend en 400 bij ongeldig ID, operator geweigerd (403), maximaal 20 na 23 keer genereren, en overname van een bestaande prognose van vóór deze functie. Lokaal Chromium (node tests/qa-browser.mjs --planning) op 1440 px: nieuwe prognose genereren, eerdere 30-daagse versie openen, alleen-lezenmelding, geen genereerknop, geen horizontaal scrollen en terug naar de actuele versie. Bestaande planningproef op 390 en 1440 px blijft slagen.

### Praktijktest vereist

1. Genereer als supervisor twee prognoses met een verschillende periode.
2. Open Personeelsprognose → Eerdere prognoses en kies de oudste. Verwacht: melding "Eerdere prognose, alleen inzien" en de oude periode.
3. Kies PDF / afdrukken. De afdruk toont de oudere versie.
4. Kies Terug naar actuele prognose.

## P2 en P5 · Routecontrole

480 Node-tests en twee D1-tests geslaagd. Vijf nieuwe tests: routes gevonden, anonieme weigering op alle routes, operatorweigering op 19 beheerroutes, weigering van POST van een ander domein en indexgebruik voor beide logboeken via EXPLAIN QUERY PLAN. Een lokale meting van alle query's bij typische schermen vond verder alleen volledige scans op kleine tabellen (herstelpunten, rapporttaken, waarschuwingen) en op planner_data bij de bootstrap.

## P5 · Cron en D1

485 Node-tests en twee D1-tests geslaagd. Drie nieuwe tests: geen volledige planning-, vergrendeling-, integriteit- of archiefscan in een herhaalde run; geblokkeerde rapporten pas opnieuw gecontroleerd na een wijziging; integriteit volgens interval en direct bij handmatige controle; diensttaakherinnering met nagebootste tijd (10 november 2026, ochtenddienst) nog steeds precies één keer per account. Lokale herstelproef in Chromium op 390 en 1440 px geslaagd. Meting: node scripts/qa/cron-usage.mjs.

### Praktijktest vereist

Vergelijk in Cloudflare → D1 → Metrics de gelezen rijen per dag van ploeg-b-planning-test vóór en na deze publicatie (minimaal twee volle dagen). Open Systeemstatus: Database-integriteit en R2 tonen hun laatste controle, maximaal zes uur oud, zonder "Verouderde meting". Controles uitvoeren ververst ze direct.

## P1.6 · Liever niet

Nieuwe pariteitstest: een collega gaat voor; bij twee keer "liever niet" beslist de recente inzet, in beide richtingen; uitleg aanwezig. API-test: rang 0 toegestaan met planning.voorkeurbeleid, geweigerd zonder dat recht, bij -1 en bij een niet-zelfstandige kwalificatie. Chromium op 1440 px: Liever niet opslaan en heropenen.

### Praktijktest vereist

Zet voor twee gekwalificeerde operators dezelfde werkzaamheid op Liever niet. Genereer de planning voor een paar opeenvolgende diensten en neem ze over. De werkzaamheid moet afwisselend bij beiden terechtkomen als er niemand anders beschikbaar is.
## P5 · Rolrechten

487 Node-tests en twee D1-tests geslaagd. Nieuwe tests: tweede verzoek leest pb_role_rights niet opnieuw; toekennen, intrekken en verwijderen van een rolrecht werken direct in dezelfde actieve sessie; een update zonder echte wijziging laat de revisie ongemoeid. De bestaande synchronisatietest controleert nu de rechten via revisie of directe lezing.

## P3 · Handmatige correctie

488 Node-tests en twee D1-tests geslaagd. Nieuwe API-test: correctie geweigerd zonder grens, grens alleen door hoofdbeheerder (supervisor 403, 51% 400), boven de marge 400, zonder reden 400, onbekende processtap 400; geldige correctie bewaart berekende waarde en reden en gaat naar de bootstrap; supervisor zonder recht 403 maar gewoon toepassen 200; grens blijft bij machinebeheer; 0 schakelt uit. Chromium op 1440 px: grens instellen, correctie zonder reden geweigerd, met reden opgeslagen en zichtbaar na heropenen; op 390 px zonder grens geen correctieveld.

### Praktijktest vereist

Zet als hoofdbeheerder een grens van bijvoorbeeld 10%. Geef één supervisor het recht planning.productie_correctie. Bereken een bekende order, corrigeer één processtap binnen de grens met een reden en controleer de dagplanning en een nieuwe prognose.
## P5 · Synchronisatie inactief scherm

491 Node-tests geslaagd. Twee nieuwe tests voor de wachttijd (pas geladen, inactief, na een minuut, menu open, na invoer) en de plaats van de controle vóór het verzoek. 82 schermen en de synchronisatieproef tussen twee browsercontexten in Chromium geslaagd.

### Praktijktest vereist

Open de planning op twee toestellen. Laat het tweede vijf minuten ongemoeid en wijzig dan iets op het eerste. Binnen ongeveer een minuut moet het tweede toestel de wijziging tonen; na een tik op het scherm binnen 15 seconden.

## P5 · Deltasynchronisatie

497 Node-tests geslaagd. Gelijkheidstest voor hoofdbeheerder, supervisor, 2e man en operator: na iedere soort wijziging (dienst wijzigen, toevoegen, verwijderen; kwalificaties; verlof; werkzaamheden en minimale bezetting; checklist; nieuwe diensttaak) is de samengevoegde delta, met de mergecode van de browser zelf, exact gelijk aan een nieuwe volledige bootstrap, inclusief versies. Terugval naar volledig bij medewerkers, diensttijden, vergrendeling, accountwijziging, onbekende sleutel, vreemde basis, basis van een andere sessie en ingekort logboek. Een operator krijgt via de delta geen dienstnotities en alleen de eigen rij in het persoonlijke overzicht. Chromium op 1440 en 390 px: wijziging in sessie A komt als delta (circa 3,4 kB) bij sessie B aan, staat en versie bijgewerkt.

### Praktijktest vereist

Open de planning op twee toestellen en wijzig een dienst op het ene. Het andere toont de wijziging binnen 15 seconden (bij inactiviteit binnen een minuut). Vergelijk daarna in Cloudflare D1 Metrics het leesverbruik per dag.

## P3 · Procesbeheer

507 Node-tests geslaagd. Rekenkern (fictieve waarden): terugrekening door vier stappen met batches op twee autoclaaftypen, continue centrifuges, mengtanks en handwerk; omzettingen; gelijktijdige stap verkort de doorlooptijd van 10 naar 8 uur; optionele stap overslaan; voorraad en verlies; ontbrekende waarde, ontbrekende omzetting, geen beschikbare installatie, storing die is afgelopen, onbekende werkzaamheid, batches buiten de dienst; startproces bevat alleen opgegeven waarden. API: alleen waar ingeschakeld (404), 401/403, herkomstcontrole, aparte rechten voor beheren en verwijderen, storing door 2e man, opheffen van een storing alleen met dat recht, verwijderen geblokkeerd bij gebruik, versieconflict, startproces alleen in een leeg procesbeheer, berekenen door 2e man maar toepassen alleen door supervisor, voorbeeld moet overeenkomen, toegepaste uren in de bootstrap, onvolledige gegevens blokkeren toepassen, afgesloten dienst en vrije dag geweigerd. Rechtencatalogus en matrixgroep gecontroleerd.

Chromium (node tests/qa-browser.mjs --process), 1440 px: menu-item aanwezig, startproces laden, ontbrekende gegevens zichtbaar, stap bewerken, storing melden en opheffen, eenheid en omzetting toevoegen, route met optionele en gelijktijdige stap aanmaken, product toevoegen, alles volledig, dagorder berekenen met knelpunt, toepassen en zichtbaar in de intelligente planning. 390 px: alle tabbladen zonder horizontaal scrollen, toegepaste dag zichtbaar. 82 schermcontroles opnieuw geslaagd.

### Praktijktest vereist

Laad het startproces op staging en vul de ontbrekende waarden met jullie werkelijke gegevens (autoclaaf invoer/uitvoer en batchduur per installatie, vloeibare invoer per bigbag, batchduur mengtank, jackering, personeelsuren per stap). Bereken een bekende order en vergelijk batches, machine-uren en personeelsuren met de praktijk.
## P1.7 · Gedeeltelijke beschikbaarheid

Drie nieuwe pariteitstests (browser en server gelijk): vijf soorten gedeeltelijke beschikbaarheid met exact de resterende uren; te laat 2 uur geeft 3 uur Centrifuges en 1,5 uur Mengtanks waardoor niets meer ontbreekt; afwezigheid zonder uren gemeld; geen kloktijden in voorstellen. Planningproef in Chromium op 390 en 1440 px geslaagd.

### Praktijktest vereist

Registreer in een fictieve dienst bij één operator "Te laat" met 2 uur en genereer de planning. De resterende uren moeten na de eigen werkzaamheid naar een ander onvervuld proces gaan. Zet daarna "Te laat" zonder uren: de planning noemt de medewerker met de vraag de uren in te vullen.
