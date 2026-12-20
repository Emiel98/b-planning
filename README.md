# Ploeg B · Personeelsplanning

## Actueel overzicht

Personeelsplanning voor Ploeg B als één Cloudflare Worker met D1 en R2. Productie: https://ploeg-b-planning.planningb.workers.dev (branch `main`). Test: https://ploeg-b-planning-test.planningb.workers.dev (branch `staging`).

| Onderwerp | Document |
|---|---|
| Handleidingen per rol | [operator](docs/HANDLEIDING-OPERATOR.md), [supervisor en 2e man](docs/HANDLEIDING-SUPERVISOR.md), [hoofdbeheerder](docs/HANDLEIDING-HOOFDBEHEERDER.md), testwebsite: [docs/GEBRUIK.md](docs/GEBRUIK.md) |
| Rollen en bevoegdheden (gegenereerd) | [docs/ROLLEN-EN-RECHTEN.md](docs/ROLLEN-EN-RECHTEN.md) |
| Intelligente personeelsplanning | [docs/PLANNING.md](docs/PLANNING.md) |
| Procesbeheer (configureerbare productieketen, staging) | [docs/PROCESBEHEER.md](docs/PROCESBEHEER.md) |
| Productieplanning, oude vaste keten (alleen staging) | [docs/PRODUCTIEPLANNING.md](docs/PRODUCTIEPLANNING.md) |
| Technische handleiding | [docs/TECHNISCH.md](docs/TECHNISCH.md) |
| Technisch beheer en noodherstel | [docs/BEHEER.md](docs/BEHEER.md) |
| Back-up en bedrijfsherstel | [docs/BEDRIJFSHERSTEL.md](docs/BEDRIJFSHERSTEL.md) |
| Acceptatietests en praktijktesten | [docs/ACCEPTATIE.md](docs/ACCEPTATIE.md), [docs/PRAKTIJKTESTEN.md](docs/PRAKTIJKTESTEN.md) |
| Eindoverzicht P1–P6 | [docs/EINDOVERZICHT.md](docs/EINDOVERZICHT.md) |
| Releases en beveiliging | [SECURITY-OPERATIONS.md](SECURITY-OPERATIONS.md), [STAGING.md](STAGING.md) |
| E-mail | [GOOGLE-MAIL.md](GOOGLE-MAIL.md) (Resend wordt niet meer gebruikt) |
| Voortgang en open punten | [docs/ROADMAP.md](docs/ROADMAP.md), [docs/PROGRESS.md](docs/PROGRESS.md), [docs/KNOWN-ISSUES.md](docs/KNOWN-ISSUES.md) |

Controle: `npm ci && npm ci --prefix tests --ignore-scripts && npm run check` (Node.js 24).

De secties hieronder beschrijven eerdere versies (v42 t/m v49) en de eerste Cloudflare-koppeling. Ze blijven bewaard als historie; bij verschillen gelden de documenten hierboven.

## Historie: eerste versies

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


## Web Push (versie 43)

Op Android (Chrome/Edge) en ondersteunde desktopbrowsers kunnen medewerkers na toestemming een melding ontvangen wanneer hun eigen planning wordt aangepast. Op iPhone/iPad is hiervoor een ondersteunde iOS-versie én een aan het beginscherm toegevoegde webapp nodig. De melding bevat **geen medische gegevens of ziekteredenen**; de inhoud is alleen "Je planning voor [datum] is bijgewerkt".

### Beheerdersinstelling, eenmalig
1. De GitHub-Cloudflare deployment moet npm-dependencies installeren (gebruik de bestaande workflow met `npx wrangler deploy`; de repo bevat `@mmmike/web-push` 1.5.0).
2. Clone `b-planning` naar je eigen computer, voer `npm install` uit en daarna `npm run generate:vapid`.
3. Voeg de gegenereerde **VAPID_PUBLIC_KEY** en **VAPID_PRIVATE_KEY** als afzonderlijke Secrets toe in Cloudflare → Workers & Pages → ploeg-b-planning → Settings → Variables and Secrets. Deel nooit de private key en commit hem niet.
4. Optioneel: voeg `VAPID_SUBJECT` toe met een `https:` URL die jij beheert of een `mailto:` adres voor servicecontact. Zonder dit wordt het bestaande Workers-adres gebruikt.
5. Controleer dat Cloudflare de nieuwste GitHub-commit succesvol heeft uitgerold. De D1-binding `DB`, R2-binding `BACKUPS` en bestaande accounts blijven ongewijzigd.

