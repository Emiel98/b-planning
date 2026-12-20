# Rollen en bevoegdheden

Automatisch gegenereerd met `node scripts/rights-doc.mjs` uit de standaardrechten die een nieuwe, lege D1-database krijgt. Een test controleert dat dit document actueel is.

- **Hoofdbeheerder** (eigenaar) heeft altijd alle rechten. Dit valt buiten de rolmatrix en is niet in te trekken.
- De hoofdbeheerder kan in **Beheer & beveiliging → Rollen & rechten** iedere cel aan- of uitzetten. Wijzigingen gelden direct, ook voor actieve sessies.
- **Persoonlijke uitzonderingen** (toestaan of weigeren, eventueel met vervaldatum) gaan vóór de rol.
- De operationele planningsfunctie (supervisor, 2e man, operator in de planning) is gescheiden van accountrechten. Automatische vervanging van een supervisor geeft geen extra accountrechten.
- De tabel toont de standaard bij installatie. In een bestaande database kunnen eerder gemaakte keuzes afwijken.

Totaal: 140 rechten.


## Audit

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `audit.bekijken` | Wijzigingsgeschiedenis bekijken | ja | — | — |

## Back-ups

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `backups.beheren` | Herstelpunten beheren | ja | — | — |
| `backups.bekijken` | Herstelpunten bekijken | ja | — | — |
| `backups.download` | Herstelpunten downloaden | ja | — | — |

## beheer

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `beheer.dashboard` | Beheerdersdashboard bekijken | — | — | — |

## Controle

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `controle.bekijken` | Dienstcontrole bekijken | ja | ja | — |

## Dienst

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `dienst.bekijken` | Dienst bekijken | ja | ja | ja |
| `dienst.bewerken` | Dienst bewerken en opslaan | ja | ja | — |
| `dienst.definitief_afsluiten` | Dienst definitief afsluiten | ja | — | — |
| `dienst.heropenen` | Dienst heropenen | ja | — | — |
| `dienst.historisch_wijzigen` | Historische diensten wijzigen | ja | — | — |
| `dienst.voortijdig_afsluiten` | Dienst voortijdig definitief afsluiten | ja | — | — |

## Diensttaken

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `diensttaken.all_done` | Alle diensttaken afvinken | ja | — | — |
| `diensttaken.all_view` | Alle diensttaken bekijken | ja | ja | — |
| `diensttaken.assign` | Taken toewijzen | ja | — | — |
| `diensttaken.history` | Takenhistorie bekijken | ja | ja | — |
| `diensttaken.own_done` | Eigen diensttaken afvinken | ja | ja | ja |
| `diensttaken.own_view` | Eigen diensttaken bekijken | ja | ja | ja |
| `diensttaken.reassign` | Taken opnieuw toewijzen | ja | — | — |
| `diensttaken.reminder` | Automatische taakherinneringen ontvangen | ja | ja | — |
| `diensttaken.reminder_settings` | Herinneringsinstellingen beheren | ja | — | — |
| `diensttaken.rule_create` | Standaardtaken toevoegen | ja | — | — |
| `diensttaken.rule_delete` | Standaardtaken verwijderen | ja | — | — |
| `diensttaken.rule_edit` | Standaardtaken wijzigen | ja | — | — |
| `diensttaken.rule_toggle` | Standaardtaken activeren en deactiveren | ja | — | — |
| `diensttaken.single` | Eenmalige taken toevoegen | ja | — | — |
| `diensttaken.task_delete` | Open diensttaken verwijderen | ja | — | — |
| `diensttaken.task_edit` | Open diensttaken wijzigen | ja | — | — |

## Documenten

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `documenten.beheren` | Documenten uploaden, versiebeheer en archiveren | ja | — | — |
| `documenten.bekijken` | Documenten bekijken | ja | ja | ja |
| `documenten.leesstatus` | Leesbevestigingen van medewerkers bekijken | ja | — | — |

## Extern overwerk

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `extern_overwerk.beheren` | Extern overwerk van alle medewerkers openen | ja | — | — |
| `extern_overwerk.eigen_bekijken` | Eigen extern overwerk bekijken | ja | — | ja |
| `extern_overwerk.eigen_toevoegen` | Eigen extern overwerk toevoegen | — | — | — |
| `extern_overwerk.eigen_verwijderen` | Eigen extern overwerk verwijderen | — | — | — |
| `extern_overwerk.eigen_wijzigen` | Eigen extern overwerk wijzigen | — | — | — |
| `extern_overwerk.toevoegen` | Extern overwerk registreren | ja | — | — |
| `extern_overwerk.verwijderen` | Extern overwerk verwijderen | ja | — | — |
| `extern_overwerk.wijzigen` | Extern overwerk wijzigen | ja | — | — |

## handboeken

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `handboeken.beheren` | Handboeken controleren en publiceren (handbooks.js) | — | — | — |

