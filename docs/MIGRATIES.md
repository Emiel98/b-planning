# Databasemigraties

Ploeg B gebruikt twee lagen: het idempotente schema dat al bestond, en daarbovenop genummerde migraties met controle.

## 1. Idempotent schema (bestaand)

Iedere module maakt zijn tabellen bij gebruik aan met `CREATE TABLE/INDEX/TRIGGER IF NOT EXISTS`. Nieuwe kolommen komen erbij via een `ALTER TABLE … ADD COLUMN` met bestaanscontrole (`PRAGMA table_info`). Eenmalige stappen lopen via `pbOnce`. Dit blijft zo voor alles wat alleen iets *toevoegt*.

Het verwachte schema wordt automatisch uit de broncode afgeleid door `node scripts/schema-manifest.mjs`. Dat script maakt `schema-manifest.generated.js` en [DATABASE.md](DATABASE.md). `tests/migrations.test.mjs` faalt als die niet actueel zijn of als een nieuwe tabel geen omschrijving heeft in `TABLE_INFO`.

## 2. Genummerde migraties (`migrations.js`)

Gebruik een genummerde migratie voor alles wat meer is dan "aanmaken als het ontbreekt": gegevens omzetten, kolommen hernoemen of waarden opschonen.

| Eigenschap | Uitwerking |
|---|---|
| Unieke nummers | `id` van vier cijfers, oplopend. `validateRegistry()` controleert uniek, oplopend en geldig. Dit gebeurt in de test en in `release-check.mjs`. |
| Uitgevoerde migraties | tabel `pb_migrations` (id, naam, controlesom, tijd, uitvoerder). Zichtbaar in Systeemstatus → Databaseschema en migraties. |
| Openstaande migraties | `migrationStatus()`; zichtbaar in Systeemstatus en als waarschuwing in het dashboard. |
| Volgorde en ontbrekend | een al uitgevoerde migratie die in de code ontbreekt (een oudere app-versie op een nieuwere database) blokkeert. Een overgeslagen nummer blokkeert ook. |
| Dubbel/gewijzigd | een controlesom over id en statements. Een migratie die na uitvoering is gewijzigd, blokkeert. |
| Verwacht vs. werkelijk schema | `schemaStatus()`: ontbrekende kolommen gelden als afwijking (kritiek in het dashboard). Tabellen die pas bij het eerste gebruik ontstaan, gelden niet als fout. |
| Gedeeltelijke uitvoering | iedere migratie draait als één D1-batch: alles of niets, inclusief de registratie in `pb_migrations`. |
| Herhaalbaarheid | statements met `IF NOT EXISTS` waar mogelijk. Opnieuw uitvoeren slaat uitgevoerde migraties over. |
| Herstelpunt vooraf | `backupFirst: true` maakt eerst een herstelpunt *Vóór migratie*. Zonder herstelpunt weigert de migratie. Een niet-omkeerbare migratie moet `backupFirst` hebben. |
| Omkeerbaarheid | per migratie `reversible` en `down`-statements. Niet omkeerbaar betekent herstel via het herstelpunt. |

### Wanneer worden migraties uitgevoerd?

- **Staging:** automatisch bij de nachtelijke taak (02:00 UTC), of handmatig door de hoofdbeheerder in Systeemstatus.
- **Productie:** nooit automatisch. Alleen de hoofdbeheerder kan in Systeemstatus kiezen voor **Openstaande migraties uitvoeren**. Voor de productie-integratie is toestemming van de eigenaar nodig.

### Een nieuwe migratie toevoegen

1. Voeg onderaan `MIGRATIONS` een object toe met het volgende nummer. Geef `name`, `up`, `down`, `reversible` en `backupFirst` op, en een `note` waarin staat waarom de migratie nodig is.
2. Wijzig of verwijder nooit een bestaande migratie. Een correctie wordt een nieuwe migratie.
3. Voeg het nummer toe aan de release in `release.js` (`migrations`).
4. Voer `node scripts/schema-manifest.mjs` uit als de migratie tabellen of kolommen toevoegt.
5. Test met `node --test tests/migrations.test.mjs`. Voeg een test toe met fictieve historische gegevens als de migratie gegevens omzet.

### Bij een mislukte migratie

De melding in Systeemstatus noemt het nummer en de oorzaak. De database is ongewijzigd, want de batch is teruggedraaid. Herstel de oorzaak in een nieuwe applicatieversie en voer opnieuw uit. Is er een herstelpunt *Vóór migratie* gemaakt en twijfelt u aan de gegevens? Volg dan [BEDRIJFSHERSTEL.md](BEDRIJFSHERSTEL.md).

## 3. Geteste situaties (`tests/migrations.test.mjs`)

| # | Situatie | Test |
|---|---|---|
| 1 | Nieuwe, lege database | *lege database: alle migraties draaien…* |
| 2 | Bestaande database met oudere structuur | *oudere database met gegevens…* |
| 3 | Representatieve database met fictieve gegevens | *volledig opgestarte applicatie…*: volledige app met fictieve medewerkers, via de knop van de hoofdbeheerder |
| 4 | Herhaalde uitvoering | tweede `runMigrations` voert niets uit |
| 5 | Gesimuleerde mislukking | *mislukte migratie wordt volledig teruggedraaid…* |
| 6 | Herstel na mislukking | dezelfde test: na correctie draaien beide migraties |
| + | Gewijzigd, ontbrekend of overgeslagen | blokkeert |
| + | `backupFirst` | herstelpunt eerst; weigert zonder |
| + | Schemacontrole | ontbrekende kolom/index tegenover nog niet aangemaakte tabel |

## 4. Huidige migraties

| Nummer | Naam | Omkeerbaar | Herstelpunt vooraf |
|---|---|---|---|
| 0001 | Basisschema (historisch, idempotent) | ja (geen statements) | nee |
| 0002 | Index voor recente instellingsgeschiedenis | ja | nee |
