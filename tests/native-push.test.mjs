import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {nativePushConfigured,nativePushSchema,nativePushPair,nativePushClaim,nativePushRefresh,nativePushStatus,nativePushRemove,nativePushSend} from '../native-push.js';
function database(){
 const sql=new DatabaseSync(':memory:');
 sql.exec("CREATE TABLE pb_devices(id TEXT PRIMARY KEY,user_id TEXT,revoked_at INTEGER); CREATE TABLE user_accounts(id TEXT PRIMARY KEY,active INTEGER); CREATE TABLE pb_push_deliveries(id TEXT PRIMARY KEY,user_id TEXT,device_id TEXT,token_hash TEXT,created_at INTEGER,status TEXT,provider_accepted_at INTEGER); INSERT INTO user_accounts VALUES('u1',1),('u2',1); INSERT INTO pb_devices VALUES('d1','u1',NULL),('d2','u2',NULL);");
 const db={prepare(text){const statement=()=>sql.prepare(text);const bound=(args)=>({bind:(...args)=>bound(args),run:async()=>({meta:{changes:Number(statement().run(...args).changes)}}),first:async()=>statement().get(...args),all:async()=>({results:statement().all(...args)})});return bound([]);},batch:async statements=>Promise.all(statements.map(s=>s.run()))};
 return {db,sql};
}
const credential='A'.repeat(43),credential2='B'.repeat(43),token='fcm-token-'.repeat(10),token2='new-token-'.repeat(10);
const identity={userId:'u1',deviceId:'d1'},other={userId:'u2',deviceId:'d2'};
test('Native push pairing is one-time, expires, rotates and respects device/account revocation',async()=>{
 const {db,sql}=database();try{
 await nativePushSchema(db);
 assert.equal(nativePushConfigured({}),false);
 const first=await nativePushPair(db,identity);
 assert.equal(await nativePushStatus(db,identity),false);
 assert.equal((await nativePushClaim(db,{code:first.code,token,credential})).status,200);
 assert.equal((await nativePushClaim(db,{code:first.code,token:token2,credential:credential2})).status,403);
 assert.equal(await nativePushStatus(db,identity),true);assert.equal(await nativePushStatus(db,other),false);
 assert.equal((await nativePushRefresh(db,{token:token2,credential:credential2})).status,403);
 assert.equal((await nativePushRefresh(db,{token:token2,credential})).status,200);
 const second=await nativePushPair(db,other);
 assert.equal((await nativePushClaim(db,{code:second.code,token:token2,credential:credential2})).status,409);
 sql.exec("UPDATE pb_native_push SET pair_until=0 WHERE device_id='d2'");
 assert.equal((await nativePushClaim(db,{code:second.code,token,credential:credential2})).status,403);
 sql.exec("UPDATE pb_devices SET revoked_at=1 WHERE id='d1'");
 assert.equal(await nativePushStatus(db,identity),false);
 assert.equal((await nativePushRefresh(db,{token,credential})).status,403);
 await nativePushRemove(db,identity);
 assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM pb_native_push WHERE device_id='d1'").get().n,0);
 }finally{sql.close();}
});
test('Native dispatch without Firebase configuration is inert',async()=>{
 assert.deepEqual(await nativePushSend(null,{},'u1',null,'title','body',()=>{throw Error('must not send');}),{registered:0,sent:0,expired:0,failed:0,deliveryIds:[]});
});
