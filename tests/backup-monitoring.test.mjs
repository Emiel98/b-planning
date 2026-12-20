import test from 'node:test';
import assert from 'node:assert/strict';
import {createMiniflare} from './helpers/miniflare.mjs';
import {initDb,pbSnapshot,pbBackupInspect,pbBackupWarning} from '../worker.js';
import {runSystemChecks,systemStatus} from '../system-status.js';
test('R2 round-trip, manifest integrity, missing/corrupt objects and warning deduplication',{timeout:60000},async t=>{
 const mf=createMiniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',compatibilityDate:'2026-08-06',d1Databases:['DB'],r2Buckets:['BACKUPS','DOCUMENTS']});
 try{
 const DB=await mf.getD1Database('DB'),BACKUPS=await mf.getR2Bucket('BACKUPS'),DOCUMENTS=await mf.getR2Bucket('DOCUMENTS'),env={DB,BACKUPS,DOCUMENTS,PB_TEST_MODE:true,TEST_OUTBOX:{record:async()=>({ok:true,simulated:true})}};
 await initDb(DB);await DB.prepare('INSERT INTO planner_data(key,value,version) VALUES(?,?,1)').bind('tasks','["Fictief proces"]').run();
 await t.test('Empty isolated bucket is tested with a disposable object',async()=>{await runSystemChecks(env,{inspectBackup:pbBackupInspect});assert.equal((await systemStatus(env)).checks.find(c=>c.component==='r2').status,'ok');assert.equal((await BACKUPS.list({prefix:'technical-check/'})).objects.length,0);await DB.prepare('DELETE FROM pb_system_leases').run();});
 let id,key;
 await t.test('Snapshot is read back from R2 and verified against D1',async()=>{id=await pbSnapshot(DB,env,'Automatisch');const local=await pbBackupInspect(DB,id);assert.equal(local.status,'verified');assert.equal(local.meta.external,1);key='ploeg-b/'+new Date(local.meta.ts).toISOString().slice(0,10)+'/'+id+'.json';assert.ok(await BACKUPS.get(key));await runSystemChecks(env,{inspectBackup:pbBackupInspect});const status=await systemStatus(env);assert.equal(status.checks.find(c=>c.component==='backups').status,'ok');assert.equal(status.checks.find(c=>c.component==='r2').status,'ok');});
 await t.test('Corrupt R2 object is reported and planning remains intact',async()=>{await BACKUPS.put(key,JSON.stringify({items:[{key:'tasks',value:'[]',version:1}]}));await DB.prepare('DELETE FROM pb_system_leases').run();await runSystemChecks(env,{inspectBackup:pbBackupInspect,force:true});assert.equal((await systemStatus(env)).checks.find(c=>c.component==='r2').status,'error');assert.equal((await DB.prepare("SELECT value FROM planner_data WHERE key='tasks'").first()).value,'["Fictief proces"]');});
 await t.test('Missing R2 object is detected',async()=>{await BACKUPS.delete(key);await DB.prepare('DELETE FROM pb_system_leases').run();await runSystemChecks(env,{inspectBackup:pbBackupInspect,force:true});assert.match((await systemStatus(env)).checks.find(c=>c.component==='r2').detail,/ontbreekt/);});
 await t.test('Failed R2 writes keep local snapshots and create one alert per day',async()=>{const broken={...env,BACKUPS:{put:async()=>{throw Error('test-only-failure')}}};const next=await pbSnapshot(DB,broken,'Handmatig');assert.equal((await pbBackupInspect(DB,next)).status,'verified');assert.equal((await pbBackupInspect(DB,next)).meta.external,0);await pbBackupWarning(env,'external');await pbBackupWarning(env,'external');assert.equal((await DB.prepare("SELECT COUNT(*) AS n FROM pb_report_alerts WHERE id LIKE 'backup-warning:%:external'").first()).n,1);});
 }finally{await mf.dispose();}
});

