# Ploeg B Planning op de testwebsite

[Start op staging](https://ploeg-b-planning-test.planningb.workers.dev/) · Uitgebreide handleidingen: [operator](HANDLEIDING-OPERATOR.md), [supervisor en 2e man](HANDLEIDING-SUPERVISOR.md), [hoofdbeheerder](HANDLEIDING-HOOFDBEHEERDER.md) · [Planning en bevoegdheden](PLANNING.md) · [Acceptatie](ACCEPTATIE.md) · [Technisch beheer](BEHEER.md)

Controleer bovenaan het scherm de oranje testbalk. Gebruik alleen fictieve medewerkers en gegevens. Staging bewaart wijzigingen tussen tests. E-mail en push worden gesimuleerd.

## Operator

1. Activeer je eigen toestel met de persoonlijke code van de hoofdbeheerder. Deel je pincode en activatiecode met niemand. Controleer de getoonde naam. Meld een verkeerde koppeling direct en voer geen uren in.
2. Open **Mijn planning** en kies de datum. Controleer ook het **Rooster**. Kijk bij een ontbrekende dienst eerst naar de datum en de ploegcyclus. Vraag bij een afwijking de supervisor om de registratie te controleren.
3. Open **Mijn medewerkeroverzicht** voor je eigen gegevens en **Mijn vakanties** voor verlof. Een ontbrekend overzicht kan ook het gevolg zijn van beperkte toegang. De hoofdbeheerder controleert de koppeling en de rechten.
4. Gebruik **Mijn extern overwerk** voor een andere ploeg. Kies zo nodig de maand. Met toevoegrecht kies je de datum waarop het werk begon, de ploeg, begin, einde en pauze in minuten. Een eerdere eindtijd valt op de volgende dag. De server kiest de medewerker uit je account. Werk voor ploeg B hoort in de eigen dienstregistratie.
5. Controleer het nettototaal. Bij 22.00 tot 06.00 uur met 30 minuten pauze is dat 7,5 uur. Bewerk een fout via de bestaande regel als je wijzigrecht hebt. Open na een opslagconflict het overzicht opnieuw en vergelijk de laatste gegevens. Voer dezelfde uren niet nogmaals in.
6. Controleer met het recht voor eigen uren **Mijn jaaroverzicht** en meld verschillen met datum en ploeg aan de supervisor. Het totaal aan extern overwerk vereist ook het kijkrecht daarvoor. Bij een dubbele naam moet de hoofdbeheerder eerst de koppeling nakijken. Geef bij een ontbrekende melding ook het type toestel door. Een gesimuleerde melding bewijst geen bezorging.

Op een gedeeld toestel sluit je af met uitloggen. Laat een kwijtgeraakt toestel meteen intrekken. Gebruik de productie-APK niet voor de testsite.

## Supervisor en 2e man

**Aan het begin van de dienst** controleer je datum, dienst en aanwezigheid. Onderscheid volledige afwezigheid, gedeeltelijk verlof en later binnenkomen. Bevestig de werkelijk beschikbare uren. Bij gedeeltelijke afwezigheid van de supervisor beoordeel je de leiding handmatig. Controleer bij volledige afwezigheid wie de operationele rol overneemt. De vervanging geeft geen extra accountbevoegdheden.

**Tijdens de dienst** controleer je op de [planningspagina](PLANNING.md) eerst de productieorders, bezetting en begeleiding. Bekijk waarschuwingen en bepaal wie kan aflossen. Pas een voorstel alleen toe als de gekozen dienst open is en de uren kloppen. Controleer de registratie opnieuw na uitval of gewijzigde aanwezigheid. Bij een versieconflict controleer je de laatste invoer van je collega voordat je verdergaat.

**Bij overdracht** controleer je de openstaande diensttaken, eventuele checklist, uren per persoon, pauze, schoonmaak en overwerk. Beoordeel verschillen bij Controle. Leg de overdracht vast en sluit pas definitief af na controle. Bij een correctie aan een gesloten dienst moet een bevoegde gebruiker de dienst met een concrete reden heropenen. Controleer de historie en sluit opnieuw af na de correctie.

**Rapporten** controleer je eerst op periode en ploeg. Vergelijk één medewerker met de dienstregistratie en diens externe uren. Controleer het afdrukvoorbeeld op kopteksten, alle kolommen en paginawisselingen. Een ontbrekende afdrukknop kan een afzonderlijk recht vereisen. Een testbericht verschijnt alleen in de simulatieomgeving.

## Hoofdbeheerder

- Controleer bij **Accounts** de koppeling met de juiste actieve medewerker, de functie, einddatum en gekoppelde apparaten. Voorkom parallelle accounts voor dezelfde medewerker. Trek bij verlies eerst de apparaatkoppeling en getroffen sessies in. Controleer daarna of opnieuw activeren vereist is.
- Kies in **Rollen & rechten** eerst de rol. Gebruik een persoonlijke uitzondering voor één medewerker en geef tijdelijke toegang een einddatum. Controleer de effectieve toegang in de al geopende gebruikerssessie. Het uitschakelen van een rolrecht kan een persoonlijke toekenning laten bestaan. Controleer ook tijdelijke functies en hun afloop.
- Controleer **Systeemstatus**, foutreferenties en **Herstelpunten** volgens de [beheerhandleiding](BEHEER.md). Een mislukte controle vraagt onderzoek. Markeer een melding pas als beoordeeld nadat oorzaak en vervolg zijn vastgelegd.
- Het [testcentrum](https://ploeg-b-planning-test.planningb.workers.dev/test-centre) is bedoeld voor geïsoleerde proeven. Basisgegevens aanvullen behoudt bestaande gegevens. Een scenario vervangt de inhoud van de gekozen open oefendienst. Gebruik hiervoor uitsluitend een speciaal vrijgemaakte fictieve dienst. Een handmatige dagcontrole kan echte herstelpunten in de testopslag maken.
