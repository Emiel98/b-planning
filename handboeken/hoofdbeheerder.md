---
title: Handboek voor de hoofdbeheerder
subtitle: Accounts, rechten, instellingen, beheerdersdashboard en handboeken
version: 1.0
published: 2026-12-16
updated: 2026-12-16
audience:
order: 1
---

## Over dit handboek

Als hoofdbeheerder heb je alle rechten in Ploeg B Planning. Je beheert:

- accounts en gekoppelde apparaten;
- rollen en rechten;
- de centrale instellingen;
- de beveiliging;
- de back-ups;
- de handboeken.

Dit handboek beschrijft die taken stap voor stap. Technisch beheer, systeemstatus, databasemigraties en bedrijfsherstel staan in het vertrouwelijke handboek *Technisch beheer, beveiliging en bedrijfsherstel*.

> **Tip:** Oranje kaders met een nummer op de schermafdrukken wijzen de knoppen aan die in de tekst met hetzelfde nummer worden genoemd.

### Toegang van de hoofdbeheerder

- Je logt in met de **beheerderspincode**. Die is als geheim (`LOGIN_PIN`) in Cloudflare opgeslagen en werkt op ieder toestel. Behandel deze pincode extra zorgvuldig.
- Zet **tweestapsverificatie** aan via [[Beheer & beveiliging > Beveiliging]] → Tweestapsverificatie. Doe dat ook voor je GitHub- en Cloudflare-account.
- Je eigen persoonlijke medewerkersaccount werkt zoals dat van andere medewerkers.

## Het menu Beheer & beveiliging

![[ow-menu|Het menu Beheer & beveiliging (1)]]

| Menuonderdeel | Doel |
|---|---|
| [[Beheerdersdashboard]] | Het centrale overzicht: status, waarschuwingen, accounts, opslag, onderhoud |
| [[Applicatie-instellingen]] | De centrale configuratie: alle instellingen op één plek |
| [[Medewerkersaccounts]] | Accounts aanmaken, activatie- en apparaatcodes, blokkeren |
| [[Rollen & rechten]] | Rechten per rol, persoonlijke uitzonderingen, tijdelijke functies |
| [[Gekoppelde apparaten]] | Apparaten per medewerker bekijken en intrekken |
| [[Beveiliging]] | Sessies, activatiecodes, incidenten, logboek, tweestapsverificatie, vergrendeling |
| [[Back-up & herstel]] | Herstelpunten maken, controleren en terugzetten |
| [[Systeemstatus]] | Technische controles, foutenlogboek, databaseschema en migraties |
| [[Wijzigingslogboek]] | Wie heeft wat wanneer gewijzigd |
| [[Testcentrum]] | Alleen in de testomgeving: fictieve gegevens, scenario's, praktijktesten |

De gedetailleerde onderdelen van Beveiliging zoals Actieve sessies en Tweestapsverificatie staan als secties binnen **Beveiliging**. Diensttijden en Menuvolgorde vind je via **Applicatie-instellingen**.

## Beheerdersdashboard

**Waar:** [[Beheer & beveiliging > Beheerdersdashboard]].

![[ow-dashboard|Het beheerdersdashboard: (1) centraal waarschuwingenoverzicht en (2) indeling aanpassen]]

Het dashboard verzamelt de toestand van de hele applicatie:

| Sectie | Inhoud |
|---|---|
| Applicatiestatus | Omgeving, versie, laatste controles, cron, deployment en build |
| Centraal waarschuwingenoverzicht **(1)** | Alle waarschuwingen met ernst (Kritiek, Waarschuwing, Informatie), oorzaak, gevolg en actie |
| Accounts en beveiliging | Actieve medewerkers, geblokkeerde accounts, wachtende activaties, apparaten, sessies, incidenten |
| Database en opslag | D1 en integriteit, R2-opslag, back-ups, omvang en verbruik |
| Operationele controle | Niet-afgesloten diensten, open checklisttaken, push- en mailproblemen |
| GitHub en Cloudflare | Builds, deployments en updates (als de alleen-lezen koppeling is ingesteld) |
| Onderhoud | Onderhoudsstatus, migraties, herstelproef, updates, technische schuld |
| Testcentrum | Alleen op staging |
| Snelle beheeracties | Herstelpunt maken, controles uitvoeren, directe links |

### Een waarschuwing afhandelen

1. Open de waarschuwing en lees de oorzaak, het gevolg en de voorgestelde actie.
2. Klik op de link naar het juiste beheerscherm en los het op.
3. Zet de status op **In behandeling** of **Opgelost**. Kritieke waarschuwingen staan altijd bovenaan.

Met **Indeling aanpassen (2)** kies je de volgorde van de secties en welke secties ingeklapt of verborgen zijn. **Onbekend** betekent dat een waarde niet kon worden gemeten. Onbekend wordt nooit als *in orde* getoond.

