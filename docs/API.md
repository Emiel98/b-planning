# API- en routedocumentatie

> Automatisch gegenereerd door `node scripts/api-doc.mjs` uit `worker.js` en `staging-worker.js`. Niet handmatig wijzigen; `tests/api-doc.test.mjs` faalt als dit document achterloopt.

## Algemene regels

- **Authenticatie:** sessiecookie na inloggen met pincode (en apparaatkoppeling of passkey). Zonder geldige sessie geeft de API 401 en een pagina de inlogpagina.
- **Schrijfacties** (POST) vereisen een `Origin`-header van dezelfde site (CSRF-controle, `csrfOK`).
- **Rechten** komen uit de rechtencatalogus (zie [ROLLEN-EN-RECHTEN.md](ROLLEN-EN-RECHTEN.md)). De hoofdbeheerder heeft alle rechten. Een kolom "Alleen hoofdbeheerder" betekent dat de code expliciet `identity.userId===null` eist.
- **Versieconflicten:** opslaan van plannergegevens gebruikt versienummers; een verouderde versie geeft 409 met de actuele gegevens.
- **Foutmeldingen** zijn JSON `{error:"…"}` in het Nederlands; technische details komen alleen als foutcode in het technische logboek (nooit stacktraces of geheimen).
- **Testfuncties** (`/test-centre*`) bestaan alleen in `staging-worker.js` en zijn op productie onbereikbaar.

Methoden en rechten zijn automatisch uit de omringende code afgeleid en dienen als wegwijzer: de code is leidend. Een leeg veld betekent dat er in de directe omgeving geen controle is gevonden (bijvoorbeeld omdat de controle centraal of in een module gebeurt).

Totaal: **134 routes** (4 alleen op staging).

