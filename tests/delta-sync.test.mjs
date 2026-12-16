import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {app} from './helpers/app.mjs';
// Delta sync must give every role exactly the state a full bootstrap gives, using the client's own merge code.
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const page=JSON.parse(source.split('\n').find(x=>x.startsWith('const PAGE_TEMPLATE = ')).slice(22).replace(/;$/,''));
const patchCode=page.slice(page.indexOf('function pbSyncPatch('),page.indexOf('\n',page.indexOf('function pbSyncPatch(')));
const client=vm.runInNewContext(patchCode+';pbSyncPatch');
const defaults=s=>{s.checklists??={};s.vacations??=[];s.taskDefaults??=[];return s;};
const merge=(prev,data)=>{const state=structuredClone(prev.state),versions={...prev.versions};for(const p of data.patches)client(state,p);for(const [k,v] of Object.entries(data.versions))if(v===null)delete versions[k];else versions[k]=v;return {state:defaults(state),versions};};
const roles=['owner','supervisor','second','operator'];
async function seeded(){
 const a=await app(),{DB}=a,names=a.state.people.map(p=>p.name);
 const put=(key,value)=>DB.prepare('INSERT INTO planner_data(key,value,version) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET value=excluded.value,version=planner_data.version+1').bind(key,JSON.stringify(value)).run();
 const session=(date,shift,extra={})=>({date,shift,note:'Fictief',rows:names.map((name,i)=>({name,attendance:i===2?4:8,task:'Mengtanks',hours:i===2?4:8,absenceType:i===2?'verlof':'geen',absenceHours:i===2?4:'',...extra}))});
 for(const date of ['2026-11-10','2026-11-11','2026-11-20','2026-11-21'])await put('session/'+date+'_0',session(date,0));
 await put('vacations',[{id:'v1',personId:'person-2',start:'2026-11-10',end:'2026-11-10',hours:4},{id:'v2',personId:'person-3',start:'2026-11-12',end:'2026-11-12',hours:8}]);
 await put('qualifications',names.map(name=>({name,task:'Mengtanks',level:'Zelfstandig'})));
 await put('checklists',{'2026-11-10_0':[{text:'Fictief',done:false}]});
 return {a,put,session};
}
async function read(a,role,prev){
 const headers=prev?{'X-PB-Sync':prev.syncToken,'X-PB-Seq':String(prev.syncSeq),'X-PB-Base':prev.syncBase}:{};
 const r=await a.request('/api/bootstrap',{cookie:a.cookies[role],headers});assert.equal(r.status,200);return r.json();
}
test('delta sync gives every role exactly the state of a full bootstrap after each kind of change',async()=>{
 const {a,put,session}=await seeded();
 try{
  const changes=role=>{const day='2026-12-0'+(roles.indexOf(role)+1);return [
   ['change one shift',()=>put('session/2026-11-10_0',session('2026-11-10',0,{note:role}))],
   ['add a shift',()=>put('session/'+day+'_0',session(day,0))],
   ['delete a shift',()=>a.DB.prepare('DELETE FROM planner_data WHERE key=?').bind('session/'+day+'_0').run()],
   ['change qualifications',()=>put('qualifications',[{name:'Test Operator',task:'Mengtanks',level:'In opleiding'}])],
   ['change vacations',()=>put('vacations',[{id:'v3',personId:'person-2',start:'2026-11-21',end:'2026-11-21',hours:8}])],
   ['change tasks and minimum',async()=>{await put('tasks',['Mengtanks','Overwerk','Fictief']);await put('minimum',[{task:'Mengtanks',morning:1,afternoon:1,night:1}]);}],
   ['tick a checklist',()=>put('checklists',{'2026-11-10_0':[{text:'Fictief',done:true}]})],
   ['open duty task',()=>a.DB.prepare("INSERT INTO pb_duty_tasks(id,shift_key,rule_id,title,person_id,done) VALUES(?,'2026-11-20_0',NULL,'Fictief','person-2',0)").bind('t-'+role).run()],
   ['no change',async()=>{}]
  ];};
  for(const role of roles){
   let prev=await read(a,role);
   assert.ok(Number.isInteger(prev.syncSeq)&&prev.syncBase,role);
   for(const [label,change] of changes(role)){
    await change();
    const delta=await read(a,role,prev),full=await read(a,role);
    if(label==='no change'){assert.deepEqual(delta,{unchanged:true});continue;}
    assert.equal(delta.delta,true,role+' · '+label);
    const merged=merge({state:defaults(prev.state),versions:prev.versions},delta);
    assert.deepStrictEqual(merged.state,defaults(full.state),role+' · '+label+' · state');
    assert.deepStrictEqual(merged.versions,full.versions,role+' · '+label+' · versions');
    prev={...full,state:merged.state,versions:merged.versions,syncToken:delta.syncToken,syncSeq:delta.syncSeq,syncBase:delta.syncBase};
   }
  }
 }finally{await a.close();}
});
test('people, settings, locks, accounts, unknown keys, a pruned log or another base fall back to a full bootstrap',async()=>{
 const {a,put}=await seeded();
 try{
  const cases=[
   ()=>put('people',a.state.people),
   ()=>put('settings',{morning:'06:00',afternoon:'14:00',night:'22:00'}),
   ()=>a.DB.prepare("INSERT INTO pb_shift_locks VALUES('session/2026-11-10_0',1,'Tester')").run(),
   ()=>a.DB.prepare("UPDATE user_accounts SET name=name||' ' WHERE person_id='person-3'").run(),
   ()=>put('onbekende_sleutel',{x:1})
  ];
  for(const change of cases){
   const prev=await read(a,'supervisor');await change();
   const next=await read(a,'supervisor',prev);
   assert.equal(next.delta,undefined);assert.ok(next.state&&next.syncSeq>=prev.syncSeq);
  }
  const prev=await read(a,'supervisor');await put('session/2026-11-20_0',{date:'2026-11-20',shift:0,rows:[]});
  assert.equal((await read(a,'supervisor',{...prev,syncBase:'0'.repeat(64)})).delta,undefined,'other identity base');
  const other=await read(a,'operator');
  assert.equal((await read(a,'supervisor',{...prev,syncBase:other.syncBase})).delta,undefined,'base of another session');
  await a.DB.prepare('UPDATE pb_sync_floor SET seq=? WHERE id=1').bind(prev.syncSeq+1).run();
  assert.equal((await read(a,'supervisor',prev)).delta,undefined,'pruned log');
 }finally{await a.close();}
});
test('a delta never contains data the role may not see',async()=>{
 const {a,put,session}=await seeded();
 try{
  const prev=await read(a,'operator');
  await put('session/2026-11-21_0',session('2026-11-21',0,{note:'Geheime notitie'}));
  const delta=await read(a,'operator',prev);
  assert.equal(delta.delta,true);
  const text=JSON.stringify(delta);
  assert.doesNotMatch(text,/Geheime notitie/,'shift notes are not shared with operators');
  assert.equal(delta.versions['session/2026-11-21_0'],null,'no edit versions for a read-only role');
  const own=delta.patches.find(p=>p.path[0]==='personalOverview').value.rows;
  assert.deepEqual(own.map(r=>r.name),['Test Operator'],'personal overview holds only the own row');
 }finally{await a.close();}
});