### Voor medewerkers
1. Log in met de eigen 6-cijferige code en open `/notifications`.
2. Klik op **Pushmeldingen inschakelen** en sta meldingen toe in de browser.
3. De app registreert dit apparaat aan je persoonlijke account. Herhaal dit op andere apparaten indien gewenst.
4. Met **Uitschakelen** trek je de registratie van dit apparaat in. Andere apparaten blijven ingeschakeld.

### Beveiliging en beperkingen
- Geen pushmeldingen voordat de twee VAPID-secrets zijn ingesteld, een apparaat is geregistreerd en de gebruiker toestemming heeft gegeven.
- D1 bewaart versleutelingsgerelateerde *publieke apparaatkeys* en de push-endpoint per persoonlijk account. Het gaat om persoonsgegevens; behandel D1 en back-ups vertrouwelijk.
- Er zijn maximaal 15 apparaten per account. Een geblokkeerd of inactief account krijgt geen nieuwe push via de reguliere planningsupdates.
- De bezorging is afhankelijk van de browser, het besturingssysteem en de pushprovider. Een geslaagde serververzending garandeert niet dat het bericht zichtbaar is.
- De route `/notifications` blijft ook zonder push werkzaam als in-app meldingenoverzicht. De legacy `LOGIN_PIN` heeft geen eigen pushregistraties.
- Web Push-sending gebruikt de Web Crypto API via `@mmmike/web-push` (RFC 8291 / 8292). Nooit serviceworker-data of personeelsgegevens offline cachen.
- **Test na deployment**: activeer op een telefoon push, laat met een ander beheeraccount een toekomstige dienst van die persoon wijzigen, en controleer de melding na sluiten van de PWA. Controleer de Worker-logs bij problemen.


## Versie 45: per apparaat gekoppelde medewerkersaccounts

Elke browser-/PWA-installatie kan aan maximaal één persoonlijk medewerkersaccount gekoppeld worden. De server onthoudt een willekeurig uitgegeven, gehasht apparaatcredential in D1; de browser bewaart een HttpOnly/Secure-cookie. **Dit is geen hardware-ID**: een andere browser, ander browserprofiel of gewiste browsergegevens geldt als een andere installatie.

- **Eerste activatie**: medewerker gebruikt de 10-cijferige activatiecode en kiest een persoonlijke 6-cijferige pincode. De installatie wordt meteen aan dat account gekoppeld.
- **Volgende keren**: het codescherm accepteert uitsluitend de PIN van het gekoppelde account. Een andere medewerkers-PIN, zelfs de oude algemene beheer-PIN, werkt op die gekoppelde installatie niet.
- **Nieuw apparaat**: beheerder gaat naar `/accounts` en klikt bij de medewerker op **Nieuw apparaat activeren**. De medewerker opent op het nieuwe apparaat `/device/activate` en voert de **nieuwe 10-cijferige apparaatcode en de bestaande eigen 6-cijferige PIN** in. De code verloopt na 7 dagen en is eenmaal geldig. De bestaande telefoon blijft gekoppeld.
- **Vergrendelen**: `/logout?locked=1` verwijdert alleen de aanmeldsessie. De apparaatkoppeling blijft bestaan; geen nieuwe activatiecode nodig.
- **Dit apparaat volledig afmelden**: op het vergrendelde PIN-scherm op de knop drukken, het bevestigingsvenster accepteren. De server trekt het apparaatcredential, bijbehorende sessies en pushregistraties in. Daarna is een nieuwe activatiecode nodig.
- **Account blokkeren/inactieve medewerker**: gekoppelde apparaten en pushregistraties worden ingetrokken.
- **Account-PIN resetten**: trekt alle bestaande apparaatregistraties voor dat account in. Medewerkers moeten hun apparaat opnieuw activeren.
- **Overgang vanaf eerdere versies**: een bestaande, nog actieve persoonlijke sessie op een installatie zonder enige eerdere koppeling mag zichzelf bij het openen van de hoofdpagina eenmalig koppelen. Als die sessie niet meer geldig is, moet de beheerder een nieuwe activatiecode verstrekken. Bestaande D1-planning en medewerkerrechten blijven behouden.
- **Beperkingen**: zonder native device attestation kan een webapp geen fysieke telefoon onherroepelijk identificeren. Het wissen van sitegegevens of gebruik van een andere browser maakt de installatie onbekend. Accountrecht en persoonlijke PIN worden nog steeds server-side gecontroleerd.

