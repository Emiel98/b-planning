# P7 – Centraal voortgangsdocument

Dit document is het hervattingspunt voor P7. Iedere sessie (mens of AI-assistent) leest dit eerst, werkt de status bij en commit het mee in de PR. Bron van de opdracht: de P7-opdracht van de eigenaar van 2026-12-16 (P7.1 t/m P7.13, P7.16, P7.22, P7.23).

Statussen: Niet gestart · In uitvoering · Geïmplementeerd · Automatisch getest · Gepubliceerd op staging · Praktijktest vereist · Geblokkeerd · Volledig geaccepteerd.

## Vaste grenzen

- Alleen branches vanaf `origin/staging`, PR's naar `staging`. `main` blijft op `0e59976` tot uitdrukkelijke toestemming.
- Geen productiedata, productie-Worker (`ploeg-b-planning`), productie-D1 (`ploeg-b-planning`) of productie-R2 (`ploeg-b-backups`, `ploeg-b-documents`) wijzigen.
- `prive-huishoudboekje` (Worker + D1) is een ander project: nooit aanraken.
- Geen force-push, geen secrets lezen/roteren, geen betaalde diensten, geen Firebase.
- Opschonen alleen volgens [het veiligheidsschema](opschoning/OPSCHONINGSLOGBOEK.md) (groen/oranje/rood).

## Beginsituatie (2026-12-16)

