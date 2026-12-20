# Architectuur van Ploeg B Planning

Dit document beschrijft de werkelijk geïmplementeerde architectuur (stand 16 december 2026, versie 49.7.0 op staging). Het hoort bij:

- [TECHNISCH.md](TECHNISCH.md): bindingen en secrets;
- [DATABASE.md](DATABASE.md): per tabel, automatisch gegenereerd;
- [API.md](API.md): per route, automatisch gegenereerd;
- [ONTWIKKELAARSHANDLEIDING.md](ONTWIKKELAARSHANDLEIDING.md): werken aan de code;
- [HERSTELPROCEDURES.md](HERSTELPROCEDURES.md): storingen.

Er is geen onderdeel beschreven dat niet in de code bestaat.

## 1. Algemene werking

Ploeg B Planning is één Cloudflare Worker die zowel de webapplicatie als de API levert. Medewerkers openen de app in de browser of als geïnstalleerde PWA; Android gebruikt daarnaast een Trusted Web Activity (map `android/`). Gegevens staan in Cloudflare D1 (SQLite). Herstelpunten en documenten staan in Cloudflare R2. Er is geen aparte server, geen eigen frontend-build en geen externe database.

```mermaid
flowchart LR
  subgraph Gebruikers
    B[Browser / PWA]
    A[Android-app<br/>Trusted Web Activity]
  end
  subgraph Cloudflare-account
    W[Worker<br/>worker.js / staging-worker.js]
    D[(D1<br/>planner_data + pb_* tabellen)]
    R1[(R2 herstelpunten)]
    R2[(R2 documenten)]
    BR[Browser Rendering<br/>PDF]
    C[Cron Triggers<br/>*/5 min en 02:00 UTC]
  end
  subgraph Extern
    GM[Google Apps Script<br/>e-mailrelay]
    WP[Webpush-diensten<br/>van browsers]
    FCM[Firebase FCM<br/>optioneel, niet ingesteld]
    GH[GitHub<br/>broncode, CI, Workers Builds-bron]
  end
  B -- HTTPS --> W
  A -- HTTPS --> W
  W --> D
  W --> R1
  W --> R2
  W --> BR
  C --> W
  W -- rapportages --> GM
  W -- meldingen --> WP
  W -. optioneel .-> FCM
  GH -- push naar staging --> CB[Cloudflare Workers Builds] --> W
  W -. alleen-lezen status, optioneel .-> GH
```

## 2. Omgevingen

| | Productie | Staging |
|---|---|---|
| Worker | `ploeg-b-planning` | `ploeg-b-planning-test` |
| Entry | `worker.js` | `staging-worker.js` (importeert `worker.js`) |
| Branch | `main` (sinds 15 dec 2026 ongewijzigd) | `staging` |
| D1 | `ploeg-b-planning` | `ploeg-b-planning-test` |
| R2 | `ploeg-b-backups`, `ploeg-b-documents` | `ploeg-b-backups-test`, `ploeg-b-documents-test` |
| E-mail/push | echt | afgevangen in `pb_test_events` (simulatie) |
| Testcentrum | bestaat niet | `/test-centre` |

`staging-worker.js` weigert te starten bij een verkeerde host, een ontbrekende `STAGING_MODE=isolated` of een afwijkende `TEST_DATABASE_ID`. `isolatedEnv()` geeft de app alleen de stagingbindingen door, zet `PB_TEST_MODE` en vervangt verzending door `TEST_OUTBOX`. De CI-stap *Verify environment isolation* en `scripts/release-check.mjs` controleren dat staging nooit een productiebinding heeft.

## 3. Frontendstructuur

