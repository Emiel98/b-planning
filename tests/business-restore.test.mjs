import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomInt} from 'node:crypto';
import {createMiniflare} from './helpers/miniflare.mjs';
import worker,{initDb,pbShiftLocks,pbSnapshot,pbBackupInspect} from '../worker.js';
import {verifyArchive} from '../backup-archive.js';
import {newTotpSecret,encryptSecret,totp} from '../security.js';
import {app} from './helpers/app.mjs';

const path='/api/business-restore',origin='https://planning.test';
test('Only the primary administrator can prepare or execute recovery',async()=>{
 const a=await app();
 try{
  for(const action of ['preview','restore']){
   for(const role of ['operator','second','supervisor']){
    assert.equal((await a.request(path,{method:'POST',cookie:a.cookies[role],json:{action}})).status,403);
   }
   assert.equal((await a.request(path,{method:'POST',json:{action}})).status,401);
   assert.equal((await a.request(path,{method:'POST',cookie:a.cookies.owner,headers:{Origin:'https://other.invalid'},json:{action}})).status,403);
  }
  assert.equal((await a.request(path,{cookie:a.cookies.owner})).status,403);
 }finally{await a.close()}
});

test('Local Worker recovers closed shifts and documents after fresh authentication',{timeout:90000},async t=>{
 const mf=createMiniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',compatibilityDate:'2026-08-06',d1Databases:['DB'],r2Buckets:['DOCUMENTS','BACKUPS']});
 try{
  const DB=await mf.getD1Database('DB'),BACKUPS=await mf.getR2Bucket('BACKUPS'),DOCUMENTS=await mf.getR2Bucket('DOCUMENTS');
  const pin=String(randomInt(100000,999999)),env={DB,BACKUPS,DOCUMENTS,PB_TEST_MODE:true,LOGIN_PIN:pin,SESSION_SECRET:randomBytes(48).toString('hex'),TEST_OUTBOX:{record:async()=>({ok:true})}};
  const fetch=(path,options={})=>worker.fetch(new Request(origin+path,options),env,{waitUntil(){}});
  await initDb(DB);await pbShiftLocks(DB);
  const run=sql=>DB.prepare(sql).run(),one=sql=>DB.prepare(sql).first();
  await run("INSERT INTO planner_data VALUES('tasks','[\"first\"]',7)");
  await run("INSERT INTO planner_data VALUES('session/2026-12-11_0','{}',1)");
  await run("INSERT INTO pb_documents VALUES('doc','Test','Overig','[]',1,0,10,20)");
  await run("INSERT INTO pb_document_versions VALUES('v1','doc',1,'documents/doc/file','a.pdf','application/pdf',7,20,'fixture','Test')");
  await run("INSERT INTO pb_document_reads VALUES('v1','user',42)");
  await DOCUMENTS.put('documents/doc/file','example',{httpMetadata:{contentType:'application/pdf'},customMetadata:{revision:'original'}});
  const login=async()=>{const r=await fetch('/login',{method:'POST',headers:{Origin:origin},body:new URLSearchParams({pin})});return r.headers.get('set-cookie').split(';')[0]};
  const cookie=await login();
  await run("INSERT INTO pb_shift_locks VALUES('session/2026-12-11_0',42,'fixture')");
  const id=await pbSnapshot(DB,env,'Handmatig');
  const post=async (b,c=cookie)=>{const r=await fetch(path,{method:'POST',headers:{Origin:origin,Cookie:c,'Content-Type':'application/json'},body:JSON.stringify({id,...b})});return {status:r.status,...await r.json()}};
  const preview=async()=>{const r=await post({action:'preview'});assert.equal(r.status,200,r.error);assert.equal(r.versions,1);assert.equal(r.documents,1);assert.equal(r.mfa,false);return {action:'restore',pin,proof:r.proof,expires:r.expires,confirmation:r.confirmation}};
  const tasks=async()=> (await one("SELECT value FROM planner_data WHERE key='tasks'")).value;
  await run("UPDATE planner_data SET value='[\"new\"]' WHERE key='tasks'");
  await run("UPDATE pb_documents SET title='New'");
  await run("DELETE FROM pb_document_reads");
  await run("UPDATE pb_security_settings SET idle_minutes=15 WHERE id=1");
  await t.test('rejects forged, expired, wrong PIN and wrong confirmation submissions',async()=>{
   const p=await preview();
   assert.equal((await post({...p,pin:'000000'})).status,403);
   assert.equal((await post({...p,confirmation:'wrong'})).status,409);
   assert.equal((await post({...p,expires:0})).status,409);
   assert.equal((await post({...p,proof:'fake'})).status,409);
   assert.equal(await tasks(),'["new"]');
   assert.equal((await one("SELECT count(*) n FROM pb_backups")).n,1);
  });
  await t.test('rejects confirmation from another authenticated session',async()=>{
   const p=await preview(),other=await login();
   assert.notEqual(other,cookie);
   assert.equal((await post(p,other)).status,409);
   assert.equal((await one('SELECT count(*) n FROM pb_backups')).n,1);
  });
  await t.test('concurrent changes invalidate a previously prepared operation',async()=>{
   const p=await preview();
   await run("UPDATE planner_data SET version=8 WHERE key='tasks'");
   assert.equal((await post(p)).status,409);
   assert.equal(await tasks(),'["new"]');
  });
  await t.test('failure to verify a new safety copy blocks replacement',async()=>{
   const p=await preview();env.BACKUPS=new Proxy(BACKUPS,{get(b,k){if(k==='put')return async()=>{throw Error('offline')};return typeof b[k]==='function'?b[k].bind(b):b[k]}});
   const r=await post(p);env.BACKUPS=BACKUPS;
   assert.equal(r.status,409);assert.match(r.error,/veiligheidskopie/);assert.equal(await tasks(),'["new"]');
  });
  await t.test('a last-second concurrent write rolls back the transaction',async()=>{
   await run("DELETE FROM auth_attempts");
   const p=await preview();
   env.DOCUMENTS=new Proxy(DOCUMENTS,{get(b,k){if(k==='put')return async(...args)=>{await run("UPDATE planner_data SET value='[\"concurrent\"]' WHERE key='tasks'");return b.put(...args)};return typeof b[k]==='function'?b[k].bind(b):b[k]}});
   const r=await post(p);env.DOCUMENTS=DOCUMENTS;
   assert.equal(r.status,409);assert.equal(await tasks(),'["concurrent"]');
   assert.equal((await one('SELECT count(*) n FROM pb_restore_runs')).n,0);
   assert.equal((await one('SELECT title FROM pb_documents')).title,'New');
   assert.equal((await DOCUMENTS.list()).objects.length,1);
  });
  await t.test('replaces versions, restores missing bytes and keeps the existing session and audit trail',async()=>{
   await DOCUMENTS.delete('documents/doc/file');
   const secret=newTotpSecret();
   await DB.prepare("INSERT INTO pb_mfa(subject,secret,enabled) VALUES('owner',?,1)").bind(await encryptSecret(env,'owner',secret)).run();
   const vfy=await post({action:'preview'});
   assert.equal(vfy.mfa,true);
   const p={action:'restore',pin,proof:vfy.proof,expires:vfy.expires,confirmation:vfy.confirmation};
   assert.equal((await post(p)).status,403);
   assert.equal((await post({...p,code:'bad'})).status,403);
   p.code=await totp(secret);
   const r=await post(p);
   assert.equal(r.status,200,r.error);assert.equal(r.versions,1);
   const ck=await pbBackupInspect(DB,r.checkpoint);assert.equal(ck.meta.external,1);
   const key='ploeg-b/'+new Date(ck.meta.ts).toISOString().slice(0,10)+'/'+r.checkpoint+'.json';
   assert.equal((await verifyArchive(BACKUPS,key,ck.manifest.digest)).status,'verified');
   assert.equal(await tasks(),'["first"]');
   assert.equal((await one('SELECT title FROM pb_documents')).title,'Test');
   const v=await one('SELECT * FROM pb_document_versions');assert.match(v.object_key,/^documents\/doc\//);assert.notEqual(v.object_key,'documents/doc/file');
   const f=await DOCUMENTS.get(v.object_key);assert.equal(await f.text(),'example');assert.equal(f.customMetadata.revision,'original');
   assert.equal((await one('SELECT confirmed FROM pb_document_reads')).confirmed,42);
   assert.equal((await one('SELECT count(*) n FROM pb_restore_runs')).n,1);
   assert.equal((await one("SELECT count(*) n FROM pb_change_log WHERE verb LIKE 'Bedrijfsgegevens%'")).n,1);
   await assert.rejects(run("DELETE FROM planner_data WHERE key='session/2026-12-11_0'"),/PB_SHIFT_LOCKED/);
   assert.equal((await post(p)).status,403);
   assert.equal((await one("SELECT enabled FROM pb_mfa WHERE subject='owner'")).enabled,1);
   assert.equal((await one('PRAGMA quick_check')).quick_check,'ok');
  });
 }finally{await mf.dispose()}
});
