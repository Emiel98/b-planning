---
title: Handboek voor supervisors
subtitle: Dienst leiden, registreren, controleren en afsluiten
version: 1.1
published: 2026-12-16
updated: 2026-12-17
audience: supervisor
order: 2
---

## Over dit handboek

Dit handboek is voor de supervisor van ploeg B. Je leest hoe je de dienst voorbereidt, de aanwezigheid en werkzaamheden registreert, de dienst controleert en definitief afsluit. Ook lees je hoe je vakanties inplant, operators en kwalificaties beheert en rapportages maakt.

De intelligente personeelsplanning en de personeelsprognose hebben een eigen handboek: *Intelligente personeelsplanning*. Procesbeheer staat in het handboek *Procesbeheer en productieplanning*.

> **Tip:** Oranje kaders met een nummer op de schermafdrukken wijzen de knoppen aan die in de tekst met hetzelfde nummer worden genoemd.

### Jouw menu

Standaard zie je het volgende menu. Deze lijst wordt automatisch uit de app bijgewerkt:

<!-- menu:supervisor -->
Standaard zichtbaar in het menu (de hoofdbeheerder kan dit per rol of per persoon aanpassen):

- **Planning**: Ploegenrooster, Vakantieplanner, Dienstcontrole, Dienstchecklists
- **Personeelsplanning**: Intelligente planning, Personeelsprognose, Operators beheren, Kwalificaties, Minimale bezetting, Medewerkeroverzicht
- **Uren & overzichten**: Weekoverzicht, Operatoruren, Uren per proces, Statistieken, Rapportages, Extern overwerk, Documentencentrum
- **Werkzaamheden**: Werkzaamheden beheren, Rekenmodule, Procesbeheer
- **Beheer & beveiliging**: Back-up & herstel, Wijzigingslogboek, Meldingen, Automatische rapportages, Diensttijden, Versiegeschiedenis
- **Supervisor-dashboard**
<!-- /menu:supervisor -->

### Jouw rechten

De hoofdbeheerder bepaalt per rol en soms per persoon welke rechten je hebt. Standaard mag een supervisor de dienst bekijken, bewerken, afsluiten en heropenen. Daarnaast plant hij vakanties in, beheert hij operators en kwalificaties en maakt hij rapportages.

Gevoelige instellingen hebt je standaard **niet**. Dat zijn onder meer leidinggevende uren, combineerbaarheid, functiegrenzen, bezettingsplafonds en het verwijderen van operators. Ontbreekt een knop, dan heb je het recht niet. De server weigert dezelfde handeling ook via een directe link.

## Je dag beginnen: het supervisor-dashboard

**Waar:** [[Supervisor-dashboard]].

![[sv-dashboard|Het supervisor-dashboard: (1) bezetting van deze dienst, (2) procesbezetting, en (3) productie en installaties]]

Het dashboard toont alle aandachtspunten van je ploeg op één plek:

- **Volgende dienst** of de lopende dienst, met datum, begin- en eindtijd;
- tegels voor **bezetting**, **dienstregistratie**, **openstaande taken**, **actuele systeemfouten**, **openstaande leesbevestigingen**, **tekorten in de komende 14 dagen**, **beschikbare personeelsuren**, **afwezig in deze dienst** en **installaties in storing**. Klik op een tegel om naar het bijbehorende scherm te gaan;
- **Bezetting van deze dienst (1)**: hoeveel collega's aanwezig, afwezig (met reden) en gedeeltelijk beschikbaar zijn, en het totaal aan beschikbare uren. Dit komt uit de dienstregistratie; vóór de dienst begint staat hier nog niets;
- **Procesbezetting (2)**: per werkzaamheid de minimale bezetting. Tijdens de dienst zie je ernaast hoeveel collega's erop zijn ingezet en of er een tekort is;
- **Productie en installaties (3)**: installaties in storing (met reden en einddatum) en het knelpunt van de toegepaste dagorder. Alleen zichtbaar als procesbeheer aanstaat en je het recht *Procesbeheer bekijken* hebt;
- **Komende diensten**, **Afwezigheden (14 dagen)** en je **ongelezen meldingen**;
- de **personeelsprognose** van de huidige cyclus. De stippellijn is de norm. Een kolom onder de lijn betekent een mogelijk tekort;
- het **actiecentrum** met wat er nu aandacht vraagt;
- **Dashboard aanpassen**: kies welke tegels je ziet en in welke volgorde.

