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
