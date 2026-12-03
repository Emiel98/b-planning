import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
const withApp=fn=>async()=>{const a=await app();try{await fn(a);}finally{await a.close();}};
test('Actual Worker routes: all four roles load their account',withApp(async a=>{
 for(const role of ['owner','supervisor','second','operator']){const r=await a.request('/api/bootstrap',{cookie:a.cookies[role]});assert.equal(r.status,200,role);const b=await r.json();assert.equal(b.user.staffRole,role);}
}));
test('Protected routes refuse anonymous and non-owner administration',withApp(async a=>{
 for(const path of ['/api/bootstrap','/api/push/config','/api/report-history'])assert.equal((await a.request(path)).status,401,path);
 for(const role of ['supervisor','second','operator'])for(const path of ['/accounts','/roles','/roles/history','/security'])assert.equal((await a.request(path,{cookie:a.cookies[role]})).status,403,role+path);
}));
test('Invalid PIN attempts are counted even without a paired device',withApp(async a=>{
 for(let i=0;i<11;i++)await a.request('/login',{method:'POST',form:{pin:'000001'},headers:{'CF-Connecting-IP':'test-ip'}});
 const r=await a.request('/login',{method:'POST',form:{pin:a.env.LOGIN_PIN},headers:{'CF-Connecting-IP':'test-ip'}});
 assert.notEqual(r.status,303);assert.match(await r.text(),/Te veel pogingen/);
}));
test('Cross-site login is rejected',withApp(async a=>{assert.equal((await a.request('/login',{method:'POST',form:{pin:a.env.LOGIN_PIN},headers:{Origin:'https://evil.invalid'}})).status,403);}));
test('Account deletion handles linked device metadata without deleting planning',withApp(async a=>{
 const account=await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-3'").first();
 await a.request('/api/bootstrap',{cookie:a.cookies.other});
 const before=(await a.DB.prepare('SELECT * FROM planner_data').all()).results;
 const r=await a.request('/accounts/delete',{cookie:a.cookies.owner,method:'POST',form:{id:account.id,confirm_delete:'yes'}});
 assert.equal(r.status,200);assert.equal(await a.DB.prepare('SELECT id FROM user_accounts WHERE id=?').bind(account.id).first(),null);
 assert.deepEqual((await a.DB.prepare('SELECT * FROM planner_data').all()).results,before);
}));
test('Malformed JSON is a client error and does not change data',withApp(async a=>{const r=await a.request('/api/settings',{cookie:a.cookies.owner,method:'PUT',raw:'{bad',headers:{'Content-Type':'application/json','If-Match':'1'}});assert.equal(r.status,400);}));
test('Invalid shift times are rejected before saving',withApp(async a=>{const r=await a.request('/api/settings',{cookie:a.cookies.owner,method:'PUT',json:{morning:'26:00',afternoon:'14:00',night:'22:00'},headers:{'If-Match':'1'}});assert.equal(r.status,400);}));
test('Vacation privacy and write restrictions are enforced for operators and 2e man',withApp(async a=>{
 await a.DB.prepare("UPDATE planner_data SET value=? WHERE key='vacations'").bind(JSON.stringify([{id:'mine',personId:'person-2',start:'2026-12-10',end:'2026-12-10',hours:8},{id:'other',personId:'person-3',start:'2026-12-11',end:'2026-12-11',hours:8}])).run();
 const own=await(await a.request('/api/bootstrap',{cookie:a.cookies.operator})).json();assert.equal(own.state.vacations.length,1);assert.equal(own.state.vacations[0].start,'2026-12-10');
 for(const role of ['operator','second']){
  const b=await(await a.request('/api/bootstrap',{cookie:a.cookies[role]})).json();if(role==='second')assert.equal(b.state.vacations.length,2);
  assert.equal((await a.request('/api/vacations',{cookie:a.cookies[role],method:'POST',json:{}})).status,403);
  assert.equal((await a.request('/api/vacations/mine',{cookie:a.cookies[role],method:'DELETE',json:{}})).status,403);
 }
}));
test('Stale writes are rejected and locked shifts cannot be edited',withApp(async a=>{
 const session={date:'2026-11-30',shift:0,rows:a.state.people.map(p=>({name:p.name,attendance:8,task:'Mengtanks',hours:8,absenceType:'geen',absenceHours:''})),note:''};
 let r=await a.request('/api/session/2026-11-30_0',{method:'PUT',cookie:a.cookies.owner,json:session,headers:{'If-Match':'seed'}});assert.equal(r.status,200);
 r=await a.request('/api/session/2026-11-30_0',{method:'PUT',cookie:a.cookies.owner,json:session,headers:{'If-Match':'seed'}});assert.equal(r.status,409);
 r=await a.request('/shift-lock?date=2026-11-30&shift=0',{method:'POST',cookie:a.cookies.owner,form:{action:'close'},headers:{Accept:'application/json'}});assert.equal(r.status,200,await r.text());
 r=await a.request('/api/session/2026-11-30_0',{method:'PUT',cookie:a.cookies.owner,json:session,headers:{'If-Match':'1'}});assert.equal(r.status,423);
 r=await a.request('/shift-lock?date=2026-11-30&shift=0',{method:'POST',cookie:a.cookies.owner,form:{action:'open',reason:''}});assert.equal(r.status,400);
 r=await a.request('/shift-lock?date=2026-11-30&shift=0',{method:'POST',cookie:a.cookies.owner,form:{action:'open',reason:'Correctie na overdracht'}});assert.equal(r.status,303);
 assert.ok(await a.DB.prepare("SELECT id FROM pb_change_log WHERE verb='Dienst heropend: Correctie na overdracht'").first());
}));
test('Correction permission covers attendance and removal of existing registrations',withApp(async a=>{
 const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam'}).format(new Date());
 const key='session/'+date+'_0',session={date,shift:0,rows:[{name:'Test Operator',attendance:8,task:'Mengtanks',hours:8}],note:''};
 await a.request('/api/'+key,{method:'PUT',cookie:a.cookies.owner,json:session,headers:{'If-Match':'seed'}});
 for(const rows of [[{...session.rows[0],attendance:6}],[]]){const r=await a.request('/api/'+key,{method:'PUT',cookie:a.cookies.second,json:{...session,rows},headers:{'If-Match':'1'}});assert.equal(r.status,403);}
}));
