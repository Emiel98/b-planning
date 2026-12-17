# Codekwaliteit en onderhoudbaarheid (P7.8)

Stand: 17-12-2026, staging. Deze inventaris is gemaakt met scripts en tests in de repository, niet op het oog.

## 1. Inventaris

| Bestand | Grootte | Regels | Opmerking |
|---|---:|---:|---|
| worker.js | 1,28 MB | 3.834 | Server plus de browserapp als JSON-string `PAGE_TEMPLATE` (±650 kB). Bewuste keuze, technische schuld TS-01 |
| process-plan.js | 50 kB | 477 | Procesberekening (server) |
| admin-dashboard.js | 46 kB | 222 | Beheerdersdashboard |
| process-ui.js | 38 kB | 179 | Procesbeheer (browser) |
| app-settings.js | 36 kB | 263 | Centraal instellingenregister |
| test-centre.js / staging-worker.js | 33 / 28 kB | | Alleen staging |
| overige 24 modules | < 30 kB per stuk | | Eén onderwerp per module |

Nieuwe functies van P7 staan in eigen modules: account-detail.js, handbooks.js, migrations.js, release.js, tech-debt.js en external-status.js. Ze zijn dus niet in worker.js geplaatst. De bestandsgrootte wordt bewaakt door `tests/quality.test.mjs`.

## 2. Controles en uitkomst

| Controle | Hoe | Uitkomst |
|---|---|---|
| Ongebruikte functies | `tests/unused-code.test.mjs` (nieuw). Zoekt elke functie in server, browsertemplate, scripts en tests | Eén gevonden: `getRole` in worker.js, een oude sessiecontrole zonder rechten uit versie 41 die nergens meer werd aangeroepen. **Verwijderd.** De test bewaakt dit voortaan |
| Ongebruikte API-routes | Elke `/api/…`-route vergeleken met browsercode, modules, service worker, scripts en tests | Geen. Routes zonder browseraanroep hebben een andere gebruiker: `/api/health` (monitor), `/api/push/receipt` (service worker), `/api/native-push/claim` en `/refresh` (Android-app), `/api/system-status` en `/api/admin-dashboard` (JSON-variant voor controles), `/api/activity` (beheerpagina's) |
| Dubbele logica | Handmatig en via tests | De rechtencategorieën stonden twee keer in worker.js. Nu is er één constante `PB_RIGHT_GROUPS`. De planner in browser én server (TS-02) wordt bewaakt door `forecast-server-parity` |
| Dubbele CSS | Telling van identieke regels in de browsertemplate | 49 identieke regels (3,6 kB van 159 kB). Ze staan grotendeels in verschillende mediaquery's of zijn bewuste herhalingen voor de volgorde. Niet verwijderd: het risico op een gewijzigde weergave is groter dan de winst |
| Verouderde afhankelijkheden | `npm outdated`, `npm audit` | 0 kwetsbaarheden. Twee grote versies staan open: @simplewebauthn/server 14 (TS-05) en miniflare 5 (TS-06, geprobeerd en teruggezet). Dependabot maakt PR's; die worden nooit automatisch samengevoegd |
| Beveiliging | Zie BEVEILIGINGSCONTROLE.md | |
| Ontbrekende foutafhandeling | route-guard (alle routes, kapotte invoer) | Drie fouten gevonden en opgelost in P7.23 (TS-12, TS-13 en TS-14) |
| Hardgecodeerde bedrijfsregels | Instellingenregister (app-settings.js), ARCHITECTUUR.md §8 | Nieuwe instelbare waarden komen in het register, bijvoorbeeld het herstelproefinterval |
| Onnodige schrijfacties | PRESTATIES.md | Apparaat *laatst gezien* bij iedere aanvraag. Opgelost |
| Testdekking | 577 Node-tests, een D1-migratietest en 10 browsersuites | Nieuw in P7: rechtenmatrix (139 rechten), passkey, accountpagina, foutmeldingen, ongebruikte code, apparaat-schrijfbeperking, technisch overzicht |

## 3. Bewust niet gedaan

- **worker.js opsplitsen.** De browsertemplate uit worker.js halen raakt ongeveer 60 tests en scripts die de template lezen. Ook het bouwproces voor Workers Builds verandert dan. Dat staat als TS-01 in de technische-schuldlijst, met een plan. Het is niet "veilig mogelijk" binnen deze ronde zonder regressierisico.
- **Oude productieplanning verwijderen** (TS-11). Die blijft tot de praktijktest R2 is gedaan en de eigenaar heeft besloten.
- Geen code verwijderd die nodig is voor historische gegevens, herstelpunten of migraties. Voorbeelden: de legacy-digest van back-ups en de migratie van ziek/verlof-regels.
