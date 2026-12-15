import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';

test('Temporary access is owner-managed, shift-bounded, explicit, revocable and cannot escalate to owner',async()=>{
 const realNow=Date.now;
 let now=Date.parse('2026-12-15T21:30:00Z'); // Tuesday, second night shift, 22:30 CET.
 Date.now=()=>now;
 let a;
 try{
  a=await app();
  const owner=a.cookies.owner,operator=a.cookies.operator;
  const account=await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-2'").first();
  const id=account.id;
  const form={id,start_date:'2026-12-15',end_date:'2026-12-15',temporary_role:'supervisor',temporary_mode:'planning'};
  const create=(extra={},cookie=owner)=>a.request('/accounts/temporary-create',{method:'POST',cookie,form:{...form,...extra}});
  const get=async(cookie=operator)=>{const r=await a.request('/api/access-status',{cookie});assert.equal(r.status,200,await r.clone().text());return r.json();};
  const planning=async()=>{const r=await a.request('/api/bootstrap',{cookie:owner});assert.equal(r.status,200);return (await r.json()).state.people.find(p=>p.id==='person-2');};
  const active=()=>a.DB.prepare('SELECT * FROM pb_temporary_functions WHERE user_id=? AND revoked IS NULL').bind(id).first();
  const revoke=async()=>{const row=await active();assert.ok(row);const r=await a.request('/accounts/temporary-revoke',{method:'POST',cookie:owner,form:{id,assignment_id:row.id}});assert.equal(r.status,200);assert.equal(await active(),null);};
  const clock=async(value)=>{now=Date.parse(value);await a.DB.prepare('UPDATE pb_admin_activity SET last_seen=?').bind(now).run();};
  const base=(await get()).permissions.sort();assert.ok(!base.includes('dienst.bewerken'));assert.equal((await create({},operator)).status,403);
  let r=await create({temporary_role:'owner'});assert.equal(r.status,200);assert.equal(await active(),null);
  r=await create({temporary_mode:'full'});assert.equal(await active(),null);
  r=await create();assert.match(await r.text(),/Tijdelijke functie opgeslagen/);
  assert.deepEqual((await get()).permissions.sort(),base);assert.equal((await get()).temporaryFunction.mode,'planning');
  assert.equal((await planning()).planningRole,'operator');assert.equal((await planning()).temporaryPlanningRoleOverrides['2026-12-15'],'supervisor');
  assert.match(await (await create()).text(),/bestaat al/);
  await revoke();
  assert.equal((await planning()).temporaryPlanningRoleOverrides,undefined);
  await create({temporary_mode:'selected',temporary_permission:'not.a.right'});assert.equal(await active(),null);
  r=await create({temporary_mode:'selected',temporary_permission:'dienst.bewerken'});assert.match(await r.text(),/Tijdelijke functie opgeslagen/);
  let selected=await get();assert.equal(selected.role,'admin');assert.deepEqual(selected.permissions.sort(),[...base,'dienst.bewerken'].sort());
  assert.equal((await a.request('/accounts',{cookie:operator})).status,403);
  assert.equal((await a.request('/roles/save',{method:'POST',cookie:operator,form:{}})).status,403);
  const original=await a.DB.prepare('SELECT role FROM user_accounts WHERE id=?').bind(id).first();assert.equal(original.role,'operator');
  // Permission does not follow altered shift settings after approval.
  const row=await active(),window=JSON.parse(row.windows)[0];assert.equal(window.end,Date.parse('2026-12-16T05:00:00Z'));
  await a.DB.prepare("UPDATE planner_data SET value=? WHERE key='settings'").bind(JSON.stringify({morning:'07:00',afternoon:'14:00',night:'22:00'})).run();
  await clock('2026-12-16T00:30:00Z');assert.ok((await get()).permissions.includes('dienst.bewerken'));
  await clock('2026-12-16T05:00:00Z');assert.deepEqual((await get()).permissions.sort(),base);assert.equal((await get()).temporaryFunction,null);
  await a.DB.prepare("UPDATE planner_data SET value=? WHERE key='settings'").bind(JSON.stringify({morning:'06:00',afternoon:'14:00',night:'22:00'})).run();
  await clock('2026-12-15T21:30:00Z');await revoke();assert.deepEqual((await get()).permissions.sort(),base);
  r=await create({temporary_mode:'full',confirm_full:'yes'});assert.match(await r.text(),/Tijdelijke functie opgeslagen/);
  const full=await get();assert.ok(full.permissions.includes('rapportages.bekijken'));assert.ok(full.permissions.includes('dienst.bewerken'));
  assert.equal((await a.request('/accounts',{cookie:operator})).status,403);
  assert.equal((await a.DB.prepare('SELECT role FROM user_accounts WHERE id=?').bind(id).first()).role,'operator');
  await a.DB.prepare("INSERT INTO pb_right_exceptions(user_id,permission,enabled,expires) VALUES(?,?,0,NULL)").bind(id,'rapportages.bekijken').run();
  assert.ok(!(await get()).permissions.includes('rapportages.bekijken'));
  await revoke();assert.deepEqual((await get()).permissions.sort(),base);
 }finally{if(a)await a.close();Date.now=realNow;}
});
