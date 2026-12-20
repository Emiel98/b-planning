import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LocalD1,app,origin} from './helpers/app.mjs';
import {MIGRATIONS,runMigrations,migrationStatus,schemaStatus,validateRegistry,checksum} from '../migrations.js';
import {scan,manifestSource,databaseDoc,TABLE_INFO} from '../scripts/schema-manifest.mjs';

const fictive=[
 {id:'9001',name:'Fictieve tabel',reversible:true,up:['CREATE TABLE IF NOT EXISTS qa_fictief(id TEXT PRIMARY KEY)'],down:['DROP TABLE IF EXISTS qa_fictief']},
 {id:'9002',name:'Fictieve kolom',reversible:true,up:['ALTER TABLE qa_fictief ADD COLUMN naam TEXT'],down:[]},
];

test('schemamanifest en DATABASE.md zijn actueel en iedere tabel heeft een omschrijving',()=>{
 const s=scan();
 assert.equal(readFileSync(new URL('../schema-manifest.generated.js',import.meta.url),'utf8'),manifestSource(s),'Voer node scripts/schema-manifest.mjs uit.');
 assert.equal(readFileSync(new URL('../docs/DATABASE.md',import.meta.url),'utf8'),databaseDoc(s),'Voer node scripts/schema-manifest.mjs uit.');
 for(const t of Object.keys(s.tables))assert.ok(TABLE_INFO[t],'Omschrijving ontbreekt voor '+t);
 assert.ok(s.tables.user_accounts.columns.some(c=>c.name==='last_login_at'),'ALTER TABLE-kolommen horen in het manifest');
});

test('migratieregistratie is geldig, oplopend en uniek',()=>{
 assert.deepEqual(validateRegistry(),[]);
 assert.match(validateRegistry([{id:'0002',up:[],reversible:true},{id:'0001',up:[],reversible:true}]).join(' '),/oplopende/);
 assert.match(validateRegistry([{id:'0001',up:[],reversible:false,backupFirst:false}]).join(' '),/herstelpunt/);
});

test('lege database: alle migraties draaien, herhaald uitvoeren verandert niets',async()=>{
 const db=new LocalD1();
 const first=await runMigrations(db,{actor:'test'});
 assert.equal(first.ok,true);assert.deepEqual(first.applied,MIGRATIONS.map(m=>m.id));
 const again=await runMigrations(db,{actor:'test'});
 assert.deepEqual(again,{ok:true,applied:[]});
 const st=await migrationStatus(db);assert.equal(st.pending.length,0);assert.deepEqual(st.errors,[]);
 db.close();
});

test('oudere database met gegevens: alleen openstaande migraties draaien en gegevens blijven intact',async()=>{
 const db=new LocalD1();
 await runMigrations(db,{list:fictive.slice(0,1)});
 await db.prepare("INSERT INTO qa_fictief(id) VALUES('fictief-1')").run();
 const r=await runMigrations(db,{list:fictive});
 assert.deepEqual(r,{ok:true,applied:['9002']});
 assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM qa_fictief').first()).n,1);
 db.close();
});

test('mislukte migratie wordt volledig teruggedraaid en blokkeert de volgende',async()=>{
 const db=new LocalD1();
 const broken=[{id:'9001',name:'Half kapot',reversible:true,up:['CREATE TABLE IF NOT EXISTS qa_half(id TEXT)','INSERT INTO bestaat_niet VALUES(1)'],down:[]},{id:'9002',name:'Daarna',reversible:true,up:['CREATE TABLE IF NOT EXISTS qa_daarna(id TEXT)'],down:[]}];
 const r=await runMigrations(db,{list:broken});
 assert.equal(r.ok,false);assert.match(r.error,/teruggedraaid/);
 assert.equal(await db.prepare("SELECT name FROM sqlite_master WHERE name='qa_half'").first(),null,'Geen halve wijziging');
 assert.equal((await migrationStatus(db,broken)).applied.length,0);
 assert.equal(await db.prepare("SELECT name FROM sqlite_master WHERE name='qa_daarna'").first(),null,'Volgende migratie niet uitgevoerd');
 // Herstel: na correctie draait hij alsnog.
 const fixed=[{...broken[0],up:['CREATE TABLE IF NOT EXISTS qa_half(id TEXT)']},broken[1]];
 assert.deepEqual((await runMigrations(db,{list:fixed})).applied,['9001','9002']);
 db.close();
});