Je ziet alleen gegevens waarvoor je rechten hebt. Ongelezen meldingen zijn altijd alleen je eigen meldingen.

Een streepje (—) betekent onbekend of geen toegang. Het is dus niet hetzelfde als nul.

## Mijn dienst: registreren

**Waar:** [[Mijn dienst]].

![[sv-dienst|Mijn dienst: (1) terug naar nu, (2) dagrapportage en (3) naar de dienstcontrole]]

1. Controleer de datum en de dienst. Met de pijltjes kies je een andere dag; met **Nu (1)** ga je terug naar de huidige dienst.
2. De kop toont de dienst, de diensttijden en hoe lang het nog duurt tot de volgende dienst.
3. Onder de kop staan het aantal collega's, de aanwezige uren, de procesuren en het aantal onvolledige registraties.
4. Met **Dagrapportage / PDF (2)** of **Cyclusrapport / PDF** maak je een afdruk. Met **Dienstcontrole (3)** ga je naar de controle.

### Aanwezigheid en werkzaamheden invullen

![[sv-dienst-invoer|Bezetting & werkzaamheden: (1) planning genereren, (2) een operator openklappen]]

Per operator staat een kaart. Ook ingeklapt zie je in één oogopslag:

- de leidinggevende functie van die dag (**Supervisor** of **2e man**, donker label);
- de status: groen *Aanwezig*, geel *Gedeeltelijk* of *Nog invullen*, rood bij volledige afwezigheid (met de reden);
- de werkzaamheden met hun uren, in de kleur van de werkzaamheid;
- of alle uren zijn verdeeld: *Uren verantwoord*, *… u niet verdeeld* of *… u te veel*.

Klap een kaart open **(2)** om te registreren:

1. **Operator** en **Aanwezig (u)**: het aantal uur dat de operator er was.
2. **Aanwezigheidsstatus**: Aanwezig, Ziek, Verlof, Overig afwezig, NOKD, Te laat, Opleiding of Andere ploeg.
   - Bij volledige afwezigheid zet je de status en de uren afwezig.
   - Bij gedeeltelijke afwezigheid vul je de gewerkte uren in bij **Aanwezig** en de afwezige uren bij de status.
   - Bij **Te laat** vul je het aantal gemiste uren in.
3. **Werkzaamheden**: kies per regel de werkzaamheid en de procesuren. Met **+ Werkzaamheid toevoegen** voeg je een regel toe. Met **Resturen toevoegen** vul je de nog niet verdeelde uren automatisch aan. Met de pijltjes en de greep verander je de volgorde.
4. Onderaan de kaart zie je of alle gewerkte uren zijn verantwoord, bijvoorbeeld *8 / 8 u werkzaamheden*.

Onder de kaarten:

- **+ Overwerker andere ploeg**: iemand van een andere ploeg die bij ploeg B meewerkt;
- **+ Operator toevoegen**;
- **Vorige vergelijkbare dienst kopiëren** neemt de bezetting van de vorige gelijke dienst over als startpunt;
- **Bijzonderheden voor deze dienst**: een vrije notitie voor de overdracht. Zet hier geen medische gegevens in.

Met **Planning genereren (1)** maakt de intelligente planning een voorstel voor deze dienst. Zie het handboek *Intelligente personeelsplanning*. Je neemt een voorstel pas over na jouw controle.

Is er iets veranderd, bijvoorbeeld omdat iemand ziek is geworden? Kies bovenaan in *Planning genereren* **Opnieuw indelen** in plaats van *Aanvullen*. De werkzaamheden van iedereen die volledig aanwezig is, worden dan opnieuw verdeeld. Afwezigheid, gedeeltelijke inzet, hulp uit een andere dienst en overwerk blijven staan. Vink de bevestiging aan en kies **Opnieuw indelen**; publiceer daarna met **Dienst opslaan**.

> **Goed om te weten:** Werken twee mensen tegelijk in dezelfde dienst, dan zie je elkaars wijzigingen binnen enkele seconden. Jullie werken in één gedeeld concept; wat je zelf aan een operator wijzigt, wordt niet door je collega overschreven. Typ je in een veld, dan verschijnt de wijziging van je collega zodra je het veld verlaat.

### Verlof uit de Vakantieplanner

