# Herstel- en continuïteitsprocedures

Per scenario beschrijft dit document acht punten:

1. vaststellen;
2. welke onderdelen getroffen zijn;
3. welke gegevens nog beschikbaar zijn;
4. welke tijdelijke maatregelen mogelijk zijn;
5. hoe u herstelt;
6. welke herstelpunten nodig zijn;
7. welke controles u na herstel uitvoert;
8. waarvoor uw toestemming nodig is.

De procedures gebruiken alleen middelen die er nu werkelijk zijn: de Cloudflare- en GitHub-dashboards, de beheerschermen van de app en de repository. Gegevensherstel in detail staat in [BEDRIJFSHERSTEL.md](BEDRIJFSHERSTEL.md).

**Algemeen.** Voer nooit een destructieve herstelproef uit op productie. Verwijder niets om "schoon te beginnen". Leg iedere handeling vast in het wijzigingslogboek of in een notitie met datum.

**Wat hangt af van Cloudflare zelf?** Alle herstelpunten (D1-tabellen en R2-archieven), Worker-rollback, D1 Time Travel en de logs staan bij Cloudflare. Als Cloudflare of de toegang tot het account wegvalt, helpt alleen een kopie búiten Cloudflare. Zie §15.

---

### 1. GitHub tijdelijk onbeschikbaar
1. **Vaststellen:** githubstatus.com; push of PR lukt niet; het dashboard toont "GitHub: fout bij ophalen".
2. **Getroffen:** nieuwe publicaties, CI, Dependabot en de GitHub-status in het dashboard. **De draaiende app werkt volledig.**
3. **Beschikbaar:** alle applicatiegegevens (Cloudflare) en de lokale clones van de code.
4. **Tijdelijk:** niet publiceren; lokaal verder ontwikkelen en testen (`npm run check`).
5. **Herstel:** wachten op GitHub en daarna de PR's normaal afronden.
6. **Herstelpunten:** geen.
7. **Controles:** CI opnieuw laten draaien; Workers Builds op de volgende merge controleren.
8. **Toestemming:** geen, zolang niets naar main gaat. Publiceer niet handmatig met wrangler om GitHub te omzeilen zonder uw toestemming.

### 2. Cloudflare tijdelijk onbeschikbaar
1. **Vaststellen:** cloudflarestatus.com; de app en `/api/health` zijn onbereikbaar.
2. **Getroffen:** alles van de app (productie en staging tegelijk).
3. **Beschikbaar:** de code (GitHub) en eventuele lokale exports. De gegevens zelf blijven bij Cloudflare.
4. **Tijdelijk:** registreer diensten op papier of in een spreadsheet volgens het afgesproken noodformulier; voer ze later in.
5. **Herstel:** wacht op Cloudflare. Controleer daarna of de cron-taken zijn hervat (Systeemstatus → laatste controle).
6. **Herstelpunten:** geen, tenzij er gegevensverlies blijkt (dan §5).
7. **Controles:** health, inloggen, een dienst openen, het laatste herstelpunt van vandaag of gisteren en Systeemstatus zonder fouten.
8. **Toestemming:** geen.

### 3. Stagingwebsite onbereikbaar
1. **Vaststellen:** de testsite geeft een fout of 503 *Testomgeving niet correct geïsoleerd*; Workers Builds staat op rood.
2. **Getroffen:** alleen staging.
3. **Beschikbaar:** de stagingdatabase en -buckets; productie ongeschonden.
4. **Tijdelijk:** geen; staging is niet bedrijfskritisch.
5. **Herstel:**
   - bij 503 over isolatie: controleer `STAGING_MODE`, `TEST_DATABASE_ID` en de D1-binding (wrangler.jsonc tegenover het dashboard);
   - bij een buildfout: lees het buildlog, herstel via een PR, of doe een rollback in Cloudflare → Deployments.
6. **Herstelpunten:** geen.
7. **Controles:** health (`staging`), inloggen, anoniem 401, Systeemstatus.
8. **Toestemming:** geen.

### 4. Productiewebsite onbereikbaar
1. **Vaststellen:** `/api/health` faalt of geeft een fout; medewerkers melden het. Op staging toont de systeemstatus *Productieomgeving* met een fout.
2. **Getroffen:** alle medewerkers.
3. **Beschikbaar:** D1 en R2 van productie (tenzij §5 of §6 ook speelt).
4. **Tijdelijk:** het noodformulier op papier.
5. **Herstel:**
   - is het een Cloudflare-storing? Ga naar §2;
   - zijn de bindings of secrets aangepast? Ga naar §9;
   - is er net een nieuwe versie gepubliceerd? Cloudflare → Workers & Pages → `ploeg-b-planning` → Deployments → *Rollback* naar de vorige werkende versie.
