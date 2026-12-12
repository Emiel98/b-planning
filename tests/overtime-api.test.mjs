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
