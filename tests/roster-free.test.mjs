import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
import {pbReportCore,pbRosterRuleMatches,pbRosterFreeRebuild,pbRosterFreeExtend,scheduledServer} from '../worker.js';

// Roostervrij per dienst: eigen recht, eigen route, geen afwezigheid, beschermd tegen wijzigen via de algemene opslag.
test('Supervisor meldt roostervrij; operator en algemene opslag kunnen dat niet',async()=>{
 const a=await app();try{
  const {owner,supervisor,operator}=a.cookies;
  const post=(cookie,body)=>a.request('/api/roster-free',{method:'POST',cookie,json:body});
  const boot=async c=>(await a.request('/api/bootstrap',{cookie:c})).json();
  let date=null;
  for(let d=1;d<30&&!date;d++){const x=new Date(Date.now()+d*86400000).toISOString().slice(0,10);const r=await post(supervisor,{personId:'person-2',date:x,free:true});const body=await r.json();if(r.status===200){date=x;assert.deepEqual(body.rosterFree,[x]);}else assert.equal(r.status,400,JSON.stringify(body));}
  assert.ok(date,'een geplande dienst gevonden');
  const before=await boot(owner);
  assert.deepEqual(before.state.people.find(p=>p.id==='person-2').rosterFree,[date]);
  assert.equal((await post(operator,{personId:'person-2',date,free:false})).status,403,'operator heeft het recht niet');
  assert.equal((await post(owner,{personId:'person-2',date:'2026-13-01',free:true})).status,400);
  assert.equal((await post(owner,{personId:'onbekend',date,free:true})).status,400);
  assert.equal((await post(owner,{personId:'person-2',date,free:true,version:'0'})).status,409,'verouderde versie overschrijft niets');
  const people=before.state.people.map(p=>p.id==='person-2'?{...p,rosterFree:[]}:p);
  const put=await a.request('/api/people',{method:'PUT',cookie:owner,json:people,headers:{'If-Match':before.versions.people}});
  assert.equal(put.status,200,await put.clone().text());await put.text();
  assert.deepEqual((await boot(owner)).state.people.find(p=>p.id==='person-2').rosterFree,[date],'algemene opslag laat roostervrij ongemoeid');
  const k=Object.keys(before.state.shiftLocks||{});assert.equal(k.length,0);
  const shiftKey=date+'_'+(await (async()=>{for(const s of [0,1,2]){const r=await a.request('/api/shift-draft/'+date+'_'+s,{cookie:owner});await r.text();if(r.status===200)return s;}})());
  await a.DB.prepare('INSERT INTO pb_shift_locks(key,closed_at,actor) VALUES(?,?,?)').bind('session/'+shiftKey,Date.now(),'test').run();
  assert.equal((await post(owner,{personId:'person-2',date,free:false})).status,423,'afgesloten dienst');
  await a.DB.prepare('DELETE FROM pb_shift_locks WHERE key=?').bind('session/'+shiftKey).run();
  const removed=await post(supervisor,{personId:'person-2',date,free:false});assert.equal(removed.status,200);
  assert.equal((await boot(owner)).state.people.find(p=>p.id==='person-2').rosterFree,undefined);
  const log=await a.DB.prepare("SELECT verb FROM pb_change_log WHERE verb LIKE '%ingeroosterd%' OR verb LIKE 'Roostervrij%'").all();
  assert.equal(log.results.length,2);
 }finally{await a.close();}
});

test('Dienstcontrole verwacht een roostervrije medewerker niet, maar controleert wie toch komt',()=>{
 const state={settings:{morning:'06:00',afternoon:'14:00',night:'22:00'},people:[{id:'a',name:'A',active:true,rosterFree:['2026-12-01']},{id:'b',name:'B',active:true}]};
 const rows=[{name:'B',attendance:8,absenceType:'geen',task:'X',hours:8}];
 const check=pbReportCore.pbControlCheck(state,'2026-12-01',0,rows,new Date('2026-12-01T20:00:00Z'));
 assert.equal(check.expectedCount,1);assert.ok(!check.issues.some(i=>i.startsWith('A:')));
 const came=pbReportCore.pbControlCheck(state,'2026-12-01',0,[...rows,{name:'A',attendance:'',absenceType:'geen',task:'',hours:''}],new Date('2026-12-01T20:00:00Z'));
 assert.equal(came.expectedCount,2);assert.ok(came.issues.some(i=>i.startsWith('A:')));
});

