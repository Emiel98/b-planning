# Handleiding voor supervisor en 2e man

Operators: zie [HANDLEIDING-OPERATOR.md](HANDLEIDING-OPERATOR.md). Hoofdbeheerder: zie [HANDLEIDING-HOOFDBEHEERDER.md](HANDLEIDING-HOOFDBEHEERDER.md). Achtergrond van de planner: [PLANNING.md](PLANNING.md). Wat elke rol standaard mag: [ROLLEN-EN-RECHTEN.md](ROLLEN-EN-RECHTEN.md).

**Belangrijk:** je operationele functie in de planning (supervisor, 2e man) staat los van je accountrechten. Als de 2e man een afwezige supervisor vervangt, krijgt hij daardoor geen extra rechten in de app. Wat je mag, bepaalt alleen de hoofdbeheerder.

## Wat je standaard ziet

### Supervisor

<!-- menu:supervisor -->
Standaard zichtbaar in het menu (de hoofdbeheerder kan dit per rol of per persoon aanpassen):

- **Planning**: Ploegenrooster, Vakantieplanner, Dienstcontrole, Dienstchecklists
- **Personeelsplanning**: Intelligente planning, Personeelsprognose, Operators beheren, Kwalificaties, Minimale bezetting, Medewerkeroverzicht
- **Uren & overzichten**: Weekoverzicht, Operatoruren, Uren per proces, Statistieken, Rapportages, Extern overwerk, Documentencentrum
- **Werkzaamheden**: Werkzaamheden beheren, Rekenmodule, Procesbeheer
- **Beheer & beveiliging**: Meldingen, Wijzigingslogboek, Herstelpunten, Automatische rapportages, Diensttijden, Gegevens & back-up, Versiegeschiedenis
- **Supervisor-dashboard**
<!-- /menu:supervisor -->

### 2e man

<!-- menu:second -->
Standaard zichtbaar in het menu (de hoofdbeheerder kan dit per rol of per persoon aanpassen):

- **Planning**: Ploegenrooster, Vakantieplanner, Dienstcontrole, Dienstchecklists
- **Personeelsplanning**: Intelligente planning, Personeelsprognose, Kwalificaties, Minimale bezetting
- **Uren & overzichten**: Weekoverzicht, Operatoruren, Uren per proces, Statistieken, Rapportages, Documentencentrum
- **Werkzaamheden**: Procesbeheer
- **Beheer & beveiliging**: Meldingen, Automatische rapportages, Diensttijden, Gegevens & back-up, Versiegeschiedenis
<!-- /menu:second -->

Een knop of menuonderdeel dat je niet ziet, heb je niet in je rechten. De server weigert dezelfde handeling ook via een directe link.

## Begin van de dienst

1. Open **Mijn dienst** en controleer datum en dienst.
2. Registreer per medewerker de aanwezigheid. Maak onderscheid tussen volledige afwezigheid (ziek, verlof, andere ploeg), gedeeltelijke afwezigheid met het aantal uren, en **te laat** met het aantal gemiste uren. Bevestig de werkelijk beschikbare uren.
3. Is de supervisor de hele dienst afwezig, dan neemt de 2e man de leiding automatisch over als dat in de planningsinstellingen aanstaat. Bij gedeeltelijke afwezigheid van de supervisor beslis je zelf wie de leiding heeft; de planner geeft dan een waarschuwing.
4. Wijzigingen worden tussentijds opgeslagen en met andere toestellen gesynchroniseerd. Krijg je een melding over een gelijktijdige wijziging, bekijk dan eerst wat je collega heeft ingevoerd.

## Intelligente planning

**Personeelsplanning → Intelligente planning.**

1. Kies de dag en **Planning genereren**.
2. Kies een variant: **Optimale bezetting**, **Eerlijke verdeling** (op basis van het aandeel uren in de afgelopen 30 dagen) of **Opleidingsgericht** (leerlingen met begeleiding).
3. Klap een medewerker open voor de uitleg: waarom die werkzaamheid (kwalificatie, minimale of gewenste bezetting, voorkeur, "liever niet", vastgezet, productieorder).
4. Bij een **tekort** staat de reden erbij, bijvoorbeeld "2 gekwalificeerd afwezig" of "niemand is zelfstandig gekwalificeerd".
5. Wil je een keuze vastleggen, gebruik dan **Vastzetten en opnieuw berekenen**. Een vaste keuze geldt tot je de datum wijzigt of de pagina opnieuw laadt.
6. Bij ziekte of verlof maakt **Herverdelingsvoorstel** een voorstel. Niets wordt overgenomen zonder jouw akkoord.
7. Neem het voorstel alleen over als de dienst open is en de uren kloppen. Een afgesloten dienst wordt nooit automatisch gewijzigd.

