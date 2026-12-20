import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
import {runSystemChecks,systemStatus,recordSystemError,renderSystemStatus,inspectIntegrity,currentSystemIssues,checkStaleAfter} from '../system-status.js';
test('System status requires owner and same-origin POST; health exposes no identity',async()=>{
 const a=await app();try{
 assert.equal((await a.request('/api/system-status')).status,401);
 for(const role of ['operator','second','supervisor'])assert.equal((await a.request('/api/system-status',{cookie:a.cookies[role]})).status,403);
 assert.equal((await a.request('/system-status/check',{cookie:a.cookies.owner,method:'POST',headers:{Origin:'https://evil.invalid'}})).status,403);
 const health=await(await a.request('/api/health')).json();assert.equal(health.ok,true);assert.equal(health.environment,'production');assert.ok(!JSON.stringify(health).includes(a.env.SESSION_SECRET));
 a.env.PB_TEST_MODE=true;
 const r=await a.request('/system-status/check',{cookie:a.cookies.owner,method:'POST'});assert.equal(r.status,303);
 const data=await(await a.request('/api/system-status',{cookie:a.cookies.owner})).json();assert.equal(data.checks.length,9);assert.equal(data.checks.find(c=>c.component==='integrity').status,'ok');assert.equal(data.checks.find(c=>c.component==='push').status,'simulation');
 const page=await(await a.request('/system-status',{cookie:a.cookies.owner})).text();assert.match(page,/Centraal technisch foutenlogboek/);
 }finally{await a.close();}
});
test('Integrity flags corrupt JSON and invalid overtime without modifying business data',async()=>{
 const a=await app();try{await a.DB.prepare("UPDATE planner_data SET value='invalid-json' WHERE key='tasks'").run();const r=await inspectIntegrity(a.DB);assert.equal(r.status,'error');assert.match(r.detail,/ongeldige JSON: 1/);assert.equal((await a.DB.prepare("SELECT value FROM planner_data WHERE key='tasks'").first()).value,'invalid-json');}finally{await a.close();}
});
test('Monitoring isolates failing dependencies, deduplicates concurrent checks and does not invent delivery',async()=>{
 const a=await app();try{let calls=0;const fetcher=async url=>{calls++;return Response.json({ok:true,environment:url.includes('-test.')?'staging':'production'});};
 await Promise.all([runSystemChecks(a.env,{fetcher}),runSystemChecks(a.env,{fetcher})]);assert.equal(calls,2);
 const data=await systemStatus(a.env);assert.equal(data.checks.find(c=>c.component==='r2').status,'error');assert.equal(data.checks.find(c=>c.component==='deployments').status,'unknown');assert.equal(data.availability.length,2);
 await recordSystemError(a.env,'password=secret','person@example.com','malicious-secret-reference');const after=await systemStatus(a.env);assert.equal(after.errors[0].source,'request');assert.equal(after.errors[0].code,'UNEXPECTED');assert.ok(!JSON.stringify(after).includes('person@example'));
 const rendered=renderSystemStatus({...after,generatedAt:Date.now()+3600000});assert.match(rendered,/Verouderde meting/);
 }finally{await a.close();}
});
test('Dashboard escapes stored diagnostics',()=>{const html=renderSystemStatus({generatedAt:Date.now(),environment:'staging',checks:[{component:'r2',status:'error',detail:'<script>alert(1)</script>',checked_at:Date.now()}],errors:[],availability:[]});assert.ok(!html.includes('<script>'));assert.match(html,/&lt;script&gt;/);});

