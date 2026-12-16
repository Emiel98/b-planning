# Handboeken (bron)

De zeven gebruikershandboeken van Ploeg B Planning. Dit is de enige bron; PDF, online versie en controles worden hieruit gegenereerd. Zie ook docs/ONTWIKKELAARSHANDLEIDING.md §8.

| Bestand | Handboek | Doelgroep |
|---|---|---|
| hoofdbeheerder.md | Handboek voor de hoofdbeheerder | alleen hoofdbeheerder |
| supervisor.md | Handboek voor supervisors | supervisor |
| tweede-man.md | Handboek voor de 2e man | 2e man, supervisor |
| operator.md | Handboek voor operators | operator, 2e man, supervisor |
| intelligente-planning.md | Intelligente personeelsplanning | supervisor, 2e man |
| procesbeheer.md | Procesbeheer en productieplanning | supervisor, 2e man |
| technisch-beheer.md | Technisch beheer, beveiliging en bedrijfsherstel | alleen hoofdbeheerder (vertrouwelijk) |

## Schrijfwijze

- Front matter: `title`, `subtitle`, `version`, `published`, `updated`, `audience` (supervisor, second, operator; leeg = alleen hoofdbeheerder), `confidential: true` (nooit voor andere rollen), `order`.
- `## Hoofdstuk` start een hoofdstuk (nieuwe pagina in de PDF), `### Paragraaf`.
- Genummerde lijsten `1.`, opsommingen `- `, tabellen `| … |`, **vet**, *cursief*, `code`, links `[tekst](#hoofdstuk-id)` of `https://…`.
- Opmerking: `> **Let op:** …` (oranje), `> **Tip:** …` (groen).
- Menupad: `[[Beheer & beveiliging > Systeemstatus]]`. Ieder deel wordt gecontroleerd tegen het echte menu; een hernoemd of verdwenen menuonderdeel laat de test falen.
- Schermafdruk: `![[shot-id|Bijschrift met (1) nummers]]`. De opname staat in `shots.json`; computer en telefoon worden naast elkaar getoond als beide bestaan.
- Menublokken per rol tussen `<!-- menu:rol -->` en `<!-- /menu:rol -->` worden gegenereerd door `node scripts/role-menus.mjs`.

## Bijwerken

1. Tekst wijzigen in het `.md`-bestand. Verhoog `version` en `updated` bij een inhoudelijke wijziging.
2. Schermen gewijzigd? `PB_CHROMIUM=/pad/naar/chrome node scripts/handboeken/capture.mjs [shot-id …]` (lokaal, fictieve gegevens, geen netwerk).
3. `PB_CHROMIUM=… node scripts/handboeken/build.mjs` maakt `dist/` (PDF, JSON, manifest met controlesommen).
4. `npm run check` (tests/handbooks.test.mjs) controleert bronnen, menupaden, schermafdrukken en of `dist/` actueel is.
5. PR naar staging. Na publicatie naar de testomgeving staat de nieuwe versie klaar in **Documentencentrum → Handboeken beheren**; de hoofdbeheerder controleert en publiceert.

`dist/` wordt met de Worker meegeleverd als beschermde statische asset (binding `HANDBOOKS`, `run_worker_first`): de bestanden zijn nooit rechtstreeks bereikbaar, alleen via de rechtencontrole in `handbooks.js`.