### Testen op twee apparaten
1. Test eerst met een niet-kritiek medewerkersaccount, houd het beheerdersaccount beschikbaar en maak een herstelpunt.
2. Op apparaat A: eerste activatie, daarna vergrendelen en opnieuw met eigen PIN inloggen.
3. Op A: probeer de PIN van een ander account; toegang moet worden geweigerd.
4. Op B: gewone PIN van A moet niet werken; vraag daarna een nieuwe apparaatcode aan en activeer B met apparaatcode plus eigen PIN.
5. Op A: vergrendelen, **Dit apparaat volledig afmelden** kiezen. Probeer daarna alleen met PIN in te loggen: dit moet worden geweigerd. Controleer dat push van apparaat A verwijderd is. B moet blijven werken.

Er zijn statische JavaScript-/regressiechecks toegevoegd, maar de nieuwe login- en databasepaden moeten nog met echte Cloudflare D1-gegevens en telefoons worden getest.

## Beheerdersuitzondering (v45.1)

De oorspronkelijke Cloudflare-secret `LOGIN_PIN` is een beheerdersnoodtoegang. Deze kan op **elke** browser/PWA-installatie worden gebruikt, ook als die al is gekoppeld aan een medewerker. Dit geeft uitsluitend een **beheerderssessie**: de gekoppelde medewerker, diens eigen PIN en diens apparaat- en pushregistratie blijven ongewijzigd. Na vergrendelen of uitloggen ziet de medewerker nog steeds het eigen gekoppelde account. Met de PIN van andere medewerkers kan niet worden gewisseld. Behandel `LOGIN_PIN` extra zorgvuldig: iedereen die hem kent krijgt beheerrechten en hij omzeilt de apparaatbeperking bewust.

## Meerdere apparaten per medewerker

Een medewerker kan meerdere browser-/PWA-installaties tegelijk gekoppeld hebben. Maak voor **ieder nieuw apparaat een eigen eenmalige 10-cijferige apparaatcode** in `/accounts` via **Nieuw apparaat activeren**. De medewerker vult op het extra apparaat de nieuwe code en diens bestaande 6-cijferige persoonlijke PIN in. Iedere apparaatcode is maar één keer bruikbaar en maximaal 7 dagen geldig. Meerdere nog ongebruikte codes blijven onafhankelijk bruikbaar; het uitgeven van een volgende code trekt vorige geldige codes niet in. Er kunnen maximaal 20 ongebruikte apparaatcodes per medewerker tegelijk openstaan. Bestaande gekoppelde apparaten blijven werken. De oorspronkelijke beheerders-PIN blijft op ieder apparaat geldig als uitzondering. **Dit apparaat volledig afmelden** trekt alleen de betreffende installatie en zijn pushregistratie in. Een algemene accountreset of blokkering trekt alle apparaatkoppelingen in.

## Ploeg B v46: persoonlijk overzicht en duidelijke pushstatus

In `/my-year` telt **Ziek** de voor het persoonlijk account geregistreerde ziekteuren (`absenceType=ziek`, `absenceHours`) over het gekozen jaar op. In `/notifications` verschijnen drie onafhankelijke indicatoren: browsertoestemming (nog niet gevraagd/toegestaan/geblokkeerd), door D1 bevestigde pushregistratie op **dit apparaat en dit account**, en de gekoppelde accountnaam. Actief wordt alleen getoond als browsertoestemming, browserabonnement én bijpassende serverregistratie aanwezig zijn. `POST /api/push/status` controleert de combinatie van ingelogde gebruiker, gekoppeld apparaat en pushendpoint. De toestemmingsvraag verschijnt alleen na een expliciete klik op de inschakelknop, niet bij openen. Een geblokkeerde toestemming moet in de instellingen van het besturingssysteem of de browser worden hersteld. De scriptverwerking is extra beveiligd tegen HTML-injectie via accountnamen. Testen dekken vier toestemmings-/registratiesituaties.

