# Android en browser controleren

Deze branch bouwt de niet-ondertekende 1.2-versie voor technische controle. Installeer uitsluitend een met de bestaande sleutel ondertekende versie. Leg per proef de versie, Android-versie, browser, tijd, status en een technische referentie vast. Gebruik geen namen, codes, cookies of pushadressen in de registratie.

## Afzonderlijke bewijzen

1. Controleer in de build de taken assembleRelease en lintRelease en de aanwezigheid van de APK in het artefact.
2. Vergelijk de pakketnaam en publieke certificaatvingerafdruk van de ondertekende app met het antwoord van https://ploeg-b-planning.planningb.workers.dev/.well-known/assetlinks.json.
3. Controleer op een toestel dat de app opent, de juiste productiehost gebruikt en na vergrendeling opnieuw om authenticatie vraagt. Test biometrie en terugval op de persoonlijke pincode.
4. Gebruik een daarvoor bestemd testaccount en een tweede apparaat. Pas de vier snelkoppelingen in de browser aan, controleer volgorde en Menu in de app en herstel de standaard vanuit de app. Controleer op de andere client dat beide wijzigingen zijn opgeslagen.
5. Registreer voor browser en app afzonderlijk de meldingstoestemming en de gekoppelde apparaten. Test een toegestane melding aan het testaccount met de app geopend en vervolgens op de achtergrond. Leg apart vast of de server de melding aanbood en of deze echt op het toestel aankwam.
6. Controleer of een tik op de melding de juiste pagina opent. Trek één testkoppeling in en herhaal de proef. Controleer dat de tweede koppeling blijft werken en het ingetrokken apparaat geen nieuwe meldingen krijgt.
7. Test een PDF en het openen van een document. Controleer dat intrekking van het relevante recht ook in de geopende app wordt verwerkt.

Vul een ontbrekende waarneming in als ‘niet getest’. Een geslaagde build, simulatie of acceptatie door de pushdienst bevestigt geen fysieke ontvangst.
