# Ontwikkelaarshandleiding

Voor een nieuwe ontwikkelaar of AI-assistent die zelfstandig aan Ploeg B Planning gaat werken. Eerdere gesprekken zijn niet nodig. Lees daarnaast [ARCHITECTUUR.md](ARCHITECTUUR.md), [AGENTS.md](../AGENTS.md) en het actuele [P7-VOORTGANG.md](P7-VOORTGANG.md).

## 1. Benodigde software

| Software | Versie | Waarom |
|---|---|---|
| Node.js | **24** (CI en release-check eisen 24) | tests, scripts, Workers-bundling |
| npm | meegeleverd met Node 24 | afhankelijkheden (`package-lock.json`) |
| Python | 3.10 of nieuwer | D1-migratietest (`tests/test_d1*.py`) en browser-QA (Playwright) |
| Chromium of Google Chrome | recent | browser-QA via `PB_CHROMIUM` |
| Git en GitHub-toegang | — | branches en pull requests |
| Wrangler (optioneel) | via `npx wrangler` | alleen voor eigen experimenten. Publiceren gebeurt via Workers Builds, niet handmatig |

Er is geen Cloudflare-account nodig om lokaal te ontwikkelen en te testen.

## 2. Projectstructuur

```
worker.js              productie-entry: API, sessies, rechten, UI (PAGE_TEMPLATE)
staging-worker.js      staging-entry: isolatie + testcentrum
*.js                   functiemodules (zie ARCHITECTUUR.md §4)
*.generated.js         gegenereerd; niet handmatig wijzigen
scripts/               generatoren (docs, thema, rechten), release-check, QA, opschoning
tests/                 Node-tests (*.test.mjs), helpers, Python D1-test, browser-QA
docs/                  documentatie (deels gegenereerd, zie §8)
android/               Trusted Web Activity (Gradle)
.github/               CI-workflow, Dependabot, branch-opschoning
wrangler.jsonc         configuratie van de STAGINGworker (op main: productie)
wrangler.example.jsonc voorbeeld zonder echte waarden
```

## 3. Installeren

```bash
git clone https://github.com/emiellotharverhagen-cpu/b-planning.git
cd b-planning
git checkout staging
npm ci
npm ci --prefix tests --ignore-scripts
pip install playwright        # alleen voor browser-QA
```

## 4. Lokale testomgeving en fictieve gegevens

- **Unit- en integratietests** gebruiken een lokale D1-nabootsing op `node:sqlite` (`tests/helpers/app.mjs`). Elke test krijgt een lege database in het geheugen met fictieve medewerkers ("Test Supervisor", "Test Operator", …) en fictieve pincodes.
- **Stagingintegratie** gebruikt Miniflare met een esbuild-bundel van `staging-worker.js`: lokale D1 en R2 (`tests/staging-integration.test.mjs`).
- **Lokaal starten in de browser**: `node scripts/qa/serve.mjs` start op http://localhost:8787 een server met een in-memory database en fictieve gegevens. Productie-D1 wordt nooit gebruikt. De pincode van de hoofdbeheerder staat in de helper (alleen lokaal, fictief).
- **Browser-QA**: `PB_CHROMIUM=/pad/naar/chrome node tests/qa-browser.mjs [--admin|--theme|--process|--planning|…]` start Miniflare met fictieve gegevens en voert een Playwright-script uit `scripts/qa/` uit. Schermafdrukken komen in een tijdelijke map.

Gebruik uitsluitend duidelijk herkenbare fictieve gegevens. Kopieer nooit de productiedatabase naar lokaal of staging.

## 5. Tests uitvoeren

```bash
npm run check                                           # syntaxis worker.js + alle Node-tests
python3 -m unittest discover -s tests -p 'test_d1*.py'  # D1-compatibele rechtenmigratie
node --test tests/migrations.test.mjs                   # één testbestand
node scripts/release-check.mjs                          # volledige release-poort (Node 24 vereist)
```

