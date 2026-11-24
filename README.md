# Ploeg B · Personeelsplanning

Versie 41: standaard ingeklapte medewerkers, mobiele dienstinvoer, andere-ploeguren, Dienstcontrole met concrete acties en live dienstafteller.

## Eerste koppeling in Cloudflare
1. Open de **bestaande** Worker `ploeg-b-planning`.
2. Ga naar Settings → Build en kies Git verbinden / Connect.
3. Selecteer GitHub en `emiellotharverhagen-cpu/b-planning`.
4. Kies productiebranch `main`, hoofdmap `/` en laat het buildcommando leeg.
5. Deploycommando: `npx wrangler deploy`.
6. Schakel automatische deployments voor niet-productiebranches en previewbranches uit.
7. Sla op en start de eerste deployment.
8. Controleer de aanmelding en of je bestaande diensten zichtbaar zijn.

`wrangler.jsonc` verwijst naar de bestaande D1-database onder binding `DB`. Maak geen nieuwe database.
De naam en Database ID zijn door de eigenaar bevestigd.
Bestaande secrets blijven bij Cloudflare: commit nooit hun waarden. `keep_vars` behoudt dashboardvariabelen.
De Worker bevat zelf de website en heeft geen aparte build nodig.

## Wijzigingen
Updates op `main` kunnen na koppeling door Cloudflare automatisch worden gepubliceerd. Branches zijn bedoeld voor review; verbind testbranches niet met de productiedatabase.

## Controle
`npm run check` (alleen Node.js nodig).

Deze repository bevat geen wachtwoorden of API-tokens en voert geen GitHub Actions-deployments uit.
