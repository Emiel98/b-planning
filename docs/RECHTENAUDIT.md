# Rechtenaudit (empirisch)

> Automatisch gegenereerd door `node scripts/qa/rights-matrix.mjs --doc` (P7.5). Iedere bevoegdheid is afzonderlijk via de echte server getest met fictieve accounts: intrekken bij een rol die haar standaard heeft (supervisor of 2e man) en toekennen aan een operator, telkens in de lopende sessie. `tests/rights-matrix.test.mjs` bewaakt de uitkomst.

Geteste API-routes (GET): 41. Routes waarop een bevoegdheid geen GET-effect heeft, worden bij schrijfacties (POST/PUT) of in een module gecontroleerd; zie de kolom *Server*. 

| Bevoegdheid | Omschrijving | Standaard | Server controleert in | Intrekking/toekenning direct in sessie | Ingetrokken → geweigerd | Toegekend → toegankelijk |
|---|---|---|---|---|---|---|
| `extern_overwerk.eigen_bekijken` | Eigen extern overwerk bekijken | Supervisor, Operator | `worker.js` | ja | — | — |
| `extern_overwerk.beheren` | Extern overwerk van alle medewerkers openen | Supervisor | `worker.js` | ja | `/api/external-overtime` | `/api/external-overtime` |
| `dienst.bekijken` | Dienst bekijken | Supervisor, 2e man, Operator | `production-plan.js`, `worker.js` | ja | `/api/personnel-forecast`, `/api/production-plan` | — |
| `dienst.bewerken` | Dienst bewerken en opslaan | Supervisor, 2e man | `production-plan.js`, `staging-worker.js`, `worker.js` | ja | — | — |
| `dienst.heropenen` | Dienst heropenen | Supervisor | `app-settings.js`, `worker.js` | ja | — | — |
| `dienst.definitief_afsluiten` | Dienst definitief afsluiten | Supervisor | `worker.js` | ja | — | — |
| `rooster.bekijken` | Rooster bekijken | Supervisor, 2e man, Operator | `worker.js` | ja | — | — |
| `rooster.bewerken` | Rooster bewerken | Supervisor, 2e man | `worker.js` | ja | — | — |
| `vakantie.bewerken` | Vakantiebeheer via algemene gegevensopslag | Supervisor | `worker.js` | ja | — | — |
| `controle.bekijken` | Dienstcontrole bekijken | Supervisor, 2e man | `worker.js` | ja | — | — |
| `uren.bekijken` | Uren en overzichten bekijken | Supervisor, 2e man | `worker.js` | ja | — | — |
| `rapportages.bekijken` | Rapportages bekijken | Supervisor, 2e man | `worker.js` | ja | `/api/report-history` | — |
| `rapportages.genereren` | Rapportages genereren | Supervisor, 2e man | `worker.js` | ja | `/api/report-history` | — |
| `operators.bekijken` | Operators bekijken | Supervisor, 2e man | `production-plan.js`, `worker.js` | ja | `/api/personnel-forecast`, `/api/production-plan` | — |
| `operators.beheren` | Operators beheren | Supervisor | `worker.js` | ja | — | — |
| `werkzaamheden.beheren` | Werkzaamheden en kwalificaties beheren | Supervisor | `worker.js` | ja | — | — |
| `instellingen.bekijken` | Instellingen bekijken | Supervisor, 2e man | `worker.js` | ja | — | — |
| `instellingen.bewerken` | Instellingen aanpassen | Supervisor | `app-settings.js`, `worker.js` | ja | — | — |
| `meldingen.versturen` | Meldingen versturen | Supervisor | `document-centre.js`, `worker.js` | ja | — | — |
| `audit.bekijken` | Wijzigingsgeschiedenis bekijken | Supervisor | `worker.js` | ja | — | — |
| `backups.beheren` | Herstelpunten beheren | Supervisor | `admin-dashboard.js`, `worker.js` | ja | — | — |
| `diensttaken.task_delete` | Open diensttaken verwijderen | Supervisor | `worker.js` | ja | — | — |
| `diensttaken.task_edit` | Open diensttaken wijzigen | Supervisor | `worker.js` | ja | — | — |
| `diensttaken.own_view` | Eigen diensttaken bekijken | Supervisor, 2e man, Operator | `worker.js` | ja | — | — |
| `diensttaken.own_done` | Eigen diensttaken afvinken | Supervisor, 2e man, Operator | `worker.js` | ja | — | — |
| `diensttaken.all_view` | Alle diensttaken bekijken | Supervisor, 2e man | `worker.js` | ja | — | — |
| `diensttaken.all_done` | Alle diensttaken afvinken | Supervisor | `worker.js` | ja | — | — |
| `diensttaken.single` | Eenmalige taken toevoegen | Supervisor | `worker.js` | ja | — | — |
| `diensttaken.rule_create` | Standaardtaken toevoegen | Supervisor | `worker.js` | ja | — | — |
| `diensttaken.rule_edit` | Standaardtaken wijzigen | Supervisor | `worker.js` | ja | — | — |
| `diensttaken.rule_delete` | Standaardtaken verwijderen | Supervisor | `worker.js` | ja | — | — |
| `diensttaken.rule_toggle` | Standaardtaken activeren en deactiveren | Supervisor | `worker.js` | ja | — | — |
| `diensttaken.assign` | Taken toewijzen | Supervisor | `worker.js` | ja | — | — |
| `diensttaken.reassign` | Taken opnieuw toewijzen | Supervisor | `worker.js` | ja | — | — |
| `diensttaken.history` | Takenhistorie bekijken | Supervisor, 2e man | `worker.js` | ja | — | — |
| `diensttaken.reminder` | Automatische taakherinneringen ontvangen | Supervisor, 2e man | `worker.js` | ja | — | — |
| `diensttaken.reminder_settings` | Herinneringsinstellingen beheren | Supervisor | `worker.js` | ja | — | — |
| `documenten.bekijken` | Documenten bekijken | Supervisor, 2e man, Operator | `document-centre.js`, `handbooks.js`, `worker.js` | ja | `/api/documents`, `/api/documents/archive`, `/api/documents/confirm`, `/api/documents/delete`, `/api/documents/download`, `/api/documents/upload` | — |
| `documenten.beheren` | Documenten uploaden, versiebeheer en archiveren | Supervisor | `document-centre.js`, `worker.js` | ja | `/api/documents/archive`, `/api/documents/confirm`, `/api/documents/delete`, `/api/documents/upload` | `/api/documents/archive`, `/api/documents/confirm`, `/api/documents/delete`, `/api/documents/upload` |
| `documenten.leesstatus` | Leesbevestigingen van medewerkers bekijken | Supervisor | `document-centre.js`, `worker.js` | ja | — | — |
| `supervisor.dashboard` | Supervisor-dashboard bekijken | Supervisor | `worker.js` | ja | `/api/supervisor-dashboard` | — |
| `handboeken.beheren` | Handboeken controleren en publiceren (handbooks.js) | alleen hoofdbeheerder | `handbooks.js`, `worker.js` | ja | — | — |
| `dienst.voortijdig_afsluiten` | Dienst voortijdig definitief afsluiten | Supervisor | `worker.js` | ja | — | — |
| `mobiele_navigatie.bekijken` | Mobiele navigatie bekijken | Supervisor, 2e man, Operator | `worker.js` | ja | `/api/mobile-navigation` | — |
| `mobiele_navigatie.bewerken` | Eigen mobiele navigatie aanpassen | Supervisor, 2e man, Operator | `worker.js` | ja | — | — |
| `rollen.bekijken` | Rollenmatrix bekijken | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `rollen.controle` | Rechtenmatrix controleren | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `rollen.voorbeeld` | Standaardrechten per rol bekijken | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `rollen.historie` | Rechtenhistorie bekijken | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `instellingen.menuvolgorde` | Menuvolgorde aanpassen | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `systeemstatus.bekijken` | Systeemstatus bekijken | alleen hoofdbeheerder | `admin-dashboard.js`, `worker.js` | ja | — | `/api/system-status` |
| `systeemstatus.controles` | Systeemcontroles uitvoeren | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `planning.leidinggevende_instellingen` | Leidinggevende uren en vervanging instellen | alleen hoofdbeheerder | `app-settings.js`, `worker.js` | ja | — | — |
| `planning.functiebeperkingen` | Functiegebonden inzetbeperkingen wijzigen | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `testcentrum.bekijken` | Testcentrum en schermformaten bekijken | Supervisor | `staging-worker.js`, `worker.js` | ja | — | — |
| `testcentrum.scenario` | Fictief dienstscenario laden | alleen hoofdbeheerder | `staging-worker.js`, `test-centre.js`, `worker.js` | ja | — | — |
| `testcentrum.simuleren` | Berichten en rapportagecontrole simuleren | alleen hoofdbeheerder | `staging-worker.js`, `worker.js` | ja | — | — |
| `testcentrum.logboek` | Simulatieboek en testbijlagen bekijken | alleen hoofdbeheerder | `staging-worker.js`, `worker.js` | ja | — | — |
| `extern_overwerk.eigen_toevoegen` | Eigen extern overwerk toevoegen | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `extern_overwerk.eigen_wijzigen` | Eigen extern overwerk wijzigen | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `extern_overwerk.eigen_verwijderen` | Eigen extern overwerk verwijderen | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `planning.voorkeurbeleid` | Voorkeursvolgorde en tijdelijke voorkeur instellen | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `planning.voorkeur_intrekken` | Voorkeursvolgorde en tijdelijke voorkeur verwijderen | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `werkzaamheden.kwalificaties_verwijderen` | Kwalificatieregistraties verwijderen | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `planning.bezettingsbeleid` | Bezettingsplafond en tijdelijke afwijking wijzigen | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `planning.bezetting_intrekken` | Tijdelijke bezettingsafwijking intrekken | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `planning.combineerbaarheid` | Combineerbaarheid werkzaamheden wijzigen | alleen hoofdbeheerder | `worker.js` | ja | — | — |
| `planning.intelligent` | Intelligente planning bekijken | Supervisor, 2e man | `production-plan.js`, `worker.js` | ja | `/api/production-plan` | — |
| `planning.prognose` | Personeelsprognose bekijken | Supervisor, 2e man | `worker.js` | ja | `/api/personnel-forecast` | — |
| `planning.roostervrij` | Roostervrije diensten van medewerkers instellen | Supervisor | `worker.js` | ja | — | — |
| `dienst.historisch_wijzigen` | Historische diensten wijzigen | Supervisor | `staging-worker.js`, `worker.js` | ja | — | — |
| `uren.corrigeren` | Uren corrigeren | Supervisor | `worker.js` | ja | — | — |
| `ziekte.registreren` | Ziekmeldingen registreren | Supervisor, 2e man | `worker.js` | ja | — | — |
| `vakantie.alle_bekijken` | Alle vakanties bekijken | Supervisor, 2e man | `production-plan.js`, `worker.js` | ja | `/api/personnel-forecast`, `/api/production-plan` | — |
| `vakantie.eigen_bekijken` | Eigen vakanties bekijken | Supervisor, 2e man, Operator | `worker.js` | ja | — | — |
| `operators.toevoegen` | Operators toevoegen | Supervisor | `worker.js` | ja | — | — |
| `operators.wijzigen` | Operators wijzigen | Supervisor | `worker.js` | ja | — | — |
| `operators.verwijderen` | Operators verwijderen | alleen hoofdbeheerder | `test-centre.js`, `worker.js` | ja | — | — |
| `kwalificaties.bekijken` | Kwalificaties bekijken | Supervisor, 2e man, Operator | `production-plan.js`, `worker.js` | ja | `/api/personnel-forecast`, `/api/production-plan` | — |
| `werkzaamheden.bekijken` | Werkzaamheden bekijken | Supervisor, 2e man, Operator | `production-plan.js`, `worker.js` | ja | `/api/personnel-forecast`, `/api/production-plan` | — |
| `operators.minimum_bekijken` | Minimale bezetting bekijken | Supervisor, 2e man, Operator | `production-plan.js`, `worker.js` | ja | `/api/personnel-forecast`, `/api/production-plan` | — |
| `uren.eigen_bekijken` | Eigen uren bekijken | Supervisor, 2e man, Operator | `worker.js` | ja | — | — |
| `planning.productie_correctie` | Productieberekening handmatig corrigeren binnen de ingestelde grens | alleen hoofdbeheerder | `process-plan.js`, `production-plan.js`, `worker.js` | ja | — | — |
| `productie.proces_bekijken` | Procesbeheer bekijken | Supervisor, 2e man | `process-plan.js`, `worker.js` | ja | `/api/process` | `/api/process` |
| `productie.stappen_beheren` | Processtappen toevoegen, wijzigen en ordenen | alleen hoofdbeheerder | `process-plan.js`, `worker.js` | ja | — | — |
| `productie.stappen_verwijderen` | Processtappen verwijderen | alleen hoofdbeheerder | `process-plan.js`, `test-centre.js`, `worker.js` | ja | — | — |
| `productie.installaties_beheren` | Installaties toevoegen, wijzigen en koppelen | alleen hoofdbeheerder | `process-plan.js`, `worker.js` | ja | — | — |
| `productie.installaties_verwijderen` | Installaties verwijderen | alleen hoofdbeheerder | `process-plan.js`, `worker.js` | ja | — | — |
| `productie.storingen` | Storing en beschikbaarheid van installaties melden | Supervisor, 2e man | `process-plan.js`, `worker.js` | ja | — | — |
| `productie.routes_beheren` | Productieroutes toevoegen en wijzigen | alleen hoofdbeheerder | `process-plan.js`, `worker.js` | ja | — | — |
| `productie.routes_verwijderen` | Productieroutes verwijderen | alleen hoofdbeheerder | `process-plan.js`, `worker.js` | ja | — | — |
| `productie.producten_beheren` | Producten toevoegen en wijzigen | alleen hoofdbeheerder | `process-plan.js`, `worker.js` | ja | — | — |
| `productie.producten_verwijderen` | Producten verwijderen | alleen hoofdbeheerder | `process-plan.js`, `worker.js` | ja | — | — |
| `productie.eenheden_beheren` | Eenheden en omzettingen toevoegen en wijzigen | alleen hoofdbeheerder | `process-plan.js`, `worker.js` | ja | — | — |
| `productie.eenheden_verwijderen` | Eenheden en omzettingen verwijderen | alleen hoofdbeheerder | `process-plan.js`, `worker.js` | ja | — | — |
| `productie.orders_berekenen` | Productieorders berekenen | Supervisor, 2e man | `process-plan.js`, `worker.js` | ja | — | — |
| `productie.orders_toepassen` | Productieorders toepassen op de personeelsplanning | Supervisor | `process-plan.js`, `worker.js` | ja | — | — |
| `beheer.dashboard` | Beheerdersdashboard bekijken | alleen hoofdbeheerder | `test-centre.js`, `worker.js` | ja | — | `/api/admin-dashboard` |
| `instellingen.centraal_bekijken` | Centraal instellingenbeheer bekijken | alleen hoofdbeheerder | `test-centre.js`, `worker.js` | ja | — | — |
| `instellingen.centraal_wijzigen` | Instellingen rechtstreeks wijzigen in het centrale instellingenbeheer | alleen hoofdbeheerder | `app-settings.js`, `worker.js` | ja | — | — |
| `instellingen.centraal_herstellen` | Instellingen terugzetten naar de standaardwaarde | alleen hoofdbeheerder | `app-settings.js`, `test-centre.js`, `worker.js` | ja | — | — |
| `instellingen.eerdere_herstellen` | Instellingen terugzetten naar een eerdere waarde | alleen hoofdbeheerder | `app-settings.js`, `worker.js` | ja | — | — |
| `instellingen.geschiedenis` | Wijzigingsgeschiedenis van instellingen bekijken | alleen hoofdbeheerder | `app-settings.js`, `test-centre.js`, `worker.js` | ja | — | — |
| `instellingen.exporteren` | Niet-vertrouwelijke instellingen exporteren | alleen hoofdbeheerder | `app-settings.js`, `test-centre.js`, `worker.js` | ja | — | — |
| `instellingen.importeren` | Instellingen importeren na voorbeeld en bevestiging | alleen hoofdbeheerder | `app-settings.js`, `test-centre.js`, `worker.js` | ja | — | — |
| `extern_overwerk.toevoegen` | Extern overwerk registreren | Supervisor | `worker.js` | ja | — | — |
| `extern_overwerk.wijzigen` | Extern overwerk wijzigen | Supervisor | `worker.js` | ja | — | — |
| `extern_overwerk.verwijderen` | Extern overwerk verwijderen | Supervisor | `worker.js` | ja | — | — |
| `werkzaamheden.toevoegen` | Werkzaamheden toevoegen | Supervisor | `worker.js` | ja | — | — |
| `werkzaamheden.verwijderen` | Werkzaamheden verwijderen | Supervisor | `worker.js` | ja | — | — |
| `werkzaamheden.volgorde` | Volgorde werkzaamheden wijzigen | Supervisor | `worker.js` | ja | — | — |
| `werkzaamheden.standaarduren` | Standaarduren wijzigen | Supervisor | `worker.js` | ja | — | — |
| `werkzaamheden.kleuren` | Werkzaamheidskleuren wijzigen | Supervisor | `worker.js` | ja | — | — |
| `planning.prognose_genereren` | Personeelsprognose genereren | Supervisor, 2e man | `worker.js` | ja | — | — |
| `planning.afdrukken` | Intelligente planning afdrukken | Supervisor, 2e man | `worker.js` | ja | — | — |
| `planning.prognose_afdrukken` | Personeelsprognose afdrukken | Supervisor, 2e man | `worker.js` | ja | — | — |
| `planning.genereren` | Intelligent planningsvoorstel genereren | Supervisor, 2e man | `production-plan.js`, `worker.js` | ja | — | — |
| `planning.procesuren` | Benodigde procesuren instellen | Supervisor | `production-plan.js`, `worker.js` | ja | — | — |
| `planning.toepassen` | Intelligent planningsvoorstel overnemen | Supervisor, 2e man | `worker.js` | ja | — | — |
| `werkzaamheden.kwalificaties` | Kwalificaties wijzigen | Supervisor | `worker.js` | ja | — | — |
| `werkzaamheden.voorkeuren` | Medewerkersvoorkeuren wijzigen | Supervisor | `worker.js` | ja | — | — |
| `werkzaamheden.kwalificatieplicht` | Kwalificatieplicht instellen | Supervisor | `worker.js` | ja | — | — |
| `operators.minimum` | Minimale bezetting wijzigen | Supervisor | `worker.js` | ja | — | — |
| `planning.intelligente_procesuren` | Intelligente procesuren instellen | Supervisor | `worker.js` | ja | — | — |
| `operators.gewenst` | Gewenste bezetting wijzigen | Supervisor | `worker.js` | ja | — | — |
| `operators.prioriteit` | Planningsprioriteiten wijzigen | Supervisor | `worker.js` | ja | — | — |
| `werkzaamheden.checklists` | Dienstchecklists beheren | Supervisor | `worker.js` | ja | — | — |
| `vakantie.toevoegen` | Vakantie toevoegen | Supervisor | `worker.js` | ja | — | — |
| `vakantie.intrekken` | Vakantie intrekken | Supervisor | `worker.js` | ja | — | — |
| `rapportages.mail` | E-mailrapportages beheren | Supervisor, 2e man | `worker.js` | ja | — | — |
| `backups.bekijken` | Herstelpunten bekijken | Supervisor | `worker.js` | ja | — | — |
| `backups.download` | Herstelpunten downloaden | Supervisor | `worker.js` | ja | — | — |
| `werkzaamheden.hernoemen` | Werkzaamheden hernoemen | Supervisor | `worker.js` | ja | — | — |
| `rapportages.afdrukken` | Dienst-, uren- en managementrapporten afdrukken | Supervisor, 2e man | `worker.js` | ja | — | — |
| `rapportages.rooster_afdrukken` | Ploegenrooster afdrukken | Supervisor, 2e man | `worker.js` | ja | — | — |
| `rapportages.vakantie_afdrukken` | Vakantierapporten afdrukken | Supervisor, 2e man | `worker.js` | ja | — | — |
| `rapportages.overwerk_afdrukken` | Extern overwerk afdrukken | Supervisor, 2e man | `worker.js` | ja | — | — |
| `rapportages.kwalificaties_afdrukken` | Kwalificatiematrix afdrukken | Supervisor, 2e man | `worker.js` | ja | — | — |
| `rapportages.profiel_afdrukken` | Medewerkeroverzicht afdrukken | Supervisor, 2e man | `worker.js` | ja | — | — |
| `rapportages.eigen_profiel_afdrukken` | Eigen medewerkeroverzicht afdrukken | Supervisor, 2e man, Operator | `worker.js` | ja | — | — |

Samenvatting: 140 bevoegdheden, waarvan 18 met direct meetbaar effect op een GET-route; 0 zonder directe verwerking in de sessie.
