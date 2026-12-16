import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
import worker from '../worker.js';
import {runSystemChecks} from '../system-status.js';
// The five-minute cron used to read every stored shift several times per run. These tests keep the
// expensive statements out of the steady-state run, while reports, reminders and checks keep working.
const FULL=['SELECT key,value,version FROM planner_data','SELECT key FROM pb_shift_locks','SELECT key,closed_at,actor FROM pb_shift_locks ORDER BY key','json_valid','FROM pb_backup_values v LEFT JOIN'];
async function setup(){
 const a=await app();
 await a.request('/api/bootstrap',{cookie:a.cookies.owner});
 for(let n=0;n<60;n++){const date=new Date(Date.UTC(2026,0,n+1)).toISOString().slice(0,10);await a.DB.prepare('INSERT OR IGNORE INTO planner_data(key,value,version) VALUES(?,?,1)').bind('session/'+date+'_0',JSON.stringify({date,shift:0,note:'',rows:[]})).run();}
 const seen=[],prep=a.DB.prepare.bind(a.DB);
 a.DB.prepare=sql=>{seen.push(sql);return prep(sql);};
 const tick=async()=>{seen.length=0;const pending=[];await worker.scheduled({cron:'*/5 * * * *'},a.env,{waitUntil:p=>pending.push(p)});await Promise.allSettled(pending);return seen.filter(sql=>FULL.some(f=>sql.includes(f)));};
 return {a,tick,seen};
}
test('a repeated five-minute run reads no full planning, lock, integrity or archive tables',async()=>{
 const {a,tick}=await setup();
 try{
  await tick();
  assert.deepEqual(await tick(),[]);
  await a.DB.prepare('INSERT OR REPLACE INTO pb_report_mail(id,value) VALUES(1,?)').bind(JSON.stringify({email:'test@example.invalid',day:true,cycle:true,month:true,delay:5,orientation:'portrait',since:Date.UTC(2026,0,1),verified:false})).run();
  await a.request('/api/bootstrap',{cookie:a.cookies.supervisor});
  assert.ok((await tick()).includes('SELECT key,value,version FROM planner_data'),'blocked reports are validated once');
  assert.deepEqual(await tick(),[],'unchanged blocked reports are not validated again');
  await a.DB.prepare("UPDATE planner_data SET value=?,version=version+1 WHERE key='tasks'").bind(JSON.stringify(['Mengtanks','Overwerk','Fictief'])).run();
  assert.ok((await tick()).includes('SELECT key,value,version FROM planner_data'),'a planning change triggers validation again');
  await a.DB.prepare("UPDATE pb_report_jobs SET status='Verzonden'").run();
  assert.deepEqual(await tick(),[]);
 }finally{await a.close();}
});
test('integrity and R2 checks are spaced out but run immediately on request',async()=>{
 const {a,tick,seen}=await setup();
 try{
  await tick();
  const first=await a.DB.prepare("SELECT checked_at FROM pb_system_checks WHERE component='integrity'").first();
  assert.ok(first?.checked_at>0);
  await tick();
  assert.equal((await a.DB.prepare("SELECT checked_at FROM pb_system_checks WHERE component='integrity'").first()).checked_at,first.checked_at);
  assert.ok((await a.DB.prepare("SELECT checked_at FROM pb_system_checks WHERE component='database'").first()).checked_at>=first.checked_at);
  seen.length=0;
  await runSystemChecks(a.env,{force:true});
  assert.ok(seen.some(sql=>sql.includes('json_valid')),'manual check runs the integrity scan');
  await a.DB.prepare("UPDATE pb_system_checks SET checked_at=checked_at-21600001 WHERE component='integrity'").run();
  assert.ok((await tick()).some(sql=>sql.includes('json_valid')),'due after six hours');
 }finally{await a.close();}
});
test('open checklist items still send one reminder with the reduced planning read',async t=>{
 const a=await app();
 try{
  await a.request('/api/bootstrap',{cookie:a.cookies.owner});
  await a.DB.prepare('INSERT OR REPLACE INTO planner_data(key,value,version) VALUES(?,?,1)').bind('checklists',JSON.stringify({'2026-11-10_0':[{text:'Fictieve controle',done:false}]})).run();
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-11-10T08:30:00Z')});
  const seen=[],prep=a.DB.prepare.bind(a.DB);a.DB.prepare=sql=>{seen.push(sql);return prep(sql);};
  for(let i=0;i<2;i++){const pending=[];await worker.scheduled({cron:'*/5 * * * *'},a.env,{waitUntil:p=>pending.push(p)});await Promise.allSettled(pending);}
  const messages=(await a.DB.prepare("SELECT user_id,message FROM pb_messages WHERE message LIKE '%openstaande diensttaken%'").all()).results;
  assert.ok(messages.length>=1,'at least one reminder');
  assert.equal(new Set(messages.map(m=>m.user_id)).size,messages.length,'one reminder per account');
  assert.ok(messages.every(m=>m.message.startsWith('1 openstaande diensttaken voor 2026-11-10')));
  assert.ok(!seen.includes('SELECT key,value,version FROM planner_data'));
 }finally{t.mock.timers.reset();await a.close();}
});
