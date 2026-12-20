import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';

const path='/api/external-overtime';
const entry={personId:'person-2',date:'2026-12-01',start:'22:00',end:'06:00',team:'A',pauseMinutes:30,notes:'Fixture'};
const fixture=fn=>async()=>{const a=await app();try{
 const write=(method='POST',data=entry,id='',version,role='supervisor')=>a.request(path+(id?'/'+id:''),{method,cookie:a.cookies[role],json:data,headers:version?{'If-Match':String(version)}:{}});
 const list=async()=> (await (await a.request(path,{cookie:a.cookies.supervisor})).json()).records;
 await fn(a,write,list);
}finally{await a.close();}};

test('overtime rejects duplicate submissions, stale edits and stale deletes atomically',fixture(async(a,write,list)=>{
 assert.equal((await write('POST',{...entry,team:'B'})).status,400);
 const outcomes=await Promise.all([write(),write()]);
 assert.deepEqual(outcomes.map(r=>r.status).sort(),[200,409]);
 const [row]=await list();assert.equal(row.net_minutes,450);
 assert.equal((await write('PUT',entry,row.id)).status,409);
 const update=await write('PUT',{...entry,notes:'updated'},row.id,row.updated_at);
 assert.equal(update.status,200);
 const next=(await update.json()).record;
 assert.ok(next.updated_at>row.updated_at);
 for(const method of ['PUT','DELETE'])assert.equal((await write(method,entry,row.id,row.updated_at)).status,409);
 assert.equal((await list())[0].notes,'updated');
 assert.equal((await write('DELETE',entry,row.id,next.updated_at)).status,200);
 assert.equal((await list()).length,0);
}));

test('overtime rights follow current account, action and expiry, including own records',fixture(async(a,write,list)=>{
 for(const role of ['operator','second'])assert.equal((await write('POST',entry,'',null,role)).status,403);
 assert.equal((await write()).status,200);
 const [row]=await list();
 const view=async role=>(await(await a.request('/api/bootstrap',{cookie:a.cookies[role]})).json()).state.externalOvertime;
 assert.equal((await view('operator')).length,1);assert.deepEqual(await view('other'),[]);
 const user=await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-0'").first();
 for(const [method,action] of [['POST','toevoegen'],['PUT','wijzigen'],['DELETE','verwijderen']]){
  await a.DB.prepare('INSERT OR REPLACE INTO pb_right_exceptions VALUES(?,?,0,NULL)').bind(user.id,'extern_overwerk.'+action).run();
  assert.equal((await write(method,entry,method==='POST'?'':row.id,row.updated_at)).status,403);
  assert.equal((await list()).length,1);
 }
 await a.DB.prepare('UPDATE pb_right_exceptions SET expires=? WHERE user_id=?').bind(Date.now()-100,user.id).run();
 assert.equal((await write('DELETE',entry,row.id,row.updated_at)).status,200);
}));

test('historical own-team rows remain editable without allowing a new B registration',fixture(async(a,write,list)=>{
 await write();const [row]=await list();
 assert.equal((await write('PUT',{...entry,team:'B'},row.id,row.updated_at)).status,400);
 await a.DB.prepare("UPDATE pb_external_overtime SET other_team='B' WHERE id=?").bind(row.id).run();
 assert.equal((await write('PUT',{...entry,team:'B',notes:'Historisch'},row.id,row.updated_at)).status,200);
 assert.equal((await list())[0].notes,'Historisch');
}));

