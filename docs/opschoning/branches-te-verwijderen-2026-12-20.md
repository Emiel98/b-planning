# Te verwijderen branches – 2026-12-20

Op verzoek van de eigenaar ("Ruim dit op", 20-12 11:59). Opnieuw gecontroleerd op 20-12: alle 28 branchtips zijn ongewijzigd ten opzichte van deze lijst, het archief is geverifieerd (`git bundle verify`).

**Blijven staan:** `main`, `staging`, `android-release-1.4` (huidige Android-release), `android-release-1.2` (zit volledig in 1.4; release-workflow), `android-release-1.3` en `android-v1.1` (Android-code die nergens anders staat) en de 7 `dependabot/*`-branches (open voorstellen; Dependabot-PR's worden nooit automatisch samengevoegd). Het script slaat `main`, `staging` en `android*` altijd over.

**Opgenomen in staging en main (20):** alleen nog namen; hun commits zitten volledig in beide. Nieuw ten opzichte van 17-12: `feat/gedeeld-dienstconcept`, `fix/opstart-gedeelde-init`, `ui/werkzaamheid-dialoog`.

**Archief (8):** oude featurebranches; hun commits staan in [archief/oude-featurebranches-2026-12-17.bundle](archief/oude-featurebranches-2026-12-17.bundle). Herstel: `git fetch docs/opschoning/archief/oude-featurebranches-2026-12-17.bundle refs/heads/arch/<naam>:refs/heads/<naam>`.

Uitvoeren: GitHub → Actions → *Branch-opschoning* → Run workflow (eerst zonder vinkje = droogloop, daarna met *Echt verwijderen*), of lokaal `bash scripts/opschoning/verwijder-geintegreerde-branches.sh --uitvoeren`.

| Branch | Commit | Opgenomen in | Laatste commit | Toelichting |
|---|---|---|---|---|
| `backup/main-before-merge-20261206` | `9ecc3997267d239a4551be31460553573ee15765` | staging en main | 2026-12-05 | — |
| `backup/staging-before-integration-20261205` | `7e4385c5a0258a45e2cc9e5a8a9bdcb791f851ec` | staging en main | 2026-12-05 | — |
| `backup/staging-before-merge-20261206` | `8985739f5177d5e66d1fb6402ab535aae29b4523` | staging en main | 2026-12-05 | — |
| `development` | `24eae37a71787d5fed568446855dafc0a176ec6c` | staging en main | 2026-12-03 | — |
| `feat/gedeeld-dienstconcept` | `5501416ce610cbb1e16005ea8a5baf2f2ba8995d` | staging en main | 2026-12-20 | — |
| `fix/opstart-gedeelde-init` | `a20380a6d2233949a31493cafc4d9decd84e57ce` | staging en main | 2026-12-20 | — |
| `opschoning/2026-12-17` | `3e129d76c93080fed3ad8f8cb12ded9a0980c4c8` | staging en main | 2026-12-17 | — |
| `release/backup-dialog-r2-status` | `e8a1c287dfc12c1980cdf9befecc270396504fa2` | staging en main | 2026-12-12 | — |
| `release/combined-reports-operator-tasks` | `3b6eec5c9e74459fce78487dea39d250204da6f6` | staging en main | 2026-12-12 | — |
| `release/enforce-report-print-permissions` | `7919c0b2209481d6716fcc8d9ee9945bda52b41c` | staging en main | 2026-12-12 | — |
| `release/forecast-process-coverage` | `ddc0763cc65bdb26df19be53627d3c1b0544fa56` | staging en main | 2026-12-13 | — |
| `release/forecast-supervision-availability` | `226753f8217ae293d74cef0b68e775a55ae1a3c6` | staging en main | 2026-12-12 | — |
| `release/guarded-business-restore` | `0a2080e4055b4d35a8e5f2ec6d23788990ad8cfb` | staging en main | 2026-12-12 | — |
| `release/ios-pwa-main` | `2ad81ca9be628162b9533a7553b30c4f9d62301d` | staging en main | 2026-12-13 | — |
| `release/mobile-navigation-production` | `e1dd54741cd3f494d93979f19901fb5231291bc7` | staging en main | 2026-12-07 | — |
| `release/personnel-planning-20261205` | `b47b6c155c6a14ec45a3a9614d86aca6a507266a` | staging en main | 2026-12-05 | — |
| `release/urenplanning-zonder-tijdstippen` | `eb08863a6ff177a76e7a3fee092172dae81a95ce` | staging en main | 2026-12-13 | — |
| `release/verified-backups-20261211` | `5f3c65b60914dcd19e3279a8abbe2e22589e35d4` | staging en main | 2026-12-12 | — |
| `release/web-push-device-check` | `e32fc7555b61c2fa922ed3a014670aad60f2a84d` | staging en main | 2026-12-13 | — |
| `ui/werkzaamheid-dialoog` | `e0f192181337fa674aaa3eb554b540acb0dba07d` | staging en main | 2026-12-20 | — |
| `document-owner-delete` | `23ee15b0afc944b22f7d230809704fc7323a8f56` | archief | 2026-12-05 | Definitief verwijderen van documenten door de hoofdbeheerder (staat in staging: document-centre, worker.js) |
| `feature/expanded-bevoegdheden` | `5b309a2c482a32f649ab3750d61b9c03232f7a9d` | archief | 2026-12-01 | Uitgebreide bevoegdheden (vervangen door de rechtencatalogus, tests/permissions.test.mjs) |
| `feature/operator-verwijderen` | `25ccbac3f6b6580df3af61c7e7f2eb691ad2d282` | archief | 2026-12-01 | Operator verwijderen (staat in staging: tests/operator-deletion.test.mjs) |
| `feature/report-validation-hardening` | `37d29956f204de8091dd16995d59dc5888b53405` | archief | 2026-12-01 | Rapportvalidatie extra diensten (staat in staging: tests/shift-close-report-validation.test.mjs) |
| `integration/p0-browser-20261214` | `0675c0160cd901602af1b00524b7849386be0a90` | archief | 2026-12-14 | Browser- en PDF-controles P0 (vervangen door tests/qa-browser.mjs) |
| `integration/staging-rebuild-20261205` | `662f1e1efe7b28da19d85fe882b06e363ebc3e59` | archief | 2026-12-05 | Herstel staging-isolatie (staat in staging: staging-worker.js, tests/staging-isolation.test.mjs) |
| `native-push-production` | `3bb6326d38e6f3885dc69828d09ee669a85b1c3e` | archief | 2026-12-05 | Native pushmodule voor productie (staat in staging: native-push.js, tests/native-push.test.mjs) |
| `planning-activity-cards` | `51f71f4baa857c10945dcab366116c529916a28f` | archief | 2026-12-05 | Activiteitkleuren op planningkaarten (staat in staging: worker.js) |
