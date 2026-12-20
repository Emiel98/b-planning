# Technische afhankelijkheden

Stand 16 december 2026, gecontroleerd met `npm outdated`, `npm audit` en `npm ls` (Node 24.22). Automatische controle: Dependabot (`.github/dependabot.yml`) opent PR's naar `staging`, en CI blokkeert bij mislukte tests of kwetsbaarheden. Zie [ONDERHOUD.md](ONDERHOUD.md) §4 voor het updateproces.

## Runtime en platform

| Afhankelijkheid | Versie | Status | Opmerking |
|---|---|---|---|
| Node.js (CI, release-check, tests) | 24 | ondersteund (LTS) | release-check eist 24 |
| Cloudflare Workers runtime | compatibility date 2026-11-24 | actueel | bijwerken via een eigen PR |
| Cloudflare D1, R2, Browser Rendering, Cron Triggers, version metadata | platformdiensten | — | geen SDK nodig; bindings in `wrangler.jsonc` |
| Wrangler | door Workers Builds geleverd | — | niet in `package.json`; lokaal via `npx wrangler` |

## npm-pakketten (applicatie, `package.json`)

| Pakket | Versie | Laatste | Gebruik | Status |
|---|---|---|---|---|
| `@mmmike/web-push` | 1.5.0 | 1.5.0 | webpush (VAPID) | actueel |
| `@simplewebauthn/server` | 13.3.3 | 14.2.1 | passkeys | grote versie open: TS-05, vraagt een test op een echt toestel |
| `pdf-lib` | 1.17.1 | 1.17.1 | PDF samenstellen (activatiebrieven, rapporten) | actueel; geen nieuwe releases sinds 2021, maar het is stabiel en kent geen kwetsbaarheden. Alternatief bij problemen: Browser Rendering (al in gebruik) |
| `qrcode` | 1.5.4 | 1.5.4 | QR-codes voor apparaatkoppeling | actueel |

`npm audit --omit=dev`: 0 kwetsbaarheden. Geen ongebruikte of dubbele directe afhankelijkheden: alle vier worden geïmporteerd door `worker.js` (pdf-lib ook door `test-centre.js`).

## Test- en buildtools (`tests/package.json`)

| Pakket | Versie | Laatste | Status |
|---|---|---|---|
| `miniflare` | 4.20260730.0 | 5.20261210.0 | grote versie met een nieuw optiemodel: TS-06. Alle aanroepen lopen via `tests/helpers/miniflare.mjs` |
| `esbuild` | 0.28.2 | — | bundelen van staging-worker voor tests |
| overrides `sharp`, `undici`, `ws` | vast | — | beveiligingsoverrides voor transitieve afhankelijkheden van miniflare 4 |
| Testframework | `node:test` (ingebouwd) | — | geen externe afhankelijkheid |
| Browserautomatisering | Python Playwright + Chromium (`PB_CHROMIUM`) | — | alleen lokale QA, geen CI-afhankelijkheid |

## GitHub Actions

| Action | Versie | Gebruik |
|---|---|---|
| `actions/checkout` | v7.0.1 | CI |
| `actions/setup-node` | v7.2.0 | CI |

Dependabot controleert deze maandelijks.

## Android (`android/`)

| Onderdeel | Versie |
|---|---|
| Android Gradle Plugin | 8.7.3 |
| `com.google.androidbrowserhelper:androidbrowserhelper` | 2.5.0 |
| compileSdk / targetSdk / minSdk | 35 / 35 / 23 |

Dependabot (Gradle) controleert maandelijks. Google Play eist periodiek een nieuwere targetSdk; controleer dat jaarlijks (zie ONDERHOUD.md).

## PWA-onderdelen

Eigen code zonder externe bibliotheken: het manifest (`/manifest.webmanifest`), de serviceworker (`PWA_SW`, zonder caching van gegevens), iconen en `ios-pwa.js`.

## Externe API's en diensten

| Dienst | Gebruik | Vereist | Bij uitval |
|---|---|---|---|
| Google Apps Script (eigen script) | e-mailrapportages | `GOOGLE_MAIL_URL`/`SECRET` | geen e-mail; gemeld in dashboard |
| Webpushdiensten van browsers | meldingen | VAPID-sleutels | geen meldingen |
| Firebase Cloud Messaging | Android-push | `PB_FCM_*` (niet ingesteld) | n.v.t. |
| GitHub REST API | alleen-lezen status in dashboard | `GITHUB_STATUS_TOKEN` (optioneel) | "niet gekoppeld" |
| Cloudflare REST en GraphQL API | alleen-lezen status en verbruik | `CF_STATUS_TOKEN` (optioneel) | "niet gekoppeld" |
| Google Fonts | lettertypen DM Sans en Manrope | — | terugval op systeemlettertype |
