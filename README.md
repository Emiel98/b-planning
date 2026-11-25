# Ploeg B · Personeelsplanning

Versie 42: wijzigingsgeschiedenis, persoonlijke meldingen en jaaruren, flexibele roosterjaren en dagelijkse D1-herstelpunten. Bestaande planningsgegevens en medewerkersaccounts blijven behouden.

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


## Nieuwe functies (versie 42)
- **Wijzigingsgeschiedenis**: beheerder opent `/changes`. Registreert actor, tijdstip en het onderdeel bij wijzigingen. Geen pincodes, activatiecodes of ziekteredengegevens.
- **Herstelpunten**: beheerder opent `/backups`. Een dagelijkse Scheduled Worker taak wordt uitgevoerd om **02:00 UTC** via `triggers.crons`. Er worden maximaal 14 recente D1-herstelpunten bewaard. Handmatig aanmaken en JSON downloaden kan ook. Downloaden is geen automatisch terugzetten.
- **Belangrijk**: een D1-herstelpunt staat in **dezelfde database** en is géén volledige bescherming tegen dataverlies, verwijdering van de database of accountcompromis.
- **Onafhankelijke back-up (optioneel)**: maak zelf een **private Cloudflare R2-bucket** met passende retentie en toegangsbeleid aan en verbind hem aan de Worker met de **R2-binding `BACKUPS`**. Daarna schrijft de geplande taak ook een versleuteld door Cloudflare beheerd object naar R2. Personeelsgegevens zijn vertrouwelijk; gebruik geen openbare bucket. Zonder R2-binding wordt **geen** externe kopie gemaakt.
- **Medewerkersmeldingen**: `/notifications` toont berichten over wijzigingen aan hun eigen planning. Er worden geen details over ziekte of diagnoses in een bericht opgenomen. Dit zijn **in-app meldingen**, geen pushnotificaties.
- **Persoonlijk jaaroverzicht**: `/my-year` is alleen beschikbaar voor een gekoppeld persoonlijk medewerkeraccount; gegevens worden server-side beperkt tot die medewerker. Beheerders die uitsluitend met de oude gedeelde `LOGIN_PIN` inloggen, hebben nog geen gekoppeld persoonlijk jaaroverzicht.
- **Roosterjaren**: de jaarkeuze verschuift met de geselecteerde jaren in plaats van vast op 2026-2028 te staan.
- **Beveiliging**: controle op beheerrechten bij historie en herstelpunten; persoonlijke jaargegevens en meldingen worden server-side op de actieve sessie gefilterd; vakantie-intrekking via DELETE werkt weer.

## Verifiëren
1. Voer `npm run check` uit (Node.js nodig). Dit controleert de Worker en de ingebouwde website-JavaScript en doet statische regressiechecks. Het is **geen D1-integratietest**.
2. Controleer in **Cloudflare → Workers & Pages → ploeg-b-planning → Deployments** of de commit vanaf `main` daadwerkelijk als geslaagde deployment verschijnt.
3. Controleer na publicatie met een beheerdersaccount `/changes` en `/backups`, en met een medewerkersaccount `/notifications` en `/my-year`.
4. Maak handmatig een herstelpunt en download de JSON. Test voor terugzetten bij voorkeur op een **aparte testdatabase**, niet op de productiedatabase.
5. Controleer in Cloudflare dat de **Cron Trigger** zichtbaar is en na de volgende uitvoer een herstelpunt verschijnt.

**Let op**: de Cloudflare GitHub-koppeling publiceert commits van `main` volgens jouw bestaande deployinstellingen. Een GitHub-commit alleen bevestigt nog geen geslaagde Cloudflare-deployment.