test('Vaste regel: elke laatste nachtdienst, één keer terugzetten en historie bewaren',async()=>{
 const a=await app();try{
  const {owner,supervisor,operator}=a.cookies;
  const rules=(cookie,body)=>a.request('/api/roster-free-rules',{method:'POST',cookie,json:body});
  const person=async()=>(await (await a.request('/api/bootstrap',{cookie:owner})).json()).state.people.find(p=>p.id==='person-2');
  assert.equal((await rules(operator,{personId:'person-2',action:'add',rule:{shift:2,which:'last'}})).status,403);
  assert.equal((await rules(supervisor,{personId:'person-2',action:'add',rule:{shift:5,which:'last'}})).status,400);
  const added=await rules(supervisor,{personId:'person-2',action:'add',rule:{shift:2,which:'last'}});
  assert.equal(added.status,200,await added.clone().text());const body=await added.json();
  const rule=body.roster.rosterFreeRules[0];assert.equal(rule.shift,2);assert.equal(rule.which,'last');
  assert.equal((await rules(supervisor,{personId:'person-2',action:'add',rule:{shift:2,which:'last'}})).status,409,'geen dubbele regel');
  const p=await person(),dates=p.rosterFree;
  assert.ok(dates.length>=60,'twee jaar vooruit: '+dates.length);
  for(const d of dates){assert.equal(scheduledServer(d),2,d+' is een nacht');assert.notEqual(scheduledServer(new Date(Date.parse(d+'T12:00Z')+86400000).toISOString().slice(0,10)),2,d+' is de laatste nacht');}
  const first=dates[0];
  const back=await a.request('/api/roster-free',{method:'POST',cookie:supervisor,json:{personId:'person-2',date:first,free:false}});
  assert.equal(back.status,200,await back.clone().text());
  let q=await person();assert.ok(!q.rosterFree.includes(first));assert.deepEqual(q.rosterWork,[first],'uitzondering bewaard');
  assert.equal((await a.request('/api/roster-free',{method:'POST',cookie:supervisor,json:{personId:'person-2',date:first,free:true}})).status,200);
  q=await person();assert.ok(q.rosterFree.includes(first));assert.equal(q.rosterWork,undefined);
  const ended=await rules(supervisor,{personId:'person-2',action:'end',ruleId:rule.id});assert.equal(ended.status,200);
  q=await person();assert.equal(q.rosterFreeRules,undefined,'toekomstige regel verdwijnt helemaal');assert.equal(q.rosterFree,undefined);
 }finally{await a.close();}
});

test('Afleiding: een lopende regel houdt het verleden en wordt nachtelijk verlengd',async()=>{
 const today='2026-12-20',past='2026-06-01';
 const person={id:'x',name:'X',active:true,role:'',rosterFreeRules:[{id:'r1',shift:2,which:'last',from:past}]};
 const list=pbRosterFreeRebuild(person,today);
 assert.ok(list.some(d=>d<today)&&list.some(d=>d>today));
 assert.ok(list.every(d=>pbRosterRuleMatches(person.rosterFreeRules[0],d)));
 assert.ok(list.at(-1)>'2028-11-01','ongeveer twee jaar vooruit');
 const ended={...structuredClone(person),rosterFreeRules:[{id:'r1',shift:2,which:'last',from:past,until:'2026-12-19'}]};
 const kept=pbRosterFreeRebuild(ended,today);assert.ok(kept.length>0&&kept.every(d=>d<=today),'beëindigde regel houdt historie');
 const legacy={id:'y',name:'Y',active:true,role:'',rosterFree:['2026-12-24']};pbRosterFreeRebuild(legacy,today);
 assert.deepEqual(legacy.rosterFreeExtra,['2026-12-24'],'eerder losse melding blijft');assert.deepEqual(legacy.rosterFree,['2026-12-24']);
});

test('Nachtelijke taak vult vaste regels aan zonder andere medewerkers te wijzigen',async()=>{
 const a=await app();try{
  const row=await a.DB.prepare("SELECT value,version FROM planner_data WHERE key='people'").first();
  const people=JSON.parse(row.value);people[1].rosterFreeRules=[{id:'r1',shift:2,which:'last',from:'2026-12-01'}];people[1].rosterFreeExtra=[];
  await a.DB.prepare("UPDATE planner_data SET value=? WHERE key='people'").bind(JSON.stringify(people)).run();
  await pbRosterFreeExtend(a.DB);
  const after=await a.DB.prepare("SELECT value,version FROM planner_data WHERE key='people'").first(),list=JSON.parse(after.value);
  assert.ok(list[1].rosterFree.length>50);assert.equal(Number(after.version),Number(row.version)+1);
  assert.deepEqual(list.filter((_,i)=>i!==1),people.filter((_,i)=>i!==1));
  await pbRosterFreeExtend(a.DB);
  assert.equal(Number((await a.DB.prepare("SELECT version FROM planner_data WHERE key='people'").first()).version),Number(after.version),'geen schrijfactie zonder wijziging');
 }finally{await a.close();}
});
