# Onderhoudsplan Ploeg B Planning

Dit plan beschrijft drie soorten onderhoud:

- wat automatisch gebeurt;
- wat de hoofdbeheerder af en toe zelf doet;
- wanneer zijn of haar toestemming nodig is.

Technische achtergrond staat in [TECHNISCH.md](TECHNISCH.md). Het actuele overzicht staat in de app onder **Beheer & beveiliging → Beheerdersdashboard**.

## 1. Wat automatisch gebeurt

| Wat | Hoe vaak | Waar | Resultaat zichtbaar in |
|---|---|---|---|
| Systeemcontroles (database, publieke website, achtergrondtaken) | Elke 5 minuten (Cron `*/5 * * * *`) | Worker `scheduled` | Systeemstatus, Beheerdersdashboard |
| Database-integriteit en R2-back-upcontrole | Elke 6 uur; bij een afwijking elk uur | `system-status.js` (`CHECK_INTERVALS`) | Systeemstatus |
| Automatisch herstelpunt (D1 + documenten naar R2) | Dagelijks 02:00 UTC (Cron `0 2 * * *`) | `background-jobs.js`, `backup-archive.js` | Herstelpunten; waarschuwing *Geen recent herstelpunt* na 36 uur |
| Automatische e-mailrapportages | Volgens de instellingen bij Automatische rapportages | Cron-tick | Beheerdersdashboard (niet-verzonden rapportages) |
| Tests bij iedere pull request | Iedere PR naar staging of main | GitHub Actions *System tests* (`check` + `test-dependency-audit`) | GitHub, PR-pagina |
| Publicatie naar staging | Na iedere merge naar `staging` | Cloudflare Workers Builds (`ploeg-b-planning-test`) | GitHub check *Workers Builds* |
| Afhankelijkheden controleren | Wekelijks (npm), maandelijks (Actions, Gradle) | Dependabot → PR's naar `staging` | GitHub pull requests met label *afhankelijkheden* |

Er wordt **nooit** automatisch samengevoegd of naar `main`/productie gepubliceerd. Er worden geen databases, buckets of herstelpunten automatisch verwijderd en er worden geen secrets automatisch geroteerd.

## 2. Controles door de hoofdbeheerder

**Dagelijks (1 minuut):** open het Beheerdersdashboard en kijk of er kritieke waarschuwingen zijn.

**Wekelijks (10 minuten):**
1. Beoordeel de Dependabot-PR's in GitHub. Een PR mag alleen worden samengevoegd als *check* en *test-dependency-audit* geslaagd zijn. Een grote versie (bijvoorbeeld 13 → 14) vraagt een aparte beoordeling of een opdracht aan de ontwikkelaar.
2. Kijk naar mislukte workflows (GitHub → Actions).
3. Zet afgehandelde waarschuwingen in het dashboard op *Opgelost*.

**Maandelijks:**
1. Cloudflare-verbruik: Workers & Pages → `ploeg-b-planning`, en D1 → *Metrics*. Productie zat op 15 dec 2026 op ≈ 4,4 mln gelezen rijen per dag; na de productie-integratie hoort dat ver onder 1 mln te liggen.
2. Databasegroei. De omvang staat in het dashboard bij *Database en opslag*.
3. Of documentatie en handboeken nog kloppen met de app.

**Per kwartaal:**
1. Een geïsoleerde herstelproef volgens [BEDRIJFSHERSTEL.md](BEDRIJFSHERSTEL.md). Nooit op productie.
2. Rollen en rechten nalopen (Rollen & rechten, persoonlijke uitzonderingen, tijdelijke functies).
3. Controleren of Node.js 24 en de Wrangler-/compatibility-datum nog ondersteund worden.

## 3. Wanneer uw toestemming nodig is

- Samenvoegen naar `main` of publiceren naar productie.
- Verwijderen van databases, R2-buckets, Workers of herstelpunten. Zie de lijst in [opschoning/OPSCHONINGSLOGBOEK.md](opschoning/OPSCHONINGSLOGBOEK.md).
- Roteren of vervangen van secrets en tokens.
- Nieuwe betaalde diensten of abonnementen, en Firebase.
- Een alleen-lezen GitHub- of Cloudflare-token voor live gegevens in het dashboard.

## 4. Updateproces (beveiligingsupdates)

