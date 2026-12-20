# Release notes

> Automatisch gegenereerd uit `release.js` door `node scripts/release-notes.mjs`. Historische versies blijven staan. Zie [VERSIEBEHEER.md](VERSIEBEHEER.md) voor het versieschema en het releasebewijs.

## 49.8.0 · 2026-12-16 · staging · functie

**Voor medewerkers**

- Professionele handboeken per rol (hoofdbeheerder, supervisor, 2e man, operator, intelligente personeelsplanning, procesbeheer, technisch beheer) met schermafdrukken, als PDF en online te lezen en te doorzoeken in het Documentencentrum.
- Versiegeschiedenis toont nu de actuele versies met wat er voor medewerkers is veranderd.

**Technisch**

- handbooks.js: controle en publicatie door de hoofdbeheerder, rechten per rol (ook voor directe links en de document-API), zoeken, hoofdstuknavigatie, controle van gepubliceerde bestanden.
- Handboekpakket als beschermde statische asset (HANDBOOKS, run_worker_first); bouw met scripts/handboeken (Chromium-PDF met bladwijzers, controles op menu, schermafdrukken, verwijzingen).
- Categorie Handboeken in het Documentencentrum; uploaden, archiveren en verwijderen daar geblokkeerd.
- Versiegeschiedenis gekoppeld aan release.js.

**Databasemigraties:** geen

**Bekende beperkingen**

- Handboeken worden pas zichtbaar na publicatie door de hoofdbeheerder in Handboeken beheren.
- Schermafdrukken komen uit de testomgeving met fictieve gegevens.

## 49.7.0 · 2026-12-16 · staging · onderhoud

**Voor medewerkers**

- Geen zichtbare wijzigingen voor operators en supervisors.

**Technisch**

- Genummerde databasemigraties met controlesom, schemacontrole en migratieknop voor de hoofdbeheerder (Systeemstatus).
- Automatisch gegenereerde database- en API-documentatie (docs/DATABASE.md, docs/API.md).
- Onderhoudssectie in het beheerdersdashboard: migraties, herstelproef, updates, beveiligingsmeldingen, technische schuld.
- Interval voor herinnering herstelproef instelbaar in Applicatie-instellingen → Onderhoud.
- Release-check uitgebreid met geheimenscan en migratieregistratie; releasebewijs in het Workers Builds-log.
- Bugfixes: kapotte formulierinvoer en gedelegeerde routes gaven een serverfout (500) in plaats van een validatiefout.

**Databasemigraties:** `0001`, `0002`

**Bekende beperkingen**

- Live GitHub-/Cloudflare-gegevens vragen alleen-lezen tokens van de eigenaar.
- Back-ups staan in hetzelfde Cloudflare-account (zie HERSTELPROCEDURES.md).

## 49.6.0 · 2026-12-16 · staging · functie

**Voor medewerkers**

- Testcentrum, procesbeheer 2.0, instellingenbeheer, beheerdersdashboard en donkere modus op staging (zie P7-VOORTGANG.md).

**Technisch**

- P7.3, P7.4, P7.11, P7.16 en P7.22 (PR #147 t/m #157).

**Databasemigraties:** geen

**Bekende beperkingen**

- Niet op productie; productie-integratie vraagt toestemming van de eigenaar.
