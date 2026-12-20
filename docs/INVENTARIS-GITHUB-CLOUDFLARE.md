# Inventarisatie GitHub en Cloudflare – 2026-12-16

Alleen-lezen opgehaald via de GitHub-API en de Cloudflare-API (account van de eigenaar). Er zijn geen secretwaarden gelezen.

## GitHub – `emiellotharverhagen-cpu/b-planning`

| Onderdeel | Situatie |
|---|---|
| Zichtbaarheid | private, standaardbranch `main` |
| Branchbeveiliging | Niet beschikbaar op het huidige (gratis) plan voor private repo's. Niet gewijzigd. Bescherming loopt via werkafspraken (AGENTS.md) en CI. |
| Branches | 155 (zie hieronder) |
| Workflows | `System tests` (push main/staging/integration/**, PR's), `Android APK test build`, `Android release APK` (push `android-release-1.2`) |
| Artifacts | 7, samen ≈ 6,9 MB |
| Tags / releases / open issues | 0 / 0 / 0 |
| Open PR's | 0 |
| Secrets/variabelen/caches | Niet uitleesbaar via de beschikbare proxy (HTTP 403); niet aangeraakt |
| Afhankelijkheidscontrole | Nieuw: `.github/dependabot.yml` (npm root + tests, GitHub Actions, Gradle) → PR's naar staging |

### Branches

| Klasse | Aantal | Actie |
|---|---|---|
| `main`, `staging` | 2 | Behouden |
| Volledig in staging opgenomen feature-/fix-/integratie-/docsbranches | 114 | **Groen** – verwijdering voorbereid (script + herstelreferentie; uitvoeren door eigenaar) ([logboek](opschoning/branches-verwijderd-2026-12-16.md)) |
| `release/*`, `backup/*`, `development` (wel opgenomen) | 16 | **Oranje** – behouden als rollback-/historische referentie |
| Branches met niet-geïntegreerde commits (o.a. `android-release-1.2/1.3`, `android-v1.1`, `native-push-production`, `feature/report-validation-hardening`, `fix/*-main`) | 23 | **Oranje** – behouden; inhoud moet per branch beoordeeld worden |

**Stand 17-12-2026:** 182 branches. 153 zitten volledig in staging (141) of main (12) en staan klaar om te verwijderen ([lijst](opschoning/branches-te-verwijderen-2026-12-17.md)). 21 zijn beschermd (`main`, `staging`, `development`, `release/*`, `backup/*`, `android*`). 8 bevatten niet-samengevoegd werk. Geen open PR's. **Uitgevoerd door de eigenaar op 17-12:** de 153 branches zijn verwijderd, er resteren 30. Een vervolglijst van 25 staat klaar (17 volledig opgenomen, 8 gearchiveerd); daarna blijven er 5 over: `main`, `staging` en drie Android-branches.

`android-release-1.2` is de trigger-branch van de release-workflow en blijft dus sowieso.

## Cloudflare

### Workers

| Worker | Handlers | Laatst gewijzigd | Rol | Classificatie |
|---|---|---|---|---|
| `ploeg-b-planning` | fetch, scheduled | 2026-12-15 | **Productie** | Rood – niet aanraken |
| `ploeg-b-planning-test` | fetch, scheduled | 2026-12-16 | Staging (Workers Builds vanaf `staging`) | Actief |
| `ploeg-b-checkpoint-production-20261211` | fetch | 2026-12-13 | Checkpoint/rollbackkopie productie | Rood – rollbackmogelijkheid |
| `ploeg-b-checkpoint-test-20261211` | fetch | 2026-12-12 | Checkpoint staging | **Verwijderd 17-12** na archivering (OPSCHONINGSLOGBOEK) |
| `ploeg-b-restore-drill-20261210` | fetch | 2026-12-12 | Herstelproef | Oranje – toestemming gevraagd |
| `ploeg-b-drill-lock-20261212` | fetch | 2026-12-12 | Herstelproef | Oranje – toestemming gevraagd |
| `prive-huishoudboekje` | fetch | 2026-11-30 | **Ander project** | Buiten scope |

### D1

| Database | Grootte | Rol | Classificatie |
|---|---|---|---|
| `ploeg-b-planning` | 19,9 MB | Productie | Rood |
| `ploeg-b-planning-test` | 12,9 MB | Staging | Actief |
| `ploeg-b-p0-restore-test-20261215` | 0,5 MB | Herstelproef | Rood (volledige database) – toestemming nodig |
| `ploeg-b-drill-forecast-20261212` | 0,6 MB | Herstelproef | idem |
| `ploeg-b-drill-admin-20261212` | 0,7 MB | Herstelproef | idem |
| `ploeg-b-drill-lock-20261212` | 0,6 MB | Herstelproef | idem |
| `ploeg-b-drill-20261210-source` / `-target` | 0,05 MB elk | Herstelproef | idem |
| `ploeg-b-restore-verification-20261210` | 0,3 MB | Herstelverificatie | idem |
| `prive-huishoudboekje` | 0,2 MB | Ander project | Buiten scope |

De opdracht verbiedt het zelfstandig verwijderen van volledige D1-databases. De 7 drill-databases (≈ 2,8 MB samen) staan daarom in de toestemmingslijst. Opslagwinst is klein; het voordeel is overzicht.

### R2

| Bucket | Rol | Classificatie |
|---|---|---|
| `ploeg-b-backups` / `ploeg-b-documents` | Productie | Rood |
| `ploeg-b-backups-test` / `ploeg-b-documents-test` | Staging-bindings | Actief, behouden |
| `ploeg-b-drill-20261210-backups` / `-documents` / `-restored` | Herstelproef | Rood (volledige bucket) – toestemming nodig |

Er zijn geen lifecycle-regels geactiveerd en dat blijft zo zonder toestemming.

### Configuratie

`wrangler.jsonc` (staging) komt overeen met de actieve Worker: `staging-worker.js`, D1 `ploeg-b-planning-test`, R2 `ploeg-b-backups-test` + `ploeg-b-documents-test`, Browser Rendering, crons `0 2 * * *` en `*/5 * * * *`, compatibility date 2026-11-24, `workers_dev` aan, preview-URL's uit. Productieconfiguratie staat niet in de repository (`wrangler.example.jsonc` bevat placeholders) en is niet gewijzigd.

### Verbruik D1 (Cloudflare GraphQL Analytics, gelezen rijen)

| Periode | Staging-DB | Productie-DB |
|---|---|---|
| 2026-12-15 (heel etmaal, oude code) | 774.766 rijen/dag ≈ 31.000/uur | 4.376.412 rijen/dag |
| 2026-12-16 05:00–12:00 UTC (na PR #139–#143) | ≈ 430 rijen/uur in rust | ongewijzigd (draait oude code) |

**Gemeten besparing op staging: ≈ 98–99 % minder gelezen D1-rijen in rust** (31.000 → ≈ 430 per uur). Productie profiteert pas na een goedgekeurde productie-integratie; bij hetzelfde patroon daalt productie van ≈ 4,4 mln naar naar schatting enkele tienduizenden rijen per dag. Dat blijft ruim binnen het gratis D1-tegoed (5 mln gelezen rijen per dag), waar productie nu dicht tegenaan zit.

## Na opschoning (2026-12-16 13:30)

| Soort | Vóór | Na |
|---|---|---|
| D1-databases (account, limiet 10) | 10 | 3: `ploeg-b-planning`, `ploeg-b-planning-test`, `prive-huishoudboekje` |
| R2-buckets | 7 | 5: productie ×2, staging ×2, `ploeg-b-opschoning-archief` |
| Workers | 7 | 4 (17-12): productie, staging, checkpoint-productie, `prive-huishoudboekje` |
| Vrijgekomen D1-opslag | – | ≈ 2,5 MB in 7 databases; belangrijker: 7 databaseplaatsen vrij (het account zat op de limiet van 10) |

Productie (`ploeg-b-planning`, D1 `ploeg-b-planning`, R2 `ploeg-b-backups`/`ploeg-b-documents`) en `prive-huishoudboekje` zijn niet aangeraakt. `ploeg-b-checkpoint-production-20261211` blijft als rollbackreferentie; `ploeg-b-checkpoint-test-20261211` blijft (oranje: genoemd in P0-MASTER-CHECKLIST als bewijs van de versiewisseltest).
