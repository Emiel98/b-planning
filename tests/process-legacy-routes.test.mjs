import test from 'node:test';
import assert from 'node:assert/strict';
import {ploegBTemplate,normalizeConfig,readProcess,processRequest} from '../process-plan.js';

function fakeDB(config,days={}){
 const row={value:JSON.stringify({config,days}),version:7};
 return {prepare(sql){
  return {bind(){return this;},async first(){
   if(sql.includes("key='tasks'"))return {value:'[]'};
   if(sql.includes("key='settings'"))return {value:'{}'};
   if(sql.includes('SELECT value,version'))return row;
   throw new Error('Unexpected SQL: '+sql);
  }};
 }};
}
test('legacy saved linear routes load through GET without a database write',async()=>{
 const config=ploegBTemplate();
 config.correctionLimit=15;
 const days={'2026-01-01':{needs:{Example:2},warnings:[]}};
 const db=fakeDB(config,days);
 const data=await readProcess(db);
 assert.equal(data.version,'7');
 assert.equal(data.config.correctionLimit,15);
 assert.deepEqual(data.days,days);
 for(const [i,r] of data.config.routes.entries()){
  assert.deepEqual(r.steps.map(s=>s.after),config.routes[i].steps.map((s,j)=>j?[config.routes[i].steps[j-1].stepId]:[]));
  assert.deepEqual(r.steps.map(s=>s.optional),config.routes[i].steps.map(s=>s.optional));
 }
 const result=await processRequest({method:'GET'},{DB:db,PB_TEST_MODE:true},()=>true,new URL('https://example.test/api/process'),{respond:(body,status=200)=>({body,status})});
 assert.equal(result.status,200);
 for(const route of result.body.config.routes)assert.equal(result.body.graphs[route.id].edges.length,route.steps.length-1);
});
test('existing explicit graph routes are unchanged when read',async()=>{
 const config=normalizeConfig(ploegBTemplate());
 const data=await readProcess(fakeDB(config));
 assert.deepEqual(data.config.routes,config.routes);
});
