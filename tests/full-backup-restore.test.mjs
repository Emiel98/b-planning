import test from 'node:test';
import assert from 'node:assert/strict';
import {createMiniflare} from './helpers/miniflare.mjs';
import {initDb,pbShiftLocks,pbSnapshot,pbBackupInspect} from '../worker.js';
import {captureDatabase,restoreIsolatedArchive,verifyArchive,pruneArchives} from '../backup-archive.js';

test('Full isolated application recovery, metadata and failure safety',{timeout:60000},async t=>{
 const mf=createMiniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',compatibilityDate:'2026-08-06',d1Databases:['SOURCE','TARGET'],r2Buckets:['DOCUMENTS','BACKUPS','RESTORED']});
 try{
  const db=await mf.getD1Database('SOURCE'),target=await mf.getD1Database('TARGET'),documents=await mf.getR2Bucket('DOCUMENTS'),backups=await mf.getR2Bucket('BACKUPS'),restored=await mf.getR2Bucket('RESTORED');
  await initDb(db);await initDb(target);
  for(const instance of [db,target]){
   await pbShiftLocks(instance);
   await instance.prepare("INSERT INTO planner_data VALUES('session/2026-12-11','{}',1)").run();
   await instance.prepare("INSERT INTO pb_shift_locks VALUES('session/2026-12-11',42,'fixture')").run();
  }
  await db.prepare('CREATE TABLE pb_future_feature(id TEXT PRIMARY KEY, payload BLOB)').run();
  await db.prepare('INSERT INTO pb_future_feature VALUES(?,?)').bind('new',new Uint8Array([0,1,128,255])).run();
  await db.prepare('INSERT INTO planner_data VALUES(?,?,?)').bind('tasks','["Fictief proces"]',7).run();
  await db.prepare('INSERT INTO pb_documents VALUES(?,?,?,?,?,?,?,?)').bind('doc','Fictief document','Overig','["operator"]',1,0,10,20).run();
  const pdf=new TextEncoder().encode('%PDF-1.7 fictieve hersteltest');
  await documents.put('doc/v1.pdf',pdf,{httpMetadata:{contentType:'application/pdf',contentDisposition:'attachment'},customMetadata:{revision:'one'}});
  await documents.put('unreferenced.txt','also preserved',{httpMetadata:{contentType:'text/plain'}});
  await db.prepare('INSERT INTO pb_document_versions VALUES(?,?,?,?,?,?,?,?,?,?)').bind('version','doc',1,'doc/v1.pdf','instructie.pdf','application/pdf',pdf.byteLength,10,'Test','Versie één').run().catch(async e=>{throw e});
  await db.prepare('INSERT INTO pb_document_reads VALUES(?,?,?)').bind('version','user',42).run();
  const env={DB:db,DOCUMENTS:documents,BACKUPS:backups,PB_TEST_MODE:true,TEST_OUTBOX:{record:async()=>({ok:true})}};
  let id,check,key;
  await t.test('captures every application table including new features and document metadata',async()=>{
   id=await pbSnapshot(db,env,'Handmatig');check=await pbBackupInspect(db,id);
   assert.equal(check.status,'verified');assert.equal(check.meta.external,1);
   key='ploeg-b/'+new Date(check.meta.ts).toISOString().slice(0,10)+'/'+id+'.json';
   const verified=await verifyArchive(backups,key,check.manifest.digest);
   assert.equal(verified.status,'verified');assert.equal(verified.documents.length,2);
   assert.ok(verified.database.tables.some(t=>t.name==='pb_future_feature'));
   assert.ok(verified.database.tables.some(t=>t.name==='user_accounts'));
   assert.deepEqual(JSON.parse(verified.archive.items.find(x=>x.key==='externalOvertime').value),verified.database.tables.find(t=>t.name==='pb_external_overtime').rows);
   assert.ok(!verified.database.tables.some(t=>t.name==='pb_backup_values'));
   // Initialize the disposable target with the same application schema, including lazy tables.
   const current=await captureDatabase(target),names=new Set(current.tables.map(t=>t.name));
   for(const table of verified.database.tables)if(!names.has(table.name))await target.prepare(table.sql).run();
  });
  const options=()=>({db:target,documents:restored,backups,key,expectedDigest:check.manifest.digest,isolated:true});
  await target.prepare('INSERT INTO planner_data VALUES(?,?,?)').bind('tasks','["Unchanged until commit"]',99).run();
  const unchanged=async()=>assert.equal((await target.prepare("SELECT value FROM planner_data WHERE key='tasks'").first()).value,'["Unchanged until commit"]');
  await t.test('rejects non-isolated targets before any writes',async()=>{await assert.rejects(restoreIsolatedArchive({...options(),isolated:false}),/Geïsoleerde/);await unchanged();});
  await t.test('rejects mismatched digest before writes',async()=>{await assert.rejects(restoreIsolatedArchive({...options(),expectedDigest:'0'.repeat(64)}),/SHA-256/);await unchanged();});
  const backupKey=key+'/documents/doc/v1.pdf',saved=await(await backups.get(backupKey)).arrayBuffer();
  await t.test('rejects missing and corrupted archived documents before DB mutation',async()=>{
   await backups.delete(backupKey);await assert.rejects(restoreIsolatedArchive(options()),/ontbreekt/);await unchanged();
   await backups.put(backupKey,'corrupt');await assert.rejects(restoreIsolatedArchive(options()),/beschadigd/);await unchanged();
   await backups.put(backupKey,saved);
  });
  await t.test('failed document writes leave previous files and all DB rows intact',async()=>{
   await restored.put('existing.pdf','untouched');
   await assert.rejects(restoreIsolatedArchive({...options(),documents:{put:async()=>{throw Error('R2 unavailable')},delete:k=>restored.delete(k)}}),/unavailable/);
   await unchanged();assert.equal(await(await restored.get('existing.pdf')).text(),'untouched');
  });
  await t.test('D1 failure rolls back every table and removes only staged files',async()=>{
   await target.prepare("CREATE TRIGGER reject_restore BEFORE INSERT ON planner_data BEGIN SELECT RAISE(ABORT,'forced rollback'); END").run();
   await assert.rejects(restoreIsolatedArchive(options()),/forced rollback/);await unchanged();
   assert.equal((await restored.list({prefix:'restored/'})).objects.length,0);
   await target.prepare('DROP TRIGGER reject_restore').run();
  });
  await t.test('full recovery restores records, versions, file bytes, metadata and read confirmations',async()=>{
   const result=await restoreIsolatedArchive(options());assert.equal(result.ok,true);assert.equal(result.documents,2);
   assert.equal((await target.prepare("SELECT value FROM planner_data WHERE key='tasks'").first()).value,'["Fictief proces"]');
   const version=await target.prepare('SELECT * FROM pb_document_versions').first();assert.match(version.object_key,/^restored\//);
   assert.equal(version.filename,'instructie.pdf');assert.equal(version.note,'Versie één');
   const object=await restored.get(version.object_key);assert.deepEqual(new Uint8Array(await object.arrayBuffer()),pdf);
   assert.equal(object.httpMetadata.contentType,'application/pdf');assert.equal(object.customMetadata.revision,'one');
   assert.equal((await target.prepare('SELECT confirmed FROM pb_document_reads').first()).confirmed,42);
   assert.deepEqual((await target.prepare('SELECT payload FROM pb_future_feature').first()).payload,[0,1,128,255]);
   assert.equal(await(await restored.get('existing.pdf')).text(),'untouched');
   assert.equal((await target.prepare('PRAGMA foreign_key_check').all()).results.length,0);
   assert.equal(Object.values((await target.prepare('PRAGMA quick_check').first()))[0],'ok');
  });
  await t.test('closed shifts survive full recovery and remain protected on repeated restore',async()=>{
   await restoreIsolatedArchive(options());
   assert.equal((await target.prepare("SELECT closed_at FROM pb_shift_locks WHERE key='session/2026-12-11'").first()).closed_at,42);
   await assert.rejects(target.prepare("DELETE FROM planner_data WHERE key='session/2026-12-11'").run(),/PB_SHIFT_LOCKED/);
  });
  await t.test('pre-migration archive restores without retaining temporary account grants',async()=>{
   const schema=(await db.prepare("SELECT sql FROM sqlite_master WHERE name='pb_temporary_functions'").first()).sql;
   await db.prepare('DROP TABLE pb_temporary_functions').run();
   try{
    const legacyId=await pbSnapshot(db,env,'Handmatig'),legacyCheck=await pbBackupInspect(db,legacyId);
    const legacyKey='ploeg-b/'+new Date(legacyCheck.meta.ts).toISOString().slice(0,10)+'/'+legacyId+'.json';
    assert.equal(legacyCheck.status,'verified');
    const archive=await verifyArchive(backups,legacyKey,legacyCheck.manifest.digest);
    assert.ok(!archive.database.tables.some(t=>t.name==='pb_temporary_functions'));
    await target.prepare('INSERT INTO pb_temporary_functions(id,user_id,role,mode,start_date,end_date,permissions,windows,created) VALUES(?,?,?,?,?,?,?,?,?)').bind('old','fixture','supervisor','full','2026-12-15','2026-12-15','[]','[]',1).run();
    const result=await restoreIsolatedArchive({...options(),key:legacyKey,expectedDigest:legacyCheck.manifest.digest});
    assert.equal(result.ok,true);
    assert.equal((await target.prepare('SELECT count(*) AS n FROM pb_temporary_functions').first()).n,0);
   }finally{await db.prepare(schema).run();}
  });
  await t.test('missing source file blocks external success without losing local recovery data',async()=>{
   await documents.delete('doc/v1.pdf');const failed=await pbSnapshot(db,env,'Handmatig');
   const status=await pbBackupInspect(db,failed);assert.equal(status.meta.external,0);assert.equal(status.status,'verified');assert.equal(status.manifest.documentsComplete,false);
  });
  await t.test('retention refuses to delete anything if newest verified snapshot is corrupted',async()=>{
   await backups.put(backupKey,'bad');const before=(await backups.list()).objects.length;
   await assert.rejects(pruneArchives(backups,key,check.manifest.digest),/beschadigd/);
   assert.equal((await backups.list()).objects.length,before);
  });
 }finally{await mf.dispose();}
});
