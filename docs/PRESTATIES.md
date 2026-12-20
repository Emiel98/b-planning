# Prestaties en databasebelasting (P7.7)

Twee soorten meting, steeds met bron:

- **Cloudflare**: D1-analytics van de staging-database `ploeg-b-planning-test`, opgevraagd met de alleen-lezen Cloudflare-koppeling (GraphQL `d1AnalyticsAdaptiveGroups`). Productie is niet bevraagd.
- **Lokaal**: `node scripts/qa/perf.mjs`. Gemeten met de lokale D1-shim (node:sqlite) en fictieve gegevens. De aantallen query's en de responsgrootte zijn vergelijkbaar met Cloudflare. De absolute tijden zijn dat niet.

## 1. Staging-D1 per dag (Cloudflare, opgevraagd 17-12-2026)

| Datum | Leesquery's | Gelezen rijen | Schrijfquery's | Geschreven rijen |
|---|---:|---:|---:|---:|
| 08-12 | 17.723 | 430.111 | 3.216 | 3.546 |
| 11-12 | 19.545 | 575.064 | 3.256 | 3.632 |
| 14-12 | 27.256 | 790.232 | 3.260 | 3.630 |
| 15-12 | 26.451 | 774.766 | 3.210 | 3.607 |
| 16-12 | 49.131 | **260.946** | 3.124 | 3.921 |

Op 16-12 vond veel testverkeer plaats: veel query's door de P7-proeven en de herhaalde schermcontroles. Toch daalden de gelezen rijen met ongeveer 66% ten opzichte van 15-12. De oorzaak is de eerder opgeleverde verlaging van het leesverbruik, die op 16-12 actief werd. De vergelijking is grof, want het gebruik verschilt per dag.

**Rustige uren op 16-12** (geen gebruikers, alleen de vijfminutencron): ongeveer 432 gelezen rijen per uur, 108 schrijfquery's per uur en 120 geschreven rijen per uur. Dat zijn per cronrun ongeveer 9 schrijfacties: de systeemcontroles leggen hun uitkomst en tijdstip vast. Zonder die vastlegging zou een controle na 15 minuten als *verouderd* gelden, dus dit is bewust. Per dag zijn dat ongeveer 2.900 geschreven rijen. De gratis limiet is 100.000 per dag.

Gemiddelde batchtijd van D1-query's in rustige uren: 0,3–0,4 ms (Cloudflare).

## 2. Per aanvraag (lokaal, 17-12-2026)

| Route | Rol | Query's | Respons | Tijd (lokaal) |
|---|---|---:|---:|---:|
| `/api/bootstrap` | supervisor | 26 | 3,7 kB | 3,4 ms |
| `/api/bootstrap` | operator | 22 | 1,1 kB | 2,9 ms |
| `/api/supervisor-dashboard` | supervisor | 19 | 0,6 kB | 2,0 ms |
| `/api/personnel-forecast` | supervisor | 17 | < 0,1 kB | 1,5 ms |
| `/api/process` | supervisor | 15 | 5,3 kB | 1,4 ms |
| `/api/documents` | supervisor | 15 | 0,3 kB | 1,6 ms |
| `/api/duty-tasks` | supervisor | 23 | 0,6 kB | 2,7 ms |
| `/api/notifications/unread` | operator | 13 | < 0,1 kB | 2,6 ms |
| `/api/system-status` | hoofdbeheerder | 15 | 1,1 kB | 2,2 ms |
| `/api/admin-dashboard` | hoofdbeheerder | 46 | 3,2 kB | 4,3 ms |
| `/` (applicatie) | supervisor | 15 | 826 kB, 175 kB gzip voor de pagina | 21,5 ms |

Iedere aanvraag met sessie doet ongeveer 13 kleine query's voor identiteit, vergrendeling, apparaat, tijdelijke functie, rechtenrevisie en uitzonderingen. Die zijn bewust. Rechten en sessies worden bij iedere aanvraag opnieuw gecontroleerd (P7.5). Rolrechten komen uit een cache met revisiecontrole (één rij).

## 3. Gevonden en verbeterd

- **Schrijfactie bij iedere aanvraag.** Het *laatst gezien*-tijdstip van een apparaat werd bij iedere API-aanvraag naar D1 geschreven. Dat gebeurde dus ook bij iedere poll van een open scherm. Nu gebeurt dat hoogstens eens per 5 minuten per apparaat, of als de browser verandert. Test: `tests/device-touch.test.mjs`. Effect: bij een open scherm dat elke 20 seconden pollt, gaat het van ongeveer 180 naar 12 geschreven rijen per uur per apparaat. Dit is berekend, nog niet gemeten in Cloudflare. Meet het na een vergelijkbare werkdag opnieuw met dezelfde GraphQL-query.
- Het supervisor-dashboard leest de nieuwe productie- en meldingsgegevens alleen met het juiste recht en met een `LIMIT`. Daarvoor zijn twee extra query's nodig.
- De samenvatting van de systeemstatus voor het beheerdersdashboard doet geen extra aanvragen voor back-ups en synchronisatie. Dit is getest (`system-status.test.mjs`).

## 4. Bewaard

De optimalisaties van P1–P6 blijven getest:

- vijfminutencron (`cron-d1-usage.test.mjs`, `p0-cron.test.mjs`);
- rechtencache (`rights-cache.test.mjs`);
- revisiesynchronisatie (`sync-revision.test.mjs`): een ongewijzigde poll slaat de volledige momentopname over;
- deltasynchronisatie (`delta-sync.test.mjs`);
- inactieve schermen pollen minder vaak (`sync-idle.test.mjs`).

## 5. Back-up en herstel

Zie [HERSTELPROCEDURES.md](HERSTELPROCEDURES.md) en de tests `full-backup-restore`, `business-restore`, `backup-retention`, `backup-monitoring`, `document-backup` en `backup-watchdog-regression`. Daarin zitten een geïsoleerd volledig herstel, documentherstel, de compatibiliteit van oudere herstelpunten (legacy-digest) en de bewaartermijn. Een herstelproef op productie is niet uitgevoerd. Dat mag alleen met toestemming en nooit destructief.
