// Versiebeheer (P7.23 E). Eén bron voor het versienummer en de release notes.
// Schema: MAJOR.MINOR.PATCH (package.json). MAJOR = incompatibele wijziging (bijv. dataformaat),
// MINOR = nieuwe functie, PATCH = bugfix of beveiligingsupdate.
// Kanalen: ontwikkeling (lokaal, geen APP_VERSION), staging (APP_VERSION = "<versie>-staging"),
// productie (APP_VERSION = "<versie>"). De Cloudflare Worker-versie (id, tijd) komt uit de
// version_metadata-binding en wordt naast het versienummer getoond.
// Bij een nieuwe release: verhoog package.json "version", voeg bovenaan RELEASES een regel toe,
// zet APP_VERSION in wrangler.jsonc en voer node scripts/release-notes.mjs uit.
//
// soort: functie | bugfix | beveiliging | onderhoud
export const RELEASES=[
 {version:'49.8.0',date:'2026-12-16',channel:'staging',soort:'functie',migrations:[],
  medewerkers:['Professionele handboeken per rol (hoofdbeheerder, supervisor, 2e man, operator, intelligente personeelsplanning, procesbeheer, technisch beheer) met schermafdrukken, als PDF en online te lezen en te doorzoeken in het Documentencentrum.','Versiegeschiedenis toont nu de actuele versies met wat er voor medewerkers is veranderd.'],
  technisch:['handbooks.js: controle en publicatie door de hoofdbeheerder, rechten per rol (ook voor directe links en de document-API), zoeken, hoofdstuknavigatie, controle van gepubliceerde bestanden.','Handboekpakket als beschermde statische asset (HANDBOOKS, run_worker_first); bouw met scripts/handboeken (Chromium-PDF met bladwijzers, controles op menu, schermafdrukken, verwijzingen).','Categorie Handboeken in het Documentencentrum; uploaden, archiveren en verwijderen daar geblokkeerd.','Versiegeschiedenis gekoppeld aan release.js.'],
  beperkingen:['Handboeken worden pas zichtbaar na publicatie door de hoofdbeheerder in Handboeken beheren.','Schermafdrukken komen uit de testomgeving met fictieve gegevens.']},
 {version:'49.7.0',date:'2026-12-16',channel:'staging',soort:'onderhoud',migrations:['0001','0002'],
  medewerkers:['Geen zichtbare wijzigingen voor operators en supervisors.'],
  technisch:['Genummerde databasemigraties met controlesom, schemacontrole en migratieknop voor de hoofdbeheerder (Systeemstatus).','Automatisch gegenereerde database- en API-documentatie (docs/DATABASE.md, docs/API.md).','Onderhoudssectie in het beheerdersdashboard: migraties, herstelproef, updates, beveiligingsmeldingen, technische schuld.','Interval voor herinnering herstelproef instelbaar in Applicatie-instellingen → Onderhoud.','Release-check uitgebreid met geheimenscan en migratieregistratie; releasebewijs in het Workers Builds-log.','Bugfixes: kapotte formulierinvoer en gedelegeerde routes gaven een serverfout (500) in plaats van een validatiefout.'],
  beperkingen:['Live GitHub-/Cloudflare-gegevens vragen alleen-lezen tokens van de eigenaar.','Back-ups staan in hetzelfde Cloudflare-account (zie HERSTELPROCEDURES.md).']},
 {version:'49.6.0',date:'2026-12-16',channel:'staging',soort:'functie',migrations:[],
  medewerkers:['Testcentrum, procesbeheer 2.0, instellingenbeheer, beheerdersdashboard en donkere modus op staging (zie P7-VOORTGANG.md).'],
  technisch:['P7.3, P7.4, P7.11, P7.16 en P7.22 (PR #147 t/m #157).'],
  beperkingen:['Niet op productie; productie-integratie vraagt toestemming van de eigenaar.']},
];
export const CURRENT=RELEASES[0];

// Versiegegevens voor systeemstatus en dashboard. Leest nooit geheimen.
export function versionInfo(env){
 const meta=env?.CF_VERSION_METADATA;
 return {app:env?.APP_VERSION||CURRENT.version+'-ontwikkeling',release:CURRENT.version,date:CURRENT.date,
  worker:meta?.id?{id:String(meta.id),tag:meta.tag?String(meta.tag):null,timestamp:meta.timestamp?String(meta.timestamp):null}:null};
}
