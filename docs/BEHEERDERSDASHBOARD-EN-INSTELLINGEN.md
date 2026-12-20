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

### Aanvulling (16 dec, middag)
- **Applicatiestatus:** onderscheid tussen actueel ("applicatie bereikbaar", nu gemeten) en laatst bekend (systeemcontroles). Daarnaast: laatste systeemcontrole met actualiteit, status van de achtergrondtaken (cron), laatste deployment en laatste build (Workers Builds-check op de staging- of maincommit, via GitHub).
- **Accounts:** actieve medewerkers, accounts met vijf of meer mislukte pogingen, accounts van niet-actieve medewerkers.
- **Opslag:** status van D1, integriteit, R2 en back-ups (uit de systeemcontroles, met "verouderd" als de meting te oud is), laatste geslaagde herstelproef (`pb_restore_runs`), R2-opslag per omgeving en een **grafiek van de gelezen D1-rijen per dag** (7 dagen, staging en productie). De laatste twee alleen met de Cloudflare-koppeling.
- **Operationeel:** niet-afgesloten diensten (14 dagen), open checklisttaken, rapportageproblemen (`pb_report_alerts`) en niet-afgeleverde pushmeldingen. Deze vier staan ook als melding met een vaste sleutel (`ops:`) in het waarschuwingenoverzicht.
- **Snelle acties:** handmatig herstelpunt maken en systeemcontrole uitvoeren, elk met een bevestigingsvinkje en de bestaande rechtencontrole. Herstellen, wissen en publiceren kan niet vanuit het dashboard.
- **Mobiel:** tegels staan in twee kolommen.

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
- **Rechtstreeks wijzigen:** diensttijden (ochtend, middag, nacht), leidinggevende capaciteit (gewenste en minimale uren, automatische vervanging) en de vergrendelingstijd kunnen in het instellingenbeheer zelf worden gewijzigd. Er is één bron: dezelfde opslag, dezelfde validatie, dezelfde bevoegdheidscontrole en dezelfde versiecontrole als het oorspronkelijke scherm. Beide schermen tonen daardoor altijd dezelfde waarde. Bij instellingen met grote gevolgen zijn een reden en een bevestiging verplicht. Een ongeldige waarde wordt niet opgeslagen; de foutmelding legt uit hoe het goed moet. Andere instellingen zijn contextgebonden (per werkzaamheid, kwalificatie, apparaat of persoon), in code vastgelegd of omgevingsgebonden. Daarvoor toont het register de actuele waarde en een directe link.
- **Terugzetten naar de standaard- of een eerdere waarde:** geldt voor diensttijden, leidinggevende capaciteit en vergrendelingstijd. Het werkt alleen met een bevestigingsvinkje en gebruikt dezelfde validatie (`validate('settings')`), dezelfde bevoegdheidscontrole (`pbSettingsChangeAllowed`) en een versiecontrole tegen gelijktijdige wijzigingen.
- **Export:** bevat alleen die waarden. Geen accounts, pincodes, codes, tokens of e-mailadressen.
- **Import:** eerst een voorbeeld met validatie en huidige en nieuwe waarden. Toepassen vraagt een reden en een bevestiging. Iedere geïmporteerde wijziging komt in de geschiedenis en is daar terug te zetten.
- **Omgeving:** het register toont of instellingen bij staging of productie horen. Vanuit staging kan niets in productie worden gewijzigd: iedere Worker schrijft alleen naar de eigen D1.

## Rechten (nieuw, standaard alleen hoofdbeheerder)

`beheer.dashboard`, `instellingen.centraal_bekijken`, `instellingen.centraal_wijzigen`, `instellingen.centraal_herstellen` (standaardwaarde), `instellingen.eerdere_herstellen` (eerdere waarde), `instellingen.geschiedenis`, `instellingen.exporteren`, `instellingen.importeren`.

Een wijziging via het instellingenbeheer vraagt daarnaast het recht van de instelling zelf, bijvoorbeeld `instellingen.bewerken` of `planning.leidinggevende_instellingen`. De vergrendelingstijd mag alleen de hoofdbeheerder wijzigen.

## Tests

- `tests/admin-settings.test.mjs`: 10 tests op toegang, CSRF, indeling, waarschuwingsstatus, geschiedenis, herstel, versieconflict, import en export.
- Browser: `PB_CHROMIUM=… node tests/qa-browser.mjs --admin` op 390 en 1440 px, met screenshots in `/tmp/pb-qa-admin`.

## Alleen-lezen koppeling GitHub en Cloudflare instellen