6. **Herstelpunten:** geen voor een rollback (gegevens blijven ongewijzigd).
7. **Controles:** health, inloggen als hoofdbeheerder en als medewerker, vandaag een dienst openen en opslaan, Systeemstatus.
8. **Toestemming:** een rollback op productie of een publicatie vraagt uw toestemming.

### 5. D1-databaseproblemen (fouten, quotum)
1. **Vaststellen:** foutmeldingen met referentie; Systeemstatus *D1-database* rood; in het foutenlogboek de codes `D1_UNAVAILABLE`, `D1_QUOTA` of `D1_SCHEMA`.
2. **Getroffen:** inloggen, planning en registratie.
3. **Beschikbaar:** de laatste herstelpunten (D1-kopie en R2-archief).
4. **Tijdelijk:**
   - bij een quotum (`D1_QUOTA`): de daglimiet herstelt zich om 00:00 UTC, gebruik tot dan het noodformulier;
   - bij overbelasting: opnieuw proberen.
5. **Herstel:**
   - bij `D1_SCHEMA`: Systeemstatus → Databaseschema en migraties; voer openstaande migraties uit (op productie alleen de hoofdbeheerder, na uw toestemming);
   - bij een quotum: oorzaak zoeken in Cloudflare → D1 → Metrics. De vijfminutencron en de bootstrap zijn de bekende grootverbruikers.
6. **Herstelpunten:** bij migraties met `backupFirst` automatisch.
7. **Controles:** Systeemstatus volledig groen, schema in orde, een test-opslag (fictieve notitie) en de volgende cron-run.
8. **Toestemming:** productiemigraties en een abonnementswijziging (hogere limiet).

### 6. Beschadigde database
1. **Vaststellen:** Systeemstatus *Database-integriteit* rood (`PRAGMA quick_check`/`foreign_key_check`); afwijkende of ontbrekende gegevens.
2. **Getroffen:** afhankelijk van de tabellen; mogelijk alles.
3. **Beschikbaar:**
   - de herstelpunten in D1 (`pb_backups`) en R2 (archief met controlesom);
   - Cloudflare D1 Time Travel: herstel naar een tijdstip binnen de bewaartermijn van uw abonnement.
4. **Tijdelijk:** laat niemand meer opslaan; zet de app desnoods tijdelijk stil.
5. **Herstel:**
   - bedrijfsgegevens: volg [BEDRIJFSHERSTEL.md](BEDRIJFSHERSTEL.md) (Herstelpunten → Controleren → Herstel voorbereiden → Terugzetten);
   - bij een volledig beschadigde database: Cloudflare → D1 → `ploeg-b-planning` → Time Travel, naar een tijdstip vóór de schade. Dit is een officiële functie die de hele database terugzet.
6. **Herstelpunten:** de veiligheidskopie *Vóór bedrijfsherstel* wordt automatisch gemaakt. Noteer vóór Time Travel de huidige bookmark (die toont Cloudflare), zodat u terug kunt.
7. **Controles:** de controles uit BEDRIJFSHERSTEL.md §Uitvoeren, Systeemstatus integriteit groen en het schema in orde.
8. **Toestemming:** ieder herstel op productie, en Time Travel in het bijzonder.

### 7. R2-opslagproblemen
1. **Vaststellen:** Systeemstatus *R2-back-upopslag* rood; foutcodes `R2_FAILED` of `DOCUMENT_COPY_FAILED`; documenten openen niet.
2. **Getroffen:** nieuwe herstelpunten (alleen de D1-kopie lukt nog), het documentencentrum en PDF-archieven. **De planning werkt.**
3. **Beschikbaar:** de D1-herstelpunten en bestaande R2-objecten zodra R2 terug is.
4. **Tijdelijk:** documenten handmatig delen; maak extra handmatige herstelpunten zodra R2 terug is.
5. **Herstel:** wacht op R2 of controleer de binding (bucketnaam in de Worker-instellingen). Maak daarna een handmatig herstelpunt via Back-up & herstel.
6. **Herstelpunten:** een nieuw handmatig herstelpunt na herstel.
7. **Controles:** Systeemstatus R2 groen; een herstelpunt **Controleren** (lokaal en extern); een document openen.
8. **Toestemming:** een bucket aanmaken of wijzigen.

