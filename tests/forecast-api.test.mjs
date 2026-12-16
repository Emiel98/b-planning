import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';

const endpoint='/api/personnel-forecast';
const withApp=fn=>async()=>{const a=await app();try{await fn(a);}finally{await a.close();}};

test('forecast API persists calendar ranges, free days and generator attribution',withApp(async a=>{
 const cookie=a.cookies.supervisor;
 assert.deepEqual(await(await a.request(endpoint,{cookie})).json(),{snapshot:null});
 for(const horizon of [7,14,30]){
  const before=Date.now();
  const r=await a.request(endpoint,{cookie,method:'POST',json:{period:'range',start:'2026-12-01',horizon}});
  assert.equal(r.status,200,await r.clone().text());
  const saved=await r.json();assert.equal(saved.generatedBy,'Test Supervisor');assert.ok(saved.generatedAt>=before);
  const {snapshot}=await(await a.request(endpoint,{cookie})).json();
  assert.equal(snapshot.generatedAt,saved.generatedAt);assert.equal(snapshot.generatedBy,saved.generatedBy);
  assert.equal(snapshot.data.plans.length,horizon);
  assert.deepEqual(snapshot.data.plans.map(p=>p.date),Array.from({length:horizon},(_,i)=>new Date(Date.UTC(2026,11,1+i)).toISOString().slice(0,10)));
  assert.ok(snapshot.data.plans.some(p=>p.status==='Vrij'));
  const stored=await a.DB.prepare('SELECT payload,generated_by FROM pb_forecast_snapshot WHERE id=1').first();
  assert.deepEqual(JSON.parse(stored.payload),snapshot.data);assert.equal(stored.generated_by,'Test Supervisor');
 }
 const r=await a.request(endpoint,{cookie,method:'POST',json:{period:'cycle',start:'2026-12-01'}});
 assert.equal(r.status,200);
 const {snapshot}=await(await a.request(endpoint,{cookie})).json();assert.equal(snapshot.data.plans.length,6);
}));

test('forecast API separates viewing and generation and immediately applies exceptions',withApp(async a=>{
 const cookie=a.cookies.supervisor,body={period:'range',start:'2026-12-01',horizon:7};
 const user=await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-0'").first();
 assert.equal((await a.request(endpoint)).status,401);
 assert.equal((await a.request(endpoint,{cookie:a.cookies.operator})).status,403);
 assert.equal((await a.request(endpoint,{cookie:a.cookies.operator,method:'POST',json:body})).status,403);
 assert.equal((await a.request(endpoint,{cookie,method:'POST',json:body})).status,200);
 const previous=await(await a.request(endpoint,{cookie})).json();
 await a.DB.prepare('INSERT OR REPLACE INTO pb_right_exceptions VALUES(?,?,?,?)').bind(user.id,'planning.prognose_genereren',0,null).run();
 assert.equal((await a.request(endpoint,{cookie,method:'POST',json:body})).status,403);
 assert.deepEqual(await(await a.request(endpoint,{cookie})).json(),previous);
 await a.DB.prepare('UPDATE pb_right_exceptions SET expires=? WHERE user_id=?').bind(Date.now()-100,user.id).run();
 assert.equal((await a.request(endpoint,{cookie,method:'POST',json:body})).status,200);
 await a.DB.prepare('INSERT OR REPLACE INTO pb_right_exceptions VALUES(?,?,?,?)').bind(user.id,'planning.prognose',0,null).run();
 assert.equal((await a.request(endpoint,{cookie})).status,403);
 assert.equal((await a.request(endpoint,{cookie,method:'POST',json:body})).status,403);
}));

test('invalid forecast requests and cross-origin writes leave the saved snapshot intact',withApp(async a=>{
 const cookie=a.cookies.owner,body={period:'range',start:'2026-12-01',horizon:30};
 assert.equal((await a.request(endpoint,{cookie,method:'POST',json:body})).status,200);
 const before=await(await a.request(endpoint,{cookie})).json();
 for(const patch of [{horizon:365},{horizon:'30'},{start:'2026-02-30'},{start:'1999-12-31'},{period:'all'}]){
  assert.equal((await a.request(endpoint,{cookie,method:'POST',json:{...body,...patch}})).status,400);
 }
 assert.equal((await a.request(endpoint,{cookie,method:'POST',json:body,headers:{Origin:'https://foreign.invalid'}})).status,403);
 assert.equal((await a.request(endpoint,{cookie,method:'DELETE'})).status,405);
 assert.deepEqual(await(await a.request(endpoint,{cookie})).json(),before);
}));

