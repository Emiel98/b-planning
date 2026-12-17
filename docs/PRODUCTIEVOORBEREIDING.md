# Productievoorbereiding (P7.10)

**Niets uit dit document is uitgevoerd op `main` of productie.** Dit is het plan en de uitkomst van een lokale proef. Voor uitvoering is uitdrukkelijke toestemming van de eigenaar nodig.

Stand: 17-12-2026 (bijgewerkt na de herhaalde integratieproef).

## 1. Uitgangssituatie (alleen-lezen vastgesteld)

| Onderdeel | Productie (`main`) | Staging |
|---|---|---|
| Laatste commit | `0e59976`, 15-12-2026 23:43 (PR #116) | samenvoeging PR #168 en verder |
| Worker | `ploeg-b-planning`, laatste deployment 15-12-2026 22:46 UTC (versie `c88bfdac`), **ongewijzigd** | `ploeg-b-planning-test` |
| Ingang | `worker.js` | `staging-worker.js` (geïsoleerde omgeving) |
| D1 | productie-D1 (`e1eca765…`) | test-D1 (`e7c1ea96…`) |
| R2 | `ploeg-b-backups`, `ploeg-b-documents` | `ploeg-b-backups-test`, `ploeg-b-documents-test` |
| Geheimen (alleen namen) | ADMIN_PASSWORD, GITHUB_STATUS_TOKEN, GOOGLE_MAIL_SECRET, GOOGLE_MAIL_URL, LOGIN_PIN, SESSION_SECRET, VAPID_PRIVATE_KEY | LOGIN_PIN, SESSION_SECRET, VIEWER_PIN |
| Variabelen | APP_VERSION `2026-12-04-centre`, VAPID_PUBLIC_KEY | APP_VERSION `49.8.0-staging`, STAGING_MODE, TEST_DATABASE_ID, CF_ACCOUNT_ID |
| Overige bindings | BROWSER, service STAGING_HEALTH | BROWSER, assets HANDBOOKS, version_metadata |
| Cron | `0 2 * * *`, `*/5 * * * *` | idem |

Verschil in Git (17-12-2026): staging heeft 172 commits die main niet heeft. Main heeft 40 commits die staging niet heeft. Dat zijn eerder naar productie overgezette onderdelen, zoals de P0-back-upwaakhond, de Nederlandse kalender, tijdelijke functies, het operatoroverzicht en de accountrolkoppeling. Alle tests van staging dekken deze onderdelen ook.

## 2. Lokale integratieproef (herhaalbaar, niet gepusht)

De proef is een script: `node scripts/integratie/proef.mjs --browser` (Node 24, vanuit de repository). Het script doet het volgende:

- Het maakt een **tijdelijke lokale werkmap** met `origin/main` en voegt `origin/staging` daarin samen. Er wordt niets gepusht: de lokale branch krijgt een onbruikbaar push-doel, en niets wordt gepubliceerd.
- Het lost conflicten volgens vaste regels op:
  - **wrangler.jsonc**: altijd de main-versie. `scripts/integratie/productieconfig.mjs` vult die alleen aan met `assets` (HANDBOOKS), `version_metadata` (CF_VERSION_METADATA) en `APP_VERSION` uit package.json. Daarna controleert het script de configuratie op alle scheidingseisen (§3a). De stagingconfiguratie wordt nooit overgenomen, ook niet als git geen conflict meldt.
  - **Overige bestanden**: de staging-versie. Per conflict toont het script de regels van main die in staging ontbreken, ter beoordeling.
- Het installeert de afhankelijkheden in de werkmap.
- Het draait alle controles: syntaxis, alle Node-tests (100% vereist: niets mislukt **en niets overgeslagen**), de D1-migratietest, `release-check`, de handboekcontrole en de browsersuite.

**Uitkomst 17-12-2026, 10:09** (main `0e59976` + staging-commit `9410502`, de definitieve code van deze ronde; bewijs: `docs/evidence/integratieproef-2026-12-17.json`):

| Controle | Uitkomst |
|---|---|
| Conflicten | `worker.js` (11 blokken), `tests/personnel-planning.test.mjs` (1), `wrangler.jsonc`. Alle opgelost |
| Productieconfiguratie | In orde: versie 49.8.0, `worker.js`, productie-D1 en -R2, STAGING_HEALTH, compatibility_flags; alleen HANDBOOKS en CF_VERSION_METADATA nieuw |
| Node-tests | **583 geslaagd, 0 mislukt, 0 overgeslagen (100%)** |
| D1-migratietest | OK |
| release-check | geslaagd (Node 24, isolatie, geheimenscan, migratieregistratie, npm run check, D1, npm audit) |
| Handboeken | in orde (7) |
| Browsersuite | 82 schermen (41 per breedte, 390 en 1440 px), geen fouten, synchronisatie geslaagd |

**De twee eerder mislukte tests zijn opgelost:**

1. `APP_VERSION` is nu bij de integratie altijd `49.8.0`, uit package.json. Dit wordt afgedwongen door `productieconfig.mjs` en getest in `tests/production-config.test.mjs`.
2. `wrangler.example.jsonc` bevat nu ook de productie-instellingen `$schema`, `compatibility_flags` en `services`.

De productieconfiguratietests draaien voortaan ook in de samengevoegde productieboom. Daarvoor is er een getest actuele kopie van de stagingconfiguratie. In de eerste proef werden twee tests daar nog overgeslagen.

**Gevonden en opgelost tijdens de proef:** de eerste versie van het script koppelde `node_modules` uit de repository aan de werkmap. `release-check` voert `npm ci` uit en maakte daardoor de testafhankelijkheden van de repository leeg. Het script installeert nu een eigen kopie in de werkmap.

**Beoordeling van de conflicten in worker.js:** 17 regels van main komen, ook na het negeren van witruimte, niet letterlijk voor in staging. Ze zijn allemaal nagelopen. Het zijn oudere versies van code die staging later heeft verbeterd:

- `return` zonder `await` in gedelegeerde routes (TS-13);
- rolrechten zonder de rechtencache;
- de oudere accountpagina;
- de oude berekening van de gewenste bezetting, die staging verving door instellingen per werkzaamheid (commit c7b5118).

De functies zelf staan allemaal in staging; dat is per route en melding nagezocht: tijdelijke functies (create, revoke en legacy-remove), de vervangingsregels voor leidinggevenden, extern overwerk en de diensttaken. Er gaat geen productiefunctie verloren.


## 2b. Compatibiliteit met gegevens in het productieformaat (17-12-2026)

Aanleiding: staging-referentie e1c335d0. Procesbeheer gaf een serverfout (`TypeError: x.after is not iterable`). De productieroutes op staging waren nog opgeslagen in het formaat van P3 (16-12), zonder `after`. De integratieproef van §2 vond dit niet, omdat die alleen met nieuw aangemaakte gegevens werkt.

**Productie** bevat geen procesgegevens: `process-plan.js` bestaat niet op main. Het oude routeformaat komt dus alleen op staging voor.

**Herhaalbare controle:** `node scripts/integratie/compat-oude-data.mjs`. Het script:

1. maakt een tijdelijke werkmap van `origin/main`;
2. laat de eigen testsuite van main databases vullen met fictieve gegevens, precies zoals de productiecode ze opslaat;
3. opent iedere database met de staging-code;
4. laadt als hoofdbeheerder alle GET-routes uit API.md, met en zonder Procesbeheer.

Er wordt niets gepusht.

**Uitkomst 17-12-2026** (main 0e59976, testsuite 437/437; [bewijs](evidence/compat-oude-data-2026-12-17.json)):

| | |
|---|---|
| Databases | 57 |
| Routes | 87 |
| Aanvragen | 10.032 |
| Fouten door het gegevensformaat | 0 |

Twee aanvragen gaven 500 op `/api/bootstrap`. Het ging om één database waarin de systeemstatustest `tasks` bewust onleesbaar maakt. Main geeft op dezelfde database exact dezelfde fout; dit is dus bestaand gedrag bij beschadigde gegevens en geen formaatverschil (zie KNOWN-ISSUES). Op dezelfde database faalde ook `/api/process`. Dat is opgelost: Procesbeheer leest werkzaamheden en dienstinstellingen nu beschermd.

## 3a. Scheiding productie en staging (gecontroleerd 17-12-2026)

Alleen-lezen opgevraagd uit Cloudflare en vergeleken met de configuratie na integratie:

| Onderdeel | Productie nu (Cloudflare) | Productie na integratie (wrangler.jsonc) | Staging (Cloudflare) |
|---|---|---|---|
| Ingang | worker.js | worker.js | staging-worker.js |
| D1 | DB → ploeg-b-planning | ongewijzigd | DB → ploeg-b-planning-test |
| R2 | BACKUPS, DOCUMENTS | ongewijzigd | STAGING_BACKUPS, STAGING_DOCUMENTS (-test) |
| Variabelen | APP_VERSION, VAPID_PUBLIC_KEY | APP_VERSION 49.8.0; VAPID_PUBLIC_KEY blijft via `keep_vars: true` | APP_VERSION, STAGING_MODE, TEST_DATABASE_ID, CF_ACCOUNT_ID |
| Geheimen (alleen namen) | ADMIN_PASSWORD, GITHUB_STATUS_TOKEN, GOOGLE_MAIL_SECRET, GOOGLE_MAIL_URL, LOGIN_PIN, SESSION_SECRET, VAPID_PRIVATE_KEY | ongewijzigd (geheimen staan niet in de configuratie) | LOGIN_PIN, SESSION_SECRET, VIEWER_PIN |
| Service | STAGING_HEALTH → test-Worker | ongewijzigd | geen (getest: staging mag productie niet bereiken) |
| Nieuw | – | assets HANDBOOKS, version_metadata | al aanwezig |
| Publicatie | Workers Builds bij een push naar `main` (laatst 15-12 22:46 UTC, commit 0e59976) | idem | Workers Builds bij een push naar `staging` |

Geen enkele productiebinding wijst naar een stagingbron, en andersom ook niet. Dit wordt getest door `production-bundle.test.mjs`, `staging-isolation.test.mjs` en `production-config.test.mjs`.

## 3. Aandachtspunten

- **Alleen op staging:** het Testcentrum (`/test-centre*`) zit alleen in `staging-worker.js` en komt niet in de productiebundel. Dat wordt getest door `production-bundle.test.mjs` en `staging-isolation.test.mjs`. Ook de fictieve generator en de stagingbanner blijven daar.
- **Databasemigraties:** `migrations.js` heeft 0001 (basisschema, idempotent) en 0002 (een index). Op productie draaien ze **niet automatisch**: de nachtelijke migratie is alleen actief bij `PB_TEST_MODE`. De hoofdbeheerder voert ze uit via Systeemstatus → *Openstaande migraties uitvoeren*. Die knop maakt eerst een herstelpunt.
- **Nieuwe tabellen** (`pb_handbooks`, `pb_handbook_history` en `pb_migrations`) ontstaan bij eerste gebruik. Ze wijzigen geen bestaande tabellen.
- **Bestaande gegevens:** accounts, historische dienstregistraties, afgesloten diensten en vakanties worden door P7 niet omgezet. De nieuwe rechten zijn additief en staan standaard alleen bij de hoofdbeheerder (`handboeken.beheren`). De supervisor-dashboarduitbreiding leest alleen.
- **Geïnstalleerde apps en apparaatkoppelingen:** sessie- en apparaatformaat zijn ongewijzigd. *Laatst gezien* wordt alleen minder vaak geschreven. Passkeys zijn ongewijzigd.
- **Geheimen:** er zijn geen nieuwe geheimen nodig. CF_STATUS_TOKEN (Cloudflare, alleen-lezen) is optioneel voor live Cloudflare-gegevens in het dashboard (TS-08). Aanmaken alleen met toestemming. Op productie staat GITHUB_STATUS_TOKEN al.
- **Handboeken:** het pakket wordt meegeleverd als beschermde asset. Na publicatie publiceert de hoofdbeheerder ze eerst zelf in het Documentencentrum. Tot die tijd zijn ze niet zichtbaar voor anderen.

## 4. Publicatieplan (uit te voeren na toestemming)

1. **Voorbereidende controles**
   - Alle PR's naar staging zijn samengevoegd.
   - Staging Workers Build geslaagd, en `npm run check`, de D1-test, `release-check` (Node 24) en de browsersuites zijn groen.
   - Praktijktesten uit PRAKTIJKTESTEN.md zijn afgetekend.
   - Er is een onderhoudsmoment buiten een dienstwissel gekozen.
2. **Vereiste herstelpunten**
   - Maak in productie via Back-up & herstel een handmatig herstelpunt.
   - Noteer de huidige Worker-versie-ID (`c88bfdac` of nieuwer) voor rollback.
   - Maak een D1 Time Travel-bladwijzer (`wrangler d1 time-travel info`).
3. **Back-upverificatie**
   - Controleer het nieuwe herstelpunt met *Controleren* (digest en dekking).
   - Controleer dat de R2-kopie bestaat (Systeemstatus → R2-back-upopslag).
4. **Veilige samenvoeging**
   - Draai eerst opnieuw `node scripts/integratie/proef.mjs --browser`. Het resultaat moet *ALLES GESLAAGD* zijn.
   - Maak daarna een integratiebranch op dezelfde manier: main + staging, conflicten volgens §2, en `node scripts/integratie/productieconfig.mjs wrangler.jsonc <stagingconfig> --write`. Open een PR naar `main`.
   - **wrangler.jsonc blijft de productieversie**, met alleen `assets` en `version_metadata` erbij en APP_VERSION `49.8.0`.
   - **Let op:** het samenvoegen van de PR naar `main` start Workers Builds en publiceert dus direct naar productie. Doe dit alleen op het gekozen onderhoudsmoment, na stap 2 en 3.
   - Laat de eigenaar beoordelen. Geen force-push.
5. **Databasemigraties**
   - Na publicatie gaat de hoofdbeheerder naar Systeemstatus → Databaseschema en controleert de openstaande migraties (0001 en 0002).
   - Hij voert ze uit met de knop. Die maakt eerst een herstelpunt.
6. **Productiepublicatie** gebeurt via Workers Builds bij de samenvoeging naar `main`, of met `wrangler deploy` door de eigenaar.
7. **Controle na publicatie**
   - `/api/health` geeft 200 en de juiste versie.
   - Aanmelden lukt met iedere rol en anonieme aanvragen worden geweigerd.
   - Systeemstatus: alle controles actueel.
   - Supervisor-dashboard, Mijn dienst en intelligente planning werken op één dienst.
   - Handboeken publiceren werkt.
   - Er komen geen nieuwe fouten in het foutenlogboek.
   - Na een volle werkdag vergelijkt de eigenaar het D1-verbruik met PRESTATIES.md.
8. **Herstel bij problemen**
   - Terug naar de vorige Worker-versie: `wrangler rollback <versie-id>` of het Cloudflare-dashboard.
   - Bij gegevensproblemen: herstel uit het herstelpunt van stap 2 (HERSTELPROCEDURES.md, scenario's 1–3), of D1 Time Travel naar de bladwijzer.
   - De migraties 0001 en 0002 zijn omkeerbaar (`down`).

## 5. Bewust niet gedaan

- Geen push van een integratiebranch, geen PR naar `main` en geen productiedeployment.
- Geen productiemigratie.
- Geen geheimen aangemaakt of gewijzigd.
- Productie-D1 en R2 zijn niet gelezen of beschreven. Alleen de configuratie van de Worker is alleen-lezen opgevraagd.