Een nieuwe functie krijgt tests in `tests/`. Nieuwe routes worden automatisch meegenomen in `tests/route-guard.test.mjs`: anoniem geen toegang en nooit een 500 bij kapotte invoer. Een bewust publieke route voegt u expliciet toe aan `PUBLIC`.

## 6. Werken in de code

- **Browsercode wijzigen** (`PAGE_TEMPLATE`): via JSON-gecodeerde vervanging, bijvoorbeeld in Python `json.dumps(x, ensure_ascii=False)[1:-1]`. Controleer daarna `node --check worker.js`. Wilt u de template lezen, decodeer dan regel 30 met `json.loads`.
- **Nieuwe beheerfunctie**: een eigen module met een server-gerenderde pagina (`<main>`), opgenomen in `PB_MANAGEMENT_PATHS`. Bouw geen nieuwe architectuur naast de bestaande.
- **Nieuwe instelling**: registreer in `app-settings.js` (`REGISTRY`); gebruik de bestaande opslag. Maak geen tweede opslag.
- **Nieuw recht**: voeg het toe aan de catalogus in `worker.js` met standaard `[]` (alleen hoofdbeheerder). Voer daarna `node scripts/rights-doc.mjs > docs/ROLLEN-EN-RECHTEN.md` en `node scripts/role-menus.mjs` uit.
- **CSS gewijzigd**: `node scripts/build-theme.mjs`.
- **Databasewijziging**: zie [MIGRATIES.md](MIGRATIES.md).
- **Planner**: wijzig browser- en serverversie identiek (pariteitstest).

## 7. GitHub-werkwijze

```bash
git fetch origin
git checkout -B p7/mijn-onderwerp origin/staging        # altijd vanaf actuele staging
# … wijzigen, testen …
git add -A && git commit -m "P7.x: korte beschrijving"
git push -u origin p7/mijn-onderwerp
gh pr create --base staging --title "…" --body "…"      # PR uitsluitend naar staging
```

- Gebruik nooit force-push en herschrijf geen gedeelde geschiedenis.
- Doe nooit een PR naar `main` zonder uitdrukkelijke toestemming van de eigenaar.
- Voeg pas samen als *check* en *test-dependency-audit* groen zijn. Gebruik een merge-commit, geen squash.
- Werk `docs/P7-VOORTGANG.md` bij in dezelfde PR.

## 8. Gegenereerde documentatie

| Document | Genereren met | Bewaakt door |
|---|---|---|
| DATABASE.md, schema-manifest.generated.js | `node scripts/schema-manifest.mjs` | `tests/migrations.test.mjs` |
| API.md | `node scripts/api-doc.mjs` | `tests/api-doc.test.mjs` |
| ROLLEN-EN-RECHTEN.md | `node scripts/rights-doc.mjs > docs/ROLLEN-EN-RECHTEN.md` | rechtentests |
| TECHNISCHE-SCHULD.md | `node scripts/tech-debt-doc.mjs` | `tests/tech-debt.test.mjs` |
| RELEASENOTES.md | `node scripts/release-notes.mjs` | `tests/release.test.mjs` |
| theme-dark.generated.js | `node scripts/build-theme.mjs` | themetest |

Na een wijziging aan `worker.js` is het vaak nodig om `node scripts/api-doc.mjs` opnieuw uit te voeren.

**Handboeken.** De PDF-handboeken worden uit echte schermafdrukken van een lokale omgeving met fictieve gegevens gemaakt. Zie P7-VOORTGANG.md (P7.1/P7.2) voor de actuele stand en het script.

## 9. Publiceren naar staging en controleren

1. Na het samenvoegen in `staging` publiceert Cloudflare Workers Builds automatisch naar `ploeg-b-planning-test`. De build voert eerst `scripts/release-check.mjs` uit; als een controle mislukt, wordt er niet gepubliceerd.
2. Controleer de GitHub-check *Workers Builds: ploeg-b-planning-test* op de merge-commit. Het buildlog bevat de regel `RELEASE-BEWIJS {…}`.
3. Controleer op de testsite:
   - `/api/health` geeft `ok:true` en `staging`;
   - de inlogpagina laadt;
   - een anonieme API-aanvraag geeft 401;
   - Systeemstatus toont de versie, de Worker-versie en het schema in orde.