![[ow-onderhoud|De sectie Onderhoud van het dashboard]]

De sectie **Onderhoud** toont onder meer de laatste en de volgende controle, openstaande databasemigraties, de laatste herstelproef en de open technische onderhoudspunten. Hier registreer je ook een uitgevoerde herstelproef. Zie het technische handboek.

## Applicatie-instellingen

**Waar:** [[Beheer & beveiliging > Applicatie-instellingen]].

![[ow-instellingen|Applicatie-instellingen: (1) zoeken en (2) categorieën]]

Alle instellingen van Ploeg B staan hier op één plek. Iedere instelling heeft één bron. Instellingen die een eigen beheerscherm hebben, zoals de menuvolgorde of de automatische rapportages, hebben hier een directe link.

1. Zoek bij **(1)**, bijvoorbeeld op *nachtdienst*, of kies een categorie **(2)**.
2. Per instelling zie je de huidige waarde, de standaardwaarde, of de waarde afwijkt, de laatste wijziging en de geschiedenis.

![[ow-instelling-wijzigen|Een instelling rechtstreeks wijzigen: (1) nieuwe waarde en (2) opslaan]]

### Een instelling wijzigen

1. Vul bij **Nieuwe waarde (1)** de waarde in.
2. Vul een **reden** in. Bij instellingen met grote gevolgen is de reden verplicht, en vink je aan dat je de gevolgen begrijpt.
3. Kies **Opslaan (2)**. De wijziging en de reden komen in de geschiedenis.
4. Terug naar de standaardwaarde of een eerdere waarde kan met de knoppen onder de geschiedenis.

**Import en export:** met **Instellingen exporteren** bewaar je de waarden van diensttijden, leidinggevende capaciteit en vergrendelingstijd als bestand. Accounts, pincodes, codes, tokens en e-mailadressen zitten daar nooit in. Bij importeren zie je eerst een voorbeeld van wat er verandert, voordat je toepast.

| Rechten | Standaard |
|---|---|
| Instellingen centraal bekijken en wijzigen | alleen de hoofdbeheerder |
| Terug naar standaard, of naar een eerdere waarde | aparte rechten, standaard alleen de hoofdbeheerder |
| Sessievergrendeling | altijd alleen de hoofdbeheerder |

## Medewerkersaccounts

**Waar:** [[Beheer & beveiliging > Medewerkersaccounts]].

![[ow-accounts|Medewerkersaccounts: account aanmaken en bestaande accounts]]

### Een account aanmaken

1. Kies bij **Actieve operator** de medewerker. Een account hoort altijd bij precies één actieve medewerker.
2. Kies de **rol**: Operator, 2e man of Supervisor. De rol bepaalt de accountrechten én de vaste planningsfunctie.
3. Kies **Account aanmaken**. Je krijgt een **activatiecode van 10 cijfers**. Geef die persoonlijk aan de medewerker. De code verschijnt maar één keer.
4. De medewerker activeert zijn toestel en kiest een eigen pincode (zie het handboek voor operators).

### Bestaande accounts

Per account zie je: rol, status, geactiveerd, sessies, apparaten en de laatste aanmelding.

| Knop | Wat het doet |
|---|---|
| Details en rechten | Opent de persoonlijke accountpagina (zie hieronder). |
| Rol opslaan | Wijzigt de rol. De nieuwe rechten gelden direct, ook in open sessies. |
| Tijdelijke functies & bevoegdheden | Opent Rollen & rechten voor deze medewerker |
| Nieuwe activatiecode | Maakt een nieuwe activatiecode, bijvoorbeeld bij een vergeten pincode. De bestaande koppelingen vervallen; de medewerker activeert opnieuw en kiest een nieuwe pincode. |
| Nieuw apparaat activeren | Een extra apparaatcode: 7 dagen geldig en één keer te gebruiken. Het bestaande toestel blijft werken. |
| Blokkeren | Blokkeert het account en trekt toestellen, sessies en pushregistraties in. Historische registraties blijven bestaan. |
| Account verwijderen | Verwijdert het account. De registraties van de medewerker blijven bestaan. |

> **Let op:** Voorkom twee accounts voor dezelfde persoon en twee medewerkers met dezelfde naam. Het jaaroverzicht weigert dan om uren op te tellen.

### Persoonlijke accountpagina: wie mag wat, en waarom

**Waar:** [[Beheer & beveiliging > Medewerkersaccounts]] → **Details en rechten** bij een account.

![[ow-account-detail|De accountpagina: (1) aantal effectieve bevoegdheden, (2) alle bevoegdheden met de reden, (3) zoeken en filteren]]

Op één pagina zie je per account de rol, de status, een eventuele tijdelijke functie, het aantal actieve sessies, de gekoppelde apparaten en de laatste aanmelding.