const operatorScope=async a=>{
 const uid=await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-2'").first('id');
 const grant=async action=>assert.equal((await a.request('/roles/exception',{method:'POST',cookie:a.cookies.owner,form:{
  user_id:uid,permission:'extern_overwerk.eigen_'+action,mode:'allow',expires:''
 }})).status,200);
 const own=(method='GET',row,json,headers={},filter='')=>a.request(path+(row?'/'+row.id:'')+'?scope=own'+filter,{
  cookie:a.cookies.operator,method,json,headers:{...(row?{'If-Match':String(row.updated_at)}:{}),...headers}});
 return {uid,grant,own};
};
test('own overtime is bound to the active account, including monthly queries and mutations',fixture(async(a,write,list)=>{
 const {uid,grant,own}=await operatorScope(a);
 assert.equal((await own('POST',null,entry)).status,403);
 await write('POST',{...entry,personId:'person-3',notes:'Andere operator'});
 const [foreign]=await list();
 assert.deepEqual((await (await own()).json()).records,[]);
 await grant('toevoegen');
 const {personId,...self}=entry;
 assert.equal((await own('POST',null,self,{Origin:'https://foreign.test'})).status,403);
 assert.equal((await own('POST',null,{...entry,personId:'person-3'})).status,403);
 assert.equal((await write('POST',entry,'',null,'operator')).status,403);
 const created=await own('POST',null,self);
 assert.equal(created.status,200);
 const {record:row}=await created.json();
 assert.equal(row.person_id,personId);
 assert.equal(row.net_minutes,450);
 assert.equal((await own('POST',null,self)).status,409);
 for(const [month,count] of [['2026-12',1],['2027-01',0]]){
  const {records}=await (await own('GET',null,undefined,{},'&month='+month)).json();
  assert.equal(records.length,count);
  assert.ok(records.every(r=>r.person_id===personId));
 }
 for(const method of ['PUT','DELETE'])assert.equal((await own(method,row,self)).status,403);
 await grant('wijzigen');
 assert.equal((await own('PUT',foreign,self)).status,404);
 assert.equal((await own('PUT',row,{...self,personId:'person-3'})).status,403);
 const {record:next}=await (await own('PUT',row,{...self,pauseMinutes:60})).json();
 assert.equal(next.net_minutes,420);
 assert.equal((await own('DELETE',next)).status,403);
 await grant('verwijderen');
 assert.equal((await own('DELETE',foreign)).status,404);
 assert.equal((await own('DELETE',row)).status,409);
 const bootstrap=await (await a.request('/api/bootstrap',{cookie:a.cookies.operator})).json();
 assert.equal(bootstrap.role,'viewer');
 assert.equal(bootstrap.state.ownOvertimeLinked,true);
 assert.deepEqual(bootstrap.state.externalOvertime,[next]);
 assert.equal((await own('DELETE',next)).status,200);
 assert.deepEqual(await list(),[foreign]);
 await a.DB.prepare('UPDATE pb_right_exceptions SET expires=? WHERE user_id=?').bind(Date.now()-100,uid).run();
 assert.equal((await own('POST',null,self)).status,403);
}));
test('own overtime needs current read access and a linked employee',fixture(async(a,write,list)=>{
 const {uid,grant,own}=await operatorScope(a);
 await grant('toevoegen');
 await a.DB.prepare("INSERT OR REPLACE INTO pb_right_exceptions VALUES(?,'extern_overwerk.eigen_bekijken',0,NULL)").bind(uid).run();
 assert.equal((await own()).status,403);
 assert.equal((await own('POST',null,entry)).status,403);
 await grant('bekijken');
 assert.equal((await own()).status,200);
 await a.DB.prepare("UPDATE user_accounts SET person_id=NULL WHERE id=?").bind(uid).run();
 for(const response of [await own(),await own('POST',null,entry)])assert.ok([401,403].includes(response.status));
 assert.deepEqual(await list(),[]);
}));

test('year totals follow the linked employee, start year and current personal view grants',fixture(async(a,write)=>{
 const {uid,grant,own}=await operatorScope(a);
 const get=async(year=2026)=>a.request('/my-year?year='+year,{cookie:a.cookies.operator});
 await grant('toevoegen');
 assert.equal((await own('POST',null,{...entry,date:'2026-12-31'})).status,200);
 assert.equal((await write('POST',{...entry,personId:'person-3'})).status,200);
 assert.match(await(await get()).text(),/>Extern overwerk<\/td><td[^>]*>7,5 uur</);
 assert.match(await(await get(2027)).text(),/>Extern overwerk<\/td><td[^>]*>0 uur</);
 const deny=key=>a.DB.prepare('INSERT OR REPLACE INTO pb_right_exceptions VALUES(?,?,0,NULL)').bind(uid,key).run();
 await deny('extern_overwerk.eigen_bekijken');
 const page=await(await get()).text();
 assert.match(page,/>Gewerkte uren<\/td>/);
 assert.doesNotMatch(page,/>Extern overwerk<\/td>/);
 await deny('uren.eigen_bekijken');
 assert.equal((await get()).status,403);
 const notifications=await(await a.request('/notifications',{cookie:a.cookies.operator})).text();
 assert.doesNotMatch(notifications,/href="\/my-year"/);
}));

test('personal year totals never combine two employees with matching names',fixture(async a=>{
 const people=structuredClone(a.state.people);
 people[3].name=people[2].name;
 await a.DB.prepare("UPDATE planner_data SET value=? WHERE key='people'").bind(JSON.stringify(people)).run();
 const r=await a.request('/my-year?year=2026',{cookie:a.cookies.operator});
 assert.equal(r.status,409);
 assert.match((await r.json()).error,/medewerkerskoppeling/);
}));
