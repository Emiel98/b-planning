// Compatibiliteit van Procesbeheer met opgeslagen gegevens van oudere versies (staging-referentie e1c335d0).
// Fixtures:
// - process-p3-staging.json: de werkelijk opgeslagen staging-gegevens in formaat P3 (productnaam fictief gemaakt);
// - process-p3-complete.json: gemaakt met de P3-code zelf (commit 9b0bbea), inclusief een toegepaste dag.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {app} from './helpers/app.mjs';
import {upgradeConfig,normalizeConfig,normalizeItem,calculateProcess,ploegBTemplate,readProcess,processDemand,routeGraph,PROCESS_KEY} from '../process-plan.js';

const fixture=name=>JSON.parse(fs.readFileSync(new URL('./fixtures/'+name,import.meta.url),'utf8'));
const staging=fixture('process-p3-staging.json'),complete=fixture('process-p3-complete.json');
const day='2026-11-10',url='/api/process?date='+day;
const store=async(a,value,version=7)=>{await a.DB.prepare('INSERT OR REPLACE INTO planner_data(key,value,version) VALUES(?,?,?)').bind(PROCESS_KEY,JSON.stringify(value),version).run();};
const stored=async a=>{const r=await a.DB.prepare('SELECT value,version FROM planner_data WHERE key=?').bind(PROCESS_KEY).first();return {value:JSON.parse(r.value),version:r.version};};
const withApp=fn=>async()=>{const a=await app();try{a.env.PB_TEST_MODE=true;await a.DB.prepare("UPDATE planner_data SET value=? WHERE key='tasks'").bind(JSON.stringify(complete.tasks)).run();await fn(a);}finally{await a.close();}};
const get=async(a,role='owner')=>{const r=await a.request(url,{cookie:a.cookies[role]});const text=await r.text();assert.equal(r.status,200,role+': '+text.slice(0,300));return JSON.parse(text);};

test('fixtures really are the old P3 format (no after, laborBasis or crew)',()=>{
 for(const f of [staging,complete]){
  assert.ok(f.value.config.routes.length>0);
  assert.ok(f.value.config.routes.every(r=>r.steps.every(s=>!('after' in s)&&!('shares' in s))));
  assert.ok(f.value.config.steps.every(s=>!('laborBasis' in s)&&!('crew' in s)));
 }
 const d=complete.value.days[day];assert.ok(d&&!('schedule' in d)&&!('rawMaterials' in d)&&!('disclaimer' in d),'old saved day');
});

test('GET on the stored staging data no longer fails and writes nothing',withApp(async a=>{
 await store(a,staging.value);const before=await stored(a);
 for(const role of ['owner','supervisor','second']){
  const info=await get(a,role);
  assert.deepEqual(info.config.routes.map(r=>r.id),['r-mengtanks','r-direct']);
  for(const r of info.config.routes){
   assert.deepEqual(r.steps.map(s=>s.after),r.steps.map((s,i)=>i?[r.steps[i-1].stepId]:[]),'linear chain in stored order');
   assert.equal(info.graphs[r.id].edges.length,r.steps.length-1);
  }
  assert.ok(info.config.steps.every(s=>s.laborBasis==='machine'&&s.crew===null));
  assert.deepEqual(info.config.installations,staging.value.config.installations,'installations unchanged');
  assert.deepEqual(info.config.units,staging.value.config.units);assert.deepEqual(info.config.conversions,staging.value.config.conversions);
  assert.deepEqual(info.config.products,staging.value.config.products);
  assert.ok(Array.isArray(info.issues)&&Array.isArray(info.conflicts)&&Array.isArray(info.wizard));
 }
 assert.deepEqual(await stored(a),before,'reading never writes');
}));

test('every stored value is kept: settings, unknown fields and steps',()=>{
 const value=structuredClone(staging.value.config);value.correctionLimit=15;value.futureSetting={keep:true};value.steps[0].extra='blijft';
 const up=upgradeConfig(value);
 assert.equal(up.correctionLimit,15);assert.deepEqual(up.futureSetting,{keep:true});assert.equal(up.steps[0].extra,'blijft');
 for(const [i,s] of value.steps.entries())for(const [k,v] of Object.entries(s))assert.deepEqual(up.steps[i][k],v,s.id+'.'+k);
 for(const [i,r] of value.routes.entries())for(const [j,s] of r.steps.entries())for(const k of ['stepId','optional','timing'])assert.equal(up.routes[i].steps[j][k],s[k]);
 assert.deepEqual(value,staging.value.config.correctionLimit===undefined?{...value}:value,'input not mutated');
 assert.equal(staging.value.config.routes[0].steps[0].after,undefined,'fixture not mutated');
});

test('upgraded legacy data is valid in the current format and unchanged by the current editor',()=>{
 for(const f of [staging,complete]){
  const up=upgradeConfig(f.value.config),norm=normalizeConfig(up);
  assert.deepEqual(norm.routes,up.routes,'routes survive normalizeConfig');
  for(const r of up.routes){const again=normalizeItem('route',r,{...norm,routes:norm.routes.filter(x=>x.id!==r.id)});assert.deepEqual(again,r,'route editor round trip '+r.id);}
  assert.deepEqual(normalizeConfig(f.value.config).routes,up.routes,'same result as the write-side conversion');
 }
});

