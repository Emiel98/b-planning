---
title: Procesbeheer en productieplanning
subtitle: Processtappen, installaties, routes, dagorders en de rekenmodule
version: 1.2
published: 2026-12-16
updated: 2026-12-17
audience: supervisor, second
order: 6
---

## Over dit handboek

In **Procesbeheer** stelt de hoofdbeheerder de hele productieketen in: processtappen, installaties, routes, producten en eenheden. Uit een **dagorder** berekent de app per stap de benodigde hoeveelheden, batches, machine-uren en personeelsuren. Die personeelsuren gaan naar de intelligente personeelsplanning en de prognose.

> **Waarschuwing:** Procesbeheer is een hulpmiddel voor productie- en personeelsplanning. De berekeningen zijn **geen gevalideerde procesveiligheidsinstructies** en sturen **geen machines** aan. Volg altijd de geldende werkinstructies en veiligheidsvoorschriften.

Procesbeheer staat op dit moment alleen in de testomgeving aan. Op productie wordt het pas ingeschakeld na toestemming van de eigenaar.

### Wie mag wat?

| Handeling | Standaard |
|---|---|
| Procesbeheer bekijken | supervisor, 2e man |
| Dagorder berekenen | supervisor, 2e man |
| Dagorder toepassen op de personeelsplanning | supervisor |
| Berekende personeelsuren handmatig corrigeren (binnen de grens) | niemand standaard; de grens stelt alleen de hoofdbeheerder in |
| Storing van een installatie melden en opheffen | supervisor, 2e man |
| Stappen, installaties, routes, producten en eenheden beheren of verwijderen | alleen de hoofdbeheerder |

## De tabbladen van Procesbeheer

**Waar:** [[Werkzaamheden > Procesbeheer]], of de knop **Procesplanning voor deze dag** in de intelligente planning.

![[pb-overzicht|Procesbeheer – Overzicht: (1) configuratiehulp, (2) routes en (3) dagorder]]

| Tabblad | Inhoud |
|---|---|
| Overzicht | Installaties en capaciteit per stap (status per installatie: groen beschikbaar, rood storing met reden en einddatum, grijs niet in gebruik; na een toegepaste dagorder ook de bezetting per stap en het knelpunt), volledigheid per route, ontbrekende en mogelijk tegenstrijdige gegevens |
| Configuratiehulp **(1)** | Zes stappen om alles in te stellen, met uitleg per veld |
| Processtappen | De bewerkingen met hun werkwijze en waarden |
| Installaties | De machines per stap, in gebruik of in storing |
| Routes **(2)** | De volgorde van stappen per product |
| Producten | Producten met hun toegestane routes |
| Eenheden | Eenheden en omzettingen |
| Dagorder **(3)** | Orders voor een dag berekenen en toepassen |

### Beginnen met het startproces

In een leeg procesbeheer staat op Overzicht de knop **Startproces Ploeg B laden**. Die maakt alleen aan wat de ploeg heeft opgegeven: autoclaven, centrifuges, mengtanks A, C en E, jackering, de eenheden kg, bigbag (BB) en m³ met 1 BB = 650 kg, en de routes *Via mengtanks* en *Direct naar jackering*.

Alle andere waarden blijven leeg tot je ze zelf invult. De app neemt nooit waarden aan. Een stap met ontbrekende gegevens wordt niet doorgerekend.

## Configuratiehulp

![[pb-hulp|De configuratiehulp met status per stap en uitleg per veld]]

De configuratiehulp loopt zes stappen door:

1. eenheden en omzettingen;
2. processtappen;
3. installaties;
4. productieroutes;
5. producten;
6. eindcontrole.

Iedere stap krijgt de status **Gereed** of **Aandacht nodig**. Je ziet precies wat ontbreekt, met een knop naar het juiste tabblad. Daaronder staat bij ieder veld van een processtap wat het betekent, een voorbeeld en of het verplicht is.

## Processtappen

![[pb-stappen|Het tabblad Processtappen]]

