# Functionele eindcontrole (P7.9)

Stand: 17-12-2026, staging na PR #168 en de PR's van deze ronde. Main en productie zijn ongewijzigd: main staat op `0e59976` en de productie-Worker is laatst gedeployed op 15-12-2026 22:46 UTC.

## Bewijs eindronde

Alles is lokaal gemeten met fictieve gegevens, tenzij anders vermeld.

- **Node-tests:** 578 geslaagd en 0 mislukt (`npm run check`). De D1-migratietest is geslaagd.
- **Browsersuites (Chromium 158):** alle 11 suites zijn gedraaid. Er zijn geen JavaScript-fouten gevonden.

| Suite | Uitkomst |
|---|---|
| standaard | 82 schermen zonder fouten, synchronisatie geslaagd |
| `--delta` | deltasynchronisatie bereikt de andere sessie |
| `--production` | OK op 390 en 1440 px |
| `--planning` | 30 dagen, vrije dagen, vervanging, opleiding, gedeeltelijke capaciteit en heropenen |
| `--process` | alle tabbladen, sjabloon, storing, berekening, toepassen, 390 px zonder overloop |
| `--admin` | geslaagd |
| `--print-access` | geslaagd |
| `--reports-pdf` | staand en liggend, geen fouten |
| `--forecast-pdf` | staand en liggend, geen fouten |
| `--theme` | donker: 0 contrastafwijkingen op 390 px |
| `--recovery` | herstel bevestigd op 390 en 1440 px, na aanpassing van de verwachte koptekst (zie hieronder) |

- **Toelichting `--recovery`:** de suite verwachtte nog de oude koptekst *Herstelpunten*. Volgens de §3-menustructuur heet het scherm nu *Back-up & herstel*. De test is aangepast aan de bedoelde naam; de functionaliteit is niet gewijzigd. Daarna is herstel bevestigd op 390 en 1440 px.
- **UI-audit:** 873 schermtoestanden (97 schermen × 4 rollen × 7 breedtes, licht en donker). Uitkomst: 0 overloop en 0 JavaScript-fouten. De laatste punten zijn opgelost en gericht hergemeten, zie UI-KWALITEIT.md.
- **Rechtenaudit:** alle 139 bevoegdheden zijn afzonderlijk via de server getest, zie RECHTENAUDIT.md.
- **Integratieproef:** de samenvoeging van main en staging is alleen lokaal geprobeerd, zonder te pushen. Daarna slaagden 575 van de 577 tests, zie PRODUCTIEVOORBEREIDING.md.

## Overzicht per opdrachtpunt

Legenda: ✓ = gedaan met bewijs, — = niet van toepassing, **open** = nog te doen, met de reden.

