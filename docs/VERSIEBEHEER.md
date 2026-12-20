# Versiebeheer en releaseproces

## Versieschema

Ploeg B gebruikt `MAJOR.MINOR.PATCH`. Het versienummer staat in `package.json`; `release.js` is de bron voor de release notes.

| Soort wijziging | Verhoog | Voorbeeld |
|---|---|---|
| Incompatibele wijziging (dataformaat, archiefformaat, verwijderde functie) | MAJOR | 49 → 50 |
| Nieuwe functie of grotere functionele update | MINOR | 49.6 → 49.7 |
| Bugfix of beveiligingsupdate | PATCH | 49.7.0 → 49.7.1 |

**Kanalen.** Het kanaal staat in `APP_VERSION`:

| Kanaal | `APP_VERSION` |
|---|---|
| ontwikkeling (lokaal) | geen; de app toont `<versie>-ontwikkeling` |
| staging | `<versie>-staging` (in `wrangler.jsonc` op de branch `staging`) |
| productie | `<versie>` (in de productieconfiguratie op `main`) |

Het soort release (functie, bugfix, beveiliging of onderhoud) staat per release in `release.js`.

## Waaraan is een versie gekoppeld?

| Koppeling | Waar te vinden |
|---|---|
| GitHub-commit | merge-commit van de PR; ook in de regel `RELEASE-BEWIJS` in het Workers Builds-log |
| Release of tag | optioneel: een Git-tag `v<versie>` na productie-integratie (alleen met toestemming) |
| Publicatiedatum | `release.js` en het Workers Builds-log (`tijd`) |
| Cloudflare Worker-versie | Systeemstatus en het dashboard (via de `version_metadata`-binding `CF_VERSION_METADATA`: id en tijdstip) |
| Databasemigraties | `migrations` per release in `release.js`; uitgevoerd staat in `pb_migrations` (Systeemstatus) |
| Handboekversies | het handboek vermeldt de appversie waarvan de schermafdrukken zijn gemaakt |
| Testresultaten | GitHub-checks van de PR (*check*, *test-dependency-audit*) en het Workers Builds-log |
| Bekende beperkingen | `beperkingen` per release; open punten in TECHNISCHE-SCHULD.md en KNOWN-ISSUES.md |

Release notes voor medewerkers en technische wijzigingen staan gescheiden in [RELEASENOTES.md](RELEASENOTES.md). Historische versies blijven staan.

## Een release maken (staging)

1. Verhoog `version` in `package.json`.
2. Voeg bovenaan `RELEASES` in `release.js` een regel toe. Vul in: versie, datum, kanaal, soort, migraties, wijzigingen voor medewerkers, technische wijzigingen en beperkingen.
3. Zet `APP_VERSION` in `wrangler.jsonc` op `<versie>-staging`.
4. Voer `node scripts/release-notes.mjs` uit.
5. PR naar staging. `tests/release.test.mjs` en `scripts/release-check.mjs` controleren dat versie, release.js en APP_VERSION overeenkomen.

## Geautomatiseerde releasecontroles

**Vóór iedere publicatie.** De publicatie wordt geblokkeerd als één controle mislukt. Er zijn twee plekken:

- de GitHub-CI bij iedere PR;
- `scripts/release-check.mjs` in Cloudflare Workers Builds, vóór het uitrollen.

| Controle | Waar |
|---|---|
| Syntaxis/broncode (`node --check`, imports) | CI, release-check (`npm run check`) |
| Automatische tests en integratietests (Miniflare, D1, R2) | CI, release-check |
| Databasecompatibiliteit: schema-manifest actueel, migratieregistratie geldig, D1-migratietest (Python) | CI, release-check |
| Afhankelijkheden en beveiliging (`npm audit`) | CI (productie en tests), release-check |
| Geheimenscan (sleutelpatronen in alle bestanden) | release-check |
| Configuratie, bindings en staging/productie-scheiding | CI (*Verify environment isolation*), release-check |
| Omgevingsvariabelen (APP_VERSION, STAGING_MODE, TEST_DATABASE_ID) | release-check, tests |
| Versienummers | `tests/release.test.mjs`, release-check |
| PWA-bestanden (manifest, serviceworker, iconen) | `tests/route-guard.test.mjs` (publiek bereikbaar), PWA-tests |
| Documentatie (API, database, rechten, technische schuld, release notes actueel) | tests |
| Beveiliging van routes (anoniem geen toegang, geen 500 bij kapotte invoer) | `tests/route-guard.test.mjs` |
| Handboeken | handmatig bij iedere MINOR-release; zie P7-VOORTGANG.md |

Releasecontroles versturen nooit echte e-mails of pushmeldingen. Ze gebruiken lokale, fictieve databases.

**Na iedere stagingpublicatie** (handmatig of met de controles in Systeemstatus):

| Controle | Hoe |
|---|---|
| Bereikbaarheid en health | `/api/health` geeft `ok:true`, `environment:"staging"` |
| Actieve versie | Systeemstatus: `49.x.y-staging` en de Worker-versie-id gelijk aan de laatste deployment |
| Database en R2 | Systeemstatus: D1-database, integriteit en R2 groen; schema in orde |
| Inlogpagina | `/login` laadt; een anonieme `/api/bootstrap` geeft 401 |
| Belangrijke gebruikersfuncties | inloggen met een fictief testaccount en een dienst openen |
| Applicatiefouten | Systeemstatus → foutenlogboek: geen nieuwe meldingen sinds de publicatie |
| Cloudflare-buildstatus | GitHub-check *Workers Builds: ploeg-b-planning-test* op de merge-commit |

**Bewijs per release.** Het buildlog bevat `RELEASE-BEWIJS {worker, commit, tijd, node, controles}`. De PR-checks blijven in GitHub bewaard. Praktijkproeven worden vastgelegd in `docs/TEST-RESULTS.md` en `docs/STAGING-DEPLOYMENTS.md`.

## Updates van de PWA en de Android-app

- De serviceworker (`PWA_SW`) cachet geen pagina's of gegevens en forceert geen herladen. Een geopende pagina blijft dus de oude versie gebruiken tot de gebruiker zelf herlaadt of de app opnieuw opent, zodat lopende invoer niet verloren gaat. Conceptregistraties staan daarnaast op de server (`pb_shift_drafts`).
- Een opslag die bij een versiewissel tussen twee versies valt, krijgt een versieconflict (409) en geen stil verlies.
- De Android-app (Trusted Web Activity) laadt altijd de actuele webversie; een app-update is alleen nodig voor wijzigingen aan de verpakking.