test('printing requires current view and print rights but no generation or intelligent planning grant',withApp(async a=>{
 const cookie=a.cookies.supervisor,print=endpoint+'/print',plan='/api/personnel-planning/print';
 const user=await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-0'").first();
 const deny=key=>a.DB.prepare('INSERT OR REPLACE INTO pb_right_exceptions VALUES(?,?,0,NULL)').bind(user.id,key).run();
 const save=await a.request(endpoint,{cookie,method:'POST',json:{period:'range',start:'2026-12-01',horizon:14}});
 const {generatedAt}=await save.json();
 const options={cookie,method:'POST',json:{generatedAt}};
 assert.equal((await a.request(plan,options)).status,200);
 await deny('planning.afdrukken');
 assert.equal((await a.request(plan,options)).status,403);
 await deny('planning.intelligent');await deny('planning.prognose_genereren');
 const printable=await a.request(print,options);assert.equal(printable.status,200);
 const data=await printable.json();assert.equal(data.plans.length,14);assert.equal(data.generatedBy,'Test Supervisor');
 assert.equal((await a.request(print,{...options,json:{generatedAt:generatedAt-1}})).status,409);
 assert.equal((await a.request(print,{...options,headers:{Origin:'https://foreign.invalid'}})).status,403);
 assert.equal((await a.request(print,{...options,cookie:a.cookies.operator})).status,403);
 await deny('planning.prognose_afdrukken');
 assert.equal((await a.request(print,options)).status,403);
 assert.equal((await a.request(endpoint,{cookie})).status,200);
}));

test('Vacation API partial absence remains review-only in a stored forecast, explicit absence remains excluded',withApp(async a=>{
 const cookie=a.cookies.owner,day='2026-12-01';
 const bootstrap=async()=>await (await a.request('/api/bootstrap',{cookie})).json();
 const load=async()=>{
  const r=await a.request(endpoint,{cookie,method:'POST',json:{period:'range',start:day,horizon:7}});
  assert.equal(r.status,200);
  return (await (await a.request(endpoint,{cookie})).json()).snapshot.data.plans[0];
 };
 for(const [personId,hours] of [['person-0',4],['person-1',8]]){
  const r=await a.request('/api/vacations',{cookie,method:'POST',json:{personId,hours,start:day,end:day,versions:(await bootstrap()).versions}});
  assert.equal(r.status,200);
 }
 const p=await load();
 assert.ok(p.partial.includes('Test Supervisor'));
 assert.equal(p.assignments.find(r=>r.name==='Test Supervisor')?.hours,4);
 assert.ok(p.unavailable.includes('Test Tweede'));
 const row=p.hourPlan.rows.find(r=>r.name==='Test Supervisor');
 assert.equal(row.reviewOnly,true);assert.ok(!row.partialReady);
 assert.ok(row.tasks.reduce((sum,t)=>sum+t.hours,0)<=4);
 const original=(await bootstrap()).state.sessions[day+'_0'];
 assert.equal(original.rows[0].attendance,0);
 original.rows[0].absenceType='ziek';
 await a.DB.prepare('UPDATE planner_data SET value=? WHERE key=?').bind(JSON.stringify(original),'session/'+day+'_0').run();
 assert.ok((await load()).unavailable.includes('Test Supervisor'));
}));

