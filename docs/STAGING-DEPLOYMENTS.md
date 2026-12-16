# Publicaties van ploeg-b-planning-test

[Testwebsite](https://ploeg-b-planning-test.planningb.workers.dev) · staging · D1 ploeg-b-planning-test · R2 ploeg-b-backups-test en ploeg-b-documents-test.

| PR | Merge | Workers Builds | Actieve versie bij controle | Status |
|---|---|---|---|---|
| #120 | 3c2b1e0 | 691bae26-2a85-4ea8-a457-f7c7ef7e5e14 | 8d5c8c20-0bba-49f5-ac52-1d59d1c6ea3e | Gepubliceerd op staging |
| #121 | 933fcec | 0c18d7de-3f1d-488e-b960-887f5444dff9 | d63ce408-221c-4a1a-86a0-0a4c95fd8d0d | Gepubliceerd op staging |
| #122 | 79c714b | c2742f8b-a5af-43cb-a2a0-d837cda7a56b | 36be9f12-2d15-4ddb-b6f0-59a7072cdb88 | Gepubliceerd op staging |
| #123 | 1285af4 | f221bd52-e8c5-44d9-9438-b5623da456b6 | b66c3a97-8f3c-4006-b971-e0195735c803 | Gepubliceerd op staging |
| #124 | 4ae2b90 | 69a4bce5-cb8b-4b61-99e2-4cfb9ac789fd | 53fc9399-8383-4144-9b04-97e9bfe3cd6d | Gepubliceerd op staging |

16 december 2026 UTC. Buildchecks op merge-commits geslaagd, 100% testverkeer en bindings gecontroleerd. Bij #121 health en login 200, bootstrap en access-status zonder sessie 401. D1 bij start quick_check ok, foreign_key_check zonder resultaten. Geen productiewijzigingen.

#122 · 100% testverkeer, testbindings bevestigd. Health en login 200, bootstrap en access-status 401 zonder sessie. De eerste aangemelde bootstrap initialiseert de revisie. Live vergelijking met twee actieve apparaten vereist.

#123 en #124 · Bouwcontroles per SHA en 100% testverkeer bevestigd. Afzonderlijke D1 en beide R2-testbindings gecontroleerd. Health en login 200, bootstrap en access-status zonder sessie 401.
