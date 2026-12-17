# Technische schuld en onderhoudspunten

> Automatisch gegenereerd uit `tech-debt.js` door `node scripts/tech-debt-doc.mjs`. Wijzig het register in `tech-debt.js`; `tests/tech-debt.test.mjs` faalt als dit document achterloopt. Het beheerdersdashboard (sectie Onderhoud) toont dezelfde aantallen.

Totaal 15 punten: 3 geaccepteerd, 5 open, 4 geblokkeerd, 3 opgelost. Hoge prioriteit en niet opgelost: 1. Wacht op toestemming of handeling van de eigenaar: 5.

Direct oplosbare punten worden binnen de lopende opdracht opgelost en blijven hier als *opgelost* staan, zodat de geschiedenis zichtbaar blijft.

## Direct oplosbaar

| ID | Onderwerp | Onderdeel | Oorzaak | Risico | Gevolgen voor gebruikers | Prioriteit | Voorgestelde oplossing | Afhankelijkheden | Status | Toestemming nodig |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-08 | Live GitHub-/Cloudflare-gegevens in dashboard vragen alleen-lezen tokens | external-status.js | Tokens staan sinds 17-12-2026 op staging, maar isolatedEnv() in staging-worker.js gaf ze niet door aan de app. | Dashboard toonde “niet gekoppeld”. | Minder inzicht, geen functieverlies. | middel | Doorgifte van alleen deze drie waarden in isolatedEnv(); foutweergave per onderdeel (docs/loop/P7.22-PLAN.md); tests external-status.test.mjs en staging-external-status.test.mjs. Live bevestiging: hoofdbeheerder opent het dashboard op staging. | Eigenaar (live controle) | open | Ja |
| TS-09 | Branches opruimen | GitHub | Vele samengevoegde werkbranches. | Onoverzichtelijke repository. | Geen. | laag | Workflow “Branch-opschoning” (handmatig starten, standaard droogtest). | Eigenaar start workflow | geblokkeerd | Ja |
| TS-12 | Ongeldige formulierbody gaf serverfout (500) | worker.js (activatie, apparaatkoppeling e.a.) | request.formData() zonder foutafhandeling. | Onterechte foutmeldingen in het technische logboek. | Foutpagina bij kapotte invoer. | middel | pbFormData() en test route-guard.test.mjs. | — | opgelost | Nee |
| TS-13 | Fouten in gedelegeerde routes werden niet als 400 afgehandeld | worker.js fetch-handler | return zonder await binnen try. | 500 in plaats van een duidelijke validatiefout. | Onduidelijke foutmelding. | middel | return await voor alle gedelegeerde routes; test route-guard.test.mjs. | — | opgelost | Nee |
| TS-14 | Herstel via /api/restore maakte eerst een herstelpunt, ook bij ongeldige invoer | worker.js | Volgorde van controle en herstelpunt. | Onnodige herstelpunten. | Extra opslag. | laag | Invoer eerst valideren. | — | opgelost | Nee |

## Structurele verbetering

| ID | Onderwerp | Onderdeel | Oorzaak | Risico | Gevolgen voor gebruikers | Prioriteit | Voorgestelde oplossing | Afhankelijkheden | Status | Toestemming nodig |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-01 | Browsercode als één JSON-string in worker.js | worker.js (PAGE_TEMPLATE) | Historisch ontstaan zonder buildstap. | Bewerken vereist JSON-gecodeerde vervanging; fouten zijn lastiger te zien in een review. | Geen directe; trager ontwikkelen. | middel | Stapsgewijs nieuwe schermen als server-gerenderde modules bouwen (zoals beheerschermen) in plaats van een grote herbouw. Tests controleren de gedecodeerde template. | — | geaccepteerd | Nee |
| TS-03 | Volledige bootstrap leest alle planner_data-rijen | /api/bootstrap | Historische diensten worden meegestuurd. | Groeiend aantal gelezen D1-rijen (≈110 diensten per jaar). | Langzamere eerste lading op termijn. | middel | Alleen recente diensten meesturen en oudere op aanvraag laden; vereist aanpassing van schermen met historische diensten. | Deltasynchronisatie (gebouwd) | open | Nee |
| TS-04 | Dienstregels identificeren medewerkers deels via naam | Persoonlijk jaaroverzicht, historische diensten | Oude gegevens zonder stabiele ID. | Dubbele namen leiden tot blokkade van het overzicht. | Jaaroverzicht geblokkeerd bij dubbele naam. | middel | Migratie van historische naamregels naar ID’s met een genummerde migratie (backupFirst) na validatie op een kopie. | Migratiebeheer (gebouwd) | open | Ja, voor uitvoering op productie |
| TS-06 | Grote versie miniflare 5 | Testomgeving (7 testbestanden en QA) | Miniflare 5 heeft een volledig nieuw optiemodel: workers[].config in wrangler-vorm (d1_databases, r2_buckets …); de README is nog niet bijgewerkt. Proefupgrade op 16 dec 2026 faalde op optievalidatie. | Alleen tests; geen productie-impact. Versie 4 krijgt geen nieuwe workerd-compatibiliteitsdata meer. | Geen. | laag | Alle aanroepen lopen nu via tests/helpers/miniflare.mjs; bij de upgrade alleen die functie omzetten naar het nieuwe model en de volledige testrun draaien. Daarna compatibilityDate gelijktrekken met wrangler.jsonc. | Stabiele documentatie van het Miniflare 5-optiemodel | open | Nee |
| TS-11 | Oude en nieuwe productieplanning naast elkaar | production-plan.js en process-plan.js | Procesbeheer 2.0 nieuw gebouwd; Rekenmodule nog in gebruik. | Dubbel onderhoud van berekeningen. | Mogelijk verschillende uitkomsten. | middel | Samenvoegen na de praktijktest met R2-gegevens (zie PROCESBEHEER.md). Stap 1 (handmatige correctie in procesbeheer) is op 17-12-2026 gedaan; stap 2 en 3 wachten op R2 en het besluit van de eigenaar. | Praktijktest | open | Nee |

