import test from 'node:test';
import assert from 'node:assert/strict';
import {runBackgroundJobs} from '../background-jobs.js';
import {technicalErrorCode,recordSystemError,runSystemChecks,systemStatus} from '../system-status.js';
import {app} from './helpers/app.mjs';
import worker from '../worker.js';

test('Failed jobs finish their peers, retain the correct source and reject without retrying side effects',async()=>{
 const a=await app();try{
  const calls=[];
  await assert.rejects(runBackgroundJobs(a.env,[
   ['rights',async()=>{calls.push('rights');throw Error('D1_ERROR: database is locked; secret@example.test');}],
   ['mail',async()=>{await new Promise(r=>setTimeout(r,10));calls.push('mail');}],
   ['duty',async()=>{calls.push('duty');throw Error('secret-employee-input');}]
  ]),/^Error: BACKGROUND_JOB_FAILED$/);
  assert.deepEqual(calls.sort(),['duty','mail','rights']);
  const errors=(await systemStatus(a.env)).errors;
  assert.equal(errors.length,2);
  assert.ok(errors.some(e=>e.source==='rights'&&e.code==='D1_UNAVAILABLE'));
  assert.ok(errors.some(e=>e.source==='duty'&&e.code==='JOB_FAILED'));
  assert.doesNotMatch(JSON.stringify(errors),/secret|employee|@/);
  await runBackgroundJobs(a.env,[['mail',async()=>{}]]);
  assert.equal((await systemStatus(a.env)).errors.length,2,'Successful runs do not erase history');
 }finally{await a.close();}
});

test('Only fixed diagnostics are persisted, with malformed sources and messages kept private',async()=>{
 const a=await app();try{
  const cases=[
   [Error('Too many SQL queries.'),'QUERY_LIMIT'],
   [Error('Cannot perform I/O on behalf of a different request'),'IO_CONTEXT'],
   [Error('D1_ERROR: no such table: private_person'),'D1_SCHEMA'],
   [Error('D1_ERROR: UNIQUE constraint failed: secret'),'D1_CONSTRAINT'],
   [Error('D1_ERROR: private text'),'D1_FAILED'],
   [Object.assign(Error('private url'),{name:'TimeoutError'}),'TIMEOUT'],
   [Error('private@example.test'),'UNEXPECTED']
  ];
  for(const [error,expected]of cases)assert.equal(technicalErrorCode(error),expected);
  await recordSystemError(a.env,'private@example.test','private-secret','private-reference',Error('private-error'));
  const [event]=(await systemStatus(a.env)).errors;
  assert.equal(event.source,'request');assert.equal(event.code,'UNEXPECTED');
  assert.doesNotMatch(JSON.stringify(event),/private/);
 }finally{await a.close();}
});

test('Failed component points to its exact stored diagnostic reference',async()=>{
 const a=await app();try{
  await a.DB.prepare("INSERT INTO pb_backups(id,ts,origin,external) VALUES('qa',?,'Automatisch',1)").bind(Date.now()).run();
  a.env.BACKUPS={};a.env.PB_TEST_MODE=true;
  await runSystemChecks(a.env,{inspectBackup:async()=>{throw Error('D1_ERROR: no such table: private');}});
  const status=await systemStatus(a.env),r2=status.checks.find(c=>c.component==='r2');
  const event=status.errors.find(e=>e.code==='D1_SCHEMA');
  assert.equal(r2.status,'error');assert.ok(event);assert.ok(r2.detail.includes(event.id));
  assert.doesNotMatch(JSON.stringify(status),/private/);
 }finally{await a.close();}
});

test('Scheduled initialization failures propagate to Cloudflare waitUntil with sanitized errors',async()=>{
 const pending=[],env={DB:{prepare(){throw Error('private database details');},batch(){throw Error('private details');}}};
 await worker.scheduled({cron:'*/5 * * * *'},env,{waitUntil:p=>pending.push(p)});
 assert.equal(pending.length,1);
 await assert.rejects(pending[0],/^Error: BACKGROUND_INIT_FAILED$/);
 const missing=[];await worker.scheduled({cron:'0 2 * * *'},{},{waitUntil:p=>missing.push(p)});
 await assert.rejects(missing[0],/^Error: DATABASE_BINDING_MISSING$/);
});
