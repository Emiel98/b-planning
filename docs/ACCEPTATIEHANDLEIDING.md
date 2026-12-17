# Acceptatiehandleiding Ploeg B Planning

Dit is de stap-voor-stapinstructie voor alle **27 praktijktesten** uit het Testcentrum. Per proef staat:

- welk menu je opent;
- waarop je klikt;
- wat je invult;
- welk resultaat je moet zien.

Voer de proeven uit op de **testsite**, tenzij er *alleen productie* bij staat. De testsite gebruikt alleen fictieve gegevens en verstuurt nooit echte e-mails of pushmeldingen naar medewerkers.

- Testsite: https://ploeg-b-planning-test.planningb.workers.dev
- Menupaden zijn geschreven als **Menu › Onderdeel**. Knoppen staan **vet**. Wat je typt staat tussen aanhalingstekens.
- Op de telefoon open je het menu met **Menu** rechtsonder. Op de computer staat het menu links.
- Een snelle afvinklijst van alleen je eigen taken staat in [EIGENAAR-CHECKLIST.md](EIGENAAR-CHECKLIST.md).

## 0. Voorbereiding (eenmalig, ongeveer 15 minuten)

**0.1 Inloggen als hoofdbeheerder**

1. Open de testsite op je computer. Bovenaan staat een gekleurde **testbalk**.
2. Typ je beheercode van 6 cijfers en kies **Inloggen**.

**0.2 Fictieve gegevens klaarzetten**

1. Open **Beheer & beveiliging › Testcentrum (alleen staging)**.
2. Zet bij *Fictieve basisgegevens* het vinkje **Ik wil ontbrekende fictieve gegevens aanvullen** aan.
3. Kies **Basisgegevens aanvullen**.
4. Je ziet *Testactie uitgevoerd*. Bestaande gegevens blijven behouden.

**0.3 Drie testaccounts maken**

1. Open **Beheer & beveiliging › Medewerkersaccounts**.
2. Kies bij **Actieve operator** een fictieve medewerker (naam eindigt op *Fictief*).
3. Kies bij **Rol**: **Supervisor**.
4. Kies **Account aanmaken**.
5. Noteer de **activatiecode van 10 cijfers**. Die wordt maar één keer getoond.
6. Herhaal stap 2 t/m 5 voor een **2e man** en een **Operator**, elk met een andere fictieve medewerker.

**0.4 Een uitkomst vastleggen** (na iedere proef)

1. Open **Beheer & beveiliging › Testcentrum (alleen staging)** en ga naar *Praktijktesten en acceptatie*.
2. Kies bij de proef **Resultaat vastleggen**.
3. Kies de status: **Geslaagd**, **Mislukt** of **Geblokkeerd**.
4. Typ bij *Werkelijk resultaat* wat je zag. Vul eventueel een opmerking in, bijvoorbeeld het toestel en de browser.
5. Voeg eventueel een **schermafdruk** toe (PNG, JPEG of WebP, maximaal 2 MB).
6. Kies **Vastleggen**.

---

## A. Testsite en Cloudflare

### T1 · Testsite, inloggen en afscherming

1. Open een **privévenster** en ga naar de testsite.
2. **Verwacht:** de testbalk is zichtbaar en het inlogscherm vraagt een pincode.
3. Log in met je beheercode.
4. **Verwacht:** je komt in de app.
5. Open in hetzelfde venster `…/api/health`.
6. **Verwacht:** een korte tekst met `"ok":true` en `"environment":"staging"`.
7. Sluit het privévenster. Open een nieuw privévenster, zonder in te loggen, en ga naar `…/api/bootstrap`.
8. **Verwacht:** de melding dat je niet bent ingelogd (status 401). Er staan geen gegevens.

### T2 · D1-verbruik na optimalisatie

1. Open **Beheer & beveiliging › Beheerdersdashboard**, sectie *Database en opslag*.
   - Of open in Cloudflare: **Storage & Databases › D1 › ploeg-b-planning-test › Metrics**.
2. Vergelijk *Rows read* per dag van 14 en 15 december met de dagen vanaf 17 december.
3. **Verwacht:** duidelijk minder gelezen rijen per dag. Volgens de Cloudflare-meting ging het van ±775.000 (15-12) naar ±261.000 (16-12).

### T3 · Systeemcontroles blijven actueel