## Instellingen

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `instellingen.bekijken` | Instellingen bekijken | ja | ja | — |
| `instellingen.bewerken` | Instellingen aanpassen | ja | — | — |
| `instellingen.centraal_bekijken` | Centraal instellingenbeheer bekijken | — | — | — |
| `instellingen.centraal_herstellen` | Instellingen terugzetten naar de standaardwaarde | — | — | — |
| `instellingen.centraal_wijzigen` | Instellingen rechtstreeks wijzigen in het centrale instellingenbeheer | — | — | — |
| `instellingen.eerdere_herstellen` | Instellingen terugzetten naar een eerdere waarde | — | — | — |
| `instellingen.exporteren` | Niet-vertrouwelijke instellingen exporteren | — | — | — |
| `instellingen.geschiedenis` | Wijzigingsgeschiedenis van instellingen bekijken | — | — | — |
| `instellingen.importeren` | Instellingen importeren na voorbeeld en bevestiging | — | — | — |
| `instellingen.menuvolgorde` | Menuvolgorde aanpassen | — | — | — |

## Kwalificaties

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `kwalificaties.bekijken` | Kwalificaties bekijken | ja | ja | ja |

## Meldingen

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `meldingen.versturen` | Meldingen versturen | ja | — | — |

## Mobiele navigatie

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `mobiele_navigatie.bekijken` | Mobiele navigatie bekijken | ja | ja | ja |
| `mobiele_navigatie.bewerken` | Eigen mobiele navigatie aanpassen | ja | ja | ja |

## Operators

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `operators.beheren` | Operators beheren | ja | — | — |
| `operators.bekijken` | Operators bekijken | ja | ja | — |
| `operators.gewenst` | Gewenste bezetting wijzigen | ja | — | — |
| `operators.minimum` | Minimale bezetting wijzigen | ja | — | — |
| `operators.minimum_bekijken` | Minimale bezetting bekijken | ja | ja | ja |
| `operators.prioriteit` | Planningsprioriteiten wijzigen | ja | — | — |
| `operators.toevoegen` | Operators toevoegen | ja | — | — |
| `operators.verwijderen` | Operators verwijderen | — | — | — |
| `operators.wijzigen` | Operators wijzigen | ja | — | — |

## Intelligente planning

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `planning.afdrukken` | Intelligente planning afdrukken | ja | ja | — |
| `planning.bezetting_intrekken` | Tijdelijke bezettingsafwijking intrekken | — | — | — |
| `planning.bezettingsbeleid` | Bezettingsplafond en tijdelijke afwijking wijzigen | — | — | — |
| `planning.combineerbaarheid` | Combineerbaarheid werkzaamheden wijzigen | — | — | — |
| `planning.functiebeperkingen` | Functiegebonden inzetbeperkingen wijzigen | — | — | — |
| `planning.genereren` | Intelligent planningsvoorstel genereren | ja | ja | — |
| `planning.intelligent` | Intelligente planning bekijken | ja | ja | — |
| `planning.intelligente_procesuren` | Intelligente procesuren instellen | ja | — | — |
| `planning.leidinggevende_instellingen` | Leidinggevende uren en vervanging instellen | — | — | — |
| `planning.procesuren` | Benodigde procesuren instellen | ja | — | — |
| `planning.productie_correctie` | Productieberekening handmatig corrigeren binnen de ingestelde grens | — | — | — |
| `planning.prognose` | Personeelsprognose bekijken | ja | ja | — |
| `planning.prognose_afdrukken` | Personeelsprognose afdrukken | ja | ja | — |
| `planning.prognose_genereren` | Personeelsprognose genereren | ja | ja | — |
| `planning.roostervrij` | Roostervrije diensten van medewerkers instellen | ja | — | — |
| `planning.toepassen` | Intelligent planningsvoorstel overnemen | ja | ja | — |
| `planning.voorkeur_intrekken` | Voorkeursvolgorde en tijdelijke voorkeur verwijderen | — | — | — |
| `planning.voorkeurbeleid` | Voorkeursvolgorde en tijdelijke voorkeur instellen | — | — | — |

## Productieplanning

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `productie.eenheden_beheren` | Eenheden en omzettingen toevoegen en wijzigen | — | — | — |
| `productie.eenheden_verwijderen` | Eenheden en omzettingen verwijderen | — | — | — |
| `productie.installaties_beheren` | Installaties toevoegen, wijzigen en koppelen | — | — | — |
| `productie.installaties_verwijderen` | Installaties verwijderen | — | — | — |
| `productie.orders_berekenen` | Productieorders berekenen | ja | ja | — |
| `productie.orders_toepassen` | Productieorders toepassen op de personeelsplanning | ja | — | — |
| `productie.proces_bekijken` | Procesbeheer bekijken | ja | ja | — |
| `productie.producten_beheren` | Producten toevoegen en wijzigen | — | — | — |
| `productie.producten_verwijderen` | Producten verwijderen | — | — | — |
| `productie.routes_beheren` | Productieroutes toevoegen en wijzigen | — | — | — |
| `productie.routes_verwijderen` | Productieroutes verwijderen | — | — | — |
| `productie.stappen_beheren` | Processtappen toevoegen, wijzigen en ordenen | — | — | — |
| `productie.stappen_verwijderen` | Processtappen verwijderen | — | — | — |
| `productie.storingen` | Storing en beschikbaarheid van installaties melden | ja | ja | — |

