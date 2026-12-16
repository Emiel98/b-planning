// Databasemigraties en schemacontrole (P7.23 C).
//
// Ploeg B maakt zijn schema van oudsher idempotent aan bij gebruik (CREATE … IF NOT EXISTS, gecontroleerde
// ALTER TABLE ADD COLUMN). Dat blijft zo. Daarbovenop:
// 1. Schemacontrole: vergelijkt de werkelijke database met het verwachte schema uit de broncode
//    (schema-manifest.generated.js) en meldt ontbrekende tabellen, kolommen, indexen en triggers.
// 2. Genummerde migraties voor wijzigingen die meer zijn dan "aanmaken als het ontbreekt" (gegevens
//    omzetten, kolommen hernoemen …). Iedere migratie draait atomair (D1-batch: alles of niets), wordt
//    met controlesom geregistreerd in pb_migrations en draait nooit twee keer.
import {SCHEMA_MANIFEST} from './schema-manifest.generated.js';

// Registratie in vaste volgorde. Nieuwe migratie = nieuw volgnummer achteraan; bestaande nooit wijzigen of verwijderen.
// reversible: true = met de down-statements terug te draaien; false = herstel via een herstelpunt (backupFirst).
export const MIGRATIONS=[
 {id:'0001',name:'Basisschema (historisch, idempotent bij gebruik aangemaakt)',reversible:true,backupFirst:false,up:[],down:[],
  note:'Vastlegging van het uitgangspunt: alle tabellen tot 16 december 2026 worden door de modules zelf met CREATE … IF NOT EXISTS aangemaakt. Geen statements.'},
 {id:'0002',name:'Index voor recente instellingsgeschiedenis',reversible:true,backupFirst:false,
  up:['CREATE TABLE IF NOT EXISTS pb_setting_history(id INTEGER PRIMARY KEY AUTOINCREMENT,ts INTEGER NOT NULL,setting TEXT NOT NULL,old_value TEXT,new_value TEXT,actor TEXT NOT NULL,reason TEXT,source TEXT NOT NULL)','CREATE INDEX IF NOT EXISTS pb_setting_history_ts ON pb_setting_history(ts)'],
  down:['DROP INDEX IF EXISTS pb_setting_history_ts'],note:'Versnelt de geschiedenis in het instellingenbeheer.'},
];

async function digest(text){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16);}
export const checksum=m=>digest(m.id+'|'+m.up.join(';\n'));

export async function migrationSchema(db){
 await db.prepare('CREATE TABLE IF NOT EXISTS pb_migrations(id TEXT PRIMARY KEY,name TEXT NOT NULL,checksum TEXT NOT NULL,applied_at INTEGER NOT NULL,actor TEXT NOT NULL)').run();
}

// Controle van de registratie zelf: unieke, oplopende nummers.
export function validateRegistry(list=MIGRATIONS){
 const errors=[];
 list.forEach((m,i)=>{if(!/^\d{4}$/.test(m.id))errors.push('Ongeldig migratienummer '+m.id+'.');if(i&&m.id<=list[i-1].id)errors.push('Migratie '+m.id+' staat niet in oplopende volgorde.');if(list.filter(x=>x.id===m.id).length>1)errors.push('Dubbel migratienummer '+m.id+'.');if(!m.reversible&&!m.backupFirst)errors.push('Migratie '+m.id+' is niet omkeerbaar en vraagt dus een herstelpunt vooraf (backupFirst).');});
 return [...new Set(errors)];
}