1. Laat de testsite minstens 3 uur met rust.
2. Open **Beheer & beveiliging › Systeemstatus**.
3. **Verwacht in de samenvatting bovenaan:**
   - *Mislukt* is 0;
   - *Database-integriteit* en *R2-back-upopslag* zijn maximaal 6 uur oud;
   - nergens staat *Verouderde meting*.

## B. Toestellen

### D1 · Activeren en vergrendelen

Voer deze proef uit op een Android-telefoon (Chrome) en op een iPhone (Safari).

1. Open de testsite op de telefoon en kies **Eerste keer? Activeer je account**.
2. Vul bij **Eenmalige activatiecode** de code van het operator-testaccount uit stap 0.3 in.
3. Vul bij **Nieuwe pincode (6 cijfers)** een pincode in, bijvoorbeeld "481593". Herhaal die bij **Herhaal pincode** en bevestig.
4. **Verwacht:** je bent ingelogd en rechtsboven staat de naam van het fictieve account.
5. Tik rechtsboven op het **slotje** (Vergrendelen).
6. Typ een verkeerde pincode, bijvoorbeeld "000000".
7. **Verwacht:** de pincode wordt geweigerd.
8. Typ de juiste pincode.
9. **Verwacht:** je bent weer ingelogd.
10. Laat de telefoon 6 minuten ongebruikt liggen.
11. **Verwacht:** de app is vanzelf vergrendeld.
12. iPhone: voeg de app eerst toe aan het beginscherm (**Delen › Zet op beginscherm**) en herhaal de proef vanuit dat icoon.

### D2 · Biometrie en passkey

1. Log in op de telefoon (zie D1). Tik rechtsboven op je **initialen** en kies **Mijn account**.
2. Vul bij *Biometrisch inloggen* je pincode in bij **Huidige persoonlijke pincode** en kies **Passkey instellen**.
3. Bevestig met vingerafdruk of Face ID.
4. **Verwacht:** de status meldt dat de passkey is ingesteld.
5. Vergrendel met het **slotje**.
6. Kies op het pinscherm **Inloggen met Face ID / vingerafdruk** en bevestig.
7. **Verwacht:** je bent ingelogd zonder pincode te typen.
8. Optioneel, tweestapsverificatie:
   - kies in **Mijn account** de link **Tweestapsverificatie en herstelcodes**;
   - scan de QR-code met een authenticator-app;
   - vul de code van 6 cijfers in;
   - **Verwacht:** je ziet herstelcodes. Bewaar die.

### D3 · Pushmelding in browser en geïnstalleerde app

De testsite heeft bewust **geen pushsleutels**. Zo kan staging nooit een echte melding naar medewerkers sturen. Daarom bestaat deze proef uit twee delen.

**Deel 1, op de testsite:**

1. Log op de telefoon in en open **Meldingen**.
2. **Verwacht:** in het blok *Pushmeldingen* staat *Pushregistratie: Niet beschikbaar*. Dat is juist zo op staging.
3. Open als hoofdbeheerder **Testcentrum (alleen staging)** en kies **Push simuleren**.
4. **Verwacht:** het bericht staat in het *Simulatieboek* op dezelfde pagina, zonder medische gegevens. Er is niets echt verzonden.

**Deel 2, op productie (na de publicatie):**

1. Open de app van productie op de telefoon, zowel in de browser als vanaf het beginscherm. Open **Meldingen** en kies **Pushmeldingen inschakelen**. Sta meldingen toe.
2. **Verwacht:** *Browsertoestemming*, *Pushregistratie* en *Gekoppeld account* zijn in orde, en push is **actief**.
3. Kies **Testmelding sturen**.
4. **Verwacht:** de melding verschijnt. Herhaal met de app op de achtergrond en daarna afgesloten.

### D4 · Android-app met push (na de productiepublicatie)

De Android-app opent productie. Pushmeldingen werken alleen met de pushsleutels van productie. Voer deze proef daarom uit **na** de publicatie, met de gewone Android-app.

1. Open de Ploeg B-app op een Android-telefoon en log in.
2. Open **Meldingen**, kies **Pushmeldingen inschakelen**, sta meldingen toe en kies **Testmelding sturen**.
3. **Verwacht:** de melding verschijnt als melding van de **Ploeg B-app**, met het Ploeg B-icoon. De app geeft webmeldingen door; een eigen Firebase-project is niet nodig.
4. Herhaal met de app op de achtergrond en daarna helemaal afgesloten.
5. **Verwacht:** de melding komt in alle drie gevallen aan.

### D5 · Twee toestellen tegelijk

