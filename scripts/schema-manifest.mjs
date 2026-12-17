// Genereert het verwachte databaseschema (schema-manifest.generated.js) en docs/DATABASE.md uit de broncode.
// Bron: alle CREATE TABLE/INDEX/TRIGGER IF NOT EXISTS en ALTER TABLE … ADD COLUMN in de modules.
// Gebruik: node scripts/schema-manifest.mjs   (tests/schema-manifest.test.mjs controleert dat beide actueel zijn)
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';

const root=new URL('../',import.meta.url);
// Functie en gevoeligheid per tabel (handmatig, gecontroleerd door de test: iedere tabel moet hier staan).
export const TABLE_INFO={
 planner_data:['Planner-sleutels (medewerkers, werkzaamheden, kwalificaties, instellingen, diensten session/…, procesbeheer)','Persoonsgegevens (namen, inzet, afwezigheid)'],
 user_accounts:['Medewerkersaccounts','Persoonsgegevens; pincode alleen als hash'],
 active_sessions:['Actieve sessies','Sessiegegevens (gehasht)'],session_roles:['Rol per sessie (historisch)','Sessiegegevens'],session_users:['Gebruiker per sessie (historisch)','Sessiegegevens'],
 auth_attempts:['Mislukte inlogpogingen per bron (rate limiting)','IP-afgeleide sleutel'],auth_activation_attempts:['Mislukte activaties (rate limiting)','IP-afgeleide sleutel'],
 pb_devices:['Gekoppelde apparaten','Apparaatgegevens'],pb_device_metadata:['Naam en type van apparaten','Apparaatgegevens'],pb_device_codes:['Apparaatkoppelcodes (gehasht)','Toegangscodes (gehasht)'],pb_session_devices:['Koppeling sessie ↔ apparaat','Sessiegegevens'],
 pb_passkeys:['Passkeys/biometrie','Publieke sleutels'],pb_passkey_challenges:['Tijdelijke passkey-uitdagingen','Tijdelijk'],
 pb_mfa:['Tweestapsverificatie hoofdbeheerder','Geheim (versleuteld)'],pb_mfa_setup:['Tijdelijke 2FA-instelling','Geheim (tijdelijk)'],pb_mfa_recovery:['2FA-herstelcodes (gehasht)','Toegangscodes (gehasht)'],pb_mfa_challenges:['Tijdelijke 2FA-uitdagingen','Tijdelijk'],
 pb_security_settings:['Beveiligingsinstellingen (vergrendelingstijd)','—'],pb_security_events:['Beveiligingslogboek','Gebruikersacties'],pb_security_incidents:['Beveiligingsincidenten','Gebruikersacties'],pb_admin_activity:['Activiteit hoofdbeheerder','Gebruikersacties'],
 pb_role_rights:['Standaardrechten per rol','—'],pb_role_meta:['Metadata rollen','—'],pb_right_exceptions:['Persoonlijke rechtenuitzonderingen','Bevoegdheden'],pb_right_history:['Geschiedenis rechtenwijzigingen','Bevoegdheden, namen'],pb_right_expiry_log:['Verlopen uitzonderingen','Bevoegdheden'],pb_rights_revision:['Revisieteller rechten (cache)','—'],pb_temporary_functions:['Tijdelijke functies','Bevoegdheden'],
 pb_change_log:['Centraal wijzigingslogboek','Gebruikersacties'],pb_shift_locks:['Afgesloten diensten (beschermd door triggers)','—'],pb_shift_history:['Geschiedenis per dienst','Persoonsgegevens'],pb_shift_drafts:['Conceptregistraties','Persoonsgegevens'],pb_shift_draft_archive:['Archief conceptregistraties','Persoonsgegevens'],
 pb_ui_preferences:['UI-voorkeuren (menu, dashboardindeling)','—'],pb_mobile_navigation:['Persoonlijke mobiele snelkoppelingen','—'],
 pb_report_mail:['Instellingen automatische rapportages','E-mailadressen'],pb_report_jobs:['Status rapportagetaken','—'],pb_report_alerts:['Rapportageproblemen','—'],pb_report_revalidation:['Hercontrole geblokkeerde rapportages','—'],
 pb_messages:['Berichten aan medewerkers','Persoonsgegevens'],pb_custom_sends:['Handmatige verzendingen','Persoonsgegevens'],
 pb_push_subscriptions:['Webpush-abonnementen','Apparaatgegevens'],pb_push_deliveries:['Afleverstatus pushmeldingen','Apparaatgegevens'],pb_push_test_throttle:['Begrenzing testmeldingen','—'],pb_native_push:['Android-pushkoppeling','Apparaatgegevens'],
 pb_backups:['Herstelpunten (index)','—'],pb_backup_values:['Inhoud herstelpunten','Persoonsgegevens (kopie)'],pb_restore_runs:['Uitgevoerde herstelproeven','—'],
 pb_documents:['Documentencentrum: documenten','—'],pb_handbooks:['Gepubliceerde handboekversie per handboek (koppeling met het documentencentrum)','—'],pb_handbook_history:['Publicatiegeschiedenis van handboeken met gewijzigde hoofdstukken','Namen'],pb_document_versions:['Documentversies (R2-sleutels)','—'],pb_document_reads:['Leesbevestigingen','Persoonsgegevens'],
 pb_duty_rules:['Dienstchecklist: regels','—'],pb_duty_tasks:['Dienstchecklist: taken per dienst','Persoonsgegevens'],pb_duty_removed:['Verwijderde checklisttaken','—'],pb_duty_config:['Dienstchecklist: instellingen','—'],pb_duty_reminders:['Verstuurde herinneringen','—'],
 pb_external_overtime:['Extern overwerk','Persoonsgegevens'],pb_forecast_history:['Personeelsprognoses (laatste 20)','Persoonsgegevens'],pb_forecast_snapshot:['Prognosemomentopname','Persoonsgegevens'],
 pb_sync_log:['Deltasynchronisatie: wijzigingslog (triggers)','—'],pb_sync_floor:['Deltasynchronisatie: ondergrens','—'],pb_sync_revision:['Synchronisatierevisie','—'],
 pb_system_checks:['Systeemcontroles','—'],pb_system_errors:['Technisch foutenlogboek (ontdubbeld)','—'],pb_system_samples:['Meetwaarden systeemcontroles','—'],pb_system_leases:['Vergrendeling achtergrondtaken','—'],
 pb_setting_history:['Geschiedenis per instelling','Namen'],pb_migrations:['Uitgevoerde genummerde databasemigraties (zie MIGRATIES.md)','—'],pb_admin_alert_state:['Behandelstatus dashboardmeldingen','—'],pb_external_status:['Cache GitHub/Cloudflare-status (10 min)','—'],
 pb_test_events:['Testcentrum: simulatieboek (alleen staging)','Fictief'],pb_test_meta:['Testcentrum: metadata (alleen staging)','Fictief'],pb_test_results:['Testcentrum: praktijkresultaten (alleen staging)','Namen testers'],pb_test_runs:['Testcentrum: automatische runs (alleen staging)','—'],pb_test_sets:['Testcentrum: laatste testset (alleen staging)','—'],
};

