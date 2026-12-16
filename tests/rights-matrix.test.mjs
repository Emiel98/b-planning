import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rightsMatrix,renderDoc} from '../scripts/qa/rights-matrix.mjs';

// P7.5: iedere bevoegdheid afzonderlijk, via de echte server, voor supervisor, 2e man en operator.
test('Iedere bevoegdheid wordt op de server gecontroleerd en een intrekking of toekenning geldt direct in de lopende sessie',async()=>{
 const result=await rightsMatrix();
 assert.ok(result.rows.length>=139,'catalogus volledig: '+result.rows.length);
 assert.deepEqual(result.rows.filter(r=>!r.sessionOk).map(r=>r.key),[],'uitzondering niet direct verwerkt');
 assert.deepEqual(result.rows.filter(r=>!r.server.length).map(r=>r.key),[],'bevoegdheid zonder servercontrole (alleen een verborgen knop is onvoldoende)');
 const gated=Object.fromEntries(result.rows.map(r=>[r.key,r]));
 // Steekproef van bekende koppelingen. Intrekken weigert de route (in dezelfde sessie).
 for(const [key,route] of [['supervisor.dashboard','/api/supervisor-dashboard'],['rapportages.bekijken','/api/report-history'],['planning.prognose','/api/personnel-forecast'],['productie.proces_bekijken','/api/process'],['documenten.beheren','/api/documents/upload']])assert.ok(gated[key].revoked.includes(route),key+' intrekken moet '+route+' weigeren');
 // Toekennen aan een operator opent de route wanneer die bevoegdheid de enige ontbrekende is
 // (routes die meerdere bevoegdheden vereisen, openen pas met alle; dat is geen harde rolblokkade).
 for(const [key,route] of [['productie.proces_bekijken','/api/process'],['extern_overwerk.beheren','/api/external-overtime'],['systeemstatus.bekijken','/api/system-status'],['beheer.dashboard','/api/admin-dashboard']])assert.ok(gated[key].granted.includes(route),key+' toekennen moet '+route+' openen');
 assert.equal(readFileSync(new URL('../docs/RECHTENAUDIT.md',import.meta.url),'utf8'),renderDoc(result),'docs/RECHTENAUDIT.md is verouderd: node scripts/qa/rights-matrix.mjs --doc');
});

test('Geen harde rolblokkade: een operator met alle bevoegdheden via persoonlijke uitzonderingen bereikt wat een supervisor bereikt',async()=>{
 const {app}=await import('./helpers/app.mjs');
 const a=await app();a.env.PB_TEST_MODE=true;a.env.PB_PROCESS_ENABLED='1';
 try{
  await a.request('/api/bootstrap',{cookie:a.cookies.operator});
  const id=(await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-2'").first()).id;
  const sup=new Set((await(await a.request('/api/bootstrap',{cookie:a.cookies.supervisor})).json()).user.permissions);
  for(const k of sup)await a.DB.prepare('INSERT OR REPLACE INTO pb_right_exceptions(user_id,permission,enabled,expires) VALUES(?,?,1,NULL)').bind(id,k).run();
  const {routes}=await import('../scripts/qa/rights-matrix.mjs');
  const diff=[];for(const p of routes){const s=(await a.request(p+'?date=2026-11-10',{cookie:a.cookies.supervisor})).status,o=(await a.request(p+'?date=2026-11-10',{cookie:a.cookies.operator})).status;if((s===403)!==(o===403))diff.push(p+' supervisor '+s+' / operator '+o);}
  assert.deepEqual(diff,[]);
 }finally{await a.close();}
});