Onder **Effectieve bevoegdheden en waarom (2)** staat elke bevoegdheid per categorie, met wat er nu geldt en waarom. Mogelijke redenen:

- *Standaard voor de rol …*: de bevoegdheid hoort bij de rol (Rollen & rechten).
- *Via tijdelijke functie …*: een lopende tijdelijke functie geeft de bevoegdheid.
- *Persoonlijke uitzondering: toegekend* of *ingetrokken*, eventueel met einddatum.
- *Niet in de rol …*: de bevoegdheid geldt niet.

Met **Zoeken** en **Tonen (3)** filter je, bijvoorbeeld op *Alleen uitzonderingen en tijdelijke*. Wijzigen doe je in Rollen & rechten of bij Medewerkersaccounts. Op deze pagina staan nooit pincodes of activatiecodes.

## Rollen & rechten

**Waar:** [[Beheer & beveiliging > Rollen & rechten]].

![[ow-rollen|De rechtenmatrix per rol]]

De matrix toont per recht welke rollen het hebben. De hoofdbeheerder heeft altijd alle rechten.

1. Zet een vinkje aan of uit in de kolom van de rol. **Alles aanvinken**, **Alles uitvinken** en **Standaardwaarden** helpen bij grote wijzigingen.
2. Kies **Rechten opslaan**. De wijziging geldt direct, ook in open sessies, en komt in het logboek.

### Persoonlijke uitzonderingen en tijdelijke functies

- Een **persoonlijke uitzondering** geeft één medewerker iets wel of juist niet, eventueel tot een einddatum. Een uitzondering gaat vóór de rol. Na de einddatum geldt weer de rol; dat wordt één keer gelogd.
- Een **tijdelijke functie** geeft een medewerker tijdelijk de rechten van een andere rol, volledig of voor geselecteerde rechten, tot een einddatum. Gebruik dit bijvoorbeeld als de 2e man de supervisor een week vervangt.

> **Belangrijk:** Gevoelige rechten staan standaard bij **geen enkele rol**. Voorbeelden: leidinggevende instellingen, combineerbaarheid, functiebeperkingen, bezettingsbeleid, voorkeursbeleid, het verwijderen van operators en het publiceren van handboeken. Geef ze alleen bewust, en bij voorkeur als persoonlijke uitzondering met een einddatum.

Controleer na een wijziging met het account van de medewerker of het menu en de knoppen kloppen.

## Gekoppelde apparaten en beveiliging

**Waar:** [[Beheer & beveiliging > Gekoppelde apparaten]].

![[ow-apparaten|Gekoppelde apparaten per medewerker]]

Per apparaat zie je de medewerker, het type, het besturingssysteem, de browser, wanneer het is gekoppeld en wanneer het laatst actief was. Geef een apparaat een herkenbare naam met **Naam opslaan**. Met **Apparaat intrekken** werkt dit apparaat direct niet meer.

> **Let op:** Is een toestel verloren of gestolen? Trek het apparaat direct in en controleer daarna **Actieve sessies**.

![[ow-beveiliging|Het beveiligingscentrum]]

Het beveiligingscentrum [[Beheer & beveiliging > Beveiliging]] bevat:

| Sectie | Inhoud |
|---|---|
| Actieve sessies | Wie is ingelogd; sessies intrekken |
| Activatiecodes | Geldigheid en openstaande apparaatcodes |
| Beveiligingsincidenten | Bijvoorbeeld herhaalde mislukte inlogpogingen; onderzoeken en afhandelen |
| Beveiligingslogboek | Wijzigingen in accounts, rechten en beveiliging. Pincodes, activatiecodes en ziekteredenen worden nooit gelogd. |
| Tweestapsverificatie | Authenticator-app en herstelcodes voor de hoofdbeheerder |
| Sessievergrendeling | Na hoeveel minuten zonder activiteit de app vergrendelt (1 tot 30 minuten) |
| Back-upcontrole | Status van de automatische herstelpunten |

## Back-up & herstel, wijzigingslogboek

![[ow-backups|Back-up & herstel]]

- [[Beheer & beveiliging > Back-up & herstel]]: elke dag om 02:00 UTC wordt een herstelpunt gemaakt, met een kopie in R2. Met **Nu herstelpunt maken** maak je er direct een. **Controleren** toont of de lokale en de externe kopie volledig zijn. Het terugzetten staat in het technische handboek.

![[ow-wijzigingslog|Het wijzigingslogboek]]

- [[Beheer & beveiliging > Wijzigingslogboek]]: filter op periode, persoon, dienst en actie. Met **PDF / afdrukken** maak je een afdruk.

## Menuvolgorde, meldingen en rapportages

![[ow-menuvolgorde|De menuvolgorde voor iedereen]]