test('legacy routes calculate exactly as the P3 version did',()=>{
 const old=complete.value.days[day],config=upgradeConfig(complete.value.config);
 const now=calculateProcess(config,complete.lines,8,day,complete.tasks);
 assert.equal(now.canApply,true,JSON.stringify(now.issues));
 assert.deepEqual(now.needs,old.needs,'personnel hours per task');
 assert.deepEqual(now.orders.map(o=>o.leadTime),old.orders.map(o=>o.leadTime),'lead time incl. "parallel" timing');
 assert.deepEqual(now.capacity,old.capacity);assert.equal(now.bottleneck,old.bottleneck);
 for(const [i,o] of now.orders.entries())assert.deepEqual(o.steps.map(s=>[s.stepId,s.produce,s.input,s.laborHours,s.batches??null]),old.orders[i].steps.map(s=>[s.stepId,s.produce,s.input,s.laborHours,s.batches??null]));
});

test('a saved day in the old format is shown and still feeds the personnel planning',withApp(async a=>{
 await store(a,complete.value);
 const info=await get(a);
 assert.deepEqual(info.day,complete.value.days[day],'saved day returned unchanged');assert.deepEqual(info.days,[day]);
 const demand=await processDemand(a.DB);assert.deepEqual(demand[day].needs,complete.value.days[day].needs);
 const forecast=await a.request('/api/personnel-forecast?from=2026-11-09&to=2026-11-15',{cookie:a.cookies.owner});assert.notEqual(forecast.status,500);
 const dash=await a.request('/api/supervisor-dashboard',{cookie:a.cookies.supervisor});assert.equal(dash.status,200,await dash.clone().text());
 const admin=await a.request('/api/admin-dashboard',{cookie:a.cookies.owner});assert.equal(admin.status,200);
 assert.equal(typeof (await admin.json()).processIssueCount,'number','process issues counted from legacy data');
}));

test('first change after an upgrade stores the current format without losing anything',withApp(async a=>{
 await store(a,complete.value);const info=await get(a);
 const r=await a.request(url,{cookie:a.cookies.owner,method:'POST',json:{action:'outage',id:'i-mengtank-a',out:true,reason:'Fictieve storing',until:'2026-11-12',version:info.version}});
 assert.equal(r.status,200,await r.clone().text());
 const {value,version}=await stored(a);
 assert.equal(version,8);assert.deepEqual(value.days,complete.value.days,'saved days kept');
 assert.deepEqual(value.config.routes,upgradeConfig(complete.value.config).routes,'routes stored with explicit after');
 assert.equal(value.config.installations.length,complete.value.config.installations.length);
 assert.equal(value.config.installations.find(i=>i.id==='i-mengtank-a').outage.reason,'Fictieve storing');
 const again=await get(a);assert.equal(again.version,'8');
 const preview=await a.request(url,{cookie:a.cookies.supervisor,method:'POST',json:{action:'preview',lines:complete.lines,version:again.version}});
 assert.equal(preview.status,200,await preview.clone().text());
}));

test('mixed and current graph routes are read as before',()=>{
 const base=normalizeConfig(ploegBTemplate());
 assert.deepEqual(upgradeConfig(base),base,'current format unchanged');
 const mixed=structuredClone(base);mixed.routes[0].steps=[{stepId:'s-autoclaven',optional:false,timing:'na'},{stepId:'s-centrifuges',optional:false,timing:'parallel',after:['s-autoclaven']}];
 const up=upgradeConfig(mixed).routes[0].steps;
 assert.deepEqual(up.map(s=>s.after),[[],['s-autoclaven']],'step without after in a graph route is a begin step');
 assert.deepEqual(up.map(s=>s.timing),['na','parallel']);
 assert.deepEqual(normalizeConfig(mixed).routes[0].steps,up,'same as the write side');
 assert.equal(routeGraph(base,{...mixed.routes[0],steps:up}).edges.length,1);
});

test('incomplete or damaged stored data never breaks the screen',withApp(async a=>{
 const cases=[{},{config:null,days:null},{config:{routes:[{id:'r',name:'Leeg'}],steps:'x'}},{config:{routes:[{id:'r',name:'R',steps:[null,{stepId:'s'}]}],products:[{id:'p',name:'P'}]},days:{[day]:null}},staging.value.config];
 for(const value of cases){
  await store(a,value);const info=await get(a);
  assert.ok(Array.isArray(info.config.routes)&&Array.isArray(info.config.steps)&&Array.isArray(info.config.products));
  assert.ok(info.config.products.every(p=>Array.isArray(p.routes)));
  assert.doesNotReject(processDemand(a.DB));
 }
 const top=await readProcess(a.DB);assert.equal(top.config.routes.length,2,'a value without the config wrapper is read as config');
}));

test('unreadable task list or shift settings elsewhere do not break Procesbeheer',withApp(async a=>{
 await store(a,complete.value);
 await a.DB.prepare("UPDATE planner_data SET value='invalid-json' WHERE key='tasks'").run();
 await a.DB.prepare("UPDATE planner_data SET value='{}' WHERE key='settings'").run();
 const info=await get(a);assert.deepEqual(info.tasks,[]);
 const preview=await a.request(url,{cookie:a.cookies.owner,method:'POST',json:{action:'preview',lines:complete.lines,version:info.version}});
 assert.equal(preview.status,200,await preview.clone().text());
 assert.deepEqual((await preview.json()).result.needs,complete.value.days[day].needs,'standard shift times (8 h) used');
 assert.equal((await a.DB.prepare("SELECT value FROM planner_data WHERE key='tasks'").first()).value,'invalid-json','other data never rewritten');
}));
