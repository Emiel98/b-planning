# Opschoningslogboek

Iedere verwijderende actie volgt de verplichte procedure uit P7.13-I. Er worden alleen groene acties zelfstandig uitgevoerd.

- **Groen:** zelfstandig, aantoonbaar veilig en herstelbaar.
- **Oranje:** eerst onderzoeken; alleen uitvoeren na bewijs dat het groen is.
- **Rood:** uitsluitend met uitdrukkelijke toestemming van de eigenaar.

| Datum | Onderdeel | Actie | Klasse | Bewijs van veiligheid | Herstel | Resultaat |
|---|---|---|---|---|---|---|
| 2026-12-16 | 114 GitHub-branches | Verwijderen voorbereid | Groen | Tip is voorouder van `staging` (compare ahead_by=0, lokaal `git merge-base --is-ancestor`); geen open PR; geen verwijzing in workflows/scripts/config | [branches-verwijderd-2026-12-16.md](branches-verwijderd-2026-12-16.md) met naam + SHA | **Niet uitgevoerd:** de ontwikkelomgeving van de assistent mag geen branches verwijderen (GitHub-proxy weigert met HTTP 403). Droogloop van het script: 113 veilig, 1 overgeslagen (`docs/final-overview-20261216`, niet als voorouder aantoonbaar). |
| 2026-12-16 | D1 `ploeg-b-drill-20261210-source` | Export → hersteltest (lokaal SQLite, 6/6 tabellen gelijk) → verwijderd | Groen (toestemming 13:20) | Geen binding in enige Worker; alleen genoemd in historisch bewijs (IMPLEMENTATION_STATUS) | `r2://ploeg-b-opschoning-archief/d1/ploeg-b-drill-20261210-source.sql` sha256 `8b6ff4d3…63a5` | Verwijderd |
| 2026-12-16 | D1 `ploeg-b-drill-20261210-target` | Export → hersteltest in tijdelijke D1 (tabellen, rijen en schemaobjecten identiek) → verwijderd | Groen | idem | `d1/ploeg-b-drill-20261210-target.sql` sha256 `4f0e2894…ec30` | Verwijderd |
| 2026-12-16 | D1 `ploeg-b-restore-verification-20261210` (bevat kopie productiegegevens van 10 dec) | idem; 2 tabellen, 108 rijen | Groen | idem; archief privé in eigen bucket, niet in Git | `d1/ploeg-b-restore-verification-20261210.sql` sha256 `20b56e05…7d44` | Verwijderd |
| 2026-12-16 | D1 `ploeg-b-p0-restore-test-20261215` | idem; 59 tabellen, 0 rijen | Groen | idem | `d1/ploeg-b-p0-restore-test-20261215.sql` sha256 `c5ee3740…4e08` | Verwijderd |
| 2026-12-16 | D1 `ploeg-b-drill-lock-20261212` | idem; 57 tabellen, 5 rijen, 75 schemaobjecten | Groen | idem; bewijs docs/evidence/2026-12-12-closed-shift-restore.json blijft | `d1/ploeg-b-drill-lock-20261212.sql` sha256 `364790e9…d044` | Verwijderd |
| 2026-12-16 | D1 `ploeg-b-drill-admin-20261212` | idem; 60 tabellen, 41 rijen, 78 schemaobjecten | Groen | idem | `d1/ploeg-b-drill-admin-20261212.sql` sha256 `97c67bb5…e8bb` | Verwijderd |
| 2026-12-16 | D1 `ploeg-b-drill-forecast-20261212` | idem; 52 tabellen, 397 rijen, 68 schemaobjecten | Groen | idem | `d1/ploeg-b-drill-forecast-20261212.sql` sha256 `113c3919…4937` | Verwijderd |
| 2026-12-16 | D1 `ploeg-b-opschoning-hersteltest` (tijdelijk, alleen voor de hersteltest) | Aangemaakt en na de proef verwijderd | Groen | Door deze opschoning zelf gemaakt | – | Verwijderd |
| 2026-12-16 | R2 `ploeg-b-drill-20261210-backups` (16 obj.), `-documents` (5), `-restored` (4) | Alle objecten gekopieerd, grootte per object geverifieerd, sha256 vastgelegd → objecten en bucket verwijderd | Groen | Geen R2-binding in enige Worker | `r2://ploeg-b-opschoning-archief/r2/<bucket>/<sleutel>` | Verwijderd |
| 2026-12-16 | Workers `ploeg-b-restore-drill-20261210`, `ploeg-b-drill-lock-20261212` | Script (317 bytes, placeholder) gearchiveerd → verwijderd | Groen | Geen bindings, geen cron, workers.dev uit, geen route | `workers/<naam>.js` sha256 `6f1122a5…` / `7aa9c01e…` | Verwijderd |
| 2026-12-17 | Worker `ploeg-b-checkpoint-test-20261211` | Alle 20 versies (9 unieke scripts) en 10 deployments gearchiveerd, teruggelezen en sha256 bevestigd → verwijderd | Rood → toestemming eigenaar 17-12 11:27 ("Ruim meteen github en cloudflare op") | Huidige versie was een plaatshouder (410). Geen bindings, routes, cron of secrets en workers.dev uit. Geen enkele Worker verwijst ernaar (STAGING_HEALTH van productie wijst naar `ploeg-b-planning-test`). Alleen genoemd in historisch bewijs (P0-MASTER-CHECKLIST, versiewissel 14-12) | `r2://ploeg-b-opschoning-archief/workers/ploeg-b-checkpoint-test-20261211/manifest.json` sha256 `d756e413…4535` + `modules/<sha256>.mjs` (geheime waarden nooit gearchiveerd) | Verwijderd |
| 2026-12-17 | 153 GitHub-branches (141 in staging, 12 in main) | Nieuwe lijst opgesteld en droogloop uitgevoerd: 153 veilig, 0 overgeslagen | Groen | Tip is voorouder van `origin/staging` of `origin/main`. Geen open PR's (0). Geen verwijzing in workflows, scripts of configuratie | [branches-te-verwijderen-2026-12-17.md](branches-te-verwijderen-2026-12-17.md) met naam en SHA | **Verwijderd door de eigenaar** (17-12, lokaal script; de assistent mocht niet verwijderen, HTTP 403). Om 11:59 gecontroleerd met `git ls-remote`: 0 van de 153 nog aanwezig. Er resteren 30 branches: 21 beschermd, 8 met niet-samengevoegd werk en `opschoning/2026-12-17`. *Automatically delete head branches* staat aan (`delete_branch_on_merge: true`). |
| 2026-12-17 | 25 GitHub-branches (17 in staging en main, 8 oude featurebranches) | Vervolglijst opgesteld. De 8 niet-samengevoegde branches zijn als git-archief bewaard; de hersteltest gaf 8/8 identieke commits. Droogloop: 25 veilig, 0 overgeslagen | Groen (17), oranje → groen na archivering (8) | De 17 zitten volledig in staging én main. Van de 8 staat elke functie in een nieuwere vorm met tests in staging; hun eigen commits staan in het archief (32 KB, in de repository) | [branches-te-verwijderen-2026-12-17b.md](branches-te-verwijderen-2026-12-17b.md), [archief/oude-featurebranches-2026-12-17.bundle](archief/oude-featurebranches-2026-12-17.bundle) | Uitvoeren door de eigenaar (zelfde opdracht). Daarna blijven over: `main`, `staging`, `android-release-1.2`, `android-release-1.3`, `android-v1.1` |
| 2026-12-20 | 28 GitHub-branches (20 in staging en main, 8 in geverifieerd archief) | Lijst vernieuwd op verzoek eigenaar; tips en archief opnieuw gecontroleerd; droogloop uitgevoerd | Groen | Verwijderen vanuit de omgeving van de assistent geeft HTTP 403; geen omweg gebruikt | [branches-te-verwijderen-2026-12-20.md](branches-te-verwijderen-2026-12-20.md) | Uitvoeren door de eigenaar via Actions → Branch-opschoning. Blijven: main, staging, 4 × android*, 7 × dependabot/* |

## Archief

Nieuwe privébucket `ploeg-b-opschoning-archief` (WEUR, geen publieke toegang, geen lifecycle-regel). Bevat de SQL-exports en objectkopieën hierboven. Volgorde in iedere export: tabellen, gegevens, indexen/triggers; `PRAGMA defer_foreign_keys=ON`. Herstel: `wrangler d1 create <naam>` en `wrangler d1 execute <naam> --remote --file <export>.sql`. Verwijder deze bucket pas na uw besluit; hij is klein (≈ 0,6 MB).

## Wachten op toestemming (rood)

| Onderdeel | Voorgestelde actie | Waarom rood |
|---|---|---|
| Worker `ploeg-b-checkpoint-production-20261211` | Behouden tot na de productie-integratie, daarna archiveren en verwijderen zoals de test-checkpoint | Hulp-Worker voor herstelpunten van productie. De huidige versie is een plaatshouder (410), zonder bindings of secrets, maar 17 oudere versies waren gekoppeld aan de productie-D1 en -R2 |

## Bewust behouden (oranje)

- `android-release-1.2` (trigger van de release-workflow), `android-release-1.3` (enige plek met de Android-code voor native push, nodig voor D4) en `android-v1.1` (Android-broncode van versie 1.1, staat nergens anders).
- `release/*`, `backup/*` en `development` stonden hier eerder. Op 17-12 bleken ze volledig in staging én main te zitten; ze staan nu op de vervolglijst. Hun SHA's staan in die lijst, dus herstel blijft mogelijk.
- ~~8 branches met niet-samengevoegd werk~~: gearchiveerd en op de vervolglijst gezet (17-12). Het ging om: `document-owner-delete`, `feature/expanded-bevoegdheden`, `feature/operator-verwijderen`, `feature/report-validation-hardening`, `integration/p0-browser-20261214`, `integration/staging-rebuild-20261205`, `native-push-production`, `planning-activity-cards`. Er gebeurt pas iets mee nadat de inhoud per branch is beoordeeld.
- R2 `ploeg-b-opschoning-archief` – bevat de herstelexports en het archief van de verwijderde Workers.
- GitHub-artifacts (7, ≈ 6,9 MB) – verlopen vanzelf volgens het bewaarbeleid van GitHub Actions.

## Branchopschoning uitvoeren (eigenaar)

De workflow *Branch-opschoning* is nu nog niet te starten. GitHub start een handmatige workflow alleen vanaf de standaardbranch (`main`), en de workflow staat alleen op staging. Na de productie-integratie kan het wel: GitHub → Actions → **Branch-opschoning** → *Run workflow* (eerst zonder vinkje).

Tot dan doe je het op je eigen computer, met git en je eigen GitHub-toegang:

```bash
git clone https://github.com/emiellotharverhagen-cpu/b-planning && cd b-planning && git checkout staging
bash scripts/opschoning/verwijder-geintegreerde-branches.sh             # droogloop: toont "zou weg" per branch
bash scripts/opschoning/verwijder-geintegreerde-branches.sh --uitvoeren # verwijderen
```

Het script gebruikt de nieuwste lijst in deze map. Per branch controleert het opnieuw dat de tip ongewijzigd is en volledig in staging of main zit; anders slaat het de branch over. Beschermde namen worden nooit geraakt.

Om te voorkomen dat er opnieuw zoveel branches blijven staan: GitHub → Settings → General → **Automatically delete head branches** aanzetten. Dan verwijdert GitHub een branch zodra de PR is samengevoegd. Dit is een repository-instelling; de assistent mag die niet wijzigen.