export async function migrationStatus(db,list=MIGRATIONS){
 await migrationSchema(db);
 const applied=(await db.prepare('SELECT id,name,checksum,applied_at,actor FROM pb_migrations ORDER BY id').all()).results||[];
 const known=new Map(list.map(m=>[m.id,m]));const errors=validateRegistry(list);
 for(const a of applied){const m=known.get(a.id);if(!m){errors.push('Uitgevoerde migratie '+a.id+' ('+a.name+') ontbreekt in deze applicatieversie. Draai geen oudere versie op deze database.');continue;}if(await checksum(m)!==a.checksum)errors.push('Migratie '+a.id+' is gewijzigd nadat hij is uitgevoerd (controlesom wijkt af).');}
 const done=new Set(applied.map(a=>a.id)),pending=list.filter(m=>!done.has(m.id));
 const last=applied.at(-1)?.id||'';const gaps=pending.filter(m=>m.id<last).map(m=>m.id);
 if(gaps.length)errors.push('Migratie(s) '+gaps.join(', ')+' zijn overgeslagen terwijl een latere al is uitgevoerd.');
 return {applied,pending:pending.map(m=>({id:m.id,name:m.name,reversible:m.reversible,backupFirst:m.backupFirst})),errors};
}

// Voert openstaande migraties uit, één voor één en ieder atomair. Stopt bij de eerste fout.
// backup: async () => herstelpunt-id; verplicht voor migraties met backupFirst.
export async function runMigrations(db,{list=MIGRATIONS,actor='systeem',backup=null}={}){
 const status=await migrationStatus(db,list);
 if(status.errors.length)return {ok:false,applied:[],error:'Migraties geblokkeerd: '+status.errors.join(' ')};
 const appliedNow=[];
 for(const p of status.pending){const m=list.find(x=>x.id===p.id);
  if(m.backupFirst){if(!backup)return {ok:false,applied:appliedNow,error:'Migratie '+m.id+' vraagt eerst een herstelpunt; dat kon niet worden gemaakt.'};await backup('Voor migratie '+m.id);}
  try{await db.batch([...m.up.map(sql=>db.prepare(sql)),db.prepare('INSERT INTO pb_migrations(id,name,checksum,applied_at,actor) VALUES(?,?,?,?,?)').bind(m.id,m.name,await checksum(m),Date.now(),String(actor).slice(0,100))]);}
  catch(e){return {ok:false,applied:appliedNow,error:'Migratie '+m.id+' ('+m.name+') is mislukt en volledig teruggedraaid: '+String(e?.message||e).slice(0,200)+'. Herstel de oorzaak en voer opnieuw uit; de database is ongewijzigd.'};}
  appliedNow.push(m.id);}
 return {ok:true,applied:appliedNow};
}

// Vergelijkt de werkelijke database met het verwachte schema. Tabellen die pas bij het eerste gebruik van een
// functie ontstaan, gelden als "nog niet aangemaakt" (geen fout). Ontbrekende kolommen in een bestaande tabel
// zijn wél een probleem: die horen automatisch te zijn toegevoegd.
export async function schemaStatus(db,manifest=SCHEMA_MANIFEST){
 const objects=(await db.prepare("SELECT type,name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'").all()).results||[];
 const has=(type,name)=>objects.some(o=>o.type===type&&o.name===name);
 const notCreated=[],missingColumns=[],columns=new Map();
 // Eén opvraag voor alle kolommen; valt terug op PRAGMA per tabel als table-valued pragma's niet beschikbaar zijn.
 try{for(const r of (await db.prepare("SELECT m.name AS t,p.name AS c FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type='table'").all()).results||[]){if(!columns.has(r.t))columns.set(r.t,new Set());columns.get(r.t).add(r.c);}}catch{columns.clear();}
 for(const [table,cols] of Object.entries(manifest.tables)){
  if(!has('table',table)){notCreated.push(table);continue;}
  const actual=columns.get(table)||new Set(((await db.prepare('PRAGMA table_info('+JSON.stringify(table)+')').all()).results||[]).map(c=>c.name));
  for(const c of cols)if(!actual.has(c))missingColumns.push(table+'.'+c);
 }
 const missingIndexes=manifest.indexes.filter(([i,t])=>!notCreated.includes(t)&&!has('index',i)).map(([i])=>i);
 const unknownTables=objects.filter(o=>o.type==='table'&&!manifest.tables[o.name]&&o.name!=='pb_migrations').map(o=>o.name);
 return {ok:!missingColumns.length,expected:Object.keys(manifest.tables).length,present:Object.keys(manifest.tables).length-notCreated.length,notCreated,missingColumns,missingIndexes,unknownTables};
}