## Rapportages

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `rapportages.afdrukken` | Dienst-, uren- en managementrapporten afdrukken | ja | ja | — |
| `rapportages.bekijken` | Rapportages bekijken | ja | ja | — |
| `rapportages.eigen_profiel_afdrukken` | Eigen medewerkeroverzicht afdrukken | ja | ja | ja |
| `rapportages.genereren` | Rapportages genereren | ja | ja | — |
| `rapportages.kwalificaties_afdrukken` | Kwalificatiematrix afdrukken | ja | ja | — |
| `rapportages.mail` | E-mailrapportages beheren | ja | ja | — |
| `rapportages.overwerk_afdrukken` | Extern overwerk afdrukken | ja | ja | — |
| `rapportages.profiel_afdrukken` | Medewerkeroverzicht afdrukken | ja | ja | — |
| `rapportages.rooster_afdrukken` | Ploegenrooster afdrukken | ja | ja | — |
| `rapportages.vakantie_afdrukken` | Vakantierapporten afdrukken | ja | ja | — |

## Rollen en accounts

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `rollen.bekijken` | Rollenmatrix bekijken | — | — | — |
| `rollen.controle` | Rechtenmatrix controleren | — | — | — |
| `rollen.historie` | Rechtenhistorie bekijken | — | — | — |
| `rollen.voorbeeld` | Standaardrechten per rol bekijken | — | — | — |

## Rooster

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `rooster.bekijken` | Rooster bekijken | ja | ja | ja |
| `rooster.bewerken` | Rooster bewerken | ja | ja | — |

## Supervisor-dashboard

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `supervisor.dashboard` | Supervisor-dashboard bekijken | ja | — | — |

## Systeemstatus

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `systeemstatus.bekijken` | Systeemstatus bekijken | — | — | — |
| `systeemstatus.controles` | Systeemcontroles uitvoeren | — | — | — |

## Testcentrum (alleen staging)

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `testcentrum.bekijken` | Testcentrum en schermformaten bekijken | ja | — | — |
| `testcentrum.logboek` | Simulatieboek en testbijlagen bekijken | — | — | — |
| `testcentrum.scenario` | Fictief dienstscenario laden | — | — | — |
| `testcentrum.simuleren` | Berichten en rapportagecontrole simuleren | — | — | — |

## Uren

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `uren.bekijken` | Uren en overzichten bekijken | ja | ja | — |
| `uren.corrigeren` | Uren corrigeren | ja | — | — |
| `uren.eigen_bekijken` | Eigen uren bekijken | ja | ja | ja |

## Vakantie

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `vakantie.alle_bekijken` | Alle vakanties bekijken | ja | ja | — |
| `vakantie.bewerken` | Vakantiebeheer via algemene gegevensopslag | ja | — | — |
| `vakantie.eigen_bekijken` | Eigen vakanties bekijken | ja | ja | ja |
| `vakantie.intrekken` | Vakantie intrekken | ja | — | — |
| `vakantie.toevoegen` | Vakantie toevoegen | ja | — | — |

## Werkzaamheden

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `werkzaamheden.beheren` | Werkzaamheden en kwalificaties beheren | ja | — | — |
| `werkzaamheden.bekijken` | Werkzaamheden bekijken | ja | ja | ja |
| `werkzaamheden.checklists` | Dienstchecklists beheren | ja | — | — |
| `werkzaamheden.hernoemen` | Werkzaamheden hernoemen | ja | — | — |
| `werkzaamheden.kleuren` | Werkzaamheidskleuren wijzigen | ja | — | — |
| `werkzaamheden.kwalificatieplicht` | Kwalificatieplicht instellen | ja | — | — |
| `werkzaamheden.kwalificaties` | Kwalificaties wijzigen | ja | — | — |
| `werkzaamheden.kwalificaties_verwijderen` | Kwalificatieregistraties verwijderen | — | — | — |
| `werkzaamheden.standaarduren` | Standaarduren wijzigen | ja | — | — |
| `werkzaamheden.toevoegen` | Werkzaamheden toevoegen | ja | — | — |
| `werkzaamheden.verwijderen` | Werkzaamheden verwijderen | ja | — | — |
| `werkzaamheden.volgorde` | Volgorde werkzaamheden wijzigen | ja | — | — |
| `werkzaamheden.voorkeuren` | Medewerkersvoorkeuren wijzigen | ja | — | — |

## Ziekte

| Recht | Omschrijving | Supervisor | 2e man | Operator |
|---|---|:-:|:-:|:-:|
| `ziekte.registreren` | Ziekmeldingen registreren | ja | ja | — |