test('Historische monitorgebeurtenissen tellen niet als actuele fouten; mislukte actuele controles blijven rood',()=>{const now=Date.now();assert.deepEqual(currentSystemIssues([],now),{failed:null,uncertain:9});assert.deepEqual(currentSystemIssues([{component:'production',status:'ok',checked_at:now},{component:'staging',status:'error',checked_at:now},{component:'r2',status:'error',checked_at:now-checkStaleAfter('r2')-1},{component:'database',status:'error',checked_at:now-900001}],now),{failed:1,uncertain:7});assert.equal(checkStaleAfter('database'),900000);assert.ok(checkStaleAfter('integrity')>6*3600000);});
test('Historische gebeurtenissen blijven bewaard; alleen eigenaar kan een melding beoordelen',async()=>{const a=await app();try{const id=await recordSystemError(a.env,'monitor','CHECK_FAILED');const other=await recordSystemError(a.env,'request','UNEXPECTED');const data=await systemStatus(a.env);assert.equal(data.issueSummary.historicalEvents,2);assert.equal(data.issueSummary.recentUnreviewed,1);const post=(cookie,origin)=>a.request('/system-status/review',{method:'POST',cookie,headers:origin?{Origin:origin}:{},form:{id:other}});assert.equal((await post(a.cookies.supervisor)).status,403);assert.equal((await post(a.cookies.owner,'https://evil.invalid')).status,403);const response=await post(a.cookies.owner);assert.equal(response.status,303);const after=await systemStatus(a.env);assert.equal(after.issueSummary.historicalEvents,2);assert.equal(after.issueSummary.recentUnreviewed,0);assert.ok(after.errors.find(e=>e.id===other).resolved_at);assert.equal(after.errors.find(e=>e.id===id).resolved_at,null);assert.match(renderSystemStatus(after,{canReview:true}),/Markeren als beoordeeld/);assert.match(renderSystemStatus(after),/Beoordeeld/);}finally{await a.close();}});

test('Technisch overzicht: actueel/verouderd/mislukt/niet gemeten apart geteld, back-ups en synchronisatie uit dezelfde bron (P7.11 M)',async()=>{
 const a=await app();try{
  await a.request('/api/bootstrap',{cookie:a.cookies.owner});
  const now=Date.now();
  await a.DB.prepare('CREATE TABLE IF NOT EXISTS pb_backups(id TEXT PRIMARY KEY,ts INTEGER,origin TEXT)').run();
  await a.DB.prepare("INSERT INTO pb_backups(id,ts,origin) VALUES('b1',?,'Automatisch'),('b2',?,'Handmatig'),('b3',?,'Vóór migratie')").bind(now-7200000,now-86400000*3,now-86400000*4).run();
  const s=await systemStatus(a.env);
  assert.equal(s.operations.lastAutoBackup,now-7200000);
  assert.equal(s.operations.lastManualBackup,now-86400000*3);
  assert.equal((await systemStatus(a.env,{summaryOnly:true})).operations,null,'dashboardsamenvatting doet geen extra aanvragen');
  const checks=[{component:'database',status:'ok',detail:'ok',checked_at:now-1000},{component:'integrity',status:'ok',detail:'ok',checked_at:now-86400000},{component:'staging',status:'error',detail:'fout',checked_at:now-1000}];
  const html=renderSystemStatus({...s,checks,generatedAt:now});
  assert.match(html,/<strong>1<\/strong><span>Actueel en geslaagd/);
  assert.match(html,/<strong>1<\/strong><span>Verouderd/);
  assert.match(html,/<strong>1<\/strong><span>Mislukt/);
  assert.match(html,/Laatste automatische back-up<\/dt><dd>[^<]*\(2 uur geleden\)/);
 }finally{await a.close();}
});
test('Foutlogboek noemt fouttype en codeplaats, nooit de fouttekst',async()=>{
 const {errorLocation}=await import('../system-status.js');
 const e=new TypeError('Gegevens van Jan Jansen, pincode 123456, sessie abc');
 const loc=errorLocation(e);assert.equal(loc.kind,'TypeError');assert.ok(loc.at.length>0);
 const text=JSON.stringify(loc);for(const bad of ['Jan','123456','sessie','pincode'])assert.ok(!text.includes(bad),bad);
 assert.deepEqual(errorLocation(null),{});assert.equal(errorLocation({name:'x y',stack:'at f (https://geheim.example/a?token=1:1:1)'}).at[0].includes('token'),false);
 const lines=[];const orig=console.error;console.error=(...a)=>lines.push(a.join(' '));
 try{const a=await app();try{await recordSystemError(a.env,'request','UNEXPECTED','abcdef12',e);}finally{await a.close();}}finally{console.error=orig;}
 const line=lines.find(l=>l.includes('technical_error'));assert.ok(line.includes('"kind":"TypeError"'));assert.ok(!line.includes('Jan')&&!line.includes('123456'));
});
