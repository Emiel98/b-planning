# Beheerdersdashboard en Applicatie-instellingen

Beide staan onder **Beheer & beveiliging**, bovenaan. Standaard zijn ze alleen zichtbaar voor de hoofdbeheerder. Toegang voor anderen loopt via eigen rechten (Rollen & rechten).

## Beheerdersdashboard (`/admin-dashboard`, module `admin-dashboard.js`)

| Onderdeel | Bron | Opmerking |
|---|---|---|
| Applicatiestatus | `pb_system_checks`, `pb_system_errors` via `systemStatus()` | Laatst bekende controles, geen live meting. Onbekend wordt nooit als in orde getoond. |
| Centraal waarschuwingenoverzicht | Systeemcontroles, foutenlogboek (7 dagen), beveiligingsincidenten, niet-verzonden rapportages, ontbrekend herstelpunt, onvolledige procesconfiguratie | Ernst: Informatie, Waarschuwing of Kritiek. Behandelstatus: Nieuw, In behandeling of Opgelost (`pb_admin_alert_state`). Iedere melding heeft een vaste sleutel, zodat een herhaalde fout geen nieuwe melding wordt. "Opgelost" op een technische fout markeert die ook in het foutenlogboek als beoordeeld. |
| Accounts en beveiliging | `user_accounts`, `pb_devices`, `active_sessions`, `pb_device_codes`, `pb_temporary_functions`, `pb_right_exceptions`, `pb_right_history`, `auth_attempts` | Alleen aantallen. Codes, pincodes en tokens worden nooit getoond. |
| Database en opslag | D1-omvang (`meta.size_after`), `pb_backups` | Rijen- en R2-verbruik staan alleen in Cloudflare. Percentages worden niet getoond, omdat de limieten niet bekend zijn. |
| GitHub en Cloudflare | Directe links | Er is geen token opgeslagen. Een alleen-lezen koppeling vraagt een Worker-secret en uw toestemming. |
| Indeling | `pb_ui_preferences` sleutel `admin-dashboard:<gebruiker>` | Per gebruiker: volgorde, tonen en inklappen. De standaardindeling is herstelbaar. Status en waarschuwingen kunnen niet verborgen worden, en kritieke waarschuwingen staan altijd bovenaan. |

Prestaties: één opvraag doet ongeveer 16 kleine telqueries tegelijk (Promise.all). Er zijn geen externe aanvragen en er is geen automatische verversing.

## Applicatie-instellingen (`/app-settings`, module `app-settings.js`)

- **Register:** 35 instellingen in 26 categorieën, met zoeken op naam, omschrijving, categorie en trefwoorden.
- **Gegevens per instelling:**
  - huidige waarde en standaardwaarde;
  - afwijking van de standaard;
  - voorbeeld en gevolgen van wijzigen;
  - afhankelijkheden;
  - benodigde bevoegdheid;
  - laatste wijziging;
  - locatie, met een directe link naar het bestaande scherm.
- **Eén bron per instelling:** het register leest de bestaande opslag. Er komt geen tweede kopie.
  - Diensttijden en leidinggevende capaciteit: `planner_data.settings`.
  - Vergrendeling: `pb_security_settings`.
  - Menu: `pb_ui_preferences`.
  - Proces: `pb_process_v2`.
  - Contextgebonden instellingen (per werkzaamheid, kwalificatie of apparaat) blijven op hun eigen scherm.
- **Geschiedenis per instelling:** in `pb_setting_history` (oud, nieuw, wie, wanneer, reden, bron). Elke wijziging wordt vastgelegd, via het oorspronkelijke scherm (PUT `/api/settings`, beveiligingscentrum) en via het instellingenbeheer. Waarden van vóór de invoering zijn **onbekend** en worden ook zo getoond.
- **Terugzetten naar de standaard- of een eerdere waarde:** geldt voor diensttijden, leidinggevende capaciteit en vergrendelingstijd. Het werkt alleen met een bevestigingsvinkje en gebruikt dezelfde validatie (`validate('settings')`), dezelfde bevoegdheidscontrole (`pbSettingsChangeAllowed`) en een versiecontrole tegen gelijktijdige wijzigingen.
- **Export:** bevat alleen die waarden. Geen accounts, pincodes, codes, tokens of e-mailadressen.
- **Import:** eerst een voorbeeld met validatie en huidige en nieuwe waarden. Toepassen vraagt een reden en een bevestiging. Iedere geïmporteerde wijziging komt in de geschiedenis en is daar terug te zetten.
- **Omgeving:** het register toont of instellingen bij staging of productie horen. Vanuit staging kan niets in productie worden gewijzigd: iedere Worker schrijft alleen naar de eigen D1.

## Rechten (nieuw, standaard alleen hoofdbeheerder)

`beheer.dashboard`, `instellingen.centraal_bekijken`, `instellingen.centraal_herstellen`, `instellingen.geschiedenis`, `instellingen.exporteren`, `instellingen.importeren`.

Een wijziging via het instellingenbeheer vraagt daarnaast het recht van de instelling zelf, bijvoorbeeld `instellingen.bewerken` of `planning.leidinggevende_instellingen`. De vergrendelingstijd mag alleen de hoofdbeheerder wijzigen.

## Tests

- `tests/admin-settings.test.mjs`: 10 tests op toegang, CSRF, indeling, waarschuwingsstatus, geschiedenis, herstel, versieconflict, import en export.
- Browser: `PB_CHROMIUM=… node tests/qa-browser.mjs --admin` op 390 en 1440 px, met screenshots in `/tmp/pb-qa-admin`.