| Onderdeel | Waarde |
|---|---|
| staging | `55f32fb` (P1–P6, PR #129–#146), Workers Builds geslaagd |
| main | `0e59976878448e6b7391646813167ee7d39cdeea` (ongewijzigd) |
| Open PR's | 0 |
| Tests | 510 Node-tests + 2 D1-tests geslaagd; browser-QA 82 schermen |
| Branches | 155 |
| Inventaris | [INVENTARIS-GITHUB-CLOUDFLARE.md](INVENTARIS-GITHUB-CLOUDFLARE.md) |

## Status per opdrachtpunt

| Punt | Onderwerp | Status | Bewijs / PR | Volgende stap |
|---|---|---|---|---|
| P1–P6 | Hercontrole | Gepubliceerd op staging · Praktijktest vereist | EINDOVERZICHT.md, PR #129–#146 | Praktijktesten (PRAKTIJKTESTEN.md) |
| P7.1 | Professionele handboeken (PDF) | Niet gestart | – | Na designsysteem en definitieve schermen |
| P7.2 | Handboeken in Documentencentrum | Niet gestart | – | Na P7.1 |
| P7.3 | Testcentrum (alleen staging) | Gecontroleerd tegen alle eisen · Praktijktest vereist | Ingebed in app, instructies per proef, werkelijk resultaat + screenshot, voortgang, 4 storingsscenario's, generator met voorbeeld/volledige set/herstel/accounts/vakanties/proces/storing, 14 scenario's; TESTCENTRUM.md | Extern overwerk/productieorders als generatoronderdeel (gedekt via scenario's en R-tests) |
| P7.4 | Procesbeheer 2.0 (wizard, route-editor) | Automatisch getest · Praktijktest vereist | Configuratiehulp, veldenuitleg + voorbeelden, tegenstrijdigheden, routestatus, routegraaf (vertakken/samenkomen/aandelen), kringloopcontrole, live editor, theoretisch vs uitvoerbaar schema zonder dubbele boeking, telling personeelsuren, berekeningsuitleg, grondstoffen; 6 nieuwe tests + browser-QA | Handmatige correctie in procesbeheer en samenvoegen met oude Rekenmodule (na praktijktest R2) |
| P7.5 | Rechten- en beveiligingsaudit | In uitvoering | route-access-matrix.test.mjs; nieuw: route-guard.test.mjs controleert alle 130 routes automatisch (anoniem alleen vaste publieke lijst; kapotte invoer nooit 500) – 2 fouten gevonden en opgelost | Volledige rechtenmatrix per rol tegen catalogus |
| P7.6 | Mobiel / Android-push zonder Firebase | Geblokkeerd (push) | KNOWN-ISSUES | Keuze eigenaar: UnifiedPush/ntfy vs. Firebase |
| P7.7 | Prestaties, betrouwbaarheid, back-up | In uitvoering | Gemeten: staging-D1 31.000 → ≈430 gelezen rijen/uur in rust | Productiewinst pas na productie-integratie |
| P7.8 | Codekwaliteit en modularisering | Niet gestart | – | – |
| P7.9 | Functionele eindcontrole | Niet gestart | – | Aan het einde |
| P7.10 | Productievoorbereiding (geen merge) | Niet gestart | – | Aan het einde |
| P7.11 | Designsysteem, donkere modus, WCAG | Automatisch getest | theme.js, DESIGNSYSTEEM.md, contrastmeting (--theme), menuzoekveld | Supervisor-dashboard herzien; screenshots 360–1920 px bij P7.1 |
| P7.12 | GitHub-inventaris en opschoning | Wacht op één klik eigenaar | Inventaris, logboek, script + workflow *Branch-opschoning* (droogloop 113 veilig) | Geen GitHub-connector beschikbaar die branches mag verwijderen; de sessie-proxy weigert dit. Eigenaar start de workflow. |
| P7.13 | Cloudflare-inventaris en opschoning | Uitgevoerd (met toestemming) | 7 D1, 3 R2, 2 Workers verwijderd na geverifieerde export en hersteltest; logboek | Checkpoint-test-Worker blijft (oranje) |
| P7.16 | Centraal instellingenbeheer | Rechtstreeks bewerken toegevoegd · Praktijktest vereist | app-settings.js, docs/BEHEERDERSDASHBOARD-EN-INSTELLINGEN.md, 10 tests + browser-QA | Instellingen die nu alleen via hun eigen scherm te wijzigen zijn, rechtstreeks bewerkbaar maken; designsysteem toepassen |
| P7.22 | Centraal beheerdersdashboard | Alle in-app bronnen gekoppeld · Praktijktest vereist | admin-dashboard.js, tests, browser-QA 390/1440 | Live GitHub/Cloudflare-gegevens actief zodra de eigenaar de twee alleen-lezen tokens instelt |
| P7.23 | Onderhoud en overdraagbaarheid | Automatisch getest · Gepubliceerd op staging na PR | A afhankelijkheden: AFHANKELIJKHEDEN.md + Dependabot; B updateproces: ONDERHOUD.md §4; C migraties: migrations.js, pb_migrations, schemacontrole, MIGRATIES.md, 9 tests (leeg/oud/fictief/herhaald/mislukt/herstel); D releasecontroles: release-check (geheimenscan, migratieregistratie, versie, RELEASE-BEWIJS), VERSIEBEHEER.md; E versiebeheer: release.js, 49.7.0, RELEASENOTES.md, Worker-versie via version_metadata; F ARCHITECTUUR.md; G DATABASE.md + API.md (gegenereerd, getest); H ONTWIKKELAARSHANDLEIDING.md, wrangler.example.jsonc, AGENTS.md; I HERSTELPROCEDURES.md (14 scenario's × 8 punten, onafhankelijke back-up onderzocht); J ONDERHOUD.md §6; K dashboard-sectie Onderhoud + herstelproef registreren + interval in instellingenbeheer; L tech-debt.js → TECHNISCHE-SCHULD.md (3 direct opgeloste fouten); M route-guard, quality (menu, bestandsgrootte, bundel, config), docs-actueel-tests; N Dependabot/CI zonder auto-merge | Miniflare 5 (TS-06), onafhankelijke back-up (TS-07, toestemming), statustokens (TS-08) |
| §3 | Definitieve menustructuur | Automatisch getest · browser-QA | Beheer & beveiliging in de gevraagde volgorde; subsecties van Beveiliging, Diensttijden/Menuvolgorde (in Applicatie-instellingen) en Gegevens & back-up (in Back-up & herstel) alleen los zichtbaar zonder toegang tot het hoofdscherm; browser- en servermenu gelijkgetrokken (procesbeheer, dashboard, instellingen en testcentrum ontbraken in de server-menuvolgorde); bewaakt door quality.test.mjs en admin-QA | Praktijkcontrole door eigenaar |

## Logboek

- 2026-12-16 12:40 – P7 gelezen. Inventarisatie GitHub en Cloudflare (alleen-lezen). Dependabot (PR's naar staging, geen auto-merge) toegevoegd. Branchopschoning voorbereid met herstelreferentie.

- 2026-12-16 13:05 – Beheerdersdashboard en Applicatie-instellingen gebouwd (PR volgt). Branchverwijdering bleek geblokkeerd door de proxy van deze omgeving; script voor de eigenaar toegevoegd. Bevinding: er bestaat al een *Supervisor-testcentrum* (`testcentrum.*`-rechten, banner op staging) – P7.3 bouwt daarop voort.
- 2026-12-16 13:10 – PR #148 (instellingenbeheer, dashboard) en #149 (onderhoudsplan) samengevoegd; Workers Builds geslaagd (staging-versie 0ad9c937, 12:06 UTC). Productie-Worker ongewijzigd (laatste deployment 15 dec 22:46 UTC), main ongewijzigd.
- **Volgende stap:** P7.11 designsysteem + donkere modus, daarna P7.3 Testcentrum (voortbouwen op bestaand Supervisor-testcentrum), P7.4, P7.1/P7.2.
- 2026-12-16 13:30 – Toestemming eigenaar (13:20). Cloudflare-opschoning uitgevoerd met archief `ploeg-b-opschoning-archief` en hersteltest per database. Alleen-lezen GitHub/Cloudflare-integratie in het dashboard gebouwd (external-status.js); token aanmaken kan deze sessie niet (Cloudflare: geen recht op API-tokens; GitHub: fine-grained token alleen via de website) → instructie in BEHEERDERSDASHBOARD-EN-INSTELLINGEN.md.
- 2026-12-16 14:00 – Designsysteem: tokens, licht/donker/systeem per apparaat, automatisch afgeleide donkere stijl, WCAG-contrastcorrecties (±1.900 → 0–4 afwijkingen per scherm, rest decoratief), menuzoekveld. 528 tests + alle browsersuites geslaagd.
- 2026-12-16 14:10 – Testcentrum uitgebreid: dashboard, 10 echte automatische controles met historie, 22 praktijktesten met vastlegging, PDF-rapport, fictieve generator; menu-item op staging; dashboardkoppeling. Eerste run vond terecht dat `backups.beheren` standaard bij supervisors staat – dat is een bestaande, gedocumenteerde keuze; de controle bewaakt nu alleen rechten die standaard alleen bij de hoofdbeheerder horen.
- 2026-12-16 16:10 – Procesbeheer 2.0 gebouwd (PR volgt). Compatibel met bestaande routes (rechte keten); 538+6 tests en process-QA geslaagd.
- 2026-12-16 18:20 – P7.4, P7.16 (bewerken), P7.22 (alle in-app bronnen) en P7.3 (volledige eisencontrole) op staging.
- 2026-12-16 19:00 – P7.23 afgerond tot op eigenaarsacties (zie tabel) en menustructuur §3. Gevonden en opgelost: (1) kapotte formulierbody op /activate en /device/activate gaf 500; (2) `return` zonder `await` in 13 gedelegeerde routes liet validatiefouten als 500 eindigen; (3) /api/restore maakte een herstelpunt vóór invoercontrole; (4) server-menuvolgorde miste 4 menuonderdelen. Miniflare 5 geprobeerd: nieuw optiemodel, teruggezet, aanroepen gebundeld in één helper (TS-06). 564 Node-tests + D1-test + release-check (Node 24) + admin-browser-QA geslaagd.

## Hervatten

1. `git fetch origin && git log --oneline -5 origin/staging` en open PR's controleren.
2. Dit document en `docs/KNOWN-ISSUES.md` lezen.
3. Het eerstvolgende punt met status *Niet gestart* of *In uitvoering* oppakken; status hier bijwerken in dezelfde PR.
