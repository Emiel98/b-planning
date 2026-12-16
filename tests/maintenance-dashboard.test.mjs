import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
import {maintenanceInfo} from '../admin-dashboard.js';

test('onderhoudsinformatie: migraties, herstelproef-interval en GitHub-gegevens',()=>{
 const now=Date.parse('2026-12-16T10:00:00Z');
 const base={now,status:{schema:{pending:[{id:'0003',name:'Fictief'}],applied:[1,2],missingColumns:[],migrationErrors:[]}},settingsRow:[{value:JSON.stringify({restoreTestDays:30})}],restoreRun:[],external:null};
 let m=maintenanceInfo({...base,drill:[]});
 assert.equal(m.restoreTestOverdue,true);assert.equal(m.pendingMigrations.length,1);assert.equal(m.updates,null,'zonder GitHub-koppeling onbekend, nooit 0');
 m=maintenanceInfo({...base,drill:[{target:'2026-12-01 · docs/evidence/fictief.json',ts:now,actor:'Hoofdbeheerder'}]});
 assert.equal(m.restoreTestOverdue,false);assert.equal(m.drill.reference,'docs/evidence/fictief.json');
 m=maintenanceInfo({...base,drill:[{target:'2026-10-01 · x',ts:now}]});assert.equal(m.restoreTestOverdue,true,'ouder dan 30 dagen');
 assert.equal(new Date(m.nextBackup).getUTCHours(),2);assert.ok(m.nextBackup>now&&m.nextCheck>now);
 m=maintenanceInfo({...base,drill:[],external:{github:{configured:true,openPulls:[{dependabot:true},{dependabot:false}],dependabotAlerts:{critical:0,high:1},stagingChecks:{build:{conclusion:'failure'}},mainChecks:{build:{conclusion:'success'}}}}});
 assert.equal(m.updates,1);assert.deepEqual(m.buildFailed,['staging']);assert.equal(m.security.high,1);
});

test('dashboard toont onderhoud; herstelproef registreren alleen door hoofdbeheerder; interval via instellingenbeheer',async()=>{
 const a=await app();
 try{
  let html=await (await a.request('/admin-dashboard',{cookie:a.cookies.owner})).text();
  assert.match(html,/Openstaande databasemigraties/);assert.match(html,/Nog geen herstelproef geregistreerd/);assert.match(html,/Herstelproef registreren/);
  assert.match(html,/Open technische onderhoudspunten/);
  assert.equal((await a.request('/admin-dashboard/restore-test',{method:'POST',cookie:a.cookies.supervisor,form:{date:'2026-12-01',reference:'x',confirm:'1'}})).status,403);
  assert.equal((await a.request('/admin-dashboard/restore-test',{method:'POST',cookie:a.cookies.owner,form:{date:'2999-01-01',reference:'x',confirm:'1'}})).status,400);
  assert.equal((await a.request('/admin-dashboard/restore-test',{method:'POST',cookie:a.cookies.owner,form:{date:'2026-12-01',reference:'docs/evidence/fictieve-proef.json'}})).status,400,'bevestiging verplicht');
  const ok=await a.request('/admin-dashboard/restore-test',{method:'POST',cookie:a.cookies.owner,form:{date:'2026-12-12',reference:'docs/evidence/fictieve-proef.json',confirm:'1'}});
  assert.equal(ok.status,303);
  html=await (await a.request('/admin-dashboard',{cookie:a.cookies.owner})).text();
  assert.match(html,/docs\/evidence\/fictieve-proef\.json/);
  // Interval aanpassen via het centrale instellingenbeheer.
  const bad=await (await a.request('/app-settings/save',{method:'POST',cookie:a.cookies.owner,form:{setting:'onderhoud.herstelproef',value:'10',confirm:'1'}})).text();
  assert.match(bad,/30 tot 365/);
  const saved=await a.request('/app-settings/save',{method:'POST',cookie:a.cookies.owner,form:{setting:'onderhoud.herstelproef',value:'120',confirm:'1',reason:'Fictieve test'}});
  assert.equal(saved.status,303);
  const row=await a.DB.prepare("SELECT value FROM planner_data WHERE key='settings'").first();
  assert.equal(JSON.parse(row.value).restoreTestDays,120);
  assert.equal(JSON.parse(row.value).morning,'06:00','bestaande instellingen blijven behouden');
 }finally{await a.close();}
});