De tokens staan uitsluitend als **Worker-secret** op `ploeg-b-planning-test`; nooit in code, browser of API-antwoorden. Gebruik aparte tokens met alleen leesrechten.

1. **GitHub**: github.com → Settings → Developer settings → *Fine-grained tokens* → Generate.
   Repository access: *Only select repositories* → `b-planning`. Permissions (Repository): Metadata **Read**, Contents **Read**, Actions **Read**, Checks **Read**, Pull requests **Read**, Dependabot alerts **Read** (optioneel). Niets met Write.
2. **Cloudflare**: dash.cloudflare.com → My Profile → API Tokens → Create Custom Token.
   Permissions: Account · *Workers Scripts* **Read**, Account · *D1* **Read**, Account · *Account Analytics* **Read**. Account Resources: alleen uw account. Geen Edit-rechten.
3. Cloudflare → Workers & Pages → `ploeg-b-planning-test` → Settings → Variables and Secrets → Add → type **Secret**:
   `GITHUB_STATUS_TOKEN` en `CF_STATUS_TOKEN`. (`CF_ACCOUNT_ID` staat al als gewone variabele in `wrangler.jsonc`.)
4. Beheerdersdashboard → GitHub en Cloudflare → *Nu vernieuwen*.

De app haalt alleen op wanneer iemand het dashboard opent. Een geslaagde ronde blijft 10 minuten bewaard, een volledig mislukte ronde 1 minuut. Per ronde: GitHub 9 aanvragen (Dependabot-meldingen maximaal 5 pagina's van 100) en Cloudflare 5 aanvragen.

Op staging geeft `staging-worker.js` (`isolatedEnv`) precies deze drie waarden door aan de app: `GITHUB_STATUS_TOKEN`, `CF_STATUS_TOKEN` en `CF_ACCOUNT_ID`. Tot 17-12-2026 ontbraken ze in die lijst, waardoor het dashboard ondanks ingestelde secrets "niet gekoppeld" toonde (P7.22). Alle overige isolatie (mail, push, productieopslag) blijft gelijk.

### Wat het dashboard toont

| Status | Betekenis |
|---|---|
| **Gekoppeld – alle gegevens gelezen** | Elk onderdeel is gelezen en elke telling is volledig. |
| **Gedeeltelijk gelezen** | Eén of meer onderdelen zijn niet gelezen. De lijst noemt het onderdeel en de reden. Ook een telling die niet volledig gelezen kon worden, valt hieronder (bijvoorbeeld meer dan 500 Dependabot-meldingen of 100+ open PR's, getoond als "≥"). |
| **Koppeling mislukt: …** | Geen enkel onderdeel is gelezen. |
| **niet gekoppeld** | Het secret ontbreekt op deze Worker. |

Vaste redenen (nooit de tekst van GitHub of Cloudflare zelf): *Token ongeldig of verlopen* (401), *Geen leesrecht* (403), *Niet gevonden of geen toegang* (404; een fine-grained GitHub-token zonder recht geeft vaak 404), *Aanvraaglimiet bereikt* (429), *Niet bereikbaar of tijdslimiet*, *Niet gelezen*.

Onbekend is nooit "in orde". Een niet-gelezen buildstatus of beveiligingsmelding maakt het onderhoudsoverzicht "Onbekend", niet "Geen openstaande onderhoudsproblemen". Nul betekent altijd "gelezen en leeg".

| Onderdeel | Aanvraag | Benodigd leesrecht |
|---|---|---|
| branch:staging, branch:main | `GET /repos/…/branches/{naam}` | Metadata, Contents |
| compare | `GET /repos/…/compare/main...staging` | Contents |
| runs:success, runs:failure | `GET /repos/…/actions/runs` | Actions |
| pulls | `GET /repos/…/pulls?state=open` | Pull requests |
| dependabot | `GET /repos/…/dependabot/alerts` | Dependabot alerts (optioneel) |
| checks:staging, checks:main | `GET /repos/…/commits/{sha}/check-runs` | Checks |
| deployment:staging/production | `GET /accounts/…/workers/scripts/{naam}/deployments` | Workers Scripts Read |
| database:staging/production | `GET /accounts/…/d1/database/{id}` | D1 Read |
| analytics:daily, r2, d1, workers | `POST /client/v4/graphql` (alleen een query) | Account Analytics Read |

De vergrendelingstijd blijft een beveiligingsinstelling voor alleen de hoofdbeheerder, ook als iemand `instellingen.centraal_wijzigen` heeft. Zo geeft het centrale beheer geen extra toegang. Aparte rechten voor geavanceerde instellingen zijn niet nodig: technische instellingen zijn in code of Worker-configuratie vastgelegd en hier alleen zichtbaar.
