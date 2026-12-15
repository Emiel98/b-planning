import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
test('Account is authoritative for planning; stale edits and independent role changes cannot override it',async()=>{
 const a=await app();try{
  const owner=a.cookies.owner;
  const boot=async()=>await (await a.request('/api/bootstrap',{cookie:owner})).json();
  const before=await boot();
  assert.equal(before.state.people.find(p=>p.id==='person-0').planningRole,'supervisor');
  assert.equal(before.state.people.find(p=>p.id==='person-1').planningRole,'second');
  const account=await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-1'").first();
  const changed=await a.request('/accounts/role',{method:'POST',cookie:owner,form:{id:account.id,role:'supervisor'}});
  assert.equal(changed.status,200,await changed.text());
  const after=await boot();
  assert.equal(after.state.people.find(p=>p.id==='person-1').planningRole,'supervisor');
  assert.notEqual(after.versions.people,before.versions.people);
  const stale=await a.request('/api/people',{method:'PUT',cookie:owner,json:before.state.people,headers:{'If-Match':before.versions.people}});
  assert.equal(stale.status,409);
  const unauthorized=after.state.people.map(p=>p.id==='person-1'?{...p,planningRoleOverrides:{'2026-12-20':'second'}}:p);
  const blockedOverride=await a.request('/api/people',{method:'PUT',cookie:owner,json:unauthorized,headers:{'If-Match':after.versions.people}});
  assert.equal(blockedOverride.status,403);
  const next=after.state.people.map(p=>p.id==='person-1'?{...p,planningRole:'operator',temporaryPlanningRoleOverrides:{'2026-12-20':'second'}}:p);
  const put=await a.request('/api/people',{method:'PUT',cookie:owner,json:next,headers:{'If-Match':after.versions.people}});
  assert.equal(put.status,200,await put.text());
  const person=(await boot()).state.people.find(p=>p.id==='person-1');
  assert.equal(person.planningRole,'supervisor');
  assert.equal(person.temporaryPlanningRoleOverrides,undefined);
  assert.equal((await a.DB.prepare('SELECT role FROM user_accounts WHERE id=?').bind(account.id).first()).role,'supervisor');
  const blocked=await a.request('/accounts/toggle',{method:'POST',cookie:owner,form:{id:account.id}});
  assert.equal(blocked.status,200);
  assert.equal((await boot()).state.people.find(p=>p.id==='person-1').planningRole,'supervisor');
 }finally{await a.close();}
});