Een processtap is een bewerking met een **werkwijze**, een invoer- en uitvoereenheid en een **werkzaamheid**. In die werkzaamheid komen de personeelsuren terecht.

| Werkwijze | Velden |
|---|---|
| Batchgewijs | Invoer en uitvoer per batch, batchduur, personeelsuren per batch. Een installatie kan afwijkende batchgegevens hebben (bijvoorbeeld een grote en een kleine autoclaaf). |
| Continu | Uitvoer per installatie-uur, invoer per eenheid uitvoer, personeelsuren per machine-uur, en de **telling personeelsuren**: per installatie-uur, of per uur dat de stap loopt. |
| Handwerk | Uitvoer per personeelsuur, invoer per eenheid uitvoer en het **aantal personen tegelijk**. Er hoort geen installatie bij. |

Daarnaast heeft iedere stap het **productieverlies (%)**: het deel dat verloren gaat. Daardoor is meer invoer nodig. Ook staan er vaste uren voor **voorbereiding en reiniging** per order.

![[pb-stap-bewerken|Een processtap bewerken: bij ieder veld staat of het verplicht of optioneel is]]

## Installaties en storingen

![[pb-installaties|Het tabblad Installaties]]

Iedere installatie hoort bij één stap.

- Zet **In gebruik** uit om een installatie blijvend uit de capaciteit te halen.
- Meld een **storing** met een reden en eventueel een einddatum. De installatie telt tot en met die datum niet mee in de capaciteit.
- Met **opheffen** zet je de installatie weer in gebruik.
- Valt een installatie uit, dan nemen de andere installaties van dezelfde stap het werk over.

## Routes en de route-editor

![[pb-routes|Het tabblad Routes]]

Een route legt de volgorde van de stappen vast. Een route is een **keten met vertakkingen**:

- **één voorganger:** de stappen lopen na elkaar;
- **meerdere voorgangers:** samenkomende stromen, ieder met een aandeel in procenten (samen 100%);
- **meerdere opvolgers:** een vertakking;
- **geen voorganger:** een beginstap; de invoer daarvan telt als grondstof.

Een stap kan **gelijktijdig** zijn: hij start na de eerste batch van de voorganger. Een stap kan ook **optioneel** zijn: je kunt hem per order overslaan. Een route heeft precies één eindstap. Een kringloop, bijvoorbeeld Autoclaven → Mengtanks → Autoclaven, wordt geweigerd.

![[pb-route-editor|De route-editor met de live tekening van de keten]]

Tijdens het bewerken tekent de editor de keten live:

- een **groene** stap is volledig ingesteld, een **oranje** stap mist gegevens;
- een **stippelrand** betekent optioneel, een **gestreepte pijl** gelijktijdig;
- een **rode** markering bij een installatie betekent een storing.

## Een dagorder berekenen

![[pb-dagorder|Een dagorder met de berekening: personeelsuren per werkzaamheid, knelpunt, doorlooptijd en schema]]

1. Open het tabblad **Dagorder** en kies de datum.
2. Vul per orderregel het **product**, de **route**, de **hoeveelheid** en de **eenheid** in. Sla eventueel optionele stappen over en vul de beschikbare voorraad per stap in.
3. Kies **Berekenen**. Je ziet:
   - per stap de batches, machine-uren en personeelsuren;
   - de **personeelsuren per werkzaamheid**;
   - het **knelpunt**: de stap met de hoogste bezetting;
   - de **benodigde grondstoffen**;
   - de **theoretische minimale doorlooptijd**: een optimistische ondergrens per order;
   - het **uitvoerbaar schema**: alle orders samen, waarbij een installatie nooit twee dingen tegelijk doet;
   - wat er nog ontbreekt.
4. Open **Hoe is dit berekend?** voor de uitgeschreven berekening per stap.
5. De supervisor kiest **Toepassen op personeelsplanning**. De personeelsuren per werkzaamheid gaan dan naar die dag. Genereer daarna de planning of prognose opnieuw.
6. **Orders voor deze dag verwijderen** zet de standaardnormen terug.

