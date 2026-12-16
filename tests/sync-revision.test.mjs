import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
import {technicalErrorCode} from '../system-status.js';

test('Unchanged polls skip the full snapshot but always recheck identity, grants and D1 changes',async()=>{
 const a=await app();
 try{
  const {DB,cookies,request}=a;
  const read=async(token,cookie=cookies.supervisor)=>{
   const response=await request('/api/bootstrap',{cookie,headers:token?{'X-PB-Sync':token}:{}});
   assert.equal(response.status,200);
   return response.json();
  };
  const initial=await read();
  assert.match(initial.syncToken,/^[a-f0-9]{64}$/);
  const seen=[],prepare=DB.prepare.bind(DB);
  DB.prepare=sql=>{seen.push(sql);return prepare(sql)};
  assert.deepEqual(await read(initial.syncToken),{unchanged:true});
  assert.ok(!seen.some(q=>/SELECT key,value,version FROM planner_data/i.test(q)));
  // Grants are rechecked on every poll, through the rights revision or a direct read.
  assert.ok(seen.some(q=>q.includes('FROM pb_role_rights')||q.includes('FROM pb_rights_revision')));
  assert.equal((await request('/api/bootstrap',{headers:{'X-PB-Sync':initial.syncToken}})).status,401);
  assert.notEqual((await read(initial.syncToken,cookies.operator)).syncToken,initial.syncToken);
  DB.sqlite.exec("UPDATE planner_data SET version=version+1 WHERE key='people'");
  const updated=await read(initial.syncToken);
  assert.notEqual(updated.syncToken,initial.syncToken);
  assert.notEqual(updated.versions.people,initial.versions.people);
  DB.sqlite.exec("UPDATE pb_role_rights SET enabled=1-enabled WHERE role='supervisor' AND permission='planning.combineerbaarheid'");
  const changed=await read(updated.syncToken);
  assert.notEqual(changed.syncToken,updated.syncToken);
  assert.ok(changed.user.permissions.includes('planning.combineerbaarheid'));
  DB.sqlite.exec("INSERT INTO pb_shift_locks VALUES('session/2026-11-10_0',123,'Tester')");
  const locked=await read(changed.syncToken);
  assert.equal(locked.state.shiftLocks['2026-11-10_0'],123);
  DB.sqlite.exec("DELETE FROM pb_shift_locks");
  assert.notEqual((await read(locked.syncToken)).syncToken,locked.syncToken);
 }finally{await a.close()}
});

test('D1 quota failures return a safe and actionable API error',async()=>{
 assert.equal(technicalErrorCode(Error('D1_ERROR: daily limit exceeded')),'D1_QUOTA');
 const a=await app();
 try{
  const prepare=a.DB.prepare.bind(a.DB);
  a.DB.prepare=sql=>{if(sql.includes('SELECT stamp FROM'))throw Error('D1_ERROR: daily limit exceeded PRIVATE');return prepare(sql)};
  const response=await a.request('/api/bootstrap',{cookie:a.cookies.owner});
  assert.equal(response.status,503);
  const body=await response.json();
  assert.equal(body.code,'D1_QUOTA');
  assert.match(body.error,/daglimiet/);
  assert.doesNotMatch(JSON.stringify(body),/PRIVATE/);
 }finally{await a.close()}
});