- De hoofdapplicatie is één HTML-pagina met inline CSS en JavaScript in de JSON-string `PAGE_TEMPLATE` (begin van `worker.js`). Schermen ("views") worden in de browser getekend vanuit één `state`-object.
- Modules die ook in de browser draaien worden geserialiseerd in de pagina meegestuurd: `report-renderer.js`, `process-ui.js`, `production-ui.js`, `date-fields.js` en `mobile-navigation.js`.
- Beheerschermen zijn server-gerenderde pagina's (`<body class="pb-management"><main>`). Voorbeelden: accounts, rollen, beveiliging, back-ups, systeemstatus, instellingen, dashboard en testcentrum. De hoofdapp toont ze ingebed: `PB_MANAGEMENT_PATHS` en `pbRenderManagement()` halen de `<main>` op met de header `X-PB-Embedded` en vangen formulierverzending af.
- Thema: `theme.js` levert tokens, licht/donker/systeem en WCAG-correcties. De donkere stijl wordt vooraf gegenereerd in `theme-dark.generated.js`. `injectTheme()` voegt beide in iedere HTML-pagina in.
- iOS-PWA: `ios-pwa.js`. Serviceworker: `PWA_SW` in `worker.js`; die cachet geen privégegevens.

## 4. Backendstructuur

`worker.js` exporteert `{fetch, scheduled}`. `fetch` doorloopt achtereenvolgens:

1. publieke routes: health, manifest, iconen, serviceworker, inloggen, activeren, apparaatkoppeling, passkeys;
2. sessiecontrole;
3. de routes per functie, als reeks `if(path===…)`-blokken.

Alles staat binnen één `try`; de `catch` zet validatiefouten (`httpStatus` 400/413/415) om in JSON-fouten. Andere fouten krijgen een vaste foutcode in `pb_system_errors` en een referentie voor de gebruiker, zonder stacktrace of geheimen. Gedelegeerde routes worden met `return await` aangeroepen, zodat hun fouten ook in deze `catch` vallen. `tests/route-guard.test.mjs` bewaakt dat.

| Module | Verantwoordelijkheid |
|---|---|
| `worker.js` | routes, sessies, rechten, planner-API, D1-schema (`initDb`), rapporten, push, back-ups, server-planner |
| `staging-worker.js`, `test-centre.js`, `staging-fixtures.js` | alleen staging: isolatie, testcentrum, fictieve gegevens |
| `app-settings.js` | centraal instellingenregister, wijzigen/herstellen/exporteren |
| `admin-dashboard.js` | beheerdersdashboard, waarschuwingen, onderhoudsinformatie |
| `external-status.js` | alleen-lezen GitHub- en Cloudflare-status (optioneel token) |
| `system-status.js` | systeemcontroles, foutenlogboek, schemaweergave |
| `migrations.js`, `schema-manifest.generated.js` | genummerde migraties en schemacontrole |
| `release.js`, `tech-debt.js` | versie/release notes en register technische schuld |
| `process-plan.js`, `process-ui.js` | procesbeheer 2.0 (routes als graaf, berekening, schema) |
| `production-plan.js`, `production-ui.js` | oude productieplanning/Rekenmodule (staging) |
| `report-renderer.js` | rapportages (gedeeld browser/server) |
| `backup-archive.js`, `recovery.js` | archieven (formaat 3) en begeleid bedrijfsherstel |
| `security.js` | TOTP-tweede factor en herstelcodes |
| `document-centre.js` | documenten in R2 met versies en leesbevestiging |
| `handbooks.js` | handboeken: controle en publicatie, online lezen, zoeken, toegang per rol (pakket via binding `HANDBOOKS`) |
| `native-push.js` | Android-push via FCM (alleen met configuratie) |
| `background-jobs.js` | uitvoering van onafhankelijke cron-taken |
| `theme.js`, `ios-pwa.js`, `date-fields.js`, `mobile-navigation.js` | vormgeving en mobiele ondersteuning |

## 5. Authenticatie, accounts, apparaten en sessies

```mermaid
sequenceDiagram
  participant M as Medewerker
  participant W as Worker
  participant D as D1
  M->>W: /activate (activatiecode + nieuwe pincode)
  W->>D: user_accounts (pincode als PBKDF2-hash), pb_devices (apparaattoken-hash)
  W-->>M: apparaatcookie pb_device
  M->>W: /login (pincode) + pb_device
  W->>D: controle pincode, apparaat, rate limit (auth_attempts)
  W-->>M: sessiecookie (HMAC met SESSION_SECRET)
  Note over M,W: Optioneel: passkey (/passkey/*), hoofdbeheerder: TOTP (/mfa)
```

