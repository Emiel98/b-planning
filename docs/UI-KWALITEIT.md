# Visuele kwaliteitscontrole (P7.11 R)

De meting is gedaan met `scripts/qa/ui-audit.py` en gestart via `node scripts/handboeken/capture.mjs --runner=scripts/qa/ui-audit.py <label>`. Gebruikt zijn de lokale stagingapp en fictieve gegevens.

**Omvang van de controle**

- Alle menuschermen (97 combinaties van rol en scherm) voor de hoofdbeheerder, supervisor, 2e man en operator.
- 7 breedtes: 360, 390, 430, 768, 1024, 1440 en 1920 px.
- Licht op alle breedtes; donker op 390 en 1440 px.

**Wat per toestand wordt gecontroleerd**

- Horizontaal scrollen van de pagina, met het element dat uitsteekt.
- Aanraakgebieden kleiner dan 24×24 px op mobiel (WCAG 2.2, 2.5.8).
- WCAG 2.2 A/AA-regels met axe-core (390 en 1440 px).
- JavaScript-fouten.
- Schermen die niet openen.

Een gerichte controle kan met `--views=…`, `--roles=…` en `--widths=…`.

## Resultaten per ronde

| Meting | Vóór (16-12, 390/1440) | na3 (16-12, 7 breedtes) | **na4 (17-12, 7 breedtes)** | Na de laatste herstelronde (gericht) |
|---|---:|---:|---:|---:|
| Gecontroleerde schermtoestanden | 388 | 873 | 873 | |
| Pagina scrollt horizontaal | 0 | 8 | **0** | |
| Schermen met te kleine aanraakgebieden | 76 | 18 | 2 | **0** (dashboardindeling 390 px) |
| Geschonden WCAG-regels (axe) | 6 | 1 | 1 | **0** (rapportage, contrast afdrukvoorbeeld) |
| WCAG-schendingen (elementen) | 5.375 | 12 | 12 | **0** |
| JavaScript-fouten | 0 | 0 | 0 | 0 |
| Schermen die niet openen | 0 | 0 | 0 | 0 |

De ronde "Vóór" mat 2 breedtes. Daarom vond pas na3 de overloop op 768 px (rooster, intelligente planning, topbalk).

## Belangrijkste gevonden fouten

- **Donkere modus brak halverwege.** JavaScript-concatenatie in de verzamelde CSS maakte één selector ongeldig. De browser negeerde daarna alle volgende regels, en kaarten bleven wit in donkere modus. Opgelost; `theme.test.mjs` bewaakt dit nu.
- **Witte kaarten in donker** door `var(--card,#fff)`; de Testcentrum-CSS ontbrak in het thema.
- **Overloop op 768 px:** maandkalenders met vaste kolommen, een knoppenrij in de paginakop en de topbalk.
- Velden zonder label of naam, scrollbare tabellen die niet met het toetsenbord bereikbaar waren, te kleine links, knoppen en keuzevakjes, en contrast van hulpteksten.
- Na de herstelronde was er één regressie: de paginakop werd te hoog op mobiel door `flex-basis` in kolomrichting. Die is direct opgelost.

## Voor- en nafoto's

Zie `docs/evidence/p7-11/`. Per scherm staan voor en na naast elkaar, op 1440 px licht en 390 px donker:

- supervisor-dashboard
- Mijn dienst
- intelligente planning
- personeelsprognose
- procesbeheer
- vakantieplanner
- systeemstatus
- medewerkersaccounts
- testcentrum
- rapportages

## Daarnaast getest

- Browsersuites `--process`, `--planning`, `--admin`, `--theme` (contrast: donker 0 afwijkingen), `--print-access`, `--reports-pdf` en `--forecast-pdf`. De PDF-suites printen staand en liggend zonder fouten.
- Foutmeldingen bij netwerk, rechten, conflicten en de server: `tests/api-feedback.test.mjs`.