Verlof dat via de **Vakantieplanner** is ingepland, staat in de dienst met de melding *Verlof via Vakantieplanner*. In de dienst kun je dat verlof niet weghalen of wijzigen. Pas het aan in **Vakantie → Ingeplande vakanties → Aanpassen**: wijzig de periode of de uren, of vink diensten uit waarop de medewerker toch werkt. Vink je een dienst midden in de periode uit, dan wordt de vakantie automatisch gesplitst in twee periodes.

### Roostervrij melden

Werkt een medewerker een dienst niet omdat hij die dienst niet is ingeroosterd (bijvoorbeeld de laatste nachtdienst van het blok), meld hem dan **Roostervrij** bovenaan *Bezetting & werkzaamheden*: kies de medewerker en tik op **Roostervrij melden**. Dat geldt alleen voor die ene dienst. Kies voor een andere datum eerst die dienst.

- Roostervrij is geen afwezigheid: het telt niet als ziekte, verlof of overig afwezig.
- De planning, de personeelsprognose, de dienstcontrole en de rapportages rekenen die dienst niet op deze medewerker.
- Vult iemand toch uren in, dan telt hij gewoon mee; de melding toont dan *heeft uren, telt mee*.
- Met **×** zet je de medewerker weer in het rooster.

**Vaste roostervrije diensten.** Werkt iemand vast een bepaalde dienst niet, bijvoorbeeld elke laatste nachtdienst van het blok, stel dat dan één keer in bij **Operators beheren → Bewerken → Vaste roostervrije diensten**: kies *Eerste*, *Laatste* of *Elke*, de dienst en de periode, en tik op **Vaste dienst toevoegen**. Je ziet direct de komende roostervrije diensten. In de dienst staat zo iemand met *vast* in het blok Roostervrij; met **×** zet je hem voor die ene keer toch in het rooster. Met **Beëindigen** stopt de regel vanaf vandaag; eerdere diensten blijven zoals ze waren.

Je hebt hiervoor het recht *Roostervrije diensten van medewerkers instellen* nodig (Rollen & rechten, groep Intelligente planning en prognose). Supervisors hebben dit standaard.

### Als de supervisor afwezig is

Is de supervisor de hele dienst afwezig? Dan neemt de **2e man** de leiding over, als dat in de planningsinstellingen aanstaat. Bij gedeeltelijke afwezigheid beslis je zelf wie de leiding heeft; de planner geeft dan een waarschuwing. Een operationele vervanging geeft de 2e man **geen** extra accountrechten.

## Dienstcontrole en definitief afsluiten

**Waar:** [[Planning > Dienstcontrole]].

![[sv-controle|Dienstcontrole per dienst: (1) dienst openen en (2) wat er nog moet gebeuren]]

De dienstcontrole toont per dienst of alle actieve operators en hun uren compleet zijn:

| Kleur | Betekenis |
|---|---|
| Rood | Geen invoer |
| Geel | Aanvullen: er ontbreekt nog iets |
| Groen | Compleet of definitief afgesloten |
| Grijs | Dienst nog niet gestart |

1. Klik bij een dienst op **Wat moet er nog gebeuren? (2)**. Je ziet precies welke operators nog niet zijn ingepland of welke uren ontbreken.
2. Met **Open dienst (1)** ga je naar de registratie om aan te vullen.
3. Met **Checklist** zie je de openstaande diensttaken. **Historie** toont alle wijzigingen van deze dienst.
4. Is alles compleet? Kies **Dienst definitief afsluiten**. Een afgesloten dienst is beschermd tegen wijzigingen, ook tegen automatische voorstellen.
5. Moet er toch iets worden gecorrigeerd? Kies **Dienst heropenen** en geef een concrete reden op. Corrigeer, controleer de historie en sluit opnieuw af.

> **Let op:** Automatische dag-, cyclus- en maandrapportages worden pas verstuurd als alle diensten in die periode definitief zijn afgesloten en de controle slaagt.

## Dienstchecklists en diensttaken

**Waar:** [[Planning > Dienstchecklists]].

![[sv-checklists|Dienstchecklist: (1) standaardtaken en (2) instellingen]]

- **Diensttaken**: de taken van de gekozen dienst. Filter op Alle taken, Openstaand of Afgerond.
- **Standaardtaken (1)**: terugkerende taken die automatisch bij iedere dienst (of bij bepaalde diensten) worden aangemaakt.
- **Instellingen (2)**: onder meer wanneer een herinnering wordt verstuurd voor taken die nog openstaan.