- **Hoofdbeheerder:** inloggen met `LOGIN_PIN` (secret), optioneel met TOTP (`security.js`). In de code is dit `identity.userId===null`.
- **Medewerkers:** een account in `user_accounts` met een rol (`supervisor`, `second`, `operator`). Koppeling aan een persoon in de planning via `person_id`.
- **Apparaten:** koppelen gebeurt met een eenmalige code (`pb_device_codes`, gehasht). Het apparaattoken staat alleen als hash in `pb_devices`.
- **Sessies:** ondertekende cookie, nonce in `active_sessions`. Automatische vergrendeling na inactiviteit; de duur stelt de hoofdbeheerder in.
- **Rate limiting:** `auth_attempts` (inloggen) en `auth_activation_attempts` (activeren).

## 6. Rollen- en rechtensysteem

De rechtencatalogus staat in `worker.js`. Per recht is een standaardlijst van rollen vastgelegd; een lege lijst betekent alleen de hoofdbeheerder. Rolrechten staan in `pb_role_rights`. Persoonlijke uitzonderingen met optionele einddatum staan in `pb_right_exceptions`, tijdelijke functies in `pb_temporary_functions`. `permit(recht)` beslist op de server; de browser verbergt alleen. Gegenereerde overzichten: [ROLLEN-EN-RECHTEN.md](ROLLEN-EN-RECHTEN.md) en de menu's per rol (`scripts/role-menus.mjs`).

## 7. Gegevens en synchronisatie

```mermaid
flowchart TB
  UI[Browser-state] -- PUT /api/... met versienummer --> API
  API -- UPDATE ... WHERE version=? --> PD[(planner_data)]
  PD -- triggers --> SL[(pb_sync_log)]
  UI -- GET delta sinds revisie --> API
  API -- leest pb_sync_log --> UI
  API -- 409 bij verouderde versie --> UI
```

- Planningsgegevens staan als JSON per sleutel in `planner_data`. Voorbeelden: `people`, `tasks`, `minimum`, `settings` en `session/<datum>_<dienst>`. Iedere sleutel heeft een versie; een verouderde schrijfactie geeft 409.
- Afgesloten diensten (`pb_shift_locks`) worden door databasetriggers beschermd tegen wijziging.
- Deltasynchronisatie: triggers schrijven wijzigingen naar `pb_sync_log`, en de browser haalt alleen wijzigingen sinds zijn revisie op. De eerste lading per sessie is volledig (`/api/bootstrap`); zie technische schuld TS-03.

## 8. Bedrijfslogica: waar wordt wat uitgevoerd

| Onderwerp | Plaats | Opmerking |
|---|---|---|
| Ploegencyclus 2-2-2-4 vanaf 10-11-2026 | `scheduled()` (browser), `scheduledServer()` (server) | vast; zie Applicatie-instellingen → Ploegencyclus |
| Intelligente personeelsplanning en prognose | browser (`PAGE_TEMPLATE`) en server (`pbServerForecast`) | pariteit via `tests/forecast-server-parity.test.mjs` |
| Procesbeheer en productieberekeningen | `process-plan.js` (server en browser) | hulpmiddel, geen procesveiligheidsinstructie |
| Rapportages | `report-renderer.js` | gedeeld; PDF via Browser Rendering |
| Diensttijden, leidinggevende uren, vergrendeling, herinnering herstelproef | `app-settings.js` (register), opslag in `planner_data.settings` resp. `pb_security_settings` | door de hoofdbeheerder in te stellen |
| Rechten | catalogus in `worker.js`, opslag `pb_role_rights` | |

## 9. Rapportages, e-mail en push

- **E-mail:** de Worker roept een Google Apps Script-relay aan (`GOOGLE_MAIL_URL`, `GOOGLE_MAIL_SECRET`, zie [GOOGLE-MAIL.md](../GOOGLE-MAIL.md)). Instellingen staan in `pb_report_mail`; status en problemen in `pb_report_jobs` en `pb_report_alerts`.
- **Webpush:** VAPID (`VAPID_*`). Abonnementen staan in `pb_push_subscriptions`, aflevering in `pb_push_deliveries`, met een ontvangstbevestiging via `/api/push/receipt`.
- **Android-push:** `native-push.js`, alleen actief als `PB_FCM_*` is ingesteld. Dat is nu niet zo; de routes antwoorden dan 503.
- Op staging worden alle verzendingen afgevangen.

