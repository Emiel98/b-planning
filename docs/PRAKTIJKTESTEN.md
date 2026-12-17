# Praktijktesten die nog door de ploeg moeten worden uitgevoerd

Deze lijst bevat alleen proeven die niet automatisch of vanuit de ontwikkelomgeving kunnen worden gedaan: echte toestellen, echte ontvangst, echte bedrijfsgegevens en de live testsite. Automatische tests staan in [TEST-RESULTS.md](TEST-RESULTS.md); de volledige acceptatielijst in [ACCEPTATIE.md](ACCEPTATIE.md). Noteer per proef datum, toestel en browser, rol, uitkomst en eventuele afwijking.

Status van alle punten: **Praktijktest vereist**, tenzij anders vermeld. De exacte stappen per proef staan in [ACCEPTATIEHANDLEIDING.md](ACCEPTATIEHANDLEIDING.md); de nieuwe P7-proeven N1–N8 staan in het Testcentrum.

## Testsite en Cloudflare

| Nr | Proef | Verwacht |
|---|---|---|
| T1 | Open https://ploeg-b-planning-test.planningb.workers.dev, log in, open `/api/health` en zonder inlog `/api/bootstrap` | Testbalk zichtbaar, inloggen werkt, health 200, bootstrap zonder sessie 401 |
| T2 | Cloudflare → D1 → Metrics van ploeg-b-planning-test: vergelijk twee volle dagen vóór 16 december met twee volle dagen erna | Duidelijk minder gelezen rijen per dag (cron, rechten, delta, inactieve schermen) |
| T3 | Systeemstatus na een paar uur | Integriteit en R2 maximaal 6 uur oud, geen "Verouderde meting" |

## Toestellen

| Nr | Proef | Verwacht |
|---|---|---|
| D1 | Android (Chrome) en iPhone (webapp op beginscherm): activeren, vergrendelen, inloggen met eigen pincode | Alleen eigen pincode werkt; vergrendelen behoudt de koppeling |
| D2 | Biometrie / passkey op beide toestellen | Ontgrendelen met biometrie werkt; zonder geldige koppeling niet |
| D3 | Pushmelding: browser en geïnstalleerde app, met app open en gesloten; automatische melding bij een gewijzigde dienst en bij openstaande diensttaken | Melding komt aan, zonder medische gegevens |
| D4 | Android-app (opent productie): na de productiepublicatie pushmeldingen aan en testmelding, met de app open, op de achtergrond en afgesloten | Melding van de Ploeg B-app via Web Push en notificatiedelegatie; geen eigen Firebase-project nodig (zie MOBIEL.md). Staging heeft bewust geen pushsleutels |
| D5 | Twee toestellen tegelijk: wijzig een dienst op het ene | Het andere toont de wijziging binnen 15 seconden, of binnen een minuut als het vijf minuten niet is gebruikt |
| D6 | Schermrotatie, toetsenbord en datumkeuze op een telefoon | Geen ongewenst toetsenbord, geen horizontaal scrollen |

## E-mail en rapporten

| Nr | Proef | Verwacht |
|---|---|---|
| E1 | Automatische dag-, cyclus- en maandrapportage op productie na een definitief afgesloten dienst | Mail komt aan met leesbare PDF (staging simuleert verzending) |
| E2 | Afdruk van rooster, kwalificatiematrix, medewerkeroverzicht en prognose op papier | Geen afgesneden namen of totalen |

## Planning met echte gegevens

| Nr | Proef | Verwacht |
|---|---|---|
| P1 | Leidinggevende vervanging over drie diensten (volledig afwezig, deels afwezig, terug) | Alleen volledige afwezigheid activeert de 2e man; accountrechten veranderen niet |
| P2 | Gedeeltelijke beschikbaarheid (te laat, ziek, verlof, tijdvak) | Exacte resturen, resturen naar onvervuld proces, melding bij ontbrekende uren |
| P3 | "Liever niet" bij twee operators over meerdere diensten | Afwisselend ingezet, alleen als het moet |
| P4 | Nieuwe prognose met de werkelijke kwalificaties; eerdere prognose heropenen en afdrukken | Tekorten met reden; historie klopt |

## Procesbeheer met echte productiegegevens

| Nr | Proef | Verwacht |
|---|---|---|
| R1 | Startproces laden en ontbrekende waarden invullen: autoclaaf invoer/uitvoer/batchduur per installatie, vloeibare invoer per bigbag, batchduur mengtank, jackering, personeelsuren per stap | "Ontbrekende gegevens" verdwijnt |
| R2 | Bekende order doorrekenen en vergelijken met de praktijk | Batches, machine-uren, knelpunt en personeelsuren kloppen |
| R3 | Storing op een installatie melden en opheffen | Capaciteit daalt en herstelt |

## Herstel

| Nr | Proef | Verwacht |
|---|---|---|
| H1 | Herstel van een R2-archief in een aparte testdatabase volgens [BEDRIJFSHERSTEL.md](BEDRIJFSHERSTEL.md) | Diensten, vergrendelingen, documenten en toegang kloppen; geen productiegegevens geraakt |
