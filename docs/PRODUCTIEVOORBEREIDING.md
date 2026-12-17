# Productievoorbereiding (P7.10)

**Niets uit dit document is uitgevoerd op `main` of productie.** Dit is het plan en de uitkomst van een lokale proef. Voor uitvoering is uitdrukkelijke toestemming van de eigenaar nodig.

Stand: 17-12-2026.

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

Verschil in Git: staging heeft 166 commits die main niet heeft. Main heeft 40 commits die staging niet heeft. Dat zijn eerder naar productie overgezette onderdelen, zoals de P0-back-upwaakhond, de Nederlandse kalender, tijdelijke functies, het operatoroverzicht en de accountrolkoppeling. Alle tests van staging dekken deze onderdelen ook.

## 2. Lokale integratieproef (16-12-2026, niet gepusht)

In een tijdelijke lokale werkmap (`git worktree`) is `origin/main` samengevoegd met `origin/staging`. Er is **geen branch gepusht**, want ook een push kan een Workers Build starten. Er is niets gepubliceerd.

- Conflicten: `worker.js` (11 blokken), `tests/personnel-planning.test.mjs` (1) en `wrangler.jsonc`.
- **worker.js en de test:** de main-kant van elk conflict blijkt een oudere versie van code die staging verder heeft ontwikkeld. Voorbeelden: `return` zonder `await` in gedelegeerde routes (op staging opgelost, TS-13), de oudere accountpagina en de rechtenberekening zonder cache. De oplossing is daarom de staging-versie.
- **wrangler.jsonc: niet de staging-versie nemen.** De staging-configuratie wijst naar `staging-worker.js` en de test-D1. Een gewone samenvoeging zou productie dus aan testgegevens koppelen. De oplossing is de main-versie aanvullen met alleen de nieuwe bindings: `assets` (HANDBOOKS, `./handboeken/dist`, `run_worker_first`) en `version_metadata` (CF_VERSION_METADATA).
- Uitkomst na oplossing:
  - 575 van 577 Node-tests geslaagd en de D1-migratietest geslaagd.
  - Er waren 2 fouten, beide terecht en vooraf te herstellen:
    1. `APP_VERSION` in de main-`wrangler.jsonc` moet `49.8.0` worden (release-check en `release.test.mjs` controleren dit);
    2. `wrangler.example.jsonc` moet de productiesleutels kennen (`$schema`, `services`, `workers_dev`, `preview_urls`, `compatibility_flags`), of de test moet die als productie-eigen sleutels toestaan.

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
   - Maak een PR van een integratiebranch naar `main`, met de conflictoplossing uit §2.
   - **wrangler.jsonc blijft de productieversie**, met alleen `assets` en `version_metadata` erbij en APP_VERSION `49.8.0`.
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
