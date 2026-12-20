# Onderdeel 5, fase 1 – Beoordelingslogboek (Claudex Loop)

Rollen: host en bouwer Claude Code (Opus 5.5); planbeoordelaar Codex (codex-cli 0.178.0); eindinspectie in een verse Codex-sessie (niet volledig koud: dezelfde familie beoordeelde het plan). Plan: docs/loop/O5-PLAN.md. Maximaal 5 rondes. Basis `df1b407`.

## Planronde 1 – REVISE
- Beperking van de beoordelaar: `systemSchema` verwijdert de cache al bij een fout. **Terecht**: mijn defectclaim was onjuist en is ingetrokken.
- O5-01 (medium) De generieke herhaling ging uit van idempotente setups, maar `pbCreateRoleRights` legt eerst een marker vast en zaait daarna pas de standaardrechten. → Aanvaard: herhaling geschrapt; het niet-atomaire zaaien is opgenomen als bestaand, latent defect.
- O5-02 (medium) De koude-starttest kon slagen zonder geldige sessie. → Aanvaard: strikte status en vorm per route.

## Planronde 2 – APPROVED (sha 3c502b5b)

## Bouw
- `pbCreateRoleRights`: marker en standaardrechten in één transactionele batch. De foutinjectietest faalt op de oude code ("zelfde rechtenset als een normale eerste start") en slaagt nu.
- `pbAddColumn`: 8 × ALTER TABLE ADD COLUMN, waarbij alleen "duplicate column name" van een gelijktijdige isolate wordt verdragen. `scripts/schema-manifest.mjs` herkent de nieuwe vorm; het gegenereerde manifest is ongewijzigd. Een smoke-test controleerde de letterlijke SQL-tekst en is aangepast aan de nieuwe vorm, met hetzelfde gedrag.
- Foutcodes `PLATFORM_TRANSIENT` en `CODE_ERROR`. Bestaande categorieën gaan voor.
- Herstartbaarheid van de `pbOnce`-setups nagelopen: rights (hersteld), split-rights, exception-schema, temporary-functions-v1, rights-revision-v1, schema (pbInitDb: DDL, ALTER via pbAddColumn en een seed in één batch met INSERT OR IGNORE), shift-locks, report-revalidation, sync-log-v1 en sync-v1. Alle setups bestaan uit DDL met IF NOT EXISTS en INSERT OR IGNORE, of één batch; geen andere marker-vóór-werk-patronen.
- Proef: npm run check 621/623 op Windows (de 2 bekende Windows-padfouten), D1 2/2.

## Eindinspectie 1 – verse Codex-sessie – REVISE
- O5-R1 (medium) De koude-starttest controleerde na de burst niet of de standaardrechten volledig waren. → Aanvaard: de test eist nu na de burst dat elke rol elk recht precies één keer heeft en dat er één marker is.
- Beperking van de beoordelaar: races tussen isolates bij ALTER worden lokaal niet aangetoond (één instance). Het verdragen van "duplicate column name" is daarom alleen op code-niveau beoordeeld.

## Eindinspectie 2 – verse Codex-sessie – APPROVED
Geen bevindingen. Beperkingen: geen race tussen isolates aangetoond, en de foutinjectie test de terugdraaiing van een D1-transactie niet onafhankelijk (de batch wordt vóór uitvoering geweigerd).