- **Menuvolgorde** (via Applicatie-instellingen): de groepen en de volgorde van het menu voor iedereen. Gebruikers zien alleen de onderdelen waarvoor ze recht hebben. Iedere groep moet blijven bestaan en ieder onderdeel komt precies één keer voor.
- **Meldingen versturen** ([[Meldingen]] → Zelf melding versturen): een titel (3–80 tekens) en een tekst (3–500 tekens) naar één of alle actieve medewerkers. Gebruik dit nooit voor medische of andere gevoelige informatie.
- [[Beheer & beveiliging > Automatische rapportages]]: stel het ontvangende e-mailadres in en bevestig het. Kies daarna welke rapporten (dag, cyclus, maand) automatisch worden verstuurd.

## Handboeken beheren en publiceren

**Waar:** [[Documentencentrum]] → **Handboeken beheren**.

![[ow-handboeken|Handboeken beheren: per handboek de beschikbare en gepubliceerde versie, de controles en de versiegeschiedenis]]

De handboeken worden geschreven in GitHub en automatisch opgebouwd tot een PDF en een online versie, met schermafdrukken uit de testomgeving. Iedere publicatie vanuit GitHub levert de nieuwste versie mee. Medewerkers zien een nieuwe versie pas **nadat jij die hebt gecontroleerd en gepubliceerd**.

1. Open **Handboeken beheren**. Per handboek zie je de beschikbare en de gepubliceerde versie, de doelgroep, de controles en de gewijzigde hoofdstukken.
2. Lees de gewijzigde hoofdstukken na. De automatische controles melden onder meer:
   - ontbrekende schermafdrukken;
   - beschadigde bestanden;
   - ongeldige verwijzingen;
   - menuonderdelen die niet meer bestaan;
   - schermafdrukken van een oudere applicatieversie.
3. Vink **Ik heb deze versie gecontroleerd** aan en kies **Publiceren**. Publiceren lukt alleen als alle controles geslaagd zijn.
4. Het handboek staat daarna als nieuwe versie in het Documentencentrum, in de categorie **Handboeken**. Eerdere versies blijven bewaard.
5. Met **Gepubliceerde bestanden controleren** controleer je of de gepubliceerde PDF's en afbeeldingen nog volledig en onbeschadigd zijn.

| Handboek | Doelgroep |
|---|---|
| Hoofdbeheerder | alleen de hoofdbeheerder |
| Supervisor | supervisor |
| 2e man | 2e man, supervisor |
| Operator | operator, 2e man, supervisor |
| Intelligente personeelsplanning | supervisor, 2e man |
| Procesbeheer en productieplanning | supervisor, 2e man |
| Technisch beheer, beveiliging en bedrijfsherstel | alleen de hoofdbeheerder (vertrouwelijk) |

Medewerkers zien alleen de handboeken van hun eigen rol. Dat geldt ook voor directe links, downloads en de API. Een supervisor met beheerrechten voor documenten ziet de vertrouwelijke handboeken dus niet.

## Testcentrum (alleen testomgeving)

![[ow-testcentrum|Het testcentrum in de testomgeving]]

Het [[Testcentrum]] bestaat alleen in de testomgeving en is op productie onbereikbaar. Je vindt er:

- het testdashboard;
- automatische controles;
- 22 praktijktesten met instructies. Met **Resultaat vastleggen** bij een proef leg je het werkelijke resultaat, een opmerking en eventueel een schermafdruk vast;
- storingsscenario's;
- een generator voor duidelijk fictieve gegevens.

Er worden nooit echte e-mails of pushmeldingen verstuurd.

## Veelgestelde vragen

**Een medewerker is zijn pincode vergeten.** Kies bij zijn account **Nieuwe activatiecode** en geef hem de nieuwe code persoonlijk.

**Iemand moet tijdelijk meer kunnen.** Gebruik een tijdelijke functie of een persoonlijke uitzondering met een einddatum.

**Ik zie een kritieke waarschuwing in het dashboard.** Volg de actie bij de waarschuwing. Twijfel je? Zie het technische handboek.

**Kan ik een handboek zelf aanpassen?** De inhoud wordt in GitHub beheerd (map `handboeken/`). Na een wijziging publiceer je de nieuwe versie zoals hierboven beschreven.

## Foutmeldingen

| Melding | Wat je doet |
|---|---|
| Ongeldige menu-indeling. Elk menuonderdeel moet exact eenmaal voorkomen | Zet ieder onderdeel in precies één groep |
| De menuvolgorde is ondertussen gewijzigd | Vernieuw de pagina en pas opnieuw aan |
| Bevestig de wijziging met het vinkje | Vink de bevestiging aan bij een instelling met grote gevolgen |
| Publicatie geblokkeerd: … | Een controle van het handboek is mislukt. Laat de bron in GitHub corrigeren. |
| Alleen de hoofdbeheerder … | Deze handeling kan alleen met de beheerderspincode |