Uren zijn geen tijdschema: de planner geeft per persoon uren per werkzaamheid, geen begintijden. Pauze en schoonmaak tellen één keer. Een leerling telt nooit als zelfstandige bezetting.

## Personeelsprognose

**Personeelsplanning → Personeelsprognose.**

- Kies **Huidige cyclus** (6 diensten in 10 dagen) of 7, 14, 30, 60 of 90 kalenderdagen. Vrije dagen staan erin als Vrij.
- **Nieuwe prognose genereren** slaat de prognose op met jouw naam en tijdstip. Bestaande prognoses veranderen niet vanzelf als er gegevens wijzigen.
- **Eerdere prognoses** toont de laatste 20. Een oudere prognose is alleen ter inzage; **Terug naar actuele prognose** brengt je terug.
- **PDF / afdrukken** drukt de getoonde versie af.

Bekijken, genereren en afdrukken zijn drie afzonderlijke rechten.

## Kwalificaties, voorkeuren en bezetting

- **Kwalificaties**: per medewerker per werkzaamheid Zelfstandig, In opleiding of Niet inzetbaar. Alleen zelfstandige kwalificaties tellen als capaciteit.
- **Voorkeursvolgorde** (bij een zelfstandige kwalificatie, via **Per operator**): een vaste voorkeur 1 t/m 5, **Liever niet**, of een tijdelijke keuze met begin- en einddatum. Bij "liever niet" krijgt degene die de werkzaamheid de afgelopen 30 dagen het minst deed hem als eerste.
- **Minimale bezetting**: minimum en gewenst aantal per dienst, prioriteit, en waar toegestaan een maximum of een tijdelijke afwijking met reden en einddatum.

Instellingen die de planner beïnvloeden (functiegrenzen, combineerbaarheid, leidinggevende uren, bezettingsplafonds) wijzig je alleen als de hoofdbeheerder je dat recht heeft gegeven.

## Procesplanning en storingen

**Werkzaamheden → Procesbeheer** of de knop **Procesplanning voor deze dag** in de intelligente planning. Op **Dagorder** vul je per product de route en hoeveelheid in, eventueel optionele stappen overslaan en beschikbare voorraad. **Berekenen** toont per stap batches, machine-uren, personeelsuren, knelpunt en doorlooptijd, en welke gegevens nog ontbreken. **Toepassen op personeelsplanning** (supervisor) zet de personeelsuren in de planning van die dag; genereer daarna planning of prognose opnieuw. Bij **Installaties** meld je een **storing** met reden en eventueel einddatum, en hef je die weer op. De processtappen zelf, routes, producten en eenheden beheert de hoofdbeheerder. Zie [PROCESBEHEER.md](PROCESBEHEER.md).

## Diensttaken en checklists

**Planning → Dienstchecklists** en de diensttaken bij de dienst. Staan er na de ingestelde tijd nog taken open, dan krijgen supervisor en 2e man een herinnering in Meldingen en als pushmelding.

## Dienstcontrole en afsluiten

1. **Planning → Dienstcontrole**: controleer per medewerker uren, pauze, schoonmaak en overwerk, en de openstaande diensttaken.
2. **Dienst definitief afsluiten** na controle. Een afgesloten dienst is beschermd tegen wijzigingen, ook tegen automatische planningsvoorstellen.
3. Correctie nodig? **Dienst heropenen** vereist een concrete reden. Corrigeer, controleer de historie en sluit opnieuw af.

Automatische rapportages per dag, cyclus en maand worden pas verstuurd als alle diensten in de periode definitief zijn afgesloten en de controle slaagt.

## Vakantie, extern overwerk en rapporten

- **Vakantieplanner**: verlof plannen en intrekken; de bijbehorende dienstregels worden meegenomen. Gedeeltelijk verlof kan met uren.
- **Extern overwerk** (Uren & overzichten): registraties van werk bij andere ploegen. Telt apart en niet mee in de reguliere uren.
- **Rapportages**: kies periode en onderdelen, controleer het afdrukvoorbeeld. Een ontbrekende afdrukknop betekent een ontbrekend afdrukrecht.

## Bij problemen

| Melding | Betekenis |
|---|---|
| Geen toegang / knop ontbreekt | Recht ontbreekt. Vraag de hoofdbeheerder. |
| Gegevens gewijzigd, open opnieuw | Iemand anders sloeg intussen iets op. Open opnieuw en controleer. |
| Dienst is gesloten | Heropen met reden als je dat recht hebt. |
| Dagelijkse limiet database | De Cloudflare-database heeft zijn daglimiet bereikt. Probeer later opnieuw en meld het aan de hoofdbeheerder. |