| Soort | Voorbeeld | Werkwijze |
|---|---|---|
| Kritiek/belangrijk beveiligingslek | Melding van `npm audit` of Dependabot | Dezelfde week een PR naar staging, CI groen, controle op staging; daarna productie-integratie met toestemming |
| Kleine/patch-update | 1.5.3 → 1.5.4 | Gegroepeerde Dependabot-PR, CI groen, samenvoegen naar staging |
| Grote versie | `@simplewebauthn/server` 13 → 14, `miniflare` 4 → 5 | Eigen PR, release notes lezen, volledige tests en browser-QA, pas daarna samenvoegen |
| Runtime | Node 24 → 26, nieuwe compatibility date | Aparte opdracht met tests en een staging-proef |

Openstaande grote versies op 16 dec 2026: `@simplewebauthn/server` 14.x en `miniflare` 5.x (alleen testomgeving). Ze zijn bewust niet bijgewerkt, omdat dit wijzigingen met incompatibele gevolgen kunnen zijn. `npm audit`: 0 kwetsbaarheden.

## 5. Databasestructuur en migraties

Het schema wordt bij gebruik aangemaakt of aangevuld (`CREATE … IF NOT EXISTS`, gecontroleerde `ALTER TABLE … ADD COLUMN`). Wijzigingen die meer doen dan iets toevoegen lopen via **genummerde migraties** (`migrations.js`). Die hebben een controlesom en volgorde- en dubbelcontrole, worden atomair uitgevoerd en maken waar nodig vooraf een herstelpunt. Uitgevoerde en openstaande migraties en de vergelijking tussen verwacht en werkelijk schema staan in **Systeemstatus → Databaseschema en migraties**; openstaande migraties ook als waarschuwing in het dashboard. Op staging draaien ze 's nachts automatisch. Op productie draaien ze alleen na een bewuste klik van de hoofdbeheerder, met uw toestemming. Details: [MIGRATIES.md](MIGRATIES.md). Tabellen: [DATABASE.md](DATABASE.md).

## 6. Controles per frequentie (aanvulling P7.23 J)

| Frequentie | Controle | Automatisch? | Waar |
|---|---|---|---|
| Dagelijks | beschikbaarheid, systeemfouten, back-upstatus, mislukte achtergrondtaken | ja (elke 5 min) | Dashboard → Applicatiestatus/Waarschuwingen |
| Dagelijks | rapportageproblemen | ja | Dashboard (ops:mail) |
| Dagelijks | synchronisatieproblemen | ja (versieconflicten en fouten in het foutenlogboek) | Systeemstatus → foutenlogboek |
| Wekelijks | beveiligingswaarschuwingen, beschikbare updates, mislukte workflows | ja (Dependabot, CI), beoordelen handmatig | Dashboard → Onderhoud / GitHub |
| Wekelijks | openstaande technische problemen, openstaande PR's | handmatig | Dashboard → Onderhoud |
| Wekelijks | ongebruikelijk resourceverbruik | handmatig | Dashboard → Database en opslag (grafiek gelezen rijen, indien gekoppeld) |
| Maandelijks | database-integriteit | ja (elke 6 uur) | Systeemstatus |
| Maandelijks | databasegroei, R2-gebruik, Cloudflare-verbruik, GitHub-opslag | handmatig | Dashboard, Cloudflare, GitHub |
| Maandelijks | verouderde tijdelijke resources, documentatieactualiteit, onderhoudspunten | handmatig; documentatie wordt door CI bewaakt | OPSCHONINGSLOGBOEK.md, TECHNISCHE-SCHULD.md |
| Maandelijks | verlopen afhankelijkheden of toegangsrechten | handmatig | Rollen & rechten (uitzonderingen met einddatum), tokens |
| Maandelijks (advies) | onafhankelijke kopie: archief downloaden | handmatig | Back-up & herstel; zie HERSTELPROCEDURES.md §15 |
| Per kwartaal | geïsoleerde herstelproef (en registreren) | handmatig; herinnering na het ingestelde aantal dagen | Dashboard → Onderhoud → Herstelproef registreren |
| Per kwartaal | beveiligingscontrole, rollen en rechten | handmatig | Beveiliging, Rollen & rechten |
| Per kwartaal | mobiele compatibiliteit, runtimeversies, uitfaseringen | handmatig | AFHANKELIJKHEDEN.md, TECHNISCHE-SCHULD.md |
| Jaarlijks | architectuur evalueren, herstelprocedures actualiseren, Android targetSdk | handmatig | ARCHITECTUUR.md, HERSTELPROCEDURES.md |

Voor deze controles worden geen extra achtergrondtaken gemaakt: alles gebruikt de bestaande vijfminutencron, de nachtelijke taak, CI en Dependabot. Het enige instelbare onderhoudsinterval (herinnering herstelproef) staat in **Applicatie-instellingen → Onderhoud**.