## Bewuste technische keuze

| ID | Onderwerp | Onderdeel | Oorzaak | Risico | Gevolgen voor gebruikers | Prioriteit | Voorgestelde oplossing | Afhankelijkheden | Status | Toestemming nodig |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-02 | Planner bestaat in browser én server | PAGE_TEMPLATE en pbServerForecast | Prognoses moeten ook zonder browser kunnen worden opgeslagen. | Twee kopieën kunnen uiteenlopen. | Afwijkende prognose tussen scherm en opgeslagen versie. | middel | Pariteitstest forecast-server-parity.test.mjs vergelijkt beide op dezelfde gegevens; wijzig altijd beide. | — | geaccepteerd | Nee |
| TS-15 | Handboek-PDF's en schermafdrukken staan in de repository | handboeken/dist | Workers Builds levert het pakket mee als beschermde statische asset; zonder extra opslagdienst of token. | De Git-historie groeit met ca. 10–20 MB per volledige vernieuwing. | Geen. | laag | Alleen gewijzigde schermen opnieuw opnemen; build.mjs maakt sinds 49.8.0 alleen voor gewijzigde handboeken een nieuwe PDF (Chromium-PDF's zijn niet byte-identiek). Bij sterke groei het pakket via een GitHub-release of R2 laten aanleveren (vraagt token of toestemming). | — | geaccepteerd | Nee |

## Afhankelijk van externe dienst of eigenaar

| ID | Onderwerp | Onderdeel | Oorzaak | Risico | Gevolgen voor gebruikers | Prioriteit | Voorgestelde oplossing | Afhankelijkheden | Status | Toestemming nodig |
|---|---|---|---|---|---|---|---|---|---|---|
| TS-05 | Grote versie @simplewebauthn/server 14 | Passkeys | Incompatibele wijzigingen mogelijk. | Passkey-aanmelding kan breken. | Inloggen met biometrie werkt niet meer. | laag | Eigen PR met passkeytest op een echt toestel. | Fysiek toestel | geblokkeerd | Nee (wel een praktijktest) |
| TS-07 | Back-ups binnen hetzelfde Cloudflare-account | R2-herstelpunten | Alle opslag in één account. | Verlies van accounttoegang betekent ook verlies van herstelpunten. | Geen herstel mogelijk bij accountverlies. | hoog | Periodieke versleutelde export naar een onafhankelijke locatie (zie HERSTELPROCEDURES.md, §onafhankelijke back-up). | Keuze en toestemming eigenaar | geblokkeerd | Ja |
| TS-10 | Android-push zonder Firebase | native-push.js | FCM vereist een Firebase-project. | Geen native pushmeldingen op Android (webpush werkt wel). | Meldingen alleen via webpush. | laag | Keuze eigenaar: Firebase-project aanmaken of bij webpush blijven. | Eigenaar | geblokkeerd | Ja |

## Uitfaseringen en runtimeversies

| Onderwerp | Controle |
|---|---|
| Node.js 24 (CI en release-check) | Ondersteuning tot april 2028 (LTS-schema Node.js). Controleer per kwartaal. |
| Cloudflare compatibility_date 2026-11-24 | Bijwerken via een eigen PR met volledige tests; nooit automatisch. |
| GitHub Actions (checkout/setup-node v7) | Dependabot stelt updates maandelijks voor. |
