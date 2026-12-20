# Van productieorder tot dienstvoorstel

[Rolhandleidingen](GEBRUIK.md) · [Acceptatieproeven](ACCEPTATIE.md)

## Werkwijze

1. Controleer in **Werkzaamheden beheren** de handmatige standaarduren, de kwalificatieplicht en de inzetbaarheid per functie. Gebruik **Minimale bezetting** voor minimum, gewenste bezetting en prioriteit. Controleer ook de bovengrens. Die telt unieke personen in de dienst, ook als zij elkaar aflossen.
2. Controleer bij **Kwalificaties → Per operator** of iemand zelfstandig werkt, in opleiding is of uitgesloten is. Een leerling telt niet als zelfstandige capaciteit. Bevestig begeleiding vóór uitvoering. Bij **Voorkeursvolgorde** weegt rang 1 het zwaarst. De oude ster komt overeen met 3. Een tijdelijke afwijking geldt inclusief einddatum. Liever vermijden blijft een voorkeur.
3. Controleer **Intelligente personeelsplanning → Planningsinstellingen**. De supervisor blijft verantwoordelijk voor de hele dienst. De gewenste en minimaal beschermde uren zijn gereserveerde tijd. Controleer bij volledige afwezigheid de 2e man, bij gedeeltelijke afwezigheid de handmatige beoordeling en bij terugkeer de oorspronkelijke functie.
4. Kies de dienstdatum en open **Productieplanning**. Controleer beschikbare installaties en productinstellingen. Gebruik in de testomgeving fictieve hoeveelheden en voorraden. Begin bij de gewenste opbrengst. Controleer per stap de benodigde hoeveelheid, batches, capaciteit en operatoruren. Bekijk de waarschuwingen voordat je de vraag overneemt.
5. Genereer een voorstel. Vergelijk de gevraagde procesuren met de inzetbare uren per persoon. Beoordeel tekorten, begeleiding, uitval en resturen. Neem een voorstel pas over na beoordeling. Bepaal de werkvolgorde en de aflossing zelf.
6. Maak bij een gewijzigde situatie een nieuwe **Personeelsprognose**. Vergelijk een opgeslagen prognose met de nieuwe berekening op dezelfde data. Zeven dagen omvatten zeven kalenderdagen inclusief vrije dagen. Controleer voor afdrukken de periode, de medewerker die genereerde en het tijdstip.

## De cijfers begrijpen

- Handmatige standaarduren vullen een registratie in. Intelligente uren bepalen de inzet per persoon. De order levert de totale productievraag. Een order van tien procesuren vraagt bij maximaal vier uur per persoon minstens drie inzetbare personen. Gevraagde minima en beschikbare tijd kunnen dit aantal verhogen.
- Acht uur aanwezigheid zonder afwijkende instellingen geeft na een half uur pauze en één uur schoonmaak maximaal 6,5 uur voor ander werk. Verreken reeds ingevulde uren één keer. Trek daarnaast gereserveerde leiding af waar die van toepassing is.
- Een combinatie is gericht. Toestemming voor een neventaak werkt niet automatisch andersom. Een neventaak tijdens leiding creëert geen extra gewerkte uren of procescapaciteit.
- Alleen bij tekort benut beschikbare reserve. De planner zoekt geen gegarandeerd optimale herschikking. Een tijdelijke bezettingsafwijking heeft één venster per taak, een reden en een einddatum. Controleer de gekozen dienst en beoordeel ongedekte vraag bij uitschakeling.
- Vier ondeelbare batches van vijf uur passen niet op drie tanks die ieder acht uur beschikbaar zijn. Verdeelbare centrifugecapaciteit volgt een andere berekening. De minimale doorlooptijd is een ondergrens. Controleer wachttijd, omstellingen en afhankelijkheden apart. De huidige processtappen zijn Autoclaven, Centrifuges, Mengtanks en Jackering.

## Rechten voor de hoofdbeheerder

De matrix onder **Rollen & rechten** toont de actieve rolrechten. Controleer daarnaast persoonlijke uitzonderingen en tijdelijk toegekende functies. De tabel beschrijft de belangrijkste voorwaarden voor de gewijzigde onderdelen.

| Handeling | Benodigde bevoegdheden |
|---|---|
| Brongegevens van de planner | dienst.bekijken, operators.bekijken, vakantie.alle_bekijken, kwalificaties.bekijken, operators.minimum_bekijken en werkzaamheden.bekijken |
| Dagvoorstel | Bronrechten en planning.intelligent. Voor genereren, toepassen en afdrukken gelden planning.genereren, planning.toepassen en planning.afdrukken. Dienstwijzigingen vereisen dienst.bewerken |
| Prognose | Bronrechten en planning.prognose. Afzonderlijk planning.prognose_genereren en planning.prognose_afdrukken |
| Leiding, functiegrenzen en combinaties | planning.leidinggevende_instellingen, planning.functiebeperkingen en planning.combineerbaarheid |
| Bezetting | operators.minimum, operators.gewenst en operators.prioriteit per veld. Voor plafonds en afwijkingen planning.bezettingsbeleid, voor intrekken planning.bezetting_intrekken |
| Procesuren per persoon | planning.intelligente_procesuren |
| Voorkeuren en kwalificaties | werkzaamheden.voorkeuren voor de ster, planning.voorkeurbeleid en planning.voorkeur_intrekken voor rang en afwijking. Kwalificaties wijzigen en verwijderen vereisen eigen rechten onder werkzaamheden |
| Productie | Bronrechten en planning.intelligent. Orders vragen planning.genereren en dienst.bewerken. Productinstellingen vragen planning.procesuren en planning.genereren. Alleen de hoofdbeheerder beheert de machines |
| Mijn extern overwerk | Gekoppelde medewerker en extern_overwerk.eigen_bekijken. Afzonderlijk eigen_toevoegen, eigen_wijzigen en eigen_verwijderen onder extern_overwerk |
| Algemeen extern overwerk | extern_overwerk.beheren met de bijpassende actie toevoegen, wijzigen of verwijderen. Rapportage heeft aparte kijk- en afdrukrechten |
| Testcentrum voor supervisors | testcentrum.bekijken, aanvullend testcentrum.scenario, testcentrum.simuleren of testcentrum.logboek. Zie [testvoorwaarden](../STAGING.md) |
