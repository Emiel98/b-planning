# Publicaties van ploeg-b-planning-test

[Testwebsite](https://ploeg-b-planning-test.planningb.workers.dev) · staging · D1 ploeg-b-planning-test · R2 ploeg-b-backups-test en ploeg-b-documents-test.

| PR | Merge | Workers Builds | Actieve versie bij controle | Status |
|---|---|---|---|---|
| #120 | 3c2b1e0 | 691bae26-2a85-4ea8-a457-f7c7ef7e5e14 | 8d5c8c20-0bba-49f5-ac52-1d59d1c6ea3e | Gepubliceerd op staging |
| #121 | 933fcec | 0c18d7de-3f1d-488e-b960-887f5444dff9 | d63ce408-221c-4a1a-86a0-0a4c95fd8d0d | Gepubliceerd op staging |
| #122 | 79c714b | c2742f8b-a5af-43cb-a2a0-d837cda7a56b | 36be9f12-2d15-4ddb-b6f0-59a7072cdb88 | Gepubliceerd op staging |
| #123 | 1285af4 | f221bd52-e8c5-44d9-9438-b5623da456b6 | b66c3a97-8f3c-4006-b971-e0195735c803 | Gepubliceerd op staging |
| #124 | 4ae2b90 | 69a4bce5-cb8b-4b61-99e2-4cfb9ac789fd | 53fc9399-8383-4144-9b04-97e9bfe3cd6d | Gepubliceerd op staging |
| #125 | 4c58f5f | 5f7ef7dc-8cab-46f8-b2b5-a7d3ae5344a8 | 22b14d8e-54b3-4c33-a761-addefbad35c8 | Gepubliceerd op staging |
| #126 | 09f2d1f | 3c656f27-a6fc-43ca-9bbf-78634d436668 | c5e23622-3939-4d41-bef0-1d28a122bf24 | Gepubliceerd op staging |
| #127 | 650bcb4 | 53d9b561-b075-4f2f-82e4-13b6249a3452 | 6d7c8e1b-d1a7-4495-95d8-4b74f77ea19f | Gepubliceerd op staging |
| #128 | c314fb5 | 9ff75ed4-29d2-4fe3-a7e3-add7a09edd0e | ea73bda5-7cdd-4afd-856b-e75c1e6f36d0 | Gepubliceerd op staging |

16 december 2026 UTC. Buildchecks op merge-commits geslaagd, 100% testverkeer en bindings gecontroleerd. Bij #121 health en login 200, bootstrap en access-status zonder sessie 401. D1 bij start quick_check ok, foreign_key_check zonder resultaten. Geen productiewijzigingen.

#122 · 100% testverkeer, testbindings bevestigd. Health en login 200, bootstrap en access-status 401 zonder sessie. De eerste aangemelde bootstrap initialiseert de revisie. Live vergelijking met twee actieve apparaten vereist.

#123 en #124 · Bouwcontroles per SHA en 100% testverkeer bevestigd. Afzonderlijke D1 en beide R2-testbindings gecontroleerd. Health en login 200, bootstrap en access-status zonder sessie 401.

#125 en #126 · Build, merge-SHA, versie op 100%, testbindings, health en login 200, anonieme bootstrap en access-status 401 bevestigd. Geen aangemelde praktijktest op de testsite.

#127 · Cloudflare rapporteert succes op 650bcb43d62654bdbde9ace2063777bb64a7dbf9 met 100% verkeer. Test-D1 en beide testbuckets bevestigd. Health en login 200, anonieme bootstrap en access-status 401.

#128 · Cloudflare bevestigt c314fb5727c8bb918ce6052dcee018bdd3eff844, 100% op de testversie, beide testbuckets en test-D1. Health en login 200. Bootstrap en access-status zonder sessie 401. De publieke associatielijst op de testhost is leeg.

## 16 december 2026 · vervolg

| PR | Merge | Workers Builds | Status |
|---|---|---|---|
| #129 | e9de0fc | geslaagd | Gepubliceerd op staging |
| #131 | 3fd18e6 | geslaagd | Gepubliceerd op staging |
| #132 | 6d94b48 | geslaagd | Gepubliceerd op staging (alleen documentatie) |
| #133 | a4136df | geslaagd | Gepubliceerd op staging |
| #134 | 666f050 | geslaagd | Gepubliceerd op staging |

Gecontroleerd via de GitHub-checks op de merge-SHA: Workers Builds ploeg-b-planning-test, check en test-dependency-audit geslaagd. Health, login en anonieme weigering op de live testsite zijn in deze sessie **niet** gecontroleerd: de uitvoeringsomgeving heeft geen netwerktoegang tot ploeg-b-planning-test.planningb.workers.dev. De anonieme weigering van alle API-routes is wel lokaal getest (tests/route-access-matrix.test.mjs). Main en productie zijn niet gewijzigd.

Lokale browserproeven op a4136df (Chromium 158, fictieve gegevens, 390 en 1440 px): 82 schermen zonder JavaScript-fouten of horizontale overloop en synchronisatie geslaagd; productieplanning, afdrukrechten en bedrijfsherstel geslaagd; planningproef inclusief prognosehistorie geslaagd.