### Handmatige correctie van de berekende personeelsuren

Wijkt de praktijk af van de berekening, bijvoorbeeld door extra reiniging na een productwissel? Dan kun je de berekende personeelsuren per werkzaamheid binnen een grens aanpassen.

- De **hoofdbeheerder** stelt de grens in: open in het tabblad **Dagorder** het onderdeel **Grens voor handmatige correctie (hoofdbeheerder)**, vul het maximale percentage in (0–50) en kies **Grens opslaan**. Bij 0 staat correctie uit; dat is de standaard.
- Corrigeren vraagt het recht *Productieberekening handmatig corrigeren*. Dat recht heeft standaard niemand; de hoofdbeheerder kent het bewust toe.
- Na **Berekenen** open je **Handmatige correctie (maximaal …% afwijking)**. Per werkzaamheid zie je de berekende uren en de toegestane boven- en ondergrens. Vul de nieuwe uren en een **reden** in, en kies **Toepassen op personeelsplanning**.
- De berekende waarde blijft bewaard. Bij de toegepaste dag zie je wie heeft gecorrigeerd, met welke reden en van hoeveel naar hoeveel uur. De personeelsplanning en prognose gebruiken de gecorrigeerde uren.

> **Let op:** Voor een afgesloten dienst kan geen order worden toegepast. Ontbreken er gegevens, dan kan de order niet worden toegepast.

## De rekenmodule (oude productieplanning)

**Waar:** [[Werkzaamheden > Rekenmodule]].

![[pb-rekenmodule|De rekenmodule]]

De rekenmodule is de oudere manier van productieplanning, met vier vaste stappen. Hij blijft werken met de opgeslagen gegevens. Voor nieuwe instellingen is **Procesbeheer** bedoeld. Hebben beide voor dezelfde dag orders, dan telt Procesbeheer.

De werkvraag per maand (benodigde uren per werkzaamheid) zie en wijzig je ook bij [[Uren & overzichten > Uren per proces]].

## Controles en meldingen

| Melding | Betekenis | Wat je doet |
|---|---|---|
| Ontbrekende gegevens: … | Een stap mist een verplichte waarde | Vul de waarde in via de knop bij de melding. De berekening blijft geblokkeerd tot dan. |
| Route onvolledig | Een stap of omzetting in de route ontbreekt | Volg de reden in Overzicht |
| Ontbrekende omzetting … → … | Twee opeenvolgende stappen gebruiken eenheden zonder omzetting | Voeg de omzetting toe bij Eenheden |
| Mogelijk tegenstrijdig: … | Bijvoorbeeld een verlies van 50% of meer, of een batch die langer duurt dan een dienst | Controleer de waarde. Dit blokkeert niet. |
| Kringloop in de route | De keten komt bij zichzelf terug | Pas de voorgangers aan |
| Batches passen niet binnen de dienst | Onvoldoende capaciteit | Verdeel de order of plan een extra dienst |
| Doorlooptijd onbekend | Bij handwerk ontbreekt het aantal personen tegelijk | Vul dat veld in |
| De gegevens zijn intussen gewijzigd | Versieconflict | Open opnieuw en voer je wijziging opnieuw in |

## Veelgestelde vragen

**Waarom wordt een stap niet berekend?** Er ontbreekt een verplichte waarde. Kijk op Overzicht onder Ontbrekende gegevens.

**Mag ik een waarde schatten?** Vul alleen werkelijke waarden in die met een bekende order zijn gecontroleerd. In de testomgeving gebruik je fictieve waarden.

**Waarom verschilt de doorlooptijd van de werkelijkheid?** De minimale doorlooptijd is een ondergrens. Wachttijd, omstellingen en storingen zitten er niet in.

**Kan ik een stap verwijderen?** Alleen als hij in geen enkele route meer voorkomt, en alleen met het verwijderrecht.