De wijziging behoudt bestaande D1-personeelsgegevens, accountbeveiliging, activeringscodes en pushregistraties. Na GitHub-publicatie moet nog worden gecontroleerd of Cloudflare de nieuwste versie heeft gedeployed en of op de fysieke telefoon een pushmelding aankomt.

## Ploeg B v47: medewerkersportaal toont volledige bezetting

De read-only API voor medewerkers filterde personen weg wanneer de eerste rij van hun procesregistratie geen positieve aanwezigheidsuren bevatte. De nieuwe `pbViewerSessions` verwerkt alle procesregels per exacte medewerkernaam, bewaart de hoogste geldige aanwezigheidstijd per persoon, verwerkt ook legacy-stringwaarden en laat alle geregistreerde medewerkers zien. In de medewerkersweergave wordt onderscheid gemaakt tussen **Aanwezig**, **Verlof** en **Ingepland · uren ontbreken**. Zo wordt een medewerker met nog niet ingevulde uren niet foutief als aanwezig geteld, maar ook niet verborgen. Namen worden volledig weergegeven zoals opgeslagen, zonder automatische afkorting; een naam die letterlijk als `E` in de database staat kan niet betrouwbaar tot een volledige naam worden herleid zonder de bronregistratie te corrigeren. De bestaande dienstgegevens in Cloudflare D1 worden niet aangepast. De aangepaste API blijft geen procesgegevens of ziektegegevens aan het medewerkersportaal verstrekken. Er is een regressietest toegevoegd met drie aanwezige medewerkers en één met verlof.

## Versie 48: probleemoplossing push na dienstwijziging

Bij het opslaan van een dienst wordt het account van elke betrokken medewerker opgezocht via diens actieve `person_id`, met een genormaliseerde vergelijking van de naam (voor- en achterspaties, herhaalde spaties, hoofdletters). De gebruiker krijgt een in-app bericht en de Worker verstuurt webpush naar diens actieve, geregistreerde apparaten. Het bewaren van de dienstgegevens blijft onafhankelijk van een eventueel mislukte externe pushdienst.

Op **Mijn meldingen** verschijnt **Testmelding sturen** alleen als browsertoestemming én de D1-registratie voor dit apparaat actief zijn. De test controleert de daadwerkelijke verzending op de Worker, beperkt tot het huidige gekoppelde apparaat en maximaal één keer per 30 seconden. De melding wordt niet als planningswijziging opgeslagen. Mogelijke antwoorden: geaccepteerd door pushprovider, oud abonnement verlopen, geen registratie, of verzendfout. Bij een verzendfout toont Cloudflare **Observability → Logs** de foutregel `[Ploeg B] Pushverzending mislukt`. Een succesvol antwoord van de provider garandeert nog niet dat Android de notificatie daadwerkelijk laat zien.

Bij het zoeken naar een niet-gekoppelde medewerker logt de Worker een waarschuwing zonder namen of andere persoonlijke inhoud. Een volledige medewerkernaam/accountkoppeling blijft noodzakelijk: een letter of roepnaam wordt niet automatisch aan een andere naam gekoppeld.


## Versie 49: eigen meldingen van de beheerder

Beheerders openen **Mijn meldingen → Zelf melding versturen** (route `/notifications/manage`) en kunnen een **titel** (3–80 tekens), **tekst** (3–500 tekens) en **ontvanger** (één actief medewerkersaccount of alle actieve medewerkers) kiezen. Een bevestiging voorkomt onbedoelde verzending. De server verifieert opnieuw of de gebruiker beheerrechten heeft, controleert de herkomst van de POST en valideert alle velden en ontvangers. Een eenmalige formulier-ID voorkomt herhaling door dubbel klikken of opnieuw versturen. Maximaal 100 ontvangers per verzoek.