test('90 dagen met 24 medewerkers behouden alle uren, redenen en afdrukgegevens in D1',withApp(async a=>{
 const cookie=a.cookies.owner;
 const people=Array.from({length:24},(_,i)=>({id:'s'+i,name:'Testmedewerker '+i,role:'A',active:true}));
 const tasks=['A','B','C','D','E','F'];
 const data={people,tasks:[...tasks,'Pauze','Schoonmaak'],qualifications:people.flatMap(p=>tasks.map(task=>({name:p.name,task,level:'Zelfstandig'}))),minimum:tasks.map((task,i)=>({task,morning:i<2?1:0,afternoon:i<2?1:0,night:i<2?1:0,morningDesired:1,afternoonDesired:1,nightDesired:1})),taskDefaults:[{task:'A',hours:5},{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]};
 for(const [k,v] of Object.entries(data))await a.DB.prepare('INSERT OR REPLACE INTO planner_data(key,value,version) VALUES(?,?,1)').bind(k,JSON.stringify(v)).run();
 const response=await a.request(endpoint,{cookie,method:'POST',json:{period:'range',start:'2027-01-01',horizon:90}});
 assert.equal(response.status,200,await response.clone().text());
 const {snapshot}=await(await a.request(endpoint,{cookie})).json();
 const plans=snapshot.data.plans;
 assert.equal(plans.length,90);assert.equal(new Set(plans.map(p=>p.date)).size,90);
 assert.ok(JSON.stringify(snapshot.data).length>500000);
 assert.ok((await a.DB.prepare('SELECT length(payload) AS size FROM pb_forecast_snapshot').first()).size<500000);
 for(const p of plans.filter(x=>x.hourPlan)){
  assert.equal(p.hourPlan.rows.length,24);
  assert.equal(p.hourPlan.balance.available,192);
  assert.ok(p.hourPlan.rows.every(x=>x.why.length&&!x.windows));
 }
 const print=await a.request(endpoint+'/print',{cookie,method:'POST',json:{generatedAt:snapshot.generatedAt}});
 assert.equal(print.status,200);assert.deepEqual((await print.json()).plans,plans);
}));

test('forecast history keeps earlier versions that can be reopened and printed, limited to the latest twenty',withApp(async a=>{
 const cookie=a.cookies.supervisor,history=async()=>(await(await a.request(endpoint+'?history=1',{cookie})).json()).history;
 assert.deepEqual(await history(),[]);
 const saved=[];
 for(const horizon of [7,14]){const r=await a.request(endpoint,{cookie,method:'POST',json:{period:'range',start:'2026-12-01',horizon}});assert.equal(r.status,200);saved.push(await r.json());}
 const list=await history();
 assert.equal(list.length,2);
 assert.deepEqual(list.map(h=>h.horizon),[14,7]);
 assert.ok(list.every(h=>h.generatedBy==='Test Supervisor'&&h.start==='2026-12-01'&&h.period==='range'));
 const old=await(await a.request(endpoint+'?id='+list[1].id,{cookie})).json();
 assert.equal(old.snapshot.historyId,list[1].id);assert.equal(old.snapshot.data.plans.length,7);assert.equal(old.snapshot.generatedAt,saved[0].generatedAt);
 const current=await(await a.request(endpoint,{cookie})).json();
 assert.equal(current.snapshot.data.plans.length,14);assert.equal(current.snapshot.historyId,undefined);
 const print=await a.request(endpoint+'/print',{cookie,method:'POST',json:{generatedAt:saved[0].generatedAt}});
 assert.equal(print.status,200,await print.clone().text());assert.equal((await print.json()).plans.length,7);
 assert.equal((await a.request(endpoint+'?id=999999',{cookie})).status,404);
 assert.equal((await a.request(endpoint+'?id=abc',{cookie})).status,400);
 for(const role of ['operator'])for(const path of [endpoint+'?history=1',endpoint+'?id='+list[0].id])assert.equal((await a.request(path,{cookie:a.cookies[role]})).status,403);
 for(let i=0;i<21;i++)assert.equal((await a.request(endpoint,{cookie,method:'POST',json:{period:'range',start:'2026-12-01',horizon:7}})).status,200);
 assert.equal((await history()).length,20);
 assert.equal((await a.DB.prepare('SELECT COUNT(*) AS n FROM pb_forecast_history').first()).n,20);
 assert.equal((await a.request(endpoint+'?id='+list[1].id,{cookie})).status,404);
}));

test('an existing snapshot from before the history feature becomes the first history entry',withApp(async a=>{
 const cookie=a.cookies.supervisor;
 assert.equal((await a.request(endpoint,{cookie,method:'POST',json:{period:'cycle',start:'2026-12-01'}})).status,200);
 await a.DB.prepare('DROP TABLE pb_forecast_history').run();
 const list=(await(await a.request(endpoint+'?history=1',{cookie})).json()).history;
 assert.equal(list.length,1);assert.equal(list[0].period,'cycle');assert.equal(list[0].horizon,6);
 const snap=await a.DB.prepare('SELECT generated_at FROM pb_forecast_snapshot WHERE id=1').first();
 assert.equal(list[0].generatedAt,snap.generated_at);
}));
