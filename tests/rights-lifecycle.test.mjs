import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';

const fixture=fn=>async()=>{
 const a=await app();
 try{
  const owner=a.cookies.owner,uid=(await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-2'").first()).id;
  const set=(permission,mode,expires='',cookie=owner)=>a.request('/roles/exception',{method:'POST',cookie,form:{user_id:uid,permission,mode,expires}});
  const load=async(role='operator')=>{const r=await a.request('/api/bootstrap',{cookie:a.cookies[role]});assert.equal(r.status,200);return r.json()};
  await a.DB.prepare("INSERT INTO planner_data VALUES('session/2026-12-01_0',?,2)").bind(JSON.stringify({date:'2026-12-01',shift:0,note:'internal note',rows:[{name:'Test Operator',attendance:8},{name:'Andere Operator',attendance:0,absenceType:'ziek',absenceHours:8}]})).run();
  await a.DB.prepare("UPDATE planner_data SET value=? WHERE key='vacations'").bind(JSON.stringify([{personId:'person-2',start:'2026-12-03',end:'2026-12-03',hours:8}])).run();
  await fn({a,uid,set,load});
 }finally{await a.close()}
};
test('An unrelated personal grant cannot unmask colleagues or internal notes',fixture(async({load,set})=>{
 const row=b=>b.state.sessions['2026-12-01_0'];
 assert.equal(row(await load()).rows[1].absenceType,'overig');
 assert.equal((await set('instellingen.bekijken','allow')).status,200);
 const b=await load();
 assert.ok(b.user.permissions.includes('instellingen.bekijken'));
 assert.equal(row(b).note,'');
 assert.equal(row(b).rows[1].absenceType,'overig');
 assert.deepEqual(b.state.people,[]);
 assert.equal(row(await load('supervisor')).note,'internal note');
 assert.equal(row(await load('second')).rows[1].absenceType,'ziek');
}));
test('Denying shift and vacation access affects existing sessions and keeps own hours separate',fixture(async({load,set})=>{
 for(const k of ['dienst.bekijken','vakantie.eigen_bekijken'])await set(k,'deny');
 for(const grant of [false,true]){
  if(grant)await set('instellingen.bekijken','allow');
  const b=await load();
  assert.deepEqual(b.state.vacations,[]);
  assert.ok(!JSON.stringify(b.state.sessions).includes('Andere Operator'));
  assert.ok(!b.state.personalOverview);
 }
 await set('uren.eigen_bekijken','deny');
 assert.deepEqual((await load()).state.sessions,{});
}));
test('The owner can grant, expire and remove a right without relogin, with exactly one expiry event',fixture(async({a,uid,load,set})=>{
 const key='planning.prognose',path='/api/personnel-forecast',fetch=async role=>(await a.request(path,{cookie:a.cookies[role]})).status;
 const future=new Date(Date.now()+86400000).toISOString().slice(0,10);
 for(const role of ['supervisor','second','operator'])assert.equal((await set(key,'allow',future,a.cookies[role])).status,403);
 assert.equal(await fetch('operator'),403);
 await set(key,'allow',future);
 assert.equal(await fetch('operator'),403);
 for(const grant of ['operators.bekijken','vakantie.alle_bekijken'])await set(grant,'allow',future);
 assert.equal(await fetch('operator'),200);
 assert.equal(await fetch('other'),403);
 await a.DB.prepare('UPDATE pb_right_exceptions SET expires=? WHERE user_id=? AND permission=?').bind(Date.now()-1,uid,key).run();
 assert.deepEqual(await Promise.all([fetch('operator'),fetch('operator')]),[403,403]);
 await set(key,'remove');
 const history=(await a.DB.prepare("SELECT action FROM pb_right_history WHERE target_id=? AND permission=? ORDER BY id").bind(uid,key).all()).results;
 assert.deepEqual(history.map(x=>x.action),['Uitzondering gewijzigd','Tijdelijke bevoegdheid verlopen','Uitzondering verwijderd']);
 assert.ok(!(await load()).user.permissions.includes(key));
}));
test('Invalid calendar dates never grant an exception',fixture(async({load,set})=>{
 const year=new Date().getUTCFullYear()+1;
 await set('planning.prognose','allow',year+'-02-31');
 assert.ok(!(await load()).user.permissions.includes('planning.prognose'));
}));
test('Refresh responses from rename and vacation changes obey the same personal rights',fixture(async({a,set,load})=>{
 for(const k of ['werkzaamheden.hernoemen','vakantie.toevoegen'])await set(k,'allow');
 const cookie=a.cookies.operator;
 const before=await load();
 const post=async(path,json)=>{
  const response=await a.request(path,{cookie,method:'POST',json});
  assert.equal(response.status,200,await response.clone().text());
  const {state}=await response.json(),current=(await load()).state;
  assert.deepEqual(state.sessions,current.sessions);
  assert.deepEqual(state.vacations,current.vacations);
  assert.ok(!JSON.stringify(state).includes('internal note'));
  assert.ok(!JSON.stringify(state).includes('ziek'));
 };
 await post('/api/tasks/rename',{old:'Mengtanks',name:'Proces A',version:before.versions.tasks});
 await post('/api/vacations',{versions:(await load()).versions,personId:'person-1',start:'2026-12-10',end:'2026-12-10',hours:8});
}));
test('All role matrix cells can be switched on and off, existing sessions see the effective rights immediately',fixture(async({a,load})=>{
 const all=(await load('owner')).user.permissions;
 assert.ok(all.length>=92);
 const roles=['supervisor','second','operator'];
 const save=async selected=>{
  const form=new URLSearchParams();
  for(const key of selected)form.append('right',key);
  const r=await a.request('/roles/save',{cookie:a.cookies.owner,method:'POST',form});
  assert.equal(r.status,200);
 };
 const rows=roles.flatMap(role=>all.map(k=>role+':'+k));
 for(const enabled of [true,false]){
  await save(enabled?rows:[]);
  for(const role of roles){
   const b=await load(role);
   assert.deepEqual(b.user.permissions.sort(),enabled?[...all].sort():[],role);
   assert.equal((await a.request('/api/mobile-navigation',{cookie:a.cookies[role]})).status,enabled?200:403);
   assert.equal((await a.request('/api/personnel-forecast',{cookie:a.cookies[role]})).status,enabled?200:403);
   assert.equal((await a.request('/api/business-restore',{cookie:a.cookies[role],method:'POST',json:{action:'preview'}})).status,403);
   if(!enabled){
    assert.deepEqual(b.state.people,[]);
    assert.deepEqual(b.state.sessions,{});
    assert.deepEqual(b.state.vacations,[]);
    assert.deepEqual(b.state.externalOvertime,[]);
   }
  }
  assert.deepEqual((await load('owner')).user.permissions,all);
 }
 const history=await a.DB.prepare("SELECT COUNT(DISTINCT target_id||':'||permission) n FROM pb_right_history WHERE scope='rol'").first();
 assert.equal(history.n,rows.length);
}));

test('Prognose scheidt lezen, genereren en versiegebonden afdrukken per rol',fixture(async({a,load})=>{
 const all=(await load('owner')).user.permissions;
 const roles=['supervisor','second','operator'];
 const route='/api/personnel-forecast';
 const input={period:'range',start:'2026-12-14',horizon:7};
 const post=(cookie,json,path=route)=>a.request(path,{cookie,method:'POST',json});
 const seed=await post(a.cookies.owner,input);
 assert.equal(seed.status,200);
 const {generatedAt}=await seed.json();
 assert.ok(Number.isSafeInteger(generatedAt));
 for(const mode of ['lezen','afdrukken','genereren','geen']){
  const form=new URLSearchParams();
  for(const role of roles)for(const right of all){
   if(right==='planning.prognose'&&mode==='geen')continue;
   if(right==='planning.prognose_genereren'&&mode!=='genereren'&&mode!=='geen')continue;
   if(right==='planning.prognose_afdrukken'&&mode!=='afdrukken'&&mode!=='geen')continue;
   form.append('right',role+':'+right);
  }
  assert.equal((await a.request('/roles/save',{cookie:a.cookies.owner,method:'POST',form})).status,200);
  for(const role of roles){
   const cookie=a.cookies[role],label=mode+' '+role;
   const read=await a.request(route,{cookie});
   assert.equal(read.status,mode==='geen'?403:200,label);
   const print=await post(cookie,{generatedAt},route+'/print');
   assert.equal(print.status,mode==='afdrukken'?200:403,label+' print');
   if(mode==='afdrukken')assert.equal((await post(cookie,{generatedAt:generatedAt-1},route+'/print')).status,409);
   const save=await post(cookie,input);
   assert.equal(save.status,mode==='genereren'?200:403,label+' opslaan');
   if(mode==='lezen'||mode==='afdrukken')assert.equal((await read.json()).snapshot.generatedAt,generatedAt);
  }
 }
}));