| Punt | Geïmplementeerd | Automatisch getest | Browser getest | Beveiliging getest | Op staging | Praktijkacceptatie | Bewijs | Blokkade |
|---|---|---|---|---|---|---|---|---|
| P1–P6 | ✓ | ✓ | ✓ | ✓ | ✓ | **open** | EINDOVERZICHT.md; alle tests opnieuw groen | Praktijktesten eigenaar (PRAKTIJKTESTEN.md) |
| P7.1 Handboeken (PDF) | ✓ 7 handboeken, echte schermafdrukken | ✓ handbooks.test | ✓ capture/build | ✓ vertrouwelijk alleen hoofdbeheerder | ✓ | **open** | handboeken/dist | Eigenaar leest na en publiceert |
| P7.2 Handboeken in Documentencentrum | ✓ | ✓ | ✓ | ✓ directe links, PDF, API | ✓ | **open** | handbooks.js | Publiceren door hoofdbeheerder |
| P7.3 Testcentrum | ✓ | ✓ staging-access | ✓ | ✓ alleen staging, geen echte berichten | ✓ | **open** | TESTCENTRUM.md | 22 praktijktesten vastleggen |
| P7.4 Procesbeheer 2.0 | ✓ | ✓ process-api/plan/graph | ✓ `--process` | ✓ rechten per actie | ✓ | **open** | PROCESBEHEER.md | Ontbrekende procesgegevens (KNOWN-ISSUES); merge met Rekenmodule na R2 |
| P7.5 Rechten en beveiliging | ✓ | ✓ rights-matrix (139), passkey-guard | — | ✓ | ✓ | **open** | BEVEILIGINGSCONTROLE.md, RECHTENAUDIT.md | Passkey en MFA op toestel |
| P7.6 Mobiel en apparaten | ✓ | ✓ | ✓ emulatie | ✓ | ✓ | **open** | MOBIEL.md | Fysieke toestellen, test-APK |
| P7.7 Prestaties en back-up | ✓ | ✓ device-touch, cron, sync | — | — | ✓ | **open** | PRESTATIES.md (Cloudflare + lokaal) | Meting na een werkdag |
| P7.8 Codekwaliteit | ✓ | ✓ unused-code, quality | — | ✓ | ✓ | — | CODEKWALITEIT.md | TS-01 (opsplitsen worker.js) |
| P7.9 Eindcontrole | ✓ dit document | ✓ | ✓ | ✓ | ✓ | — | | |
| P7.10 Productievoorbereiding | ✓ plan en lokale proef | ✓ 575/577 op het integratieresultaat | — | ✓ configuratie gescheiden | — | — | PRODUCTIEVOORBEREIDING.md | Toestemming eigenaar |
| P7.11 Professionalisering A–R | ✓ | ✓ theme, api-feedback, account-detail, dashboard | ✓ UI-audit, 7 breedtes | ✓ | ✓ | **open** | UI-KWALITEIT.md, docs/evidence/p7-11 | Beoordeling eigenaar |
| P7.12 GitHub-opschoning | ✓ inventaris en script | ✓ droogloop | — | ✓ | — | — | opschoning/ | Eén klik eigenaar (workflow) |
| P7.13 Cloudflare-opschoning | ✓ uitgevoerd met toestemming | ✓ hersteltest per database | — | ✓ | — | — | OPSCHONINGSLOGBOEK.md | — |
| P7.16 Instellingenbeheer | ✓ rechtstreeks bewerken | ✓ admin-settings | ✓ `--admin` | ✓ | ✓ | **open** | BEHEERDERSDASHBOARD-EN-INSTELLINGEN.md | Praktijktest |
| P7.22 Beheerdersdashboard | ✓ alle in-app bronnen | ✓ | ✓ | ✓ alleen-lezen tokens | ✓ | **open** | admin-dashboard.js | CF_STATUS_TOKEN (toestemming) |
| P7.23 Onderhoud | ✓ | ✓ migrations, api-doc, release, tech-debt | — | ✓ route-guard | ✓ | — | ARCHITECTUUR, MIGRATIES, API, HERSTELPROCEDURES | TS-06/TS-07 |
| §3 Menustructuur | ✓ | ✓ quality | ✓ | — | ✓ | **open** | | Praktijkcontrole |

## Bedrijfsregels van de intelligente personeelsplanning

Alle regels zijn bewaakt door de bestaande pariteitstests: browser en server rekenen gelijk, getest in `forecast-server-parity`, `personnel-planning`, `planning-policy-api` en `account-planning-role`. Daarnaast is de browsersuite `--planning` gebruikt.

De volgende regels zijn opnieuw groen:

- beschikbaarheid en gedeeltelijke afwezigheid;
- kwalificatieplicht, opleiding en begeleiding;
- leidinggevende functies en vervanging van de supervisor;
- functiegebonden inzetbeperkingen;
- minimale en gewenste bezetting, de bovengrens van procesuren, en prioriteiten;
- voorkeuren, waaronder vaste "liever niet";
- vastgezette werkzaamheden, pauze en schoonmaak;
- combineerbaarheid;
- beschikbare en toegewezen uren;
- extern overwerk;
- productieafhankelijke uren;
- bescherming van afgesloten diensten.
