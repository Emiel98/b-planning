# Ploeg B Planning — permanente uitvoeringsregistratie

Bijgewerkt op 13 december 2026. **Opdracht niet afgerond.** Geen eindrapport of volledige productieverklaring.

## Vloeibaar eindproduct op 13 december 2026 · uitsluitend staging

[PR #80](https://github.com/emiellotharverhagen-cpu/b-planning/pull/80) · b3eac04 · staging 008c238 · Cloudflare 1e412e63-3877-4575-91f6-380b0613a9a4

- Voor mengtanks kiest de gebruiker per product kg of m³ eindproduct. Nieuwe profielen uit de BB-meting nemen m³ over. De poederhoeveelheid, vloeibare invoer en voorraad blijven in kg. De directe route naar de jackering blijft in kg.
- Bij een andere eenheid moet de hoeveelheid opnieuw worden ingevoerd. Oude profielen en orders zonder maateenheid blijven kg. Voorbeeldcontrole met 4,5 m³ besteld en 2,5 m³ per tank geeft twee tankvullingen en 0,5 m³ extra.
- 391 Node-tests, 2 D1-tests en 82 schermcontroles geslaagd. Op 390 en 1440 px zijn overname uit BB-profiel, eenheid wisselen, orderberekening, toepassen en heropenen getest. GitHub Actions 49143076994 en 49143220033 geslaagd.
- Actieve testversie, bindings, D1-integriteit, loginpagina en weigering van anonieme API-toegang gecontroleerd. Main is onveranderd. Resterend is de praktijkcontrole met werkelijke batch-, invoer- en personeelsgegevens. Er is geen klantprofiel ingevuld.

## Machinetypen op 13 december 2026 · uitsluitend staging

[PR #79](https://github.com/emiellotharverhagen-cpu/b-planning/pull/79) · 2c98a64 · staging 8db6613 · Cloudflare 4fb93ce6-fdcc-47e6-9762-b5a1b45c37c7

- De hoofdbeheerder kan ook bestaande machines van type veranderen, een kopie maken of een eigen type invullen. De knoppen voor toevoegen en opslaan blijven tijdens het scrollen boven de lijst. Een nieuw item vereist een expliciete typekeuze.
- Standaardtypen veranderen de beschikbare capaciteit bij een nieuwe berekening. Eigen typen worden alleen geregistreerd. De reeds opgeslagen dagberekeningen blijven intact. Er is geen echte machinelijst aangepast.
- 390 Node-tests, 2 D1-tests en 82 schermcontroles geslaagd. Op 390 en 1440 px zijn ook bestaande typewijzigingen, toevoegen, een eigen type opslaan, dupliceren en verwijderen getest. GitHub Actions 49142570571 en 49142677393 geslaagd.
- Actieve testversie, bindings, D1-integriteit, loginpagina en weigering van anonieme API-toegang zijn gecontroleerd. Volgende stap is praktijkcontrole van het machinepark. Voor capaciteit van eigen typen zijn afzonderlijke rekenregels nodig.

## BB-profielen en KPI op 13 december 2026 · uitsluitend staging

[PR #78](https://github.com/emiellotharverhagen-cpu/b-planning/pull/78) · 2483cf9 · staging 7b9e906 · Cloudflare 1f142c43-bd23-401c-84bd-9c56b928d1d7

- De beheerder kan per product een BB-meting en volume per tank opslaan zonder volledige ordergegevens. Het KPI-doel is optioneel en geldt per gekozen periode. Het aantal beschikbare centrifuges bepaalt de theoretische poederopbrengst. De oorspronkelijke meting blijft ongewijzigd.
- De gebruiker neemt kg poeder per machine-uur en per tank expliciet over in het productformulier. Het werkelijke eindgewicht en de overige productgegevens blijven nodig voor de dagorder. Een KPI reserveert geen medewerkers en maakt geen order aan.
- Alle 389 Node-tests en 2 D1-tests geslaagd. Browserproeven op 390 en 1440 px inclusief profiel opslaan, heropenen en overnemen. Ook 82 schermcontroles en de afdrukproeven zijn geslaagd. GitHub Actions 49142048781 en 49142154551 geslaagd.
- Op staging zijn actieve versie, bindings, D1-integriteit, loginpagina en weigering van anonieme API-toegang gecontroleerd. Main blijft ongewijzigd. Nog te doen is een praktijkvergelijking met een eigen profiel en het werkelijke doel per periode.

## Machinebeheer en productvorm op 13 december 2026 · alleen staging

[PR #77](https://github.com/emiellotharverhagen-cpu/b-planning/pull/77) · c5e1628 en a227a02 · staging cdc4a7a · Cloudflare 797fbd96-1651-42e7-83f8-d0d179d73621

- De hoofdbeheerder kan via Beheer & beveiliging of de mobiele instellingen machines toevoegen, hernoemen, uitzetten en verwijderen. De server controleert rechten, versie, type en unieke naam. De capaciteit volgt het aantal actieve machines per type. Oude dagberekeningen blijven staan.
- De invoer toont kg vloeibaar product vóór en kg droog poeder na de centrifuge. De opbrengst per machine-uur is productspecifiek.
- Drie navigatietests faalden door de locatie van de klikhandler. Na verplaatsing slaagden alle 387 Node-tests, 2 D1-tests en 82 schermcontroles. Machinebeheer en productieorders getest met fictieve gegevens op 390 en 1440 px. Geen wijzigingen aan de echte machinelijst uitgevoerd.
- GitHub Actions 49141584186 en 49141714527 geslaagd. Staging gecontroleerd op actieve versie, D1-integriteit, bindings en anonieme weigering. Geen uitrol naar main. Volgende stap is controle van de producteenheden en KPI met de ploeg.

## Productieplanning in kg op 13 december 2026 · uitsluitend staging

[PR #76](https://github.com/emiellotharverhagen-cpu/b-planning/pull/76) · [Testresultaten](evidence/2026-12-13-productieplanning-staging.json)

- Staging heeft commit 84d8ef1 via afa3937 ontvangen. Cloudflare-versie 1459780f-0cd5-4fd1-b4ae-210e68f3fcd2 is actief. Main blijft c22f39f. Houd deze functie buiten productie totdat Emiel toestemming geeft.
- Productprofielen, beschikbare machines, twee routes, dagorders en optionele beginvoorraad bepalen batchaantallen, tankvullingen, capaciteit en personeelsuren. Toepassen vervangt alleen de vier procesnormen op de geselecteerde dag. Herstel naar standaard verwijdert de dagberekening. Genereer daarna de prognose opnieuw.
- Lokaal zijn 385 Node-tests en 2 D1-tests geslaagd. Chromium heeft aanmaken, toepassen, herladen en herstellen met fictieve waarden op 390 en 1440 px gecontroleerd. Ook 82 schermcontroles, 200 prognosescenario’s en beide PDF-oriëntaties zijn geslaagd.
- Op staging zijn de bindings, database-integriteit, loginpagina, status en anonieme API-weigering gecontroleerd. Vier werkzaamheden toegevoegd aan D1 zonder kwalificaties toe te kennen.
- Praktijkcontrole open. Controleer welke kleine autoclaaf uit staat (voorlopig 2), stel kwalificaties in en vergelijk een bekende order met de werkelijke opbrengst. Er zijn geen voorbeeldproducten op staging ingevuld. Voorraad wordt handmatig opgegeven. Capaciteit per machinetype bewijst geen uitvoerbare volgorde. Beoordeel waarschuwingen voor gebruik.

## Urenplanning en prognose zonder taakrooster op 13 december 2026

[Tests, herstelpunt en versies](evidence/2026-12-13-urenplanning.json) · [Staging #74](https://github.com/emiellotharverhagen-cpu/b-planning/pull/74) · [Productie #75](https://github.com/emiellotharverhagen-cpu/b-planning/pull/75)

- Commit e7c6e3d vervangt de eerdere verdeling in tijdvakken door uren per taak. De supervisor bepaalt volgorde, aflossing en toezicht. Een kleurbalk geeft duur weer. De planner garandeert geen doorlopende bezetting. Deelname van een leerling telt nooit als zelfstandige capaciteit. Gedeeltelijke inzet kan met bevestigde uren. Bestaande opgegeven beschikbaarheid blijft gerespecteerd.
- De dagplanning vergelijkt optimale bezetting, eerlijke verdeling op basis van het aandeel gewerkte uren over 30 dagen en opleidingsgerichte inzet. Vaste keuzes gelden binnen het open voorstel tot de datum wijzigt of de pagina opnieuw laadt. Ongeldige keuzes blokkeren overname. De uitleg per taak vermeldt onder meer kwalificatie, voorkeur of toezicht. De voorstellen kunnen gelijk uitvallen. Er is geen wiskundige optimaliteitsgarantie.
- Bij ziekte of verlof berekent de editor een vervangingsvoorstel. Alleen bevestigde, volledig beschikbare medewerkers met lege of volledig verdeelde reguliere uren komen voor die wissel in aanmerking. Wijzigingen vragen expliciet akkoord en gaan naar het concept. Publiceren blijft een afzonderlijke handeling. Handmatige controle blijft nodig voor gedeeltelijk ingevulde diensten, overwerk en begeleiding.
- Prognose, dagplanning en afdruk tonen capaciteit, pauze, schoonmaak, benodigde uren, saldo en tekorten per proces. De vraag per proces is het minimum maal de vaste of gewenste uren. Bij standaarduren, maximum of volledige dienst geldt de dienstduur. Saldo is de ruimte boven het minimum. Het is geen vrij inzetbare reserve. Nieuwe prognoses met veel herhaalde dagen worden waar nodig compact opgeslagen. De vorige prognose is niet opnieuw gegenereerd.
- 379 Node-tests en 2 D1-tests geslaagd, inclusief opslaan, heropenen en afdrukken van 90 dagen met 24 fictieve medewerkers. De browserproef gebruikte 390 en 1440 pixels. Alle 82 schermcontroles, de rechtenproef, de twee prognoseafdrukken en 40 andere afdrukvarianten slaagden. De extra simulatie toetste 200 roosters met 1.715 procesverdelingen, waarvan 54 onder begeleiding. Geverifieerd in een geïsoleerde omgeving met fictieve medewerkers.
- Staging 8ecaa12 en main c22f39f verschillen alleen in wrangler.jsonc. Beide CI-runs per omgeving en beide Cloudflare-builds slaagden. Beide versies bedienen 100% van het eigen verkeer. D1 en R2 zijn gescheiden. Beide quick_checks gaven ok en de controles op verwijzingen gaven nul fouten. Vóór main is herstelpunt 2c5b5635-f261-495c-b66c-6efedf11e953 teruggelezen en met SHA-256 gecontroleerd op 57 tabellen en 2 documenten. De tijdelijke onderhoudsroute en koppelingen zijn verwijderd.
- Live gaven de gezondheidscontrole en aanmeldpagina HTTP 200 en vier afgeschermde routes zonder sessie 401 op beide omgevingen. Ingelogde tests zijn lokaal uitgevoerd. Het volledige productieadres is https://ploeg-b-planning.planningb.workers.dev. Het korte adres planningb.workers.dev gaf bij twee verzoeken vanuit de testomgeving een verbindingsfout (503). De stagingmonitor gaf geen eigen deploymentmeting. De publicatie is rechtstreeks bij GitHub en Cloudflare gecontroleerd. Eerstvolgende praktijkcontrole bij regulier gebruik is een bevoegde medewerker een nieuwe prognose laten maken en de normuren en resturen per proces laten controleren. Andere praktijkcontroles blijven open.

## Intelligente planning en personeelsprognose gepubliceerd op 13 december 2026

[Tests, herstelpunt en versies](evidence/2026-12-13-forecast-coverage.json) · [Staging #72](https://github.com/emiellotharverhagen-cpu/b-planning/pull/72) · [Productie #73](https://github.com/emiellotharverhagen-cpu/b-planning/pull/73)

- Wijziging 455ce65 verdeelt resturen ook over gekwalificeerd werk met alleen een gewenste bezetting. Een onoplosbaar tekort bij één proces blokkeert de overige processen niet meer. Pauze en schoonmaak kunnen verspringen als de minimale bezetting dat toelaat. Vaste procesuren, maxima en volledige inzet blijven beschermd.
- Bestaande deeltijdregistraties blijven zichtbaar met de juiste capaciteit. De planning, opgeslagen nieuwe prognoses en afdruk tonen ontbrekende personeelsuren. De status ‘Bezetting controleren’ waarschuwt ook als er op papier voldoende medewerkers zijn. Een leerling telt niet als zelfstandige vervanger. Bij al geregistreerde uren zonder tijdvak blijft handmatige controle nodig.
- Node 24 gaf 371 geslaagde tests, inclusief 6 nieuwe regressietests. Ook twee D1-tests, 82 schermcontroles op 390 en 1440 pixels en de staande en liggende prognoseafdruk slaagden. Na de stagingpublicatie is in een geïsoleerde browserproef de 30-daagse prognose opnieuw aangemaakt en heropend met 12 vrije dagen, vervanging, begeleiding en deeltijd.
- De [reproduceerbare proef](../scripts/qa/forecast-coverage.cjs) controleert elk tijdvak los van de samenvatting. In de fictieve roosters met 6, 12 en 24 breed inzetbare medewerkers daalde het aantal ongedekte personeelsuren per rooster van 36 naar 0 over 18 diensten. Aanvullend zijn 200 combinaties van kwalificaties en procesuren gecontroleerd met 2.831 procesblokken, waarvan 94 onder begeleiding. De metingen zijn lokaal en bewijzen geen optimale verdeling voor elk rooster of vaste rekentijd op Cloudflare.
- Staging 8ebe128 en main 80477ab verschillen alleen in wrangler.jsonc. De GitHub-controles en Cloudflare-publicaties slaagden en beide versies bedienen 100% van hun eigen verkeer. De D1-databases en R2-buckets zijn gescheiden. Beide databases doorstonden quick_check zonder verwijzingsfouten. Vóór main is herstelpunt b2ae65f4-4504-41ad-af63-45c666974246 opnieuw uit R2 gelezen en met SHA-256 gecontroleerd op 57 tabellen en 2 bestanden. De tijdelijke onderhoudsroute is gesloten en alle koppelingen zijn verwijderd.
- De openbare gezondheidscontrole en aanmeldpagina gaven op beide omgevingen HTTP 200. Vier afgeschermde routes weigerden anonieme toegang met 401. De ingelogde tests gebruikten lokale fictieve accounts. Er is geen nieuwe productieprognose opgeslagen. De aanmaaktijd en lengte van de bestaande zesdaagse prognose zijn ongewijzigd.
- Volgende controle bij regulier gebruik is een nieuw gegenereerde prognose met de werkelijke kwalificaties en eventuele resterende tekorten. Laat de bestaande prognose tot dat moment staan. Overige openstaande praktijktests blijven van kracht.

## Testmelding op productie bevestigd op 13 december 2026

[Ontvangstbewijs zonder apparaat- of accountgegevens](evidence/2026-12-13-web-push-receipt.json) · [PR #71](https://github.com/emiellotharverhagen-cpu/b-planning/pull/71) · main 5a4f842

- De gebruiker bevestigde dat de testmelding werkte. D1 registreerde om 13.09.23 uur Nederlandse tijd één test voor een apparaat met een browserabonnement. Om 13.09.24 uur waren acceptatie, ontvangst en de aanroep voor weergave bevestigd. Er was één Web Push-abonnement en geen native token. De gebruiker bevestigde de werking onafhankelijk van de technische registratie.
- Hiermee is één echte Web Push-test geslaagd. De eerdere tussenstand met nul abonnementen is achterhaald. De gebruiker heeft niet aangegeven of de APK of browser geopend was. De afzonderlijke tests met een gesloten app en met een automatische dienstmelding blijven open. Controleer bij de volgende echte dienstgebeurtenis de aflevering zonder een extra testbericht te versturen.
- Alleen de registratie is bijgewerkt. Geen wijziging van de productieversie of instellingen.

## Web Push gepubliceerd op 13 december 2026

[Releasebewijs](evidence/2026-12-13-browser-push.json) · [Mijn meldingen](https://ploeg-b-planning.planningb.workers.dev/notifications)

- [PR #70](https://github.com/emiellotharverhagen-cpu/b-planning/pull/70) a7ffb82 → staging 5704a33. [PR-controle](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49106719520) en [branchcontrole](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49106811414) geslaagd. Cloudflare 9f627382 op 100%.
- [PR #71](https://github.com/emiellotharverhagen-cpu/b-planning/pull/71) e32fc75 → main 5a4f842. [PR-controle](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49107156200) en [branchcontrole](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49107262140) geslaagd. Cloudflare 530fad34 op 100%.
- Vóór de samenvoeging met main is herstelpunt cf1d371c-86ec-4864-a8c9-0f10737d21b2 aangemaakt en vanuit R2 geverifieerd. SHA-256, 57 tabellen en 2 bestanden gecontroleerd. De tijdelijke Worker is uitgeschakeld en alle koppelingen zijn verwijderd.
- Beide omgevingen gaven 200 voor health, login en de serviceworker. Mijn meldingen verwees zonder sessie naar de aanmeldpagina. Zeven API-routes weigerden anonieme toegang met 401. De live aanmeldpagina’s zijn lokaal in Chromium bediend op 390 en 1440 pixels zonder inlogpoging.
- De databases zijn gescheiden en gebruiken vier afzonderlijke R2-buckets. D1 quick_check ok en geen referentiefouten. Alleen wrangler.jsonc verschilde bij de eindcontrole. Geen open pull requests.
- [Browserproef](../scripts/qa/web-push-browser.py) met fictief persoonlijk account en [apparaatproef](../scripts/qa/push-receipt.mjs) met de gedownloade serviceworker van beide omgevingen. Uitvoeren vanaf de repositoryroot met PB_CHROMIUM ingesteld voor Python Playwright, respectievelijk SW_FILE ingesteld op het opgeslagen sw.js-bestand voor Node 24. De apparaatproef controleert eerst dat deze code overeenkomt met de lokale Worker.
- Eén fictief apparaat ontsleutelde de melding. De ontvangst- en weergaveregistraties gaven elk 200. Herhaling wijzigde de tijdstippen niet. De proef opende de juiste pagina in een bestaand en een nieuw venster. Na het intrekken van de eerste koppeling werd het ontvangstbewijs geweigerd met 404 en de oude sessie met 401. De tweede koppeling bleef actief.
- Om 13.06 uur Nederlandse tijd waren er na de publicatie nul browserregistraties en nul native tokens op productie. De zeven oude ontvangstbewijzen geven geen uitsluitsel over het huidige toestel. Deze proeven simuleren de pushdienst en de telefoon. Fysieke ontvangst, biometrie, toestelsynchronisatie en feitelijke aflevering van e-mail blijven open. Toets bij de eerstvolgende echte dienstafsluiting ook de checklist- en taakmeldingen. De oudere opdracht om de automatische kopie van 13 december te controleren is afgehandeld.

## Automatische back-up en browsermeldingen op 13 december 2026

- [Automatische productieback-up](evidence/2026-12-13-automatic-backup.json) van 03.00.29 uur Nederlandse tijd in formaat 3. De 57 applicatietabellen uit het manifest zijn vergeleken met de actuele tabelnamen in D1. Geen ontbrekende of extra tabellen. Twee documenten. De productiemonitor heeft bij ditzelfde nieuwste externe herstelpunt de SHA-256-controle van de database, documentmetadata en alle bestanden bevestigd om 12.51.04 uur. Geen herstel op productie.
- De gebruiker wil geen eigen Firebase-project of extra abonnement. Gebruik de bestaande browsermeldingen via Web Push. In productie waren beide VAPID-instellingen aanwezig, met nul geregistreerde browserabonnementen en nul native tokens op 13 december om 12.48 uur. Er is geen bericht aan medewerkers verstuurd.
- Branch fix/browser-push-without-firebase. Een browsertest kon ook een tweede abonnement op hetzelfde apparaat bereiken. De nieuwe query beperkt de test tot de gekozen registratie en laat reguliere meldingen ongemoeid. De losse Android-koppeling verschijnt alleen als die beschikbaar is of er nog een bestaande koppeling kan worden verwijderd. De app toont Android-hulp en herkent verlopen registraties en gewijzigde sleutels.
- Drie falende tests gereproduceerd en hersteld. 365 Node-tests, twee migratieproeven, 82 schermcontroles en synchronisatie geslaagd. Via scripts/qa/web-push-browser.py is de hele bediening gecontroleerd in Chromium op 390 en 1440 pixels. Hierbij gebruikten we een fictief account, de lokale Worker en een gesimuleerde pushdienst. Een geaccepteerd bericht leverde geen vals ontvangstbewijs op.
- De test op het fysieke apparaat blijft open. Gebruik Mijn meldingen met een gekoppeld persoonlijk account en controleer de feitelijke ontvangst bij een geopende en gesloten app. De oudere actie om een eigen Firebase-project te koppelen vervalt.

## Rapporten gepubliceerd op 12 december 2026

[Releasebewijs](evidence/2026-12-12-reports-release.json)

- [PR #67](https://github.com/emiellotharverhagen-cpu/b-planning/pull/67) 2e40361 → staging bdeba63. [PR-controle](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49036472673) en [branchcontrole](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49036597729) geslaagd. Cloudflare b87d08b8 op 100%.
- [PR #68](https://github.com/emiellotharverhagen-cpu/b-planning/pull/68) 3b6eec5 → main 8a6875e. [PR-controle](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49036892956) en [branchcontrole](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49037020343) geslaagd. Cloudflare 6e5395ed op 100%.
- Vóór integratie met main is herstelpunt 32bb36d2-6035-4b54-a6a3-fd88460a52d5 aangemaakt en vanuit R2 geverifieerd. SHA-256, 57 tabellen en 2 documenten gecontroleerd. De tijdelijke Worker is uitgeschakeld en alle koppelingen zijn verwijderd.
- Beide omgevingen gaven 200 voor health en login en 401 voor zeven API’s zonder sessie. D1 quick_check ok, geen referentiefouten, vier afzonderlijke R2-buckets en twee gescheiden D1-databases. Alleen wrangler.jsonc verschilde bij de controle. Geen open PR’s.
- De gecombineerde rapportage gaf een ongeldige datum doordat het volgnummer van het rooster werd doorgegeven als maandkeuze. Na correctie verschijnen alle twaalf maanden. Werkzaamheden per operator kan nu afzonderlijk worden gekozen. Het rapport bevat dan uitsluitend dienst, operator en taakuren per dag. Samen met de dagregistratie worden de werkzaamheden één keer opgenomen.
- Volledig maand- en cyclusrapport controleren ook de inzage in uren en de bevoegdheid voor extern overwerk. Een afzonderlijke Worker met fictieve accounts en een eigen database weigerde zonder ureninzage de bundel en de taakdetails met 403, terwijl de checklist 200 gaf. Intrekking van de toestemming voor extern overwerk blokkeerde cyclus, maand en bundel. Losse taakdetails bleven beschikbaar. Na herstel van het recht gaf de cyclus 200. De tijdelijke Worker is uitgeschakeld, met nul koppelingen.
- Drie fouten gereproduceerd en afgedekt. 361 van 361 Node-tests, 2 migratieproeven en 82 schermcontroles geslaagd. Twee browsercontexten synchroniseerden de mobiele volgorde en standaardinstellingen. Toetsenbordproef geslaagd met de keuzelijst, het selectievak, Escape en focusherstel na sluiten. De keuzelijst negeert de eerste 250 ms invoer tegen onbedoeld aantikken. De proef slaagde na verwerking van die wachttijd. Keuze voor losse taakdetails en jaarvoorbeeld op 390 en 1440 pixels bevestigd. Op beide live databases 297 cellen voor 99 rechten. Deze release vereiste geen nieuwe migratie.
- Lokaal 40 A4-bestanden met 79 pagina’s getest op inhoud, stand, paginanummering en minstens 11 mm horizontale tekstmarge. Daarnaast 2 prognosebestanden met samen 8 pagina’s. Deze geautomatiseerde controles geven geen bewijs van een fysieke afdruk of e-mailontvangst.

### Android en meldingen

- [Build 1.3](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/47473579895) op de afzonderlijke branch android-release-1.3 is geslaagd. Apart onderzocht bestand Ploeg-B-Planning-1.3-voorbereiding.apk. De APK-v2-handtekening en de inhoudshash kloppen. De certificaatvingerafdruk en pakketnaam komen overeen met de productieassociatie. Opvragen van assetlinks.json gaf 403 met de standaard Python-client en 200 met een browseridentificatie. Het werkelijke Android-verificatieproces is niet gemeten.
- De vier vereiste Firebase-resourcenamen ontbreken in deze APK. De Worker heeft 0 van 3 FCM-instellingen. Beide VAPID-instellingen zijn aanwezig. Op 12 december om 22.52 UTC waren er nul browserabonnementen en nul native tokens. Zeven historische registraties van ontvangst en weergave zeggen niets over aflevering op het huidige toestel.

### Openstaande controles in volgorde van uitvoering

1. Controleer vanaf 13 december 2026 om 03.00 Nederlandse tijd de eerste automatische productieback-up van formaat 3. Vergelijk met de actuele D1-tabellen, documentmetadata, bestanden en SHA-256. Gebruik uitsluitend een geïsoleerde omgeving voor herstel.
2. Verifieer de resterende toegangscombinaties per handeling en de aangemelde stagingproef met begeleiding bij uitval. Controleer visueel de afdrukvarianten en test toetsenbordbediening en toegankelijkheid op de overige pagina’s. De korte host planningb.workers.dev gaf bij de eindcontrole opnieuw HTTP 503. Gebruik de volledige productiehost https://ploeg-b-planning.planningb.workers.dev/.
3. Controleer de Firebase-projectkoppeling en de ondertekende build met pushconfiguratie. Test met een echt toestel de apparaatkoppeling, intrekking, biometrie, browser- en APK-push en synchronisatie. Registreer werkelijke ontvangst afzonderlijk. Verstuur geen testbericht naar medewerkers.
4. Controleer bij de eerstvolgende werkelijke dienstafsluiting taakmeldingen, rapportverzending en ontvangst. Houd technische bewaking actief. Laat de afrondingstaak actief tot aan alle acceptatievoorwaarden.

Hieronder staan eerdere meetmomenten. Bij verschillen geldt de meest recente meting hierboven.

## Afdrukrechten gepubliceerd op 12 december 2026

[Releasebewijs](evidence/2026-12-12-print-release.json)

- [PR #65](https://github.com/emiellotharverhagen-cpu/b-planning/pull/65) cae6fa8 → staging 3775046. [PR-controle](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49035561098) en [branchcontrole](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49035645401) geslaagd. Cloudflare e7b7cb0a op 100%.
- [PR #66](https://github.com/emiellotharverhagen-cpu/b-planning/pull/66) 7919c0b → main 640c925. [PR-controle](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49036011741) en [branchcontrole](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49036123092) geslaagd. Cloudflare 6116f18b op 100%.
- Vóór integratie met main is herstelpunt ce235d3e-0367-4900-9e29-215c34b0aac5 aangemaakt en vanuit R2 geverifieerd. SHA-256, 57 tabellen en 2 documenten gecontroleerd. De tijdelijke Worker is uitgeschakeld en alle koppelingen zijn verwijderd.
- Beide omgevingen gaven 200 voor health en login en 401 voor zeven API’s zonder sessie. D1 quick_check ok, geen referentiefouten, vier afzonderlijke R2-buckets en twee gescheiden D1-databases. Alleen wrangler.jsonc verschilde bij de controle. Geen open PR’s.
- Beide D1-migraties hebben 21 ontbrekende rolwaarden toegevoegd. Bij herhaling nul wijzigingen. 99 rechten voor 3 rollen, 297 cellen. 358 Node-tests, 2 migratieproeven, 82 schermen en 28 PDF-proeven geslaagd.
- Op een geïsoleerde Cloudflare Worker met fictieve accounts en een aparte D1-database is toegang met een andere sessie geweigerd. De eigen sessie mocht de historieregel sluiten. Een persoonlijke weigering gaf direct 403, tijdelijk toestaan 200. Na gesimuleerd verlopen gold het rolrecht en was er precies één logregel. Worker uitgeschakeld en koppelingen verwijderd.
- De productiecontrole van GitHub tijdens de build gaf een waarschuwing. De definitieve CI en de actieve Cloudflare-versie zijn rechtstreeks gecontroleerd. De interne stagingmeting is onbekend in testmodus.

## Afdrukrechten op 12 december 2026

Branch fix/enforce-report-print-permissions. Vier nieuwe API-tests faalden vóór de correctie en slagen nu. De volledige lokale reeks gaf 358 geslaagde Node-tests en twee migratieproeven.

- De server controleert onderliggende kijkrechten en de afdrukbevoegdheid per onderdeel. Nieuwe rechten voor algemene rapporten, rooster, vakantie, overwerk, kwalificaties, medewerkeroverzicht en het eigen profiel. De standaardwaarde volgt de bestaande rol voor rapportagegeneratie, voor het eigen profiel de bestaande inzage in diensten.
- De rapportfunctie stopt bij ontbrekende toestemming, ook als het venster al openstond. Alleen de sessie die een afdruk registreerde kan de eigen historieregel eenmalig sluiten. De app kan geen fysieke printer of opslag door de gebruiker bevestigen. Afdrukken buiten de app via het besturingssysteem blijft mogelijk.
- Lokale Chromium-proef via node tests/qa-browser.mjs --print-access op 390 en 1440 pixels. Gesimuleerde 403 blokkeerde het rooster en de kwalificatiematrix. Werkelijke lokale toestemming gaf per actie één aanroep van de afdrukfunctie. Publicatie en migratie staan bij PR #65 en #66.

## Publicatie van de planningscorrectie

[Releasebewijs](evidence/2026-12-12-forecast-release.json). [PR #63](https://github.com/emiellotharverhagen-cpu/b-planning/pull/63) 70d56ef → staging 579019e. [PR #64](https://github.com/emiellotharverhagen-cpu/b-planning/pull/64) 226753f → productie ba35000. GitHub CI en beide Cloudflare-builds geslaagd, 354 tests. Beide versies bedienen 100% van het verkeer. Alleen wrangler.jsonc verschilt.

- Herstelpunt 31a52343-818f-43a8-ab2c-0670e8e0b0d3 vóór integratie teruggelezen. SHA-256, 57 tabellen en 2 bestanden bevestigd. Gescheiden koppelingen en D1-controles geslaagd. Tijdelijke routes uitgeschakeld en alle koppelingen verwijderd.
- De volledige prognose-API is ook met vier fictieve medewerkers op een afzonderlijke Cloudflare Worker en D1 getest. Opslaan, teruglezen en afdruktoestemming gaven 200 voor 7, 14 en 30 dagen. D1 bevatte 30 dagen met tijdstip en auteur. De proef voor 30 dagen gebruikte 76 ms CPU inclusief login, opslaan, lezen en afdruktoestemming. 303 ms verstreken tijdens de opslagaanvraag. Geen garantie voor andere teamgroottes.
- Op beide live omgevingen health en login 200, vijf anonieme API’s 401 inclusief prognoseafdruk. 82 lokale schermcontroles en afdrukproeven voor de prognose in beide standen geslaagd.

## Planning bij verlof en uitval op 12 december 2026

Gepubliceerd op beide omgevingen via #63 en #64.

- Gedeeltelijk automatisch ingevoerd verlof begrenst het voorstel tot de resterende uren. De nulwaarde uit een aparte aanwezigheidsregistratie blijft leidend. Alleen exact gekoppelde verlofregels zonder taken krijgen een voorlopig voorstel. Zonder bevestigd tijdvak telt dit niet als bezetting.
- Begeleiding gebruikt uitsluitend werkvensters van een aanwezige, zelfstandig gekwalificeerde begeleider. De leerling telt niet mee als zelfstandige bezetting. Pauze en schoonmaak vallen buiten de begeleide procesuren. Een tekort op een ander proces blokkeert dit voorstel niet.
- De kaarten en het urentotaal gebruiken de beschikbare tijd per medewerker. Openklappen van een werkdag toont de opgeslagen verdeling met balken. Nieuwe gegevens veranderen de getoonde verdeling pas na opnieuw genereren.
- Vijf regressies eerst gereproduceerd en daarna verholpen. Lokaal 354/354 Node-tests en 2 D1-migratieproeven geslaagd. Browserproef met fictieve medewerkers en lokale Worker via node tests/qa-browser.mjs --planning op 390 en 1440 pixels. Prognose opgeslagen en in tweede browsercontext geopend. 30 dagen, 12 vrije dagen, vervangende begeleider, uren en heropening zonder dubbele kaarten bevestigd. Geen live gebruikersgegevens gewijzigd.

## Actuele publicatie van 12 december 2026

[Releasebewijs en metingen](evidence/2026-12-12-business-release.json) · [Herstelprocedure](BEDRIJFSHERSTEL.md) · [Productie](https://ploeg-b-planning.planningb.workers.dev/) · [Staging](https://ploeg-b-planning-test.planningb.workers.dev/)

De publicatie van het bedrijfsherstel en de rechtenwijzigingen is afgerond. De onderstaande oudere tussenstanden beschrijven de situatie op het moment van hun meting.

| Stap | GitHub | CI | Cloudflare |
|---|---|---|---|
| Herstel | [#60](https://github.com/emiellotharverhagen-cpu/b-planning/pull/60) c709a7f → 1fdc222 | [Geslaagd](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49004673272) | 342 tests, a2d1fc8d |
| Rechten | [#61](https://github.com/emiellotharverhagen-cpu/b-planning/pull/61) 15120a2 → staging 95f01b1 | [PR](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49005283568) en [staging](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49005394686) geslaagd | 348 tests, 8c0075fb op 100% |
| Productie | [#62](https://github.com/emiellotharverhagen-cpu/b-planning/pull/62) 0a2080e → main 36accf1 | [PR](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49005813601) en [main](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49005944775) geslaagd | 348 tests, ac9cef8d op 100% |

- Geen open PR’s bij de eindcontrole. #7, #12, #40 en #49 zijn samengevoegd. Alleen wrangler.jsonc verschilt tussen staging en main. De afzonderlijke APK-workflow op android-release-1.2 staat op geslaagd, run 48967555283, ongetekende build.
- Vóór integratie is productieherstelpunt bd5ee4d9-93ea-4b7f-bf93-4b2b9c879dfc teruggelezen en geverifieerd. 56 tabellen en 2 bestanden. SHA-256 `87e538a39549c220243abd54702d216d08d2644bac55adf4245593d3a5cb08d5`. Tijdelijke route uitgeschakeld, geen koppelingen over. Geen bedrijfsherstel op live databases uitgevoerd.
- Beide Workers geven 200 op health en login. De anonieme API’s voor bootstrap, prognose, mobiel en bedrijfsherstel geven 401. Verificatie van een herstelpunt leidt zonder sessie naar login. Live inlogpagina’s lokaal in Chromium bediend op 390 en 1440 pixels zonder inlogpoging. Het korte domein planningb.workers.dev geeft 503. Gebruik de volledige productielink.
- Live databases geven quick_check ok en geen referentiefouten. Gescheiden D1-databases en vier afzonderlijke R2-buckets. Na toevoeging van pb_restore_runs bevat productie 57 applicatietabellen. De bestaande definitie van pb_shift_draft_archive is ook op staging uitgevoerd en leeg bevestigd. Alleen pb_test_meta en pb_test_events komen daar extra voor. De back-upcatalogus zelf valt buiten de telling.
- De monitor bevestigde na publicatie R2, integriteit en back-ups. De GitHub-status op productie is ok. Op staging is die interne meting onbekend in testmodus. De externe CI en de daadwerkelijke Cloudflare-versies zijn rechtstreeks gecontroleerd.

### Acties na deze release

| Onderdeel | Bevestigd | Vervolg en beperkingen |
|---|---|---|
| R2 en herstel | [Afzonderlijke Cloudflare-proef](evidence/2026-12-12-business-drill.json) en lokale aanroep van de echte geplande taak via tests/qa-cron.mjs. Twee geslaagde kopieën, twee fouten, één waarschuwing. Bij fouten bleven alle 17 herstelpunten staan, na succes 14. Oude R2-kopie nog geldig. | Laatste automatische productiearchief van 12 december 02.00 UTC had formaat 2. Controleer vanaf 13 december 02.00 UTC de automatische kopie van formaat 3 met 57 applicatietabellen en de actuele documenten. Test geen herstel op productie. |
| Rollen | In beide D1-databases 92 rechten en 276 matrixcellen. Lokaal alle cellen gezamenlijk aan en uit gezet, effectieve rechten per rol en zes gerichte scenario’s gecontroleerd. | Controleer de afzonderlijke handelingen met beperkte combinaties, met name afdrukken en toegangsverschillen tussen dashboard, rapport en detailweergave. |
| Mobiel en interface | Lokale Chromium-proef met 41 pagina’s op twee breedtes, synchronisatie tussen browsercontexten en herstelvenster op beide breedtes geslaagd. | Toegankelijkheid en synchronisatie met een gekoppeld fysiek Android-apparaat verifiëren. |
| Planning en prognose | Geïsoleerde Worker met de echte rekenfunctie en fictieve gegevens. Cyclus, 7, 14 en 30 dagen gaven HTTP 200. Voor 30 dagen met 6, 12 en 24 personen respectievelijk 418, 373 en 409 ms CPU, steeds 12 vrije dagen. Dit zijn afzonderlijke metingen zonder D1. | Praktijkproef met begeleiding en uitval op aangemelde staging. Meet ook de volledige route met database. |
| Dienstcontrole en overwerk | De regressietests voor dienstsluiting, concepten, heropenen, overwerk en mutatieconflicten zijn geslaagd. Eerdere aangemelde stagingproeven staan hieronder. | Controleer de meldingen en aflevering na een echte dienstafsluiting. Twee dagrapporten en een cyclusrapport stonden geblokkeerd. Wijzig geen diensten om mail af te dwingen. |
| Rapporten | Na de rechtenwijziging 26 lokale rendererproeven inclusief anonimisering en 2 prognose-PDF’s geslaagd. | Controleer de resterende visuele afdrukvarianten en fysieke e-mailontvangst. De verzendstatus van de app bewijst geen ontvangst. |
| APK en meldingen | Zeven historische ontvangst- en weergaveregistraties. Bij controle 0 browserabonnementen en 0 native tokens. APK 1.2 gebruikt browserdelegatie. Afzonderlijke native FCM-configuratie ontbreekt. | Werkelijke browser- en APK-ontvangst, biometrie, apparaatintrekking en synchronisatie op het toestel staan open. Geen berichten verstuurd. |
| Bewaking | Beide Workers hebben de vijfminutentaak en de dagelijkse taak om 02.00 UTC. | Technische bewaking actief houden. De afrondingstaak blijft de enige schrijvende taak. Geen PDF-eindrapport zolang de vereiste proeven openstaan. |

## Onderbouwing van deze release

## Toegangscontrole en historie op 12 december

- De persoonlijke toekenning van een los instellingenrecht kon interne notities zichtbaar maken. Dezelfde selectie van gegevens geldt nu bij openen, hernoemen en vakantiewijzigingen. Ingetrokken dienstrechten schermen registraties van anderen af. De eigen uren blijven afhankelijk van het eigen recht.
- Niet-bestaande vervaldata worden geweigerd. De periodieke taak en het eerste verzoek na afloop kunnen het verval registreren. Dubbele vastlegging wordt in één transactie voorkomen.
- Lokaal 348 van 348 Node-tests en beide D1-migratieproeven geslaagd. Zes gerichte proeven gebruiken fictieve accounts en de Worker-routes. Alle matrixcellen zijn in twee standen getest, met afzonderlijke controles op mobiel, prognose, herstel, mutatieantwoorden en rechtenhistorie. Dit bewijst de effectieve matrix, niet iedere mogelijke combinatie van API-handelingen.
- Publicatie voltooid via #61 en #62.

## Beveiligd bedrijfsherstel op 12 december

PR #60, c709a7f, CI 49004673272 geslaagd en samengevoegd naar staging 1fdc222. Cloudflare-build 8d8d280a-704e-42e8-9246-93d8536ccc2f geslaagd met 342 tests. Worker a2d1fc8d-9b7f-4aa0-ad9a-6e8a30d49da3. Live health en login 200, vier beveiligde API’s anoniem 401 inclusief bedrijfsherstel. D1 quick_check ok, nul referentiefouten en gescheiden koppelingen. Stagingmonitor voor deployments gaf onbekend, de build is rechtstreeks gecontroleerd. [Bewijs van de geïsoleerde proef](evidence/2026-12-12-business-drill.json).

- Onder Herstelpunten → Controleren → Herstel voorbereiden ziet alleen de hoofdbeheerder de aantallen en het tijdstip. De bevestiging is vijf minuten geldig voor dezelfde sessie en gegevens. Na pincode en eventueel tweestapsverificatie wordt een nieuwe externe veiligheidskopie gecontroleerd. De server weigert onbevoegde aanvragen, onvolledige archieven, gewijzigde gegevens en afwijkende schema’s.
- Het herstel zet bedrijfsgegevens inclusief diensten, vergrendelingen, overwerk, taken, prognose indien aanwezig, documenten, versies en leesbevestigingen terug. Beveiligingsinstellingen, accounts, sessies, rechten, verzendhistorie en wijzigingslog blijven actueel. De volledige databaseproef blijft apart en geïsoleerd. Eerdere R2-objecten worden behouden. Bij een onzekere uitkomst eerst de historie controleren. Vermijd herhaald herstellen wegens extra opslag.
- Lokaal 342/342 Node-tests, twee migratietests en Chromium op 390 en 1440 pixels geslaagd. Cloudflare met fictieve gegevens in een eigen D1 en testbuckets bevestigde de terugdraaiing bij conflict en vervolgens alle tien controles bij herstel. De tijdelijke Worker is uitgeschakeld en losgekoppeld.
- Productie uitgevoerd via #62. Geen destructieve live hersteltest.

## Eerdere publicatie op 12 december 2026

[Releasebewijs](evidence/2026-12-12-r2-dialog-release.json) · [Productie](https://ploeg-b-planning.planningb.workers.dev/) · [Staging](https://ploeg-b-planning-test.planningb.workers.dev/)

- De nieuwe pop-up is gepubliceerd op beide omgevingen. [PR #58](https://github.com/emiellotharverhagen-cpu/b-planning/pull/58), 608e228, staging 5cf427b en Cloudflare 09ddc2f2-2610-4ac0-9e8b-9502d234affe. [PR #59](https://github.com/emiellotharverhagen-cpu/b-planning/pull/59), e8a1c28, main f5d6854 en Cloudflare cc387fe7-c2b3-4f6c-a3ad-84ca8fa42c22. Geen open PR's na publicatie. Alleen de Worker-configuratie verschilt.
- [GitHub CI op main](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/49003207596) geslaagd. Cloudflare draaide op beide branches 334 tests, migratiecontrole en audit met succes. Beide healthroutes en inlogschermen gaven 200. Drie afgeschermde API’s per omgeving gaven anoniem 401. De herstelcontrole leidde anonieme bezoekers naar het inlogscherm. Nieuwe aangemelde pop-up alleen geïsoleerd getest. D1 quick_check ok en geen foreign key-fouten. De verkorte host planningb.workers.dev gaf bij de afzonderlijke controle HTTP 503.
- Productieherstelpunt 3a56df5d-8e27-450c-83b2-b5ba263e149a opnieuw uit R2 gelezen en volledig geverifieerd vóór integratie. 56 tabellen, twee documenten, SHA-256 8c4d5dfcc0d22ff99d59432cb83e90318b190540fcfac4fe3a3b0a869e7a31de. Tijdelijke onderhoudsroute gesloten en alle koppelingen verwijderd.
- Geïsoleerde mobiele Chromium-proef met een opzettelijk ontbrekend R2-bestand toont nu een fout én de juiste lokale uitkomst. Herstel met 48 bestanden van elk 256 KiB en 2.001 rijen in 44 tabellen geslaagd in lokale Miniflare. De meting omvat geen live CPU-tijd.
- Aanvullende lokale mobiele overwerkproef met de echte Worker-routes gaf 200 op aanmaken, bijwerken en verwijderen. Operatoruren toonde 7,25 uur en na verwijdering verdween die waarde. De eerdere stagingproef en beperkingen staan hieronder.
- Eerstvolgende acties zijn de volgende automatische productieback-up van formaat 3 onafhankelijk verifiëren, de beheerprocedure voor volledig herstel uitwerken en de resterende rollen-, apparaat- en ontvangstproeven vastleggen. De live herstelknop is beperkt tot planning. Uitvoering en technische bewaking blijven actief.

## Aangemelde stagingproeven van 12 december na publicatie van 300dd3e

Deze proeven op e0acdc1 vullen de eerdere geïsoleerde browserproeven aan. De testsite gebruikt fictieve gegevens. Er is geen aangemelde productiesessie gebruikt.

- Op staging prognoses gegenereerd met vermelding van Beheerder en opslagtijd. 30 dagen gaven 12 vrije dagen, 7 dagen gaven 1 vrije dag, 14 dagen gaven 4 vrije dagen. Huidige cyclus gaf 6 diensten. Dag en maand afzonderlijk gewijzigd. Oorspronkelijke keuze van 14 dagen vanaf 30 november opnieuw opgeslagen. Geen time-out.
- Intelligente planning van 12 december gaf 40 van 40 uur voor vijf fictieve medewerkers. Elk voorstel bevatte een halfuur pauze en een uur schoonmaak. Eén voorstel combineerde twee processen.
- Rechtenmatrix met 276 selectievakjes gecontroleerd in de mobiele stagingweergave van 390 px. Binnenbreedte 375 px en inhoud 375 px. Afzonderlijke rechten voor prognose, mobiel en extern overwerk zichtbaar. Bij vier snelkoppelingen waren extra keuzes uitgeschakeld. Rooster boven Dienst geplaatst, opgeslagen en na herladen teruggelezen. Daarna de oorspronkelijke vier en volgorde opnieuw opgeslagen. Menu stond steeds rechts. Tijdens het laden verscheen kort de standaardvolgorde.
- Op staging een fictieve overwerkregel voor ploeg C van 22.00 tot 06.00 uur vastgelegd. Pauze 30 minuten gaf 7,5 uur. Na filter op medewerker en wijziging naar 45 minuten resteerde 7,25 uur. Controle in Operatoruren nog niet bevestigd. Na onderbreking alleen deze proefregel met ID, tijdstempels en testwaarden uit staging-D1 verwijderd en nul resterende treffers vastgesteld. De verwijderknop is hiermee niet live getest.
- Automatisch herstelpunt a571bdbb-66c3-4574-889f-e566aa1b4fb6 en nieuw handmatig herstelpunt 57a11f01-bcc1-44be-9bda-02363ebab57f in de beheeromgeving gecontroleerd. De handmatige kopie staat als extern bevestigd in D1 met schema 3 en 57 tabellen. Testwaarschuwing van 12.30.25 CET geregistreerd in de simulatie, nul pushaanbiedingen. Er is geen ontvangst aangetoond.
- Bij controle van de pop-up bleek dat alleen de lokale controlesom bepaalde of de melding groen was. Twee nieuwe proeven faalden eerst. De correctie vereist ook volledige R2-verificatie. De aantallen gecontroleerde tabellen en documenten komen uit de teruggelezen kopie. Verlies van het testdocument terwijl de lokale kopie intact blijft geeft nu een fout. 334/334 lokale Node-tests geslaagd en mobiele Chromium-proef met een handmatige kopie van 51 tabellen en nul documenten geslaagd. CI en deployment van deze correctie volgen.

## Actuele stand na productiepublicatie op 12 december 2026

Dit overzicht vervangt de eerdere tussenstanden verderop. [Meetresultaten en exacte versies](evidence/2026-12-12-production.json). De publicatie is uitgevoerd. De volledige opdracht blijft open.

- PR #57 (0210f21) via [CI 48967424483](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/48967424483) naar staging e0acdc1. Cloudflare-build 5b1e03e9-659b-40c3-b9ce-a15e0c36d241 is geslaagd.
- Laatste herstelpunt vóór productie 9129b555-f840-4fb1-adbf-56fe7306f333, extern opnieuw geverifieerd met 56 applicatietabellen en twee documenten. SHA-256 e2112d788d0ccb03b3a43f3977e6cc82007615433181ac4ec3ab61a47869ce74. Alle vier tijdelijke onderhouds- en testworkers zijn ontoegankelijk gemaakt en hebben nul resterende koppelingen.
- [PR #52](https://github.com/emiellotharverhagen-cpu/b-planning/pull/52) via commit 5f3c65b en [CI 48967755417](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/48967755417) naar main 300dd3e. [CI op main](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/48967854877) en Cloudflare-build 994b364c-bfab-4d0e-99c5-e74f75e76e4d geslaagd. Productieversie 95f4e9c7-3da6-4270-9387-41c0ed211155. Node 24, 332 tests en twee migratieproeven geslaagd. Geen open PR's direct na publicatie. Alleen wrangler.jsonc verschilt tussen staging en main.
- [Productie](https://ploeg-b-planning.planningb.workers.dev/) en [staging](https://ploeg-b-planning-test.planningb.workers.dev/) beantwoorden health, start en aanmeldpagina met 200. Vijf afgeschermde API’s per omgeving weigeren anonieme toegang met 401. Mobiele en desktopaanmeldschermen functioneel gecontroleerd zonder een echte code in te dienen. De korte host planningb.workers.dev gaf binnen de meetomgeving 503.
- Beide D1-databases geven quick_check ok en nul foreign key-fouten. Vier afzonderlijke R2-buckets. De productiemonitor van 11.21.06 UTC bevestigt SHA-256 voor gegevens, documentmetadata en bestanden. De vorige meting op de oude versie gaf een fout bij het nieuwe archiefformaat. De eerstvolgende automatische productieback-up op formaat 3 moet nog worden gecontroleerd.

| Onderdeel | Bewijs en huidige stand | Eerstvolgende controle |
|---|---|---|
| Herstel | #49 en #56, 11/11 lokaal, afzonderlijke Cloudflare-proef met 57 tabellen en 3 bestanden, inclusief rollback | Beheerprocedure voor volledig herstel en schaalproef voor grotere archieven. De live herstelknop herstelt alleen planning. |
| Rollen | #50, #53, #55. Op beide live databases 9 ontbrekende overwerkrechten toegevoegd volgens de bestaande matrix. Herhaling 0 wijzigingen, 0 afwijkingen. De 3 gewone rollen hadden op productie geen prognoserechten ingeschakeld. Beheerkeuzes behouden. | Test per account en handeling met persoonlijke en tijdelijke uitzonderingen op staging. |
| Navigatie en UI | #50, #54. Ingelogde lokale browser met fictieve accounts, 41 schermen op twee breedtes, synchronisatie met tweede browsercontext. | Echte aangemelde stagingproef, controle met APK en toegankelijkheidscontrole. |
| Planning en prognose | #53 en #55. 18 synthetische Node 24-berekeningen van 30 dagen met 6, 12 en 24 medewerkers en zes processen, 98,7 tot 212,6 ms. Telkens 12 vrije dagen. | Worker-CPU meten, begeleidings- en uitvalscenario’s praktijktesten. |
| Dienstcontrole | #56. Herstel behoudt gesloten diensten. Mailtaken van 5 en 10 december en cyclus vanaf 30 november geblokkeerd door niet definitief afgesloten diensten. | Na echte dienstafsluiting afleverstatus en checklistmeldingen verifiëren. Geen dienstgegevens aangepast. |
| Extern overwerk | #55. Rechten, duplicaten, conflicten en historische B-regels getest. | Uren en exports per medewerker met aangemeld testaccount vergelijken. |
| Rapporten | #55 en #57. 26 PDF-proeven via renderer, 2 prognose-PDF’s via geïsoleerde browser, twee privacyregressies hersteld. | Echte e-mailontvangst, visuele controle van alle afdrukvarianten en rechten per rapport. |
| APK en push | [Android-build 48967555283](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/48967555283) op ad8a067, build en lint geslaagd, niet-ondertekend artefact 16613847367. Live assetlinks.json komt overeen met het publieke certificaat van de 1.2-broncode. | Fysieke push, biometrie, apparaatintrekking en APK-browserproef met ondertekende app. |
| Bewaking | GitHub-deploymentcontrole op productie herkende 300dd3e. Push en mail hebben de status onbekend. | Volgende nachtelijke back-up verifiëren. Technische bewaking actief houden. Geen eindrapport tot alle acceptatiecriteria zijn bewezen. |

## Historische tussenstanden


## Actieve uitvoering

- PR [#49](https://github.com/emiellotharverhagen-cpu/b-planning/pull/49) en [#50](https://github.com/emiellotharverhagen-cpu/b-planning/pull/50) zijn samengevoegd en gepubliceerd op staging. PR #53 is daarna gepubliceerd via `de94b299e1635b8b91580b021960a88b0070b362` (Cloudflare `af513f81-3aac-4312-8568-17e9feea246d`).
- Basis: `bc99f0f59802563e6f50c806f8ed9414ba76265b`; eerdere commits `8f15b5e`, `9509e76`, `bc99f0f` gecontroleerd.
- Dit wijzigingspakket: `Complete database archives and verified isolated document recovery` (exacte SHA beschikbaar in de geschiedenis van dit bestand).
- Automatische uitvoeringstaken tijdelijk gepauzeerd tijdens deze handmatige uitvoering om concurrerende wijzigingen te voorkomen. Technische bewaking actief. Hervat uitvoeringstaken bij overdracht zolang de opdracht open is.
- PR #7 gemerged (`5fcbebd`), #12 gemerged (`9ecc399`), #40 gemerged (`ca5ff88`). #49 was de enige open PR bij aanvang.

## Back-ups en herstel — eerste prioriteit

Uitgevoerd in PR #49:

- Formaat 3: consistente D1-batch voor alle bestaande applicatietabellen, inclusief documentmetadata, rechten, accounts, voorkeuren en nieuwe tabellen. Tabelschema en kolommen vastgelegd.
- Expliciete uitsluitingen: recursieve back-upcatalogus `pb_backups`/`pb_backup_values`; SQLite/Cloudflare-infrastructuur en `d1_migrations` vallen buiten applicatieherstel.
- Snapshotgebonden documentkopieën met SHA-256, HTTP-metadata en R2-custom-metadata; controle van iedere metadatareferentie en bestandsgrootte.
- Manifest bindt database én documentindex aan dezelfde digest. Oudere back-ups worden als gedeeltelijk herkenbaar gehouden; nooit gepresenteerd als volledige dekking.
- Systeemstatus en handmatige verificatie controleren R2-bestandsinhoud opnieuw.
- Volledig herstel naar expliciet geïsoleerde, vooraf geïnitialiseerde database. R2-bestanden eerst onder nieuwe sleutels; één D1-transactie wisselt alle verwijzingen. Bij fout blijven bestaande bestanden en database behouden; alleen tijdelijke herstelbestanden worden verwijderd.
- Lokale snapshots worden alleen opgeschoond na een nieuw geverifieerd extern exemplaar. Extern: 90 dagen en minimaal 14 geverifieerde recente snapshots; ongeldige en oude gedeeltelijke back-ups blijven behouden.
- Gevoelige volledige databasearchieven worden niet toegevoegd aan de bestaande planning-JSON-download voor supervisors.

Bewijs:

- Ongewijzigde basis: `npm run check`: **306/306 geslaagd**.
- Back-upsuite in GitHub CI: **316/316 geslaagd**, run `48707035138`, commit `75ce657`. Gecombineerd met navigatie: **320/320 geslaagd**, staging CI-run `48707613498`, commit `6295ff0`. Cloudflare release gate bevestigt 320 tests, twee migratietests en een schone dependency-audit.
- D1-rechtenmigratie: **2/2 Python-tests geslaagd**.
- `npm audit --omit=dev --audit-level=low` en testafhankelijkheden: **0 kwetsbaarheden**.
- Volledig lokaal applicatieherstel: **10/10 tests geslaagd** (inbegrepen in suite). Succes, ontbrekend/beschadigd bestand, fout digest, R2-schrijffout, afgedwongen SQL-rollback, documentmetadata, BLOB, FK/quick_check.
- Echte Cloudflare D1/R2-herstelproef: **15/15 controles geslaagd**, zes fictieve tabellen en één PDF. Zie [bewijs](evidence/2026-12-10-r2-restore-drill.json) en reproduceerbare [harness](../scripts/qa/backup-drill.mjs).
- Tijdelijke test-Worker deployment: `0770a284f2ab4030be08d31d1a09e142`. Publiek endpoint na de proef uitgeschakeld.
- Bron-D1 `5c8287bd-65d9-476b-b1e0-1ae4efc1510a`; doel-D1 `bfdad22b-7622-4080-ae3f-5765d265ba16`. Buckets `ploeg-b-drill-20261210-{documents,restored,backups}`. Bevatten uitsluitend fictieve gegevens.
- Live bindings gecontroleerd: productie DB `e1eca765-a74e-4e3e-927e-587880cae2a7`, staging DB `e7c1ea96-dd27-496d-998b-49c35bb603b4`; back-up- en documentbuckets gescheiden.

Nog open:

- Aangemelde functionele stagingcontrole in browser/APK nog open. Live publieke healthcheck en anonieme API-weigering zijn geslaagd; dit vervangt geen aangemelde praktijktest.
- Productieherstelpunt en onafhankelijke R2-verificatie zijn voltooid, zie releasebewijs hieronder. Main-integratie, productiepublicatie en live eindcontrole nog open; geen productiepublicatie zonder de resterende stagingcontrole.
- Beheerdersinterface voor volledig applicatieherstel: bestaande `/api/restore` blijft planningherstel; nieuwe volledige herstelroutine is opzettelijk alleen voor geïsoleerde omgevingen toegankelijk. Productieherstel vereist onderhouds-/concurrencybeveiliging en afzonderlijke autorisatietests.
- Opschoning van ongepubliceerde documentkopieën na afgebroken back-up en oude herstelbestanden; geen automatische verwijdering zonder bewezen referentieveiligheid.
- Schaaltest bij grote archieven: huidige implementatie gebruikt één D1-batch en per bestand een geheugenbuffer. Geen onbewezen claim over onbeperkte omvang of Worker CPU.

## Overige onderdelen

| Onderdeel | Status en uitgevoerd bewijs | Commit / PR / deployment | Resterend / eerstvolgende concrete actie |
|---|---|---|---|
| GitHub/integratie | #7/#12/#40/#49/#50 gemerged; main volledig voorouder van staging; geen force push | `6295ff0`, PR #49/#50 | Productieconfiguratie behouden bij main-integratie |
| Rollen/rechten | Bestaande positieve/negatieve suites en 2 migratietests geslaagd | Basis bc99f0f + #49 | Iedere route/handeling inventariseren; uitzonderingen, intrekking en API live bevestigen |
| Mobiele navigatie | Operator-PUT gerepareerd; rechtenverlies persistent opgeschoond; positieve/negatieve API-tests geslaagd | `d93bab9`, PR #50, staging `556b34bd-ddcb-46aa-8af4-9fd456bcadb3` | Echte browser/APK-apparaatsynchronisatie controleren |
| Intelligente planning | Bestaande planningssuite geslaagd | Basis bc99f0f | Praktijkgevallen gedeeltelijke beschikbaarheid, begeleiding en herverdeling nalopen |
| Prognose | Bestaande serverpariteitstest geslaagd; snapshot-tabel valt onder dynamische back-updekking | #49 | 7/14/30 dagen live en CPU/prestaties meten |
| Dienstregistratie/controle | Bestaande sluit-/heropen-/concept-/concurrentietests geslaagd | Basis bc99f0f | Desktop/mobiele praktijkcontrole en herinneringen |
| Extern overwerk | Bestaande functionele tests geslaagd; volledige tabel en compatibele export opgenomen | #49 | Rechten per bewerken/verwijderen en alle rapportagevarianten controleren |
| Rapportages/documenten | Bestaande renderer-/documenttests geslaagd; herstel metadata en bestanden bewezen | #49 | Alle PDF-varianten visueel, printrechten, mailontvangst |
| Meldingen/APK | Bestaande push-/apparaat-/negatieve tests geslaagd | Basis bc99f0f | Fysieke ontvangst niet getest; browser/Android-ontvangstbewijs nodig |
| Betrouwbaarheid | Dependency-audits schoon; backup-integriteit en echte D1/R2-proef geslaagd | #49 | Live systeemstatus, sessies/PIN/biometrie en performance verder controleren |
| UI desktop/mobiel | Bestaande HTML-/layouttests geslaagd | Basis bc99f0f | Echte visuele browsercontrole alle pagina's nog niet uitgevoerd |
| Publicatie | PR #49 en #50 op staging gepubliceerd; main nog ongewijzigd | Staging `556b34bd-ddcb-46aa-8af4-9fd456bcadb3` | Aangemelde stagingcontrole, productieintegratie en live eindcontrole |
| Eindrapport/automatisering | Niet afgerond | Geen PDF | Pas na volledige aantoonbare afronding PDF en uitvoeringstaak definitief uitschakelen |

Een geautomatiseerde test, provideracceptatie of codecontrole is geen bewijs van fysieke pushontvangst of volledig functionerende productie. Hervat bij de hierboven genoemde concrete acties; herhaal controles alleen na relevante wijzigingen of nieuwe fouten.

## Vervolg: mobiele navigatie

- Eerste upload `29c81d0` had een afgekapt Worker-bestand; CI-run `48601341202` faalde. Hersteld in `75ce657` met identieke lokale/remote Git-blobhash; CI-run `48707035138` geslaagd. Navigatiebranch eveneens hersteld in `d93bab9`, CI-run `48707040264` geslaagd. Foute commits blijven in de geschiedenis; geen force push.
- Concrete fout gerepareerd: de algemene API-schrijfblokkade voor operators stond vóór de mobiele-navigatieroute. Daardoor werd opslaan ondanks het juiste aanpasrecht geweigerd. Uitsluitend de eigen mobiele-navigatie-PUT passeert nu die algemene blokkade; de eigen route blijft bekijken/aanpassen/CSRF/rechten controleren.
- Snelkoppelingen waarvoor rechten vervallen worden voortaan in D1 verwijderd. Opnieuw toekennen van rechten brengt verwijderde snelkoppelingen niet terug. Vergelijk-en-wijzig voorkomt overschrijven van gelijktijdige voorkeurswijzigingen.
- Nieuwe echte Worker-API-tests: vier rollen, anoniem, max. vier, dubbele/verboden routes, CSRF, accountisolatie, reset, persoonlijke intrekking, verlopen tijdelijke uitzondering, onafhankelijk bekijken/aanpassen en gelijktijdige wijziging. Gerichte suite **19/19 geslaagd**.
- PR #50 samengevoegd in `6295ff01cf18c39cb005ede38a0756ef444e4c2a`; Cloudflare-build `21f113d9-618a-443b-989d-a5d854fc0e9d` heeft de release gate en deployment succesvol afgerond. Fysieke APK/browser-synchronisatie niet geclaimd.

## Releasebewijs 11 december 2026

- PR #49 stagingmerge `5e562e91dab0767a2e3c415089c1e14df9b8661e`; Cloudflare-build `7ddc4694-93ea-4430-99ce-a3507e345ad3` succesvol.
- PR #50 stagingmerge `6295ff01cf18c39cb005ede38a0756ef444e4c2a`; Cloudflare-versie `556b34bd-ddcb-46aa-8af4-9fd456bcadb3`, publicatie voltooid 11 december 2026 om 04:43 CET.
- Stagingherstelpunt `863acb42-64c5-4fc5-b2cd-a664e5f304bc`: alle 57 applicatietabellen, 0 documenten, SHA-256 `874ac07f231dc03b44859fadb1233e1082a9b46b0defddfb54ed89af34de47d3`. Aangemaakt en geverifieerd met dezelfde archiefmodule via tijdelijke onderhouds-Worker, niet via de aangemelde applicatieroute.
- Productieherstelpunt `05be8580-d23c-4465-aafa-20d1a0cba21f`: alle 56 applicatietabellen en 2 documenten, SHA-256 `98e64d9595d63d030ccf25eaf9eda27be09ac39e022d0d42dd69c90fde28fc56`. Tweede afzonderlijke HTTP-aanvraag heeft het volledige R2-archief opnieuw gelezen en met de D1-manifestdigest vergeleken: `verified`.
- Beide tijdelijke onderhouds-endpoints uitgeschakeld na gebruik. Productiegegevens alleen gelezen; uitsluitend back-upcatalogus en nieuwe back-upobjecten toegevoegd. Geen herstel uitgevoerd op productie.
- Live D1-controle: beide databases `quick_check=ok`, geen FK-fouten en 0 verweesde documentversies. Productie bevat 2 documentversies, totaal 1.646.349 bytes. Bindings na stagingdeploy nog steeds gescheiden.
- Staging `/api/health`: HTTP 200, environment `staging`, header `isolated-test`; anonieme `/api/bootstrap` en `/api/mobile-navigation`: HTTP 401. Gemeten externe rondreistijd bevat de uitvoeringsproxy en is geen Worker-CPU-meting.
- De opgegeven root-URL `https://planningb.workers.dev` levert vanuit de uitvoeringsomgeving HTTP 503. Geconfigureerde productie-Worker en de bestaande systeemmonitor gebruiken `https://ploeg-b-planning.planningb.workers.dev`; De canonieke productie-URL is gecontroleerd: `/api/health` HTTP 200, environment `production`; anonieme bootstrap HTTP 401.
- Bewijsbestanden: [herstelpunten](evidence/2026-12-11-checkpoints.json), [publieke HTTP-controles](evidence/2026-12-11-public-http.json). Geen persoonsgegevens of credentials opgenomen.
- Blokkade voor volledige functionele eindcontrole: aangemelde testbrowsersessie ontbreekt; fysieke Android-push en e-mailontvangst niet waargenomen.
- Eerstvolgende actie: aangemelde stagingpraktijktest uitvoeren, veilige main-integratie met behoud van productieconfiguratie en groene CI, daarna productiepublicatie. Volledig productieherstel en overige open punten blijven expliciet open.

## Prognose-API-regressie 11 december 2026

- Nieuwe uitvoerbare `tests/forecast-api.test.mjs`: 7/14/30 kalenderdagen inclusief vrije dagen, zesdiensten-cyclus, D1-opslag, generatornaam/tijdstip, bekijken/genereren apart, directe persoonlijke intrekking, verlopen uitzondering, ongeldige datum/periode, CSRF en onveranderde snapshot bij weigering.
- Gerichte API-suite 3/3 geslaagd. Volledige lokale `npm run check`: **323/323 geslaagd**, 0 mislukt/overgeslagen. CI van de nieuwe testcommit volgt; dit zijn lokale uitslagen, geen fysieke browserproeven.
- Beide GitHub-workflows zijn actief: System tests (`431013453`) en Android release APK (`439810637`). De Android-buildworkflow is apart aan `android-release-1.2` gekoppeld; er is in deze uitvoering geen nieuwe APK gebouwd of fysieke pushontvangst bevestigd.
- PR #51 met releasebewijzen is gemerged in staging (`65709e4`). Productievoorstel [#52](https://github.com/emiellotharverhagen-cpu/b-planning/pull/52) is een concept; oorspronkelijke releasehead `95f47cf` heeft groene CI (`48708285115`). Main is nog niet gewijzigd.

## Eerdere R2-archieven gecontroleerd

- Alle 20 aanwezige productiearchieven onder `ploeg-b/` daadwerkelijk gelezen op 11 december 2026 om 04:49 CET, uitsluitend leesoperaties. [Volledig resultaat](evidence/2026-12-11-historical-archive-audit.json).
- 1 nieuw formaat-3-archief volledig geverifieerd: 56 tabellen en 2 documenten.
- 8 formaat-2-archieven hebben een overeenkomende oorspronkelijke SHA-256 voor de database-items, maar geen documentintegriteitsindex. Dit bewijst geen volledige databasedekking of documentherstel.
- 11 oudere archieven hebben geen oorspronkelijke SHA-256-manifest. Hun oorspronkelijke integriteit kan niet achteraf worden bewezen; zij zijn niet als geslaagd gemarkeerd.
- Geen aantoonbare hashafwijking in de 9 archieven die een oorspronkelijke digest hebben. Geen oud archief verwijderd of aangepast. De nieuwe veilige bewaartermijn telt deze 19 oude gedeeltelijke/onverifieerbare archieven niet mee als volledig geverifieerde herstelkopieën.
- De prognose-API-commit `9b8a6b4` heeft groene GitHub CI, run `48708556932`.

## 12 december — back-upstatus en browsercontrole

- PR #53 met historische controle en prognosetests afgerond. CI [48708764335](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/48708764335) geslaagd voor `1ab6ac0`. Productievoorstel #52 is nog een concept.
- Staging heeft om 02.00.43 UTC automatisch herstelpunt `a571bdbb-66c3-4574-889f-e566aa1b4fb6` gemaakt (formaat 3, extern bevestigd). Productie draaide om 02.00.29 UTC nog op formaat 2. Het nieuwe formaat moet voor publicatie opnieuw worden veiliggesteld.
- De monitor meldde voor staging ten onrechte simulatie bij de back-ups. De nieuwe versie toont de werkelijke uitkomst. E-mail en push blijven simulaties op staging.
- Oude archieven met een geldige gegevensdigest en zonder documentindex worden als gedeeltelijk getoond. Onbekend formaat, ontbrekende tabel en onvolledige rij blokkeren volledige verificatie. 19 van 19 gerichte back-upcontroles geslaagd.
- Chromium 158.0.8127.0 met geïsoleerde lokale staging-Worker en fictieve gegevens. Op 390 px liep de rechtenmatrix 53 px buiten het scherm. Negen directe links toonden de dienstpagina. De gebundelde datumcode gaf op het aanmeldscherm een fout. Deze drie problemen zijn gecorrigeerd.
- [Browserproef](../scripts/qa/browser-check.py) via `node tests/qa-browser.mjs` met Python Playwright en Chromium (eventueel PB_CHROMIUM). Alle 41 routes geopend op zowel 1440 als 390 px. In alle 82 gevallen klopten de actieve route, paginabreedte en zichtbaarheid van de navigatie. Geen JavaScript-fouten. Volgorde gewijzigd, voorbeeld bekeken, opgeslagen en teruggezet. Beide wijzigingen door een tweede aangemelde browsercontext gelezen.
- De browserproef gebruikt geen live toegangsgegevens of fysiek toestel. Aangemelde controle op het gepubliceerde stagingdomein, fysieke push, volledig beheerherstel en overige open punten blijven apart te bevestigen.

## 12 december — extern overwerk en afdrukrechten

- PR #54 met commit 4444e49 is na groene CI [48965611975](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/48965611975) samengevoegd naar staging (39a9f13). Cloudflare-build ca83ea90-578c-42b6-9ee9-2d6a33e3c59f is geslaagd, versie 16e1301b-a764-4333-baac-1ecb83eeef36.
- Toevoegen, wijzigen en verwijderen van extern overwerk hebben afzonderlijke rechten naast het algemene beheerrecht. Kijk bij persoonlijke uitzonderingen ook de drie actierechten na. Het scherm en de exports filteren op medewerker en maand. Nieuwe registraties voor eigen ploeg B, duplicaten en verouderde wijzigingen worden geweigerd. Oude B-regels blijven bewerkbaar.
- De server controleert de bevoegdheid bij afdrukken van intelligente planning en prognose. Een vervangen prognose kan niet per ongeluk met oude gegevens worden afgedrukt. Rechten op bekijken en genereren blijven afzonderlijk getest.
- Lokale Node 24-controle met npm run check geslaagd, 329/329. Geïsoleerde Chromium-proef met 30 kalenderdagen, 155 ms gemeten tussen klik en antwoord op deze machine. Beide afdrukverzoeken HTTP 200, drie staande en vijf liggende pagina’s met tekst. Geen meting van Cloudflare CPU of fysieke afdruk. Herhaal met node tests/qa-browser.mjs --forecast-pdf en PyMuPDF.
- Volgende stap is CI voor dit pakket, stagingpublicatie en functionele controles. De productieback-up van 11 december wordt vóór integratie opnieuw gemaakt en geverifieerd.

## 12 december — staging en herstel van afgesloten diensten

- PR #55 (5fa957f) samengevoegd na [CI 48966232516](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/48966232516). Staging f5d37ee gepubliceerd via Cloudflare 00e06ec1-72fd-41c5-9578-50049959d604, versie 732fc84a-1303-4ca4-a6b5-62a529331f8b.
- Live start, login en health geslaagd. Vijf afgeschermde API’s leverden anoniem 401. Mobiele cijfertoetsen en desktopinvoer gecontroleerd met de live aanmeldpagina via een HTTPS-transport voor Chromium, zonder inloggen. Aangemelde proeven op geïsoleerde stagingcode opnieuw geslaagd, 82 schermen en beide PDF-standen.
- Beide D1-databases geven quick_check ok en geen foreign key-fouten. Live koppelingen gebruiken vier afzonderlijke R2-buckets. Automatisch stagingarchief a571bdbb-66c3-4574-889f-e566aa1b4fb6 opnieuw uitgelezen en geverifieerd met 57 tabellen en 0 documenten.
- Productieherstelpunt 65d2285c-30a1-4d5b-b370-bb1ed99ce279 uit R2 opnieuw geverifieerd met 56 tabellen en 2 documenten. SHA-256 fbc3dba4ed39b98370079adb286e300250cc6ba28f06d8f8f421f2b498cbcc78. Tijdelijke onderhoudsroutes uitgeschakeld. Releasevoorstel #52 (201f4d3) nog niet samengevoegd.
- Extra hersteltest met afgesloten dienst gaf PB_SHIFT_LOCKED. De hersteltransactie zet de vergrendelingen nu als laatste terug zonder triggers uit te zetten. 11/11 lokale herstelcontroles geslaagd inclusief herhaalde terugzetting en blokkade van een verwijdering na herstel. Volgende stap is een geïsoleerde proef met het echte databaseschema en alleen fictieve records.

## 12 december — Cloudflare-herstelproef en rapportageprivacy

- PR #56 met commit b6f22b7 samengevoegd na [CI 48966856778](https://github.com/emiellotharverhagen-cpu/b-planning/actions/runs/48966856778). Staging 31df93e gepubliceerd via Cloudflare 6456fe80-e290-4993-b1eb-4d450b12c8ac, versie 8905b4bb-1c84-47ac-be72-0ee5cfddc162. Alle 330 tests en 2 migratieproeven geslaagd.
- Geïsoleerde D1-proef met 57 applicatietabellen en de indexen en triggers van staging, uitsluitend fictieve gegevens. Drie bestanden, een opzettelijke SQL-fout met rollback, succesvol herstel en daarna opnieuw blokkade van een verwijdering in de gesloten dienst. [Meetresultaten](evidence/2026-12-12-closed-shift-restore.json). Testendpoint uitgeschakeld.
- Volgende productieherstelpunt 812dd41d-2b81-477a-9129-073404720537 uit R2 opnieuw gecontroleerd, 56 tabellen en 2 documenten. SHA-256 01d99529c7df2488d5e1906dbd76b95aea724e39d7456b33997aa409184f8a3b.
- Rapportageprivacy had twee reproduceerbare fouten. In afgeschermde rapporten bleven namen of afwezigheidsredenen in notities, titels van checklistpunten en overwerkopmerkingen staan. Vrije tekst wordt in beide afgeschermde standen weggelaten met behoud van uren en uitvoeringsstatus. 9/9 gerichte tests en 332/332 lokale tests geslaagd. Volgende stap is CI en productievoorstel #52 bijwerken na staging en hercontrole van het herstelpunt.
- Lokale proef met Chromium via node tests/qa-browser.mjs --reports-pdf. Alle 13 selecties in staande en liggende weergave gegenereerd. Afdrukstand, inhoud en fictieve namen in de afgeschermde selectie gecontroleerd. De proef gebruikt de renderer rechtstreeks met lokale testgegevens en toetst geen verzending of fysieke printer.
