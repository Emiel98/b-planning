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
