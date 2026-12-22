import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
import {scheduledServer} from '../worker.js';

// Vakantie aanpassen en splitsen; verlof uit de Vakantieplanner is niet via Mijn dienst te wijzigen.
const addDays=(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*86400000).toISOString().slice(0,10);
test('Vakantie splitsen, aanpassen en beschermen tegen wijzigen via de dienst',async()=>{
 const a=await app();try{
  const {owner,operator}=a.cookies;
  const boot=async()=>(await a.request('/api/bootstrap',{cookie:owner})).json();
  let start=addDays(new Date().toISOString().slice(0,10),5);while(scheduledServer(start)>2||scheduledServer(addDays(start,-1))<=2)start=addDays(start,1);
  const end=addDays(start,5),keys=[];for(let d=start;d<=end;d=addDays(d,1)){const k=scheduledServer(d);if(k>=0&&k<3)keys.push(d+'_'+k);}
  assert.equal(keys.length,6);
  let b=await boot();
  const created=await a.request('/api/vacations',{cookie:owner,method:'POST',json:{personId:'person-2',start,end,hours:8,versions:b.versions}});
  assert.equal(created.status,200,await created.clone().text());
  b=await boot();const v=b.state.vacations.find(x=>x.personId==='person-2');assert.equal(v.applied.length,6);
  // Via Mijn dienst: verlofregel weghalen of uren wijzigen wordt geweigerd.
  const key=keys[2],ses=b.state.sessions[key];
  const put=rows=>a.request('/api/session/'+key,{cookie:owner,method:'PUT',json:{...ses,rows},headers:{'If-Match':b.versions['session/'+key]}});
  let r=await put(ses.rows.filter(x=>!x.vacationId));assert.equal(r.status,409);assert.equal((await r.json()).code,'VACATION_LOCKED');
  r=await put(ses.rows.map(x=>x.vacationId?{...x,absenceHours:4}:x));assert.equal(r.status,409);await r.text();
  r=await put(ses.rows.map(x=>x.vacationId?{...x}:x));assert.equal(r.status,200,'ongewijzigd opslaan blijft mogelijk');await r.text();
  b=await boot();
  // Splitsen: dienst 3 werkt toch.
  const patch=body=>a.request('/api/vacations/'+encodeURIComponent(v.id)+'/edit',{cookie:owner,method:'POST',json:{start,end,hours:8,versions:b.versions,...body}});
  assert.equal((await a.request('/api/vacations/'+encodeURIComponent(v.id)+'/edit',{cookie:operator,method:'POST',json:{start,end,hours:8,versions:b.versions}})).status,403);
  r=await patch({exclude:[keys[2]]});assert.equal(r.status,200,await r.clone().text());assert.match((await r.json()).message,/gesplitst in 2/);
  b=await boot();const parts=b.state.vacations.filter(x=>x.personId==='person-2').sort((x,y)=>x.start.localeCompare(y.start));
  assert.equal(parts.length,2);assert.equal(parts[0].id,v.id,'eerste deel houdt het id');
  assert.deepEqual(parts[0].applied,keys.slice(0,2));assert.deepEqual(parts[1].applied,keys.slice(3));
  assert.ok(!b.state.sessions[keys[2]].rows.some(x=>x.vacationId),'dienst 3 heeft geen verlof meer');
  for(const k of keys.slice(3))assert.equal(b.state.sessions[k].rows.find(x=>x.name&&x.vacationId).vacationId,parts[1].id);
  // Aanpassen: uren en einddatum.
  r=await a.request('/api/vacations/'+encodeURIComponent(parts[0].id)+'/edit',{cookie:owner,method:'POST',json:{start,end:addDays(start,0),hours:4,versions:b.versions}});
  assert.equal(r.status,200,await r.clone().text());b=await boot();
  const first=b.state.vacations.find(x=>x.id===v.id);assert.deepEqual(first.applied,[keys[0]]);assert.equal(first.hours,4);
  assert.equal(b.state.sessions[keys[0]].rows.find(x=>x.vacationId===v.id).absenceHours,4);
  assert.ok(!b.state.sessions[keys[1]].rows.some(x=>x.vacationId===v.id));
  // Alles uitvinken mag niet; dan is het intrekken.
  r=await a.request('/api/vacations/'+encodeURIComponent(v.id)+'/edit',{cookie:owner,method:'POST',json:{start,end:start,hours:4,exclude:[keys[0]],versions:b.versions}});assert.equal(r.status,400);await r.text();
 }finally{await a.close();}
});
