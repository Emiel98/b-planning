# Opschoningslogboek

Iedere verwijderende actie volgt de verplichte procedure uit P7.13-I. Er worden alleen groene acties zelfstandig uitgevoerd.

- **Groen:** zelfstandig, aantoonbaar veilig en herstelbaar.
- **Oranje:** eerst onderzoeken; alleen uitvoeren na bewijs dat het groen is.
- **Rood:** uitsluitend met uitdrukkelijke toestemming van de eigenaar.

| Datum | Onderdeel | Actie | Klasse | Bewijs van veiligheid | Herstel | Resultaat |
|---|---|---|---|---|---|---|
| 2026-12-16 | 114 GitHub-branches | Verwijderen voorbereid | Groen | Tip is voorouder van `staging` (compare ahead_by=0, lokaal `git merge-base --is-ancestor`); geen open PR; geen verwijzing in workflows/scripts/config | [branches-verwijderd-2026-12-16.md](branches-verwijderd-2026-12-16.md) met naam + SHA | **Niet uitgevoerd:** de ontwikkelomgeving van de assistent mag geen branches verwijderen (GitHub-proxy weigert met HTTP 403). Droogloop van het script: 113 veilig, 1 overgeslagen (`docs/final-overview-20261216`, niet als voorouder aantoonbaar). |

## Wachten op toestemming (rood)

| Onderdeel | Voorgestelde actie | Waarom rood |
|---|---|---|
| D1: 7 drill-/herstelproefdatabases (`ploeg-b-drill-*`, `ploeg-b-restore-verification-20261210`, `ploeg-b-p0-restore-test-20261215`) | Verwijderen na export | Volledige database |
| R2: `ploeg-b-drill-20261210-backups/-documents/-restored` | Leegmaken en verwijderen | Volledige bucket |
| Workers `ploeg-b-restore-drill-20261210`, `ploeg-b-drill-lock-20261212` | Verwijderen | Worker-verwijdering; gekoppeld aan de drill-resources |
| Worker `ploeg-b-checkpoint-test-20261211` | Verwijderen | Mogelijke rollbackreferentie |
| Worker `ploeg-b-checkpoint-production-20261211` | Behouden tot na de productie-integratie | Rollback van productie |

## Bewust behouden (oranje)

- `release/*`, `backup/*`, `development` – historische en rollbackreferenties.
- 23 branches met niet-geïntegreerde commits – inhoud wordt per branch beoordeeld voordat er iets mee gebeurt.
- GitHub-artifacts (7, ≈ 6,9 MB) – verlopen vanzelf volgens het bewaarbeleid van GitHub Actions.

## Branchopschoning uitvoeren (eigenaar)

```bash
git clone https://github.com/emiellotharverhagen-cpu/b-planning && cd b-planning
bash scripts/opschoning/verwijder-geintegreerde-branches.sh             # droogloop
bash scripts/opschoning/verwijder-geintegreerde-branches.sh --uitvoeren # verwijderen
```

Het script controleert per branch opnieuw dat de tip ongewijzigd is en volledig in staging zit; anders slaat het de branch over.
