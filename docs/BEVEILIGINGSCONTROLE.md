# Beveiligingscontrole P7.5 – rollen, rechten en beveiliging

Stand: 17-12-2026, staging. Alle bewijzen zijn automatische tests met fictieve gegevens in een lokale D1 (`npm run check`), tenzij anders vermeld. Productie is niet gebruikt.

## 1. Iedere bevoegdheid afzonderlijk (139 bevoegdheden × 4 rollen)

`tests/rights-matrix.test.mjs` met `scripts/qa/rights-matrix.mjs` (uitkomst in [RECHTENAUDIT.md](RECHTENAUDIT.md)):

- Elke bevoegdheid uit de catalogus wordt **in de server** gecontroleerd. De test zoekt per bevoegdheid de servercode en faalt bij een bevoegdheid die alleen een knop verbergt. Uitkomst: 139 van 139 gevonden.
- Elke bevoegdheid wordt **ingetrokken** bij een rol die haar standaard heeft (supervisor of 2e man). Elke bevoegdheid wordt ook **toegekend** aan een operator die haar niet heeft. Beide gebeuren in de **lopende sessie**. Uitkomst: in alle 139 gevallen direct verwerkt, zonder opnieuw in te loggen.
- Voor alle API-routes is gemeten welke routes daarna weigeren of opengaan. 18 bevoegdheden hebben een direct meetbaar effect op een GET-route. De overige worden gecontroleerd bij schrijfacties (POST/PUT) of binnen een module. De kolom *Server controleert in* van RECHTENAUDIT.md noemt de plek.
- **Geen harde rolblokkade:** een operator die via persoonlijke uitzonderingen dezelfde bevoegdheden krijgt als een supervisor, bereikt precies dezelfde routes. De hoofdbeheerder beheert dus alle bevoegdheden zelf. Uitzonderingen zijn de systeemgrenzen die alleen voor de hoofdbeheerder gelden (accounts, rollen, back-up herstellen, migraties). Die zijn bewust aan de hoofdbeheerder gebonden, zie `route-guard.test.mjs`.
- Bevinding: twee omschrijvingen in [ROLLEN-EN-RECHTEN.md](ROLLEN-EN-RECHTEN.md) waren fout. Bij `dienst.bekijken` en `uren.bekijken` stond "operators.bekijken". De generator nam per ongeluk een afhankelijkhedenlijst als omschrijving. Dit is opgelost.

## 2. Handelingen per soort

| Soort | Bewijs |
|---|---|
| Bekijken | rights-matrix (GET-routes), permissions, rights-lifecycle (dienst/vakantie weigeren in bestaande sessie) |
| Toevoegen / wijzigen / verwijderen | permissions (operatorbeheer opgesplitst, verwijderen apart), process-api (rechten per actie: stappen, installaties, routes, storingen), document-delete, operator-deletion, task-reorder |
| Uitvoeren | process-api (berekenen/toepassen), forecast-api (genereren), report-history, business-restore (alleen hoofdbeheerder) |
| Afdrukken | report-print-access (algemene en rapportspecifieke rechten op het moment van afdrukken, profielbereik), personal-vacation-print |
| Exporteren | admin-settings (export bevat alleen registerwaarden; import weigert onbekende sleutels), full-backup-restore, document-backup |
| Persoonlijke uitzonderingen | permissions, rights-lifecycle, rights-matrix, account-detail (uitleg per account gelijk aan werkelijke sessierechten) |
| Tijdelijke bevoegdheden en vervaldatums | rights-lifecycle (toekennen, laten verlopen en verwijderen zonder opnieuw in te loggen, precies één vervalgebeurtenis; ongeldige datums geven nooit recht), mobile-navigation-api (verlopen tijdelijke uitzonderingen) |
| Tijdelijke functies | temporary-functions (door de hoofdbeheerder beheerd, aan diensten gebonden, expliciet, intrekbaar, nooit hoofdbeheerder). Een planningsfunctie geeft geen accountrechten: modus *Alleen planningsfunctie* |
| Directe URL- en API-toegang | route-guard (alle routes: anoniem alleen de vaste publieke lijst, kapotte invoer nooit 500), route-access-matrix, handbooks (directe links, PDF, afbeeldingen) |
| Intrekking tijdens actieve sessie | rights-matrix (alle 139), rights-lifecycle, sync-revision (iedere poll controleert identiteit en rechten opnieuw) |
| Zichtbaarheid menu en knoppen | grouped-navigation, mobile-navigation-api (intrekken verwijdert opgeslagen snelkoppelingen), quality (server- en browsermenu gelijk). De server blijft leidend (zie 1) |
| Vertrouwelijke gegevens | rights-lifecycle (een losse toekenning toont geen collega's of interne notities), handbooks (vertrouwelijk technisch handboek alleen hoofdbeheerder), dashboard-summary (alleen eigen meldingen) |
| Gelijktijdige wijzigingen | api-integration en sync-revision (versieconflict 409), mobile-navigation-api (gelijktijdige update blijft behouden), process-api (verouderde versie) |

## 3. Beveiligingsfuncties

| Onderdeel | Bewijs |
|---|---|
| Sessiebeveiliging, verlopen sessies | security-runtime (vergrendeling na 5 minuten voor iedere rol; polling verlengt niet) |
| Apparaatkoppeling, pincodes | api-integration (ongeldige pincodes geteld, ook zonder apparaat), login-rate-limit (vreemde herkomst geweigerd vóór controle), operator-deletion |
| Tweestapsverificatie | security-runtime (RFC 6238-vectoren, versleuteld geheim gebonden aan account, geen sessie vóór code, herstelcode eenmalig, ook gelijktijdig) |
| Biometrie (passkey) | **nieuw** passkey-guard: alleen met gekoppeld apparaat, eigen sessie en pincode. Uitdagingen zijn eenmalig en per soort gebonden; na 8 fouten wordt geblokkeerd. De WebAuthn-handtekening zelf controleert @simplewebauthn/server; dat blijft een praktijktest op een toestel |
| Toegangsregistratie, wijzigingsgeschiedenis, auditlogboek | permissions (rechtenwijzigingen, uitzonderingen en vervaldatum worden geaudit), MFA-audit in security-runtime |
| Geen gevoelige gegevens in logboeken | release-check (geheimenscan), account-detail (geen pincodegegevens in pagina), external-status (token niet in resultaat), vaste foutcodes met referentie (dashboard-summary) |
| Herstelpunten en exports | business-restore, full-backup-restore (geïsoleerd), backup-retention; herstel alleen hoofdbeheerder (route-guard) |
| Stagingfuncties | staging-isolation (geen echte push-/mailsecrets, geen backupbindings, juiste host/database), staging-access, production-bundle (productiebundel zonder stagingfixtures; stagingconfiguratie kan niet naar productiebronnen wijzen) |
| Instellingenbeheer, beheerdersdashboard, onderhoudsfuncties | admin-settings, maintenance-dashboard (herstelproef alleen hoofdbeheerder), migrations (alleen hoofdbeheerder, CSRF, back-up vooraf), external-status (alleen-lezen) |

## 4. Open punten

- Praktijktest op een echt toestel: passkey registreren en ermee inloggen, en tweestapsverificatie met een authenticator-app (PRAKTIJKTESTEN.md).
- Schrijfacties per bevoegdheid zijn per module getest, niet in één generieke matrix. Schrijfroutes vragen een geldige inhoud per actie. RECHTENAUDIT.md toont per bevoegdheid waar de server die controleert.