Staan er na de ingestelde tijd nog taken open, dan krijgen de supervisor en de 2e man een herinnering in [[Meldingen]] en als pushmelding.

## Ploegenrooster en vakantieplanner

**Waar:** [[Planning > Ploegenrooster]] en [[Planning > Vakantieplanner]].

![[sv-rooster|Het ploegenrooster per jaar]]

Het rooster toont per dag de dienst (O, M, N, V) volgens de vaste cyclus van 2-2-2-4.

![[sv-vakantie|Vakantie inplannen: (1) operator, (2) begindatum, (3) einddatum en (4) toevoegen]]

### Vakantie inplannen

1. Kies bij **Actieve operator (1)** de medewerker.
2. Vul de **Begindatum (2)** en de **Einddatum (inclusief) (3)** in.
3. Kies de **verlofuren per ingeroosterde dienst** (8 uur voor een hele dienst, of minder voor gedeeltelijk verlof).
4. Kies **Vakantie toevoegen (4)**.

Alleen dagen waarop ploeg B dienst heeft, worden meegenomen. Vrije dagen blijven vrij. Een bestaande registratie van deze collega wordt nooit overschreven.

In de lijst **Ingeplande vakanties** staan eerst de lopende en geplande vakanties, op datum. Daarna komen de afgelopen vakanties. Elke regel heeft een status: *Lopend*, *Gepland* of *Afgelopen*. Valt een vakantie in een ander jaar, dan staat het jaartal erbij. Met **Intrekken** bij een ingeplande vakantie haal je die weer weg. Met **PDF / Afdrukken** maak je een vakantieoverzicht per medewerker en periode.

## Operators beheren

**Waar:** [[Personeelsplanning > Operators beheren]].

![[sv-medewerkers|Operators beheren: (1) collega toevoegen, (2) bewerken en (3) maandoverzicht]]

Iedere operator heeft een kaart met rol, status, vaste werkzaamheid en de datum in dienst.

1. **Collega toevoegen (1)**: naam, vaste werkzaamheid en datum in dienst.
2. **Bewerken (2)** opent het bewerkvenster (zie hieronder).
3. **Maandoverzicht (3)**: de uren van deze operator per maand.

![[sv-medewerker-bewerken|Het bewerkvenster van een operator]]

In het bewerkvenster wijzig je de gegevens, de vaste werkzaamheid en de periode in dienst. Je kunt de operator ook op niet actief zetten. Bij uitschakelen wordt het account van de operator direct geblokkeerd en worden open sessies ingetrokken. Historische registraties blijven bewaard.

> **Let op:** Gebruik nooit twee keer dezelfde naam voor verschillende medewerkers. Het jaaroverzicht blokkeert dan, omdat uren niet eenduidig zijn toe te wijzen.

## Kwalificaties

**Waar:** [[Personeelsplanning > Kwalificaties]].

![[sv-kwalificaties|Kwalificaties: (1) toevoegen, (2) de matrix en (3) opslaan]]

Per operator en werkzaamheid leg je het niveau vast:

| Niveau | Betekenis voor de planning |
|---|---|
| Zelfstandig | Telt als volledige capaciteit |
| In opleiding | Telt **niet** als zelfstandige bezetting; vraagt begeleiding |
| Vervanger | Inzetbaar als vervanging |
| Nog niet inzetbaar | Wordt niet ingepland |

1. **Kwalificaties toevoegen (1)**: kies operator, werkzaamheid, niveau en datum.
2. Met **Per operator** zie je alles van één persoon, inclusief de **voorkeursvolgorde** (voorkeur 1 t/m 5, Liever niet, of een tijdelijke keuze).
3. De **Kwalificatiematrix (2)** toont alle operators tegen alle werkzaamheden.
4. Gebruik de filters op operator, werkzaamheid en niveau. Kies **Wijzigingen opslaan (3)** na het wijzigen.

## Minimale bezetting

**Waar:** [[Personeelsplanning > Minimale bezetting]].

![[sv-minimum|Minimale bezetting per werkzaamheid en dienst; (1) instellen]]

Per werkzaamheid zie je per dienst (ochtend, middag, nacht) het minimum en het gewenste aantal, de prioriteit, wie er is ingepland en de status. Met **Instellen (1)** wijzig je de waarden, voor zover je daar het recht voor hebt. Een tijdelijke afwijking geldt voor een periode, met een reden en een einddatum.

