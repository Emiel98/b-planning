# Ploeg B Planning — permanente uitvoeringsregistratie

Bijgewerkt: 10 december 2026. **Opdracht niet afgerond.** Geen eindrapport of volledige productieverklaring.

## Actieve uitvoering

- Branch: `fix/document-backup-verification`, PR [#49](https://github.com/emiellotharverhagen-cpu/b-planning/pull/49).
- Basis: `bc99f0f59802563e6f50c806f8ed9414ba76265b`; eerdere commits `8f15b5e`, `9509e76`, `bc99f0f` gecontroleerd.
- Dit wijzigingspakket: `Complete database archives and verified isolated document recovery` (exacte SHA beschikbaar in de geschiedenis van dit bestand).
- Automatische uitvoeringstaken tijdelijk gepauzeerd tijdens deze handmatige uitvoering om concurrerende wijzigingen te voorkomen. Technische bewaking actief. Hervat uitvoeringstaken bij overdracht zolang de opdracht open is.
- PR #7 gemerged (`5fcbebd`), #12 gemerged (`9ecc399`), #40 gemerged (`ca5ff88`). #49 was de enige open PR bij aanvang.

## Back-ups en herstel — eerste prioriteit

Uitgevoerd in PR #49:

- Formaat 3: consistente D1-batch voor alle bestaande applicatietabellen, inclusief documentmetadata, rechten, accounts, voorkeuren en nieuwe tabellen. Tabelschema en kolommen vastgelegd.
- Expliciete uitsluitingen: recursieve back-upcatalogus `pb_backups`/`pb_backup_values`; SQLite/Cloudflare-infrastructuur en `d1_migrations` vallen buiten applicatieherstel.
- Snapshotgebonden documentkopieën met SHA-256, HTTP-metadata en R2-custom-metadata; controle van iedere metadatareferentie en bestandsgrootte.
- Manifest bindt database én documentindex aan dezelfde digest. Oudere back-ups worden als gedeeltelijk herkenbaar gehouden; nooit gepresenteerd als volledige dekking.
- Systeemstatus en handmatige verificatie controleren R2-bestandsinhoud opnieuw.
- Volledig herstel naar expliciet geïsoleerde, vooraf geïnitialiseerde database. R2-bestanden eerst onder nieuwe sleutels; één D1-transactie wisselt alle verwijzingen. Bij fout blijven bestaande bestanden en database behouden; alleen tijdelijke herstelbestanden worden verwijderd.
- Lokale snapshots worden alleen opgeschoond na een nieuw geverifieerd extern exemplaar. Extern: 90 dagen en minimaal 14 geverifieerde recente snapshots; ongeldige en oude gedeeltelijke back-ups blijven behouden.
- Gevoelige volledige databasearchieven worden niet toegevoegd aan de bestaande planning-JSON-download voor supervisors.

Bewijs:

- Ongewijzigde basis: `npm run check`: **306/306 geslaagd**.
- Gewijzigde suite: **315/315 geslaagd**; afzonderlijke nieuwe bewaartermijntest **1/1 geslaagd**. CI moet de gecombineerde commit nog bevestigen.
- D1-rechtenmigratie: **2/2 Python-tests geslaagd**.
- `npm audit --omit=dev --audit-level=low` en testafhankelijkheden: **0 kwetsbaarheden**.
- Volledig lokaal applicatieherstel: **10/10 tests geslaagd** (inbegrepen in suite). Succes, ontbrekend/beschadigd bestand, fout digest, R2-schrijffout, afgedwongen SQL-rollback, documentmetadata, BLOB, FK/quick_check.
- Echte Cloudflare D1/R2-herstelproef: **15/15 controles geslaagd**, zes fictieve tabellen en één PDF. Zie [bewijs](evidence/2026-12-10-r2-restore-drill.json) en reproduceerbare [harness](../scripts/qa/backup-drill.mjs).
- Tijdelijke test-Worker deployment: `0770a284f2ab4030be08d31d1a09e142`. Publiek endpoint na de proef uitgeschakeld.
- Bron-D1 `5c8287bd-65d9-476b-b1e0-1ae4efc1510a`; doel-D1 `bfdad22b-7622-4080-ae3f-5765d265ba16`. Buckets `ploeg-b-drill-20261210-{documents,restored,backups}`. Bevatten uitsluitend fictieve gegevens.
- Live bindings gecontroleerd: productie DB `e1eca765-a74e-4e3e-927e-587880cae2a7`, staging DB `e7c1ea96-dd27-496d-998b-49c35bb603b4`; back-up- en documentbuckets gescheiden.

Nog open:

- CI en staging-publicatie van deze commit; functionele stagingcontrole.
- Productieherstelpunt, onafhankelijke verificatie van de productie-R2-kopie, integratie met behoud van productieconfiguratie, deployment en live eindcontrole.
- Beheerdersinterface voor volledig applicatieherstel: bestaande `/api/restore` blijft planningherstel; nieuwe volledige herstelroutine is opzettelijk alleen voor geïsoleerde omgevingen toegankelijk. Productieherstel vereist onderhouds-/concurrencybeveiliging en afzonderlijke autorisatietests.
- Opschoning van ongepubliceerde documentkopieën na afgebroken back-up en oude herstelbestanden; geen automatische verwijdering zonder bewezen referentieveiligheid.
- Schaaltest bij grote archieven: huidige implementatie gebruikt één D1-batch en per bestand een geheugenbuffer. Geen onbewezen claim over onbeperkte omvang of Worker CPU.

## Overige onderdelen

| Onderdeel | Status en uitgevoerd bewijs | Commit / PR / deployment | Resterend / eerstvolgende concrete actie |
|---|---|---|---|
| GitHub/integratie | #7/#12/#40 gemerged; #49 hervat; geen force push | Bovenstaande SHA's, #49 | CI afronden, staging eerst, main pas na herstelpunt |
| Rollen/rechten | Bestaande positieve/negatieve suites en 2 migratietests geslaagd | Basis bc99f0f + #49 | Iedere route/handeling inventariseren; uitzonderingen, intrekking en API live bevestigen |
| Mobiele navigatie | Bestaande unit-/integratiesuites geslaagd; D1-data nu volledig geback-upt | #49 | Rechtenverlies persistent opschonen; echte browser/APK-apparaatsynchronisatie controleren |
| Intelligente planning | Bestaande planningssuite geslaagd | Basis bc99f0f | Praktijkgevallen gedeeltelijke beschikbaarheid, begeleiding en herverdeling nalopen |
| Prognose | Bestaande serverpariteitstest geslaagd; snapshot-tabel valt onder dynamische back-updekking | #49 | 7/14/30 dagen live en CPU/prestaties meten |
| Dienstregistratie/controle | Bestaande sluit-/heropen-/concept-/concurrentietests geslaagd | Basis bc99f0f | Desktop/mobiele praktijkcontrole en herinneringen |
| Extern overwerk | Bestaande functionele tests geslaagd; volledige tabel en compatibele export opgenomen | #49 | Rechten per bewerken/verwijderen en alle rapportagevarianten controleren |
| Rapportages/documenten | Bestaande renderer-/documenttests geslaagd; herstel metadata en bestanden bewezen | #49 | Alle PDF-varianten visueel, printrechten, mailontvangst |
| Meldingen/APK | Bestaande push-/apparaat-/negatieve tests geslaagd | Basis bc99f0f | Fysieke ontvangst niet getest; browser/Android-ontvangstbewijs nodig |
| Betrouwbaarheid | Dependency-audits schoon; backup-integriteit en echte D1/R2-proef geslaagd | #49 | Live systeemstatus, sessies/PIN/biometrie en performance verder controleren |
| UI desktop/mobiel | Bestaande HTML-/layouttests geslaagd | Basis bc99f0f | Echte visuele browsercontrole alle pagina's nog niet uitgevoerd |
| Publicatie | Niet uitgevoerd voor nieuwe wijzigingen | Geen staging/main-deployment van #49 | Verplichte publicatievolgorde volgen |
| Eindrapport/automatisering | Niet afgerond | Geen PDF | Pas na volledige aantoonbare afronding PDF en uitvoeringstaak definitief uitschakelen |

Een geautomatiseerde test, provideracceptatie of codecontrole is geen bewijs van fysieke pushontvangst of volledig functionerende productie. Hervat bij de hierboven genoemde concrete acties; herhaal controles alleen na relevante wijzigingen of nieuwe fouten.

## Vervolg: mobiele navigatie

- Back-upimplementatie vastgelegd in commit `29c81d0d28f9744029c8897bf842614c04cbbf5d` (PR #49); CI-run `48601341202` gestart, nog in wachtrij op moment van deze aanvulling.
- Concrete fout gerepareerd: de algemene API-schrijfblokkade voor operators stond vóór de mobiele-navigatieroute. Daardoor werd opslaan ondanks het juiste aanpasrecht geweigerd. Uitsluitend de eigen mobiele-navigatie-PUT passeert nu die algemene blokkade; de eigen route blijft bekijken/aanpassen/CSRF/rechten controleren.
- Snelkoppelingen waarvoor rechten vervallen worden voortaan in D1 verwijderd. Opnieuw toekennen van rechten brengt verwijderde snelkoppelingen niet terug. Vergelijk-en-wijzig voorkomt overschrijven van gelijktijdige voorkeurswijzigingen.
- Nieuwe echte Worker-API-tests: vier rollen, anoniem, max. vier, dubbele/verboden routes, CSRF, accountisolatie, reset, persoonlijke intrekking, verlopen tijdelijke uitzondering, onafhankelijk bekijken/aanpassen en gelijktijdige wijziging. Gerichte suite **19/19 geslaagd**.
- Afzonderlijke branch `fix/mobile-navigation-rights-persistence`, gebaseerd op `29c81d0`; PR volgt. Nog geen deployment of fysieke APK/browser-synchronisatietest geclaimd.
