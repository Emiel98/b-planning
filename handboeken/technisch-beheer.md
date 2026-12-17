---
title: Technisch beheer, beveiliging en bedrijfsherstel
subtitle: Systeemstatus, migraties, back-ups, herstel en onderhoud
version: 1.1
published: 2026-12-16
updated: 2026-12-17
audience:
confidential: true
order: 7
---

## Over dit handboek

Dit handboek is **vertrouwelijk** en alleen zichtbaar voor de hoofdbeheerder. Het beschrijft de technische bewaking, de beveiliging, de back-ups en het herstel van Ploeg B Planning, in de taal van de beheerschermen. De technische achtergrond voor ontwikkelaars staat in de repository:

| Document | Inhoud |
|---|---|
| `docs/ARCHITECTUUR.md` | Opbouw van de applicatie |
| `docs/HERSTELPROCEDURES.md` | 14 storingsscenario's, elk in 8 stappen |
| `docs/ONDERHOUD.md` | Onderhoudsplan |
| `docs/MIGRATIES.md` | Databasemigraties |
| `docs/BEDRIJFSHERSTEL.md` | Gedetailleerd herstel van bedrijfsgegevens |

> **Belangrijk:** Voer nooit een herstelproef of een destructieve test uit op productie. Gebruik daarvoor de afgeschermde testomgeving met fictieve gegevens.

## Hoe Ploeg B technisch in elkaar zit

- De app draait als één **Cloudflare Worker**. Er zijn twee omgevingen:
  - **productie** (`ploeg-b-planning`): de echte gegevens;
  - **staging/testomgeving** (`ploeg-b-planning-test`): uitsluitend fictieve gegevens.
- De gegevens staan in **Cloudflare D1** (database). Herstelpunten en documenten staan in **Cloudflare R2** (opslag).
- De broncode staat in **GitHub**. Iedere goedgekeurde wijziging in de branch `staging` wordt automatisch naar de testomgeving gepubliceerd, na een automatische releasecontrole. `main` en productie veranderen alleen met jouw uitdrukkelijke toestemming.
- Twee automatische taken (Cron Triggers):
  - **elke 5 minuten:** systeemcontroles, e-mailrapportages, herinneringen en back-upbewaking;
  - **elke nacht om 02:00 UTC:** een herstelpunt.

## Systeemstatus

**Waar:** [[Beheer & beveiliging > Systeemstatus]].

![[ow-systeemstatus|De systeemstatus: controles per onderdeel, beschikbaarheid en het foutenlogboek]]

| Onderdeel | Gecontroleerd | Betekenis bij een fout |
|---|---|---|
| Productie- en testomgeving | elke 5 minuten | De website is niet bereikbaar |
| D1-database | elke 5 minuten | Inloggen en planning werken niet |
| Database-integriteit | elke 6 uur (bij afwijking elk uur) | Mogelijk beschadigde gegevens: zie *Herstel* |
| R2-back-upopslag | elke 6 uur | Geen nieuwe externe back-ups of documenten |
| Automatische back-ups | elke 5 minuten | Geen recent herstelpunt |
| Pushmeldingen, e-mail | elke 5 minuten | Meldingen of rapportages komen niet aan |

Bovenaan staat een **samenvatting**: hoeveel controles *actueel en geslaagd*, *verouderd*, *mislukt* en *niet gemeten* zijn. Je ziet dit in tekst, niet alleen aan de kleur. Daaronder staan:

- de laatste **automatische** en **handmatige** back-up;
- de laatste gegevenswijziging;
- de status van de **synchronisatie**;
- waar je **beveiligingsupdates** vindt: Dependabot-pull-requests, die nooit automatisch worden samengevoegd.

- **Controles uitvoeren** draait alle controles direct.
- Een controle is **verouderd** als hij 15 minuten na zijn eigen interval niet is vernieuwd.
- Het **centrale technische foutenlogboek** bevat alleen vaste foutcodes en referenties, nooit persoonsgegevens of geheimen. Een medewerker die een foutmelding met *Referentie: …* krijgt, kan die referentie doorgeven; je vindt hem hier terug. Zet een afgehandelde melding op beoordeeld.

| Foutcode | Betekenis |
|---|---|
| `D1_QUOTA` | De daglimiet van de database is bereikt; herstelt zich om 00:00 UTC |
| `D1_UNAVAILABLE` | Database tijdelijk overbelast of onbereikbaar |
| `D1_SCHEMA` | Databasestructuur wijkt af: zie *Databaseschema en migraties* |
| `R2_FAILED`, `DOCUMENT_COPY_FAILED` | Probleem met de R2-opslag |
| `JOB_FAILED` | Een achtergrondtaak is mislukt |
| `MIGRATION_FAILED` | Een databasemigratie is mislukt en teruggedraaid |
| `QUERY_LIMIT`, `TIMEOUT` | Een aanvraag was te zwaar of te traag |