### 8. Mislukte deployment
1. **Vaststellen:** de GitHub-check *Workers Builds* staat op rood; het buildlog meldt *Release gate failed* of een bundelfout.
2. **Getroffen:** niets live. De vorige versie blijft actief; de release-check blokkeert de publicatie.
3. **Beschikbaar:** alles.
4. **Tijdelijk:** niets nodig.
5. **Herstel:** lees het buildlog en de mislukte controle; los het op met een PR naar staging. Voer lokaal `node scripts/release-check.mjs` uit (Node 24).
6. **Herstelpunten:** geen.
7. **Controles:** de build is groen, `RELEASE-BEWIJS` staat in het log, plus de controles uit de ontwikkelaarshandleiding §9.
8. **Toestemming:** geen op staging.

### 9. Ontbrekende configuratie (bindings, vars, secrets)
1. **Vaststellen:**
   - 503 *Afzonderlijke testsecrets vereist* of *Testomgeving niet correct geïsoleerd*;
   - inloggen lukt niet;
   - het dashboard toont *niet gekoppeld*;
   - de release-check meldt een isolatiefout.
2. **Getroffen:** afhankelijk van het ontbrekende onderdeel (zie ARCHITECTUUR.md §14).
3. **Beschikbaar:** alle gegevens.
4. **Tijdelijk:** geen.
5. **Herstel:**
   - vergelijk Cloudflare → Worker → Settings → Variables/Bindings met `wrangler.jsonc` (staging) en de tabel in ONTWIKKELAARSHANDLEIDING.md §12;
   - stel een ontbrekend secret opnieuw in met dezelfde waarde uit uw wachtwoordkluis.
6. **Herstelpunten:** geen.
7. **Controles:** health, inloggen en Systeemstatus.
8. **Toestemming:** het instellen of vervangen van secrets.

### 10. Mislukte automatische back-ups
1. **Vaststellen:** het dashboard waarschuwt *Geen recent herstelpunt* (na 36 uur); Systeemstatus *Automatische back-ups* rood; foutcode `JOB_FAILED` met bron `backup`.
2. **Getroffen:** alleen de bescherming; de app werkt.
3. **Beschikbaar:** de oudere herstelpunten.
4. **Tijdelijk:** Back-up & herstel → **Herstelpunt maken** (handmatig).
5. **Herstel:**
   - oorzaak in het foutenlogboek: bij R2 naar §7, bij D1 naar §5;
   - controleer of de cron `0 2 * * *` nog in de Worker-triggers staat.
6. **Herstelpunten:** een handmatig herstelpunt, en dat herstelpunt laten **Controleren**.
7. **Controles:** de volgende nachtelijke run slaagt en de waarschuwing verdwijnt.
8. **Toestemming:** geen.

### 11. Verlies van toegang tot een ontwikkelomgeving
1. **Vaststellen:** de omgeving van een AI-assistent, een lokale container of codespace is weg.
2. **Getroffen:** alleen het lopende werk dat niet gepusht was.
3. **Beschikbaar:** alle code op GitHub en alle documentatie. Er staat geen kennis alleen in chats; zie AGENTS.md en P7-VOORTGANG.md.
4. **Tijdelijk:** geen.
5. **Herstel:** nieuwe omgeving inrichten volgens ONTWIKKELAARSHANDLEIDING.md §3. Openstaande branches staan op GitHub.
6. **Herstelpunten:** geen.
7. **Controles:** `npm run check` slaagt in de nieuwe omgeving.
8. **Toestemming:** geen.

### 12. Verlopen of ingetrokken API-toegang
1. **Vaststellen:**
   - het dashboard toont bij GitHub of Cloudflare "401/403" of "niet gekoppeld";
   - Workers Builds kan de repository niet meer lezen;
   - de mailrelay geeft fouten.
2. **Getroffen:**
   - zonder statustokens alleen het dashboard;
   - zonder Workers Builds-koppeling de publicatie;
   - zonder mailsecret de e-mail.
3. **Beschikbaar:** alles in de app.
4. **Tijdelijk:** de directe links in het dashboard naar GitHub en Cloudflare gebruiken.
5. **Herstel:**
   - maak een nieuw alleen-lezen token met dezelfde minimale rechten en stel het secret opnieuw in;
   - koppel de GitHub-app opnieuw in Cloudflare → Workers Builds.
6. **Herstelpunten:** geen.
7. **Controles:** dashboard *Externe status vernieuwen*; een volgende build.
8. **Toestemming:** het aanmaken, roteren of vervangen van tokens en secrets.