1. Log op twee toestellen in met twee verschillende testaccounts: supervisor en 2e man.
2. Open op beide toestellen **Mijn dienst** voor dezelfde dienst.
3. Wijzig op toestel 1 bij één collega de uren van een werkzaamheid, bijvoorbeeld van "8" naar "7,5".
4. **Verwacht:** toestel 2 toont de wijziging binnen 15 seconden.
5. Laat toestel 2 vijf minuten ongebruikt en herhaal stap 3.
6. **Verwacht:** de wijziging verschijnt binnen ongeveer een minuut.

### D6 · Bediening op een telefoon

1. Open **Mijn dienst** op de telefoon.
2. Draai het scherm naar liggend en terug.
3. **Verwacht:** niets valt buiten beeld, er is geen zijwaarts scrollen en er verdwijnt niets onder de camera-uitsparing.
4. Tik op een datumveld, bijvoorbeeld de datum in **Planning › Vakantieplanner**.
5. **Verwacht:** de cijfertoetsen verschijnen alleen bij de dag-, maand- of jaarvakjes. Met **‹ ›** en **Vandaag** kies je zonder typen.
6. Klap een medewerkerkaart open en vul uren in.
7. **Verwacht:** geen ongewenst toetsenbord bij het openen en het scherm springt niet.

## C. E-mail en rapporten

### E1 · Automatische rapportage (alleen productie)

Voer deze proef uit **na** de productiepublicatie.

1. Sluit op productie een dienst af via **Planning › Dienstcontrole › Dienst definitief afsluiten**, met de automatische rapportages aan.
2. **Verwacht:** een e-mail met een leesbare PDF-dagrapportage.
3. Op staging wordt de verzending alleen gesimuleerd: Testcentrum, *Automatische rapportagecontrole simuleren*.

### E2 · Afdrukken op papier

1. Druk de volgende vier schermen af op een echte printer, op A4. Kies op elk scherm de knop **PDF / Afdrukken** (of **PDF / afdrukken**) bovenaan en daarna in het afdrukvenster je printer:
   - **Planning › Ploegenrooster**;
   - **Personeelsplanning › Kwalificaties**;
   - **Personeelsplanning › Personeelsoverzicht**: kies eerst één medewerker;
   - **Personeelsplanning › Personeelsprognose**.
2. **Verwacht:** op papier zijn geen namen, kolommen of totalen afgesneden.

## D. Planning met echte gegevens

### P1 · Leidinggevende vervanging

1. Open **Personeelsplanning › Intelligente personeelsplanning** en kies drie opeenvolgende diensten.
2. Zet de supervisor:
   - in dienst 1 **volledig afwezig** (Ziek);
   - in dienst 2 **gedeeltelijk afwezig** (Te laat, 2 uur);
   - in dienst 3 **aanwezig**.
3. **Verwacht:**
   - alleen in dienst 1 krijgt de 2e man de leiding;
   - in dienst 2 houdt de supervisor de leiding;
   - in **Medewerkersaccounts › Details en rechten** van de 2e man veranderen de accountrechten niet.

### P2 · Gedeeltelijke beschikbaarheid

1. Open **Mijn dienst**, klap een medewerkerkaart open en vul **Te laat** met "2" uur in.
2. Doe hetzelfde bij een andere medewerker met **Ziek**, bij een derde met **Verlof** en bij een vierde met een tijdvak afwezig.
3. **Verwacht:**
   - de ingeklapte kaart toont *Gedeeltelijk · Te laat* en *… u niet verdeeld*;
   - de resturen gaan naar een onvervuld proces;
   - zonder ingevulde uren verschijnt een melding *uren ontbreken*.

### P3 · "Liever niet"

1. Open **Personeelsplanning › Kwalificaties** en zet bij twee operators een werkzaamheid op **Liever niet**.
2. Plan in **Intelligente personeelsplanning** vijf diensten na elkaar.
3. **Verwacht:** de twee operators worden afwisselend op die werkzaamheid ingezet, en alleen als het niet anders kan. De reden staat bij de toewijzing.

### P4 · Personeelsprognose

1. Open **Personeelsplanning › Personeelsprognose** en kies **Nieuwe prognose genereren**.
2. **Verwacht:** de kop toont *Actuele prognose* met tijd en jouw naam. Tekorten hebben een reden.
3. Open **Eerdere prognoses** en kies een eerdere versie.
4. **Verwacht:** de kop toont *Eerdere prognose*.
5. Kies **PDF / afdrukken**.
6. **Verwacht:** de afdruk is van precies die versie.
7. Kies **Terug naar actuele prognose**.

