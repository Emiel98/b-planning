# Plan onderdeel 5, fase 1: incidentele UNEXPECTED-fouten bij gelijktijdige aanvragen

Branch `fix/o5-gelijktijdigheid-foutdiagnose` vanaf `origin/staging` (`df1b407`). PR alleen naar `staging`. Opdracht van de eigenaar, 17-12-2026, onderdeel 5.

## Feiten (gecontroleerd op 17-12, ca. 20:50 UTC)

- Staging-D1 `pb_system_errors`: in de laatste 3 dagen 19× `request/UNEXPECTED`, tussen 16-12 17:17 en 17-12 09:56 UTC, en 8× `D1_FAILED` op 15-12 rond 23:50. Die laatste waren de D1-daglimiet van het gratis abonnement; dat is een apart onderwerp.
- Workers-logboek: elke UNEXPECTED viel 2–20 minuten na een publicatie (versies 11d526a5, f2bdd36f, d24342af, f32561c9, 56e81d20, d82081ce), op wisselende routes: `/api/session-idle`, `/api/mobile-navigation`, `/api/process`, `/api/supervisor-dashboard`, `/api/release-history` en `/login`. Op dat moment waren er actieve sessies van een eerdere testronde. Sinds PR #174 (vanaf bf7408b7, 10:02) is er geen enkele fout meer geweest, maar ook nauwelijks verkeer.
- De logregels van vóór #174 bevatten geen `kind`/`at`. De oorzaak is daaruit niet af te leiden.
- De bestaande categorieën `IO_CONTEXT`, `QUERY_LIMIT`, `TIMEOUT` en `D1_*` bestonden toen al. "UNEXPECTED" betekent dus een fout buiten die categorieën: een JS-fout (TypeError e.d.), of een platformfout zonder `D1_ERROR`-voorvoegsel, zoals "Network connection lost." of "internal error".
- Reproductie:
  - Live: 300 anonieme gelijktijdige aanvragen (concurrency 40) op 10 routes, 0 serverfouten.
  - Lokaal (miniflare): koude isolate met lege database, login plus 30 aanvragen tegelijk, daarna 4 × 120 gelijktijdige aanvragen met sessie op 11 routes: 0 serverfouten.
  - Gelijktijdige aanvragen met sessie op live staging vragen een inlog van de eigenaar en zijn niet uitgevoerd.

## Gevonden defect (gecontroleerd in de code)

- ~~`systemSchema` bewaart een afgewezen promise~~: **ingetrokken** (beoordeling O5, ronde 1). `system-status.js:16` verwijdert de cache-ingang al bij een fout. De melding `technical_error_storage_unavailable` van 17-12 09:10:30 hoorde bij een gelijktijdige `D1_FAILED`.
- **`pbCreateRoleRights` (worker.js:661) is niet atomair** (beoordeling O5-01). Eerst wordt `INSERT OR IGNORE INTO pb_role_meta` vastgelegd, en pas daarna, in een aparte batch en alleen als die marker nieuw was, worden de standaardrechten gezaaid. Faalt die tweede batch, dan probeert `pbOnce` het bij een volgende aanvraag opnieuw. De marker bestaat dan al, de standaardrechten worden overgeslagen, en de rollen missen blijvend hun basisrechten. Dat is een bestaand, latent defect, juist bij kortstondige D1-fouten kort na een publicatie of bij een nieuwe database.

## Aanpak

1. **Rechten atomair zaaien:** eerst `SELECT 1 FROM pb_role_meta WHERE id=1`. Ontbreekt de marker, dan in één `db.batch` (D1-batches zijn transactioneel) alle standaardrechten met `INSERT OR IGNORE` en als laatste `INSERT OR IGNORE INTO pb_role_meta`.
   - Gelijktijdige isolates die beide zaaien schrijven dezelfde `INSERT OR IGNORE`-rijen; dat is onschadelijk.
   - Bestaat de marker al, dan verandert er niets aan bestaande beheerkeuzes, zoals nu.
   - Test met foutinjectie: de batch faalt één keer, waarna marker en rechten allebei ontbreken. De volgende aanroep zaait alles, en de rechtenset is gelijk aan die van een normale eerste start.
