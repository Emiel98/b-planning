import {captureDatabase,copyDocuments,archiveHash,verifyArchive,restoreIsolatedArchive} from '../../backup-archive.js';

// Dedicated disposable bindings only. This harness never accepts target IDs from HTTP.
export async function runBackupDrill(env) {
 const checks=[],ensure=(condition,label)=>{if(!condition)throw Error(label);checks.push(label);};
 const schema=[
  'CREATE TABLE IF NOT EXISTS planner_data(key TEXT PRIMARY KEY,value TEXT NOT NULL,version INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS pb_documents(id TEXT PRIMARY KEY,title TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS pb_document_versions(id TEXT PRIMARY KEY,document_id TEXT NOT NULL,object_key TEXT NOT NULL,size INTEGER NOT NULL,filename TEXT NOT NULL,FOREIGN KEY(document_id) REFERENCES pb_documents(id))',
  'CREATE TABLE IF NOT EXISTS pb_document_reads(version_id TEXT NOT NULL,user_id TEXT NOT NULL,confirmed INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS pb_role_rights(role TEXT,permission TEXT,enabled INTEGER)',
  'CREATE TABLE IF NOT EXISTS pb_mobile_navigation(owner TEXT PRIMARY KEY,shortcuts TEXT NOT NULL)'
 ];
 for(const db of [env.SOURCE,env.TARGET])await db.batch(schema.map(sql=>db.prepare(sql)));
 const id=crypto.randomUUID(),key='ploeg-b/'+new Date().toISOString().slice(0,10)+'/'+id+'.json';
 const bytes=new TextEncoder().encode('%PDF-1.7 FICTIEVE PLOEG B HERSTELTEST');
 await env.DOCUMENTS.put('drill.pdf',bytes,{httpMetadata:{contentType:'application/pdf'},customMetadata:{fixture:'isolated'}});
 await env.SOURCE.batch([
  env.SOURCE.prepare('INSERT OR REPLACE INTO planner_data VALUES(?,?,?)').bind('tasks','["Fictief proces"]',5),
  env.SOURCE.prepare('INSERT OR REPLACE INTO pb_documents VALUES(?,?)').bind('doc','Hersteltest'),
  env.SOURCE.prepare('INSERT OR REPLACE INTO pb_document_versions VALUES(?,?,?,?,?)').bind('v1','doc','drill.pdf',bytes.byteLength,'test.pdf'),
  env.SOURCE.prepare('INSERT INTO pb_document_reads VALUES(?,?,?)').bind('v1','test-user',42),
  env.SOURCE.prepare('INSERT INTO pb_role_rights VALUES(?,?,?)').bind('operator','dienst.bekijken',1),
  env.SOURCE.prepare('INSERT OR REPLACE INTO pb_mobile_navigation VALUES(?,?)').bind('test-user','["rooster"]')
 ]);
 const database=await captureDatabase(env.SOURCE),documents=await copyDocuments(env.DOCUMENTS,env.BACKUPS,key);
 const items=[{key:'backup/database',value:JSON.stringify(database),version:1},{key:'backup/documents',value:JSON.stringify(documents),version:1}];
 const digest=await archiveHash(JSON.stringify(items.map(x=>[x.key,x.value,x.version]).sort((a,b)=>a[0]<b[0]?-1:1)));
 items.push({key:'backup/manifest',value:JSON.stringify({schema:3,databaseTables:database.tables.map(t=>t.name),digest,entries:2,documentsComplete:true}),version:1});
 await env.BACKUPS.put(key,JSON.stringify({items}));
 ensure((await verifyArchive(env.BACKUPS,key,digest)).status==='verified','External SHA-256 verified');
 await env.TARGET.prepare('INSERT OR REPLACE INTO planner_data VALUES(?,?,?)').bind('tasks','["Before restore"]',9).run();
 const options={db:env.TARGET,documents:env.RESTORED,backups:env.BACKUPS,key,expectedDigest:digest,isolated:true};
 const rejects=async(fn,label)=>{let failed=false;try{await fn();}catch{failed=true;}ensure(failed,label);};
 await rejects(()=>restoreIsolatedArchive({...options,isolated:false}),'Non-isolated target rejected');
 const saved=await(await env.BACKUPS.get(documents[0].backupKey)).arrayBuffer();
 await env.BACKUPS.delete(documents[0].backupKey);
 await rejects(()=>restoreIsolatedArchive(options),'Missing document rejected');
 await env.BACKUPS.put(documents[0].backupKey,'corrupt');
 await rejects(()=>restoreIsolatedArchive(options),'Corrupt document rejected');
 ensure((await env.TARGET.prepare("SELECT value FROM planner_data WHERE key='tasks'").first()).value==='["Before restore"]','Failed preflight preserves target');
 await env.BACKUPS.put(documents[0].backupKey,saved);
 await env.TARGET.prepare("CREATE TRIGGER reject_restore BEFORE INSERT ON planner_data BEGIN SELECT RAISE(ABORT,'drill rollback'); END").run();
 await rejects(()=>restoreIsolatedArchive(options),'Database failure rejected');
 ensure((await env.TARGET.prepare("SELECT value FROM planner_data WHERE key='tasks'").first()).value==='["Before restore"]','D1 batch rolled back');
 ensure((await env.RESTORED.list({prefix:'restored/'})).objects.length===0,'Failed restore removed staged files');
 await env.TARGET.prepare('DROP TRIGGER reject_restore').run();
 const result=await restoreIsolatedArchive(options);
 ensure(result.tables===6&&result.documents===1,'All six fixture tables restored');
 const v=await env.TARGET.prepare('SELECT * FROM pb_document_versions').first(),file=await env.RESTORED.get(v.object_key);
 ensure(await archiveHash(await file.arrayBuffer())===documents[0].sha256,'Restored PDF checksum verified');
 ensure(v.filename==='test.pdf'&&file.httpMetadata.contentType==='application/pdf'&&file.customMetadata.fixture==='isolated','Document and R2 metadata restored');
 ensure((await env.TARGET.prepare('SELECT COUNT(*) AS n FROM pb_document_reads').first()).n>0,'Read confirmations restored');
 ensure((await env.TARGET.prepare('SELECT shortcuts FROM pb_mobile_navigation').first()).shortcuts==='["rooster"]','Account navigation restored');
 ensure((await env.TARGET.prepare('PRAGMA foreign_key_check').all()).results.length===0,'Foreign keys valid');
 ensure(Object.values(await env.TARGET.prepare('PRAGMA quick_check').first())[0]==='ok','Database quick check passed');
 return {ok:true,checks,result,key,digest};
}
