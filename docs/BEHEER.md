# Technisch beheer en noodherstel

[Start voor gebruikers](GEBRUIK.md) · [Herstelstappen](BEDRIJFSHERSTEL.md) · [Publicaties](STAGING-DEPLOYMENTS.md)

## Een storing beoordelen

1. Noteer het tijdstip met tijdzone, host, scherm, actie, foutreferentie en de laatste geslaagde handeling. Leg geen pincode, token, medische gegevens of inhoud van rapporten vast. Onderbreek herhaald opslaan of versturen als de uitkomst onbekend is.
2. Controleer de host en de actieve versie in Cloudflare. Gebruik op de testhost GET /api/health en GET /login. Beide horen 200 te geven. Zonder sessie horen /api/bootstrap en /api/access-status 401 te geven. Dit bewijst alleen bereikbaarheid en toegangscontrole.
3. Controleer met systeemstatus.bekijken de [Systeemstatus](https://ploeg-b-planning-test.planningb.workers.dev/system-status). Vergelijk de laatste meting en de foutreferentie in het technisch logboek met Cloudflare. Voor een nieuwe controle is systeemstatus.controles nodig. Alleen de hoofdbeheerder kan een fout beoordelen met deze bevoegdheid.
4. Bij een versieconflict open je de laatst opgeslagen gegevens opnieuw. Bij een afgesloten dienst controleer je de historie. Bij een quotafout controleer je het D1-verbruik en beperk je herhaalde aanvragen. Laat de controle van sessies en rechten aan staan. Bij een fout in een nieuwe versie corrigeer je de oorzaak op een aparte branch. Een oudere versie kan incompatibel zijn met de revisietriggers uit #122.
5. Verifieer de correctie in een geïsoleerde proef en herhaal de eerder mislukte handeling. Leg vast wie het resultaat gecontroleerd heeft. Bewaar ook de eerste foutreferentie.

## Herstelpunten en calamiteiten

De taak van 02.00 UTC maakt een automatisch herstelpunt. De vijfminutentaak controleert op staging de systeemstatus. Zie [configuratie](../wrangler.jsonc) en [isolatie](../STAGING.md). Controleer **Herstelpunten** op tijdstip, lokale status en externe verificatie. De toepassing controleert het manifest en de bijbehorende documenten. Alleen de aanwezigheid van een R2-object is onvoldoende bewijs van herstelbaarheid.

Bij een ontbrekende kopie, een alleen lokale kopie of een onleesbaar document bewaar je alle bestaande kopieën. Controleer de bindingen, beschikbaarheid en foutmelding. De reguliere bewaking controleert na 03.00 UTC op ontbrekende of meer dan 26 uur oude automatische kopieën en een ontbrekende externe bevestiging. Deze bewaking is uitgeschakeld in de testmodus. De geïsoleerde taakproef controleert wel de registratie van kopieerfouten. Reële waarschuwingen zijn hiermee niet getest.

Bij gegevensverlies stop je schrijfacties, bepaal je het laatst betrouwbare tijdstip en bewaar je de huidige toestand. De hoofdbeheerder controleert eerst de gevolgen van terugzetten en de veiligheidskopie. Volg [Bedrijfsgegevens en documenten terugzetten](BEDRIJFSHERSTEL.md) voor de exacte volgorde. Bij verlies van de hele database of catalogus blijft het systeem buiten gebruik tot een afzonderlijk geïnitialiseerde herstelomgeving de inhoud, koppelingen en integriteit heeft bevestigd. Gebruik geen oude sessies of apparaatmachtigingen als herstel van actuele toegang. Voer geen herstelproef uit op gedeelde gegevens.

## Ontwikkeling en publicatie

Gebruik Node 24 en Python 3. Werk vanaf origin/staging. Maak per wijziging een afzonderlijke branch. Gebruik de testentry staging-worker.js. De bindings moeten naar de testdatabase en de twee afzonderlijke testbuckets wijzen. Laat abonnementen en productie ongemoeid.

~~~sh
npm ci
npm ci --prefix tests --ignore-scripts
npm run check
python -m unittest discover -s tests -p 'test_d1*.py'
npm audit --omit=dev --audit-level=low
npm audit --prefix tests --audit-level=low
node scripts/qa/sync-usage.mjs
node tests/qa-cron.mjs
node tests/qa-browser.mjs --recovery
~~~

Voor de schermproeven zijn Python Playwright en Chromium nodig. Stel PB_CHROMIUM in op het pad van Chromium. De PDF-proeven gebruiken ook PyMuPDF. Gebruik voor een printproef dezelfde browseropdracht met --forecast-pdf, --reports-pdf of --print-access. Browserproeven werken op een tijdelijke lokale database.

Controleer de volledige PR, inclusief de gedecodeerde pagina uit worker.js. Controleer beide Actions op de laatste commit, daarna opnieuw op de mergecommit. Controleer de commit in Workers Builds, actieve versie, percentage, bindings en bereikbaarheidsproeven. Registreer uitkomst en open punten in de [voortgang](PROGRESS.md). Een geslaagde build bewijst geen geslaagde dienstregistratie.

## D1 volgen

Vergelijk per UTC-dag gelezen en geschreven rijen, verzoeken, fouten en het aantal actieve gebruikers met de [nulmeting](TEST-RESULTS.md). Splits ook achtergrondtaken en interactief gebruik uit. Bij gelijke revisie stuurt bootstrap minder gegevens terug. Mutaties op gevolgde tabellen veroorzaken extra schrijfwerk. Evalueer beide effecten bij vergelijkbaar gebruik. Controleer bij een nieuwe gegevensbron of synchronisatie die wijziging doorgeeft en of ingetrokken rechten meteen effect hebben.