## Overzichten: week, operatoruren, uren per proces en statistieken

![[sv-week|Weekoverzicht: opgeslagen werkzaamheden en uren van maandag tot zondag]]

- [[Uren & overzichten > Weekoverzicht]]: per dag de dienst, het aantal aanwezigen en de uren. Nachtdiensten tellen op de startdatum.

![[sv-uren|Operatoruren per maand: (1) PDF en (2) CSV-export]]

- [[Uren & overzichten > Operatoruren]]: per operator de aanwezigheid, procesuren, overwerk, extern overwerk, verlof, ziekte, overig afwezig, opleiding en andere ploeg. Maak een **PDF / Afdrukken (1)** of **Exporteer CSV (2)** voor verdere verwerking.

![[sv-processen|Uren per proces: (1) werkvraag aanpassen]]

- [[Uren & overzichten > Uren per proces]]: de benodigde uren uit de rekenmodule tegenover de geregistreerde procesuren. Met **Werkvraag aanpassen (1)** pas je de vraag van de maand aan.

![[sv-statistieken|Statistieken van de maand]]

- [[Uren & overzichten > Statistieken]]: uren per proces, afwezigheid en het aantal ingevulde diensten. De statistieken zijn gebaseerd op de ingevoerde diensten. Ze zijn geen medisch verzuimbeheer.

## Rapportages en automatische rapportages

**Waar:** [[Uren & overzichten > Rapportages]].

![[sv-rapportage|Rapportages: (1) rapport samenstellen en (2) maandrapport als Excel]]

1. Kies het jaar, de periode of de datum.
2. Kies bij **Wat wil je afdrukken?** het rapportonderdeel: dagrapportage, cyclus, maand, statistieken, vakanties, operatoruren of rooster.
3. Kies **Rapport samenstellen / PDF (1)** en controleer het afdrukvoorbeeld. **Maandrapport als Excel (2)** maakt een spreadsheet.
4. Met **Maand controleren** zie je vóór het afdrukken of er diensten onvolledig zijn. Gelijke punten worden samengevoegd, met de datums eronder, bijvoorbeeld *Dienst is nog niet definitief afgesloten · 11×*.
5. Voor een vakantie-PDF kies je bovenaan bij **Filters voor de vakantie-PDF** de medewerker en de periode.

Een ontbrekende afdrukknop betekent dat je het afdrukrecht niet hebt.

![[sv-rapportmail|Automatische rapportages]]

Bij [[Beheer & beveiliging > Automatische rapportages]] staan de instellingen voor automatisch verzonden rapportages: ontvanger, welke rapporten (dag, cyclus, maand), inhoud, waarschuwingen bij onvolledige planning en het tijdstip na de laatste dienst. Onvolledige rapportages blijven geblokkeerd tot de diensten compleet en afgesloten zijn.

## Extern overwerk

**Waar:** [[Uren & overzichten > Extern overwerk]].

![[sv-extern|Extern overwerk registreren: (1) opslaan]]

Extern overwerk zijn uren die een medewerker bij een **andere ploeg** (A, C, D of E) werkt, ook op roostervrije dagen. Deze uren tellen apart en niet mee in de reguliere uren van ploeg B.

1. Kies de **Medewerker**, de **Datum** (de dag waarop het werk begon) en de **Andere ploeg**.
2. Vul de **begin- en eindtijd** en de **pauze (minuten)** in. Een eindtijd vóór de begintijd telt als dienst over middernacht.
3. Voeg eventueel een opmerking toe en kies **Registratie opslaan (1)**.
4. Bovenaan maak je een PDF, Excel- of CSV-bestand per medewerker of voor iedereen.

## Werkzaamheden, back-ups, wijzigingslogboek en meldingen

![[sv-werkzaamheden|Werkzaamheden beheren]]

- [[Werkzaamheden > Werkzaamheden beheren]]: de lijst met werkzaamheden, met standaarduren voor handmatige registratie en, als je het recht hebt, de instellingen voor de intelligente planning. Pauze staat standaard op 0,5 uur en schoonmaak op 1 uur.

![[sv-backups|Back-up & herstel]]