| Route | Functie | Methoden | Rechten | Alleen hoofdbeheerder | CSRF | Bron |
|---|---|---|---|---|---|---|
| `/` | Applicatie (UI-pagina, manifest, iconen, service worker) | GET | — |  |  | `worker.js` |
| `/.well-known/assetlinks.json` | Applicatie (UI-pagina, manifest, iconen, service worker) | — | — |  |  | `worker.js` |
| `/account` | Eigen account (pincode, tweestapsverificatie) | GET | — |  |  | `worker.js` |
| `/account/change` | Eigen account (pincode, tweestapsverificatie) | POST | — |  | ja | `worker.js` |
| `/account/mfa` | Eigen account (pincode, tweestapsverificatie) | POST | — |  | ja | `worker.js` |
| `/account/mfa/*` | Eigen account (pincode, tweestapsverificatie) | — | — |  |  | `worker.js` |
| `/accounts` | Medewerkersaccounts beheren | GET | — | ja |  | `worker.js` |
| `/accounts/*` | Medewerkersaccounts beheren | GET, POST | — | ja | ja | `worker.js` |
| `/accounts/create` | Medewerkersaccounts beheren | — | — |  |  | `worker.js` |
| `/accounts/delete` | Medewerkersaccounts beheren | — | — |  |  | `worker.js` |
| `/accounts/device-code` | Medewerkersaccounts beheren | — | — |  |  | `worker.js` |
| `/accounts/reset` | Medewerkersaccounts beheren | — | — |  |  | `worker.js` |
| `/accounts/role` | Medewerkersaccounts beheren | — | — |  |  | `worker.js` |
| `/accounts/temporary-create` | Medewerkersaccounts beheren | — | — |  |  | `worker.js` |
| `/accounts/temporary-legacy-remove` | Medewerkersaccounts beheren | — | — |  |  | `worker.js` |
| `/accounts/temporary-revoke` | Medewerkersaccounts beheren | — | — |  |  | `worker.js` |
| `/accounts/toggle` | Medewerkersaccounts beheren | — | — |  |  | `worker.js` |
| `/activate` | Account activeren | GET, POST | — |  | ja | `worker.js` |
| `/admin-dashboard` | Beheerdersdashboard | POST | `beheer.dashboard` | ja | ja | `worker.js` |
| `/admin-dashboard/*` | Beheerdersdashboard | POST | `beheer.dashboard` | ja | ja | `worker.js` |
| `/admin-dashboard/alert` | Beheerdersdashboard | — | — |  |  | `worker.js` |
| `/admin-dashboard/layout` | Beheerdersdashboard | — | — |  |  | `worker.js` |
| `/admin-dashboard/refresh-external` | Beheerdersdashboard | — | — |  |  | `worker.js` |
| `/admin-dashboard/restore-test` | Beheerdersdashboard | — | — |  |  | `worker.js` |
| `/api/*` | JSON-API van de planner | GET, PUT | `dienst.bekijken`, `dienst.historisch_wijzigen`, `systeemstatus.controles`, `vakantie.bewerken`, `werkzaamheden.kwalificaties_verwijderen`, `werkzaamheden.toevoegen`, `werkzaamheden.verwijderen`, `werkzaamheden.volgorde` | ja | ja | `worker.js` |
| `/api/access-status` | JSON-API van de planner | GET | — |  |  | `worker.js` |
| `/api/activity` | JSON-API van de planner | POST | — |  | ja | `worker.js` |
| `/api/admin-dashboard` | JSON-API van de planner | POST | `beheer.dashboard` | ja | ja | `worker.js` |
| `/api/bootstrap` | Begintoestand na inloggen | GET | — |  |  | `worker.js` |
| `/api/business-restore` | Bedrijfsherstel (gecontroleerd terugzetten) | — | — |  |  | `worker.js` |
| `/api/documents` | Documentencentrum | — | — |  |  | `worker.js` |
| `/api/documents/*` | Documentencentrum | — | — |  |  | `worker.js` |
| `/api/duty-tasks` | JSON-API van de planner | — | — |  |  | `worker.js` |
| `/api/external-overtime` | Extern overwerk | — | — |  |  | `worker.js` |
| `/api/external-overtime/*` | Extern overwerk | — | — |  |  | `worker.js` |
| `/api/health` | Publieke gezondheidscontrole (geen gegevens) | GET, POST | — |  |  | `worker.js` |
| `/api/mobile-navigation` | JSON-API van de planner | GET, PUT | `mobiele_navigatie.bekijken`, `mobiele_navigatie.bewerken` |  | ja | `worker.js` |
| `/api/native-push/*` | Android-pushkoppeling | — | — |  |  | `worker.js` |
| `/api/native-push/claim` | Android-pushkoppeling | POST | — |  |  | `worker.js` |
| `/api/native-push/pair` | Android-pushkoppeling | — | — |  |  | `worker.js` |
| `/api/native-push/refresh` | Android-pushkoppeling | POST | — |  |  | `worker.js` |
| `/api/native-push/remove` | Android-pushkoppeling | — | — |  |  | `worker.js` |
| `/api/native-push/status` | Android-pushkoppeling | GET, POST | — |  | ja | `worker.js` |
| `/api/native-push/test` | Android-pushkoppeling | — | — |  |  | `worker.js` |
| `/api/notifications/read` | JSON-API van de planner | POST | — |  | ja | `worker.js` |
| `/api/notifications/unread` | JSON-API van de planner | GET | — |  |  | `worker.js` |
| `/api/operators/delete` | JSON-API van de planner | POST | `operators.verwijderen` |  |  | `worker.js` |
| `/api/personnel-forecast` | Personeelsprognose | GET, POST | `planning.prognose`, `planning.prognose_genereren` |  | ja | `worker.js` |
| `/api/personnel-forecast/print` | Personeelsprognose | POST | — |  | ja | `worker.js` |
| `/api/personnel-planning/print` | Personeelsplanning | POST | — |  |  | `worker.js` |
| `/api/process` | Procesbeheer (berekeningen, routes, configuratie) | — | — | ja |  | `worker.js` |
| `/api/production-plan` | Oude productieplanning (Rekenmodule) | — | — |  |  | `worker.js` |
| `/api/push/config` | Webpushmeldingen | GET | — |  |  | `worker.js` |
| `/api/push/deliveries` | Webpushmeldingen | GET | — |  |  | `worker.js` |
| `/api/push/receipt` | Webpushmeldingen | POST | — |  |  | `worker.js` |
| `/api/push/status` | Webpushmeldingen | POST | — |  | ja | `worker.js` |
| `/api/push/subscribe` | Webpushmeldingen | POST | — |  | ja | `worker.js` |
| `/api/push/test` | Webpushmeldingen | POST | — |  | ja | `worker.js` |
| `/api/push/unsubscribe` | Webpushmeldingen | POST | — |  | ja | `worker.js` |
| `/api/release-history` | JSON-API van de planner | GET | — |  |  | `worker.js` |
| `/api/report-history` | JSON-API van de planner | GET, POST | `rapportages.bekijken`, `rapportages.genereren` |  | ja | `worker.js` |
| `/api/report-print-authorize` | JSON-API van de planner | POST | `dienst.bekijken`, `rapportages.eigen_profiel_afdrukken` |  | ja | `worker.js` |
| `/api/report-validation` | JSON-API van de planner | POST | `dienst.bekijken`, `rapportages.bekijken`, `rapportages.genereren` |  | ja | `worker.js` |
| `/api/restore` | Herstelpunten terugzetten | POST | — | ja |  | `worker.js` |
| `/api/roster-free` | JSON-API van de planner | POST | `dienst.bekijken`, `dienst.historisch_wijzigen`, `planning.roostervrij` |  | ja | `worker.js` |
| `/api/roster-free-rules` | JSON-API van de planner | POST | `dienst.bekijken`, `dienst.historisch_wijzigen`, `planning.roostervrij` |  | ja | `worker.js` |
| `/api/session-idle` | JSON-API van de planner | GET | — |  |  | `worker.js` |
| `/api/shift-draft-review/*` | Beoordeling conceptregistraties | GET | `dienst.definitief_afsluiten` | ja | ja | `worker.js` |
| `/api/shift-draft/*` | Conceptregistraties per dienst | GET, PUT | `dienst.bekijken`, `dienst.bewerken`, `dienst.historisch_wijzigen` |  |  | `worker.js` |
| `/api/supervisor-dashboard` | JSON-API van de planner | GET | `diensttaken.all_view`, `documenten.leesstatus`, `productie.proces_bekijken`, `supervisor.dashboard` |  |  | `worker.js` |
| `/api/system-status` | JSON-API van de planner | — | `systeemstatus.bekijken` |  |  | `worker.js` |
| `/api/tasks/rename` | JSON-API van de planner | POST | `werkzaamheden.hernoemen` |  |  | `worker.js` |
| `/api/vacations` | Vakanties en afwezigheid | DELETE, POST | — |  | ja | `worker.js` |
| `/api/vacations/*` | Vakanties en afwezigheid | DELETE, POST | `vakantie.intrekken`, `vakantie.toevoegen` |  | ja | `worker.js` |
| `/app-icon-192.png` | Applicatie (UI-pagina, manifest, iconen, service worker) | — | `dienst.bekijken`, `extern_overwerk.beheren`, `rapportages.afdrukken`, `rapportages.bekijken`, `rapportages.genereren`, `rapportages.overwerk_afdrukken`, `rapportages.rooster_afdrukken`, `rapportages.vakantie_afdrukken`, `rooster.bekijken`, `uren.bekijken`, `vakantie.alle_bekijken` |  |  | `worker.js` |
| `/app-icon-512.png` | Applicatie (UI-pagina, manifest, iconen, service worker) | — | `dienst.bekijken`, `extern_overwerk.beheren`, `rapportages.afdrukken`, `rapportages.bekijken`, `rapportages.genereren`, `rapportages.overwerk_afdrukken`, `rapportages.rooster_afdrukken`, `rapportages.vakantie_afdrukken`, `rooster.bekijken`, `uren.bekijken`, `vakantie.alle_bekijken` |  |  | `worker.js` |
| `/app-icon-maskable-512.png` | Applicatie (UI-pagina, manifest, iconen, service worker) | — | `dienst.bekijken`, `extern_overwerk.beheren`, `rapportages.afdrukken`, `rapportages.bekijken`, `rapportages.genereren`, `rapportages.overwerk_afdrukken`, `rapportages.rooster_afdrukken`, `rapportages.vakantie_afdrukken`, `rooster.bekijken`, `uren.bekijken`, `vakantie.alle_bekijken` |  |  | `worker.js` |
| `/app-settings` | Applicatie-instellingen | POST | `instellingen.centraal_bekijken` | ja | ja | `worker.js` |
| `/app-settings/*` | Applicatie-instellingen | — | `instellingen.centraal_bekijken` | ja |  | `worker.js` |
| `/app-settings/export` | Applicatie-instellingen | — | `instellingen.exporteren` |  |  | `worker.js` |
| `/app-settings/import` | Applicatie-instellingen | — | `instellingen.importeren`, `systeemstatus.bekijken` |  |  | `worker.js` |
| `/app-settings/import/apply` | Applicatie-instellingen | — | `instellingen.importeren` |  |  | `worker.js` |
| `/app-settings/restore` | Applicatie-instellingen | — | `instellingen.centraal_herstellen`, `instellingen.eerdere_herstellen` |  |  | `worker.js` |
| `/app-settings/save` | Applicatie-instellingen | — | `instellingen.centraal_wijzigen` |  |  | `worker.js` |
| `/backups` | Back-up & herstel | GET | `backups.beheren`, `backups.bekijken`, `backups.download` |  |  | `worker.js` |
| `/backups/create` | Back-up & herstel | POST | `backups.beheren` |  | ja | `worker.js` |
| `/backups/download` | Back-up & herstel | GET | `backups.download` |  |  | `worker.js` |
| `/backups/test-warning` | Back-up & herstel | POST | `backups.beheren` |  | ja | `worker.js` |
| `/backups/verify` | Back-up & herstel | GET | `backups.beheren`, `backups.bekijken` | ja |  | `worker.js` |
| `/changes` | Applicatie (UI-pagina, manifest, iconen, service worker) | GET | `audit.bekijken` |  |  | `worker.js` |
| `/device/activate` | Applicatie (UI-pagina, manifest, iconen, service worker) | GET, POST | — |  | ja | `worker.js` |
| `/device/unlink` | Applicatie (UI-pagina, manifest, iconen, service worker) | POST | — |  | ja | `worker.js` |
| `/handbooks` | Applicatie (UI-pagina, manifest, iconen, service worker) | — | — |  |  | `worker.js` |
| `/handbooks/*` | Applicatie (UI-pagina, manifest, iconen, service worker) | — | — |  |  | `worker.js` |
| `/login` | Inloggen | GET, POST | — |  | ja | `worker.js` |
| `/logout` | Uitloggen | — | — |  |  | `worker.js` |
| `/manifest.webmanifest` | Applicatie (UI-pagina, manifest, iconen, service worker) | — | — |  |  | `worker.js` |
| `/menu-order` | Applicatie (UI-pagina, manifest, iconen, service worker) | — | `instellingen.menuvolgorde` |  |  | `worker.js` |
| `/mfa` | Applicatie (UI-pagina, manifest, iconen, service worker) | — | — |  |  | `worker.js` |
| `/my-year` | Applicatie (UI-pagina, manifest, iconen, service worker) | GET | `extern_overwerk.eigen_bekijken`, `uren.eigen_bekijken` |  |  | `worker.js` |
| `/notifications` | Applicatie (UI-pagina, manifest, iconen, service worker) | GET | — |  |  | `worker.js` |
| `/notifications/manage` | Applicatie (UI-pagina, manifest, iconen, service worker) | GET | `meldingen.versturen` |  |  | `worker.js` |
| `/notifications/send` | Applicatie (UI-pagina, manifest, iconen, service worker) | POST | `meldingen.versturen` |  | ja | `worker.js` |
| `/passkey/*` | Passkeys/biometrie | — | — |  |  | `worker.js` |
| `/report-mail` | Automatische rapportages | — | `rapportages.mail` |  |  | `worker.js` |
| `/report-mail/*` | Automatische rapportages | — | `rapportages.mail` |  |  | `worker.js` |
| `/report-mail/code` | Automatische rapportages | — | — |  |  | `worker.js` |
| `/report-mail/save` | Automatische rapportages | — | — |  |  | `worker.js` |
| `/report-mail/test` | Automatische rapportages | — | — |  |  | `worker.js` |
| `/report-mail/verify` | Automatische rapportages | — | — |  |  | `worker.js` |
| `/roles` | Rollen & rechten | GET | `rollen.bekijken` | ja |  | `worker.js` |
| `/roles/check` | Rollen & rechten | GET | `rollen.controle` |  |  | `worker.js` |
| `/roles/exception` | Rollen & rechten | POST | — | ja | ja | `worker.js` |
| `/roles/history` | Rollen & rechten | GET | `rollen.historie` |  |  | `worker.js` |
| `/roles/preview` | Rollen & rechten | GET | `rollen.voorbeeld` |  |  | `worker.js` |
| `/roles/save` | Rollen & rechten | POST | — | ja | ja | `worker.js` |
| `/security` | Beveiliging en apparaten | POST | — | ja | ja | `worker.js` |
| `/security/*` | Beveiliging en apparaten | POST | — | ja | ja | `worker.js` |
| `/security/codes` | Beveiliging en apparaten | GET | — |  |  | `worker.js` |
| `/security/device` | Beveiliging en apparaten | — | — |  |  | `worker.js` |
| `/security/incident` | Beveiliging en apparaten | — | — |  |  | `worker.js` |
| `/security/session` | Beveiliging en apparaten | — | — |  |  | `worker.js` |
| `/security/settings` | Beveiliging en apparaten | — | — |  |  | `worker.js` |
| `/shift-history` | Applicatie (UI-pagina, manifest, iconen, service worker) | GET | `audit.bekijken`, `controle.bekijken` | ja |  | `worker.js` |
| `/shift-lock` | Applicatie (UI-pagina, manifest, iconen, service worker) | POST | `dienst.definitief_afsluiten`, `dienst.heropenen`, `dienst.voortijdig_afsluiten` |  | ja | `worker.js` |
| `/sw.js` | Applicatie (UI-pagina, manifest, iconen, service worker) | — | — |  |  | `worker.js` |
| `/system-status` | Systeemstatus, schema en migraties | — | `systeemstatus.bekijken` |  |  | `worker.js` |
| `/system-status/check` | Systeemstatus, schema en migraties | GET, POST | `systeemstatus.bekijken`, `systeemstatus.controles` |  | ja | `worker.js` |
| `/system-status/migrate` | Systeemstatus, schema en migraties | POST | `systeemstatus.bekijken`, `systeemstatus.controles` | ja | ja | `worker.js` |
| `/system-status/review` | Systeemstatus, schema en migraties | POST | `systeemstatus.bekijken`, `systeemstatus.controles` | ja | ja | `worker.js` |
| `/.well-known/assetlinks.json` | Applicatie (UI-pagina, manifest, iconen, service worker) (staging) | — | — |  |  | `staging-worker.js` |
| `/test-centre` | Testcentrum (alleen staging) (staging) | — | — |  |  | `staging-worker.js` |
| `/test-centre/*` | Testcentrum (alleen staging) (staging) | — | — |  |  | `staging-worker.js` |
| `/test-centre/report.pdf` | Testcentrum (alleen staging) (staging) | GET, POST | — |  | ja | `staging-worker.js` |

