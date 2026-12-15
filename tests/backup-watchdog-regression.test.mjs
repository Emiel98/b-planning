import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const start=source.indexOf('async function pbBackupWatch(');
const end=source.indexOf('async function pbSnapshot(db',start);
assert.ok(start>=0&&end>start);
const now=Date.parse('2026-12-15T12:00:00Z');
class Clock extends Date {static now(){return now;}}
async function check(latest,{binding=true,testMode=false}={}){
 const warnings=[];
 const watch=vm.runInNewContext(source.slice(start,end)+';pbBackupWatch;',{
  Date:Clock,pbBackupWarnSafe:async(_env,kind,id)=>warnings.push([kind,id])
 });
 const DB={prepare(sql){assert.match(sql,/SELECT id,ts,external FROM pb_backups/);return {first:async()=>latest};}};
 await watch({DB,BACKUPS:binding?{}:null,PB_TEST_MODE:testMode});
 return warnings;
}
test('watchdog warns about a recent local-only automatic backup',async()=>{
 assert.deepEqual(await check({id:'local',ts:now-3600000,external:0}),[['external','local']]);
});
test('watchdog accepts a verified external copy',async()=>{
 assert.deepEqual(await check({id:'verified',ts:now-3600000,external:1}),[]);
});
test('watchdog still warns about missing and stale backups',async()=>{
 assert.deepEqual(await check(null),[['missing',undefined]]);
 assert.deepEqual(await check({id:'old',ts:now-27*3600000,external:1}),[['missing',undefined]]);
});
test('watchdog identifies absent binding and does not send staging warnings',async()=>{
 assert.deepEqual(await check({id:'local',ts:now,external:0},{binding:false}),[['binding',undefined]]);
 assert.deepEqual(await check({id:'local',ts:now,external:0},{testMode:true}),[]);
});
