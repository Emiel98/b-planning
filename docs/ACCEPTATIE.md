# Acceptatie van Ploeg B Planning

[Gebruikers](GEBRUIK.md) · [Bevoegdheden en berekeningen](PLANNING.md) · [Techniek](BEHEER.md) · [Bewijs](TEST-RESULTS.md)

## Vooraf

Gebruik alleen de testhost met oranje balk en herkenbaar fictieve invoer. Voer destructieve, gelijktijdige en herstelproeven in een eigen lokale database uit. Noteer per proef de commit, actieve versie, tijdzone, apparaat, rol, invoer, verwachte en werkelijke uitkomst, afwijking en hercontrole. Vermijd persoonsgegevens in bewijs. De onderstaande praktijkproeven blijven open tot deze registratie beschikbaar is.

| Proef | Handeling | Verwacht resultaat |
|---|---|---|
| P1 leiding | Vergelijk een volledige afwezigheid, deelverlof en terugkeer in drie fictieve diensten | Alleen volledige afwezigheid activeert vervanging. Bij terugkeer is de oude rol actief. Toegang tot accountbeheer verandert niet |
| P1 uren | Plan een dienst van acht uur, één leerling en één gekwalificeerde begeleider. Test vervolgens zonder begeleider | Pauze en schoonmaak tellen eenmaal. Geen onafhankelijke capaciteit uit de leerling. Tekort zichtbaar als begeleiding ontbreekt |
| P1 bezetting | Test een maximale bezetting van één met twee kandidaten. Schakel de taak één dienst uit met reden | Geen tweede persoon boven het maximum. Productievraag blijft zichtbaar en de basisregel geldt na afloop |
| P1 voorkeur | Vergelijk een vaste voorkeur met tijdelijk vermijden en een uitgesloten activiteit | De tijdelijke rang vervalt. Een uitsluiting wordt niet door een voorkeur opgeheven |
| P1 prognose | Maak een zevendaagse en een cyclusprognose. Open de eerste opnieuw en controleer de PDF in beide standen | Zeven kalenderdagen inclusief vrije dagen, herleidbare versie, datum en maker. Geen afgesneden namen of totalen |
| P2 rechten | Open tegelijk een beheer- en gebruikerssessie. Verleen en ontneem per rol een tijdgebonden recht. Herhaal met een directe URL | Knoppen en servertoegang volgen de effectieve rechten. Na intrekking geen inzage of mutatie via oude sessies |
| P2 toestel | Activeer twee testtoestellen afzonderlijk. Trek er één in en controleer PIN-vergrendeling | Geen gedeelde activatiecode. Ingetrokken toestel heeft geen toegang na herladen |
| P3 capaciteit | Test vier fictieve batches van vijf uur op drie installaties met acht uur beschikbare tijd. Simuleer uitval | Capaciteitswaarschuwing ondanks voldoende totaaluren. Uitval verlaagt capaciteit. Ongedekte vraag blijft zichtbaar |
| P4 overwerk | Registreer op 31 december van een testjaar van 22.00 tot 06.00 met 30 minuten pauze. Vergelijk operator, collega, beheerder en jaarrapport | 7,5 uur in het startjaar en nul in het nieuwe jaar voor deze regel. Geen inzage bij de collega. Na intrekken van eigen inzage verdwijnt het overwerktotaal |
| P4 afsluiten | Open twee concepten, wijzig één, probeer de oude versie op te slaan. Controleer taken en sluit af. Heropen eerst zonder en dan met reden | Geen stil overschrijven. Gesloten registratie blijft beschermd. Alleen bevoegd heropenen met reden lukt en is terug te vinden |
| P4 rapportage | Vergelijk gedeeltelijk verlof en overwerk met medewerkerprint, managementoverzicht en gesimuleerde e-mail | Gelijke periode en totalen, leesbare PDF en één simulatie per verzending |
| P1.7 deeltijd | Registreer te laat 2 uur, ziek 3 uur, verlof 4 uur en een tijdvak van 10 tot 14 uur bij vier fictieve medewerkers | Ieder krijgt precies de resterende uren, zonder kloktijden. Resturen gaan naar een onvervuld proces. Te laat zonder uren wordt gemeld |
| P1 tekort | Zet in een fictieve dienst alle zelfstandig gekwalificeerden voor één werkzaamheid op ziek | Het tekort vermeldt het aantal afwezige gekwalificeerden. Zonder zelfstandige kwalificaties: "niemand is zelfstandig gekwalificeerd" |
| P1 liever niet | Zet twee operators op Liever niet voor dezelfde werkzaamheid en plan enkele opeenvolgende diensten | Alleen ingezet als de bezetting het vereist, en dan afwisselend. Uitleg vermeldt "liever niet" |
| P1 prognosehistorie | Genereer twee prognoses met een andere periode en open de oudste via Eerdere prognoses | Alleen-lezenmelding, juiste periode, afdruk van die versie, terug naar actuele prognose |
| P3 procesbeheer | Laad het startproces, vul de ontbrekende waarden met echte gegevens, maak een product en bereken een bekende order. Meld een storing op één centrifuge | Ontbrekende gegevens worden genoemd tot ze zijn ingevuld. Batches, machine-uren, knelpunt en personeelsuren komen overeen met de praktijk. De storing verlaagt de capaciteit. Toegepaste uren verschijnen in de dagplanning |
| P3 correctie | Zet een correctiegrens van 10% en geef één supervisor planning.productie_correctie. Corrigeer een bekende order binnen en buiten de grens | Buiten de grens of zonder reden geweigerd. Binnen de grens opgeslagen met reden; berekende waarde blijft zichtbaar; prognose gebruikt de correctie |
| P5 apparaten | Herhaal met Android-browser en geïnstalleerde iOS-webapp. Controleer datum, menu, schermrotatie, toetsenbord en vergrendeling | Geen onbedoelde invoer of verlies van instellingen. Noteer browser en versie. APK, biometrie en echte bezorging apart toetsen in een geïsoleerde toestelproef |
| P5 D1-cron en rechten | Vergelijk in Cloudflare D1 Metrics van ploeg-b-planning-test twee volle dagen vóór en na #136/#138/#141. Laat één scherm een uur open staan zonder invoer | Duidelijk minder gelezen rijen per dag. Een rechtenwijziging werkt nog steeds direct in een open sessie. Systeemstatus toont integriteit en R2 maximaal 6 uur oud |
| P5 D1 | Vergelijk twee gelijk belaste perioden. Laat een tweede toestel een wijziging opslaan en trek daarna een recht in | Nieuwe gegevens en ingetrokken toegang werken door. Vergelijk lees- én schrijfverbruik per actieve sessie |
| P6 herstel | Volg de lokale herstelproef met een ontbrekend document en een veiligheidskopie | Mislukking laat gegevens intact. Na herstel kloppen dienst, vergrendeling, documenten en toegang. Geen werkelijke ontvanger |

## Besluit

Controleer [open punten](KNOWN-ISSUES.md) en [publicaties](STAGING-DEPLOYMENTS.md). Een geslaagde browserproef is geen fysieke toestelproef. Laat onverklaarde rechtenverschillen, ontbrekende gegevens, verkeerde uren of een onbetrouwbare herstelproef open. Registreer na herstel een nieuwe proef. Productie-integratie blijft buiten deze acceptatie.
