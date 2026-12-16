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

## Archief

Nieuwe privébucket `ploeg-b-opschoning-archief` (WEUR, geen publieke toegang, geen lifecycle-regel). Bevat de SQL-exports en objectkopieën hierboven. Volgorde in iedere export: tabellen, gegevens, indexen/triggers; `PRAGMA defer_foreign_keys=ON`. Herstel: `wrangler d1 create <naam>` en `wrangler d1 execute <naam> --remote --file <export>.sql`. Verwijder deze bucket pas na uw besluit; hij is klein (≈ 0,6 MB).

## Wachten op toestemming (rood)

| Onderdeel | Voorgestelde actie | Waarom rood |
|---|---|---|
| Worker `ploeg-b-checkpoint-test-20261211` | Verwijderen | Mogelijke rollbackreferentie |
| Worker `ploeg-b-checkpoint-production-20261211` | Behouden tot na de productie-integratie | Rollback van productie |

## Bewust behouden (oranje)

- `release/*`, `backup/*`, `development` – historische en rollbackreferenties.
- 23 branches met niet-geïntegreerde commits – inhoud wordt per branch beoordeeld voordat er iets mee gebeurt.
- GitHub-artifacts (7, ≈ 6,9 MB) – verlopen vanzelf volgens het bewaarbeleid van GitHub Actions.

## Branchopschoning uitvoeren (eigenaar)

GitHub → Actions → **Branch-opschoning** → *Run workflow* (eerst zonder vinkje = droogloop; daarna met *Echt verwijderen*). De workflow gebruikt alleen het eigen tijdelijke token van de repository (contents: write) en dezelfde controles als het script. Of lokaal:

```bash
git clone https://github.com/emiellotharverhagen-cpu/b-planning && cd b-planning
bash scripts/opschoning/verwijder-geintegreerde-branches.sh             # droogloop
bash scripts/opschoning/verwijder-geintegreerde-branches.sh --uitvoeren # verwijderen
```

Het script controleert per branch opnieuw dat de tip ongewijzigd is en volledig in staging zit; anders slaat het de branch over.