## Details per route

Per route: verwachte invoer (formulier-, JSON- en queryvelden die de code leest), uitvoer, foutmeldingen die direct in de route staan, of de route gegevens wijzigt, en de tests die de route aanroepen. Voorbeelden bevatten nooit echte personeelsgegevens, tokens of geheimen.

### `/`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: GET
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: HTML, 303-doorverwijzing
- Wijzigt gegevens: ja
- Foutmeldingen: —
- Tests: geen directe test gevonden

### `/.well-known/assetlinks.json`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `staging-access.test.mjs`

### `/account`

- Functie: Eigen account (pincode, tweestapsverificatie)
- Methoden: GET
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `account-detail.test.mjs`, `account-planning-role.test.mjs`, `api-integration.test.mjs`, `external-status.test.mjs`, `security-runtime.test.mjs`, `settings-navigation.test.mjs`, `shift-close-report-validation.test.mjs`, `smoke.test.mjs`, `staging-integration.test.mjs`, `temporary-functions.test.mjs`

### `/account/change`

- Functie: Eigen account (pincode, tweestapsverificatie)
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON, HTML
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Ongeldige herkomst.`
- Tests: geen directe test gevonden

### `/account/mfa`

- Functie: Eigen account (pincode, tweestapsverificatie)
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: `code`, `pin`
- Uitvoer: JSON, HTML
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Instelling verlopen of te veel pogingen. Begin later opnieuw.`; `403 Ongeldig verzoek.`; `403 Pincode onjuist of te veel pogingen. Probeer later opnieuw.`; `404 Niet gevonden.`; `409 Instelling gewijzigd. Begin opnieuw.`; `409 Tweestapsverificatie is al actief.`
- Tests: `security-runtime.test.mjs`

### `/account/mfa/*`

- Functie: Eigen account (pincode, tweestapsverificatie)
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `security-runtime.test.mjs`

### `/accounts`

