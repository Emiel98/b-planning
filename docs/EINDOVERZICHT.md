# Eindoverzicht P1 t/m P6 · 16 december 2026

Stand op staging-commit `cbd50f0` (PR #145). Main en productie zijn niet gewijzigd (main `0e59976`). Statussen volgens de opdracht. **Gepubliceerd op staging** betekent: geïmplementeerd, automatische tests geslaagd, PR beoordeeld en samengevoegd, GitHub-checks en Cloudflare Workers Builds op de merge-commit geslaagd. "Volledig afgerond" wordt pas gebruikt na een geslaagde praktijktest; die zijn apart bijgehouden in [PRAKTIJKTESTEN.md](PRAKTIJKTESTEN.md).

**Bewijs eindronde (lokaal, fictieve gegevens):** 510 Node-tests en 2 D1-migratietests geslaagd; Chromium 158 op 390 en 1440 px: 82 schermen zonder fouten of horizontaal scrollen, planningproef, productieplanning, afdrukrechten, bedrijfsherstel, deltasynchronisatie en procesbeheer geslaagd; 200 prognosescenario's met 1.717 procestoewijzingen; `npm audit` 0 kwetsbaarheden (productie en tests).

**Niet zelf te controleren in deze omgeving:** de live testsite (netwerk geblokkeerd; gecontroleerd via Cloudflare Workers Builds op GitHub), fysieke toestellen, echte ontvangst van push en e-mail, echte productiegegevens.

## Architectuureis: hoofdbeheerder, supervisors en bevoegdheden

| Eis | Status | Bewijs |
|---|---|---|
| Hoofdbeheerder alle rechten; anderen alleen wat is toegekend | Gepubliceerd op staging | rights-*.test, permissions.test, ROLLEN-EN-RECHTEN.md (gegenereerd) |
| Kijk-, bewerk-, uitvoer- en verwijderrechten per functie | Gepubliceerd op staging | 130 rechten; nieuwe gevoelige rechten standaard bij geen rol (rights-doc.test) |
| Persoonlijke en tijdelijke uitzonderingen | Gepubliceerd op staging | rights-lifecycle.test, temporary-functions.test |
| Server-side controle bij iedere API, directe URL's | Gepubliceerd op staging | route-access-matrix.test (alle routes automatisch) |
| Menu en knoppen verbergen | Gepubliceerd op staging | role-manuals.test (menu per rol uit de code), browserproeven |
| Wijzigingen direct in actieve sessies | Gepubliceerd op staging | rights-cache.test, sync-revision.test |
| Operationele functie los van accountrechten | Gepubliceerd op staging | forecast-server-parity (leiding), account-planning-role.test |

## P1 · Intelligente personeelsplanning

| Onderdeel | Status | Bewijs / open |
|---|---|---|
| P1.1 Leidinggevende functies | Gepubliceerd op staging · Praktijktest vereist | parity-tests leiding; instellingen onder Planningsinstellingen |
| P1.2 Inzetbaarheid en combineerbaarheid | Gepubliceerd op staging · Praktijktest vereist | planning-policy-api, parity |
| P1.3 Bezettingsregels | Gepubliceerd op staging · Praktijktest vereist | parity (maximum, tijdelijke afwijking, verval), herverdelingsvoorstel |
| P1.4 Procesuren | Gepubliceerd op staging · Praktijktest vereist | parity (flex, vast, min, max, bereik, volledig) |
| P1.5 Kwalificaties | Gepubliceerd op staging · Praktijktest vereist | parity (leerling nooit zelfstandig, begeleiding) |
| P1.6 Voorkeuren | Gepubliceerd op staging · Praktijktest vereist | #125, #137 vaste "Liever niet" met afwisseling |
| P1.7 Gedeeltelijke beschikbaarheid | Gepubliceerd op staging · Praktijktest vereist | #145: alle vormen getoetst, restverdeling, melding zonder uren, geen kloktijden |
| P1.8 Pauze en schoonmaak | Gepubliceerd op staging | standaard 0,5 en 1 uur, één keer geteld (parity) |
| P1.9 Optimalisatie en uitleg | Gepubliceerd op staging · Praktijktest vereist | #131 reden bij tekort; uitleg per toewijzing; afgesloten diensten nooit automatisch gewijzigd |
| P1.10 Personeelsprognose | Gepubliceerd op staging · Praktijktest vereist | server-side, D1, historie (#133), rechten, PDF |

## P2 · Rollen, accounts en beveiliging

| Onderdeel | Status | Bewijs / open |
|---|---|---|
| Koppeling medewerker–account, één bron | Gepubliceerd op staging | account-planning-role.test; dubbele namen geblokkeerd |
| Tijdelijke functies, uitzonderingen, vervaldatums | Gepubliceerd op staging | temporary-functions, rights-lifecycle |
| Verwijderrechten apart | Gepubliceerd op staging | operator-deletion, procesbeheer-rechten |
| Rechtenmatrix, API-routes, directe URL's | Gepubliceerd op staging | route-access-matrix, rights-catalogue-coverage, matrixcontrole |
| Gekoppelde apparaten, PIN, sessies | Gepubliceerd op staging · Praktijktest vereist (D1, D2) | login-rate-limit, security-runtime |
| Logging en auditing | Gepubliceerd op staging | rechtenhistorie, wijzigingslogboek met index (#134) |

## P3 · Productieplanning en procesberekeningen

| Onderdeel | Status | Bewijs / open |
|---|---|---|
| Configureerbare processtappen, installaties, routes, producten | Gepubliceerd op staging (#144) | process-plan.test, process-api.test, browserproef --process |
| Afhankelijke, gelijktijdige en optionele stappen | Gepubliceerd op staging | doorlooptijd 10 → 8 uur bij gelijktijdig; optioneel overslaan |
| Eenheden, omzettingen, rendement en verlies, batches | Gepubliceerd op staging | omzetting heen, terug en via tussenstap; verlies verhoogt invoer |
| Capaciteit, beschikbaarheid, storingen, knelpunt | Gepubliceerd op staging | storing met einddatum; knelpunt; batches buiten dienst gemeld |
| Doorrekening en koppeling met planning en prognose | Gepubliceerd op staging | toegepaste uren in bootstrap en prognose |
| Afzonderlijke rechten per beheerhandeling | Gepubliceerd op staging | 14 rechten, groep Procesbeheer en productie |
| Handmatige correcties binnen grenzen | Gepubliceerd op staging (#140, oude productieplanning) | — |
| Ploeg B-gegevens | Praktijktest vereist (R1, R2) | Startproces bevat alleen de opgegeven waarden; overige waarden moet de ploeg invullen |

## P4 · Dienstregistratie en operationele processen

| Onderdeel | Status | Bewijs / open |
|---|---|---|
| Extern overwerk (ook eigen) en rapportage | Gepubliceerd op staging · Praktijktest vereist | overtime-api.test |
| Checklists, herinneringen, push bij open taken | Gepubliceerd op staging · Praktijktest vereist (D3) | cron-d1-usage.test (herinnering), duty-tests |
| Afsluiten, heropenen met reden, historie | Gepubliceerd op staging | shift-close-report-validation.test |
| Tussentijds opslaan, synchronisatie, gelijktijdige wijzigingen | Gepubliceerd op staging · Praktijktest vereist (D5) | conceptopslag, versiecontrole, delta-sync.test |
| Vakantieplanner en gedeeltelijk verlof | Gepubliceerd op staging | vacation-tests, P1.7 |
| Printoverzichten, PDF, e-mail, management | Gepubliceerd op staging · Praktijktest vereist (E1, E2) | report-renderer, print-access, reports-pdf |
| Wijzigingshistorie en foutenlogboek | Gepubliceerd op staging | system-status.test |

## P5 · Mobiel, gebruiksvriendelijkheid en prestaties

| Onderdeel | Status | Bewijs / open |
|---|---|---|
| Android, iOS, push, biometrie | Praktijktest vereist (D1–D4); APK-push geblokkeerd op keuze eigenaar | ios-pwa, android-association, web-push-browser (gesimuleerd) |
| Huisstijl, navigatie, datumvelden, geen horizontaal scrollen | Gepubliceerd op staging | 82 schermen op 390 en 1440 px |
| Menu op rechten, configureerbare menuvolgorde | Gepubliceerd op staging | menu-order, role-manuals.test |
| D1-leesverbruik onderzocht en verlaagd | Gepubliceerd op staging · meting in Cloudflare vereist (T2) | cron ~1.870 → ~48 rijen per run (#136); per verzoek ~99 → 7 (#138); delta na wijziging 324 → 22 rijen, 115 kB → 3 kB (#143); inactieve schermen eens per minuut (#141); indexen voor logboeken (#134) |
| Foutmeldingen bij database- en quotaproblemen | Gepubliceerd op staging | sync-revision.test (D1_QUOTA) |
| Ongebruikte code opruimen | Open | Niet uitgevoerd: alleen aantoonbaar ongebruikte code mag weg, en dat is zonder gebruiksgegevens van productie niet vast te stellen |

## P6 · Documentatie, betrouwbaarheid en eindacceptatie

| Onderdeel | Status | Bewijs / open |
|---|---|---|
| Handleidingen operator, supervisor, hoofdbeheerder | Gepubliceerd op staging | HANDLEIDING-*.md, menu gegenereerd en getest |
| Technische handleiding, noodherstel, back-up | Gepubliceerd op staging | TECHNISCH.md, BEHEER.md, BEDRIJFSHERSTEL.md |
| Rollen, intelligente planning, productie- en procesbeheer | Gepubliceerd op staging | ROLLEN-EN-RECHTEN.md, PLANNING.md, PROCESBEHEER.md, PRODUCTIEPLANNING.md |
| Acceptatietestdocumentatie | Gepubliceerd op staging | ACCEPTATIE.md, PRAKTIJKTESTEN.md |
| D1-integriteit, R2, herstelpunten, waarschuwingen | Automatisch getest; live controle Praktijktest vereist (T3, H1) | backup-*.test, recovery-browser, cron-d1-usage |
| GitHub Actions, afhankelijkheden | Gepubliceerd op staging | alle PR's groen; audit 0 |
| Systeemstatus en foutenlogboek | Gepubliceerd op staging | system-status.test (intervallen 6 uur) |
| Browsercompatibiliteit | Automatisch getest (Chromium) · Praktijktest vereist voor Safari/iOS en Android-browsers | |
| Eindacceptatie | Praktijktest vereist | Volgt PRAKTIJKTESTEN.md; daarna toestemming voor productie |

## Publicaties op staging, 16 december 2026

#129, #131–#145. Zie [STAGING-DEPLOYMENTS.md](STAGING-DEPLOYMENTS.md).

## Volgende stap

1. Praktijktesten T1–T3 en R1 uitvoeren (testsite, D1-meting, startproces invullen).
2. Toestel- en ontvangstproeven D1–D6 en E1–E2.
3. Na akkoord: een aparte productie-integratie voorbereiden (wrangler.jsonc van main behouden, eerst herstelpunt, dan PR naar main) — alleen na uitdrukkelijke toestemming.