## 10. Fouten herstellen en rollback

- **Fout in code op staging:** maak een herstel-PR, of draai de merge terug met `git revert -m 1 <merge-sha>` op een nieuwe branch en een PR naar staging. Herschrijf geen geschiedenis.
- **Snel terug naar de vorige Worker-versie:** Cloudflare → Workers & Pages → `ploeg-b-planning-test` → Deployments → *Rollback* naar de vorige versie. Dat is een officiële functie; de gegevens blijven ongewijzigd. Herstel daarna de code alsnog via een PR, anders zet de volgende build de fout terug.
- **Gegevens:** [BEDRIJFSHERSTEL.md](BEDRIJFSHERSTEL.md). Meer scenario's: [HERSTELPROCEDURES.md](HERSTELPROCEDURES.md).

## 11. Veilige productiepublicatie (alleen na toestemming)

Productie wordt alleen bijgewerkt na volledige acceptatie op staging en uitdrukkelijke toestemming van de eigenaar. Volg dan het productievoorbereidingsplan (P7.10 in P7-VOORTGANG.md):

1. Maak een integratiebranch vanaf `main`.
2. Neem de stagingwijzigingen over, maar **niet** `wrangler.jsonc`, `staging-worker.js`, `staging-fixtures.js` of `test-centre.js` als productie-entry.
3. Zet `APP_VERSION` in de productieconfiguratie gelijk aan de versie in `package.json`.
4. Doe een PR naar `main` en laat de eigenaar die beoordelen.
5. Maak vooraf een handmatig herstelpunt op productie.
6. Voer openstaande migraties alleen uit na een bewuste klik van de hoofdbeheerder in Systeemstatus.

## 12. Omgevingsvariabelen en secrets (alleen namen)

Stel secrets in met `npx wrangler secret put <NAAM> --name <worker>` of in het Cloudflare-dashboard. Zet ze nooit in de repository; de release-check zoekt naar sleutelpatronen.

| Naam | Soort | Doel | Veilige configuratie |
|---|---|---|---|
| `SESSION_SECRET` | secret | ondertekenen van sessies en tokens | ≥ 32 willekeurige tekens; per omgeving anders |
| `LOGIN_PIN` | secret | toegang van de hoofdbeheerder | 6 cijfers; per omgeving anders |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | secret | webpush | maken met `npm run generate:vapid` |
| `GOOGLE_MAIL_URL`, `GOOGLE_MAIL_SECRET` | secret | e-mailrelay | zie GOOGLE-MAIL.md |
| `PB_FCM_PROJECT_ID`, `PB_FCM_CLIENT_EMAIL`, `PB_FCM_PRIVATE_KEY` | secret | Android-push (optioneel) | alleen na een keuze van de eigenaar |
| `GITHUB_STATUS_TOKEN` | secret | alleen-lezen GitHub-status in het dashboard | fine-grained, alleen deze repository: Metadata, Contents, Actions, Checks, Pull requests, Dependabot alerts (Read). Op staging doorgegeven door `isolatedEnv()` |
| `CF_STATUS_TOKEN` | secret | alleen-lezen Cloudflare-status | Workers Scripts Read, D1 Read, Account Analytics Read |
| `APP_VERSION` | var | versielabel | `<package.json-versie>-staging` of `<versie>` |
| `CF_ACCOUNT_ID` | var | account voor statusopvragen | geen geheim |
| `STAGING_MODE`, `TEST_DATABASE_ID` | var (staging) | isolatie | vast |
| `CF_VERSION_METADATA` | binding | Worker-versie in Systeemstatus | `version_metadata` in wrangler.jsonc |

Een volledige voorbeeldconfiguratie zonder echte waarden staat in [`wrangler.example.jsonc`](../wrangler.example.jsonc).