2. **Betere foutcategorieën (alleen vaste codes, nooit fouttekst):**
   - `PLATFORM_TRANSIENT` voor berichten zonder D1-voorvoegsel, zoals `Network connection lost`, `internal error`, `connection reset`, `Durable Object reset`, `exceeded timeout`, `object to be reset`, `will never generate a response`.
   - `CODE_ERROR` voor `error.name` `TypeError`, `ReferenceError`, `RangeError` en `SyntaxError`.
   - Beide komen in de `safeCode`-lijst. Bestaande categorieën gaan voor (`D1_*` eerst). UNEXPECTED blijft over voor de echt onbekende fouten.
   - Daarmee is de volgende keer direct in D1 en op de systeemstatus te zien of het een platformstoring of een programmeerfout is.
3. **Geen** algemene herhaling binnen `pbOnce` (vervalt na beoordeling O5-01). `pbOnce` verwijdert een mislukte taak al, zodat de volgende aanvraag het opnieuw probeert. Elke setup moet daarom bij een gedeeltelijke uitvoering herstartbaar zijn. Ik loop alle `pbOnce`-setups daarop na en noem ze in de PR; een niet-herstartbare setup wordt hersteld zoals punt 1.
4. **Regressietest koude start** (`tests/concurrency-cold-start.test.mjs`): de echte staging-entry in miniflare met een lege database, en gelijktijdig login plus anonieme aanvragen.
   - De login moet 303 geven met een sessiecookie, en `/api/access-status` moet daarna 200 geven met de rol van de hoofdbeheerder. Pas dan telt de burst.
   - Daarna 2 rondes van 120 gelijktijdige aanvragen met sessie op de routes van de incidenten. Elke route moet precies zijn verwachte status geven: 200 voor de API-routes, met een JSON-vorm die per route wordt gecontroleerd, en 200 HTML voor schermen. Een 401, 403, een redirect naar `/login` of ≥ 500 laat de test falen.
   - Na afloop zijn de standaardrechten in `pb_role_rights` volledig (aantal = rollen × rechten).
5. **Documentatie:** in KNOWN-ISSUES de stand van de diagnose, de nieuwe codes en wat te doen bij een volgende melding. P7-VOORTGANG bijwerken.

## Niet-doelen

- Geen algemene herhaling van mislukte aanvragen.
- Geen wijziging van het bestaande foutantwoord: status, referentie en Nederlandse melding blijven gelijk.
- Geen opslag van fouttekst of stack in D1.
- Geen belastingproef met sessie op live staging zonder de eigenaar.
- Geen betaald D1-abonnement. De daglimiet van 15-12 is een prestatieonderwerp (onderdeel 8).

## Verificatie

- `node --check` voor alle gewijzigde bestanden; `npm run check` (CI op Linux: alles groen); `python -m unittest discover -s tests -p 'test_d1*.py'`.
- Nieuwe tests:
  - `technicalErrorCode` voor elke nieuwe categorie, plus dat `D1_ERROR: … reset` `D1_UNAVAILABLE` blijft;
  - atomair zaaien van rechten met foutinjectie;
  - de koude-starttest met strikte statussen.
- Na samenvoegen:
  - Workers Builds op de merge-SHA, de actieve versie, `/api/health` 200 en de anonieme weigering;
  - een burst van 300 anonieme gelijktijdige aanvragen direct na de publicatie, zonder fouten;
  - `pb_system_errors` en het Workers-logboek 1 uur na de publicatie bekijken.

## Risico's

- De oorzaak blijft onbewezen. Deze fase herstelt een latent defect bij kortstondige fouten en maakt de volgende melding diagnoseerbaar; dat is geen bewezen reparatie. Ik meld het ook zo.
- Het atomair zaaien verandert het gedrag alleen bij een lege database; bestaande databases hebben de marker al.
