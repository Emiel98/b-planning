import test from 'node:test';
import assert from 'node:assert/strict';
import staging from '../staging-worker.js';
import {app} from './helpers/app.mjs';
const base='https://ploeg-b-planning-test.planningb.workers.dev';
const fixture=fn=>async()=>{
 const a=await app();
 try{
  const env={...a.env,STAGING_MODE:'isolated',TEST_DATABASE_ID:'e7c1ea96-dd27-496d-998b-49c35bb603b4'};
  const centre=(role='supervisor',form,path='/test-centre')=>staging.fetch(new Request(base+path,{
   method:form?'POST':'GET',body:form?new URLSearchParams(form):undefined,headers:{Origin:base,Cookie:a.cookies[role]}}),env,{waitUntil(){}});
  await fn(a,centre);
 }finally{await a.close();}
};
test('staging never delegates Android links to the production app',fixture(async(a,centre)=>{
 const response=await centre('other',null,'/.well-known/assetlinks.json');
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),[]);
 assert.equal(response.headers.get('X-PloegB-Environment'),'isolated-test');
}));
test('test centre restricts controls, reports and actions in the current supervisor session',fixture(async(a,centre)=>{
 const html=await(await centre()).text();
 assert.match(html,/Schermformaten/);
 assert.doesNotMatch(html,/Simulatieboek|Dagcontrole|Basisgegevens aanvullen|Scenario laden|Berichten simuleren/);
 for(const action of ['fixtures','daily','mail','push','scenario','automation'])
  assert.equal((await centre('supervisor',{action,confirm:'fictief'})).status,403,action);
 assert.equal((await centre('supervisor',null,'/test-centre?attachment='+crypto.randomUUID())).status,403);
 for(const role of ['second','operator'])assert.equal((await centre(role)).status,403);
 const uid=await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-0'").first('id');
 const set=(action,flag,expires=null)=>a.DB.prepare('INSERT OR REPLACE INTO pb_right_exceptions VALUES(?,?,?,?)').bind(uid,'testcentrum.'+action,flag,expires).run();
 await set('simuleren',1);
 assert.equal((await centre('supervisor',{action:'push',title:'Fictieve melding'})).status,303);
 assert.doesNotMatch(await(await centre()).text(),/Simulatieboek/);
 await set('logboek',1);
 assert.match(await(await centre()).text(),/Fictieve melding/);
 await set('simuleren',1,Date.now()-500);
 assert.equal((await centre('supervisor',{action:'push'})).status,403);
 await set('bekijken',0);
 assert.equal((await centre()).status,403);
 assert.equal((await centre('owner')).status,200);
}));
test('staging controls are grouped in the matrix and pass its independent audit',fixture(async(a,centre)=>{
 const page=await(await centre('owner',null,'/roles')).text();
 assert.match(page,/Testcentrum voor supervisors/);
 for(const key of ['bekijken','simuleren','scenario','logboek'])assert.ok(page.includes('testcentrum.'+key));
 const checks=await(await centre('owner',null,'/roles/check')).text();
 assert.match(checks,/Alle bevoegdheden logisch gecategoriseerd · GESLAAGD/);
 assert.doesNotMatch(checks,/AFGEKEURD/);
}));