## E. Procesbeheer

### R1 · Startproces aanvullen

1. Open **Werkzaamheden › Procesbeheer**, tabblad **Overzicht**. Kies **Startproces Ploeg B laden** als die knop er staat.
2. Open het tabblad **Configuratiehulp** en loop de 6 stappen door.
3. Vul de echte waarden in:
   - autoclaaf: invoer, uitvoer en batchduur per installatie;
   - vloeibare invoer per bigbag;
   - batchduur van de mengtank;
   - jackering;
   - personeelsuren per stap.
4. **Verwacht:** de Configuratiehulp staat op **6/6 gereed** en op Overzicht staan geen meldingen *ontbreekt* meer.

### R2 · Order narekenen

1. Open **Werkzaamheden › Procesbeheer › Dagorder** en voer een bekende order uit de praktijk in. Kies **Berekenen**.
2. Kies **Hoe is dit berekend?**.
3. **Verwacht:** batches, machine-uren, personeelsuren en het schema komen overeen met de praktijk. Noteer afwijkingen precies, met getallen.

### R3 · Storing

1. Open **Werkzaamheden › Procesbeheer › Installaties** en kies bij een installatie **Storing melden**.
2. Vul als reden "Acceptatietest" in en als einddatum overmorgen.
3. **Verwacht:**
   - op **Overzicht** staat de installatie bij *Installaties en capaciteit* in het rood, met reden en einddatum;
   - de teller toont *1 in storing*;
   - na een toegepaste dagorder daalt de capaciteit van die stap;
   - op het **Supervisor-dashboard** staat de storing onder *Productie en installaties*.
4. Kies **Weer beschikbaar**.
5. **Verwacht:** alles herstelt.

## F. Herstel

### H1 · Herstel in een aparte database

1. Volg [BEDRIJFSHERSTEL.md](BEDRIJFSHERSTEL.md) met een R2-archief en een **aparte** testdatabase. Gebruik nooit de productiedatabase.
2. **Verwacht:**
   - diensten, vergrendelde diensten, documenten en toegang kloppen;
   - productiegegevens zijn niet geraakt.
3. Registreer de proef daarna in **Beheer & beveiliging › Beheerdersdashboard**, sectie *Onderhoud*, **Herstelproef registreren**. Vul **Datum van de proef** en **Verwijzing naar bewijs** in, vink aan en kies **Registreren**.

## G. Nieuw in P7

### N1 · Beheerdersdashboard

1. Open **Beheer & beveiliging › Beheerdersdashboard**.
2. Zet een waarschuwing op **In behandeling** en daarna op **Opgelost**.
3. Kies **Indeling aanpassen**. Vink bij één sectie *Tonen* uit en sla op. Kies daarna **Standaardindeling herstellen**.
4. **Verwacht:** status en indeling blijven bewaard na herladen.

### N2 · Applicatie-instellingen

1. Open **Beheer & beveiliging › Applicatie-instellingen** en zoek op "nachtdienst".
2. Vul bij **Nieuwe waarde** een andere eindtijd in en bij *Reden* "Acceptatietest". Kies **Opslaan**.
3. **Verwacht:**
   - de geschiedenis toont oud, nieuw, jouw naam en de reden;
   - **Planning › Ploegenrooster** gebruikt de nieuwe tijd.
4. Zet de instelling terug: vink het bevestigingsvakje aan en kies **Terugzetten naar standaard (…)**.

### N3 · Weergave licht en donker

1. Tik rechtsboven op je **initialen**. Kies bij *Weergave op dit apparaat* **Donker**.
2. Loop Mijn dienst, Supervisor-dashboard, Procesbeheer en Systeemstatus door.
3. Herhaal met **Licht** en **Systeem**, op telefoon en computer.
4. **Verwacht:** alle tekst is in beide stijlen goed leesbaar. Er zijn geen witte vlakken in donker.

### N4 · Handboeken publiceren en lezen