## 10. Achtergrondtaken (Cron Triggers)

| Cron | Taken (`background-jobs.js` voert ze onafhankelijk uit) |
|---|---|
| `*/5 * * * *` | rechten bijwerken, e-mailtick, dienstchecklist, back-upbewaking, systeemcontroles (zwaar: elke 6 uur) |
| `0 2 * * *` | accounts afstemmen, automatisch herstelpunt naar R2, opschonen synchronisatielog; **alleen staging:** openstaande migraties |

Op staging draait de vijfminutencron alleen de systeemcontroles.

## 11. Back-up en herstel

- Herstelpunten worden dagelijks en handmatig gemaakt (`pbSnapshotCreate`). Ze worden opgeslagen in D1 (`pb_backups`, `pb_backup_values`) en als archief in R2 (`backup-archive.js`, formaat 3, met documenten).
- Bedrijfsherstel (`recovery.js`) zet alleen bedrijfsgegevens terug, nooit accounts, sessies of geheimen. Vooraf wordt een veiligheidskopie *Vóór bedrijfsherstel* gemaakt. Zie [BEDRIJFSHERSTEL.md](BEDRIJFSHERSTEL.md).
- Alle back-ups staan in hetzelfde Cloudflare-account. Zie [HERSTELPROCEDURES.md](HERSTELPROCEDURES.md), §onafhankelijke back-up.

## 12. Beheer: dashboard, instellingen, systeemstatus, testcentrum, documenten

- **Beheerdersdashboard** (`/admin-dashboard`): het centrale overzicht. Het verzamelt bestaande bronnen: systeemcontroles, foutenlogboek, accounts, herstelpunten, schema/migraties, technische schuld en optionele GitHub-/Cloudflare-status.
- **Applicatie-instellingen** (`/app-settings`): de centrale configuratie. Eén register; de opslag blijft bij de bestaande bron.
- **Systeemstatus** (`/system-status`): technische controles, het foutenlogboek, het databaseschema en de migraties.
- **Testcentrum** (`/test-centre`): bestaat alleen in `staging-worker.js`.
- **Documentencentrum**: documenten in R2 met versies en leesbevestigingen (`document-centre.js`). De categorie **Handboeken** wordt gevuld door `handbooks.js`: de bron staat in `handboeken/*.md`, `scripts/handboeken/build.mjs` maakt PDF en online inhoud, het pakket gaat als beschermde statische asset (`assets` met `run_worker_first`, binding `HANDBOOKS`) mee met iedere build en wordt pas zichtbaar na publicatie door de hoofdbeheerder. Versiegeschiedenis leest `release.js`.

## 13. GitHub-integratie

- De broncode staat in GitHub. CI (`.github/workflows/system-tests.yml`) draait bij iedere PR.
- Cloudflare Workers Builds publiceert `staging` automatisch naar de stagingworker en voert vooraf `scripts/release-check.mjs` uit.
- Dependabot opent update-PR's naar `staging`.
- De applicatie leest GitHub alleen-lezen als `GITHUB_STATUS_TOKEN` is ingesteld (`external-status.js`). Zonder token is de status "niet gekoppeld" en werkt de app verder normaal.

## 14. Afhankelijkheden en gezamenlijke uitval

| Uitval van | Gevolg | Blijft werken |
|---|---|---|
| Cloudflare Workers | app onbereikbaar (productie en staging) | niets van de app; gegevens blijven in D1/R2 |
| Cloudflare D1 | inloggen en planning werken niet; foutmelding met referentie | publieke health meldt de storing |
| Cloudflare R2 | geen nieuwe herstelpunten en geen documenten | planning, diensten, inloggen |
| Browser Rendering | geen PDF's | alles behalve PDF |
| Google Apps Script | geen e-mailrapportages (gemeld in dashboard) | alles behalve e-mail |
| Webpushdiensten | geen meldingen | alles behalve push |
| GitHub | geen nieuwe publicaties, CI en dashboardstatus | de draaiende app volledig |

Productie en staging delen het Cloudflare-account en vallen bij een accountbrede storing samen uit. GitHub en Cloudflare zijn onafhankelijk van elkaar.