const split=body=>{const out=[];let d=0,cur='';for(const ch of body){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&d===0){out.push(cur.trim());cur='';}else cur+=ch;}if(cur.trim())out.push(cur.trim());return out;};
export function scan(){
 const files=readdirSync(root).filter(f=>f.endsWith('.js')&&!f.includes('.generated.')).sort();
 const tables={},indexes=[],triggers=new Set();
 for(const f of files){const s=readFileSync(new URL(f,root),'utf8');
  for(const m of s.matchAll(/CREATE TABLE IF NOT EXISTS\s+([a-z_0-9]+)\s*\(/gi)){const start=m.index+m[0].length;let d=1,i=start;while(i<s.length&&d){if(s[i]==='(')d++;else if(s[i]===')')d--;i++;}
   const name=m[1];if(tables[name])continue;const cols=[],constraints=[];
   for(const part of split(s.slice(start,i-1))){if(/^(PRIMARY KEY|FOREIGN KEY|UNIQUE|CHECK)\b/i.test(part))constraints.push(part);else{const [col,...rest]=part.split(/\s+/);cols.push({name:col,type:rest.join(' ')});}}
   tables[name]={file:f,columns:cols,constraints};}
  for(const m of s.matchAll(/(?:ALTER TABLE\s+([a-z_0-9]+)\s+ADD COLUMN\s+|pbAddColumn\(db,'([a-z_0-9]+)',')([a-z_0-9]+)\s+([A-Z]+)/g)){const t=m[1]||m[2];if(tables[t]&&!tables[t].columns.some(c=>c.name===m[3]))tables[t].columns.push({name:m[3],type:m[4]+' (toegevoegd met ALTER TABLE)',added:true});}
  for(const m of s.matchAll(/CREATE (UNIQUE )?INDEX IF NOT EXISTS\s+([a-z_0-9]+)\s+ON\s+([a-z_0-9]+)\s*\(([^)]*)\)/gi))if(!indexes.some(x=>x.name===m[2]))indexes.push({name:m[2],table:m[3],columns:m[4],unique:Boolean(m[1])});
  for(const m of s.matchAll(/CREATE TRIGGER IF NOT EXISTS\s+([a-z_0-9]+)/gi))triggers.add(m[1]);
 }
 // ALTERs die in een ander bestand staan dan de CREATE: tweede ronde.
 for(const f of files){const s=readFileSync(new URL(f,root),'utf8');for(const m of s.matchAll(/(?:ALTER TABLE\s+([a-z_0-9]+)\s+ADD COLUMN\s+|pbAddColumn\(db,'([a-z_0-9]+)',')([a-z_0-9]+)\s+([A-Z]+)/g)){const t=m[1]||m[2];if(tables[t]&&!tables[t].columns.some(c=>c.name===m[3]))tables[t].columns.push({name:m[3],type:m[4]+' (toegevoegd met ALTER TABLE)',added:true});}}
 return {tables,indexes:indexes.sort((a,b)=>a.name.localeCompare(b.name)),triggers:[...triggers].sort()};
}
export function manifestSource(s=scan()){
 const m={tables:Object.fromEntries(Object.entries(s.tables).sort().map(([k,v])=>[k,v.columns.map(c=>c.name)])),indexes:s.indexes.map(i=>[i.name,i.table]),triggers:s.triggers};
 return '// Automatisch gegenereerd door scripts/schema-manifest.mjs. Niet handmatig wijzigen.\nexport const SCHEMA_MANIFEST='+JSON.stringify(m)+';\n';
}
export function databaseDoc(s=scan()){
 const rows=Object.entries(s.tables).sort();
 let out='# Databasestructuur (D1)\n\n> Automatisch gegenereerd door `node scripts/schema-manifest.mjs` uit de broncode (alle `CREATE TABLE/INDEX/TRIGGER IF NOT EXISTS` en `ALTER TABLE … ADD COLUMN`). Niet handmatig wijzigen. De test `tests/schema-manifest.test.mjs` faalt als dit document niet actueel is.\n\n';
 out+='Het schema wordt bij het opstarten aangevuld (idempotent). Welke tabellen of kolommen in een database nog ontbreken, staat in **Systeemstatus → Databaseschema** en in het beheerdersdashboard (onderhoud). Zie [MIGRATIES.md](MIGRATIES.md).\n\n';
 out+=`Totaal: **${rows.length} tabellen**, ${s.indexes.length} indexen, ${s.triggers.length} triggers. Gevoeligheid is een indicatie voor toegang en export; geheimen staan nooit leesbaar opgeslagen.\n\n| Tabel | Functie | Gevoelige gegevens | Bron |\n|---|---|---|---|\n`;
 for(const [name,t] of rows){const [what,sens]=TABLE_INFO[name]||['(geen omschrijving)','?'];out+=`| [\`${name}\`](#${name.replace(/_/g,'_')}) | ${what} | ${sens} | \`${t.file}\` |\n`;}
 out+='\n## Tabellen\n';
 for(const [name,t] of rows){out+=`\n### ${name}\n\n${(TABLE_INFO[name]||['(geen omschrijving)'])[0]}. Gedefinieerd in \`${t.file}\`.\n\n| Kolom | Type en regels |\n|---|---|\n`+t.columns.map(c=>`| \`${c.name}\` | ${c.type.replace(/\|/g,'\\|')||'—'} |`).join('\n')+'\n';
  if(t.constraints.length)out+='\nBeperkingen: '+t.constraints.map(c=>'`'+c.replace(/\s+/g,' ')+'`').join(', ')+'\n';
  const idx=s.indexes.filter(i=>i.table===name);if(idx.length)out+='\nIndexen: '+idx.map(i=>'`'+i.name+'` ('+i.columns+(i.unique?', uniek':'')+')').join(', ')+'\n';}
 out+='\n## Triggers\n\n'+s.triggers.map(t=>'- `'+t+'`').join('\n')+'\n';
 return out;
}
if(import.meta.url===`file://${process.argv[1]}`){const s=scan();writeFileSync(new URL('schema-manifest.generated.js',root),manifestSource(s));writeFileSync(new URL('docs/DATABASE.md',root),databaseDoc(s));console.log(Object.keys(s.tables).length+' tabellen, '+s.indexes.length+' indexen, '+s.triggers.length+' triggers');}