### 13. Verlies van een lokaal ontwikkelapparaat
1. **Vaststellen:** het apparaat is kwijt of defect.
2. **Getroffen:** lokale clones en eventuele lokale sessies.
3. **Beschikbaar:** alles op GitHub en Cloudflare. In de repository staan geen secrets.
4. **Tijdelijk:** geen.
5. **Herstel:**
   - wijzig het wachtwoord van uw GitHub- en Cloudflare-account en trek sessies of tokens van dat apparaat in;
   - meld het apparaat in de app af via Beveiliging → Gekoppelde apparaten;
   - richt een nieuw apparaat in volgens de ontwikkelaarshandleiding.
6. **Herstelpunten:** geen.
7. **Controles:** het beveiligingslogboek op onbekende aanmeldingen.
8. **Toestemming:** secretrotatie.

### 14. Toegang tot de hoofdbeheerder kwijt (pincode)
1. **Vaststellen:** de hoofdbeheerder kan niet inloggen.
2. **Getroffen:** beheerfuncties; medewerkers werken door.
3. **Beschikbaar:** alles.
4. **Tijdelijk:** supervisors met de juiste rechten kunnen de dagelijkse planning voortzetten.
5. **Herstel:** stel `LOGIN_PIN` opnieuw in via Cloudflare → Worker → Settings → Variables (secret). Bij 2FA: gebruik een herstelcode.
6. **Herstelpunten:** geen.
7. **Controles:** inloggen en het beveiligingslogboek.
8. **Toestemming:** dit is uw eigen handeling.

---

## 15. Onafhankelijke back-up: onderzoek en advies

**Huidige situatie.** Alle kopieën staan in hetzelfde Cloudflare-account: D1-herstelpunten, R2-archieven, het opschoningsarchief en D1 Time Travel. Dat beschermt goed tegen fouten in de app en tegen een beschadigde database. Het beschermt **niet** tegen:

- verlies van toegang tot het Cloudflare-account (blokkade, verloren inloggegevens);
- een fout op accountniveau.

**Is een onafhankelijke back-up wenselijk?** Ja, voor de bedrijfsgegevens: planning, diensten en documenten. De gegevens zijn klein; een volledig archief is enkele MB's.

**Haalbare opties.** Geen van deze opties is uitgevoerd; ze vragen allemaal uw toestemming.

| Optie | Hoe | Kosten | Voor- en nadelen |
|---|---|---|---|
| A. Periodieke handmatige download | Back-up & herstel → archief downloaden (bestaand formaat 3, met controlesom) en bewaren op een versleutelde schijf of in uw eigen cloudopslag | geen | eenvoudig, geen nieuwe dienst; afhankelijk van discipline (de dashboardherinnering kan dit ondersteunen) |
| B. Geautomatiseerde export naar eigen opslag | GitHub Actions-workflow die maandelijks een versleuteld archief ophaalt (met een alleen-lezen token) en als artifact of in een privé-opslag bewaart | gratis binnen de GitHub-limieten; geen nieuwe dienst | automatisch; vereist een nieuw token en versleutelingssleutel |
| C. Tweede opslagdienst (bijv. een andere cloud) | Worker schrijft een kopie naar een externe S3-compatibele opslag | mogelijk kosten | volledig onafhankelijk; nieuwe externe dienst en sleutel |

**Advies:** begin met **optie A** (maandelijks, met registratie in het dashboard: *Herstelproef registreren* met verwijzing). Beslis daarna over optie B. Opgenomen als TS-07 in [TECHNISCHE-SCHULD.md](TECHNISCHE-SCHULD.md). Er is geen externe gegevensoverdracht uitgevoerd en er is geen nieuwe opslagdienst aangemaakt.

## 16. Geteste procedures

| Procedure | Getest | Bewijs |
|---|---|---|
| Bedrijfsherstel uit herstelpunt | ja, geïsoleerd (lokaal en Cloudflare-staging, fictieve gegevens) | `tests/business-restore.test.mjs`, [evidence/2026-12-12-business-drill.json](evidence/2026-12-12-business-drill.json) |
| Volledig archief maken en terugzetten | ja, lokaal | `tests/full-backup-restore.test.mjs` |
| D1-export en restore van drilldatabases | ja (16 dec 2026, opschoning) | [opschoning/OPSCHONINGSLOGBOEK.md](opschoning/OPSCHONINGSLOGBOEK.md) |
| Mislukte migratie terugdraaien en herstellen | ja, lokaal | `tests/migrations.test.mjs` |
| Mislukte deployment geblokkeerd door release-check | ja, lokaal (geforceerde fout in generatie geeft exit 1) | release-check, 16 dec 2026 |
| Worker-rollback, D1 Time Travel | niet getest | officiële Cloudflare-functies; niet beproefd om productie niet te raken |