De melding wordt per ontvanger opgeslagen in de bestaande `pb_messages`-inbox. Er is een optionele `title`-kolom toegevoegd, zodat oude planningsmeldingen intact blijven. Daarna biedt de Worker dezelfde melding met een eigen titel via Web Push aan op de actief gekoppelde apparaten met een geldige pushregistratie. Zonder pushtoestemming blijft het bericht zichtbaar onder **Recente berichten**. Een opgeslagen bericht is **niet** hetzelfde als een bevestigde pushaflevering op het toestel.

Recent verstuurde handmatige meldingen zijn voor beheerders terug te zien met titel, verzender, tijd en aantal ontvangers. D1 maakt hiervoor automatisch `pb_custom_sends` aan. De bestaande D1-database en de huidige gebruikers, dienstregistraties en pushkoppelingen blijven behouden. De inhoud wordt als tekst veilig ge-escaped. Gebruik de pushfunctie niet voor gevoelige personeels- of medische informatie.

## Windows-pc: meldingen zonder geopend tabblad

De bestaande Web Push-serviceworker (`/sw.js`) toont meldingen ook wanneer het tabblad van Ploeg B gesloten is, zolang de pushdienst en browser op de pc op de achtergrond actief kunnen zijn. Op Windows is Microsoft Edge met ingeschakelde achtergrondapps een geschikte optie. De gebruiker moet de pc/browserinstallatie eerst apart activeren met een apparaatcode en push toestaan op `/notifications`; de registratie is per browserprofiel, niet per fysieke pc. In Edge kan `edge://settings/system` helpen bij het inschakelen van achtergrondprocessen. Windows-meldingen moeten tevens ingeschakeld zijn. De pagina Mijn meldingen bevat een uitklapbare handleiding. Een volledig uitgeschakelde pc, geblokkeerde meldingen of gestopte browserprocessen kunnen geen onmiddellijke browserpush tonen. De oorspronkelijke algemene `LOGIN_PIN` maakt geen persoonlijk medewerkersaccount en kan daarom momenteel niet zelf push ontvangen; gebruik een persoonlijk account. Pushbezorging hangt nog steeds af van VAPID en een geldige serverregistratie; test via de testknop en daarna met gesloten tabblad.


## Extern overwerk

De functie **Extern overwerk** staat in de groep *Uren & overzichten* en is standaard beschikbaar voor de rol Supervisor. De bevoegdheid `extern_overwerk.beheren` kan via Rollen & rechten ook aan de 2e man of een andere rol worden toegekend. Operators hebben standaard alleen `extern_overwerk.eigen_bekijken`: zij zien uitsluitend hun eigen registraties in het Operatorportaal. Zonder expliciete beheerbevoegdheid krijgen zij geen toegang tot registraties van collega's of de beheer-API.

- Registreer medewerker, datum, andere ploeg (A t/m E), begin- en eindtijd, pauze in minuten en opmerkingen.
- De server berekent netto minuten. Een eindtijd vóór de begintijd wordt als een dienst over middernacht verwerkt.
- Registraties staan in een aparte D1-tabel `pb_external_overtime` en worden niet bij reguliere Ploeg B-uren opgeteld.
- De aparte pagina biedt CSV-, Excel- en PDF-export. Maandelijkse operatoruren, maand- en management-PDF's en automatische rapport-PDF's tonen extern overwerk afzonderlijk; bij dag- en cyclusrapporten worden alleen de geselecteerde datums meegenomen.
- Het persoonlijke jaaroverzicht telt externe uren apart op.
- D1-herstelpunten, R2-back-ups en JSON-back-ups nemen externe registraties mee. Een oude back-up zonder deze gegevens laat bestaande externe registraties ongemoeid.
- De functie gebruikt de bestaande D1-binding `DB`; er wordt geen nieuwe database aangemaakt.

Controleer na een geslaagde deployment met een Supervisor-account: maak een normale registratie en een nachtdienst (bijvoorbeeld 22:00–06:00), wijzig en verwijder een testregistratie, en controleer de maandrapportage, CSV/Excel en een herstelpunt. Test herstel bij voorkeur in een aparte testomgeving.