## Databaseschema en migraties

![[ow-schema|Databaseschema en migraties in de systeemstatus]]

De sectie **Databaseschema en migraties** vergelijkt de werkelijke database met de verwachte structuur uit de broncode:

- **Schema in orde:** alle verwachte kolommen zijn aanwezig. Tabellen die pas bij het eerste gebruik van een functie ontstaan, gelden niet als fout.
- **Ontbrekende kolommen:** horen automatisch te worden toegevoegd. Blijft dit staan, dan is dat een kritieke waarschuwing in het dashboard.
- **Uitgevoerde en openstaande migraties:** genummerde databasewijzigingen. Iedere migratie draait volledig of helemaal niet. Waar nodig wordt vooraf automatisch een herstelpunt *Vóór migratie* gemaakt.

### Openstaande migraties uitvoeren

- **Testomgeving:** gebeurt automatisch bij de nachtelijke taak.
- **Productie:** gebeurt **nooit** automatisch. Kies na de productie-integratie, en alleen met je eigen toestemming, **Openstaande migraties uitvoeren**. Bevestig de vraag.

> **Let op:** Meldt de systeemstatus *Migraties geblokkeerd*? Dan draait er bijvoorbeeld een oudere app-versie op een nieuwere database, of is een migratie na uitvoering gewijzigd. Voer niets uit en laat een ontwikkelaar dit beoordelen (zie `docs/MIGRATIES.md`).

## Back-ups en herstelpunten

**Waar:** [[Beheer & beveiliging > Back-up & herstel]].

![[ow-backups|Herstelpunten en back-upwaarschuwingen]]

- Elke nacht om 02:00 UTC maakt de app een **herstelpunt**: een kopie in D1 en een archief in R2, inclusief documenten. De laatste 14 blijven in D1.
- **Nu herstelpunt maken:** maak er direct een, bijvoorbeeld vóór een grote wijziging of een migratie.
- **Controleren:** toont of de lokale en de externe kopie volledig zijn: aantallen, tabellen en bestanden.
- **Back-upwaarschuwingen:** automatische controle op mislukte herstelpunten, ontbrekende externe opslag en ontbrekende dagelijkse back-ups. Je krijgt maximaal één waarschuwing per soort per dag. Na 36 uur zonder herstelpunt verschijnt *Geen recent herstelpunt* in het dashboard.
- De **JSON-download** (Gegevens & back-up) bevat alleen de planningsgegevens. Die download is geschikt als extra kopie buiten Cloudflare.

## Bedrijfsgegevens terugzetten

Gebruik dit alleen bij een werkelijk incident. Het bedrijfsherstel zet de volgende gegevens terug naar een gekozen moment:

- planning, diensten en vergrendelingen;
- concepten;
- extern overwerk;
- diensttaken;
- documenten en leesbevestigingen.

Accounts, apparaten, sessies, aanmeldgegevens, rechten en het wijzigingslogboek blijven **ongewijzigd**.

### Voorbereiden

1. Spreek een moment af waarop niemand registreert. Laat iedereen opslaan en het scherm sluiten.
2. Kies bij het gewenste herstelpunt **Controleren**. Controleer de lokale en de externe uitslag.
3. Kies **Herstel voorbereiden**. Controleer de tijd, de aantallen en de verschillen met de actuele gegevens. Stop bij twijfel.
4. De bevestiging geldt 5 minuten. Typ de getoonde bevestiging, de beheerderspincode en zo nodig de actuele tweede factor.

### Uitvoeren en controleren

1. Kies één keer **Gegevens en documenten terugzetten**. De server maakt eerst automatisch de veiligheidskopie **Vóór bedrijfsherstel** en zet daarna alles in één transactie terug.
2. Noteer het nummer van de veiligheidskopie en kies **Planning opnieuw laden**.
3. Controleer:
   - een afgesloten dienst;
   - de actuele dienst;
   - het overwerk;
   - de koppelingen van medewerkers;
   - enkele documentversies.
4. Laat iedereen opnieuw laden voordat ze verder werken.

> **Let op:** Bij een verbindingsfout kan het herstel toch voltooid zijn. Herhaal de handeling pas nadat je de historie, de actuele gegevens en de veiligheidskopie hebt gecontroleerd.

### Herstelproef registreren

