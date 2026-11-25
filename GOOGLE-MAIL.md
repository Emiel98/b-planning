# Google Mail voor Ploeg B Planning

1. Maak bij https://script.google.com/ een nieuw project. Gebruik een door de werkgever goedgekeurd Google-account.
2. Kopieer google-mail-relay.gs naar Code.gs.
3. Projectinstellingen > Script properties: voeg GOOGLE_MAIL_SECRET toe met een willekeurig geheim van minimaal 32 tekens (bij voorkeur 64 hextekens).
4. Selecteer authorizeMail en klik Run, geef toestemming aan MailApp.
5. Deploy > New deployment > Web app. Execute as Me; Who has access: Anyone. Kopieer de /exec URL.
6. Cloudflare Worker runtime secrets: GOOGLE_MAIL_SECRET (zelfde geheime waarde), GOOGLE_MAIL_URL (de /exec URL). Deploy.
7. Instellingen > Automatische rapportages: ontvangend adres opslaan, verificatiecode aanvragen, bevestigen en alle vijf testmails versturen.
8. Resend-variabelen zijn niet meer nodig.

Het endpoint is publiek bereikbaar maar accepteert uitsluitend HMAC-ondertekende berichten. Publiceer het geheim nooit. De mail wordt verzonden vanuit het account dat de webapp uitvoert. Bij een beheerd Google Workspace-account kan anonieme webapp-toegang door de organisatie zijn geblokkeerd. De officiële rapporten blijven onderworpen aan bestaande controles. Gebruik alleen fictieve testgegevens totdat de werkgever de verwerking heeft goedgekeurd.
