# Technische handleiding

Overzicht voor wie de applicatie onderhoudt. Voor storingen en herstel: [BEHEER.md](BEHEER.md) en [BEDRIJFSHERSTEL.md](BEDRIJFSHERSTEL.md). Voor releaseregels: [SECURITY-OPERATIONS.md](../SECURITY-OPERATIONS.md). Voor rechten: [ROLLEN-EN-RECHTEN.md](ROLLEN-EN-RECHTEN.md).

## Architectuur

Eén Cloudflare Worker levert zowel de website als de API. Er is geen aparte frontend-build: de browsercode zit als één string (`PAGE_TEMPLATE`, regel 22) in `worker.js`.

| Bestand | Rol |
|---|---|
| `worker.js` | Entry voor productie. Routes, sessies, rechten, D1-schema en migraties, planner (server), rapporten, push, back-ups. Bevat ook de browserapp. |
| `staging-worker.js` | Entry voor de testomgeving. Weigert te starten bij een verkeerde host, ontbrekende `STAGING_MODE=isolated` of afwijkende `TEST_DATABASE_ID`. Vangt e-mail en push af in `pb_test_events`. |
| `staging-fixtures.js` | Fictieve testgegevens. Nooit importeren in productiecode. |
| `background-jobs.js` | Cron-taken. Onafhankelijke taken lopen allemaal; een fout wordt daarna als vaste foutcode gemeld. |
| `backup-archive.js`, `recovery.js` | Volledige archieven (formaat 3) en het begeleide bedrijfsherstel. |
| `system-status.js` | Monitoring en systeemstatuspagina (alleen eigenaar). |
| `security.js` | TOTP-tweede factor en herstelcodes. |
| `document-centre.js` | Documenten in R2 met leesbevestiging. |
| `production-plan.js`, `production-ui.js` | Productieplanning (alleen staging), zie [PRODUCTIEPLANNING.md](PRODUCTIEPLANNING.md). |
| `report-renderer.js` | Rapporten, gedeeld door Worker en browser. |
| `native-push.js`, `ios-pwa.js`, `mobile-navigation.js`, `date-fields.js` | Android-push (FCM, optioneel), iOS-PWA, mobiele navigatie, Nederlandse datumvelden. |
| `google-mail-relay.gs` | Google Apps Script dat e-mail verstuurt, zie [GOOGLE-MAIL.md](../GOOGLE-MAIL.md). |

### Planner in browser en server

De intelligente personeelsplanning bestaat twee keer: in de browsercode (`PAGE_TEMPLATE`) en in `worker.js` (vanaf `pbServerForecast`). De server gebruikt zijn kopie voor opgeslagen prognoses. Wijzig altijd beide identiek. `tests/forecast-server-parity.test.mjs` voert beide uit op dezelfde gegevens en vergelijkt de uitkomst.

### Dienstcyclus

De cyclus is 10 dagen vanaf 10 november 2026: 2 ochtenddiensten, 2 middagdiensten, 2 nachtdiensten en 4 vrije dagen (`scheduled()` / `scheduledServer()`). Diensttijden staan in de instellingen.

## Cloudflare-bindingen

| Binding | Productie (`wrangler.jsonc` op main) | Staging |
|---|---|---|
| `DB` (D1) | `ploeg-b-planning` | `ploeg-b-planning-test` |
| `BACKUPS` (R2) | `ploeg-b-backups` | via `STAGING_BACKUPS`: `ploeg-b-backups-test` |
| `DOCUMENTS` (R2) | `ploeg-b-documents` | via `STAGING_DOCUMENTS`: `ploeg-b-documents-test` |
| `BROWSER` | PDF-rendering | idem |
| `STAGING_HEALTH` | servicebinding naar de testworker voor monitoring | — |

Crons: `0 2 * * *` (back-up en dagtaken) en `*/5 * * * *` (monitoring). De `wrangler.jsonc` verschilt bewust tussen main en staging; kopieer staging nooit integraal over main.

## Secrets en variabelen

Alleen als Cloudflare-secret instellen, nooit committen.

| Naam | Doel |
|---|---|
| `SESSION_SECRET` | Ondertekening van sessies (minimaal 32 tekens) |
| `LOGIN_PIN` | Noodtoegang hoofdbeheerder (6 cijfers) |
| `VIEWER_PIN` | Verouderd. De Worker weigert alleen te starten als hij gelijk is aan `LOGIN_PIN` |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Web Push |
| `PB_FCM_PROJECT_ID`, `PB_FCM_CLIENT_EMAIL`, `PB_FCM_PRIVATE_KEY` | Android-push via Firebase (optioneel, nu niet ingesteld) |
| `GOOGLE_MAIL_URL`, `GOOGLE_MAIL_SECRET` | E-mailrelay |
| `GITHUB_STATUS_TOKEN` | Optioneel: GitHub-status op de systeemstatuspagina |
| `APP_VERSION` | Variabele, versielabel |
| Staging: `STAGING_MODE`, `TEST_DATABASE_ID` | Isolatie. `PB_TEST_MODE` en `TEST_OUTBOX` zet `staging-worker.js` zelf in de runtime |

## Database

D1 met 75 tabellen (zie [DATABASE.md](DATABASE.md), automatisch gegenereerd). Ze worden bij de eerste aanvraag aangemaakt en aangevuld (`initDb` in `worker.js` en de modules), met `CREATE TABLE IF NOT EXISTS` en `INSERT OR IGNORE`. Genummerde migraties en schemacontrole: [MIGRATIES.md](MIGRATIES.md). Volledige architectuur: [ARCHITECTUUR.md](ARCHITECTUUR.md); API: [API.md](API.md). Planningsgegevens staan als JSON in `planner_data` (sleutels als `people`, `minimum`, `session/<datum>_<dienst>`), met een versienummer voor conflictcontrole. Afgesloten diensten staan in `pb_shift_locks`. Rechten staan in `pb_role_rights` en `pb_right_exceptions`.

Integriteitscontrole: `PRAGMA quick_check` en `PRAGMA foreign_key_check`, plus de query in [P0-MASTER-CHECKLIST.md](P0-MASTER-CHECKLIST.md).

## Ontwikkelen en testen

```
npm ci
npm ci --prefix tests --ignore-scripts
npm run check                                     # syntaxis + alle Node-tests
python -m unittest discover -s tests -p 'test_d1*.py'
node tests/qa-browser.mjs                         # schermproeven, vereist PB_CHROMIUM
node scripts/rights-doc.mjs > docs/ROLLEN-EN-RECHTEN.md   # na elke rechtenwijziging
```

CI (`.github/workflows/system-tests.yml`) draait op Node 24 en voert `npm run check`, de D1-migratietests en `npm audit` uit. Cloudflare voert vóór deployment `scripts/release-check.mjs` uit.

## Werkwijze

Zie [AGENTS.md](../AGENTS.md): nieuwe branch vanaf `origin/staging`, PR naar staging, samenvoegen pas als alle checks slagen, daarna Workers Builds en de actieve versie controleren, en de voortgang vastleggen in `docs/PROGRESS.md`, `docs/TEST-RESULTS.md` en `docs/STAGING-DEPLOYMENTS.md`. Main wordt pas bijgewerkt na volledige acceptatie en expliciete toestemming van de eigenaar.