Voer elk kwartaal een **geïsoleerde herstelproef** uit in de testomgeving, met fictieve gegevens. Registreer de proef daarna in het dashboard via **Onderhoud → Herstelproef registreren**: vul de datum en een verwijzing naar het bewijs in. Na het ingestelde aantal dagen (standaard 90, in te stellen bij Applicatie-instellingen → Onderhoud) waarschuwt het dashboard als er geen nieuwe proef is.

## Beveiliging

| Maatregel | Waar | Wat je doet |
|---|---|---|
| Tweestapsverificatie hoofdbeheerder | Beveiliging → Tweestapsverificatie | Aanzetten; herstelcodes veilig bewaren |
| Automatische vergrendeling | Beveiliging → Sessievergrendeling | 1–30 minuten; standaard 5 |
| Mislukte inlogpogingen | Beveiliging → Beveiligingsincidenten | Bij herhaling: account blokkeren, apparaat intrekken |
| Verloren toestel | Gekoppelde apparaten | Direct intrekken; sessies controleren |
| Rechten | Rollen & rechten | Gevoelige rechten alleen bewust, liefst tijdelijk |
| Geheimen (pincode, sleutels) | Cloudflare | Nooit delen, nooit in documenten of chats zetten |

Pincodes, activatiecodes, tokens en ziekteredenen worden nooit gelogd, geëxporteerd of in foutmeldingen getoond.

## Onderhoud

![[ow-onderhoud|De sectie Onderhoud in het beheerdersdashboard]]

| Frequentie | Wat je doet |
|---|---|
| Dagelijks (1 minuut) | Dashboard openen: zijn er kritieke waarschuwingen? |
| Wekelijks (10 minuten) | Update-voorstellen (Dependabot) in GitHub beoordelen; mislukte workflows bekijken; afgehandelde waarschuwingen op *Opgelost* zetten |
| Maandelijks | Cloudflare-verbruik en databasegroei bekijken; een JSON-download of archief als kopie buiten Cloudflare bewaren; documentatie nalopen |
| Per kwartaal | Geïsoleerde herstelproef; rollen en rechten nalopen; runtimeversies controleren |

Wat **automatisch** gebeurt:

- systeemcontroles;
- herstelpunten;
- update-voorstellen;
- tests bij iedere wijziging;
- publicatie naar de testomgeving.

Er wordt **nooit** automatisch samengevoegd naar `main`, gepubliceerd naar productie, een database of back-up verwijderd of een geheim vervangen.

### GitHub- en Cloudflare-status in het dashboard

Het dashboard kan alleen-lezen gegevens van GitHub en Cloudflare tonen: builds, deployments, verbruik en updates. Daarvoor stel je in de testomgeving twee **alleen-lezen** tokens in als Worker-secrets:

- `GITHUB_STATUS_TOKEN`: een fine-grained token, alleen-lezen, alleen voor deze repository;
- `CF_STATUS_TOKEN`: Workers Scripts Read, D1 Read en Account Analytics Read.

Gebruik nooit een token met beheerrechten in de applicatie.

## Wanneer is jouw toestemming nodig?

- Samenvoegen naar `main` of publiceren naar productie.
- Databasemigraties op productie.
- Verwijderen van databases, R2-buckets, Workers of herstelpunten.
- Aanmaken, vervangen of intrekken van geheimen en tokens.
- Nieuwe betaalde diensten, abonnementen of externe opslag (zoals een onafhankelijke back-uplocatie).

## Storingen: wat te doen

| Situatie | Eerste stap |
|---|---|
| De app is onbereikbaar | Kijk op cloudflarestatus.com. Gebruik het papieren noodformulier. Is er net een nieuwe versie gepubliceerd? Laat dan een rollback doen (Cloudflare → Deployments). |
| Foutmeldingen met `D1_QUOTA` | Daglimiet bereikt: wacht tot 00:00 UTC, noteer intussen op papier |
| Database-integriteit rood | Laat niemand meer opslaan; volg *Bedrijfsgegevens terugzetten* of `docs/HERSTELPROCEDURES.md` §6 |
| Geen recent herstelpunt | Maak direct een herstelpunt en controleer de oorzaak in het foutenlogboek |
| GitHub onbereikbaar | De app werkt gewoon door; alleen nieuwe publicaties wachten |
| Toegang tot Cloudflare kwijt | Alle back-ups staan in hetzelfde account. Bewaar daarom maandelijks een kopie buiten Cloudflare (zie Onderhoud). |

Voor alle 14 scenario's met de acht vaste stappen, van vaststellen tot toestemming, zie `docs/HERSTELPROCEDURES.md`.