- [[Beheer & beveiliging > Back-up & herstel]]: elke dag om 02:00 UTC wordt automatisch een herstelpunt gemaakt. Met **Nu herstelpunt maken** maak je er direct een, bijvoorbeeld vóór een grote wijziging. Terugzetten doet de hoofdbeheerder.

![[sv-wijzigingen|Wijzigingslogboek]]

- [[Beheer & beveiliging > Wijzigingslogboek]]: wie wat wanneer heeft gewijzigd, afgesloten of heropend. Filter op periode, persoon, dienst en actie. Het logboek is alleen-lezen.

![[sv-meldingen|Meldingen]]

- [[Meldingen]]: berichten en pushmeldingen. Met het recht *meldingen versturen* stuur je een bericht naar één of alle actieve medewerkers. Gebruik dit nooit voor medische of andere gevoelige informatie.

## Documentencentrum beheren

**Waar:** [[Documentencentrum]].

![[sv-documenten|Documentencentrum: (1) document toevoegen]]

1. Kies **Document toevoegen (1)**.
2. Vul de titel in en kies de categorie en de doelgroep (supervisor, 2e man, operator).
3. Vink **Leesbevestiging verplicht** aan als iedereen moet bevestigen dat hij het heeft gelezen.
4. Kies het bestand (PDF, DOCX of XLSX, maximaal 10 MB) en sla op.
5. Bij een bestaand document voeg je met **Nieuwe versie** een nieuwe versie toe. Vorige versies en leesbevestigingen blijven bewaard. Een nieuwe versie vraagt een nieuwe leesbevestiging.
6. Met **Archiveren** haal je een document uit de lijst van medewerkers. Definitief verwijderen kan alleen de hoofdbeheerder.

De categorie **Handboeken** wordt alleen gevuld door de hoofdbeheerder, via de publicatie van handboeken. Je kunt daar zelf geen bestanden in zetten.

## Foutmeldingen en waarschuwingen

| Melding | Betekenis | Wat je doet |
|---|---|---|
| Geen toegang / knop ontbreekt | Het recht ontbreekt | Vraag de hoofdbeheerder |
| Gegevens gewijzigd, open opnieuw (conflict) | Iemand anders sloeg intussen iets op | Open opnieuw, bekijk de wijziging en voer de jouwe daarna opnieuw in |
| Dienst definitief afgesloten. Heropen deze eerst als Supervisor | De dienst is afgesloten | Heropen met een reden als je dat recht hebt |
| Opslaan bezig, probeer opnieuw | Er loopt nog een opslag | Wacht een paar seconden |
| De D1-daglimiet is bereikt | De database van Cloudflare heeft zijn daglimiet bereikt | Probeer later opnieuw en controleer of je wijziging is opgeslagen; meld het aan de hoofdbeheerder |
| Er is een serverfout opgetreden. Referentie: … | Technische fout | Noteer de referentie en meld die aan de hoofdbeheerder |

## Veelgestelde vragen

**Moet ik de dienst afsluiten als een operator nog uren mist?** Nee. Vul eerst aan tot de controle groen is, dan pas afsluiten.

**Kan ik een afgesloten dienst wijzigen?** Alleen na heropenen met een reden. Dat wordt vastgelegd in de historie.

**Waarom staat een leerling niet als bezetting?** Een kwalificatie *In opleiding* telt niet als zelfstandige capaciteit.

**Wat doe ik bij een storing van een installatie?** Meld die in Procesbeheer bij Installaties (zie het handboek *Procesbeheer en productieplanning*) en genereer de planning opnieuw.

**Een operator ziet zijn dienst niet.** Controleer of de dienst is geregistreerd en of de operator actief is en een account heeft.

## Probleemoplossing

| Probleem | Oplossing |
|---|---|
| Een registratie lijkt verdwenen | Controleer de datum en de **Historie** van de dienst en het wijzigingslogboek. Neem contact op met de hoofdbeheerder voor herstel vanuit een herstelpunt. |
| Het voorstel van de planner past niet | Zet de juiste keuzes vast en bereken opnieuw, of pas het voorstel handmatig aan. De supervisor beslist. |
| Een rapportage wordt niet verstuurd | Controleer of alle diensten van de periode compleet en afgesloten zijn (Maand controleren). |
| Synchronisatie gepauzeerd | Het scherm verversen in rust is tijdelijk gepauzeerd. Je gegevens worden opgeslagen zodra je opslaat; vernieuw de pagina als het blijft staan. |