- Functie: Medewerkersaccounts beheren
- Methoden: GET
- Bevoegdheid: ingelogde gebruiker of publiek (zie code); alleen hoofdbeheerder
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen toegang.`
- Tests: `account-detail.test.mjs`, `account-planning-role.test.mjs`, `api-integration.test.mjs`, `external-status.test.mjs`, `smoke.test.mjs`, `staging-integration.test.mjs`, `temporary-functions.test.mjs`

### `/accounts/*`

- Functie: Medewerkersaccounts beheren
- Methoden: GET, POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code); alleen hoofdbeheerder
- Invoer: —
- Uitvoer: JSON, HTML
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Alleen beheerder.`; `403 Geen toegang.`; `403 Ongeldige herkomst.`; `404 Account niet gevonden.`
- Tests: `account-detail.test.mjs`, `account-planning-role.test.mjs`, `api-integration.test.mjs`, `external-status.test.mjs`, `smoke.test.mjs`, `staging-integration.test.mjs`, `temporary-functions.test.mjs`

### `/accounts/create`

- Functie: Medewerkersaccounts beheren
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: PDF
- Wijzigt gegevens: ja
- Foutmeldingen: —
- Tests: `staging-integration.test.mjs`

### `/accounts/delete`

- Functie: Medewerkersaccounts beheren
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: ja
- Foutmeldingen: —
- Tests: `api-integration.test.mjs`, `staging-integration.test.mjs`

### `/accounts/device-code`

- Functie: Medewerkersaccounts beheren
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: PDF
- Wijzigt gegevens: ja
- Foutmeldingen: —
- Tests: `smoke.test.mjs`, `staging-integration.test.mjs`

### `/accounts/reset`

- Functie: Medewerkersaccounts beheren
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: PDF
- Wijzigt gegevens: ja
- Foutmeldingen: —
- Tests: `staging-integration.test.mjs`

### `/accounts/role`

- Functie: Medewerkersaccounts beheren
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldige rol.`
- Tests: `account-planning-role.test.mjs`

### `/accounts/temporary-create`

- Functie: Medewerkersaccounts beheren
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: ja
- Foutmeldingen: —
- Tests: `temporary-functions.test.mjs`

### `/accounts/temporary-legacy-remove`

- Functie: Medewerkersaccounts beheren
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: ja
- Foutmeldingen: —
- Tests: geen directe test gevonden

### `/accounts/temporary-revoke`

- Functie: Medewerkersaccounts beheren
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: ja
- Foutmeldingen: —
- Tests: `temporary-functions.test.mjs`

### `/accounts/toggle`

- Functie: Medewerkersaccounts beheren
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: ja
- Foutmeldingen: —
- Tests: `account-planning-role.test.mjs`, `staging-integration.test.mjs`

### `/activate`

- Functie: Account activeren
- Methoden: GET, POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: 303-doorverwijzing, JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Ongeldige herkomst.`
- Tests: `staging-integration.test.mjs`

### `/admin-dashboard`

- Functie: Beheerdersdashboard
- Methoden: POST
- Bevoegdheid: `beheer.dashboard`; alleen hoofdbeheerder
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen recht om het beheerdersdashboard te bekijken.`; `403 Ongeldige herkomst.`
- Tests: `admin-settings.test.mjs`, `concurrency-cold-start.test.mjs`, `maintenance-dashboard.test.mjs`, `staging-external-status.test.mjs`

### `/admin-dashboard/*`

- Functie: Beheerdersdashboard
- Methoden: POST
- Bevoegdheid: `beheer.dashboard`; alleen hoofdbeheerder
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen recht om het beheerdersdashboard te bekijken.`; `403 Ongeldige herkomst.`; `405 Methode niet toegestaan.`
- Tests: `admin-settings.test.mjs`, `maintenance-dashboard.test.mjs`

### `/admin-dashboard/alert`

- Functie: Beheerdersdashboard
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: `id`, `status`
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldige melding of status.`; `403 Alleen de hoofdbeheerder wijzigt de status van waarschuwingen.`; `404 Onbekende actie.`
- Tests: `admin-settings.test.mjs`

### `/admin-dashboard/layout`

- Functie: Beheerdersdashboard
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: `reset`
- Uitvoer: 303-doorverwijzing
- Wijzigt gegevens: ja
- Foutmeldingen: —
- Tests: `admin-settings.test.mjs`

### `/admin-dashboard/refresh-external`

- Functie: Beheerdersdashboard
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Alleen de hoofdbeheerder vernieuwt externe status.`
- Tests: geen directe test gevonden

### `/admin-dashboard/restore-test`

- Functie: Beheerdersdashboard
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: `confirm`, `date`, `reference`
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Vul een geldige datum (niet in de toekomst), een verwijzing en de bevestiging in.`; `403 Alleen de hoofdbeheerder registreert een herstelproef.`
- Tests: `maintenance-dashboard.test.mjs`

### `/api/*`

- Functie: JSON-API van de planner
- Methoden: GET, PUT
- Bevoegdheid: `dienst.bekijken`, `dienst.historisch_wijzigen`, `systeemstatus.controles`, `vakantie.bewerken`, `werkzaamheden.kwalificaties_verwijderen`, `werkzaamheden.toevoegen`, `werkzaamheden.verwijderen`, `werkzaamheden.volgorde`; alleen hoofdbeheerder
- Invoer: —
- Uitvoer: JSON, 303-doorverwijzing, HTML
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Dubbele werkzaamheden.`; `400 Een voorkeur vereist een zelfstandige kwalificatie.`; `400 Onbekende werkzaamheid.`; `400 Ongeldige gegevens.`; `400 Ongeldige sleutel.`; `401 Niet ingelogd.`; `403 Alleen supervisor mag gegevens wijzigen.`; `403 Geen bevoegdheid voor deze instellingenwijziging.`; `403 Geen bevoegdheid voor deze wijziging van werkzaamheden.`; `403 Geen bewerkingsrechten voor dit onderdeel.`; `403 Geen recht om kwalificaties te verwijderen.`; `403 Geen recht voor algemene vakantieopslag.`; `403 Geen toegang tot diensten.`; `403 Je hebt geen recht om historische diensten te wijzigen.`; `403 Verzoek afkomstig van andere website.`; `423 Afgesloten checklist kan niet worden gewijzigd.`
- Tests: `account-detail.test.mjs`, `account-loading.test.mjs`, `account-planning-role.test.mjs`, `admin-settings.test.mjs`, `api-feedback.test.mjs`, `api-integration.test.mjs`, `business-restore.test.mjs`, `concurrency-cold-start.test.mjs`, `cron-d1-usage.test.mjs`, `dashboard-summary.test.mjs`, `delta-sync.test.mjs`, `device-touch.test.mjs`, `external-overtime.test.mjs`, `forecast-api.test.mjs`, `handbooks.test.mjs`, `health-probes.test.mjs`, `leadership-settings-api.test.mjs`, `live-sync-swipe.test.mjs`, `mobile-navigation-api.test.mjs`, `overtime-api.test.mjs`, `planning-policy-api.test.mjs`, `process-api.test.mjs`, `process-compat.test.mjs`, `production-plan.test.mjs`, `report-history.test.mjs`, `report-print-access.test.mjs`, `rights-cache.test.mjs`, `rights-lifecycle.test.mjs`, `rights-matrix.test.mjs`, `role-rights-seed.test.mjs`, `roster-free.test.mjs`, `route-access-matrix.test.mjs`, `route-guard.test.mjs`, `security-runtime.test.mjs`, `shared-shift-draft.test.mjs`, `shift-close-report-validation.test.mjs`, `smoke.test.mjs`, `staging-external-status.test.mjs`, `staging-integration.test.mjs`, `sync-idle.test.mjs`, `sync-revision.test.mjs`, `system-status.test.mjs`, `temporary-functions.test.mjs`, `training-task.test.mjs`, `vacation-edit.test.mjs`, `web-push-browser.test.mjs`

### `/api/access-status`

- Functie: JSON-API van de planner
- Methoden: GET
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `concurrency-cold-start.test.mjs`, `role-rights-seed.test.mjs`, `temporary-functions.test.mjs`

### `/api/activity`

- Functie: JSON-API van de planner
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Ongeldige herkomst.`
- Tests: geen directe test gevonden

### `/api/admin-dashboard`

- Functie: JSON-API van de planner
- Methoden: POST
- Bevoegdheid: `beheer.dashboard`; alleen hoofdbeheerder
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen recht om het beheerdersdashboard te bekijken.`; `403 Ongeldige herkomst.`
- Tests: `admin-settings.test.mjs`, `process-compat.test.mjs`, `rights-matrix.test.mjs`, `staging-external-status.test.mjs`

### `/api/bootstrap`

- Functie: Begintoestand na inloggen
- Methoden: GET
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `account-detail.test.mjs`, `account-loading.test.mjs`, `account-planning-role.test.mjs`, `admin-settings.test.mjs`, `api-integration.test.mjs`, `concurrency-cold-start.test.mjs`, `cron-d1-usage.test.mjs`, `delta-sync.test.mjs`, `forecast-api.test.mjs`, `leadership-settings-api.test.mjs`, `live-sync-swipe.test.mjs`, `overtime-api.test.mjs`, `planning-policy-api.test.mjs`, `process-api.test.mjs`, `production-plan.test.mjs`, `report-print-access.test.mjs`, `rights-cache.test.mjs`, `rights-lifecycle.test.mjs`, `rights-matrix.test.mjs`, `roster-free.test.mjs`, `route-access-matrix.test.mjs`, `security-runtime.test.mjs`, `shared-shift-draft.test.mjs`, `staging-integration.test.mjs`, `sync-idle.test.mjs`, `sync-revision.test.mjs`, `system-status.test.mjs`, `temporary-functions.test.mjs`, `vacation-edit.test.mjs`

### `/api/business-restore`

- Functie: Bedrijfsherstel (gecontroleerd terugzetten)
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `business-restore.test.mjs`, `rights-lifecycle.test.mjs`, `route-access-matrix.test.mjs`

### `/api/documents`

- Functie: Documentencentrum
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `handbooks.test.mjs`, `rights-matrix.test.mjs`, `route-access-matrix.test.mjs`, `staging-integration.test.mjs`

### `/api/documents/*`

- Functie: Documentencentrum
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `handbooks.test.mjs`, `rights-matrix.test.mjs`, `route-access-matrix.test.mjs`, `staging-integration.test.mjs`

### `/api/duty-tasks`

- Functie: JSON-API van de planner
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: geen directe test gevonden

### `/api/external-overtime`

- Functie: Extern overwerk
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `external-overtime.test.mjs`, `overtime-api.test.mjs`, `rights-matrix.test.mjs`, `route-access-matrix.test.mjs`

### `/api/external-overtime/*`

- Functie: Extern overwerk
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `external-overtime.test.mjs`, `route-access-matrix.test.mjs`

### `/api/health`

- Functie: Publieke gezondheidscontrole (geen gegevens)
- Methoden: GET, POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON, HTML
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `400 Ongeldig verzoek.`; `405 Methode niet toegestaan.`; `413 Verzoek te groot.`; `503 Android-push nog niet geconfigureerd.`
- Tests: `health-probes.test.mjs`, `staging-integration.test.mjs`, `system-status.test.mjs`

### `/api/mobile-navigation`

- Functie: JSON-API van de planner
- Methoden: GET, PUT
- Bevoegdheid: `mobiele_navigatie.bekijken`, `mobiele_navigatie.bewerken`
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldige invoer.`; `400 Ongeldige snelkoppelingen.`; `403 Alleen supervisor mag gegevens wijzigen.`; `403 Geen toegang.`
- Tests: `concurrency-cold-start.test.mjs`, `mobile-navigation-api.test.mjs`, `rights-lifecycle.test.mjs`

### `/api/native-push/*`

- Functie: Android-pushkoppeling
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen gekoppeld persoonlijk apparaat.`
- Tests: `route-guard.test.mjs`, `smoke.test.mjs`, `staging-integration.test.mjs`, `web-push-browser.test.mjs`

### `/api/native-push/claim`

- Functie: Android-pushkoppeling
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `400 Ongeldig verzoek.`; `413 Verzoek te groot.`; `503 Android-push nog niet geconfigureerd.`
- Tests: `route-guard.test.mjs`

### `/api/native-push/pair`

- Functie: Android-pushkoppeling
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: geen directe test gevonden

### `/api/native-push/refresh`

- Functie: Android-pushkoppeling
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `400 Ongeldig verzoek.`; `413 Verzoek te groot.`; `503 Android-push nog niet geconfigureerd.`
- Tests: `route-guard.test.mjs`

### `/api/native-push/remove`

- Functie: Android-pushkoppeling
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `503 Android-push nog niet geconfigureerd.`
- Tests: geen directe test gevonden

### `/api/native-push/status`

- Functie: Android-pushkoppeling
- Methoden: GET, POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen toegang.`
- Tests: `smoke.test.mjs`, `web-push-browser.test.mjs`

### `/api/native-push/test`

- Functie: Android-pushkoppeling
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Koppel eerst de Android-app.`; `404 Onbekende actie.`; `429 Je kunt iedere 30 seconden een testmelding sturen.`
- Tests: geen directe test gevonden

### `/api/notifications/read`

- Functie: JSON-API van de planner
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: `through`
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldig berichtnummer.`; `403 Geen toegang.`
- Tests: geen directe test gevonden

### `/api/notifications/unread`

- Functie: JSON-API van de planner
- Methoden: GET
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `concurrency-cold-start.test.mjs`, `device-touch.test.mjs`

### `/api/operators/delete`

- Functie: JSON-API van de planner
- Methoden: POST
- Bevoegdheid: `operators.verwijderen`
- Invoer: `id`, `name`
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 De bijgewerkte operatorlijst is ongeldig.`; `400 Ongeldige operatorgegevens.`; `403 Geen recht om operators te verwijderen.`; `404 Deze operator bestaat niet meer. Vernieuw de pagina.`; `404 Operators niet gevonden.`; `409 De naam van de operator is gewijzigd. Vernieuw de pagina.`; `409 Operators zijn ondertussen gewijzigd. Vernieuw de pagina.`; `500 De operatorlijst kan niet worden gelezen.`; `500 Ongeldige operatorlijst.`
- Tests: `route-access-matrix.test.mjs`

### `/api/personnel-forecast`

- Functie: Personeelsprognose
- Methoden: GET, POST
- Bevoegdheid: `planning.prognose`, `planning.prognose_genereren`
- Invoer: `history`, `id`
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldige prognose.`; `400 Ongeldige prognoseperiode.`; `403 Geen recht om prognose op te slaan.`; `403 Geen toegang tot personeelsprognose.`; `404 Deze prognose is niet meer bewaard.`; `405 Methode niet toegestaan.`; `413 Prognose te groot.`
- Tests: `forecast-api.test.mjs`, `process-compat.test.mjs`, `production-plan.test.mjs`, `rights-cache.test.mjs`, `rights-lifecycle.test.mjs`, `rights-matrix.test.mjs`, `route-access-matrix.test.mjs`, `route-guard.test.mjs`

### `/api/personnel-forecast/print`

- Functie: Personeelsprognose
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: `generatedAt`
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `400 Prognoseversie ontbreekt.`; `403 Geen afdrukrechten voor dit overzicht.`; `405 Methode niet toegestaan.`; `409 De prognose is vervangen. Open de actuele prognose opnieuw.`
- Tests: `route-access-matrix.test.mjs`, `route-guard.test.mjs`

### `/api/personnel-planning/print`

- Functie: Personeelsplanning
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `405 Methode niet toegestaan.`
- Tests: `forecast-api.test.mjs`, `route-access-matrix.test.mjs`, `route-guard.test.mjs`

### `/api/process`

- Functie: Procesbeheer (berekeningen, routes, configuratie)
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code); alleen hoofdbeheerder
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `concurrency-cold-start.test.mjs`, `dashboard-summary.test.mjs`, `process-api.test.mjs`, `process-compat.test.mjs`, `rights-matrix.test.mjs`, `staging-integration.test.mjs`

### `/api/production-plan`

- Functie: Oude productieplanning (Rekenmodule)
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `production-plan.test.mjs`, `route-access-matrix.test.mjs`

### `/api/push/config`

- Functie: Webpushmeldingen
- Methoden: GET
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `api-integration.test.mjs`, `smoke.test.mjs`, `web-push-browser.test.mjs`

### `/api/push/deliveries`

- Functie: Webpushmeldingen
- Methoden: GET
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `smoke.test.mjs`

### `/api/push/receipt`

- Functie: Webpushmeldingen
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldig ontvangstbewijs.`
- Tests: `staging-integration.test.mjs`

### `/api/push/status`

- Functie: Webpushmeldingen
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: `endpoint`
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen gekoppeld persoonlijk apparaat.`
- Tests: `smoke.test.mjs`

### `/api/push/subscribe`

- Functie: Webpushmeldingen
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Maximaal 15 apparaten per account.`; `400 Onbekende pushprovider.`; `400 Ongeldige apparaatregistratie.`; `400 Ongeldige push-URL.`; `400 Ongeldige pushsleutels.`; `403 Geen gekoppeld persoonlijk apparaat.`; `409 Dit abonnement hoort bij een ander apparaat. Vernieuw de browserregistratie.`; `503 Pushmeldingen zijn nog niet geconfigureerd.`
- Tests: `smoke.test.mjs`

### `/api/push/test`

- Functie: Webpushmeldingen
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Dit apparaat is nog niet geregistreerd. Schakel pushmeldingen eerst in.`; `400 Geen geldig pushabonnement op dit apparaat.`; `403 Log in met je persoonlijke account op een gekoppeld apparaat.`; `429 Je kunt iedere 30 seconden een testmelding sturen.`; `503 De pushsleutels ontbreken.`
- Tests: `smoke.test.mjs`

### `/api/push/unsubscribe`

- Functie: Webpushmeldingen
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldige registratie.`; `403 Geen persoonlijke toegang.`
- Tests: `smoke.test.mjs`

### `/api/release-history`

- Functie: JSON-API van de planner
- Methoden: GET
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `concurrency-cold-start.test.mjs`, `staging-integration.test.mjs`

### `/api/report-history`

- Functie: JSON-API van de planner
- Methoden: GET, POST
- Bevoegdheid: `rapportages.bekijken`, `rapportages.genereren`
- Invoer: —
- Uitvoer: JSON, PDF
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldige actie`; `400 Ongeldige rapportagegegevens`; `400 Ongeldige rapportageverwijzing`; `403 Afdruk hoort bij een andere sessie.`; `403 Geen afdrukrecht voor dit rapport.`; `403 Geen toegang`
- Tests: `api-integration.test.mjs`, `report-history.test.mjs`, `report-print-access.test.mjs`, `rights-matrix.test.mjs`, `route-access-matrix.test.mjs`

### `/api/report-print-authorize`

- Functie: JSON-API van de planner
- Methoden: POST
- Bevoegdheid: `dienst.bekijken`, `rapportages.eigen_profiel_afdrukken`
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen afdrukrecht voor dit overzicht.`; `403 Geen toegang.`
- Tests: `report-print-access.test.mjs`, `route-access-matrix.test.mjs`

### `/api/report-validation`

- Functie: JSON-API van de planner
- Methoden: POST
- Bevoegdheid: `dienst.bekijken`, `rapportages.bekijken`, `rapportages.genereren`
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `400 Ongeldige selectie`; `403 Geen toegang`
- Tests: `report-history.test.mjs`, `route-access-matrix.test.mjs`, `shift-close-report-validation.test.mjs`, `staging-integration.test.mjs`

### `/api/restore`

- Functie: Herstelpunten terugzetten
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code); alleen hoofdbeheerder
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Alleen beheerder.`
- Tests: `route-access-matrix.test.mjs`, `staging-integration.test.mjs`

### `/api/roster-free`

- Functie: JSON-API van de planner
- Methoden: POST
- Bevoegdheid: `dienst.bekijken`, `dienst.historisch_wijzigen`, `planning.roostervrij`
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Medewerker is op deze datum niet in dienst.`; `400 Ongeldige gegevens.`; `400 Op deze datum heeft ploeg B geen dienst.`; `400 Te veel roostervrije diensten voor deze medewerker.`; `403 Geen recht om historische diensten te wijzigen.`; `403 Geen recht om roostervrije diensten in te stellen.`; `403 Ongeldige herkomst.`; `409 Medewerkersgegevens zijn intussen gewijzigd. Vernieuw de pagina.`; `423 Dienst definitief afgesloten.`
- Tests: `roster-free.test.mjs`

### `/api/roster-free-rules`

- Functie: JSON-API van de planner
- Methoden: POST
- Bevoegdheid: `dienst.bekijken`, `dienst.historisch_wijzigen`, `planning.roostervrij`
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `400 Kies een dienst, eerste of laatste, en een geldige periode.`; `400 Maximaal 10 vaste regels per medewerker.`; `400 Medewerker niet gevonden.`; `400 Ongeldige gegevens.`; `403 Geen recht om historische diensten te wijzigen.`; `403 Geen recht om roostervrije diensten in te stellen.`; `403 Ongeldige herkomst.`; `409 Deze vaste regel bestaat al voor deze periode.`; `409 Medewerkersgegevens zijn intussen gewijzigd. Vernieuw de pagina.`; `409 Vaste regel niet gevonden. Vernieuw de pagina.`
- Tests: `roster-free.test.mjs`

### `/api/session-idle`

- Functie: JSON-API van de planner
- Methoden: GET
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `concurrency-cold-start.test.mjs`

### `/api/shift-draft-review/*`

- Functie: Beoordeling conceptregistraties
- Methoden: GET
- Bevoegdheid: `dienst.definitief_afsluiten`; alleen hoofdbeheerder
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldige dienst.`; `403 Alleen de beheerder kan dienstconcepten beoordelen.`; `403 Ongeldige herkomst.`; `409 Concept is tussentijds gewijzigd; niets verwijderd. Open de controle opnieuw.`; `409 Concept of gepubliceerde dienst gewijzigd. Open de controle opnieuw.`
- Tests: `route-access-matrix.test.mjs`, `shared-shift-draft.test.mjs`, `staging-integration.test.mjs`

### `/api/shift-draft/*`

- Functie: Conceptregistraties per dienst
- Methoden: GET, PUT
- Bevoegdheid: `dienst.bekijken`, `dienst.bewerken`, `dienst.historisch_wijzigen`
- Invoer: `rev`, `v`
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldig concept.`; `400 Ongeldige dienst.`; `403 Geen bewerkingsrechten.`; `403 Geen recht om historische diensten te wijzigen.`; `409 Conceptversie ontbreekt. Vernieuw de applicatie.`; `423 Dienst definitief afgesloten.`
- Tests: `shared-shift-draft.test.mjs`

### `/api/supervisor-dashboard`

- Functie: JSON-API van de planner
- Methoden: GET
- Bevoegdheid: `diensttaken.all_view`, `documenten.leesstatus`, `productie.proces_bekijken`, `supervisor.dashboard`
- Invoer: `date`
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen toegang tot het supervisor-dashboard.`
- Tests: `concurrency-cold-start.test.mjs`, `dashboard-summary.test.mjs`, `process-compat.test.mjs`, `rights-matrix.test.mjs`, `route-access-matrix.test.mjs`, `staging-integration.test.mjs`

### `/api/system-status`

- Functie: JSON-API van de planner
- Methoden: niet expliciet beperkt
- Bevoegdheid: `systeemstatus.bekijken`
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen recht om systeemstatus te bekijken.`
- Tests: `rights-matrix.test.mjs`, `route-access-matrix.test.mjs`, `system-status.test.mjs`

### `/api/tasks/rename`

- Functie: JSON-API van de planner
- Methoden: POST
- Bevoegdheid: `werkzaamheden.hernoemen`
- Invoer: `name`, `old`
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Geen rechten.`
- Tests: `rights-lifecycle.test.mjs`, `route-access-matrix.test.mjs`, `staging-integration.test.mjs`

### `/api/vacations`

- Functie: Vakanties en afwezigheid
- Methoden: DELETE, POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: `end`, `hours`, `personId`, `start`, `versions`
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `400 De verlofperiode valt buiten de dienstverbandperiode.`; `400 Maximaal 180 dagen per vakantieperiode.`; `400 Ongeldige periode of uren.`; `400 Selecteer een actieve operator.`; `403 Geen rechten voor deze vakantieactie.`; `403 Ongeldige herkomst.`; `409 Planning is tussentijds gewijzigd. Vernieuw de pagina en probeer opnieuw.`
- Tests: `api-integration.test.mjs`, `forecast-api.test.mjs`, `rights-lifecycle.test.mjs`, `route-access-matrix.test.mjs`, `staging-integration.test.mjs`, `vacation-edit.test.mjs`

### `/api/vacations/*`

- Functie: Vakanties en afwezigheid
- Methoden: DELETE, POST
- Bevoegdheid: `vakantie.intrekken`, `vakantie.toevoegen`
- Invoer: `end`, `exclude`, `hours`, `personId`, `start`, `versions`
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `400 De verlofperiode valt buiten de dienstverbandperiode.`; `400 Er blijft geen verlofdienst over. Gebruik Intrekken om de hele vakantie te verwijderen.`; `400 Maximaal 180 dagen per vakantieperiode.`; `400 Ongeldige periode of uren.`; `400 Operator niet gevonden.`; `400 Selecteer een actieve operator.`; `403 Geen rechten om vakanties aan te passen.`; `403 Geen rechten voor deze vakantieactie.`; `403 Ongeldige herkomst.`; `404 Vakantie niet gevonden.`; `409 Planning is tussentijds gewijzigd. Vernieuw de pagina en probeer opnieuw.`
- Tests: `api-integration.test.mjs`, `staging-integration.test.mjs`, `vacation-edit.test.mjs`

### `/app-icon-192.png`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: niet expliciet beperkt
- Bevoegdheid: `dienst.bekijken`, `extern_overwerk.beheren`, `rapportages.afdrukken`, `rapportages.bekijken`, `rapportages.genereren`, `rapportages.overwerk_afdrukken`, `rapportages.rooster_afdrukken`, `rapportages.vakantie_afdrukken`, `rooster.bekijken`, `uren.bekijken`, `vakantie.alle_bekijken`
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: geen directe test gevonden

### `/app-icon-512.png`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: niet expliciet beperkt
- Bevoegdheid: `dienst.bekijken`, `extern_overwerk.beheren`, `rapportages.afdrukken`, `rapportages.bekijken`, `rapportages.genereren`, `rapportages.overwerk_afdrukken`, `rapportages.rooster_afdrukken`, `rapportages.vakantie_afdrukken`, `rooster.bekijken`, `uren.bekijken`, `vakantie.alle_bekijken`
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: geen directe test gevonden

### `/app-icon-maskable-512.png`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: niet expliciet beperkt
- Bevoegdheid: `dienst.bekijken`, `extern_overwerk.beheren`, `rapportages.afdrukken`, `rapportages.bekijken`, `rapportages.genereren`, `rapportages.overwerk_afdrukken`, `rapportages.rooster_afdrukken`, `rapportages.vakantie_afdrukken`, `rooster.bekijken`, `uren.bekijken`, `vakantie.alle_bekijken`
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: geen directe test gevonden

### `/app-settings`

- Functie: Applicatie-instellingen
- Methoden: POST
- Bevoegdheid: `instellingen.centraal_bekijken`; alleen hoofdbeheerder
- Invoer: `cat`, `open`, `q`, `reason`, `saved`
- Uitvoer: JSON, HTML
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Geen recht om het instellingenbeheer te bekijken.`; `403 Geen toegang.`
- Tests: `admin-settings.test.mjs`, `maintenance-dashboard.test.mjs`

### `/app-settings/*`

- Functie: Applicatie-instellingen
- Methoden: niet expliciet beperkt
- Bevoegdheid: `instellingen.centraal_bekijken`; alleen hoofdbeheerder
- Invoer: `cat`, `open`, `q`
- Uitvoer: JSON, HTML
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen recht om het instellingenbeheer te bekijken.`
- Tests: `admin-settings.test.mjs`, `maintenance-dashboard.test.mjs`

### `/app-settings/export`

- Functie: Applicatie-instellingen
- Methoden: niet expliciet beperkt
- Bevoegdheid: `instellingen.exporteren`
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Geen recht om instellingen te exporteren.`
- Tests: `admin-settings.test.mjs`

### `/app-settings/import`

- Functie: Applicatie-instellingen
- Methoden: niet expliciet beperkt
- Bevoegdheid: `instellingen.importeren`, `systeemstatus.bekijken`
- Invoer: `confirm`, `json`
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Geen recht om instellingen te importeren.`; `403 Geen recht om systeemstatus te bekijken.`; `404 Onbekende actie.`
- Tests: `admin-settings.test.mjs`

### `/app-settings/import/apply`

- Functie: Applicatie-instellingen
- Methoden: niet expliciet beperkt
- Bevoegdheid: `instellingen.importeren`
- Invoer: `json`
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen recht om instellingen te importeren.`
- Tests: `admin-settings.test.mjs`

### `/app-settings/restore`

- Functie: Applicatie-instellingen
- Methoden: niet expliciet beperkt
- Bevoegdheid: `instellingen.centraal_herstellen`, `instellingen.eerdere_herstellen`
- Invoer: `confirm`, `setting`, `target`
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen recht om een eerdere waarde terug te zetten.`; `403 Geen recht om naar de standaardwaarde terug te zetten.`
- Tests: `admin-settings.test.mjs`

### `/app-settings/save`

- Functie: Applicatie-instellingen
- Methoden: niet expliciet beperkt
- Bevoegdheid: `instellingen.centraal_wijzigen`
- Invoer: `confirm`, `setting`, `value`
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen recht om instellingen te wijzigen.`
- Tests: `admin-settings.test.mjs`, `maintenance-dashboard.test.mjs`

### `/backups`

- Functie: Back-up & herstel
- Methoden: GET
- Bevoegdheid: `backups.beheren`, `backups.bekijken`, `backups.download`
- Invoer: —
- Uitvoer: JSON, HTML
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen toegang.`
- Tests: `backup-dialog.test.mjs`, `route-guard.test.mjs`, `smoke.test.mjs`, `staging-integration.test.mjs`

### `/backups/create`

- Functie: Back-up & herstel
- Methoden: POST
- Bevoegdheid: `backups.beheren`
- Invoer: —
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Geen toegang.`
- Tests: `route-guard.test.mjs`, `staging-integration.test.mjs`

### `/backups/download`

- Functie: Back-up & herstel
- Methoden: GET
- Bevoegdheid: `backups.download`
- Invoer: `id`
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `400 Ongeldig ID.`; `403 Geen toegang.`; `404 Niet gevonden.`
- Tests: `staging-integration.test.mjs`

### `/backups/test-warning`

- Functie: Back-up & herstel
- Methoden: POST
- Bevoegdheid: `backups.beheren`
- Invoer: —
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen toegang.`
- Tests: geen directe test gevonden

### `/backups/verify`

- Functie: Back-up & herstel
- Methoden: GET
- Bevoegdheid: `backups.beheren`, `backups.bekijken`; alleen hoofdbeheerder
- Invoer: `id`
- Uitvoer: JSON, HTML, 303-doorverwijzing
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `400 Ongeldig ID.`; `403 Geen toegang.`; `404 Niet gevonden.`
- Tests: `backup-dialog.test.mjs`

### `/changes`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: GET
- Bevoegdheid: `audit.bekijken`
- Invoer: `date`, `shift`, `test`
- Uitvoer: 303-doorverwijzing, JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `400 Ongeldige filters.`; `403 Geen toegang.`
- Tests: `smoke.test.mjs`, `staging-integration.test.mjs`

### `/device/activate`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: GET, POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: `code`, `pin`
- Uitvoer: 303-doorverwijzing, JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Ongeldige herkomst.`
- Tests: `smoke.test.mjs`, `staging-integration.test.mjs`

### `/device/unlink`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Ongeldige herkomst.`
- Tests: `smoke.test.mjs`

### `/handbooks`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON, HTML, 303-doorverwijzing
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `405 Methode niet toegestaan.`
- Tests: `handbooks.test.mjs`

### `/handbooks/*`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON, HTML, 303-doorverwijzing
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `405 Methode niet toegestaan.`
- Tests: `handbooks.test.mjs`

### `/login`

- Functie: Inloggen
- Methoden: GET, POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: `pin`
- Uitvoer: HTML, JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Ongeldige herkomst.`
- Tests: `api-integration.test.mjs`, `backup-dialog.test.mjs`, `business-restore.test.mjs`, `concurrency-cold-start.test.mjs`, `login-rate-limit.test.mjs`, `role-rights-seed.test.mjs`, `security-runtime.test.mjs`, `staging-external-status.test.mjs`, `staging-integration.test.mjs`

### `/logout`

- Functie: Uitloggen
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: ja
- Foutmeldingen: —
- Tests: `route-guard.test.mjs`, `settings-navigation.test.mjs`, `smoke.test.mjs`

### `/manifest.webmanifest`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `ios-pwa.test.mjs`

### `/menu-order`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: niet expliciet beperkt
- Bevoegdheid: `instellingen.menuvolgorde`
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: geen directe test gevonden

### `/mfa`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `security-runtime.test.mjs`

### `/my-year`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: GET
- Bevoegdheid: `extern_overwerk.eigen_bekijken`, `uren.eigen_bekijken`
- Invoer: `year`
- Uitvoer: JSON, HTML
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `400 Ongeldig jaar.`; `403 Je hebt geen recht om je eigen urenoverzicht te bekijken.`; `409 Naam komt meermaals voor. Laat de hoofdbeheerder de medewerkerskoppeling controleren.`
- Tests: `mobile-navigation.test.mjs`, `overtime-api.test.mjs`, `smoke.test.mjs`, `staging-integration.test.mjs`

### `/notifications`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: GET
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: HTML
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `management-notifications.test.mjs`, `mobile-navigation.test.mjs`, `overtime-api.test.mjs`, `settings-navigation.test.mjs`, `smoke.test.mjs`, `staging-integration.test.mjs`, `web-push-browser.test.mjs`

### `/notifications/manage`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: GET
- Bevoegdheid: `meldingen.versturen`
- Invoer: `sent`
- Uitvoer: JSON, HTML
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Alleen supervisors kunnen meldingen versturen.`
- Tests: `management-notifications.test.mjs`, `smoke.test.mjs`, `staging-integration.test.mjs`

### `/notifications/send`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: POST
- Bevoegdheid: `meldingen.versturen`
- Invoer: `message`, `recipient`, `request_id`, `title`
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Alleen supervisors kunnen meldingen versturen.`; `403 Ongeldige herkomst.`
- Tests: `management-notifications.test.mjs`, `smoke.test.mjs`, `staging-integration.test.mjs`

### `/passkey/*`

- Functie: Passkeys/biometrie
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `passkey-guard.test.mjs`

### `/report-mail`

- Functie: Automatische rapportages
- Methoden: niet expliciet beperkt
- Bevoegdheid: `rapportages.mail`
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen toegang.`
- Tests: `shift-close-report-validation.test.mjs`, `staging-integration.test.mjs`

### `/report-mail/*`

- Functie: Automatische rapportages
- Methoden: niet expliciet beperkt
- Bevoegdheid: `rapportages.mail`
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen toegang.`
- Tests: `staging-integration.test.mjs`

### `/report-mail/code`

- Functie: Automatische rapportages
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: geen directe test gevonden

### `/report-mail/save`

- Functie: Automatische rapportages
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `staging-integration.test.mjs`

### `/report-mail/test`

- Functie: Automatische rapportages
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: ja
- Foutmeldingen: —
- Tests: `staging-integration.test.mjs`

### `/report-mail/verify`

- Functie: Automatische rapportages
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `404 Onbekend`
- Tests: geen directe test gevonden

### `/roles`

- Functie: Rollen & rechten
- Methoden: GET
- Bevoegdheid: `rollen.bekijken`; alleen hoofdbeheerder
- Invoer: —
- Uitvoer: JSON, HTML
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen toegang.`
- Tests: `api-integration.test.mjs`, `leadership-settings-api.test.mjs`, `overtime-api.test.mjs`, `permissions.test.mjs`, `planning-policy-api.test.mjs`, `rights-lifecycle.test.mjs`, `staging-access.test.mjs`, `temporary-functions.test.mjs`

### `/roles/check`

- Functie: Rollen & rechten
- Methoden: GET
- Bevoegdheid: `rollen.controle`
- Invoer: —
- Uitvoer: JSON, HTML
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen toegang.`
- Tests: `staging-access.test.mjs`

### `/roles/exception`

- Functie: Rollen & rechten
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code); alleen hoofdbeheerder
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Geen toegang.`
- Tests: `leadership-settings-api.test.mjs`, `overtime-api.test.mjs`, `planning-policy-api.test.mjs`, `rights-lifecycle.test.mjs`

### `/roles/history`

- Functie: Rollen & rechten
- Methoden: GET
- Bevoegdheid: `rollen.historie`
- Invoer: —
- Uitvoer: JSON, HTML
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen toegang.`
- Tests: `api-integration.test.mjs`, `permissions.test.mjs`

### `/roles/preview`

- Functie: Rollen & rechten
- Methoden: GET
- Bevoegdheid: `rollen.voorbeeld`
- Invoer: `role`
- Uitvoer: JSON, HTML
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen toegang.`
- Tests: geen directe test gevonden

### `/roles/save`

- Functie: Rollen & rechten
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code); alleen hoofdbeheerder
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldige rechtenlijst.`; `403 Geen toegang.`
- Tests: `rights-lifecycle.test.mjs`, `temporary-functions.test.mjs`

### `/security`

- Functie: Beveiliging en apparaten
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code); alleen hoofdbeheerder
- Invoer: `section`
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Geen toegang.`; `403 Ongeldige herkomst.`
- Tests: `api-integration.test.mjs`, `staging-integration.test.mjs`

### `/security/*`

- Functie: Beveiliging en apparaten
- Methoden: POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code); alleen hoofdbeheerder
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Geen toegang.`; `403 Ongeldige herkomst.`
- Tests: `staging-integration.test.mjs`

### `/security/codes`

- Functie: Beveiliging en apparaten
- Methoden: GET
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldige actie.`; `404 Niet gevonden.`
- Tests: `staging-integration.test.mjs`

### `/security/device`

- Functie: Beveiliging en apparaten
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Apparaat niet beschikbaar.`; `400 De apparaatnaam moet 2 tot 60 tekens bevatten.`; `404 Apparaat niet gevonden.`
- Tests: `staging-integration.test.mjs`

### `/security/incident`

- Functie: Beveiliging en apparaten
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldige actie.`
- Tests: geen directe test gevonden

### `/security/session`

- Functie: Beveiliging en apparaten
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `404 Sessie niet gevonden.`
- Tests: `staging-integration.test.mjs`

### `/security/settings`

- Functie: Beveiliging en apparaten
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Kies een geldige vergrendelingstijd van 1 tot 30 minuten.`; `400 Ongeldige selectie.`
- Tests: `staging-integration.test.mjs`

### `/shift-history`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: GET
- Bevoegdheid: `audit.bekijken`, `controle.bekijken`; alleen hoofdbeheerder
- Invoer: `date`, `shift`
- Uitvoer: JSON, HTML
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `400 Ongeldige dienst.`; `403 Geen toegang.`
- Tests: geen directe test gevonden

### `/shift-lock`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: POST
- Bevoegdheid: `dienst.definitief_afsluiten`, `dienst.heropenen`, `dienst.voortijdig_afsluiten`
- Invoer: `date`, `shift`
- Uitvoer: JSON
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldige dienst.`; `403 Geen recht om diensten af te sluiten of te heropenen.`; `403 Je hebt geen recht om deze dienst af te sluiten.`; `403 Ongeldige herkomst.`; `409 De dienst is ondertussen gewijzigd. Vernieuw de dienstcontrole en probeer opnieuw.`; `409 De dienst is tijdens de controle gewijzigd. Vernieuw de dienstcontrole en probeer opnieuw.`; `409 Deze dienst is al afgesloten.`; `409 Dienstafsluiting geblokkeerd: rond eerst alle checklisttaken af.`; `409 Dienstregistratie niet gevonden. Sla de dienst eerst op.`
- Tests: `api-integration.test.mjs`, `shift-close-report-validation.test.mjs`, `staging-integration.test.mjs`, `training-task.test.mjs`

### `/sw.js`

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `ios-bundle-runtime.test.mjs`

### `/system-status`

- Functie: Systeemstatus, schema en migraties
- Methoden: niet expliciet beperkt
- Bevoegdheid: `systeemstatus.bekijken`
- Invoer: —
- Uitvoer: JSON
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen recht om systeemstatus te bekijken.`
- Tests: `concurrency-cold-start.test.mjs`, `dashboard-totals.test.mjs`, `migrations.test.mjs`, `system-status.test.mjs`

### `/system-status/check`

- Functie: Systeemstatus, schema en migraties
- Methoden: GET, POST
- Bevoegdheid: `systeemstatus.bekijken`, `systeemstatus.controles`
- Invoer: —
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: `403 Geen recht om systeemcontroles uit te voeren.`; `403 Geen recht om systeemstatus te bekijken.`; `403 Geen toegang.`; `405 Methode niet toegestaan.`
- Tests: `system-status.test.mjs`

### `/system-status/migrate`

- Functie: Systeemstatus, schema en migraties
- Methoden: POST
- Bevoegdheid: `systeemstatus.bekijken`, `systeemstatus.controles`; alleen hoofdbeheerder
- Invoer: —
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: ja
- Foutmeldingen: `403 Alleen de hoofdbeheerder kan migraties uitvoeren.`; `403 Geen recht om systeemstatus te bekijken.`
- Tests: `migrations.test.mjs`

### `/system-status/review`

- Functie: Systeemstatus, schema en migraties
- Methoden: POST
- Bevoegdheid: `systeemstatus.bekijken`, `systeemstatus.controles`; alleen hoofdbeheerder
- Invoer: `id`
- Uitvoer: JSON, 303-doorverwijzing
- Wijzigt gegevens: ja
- Foutmeldingen: `400 Ongeldige foutreferentie.`; `403 Geen recht om systeemstatus te bekijken.`; `403 Geen toegang.`
- Tests: `system-status.test.mjs`

### `/.well-known/assetlinks.json` (alleen staging)

- Functie: Applicatie (UI-pagina, manifest, iconen, service worker)
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `staging-access.test.mjs`

### `/test-centre` (alleen staging)

- Functie: Testcentrum (alleen staging)
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `staging-access.test.mjs`, `staging-integration.test.mjs`

### `/test-centre/*` (alleen staging)

- Functie: Testcentrum (alleen staging)
- Methoden: niet expliciet beperkt
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: —
- Uitvoer: —
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `staging-integration.test.mjs`

### `/test-centre/report.pdf` (alleen staging)

- Functie: Testcentrum (alleen staging)
- Methoden: GET, POST
- Bevoegdheid: ingelogde gebruiker of publiek (zie code)
- Invoer: `attachment`, `viewport`
- Uitvoer: PDF
- Wijzigt gegevens: nee (niet in de directe code gevonden)
- Foutmeldingen: —
- Tests: `staging-integration.test.mjs`