1. Open **Documentencentrum** en kies **Handboeken beheren**.
2. Lees per handboek de gewijzigde hoofdstukken na. Vink **Ik heb deze versie gecontroleerd** aan en kies **Publiceren**. Doe dit voor alle 7 handboeken.
3. **Verwacht:** de gepubliceerde versie is **1.1** (Procesbeheer **1.2**) en alle controles staan op geslaagd.
4. Kies **Gepubliceerde bestanden controleren**.
5. **Verwacht:** alles is volledig.
6. Log in met het supervisor-testaccount en open **Documentencentrum › Handboeken**.
7. **Verwacht:**
   - de supervisor ziet 5 handboeken: Supervisor, 2e man, Operator, Intelligente personeelsplanning en Procesbeheer;
   - Hoofdbeheerder en Technisch beheer zijn niet zichtbaar;
   - **Online lezen** en de PDF openen allebei.

### N5 · Accountpagina en persoonlijke uitzondering

1. Open **Beheer & beveiliging › Rollen & rechten**, sectie *Persoonlijke en tijdelijke uitzonderingen*.
2. Kies bij **Medewerker** het supervisor-testaccount, bij **Bevoegdheid** *Supervisor-dashboard bekijken* en bij **Actie** *Intrekken*. Kies **Uitzondering opslaan** en bevestig.
3. Open **Medewerkersaccounts** en kies bij dat account **Details en rechten**. Kies bij *Tonen* **Alleen uitzonderingen en tijdelijke** en dan **Filteren**.
4. **Verwacht:** *Supervisor-dashboard bekijken · Niet toegestaan · Persoonlijke uitzondering: ingetrokken*. Er staan nergens pincodes of codes op de pagina.
5. Ververs op een tweede toestel, ingelogd als die supervisor, het Supervisor-dashboard. Log niet opnieuw in.
6. **Verwacht:** het dashboard is niet meer bereikbaar.
7. Verwijder de uitzondering: **Actie** *Uitzondering verwijderen* en **Uitzondering opslaan**.
8. **Verwacht:** het dashboard werkt weer.

### N6 · Supervisor-dashboard tijdens een dienst

1. Log tijdens een lopende dienst in als supervisor en open **Mijn dienst**.
2. Zet één collega op **Ziek**, met 0 uur aanwezig. Zet een andere op **Te laat**, met 2 uur, en laat die verder aanwezig.
3. Open het **Supervisor-dashboard**.
4. **Verwacht bij *Bezetting van deze dienst*:** het juiste aantal aanwezig en 1 afwezig (Ziek). Bij *Gedeeltelijk beschikbaar* staat de collega die te laat is, met de juiste uren.
5. **Verwacht verder:**
   - *Beschikbare personeelsuren* klopt;
   - *Procesbezetting* toont per werkzaamheid *ingezet / minimaal*;
   - *Komende diensten* en *Afwezigheden (14 dagen)* kloppen met het rooster en de vakantieplanner.

### N7 · Systeemstatus en herstelproef

1. Open **Beheer & beveiliging › Systeemstatus** en kies **Controles uitvoeren**.
2. **Verwacht:**
   - de samenvatting telt *Actueel en geslaagd*, *Verouderd*, *Mislukt* en *Niet gemeten*;
   - de laatste automatische en handmatige back-up staan erbij.
3. Open **Beheerdersdashboard**, sectie *Onderhoud*, onderdeel **Herstelproef registreren**. Vul **Datum van de proef** in en bij **Verwijzing naar bewijs** bijvoorbeeld "Acceptatie N7". Vink aan dat de proef geslaagd is en geïsoleerd is uitgevoerd, en kies **Registreren**.
4. **Verwacht:** *Onderhoud* toont *Laatst geregistreerd* met jouw datum en naam. Een eventuele herinnering voor de herstelproef verdwijnt.

### N8 · Bediening met het toetsenbord

1. Open de testsite op een computer en klik één keer in de pagina.
2. Druk herhaaldelijk op **Tab**, en op **Shift+Tab** om terug te gaan. Doe dit door het menu, **Mijn dienst** en **Applicatie-instellingen**.
3. **Verwacht:**
   - een duidelijke groene focusrand laat steeds zien waar je bent;
   - knoppen werken met **Enter** of de spatiebalk;
   - tabellen die breder zijn dan het scherm kun je met de pijltjestoetsen scrollen.

---

## Afronden

1. Controleer in het Testcentrum dat alle 27 proeven een status hebben.
2. Download **Testrapport als PDF** voor je archief.
3. Is alles **Geslaagd**, behalve de proeven die alleen op productie kunnen (E1, D3 deel 2 en D4)? Dan kun je toestemming geven voor de productiepublicatie. Voer die drie proeven daarna op productie uit. Het plan staat in [PRODUCTIEVOORBEREIDING.md](PRODUCTIEVOORBEREIDING.md).
