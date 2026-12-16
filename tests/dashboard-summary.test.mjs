import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';

test('Dashboard beperkt databasewerk, bewaart taakstanden en registreert de foutfase',async()=>{
 const a=await app();
 try{
  const path='/api/supervisor-dashboard?date=2026-11-10';
  const read=()=>a.request(path,{cookie:a.cookies.owner});
  const save=value=>a.DB.prepare("INSERT OR REPLACE INTO planner_data(key,value,version) VALUES('checklists',?,1)").bind(JSON.stringify({'2026-11-10_0':value})).run();
  await save([{done:true},{done:false}]);
  const prepare=a.DB.prepare.bind(a.DB),queries=[];
  a.DB.prepare=sql=>{queries.push(sql);return prepare(sql)};
  const r=await read();
  assert.equal(r.status,200);
  const data=await r.json();
  assert.equal(data.tasks,1);
  assert.ok(Array.isArray(data.checks));
  assert.ok(!queries.some(q=>/SELECT key,value,version FROM planner_data|FROM pb_system_samples WHERE|SELECT \* FROM pb_system_errors ORDER/i.test(q)));
  await save({text:'private fixture'});
  const failed=await read();
  assert.equal(failed.status,500);
  const {reference}=await failed.json();
  const event=await a.DB.prepare('SELECT source,code FROM pb_system_errors WHERE id=?').bind(reference).first();
  assert.equal(event.source,'dashboard_tasks');
  assert.equal(event.code,'UNEXPECTED');
  await save([]);
  assert.equal((await (await read()).json()).tasks,0);
 }finally{await a.close()}
});

test('Supervisor-dashboard toont storingen alleen met procesrecht en ongelezen meldingen alleen van de gebruiker zelf (P7.11 D)',async()=>{
 const a=await app();
 try{
  a.env.PB_TEST_MODE=true;
  const path='/api/supervisor-dashboard?date=2026-11-10',proc='/api/process?date=2026-11-10';
  const first=await(await a.request(path,{cookie:a.cookies.supervisor})).json();
  assert.equal(first.production.outages.length,0);assert.ok(Array.isArray(first.messages));
  const t=await(await a.request(proc,{cookie:a.cookies.owner,method:'POST',json:{action:'template',version:'0'}})).json();
  const base=(await(await a.request(path,{cookie:a.cookies.supervisor})).json()).production.outages.length;
  assert.equal((await a.request(proc,{cookie:a.cookies.second,method:'POST',json:{action:'outage',id:'i-mengtank-a',out:true,reason:'Fictieve storing',until:'2026-11-12',version:t.version}})).status,200);
  const data=await(await a.request(path,{cookie:a.cookies.supervisor})).json();
  assert.equal(data.production.outages.length,base+1);assert.ok(data.production.outages.some(o=>o.reason==='Fictieve storing'));
  const later=await(await a.request('/api/supervisor-dashboard?date=2026-11-13',{cookie:a.cookies.supervisor})).json();
  assert.ok(!later.production.outages.some(o=>o.reason==='Fictieve storing'),'storing verloopt na de einddatum');
  const sup=(await a.DB.prepare("SELECT id FROM user_accounts WHERE role='supervisor' LIMIT 1").first())?.id;
  const other=(await a.DB.prepare("SELECT id FROM user_accounts WHERE id<>? LIMIT 1").bind(sup).first()).id;
  await a.DB.prepare("INSERT INTO pb_messages(user_id,ts,message,title) VALUES(?,?,?,?),(?,?,?,?)").bind(sup,Date.now(),'Fictief','Eigen fictieve melding',other,Date.now(),'Fictief','Melding van een ander').run();
  const msg=await(await a.request(path,{cookie:a.cookies.supervisor})).json();
  assert.deepEqual(msg.messages.map(m=>m.title),['Eigen fictieve melding']);
  assert.ok(!JSON.stringify(msg).includes('Melding van een ander'));
  a.env.PB_TEST_MODE=false;a.env.PB_PROCESS_ENABLED='';
  assert.equal((await(await a.request(path,{cookie:a.cookies.supervisor})).json()).production,null,'zonder procesbeheer geen productiegegevens');
 }finally{await a.close()}
});
