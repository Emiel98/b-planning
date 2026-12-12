# Bedrijfsgegevens en documenten terugzetten

Gebruik dit bij een werkelijk incident. De hoofdbeheerder voert het herstel uit. Test met fictieve gegevens in een eigen database en eigen buckets. Voer geen proefherstel uit op de productieomgeving.

## Bepaal eerst wat terug moet

Het bedrijfsherstel vervangt de planning, diensten, vergrendelingen, concepten, extern overwerk, diensttaken en hun instellingen, opgeslagen prognose indien aanwezig, documentgegevens, documentversies en leesbevestigingen. Wijzigingen na het gekozen tijdstip in deze onderdelen verdwijnen uit de actieve weergave.

Accounts, huidige apparaten en sessies, aanmeldgegevens, rechten, verzendhistorie en wijzigingslog blijven behouden. Een medewerker die na het gekozen tijdstip is toegevoegd kan daardoor na herstel ontbreken in de planning. Controleer de koppelingen. Reeds verzonden meldingen of e-mails kunnen niet worden teruggehaald.

Bij verlies van de hele D1-database of de back-upcatalogus is de beheerknop niet beschikbaar. Laat een extern archief in een afgescheiden omgeving controleren en bepaal eerst welke gegevens veilig kunnen worden teruggezet. Een oude tabel met sessies of aanmeldgegevens overzetten kan eerder ingetrokken toegang herstellen.

## Voorbereiden

1. Controleer de omgeving en spreek een moment af waarop niemand meer registreert. Laat andere gebruikers hun invoer opslaan en het scherm sluiten.
2. Open **Herstelpunten** en kies **Controleren** naast het bedoelde tijdstip. Controleer de lokale en de externe uitslag, het aantal tabellen en de bestanden. Een ouder archief met alleen databasegegevens is ongeschikt voor deze handeling.
3. Kies **Herstel voorbereiden**. Controleer de tijd, aantallen en verschillen met de actuele gegevens. Stop bij twijfel over de oorzaak, het gekozen tijdstip, een ontbrekend bestand of het schema.
4. De bevestiging geldt vijf minuten in de huidige sessie. Typ de getoonde bevestiging, de beheerderspincode en zo nodig de actuele tweede factor. Deel deze codes met niemand.

## Uitvoeren en controleren

1. Kies één keer **Gegevens en documenten terugzetten**. De server kan ontbrekende bestanden van exact dezelfde versie eerst aanvullen zonder bestaande objecten te overschrijven. De server controleert vervolgens de nieuwe externe veiligheidskopie **Vóór bedrijfsherstel**.
2. De server controleert de documenten onder nieuwe sleutels. De database gaat in één transactie over op deze versies. Bij een intussen gewijzigde registratie blokkeert de transactie. Oude R2-objecten blijven bewaard. Extra pogingen kunnen meer opslag gebruiken.
3. Noteer na succes het nummer van de veiligheidskopie en kies **Planning opnieuw laden**. Controleer de wijzigingshistorie en het herstelpunt. Controleer ook een afgesloten dienst, een actuele dienst, overwerk, medewerkerskoppelingen, taakstatussen en enkele documentversies met leesbevestiging.
4. Laat gebruikers opnieuw laden voor ze verder werken. Controleer de eerstvolgende automatische back-up afzonderlijk.

## Bij twijfel of een fout

- Bij een verlopen voorbeeld of gewijzigde gegevens eerst de wijziging beoordelen. Bereid daarna een nieuw voorbeeld voor.
- Bij een verbindingsfout kan de transactie al zijn voltooid. Herhaal de handeling pas nadat de historie, actuele gegevens en veiligheidskopie zijn gecontroleerd. De aanwezigheid van een veiligheidskopie alleen bewijst geen voltooid herstel.
- Als een verkeerde versie is teruggezet, controleer eerst de kopie **Vóór bedrijfsherstel** van die handeling. Beoordeel of er inmiddels nieuwe invoer is. Terugzetten van die kopie doorloopt dezelfde controles.
- Bij afwijkingen in bestanden of schema de bron en veiligheidskopie behouden. Geen handmatige verwijderingen of geforceerde overschrijvingen.

## Technische controle met fictieve gegevens

Voer vanuit de projectmap met de geïnstalleerde testafhankelijkheden `node --test tests/business-restore.test.mjs` uit. Gebruik voor de lokale browserproef `node tests/qa-browser.mjs --recovery` met Python Playwright, Chromium en zo nodig `PB_CHROMIUM` ingesteld op het programma. Voor de afzonderlijke taakproef staat `node tests/qa-cron.mjs` op de documentatiebranch. Deze maakt een tijdelijke Miniflare-omgeving met lokale D1 en R2 aan.

[Geïsoleerde Cloudflare-proef van 12 december 2026](evidence/2026-12-12-business-drill.json)
