# Werkvoorraad voor staging

Onderstaande statussen gaan over de hele fase. Zie [voortgang](PROGRESS.md), [tests](TEST-RESULTS.md), [publicaties](STAGING-DEPLOYMENTS.md) en [open punten](KNOWN-ISSUES.md). Bestaand bewijs blijft in IMPLEMENTATION_STATUS.md, AUDIT-2026-12-14.md en evidence/.

| Fase | Status | Volgende acceptatiepunten |
|---|---|---|
| P1.1 en P1.2 | Praktijktest vereist | Vervanging, deelverlof, terugkeer, inzet bij tekort en combinaties met Leiding per dienst |
| P1.3 | Gepubliceerd op staging | Praktijktoets met uitval, tijdelijke normen en meerdere diensten |
| P1.4–P1.5 | In ontwikkeling | Minimum en urenbereik gepubliceerd, doortesten van alle combinaties met begeleiding |
| P1.6–P1.9 | In ontwikkeling | Tijdelijke voorkeuren, verdeling bij uitval, verplichte pauze en schoonmaak, bevestigde deeltijd |
| P1.10 | Praktijktest vereist | Heropen opgeslagen prognose, controleer rechten en beide afdrukstanden |
| P2 | In ontwikkeling | Alle route- en rolcombinaties, verval en intrekking, gekoppelde apparaten en audit |
| P3 | In ontwikkeling | Configureerbare procesketen, afhankelijkheden, capaciteit, storingen en correcties toetsen aan een bekende order |
| P4 | In ontwikkeling | Eigen overwerk en rapportage vergelijken, afsluiten, gelijktijdige wijzigingen, verlof, meldingen, rapporten en technische historie |
| P5 | In ontwikkeling | D1-metingen herhalen, mobiele navigatie, APK, iOS, biometrie en aflevering op toestellen |
| P6 | Praktijktest vereist | Beoordeel de handleidingen met de ploeg, voer de resterende acceptatieproeven uit en registreer de uitkomst |

## Voor de volgende controle

Begin met de [rolhandleidingen](GEBRUIK.md), [planningsregels en rechten](PLANNING.md), [technische handleiding](BEHEER.md) en [acceptatietabel](ACCEPTATIE.md). Vul de tabel aan met praktijkbewijs per apparaat en rol. Er is geen vrijgave voor productie.

| P1.9 | Automatisch getest | Oorzaak bij tekort, zie PROGRESS.md. Praktijktest vereist; uitleg waarom een planning niet haalbaar is blijft beperkt tot tekorten |
| P6 docs | Automatisch getest | Rollenoverzicht, technische handleiding en productieplanning toegevoegd. Supervisor- en operatorhandleiding staan in GEBRUIK.md |
| P1.10 historie | Automatisch getest | Prognosehistorie (laatste 20) met inzage en afdruk. Praktijktest vereist |
| P2 routes | Automatisch getest | Alle API-routes automatisch zonder sessie en als operator getoetst. Positieve dekking per rol blijft praktijktest |
| P5 D1 cron | Automatisch getest | Cron leest ~40× minder rijen. Meting in Cloudflare na publicatie vereist |
| P1.6 | Automatisch getest | Vaste voorkeur Liever niet met afwisseling. Praktijktest over meerdere diensten vereist |
| P5 rechten | Automatisch getest | Rolrechten per verzoek ~93 → 1 rij. Meting in Cloudflare na publicatie vereist |
| P6 handleidingen | Automatisch getest | Operator-, supervisor- en hoofdbeheerderhandleiding met gegenereerd menu per rol. Inhoudelijke controle door de ploeg vereist |
| P3 correctie | Automatisch getest | Handmatige correctie binnen grens van hoofdbeheerder, apart recht, reden verplicht |
| P5 sync | Automatisch getest | Inactieve schermen synchroniseren eens per minuut |
| P5 delta | Automatisch getest | Alleen gewijzigde sleutels na een wijziging; zelfde rechtenfiltering. Meting in Cloudflare na publicatie |
| P3 procesbeheer | Automatisch getest | Volledig configureerbare keten met startproces van Ploeg B. Ontbrekende bedrijfswaarden invullen en praktijktest met een bekende order |
| P1.7 | Automatisch getest | Alle vormen van gedeeltelijke beschikbaarheid getoetst; restverdeling over onvervulde processen; melding bij ontbrekende uren |
