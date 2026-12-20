# Handleiding voor de hoofdbeheerder

De hoofdbeheerder (eigenaar) heeft altijd alle rechten en bepaalt wat supervisors, de 2e man en operators mogen. Zie ook [ROLLEN-EN-RECHTEN.md](ROLLEN-EN-RECHTEN.md), [TECHNISCH.md](TECHNISCH.md), [BEHEER.md](BEHEER.md) en [BEDRIJFSHERSTEL.md](BEDRIJFSHERSTEL.md). De dagelijkse planning staat in [HANDLEIDING-SUPERVISOR.md](HANDLEIDING-SUPERVISOR.md).

## Toegang

- Je eigen persoonlijke account werkt zoals dat van andere medewerkers, met alle rechten.
- De Cloudflare-secret `LOGIN_PIN` is een **noodtoegang**: hij werkt op ieder toestel en geeft alleen een beheerderssessie. De koppeling van de medewerker op dat toestel blijft ongewijzigd. Behandel deze pincode extra zorgvuldig.
- Zet tweestapsverificatie aan via **Beheer & beveiliging → Tweestapsverificatie**, en ook voor GitHub en Cloudflare.

## Accounts en toestellen

**Beheer & beveiliging → Medewerkersaccounts.**

- Koppel ieder account aan precies één actieve medewerker. Voorkom twee accounts voor dezelfde persoon en twee medewerkers met dezelfde naam; het jaaroverzicht weigert dan om uren op te tellen.
- **Activatiecode**: een nieuwe medewerker activeert met een 10-cijferige code en kiest een eigen pincode.
- **Nieuw apparaat activeren**: geeft een extra apparaatcode (7 dagen, eenmalig). Het bestaande toestel blijft gekoppeld. Maximaal 20 ongebruikte codes per medewerker.
- **Pincode resetten** trekt alle toestellen van die medewerker in; die moet opnieuw activeren.
- **Uit dienst zetten of blokkeren** trekt toestellen, sessies en pushregistraties in. Historische registraties blijven bestaan.
- Bij een verloren toestel: trek eerst de koppeling in via **Gekoppelde apparaten** en controleer **Actieve sessies**.

## Rollen en rechten

**Beheer & beveiliging → Rollen & rechten.**

- Elke cel van de matrix (rol × recht) kan aan of uit. Een wijziging geldt direct, ook in sessies die al open zijn.
- **Persoonlijke uitzondering**: één medewerker iets wel of juist niet geven, eventueel met einddatum. Een uitzondering gaat vóór de rol. Na de einddatum geldt weer de rol; dat wordt eenmaal gelogd.
- **Tijdelijke functie**: een medewerker tijdelijk de rechten van een andere rol geven (volledig of geselecteerde rechten), met een einddatum.
- Gevoelige instellingen staan standaard bij **geen enkele rol**: leidinggevende instellingen, combineerbaarheid, functiebeperkingen, bezettingsbeleid, voorkeursbeleid en het verwijderen van operators. Geef ze alleen bewust en bij voorkeur als persoonlijke uitzondering.
- Een operationele vervanging (2e man neemt de leiding over) breidt nooit accountrechten uit.

Controleer na een wijziging met het betreffende account of het menu en de knoppen kloppen. Na iedere rechtenwijziging in de code wordt het overzicht opnieuw gegenereerd met `node scripts/rights-doc.mjs` en `node scripts/role-menus.mjs`.

## Planningsinstellingen

- **Personeelsplanning → Intelligente planning → Planningsinstellingen**: gewenste en beschermde minimale leidinggevende uren, en automatische vervanging door de 2e man bij volledige afwezigheid van de supervisor.
- **Werkzaamheden beheren → Bewerken**: standaarduren voor handmatige registratie, intelligente procesuren (vast, minimum, maximum, bereik, volledige dienst), inzetbaarheid per functie (onbeperkt, maximaal aantal uren, alleen bij tekort, uitgesloten) en combineerbaarheid met andere werkzaamheden. Pauze staat standaard op 0,5 uur en schoonmaak op 1 uur.
- **Minimale bezetting**: minimum, gewenst, maximum, prioriteit, en tijdelijke afwijkingen per dienst en periode met reden. Een afwijking vervalt automatisch na de einddatum.
- **Kwalificaties**: kwalificatieplicht per werkzaamheid en de voorkeursvolgorde per medewerker.

## Procesbeheer (staging)

**Werkzaamheden → Procesbeheer**: processtappen, installaties, storingen, routes, producten, eenheden en dagorders. Begin met **Startproces Ploeg B laden** en vul de ontbrekende waarden in. Zie [PROCESBEHEER.md](PROCESBEHEER.md).

## Oude productieplanning (alleen staging)

Machines toevoegen, uitzetten, van type wisselen en verwijderen kan alleen de hoofdbeheerder (knop **Machines beheren** in Beheer & beveiliging of in Instellingen op de telefoon). Zie [PRODUCTIEPLANNING.md](PRODUCTIEPLANNING.md). Vul alleen werkelijke productgegevens in na vergelijking met een bekende order.

## Meldingen versturen

**Meldingen → Zelf melding versturen**: titel (3–80 tekens), tekst (3–500 tekens) en één of alle actieve medewerkers. Gebruik dit niet voor medische of andere gevoelige informatie. Een opgeslagen bericht is geen bevestigde aflevering op het toestel.

## Bewaking en herstel

- **Systeemstatus**: database, back-ups, pushmeldingen, e-mail en bereikbaarheid worden elke 5 minuten gecontroleerd. Database-integriteit en de R2-back-upcontrole draaien elke 6 uur (bij een afwijking elk uur). **Controles uitvoeren** draait ze direct. Het foutenlogboek bevat alleen vaste foutcodes en referenties.
- **Herstelpunten**: dagelijks om 02.00 UTC een automatisch herstelpunt in D1 en een versleutelde kopie in R2. De laatste 14 blijven in D1. Terugzetten volgens [BEDRIJFSHERSTEL.md](BEDRIJFSHERSTEL.md), nooit als proef op productie.
- **Automatische rapportages**: ontvangend adres instellen en bevestigen, daarna dag-, cyclus- en maandrapporten. Configuratie van de mailrelay: [GOOGLE-MAIL.md](../GOOGLE-MAIL.md).
- **Wijzigingslogboek** en **Beveiligingslogboek**: wie wat wanneer wijzigde. Pincodes, activatiecodes en ziekteredenen worden niet gelogd.
- **Menuvolgorde**: groepen en volgorde van het menu voor iedereen. Gebruikers zien alleen onderdelen waarvoor ze recht hebben.

## Publiceren

Nieuwe functies worden eerst op staging getest. De productieomgeving (`main`) wordt pas bijgewerkt na acceptatie ([ACCEPTATIE.md](ACCEPTATIE.md)) en jouw uitdrukkelijke toestemming.
