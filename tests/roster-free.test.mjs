import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
import {pbReportCore} from '../worker.js';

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
  assert.equal(put.status,403,'alleen via de eigen route');await put.text();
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