test('gewijzigde, ontbrekende of overgeslagen migraties blokkeren uitvoering',async()=>{
 const db=new LocalD1();
 await runMigrations(db,{list:fictive});
 const changed=[{...fictive[0],up:['CREATE TABLE IF NOT EXISTS qa_anders(id TEXT)']},fictive[1]];
 assert.match((await migrationStatus(db,changed)).errors.join(' '),/controlesom/);
 assert.match((await migrationStatus(db,fictive.slice(0,1))).errors.join(' '),/ontbreekt in deze applicatieversie/);
 const gap=[{id:'9000',name:'Later ingevoegd',reversible:true,up:[],down:[]},...fictive];
 const st=await migrationStatus(db,gap);assert.match(st.errors.join(' '),/overgeslagen/);
 assert.equal((await runMigrations(db,{list:gap})).ok,false);
 db.close();
});

test('migratie met backupFirst maakt eerst een herstelpunt en weigert zonder',async()=>{
 const db=new LocalD1();const list=[{id:'9001',name:'Gegevensomzetting',reversible:false,backupFirst:true,up:['CREATE TABLE IF NOT EXISTS qa_x(id TEXT)'],down:[]}];
 assert.equal((await runMigrations(db,{list})).ok,false);
 const calls=[];assert.equal((await runMigrations(db,{list,backup:async l=>calls.push(l)})).ok,true);
 assert.deepEqual(calls,['Voor migratie 9001']);
 assert.equal((await db.prepare('SELECT checksum FROM pb_migrations').first()).checksum,await checksum(list[0]));
 db.close();
});

test('schemacontrole meldt ontbrekende kolommen maar niet nog niet aangemaakte tabellen',async()=>{
 const db=new LocalD1();
 await db.prepare('CREATE TABLE qa_t(id TEXT)').run();
 const manifest={tables:{qa_t:['id','extra'],qa_later:['id']},indexes:[['qa_t_idx','qa_t'],['qa_later_idx','qa_later']],triggers:[]};
 const s=await schemaStatus(db,manifest);
 assert.deepEqual(s.missingColumns,['qa_t.extra']);assert.deepEqual(s.notCreated,['qa_later']);assert.deepEqual(s.missingIndexes,['qa_t_idx']);assert.equal(s.ok,false);
 db.close();
});

test('volledig opgestarte applicatie heeft geen ontbrekende kolommen; systeemstatus toont schema; migreren alleen hoofdbeheerder',async()=>{
 const a=await app();
 try{
  const s=await schemaStatus(a.DB);assert.deepEqual(s.missingColumns,[]);
  const page=await (await a.request('/system-status',{cookie:a.cookies.owner})).text();
  assert.match(page,/Databaseschema en migraties/);assert.match(page,/Openstaande migraties uitvoeren/);
  const denied=await a.request('/system-status/migrate',{method:'POST',cookie:a.cookies.supervisor});assert.equal(denied.status,403);
  const ok=await a.request('/system-status/migrate',{method:'POST',cookie:a.cookies.owner});assert.equal(ok.status,303);
  const st=await migrationStatus(a.DB);assert.equal(st.pending.length,0);
  assert.ok((await a.DB.prepare("SELECT COUNT(*) AS n FROM pb_change_log WHERE verb='Databasemigraties uitgevoerd'").first()).n>=1);
 }finally{await a.close();}
});
